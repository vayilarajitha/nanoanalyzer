<?php
/**
 * NanoAnalyzer - Ollama Llama 3.2 Smart Chatbot API Endpoint
 * Connects exclusively to Ollama (/api/chat, model llama3.2:latest) via native PHP cURL
 * (locally at http://127.0.0.1:11434 or securely via authenticated Cloudflare Tunnel on Render),
 * injects real user-scoped Supabase/SQLite prediction & chart context,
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
 * Log Ollama chatbot errors cleanly to server stderr/Render logs without exposing secrets.
 */
function log_chatbot_api_error($stage, $detail, $cfg = [], $http_code = 0, $curl_errno = 0) {
    $safe_detail = (string)$detail;
    if (!empty($cfg['token'])) {
        $safe_detail = str_replace($cfg['token'], '[REDACTED_TOKEN]', $safe_detail);
    }
    $safe_model = (string)($cfg['model'] ?? 'llama3.2:latest');
    $msg = sprintf(
        '[NanoBot Ollama] stage=%s model=%s http=%d curl_errno=%d detail=%s',
        $stage,
        $safe_model,
        (int)$http_code,
        (int)$curl_errno,
        substr($safe_detail, 0, 300)
    );
    @error_log($msg);
}

/**
 * Resolve Ollama endpoint, model, and shared-secret auth token from environment variables.
 * Local default: http://127.0.0.1:11434/api/chat with model llama3.2:latest.
 * Render deployment: set OLLAMA_URL to your HTTPS Cloudflare Tunnel endpoint
 * and OLLAMA_AUTH_TOKEN to the shared secret validated by your local auth proxy.
 */
