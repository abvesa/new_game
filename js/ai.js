'use strict';
(function () {
  const T = G.T, D = G.DIRS8;

  G.distMap = function (st, tx, ty) {
    const m = st.map, dist = new Int32Array(m.w * m.h).fill(9999);
    if (!G.inb(st, tx, ty)) return dist;
    const q = [ty * m.w + tx]; dist[q[0]] = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const i = q[qi], x = i % m.w, y = (i / m.w) | 0;
      for (const [dx, dy] of D) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
        const k = ny * m.w + nx, t = m.t[k];
        if (dist[k] !== 9999 || G.blocksT(t) || t === T.CHASM || t === T.LAVA) continue;
        dist[k] = dist[i] + 1; q.push(k);
      }
    }
    return dist;
  };
  const dAt = (st, ctx, x, y) => G.inb(st, x, y) ? ctx.dist[y * st.map.w + x] : 9999;

  function canStep(st, e, d, x, y) {
    if (!G.walkable(st, x, y, e)) return false;
    if (G.entAt(st, x, y)) return false;
    const t = G.tile(st, x, y);
    const fly = G.isFlying(st, e);
    if (t === T.FIRE && !G.fireImmune(st, e)) return false;
    if (t === T.WEB && !d.webImmune) return false;
    if ((t === T.SPIKES || t === T.BRAMBLE) && !fly) return false;
    if (t === T.PORTAL || t === T.VENT) return false;
    if (G.cloudAt(st, x, y) === 1 && !d.deathGas && d.ai !== 'summoner') return false;
    return true;
  }
  function moves(st, e, d) {
    if (e.root > 0 || d.stationary) return 0;
    let n = d.speed || 1;
    if (G.hasEl(e, 'swift') || st.mutators.indexOf('swift') >= 0) n = Math.max(n, 2);
    if (d.rage && e.hp * 2 <= e.mhp) n = Math.max(n, 2);
    return n;
  }
  function stepBy(st, e, d, score) {
    let best = null, bs = score(e.x, e.y);
    for (let k = 0; k < 8; k++) {
      const nx = e.x + D[k][0], ny = e.y + D[k][1];
      if (!canStep(st, e, d, nx, ny)) continue;
      const sc = score(nx, ny) + (k & 1 ? 0.01 : 0);
      if (sc < bs - 1e-6) { bs = sc; best = [nx, ny]; }
    }
    if (!best) return false;
    G.stepTo(st, e, best[0], best[1], { by: 'env' }, false);
    return !e.dead;
  }
  G.eDmg = function (st, e, base) {
    const d = G.edef(e);
    let n = base + (st.mutators.indexOf('frenzy') >= 0 ? 1 : 0) + (G.hasEl(e, 'enraged') ? 1 : 0) + (G.hasEl(e, 'frenzied') ? 2 : 0) + (e.bonusDmg || 0);
    if (st.ents.some((o) => o !== e && !o.dead && o.kind === 'enemy' && G.hasEl(o, 'commander') && G.cheb(o.x, o.y, e.x, e.y) <= 3)) n += 1;
    n = G.scaleE(st, n);
    if (d.rage) n += Math.floor((e.mhp - e.hp) / Math.max(2, Math.round(2 * G.ws(st))));
    if (d.boss && st.enrageAt && st.turn >= st.enrageAt) n += 1 + Math.floor((st.turn - st.enrageAt) / 4);
    return n;
  };

  function patternOffs(pattern, dir) {
    if (pattern === 'arc') return [D[G.rot(dir, -1)], D[dir], D[G.rot(dir, 1)]].map((a) => [a[0], a[1]]);
    if (pattern === 'ring') return D.map((a) => [a[0], a[1]]);
    return [[D[dir][0], D[dir][1]]];
  }
  function tryMelee(st, e, d, Tg, dmg, pattern) {
    if (!Tg || G.cheb(e.x, e.y, Tg.x, Tg.y) !== 1) return false;
    const dir = G.dirOf(Tg.x - e.x, Tg.y - e.y);
    e.intent = { k: 'tiles', offs: patternOffs(pattern || d.pattern || 'single', dir), dmg: G.eDmg(st, e, dmg != null ? dmg : d.dmg), dir, fx: d.fx };
    e.face = dir;
    return true;
  }
  // direction from (x,y) along which a projectile would reach the target
  function lineTo(st, e, x, y, range, allowDiag, Tg) {
    if (!Tg) return -1;
    const adx = Math.abs(Tg.x - x), ady = Math.abs(Tg.y - y);
    if (!(adx === 0 || ady === 0 || adx === ady)) return -1;
    if (!allowDiag && adx && ady) return -1;
    const dist = Math.max(adx, ady);
    if (dist > range || dist < 1) return -1;
    const dir = G.dirOf(Tg.x - x, Tg.y - y), dx = D[dir][0], dy = D[dir][1];
    let cx = x, cy = y;
    for (let i = 1; i < dist; i++) {
      cx += dx; cy += dy;
      if (G.blocksAt(st, cx, cy)) return -1;
      const o = G.entAt(st, cx, cy);
      if (o && o !== e) return -1;
    }
    return dir;
  }
  function summonAround(st, e, type, n) {
    if (st.ents.length > 50) return 0;
    const spots = [];
    for (const [dx, dy] of D) {
      const x = e.x + dx, y = e.y + dy;
      if (G.walkable(st, x, y, null) && !G.entAt(st, x, y) && G.tile(st, x, y) !== T.FIRE) spots.push([x, y]);
    }
    G.shuffle(st, spots);
    let c = 0;
    for (const s of spots.slice(0, n)) {
      const m = G.mkEnemy(st, st, type, s[0], s[1], { awake: true, pack: e.pack });
      if (e.charm > 0) m.charm = e.charm;
      G.emit('summon', { x: s[0], y: s[1] });
      c++;
    }
    return c;
  }
  function keepAway(st, e, d, ctx, want) {
    const Tg = ctx.T;
    const n = moves(st, e, d);
    for (let i = 0; i < n; i++) {
      stepBy(st, e, d, (x, y) => {
        const c = G.cheb(x, y, Tg.x, Tg.y), pd = dAt(st, ctx, x, y);
        return Math.abs(c - want) * 2 + (pd >= 9999 ? 50 : 0) + (c <= 1 ? 6 : 0);
      });
    }
  }
  const approach = (st, e, d, ctx) => stepBy(st, e, d, (x, y) => dAt(st, ctx, x, y));

  // ================================================================ behaviours
  const AI = G.AI = {};
  AI.melee = function (st, e, d, ctx) {
    if (tryMelee(st, e, d, ctx.T)) return;
    const n = moves(st, e, d);
    for (let i = 0; i < n; i++) {
      if (!approach(st, e, d, ctx)) break;
      if (tryMelee(st, e, d, ctx.T)) return;
    }
  };
  AI.ranged = function (st, e, d, ctx) {
    const Tg = ctx.T;
    const decl = () => {
      const dir = lineTo(st, e, e.x, e.y, d.range, true, Tg);
      if (dir < 0) return false;
      e.intent = { k: 'line', dir, range: d.range, dmg: G.eDmg(st, e, d.dmg), fx: d.fx };
      e.face = dir;
      return true;
    };
    if (G.cheb(e.x, e.y, Tg.x, Tg.y) > 1 && decl()) return;
    const n = moves(st, e, d);
    for (let i = 0; i < n; i++) {
      const moved = stepBy(st, e, d, (x, y) => {
        const c = G.cheb(x, y, Tg.x, Tg.y);
        let sc = Math.min(dAt(st, ctx, x, y), 30);
        if (c >= 2 && lineTo(st, e, x, y, d.range, true, Tg) >= 0) sc -= 100;
        if (c <= 1) sc += 8; else if (c === 2) sc += 2;
        return sc;
      });
      if (!moved) break;
      if (decl()) return;
    }
    if (!e.intent && G.cheb(e.x, e.y, Tg.x, Tg.y) === 1) decl();
  };
  AI.charger = function (st, e, d, ctx) {
    const Tg = ctx.T;
    const decl = () => {
      const dir = lineTo(st, e, e.x, e.y, d.range, false, Tg);
      if (dir < 0) return false;
      e.intent = { k: 'charge', dir, range: 14, dmg: G.eDmg(st, e, d.dmg) };
      e.face = dir;
      return true;
    };
    if (decl()) return;
    const n = moves(st, e, d);
    for (let i = 0; i < n; i++) {
      const moved = stepBy(st, e, d, (x, y) => {
        const al = Math.min(Math.abs(Tg.x - x), Math.abs(Tg.y - y));
        let sc = al * 3 + Math.min(dAt(st, ctx, x, y), 30) * 0.5;
        if (lineTo(st, e, x, y, d.range, false, Tg) >= 0) sc -= 100;
        return sc;
      });
      if (!moved) break;
      if (decl()) return;
    }
  };
  AI.bomber = function (st, e, d, ctx) {
    const Tg = ctx.T;
    const decl = () => {
      if (G.cheb(e.x, e.y, Tg.x, Tg.y) > 1) return false;
      e.intent = { k: 'tiles', offs: patternOffs('ring', 0), dmg: G.eDmg(st, e, d.dmg), self: true };
      return true;
    };
    if (decl()) return;
    const n = moves(st, e, d);
    for (let i = 0; i < n; i++) { if (!approach(st, e, d, ctx)) break; if (decl()) return; }
  };
  AI.lobber = function (st, e, d, ctx) {
    const Tg = ctx.T;
    const ok = (x, y) => { const c = G.cheb(x, y, Tg.x, Tg.y); return c >= 2 && c <= d.range && G.los(st, x, y, Tg.x, Tg.y); };
    const decl = () => {
      if (!ok(e.x, e.y)) return false;
      e.intent = { k: 'lob', tiles: [[Tg.x, Tg.y]], dmg: G.eDmg(st, e, d.dmg), fx: d.fx };
      e.face = G.snapDir(Tg.x - e.x, Tg.y - e.y);
      return true;
    };
    if (decl()) return;
    const n = moves(st, e, d);
    for (let i = 0; i < n; i++) {
      const moved = stepBy(st, e, d, (x, y) => Math.min(dAt(st, ctx, x, y), 30) * 0.5 + (ok(x, y) ? -100 : 0) + (G.cheb(x, y, Tg.x, Tg.y) <= 1 ? 8 : 0));
      if (!moved) break;
      if (decl()) return;
    }
  };
  AI.mortar = function (st, e, d, ctx) {
    const Tg = ctx.T;
    const ok = (x, y) => { const c = G.cheb(x, y, Tg.x, Tg.y); return c >= 3 && c <= d.range && G.los(st, x, y, Tg.x, Tg.y); };
    if (ok(e.x, e.y)) {
      const tiles = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) tiles.push([Tg.x + dx, Tg.y + dy]);
      e.intent = { k: 'lob', tiles, dmg: G.eDmg(st, e, d.dmg), delay: 1, fx: 'shell' };
      return;
    }
    const n = moves(st, e, d);
    for (let i = 0; i < n; i++) stepBy(st, e, d, (x, y) => (ok(x, y) ? -100 : 0) + Math.abs(G.cheb(x, y, Tg.x, Tg.y) - 5) + (dAt(st, ctx, x, y) >= 9999 ? 50 : 0));
  };
  AI.caller = function (st, e, d, ctx) {
    const Tg = ctx.T;
    const ok = (x, y) => { const c = G.cheb(x, y, Tg.x, Tg.y); return c >= 2 && c <= d.range && G.los(st, x, y, Tg.x, Tg.y); };
    if (ok(e.x, e.y)) { e.intent = { k: 'lob', tiles: [[Tg.x, Tg.y]], dmg: G.eDmg(st, e, d.dmg), delay: 1, fx: 'lightning' }; return; }
    const n = moves(st, e, d);
    for (let i = 0; i < n; i++) stepBy(st, e, d, (x, y) => (ok(x, y) ? -100 : 0) + Math.abs(G.cheb(x, y, Tg.x, Tg.y) - 4) + (dAt(st, ctx, x, y) >= 9999 ? 50 : 0));
  };
  AI.support = function (st, e, d, ctx) {
    if (e.cd <= 0) {
      const mine = (o) => o.kind === 'enemy' && !o.dead && o !== e && o.awake && !!o.charm === !!e.charm && G.cheb(o.x, o.y, e.x, e.y) <= 6 && G.edef(o).ai !== 'support';
      const allies = st.ents.filter(mine);
      allies.sort((a, b) => a.block - b.block || b.hp - a.hp || a.id - b.id);
      if (allies.length) {
        const a = allies[0];
        a.block += 3; e.cd = d.cd;
        G.emit('shield', { x1: e.x, y1: e.y, x2: a.x, y2: a.y });
        G.emit('text', { x: a.x, y: a.y, t: '+3 護盾', c: '#7ab8ff' });
      }
    }
    keepAway(st, e, d, ctx, 4);
  };
  AI.summoner = function (st, e, d, ctx) {
    if (e.cd <= 0) { if (summonAround(st, e, d.summon, 1)) e.cd = d.cd; }
    if (!d.stationary) keepAway(st, e, d, ctx, 4);
  };
  AI.revenant = function (st, e, d, ctx) {
    if (e.cd <= 0 && st.corpses.length) {
      let best = -1, bd = 99;
      st.corpses.forEach((c, i) => {
        const dd = G.cheb(c.x, c.y, e.x, e.y);
        if (dd <= 6 && dd < bd && G.walkable(st, c.x, c.y, null) && !G.entAt(st, c.x, c.y)) { bd = dd; best = i; }
      });
      if (best >= 0) {
        const c = st.corpses.splice(best, 1)[0];
        G.mkEnemy(st, st, c.type, c.x, c.y, { awake: true, pack: e.pack, hp: Math.max(1, Math.ceil((G.ENEMIES[c.type] || G.ENEMIES.ghoul).hp / 2)) });
        G.emit('summon', { x: c.x, y: c.y, c: '#a0f0d0' });
        G.emit('zap', { x1: e.x, y1: e.y, x2: c.x, y2: c.y, c: '#a0f0d0' });
        G.log(st, `${G.ename(e)} 喚醒了一具屍體！`, 'warn');
        e.cd = d.cd;
      }
    }
    keepAway(st, e, d, ctx, 4);
  };
  AI.totem = function (st, e, d, ctx) {
    if (G.cheb(e.x, e.y, ctx.T.x, ctx.T.y) > 8) return;
    const dirs = (e.step % 2 === 0) ? [0, 2, 4, 6] : [1, 3, 5, 7];
    e.step++;
    e.intent = { k: 'multi', dirs, range: d.range, dmg: G.eDmg(st, e, d.dmg), pierce: false };
  };
  AI.stalker = function (st, e, d, ctx) {
    const Tg = ctx.T;
    if (e.cd <= 0 && G.cheb(e.x, e.y, Tg.x, Tg.y) <= 8 && e.root <= 0) {
      const spots = [];
      for (const [dx, dy] of D) { const x = Tg.x + dx, y = Tg.y + dy; if (canStep(st, e, d, x, y)) spots.push([x, y]); }
      if (spots.length) {
        const s = G.pick(st, spots);
        G.emit('blink', { x0: e.x, y0: e.y, x1: s[0], y1: s[1], c: '#a07ad0' });
        e.x = s[0]; e.y = s[1];
        G.enterTile(st, e, { by: 'env' }, false, -1);
        e.cd = d.cd;
        if (!e.dead) tryMelee(st, e, d, Tg);
        return;
      }
    }
    AI.melee(st, e, d, ctx);
  };
  AI.yeti = function (st, e, d, ctx) {
    e.step++;
    if (tryMelee(st, e, d, ctx.T, d.dmg, 'ring')) return;
    if (e.step % 2 === 0) { approach(st, e, d, ctx); tryMelee(st, e, d, ctx.T, d.dmg, 'ring'); }
  };
  AI.magnet = function (st, e, d, ctx) {
    const Tg = ctx.T;
    if (tryMelee(st, e, d, Tg)) return;
    const c = G.cheb(e.x, e.y, Tg.x, Tg.y);
    if (c <= 5 && G.los(st, e.x, e.y, Tg.x, Tg.y)) { e.intent = { k: 'pull', r: 4 }; return; }
    AI.melee(st, e, d, ctx);
  };
  AI.gargoyle = function (st, e, d, ctx) {
    if (e.statue) { e.statue = false; G.emit('text', { x: e.x, y: e.y, t: '甦醒', c: '#d0d0d8' }); }
    AI.melee(st, e, Object.assign({}, d, { speed: 2 }), ctx);
  };
  AI.doppel = function (st, e, d) {
    const P = G.P(st);
    const md = st.lastMoveDir;
    if (md != null && md >= 0 && e.root <= 0) {
      const rd = G.rot(md, 4), nx = e.x + D[rd][0], ny = e.y + D[rd][1];
      if (!G.blocksAt(st, nx, ny) && !G.entAt(st, nx, ny)) G.stepTo(st, e, nx, ny, { by: 'player' }, false);
    }
    if (!e.dead) tryMelee(st, e, d, P);
  };

  // ================================================================ bosses
  const phase2 = (e) => e.hp * 2 <= e.mhp;
  AI.regent = function (st, e, d, ctx) {
    const Tg = ctx.T, step = e.step % 3; e.step++;
    const cross = (all) => ({ k: 'multi', dirs: all ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 4, 6], range: 5, dmg: G.eDmg(st, e, 3), pierce: true });
    if (step === 0) { e.intent = cross(phase2(e)); return; }
    if (step === 1) { summonAround(st, e, 'bonelet', phase2(e) ? 3 : 2); approach(st, e, d, ctx); return; }
    for (let i = 0; i < 2; i++) { if (G.cheb(e.x, e.y, Tg.x, Tg.y) <= 1) break; approach(st, e, d, ctx); }
    if (!tryMelee(st, e, d, Tg, 4, 'arc')) e.intent = cross(false);
  };
  AI.patriarch = function (st, e, d, ctx) {
    // 灰燼宗主：灰燼審判（3x3 火雨 + 十字延伸）→ 召喚狂信者並逼近 → 橫掃或十字灰焰
    const Tg = ctx.T, step = e.step % 3; e.step++;
    if (step === 0) {
      const tiles = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) tiles.push([Tg.x + dx, Tg.y + dy]);
      if (phase2(e)) for (const [dx, dy] of G.DIRS4) tiles.push([Tg.x + dx * 2, Tg.y + dy * 2]);
      e.intent = { k: 'lob', tiles, dmg: G.eDmg(st, e, 3), fx: 'fire' };
      return;
    }
    if (step === 1) { summonAround(st, e, 'zealot', phase2(e) ? 3 : 2); approach(st, e, d, ctx); return; }
    for (let i = 0; i < 2; i++) { if (G.cheb(e.x, e.y, Tg.x, Tg.y) <= 1) break; approach(st, e, d, ctx); }
    if (!tryMelee(st, e, d, Tg, 4, 'arc')) e.intent = { k: 'multi', dirs: phase2(e) ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 4, 6], range: 6, dmg: G.eDmg(st, e, 3), pierce: true, fx: 'fire' };
  };
  AI.eye = function (st, e, d, ctx) {
    const Tg = ctx.T, step = e.step % 3; e.step++;
    if (step === 0) {
      const dir = G.snapDir(Tg.x - e.x, Tg.y - e.y);
      const ks = phase2(e) ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
      e.intent = { k: 'multi', dirs: ks.map((k) => G.rot(dir, k)), range: 14, dmg: G.eDmg(st, e, 3), pierce: true };
      return;
    }
    if (step === 1) {
      const tiles = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) tiles.push([Tg.x + dx, Tg.y + dy]);
      e.intent = { k: 'lob', tiles, dmg: G.eDmg(st, e, 2), fx: 'fire' };
      summonAround(st, e, 'imp', phase2(e) ? 2 : 1);
      return;
    }
    const spots = [];
    for (let y = 1; y < st.map.h - 1; y++) for (let x = 1; x < st.map.w - 1; x++) {
      const c = G.cheb(x, y, Tg.x, Tg.y);
      if (c < 4 || c > 8 || G.blocksAt(st, x, y) || G.entAt(st, x, y)) continue;
      if (!G.los(st, x, y, Tg.x, Tg.y)) continue;
      spots.push([x, y]);
    }
    if (spots.length) {
      const s = G.pick(st, spots);
      G.emit('blink', { x0: e.x, y0: e.y, x1: s[0], y1: s[1], c: '#ff5f70' });
      e.x = s[0]; e.y = s[1];
    }
  };
  AI.mother = function (st, e, d, ctx) {
    const Tg = ctx.T, step = e.step % 3; e.step++;
    if (step === 0) {
      const tiles = [[Tg.x, Tg.y]];
      for (const [dx, dy] of G.DIRS4) { tiles.push([Tg.x + dx, Tg.y + dy]); if (phase2(e)) tiles.push([Tg.x + dx * 2, Tg.y + dy * 2]); }
      e.intent = { k: 'lob', tiles, dmg: G.eDmg(st, e, 3), fx: 'water' };
      return;
    }
    if (step === 1) { summonAround(st, e, phase2(e) ? 'slime' : 'slimelet', 2); approach(st, e, d, ctx); return; }
    for (let i = 0; i < 2; i++) { if (G.cheb(e.x, e.y, Tg.x, Tg.y) <= 1) break; approach(st, e, d, ctx); }
    if (!tryMelee(st, e, d, Tg, 3, 'ring')) e.intent = { k: 'lob', tiles: [[Tg.x, Tg.y]], dmg: G.eDmg(st, e, 3), fx: 'water' };
  };
  AI.colossus = function (st, e, d, ctx) {
    const Tg = ctx.T, step = e.step % 3; e.step++;
    if (step === 0) {
      if (tryMelee(st, e, d, Tg, 4, 'ring')) return;
      const dir = lineTo(st, e, e.x, e.y, 10, false, Tg);
      if (dir >= 0) { e.intent = { k: 'charge', dir, range: 14, dmg: G.eDmg(st, e, 4), trail: 'fire' }; e.face = dir; return; }
      for (let i = 0; i < 2; i++) approach(st, e, d, ctx);
      if (!tryMelee(st, e, d, Tg, 4, 'ring')) e.intent = { k: 'lob', tiles: [[Tg.x, Tg.y]], dmg: G.eDmg(st, e, 3), fx: 'fire' };
      return;
    }
    if (step === 1) {
      const tiles = [[Tg.x, Tg.y]];
      const ring = phase2(e) ? [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2]] : [[2, 0], [-2, 0], [0, 2], [0, -2]];
      for (const [dx, dy] of ring) tiles.push([Tg.x + dx, Tg.y + dy]);
      e.intent = { k: 'lob', tiles, dmg: G.eDmg(st, e, 3), fx: 'lava' };
      return;
    }
    summonAround(st, e, 'imp', phase2(e) ? 2 : 1);
    approach(st, e, d, ctx);
  };
  AI.tempest = function (st, e, d, ctx) {
    const Tg = ctx.T, step = e.step % 3; e.step++;
    if (step === 0) {
      const tiles = [[Tg.x, Tg.y]];
      for (const k of [1, 3, 5, 7]) tiles.push([Tg.x + D[k][0], Tg.y + D[k][1]]);
      e.intent = { k: 'lob', tiles, dmg: G.eDmg(st, e, 3), delay: 1, fx: 'lightning' };
      return;
    }
    if (step === 1) { e.intent = { k: 'pull', r: 6 }; return; }
    e.intent = { k: 'multi', dirs: phase2(e) ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 4, 6], range: 8, dmg: G.eDmg(st, e, 3), pierce: true };
  };

  // ================================================================ targets, phase & execution
  function pickTarget(st, e) {
    if (e.charm > 0) {
      let best = null, bd = 99;
      for (const o of st.ents) {
        if (o.dead || o === e || o.kind !== 'enemy' || o.charm > 0) continue;
        const dd = G.cheb(o.x, o.y, e.x, e.y);
        if (dd < bd || (dd === bd && o.id < best.id)) { bd = dd; best = o; }
      }
      return best;
    }
    const P = G.P(st);
    let best = P, bd = G.cheb(e.x, e.y, P.x, P.y);
    for (const o of st.ents) {
      if (o.dead || !(o.kind === 'ally' || (o.kind === 'enemy' && o.charm > 0))) continue;
      let dd = G.cheb(e.x, e.y, o.x, o.y);
      if (o.type === 'decoy') dd -= 4;
      if (dd < bd) { bd = dd; best = o; }
    }
    return best;
  }
  G.pickTarget = pickTarget;

  G.enemyPhase = function (st) {
    const P = G.P(st);
    const cache = {};
    const ctxFor = (Tg) => {
      const key = Tg.id + ':' + Tg.x + ',' + Tg.y;
      if (!cache[key]) cache[key] = G.distMap(st, Tg.x, Tg.y);
      return { T: Tg, dist: cache[key] };
    };
    for (const e of st.ents) if (e.kind === 'enemy') e.ward = 0;
    const list = st.ents.filter((e) => e.kind === 'enemy' && !e.dead && e.awake);
    for (const e of list) {
      if (e.dead || P.dead) continue;
      if (G.cheb(e.x, e.y, P.x, P.y) > 20 && !e.intent) continue;
      const Tg = pickTarget(st, e);
      G.emit('stage', { id: e.id, x: e.x, y: e.y });
      G.enemyAct(st, e, Tg ? ctxFor(Tg) : null);
      if (e.dead) continue;
      if (G.edef(e).boss) G.bossPursuit(st, e, Tg);
      if (Tg && !e.intent && G.dirOf(Tg.x - e.x, Tg.y - e.y) >= 0 && !G.edef(e).shield) e.face = G.snapDir(Tg.x - e.x, Tg.y - e.y);
      if (Tg && G.edef(e).shield && !e.intent) e.face = G.snapDir(Tg.x - e.x, Tg.y - e.y);
      // elite end-of-turn effects
      e.etick = (e.etick || 0) + 1;
      if (Tg && !P.dead) G.eliteTick(st, e, Tg);
      if (G.hasEl(e, 'toxic')) for (const [dx, dy] of D) { const o = G.entAt(st, e.x + dx, e.y + dy); if (o && (o.kind === 'player' || o.kind === 'ally')) G.applyPoison(st, o, 1, 'env'); }
      if (G.hasEl(e, 'magnetic') && !P.dead && G.cheb(e.x, e.y, P.x, P.y) <= 4 && G.cheb(e.x, e.y, P.x, P.y) > 1 && G.los(st, e.x, e.y, P.x, P.y)) {
        G.emit('zap', { x1: e.x, y1: e.y, x2: P.x, y2: P.y, c: '#98a8c8' });
        G.push(st, P, G.dirOf(e.x - P.x, e.y - P.y), 1, { by: 'enemy', eid: e.id });
      }
    }
  };
  G.enemyAct = function (st, e, ctx) {
    const d = G.edef(e);
    if (G.hasEl(e, 'regen') && e.hp < e.mhp) e.hp++;
    if (d.waterRegen && G.tile(st, e.x, e.y) === T.WATER && e.hp < e.mhp) e.hp++;
    if (G.hasEl(e, 'phasing')) e.phased = !e.phased;
    const tickCharm = () => { if (e.charm > 0) { e.charm--; if (!e.charm) G.emit('text', { x: e.x, y: e.y, t: '清醒', c: '#ffb0d0' }); } };
    if (e.frz > 0) { e.frz--; e.intent = null; if (d.boss && e.frz === 0) e.frostImm = 2; tickCharm(); return; }
    if (e.frostImm > 0) e.frostImm--;
    if (e.daze > 0) { e.daze--; e.intent = null; tickCharm(); return; }
    if (e.intent) {
      const it = e.intent;
      if (it.delay > 0) { it.delay--; tickCharm(); return; }
      e.intent = null;
      G.execIntent(st, e, it);
      if (d.ai === 'gargoyle' && !e.dead) { e.statue = true; G.emit('text', { x: e.x, y: e.y, t: '石化', c: '#c0c0c8' }); }
      if (e.root > 0) e.root--;
      tickCharm();
      return;
    }
    if (e.cd > 0) e.cd--;
    if (!ctx) { tickCharm(); return; }
    const fn = AI[d.ai];
    if (fn) fn(st, e, d, ctx);
    if (e.root > 0) e.root--;
    tickCharm();
  };

  // trace a projectile line (crystals reflect): returns path tiles, end tile, entities hit
  G.traceLine = function (st, x, y, dir, range, self, pierce) {
    let dx = D[dir][0], dy = D[dir][1];
    let cx = x, cy = y, bounces = 0; const path = [], ents = [];
    for (let i = 0; i < range; i++) {
      if (G.blocksAt(st, cx + dx, cy + dy)) {
        if (G.tile(st, cx + dx, cy + dy) === T.CRYSTAL && bounces < 2) { dx = -dx; dy = -dy; bounces++; i--; continue; }
        break;
      }
      cx += dx; cy += dy;
      path.push([cx, cy]);
      const o = G.entAt(st, cx, cy);
      if (o && o !== self) { ents.push(o); if (!pierce) break; }
    }
    return { path, x: cx, y: cy, ents, dir: G.dirOf(dx, dy), bounced: bounces > 0 };
  };

  G.enemyHit = function (st, src, t, dmg, fx, dir) {
    if (!t || t.dead) return;
    if (t.kind === 'obj') { const od = G.edef(t); if (od.tesla) { G.teslaDischarge(st, t); return; } if (!od.hp) return; }
    let n = dmg;
    if (src.charm > 0 && G.leg(st, 'puppeteer')) n *= 2;
    if (t.kind === 'enemy' && G.leg(st, 'mirror')) n *= 2;
    if (t.kind === 'enemy' && t !== src && st.origin === 'trickster') n = Math.ceil(n * 1.5);
    if (src.twisted && t.kind === 'enemy' && t !== src) G.combo(st, 'redirect', t.x, t.y);
    const el = fx === 'fire' ? 'fire' : fx === 'chill' ? 'cold' : fx === 'poison' ? 'poison' : fx === 'lightning' ? 'storm' : null;
    const dealt = G.damage(st, t, n, { by: 'enemy', eid: src.id, kind: 'attack', ox: src.x, oy: src.y, charmed: src.charm > 0, el });
    if (dealt > 0 && G.hasEl(src, 'leeching')) G.heal(st, src, 2);
    const tm = t.kind === 'enemy' && t !== src && !t.dead ? G.ascRank(st, 't_mirror') : 0;
    if (tm >= 2) t.mark = 1;
    if (tm >= 3) G.applyBleed(st, t, 3, 'player');
    if (dealt > 0 && fx === 'drain') G.heal(st, src, 1);
    if (t.dead || t.kind === 'obj') return;
    if (st.mutators.indexOf('bloodmoon') >= 0 && dealt > 0) G.applyBleed(st, t, 2, 'env');
    switch (fx) {
      case 'web': {
        if (!(t.kind === 'player' && G.leg(st, 'unmoving')) && !G.unstoppable(t)) { t.root = Math.max(t.root || 0, 1); G.emit('text', { x: t.x, y: t.y, t: '定身', c: '#d0c0a0' }); }
        const tt = G.tile(st, t.x, t.y);
        if (tt === T.FLOOR || tt === T.GRASS) G.setT(st, t.x, t.y, T.WEB);
        break;
      }
      case 'fire': G.applyBurn(st, t, 'env'); break;
      case 'poison': G.applyPoison(st, t, 2, 'env'); break;
      case 'bleed': G.applyBleed(st, t, 3, 'env'); break;
      case 'chill':
        if (t.kind === 'player') { if (!G.leg(st, 'unmoving')) { t.root = Math.max(t.root || 0, 1); G.emit('text', { x: t.x, y: t.y, t: '凍住', c: '#a0e4ff' }); } }
        else G.applyFreeze(st, t);
        break;
      case 'hook': {
        if (G.immovable(st, t) || dir == null) break;
        const bx = -D[dir][0], by = -D[dir][1];
        while (G.cheb(src.x, src.y, t.x, t.y) > 1 && !t.dead) {
          const nx = t.x + bx, ny = t.y + by;
          if (G.blocksAt(st, nx, ny) || G.entAt(st, nx, ny)) break;
          if (G.stepTo(st, t, nx, ny, { by: 'enemy', eid: src.id }, true)) break;
        }
        break;
      }
      case 'banish': {
        if (G.immovable(st, t) || dir == null) break;
        const bx = D[dir][0], by = D[dir][1];
        let lx = t.x, ly = t.y;
        for (let i = 0; i < 3; i++) { const nx = lx + bx, ny = ly + by; if (G.blocksAt(st, nx, ny) || G.entAt(st, nx, ny)) break; lx = nx; ly = ny; }
        if (lx !== t.x || ly !== t.y) {
          G.emit('blink', { x0: t.x, y0: t.y, x1: lx, y1: ly, c: '#b878ff' });
          t.x = lx; t.y = ly;
          G.enterTile(st, t, { by: src.charm > 0 ? 'player' : 'enemy', eid: src.id }, true, dir);
        }
        break;
      }
    }
  };

  G.execIntent = function (st, e, it) {
    const d = G.edef(e);
    e.twisted = !!it.twisted;
    switch (it.k) {
      case 'tiles': {
        if (it.self) {
          e.exploded = true;
          G.explode(st, e.x, e.y, 1, it.dmg, { by: 'enemy', eid: e.id, kind: 'explosion', noScale: true });
          G.kill(st, e, { by: 'enemy', kind: 'self' });
          return;
        }
        G.emit('eattack', { id: e.id, x: e.x, y: e.y, dir: it.dir });
        for (const [ox, oy] of it.offs) {
          const x = e.x + ox, y = e.y + oy;
          G.emit('slash', { x, y, c: d.color });
          const t = G.entAt(st, x, y);
          if (t && t !== e) G.enemyHit(st, e, t, it.dmg, it.fx, G.dirOf(ox, oy));
        }
        break;
      }
      case 'line': {
        const r = G.traceLine(st, e.x, e.y, it.dir, it.range, e, false);
        G.emit('eproj', { x0: e.x, y0: e.y, x1: r.x, y1: r.y, c: d.color, fx: it.fx, id: e.id });
        if (it.fx === 'chill') for (const [px, py] of r.path) if (G.tile(st, px, py) === T.WATER) G.freezeTile(st, px, py);
        if (r.ents[0]) G.enemyHit(st, e, r.ents[0], it.dmg, it.fx, r.dir);
        break;
      }
      case 'multi': {
        for (const dir of it.dirs) {
          const r = G.traceLine(st, e.x, e.y, dir, it.range, e, it.pierce);
          G.emit('eproj', { x0: e.x, y0: e.y, x1: r.x, y1: r.y, c: d.color, beam: true, id: e.id });
          for (const t of r.ents) G.enemyHit(st, e, t, it.dmg, it.fx, r.dir);
        }
        break;
      }
      case 'charge': {
        const dx = D[it.dir][0], dy = D[it.dir][1];
        const sx = e.x, sy = e.y;
        for (let i = 0; i < it.range; i++) {
          const nx = e.x + dx, ny = e.y + dy;
          if (G.blocksAt(st, nx, ny)) { G.emit('bump', { x: e.x, y: e.y, dir: it.dir }); G.breakTile(st, nx, ny); break; }
          const o = G.entAt(st, nx, ny);
          if (o) { G.enemyHit(st, e, o, it.dmg, null, it.dir); if (!o.dead) G.push(st, o, it.dir, 1, { by: 'enemy', eid: e.id }); break; }
          const ox = e.x, oy = e.y;
          if (G.tile(st, nx, ny) === T.CHASM && !G.isFlying(st, e)) {
            G.combo(st, 'chargefall', nx, ny);
            G.emit('charge', { x0: sx, y0: sy, x1: nx, y1: ny });
            e.x = nx; e.y = ny;
            G.enterTile(st, e, { by: 'player' }, true, it.dir);
            return;
          }
          if (G.stepTo(st, e, nx, ny, { by: 'player' }, true)) { if (it.trail) G.ignite(st, ox, oy, 'env'); break; }
          if (it.trail) G.ignite(st, ox, oy, 'env');
          if (e.dead) return;
        }
        G.emit('charge', { x0: sx, y0: sy, x1: e.x, y1: e.y });
        break;
      }
      case 'lob': {
        const lc = it.fx === 'water' ? '#4ab0a0' : it.fx === 'poison' ? '#a0e040' : it.fx === 'lightning' ? '#f4e870' : it.fx === 'shell' ? '#e0a868' : '#ff8a3a';
        if (it.fx !== 'lightning') G.emit('lob', { x0: e.x, y0: e.y, x1: it.tiles[0][0], y1: it.tiles[0][1], c: lc });
        G.emit('eattack', { id: e.id, x: e.x, y: e.y, dir: G.snapDir(it.tiles[0][0] - e.x, it.tiles[0][1] - e.y) });
        for (const [x, y] of it.tiles) {
          const col = it.fx === 'water' ? '#4ab0a0' : it.fx === 'poison' ? '#a0e040' : it.fx === 'lightning' ? '#f4e870' : it.fx === 'shell' ? '#e0a868' : '#ff8a3a';
          G.emit('boom', { x, y, r: 0, c: col });
          if (it.fx === 'lightning') G.emit('zap', { x1: x, y1: y - 6, x2: x, y2: y, c: '#fff6a0' });
          if (it.fx === 'fire' || it.fx === 'lava') G.ignite(st, x, y, 'env');
          if (it.fx === 'lava' && G.floorLike(G.tile(st, x, y)) && !G.entAt(st, x, y)) G.setT(st, x, y, T.LAVA);
          if (it.fx === 'poison') G.setCloud(st, x, y, 1, 4);
          if (it.fx === 'water') { const t = G.tile(st, x, y); if (t === T.FLOOR || t === T.GRASS || t === T.FIRE || t === T.OIL) G.setT(st, x, y, T.WATER); }
          if (it.fx === 'shell') G.breakTile(st, x, y);
          const t = G.entAt(st, x, y);
          if (t && t !== e) G.enemyHit(st, e, t, it.dmg, (it.fx === 'water' || it.fx === 'shell' || it.fx === 'lava') ? (it.fx === 'lava' ? 'fire' : null) : it.fx);
          if (it.fx === 'lightning' && G.TERR[G.tile(st, x, y)].conduct) G.conduct(st, x, y, new Set(t ? [t.id, e.id] : [e.id]), 1, 'enemy');
        }
        break;
      }
      case 'pull': {
        G.emit('boom', { x: e.x, y: e.y, r: it.r, ring: true, implode: true, c: '#98a8c8' });
        const list = st.ents.filter((o) => !o.dead && o !== e && G.cheb(o.x, o.y, e.x, e.y) <= it.r && G.cheb(o.x, o.y, e.x, e.y) > 1);
        list.sort((a, b) => G.cheb(a.x, a.y, e.x, e.y) - G.cheb(b.x, b.y, e.x, e.y) || a.id - b.id);
        for (const o of list) if (!o.dead) G.push(st, o, G.dirOf(e.x - o.x, e.y - o.y), 1, { by: 'enemy', eid: e.id });
        break;
      }
    }
    e.twisted = false;
  };

  // ================================================================ elite periodic powers
  G.eliteTick = function (st, e, Tg) {
    const P = G.P(st);
    const near = G.cheb(e.x, e.y, Tg.x, Tg.y) <= 8;
    if (G.hasEl(e, 'bombardier') && e.etick % 3 === 0 && near) {
      st.pending.push({ k: 'rock', x: Tg.x, y: Tg.y, r: 0, at: st.turn + 2, dmg: 3 });
      G.emit('zone', { x: Tg.x, y: Tg.y });
      G.emit('text', { x: e.x, y: e.y, t: '炮擊', c: '#e0a868' });
    }
    if (G.hasEl(e, 'desecrator') && e.etick % 3 === 0 && near) {
      G.gasCloud(st, Tg.x, Tg.y, 1, 4);
      G.emit('boom', { x: Tg.x, y: Tg.y, r: 1, small: true, c: '#90d050' });
      G.emit('text', { x: e.x, y: e.y, t: '褻瀆', c: '#a0e060' });
    }
    if (G.hasEl(e, 'necromantic') && e.etick % 4 === 0) {
      const n = st.ents.filter((o) => !o.dead && o.kind === 'enemy' && o.type === 'bonelet').length;
      if (n < 6) summonAround(st, e, 'bonelet', 1);
    }
    if (G.hasEl(e, 'teleporter') && e.etick % 4 === 0 && !e.intent && G.cheb(e.x, e.y, Tg.x, Tg.y) > 1) {
      const spots = G.freeAdj(st, Tg.x, Tg.y, 8).filter(([x, y]) => !G.TERR[G.tile(st, x, y)].hazard);
      if (spots.length) { const s = G.pick(st, spots); G.emit('blink', { x0: e.x, y0: e.y, x1: s[0], y1: s[1], c: '#a07ad0' }); e.x = s[0]; e.y = s[1]; }
    }
    if (G.hasEl(e, 'molten') && e.lastX != null && (e.lastX !== e.x || e.lastY !== e.y)) G.ignite(st, e.lastX, e.lastY, 'env');
    e.lastX = e.x; e.lastY = e.y;
    void P;
  };

  // ================================================================ boss phases
  const PHASE_TERRAIN = { regent: T.SPIKES, eye: T.CHASM, mother: T.WATER, colossus: T.LAVA, tempest: T.METAL };
  const PHASE_ADDS = { regent: ['knight', 'archer', 'revenant'], eye: ['imp', 'voidwalker', 'stalker'], mother: ['slime', 'toad', 'leech'], colossus: ['imp', 'golem', 'mortar'], tempest: ['caller', 'totem', 'jailer'] };
  G.bossPhaseCheck = function (st, e) {
    const ph = e.hp * 3 <= e.mhp ? 3 : e.hp * 3 <= e.mhp * 2 ? 2 : 1;
    if (ph <= (e.phase || 1)) return;
    e.phase = ph;
    G.emit('shake', { n: 16 });
    G.emit('roar', { x: e.x, y: e.y });
    G.emit('text', { x: e.x, y: e.y, t: ph === 3 ? '最終形態' : '第二階段', c: '#ff4040' });
    G.log(st, ph === 3 ? `${G.ename(e)} 陷入狂亂——它的每一擊都伴隨著追擊！` : `${G.ename(e)} 發出怒吼，召來了援軍，戰場開始崩壞！`, 'bad');
    // adds
    const pool = PHASE_ADDS[e.type] || ['ghoul'];
    const n = 1 + ph - 1 + Math.min(2, Math.floor((st.tier || 0) / 2));
    const spots = [];
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = e.x + dx, y = e.y + dy;
      if (G.cheb(x, y, e.x, e.y) < 2 || !G.walkable(st, x, y, null) || G.entAt(st, x, y) || G.TERR[G.tile(st, x, y)].hazard) continue;
      spots.push([x, y]);
    }
    G.shuffle(st, spots);
    for (let i = 0; i < n && i < spots.length; i++) {
      const k = pool[i % pool.length];
      const el = st.depth >= 10 && i === 0 ? G.rollElites(st, st, k).slice(0, 1) : null;
      const a = G.mkEnemy(st, st, k, spots[i][0], spots[i][1], { awake: true, pack: 99, elite: el });
      G.emit('summon', { x: a.x, y: a.y, c: '#ff5050' });
    }
    // terrain decay
    const P = G.P(st), tt = PHASE_TERRAIN[e.type];
    if (tt != null) {
      const cand = [];
      for (let y = 1; y < st.map.h - 1; y++) for (let x = 1; x < st.map.w - 1; x++) {
        if (G.tile(st, x, y) !== T.FLOOR || G.entAt(st, x, y) || G.cheb(x, y, P.x, P.y) < 2) continue;
        cand.push([x, y]);
      }
      G.shuffle(st, cand);
      for (const [x, y] of cand.slice(0, 6 + ph * 2)) { G.setT(st, x, y, tt); G.emit('crumble', { x, y }); }
      if (e.type === 'mother') for (const [x, y] of cand.slice(10, 16)) G.setCloud(st, x, y, 1, 8);
      if (e.type === 'tempest') { const c2 = cand.slice(14, 16); for (const [x, y] of c2) if (!G.entAt(st, x, y)) G.mkObj(st, 'tesla', x, y); }
    }
  };
  // final-phase pursuit: every boss turn also marks a cross around the target, landing after your next move
  G.bossPursuit = function (st, e, Tg) {
    if ((e.phase || 1) < 3 || !Tg) return;
    const tiles = [[Tg.x, Tg.y]];
    for (const [dx, dy] of G.DIRS4) tiles.push([Tg.x + dx, Tg.y + dy]);
    const el = { regent: null, eye: 'fire', mother: 'poison', colossus: 'fire', tempest: 'storm' }[e.type] || null;
    st.pending.push({ k: 'strike', x: Tg.x, y: Tg.y, r: 0, tiles, dmg: G.eDmg(st, e, 2), eid: e.id, at: st.turn + 2, el, c: '#ff3a3a' });
  };

  // what tiles an intent will affect (for display)
  G.intentInfo = function (st, e) {
    const it = e.intent;
    if (!it) return null;
    const out = { tiles: [], lines: [], dmg: it.dmg, k: it.k, self: !!it.self, delay: it.delay || 0, fx: it.fx };
    if (it.k === 'tiles') for (const [ox, oy] of it.offs) out.tiles.push([e.x + ox, e.y + oy]);
    else if (it.k === 'line' || it.k === 'multi') {
      const dirs = it.k === 'line' ? [it.dir] : it.dirs;
      for (const dir of dirs) {
        const r = G.traceLine(st, e.x, e.y, dir, it.range, e, !!it.pierce);
        if (it.pierce) for (const p of r.path) out.tiles.push(p);
        else if (r.ents[0]) out.tiles.push([r.ents[0].x, r.ents[0].y]);
        else if (r.path.length) out.tiles.push(r.path[r.path.length - 1]);
        out.lines.push({ x0: e.x, y0: e.y, x1: r.x, y1: r.y, path: r.path, bounced: r.bounced });
      }
    } else if (it.k === 'charge') {
      const dx = D[it.dir][0], dy = D[it.dir][1];
      let cx = e.x, cy = e.y; const path = [];
      for (let i = 0; i < it.range; i++) {
        const nx = cx + dx, ny = cy + dy;
        if (G.blocksAt(st, nx, ny)) break;
        const o = G.entAt(st, nx, ny);
        if (o) { out.tiles.push([nx, ny]); break; }
        cx = nx; cy = ny; path.push([cx, cy]);
        const tt = G.tile(st, cx, cy);
        if (tt === T.CHASM) { out.fall = [cx, cy]; break; }
        if (tt === T.MUD || tt === T.LAVA || tt === T.SPIKES) break;
      }
      out.lines.push({ x0: e.x, y0: e.y, x1: cx, y1: cy, path, charge: true });
    } else if (it.k === 'lob') for (const p of it.tiles) out.tiles.push(p);
    else if (it.k === 'pull') {
      for (const o of st.ents) {
        if (o.dead || o === e) continue;
        const c = G.cheb(o.x, o.y, e.x, e.y);
        if (c <= it.r && c > 1) { const dd = G.dirOf(e.x - o.x, e.y - o.y); out.lines.push({ x0: o.x, y0: o.y, x1: o.x + D[dd][0], y1: o.y + D[dd][1], pull: true }); }
      }
    }
    return out;
  };
  G.intentText = function (st, e) {
    const it = e.intent;
    if (!it) {
      if (!e.awake) return '沉睡中';
      if (e.frz) return `冰凍中（${e.frz} 回合）`;
      if (e.daze) return '震暈中';
      if (e.statue) return '石像（無敵）';
      return '移動 / 準備中';
    }
    const delay = it.delay ? `【${it.delay + 1} 回合後】` : '';
    const fxn = { web: '並定身', poison: '並施加劇毒', bleed: '並造成流血', chill: '並凍住', hook: '並拉過去', banish: '並放逐 3 格', drain: '並吸血', fire: '並留下火焰', water: '並留下積水', lightning: '並沿水與金屬傳導', lava: '並留下熔岩' }[it.fx] || '';
    if (it.k === 'tiles') return it.self ? `即將自爆：周圍 3x3 造成 ${it.dmg} 傷害` : `攻擊 ${it.offs.length} 格，造成 ${it.dmg} 傷害${fxn}`;
    if (it.k === 'line') return `射擊 ${G.DIRNAMES[it.dir]} 方向，造成 ${it.dmg} 傷害${fxn}`;
    if (it.k === 'multi') return `${it.pierce ? '貫穿' : ''}放射 ${it.dirs.length} 道，造成 ${it.dmg} 傷害`;
    if (it.k === 'charge') return `朝 ${G.DIRNAMES[it.dir]} 衝鋒，造成 ${it.dmg} 傷害並擊退`;
    if (it.k === 'lob') return `${delay}轟擊標記的格子，造成 ${it.dmg} 傷害${fxn}`;
    if (it.k === 'pull') return `磁吸：把周圍 ${it.r} 格內所有單位拉近 1 格`;
    return '';
  };
})();
