const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const fs = require('fs-extra');

function getConfig() {
  return fs.readJsonSync('./config/nomad.json');
}

// List available models
router.get('/models', async (req, res) => {
  const config = getConfig();
  try {
    const resp = await fetch(`${config.ollamaUrl}/api/tags`, { timeout: 5000 });
    const data = await resp.json();
    res.json({ models: data.models || [], status: 'connected' });
  } catch (err) {
    res.json({ models: [], status: 'offline', error: 'Ollama not running. Start it with: ollama serve' });
  }
});

// Check Ollama health
router.get('/health', async (req, res) => {
  const config = getConfig();
  try {
    const resp = await fetch(`${config.ollamaUrl}/api/tags`, { timeout: 3000 });
    const data = await resp.json();
    res.json({ online: true, models: (data.models || []).map(m => m.name) });
  } catch {
    res.json({ online: false, models: [] });
  }
});

// Chat with streaming
router.post('/chat', async (req, res) => {
  const config = getConfig();
  const { message, history = [], model } = req.body;
  const selectedModel = model || config.ollamaModel;

  if (!message) return res.status(400).json({ error: 'message is required' });

  const messages = [
    {
      role: 'system',
      content: `You are NOMAD, an AI assistant running entirely offline on a local machine.
You help users with knowledge, problem-solving, and survival information.
You have access to local tools and can assist with maps, notes, and general knowledge.
Be concise, helpful, and remind users that all data stays local on their machine.
Current date: ${new Date().toLocaleDateString()}`
    },
    ...history.map(h => ({ role: h.role, content: h.content })),
    { role: 'user', content: message }
  ];

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const resp = await fetch(`${config.ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: selectedModel, messages, stream: true }),
      timeout: 60000
    });

    if (!resp.ok) {
      res.write(`data: ${JSON.stringify({ error: `Ollama error: ${resp.statusText}` })}\n\n`);
      res.end();
      return;
    }

    resp.body.on('data', chunk => {
      const lines = chunk.toString().split('\n').filter(l => l.trim());
      for (const line of lines) {
        try {
          const data = JSON.parse(line);
          if (data.message?.content) {
            res.write(`data: ${JSON.stringify({ content: data.message.content, done: data.done })}\n\n`);
          }
          if (data.done) {
            res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
            res.end();
          }
        } catch { /* skip malformed chunks */ }
      }
    });

    resp.body.on('error', err => {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    });

    resp.body.on('end', () => {
      if (!res.writableEnded) res.end();
    });

  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: 'Ollama is offline. Start it with: ollama serve' })}\n\n`);
    res.end();
  }
});

// Non-streaming chat fallback
router.post('/chat/sync', async (req, res) => {
  const config = getConfig();
  const { message, history = [], model } = req.body;
  const selectedModel = model || config.ollamaModel;

  if (!message) return res.status(400).json({ error: 'message is required' });

  const messages = [
    {
      role: 'system',
      content: `You are NOMAD, an AI assistant running entirely offline on a local machine. Be helpful and concise.`
    },
    ...history.map(h => ({ role: h.role, content: h.content })),
    { role: 'user', content: message }
  ];

  try {
    const resp = await fetch(`${config.ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: selectedModel, messages, stream: false }),
      timeout: 60000
    });
    const data = await resp.json();
    res.json({ content: data.message?.content || '', model: selectedModel });
  } catch (err) {
    res.status(503).json({ error: 'Ollama is offline', message: err.message });
  }
});

// Pull a model
router.post('/pull', async (req, res) => {
  const config = getConfig();
  const { model } = req.body;
  if (!model) return res.status(400).json({ error: 'model name required' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const resp = await fetch(`${config.ollamaUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: model, stream: true }),
      timeout: 300000
    });

    resp.body.on('data', chunk => {
      const lines = chunk.toString().split('\n').filter(l => l.trim());
      for (const line of lines) {
        try {
          const data = JSON.parse(line);
          res.write(`data: ${JSON.stringify(data)}\n\n`);
        } catch { /* skip */ }
      }
    });

    resp.body.on('end', () => {
      res.write(`data: ${JSON.stringify({ status: 'success' })}\n\n`);
      res.end();
    });

    resp.body.on('error', err => {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    });
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
    res.end();
  }
});

module.exports = router;
