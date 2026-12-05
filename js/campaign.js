'use strict';
// 故事模式（戰役）：四幕、十六個大型區域、四場首領戰、三座營地。
// 世界觀：
//  ・地表是灰燼王國。灰燼教團的大教堂蓋在「傷口」——深淵——之上。
//  ・七百年前，初代宗主與深淵底部的「吞名者」立約：每年餵它一個名字，它就沉睡。刻印，就是宗主自己的心臟碎片。
//  ・教團說那是「封印」。其實那只是餵食。第七百枚刻印是契約的最後一環：
//    教團想用你續約，聖歌團想用你喚醒它，流亡者想用你打開古代鍛造者留下的「上行之門」，而你——只想知道自己是誰。
//  ・深淵一層一層是被吞沒的歷史：初代王國的墓穴、沉沒的下城區、鍛造者的熔爐、教團的舊神殿、名字之海。
(function () {
  // ================================================================ acts & zones
  G.ACTS = [
    { n: 1, name: '墜落', sub: '第一幕', hub: 'hut', desc: '你被丟進深淵。在墓穴與沉沒的街道之間，有人守著所有祭品的墳。' },
    { n: 2, name: '燼火', sub: '第二幕', hub: 'camp', desc: '流亡者的營火在熔爐與冰之間燃燒。教團的白燈越來越近。' },
    { n: 3, name: '低語', sub: '第三幕', hub: 'camp', desc: '教團的舊神殿、聖歌團的林地、映出過去的湖。真相開始說話。' },
    { n: 4, name: '名字之海', sub: '第四幕', hub: 'edge', desc: '深淵的最底層。七百個名字在黑暗裡翻湧。你必須選擇。' },
  ];
  const Z = (id, o) => Object.assign({ id, size: [70, 48], rooms: [16, 20] }, o);
  G.ZONES = {
    // ---------------------------------------------------------------- act I
    well: Z('well', { act: 1, depth: 1, biome: 'crypt', name: '墜落之井', size: [56, 40], rooms: [11, 14],
      intro: '你被丟下來的時候，上面的人在唱歌。',
      goal: { text: '找到離開井底的路。', done: (st) => G.hasF(st, 'wellOut') },
      place: [
        { t: 'npc', npc: 'prisoner', scene: 'prisoner', at: 'near' },
        { t: 'note', id: 'n_well1', at: 'any' }, { t: 'note', id: 'n_well2', at: 'any' }, { t: 'note', id: 'n_well3', at: 'far' },
        { t: 'item', id: 'q_lantern', name: '守夜人的提燈', flag: 'wellOut', at: 'landmark', guard: ['ghoul', 'ghoul', 'archer'], text: '一盞還有餘溫的提燈。燈座上刻著：「若你還活著，跟著燈光走。——守夜人」' },
      ] }),
    graves: Z('graves', { act: 1, depth: 2, biome: 'crypt', name: '無名墓群',
      intro: '每一座墳都沒有名字。只有一個數字。',
      goal: { text: '從骨堂取回守夜人的「名冊」。', done: (st) => G.hasF(st, 'register') },
      place: [
        { t: 'npc', npc: 'lis', scene: 'lis', at: 'any' },
        { t: 'foe', type: 'revenant', name: '掘墓者・葛利', elites: ['shielded', 'necromantic', 'regen'], flag: 'gravedigger', at: 'landmark' },
        { t: 'item', id: 'q_register', name: '名冊', flag: 'register', at: 'landmark', text: '一本被翻爛的名冊。前面幾百頁的名字都被塗黑了——只剩下數字。最後一頁是空的，標題寫著：「第七百號」。' },
        { t: 'note', id: 'n_graves1', at: 'any' }, { t: 'note', id: 'n_graves2', at: 'any' }, { t: 'note', id: 'n_graves3', at: 'far' },
        { t: 'side', pool: ['ghostchild', 'oracle'] },
      ] }),
    drowned: Z('drowned', { act: 1, depth: 3, biome: 'mire', name: '沉沒的下城區',
      intro: '這裡曾經是一座城市。教團把它沉進了深淵，連同裡面的人。',
      goal: { text: '找到被困在沉沒街道裡的鐵匠沃格。', done: (st) => G.hasF(st, 'vorgSaved') },
      place: [
        { t: 'npc', npc: 'vorg', scene: 'vorgRescue', at: 'landmark', guard: ['toad', 'leech', 'slime', 'bloater'] },
        { t: 'note', id: 'n_drown1', at: 'any' }, { t: 'note', id: 'n_drown2', at: 'any' }, { t: 'note', id: 'n_drown3', at: 'far' },
        { t: 'side', pool: ['initiate', 'deserter'] },
      ] }),
    bells: Z('bells', { act: 1, depth: 4, biome: 'crypt', name: '沉鐘禮拜堂',
      intro: '三口古鐘懸在黑暗裡。傳說它們一起響起時，王座的門才會打開。',
      goal: { text: '敲響禮拜堂的三口古鐘（{bells}/3）。', done: (st) => (st.story.bells || 0) >= 3 },
      place: [
        { t: 'obj', type: 'bell', at: 'far' }, { t: 'obj', type: 'bell', at: 'any' }, { t: 'obj', type: 'bell', at: 'landmark' },
        { t: 'npc', npc: 'prophet', scene: 'prophet', at: 'any' },
        { t: 'note', id: 'n_bells1', at: 'any' }, { t: 'note', id: 'n_bells2', at: 'far' },
        { t: 'side', pool: ['hollow', 'ghostchild'] },
      ] }),
    regent: Z('regent', { act: 1, depth: 5, biome: 'crypt', name: '骨冠王座', boss: 'regent', intro: '王座上的東西，三百年前也曾是一個祭品。' }),
    // ---------------------------------------------------------------- act II
    forge: Z('forge', { act: 2, depth: 6, biome: 'forge', name: '熔爐外環',
      intro: '古代鍛造者的熔爐還在燒。沒有人添柴，火卻從來沒有熄過。',
      goal: { text: '為營火取回三顆熔爐之心（{cores}/3）。', done: (st) => (st.story.cores || 0) >= 3 },
      place: [
        { t: 'item', id: 'q_core', name: '熔爐之心', count: 'cores', at: 'far', guard: ['imp', 'golem'], text: '一顆還在跳動的熔岩核心。握在手裡，像握著一顆心臟。' },
        { t: 'item', id: 'q_core', name: '熔爐之心', count: 'cores', at: 'landmark', guard: ['imp', 'imp', 'mortar'], text: '又一顆熔爐之心。它的溫度讓你想起地面上的夏天。' },
        { t: 'item', id: 'q_core', name: '熔爐之心', count: 'cores', at: 'any', guard: ['golem', 'charger'], text: '最後一顆熔爐之心。整座熔爐好像嘆了一口氣。' },
        { t: 'npc', npc: 'ilma', scene: 'ilma', at: 'landmark' },
        { t: 'note', id: 'n_forge1', at: 'any' }, { t: 'note', id: 'n_forge2', at: 'any' },
        { t: 'side', pool: ['zealotw', 'oracle'] },
      ] }),
    ice: Z('ice', { act: 2, depth: 7, biome: 'glacier', name: '冰封水道',
      intro: '冰面下封著一整支教團的隊伍。他們還保持著行軍的姿勢。',
      goal: { text: '找到冰道深處的白燈。', done: (st) => G.hasF(st, 'metSeran') },
      place: [
        { t: 'npc', npc: 'seran', scene: 'seran', at: 'landmark', flagOnDone: 'metSeran' },
        { t: 'note', id: 'n_ice1', at: 'any' }, { t: 'note', id: 'n_ice2', at: 'far' },
        { t: 'side', pool: ['deserter', 'hollow'] },
      ] }),
    outpost: Z('outpost', { act: 2, depth: 8, biome: 'storm', name: '灰燼哨所',
      intro: '教團在深淵裡蓋了一座哨所。牆上掛著燒焦的流亡者旗幟。',
      goal: { text: '擊敗哨所指揮官布蘭德。', done: (st) => G.hasF(st, 'brandDown') },
      place: [
        { t: 'npc', npc: 'cells', scene: 'cells', at: 'any' },
        { t: 'foe', type: 'brandFoe', name: '指揮官布蘭德', sid: 'brand', elites: ['commander', 'shielded'], flag: 'brandDown', at: 'landmark', guard: ['zealot', 'zealot', 'hound', 'knight'] },
        { t: 'note', id: 'n_outpost1', at: 'any' }, { t: 'note', id: 'n_outpost2', at: 'far' },
        { t: 'side', pool: ['zealotw'] },
      ] }),
    heart: Z('heart', { act: 2, depth: 9, biome: 'forge', name: '熔心',
      intro: '熔爐的最深處，有一座被熔岩包圍的巨大升降機。它已經三百年沒有動過了。',
      goal: { text: '取回上行之門的齒輪。', done: (st) => G.hasF(st, 'gear') },
      place: [
        { t: 'item', id: 'q_gear', name: '上行之門的齒輪', flag: 'gear', at: 'landmark', guard: ['golem', 'golem', 'imp', 'mortar'], text: '一個比你還高的黃銅齒輪，齒上刻著鍛造者的文字：「給下一個想回家的人。」' },
        { t: 'note', id: 'n_heart1', at: 'any' }, { t: 'note', id: 'n_heart2', at: 'far' },
        { t: 'side', pool: ['oracle', 'initiate'] },
      ] }),
    colossus: Z('colossus', { act: 2, depth: 10, biome: 'forge', name: '熔岩巨像之巢', boss: 'colossus', intro: '鍛造者造了它來守護升降機。現在，它只守護自己。' }),
    // ---------------------------------------------------------------- act III
    fungal: Z('fungal', { act: 3, depth: 11, biome: 'fungal', name: '低語菌林',
      intro: '蘑菇在黑暗中發光，像無數隻眼睛。它們會跟著你轉。',
      goal: { text: '找到盲眼占卜師，問出「異化」的祕密。', done: (st) => G.hasF(st, 'oracleMet') },
      place: [
        { t: 'npc', npc: 'oracle', scene: 'oracleMain', at: 'landmark', guard: ['sporeling', 'host', 'spinner'] },
        { t: 'note', id: 'n_fungal1', at: 'any' }, { t: 'note', id: 'n_fungal2', at: 'far' },
        { t: 'side', pool: ['initiate', 'ghostchild'] },
      ] }),
    temple: Z('temple', { act: 3, depth: 12, biome: 'storm', name: '雷霆舊神殿',
      intro: '這是教團最早的神殿。七百年前，它還在地面上。',
      goal: { text: '在神殿深處找到初代宗主的日記。', done: (st) => G.hasF(st, 'diary') },
      place: [
        { t: 'item', id: 'q_diary', name: '初代宗主的日記', flag: 'diary', at: 'landmark', guard: ['totem', 'caller', 'knight'], text: '日記的最後一頁：「我把自己的心臟分成七百份。每一份帶走一個名字，它就再睡一年。七百年後，願我的子孫比我勇敢。」' },
        { t: 'npc', npc: 'seran', scene: 'hunt', at: 'any', when: (st) => G.huntedByOrder(st) },
        { t: 'note', id: 'n_temple1', at: 'any' }, { t: 'note', id: 'n_temple2', at: 'any' }, { t: 'note', id: 'n_temple3', at: 'far' },
      ] }),
    chapel: Z('chapel', { act: 3, depth: 13, biome: 'fungal', name: '聖歌堂',
      intro: '你聽見了合唱。這一次，聲音是從你的刻印裡傳出來的。',
      goal: { text: '走進聖歌堂的中心，面對無面先知。', done: (st) => G.hasF(st, 'chapelDone') },
      place: [
        { t: 'npc', npc: 'prophet', scene: 'chapel', at: 'landmark', guard: ['chorister', 'chorister', 'cultist'] },
        { t: 'note', id: 'n_chapel1', at: 'any' }, { t: 'note', id: 'n_chapel2', at: 'far' },
        { t: 'side', pool: ['hollow', 'deserter'] },
      ] }),
    lake: Z('lake', { act: 3, depth: 14, biome: 'glacier', name: '記憶之湖',
      intro: '湖面平得像鏡子。你在水裡看見的倒影，比你年輕。',
      goal: { text: '找到湖心的記憶之鏡。', done: (st) => G.hasF(st, 'mirrorSeen') },
      place: [
        { t: 'npc', npc: 'mirror', scene: 'mirror', at: 'landmark', flagOnDone: 'mirrorSeen' },
        { t: 'note', id: 'n_lake1', at: 'any' }, { t: 'note', id: 'n_lake2', at: 'far' },
        { t: 'side', pool: ['ghostchild', 'oracle'] },
      ] }),
    tempest: Z('tempest', { act: 3, depth: 15, biome: 'storm', name: '雷霆典獄', boss: 'tempest', intro: '教團把第一批反對契約的人關在這裡。典獄長到現在還在執勤。' }),
    // ---------------------------------------------------------------- act IV
    rift: Z('rift', { act: 4, depth: 16, biome: 'void', name: '虛空裂隙',
      intro: '地板在你腳下消失又出現。這裡的空間記不住自己的形狀。',
      goal: { text: '穿過裂隙，找到名字之海的入口。', done: (st) => G.hasF(st, 'riftCrossed') },
      place: [
        { t: 'item', id: 'q_shard', name: '裂隙之鑰', flag: 'riftCrossed', at: 'landmark', guard: ['voidwalker', 'doppel', 'stalker'], text: '一塊不斷改變形狀的碎片。當你握住它，周圍的空間安靜了下來。' },
        { t: 'note', id: 'n_rift1', at: 'any' }, { t: 'note', id: 'n_rift2', at: 'far' },
        { t: 'side', pool: ['hollow'] },
      ] }),
    names: Z('names', { act: 4, depth: 17, biome: 'void', name: '名字之海',
      intro: '黑色的海浪拍打著岸邊。每一道浪裡，都有人在喊一個名字。',
      goal: { text: '在名字之海裡尋找屬於你的東西。', done: (st) => G.hasF(st, 'seaDone') },
      place: [
        { t: 'npc', npc: 'sea', scene: 'sea', at: 'landmark', flagOnDone: 'seaDone' },
        { t: 'note', id: 'n_names1', at: 'any' }, { t: 'note', id: 'n_names2', at: 'any' },
        { t: 'side', pool: ['ghostchild', 'hollow'] },
      ] }),
    stand: Z('stand', { act: 4, depth: 18, biome: 'crypt', name: '最後的營火',
      intro: '所有勢力都下來了。每個人都在等你。',
      goal: { text: '在最後的營火前，面對你一路上做過的選擇。', done: (st) => G.hasF(st, 'reckoning') },
      place: [
        { t: 'npc', npc: 'kaen', scene: 'reckoning', at: 'landmark', flagOnDone: 'reckoning' },
        { t: 'note', id: 'n_stand1', at: 'any' },
      ] }),
    gate: Z('gate', { act: 4, depth: 19, biome: 'void', name: '誓約之門',
      intro: '四扇門立在深淵的崖邊。最底下，有什麼東西在呼吸。',
      goal: { text: '選擇你要走過的門。', done: (st) => !!st.story.path },
      place: [{ t: 'npc', npc: 'gate', scene: 'gate', at: 'landmark' }, { t: 'note', id: 'n_gate1', at: 'any' }] }),
    eye: Z('eye', { act: 4, depth: 20, biome: 'void', name: '深淵之眼', boss: 'eye', final: 1, intro: '它醒著。它一直都醒著。' }),
  };
  G.ZONE_ORDER = ['well', 'graves', 'drowned', 'bells', 'regent', 'forge', 'ice', 'outpost', 'heart', 'colossus', 'fungal', 'temple', 'chapel', 'lake', 'tempest', 'rift', 'names', 'stand', 'gate', 'eye'];

  // ================================================================ feature unlocks (the world teaches you its systems)
  G.FEATURES = {
    workshop: { name: '工坊', how: '在沉沒的下城區救出鐵匠沃格。', desc: '用通貨淬鍊、磨礪、增幅、融合你的裝備。' },
    ascend: { name: '昇華', how: '擊敗骨冠領主，聽完上一位鑰匙的遺言。', desc: '刻印開始回應你：用首領的力量點亮昇華樹。' },
    inscribe: { name: '銘刻', how: '在灰燼哨所奪取教團的銘刻術。', desc: '萃取詞綴封存成銘文，刻到任何裝備上。' },
    prism: { name: '異化', how: '在低語菌林找到盲眼占卜師。', desc: '用異化稜鏡把核心符文變成它的變體。' },
    corrupt: { name: '腐化', how: '在聖歌堂面對無面先知。', desc: '以腐化之血賭上一件物品的命運。' },
  };
  G.featureOn = (st, k) => !st || st.mode !== 'story' || !!(st.story && st.story.unlocked && st.story.unlocked[k]);
  G.unlockFeature = function (st, k) {
    const s = st.story;
    if (!s || s.unlocked[k]) return;
    s.unlocked[k] = 1;
    G.jot(st, `解鎖：${G.FEATURES[k].name}——${G.FEATURES[k].desc}`);
    G.log(st, `解鎖了「${G.FEATURES[k].name}」！`, 'good');
    G.emit('unlockfeat', { k });
  };

  // ================================================================ lore notes (the world, in its own words)
  G.NOTES = {
    n_well1: { title: '刻在井壁上的字', text: '第六百一十二號到此一遊。\n\n底下有光。不要相信光。' },
    n_well2: { title: '燒焦的祈禱文', text: '灰燼之主啊，請收下這個名字，讓深淵再睡一年。\n\n（紙的背面，有人用指甲刮出歪斜的字：「他們連我的名字都沒有念。」）' },
    n_well3: { title: '守夜人的路標', text: '往東。跟著石頭上的燈油記號。\n\n如果你看見這個，代表你還沒被吃掉。很好。——E' },
    n_graves1: { title: '墓碑：第五百號', text: '「第五百號。他唱歌很難聽。」\n\n墓碑底下堆著幾十顆被磨圓的小石頭，像是有人每年都來放一顆。' },
    n_graves2: { title: '掘墓者的帳本', text: '本月收屍：十一具。其中刻印者一具，已依規矩拆下刻印上繳。\n\n註：刻印者的屍體不會腐爛，不會發臭。只是會一直睜著眼睛。' },
    n_graves3: { title: '孩子的塗鴉', text: '牆上用木炭畫著一家人：一個大人、一個小孩、一隻狗。\n\n大人的臉被反覆塗黑了很多次，像是畫的人一直想不起來那張臉長什麼樣子。' },
    n_drown1: { title: '下城區佈告（泡爛了）', text: '……為淨化瘟疫，下城區將於第三鐘封閉。所有居民請留在家中，等候灰燼的恩典……\n\n（佈告下方，有人寫著：「他們封的不是瘟疫，是我們。」）' },
    n_drown2: { title: '藥師的處方', text: '退燒：柳樹皮、薰衣草。\n止咳：蜂蜜、百里香。\n\n瘟疫：沒有藥。不是因為治不好——是因為教團封了乾淨的井。' },
    n_drown3: { title: '漂流的信', text: '親愛的瑪莎：\n\n水淹到二樓了。我把妳的布娃娃放在最高的櫃子上。如果妳回來，記得——\n\n（後面被水沖掉了。）' },
    n_bells1: { title: '禮拜堂的鐘銘', text: '第一口鐘為生者而鳴。\n第二口鐘為死者而鳴。\n第三口鐘為那些不知道自己是生是死的人而鳴。' },
    n_bells2: { title: '骨冠領主的詔書', text: '朕乃第一百號，奉灰燼之命鎮守此門。\n\n朕已忘記朕的名字。但朕記得朕的職責。朕記得。朕記得。朕記得。' },
    n_forge1: { title: '鍛造者的工作日誌', text: '第三千一百二十天。升降機的齒輪又裂了。地面上的人說我們是異端，因為我們想回去。\n\n我們只是想看看太陽。' },
    n_forge2: { title: '熔爐規章', text: '一、火不可熄。\n二、火不可熄。\n三、若火熄滅，請記得我們曾經在這裡。' },
    n_ice1: { title: '凍結的行軍令', text: '灰燼第三聯隊：下行至冰道，清剿流亡者營地。\n\n（命令下面，是一行顫抖的字：「冰開始往上長了。我們動不了。主啊，祢在看嗎？」）' },
    n_ice2: { title: '冰中的信', text: '致審判官瑟蘭：\n\n妳姊姊的事，我很遺憾。但規矩就是規矩。名額不能空著。\n\n——宗主' },
    n_outpost1: { title: '哨所值勤表', text: '今日處決：流亡者三名。\n今日招降：零。\n備註：布蘭德指揮官要求加倍燈油。他說黑暗裡有東西在看他。' },
    n_outpost2: { title: '教團的銘刻手冊', text: '萃取：以針刺入物品的「詞」，把它的力量封進灰燼。\n銘刻：以墨將灰燼寫回任何器物之上。\n\n此術源自刻印本身。刻印，就是第一個銘文。' },
    n_heart1: { title: '升降機的銘牌', text: '鍛造者之梯\n載重：一百人\n目的地：家\n\n（銘牌上有幾百道刻痕，每一道都是一個沒能上去的人。）' },
    n_heart2: { title: '伊爾瑪的遺言', text: '如果有人找到這裡——齒輪在巨像的肚子底下。我們造它來守門，結果它把門也吃了。\n\n對不起。告訴大家，對不起。' },
    n_fungal1: { title: '聖歌團的入會誓詞', text: '我放下我的名字。\n我放下我的恐懼。\n我放下我的嘴，讓祂用它說話。' },
    n_fungal2: { title: '蘑菇上的刻痕', text: '有人在每一朵發光的蘑菇上都刻了同一個字：「逃」。\n\n刻痕越往裡面越淺，到最後幾朵，只剩下一道指甲的劃痕。' },
    n_temple1: { title: '神殿的奠基石', text: '此神殿奉獻給風暴之主。\n願祂的雷霆守護地上的王國。\n——初代宗主・阿斯蘭，立於深淵開裂之年' },
    n_temple2: { title: '被撕掉的經文', text: '……傷口不可封，只可餵。每年一名，以心為印，以名為食。後世當稱之為「封印」，以免百姓恐懼……' },
    n_temple3: { title: '典獄長的鑰匙圈', text: '鑰匙圈上掛著三百多把鑰匙，每一把上都刻著一個名字。\n\n只有一把沒有名字。它比其他的都新。' },
    n_chapel1: { title: '聖歌譜', text: '第一聲部：讓祂醒來。\n第二聲部：讓祂吃飽。\n第三聲部：（空白——「由容器演唱」）' },
    n_chapel2: { title: '信徒的懺悔', text: '我以為醒來的神會愛我們。\n可是我在夢裡看見了祂的眼睛。祂不愛任何東西。祂只是好餓、好餓、好餓。' },
    n_lake1: { title: '湖邊的鞋', text: '一雙小小的鞋，整整齊齊地擺在湖邊，鞋尖朝著水。\n\n旁邊的石頭上寫著：「媽媽，我先去找妳。」' },
    n_lake2: { title: '鏡匠的筆記', text: '這面湖會映出你忘記的東西。\n大多數人看完之後，會選擇再忘一次。' },
    n_rift1: { title: '漂浮的書頁', text: '書頁在空中慢慢旋轉，上面的字一直在改變。你看了三次，三次都是不同的故事——每一個的主角，都是你。' },
    n_rift2: { title: '某個刻印者的最後一筆', text: '我數到了七百。\n剩下的路，交給第七百號吧。\n希望他記得自己的名字。' },
    n_names1: { title: '浪上的字', text: '黑色的浪退去時，沙灘上留下一行字：\n\n「艾琳、托馬斯、無名、無名、無名、葛溫、無名……」\n\n浪又打上來，把它們全部帶走。' },
    n_names2: { title: '吞名者的低語', text: '我不恨你們。\n我只是記得你們。\n記得太多了。太多了。太重了。' },
    n_stand1: { title: '營火旁的木牌', text: '一塊插在地上的木牌，上面寫著每一個下到這裡的人的名字。\n\n最底下有一個空位。旁邊有人用炭寫了個問號。' },
    n_gate1: { title: '門前的石碑', text: '過此門者，名不可回。\n\n（石碑下方，有一行很新的字：「除非你自己帶著它。」）' },
  };

  // ================================================================ hubs (handcrafted)
  G.HUBS = {
    hut: { name: '守夜人小屋', biome: 'crypt', map: [
      '##############################',
      '#,,,,,,,#.......#,,,,,,,,,,,,#',
      '#,+,+,+,#.......#,,+,,+,,+,,,#',
      '#,,,,,,,#...F...#,,,,,,,,,,,,#',
      '#,+,+,+,##.....##,,+,,+,,+,,,#',
      '#,,,,,,,,,..1...,,,,,,,,,,,,,#',
      '#,,,,,,,,,......,,,,,,,,2,,,,#',
      '#,+,+,+,,,..b.b.,,,,,,,,,,,,,#',
      '#,,,,,,,,,......,,,,,,,,,,,,,#',
      '#######,,,,.A.M.,,,,,,,,######',
      '#~~~~~#,,,,......,,,,,,,#....#',
      '#~~~~~#,,,,,.@.,,,,,,,,,#.W..#',
      '#~~~~~,,,,,,,,,,,,,,,,,,,..S.#',
      '##############################'],
      npcs: { 1: 'edwin', 2: 'prisoner2' } },
    camp: { name: '燼火營地', biome: 'forge', map: [
      '##################################',
      '#................................#',
      '#..####....,,,,,,,,....####......#',
      '#..#..#....,,,,,,,,....#..#..F...#',
      '#..#..#....,,,b,,,,....#..#......#',
      '#..##.#....,,,,,,,,....#.##......#',
      '#..........,,,1,,,,..............#',
      '#......2...,,,,,,,,.....3........#',
      '#..........,,,b,,,,..............#',
      '#..####...........A......####....#',
      '#..#..#.....M.........S..#..#.4..#',
      '#..#..#..................#..#....#',
      '#..##.#.........@........##.#..W.#',
      '#................................#',
      '##################################'],
      npcs: { 1: 'kaen', 2: 'lis', 3: 'vorg', 4: 'sprout' } },
    ruins: { name: '燼火營地的廢墟', biome: 'forge', map: [
      '##################################',
      '#....::..........................#',
      '#..#..#....::::::::....#..#......#',
      '#..#..#....::::::::....#..#......#',
      '#..#.......:::b::::.......#......#',
      '#..#..#....::::::::....#..#......#',
      '#..........::::::::..............#',
      '#..........::::::::.....3........#',
      '#..........:::1::::..............#',
      '#..#..#...........A......#..#....#',
      '#..#........M.........S..#.......#',
      '#..#..#..................#..#....#',
      '#.....#.........@........#..#..W.#',
      '#................................#',
      '##################################'],
      npcs: { 1: 'ashes', 3: 'vorg' } },
    edge: { name: '深淵邊緣', biome: 'void', map: [
      '#############################',
      '#XXXXXXXXXXXXXXXXXXXXXXXXXXX#',
      '#XXXXXXXXX.........XXXXXXXXX#',
      '#XXXXX.......b.b.......XXXXX#',
      '#XXX.......1.....2.......XXX#',
      '#XX........................X#',
      '#X.....A.......F.......S...X#',
      '#X.........................X#',
      '#X....M.......@.......3....X#',
      '#XX.......................XX#',
      '#XXXX.........W.........XXXX#',
      '#XXXXXXXX...........XXXXXXXX#',
      '#############################'],
      npcs: { 1: 'kaen', 2: 'lis', 3: 'vorg' } },
  };

  // ================================================================ state helpers
  G.huntedByOrder = (st) => { const s = st.story; return (s.rep.order <= -2 || G.hasF(st, 'attackedSeran') || st.boons.indexOf('pact_fallen') >= 0) && G.alive(st, 'seran') && !G.hasF(st, 'seranTurned') && st.boons.indexOf('pact_order') < 0 && !s.done.hunt; };
  G.zoneGoalText = function (st, z) {
    if (!z || !z.goal) return z && z.boss ? `擊敗${(G.BOSSES[z.boss] || {}).name || '首領'}。` : '';
    return z.goal.text.replace('{bells}', st.story.bells || 0).replace('{cores}', st.story.cores || 0);
  };
  G.zoneDone = (st, id) => { const z = G.ZONES[id]; if (!z) return false; if (z.boss) return !!st.story.bossDone[id]; return z.goal.done(st); };
  G.zoneOpen = function (st, id) {
    const i = G.ZONE_ORDER.indexOf(id);
    if (i <= 0) return true;
    return G.zoneDone(st, G.ZONE_ORDER[i - 1]) || !!st.story.visited[id];
  };
  G.campAct = (st) => G.ZONES[st.story.zone] ? G.ZONES[st.story.zone].act : (st.story.hubAct || 1);
  G.hubFor = function (st, act) {
    const a = G.ACTS[act - 1];
    if (a.hub === 'camp' && (G.hasF(st, 'betrayCamp') || G.hasF(st, 'massacre'))) return 'ruins';
    return a.hub;
  };
  G.campRefreshObjective = function (st) {
    const s = st.story;
    if (s.inHub) { const nx = G.ZONE_ORDER.find((id) => !G.zoneDone(st, id) && G.zoneOpen(st, id)); s.obj = nx ? `前往「${G.ZONES[nx].name}」：${G.zoneGoalText(st, G.ZONES[nx])}` : '一切都結束了。'; return; }
    const z = G.ZONES[s.zone];
    if (!z) return;
    s.obj = G.zoneDone(st, z.id) ? (z.boss ? '首領倒下了。走向階梯離開這裡。' : `完成了！走向階梯前往下一個區域（或用傳送石返回營地）。`) : G.zoneGoalText(st, z);
  };

  // ================================================================ entering places
  G.campEnterZone = function (st, id) {
    const s = st.story, z = G.ZONES[id];
    s.inHub = false; s.zone = id; s.hubAct = z.act;
    s.visited[id] = (s.visited[id] || 0) + 1;
    st.depth = z.depth; st.biome = z.biome; st.mutators = []; st.reward = null;
    st.stats.maxDepth = Math.max(st.stats.maxDepth, st.depth);
    st.lootBonus = Math.floor(st.depth / 4);
    st.genSalt = s.visited[id] * 131;
    st.fell = false; st.onStairs = false; st.momentum = 0; st.extraTurn = false; st.floorKills = 0;
    for (const t of st.inv.skills) if (t) t.cdLeft = 0;
    G.discover('biomes', st.biome);
    G.recalc(st);
    st.undo = G.floorUndo(st);
    G.genFloor(st);
    G.campRefreshObjective(st);
    G.log(st, `${G.ACTS[z.act - 1].sub}・${z.name}`, 'depth');
  };
  G.campEnterHub = function (st, act) {
    const s = st.story;
    s.inHub = true; s.hubAct = act || G.campAct(st); s.zone = null;
    const hid = G.hubFor(st, s.hubAct);
    s.hub = hid;
    if (hid === 'camp' || hid === 'ruins') G.sflag(st, 'knowsCamp');
    st.biome = G.HUBS[hid].biome; st.mutators = []; st.reward = null;
    st.onStairs = false; st.extraTurn = false;
    const P = G.P(st);
    P.burn = 0; P.poison = 0; P.bleed = 0; P.root = 0;
    G.heal(st, P, P.mhp); st.flask.charges = st.flask.max;
    for (const t of st.inv.skills) if (t) t.cdLeft = 0;
    G.recalc(st);
    G.genFloor(st);
    G.campRefreshObjective(st);
    G.log(st, `你回到了${G.HUBS[hid].name}。生命與血瓶都恢復了。`, 'depth');
  };
  G.genHub = function (st) {
    const s = st.story, H = G.HUBS[s.hub], rows = H.map;
    const W = rows[0].length, Hh = rows.length;
    const m = { w: W, h: Hh, t: new Uint8Array(W * Hh), tm: new Uint8Array(W * Hh), seen: new Uint8Array(W * Hh).fill(1), cl: new Uint8Array(W * Hh), ct: new Uint8Array(W * Hh), portals: [] };
    st.map = m;
    const T = G.T, P = G.P(st);
    const put = (x, y, t) => { m.t[y * W + x] = t; };
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const ch = rows[y][x] || '#';
      const t = ch === '#' || ch === '+' ? T.WALL : ch === ',' ? T.GRASS : ch === '~' ? T.WATER : ch === 'X' ? T.CHASM : T.FLOOR;
      put(x, y, t);
      if (ch === '@') { P.x = x; P.y = y; }
      else if (ch === 'b') G.mkObj(st, 'brazier', x, y);
      else if (ch === 'F') G.mkObj(st, 'fountain', x, y);
      else if (ch === 'M') G.mkObj(st, 'merchant', x, y, { stock: G.genStock(st) });
      else if (ch === 'A') G.mkObj(st, 'anvil', x, y);
      else if (ch === 'S') G.mkObj(st, 'altar', x, y);
      else if (ch === 'W') G.mkObj(st, 'waystone', x, y);
      else if (ch === ':') { put(x, y, T.FLOOR); G.setCloud(st, x, y, 0, 0); }
      else if (/[1-9]/.test(ch)) {
        const who = H.npcs[ch];
        const sc = G.hubScene(st, who);
        if (sc) G.mkObj(st, 'npc', x, y, { npc: G.HUB_NPC_LOOK[who] || who, scene: sc, persist: 1 });
      }
    }
    // ruins: smoke and ash
    if (s.hub === 'ruins') for (let i = 0; i < 40; i++) { const x = 2 + ((i * 7) % (W - 4)), y = 1 + ((i * 5) % (Hh - 2)); if (m.t[y * W + x] === T.FLOOR) m.t[y * W + x] = T.FIRE, m.tm[y * W + x] = 0; }
  };

  // ================================================================ zone content placement (called from genNormal)
  G.campPlace = function (st, R, spotFor) {
    const s = st.story, z = G.ZONES[s.zone];
    if (!z || !z.place) return;
    for (const p of z.place) {
      if (p.when && !p.when(st)) continue;
      if (p.t === 'npc') {
        if (s.done[p.scene] && !p.repeat) continue;
        const c = spotFor(p.at || 'any');
        if (!c) continue;
        G.mkObj(st, 'npc', c[0], c[1], { npc: p.npc, scene: p.scene, qmark: 1, flagOnDone: p.flagOnDone });
        if (p.guard) G.storySquad(st, c[0], c[1], p.guard, { minD: 2 }).forEach((e) => { e.awake = false; });
      } else if (p.t === 'note') {
        const c = spotFor(p.at || 'any');
        if (c) G.mkObj(st, 'note', c[0], c[1], { note: p.id, used: !!s.notes[p.id] });
      } else if (p.t === 'item') {
        if (p.flag && G.hasF(st, p.flag)) continue;
        if (p.count) { const have = s[p.count] || 0; const idx = z.place.filter((q) => q.count === p.count).indexOf(p); if (idx < have) continue; }
        const c = spotFor(p.at || 'any');
        if (!c) continue;
        st.ground.push({ x: c[0], y: c[1], item: { kind: 'quest', id: p.id, name: p.name, flag: p.flag, count: p.count, text: p.text, rarity: 3 } });
        if (p.guard) G.storySquad(st, c[0], c[1], p.guard, { minD: 2 }).forEach((e) => { e.awake = false; });
      } else if (p.t === 'foe') {
        if (p.flag && G.hasF(st, p.flag)) continue;
        const c = spotFor(p.at || 'far');
        if (!c) continue;
        const e = G.spawnFoe(st, p.type, c[0], c[1], { name: p.name, sid: p.sid, elite: p.elites || null });
        e.qflag = p.flag; e.awake = false; e.rare = p.name;
        if (p.guard) G.storySquad(st, c[0], c[1], p.guard, { minD: 2 }).forEach((g) => { g.awake = false; });
      } else if (p.t === 'obj') {
        const c = spotFor(p.at || 'any');
        if (c) G.mkObj(st, p.type, c[0], c[1], { quest: 1 });
      } else if (p.t === 'side') {
        if (!G.chance(R, 0.7)) continue;
        const pool = p.pool.filter((k) => !s.sideDone[k]);
        if (!pool.length) continue;
        const k = G.pick(R, pool);
        const c = spotFor('any');
        if (c) { G.mkObj(st, 'npc', c[0], c[1], { npc: G.SCENES[k].npc, scene: k }); s.sideDone[k] = 1; }
      }
    }
    // faction reprisals follow you through the campaign too
    if (z.act >= 2) {
      const hunts = [];
      if (s.rep.order <= -3 && G.chance(R, 0.5)) hunts.push(['zealot', 'zealot', 'hound', 'knight']);
      if (s.rep.choir <= -3 && G.chance(R, 0.45)) hunts.push(['chorister', 'chorister', 'stalker']);
      if (s.rep.fallen <= -4 && G.chance(R, 0.35) && G.alive(st, 'kaen')) hunts.push(['exileFoe', 'exileFoe', 'archer']);
      for (const h of hunts) { const c = spotFor('far'); if (c) G.storySquad(st, c[0], c[1], h, { minD: 1 }); }
    }
  };
  G.campQuestPickup = function (st, it) {
    const s = st.story;
    if (it.count) s[it.count] = (s[it.count] || 0) + 1;
    if (it.flag) G.sflag(st, it.flag);
    G.jot(st, `取得：${it.name}`);
    G.campRefreshObjective(st);
    return it.text;
  };
  G.campOnBell = function (st) {
    const s = st.story;
    if (!s || s.zone !== 'bells') return;
    s.bells = (s.bells || 0) + 1;
    G.campRefreshObjective(st);
    if (s.bells >= 3) G.log(st, '三口鐘同時迴盪。遠處傳來石門滑開的聲音。', 'good');
  };

  // ================================================================ hub conversations (persistent people)
  G.HUB_NPC_LOOK = { edwin: 'edwin', prisoner2: 'prisoner', kaen: 'kaen', lis: 'lis', vorg: 'vorg', sprout: 'sprout', ashes: 'kaen' };
  G.hubScene = function (st, who) {
    const s = st.story;
    switch (who) {
      case 'edwin': return 'edwin';
      case 'prisoner2': return G.hasF(st, 'prisonerSaved') ? 'prisoner2' : null;
      case 'vorg': return G.hasF(st, 'vorgSaved') ? 'vorgHub' : null;
      case 'kaen': return G.alive(st, 'kaen') && s.fates.kaen !== 'hostile' ? (s.done.kaen ? 'kaenHub' : 'kaen') : null;
      case 'lis': return s.fates.lis === 'ally' ? 'lisHub' : null;
      case 'sprout': return 'sprout';
      case 'ashes': return s.done.burnedCamp ? null : 'burnedCamp';
      default: return null;
    }
  };

  // ================================================================ new cast & scenes
  Object.assign(G.NPCS, {
    edwin: { name: '守夜人艾德溫', title: '為每一個祭品挖墳的人', color: '#d8c8a0', fac: null },
    vorg: { name: '鐵匠沃格', title: '鍛造者的後裔，不會說話', color: '#e0a070', fac: 'fallen' },
    ilma: { name: '伊爾瑪的幽魂', title: '最後的鍛造者', color: '#ffb070', fac: null },
    cells: { name: '牢房裡的流亡者', title: '被教團抓住的人', color: '#d09060', fac: 'fallen' },
    sprout: { name: '小芽', title: '在營地出生的孩子', color: '#c8f0a0', fac: 'fallen' },
    sea: { name: '名字之海', title: '七百個名字在這裡翻湧', color: '#b8a0ff', fac: null, object: true },
    brand: { name: '指揮官布蘭德', title: '灰燼哨所', color: '#e0c080', fac: 'order' },
  });
  const END = (text) => ({ end: text });
  const S = (st) => st.story;
  Object.assign(G.SCENES, {
    edwin: { npc: 'edwin',
      text: (st) => {
        const s = S(st);
        if (!s.done.edwin1) return '一個駝背的老人提著燈，站在一排排沒有名字的墳前。他的鏟子上沾著新土。\n\n「又一個活著下來的。」守夜人艾德溫說，「我在這裡挖了四十年的墳。六百九十九個坑，我記得每一個的位置——卻一個名字都記不住。」\n\n「刻印會吃掉名字。不只是你的，還有所有記得你的人心裡的你。所以我在墓碑上刻數字。至少，數字它不吃。」';
        if (!G.hasF(st, 'register')) return '「骨堂裡有一本名冊。」艾德溫說，「歷代守夜人把每一個祭品的名字都抄在上面——在它們被吃掉之前。掘墓者葛利搶走了它，躲在無名墓群的骨堂裡。把它拿回來，或許你能在上面找到你自己。」';
        if (!G.hasF(st, 'vorgSaved')) return `艾德溫翻著名冊，手指停在最後一頁。\n\n「第七百號……空白的。你的名字已經被吃掉了，孩子。」他沉默了一會兒，「但名冊也說，刻印吃得最慢的，是你最痛的記憶。去找回它們吧。」\n\n「還有——沉沒的下城區裡困著一個鐵匠，叫沃格。他會說『火』的語言。沒有他，你手上那些從屍體裡撿來的碎片，就只是石頭。」`;
        if (!s.bossDone.regent) return '「禮拜堂的三口鐘。」艾德溫望向黑暗，「敲響它們，骨冠王座的門就會打開。王座上坐著第一百號——他是我見過最可憐的東西。」\n\n「如果你打倒他……替我問問他，還記不記得自己的名字。」';
        return '艾德溫把燈交給你。「往下走吧。燼火營地的人會照顧你。」他轉身面向墳墓，「我還得在這裡，替後面的人挖坑。」\n\n「如果有一天，不再需要挖了——記得回來告訴我。」';
      },
      choices: (st) => {
        const s = S(st), out = [];
        if (!s.done.edwin1) out.push({ t: '「這裡是哪裡？」', run: (st) => { s.done.edwin1 = 1; G.quest(st, 'register', '名冊', '從無名墓群的骨堂取回守夜人的名冊。'); G.campRefreshObjective(st); return END('「深淵的第一層。上面是灰燼大教堂，下面是……你會知道的。」\n\n「休息一下吧。這裡沒有怪物敢進來——它們怕我的燈。」'); } });
        if (G.hasF(st, 'register') && !s.done.edwinReg) out.push({ t: '交出名冊', run: (st) => { s.done.edwinReg = 1; G.questDone(st, 'register'); st.gold += 60; G.rep(st, 'fallen', 1); const m = G.storyMem(st); return END(`他接過名冊，像抱著一個嬰兒。\n\n他翻到某一頁，指著一行還沒被塗黑的字給你看。你看著那行字，頭痛欲裂——\n\n「${m || '……什麼都沒有。'}」`); } });
        out.push({ t: '「說說灰燼教團。」', run: () => END('「他們說每年丟一個人下來，是為了『封印』深淵。」艾德溫冷笑，「四十年來，我沒看過任何東西被封住。我只看過一個一個的坑。」') });
        out.push({ t: '「我該往哪裡走？」', run: (st) => END(S(st).obj) });
        out.push({ t: '離開', run: () => END('他點點頭，繼續挖他的坑。') });
        return out;
      } },
    prisoner2: { npc: 'prisoner',
      text: () => '第六百九十九號坐在墓園邊，手裡拿著一塊石頭，正在一座空墳上刻字。\n\n「我想起了一個字。」他說，「不是我的名字——是我女兒的。我要把它刻下來，在我又忘記之前。」',
      choices: () => [{ t: '陪他坐一會兒', run: (st) => { G.heal(st, G.P(st), 999); return END('你們誰都沒有說話。墓園裡只有石頭刮在石頭上的聲音。\n\n離開的時候，你覺得自己好像也多記住了一點什麼。'); } }] },
    vorgRescue: { npc: 'vorg',
      text: () => '一個魁梧的男人被壓在倒塌的房梁下，半個身子泡在黑水裡。他看見你，張開嘴——裡面沒有舌頭。\n\n他用還能動的那隻手，在水面上重重地敲了三下。叮、叮、叮。像在敲鐵砧。',
      choices: () => [
        { t: '搬開房梁', run: (st, o) => { G.sflag(st, 'vorgSaved'); G.fate(st, 'vorg', 'alive'); G.rep(st, 'fallen', 1); G.unlockFeature(st, 'workshop'); G.campRefreshObjective(st); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); G.dropItem(st, x, y, G.mkMat(st, 'whet', 2)); G.dropItem(st, x, y, G.mkMat(st, 'aug', 2)); return END('房梁比你想像的重。等你終於把它推開，沃格坐起來，揉了揉腿，然後從懷裡掏出一把小錘子，在你的劍上敲了一下。\n\n劍刃發出了你從沒聽過的聲音——像是它終於醒了。\n\n他指了指你背包裡那些從怪物身上撿來的碎石、灰燼和怪異的晶體，又指了指自己，用力點頭。\n\n【解鎖：工坊】沃格會在營地等你。把通貨帶給他，他能讓你的裝備一路成長。'); } },
        { t: '搜刮他的工具，然後離開', run: (st, o) => { G.sflag(st, 'vorgLeft'); G.fate(st, 'vorg', 'dead'); G.sflag(st, 'vorgSaved'); G.unlockFeature(st, 'workshop'); G.rep(st, 'choir', 1); G.rep(st, 'fallen', -2); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); G.dropItem(st, x, y, G.mkMat(st, 'whet', 3)); return END('你拿走了他的錘子和一本畫滿圖的筆記。他沒有反抗，只是看著水慢慢漫上來。\n\n筆記裡畫著怎麼用那些碎片淬鍊武器。你學得會——只是，沒有人會在營地等你了。\n\n【解鎖：工坊】（你可以在營地的鐵砧自己動手）'); } },
      ] },
    vorgHub: { npc: 'vorg',
      text: (st) => G.hasF(st, 'vorgLeft') ? '鐵砧旁空蕩蕩的。沃格的筆記攤在上面，被灰燼蓋了一層。' : '沃格在鐵砧前揮著錘子，火星四濺。他看見你，指了指你的裝備，又指了指鐵砧，咧嘴一笑。',
      choices: (st) => [
        { t: '⚒ 打開工坊', run: () => { setTimeout(() => G.UI && G.UI.openCraft(null), 0); return END(''); } },
        { t: '「這些碎片到底是什麼？」', run: () => END('沃格拿起一塊灰燼，在鐵砧上畫了一個火焰，又畫了一個人。他把兩個圖疊在一起。\n\n你好像懂了：深淵裡的東西，都是被燒掉的某個人的一部分。灰燼記得火，磨石記得刀，而那些罕見的晶體……記得一整個人生。') },
        { t: '離開', run: () => END('叮、叮、叮。') },
      ] },
    ilma: { npc: 'ilma',
      text: () => '熔岩的光裡，浮著一個戴著護目鏡的女人。她的身體是半透明的，手裡還握著一把扳手。\n\n「又有人下來了？」鍛造者伊爾瑪的幽魂說，「你手上的東西——那是宗主的心。我們等了三百年，就是在等這個。」\n\n「熔心深處有一座升降機。我們造它來回家。它需要一把鑰匙：一枚刻印。還需要一個齒輪——被巨像吃掉了。」',
      choices: (st) => [
        { t: '「為什麼你們回不去？」', run: (st) => { G.sflag(st, 'liftLore'); G.jot(st, '傳說：鍛造者造了一座回到地面的升降機，需要刻印與齒輪。'); return END('「因為宗主不准。」她說，「他說深淵裡的人都被傷口污染了，回到地面會帶去瘟疫。所以他把我們的門鎖上，把鑰匙做成刻印——每年丟一枚下來，讓我們看得到，拿不到。」\n\n「真是一個很會說故事的人，對吧？」'); } },
        { t: '「我會把齒輪帶回去。」', run: (st) => { G.rep(st, 'fallen', 1); G.quest(st, 'lift', '上行之門', '從熔心取回齒輪，擊敗熔岩巨像。'); return END('她笑了，笑得像個孩子。「那就拜託你了，刻印者。替我們看看太陽。」'); } },
      ] },
    cells: { npc: 'cells',
      text: (st) => `哨所的牢房裡擠著十幾個流亡者，有大人也有孩子。他們的手腕上都有被燒過的痕跡。\n\n${S(st).fates.lis === 'captured' ? '角落裡，莉絲被鐵鍊吊著。她抬起頭看見你，眼睛裡的東西比恨還冷。\n\n' : ''}「鑰匙在指揮官身上。」一個老婦人低聲說，「求求你。」`,
      choices: (st) => {
        const s = S(st), out = [
          { t: '「等我。」（擊敗布蘭德後回來放人）', run: (st) => { G.quest(st, 'cells', '牢房', '擊敗指揮官布蘭德，然後釋放牢房裡的流亡者。'); G.sflag(st, 'promisedCells'); G.oath(st, 'cells', '釋放灰燼哨所的流亡者'); return END('老婦人握住你的手，握得很緊。'); } },
          { t: '「這不關我的事。」', run: () => END('牢房裡安靜下來。有個孩子開始小聲地哭。') },
        ];
        if (G.hasF(st, 'brandDown')) out.unshift({ t: '打開牢門', run: (st, o) => {
          G.sflag(st, 'freedCells'); G.keepOath(st, 'cells'); G.questDone(st, 'cells'); G.rep(st, 'fallen', 3); G.rep(st, 'order', -2);
          if (s.fates.lis === 'captured') { s.fates.lis = 'ally'; G.sflag(st, 'lisFreed'); const sp = G.storyNear(st, o.x, o.y, 1, 1)[0]; if (sp) G.spawnAlly(st, 'lis', sp[0], sp[1], { sid: 'lis' }); }
          const x = o.x, y = o.y; o.dead = true; G.cleanup(st); for (const sp of G.storyNear(st, x, y, 2, 1)) G.spawnAlly(st, 'exile', sp[0], sp[1]);
          return END(`牢門打開的時候，沒有人歡呼。他們只是一個一個走出來，摸摸你的手臂，像是在確認你是真的。${s.fates.lis === 'ally' && G.hasF(st, 'lisFreed') ? '\n\n莉絲最後一個出來。她在你面前停下，很久，才說：「……你上次把我交出去了。」\n\n「這次你救了我。我不知道該怎麼算。」她拿起一把弓，「先活下去，再算。」' : ''}`); } });
        if (G.hasF(st, 'brandDown') && s.rep.order >= 2) out.splice(1, 0, { t: '把他們留給教團處置', run: (st, o) => { G.sflag(st, 'leftCells'); if (G.hasOath(st, 'cells')) G.breakOath(st, 'cells'); G.rep(st, 'order', 2); G.rep(st, 'fallen', -3); o.used = true; return END('你轉身離開。身後，牢房裡有人開始唱一首很老的歌。'); } });
        return out;
      } },
    kaenHub: { npc: 'kaen',
      text: (st) => {
        const s = S(st);
        if (s.bossDone.colossus && G.hasF(st, 'gear')) return '卡恩撫摸著那個巨大的齒輪，像在撫摸一個老朋友。\n\n「三百年了。」他說，「鍛造者沒等到的，我們等到了。剩下的——就看你在最底下怎麼選了。」';
        if (G.hasF(st, 'metSeran') && st.boons.indexOf('pact_order') >= 0) return '卡恩看著你額頭上的灰燼印記，沉默了很久。\n\n「你跟她立誓了。」他說，「我不怪你。每一個下來的人，都想要有人告訴他『你做的是對的』。教團很會說這句話。」';
        return '卡恩在火邊削著木頭。「熔爐外環有三顆熔爐之心，」他說，「沒有它們，營火撐不過這個冬天——如果深淵裡有冬天的話。」\n\n「還有，小心冰道。教團的白燈最近一直在那裡晃。」';
      },
      choices: (st) => [
        { t: '「說說你的過去。」', run: (st) => { const tw = S(st).twist === 'kaenOrder'; if (tw) { S(st).twistKnown = true; G.jot(st, '真相：' + G.TWISTS.kaenOrder.desc); } return END(tw ? '他停下手裡的刀。「我曾經是審判官。」他舉起那隻斷臂，「我推下去的第一個祭品，是個十二歲的孩子。之後我就跟著跳下來了。」\n\n「這個營地，是我欠他們的。」' : '「我是第四百三十一號。」他說，「我到現在還想不起來我的名字。不過沒關係——這裡的人叫我卡恩，我就是卡恩。」'); } },
        { t: '離開', run: () => END('他揮揮刀，算是道別。') },
      ] },
    lisHub: { npc: 'lis',
      text: (st) => S(st).flags.lisFreed ? '莉絲在擦她的弓。她沒有看你。\n\n「我還在算。」她說，「你欠我的，和我欠你的。」' : '莉絲坐在帳篷頂上，晃著腳。\n\n「營地的人都在說你。」她說，「說你是第七百號，說你會帶我們回家。」她頓了頓，「我不在乎你是第幾號。你是那個在墓群裡沒有丟下我的人。」',
      choices: () => [
        { t: '「你想回到地面嗎？」', run: () => END('「我在深淵裡出生的。」她說，「我沒看過太陽。卡恩說太陽很亮，亮到會痛。」\n\n她笑了一下：「我想知道有多痛。」') },
        { t: '離開', run: () => END('她朝你揮揮手，又低頭擦弓。') },
      ] },
    sprout: { npc: 'sprout',
      text: (st) => S(st).bossDone.colossus ? '小芽拿著一根木棍，假裝是劍，對著空氣揮砍。\n\n「我長大要當第七百零一號！」他說，「然後我要把深淵打扁！」' : '一個小男孩躲在帳篷後面偷看你。他手裡捏著一顆發光的蘑菇。\n\n「你就是那個刻印者嗎？」小芽小聲說，「卡恩爺爺說你會帶我們去看天空。天空是什麼顏色的？」',
      choices: (st) => [
        { t: '「藍色的。很藍很藍。」', run: (st) => { G.rep(st, 'fallen', 1); S(st).done.sproutTalk = 1; return END('他用力點頭，像是要把這個顏色記在腦子裡。\n\n「那我要記住。藍色。」他重複了好幾遍，「藍色、藍色、藍色。」'); } },
        { t: '「我不記得了。」', run: () => END('他歪著頭看你：「那我們一起去看，你就會想起來了。」') },
      ] },
    sea: { npc: 'sea',
      text: (st) => `黑色的海浪拍打著你的腳踝。每一道浪裡都有聲音，每一個聲音都在喊一個名字。\n\n你聽了很久很久。直到其中一道浪，用你很熟悉的聲音，喊出了「${S(st).mem >= 4 ? S(st).tname : '……'}」。`,
      choices: (st) => {
        const s = S(st), out = [];
        if (s.mem < 4) out.push({ t: '走進海裡，抓住那道浪', run: (st) => { const a = G.storyMem(st); const b = G.storyMem(st); return END(`冰冷的水淹過你的頭頂。你在黑暗裡抓住了什麼——\n\n「${a || ''}」\n\n「${b || ''}」`); } });
        out.push({ t: '把記不起名字的人們的名字，一個一個念出來', run: (st) => { G.sflag(st, 'mourned'); G.rep(st, 'fallen', 1); G.rep(st, 'choir', -1); return END('你念到天都黑了——如果深淵裡有天的話。你念的大部分其實只是數字。\n\n但海浪安靜了一些。像是有人在聽。'); } });
        out.push({ t: '站在岸邊，什麼都不做', run: () => END('海浪退去，又打上來。它們不需要你。它們只需要被記得。') });
        return out;
      } },
    reckoning: { npc: 'kaen',
      text: (st) => {
        const s = S(st), lines = ['營火燒在深淵的邊緣。所有人都在這裡：'];
        if (G.alive(st, 'kaen') && s.fates.kaen !== 'hostile') lines.push('卡恩拄著刀，站在流亡者的最前面。'); else lines.push('營火旁沒有卡恩。只有一把插在地上的木刀。');
        if (G.alive(st, 'seran') && !G.hasF(st, 'seranTurned')) lines.push('瑟蘭的白燈在對面亮著，身後是整支灰燼聖騎團。'); else if (G.hasF(st, 'seranTurned')) lines.push('瑟蘭獨自站在陰影裡。她沒有帶燈。');
        if (s.rep.choir >= 3) lines.push('你的影子裡，傳來低低的合唱。');
        if (s.broken) lines.push(`有些人看你的眼神，像在看一個騙子。你違背過 ${s.broken} 個誓言。`);
        lines.push('「明天，你就要走過誓約之門了。」卡恩——或者說，營火——說，「在那之前，你想對誰說些什麼？」');
        return lines.join('\n\n');
      },
      choices: (st) => {
        const s = S(st), out = [];
        if (G.alive(st, 'kaen') && s.fates.kaen !== 'hostile') out.push({ t: '對卡恩說：「不管我選哪扇門，我都會讓你們回家。」', run: (st) => { G.rep(st, 'fallen', 2); G.oath(st, 'home', '讓流亡者回家'); return END('卡恩看著你，很久。「我老了，聽過太多承諾。」他說，「但我選擇相信這一個。」'); } });
        if (G.hasF(st, 'seranTurned')) out.push({ t: '對瑟蘭說：「跟我走。我們去找你姊姊的名字。」', run: (st) => { G.sflag(st, 'seranJoins'); return END('她沒有回答。但第二天早上，她站在了你的隊伍裡。'); } });
        if (G.alive(st, 'seran') && !G.hasF(st, 'seranTurned') && s.rep.order >= 2) out.push({ t: '走向白燈：「我會完成封印。」', run: (st) => { G.rep(st, 'order', 2); return END('瑟蘭點點頭。灰燼聖騎團舉起了劍，向你致敬。\n\n流亡者那邊，有人別過了頭。'); } });
        if (s.rep.choir >= 3) out.push({ t: '對著自己的影子說：「快了。」', run: (st) => { G.rep(st, 'choir', 2); return END('影子笑了。整個營火的火焰，同時變成了紫色。'); } });
        out.push({ t: '「我不需要對任何人說什麼。」', run: () => END('你一個人坐到天亮。營火燒完的時候，你站起來，往門的方向走去。') });
        return out;
      } },
    oracleMain: { npc: 'oracle',
      text: () => '盲眼占卜師坐在一圈發光的蘑菇中間，用骨頭在地上擲骰。\n\n「你來了，第七百號。」她說，「我看見你走過四扇門中的每一扇——在不同的未來裡。」\n\n「你手上的符文，也有它們自己的未來。每一枚符文，都可以長成不只一種樣子。這叫『異化』。我可以教你看見它們。」',
      choices: () => [
        { t: '「教我。」', run: (st) => { G.sflag(st, 'oracleMet'); G.unlockFeature(st, 'prism'); st.mats.prism = (st.mats.prism || 0) + 2; G.campRefreshObjective(st); return END('她把兩枚稜鏡放進你的手心。透過稜鏡看出去，你的每一枚符文都分裂成了好幾個影子——每一個都是它可能成為的樣子。\n\n【解鎖：異化】在工坊使用異化稜鏡，把核心符文變成它的變體形態。'); } },
        { t: '「我只想知道：我最後會選哪扇門？」', run: (st) => { G.sflag(st, 'oracleMet'); G.unlockFeature(st, 'prism'); st.mats.prism = (st.mats.prism || 0) + 1; G.campRefreshObjective(st); return END('她笑了。「如果我告訴你，你就不會選了。」\n\n她還是把一枚稜鏡塞給了你。\n\n【解鎖：異化】'); } },
      ] },
    chapel: { npc: 'prophet',
      text: (st) => `聖歌堂的中心，無面先知懸浮在數百名跪著的信徒之上。他們的嘴同時張開，同時說話：\n\n「容器。你終於來了。」\n\n「${S(st).twist === 'prophetKey' ? '你知道我是誰嗎？我是第一號。我是宗主的第一個祭品——他的親生女兒。我在這裡唱了七百年的歌。' : '我們等了七百年。七百個名字，終於快要滿了。'}」\n\n「祂醒來的時候，所有被吃掉的名字都會回來——在祂的身體裡。這不是死亡。這是團聚。」`,
      choices: (st) => {
        const s = S(st), out = [];
        if (st.boons.indexOf('pact_choir') < 0) out.push({ t: '接受低語之契', run: (st) => { G.pact(st, 'pact_choir'); G.rep(st, 'choir', 3); G.oath(st, 'choir', '讓沉睡者醒來'); G.sflag(st, 'chapelDone'); G.unlockFeature(st, 'corrupt'); st.mats.corrupt = (st.mats.corrupt || 0) + 2; G.campRefreshObjective(st); return END('數百張嘴同時歡呼。先知把一瓶黑色的血放進你手裡：「用它讓你的東西變得像我們一樣——美麗，而且不可回頭。」\n\n【解鎖：腐化】'); } });
        else out.push({ t: '「我已經是你們的人了。」', run: (st) => { G.rep(st, 'choir', 2); G.sflag(st, 'chapelDone'); G.unlockFeature(st, 'corrupt'); st.mats.corrupt = (st.mats.corrupt || 0) + 2; G.campRefreshObjective(st); return END('「是的。」先知說，「你一直都是。」它把腐化之血交給你。\n\n【解鎖：腐化】'); } });
        out.push({ t: '「團聚？那叫被吃掉。」', run: (st) => { G.rep(st, 'choir', -2); G.sflag(st, 'chapelDone'); G.unlockFeature(st, 'corrupt'); st.mats.corrupt = (st.mats.corrupt || 0) + 1; G.campRefreshObjective(st); return END('信徒們同時閉上了嘴。\n\n「你會懂的。」先知說，把一瓶黑血丟在你腳邊，「當你拿這個去賭你的命運的時候，你就會懂——我們每個人，都只是在賭。」\n\n【解鎖：腐化】'); } });
        out.push({ t: '殺死先知', run: (st, o) => { G.sflag(st, 'chapelDone'); G.unlockFeature(st, 'corrupt'); const e = G.spawnFoe(st, 'prophetFoe', o.x, o.y, { name: '無面先知', sid: 'prophet', elite: ['phasing', 'necromantic'] }); o.dead = true; G.cleanup(st); void e; G.storySquad(st, o.x, o.y, ['chorister', 'chorister', 'chorister', 'cultist']); G.rep(st, 'choir', -5); if (G.hasOath(st, 'choir')) G.breakOath(st, 'choir'); G.unpact(st, 'pact_choir'); G.campRefreshObjective(st); return END('合唱變成了尖叫。\n\n「你殺不死一首歌。」先知說，「但你可以試試看。」'); } });
        return out;
      } },
  });
  // new hostile types for the campaign
  Object.assign(G.ENEMIES, {
    brandFoe: { name: '指揮官布蘭德', glyph: 'B', color: '#e0c080', hp: 26, dmg: 3, ai: 'melee', pattern: 'arc', heavy: true, fx: 'fire', tier: 0, cost: 5, story: 1, desc: '灰燼哨所的指揮官。橫掃面前 3 格並點燃目標。' },
    prophetFoe: { name: '無面先知', glyph: 'P', color: '#b890ff', hp: 30, dmg: 3, ai: 'summoner', summon: 'chorister', cd: 3, flying: true, tier: 0, cost: 6, story: 1, desc: '它只是一張面具。每 3 回合召喚一名低語信徒。' },
  });

  // ================================================================ quests (journal entries)
  G.quest = function (st, id, name, text) { const s = st.story; s.quests = s.quests || {}; if (!s.quests[id]) { s.quests[id] = { name, text, done: false }; G.jot(st, `任務：${name}——${text}`); G.emit('quest', { name }); } };
  G.questDone = function (st, id) { const q = st.story.quests && st.story.quests[id]; if (q && !q.done) { q.done = true; G.jot(st, `完成：${q.name}`); } };

  // ================================================================ story-mode start
  G.campStart = function (st) {
    const s = st.story;
    s.unlocked = {}; s.visited = {}; s.bossDone = {}; s.notes = {}; s.quests = {};
    G.campEnterZone(st, 'well');
  };
  // called when a boss in the campaign dies
  G.campBossDown = function (st) {
    const s = st.story, z = G.ZONES[s.zone];
    if (!z || !z.boss) return;
    s.bossDone[z.id] = 1;
    if (z.id === 'regent') G.unlockFeature(st, 'ascend');
    G.campRefreshObjective(st);
    if (z.id === 'colossus' && G.hasF(st, 'gear')) G.questDone(st, 'lift');
  };
  // where the stairs of a zone lead
  G.campNextZone = function (st) {
    const i = G.ZONE_ORDER.indexOf(st.story.zone);
    return i >= 0 && i + 1 < G.ZONE_ORDER.length ? G.ZONE_ORDER[i + 1] : null;
  };
})();
