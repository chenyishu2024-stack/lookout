// 界面文字：默认英语，可切换中文（选择记在浏览器里）
(function () {
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const T = {
    en: {
      switchTo: '中文', pickOne: 'Pick a photo', back: '← Collection',
      fit: 'Overview', export: 'Autobiography', collection: 'Collection',
      complete: 'Map fully revealed', open: n => `${pl(n, 'road')} still in the fog`,
      stats: (p, w, m, d) => `${pl(p, 'place')} · ${pl(w, 'wall')}${m ? ` · ${pl(m, 'merge')}` : ''} · ${pl(d, 'level')} deep`,
      autobiography: 'Autobiography of things',
      mdEnd: (done, p, w, m, d) => `${done ? 'Map fully revealed' : 'Map not finished'}: ${pl(p, 'place')}, ${pl(w, 'wall')}, ${pl(m, 'merge')}, ${pl(d, 'level')} deep.`,
      home: 'Newest', fitAll: 'Whole map', addPhoto: 'Add photo', newest: 'New',
      bandNear: 'Records and rules', bandFar: 'Organisations and places', bandOwn: 'Ownership', level: n => `Level ${n}`,
      employees: (n, y) => `${n.toLocaleString('en')} employees${y ? ` (${y})` : ''}`, noEmp: 'No employee figure found',
      inMap: name => `Open in the map of ${name}`,
    },
    zh: {
      switchTo: 'EN', pickOne: '选一张照片', back: '← 收集页',
      fit: '看全局', export: '物的自传', collection: '收集页',
      complete: '地图已完整展开', open: n => `${n} 条路还在雾里`,
      stats: (p, w, m, d) => `${p} 个地点 · ${w} 堵墙${m ? ` · ${m} 处汇合` : ''} · 最远 ${d} 层`,
      autobiography: '物的自传',
      mdEnd: (done, p, w, m, d) => `${done ? '地图已完整展开' : '地图还没走完'}：${p} 个地点，${w} 堵墙，${m} 处汇合，最远 ${d} 层。`,
      home: '回到刚加的', fitAll: '看整张', addPhoto: '添加照片', newest: '刚加的',
      bandNear: '记录和规则', bandFar: '机构和地方', bandOwn: '归属', level: n => `${n} 层`,
      employees: (n, y) => `雇员 ${n.toLocaleString('zh')} 人${y ? `（${y}）` : ''}`, noEmp: '没有查到雇员数',
      inMap: name => `在「${name}」的地图里看`,
    },
  };
  let lang = localStorage.getItem('lookout-lang') === 'zh' ? 'zh' : 'en';
  const listeners = [];
  function apply() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = T[lang][el.dataset.i18n]; });
    document.querySelectorAll('.lang-btn').forEach(el => { el.textContent = T[lang].switchTo; });
  }
  window.I18N = {
    get lang() { return lang; },
    t(key, ...args) { const v = T[lang][key]; return typeof v === 'function' ? v(...args) : v; },
    onChange(fn) { listeners.push(fn); },
    set(l) { lang = l; localStorage.setItem('lookout-lang', l); apply(); listeners.forEach(fn => fn()); },
  };
  document.querySelectorAll('.lang-btn').forEach(el => { el.onclick = () => I18N.set(lang === 'en' ? 'zh' : 'en'); });
  apply();
})();
