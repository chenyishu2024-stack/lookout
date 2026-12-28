// 收集页：看过的所有物放在一起。
// 几件物走到同一条记录（demo/*.json 里 record 相同）就合成一个点，标红。
// 排法：
// - 物在正中间的白底一排，关系近的挨着：共享同一条记录的物之间的距离加起来最短。
// - 下方是“归属”（型号、品牌、公司、母公司、股东、作者……），离物隔几层就在第几层。
// - 上方近的一条是“记录和规则”，远的一条是“机构和地方”，按离物的步数排。越远底色越深。
// 每个点一样大，只写名字。鼠标停在公司上，才出现一个半透明的圆和一块名牌：圆的面积和雇员数成正比（500 人 = 半径 22）。
// 还没走的路也占一个位置：虚线尽头一个空心点，点了就在这里接着走。

const EMP_UNIT = 500, EMP_R = 22, OBJ_R = 22, DOT = 5, FS = 11;
const DX = 112, COL_GAP = 28, MIN_COL = 150, MID = 60, ROWH = 37, OWNH = 52, LEVELH = 92;
const empR = n => EMP_R * Math.sqrt(n / EMP_UNIT);
const BAND = { own: 'own', record: 'near', rule: 'near', inst: 'far', place: 'far' };
const SHADE = { near: ['#f3f3f3', '#f1f1f1', '#efefef', '#ededed'], far: ['#ebebeb', '#e9e9e9', '#e7e7e7', '#e5e5e5', '#e3e3e3', '#e1e1e1'], own: ['#f2f2f2', '#ececec', '#e6e6e6', '#e0e0e0', '#dadada'] };
const C = { view: { x: 0, y: 0, k: 1 }, M: null, box: null, order: [], sel: null, hover: null, next: null, centeredOn: null };
const newest = () => state.roots[state.roots.length - 1];

function showCollection() {
  if (!state.roots.length) return showStart();
  $('#start').hidden = $('#mapView').hidden = true;
  $('#collectView').hidden = false;
  C.order = []; // 每次进来重新排一遍；在这一页上接着走时，物不挪
  renderCollection();
}
$('#addBtn').onclick = showStart;
$('#backBtn').onclick = $('#collectBtn').onclick = showCollection;

// ---------------- 把所有地图并成一张 ----------------
// spots 里的每个点：members 各张地图上的同一条记录，objs 哪几件物走到了它，band / row 在哪条带的第几排
function buildModel() {
  const setIx = o => state.photos.indexOf(o.set.photo);
  const list = state.roots.map(r => objs.get(r)).sort((a, b) => setIx(a) - setIx(b));
  const spots = new Map(), keyOf = new Map();
  for (const o of list) for (const n of mapNodes(o.id)) {
    if (!n.parentId) { keyOf.set(n.id, o.id); continue; }
    const card = cardOf(n), id = card.record || n.id, key = n.open ? id : `fog ${keyOf.get(n.parentId)} ${id}`;
    keyOf.set(n.id, key);
    if (!spots.has(key)) spots.set(key, { key, id, card, fog: !n.open, name: L(card.name), members: [], objs: new Set(), steps: Infinity, level: Infinity });
    const c = spots.get(key);
    c.members.push(n);
    c.objs.add(o.id);
    if (n.open) c.emp ||= card.employees;
  }
  const edges = new Map(); // 上一站 → 往前的点
  for (const o of list) for (const n of mapNodes(o.id)) {
    const a = keyOf.get(n.id);
    if (!edges.has(a)) edges.set(a, new Set());
    for (const id of [...n.children, ...n.links]) { const b = keyOf.get(id); if (b !== a) edges.get(a).add(b); }
  }
  // 步数 steps：从物出发最少走几步；层级 level：最少经过几个归属的点
  for (const o of list) for (const field of ['steps', 'level']) {
    const cost = b => (field === 'steps' || spots.get(b).card.type === 'own' ? 1 : 0);
    const best = new Map([[o.id, 0]]), queue = [o.id];
    while (queue.length) {
      const a = queue.shift();
      for (const b of edges.get(a)) {
        const d = best.get(a) + cost(b);
        if (d < (best.get(b) ?? Infinity)) { best.set(b, d); queue.push(b); }
      }
    }
    for (const c of spots.values()) c[field] = Math.min(c[field], best.get(c.key) ?? Infinity);
  }
  for (const c of spots.values()) { c.band = BAND[c.card.type]; c.row = c.band === 'own' ? Math.max(1, c.level) : c.steps; }
  return { objs: list, spots: [...spots.values()], byKey: spots, edges, keyOf };
}

