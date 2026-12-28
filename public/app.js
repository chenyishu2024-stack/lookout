// LookOut 前端：示例照片、每件物的地图。收集页在 collect.js。
// 每件物是一座迷宫：中心是物，照片上每个能查到记录的信息点（红点）是一条通往迷雾的路。
// 点一条路，路尽头的地点是一条真实的公开记录，由物用“我”讲出来。查不到记录的地方是墙。
// 全部内容提前做好，放在 demo/*.json。

const $ = s => document.querySelector(s);
const t = I18N.t;
const L = v => (v && typeof v === 'object' ? v[I18N.lang] : v); // 数据里的文字分中英文
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PHOTO_W = 520, R1 = 270, STEP = 240, MIN_ARC = 170, MAP_GAP = 260, FRESH = 1500;

let sets = [];           // 示例照片：{ photo, w, h, scene, objects }
const objs = new Map();  // 物的 id → 物
// photos：看过的照片（按先后）；roots：打开过的物；nodes：地图上的点；cur：正在看的照片
const state = { photos: [], roots: [], nodes: new Map(), cur: null, selected: null, view: { x: 0, y: 0, k: 1 }, centers: new Map() };

// ---------------- 地图上的点 ----------------
// 物：id = 照片/序号。信息点：id = 物/d序号。其余地点：id = 物/地点的键。
// key 是它在 demo/*.json 里对应的地点；open 表示已经走到
const node = id => state.nodes.get(id);
const kids = n => n.children.map(node);
const rootOf = id => id.split('/').slice(0, 2).join('/');
const objOf = id => objs.get(rootOf(id));
const cardOf = n => (n.parentId ? objOf(n.id).places[n.key] : objOf(n.id).root);
const detailOf = n => (n.detail === undefined ? null : objOf(n.id).details[n.detail]);
const isWall = n => n.open && !!cardOf(n).wall;
const isFresh = at => performance.now() - at < FRESH;
const visRoots = () => state.roots.filter(r => objs.get(r).set === state.cur);
function ancestors(id) {
  const out = [];
  for (let n = node(id); n; n = node(n.parentId)) out.unshift(n);
  return out;
}
function walk(id, fn) { const n = node(id); fn(n); n.children.forEach(c => walk(c, fn)); }
function mapNodes(id) { const out = []; walk(rootOf(id), n => out.push(n)); return out; }
function addNode(n) { state.nodes.set(n.id, { children: [], links: [], open: false, ...n }); return n.id; }
// 路的名字：照片上来的路写照片上的原文，其余写上一站给它的名字
function roadName(n) {
  if (!n.parentId) return L(objOf(n.id).name);
  return L(detailOf(n)?.text ?? cardOf(node(n.parentId)).branches.find(b => b.to === n.key).label);
}
const titleOf = n => (n.parentId && n.open ? L(cardOf(n).title) : roadName(n));

// ---------------- 保存 ----------------
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const { photos, roots } = state;
    const nodes = [...state.nodes.values()].map(({ id, parentId, depth, key, detail, open, children, links }) => ({ id, parentId, depth, key, detail, open, children, links }));
    fetch('/api/state', { method: 'POST', body: JSON.stringify({ photos, roots, nodes }) });
  }, 400);
}
async function load() {
  sets = await fetch('/api/demo').then(r => r.json());
  for (const s of sets) s.objects.forEach((o, i) => { o.id = `${s.photo.replace(/\.\w+$/, '')}/${i}`; o.set = s; objs.set(o.id, o); });
  const s = await fetch('/api/state').then(r => r.json());
  if (!s.photos) return;
  const nodes = state.nodes;
  Object.assign(state, { photos: s.photos, roots: s.roots, nodes: new Map(s.nodes.map(n => [n.id, n])) });
  // 示例数据改过，旧的收集对不上了：从头开始
  try { state.nodes.forEach(roadName); } catch { Object.assign(state, { photos: [], roots: [], nodes }); }
}

// ---------------- 选照片 ----------------
function showStart() {
  $('#start').hidden = false;
  $('#collectView').hidden = true;
  $('#backBtn').hidden = !state.roots.length;
  $('#samples').innerHTML = sets.map((s, i) => `<img src="samples/${encodeURIComponent(s.photo)}" data-i="${i}" alt="" loading="lazy" class="${state.photos.includes(s.photo) ? 'done' : ''}">`).join('');
}
$('#samples').onclick = e => {
  const s = sets[e.target.dataset.i];
  if (!s) return;
  const seen = state.photos.includes(s.photo);
  if (!seen) { state.photos.push(s.photo); save(); }
  enterMap(s);
  if (!seen && s.objects.length === 1) setTimeout(() => openObject(s.objects[0]), 400);
};

