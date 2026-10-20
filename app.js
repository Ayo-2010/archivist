const STORAGE_KEY = 'archivist-notes-v1';
const NOTE_COLORS = ['#7a2f2b', '#5c6248', '#8b5e34', '#3f5f70', '#785a7d', '#8a6a2f'];

const seedNotes = [
  {
    id: 'fieldwork-protocol',
    title: 'Fieldwork protocol',
    tags: ['method', 'fieldwork'],
    updated: Date.now() - 1000 * 60 * 34,
    body: 'A working protocol for observation sessions.\n\n## Before the session\n- Charge the recorder and clear the card.\n- Print the consent sheet and two spare copies.\n- Note the weather, the light, and the first sound you hear.\n\n## During the session\nKeep a time-stamped log in [[Signal log]]. Resist the urge to interpret while recording. Mark moments of friction rather than conclusions.\n\n> The field is not a backdrop. It is an active participant in what gets noticed.\n\nReview the protocol against [[Reading list]] before the next visit.'
  },
  {
    id: 'signal-log',
    title: 'Signal log',
    tags: ['fieldwork', 'audio'],
    updated: Date.now() - 1000 * 60 * 60 * 5,
    body: 'Session 04, north platform, 06:40.\n\n- 06:42 — ventilation hum starts, low and even.\n- 06:51 — first train; the announcement is two seconds behind the doors.\n- 07:03 — a cleaner whistles four notes, then stops when the platform fills.\n\nThe hum is the constant. Everything else is a visitor. This connects back to [[Fieldwork protocol]] and the idea in [[Tools that disappear]] that infrastructure becomes visible only when it fails.\n\nFollow up with [[Interview notes]] and ask whether the hum is noticed at all.'
  },
  {
    id: 'reading-list',
    title: 'Reading list',
    tags: ['reading'],
    updated: Date.now() - 1000 * 60 * 60 * 27,
    body: '## On the desk\n- **The Craftsman** — Richard Sennett. Repetition as a way of knowing.\n- **Ways of Seeing** — John Berger. Still the clearest argument about attention.\n- **The Poetics of Space** — Gaston Bachelard. Useful for thresholds and corners.\n\n## Queued\n- A history of maintenance work.\n- Essays on sound and public space.\n- Something on maps that are drawn from memory.\n\nPair these with [[Tools that disappear]] and [[A quiet interface]].'
  },
  {
    id: 'tools-that-disappear',
    title: 'Tools that disappear',
    tags: ['design', 'essay'],
    updated: Date.now() - 1000 * 60 * 60 * 54,
    body: 'The best tools recede. A pencil does not ask you to configure it. A good door handle tells you which way it opens before you touch it.\n\nSoftware rarely allows this. It keeps its menus open, its notifications warm, its presence known. The interface is often the product, which means the product can never fully become a tool.\n\nThis is not nostalgia for simpler machines. It is a question about attention: what would a tool have to give up in order to let the work become the foreground?\n\nSee [[A quiet interface]] for the visual argument, and [[Fieldwork protocol]] for how observation changes the question.'
  },
  {
    id: 'a-quiet-interface',
    title: 'A quiet interface',
    tags: ['design'],
    updated: Date.now() - 1000 * 60 * 60 * 80,
    body: 'A quiet interface is not an empty one. It is an interface that knows which decisions belong to the person and which belong to the system.\n\nThree tests:\n\n1. Can the next action be understood without a label?\n2. Does the screen change only when the work changes?\n3. Is there a place for the unfinished thing?\n\nThe third test is the hard one. Most software treats incompleteness as an error. A notebook treats it as a condition of thought.\n\nRelated: [[Tools that disappear]] and [[Marginalia]].'
  },
  {
    id: 'marginalia',
    title: 'Marginalia',
    tags: ['reading', 'method'],
    updated: Date.now() - 1000 * 60 * 60 * 110,
    body: 'Notes written in the edge of a page are not secondary. They are the place where reading becomes a conversation.\n\nA few marks worth keeping:\n\n- A vertical line for a passage to return to.\n- A question mark for a claim that needs evidence.\n- A small square for a sentence that could become a title.\n\nCollect the squares in [[Reading list]]. The questions belong in [[Interview notes]].'
  },
  {
    id: 'interview-notes',
    title: 'Interview notes',
    tags: ['fieldwork'],
    updated: Date.now() - 1000 * 60 * 60 * 140,
    body: 'Participant 06, maintenance team, 38 minutes.\n\nThey described the station as a set of sounds rather than a set of rooms. The escalator has a healthy rhythm and a tired one. The lift door has a particular hesitation before it closes.\n\nWhen asked about the passenger experience, they laughed. "They only hear it when it stops."\n\nCross-check with [[Signal log]]. Add the maintenance schedule to [[Fieldwork protocol]] before the next session.'
  }
];

