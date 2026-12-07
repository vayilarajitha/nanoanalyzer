import AsyncStorage from '@react-native-async-storage/async-storage';

// Existing PHP Backend Connector (matches tests/test_config.py BASE_URL and local PHP servers)
const DEFAULT_BACKEND_URL = 'https://nanoanalyzer.onrender.com';
const LEGACY_DEAD_URL = 'http://172.18.100.13/nanoanalyzer';
const BACKEND_URL_KEY = '@nanoanalyzer_backend_url';

let backendBaseUrl = DEFAULT_BACKEND_URL;
let backendStatus = { reachable: false, mode: 'Connecting...', lastError: '' };

export async function initBackendUrl() {
  try {
    const saved = await AsyncStorage.getItem(BACKEND_URL_KEY);
    if (saved && saved.trim() && saved.trim() !== LEGACY_DEAD_URL) {
      backendBaseUrl = saved.trim().replace(/\/+$/, '');
    } else if (saved === LEGACY_DEAD_URL) {
      await AsyncStorage.setItem(BACKEND_URL_KEY, DEFAULT_BACKEND_URL);
      backendBaseUrl = DEFAULT_BACKEND_URL;
    }
  } catch {
    // Ignore storage read errors
  }
  return backendBaseUrl;
}

export function getBackendUrl() {
  return backendBaseUrl;
}

export async function setBackendUrl(url) {
  backendBaseUrl = (url || DEFAULT_BACKEND_URL).trim().replace(/\/+$/, '');
  try {
    await AsyncStorage.setItem(BACKEND_URL_KEY, backendBaseUrl);
  } catch {
    // Ignore storage write errors
  }
}

export function getBackendStatus() {
  return { ...backendStatus };
}

