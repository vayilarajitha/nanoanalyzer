<!-- Floating AI Chatbot Component -->
<div id="chatbot-floating-wrapper" class="no-print">
  <!-- Launcher Button -->
  <button id="chatbot-toggle-btn" title="Ask NanoBot AI Assistant">
    <i class="bi bi-robot"></i>
  </button>

  <!-- Chatbot Window Modal -->
  <div id="chatbot-modal" class="glass-panel">
    <div class="chat-header">
      <div class="d-flex align-items-center gap-2">
        <div class="rounded-circle p-2 bg-gradient-cyan d-flex align-items-center justify-content-center" style="width:34px; height:34px; background:var(--cyan);">
          <i class="bi bi-robot text-dark fs-6"></i>
        </div>
        <div>
          <h6 class="mb-0 text-white font-bold">NanoBot AI Assistant</h6>
          <small id="chatbot-ai-status" class="text-emerald font-semibold" style="font-size:0.7rem;">● Cloudflare AI · llama-3.2</small>
        </div>
      </div>
      <div class="d-flex align-items-center gap-2">
        <button id="chatbot-clear-btn" class="btn btn-sm text-muted p-1 border-0" title="Clear Chat History">
          <i class="bi bi-trash3 fs-6"></i>
        </button>
        <button id="chatbot-close-btn" class="btn btn-sm text-muted p-1 border-0" title="Close Chat">
          <i class="bi bi-x-lg fs-6"></i>
        </button>
      </div>
    </div>

    <!-- Chat Body -->
    <div class="chat-body" id="chat-body">
      <div class="chat-msg-row bot">
        <div class="chat-avatar bot"><i class="bi bi-robot"></i></div>
        <div class="chat-msg bot">
          Greetings! I am NanoBot, connected to your NanoAnalyzer predictions and scientific knowledge engine. Ask me about nanomedicine, app workflows, or your simulation results!
        </div>
      </div>

      <div class="chat-suggestions">
        <button type="button" class="chip-btn">Optimal size for HeLa?</button>
        <button type="button" class="chip-btn">Which run had my highest uptake?</button>
        <button type="button" class="chip-btn">Explain my chart data</button>
        <button type="button" class="chip-btn">Endocytosis pathways</button>
      </div>
    </div>

    <!-- Chat Footer Input -->
    <div class="chat-footer">
      <div class="input-group">
        <input type="text" id="chatbot-input" class="form-control" placeholder="Ask NanoBot..." autocomplete="off">
        <button class="btn btn-glow-cyan" id="chatbot-send-btn" type="button" title="Send">
          <i class="bi bi-send-fill"></i>
        </button>
      </div>
    </div>
  </div>
</div>