const state = {
  notes: loadNotes(),
  activeId: '',
  query: '',
  tag: '',
  graph: {
    open: false,
    nodes: [],
    edges: [],
    dragging: null,
    pointerDown: null,
    moved: false,
    raf: 0,
    steps: 0,
    width: 0,
    height: 0
  }
};

const $ = (id) => document.getElementById(id);
const titleInput = $('title-input');
const bodyInput = $('body-input');
const preview = $('preview');
const search = $('search');
const canvas = $('graph');
const ctx = canvas.getContext('2d');

function loadNotes() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(stored) && stored.length) {
      return stored.map((note) => ({
        id: note.id || makeId(),
        title: note.title || 'Untitled note',
        body: note.body || '',
        tags: Array.isArray(note.tags) ? note.tags : [],
        updated: note.updated || Date.now()
      }));
    }
  } catch (error) {}
  return seedNotes.map((note) => ({ ...note }));
}

function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.notes));
}

function makeId() {
  return `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function currentNote() {
  return state.notes.find((note) => note.id === state.activeId) || null;
}

function noteByTitle(title) {
  return state.notes.find((note) => note.title.toLowerCase() === title.trim().toLowerCase());
}

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function inlineMarkup(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[\[([^\]]+)\]\]/g, '<button class="wiki-link" data-title="$1">$1</button>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

function markdownToHtml(markdown) {
  const lines = markdown.split('\n');
  let html = '';
  let list = null;
  const closeList = () => {
    if (list) { html += `</${list}>`; list = null; }
  };
  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) { closeList(); return; }
    if (trimmed.startsWith('### ')) { closeList(); html += `<h3>${inlineMarkup(trimmed.slice(4))}</h3>`; return; }
    if (trimmed.startsWith('## ')) { closeList(); html += `<h2>${inlineMarkup(trimmed.slice(3))}</h2>`; return; }
    if (trimmed.startsWith('# ')) { closeList(); html += `<h1>${inlineMarkup(trimmed.slice(2))}</h1>`; return; }
    if (trimmed.startsWith('> ')) { closeList(); html += `<blockquote>${inlineMarkup(trimmed.slice(2))}</blockquote>`; return; }
    if (trimmed.startsWith('- ')) {
      if (list !== 'ul') { closeList(); html += '<ul>'; list = 'ul'; }
      html += `<li>${inlineMarkup(trimmed.slice(2))}</li>`;
      return;
    }
    if (/^\d+\.\s/.test(trimmed)) {
      if (list !== 'ol') { closeList(); html += '<ol>'; list = 'ol'; }
      html += `<li>${inlineMarkup(trimmed.replace(/^\d+\.\s/, ''))}</li>`;
      return;
    }
    closeList();
    html += `<p>${inlineMarkup(trimmed)}</p>`;
  });
  closeList();
  return html;
}

function extractLinks(body) {
  const links = [];
  const regex = /\[\[([^\]]+)\]\]/g;
  let match;
  while ((match = regex.exec(body))) {
    const title = match[1].trim();
    if (title && !links.some((item) => item.toLowerCase() === title.toLowerCase())) links.push(title);
  }
  return links;
}

function relativeTime(timestamp) {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function noteColor(note) {
  let hash = 0;
  const key = note.tags[0] || note.title;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return NOTE_COLORS[hash % NOTE_COLORS.length];
}

function renderTags() {
  const tags = [...new Set(state.notes.flatMap((note) => note.tags))].sort();
  const box = $('tags');
  box.innerHTML = '';
  if (state.tag) {
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'tag active';
    clear.textContent = `${state.tag} ×`;
    clear.addEventListener('click', () => { state.tag = ''; renderSidebar(); renderEditor(); });
    box.appendChild(clear);
    return;
  }
  tags.slice(0, 8).forEach((tag) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tag';
    button.textContent = tag;
    button.addEventListener('click', () => { state.tag = tag; renderSidebar(); renderEditor(); });
    box.appendChild(button);
  });
}

function renderSidebar() {
  renderTags();
  const list = $('note-list');
  list.innerHTML = '';
  const query = state.query.toLowerCase();
  const filtered = state.notes
    .filter((note) => !state.tag || note.tags.includes(state.tag))
    .filter((note) => !query || `${note.title} ${note.body} ${note.tags.join(' ')}`.toLowerCase().includes(query))
    .sort((a, b) => b.updated - a.updated);
  $('note-count').textContent = String(filtered.length).padStart(2, '0');
  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'no-backlinks';
    empty.textContent = 'No notes match that search.';
    list.appendChild(empty);
    return;
  }
  filtered.forEach((note) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `note-item${note.id === state.activeId ? ' active' : ''}`;
    const snippet = note.body.replace(/[#>*\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, 82);
    button.innerHTML = `<b>${escapeHtml(note.title)}</b><small>${escapeHtml(snippet)}</small><span>${note.tags.join(' · ') || 'untagged'} · ${relativeTime(note.updated)}</span>`;
    button.addEventListener('click', () => selectNote(note.id));
    list.appendChild(button);
  });
}

function renderPreview() {
  const note = currentNote();
  if (!note) return;
  if (!note.body.trim()) {
    preview.innerHTML = '<p class="empty-preview">Nothing here yet. Write in the editor or link to another note with [[double brackets]].</p>';
  } else {
    preview.innerHTML = markdownToHtml(note.body);
  }
  preview.querySelectorAll('.wiki-link').forEach((button) => {
    button.addEventListener('click', () => {
      const target = noteByTitle(button.dataset.title);
      if (target) selectNote(target.id);
      else createNote(button.dataset.title);
    });
  });
  renderBacklinks(note);
  updateMeta(note);
}

function renderBacklinks(note) {
  const box = $('backlinks');
  box.innerHTML = '';
  const target = `[[${note.title.toLowerCase()}]]`;
  const links = state.notes.filter((item) => item.id !== note.id && item.body.toLowerCase().includes(target));
  $('backlink-count').textContent = String(links.length).padStart(2, '0');
  if (!links.length) {
    const empty = document.createElement('p');
    empty.className = 'no-backlinks';
    empty.textContent = 'No other note points here yet.';
    box.appendChild(empty);
    return;
  }
  links.forEach((item) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'backlink';
    button.innerHTML = `${escapeHtml(item.title)} <small>${relativeTime(item.updated)}</small>`;
    button.addEventListener('click', () => selectNote(item.id));
    box.appendChild(button);
  });
}

function updateMeta(note) {
  const words = note.body.trim() ? note.body.trim().split(/\s+/).length : 0;
  $('word-count').textContent = `${words} words`;
  $('read-time').textContent = `${Math.max(1, Math.round(words / 200))} min read`;
  $('updated').textContent = `Edited ${relativeTime(note.updated)}`;
  $('doc-date').textContent = new Date(note.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  $('note-tag').textContent = note.tags[0] || 'Note';
  const links = extractLinks(note.body);
  $('link-count').textContent = `${links.length} outgoing link${links.length === 1 ? '' : 's'}`;
}

function renderEditor() {
  const note = currentNote();
  if (!note) {
    $('document').hidden = true;
    $('empty').hidden = false;
    return;
  }
  $('document').hidden = false;
  $('empty').hidden = true;
  titleInput.value = note.title;
  bodyInput.value = note.body;
  renderPreview();
}

function selectNote(id) {
  state.activeId = id;
  state.graph.open = false;
  $('graph-overlay').hidden = true;
  renderSidebar();
  renderEditor();
}

function createNote(title = 'Untitled note') {
  const note = {
    id: makeId(),
    title,
    body: '',
    tags: [],
    updated: Date.now()
  };
  state.notes.unshift(note);
  saveNotes();
  selectNote(note.id);
  titleInput.focus();
  titleInput.select();
}

function updateCurrent() {
  const note = currentNote();
  if (!note) return;
  note.title = titleInput.value.trim() || 'Untitled note';
  note.body = bodyInput.value;
  note.updated = Date.now();
  saveNotes();
  renderPreview();
  renderSidebar();
}

function applyFormat(kind) {
  const start = bodyInput.selectionStart;
  const end = bodyInput.selectionEnd;
  const value = bodyInput.value;
  const selected = value.slice(start, end);
  let replacement = selected;
  let cursor = end;
  if (kind === 'bold') replacement = `**${selected || 'text'}**`;
  if (kind === 'italic') replacement = `*${selected || 'text'}*`;
  if (kind === 'link') replacement = `[[${selected || 'note title'}]]`;
  if (kind === 'heading') {
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    bodyInput.setRangeText('## ', lineStart, lineStart, 'end');
    updateCurrent();
    return;
  }
  if (kind === 'list') {
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    bodyInput.setRangeText('- ', lineStart, lineStart, 'end');
    updateCurrent();
    return;
  }
  bodyInput.setRangeText(replacement, start, end, 'select');
  cursor = start + replacement.length;
  bodyInput.setSelectionRange(cursor, cursor);
  updateCurrent();
  bodyInput.focus();
}

function removeCurrent() {
  const note = currentNote();
  if (!note) return;
  if (!window.confirm(`Delete “${note.title}”? This cannot be undone.`)) return;
  state.notes = state.notes.filter((item) => item.id !== note.id);
  saveNotes();
  state.activeId = state.notes[0] ? state.notes[0].id : '';
  renderSidebar();
  renderEditor();
}

function exportNotes() {
  const blob = new Blob([JSON.stringify(state.notes, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'archivist-notes.json';
  anchor.click();
  URL.revokeObjectURL(url);
}

function buildGraph() {
  const width = Math.max(300, canvas.clientWidth);
  const height = Math.max(260, canvas.clientHeight);
  state.graph.width = width;
  state.graph.height = height;
  const nodes = state.notes.map((note, index) => {
    const angle = (index / Math.max(1, state.notes.length)) * Math.PI * 2;
    const radius = Math.min(width, height) * 0.27;
    return {
      id: note.id,
      note,
      x: width / 2 + Math.cos(angle) * radius + (Math.random() - 0.5) * 30,
      y: height / 2 + Math.sin(angle) * radius + (Math.random() - 0.5) * 30,
      vx: 0,
      vy: 0,
      radius: 19 + Math.min(9, note.tags.length * 3)
    };
  });
  const edges = [];
  state.notes.forEach((note) => {
    extractLinks(note.body).forEach((title) => {
      const target = noteByTitle(title);
      if (target && target.id !== note.id) edges.push({ a: note.id, b: target.id });
    });
  });
  state.graph.nodes = nodes;
  state.graph.edges = edges;
  state.graph.steps = 0;
}

function graphLoop() {
  if (!state.graph.open) return;
  const { nodes, edges, width, height } = state.graph;
  if (state.graph.steps < 450) {
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const distSq = Math.max(250, dx * dx + dy * dy);
        const force = 1700 / distSq;
        const dist = Math.sqrt(distSq);
        dx /= dist; dy /= dist;
        a.vx -= dx * force; a.vy -= dy * force;
        b.vx += dx * force; b.vy += dy * force;
      }
      a.vx += (width / 2 - a.x) * 0.0009;
      a.vy += (height / 2 - a.y) * 0.0009;
    }
    edges.forEach((edge) => {
      const a = nodes.find((node) => node.id === edge.a);
      const b = nodes.find((node) => node.id === edge.b);
      if (!a || !b) return;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      const rest = 130;
      const force = (dist - rest) * 0.005;
      a.vx += (dx / dist) * force;
      a.vy += (dy / dist) * force;
      b.vx -= (dx / dist) * force;
      b.vy -= (dy / dist) * force;
    });
    nodes.forEach((node) => {
      if (node === state.graph.dragging) return;
      node.vx *= 0.86;
      node.vy *= 0.86;
      node.x = Math.max(node.radius + 20, Math.min(width - node.radius - 20, node.x + node.vx));
      node.y = Math.max(node.radius + 24, Math.min(height - node.radius - 22, node.y + node.vy));
    });
    state.graph.steps += 1;
  }
  drawGraph();
  state.graph.raf = requestAnimationFrame(graphLoop);
}

function drawGraph() {
  const { width, height, nodes, edges } = state.graph;
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#efe7d9';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(122, 47, 43, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 36) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
  }
  for (let y = 0; y < height; y += 36) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }
  edges.forEach((edge) => {
    const a = nodes.find((node) => node.id === edge.a);
    const b = nodes.find((node) => node.id === edge.b);
    if (!a || !b) return;
    ctx.strokeStyle = 'rgba(122, 47, 43, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  });
  nodes.forEach((node) => {
    const color = noteColor(node.note);
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius + 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 251, 243, 0.8)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#f3ecdf';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f6f0e4';
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(node.note.tags.length || '·'), node.x, node.y);
    ctx.fillStyle = '#3b3129';
    ctx.font = '500 11px Newsreader, Georgia, serif';
    ctx.textBaseline = 'top';
    const label = node.note.title.length > 22 ? `${node.note.title.slice(0, 20)}…` : node.note.title;
    ctx.fillText(label, node.x, node.y + node.radius + 8);
  });
}

function resizeGraph() {
  if (!state.graph.open) return;
  buildGraph();
  state.graph.steps = 0;
}

function openGraph() {
  state.graph.open = true;
  $('graph-overlay').hidden = false;
  requestAnimationFrame(() => {
    buildGraph();
    cancelAnimationFrame(state.graph.raf);
    graphLoop();
  });
}

function closeGraph() {
  state.graph.open = false;
  $('graph-overlay').hidden = true;
  cancelAnimationFrame(state.graph.raf);
}

function graphPointer(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function nodeAt(point) {
  return state.graph.nodes.slice().reverse().find((node) => Math.hypot(node.x - point.x, node.y - point.y) <= node.radius + 7);
}

function init() {
  state.activeId = state.notes[0] ? state.notes[0].id : '';
  renderSidebar();
  renderEditor();
  $('new-note').addEventListener('click', () => createNote());
  $('empty-new').addEventListener('click', () => createNote());
  $('delete-note').addEventListener('click', removeCurrent);
  $('export').addEventListener('click', exportNotes);
  $('graph-open').addEventListener('click', openGraph);
  $('graph-inline').addEventListener('click', openGraph);
  $('graph-close').addEventListener('click', closeGraph);
  $('graph-overlay').addEventListener('click', (event) => {
    if (event.target === $('graph-overlay')) closeGraph();
  });
  titleInput.addEventListener('input', updateCurrent);
  bodyInput.addEventListener('input', updateCurrent);
  search.addEventListener('input', () => { state.query = search.value.trim(); renderSidebar(); });
  document.querySelectorAll('[data-format]').forEach((button) => {
    button.addEventListener('click', () => applyFormat(button.dataset.format));
  });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); search.focus(); search.select();
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'n') {
      event.preventDefault(); createNote();
    }
    if (event.key === 'Escape' && state.graph.open) closeGraph();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = graphPointer(event);
    const node = nodeAt(point);
    state.graph.pointerDown = { point, node };
    state.graph.moved = false;
    if (node) {
      state.graph.dragging = node;
      canvas.setPointerCapture(event.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!state.graph.dragging) return;
    const point = graphPointer(event);
    state.graph.moved = true;
    state.graph.dragging.x = point.x;
    state.graph.dragging.y = point.y;
    state.graph.dragging.vx = 0;
    state.graph.dragging.vy = 0;
    state.graph.steps = Math.max(0, Math.min(state.graph.steps, 260));
  });
  canvas.addEventListener('pointerup', (event) => {
    const wasNode = state.graph.pointerDown && state.graph.pointerDown.node;
    state.graph.dragging = null;
    if (wasNode && !state.graph.moved) {
      selectNote(wasNode.id);
    }
    state.graph.pointerDown = null;
  });
  canvas.addEventListener('pointercancel', () => { state.graph.dragging = null; });
  window.addEventListener('resize', resizeGraph);
}

init();
