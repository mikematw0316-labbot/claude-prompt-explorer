// ── Data ──────────────────────────────────────────
let allData = null;
let placeholderValues = {};

// ── Variable label mapping ─────────────────────────
const VAR_META = {
  debug_log_path:    { label: '除錯記錄檔路徑',   hint: '儲存錯誤記錄的檔案位置，例如：~/.claude/debug.log' },
  user_home:         { label: '你的主資料夾',       hint: '你的電腦使用者根目錄，例如：/Users/yourname' },
  working_directory: { label: '目前工作的資料夾',   hint: '你正在開發的專案所在位置，例如：/Users/yourname/myproject' },
  project_dir:       { label: '專案資料夾',         hint: '你的專案所在位置' },
  project_name:      { label: '專案名稱',           hint: '你的專案叫什麼名字' },
  repo_name:         { label: '儲存庫名稱',         hint: '例如：GitHub 上的 repo 名稱' },
  branch_name:       { label: '分支名稱',           hint: '例如：main 或 develop' },
  api_key:           { label: 'API 存取金鑰',       hint: '你的 API 認證金鑰' },
  token:             { label: '存取令牌',            hint: '你的認證 token' },
  email:             { label: '電子郵件',            hint: '你的 email 地址' },
  schedule_time:     { label: '執行時間',            hint: '例如：每天早上 9:00' },
  cron_expression:   { label: '排程時間設定',        hint: '例如：0 9 * * * 代表每天早上 9 點' },
  language:          { label: '程式語言',            hint: '例如：Python、JavaScript、Go' },
  framework:         { label: '使用的框架',          hint: '例如：React、Django、Laravel' },
  url:               { label: '目標網址',            hint: '要存取或監控的網址' },
  file_path:         { label: '檔案路徑',            hint: '目標檔案的完整位置' },
  output_path:       { label: '輸出位置',            hint: '結果檔案要存到哪裡' },
};

const WORD_ZH = {
  path: '路徑', file: '檔案', dir: '資料夾', directory: '資料夾',
  user: '使用者', home: '主目錄', debug: '除錯', log: '記錄',
  name: '名稱', project: '專案', repo: '儲存庫', branch: '分支',
  url: '網址', key: '金鑰', token: '令牌', id: '編號',
  port: '連接埠', host: '主機', email: '郵件', api: 'API',
  output: '輸出', input: '輸入', config: '設定', server: '伺服器',
  data: '資料', work: '工作', current: '目前', schedule: '排程',
  time: '時間', cron: '排程', expression: '設定',
};

function varLabel(key) {
  if (VAR_META[key]) return VAR_META[key].label;
  // Chinese key — already readable, return as-is
  if (/[\u4e00-\u9fff]/.test(key)) return key;
  return key.split('_').map(w => WORD_ZH[w.toLowerCase()] || w).join('');
}

function varHint(key) {
  return VAR_META[key]?.hint || '';
}

async function loadData() {
  if (allData) return allData;
  const [r1, r2] = await Promise.all([
    fetch('data/prompts.json'),
    fetch('data/custom.json'),
  ]);
  if (!r1.ok) throw new Error(`HTTP ${r1.status}`);
  const base = await r1.json();
  const custom = r2.ok ? await r2.json() : {};
  allData = { ...base, ...custom };
  return allData;
}

// ── Init ──────────────────────────────────────────
async function init() {
  try {
    const data = await loadData();
    renderHome(data);
    setupHomeSearch(data);
  } catch(e) {
    document.getElementById('cardsContainer').innerHTML =
      `<div style="text-align:center;padding:60px;color:var(--text-muted)">⚠️ 載入失敗：${e.message}</div>`;
  }

  document.getElementById('backBtn').addEventListener('click', goHome);
}

// ── Home ──────────────────────────────────────────
const GROUPS = [
  { key: 'work',       icon: '💼', title: '文件 & 工作溝通', desc: '寫 Email、整理會議記錄、提案、審合約、產出說明文件，職場大小事讓 AI 搞定' },
  { key: 'content',    icon: '✨', title: '內容 & 生活',     desc: '寫貼文、文案、標題、行程規劃，日常大小事讓 AI 幫忙' },
  { key: 'analysis',   icon: '📊', title: '資料 & 分析',     desc: '分析數據、做競品比較、找規律，讓資料說話' },
  { key: 'automation', icon: '⚡', title: '自動化，省時間',   desc: '排程、監控、批次處理，重複的事讓 AI 代勞' },
  { key: 'advanced',   icon: '🔧', title: '進階應用',         desc: '串接 API、自訂操作習慣，把 AI 調整成最適合你的工具' },
  { key: 'coding',     icon: '💻', title: '程式開發',         desc: '給開發者：除錯、審查、測試、整理，AI 當你的開發夥伴' },
];