// ---------------- 布局 ----------------
const median = xs => { const a = [...xs].sort((p, q) => p - q), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };

// 每件物占多宽：只属于它的点，一层里超过两个就往纵向错开成两排，列窄了，物和物才靠得近
function columnWidth(M, o) {
  const rows = {};
  for (const c of M.spots) if (c.objs.size === 1 && c.objs.has(o.id)) rows[c.band + c.row] = (rows[c.band + c.row] || 0) + 1;
  return Math.max(MIN_COL, ...Object.values(rows).map(n => (n < 3 ? n : (n + 1) / 2) * DX)) + COL_GAP;
}

// 物的左右顺序。先反复把一件物挪到更好的位置，直到挪哪件都不会更短；再打乱几件重来几次，留下最短的
function orderObjects(M) {
  for (const o of M.objs) o.width = columnWidth(M, o);
  if (C.order.length !== M.objs.length) {
    const links = M.spots.filter(c => c.objs.size > 1).map(c => [...c.objs]), at = new Map();
    const cost = list => {
      let x = 0, sum = 0;
      for (const id of list) { const w = objs.get(id).width; at.set(id, x + w / 2); x += w; }
      for (const l of links) { const xs = l.map(id => at.get(id)), m = median(xs); for (const v of xs) sum += Math.abs(v - m); }
      return sum;
    };
    const move = (list, i, j) => { const next = [...list]; next.splice(j, 0, next.splice(i, 1)[0]); return next; };
    const improve = list => {
      let best = cost(list), again = true;
      while (again) {
        again = false;
        for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
          const next = move(list, i, j), c = cost(next);
          if (c < best - 1) { best = c; list = next; again = true; }
        }
      }
      return [best, list];
    };
    let [best, order] = improve(M.objs.map(o => o.id));
    let seed = 7;
    const rnd = n => (seed = seed * 16807 % 2147483647) % n; // 固定的随机数：同样的收集每次排出来都一样
    for (let round = 0; round < 14; round++) {
      let mix = order;
      for (let i = 0; i < 6; i++) mix = move(mix, rnd(mix.length), rnd(mix.length));
      const [c, list] = improve(mix);
      if (c < best * 0.98) { best = c; order = list; }
    }
    C.order = order;
  }
  M.objs.sort((a, b) => C.order.indexOf(a.id) - C.order.indexOf(b.id));
}