function enterMap(set) {
  state.cur = set;
  state.selected = null;
  $('#start').hidden = $('#collectView').hidden = $('#drawer').hidden = true;
  $('#mapView').hidden = false;
  $('#sceneLine').textContent = L(set.scene);
  $('#places').innerHTML = '';
  renderPhoto();
  renderAll();
  fit(false);
}

// 照片：每件物一个细框，每个信息点一个光点。红 = 查得到，灰 = 只能看
const photoBox = () => { const h = PHOTO_W * state.cur.h / state.cur.w; return { x: -PHOTO_W, y: -h / 2, w: PHOTO_W, h }; };
function renderPhoto() {
  const at = ([y0, x0, y1, x1]) => `top:${y0 / 10}%;left:${x0 / 10}%;height:${(y1 - y0) / 10}%;width:${(x1 - x0) / 10}%`;
  const p = photoBox(), el = $('#photo');
  el.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px`;
  el.innerHTML = `<img src="samples/${encodeURIComponent(state.cur.photo)}" draggable="false" alt="">` + state.cur.objects.map(o =>
    `<button class="obj" data-obj="${o.id}" title="${esc(L(o.name))}" style="${at(o.box_2d)}"></button>` + o.details.map((d, k) =>
      `<div class="detail" data-id="${o.id}/d${k}" style="${at(d.box_2d)}"></div>
      <button class="dot ${d.to ? 'red' : 'grey'}" data-obj="${o.id}" data-id="${o.id}/d${k}" title="${esc(L(d.text))}" style="top:${d.point[0] / 10}%;left:${d.point[1] / 10}%;animation-delay:${k * 0.37 % 2.4}s"></button>`).join('')).join('');
}
$('#photo').onclick = e => { const b = e.target.closest('button'); if (b) openObject(objs.get(b.dataset.obj), b.dataset.id); };
// 鼠标停在信息点或它的路口上：照片上的框和地图上的路口一起亮
$('#world').addEventListener('mouseover', e => {
  const id = e.target.closest('.dot, .place')?.dataset.id;
  document.querySelectorAll('.detail, .place').forEach(el => el.classList.toggle('hot', !!id && el.dataset.id === id && !!node(id)?.parentId && node(id).detail !== undefined));
});

// ---------------- 走路 ----------------
function openObject(o, gateId) {
  if (!node(o.id)) {
    addNode({ id: o.id, parentId: null, depth: 0, open: true, openedAt: performance.now() });
    // 只有查得到记录的信息点才是路
    o.details.forEach((d, k) => { if (d.to) node(o.id).children.push(addNode({ id: `${o.id}/d${k}`, parentId: o.id, depth: 1, key: d.to, detail: k })); });
    state.roots.push(o.id);
    save();
  }
  if (narrow()) $('#drawer').hidden = false; // 手机上抽屉马上会盖住下半屏：先按上半屏取景
  renderAll();
  focusMap(o.id);
  select(o.id);
  if (node(gateId)) setTimeout(() => go(gateId), 250);
}

// 走到一个地点。返回最后停在哪个地点：同一个地点已经在图上时，这条路汇到那里
function reveal(id) {
  const n = node(id), all = mapNodes(id);
  const trail = ancestors(id);
  const link = (from, to) => { if (from !== to && !from.links.includes(to.id) && !to.links.includes(from.id)) from.links.push(to.id); };
  const twin = all.find(m => m !== n && m.open && m.key === n.key);
  if (twin) {
    const parent = node(n.parentId);
    parent.children = parent.children.filter(c => c !== id);
    state.nodes.delete(id);
    for (const m of all) if (m.links.includes(id)) { m.links = m.links.filter(x => x !== id); link(m, twin); }
    if (!trail.includes(twin)) link(parent, twin);
    save();
    return twin.id;
  }
  n.open = true;
  n.openedAt = performance.now();
  for (const b of cardOf(n).branches || []) {
    if (trail.some(m => m.key === b.to)) continue; // 绕回来时的路，不算
    const same = all.find(m => m.key === b.to);
    if (same) link(n, same);
    else n.children.push(addNode({ id: `${rootOf(id)}/${b.to}`, parentId: id, depth: n.depth + 1, key: b.to }));
  }
  if (isComplete(rootOf(id))) node(rootOf(id)).completedAt = performance.now();
  save();
  return id;
}
function go(id) {
  if (node(id).open) { select(id); ensureVisible(id); return; }
  id = reveal(id);
  renderAll();
  select(id);
  focusOn(id);
}
function select(id) {
  state.selected = id;
  document.querySelectorAll('.place').forEach(el => el.classList.toggle('sel', el.dataset.id === id));
  renderDrawer();
}

function countTree(rootId) {
  const all = mapNodes(rootId), open = all.filter(n => n.open), walls = open.filter(isWall).length;
  return {
    left: all.length - open.length, share: all.length > 1 ? (open.length - 1) / (all.length - 1) : 0,
    places: open.length - 1 - walls, walls, depth: Math.max(...open.map(n => n.depth)), merges: open.reduce((s, n) => s + n.links.length, 0),
  };
}
const isComplete = rootId => countTree(rootId).left === 0;

// ---------------- 布局：每件物一张放射状的地图 ----------------
function hashNum(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }

function layoutMap(rootId) {
  const leaves = new Map();
  const countLeaves = n => { const v = kids(n).reduce((s, k) => s + countLeaves(k), 0) || 1; leaves.set(n, v); return v; };
  countLeaves(node(rootId));
  // 每一层的半径：点越多，圈越大，保证地点之间不挤
  const perDepth = [];
  walk(rootId, n => { perDepth[n.depth] = (perDepth[n.depth] || 0) + 1; });
  const radius = [0];
  for (let d = 1; d < perDepth.length; d++) radius[d] = Math.max(R1 + STEP * (d - 1), (perDepth[d] * MIN_ARC) / (2 * Math.PI), radius[d - 1] + STEP * 0.85);
  const place = (n, a0, a1) => {
    const span = a1 - a0;
    const a = (a0 + a1) / 2 + (n.depth && (hashNum(n.id + 'a') - 0.5) * Math.min(span * 0.3, 0.25));
    const r = radius[n.depth] + (n.depth && (hashNum(n.id + 'r') - 0.5) * 50);
    n.pos = { x: r * Math.cos(a), y: r * Math.sin(a) };
    for (const k of kids(n)) { const s = span * leaves.get(k) / leaves.get(n); place(k, a0, a0 + s); a0 += s; }
  };
  const start = -Math.PI / 2 - Math.PI / Math.max(2, node(rootId).children.length);
  place(node(rootId), start, start + 2 * Math.PI);
  return radius[radius.length - 1] + 160;
}
function layout() {
  let x = 0;
  state.centers.clear();
  for (const r of visRoots()) {
    const R = layoutMap(r), cx = x + MAP_GAP + R;
    state.centers.set(r, { x: cx, R });
    walk(r, n => { n.pos.x += cx; });
    x = cx + R;
  }
}

// ---------------- 画地图 ----------------
// 走得越远灰度越浓
const LIGHT = [96, 80, 64, 50, 37, 26, 17, 10];
const light = d => LIGHT[Math.min(d, LIGHT.length - 1)];
const shade = d => `hsl(0 0% ${light(d)}%)`;

// 从照片里裁出一件物
function thumb(o, attrs = '') {
  const { photo, w, h } = o.set, [y0, x0, y1, x1] = o.box_2d.map(v => v / 1000), pad = 0.06;
  const x = Math.max(0, x0 - pad) * w, y = Math.max(0, y0 - pad) * h;
  return `<svg ${attrs} viewBox="${x} ${y} ${Math.min(1, x1 + pad) * w - x} ${Math.min(1, y1 + pad) * h - y}" preserveAspectRatio="xMidYMid slice"><image href="samples/${encodeURIComponent(photo)}" width="${w}" height="${h}"></image></svg>`;
}

function renderAll() {
  layout();
  const vis = visRoots().flatMap(mapNodes), ids = new Set(vis.map(n => n.id));
  vis.forEach(renderPlace);
  document.querySelectorAll('.place').forEach(el => { if (!ids.has(el.dataset.id)) el.remove(); });
  drawGround();
  drawFog();
  renderProgress();
  document.querySelectorAll('.obj').forEach(b => b.classList.toggle('opened', state.nodes.has(b.dataset.obj)));
  document.querySelectorAll('.dot').forEach(d => d.classList.toggle('done', !!node(d.dataset.id)?.open));
}
const placeEl = id => document.querySelector(`.place[data-id="${CSS.escape(id)}"]`);
function renderPlace(n) {
  let el = placeEl(n.id);
  if (!el) {
    el = document.createElement('button');
    el.dataset.id = n.id;
    $('#places').appendChild(el);
    const p = placeEl(n.parentId)?.style; // 新地点从它的上一站长出来
    if (p) { el.style.left = p.left; el.style.top = p.top; el.offsetWidth; }
  }
  el.style.left = n.pos.x + 'px';
  el.style.top = n.pos.y + 'px';
  el.style.setProperty('--shade', shade(n.depth));
  el.style.setProperty('--ink', light(n.depth) < 55 ? '#fff' : '#111');
  el.setAttribute('aria-label', titleOf(n));
  let cls, html;
  if (!n.parentId) {
    cls = `plaza${isComplete(n.id) ? ' complete' : ''}`;
    html = `<span class="medal">${thumb(objOf(n.id), 'class="face"')}<svg viewBox="0 0 120 120" class="ring"><circle cx="60" cy="60" r="56" pathLength="100" style="stroke-dasharray:${100 * countTree(n.id).share} 100"></circle></svg></span><span class="pname">${esc(roadName(n))}</span>`;
  } else if (!n.open) {
    // 还在迷雾里的路口：照片上来的是红点，路上长出来的是灰点
    cls = `gate${detailOf(n) ? ' fromphoto' : ''}`;
    html = `<span class="orb"></span><span class="q">${esc(roadName(n))}</span>`;
  } else if (isWall(n)) {
    cls = 'wallend';
    html = `<span class="q">${esc(roadName(n))}</span>`;
  } else {
    const merged = mapNodes(n.id).some(m => m.links.includes(n.id));
    cls = `spot${merged ? ' merged' : ''}${isFresh(n.openedAt) ? ' just' : ''}`;
    html = `<b class="title">${esc(titleOf(n))}</b>${viz(cardOf(n).data, 150)}`;
  }
  el.className = `place ${cls}${state.selected === n.id ? ' sel' : ''}`;
  el.innerHTML = html;
}
$('#places').onclick = e => { const el = e.target.closest('.place'); if (el) go(el.dataset.id); };

// 路：一条弯曲的小路
function roadPath(a, b, id) {
  const dx = b.x - a.x, dy = b.y - a.y, k = (hashNum(id) - 0.5) * 0.45;
  return `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${(a.x + dx / 2 - dy * k).toFixed(1)},${(a.y + dy / 2 + dx * k).toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
}
function drawGround() {
  const roots = visRoots(), p = photoBox();
  let s = '';
  roots.forEach((r, i) => {
    // 照片上的物 → 地图起点。后面的地图离照片远：连线从前面几张地图的上方绕过去
    const [y0, , y1, x1] = objs.get(r).box_2d;
    const a = { x: p.x + p.w * x1 / 1000, y: p.y + p.h * (y0 + y1) / 2000 }, b = node(r).pos;
    const cy = -2 * (Math.max(0, ...roots.slice(0, i).map(q => state.centers.get(q).R)) + 60) - (a.y + b.y) / 2;
    s += `<path d="${i ? `M${a.x},${a.y} C${a.x + 200},${cy} ${b.x - 200},${cy} ${b.x},${b.y}` : roadPath(a, b, r)}" class="road link"></path><circle cx="${a.x}" cy="${a.y}" r="5" class="tack"></circle>`;
    walk(r, n => {
      for (const k of kids(n)) {
        s += `<path d="${roadPath(n.pos, k.pos, k.id)}" class="road ${k.open ? 'open' : 'fogged'}${isFresh(k.openedAt) ? ' grow' : ''}" pathLength="1" style="--shade:${shade(k.depth)}"></path>`;
      }
      for (const m of n.links.map(node)) {
        s += `<path d="${roadPath(n.pos, m.pos, n.id + m.id)}" class="road merge${m.open ? '' : ' fogged'}" style="--shade:${shade(Math.max(n.depth, m.depth))}"></path>`;
      }
      if (isWall(n)) {
        const q = node(n.parentId).pos, dx = n.pos.x - q.x, dy = n.pos.y - q.y, u = 16 / Math.hypot(dx, dy);
        s += `<path d="M${n.pos.x - dy * u},${n.pos.y + dx * u} L${n.pos.x + dy * u},${n.pos.y - dx * u}" class="wall"></path>`;
      }
    });
  });
  $('#ground').innerHTML = s;
}

// 雾的纹理：用画布随机画一些柔和的云团，首尾相接可以无缝平铺
function makeFogTexture() {
  const S = 640, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#e6e6e6';
  g.fillRect(0, 0, S, S);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, y = rnd() * S, r = 80 + rnd() * 200, isLight = rnd() < 0.6;
    const rgb = isLight ? '255,255,255' : '120,120,120', col = `rgba(${rgb},${isLight ? 0.2 + rnd() * 0.3 : 0.06 + rnd() * 0.08})`;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gr.addColorStop(0, col);
      gr.addColorStop(1, `rgba(${rgb},0)`); // 透明端用同一种颜色，否则渐变中间会发灰
      g.fillStyle = gr;
      g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
    }
  }
  return c.toDataURL('image/jpeg', 0.85);
}
$('#fog').innerHTML = `<defs>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="40"></feGaussianBlur></filter>
  <radialGradient id="clear"><stop offset="0" stop-color="#000"></stop><stop offset=".55" stop-color="#000"></stop><stop offset="1" stop-color="#000" stop-opacity="0"></stop></radialGradient>
  <radialGradient id="clearWide"><stop offset="0" stop-color="#000"></stop><stop offset=".82" stop-color="#000"></stop><stop offset="1" stop-color="#000" stop-opacity="0"></stop></radialGradient>
  <pattern id="cloud" width="640" height="640" patternUnits="userSpaceOnUse"><image href="${makeFogTexture()}" width="640" height="640"></image></pattern>
  <mask id="fogmask" maskUnits="userSpaceOnUse" x="-50000" y="-50000" width="100000" height="100000">
    <rect x="-50000" y="-50000" width="100000" height="100000" fill="#fff"></rect><g id="fogholes"></g>
  </mask>
</defs>
<rect x="-50000" y="-50000" width="100000" height="100000" fill="url(#cloud)" mask="url(#fogmask)" opacity=".97"></rect>`;