function renderHome(data) {
  const prompts = Object.values(data).filter(p => !p.hidden);

  const container = document.getElementById('cardsContainer');
  container.innerHTML = GROUPS
    .map(g => {
      const items = prompts.filter(p => p.group === g.key);
      if (!items.length) return '';
      return group(`${g.icon} ${g.title}`, g.desc, items);
    })
    .join('');

  container.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', () => openDetail(card.dataset.slug));
  });
}

function group(title, desc, items) {
  return `
    <div class="cards-group">
      <div class="cards-group-header">
        <div class="cards-group-title">${title}</div>
        <div class="cards-group-desc">${desc}</div>
      </div>
      <div class="cards-grid">
        ${items.map(p => card(p)).join('')}
      </div>
    </div>`;
}

function card(p) {
  const tags = (p.tags || []).map(t => `<span class="card-tag">${t}</span>`).join('');
  return `
    <div class="card" data-slug="${p.slug}">
      <div class="card-visual">${p.icon || '📄'}</div>
      <div class="card-title">${p.label}</div>
      <div class="card-scenario">${p.scenario}</div>
      <div class="card-footer">
        <div class="card-tags">${tags}</div>
        <span class="card-cta">查看指令 →</span>
      </div>
    </div>`;
}

function setupHomeSearch(data) {
  const input = document.getElementById('homeSearch');
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    document.querySelectorAll('.card').forEach(el => {
      const title = el.querySelector('.card-title')?.textContent.toLowerCase() || '';
      const scenario = el.querySelector('.card-scenario')?.textContent.toLowerCase() || '';
      const tags = el.querySelector('.card-tags')?.textContent.toLowerCase() || '';
      el.style.display = (!q || title.includes(q) || scenario.includes(q) || tags.includes(q)) ? '' : 'none';
    });
  });
}