function layoutCollection(M) {
  orderObjects(M);
  let x = 0;
  for (const o of M.objs) { o.pos = { x: x + o.width / 2, y: 0 }; x += o.width; }
  const total = x, xOf = k => (M.byKey.get(k) || objs.get(k).pos).x;
  const from = new Map();
  for (const [a, bs] of M.edges) for (const b of bs) from.set(b, [...(from.get(b) || []), a]);
  const upX = c => (from.get(c.key) || []).filter(k => objs.has(k) || M.byKey.get(k).x !== undefined).map(xOf);
  const bands = [];
  for (const [band, dir, h, pad, min] of [['own', 1, OWNH, 40, LEVELH], ['near', -1, ROWH, 4, 0], ['far', -1, ROWH, 4, 0]]) {
    let edge = band === 'far' && bands.at(-1)?.band === 'near' ? bands.at(-1).y1 : dir * MID;
    const rows = [];
    for (const r of [...new Set(M.spots.filter(c => c.band === band).map(c => c.row))].sort((a, b) => a - b)) {
      const row = M.spots.filter(c => c.band === band && c.row === r), lines = [];
      const free = (i, x) => !(lines[i] || []).some(v => Math.abs(v - x) < DX - 0.01);
      const put = (c, i, x) => { (lines[i] ||= []).push(x); c.x = x; c.line = i; };
      // 只属于一件物的点：在这件物的上下方左右对称排开，超过两个就叠成两排
      for (const o of M.objs) {
        const list = row.filter(c => c.objs.size === 1 && c.objs.has(o.id)).map(c => [c, upX(c).length ? median(upX(c)) : o.pos.x]).sort((a, b) => a[1] - b[1] || (a[0].id < b[0].id ? -1 : 1)).map(p => p[0]);
        const n = list.length, two = n > 2;
        list.forEach((c, i) => put(c, two ? i % 2 : 0, o.pos.x + (i - (n - 1) / 2) * (two ? DX / 2 : DX)));
      }
      // 几件物共享的点：放在走到它的几条路的中间，被占了就找最近的空位，也可以换一排
      for (const c of row.filter(c => c.objs.size > 1).sort((a, b) => b.objs.size - a.objs.size)) {
        const ups = upX(c), want = median(ups.length ? ups : [...c.objs].map(o => objs.get(o).pos.x));
        let best = null;
        for (let i = 0; i <= Math.min(lines.length, 3); i++) for (const x of [want, ...(lines[i] || []).flatMap(v => [v - DX, v + DX])]) {
          if (x < 0 || x > total || !free(i, x)) continue;
          const cost = Math.abs(x - want) + i * 60 + (i >= lines.length ? 260 : 0);
          if (!best || cost < best.cost) best = { i, x, cost };
        }
        put(c, best.i, best.x);
      }
      const H = Math.max(min, lines.length * h + pad), top = Math.min(edge, edge + dir * H);
      // 离物近的一排是第一排
      for (const c of row) c.y = edge + dir * (H - (lines.length - 1) * h) / 2 + dir * c.line * h - 5;
      rows.push({ r, y: top + H / 2 - 5, y0: top, h: H });
      edge += dir * H;
    }
    if (rows.length) bands.push({ band, y1: edge, rows });
  }
  const xs = [...M.objs.map(o => o.pos.x), ...M.spots.map(c => c.x)];
  const far = Math.max(MID, ...bands.map(b => Math.abs(b.y1)));
  C.box = { x0: Math.min(...xs) - 90, x1: Math.max(...xs) + 80, y0: -far, y1: far };
  return bands;
}

// ---------------- 画 ----------------
const textW = s => [...s].reduce((w, ch) => w + (/[\u2E80-\uFFFF]/.test(ch) ? 1 : 0.56), 0); // 以字号为 1 的宽度
function shorten(s, max) {
  let out = '';
  for (const ch of s) { if (textW(out + ch) > max) return out + '…'; out += ch; }
  return out;
}
function spotHTML(c) {
  const mark = c.fog ? '<circle class="orb"' : `<circle class="dot${c.card.wall ? ' wallend' : ''}"`;
  c.label = shorten(c.name, 9.5);
  return `<g class="cspot${c.fog ? ' fog' : c.objs.size > 1 ? ' shared' : ''}" data-key="${esc(c.key)}" transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})" tabindex="0" role="button" aria-label="${esc(c.name)}">
    <g class="mk">${mark} r="${DOT}"></circle>${c.card.wall && !c.fog ? '<rect class="bar" x="-3" y="-.9" width="6" height="1.8"></rect>' : ''}</g><text class="name" y="19">${esc(c.label)}</text></g>`;
}

