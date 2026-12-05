'use strict';
(function () {
  const T = G.T, D = G.DIRS8;
  const R = G.R = { ts: 40, cam: { x: 0, y: 0 }, anim: {}, hold: {}, lunge: {}, hitT: {}, faceX: {}, stepPh: {}, dying: [], decals: [], decalKey: '', lights: [], stop: 0, zoom: 1, pface: 1, parts: [], amb: [], texts: [], streaks: [], bolts: [], rings: [], arcs: [], queue: [], shake: 0, flash: {}, hurt: 0, popups: [] };
  let cv, ctx, W = 800, H = 600, dpr = 1, last = 0, time = 0;

  R.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    R.resize();
    window.addEventListener('resize', R.resize);
    if (window.ResizeObserver) new ResizeObserver(() => R.resize()).observe(cv.parentElement);
  };
  R.resize = function () {
    const r = cv.parentElement.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    W = Math.max(200, r.width); H = Math.max(200, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    R.ts = R.mobile ? Math.max(34, Math.min(64, Math.floor(Math.min(W / 9.5, H / 13)))) : Math.max(30, Math.min(54, Math.floor(Math.min(W / 21, H / 15))));
  };
  R.toTile = function (mx, my) {
    const ts = R.ts;
    return { x: Math.floor((mx - W / 2) / ts + R.cam.x + 0.5), y: Math.floor((my - H / 2) / ts + R.cam.y + 0.5) };
  };
  const sx = (x) => (x - R.cam.x) * R.ts + W / 2;
  const sy = (y) => (y - R.cam.y) * R.ts + H / 2;
  const nz = (x, y) => (G.hash(x * 73856093, y * 19349663) & 1023) / 1023;
  const rgb = (a, k, add) => `rgb(${Math.max(0, Math.min(255, (a[0] + (add || 0)) * k)) | 0},${Math.max(0, Math.min(255, (a[1] + (add || 0)) * k)) | 0},${Math.max(0, Math.min(255, (a[2] + (add || 0)) * k)) | 0})`;
  function hexA(hex, a) {
    const h = (hex || '#ffffff').replace('#', '');
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }
  R.hexA = hexA;
  R.snap = function (st) {
    const P = G.P(st);
    R.cam.x = P.x; R.cam.y = P.y; R.anim = {}; R.hold = {}; R.queue = []; R.amb = [];
    for (const e of st.ents) R.anim[e.id] = { x: e.x, y: e.y };
  };

  // ================================================================ fx intake (staged per enemy)
  function part(x, y, c, n, sp, life, size, up) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * sp;
      R.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), life: life * (0.6 + Math.random() * 0.6), max: life, c, s: size * (0.6 + Math.random() * 0.8) });
    }
    if (R.parts.length > 900) R.parts.splice(0, R.parts.length - 900);
  }
  function text(x, y, t, c, big) { R.texts.push({ x, y: y - 0.2, t, c, life: 1.15, max: 1.15, big: !!big, dx: (Math.random() - 0.5) * 0.3 }); }
  const ELC = { fire: '#ff8a3a', frost: '#a8e8ff', storm: '#f4e870', poison: '#a8e848', bleed: '#ff4a5a', void: '#b888ff', earth: '#c8a070' };
  function addDecal(x, y, kind, c, r) {
    R.decals.push({ x: x + (Math.random() - 0.5) * 0.3, y: y + (Math.random() - 0.5) * 0.3, kind, c, r: r || 1, s: Math.random() * 1000, a: Math.random() * 6.28 });
    if (R.decals.length > 260) R.decals.shift();
  }
  const BLOODC = { ghoul: '#4a6a20', slime: '#2a8a50', slimelet: '#2a8a50', toad: '#5a7a20', sporeling: '#7a4a9a', host: '#7a4a9a', mother: '#2a8a50', bloater: '#6a6a10',
    archer: '#c8c0a8', knight: '#c8c0a8', bonelet: '#c8c0a8', regent: '#c8c0a8', gargoyle: '#8a8a90', golem: '#2a1a14', colossus: '#2a1a14', imp: '#3a1a10',
    wraith: '#a0d8f0', revenant: '#80c0a8', stalker: '#3a2050', voidwalker: '#4a2070', totem: '#6a5a3a', magnet: '#5a6478' };
  function handle(ev) {
    if (G.A) G.A.onFx(ev, R._st);
    switch (ev.type) {
      case 'skill': { const P = G.P(R._st); R.flashL(P.x, P.y, ev.c || '#c0b0ff', 2.5, 0.35); R.lunge[P.id] = { dx: 0, dy: 0, t: 0.3, max: 0.3 }; part(P.x, P.y - 0.2, ev.c || '#c0b0ff', 10, 1.2, 0.5, 0.06, 0.6); break; }
      case 'step': if (ev.dir != null && ev.dir >= 0 && D[ev.dir][0]) R.pface = D[ev.dir][0]; if (ev.tile === G.T.WATER) part(ev.x, ev.y + 0.3, '#a0d0ff', 5, 0.8, 0.4, 0.05, 0.6); else part(ev.x, ev.y + 0.35, '#8a7a6a', 3, 0.5, 0.35, 0.04, 0.2); break;
      case 'eattack': { const d = ev.dir != null && ev.dir >= 0 ? D[ev.dir] : [0, 0]; R.lunge[ev.id] = { dx: d[0], dy: d[1], t: 0.24, max: 0.24 }; if (d[0]) R.faceX[ev.id] = d[0]; break; }
      case 'dmg':
        R.hitT[ev.id] = 0.25;
        if (ev.n >= 4) { R.stop = Math.max(R.stop, 0.09); }
        if (!ev.pl && Math.random() < 0.6) addDecal(ev.x, ev.y, 'drop', '#6a1010', 0.5);
        text(ev.x, ev.y, '-' + ev.n, ev.pl ? '#ff4040' : '#ffd0a0', ev.n >= 3 || ev.pl);
        part(ev.x, ev.y, ev.pl ? '#ff3030' : '#ff9060', 6 + ev.n * 2, 2.2, 0.35, 0.07);
        R.flash[ev.id] = 0.18;
        if (ev.pl) { R.hurt = 0.5; R.shake = Math.max(R.shake, 4 + ev.n); if (R.mobile && navigator.vibrate) navigator.vibrate(Math.min(80, 25 + ev.n * 10)); }
        break;
      case 'heal': text(ev.x, ev.y, '+' + ev.n, '#70ff90'); part(ev.x, ev.y, '#70ff90', 8, 1, 0.6, 0.06, 1); break;
      case 'text': text(ev.x, ev.y, ev.t, ev.c); break;
      case 'gold': text(ev.x + 0.2, ev.y + 0.3, '+' + ev.n + '金', '#f2d256'); break;
      case 'die':
        part(ev.x, ev.y, ev.color || '#aaa', ev.big ? 70 : 20, ev.big ? 4 : 2.6, 0.75, 0.09);
        if (ev.ekind === 'enemy' || ev.ekind === 'ally') {
          R.dying.push({ x: ev.x, y: ev.y, etype: ev.etype, ekind: ev.ekind, fx: R.faceX[ev.id] || 1, life: 0.8, max: 0.8 });
          addDecal(ev.x, ev.y, BLOODC[ev.etype] === '#c8c0a8' || BLOODC[ev.etype] === '#8a8a90' ? 'bones' : 'splat', BLOODC[ev.etype] || '#6a1010', ev.big ? 2 : 1);
        }
        if (ev.big) { R.stop = 0.5; R.zoom = 1.1; }
        break;
      case 'boom': {
        const n = ev.small ? 10 : ev.r === 0 ? 12 : 26 * (ev.r || 1);
        const c = ev.c || (ev.meteor ? '#ff7a2a' : '#ffa040');
        if (ev.ring) R.rings.push({ x: ev.x, y: ev.y, r: ev.r, c, life: 0.45, max: 0.45, implode: ev.implode });
        else {
          part(ev.x, ev.y, c, n, 3 + (ev.r || 0) * 2, 0.55, 0.12);
          part(ev.x, ev.y, '#ffe8b0', n / 2, 2, 0.3, 0.08);
          R.rings.push({ x: ev.x, y: ev.y, r: (ev.r || 0) + 0.5, c, life: 0.3, max: 0.3, fill: true });
          R.flashL(ev.x, ev.y, c, 2 + (ev.r || 0) * 1.5, 0.45);
          if (!ev.small) addDecal(ev.x, ev.y, 'scorch', '#000000', 0.8 + (ev.r || 0) * 0.6);
        }
        if (!ev.small && !ev.ring) R.shake = Math.max(R.shake, ev.r === 0 ? 3 : 7);
        break;
      }
      case 'fire': part(ev.x, ev.y, '#ff8a2a', 4, 0.8, 0.6, 0.07, 1.5); break;
      case 'frost': part(ev.x, ev.y, '#a8e8ff', ev.tile ? 4 : 14, 1.6, 0.6, 0.07); break;
      case 'steam': part(ev.x, ev.y, '#e0e8f0', 10, 0.8, 1.0, 0.14, 1); break;
      case 'shatter': part(ev.x, ev.y, '#c8f0ff', 22, 3.5, 0.5, 0.09); if (!ev.quiet) text(ev.x, ev.y - 0.3, '碎冰！', '#a8e8ff', true); break;
      case 'zap': R.bolts.push({ x1: ev.x1, y1: ev.y1, x2: ev.x2, y2: ev.y2, life: 0.3, max: 0.3, c: ev.c }); break;
      case 'spark': part(ev.x, ev.y, '#f4e870', 3, 1.5, 0.3, 0.05); break;
      case 'proj': R.streaks.push({ x0: ev.x0, y0: ev.y0, x1: ev.x1, y1: ev.y1, c: ev.c, life: 0.24, max: 0.24, hook: ev.hook, kind: ev.hook ? 'chain' : 'orb' }); break;
      case 'eproj': {
        R.streaks.push({ x0: ev.x0, y0: ev.y0, x1: ev.x1, y1: ev.y1, c: ev.c, life: ev.beam ? 0.35 : 0.26, max: ev.beam ? 0.35 : 0.26, beam: ev.beam, kind: ev.fx === 'hook' ? 'chain' : ev.fx === 'web' ? 'web' : ev.fx ? 'orb' : 'arrow' });
        if (ev.id) { const dd = G.dirOf(ev.x1 - ev.x0, ev.y1 - ev.y0); if (dd >= 0) { R.lunge[ev.id] = { dx: D[dd][0] * 0.5, dy: D[dd][1] * 0.5, t: 0.2, max: 0.2 }; if (D[dd][0]) R.faceX[ev.id] = D[dd][0]; } }
        break;
      }
      case 'beam': R.streaks.push({ x0: ev.x0, y0: ev.y0, x1: ev.x1, y1: ev.y1, c: ev.c, life: 0.3, max: 0.3, beam: true }); break;
      case 'lob': case 'leap': R.arcs.push({ x0: ev.x0, y0: ev.y0, x1: ev.x1, y1: ev.y1, c: ev.c || '#f0c060', life: 0.3, max: 0.3 }); break;
      case 'cone': {
        const a = Math.atan2(D[ev.dir][1], D[ev.dir][0]);
        R.rings.push({ x: ev.x, y: ev.y, r: ev.r, c: ev.c, life: 0.35, max: 0.35, cone: a, wide: ev.wide });
        for (let i = 0; i < 18; i++) { const aa = a + (Math.random() - 0.5) * (ev.wide ? 1.6 : 1.05), v = 2 + Math.random() * 3; R.parts.push({ x: ev.x, y: ev.y, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v, life: 0.45, max: 0.45, c: ev.c, s: 0.12 }); }
        break;
      }
      case 'ehit': if (ev.el) part(ev.x, ev.y, ELC[ev.el], 5, 1.2, 0.45, 0.06, ev.el === 'fire' || ev.el === 'poison' ? 0.8 : 0); break;
      case 'blink': part(ev.x0, ev.y0, ev.c || '#c0a0ff', 14, 1.5, 0.5, 0.07); part(ev.x1, ev.y1, ev.c || '#c0a0ff', 14, 1.5, 0.5, 0.07); break;
      case 'bump': R.shake = Math.max(R.shake, 4); if (ev.dir != null && ev.dir >= 0) part(ev.x + D[ev.dir][0] * 0.45, ev.y + D[ev.dir][1] * 0.45, '#e0d0c0', 8, 1.5, 0.3, 0.06); break;
      case 'clang': part(ev.x, ev.y, '#e0e8ff', 10, 2, 0.3, 0.05); R.rings.push({ x: ev.x, y: ev.y, r: 0.2, c: '#e0e8ff', life: 0.2, max: 0.2 }); break;
      case 'fall': part(ev.x, ev.y, '#6040a0', 16, 1, 0.8, 0.08); text(ev.x, ev.y, '墜落！', '#c0a0ff', true); break;
      case 'stone': part(ev.x, ev.y, '#a09080', 10, 1.5, 0.4, 0.08); break;
      case 'rift': part(ev.x, ev.y, '#8050d0', 18, 1.2, 0.7, 0.08); R.rings.push({ x: ev.x, y: ev.y, r: 0.3, c: '#b080ff', life: 0.4, max: 0.4, implode: true }); break;
      case 'crumble': part(ev.x, ev.y, '#807060', 12, 1.2, 0.5, 0.09); break;
      case 'shield': R.bolts.push({ x1: ev.x1, y1: ev.y1, x2: ev.x2, y2: ev.y2, life: 0.35, max: 0.35, c: '#7ab8ff' }); break;
      case 'summon': part(ev.x, ev.y, ev.c || '#8090ff', 14, 1.2, 0.6, 0.07, 0.5); break;
      case 'loot': if (ev.r >= 1) part(ev.x, ev.y, G.RCOL[ev.r] || '#fff', 12, 1.5, 0.6, 0.06, 1); break;
      case 'swing': if (R._st && ev.dir != null) { const P = G.P(R._st); R.lunge[P.id] = { dx: ev.w === 'whirl' ? 0 : D[ev.dir][0], dy: ev.w === 'whirl' ? 0 : D[ev.dir][1], t: 0.2, max: 0.2 }; if (D[ev.dir][0] && ev.w !== 'whirl') R.pface = D[ev.dir][0]; }
        R.rings.push({ x: ev.x + (ev.w === 'whirl' ? 0 : D[ev.dir][0] * 0.55), y: ev.y + (ev.w === 'whirl' ? 0 : D[ev.dir][1] * 0.55), r: ev.w === 'whirl' ? 1 : 0.35, c: '#ffffff', life: 0.18, max: 0.18 }); break;
      case 'slash': R.rings.push({ x: ev.x, y: ev.y, r: 0.4, c: ev.c && ev.c[0] === '#' ? ev.c : '#ff5050', life: 0.22, max: 0.22 }); break;
      case 'charge': R.streaks.push({ x0: ev.x0, y0: ev.y0, x1: ev.x1, y1: ev.y1, c: '#ff8050', life: 0.3, max: 0.3, beam: true }); break;
      case 'cast': if (ev.x != null) R.rings.push({ x: ev.x, y: ev.y, r: 1.2, c: ev.c || '#ffffff', life: 0.4, max: 0.4 }); break;
      case 'twist': R.rings.push({ x: ev.x, y: ev.y, r: 0.6, c: '#e0c0ff', life: 0.5, max: 0.5, swirl: true }); break;
      case 'runeset': part(ev.x, ev.y, '#80c0ff', 12, 1, 0.6, 0.06, 0.3); break;
      case 'gust': part(ev.x, ev.y, '#d0e0f0', 6, 0.5, 0.4, 0.05); break;
      case 'shake': R.shake = Math.max(R.shake, ev.n || 6); break;
      case 'pdeath': part(ev.x, ev.y, '#ff3030', 60, 3, 1.2, 0.1); R.shake = 14; break;
      case 'combo': {
        const C = G.COMBOS[ev.id]; if (!C) break;
        const P = R._st && G.P(R._st);
        const x = ev.x != null ? ev.x : (P ? P.x : 0), y = ev.y != null ? ev.y : (P ? P.y : 0);
        if (R.popups.some((p) => p.id === ev.id && p.life > 0.9)) break;
        R.popups.push({ id: ev.id, x, y, t: C.name, life: 1.4, max: 1.4 });
        R.stop = Math.max(R.stop, 0.12); R.zoom = Math.max(R.zoom, 1.045);
        break;
      }
    }
  }
  R.flashL = function (x, y, c, r, life) { R.lights.push({ x, y, c, r, life, max: life }); if (R.lights.length > 40) R.lights.shift(); };
  R.consume = function (events, st) {
    R._st = st;
    const vis = G.lastVis, w = st && st.map ? st.map.w : 0;
    let stages = 0;
    for (const ev of events) if (ev.type === 'stage' && vis && vis[ev.y * w + ev.x]) stages++;
    const step = stages ? Math.min(0.16, 1.3 / stages) : 0;
    let delay = 0;
    for (const ev of events) {
      if (ev.type === 'hit' || ev.type === 'path' || ev.type === 'zone') continue;
      if (ev.type === 'stage') {
        if (vis && vis[ev.y * w + ev.x]) { delay += step; R.hold[ev.id] = delay; }
        continue;
      }
      if (delay > 0) R.queue.push({ ev, t: delay });
      else handle(ev);
    }
  };

  // ================================================================ tiles
  const pal = (st) => (G.BIOMES[st.biome] || G.BIOMES.crypt).pal;
  function drawWall(st, x, y, X, Y, n, P, kind) {
    const ts = R.ts, below = G.tile(st, x, y + 1);
    const stone = kind === T.STONE, crack = kind === T.CRACKED;
    ctx.fillStyle = stone ? '#3a3026' : rgb(P.wallSide, 1, n * 8);
    ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
    ctx.fillStyle = stone ? '#8a7558' : rgb(P.wallTop, 1, n * 14);
    ctx.fillRect(X, Y, ts + 0.5, ts * 0.72);
    if (!G.blocksT(below)) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(X, Y + ts * 0.72, ts + 0.5, ts * 0.28 + 0.5); }
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(X, Y + ts * 0.36); ctx.lineTo(X + ts, Y + ts * 0.36);
    const o = n > 0.5 ? 0.3 : 0.65; ctx.moveTo(X + ts * o, Y); ctx.lineTo(X + ts * o, Y + ts * 0.36); ctx.stroke();
    if (crack) {
      ctx.strokeStyle = 'rgba(20,10,0,0.85)'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(X + ts * 0.5, Y + ts * 0.05); ctx.lineTo(X + ts * 0.38, Y + ts * 0.3); ctx.lineTo(X + ts * 0.58, Y + ts * 0.45); ctx.lineTo(X + ts * 0.42, Y + ts * 0.7);
      ctx.moveTo(X + ts * 0.58, Y + ts * 0.45); ctx.lineTo(X + ts * 0.78, Y + ts * 0.55); ctx.stroke();
      ctx.fillStyle = `rgba(255,210,120,${0.06 + 0.05 * Math.sin(time * 2 + x)})`; ctx.fillRect(X, Y, ts, ts * 0.72);
      return;
    }
    if (stone || G.blocksT(below) || n < 0.55) return;
    switch (st.biome) {
      case 'glacier': ctx.fillStyle = 'rgba(220,240,255,0.7)'; for (let i = 0; i < 3; i++) { const ix = X + ts * (0.2 + i * 0.3); ctx.beginPath(); ctx.moveTo(ix - 3, Y + ts * 0.72); ctx.lineTo(ix + 3, Y + ts * 0.72); ctx.lineTo(ix, Y + ts * (0.86 + 0.06 * ((n * 7 + i) % 1))); ctx.fill(); } break;
      case 'forge': ctx.fillStyle = `rgba(255,${(90 + 40 * Math.sin(time * 2 + x)) | 0},30,0.55)`; ctx.fillRect(X + ts * 0.15, Y + ts * 0.5, ts * 0.7, 2); break;
      case 'mire': ctx.fillStyle = 'rgba(110,150,60,0.6)'; ctx.fillRect(X + ts * n * 0.6, Y + ts * 0.72, 3, ts * 0.16); break;
      case 'fungal': ctx.fillStyle = `rgba(210,150,255,${0.5 + 0.3 * Math.sin(time * 2 + x * 3)})`; ctx.beginPath(); ctx.arc(X + ts * (0.2 + n * 0.6), Y + ts * 0.66, 3, 0, 7); ctx.fill(); break;
      case 'storm': ctx.fillStyle = 'rgba(230,200,110,0.55)'; ctx.fillRect(X, Y + ts * 0.62, ts + 0.5, 2); break;
      case 'void': ctx.fillStyle = `rgba(180,120,255,${0.25 + 0.25 * Math.sin(time * 1.5 + n * 9)})`; ctx.font = `${ts * 0.3}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ᚱᛟᚾᛇ'[Math.min(3, (n * 4) | 0)], X + ts / 2, Y + ts * 0.36); break;
      case 'crypt': if (n > 0.9) { ctx.fillStyle = 'rgba(220,210,190,0.55)'; ctx.beginPath(); ctx.arc(X + ts / 2, Y + ts * 0.42, ts * 0.09, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(X + ts / 2 - 3, Y + ts * 0.4, 2, 2); ctx.fillRect(X + ts / 2 + 1, Y + ts * 0.4, 2, 2); } break;
    }
  }
  function drawTile(st, x, y, t, vis) {
    const ts = R.ts, X = sx(x) - ts / 2, Y = sy(y) - ts / 2, n = nz(x, y), P = pal(st);
    if (t === T.WALL || t === T.STONE || t === T.CRACKED) {
      drawWall(st, x, y, X, Y, n, P, t);
      if (t === T.STONE && vis) {
        const tm = st.map.tm[y * st.map.w + x];
        ctx.fillStyle = '#e0d0b0'; ctx.font = `bold ${ts * 0.3}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.max(0, tm - 1)), X + ts / 2, Y + ts * 0.38);
      }
      return;
    }
    if (t === T.CHASM) {
      ctx.fillStyle = '#040206'; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
      const up = G.tile(st, x, y - 1);
      if (up !== T.CHASM && !G.blocksT(up)) { const g = ctx.createLinearGradient(0, Y, 0, Y + ts * 0.5); g.addColorStop(0, 'rgba(60,40,80,0.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(X, Y, ts, ts * 0.5); }
      if (vis) { ctx.fillStyle = `rgba(120,80,200,${0.05 + 0.04 * Math.sin(time * 2 + n * 9)})`; ctx.fillRect(X, Y, ts, ts); }
      const tm = st.map.tm[y * st.map.w + x];
      if (tm > 0 && vis) {
        ctx.strokeStyle = `rgba(180,120,255,${0.6 + 0.3 * Math.sin(time * 5)})`; ctx.lineWidth = 2; ctx.strokeRect(X + 3, Y + 3, ts - 6, ts - 6);
        ctx.fillStyle = '#d0b0ff'; ctx.font = `bold ${ts * 0.28}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(tm), X + ts / 2, Y + ts / 2);
      }
      return;
    }
    if (t === T.LAVA) {
      const p = 0.5 + 0.5 * Math.sin(time * 1.5 + n * 6);
      const g = ctx.createRadialGradient(X + ts * (0.3 + 0.4 * n), Y + ts * 0.5, 1, X + ts / 2, Y + ts / 2, ts * 0.8);
      g.addColorStop(0, `rgb(255,${(170 + 50 * p) | 0},60)`); g.addColorStop(0.5, '#e04810'); g.addColorStop(1, '#801808');
      ctx.fillStyle = g; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
      if (vis) { ctx.fillStyle = 'rgba(60,10,0,0.5)'; ctx.beginPath(); ctx.ellipse(X + ts * ((n * 3 + time * 0.1) % 1), Y + ts * 0.7, ts * 0.18, ts * 0.06, 0, 0, 7); ctx.fill(); }
      return;
    }
    ctx.fillStyle = rgb(P.floor, 1, n * 12);
    ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1; ctx.strokeRect(X + 0.5, Y + 0.5, ts - 1, ts - 1);
    if (n > 0.82) { ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fillRect(X + ts * 0.2, Y + ts * 0.3, ts * 0.25, ts * 0.15); }
    if (t === T.FLOOR) {
      if (st.biome === 'crypt' && n < 0.04) { ctx.strokeStyle = 'rgba(220,210,190,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X + ts * 0.3, Y + ts * 0.6); ctx.lineTo(X + ts * 0.7, Y + ts * 0.5); ctx.stroke(); }
      if (st.biome === 'fungal' && n < 0.06) { ctx.fillStyle = `rgba(200,140,255,${0.5 + 0.3 * Math.sin(time * 2 + x)})`; ctx.beginPath(); ctx.arc(X + ts * 0.6, Y + ts * 0.6, 3, 0, 7); ctx.fill(); }
      if (st.biome === 'glacier' && n < 0.08) { ctx.fillStyle = 'rgba(230,245,255,0.25)'; ctx.fillRect(X + ts * 0.1, Y + ts * 0.6, ts * 0.5, ts * 0.12); }
    }
    switch (t) {
      case T.WATER: {
        ctx.fillStyle = st.biome === 'mire' ? '#2a4a34' : '#1f4a74'; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
        if (vis) {
          ctx.strokeStyle = 'rgba(160,210,255,0.2)'; ctx.lineWidth = 1.5; ctx.beginPath();
          for (let i = 0; i < 2; i++) { const yy = Y + ts * (0.3 + i * 0.4) + Math.sin(time * 1.6 + x + n * 6 + i) * 2; ctx.moveTo(X + ts * 0.15, yy); ctx.quadraticCurveTo(X + ts * 0.5, yy - 3, X + ts * 0.85, yy); }
          ctx.stroke();
        }
        break;
      }
      case T.GRASS: {
        ctx.fillStyle = st.biome === 'fungal' ? '#3a2a4a' : '#3a4c22'; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
        ctx.strokeStyle = st.biome === 'fungal' ? '#9a6ac8' : '#6a8a34'; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let i = 0; i < 5; i++) { const bx = X + ts * ((i * 0.19 + n * 0.7) % 0.9 + 0.05), by = Y + ts * (0.55 + ((i * 0.37 + n) % 0.4)); ctx.moveTo(bx, by); ctx.lineTo(bx + (i % 2 ? 2 : -2), by - ts * 0.25); }
        ctx.stroke();
        break;
      }
      case T.OIL: {
        const g = ctx.createRadialGradient(X + ts * 0.4, Y + ts * 0.4, 1, X + ts / 2, Y + ts / 2, ts * 0.7);
        g.addColorStop(0, '#4a3466'); g.addColorStop(1, '#241830'); ctx.fillStyle = g; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
        ctx.fillStyle = 'rgba(180,140,255,0.15)'; ctx.beginPath(); ctx.ellipse(X + ts * (0.3 + n * 0.3), Y + ts * 0.35, ts * 0.15, ts * 0.06, 0.5, 0, 7); ctx.fill();
        break;
      }
      case T.ICE: {
        ctx.fillStyle = '#8ec4dc'; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath();
        ctx.moveTo(X + ts * 0.2, Y + ts * (0.2 + n * 0.3)); ctx.lineTo(X + ts * 0.5, Y + ts * 0.5); ctx.lineTo(X + ts * 0.85, Y + ts * (0.4 + n * 0.4)); ctx.stroke();
        break;
      }
      case T.FIRE: {
        ctx.fillStyle = '#3a1608'; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
        if (vis) {
          for (let i = 0; i < 3; i++) {
            const fx = X + ts * (0.25 + i * 0.25), fh = ts * (0.35 + 0.2 * Math.sin(time * 9 + i * 2 + n * 10));
            const g = ctx.createLinearGradient(0, Y + ts, 0, Y + ts - fh - ts * 0.2);
            g.addColorStop(0, 'rgba(255,90,20,0.95)'); g.addColorStop(0.6, 'rgba(255,170,40,0.8)'); g.addColorStop(1, 'rgba(255,230,120,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(fx - ts * 0.13, Y + ts * 0.9); ctx.quadraticCurveTo(fx, Y + ts * 0.9 - fh * 1.6, fx + ts * 0.13, Y + ts * 0.9); ctx.fill();
          }
        } else { ctx.fillStyle = '#802a08'; ctx.fillRect(X + ts * 0.2, Y + ts * 0.4, ts * 0.6, ts * 0.4); }
        break;
      }
      case T.STAIRS: {
        ctx.fillStyle = '#16121a'; ctx.fillRect(X + ts * 0.1, Y + ts * 0.1, ts * 0.8, ts * 0.8);
        for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(242,210,86,${0.55 - i * 0.12})`; ctx.fillRect(X + ts * (0.15 + i * 0.06), Y + ts * (0.18 + i * 0.17), ts * (0.7 - i * 0.12), ts * 0.08); }
        if (vis) { ctx.fillStyle = `rgba(242,210,86,${0.08 + 0.06 * Math.sin(time * 3)})`; ctx.fillRect(X, Y, ts, ts); }
        break;
      }
      case T.WEB: {
        ctx.strokeStyle = 'rgba(230,230,240,0.55)'; ctx.lineWidth = 1; ctx.beginPath();
        const cx = X + ts / 2, cy = Y + ts / 2;
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + n; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * ts * 0.48, cy + Math.sin(a) * ts * 0.48); }
        for (const rr of [0.18, 0.34]) { ctx.moveTo(cx + Math.cos(n) * ts * rr, cy + Math.sin(n) * ts * rr); for (let i = 1; i <= 6; i++) { const a = i * Math.PI / 3 + n; ctx.lineTo(cx + Math.cos(a) * ts * rr, cy + Math.sin(a) * ts * rr); } }
        ctx.stroke();
        break;
      }
      case T.MUD: {
        ctx.fillStyle = '#3e2e1e'; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
        ctx.fillStyle = 'rgba(20,12,4,0.5)';
        ctx.beginPath(); ctx.ellipse(X + ts * (0.3 + n * 0.4), Y + ts * 0.4, ts * 0.16, ts * 0.08, 0.3, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(X + ts * 0.65, Y + ts * (0.6 + n * 0.2), ts * 0.12, ts * 0.06, -0.4, 0, 7); ctx.fill();
        break;
      }
      case T.METAL: {
        ctx.fillStyle = '#4a5260'; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(X + 2.5, Y + 2.5, ts - 5, ts - 5);
        ctx.fillStyle = 'rgba(200,210,230,0.6)';
        for (const [a, b] of [[0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]]) { ctx.beginPath(); ctx.arc(X + ts * a, Y + ts * b, 1.6, 0, 7); ctx.fill(); }
        if (vis) { ctx.fillStyle = `rgba(255,255,255,${0.04 + 0.03 * Math.sin(time + x * 0.7 + y * 0.3)})`; ctx.fillRect(X, Y, ts, ts); }
        break;
      }
      case T.CRYSTAL: {
        const cx = X + ts / 2, by = Y + ts * 0.88;
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(cx, by, ts * 0.3, ts * 0.08, 0, 0, 7); ctx.fill();
        const g = ctx.createLinearGradient(cx - ts * 0.3, Y, cx + ts * 0.3, Y + ts);
        g.addColorStop(0, '#d0f4ff'); g.addColorStop(0.5, '#60b0e0'); g.addColorStop(1, '#2a5a90');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx, Y + ts * 0.02); ctx.lineTo(cx + ts * 0.26, Y + ts * 0.4); ctx.lineTo(cx + ts * 0.16, by); ctx.lineTo(cx - ts * 0.16, by); ctx.lineTo(cx - ts * 0.26, Y + ts * 0.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, Y + ts * 0.02); ctx.lineTo(cx, by); ctx.stroke();
        if (vis) { ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.2 * Math.sin(time * 3 + n * 8)})`; ctx.beginPath(); ctx.arc(cx - ts * 0.08, Y + ts * 0.3, 2.5, 0, 7); ctx.fill(); }
        break;
      }
      case T.BRAMBLE: {
        ctx.fillStyle = '#2a2418'; ctx.fillRect(X, Y, ts + 0.5, ts + 0.5);
        ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i < 4; i++) { const a = n * 6 + i * 1.6; ctx.moveTo(X + ts / 2, Y + ts / 2); ctx.quadraticCurveTo(X + ts * (0.5 + Math.cos(a) * 0.2), Y + ts * (0.5 + Math.sin(a + 1) * 0.3), X + ts * (0.5 + Math.cos(a) * 0.45), Y + ts * (0.5 + Math.sin(a) * 0.45)); }
        ctx.stroke();
        ctx.fillStyle = '#d0c0a0';
        for (let i = 0; i < 6; i++) { const a = n * 9 + i; ctx.fillRect(X + ts * (0.5 + Math.cos(a) * 0.32) - 1, Y + ts * (0.5 + Math.sin(a) * 0.32) - 1, 2, 2); }
        break;
      }
      case T.PORTAL: {
        const cx = X + ts / 2, cy = Y + ts / 2;
        ctx.fillStyle = 'rgba(120,60,220,0.35)'; ctx.beginPath(); ctx.ellipse(cx, cy, ts * 0.32, ts * 0.22, 0, 0, 7); ctx.fill();
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = `rgba(${170 + i * 30},${100 + i * 40},255,${0.8 - i * 0.2})`; ctx.lineWidth = 3 - i;
          ctx.beginPath(); ctx.ellipse(cx, cy, ts * (0.38 - i * 0.1), ts * (0.26 - i * 0.06), time * (1 + i) * (i % 2 ? -1 : 1), 0, 5.2); ctx.stroke();
        }
        break;
      }
      case T.VENT: {
        ctx.fillStyle = '#3a3e46'; ctx.fillRect(X + 2, Y + 2, ts - 4, ts - 4);
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1;
        for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(X + 4, Y + ts * i / 4); ctx.lineTo(X + ts - 4, Y + ts * i / 4); ctx.stroke(); }
        const dir = st.map.tm[y * st.map.w + x] & 7, a = Math.atan2(D[dir][1], D[dir][0]);
        ctx.save(); ctx.translate(X + ts / 2, Y + ts / 2); ctx.rotate(a);
        const off = ((time * 1.2) % 1) * ts * 0.3 - ts * 0.15;
        ctx.strokeStyle = 'rgba(200,230,255,0.8)'; ctx.lineWidth = 2.5;
        for (const o2 of [off - ts * 0.15, off + ts * 0.1]) { ctx.beginPath(); ctx.moveTo(o2 - ts * 0.08, -ts * 0.15); ctx.lineTo(o2 + ts * 0.06, 0); ctx.lineTo(o2 - ts * 0.08, ts * 0.15); ctx.stroke(); }
        ctx.restore();
        break;
      }
      case T.SPIKES: {
        ctx.fillStyle = 'rgba(120,0,0,0.25)'; ctx.fillRect(X, Y, ts, ts);
        ctx.fillStyle = '#c8c8d0';
        for (const [a, b] of [[0.25, 0.3], [0.65, 0.3], [0.45, 0.62], [0.2, 0.75], [0.78, 0.72]]) {
          ctx.beginPath(); ctx.moveTo(X + ts * a - 4, Y + ts * b + 4); ctx.lineTo(X + ts * a, Y + ts * b - 6); ctx.lineTo(X + ts * a + 4, Y + ts * b + 4); ctx.fill();
        }
        break;
      }
    }
  }
  function drawClouds(st, x, y, vis) {
    const c = st.map.cl[y * st.map.w + x];
    if (!c) return;
    const ts = R.ts, X = sx(x), Y = sy(y), n = nz(x, y), a = vis ? 1 : 0.5;
    const col = c === 1 ? [150, 220, 60, 0.28] : [230, 235, 245, 0.45];
    for (let k = 0; k < 3; k++) {
      const ox = Math.sin(time * 0.6 + n * 10 + k * 2) * ts * 0.18, oy = Math.cos(time * 0.5 + n * 7 + k) * ts * 0.14;
      const g = ctx.createRadialGradient(X + ox, Y + oy, 1, X + ox, Y + oy, ts * (c === 1 ? 0.55 : 0.65));
      g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${col[3] * a})`); g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
      ctx.fillStyle = g; ctx.fillRect(X - ts, Y - ts, ts * 2, ts * 2);
    }
  }

  // ================================================================ entities
  const EMISSIVE = { imp: '#ff8a3a', golem: '#ff7030', wraith: '#a0e4ff', totem: '#f4e870', caller: '#fff070', voidwalker: '#b070ff', revenant: '#80ffd0', necro: '#6a9aff', eye: '#ff4060', colossus: '#ff7030', tempest: '#fff070', cultist: '#ff9a50', stalker: '#a060ff', decoy: '#80c0ff' };
  R.EMISSIVE = EMISSIVE;
  function spriteFor(st, e) {
    if (e.kind === 'player') return (c, a) => G.SPR.hero(c, a, G.SPR.heroLook(st));
    const f = G.SPR.M[e.type];
    return f ? (c, a) => f(c, a, e, st) : null;
  }
  function drawEntity(st, e, ax, ay, dt) {
    const ts = R.ts, d = G.edef(e);
    if (e.kind === 'obj') { drawObj(e, sx(ax), sy(ay), d); return; }
    const boss = d.boss, small = d.small, isP = e.kind === 'player', ally = e.kind === 'ally';
    const rad = ts * (boss ? 0.46 : small ? 0.27 : 0.36);
    let X = sx(ax), Y = sy(ay);
    // animation state
    const L = R.lunge[e.id]; let atk = 0;
    if (L) { const p = 1 - L.t / L.max; const kk = Math.sin(Math.PI * Math.min(1, p)); X += L.dx * 0.3 * kk * ts; Y += L.dy * 0.3 * kk * ts; atk = kk; }
    const hT = R.hitT[e.id] || 0;
    if (hT > 0) X += Math.sin(hT * 80) * ts * 0.05 * (hT / 0.25);
    const moving = Math.abs(ax - e.x) + Math.abs(ay - e.y) > 0.04;
    if (moving) R.stepPh[e.id] = (R.stepPh[e.id] || 0) + dt * 4;
    const ph = R.stepPh[e.id] || 0;
    const hop = moving && !d.flying ? -Math.abs(Math.sin(ph * Math.PI)) * ts * 0.07 : 0;
    let fx = R.faceX[e.id] || 1;
    if (isP) fx = R.pface || 1;
    else if (e.kind === 'enemy' && e.face != null && D[e.face][0]) fx = D[e.face][0];
    else if (moving && Math.abs(e.x - ax) > 0.05) fx = Math.sign(e.x - ax);
    R.faceX[e.id] = fx;
    ctx.save();
    if (e.phased) ctx.globalAlpha = 0.45 + 0.15 * Math.sin(time * 6);
    const fly = d.flying ? Math.sin(time * 3 + e.id) * ts * 0.05 - ts * 0.08 : 0;
    // ground ring (team colour) + shadow
    const team = isP ? 'rgba(240,192,96,0.35)' : ally ? 'rgba(110,230,150,0.35)' : e.charm > 0 ? 'rgba(255,130,210,0.4)' : 'rgba(200,40,40,0.28)';
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(X, Y + rad * 0.9, rad * 0.95, rad * 0.32, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = team; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(X, Y + rad * 0.9, rad * 0.95, rad * 0.32, 0, 0, 7); ctx.stroke();
    if (e.elite && e.elite.length) {
      ctx.save(); ctx.strokeStyle = '#f2d256'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -time * 14;
      ctx.beginPath(); ctx.ellipse(X, Y + rad * 0.9, rad * 1.15, rad * 0.42, 0, 0, 7); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(X, Y, 1, X, Y, rad * 1.6); gg.addColorStop(0, 'rgba(242,210,86,0.12)'); gg.addColorStop(1, 'rgba(242,210,86,0)'); ctx.fillStyle = gg; ctx.fillRect(X - rad * 2, Y - rad * 2, rad * 4, rad * 4); ctx.restore();
    }
    if (boss) { ctx.strokeStyle = `rgba(255,60,80,${0.4 + 0.3 * Math.sin(time * 3)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(X, Y + rad * 0.9, rad * 1.3, rad * 0.45, 0, 0, 7); ctx.stroke(); }
    if (e.rare) {
      ctx.save(); ctx.strokeStyle = `rgba(255,120,40,${0.6 + 0.3 * Math.sin(time * 4)})`; ctx.lineWidth = 2.5; ctx.setLineDash([2, 3]); ctx.lineDashOffset = time * 10;
      ctx.beginPath(); ctx.ellipse(X, Y + rad * 0.9, rad * 1.35, rad * 0.5, 0, 0, 7); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(X, Y, 1, X, Y, rad * 2); gg.addColorStop(0, 'rgba(255,90,30,0.16)'); gg.addColorStop(1, 'rgba(255,90,30,0)'); ctx.fillStyle = gg; ctx.fillRect(X - rad * 2.2, Y - rad * 2.2, rad * 4.4, rad * 4.4); ctx.restore();
    }
    if (isP) {
      const look = G.SPR.heroLook(st);
      if (look.legendary) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(X, Y, 1, X, Y, rad * 1.8); gg.addColorStop(0, `rgba(255,140,46,${0.1 + 0.05 * look.legendary})`); gg.addColorStop(1, 'rgba(255,140,46,0)'); ctx.fillStyle = gg; ctx.fillRect(X - rad * 2, Y - rad * 2, rad * 4, rad * 4); ctx.restore(); if (Math.random() < 0.08 * look.legendary) part(e.x + (Math.random() - 0.5) * 0.5, e.y + 0.2, '#ff9a40', 1, 0.2, 1.2, 0.04, 0.6); }
    }
    // sprite
    const spr = spriteFor(st, e);
    const sc = ts * (boss ? 1.6 : 1.16);
    const squash = hT > 0 ? 0.12 * (hT / 0.25) : (moving ? 0 : Math.sin(time * 2.2 + e.id) * 0.012);
    if (spr) {
      ctx.save();
      ctx.translate(X, Y + hop + fly + (boss ? -ts * 0.12 : 0));
      if (!e.awake && e.kind === 'enemy') ctx.globalAlpha *= 0.8;
      if (e.phantom && G.dreadLv(st) < 3) ctx.globalAlpha *= 0.82 + 0.18 * Math.sin(time * 17 + e.id);
      ctx.scale(fx * sc * (1 + squash), sc * (1 - squash));
      spr(ctx, { t: time + e.id * 0.37, step: ph, atk, flip: fx < 0, danger: !!(e.intent && e.intent.self), charging: !!(e.intent && (e.intent.delay || e.intent.k === 'pull')), rage: d.rage && e.hp * 2 <= e.mhp });
      ctx.restore();
    } else {
      ctx.fillStyle = '#1a1420'; ctx.beginPath(); ctx.arc(X, Y, rad, 0, 7); ctx.fill();
      ctx.fillStyle = d.color; ctx.font = `bold ${Math.round(rad * 1.3)}px Georgia`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.glyph || '?', X, Y);
    }
    if (isP && st.carry) { const im = G.SPR.iconImg(st.carry); if (im) ctx.drawImage(im, X - ts * 0.28, Y - ts * 1.05 + Math.sin(time * 3) * ts * 0.03, ts * 0.56, ts * 0.56); }
    if (e.type === 'watcher' && e.gazed) { ctx.fillStyle = 'rgba(255,60,90,0.8)'; ctx.font = `bold ${Math.max(10, ts * 0.22)}px serif`; ctx.textAlign = 'center'; ctx.fillText('凝視中', X, Y - ts * 0.75); }
    // status overlays on the body
    const bodyY = Y - rad * 0.3 + hop + fly;
    if (e.frz) {
      ctx.fillStyle = 'rgba(160,225,255,0.45)'; ctx.strokeStyle = 'rgba(230,250,255,0.9)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(X - rad * 0.8, Y + rad * 0.8); ctx.lineTo(X - rad * 0.9, bodyY - rad * 0.5); ctx.lineTo(X - rad * 0.2, bodyY - rad * 1.1); ctx.lineTo(X + rad * 0.6, bodyY - rad * 0.8); ctx.lineTo(X + rad * 0.9, Y + rad * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (e.burn && Math.random() < 0.35) part(e.x + (Math.random() - 0.5) * 0.4, e.y - 0.1, Math.random() < 0.5 ? '#ff8a2a' : '#ffd060', 1, 0.3, 0.6, 0.06, 1.6);
    if (e.poison && Math.random() < 0.15) part(e.x + (Math.random() - 0.5) * 0.4, e.y - 0.1, '#a8e848', 1, 0.15, 0.8, 0.05, 0.6);
    if (e.bleed && Math.random() < 0.12) part(e.x + (Math.random() - 0.5) * 0.3, e.y, '#c02030', 1, 0.1, 0.6, 0.05, -0.6);
    if (e.charm > 0 && Math.random() < 0.06) R.texts.push({ x: e.x + (Math.random() - 0.5) * 0.4, y: e.y - 0.3, t: '♥', c: '#ff90d0', life: 0.9, max: 0.9, dx: 0 });
    const fl = R.flash[e.id] || 0;
    if (fl > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, fl * 4)})`; ctx.beginPath(); ctx.ellipse(X, bodyY, rad * 0.85, rad * 1.1, 0, 0, 7); ctx.fill(); ctx.restore(); }
    if (e.kind === 'enemy' && !e.awake) {
      ctx.fillStyle = '#a0a0c0'; ctx.font = `bold ${ts * 0.22}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('z', X + rad * 0.9, Y - rad * 1.1 - Math.sin(time * 2) * 2);
      ctx.fillText('z', X + rad * 1.25, Y - rad * 1.5 - Math.sin(time * 2 + 1) * 2);
    }
    // hp / block / status icons
    const hpw = ts * 0.78, hy = Y + rad + 5;
    if (!isP) {
      if (e.mhp <= 12) {
        const pw = Math.min(7, (hpw - (e.mhp - 1) * 2) / e.mhp);
        const tot = e.mhp * pw + (e.mhp - 1) * 2;
        for (let i = 0; i < e.mhp; i++) { ctx.fillStyle = i < e.hp ? (ally ? '#60d080' : '#e04848') : 'rgba(40,20,20,0.85)'; ctx.fillRect(X - tot / 2 + i * (pw + 2), hy, pw, 4); }
      } else {
        ctx.fillStyle = 'rgba(40,20,20,0.85)'; ctx.fillRect(X - hpw / 2, hy, hpw, 4);
        ctx.fillStyle = ally ? '#60d080' : '#e04848'; ctx.fillRect(X - hpw / 2, hy, hpw * Math.max(0, e.hp) / e.mhp, 4);
      }
    }
    if (e.block > 0) {
      const bx = X - rad - 2, by = Y - rad - 4;
      ctx.fillStyle = '#2a4a80'; ctx.beginPath(); ctx.moveTo(bx - 7, by - 6); ctx.lineTo(bx + 7, by - 6); ctx.lineTo(bx + 7, by + 2); ctx.lineTo(bx, by + 8); ctx.lineTo(bx - 7, by + 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7ab8ff'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${ts * 0.24}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(e.block), bx, by);
    }
    let si = 0;
    const icon = (c, ch) => { const ix = X + rad - 2 - si * 12, iy = Y - rad * 1.35; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(ix, iy, 6, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#000'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, ix, iy + 0.5); si++; };
    if (e.burn) icon('#ff8a2a', '燃');
    if (e.frz) icon('#8ae0ff', '凍');
    if (e.poison) icon('#a8e848', String(Math.min(9, e.poison)));
    if (e.bleed) icon('#ff4a5a', '血');
    if (e.mark) icon('#ff6a6a', '標');
    if (e.root) icon('#c8b890', '定');
    if (e.daze) icon('#f0e0a0', '暈');
    if (e.charm > 0) icon('#ff90d0', '惑');
    if (e.frostImm > 0) icon('#5080a0', '抗');
    if (e.expose > 0) icon('#e090ff', '曝');
    if (e.linkT > 0) icon('#c0a0ff', '鎖');
    if (e.rare && !isP) { ctx.font = `bold ${Math.max(10, ts * 0.22)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillStyle = 'rgba(0,0,0,0.7)'; const tw = ctx.measureText(e.rare).width; ctx.fillRect(X - tw / 2 - 3, Y - rad * 1.75 - ts * 0.24, tw + 6, ts * 0.26); ctx.fillStyle = '#ff9a40'; ctx.fillText(e.rare, X, Y - rad * 1.75); }
    if (d.shield && !e.statue) {
      const ang = Math.atan2(D[e.face][1], D[e.face][0]);
      ctx.strokeStyle = 'rgba(216,224,255,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(X, Y + rad * 0.9, rad * 1.05, rad * 0.38, 0, ang - 1.2, ang + 1.2); ctx.stroke(); ctx.lineCap = 'butt';
    }
    if (ally && e.type === 'skeleton' && Math.random() < 0.05) part(e.x + (Math.random() - 0.5) * 0.3, e.y - 0.3, '#60f0a0', 1, 0.1, 0.8, 0.04, 0.5);
    if (e.type === 'decoy') { ctx.fillStyle = '#a0d0ff'; ctx.font = `bold ${ts * 0.22}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(String(e.timer), X, Y + rad + 16); }
    ctx.restore();
  }
  function drawObj(e, X, Y, d) {
    const ts = R.ts, f = G.SPR.O[e.type];
    if (d.interact && !e.used) {
      const pz = 0.5 + 0.5 * Math.sin(time * 3 + e.id);
      ctx.strokeStyle = hexA(d.color, 0.35 + 0.35 * pz); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(X, Y + ts * 0.38, ts * 0.42, ts * 0.14, 0, 0, 7); ctx.stroke();
    }
    if (!f) return;
    ctx.save();
    ctx.translate(X, Y);
    if (e.used) ctx.globalAlpha = 0.55;
    ctx.scale(ts * 1.08, ts * 1.08);
    try { f(ctx, { t: time + e.id * 0.5, ex: e.x, ey: e.y, step: 0, atk: 0 }, e); } catch (err) { /* ignore */ }
    ctx.restore();
    if ((e.qmark || e.quest) && !e.used) {
      const bob = Math.sin(time * 4 + e.id) * ts * 0.05, my = Y - ts * (e.type === 'npc' ? 1.05 : 0.75) + bob;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(X, my, ts * 0.17, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd040'; ctx.font = `bold ${Math.max(11, ts * 0.3)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', X, my + 1);
    }
    if (e.type === 'npc' && G.NPCS[e.npc]) {
      const N = G.NPCS[e.npc];
      ctx.font = `bold ${Math.max(10, ts * 0.22)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      const tw = ctx.measureText(N.name).width, ly = Y - ts * 0.62;
      ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(X - tw / 2 - 4, ly - ts * 0.26, tw + 8, ts * 0.28);
      ctx.fillStyle = e.used ? '#8a8090' : N.color; ctx.fillText(N.name, X, ly);
      if (!e.used) { ctx.fillStyle = `rgba(255,232,160,${0.6 + 0.4 * Math.sin(time * 4)})`; ctx.fillText('…', X + tw / 2 + 8, ly); }
    }
  }
  function tileRect(x, y, fill, stroke, lw, inset, dash) {
    const ts = R.ts, i = inset || 2;
    const X = sx(x) - ts / 2 + i, Y = sy(y) - ts / 2 + i;
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(X, Y, ts - i * 2, ts - i * 2); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; if (dash) ctx.setLineDash(dash); ctx.strokeRect(X, Y, ts - i * 2, ts - i * 2); ctx.setLineDash([]); }
  }
  function arrow(x0, y0, x1, y1, c, w, dash) {
    const X0 = sx(x0), Y0 = sy(y0), X1 = sx(x1), Y1 = sy(y1);
    ctx.save(); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = w || 2;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
    ctx.setLineDash([]);
    const a = Math.atan2(Y1 - Y0, X1 - X0), s = 8;
    ctx.beginPath(); ctx.moveTo(X1, Y1); ctx.lineTo(X1 - Math.cos(a - 0.45) * s, Y1 - Math.sin(a - 0.45) * s); ctx.lineTo(X1 - Math.cos(a + 0.45) * s, Y1 - Math.sin(a + 0.45) * s); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ================================================================ ambient particles per biome
  function ambient(st, dt) {
    const P = pal(st), ts = R.ts;
    const rate = { dust: 10, bubble: 12, ember: 22, snow: 26, spore: 14, spark: 10, mote: 14 }[P.amb] || 10;
    let n = rate * dt;
    while (n > 0) {
      if (Math.random() < n && R.amb.length < 160) {
        const x = R.cam.x + (Math.random() - 0.5) * (W / ts + 2), y = R.cam.y + (Math.random() - 0.5) * (H / ts + 2);
        const ti = Math.round(y) * st.map.w + Math.round(x);
        if (!G.inb(st, Math.round(x), Math.round(y)) || !st.map.seen[ti]) { n -= 1; continue; }
        const p = { x, y, vx: 0, vy: 0, life: 3 + Math.random() * 3, max: 6, c: P.ambC, s: 0.03 + Math.random() * 0.04, k: P.amb, ph: Math.random() * 7 };
        if (p.k === 'ember') { p.vy = -0.6 - Math.random() * 0.6; p.vx = (Math.random() - 0.5) * 0.3; }
        else if (p.k === 'snow') { p.vy = 0.5 + Math.random() * 0.4; p.vx = -0.2 + Math.random() * 0.2; }
        else if (p.k === 'bubble') p.vy = -0.3 - Math.random() * 0.2;
        else if (p.k === 'spark') { p.life = 0.3 + Math.random() * 0.3; p.max = p.life; }
        else { p.vx = (Math.random() - 0.5) * 0.2; p.vy = (Math.random() - 0.5) * 0.2; }
        R.amb.push(p);
      }
      n -= 1;
    }
    for (let i = R.amb.length - 1; i >= 0; i--) {
      const p = R.amb[i]; p.life -= dt;
      if (p.life <= 0) { R.amb.splice(i, 1); continue; }
      p.x += (p.vx + Math.sin(time + p.ph) * 0.08) * dt; p.y += p.vy * dt;
      const a = Math.min(1, p.life / 1.2, (p.max - p.life) / 1) * (p.k === 'dust' ? 0.35 : 0.65);
      ctx.globalAlpha = Math.max(0, a);
      if (p.k === 'bubble') { ctx.strokeStyle = p.c; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.s * ts, 0, 7); ctx.stroke(); }
      else { ctx.fillStyle = p.c; ctx.fillRect(sx(p.x), sy(p.y), p.s * ts, p.s * ts); }
    }
    ctx.globalAlpha = 1;
  }

  // ================================================================ main draw
  R.draw = function (st, ui) {
    const now = performance.now();
    const rdt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    let dt = rdt;
    if (R.stop > 0) { R.stop -= rdt; dt = rdt * 0.12; }
    time += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!st || !st.map) { ctx.fillStyle = '#050407'; ctx.fillRect(0, 0, W, H); return; }
    const dkey = st.seed + ':' + st.depth;
    if (R.decalKey !== dkey) { R.decalKey = dkey; R.decals = []; R.dying = []; }
    for (const id in R.lunge) { R.lunge[id].t -= dt; if (R.lunge[id].t <= 0) delete R.lunge[id]; }
    for (const id in R.hitT) { R.hitT[id] -= dt; if (R.hitT[id] <= 0) delete R.hitT[id]; }
    R.zoom += (1 - R.zoom) * Math.min(1, rdt * 4);
    const Pl = pal(st);
    ctx.fillStyle = Pl.bg; ctx.fillRect(0, 0, W, H);
    R._st = st;
    for (let i = R.queue.length - 1; i >= 0; i--) { const q = R.queue[i]; q.t -= dt; if (q.t <= 0) { R.queue.splice(i, 1); handle(q.ev); } }
    const P = G.P(st), ts = R.ts;
    const k = 1 - Math.exp(-dt * 16);
    for (const e of st.ents) {
      let a = R.anim[e.id];
      if (!a || Math.abs(a.x - e.x) + Math.abs(a.y - e.y) > 10) a = R.anim[e.id] = { x: e.x, y: e.y };
      if (R.hold[e.id] > 0) { R.hold[e.id] -= dt; continue; }
      a.x += (e.x - a.x) * k; a.y += (e.y - a.y) * k;
    }
    const pa = R.anim[P.id];
    R.cam.x += (pa.x - R.cam.x) * (1 - Math.exp(-dt * 8));
    R.cam.y += (pa.y - R.cam.y) * (1 - Math.exp(-dt * 8));
    ctx.save();
    if (R.shake > 0) { ctx.translate((Math.random() - 0.5) * R.shake, (Math.random() - 0.5) * R.shake); R.shake = Math.max(0, R.shake - rdt * 40); }
    if (R.zoom > 1.001) { ctx.translate(W / 2, H / 2); ctx.scale(R.zoom, R.zoom); ctx.translate(-W / 2, -H / 2); }

    const vis = G.lastVis || new Uint8Array(st.map.w * st.map.h);
    const vr = G.vision(st);
    const m = st.map;
    const XA = Math.max(0, Math.floor(R.cam.x - W / ts / 2) - 1), XB = Math.min(m.w - 1, Math.ceil(R.cam.x + W / ts / 2) + 1);
    const YA = Math.max(0, Math.floor(R.cam.y - H / ts / 2) - 1), YB = Math.min(m.h - 1, Math.ceil(R.cam.y + H / ts / 2) + 1);
    for (let y = YA; y <= YB; y++) for (let x = XA; x <= XB; x++) {
      const i = y * m.w + x;
      if (m.seen[i]) drawTile(st, x, y, m.t[i], vis[i]);
    }
    for (let y = YA; y <= YB; y++) for (let x = XA; x <= XB; x++) {
      const i = y * m.w + x;
      if (!m.seen[i] || !vis[i] || m.t[i] !== T.LAVA) continue;
      const g = ctx.createRadialGradient(sx(x), sy(y), 2, sx(x), sy(y), ts * 1.4);
      g.addColorStop(0, 'rgba(255,110,30,0.18)'); g.addColorStop(1, 'rgba(255,110,30,0)');
      ctx.fillStyle = g; ctx.fillRect(sx(x) - ts * 1.5, sy(y) - ts * 1.5, ts * 3, ts * 3);
    }
    // decals (blood, bones, scorch)
    for (const dc of R.decals) {
      const i = Math.round(dc.y) * m.w + Math.round(dc.x);
      if (!m.seen[i] || dc.x < XA - 1 || dc.x > XB + 1 || dc.y < YA - 1 || dc.y > YB + 1) continue;
      const X = sx(dc.x), Y = sy(dc.y), r = ts * 0.32 * dc.r;
      if (dc.kind === 'scorch') { const g = ctx.createRadialGradient(X, Y, 1, X, Y, r * 1.3); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(X - r * 1.4, Y - r * 1.4, r * 2.8, r * 2.8); continue; }
      ctx.fillStyle = hexA(dc.c, dc.kind === 'drop' ? 0.45 : 0.55);
      const n = dc.kind === 'drop' ? 2 : 6;
      for (let k = 0; k < n; k++) { const ang = dc.a + k * 1.7, rr = r * (0.25 + ((dc.s * (k + 1)) % 7) / 14); ctx.beginPath(); ctx.ellipse(X + Math.cos(ang) * r * 0.45 * (k ? 1 : 0), Y + Math.sin(ang) * r * 0.25 * (k ? 1 : 0), rr * (dc.kind === 'drop' ? 0.4 : 1), rr * 0.6 * (dc.kind === 'drop' ? 0.4 : 1), ang, 0, 7); ctx.fill(); }
      if (dc.kind === 'bones') { ctx.strokeStyle = 'rgba(220,210,190,0.75)'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { const ang = dc.a + k * 2; ctx.beginPath(); ctx.moveTo(X + Math.cos(ang) * r * 0.2, Y + Math.sin(ang) * r * 0.1); ctx.lineTo(X + Math.cos(ang) * r * 0.6, Y + Math.sin(ang) * r * 0.3); ctx.stroke(); } }
    }
    for (const k of st.corpses) {
      const i = k.y * m.w + k.x;
      if (!m.seen[i] || k.x < XA || k.x > XB || k.y < YA || k.y > YB) continue;
      const X = sx(k.x), Y = sy(k.y) + ts * 0.18, s2 = ts * 0.16;
      ctx.fillStyle = 'rgba(70,10,14,0.55)'; ctx.beginPath(); ctx.ellipse(X, Y, s2 * 1.8, s2 * 0.7, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(200,190,170,0.75)'; ctx.lineWidth = Math.max(1.5, ts * 0.05); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X - s2 * 1.2, Y - s2 * 0.2); ctx.lineTo(X + s2 * 0.4, Y + s2 * 0.3); ctx.moveTo(X - s2 * 0.2, Y + s2 * 0.4); ctx.lineTo(X + s2 * 1.1, Y - s2 * 0.3); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = 'rgba(210,200,180,0.8)'; ctx.beginPath(); ctx.arc(X + s2 * 0.9, Y - s2 * 0.6, s2 * 0.45, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(10,6,8,0.9)'; ctx.fillRect(X + s2 * 0.75, Y - s2 * 0.7, s2 * 0.14, s2 * 0.14); ctx.fillRect(X + s2 * 1.0, Y - s2 * 0.7, s2 * 0.14, s2 * 0.14);
      if (ui.aim && (ui.aim.core === 'raise' || ui.aim.core === 'corpseBlast')) { ctx.strokeStyle = `rgba(160,240,192,${0.5 + 0.4 * Math.sin(time * 5)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y - ts * 0.15, ts * 0.38, 0, 7); ctx.stroke(); }
    }
    for (const tr of st.traps) {
      const X = sx(tr.x), Y = sy(tr.y);
      ctx.strokeStyle = `rgba(120,190,255,${0.55 + 0.3 * Math.sin(time * 3 + tr.x)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(X, Y, ts * 0.3, 0, 7); ctx.stroke();
      ctx.beginPath(); for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3 + time * 0.6; const px = X + Math.cos(a) * ts * 0.3, py = Y + Math.sin(a) * ts * 0.3; if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath(); ctx.stroke();
      ctx.fillStyle = G.skillColor(tr.s); ctx.beginPath(); ctx.arc(X, Y, 3, 0, 7); ctx.fill();
    }
    if (st.plates) for (const [x, y] of st.plates) {
      if (!m.seen[y * m.w + x]) continue;
      const X = sx(x), Y = sy(y), o = G.entAt(st, x, y), on = o && o.type === 'boulder';
      ctx.fillStyle = on ? 'rgba(242,210,86,0.35)' : 'rgba(30,24,36,0.85)'; ctx.fillRect(X - ts * 0.4, Y - ts * 0.4, ts * 0.8, ts * 0.8);
      ctx.strokeStyle = on ? '#f2d256' : `rgba(242,210,86,${0.45 + 0.3 * Math.sin(time * 3 + x)})`; ctx.lineWidth = 2; ctx.strokeRect(X - ts * 0.4, Y - ts * 0.4, ts * 0.8, ts * 0.8);
      ctx.strokeRect(X - ts * 0.24, Y - ts * 0.24, ts * 0.48, ts * 0.48);
    }
    for (const o of st.ents) {
      if (o.dead || o.kind !== 'obj') continue;
      if (o.type === 'beacon' && o.lit && m.seen[o.y * m.w + o.x]) {
        const X = sx(o.x), Y = sy(o.y);
        ctx.strokeStyle = `rgba(255,176,80,${0.18 + 0.08 * Math.sin(time * 2 + o.id)})`; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.strokeRect(X - ts * 3.5, Y - ts * 3.5, ts * 7, ts * 7); ctx.setLineDash([]);
      }
      if (o.type === 'wardstone' && vis[o.y * m.w + o.x]) {
        for (const w of st.ents) {
          if (!w.warded || w.dead || !vis[w.y * m.w + w.x]) continue;
          const a = R.anim[w.id] || w;
          ctx.strokeStyle = `rgba(200,144,255,${0.35 + 0.25 * Math.sin(time * 5 + o.id)})`; ctx.lineWidth = 2; ctx.setLineDash([4, 5]);
          ctx.beginPath(); ctx.moveTo(sx(o.x), sy(o.y) - ts * 0.1); ctx.lineTo(sx(a.x), sy(a.y) - ts * 0.1); ctx.stroke(); ctx.setLineDash([]);
        }
      }
    }
    for (const g of st.ground) {
      const i = g.y * m.w + g.x;
      if (!m.seen[i]) continue;
      const X = sx(g.x), Y = sy(g.y), c = G.itemColor(g.item);
      if (vis[i] && g.item.rarity >= 1) {
        const bg = ctx.createLinearGradient(0, Y - ts * 1.6, 0, Y);
        bg.addColorStop(0, hexA(c, 0)); bg.addColorStop(1, hexA(c, 0.35 + 0.1 * Math.sin(time * 3)));
        ctx.fillStyle = bg; ctx.fillRect(X - ts * 0.12, Y - ts * 1.6, ts * 0.24, ts * 1.6);
      }
      const im = G.SPR.iconImg(g.item);
      const bobY = Math.sin(time * 2 + g.x) * ts * 0.03;
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(X, Y + ts * 0.22, ts * 0.22, ts * 0.07, 0, 0, 7); ctx.fill();
      if (im) ctx.drawImage(im, X - ts * 0.32, Y - ts * 0.34 + bobY, ts * 0.64, ts * 0.64);
      else { ctx.fillStyle = '#100c14'; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X, Y - ts * 0.2); ctx.lineTo(X + ts * 0.18, Y); ctx.lineTo(X, Y + ts * 0.2); ctx.lineTo(X - ts * 0.18, Y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    for (const e of st.ents) {
      if (e.dead || !(e.linkT > 0) || !e.link || !vis[e.y * m.w + e.x]) continue;
      for (const id of e.link) {
        if (id < e.id) continue;
        const o = st.ents.find((q) => q.id === id && !q.dead); if (!o) continue;
        const a1 = R.anim[e.id] || e, a2 = R.anim[o.id] || o;
        ctx.strokeStyle = `rgba(192,160,255,${0.5 + 0.25 * Math.sin(time * 4)})`; ctx.lineWidth = 2; ctx.setLineDash([3, 4]); ctx.lineDashOffset = -time * 20;
        ctx.beginPath(); ctx.moveTo(sx(a1.x), sy(a1.y)); ctx.lineTo(sx(a2.x), sy(a2.y)); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    for (const p of st.pending) {
      const rock = p.k === 'rock';
      if (p.k === 'strike') {
        for (const [tx, ty] of p.tiles) tileRect(tx, ty, `rgba(255,40,40,${0.16 + 0.08 * Math.sin(time * 7)})`, 'rgba(255,70,70,0.9)', 2, 3, [5, 4]);
        ctx.fillStyle = '#ff8080'; ctx.font = `bold ${ts * 0.26}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(p.dmg), sx(p.x), sy(p.y));
        continue;
      }
      if (p.k === 'well') {
        const X = sx(p.x), Y = sy(p.y);
        for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(176,140,255,${0.25 + 0.2 * Math.sin(time * 3 + k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, ts * (p.r + 0.5) * (1 - ((time * 0.4 + k / 3) % 1)), 0, 7); ctx.stroke(); }
        ctx.fillStyle = 'rgba(20,10,40,0.8)'; ctx.beginPath(); ctx.arc(X, Y, ts * 0.2, 0, 7); ctx.fill();
        ctx.fillStyle = '#d0b0ff'; ctx.font = `bold ${ts * 0.24}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(p.left), X, Y);
        continue;
      }
      for (let dy = -p.r; dy <= p.r; dy++) for (let dx = -p.r; dx <= p.r; dx++) {
        tileRect(p.x + dx, p.y + dy, rock ? `rgba(160,140,120,${0.2 + 0.1 * Math.sin(time * 6)})` : `rgba(255,140,40,${0.18 + 0.08 * Math.sin(time * 6)})`, rock ? 'rgba(200,180,150,0.85)' : 'rgba(255,160,60,0.8)', 1.5, 3, [4, 3]);
      }
      if (rock) { ctx.fillStyle = '#e0d0b0'; ctx.font = `bold ${ts * 0.3}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('▼', sx(p.x), sy(p.y)); }
    }
    const hovE = ui.hoverEnt;
    for (const e of st.ents) {
      if (e.kind !== 'enemy' || !e.intent || e.dead) continue;
      if (!vis[e.y * m.w + e.x]) continue;
      const info = G.intentInfo(st, e);
      const focus = !hovE || hovE === e.id;
      const al = focus ? 1 : 0.35;
      const base = e.charm > 0 ? [255, 130, 210] : info.fx === 'lightning' ? [255, 230, 90] : info.fx === 'poison' ? [160, 230, 60] : [255, 50, 50];
      const cA = (a) => `rgba(${base[0]},${base[1]},${base[2]},${a * al})`;
      for (const ln of info.lines) {
        if (ln.charge) arrow(ln.x0, ln.y0, ln.x1, ln.y1, `rgba(255,120,60,${0.8 * al})`, 3, [6, 4]);
        else if (ln.pull) arrow(ln.x0, ln.y0, ln.x1, ln.y1, `rgba(160,180,220,${0.85 * al})`, 2.5);
        else if (ln.bounced && ln.path.length) { ctx.strokeStyle = cA(0.55); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx(ln.x0), sy(ln.y0)); for (const p of ln.path) ctx.lineTo(sx(p[0]), sy(p[1])); ctx.stroke(); }
        else arrow(ln.x0, ln.y0, ln.x1, ln.y1, cA(0.55), 2);
      }
      const pulse = 0.2 + 0.07 * Math.sin(time * 5);
      for (const [tx, ty] of info.tiles) {
        if (info.delay) tileRect(tx, ty, cA(pulse * 0.6), cA(0.85), 2, 3, [5, 4]);
        else tileRect(tx, ty, cA(pulse), cA(0.85), 2, 3);
        if (focus) {
          ctx.fillStyle = '#ffdddd'; ctx.font = `bold ${ts * 0.26}px sans-serif`; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
          ctx.fillText(String(info.dmg), sx(tx) + ts / 2 - 5, sy(ty) - ts / 2 + 4);
          if (info.delay) { ctx.textAlign = 'left'; ctx.fillStyle = '#ffe080'; ctx.fillText('⏳' + (info.delay + 1), sx(tx) - ts / 2 + 4, sy(ty) - ts / 2 + 4); }
        }
      }
      if (info.fall) tileRect(info.fall[0], info.fall[1], null, 'rgba(200,160,255,0.9)', 2, 6);
    }
    if (ui.aim) {
      const A = ui.aim;
      if (A.targets) for (const [tx, ty] of A.targets) tileRect(tx, ty, 'rgba(120,180,255,0.10)', 'rgba(120,180,255,0.35)', 1, 4);
      if (A.dirMode) for (let dd = 0; dd < 8; dd++) {
        const X = sx(P.x + D[dd][0] * 0.9), Y = sy(P.y + D[dd][1] * 0.9);
        ctx.fillStyle = A.dir === dd ? 'rgba(140,200,255,0.95)' : 'rgba(140,200,255,0.3)';
        ctx.beginPath(); ctx.arc(X, Y, A.dir === dd ? 6 : 4, 0, 7); ctx.fill();
      }
    }
    const pv = ui.preview;
    if (pv) {
      for (const h of pv.hits) {
        if (h.type === 'path') tileRect(h.x, h.y, 'rgba(120,200,255,0.12)', null);
        else if (h.type === 'zone') tileRect(h.x, h.y, 'rgba(255,160,60,0.18)', 'rgba(255,160,60,0.6)', 1.5, 3);
      }
      for (const h of pv.hits) if (h.type === 'hit') tileRect(h.x, h.y, 'rgba(120,200,255,0.22)', 'rgba(150,220,255,0.9)', 2, 3);
    }

    const order = st.ents.filter((e) => !e.dead).sort((a, b) => (R.anim[a.id] ? R.anim[a.id].y : a.y) - (R.anim[b.id] ? R.anim[b.id].y : b.y));
    for (const e of order) {
      if (e.kind !== 'player' && !vis[e.y * m.w + e.x]) continue;
      const a = R.anim[e.id];
      drawEntity(st, e, a.x, a.y, dt);
    }
    // dying units: tip over and fade
    for (let i = R.dying.length - 1; i >= 0; i--) {
      const dg = R.dying[i]; dg.life -= dt;
      if (dg.life <= 0) { R.dying.splice(i, 1); continue; }
      const p = 1 - dg.life / dg.max, f = G.SPR.M[dg.etype];
      if (!f || !vis[Math.round(dg.y) * m.w + Math.round(dg.x)]) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p) * 0.9;
      ctx.translate(sx(dg.x), sy(dg.y) + p * ts * 0.15);
      ctx.rotate(dg.fx * p * 1.2);
      const bs = G.BOSSES[dg.etype] ? 1.5 : 1;
      ctx.scale(dg.fx * ts * bs, ts * bs * (1 - p * 0.3));
      try { f(ctx, { t: time, step: 0, atk: 0 }, { x: dg.x, y: dg.y, statue: false }, null); } catch (err) { /* ignore */ }
      ctx.restore();
    }
    for (let y = YA; y <= YB; y++) for (let x = XA; x <= XB; x++) { const i = y * m.w + x; if (m.seen[i] && m.cl[i]) drawClouds(st, x, y, vis[i]); }
    drawLighting(st, vis, XA, XB, YA, YB, pa, vr, dt);
    for (let y = YA; y <= YB; y++) for (let x = XA; x <= XB; x++) {
      const i = y * m.w + x;
      if (!m.seen[i]) continue;
      if (!vis[i]) { ctx.fillStyle = 'rgba(6,5,12,0.62)'; ctx.fillRect(sx(x) - ts / 2, sy(y) - ts / 2, ts + 0.5, ts + 0.5); }

    }
    if (pv) {
      for (const df of pv.diff) {
        if (df.moved && !df.dead) {
          arrow(df.x, df.y, df.nx, df.ny, 'rgba(150,220,255,0.8)', 2, [4, 3]);
          ctx.strokeStyle = 'rgba(150,220,255,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.arc(sx(df.nx), sy(df.ny), ts * 0.33, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        }
        const X = sx(df.moved && !df.dead ? df.nx : df.x), Y = sy(df.moved && !df.dead ? df.ny : df.y);
        let label = '';
        if (df.dmg > 0) label += '-' + df.dmg;
        if (df.dead) label += (label ? ' ' : '') + '☠';
        if (df.status) label += (label ? ' ' : '') + df.status;
        if (label) {
          ctx.font = `bold ${ts * 0.3}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const w = ctx.measureText(label).width + 10;
          ctx.fillStyle = df.isPlayer ? 'rgba(120,0,0,0.85)' : 'rgba(0,0,0,0.75)'; ctx.fillRect(X - w / 2, Y - ts * 0.78, w, ts * 0.34);
          ctx.fillStyle = df.dead ? '#ff7070' : df.isPlayer ? '#ffb0b0' : '#ffe0a0'; ctx.fillText(label, X, Y - ts * 0.6);
        }
      }
      if (pv.player && (pv.player.x !== P.x || pv.player.y !== P.y)) {
        ctx.strokeStyle = 'rgba(240,192,96,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.arc(sx(pv.player.x), sy(pv.player.y), ts * 0.36, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      }
    }

    for (let i = R.streaks.length - 1; i >= 0; i--) {
      const s = R.streaks[i]; s.life -= dt;
      if (s.life <= 0) { R.streaks.splice(i, 1); continue; }
      const p = 1 - s.life / s.max;
      ctx.strokeStyle = s.c || '#fff'; ctx.lineCap = 'round';
      if (s.beam) {
        ctx.globalAlpha = s.life / s.max; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(sx(s.x0), sy(s.y0)); ctx.lineTo(sx(s.x1), sy(s.y1)); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
      } else {
        const q = Math.min(1, p * 1.6);
        const hx = s.x0 + (s.x1 - s.x0) * q, hy = s.y0 + (s.y1 - s.y0) * q;
        const tx = s.x0 + (s.x1 - s.x0) * Math.max(0, q - 0.35), ty = s.y0 + (s.y1 - s.y0) * Math.max(0, q - 0.35);
        const ang = Math.atan2(s.y1 - s.y0, s.x1 - s.x0);
        if (s.kind === 'chain') {
          ctx.strokeStyle = '#b8b8c8'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(sx(s.x0), sy(s.y0)); ctx.lineTo(sx(hx), sy(hy)); ctx.stroke(); ctx.setLineDash([]);
          ctx.save(); ctx.translate(sx(hx), sy(hy)); ctx.rotate(ang); ctx.strokeStyle = '#e0e0e8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-4, 0, 6, -1.4, 1.4); ctx.stroke(); ctx.restore();
        } else if (s.kind === 'arrow') {
          ctx.save(); ctx.translate(sx(hx), sy(hy)); ctx.rotate(ang);
          ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-ts * 0.35, 0); ctx.lineTo(0, 0); ctx.stroke();
          ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-4, -3); ctx.lineTo(-4, 3); ctx.fill();
          ctx.fillStyle = '#c04040'; ctx.fillRect(-ts * 0.35, -2, 5, 4);
          ctx.restore();
        } else if (s.kind === 'web') {
          ctx.strokeStyle = 'rgba(240,240,250,0.8)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(sx(s.x0), sy(s.y0)); ctx.quadraticCurveTo(sx((s.x0 + hx) / 2), sy((s.y0 + hy) / 2) + 6, sx(hx), sy(hy)); ctx.stroke();
          ctx.fillStyle = '#f0f0f8'; ctx.beginPath(); ctx.arc(sx(hx), sy(hy), 4, 0, 7); ctx.fill();
        } else {
          const col = s.c || '#e8e0ff';
          const gt = ctx.createLinearGradient(sx(tx), sy(ty), sx(hx), sy(hy));
          gt.addColorStop(0, hexA(col.length === 7 ? col : '#ffffff', 0)); gt.addColorStop(1, hexA(col.length === 7 ? col : '#ffffff', 0.9));
          ctx.strokeStyle = gt; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sx(tx), sy(ty)); ctx.lineTo(sx(hx), sy(hy)); ctx.stroke();
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(sx(hx), sy(hy), 0, sx(hx), sy(hy), ts * 0.4);
          g.addColorStop(0, hexA(col.length === 7 ? col : '#ffffff', 0.9)); g.addColorStop(1, hexA(col.length === 7 ? col : '#ffffff', 0));
          ctx.fillStyle = g; ctx.fillRect(sx(hx) - ts * 0.4, sy(hy) - ts * 0.4, ts * 0.8, ts * 0.8);
          ctx.restore();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx(hx), sy(hy), 3.5, 0, 7); ctx.fill();
          if (Math.random() < 0.6) part(hx, hy, col.length === 7 ? col : '#ffffff', 1, 0.4, 0.35, 0.05);
          R.flashL(hx, hy, col.length === 7 ? col : '#ffffff', 1.4, 0.06);
        }
      }
      ctx.lineCap = 'butt';
    }
    for (let i = R.arcs.length - 1; i >= 0; i--) {
      const a = R.arcs[i]; a.life -= dt;
      if (a.life <= 0) { R.arcs.splice(i, 1); continue; }
      const p = 1 - a.life / a.max;
      const x = a.x0 + (a.x1 - a.x0) * p, y = a.y0 + (a.y1 - a.y0) * p - Math.sin(p * Math.PI) * 1.2;
      ctx.fillStyle = hexA(a.c, 0.3); ctx.beginPath(); ctx.arc(sx(x), sy(y), 9, 0, 7); ctx.fill();
      ctx.fillStyle = a.c; ctx.beginPath(); ctx.arc(sx(x), sy(y), 5, 0, 7); ctx.fill();
    }
    for (let i = R.bolts.length - 1; i >= 0; i--) {
      const b = R.bolts[i]; b.life -= dt;
      if (b.life <= 0) { R.bolts.splice(i, 1); continue; }
      ctx.strokeStyle = b.c || '#fff6a0'; ctx.lineWidth = 2.5; ctx.globalAlpha = b.life / b.max;
      ctx.beginPath(); ctx.moveTo(sx(b.x1), sy(b.y1));
      for (let s = 1; s < 6; s++) {
        const t = s / 6;
        ctx.lineTo(sx(b.x1 + (b.x2 - b.x1) * t) + (Math.random() - 0.5) * ts * 0.3, sy(b.y1 + (b.y2 - b.y1) * t) + (Math.random() - 0.5) * ts * 0.3);
      }
      ctx.lineTo(sx(b.x2), sy(b.y2)); ctx.stroke(); ctx.globalAlpha = 1;
    }
    for (let i = R.rings.length - 1; i >= 0; i--) {
      const r = R.rings[i]; r.life -= dt;
      if (r.life <= 0) { R.rings.splice(i, 1); continue; }
      const p = 1 - r.life / r.max;
      ctx.globalAlpha = r.life / r.max;
      if (r.cone != null) {
        const rr = (0.3 + p) * (r.r + 0.5) * ts, w = r.wide ? 0.8 : 0.53;
        ctx.fillStyle = hexA(r.c, 0.3);
        ctx.beginPath(); ctx.moveTo(sx(r.x), sy(r.y)); ctx.arc(sx(r.x), sy(r.y), rr, r.cone - w, r.cone + w); ctx.closePath(); ctx.fill();
      } else if (r.swirl) {
        ctx.strokeStyle = r.c; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(sx(r.x), sy(r.y), r.r * ts, p * 8, p * 8 + 4); ctx.stroke();
      } else {
        const rr = r.implode ? (1 - p) * (r.r + 0.5) * ts : (0.3 + p) * (r.r + 0.5) * ts * 0.9;
        if (r.fill) { ctx.fillStyle = hexA(r.c, 0.25); ctx.beginPath(); ctx.arc(sx(r.x), sy(r.y), Math.max(1, rr), 0, 7); ctx.fill(); }
        ctx.strokeStyle = r.c; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(sx(r.x), sy(r.y), Math.max(1, rr), 0, 7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (let i = R.parts.length - 1; i >= 0; i--) {
      const p = R.parts[i]; p.life -= dt;
      if (p.life <= 0) { R.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92;
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5);
      ctx.fillStyle = p.c; ctx.fillRect(sx(p.x) - p.s * ts / 2, sy(p.y) - p.s * ts / 2, p.s * ts, p.s * ts);
    }
    ctx.globalAlpha = 1;
    ambient(st, dt);
    for (let i = R.texts.length - 1; i >= 0; i--) {
      const t = R.texts[i]; t.life -= dt;
      if (t.life <= 0) { R.texts.splice(i, 1); continue; }
      const p = 1 - t.life / t.max;
      const X = sx(t.x + t.dx * p), Y = sy(t.y) - p * ts * 0.9 - ts * 0.3;
      ctx.globalAlpha = Math.min(1, t.life / t.max * 2);
      ctx.font = `bold ${Math.round(ts * (t.big ? 0.42 : 0.3))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(t.t, X, Y);
      ctx.fillStyle = t.c; ctx.fillText(t.t, X, Y);
    }
    ctx.globalAlpha = 1;
    for (let i = R.popups.length - 1; i >= 0; i--) {
      const p = R.popups[i]; p.life -= dt;
      if (p.life <= 0) { R.popups.splice(i, 1); continue; }
      const q = 1 - p.life / p.max;
      const sc = q < 0.15 ? 0.6 + q / 0.15 * 0.6 : 1.2 - Math.min(0.2, q - 0.15);
      const X = sx(p.x), Y = sy(p.y) - ts * (0.9 + q * 0.6);
      ctx.globalAlpha = Math.min(1, p.life / 0.4);
      ctx.font = `900 ${Math.round(ts * 0.42 * sc)}px "Noto Serif TC", "Songti TC", Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,15,0,0.9)'; ctx.strokeText(p.t + '！', X, Y);
      ctx.fillStyle = '#ffd860'; ctx.fillText(p.t + '！', X, Y);
    }
    ctx.globalAlpha = 1;
    for (const id in R.flash) { R.flash[id] -= dt; if (R.flash[id] <= 0) delete R.flash[id]; }
    if (ui.hover && G.inb(st, ui.hover.x, ui.hover.y) && m.seen[ui.hover.y * m.w + ui.hover.x]) tileRect(ui.hover.x, ui.hover.y, null, 'rgba(255,255,255,0.5)', 1.5, 1);
    ctx.restore();

    const px = sx(pa.x), py = sy(pa.y);
    const vg = ctx.createRadialGradient(px, py, ts * 4, px, py, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = Pl.tint; ctx.fillRect(0, 0, W, H);
    if (R.hurt > 0) {
      R.hurt -= dt;
      const hg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      hg.addColorStop(0, 'rgba(160,0,0,0)'); hg.addColorStop(1, `rgba(160,0,0,${Math.max(0, R.hurt) * 0.7})`);
      ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);
    }
    if (P.hp * 3 < P.mhp && !P.dead) {
      const hg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
      hg.addColorStop(0, 'rgba(120,0,0,0)'); hg.addColorStop(1, `rgba(120,0,0,${0.25 + 0.1 * Math.sin(time * 4)})`);
      ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);
    }
    drawMinimap(st, vis, !!ui.showMap);
  };

  // ================================================================ lighting
  let lcv = null, lctx = null;
  const DARK = { crypt: 0.68, mire: 0.6, forge: 0.55, glacier: 0.46, fungal: 0.66, storm: 0.58, void: 0.72 };
  const TLIGHT = {};
  function drawLighting(st, vis, XA, XB, YA, YB, pa, vr, dt) {
    if (!lcv) { lcv = document.createElement('canvas'); lctx = lcv.getContext('2d'); }
    if (lcv.width !== cv.width || lcv.height !== cv.height) { lcv.width = cv.width; lcv.height = cv.height; }
    const T2 = G.T;
    if (!TLIGHT[T2.FIRE]) { TLIGHT[T2.FIRE] = ['#ff7a2a', 2.2, 0.9]; TLIGHT[T2.LAVA] = ['#ff5a1a', 1.8, 0.8]; TLIGHT[T2.STAIRS] = ['#f2d256', 1.6, 0.7]; TLIGHT[T2.PORTAL] = ['#b080ff', 2.0, 0.8]; TLIGHT[T2.CRYSTAL] = ['#80d0ff', 1.4, 0.5]; }
    const ts = R.ts, m = st.map;
    const lights = [];
    const flick = 1 + Math.sin(time * 13) * 0.02 + Math.sin(time * 7.3) * 0.025;
    lights.push([pa.x, pa.y, (vr + 1.5) * flick, 1, '#ffb060', 0.12]);
    for (let y = YA; y <= YB; y++) for (let x = XA; x <= XB; x++) {
      const i = y * m.w + x;
      if (!vis[i]) continue;
      const L = TLIGHT[m.t[i]];
      if (L && lights.length < 90) lights.push([x, y, L[1] * (m.t[i] === T2.FIRE ? 1 + Math.sin(time * 11 + x) * 0.08 : 1), L[2], L[0], 0.16]);
    }
    for (const e of st.ents) {
      if (e.dead || !vis[e.y * m.w + e.x]) continue;
      const a = R.anim[e.id] || e;
      if (e.kind === 'obj') {
        if (e.type === 'brazier') lights.push([a.x, a.y, 3 * flick, 1, '#ff9040', 0.2]);
        else if (e.type === 'beacon') lights.push([a.x, a.y, (e.lit ? 4.4 : 0.9) * flick, e.lit ? 1 : 0.4, '#ffa040', e.lit ? 0.22 : 0.05]);
        else if (e.type === 'wardstone') lights.push([a.x, a.y, 1.4, 0.6, '#c890ff', 0.16]);
        else if (e.type === 'tesla' && !e.cd) lights.push([a.x, a.y, 1.8, 0.7, '#f4e870', 0.15]);
        else if ((e.type === 'fountain' || e.type === 'shrine') && !e.used) lights.push([a.x, a.y, 2, 0.7, e.type === 'fountain' ? '#80c0ff' : '#9ae4ff', 0.15]);
        else if (e.type === 'chest') lights.push([a.x, a.y, 1.3, 0.5, '#e8b850', 0.1]);
        else if (e.type === 'npc') lights.push([a.x, a.y, 2.2, 0.8, (G.NPCS[e.npc] || {}).color || '#e8d8b0', 0.14]);
        continue;
      }
      const em = EMISSIVE[e.type];
      if (em) lights.push([a.x, a.y, 1.6, 0.7, em, 0.14]);
      if (e.burn) lights.push([a.x, a.y, 1.5, 0.7, '#ff8a2a', 0.15]);
    }
    for (const g of st.ground) if (g.item.rarity >= 1 && vis[g.y * m.w + g.x]) lights.push([g.x, g.y, 1.2, 0.6, G.RCOL[g.item.rarity], 0.15]);
    for (const tr of st.traps) lights.push([tr.x, tr.y, 0.9, 0.4, '#80c0ff', 0.1]);
    for (let i = R.lights.length - 1; i >= 0; i--) {
      const l = R.lights[i]; l.life -= dt;
      if (l.life <= 0) { R.lights.splice(i, 1); continue; }
      const k = l.life / l.max;
      lights.push([l.x, l.y, l.r * (0.6 + 0.4 * k), k, l.c, 0.3 * k]);
    }
    const zd = G.zoneOf && G.zoneOf(st);
    const dark = (st.story && st.story.inHub) ? 0.28 : Math.min(0.94, (DARK[st.biome] || 0.6) + Math.min(0.08, st.depth * 0.004) + (st.mutators.indexOf('dark') >= 0 ? 0.18 : 0) + (zd ? 0.06 + (zd.dark ? 0.1 : 0) + (st.lamp && st.lamp.oil <= 0 ? 0.08 : 0) : 0));
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, W, H);
    lctx.fillStyle = `rgba(4,3,8,${dark})`; lctx.fillRect(0, 0, W, H);
    lctx.globalCompositeOperation = 'destination-out';
    for (const [x, y, r, inten] of lights) {
      const X = sx(x), Y = sy(y), rr = r * ts;
      const g = lctx.createRadialGradient(X, Y, 0, X, Y, rr);
      g.addColorStop(0, `rgba(0,0,0,${Math.min(1, inten)})`); g.addColorStop(0.55, `rgba(0,0,0,${Math.min(1, inten) * 0.55})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.fillRect(X - rr, Y - rr, rr * 2, rr * 2);
    }
    ctx.drawImage(lcv, 0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, r, , col, ca] of lights) {
      if (!ca) continue;
      const X = sx(x), Y = sy(y), rr = r * ts * 0.8;
      const g = ctx.createRadialGradient(X, Y, 0, X, Y, rr);
      g.addColorStop(0, hexA(col, ca)); g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g; ctx.fillRect(X - rr, Y - rr, rr * 2, rr * 2);
    }
    ctx.restore();
    // grim vignette, and a heartbeat of red when near death
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    const Pp = G.P(st), low = Pp.mhp ? Pp.hp / Pp.mhp : 1;
    if (low < 0.35 && !Pp.dead) {
      const beat = Math.pow(Math.max(0, Math.sin(time * (low < 0.2 ? 7 : 4.5))), 6);
      const rg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.22, W / 2, H / 2, Math.max(W, H) * 0.7);
      rg.addColorStop(0, 'rgba(120,0,0,0)'); rg.addColorStop(1, `rgba(150,0,10,${(0.25 + 0.35 * beat) * (1 - low / 0.35 * 0.5)})`);
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }
    // dread: the edges of the world go purple, then start to move
    const dr = zd ? (st.dread || 0) / 100 : 0;
    if (dr > 0.2) {
      const k = (dr - 0.2) / 0.8, br = 0.5 + 0.5 * Math.sin(time * (1.2 + k * 2));
      const dg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.36 - 0.12 * k), W / 2, H / 2, Math.max(W, H) * 0.7);
      dg.addColorStop(0, 'rgba(40,0,60,0)'); dg.addColorStop(1, `rgba(${40 + 60 * k},0,${60 + 30 * k},${0.15 + 0.35 * k * (0.7 + 0.3 * br)})`);
      ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
      if (dr >= 0.75) {
        R.eyesT = (R.eyesT || 0) - dt;
        if (R.eyesT <= 0) { R.eyesT = 0.6 + Math.random() * 2.5; R.eyes = { x: Math.random() < 0.5 ? W * (0.05 + Math.random() * 0.15) : W * (0.8 + Math.random() * 0.15), y: H * (0.15 + Math.random() * 0.7), life: 0.5 + Math.random() * 0.6 }; }
        const ey = R.eyes;
        if (ey && ey.life > 0) {
          ey.life -= dt;
          const al = Math.min(1, ey.life * 2) * 0.7;
          for (const ox of [-7, 7]) { ctx.fillStyle = `rgba(255,${60 + Math.random() * 40},90,${al})`; ctx.beginPath(); ctx.ellipse(ey.x + ox, ey.y, 3.5, 2, 0, 0, 7); ctx.fill(); }
        }
      }
    }
    if (st.collapse) { const g2 = ctx.createLinearGradient(0, 0, 0, H); g2.addColorStop(0, 'rgba(120,40,20,0.18)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H); }
  }

  function drawMinimap(st, vis, big) {
    const m = st.map, P = G.P(st);
    const cs = big ? Math.floor(Math.min((W - 30) / m.w, (H - 80) / m.h)) : (R.mobile ? 2 : 3);
    const mw = m.w * cs, mh = m.h * cs;
    const ox = big ? (W - mw) / 2 : W - mw - 12, oy = big ? (H - mh) / 2 : 12;
    if (R.mobile && !big) { R.mm = null; }
    ctx.fillStyle = big ? 'rgba(5,4,8,0.92)' : 'rgba(5,4,8,0.6)';
    ctx.fillRect(ox - 4, oy - 4, mw + 8, mh + 8);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const i = y * m.w + x;
      if (!m.seen[i]) continue;
      const t = m.t[i];
      let c = '#3a3440';
      if (t === T.WALL || t === T.STONE || t === T.CRACKED) c = '#6a6070';
      else if (t === T.WATER) c = '#2a5a8a'; else if (t === T.CHASM) c = '#000000'; else if (t === T.STAIRS) c = '#f2d256';
      else if (t === T.FIRE || t === T.LAVA) c = '#ff6a2a'; else if (t === T.GRASS) c = '#3a5024'; else if (t === T.ICE) c = '#8ec4dc';
      else if (t === T.PORTAL) c = '#b080ff'; else if (t === T.METAL) c = '#5a6270';
      if (!vis[i] && t !== T.STAIRS) c = shade(c);
      ctx.fillStyle = c; ctx.fillRect(ox + x * cs, oy + y * cs, cs, cs);
    }
    for (const e of st.ents) {
      if (e.dead || e.kind === 'player') continue;
      const i = e.y * m.w + e.x;
      if (e.kind === 'obj' && m.seen[i] && G.edef(e).interact && !e.used) { ctx.fillStyle = G.edef(e).color; ctx.fillRect(ox + e.x * cs - 1, oy + e.y * cs - 1, cs + 2, cs + 2); }
      else if (e.kind === 'enemy' && vis[i]) { ctx.fillStyle = e.charm > 0 ? '#ff90d0' : '#ff4040'; ctx.fillRect(ox + e.x * cs, oy + e.y * cs, cs, cs); }
      else if (e.kind === 'ally') { ctx.fillStyle = '#60e090'; ctx.fillRect(ox + e.x * cs, oy + e.y * cs, cs, cs); }
    }
    for (const g of st.ground) if (m.seen[g.y * m.w + g.x]) { ctx.fillStyle = G.itemColor(g.item); ctx.fillRect(ox + g.x * cs, oy + g.y * cs, cs, cs); }
    ctx.fillStyle = '#fff'; ctx.fillRect(ox + P.x * cs - 1, oy + P.y * cs - 1, cs + 2, cs + 2);
    if (big) { ctx.fillStyle = '#c8c0d0'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('地圖（按 M 關閉）', W / 2, oy - 14); }
  }
  function shade(c) {
    const h = c.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16) * 0.55, g = parseInt(h.slice(2, 4), 16) * 0.55, b = parseInt(h.slice(4, 6), 16) * 0.55;
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
})();
