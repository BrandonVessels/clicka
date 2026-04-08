/* ===== Status Page Module ===== */
const statusPage = (() => {
  async function refresh() {
    try {
      const data = await app.apiFetch('/api/system/status');
      renderStats(data);
      renderServices(data.services);
      renderSysInfo(data.system);
      renderModels(data.services.ollama);
      updateKiwixStatus(data.services.kiwix);
      updateKolibriStatus(data.services.kolibri);
    } catch (err) {
      console.error('Status refresh failed:', err);
    }
  }

  function renderStats(data) {
    const el = id => document.getElementById(id);
    if (el('status-uptime')) el('status-uptime').textContent = app.formatUptime(data.nomad.uptime);
    if (el('status-mem')) {
      const m = data.system.memory;
      el('status-mem').textContent = `${app.formatBytes(m.used)} (${m.percent}%)`;
    }
    if (el('status-cpu')) {
      const load = data.system.cpu.load[0];
      el('status-cpu').textContent = load.toFixed(2);
    }
    if (el('status-notes')) el('status-notes').textContent = data.data.notesCount;
  }

  function renderServices(services) {
    const grid = document.getElementById('services-grid');
    if (!grid) return;

    const serviceInfo = {
      ollama: { name: 'Ollama AI Engine', icon: '🤖', desc: 'Local LLM inference' },
      kiwix: { name: 'Kiwix Library', icon: '📚', desc: 'Offline Wikipedia & archives' },
      kolibri: { name: 'Kolibri Education', icon: '🎓', desc: 'Offline learning platform' },
      qdrant: { name: 'Qdrant Vector DB', icon: '🔍', desc: 'RAG / semantic search' }
    };

    grid.innerHTML = Object.entries(services).map(([key, svc]) => {
      const info = serviceInfo[key] || { name: key, icon: '⚙️', desc: '' };
      const statusClass = svc.online ? 'online' : 'offline';
      const detail = key === 'ollama' && svc.online
        ? `${svc.models?.length || 0} model${svc.models?.length !== 1 ? 's' : ''} loaded`
        : svc.url;

      return `
        <div class="service-card ${statusClass}">
          <div class="service-icon">${info.icon}</div>
          <div class="service-info">
            <div class="service-name">${info.name}</div>
            <div class="service-url">${svc.url}</div>
            <div class="service-detail">${detail || info.desc}</div>
          </div>
          <div class="service-badge ${statusClass}">${svc.online ? '● Online' : '○ Offline'}</div>
        </div>
      `;
    }).join('');
  }

  function renderSysInfo(system) {
    const container = document.getElementById('status-sysinfo');
    if (!container) return;

    const rows = [
      { key: 'Hostname', val: system.hostname },
      { key: 'Platform', val: system.platform },
      { key: 'Architecture', val: system.arch },
      { key: 'CPU Model', val: system.cpu.model?.split(' ').slice(-3).join(' ') || 'Unknown' },
      { key: 'CPU Cores', val: system.cpu.cores },
      { key: 'Total Memory', val: app.formatBytes(system.memory.total) },
      { key: 'Used Memory', val: `${app.formatBytes(system.memory.used)} (${system.memory.percent}%)` },
      { key: 'System Uptime', val: app.formatUptime(system.uptime) },
      { key: 'Load (1m / 5m / 15m)', val: system.cpu.load.map(l => l.toFixed(2)).join(' / ') }
    ];

    container.innerHTML = rows.map(r => `
      <div class="sysinfo-row">
        <span class="key">${r.key}</span>
        <span class="val">${r.val}</span>
      </div>
    `).join('');
  }

  function renderModels(ollamaSvc) {
    const container = document.getElementById('status-models');
    if (!container) return;

    if (!ollamaSvc.online) {
      container.innerHTML = '<div class="loading-sm">Ollama offline — no models available</div>';
      return;
    }

    const models = ollamaSvc.models || [];
    if (models.length === 0) {
      container.innerHTML = `
        <div class="loading-sm">
          No models installed.<br>
          Run: <code style="font-family:monospace;background:var(--bg-3);padding:1px 4px;border-radius:3px">ollama pull llama3.2</code>
        </div>
      `;
      return;
    }

    container.innerHTML = models.map(m => `
      <div class="model-status-item">
        <div>
          <div class="mn">${m.name}</div>
          <div class="ms">${m.size ? app.formatBytes(m.size) : 'Size unknown'}</div>
        </div>
        <span style="color:var(--success)">● Ready</span>
      </div>
    `).join('');
  }

  function updateKiwixStatus(svc) {
    const block = document.getElementById('kiwix-status-block');
    if (!block) return;
    if (svc.online) {
      block.innerHTML = '<div class="service-online">● Kiwix is running and accessible</div>';
    } else {
      block.innerHTML = `<div class="service-offline">○ Kiwix is not running<br><small>Start it to access offline Wikipedia and archives</small></div>`;
    }
  }

  function updateKolibriStatus(svc) {
    const block = document.getElementById('kolibri-status-block');
    if (!block) return;
    if (svc.online) {
      block.innerHTML = '<div class="service-online">● Kolibri is running and accessible</div>';
    } else {
      block.innerHTML = `<div class="service-offline">○ Kolibri is not running<br><small>Start it to access offline courses</small></div>`;
    }
  }

  window.statusPage = { refresh };
})();