// 一条路的形状。直着走会压过不相干的点时，就往旁边弯一点，免得看成连在一起
const bezier = (p, q, u, v, t) => { const w = 1 - t; return w * w * w * p + 3 * w * w * t * q + 3 * w * t * t * u + t * t * t * v; };
function linePath(A, D, lines) {
  const flat = Math.abs(A.y - D.y) < 1, down = D.y > A.y;
  const my = A.y * D.y < 0 ? 0 : flat ? A.y - Math.min(A.y > 0 ? 34 : 16, 8 + Math.abs(A.x - D.x) * 0.1) : (A.y + D.y) / 2;
  const pressed = bow => {
    let n = 0;
    for (const [y, xs] of lines) {
      if (y <= Math.min(A.y, D.y) + 1 || y >= Math.max(A.y, D.y) - 1) continue;
      let lo = 0, hi = 1; // 路走到这一排高度时的横向位置
      for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (bezier(A.y, my, my, D.y, m) < y === down) lo = m; else hi = m; }
      const x = bezier(A.x, A.x + bow, D.x + bow, D.x, lo), gap = y ? 11 : OBJ_R + 6;
      n += xs.filter(v => Math.abs(v - x) < gap).length;
    }
    return n;
  };
  let bow = 0, least = Infinity;
  if (!flat) for (const b of [0, 26, -26, 46, -46, 70, -70, 100, -100]) {
    const n = pressed(b);
    if (n < least) { least = n; bow = b; }
    if (!n) break;
  }
  return `M${A.x.toFixed(1)},${A.y.toFixed(1)} C${(A.x + bow).toFixed(1)},${my.toFixed(1)} ${(D.x + bow).toFixed(1)},${my.toFixed(1)} ${D.x.toFixed(1)},${D.y.toFixed(1)}`;
}
function renderCollection() {
  const M = C.M = buildModel();
  const bands = layoutCollection(M), B = C.box;
  if (!M.byKey.has(C.sel)) C.sel = null;
  C.hover = C.next = null;
  const names = { near: t('bandNear'), far: t('bandFar'), own: t('bandOwn') };
  const across = (y, h, fill) => `<rect x="${B.x0}" y="${y}" width="${B.x1 - B.x0}" height="${h}" fill="${fill}"></rect>`;
  let s = across(-MID, 2 * MID, '#fff'), pins = '';
  for (const { band, rows } of bands) rows.forEach((r, i) => {
    const own = band === 'own', fill = SHADE[band][Math.min(i, SHADE[band].length - 1)];
    s += across(r.y0, r.h + 0.5, fill);
    if (!i || own) pins += `<g class="pin${i ? ' more' : ''}" data-y="${r.y}"><rect x="-12" y="-14" width="${own ? 62 : 76}" height="20" fill="${fill}"></rect><text>${i ? '' : `<tspan class="bandname">${esc(names[band])}</tspan> `}${own ? esc(t('level', r.r)) : ''}</text></g>`;
  });
  // 雇员数的圆：平时看不见，停在公司上才出现
  for (const c of M.spots) if (c.emp) s += `<circle class="disc${c.objs.size > 1 ? ' shared' : ''}" data-disc="${esc(c.key)}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${empR(c.emp.value).toFixed(1)}"></circle>`;
  // 路：上下两侧之间的画虚线，特别长的画淡一点
  const at = k => M.byKey.get(k) || objs.get(k).pos, lines = new Map();
  for (const p of [...M.spots, ...M.objs.map(o => o.pos)]) (lines.get(p.y) || lines.set(p.y, []).get(p.y)).push(p.x);
  for (const [a, bs] of M.edges) for (const b of bs) {
    const A = at(a), D = at(b), cls = ['croad', D.y > 0 && 'own', A.y * D.y < 0 && 'cross', D.fog && 'fogged', Math.abs(A.x - D.x) > 1300 && 'long'].filter(Boolean).join(' ');
    s += `<path class="${cls}" data-a="${esc(a)}" data-b="${esc(b)}" d="${linePath(A, D, lines)}"></path>`;
  }
  s += M.spots.map(spotHTML).join('');
  for (const o of M.objs) {
    const isNew = o.id === newest();
    s += `<g class="cobj" data-key="${o.id}" transform="translate(${o.pos.x} 0)" tabindex="0" role="button" aria-label="${esc(L(o.name))}"><g class="mk">
      <circle class="medal" r="${OBJ_R}"></circle><g clip-path="url(#round)">${thumb(o, `x="${-OBJ_R}" y="${-OBJ_R}" width="${2 * OBJ_R}" height="${2 * OBJ_R}"`)}</g><circle class="ring" r="${OBJ_R}"></circle>
      ${isNew ? `<circle class="newring" r="${OBJ_R + 6}"></circle><text class="newtag" y="${-OBJ_R - 12}">${esc(t('newest'))}</text>` : ''}</g>
      <text class="name" y="${OBJ_R + 15}">${esc(shorten(L(o.name), 13))}</text></g>`;
  }
  $('#cworld').innerHTML = s + pins;
  // 打开时（以及刚加了新物以后）：刚加进来的物在视野中间
  if (C.centeredOn !== newest()) { C.centeredOn = newest(); chome(); }
  renderCDrawer();
  capply();
  focusSpot();
  showDisc();
}

