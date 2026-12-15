// Локальный запуск без установки пакетов. Netlify использует netlify/functions/api.mjs.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');

const PUBLIC = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon',
};

async function createServer({ dataDir = process.env.DATA_DIR || path.join(__dirname, 'data') } = {}) {
  const { handleApi } = await import('./backend/api.mjs');
  const { fileStorage } = await import('./backend/files.mjs');
  const storage = fileStorage(dataDir);
  return http.createServer(async (req, res) => {
    try {
      const scheme = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      const url = new URL(req.url, scheme + '://localhost');
      if (url.pathname.startsWith('/api/')) {
        const options = { method: req.method, headers: req.headers };
        if (!['GET', 'HEAD'].includes(req.method)) {
          options.body = Readable.toWeb(req);
          options.duplex = 'half';
        }
        const result = await handleApi(new Request(url, options), () => storage, req.socket.remoteAddress);
        const body = Buffer.from(await result.arrayBuffer());
        res.writeHead(result.status, Object.fromEntries(result.headers));
        return res.end(body);
      }
      const pathname = url.pathname.startsWith('/u/') || url.pathname === '/' ? '/index.html' : url.pathname;
      const file = path.resolve(PUBLIC, '.' + decodeURIComponent(pathname));
      if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Файл не найден');
      }
      const body = fs.readFileSync(file);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch (error) {
      console.error('Ошибка локального сервера', error.name);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: 'Ошибка локального сервера.' }));
    }
  });
}

module.exports = { createServer };
if (require.main === module) {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 3000);
  createServer().then(server => {
    server.listen(port, host, () => console.log('Трекер игр запущен на http://localhost:' + server.address().port));
  });
}
