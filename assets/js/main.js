/**
 * NanoAnalyzer Universal JavaScript Controller
 * Core interactions, Ollama Llama 3.2 smart chatbot controller & notification toasts
 */

document.addEventListener('DOMContentLoaded', function () {
  initChatbot();
  initSidebarToggle();
});

// Toast Notification Helper
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container') || createToastContainer();
  const toast = document.createElement('div');
  toast.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show glass-panel text-white shadow-lg`;
  toast.style.minWidth = '300px';
  toast.innerHTML = `
    <div class="d-flex align-items-center">
      <i class="bi bi-${type === 'success' ? 'check-circle' : 'info-circle'} me-2 fs-5"></i>
      <div>${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white ms-auto" data-bs-dismiss="alert"></button>
    </div>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function createToastContainer() {
  const container = document.createElement('div');
  container.id = 'toast-container';
  container.className = 'position-fixed top-0 end-0 p-3';
  container.style.zIndex = '99999';
  document.body.appendChild(container);
  return container;
}

// Sidebar Toggle logic
function initSidebarToggle() {
  const toggleBtn = document.getElementById('sidebar-toggle-btn');
  const sidebar = document.getElementById('sidebar-wrapper');
  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', function () {
      sidebar.classList.toggle('collapsed');
      if (sidebar.style.marginLeft === '-260px') {
        sidebar.style.marginLeft = '0px';
      } else {
        sidebar.style.marginLeft = '-260px';
      }
    });
  }
}

