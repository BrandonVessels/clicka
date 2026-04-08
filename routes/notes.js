const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { marked } = require('marked');

const NOTES_DIR = './data/notes';

function noteFile(id) {
  return path.join(NOTES_DIR, `${id}.json`);
}

function loadIndex() {
  const indexPath = path.join(NOTES_DIR, 'index.json');
  if (!fs.existsSync(indexPath)) return [];
  return fs.readJsonSync(indexPath);
}

function saveIndex(index) {
  fs.writeJsonSync(path.join(NOTES_DIR, 'index.json'), index, { spaces: 2 });
}

// List all notes
router.get('/', (req, res) => {
  const index = loadIndex();
  res.json({ notes: index.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)) });
});

// Get a single note
router.get('/:id', (req, res) => {
  const filePath = noteFile(req.params.id);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Note not found' });
  const note = fs.readJsonSync(filePath);
  res.json(note);
});

// Create a note
router.post('/', (req, res) => {
  const { title, content = '', tags = [] } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });

  const id = uuidv4();
  const now = new Date().toISOString();
  const note = { id, title, content, tags, createdAt: now, updatedAt: now };

  fs.writeJsonSync(noteFile(id), note, { spaces: 2 });

  const index = loadIndex();
  index.push({ id, title, tags, preview: content.slice(0, 120), createdAt: now, updatedAt: now });
  saveIndex(index);

  res.status(201).json(note);
});

// Update a note
router.put('/:id', (req, res) => {
  const filePath = noteFile(req.params.id);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Note not found' });

  const existing = fs.readJsonSync(filePath);
  const { title, content, tags } = req.body;
  const now = new Date().toISOString();

  const updated = {
    ...existing,
    title: title !== undefined ? title : existing.title,
    content: content !== undefined ? content : existing.content,
    tags: tags !== undefined ? tags : existing.tags,
    updatedAt: now
  };

  fs.writeJsonSync(filePath, updated, { spaces: 2 });

  const index = loadIndex();
  const idx = index.findIndex(n => n.id === req.params.id);
  if (idx !== -1) {
    index[idx] = { ...index[idx], title: updated.title, tags: updated.tags, preview: updated.content.slice(0, 120), updatedAt: now };
    saveIndex(index);
  }

  res.json(updated);
});

// Delete a note
router.delete('/:id', (req, res) => {
  const filePath = noteFile(req.params.id);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Note not found' });

  fs.removeSync(filePath);
  const index = loadIndex().filter(n => n.id !== req.params.id);
  saveIndex(index);

  res.json({ success: true });
});

// Render markdown preview
router.post('/preview', (req, res) => {
  const { content = '' } = req.body;
  res.json({ html: marked.parse(content) });
});

// Export all notes as JSON
router.get('/export/all', (req, res) => {
  const index = loadIndex();
  const notes = index.map(meta => {
    const filePath = noteFile(meta.id);
    return fs.existsSync(filePath) ? fs.readJsonSync(filePath) : meta;
  });
  res.setHeader('Content-Disposition', 'attachment; filename="nomad-notes-export.json"');
  res.json({ exported: new Date().toISOString(), count: notes.length, notes });
});

module.exports = router;
