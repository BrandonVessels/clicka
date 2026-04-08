const express = require('express');
const router = express.Router();
const fs = require('fs-extra');

const CONFIG_PATH = './config/nomad.json';

function getConfig() {
  return fs.readJsonSync(CONFIG_PATH);
}

// Get config
router.get('/', (req, res) => {
  res.json(getConfig());
});

// Update config
router.put('/', (req, res) => {
  const current = getConfig();
  const allowed = ['ollamaUrl', 'ollamaModel', 'kiwixUrl', 'kolibriUrl', 'qdrantUrl', 'location', 'theme', 'siteName'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  const updated = { ...current, ...updates };
  fs.writeJsonSync(CONFIG_PATH, updated, { spaces: 2 });
  res.json(updated);
});

module.exports = router;