function toFormBody(params) {
  return Object.keys(params)
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k] ?? '')}`)
    .join('&');
}

function decodeHtml(str = '') {
  return str
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractAlertError(html = '') {
  const match = html.match(/<div[^>]*class="[^"]*alert-danger[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  return match ? decodeHtml(match[1]) : '';
}

export function extractVerifyOtpFromHtml(html = '') {
  const match = html.match(/Verification Code[\s\S]*?(\d{6})<\/div>/i);
  return match ? match[1] : null;
}

export function parsePhpIndexStats(html = '') {
  if (!html) return null;
  const nums = [...html.matchAll(/<div[^>]*class="[^"]*stat-number[^"]*"[^>]*>([^<]+)<\/div>/gi)].map((m) =>
    parseInt(decodeHtml(m[1]).replace(/[^\d]/g, ''), 10)
  );
  if (nums.length >= 3 && nums.every((n) => !Number.isNaN(n))) {
    return {
      dataset_count: nums[0],
      prediction_count: nums[1],
      experiment_count: nums[2],
    };
  }
  return null;
}

export function parsePhpDashboard(html = '') {
  if (!html || !html.includes('Research Dashboard')) return null;

  const statMatches = [
    ...html.matchAll(/<div[^>]*class="[^"]*stat-number[^"]*"[^>]*>([^<]+)<\/div>/gi),
  ].map((m) => decodeHtml(m[1]));

  let userStats = null;
  if (statMatches.length >= 4) {
    const predCount = parseInt(statMatches[0].replace(/[^\d]/g, ''), 10);
    const dsCount = parseInt(statMatches[1].replace(/[^\d]/g, ''), 10);
    const meanRaw = parseFloat(statMatches[2].replace(/[^\d.]/g, ''));
    const expCount = parseInt(statMatches[3].replace(/[^\d]/g, ''), 10);
    userStats = {
      prediction_count: Number.isNaN(predCount) ? 0 : predCount,
      dataset_count: Number.isNaN(dsCount) ? 0 : dsCount,
      mean_uptake: Number.isNaN(meanRaw) ? null : meanRaw,
      experiment_count: Number.isNaN(expCount) ? 0 : expCount,
    };
  }

  let chartData = null;
  const chartMatch = html.match(/window\.nanoChartData\s*=\s*(\{[\s\S]*?\});/);
  if (chartMatch) {
    try {
      chartData = JSON.parse(chartMatch[1]);
    } catch {
      chartData = null;
    }
  }

  const recentRows = [];
  const tbodyMatch = html.match(/<tbody>([\s\S]*?)<\/tbody>/i);
  if (tbodyMatch) {
    const rows = [...tbodyMatch[1].matchAll(/<tr>([\s\S]*?)<\/tr>/gi)];
    for (const rowMatch of rows) {
      const rowHtml = rowMatch[1];
      if (rowHtml.includes('No simulation history')) continue;
      const tds = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => decodeHtml(m[1]));
      const idMatch = rowHtml.match(/results\.php\?id=([^"&\s']+)/i);
      if (tds.length >= 8) {
        recentRows.push({
          id: idMatch ? idMatch[1] : `dash-sim-${recentRows.length + 1}`,
          timestamp: tds[0] || '',
          inputs: {
            name: tds[1] || 'Simulation',
            material: tds[2] || 'Gold (Au)',
            nanoparticle_type: 'Polymeric',
            size_nm: parseFloat(tds[3].replace(/[^\d.-]/g, '')) || 45,
            charge_mv: parseFloat(tds[4].replace(/[^\d.-]/g, '')) || 0,
            cell_type: tds[5] || 'HeLa',
            exposure_time: 6,
            concentration: 50,
          },
          predictedUptake: parseFloat(tds[6].replace(/[^\d.-]/g, '')) || 0,
          predictedToxicity: parseFloat(tds[7].replace(/[^\d.-]/g, '')) || 0,
          deliveryScore: 0,
          diffusionScore: 0,
          drugReleaseRate: 0,
          confidenceScore: 95.0,
          mechanism: '',
          recommendation: '',
          deterministicHash: '',
          curvePoints: [],
          serverDetailed: false,
        });
      }
    }
  }

  return { userStats, chartData, recentRows };
}

export function parsePhpDatasets(html = '') {
  if (!html || !html.includes('Nanoparticle Dataset Manager')) return null;
  const tbodyMatch = html.match(/<tbody>([\s\S]*?)<\/tbody>/i);
  if (!tbodyMatch) return [];
  const rows = [...tbodyMatch[1].matchAll(/<tr>([\s\S]*?)<\/tr>/gi)];
  const parsed = [];
  for (const rowMatch of rows) {
    const rowHtml = rowMatch[1];
    if (rowHtml.includes('colspan="9"') || rowHtml.includes('No datasets found')) continue;
    const tds = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => decodeHtml(m[1]));
    const idMatch = rowHtml.match(/name="id"\s+value="([^"]+)"/i);
    if (tds.length >= 8) {
      const chargeNum = parseFloat(tds[4].replace(/[^\d.-]/g, ''));
      const sizeNum = parseFloat(tds[3].replace(/[^\d.-]/g, ''));
      const uptakeNum = parseFloat(tds[6].replace(/[^\d.-]/g, ''));
      const toxNum = parseFloat(tds[7].replace(/[^\d.-]/g, ''));
      parsed.push({
        id: idMatch ? idMatch[1] : `php-ds-${parsed.length + 1}`,
        name: tds[0] || 'Dataset',
        core_material: tds[1] || 'Gold (Au)',
        nanoparticle_type: tds[2] || 'Inorganic',
        size_nm: Number.isNaN(sizeNum) ? 45 : sizeNum,
        surface_charge_mv: Number.isNaN(chargeNum) ? 0 : chargeNum,
        cell_type: tds[5] || 'HeLa',
        uptake_efficiency_percent: Number.isNaN(uptakeNum) ? 0 : uptakeNum,
        toxicity_score: Number.isNaN(toxNum) ? 0 : toxNum,
        notes: '',
      });
    }
  }
  return parsed;
}

export function parsePhpHistory(html = '') {
  if (!html || !html.includes('Analysis History')) return null;
  const tbodyMatch = html.match(/<tbody>([\s\S]*?)<\/tbody>/i);
  if (!tbodyMatch) return [];
  const rows = [...tbodyMatch[1].matchAll(/<tr>([\s\S]*?)<\/tr>/gi)];
  const parsed = [];
  for (const rowMatch of rows) {
    const rowHtml = rowMatch[1];
    if (rowHtml.includes('No simulation history')) continue;
    const tds = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => decodeHtml(m[1]));
    const idMatch =
      rowHtml.match(/results\.php\?id=([^"&\s']+)/i) ||
      rowHtml.match(/name="id"\s+value="([^"]+)"/i);
    if (tds.length >= 8) {
      const sizeNum = parseFloat(tds[3].replace(/[^\d.-]/g, '')) || 45;
      const uptake = parseFloat(tds[5].replace(/[^\d.-]/g, '')) || 0;
      const toxicity = parseFloat(tds[6].replace(/[^\d.-]/g, '')) || 0;
      const delivery = parseFloat(tds[7].replace(/[^\d.-]/g, '')) || 0;
      parsed.push({
        id: idMatch ? idMatch[1] : `php-sim-${parsed.length + 1}`,
        timestamp: tds[0] || '',
        inputs: {
          name: tds[1] || 'Simulation',
          material: tds[2] || 'Gold (Au)',
          nanoparticle_type: 'Polymeric',
          size_nm: sizeNum,
          charge_mv: 20,
          cell_type: tds[4] || 'HeLa',
          exposure_time: 6,
          concentration: 50,
        },
        predictedUptake: uptake,
        predictedToxicity: toxicity,
        deliveryScore: delivery,
        diffusionScore: Math.min(99, Math.round((uptake * 0.8 + 20) * 10) / 10),
        drugReleaseRate: Math.round(uptake * 0.33 * 10) / 10,
        confidenceScore: 95.0,
        mechanism:
          sizeNum <= 25
            ? 'Direct Membrane Translocation / Caveolae-Mediated'
            : sizeNum <= 80
            ? 'Clathrin-Mediated Endocytosis'
            : 'Caveolae-Mediated Endocytosis',
        recommendation: '',
        deterministicHash: idMatch ? String(idMatch[1]).slice(0, 12) : '',
        curvePoints: [],
        serverDetailed: false,
      });
    }
  }
  return parsed;
}

export function parsePhpResultDetail(html = '', idHint = '') {
  if (!html || !html.includes('Cellular Uptake')) return null;

  const idMatch = html.match(/ID:\s*#([^<\s]+)/i);
  const titleMatch = html.match(/<h2 class="text-white fw-bold mb-0">([\s\S]*?)<\/h2>/i);
  const tsBadgeMatch = html.match(/bi-clock-history[^>]*><\/i>\s*([^<]+)<\/span>/i);

  const uptakeMatch = html.match(/Cellular Uptake<\/div>\s*<div[^>]*>([\d.]+)%/i);
  const toxMatch = html.match(/Cytotoxicity Index<\/div>\s*<div[^>]*>([\d.]+)<\/div>/i);
  const delivMatch = html.match(/Delivery Score<\/div>\s*<div[^>]*>([\d.]+)<\/div>/i);
  const confMatch = html.match(/Model Confidence<\/div>\s*<div[^>]*>([\d.]+)%/i);

  const paramRows = {};
  const trs = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/gi)];
  for (const tr of trs) {
    const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => decodeHtml(m[1]));
    if (tds.length === 2) {
      paramRows[tds[0]] = tds[1];
    }
  }

  const mechMatch = html.match(/Primary Internalisation Pathway<\/div>\s*<div[^>]*>([\s\S]*?)<\/div>/i);
  const recMatch = html.match(/Analytical Conclusion &amp; Recommendation<\/div>\s*<p[^>]*>([\s\S]*?)<\/p>/i);
  const hashMatch = html.match(/Deterministic Verification Signature<\/div>\s*<code[^>]*>([\s\S]*?)<\/code>/i);

  const sizeNum = parseFloat((paramRows['Particle Diameter'] || '45').replace(/[^\d.-]/g, '')) || 45;
  const chargeNum = parseFloat((paramRows['Zeta Potential (Charge)'] || '0').replace(/[^\d.-]/g, '')) || 0;
  const timeNum = parseFloat((paramRows['Exposure Time'] || '6').replace(/[^\d.-]/g, '')) || 6;
  const doseNum = parseFloat((paramRows['Concentration Dose'] || '50').replace(/[^\d.-]/g, '')) || 50;

  return {
    id: idMatch ? decodeHtml(idMatch[1]) : idHint || `res-${Date.now()}`,
    timestamp: tsBadgeMatch ? decodeHtml(tsBadgeMatch[1]).replace(/\s*IST\s*$/i, '') : 'Recent',
    inputs: {
      name: titleMatch ? decodeHtml(titleMatch[1]) : 'Simulation Result',
      material: paramRows['Core Material'] || 'Gold (Au)',
      nanoparticle_type: paramRows['Category Type'] || 'Polymeric',
      size_nm: sizeNum,
      charge_mv: chargeNum,
      cell_type: paramRows['Target Cell Line'] || 'HeLa',
      exposure_time: timeNum,
      concentration: doseNum,
    },
    predictedUptake: uptakeMatch ? parseFloat(uptakeMatch[1]) : 0,
    predictedToxicity: toxMatch ? parseFloat(toxMatch[1]) : 0,
    deliveryScore: delivMatch ? parseFloat(delivMatch[1]) : 0,
    confidenceScore: confMatch ? parseFloat(confMatch[1]) : 95.0,
    diffusionScore: 0,
    drugReleaseRate: 0,
    mechanism: mechMatch ? decodeHtml(mechMatch[1]) : 'Clathrin-Mediated Endocytosis',
    recommendation: recMatch ? decodeHtml(recMatch[1]) : '',
    deterministicHash: hashMatch ? decodeHtml(hashMatch[1]) : '',
    curvePoints: [],
    serverDetailed: true,
  };
}

export function parsePhpExperiments(html = '') {
  if (!html || !html.includes('Laboratory Experiment Tracker')) return null;
  const blocks = html.split(/<div class="col-md-6 col-lg-4">/i).slice(1);
  const parsed = [];
  for (const block of blocks) {
    const statusMatch = block.match(/class="badge badge-tech [^"]*">([\s\S]*?)<\/span>/i);
    const timeMatch = block.match(/<small class="text-muted font-mono">([\s\S]*?)<\/small>/i);
    const titleMatch = block.match(/<h5[^>]*>([\s\S]*?)<\/h5>/i);
    const descMatch = block.match(/<p class="text-muted small mb-3">([\s\S]*?)<\/p>/i);
    const matMatch = block.match(/Material:\s*<strong[^>]*>([\s\S]*?)<\/strong>/i);
    const sizeMatch = block.match(/Particle Size:\s*<strong[^>]*>([\d.]+)/i);
    const cellMatch = block.match(/Target Cell Line:\s*<strong[^>]*>([\s\S]*?)<\/strong>/i);
    const idMatch = block.match(/name="id"\s+value="([^"]+)"/i);
    if (titleMatch) {
      parsed.push({
        id: idMatch ? idMatch[1] : `php-exp-${parsed.length + 1}`,
        status: statusMatch ? decodeHtml(statusMatch[1]) : 'Planned',
        created_at: timeMatch ? decodeHtml(timeMatch[1]) : '',
        title: decodeHtml(titleMatch[1]),
        description: descMatch ? decodeHtml(descMatch[1]) : '',
        core_material: matMatch ? decodeHtml(matMatch[1]) : 'Gold (Au)',
        nanoparticle_type: 'Polymeric',
        particle_size_nm: sizeMatch ? parseFloat(sizeMatch[1]) : 45,
        target_cell_line: cellMatch ? decodeHtml(cellMatch[1]) : 'HeLa',
      });
    }
  }
  return parsed;
}

export function parsePhpNotifications(html = '') {
  if (!html || !html.includes('Notifications Center')) return null;
  const items = [
    ...html.matchAll(
      /<div class="list-group-item[\s\S]*?<h6[^>]*>([\s\S]*?)<\/h6>[\s\S]*?<small[^>]*>([\s\S]*?)<\/small>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/gi
    ),
  ];
  return items.map((m, idx) => ({
    id: `php-note-${idx + 1}`,
    title: decodeHtml(m[1]),
    created_at: decodeHtml(m[2]),
    message: decodeHtml(m[3]),
    type: 'info',
    is_read: false,
  }));
}

export function parsePhpProfile(html = '') {
  if (!html || !html.includes('Researcher Profile')) return null;
  const fullNameMatch = html.match(/name="full_name"[^>]*value="([^"]*)"/i);
  const instMatch = html.match(/name="institution"[^>]*value="([^"]*)"/i);
  const bioMatch = html.match(/name="bio"[^>]*>([\s\S]*?)<\/textarea>/i);
  const roleMatch = html.match(/badge badge-tech primary">([\s\S]*?)<\/span>/i);
  if (!fullNameMatch) return null;
  return {
    full_name: decodeHtml(fullNameMatch[1]),
    institution: instMatch ? decodeHtml(instMatch[1]) : 'Biomedical Lab',
    bio: bioMatch ? decodeHtml(bioMatch[1]) : '',
    role: roleMatch ? decodeHtml(roleMatch[1]).toLowerCase() : 'researcher',
  };
}

export function parsePhpAdmin(html = '') {
  if (!html || !html.includes('Registered User Management')) return null;
  const tbodies = [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/gi)];
  const usersList = [];
  if (tbodies[0]) {
    const rows = [...tbodies[0][1].matchAll(/<tr>([\s\S]*?)<\/tr>/gi)];
    for (const r of rows) {
      const tds = [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => decodeHtml(m[1]));
      const idMatch = r[1].match(/name="user_id"\s+value="([^"]+)"/i);
      if (tds.length >= 6) {
        usersList.push({
          id: idMatch ? idMatch[1] : `usr-${usersList.length + 1}`,
          full_name: tds[1],
          username: tds[2],
          email: tds[3],
          institution: tds[4],
          role: tds[5].toLowerCase(),
        });
      }
    }
  }

  const chatLogs = [];
  if (tbodies[1]) {
    const rows = [...tbodies[1][1].matchAll(/<tr>([\s\S]*?)<\/tr>/gi)];
    for (const r of rows) {
      if (r[1].includes('No chatbot interaction logs')) continue;
      const tds = [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => decodeHtml(m[1]));
      if (tds.length >= 6) {
        chatLogs.push({
          id: tds[0],
          full_name: tds[1],
          user_message: tds[2],
          bot_response: tds[3],
          intent: tds[4],
          created_at: tds[5],
        });
      }
    }
  }

  const statNums = [
    ...html.matchAll(/<div[^>]*class="[^"]*stat-number[^"]*"[^>]*>([^<]+)<\/div>/gi),
  ].map((m) => parseInt(decodeHtml(m[1]).replace(/[^\d]/g, ''), 10));

  return {
    usersList,
    chatLogs,
    totalSimulations: statNums.length >= 3 && !Number.isNaN(statNums[2]) ? statNums[2] : null,
  };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      credentials: 'include',
      signal: controller.signal,
    });
    return res;
  } finally {
    clearTimeout(id);
  }
}

export async function pingBackend() {
  try {
    const res = await fetchWithTimeout(`${backendBaseUrl}/health.php`, { method: 'GET' }, 8000);
    const text = await res.text();
    if (res.ok && text.includes('OK')) {
      backendStatus = { reachable: true, mode: 'Live Server Synced', lastError: '' };
      return { ok: true, status: backendStatus };
    }
    backendStatus = { reachable: false, mode: 'Local Engine Fallback', lastError: `HTTP ${res.status}` };
    return { ok: false, status: backendStatus };
  } catch (e) {
    backendStatus = { reachable: false, mode: 'Local Engine Fallback', lastError: e.message || 'Unreachable' };
    return { ok: false, status: backendStatus };
  }
}

export async function postFormToPhp(path, fields) {
  try {
    const res = await fetchWithTimeout(`${backendBaseUrl}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: toFormBody(fields),
    });
    const html = await res.text();
    const hasDbError =
      html.includes('Database connection error') ||
      html.includes('Unable to establish connection');
    const hasLoginError = html.includes('Invalid email/username or password credentials');
    if (hasDbError) {
      backendStatus = {
        reachable: true,
        mode: 'Backend DB Unavailable',
        lastError: 'Database connection error',
      };
      return { ok: false, reason: 'db_error', html };
    }
    if (hasLoginError) {
      return { ok: false, reason: 'invalid_credentials', html };
    }
    const alertError = extractAlertError(html);
    if (
      alertError &&
      (path === 'register.php' ||
        path === 'login.php' ||
        path === 'forgot_password.php' ||
        path === 'verify_otp.php' ||
        path === 'predict.php')
    ) {
      return { ok: false, reason: 'validation_error', error: alertError, html };
    }
    backendStatus = { reachable: true, mode: 'Live Server Synced', lastError: '' };
    return { ok: true, url: res.url || '', html };
  } catch (e) {
    return { ok: false, reason: 'network_error', error: e.message };
  }
}

export async function getFromPhp(path) {
  try {
    const res = await fetchWithTimeout(`${backendBaseUrl}/${path}`, { method: 'GET' }, 12000);
    const html = await res.text();
    const isPublicIndex = path === 'index.php' || path === '';
    const redirectedToLogin =
      !isPublicIndex &&
      ((res.url && res.url.includes('login.php')) || html.includes('Biomedical Simulation System Login'));
    return { ok: res.ok && !redirectedToLogin, url: res.url || '', html, redirectedToLogin };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}
