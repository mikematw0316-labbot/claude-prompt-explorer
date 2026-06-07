#!/usr/bin/env node
/**
 * Fetches Claude Code prompts from GitHub and writes structured JSON
 * Run: node scripts/fetch.js
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

const REPO = 'asgeirtj/system_prompts_leaks';
const FOLDER = 'Anthropic/Claude Code';

// Human-readable metadata for each file (scenario descriptions in Chinese)
const FILE_META = {
  'claude-code-docs-assistant.md': {
    label: '自動產出說明文件',
    scenario: '有產品、程式或流程需要寫說明嗎？讓 AI 幫你一鍵產出完整的說明書、使用手冊，不用自己一行一行寫',
    tags: ['文件', '說明書', '自動產出'],
    icon: '📝',
    group: 'writing'
  },
  // Version-specific configs hidden — not meaningful for general users
  'claude-code-opus-4.8.md': { hidden: true },
  'claude-code-opus-4.6.md': { hidden: true },
  'claude-code-sonnet-4.6.md': { hidden: true },
  'claude-desktop-code.md': { hidden: true },
  'deferred-tools.md': { hidden: true }
};

// Skills metadata (bundled-skills subfolder)
const SKILL_META = {
  // ── 程式開發 ──────────────────────────────
  'debug.md': {
    label: '程式報錯，幫我找出哪裡壞掉',
    scenario: '程式跑不動或出現奇怪錯誤？把錯誤訊息貼給 AI，它幫你找出問題根源並告訴你怎麼修',
    tags: ['除錯', '修復錯誤'],
    icon: '🐛',
    group: 'coding'
  },
  'code-review.md': {
    label: '程式寫完了，幫我看有沒有問題',
    scenario: '有程式碼想確認品質嗎？讓 AI 像資深工程師一樣審查，找出 bug、漏洞、可改善的地方',
    tags: ['品質把關', '代碼審查'],
    icon: '🔍',
    group: 'coding'
  },
  'security-review.md': {
    label: '程式要上線了，幫我掃安全漏洞',
    scenario: '準備把程式對外開放了嗎？讓 AI 先掃一遍，揪出可能被駭客利用的漏洞，安心上線',
    tags: ['資安', '漏洞掃描'],
    icon: '🔒',
    group: 'coding'
  },
  'simplify.md': {
    label: '程式碼太亂，幫我整理得更好讀',
    scenario: '程式能跑但亂到很難維護？讓 AI 幫你重新整理架構，讓它更簡潔、更好懂，功能完全不變',
    tags: ['整理', '重構'],
    icon: '✨',
    group: 'coding'
  },
  'verify.md': {
    label: '我改了程式，確認有沒有壞掉其他功能',
    scenario: '修改程式後怕改壞其他地方嗎？讓 AI 實際跑一遍，確認新功能正常、舊功能也沒被影響',
    tags: ['驗證', '回歸測試'],
    icon: '✅',
    group: 'coding'
  },
  'review.md': {
    label: '這次改動要送審了，幫我全面檢查',
    scenario: '要把程式改動提交給團隊了嗎？讓 AI 先全面審查這次的修改，找出潛在問題再送出',
    tags: ['提交前檢查', '代碼審查'],
    icon: '👁️',
    group: 'coding'
  },
  'run.md': {
    label: '幫我跑跑看，確認程式沒問題',
    scenario: '不想自己一步一步手動測試嗎？讓 AI 幫你啟動程式並實際操作，確認一切正常',
    tags: ['測試', '驗證'],
    icon: '▶️',
    group: 'coding'
  },
  'init.md': {
    label: '接手新專案，幫我整理出一份說明',
    scenario: '剛接手一個陌生專案，不知道從哪裡開始嗎？讓 AI 分析整個結構，自動產出清楚的說明文件',
    tags: ['新專案', '整理架構'],
    icon: '🚀',
    group: 'coding'
  },

  // ── 自動化工作 ─────────────────────────────
  'schedule.md': {
    label: '讓某件事每天定時自動完成',
    scenario: '有重複性工作想自動化嗎？設定好時間和任務，AI 每天固定時間自動執行並回報結果',
    tags: ['自動化', '定時排程'],
    icon: '⏰',
    group: 'automation'
  },
  'loop.md': {
    label: '幫我盯著某個狀態，有變化就通知我',
    scenario: '想搶票、等價格下降、或監控某個網頁嗎？讓 AI 持續盯著，一有變化立刻通知你',
    tags: ['監控', '即時通知'],
    icon: '🔄',
    group: 'automation'
  },
  'batch.md': {
    label: '有大量重複工作，幫我一次全部搞定',
    scenario: '要批次翻譯一堆文件、批次分析大量資料？讓 AI 排隊一次全部幫你跑完，省下大把時間',
    tags: ['批次處理', '大量作業'],
    icon: '📦',
    group: 'automation'
  },

  // ── 進階工具 ──────────────────────────────
  'claude-api.md': {
    label: '我想把 Claude 接進自己的軟體',
    scenario: '想讓自己的產品擁有 AI 能力嗎？這份指南完整說明如何串接 Claude API，少走很多冤枉路',
    tags: ['API串接', '開發應用'],
    icon: '🔌',
    group: 'advanced'
  },
  'fewer-permission-prompts.md': {
    label: 'AI 一直問確認很煩，幫我減少',
    scenario: 'Claude 每次執行都要問你「確定嗎？」很打斷思緒嗎？這個指令幫你建立允許清單，讓 AI 更順暢運作',
    tags: ['減少打擾', '效率提升'],
    icon: '🔓',
    group: 'advanced'
  },
  'keybindings-help.md': {
    label: '我想設定自己的快捷鍵',
    scenario: '有常用功能想一鍵觸發嗎？這個指令幫你把操作綁定到你習慣的鍵盤快捷鍵',
    tags: ['個人化', '快捷操作'],
    icon: '⌨️',
    group: 'advanced'
  }
};

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const options = {
      headers: { 'User-Agent': 'claude-prompt-explorer/1.0' }
    };
    https.get(url, options, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch(e) { reject(new Error(`JSON parse error: ${e.message} for ${url}`)); }
      });
    }).on('error', reject);
  });
}

function fetchText(url) {
  return new Promise((resolve, reject) => {
    const options = {
      headers: { 'User-Agent': 'claude-prompt-explorer/1.0' }
    };
    https.get(url, options, res => {
      // Handle redirects
      if (res.statusCode === 301 || res.statusCode === 302) {
        return fetchText(res.headers.location).then(resolve).catch(reject);
      }
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function parseSections(markdown) {
  const lines = markdown.split('\n');
  const sections = [];
  let current = null;
  let inCodeBlock = false;

  for (const line of lines) {
    if (line.startsWith('```')) inCodeBlock = !inCodeBlock;

    if (!inCodeBlock && line.startsWith('## ')) {
      if (current) sections.push(current);
      current = {
        id: line.slice(3).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        title: line.slice(3).trim(),
        content: ''
      };
    } else if (!inCodeBlock && line.startsWith('# ') && sections.length === 0 && !current) {
      // Skip H1 title
    } else if (current) {
      current.content += line + '\n';
    }
  }
  if (current) sections.push(current);

  // If no H2 sections, treat whole content as one section
  if (sections.length === 0 && markdown.trim()) {
    sections.push({
      id: 'full-content',
      title: '完整內容',
      content: markdown
    });
  }

  return sections.map(s => ({
    ...s,
    content: s.content.trim(),
    charCount: s.content.length,
    placeholders: detectPlaceholders(s.content)
  }));
}

function detectPlaceholders(text) {
  const found = new Set();
  // {variable} style
  const curly = text.matchAll(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g);
  for (const m of curly) found.add(m[1]);
  return [...found];
}

async function main() {
  console.log('Fetching file list from GitHub...');
  const apiBase = `https://api.github.com/repos/${REPO}/contents/${encodeURIComponent(FOLDER)}`;

  let files;
  try {
    files = await fetchJson(apiBase);
  } catch(e) {
    console.error('Failed to fetch file list:', e.message);
    process.exit(1);
  }

  const prompts = {};
  const manifest = { fetchedAt: new Date().toISOString(), files: [] };

  // Main files
  for (const file of files) {
    if (file.type !== 'file' || !file.name.endsWith('.md')) continue;

    console.log(`Fetching: ${file.name}`);
    try {
      const content = await fetchText(file.download_url);
      const meta = FILE_META[file.name] || {
        label: file.name.replace('.md', '').replace(/-/g, ' '),
        scenario: '查看此 Claude 指令模板的詳細內容',
        tags: ['通用'],
        icon: '📝',
        group: 'main'
      };

      const sections = parseSections(content);
      const slug = file.name.replace('.md', '').replace(/\./g, '-');

      prompts[slug] = {
        slug,
        ...meta,
        group: meta.group || 'main',
        fileName: file.name,
        rawMarkdown: content,
        sections,
        sectionCount: sections.length,
        charCount: content.length
      };

      manifest.files.push({ slug, ...meta, fileName: file.name, sectionCount: sections.length });
    } catch(e) {
      console.error(`Failed to fetch ${file.name}:`, e.message);
    }
  }

  // Skills subfolder
  console.log('Fetching skills...');
  try {
    const skillsFolder = `${apiBase}/bundled-skills`;
    const skillsUrl = `https://api.github.com/repos/${REPO}/contents/${encodeURIComponent(FOLDER)}/bundled-skills`;
    const skillFiles = await fetchJson(skillsUrl);

    for (const file of skillFiles) {
      if (file.type !== 'file' || !file.name.endsWith('.md')) continue;
      console.log(`Fetching skill: ${file.name}`);
      try {
        const content = await fetchText(file.download_url);
        const meta = SKILL_META[file.name] || {
          label: file.name.replace('.md', '').replace(/-/g, ' '),
          scenario: '查看此技能指令的詳細內容',
          tags: ['技能'],
          icon: '🛠️'
        };

        const sections = parseSections(content);
        const slug = `skill-${file.name.replace('.md', '').replace(/\./g, '-')}`;

        prompts[slug] = {
          slug,
          ...meta,
          group: meta.group || 'coding',
          fileName: file.name,
          rawMarkdown: content,
          sections,
          sectionCount: sections.length,
          charCount: content.length
        };

        manifest.files.push({ slug, ...meta, group: meta.group || 'coding', fileName: file.name, sectionCount: sections.length });
      } catch(e) {
        console.error(`Failed to fetch skill ${file.name}:`, e.message);
      }
    }
  } catch(e) {
    console.log('Skills folder not found or error:', e.message);
  }

  // Write output
  const dataDir = path.join(__dirname, '../data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  fs.writeFileSync(path.join(dataDir, 'prompts.json'), JSON.stringify(prompts, null, 2));
  fs.writeFileSync(path.join(dataDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

  console.log(`\nDone! Fetched ${Object.keys(prompts).length} prompts.`);
  console.log(`Written to: data/prompts.json, data/manifest.json`);
}

main();