function get_ollama_config() {
    $raw_url = trim((string)(env('OLLAMA_URL') ?: 'http://127.0.0.1:11434/api/chat'));
    if ($raw_url === 'YOUR_OLLAMA_TUNNEL_URL') {
        $raw_url = 'http://127.0.0.1:11434/api/chat';
    }
    $raw_url = rtrim($raw_url, '/');

    if (preg_match('#/api/chat$#i', $raw_url)) {
        $chat_url = $raw_url;
        $base_url = preg_replace('#/api/chat$#i', '', $raw_url);
    } elseif (preg_match('#/api$#i', $raw_url)) {
        $chat_url = $raw_url . '/chat';
        $base_url = preg_replace('#/api$#i', '', $raw_url);
    } else {
        $base_url = $raw_url;
        $chat_url = $raw_url . '/api/chat';
    }

    $model = trim((string)(env('OLLAMA_MODEL') ?: 'llama3.2:latest'));
    $token = trim((string)(env('OLLAMA_AUTH_TOKEN') ?: ''));
    if ($token === 'YOUR_OLLAMA_SHARED_SECRET') {
        $token = '';
    }

    return [
        'provider'    => 'ollama',
        'base_url'    => $base_url,
        'chat_url'    => $chat_url,
        'tags_url'    => $base_url . '/api/tags',
        'model'       => $model,
        'short_model' => $model,
        'token'       => $token,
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

function is_greeting_or_casual_message($message) {
    $m = trim(strtolower((string)$message));
    $clean = trim(preg_replace('/[^a-z0-9\s\?\!]/', '', $m));
    if (preg_match('/^(hi+|hello+|hey+|hii+|hola|yo|sup|good morning|good afternoon|good evening|how are you|how r u|whats up|what\'?s up|who are you|what can you do|thanks?|thank you|ok|okay|cool|nice|great|bye+|goodbye|see you)[\s\!\?\.]*$/i', $clean)) {
        return true;
    }
    if (preg_match('/\b(tell me a joke|make me laugh|funny joke)\b/i', $clean)) {
        return true;
    }
    return false;
}

function classify_chat_intent($message) {
    $m = strtolower((string)$message);
    if (is_greeting_or_casual_message($m)) {
        return 'casual';
    }
    $pred_keywords = ['my prediction', 'my uptake', 'highest uptake', 'highest predicted', 'lowest uptake', 'compare', 'comparison', 'my result', 'my results', 'my simulation', 'my data', 'my chart', 'my dataset', 'my experiment', 'toxicity result', 'last run', 'recent run', 'average uptake', 'mean uptake', 'saved prediction', 'saved result', 'my runs', 'my history'];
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
    $sci_keywords = ['nanoparticle', 'uptake', 'endocytosis', 'clathrin', 'caveolae', 'macropinocytosis', 'cytotoxicity', 'toxicity', 'zeta', 'charge', 'hela', 'liposome', 'plga', 'gold', 'silica', 'drug delivery', 'size', 'diameter', 'ros', 'mda-mb-231', 'hek293', 'macrophage', 'endothelial'];
    foreach ($sci_keywords as $kw) {
        if (strpos($m, $kw) !== false) {
            return 'scientific';
        }
    }
    return 'general';
}

/**
 * Probe Ollama server health and verify llama3.2:latest availability.
 */
function check_ollama_status($cfg) {
    if (!function_exists('curl_init')) {
        return [
            'online' => false,
            'model_available' => false,
            'models' => [],
            'error' => 'PHP cURL extension is not enabled.'
        ];
    }

    $headers = ['Accept: application/json'];
    if (parse_url($cfg['tags_url'], PHP_URL_HOST) === '127.0.0.1') {
        $port = parse_url($cfg['tags_url'], PHP_URL_PORT) ?: 11434;
        $headers[] = 'Host: localhost:' . $port;
    }
    if ($cfg['token'] !== '') {
        $headers[] = 'Authorization: Bearer ' . $cfg['token'];
    }

    $ch = curl_init($cfg['tags_url']);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_CONNECTTIMEOUT => 4,
        CURLOPT_TIMEOUT        => 6,
    ]);

    $body = curl_exec($ch);
    $errno = curl_errno($ch);
    $err = curl_error($ch);
    $http_code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($errno !== 0) {
        log_chatbot_api_error('status', $err ?: 'Network error', $cfg, $http_code, $errno);
        return [
            'online' => false,
            'model_available' => false,
            'models' => [],
            'error' => 'Ollama service is currently offline or unreachable (' . ($err ?: 'Connection failed') . '). Ensure your laptop, Ollama, and Cloudflare Tunnel are running.'
        ];
    }

    if ($http_code === 401 || $http_code === 403) {
        log_chatbot_api_error('status', 'Shared-secret authentication rejected', $cfg, $http_code, $errno);
        return [
            'online' => false,
            'model_available' => false,
            'models' => [],
            'error' => 'Tunnel authentication failed (HTTP ' . $http_code . '). Verify OLLAMA_AUTH_TOKEN matches your local proxy.'
        ];
    }

    if ($http_code < 200 || $http_code >= 300 || !$body) {
        log_chatbot_api_error('status', "Unexpected HTTP {$http_code}", $cfg, $http_code, $errno);
        return [
            'online' => false,
            'model_available' => false,
            'models' => [],
            'error' => "Ollama returned HTTP {$http_code}."
        ];
    }

    $decoded = json_decode($body, true);
    $models = [];
    $model_available = false;
    $target = strtolower($cfg['model']);
    $target_base = explode(':', $target)[0];

    if (isset($decoded['models']) && is_array($decoded['models'])) {
        foreach ($decoded['models'] as $m) {
            $name = (string)($m['name'] ?? '');
            if ($name !== '') {
                $models[] = $name;
                $lower = strtolower($name);
                if ($lower === $target || ($target === $target_base . ':latest' && $lower === $target_base)) {
                    $model_available = true;
                }
            }
        }
    }

    return [
        'online' => true,
        'model_available' => $model_available,
        'models' => $models,
        'error' => $model_available ? null : "Model '{$cfg['model']}' is not installed in Ollama. Run: ollama pull {$cfg['model']}"
    ];
}

