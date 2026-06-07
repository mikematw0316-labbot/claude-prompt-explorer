const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3333;
const PUBLIC = path.join(__dirname, 'public');
const DATA = path.join(__dirname, 'data');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  let urlPath = req.url.split('?')[0];

  // API: serve data files
  if (urlPath.startsWith('/data/')) {
    const file = path.join(DATA, urlPath.slice(6));
    if (!file.startsWith(DATA)) { res.writeHead(403); return res.end(); }
    try {
      const content = fs.readFileSync(file);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(content);
    } catch { res.writeHead(404); res.end('Not found'); }
    return;
  }

  // Static files
  if (urlPath === '/') urlPath = '/index.html';
  const file = path.join(PUBLIC, urlPath);
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }

  try {
    const content = fs.readFileSync(file);
    const ext = path.extname(file);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
    res.end(content);
  } catch { res.writeHead(404); res.end('Not found'); }
});

server.listen(PORT, () => {
  console.log(`Claude Prompt Explorer running at http://localhost:${PORT}`);
});