// Helper to sanitize HTML strings
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Safe lightweight markdown formatting after escaping HTML
function formatChatMarkdown(rawText) {
  const escaped = escapeHtml(rawText || '');
  return escaped
    .replace(/`([^`]+)`/g, '<code class="chat-inline-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

// Offline Biophysical & General Conversation Fallback Resolver (used only on public pages or if Ollama is unavailable)
function isCasualGreeting(userMsg) {
  const clean = (userMsg || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  return /^(hi+|hello+|hey+|hii+|hola|yo|sup|good morning|good afternoon|good evening|how are you|how r u|how are you doing|whats up|what is up|who are you|what are you|what can you do|thanks?|thank you|thx|bye+|goodbye|see you)$/.test(clean) || clean.includes('joke');
}

function resolveBotResponse(userMsg) {
  const raw = (userMsg || '').trim();
  const msgLower = raw.toLowerCase();
  const clean = msgLower.replace(/[^a-z0-9\s]/g, '').trim();

  // 1. Natural greetings & casual conversation (no nanoparticle recommendations)
  if (/^(hi+|hello+|hey+|hii+|hola|yo|sup|good morning|good afternoon|good evening)$/.test(clean)) {
    return "Hello! I'm NanoBot, your NanoAnalyzer assistant. How can I help you today?";
  }
  if (/^(how are you|how r u|how are you doing|whats up|what is up)$/.test(clean)) {
    return "I'm doing great, thanks for asking! How can I assist you today?";
  }
  if (/^(who are you|what are you|what can you do|help)$/.test(clean)) {
    return "I'm NanoBot! I can chat about general topics, explain NanoAnalyzer features, discuss nanoparticle science, and analyze your saved predictions when you're signed in with Ollama connected.";
  }
  if (/^(thanks?|thank you|thx)$/.test(clean)) {
    return "You're welcome! Let me know if there's anything else I can help with.";
  }
  if (/^(bye+|goodbye|see you)$/.test(clean)) {
    return "Goodbye! Have a great day!";
  }
  if (clean.includes('joke')) {
    return "Why do programmers prefer dark mode? Because light attracts bugs!";
  }

  // 2. NanoAnalyzer project & domain-specific scientific guidance
  if (msgLower.includes('nanoanalyzer') || msgLower.includes('predict.php') || msgLower.includes('methodology') || msgLower.includes('formula')) {
    return "NanoAnalyzer simulates nanoparticle cellular uptake, cytotoxicity, and delivery efficiency using a deterministic biophysical model combining a 45 nm Gaussian size-uptake curve, zeta potential electrostatics, core material affinity, cell-line receptor modifiers, and Michaelis-Menten exposure time kinetics.";
  } else if (msgLower.includes('size') || msgLower.includes('optimal') || msgLower.includes('diameter')) {
    return "In thermodynamic receptor-mediated endocytosis models, 40nm to 50nm diameter nanoparticles exhibit optimal cellular wrapping enthalpy and maximum internalisation rates. Particles below 20nm diffuse out rapidly, while particles above 100nm experience kinetic steric hindrance.";
  } else if (msgLower.includes('charge') || msgLower.includes('zeta') || msgLower.includes('surface')) {
    return "Cationic (positively charged, +15mV to +35mV) nanoparticles bind strongly to negatively charged sialic acid and proteoglycans on cell membranes via electrostatic attraction, enhancing uptake by up to 45%, though higher charges (>+40mV) increase membrane lysis cytotoxicity.";
  } else if (msgLower.includes('pathway') || msgLower.includes('mechanism') || msgLower.includes('endocytosis')) {
    return "Nanoparticle cellular entry operates through 4 distinct pathways: 1) Clathrin-mediated endocytosis (~50-100nm), 2) Caveolae-mediated endocytosis (~20-80nm, bypassing lysosomes), 3) Macropinocytosis (>200nm), and 4) Direct membrane translocation (very small charged dots).";
  } else if (msgLower.includes('toxic') || msgLower.includes('viability') || msgLower.includes('cytotoxicity')) {
    return "Cytotoxicity is directly correlated with reactive oxygen species (ROS) generation, core material dissolution (e.g. unpassivated Quantum Dots or Zinc Oxide), and high positive zeta potential. Gold and PLGA exhibit low toxicity indices under 15%.";
  } else if (msgLower.includes('hela') || msgLower.includes('cancer') || msgLower.includes('cell')) {
    return "Cancerous cell lines such as HeLa and MDA-MB-231 feature overexpressed EGFR and transferrin receptors, exhibiting 30-60% higher baseline uptake rates compared to normal non-cancerous somatic cells (e.g. HEK293).";
  }

  return "I'm currently in lightweight offline mode because the Ollama (llama3.2:latest) service isn't reachable right now. Once Ollama is connected, I can answer general questions as well as analyze your saved NanoAnalyzer predictions!";
}

function isPredictionPersonalQuery(text) {
  const m = (text || '').toLowerCase();
  const markers = ['my prediction', 'my uptake', 'highest uptake', 'highest predicted', 'my result', 'my simulation', 'my data', 'my chart', 'my dataset', 'my experiment', 'compare my'];
  return markers.some(k => m.includes(k));
}

// Reusable NanoBot Chat Controller (shared by full-page chatbot.php and floating modal)
function initNanoChatController(opts) {
  const chatBody = document.getElementById(opts.bodyId);
  const chatInput = document.getElementById(opts.inputId);
  const sendBtn = document.getElementById(opts.sendBtnId);
  const clearBtn = opts.clearBtnId ? document.getElementById(opts.clearBtnId) : null;
  const statusText = opts.statusTextId ? document.getElementById(opts.statusTextId) : null;
  const statusBadge = opts.statusBadgeId ? document.getElementById(opts.statusBadgeId) : null;

  if (!chatBody || !chatInput || !sendBtn) return null;

  let isSending = false;
  let historyLoaded = false;

  function scrollToBottom() {
    chatBody.scrollTop = chatBody.scrollHeight;
  }

  function createMessageRow(sender, content, timestamp = '') {
    const row = document.createElement('div');
    row.className = `chat-msg-row ${sender}`;

    const avatar = document.createElement('div');
    avatar.className = `chat-avatar ${sender}`;
    avatar.innerHTML = sender === 'user' ? '<i class="bi bi-person-fill"></i>' : '<i class="bi bi-robot"></i>';

    const msgWrap = document.createElement('div');
    msgWrap.className = `chat-msg-wrap ${sender}`;

    const bubble = document.createElement('div');
    bubble.className = `chat-msg ${sender}`;
    bubble.innerHTML = formatChatMarkdown(content);

    msgWrap.appendChild(bubble);

    if (timestamp) {
      const timeEl = document.createElement('div');
      timeEl.className = 'chat-msg-time';
      timeEl.textContent = timestamp;
      msgWrap.appendChild(timeEl);
    }

    if (sender === 'user') {
      row.appendChild(msgWrap);
      row.appendChild(avatar);
    } else {
      row.appendChild(avatar);
      row.appendChild(msgWrap);
    }

    chatBody.appendChild(row);
    scrollToBottom();
    return { row, bubble, msgWrap };
  }

  function appendTypingIndicator() {
    const row = document.createElement('div');
    row.className = 'chat-msg-row bot';
    row.innerHTML = `
      <div class="chat-avatar bot"><i class="bi bi-robot"></i></div>
      <div class="chat-msg bot typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    `;
    chatBody.appendChild(row);
    scrollToBottom();
    return row;
  }

  function renderWelcomeAndChips() {
    chatBody.innerHTML = '';
    createMessageRow('bot', opts.welcomeText);

    if (Array.isArray(opts.chips) && opts.chips.length > 0) {
      const chipsWrap = document.createElement('div');
      chipsWrap.className = 'chat-suggestions';
      opts.chips.forEach((chipText) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = opts.chipClass || 'chip-btn';
        btn.textContent = chipText;
        btn.addEventListener('click', function () {
          chatInput.value = chipText;
          handleSend();
        });
        chipsWrap.appendChild(btn);
      });
      chatBody.appendChild(chipsWrap);
    }
    scrollToBottom();
  }

  async function refreshStatus() {
    try {
      const res = await fetch('chatbot_api.php?action=status', { credentials: 'same-origin' });
      if (res.status === 401) {
        if (statusText) {
          statusText.textContent = '● Sign in for live prediction AI';
          statusText.className = 'text-amber font-semibold';
        }
        return;
      }
      const data = await res.json();
      const providerLabel = 'Ollama';
      const modelLabel = data.short_model || data.model || 'llama3.2:latest';
      const online = Boolean(data.ai_online ?? data.ollama_online);

      if (online && data.model_available) {
        if (statusText) {
          statusText.textContent = `● ${providerLabel} Online · ${modelLabel}`;
          statusText.className = 'text-emerald font-semibold';
        }
        if (statusBadge) {
          statusBadge.innerHTML = `<i class="bi bi-cpu-fill me-1"></i> ${providerLabel} Active (${escapeHtml(modelLabel)})`;
          statusBadge.className = 'badge badge-tech emerald px-3 py-2';
        }
      } else if (online && !data.model_available) {
        if (statusText) {
          statusText.textContent = `● Model '${modelLabel}' missing in ${providerLabel}`;
          statusText.className = 'text-amber font-semibold';
        }
        if (statusBadge) {
          statusBadge.innerHTML = `<i class="bi bi-exclamation-triangle me-1"></i> Pull ${escapeHtml(modelLabel)}`;
          statusBadge.className = 'badge badge-tech rose px-3 py-2';
        }
      } else {
        if (statusText) {
          statusText.textContent = '● Ollama Offline (Check laptop & tunnel)';
          statusText.className = 'text-rose font-semibold';
        }
        if (statusBadge) {
          statusBadge.innerHTML = `<i class="bi bi-wifi-off me-1"></i> ${providerLabel} Offline`;
          statusBadge.className = 'badge badge-tech rose px-3 py-2';
        }
      }
    } catch (e) {
      if (statusText) {
        statusText.textContent = '● Connection check unavailable';
        statusText.className = 'text-muted font-semibold';
      }
    }
  }

  async function loadHistory() {
    if (historyLoaded) return;
    try {
      const res = await fetch('chatbot_api.php?action=history', { credentials: 'same-origin' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok && Array.isArray(data.history) && data.history.length > 0) {
        chatBody.innerHTML = '';
        createMessageRow('bot', opts.welcomeText);
        data.history.forEach((item) => {
          createMessageRow('user', item.user_message, item.created_at || '');
          createMessageRow('bot', item.bot_response, item.created_at || '');
        });
      }
      historyLoaded = true;
    } catch (e) {
      // Keep welcome message on failure
    }
  }

  async function handleClear() {
    if (isSending) return;
    try {
      const res = await fetch('chatbot_api.php?action=clear', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear' })
      });
      if (res.ok) {
        renderWelcomeAndChips();
        showToast('Conversation history cleared.', 'success');
      } else {
        renderWelcomeAndChips();
      }
    } catch (e) {
      renderWelcomeAndChips();
    }
  }

  async function handleSend() {
    if (isSending) return;
    const text = chatInput.value.trim();
    if (!text) return;

    isSending = true;
    sendBtn.disabled = true;
    createMessageRow('user', text);
    chatInput.value = '';

    const typingRow = appendTypingIndicator();

    try {
      const response = await fetch('chatbot_api.php?action=send', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, stream: true })
      });

      const contentType = response.headers.get('Content-Type') || '';

      // Handle unauthenticated (401) or JSON error response
      if (!contentType.includes('text/event-stream')) {
        typingRow.remove();
        let data = null;
        try {
          data = await response.json();
        } catch (parseErr) {
          data = null;
        }

        if (response.status === 401) {
          if (opts.allowOfflineFallback && !isPredictionPersonalQuery(text)) {
            createMessageRow('bot', resolveBotResponse(text));
          } else {
            createMessageRow('bot', 'Please sign in to your NanoAnalyzer account to use the NanoBot AI Assistant and analyze your saved predictions.');
          }
        } else if (data && data.ok && data.reply) {
          createMessageRow('bot', data.reply, data.created_at || '');
        } else {
          const errMsg = (data && data.error) ? data.error : 'Unable to get a response from the AI service.';
          if (opts.allowOfflineFallback && !isPredictionPersonalQuery(text)) {
            const fallbackReply = resolveBotResponse(text);
            const showErrPrefix = !isCasualGreeting(text);
            createMessageRow('bot', showErrPrefix ? `${errMsg}\n\n[Offline Fallback]\n${fallbackReply}` : fallbackReply);
          } else {
            createMessageRow('bot', errMsg);
          }
        }
        return;
      }

      // Stream SSE chunks incrementally
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let sseBuffer = '';
      let fullText = '';
      let botRowObj = null;
      let receivedError = false;

      const processSseEvent = (rawBlock) => {
        const lines = rawBlock.split('\n');
        let eventName = 'message';
        let dataLines = [];
        lines.forEach((line) => {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        });
        if (dataLines.length === 0) return;

        let payload = null;
        try {
          payload = JSON.parse(dataLines.join('\n'));
        } catch (e) {
          return;
        }

        if (eventName === 'delta' && payload.delta) {
          if (!botRowObj) {
            typingRow.remove();
            botRowObj = createMessageRow('bot', '');
          }
          fullText += payload.delta;
          botRowObj.bubble.innerHTML = formatChatMarkdown(fullText);
          scrollToBottom();
        } else if (eventName === 'error') {
          receivedError = true;
          typingRow.remove();
          const errText = payload.error || 'AI service is currently unavailable.';
          if (opts.allowOfflineFallback && !isPredictionPersonalQuery(text)) {
            const fallbackReply = resolveBotResponse(text);
            const showErrPrefix = !isCasualGreeting(text);
            createMessageRow('bot', showErrPrefix ? `${errText}\n\n[Offline Fallback]\n${fallbackReply}` : fallbackReply);
          } else if (botRowObj) {
            botRowObj.bubble.innerHTML = formatChatMarkdown(fullText + '\n\n' + errText);
          } else {
            createMessageRow('bot', errText);
          }
          refreshStatus();
        } else if (eventName === 'done') {
          if (typingRow.parentNode) typingRow.remove();
          if (!botRowObj && payload.reply) {
            botRowObj = createMessageRow('bot', payload.reply, payload.created_at || '');
          } else if (botRowObj && payload.created_at) {
            const timeEl = document.createElement('div');
            timeEl.className = 'chat-msg-time';
            timeEl.textContent = payload.created_at;
            botRowObj.msgWrap.appendChild(timeEl);
          }
          scrollToBottom();
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
        let sepIdx;
        while ((sepIdx = sseBuffer.indexOf('\n\n')) !== -1) {
          const block = sseBuffer.slice(0, sepIdx).trim();
          sseBuffer = sseBuffer.slice(sepIdx + 2);
          if (block) processSseEvent(block);
        }
      }

      if (sseBuffer.trim()) {
        processSseEvent(sseBuffer.trim());
      }

      if (!receivedError && !botRowObj && fullText === '') {
        typingRow.remove();
        createMessageRow('bot', 'No response received from the AI service. Please try again.');
      }
    } catch (err) {
      if (typingRow.parentNode) typingRow.remove();
      if (opts.allowOfflineFallback && !isPredictionPersonalQuery(text)) {
        const fallbackReply = resolveBotResponse(text);
        const showErrPrefix = !isCasualGreeting(text);
        createMessageRow('bot', showErrPrefix ? `[Offline Fallback]\n${fallbackReply}` : fallbackReply);
      } else {
        createMessageRow('bot', 'Network or server error communicating with NanoBot AI. Please try again.');
      }
    } finally {
      isSending = false;
      sendBtn.disabled = false;
      chatInput.focus();
      scrollToBottom();
    }
  }

  sendBtn.addEventListener('click', handleSend);
  chatInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', handleClear);
  }

  if (opts.chipSelector) {
    document.querySelectorAll(opts.chipSelector).forEach((chip) => {
      chip.addEventListener('click', function () {
        chatInput.value = this.innerText.trim();
        handleSend();
      });
    });
  }

  refreshStatus();
  if (opts.autoLoadHistory) {
    loadHistory();
  }

  return { loadHistory, refreshStatus, handleClear };
}

