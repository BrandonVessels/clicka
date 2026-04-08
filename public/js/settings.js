/* ===== Settings Module ===== */
const settingsPage = (() => {
  async function load() {
    try {
      const cfg = await app.apiFetch('/api/config');
      // Also cache locally for use in other modules
      localStorage.setItem('nomad-config', JSON.stringify(cfg));
      populateForm(cfg);
    } catch {
      app.showToast('Failed to load settings', 'error');
    }
  }

  function populateForm(cfg) {
    const el = id => document.getElementById(id);
    if (el('cfg-ollama-url')) el('cfg-ollama-url').value = cfg.ollamaUrl || '';
    if (el('cfg-ollama-model')) el('cfg-ollama-model').value = cfg.ollamaModel || '';
    if (el('cfg-qdrant-url')) el('cfg-qdrant-url').value = cfg.qdrantUrl || '';
    if (el('cfg-kiwix-url')) el('cfg-kiwix-url').value = cfg.kiwixUrl || '';
    if (el('cfg-kolibri-url')) el('cfg-kolibri-url').value = cfg.kolibriUrl || '';
    if (el('cfg-lat')) el('cfg-lat').value = cfg.location?.lat || '';
    if (el('cfg-lon')) el('cfg-lon').value = cfg.location?.lon || '';
    if (el('cfg-zoom')) el('cfg-zoom').value = cfg.location?.zoom || 4;
    if (el('cfg-theme')) el('cfg-theme').value = cfg.theme || 'dark';
    if (el('cfg-sitename')) el('cfg-sitename').value = cfg.siteName || '';
  }

  async function save() {
    const el = id => document.getElementById(id);
    const msg = el('settings-msg');

    const cfg = {
      ollamaUrl: el('cfg-ollama-url')?.value?.trim(),
      ollamaModel: el('cfg-ollama-model')?.value?.trim(),
      qdrantUrl: el('cfg-qdrant-url')?.value?.trim(),
      kiwixUrl: el('cfg-kiwix-url')?.value?.trim(),
      kolibriUrl: el('cfg-kolibri-url')?.value?.trim(),
      location: {
        lat: parseFloat(el('cfg-lat')?.value) || 39.8283,
        lon: parseFloat(el('cfg-lon')?.value) || -98.5795,
        zoom: parseInt(el('cfg-zoom')?.value) || 4
      },
      theme: el('cfg-theme')?.value || 'dark',
      siteName: el('cfg-sitename')?.value?.trim() || 'Project N.O.M.A.D.'
    };

    try {
      await app.apiFetch('/api/config', {
        method: 'PUT',
        body: JSON.stringify(cfg)
      });

      // Apply theme immediately
      document.documentElement.setAttribute('data-theme', cfg.theme);

      // Cache locally
      localStorage.setItem('nomad-config', JSON.stringify(cfg));

      if (msg) {
        msg.className = 'settings-msg success';
        msg.textContent = '✓ Configuration saved successfully';
        setTimeout(() => { msg.textContent = ''; }, 3000);
      }
      app.showToast('Settings saved!', 'success');

    } catch {
      if (msg) {
        msg.className = 'settings-msg error';
        msg.textContent = '✗ Failed to save configuration';
      }
      app.showToast('Failed to save settings', 'error');
    }
  }

  // Load theme from localStorage on startup
  document.addEventListener('DOMContentLoaded', () => {
    const cfg = JSON.parse(localStorage.getItem('nomad-config') || '{}');
    if (cfg.theme) document.documentElement.setAttribute('data-theme', cfg.theme);
  });

  window.settingsPage = { load, save };
})();