/**
 * Fetch user-authorized predictions, charts, datasets, and experiments from Supabase/SQLite.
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

            // Latest 12 prediction runs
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

function build_system_prompt($user_context = null) {
    $base_prompt = <<<PROMPT
You are NanoBot, a friendly, helpful AI assistant integrated into the NanoAnalyzer web platform.

Follow these behavioral rules carefully:
1. GENERAL CONVERSATION & CASUAL QUESTIONS:
   - Respond warmly and naturally to greetings ("Hi", "Hello", "How are you?"), small talk, jokes, and everyday or general knowledge questions.
   - Do NOT force nanoparticle recommendations, biophysical equations, or NanoAnalyzer predictions into replies when the user is just saying hello or asking an unrelated general question.

2. BIOMEDICAL & NANOANALYZER ASSISTANT (WHEN ASKED):
   - When the user asks about nanoparticles, cellular uptake, endocytosis pathways (Direct Membrane Translocation <=25nm, Clathrin-Mediated Endocytosis 25-80nm, Caveolae-Mediated Endocytosis 80-150nm, Macropinocytosis & Phagocytosis >150nm), zeta potential electrostatics, cytotoxicity/ROS, or drug delivery, provide clear, accurate scientific explanations.
   - When asked about NanoAnalyzer, explain its purpose (deterministic nanoparticle cellular uptake, toxicity, and delivery simulation), pages (Dashboard, New Analysis/predict.php, Visualization/analytics.php, Results/results.php, Analysis History/history.php, Dataset Manager/datasets.php, Experiments/experiments.php, Reports/reports.php), and exact prediction formulas:
     * Size Factor: Gaussian curve centered at 45 nm (sigma = 18 nm), peaking around 40-50 nm.
     * Charge Factor: 1 + (zeta_potential_mV / 120).
     * Core Material Modifiers: Liposome (1.10), Gold Au (1.05), PLGA Polymer (1.02), Silica SiO2 (0.95), Iron Oxide Fe3O4 (0.92), Carbon Nanotube (0.88), Quantum Dot (0.85).
     * Cell Line Modifiers: MDA-MB-231 (1.15), HeLa (1.12), Macrophage (1.08), HEK293 (0.94), Endothelial (0.90).
     * Time Kinetics: exposure_time / (exposure_time + 2.5).
     * Cellular Uptake (%): product of those 5 factors, clamped between 5.0% and 99.4%.
     * Cytotoxicity Index: (|charge|^1.2 / 8) + ((1.15 - mat_mod) * 25) + (dose / 30), clamped 2.0-95.0.
     * Delivery Score: uptake * (1 - toxicity / 220).
PROMPT;

    if ($user_context === null || trim((string)$user_context) === '') {
        return $base_prompt . "\n\nKeep responses concise, natural, and directly relevant to what the user asked.";
    }

    return $base_prompt . <<<CONTEXT


3. USER PREDICTION & DATA ANALYSIS (STRICT GROUNDING RULES):
   - Below is the LIVE DATABASE SNAPSHOT strictly belonging to the currently logged-in user.
   - Use this data ONLY to answer questions about the user's predictions, highest uptake, cytotoxicity, comparisons, charts, datasets, or experiments.
   - ONLY cite numbers, run names, materials, sizes, cell lines, and timestamps present in this snapshot. NEVER invent, assume, extrapolate, or fabricate any prediction values.
   - If the snapshot shows 0 prediction runs (or lacks the requested data), clearly state that prediction data is currently unavailable in their account and guide them to run a simulation in "New Analysis" (predict.php).

=== USER DATABASE SNAPSHOT ===
{$user_context}
=== END SNAPSHOT ===
CONTEXT;
}

/**
 * Load recent conversation history for multi-turn context, plus whether recent turns involved prediction data.
 */
