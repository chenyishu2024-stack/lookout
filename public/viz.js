// 地图上地点卡片里的数据小图：timeline / stats / composition。数字只来自记录。返回 SVG 或 HTML 字符串。
(function () {
  const compactEn = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  // 大数字的写法跟着界面语言：英文 1.2M，中文 120万
  const fmt = n => {
    if (I18N.lang !== 'zh') return n >= 1e4 ? compactEn.format(n) : n.toLocaleString('en');
    if (n >= 1e8) return +(n / 1e8).toFixed(1) + '亿';
    if (n >= 1e4) return +(n / 1e4).toFixed(1) + '万';
    return n.toLocaleString('zh-CN');
  };
  const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

  function timeline(items, w) {
    items = items.slice(0, 5);
    const years = items.map(it => parseInt(String(it.year).match(/\d{3,4}/)?.[0], 10));
    const lo = Math.min(...years), hi = Math.max(...years), even = !(hi > lo); // 年份分不开时等距排
    const pad = 14, h = 64, mid = h / 2;
    const marks = items.map((it, i) => {
      const x = pad + (even ? i / Math.max(1, items.length - 1) : (years[i] - lo) / (hi - lo)) * (w - 2 * pad);
      return `<circle cx="${x}" cy="${mid}" r="3.5" class="pt"/><text x="${x}" y="${i % 2 ? mid + 17 : mid - 9}" class="yr" text-anchor="middle">${esc(it.year)}</text>`;
    });
    return `<svg class="viz" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><line x1="${pad - 6}" x2="${w - pad + 6}" y1="${mid}" y2="${mid}" class="axis"/>${marks.join('')}</svg>`;
  }

  function stats(items) {
    return `<div class="viz stats">${items.slice(0, 2).map(it =>
      `<div class="stat"><b>${fmt(it.value)}<small>${esc(L(it.unit) || '')}</small></b><span>${esc(trunc(L(it.label), 8))}</span></div>`).join('')}</div>`;
  }

  const PALETTE = ['#ef4b5a', '#111', '#666', '#999', '#333'];
  function composition(items, w) {
    const total = items.reduce((s, it) => s + it.value, 0), h = 14;
    let x = 0;
    const bars = items.map((it, i) => {
      const bw = it.value / total * w;
      x += bw;
      return `<rect x="${x - bw}" y="0" width="${bw - 1}" height="${h}" fill="${PALETTE[i % PALETTE.length]}"/>`;
    });
    return `<svg class="viz" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${bars.join('')}</svg>`;
  }

  window.viz = (d, w) => (d ? { timeline, stats, composition }[d.type](d.items, w) : '');
})();
