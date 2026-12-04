'use strict';
var G = globalThis.G = globalThis.G || {};
(function () {
  G.DIRS8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  G.DIRS4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  G.DIRNAMES = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];

  G.dirOf = function (dx, dy) {
    const sx = Math.sign(dx), sy = Math.sign(dy);
    for (let i = 0; i < 8; i++) if (G.DIRS8[i][0] === sx && G.DIRS8[i][1] === sy) return i;
    return -1;
  };
  G.snapDir = function (dx, dy) {
    if (!dx && !dy) return -1;
    const k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
    return (((k + 2) % 8) + 8) % 8;
  };
  G.rot = (d, k) => (((d + k) % 8) + 8) % 8;
  G.cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

  // deterministic RNG; state lives in obj.rng (uint32) so it is cloned with game state
  G.rnd = function (o) {
    let t = (o.rng = (o.rng + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  G.ri = (o, a, b) => a + Math.floor(G.rnd(o) * (b - a + 1));
  G.pick = (o, arr) => arr[Math.floor(G.rnd(o) * arr.length)];
  G.chance = (o, p) => G.rnd(o) < p;
  G.shuffle = function (o, arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(G.rnd(o) * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };
  G.wpick = function (o, entries) {
    let tot = 0;
    for (const e of entries) tot += Math.max(0, e[1]);
    let r = G.rnd(o) * tot;
    for (const e of entries) { r -= Math.max(0, e[1]); if (r < 0) return e[0]; }
    return entries[entries.length - 1][0];
  };
  G.hash = function () {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < arguments.length; i++) {
      h ^= (arguments[i] | 0);
      h = Math.imul(h, 16777619) >>> 0;
      h ^= h >>> 13;
      h = Math.imul(h, 2246822507) >>> 0;
    }
    return h >>> 0;
  };
  G.strHash = function (s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  };
  G.clone = (typeof structuredClone === 'function') ? (o) => structuredClone(o) : (o) => JSON.parse(JSON.stringify(o));

  // side-effect channel (render fx / discoveries). During preview simulation, only collects hit tiles.
  G.PREVIEW = null;
  G.FX = [];
  const PREVIEW_TYPES = { hit: 1, path: 1, zone: 1 };
  G.stageN = 0;
  G.emit = function (type, data) {
    if (G.PREVIEW) { if (PREVIEW_TYPES[type]) G.PREVIEW.push({ type, x: data.x, y: data.y }); return; }
    const ev = data || {};
    ev.type = type;
    G.FX.push(ev);
  };
  G.log = function (st, m, c) {
    if (G.PREVIEW) return;
    const lastL = st.log[st.log.length - 1];
    if (lastL && lastL.m0 === m) { lastL.n = (lastL.n || 1) + 1; lastL.m = m + ' ×' + lastL.n; return; }
    st.log.push({ m, m0: m, c: c || '' });
    if (st.log.length > 80) st.log.splice(0, st.log.length - 80);
  };
  G.combo = function (st, id, x, y) {
    if (G.PREVIEW) return;
    st.stats.combos[id] = (st.stats.combos[id] || 0) + 1;
    if (!st.overloadUsed && G.asc && G.asc(st, 'r_overload')) { st.overloadUsed = true; G.reduceCds(st, 1); }
    G.emit('discover', { kind: 'combos', id });
    G.emit('combo', { id, x, y });
  };
  G.discover = function (kind, id) {
    if (G.PREVIEW) return;
    G.emit('discover', { kind, id });
  };
  G.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
})();