function load_recent_chat_turns_with_meta($pdo, $user_id, $limit = 6) {
    if (!($pdo instanceof PDO)) {
        return ['messages' => [], 'last_intent' => null];
    }
    try {
        $safe_limit = max(1, min(20, (int)$limit));
        $stmt = $pdo->prepare("SELECT user_message, bot_response, intent FROM chatbot_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT {$safe_limit}");
        $stmt->execute([$user_id]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
        $last_intent = !empty($rows[0]['intent']) ? (string)$rows[0]['intent'] : null;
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
        return ['messages' => $messages, 'last_intent' => $last_intent];
    } catch (Throwable $e) {
        return ['messages' => [], 'last_intent' => null];
    }
}

function should_include_user_db_context($intent, $last_intent, $message) {
    if ($intent === 'casual') {
        return false;
    }
    if ($intent === 'prediction_analysis') {
        return true;
    }
    if ($last_intent === 'prediction_analysis' && $intent !== 'general') {
        return true;
    }
    // Also detect follow-up pronouns referencing an earlier prediction turn
    if ($last_intent === 'prediction_analysis' && preg_match('/\b(it|its|that run|those|compare|higher|lower|why|toxicity|size|charge)\b/i', (string)$message)) {
        return true;
    }
    return false;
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

function format_ollama_error($http_code, $raw_body, $curl_err, $model) {
    if ($curl_err !== '') {
        return [503, "Ollama service is currently offline or unreachable ({$curl_err}). Please verify your laptop, Ollama (`ollama serve`), and Cloudflare Tunnel are running."];
    }
    if ($http_code === 401 || $http_code === 403) {
        return [502, "Ollama tunnel authentication failed (HTTP {$http_code}). Please check OLLAMA_AUTH_TOKEN on Render and your local proxy."];
    }
    $decoded = $raw_body ? json_decode($raw_body, true) : null;
    $err_detail = is_array($decoded) && !empty($decoded['error']) ? (string)$decoded['error'] : "HTTP {$http_code}";
    if ($http_code === 404) {
        return [502, "Ollama error ({$err_detail}). Ensure model `{$model}` is pulled locally (`ollama pull {$model}`)."];
    }
    return [503, "Unable to reach Ollama service ({$err_detail})."];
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
$cfg = get_ollama_config();

// 1. Status endpoint
if ($action === 'status') {
    $status = check_ollama_status($cfg);
    echo json_encode([
        'ok' => true,
        'provider' => 'ollama',
        'ai_online' => $status['online'],
        'ollama_online' => $status['online'],
        'model' => $cfg['model'],
        'short_model' => $cfg['short_model'],
        'model_available' => $status['model_available'],
        'models' => $status['models'],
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

// 4. Send message exclusively to Ollama (/api/chat)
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
            'provider' => 'ollama',
            'ai_online' => false,
            'ollama_online' => false,
            'error' => 'PHP cURL extension is required to communicate with Ollama.'
        ]);
        exit;
    }

    $intent = classify_chat_intent($message);
    $history_meta = load_recent_chat_turns_with_meta($pdo, $user_id, 6);
    $recent_turns = $history_meta['messages'];
    $include_db_context = should_include_user_db_context($intent, $history_meta['last_intent'], $message);
    $user_context = $include_db_context ? build_user_nano_context($pdo, $user_id) : null;
    $system_prompt = build_system_prompt($user_context);

    $messages = array_merge(
        [['role' => 'system', 'content' => $system_prompt]],
        $recent_turns,
        [['role' => 'user', 'content' => $message]]
    );

    $payload = json_encode([
        'model'    => $cfg['model'],
        'messages' => $messages,
        'stream'   => $stream_mode,
        'options'  => [
            'temperature' => 0.3,
            'num_predict' => 1024,
        ],
    ]);

    $headers = [
        'Content-Type: application/json',
        'Accept: application/json',
    ];
    if (parse_url($cfg['chat_url'], PHP_URL_HOST) === '127.0.0.1') {
        $port = parse_url($cfg['chat_url'], PHP_URL_PORT) ?: 11434;
        $headers[] = 'Host: localhost:' . $port;
    }
    if ($cfg['token'] !== '') {
        $headers[] = 'Authorization: Bearer ' . $cfg['token'];
    }

    if ($stream_mode) {
        start_sse_headers();

        $accumulated_reply = '';
        $line_buffer = '';
        $raw_error_body = '';
        $ollama_error = null;

        $ch = curl_init($cfg['chat_url']);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_HTTPHEADER     => $headers,
            CURLOPT_RETURNTRANSFER => false,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT        => 120,
            CURLOPT_WRITEFUNCTION  => function ($curl, $chunk) use (&$accumulated_reply, &$line_buffer, &$raw_error_body, &$ollama_error) {
                $status_code = (int)curl_getinfo($curl, CURLINFO_HTTP_CODE);
                if ($status_code >= 400) {
                    $raw_error_body .= $chunk;
                    return strlen($chunk);
                }

                $line_buffer .= str_replace("\r\n", "\n", $chunk);
                while (($pos = strpos($line_buffer, "\n")) !== false) {
                    $line = trim(substr($line_buffer, 0, $pos));
                    $line_buffer = substr($line_buffer, $pos + 1);
                    if ($line === '') {
                        continue;
                    }
                    $obj = json_decode($line, true);
                    if (is_array($obj)) {
                        if (!empty($obj['error'])) {
                            $ollama_error = (string)$obj['error'];
                        }
                        if (isset($obj['message']['content']) && $obj['message']['content'] !== '') {
                            $delta = (string)$obj['message']['content'];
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

        if ($http_code < 400 && trim($line_buffer) !== '') {
            $obj = json_decode(trim($line_buffer), true);
            if (is_array($obj)) {
                if (!empty($obj['error'])) {
                    $ollama_error = (string)$obj['error'];
                }
                if (isset($obj['message']['content']) && $obj['message']['content'] !== '') {
                    $delta = (string)$obj['message']['content'];
                    $accumulated_reply .= $delta;
                    emit_sse_event('delta', ['delta' => $delta]);
                }
            }
        }

        if ($errno !== 0 || $http_code >= 400 || $ollama_error !== null || trim($accumulated_reply) === '') {
            if ($ollama_error !== null) {
                $friendly = "Ollama error: {$ollama_error}";
                $status_out = 502;
                log_chatbot_api_error('send_stream', $ollama_error, $cfg, $http_code, $errno);
            } elseif ($errno !== 0 || $http_code >= 400) {
                list($status_out, $friendly) = format_ollama_error($http_code, $raw_error_body, $curl_err, $cfg['model']);
                log_chatbot_api_error('send_stream', $friendly, $cfg, $http_code, $errno);
            } else {
                $status_out = 502;
                $friendly = 'Ollama returned an empty response. Please try again.';
                log_chatbot_api_error('send_stream', 'Empty streamed response', $cfg, $http_code, $errno);
            }

            emit_sse_event('error', [
                'ok' => false,
                'provider' => 'ollama',
                'ai_online' => false,
                'ollama_online' => false,
                'http_status' => $status_out,
                'intent' => $intent,
                'error' => $friendly
            ]);
            exit;
        }

        $saved = save_chat_log($pdo, $user_id, $session_id, $message, trim($accumulated_reply), $intent);
        emit_sse_event('done', [
            'ok' => true,
            'provider' => 'ollama',
            'ai_online' => true,
            'ollama_online' => true,
            'model' => $cfg['model'],
            'short_model' => $cfg['short_model'],
            'intent' => $intent,
            'reply' => trim($accumulated_reply),
            'created_at' => $saved['created_at'] ?? format_app_datetime(chatbot_utc_timestamp()),
        ]);
        exit;
    }

    // Ollama non-streaming JSON mode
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
        list($status_out, $friendly) = format_ollama_error($http_code, (string)$response_body, $curl_err, $cfg['model']);
        log_chatbot_api_error('send_json', $friendly, $cfg, $http_code, $errno);
        http_response_code($status_out);
        echo json_encode([
            'ok' => false,
            'provider' => 'ollama',
            'ai_online' => false,
            'ollama_online' => false,
            'intent' => $intent,
            'error' => $friendly
        ]);
        exit;
    }

    $decoded = json_decode($response_body, true);
    $reply = trim((string)($decoded['message']['content'] ?? ''));

    if ($reply === '') {
        log_chatbot_api_error('send_json', 'Empty JSON response from Ollama', $cfg, $http_code, $errno);
        http_response_code(502);
        echo json_encode([
            'ok' => false,
            'provider' => 'ollama',
            'ai_online' => false,
            'ollama_online' => false,
            'intent' => $intent,
            'error' => 'Ollama returned an empty response.'
        ]);
        exit;
    }

    $saved = save_chat_log($pdo, $user_id, $session_id, $message, $reply, $intent);
    echo json_encode([
        'ok' => true,
        'provider' => 'ollama',
        'ai_online' => true,
        'ollama_online' => true,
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
