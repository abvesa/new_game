'use strict';
(function () {
  const T = G.T, D = G.DIRS8;

  // ================================================================ LOS / FOV
  function line(st, x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    for (;;) {
      if (x === x1 && y === y1) return true;
      if (!(x === x0 && y === y0) && G.opaqueAt(st, x, y)) return false;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }
  G.los = (st, x0, y0, x1, y1) => line(st, x0, y0, x1, y1) || line(st, x1, y1, x0, y0);
  G.computeFov = function (st, ox, oy, r) {
    const m = st.map, vis = new Uint8Array(m.w * m.h);
    for (let y = Math.max(0, oy - r); y <= Math.min(m.h - 1, oy + r); y++) {
      for (let x = Math.max(0, ox - r); x <= Math.min(m.w - 1, ox + r); x++) {
        const dx = x - ox, dy = y - oy;
        if (dx * dx + dy * dy > r * r + r) continue;
        if (G.los(st, ox, oy, x, y)) vis[y * m.w + x] = 1;
      }
    }
    return vis;
  };

  // ================================================================ helpers
  function newMap(w, h) {
    const n = w * h;
    return { w, h, t: new Array(n).fill(T.WALL), tm: new Array(n).fill(0), seen: new Array(n).fill(0), cl: new Array(n).fill(0), ct: new Array(n).fill(0), portals: [] };
  }
  function set(m, x, y, t, tm) { if (x > 0 && y > 0 && x < m.w - 1 && y < m.h - 1) { m.t[y * m.w + x] = t; m.tm[y * m.w + x] = tm || 0; } }
  function get(m, x, y) { return (x < 0 || y < 0 || x >= m.w || y >= m.h) ? T.WALL : m.t[y * m.w + x]; }
  const passT = (t) => !G.blocksT(t) && t !== T.CHASM && t !== T.LAVA;
  function bfs(m, sx, sy) {
    const dist = new Int32Array(m.w * m.h).fill(-1);
    const q = [sy * m.w + sx]; dist[q[0]] = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const i = q[qi], x = i % m.w, y = (i / m.w) | 0;
      for (const [dx, dy] of D) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
        const k = ny * m.w + nx;
        if (dist[k] >= 0 || !passT(m.t[k])) continue;
        dist[k] = dist[i] + 1; q.push(k);
      }
    }
    return dist;
  }
  function connected(m, sx, sy) {
    const dist = bfs(m, sx, sy);
    for (let i = 0; i < m.t.length; i++) if (passT(m.t[i]) && dist[i] < 0) return false;
    return true;
  }
  function blob(R, m, room, n, type, interior) {
    const x0 = room.x + (interior ? 1 : 0), x1 = room.x + room.w - 1 - (interior ? 1 : 0);
    const y0 = room.y + (interior ? 1 : 0), y1 = room.y + room.h - 1 - (interior ? 1 : 0);
    if (x1 < x0 || y1 < y0) return [];
    let x = G.ri(R, x0, x1), y = G.ri(R, y0, y1);
    const placed = [];
    for (let i = 0; i < n * 3 && placed.length < n; i++) {
      if (get(m, x, y) === T.FLOOR) { set(m, x, y, type); placed.push([x, y]); }
      const d = D[G.ri(R, 0, 7)];
      x = Math.max(x0, Math.min(x1, x + d[0]));
      y = Math.max(y0, Math.min(y1, y + d[1]));
    }
    return placed;
  }
  function guarded(m, start, fn) {
    const placed = fn();
    if (placed.length && !connected(m, start.cx, start.cy)) { for (const [x, y] of placed) set(m, x, y, T.FLOOR); return []; }
    return placed;
  }
  function scatter(R, m, room, n, type, interior) {
    const placed = [];
    for (let i = 0; i < n * 4 && placed.length < n; i++) {
      const x = G.ri(R, room.x + (interior ? 1 : 0), room.x + room.w - 1 - (interior ? 1 : 0));
      const y = G.ri(R, room.y + (interior ? 1 : 0), room.y + room.h - 1 - (interior ? 1 : 0));
      if (get(m, x, y) !== T.FLOOR) continue;
      set(m, x, y, type); placed.push([x, y]);
    }
    return placed;
  }
  function freeTile(st, room, avoid) {
    const m = st.map, opts = [];
    for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) {
      const t = get(m, x, y);
      if (t !== T.FLOOR && t !== T.GRASS && t !== T.WATER && t !== T.ICE && t !== T.OIL && t !== T.METAL && t !== T.MUD) continue;
      if (G.entAt(st, x, y)) continue;
      if (avoid && avoid(x, y)) continue;
      opts.push([x, y]);
    }
    return opts;
  }
  function centerFree(st, room) {
    const m = st.map;
    let best = null, bd = 99;
    for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) {
      const t = get(m, x, y);
      if ((t !== T.FLOOR && t !== T.METAL) || G.entAt(st, x, y)) continue;
      const d = Math.abs(x - room.cx) + Math.abs(y - room.cy);
      if (d < bd) { bd = d; best = [x, y]; }
    }
    return best;
  }
  function gasPatch(R, st, room, n, t) {
    let x = G.ri(R, room.x, room.x + room.w - 1), y = G.ri(R, room.y, room.y + room.h - 1);
    for (let i = 0; i < n; i++) {
      if (!G.blocksT(get(st.map, x, y))) G.setCloud(st, x, y, 1, t);
      const d = D[G.ri(R, 0, 7)];
      x = Math.max(room.x, Math.min(room.x + room.w - 1, x + d[0]));
      y = Math.max(room.y, Math.min(room.y + room.h - 1, y + d[1]));
    }
  }

  // ================================================================ enemy packs
  const maxTier = (depth) => Math.min(4, depth);
  G.rollElites = function (R, st, type) {
    const d = G.ENEMIES[type] || G.BOSSES[type];
    let n = (st.depth >= 14 ? 3 : st.depth >= 7 ? 2 : 1) + Math.floor((st.tier || 0) / 2);
    if (st.mutators.indexOf('arcane') >= 0) n++;
    let pool = Object.keys(G.ELITES);
    if (d.stationary) pool = pool.filter((a) => a !== 'swift' && a !== 'heavy' && a !== 'blinker' && a !== 'magnetic');
    if (d.fireImmune) pool = pool.filter((a) => a !== 'fireproof');
    if (d.frostImmune) pool = pool.filter((a) => a !== 'frostproof');
    if (d.dmg === 0) pool = pool.filter((a) => a !== 'enraged' && a !== 'leeching');
    if (d.stationary) pool = pool.filter((a) => a !== 'teleporter');
    if (d.bomber) pool = pool.filter((a) => a !== 'vengeful' && a !== 'regen' && a !== 'splitter' && a !== 'deathless');
    if (d.boss) pool = pool.filter((a) => a !== 'splitter' && a !== 'heavy' && a !== 'blinker' && a !== 'unstoppable' && a !== 'deathless' && a !== 'teleporter' && a !== 'frenzied');
    if (st.depth < 4) pool = pool.filter((a) => ['bombardier', 'desecrator', 'necromantic', 'cursing', 'deathless', 'teleporter', 'armored'].indexOf(a) < 0);
    return G.shuffle(R, pool).slice(0, n);
  };
  function enemyPool(st) {
    const B = G.BIOMES[st.biome] || G.BIOMES.crypt, mt = maxTier(st.depth);
    let list = Object.keys(B.enemies).filter((k) => G.ENEMIES[k] && G.ENEMIES[k].tier >= 1 && G.ENEMIES[k].tier <= mt).map((k) => [k, B.enemies[k]]);
    if (!list.length) list = [['ghoul', 1]];
    return list;
  }
  function spawnPack(st, R, room, budget, eliteChance, packId, P, rareChance) {
    const pool = enemyPool(st);
    const members = [];
    let left = budget;
    for (let i = 0; i < 5 && left > 0; i++) {
      const cands = pool.filter(([k]) => G.ENEMIES[k].cost <= left);
      if (!cands.length) break;
      const k = G.wpick(R, cands.map(([c, w]) => [c, w * (1 + G.ENEMIES[c].tier * (st.depth >= G.ENEMIES[c].tier + 2 ? 0.3 : 0.15))]));
      members.push(k); left -= G.ENEMIES[k].cost;
    }
    if (!members.length) members.push(pool[0][0]);
    const bigIdx = members.reduce((bi, k, i) => G.ENEMIES[k].cost > G.ENEMIES[members[bi]].cost ? i : bi, 0);
    const rare = G.chance(R, rareChance || 0);
    const champ = !rare && st.depth >= 6 && G.chance(R, 0.12 + 0.03 * (st.tier || 0));
    const eliteIdx = rare ? bigIdx : (G.chance(R, eliteChance) ? bigIdx : -1);
    const champAff = champ ? G.rollElites(R, st, members[0]).slice(0, 1) : null;
    const hunt = st.mutators.indexOf('hunt') >= 0;
    members.forEach((k, i) => {
      const d = G.ENEMIES[k];
      const spots = freeTile(st, room, (x, y) => G.cheb(x, y, P.x, P.y) < 8 || get(st.map, x, y) === T.OIL || (get(st.map, x, y) === T.WATER && !d.waterRegen && G.chance(R, 0.5)));
      if (!spots.length) return;
      const s = G.pick(R, spots);
      let el = i === eliteIdx ? G.rollElites(R, st, k) : null;
      if (rare && i === eliteIdx) { const pool = G.rollElites(R, Object.assign({}, st, { depth: Math.max(st.depth, 14) }), k); el = pool.slice(0, 3 + (st.depth >= 15 ? 1 : 0) + Math.floor((st.tier || 0) / 2)); }
      if (!el && champAff) el = champAff.slice();
      const e = G.mkEnemy(st, R, k, s[0], s[1], { pack: packId, awake: hunt, elite: el, rare: rare && i === eliteIdx ? G.pick(R, G.RARE_A) + G.pick(R, ['', '・', '']) + G.pick(R, G.RARE_NAME) : null, hpMul: !rare && champAff ? 0.9 : null });
      e.face = G.ri(R, 0, 7);
      if (d.ai === 'gargoyle') e.statue = true;
    });
  }

  // ================================================================ secret rooms
  function addSecret(st, R, rooms, start) {
    const m = st.map;
    for (let a = 0; a < 60; a++) {
      const r = G.pick(R, rooms);
      if (r === start) continue;
      const side = G.ri(R, 0, 3);
      let sx, sy, cx, cy;
      if (side === 0) { sx = G.ri(R, r.x, r.x + r.w - 3); sy = r.y - 4; cx = sx + 1; cy = r.y - 1; }
      else if (side === 1) { sx = G.ri(R, r.x, r.x + r.w - 3); sy = r.y + r.h + 1; cx = sx + 1; cy = r.y + r.h; }
      else if (side === 2) { sy = G.ri(R, r.y, r.y + r.h - 3); sx = r.x - 4; cy = sy + 1; cx = r.x - 1; }
      else { sy = G.ri(R, r.y, r.y + r.h - 3); sx = r.x + r.w + 1; cy = sy + 1; cx = r.x + r.w; }
      if (sx < 2 || sy < 2 || sx + 3 > m.w - 2 || sy + 3 > m.h - 2) continue;
      let ok = true;
      for (let y = sy - 1; y <= sy + 3 && ok; y++) for (let x = sx - 1; x <= sx + 3 && ok; x++) if (get(m, x, y) !== T.WALL) ok = false;
      if (!ok || get(m, cx, cy) !== T.WALL) continue;
      // inner side of the cracked wall must touch the room floor
      const inside = side === 0 ? [cx, cy + 1] : side === 1 ? [cx, cy - 1] : side === 2 ? [cx + 1, cy] : [cx - 1, cy];
      if (!passT(get(m, inside[0], inside[1]))) continue;
      for (let y = sy; y < sy + 3; y++) for (let x = sx; x < sx + 3; x++) set(m, x, y, T.FLOOR);
      set(m, cx, cy, T.CRACKED);
      const roll = G.rnd(R);
      if (roll < 0.6) G.mkObj(st, 'chest', sx + 1, sy + 1, { bonus: 2 });
      else if (roll < 0.8) G.mkObj(st, 'fountain', sx + 1, sy + 1);
      else G.mkObj(st, 'shrine', sx + 1, sy + 1, { choices: G.shuffle(R, Object.keys(G.BOONS).filter((b) => st.boons.indexOf(b) < 0 && !G.BOONS[b].hidden)).slice(0, 3) });
      if (G.chance(R, 0.5)) G.mkObj(st, 'chest', sx + (G.chance(R, 0.5) ? 0 : 2), sy + (G.chance(R, 0.5) ? 0 : 2), { bonus: 1 });
      return true;
    }
    return false;
  }

  // ================================================================ normal floor
  function genNormal(st, R) {
    const zdef = st.mode === 'story' && st.story && G.ZONES[st.story.zone];
    const W = zdef ? zdef.size[0] : 60, H = zdef ? zdef.size[1] : 42, m = newMap(W, H);
    st.map = m;
    const B = G.BIOMES[st.biome] || G.BIOMES.crypt;
    const mut = (k) => st.mutators.indexOf(k) >= 0;
    const rooms = [];
    const want = zdef ? G.ri(R, zdef.rooms[0], zdef.rooms[1]) : G.ri(R, 12, 15);
    for (let a = 0; a < 600 && rooms.length < want; a++) {
      const w = G.ri(R, 5, 11), h = G.ri(R, 5, 8);
      const x = G.ri(R, 1, W - w - 1), y = G.ri(R, 1, H - h - 1);
      if (rooms.some((r) => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)) continue;
      rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1), id: rooms.length });
    }
    for (const r of rooms) for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) set(m, xx, yy, T.FLOOR);
    const corridor = (a, b) => {
      const hfirst = G.chance(R, 0.5);
      const hl = (x0, x1, y) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) set(m, x, y, T.FLOOR); };
      const vl = (y0, y1, x) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) set(m, x, y, T.FLOOR); };
      if (hfirst) { hl(a.cx, b.cx, a.cy); vl(a.cy, b.cy, b.cx); } else { vl(a.cy, b.cy, a.cx); hl(a.cx, b.cx, b.cy); }
    };
    const conn = [0], rest = rooms.map((_, i) => i).slice(1);
    while (rest.length) {
      let best = null, bd = 1e9;
      for (const i of conn) for (const j of rest) {
        const d = Math.abs(rooms[i].cx - rooms[j].cx) + Math.abs(rooms[i].cy - rooms[j].cy);
        if (d < bd) { bd = d; best = [i, j]; }
      }
      corridor(rooms[best[0]], rooms[best[1]]);
      conn.push(best[1]); rest.splice(rest.indexOf(best[1]), 1);
    }
    for (let k = 0; k < 3; k++) {
      const a = G.pick(R, rooms), b = G.pick(R, rooms);
      if (a !== b && Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy) < 24) corridor(a, b);
    }

    const start = rooms[0];
    const dist0 = bfs(m, start.cx, start.cy);
    let stairsRoom = rooms[1] || rooms[0], sd = -1;
    for (const r of rooms) { const d = dist0[r.cy * W + r.cx]; if (r !== start && d > sd) { sd = d; stairsRoom = r; } }

    const others = G.shuffle(R, rooms.filter((r) => r !== start && r !== stairsRoom));
    const specials = ['chest'];
    if (G.chance(R, 0.45) || st.reward === 'shrine') specials.push('shrine');
    if ((!zdef && G.chance(R, 0.30)) || (zdef && G.chance(R, 0.15)) || st.reward === 'merchant') specials.push('merchant');
    if (G.chance(R, 0.55)) specials.push('event');
    if (st.reward === 'treasure') specials.push('chest');
    if (st.reward === 'armory') specials.push('armory');
    if (st.reward === 'forge') specials.push('forge');
    if (G.chance(R, 0.25)) specials.push('cage');
    if (G.chance(R, 0.25)) specials.push('fountain');
    if (zdef) { specials.push('event'); if (G.chance(R, 0.6)) specials.push('event'); specials.push('chest'); if (G.chance(R, 0.4)) specials.push('cage'); }
    else if (G.chance(R, 0.5)) specials.push('event');
    const roleOf = new Map();
    specials.forEach((s, i) => { if (others[i]) roleOf.set(others[i], s); });
    const calm = (r) => r === start || roleOf.get(r) === 'merchant' || roleOf.get(r) === 'shrine' || roleOf.get(r) === 'camp';

    // decorate with biome features
    const fw = Object.assign({}, B.feats);
    if (mut('flooded')) fw.water = (fw.water || 0) + 60;
    if (mut('tinder')) { fw.grass = (fw.grass || 0) + 50; fw.oil = (fw.oil || 0) + 20; }
    if (mut('molten')) fw.lava = (fw.lava || 0) + 40;
    const entries = Object.keys(fw).map((k) => [k, fw[k]]);
    for (const r of rooms) {
      if (calm(r)) continue;
      const area = r.w * r.h;
      const feats = [G.wpick(R, entries)];
      if (G.chance(R, 0.45)) feats.push(G.wpick(R, entries));
      for (const f of feats) {
        switch (f) {
          case 'water': blob(R, m, r, Math.floor(area * 0.35), T.WATER); break;
          case 'grass': blob(R, m, r, Math.floor(area * 0.45), T.GRASS); break;
          case 'oil': blob(R, m, r, G.ri(R, 4, 9), T.OIL); break;
          case 'ice': blob(R, m, r, Math.floor(area * 0.4), T.ICE); break;
          case 'web': blob(R, m, r, G.ri(R, 3, 6), T.WEB, true); break;
          case 'mud': blob(R, m, r, Math.floor(area * 0.3), T.MUD); break;
          case 'bramble': blob(R, m, r, G.ri(R, 3, 7), T.BRAMBLE, true); break;
          case 'metal': for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (get(m, x, y) === T.FLOOR && G.chance(R, 0.8)) set(m, x, y, T.METAL); break;
          case 'spikes': scatter(R, m, r, G.ri(R, 2, 4), T.SPIKES, true); break;
          case 'gas': gasPatch(R, st, r, Math.floor(area * 0.3), 99); break;
          case 'lava': if (r.w >= 6 && r.h >= 5) guarded(m, start, () => blob(R, m, r, G.ri(R, 4, Math.min(12, Math.floor(area * 0.3))), T.LAVA, true)); break;
          case 'chasm': if (r.w >= 7 && r.h >= 6) guarded(m, start, () => blob(R, m, r, G.ri(R, 4, Math.min(12, Math.floor(area * 0.3))), T.CHASM, true)); break;
          case 'crystal': guarded(m, start, () => scatter(R, m, r, G.ri(R, 2, 4), T.CRYSTAL, true)); break;
          case 'pillars':
            if (r.w >= 7 && r.h >= 7) guarded(m, start, () => {
              const p = [];
              for (let y = r.y + 2; y < r.y + r.h - 2; y += 3) for (let x = r.x + 2; x < r.x + r.w - 2; x += 3) if (get(m, x, y) === T.FLOOR) { set(m, x, y, T.WALL); p.push([x, y]); }
              return p;
            });
            break;
          case 'vent': {
            const horiz = G.chance(R, 0.5), dir = horiz ? (G.chance(R, 0.5) ? 2 : 6) : (G.chance(R, 0.5) ? 0 : 4);
            if (horiz && r.h >= 5) { const y = G.ri(R, r.y + 1, r.y + r.h - 2); for (let x = r.x + 1; x < r.x + r.w - 1; x++) if (get(m, x, y) === T.FLOOR) set(m, x, y, T.VENT, dir); }
            else if (!horiz && r.w >= 5) { const x = G.ri(R, r.x + 1, r.x + r.w - 2); for (let y = r.y + 1; y < r.y + r.h - 1; y++) if (get(m, x, y) === T.FLOOR) set(m, x, y, T.VENT, dir); }
            break;
          }
        }
      }
      if (mut('toxic') && G.chance(R, 0.45)) gasPatch(R, st, r, Math.floor(area * 0.35), 99);
      if (mut('fog') && G.chance(R, 0.5)) { for (let i = 0; i < area * 0.3; i++) { const x = G.ri(R, r.x, r.x + r.w - 1), y = G.ri(R, r.y, r.y + r.h - 1); G.setCloud(st, x, y, 2, 99); } }
    }
    for (let i = 0; i < 25; i++) {
      const x = G.ri(R, 1, W - 2), y = G.ri(R, 1, H - 2);
      if (get(m, x, y) === T.FLOOR && G.chance(R, 0.5)) set(m, x, y, st.biome === 'glacier' ? T.ICE : st.biome === 'forge' ? T.METAL : T.GRASS);
    }
    set(m, stairsRoom.cx, stairsRoom.cy, T.STAIRS);
    for (const [dx, dy] of D) { const t = get(m, stairsRoom.cx + dx, stairsRoom.cy + dy); if (t === T.LAVA || t === T.CHASM) set(m, stairsRoom.cx + dx, stairsRoom.cy + dy, T.FLOOR); }

    const P = G.P(st);
    P.x = start.cx; P.y = start.cy;
    if (!passT(get(m, P.x, P.y))) set(m, P.x, P.y, T.FLOOR);
    G.setCloud(st, P.x, P.y, 0, 0);

    // portals
    if (B.portals || G.chance(R, 0.15)) {
      const pr = G.shuffle(R, rooms.filter((r) => r !== start && !calm(r)));
      for (let k = 0; k + 1 < pr.length && k < (B.portals ? 4 : 2); k += 2) {
        const a = freeTile(st, pr[k], (x, y) => get(m, x, y) !== T.FLOOR), b = freeTile(st, pr[k + 1], (x, y) => get(m, x, y) !== T.FLOOR);
        if (!a.length || !b.length) continue;
        const pa = G.pick(R, a), pb = G.pick(R, b);
        set(m, pa[0], pa[1], T.PORTAL); set(m, pb[0], pb[1], T.PORTAL);
        m.portals.push([pa[0], pa[1], pb[0], pb[1]]);
      }
    }

    // biome objects
    const objEntries = Object.keys(B.objs).map((k) => [k, B.objs[k]]);
    for (const r of rooms) {
      if (calm(r)) continue;
      const n = G.chance(R, 0.55) ? G.ri(R, 1, 2) : 0;
      for (let i = 0; i < n; i++) {
        const type = G.wpick(R, objEntries);
        const spots = freeTile(st, r, (x, y) => G.cheb(x, y, P.x, P.y) <= 2 || (type === 'barrel' && get(m, x, y) === T.WATER));
        if (!spots.length) continue;
        const s = G.pick(R, spots);
        G.mkObj(st, type, s[0], s[1]);
      }
      const oil = [];
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (get(m, x, y) === T.OIL && !G.entAt(st, x, y)) oil.push([x, y]);
      if (oil.length && G.chance(R, 0.7)) { const s = G.pick(R, oil); if (G.cheb(s[0], s[1], P.x, P.y) > 2) G.mkObj(st, 'barrel', s[0], s[1]); }
    }

    // special objects
    for (const [r, role] of roleOf) {
      const c = centerFree(st, r);
      if (!c) continue;
      if (role === 'chest') G.mkObj(st, 'chest', c[0], c[1], { bonus: st.reward === 'treasure' ? 1 : 0 });
      else if (role === 'armory') G.mkObj(st, 'chest', c[0], c[1], { armory: true, bonus: 1 });
      else if (role === 'shrine') G.mkObj(st, 'shrine', c[0], c[1], { choices: G.shuffle(R, Object.keys(G.BOONS).filter((b) => st.boons.indexOf(b) < 0 && !G.BOONS[b].hidden)).slice(0, 3) });
      else if (role === 'merchant') G.mkObj(st, 'merchant', c[0], c[1], { stock: G.genStock(st) });
      else if (role === 'event') G.mkObj(st, 'event', c[0], c[1], { event: G.pick(R, G.EVENT_POOL) });
      else if (role === 'forge') G.mkObj(st, 'event', c[0], c[1], { event: 'forge' });
      else if (role === 'cage') G.mkObj(st, 'cage', c[0], c[1]);
      else if (role === 'fountain') G.mkObj(st, 'fountain', c[0], c[1]);
    }

    // story: people, pacts and the consequences of what you did
    if (zdef && G.campPlace) {
      const used = new Set(roleOf.keys());
      const spotFor = (kind) => {
        if (kind === 'loose') { const rs = G.shuffle(R, rooms.filter((r) => r !== start)); for (const r of rs) { const f = freeTile(st, r, (x, y) => G.TERR[get(m, x, y)].hazard || st.ground.some((g) => g.x === x && g.y === y)); if (f.length) return G.pick(R, f); } return null; }
        if (kind === 'exit') { const f = freeTile(st, stairsRoom, (x, y) => G.cheb(x, y, stairsRoom.cx, stairsRoom.cy) < 2 || G.TERR[get(m, x, y)].hazard); if (f.length) return G.pick(R, f); kind = 'any'; }
        if (kind === 'start') { const f = freeTile(st, start, (x, y) => G.cheb(x, y, P.x, P.y) < 1 || G.cheb(x, y, P.x, P.y) > 2); if (f.length) return G.pick(R, f); kind = 'near'; }
        if (kind === 'mid') {
          const c = rooms.filter((r) => r !== start && r !== stairsRoom && !used.has(r)).map((r) => [r, dist0[r.cy * W + r.cx]]).filter(([, d]) => d > 0).sort((a, b) => a[1] - b[1]);
          if (c.length) { const r = c[Math.floor(c.length * 0.45)][0]; used.add(r); const cc = centerFree(st, r); if (cc) return cc; }
          kind = 'any';
        }
        if (kind === 'near') { const s = freeTile(st, start, (x, y) => G.cheb(x, y, P.x, P.y) < 2 || G.cheb(x, y, P.x, P.y) > 4); return s.length ? G.pick(R, s) : null; }
        if (kind === 'landmark') {
          const far = rooms.filter((r) => r !== start && r !== stairsRoom && !used.has(r)).sort((a, b) => (b.w * b.h + (Math.abs(b.cx - start.cx) + Math.abs(b.cy - start.cy)) * 2) - (a.w * a.h + (Math.abs(a.cx - start.cx) + Math.abs(a.cy - start.cy)) * 2));
          if (far[0]) { used.add(far[0]); const c = centerFree(st, far[0]); if (c) return c; }
        }
        let cands = rooms.filter((r) => r !== start && r !== stairsRoom && !used.has(r));
        if (kind === 'far') { const f = cands.filter((r) => Math.abs(r.cx - start.cx) + Math.abs(r.cy - start.cy) > 14); if (f.length) cands = f; }
        if (cands.length) { const r = G.pick(R, cands); used.add(r); const c = centerFree(st, r); if (c) return c; }
        // every room already has something in it: share a room, never lose a story piece
        const any = G.shuffle(R, rooms.filter((r) => r !== start));
        for (const r of any) { const f = freeTile(st, r, (x, y) => G.cheb(x, y, P.x, P.y) < 3); if (f.length) return G.pick(R, f); }
        return null;
      };
      const up = freeTile(st, start, (x, y) => G.cheb(x, y, P.x, P.y) !== 1);
      if (up.length) G.mkObj(st, 'upstair', up[0][0], up[0][1]);
      G.campPlace(st, R, spotFor, { rooms, start, stairsRoom, used });
    }

    // secret rooms (after connectivity-sensitive steps)
    const ns = 1 + (G.chance(R, 0.4) ? 1 : 0);
    for (let i = 0; i < ns; i++) addSecret(st, R, rooms, start);

    // enemies
    const depth = st.depth;
    const tier = st.tier || 0;
    let packs = zdef ? Math.round(rooms.length * 0.9 + depth * 0.3) : Math.min(14, 5 + Math.floor(depth * 0.55) + Math.floor(tier / 2));
    if (mut('crowded')) packs = Math.round(packs * 1.4);
    let eliteChance = depth >= 2 ? Math.min(0.8, 0.15 + depth * 0.035 + 0.08 * tier) : 0;
    if (mut('elite')) eliteChance = Math.min(0.95, eliteChance * 2 + 0.15);
    if (mut('arcane')) eliteChance = Math.min(0.95, eliteChance + 0.25);
    const rareChance = depth >= 4 ? Math.min(0.4, 0.06 + depth * 0.012 + 0.05 * tier) : 0;
    const budget = zdef ? Math.min(12, 3 + Math.floor(depth * 0.6)) : Math.min(10, 2 + Math.floor(depth * 0.65) + Math.floor(tier / 2));
    const combatRooms = rooms.filter((r) => !calm(r));
    const order = G.shuffle(R, combatRooms.slice());
    order.sort((a, b) => ((roleOf.get(b) === 'chest' || roleOf.get(b) === 'armory' || roleOf.get(b) === 'cage') ? 1 : 0) - ((roleOf.get(a) === 'chest' || roleOf.get(a) === 'armory' || roleOf.get(a) === 'cage') ? 1 : 0));
    let packId = 1;
    for (let i = 0; i < packs && order.length; i++) spawnPack(st, R, order[i % order.length], budget, eliteChance, packId++, P, rareChance);
    if (st.reward === 'elite' && order.length) spawnPack(st, R, order[G.ri(R, 0, order.length - 1)], budget, 1, packId++, P, Math.min(0.6, rareChance + 0.3));
  }

  // ================================================================ boss floors
  G.BOSS_ORDER = ['regent', 'eye', 'mother', 'colossus', 'tempest'];
  G.bossTypeFor = (depth) => G.BOSS_ORDER[((depth / 5) - 1) % G.BOSS_ORDER.length];
  function genBoss(st, R, forceType) {
    const W = 34, H = 28, m = newMap(W, H);
    st.map = m;
    const arena = { x: 5, y: 3, w: 24, h: 16 };
    for (let y = arena.y; y < arena.y + arena.h; y++) for (let x = arena.x; x < arena.x + arena.w; x++) set(m, x, y, T.FLOOR);
    for (let y = 22; y < 26; y++) for (let x = 14; x < 20; x++) set(m, x, y, T.FLOOR);
    for (let y = arena.y + arena.h; y < 22; y++) { set(m, 16, y, T.FLOOR); set(m, 17, y, T.FLOOR); }
    const type = forceType || G.bossTypeFor(st.depth);
    const cycle = Math.floor((st.depth / 5 - 1) / G.BOSS_ORDER.length);
    const room = (x, y, w, h) => ({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
    const objs = [];
    if (type === 'regent' || type === 'patriarch') {
      for (const [x, y] of [[10, 7], [23, 7], [10, 14], [23, 14], [13, 11], [20, 11]]) set(m, x, y, T.WALL);
      blob(R, m, room(6, 4, 5, 4), 10, T.GRASS); blob(R, m, room(23, 14, 5, 4), 10, T.GRASS);
      blob(R, m, room(22, 4, 6, 3), 6, T.OIL);
      set(m, 8, 10, T.SPIKES); set(m, 25, 10, T.SPIKES);
      objs.push(['barrel', 9, 16], ['barrel', 24, 5], ['boulder', 7, 12], ['bell', 27, 17]);
    } else if (type === 'eye') {
      blob(R, m, room(9, 7, 5, 6), 14, T.CHASM, true); blob(R, m, room(20, 7, 5, 6), 14, T.CHASM, true);
      blob(R, m, room(14, 14, 6, 4), 10, T.WATER);
      set(m, 16, 6, T.CRYSTAL); set(m, 12, 15, T.CRYSTAL); set(m, 21, 15, T.CRYSTAL);
      objs.push(['barrel', 9, 16], ['boulder', 24, 5], ['boulder', 8, 5]);
    } else if (type === 'mother') {
      blob(R, m, room(9, 6, 16, 9), 70, T.WATER);
      blob(R, m, room(5, 3, 6, 5), 12, T.GRASS); blob(R, m, room(23, 13, 6, 5), 12, T.GRASS);
      blob(R, m, room(6, 12, 5, 5), 8, T.MUD);
      objs.push(['gasBarrel', 9, 16], ['gasBarrel', 24, 5], ['sporePod', 7, 9], ['sporePod', 26, 9]);
    } else if (type === 'colossus') {
      blob(R, m, room(7, 5, 5, 4), 10, T.LAVA, true); blob(R, m, room(22, 5, 5, 4), 10, T.LAVA, true);
      blob(R, m, room(7, 13, 5, 4), 8, T.LAVA, true); blob(R, m, room(22, 13, 5, 4), 8, T.LAVA, true);
      for (let x = 12; x <= 21; x++) set(m, x, 15, T.VENT, 0);
      for (let y = 6; y <= 12; y++) { set(m, 6, y, T.METAL); set(m, 27, y, T.METAL); }
      objs.push(['frostBarrel', 9, 11], ['frostBarrel', 24, 11], ['brazier', 16, 4], ['boulder', 12, 9], ['boulder', 21, 9]);
    } else {
      for (let y = 7; y <= 14; y++) for (let x = 11; x <= 22; x++) set(m, x, y, T.METAL);
      blob(R, m, room(5, 3, 5, 4), 10, T.WATER); blob(R, m, room(24, 14, 5, 4), 10, T.WATER);
      objs.push(['tesla', 9, 8], ['tesla', 24, 8], ['tesla', 9, 14], ['tesla', 24, 14], ['barrel', 16, 17]);
    }
    if (!connected(m, 16, 23)) for (let i = 0; i < m.t.length; i++) if (m.t[i] === T.CHASM || m.t[i] === T.LAVA) m.t[i] = T.FLOOR;
    const P = G.P(st);
    P.x = 16; P.y = 23;
    set(m, 16, 8, T.FLOOR);
    for (const [k, x, y] of objs) if (G.floorLike(get(m, x, y)) && !G.entAt(st, x, y)) G.mkObj(st, k, x, y);
    const zact = st.mode === 'story' && st.story && G.ZONES[st.story.zone] ? G.ZONES[st.story.zone].act : 0;
    const nEl = zact ? (zact >= 4 ? 2 : zact >= 2 ? 1 : 0) : Math.min(4, cycle + Math.floor((st.tier || 0) / 2));
    const els = nEl > 0 ? G.rollElites(R, st, type).slice(0, nEl) : [];
    const boss = G.mkEnemy(st, R, type, 16, 8, { pack: 99, hpMul: zact ? 1.6 : 1.25 + 0.15 * cycle, bonusDmg: zact >= 3 ? 1 : cycle });
    if (els.length) { boss.elite = els; if (els.indexOf('shielded') >= 0) boss.block = 6; }
    if (G.storyBossSetup) G.storyBossSetup(st, boss);
    if (st.mutators.indexOf('hunt') >= 0) boss.awake = true;
    st.enrageAt = st.turn + 45;
  }

  G.genFloor = function (st) {
    const R = { rng: G.hash(st.seed, st.depth * 7919 + 13, st.genSalt || 0) };
    const P = G.P(st);
    st.ents = [P];
    st.ground = []; st.pending = []; st.traps = []; st.corpses = [];
    st.floorFlags = {};
    st.enrageAt = 0;
    P.burn = 0; P.root = 0; P.block = 0; P.mark = 0; P.frz = 0; P.poison = 0; P.bleed = 0;
    const zd = st.mode === 'story' && st.story ? G.ZONES[st.story.zone] : null;
    if (st.mode === 'story' && st.story && st.story.inHub) G.genHub(st);
    else if (zd ? zd.boss : G.isBossDepth(st.depth)) genBoss(st, R, zd && zd.boss);
    else genNormal(st, R);
    G.updateAwake(st);
  };
})();
