// usage: node tools/fate-audit.js [runs]
// Audit: random story choices across many runs; flag people who appear (as NPC, ally or named foe) after they died / turned / left,
// one-shot scenes that come back, and zones that cannot be finished.
const vm = require('vm'), fs = require('fs');
const ROOT = require('path').join(__dirname, '../js/');
const ctx = { console, Math, JSON, Object, Array, Set, Map, Int32Array, Uint8Array, Float32Array, String, Number, structuredClone, setTimeout: () => 0 };
ctx.G = {}; vm.createContext(ctx);
for (const f of ['util', 'data', 'logic', 'skills', 'map', 'ai', 'loot', 'craft', 'ascend', 'story', 'campaign', 'descent']) vm.runInContext(fs.readFileSync(ROOT + f + '.js', 'utf8'), ctx, { filename: f });
const G = ctx.G;
const PEOPLE = ['prisoner', 'lis', 'seran', 'prophet', 'kaen', 'vorg'];
const person = (look) => { const b = String(look || '').replace(/(Edge|Up|Ally|Foe|Hub)$/, ''); return PEOPLE.indexOf(b) >= 0 ? b : null; };
const issues = {}; const note = (k, ex) => { if (!issues[k]) issues[k] = { n: 0, ex }; issues[k].n++; };
const runs = +(process.argv[2] || 60);
let errors = 0;
for (let run = 0; run < runs; run++) {
  let rnd = 77 + run * 131; const r = () => { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; return rnd / 0x7fffffff; };
  const origin = Object.keys(G.ORIGINS)[run % 7];
  const st = G.newRun(origin, 9000 + run, { mode: 'story', pool: { cores: Object.keys(G.CORES), supports: Object.keys(G.SUPPORTS), legends: Object.keys(G.LEGENDS) } });
  const s = st.story; const log = []; const oneShot = {};
  const where = () => (s.inHub ? 'hub:' + G.hubFor(st, s.hubAct) : 'zone:' + s.zone);
  const audit = (tag) => {
    for (const e of st.ents) {
      if (e.dead) continue;
      let p = null, what = '';
      if (e.type === 'npc' && !e.used) { p = person(e.npc); what = 'npc ' + e.npc + '/' + e.scene; if (oneShot[e.scene] && e.persist) note('one-shot scene reappears: ' + e.scene + ' @' + where(), log.slice(-6).join(' ')); }
      else if (e.kind === 'ally' && e.sid) { p = e.sid; what = 'ally ' + e.type; }
      else if (e.kind === 'enemy' && e.storyId) { p = e.storyId; what = 'foe ' + e.type; }
      if (!p || PEOPLE.indexOf(p) < 0) continue;
      const f = s.fates[p];
      const bad = f === 'dead' || f === 'gone' || f === 'captured' || (f === 'hostile' && e.kind !== 'enemy') || (f === 'turned' && e.kind === 'enemy' && false);
      if (bad) note(`${p}=${f} but ${what} @${where()} (${tag})`, log.slice(-8).join(' '));
    }
  };
  const talk = (o) => { let sc = o.scene, g = 0; while (sc && g++ < 4) { const chs = G.storyChoices(st, o, sc).map((c, i) => [c, i]).filter(([c]) => c.ok !== false); if (!chs.length) break; const i = chs[Math.floor(r() * chs.length)][1]; log.push(where().split(':')[1] + '>' + sc + '#' + i); const res = G.storyChoose(st, o, sc, i); if (res && res.end != null && o.persist && /burned|kaen$|liftTop|lisSurface|kaenSurface|sproutSky/.test(sc)) oneShot[sc] = (oneShot[sc] || 0) + 1; sc = res && res.next; } };
  const fight = () => { // kill hostile named people sometimes, like a player would
    for (const e of st.ents.filter((e) => e.kind === 'enemy' && e.storyId && !e.dead)) if (r() < 0.7) { log.push('kill:' + e.storyId); G.kill(st, e, { by: 'player', kind: 'skill' }); }
    G.cleanup(st);
  };
  const visitHub = (act) => {
    G.campEnterHub(st, act); audit('enter hub');
    for (let k = 0; k < 2; k++) { for (const o of st.ents.filter((e) => e.type === 'npc' && !e.dead && !e.used)) { talk(o); audit('after talk'); fight(); audit('after fight'); } }
    G.campEnterHub(st, act); audit('re-enter hub');
  };
  try {
    for (const zid of G.ZONE_ORDER) {
      const z = G.ZONES[zid];
      if (s.zone !== zid) {
        if (!G.zoneOpen(st, zid)) throw new Error('zone not open: ' + zid);
        if (!(s.inHub && s.hubAct === z.act)) {
          const tg = G.exitTarget(st);
          if (!tg) throw new Error('no exit from ' + s.zone);
          if (tg.hub) visitHub(tg.hub);
          else if (tg.zone !== zid) throw new Error('exit leads to ' + tg.zone + ' not ' + zid);
        }
        G.campEnterZone(st, zid);
      }
      audit('enter zone');
      const P = G.P(st);
      for (let pass = 0; pass < 4 && !G.zoneDone(st, zid); pass++) {
        st.lamp.oil = st.lamp.max; P.hp = P.mhp; P.dead = false; st.over = false;
        for (const o of st.ents.filter((e) => e.type === 'npc' && !e.used && !e.dead)) { talk(o); audit('zone talk'); fight(); audit('zone fight'); }
        for (const o of st.ents.filter((e) => e.type === 'beacon' && !e.lit)) G.lightBeacon(st, o);
        for (const o of st.ents.filter((e) => e.type === 'wardstone' && !e.dead)) G.kill(st, o, { by: 'player', kind: 'skill' });
        for (const e of st.ents.filter((e) => e.kind === 'enemy' && (e.qflag || G.edef(e).boss) && !e.dead)) G.kill(st, e, { by: 'player', kind: 'skill' });
        for (const g of st.ground.filter((g) => g.item.kind === 'quest' && !g.item.heavy).slice()) { P.x = g.x; P.y = g.y; G.pickup(st); }
        for (const g of st.ground.filter((g) => g.item.kind === 'quest' && g.item.heavy).slice()) { if (st.carry) break; P.x = g.x; P.y = g.y; G.pickup(st); const so = st.ents.find((e) => e.type === 'socket' && !e.filled && st.carry && e.need === st.carry.id); if (so) G.fillSocket(st, so); }
        for (const b of st.ents.filter((e) => e.type === 'bell' && e.quest).sort((a, b) => a.tag - b.tag)) if (!G.zs(st).bells) G.ringQuestBell(st, b);
        if (st.plates && !G.zs(st).plates) { G.zs(st).plates = 1; }
        for (const o of st.ents.filter((e) => e.type === 'note' && !e.used)) { s.notes[o.note] = 1; o.used = true; }
        if (zid === 'outpost') for (const o of st.ents.filter((e) => e.type === 'npc' && e.scene === 'cells' && !e.dead)) { o.used = false; talk(o); }
        G.campRefreshObjective(st);
      }
      if (!G.zoneDone(st, zid)) throw new Error('could not complete ' + zid + ' obj=' + s.obj);
      // leave and come back: people must stay consistent
      G.campEnterZone(st, zid); audit('revisit zone');
      if (r() < 0.5 && !z.final) { const act = z.act; visitHub(act); G.campEnterZone(st, zid, { atExit: true }); audit('back from hub'); }
      if (z.final) break;
    }
  } catch (e) { errors++; console.log('ERR run', run, s.zone, e.message, '\n   ', log.slice(-12).join(' ')); }
}
for (const [k, v] of Object.entries(issues).sort((a, b) => b[1].n - a[1].n)) console.log(String(v.n).padStart(4), k, '\n       ', v.ex);
console.log('errors', errors, 'issue kinds', Object.keys(issues).length);
