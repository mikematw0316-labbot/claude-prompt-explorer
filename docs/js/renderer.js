import { copySection } from './clipboard.js';

let currentPrompt = null;
let placeholderValues = {};

export function renderPrompt(prompt, onCopyFull) {
  currentPrompt = prompt;
  placeholderValues = loadValues(prompt.slug);

  // Header
  const header = document.getElementById('mainHeader');
  header.querySelector('.main-title').innerHTML = `
    <span class="main-icon">${prompt.icon || '📄'}</span>
    ${prompt.label}`;
  header.querySelector('.main-scenario').textContent = prompt.scenario;

  // Tags
  let tagsEl = header.querySelector('.main-tags');
  if (!tagsEl) {
    tagsEl = document.createElement('div');
    tagsEl.className = 'main-tags';
    header.querySelector('.main-header-left').appendChild(tagsEl);
  }
  tagsEl.innerHTML = (prompt.tags || []).map(t => `<span class="tag">${t}</span>`).join('');

  // Header actions
  const actions = document.getElementById('headerActions');
  actions.innerHTML = `
    <button class="btn btn-ghost" id="refreshBtn" title="重新整理">↺ 重新整理</button>
    <button class="btn btn-primary" id="copyAllBtn">複製完整指令</button>`;

  actions.querySelector('#copyAllBtn').addEventListener('click', () => {
    const text = buildFullText(prompt);
    onCopyFull(text);
  });

  actions.querySelector('#refreshBtn').addEventListener('click', () => {
    window.location.reload();
  });

  // Body
  const body = document.getElementById('mainBody');

  // Collect all placeholders
  const allPlaceholders = [...new Set(prompt.sections.flatMap(s => s.placeholders || []))];

  let html = '';

  // Stats
  html += `<div class="stats-bar">
    <div class="stat">
      <div class="stat-value">${prompt.sections.length}</div>
      <div class="stat-label">段落數</div>
    </div>
    <div class="stat">
      <div class="stat-value">${formatChars(prompt.charCount)}</div>
      <div class="stat-label">字元數</div>
    </div>
    <div class="stat">
      <div class="stat-value">${allPlaceholders.length}</div>
      <div class="stat-label">可客製欄位</div>
    </div>
  </div>`;

  // Customizer
  if (allPlaceholders.length > 0) {
    html += buildCustomizer(allPlaceholders);
  }

  // Sections
  html += `<div class="sections-list" id="sectionsList">`;
  prompt.sections.forEach((section, i) => {
    html += buildSectionCard(section, i, prompt.slug);
  });
  html += `</div>`;

  body.innerHTML = html;

  // Wire up interactions
  wireCustomizer(allPlaceholders, prompt);
  wireSectionToggles();
  wireCopyButtons(prompt);

  // Highlight code
  body.querySelectorAll('pre code').forEach(el => {
    if (window.hljs) window.hljs.highlightElement(el);
  });
}

function buildCustomizer(placeholders) {
  const fields = placeholders.map(key => {
    const val = placeholderValues[key] || '';
    return `<div class="field-group">
      <label class="field-label">{${key}}</label>
      <input class="field-input" type="text" data-key="${key}" value="${escapeAttr(val)}" placeholder="填入你的${key}">
    </div>`;
  }).join('');

  return `<div class="customizer">
    <div class="customizer-title">✏️ 客製化你的指令</div>
    <div class="customizer-fields">${fields}</div>
    <div class="customizer-hint">填入後，下方指令內容會自動更新，再點「複製完整指令」即可</div>
  </div>`;
}

function buildSectionCard(section, i, slug) {
  const rendered = renderMarkdown(section.content);
  return `
    <div class="section-card" data-section-index="${i}" data-slug="${slug}">
      <div class="section-card-header">
        <div class="section-title">${section.title}</div>
        <div class="section-meta">
          <span class="section-chars">${formatChars(section.charCount)} 字</span>
          <span class="section-toggle">▾</span>
        </div>
      </div>
      <div class="section-body">
        <div class="prose section-content" data-raw="${escapeAttr(section.content)}">${rendered}</div>
      </div>
      <div class="section-toolbar">
        <button class="copy-btn-section" data-section-index="${i}">複製此段落</button>
      </div>
    </div>`;
}

function renderMarkdown(text) {
  if (!window.marked) return `<pre>${escapeHtml(text)}</pre>`;
  marked.setOptions({ breaks: true, gfm: true });
  let html = marked.parse(text);
  // Highlight placeholders
  html = html.replace(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g,
    (_, key) => `<span class="placeholder-chip" data-key="${key}">{${key}}</span>`);
  return html;
}

function wireCustomizer(placeholders, prompt) {
  const inputs = document.querySelectorAll('.field-input');
  inputs.forEach(input => {
    input.addEventListener('input', () => {
      const key = input.dataset.key;
      placeholderValues[key] = input.value;
      saveValues(prompt.slug, placeholderValues);
      updatePlaceholdersInView();
    });
  });

  // Click on placeholder chip → focus corresponding input
  document.addEventListener('click', e => {
    if (e.target.matches('.placeholder-chip')) {
      const key = e.target.dataset.key;
      const input = document.querySelector(`.field-input[data-key="${key}"]`);
      if (input) { input.focus(); input.select(); }
    }
  });

  updatePlaceholdersInView();
}

function updatePlaceholdersInView() {
  document.querySelectorAll('.placeholder-chip').forEach(chip => {
    const key = chip.dataset.key;
    const val = placeholderValues[key];
    if (val) {
      chip.textContent = val;
      chip.style.background = 'var(--green-dim)';
      chip.style.borderColor = 'var(--green)';
      chip.style.color = 'var(--green)';
    } else {
      chip.textContent = `{${key}}`;
      chip.style.background = '';
      chip.style.borderColor = '';
      chip.style.color = '';
    }
  });
}

function wireSectionToggles() {
  document.querySelectorAll('.section-card-header').forEach(header => {
    header.addEventListener('click', () => {
      const card = header.closest('.section-card');
      card.classList.toggle('collapsed');
    });
  });
}

function wireCopyButtons(prompt) {
  document.querySelectorAll('.copy-btn-section').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.sectionIndex);
      const section = prompt.sections[idx];
      if (!section) return;
      const text = applyValues(section.content);
      copySection(text, btn);
    });
  });
}

function buildFullText(prompt) {
  return prompt.sections
    .map(s => `## ${s.title}\n\n${applyValues(s.content)}`)
    .join('\n\n---\n\n');
}

function applyValues(text) {
  return text.replace(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g, (match, key) => {
    return placeholderValues[key] || match;
  });
}

function formatChars(n) {
  if (!n) return '0';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function escapeAttr(str) {
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function loadValues(slug) {
  try {
    return JSON.parse(localStorage.getItem(`prompt-values-${slug}`)) || {};
  } catch { return {}; }
}

function saveValues(slug, values) {
  localStorage.setItem(`prompt-values-${slug}`, JSON.stringify(values));
}
