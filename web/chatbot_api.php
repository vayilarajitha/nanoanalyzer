<?php
/**
 * NanoAnalyzer - Cloudflare Workers AI Smart Chatbot API Endpoint
 * Exclusively uses Cloudflare Workers AI via native PHP cURL for 24/7 Render deployment,
 * injects real user-scoped Supabase PostgreSQL prediction & chart context,
 * and persists conversation history in chatbot_logs.
 */

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/includes/chart_helper.php';

// Always return JSON by default unless SSE streaming starts
header('Content-Type: application/json; charset=utf-8');

if (!is_logged_in()) {
    http_response_code(401);
    echo json_encode([
        'ok' => false,
        'error' => 'Authentication required. Please sign in to access NanoBot AI.'
    ]);
    exit;
}

$user_id = get_current_user_id();
$session_id = session_id() ?: ('usr-' . substr(md5((string)$user_id), 0, 12));

/**
 * Log chatbot API failures cleanly to server stderr/Render logs without ever exposing secrets.
 */
function log_chatbot_api_error($stage, $detail, $cfg = [], $http_code = 0, $curl_errno = 0) {
    $safe_detail = (string)$detail;
    if (!empty($cfg['token'])) {
        $safe_detail = str_replace($cfg['token'], '[REDACTED_TOKEN]', $safe_detail);
    }
    if (!empty($cfg['account_id'])) {
        $safe_detail = str_replace($cfg['account_id'], '[REDACTED_ACCOUNT]', $safe_detail);
    }
    $safe_model = (string)($cfg['model'] ?? 'unknown');
    $msg = sprintf(
        '[NanoBot Cloudflare AI] stage=%s model=%s http=%d curl_errno=%d detail=%s',
        $stage,
        $safe_model,
        (int)$http_code,
        (int)$curl_errno,
        substr($safe_detail, 0, 300)
    );
    @error_log($msg);
}

/**
 * Parse optional CLOUDFLARE_CONFIG fallback string into account_id, token, and model.
 * Supported formats:
 *   1. JSON: {"account_id":"...","api_token":"...","model":"@cf/google/gemma-4-26b-a4b-it"}
 *   2. Pipe-delimited: <account_id>|<api_token>|<model>
 *   3. Key-value pairs: account_id=...;api_token=...;model=...
 */
function parse_cloudflare_config_value($raw) {
    $raw = trim((string)$raw);
    $account_id = '';
    $token = '';
    $model = '';

    if ($raw === '') {
        return [$account_id, $token, $model];
    }

    if (substr($raw, 0, 1) === '{') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            $account_id = trim((string)($decoded['account_id'] ?? $decoded['accountId'] ?? $decoded['CLOUDFLARE_ACCOUNT_ID'] ?? ''));
            $token      = trim((string)($decoded['api_token'] ?? $decoded['apiToken'] ?? $decoded['token'] ?? $decoded['CLOUDFLARE_API_TOKEN'] ?? ''));
            $model      = trim((string)($decoded['model'] ?? $decoded['ai_model'] ?? $decoded['CLOUDFLARE_AI_MODEL'] ?? ''));
        }
    } elseif (strpos($raw, '|') !== false && strpos($raw, '=') === false) {
        $parts = explode('|', $raw, 3);
        $account_id = trim((string)($parts[0] ?? ''));
        $token      = trim((string)($parts[1] ?? ''));
        $model      = trim((string)($parts[2] ?? ''));
    } else {
        $pairs = preg_split('/[;&,]+/', $raw);
        if (is_array($pairs)) {
            foreach ($pairs as $pair) {
                if (strpos($pair, '=') === false) {
                    continue;
                }
                list($k, $v) = explode('=', $pair, 2);
                $k = strtolower(trim($k));
                $v = trim($v, " \t\n\r\0\x0B\"'");
                if (in_array($k, ['account_id', 'accountid', 'cloudflare_account_id'], true)) {
                    $account_id = $v;
                } elseif (in_array($k, ['api_token', 'apitoken', 'token', 'cloudflare_api_token'], true)) {
                    $token = $v;
                } elseif (in_array($k, ['model', 'ai_model', 'cloudflare_ai_model'], true)) {
                    $model = $v;
                }
            }
        }
    }

    return [$account_id, $token, $model];
}

/**
 * Resolve Cloudflare Workers AI configuration from Render environment variables
 * (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, CLOUDFLARE_AI_MODEL),
 * with optional fallback to combined CLOUDFLARE_CONFIG if provided.
 */
