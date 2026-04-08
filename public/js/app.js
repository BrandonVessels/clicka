/* ===== NOMAD App Core ===== */
const app = (() => {
  let currentPage = 'dashboard';

  function navigate(page) {
    // Update nav links
    document.querySelectorAll('.nav-link').forEach(a => a.classList.remove('active'));
    const link = document.querySelector(`.nav-link[data-page="${page}"]`);
    if (link) link.classList.add('active');

    // Update pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const pageEl = document.getElementById(`page-${page}`);
    if (pageEl) pageEl.classList.add('active');

    currentPage = page;
    window.location.hash = page;

    // Trigger page-specific init
    if (page === 'maps') maps.init();
    if (page === 'ai') aiChat.init();
    if (page === 'notes') notes.load();
    if (page === 'status') statusPage.refresh();
    if (page === 'settings') settingsPage.load();
    if (page === 'dashboard') dashboard.refresh();
  }

  function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.2s ease forwards';
      setTimeout(() => toast.remove(), 200);
    }, duration);
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
    return (bytes / 1024 / 1024 / 1024).toFixed(2) + ' GB';
  }

  function formatUptime(seconds) {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (d > 0) return `${d}d ${h}h ${m}m`;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  }

  function timeAgo(dateStr) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const m = Math.floor(diff / 60000);
    const h = Math.floor(m / 60);
    const d = Math.floor(h / 24);
    if (d > 0) return `${d}d ago`;
    if (h > 0) return `${h}h ago`;
    if (m > 0) return `${m}m ago`;
    return 'Just now';
  }

  async function apiFetch(path, opts = {}) {
    try {
      const r = await fetch(path, {
        headers: { 'Content-Type': 'application/json', ...opts.headers },
        ...opts
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (err) {
      console.error(`API error: ${path}`, err);
      throw err;
    }
  }

  function init() {
    // Handle hash-based routing
    const hash = window.location.hash.replace('#', '') || 'dashboard';
    navigate(hash);

    // Nav click handlers
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        navigate(link.dataset.page);
      });
    });

    // Sidebar toggle
    const toggle = document.getElementById('sidebar-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('collapsed');
      });
    }

    // Check global status
    checkGlobalStatus();
    setInterval(checkGlobalStatus, 30000);
  }

  async function checkGlobalStatus() {
    const dot = document.getElementById('global-status-dot');
    const text = document.getElementById('global-status-text');
    if (!dot || !text) return;
    dot.className = 'status-dot checking';
    text.textContent = 'Checking...';

    try {
      const status = await apiFetch('/api/system/status');
      const svcs = status.services;
      const online = Object.values(svcs).filter(s => s.online).length;
      const total = Object.keys(svcs).length;

      if (online === total) {
        dot.className = 'status-dot online';
        text.textContent = 'All systems online';
      } else if (online > 0) {
        dot.className = 'status-dot checking';
        text.textContent = `${online}/${total} services online`;
      } else {
        dot.className = 'status-dot offline';
        text.textContent = 'NOMAD server only';
      }

      // Update AI badge
      const aiBadge = document.getElementById('ai-badge');
      if (aiBadge) {
        aiBadge.textContent = svcs.ollama.online ? (svcs.ollama.models?.length || 0) : '';
      }

      // Update notes badge
      const notesBadge = document.getElementById('notes-badge');
      if (notesBadge) notesBadge.textContent = status.data.notesCount || '';

    } catch {
      dot.className = 'status-dot offline';
      text.textContent = 'Status unknown';
    }
  }

  // Make navigate globally accessible
  window.app = { navigate, showToast, formatBytes, formatUptime, timeAgo, apiFetch };

  document.addEventListener('DOMContentLoaded', init);
})();

/* ===== Dashboard ===== */
const dashboard = (() => {
  async function refresh() {
    await Promise.all([refreshMetrics(), refreshStatus(), refreshNotes()]);
  }

  async function refreshMetrics() {
    try {
      const data = await app.apiFetch('/api/system/status');
      const sys = data.system;
      const mem = sys.memory;

      const memPct = mem.percent;
      const memBar = document.getElementById('mem-bar');
      const memVal = document.getElementById('mem-val');
      if (memBar) {
        memBar.style.width = `${memPct}%`;
        memBar.className = `metric-fill${memPct > 85 ? ' danger' : memPct > 65 ? ' warn' : ''}`;
      }
      if (memVal) memVal.textContent = `${app.formatBytes(mem.used)} / ${app.formatBytes(mem.total)}`;

      const load = sys.cpu.load[0];
      const loadPct = Math.min(100, (load / sys.cpu.cores) * 100);
      const cpuBar = document.getElementById('cpu-bar');
      const cpuVal = document.getElementById('cpu-val');
      if (cpuBar) {
        cpuBar.style.width = `${loadPct.toFixed(0)}%`;
        cpuBar.className = `metric-fill${loadPct > 85 ? ' danger' : loadPct > 65 ? ' warn' : ''}`;
      }
      if (cpuVal) cpuVal.textContent = `${load.toFixed(2)} (${sys.cpu.cores} cores)`;

      const el = id => document.getElementById(id);
      if (el('sys-hostname')) el('sys-hostname').textContent = sys.hostname;
      if (el('sys-platform')) el('sys-platform').textContent = sys.platform;
      if (el('sys-cores')) el('sys-cores').textContent = sys.cpu.cores;
      if (el('sys-uptime')) el('sys-uptime').textContent = app.formatUptime(sys.uptime);

    } catch { /* ignore */ }
  }

  async function refreshStatus() {
    try {
      const data = await app.apiFetch('/api/system/status');
      const svcs = data.services;

      const statusMap = {
        'dash-ai': svcs.ollama,
        'dash-wiki': svcs.kiwix,
        'dash-edu': svcs.kolibri
      };

      for (const [prefix, svc] of Object.entries(statusMap)) {
        const dot = document.getElementById(`${prefix}-dot`);
        const status = document.getElementById(`${prefix}-status`);
        if (!dot || !status) continue;
        dot.className = `stat-dot ${svc.online ? 'online' : 'offline'}`;
        if (prefix === 'dash-ai') {
          status.textContent = svc.online
            ? `${svc.models?.length || 0} model${svc.models?.length !== 1 ? 's' : ''}`
            : 'Offline';
        } else {
          status.textContent = svc.online ? 'Online' : 'Offline';
        }
      }

      const notesCount = document.getElementById('dash-notes-count');
      if (notesCount) notesCount.textContent = data.data.notesCount;

    } catch { /* ignore */ }
  }

  async function refreshNotes() {
    try {
      const data = await app.apiFetch('/api/notes');
      const container = document.getElementById('dash-recent-notes');
      if (!container) return;

      const recent = data.notes.slice(0, 5);
      if (recent.length === 0) {
        container.innerHTML = '<div class="empty-state-sm">No notes yet — <a href="#notes" onclick="app.navigate(\'notes\')">create one</a></div>';
        return;
      }

      container.innerHTML = recent.map(n => `
        <div class="recent-note-item" onclick="app.navigate('notes'); setTimeout(() => notes.openNote('${n.id}'), 100)">
          <span>📝</span>
          <div>
            <strong>${escapeHtml(n.title)}</strong>
            <small>${n.preview ? escapeHtml(n.preview.slice(0, 80)) : 'Empty note'} · ${app.timeAgo(n.updatedAt)}</small>
          </div>
        </div>
      `).join('');
    } catch { /* ignore */ }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  window.dashboard = { refresh, refreshMetrics };
})();