// ---------------- 点开一个点：从物走到它的路变深 ----------------
function trailOf(key) {
  const M = C.M, roads = new Set();
  const add = ids => ids.reduce((a, id) => { const b = M.keyOf.get(id); if (a) roads.add(a + '>' + b); return b; }, null);
  for (const m of M.byKey.get(key).members) {
    add(ancestors(m.id).map(a => a.id));
    for (const n of mapNodes(m.id)) if (n.links.includes(m.id)) add([...ancestors(n.id).map(a => a.id), m.id]);
  }
  return roads;
}
function focusSpot() {
  const roads = C.sel ? trailOf(C.sel) : new Set();
  document.querySelectorAll('#cworld .cspot').forEach(el => el.classList.toggle('sel', el.dataset.key === C.sel));
  document.querySelectorAll('.croad').forEach(el => el.classList.toggle('on', roads.has(el.dataset.a + '>' + el.dataset.b)));
}
// ---------------- 停在公司上：半透明的圆和名牌 ----------------
// 鼠标或手指下面的点：在点上或在它的名字上；缩得很小时取 7 像素以内最近的
function spotAt(e) {
  const v = C.view, x = (e.clientX - v.x) / v.k, y = (e.clientY - v.y) / v.k;
  for (const o of C.M.objs) if (Math.hypot(o.pos.x - x, y) < OBJ_R * objScale() || (v.k > 0.4 && Math.abs(o.pos.x - x) < 50 && y > 0 && y < OBJ_R + 20)) return o.id;
  let near = 7 / v.k, key = null;
  for (const c of C.M.spots) {
    if (v.k > 0.4 && Math.abs(c.x - x) < textW(c.label) * FS / 2 + 3 && y > c.y - 9 && y < c.y + 23) return c.key;
    const d = Math.hypot(c.x - x, c.y - y); if (d < near) { near = d; key = c.key; }
  }
  return key;
}
let wait = null;
function hover(key) {
  if (key === C.next) return;
  C.next = key;
  clearTimeout(wait);
  // 停稳一下才出现，快速划过时画面不动
  wait = setTimeout(() => { C.hover = key; showDisc(); }, key ? 110 : 60);
}
function showDisc() {
  const key = C.hover, c = C.M.byKey.get(key), emp = c?.emp;
  document.querySelectorAll('.disc').forEach(el => el.classList.toggle('show', el.dataset.disc === key));
  $('#legend').classList.toggle('show', !!emp);
  const tag = key && (emp || C.view.k < 0.55 || (c && c.label !== c.name));
  $('#ctip').classList.toggle('show', !!tag);
  if (!tag) return;
  $('#ctip').innerHTML = `<b>${esc(c ? c.name : L(objs.get(key).name))}</b>${emp ? `<span>${esc(t('employees', emp.value, emp.year))}</span>` : ''}`;
  placeTip();
}
function placeTip() {
  const p = C.M.byKey.get(C.hover) || objs.get(C.hover)?.pos;
  if (!p) return;
  const v = C.view, tip = $('#ctip'), w = tip.offsetWidth, down = objs.has(C.hover) ? OBJ_R * objScale() * v.k + 4 : Math.max(6, 8 * v.k);
  tip.style.left = Math.max(8, Math.min(v.x + p.x * v.k - w / 2, innerWidth - w - 8)) + 'px';
  tip.style.top = v.y + p.y * v.k + down + 'px';
}
$('#csvg').addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  const key = e.buttons ? null : spotAt(e);
  $('#csvg').style.cursor = key ? 'pointer' : '';
  hover(key);
});
$('#csvg').addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hover(null); });