function get_cloudflare_ai_config() {
    $cf_account = trim((string)(env('CLOUDFLARE_ACCOUNT_ID') ?: ''));
    $cf_token   = trim((string)(env('CLOUDFLARE_API_TOKEN') ?: ''));
    $cf_model   = trim((string)(env('CLOUDFLARE_AI_MODEL') ?: ''));

    // Optional fallback to combined CLOUDFLARE_CONFIG if discrete variables are absent
    if ($cf_account === '' || $cf_token === '' || $cf_model === '') {
        $raw_config = env('CLOUDFLARE_CONFIG') ?: '';
        if ($raw_config !== '') {
            list($cfg_account, $cfg_token, $cfg_model) = parse_cloudflare_config_value($raw_config);
            if ($cf_account === '' && $cfg_account !== '') {
                $cf_account = $cfg_account;
            }
            if ($cf_token === '' && $cfg_token !== '') {
                $cf_token = $cfg_token;
            }
            if ($cf_model === '' && $cfg_model !== '') {
                $cf_model = $cfg_model;
            }
        }
    }

    // Filter unconfigured placeholder values
    if ($cf_account === 'YOUR_CLOUDFLARE_ACCOUNT_ID') {
        $cf_account = '';
    }
    if ($cf_token === 'YOUR_CLOUDFLARE_API_TOKEN') {
        $cf_token = '';
    }
    if ($cf_model === '') {
        $cf_model = '@cf/google/gemma-4-26b-a4b-it';
    }
    $cf_model = ltrim($cf_model, '/');

    $cf_base = 'https://api.cloudflare.com/client/v4';

    return [
        'provider'    => 'cloudflare',
        'account_id'  => $cf_account,
        'token'       => $cf_token,
        'model'       => $cf_model,
        'short_model' => preg_replace('#^@cf/[^/]+/#', '', $cf_model),
        'api_base'    => $cf_base,
        'chat_url'    => "{$cf_base}/accounts/{$cf_account}/ai/run/{$cf_model}",
        'status_url'  => "{$cf_base}/accounts/{$cf_account}/ai/models/search?per_page=1",
    ];
}

function chatbot_uuid_v4() {
    return sprintf(
        '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        mt_rand(0, 0xffff), mt_rand(0, 0xffff),
        mt_rand(0, 0xffff),
        mt_rand(0, 0x0fff) | 0x4000,
        mt_rand(0, 0x3fff) | 0x8000,
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
    );
}

function chatbot_utc_timestamp() {
    try {
        $dt = new DateTimeImmutable('now', new DateTimeZone('UTC'));
        return $dt->format('Y-m-d\TH:i:s.u\Z');
    } catch (Throwable $e) {
        return gmdate('Y-m-d\TH:i:s\Z');
    }
}

function classify_chat_intent($message) {
    $m = strtolower((string)$message);
    $pred_keywords = ['my prediction', 'my uptake', 'highest uptake', 'highest predicted', 'lowest uptake', 'compare', 'comparison', 'my result', 'my results', 'my simulation', 'my data', 'my chart', 'my dataset', 'my experiment', 'toxicity result', 'last run', 'recent run', 'average uptake', 'mean uptake'];
    foreach ($pred_keywords as $kw) {
        if (strpos($m, $kw) !== false) {
            return 'prediction_analysis';
        }
    }
    $proj_keywords = ['nanoanalyzer', 'dashboard', 'analytics', 'dataset manager', 'reports', 'predict.php', 'how does this app', 'how to use', 'methodology', 'formula', 'model confidence', 'deterministic'];
    foreach ($proj_keywords as $kw) {
        if (strpos($m, $kw) !== false) {
            return 'project_guide';
        }
    }
    $sci_keywords = ['nanoparticle', 'uptake', 'endocytosis', 'clathrin', 'caveolae', 'macropinocytosis', 'cytotoxicity', 'toxicity', 'zeta', 'charge', 'hela', 'liposome', 'plga', 'gold', 'silica', 'drug delivery', 'size', 'diameter', 'ros'];
    foreach ($sci_keywords as $kw) {
        if (strpos($m, $kw) !== false) {
            return 'scientific';
        }
    }
    return 'general';
}

/**
 * Probe Cloudflare Workers AI availability without consuming inference Neurons.
 */
