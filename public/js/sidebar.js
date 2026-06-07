export function renderSidebar(data, onSelect) {
  const nav = document.getElementById('sidebarNav');
  const prompts = Object.values(data);

  const main = prompts.filter(p => p.group === 'main');
  const skills = prompts.filter(p => p.group === 'skills');

  let html = '';

  if (main.length) {
    html += `<div class="nav-group">
      <div class="nav-group-label">🤖 主要指令</div>
      ${main.map(p => navItem(p)).join('')}
    </div>`;
  }

  if (skills.length) {
    html += `<div class="nav-group">
      <div class="nav-group-label">🛠 技能模板</div>
      ${skills.map(p => navItem(p)).join('')}
    </div>`;
  }

  nav.innerHTML = html;

  nav.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', () => onSelect(el.dataset.slug));
  });
}

function navItem(p) {
  return `
    <div class="nav-item" data-slug="${p.slug}">
      <span class="nav-icon">${p.icon || '📄'}</span>
      <div class="nav-content">
        <div class="nav-label">${p.label}</div>
        <div class="nav-scenario">${p.scenario}</div>
      </div>
    </div>`;
}
