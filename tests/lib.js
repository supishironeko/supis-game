/* Dipakai uji Chrome: server statis dengan tiruan Apps Script. API_URL diganti ke server uji ini, jadi server asli tidak tersentuh. */
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { load } = require('../backend/test/mock-test');

const root = path.join(__dirname, '..');
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' };

/** { base, app, close }. api: false melayani situs tanpa login (API_URL kosong). delay: lama jawaban API dalam ms. */
exports.serve = async function ({ api = true, delay = 0 } = {}) {
  const app = load();
  app.context.setup();
  let base = '';
  const server = http.createServer((req, res) => {
    if (req.method === 'POST') {
      let body = '';
      req.setEncoding('utf8');
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(app.raw(body)));
      }, delay));
      return;
    }
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).slice(1) || 'index.html');
    if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    let data = fs.readFileSync(file);
    if (file === path.join(root, 'js', 'config.js')) {
      data = data.toString().replace(/API_URL: '[^']*'/, "API_URL: '" + (api ? base + 'api' : '') + "'");
      if (data.includes('script.google.com')) throw new Error('API asli masih terpasang');
    }
    res.writeHead(200, { 'Content-Type': TYPES[file.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port + '/';
  return { base, app, close: () => server.close() };
};
