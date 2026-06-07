import { loadData } from './data.js';
import { renderSidebar } from './sidebar.js';
import { renderPrompt } from './renderer.js';
import { showToast } from './clipboard.js';

let allData = null;
let activeSlug = null;

async function init() {
  try {
    allData = await loadData();
    renderSidebar(allData, onSelectPrompt);
    renderHomepage(allData);
    setupSearch();
  } catch (e) {
    document.getElementById('sidebarNav').innerHTML = `
      <div class="state-empty">
        <div class="state-empty-icon">⚠️</div>
        <div class="state-empty-title">載入失敗</div>
        <div class="state-empty-desc">請確認 data/prompts.json 是否存在<br>${e.message}</div>
      </div>`;
  }
}

function renderHomepage(data) {
  const header = document.getElementById('mainHeader');
  header.querySelector('.main-title').innerHTML = `<span class="main-icon">✦</span> Claude 指令探索器`;
  header.querySelector('.main-scenario').textContent = '找到適合你的 AI 指令模板，直接複製使用或填入資訊客製化';

  const actions = document.getElementById('headerActions');
  actions.innerHTML = '';

  const prompts = Object.values(data);
  const main = prompts.filter(p => p.group === 'main');
  const skills = prompts.filter(p => p.group === 'skills');

  const body = document.getElementById('mainBody');
  body.innerHTML = `
    <div class="homepage">
      <div class="how-to-banner">
        <div class="how-to-step">
          <div class="step-num">1</div>
          <div class="step-text"><strong>選情境</strong><br>點選下方卡片或左側選單</div>
        </div>
        <div class="how-to-step">
          <div class="step-num">2</div>
          <div class="step-text"><strong>填資料</strong><br>有需要的話填入你的資訊</div>
        </div>
        <div class="how-to-step">
          <div class="step-num">3</div>
          <div class="step-text"><strong>複製使用</strong><br>貼到 Claude 對話框即可</div>
        </div>
      </div>

      <div class="home-section-title">🤖 主要指令</div>
      <div class="prompt-grid">
        ${main.map(p => promptCard(p)).join('')}
      </div>

      <div class="home-section-title" style="margin-top:var(--space-8)">🛠 技能模板</div>
      <div class="prompt-grid">
        ${skills.map(p => promptCard(p)).join('')}
      </div>
    </div>`;

  body.querySelectorAll('.prompt-card').forEach(card => {
    card.addEventListener('click', () => onSelectPrompt(card.dataset.slug));
  });
}

function promptCard(p) {
  const tags = (p.tags || []).slice(0, 3).map(t => `<span class="tag">${t}</span>`).join('');
  return `
    <div class="prompt-card" data-slug="${p.slug}">
      <div class="prompt-card-icon">${p.icon || '📄'}</div>
      <div class="prompt-card-label">${p.label}</div>
      <div class="prompt-card-scenario">${p.scenario}</div>
      <div class="prompt-card-footer">
        <div class="prompt-card-tags">${tags}</div>
        <span class="prompt-card-arrow">→</span>
      </div>
    </div>`;
}

function onSelectPrompt(slug) {
  if (!allData || !allData[slug]) return;
  activeSlug = slug;

  // Update active state in sidebar
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.slug === slug);
  });

  renderPrompt(allData[slug], onCopyFull);
}

function onCopyFull(text) {
  navigator.clipboard.writeText(text).then(() => showToast('已複製完整指令'));
}

function setupSearch() {
  const input = document.getElementById('searchInput');
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    document.querySelectorAll('.nav-item').forEach(el => {
      const label = el.querySelector('.nav-label')?.textContent.toLowerCase() || '';
      const scenario = el.querySelector('.nav-scenario')?.textContent.toLowerCase() || '';
      el.style.display = (!q || label.includes(q) || scenario.includes(q)) ? '' : 'none';
    });
    document.querySelectorAll('.nav-group').forEach(group => {
      const visible = [...group.querySelectorAll('.nav-item')].some(el => el.style.display !== 'none');
      group.style.display = visible ? '' : 'none';
    });
  });
}

init();