// ── Detail ────────────────────────────────────────
async function openDetail(slug) {
  const data = await loadData();
  const prompt = data[slug];
  if (!prompt) return;

  placeholderValues = loadValues(slug);

  // Switch views
  document.getElementById('homeView').classList.remove('active');
  const detailView = document.getElementById('detailView');
  detailView.classList.add('active');
  window.scrollTo(0, 0);

  // Hero
  const allPlaceholders = [...new Set(prompt.sections.flatMap(s => s.placeholders || []))];
  document.getElementById('detailHero').innerHTML = `
    <div class="detail-hero-icon">${prompt.icon || '📄'}</div>
    <div class="detail-hero-title">${prompt.label}</div>
    <div class="detail-hero-scenario">${prompt.scenario}</div>
    <div class="detail-hero-tags">
      ${(prompt.tags || []).map(t => `<span class="detail-tag">${t}</span>`).join('')}
    </div>
    <div class="detail-stats">
      <div>
        <div class="detail-stat-value">${prompt.sections.length}</div>
        <div class="detail-stat-label">段落</div>
      </div>
      <div>
        <div class="detail-stat-value">${fmtNum(prompt.charCount)}</div>
        <div class="detail-stat-label">字元</div>
      </div>
      <div>
        <div class="detail-stat-value">${allPlaceholders.length}</div>
        <div class="detail-stat-label">可客製欄位</div>
      </div>
    </div>`;

  // Nav actions
  document.getElementById('detailNavRight').innerHTML = `
    <button class="btn btn-ghost" id="copyAllBtn">📋 複製完整指令</button>`;

  document.getElementById('copyAllBtn').addEventListener('click', () => {
    const text = prompt.sections.map(s => `## ${s.title}\n\n${applyVals(s.content)}`).join('\n\n---\n\n');
    navigator.clipboard.writeText(text).then(() => toast('✓ 已複製完整指令！'));
  });

  // Customizer
  const custWrap = document.getElementById('customizerWrap');
  if (allPlaceholders.length > 0) {
    custWrap.innerHTML = `
      <div class="customizer-card">
        <div class="customizer-card-title">✏️ 填入你的資訊（選填）</div>
        <div class="customizer-card-hint">填入後，下方指令中對應的位置會自動更新，完成後點「複製完整指令」即可</div>
        <div class="customizer-grid">
          ${allPlaceholders.map(key => `
            <div class="field-group">
              <label class="field-label">${varLabel(key)}</label>
              ${varHint(key) ? `<div class="field-hint">${varHint(key)}</div>` : ''}
              <input class="field-input" data-key="${key}" type="text" value="${esc(placeholderValues[key] || '')}" placeholder="請填入…">
            </div>`).join('')}
        </div>
      </div>`;

    custWrap.querySelectorAll('.field-input').forEach(inp => {
      inp.addEventListener('input', () => {
        placeholderValues[inp.dataset.key] = inp.value;
        saveValues(slug, placeholderValues);
        refreshChips();
      });
    });
  } else {
    custWrap.innerHTML = '';
  }

  // Sections
  const list = document.getElementById('sectionsList');
  list.innerHTML = prompt.sections.map((s, i) => `
    <div class="section-card" id="sec-${i}">
      <div class="section-header" data-idx="${i}">
        <div class="section-title">${s.title}</div>
        <div class="section-meta">
          <span class="section-size">${fmtNum(s.charCount)} 字</span>
          <span class="section-chevron">▾</span>
        </div>
      </div>
      <div class="section-body">
        <div class="prose">${renderMd(s.content)}</div>
      </div>
      <div class="section-actions">
        <button class="copy-section-btn" data-idx="${i}">📋 複製這段</button>
      </div>
    </div>`).join('');

  // ToC
  document.getElementById('tocList').innerHTML = prompt.sections.map((s, i) =>
    `<div class="toc-item" data-idx="${i}">${s.title}</div>`).join('');

  // Wire up
  list.querySelectorAll('.section-header').forEach(h => {
    h.addEventListener('click', () => h.closest('.section-card').classList.toggle('collapsed'));
  });

  list.querySelectorAll('.copy-section-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const s = prompt.sections[+btn.dataset.idx];
      navigator.clipboard.writeText(applyVals(s.content)).then(() => {
        btn.textContent = '✓ 已複製';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = '複製此段落'; btn.classList.remove('copied'); }, 2000);
        toast('✓ 已複製段落');
      });
    });
  });

  document.getElementById('tocList').querySelectorAll('.toc-item').forEach(item => {
    item.addEventListener('click', () => {
      document.getElementById(`sec-${item.dataset.idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Highlight code
  document.querySelectorAll('pre code').forEach(el => {
    if (window.hljs) window.hljs.highlightElement(el);
  });

  refreshChips();
}

function goHome() {
  document.getElementById('detailView').classList.remove('active');
  document.getElementById('homeView').classList.add('active');
  window.scrollTo(0, 0);
}

// ── Helpers ───────────────────────────────────────
function renderMd(text) {
  if (!window.marked) return `<pre>${esc(text)}</pre>`;
  marked.setOptions({ breaks: true, gfm: true });
  let html = marked.parse(text);
  html = html.replace(/\{([\u4e00-\u9fffa-zA-Z_][\u4e00-\u9fffa-zA-Z0-9_／]*)\}/g,
    (_, k) => `<span class="ph-chip" data-key="${k}">{${k}}</span>`);
  return html;
}

function refreshChips() {
  document.querySelectorAll('.ph-chip').forEach(chip => {
    const val = placeholderValues[chip.dataset.key];
    if (val) {
      chip.textContent = val;
      chip.classList.add('filled');
    } else {
      chip.textContent = `✏ ${varLabel(chip.dataset.key)}`;
      chip.classList.remove('filled');
    }
  });
}

function applyVals(text) {
  return text.replace(/\{([\u4e00-\u9fffa-zA-Z_][\u4e00-\u9fffa-zA-Z0-9_／]*)\}/g,
    (m, k) => placeholderValues[k] || m);
}

function fmtNum(n) {
  if (!n) return '0';
  return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n);
}

function esc(str) {
  return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function loadValues(slug) {
  try { return JSON.parse(localStorage.getItem(`pv-${slug}`)) || {}; } catch { return {}; }
}

function saveValues(slug, vals) {
  localStorage.setItem(`pv-${slug}`, JSON.stringify(vals));
}

init();