// 迷雾：整张地图盖着雾，照片、走到的地点和走过的路把雾挖开；整张走完，雾全部散开
function drawFog() {
  const p = photoBox();
  let s = `<rect x="${p.x - 70}" y="${p.y - 70}" width="${p.w + 140}" height="${p.h + 160}" filter="url(#soft)"></rect>`;
  const hole = (x, y, r, fill, at) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${fill})" class="hole${isFresh(at) ? ' fresh' : ''}"></circle>`;
  for (const r of visRoots()) {
    const c = state.centers.get(r);
    if (isComplete(r)) s += hole(c.x, 0, c.R + 120, 'clearWide', node(r).completedAt);
    for (const n of mapNodes(r).filter(n => n.open)) {
      s += hole(n.pos.x, n.pos.y, n.parentId ? 175 : 230, 'clear', n.openedAt);
      if (n.parentId) s += `<path d="${roadPath(node(n.parentId).pos, n.pos, n.id)}" class="trail"></path>`;
      for (const m of n.links.map(node)) if (m.open) s += `<path d="${roadPath(n.pos, m.pos, n.id + m.id)}" class="trail"></path>`;
    }
  }
  $('#fogholes').innerHTML = s;
}

function renderProgress() {
  $('#progress').innerHTML = visRoots().map(r => {
    const c = countTree(r);
    return `<button class="prog${c.left ? '' : ' done'}" data-id="${r}"><b>${esc(roadName(node(r)))}</b><span class="bar"><i style="width:${100 * c.share}%"></i></span>
      <span>${c.left ? t('open', c.left) : t('complete')}</span><span>${t('stats', c.places, c.walls, c.merges, c.depth)}</span></button>`;
  }).join('');
}
$('#progress').onclick = e => { const id = e.target.closest('.prog')?.dataset.id; if (id) { select(id); focusMap(id); } };