function pick(key) {
  const c = C.M.byKey.get(key);
  if (!key) return;
  if (!c) return openFromCollection(key);
  if (!c.fog) { C.sel = key; renderCDrawer(); focusSpot(); showDisc(); showSpot(); return; }
  // 在收集页上接着走：和在单物地图里点开一条路一样
  const { x, y } = c, last = c.members.map(n => reveal(n.id)).pop();
  C.sel = buildModel().keyOf.get(last);
  renderCollection();
  const d = C.M.byKey.get(C.sel); // 新长出来的点会挤动别的点：移动视野，让刚点的点留在原处
  if (Math.abs(d.x - x) < 400) { C.view.x -= (d.x - x) * C.view.k; C.view.y -= (d.y - y) * C.view.k; capply(); }
  showSpot();
}
// 选中的点被抽屉挡住或在屏幕外时，把它挪进视野，不改缩放
function showSpot() {
  const c = C.M.byKey.get(C.sel), v = C.view, x = v.x + c.x * v.k, y = v.y + c.y * v.k;
  const W = cviewW(), H = narrow() ? innerHeight * 0.42 : innerHeight;
  if (x > 40 && x < W - 40 && y > 90 && y < H - 40) return;
  v.x += W / 2 - x; v.y += (H + 60) / 2 - y;
  capply();
}
$('#cworld').onkeydown = e => { if (e.key === 'Enter') pick(e.target.dataset.key); };

function openFromCollection(rootId, id) {
  enterMap(objs.get(rootId).set);
  focusMap(rootId);
  if (id) { select(id); setTimeout(() => focusOn(id), 650); }
}

// ---------------- 抽屉：同一个地点，每件物各自的自述 ----------------
function renderCDrawer() {
  const c = C.M.byKey.get(C.sel);
  $('#cdrawer').hidden = !c;
  if (!c) return;
  let body = `<h2>${esc(c.name)}</h2>`;
  if (c.emp) body += `<p class="emp"><b>${esc(t('employees', c.emp.value, c.emp.year))}</b> · <a href="${esc(c.emp.source.url)}" target="_blank" rel="noopener">${esc(c.emp.source.title)}</a></p>`;
  else if (c.card.org && c.card.type === 'own') body += `<p class="emp none">${esc(t('noEmp'))}</p>`;
  // 几件物说的是同一段话时只放一次，上面列出每件物
  const groups = new Map();
  for (const n of c.members) { const html = cardHTML(cardOf(n)); groups.set(html, [...(groups.get(html) || []), n]); }
  for (const [html, ns] of groups) {
    const who = ns.map(n => ({ n, o: objOf(n.id) }));
    body += `<section class="member">${who.map(({ o }) => `<header>${thumb(o, 'class="face"')}<b>${esc(L(o.name))}</b></header>`).join('')}${html}
      ${who.map(({ n, o }) => `<button class="ghost small" data-root="${o.id}" data-id="${n.id}">${esc(t('inMap', L(o.name)))}</button>`).join(' ')}</section>`;
  }
  $('#cdrawerBody').innerHTML = body;
  $('#cdrawerBody').scrollTop = 0;
}
$('#cdrawerBody').onclick = e => { const b = e.target.closest('button'); if (b) openFromCollection(b.dataset.root, b.dataset.id); };
$('#cdrawerClose').onclick = () => { C.sel = null; $('#cdrawer').hidden = true; focusSpot(); showDisc(); };