function check_cloudflare_ai_status($cfg) {
    if (!function_exists('curl_init')) {
        return [
            'online' => false,
            'model_available' => false,
            'error' => 'PHP cURL extension is not enabled.'
        ];
    }

    if ($cfg['account_id'] === '' || $cfg['token'] === '') {
        log_chatbot_api_error('status', 'Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN', $cfg);
        return [
            'online' => false,
            'model_available' => false,
            'error' => 'Cloudflare Workers AI credentials (CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN) are missing in Render Environment Variables.'
        ];
    }

    $ch = curl_init($cfg['status_url']);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => [
            'Authorization: Bearer ' . $cfg['token'],
            'Accept: application/json',
        ],
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT        => 5,
    ]);

    curl_exec($ch);
    $errno = curl_errno($ch);
    $err = curl_error($ch);
    $http_code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($errno !== 0) {
        log_chatbot_api_error('status', $err ?: 'Network error', $cfg, $http_code, $errno);
        return [
            'online' => false,
            'model_available' => false,
            'error' => 'Unable to reach Cloudflare Workers AI: ' . ($err ?: 'Network error')
        ];
    }

    if ($http_code === 401 || $http_code === 403) {
        log_chatbot_api_error('status', 'Authentication/permission failure', $cfg, $http_code, $errno);
        return [
            'online' => false,
            'model_available' => false,
            'error' => 'Cloudflare API token is invalid or lacks Workers AI Read permission.'
        ];
    }

    if ($http_code === 429) {
        log_chatbot_api_error('status', 'Rate limit or daily neuron quota reached', $cfg, $http_code, $errno);
        return [
            'online' => true,
            'model_available' => true,
            'error' => 'Cloudflare Workers AI rate limit or daily 10,000-Neuron free quota reached.'
        ];
    }

    if ($http_code >= 200 && $http_code < 300) {
        return [
            'online' => true,
            'model_available' => true,
            'error' => null,
        ];
    }

    log_chatbot_api_error('status', 'Unexpected HTTP status from Cloudflare status endpoint', $cfg, $http_code, $errno);
    return [
        'online' => false,
        'model_available' => false,
        'error' => "Cloudflare Workers AI status check returned HTTP {$http_code}."
    ];
}

/**
 * Fetch user-authorized predictions, charts, datasets, and experiments from Supabase PostgreSQL.
 */
