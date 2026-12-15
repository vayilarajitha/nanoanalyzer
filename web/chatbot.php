<?php
require_once __DIR__ . '/config/db.php';
require_login();

$page_title = 'AI Assistant | NanoAnalyzer';
include __DIR__ . '/includes/header.php';
?>

<div id="wrapper">
  <?php include __DIR__ . '/includes/sidebar.php'; ?>

  <div id="page-content-wrapper">
    <?php include __DIR__ . '/includes/navbar.php'; ?>

    <div class="container-fluid p-3 p-md-4">
      <div class="d-flex flex-wrap align-items-center justify-content-between mb-4 gap-3">
        <div>
          <h2 class="text-white fw-bold mb-1">NanoBot AI Research Assistant</h2>
          <p class="text-muted mb-0">Ollama Llama 3.2 biomedical intelligence, NanoAnalyzer guidance, and live prediction data analysis.</p>
        </div>
        <span id="page-ai-badge" class="badge badge-tech cyan px-3 py-2">
          <i class="bi bi-cpu me-1"></i> Checking Ollama (llama3.2:latest)...
        </span>
      </div>

      <div class="row justify-content-center">
        <div class="col-12 col-xl-10">
          <div class="glass-panel d-flex flex-column page-chat-container">

            <!-- Chat Header -->
            <div class="p-3 border-bottom border-secondary d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div class="d-flex align-items-center gap-3">
                <div class="rounded-circle p-2 d-flex align-items-center justify-content-center" style="width:42px; height:42px; background:var(--cyan);">
                  <i class="bi bi-robot text-dark fs-5"></i>
                </div>
                <div>
                  <h6 class="mb-0 text-white font-bold">NanoBot Biomedical &amp; Prediction Specialist</h6>
                  <small id="page-ai-status" class="text-emerald font-semibold">● Connecting to Ollama (llama3.2:latest)...</small>
                </div>
              </div>
              <div class="d-flex align-items-center gap-2">
                <button type="button" class="btn btn-sm btn-glass" id="page-chat-clear">
                  <i class="bi bi-trash3 me-1"></i> Clear Chat
                </button>
              </div>
            </div>

            <!-- Chat Message List -->
            <div class="flex-grow-1 p-3 p-md-4 overflow-auto d-flex flex-column gap-3" id="page-chat-body" style="background: rgba(9, 13, 22, 0.72);">
              <div class="chat-msg-row bot">
                <div class="chat-avatar bot"><i class="bi bi-robot"></i></div>
                <div class="chat-msg bot">
                  Greetings! I am NanoBot, your AI specialist connected directly to your NanoAnalyzer database. I can answer nanoparticle science questions, guide you through NanoAnalyzer, and analyze your actual simulation predictions, cytotoxicity scores, and charts.
                </div>
              </div>

              <div class="d-flex flex-wrap gap-2" id="page-chat-chips">
                <button type="button" class="chip-btn page-chip-btn">Which of my predictions has the highest uptake?</button>
                <button type="button" class="chip-btn page-chip-btn">Analyze my cytotoxicity results &amp; charts</button>
                <button type="button" class="chip-btn page-chip-btn">Optimal size for HeLa cellular uptake?</button>
                <button type="button" class="chip-btn page-chip-btn">Explain NanoAnalyzer prediction methodology</button>
              </div>
            </div>

            <!-- Chat Input Footer -->
            <div class="p-3 border-top border-secondary" style="background: rgba(15, 23, 42, 0.9);">
              <div class="input-group">
                <input type="text" id="page-chat-input" class="form-control bg-dark text-white border-secondary" placeholder="Ask about nanoparticle science, NanoAnalyzer features, or your saved prediction results..." autocomplete="off">
                <button class="btn btn-glow-cyan px-4" id="page-chat-send" type="button">
                  <i class="bi bi-send-fill me-1"></i> Send
                </button>
              </div>
              <div class="d-flex justify-content-between align-items-center mt-2 px-1">
                <small class="text-muted" style="font-size:0.75rem;">Press <kbd class="bg-dark border border-secondary">Enter</kbd> to send &bull; Grounded in your authenticated Supabase/SQLite records</small>
                <small id="page-chat-hint" class="text-cyan" style="font-size:0.75rem;"></small>
              </div>
            </div>

          </div>
        </div>
      </div>

    </div>
  </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', function () {
  if (typeof initNanoChatController === 'function') {
    initNanoChatController({
      bodyId: 'page-chat-body',
      inputId: 'page-chat-input',
      sendBtnId: 'page-chat-send',
      clearBtnId: 'page-chat-clear',
      statusTextId: 'page-ai-status',
      statusBadgeId: 'page-ai-badge',
      chipSelector: '.page-chip-btn',
      welcomeText: 'Greetings! I am NanoBot, your AI specialist connected directly to your NanoAnalyzer database. I can answer nanoparticle science questions, guide you through NanoAnalyzer, and analyze your actual simulation predictions, cytotoxicity scores, and charts.',
      chips: [
        'Which of my predictions has the highest uptake?',
        'Analyze my cytotoxicity results & charts',
        'Optimal size for HeLa cellular uptake?',
        'Explain NanoAnalyzer prediction methodology'
      ],
      chipClass: 'chip-btn page-chip-btn',
      autoLoadHistory: true,
      allowOfflineFallback: true
    });
  }
});
</script>

<?php include __DIR__ . '/includes/footer.php'; ?>
