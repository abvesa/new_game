'use strict';
(function () {
  // ---------------------------------------------------------------- generation
  G.rollRarity = function (st, bonus) {
    const b = Math.max(0, bonus || 0);
    return G.wpick(st, [[0, Math.max(8, 55 - 6 * b)], [1, 32 + b], [2, 11 + 3 * b], [3, 1.5 + 1.2 * b]]);
  };
  G.genItem = function (st, o) {
    o = o || {};
    const kind = o.kind || G.wpick(st, [['weapon', 12], ['armor', 10], ['amulet', 8], ['ring', 11], ['tablet', 20], ['support', 22]]);
    if (kind === 'support') return G.mkSupport(st, o.sup || G.pick(st, st.pool.supports));
    let rar = o.rarity != null ? o.rarity : G.rollRarity(st, o.bonus);
    if (kind === 'tablet') return G.mkTablet(st, o.core || G.pick(st, st.pool.cores), rar);
    if (rar === 3) {
      const legs = st.pool.legends.filter((l) => { const s = G.LEGENDS[l].slot; return s === kind; });
      if (legs.length) return G.mkLegend(st, G.pick(st, legs));
      rar = 2;
    }
    return G.mkGear(st, kind, rar, o.base);
  };
  function rollAffixes(st, kind, n, exclude) {
    const pool = Object.keys(G.AFFIXES).filter((k) => G.AFFIXES[k].slots.indexOf(kind) >= 0 && (!exclude || exclude.indexOf(k) < 0));
    const out = [];
    for (let i = 0; i < n && pool.length; i++) {
      const k = G.wpick(st, pool.map((p) => [p, G.AFFIXES[p].w || 5]));
      pool.splice(pool.indexOf(k), 1);
      const vals = G.AFFIXES[k].vals;
      out.push({ k, v: vals[Math.min(vals.length - 1, G.ri(st, 0, vals.length - 1))] });
    }
    return out;
  }
  G.rollAffixes = rollAffixes;
  G.mkGear = function (st, kind, rar, base) {
    let b = base;
    if (kind === 'weapon') b = b || G.pick(st, Object.keys(G.WEAPONS));
    else if (kind === 'armor') b = b || G.pick(st, Object.keys(G.ARMORS));
    else b = kind;
    let n = rar + ((kind === 'ring' || kind === 'amulet') ? 1 : 0);
    n = Math.min(3, n);
    const it = { uid: st.nextUid++, kind, base: b, rarity: rar, affixes: rollAffixes(st, kind, n) };
    it.name = gearName(st, it);
    return it;
  };
  G.mkLegend = function (st, id) {
    const L = G.LEGENDS[id];
    const kind = L.slot;
    const base = L.base || (kind === 'weapon' ? 'sword' : kind === 'armor' ? 'leather' : kind);
    return { uid: st.nextUid++, kind, base, rarity: 3, leg: id, affixes: rollAffixes(st, kind, 1), name: L.name };
  };
  G.mkTablet = function (st, core, rar) {
    const n = [1, G.ri(st, 1, 2), 2, 3][rar];
    return { uid: st.nextUid++, kind: 'tablet', core, rarity: rar, sockets: new Array(n).fill(null), cdLeft: 0, name: G.CORES[core].name + '石板' };
  };
  G.mkSupport = function (st, sup) {
    return { uid: st.nextUid++, kind: 'support', sup, rarity: -1, name: G.SUPPORTS[sup].name + '符文' };
  };
  function baseName(it) {
    if (it.kind === 'weapon') return (G.WEAPONS[it.base] || G.FIST).name;
    if (it.kind === 'armor') return G.ARMORS[it.base].name;
    if (it.kind === 'amulet') return '護符';
    if (it.kind === 'ring') return '戒指';
    return '';
  }
  G.baseName = baseName;
  function gearName(st, it) {
    const b = baseName(it);
    if (it.rarity === 0) return it.affixes.length ? G.AFFIXES[it.affixes[0].k].adj + b : b;
    if (it.rarity === 1) return (it.affixes[0] ? G.AFFIXES[it.affixes[0].k].adj : '') + '之' + b;
    return G.pick(st, G.RARE_A) + G.pick(st, G.RARE_B);
  }
  G.itemName = (it) => it.name;
  G.itemColor = (it) => it.kind === 'support' ? G.SUPPORTS[it.sup].color : G.RCOL[it.rarity];
  G.price = function (it) {
    if (it.kind === 'support') return 30;
    if (it.kind === 'tablet') return [20, 35, 65, 130][it.rarity];
    return [15, 30, 60, 140][it.rarity];
  };
  G.salvageValue = (it) => Math.max(2, Math.floor(G.price(it) / 4));

  G.genStock = function (st) {
    const b = st.lootBonus + 1;
    const stock = [
      G.genItem(st, { kind: 'tablet', bonus: b }),
      G.genItem(st, { kind: 'support' }),
      G.genItem(st, { kind: 'support' }),
      G.genItem(st, { kind: G.pick(st, ['weapon', 'armor']), bonus: b }),
      G.genItem(st, { kind: G.pick(st, ['amulet', 'ring']), bonus: b }),
    ];
    return stock.map((item) => ({ item, price: Math.round(G.price(item) * (1 + st.depth * 0.04)) }));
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
    tab.sockets[si] = gem.sup;
    st.inv.bag[bi] = old ? G.mkSupport(st, old) : null;
    G.discover('supports', gem.sup);
    return true;
  };
  G.unsocket = function (st, skillSlot, si) {
    const tab = st.inv.skills[skillSlot];
    const fi = G.bagFree(st);
    if (!tab || !tab.sockets[si] || fi < 0) return false;
    st.inv.bag[fi] = G.mkSupport(st, tab.sockets[si]);
    tab.sockets[si] = null;
    return true;
  };
  G.salvage = function (st, bi) {
    const it = st.inv.bag[bi];
    if (!it) return 0;
    let v = G.salvageValue(it);
    if (it.kind === 'tablet') for (const s of it.sockets) if (s) v += 7;
    st.inv.bag[bi] = null;
    st.gold += v;
    return v;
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
          if (t && t.sockets.length < 3) out.push({ t: `熔鑄【${G.CORES[t.core].name}】（技能槽 ${i + 1}）→ 插槽 +1`, run: (st) => { t.sockets.push(null); return `【${G.CORES[t.core].name}】石板現在有 ${t.sockets.length} 個插槽。`; } });
        });
        if (!out.length) out.push({ t: '你的技能石板都已經有 3 個插槽了。熔煉一塊新的石板（獲得隨機魔法石板）', run: (st, o) => { G.dropItem(st, o.x, o.y, G.genItem(st, { kind: 'tablet', rarity: 1 })); return '熔爐吐出一塊新的石板。'; } });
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
      ver: 2, seed, rng: G.hash(seed, 99), origin, depth: 1, turn: 1, map: null, ents: [], nextId: 1, nextUid: 1,
      ground: [], pending: [], traps: [], corpses: [], gold: 0, biome: 'crypt', lastMoveDir: -1,
      inv: { skills: [null, null, null, null], gear: { weapon: null, armor: null, amulet: null, ring1: null, ring2: null }, bag: new Array(12).fill(null) },
      flask: { charges: 2 + (opts.perks && opts.perks.flask ? 1 : 0), max: 3, prog: 0 },
      boons: [], mutators: [], reward: null, lootBonus: 0, baseHp: o.hp, mods: {},
      baseUndo: 1 + (opts.perks && opts.perks.undo ? 1 : 0), undo: 1,
      log: [], stats: { kills: 0, combos: {}, turns: 0, bosses: 0, maxDepth: 1, elites: 0 },
      floorFlags: {}, castCount: 0, momentum: 0,
      pool: { cores: pool.cores.slice(), supports: pool.supports.slice(), legends: pool.legends.slice() },
      over: false, victory: false, daily: opts.daily || null,
    };
    const P = G.newEnt(st, 'player', 'player', 0, 0);
    st.ents.push(P);
    st.inv.gear.weapon = G.mkGear(st, 'weapon', 0, o.weapon);
    st.inv.gear.armor = G.mkGear(st, 'armor', 0, 'robe');
    o.skills.forEach(([core, socks], i) => {
      const t = G.mkTablet(st, core, 0);
      t.sockets = socks.slice();
      if (opts.perks && opts.perks.socket) t.sockets.push(null);
      st.inv.skills[i] = t;
    });
    G.recalc(st);
    P.hp = P.mhp;
    st.undo = st.baseUndo + G.mod(st, 'undo');
    st.biome = G.chance(st, 0.5) ? 'crypt' : 'mire';
    G.discover('biomes', st.biome);
    G.genFloor(st);
    G.log(st, `${o.name}踏入了深淵。`, 'depth');
    G.log(st, '紅色格子是敵人下回合要攻擊的位置。移開、把它推走、或讓它打到別人。', 'hint');
    G.log(st, `第 1 層：${G.BIOMES[st.biome].name}。`, 'depth');
    return st;
  };
})();