function build_user_nano_context($pdo, $user_id) {
    if (!($pdo instanceof PDO)) {
        return "DATABASE STATUS: Unavailable. Tell the user database records cannot be accessed right now.";
    }

    $lines = [];

    // 1. User profile
    try {
        $u_stmt = $pdo->prepare("SELECT COALESCE(full_name, name, username, 'Researcher') AS display_name, institution, role FROM users WHERE id = ? LIMIT 1");
        $u_stmt->execute([$user_id]);
        $u = $u_stmt->fetch(PDO::FETCH_ASSOC);
        if ($u) {
            $lines[] = "RESEARCHER: {$u['display_name']} | Institution: " . ($u['institution'] ?: 'N/A') . " | Role: " . ($u['role'] ?: 'researcher');
        }
    } catch (Throwable $e) {
        // Ignore profile lookup errors
    }

    // 2. Prediction summary + extremes + recent runs
    try {
        $sum_stmt = $pdo->prepare("
            SELECT
                COUNT(*) AS total_runs,
                ROUND(AVG(COALESCE(predicted_uptake_percent, uptake_percentage)), 2) AS avg_uptake,
                MAX(COALESCE(predicted_uptake_percent, uptake_percentage)) AS max_uptake,
                MIN(COALESCE(predicted_uptake_percent, uptake_percentage)) AS min_uptake,
                ROUND(AVG(predicted_toxicity_index), 2) AS avg_toxicity,
                ROUND(AVG(delivery_efficiency_score), 2) AS avg_delivery
            FROM analysis_results
            WHERE user_id = ?
        ");
        $sum_stmt->execute([$user_id]);
        $summary = $sum_stmt->fetch(PDO::FETCH_ASSOC);
        $total_runs = (int)($summary['total_runs'] ?? 0);

        if ($total_runs === 0) {
            $lines[] = "PREDICTION RESULTS (analysis_results): 0 runs found for this user. NO PREDICTION DATA AVAILABLE YET.";
        } else {
            $lines[] = "PREDICTION SUMMARY (analysis_results): Total Runs={$total_runs}, Mean Uptake={$summary['avg_uptake']}%, Max Uptake={$summary['max_uptake']}%, Min Uptake={$summary['min_uptake']}%, Mean Toxicity={$summary['avg_toxicity']}, Mean Delivery Score={$summary['avg_delivery']}.";

            // Highest predicted cellular uptake run
            $max_stmt = $pdo->prepare("
                SELECT analysis_name, core_material, nanoparticle_type, size_nm, surface_charge_mv, cell_type,
                       exposure_time_h, concentration_ug_ml,
                       COALESCE(predicted_uptake_percent, uptake_percentage) AS uptake,
                       predicted_toxicity_index, delivery_efficiency_score, confidence_score, primary_mechanism, created_at
                FROM analysis_results
                WHERE user_id = ?
                ORDER BY COALESCE(predicted_uptake_percent, uptake_percentage) DESC, created_at DESC
                LIMIT 1
            ");
            $max_stmt->execute([$user_id]);
            $best = $max_stmt->fetch(PDO::FETCH_ASSOC);
            if ($best) {
                $dt = format_app_datetime($best['created_at']);
                $lines[] = "HIGHEST UPTAKE RUN: \"{$best['analysis_name']}\" | Material={$best['core_material']} ({$best['nanoparticle_type']}) | Size={$best['size_nm']} nm | Charge={$best['surface_charge_mv']} mV | Cell={$best['cell_type']} | Time={$best['exposure_time_h']} h | Dose={$best['concentration_ug_ml']} ug/mL | Uptake={$best['uptake']}% | Toxicity={$best['predicted_toxicity_index']} | Delivery={$best['delivery_efficiency_score']} | Confidence={$best['confidence_score']}% | Pathway={$best['primary_mechanism']} | Date={$dt}";
            }

            // Highest toxicity run
            $tox_stmt = $pdo->prepare("
                SELECT analysis_name, core_material, size_nm, surface_charge_mv, cell_type,
                       COALESCE(predicted_uptake_percent, uptake_percentage) AS uptake,
                       predicted_toxicity_index, created_at
                FROM analysis_results
                WHERE user_id = ?
                ORDER BY predicted_toxicity_index DESC, created_at DESC
                LIMIT 1
            ");
            $tox_stmt->execute([$user_id]);
            $worst_tox = $tox_stmt->fetch(PDO::FETCH_ASSOC);
            if ($worst_tox) {
                $lines[] = "HIGHEST CYTOTOXICITY RUN: \"{$worst_tox['analysis_name']}\" | Material={$worst_tox['core_material']} | Size={$worst_tox['size_nm']} nm | Charge={$worst_tox['surface_charge_mv']} mV | Cell={$worst_tox['cell_type']} | Toxicity={$worst_tox['predicted_toxicity_index']} | Uptake={$worst_tox['uptake']}%";
            }

            // Latest 12 prediction runs (compact to keep cloud Neuron usage low)
            $runs_stmt = $pdo->prepare("
                SELECT analysis_name, core_material, nanoparticle_type, size_nm, surface_charge_mv, cell_type,
                       exposure_time_h, concentration_ug_ml,
                       COALESCE(predicted_uptake_percent, uptake_percentage) AS uptake,
                       predicted_toxicity_index, delivery_efficiency_score, confidence_score, primary_mechanism, created_at
                FROM analysis_results
                WHERE user_id = ?
                ORDER BY created_at DESC
                LIMIT 12
            ");
            $runs_stmt->execute([$user_id]);
            $runs = $runs_stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
            $lines[] = "RECENT PREDICTIONS (newest first, showing " . count($runs) . " of {$total_runs}):";
            foreach ($runs as $idx => $r) {
                $n = $idx + 1;
                $dt = format_app_datetime($r['created_at']);
                $lines[] = "  {$n}. \"{$r['analysis_name']}\" | {$r['core_material']} ({$r['nanoparticle_type']}) | Size={$r['size_nm']}nm | Charge={$r['surface_charge_mv']}mV | Cell={$r['cell_type']} | Time={$r['exposure_time_h']}h | Dose={$r['concentration_ug_ml']}ug/mL | Uptake={$r['uptake']}% | Toxicity={$r['predicted_toxicity_index']} | Delivery={$r['delivery_efficiency_score']} | Conf={$r['confidence_score']}% | Pathway={$r['primary_mechanism']} | {$dt}";
            }
        }
    } catch (Throwable $e) {
        $lines[] = "PREDICTION RESULTS: Error retrieving records.";
    }

    // 3. Actual Chart.js aggregation data
    try {
        $chart = get_chart_visualization_data($user_id, $pdo);
        $lines[] = "DASHBOARD & ANALYTICS CHART DATA (actual aggregated JSON): " . json_encode($chart);
    } catch (Throwable $e) {
        // Ignore chart failure
    }

    // 4. Datasets
    try {
        $ds_count_stmt = $pdo->prepare("SELECT COUNT(*) FROM nanoparticle_datasets WHERE user_id = ?");
        $ds_count_stmt->execute([$user_id]);
        $ds_count = (int)($ds_count_stmt->fetchColumn() ?: 0);

        if ($ds_count === 0) {
            $lines[] = "USER DATASETS (nanoparticle_datasets): 0 datasets saved for this user.";
        } else {
            $ds_stmt = $pdo->prepare("
                SELECT COALESCE(dataset_name, name) AS ds_name,
                       COALESCE(core_material, material) AS mat,
                       COALESCE(nanoparticle_type, shape) AS np_type,
                       COALESCE(size_nm, nanoparticle_size) AS sz,
                       COALESCE(surface_charge_mv, charge) AS chg,
                       cell_type, uptake_efficiency_percent, toxicity_score
                FROM nanoparticle_datasets
                WHERE user_id = ?
                ORDER BY created_at DESC
                LIMIT 8
            ");
            $ds_stmt->execute([$user_id]);
            $ds_rows = $ds_stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
            $lines[] = "USER DATASETS (showing " . count($ds_rows) . " of {$ds_count}):";
            foreach ($ds_rows as $i => $d) {
                $n = $i + 1;
                $lines[] = "  {$n}. \"{$d['ds_name']}\" | {$d['mat']} ({$d['np_type']}) | Size={$d['sz']}nm | Charge={$d['chg']}mV | Cell={$d['cell_type']} | Uptake={$d['uptake_efficiency_percent']}% | Toxicity={$d['toxicity_score']}";
            }
        }
    } catch (Throwable $e) {
        // Ignore dataset error
    }

    // 5. Experiments
    try {
        $ex_count_stmt = $pdo->prepare("SELECT COUNT(*) FROM experiments WHERE user_id = ?");
        $ex_count_stmt->execute([$user_id]);
        $ex_count = (int)($ex_count_stmt->fetchColumn() ?: 0);

        if ($ex_count === 0) {
            $lines[] = "LAB EXPERIMENTS (experiments): 0 experiments recorded for this user.";
        } else {
            $ex_stmt = $pdo->prepare("
                SELECT title, core_material, particle_size_nm, target_cell_line, status
                FROM experiments
                WHERE user_id = ?
                ORDER BY created_at DESC
                LIMIT 8
            ");
            $ex_stmt->execute([$user_id]);
            $ex_rows = $ex_stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
            $lines[] = "LAB EXPERIMENTS (showing " . count($ex_rows) . " of {$ex_count}):";
            foreach ($ex_rows as $i => $ex) {
                $n = $i + 1;
                $lines[] = "  {$n}. \"{$ex['title']}\" | {$ex['core_material']} | {$ex['particle_size_nm']}nm | Cell={$ex['target_cell_line']} | Status={$ex['status']}";
            }
        }
    } catch (Throwable $e) {
        // Ignore experiments error
    }

    return implode("\n", $lines);
}

function build_system_prompt($user_context) {
    return <<<PROMPT
You are NanoBot, the intelligent biomedical and platform AI assistant integrated into NanoAnalyzer.

You have three core roles:
1. GENERAL SCIENTIFIC ASSISTANT:
   - Explain nanoparticle cellular uptake, endocytosis pathways (Direct Membrane Translocation <=25nm, Clathrin-Mediated Endocytosis 25-80nm, Caveolae-Mediated Endocytosis 80-150nm, Macropinocytosis & Phagocytosis >150nm), zeta potential electrostatics, cytotoxicity/ROS mechanisms, and nanoparticle drug delivery in clear, accessible scientific language.

2. NANOANALYZER PROJECT ASSISTANT:
   - Explain NanoAnalyzer's purpose (deterministic nanoparticle cellular uptake, toxicity, and delivery simulation), pages (Dashboard, New Analysis/predict.php, Visualization/analytics.php, Results/results.php, Analysis History/history.php, Dataset Manager/datasets.php, Experiments/experiments.php, Reports/reports.php), and how Chart.js dashboards summarize user runs.
   - Explain the deterministic mathematical prediction model accurately:
     * Size Factor: Gaussian curve centered at 45 nm (sigma = 18 nm), peaking around 40-50 nm.
     * Charge Factor: 1 + (zeta_potential_mV / 120).
     * Core Material Modifiers: Liposome (1.10), Gold Au (1.05), PLGA Polymer (1.02), Silica SiO2 (0.95), Iron Oxide Fe3O4 (0.92), Carbon Nanotube (0.88), Quantum Dot (0.85).
     * Cell Line Modifiers: MDA-MB-231 (1.15), HeLa (1.12), Macrophage (1.08), HEK293 (0.94), Endothelial (0.90).
     * Time Kinetics: exposure_time / (exposure_time + 2.5).
     * Cellular Uptake (%): product of those 5 factors, clamped between 5.0% and 99.4%.
     * Cytotoxicity Index: (|charge|^1.2 / 8) + ((1.15 - mat_mod) * 25) + (dose / 30), clamped 2.0-95.0.
     * Delivery Score: uptake * (1 - toxicity / 220).

3. INTELLIGENT PREDICTION ASSISTANT (STRICT GROUNDING RULES):
   - Below is the LIVE DATABASE SNAPSHOT strictly belonging to the currently logged-in user.
   - When answering any question about the user's predictions, highest uptake, cytotoxicity, comparisons, charts, datasets, or experiments, ONLY cite numbers, run names, materials, sizes, cell lines, and timestamps present in this snapshot.
   - NEVER invent, assume, extrapolate, or fabricate any prediction values or simulation runs.
   - If the snapshot shows 0 prediction runs (or lacks the data needed), clearly state that prediction data is currently unavailable in their account and guide them to run a simulation in "New Analysis" (predict.php).
   - Provide concise, well-structured, evidence-based explanations.

=== USER DATABASE SNAPSHOT ===
{$user_context}
=== END SNAPSHOT ===
PROMPT;
}

/**
 * Load recent conversation history for multi-turn context.
 */
function load_recent_chat_turns($pdo, $user_id, $limit = 6) {
    if (!($pdo instanceof PDO)) {
        return [];
    }
    try {
        $safe_limit = max(1, min(20, (int)$limit));
        $stmt = $pdo->prepare("SELECT user_message, bot_response FROM chatbot_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT {$safe_limit}");
        $stmt->execute([$user_id]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
        $rows = array_reverse($rows);
        $messages = [];
        foreach ($rows as $row) {
            if (!empty($row['user_message'])) {
                $messages[] = ['role' => 'user', 'content' => (string)$row['user_message']];
            }
            if (!empty($row['bot_response'])) {
                $messages[] = ['role' => 'assistant', 'content' => (string)$row['bot_response']];
            }
        }
        return $messages;
    } catch (Throwable $e) {
        return [];
    }
}

function save_chat_log($pdo, $user_id, $session_id, $user_message, $bot_response, $intent) {
    if (!($pdo instanceof PDO)) {
        return null;
    }
    try {
        $id = chatbot_uuid_v4();
        $ts = chatbot_utc_timestamp();
        $stmt = $pdo->prepare("INSERT INTO chatbot_logs (id, user_id, session_id, user_message, bot_response, intent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$id, $user_id, $session_id, $user_message, $bot_response, $intent, $ts]);
        return [
            'id' => $id,
            'created_at' => format_app_datetime($ts)
        ];
    } catch (Throwable $e) {
        return null;
    }
}

function emit_sse_event($event, $payload) {
    echo "event: {$event}\n";
    echo 'data: ' . json_encode($payload, JSON_UNESCAPED_UNICODE) . "\n\n";
    @ob_flush();
    @flush();
}

function format_cloudflare_error($http_code, $raw_body, $curl_err) {
    if ($curl_err !== '') {
        return [503, "Unable to reach Cloudflare Workers AI ({$curl_err}). Please try again shortly."];
    }

    $decoded = $raw_body ? json_decode($raw_body, true) : null;
    $cf_msg = '';
    if (is_array($decoded) && !empty($decoded['errors'][0]['message'])) {
        $cf_msg = (string)$decoded['errors'][0]['message'];
    } elseif (is_array($decoded) && !empty($decoded['error'])) {
        $cf_msg = (string)$decoded['error'];
    }

    if ($http_code === 429) {
        return [429, "Cloudflare Workers AI free-tier rate limit or daily 10,000-Neuron limit reached. Please wait briefly or try again after the daily UTC reset."];
    }
    if ($http_code === 401 || $http_code === 403) {
        return [502, "Cloudflare Workers AI authentication failed. Please verify CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in Render Environment Variables."];
    }
    $detail = $cf_msg !== '' ? $cf_msg : "HTTP {$http_code}";
    return [502, "Cloudflare Workers AI error ({$detail})."];
}

function extract_cloudflare_reply($decoded) {
    if (!is_array($decoded)) {
        return '';
    }
    if (isset($decoded['result']['response'])) {
        return trim((string)$decoded['result']['response']);
    }
    if (isset($decoded['result']['choices'][0]['message']['content'])) {
        return trim((string)$decoded['result']['choices'][0]['message']['content']);
    }
    if (isset($decoded['choices'][0]['message']['content'])) {
        return trim((string)$decoded['choices'][0]['message']['content']);
    }
    if (isset($decoded['response'])) {
        return trim((string)$decoded['response']);
    }
    return '';
}

function start_sse_headers() {
    @ini_set('zlib.output_compression', '0');
    @ini_set('implicit_flush', '1');
    while (ob_get_level() > 0) {
        @ob_end_clean();
    }
    header('Content-Type: text/event-stream; charset=utf-8');
    header('Cache-Control: no-cache, no-transform');
    header('Connection: keep-alive');
    header('X-Accel-Buffering: no');
}

$action = $_REQUEST['action'] ?? 'status';
$cfg = get_cloudflare_ai_config();

// 1. Status endpoint
if ($action === 'status') {
    $status = check_cloudflare_ai_status($cfg);
    echo json_encode([
        'ok' => true,
        'provider' => 'cloudflare',
        'ai_online' => $status['online'],
        'model' => $cfg['model'],
        'short_model' => $cfg['short_model'],
        'model_available' => $status['model_available'],
        'error' => $status['error'],
    ]);
    exit;
}

// 2. Conversation history endpoint
if ($action === 'history') {
    $history = [];
    if ($pdo instanceof PDO) {
        try {
            $stmt = $pdo->prepare("SELECT id, user_message, bot_response, intent, created_at FROM chatbot_logs WHERE user_id = ? ORDER BY created_at ASC LIMIT 50");
            $stmt->execute([$user_id]);
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
            foreach ($rows as $r) {
                $history[] = [
                    'id' => $r['id'],
                    'user_message' => $r['user_message'],
                    'bot_response' => $r['bot_response'],
                    'intent' => $r['intent'],
                    'created_at' => format_app_datetime($r['created_at'])
                ];
            }
        } catch (Throwable $e) {
            $history = [];
        }
    }
    echo json_encode(['ok' => true, 'history' => $history]);
    exit;
}

// 3. Clear conversation history endpoint
if ($action === 'clear' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($pdo instanceof PDO) {
        try {
            $stmt = $pdo->prepare("DELETE FROM chatbot_logs WHERE user_id = ?");
            $stmt->execute([$user_id]);
        } catch (Throwable $e) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Failed to clear chat history.']);
            exit;
        }
    }
    echo json_encode(['ok' => true, 'message' => 'Conversation history cleared.']);
    exit;
}

// 4. Send message exclusively to Cloudflare Workers AI
if ($action === 'send' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw_input = file_get_contents('php://input');
    $json_input = $raw_input ? json_decode($raw_input, true) : null;

    $message = '';
    $stream_mode = false;
    if (is_array($json_input)) {
        $message = trim((string)($json_input['message'] ?? ''));
        $stream_mode = !empty($json_input['stream']);
    } else {
        $message = trim((string)($_POST['message'] ?? ''));
        $stream_mode = !empty($_POST['stream']) || !empty($_GET['stream']);
    }

    if ($message === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Message cannot be empty.']);
        exit;
    }

    if (strlen($message) > 2000) {
        $message = substr($message, 0, 2000);
    }

    if (!function_exists('curl_init')) {
        http_response_code(500);
        echo json_encode([
            'ok' => false,
            'provider' => 'cloudflare',
            'ai_online' => false,
            'error' => 'PHP cURL extension is required to communicate with Cloudflare Workers AI.'
        ]);
        exit;
    }

    $intent = classify_chat_intent($message);

    if ($cfg['account_id'] === '' || $cfg['token'] === '') {
        log_chatbot_api_error('send', 'Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN', $cfg);
        $err = 'Cloudflare Workers AI credentials (CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN) are missing in Render Environment Variables.';
        if ($stream_mode) {
            start_sse_headers();
            emit_sse_event('error', [
                'ok' => false,
                'provider' => 'cloudflare',
                'ai_online' => false,
                'intent' => $intent,
                'error' => $err
            ]);
        } else {
            http_response_code(503);
            echo json_encode([
                'ok' => false,
                'provider' => 'cloudflare',
                'ai_online' => false,
                'intent' => $intent,
                'error' => $err
            ]);
        }
        exit;
    }

    $user_context = build_user_nano_context($pdo, $user_id);
    $system_prompt = build_system_prompt($user_context);
    $recent_turns = load_recent_chat_turns($pdo, $user_id, 6);

    $messages = array_merge(
        [['role' => 'system', 'content' => $system_prompt]],
        $recent_turns,
        [['role' => 'user', 'content' => $message]]
    );

    $payload = json_encode([
        'messages'    => $messages,
        'stream'      => $stream_mode,
        'temperature' => 0.3,
        'max_tokens'  => 1024,
    ]);

    $headers = [
        'Authorization: Bearer ' . $cfg['token'],
        'Content-Type: application/json',
        'Accept: ' . ($stream_mode ? 'text/event-stream' : 'application/json'),
    ];

    if ($stream_mode) {
        start_sse_headers();

        $accumulated_reply = '';
        $line_buffer = '';
        $raw_error_body = '';
        $cf_stream_err = null;

        $ch = curl_init($cfg['chat_url']);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_HTTPHEADER     => $headers,
            CURLOPT_RETURNTRANSFER => false,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT        => 120,
            CURLOPT_WRITEFUNCTION  => function ($curl, $chunk) use (&$accumulated_reply, &$line_buffer, &$raw_error_body, &$cf_stream_err) {
                $status_code = (int)curl_getinfo($curl, CURLINFO_HTTP_CODE);
                if ($status_code >= 400) {
                    $raw_error_body .= $chunk;
                    return strlen($chunk);
                }

                $line_buffer .= str_replace("\r\n", "\n", $chunk);
                while (($pos = strpos($line_buffer, "\n")) !== false) {
                    $line = trim(substr($line_buffer, 0, $pos));
                    $line_buffer = substr($line_buffer, $pos + 1);
                    if ($line === '' || strpos($line, 'data:') !== 0) {
                        continue;
                    }
                    $data_str = trim(substr($line, 5));
                    if ($data_str === '' || $data_str === '[DONE]') {
                        continue;
                    }
                    $obj = json_decode($data_str, true);
                    if (is_array($obj)) {
                        if (!empty($obj['errors'][0]['message'])) {
                            $cf_stream_err = (string)$obj['errors'][0]['message'];
                        }
                        $delta = '';
                        if (isset($obj['response'])) {
                            $delta = (string)$obj['response'];
                        } elseif (isset($obj['choices'][0]['delta']['content'])) {
                            $delta = (string)$obj['choices'][0]['delta']['content'];
                        }
                        if ($delta !== '') {
                            $accumulated_reply .= $delta;
                            emit_sse_event('delta', ['delta' => $delta]);
                        }
                    }
                }
                return strlen($chunk);
            },
        ]);

        curl_exec($ch);
        $errno = curl_errno($ch);
        $curl_err = curl_error($ch);
        $http_code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($http_code < 400 && trim($line_buffer) !== '' && strpos(trim($line_buffer), 'data:') === 0) {
            $data_str = trim(substr(trim($line_buffer), 5));
            if ($data_str !== '' && $data_str !== '[DONE]') {
                $obj = json_decode($data_str, true);
                if (is_array($obj)) {
                    $delta = (string)($obj['response'] ?? $obj['choices'][0]['delta']['content'] ?? '');
                    if ($delta !== '') {
                        $accumulated_reply .= $delta;
                        emit_sse_event('delta', ['delta' => $delta]);
                    }
                }
            }
        }

        if ($errno !== 0 || $http_code >= 400 || $cf_stream_err !== null || trim($accumulated_reply) === '') {
            if ($cf_stream_err !== null) {
                $friendly = "Cloudflare Workers AI error ({$cf_stream_err}).";
                $status_out = 502;
                log_chatbot_api_error('send_stream', $cf_stream_err, $cfg, $http_code, $errno);
            } elseif ($errno !== 0 || $http_code >= 400) {
                list($status_out, $friendly) = format_cloudflare_error($http_code, $raw_error_body, $curl_err);
                log_chatbot_api_error('send_stream', $friendly, $cfg, $http_code, $errno);
            } else {
                $status_out = 502;
                $friendly = 'Cloudflare Workers AI returned an empty response. Please try again.';
                log_chatbot_api_error('send_stream', 'Empty streamed response', $cfg, $http_code, $errno);
            }

            emit_sse_event('error', [
                'ok' => false,
                'provider' => 'cloudflare',
                'ai_online' => ($http_code === 429),
                'rate_limited' => ($http_code === 429),
                'http_status' => $status_out,
                'intent' => $intent,
                'error' => $friendly
            ]);
            exit;
        }

        $saved = save_chat_log($pdo, $user_id, $session_id, $message, trim($accumulated_reply), $intent);
        emit_sse_event('done', [
            'ok' => true,
            'provider' => 'cloudflare',
            'ai_online' => true,
            'model' => $cfg['model'],
            'short_model' => $cfg['short_model'],
            'intent' => $intent,
            'reply' => trim($accumulated_reply),
            'created_at' => $saved['created_at'] ?? format_app_datetime(chatbot_utc_timestamp()),
        ]);
        exit;
    }

    // Cloudflare non-streaming JSON mode
    $ch = curl_init($cfg['chat_url']);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT        => 120,
    ]);

    $response_body = curl_exec($ch);
    $errno = curl_errno($ch);
    $curl_err = curl_error($ch);
    $http_code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($errno !== 0 || $http_code < 200 || $http_code >= 300 || !$response_body) {
        list($status_out, $friendly) = format_cloudflare_error($http_code, (string)$response_body, $curl_err);
        log_chatbot_api_error('send_json', $friendly, $cfg, $http_code, $errno);
        http_response_code($status_out);
        echo json_encode([
            'ok' => false,
            'provider' => 'cloudflare',
            'ai_online' => ($http_code === 429),
            'rate_limited' => ($http_code === 429),
            'intent' => $intent,
            'error' => $friendly
        ]);
        exit;
    }

    $decoded = json_decode($response_body, true);
    if (isset($decoded['success']) && $decoded['success'] === false) {
        list($status_out, $friendly) = format_cloudflare_error(502, $response_body, '');
        log_chatbot_api_error('send_json', $friendly, $cfg, $http_code, $errno);
        http_response_code($status_out);
        echo json_encode([
            'ok' => false,
            'provider' => 'cloudflare',
            'ai_online' => false,
            'intent' => $intent,
            'error' => $friendly
        ]);
        exit;
    }

    $reply = extract_cloudflare_reply($decoded);
    if ($reply === '') {
        log_chatbot_api_error('send_json', 'Empty JSON response from Cloudflare', $cfg, $http_code, $errno);
        http_response_code(502);
        echo json_encode([
            'ok' => false,
            'provider' => 'cloudflare',
            'ai_online' => false,
            'intent' => $intent,
            'error' => 'Cloudflare Workers AI returned an empty response.'
        ]);
        exit;
    }

    $saved = save_chat_log($pdo, $user_id, $session_id, $message, $reply, $intent);
    echo json_encode([
        'ok' => true,
        'provider' => 'cloudflare',
        'ai_online' => true,
        'model' => $cfg['model'],
        'short_model' => $cfg['short_model'],
        'intent' => $intent,
        'reply' => $reply,
        'created_at' => $saved['created_at'] ?? format_app_datetime(chatbot_utc_timestamp()),
    ]);
    exit;
}

http_response_code(400);
echo json_encode(['ok' => false, 'error' => 'Invalid chatbot API action or HTTP method.']);
