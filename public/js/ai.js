/* ===== AI Chat Module ===== */
const aiChat = (() => {
  let history = [];
  let isStreaming = false;
  let models = [];

  async function init() {
    await loadModels();
    checkHealth();
  }

  async function loadModels() {
    try {
      const data = await app.apiFetch('/api/ai/models');
      models = data.models || [];
      const select = document.getElementById('ai-model-select');
      if (!select) return;

      if (models.length === 0) {
        select.innerHTML = '<option value="">No models installed</option>';
        showOfflineWarning(true);
        return;
      }

      const cfg = JSON.parse(localStorage.getItem('nomad-config') || '{}');
      const defaultModel = cfg.ollamaModel || models[0].name;

      select.innerHTML = models.map(m =>
        `<option value="${m.name}" ${m.name === defaultModel ? 'selected' : ''}>${m.name}</option>`
      ).join('');

      // Also update models list in sidebar
      const modelsList = document.getElementById('ai-models-list');
      if (modelsList) {
        modelsList.innerHTML = models.map(m => `
          <div class="model-item">
            <div>
              <div class="model-name">${m.name}</div>
              <div class="model-size">${formatModelSize(m.size)}</div>
            </div>
            <button class="btn btn-sm btn-outline" onclick="aiChat.selectModel('${m.name}')">Use</button>
          </div>
        `).join('');
      }

      showOfflineWarning(false);
    } catch {
      showOfflineWarning(true);
    }
  }

  function formatModelSize(bytes) {
    if (!bytes) return 'Unknown size';
    if (bytes < 1e9) return (bytes / 1e6).toFixed(0) + ' MB';
    return (bytes / 1e9).toFixed(1) + ' GB';
  }

  async function checkHealth() {
    const pill = document.getElementById('ai-status-pill');
    if (!pill) return;
    try {
      const data = await app.apiFetch('/api/ai/health');
      pill.innerHTML = data.online
        ? '<span class="status-dot online"></span> Ollama Online'
        : '<span class="status-dot offline"></span> Ollama Offline';
      showOfflineWarning(!data.online);
    } catch {
      pill.innerHTML = '<span class="status-dot offline"></span> Ollama Offline';
      showOfflineWarning(true);
    }
  }

  function showOfflineWarning(show) {
    const el = document.getElementById('ai-offline-warning');
    if (el) el.style.display = show ? 'block' : 'none';
  }

  function selectModel(name) {
    const select = document.getElementById('ai-model-select');
    if (select) select.value = name;
    app.showToast(`Switched to ${name}`, 'info');
  }

  function clearHistory() {
    history = [];
    const messages = document.getElementById('ai-messages');
    if (messages) {
      messages.innerHTML = `
        <div class="ai-welcome">
          <div class="ai-welcome-icon">🤖</div>
          <h3>Chat cleared</h3>
          <p>Start a new conversation below.</p>
        </div>
      `;
    }
  }

  function sendSuggestion(btn) {
    const input = document.getElementById('ai-input');
    if (input) {
      input.value = btn.textContent;
      send();
    }
  }

  function getSelectedModel() {
    const select = document.getElementById('ai-model-select');
    return select ? select.value : '';
  }

  async function send() {
    if (isStreaming) return;
    const input = document.getElementById('ai-input');
    const message = input?.value?.trim();
    if (!message) return;

    const model = getSelectedModel();
    if (!model) {
      app.showToast('No model selected. Install a model first.', 'error');
      return;
    }

    input.value = '';
    input.style.height = 'auto';

    // Clear welcome screen on first message
    const welcome = document.querySelector('.ai-welcome');
    if (welcome) welcome.remove();

    appendMessage('user', message);
    const thinkingEl = appendThinking();

    isStreaming = true;
    const sendBtn = document.getElementById('ai-send-btn');
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Sending...'; }

    try {
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history: history.slice(-10), model })
      });

      if (!resp.ok) throw new Error(`Server error: ${resp.statusText}`);

      thinkingEl.remove();
      const assistantBubble = appendMessage('assistant', '');
      const bubbleContent = assistantBubble.querySelector('.msg-bubble');
      let fullContent = '';

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const lines = decoder.decode(value).split('\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.error) {
              bubbleContent.textContent = `Error: ${data.error}`;
              break;
            }
            if (data.content) {
              fullContent += data.content;
              bubbleContent.innerHTML = marked.parse(fullContent);
              scrollToBottom();
            }
          } catch { /* skip bad lines */ }
        }
      }

      history.push({ role: 'user', content: message });
      history.push({ role: 'assistant', content: fullContent });

    } catch (err) {
      thinkingEl?.remove();
      appendMessage('assistant', `Error: ${err.message}. Make sure Ollama is running: \`ollama serve\``);
    } finally {
      isStreaming = false;
      if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = 'Send'; }
    }
  }

  function appendMessage(role, content) {
    const messages = document.getElementById('ai-messages');
    if (!messages) return document.createElement('div');

    const msg = document.createElement('div');
    msg.className = `msg ${role}`;
    msg.innerHTML = `
      <div class="msg-avatar">${role === 'user' ? '👤' : '🤖'}</div>
      <div class="msg-bubble">${content ? marked.parse(content) : ''}</div>
    `;
    messages.appendChild(msg);
    scrollToBottom();
    return msg;
  }

  function appendThinking() {
    const messages = document.getElementById('ai-messages');
    if (!messages) return document.createElement('div');

    const el = document.createElement('div');
    el.className = 'msg assistant';
    el.innerHTML = `
      <div class="msg-avatar">🤖</div>
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    `;
    messages.appendChild(el);
    scrollToBottom();
    return el;
  }

  function scrollToBottom() {
    const messages = document.getElementById('ai-messages');
    if (messages) messages.scrollTop = messages.scrollHeight;
  }

  async function pullModel() {
    const input = document.getElementById('pull-model-input');
    const modelName = input?.value?.trim();
    if (!modelName) { app.showToast('Enter a model name', 'error'); return; }

    const progress = document.getElementById('pull-progress');
    if (progress) { progress.style.display = 'block'; progress.textContent = `Pulling ${modelName}...`; }

    try {
      const resp = await fetch('/api/ai/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: modelName })
      });

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const lines = decoder.decode(value).split('\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.status && progress) {
              const pct = data.completed && data.total
                ? ` (${((data.completed / data.total) * 100).toFixed(0)}%)`
                : '';
              progress.textContent = `${data.status}${pct}`;
            }
            if (data.error && progress) progress.textContent = `Error: ${data.error}`;
          } catch { /* skip */ }
        }
      }

      app.showToast(`Model ${modelName} pulled successfully!`, 'success');
      if (input) input.value = '';
      await loadModels();

    } catch (err) {
      app.showToast(`Failed to pull model: ${err.message}`, 'error');
    } finally {
      setTimeout(() => { if (progress) progress.style.display = 'none'; }, 3000);
    }
  }

  // Auto-resize textarea
  document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('ai-input');
    if (!input) return;

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    });

    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    });
  });

  window.aiChat = { init, send, clearHistory, sendSuggestion, pullModel, selectModel };
})();