// ---------------- 抽屉：物的自述，和这个地点的来源 ----------------
const cardHTML = c => `<blockquote class="voice">${esc(L(c.voice))}</blockquote>${c.note ? `<p class="note">${esc(L(c.note))}</p>` : ''}${
  c.sources ? `<ol class="sources">${c.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join('')}</ol>` : ''}`;
function renderDrawer() {
  const n = node(state.selected);
  $('#drawer').hidden = !n;
  if (!n) return;
  const top = n.parentId
    ? `<nav class="trail">${ancestors(n.id).map(a => `<button data-id="${a.id}">${esc(titleOf(a))}</button>`).join('<span>›</span>')}</nav>`
    : thumb(objOf(n.id), 'class="dthumb"').replace('slice', 'meet');
  $('#drawerBody').innerHTML = `${top}<h2>${esc(titleOf(n))}</h2>${cardHTML(cardOf(n))}`;
  $('#drawerBody').scrollTop = 0;
}
$('#drawerBody').onclick = e => { const id = e.target.closest('.trail button')?.dataset.id; if (id) { select(id); focusOn(id); } };
$('#drawerClose').onclick = () => select(null);

// ---------------- 平移缩放 ----------------
function applyView(anim) {
  const w = $('#world'), v = state.view;
  w.style.transition = anim ? 'transform .6s cubic-bezier(.2,.7,.2,1)' : 'none';
  w.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.k})`;
}
// 抽屉开着时，剩下看得见的那块：电脑上在左边，手机上在上面
const viewW = () => innerWidth - ($('#drawer').hidden || narrow() ? 0 : 440);
const viewH = () => ($('#drawer').hidden || !narrow() ? innerHeight : Math.round(innerHeight * 0.42));
function centerOn(x, y, anim = true) {
  const v = state.view;
  v.x = viewW() / 2 - x * v.k;
  v.y = (viewH() + 70) / 2 - y * v.k;
  applyView(anim);
}
function fitBox(x0, x1, y0, y1, anim, maxK) {
  state.view.k = Math.min(maxK, Math.max(0.12, Math.min((viewW() - 60) / (x1 - x0), (viewH() - 130) / (y1 - y0))));
  centerOn((x0 + x1) / 2, (y0 + y1) / 2, anim);
}
function fit(anim = true) {
  const p = photoBox(), cs = [...state.centers.values()], R = Math.max(p.h / 2 + 50, ...cs.map(c => c.R));
  fitBox(p.x - 40, Math.max(40, ...cs.map(c => c.x + c.R)), -R, R, anim, 1);
}
function focusMap(rootId) {
  const c = state.centers.get(rootId);
  fitBox(c.x - c.R, c.x + c.R, -c.R, c.R, true, 0.9);
}
// 让新地点和它前方的路都在视野里：沿着前进方向稍微偏移
function focusOn(id) {
  const { x, y } = node(id).pos, dx = x - state.centers.get(rootOf(id)).x, d = Math.hypot(dx, y) || 1;
  state.view.k = Math.max(state.view.k, 0.6);
  centerOn(x + dx / d * 120, y + y / d * 120);
}
// 选中的地点如果被抽屉挡住或在屏幕外，把它挪进视野，不改缩放
function ensureVisible(id) {
  const { x, y } = node(id).pos, v = state.view, sx = v.x + x * v.k, sy = v.y + y * v.k, m = narrow() ? 40 : 120;
  if (sx < m || sx > viewW() - m || sy < 110 || sy > viewH() - (narrow() ? 30 : 90)) centerOn(x, y);
}
panZoom($('#board'), { skip: '.place, .obj, .dot', view: () => state.view, min: 0.12, max: 1.8, apply: () => applyView(false), buttons: ['#zoomIn', '#zoomOut'] });
$('#fitBtn').onclick = () => fit();

// ---------------- 物的自传（导出） ----------------
$('#exportBtn').onclick = () => {
  let md = `# ${t('autobiography')}\n\n> ${L(state.cur.scene)}\n\n`;
  for (const r of visRoots()) {
    walk(r, n => {
      if (!n.open) return;
      const c = cardOf(n);
      md += `${'#'.repeat(Math.min(6, n.depth + 2))} ${titleOf(n)}\n\n${L(c.voice)}\n\n`;
      if (c.sources) md += c.sources.map(s => `- [${s.title}](${s.url})`).join('\n') + '\n\n';
    });
    const c = countTree(r);
    md += `*${t('mdEnd', !c.left, c.places, c.walls, c.merges, c.depth)}*\n\n`;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
  a.download = `lookout-${state.cur.photo.replace(/\.\w+$/, '')}.md`;
  a.click();
};

I18N.onChange(() => {
  if ($('#mapView').hidden) return;
  $('#sceneLine').textContent = L(state.cur.scene);
  renderPhoto(); renderAll(); renderDrawer();
});
