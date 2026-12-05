'use strict';
(function () {
  // ================================================================ terrain
  const T = G.T = { WALL: 0, FLOOR: 1, WATER: 2, GRASS: 3, OIL: 4, FIRE: 5, ICE: 6, CHASM: 7, STAIRS: 8, STONE: 9, WEB: 10,
    LAVA: 11, MUD: 12, METAL: 13, CRYSTAL: 14, BRAMBLE: 15, PORTAL: 16, VENT: 17, SPIKES: 18, CRACKED: 19 };
  G.TERR = [
    { name: '牆壁', block: 1, opaque: 1, desc: '堅固的石牆。把敵人推向牆壁會造成撞擊傷害。' },
    { name: '石板地', desc: '' },
    { name: '淺水', conduct: 1, desc: '雷霆命中水中的單位時，電流傳遍整片水域（也包括金屬地板）。冰霜使其結冰；火焰使其蒸騰成蒸汽；劇毒使其冒出毒氣。踏入會熄滅燃燒。' },
    { name: '枯草', burn: 1, desc: '遇火燃燒，火勢每回合向相鄰的枯草蔓延。' },
    { name: '油漬', desc: '遇火時整片油漬瞬間起火，且燃燒更久。' },
    { name: '火焰', hazard: 1, desc: '站在火焰中的單位會被點燃。' },
    { name: '冰面', desc: '被推動到冰面上的單位會繼續滑行。遇火融化成水。' },
    { name: '深淵', desc: '無法行走。被推入的單位墜落死亡（首領與飛行單位除外）。你若跌落，會受傷並掉到下一層。大地元素可以填平它。' },
    { name: '下行階梯', desc: '踏上後可以選擇通往更深處的道路。' },
    { name: '石牆', block: 1, opaque: 1, desc: '暫時性的石牆，數回合後崩塌。可以阻擋攻擊，也是撞擊的牆面。' },
    { name: '蛛網', burn: 1, hazard: 1, desc: '踏入的單位會被定身 1 回合。遇火燒毀。' },
    { name: '熔岩', hazard: 1, desc: '無法主動踏入。被推入的單位受到 4 傷害並燃燒（免疫火焰與飛行者除外）。冰霜或大地會使其冷卻成黑曜石地面。' },
    { name: '泥沼', desc: '被推動的單位一踏入泥沼就會停下（滑行與擊退在此終止）。遇火乾涸。' },
    { name: '金屬地板', conduct: 1, desc: '雷霆會沿著金屬與水傳導，電擊上面所有單位。' },
    { name: '水晶', block: 1, desc: '阻擋移動但不阻擋視線。投射物（雙方的）撞到水晶會反彈回去。爆炸可以擊碎它。' },
    { name: '荊棘', burn: 1, hazard: 1, desc: '踏入或被推入的單位受到 1 傷害並流血。可燃。' },
    { name: '傳送門', hazard: 1, desc: '踏入（或被推入）的單位會從成對的另一個傳送門出現，並保持原本的移動方向。' },
    { name: '風口', hazard: 1, desc: '每回合結束時，站在上面的單位會被往箭頭方向吹動 1 格。' },
    { name: '尖刺陷阱', hazard: 1, desc: '踏入或被推入的單位受到 2 傷害（飛行者除外）。' },
    { name: '裂牆', block: 1, opaque: 1, desc: '牆上有裂縫……爆炸、撞擊或技能命中可以打破它，後面或許藏著什麼。' },
  ];
  G.blocksT = (t) => !!G.TERR[t].block;
  G.opaqueT = (t) => !!G.TERR[t].opaque;
  G.CLOUDS = { 1: { name: '毒氣', desc: '站在毒氣中的單位每回合獲得 1 層劇毒。遇火爆燃：每一格都爆炸。' }, 2: { name: '蒸汽', desc: '阻擋視線（敵人也看不見你）。數回合後消散。' } };

  // ================================================================ biomes
  G.BIOMES = {
    crypt: { name: '墓穴', minDepth: 1, desc: '古老的地下墓穴。牆壁後面常有密室。',
      pal: { floor: [56, 49, 56], wallTop: [92, 84, 104], wallSide: [30, 26, 36], tint: 'rgba(255,150,60,0.035)', amb: 'dust', ambC: '#d8c8b0', bg: '#050407' },
      feats: { none: 20, water: 12, grass: 14, oil: 8, chasm: 12, pillars: 10, web: 5, spikes: 7, bramble: 5 },
      enemies: { ghoul: 4, archer: 3, bloater: 2, slime: 1, bat: 2, knight: 3, revenant: 2, necro: 1, charger: 1, brute: 1, cultist: 1, berserker: 1, stalker: 1, gargoyle: 1 },
      objs: { barrel: 3, boulder: 2, bell: 1, brazier: 1 } },
    mire: { name: '腐沼', minDepth: 1, desc: '泥濘與毒氣的沼澤。水、泥沼與毒氣到處都是。',
      pal: { floor: [46, 54, 40], wallTop: [70, 86, 62], wallSide: [24, 32, 22], tint: 'rgba(120,200,80,0.04)', amb: 'bubble', ambC: '#a8e070', bg: '#040604' },
      feats: { none: 10, water: 30, mud: 20, grass: 14, gas: 10, bramble: 6, chasm: 4 },
      enemies: { slime: 3, toad: 4, leech: 3, bloater: 2, spinner: 2, sporeling: 2, ghoul: 1, archer: 1, cultist: 1, necro: 1, host: 1, berserker: 1 },
      objs: { gasBarrel: 3, sporePod: 3, barrel: 1, boulder: 1 } },
    forge: { name: '熔爐', minDepth: 3, desc: '燃燒的鍛造廠。熔岩、金屬地板與風口。',
      pal: { floor: [60, 44, 40], wallTop: [100, 70, 58], wallSide: [36, 20, 18], tint: 'rgba(255,90,30,0.06)', amb: 'ember', ambC: '#ff8a3a', bg: '#0a0403' },
      feats: { none: 12, lava: 22, metal: 14, vent: 12, oil: 10, pillars: 8, spikes: 6 },
      enemies: { imp: 4, golem: 3, mortar: 2, charger: 2, brute: 2, berserker: 2, archer: 1, bloater: 1, ghoul: 1, magnet: 1 },
      objs: { barrel: 3, brazier: 3, boulder: 2 } },
    glacier: { name: '冰窟', minDepth: 3, desc: '凍結的洞窟。冰面、水晶與深淵讓推擊格外致命。',
      pal: { floor: [54, 62, 74], wallTop: [120, 140, 162], wallSide: [34, 42, 56], tint: 'rgba(140,200,255,0.05)', amb: 'snow', ambC: '#e8f4ff', bg: '#04060a' },
      feats: { none: 10, ice: 30, water: 12, crystal: 14, chasm: 14, pillars: 6, spikes: 4 },
      enemies: { wraith: 4, yeti: 2, archer: 2, knight: 2, bat: 2, slime: 1, ghoul: 1, charger: 1, gargoyle: 1, jailer: 1 },
      objs: { frostBarrel: 3, boulder: 3, barrel: 1 } },
    fungal: { name: '菌林', minDepth: 4, desc: '發光的真菌森林。孢子囊、荊棘與毒氣。',
      pal: { floor: [50, 42, 58], wallTop: [86, 70, 104], wallSide: [28, 22, 36], tint: 'rgba(200,120,255,0.05)', amb: 'spore', ambC: '#d0a0ff', bg: '#060408' },
      feats: { none: 10, grass: 20, bramble: 14, gas: 12, mud: 8, web: 8, water: 8 },
      enemies: { sporeling: 4, host: 2, toad: 2, spinner: 3, slime: 2, bat: 1, leech: 1, revenant: 1, cultist: 1, stalker: 1 },
      objs: { sporePod: 4, gasBarrel: 2, brazier: 1 } },
    storm: { name: '雷殿', minDepth: 5, desc: '黃銅與雷電的神殿。金屬地板導電，雷霆塔一觸即發。',
      pal: { floor: [58, 54, 44], wallTop: [120, 106, 70], wallSide: [40, 34, 22], tint: 'rgba(255,230,120,0.045)', amb: 'spark', ambC: '#f4e870', bg: '#060503' },
      feats: { none: 10, metal: 26, water: 14, vent: 10, crystal: 8, pillars: 8 },
      enemies: { totem: 3, caller: 3, magnet: 2, jailer: 2, archer: 2, knight: 2, charger: 1, golem: 1, wraith: 1 },
      objs: { tesla: 4, barrel: 2, boulder: 1 } },
    void: { name: '虛空', minDepth: 7, desc: '現實破碎之處。深淵、傳送門與會模仿你的鏡魔。',
      pal: { floor: [40, 34, 56], wallTop: [74, 60, 108], wallSide: [20, 14, 34], tint: 'rgba(160,100,255,0.06)', amb: 'mote', ambC: '#b080ff', bg: '#040208' },
      feats: { none: 10, chasm: 26, crystal: 10, pillars: 8, spikes: 6, vent: 4 },
      enemies: { doppel: 3, gargoyle: 2, voidwalker: 3, stalker: 2, cultist: 1, necro: 1, bat: 2, knight: 1, magnet: 1 },
      objs: { boulder: 3, tesla: 1, barrel: 1, bell: 1 }, portals: 1 },
  };
  G.BIOME_OF_BOSS = { regent: 'crypt', eye: 'void', mother: 'mire', colossus: 'forge', tempest: 'storm' };

  // ================================================================ enemies
  G.ENEMIES = {
    ghoul: { name: '屍鬼', glyph: 'g', color: '#a3c46c', hp: 3, dmg: 2, ai: 'melee', tier: 1, cost: 1, desc: '蹣跚的食屍鬼。靠近後對相鄰一格發動撲擊。' },
    archer: { name: '骷髏弓手', glyph: 'a', color: '#e6dcb8', hp: 2, dmg: 2, ai: 'ranged', range: 6, tier: 1, cost: 1, desc: '沿八個方向直線射箭（射程 6）。箭矢會被第一個單位擋下——包括它的同伴。' },
    bloater: { name: '腫脹屍', glyph: 'b', color: '#d9b24a', hp: 1, dmg: 3, ai: 'bomber', bomber: true, tier: 1, cost: 1, desc: '靠近你後宣告自爆，對周圍 3x3 造成 3 傷害。被擊殺時會立即爆炸——也會炸到它的同伴。' },
    slime: { name: '深淵軟泥', glyph: 'j', color: '#5fd39a', hp: 4, dmg: 2, ai: 'melee', split: 'slimelet', tier: 1, cost: 2, desc: '死亡時分裂成兩隻小軟泥。' },
    slimelet: { name: '小軟泥', glyph: 'j', color: '#9ff0c4', hp: 1, dmg: 1, ai: 'melee', tier: 0, cost: 1, small: true, desc: '軟泥分裂出的小塊。' },
    bat: { name: '吸血蝠', glyph: 'v', color: '#d06080', hp: 2, dmg: 1, ai: 'melee', flying: true, speed: 2, fx: 'drain', tier: 1, cost: 1, desc: '飛行，每回合移動 2 格，可以飛越深淵與熔岩。攻擊命中時回復 1 生命。' },
    toad: { name: '毒蟾', glyph: 't', color: '#9cc84a', hp: 3, dmg: 1, ai: 'lobber', range: 4, fx: 'poison', tier: 1, cost: 1, desc: '向你所在的格子吐出毒液：1 傷害、2 層劇毒，並留下毒氣雲。' },
    sporeling: { name: '孢子蟲', glyph: 'o', color: '#b8a8e8', hp: 2, dmg: 1, ai: 'melee', deathGas: 1, tier: 1, cost: 1, desc: '死亡時爆出 3x3 的毒氣雲——在它身邊點火會很壯觀。' },
    charger: { name: '衝鋒魔', glyph: 'C', color: '#e57a4a', hp: 4, dmg: 3, ai: 'charger', range: 7, tier: 2, cost: 2, desc: '與目標在十字方向對齊時宣告衝鋒。衝鋒會一直前進直到撞上東西，撞擊造成傷害並擊退。如果前方是深淵，它會直接衝下去。' },
    spinner: { name: '結網蛛', glyph: 's', color: '#ae92e6', hp: 3, dmg: 1, ai: 'ranged', range: 5, fx: 'web', webImmune: true, tier: 2, cost: 2, desc: '吐出蛛絲（射程 5）。命中的目標被定身 1 回合，腳下留下蛛網。' },
    knight: { name: '骷髏騎士', glyph: 'K', color: '#c8cce8', hp: 5, dmg: 2, ai: 'melee', shield: true, tier: 2, cost: 2, desc: '持盾：來自正面（面向方向與兩側斜角）的直接傷害無效。從側面或背後攻擊，或用撞擊、燃燒、劇毒、流血對付它。盾牌擋不住推擊。' },
    leech: { name: '血蛭', glyph: 'l', color: '#d85858', hp: 3, dmg: 1, ai: 'melee', fx: 'bleed', waterRegen: true, tier: 2, cost: 1, desc: '攻擊造成 3 回合流血（每移動一格受 1 傷害）。在水中每回合回復 1 生命。' },
    wraith: { name: '冰霜幽魂', glyph: 'f', color: '#a0e4ff', hp: 3, dmg: 1, ai: 'ranged', range: 4, fx: 'chill', flying: true, frostImmune: true, tier: 2, cost: 2, desc: '射出寒氣（射程 4）：命中的目標被凍住、下回合無法移動，路徑上的水會結冰。飛行，免疫冰凍。' },
    doppel: { name: '鏡魔', glyph: 'd', color: '#e8e8ff', hp: 3, dmg: 2, ai: 'doppel', tier: 2, cost: 2, desc: '模仿你：你每移動一步，它就朝「相反方向」走一步——即使前方是深淵、熔岩或尖刺。與你相鄰時宣告攻擊。' },
    brute: { name: '蠻屍', glyph: 'B', color: '#d06060', hp: 7, dmg: 3, ai: 'melee', pattern: 'arc', heavy: true, tier: 3, cost: 3, desc: '橫掃面前 3 格。沉重：被推動的距離 -1。' },
    cultist: { name: '邪教祭司', glyph: 'p', color: '#de80d8', hp: 3, dmg: 0, ai: 'support', cd: 3, tier: 3, cost: 2, desc: '不會攻擊。與你保持距離，每 3 回合為一名同伴附加 3 點護盾。' },
    imp: { name: '火焰小鬼', glyph: 'i', color: '#ff9a48', hp: 2, dmg: 2, ai: 'lobber', range: 5, fireImmune: true, fx: 'fire', tier: 3, cost: 2, desc: '向你「目前所在的格子」投擲火球（射程 5），落點固定，並留下火焰。免疫火焰。' },
    golem: { name: '熔岩傀儡', glyph: 'G', color: '#ff7a40', hp: 6, dmg: 3, ai: 'melee', fireImmune: true, heavy: true, brittle: true, trailFire: true, tier: 3, cost: 3, desc: '免疫火焰與熔岩，沉重。移動時在身後留下火焰。被冰凍時非常脆弱：碎冰傷害再 +3。' },
    berserker: { name: '狂戰士', glyph: 'z', color: '#ff6040', hp: 5, dmg: 2, ai: 'melee', rage: true, tier: 3, cost: 2, desc: '每損失 2 點生命，攻擊 +1。生命低於一半時每回合移動 2 格。最好一口氣解決它。' },
    revenant: { name: '亡魂祭司', glyph: 'r', color: '#a0f0d0', hp: 3, dmg: 0, ai: 'revenant', cd: 5, tier: 3, cost: 2, desc: '不會攻擊。保持距離，每 5 回合復活一具附近的屍體。優先擊殺它——或讓屍體掉進深淵。' },
    yeti: { name: '雪怪', glyph: 'Y', color: '#eef6ff', hp: 8, dmg: 3, ai: 'yeti', heavy: true, frostImmune: true, tier: 3, cost: 3, desc: '沉重而緩慢（每兩回合才移動一次）。與目標相鄰時宣告重擊周圍全部 8 格——包括它的同伴。免疫冰凍。' },
    mortar: { name: '迫擊炮魔', glyph: 'm', color: '#e0a868', hp: 4, dmg: 3, ai: 'mortar', range: 7, tier: 3, cost: 2, desc: '瞄準目標位置的 3x3 範圍，「兩回合後」才落下。距離 3 格以內無法瞄準。' },
    gargoyle: { name: '石像鬼', glyph: 'X', color: '#b0b0bc', hp: 4, dmg: 3, ai: 'gargoyle', tier: 3, cost: 2, desc: '攻擊後會化為石像：石像狀態無敵且無法推動。只有在它宣告攻擊的那一回合才是脆弱的。' },
    necro: { name: '死靈術士', glyph: 'N', color: '#88a8f0', hp: 4, dmg: 0, ai: 'summoner', cd: 4, summon: 'bonelet', tier: 4, cost: 3, desc: '不會攻擊。與你保持距離，每 4 回合召喚一隻骨僕。' },
    bonelet: { name: '骨僕', glyph: 'k', color: '#d6d6d6', hp: 1, dmg: 1, ai: 'melee', tier: 0, cost: 1, small: true, desc: '被召喚出的脆弱骷髏。' },
    totem: { name: '雷霆圖騰', glyph: 'T', color: '#f0e470', hp: 5, dmg: 2, ai: 'totem', range: 5, stationary: true, tier: 4, cost: 2, desc: '固定不動，無法被推動。每隔一回合朝四個方向放電（十字與斜向輪替），射程 5，會被第一個單位擋下。' },
    stalker: { name: '影行者', glyph: 'w', color: '#a07ad0', hp: 3, dmg: 2, ai: 'stalker', cd: 3, tier: 4, cost: 2, desc: '每 3 回合瞬移到目標身旁並宣告攻擊。' },
    caller: { name: '風暴喚師', glyph: 'c', color: '#f6e878', hp: 3, dmg: 3, ai: 'caller', range: 6, tier: 4, cost: 2, desc: '在目標位置標記落雷，「兩回合後」劈下：3 傷害，若落在水或金屬上，電流再傳導 1 傷害給相連的所有單位。' },
    magnet: { name: '磁石魔像', glyph: 'U', color: '#98a8c8', hp: 7, dmg: 2, ai: 'magnet', heavy: true, tier: 4, cost: 3, desc: '宣告磁吸：下回合把周圍 4 格內所有單位往自己拉近 1 格（由近到遠，會互相碰撞）。與目標相鄰時改為攻擊。' },
    jailer: { name: '鎖鏈獄卒', glyph: 'h', color: '#c8a888', hp: 5, dmg: 1, ai: 'ranged', range: 5, fx: 'hook', tier: 4, cost: 2, desc: '擲出鎖鏈（射程 5）：命中的單位被拉到它面前。' },
    host: { name: '菌巢', glyph: 'H', color: '#c888e8', hp: 6, dmg: 0, ai: 'summoner', summon: 'sporeling', cd: 3, stationary: true, tier: 4, cost: 3, desc: '固定不動。每 3 回合孵化一隻孢子蟲。' },
    voidwalker: { name: '虛空行者', glyph: 'V', color: '#b878ff', hp: 4, dmg: 1, ai: 'ranged', range: 6, fx: 'banish', tier: 4, cost: 2, desc: '射出虛空彈（射程 6）：命中的單位沿彈道方向被放逐 3 格——可能落入深淵、熔岩或尖刺。' },
  };
  // story-only enemies (tier 0: never spawned by normal floor generation)
  Object.assign(G.ENEMIES, {
    zealot: { name: '灰燼狂信者', glyph: 'z', color: '#e0c080', hp: 4, dmg: 2, ai: 'melee', fx: 'fire', tier: 0, cost: 2, story: 1, desc: '灰燼教團的狂信者。攻擊會點燃目標。' },
    hound: { name: '灰燼獵犬', glyph: 'h', color: '#b09070', hp: 3, dmg: 2, ai: 'melee', speed: 2, tier: 0, cost: 1, story: 1, desc: '教團養的獵犬，聞得到刻印的味道。每回合移動 2 格。' },
    chorister: { name: '低語信徒', glyph: 'c', color: '#b890ff', hp: 3, dmg: 2, ai: 'ranged', range: 5, fx: 'banish', tier: 0, cost: 2, story: 1, desc: '聖歌團的信徒。射出虛空彈，把命中的單位放逐 3 格。' },
    exileFoe: { name: '流亡戰士', glyph: 'e', color: '#d09060', hp: 5, dmg: 2, ai: 'melee', tier: 0, cost: 2, story: 1, desc: '燼火營地的戰士。他們曾經是祭品，現在只想保護彼此。' },
    lisFoe: { name: '莉絲', glyph: 'L', color: '#e8a060', hp: 9, dmg: 2, ai: 'ranged', range: 6, fx: 'bleed', tier: 0, cost: 3, story: 1, desc: '燼火斥候。她的箭會造成流血。' },
    seranFoe: { name: '審判官瑟蘭', glyph: 'S', color: '#f0e0b0', hp: 24, dmg: 3, ai: 'ranged', range: 6, fx: 'fire', heavy: true, tier: 0, cost: 5, story: 1, desc: '灰燼教團的審判官。提燈裡燒著歷代祭品的名字。' },
    kaenFoe: { name: '卡恩', glyph: 'K', color: '#d09060', hp: 20, dmg: 3, ai: 'melee', pattern: 'arc', heavy: true, tier: 0, cost: 5, story: 1, desc: '燼火營地的獨臂老兵。橫掃面前 3 格。' },
    hollowFoe: { name: '空殼騎士', glyph: 'H', color: '#a8b0c0', hp: 14, dmg: 3, ai: 'melee', shield: true, tier: 0, cost: 4, story: 1, desc: '某一年的刻印者留下的空殼。持盾。' },
  });
  G.BOSSES = {
    regent: { name: '骨冠領主', glyph: 'R', color: '#f4e4b4', hp: 28, dmg: 3, ai: 'regent', boss: true, desc: '首領。循環施展：十字貫穿斬（生命低於一半時變為八方向）→ 召喚骨僕 → 逼近並橫掃。' },
    eye: { name: '深淵之眼', glyph: 'Θ', color: '#ff5f70', hp: 34, dmg: 3, ai: 'eye', boss: true, flying: true, desc: '首領。漂浮的巨眼。循環施展：扇形貫穿光束 → 對你周圍 3x3 降下火雨並召喚小鬼 → 瞬移。' },
    mother: { name: '沼澤之母', glyph: 'M', color: '#6ad6a6', hp: 40, dmg: 3, ai: 'mother', boss: true, desc: '首領。腐沼的母體。循環施展：酸液十字（留下積水）→ 產下軟泥 → 翻滾輾壓周圍 8 格。' },
    colossus: { name: '熔岩巨像', glyph: 'Ω', color: '#ff8040', hp: 44, dmg: 4, ai: 'colossus', boss: true, fireImmune: true, desc: '首領。免疫火焰。循環施展：衝鋒或重踏 → 熔岩噴發（標記多處落點）→ 召喚火焰小鬼。冰霜能讓它的落點熔岩冷卻。' },
    patriarch: { name: '灰燼宗主', glyph: 'A', color: '#f0d890', hp: 46, dmg: 4, ai: 'patriarch', boss: true, fireImmune: true, desc: '首領。免疫火焰。循環施展：灰燼審判（3x3 火雨，後期十字延伸）→ 召喚狂信者並逼近 → 橫掃面前 3 格，或十字（後期八方向）灰焰。' },
    tempest: { name: '雷霆典獄長', glyph: 'Ψ', color: '#f8ec80', hp: 40, dmg: 3, ai: 'tempest', boss: true, desc: '首領。循環施展：落雷標記（兩回合後劈下並傳導）→ 磁暴吸引所有單位 → 十字（後期八方向）貫穿雷擊。注意腳下的金屬與水。' },
  };
  G.ALLIES = {
    captive: { name: '獲救的傭兵', glyph: '@', color: '#80e8a0', hp: 8, dmg: 2, desc: '你的盟友。會主動攻擊相鄰的敵人（立即生效），否則朝最近的敵人前進。敵人也會攻擊它。小心別用技能誤傷它。' },
    decoy: { name: '符文誘餌', glyph: '◇', color: '#a0d0ff', hp: 3, dmg: 0, desc: '敵人會優先攻擊誘餌。持續數回合，消散或被擊破時釋放技能效果。' },
    lis: { name: '莉絲', glyph: 'L', color: '#e8a060', hp: 8, dmg: 2, range: 6, desc: '燼火斥候。會從遠處射擊直線上的敵人。' },
    kaenAlly: { name: '卡恩', glyph: 'K', color: '#d09060', hp: 16, dmg: 3, desc: '燼火營地的獨臂老兵，為你而戰。' },
    exile: { name: '流亡戰士', glyph: 'e', color: '#d09060', hp: 7, dmg: 2, desc: '燼火營地的戰士。' },
    seranAlly: { name: '審判官瑟蘭', glyph: 'S', color: '#f0e0b0', hp: 16, dmg: 3, range: 6, desc: '灰燼教團的審判官，此刻站在你這邊。' },
    zealotAlly: { name: '灰燼狂信者', glyph: 'z', color: '#e0c080', hp: 6, dmg: 2, desc: '教團派來護送你的狂信者。' },
    choristerAlly: { name: '低語信徒', glyph: 'c', color: '#b890ff', hp: 5, dmg: 2, range: 5, desc: '聖歌團派來迎接容器的信徒。' },
    skeleton: { name: '骷髏戰士', glyph: 's', color: '#c8f0d0', hp: 4, dmg: 2, desc: '你從屍體喚起的骷髏。主動攻擊敵人，攻擊附帶喚屍技能的支援效果。樓層結束時崩解。' },
  };
  G.PLAYER_DEF = { name: '你', color: '#f0c060' };

  G.OBJECTS = {
    barrel: { name: '爆炸桶', color: '#d0662e', hp: 1, pushable: true, burst: 'fire', desc: '受到任何傷害時爆炸，對周圍 3x3 造成 2 傷害並點燃地面。走向它可以推開一格（推向牆壁會引爆！）。' },
    gasBarrel: { name: '毒氣桶', color: '#8ec04a', hp: 1, pushable: true, burst: 'gas', desc: '破裂時釋放 5x5 的毒氣雲。之後點火會引發爆燃。' },
    frostBarrel: { name: '冰霜桶', color: '#8ad8ff', hp: 1, pushable: true, burst: 'frost', desc: '破裂時冰凍周圍 3x3 的所有單位，水面結冰、火焰熄滅。' },
    sporePod: { name: '孢子囊', color: '#c090f0', hp: 1, pushable: true, burst: 'spore', desc: '受到傷害時破裂，釋放 3x3 毒氣雲。' },
    brazier: { name: '火盆', color: '#ffa050', hp: 1, pushable: true, burst: 'flame', desc: '被打翻（受到傷害）時點燃周圍 3x3 的地面，但不造成爆炸傷害。' },
    boulder: { name: '巨石', color: '#a89880', pushable: true, roll: true, desc: '無法被摧毀。被推動時會一路滾動直到撞上東西，撞擊造成 3 傷害。' },
    tesla: { name: '雷霆塔', color: '#f4e870', tesla: true, desc: '無法被摧毀或移動。受到任何攻擊或雷霆時放電：對周圍 2 格內所有單位造成 2 傷害（包括你）。每回合最多放電一次。' },
    bell: { name: '古鐘', color: '#e0c080', interact: 'bell', desc: '敲響它：周圍 4 格內的敵人震暈一回合（跳過行動），但整層的敵人都會被吵醒。' },
    cage: { name: '牢籠', color: '#80e8a0', interact: 'cage', desc: '裡面關著一名傭兵。打開牢籠，他會為你而戰直到這一層結束。' },
    fountain: { name: '生命之泉', color: '#80c8ff', interact: 'fountain', desc: '飲用以回復一半的生命。只能使用一次。' },
    chest: { name: '寶箱', color: '#e8b850', interact: 'chest', desc: '走向它以打開。' },
    shrine: { name: '祝福神龕', color: '#9ae4ff', interact: 'shrine', desc: '選擇一項持續整趟冒險的祝福。' },
    merchant: { name: '流浪商人', color: '#f4d070', interact: 'merchant', desc: '用金幣交易物品與服務。' },
    event: { name: '奇異之物', color: '#c8a8ff', interact: 'event', desc: '走向它來調查。' },
    npc: { name: '人物', color: '#e8d8b0', interact: 'npc', desc: '走向對方來交談。你也可以選擇拔劍。' },
    anvil: { name: '沃格的鐵砧', color: '#e0a070', interact: 'anvil', desc: '工坊。用通貨打造你的裝備與符文。' },
    altar: { name: '刻印祭壇', color: '#f2d256', interact: 'altar', desc: '在這裡分配昇華點數。' },
    waystone: { name: '傳送石', color: '#9ad0ff', interact: 'waystone', desc: '觸碰它，在營地與已經去過的區域之間移動。' },
    note: { name: '遺留的文字', color: '#d8c8a0', interact: 'note', desc: '某個人留下的東西。走向它來閱讀。' },
  };

  // ================================================================ elite affixes
  G.ELITES = {
    shielded: { name: '護盾', desc: '開場擁有 4 點護盾。' },
    heavy: { name: '沉重', desc: '無法被推動、拉動或換位。' },
    swift: { name: '迅捷', desc: '每回合可以移動 2 格。' },
    vengeful: { name: '復仇', desc: '死亡時爆炸，對周圍 3x3 造成 3 傷害。' },
    thorns: { name: '荊棘', desc: '受到近戰攻擊時，對攻擊者造成 2 傷害。' },
    fireproof: { name: '抗火', desc: '免疫燃燒、火焰與熔岩。' },
    frostproof: { name: '抗寒', desc: '無法被冰凍。' },
    insulated: { name: '絕緣', desc: '免疫雷霆傷害。' },
    regen: { name: '再生', desc: '每回合回復 1 生命。' },
    enraged: { name: '狂怒', desc: '攻擊傷害 +1。' },
    blinker: { name: '閃爍', desc: '受到傷害且存活時，瞬移到附近的隨機位置。' },
    warded: { name: '結界', desc: '每一輪最多只會受到 3 點傷害。' },
    splitter: { name: '分裂', desc: '死亡時分裂成兩個較弱的分身。' },
    reflective: { name: '反射', desc: '受到 2 格以外的技能傷害時，對你造成 1 傷害。' },
    toxic: { name: '劇毒', desc: '每回合讓相鄰的敵對單位獲得 1 層劇毒。' },
    phasing: { name: '虛化', desc: '每隔一回合進入虛化狀態：無法受到傷害（但仍會被推動與施加狀態）。' },
    commander: { name: '統帥', desc: '周圍 3 格內的其他敵人攻擊傷害 +1。' },
    leeching: { name: '吸血', desc: '攻擊造成傷害時回復 2 生命。' },
    unstoppable: { name: '不屈', desc: '免疫冰凍、定身、震暈與蠱惑。' },
    magnetic: { name: '磁化', desc: '每次行動後，若你在 4 格內且視線可及，把你往它拉近 1 格。' },
    armored: { name: '鐵甲', desc: '受到的傷害減少 25%（最低 1）。' },
    bombardier: { name: '炮擊', desc: '每 3 回合在你的位置標記落石，兩回合後落下。' },
    desecrator: { name: '褻瀆', desc: '每 3 回合在你周圍 3x3 噴出毒氣。' },
    necromantic: { name: '招魂', desc: '每 4 回合召喚一隻骨僕。' },
    deathless: { name: '不朽', desc: '第一次死亡時以一半生命復活（除非死於火焰或深淵）。' },
    cursing: { name: '咒縛', desc: '攻擊命中你時，你所有正在冷卻的技能冷卻 +1。' },
    molten: { name: '熔火', desc: '移動時留下火焰，死亡時點燃周圍 3x3。免疫燃燒。' },
    frenzied: { name: '狂熱', desc: '攻擊傷害大幅提高，但生命 -30%。' },
    teleporter: { name: '瞬影', desc: '每 4 回合瞬移到目標身旁。' },
    juggernaut: { name: '巨像', desc: '免疫撞擊傷害。' },
  };

  // ================================================================ floor mutators
  G.MUTATORS = {
    dark: { name: '無光', desc: '視野降至 4。', danger: 1 },
    flooded: { name: '水淹', desc: '地城中充滿積水。', danger: 0 },
    tinder: { name: '乾枯', desc: '到處都是枯草與油漬。', danger: 0 },
    hunt: { name: '獵殺', desc: '所有敵人一開始就是清醒的。', danger: 1 },
    elite: { name: '精英巢穴', desc: '精英怪出現機率大幅提升。', danger: 1 },
    frenzy: { name: '狂熱', desc: '所有敵人攻擊傷害 +1。', danger: 2 },
    hardened: { name: '硬化', desc: '所有敵人生命 +50%。', danger: 2 },
    swift: { name: '疾風', desc: '所有敵人每回合可以移動 2 格。', danger: 2 },
    volatile: { name: '不穩定', desc: '所有敵人死亡時爆炸，對周圍造成 1 傷害（你也可以利用）。', danger: 1 },
    undying: { name: '不死', desc: '敵人第一次死亡時以 1 生命復活——除非死於火焰或深淵。', danger: 1 },
    cursed: { name: '詛咒', desc: '血瓶回復量減半，且無法回溯。', danger: 1 },
    crowded: { name: '擁擠', desc: '敵人數量 +40%。', danger: 2 },
    toxic: { name: '瘴氣', desc: '許多房間瀰漫著毒氣——也是爆燃的燃料。', danger: 1 },
    quake: { name: '地震', desc: '每 5 回合，你附近會標記數處落石，下一回合落下造成 3 傷害（敵我不分）。', danger: 1 },
    bloodmoon: { name: '血月', desc: '敵人的攻擊會造成 2 回合流血。', danger: 1 },
    arcane: { name: '奧術湧動', desc: '精英怪更多，且每個精英多一條詞綴。', danger: 2 },
    molten: { name: '熔融', desc: '各處出現熔岩池。', danger: 0 },
    famine: { name: '飢荒', desc: '擊殺敵人不會為血瓶充能。', danger: 1 },
    fog: { name: '濃霧', desc: '各處飄著阻擋視線的蒸汽。', danger: 1 },
  };

  // ================================================================ combos (discoverable)
  G.COMBOS = {
    shatter: { name: '碎冰', desc: '以非冰霜的攻擊命中冰凍的敵人：額外 +2 傷害並解除冰凍。' },
    conduct: { name: '導電', desc: '雷霆經由水或金屬傳遍相連的所有單位。' },
    slam: { name: '撞牆', desc: '把單位推向牆壁，造成撞擊傷害。' },
    collide: { name: '對撞', desc: '把單位推向另一個單位，兩者都受到撞擊傷害。' },
    abyss: { name: '墜入深淵', desc: '讓敵人掉進深淵，立即死亡。' },
    friendly: { name: '同室操戈', desc: '讓敵人的攻擊或爆炸傷到其他敵人。' },
    ignite: { name: '燎原', desc: '火焰沿著枯草、荊棘蔓延開來。' },
    oilfire: { name: '火油', desc: '點燃油漬，整片瞬間起火。' },
    chainblast: { name: '連環爆', desc: '一次爆炸引爆了另一個爆炸物。' },
    slide: { name: '冰滑', desc: '被推動的單位在冰面上滑行。' },
    interrupt: { name: '凍結打斷', desc: '冰凍一個已經宣告攻擊的敵人，取消它的攻擊。' },
    chargefall: { name: '自取滅亡', desc: '引誘衝鋒魔衝進深淵。' },
    multikill: { name: '一網打盡', desc: '單一行動中擊殺 3 名以上的敵人。' },
    steam: { name: '蒸汽', desc: '火焰遇上水或冰凍的單位，產生遮蔽視線的蒸汽。' },
    toxicblast: { name: '毒爆', desc: '點燃身中劇毒的單位：引爆它體內所有毒素，並波及周圍。' },
    gasblast: { name: '瘴氣爆燃', desc: '點燃毒氣雲，整片毒氣同時爆炸。' },
    obsidian: { name: '黑曜石', desc: '用冰霜或大地冷卻熔岩。' },
    bridge: { name: '填平深淵', desc: '用大地元素把深淵變成可以行走的地面。' },
    tearing: { name: '撕裂', desc: '讓流血的單位被強制移動，每一格都撕裂傷口。' },
    portal: { name: '次元推擊', desc: '把單位推進傳送門，從另一端飛出去。' },
    boulder: { name: '滾石', desc: '推動巨石，讓它一路滾過去撞上敵人。' },
    tesla: { name: '雷霆塔', desc: '觸發雷霆塔放電。' },
    secret: { name: '密室', desc: '打破裂牆，發現隱藏的房間。' },
    charmkill: { name: '借刀殺人', desc: '讓被蠱惑的敵人擊殺它的同伴。' },
    redirect: { name: '調轉矛頭', desc: '扭轉敵人的攻擊方向，讓它打中自己人。' },
    newton: { name: '牛頓擺', desc: '撞擊的動能傳遞給下一個單位，讓它繼續飛出去。' },
    runetrap: { name: '符文觸發', desc: '敵人踏上（或被推上）你的符文陷阱。' },
    lavapush: { name: '熔岩浴', desc: '把敵人推進熔岩。' },
    vent: { name: '順風', desc: '風口把單位吹進了危險之中。' },
    implode: { name: '內爆', desc: '虛空元素把周圍的單位吸向命中點，讓它們撞在一起。' },
    detonate: { name: '引爆', desc: '用引爆一次釋放 4 點以上累積的狀態傷害。' },
  };

  // ================================================================ gear bases (each base has a fixed implicit that grows with item level)
  G.WEAPONS = {
    sword: { name: '長劍', dmg: 2, desc: '近戰：對目標造成傷害。' },
    spear: { name: '長矛', dmg: 2, desc: '近戰：刺穿目標與其後方一格。' },
    hammer: { name: '戰錘', dmg: 2, desc: '近戰：擊退目標 1 格。' },
    axe: { name: '戰斧', dmg: 2, desc: '近戰：橫掃面前 3 格，兩側傷害 -1。' },
    dagger: { name: '匕首', dmg: 1, desc: '近戰：若目標處於任何異常狀態或沉睡中，傷害大幅提高。' },
    staff: { name: '法杖', dmg: 1, desc: '近戰：命中時所有技能冷卻 -1。' },
    scythe: { name: '鐮刀', dmg: 2, minIlvl: 3, desc: '近戰：命中時使目標流血 3 回合。' },
    rapier: { name: '刺劍', dmg: 1, minIlvl: 3, desc: '近戰：若你上一個行動是移動，傷害大幅提高。' },
    flail: { name: '鏈枷', dmg: 2, minIlvl: 5, desc: '近戰：無視盾牌、護盾與格擋。' },
    mace: { name: '釘頭錘', dmg: 2, minIlvl: 5, desc: '近戰：命中時使目標定身 1 回合。' },
    greatsword: { name: '巨劍', dmg: 3, minIlvl: 7, desc: '近戰：基礎傷害最高的武器。' },
  };
  G.FIST = { name: '空手', dmg: 1, desc: '近戰：造成 1 傷害。' };
  G.ARMORS = {
    robe: { name: '布袍', hp: 1 }, leather: { name: '皮甲', hp: 2 }, mail: { name: '鎖甲', hp: 3 }, plate: { name: '板甲', hp: 4 },
    shroud: { name: '影織斗篷', hp: 1, minIlvl: 3, imp: 'dmgVsFull' },
    ritual: { name: '儀式長袍', hp: 1, minIlvl: 4, imp: 'skillDmg' },
    bone: { name: '骨甲', hp: 3, minIlvl: 4, imp: 'killBlock' },
    scale: { name: '龍鱗甲', hp: 3, minIlvl: 6, imp: 'resFire' },
    spiked: { name: '棘刺甲', hp: 3, minIlvl: 6, imp: 'thornsP' },
  };
  G.HELMS = {
    hood: { name: '兜帽', imp: 'vision' }, ironhelm: { name: '鐵盔', imp: 'maxHp' }, horned: { name: '角盔', minIlvl: 3, imp: 'collision' },
    plague: { name: '瘟疫面具', minIlvl: 4, imp: 'resPoison' }, bonecrown: { name: '骨冠', minIlvl: 8, imp: 'coreLvl' },
  };
  G.GLOVES = {
    wraps: { name: '布纏', imp: 'meleeDmg' }, gauntlet: { name: '鐵護手', imp: 'waitBlock' }, claws: { name: '獸爪手套', minIlvl: 3, imp: 'bleedPlus' },
    runeglove: { name: '符文手套', minIlvl: 5, imp: 'castBlock' }, ashglove: { name: '灰燼手套', minIlvl: 6, imp: 'burnDmg' },
  };
  G.BOOTS = {
    sandals: { name: '草鞋', imp: 'moveBlock' }, greaves: { name: '鐵脛甲', imp: 'stability' }, stalker: { name: '潛行靴', minIlvl: 3, imp: 'sleeperDmg' },
    wader: { name: '涉水靴', minIlvl: 4, imp: 'resCold' }, pilgrim: { name: '朝聖者之靴', minIlvl: 6, imp: 'descendHeal' },
  };
  G.AMULETS = {
    bonependant: { name: '骨墜', imp: 'maxHp' }, amber: { name: '琥珀護符', imp: 'burnDmg' }, obsidian: { name: '黑曜項鍊', minIlvl: 3, imp: 'skillDmg' },
    jade: { name: '翠玉護符', minIlvl: 4, imp: 'poisonPlus' }, moon: { name: '月光項鍊', minIlvl: 7, imp: 'freezeDur' },
  };
  G.RINGS = {
    ironring: { name: '鐵戒', imp: 'meleeDmg' }, goldring: { name: '金戒', imp: 'goldMul' }, moonstone: { name: '月石戒', minIlvl: 3, imp: 'matFind' },
    bloodjade: { name: '血玉戒', minIlvl: 4, imp: 'killHeal' }, amethyst: { name: '紫晶戒', minIlvl: 6, imp: 'stormDmg' },
  };
  G.BASES = { weapon: G.WEAPONS, armor: G.ARMORS, helm: G.HELMS, gloves: G.GLOVES, boots: G.BOOTS, amulet: G.AMULETS, ring: G.RINGS };
  G.GEAR_KINDS = ['weapon', 'armor', 'helm', 'gloves', 'boots', 'amulet', 'ring'];

  // ================================================================ gear affixes: tiered (item level gates the tier), rules stay capped
  const S2 = (t) => 1 + Math.floor((t - 1) / 2), S3 = (t) => 1 + Math.floor((t - 1) / 3), S4 = (t) => 1 + Math.floor((t - 1) / 4), S5 = (t) => 1 + Math.floor((t - 1) / 5);
  const HP = (t) => 2 + Math.floor(1.5 * (t - 1)), LIN = (t) => t;
  const ALL = ['weapon', 'armor', 'helm', 'gloves', 'boots', 'amulet', 'ring'];
  const DEF = ['armor', 'helm', 'gloves', 'boots', 'amulet', 'ring'];
  G.AFFIXES = {
    maxHp: { adj: '堅韌', slots: ['armor', 'helm', 'boots', 'gloves', 'amulet', 'ring'], w: 9, tv: HP, t: (v) => `最大生命 +${v}` },
    meleeDmg: { adj: '銳利', slots: ['weapon', 'ring', 'gloves'], w: 6, tv: S2, t: (v) => `近戰傷害 +${v}` },
    skillDmg: { adj: '奧術', slots: ['amulet', 'weapon', 'helm'], w: 4, tv: S3, t: (v) => `有傷害的技能傷害 +${v}` },
    fireDmg: { adj: '焚火', slots: ['amulet', 'ring', 'helm', 'gloves', 'weapon'], w: 3, tv: S3, t: (v) => `帶有烈焰的技能傷害 +${v}` },
    frostDmg: { adj: '凜冬', slots: ['amulet', 'ring', 'helm', 'gloves', 'weapon'], w: 3, tv: S3, t: (v) => `帶有寒霜的技能傷害 +${v}` },
    stormDmg: { adj: '雷殛', slots: ['amulet', 'ring', 'helm', 'gloves', 'weapon'], w: 3, tv: S3, t: (v) => `帶有雷霆的技能傷害 +${v}` },
    poisonDmg: { adj: '蝕骨', slots: ['amulet', 'ring', 'helm', 'gloves', 'weapon'], w: 3, tv: S3, t: (v) => `帶有劇毒的技能傷害 +${v}` },
    bleedDmg: { adj: '血刃', slots: ['amulet', 'ring', 'helm', 'gloves', 'weapon'], w: 3, tv: S3, t: (v) => `帶有撕裂的技能傷害 +${v}` },
    voidDmg: { adj: '虛無', slots: ['amulet', 'ring', 'helm', 'gloves', 'weapon'], w: 3, tv: S3, t: (v) => `帶有虛空的技能傷害 +${v}` },
    earthDmg: { adj: '岩心', slots: ['amulet', 'ring', 'helm', 'gloves', 'weapon'], w: 3, tv: S3, t: (v) => `帶有岩脈的技能傷害 +${v}` },
    collision: { adj: '撼動', slots: ['weapon', 'armor', 'gloves', 'boots', 'amulet', 'ring'], w: 5, tv: S2, t: (v) => `你造成的撞擊傷害 +${v}` },
    eliteDmg: { adj: '弒王', slots: ['weapon', 'ring', 'gloves', 'helm'], w: 4, tv: S2, t: (v) => `對精英與首領傷害 +${v}` },
    dmgVsFull: { adj: '先手', slots: ['weapon', 'ring', 'boots'], w: 4, tv: S2, t: (v) => `對滿血的敵人傷害 +${v}` },
    lowHpDmg: { adj: '絕境', slots: ['amulet', 'ring', 'armor'], w: 3, tv: S2, t: (v) => `你生命低於一半時，造成的傷害 +${v}` },
    explodeDmg: { adj: '爆燃', slots: ['amulet', 'ring', 'gloves', 'armor'], w: 3, tv: S2, t: (v) => `你引發的爆炸傷害 +${v}` },
    push: { adj: '強襲', slots: ['weapon', 'amulet', 'gloves'], w: 3, fix: [1], t: (v) => `技能推擊距離 +${v}` },
    killCdr: { adj: '迴旋', slots: ['ring', 'amulet', 'helm'], w: 3, fix: [1], t: (v) => `擊殺敵人時，所有技能冷卻 -${v}` },
    waitBlock: { adj: '守望', slots: ['armor', 'ring', 'helm', 'boots', 'gloves'], w: 5, tv: (t) => 1 + t, t: (v) => `原地等待時獲得 ${v} 格擋` },
    killBlock: { adj: '鋼鐵', slots: ['armor', 'ring', 'gloves'], w: 5, tv: S2, t: (v) => `擊殺敵人時獲得 ${v} 格擋` },
    castBlock: { adj: '咒甲', slots: ['armor', 'gloves', 'helm', 'amulet'], w: 4, tv: S2, t: (v) => `施放技能時獲得 ${v} 格擋` },
    moveBlock: { adj: '迅身', slots: ['boots', 'armor'], w: 4, tv: S3, t: (v) => `每移動一步獲得 ${v} 格擋` },
    thornsP: { adj: '荊棘', slots: ['armor', 'helm', 'gloves'], w: 4, tv: S2, t: (v) => `受到近戰攻擊時，對攻擊者造成 ${v} 傷害` },
    regen: { adj: '再生', slots: ['armor', 'helm', 'amulet', 'ring'], w: 4, tv: S3, t: (v) => `每 3 回合回復 ${v} 生命` },
    burnDmg: { adj: '餘燼', slots: ['amulet', 'ring', 'gloves'], w: 4, tv: S3, t: (v) => `敵人受到的燃燒傷害 +${v}` },
    burnDur: { adj: '長燃', slots: ['amulet', 'ring', 'gloves'], w: 2, fix: [1], t: (v) => `你施加的燃燒持續 +${v} 回合` },
    dmgVsBurning: { adj: '焚滅', slots: ['weapon', 'ring', 'gloves'], w: 4, tv: S2, t: (v) => `對燃燒中的敵人傷害 +${v}` },
    freezeDur: { adj: '冬眠', slots: ['amulet', 'ring', 'helm'], w: 3, fix: [1], t: (v) => `冰凍持續 +${v} 回合` },
    shatter: { adj: '碎冰', slots: ['weapon', 'ring', 'gloves'], w: 4, tv: S2, t: (v) => `碎冰額外傷害 +${v}` },
    chain: { adj: '雷鳴', slots: ['amulet', 'ring', 'gloves'], w: 3, fix: [1], t: (v) => `雷霆連鎖目標 +${v}` },
    range: { adj: '遠見', slots: ['amulet', 'helm'], w: 3, fix: [1], t: (v) => `技能射程 +${v}` },
    vision: { adj: '明察', slots: ['armor', 'amulet', 'helm'], w: 3, fix: [1, 2], t: (v) => `視野 +${v}` },
    flaskHeal: { adj: '藥師', slots: ['armor', 'amulet', 'ring', 'gloves'], w: 4, tv: (t) => 2 * t, t: (v) => `血瓶回復量 +${v}` },
    flaskKills: { adj: '收割', slots: ['ring', 'amulet'], w: 3, fix: [1], t: (v) => `血瓶充能所需擊殺 -${v}` },
    flaskMax: { adj: '豐饒', slots: ['armor', 'amulet'], w: 2, fix: [1], t: (v) => `血瓶上限 +${v}` },
    cdOnFlask: { adj: '醒神', slots: ['amulet', 'ring'], w: 2, fix: [1, 2], t: (v) => `喝血瓶時，所有技能冷卻 -${v}` },
    goldMul: { adj: '貪婪', slots: ALL, w: 4, tv: LIN, t: (v) => `金幣獲取 +${v * 25}%` },
    matFind: { adj: '拾荒', slots: ['ring', 'amulet', 'helm', 'boots'], w: 3, tv: LIN, t: (v) => `通貨掉落率 +${v * 10}%` },
    rarityFind: { adj: '尋寶', slots: ['ring', 'amulet', 'helm'], w: 3, tv: S2, t: (v) => `找到的物品稀有度 +${v}` },
    runeXp: { adj: '博學', slots: ['amulet', 'helm', 'gloves'], w: 3, tv: LIN, t: (v) => `符文獲得的經驗 +${v * 10}%` },
    coreLvl: { adj: '大師', slots: ['amulet', 'helm'], w: 2, tv: S5, t: (v) => `所有核心符文等級 +${v}` },
    supLvl: { adj: '共鳴', slots: ['amulet', 'gloves', 'ring'], w: 2, tv: S5, t: (v) => `所有支援符文等級 +${v}` },
    killHeal: { adj: '吸血', slots: ['weapon', 'ring', 'gloves'], w: 4, tv: S3, t: (v) => `擊殺敵人時回復 ${v} 生命` },
    momentum: { adj: '疾風', slots: ['weapon', 'boots'], w: 3, tv: (t) => 1 + S2(t), t: (v) => `每移動一步，下次近戰傷害 +1（最多 +${v}）` },
    meleeBurn: { adj: '烈焰', slots: ['weapon', 'gloves'], w: 3, fix: [1], t: () => '近戰攻擊點燃目標' },
    meleeMark: { adj: '獵印', slots: ['weapon', 'gloves'], w: 3, fix: [1], t: () => '近戰攻擊標記目標（下次受到的傷害加倍）' },
    meleePush: { adj: '震退', slots: ['weapon', 'gloves'], w: 3, fix: [1], t: (v) => `近戰攻擊擊退 ${v} 格` },
    meleePoison: { adj: '淬毒', slots: ['weapon', 'gloves'], w: 3, fix: [1], t: () => '近戰攻擊施加 2 層劇毒' },
    meleeBleed: { adj: '鋸齒', slots: ['weapon', 'gloves'], w: 3, fix: [1], t: () => '近戰攻擊造成流血' },
    poisonPlus: { adj: '瘟疫', slots: ['amulet', 'ring', 'gloves'], w: 4, tv: S3, t: (v) => `你施加的劇毒層數 +${v}` },
    bleedPlus: { adj: '血腥', slots: ['weapon', 'ring', 'gloves'], w: 4, tv: S3, t: (v) => `敵人的流血傷害 +${v}` },
    trapMax: { adj: '陷阱', slots: ['amulet', 'ring', 'boots'], w: 2, fix: [1], t: (v) => `符文陷阱上限 +${v}` },
    trapDmg: { adj: '伏擊', slots: ['amulet', 'ring', 'boots'], w: 3, tv: S2, t: (v) => `符文陷阱傷害 +${v}` },
    allyDmg: { adj: '統御', slots: ['amulet', 'ring', 'helm'], w: 3, tv: S2, t: (v) => `盟友與骷髏的傷害 +${v}` },
    allyHp: { adj: '庇護', slots: ['amulet', 'armor', 'helm'], w: 3, tv: HP, t: (v) => `盟友與骷髏的生命 +${v}` },
    killBurst: { adj: '屍爆', slots: ['weapon', 'gloves'], w: 2, tv: S3, t: (v) => `你擊殺的敵人屍體爆炸，對周圍造成 ${v} 傷害` },
    collisionStun: { adj: '震懾', slots: ['gloves', 'boots'], w: 1, fix: [1], t: () => '你造成撞擊時，使被撞的敵人震暈' },
    wallDur: { adj: '築城', slots: ['armor', 'amulet', 'boots'], w: 2, fix: [1, 2], t: (v) => `你造出的石牆與裂隙多持續 ${v} 回合` },
    lastStand: { adj: '不屈', slots: ['armor', 'amulet', 'helm'], w: 2, fix: [1], t: () => '每層一次：受到致命傷害時保留 1 生命' },
    dmgReduce: { adj: '鐵壁', slots: ['armor', 'helm'], w: 2, tv: S4, t: (v) => `受到的傷害 -${v}（最低 1）` },
    resFire: { adj: '抗焰', slots: DEF, w: 3, tv: S3, t: (v) => `受到的火焰傷害 -${v}` },
    resCold: { adj: '抗凍', slots: DEF, w: 3, tv: S3, t: (v) => `受到的冰霜傷害 -${v}` },
    resStorm: { adj: '抗雷', slots: DEF, w: 3, tv: S3, t: (v) => `受到的雷霆傷害 -${v}` },
    resPoison: { adj: '抗毒', slots: DEF, w: 3, tv: S3, t: (v) => `受到的劇毒傷害 -${v}` },
    stability: { adj: '穩固', slots: ['boots', 'armor'], w: 3, fix: [1], t: (v) => `你被推動的距離 -${v}` },
    descendHeal: { adj: '朝聖', slots: ['boots', 'amulet', 'armor'], w: 3, tv: (t) => 2 + 2 * t, t: (v) => `進入新的樓層時回復 ${v} 生命` },
    lowHpCdr: { adj: '困獸', slots: ['amulet', 'ring', 'helm'], w: 3, fix: [1], t: (v) => `生命低於一半時，技能冷卻 -${v}` },
    sleeperDmg: { adj: '暗殺', slots: ['weapon', 'ring', 'boots'], w: 3, fix: [1], t: () => '對沉睡中的敵人傷害 x2' },
    undo: { adj: '時光', slots: ['amulet', 'ring'], w: 2, fix: [1], t: (v) => `每層回溯次數 +${v}` },
    gasImmune: { adj: '鐵肺', slots: ['armor', 'amulet', 'helm'], w: 2, fix: [1], t: () => '免疫毒氣' },
  };
  // hard caps for rule-bending modifiers; plain numbers grow with tiers instead
  G.CAPS = { push: 2, killCdr: 1, freezeDur: 2, chain: 3, range: 2, vision: 3, flaskKills: 2, flaskMax: 2, cdOnFlask: 3, undo: 2, trapMax: 2, wallDur: 3,
    lowHpCdr: 1, cdr: 2, meleePush: 2, stability: 2, coreLvl: 4, supLvl: 4, burnDur: 2, dmgReduce: 5, matFind: 30, rarityFind: 12, runeXp: 30,
    momentum: 8, lastStand: 1, sleeperDmg: 1, gasImmune: 1, collisionStun: 1, meleeBurn: 1, meleeMark: 1, meleePoison: 1, meleeBleed: 1 };
  G.EXTRA_MODS = { cdr: (v) => `所有技能冷卻 -${v}`, dmgTaken: (v) => `你受到的傷害 +${v}`, burnImmune: () => '免疫燃燒', maxHpPct: (v) => `最大生命 ${v > 0 ? '+' : ''}${v}%`,
    dmgTakenPct: (v) => `你受到的傷害 +${v}%`, allDmg: (v) => `你造成的所有傷害 +${v}`, flaskLess: (v) => `血瓶回復量 -${v}`, cdPlus: (v) => `所有技能冷卻 +${v}` };
  G.affixTier = (ilvl) => 1 + Math.floor(Math.max(0, ilvl) / 4);
  G.implicitTier = (ilvl) => 1 + Math.floor(Math.max(0, ilvl) / 5);
  G.affixVal = (k, t) => { const A = G.AFFIXES[k]; return A.tv ? A.tv(Math.max(1, t)) : A.fix[Math.min(A.fix.length - 1, Math.max(0, t - 1))]; };
  G.TIER_ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
  G.roman = (n) => G.TIER_ROMAN[n] || String(n);

  // corrupted implicits (only from 腐化之血)
  G.CORRUPT_MODS = [
    { k: 'coreLvl', v: 1 }, { k: 'supLvl', v: 1 }, { k: 'cdr', v: 1 }, { k: 'maxHpPct', v: 15 }, { k: 'allDmg', v: 1 }, { k: 'range', v: 1 },
    { k: 'push', v: 1 }, { k: 'chain', v: 1 }, { k: 'freezeDur', v: 1 }, { k: 'killCdr', v: 1 }, { k: 'flaskMax', v: 1 }, { k: 'lastStand', v: 1 },
  ];
  G.CURSE_MODS = [{ k: 'dmgTaken', v: 1 }, { k: 'dmgTakenPct', v: 15 }, { k: 'flaskLess', v: 4 }, { k: 'cdPlus', v: 1 }, { k: 'maxHpPct', v: -15 }];

  // ================================================================ legendaries (rule benders)
  G.LEGENDS = {
    echoCrown: { name: '回音王冠', slot: 'amulet', desc: '每施放第 3 次技能時，該技能會額外再施放一次。' },
    frostHeart: { name: '霜之心', slot: 'ring', desc: '冰凍持續 +1。被冰凍的敵人死亡時，冰凍其周圍 1 格內的所有敵人。' },
    infernal: { name: '煉獄之握', slot: 'ring', desc: '燃燒中的敵人死亡時爆炸，對周圍造成 2 傷害並點燃地面。' },
    magnet: { name: '磁暴核心', slot: 'amulet', desc: '你造成撞擊時，從撞擊點釋放雷霆，連鎖 2 個目標。' },
    unmoving: { name: '不動磐石', slot: 'armor', base: 'plate', desc: '你無法被推動或定身。原地等待時額外獲得 4 格擋。' },
    reaver: { name: '掠奪者', slot: 'weapon', base: 'axe', desc: '每回合第一次擊殺敵人後，你可以立即再行動一次（敵人不行動）。' },
    hourglass: { name: '時之沙漏', slot: 'ring', desc: '每層回溯次數 +2。' },
    emberWalk: { name: '餘燼長靴', slot: 'armor', base: 'leather', desc: '你免疫燃燒與火焰。你離開的每一格都會燃起火焰。' },
    voidWalk: { name: '虛空行者', slot: 'armor', base: 'robe', desc: '你可以行走於深淵與熔岩之上，也不會墜落。' },
    mirror: { name: '混亂之鏡', slot: 'amulet', desc: '敵人的攻擊命中其他敵人時，傷害 x2。' },
    gravity: { name: '引力之錘', slot: 'weapon', base: 'hammer', desc: '你造成的撞擊傷害 x2。近戰擊退 +1。' },
    bloodPact: { name: '血契匕首', slot: 'weapon', base: 'dagger', desc: '最大生命 -6。所有技能冷卻 -1。' },
    prism: { name: '稜鏡法杖', slot: 'weapon', base: 'staff', desc: '你的射擊撞到牆壁時會反彈一次。' },
    conductor: { name: '導雷長矛', slot: 'weapon', base: 'spear', desc: '近戰攻擊附帶雷霆。你站在水或金屬上時不受電流傷害。' },
    plagueCrown: { name: '瘟疫之冠', slot: 'amulet', desc: '你施加的劇毒層數 x2。毒爆不會清空劇毒（只減半）。' },
    galeRing: { name: '颶風之戒', slot: 'ring', desc: '牛頓擺：你推動的單位撞上另一個單位時，剩餘的推擊距離會傳給被撞的單位，讓它繼續飛出去。' },
    mirrorShield: { name: '明鏡之盾', slot: 'armor', base: 'mail', desc: '敵人的攻擊被你的格擋完全擋下時，把同等傷害反彈給攻擊者。' },
    frostStep: { name: '霜行長靴', slot: 'armor', base: 'leather', desc: '你走過時，周圍 1 格的水會結冰。在冰上滑行的敵人每滑一格受到 1 傷害。' },
    harvester: { name: '收割者', slot: 'weapon', base: 'dagger', desc: '帶有異常狀態的敵人死亡時，它的燃燒、劇毒、流血與標記會轉移到相鄰的敵人身上。' },
    twinRune: { name: '雙子符印', slot: 'ring', desc: '每塊技能石板「第一個插槽」的支援符文效果生效兩次。' },
    puppeteer: { name: '傀儡師之線', slot: 'ring', desc: '蠱惑持續 +1 回合。被蠱惑的敵人造成的傷害 x2。' },
    tempestRing: { name: '風暴之眼', slot: 'amulet', desc: '雷霆連鎖目標 +1，連鎖距離無限（視線內）。' },
    earthGrip: { name: '大地之握', slot: 'weapon', base: 'hammer', desc: '你造成撞擊時，撞擊點周圍 1 格的其他敵人也受到 1 傷害。' },
    chrono: { name: '時之裂隙', slot: 'amulet', desc: '每層第一個施放的技能不進入冷卻。擊殺精英或首領時，所有技能冷卻歸零。' },
    // ---- deeper legends (new slots & systems)
    deathMask: { name: '死神面具', slot: 'helm', base: 'bonecrown', desc: '你生命低於 30% 時，你造成的所有傷害 x2。', lore: '「戴上它的人，都說聽見了自己的喪鐘。」' },
    seerHood: { name: '先知兜帽', slot: 'helm', base: 'hood', desc: '視野 +3，「無光」與蒸汽不再遮蔽你的視線。敵人的延遲攻擊顯示倒數。', lore: '黑暗只是另一種顏色。' },
    lichCrown: { name: '巫妖之冠', slot: 'helm', base: 'bonecrown', desc: '骷髏上限 +2。你的盟友死亡時爆炸，對周圍造成 3 傷害。', lore: '死者效忠的不是你，而是冠冕。' },
    midas: { name: '點金之手', slot: 'gloves', base: 'gauntlet', desc: '擊殺掉落的金幣 x2。你每持有 150 金幣，造成的所有傷害 +1（最多 +5）。', lore: '貪婪是最誠實的力量。' },
    stormGrip: { name: '雷握', slot: 'gloves', base: 'runeglove', desc: '近戰攻擊放出雷霆，連鎖 2 名敵人。帶有雷霆的技能冷卻 -1。', lore: '手套裡封著一場永不停歇的暴風雨。' },
    gravedigger: { name: '掘墓人之手', slot: 'gloves', base: 'claws', desc: '屍體不會腐朽。你周圍 3 格內每有一具屍體，技能傷害 +1（最多 +4）。', lore: '他從不嫌棄任何材料。' },
    frostbite: { name: '霜咬', slot: 'gloves', base: 'wraps', desc: '被冰凍的敵人每回合受到 2 傷害。碎冰時冰凍周圍 1 格的敵人。', lore: '' },
    windwalker: { name: '風行者', slot: 'boots', base: 'sandals', desc: '每 3 回合，你的下一次移動不消耗回合。', lore: '風從不等待任何人。' },
    abyssStep: { name: '深淵之踵', slot: 'boots', base: 'greaves', desc: '你推落深淵的敵人：回復 3 生命，所有技能冷卻 -1。', lore: '每一次墜落，都是獻給深淵的祭品。' },
    quakeStep: { name: '震地長靴', slot: 'boots', base: 'greaves', desc: '你移動後，周圍 1 格的敵人受到 1 傷害並被推開 1 格。', lore: '' },
    soulEater: { name: '噬魂者', slot: 'weapon', base: 'scythe', desc: '本層每擊殺 4 名敵人，你的近戰傷害 +1（本層有效）。', lore: '它餓。它一直都餓。' },
    butcher: { name: '屠夫巨刃', slot: 'weapon', base: 'greatsword', desc: '近戰擊殺的敵人屍體爆炸，對周圍 3x3 造成你的近戰傷害。', lore: '肉鋪後門的地板永遠是濕的。' },
    heartAbyss: { name: '深淵之心', slot: 'amulet', base: 'obsidian', desc: '所有核心與支援符文等級 +2。血瓶上限 -1。', lore: '它在你胸口跳動——不是你的心跳。' },
    voidHeart: { name: '虛無之核', slot: 'amulet', base: 'moon', desc: '虛空的拉扯範圍 +1。被拉扯而撞在一起的單位額外受到 2 傷害。', lore: '' },
    bloodOath: { name: '血誓之戒', slot: 'ring', base: 'bloodjade', desc: '所有技能冷卻 -2。每次施放技能失去 10% 最大生命。', lore: '以血立誓，以血償還。' },
    fateChain: { name: '命運鎖鏈', slot: 'ring', base: 'ironring', desc: '鎖魂多連結 1 名敵人，持續 +2 回合。被連結的敵人分攤的傷害 x2。', lore: '' },
    thunderPlate: { name: '雷霆胸甲', slot: 'armor', base: 'mail', desc: '受到攻擊時，對攻擊者放出雷霆（連鎖 2）。你免疫雷霆傷害。', lore: '' },
    corpseLord: { name: '屍王之袍', slot: 'armor', base: 'ritual', desc: '骷髏上限 +2，骷髏生命 x2。擊殺時所有骷髏回復 2 生命。', lore: '他統治的國度，人口只增不減。' },
  };

  // ================================================================ shrine boons
  G.BOONS = {
    bloodthirst: { name: '嗜血', desc: '擊殺敵人時回復 1 生命。血瓶上限 -1。', aff: [['killHeal', 1], ['flaskMax', -1]] },
    quickmind: { name: '迅思', desc: '所有技能冷卻 -1。最大生命 -4。', aff: [['cdr', 1], ['maxHp', -4]] },
    bulwark: { name: '磐石', desc: '原地等待時獲得 3 格擋。', aff: [['waitBlock', 3]] },
    gale: { name: '狂風', desc: '技能推擊距離 +1。', aff: [['push', 1]] },
    pyre: { name: '焚身', desc: '你免疫燃燒。敵人受到的燃燒傷害 +1。', aff: [['burnImmune', 1], ['burnDmg', 1]] },
    glacier: { name: '冰河', desc: '冰凍持續 +1；碎冰傷害 +1。', aff: [['freezeDur', 1], ['shatter', 1]] },
    thunder: { name: '雷鳴', desc: '雷霆連鎖目標 +2。', aff: [['chain', 2]] },
    hawkeye: { name: '鷹眼', desc: '視野 +2，技能射程 +1。', aff: [['vision', 2], ['range', 1]] },
    greed: { name: '貪婪', desc: '金幣獲取 +100%。你受到的傷害 +1。', aff: [['goldMul', 4], ['dmgTaken', 1]] },
    glass: { name: '玻璃大砲', desc: '有傷害的技能傷害 +1。你受到的傷害 +1。', aff: [['skillDmg', 1], ['dmgTaken', 1]] },
    vigor: { name: '活力', desc: '最大生命 +4。', aff: [['maxHp', 4]] },
    impact: { name: '衝擊', desc: '你造成的撞擊傷害 +2。', aff: [['collision', 2]] },
    stalkerB: { name: '暗影', desc: '對沉睡敵人傷害 x2；擊殺時所有技能冷卻 -1。', aff: [['sleeperDmg', 1], ['killCdr', 1]] },
    alchemy: { name: '鍊金', desc: '血瓶上限 +1，回復量 +2。', aff: [['flaskMax', 1], ['flaskHeal', 2]] },
    momentumB: { name: '疾行', desc: '每移動一步，下次近戰傷害 +1（最多 +3）。', aff: [['momentum', 3]] },
    plague: { name: '瘟疫', desc: '你施加的劇毒 +1 層，且你免疫毒氣。', aff: [['poisonPlus', 1], ['gasImmune', 1]] },
    butcher: { name: '屠夫', desc: '近戰攻擊造成流血；敵人的流血傷害 +1。', aff: [['meleeBleed', 1], ['bleedPlus', 1]] },
    architect: { name: '建築師', desc: '你造出的石牆與裂隙多持續 2 回合；撞擊傷害 +1。', aff: [['wallDur', 2], ['collision', 1]] },
    trapper: { name: '陷阱大師', desc: '符文陷阱上限 +2；技能射程 +1。', aff: [['trapMax', 2], ['range', 1]] },
  };

  // pacts & curses granted by the story (never offered by shrines)
  Object.assign(G.BOONS, {
    pact_order: { name: '灰燼之誓', hidden: 1, desc: '教團的庇護：血瓶上限 +1，每層回溯 +1，受到的火焰傷害 -2。', aff: [['flaskMax', 1], ['undo', 1], ['resFire', 2]] },
    pact_choir: { name: '低語之契', hidden: 1, desc: '沉睡者的力量：你造成的所有傷害 +2，最大生命 -15%。', aff: [['allDmg', 2], ['maxHpPct', -15]] },
    pact_fallen: { name: '燼火之盟', hidden: 1, desc: '流亡者的情誼：最大生命 +10%，擊殺回復 1 生命，商人價格 -20%。', aff: [['maxHpPct', 10], ['killHeal', 1]] },
    oathbreaker: { name: '背誓者', hidden: 1, desc: '你違背了誓言。每違背一個，受到的傷害 +10%。', aff: [] },
  });

  // ================================================================ origins & unlocks
  G.ORIGINS = {
    wanderer: { name: '流浪劍士', desc: '均衡的起手：長劍、衝擊掌（重擊）、疾走。擅長把敵人推向牆壁與彼此。', weapon: 'sword', hp: 20, skills: [['shove', ['force', null]], ['dash', [null, null]]] },
    runeling: { name: '符文學徒', desc: '遠程元素：法杖、射擊（烈焰）、閃現。善用地形點燃戰場。', weapon: 'staff', hp: 18, skills: [['bolt', ['fire', null]], ['blink', [null]]] },
    hunter: { name: '鎖鏈獵手', desc: '控場與拉扯：長矛、鎖鉤、裂地（寒霜）。把敵人拉進你的節奏。', weapon: 'spear', hp: 20, skills: [['hook', [null, null]], ['quake', ['frost', null]]] },
    warden: { name: '守誓者', desc: '陣地戰：戰錘、石牆、震波（重擊）。用牆壁與撞擊建立堡壘。', weapon: 'hammer', hp: 24, skills: [['barrier', [null]], ['nova', ['force', null]]] },
    shade: { name: '影刃', desc: '高風險刺殺：匕首、換位（寒霜）、射擊（獵印）。異常狀態就是你的武器。', weapon: 'dagger', hp: 16, skills: [['swap', ['frost', null]], ['bolt', ['mark', null]]] },
    alchemist: { name: '煉毒師', desc: '毒與火的化學：匕首、擲彈（劇毒）、吐息（烈焰）。先下毒，再點火。', weapon: 'dagger', hp: 18, skills: [['grenade', ['poison', null]], ['breath', ['fire', null]]] },
    trickster: { name: '詭術師', desc: '借力打力：法杖、扭轉、投擲。讓敵人的攻擊打在自己人身上。', weapon: 'staff', hp: 18, skills: [['twist', [null, null]], ['throw', [null, null]]] },
  };

  G.BASE_POOL = {
    cores: ['bolt', 'shove', 'dash', 'nova', 'blink', 'hook', 'quake', 'barrier', 'whirl', 'leap', 'grenade', 'throw', 'breath', 'rune',
      'raise', 'corpseBlast', 'bloodLance', 'reap', 'arc', 'glacier', 'boomerang'],
    supports: ['fire', 'frost', 'storm', 'force', 'power', 'haste', 'pierce', 'fork', 'reach', 'poison', 'bleed', 'earth', 'pull', 'execute', 'spread',
      'root', 'daze', 'chainHit', 'overload', 'cull', 'combust', 'brittle', 'ward', 'impale', 'scavenge'],
    legends: ['echoCrown', 'frostHeart', 'infernal', 'magnet', 'unmoving', 'reaver', 'hourglass', 'emberWalk', 'galeRing', 'harvester', 'frostStep', 'earthGrip', 'mirrorShield',
      'deathMask', 'midas', 'windwalker', 'soulEater', 'heartAbyss', 'thunderPlate', 'corpseLord', 'gravedigger', 'quakeStep', 'frostbite'],
    origins: ['wanderer', 'runeling'],
  };
  G.UNLOCKS = [
    { id: 'o_hunter', kind: 'origins', key: 'hunter', cost: 25, name: '起源：鎖鏈獵手' },
    { id: 'o_alchemist', kind: 'origins', key: 'alchemist', cost: 30, name: '起源：煉毒師' },
    { id: 'o_warden', kind: 'origins', key: 'warden', cost: 35, name: '起源：守誓者' },
    { id: 'o_trickster', kind: 'origins', key: 'trickster', cost: 45, name: '起源：詭術師' },
    { id: 'o_shade', kind: 'origins', key: 'shade', cost: 50, name: '起源：影刃' },
    { id: 'c_swap', kind: 'cores', key: 'swap', cost: 15, name: '核心符文：換位' },
    { id: 'c_beam', kind: 'cores', key: 'beam', cost: 15, name: '核心符文：光束' },
    { id: 'c_ricochet', kind: 'cores', key: 'ricochet', cost: 15, name: '核心符文：彈射' },
    { id: 'c_guard', kind: 'cores', key: 'guard', cost: 12, name: '核心符文：守勢' },
    { id: 'c_decoy', kind: 'cores', key: 'decoy', cost: 15, name: '核心符文：誘餌' },
    { id: 'c_vortex', kind: 'cores', key: 'vortex', cost: 20, name: '核心符文：漩渦' },
    { id: 'c_meteor', kind: 'cores', key: 'meteor', cost: 20, name: '核心符文：隕石' },
    { id: 'c_twist', kind: 'cores', key: 'twist', cost: 20, name: '核心符文：扭轉' },
    { id: 'c_detonate', kind: 'cores', key: 'detonate', cost: 20, name: '核心符文：引爆' },
    { id: 'c_rift', kind: 'cores', key: 'rift', cost: 20, name: '核心符文：裂隙' },
    { id: 'c_charm', kind: 'cores', key: 'charm', cost: 25, name: '核心符文：蠱惑' },
    { id: 's_mark', kind: 'supports', key: 'mark', cost: 12, name: '支援符文：獵印' },
    { id: 's_leech', kind: 'supports', key: 'leech', cost: 12, name: '支援符文：汲取' },
    { id: 's_sunder', kind: 'supports', key: 'sunder', cost: 12, name: '支援符文：破甲' },
    { id: 's_slick', kind: 'supports', key: 'slick', cost: 15, name: '支援符文：油膩' },
    { id: 's_mirror', kind: 'supports', key: 'mirror', cost: 15, name: '支援符文：鏡射' },
    { id: 's_sacrifice', kind: 'supports', key: 'sacrifice', cost: 15, name: '支援符文：獻祭' },
    { id: 's_burst', kind: 'supports', key: 'burst', cost: 18, name: '支援符文：爆裂' },
    { id: 's_void', kind: 'supports', key: 'void', cost: 18, name: '支援符文：虛空' },
    { id: 's_siphon', kind: 'supports', key: 'siphon', cost: 18, name: '支援符文：汲能' },
    { id: 's_echo', kind: 'supports', key: 'echo', cost: 25, name: '支援符文：回響' },
    { id: 'l_voidWalk', kind: 'legends', key: 'voidWalk', cost: 20, name: '傳奇：虛空行者' },
    { id: 'l_mirror', kind: 'legends', key: 'mirror', cost: 20, name: '傳奇：混亂之鏡' },
    { id: 'l_gravity', kind: 'legends', key: 'gravity', cost: 20, name: '傳奇：引力之錘' },
    { id: 'l_bloodPact', kind: 'legends', key: 'bloodPact', cost: 20, name: '傳奇：血契匕首' },
    { id: 'l_prism', kind: 'legends', key: 'prism', cost: 20, name: '傳奇：稜鏡法杖' },
    { id: 'l_conductor', kind: 'legends', key: 'conductor', cost: 20, name: '傳奇：導雷長矛' },
    { id: 'l_plagueCrown', kind: 'legends', key: 'plagueCrown', cost: 20, name: '傳奇：瘟疫之冠' },
    { id: 'l_twinRune', kind: 'legends', key: 'twinRune', cost: 25, name: '傳奇：雙子符印' },
    { id: 'l_puppeteer', kind: 'legends', key: 'puppeteer', cost: 20, name: '傳奇：傀儡師之線' },
    { id: 'l_tempestRing', kind: 'legends', key: 'tempestRing', cost: 20, name: '傳奇：風暴之眼' },
    { id: 'l_chrono', kind: 'legends', key: 'chrono', cost: 25, name: '傳奇：時之裂隙' },
    { id: 'c_quagmire', kind: 'cores', key: 'quagmire', cost: 15, name: '核心符文：泥淖' },
    { id: 'c_stasis', kind: 'cores', key: 'stasis', cost: 20, name: '核心符文：時滯' },
    { id: 'c_gravityWell', kind: 'cores', key: 'gravityWell', cost: 22, name: '核心符文：引力井' },
    { id: 'c_tether', kind: 'cores', key: 'tether', cost: 22, name: '核心符文：鎖魂' },
    { id: 'c_curse', kind: 'cores', key: 'curse', cost: 18, name: '核心符文：凋零詛咒' },
    { id: 's_ruin', kind: 'supports', key: 'ruin', cost: 15, name: '支援符文：毀滅' },
    { id: 's_knockdown', kind: 'supports', key: 'knockdown', cost: 15, name: '支援符文：擊倒' },
    { id: 's_contagion', kind: 'supports', key: 'contagion', cost: 18, name: '支援符文：傳染' },
    { id: 's_expose', kind: 'supports', key: 'expose', cost: 18, name: '支援符文：曝露' },
    { id: 's_grave', kind: 'supports', key: 'grave', cost: 18, name: '支援符文：墳爆' },
    { id: 'l_seerHood', kind: 'legends', key: 'seerHood', cost: 20, name: '傳奇：先知兜帽' },
    { id: 'l_lichCrown', kind: 'legends', key: 'lichCrown', cost: 22, name: '傳奇：巫妖之冠' },
    { id: 'l_stormGrip', kind: 'legends', key: 'stormGrip', cost: 20, name: '傳奇：雷握' },
    { id: 'l_abyssStep', kind: 'legends', key: 'abyssStep', cost: 20, name: '傳奇：深淵之踵' },
    { id: 'l_butcher', kind: 'legends', key: 'butcher', cost: 22, name: '傳奇：屠夫巨刃' },
    { id: 'l_voidHeart', kind: 'legends', key: 'voidHeart', cost: 20, name: '傳奇：虛無之核' },
    { id: 'l_bloodOath', kind: 'legends', key: 'bloodOath', cost: 25, name: '傳奇：血誓之戒' },
    { id: 'l_fateChain', kind: 'legends', key: 'fateChain', cost: 22, name: '傳奇：命運鎖鏈' },
    { id: 'p_stash', kind: 'perks', key: 'mats', cost: 30, name: '拾荒者的行囊：開局獲得一份基礎通貨' },
    { id: 'p_undo', kind: 'perks', key: 'undo', cost: 40, name: '時之刻印：每層基礎回溯 +1' },
    { id: 'p_flask', kind: 'perks', key: 'flask', cost: 30, name: '藥師之誓：開局血瓶 +1' },
    { id: 'p_bag', kind: 'perks', key: 'socket', cost: 35, name: '刻印之手：起始技能石板 +1 插槽' },
  ];

  G.RARITY = ['普通', '魔法', '稀有', '傳奇'];
  G.RCOL = ['#cfc8bb', '#7896ff', '#f2d256', '#ff8c2e'];
  G.GEAR_SLOTS = ['weapon', 'helm', 'armor', 'gloves', 'boots', 'amulet', 'ring1', 'ring2'];
  G.SLOT_NAMES = { weapon: '武器', armor: '護甲', helm: '頭盔', gloves: '手套', boots: '靴子', amulet: '護符', ring: '戒指', ring1: '戒指', ring2: '戒指', tablet: '技能石板', support: '支援符文', mat: '通貨' };
  G.RARITY = ['普通', '魔法', '稀有', '傳奇'];
  G.MAX_AFFIX = [0, 2, 4, 2];
  G.RARE_A = ['血月', '灰燼', '亡誓', '深淵', '寂靜', '裂魂', '暮光', '冥河', '鐵棘', '碎星', '霜歌', '黑曜', '古王', '餓狼', '殘燭', '無名', '瘴沼', '熔心', '雷殛', '虛像'];
  G.RARE_NAME = ['屠戮者', '食骨者', '哀嚎者', '剝皮者', '守墓人', '飢餓者', '無眠者', '腐心者', '拷問者', '低語者', '血誓者', '碎顱者'];
  G.RARE_B = ['之牙', '之誓', '之握', '之眼', '之冠', '之心', '之痕', '之歌', '之怒', '之環', '之影', '之息', '之鏈', '之鑰'];
})();
