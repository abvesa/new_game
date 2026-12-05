'use strict';
(function () {
  // ---------------------------------------------------------------- generation
  G.rollRarity = function (st, bonus) {
    const b = Math.max(0, bonus || 0) + G.mod(st, 'rarityFind');
    return G.wpick(st, [[0, Math.max(10, 42 - 4 * b)], [1, 38 + b], [2, 15 + 2.5 * b], [3, 1.2 + 0.7 * b]]);
  };
  G.dropIlvl = (st, bonus) => Math.max(1, st.depth + (st.tier || 0) * 2 + Math.max(0, bonus || 0) + G.ri(st, -1, 1));
  G.genItem = function (st, o) {
    o = o || {};
    const kind = o.kind || G.wpick(st, [['weapon', 10], ['armor', 8], ['helm', 7], ['gloves', 7], ['boots', 7], ['amulet', 6], ['ring', 9], ['tablet', 13], ['support', 16]]);
    const ilvl = o.ilvl || G.dropIlvl(st, o.bonus);
    if (kind === 'support') return G.mkSupport(st, o.sup || G.pick(st, st.pool.supports), G.startLvl(st, ilvl));
    let rar = o.rarity != null ? o.rarity : G.rollRarity(st, o.bonus);
    if (kind === 'tablet') {
      const t = G.mkTablet(st, o.core || G.pick(st, st.pool.cores), rar);
      t.lvl = G.startLvl(st, ilvl);
      if (G.VARIANTS[t.core] && G.chance(st, 0.06 + 0.03 * rar)) { t.vt = G.pick(st, G.VARIANTS[t.core]).id; t.name = G.coreName(t) + '石板'; }
      return t;
    }
    if (rar === 3) {
      const legs = st.pool.legends.filter((l) => G.LEGENDS[l].slot === kind);
      if (legs.length) return G.mkLegend(st, G.pick(st, legs), ilvl);
      rar = 2;
    }
    return G.mkGear(st, kind, rar, o.base, ilvl);
  };
  G.startLvl = (st, ilvl) => Math.max(1, Math.min(12, 1 + Math.floor((ilvl - 1) / 3) + G.ri(st, -1, 1)));
  function rollTier(st, ilvl) {
    const max = G.affixTier(ilvl);
    const lo = Math.max(1, max - 3);
    const opts = [];
    for (let t = lo; t <= max; t++) opts.push([t, 1 + (max - t)]);
    return G.wpick(st, opts);
  }
  G.rollTier = rollTier;
  function affixPool(kind, exclude) {
    return Object.keys(G.AFFIXES).filter((k) => G.AFFIXES[k].slots.indexOf(kind) >= 0 && (!exclude || exclude.indexOf(k) < 0));
  }
  G.affixPool = affixPool;
  G.mkAffix = function (st, k, ilvl, tier) {
    const t = tier || rollTier(st, ilvl);
    const A = G.AFFIXES[k];
    if (A.fix) { const v = A.fix.length > 1 ? A.fix[Math.min(A.fix.length - 1, G.ri(st, 0, A.fix.length - 1))] : A.fix[0]; return { k, v, t: 1, fix: 1 }; }
    return { k, v: A.tv(t), t };
  };
  function rollAffixes(st, kind, n, exclude, ilvl) {
    const pool = affixPool(kind, exclude);
    const out = [];
    for (let i = 0; i < n && pool.length; i++) {
      const k = G.wpick(st, pool.map((p) => [p, G.AFFIXES[p].w || 5]));
      pool.splice(pool.indexOf(k), 1);
      out.push(G.mkAffix(st, k, ilvl || st.depth));
    }
    return out;
  }
  G.rollAffixes = rollAffixes;
  G.baseDef = (it) => (G.BASES[it.kind] || {})[it.base] || null;
  // recompute ilvl-dependent parts (implicit)
  G.refreshItem = function (it) {
    const b = G.baseDef(it);
    it.imp = [];
    if (b && b.imp && G.AFFIXES[b.imp]) {
      const t = G.implicitTier(it.ilvl || 1);
      const A = G.AFFIXES[b.imp];
      it.imp.push({ k: b.imp, v: A.fix ? A.fix[0] : A.tv(t), t: A.fix ? 1 : t, fix: A.fix ? 1 : 0 });
    }
    return it;
  };
  G.basesFor = (kind, ilvl) => Object.keys(G.BASES[kind] || {}).filter((k) => (G.BASES[kind][k].minIlvl || 0) <= ilvl);
  G.mkGear = function (st, kind, rar, base, ilvl) {
    ilvl = ilvl || st.depth;
    const b = base || G.pick(st, G.basesFor(kind, ilvl));
    const n = rar === 0 ? 0 : rar === 1 ? G.ri(st, 1, 2) : G.ri(st, 3, 4);
    const it = { uid: st.nextUid++, kind, base: b, rarity: rar, ilvl, affixes: rollAffixes(st, kind, n, null, ilvl), ins: null };
    G.refreshItem(it);
    it.name = gearName(st, it);
    return it;
  };
  G.mkLegend = function (st, id, ilvl) {
    const L = G.LEGENDS[id];
    const kind = L.slot;
    ilvl = ilvl || st.depth;
    const base = L.base || G.pick(st, Object.keys(G.BASES[kind]));
    const it = { uid: st.nextUid++, kind, base, rarity: 3, leg: id, rank: 1, ilvl, affixes: rollAffixes(st, kind, G.ri(st, 1, 2), null, ilvl), name: L.name, ins: null };
    return G.refreshItem(it);
  };
  G.mkTablet = function (st, core, rar) {
    const n = [1, G.ri(st, 1, 2), 2, 3][rar];
    return { uid: st.nextUid++, kind: 'tablet', core, rarity: rar, sockets: new Array(n).fill(null), slv: new Array(n).fill(1), sxp: new Array(n).fill(0), lvl: 1, xp: 0, cdLeft: 0, name: G.CORES[core].name + '石板' };
  };
  G.mkSupport = function (st, sup, lvl) {
    return { uid: st.nextUid++, kind: 'support', sup, rarity: -1, lvl: lvl || 1, xp: 0, name: G.SUPPORTS[sup].name + '符文' };
  };
  function baseName(it) {
    const b = G.baseDef(it);
    if (b) return b.name;
    if (it.kind === 'weapon') return G.FIST.name;
    return G.SLOT_NAMES[it.kind] || '';
  }
  G.baseName = baseName;
  function gearName(st, it) {
    const b = baseName(it);
    if (it.rarity === 0) return b;
    if (it.rarity === 1) return (it.affixes[0] ? G.AFFIXES[it.affixes[0].k].adj : '') + '之' + b;
    return G.pick(st, G.RARE_A) + G.pick(st, G.RARE_B);
  }
  G.gearName = gearName;
  G.itemName = (it) => it.name;
  G.itemColor = (it) => it.kind === 'quest' ? '#ffd070' : it.kind === 'support' ? G.SUPPORTS[it.sup].color : it.kind === 'mat' ? G.MATS[it.mat].color : G.RCOL[Math.max(0, it.rarity)];
  G.price = function (it) {
    if (it.kind === 'support') return 30 + (it.lvl || 1) * 4;
    if (it.kind === 'tablet') return [20, 35, 65, 130][it.rarity] + (it.lvl || 1) * 4;
    return [15, 30, 60, 140][it.rarity] + (it.ilvl || 1) * 2;
  };
  G.salvageValue = (it) => Math.max(1, Math.floor(G.price(it) / 8));

  G.genStock = function (st) {
    const b = st.lootBonus + 1;
    const stock = [
      G.genItem(st, { kind: st.mode === 'story' ? G.pick(st, ['amulet', 'ring', 'boots']) : 'tablet', bonus: b }),
      G.genItem(st, { kind: 'support' }),
      G.genItem(st, { kind: G.pick(st, ['weapon', 'armor', 'helm']), bonus: b }),
      G.genItem(st, { kind: G.pick(st, ['gloves', 'boots', 'amulet', 'ring']), bonus: b }),
    ];
    const disc = st.boons.indexOf('pact_fallen') >= 0 ? 0.8 : 1;
    return stock.map((item) => ({ item, price: Math.round(G.price(item) * (1 + st.depth * 0.05) * disc) }));
  };

  // ---------------------------------------------------------------- inventory ops
  G.bagFree = (st) => st.inv.bag.indexOf(null);
  G.equipGear = function (st, bi, slot) {
    const it = st.inv.bag[bi];
    if (!it) return false;
    let target = slot;
    if (it.kind === 'ring') target = slot || (!st.inv.gear.ring1 ? 'ring1' : !st.inv.gear.ring2 ? 'ring2' : 'ring1');
    else target = it.kind;
    if (G.GEAR_SLOTS.indexOf(target) < 0) return false;
    const old = st.inv.gear[target];
    st.inv.gear[target] = it;
    st.inv.bag[bi] = old || null;
    G.recalc(st);
    G.discoverItem(it);
    return true;
  };
  G.unequipGear = function (st, slot) {
    const it = st.inv.gear[slot];
    const fi = G.bagFree(st);
    if (!it || fi < 0) return false;
    st.inv.gear[slot] = null;
    st.inv.bag[fi] = it;
    G.recalc(st);
    return true;
  };
  G.equipTablet = function (st, bi, slot) {
    const it = st.inv.bag[bi];
    if (!it || it.kind !== 'tablet') return false;
    const old = st.inv.skills[slot];
    st.inv.skills[slot] = it;
    st.inv.bag[bi] = old || null;
    G.discoverItem(it);
    return true;
  };
  G.unequipTablet = function (st, slot) {
    const it = st.inv.skills[slot];
    const fi = G.bagFree(st);
    if (!it || fi < 0) return false;
    st.inv.skills[slot] = null;
    st.inv.bag[fi] = it;
    return true;
  };
  // socket a support gem from bag into tablet (equipped slot index or bag index)
  G.socketGem = function (st, bi, where, si) {
    const gem = st.inv.bag[bi];
    if (!gem || gem.kind !== 'support') return false;
    const tab = where.skill != null ? st.inv.skills[where.skill] : st.inv.bag[where.bag];
    if (!tab || tab.kind !== 'tablet' || si >= tab.sockets.length) return false;
    const old = tab.sockets[si];
    tab.slv = tab.slv || []; tab.sxp = tab.sxp || [];
    const oldLv = tab.slv[si] || 1, oldXp = tab.sxp[si] || 0;
    tab.sockets[si] = gem.sup; tab.slv[si] = gem.lvl || 1; tab.sxp[si] = gem.xp || 0;
    if (old) { const g = G.mkSupport(st, old, oldLv); g.xp = oldXp; st.inv.bag[bi] = g; } else st.inv.bag[bi] = null;
    G.discover('supports', gem.sup);
    return true;
  };
  G.unsocket = function (st, skillSlot, si) {
    const tab = st.inv.skills[skillSlot];
    const fi = G.bagFree(st);
    if (!tab || !tab.sockets[si] || fi < 0) return false;
    const g = G.mkSupport(st, tab.sockets[si], (tab.slv && tab.slv[si]) || 1); g.xp = (tab.sxp && tab.sxp[si]) || 0;
    st.inv.bag[fi] = g;
    tab.sockets[si] = null; if (tab.slv) tab.slv[si] = 1; if (tab.sxp) tab.sxp[si] = 0;
    return true;
  };
  G.salvage = function (st, bi) {
    const it = st.inv.bag[bi];
    if (!it) return null;
    const got = G.salvageYield(st, it, true);
    st.inv.bag[bi] = null;
    for (const k in got) if (k === 'gold') st.gold += got[k]; else st.mats[k] = (st.mats[k] || 0) + got[k];
    return got;
  };

  // ---------------------------------------------------------------- events
  G.EVENT_POOL = ['adventurer', 'statue', 'fountain', 'cursedChest', 'altar', 'gambler', 'library', 'obelisk', 'idol', 'alchemyTable'];
  G.EVENTS = {
    adventurer: {
      title: '垂死的冒險者',
      text: '一名渾身是血的冒險者靠在牆邊，向你伸出顫抖的手：「藥……給我一瓶藥……我不會忘記你的……」',
      choices: (st) => [
        { t: '給他一瓶血瓶（血瓶 -1）→ 獲得一件稀有物品', ok: st.flask.charges > 0, run: (st, o) => { st.flask.charges--; G.dropItem(st, o.x, o.y, G.genItem(st, { rarity: 2, kind: G.pick(st, ['weapon', 'armor', 'amulet', 'ring', 'tablet']) })); return '他把一件閃著微光的物品塞進你手中，然後安詳地閉上了眼。'; } },
        { t: '搜刮他的行囊（+25 金幣，但附近的敵人會被驚醒）', run: (st, o) => { st.gold += 25; for (const e of st.ents) if (e.kind === 'enemy' && G.cheb(e.x, e.y, o.x, o.y) <= 12) G.wake(st, e); return '他的哀號在走廊間迴盪。黑暗中，有什麼東西醒了過來。'; } },
        { t: '離開', run: () => null },
      ],
    },
    statue: {
      title: '無面雕像',
      text: '一座沒有臉的雕像，雙手捧著一只空碗。碗底刻著一行字：「以金換智」。',
      choices: (st) => [
        { t: '放入 40 金幣 → 獲得兩顆隨機支援符文', ok: st.gold >= 40, run: (st, o) => { st.gold -= 40; G.dropItem(st, o.x, o.y, G.genItem(st, { kind: 'support' })); G.dropItem(st, o.x, o.y, G.genItem(st, { kind: 'support' })); return '碗中的金幣化為光芒，凝結成兩顆符文。'; } },
        { t: '放入 70 金幣 → 獲得一塊稀有技能石板', ok: st.gold >= 70, run: (st, o) => { st.gold -= 70; G.dropItem(st, o.x, o.y, G.genItem(st, { kind: 'tablet', rarity: 2 })); return '雕像的手中浮現一塊刻滿紋路的石板。'; } },
        { t: '離開', run: () => null },
      ],
    },
    fountain: {
      title: '血之泉',
      text: '深紅的泉水在石盆中翻湧，散發出鐵鏽般的氣味。你聽見泉底有低語在呼喚你的名字。',
      choices: (st) => {
        const P = G.P(st), w = st.inv.gear.weapon;
        return [
          { t: '飲下泉水（失去 6 生命）→ 獲得一塊稀有以上的技能石板', ok: P.hp > 6, run: (st, o) => { P.hp -= 6; G.dropItem(st, o.x, o.y, G.genItem(st, { kind: 'tablet', rarity: G.chance(st, 0.2) ? 3 : 2 })); return '泉水灼燒你的喉嚨，一塊石板從泉底浮起。'; } },
          { t: '把武器浸入泉中（失去 4 生命）→ 武器獲得一條新詞綴', ok: !!w && w.affixes.length < 4 && P.hp > 4, run: (st) => { P.hp -= 4; const a = G.rollAffixes(st, 'weapon', 1, w.affixes.map((x) => x.k)); if (a.length) w.affixes.push(a[0]); G.recalc(st); return a.length ? `你的武器獲得了：${G.AFFIXES[a[0].k].t(a[0].v)}` : '什麼都沒有發生。'; } },
          { t: '離開', run: () => null },
        ];
      },
    },
    cursedChest: {
      title: '詛咒寶箱',
      text: '一口纏滿鎖鏈的黑色寶箱。鎖鏈上的符文發出低語：「打開我……然後讓他們都知道你在這裡。」',
      choices: () => [
        { t: '打開它 → 獲得一件傳奇物品，但本層所有敵人甦醒', run: (st, o) => { const legs = st.pool.legends; G.dropItem(st, o.x, o.y, legs.length ? G.mkLegend(st, G.pick(st, legs)) : G.genItem(st, { rarity: 2 })); for (const e of st.ents) if (e.kind === 'enemy') e.awake = true; return '鎖鏈碎裂的聲音傳遍了整層地城。你感覺到無數雙眼睛轉向了你。'; } },
        { t: '離開', run: () => null },
      ],
    },
    altar: {
      title: '寂靜祭壇',
      text: '空氣在這裡凝滯，時間彷彿停了下來。祭壇上刻著沙漏的圖案。',
      choices: (st) => [
        { t: '冥想 → 回復 8 生命', run: (st) => { G.heal(st, G.P(st), 8); return '你閉上眼，傷口在寂靜中緩緩癒合。'; } },
        { t: '凝視沙漏 → 本層回溯次數 +2', ok: st.mutators.indexOf('cursed') < 0, run: (st) => { st.undo += 2; return '時間的流向在你眼中變得清晰可見。'; } },
        { t: '獻上記憶 → 血瓶全滿', run: (st) => { st.flask.charges = st.flask.max; return '一段遙遠的回憶消散了，你的血瓶卻重新盈滿。'; } },
      ],
    },
    gambler: {
      title: '骰子惡魔',
      text: '一隻小惡魔坐在石桌上擲著骨骰，咧嘴一笑：「來賭一把吧，凡人。運氣也是一種實力。」',
      choices: (st) => [
        { t: '賭上 30 金幣（一半機率贏得 75 金幣）', ok: st.gold >= 30, run: (st) => { st.gold -= 30; if (G.chance(st, 0.5)) { st.gold += 75; return '骰子停在了六點。惡魔不甘心地把金幣推給你。'; } return '惡魔大笑著把你的金幣掃進口袋。'; } },
        { t: '賭上 5 點最大生命（一半機率獲得傳奇物品）', ok: st.baseHp > 10, run: (st, o) => { st.baseHp -= 5; G.recalc(st); if (G.chance(st, 0.5)) { const legs = st.pool.legends; G.dropItem(st, o.x, o.y, legs.length ? G.mkLegend(st, G.pick(st, legs)) : G.genItem(st, { rarity: 2 })); return '惡魔不情願地交出一件散發橙光的寶物。'; } return '你的生命被抽走了一部分。惡魔舔了舔嘴唇。'; } },
        { t: '離開', run: () => null },
      ],
    },
    library: {
      title: '被遺忘的書庫',
      text: '腐朽的書架上還有幾卷沒有完全毀壞的符文典籍。',
      choices: (st) => [
        { t: '研讀典籍 → 獲得一顆你尚未擁有的支援符文', run: (st, o) => { const have = new Set(); for (const t of st.inv.skills) if (t) t.sockets.forEach((s) => s && have.add(s)); for (const b of st.inv.bag) if (b && b.kind === 'support') have.add(b.sup); const pool = st.pool.supports.filter((s) => !have.has(s)); G.dropItem(st, o.x, o.y, G.mkSupport(st, G.pick(st, pool.length ? pool : st.pool.supports))); return '你從殘頁中領悟了一種新的符文。'; } },
        { t: '帶走典籍變賣 → +20 金幣', run: (st) => { st.gold += 20; return '這些古書應該能賣個好價錢。'; } },
      ],
    },
    obelisk: {
      title: '變幻方尖碑',
      text: '一座刻滿流動符文的方尖碑。把手放上去，你感覺手中的石板正在改變形狀。',
      choices: (st) => {
        const out = [];
        st.inv.skills.forEach((t, i) => {
          if (!t) return;
          out.push({ t: `重鑄【${G.CORES[t.core].name}】（技能槽 ${i + 1}）→ 變成隨機的另一種核心，保留插槽與符文`, run: (st) => {
            const pool = st.pool.cores.filter((c) => c !== t.core);
            const old = G.CORES[t.core].name;
            t.core = G.pick(st, pool); t.name = G.CORES[t.core].name + '石板'; t.cdLeft = 0;
            G.discover('cores', t.core);
            return `【${old}】在光芒中重組成了【${G.CORES[t.core].name}】。`;
          } });
        });
        const gems = st.inv.bag.filter((b) => b && b.kind === 'support').length;
        out.push({ t: '熔解背包中的兩顆支援符文 → 獲得一顆你沒有的支援符文', ok: gems >= 2, run: (st, o) => {
          let n = 0;
          for (let i = 0; i < st.inv.bag.length && n < 2; i++) if (st.inv.bag[i] && st.inv.bag[i].kind === 'support') { st.inv.bag[i] = null; n++; }
          const have = new Set(); for (const t of st.inv.skills) if (t) t.sockets.forEach((x) => x && have.add(x));
          for (const b of st.inv.bag) if (b && b.kind === 'support') have.add(b.sup);
          const pool = st.pool.supports.filter((x) => !have.has(x));
          G.dropItem(st, o.x, o.y, G.mkSupport(st, G.pick(st, pool.length ? pool : st.pool.supports)));
          return '兩顆符文在碑面上融為一體。';
        } });
        out.push({ t: '離開', run: () => null });
        return out;
      },
    },
    idol: {
      title: '詛咒神像',
      text: '一尊多臂的神像，每隻手都握著一件發光的物品。它的眼睛跟著你移動。',
      choices: () => [
        { t: '取走一件寶物 → 獲得傳奇物品，但本層所有敵人獲得一條精英詞綴並甦醒', run: (st, o) => {
          const legs = st.pool.legends;
          G.dropItem(st, o.x, o.y, legs.length ? G.mkLegend(st, G.pick(st, legs)) : G.genItem(st, { rarity: 2 }));
          const pool = Object.keys(G.ELITES).filter((a) => a !== 'splitter');
          for (const e of st.ents) if (e.kind === 'enemy' && !e.dead && !G.edef(e).boss) { const a = G.pick(st, pool); if (e.elite.indexOf(a) < 0) e.elite.push(a); e.awake = true; if (a === 'shielded') e.block += 4; }
          return '神像的眼睛熄滅了。黑暗中傳來此起彼落的低吼。';
        } },
        { t: '離開', run: () => null },
      ],
    },
    alchemyTable: {
      title: '鍊金台',
      text: '桌上擺滿冒泡的燒瓶。有些標籤還看得懂。',
      choices: (st) => [
        { t: '調配萬用藥（25 金幣）→ 血瓶全滿', ok: st.gold >= 25, run: (st) => { st.gold -= 25; st.flask.charges = st.flask.max; return '你把藥水分裝進血瓶。'; } },
        { t: '喝下不明藥劑 → 一半機率最大生命 +3，一半機率中毒 6 層', run: (st) => { if (G.chance(st, 0.5)) { st.baseHp += 3; G.recalc(st); G.P(st).hp += 3; return '一股暖流湧遍全身。你感覺更強壯了。'; } G.applyPoison(st, G.P(st), 6, 'env', true); return '你的胃在翻攪……是毒！'; } },
        { t: '離開', run: () => null },
      ],
    },
    forge: {
      title: '符文熔爐',
      text: '古老的熔爐仍燃著幽藍的火焰。把技能石板放進去，它會長出新的插槽。',
      choices: (st) => {
        const out = [];
        st.inv.skills.forEach((t, i) => {
          if (t && t.sockets.length < 5) out.push({ t: `熔鑄【${G.coreName(t)}】（技能槽 ${i + 1}）→ 插槽 +1`, run: (st) => { t.sockets.push(null); t.slv = t.slv || []; t.sxp = t.sxp || []; t.slv.push(1); t.sxp.push(0); return `【${G.coreName(t)}】石板現在有 ${t.sockets.length} 個插槽。`; } });
        });
        out.push({ t: '把熔爐的餘燼收進行囊（灰燼 ×12、鑿孔錐 ×1）', run: (st) => { st.mats.ash = (st.mats.ash || 0) + 12; st.mats.drill = (st.mats.drill || 0) + 1; return '你小心地收起了還在發光的餘燼。'; } });
        if (!out.length) out.push({ t: '你的技能石板都已經有 5 個插槽了。熔煉一塊新的石板（獲得隨機魔法石板）', run: (st, o) => { G.dropItem(st, o.x, o.y, G.genItem(st, { kind: 'tablet', rarity: 1 })); return '熔爐吐出一塊新的石板。'; } });
        return out;
      },
    },
  };
  G.runEvent = function (st, o, idx) {
    const ev = G.EVENTS[o.event];
    const ch = ev.choices(st)[idx];
    if (!ch || ch.ok === false) return null;
    const msg = ch.run(st, o);
    if (msg !== null) { o.dead = true; G.cleanup(st); }
    if (msg) G.log(st, msg, 'event');
    return msg;
  };

  // ---------------------------------------------------------------- run
  G.newRun = function (origin, seed, opts) {
    opts = opts || {};
    const o = G.ORIGINS[origin];
    const pool = opts.pool || G.BASE_POOL;
    const st = {
      ver: 3, seed, rng: G.hash(seed, 99), origin, depth: 1, turn: 1, map: null, ents: [], nextId: 1, nextUid: 1,
      ground: [], pending: [], traps: [], corpses: [], gold: 0, biome: 'crypt', lastMoveDir: -1, tier: opts.tier || 0, mode: opts.mode || 'endless', mats: {}, inscr: [], ascR: {}, ascPts: 1,
      inv: { skills: [null, null, null, null], gear: { weapon: null, helm: null, armor: null, gloves: null, boots: null, amulet: null, ring1: null, ring2: null }, bag: new Array(16).fill(null) },
      flask: { charges: 2 + (opts.perks && opts.perks.flask ? 1 : 0), max: 3, prog: 0 },
      boons: [], mutators: [], reward: null, lootBonus: 0, baseHp: o.hp, mods: {},
      baseUndo: ((opts.tier || 0) >= 2 ? 0 : 1) + (opts.perks && opts.perks.undo ? 1 : 0), undo: 1,
      log: [], stats: { kills: 0, combos: {}, turns: 0, bosses: 0, maxDepth: 1, elites: 0 },
      floorFlags: {}, castCount: 0, momentum: 0,
      pool: { cores: pool.cores.slice(), supports: pool.supports.slice(), legends: pool.legends.slice() },
      over: false, victory: false, daily: opts.daily || null,
    };
    const P = G.newEnt(st, 'player', 'player', 0, 0);
    st.ents.push(P);
    st.inv.gear.weapon = G.mkGear(st, 'weapon', 0, o.weapon, 1);
    st.inv.gear.armor = G.mkGear(st, 'armor', 0, 'robe', 1);
    o.skills.forEach(([core, socks], i) => {
      const t = G.mkTablet(st, core, 0);
      t.sockets = socks.slice(); t.slv = t.sockets.map(() => 1); t.sxp = t.sockets.map(() => 0);
      if (opts.perks && opts.perks.socket) { t.sockets.push(null); t.slv.push(1); t.sxp.push(0); }
      st.inv.skills[i] = t;
    });
    if (opts.perks && opts.perks.mats) { st.mats.ash = 10; st.mats.whet = 2; st.mats.aug = 2; st.mats.dust = 2; }
    G.recalc(st);
    P.hp = P.mhp;
    st.undo = G.floorUndo(st);
    st.biome = G.chance(st, 0.5) ? 'crypt' : 'mire';
    if (st.mode === 'story' && G.storyInit) {
      G.storyInit(st, st);
      G.campStart(st);
      G.log(st, `${o.name}被丟進了深淵。`, 'depth');
      return st;
    }
    G.discover('biomes', st.biome);
    G.genFloor(st);
    G.log(st, `${o.name}踏入了深淵。`, 'depth');
    G.log(st, '紅色格子是敵人下回合要攻擊的位置。移開、把它推走、或讓它打到別人。', 'hint');
    G.log(st, `第 1 層：${G.BIOMES[st.biome].name}。`, 'depth');
    return st;
  };
})();
