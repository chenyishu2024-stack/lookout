// LookOut 示例原型。零依赖：node server.mjs，然后打开 http://localhost:4177
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4177);
const DEMO = path.join(ROOT, 'demo');
const STATE = path.join(ROOT, 'data', 'collection.json'); // 收集：看过哪些照片、走到过哪些地点
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg' };

// 每张示例照片一份 demo/<编号>-<名>.json，按编号排
const sets = fs.readdirSync(DEMO).filter(f => f.endsWith('.json')).sort((a, b) => parseInt(a) - parseInt(b))
  .map(f => JSON.parse(fs.readFileSync(path.join(DEMO, f), 'utf8')));

async function saveState(req) {
  let text = '';
  for await (const chunk of req.setEncoding('utf8')) text += chunk;
  JSON.parse(text); // 不是 JSON 就报错，不写坏文件
  fs.mkdirSync(path.dirname(STATE), { recursive: true });
  fs.writeFileSync(STATE + '.tmp', text);
  fs.renameSync(STATE + '.tmp', STATE);
}

http.createServer(async (req, res) => {
  const json = body => res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }).end(body);
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (url === '/api/demo') return json(JSON.stringify(sets));
    if (url === '/api/state' && req.method === 'POST') { await saveState(req); return json('{}'); }
    if (url === '/api/state') return json(fs.existsSync(STATE) ? fs.readFileSync(STATE) : '{}');
    const [dir, name] = url.startsWith('/samples/') ? [path.join(DEMO, 'photos'), url.slice(9)] : [path.join(ROOT, 'public'), url === '/' ? 'index.html' : url];
    const file = path.join(dir, name);
    if (!file.startsWith(dir + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end('not found');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    console.error(req.method, req.url, e.message);
    res.writeHead(500).end(e.message);
  }
}).listen(PORT, '127.0.0.1', () => console.log(`LookOut → http://localhost:${PORT}`));
