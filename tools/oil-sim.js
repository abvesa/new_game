// usage: node tools/oil-sim.js [runs]   env: Z=zone,zone  QUIET=1  PARAMS="Object.assign(G.OIL,{emberBase:2})"
// oil economy simulation: a bot plays each story zone like a player (fight, objectives, explore ~85%, exit)
const vm = require('vm'), fs = require('fs');
const ROOT = require('path').join(__dirname, '../js/');
const ctx = { console, Math, JSON, Object, Array, Set, Map, Int32Array, Uint8Array, Float32Array, String, Number, structuredClone, setTimeout: () => 0 };
ctx.G = {}; vm.createContext(ctx);
for (const f of ['util', 'data', 'logic', 'skills', 'map', 'ai', 'loot', 'craft', 'ascend', 'story', 'campaign', 'descent']) vm.runInContext(fs.readFileSync(ROOT + f + '.js', 'utf8'), ctx, { filename: f });
const G = ctx.G, T = G.T, D = G.DIRS8;
if (process.env.PARAMS) vm.runInContext(process.env.PARAMS, ctx);
// instrument oil income
let SRC = 'pickup'; const inc = {};
const addOil0 = G.addOil; G.addOil = function (st, n) { const L = st.lamp, b = L.oil + (L.res || 0); const r = addOil0(st, n); inc[SRC] = (inc[SRC] || 0) + (L.oil + (L.res || 0) - b); return r; };
const kill0 = G.kill; G.kill = function (st, e, src) { const s0 = SRC; SRC = e.kind === 'obj' ? 'objects' : 'kills'; const r = kill0(st, e, src); SRC = s0; return r; };
const tick0 = G.descentTick; G.descentTick = function (st) { const L = st.lamp, o0 = L.oil, r0 = L.res || 0; const s0 = SRC; SRC = 'tick'; tick0(st); SRC = s0; const d = L.oil - o0; if (r0 > (L.res || 0)) inc.reserve = (inc.reserve || 0) + (r0 - (L.res || 0)); return; };
const ZL = (process.env.Z || G.ZONE_ORDER.filter((z) => !G.ZONES[z].boss).join(',')).split(',');
const RUNS = +(process.argv[2] || 3);
const LAMP = { 1: 300, 2: 360, 3: 420, 4: 560, 5: 620 };
const rows = [];
for (const zid of ZL) {
  const z = G.ZONES[zid];
  const agg = { fT: 0, fFrac: 0, fLow: 0, fOut: 0, fFull: 0, turns: 0, full: 0, low: 0, out: 0, frac: 0, res: 0, deaths: 0, nearDeath: 0, drain: 0, dread: 0, scars: 0, burns: 0, finished: 0, beacons: 0 };
  for (const k in inc) delete inc[k];
  for (let run = 0; run < RUNS; run++) {
    let rnd = 1000 + run * 97 + zid.length * 13; const r = () => { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; return rnd / 0x7fffffff; };
    const origin = Object.keys(G.ORIGINS)[run % 7];
    const st = G.newRun(origin, 7000 + run * 31 + zid.length, { mode: 'story', pool: { cores: Object.keys(G.CORES), supports: Object.keys(G.SUPPORTS), legends: Object.keys(G.LEGENDS) } });
    // a character roughly as strong as someone who got here
    const il = z.depth + 1;
    for (const sl of G.GEAR_SLOTS) { const it = G.genItem(st, { kind: sl.replace(/\d/, ''), ilvl: il, rarity: 2 }); if (it) st.inv.gear[sl] = it; }
    for (let i = 0; i < 4; i++) { const t = G.genItem(st, { kind: 'tablet', ilvl: il }); if (t) { t.lvl = Math.min(20, 1 + Math.floor(z.depth * 0.7)); st.inv.skills[i] = t; } }
    st.baseHp += z.depth * 2; G.recalc(st); G.P(st).hp = G.P(st).mhp;
    st.sup.incense = 1 + Math.floor(z.act / 2);
    G.campEnterZone(st, zid);
    st.lamp.max = LAMP[z.act]; st.lamp.oil = st.lamp.max; st.lamp.res = 0; st.dread = 0;
    const P = G.P(st), m = st.map, W = m.w;
    const floorN = m.t.filter((t) => !G.blocksT(t) && t !== T.CHASM).length;
    const stepToward = (tx, ty, adjOk) => {
      const dist = G.distMap(st, tx, ty); let best = -1, bd = dist[P.y * W + P.x];
      for (let k = 0; k < 8; k++) { const nx = P.x + D[k][0], ny = P.y + D[k][1]; const v = dist[ny * W + nx]; if (v < bd) { const o = G.entAt(st, nx, ny); if ((!o || o.kind === 'enemy' || (adjOk && nx === tx && ny === ty) || o.kind === 'ally') && (G.walkable(st, nx, ny, P) || (nx === tx && ny === ty))) { bd = v; best = k; } } }
      if (best < 0) return G.act(st, { t: 'move', dir: Math.floor(r() * 8) });
      return G.act(st, { t: 'move', dir: best });
    };
    const handle = (res) => { if (!res || !res.interact) return; const o = st.ents.find((e) => e.id === res.interact); if (!o) return;
      if (o.type === 'beacon') { if (G.lightBeacon(st, o) && o.lit) agg.beacons++; } else if (o.type === 'socket') G.fillSocket(st, o); else if (o.type === 'bell' && o.quest) G.ringQuestBell(st, o); else if (o.type === 'lever') G.pullLever(st);
      else if (o.type === 'npc') { const chs = G.storyChoices(st, o, o.scene).map((c, i) => [c, i]).filter(([c]) => c.ok !== false); let sc = o.scene; if (chs.length) { const res2 = G.storyChoose(st, o, sc, chs[0][1]); if (res2 && res2.next) { const c2 = G.storyChoices(st, o, res2.next).filter((c) => c.ok !== false); if (c2.length) G.storyChoose(st, o, res2.next, 0); } } o.used = true; }
      else if (o.type === 'note') { st.story.notes[o.note] = 1; o.used = true; } else if (o.type !== 'upstair' && o.type !== 'merchant') G.useObject(st, o); };
    let turns = 0, lastTurn = st.turn, done = false; const loc = { t: 0, frac: 0, low: 0, out: 0, full: 0 };
    for (let it = 0; it < 5000 && turns < 1800; it++) {
      G.FX.length = 0;
      if (st.over || P.dead) { agg.deaths++; st.over = false; P.dead = false; P.hp = P.mhp; }
      if (P.hp < P.mhp * 0.3) { agg.nearDeath++; P.hp = P.mhp; }
      if (P.hp < P.mhp * 0.45 && st.flask.charges > 0) { G.act(st, { t: 'flask' }); }
      else {
        const vis = G.lastVis;
        const foes = st.ents.filter((e) => e.kind === 'enemy' && !e.dead && e.awake && vis && vis[e.y * W + e.x] && G.cheb(e.x, e.y, P.x, P.y) <= 7).sort((a, b) => G.cheb(a.x, a.y, P.x, P.y) - G.cheb(b.x, b.y, P.x, P.y));
        let res = null;
        if (foes.length && !(st.carry && r() < 0.3)) {
          const f = foes[0];
          if (st.carry && G.cheb(f.x, f.y, P.x, P.y) <= 2) G.dropCarry(st);
          let cast = false;
          if (!st.carry && r() < 0.65) for (let s = 0; s < 4 && !cast; s++) { const slot = (s + Math.floor(r() * 4)) % 4, tab = st.inv.skills[slot]; if (!tab || !G.canCast(st, slot).ok) continue; const sk = G.buildSkill(st, tab), c = G.CORES[tab.core]; let tg;
            if (c.target === 'self') tg = {}; else if (c.target === 'dir') tg = { dir: G.snapDir(f.x - P.x, f.y - P.y) }; else { const ts = G.tileTargets(st, sk); if (ts.length) { ts.sort((a, b) => G.cheb(a[0], a[1], f.x, f.y) - G.cheb(b[0], b[1], f.x, f.y)); tg = { x: ts[0][0], y: ts[0][1] }; } }
            if (tg && G.validTarget(st, sk, tg)) { res = G.act(st, { t: 'skill', slot, tg }); cast = res.used; } }
          if (!cast) res = stepToward(f.x, f.y, true);
        } else {
          // objectives
          let tgt = null;
          const lamp = st.lamp;
          if (st.carry) tgt = st.ents.find((o) => o.type === 'socket' && !o.filled && o.need === st.carry.id);
          if (!tgt && lamp.oil >= 25) tgt = st.ents.filter((o) => o.type === 'beacon' && !o.lit && (o.seal || o.anchor) && m.seen[o.y * W + o.x]).sort((a, b) => G.cheb(a.x, a.y, P.x, P.y) - G.cheb(b.x, b.y, P.x, P.y))[0];
          if (!tgt) tgt = st.ents.find((o) => o.type === 'wardstone' && !o.dead && m.seen[o.y * W + o.x]);
          if (!tgt && !G.wardActive(st)) tgt = st.ents.find((e) => e.kind === 'enemy' && !e.dead && (e.qflag || e.warded) && m.seen[e.y * W + e.x]);
          if (!tgt && !st.carry) { const g = st.ground.filter((g) => (g.item.heavy || g.item.kind === 'quest' || g.item.kind === 'oil' || g.item.kind === 'sup') && m.seen[g.y * W + g.x] && !(g.item.kind === 'oil' && lamp.oil >= lamp.max && (lamp.res || 0) >= G.RESERVE_MAX)).sort((a, b) => G.cheb(a.x, a.y, P.x, P.y) - G.cheb(b.x, b.y, P.x, P.y))[0]; if (g) tgt = { x: g.x, y: g.y, ground: 1 }; }
          if (!tgt) tgt = st.ents.find((o) => o.type === 'npc' && !o.used && !o.dead && m.seen[o.y * W + o.x]);
          if (!tgt) { const zs = G.zs(st); const b = st.ents.filter((o) => o.type === 'bell' && o.quest && !zs.bells && o.tag === (zs.seq || []).length && m.seen[o.y * W + o.x])[0]; if (b) tgt = b; }
          if (!tgt && st.plates && !G.zs(st).plates) { for (const [px, py] of st.plates) { const h = st.plateHome.find((q) => q[2] === py); const b = st.ents.find((e) => e.id === h[0]); if (!b || (b.x === px && b.y === py) || !m.seen[py * W + px]) continue; const sx = Math.sign(px - b.x); if (b.y !== py) { tgt = st.ents.find((o) => o.type === 'lever'); break; } const stand = [b.x - sx, b.y]; if (P.x === stand[0] && P.y === stand[1]) { res = G.act(st, { t: 'move', dir: sx < 0 ? 6 : 2 }); tgt = 'acted'; } else tgt = { x: stand[0], y: stand[1], ground: 1 }; break; } }
          if (tgt === 'acted') { /* pushed */ }
          else if (tgt) res = stepToward(tgt.x, tgt.y, !tgt.ground);
          else {
            const seen = m.seen.reduce((a, v, i) => a + (v && !G.blocksT(m.t[i]) ? 1 : 0), 0);
            const zdone = G.zoneDone(st, zid);
            if (zdone && seen >= floorN * 0.8) { const sp = G.stairsAt(st); if (P.x === sp[0] && P.y === sp[1]) { done = true; break; } res = stepToward(sp[0], sp[1], true); }
            else {
              // nearest frontier
              const dist = G.distMap(st, P.x, P.y); let bi = -1, bd = 1e9;
              for (let i = 0; i < m.t.length; i++) { if (dist[i] >= 9999 || !m.seen[i]) continue; const x = i % W, y = (i / W) | 0; let fr = false; for (const [dx, dy] of D) { const k = (y + dy) * W + x + dx; if (k >= 0 && k < m.t.length && !m.seen[k]) { fr = true; break; } } if (fr && dist[i] < bd) { bd = dist[i]; bi = i; } }
              if (bi < 0) { if (zdone) { const sp = G.stairsAt(st); res = stepToward(sp[0], sp[1], true); if (P.x === sp[0] && P.y === sp[1]) { done = true; break; } } else res = G.act(st, { t: 'wait' }); }
              else res = stepToward(bi % W, (bi / W) | 0, true);
            }
          }
        }
        handle(res);
      }
      if (st.turn !== lastTurn) {
        lastTurn = st.turn; turns++;
        const L = st.lamp;
        agg.turns++; agg.frac += L.oil / L.max; agg.res += L.res || 0; agg.dread += st.dread || 0;
        if (L.oil >= L.max) agg.full++; if (L.oil < 40) agg.low++; if (L.oil <= 0) agg.out++;
        loc.t++; loc.frac += L.oil / L.max; if (L.oil < 40) loc.low++; if (L.oil <= 0) loc.out++; if (L.oil >= L.max) loc.full++;
      }
      if (st.story.zone !== zid || st.story.inHub) break;
    }
    agg.finished += done ? 1 : 0;
    if (done) { agg.fT += loc.t; agg.fFrac += loc.frac; agg.fLow += loc.low; agg.fOut += loc.out; agg.fFull += loc.full; agg.fRuns = (agg.fRuns || 0) + 1; } agg.scars += st.scars.length; agg.runTurns = (agg.runTurns || 0) + turns;
  }
  const n = agg.turns || 1;
  const row = { zone: zid, act: z.act, dark: z.dark ? 1 : 0, turnsPerRun: Math.round(agg.runTurns / RUNS), fin: agg.finished + '/' + RUNS, avgOil: Math.round(agg.frac / n * 100) + '%', full: Math.round(agg.full / n * 100) + '%', low: Math.round(agg.low / n * 100) + '%', out: Math.round(agg.out / n * 100) + '%', res: Math.round(agg.res / n), dread: Math.round(agg.dread / n), near: agg.nearDeath, deaths: agg.deaths, scars: agg.scars, inc: Object.fromEntries(Object.entries(inc).map(([k, v]) => [k, Math.round(v / RUNS)])) };
  const fn = agg.fT || 1; Object.assign(row, { F_oil: agg.fT ? Math.round(agg.fFrac / fn * 100) : null, F_low: agg.fT ? Math.round(agg.fLow / fn * 100) : null, F_out: agg.fT ? Math.round(agg.fOut / fn * 100) : null, F_turns: agg.fRuns ? Math.round(agg.fT / agg.fRuns) : null });
  rows.push(row);
  if (!process.env.QUIET) console.log(JSON.stringify(row));
}
const avg = (k) => Math.round(rows.reduce((a, r) => a + parseFloat(r[k]), 0) / rows.length);
const fr = rows.filter((r) => r.F_oil != null); const fa = (k) => Math.round(fr.reduce((a, r) => a + r[k], 0) / Math.max(1, fr.length));
for (let a = 1; a <= 5; a++) { const rr = fr.filter((r) => r.act === a); if (rr.length) console.log('ACT', a, 'finishedOil', Math.round(rr.reduce((x, r) => x + r.F_oil, 0) / rr.length) + '%', 'low', Math.round(rr.reduce((x, r) => x + r.F_low, 0) / rr.length) + '%', 'out', Math.round(rr.reduce((x, r) => x + r.F_out, 0) / rr.length) + '%', 'turns', Math.round(rr.reduce((x, r) => x + r.F_turns, 0) / rr.length)); }
console.log('FINISHED oil', fa('F_oil') + '%', 'low', fa('F_low') + '%', 'out', fa('F_out') + '%', 'zones', fr.length);
console.log('MEAN avgOil', avg('avgOil') + '%', 'full', avg('full') + '%', 'low', avg('low') + '%', 'out', avg('out') + '%', 'turns', avg('turnsPerRun'), 'deaths', rows.reduce((a, r) => a + r.deaths, 0));
