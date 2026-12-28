// 纯静态在线版（没有 node 服务器）：只在 build-static.mjs 打出来的页面里加载，排在 i18n.js 前面。
// 就地回答页面的两个接口：GET /api/demo（demo/data.json 里的示例数组）和 GET/POST /api/state（收集存在这个浏览器的 localStorage）。
(function () {
  // 有的浏览器或内嵌框架不让用 localStorage：退回到只在这次打开里有效的内存存储
  let store;
  try { localStorage.setItem('lookout-probe', '1'); localStorage.removeItem('lookout-probe'); store = localStorage; }
  catch {
    const m = new Map();
    store = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
    try { Object.defineProperty(window, 'localStorage', { value: store, configurable: true }); } catch {}
  }
  const STATE = 'lookout-v6-collection';
  try { store.removeItem('lookout-collection'); store.removeItem('lookout-collection-version'); } catch {} // v5 在线版留下的旧收集
  const realFetch = window.fetch.bind(window);
  const data = realFetch('demo/data.json').then(r => { if (!r.ok) throw new Error('demo/data.json ' + r.status); return r.json(); }).then(d => {
    // 示例数据换了版本，旧收集对不上了：清掉重新开始
    try { if (store.getItem(STATE + '-version') !== d.version) { store.removeItem(STATE); store.setItem(STATE + '-version', d.version); } } catch {}
    return d;
  });
  const json = body => new Response(typeof body === 'string' ? body : JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
  const routes = {
    'GET /api/demo': async () => (await data).sets,
    'GET /api/state': async () => { await data; try { return store.getItem(STATE) || '{}'; } catch { return '{}'; } },
    'POST /api/state': async (body) => { await data; try { store.setItem(STATE, body || '{}'); } catch {} return {}; },
  };
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const route = /^\/?api\//.test(url) ? routes[`${(init.method || 'GET').toUpperCase()} /${url.replace(/^\//, '').split(/[?#]/)[0]}`] : null;
    if (!route) return realFetch(input, init);
    return json(await route(init.body));
  };
  // 在 claude.ai 的框里不能下载文件：“物的自传”按钮先藏起来
  if (window.top !== window) document.documentElement.classList.add('framed');
})();
