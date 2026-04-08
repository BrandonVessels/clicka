/* ===== Notes Module ===== */
const notes = (() => {
  let allNotes = [];
  let currentNoteId = null;
  let previewMode = false;
  let saveTimeout = null;

  async function load() {
    try {
      const data = await app.apiFetch('/api/notes');
      allNotes = data.notes;
      renderList(allNotes);
    } catch {
      document.getElementById('notes-list').innerHTML =
        '<div class="loading-sm">Failed to load notes</div>';
    }
  }

  function renderList(noteList) {
    const container = document.getElementById('notes-list');
    if (!container) return;

    if (noteList.length === 0) {
      container.innerHTML = '<div class="loading-sm">No notes yet</div>';
      return;
    }

    container.innerHTML = noteList.map(n => `
      <div class="note-list-item ${n.id === currentNoteId ? 'active' : ''}"
           onclick="notes.openNote('${n.id}')">
        <div class="note-item-title">${escapeHtml(n.title)}</div>
        <div class="note-item-preview">${n.preview ? escapeHtml(n.preview) : 'Empty note'}</div>
        <div class="note-item-date">${app.timeAgo(n.updatedAt)}
          ${n.tags?.length ? ' · ' + n.tags.slice(0,2).map(t => `#${t}`).join(' ') : ''}
        </div>
      </div>
    `).join('');
  }

  async function openNote(id) {
    currentNoteId = id;
    try {
      const note = await app.apiFetch(`/api/notes/${id}`);
      showEditor(note);
      // Update active state in list
      document.querySelectorAll('.note-list-item').forEach(el => el.classList.remove('active'));
      const activeEl = document.querySelector(`.note-list-item[onclick="notes.openNote('${id}')"]`);
      if (activeEl) activeEl.classList.add('active');
    } catch {
      app.showToast('Failed to load note', 'error');
    }
  }

  function showEditor(note) {
    document.getElementById('notes-editor-placeholder').style.display = 'none';
    const editor = document.getElementById('notes-editor');
    editor.style.display = 'flex';

    document.getElementById('note-title').value = note.title;
    document.getElementById('note-content').value = note.content;
    document.getElementById('note-tags').value = (note.tags || []).join(', ');
    document.getElementById('note-meta').textContent =
      `Created ${app.timeAgo(note.createdAt)} · Saved ${app.timeAgo(note.updatedAt)}`;

    // Show edit mode
    if (previewMode) togglePreview();

    // Auto-save on content change
    const content = document.getElementById('note-content');
    const title = document.getElementById('note-title');

    [content, title].forEach(el => {
      el.oninput = () => {
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(() => autoSave(), 2000);
      };
    });
  }

  async function autoSave() {
    if (!currentNoteId) return;
    const title = document.getElementById('note-title')?.value?.trim();
    const content = document.getElementById('note-content')?.value;
    const tags = document.getElementById('note-tags')?.value
      .split(',').map(t => t.trim()).filter(Boolean);

    if (!title) return;

    try {
      await app.apiFetch(`/api/notes/${currentNoteId}`, {
        method: 'PUT',
        body: JSON.stringify({ title, content, tags })
      });
      const meta = document.getElementById('note-meta');
      if (meta) meta.textContent = `Auto-saved just now`;
      // Refresh list
      await load();
    } catch { /* silent auto-save fail */ }
  }

  async function save() {
    if (!currentNoteId) return;
    clearTimeout(saveTimeout);
    const title = document.getElementById('note-title')?.value?.trim();
    const content = document.getElementById('note-content')?.value;
    const tags = document.getElementById('note-tags')?.value
      .split(',').map(t => t.trim()).filter(Boolean);

    if (!title) { app.showToast('Title required', 'error'); return; }

    try {
      await app.apiFetch(`/api/notes/${currentNoteId}`, {
        method: 'PUT',
        body: JSON.stringify({ title, content, tags })
      });
      app.showToast('Note saved', 'success');
      const meta = document.getElementById('note-meta');
      if (meta) meta.textContent = `Saved just now`;
      await load();
    } catch {
      app.showToast('Failed to save note', 'error');
    }
  }

  async function newNote() {
    const title = `New Note ${new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
    try {
      const note = await app.apiFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({ title, content: '', tags: [] })
      });
      await load();
      openNote(note.id);
    } catch {
      app.showToast('Failed to create note', 'error');
    }
  }

  async function deleteNote() {
    if (!currentNoteId) return;
    if (!confirm('Delete this note? This cannot be undone.')) return;

    try {
      await app.apiFetch(`/api/notes/${currentNoteId}`, { method: 'DELETE' });
      currentNoteId = null;
      document.getElementById('notes-editor').style.display = 'none';
      document.getElementById('notes-editor-placeholder').style.display = 'flex';
      await load();
      app.showToast('Note deleted', 'info');
    } catch {
      app.showToast('Failed to delete note', 'error');
    }
  }

  function togglePreview() {
    previewMode = !previewMode;
    const textarea = document.getElementById('note-content');
    const preview = document.getElementById('note-preview');
    const btn = document.querySelector('.editor-actions button');

    if (previewMode) {
      const content = textarea?.value || '';
      if (preview) {
        preview.innerHTML = marked.parse(content);
        preview.style.display = 'block';
      }
      if (textarea) textarea.style.display = 'none';
      if (btn) btn.textContent = 'Edit';
    } else {
      if (preview) preview.style.display = 'none';
      if (textarea) textarea.style.display = 'block';
      if (btn) btn.textContent = 'Preview';
    }
  }

  function search(query) {
    const q = query.toLowerCase();
    const filtered = q
      ? allNotes.filter(n =>
          n.title.toLowerCase().includes(q) ||
          n.preview?.toLowerCase().includes(q) ||
          n.tags?.some(t => t.toLowerCase().includes(q))
        )
      : allNotes;
    renderList(filtered);
  }

  async function exportAll() {
    try {
      const resp = await fetch('/api/notes/export/all');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nomad-notes-${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      app.showToast('Notes exported!', 'success');
    } catch {
      app.showToast('Export failed', 'error');
    }
  }

  function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      const page = document.getElementById('page-notes');
      if (page?.classList.contains('active')) {
        e.preventDefault();
        save();
      }
    }
  });

  window.notes = { load, openNote, save, newNote, deleteNote, togglePreview, search, exportAll };
})();