// Floating AI Chatbot Controller
function initChatbot() {
  const toggleBtn = document.getElementById('chatbot-toggle-btn');
  const chatModal = document.getElementById('chatbot-modal');
  const closeBtn = document.getElementById('chatbot-close-btn');
  const chatInput = document.getElementById('chatbot-input');

  if (!toggleBtn || !chatModal) return;

  const controller = initNanoChatController({
    bodyId: 'chat-body',
    inputId: 'chatbot-input',
    sendBtnId: 'chatbot-send-btn',
    clearBtnId: 'chatbot-clear-btn',
    statusTextId: 'chatbot-ai-status',
    chipSelector: '#chatbot-modal .chip-btn',
    welcomeText: 'Greetings! I am NanoBot, connected to your NanoAnalyzer predictions and scientific knowledge engine. Ask me about nanomedicine, app workflows, or your simulation results!',
    chips: [
      'Optimal size for HeLa?',
      'Which run had my highest uptake?',
      'Explain my chart data',
      'Endocytosis pathways'
    ],
    chipClass: 'chip-btn',
    autoLoadHistory: false,
    allowOfflineFallback: true
  });

  toggleBtn.addEventListener('click', function () {
    chatModal.classList.toggle('open');
    if (chatModal.classList.contains('open')) {
      controller?.loadHistory();
      controller?.refreshStatus();
      chatInput?.focus();
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      chatModal.classList.remove('open');
    });
  }
}

// Print Report PDF helper
function generatePDFReport() {
  window.print();
}

/**
 * Universal Date/Time formatter in India Standard Time (Asia/Kolkata, UTC+05:30)
 * Example: "11 Aug 2026, 01:20 PM"
 */
function formatISTDate(dateInput, options = {}) {
  if (!dateInput) return '—';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    const defaultOptions = {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      ...options
    };
    return new Intl.DateTimeFormat('en-IN', defaultOptions).format(d);
  } catch (e) {
    return String(dateInput);
  }
}
