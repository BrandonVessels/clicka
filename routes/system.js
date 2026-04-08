const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const fs = require('fs-extra');
const os = require('os');
const { execSync } = require('child_process');

function getConfig() {
  return fs.readJsonSync('./config/nomad.json');
}

async function checkService(url, timeout = 3000) {
  try {
    const resp = await fetch(url, { timeout });
    return { online: resp.ok || resp.status < 500, statusCode: resp.status };
  } catch {
    return { online: false, statusCode: null };
  }
}

// Full system status
router.get('/status', async (req, res) => {
  const config = getConfig();

  const [ollama, kiwix, kolibri, qdrant] = await Promise.all([
    checkService(`${config.ollamaUrl}/api/tags`),
    checkService(config.kiwixUrl),
    checkService(config.kolibriUrl),
    checkService(`${config.qdrantUrl}/healthz`)
  ]);

  // Get Ollama models if online
  let ollamaModels = [];
  if (ollama.online) {
    try {
      const r = await fetch(`${config.ollamaUrl}/api/tags`, { timeout: 3000 });
      const d = await r.json();
      ollamaModels = (d.models || []).map(m => ({ name: m.name, size: m.size }));
    } catch { /* ignore */ }
  }

  // System stats
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const cpus = os.cpus();
  const uptime = os.uptime();

  // Disk usage for notes
  let notesCount = 0;
  try {
    const notes = fs.readJsonSync('./data/notes/index.json');
    notesCount = notes.length;
  } catch { /* no notes yet */ }

  res.json({
    nomad: { version: '1.0.0', uptime: process.uptime(), nodeVersion: process.version },
    system: {
      platform: os.platform(),
      arch: os.arch(),
      hostname: os.hostname(),
      uptime,
      cpu: {
        model: cpus[0]?.model || 'Unknown',
        cores: cpus.length,
        load: os.loadavg()
      },
      memory: {
        total: totalMem,
        used: usedMem,
        free: freeMem,
        percent: Math.round((usedMem / totalMem) * 100)
      }
    },
    services: {
      ollama: { ...ollama, models: ollamaModels, url: config.ollamaUrl },
      kiwix: { ...kiwix, url: config.kiwixUrl },
      kolibri: { ...kolibri, url: config.kolibriUrl },
      qdrant: { ...qdrant, url: config.qdrantUrl }
    },
    data: { notesCount }
  });
});

// Quick health ping
router.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), time: new Date().toISOString() });
});

// CPU/memory snapshot
router.get('/metrics', (req, res) => {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  res.json({
    time: Date.now(),
    memory: {
      total: totalMem,
      used: totalMem - freeMem,
      free: freeMem,
      percent: Math.round(((totalMem - freeMem) / totalMem) * 100)
    },
    cpu: { load: os.loadavg(), cores: os.cpus().length },
    uptime: { system: os.uptime(), process: process.uptime() }
  });
});

module.exports = router;