// ---------------- 平移缩放 ----------------
const dotScale = () => Math.max(1, 0.4 / C.view.k), objScale = () => Math.max(1, 0.45 / C.view.k);
const cviewW = () => innerWidth - ($('#cdrawer').hidden || narrow() ? 0 : 440);
function capply() {
  const v = C.view, w = $('#cworld');
  w.setAttribute('transform', `translate(${v.x} ${v.y}) scale(${v.k})`);
  // 缩小时，物和小圆点保持看得见的大小
  w.style.setProperty('--dot', dotScale());
  w.style.setProperty('--obj', objScale());
  w.style.setProperty('--names', Math.max(0, Math.min(1, (v.k - 0.3) / 0.25))); // 缩得太小、字看不清时，名字慢慢隐去
  // 带名和层名贴着视野左边，大小不变
  const left = Math.max(C.box.x0 - 78 / v.k, (12 - v.x) / v.k); // 左边有空时放在带的外面
  document.querySelectorAll('#cworld .pin').forEach(el => el.setAttribute('transform', `translate(${left} ${+el.dataset.y + 4 / v.k}) scale(${1 / v.k})`));
  w.classList.toggle('tight', LEVELH * v.k < 14); // 缩得很小时只留带名
  w.classList.toggle('out', v.x + C.box.x0 * v.k > 88);
  // 图例像地图的比例尺：缩小时换成人数更多的圆
  let n = EMP_UNIT;
  while (empR(n) * v.k < 9) n *= 10;
  const r = empR(n) * v.k;
  $('#legend').innerHTML = `<svg width="${2 * r + 2}" height="${2 * r + 2}"><circle cx="${r + 1}" cy="${r + 1}" r="${r}"></circle></svg><span>${esc(t('employees', n))}</span>`;
  placeTip();
}
function cfit(k, cx) {
  const B = C.box, W = cviewW(), H = innerHeight - 70;
  C.view = { k, x: W / 2 - cx * k, y: 70 + H / 2 - (B.y0 + B.y1) / 2 * k };
}
const fitK = (w, h) => Math.min(1.2, (innerHeight - 100) / h, (cviewW() - 40) / w);
// 上下尽量放得下，但字要看得清；刚加进来的物在中间
function chome() { cfit(Math.max(0.92, fitK(1, C.box.y1 - C.box.y0)), objs.get(newest()).pos.x); }
$('#chomeBtn').onclick = () => { chome(); capply(); };
$('#cfitBtn').onclick = () => { const k = fitK((C.box.x1 - C.box.x0) * cviewW() / (cviewW() - 80), C.box.y1 - C.box.y0); cfit(k, (C.box.x0 + C.box.x1) / 2 - 40 / k); capply(); };
// 手机上没有悬停：点一下，圆和名牌也出现
const tap = e => { const key = spotAt(e); if (e.pointerType === 'touch') { C.hover = C.next = key; showDisc(); } pick(key); };
panZoom($('#csvg'), { tap, view: () => C.view, min: 0.03, max: 3, apply: capply, buttons: ['#czoomIn', '#czoomOut'] });
I18N.onChange(() => { if (!$('#collectView').hidden) renderCollection(); else if (!$('#start').hidden) showStart(); });

load().then(showCollection);
