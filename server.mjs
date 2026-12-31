import http from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 5173;
const LAN_ENABLED = !['127.0.0.1', 'localhost', '::1'].includes(HOST);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};
const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.txt', '.md']);

function lanAddresses() {
  const result = [];
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const info of interfaces[name] || []) {
      if (info.family === 'IPv4' && !info.internal) result.push(info.address);
    }
  }
  return Array.from(new Set(result));
}

function send(res, status, body, headers) {
  const text = typeof body === 'string' || Buffer.isBuffer(body) ? body : String(body);
  res.writeHead(status, Object.assign({
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store'
  }, headers || {}));
  res.end(text);
}

function resolveStatic(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch (err) {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const relative = decoded.replace(/^\/+/, '');
  const target = path.resolve(ROOT, relative || 'index.html');
  const rootWithSep = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
  if (target !== ROOT && !target.startsWith(rootWithSep)) return null;
  return target;
}

const server = http.createServer(async (req, res) => {
  try {
    const method = req.method || 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
      return;
    }
    const url = new URL(req.url || '/', 'http://localhost');
    if (url.pathname === '/api/status') {
      const lan = LAN_ENABLED ? lanAddresses().map((ip) => 'http://' + ip + ':' + PORT) : [];
      const body = JSON.stringify({ ok: true, port: PORT, lan, lanEnabled: LAN_ENABLED });
      send(res, 200, body, { 'Content-Type': 'application/json; charset=utf-8' });
      return;
    }
    if (url.pathname === '/favicon.ico') {
      send(res, 302, '', { Location: '/icons/favicon.svg' });
      return;
    }
    let target = resolveStatic(url.pathname);
    if (!target) {
      send(res, 403, 'Forbidden');
      return;
    }
    let stat;
    try {
      stat = statSync(target);
      if (stat.isDirectory()) {
        target = path.join(target, 'index.html');
        stat = statSync(target);
      }
    } catch (err) {
      send(res, 404, 'Not Found');
      return;
    }
    if (!stat.isFile()) {
      send(res, 404, 'Not Found');
      return;
    }
    const ext = path.extname(target).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'no-cache'
    };
    // 本地预览与 GitHub Pages 保持同样的文本压缩口径，避免把未压缩体积误当成线上首屏传输量。
    if (COMPRESSIBLE.has(ext) && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) {
      const compressed = gzipSync(readFileSync(target), { level: 6 });
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      headers['Content-Length'] = compressed.length;
      res.writeHead(200, headers);
      res.end(method === 'HEAD' ? undefined : compressed);
      return;
    }
    res.writeHead(200, headers);
    if (method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(target).on('error', () => {
      if (!res.headersSent) send(res, 500, 'Internal Server Error');
      else res.destroy();
    }).pipe(res);
  } catch (err) {
    if (!res.headersSent) send(res, 500, 'Internal Server Error');
    else res.destroy();
  }
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error('端口 ' + PORT + ' 已被占用。请关闭占用该端口的程序，或使用 PORT=5174 重新启动。');
  } else {
    console.error('服务器启动失败：', err);
  }
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log('词阶 CET4·6 已启动');
  console.log('本机访问：http://localhost:' + PORT);
  if (LAN_ENABLED) {
    console.log('提示：当前通过 HOST=' + HOST + ' 开放了局域网访问，仅建议在可信局域网内使用，请勿暴露到公网。');
    for (const ip of lanAddresses()) console.log('局域网访问：http://' + ip + ':' + PORT);
  } else {
    console.log('默认仅本机可访问；如需手机同一 Wi-Fi 预览，请显式设置 HOST=0.0.0.0（仅可信局域网）。');
  }
  console.log('按 Ctrl+C 停止服务');
});
