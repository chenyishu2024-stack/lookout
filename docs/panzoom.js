// 地图和收集页共用的平移缩放：拖动、两指捏合、滚轮、触控板、＋－按钮
// o.skip 点在这些元素上时不拖；o.tap(e) 点一下、没有拖；o.view() 当前视图 {x,y,k}；o.min / o.max 缩放范围；o.apply() 视图变了以后重画；o.buttons [放大, 缩小]
window.narrow = () => innerWidth <= 760; // 窄屏（手机）上抽屉从底部升起

window.panZoom = function (el, o) {
  const pan = (dx, dy) => { const v = o.view(); v.x += dx; v.y += dy; o.apply(); };
  const zoom = (f, cx, cy) => {
    const v = o.view(), k = Math.min(o.max, Math.max(o.min, v.k * f));
    v.x = cx - (cx - v.x) * k / v.k; v.y = cy - (cy - v.y) * k / v.k; v.k = k;
    o.apply();
  };

  const pts = new Map(); // 按着的手指或鼠标
  let moved = 0;
  const mid = () => { const [a, b = a] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  el.addEventListener('pointerdown', e => {
    if (!pts.size && o.skip && e.target.closest(o.skip)) return;
    moved = pts.size ? Infinity : 0;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { el.setPointerCapture(e.pointerId); } catch {}
    el.classList.add('dragging');
  });
  el.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const a = mid();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const b = mid();
    moved += Math.hypot(b.x - a.x, b.y - a.y);
    pan(b.x - a.x, b.y - a.y);
    if (pts.size > 1) zoom(b.d / a.d, b.x, b.y);
  });
  const up = e => { pts.delete(e.pointerId); if (!pts.size) el.classList.remove('dragging'); };
  el.addEventListener('pointerup', e => { const tapped = pts.has(e.pointerId) && moved < 6; up(e); if (tapped) o.tap?.(e); });
  el.addEventListener('pointercancel', up);

  el.addEventListener('wheel', e => {
    e.preventDefault();
    const mouseWheel = e.deltaMode === 0 && !e.deltaX && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY);
    if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
    else if (mouseWheel) zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
    else pan(-e.deltaX, -e.deltaY);
  }, { passive: false });
  o.buttons.forEach((b, i) => { document.querySelector(b).onclick = () => zoom(i ? 1 / 1.2 : 1.2, innerWidth / 2, innerHeight / 2); });
};
