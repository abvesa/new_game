'use strict';
// Currencies, crafting, rune experience. Loot is never junk: every drop is material for something.
(function () {
  // ---------------------------------------------------------------- currencies
  G.MATS = {
    ash: { name: '灰燼', color: '#b0a898', r: 0, w: 22, price: 4, desc: '分解任何物品都會留下的殘渣。在工坊「淬鍊」裝備：物品等級 +1（花費隨物品等級提高）。物品等級提高底材屬性、固有詞綴，以及之後能擲出的詞綴階級上限。' },
    whet: { name: '磨石', color: '#e0d8c8', r: 1, w: 26, price: 25, desc: '選擇一條詞綴，提升一階（不超過物品等級允許的上限）。' },
    aug: { name: '增幅石', color: '#7896ff', r: 1, w: 24, price: 22, desc: '增加一條隨機詞綴。普通物品會升為魔法，魔法物品已滿則升為稀有。' },
    dust: { name: '符文之塵', color: '#b090ff', r: 1, w: 18, price: 18, desc: '給予一個核心或支援符文經驗（相當於約 8 次擊殺）。' },
    annul: { name: '剝離石', color: '#c8d0e0', r: 2, w: 12, price: 40, desc: '選擇一條詞綴並移除它。' },
    chaos: { name: '混沌石', color: '#e0b040', r: 2, w: 13, price: 55, desc: '把物品重鑄為稀有，重新擲出全部詞綴（3–4 條）。' },
    extract: { name: '萃取針', color: '#90e0c0', r: 2, w: 9, price: 50, desc: '摧毀一件裝備，把其中一條你選擇的詞綴封存成「銘文」。' },
    inscribe: { name: '銘刻墨', color: '#80c0ff', r: 2, w: 9, price: 50, desc: '把一則銘文刻在裝備的銘刻欄位上。每件裝備一欄，銘文無視部位限制。' },
    drill: { name: '鑿孔錐', color: '#c8a070', r: 2, w: 9, price: 70, desc: '技能石板插槽 +1（最多 5）。' },
    exalt: { name: '崇高石', color: '#f2d256', r: 3, w: 4, price: 180, desc: '增加一條「當前最高階」的隨機詞綴；已滿時，取代階級最低的一條。' },
    ascend: { name: '升階石', color: '#ff8c2e', r: 3, w: 4, price: 150, desc: '物品等級 +5，所有可升階的詞綴提升一階。對傳奇也有效。' },
    fuse: { name: '熔合核', color: '#ff70a0', r: 3, w: 4, price: 130, desc: '融合兩件同部位的裝備：保留第一件的底材與最高的物品等級 +2，從兩件的詞綴中挑選要保留的。同名傳奇融合會提升星級（多一條詞綴欄位）。' },
    prism: { name: '異化稜鏡', color: '#ff90ff', r: 3, w: 3, price: 160, desc: '把核心符文異化成它的變體形態，或在變體之間切換。' },
    corrupt: { name: '腐化之血', color: '#d02040', r: 3, w: 4, price: 120, desc: '不可預測：可能大幅強化、獲得腐化詞綴、重鑄成六詞綴，或被詛咒。腐化的物品無法再被修改（銘刻除外）。' },
  };
  G.MAT_ORDER = Object.keys(G.MATS);
  G.mkMat = (st, mat, n) => ({ kind: 'mat', mat, n: n || 1, rarity: G.MATS[mat].r, name: G.MATS[mat].name });
  G.rollMat = function (st, bonus) {
    const b = Math.max(0, bonus || 0);
    return G.wpick(st, G.MAT_ORDER.map((k) => { const M = G.MATS[k]; return [k, M.w * (M.r >= 3 ? 1 + b * 0.25 : M.r === 2 ? 1 + b * 0.1 : 1)]; }));
  };
  G.matFindMul = (st) => (1 + G.mod(st, 'matFind') * 0.1) * (1 + 0.25 * (st.tier || 0));
  G.enemyDrops = function (st, e, x, y) {
    const d = G.edef(e);
    if (d.small) return;
    const mul = G.matFindMul(st);
    const bonus = st.lootBonus + (st.reward === 'elite' ? 2 : 0);
    if (e.rare) {
      G.dropItem(st, x, y, G.genItem(st, { bonus: bonus + 4, rarity: G.chance(st, 0.25) ? 3 : 2 }));
      G.dropItem(st, x, y, G.genItem(st, { bonus: bonus + 3 }));
      const n = 3 + Math.floor(mul);
      for (let i = 0; i < n; i++) G.dropItem(st, x, y, G.mkMat(st, G.rollMat(st, bonus + 3), 1));
      return;
    }
    if (e.elite.length) {
      G.dropItem(st, x, y, G.genItem(st, { bonus: bonus + 2 }));
      const n = 1 + (G.chance(st, Math.min(0.9, 0.4 * mul)) ? 1 : 0);
      for (let i = 0; i < n; i++) G.dropItem(st, x, y, G.mkMat(st, G.rollMat(st, bonus + 1), 1));
      return;
    }
    const pm = Math.min(0.6, (0.1 + Math.min(0.12, st.depth * 0.006)) * mul);
    if (G.chance(st, pm)) G.dropItem(st, x, y, G.mkMat(st, G.rollMat(st, bonus), 1));
    if (G.chance(st, 0.035)) G.dropItem(st, x, y, G.genItem(st, { bonus }));
  };

  // what salvaging gives (deterministic preview when real=false)
  G.salvageYield = function (st, it, real) {
    const out = {};
    const add = (k, n) => { if (n > 0) out[k] = (out[k] || 0) + n; };
    const roll = (p) => (real ? G.chance(st, p) : p >= 0.5);
    if (it.kind === 'support') { add('dust', 1 + Math.floor((it.lvl || 1) / 3)); add('gold', 3); return out; }
    if (it.kind === 'tablet') {
      add('dust', 1 + it.rarity + Math.floor((it.lvl || 1) / 3));
      for (const sp of it.sockets) if (sp) add('dust', 1);
      if (it.sockets.length >= 4) add('drill', 1);
      add('gold', 4);
      return out;
    }
    add('ash', 1 + Math.floor((it.ilvl || 1) / 3) + Math.max(0, it.rarity) * 2);
    add('gold', 2 + it.rarity * 3);
    if (it.rarity >= 1 && roll(0.4)) add('whet', 1);
    if (it.rarity >= 2) add(real ? G.pick(st, ['aug', 'annul', 'chaos', 'aug', 'whet']) : 'aug', 1);
    if (it.rarity >= 3) { add('ascend', 1); if (roll(0.35)) add('exalt', 1); }
    if (it.corrupt && roll(0.5)) add('corrupt', 1);
    return out;
  };
  G.yieldText = function (st, it) {
    const y = G.salvageYield(st, it, false);
    return Object.keys(y).map((k) => k === 'gold' ? `${y[k]} 金` : `${G.MATS[k].name}×${y[k]}`).join('、') + (it.rarity >= 1 && it.kind !== 'support' && it.kind !== 'tablet' ? '（另有機會獲得其他通貨）' : '');
  };

  // ---------------------------------------------------------------- rune experience
  function gainXp(obj, key, lvlKey, n, max) {
    obj[key] = (obj[key] || 0) + n;
    let up = 0;
    while ((obj[lvlKey] || 1) < max && obj[key] >= G.xpNeed(obj[lvlKey] || 1)) { obj[key] -= G.xpNeed(obj[lvlKey] || 1); obj[lvlKey] = (obj[lvlKey] || 1) + 1; up++; }
    if ((obj[lvlKey] || 1) >= max) obj[key] = Math.min(obj[key], G.xpNeed(obj[lvlKey] || 1));
    return up;
  }
  G.runeMax = (it) => G.RUNE_MAX + (it.corruptLv || 0);
  G.runeXp = function (st, n) {
    n = Math.max(1, Math.round(n * (1 + G.mod(st, 'runeXp') * 0.1)));
    for (const t of st.inv.skills) {
      if (!t) continue;
      if (gainXp(t, 'xp', 'lvl', n, G.runeMax(t))) { G.emit('levelup', { core: t.core }); G.log(st, `【${G.coreName(t)}】升到了 ${t.lvl} 級！`, 'good'); }
      t.slv = t.slv || []; t.sxp = t.sxp || [];
      t.sockets.forEach((sp, i) => {
        if (!sp) return;
        const o = { lvl: t.slv[i] || 1, xp: t.sxp[i] || 0 };
        const before = G.rankOf(o.lvl);
        if (gainXp(o, 'xp', 'lvl', n, G.RUNE_MAX)) {
          if (G.rankOf(o.lvl) > before) { G.log(st, `${G.SUPPORTS[sp].name}符文強度提升到 ${G.roman(G.rankOf(o.lvl))}！`, 'good'); G.emit('levelup', { sup: sp }); }
        }
        t.slv[i] = o.lvl; t.sxp[i] = o.xp;
      });
    }
  };
  G.feedRune = function (st, it, n) {
    if (it.kind === 'tablet') return gainXp(it, 'xp', 'lvl', n, G.runeMax(it));
    return gainXp(it, 'xp', 'lvl', n, G.RUNE_MAX);
  };
  G.totalXp = function (it) { let x = it.xp || 0; for (let L = 1; L < (it.lvl || 1); L++) x += G.xpNeed(L); return x; };

  // ---------------------------------------------------------------- item references
  // ref = { src: 'bag'|'gear'|'skill', i } ; i = bag index / gear slot / skill slot
  G.refItem = function (st, ref) {
    if (!ref) return null;
    if (ref.src === 'bag') return st.inv.bag[ref.i];
    if (ref.src === 'gear') return st.inv.gear[ref.i];
    if (ref.src === 'skill') return st.inv.skills[ref.i];
    return null;
  };
  G.isGear = (it) => !!it && G.GEAR_KINDS.indexOf(it.kind) >= 0;
  G.maxAffix = (it) => (it.corrupt6 ? 6 : G.MAX_AFFIX[it.rarity] + (it.rarity === 3 ? (it.rank || 1) - 1 : 0));
  G.maxIlvl = (st) => (st.stats.maxDepth || st.depth) + 5 + 2 * (st.tier || 0);
  G.temperCost = (it) => 2 + Math.floor((it.ilvl || 1) * 0.8);
  function rename(st, it) { if (it.rarity < 3) it.name = G.gearName(st, it); }
  function spend(st, mat, n) { st.mats[mat] = (st.mats[mat] || 0) - (n || 1); }
  const have = (st, mat, n) => (st.mats[mat] || 0) >= (n || 1);

  // every crafting operation: can() returns true or a reason string
  G.CRAFT = {
    temper: {
      name: '淬鍊', mat: 'ash', for: 'gear', cost: (st, it) => G.temperCost(it),
      desc: '物品等級 +1：底材屬性與固有詞綴隨之成長，之後擲出的詞綴階級上限也提高。',
      can: (st, it) => (it.ilvl || 1) >= G.maxIlvl(st) ? `物品等級已達目前上限（${G.maxIlvl(st)}，隨深度提高）` : true,
      apply: (st, it) => { it.ilvl = (it.ilvl || 1) + 1; G.refreshItem(it); return `物品等級提升到 ${it.ilvl}。`; },
    },
    whet: {
      name: '磨礪', mat: 'whet', for: 'gear', pick: 'affix', desc: '選擇一條詞綴，提升一階。',
      can: (st, it) => (it.corrupt ? '已腐化' : it.affixes.some((a) => !a.fix && a.t < G.affixTier(it.ilvl || 1)) ? true : '沒有可以提升的詞綴（先淬鍊提高物品等級）'),
      pickOk: (st, it, a) => !a.fix && a.t < G.affixTier(it.ilvl || 1),
      apply: (st, it, i) => { const a = it.affixes[i]; a.t++; a.v = G.affixVal(a.k, a.t); return `${G.AFFIXES[a.k].t(a.v)}（${G.roman(a.t)} 階）`; },
    },
    aug: {
      name: '增幅', mat: 'aug', for: 'gear', desc: '增加一條隨機詞綴（必要時提升稀有度）。',
      can: (st, it) => (it.corrupt ? '已腐化' : it.affixes.length >= G.maxAffix(it) && it.rarity >= 2 ? '詞綴已滿' : true),
      apply: (st, it) => {
        if (it.affixes.length >= G.maxAffix(it) && it.rarity < 2) it.rarity++;
        const a = G.rollAffixes(st, it.kind, 1, it.affixes.map((x) => x.k), it.ilvl);
        if (!a.length) return '沒有可以加上的詞綴。';
        it.affixes.push(a[0]);
        if (it.rarity === 0) it.rarity = 1;
        rename(st, it);
        return `新增：${G.AFFIXES[a[0].k].t(a[0].v)}`;
      },
    },
    annul: {
      name: '剝離', mat: 'annul', for: 'gear', pick: 'affix', desc: '選擇一條詞綴移除。',
      can: (st, it) => (it.corrupt ? '已腐化' : it.affixes.length ? true : '沒有詞綴'),
      pickOk: () => true,
      apply: (st, it, i) => { const a = it.affixes.splice(i, 1)[0]; return `移除了：${G.AFFIXES[a.k].t(a.v)}`; },
    },
    chaos: {
      name: '混沌重鑄', mat: 'chaos', for: 'gear', desc: '變為稀有並重新擲出全部詞綴。',
      can: (st, it) => (it.corrupt ? '已腐化' : it.rarity === 3 ? '傳奇物品無法重鑄' : true),
      apply: (st, it) => { it.rarity = 2; it.affixes = G.rollAffixes(st, it.kind, G.ri(st, 3, 4), null, it.ilvl); it.name = G.gearName(st, it); return '詞綴在混沌中重組了。'; },
    },
    exalt: {
      name: '崇高', mat: 'exalt', for: 'gear', desc: '增加一條最高階的詞綴（已滿則取代最低階的一條）。',
      can: (st, it) => (it.corrupt ? '已腐化' : true),
      apply: (st, it) => {
        const top = G.affixTier(it.ilvl || 1);
        let msg = '';
        if (it.affixes.length >= G.maxAffix(it)) {
          if (it.rarity < 2) { it.rarity = 2; }
          else {
            let lo = -1; for (let i = 0; i < it.affixes.length; i++) if (lo < 0 || (it.affixes[i].fix ? 0 : it.affixes[i].t) < (it.affixes[lo].fix ? 0 : it.affixes[lo].t)) lo = i;
            const r = it.affixes.splice(lo, 1)[0]; msg = `（取代了 ${G.AFFIXES[r.k].t(r.v)}）`;
          }
        }
        const pool = G.affixPool(it.kind, it.affixes.map((x) => x.k));
        if (!pool.length) return '沒有可以加上的詞綴。';
        const k = G.wpick(st, pool.map((p) => [p, G.AFFIXES[p].w || 5]));
        const a = G.mkAffix(st, k, it.ilvl, top);
        it.affixes.push(a);
        if (it.rarity < 1) it.rarity = 1;
        rename(st, it);
        return `新增：${G.AFFIXES[k].t(a.v)}${a.fix ? '' : `（${G.roman(a.t)} 階）`}${msg}`;
      },
    },
    ascend: {
      name: '升階', mat: 'ascend', for: 'gear', desc: '物品等級 +5，所有可升階詞綴提升一階。',
      can: (st, it) => (it.corrupt ? '已腐化' : true),
      apply: (st, it) => {
        it.ilvl = (it.ilvl || 1) + 5;
        for (const a of it.affixes) if (!a.fix) { a.t = Math.min(G.affixTier(it.ilvl), a.t + 1); a.v = G.affixVal(a.k, a.t); }
        G.refreshItem(it);
        return `物品等級提升到 ${it.ilvl}，詞綴全部升階。`;
      },
    },
    extract: {
      name: '萃取', mat: 'extract', for: 'gear', pick: 'affix', destroys: true, desc: '摧毀物品，把一條詞綴封存成銘文。',
      can: (st, it, ref) => (ref.src !== 'bag' ? '只能萃取背包中的物品' : !it.affixes.length ? '沒有詞綴' : st.inscr.length >= 8 ? '銘文庫已滿（8）' : true),
      pickOk: () => true,
      apply: (st, it, i, ref) => { const a = it.affixes[i]; st.inscr.push({ k: a.k, v: a.v, t: a.t, fix: a.fix }); st.inv.bag[ref.i] = null; return `封存了銘文：${G.AFFIXES[a.k].t(a.v)}`; },
    },
    inscribe: {
      name: '銘刻', mat: 'inscribe', for: 'gear', pick: 'ins', desc: '把銘文刻上銘刻欄位（取代舊的）。',
      can: (st) => (st.inscr.length ? true : '銘文庫是空的（先用萃取針封存詞綴）'),
      pickOk: (st, it, ins) => !it.affixes.some((a) => a.k === ins.k),
      apply: (st, it, i) => { const ins = st.inscr.splice(i, 1)[0]; it.ins = { k: ins.k, v: ins.v, t: ins.t, fix: ins.fix }; return `刻下了：${G.AFFIXES[ins.k].t(ins.v)}`; },
    },
    fuse: {
      name: '熔合', mat: 'fuse', for: 'gear', pick: 'item', desc: '選擇背包中另一件同部位裝備融合。',
      can: (st, it, ref) => (it.corrupt ? '已腐化' : G.fuseCands(st, it, ref).length ? true : '背包裡沒有同部位的裝備'),
      apply: null, // two-step, handled by G.fuseApply
    },
    corrupt: {
      name: '腐化', mat: 'corrupt', for: 'any', desc: '賭上一切。結果無法預測，之後無法修改。',
      can: (st, it) => (it.corrupt ? '已經腐化了' : it.kind === 'support' ? '支援符文無法腐化' : true),
      apply: (st, it) => G.corruptItem(st, it),
    },
    drill: {
      name: '鑿孔', mat: 'drill', for: 'tablet', desc: '插槽 +1（最多 5）。',
      can: (st, it) => (it.corrupt ? '已腐化' : it.sockets.length >= 5 ? '已經有 5 個插槽' : true),
      apply: (st, it) => { it.sockets.push(null); it.slv = it.slv || []; it.sxp = it.sxp || []; it.slv.push(1); it.sxp.push(0); return `現在有 ${it.sockets.length} 個插槽。`; },
    },
    dust: {
      name: '灌注', mat: 'dust', for: 'rune', desc: '給予此符文經驗。',
      can: (st, it) => ((it.lvl || 1) >= (it.kind === 'tablet' ? G.runeMax(it) : G.RUNE_MAX) ? '已達最高等級' : true),
      apply: (st, it) => { const up = G.feedRune(st, it, 30); return up ? `升到了 ${it.lvl} 級！` : `獲得 30 經驗（${it.xp}/${G.xpNeed(it.lvl || 1)}）。`; },
    },
    devour: {
      name: '吞噬', mat: null, for: 'rune', pick: 'item', desc: '吞噬背包中另一個同名符文，獲得它全部的經驗 +40。',
      can: (st, it, ref) => (G.devourCands(st, it, ref).length ? true : '背包裡沒有同名的符文'),
      apply: null,
    },
    prism: {
      name: '異化', mat: 'prism', for: 'tablet', pick: 'variant', desc: '選擇一種變體形態（或恢復原型）。',
      can: (st, it) => (it.corrupt ? '已腐化' : G.VARIANTS[it.core] ? true : '這個核心沒有變體'),
      apply: (st, it, vid) => { it.vt = vid || null; it.name = G.coreName(it) + '石板'; return `化為【${G.coreName(it)}】。`; },
    },
  };
  const NEED = { extract: 'inscribe', inscribe: 'inscribe', prism: 'prism', corrupt: 'corrupt' };
  G.craftFor = function (it, st) {
    if (!it) return [];
    st = st || (G.UI && G.UI.st);
    if (st && !G.featureOn(st, 'workshop')) return [];
    const out = [];
    for (const k in G.CRAFT) {
      const c = G.CRAFT[k];
      if (st && NEED[k] && !G.featureOn(st, NEED[k])) continue;
      if (c.for === 'gear' && G.isGear(it)) out.push(k);
      else if (c.for === 'tablet' && it.kind === 'tablet') out.push(k);
      else if (c.for === 'rune' && (it.kind === 'tablet' || it.kind === 'support')) out.push(k);
      else if (c.for === 'any' && (G.isGear(it) || it.kind === 'tablet')) out.push(k);
    }
    return out;
  };
  G.craftCost = (st, it, k) => { const c = G.CRAFT[k]; return c.cost ? c.cost(st, it) : 1; };
  G.craftCan = function (st, it, k, ref) {
    const c = G.CRAFT[k];
    if (c.mat && !have(st, c.mat, G.craftCost(st, it, k))) return `需要 ${G.MATS[c.mat].name} ×${G.craftCost(st, it, k)}`;
    return c.can(st, it, ref);
  };
  // run a craft (arg = picked index / variant id / other ref)
  G.craftApply = function (st, ref, k, arg) {
    const it = G.refItem(st, ref);
    const c = G.CRAFT[k];
    if (!it || G.craftFor(it, st).indexOf(k) < 0 || G.craftCan(st, it, k, ref) !== true) return null;
    let msg;
    if (k === 'fuse') msg = G.fuseApply(st, ref, arg.ref, arg.keep);
    else if (k === 'devour') msg = G.devourApply(st, it, arg);
    else msg = c.apply(st, it, arg, ref);
    if (msg == null) return null;
    if (c.mat) spend(st, c.mat, G.craftCost(st, it, k));
    G.recalc(st);
    G.log(st, `${c.name}：${msg}`, 'craft');
    G.emit('craft', { k, r: it.rarity });
    return msg;
  };

  // ---------------------------------------------------------------- fusion
  G.fuseCands = (st, it, ref) => st.inv.bag.map((b, i) => [b, i]).filter(([b, i]) => b && b !== it && b.kind === it.kind && !b.corrupt && !(ref.src === 'bag' && ref.i === i)).map(([, i]) => i);
  G.fusePool = function (a, b) {
    const pool = a.affixes.map((x) => Object.assign({}, x, { from: 0 }));
    for (const x of b.affixes) {
      const j = pool.findIndex((p) => p.k === x.k);
      if (j >= 0) { if ((x.fix ? 0 : x.t) > (pool[j].fix ? 0 : pool[j].t)) pool[j] = Object.assign({}, x, { from: 1 }); }
      else pool.push(Object.assign({}, x, { from: 1 }));
    }
    return pool;
  };
  G.fuseResult = function (a, b) {
    const sameLeg = a.leg && b.leg && a.leg === b.leg;
    const rarity = Math.max(a.rarity, b.rarity === 3 && !a.leg ? 2 : b.rarity);
    const rank = sameLeg ? Math.min(5, (a.rank || 1) + (b.rank || 1)) : (a.rank || 1);
    const tmp = { rarity, rank, leg: a.leg };
    return { rarity, rank, sameLeg, ilvl: Math.max(a.ilvl || 1, b.ilvl || 1) + 2, max: G.maxAffix(tmp) };
  };
  G.fuseApply = function (st, ref, bi, keep) {
    const a = G.refItem(st, ref), b = st.inv.bag[bi];
    if (!a || !b || b.kind !== a.kind) return null;
    const pool = G.fusePool(a, b);
    const r = G.fuseResult(a, b);
    const picked = (keep || []).filter((i) => pool[i]).slice(0, r.max).map((i) => { const x = Object.assign({}, pool[i]); delete x.from; return x; });
    a.affixes = picked;
    a.rarity = r.rarity; a.ilvl = r.ilvl;
    if (a.rarity === 3) a.rank = r.rank;
    if (!a.ins && b.ins) a.ins = b.ins;
    G.refreshItem(a);
    if (a.rarity < 3) a.name = G.gearName(st, a);
    st.inv.bag[bi] = null;
    return r.sameLeg ? `${a.name} 提升到 ${'★'.repeat(a.rank)}！` : `融合完成：保留 ${picked.length} 條詞綴，物品等級 ${a.ilvl}。`;
  };
  G.devourCands = (st, it, ref) => st.inv.bag.map((b, i) => [b, i]).filter(([b, i]) => b && b !== it && b.kind === it.kind && (it.kind === 'tablet' ? b.core === it.core : b.sup === it.sup) && !(ref.src === 'bag' && ref.i === i)).map(([, i]) => i);
  G.devourApply = function (st, it, bi) {
    const b = st.inv.bag[bi];
    if (!b) return null;
    const n = G.totalXp(b) + 40;
    st.inv.bag[bi] = null;
    const up = G.feedRune(st, it, n);
    return `吞噬了 ${b.name}，獲得 ${n} 經驗${up ? `，升到 ${it.lvl} 級！` : '。'}`;
  };

  // ---------------------------------------------------------------- corruption
  G.corruptItem = function (st, it) {
    it.corrupt = true;
    const r = G.rnd(st);
    if (it.kind === 'tablet') {
      if (r < 0.3) { it.corruptLv = 3; it.lvl = (it.lvl || 1) + 1; return '腐化的力量突破了極限：等級上限 +3，等級 +1！'; }
      if (r < 0.55) { it.sockets.push(null); it.slv = it.slv || []; it.sxp = it.sxp || []; it.slv.push(1); it.sxp.push(0); return `長出了一個扭曲的插槽（${it.sockets.length}）！`; }
      if (r < 0.8) { const vs = G.VARIANTS[it.core]; if (vs) { it.vt = G.pick(st, vs).id; it.name = G.coreName(it) + '石板'; return `被扭曲成了【${G.coreName(it)}】。`; } it.lvl = (it.lvl || 1) + 2; return '等級 +2。'; }
      if (it.sockets.length > 1) { const sp = it.sockets.pop(); it.slv && it.slv.pop(); it.sxp && it.sxp.pop(); if (sp) { const fi = G.bagFree(st); if (fi >= 0) st.inv.bag[fi] = G.mkSupport(st, sp); } return '一個插槽碎裂了……'; }
      return '什麼都沒發生——除了它現在已經腐化了。';
    }
    if (r < 0.28) {
      for (const a of it.affixes) if (!a.fix) { a.t += 2; a.v = G.affixVal(a.k, a.t); }
      return '詞綴全部提升了兩階！';
    }
    if (r < 0.55) {
      const m = G.pick(st, G.CORRUPT_MODS);
      it.cmods = [{ k: m.k, v: m.v }];
      return `獲得腐化詞綴：${G.modText(m.k, m.v)}`;
    }
    if (r < 0.75) {
      it.corrupt6 = true; if (it.rarity < 2) it.rarity = 2;
      it.affixes = G.rollAffixes(st, it.kind, 6, null, (it.ilvl || 1) + 3);
      if (it.rarity < 3) it.name = G.gearName(st, it);
      return '物品在血中重鑄，擁有六條詞綴！';
    }
    const c = G.pick(st, G.CURSE_MODS);
    it.cmods = [{ k: c.k, v: c.v }];
    return `被詛咒了：${G.modText(c.k, c.v)}`;
  };
  G.modText = (k, v) => (G.AFFIXES[k] ? G.AFFIXES[k].t(v) : G.EXTRA_MODS[k] ? G.EXTRA_MODS[k](v) : k);
})();
