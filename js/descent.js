'use strict';
// 下行（The Descent）——故事模式裡，「往下走」這件事本身的重量。
//  ・燈：燈油隨回合消耗。燈越暗看得越近；全黑時，黑暗會咬人，獵殺者會循著你來。
//  ・恐懼：黑暗、怪物、真相都會讓它上升。越恐懼越狂亂（傷害更高），但會看見不存在的東西，最後「凝視者」會來找你。
//    恐懼滿了會崩潰，留下永久的傷痕——只有回到營地花錢才治得好。
//  ・封印：每個區域的出口都被封住，要用不同的方式打開：搬運、點火、敲鐘、推石、斬斷守護者的錨。
//  ・回程：沒有傳送石。往上只能走回去，或燒掉一根稀有的歸途燭。營地只能下到你點燃過歸火台的區域。
//  ・追獵：在區域裡待得越久，就有越多東西循著燈光找上門。
(function () {
  const T = G.T, D = G.DIRS8;
  const S = (st) => st.story;
  const zoneOf = (st) => (st && st.mode === 'story' && st.story && !st.story.inHub) ? G.ZONES[st.story.zone] || null : null;
  G.zoneOf = zoneOf;
  G.zs = function (st, id) { const s = S(st); s.zs = s.zs || {}; const k = id || s.zone; return (s.zs[k] = s.zs[k] || {}); };

  // ================================================================ data
  Object.assign(G.OBJECTS, {
    beacon: { name: '歸火台', color: '#ffb050', interact: 'beacon', desc: '一座熄滅的火台。花燈油點燃它：周圍 3 格成為庇護所（不耗燈油、恐懼下降、凝視者與幻影無法靠近）。' },
    socket: { name: '嵌槽', color: '#d8b070', interact: 'socket', desc: '某個機關缺了一個零件。把對應的東西搬過來放進去。' },
    wardstone: { name: '錨石', color: '#c890ff', hp: 6, desc: '一塊被鎖鏈纏住的石頭，把力量輸送給附近的守護者。只要還有任何一塊錨石，守護者就不會受到傷害。打碎它。' },
    upstair: { name: '來時的路', color: '#a0c0e0', interact: 'upstair', desc: '你下來的路。往上走會回到上一個區域（那裡的怪物會回來）。' },
    lever: { name: '機關搖桿', color: '#d8b070', interact: 'lever', desc: '拉下它：沒有壓在壓板上的巨石，會被鎖鏈拉回原來的位置。巨石卡住的時候用。' },
    descent: { name: '下行之路', color: '#ffd070', interact: 'descent', desc: '通往深淵的繩索與階梯。你只能下到第一個區域，或你點燃過歸火台的區域。' },
  });
  Object.assign(G.ENEMIES, {
    watcher: { name: '凝視者', glyph: 'W', color: '#d8d0ff', hp: 26, dmg: 5, ai: 'watcher', heavy: true, horror: 1, tier: 0, cost: 6, story: 1,
      desc: '只在你「看不見」它的時候移動（每回合 2 格）。被你注視時一動不動——但你每看它一回合，恐懼就上升。與你相鄰時宣告重擊。點燃的歸火台會驅散它。' },
  });
  G.SCARS = {
    dim: { name: '畏光', desc: '視野 -1。', mod: ['vision', -1] },
    tremor: { name: '顫抖', desc: '血瓶回復量 -3。', mod: ['flaskLess', 3] },
    voices: { name: '幻聽', desc: '即使恐懼不高，也會看見幻影。' },
    insomnia: { name: '失眠', desc: '最大生命 -8%。', mod: ['maxHpPct', -8] },
    paranoia: { name: '多疑', desc: '受到的傷害 +8%。', mod: ['dmgTakenPct', 8] },
    numb: { name: '麻木', desc: '擊殺不再降低恐懼；燈油消耗 +1/10 回合。' },
  };
  G.DREAD_NAMES = ['平靜', '不安', '恐懼', '瘋狂'];
  G.DREAD_COL = ['#9ab0a0', '#d8c880', '#f09050', '#ff5070'];
  G.SUPS = {
    candle: { name: '歸途燭', desc: '在區域中點燃（不能在戰鬥中）：沿著燭光走回這一幕的營地。非常稀少。' },
    incense: { name: '鎮魂香', desc: '點燃：恐懼 -35。' },
  };

  // ================================================================ init & helpers
  G.lampInit = function (st) {
    st.lamp = { oil: 120, max: 120, lv: 0, acc: 0 };
    st.sup = { candle: 1, incense: 1 };
    st.dread = 0; st.scars = [];
    st.carry = null; st.collapse = null; st.plates = null;
  };
  G.hasScar = (st, k) => !!(st.scars && st.scars.indexOf(k) >= 0);
  G.dreadLv = (st) => { const d = st.dread || 0; return d >= 75 ? 3 : d >= 50 ? 2 : d >= 25 ? 1 : 0; };
  G.lampR = function (st) {
    if (!st.lamp || !zoneOf(st)) return null;
    const o = st.lamp.oil;
    return o <= 0 ? 2 : o < 40 ? 4 : o < 100 ? 6 : 7;
  };
  G.inSanctuary = (st, x, y) => st.ents.some((o) => o.type === 'beacon' && o.lit && !o.dead && G.cheb(o.x, o.y, x, y) <= 3);
  G.wardActive = (st) => st.ents.some((o) => o.type === 'wardstone' && !o.dead);
  G.hubKnown = (st, act) => !!(S(st).hubKnown && S(st).hubKnown[act]);
  // every number of the oil economy lives here (tuned with tools/oil simulations)
  G.OIL = {
    drain: 1, darkDrain: 1.5, carryDrain: 1,          // per turn
    actDrain: [1, 1, 1, 1.1, 1.25, 1.3],                // the deeper, the hungrier the dark
    emberBase: 1, emberTier3: 1, emberElite: 2, emberRare: 4, emberHunter: 0,   // oil leaked by kills
    brazier: 12, barrel: 4,                            // breaking things that burn
    pickup: 50, pickups: 5, darkPickups: 7,            // flasks lying around a zone
    chestChance: 0.35, chestOil: 40,
    sanctRate: 0.5, sanctCap: 0.35, beaconFuel: 60,    // resting at a lit beacon: slow, capped, and each fire runs out
    reserveMax: 150,
    burnOil: 30, burnDread: 15, burnCd: 25, burnMaxDread: 85,   // the sigil burns your mind for a flame
  };
  Object.defineProperty(G, 'RESERVE_MAX', { get: () => G.OIL.reserveMax });
  // oil beyond what the lamp holds goes into a spare flask, poured in automatically when the flame runs low
  G.addOil = function (st, n) {
    if (!st.lamp) return 0;
    const L = st.lamp, before = L.oil;
    L.oil = Math.min(L.max, L.oil + n);
    const over = n - (L.oil - before);
    if (over > 0) L.res = Math.min(G.RESERVE_MAX, (L.res || 0) + over);
    return n;
  };
  // the dead leak a little of the fire they stole: every kill feeds the lamp
  G.emberOf = function (st, e) {
    if (e.phantom || e.type === 'watcher') return 0;
    const d = G.edef(e), O = G.OIL;
    if (d.boss || d.small) return 0;
    if (e.hunter && !e.rare && !(e.elite && e.elite.length)) return O.emberHunter;
    return O.emberBase + ((d.tier || 1) >= 3 ? O.emberTier3 : 0) + (e.elite && e.elite.length ? O.emberElite : 0) + (e.rare ? O.emberRare : 0);
  };

  // vision follows the lamp
  const baseVision = G.vision;
  G.vision = function (st) {
    let v = baseVision(st);
    const L = G.lampR(st);
    if (L != null) v = Math.min(v, L + Math.max(0, Math.floor(G.mod(st, 'vision') / 2)));
    return Math.max(2, v);
  };
  // story difficulty: the deeper the zone, the meaner the abyss
  const th = G.tierHp, td = G.tierDmg;
  G.tierHp = (st) => th(st) * (st.mode === 'story' ? 1 + 0.045 * Math.max(0, st.depth - 1) : 1);
  G.tierDmg = (st) => td(st) * (st.mode === 'story' ? 1 + 0.022 * Math.max(0, st.depth - 1) : 1);

  // scars and dread feed the stat recalc
  const sm = G.storyMods;
  G.storyMods = function (st, add) {
    sm(st, add);
    if (st.mode !== 'story') return;
    for (const k of st.scars || []) { const sc = G.SCARS[k]; if (sc && sc.mod) add(sc.mod[0], sc.mod[1]); }
    const lv = G.dreadLv(st);
    if (lv >= 2 && zoneOf(st)) { add('allDmg', lv - 1); add('meleeDmg', lv - 1); }
  };

  // ================================================================ dread
  const WHISPER = {
    1: ['你聽見有人在叫一個名字。不是你的。', '燈影裡，有東西比你慢了半拍。', '牆在呼吸。很慢，很慢。'],
    2: ['你數了三次自己的手指。每次都不一樣。', '有人在你背後學你走路。', '你想不起來剛剛是從哪個方向進來的。'],
    3: ['它知道你在這裡。它一直都知道。', '你的影子轉過頭來看你。', '黑暗裡有七百雙眼睛。其中一雙，是你的。'],
  };
  G.addDread = function (st, n) {
    if (st.dread == null || st.mode !== 'story') return;
    if (n > 0 && !zoneOf(st)) return;
    const lv0 = G.dreadLv(st);
    st.dread = Math.max(0, Math.min(100, st.dread + n));
    const lv1 = G.dreadLv(st);
    if (lv1 !== lv0) {
      G.recalc(st);
      if (lv1 > lv0) {
        G.log(st, `【${G.DREAD_NAMES[lv1]}】${G.pick(st, WHISPER[lv1])}`, 'omen');
        G.emit('dread', { lv: lv1 });
        if (lv1 >= 2) G.emit('text', { x: G.P(st).x, y: G.P(st).y, t: G.DREAD_NAMES[lv1], c: G.DREAD_COL[lv1] });
      }
    }
    if (st.dread >= 90 && n > 0 && st.sup && st.sup.incense > 0 && !G.PREVIEW) { G.useIncense(st); G.log(st, '你在崩潰的前一刻，顫抖著點燃了一根鎮魂香。', 'event'); }
    if (st.dread >= 100) G.breakdown(st);
  };
  G.breakdown = function (st) {
    const pool = Object.keys(G.SCARS).filter((k) => !G.hasScar(st, k));
    st.dread = 55;
    const P = G.P(st);
    if (pool.length) {
      const k = G.pick(st, pool);
      st.scars.push(k);
      G.log(st, `你崩潰了。尖叫聲停下來的時候，你身上多了一道傷痕：【${G.SCARS[k].name}】${G.SCARS[k].desc}`, 'bad');
      G.emit('scar', { k });
      if (S(st)) G.jot(st, `崩潰，留下傷痕：${G.SCARS[k].name}`);
    } else {
      G.log(st, '你崩潰了。你已經沒有地方可以再裂開了——黑暗直接咬進了肉裡。', 'bad');
      G.damage(st, P, Math.ceil(P.mhp * 0.25), { by: 'env', kind: 'dark' });
    }
    G.emit('shake', { n: 10 });
    G.recalc(st);
  };
  G.addScar = function (st) {
    const pool = Object.keys(G.SCARS).filter((k) => !G.hasScar(st, k));
    if (!pool.length) return null;
    const k = G.pick(st, pool); st.scars.push(k); G.recalc(st); return k;
  };

  // ================================================================ per-turn tick (story zones only)
  G.huntInterval = function (st) {
    const z = zoneOf(st);
    if (!z || z.boss) return 9999;
    let n = z.alarm ? 26 : Math.max(36, 82 - z.depth * 1.8);
    if (st.carry) n *= 0.55;
    if (st.lamp && st.lamp.oil <= 0) n *= 0.6;
    if (st.collapse) n *= 0.6;
    return Math.round(n);
  };
  // fires you lit stay lit when the abyss reshapes: you always know where they are
  G.revealFires = function (st) {
    const m = st.map;
    for (const o of st.ents) {
      if (o.type !== 'beacon' || !o.lit) continue;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = o.x + dx, y = o.y + dy; if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.seen[y * m.w + x] = 1; }
    }
  };
  // the rope from camp ends at the anchor fire, not at the zone entrance
  G.arriveAtAnchor = function (st) {
    const z = zoneOf(st), s = S(st);
    if (!z || !(s.anchors && s.anchors[z.id])) return false;
    const o = st.ents.find((e) => e.type === 'beacon' && e.anchor && e.lit && !e.dead);
    if (!o) return false;
    const P = G.P(st);
    const c = G.storyNear(st, o.x, o.y, 1, 1)[0];
    if (!c) return false;
    P.x = c[0]; P.y = c[1];
    // whatever was sleeping inside the ring of firelight has moved off into the dark
    for (const e of st.ents) if (e.kind === 'enemy' && !e.dead && !e.qflag && !e.storyId && !e.warded && !(G.edef(e) || {}).boss && G.cheb(e.x, e.y, o.x, o.y) <= 4) e.dead = true;
    G.cleanup(st);
    G.updateAwake(st);
    return true;
  };
  G.descentEnter = function (st) {
    st.carry = null; st.collapse = null;
    st.huntT = st.turn + Math.round(G.huntInterval(st) * 1.3);
    st.watchT = st.turn + 40;
    st.phantN = 0;
    st.gazeSeen = {};
  };
  G.descentTick = function (st) {
    const z = zoneOf(st);
    if (!z || !st.lamp) return;
    const P = G.P(st);
    if (P.dead) return;
    const safe = G.inSanctuary(st, P.x, P.y);
    // ---- bells you have spotted keep the objective honest
    { const zs = G.zs(st); if (!zs.bells && st.ents.some((e) => e.type === 'bell' && e.quest)) { if (st.ents.some((e) => e.type === 'bell' && !e.quest)) st.ents = st.ents.filter((e) => !(e.type === 'bell' && !e.quest)); const k = G.bellsFound(st)[0]; if (k !== zs.bellSeen) { zs.bellSeen = k; G.campRefreshObjective(st); } } }
    // ---- oil
    const L0 = G.lampR(st);
    if (!safe) {
      let d = (z.dark ? G.OIL.darkDrain : G.OIL.drain) * (G.OIL.actDrain[z.act] || 1) + (st.carry ? G.OIL.carryDrain : 0) + (G.hasScar(st, 'numb') ? 0.1 : 0);
      st.lamp.acc = (st.lamp.acc || 0) + d;
      const w = Math.floor(st.lamp.acc);
      st.lamp.acc -= w;
      const before = st.lamp.oil;
      st.lamp.oil = Math.max(0, st.lamp.oil - w);
      if (before > 0 && st.lamp.oil <= 0 && !(st.lamp.res > 0) && !((st.dread || 0) < G.OIL.burnMaxDread && st.turn >= (st.burnT || 0))) { G.log(st, '燈熄了。黑暗像水一樣湧上來。', 'bad'); G.emit('lampout', {}); }
      else if (before >= 40 && st.lamp.oil < 40) G.log(st, '燈油快見底了。火光縮成了一小圈。', 'warn');
    }
    const Lm = st.lamp;
    if (safe && Lm.oil < Lm.max * G.OIL.sanctCap) {
      const b = st.ents.find((o) => o.type === 'beacon' && o.lit && !o.dead && G.cheb(o.x, o.y, P.x, P.y) <= 3 && (o.fuel == null || o.fuel > 0));
      if (b) {
        if (b.fuel == null) b.fuel = G.OIL.beaconFuel;
        st.lamp.sacc = (st.lamp.sacc || 0) + G.OIL.sanctRate;
        const n = Math.min(Math.floor(st.lamp.sacc), b.fuel, Math.ceil(Lm.max * G.OIL.sanctCap) - Lm.oil);
        if (n > 0) { st.lamp.sacc -= n; b.fuel -= n; Lm.oil += n; if (b.fuel <= 0) G.log(st, '歸火台的火小了下去。它還能庇護你，但已經分不出燈油了。', 'event'); }
      }
    }
    if (Lm.oil < 40 && Lm.res > 0) { const n = Math.min(Lm.res, Lm.max - Lm.oil); Lm.res -= n; Lm.oil += n; G.log(st, `你把備用油壺倒進燈裡（+${n}）。`, 'event'); }
    if (Lm.oil <= 0 && (st.dread || 0) < G.OIL.burnMaxDread && st.turn >= (st.burnT || 0)) {
      st.burnT = st.turn + G.OIL.burnCd;
      Lm.oil = G.OIL.burnOil;
      G.log(st, '燈熄滅的瞬間，你手背上的刻印燒了起來——它燒掉了一點你的理智，換來一小團火。（燈油 +30，恐懼 +15）', 'omen');
      G.emit('text', { x: P.x, y: P.y, t: '刻印燃燒', c: '#ff9060' });
      G.addDread(st, G.OIL.burnDread);
    }
    if (G.lampR(st) !== L0) G.updateAwake(st);
    // ---- dread
    const act = z.act;
    let drift = [0, 0, 0.015, 0.03, 0.05, 0.08][act] || 0.1;
    if (z.dark) drift += 0.04;
    if (st.lamp.oil <= 0) drift += 1.5;
    if (safe) drift = -2;
    G.addDread(st, drift);
    // the gaze of what you can see
    const vis = G.lastVis;
    if (vis) for (const e of st.ents) {
      if (e.dead || e.kind !== 'enemy' || !vis[e.y * st.map.w + e.x]) continue;
      const d = G.edef(e);
      if (e.type === 'watcher') G.addDread(st, 1.5);
      else if ((d.horror || e.rare) && !st.gazeSeen[e.id]) { st.gazeSeen[e.id] = 1; G.addDread(st, d.horror ? 4 : 2); }
    }
    // ---- the dark bites
    if (st.lamp.oil <= 0 && !safe && st.turn % 3 === 0) {
      const n = G.scaleE(st, 1 + Math.floor(act / 2));
      G.emit('text', { x: P.x, y: P.y, t: '黑暗', c: '#a080c0' });
      G.damage(st, P, n, { by: 'env', kind: 'dark', noScale: true });
      if (P.dead) return;
    }
    // ---- hunters follow the light
    if (st.turn >= (st.huntT || 0)) {
      const awake = st.ents.filter((e) => e.kind === 'enemy' && !e.dead && e.awake && !e.phantom).length;
      if (awake >= 12) st.huntT = st.turn + 10;
      else { G.spawnHunters(st); st.huntT = st.turn + G.huntInterval(st); }
    }
    // ---- madness: phantoms and the watcher
    let lv = G.dreadLv(st) + (G.hasScar(st, 'voices') ? 1 : 0);
    if (z.act >= 4) lv = Math.max(lv, 1);
    const ph = st.ents.filter((e) => e.phantom && !e.dead).length;
    if (lv >= 1 && ph < 3 && !safe && G.chance(st, [0, 0.015, 0.04, 0.07, 0.09][Math.min(4, lv)])) G.spawnPhantom(st);
    for (const e of st.ents) if (e.phantom && !e.dead && G.inSanctuary(st, e.x, e.y)) G.dissolve(st, e);
    const watchers = st.ents.filter((e) => e.type === 'watcher' && !e.dead);
    for (const w of watchers) if (G.inSanctuary(st, w.x, w.y)) { G.emit('text', { x: w.x, y: w.y, t: '退散', c: '#ffd080' }); w.dead = true; G.emit('die', { x: w.x, y: w.y, color: '#d8d0ff', id: w.id, ekind: 'enemy', etype: 'watcher' }); }
    if (G.dreadLv(st) >= 3 && !watchers.length && st.turn >= (st.watchT || 0)) { G.spawnWatcher(st); st.watchT = st.turn + 90; }
    // ---- carrying something hot
    if (st.carry && st.carry.hot && st.turn % 5 === 0) { G.applyBurn(st, P, 'env'); G.log(st, `${st.carry.name}燙傷了你的手。`, 'warn'); }
    // ---- the ground gives way
    if (st.collapse) G.collapseTick(st);
    // ---- pressure plates
    if (st.plates && !st.plates.length && !G.zs(st).plates) G.zs(st).plates = 1; // could not build the puzzle: never soft-lock
    if (st.plates && st.plates.length && !G.zs(st).plates) {
      const ok = st.plates.every(([x, y]) => { const o = G.entAt(st, x, y); return o && o.type === 'boulder'; });
      if (ok) {
        G.zs(st).plates = 1;
        G.log(st, '最後一塊壓板沉了下去。遠處傳來沉重的齒輪聲——有什麼東西打開了。', 'good');
        G.emit('shake', { n: 8 }); G.emit('unseal', {});
        G.campRefreshObjective(st);
      }
    }
  };

  // ================================================================ spawning
  function farSpots(st, minD, maxD, needHidden) {
    const P = G.P(st), m = st.map, dist = G.distMap(st, P.x, P.y), vis = G.lastVis, out = [];
    for (let i = 0; i < dist.length; i++) {
      const d = dist[i];
      if (d < minD || d > maxD) continue;
      if (needHidden && vis && vis[i]) continue;
      const x = i % m.w, y = (i / m.w) | 0;
      const t = m.t[i];
      if (t !== T.FLOOR && t !== T.GRASS && t !== T.METAL && t !== T.MUD && t !== T.ICE && t !== T.WATER) continue;
      if (G.entAt(st, x, y) || G.inSanctuary(st, x, y)) continue;
      out.push([x, y]);
    }
    return out;
  }
  G.farSpots = farSpots;
  function biomePool(st, filter) {
    const B = G.BIOMES[st.biome] || G.BIOMES.crypt, mt = Math.min(4, st.depth);
    let list = Object.keys(B.enemies).filter((k) => G.ENEMIES[k] && G.ENEMIES[k].tier >= 1 && G.ENEMIES[k].tier <= mt && (!filter || filter(G.ENEMIES[k])));
    if (!list.length) list = ['ghoul'];
    return list.map((k) => [k, B.enemies[k] || 1]);
  }
  G.spawnHunters = function (st) {
    const spots = farSpots(st, 12, 34, true);
    if (!spots.length) return;
    const c = G.pick(st, spots);
    const pool = biomePool(st);
    let left = Math.min(11, 2 + Math.floor(st.depth * 0.5));
    const kinds = [];
    for (let i = 0; i < 5 && left > 0; i++) {
      const cands = pool.filter(([k]) => G.ENEMIES[k].cost <= left);
      if (!cands.length) break;
      const k = G.wpick(st, cands); kinds.push(k); left -= G.ENEMIES[k].cost;
    }
    // faction hunters join in later acts
    const s = S(st), z = zoneOf(st);
    if (z && z.act >= 3 && s.rep.order <= -2 && G.chance(st, 0.4)) kinds.push('zealot', 'hound');
    if (z && z.act >= 3 && s.rep.choir <= -2 && G.chance(st, 0.3)) kinds.push('chorister');
    const pk = 500 + (st.turn % 1000);
    const near = G.storyNear(st, c[0], c[1], kinds.length, 0);
    kinds.forEach((k, i) => {
      const p = near[i]; if (!p) return;
      const el = i === 0 && G.chance(st, 0.35 + 0.02 * st.depth) ? G.rollElites(st, st, k).slice(0, 1 + (st.depth >= 14 ? 1 : 0)) : null;
      const e = G.mkEnemy(st, st, k, p[0], p[1], { awake: true, pack: pk, elite: el });
      e.hunter = 1;
    });
    G.log(st, G.pick(st, ['遠處傳來腳步聲——有東西循著你的燈光來了。', '黑暗裡響起了爪子刮過石頭的聲音。越來越近。', '你聞到了不屬於這裡的血腥味。它們在找你。']), 'warn');
    G.emit('hunters', { x: c[0], y: c[1] });
  };
  G.spawnPhantom = function (st) {
    const spots = farSpots(st, 7, 14, true);
    if (!spots.length) return;
    const c = G.pick(st, spots);
    const pool = biomePool(st, (d) => (d.ai === 'melee' || d.ai === 'ranged' || d.ai === 'charger') && !d.split && !d.bomber && !d.deathGas);
    const k = G.wpick(st, pool);
    const e = G.mkEnemy(st, st, k, c[0], c[1], { awake: true, pack: 900 + (st.phantN = (st.phantN || 0) + 1) });
    e.phantom = 1;
    if (G.chance(st, 0.25)) e.elite = G.rollElites(st, st, k).slice(0, 1);
  };
  G.dissolve = function (st, e) {
    if (e.dead) return;
    e.dead = true; e.intent = null;
    G.emit('text', { x: e.x, y: e.y, t: '幻影', c: '#c8b0ff' });
    G.emit('die', { x: e.x, y: e.y, color: '#c8b0ff', id: e.id, ekind: 'phantom', etype: e.type });
    G.log(st, `${G.ENEMIES[e.type] ? G.ENEMIES[e.type].name : '它'}像煙一樣散開了——它從來就不在那裡。`, 'omen');
    G.addDread(st, -2);
  };
  G.spawnWatcher = function (st) {
    const spots = farSpots(st, 10, 24, true);
    if (!spots.length) return null;
    const c = G.pick(st, spots);
    const e = G.mkEnemy(st, st, 'watcher', c[0], c[1], { awake: true, pack: 66 });
    G.log(st, '你感覺到有什麼東西在看著你。只要你一轉身，它就會更近一點。', 'bad');
    G.emit('watcher', { x: c[0], y: c[1] });
    return e;
  };

  // ================================================================ watcher AI: moves only when unseen
  G.seenBy = function (st, e) {
    const P = G.P(st);
    return G.cheb(e.x, e.y, P.x, P.y) <= G.vision(st) && G.los(st, P.x, P.y, e.x, e.y);
  };
  G.AI.watcher = function (st, e, d, ctx) {
    const Tg = ctx.T, P = G.P(st);
    if (G.cheb(e.x, e.y, Tg.x, Tg.y) === 1) {
      const dir = G.dirOf(Tg.x - e.x, Tg.y - e.y);
      e.intent = { k: 'tiles', offs: [[G.DIRS8[dir][0], G.DIRS8[dir][1]]], dmg: G.eDmg(st, e, d.dmg), dir };
      e.face = dir;
      return;
    }
    if (Tg === P && G.seenBy(st, e)) { e.gazed = 1; return; }
    e.gazed = 0;
    for (let i = 0; i < 2; i++) {
      let best = null, bs = ctx.dist[e.y * st.map.w + e.x];
      for (let k = 0; k < 8; k++) {
        const nx = e.x + D[k][0], ny = e.y + D[k][1];
        if (!G.walkable(st, nx, ny, e) || G.entAt(st, nx, ny) || G.inSanctuary(st, nx, ny)) continue;
        const t = G.tile(st, nx, ny);
        if (t === T.FIRE || t === T.SPIKES || t === T.PORTAL) continue;
        const sc = ctx.dist[ny * st.map.w + nx] + (k & 1 ? 0.01 : 0);
        if (sc < bs) { bs = sc; best = [nx, ny]; }
      }
      if (!best) break;
      G.stepTo(st, e, best[0], best[1], { by: 'env' }, false);
      if (e.dead || G.cheb(e.x, e.y, Tg.x, Tg.y) === 1) break;
    }
  };

  // ================================================================ damage hooks: phantoms, wardens, big hits
  const dmg0 = G.damage;
  G.damage = function (st, e, amt, src) {
    if (!e || e.dead) return 0;
    if (e.phantom && !G.PREVIEW) { G.dissolve(st, e); return 0; }
    if (src && src.by === 'enemy' && src.eid && !G.PREVIEW) { const a = st.ents.find((o) => o.id === src.eid); if (a && a.phantom) { G.dissolve(st, a); return 0; } }
    if (e.warded && G.wardActive(st)) { G.emit('text', { x: e.x, y: e.y, t: '錨定', c: '#c890ff' }); G.emit('clang', { x: e.x, y: e.y }); return 0; }
    const hp0 = e.hp;
    const r = dmg0(st, e, amt, src);
    if (e.kind === 'player' && r > 0 && st.mode === 'story' && r >= e.mhp * 0.25 && hp0 > 0) G.addDread(st, 3);
    return r;
  };
  const kill0 = G.kill;
  G.kill = function (st, e, src) {
    const was = e.dead;
    kill0(st, e, src);
    if (was || !e.dead || st.mode !== 'story') return;
    if (e.kind === 'obj' && (e.type === 'brazier' || e.type === 'barrel') && st.lamp && zoneOf(st)) { const n = e.type === 'brazier' ? G.OIL.brazier : G.OIL.barrel; G.addOil(st, n); G.emit('text', { x: e.x, y: e.y, t: `+${n} 燈油`, c: '#ffc060' }); }
    if (e.kind === 'obj' && e.type === 'wardstone') {
      const left = st.ents.filter((o) => o.type === 'wardstone' && !o.dead).length;
      G.log(st, left ? `錨石碎了。還剩 ${left} 塊。` : '最後一塊錨石碎了。守護者身上的鎖鏈斷開——它現在殺得死了。', left ? 'event' : 'good');
      G.emit('text', { x: e.x, y: e.y, t: left ? `錨石 ${left}` : '鎖鏈斷裂', c: '#c890ff' });
      if (!left) G.emit('unseal', {});
    }
    if (e.kind !== 'enemy') return;
    if (e.qdrop) G.dropItem(st, e.x, e.y, e.qdrop);
    if (e.type === 'watcher') { G.addDread(st, -25); G.log(st, '凝視者倒下了。它的眼睛到最後都沒有閉上。', 'good'); G.dropItem(st, e.x, e.y, G.genItem(st, { rarity: 2 })); }
    else if (!G.hasScar(st, 'numb')) G.addDread(st, e.rare ? -4 : -0.6);
    if (st.lamp && zoneOf(st)) { const n = G.emberOf(st, e); if (n) { G.addOil(st, n); G.emit('text', { x: e.x, y: e.y - 0.4, t: `+${n} 油`, c: '#ffb050' }); } }
  };
  const hit0 = G.enemyHit;
  G.enemyHit = function (st, src, t, dmg, fx, dir) {
    if (src && src.phantom && !G.PREVIEW) { G.dissolve(st, src); return; }
    return hit0(st, src, t, dmg, fx, dir);
  };
  const cast0 = G.canCast;
  G.canCast = function (st, slot) {
    if (st.carry) return { ok: false, why: `你的雙手抱著${st.carry.name}——先放下它（V，或點生命下方的「放下」）` };
    return cast0(st, slot);
  };
  const castS0 = G.castSkill;
  G.castSkill = function (st, slot, tg) {
    if (st.carry) { G.log(st, `你的雙手抱著${st.carry.name}，無法施放技能。先放下它（V）。`, 'warn'); return false; }
    return castS0(st, slot, tg);
  };
  // falling into a chasm in the story: you catch the edge and climb out; what you carried stays at the edge
  const enter0 = G.enterTile;
  G.enterTile = function (st, e, src, forced, dir) {
    const r = enter0(st, e, src, forced, dir);
    if (e.kind === 'player' && st.fell && st.mode === 'story') { st.fell = false; G.climbOut(st, '你跌進了裂縫——指甲摳住了岩壁，你爬了上來。'); }
    return r;
  };
  G.safeSpot = function (st, x, y, prefer) {
    const m = st.map; let best = null, bd = 1e9;
    for (let r = 1; r <= 14 && !(best && bd < 1e5); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 1 || ny < 1 || nx >= m.w - 1 || ny >= m.h - 1) continue;
      const t = m.t[ny * m.w + nx];
      if (G.blocksT(t) || t === T.CHASM || t === T.LAVA || t === T.STAIRS || G.TERR[t].hazard || G.entAt(st, nx, ny)) continue;
      const sc = prefer ? prefer(nx, ny) : 0;
      if (sc < bd) { bd = sc; best = [nx, ny]; }
    }
    return best;
  };
  G.climbOut = function (st, msg) {
    const P = G.P(st);
    const c = G.safeSpot(st, P.x, P.y, st._cdist ? (x, y) => st._cdist[y * st.map.w + x] : null);
    if (st.carry) { const d = c || [P.x, P.y]; st.ground.push({ x: d[0], y: d[1], item: st.carry }); G.log(st, `${st.carry.name}從你手裡滑了出去，卡在崖邊。`, 'warn'); st.carry = null; st.droppedT = st.turn; }
    if (c) { P.x = c[0]; P.y = c[1]; }
    G.log(st, msg, 'bad');
    G.emit('shake', { n: 6 });
    G.addDread(st, 5);
  };
  const flask0 = G.drinkFlask;
  G.drinkFlask = function (st) {
    const ok = flask0(st);
    if (ok && st.mode === 'story') G.addDread(st, -5);
    return ok;
  };

  // ================================================================ items: oil, heavy things
  G.mkOil = (st, n) => ({ kind: 'oil', n, name: `燈油（${n}）`, rarity: 1 });
  const pick0 = G.pickup;
  G.pickup = function (st) {
    const P = G.P(st);
    const held = [];
    for (let i = st.ground.length - 1; i >= 0; i--) {
      const g = st.ground[i];
      if (g.x !== P.x || g.y !== P.y) continue;
      if (g.item.kind === 'oil') {
        if (!st.lamp) { st.ground.splice(i, 1); continue; }
        if (st.lamp.oil >= st.lamp.max && (st.lamp.res || 0) >= G.RESERVE_MAX) { held.push(st.ground.splice(i, 1)[0]); continue; }
        const got = G.addOil(st, g.item.n);
        st.ground.splice(i, 1);
        G.log(st, st.lamp.oil >= st.lamp.max ? `燈是滿的，多的燈油裝進了備用油壺（${st.lamp.res}）。` : `補充了 ${got} 燈油。`, 'good');
        G.emit('pickup', { x: P.x, y: P.y, r: 1 });
        G.emit('text', { x: P.x, y: P.y, t: `+${got} 燈油`, c: '#ffc060' });
        continue;
      }
      if (g.item.kind === 'sup') {
        st.sup[g.item.sup] = (st.sup[g.item.sup] || 0) + 1;
        st.ground.splice(i, 1);
        G.log(st, `拾取：${G.SUPS[g.item.sup].name}`, 'r2');
        G.emit('pickup', { x: P.x, y: P.y, r: 2 });
        continue;
      }
      if (g.item.kind === 'quest' && g.item.heavy) {
        held.push(st.ground.splice(i, 1)[0]);
      }
    }
    const back = [];
    for (const g of held) {
      if (g.item.kind !== 'quest' || st.carry || st.droppedT === st.turn) { back.push(g); continue; }
      st.carry = g.item;
      G.log(st, `你抱起了${g.item.name}。雙手被佔住了——無法施放技能。`, 'r3');
      G.emit('pickup', { x: P.x, y: P.y, r: 3 });
      if (!g.item.seen) { g.item.seen = 1; G.emit('questitem', { name: g.item.name, text: g.item.text }); }
      if (g.item.collapse && !st.collapse) G.startCollapse(st, g.item.collapse);
      if (g.item.ambush && !g.item.ambushed) { g.item.ambushed = 1; G.ambush(st, g.item.ambush); }
      G.campRefreshObjective(st);
    }
    // the original pickup must never see what we left on the floor (it would swallow heavy things into the story or oil into the bag)
    pick0(st);
    for (const g of back) st.ground.push(g);
    if (back.some((g) => g.item.heavy) && st.carry) G.log(st, `你的手上已經抱著${st.carry.name}了。`, 'warn');
  };
  G.dropCarry = function (st) {
    const P = G.P(st);
    if (!st.carry) return false;
    st.ground.push({ x: P.x, y: P.y, item: st.carry });
    G.log(st, `你放下了${st.carry.name}。`, 'event');
    st.carry = null; st.droppedT = st.turn;
    G.campRefreshObjective(st);
    return true;
  };
  G.ambush = function (st, kinds) {
    const P = G.P(st);
    const sp = G.storyNear(st, P.x, P.y, kinds.length, 3);
    kinds.forEach((k, i) => { if (sp[i]) { const e = G.mkEnemy(st, st, k, sp[i][0], sp[i][1], { awake: true, pack: 444 }); e.hunter = 1; G.emit('summon', { x: e.x, y: e.y, c: '#ff6050' }); } });
    G.log(st, '埋伏！它們一直在等有人來拿這個東西。', 'bad');
  };

  // ================================================================ collapse: run
  G.startCollapse = function (st, turns) {
    const sp = G.stairsAt(st);
    if (!sp) return;
    const m = st.map, dist = new Int32Array(m.w * m.h).fill(-1), q = [sp[1] * m.w + sp[0]];
    dist[q[0]] = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const i = q[qi], x = i % m.w, y = (i / m.w) | 0;
      for (const [dx, dy] of D) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
        const k = ny * m.w + nx; if (dist[k] >= 0 || G.blocksT(m.t[k])) continue;
        dist[k] = dist[i] + 1; q.push(k);
      }
    }
    const P = G.P(st), pd = dist[P.y * m.w + P.x];
    st.collapse = { front: Math.max(pd + (turns || 10), 12), sx: sp[0], sy: sp[1] };
    st._cdist = dist;
    G.log(st, '大地開始崩塌！往出口跑——身後的一切都在墜入黑暗。', 'bad');
    G.emit('shake', { n: 14 }); G.emit('collapse', {});
  };
  G.stairsAt = function (st) {
    const m = st.map;
    for (let i = 0; i < m.t.length; i++) if (m.t[i] === T.STAIRS) return [i % m.w, (i / m.w) | 0];
    return null;
  };
  G.collapseTick = function (st) {
    const c = st.collapse, m = st.map;
    let dist = st._cdist;
    if (!dist || dist.length !== m.t.length) {
      // recompute after a reload (the distance field is not saved)
      const keep = c.front; G.startCollapse(st, 0); st.collapse.front = keep; dist = st._cdist;
    }
    c.front = Math.max(5, c.front - 1);
    const P = G.P(st);
    for (let i = 0; i < dist.length; i++) {
      if (dist[i] <= c.front || m.t[i] === T.CHASM || G.blocksT(m.t[i]) || dist[i] < 0) continue;
      m.t[i] = T.CHASM; m.tm[i] = 0;
      const x = i % m.w, y = (i / m.w) | 0;
      const o = G.entAt(st, x, y);
      if (o && o !== P && !G.isFlying(st, o)) G.kill(st, o, { by: 'env', kind: 'fall' });
      st.ground = st.ground.filter((g) => !(g.x === x && g.y === y && g.item.kind !== 'quest'));
      for (const g of st.ground) if (g.x === x && g.y === y && g.item.kind === 'quest') {
        const sp = G.safeSpot(st, x, y, (qx, qy) => dist[qy * m.w + qx] > c.front - 1 ? 1e6 : dist[qy * m.w + qx] * 0 + G.cheb(qx, qy, x, y));
        if (sp) { g.x = sp[0]; g.y = sp[1]; G.log(st, `${g.item.name}隨著碎石滾向出口的方向。`, 'warn'); }
      }
    }
    if (G.tile(st, P.x, P.y) === T.CHASM) {
      let best = null, bd = 1e9;
      for (let i = 0; i < dist.length; i++) {
        if (dist[i] < 0 || m.t[i] === T.CHASM || G.blocksT(m.t[i])) continue;
        const x = i % m.w, y = (i / m.w) | 0;
        if (G.entAt(st, x, y)) continue;
        const dd = G.cheb(x, y, P.x, P.y) * 10 + dist[i];
        if (dd < bd) { bd = dd; best = [x, y]; }
      }
      G.damage(st, P, Math.ceil(P.mhp * 0.3), { by: 'env', kind: 'fall', noScale: true });
      if (!P.dead) { if (best) { P.x = best[0]; P.y = best[1]; } G.log(st, '腳下的地面塌了！你抓住崖邊，爬了上來。', 'bad'); }
    }
    if (st.turn % 2 === 0) G.emit('shake', { n: 3 });
  };

  // ================================================================ interactions
  G.lightBeacon = function (st, o) {
    if (o.lit) return '火光很穩。這裡是安全的。';
    const cost = 25;
    if (!st.lamp || st.lamp.oil < cost) return `需要 ${cost} 燈油才能點燃它。`;
    st.lamp.oil -= cost;
    o.lit = 1; o.used = true;
    const s = S(st), z = zoneOf(st);
    if (o.anchor && z) { s.anchors = s.anchors || {}; s.anchors[z.id] = 1; G.jot(st, `在「${z.name}」點燃了歸火台。`); }
    if (o.seal) G.zs(st).beacons = (G.zs(st).beacons || 0) + 1;
    G.emit('boom', { x: o.x, y: o.y, r: 3, ring: true, c: '#ffb050' });
    G.campRefreshObjective(st);
    G.addDread(st, -8);
    for (const e of st.ents) if (e.phantom && !e.dead && G.inSanctuary(st, e.x, e.y)) G.dissolve(st, e);
    return o.anchor ? '火焰竄了起來。你在火台上綁好繩索，做了記號——從營地出發時，你可以直接下到這個區域的入口。\n\n火光周圍 3 格是庇護所：不耗燈油、恐懼下降，黑暗裡的東西不敢靠近。'
      : `火焰竄了起來。${o.seal ? '封印的一部分鬆動了。' : ''}\n\n火光周圍 3 格是庇護所。`;
  };
  G.fillSocket = function (st, o) {
    if (o.filled) return null;
    if (!st.carry || st.carry.id !== o.need) return `這個機關需要「${o.needName}」。${st.carry ? `你抱著的${st.carry.name}放不進去。` : ''}`;
    const it = st.carry;
    st.carry = null; o.filled = 1; o.used = true;
    const zs = G.zs(st);
    zs.sockets = (zs.sockets || 0) + 1;
    if (it.flag) G.sflag(st, it.flag);
    if (it.count) S(st)[it.count] = (S(st)[it.count] || 0) + 1;
    if (st.collapse) { st.collapse = null; G.log(st, '崩塌停了下來。', 'good'); }
    G.emit('boom', { x: o.x, y: o.y, r: 2, ring: true, c: '#ffd070' });
    G.emit('shake', { n: 6 }); G.emit('unseal', {});
    G.jot(st, `安放了${it.name}。`);
    G.campRefreshObjective(st);
    return it.placed || `你把${it.name}放進了${o.label || '嵌槽'}。某處傳來沉重的聲響。`;
  };
  // ordered bells: walk to one, read its inscription, ring it
  // the first bell you touch makes the others hum: they show up on your map
  G.bellEcho = function (st, self) {
    const zs = G.zs(st), m = st.map;
    if (zs.bellEcho) return 0;
    zs.bellEcho = 1;
    let n = 0;
    for (const b of st.ents) {
      if (b.type !== 'bell' || !b.quest) continue;
      if (b !== self && !m.seen[b.y * m.w + b.x]) n++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = b.x + dx, y = b.y + dy; if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.seen[y * m.w + x] = 1; }
    }
    if (n) G.log(st, `遠處有${n === 1 ? '另一口鐘' : `${n} 口鐘`}在黑暗裡低聲回應。（已標在地圖上）`, 'good');
    return n;
  };
  G.bellsFound = function (st) {
    const m = st.map; let k = 0, n = 0;
    for (const b of st.ents) if (b.type === 'bell' && b.quest) { n++; if (m.seen[b.y * m.w + b.x]) k++; }
    return [k, n];
  };
  G.ringQuestBell = function (st, o) {
    const zs = G.zs(st), z = zoneOf(st);
    zs.seq = zs.seq || [];
    G.useObject(st, o);
    const want = zs.seq.length;
    if (o.tag === want) {
      zs.seq.push(o.tag);
      const n = st.ents.filter((b) => b.type === 'bell' && b.quest).length;
      if (zs.seq.length >= n) { zs.bells = 1; G.emit('unseal', {}); G.campRefreshObjective(st); return '所有的鐘一起迴盪。聲音沒有散去，而是一直往下沉——遠處傳來石門滑開的聲音。'; }
      G.campRefreshObjective(st);
      return `鐘聲很穩，像是被誰接住了。（${zs.seq.length}/${n}）`;
    }
    zs.seq = [];
    for (const b of st.ents) if (b.type === 'bell' && b.quest) b.used = false;
    G.addDread(st, 8);
    const P = G.P(st);
    G.ambush(st, (z && z.bellWave) || ['ghoul', 'ghoul', 'archer']);
    void P;
    return '鐘聲走了調，像一聲尖叫。其他的鐘也跟著震動起來，然後安靜——順序全部亂了。\n\n黑暗裡有東西被吵醒了。';
  };

  // ================================================================ placement for seals (called from campaign placement)
  G.sealPlace = function (st, R, spotFor, p, ctx) {
    const s = S(st), z = G.ZONES[s.zone], zs = G.zs(st);
    const guard = (c, g) => { if (g) G.storySquad(st, c[0], c[1], g, { minD: 2 }).forEach((e) => { e.awake = false; }); };
    if (p.t === 'oil') {
      for (let i = 0; i < p.n; i++) { const c = spotFor('loose'); if (c) st.ground.push({ x: c[0], y: c[1], item: G.mkOil(st, p.amt || G.OIL.pickup) }); }
      return;
    }
    if (p.t === 'anchor') {
      const c = spotFor(p.at || 'mid');
      if (c) G.mkObj(st, 'beacon', c[0], c[1], { anchor: 1, lit: s.anchors && s.anchors[z.id] ? 1 : 0, used: !!(s.anchors && s.anchors[z.id]) });
      return;
    }
    if (p.t === 'beacons') {
      const have = zs.beacons || 0;
      for (let i = 0; i < p.n; i++) {
        const c = spotFor(i === 0 ? 'far' : 'any'); if (!c) continue;
        const lit = i < have;
        G.mkObj(st, 'beacon', c[0], c[1], { seal: 1, lit: lit ? 1 : 0, used: lit });
        if (!lit) guard(c, p.guard && p.guard[i % p.guard.length]);
      }
      return;
    }
    if (p.t === 'haul') {
      const n = p.n || 1, filled = zs.sockets || 0;
      for (let i = 0; i < n; i++) {
        const c = spotFor('exit'); if (!c) continue;
        G.mkObj(st, 'socket', c[0], c[1], { need: p.id, needName: p.name, label: p.socket || '嵌槽', filled: i < filled ? 1 : 0, used: i < filled });
      }
      for (let i = filled; i < n; i++) {
        const at = p.at ? (Array.isArray(p.at) ? p.at[i % p.at.length] : p.at) : 'far';
        const c = spotFor(at); if (!c) continue;
        st.ground.push({ x: c[0], y: c[1], item: { kind: 'quest', heavy: 1, id: p.id, name: p.name, text: p.text, placed: p.placed, flag: p.flag, count: p.count, hot: p.hot, collapse: p.collapse, ambush: p.ambush, rarity: 3 } });
        guard(c, p.guard && p.guard[i % p.guard.length]);
      }
      return;
    }
    if (p.t === 'warden') {
      if (p.flag && G.hasF(st, p.flag)) return;
      const c = spotFor(p.at || 'landmark'); if (!c) return;
      const e = G.spawnFoe(st, p.type, c[0], c[1], { name: p.name, sid: p.sid, elite: p.elites || null, hpMul: p.hpMul || 1.6 });
      e.qflag = p.flag; e.awake = false; e.rare = p.name; e.warded = 1;
      if (p.drop) e.qdrop = Object.assign({ kind: 'quest', rarity: 3 }, p.drop);
      guard(c, p.guard);
      const n = p.anchors || 3;
      for (let i = 0; i < n; i++) {
        const a = spotFor(i === 0 ? 'far' : 'any'); if (!a) continue;
        const o = G.mkObj(st, 'wardstone', a[0], a[1], { label: p.anchorName });
        o.hp = o.mhp = Math.round(6 * G.ws(st));
        guard(a, p.anchorGuard);
      }
      return;
    }
    if (p.t === 'bells') {
      const tags = G.shuffle(R, p.labels.map((_, i) => i));
      for (let i = 0; i < p.labels.length; i++) {
        const c = spotFor(i === 0 ? 'far' : i === 1 ? 'landmark' : 'any'); if (!c) continue;
        G.mkObj(st, 'bell', c[0], c[1], { quest: 1, tag: tags[i], label: p.labels[tags[i]], used: !!zs.bells });
        if (p.guard) guard(c, p.guard[i % p.guard.length]);
      }
      // ordinary biome bells look the same: never let them pose as part of the sequence
      st.ents = st.ents.filter((e) => !(e.kind === 'obj' && e.type === 'bell' && !e.quest));
      zs.seq = [];
      return;
    }
    if (p.t === 'plates') {
      if (zs.plates) return;
      st.plates = [];
      const ok0 = (r) => r !== ctx.start && r !== ctx.stairsRoom && r.w >= 6;
      const rooms = G.shuffle(R, ctx.rooms.filter((r) => ok0(r) && !ctx.used.has(r))).concat(G.shuffle(R, ctx.rooms.filter((r) => ok0(r) && ctx.used.has(r))));
      const m = st.map, W = m.w;
      for (const r of rooms) {
        if (st.plates.length >= p.n) break;
        let made = false;
        for (let dy = 0; dy < r.h - 2 && !made; dy++) {
          const y = r.y + 1 + dy;
          for (const side of [-1, 1]) {
            const px = side < 0 ? r.x : r.x + r.w - 1, wall = px + side;
            if (m.t[y * W + wall] !== T.WALL) continue;
            const bx = px - side * 3, sx = px - side * 4;
            let ok = true;
            for (let x = Math.min(px, sx); x <= Math.max(px, sx); x++) { if (m.t[y * W + x] === T.WALL || m.t[y * W + x] === T.STAIRS) ok = false; }
            if (!ok) continue;
            if (st.plates.some(([qx, qy]) => qy === y)) continue;
            let important = false;
            for (let x = Math.min(px, sx); x <= Math.max(px, sx); x++) { const o = G.entAt(st, x, y); if (o && (o.kind === 'player' || o.type === 'npc' || o.type === 'note' || o.type === 'beacon' || o.type === 'socket' || o.type === 'bell')) important = true; if (st.ground.some((g) => g.x === x && g.y === y && g.item.kind === 'quest')) important = true; }
            if (important) continue;
            for (let x = Math.min(px, sx); x <= Math.max(px, sx); x++) {
              m.t[y * W + x] = T.FLOOR; m.tm[y * W + x] = 0; G.setCloud(st, x, y, 0, 0);
              const o = G.entAt(st, x, y); if (o && o.kind !== 'player') { o.dead = true; }
            }
            G.cleanup(st);
            st.ground = st.ground.filter((g) => !(g.y === y && g.x >= Math.min(px, sx) && g.x <= Math.max(px, sx)));
            const bo = G.mkObj(st, 'boulder', bx, y);
            st.plates.push([px, y]);
            st.plateHome = st.plateHome || []; st.plateHome.push([bo.id, bx, y]);
            let lv = null;
            for (const yy of [y - 1, y + 1]) { if (lv) break; if (yy <= r.y - 1 || yy >= r.y + r.h) continue; const lx = sx; if (m.t[yy * W + lx] !== T.WALL && !G.TERR[m.t[yy * W + lx]].hazard && m.t[yy * W + lx] !== T.CHASM && m.t[yy * W + lx] !== T.LAVA && !G.entAt(st, lx, yy)) lv = [lx, yy]; }
            if (lv) G.mkObj(st, 'lever', lv[0], lv[1]);
            ctx.used.add(r);
            made = true; break;
          }
        }
      }
      return;
    }
    if (p.t === 'watchers') {
      for (let i = 0; i < p.n; i++) { const c = spotFor('far'); if (c) G.mkEnemy(st, st, 'watcher', c[0], c[1], { awake: true, pack: 66 }); }
      return;
    }
    if (p.t === 'sup') {
      if (zs['sup_' + p.sup + (p.k || '')]) return;
      const c = spotFor(p.at || 'far'); if (!c) return;
      G.mkObj(st, 'chest', c[0], c[1], { bonus: 1, sup: p.sup, supKey: 'sup_' + p.sup + (p.k || '') });
      guard(c, p.guard);
    }
  };
  // chests may hold a lamp supply or oil
  const chest0 = G.openChest;
  if (chest0) G.openChest = function (st, o) {
    const r = chest0(st, o);
    if (st.mode === 'story' && st.lamp) {
      if (o.sup) { G.dropItem(st, o.x, o.y, { kind: 'sup', sup: o.sup, name: G.SUPS[o.sup].name, rarity: 2 }); if (o.supKey) G.zs(st)[o.supKey] = 1; }
      else if (G.chance(st, G.OIL.chestChance)) G.dropItem(st, o.x, o.y, G.mkOil(st, G.OIL.chestOil));
      else if (G.chance(st, 0.06)) G.dropItem(st, o.x, o.y, { kind: 'sup', sup: 'incense', name: G.SUPS.incense.name, rarity: 2 });
    }
    return r;
  };

  // ================================================================ hooks into the turn loop and movement
  const spt = G.startPlayerTurn;
  G.startPlayerTurn = function (st) {
    spt(st);
    if (st.mode === 'story' && st.lamp) G.descentTick(st);
  };
  const tm0 = G.tryMove;
  G.tryMove = function (st, dir) {
    const P = G.P(st), o = G.entAt(st, P.x + D[dir][0], P.y + D[dir][1]);
    if (o && o.kind === 'obj' && o.type === 'wardstone') { G.melee(st, dir); return { ok: true }; }
    return tm0(st, dir);
  };

  // a boss you already killed does not come back; whatever it left behind is still there
  const gen0 = G.genFloor;
  G.genFloor = function (st) {
    gen0(st);
    const s = st.mode === 'story' && st.story, z = s && !s.inHub && G.ZONES[s.zone];
    if (!z || !z.boss || !s.bossDone[z.id]) return;
    const b = st.ents.find((e) => e.kind === 'enemy' && G.edef(e).boss);
    if (!b) return;
    const bx = b.x, by = b.y;
    for (const e of st.ents) if (e.kind === 'enemy') e.dead = true;
    G.cleanup(st);
    G.setT(st, bx, by, T.STAIRS);
    st.enrageAt = 0;
    const scene = z.id === 'colossus' ? ['lift', 'lift'] : z.id === 'spire' ? ['aslan', 'aslan'] : null;
    if (scene && !s.done[scene[1]] && z.needFlag && !G.hasF(st, z.needFlag)) {
      const sp = G.storyNear(st, bx, by + 2, 1, 1)[0];
      if (sp) G.mkObj(st, 'npc', sp[0], sp[1], { npc: scene[0], scene: scene[1], qmark: 1 });
    }
  };
  G.pullLever = function (st) {
    let n = 0;
    for (const h of st.plateHome || []) {
      const [id, hx, hy] = h;
      let b = st.ents.find((o) => o.id === id && !o.dead);
      if (!b) {
        // it fell into the dark: the chains drag up a new one
        if (G.entAt(st, hx, hy)) continue;
        b = G.mkObj(st, 'boulder', hx, hy); h[0] = b.id; n++;
        G.emit('text', { x: hx, y: hy, t: '新的巨石', c: '#d8b070' });
        continue;
      }
      if ((st.plates || []).some(([x, y]) => x === b.x && y === b.y)) continue;
      if (b.x === hx && b.y === hy) continue;
      const occ = G.entAt(st, hx, hy);
      if (occ && occ !== b) continue;
      b.x = hx; b.y = hy; n++;
      G.emit('text', { x: hx, y: hy, t: '歸位', c: '#d8b070' });
    }
    G.emit('shake', { n: 3 });
    return n ? `鎖鏈嘎嘎作響，${n} 塊巨石被拉回了原位。` : '鎖鏈動了一下，但沒有巨石需要歸位（或原位被什麼東西擋住了）。';
  };

  // ================================================================ consumables
  G.useIncense = function (st) {
    if (!st.sup || !(st.sup.incense > 0)) return false;
    st.sup.incense--;
    st.dread = Math.max(0, (st.dread || 0) - 35);
    G.recalc(st);
    G.log(st, '鎮魂香的煙很苦，但你的手不抖了。（恐懼 -35）', 'good');
    G.emit('text', { x: G.P(st).x, y: G.P(st).y, t: '鎮魂', c: '#c0e0d0' });
    return true;
  };
})();
