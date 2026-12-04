'use strict';
// Origins: a signature passive + an ascendancy tree. Every origin can use every skill; the tree gives it a direction.
// Long-term design:
//  - points come from bosses (start with 1, +2 per boss), so growth is paced by milestones, not by walking;
//  - normal nodes have 3 ranks; rank r costs r points (1+2+3), so each extra rank is a real decision;
//  - only ONE keystone (◆) may be active: that is your "path";
//  - cancelling a rank needs as many unspent points as that rank cost, and that investment is lost.
//  A full tree is ~39 points ≈ depth 95, so there is always something to grow into, with diminishing power per point.
(function () {
  const d8 = (st) => Math.floor((st.depth || 1) / 8);
  const d6 = (st) => Math.floor((st.depth || 1) / 6);
  // N(id, name, d(r) description at rank r, opts)   opts.key = keystone (single rank)
  const N = (id, name, d, o) => Object.assign({ id, name, d, max: o && o.key ? 1 : 3 }, o || {});
  G.ASCEND = {
    wanderer: {
      passive: { name: '鬥志', desc: '你造成撞擊或近戰命中時獲得 1 格擋（每回合最多 4）。' },
      branches: [
        { name: '劍聖', nodes: [
          N('w_blade', '劍術', (r) => `近戰傷害 +${r}（每 6 層再 +1），最大生命 +${5 * r}%。`, { mods: (st, r) => [['meleeDmg', r + d6(st)], ['maxHpPct', 5 * r]] }),
          N('w_cleave', '旋斬', (r) => `近戰攻擊同時命中目標兩側的敵人${r >= 2 ? '（全額傷害）' : '（傷害 -1）'}${r >= 3 ? '，並把它們擊退 1 格' : ''}。`),
          N('w_dance', '劍舞', () => '近戰擊殺時，所有技能冷卻 -1，並立刻再行動一次（每回合一次）。', { key: 1 }),
        ] },
        { name: '破陣', nodes: [
          N('w_impact', '重擊', (r) => `撞擊傷害 +${r + 1}，技能推擊距離 +1。`, { mods: (st, r) => [['collision', r + 1], ['push', 1]] }),
          N('w_newton', '牛頓擺', (r) => `你推動的單位撞上另一個單位時，剩餘的推擊距離會傳給被撞者${r >= 2 ? `；撞擊傷害再 +${r - 1}` : ''}。`, { legs: ['galeRing'], mods: (st, r) => [['collision', r - 1]] }),
          N('w_siege', '破城', () => '你造成的撞擊傷害 x1.5，並使被撞的敵人震暈。', { key: 1, mods: () => [['collisionStun', 1]] }),
        ] },
        { name: '不屈', nodes: [
          N('w_grit', '堅毅', (r) => `最大生命 +${6 * r}%，原地等待時獲得 ${2 * r} 格擋。`, { mods: (st, r) => [['maxHpPct', 6 * r], ['waitBlock', 2 * r]] }),
          N('w_stand', '背水', (r) => `每層一次受到致命傷害時保留 1 生命；血瓶回復 +${3 * r}${r >= 2 ? `，進入新樓層回復 ${4 * (r - 1)} 生命` : ''}。`, { mods: (st, r) => [['lastStand', 1], ['flaskHeal', 3 * r], ['descendHeal', 4 * (r - 1)]] }),
          N('w_last', '絕境', () => '生命低於一半時，你造成的傷害 +3（每 6 層再 +1）；擊殺回復 3 生命。', { key: 1, mods: (st) => [['lowHpDmg', 3 + d6(st)], ['killHeal', 3]] }),
        ] },
      ],
    },
    runeling: {
      passive: { name: '符文親和', desc: '所有支援符文等級 +3，符文獲得的經驗 +30%。' },
      branches: [
        { name: '元素', nodes: [
          N('r_attune', '元素調和', (r) => `帶有烈焰、寒霜、雷霆的技能傷害各 +${r}（每 8 層再 +1）。`, { mods: (st, r) => [['fireDmg', r + d8(st)], ['frostDmg', r + d8(st)], ['stormDmg', r + d8(st)]] }),
          N('r_linger', '元素延續', (r) => ['燃燒持續 +1', '冰凍持續 +1', '雷霆連鎖 +1'].slice(0, r).join('，') + '。', { mods: (st, r) => [['burnDur', 1], ['freezeDur', r >= 2 ? 1 : 0], ['chain', r >= 3 ? 1 : 0]] }),
          N('r_overload', '元素過載', () => '每次行動中第一次觸發連鎖反應時，所有技能冷卻 -1。', { key: 1 }),
        ] },
        { name: '奧術', nodes: [
          N('r_arcane', '奧術', (r) => `技能傷害 +${r}${r >= 2 ? '，技能射程 +1' : ''}。`, { mods: (st, r) => [['skillDmg', r], ['range', r >= 2 ? 1 : 0]] }),
          N('r_master', '精通', (r) => `所有核心符文等級 +${r}，最大生命 +${4 * r}%。`, { mods: (st, r) => [['coreLvl', r], ['maxHpPct', 4 * r]] }),
          N('r_circuit', '奧術迴路', () => '每第 4 次施放的技能不會進入冷卻。', { key: 1 }),
        ] },
        { name: '符陣', nodes: [
          N('r_ward', '符陣', (r) => `符文陷阱上限 +1、傷害 +${2 * r}；施放技能時獲得 ${r} 格擋。`, { mods: (st, r) => [['trapMax', 1], ['trapDmg', 2 * r], ['castBlock', r]] }),
          N('r_burst', '爆裂刻印', (r) => `所有「有終點」的技能自帶爆裂（爆裂傷害 +${r}）。`),
          N('r_eternal', '永恆符文', () => '符文陷阱可以觸發兩次，每次觸發都在周圍爆裂。', { key: 1 }),
        ] },
      ],
    },
    hunter: {
      passive: { name: '追獵', desc: '本回合被你推動、拉動或投擲過的敵人，受到的所有傷害 +30%。' },
      branches: [
        { name: '獵殺', nodes: [
          N('h_instinct', '獵人本能', (r) => `對精英與首領、對滿血敵人傷害各 +${r + 1}（每 8 層再 +1）。`, { mods: (st, r) => [['eliteDmg', r + 1 + d8(st)], ['dmgVsFull', r + 1 + d8(st)]] }),
          N('h_lethal', '致命', (r) => `你的每一次命中都會斬殺生命低於 ${10 + 5 * r}% 的敵人（首領除外）。`),
          N('h_apex', '頂級獵手', () => '擊殺精英、稀有怪或首領時，所有技能冷卻歸零並回復 20% 生命。', { key: 1 }),
        ] },
        { name: '鎖鏈', nodes: [
          N('h_chain', '長鏈', (r) => `技能射程 +1，撞擊傷害 +${r}${r >= 2 ? '，你被推動的距離 -1' : ''}。`, { mods: (st, r) => [['range', 1], ['collision', r], ['stability', r >= 2 ? 1 : 0]] }),
          N('h_bind', '縛鎖', (r) => `被你強制移動的敵人定身 ${r >= 3 ? 2 : 1} 回合${r >= 2 ? '並被標記' : ''}。`),
          N('h_drag', '拖行', () => '你每強制移動敵人一格，它就受到 1 傷害（隨深度成長）。', { key: 1 }),
        ] },
        { name: '陷阱', nodes: [
          N('h_snare', '布陷', (r) => `符文陷阱上限 +1、傷害 +${2 * r}；視野 +1。`, { mods: (st, r) => [['trapMax', 1], ['trapDmg', 2 * r], ['vision', 1]] }),
          N('h_jaw', '獸夾', (r) => `符文陷阱觸發時，目標定身 ${1 + r} 回合並被標記。`),
          N('h_lure', '誘捕', () => '符文陷阱觸發時，把周圍 2 格的敵人拉向觸發點。', { key: 1 }),
        ] },
      ],
    },
    warden: {
      passive: { name: '堡壘', desc: '你的回合開始時，格擋只減半而不會歸零。' },
      branches: [
        { name: '鐵壁', nodes: [
          N('d_plate', '重甲', (r) => `最大生命 +${6 * r}%，原地等待時獲得 ${2 * r} 格擋。`, { mods: (st, r) => [['maxHpPct', 6 * r], ['waitBlock', 2 * r]] }),
          N('d_mirror', '明鏡', (r) => `敵人的攻擊被你的格擋完全擋下時，把同等傷害反彈給攻擊者${r >= 2 ? `；受到的傷害 -${r - 1}` : ''}。`, { legs: ['mirrorShield'], mods: (st, r) => [['dmgReduce', r - 1]] }),
          N('d_mountain', '不動如山', () => '你無法被推動或定身；原地等待時回復 6% 生命。', { key: 1, legs: ['unmoving'] }),
        ] },
        { name: '築城', nodes: [
          N('d_mason', '築城', (r) => `你造出的石牆與裂隙持續 +${r >= 2 ? 2 : 1}；岩脈技能傷害 +${r + 1}。`, { mods: (st, r) => [['wallDur', r >= 2 ? 2 : 1], ['earthDmg', r + 1]] }),
          N('d_skin', '石膚', (r) => `每有一面與你相鄰的牆，你受到的傷害 -1（最多 -${r + 1}）。`),
          N('d_rampart', '反擊之牆', () => '你把敵人推撞到牆壁或石牆時，撞擊傷害加倍。', { key: 1 }),
        ] },
        { name: '審判', nodes: [
          N('d_thorn', '荊棘', (r) => `受到近戰攻擊時反彈 ${2 * r} 傷害（每 8 層再 +1）；擊殺獲得 ${r} 格擋。`, { mods: (st, r) => [['thornsP', 2 * r + d8(st)], ['killBlock', r]] }),
          N('d_revenge', '反擊', (r) => `每次受到攻擊後，你下一次施放的技能傷害 +2（最多 +${2 + 2 * r}）。`),
          N('d_judge', '審判', () => '回合開始時，若你上一輪用格擋擋下了 6 點以上傷害，對周圍 1 格的敵人造成等量傷害。', { key: 1 }),
        ] },
      ],
    },
    shade: {
      passive: { name: '影襲', desc: '對沒有宣告攻擊（沒有紅格）的敵人，你造成的傷害 +40%。' },
      branches: [
        { name: '暗殺', nodes: [
          N('s_assassin', '暗殺', (r) => `對沉睡的敵人傷害 x2；對滿血敵人傷害 +${r + 1}（每 8 層再 +1）。`, { mods: (st, r) => [['sleeperDmg', 1], ['dmgVsFull', r + 1 + d8(st)]] }),
          N('s_rhythm', '致命節奏', (r) => `擊殺敵人後，你的下一次命中傷害 x${[2, 2.5, 3][r - 1]}。`),
          N('s_phantom', '無影', () => '每 3 回合，你受到的第一次攻擊完全無效。', { key: 1 }),
        ] },
        { name: '毒刃', nodes: [
          N('s_venom', '淬毒', (r) => `劇毒 +${r} 層，流血傷害 +1${r >= 2 ? '，近戰攻擊施加劇毒' : ''}。`, { mods: (st, r) => [['poisonPlus', r], ['bleedPlus', 1], ['meleePoison', r >= 2 ? 1 : 0]] }),
          N('s_corrode', '腐蝕', (r) => `你施加的劇毒每回合多造成 ${r} 傷害（隨深度成長）。`),
          N('s_toxin', '致命毒素', () => '中毒敵人的生命低於「劇毒層數 x2（隨深度成長）」時直接死亡（首領除外）。', { key: 1 }),
        ] },
        { name: '疾影', nodes: [
          N('s_swift', '迅影', (r) => `每移動一步獲得 1 格擋，動能上限 +${r + 1}，最大生命 +${4 * r}%。`, { mods: (st, r) => [['moveBlock', 1], ['momentum', r + 1], ['maxHpPct', 4 * r]] }),
          N('s_step', '影步', (r) => `每 ${4 - r} 回合，你的下一次移動不消耗回合。`, { legs: ['windwalker'], max: 2 }),
          N('s_after', '殘影', () => '使用位移技能（疾走、閃現、躍擊、換位）後獲得 5 格擋，下一次命中傷害 x2。', { key: 1 }),
        ] },
      ],
    },
    alchemist: {
      passive: { name: '煉金術', desc: '血瓶上限 +1。喝血瓶時，周圍 1 格的敵人中毒 3 層並被點燃（引發毒爆）。' },
      branches: [
        { name: '毒爆', nodes: [
          N('a_toxin', '毒素', (r) => `劇毒 +${r >= 2 ? 2 : 1} 層；帶有劇毒的技能傷害 +${r}（每 8 層再 +1）。`, { mods: (st, r) => [['poisonPlus', r >= 2 ? 2 : 1], ['poisonDmg', r + d8(st)]] }),
          N('a_spread', '擴散毒爆', (r) => `毒爆的波及範圍 +1 格，且波及的敵人受到全額傷害${r >= 2 ? '；毒爆後留下毒氣' : ''}${r >= 3 ? '；毒爆傷害 x1.5' : ''}。`),
          N('a_plague', '瘟疫之王', () => '你施加的劇毒層數 x2；毒爆只消耗一半劇毒，且每次毒爆回復 3 生命。', { key: 1, legs: ['plagueCrown'] }),
        ] },
        { name: '藥劑', nodes: [
          N('a_brew', '藥師', (r) => `血瓶回復 +${3 + 3 * r}，充能所需擊殺 -1，最大生命 +${4 * r}%。`, { mods: (st, r) => [['flaskHeal', 3 + 3 * r], ['flaskKills', 1], ['maxHpPct', 4 * r]] }),
          N('a_tonic', '醒腦劑', (r) => `喝血瓶時，所有技能冷卻 -${r} 並獲得 ${4 * r} 格擋。`, { mods: (st, r) => [['cdOnFlask', r]] }),
          N('a_elixir', '強效藥劑', () => '喝血瓶後的 3 回合內，你受到的傷害減半。', { key: 1 }),
        ] },
        { name: '爆破', nodes: [
          N('a_powder', '火藥', (r) => `你引發的爆炸傷害 +${r + 1}，燃燒傷害 +1。`, { mods: (st, r) => [['explodeDmg', r + 1], ['burnDmg', 1]] }),
          N('a_corpse', '屍爆', (r) => `你擊殺的敵人屍體爆炸，造成 ${r + 1} 傷害（隨深度成長）。`, { mods: (st, r) => [['killBurst', r + 1]] }),
          N('a_expert', '爆破專家', () => '你免疫燃燒與自己引發的爆炸；你引發的爆炸範圍 +1。', { key: 1 }),
        ] },
      ],
    },
    trickster: {
      passive: { name: '借刀', desc: '敵人的攻擊傷到其他敵人時，傷害 x1.5。' },
      branches: [
        { name: '蠱惑', nodes: [
          N('t_silver', '話術', (r) => ['技能射程 +1', '所有技能冷卻 -1', '施放技能時獲得 3 格擋'].slice(0, r).join('，') + '。', { mods: (st, r) => [['range', 1], ['cdr', r >= 2 ? 1 : 0], ['castBlock', r >= 3 ? 3 : 0]] }),
          N('t_puppet', '傀儡師', (r) => `蠱惑持續 +${r} 回合；被蠱惑的敵人造成的傷害 x2。`, { legs: ['puppeteer'] }),
          N('t_king', '傀儡王', () => '被蠱惑的敵人死亡時，蠱惑轉移給最近的敵人（首領除外）。', { key: 1 }),
        ] },
        { name: '混亂', nodes: [
          N('t_chaos', '混亂', (r) => `對精英與首領傷害 +${r + 1}（每 8 層再 +1），最大生命 +${5 * r}%。`, { mods: (st, r) => [['eliteDmg', r + 1 + d8(st)], ['maxHpPct', 5 * r]] }),
          N('t_mirror', '混亂之鏡', (r) => `敵人的攻擊命中其他敵人時，傷害再 x2${r >= 2 ? '，並標記被打的敵人' : ''}${r >= 3 ? '、使其流血 3 回合' : ''}。`, { legs: ['mirror'] }),
          N('t_frenzy', '狂亂', () => '每 4 回合，離你最近的一名非首領敵人被蠱惑 1 回合。', { key: 1 }),
        ] },
        { name: '幻象', nodes: [
          N('t_host', '統御', (r) => `盟友與骷髏傷害 +${2 * r}、生命 +${6 * r}。`, { mods: (st, r) => [['allyDmg', 2 * r], ['allyHp', 6 * r]] }),
          N('t_decoy', '堅韌幻影', (r) => `誘餌持續 +${2 * r} 回合、生命 x2；骷髏上限 +${r}。`),
          N('t_double', '替身', () => '每層一次：受到致命傷害時，在原地留下誘餌並瞬移到 4 格外，保留 1 生命。', { key: 1 }),
        ] },
      ],
    },
  };
  G.PASSIVE_MODS = { runeling: [['supLvl', 3], ['runeXp', 3]], alchemist: [['flaskMax', 1]] };
  G.ASC_BOSS_PTS = 2;
  G.ASC_KEY_COST = 3;

  const NODES = {};
  for (const o in G.ASCEND) G.ASCEND[o].branches.forEach((b, bi) => b.nodes.forEach((n, i) => { NODES[n.id] = { n, o, bi, i }; }));
  G.ascNode = (id) => (NODES[id] ? NODES[id].n : null);
  G.ascRank = (st, id) => (st.ascR && st.ascR[id]) || 0;
  G.asc = (st, id) => G.ascRank(st, id) > 0;
  G.ascCost = (n, r) => (n.key ? G.ASC_KEY_COST : r); // cost of buying rank r
  G.ascDesc = (n, r) => n.d(Math.max(1, Math.min(n.max, r)));
  G.ascSpent = (st) => { let s = 0; for (const id in st.ascR || {}) { const n = G.ascNode(id); for (let r = 1; r <= st.ascR[id]; r++) s += G.ascCost(n, r); } return s; };
  G.ascTreeCost = (origin) => G.ASCEND[origin].branches.reduce((a, b) => a + b.nodes.reduce((c, n) => c + (n.key ? G.ASC_KEY_COST : n.max * (n.max + 1) / 2), 0), 0);
  G.ascKeystone = (st) => { for (const id in st.ascR || {}) if (st.ascR[id] && G.ascNode(id).key) return id; return null; };

  // can the next rank of this node be bought?
  G.ascCan = function (st, id) {
    const R = NODES[id];
    if (!R || R.o !== st.origin) return '不屬於你的起源';
    const n = R.n, r = G.ascRank(st, id);
    if (r >= n.max) return '已達最高階';
    if (R.i > 0) { const prev = G.ASCEND[st.origin].branches[R.bi].nodes[R.i - 1]; if (!G.asc(st, prev.id)) return `需要先取得「${prev.name}」`; }
    if (n.key) { const k = G.ascKeystone(st); if (k && k !== id) return `你已經走上「${G.ascNode(k).name}」之路（終極節點只能有一個）`; }
    const c = G.ascCost(n, r + 1);
    if ((st.ascPts || 0) < c) return `需要 ${c} 點`;
    return true;
  };
  G.ascTake = function (st, id) {
    if (G.ascCan(st, id) !== true) return false;
    const n = G.ascNode(id), r = G.ascRank(st, id) + 1;
    st.ascPts -= G.ascCost(n, r);
    st.ascR[id] = r;
    G.recalc(st);
    G.log(st, `昇華：${n.name}${n.key ? '' : ' ' + G.roman(r)}`, 'good');
    return true;
  };
  // cancelling the top rank: you must hold as many unspent points as that rank cost; the investment is lost
  G.ascCanCancel = function (st, id) {
    const R = NODES[id], r = G.ascRank(st, id);
    if (!R || r <= 0) return '尚未取得';
    const nodes = G.ASCEND[st.origin].branches[R.bi].nodes;
    if (r === 1 && R.i < nodes.length - 1 && G.asc(st, nodes[R.i + 1].id)) return `先取消「${nodes[R.i + 1].name}」`;
    const c = G.ascCost(R.n, r);
    if ((st.ascPts || 0) < c) return `取消需要手上有 ${c} 點未用的點數`;
    return true;
  };
  G.ascCancel = function (st, id) {
    if (G.ascCanCancel(st, id) !== true) return false;
    const n = G.ascNode(id);
    st.ascR[id]--;
    if (!st.ascR[id]) delete st.ascR[id];
    G.recalc(st);
    G.log(st, `放棄了昇華：${n.name}`, 'warn');
    return true;
  };
  G.ascGain = function (st, n, why) {
    st.ascPts = (st.ascPts || 0) + n;
    G.log(st, `獲得 ${n} 點昇華點數（${why}）。`, 'good');
    G.emit('ascpt', { n });
  };
  // modifiers from the origin passive and the ascendancy (called from recalc)
  G.ascMods = function (st, add) {
    for (const [k, v] of (G.PASSIVE_MODS[st.origin] || [])) add(k, v);
    for (const id in st.ascR || {}) {
      const n = G.ascNode(id), r = st.ascR[id];
      if (!n || !r) continue;
      if (n.mods) for (const [k, v] of n.mods(st, r)) if (v) add(k, v);
      if (n.legs) for (const l of n.legs) add('leg_' + l, 1);
    }
  };
})();
