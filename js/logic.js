'use strict';
(function () {
  const T = G.T, D = G.DIRS8;

  // ================================================================ basic accessors
  G.P = (st) => st.ents[0];
  G.inb = (st, x, y) => x >= 0 && y >= 0 && x < st.map.w && y < st.map.h;
  G.tile = (st, x, y) => G.inb(st, x, y) ? st.map.t[y * st.map.w + x] : T.WALL;
  G.setT = function (st, x, y, t, tm) {
    if (!G.inb(st, x, y)) return;
    const i = y * st.map.w + x;
    st.map.t[i] = t; st.map.tm[i] = tm || 0;
  };
  G.blocksAt = (st, x, y) => G.blocksT(G.tile(st, x, y));
  G.cloudAt = (st, x, y) => G.inb(st, x, y) ? st.map.cl[y * st.map.w + x] : 0;
  G.opaqueAt = (st, x, y) => G.opaqueT(G.tile(st, x, y)) || G.cloudAt(st, x, y) === 2;
  G.setCloud = function (st, x, y, type, t) {
    if (!G.inb(st, x, y)) return;
    const tt = G.tile(st, x, y);
    if (type && (G.blocksT(tt) || tt === T.LAVA)) return;
    const i = y * st.map.w + x;
    st.map.cl[i] = type; st.map.ct[i] = type ? t : 0;
  };
  G.floorLike = (t) => !G.blocksT(t) && t !== T.CHASM && t !== T.LAVA && t !== T.STAIRS && t !== T.PORTAL;
  G.entAt = function (st, x, y) {
    for (const e of st.ents) if (!e.dead && e.x === x && e.y === y) return e;
    return null;
  };
  G.edef = (e) => e.kind === 'enemy' ? (G.ENEMIES[e.type] || G.BOSSES[e.type]) : e.kind === 'obj' ? G.OBJECTS[e.type] : e.kind === 'ally' ? G.ALLIES[e.type] : G.PLAYER_DEF;
  G.hasEl = (e, a) => !!(e.elite && e.elite.indexOf(a) >= 0);
  G.mod = (st, k) => st.mods[k] || 0;
  G.leg = (st, id) => !!st.mods['leg_' + id];
  G.ename = function (e) {
    const d = G.edef(e);
    if (e.kind === 'enemy' && e.rare) return `${e.rare}（${d.name}）`;
    if (e.kind === 'enemy' && e.elite && e.elite.length) return e.elite.map((a) => G.ELITES[a].name).join('·') + ' ' + d.name;
    return d.name;
  };
  G.isFlying = (st, e) => e.kind === 'player' ? G.leg(st, 'voidWalk') : ((e.kind === 'enemy' || e.kind === 'ally') && !!G.edef(e).flying);
  G.immovable = function (st, e) {
    if (e.kind === 'player') return G.leg(st, 'unmoving');
    const d = G.edef(e);
    if (e.kind === 'obj') return !d.pushable;
    if (e.statue) return true;
    return !!(d.boss || d.stationary || G.hasEl(e, 'heavy'));
  };
  G.fireImmune = function (st, e) {
    if (G.hasEl(e, 'molten')) return true;
    if (e.kind === 'player') return G.mod(st, 'burnImmune') > 0 || G.leg(st, 'emberWalk') || G.asc(st, 'a_expert');
    if (e.kind === 'obj') return true;
    return !!(G.edef(e).fireImmune || G.hasEl(e, 'fireproof'));
  };
  G.walkable = function (st, x, y, e) {
    const t = G.tile(st, x, y);
    if (G.blocksT(t)) return false;
    const fly = e && G.isFlying(st, e);
    if (t === T.CHASM && !fly) return false;
    if (t === T.LAVA && !fly && !(e && e.kind !== 'player' && G.fireImmune(st, e))) return false;
    return true;
  };
  G.vision = function (st) {
    let v = 7 + G.mod(st, 'vision');
    if (st.mutators.indexOf('dark') >= 0) v = Math.min(v, 4 + Math.floor(G.mod(st, 'vision') / 2));
    return v;
  };
  G.isBossDepth = (d) => d % 5 === 0;
  // world scale: the deeper you go, the harder everything hits (enemies, hazards, explosions, statuses)
  G.ws = (st) => 1 + 0.08 * (Math.max(1, st.depth) - 1);
  G.tierHp = (st) => 1 + 0.35 * (st.tier || 0);
  G.tierDmg = (st) => 1 + 0.15 * (st.tier || 0);
  G.scaleE = (st, n) => Math.max(n > 0 ? 1 : 0, Math.round(n * G.ws(st) * G.tierDmg(st)));
  // who is hostile to the player's side
  G.isFoe = (e) => e.kind === 'enemy' && !e.dead && !(e.charm > 0);
  G.unstoppable = (e) => G.hasEl(e, 'unstoppable') || (e.kind === 'enemy' && !!G.edef(e).boss);

  // ================================================================ entity creation
  G.newEnt = function (st, kind, type, x, y) {
    return { id: st.nextId++, kind, type, x, y, hp: 1, mhp: 1, block: 0, burn: 0, frz: 0, mark: 0, root: 0, poison: 0, bleed: 0, daze: 0, charm: 0, intent: null, awake: false, elite: [], pack: 0, cd: 0, step: 0, face: 4 };
  };
  G.mkEnemy = function (st, R, type, x, y, o) {
    o = o || {};
    const d = G.ENEMIES[type] || G.BOSSES[type];
    const e = G.newEnt(st, 'enemy', type, x, y);
    let hp = d.hp * Math.pow(G.ws(st), 1.3) * G.tierHp(st);
    if (st.mutators.indexOf('hardened') >= 0) hp = hp * 1.5;
    if (o.elite && o.elite.length) { e.elite = o.elite.slice(); hp = hp * (o.rare ? 2.4 : 1.5) + 1; }
    if (o.rare) e.rare = o.rare;
    if (e.elite.indexOf('frenzied') >= 0) hp *= 0.7;
    hp = Math.round(hp);
    if (o.hpMul) hp = Math.round(hp * o.hpMul);
    if (o.hpAdd) hp += o.hpAdd;
    if (o.hp) hp = o.hp;
    e.hp = e.mhp = Math.max(1, hp);
    if (G.hasEl(e, 'shielded')) e.block = 4;
    if (d.cd) e.cd = G.ri(R, 0, d.cd - 1);
    e.pack = o.pack || 0;
    e.awake = !!o.awake;
    if (o.bonusDmg) e.bonusDmg = o.bonusDmg;
    st.ents.push(e);
    return e;
  };
  G.mkObj = function (st, type, x, y, extra) {
    const e = G.newEnt(st, 'obj', type, x, y);
    const d = G.OBJECTS[type];
    e.hp = e.mhp = d.hp || 1;
    if (extra) Object.assign(e, extra);
    st.ents.push(e);
    return e;
  };
  G.mkAlly = function (st, type, x, y, extra) {
    const e = G.newEnt(st, 'ally', type, x, y);
    const d = G.ALLIES[type];
    e.hp = e.mhp = d.hp; e.awake = true;
    if (extra) Object.assign(e, extra);
    st.ents.push(e);
    return e;
  };

  G.wake = function (st, e) {
    if (e.awake || e.kind !== 'enemy') return;
    e.awake = true;
    if (e.pack) for (const o of st.ents) if (o.kind === 'enemy' && o.pack === e.pack) o.awake = true;
  };
  G.heal = function (st, e, n) {
    if (e.dead || n <= 0) return;
    const before = e.hp;
    e.hp = Math.min(e.mhp, e.hp + n);
    if (e.hp > before) G.emit('heal', { x: e.x, y: e.y, n: e.hp - before });
  };
  G.reduceCds = function (st, n, except) {
    for (const t of st.inv.skills) if (t && t !== except && t.cdLeft > 0) t.cdLeft = Math.max(0, t.cdLeft - n);
  };

  // ================================================================ damage & death
  const SHIELDABLE = { skill: 1, melee: 1, attack: 1 };
  const WS_KINDS = { fire: 1, poison: 1, bleed: 1, lava: 1, trap: 1, explosion: 1, collision: 1, storm: 1, thorns: 1, fall: 1, frostbite: 1 };
  const EL_OF_KIND = { fire: 'fire', lava: 'fire', storm: 'storm', poison: 'poison', frostbite: 'cold' };
  G.damage = function (st, e, amt, src) {
    if (!e || e.dead || amt <= 0) return 0;
    const d = G.edef(e);
    if (WS_KINDS[src.kind] && !src.noScale) amt = Math.max(1, Math.round(amt * G.ws(st)));
    if (src.kind === 'collision' && src.by === 'player' && src.impale) amt += src.impale;
    if (src.kind === 'collision' && src.by === 'player' && G.asc(st, 'w_siege')) amt = Math.ceil(amt * 1.5);
    if (e.kind === 'player' && src.by === 'player' && src.kind === 'explosion' && G.asc(st, 'a_expert')) return 0;
    if (e.kind === 'enemy' && e.huntT === st.turn && st.origin === 'hunter' && (src.by === 'player' || src.by === 'ally')) amt = Math.ceil(amt * 1.3);
    if (e.kind === 'player' && src.kind === 'attack' && G.asc(st, 's_phantom') && st.turn - (st.phantomT == null ? -99 : st.phantomT) >= 3) { st.phantomT = st.turn; G.emit('text', { x: e.x, y: e.y, t: '無影', c: '#c0a0ff' }); return 0; }
    if (src.kind === 'collision' && G.hasEl(e, 'juggernaut')) { G.emit('text', { x: e.x, y: e.y, t: '巨像', c: '#c0b0a0' }); return 0; }
    if (e.kind === 'obj') {
      if (d.tesla) { G.teslaDischarge(st, e); return 0; }
      if (!d.hp) return 0;
    }
    if (e.statue) { G.emit('text', { x: e.x, y: e.y, t: '石像', c: '#c0c0c8' }); return 0; }
    if (e.phased && src.kind !== 'fall') { G.emit('text', { x: e.x, y: e.y, t: '虛化', c: '#c0a0ff' }); return 0; }
    if (src.kind === 'storm') {
      if (G.hasEl(e, 'insulated')) { G.emit('text', { x: e.x, y: e.y, t: '絕緣', c: '#f0e060' }); return 0; }
      if (e.kind === 'player' && G.leg(st, 'conductor') && G.TERR[G.tile(st, e.x, e.y)].conduct) return 0;
    }
    if (d.shield && SHIELDABLE[src.kind] && src.ox != null && !src.sunder && (src.ox !== e.x || src.oy !== e.y)) {
      const from = G.snapDir(src.ox - e.x, src.oy - e.y);
      const diff = Math.min((from - e.face + 8) % 8, (e.face - from + 8) % 8);
      if (diff <= 1) { G.emit('text', { x: e.x, y: e.y, t: '盾擋', c: '#c8cce8' }); G.emit('clang', { x: e.x, y: e.y }); return 0; }
    }
    if (e.mark) { amt *= 2; e.mark = 0; G.emit('text', { x: e.x, y: e.y, t: '標記 x2', c: '#ff6a6a' }); }
    if (e.expose > 0) amt = Math.ceil(amt * 1.5);
    if (G.hasEl(e, 'armored')) amt = Math.max(1, Math.ceil(amt * 0.75));
    if (e.kind === 'player') {
      const el = src.el || EL_OF_KIND[src.kind];
      if (el === 'storm' && G.leg(st, 'thunderPlate')) return 0;
      let red = G.mod(st, 'dmgReduce');
      if (el === 'fire') red += G.mod(st, 'resFire'); else if (el === 'cold') red += G.mod(st, 'resCold'); else if (el === 'storm') red += G.mod(st, 'resStorm'); else if (el === 'poison') red += G.mod(st, 'resPoison');
      if (G.asc(st, 'd_skin')) { let w = 0; for (const [dx, dy] of D) if (G.blocksAt(st, e.x + dx, e.y + dy)) w++; red += Math.min(G.ascRank(st, 'd_skin') + 1, w); }
      amt += G.mod(st, 'dmgTaken') - red;
      if (st.elixirT >= st.turn) amt = Math.ceil(amt / 2);
      if (G.mod(st, 'dmgTakenPct')) amt = Math.ceil(amt * (1 + G.mod(st, 'dmgTakenPct') / 100));
      if (amt < 1) amt = 1;
    }
    if (G.hasEl(e, 'warded')) {
      const left = 3 - (e.ward || 0);
      if (left <= 0) { G.emit('text', { x: e.x, y: e.y, t: '結界', c: '#c0a0ff' }); return 0; }
      if (amt > left) amt = left;
      e.ward = (e.ward || 0) + amt;
    }
    if (e.block > 0) {
      const b = Math.min(e.block, amt), orig = amt;
      e.block -= b; amt -= b;
      if (e.kind === 'player') st.blockAcc = (st.blockAcc || 0) + b;
      G.emit('text', { x: e.x, y: e.y, t: '格擋 ' + b, c: '#7ab8ff' });
      if (amt <= 0) {
        if (e.kind === 'player' && G.leg(st, 'mirrorShield') && src.kind === 'attack' && src.eid) {
          const a = st.ents.find((o) => o.id === src.eid && !o.dead);
          if (a) { G.emit('zap', { x1: e.x, y1: e.y, x2: a.x, y2: a.y, c: '#c0e0ff' }); G.damage(st, a, orig, { by: 'player', kind: 'reflect' }); }
        }
        return 0;
      }
    }
    e.hp -= amt;
    G.emit('dmg', { x: e.x, y: e.y, n: amt, id: e.id, pl: e.kind === 'player' });
    if (e.linkT > 0 && e.link && src.kind !== 'link') {
      const mul = G.leg(st, 'fateChain') ? 2 : 1;
      for (const id of e.link) {
        const o = st.ents.find((x) => x.id === id && !x.dead);
        if (!o) continue;
        G.emit('zap', { x1: e.x, y1: e.y, x2: o.x, y2: o.y, c: '#c0a0ff' });
        G.damage(st, o, amt * mul, { by: src.by, eid: src.eid, kind: 'link' });
      }
    }
    if (e.kind === 'player' && src.kind === 'attack' && G.asc(st, 'd_revenge')) st.revenge = Math.min(2 + 2 * G.ascRank(st, 'd_revenge'), (st.revenge || 0) + 2);
    if (e.kind === 'player' && src.kind === 'attack' && src.eid) {
      const a = st.ents.find((o) => o.id === src.eid && !o.dead);
      if (a && G.hasEl(a, 'cursing')) { for (const t of st.inv.skills) if (t && t.cdLeft > 0) t.cdLeft++; G.emit('text', { x: e.x, y: e.y, t: '咒縛', c: '#c060ff' }); }
      if (a && G.leg(st, 'thunderPlate')) G.stormFrom(st, e.x, e.y, 2, [e.id], 1);
      if (a && G.mod(st, 'thornsP') && G.cheb(a.x, a.y, e.x, e.y) <= 1) { G.emit('zap', { x1: e.x, y1: e.y, x2: a.x, y2: a.y, c: '#c0a070' }); G.damage(st, a, G.mod(st, 'thornsP'), { by: 'player', kind: 'reflect', noScale: true }); }
    }
    if (e.kind === 'enemy' && d.boss && e.hp > 0) G.bossPhaseCheck(st, e);
    if (e.kind === 'enemy') {
      G.wake(st, e);
      if (src.by === 'enemy' && src.eid && src.eid !== e.id) G.combo(st, 'friendly', e.x, e.y);
      if (src.by === 'player' && G.hasEl(e, 'reflective') && (src.kind === 'skill') && src.ox != null && G.cheb(src.ox, src.oy, e.x, e.y) >= 2) {
        const P = G.P(st);
        G.emit('zap', { x1: e.x, y1: e.y, x2: P.x, y2: P.y, c: '#e0e0ff' });
        G.damage(st, P, G.scaleE(st, 1), { by: 'enemy', eid: e.id, kind: 'reflect' });
      }
    }
    if (e.hp <= 0) {
      if (e.kind === 'player' && G.asc(st, 't_double') && !st.floorFlags.double) {
        const spots = [];
        for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const x = e.x + dx, y = e.y + dy; if (G.cheb(x, y, e.x, e.y) >= 3 && G.walkable(st, x, y, e) && !G.entAt(st, x, y) && !G.TERR[G.tile(st, x, y)].hazard) spots.push([x, y]); }
        if (spots.length) {
          st.floorFlags.double = 1; e.hp = 1;
          const s2 = spots.sort((p, q) => Math.abs(G.cheb(p[0], p[1], e.x, e.y) - 4) - Math.abs(G.cheb(q[0], q[1], e.x, e.y) - 4))[0];
          const ox = e.x, oy = e.y;
          G.emit('blink', { x0: ox, y0: oy, x1: s2[0], y1: s2[1], c: '#ff90d0' });
          e.x = s2[0]; e.y = s2[1];
          G.mkAlly(st, 'decoy', ox, oy, { timer: 3, sk: { core: 'decoy', dmg: 1, push: 1, by: 'player' } });
          G.log(st, '替身：你在致命一擊前消失了！', 'good');
          return amt;
        }
      }
      if (e.kind === 'player' && G.mod(st, 'lastStand') && !st.floorFlags.lastStand) {
        st.floorFlags.lastStand = 1; e.hp = 1;
        G.log(st, '不屈：你撐住了致命的一擊！', 'good');
        G.emit('text', { x: e.x, y: e.y, t: '不屈！', c: '#ffd070' });
        return amt;
      }
      G.kill(st, e, src);
    } else if (e.kind === 'enemy' && G.hasEl(e, 'blinker')) {
      const spots = [];
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = e.x + dx, y = e.y + dy;
        if (G.cheb(x, y, e.x, e.y) < 2) continue;
        if (!G.walkable(st, x, y, e) || G.entAt(st, x, y)) continue;
        if (G.TERR[G.tile(st, x, y)].hazard) continue;
        spots.push([x, y]);
      }
      if (spots.length) {
        const s = G.pick(st, spots);
        G.emit('blink', { x0: e.x, y0: e.y, x1: s[0], y1: s[1] });
        e.x = s[0]; e.y = s[1];
      }
    }
    return amt;
  };

  function freeAdj(st, x, y, n) {
    const out = [];
    for (const k of [0, 4, 2, 6, 1, 3, 5, 7]) {
      if (out.length >= n) break;
      const nx = x + D[k][0], ny = y + D[k][1];
      if (!G.walkable(st, nx, ny, null) || G.entAt(st, nx, ny) || G.tile(st, nx, ny) === T.FIRE) continue;
      out.push([nx, ny]);
    }
    return out;
  }
  G.freeAdj = freeAdj;

  G.kill = function (st, e, src) {
    if (e.dead) return;
    const d = G.edef(e);
    if (e.kind === 'player') {
      e.dead = true; e.hp = 0; st.over = true;
      G.log(st, '你倒下了……', 'bad');
      G.emit('pdeath', { x: e.x, y: e.y });
      return;
    }
    if (e.kind === 'enemy' && !d.boss && (st.mutators.indexOf('undying') >= 0 || G.hasEl(e, 'deathless')) && !e.revived && src.kind !== 'fire' && src.kind !== 'fall' && src.kind !== 'self' && src.kind !== 'lava') {
      e.revived = true; e.hp = G.hasEl(e, 'deathless') ? Math.max(1, Math.ceil(e.mhp / 2)) : 1; e.intent = null;
      G.log(st, `${G.ename(e)} 從死亡中爬了起來！`, 'warn');
      G.emit('text', { x: e.x, y: e.y, t: '復活', c: '#b0ff90' });
      return;
    }
    e.dead = true; e.hp = 0; e.intent = null;
    const x = e.x, y = e.y, byP = src.by === 'player';
    if (e.kind === 'obj') { G.emit('die', { x, y, color: d.color, id: e.id, ekind: 'obj', etype: e.type }); G.objBurst(st, e, src); return; }
    if (e.kind === 'ally') {
      G.emit('die', { x, y, color: d.color, id: e.id, ekind: 'ally', etype: e.type });
      if (e.type === 'decoy' && e.sk) G.decoyBurst(st, e);
      else if (e.sid && G.storyAllyDeath) G.storyAllyDeath(st, e);
      else G.log(st, `${d.name}倒下了。`, 'bad');
      return;
    }
    // ---- enemy died
    st.stats.kills++;
    if (e.storyId && G.storyOnKill) G.storyOnKill(st, e, src);
    if (e.qflag && st.story) { G.sflag(st, e.qflag); if (e.qflag === 'brandDown') G.unlockFeature(st, 'inscribe'); G.campRefreshObjective(st); G.log(st, `${G.ename(e)}倒下了。`, 'good'); }
    st.floorKills = (st.floorKills || 0) + 1;
    G.emit('die', { x, y, color: d.color, big: !!d.boss, id: e.id, ekind: 'enemy', etype: e.type });
    if (src.charmed) G.combo(st, 'charmkill', x, y);
    if (!d.boss && !d.small && src.kind !== 'fall') { st.corpses.push({ type: e.type, x, y, mhp: e.mhp }); if (st.corpses.length > 20) st.corpses.shift(); }
    const P = G.P(st);
    if (byP) {
      st.actionKills = (st.actionKills || 0) + 1;
      if (st.actionKills === 3) G.combo(st, 'multikill', x, y);
      const kh = G.mod(st, 'killHeal'); if (kh) G.heal(st, P, kh);
      const kb = G.mod(st, 'killBlock'); if (kb) P.block += kb;
      const kc = G.mod(st, 'killCdr'); if (kc) G.reduceCds(st, kc);
      if (G.leg(st, 'reaver') && !st.reaverUsed) {
        st.extraTurn = true; st.reaverUsed = true;
        G.log(st, '掠奪者：你可以再行動一次！', 'good');
        G.emit('text', { x: P.x, y: P.y, t: '再動！', c: '#ff8c2e' });
      }
      if (G.asc(st, 'w_dance') && src.kind === 'melee' && !st.reaverUsed) { st.extraTurn = true; st.reaverUsed = true; G.reduceCds(st, 1); G.emit('text', { x: P.x, y: P.y, t: '劍舞', c: '#ffd070' }); }
      if (G.asc(st, 'h_apex') && (e.elite.length || e.rare || d.boss)) { G.reduceCds(st, 99); G.heal(st, P, Math.ceil(P.mhp * 0.2)); G.emit('text', { x: P.x, y: P.y, t: '頂級獵手', c: '#ffd070' }); }
      if (G.asc(st, 's_rhythm')) st.nextDouble = Math.max(st.nextDouble || 0, [2, 2.5, 3][G.ascRank(st, 's_rhythm') - 1]);
      if (G.leg(st, 'corpseLord')) for (const a of st.ents) if (a.kind === 'ally' && a.type === 'skeleton' && !a.dead) G.heal(st, a, 2);
      if (G.leg(st, 'abyssStep') && src.kind === 'fall') { G.heal(st, P, 3); G.reduceCds(st, 1); G.emit('text', { x: P.x, y: P.y, t: '深淵之踵', c: '#ff8c2e' }); }
    }
    if ((e.elite.length || d.boss) && G.leg(st, 'chrono')) { G.reduceCds(st, 99); G.emit('text', { x, y, t: '時之裂隙', c: '#ff8c2e' }); }
    if (st.mutators.indexOf('famine') < 0) {
      st.flask.prog++;
      const need = G.flaskNeed(st);
      if (st.flask.prog >= need) {
        st.flask.prog = 0;
        if (st.flask.charges < st.flask.max) { st.flask.charges++; G.emit('text', { x, y, t: '+血瓶', c: '#ff6a6a' }); }
      }
    }
    G.runeXp(st, (1 + Math.floor(st.depth / 4)) + (e.elite.length ? 3 : 0) + (e.rare ? 6 : 0) + (d.boss ? 25 : 0));
    if (!d.small) {
      let g = 1 + Math.floor(st.depth / 3) + G.ri(st, 0, 1);
      if (e.elite.length) g *= 3;
      if (e.rare) g *= 2;
      if (d.boss) g = 30 + st.depth * 4;
      if (st.reward === 'gold') g *= 2;
      if (G.leg(st, 'midas')) g *= 2;
      g = Math.round(g * (1 + G.mod(st, 'goldMul') * 0.25));
      st.gold += g;
      G.emit('gold', { x, y, n: g });
    }
    // ---- death effects
    if (G.leg(st, 'harvester') && (e.burn || e.poison || e.bleed || e.mark)) {
      for (const [dx, dy] of D) {
        const o = G.entAt(st, x + dx, y + dy);
        if (!o || o.kind !== 'enemy') continue;
        if (e.burn) G.applyBurn(st, o, 'player');
        if (e.poison) G.applyPoison(st, o, e.poison, 'player', true);
        if (e.bleed) G.applyBleed(st, o, e.bleed, 'player');
        if (e.mark) o.mark = 1;
        G.emit('zap', { x1: x, y1: y, x2: o.x, y2: o.y, c: '#a0ff80' });
      }
    }
    if (e.charm > 0 && G.asc(st, 't_king')) {
      let best = null, bd = 99;
      for (const o of st.ents) { if (o.dead || o === e || o.kind !== 'enemy' || G.edef(o).boss || o.charm > 0) continue; const dd = G.cheb(o.x, o.y, x, y); if (dd < bd) { bd = dd; best = o; } }
      if (best && bd <= 6) { G.emit('zap', { x1: x, y1: y, x2: best.x, y2: best.y, c: '#ff90d0' }); G.applyCharm(st, best, e.charm + 1); }
    }
    if (d.split) for (const [nx, ny] of freeAdj(st, x, y, 2)) G.mkEnemy(st, st, d.split, nx, ny, { awake: true, pack: e.pack });
    if (G.hasEl(e, 'splitter')) for (const [nx, ny] of freeAdj(st, x, y, 2)) G.mkEnemy(st, st, e.type, nx, ny, { awake: true, pack: e.pack, hp: Math.max(1, Math.ceil(e.mhp / 3)) });
    if (d.deathGas) { G.gasCloud(st, x, y, 1, 4); G.emit('text', { x, y, t: '毒氣！', c: '#a0e060' }); }
    if (d.bomber && !e.exploded) {
      e.exploded = true;
      G.explode(st, x, y, 1, d.dmg, { by: byP ? 'player' : 'enemy', eid: byP ? 0 : e.id, kind: 'explosion' });
    }
    if (G.hasEl(e, 'vengeful')) G.explode(st, x, y, 1, 3, { by: 'enemy', eid: e.id, kind: 'explosion' });
    if (G.hasEl(e, 'molten')) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) G.ignite(st, x + dx, y + dy, 'env');
    if (st.mutators.indexOf('volatile') >= 0) G.explode(st, x, y, 1, 1, { by: byP ? 'player' : 'enemy', eid: byP ? 0 : e.id, kind: 'explosion' });
    if (G.leg(st, 'infernal') && e.burn > 0) G.explode(st, x, y, 1, 2, { by: 'player', kind: 'explosion' }, { fire: true });
    if (G.leg(st, 'frostHeart') && e.frz > 0) {
      for (const [dx, dy] of D) { const o = G.entAt(st, x + dx, y + dy); if (o && o.kind === 'enemy') G.applyFreeze(st, o); }
    }
    if (byP && G.mod(st, 'killBurst') && !e.graved) { e.graved = true; G.explode(st, x, y, 1, G.mod(st, 'killBurst'), { by: 'player', kind: 'explosion' }, { c: '#c0c0a0' }); }
    if (byP && src.kind === 'melee' && G.leg(st, 'butcher') && !e.butchered) { e.butchered = true; G.explode(st, x, y, 1, G.meleeBase(st), { by: 'player', kind: 'explosion', noScale: true }, { c: '#ff4040' }); }
    if (d.boss) G.bossDeath(st, e);
    else G.enemyDrops(st, e, x, y);
  };

  G.explode = function (st, x, y, r, dmg, src, o) {
    o = o || {};
    if (src.by === 'player' && r >= 1 && G.asc(st, 'a_expert')) r += 1;
    G.emit('boom', { x, y, r, c: o.c });
    const targets = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const tx = x + dx, ty = y + dy;
      G.emit('hit', { x: tx, y: ty });
      G.breakTile(st, tx, ty);
      if (o.fire) G.ignite(st, tx, ty, src.by === 'player' ? 'player' : 'env');
      const t = G.entAt(st, tx, ty);
      if (t && !t.dead) targets.push(t);
    }
    if (src.by === 'player') dmg += G.mod(st, 'explodeDmg');
    for (const t of targets) {
      if (t.dead) continue;
      if ((t.kind === 'obj' && G.edef(t).burst) || (t.kind === 'enemy' && G.edef(t).bomber)) G.combo(st, 'chainblast', t.x, t.y);
      if (t.kind === 'ally' && src.by === 'player' && t.type === 'skeleton') continue;
      G.damage(st, t, dmg, src);
    }
  };

  // object destruction effects
  G.objBurst = function (st, e, src) {
    if (e.exploded) return;
    e.exploded = true;
    const d = G.edef(e), x = e.x, y = e.y, by = src.by === 'player' ? 'player' : (src.by || 'env');
    switch (d.burst) {
      case 'fire': G.explode(st, x, y, 1, 2, { by: src.by, eid: src.eid, kind: 'explosion' }, { fire: true }); break;
      case 'gas': G.emit('boom', { x, y, r: 1, c: '#90d050', small: true }); G.gasCloud(st, x, y, 2, 6); break;
      case 'spore': G.emit('boom', { x, y, r: 1, c: '#c090f0', small: true }); G.gasCloud(st, x, y, 1, 5); break;
      case 'flame': for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) G.ignite(st, x + dx, y + dy, by); break;
      case 'frost':
        G.emit('boom', { x, y, r: 1, c: '#a0e8ff' });
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          G.freezeTile(st, x + dx, y + dy);
          const o = G.entAt(st, x + dx, y + dy);
          if (o && o.kind === 'enemy') G.applyFreeze(st, o);
        }
        break;
    }
  };
  G.teslaDischarge = function (st, e) {
    if (e.cd > 0) return;
    e.cd = 1;
    G.combo(st, 'tesla', e.x, e.y);
    G.emit('boom', { x: e.x, y: e.y, r: 2, ring: true, c: '#f4e870' });
    const list = st.ents.filter((o) => !o.dead && o !== e && o.kind !== 'obj' && G.cheb(o.x, o.y, e.x, e.y) <= 2);
    for (const o of list) { G.emit('zap', { x1: e.x, y1: e.y, x2: o.x, y2: o.y }); G.damage(st, o, 2, { by: 'player', kind: 'storm' }); }
  };
  G.gasCloud = function (st, x, y, r, t) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r + 1) continue;
      G.setCloud(st, x + dx, y + dy, 1, t);
    }
  };
  G.decoyBurst = function (st, e) {
    G.emit('boom', { x: e.x, y: e.y, r: 1, c: '#a0d0ff', small: true });
    const s = Object.assign({}, e.sk, { burst: 0, echo: 0 });
    for (const [dx, dy] of D) G.hitTile(st, s, e.x + dx, e.y + dy, { dmg: Math.max(1, s.dmg), pushDir: G.dirOf(dx, dy), ox: e.x, oy: e.y });
  };

  // ================================================================ statuses
  G.applyBurn = function (st, e, by, dur) {
    if (e.dead || e.kind === 'obj' || G.fireImmune(st, e)) return;
    if (G.tile(st, e.x, e.y) === T.WATER) return;
    if (e.frz) { e.frz = 0; G.setCloud(st, e.x, e.y, 2, 3); G.combo(st, 'steam', e.x, e.y); G.emit('steam', { x: e.x, y: e.y }); }
    if (!e.burn) G.emit('text', { x: e.x, y: e.y, t: '燃燒', c: '#ff9a40' });
    let n = dur || 3;
    if (by === 'player' && e.kind !== 'player') n += G.mod(st, 'burnDur');
    e.burn = Math.max(e.burn || 0, n); e.burnBy = by;
    if (e.poison > 0) G.toxicBlast(st, e, by);
  };
  G.toxicBlast = function (st, e, by) {
    const n = e.poison;
    e.poison = G.leg(st, 'plagueCrown') ? Math.floor(n / 2) : 0;
    G.combo(st, 'toxicblast', e.x, e.y);
    G.emit('boom', { x: e.x, y: e.y, r: 1, c: '#a0e040' });
    const x = e.x, y = e.y;
    G.damage(st, e, n, { by: by === 'player' ? 'player' : 'env', kind: 'poison' });
    const sr = by === 'player' ? G.ascRank(st, 'a_spread') : 0;
    const wide = sr > 0;
    const spl = wide ? (sr >= 3 ? Math.ceil(n * 1.5) : n) : Math.max(1, Math.floor(n / 2));
    if (sr >= 2) G.gasCloud(st, x, y, 1, 3);
    const rr = wide ? 2 : 1;
    for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) { if (!dx && !dy) continue; const o = G.entAt(st, x + dx, y + dy); if (o && o.kind !== 'obj' && !(o.kind === 'player' && by === 'player')) G.damage(st, o, spl, { by: by === 'player' ? 'player' : 'env', kind: 'explosion' }); }
    if (by === 'player' && G.asc(st, 'a_plague')) G.heal(st, G.P(st), 3);
  };
  G.applyFreeze = function (st, e, extra) {
    if (e.dead || e.kind !== 'enemy') return;
    const d = G.edef(e);
    if (G.hasEl(e, 'frostproof') || d.frostImmune || G.hasEl(e, 'unstoppable') || e.frostImm > 0) { G.emit('text', { x: e.x, y: e.y, t: '抗寒', c: '#9ad8ff' }); return; }
    if (e.intent) G.combo(st, 'interrupt', e.x, e.y);
    e.frz = Math.max(e.frz || 0, 1 + G.mod(st, 'freezeDur') + (extra || 0));
    e.intent = null; e.burn = 0;
    G.emit('frost', { x: e.x, y: e.y });
  };
  G.applyPoison = function (st, e, n, by, raw) {
    if (e.dead || e.kind === 'obj') return;
    if (!raw && by === 'player') { n += G.mod(st, 'poisonPlus'); if (G.leg(st, 'plagueCrown')) n *= 2; }
    if (!e.poison) G.emit('text', { x: e.x, y: e.y, t: '劇毒', c: '#a0e040' });
    e.poison = Math.min(20, (e.poison || 0) + n); e.poisonBy = by;
    if (e.burn > 0 && n > 0) G.toxicBlast(st, e, by);
  };
  G.applyBleed = function (st, e, n, by) {
    if (e.dead || e.kind === 'obj') return;
    if (!e.bleed) G.emit('text', { x: e.x, y: e.y, t: '流血', c: '#ff5050' });
    e.bleed = Math.max(e.bleed || 0, n); e.bleedBy = by;
  };
  G.applyDaze = function (st, e) {
    if (e.dead || e.kind !== 'enemy' || G.unstoppable(e)) return;
    e.daze = 1; e.intent = null;
    G.emit('text', { x: e.x, y: e.y, t: '震暈', c: '#f0e0a0' });
  };
  G.applyCharm = function (st, e, n) {
    if (e.dead || e.kind !== 'enemy' || G.unstoppable(e)) { G.emit('text', { x: e.x, y: e.y, t: '免疫', c: '#ffa0d0' }); return; }
    e.charm = n; e.intent = null; e.awake = true;
    G.emit('text', { x: e.x, y: e.y, t: '蠱惑', c: '#ff90d0' });
  };

  // ================================================================ terrain reactions
  G.ignite = function (st, x, y, by) {
    const t = G.tile(st, x, y);
    if (G.cloudAt(st, x, y) === 1) G.gasBlast(st, x, y, by);
    if (t === T.GRASS || t === T.WEB || t === T.BRAMBLE) { G.setT(st, x, y, T.FIRE, 3); G.emit('fire', { x, y }); }
    else if (t === T.OIL) {
      const q = [[x, y]], burned = [];
      G.setT(st, x, y, T.FIRE, 5);
      while (q.length) {
        const [cx, cy] = q.pop(); burned.push([cx, cy]);
        for (const [dx, dy] of D) if (G.tile(st, cx + dx, cy + dy) === T.OIL) { G.setT(st, cx + dx, cy + dy, T.FIRE, 5); q.push([cx + dx, cy + dy]); }
      }
      G.combo(st, 'oilfire', x, y);
      for (const [bx, by2] of burned) {
        G.emit('fire', { x: bx, y: by2 });
        if (bx === x && by2 === y) continue;
        const o = G.entAt(st, bx, by2);
        if (o) { if (o.kind === 'obj') { if (G.edef(o).burst) G.damage(st, o, 1, { by, kind: 'fire' }); } else G.applyBurn(st, o, by); }
      }
    }
    else if (t === T.ICE) { G.setT(st, x, y, T.WATER); G.emit('steam', { x, y }); }
    else if (t === T.WATER) { if (!G.cloudAt(st, x, y)) { G.setCloud(st, x, y, 2, 3); G.emit('steam', { x, y }); G.combo(st, 'steam', x, y); } }
    else if (t === T.MUD) { G.setT(st, x, y, T.FLOOR); G.emit('steam', { x, y }); }
    else if (t === T.FLOOR || t === T.METAL) { if (t === T.FLOOR) { G.setT(st, x, y, T.FIRE, 2); G.emit('fire', { x, y }); } }
    else if (t === T.FIRE) { const i = y * st.map.w + x; st.map.tm[i] = Math.max(st.map.tm[i], 2); }
    const e = G.entAt(st, x, y);
    if (e) {
      if (e.kind === 'obj') { const d = G.edef(e); if (d.burst) G.damage(st, e, 1, { by, kind: 'fire' }); }
      else if (G.tile(st, x, y) === T.FIRE || G.tile(st, x, y) === T.METAL) G.applyBurn(st, e, by);
    }
  };
  G.gasBlast = function (st, x, y, by) {
    const w = st.map.w, q = [[x, y]], seen = new Set([y * w + x]), tiles = [];
    while (q.length && tiles.length < 60) {
      const [cx, cy] = q.pop(); tiles.push([cx, cy]);
      for (const [dx, dy] of D) {
        const nx = cx + dx, ny = cy + dy, k = ny * w + nx;
        if (!seen.has(k) && G.cloudAt(st, nx, ny) === 1) { seen.add(k); q.push([nx, ny]); }
      }
    }
    for (const [tx, ty] of tiles) G.setCloud(st, tx, ty, 0, 0);
    G.combo(st, 'gasblast', x, y);
    G.emit('shake', { n: 8 });
    const victims = [];
    for (const [tx, ty] of tiles) {
      G.emit('boom', { x: tx, y: ty, r: 0, c: '#c0e040' });
      G.emit('hit', { x: tx, y: ty });
      const o = G.entAt(st, tx, ty);
      if (o) victims.push(o);
    }
    for (const o of victims) if (!o.dead) G.damage(st, o, 2, { by: by === 'player' ? 'player' : 'env', kind: 'explosion' });
  };
  G.freezeTile = function (st, x, y) {
    const t = G.tile(st, x, y);
    if (t === T.WATER) { G.setT(st, x, y, T.ICE); G.emit('frost', { x, y, tile: 1 }); }
    else if (t === T.FIRE) { G.setT(st, x, y, T.FLOOR); G.emit('steam', { x, y }); }
    else if (t === T.LAVA) { G.setT(st, x, y, T.FLOOR); G.emit('steam', { x, y }); G.combo(st, 'obsidian', x, y); }
    if (G.cloudAt(st, x, y) === 2) G.setCloud(st, x, y, 0, 0);
  };
  G.oilTile = function (st, x, y) {
    const t = G.tile(st, x, y);
    if (t === T.FLOOR || t === T.GRASS || t === T.MUD) G.setT(st, x, y, T.OIL);
  };
  G.earthTile = function (st, x, y) {
    const t = G.tile(st, x, y);
    if (t === T.CHASM && !G.entAt(st, x, y)) { G.setT(st, x, y, T.FLOOR); G.combo(st, 'bridge', x, y); G.emit('stone', { x, y }); }
    else if (t === T.LAVA) { G.setT(st, x, y, T.FLOOR); G.combo(st, 'obsidian', x, y); G.emit('stone', { x, y }); }
  };
  G.poisonTile = function (st, x, y) {
    if (G.tile(st, x, y) === T.WATER) G.setCloud(st, x, y, 1, 3);
  };
  G.breakTile = function (st, x, y) {
    const t = G.tile(st, x, y);
    if (t === T.CRACKED) { G.setT(st, x, y, T.FLOOR); G.combo(st, 'secret', x, y); G.emit('crumble', { x, y }); G.emit('shake', { n: 6 }); G.log(st, '牆壁崩塌了，後面藏著一間密室！', 'good'); }
    else if (t === T.CRYSTAL) { G.setT(st, x, y, T.FLOOR); G.emit('shatter', { x, y, quiet: 1 }); }
  };

  // lightning chain from a point
  G.stormFrom = function (st, x, y, n, exclude, dmg) {
    const hit = new Set(exclude || []);
    if (G.TERR[G.tile(st, x, y)].conduct) G.conduct(st, x, y, hit);
    const far = G.leg(st, 'tempestRing');
    if (far) n += 1;
    let fx = x, fy = y;
    for (let i = 0; i < n; i++) {
      let best = null, bd = 99;
      for (const o of st.ents) {
        if (o.dead || hit.has(o.id)) continue;
        if (!(o.kind === 'enemy' || (o.kind === 'obj' && G.edef(o).tesla && !o.cd))) continue;
        const dd = G.cheb(fx, fy, o.x, o.y);
        if ((far ? (dd <= 9 && G.los(st, fx, fy, o.x, o.y)) : dd <= 3) && (dd < bd || (dd === bd && o.id < best.id))) { bd = dd; best = o; }
      }
      if (!best) break;
      G.emit('zap', { x1: fx, y1: fy, x2: best.x, y2: best.y });
      G.emit('hit', { x: best.x, y: best.y });
      hit.add(best.id);
      const bx = best.x, by = best.y;
      if (best.kind === 'obj') G.teslaDischarge(st, best);
      else G.damage(st, best, dmg || 1, { by: 'player', kind: 'storm' });
      if (G.TERR[G.tile(st, bx, by)].conduct) G.conduct(st, bx, by, hit);
      fx = bx; fy = by;
    }
  };
  G.conduct = function (st, x, y, hit, dmg, by) {
    const w = st.map.w, seen = new Set([y * w + x]);
    const q = [[x, y]], tiles = [];
    while (q.length && tiles.length < 90) {
      const [cx, cy] = q.shift(); tiles.push([cx, cy]);
      for (const [dx, dy] of D) {
        const nx = cx + dx, ny = cy + dy, k = ny * w + nx;
        if (!seen.has(k) && G.TERR[G.tile(st, nx, ny)].conduct) { seen.add(k); q.push([nx, ny]); }
      }
    }
    const victims = [];
    for (const [tx, ty] of tiles) {
      G.emit('spark', { x: tx, y: ty });
      const o = G.entAt(st, tx, ty);
      if (o && !hit.has(o.id) && (o.kind !== 'obj' || G.edef(o).tesla)) victims.push(o);
    }
    if (victims.length) G.combo(st, 'conduct', x, y);
    for (const o of victims) { hit.add(o.id); G.emit('hit', { x: o.x, y: o.y }); G.damage(st, o, dmg || 1, { by: by || 'player', kind: 'storm' }); }
  };
  // void element: pull neighbours of (x,y) one step toward it
  G.implode = function (st, x, y, selfId, rad) {
    const list = [];
    const R = (rad || 2) + (G.leg(st, 'voidHeart') ? 1 : 0);
    for (const [dx, dy] of D) {
      for (let r = R; r >= 1; r--) {
        const o = G.entAt(st, x + dx * r, y + dy * r);
        if (o && o.id !== selfId && o.kind !== 'player' && list.indexOf(o) < 0) list.push(o);
      }
    }
    if (!list.length) return;
    G.emit('boom', { x, y, r: 2, ring: true, implode: true, c: '#b080ff' });
    list.sort((a, b) => G.cheb(a.x, a.y, x, y) - G.cheb(b.x, b.y, x, y) || a.id - b.id);
    let any = false;
    for (const o of list) {
      if (o.dead || G.immovable(st, o)) continue;
      const d = G.dirOf(x - o.x, y - o.y);
      if (d < 0) continue;
      G.push(st, o, d, 1, { by: 'player', impale: G.leg(st, 'voidHeart') ? 2 : 0 });
      any = true;
    }
    if (any) G.combo(st, 'implode', x, y);
  };

  // ================================================================ movement
  G.colDmg = function (st, src) {
    let c = 1;
    if (src.by === 'player') { c += G.mod(st, 'collision'); if (G.leg(st, 'gravity')) c *= 2; }
    return c;
  };
  G.grit = function (st) {
    if (st.origin !== 'wanderer' || (st.gritN || 0) >= 4) return;
    st.gritN = (st.gritN || 0) + 1; G.P(st).block += 1;
  };
  function collisionExtras(st, src, x, y, ids) {
    if (src.by !== 'player') return;
    G.grit(st);
    if (G.mod(st, 'collisionStun')) for (const id of ids) { const o = st.ents.find((q) => q.id === id && !q.dead && q.kind === 'enemy'); if (o) G.applyDaze(st, o); }
    if (G.leg(st, 'magnet')) G.stormFrom(st, x, y, 2, ids);
    if (G.leg(st, 'earthGrip')) {
      for (const [dx, dy] of D) { const o = G.entAt(st, x + dx, y + dy); if (o && o.kind === 'enemy' && ids.indexOf(o.id) < 0) G.damage(st, o, 1, { by: 'player', kind: 'collision' }); }
    }
  }
  // move a unit one tile (walking or forced); returns true when it must stop
  G.stepTo = function (st, e, nx, ny, src, forced) {
    const ox = e.x, oy = e.y;
    e.x = nx; e.y = ny;
    if (forced && e.kind === 'enemy' && src && src.by === 'player' && G.asc(st, 'h_drag')) { e.huntT = st.turn; G.damage(st, e, 1, { by: 'player', kind: 'trap' }); if (e.dead) return true; }
    if (e.kind !== 'obj' && e.bleed > 0 && !e.dead && !G.isFlying(st, e)) {
      const n = 1 + (e.kind !== 'player' && e.bleedBy === 'player' ? G.mod(st, 'bleedPlus') : 0);
      if (forced) G.combo(st, 'tearing', nx, ny);
      G.damage(st, e, n, { by: e.bleedBy === 'player' ? 'player' : 'env', kind: 'bleed' });
      if (e.dead) return true;
    }
    if (e.kind === 'enemy' && !forced && G.edef(e).trailFire) G.ignite(st, ox, oy, 'env');
    return G.enterTile(st, e, src, forced, G.dirOf(nx - ox, ny - oy));
  };

  G.push = function (st, e, dir, dist, src) {
    if (!e || e.dead || dist <= 0 || dir < 0) return;
    if (G.immovable(st, e)) { G.emit('text', { x: e.x, y: e.y, t: '不動', c: '#bbbbbb' }); return; }
    const d = G.edef(e);
    if (e.kind === 'enemy' && d.heavy) dist -= 1;
    if (e.kind === 'player') dist -= G.mod(st, 'stability');
    const roll = e.kind === 'obj' && d.roll;
    if (roll) { dist = 30; G.combo(st, 'boulder', e.x, e.y); }
    if (dist <= 0) return;
    const dx = D[dir][0], dy = D[dir][1];
    let steps = dist, guard = 0, slid = false;
    while (steps > 0 && guard++ < 40) {
      const nx = e.x + dx, ny = e.y + dy;
      if (G.blocksAt(st, nx, ny)) {
        G.emit('bump', { x: e.x, y: e.y, dir });
        G.breakTile(st, nx, ny);
        if (roll) return;
        let c = G.colDmg(st, src);
        if (src.by === 'player' && G.asc(st, 'd_rampart') && e.kind === 'enemy') c *= 2;
        if (e.kind !== 'obj') G.combo(st, 'slam', e.x, e.y);
        const ex = e.x, ey = e.y;
        G.damage(st, e, c, { by: src.by, eid: src.eid, kind: 'collision' });
        collisionExtras(st, src, ex, ey, [e.id]);
        return;
      }
      const o = G.entAt(st, nx, ny);
      if (o) {
        G.emit('bump', { x: e.x, y: e.y, dir });
        const ex = e.x, ey = e.y;
        if (roll) {
          G.damage(st, o, 3, { by: src.by, eid: src.eid, kind: 'collision' });
          if (!o.dead && G.leg(st, 'galeRing') && src.by === 'player') G.push(st, o, dir, 1, src);
          return;
        }
        const c = G.colDmg(st, src);
        G.combo(st, 'collide', ex, ey);
        G.damage(st, e, c, { by: src.by, eid: src.eid, kind: 'collision' });
        G.damage(st, o, c, { by: src.by, eid: src.eid, kind: 'collision' });
        collisionExtras(st, src, ex, ey, [e.id, o.id]);
        if (src.by === 'player' && G.leg(st, 'galeRing') && steps > 0 && !o.dead && !G.immovable(st, o)) {
          G.combo(st, 'newton', o.x, o.y);
          G.push(st, o, dir, steps, src);
        }
        return;
      }
      steps--;
      G.emit('path', { x: nx, y: ny });
      if (G.stepTo(st, e, nx, ny, src, true)) return;
      if (steps === 0 && G.tile(st, e.x, e.y) === T.ICE) {
        steps = 1;
        if (!slid) { slid = true; G.combo(st, 'slide', e.x, e.y); }
        if (e.kind === 'enemy' && G.leg(st, 'frostStep')) G.damage(st, e, 1, { by: 'player', kind: 'collision' });
        if (e.dead) return;
      }
    }
  };

  // returns true if the unit must stop (died, fell, stuck)
  G.enterTile = function (st, e, src, forced, dir) {
    const t = G.tile(st, e.x, e.y);
    const fly = G.isFlying(st, e);
    const byP = src && src.by === 'player';
    if (forced && byP && e.kind === 'enemy') {
      e.huntT = st.turn;
      const hb = G.ascRank(st, 'h_bind');
      if (hb && !G.unstoppable(e)) { e.root = Math.max(e.root || 0, hb >= 3 ? 2 : 1); if (hb >= 2) e.mark = 1; }
    }
    if (t === T.CHASM && !fly) {
      if (e.kind === 'player') {
        G.damage(st, e, 4, { by: 'env', kind: 'fall' });
        if (!e.dead) { st.fell = true; G.log(st, '你跌入了深淵……', 'bad'); }
        return true;
      }
      G.emit('fall', { x: e.x, y: e.y });
      if (e.kind === 'obj') { e.dead = true; return true; }
      if (e.kind === 'enemy' && G.edef(e).boss) return true;
      G.combo(st, 'abyss', e.x, e.y);
      G.kill(st, e, { by: byP ? 'player' : 'env', kind: 'fall' });
      return true;
    }
    if (t === T.PORTAL && st.map.portals) {
      for (const p of st.map.portals) {
        let tx = null, ty = null;
        if (p[0] === e.x && p[1] === e.y) { tx = p[2]; ty = p[3]; } else if (p[2] === e.x && p[3] === e.y) { tx = p[0]; ty = p[1]; }
        if (tx == null) continue;
        if (!G.entAt(st, tx, ty)) {
          G.emit('blink', { x0: e.x, y0: e.y, x1: tx, y1: ty, c: '#b080ff' });
          e.x = tx; e.y = ty;
          if (forced) G.combo(st, 'portal', tx, ty);
        }
        break;
      }
    }
    if (e.kind === 'obj') {
      if (t === T.FIRE || t === T.LAVA) { if (G.edef(e).burst) G.damage(st, e, 1, { by: src ? src.by : 'env', kind: 'fire' }); }
      if (t === T.LAVA && !e.dead && G.edef(e).roll) { /* boulders cool lava */ G.setT(st, e.x, e.y, T.FLOOR); }
      return e.dead || (forced && t === T.MUD);
    }
    if (t === T.LAVA && !fly) {
      if (!G.fireImmune(st, e)) {
        if (forced && e.kind === 'enemy') G.combo(st, 'lavapush', e.x, e.y);
        G.emit('fire', { x: e.x, y: e.y });
        G.damage(st, e, 4, { by: byP ? 'player' : 'env', kind: 'lava' });
        if (!e.dead) G.applyBurn(st, e, byP ? 'player' : 'env');
      }
      if (e.dead) return true;
    }
    if (t === T.SPIKES && !fly) { G.emit('text', { x: e.x, y: e.y, t: '尖刺', c: '#e0e0e0' }); G.damage(st, e, 2, { by: byP ? 'player' : 'env', kind: 'trap' }); if (e.dead) return true; }
    if (t === T.BRAMBLE && !fly) { G.damage(st, e, 1, { by: byP ? 'player' : 'env', kind: 'trap' }); if (e.dead) return true; G.applyBleed(st, e, 2, byP ? 'player' : 'env'); }
    if (t === T.FIRE && !G.fireImmune(st, e)) G.applyBurn(st, e, byP ? 'player' : 'env');
    if (t === T.WATER && e.burn) e.burn = 0;
    if (t === T.WEB && !(e.kind === 'player' && G.leg(st, 'unmoving')) && !(e.kind === 'enemy' && (G.edef(e).webImmune || G.unstoppable(e)))) {
      e.root = Math.max(e.root || 0, e.kind === 'player' ? 2 : 1);
      G.setT(st, e.x, e.y, T.FLOOR);
      G.emit('text', { x: e.x, y: e.y, t: '定身', c: '#d0c0a0' });
    }
    // player runes
    if (e.kind === 'enemy' && st.traps.length) {
      const ti = st.traps.findIndex((tr) => tr.x === e.x && tr.y === e.y);
      if (ti >= 0) {
        const tr = st.traps[ti];
        tr.uses = (tr.uses || 0) + 1;
        if (!G.asc(st, 'r_eternal') || tr.uses >= 2) st.traps.splice(ti, 1);
        G.combo(st, 'runetrap', e.x, e.y);
        G.emit('boom', { x: e.x, y: e.y, r: 0, c: '#80c0ff' });
        const tx = e.x, ty = e.y;
        if (G.asc(st, 'h_jaw') && !G.unstoppable(e)) { e.root = Math.max(e.root || 0, 1 + G.ascRank(st, 'h_jaw')); e.mark = 1; }
        const ts = Object.assign({}, tr.s, { dmg: (tr.s.dmg || 0) + G.mod(st, 'trapDmg') });
        G.hitTile(st, ts, tx, ty, { pushDir: dir != null && dir >= 0 ? dir : -1, ox: tx - (dir >= 0 ? D[dir][0] : 0), oy: ty - (dir >= 0 ? D[dir][1] : 0) });
        if (G.asc(st, 'r_eternal')) G.burstAt(st, Object.assign({}, tr.s, { burst: Math.max(1, tr.s.burst || 0) }), tx, ty);
        if (G.asc(st, 'h_lure')) G.implode(st, tx, ty, e.id, 2);
        return true;
      }
    }
    if (e.kind === 'player') {
      G.pickup(st);
      if (t === T.STAIRS) st.onStairs = true;
    }
    if (forced && t === T.MUD) return true;
    return e.dead;
  };

  // ================================================================ items on ground
  G.dropItem = function (st, x, y, item) {
    if (!item) return;
    let spot = null;
    for (let r = 0; r <= 3 && !spot; r++) {
      for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = x + dx, ny = y + dy, t = G.tile(st, nx, ny);
        if (G.blocksT(t) || t === T.CHASM || t === T.LAVA || t === T.STAIRS) continue;
        const o = G.entAt(st, nx, ny);
        if (o && o.kind === 'obj') continue;
        if (r > 0 && st.ground.some((g) => g.x === nx && g.y === ny)) continue;
        spot = [nx, ny];
      }
    }
    if (!spot) spot = [x, y];
    st.ground.push({ x: spot[0], y: spot[1], item });
    G.emit('loot', { x: spot[0], y: spot[1], r: item.rarity });
  };
  G.pickup = function (st) {
    const P = G.P(st);
    for (let i = st.ground.length - 1; i >= 0; i--) {
      const g = st.ground[i];
      if (g.x !== P.x || g.y !== P.y) continue;
      if (g.item.kind === 'quest') {
        st.ground.splice(i, 1);
        const txt = G.campQuestPickup(st, g.item);
        G.log(st, `取得：${g.item.name}`, 'r3');
        G.emit('pickup', { x: P.x, y: P.y, r: 3 });
        G.emit('questitem', { name: g.item.name, text: txt });
        continue;
      }
      if (g.item.kind === 'mat') {
        st.mats[g.item.mat] = (st.mats[g.item.mat] || 0) + g.item.n;
        st.ground.splice(i, 1);
        G.log(st, `拾取：${G.MATS[g.item.mat].name} ×${g.item.n}`, 'r' + Math.max(0, G.MATS[g.item.mat].r));
        G.emit('pickup', { x: P.x, y: P.y, r: G.MATS[g.item.mat].r, mat: 1 });
        continue;
      }
      const slot = st.inv.bag.indexOf(null);
      if (slot < 0) { G.log(st, '背包已滿！分解一些物品來騰出空間。', 'warn'); return; }
      st.inv.bag[slot] = g.item;
      st.ground.splice(i, 1);
      G.log(st, `拾取：${G.itemName(g.item)}`, 'r' + g.item.rarity);
      G.emit('pickup', { x: P.x, y: P.y, r: g.item.rarity });
      G.discoverItem(g.item);
    }
  };
  G.discoverItem = function (it) {
    if (it.kind === 'tablet') G.discover('cores', it.core);
    if (it.kind === 'support') G.discover('supports', it.sup);
    if (it.leg) G.discover('legends', it.leg);
    if (it.sockets) for (const s of it.sockets) if (s) G.discover('supports', s);
  };

  // ================================================================ stats
  G.recalc = function (st) {
    const m = {};
    const add = (k, v) => { m[k] = (m[k] || 0) + v; };
    let armorHp = 0;
    for (const slot of G.GEAR_SLOTS) {
      const it = st.inv.gear[slot];
      if (!it) continue;
      for (const a of it.affixes) add(a.k, a.v);
      if (it.imp) for (const a of it.imp) add(a.k, a.v);
      if (it.ins) add(it.ins.k, it.ins.v);
      if (it.cmods) for (const a of it.cmods) add(a.k, a.v);
      if (it.leg) add('leg_' + it.leg, 1);
      if (it.kind === 'armor' && G.ARMORS[it.base]) armorHp += G.ARMORS[it.base].hp + Math.floor((it.ilvl || 1) / 4);
    }
    for (const b of st.boons) for (const [k, v] of G.BOONS[b].aff) add(k, v);
    if (G.ascMods) G.ascMods(st, add);
    if (G.storyMods) G.storyMods(st, add);
    if (st.story && st.story.broken) add('dmgTakenPct', 10 * st.story.broken);
    if (m.leg_bloodPact) { add('maxHp', -6); add('cdr', 1); }
    if (m.leg_frostHeart) add('freezeDur', 1);
    if (m.leg_unmoving) add('waitBlock', 4);
    if (m.leg_hourglass) add('undo', 2);
    if (m.leg_gravity) add('meleePush', 1);
    if (m.leg_seerHood) add('vision', 3);
    if (m.leg_heartAbyss) add('flaskMax', -1);
    st.rawMods = Object.assign({}, m);
    for (const k in G.CAPS) if (m[k] > G.CAPS[k]) m[k] = G.CAPS[k];
    add('maxHp', armorHp);
    st.mods = m;
    const P = G.P(st);
    let mhp = st.baseHp + (m.maxHp || 0);
    if (m.maxHpPct) mhp = Math.round(mhp * (1 + m.maxHpPct / 100));
    P.mhp = Math.max(4, mhp);
    P.hp = Math.min(P.hp, P.mhp);
    st.flask.max = Math.max(1, 3 + (m.flaskMax || 0));
    st.flask.charges = Math.min(st.flask.charges, st.flask.max);
  };
  G.flaskNeed = (st) => Math.max(2, 5 - G.mod(st, 'flaskKills') + Math.floor((st.tier || 0) / 2));
  G.flaskHeal = (st) => { const P = G.P(st); let h = Math.ceil(P.mhp * 0.35) + G.mod(st, 'flaskHeal') - G.mod(st, 'flaskLess'); if (st.mutators.indexOf('cursed') >= 0) h = Math.ceil(h / 2); return Math.max(1, h); };
  G.weaponDmg = (it) => { const wd = G.WEAPONS[it ? it.base : 'fist'] || G.FIST; return wd.dmg + (it ? Math.floor((it.ilvl || 1) / 5) : 0); };
  G.meleeBase = (st) => G.weaponDmg(st.inv.gear.weapon) + G.mod(st, 'meleeDmg') + (st.floorFlags.soul || 0);

  // ================================================================ awareness
  G.updateAwake = function (st) {
    const P = G.P(st);
    const r = G.vision(st);
    const vis = G.computeFov(st, P.x, P.y, r);
    const wakeR = st.mutators.indexOf('dark') >= 0 ? 3 : 5;
    const w = st.map.w;
    for (const e of st.ents) {
      if (e.kind !== 'enemy' || e.dead) continue;
      if (!vis[e.y * w + e.x]) continue;
      G.discover('enemies', e.type);
      for (const a of e.elite) G.discover('elites', a);
      if (!e.awake && (G.edef(e).boss || G.cheb(P.x, P.y, e.x, e.y) <= wakeR)) G.wake(st, e);
    }
    for (let i = 0; i < vis.length; i++) if (vis[i]) st.map.seen[i] = 1;
    G.lastVis = vis;
    return vis;
  };

  // ================================================================ player actions
  G.melee = function (st, dir) {
    const P = G.P(st);
    const w = st.inv.gear.weapon;
    const wt = w ? w.base : 'fist';
    const il = w ? (w.ilvl || 1) : 1;
    const mom = st.momentum || 0; st.momentum = 0;
    const s = {
      by: 'player', melee: true, dmg: G.meleeBase(st) + mom,
      push: G.mod(st, 'meleePush') + (wt === 'hammer' ? 1 : 0),
      fire: G.mod(st, 'meleeBurn') > 0, mark: G.mod(st, 'meleeMark') > 0, storm: G.leg(st, 'conductor') || G.leg(st, 'stormGrip'),
      chainN: G.leg(st, 'stormGrip') ? 2 : 1, chainDmg: 1,
      poison: G.mod(st, 'meleePoison') > 0 ? 2 : 0, bleed: G.mod(st, 'meleeBleed') > 0 || wt === 'scythe' ? 3 : 0,
      root: wt === 'mace' ? 1 : 0, flail: wt === 'flail',
    };
    const dx = D[dir][0], dy = D[dir][1];
    const tx = P.x + dx, ty = P.y + dy;
    G.emit('swing', { x: P.x, y: P.y, dir, w: wt });
    const main = G.entAt(st, tx, ty);
    let dmg = s.dmg;
    if (wt === 'dagger' && main && main.kind === 'enemy' && (main.burn || main.frz || main.mark || main.root || main.poison || main.bleed || main.daze || main.expose || !main.awake)) dmg += 3 + Math.floor(il / 5);
    if (wt === 'rapier' && st.prevMoved) dmg += 2 + Math.floor(il / 6);
    if (wt === 'flail' && main) main.block = 0;
    if (wt === 'spear') G.hitTile(st, Object.assign({}, s, { push: 0 }), tx + dx, ty + dy, { dmg, push: 0 });
    G.hitTile(st, s, tx, ty, { dmg, pushDir: dir });
    if (wt === 'axe') {
      for (const k of [-1, 1]) {
        const sd = G.rot(dir, k);
        G.hitTile(st, Object.assign({}, s, { fire: false }), P.x + D[sd][0], P.y + D[sd][1], { dmg: Math.max(1, dmg - 1), push: 0 });
      }
    }
    const cl = G.ascRank(st, 'w_cleave');
    if (cl && wt !== 'axe') {
      for (const k of [-1, 1]) { const sd = G.rot(dir, k); const o = G.entAt(st, P.x + D[sd][0], P.y + D[sd][1]); if (o && o.kind === 'enemy') G.hitTile(st, Object.assign({}, s, { fire: false }), o.x, o.y, { dmg: Math.max(1, dmg - (cl >= 2 ? 0 : 1)), push: cl >= 3 ? 1 : 0, pushDir: sd }); }
    }
    if (main && main.kind === 'enemy') G.grit(st);
    if (wt === 'staff' && main && main.kind === 'enemy') G.reduceCds(st, 1);
    if (G.leg(st, 'soulEater')) {
      const k = st.floorKills || 0;
      st.floorFlags.soul = Math.floor(k / 4);
    }
  };

  G.tryMove = function (st, dir) {
    const P = G.P(st);
    const nx = P.x + D[dir][0], ny = P.y + D[dir][1];
    const o = G.entAt(st, nx, ny);
    if (o) {
      if (o.kind === 'enemy') { G.melee(st, dir); return { ok: true }; }
      if (o.kind === 'obj') {
        const d = G.edef(o);
        if (d.interact && !o.used) return { ok: false, interact: o.id };
        if (d.pushable) { G.push(st, o, dir, 1, { by: 'player' }); return { ok: true }; }
        if (d.tesla) { G.teslaDischarge(st, o); return { ok: true }; }
      }
      if (o.kind === 'ally') {
        if (P.root > 0) return { ok: false };
        const ox = P.x, oy = P.y;
        P.x = o.x; P.y = o.y; o.x = ox; o.y = oy;
        G.enterTile(st, P, { by: 'env' }, false, dir);
        return { ok: true, moved: true };
      }
      return { ok: false };
    }
    if (P.root > 0) { G.log(st, '你被定身了，無法移動！（仍可攻擊或施法）', 'warn'); return { ok: false }; }
    if (!G.walkable(st, nx, ny, P)) return { ok: false };
    const ox = P.x, oy = P.y;
    if (G.leg(st, 'emberWalk')) G.ignite(st, ox, oy, 'player');
    const mm = G.mod(st, 'momentum');
    if (mm) st.momentum = Math.min(mm, (st.momentum || 0) + 1);
    G.stepTo(st, P, nx, ny, { by: 'env' }, false);
    G.emit('step', { x: P.x, y: P.y, tile: G.tile(st, P.x, P.y), dir });
    const mb = G.mod(st, 'moveBlock'); if (mb && !P.dead) P.block += mb;
    if (G.leg(st, 'quakeStep') && !P.dead) {
      for (const [ddx, ddy] of D) { const o = G.entAt(st, P.x + ddx, P.y + ddy); if (o && o.kind === 'enemy') { G.damage(st, o, 1, { by: 'player', kind: 'collision' }); if (!o.dead) G.push(st, o, G.dirOf(ddx, ddy), 1, { by: 'player' }); } }
      G.emit('shake', { n: 3 });
    }
    if (G.leg(st, 'frostStep') && !P.dead) for (const [ddx, ddy] of D) if (G.tile(st, P.x + ddx, P.y + ddy) === T.WATER) G.freezeTile(st, P.x + ddx, P.y + ddy);
    return { ok: true, moved: true };
  };

  G.drinkFlask = function (st) {
    const P = G.P(st);
    if (st.flask.charges <= 0) { G.log(st, '血瓶已經空了。擊殺敵人可以重新充能。', 'warn'); return false; }
    if (P.hp >= P.mhp) { G.log(st, '你的生命已經是滿的。', 'warn'); return false; }
    const h = G.flaskHeal(st);
    st.flask.charges--;
    if (st.origin === 'alchemist') {
      G.emit('boom', { x: P.x, y: P.y, r: 1, small: true, c: '#a0e040' });
      for (const [dx, dy] of D) { const o = G.entAt(st, P.x + dx, P.y + dy); if (o && o.kind === 'enemy') { G.applyPoison(st, o, 3, 'player'); if (!o.dead) G.applyBurn(st, o, 'player'); } }
    }
    if (G.asc(st, 'a_tonic')) P.block += 4 * G.ascRank(st, 'a_tonic');
    if (G.asc(st, 'a_elixir')) st.elixirT = st.turn + 3;
    if (G.mod(st, 'cdOnFlask')) G.reduceCds(st, G.mod(st, 'cdOnFlask'));
    P.burn = 0; P.poison = 0; P.bleed = 0;
    G.heal(st, P, h);
    G.log(st, '你喝下血瓶，回復了生命並清除了燃燒、劇毒與流血。', 'good');
    return true;
  };

  G.act = function (st, a) {
    if (st.over) return { used: false };
    st.actionKills = 0;
    st.overloadUsed = false;
    st.onStairs = false;
    const P = G.P(st);
    let used = false, res = null;
    st.lastMoveDir = -1;
    st.prevMoved = !!st._moved; st._moved = false;
    if (a.t === 'move') {
      res = G.tryMove(st, a.dir); used = res.ok;
      if (res.moved) {
        st.lastMoveDir = a.dir; st._moved = true;
        if (G.leg(st, 'windwalker') && !P.dead && (st.windCd || 0) <= 0) { st.windCd = G.asc(st, 's_step') ? 4 - G.ascRank(st, 's_step') : 3; st.extraTurn = true; G.emit('text', { x: P.x, y: P.y, t: '風行', c: '#c0f0ff' }); }
      }
    }
    else if (a.t === 'wait') {
      if (G.asc(st, 'd_mountain')) G.heal(st, P, Math.ceil(P.mhp * 0.06));
      const b = G.mod(st, 'waitBlock');
      if (b) { P.block += b; G.emit('text', { x: P.x, y: P.y, t: '+' + b + ' 格擋', c: '#7ab8ff' }); }
      used = true;
    } else if (a.t === 'skill') used = G.castSkill(st, a.slot, a.tg);
    else if (a.t === 'flask') used = G.drinkFlask(st);
    else if (a.t === 'pass') used = true;
    if (used) G.endPlayerTurn(st);
    return { used, interact: res && res.interact };
  };

  G.endPlayerTurn = function (st) {
    const P = G.P(st);
    if (P.root > 0) P.root--;
    if (st.extraTurn && !P.dead) {
      st.extraTurn = false;
      G.updateAwake(st);
      G.cleanup(st);
      return;
    }
    st.extraTurn = false;
    G.worldTick(st);
    if (!P.dead) G.allyPhase(st);
    if (!P.dead) G.enemyPhase(st);
    if (!P.dead) G.startPlayerTurn(st);
    G.cleanup(st);
    st.stats.turns++;
  };

  G.startPlayerTurn = function (st) {
    const P = G.P(st);
    st.turn++;
    if (G.asc(st, 'd_judge') && (st.blockAcc || 0) >= 6 && !P.dead) {
      const n = st.blockAcc;
      G.emit('boom', { x: P.x, y: P.y, r: 1, ring: true, c: '#ffd070' });
      G.emit('text', { x: P.x, y: P.y, t: '審判', c: '#ffd070' });
      for (const [dx, dy] of D) { const o = G.entAt(st, P.x + dx, P.y + dy); if (o && o.kind === 'enemy') G.damage(st, o, n, { by: 'player', kind: 'skill', ox: P.x, oy: P.y }); }
    }
    st.blockAcc = 0;
    P.block = st.origin === 'warden' ? Math.floor(P.block / 2) : 0;
    st.gritN = 0;
    if (G.asc(st, 't_frenzy') && st.turn % 4 === 0) {
      let best = null, bd = 99;
      for (const o of st.ents) { if (o.dead || o.kind !== 'enemy' || !o.awake || G.edef(o).boss || o.charm > 0) continue; const dd = G.cheb(o.x, o.y, P.x, P.y); if (dd < bd) { bd = dd; best = o; } }
      if (best && bd <= 6) G.applyCharm(st, best, 1);
    }
    st.reaverUsed = false;
    if (st.windCd > 0) st.windCd--;
    const rg = G.mod(st, 'regen'); if (rg && st.turn % 3 === 0) G.heal(st, P, rg);
    for (const t of st.inv.skills) if (t && t.cdLeft > 0) t.cdLeft--;
    if (st.pending.length) {
      const now = st.pending.filter((p) => (p.at || 0) <= st.turn);
      st.pending = st.pending.filter((p) => (p.at || 0) > st.turn);
      for (const p of now) G.resolvePending(st, p);
    }
    for (const e of st.ents) if (e.kind === 'obj' && e.cd > 0) e.cd--;
    G.updateAwake(st);
  };

  G.cleanup = function (st) {
    st.ents = st.ents.filter((e, i) => i === 0 || !e.dead);
  };

  G.worldTick = function (st) {
    const m = st.map;
    // statuses & standing hazards
    for (const e of st.ents) {
      if (e.dead) continue;
      const t = G.tile(st, e.x, e.y);
      if (e.kind === 'obj') {
        if ((t === T.FIRE) && G.edef(e).burst) G.damage(st, e, 1, { by: 'env', kind: 'fire' });
        continue;
      }
      if (t === T.FIRE && !G.fireImmune(st, e)) G.applyBurn(st, e, e.burnBy || 'env');
      if (G.cloudAt(st, e.x, e.y) === 1 && !(e.kind === 'player' && G.mod(st, 'gasImmune'))) { e.poison = Math.min(20, (e.poison || 0) + 1); e.poisonBy = e.poisonBy || 'env'; }
      if (e.burn > 0) {
        e.burn--;
        const n = 1 + (e.kind === 'enemy' ? G.mod(st, 'burnDmg') : 0);
        G.damage(st, e, n, { by: e.burnBy === 'player' ? 'player' : 'env', kind: 'fire' });
      }
      if (!e.dead && e.poison > 0) {
        const pp = e.poisonBy === 'player' && e.kind === 'enemy';
        G.damage(st, e, 1 + (pp ? G.ascRank(st, 's_corrode') : 0), { by: e.poisonBy === 'player' ? 'player' : 'env', kind: 'poison' });
        e.poison--;
        if (!e.dead && pp && e.poison > 0 && G.asc(st, 's_toxin') && !G.edef(e).boss && e.hp <= e.poison * 2 * G.ws(st)) { G.emit('text', { x: e.x, y: e.y, t: '毒斃', c: '#a0e040' }); G.kill(st, e, { by: 'player', kind: 'poison' }); }
      }
      if (!e.dead && e.bleed > 0) e.bleed--;
      if (e.expose > 0) e.expose--;
      if (e.linkT > 0) { e.linkT--; if (!e.linkT) e.link = null; }
      if (!e.dead && e.frz > 0 && e.kind === 'enemy' && G.leg(st, 'frostbite')) G.damage(st, e, 2, { by: 'player', kind: 'frostbite' });
    }
    // vents
    const vented = st.ents.filter((e) => !e.dead && G.tile(st, e.x, e.y) === T.VENT && !G.isFlying(st, e) && !G.immovable(st, e));
    for (const e of vented) {
      if (e.dead) continue;
      const dir = m.tm[e.y * m.w + e.x] & 7;
      const before = e.hp;
      G.emit('gust', { x: e.x, y: e.y, dir });
      G.push(st, e, dir, 1, { by: 'env' });
      if (e.kind === 'enemy' && (e.dead || e.hp < before)) G.combo(st, 'vent', e.x, e.y);
    }
    // terrain timers
    const spread = [];
    for (let i = 0; i < m.t.length; i++) {
      const t = m.t[i];
      if (t === T.FIRE) {
        const x = i % m.w, y = (i / m.w) | 0;
        for (const [dx, dy] of G.DIRS4) {
          const nt = G.tile(st, x + dx, y + dy);
          if (G.TERR[nt].burn) spread.push([x + dx, y + dy]);
        }
        if (--m.tm[i] <= 0) { m.t[i] = T.FLOOR; m.tm[i] = 0; }
      } else if (t === T.STONE) {
        if (--m.tm[i] <= 0) { m.t[i] = T.FLOOR; m.tm[i] = 0; G.emit('crumble', { x: i % m.w, y: (i / m.w) | 0 }); }
      } else if (t === T.CHASM && m.tm[i] > 0) {
        if (--m.tm[i] <= 0) { m.t[i] = T.FLOOR; m.tm[i] = 0; G.emit('stone', { x: i % m.w, y: (i / m.w) | 0 }); }
      }
      if (m.cl[i]) { if (--m.ct[i] <= 0) { m.cl[i] = 0; m.ct[i] = 0; } }
    }
    if (spread.length) {
      let any = false;
      for (const [x, y] of spread) {
        const t = G.tile(st, x, y);
        if (!G.TERR[t].burn) continue;
        any = true;
        G.setT(st, x, y, T.FIRE, 3);
        G.emit('fire', { x, y });
        if (G.cloudAt(st, x, y) === 1) G.gasBlast(st, x, y, 'env');
        const e = G.entAt(st, x, y);
        if (e) { if (e.kind === 'obj') { if (G.edef(e).burst) G.damage(st, e, 1, { by: 'env', kind: 'fire' }); } else G.applyBurn(st, e, 'env'); }
      }
      if (any) G.combo(st, 'ignite');
    }
    // quake mutator
    if (st.mutators.indexOf('quake') >= 0 && st.turn % 5 === 0) {
      const P = G.P(st), cand = [];
      for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
        const x = P.x + dx, y = P.y + dy;
        if (G.floorLike(G.tile(st, x, y))) cand.push([x, y]);
      }
      G.shuffle(st, cand);
      for (const [x, y] of cand.slice(0, 6)) st.pending.push({ k: 'rock', x, y, r: 0, at: st.turn + 2 });
      G.log(st, '地面在震動……注意落石標記！', 'warn');
    }
  };

  // ================================================================ allies
  G.allyPhase = function (st) {
    const allies = st.ents.filter((e) => e.kind === 'ally' && !e.dead);
    for (const a of allies) {
      if (a.dead) continue;
      if (a.type === 'decoy') {
        if (--a.timer <= 0) { G.emit('text', { x: a.x, y: a.y, t: '消散', c: '#a0d0ff' }); G.kill(st, a, { by: 'player', kind: 'expire' }); }
        continue;
      }
      if (a.burn || a.poison) { /* handled in worldTick */ }
      if (a.root > 0) { a.root--; continue; }
      const foes = st.ents.filter((e) => G.isFoe(e) && e.awake && G.cheb(e.x, e.y, a.x, a.y) <= 8);
      if (!foes.length) continue;
      foes.sort((p, q) => G.cheb(p.x, p.y, a.x, a.y) - G.cheb(q.x, q.y, a.x, a.y) || p.id - q.id);
      const f = foes[0];
      const ad = G.ALLIES[a.type];
      if (ad.range && G.cheb(f.x, f.y, a.x, a.y) > 1) {
        let shot = null;
        for (let k = 0; k < 8 && !shot; k++) { const r = G.traceLine(st, a.x, a.y, k, ad.range, a, false); const t = r.ents[0]; if (t && G.isFoe(t)) shot = { t, r, k }; }
        if (shot) {
          G.emit('eproj', { x0: a.x, y0: a.y, x1: shot.t.x, y1: shot.t.y, c: ad.color, id: a.id });
          G.damage(st, shot.t, a.adm || (ad.dmg + G.mod(st, 'allyDmg')), { by: 'ally', kind: 'attack', ox: a.x, oy: a.y });
          continue;
        }
      }
      if (G.cheb(f.x, f.y, a.x, a.y) === 1) {
        G.emit('slash', { x: f.x, y: f.y, c: a.type === 'skeleton' ? '#a0f0c0' : '#80e8a0' });
        G.emit('eattack', { id: a.id, x: a.x, y: a.y, dir: G.dirOf(f.x - a.x, f.y - a.y) });
        if (a.sk) G.hitEntity(st, Object.assign({}, a.sk, { _hit: null }), f, { dmg: a.adm || 1, ox: a.x, oy: a.y, pushDir: G.dirOf(f.x - a.x, f.y - a.y) });
        else G.damage(st, f, a.adm || (G.ALLIES[a.type].dmg + G.mod(st, 'allyDmg')), { by: 'ally', kind: 'attack', ox: a.x, oy: a.y });
        continue;
      }
      const dist = G.distMap(st, f.x, f.y);
      let best = null, bd = dist[a.y * st.map.w + a.x];
      for (const [dx, dy] of D) {
        const nx = a.x + dx, ny = a.y + dy;
        if (!G.walkable(st, nx, ny, a) || G.entAt(st, nx, ny) || G.TERR[G.tile(st, nx, ny)].hazard) continue;
        const v = dist[ny * st.map.w + nx];
        if (v < bd) { bd = v; best = [nx, ny]; }
      }
      if (best) G.stepTo(st, a, best[0], best[1], { by: 'env' }, false);
    }
  };

  // ================================================================ floors
  G.genDescent = function (st) {
    const R = { rng: G.hash(st.seed, st.depth * 31 + 7, 4242) };
    const next = st.depth + 1;
    const pool = Object.keys(G.MUTATORS);
    const pickMut = (n) => G.shuffle(R, pool.slice()).slice(0, Math.min(n, pool.length));
    const biomes = Object.keys(G.BIOMES).filter((b) => G.BIOMES[b].minDepth <= next);
    const abyssBase = next > 10 ? 1 + Math.floor((next - 11) / 3) : 0;
    if (G.isBossDepth(next)) {
      const bt = G.bossTypeFor(next);
      return [{ boss: true, mut: abyssBase ? pickMut(Math.min(abyssBase, 4)) : [], reward: 'boss', biome: G.BIOME_OF_BOSS[bt] }];
    }
    const rewards = G.shuffle(R, ['treasure', 'merchant', 'shrine', 'elite', 'gold', 'armory', 'forge']);
    const n = next <= 2 ? 2 : 3;
    const bs = G.shuffle(R, biomes.slice());
    const opts = [];
    for (let i = 0; i < n; i++) {
      let cnt;
      if (next <= 3) cnt = i === 0 ? 0 : 1;
      else if (next <= 10) cnt = [G.ri(R, 0, 1), G.ri(R, 1, 2), G.ri(R, 2, 3)][i];
      else cnt = Math.min(6, abyssBase + i + G.ri(R, 0, 1));
      opts.push({ mut: pickMut(cnt), reward: rewards[i], biome: i === 0 && G.chance(R, 0.4) ? st.biome : bs[i % bs.length] });
    }
    return opts;
  };
  G.REWARDS = {
    treasure: { name: '寶藏', desc: '多一個寶箱，戰利品品質 +1。' },
    merchant: { name: '商人', desc: '這層必定有流浪商人。' },
    shrine: { name: '神龕', desc: '這層必定有祝福神龕。' },
    elite: { name: '獵物', desc: '多一群精英怪；精英掉落品質 +2。' },
    gold: { name: '財富', desc: '敵人掉落的金幣加倍。' },
    armory: { name: '武庫', desc: '多一個寶箱，必定含有技能石板與支援符文。' },
    forge: { name: '熔爐', desc: '這層有符文熔爐，可以為技能石板增加插槽。' },
    boss: { name: '首領', desc: '深淵的守門者在此等待。擊敗它獲得傳奇戰利品。' },
  };

  G.floorUndo = (st) => st.mutators.indexOf('cursed') >= 0 ? 0 : Math.max(0, (st.baseUndo || 0) + G.mod(st, 'undo'));
  G.descend = function (st, opt) {
    st.depth++;
    st.stats.maxDepth = Math.max(st.stats.maxDepth, st.depth);
    st.mutators = (opt && opt.mut) ? opt.mut.slice() : [];
    st.reward = (opt && opt.reward) || null;
    st.biome = (opt && opt.biome) || st.biome || 'crypt';
    if (G.isBossDepth(st.depth)) st.biome = G.BIOME_OF_BOSS[G.bossTypeFor(st.depth)];
    st.lootBonus = st.mutators.length + Math.floor(st.depth / 4) + (st.tier || 0);
    const P = G.P(st);
    const dh = G.mod(st, 'descendHeal'); if (dh) G.heal(st, P, dh);
    st.floorKills = 0;
    st.fell = false; st.onStairs = false; st.momentum = 0; st.extraTurn = false;
    for (const t of st.inv.skills) if (t) t.cdLeft = 0;
    for (const m of st.mutators) G.discover('mutators', m);
    G.discover('biomes', st.biome);
    G.recalc(st);
    st.undo = G.floorUndo(st);
    G.genFloor(st);
    G.log(st, `你進入了深淵第 ${st.depth} 層：${G.BIOMES[st.biome].name}。`, 'depth');
  };

  G.bossDeath = function (st, e) {
    st.stats.bosses++;
    G.ascGain(st, G.ASC_BOSS_PTS, '擊敗首領');
    G.setT(st, e.x, e.y, T.STAIRS);
    const b = st.lootBonus + 3;
    const legs = st.pool.legends;
    G.dropItem(st, e.x, e.y, legs.length ? G.mkLegend(st, G.pick(st, legs)) : G.genItem(st, { rarity: 2 }));
    G.dropItem(st, e.x, e.y, G.genItem(st, { kind: 'tablet', rarity: 2 }));
    G.dropItem(st, e.x, e.y, G.genItem(st, { kind: 'support' }));
    G.dropItem(st, e.x, e.y, G.genItem(st, { bonus: b, rarity: 2 }));
    for (let i = 0; i < 5 + (st.tier || 0); i++) G.dropItem(st, e.x, e.y, G.mkMat(st, G.rollMat(st, 3), 1));
    G.dropItem(st, e.x, e.y, G.mkMat(st, G.pick(st, ['ascend', 'exalt', 'fuse', 'corrupt', 'prism']), 1));
    G.log(st, `${G.ename(e)} 倒下了！通往更深處的階梯出現了。`, 'good');
    G.emit('shake', { n: 14 });
    for (const o of st.ents) if (o.kind === 'enemy' && !o.dead && o !== e) G.kill(st, o, { by: 'env', kind: 'fall' });
    if (st.mode === 'story') { G.campBossDown(st); if (st.story.zone === 'eye') st.victory = true; }
    else if (st.depth === 10) st.victory = true;
    if (G.storyBossDeath && st.story) G.storyBossDeath(st);
    G.log(st, '首領的殘骸散落著閃耀的通貨。', 'good');
  };

  // ================================================================ interactions
  G.openChest = function (st, o) {
    o.dead = true;
    const bonus = (o.bonus || 0) + st.lootBonus;
    let n = 1 + (G.chance(st, 0.4) ? 1 : 0);
    const items = [];
    if (o.armory) { items.push(G.genItem(st, { kind: 'tablet', bonus: bonus + 1 })); items.push(G.genItem(st, { kind: 'support' })); n = 0; }
    for (let i = 0; i < n; i++) items.push(G.genItem(st, { bonus }));
    const nm = 2 + G.ri(st, 0, 1) + (o.bonus || 0);
    for (let i = 0; i < nm; i++) items.push(G.mkMat(st, G.rollMat(st, bonus), 1));
    for (const it of items) G.dropItem(st, o.x, o.y, it);
    const g = Math.round((8 + st.depth * 3 + G.ri(st, 0, 10)) * (1 + G.mod(st, 'goldMul') * 0.25));
    st.gold += g;
    G.emit('gold', { x: o.x, y: o.y, n: g });
    G.emit('chest', { x: o.x, y: o.y });
    G.log(st, `你打開了寶箱，獲得 ${g} 金幣。`, 'good');
    G.cleanup(st);
  };
  G.takeBoon = function (st, o, id) {
    st.boons.push(id);
    o.used = true; o.dead = true;
    G.recalc(st);
    G.log(st, `你獲得了祝福【${G.BOONS[id].name}】。`, 'good');
    G.cleanup(st);
  };
  G.useObject = function (st, o) {
    const d = G.edef(o);
    if (o.used) return false;
    if (d.interact === 'bell') {
      o.used = true;
      if (G.campOnBell) G.campOnBell(st, o);
      G.emit('bell', { x: o.x, y: o.y });
      G.emit('boom', { x: o.x, y: o.y, r: 4, ring: true, c: '#e0c080' });
      G.emit('shake', { n: 6 });
      for (const e of st.ents) {
        if (e.kind !== 'enemy' || e.dead) continue;
        if (G.cheb(e.x, e.y, o.x, o.y) <= 4) G.applyDaze(st, e);
        if (G.cheb(e.x, e.y, o.x, o.y) <= 14) G.wake(st, e);
      }
      G.log(st, '鐘聲迴盪在整層地城。附近的敵人被震暈了——但其他的都醒了。', 'warn');
      return true;
    }
    if (d.interact === 'cage') {
      o.dead = true;
      G.mkAlly(st, 'captive', o.x, o.y);
      G.log(st, '你打開牢籠。獲救的傭兵加入了你！', 'good');
      G.cleanup(st);
      return true;
    }
    if (d.interact === 'fountain') {
      o.used = true;
      const P = G.P(st);
      G.heal(st, P, Math.ceil(P.mhp / 2));
      P.poison = 0; P.bleed = 0;
      G.log(st, '清涼的泉水洗去了你的傷痛。', 'good');
      return true;
    }
    return false;
  };
})();
