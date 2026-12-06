'use strict';
// 故事模式（戰役）：五幕、二十五個區域、五場首領戰、五座營地。
// 世界觀：
//  ・地表是灰燼王國。灰燼教團的大教堂蓋在「傷口」——深淵——之上。
//  ・七百年前，初代宗主阿斯蘭與深淵底部的「吞名者」立約：每年餵它一個名字，它就沉睡。刻印，就是宗主自己的心臟碎片。
//  ・真相：阿斯蘭從來沒有死。每一枚刻印丟下去之前，他都先吃掉名字的一半，靠它活了七百年。吞名者吃不飽，所以正在醒來。
//  ・第七百枚刻印是心臟的最後一塊：教團想用你續約，聖歌團想用你喚醒它，流亡者想用你回家，宗主想用你多活一年——而你，只想知道自己是誰。
//  ・故事的形狀：往下墜（I、II）→ 搭著鍛造者的升降機回到地面，發現地面早就壞了（III）→ 從大教堂底下的傷口，一個人再往下走（IV、V）。
(function () {
  // ================================================================ acts & zones
  G.ACTS = [
    { n: 1, name: '墜落', sub: '第一幕', hub: 'hut', from: 'graves', arrive: 'well', desc: '你被丟進深淵。在墓穴與沉沒的街道之間，有人守著所有祭品的墳。' },
    { n: 2, name: '燼火', sub: '第二幕', hub: 'camp', from: 'forge', desc: '流亡者的營火在熔爐與冰之間燃燒。他們在等一個能帶他們回家的人。' },
    { n: 3, name: '灰燼之城', sub: '第三幕', hub: 'cellar', from: 'city', arrive: 'ashgate', desc: '你回到了地面。天空是灰色的，太陽不見了。所有人都沒有名字。' },
    { n: 4, name: '低語', sub: '第四幕', hub: 'lastlight', from: 'fungal', desc: '大教堂底下的傷口，比任何人說過的都深。這一次，沒有人能跟著你下去。' },
    { n: 5, name: '名字之海', sub: '第五幕', hub: 'edge', from: 'rift', desc: '深淵的最底層。七百個名字在黑暗裡翻湧。你必須選擇。' },
  ];
  const Z = (id, o) => Object.assign({ id, size: [70, 48], rooms: [16, 20] }, o);
  const zsN = (st, id, k) => (G.zs(st, id)[k] || 0);
  // how many of this zone's bells you have actually seen (only meaningful while inside it)
  const bellsSeen = (st, id) => { if (!st.story || st.story.zone !== id || !st.map || !G.bellsFound) return ''; const [k, n] = G.bellsFound(st); return k < n ? `已找到 ${k}/${n} 口；` : ''; };
  G.ZONES = {
    // ---------------------------------------------------------------- act I: the fall
    well: Z('well', { act: 1, depth: 1, biome: 'crypt', name: '墜落之井', size: [56, 40], rooms: [11, 14], dark: 1, oil: 6, toHub: 1, noUp: '你是從上面掉下來的。井壁又濕又滑，沒有路可以爬回去。',
      intro: '你被丟下來的時候，上面的人在唱歌。你手裡只有一截快燒完的蠟燭。',
      goal: { text: '蠟燭快燒完了。找到守夜人的提燈。', done: (st) => G.hasF(st, 'wellOut') },
      place: [
        { t: 'npc', npc: 'prisoner', scene: 'prisoner', at: 'near' },
        { t: 'note', id: 'n_well1', at: 'any' }, { t: 'note', id: 'n_well2', at: 'any' }, { t: 'note', id: 'n_well3', at: 'mid' },
        { t: 'item', id: 'q_lantern', name: '守夜人的提燈', flag: 'wellOut', at: 'landmark', guard: ['ghoul', 'ghoul', 'archer'], text: '一盞還有餘溫的提燈。燈座上刻著：「若你還活著，跟著燈光走。——守夜人」\n\n【燈油上限提高到 300】燈油會隨著每一步消耗。燈越暗，你看得越近；燈熄了，黑暗會咬人。點燃「歸火台」可以創造庇護所，也讓你之後能從營地直接下到這裡。' },
      ] }),
    graves: Z('graves', { act: 1, depth: 2, biome: 'crypt', name: '無名墓群',
      intro: '每一座墳都沒有名字。只有一個數字。',
      goal: { text: '掘墓者葛利搶走了守夜人的名冊。打碎他的墓燈（錨石），奪回名冊。', done: (st) => G.hasF(st, 'register') },
      place: [
        { t: 'npc', npc: 'lis', scene: 'lis', at: 'any' },
        { t: 'warden', type: 'brute', name: '掘墓者・葛利', elites: ['necromantic'], flag: 'gravedigger', at: 'landmark', guard: ['ghoul', 'archer'], anchors: 3, anchorGuard: ['ghoul', 'ghoul'],
          drop: { id: 'q_register', name: '名冊', flag: 'register', text: '一本被翻爛的名冊。前面幾百頁的名字都被塗黑了——只剩下數字。最後一頁是空的，標題寫著：「第七百號」。' } },
        { t: 'note', id: 'n_graves1', at: 'any' }, { t: 'note', id: 'n_graves2', at: 'any' }, { t: 'note', id: 'n_graves3', at: 'far' },
        { t: 'side', pool: ['ghostchild', 'oracle'] },
      ] }),
    drowned: Z('drowned', { act: 1, depth: 3, biome: 'mire', name: '沉沒的下城區',
      intro: '這裡曾經是一座城市。教團把它沉進了深淵，連同裡面的人。',
      goal: { text: (st) => `救出鐵匠沃格${G.hasF(st, 'vorgSaved') ? '✓' : ''}；把水閘轉輪搬回出口的水閘（${zsN(st, 'drowned', 'sockets')}/1）。`, done: (st) => G.hasF(st, 'vorgSaved') && zsN(st, 'drowned', 'sockets') >= 1 },
      place: [
        { t: 'npc', npc: 'vorg', scene: 'vorgRescue', at: 'landmark', guard: ['toad', 'leech', 'slime', 'bloater'] },
        { t: 'haul', id: 'q_wheel', name: '水閘轉輪', socket: '水閘', at: 'far', guard: [['leech', 'leech', 'toad']], text: '一個生鏽的鐵輪，重得讓你的手臂發抖。出口的水閘少了它，水就退不下去。\n\n【搬運】抱著它的時候無法施放技能，燈油消耗加倍，循著燈光而來的東西也會更快找到你。按 V（或點生命下方的「放下」）可以先放下來戰鬥。', placed: '轉輪咬進了水閘的齒槽。你用全身的力氣轉動它——黑水打著漩渦退了下去，露出一道往下的石階。' },
        { t: 'note', id: 'n_drown1', at: 'any' }, { t: 'note', id: 'n_drown2', at: 'any' }, { t: 'note', id: 'n_drown3', at: 'far' },
        { t: 'side', pool: ['initiate', 'deserter'] },
      ] }),
    bells: Z('bells', { act: 1, depth: 4, biome: 'crypt', name: '沉鐘禮拜堂',
      intro: '三口古鐘懸在黑暗裡。傳說它們依序響起時，王座的門才會打開。',
      goal: { text: (st) => `按照正確的順序敲響三口古鐘${zsN(st, 'bells', 'bells') ? '✓' : `（${bellsSeen(st, 'bells')}已敲 ${(G.zs(st, 'bells').seq || []).length}/3）`}。鐘銘的順序，也許寫在禮拜堂的某處。`, done: (st) => !!zsN(st, 'bells', 'bells') },
      bellWave: ['ghoul', 'ghoul', 'revenant'],
      place: [
        { t: 'bells', labels: ['為生者而鳴', '為死者而鳴', '為不知生死者而鳴'], guard: [['knight', 'ghoul'], ['archer', 'archer'], ['ghoul', 'bloater']] },
        { t: 'npc', npc: 'prophet', scene: 'prophet', at: 'any' },
        { t: 'note', id: 'n_bells1', at: 'any' }, { t: 'note', id: 'n_bells2', at: 'far' },
        { t: 'side', pool: ['hollow', 'ghostchild'] },
      ] }),
    regent: Z('regent', { act: 1, depth: 5, biome: 'crypt', name: '骨冠王座', boss: 'regent', intro: '王座上的東西，三百年前也曾是一個祭品。' }),
    // ---------------------------------------------------------------- act II: embers
    forge: Z('forge', { act: 2, depth: 6, biome: 'forge', name: '熔爐外環',
      intro: '古代鍛造者的熔爐還在燒。沒有人添柴，火卻從來沒有熄過。',
      goal: { text: (st) => `把三顆熔爐之心搬回出口的升降熔爐（${zsN(st, 'forge', 'sockets')}/3）。它們很燙。`, done: (st) => zsN(st, 'forge', 'sockets') >= 3 },
      place: [
        { t: 'haul', id: 'q_core', name: '熔爐之心', socket: '升降熔爐', n: 3, count: 'cores', hot: 1, at: ['far', 'landmark', 'any'], guard: [['imp', 'golem'], ['imp', 'imp', 'mortar'], ['golem', 'charger']], text: '一顆還在跳動的熔岩核心。握在手裡，像握著一顆心臟——它會燙傷你。', placed: '熔爐之心落進爐膛，火焰轟地竄高。升降熔爐的齒輪又轉動了一格。' },
        { t: 'npc', npc: 'ilma', scene: 'ilma', at: 'landmark' },
        { t: 'note', id: 'n_forge1', at: 'any' }, { t: 'note', id: 'n_forge2', at: 'any' },
        { t: 'side', pool: ['zealotw', 'oracle'] },
      ] }),
    ice: Z('ice', { act: 2, depth: 7, biome: 'glacier', name: '冰封水道',
      intro: '冰面下封著一整支教團的隊伍。他們還保持著行軍的姿勢。',
      goal: { text: (st) => `點燃三座烽火，融化冰封的水閘（${zsN(st, 'ice', 'beacons')}/3）；找到冰道深處的白燈${G.hasF(st, 'metSeran') ? '✓' : ''}。`, done: (st) => G.hasF(st, 'metSeran') && zsN(st, 'ice', 'beacons') >= 3 },
      place: [
        { t: 'beacons', n: 3, guard: [['wraith', 'yeti'], ['wraith', 'wraith'], ['yeti', 'archer']] },
        { t: 'npc', npc: 'seran', scene: 'seran', at: 'landmark', flagOnDone: 'metSeran' },
        { t: 'note', id: 'n_ice1', at: 'any' }, { t: 'note', id: 'n_ice2', at: 'far' },
        { t: 'side', pool: ['deserter', 'hollow'] },
      ] }),
    outpost: Z('outpost', { act: 2, depth: 8, biome: 'storm', name: '灰燼哨所', alarm: 1,
      intro: '教團在深淵裡蓋了一座哨所。警鐘一直在響。牆上掛著燒焦的流亡者旗幟。',
      goal: { text: '指揮官布蘭德受信號火盆庇護。打碎火盆（錨石），擊敗他。哨所的警鐘會不斷召來援軍。', done: (st) => G.hasF(st, 'brandDown') },
      place: [
        { t: 'npc', npc: 'cells', scene: 'cells', at: 'any' },
        { t: 'warden', type: 'brandFoe', name: '指揮官布蘭德', sid: 'brand', elites: ['commander', 'shielded'], flag: 'brandDown', at: 'landmark', guard: ['zealot', 'zealot', 'hound', 'knight'], anchors: 3, anchorGuard: ['zealot', 'hound'], hpMul: 1 },
        { t: 'note', id: 'n_outpost1', at: 'any' }, { t: 'note', id: 'n_outpost2', at: 'far' },
        { t: 'side', pool: ['zealotw'] },
      ] }),
    heart: Z('heart', { act: 2, depth: 9, biome: 'forge', name: '熔心',
      intro: '熔爐的最深處，有一座被熔岩包圍的巨大升降機。它已經三百年沒有動過了。',
      goal: { text: (st) => `把上行之門的齒輪搬到出口的升降機軸（${zsN(st, 'heart', 'sockets')}/1）。拿起它的瞬間，熔心就會開始崩塌。`, done: (st) => zsN(st, 'heart', 'sockets') >= 1 },
      place: [
        { t: 'haul', id: 'q_gear', name: '上行之門的齒輪', socket: '升降機軸', flag: 'gear', at: 'landmark', collapse: 10, ambush: ['golem', 'imp', 'imp'], guard: [['golem', 'golem', 'mortar']], text: '一個比你還高的黃銅齒輪，齒上刻著鍛造者的文字：「給下一個想回家的人。」\n\n你一抬起它，整座熔心就開始搖晃。', placed: '齒輪卡進了升降機軸。三百年沒動過的鎖鏈，發出一聲長長的嘆息。' },
        { t: 'note', id: 'n_heart1', at: 'any' }, { t: 'note', id: 'n_heart2', at: 'far' },
        { t: 'side', pool: ['oracle', 'initiate'] },
      ] }),
    colossus: Z('colossus', { act: 2, depth: 10, biome: 'forge', name: '熔岩巨像之巢', boss: 'colossus', needFlag: 'liftChosen', intro: '鍛造者造了它來守護升降機。現在，它只守護自己。' }),
    // ---------------------------------------------------------------- act III: the city of ash (the surface)
    ashgate: Z('ashgate', { act: 3, depth: 11, biome: 'storm', name: '井口要塞', alarm: 1, toHub: 1, noUp: '升降機的鎖鏈已經被砍斷了。沒有回頭路。',
      intro: '升降機停下來的時候，你看見了光。不是太陽——是幾百支火把。',
      goal: { text: '要塞隊長哈洛受聖灰香爐庇護。打碎香爐（錨石），擊敗他，衝出要塞。', done: (st) => G.hasF(st, 'captainDown') },
      place: [
        { t: 'npc', npc: 'kaen', scene: 'liftTop', at: 'near', when: (st) => G.hasF(st, 'liftAll') },
        { t: 'npc', npc: (st) => (G.alive(st, 'seran') && !G.hasF(st, 'seranTurned') ? 'seran' : 'guard'), scene: 'liftSignal', at: 'near', when: (st) => G.hasF(st, 'liftSignal') },
        { t: 'npc', npc: 'guard', scene: 'liftAlone', at: 'near', when: (st) => !G.hasF(st, 'liftAll') && !G.hasF(st, 'liftSignal') },
        { t: 'warden', type: 'knight', name: '要塞隊長・哈洛', elites: ['shielded', 'commander'], flag: 'captainDown', at: 'landmark', guard: ['zealot', 'hound', 'hound'], anchors: 3, anchorGuard: ['zealot', 'zealot'], hpMul: 2.4 },
        { t: 'note', id: 'n_ash1', at: 'any' }, { t: 'note', id: 'n_ash2', at: 'far' },
      ] }),
    city: Z('city', { act: 3, depth: 12, biome: 'crypt', name: '宵禁中的灰燼之城', dark: 1, oil: 8,
      intro: '天空是灰色的。沒有太陽，也沒有星星。宵禁的鐘響過之後，城裡所有的燈都熄了——除了教團的。',
      goal: { text: (st) => `點亮三盞街燈，替逃亡的人標出一條路（${zsN(st, 'city', 'beacons')}/3）。`, done: (st) => zsN(st, 'city', 'beacons') >= 3 },
      place: [
        { t: 'beacons', n: 3, guard: [['zealot', 'hound'], ['hound', 'hound', 'ghoul'], ['knight', 'zealot']] },
        { t: 'npc', npc: 'citizen', scene: 'citizen', at: 'any' },
        { t: 'note', id: 'n_city1', at: 'any' }, { t: 'note', id: 'n_city2', at: 'any' }, { t: 'note', id: 'n_city3', at: 'far' },
        { t: 'side', pool: ['deserter', 'ghostchild'] },
      ] }),
    plague: Z('plague', { act: 3, depth: 13, biome: 'mire', name: '隔離區',
      intro: '教團用石牆圍起了半座城。牆裡的人都在咳嗽。他們咳出來的不是血，是灰。',
      goal: { text: (st) => `把巨石推上舊下水道的壓板，打開通往大教堂的閘門${zsN(st, 'plague', 'plates') ? '✓' : ''}。巨石一推就會一路滾到撞上東西為止。`, done: (st) => !!zsN(st, 'plague', 'plates') },
      place: [
        { t: 'plates', n: 2 },
        { t: 'npc', npc: 'doctor', scene: 'doctor', at: 'landmark', guard: ['slime', 'toad', 'bloater'] },
        { t: 'note', id: 'n_plague1', at: 'any' }, { t: 'note', id: 'n_plague2', at: 'far' },
        { t: 'side', pool: ['initiate', 'zealotw'] },
      ] }),
    cathedral: Z('cathedral', { act: 3, depth: 14, biome: 'storm', name: '灰燼大教堂',
      intro: '你聽過這座教堂的鐘聲。在你墜落的那一天，它們為你而響。',
      goal: { text: (st) => `找到教團的編年史${G.hasF(st, 'ledger') ? '✓' : ''}；按照「墜落之歌」的順序敲響四口鐘${zsN(st, 'cathedral', 'bells') ? '✓' : `（${bellsSeen(st, 'cathedral')}已敲 ${(G.zs(st, 'cathedral').seq || []).length}/4）`}。`, done: (st) => G.hasF(st, 'ledger') && !!zsN(st, 'cathedral', 'bells') },
      bellWave: ['zealot', 'zealot', 'knight', 'hound'],
      place: [
        { t: 'bells', labels: ['晨鐘', '昏鐘', '夜鐘', '灰鐘'], guard: [['zealot', 'knight'], ['totem', 'caller'], ['knight', 'knight'], ['zealot', 'hound', 'hound']] },
        { t: 'item', id: 'q_ledger', name: '灰燼編年史', flag: 'ledger', at: 'landmark', guard: ['knight', 'caller', 'zealot'], text: '七百年的祭品名單。每一個名字旁邊，都有兩個印記：一個是「下井」，一個是「已食」。\n\n「已食」的印記，總是蓋在「下井」之前。\n\n吃掉名字的，不是深淵。' },
        { t: 'note', id: 'n_cath1', at: 'any' }, { t: 'note', id: 'n_cath2', at: 'any' }, { t: 'note', id: 'n_cath3', at: 'far' },
      ] }),
    spire: Z('spire', { act: 3, depth: 15, biome: 'storm', name: '宗主之塔', boss: 'patriarch', needFlag: 'aslanDone', intro: '塔頂的房間裡，有一個比教堂還老的人，在等你。' }),
    // ---------------------------------------------------------------- act IV: whispers (alone)
    fungal: Z('fungal', { act: 4, depth: 16, biome: 'fungal', name: '低語菌林', dark: 1, oil: 7,
      intro: '蘑菇在黑暗中發光，像無數隻眼睛。它們會跟著你轉。',
      goal: { text: (st) => `點燃三座歸火，在菌林裡開出一條路（${zsN(st, 'fungal', 'beacons')}/3）；找到盲眼占卜師${G.hasF(st, 'oracleMet') ? '✓' : ''}。`, done: (st) => G.hasF(st, 'oracleMet') && zsN(st, 'fungal', 'beacons') >= 3 },
      place: [
        { t: 'beacons', n: 3, guard: [['host', 'sporeling'], ['spinner', 'sporeling', 'sporeling'], ['host', 'spinner']] },
        { t: 'npc', npc: 'oracle', scene: 'oracleMain', at: 'landmark', guard: ['sporeling', 'host', 'spinner'] },
        { t: 'watchers', n: 1 },
        { t: 'note', id: 'n_fungal1', at: 'any' }, { t: 'note', id: 'n_fungal2', at: 'far' },
        { t: 'side', pool: ['initiate', 'ghostchild'] },
      ] }),
    temple: Z('temple', { act: 4, depth: 17, biome: 'storm', name: '雷霆舊神殿',
      intro: '這是教團最早的神殿。七百年前，它還在地面上。',
      goal: { text: (st) => `找到初代宗主的日記${G.hasF(st, 'diary') ? '✓' : ''}；推動巨石壓下神殿的壓板${zsN(st, 'temple', 'plates') ? '✓' : ''}。`, done: (st) => G.hasF(st, 'diary') && !!zsN(st, 'temple', 'plates') },
      place: [
        { t: 'plates', n: 3 },
        { t: 'item', id: 'q_diary', name: '初代宗主的日記', flag: 'diary', at: 'landmark', guard: ['totem', 'caller', 'knight'], text: '日記的第一頁：「我把自己的心臟分成七百份。每一份帶走一個名字，它就再睡一年。」\n\n最後一頁，字跡完全不同：「我不想死。我只是……不想死。」' },
        { t: 'npc', npc: 'seran', scene: 'hunt', at: 'any', when: (st) => G.huntedByOrder(st) },
        { t: 'note', id: 'n_temple1', at: 'any' }, { t: 'note', id: 'n_temple2', at: 'any' }, { t: 'note', id: 'n_temple3', at: 'far' },
      ] }),
    chapel: Z('chapel', { act: 4, depth: 18, biome: 'fungal', name: '聖歌堂', dark: 1, oil: 7,
      intro: '你聽見了合唱。這一次，聲音是從你的刻印裡傳出來的。',
      goal: { text: '走進聖歌堂的中心，面對無面先知。', done: (st) => G.hasF(st, 'chapelDone') },
      place: [
        { t: 'npc', npc: 'prophet', scene: 'chapel', at: 'landmark', guard: ['chorister', 'chorister', 'cultist'] },
        { t: 'watchers', n: 1 },
        { t: 'note', id: 'n_chapel1', at: 'any' }, { t: 'note', id: 'n_chapel2', at: 'far' },
        { t: 'side', pool: ['hollow', 'deserter'] },
      ] }),
    lake: Z('lake', { act: 4, depth: 19, biome: 'glacier', name: '記憶之湖',
      intro: '湖面平得像鏡子。你在水裡看見的倒影，比你年輕。',
      goal: { text: '找到湖心的記憶之鏡。', done: (st) => G.hasF(st, 'mirrorSeen') },
      place: [
        { t: 'npc', npc: 'mirror', scene: 'mirror', at: 'landmark', flagOnDone: 'mirrorSeen' },
        { t: 'note', id: 'n_lake1', at: 'any' }, { t: 'note', id: 'n_lake2', at: 'far' },
        { t: 'side', pool: ['ghostchild', 'oracle'] },
      ] }),
    tempest: Z('tempest', { act: 4, depth: 20, biome: 'storm', name: '雷霆典獄', boss: 'tempest', intro: '教團把第一批反對契約的人關在這裡。典獄長到現在還在執勤。' }),
    // ---------------------------------------------------------------- act V: the sea of names
    rift: Z('rift', { act: 5, depth: 21, biome: 'void', name: '虛空裂隙',
      intro: '地板在你腳下消失又出現。這裡的空間記不住自己的形狀。',
      goal: { text: (st) => `把裂隙之鑰搬到出口的裂隙之門（${zsN(st, 'rift', 'sockets')}/1）。`, done: (st) => zsN(st, 'rift', 'sockets') >= 1 },
      place: [
        { t: 'haul', id: 'q_shard', name: '裂隙之鑰', socket: '裂隙之門', flag: 'riftCrossed', at: 'landmark', collapse: 12, guard: [['voidwalker', 'doppel', 'stalker']], text: '一塊不斷改變形狀的碎片。你一握住它，周圍的空間就開始剝落。', placed: '碎片嵌進了門裡。裂隙安靜下來，像是終於想起了自己的形狀。' },
        { t: 'watchers', n: 1 },
        { t: 'note', id: 'n_rift1', at: 'any' }, { t: 'note', id: 'n_rift2', at: 'far' },
        { t: 'side', pool: ['hollow'] },
      ] }),
    names: Z('names', { act: 5, depth: 22, biome: 'void', name: '名字之海', dark: 1, oil: 8,
      intro: '黑色的海浪拍打著岸邊。每一道浪裡，都有人在喊一個名字。',
      goal: { text: (st) => `為被淹沒的名字點燈（${zsN(st, 'names', 'beacons')}/3）；在名字之海裡尋找屬於你的東西${G.hasF(st, 'seaDone') ? '✓' : ''}。`, done: (st) => G.hasF(st, 'seaDone') && zsN(st, 'names', 'beacons') >= 3 },
      place: [
        { t: 'beacons', n: 3, guard: [['voidwalker', 'stalker'], ['doppel', 'doppel'], ['stalker', 'voidwalker', 'doppel']] },
        { t: 'npc', npc: 'sea', scene: 'sea', at: 'landmark', flagOnDone: 'seaDone' },
        { t: 'watchers', n: 2 },
        { t: 'note', id: 'n_names1', at: 'any' }, { t: 'note', id: 'n_names2', at: 'any' },
      ] }),
    stand: Z('stand', { act: 5, depth: 23, biome: 'crypt', name: '最後的營火',
      intro: '所有活下來的人都下來了。每個人都在等你。',
      goal: { text: '在最後的營火前，面對你一路上做過的選擇。', done: (st) => G.hasF(st, 'reckoning') },
      place: [
        { t: 'npc', npc: (st) => (G.alive(st, 'kaen') && st.story.fates.kaen !== 'hostile' && st.story.fates.kaen !== 'gone' ? 'kaen' : 'campfire'), scene: 'reckoning', at: 'landmark', flagOnDone: 'reckoning' },
        { t: 'note', id: 'n_stand1', at: 'any' },
      ] }),
    gate: Z('gate', { act: 5, depth: 24, biome: 'void', name: '誓約之門',
      intro: '四扇門立在深淵的崖邊。最底下，有什麼東西在呼吸。',
      goal: { text: '選擇你要走過的門。', done: (st) => !!st.story.path },
      place: [{ t: 'npc', npc: 'gate', scene: 'gate', at: 'landmark' }, { t: 'watchers', n: 1 }, { t: 'note', id: 'n_gate1', at: 'any' }] }),
    eye: Z('eye', { act: 5, depth: 25, biome: 'void', name: '深淵之眼', boss: 'eye', final: 1, intro: '它醒著。它一直都醒著。' }),
  };
  G.ZONE_ORDER = ['well', 'graves', 'drowned', 'bells', 'regent', 'forge', 'ice', 'outpost', 'heart', 'colossus', 'ashgate', 'city', 'plague', 'cathedral', 'spire', 'fungal', 'temple', 'chapel', 'lake', 'tempest', 'rift', 'names', 'stand', 'gate', 'eye'];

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

  // ================================================================ hubs (handcrafted). D = 下行之路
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
      '#~~~~~#,,,,,.@.,,,,,,,,,#.D..#',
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
      '#..##.#.........@........##.#..D.#',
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
      '#.....#.........@........#..#..D.#',
      '#................................#',
      '##################################'],
      npcs: { 1: 'ashes', 3: 'vorg' } },
    cellar: { name: '鐘匠的地窖', biome: 'crypt', map: [
      '############################',
      '#+,,,,,,+#..........#,,,,,,#',
      '#,,,,,,,,#...b..b...#,,3,,,#',
      '#,,,1,,,,#..........#,,,,,,#',
      '#,,,,,,,,#....F.....##,,,,,#',
      '#+,,,,,,+#..............,,,#',
      '#####.####..........#,,,,,,#',
      '#.........A....M....#####.##',
      '#....2..............#......#',
      '#.........S...@.....#..4...#',
      '#~~~................#....D.#',
      '############################'],
      npcs: { 1: 'bellmaker', 2: 'lisUp', 3: 'sproutUp', 4: 'vorgUp' } },
    lastlight: { name: '傷口邊緣的最後一盞燈', biome: 'void', map: [
      '#########################',
      '#XXXXXXXXXXXXXXXXXXXXXXX#',
      '#XXXXXXX.........XXXXXXX#',
      '#XXXX.......b.......XXXX#',
      '#XX.....1...........M.XX#',
      '#X.....................X#',
      '#X...A.......@.......S.X#',
      '#XX...................XX#',
      '#XXXX.......D.......XXXX#',
      '#XXXXXXXX.......XXXXXXXX#',
      '#########################'],
      npcs: { 1: 'edwinLast' } },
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
      '#XXXX.........D.........XXXX#',
      '#XXXXXXXX...........XXXXXXXX#',
      '#############################'],
      npcs: { 1: 'kaenEdge', 2: 'lisEdge', 3: 'vorgEdge' } },
  };

  // ================================================================ state helpers
  G.huntedByOrder = (st) => { const s = st.story; return (s.rep.order <= -2 || G.hasF(st, 'attackedSeran') || st.boons.indexOf('pact_fallen') >= 0) && G.alive(st, 'seran') && !G.hasF(st, 'seranTurned') && st.boons.indexOf('pact_order') < 0 && !s.done.hunt; };
  G.zoneGoalText = function (st, z) {
    if (!z) return '';
    if (!z.goal) {
      if (!z.boss) return '';
      if (st.story.bossDone[z.id] && z.needFlag && !G.hasF(st, z.needFlag)) return '首領倒下了。還有事情沒有了結。';
      return `擊敗${(G.BOSSES[z.boss] || {}).name || '首領'}。`;
    }
    const t = z.goal.text;
    return typeof t === 'function' ? t(st) : t;
  };
  G.zoneDone = (st, id) => { const z = G.ZONES[id]; if (!z) return false; if (z.boss) return !!st.story.bossDone[id] && (!z.needFlag || G.hasF(st, z.needFlag)); return z.goal.done(st); };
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
    s.cleared = s.cleared || {};
    if (s.inHub) {
      const ids = G.ZONE_ORDER.filter((id) => G.ZONES[id].act === s.hubAct);
      const nx = ids.find((id) => !G.zoneDone(st, id) && G.zoneOpen(st, id)) || G.ZONE_ORDER.find((id) => !G.zoneDone(st, id) && G.zoneOpen(st, id));
      s.obj = nx ? `走向「下行之路」，前往「${G.ZONES[nx].name}」：${G.zoneGoalText(st, G.ZONES[nx])}` : '一切都結束了。';
      return;
    }
    const z = G.ZONES[s.zone];
    if (!z) return;
    const done = G.zoneDone(st, z.id);
    if (done && !s.cleared[z.id]) {
      s.cleared[z.id] = 1; s.restock = (s.restock || 0) + 1; s.gambles = 0;
      if (!G.PREVIEW) { G.log(st, `封印解開了。「${z.name}」的出口現在可以通過。`, 'good'); G.emit('unseal', {}); }
    }
    s.obj = done ? (z.boss ? '首領倒下了。走向階梯離開這裡。' : '封印解開了。走向出口的階梯，繼續往下。') : G.zoneGoalText(st, z);
  };
  // where the up-path of a zone leads: the previous zone of the same act, or the act's camp
  G.upTarget = function (st) {
    const s = st.story, z = G.ZONES[s.zone];
    if (!z || z.noUp) return null;
    const A = G.ACTS[z.act - 1];
    if (z.id === A.from) return G.hubKnown(st, z.act) ? { hub: z.act } : null;
    const i = G.ZONE_ORDER.indexOf(z.id), prev = G.ZONES[G.ZONE_ORDER[i - 1]];
    if (!prev || prev.act !== z.act || prev.noUp && prev.toHub) return G.hubKnown(st, z.act) ? { hub: z.act } : null;
    return { zone: prev.id };
  };
  // where you may go from the camp: the act's first zone, or any zone whose anchor fire you lit
  G.descentTargets = function (st, act) {
    const s = st.story, A = G.ACTS[act - 1], out = [];
    const ids = G.ZONE_ORDER.filter((id) => G.ZONES[id].act === act);
    const from = ids.indexOf(A.from);
    ids.forEach((id, i) => {
      if (i < from) return;
      const z = G.ZONES[id];
      let ok = false, why = '';
      if (id === A.from) ok = true;
      else if (z.boss) { const prev = ids[i - 1]; ok = G.zoneDone(st, prev) && !!(s.anchors && s.anchors[prev]); why = ok ? '' : '需要先通過上一個區域，並點燃它的歸火台'; }
      else { ok = !!(s.anchors && s.anchors[id]) && G.zoneOpen(st, id); why = ok ? '' : G.zoneOpen(st, id) ? '還沒有點燃這裡的歸火台' : '未開啟'; }
      out.push({ id, ok, why });
    });
    return out;
  };

  // ================================================================ entering places
  G.campEnterZone = function (st, id, opts) {
    const s = st.story, z = G.ZONES[id];
    s.inHub = false; s.zone = id; s.hubAct = z.act;
    s.visited[id] = (s.visited[id] || 0) + 1;
    st.depth = z.depth; st.biome = z.biome; st.mutators = []; st.reward = null;
    st.stats.maxDepth = Math.max(st.stats.maxDepth, st.depth);
    st.lootBonus = Math.floor(st.depth / 4);
    st.genSalt = s.visited[id] * 131;
    st.fell = false; st.onStairs = false; st.momentum = 0; st.extraTurn = false; st.floorKills = 0;
    st.plates = null; st.plateHome = null;
    for (const t of st.inv.skills) if (t) t.cdLeft = 0;
    G.discover('biomes', st.biome);
    G.recalc(st);
    st.undo = G.floorUndo(st);
    G.genFloor(st);
    if (G.descentEnter) G.descentEnter(st);
    if (opts && opts.atExit) {
      const sp = G.stairsAt(st), P = G.P(st);
      const c = sp && G.storyNear(st, sp[0], sp[1], 1, 1)[0];
      if (c) { P.x = c[0]; P.y = c[1]; G.updateAwake(st); }
    }
    const anchored = !(opts && opts.atExit) && opts && opts.atAnchor && G.arriveAtAnchor && G.arriveAtAnchor(st);
    if (G.revealFires) G.revealFires(st);
    G.campRefreshObjective(st);
    G.log(st, `${G.ACTS[z.act - 1].sub}・${z.name}`, 'depth');
    if (anchored) G.log(st, '你順著繩索滑下來，落在歸火台的火光裡。深淵又變了形狀——但你點燃的火都還亮著（已標在地圖上）。', 'good');
  };
  G.campEnterHub = function (st, act) {
    const s = st.story;
    s.inHub = true; s.hubAct = act || G.campAct(st); s.zone = null;
    s.hubKnown = s.hubKnown || {}; s.hubKnown[s.hubAct] = 1;
    const hid = G.hubFor(st, s.hubAct);
    s.hub = hid;
    if (hid === 'camp' || hid === 'ruins') G.sflag(st, 'knowsCamp');
    st.biome = G.HUBS[hid].biome; st.mutators = []; st.reward = null;
    st.onStairs = false; st.extraTurn = false;
    st.carry = null; st.collapse = null; st.plates = null;
    const P = G.P(st);
    P.burn = 0; P.poison = 0; P.bleed = 0; P.root = 0;
    G.heal(st, P, P.mhp); st.flask.charges = st.flask.max;
    if (st.lamp) st.lamp.oil = st.lamp.max;
    if (st.dread != null) st.dread = 0;
    for (const t of st.inv.skills) if (t) t.cdLeft = 0;
    G.recalc(st);
    G.genFloor(st);
    G.campRefreshObjective(st);
    G.log(st, `你回到了${G.HUBS[hid].name}。生命、血瓶與燈油都補滿了，恐懼也散去了。`, 'depth');
  };
  G.hubStock = function (st, hid) {
    const s = st.story;
    s.shops = s.shops || {};
    const r = s.restock || 0;
    if (!s.shops[hid] || s.shops[hid].r !== r) s.shops[hid] = { r, stock: G.genStock(st), candle: 1 };
    return s.shops[hid];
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
      else if (ch === 'M') { const sh = G.hubStock(st, s.hub); G.mkObj(st, 'merchant', x, y, { stock: sh.stock, shopKey: s.hub }); }
      else if (ch === 'A') G.mkObj(st, 'anvil', x, y);
      else if (ch === 'S') G.mkObj(st, 'altar', x, y);
      else if (ch === 'D' || ch === 'W') G.mkObj(st, 'descent', x, y);
      else if (ch === ':') { put(x, y, T.FLOOR); G.setCloud(st, x, y, 0, 0); }
      else if (/[1-9]/.test(ch)) {
        const who = H.npcs[ch];
        const sc = G.hubScene(st, who);
        if (sc) { const once = !!G.HUB_ONCE[sc]; G.mkObj(st, 'npc', x, y, { npc: G.HUB_NPC_LOOK[who] || who, scene: sc, persist: once ? 0 : 1, used: once && !!s.done[sc] }); }
      }
    }
    // ruins: smoke and ash
    if (s.hub === 'ruins') for (let i = 0; i < 40; i++) { const x = 2 + ((i * 7) % (W - 4)), y = 1 + ((i * 5) % (Hh - 2)); if (m.t[y * W + x] === T.FLOOR) m.t[y * W + x] = T.FIRE, m.tm[y * W + x] = 0; }
  };

  // ================================================================ zone content placement (called from genNormal)
  G.campPlace = function (st, R, spotFor, ctx) {
    const s = st.story, z = G.ZONES[s.zone];
    if (!z || !z.place) return;
    // every zone: an anchor fire (lets you come back from camp) and a little lamp oil
    G.sealPlace(st, R, spotFor, { t: 'anchor', at: 'mid' }, ctx);
    G.sealPlace(st, R, spotFor, { t: 'oil', n: z.dark ? G.OIL.darkPickups : G.OIL.pickups }, ctx);
    if (z.act >= 2 && !G.zs(st).sup_candle && G.chance(R, 0.45)) G.sealPlace(st, R, spotFor, { t: 'sup', sup: 'candle', at: 'far', guard: null }, ctx);
    for (const p of z.place) {
      if (p.when && !p.when(st)) continue;
      if (p.t === 'npc') {
        if (s.done[p.scene] && !p.repeat) continue;
        const c = spotFor(p.at || 'any');
        if (!c) continue;
        G.mkObj(st, 'npc', c[0], c[1], { npc: typeof p.npc === 'function' ? p.npc(st) : p.npc, scene: p.scene, qmark: 1, flagOnDone: p.flagOnDone });
        if (p.guard) G.storySquad(st, c[0], c[1], p.guard, { minD: 2 }).forEach((e) => { e.awake = false; });
      } else if (p.t === 'note') {
        const c = spotFor(p.at || 'any');
        if (c) G.mkObj(st, 'note', c[0], c[1], { note: p.id, used: !!s.notes[p.id] });
      } else if (p.t === 'item') {
        if (p.flag && G.hasF(st, p.flag)) continue;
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
      } else G.sealPlace(st, R, spotFor, p, ctx);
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
  G.QUEST_PICK = {
    q_lantern: (st) => { if (st.lamp) { st.lamp.max = Math.max(st.lamp.max, 300); st.lamp.lv = Math.max(st.lamp.lv || 0, 0); st.lamp.oil = Math.max(st.lamp.oil, 240); } },
    q_ledger: (st) => { G.sflag(st, 'knowsAslan'); G.addDread(st, 10); },
  };
  G.campQuestPickup = function (st, it) {
    const s = st.story;
    if (it.count) s[it.count] = (s[it.count] || 0) + 1;
    if (it.flag) G.sflag(st, it.flag);
    if (G.QUEST_PICK[it.id]) G.QUEST_PICK[it.id](st);
    G.jot(st, `取得：${it.name}`);
    G.campRefreshObjective(st);
    return it.text;
  };
  G.campOnBell = function () { /* ordered bells are handled by G.ringQuestBell */ };

  // ================================================================ hub conversations (persistent people)
  // hub scenes that happen once: afterwards the person is still there, but has nothing more to say
  G.HUB_ONCE = { kaen: 1, burnedCamp: 1, sproutSky: 1, lisSurface: 1, kaenSurface: 1 };
  G.HUB_NPC_LOOK = { edwin: 'edwin', prisoner2: 'prisoner', kaen: 'kaen', lis: 'lis', vorg: 'vorg', sprout: 'sprout', ashes: 'kaen' };
  G.hubScene = function (st, who) {
    const s = st.story;
    switch (who) {
      case 'edwin': return 'edwin';
      case 'prisoner2': return G.hasF(st, 'prisonerSaved') ? 'prisoner2' : null;
      case 'vorg': return G.hasF(st, 'vorgSaved') && G.alive(st, 'vorg') ? 'vorgHub' : null;
      case 'kaen': return G.alive(st, 'kaen') && s.fates.kaen !== 'hostile' ? (s.done.kaen ? 'kaenHub' : 'kaen') : null;
      case 'lis': return s.fates.lis === 'ally' ? 'lisHub' : null;
      case 'sprout': return 'sprout';
      // only the betrayal leaves him dying in the ashes; after a massacre, or once he is dead, there is no one here
      case 'ashes': return G.hasF(st, 'betrayCamp') && !G.hasF(st, 'massacre') && G.alive(st, 'kaen') && !s.done.burnedCamp ? 'burnedCamp' : null;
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
        if (G.alive(st, 'kaen') && s.fates.kaen !== 'hostile' && s.fates.kaen !== 'gone') lines.push('卡恩拄著刀，站在流亡者的最前面。'); else lines.push('營火旁沒有卡恩。只有一把插在地上的木刀。');
        if (G.alive(st, 'seran') && !G.hasF(st, 'seranTurned')) lines.push('瑟蘭的白燈在對面亮著，身後是整支灰燼聖騎團。'); else if (G.hasF(st, 'seranTurned') && G.alive(st, 'seran')) lines.push('瑟蘭獨自站在陰影裡。她沒有帶燈。');
        if (s.rep.choir >= 3) lines.push('你的影子裡，傳來低低的合唱。');
        if (s.broken) lines.push(`有些人看你的眼神，像在看一個騙子。你違背過 ${s.broken} 個誓言。`);
        lines.push(G.alive(st, 'kaen') && s.fates.kaen !== 'hostile' && s.fates.kaen !== 'gone' ? '「明天，你就要走過誓約之門了。」卡恩說，「在那之前，你想對誰說些什麼？」' : '營火劈啪作響。明天，你就要走過誓約之門了。在那之前，你想對誰說些什麼？');
        return lines.join('\n\n');
      },
      choices: (st) => {
        const s = S(st), out = [];
        if (G.alive(st, 'kaen') && s.fates.kaen !== 'hostile' && s.fates.kaen !== 'gone') out.push({ t: '對卡恩說：「不管我選哪扇門，我都會讓你們回家。」', run: (st) => { G.rep(st, 'fallen', 2); G.oath(st, 'home', '讓流亡者回家'); return END('卡恩看著你，很久。「我老了，聽過太多承諾。」他說，「但我選擇相信這一個。」'); } });
        if (G.hasF(st, 'seranTurned') && G.alive(st, 'seran')) out.push({ t: '對瑟蘭說：「跟我走。我們去找你姊姊的名字。」', run: (st) => { G.sflag(st, 'seranJoins'); return END('她沒有回答。但第二天早上，她站在了你的隊伍裡。'); } });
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

  // ================================================================ act III and the lonely descent: notes, cast, scenes
  Object.assign(G.NOTES, {
    n_ash1: { title: '井口要塞的值勤日誌', text: '升降機三百年沒有動過。但規矩是：每一班都要有人守著井口，火把不能熄。\n\n今天，鎖鏈動了。' },
    n_ash2: { title: '貼在牆上的通緝令', text: '第七百號。特徵：手背刻印。活捉者賞金三百。\n\n（賞金被劃掉了，旁邊改寫成：「宗主要親自見他。任何人不得傷他分毫——他的名字是陛下的。」）' },
    n_city1: { title: '宵禁告示', text: '宵禁鐘響之後，全城熄燈。灰燼會記得每一扇亮著的窗。\n\n又：名字是一切罪的根源。自即日起，市民請以編號相稱。' },
    n_city2: { title: '門框上的刻痕', text: '門框上刻著一道一道的身高記號，從很矮到比較高。\n\n每一道旁邊都寫著一個數字，沒有名字。最上面那一道，旁邊什麼都沒寫。' },
    n_city3: { title: '沒有寄出的信', text: '致第四一二〇號：\n\n我把你的名字寫在這裡，怕我也會忘記：\n\n（名字的位置被刮破了。刮得很用力，連紙都穿了。）' },
    n_plague1: { title: '隔離令', text: '咳出灰燼者，即日送往隔離區。\n不得探視。不得哀悼。不得呼喚其名。' },
    n_plague2: { title: '醫師的解剖筆記', text: '第十一具。和之前一樣：肺裡沒有灰。\n\n是字。很小很小的字，像是被嚼碎的名字。它們是從底下飄上來的。' },
    n_cath1: { title: '墜落之歌（鐘匠的歌譜）', text: '晨鐘，喚醒活著的人；\n昏鐘，送走死去的人；\n夜鐘，留給迷路的人；\n灰鐘——\n留給被丟下去的人。\n\n（歌譜邊緣有一行小字：「照這個順序敲。不然，鐘會記得你敲錯了。」）' },
    n_cath2: { title: '主教的懺悔（燒掉了一半）', text: '……陛下今年又年輕了一些。我們都假裝沒看見。\n\n每年祭品下井的前一夜，陛下都會單獨召見他們。出來的時候，祭品總是想不起自己的名字。' },
    n_cath3: { title: '大教堂的奠基銘文', text: '此堂建於傷口之上，以鎮深淵。——宗主阿斯蘭，立於第一年。\n\n銘文下方，同一個名字，被七百種不同的筆跡又刻了七百次。' },
    n_last1: { title: '插在崖邊的鏟子', text: '一把很舊的鏟子，木柄被手磨得發亮。\n\n柄上刻著：「第七百個坑。這次，我自己來挖。——E」' },
  });
  Object.assign(G.NPCS, {
    guard: { name: '井口守衛', title: '灰燼教團', color: '#e0c080', fac: 'order' },
    bellmaker: { name: '鐘匠奧蒂莉', title: '為七百次墜落敲過鐘的人', color: '#e8d0a0', fac: null },
    citizen: { name: '第三九〇七號', title: '灰燼之城的市民', color: '#b8b0a8', fac: null },
    doctor: { name: '鳥嘴醫師', title: '隔離區裡最後一個醫生', color: '#a8c0a0', fac: null },
    aslan: { name: '阿斯蘭', title: '初代宗主——第零號', color: '#f0d890', fac: 'order' },
    lift: { name: '鍛造者之梯', title: '載重一百人・目的地：家', color: '#ffb070', fac: null, object: true },
    edwinLast: { name: '守夜人的提燈', title: '掛在傷口邊緣', color: '#ffd890', fac: null, object: true },
    campfire: { name: '流亡者的營火', title: '旁邊插著一把木刀', color: '#ffb070', fac: null, object: true },
  });
  Object.assign(G.HUB_NPC_LOOK, { bellmaker: 'bellmaker', lisUp: 'lis', sproutUp: 'sprout', kaenUp: 'kaen', edwinLast: 'edwinLast' });
  const hs0 = G.hubScene;
  G.hubScene = function (st, who) {
    const s = st.story;
    switch (who) {
      case 'bellmaker': return 'bellmaker';
      case 'lisUp': return s.fates.lis === 'ally' && G.alive(st, 'lis') && (G.hasF(st, 'exilesFled') || G.hasF(st, 'lisFreed')) ? 'lisSurface' : null;
      case 'sproutUp': return G.hasF(st, 'exilesFled') ? 'sproutSky' : null;
      case 'kaenUp': return G.alive(st, 'kaen') && s.fates.kaen !== 'hostile' && s.fates.kaen !== 'gone' && G.hasF(st, 'exilesFled') ? 'kaenSurface' : null;
      case 'edwinLast': return 'edwinLast';
      default: return hs0(st, who);
    }
  };
  const S3 = (st) => st.story;
  const END3 = (text) => ({ end: text });
  const campAlive = (st) => !G.hasF(st, 'betrayCamp') && !G.hasF(st, 'massacre');
  Object.assign(G.SCENES, {
    // ---------------------------------------------------------------- the lift (after the colossus falls)
    lift: { npc: 'lift',
      text: (st) => `巨像倒下的地方，露出了一座黃銅與鐵鍊做成的升降機。齒輪已經裝好了。伊爾瑪的幽魂站在操縱桿旁邊。\n\n「三百年。」她說，「它能載一百個人。目的地是家——至少，我們是這麼寫的。」\n\n「但我沒辦法告訴你上面有什麼。我們沒有一個人上去過。」${campAlive(st) ? '\n\n你想起營地裡那些看著你的眼睛。' : '\n\n營地已經沒有人了。只剩下你。'}`,
      choices: (st) => {
        const out = [];
        if (campAlive(st)) out.push({ t: '「回營地叫所有人。我們一起上去。」', run: (st) => { G.sflag(st, 'liftAll'); G.sflag(st, 'liftChosen'); G.rep(st, 'fallen', 2); G.oath(st, 'surface', '帶流亡者活著回到地面'); G.campRefreshObjective(st); return END3('那天晚上，營地裡沒有人睡。他們把帳篷拆了，把鍋子綁在背上，把孩子抱在懷裡。\n\n卡恩最後一個踏上升降機。他回頭看了營火一眼，然後親手把它熄了。\n\n鎖鏈開始往上拉。很慢，很慢。'); } });
        out.push({ t: campAlive(st) ? '「我先一個人上去看看。等我的信號。」' : '一個人踏上升降機', run: (st) => { G.sflag(st, 'liftAlone'); G.sflag(st, 'liftChosen'); if (campAlive(st)) G.sflag(st, 'exilesBelow'); G.campRefreshObjective(st); return END3(campAlive(st) ? '卡恩看著你，很久。「我等過三十年，不差這幾天。」他說，「但如果你沒有回來……」\n\n他沒有說完。鎖鏈開始往上拉。' : '升降機只載了你一個人。它往上爬了很久很久，久到你開始懷疑，上面到底還有沒有東西。'); } });
        if (campAlive(st) && (S3(st).rep.order >= 2 || st.boons.indexOf('pact_order') >= 0)) out.push({ t: '叫所有人一起上來——然後偷偷點燃教團給你的信號火', run: (st) => { G.sflag(st, 'liftSignal'); G.sflag(st, 'liftChosen'); G.rep(st, 'order', 3); G.rep(st, 'fallen', -3); if (G.hasOath(st, 'fallen')) G.breakOath(st, 'fallen'); G.campRefreshObjective(st); return END3('信號火在你的袖子裡燒了一個小洞。沒有人注意到。\n\n小芽拉著你的手，問你天空是什麼顏色。你沒有回答。'); } });
        return out;
      } },
    // ---------------------------------------------------------------- arriving at the top
    liftTop: { npc: 'kaen',
      text: () => '升降機停下來的時候，你看見了光。\n\n不是太陽。是幾百支火把。\n\n井口被一座要塞圍著，城牆上站滿了灰燼狂信者。他們不驚訝——他們一直在等。三百年來，每一班都有人守著這口井，等著有人從底下爬上來。\n\n「淨化。」城牆上有人說。\n\n孩子們開始哭。卡恩拔出了他的木刀。',
      choices: (st) => {
        const s = S3(st), out = [];
        out.push({ t: '「擋住閘門！讓他們逃！」（和卡恩一起斷後）', run: (st, o) => {
          G.sflag(st, 'gateHeld'); G.sflag(st, 'exilesFled'); G.rep(st, 'fallen', 3); G.rep(st, 'order', -3);
          const x = o.x, y = o.y; o.dead = true; G.cleanup(st);
          G.spawnAlly(st, 'kaenAlly', x, y, { sid: 'kaen' });
          for (const sp of G.storyNear(st, x, y, 2, 1)) G.spawnAlly(st, 'exile', sp[0], sp[1]);
          if (s.fates.lis === 'ally' && G.alive(st, 'lis')) { const sp = G.storyNear(st, x, y, 1, 2)[0]; if (sp) G.spawnAlly(st, 'lis', sp[0], sp[1], { sid: 'lis' }); }
          G.storySquad(st, x, y, ['zealot', 'zealot', 'hound', 'hound', 'knight'], { minD: 4 });
          G.jot(st, '在井口斷後，讓流亡者逃進城裡。');
          return END3('「走！」卡恩吼著，「往城裡跑，別回頭！」\n\n流亡者們從你們兩個身邊衝了過去。火把像雨一樣落下來。\n\n「三十年前，」卡恩一刀劈開一個狂信者，「我站在這座牆上，把一個孩子推了下去。」他笑了，「這次換我站在下面。」\n\n（保護卡恩——他的生死，取決於你。）'); } });
        if (s.rep.order >= 0) out.push({ t: '「我是第七百號。我跟你們走——放了他們。」（交涉）', run: (st, o) => {
          G.sflag(st, 'exilesTaken'); G.fate(st, 'kaen', 'dead'); G.sflag(st, 'kaenExecuted'); G.rep(st, 'order', 2); G.rep(st, 'fallen', -6);
          if (G.hasOath(st, 'surface')) G.breakOath(st, 'surface');
          const x = o.x, y = o.y; o.dead = true; G.cleanup(st);
          if (s.fates.lis === 'ally' && G.alive(st, 'lis')) { s.fates.lis = 'hostile'; const sp = G.storyNear(st, x, y, 1, 2)[0]; if (sp) G.spawnFoe(st, 'lisFoe', sp[0], sp[1], { name: '莉絲', sid: 'lis' }); }
          G.addDread(st, 15);
          G.jot(st, '在井口交出了流亡者。卡恩被當場處決。');
          return END3('「當然。」城牆上的人說，「宗主想見你。至於他們——」\n\n他沒有說完。他不需要說完。\n\n卡恩沒有反抗。被押走之前，他只對你說了一句：「我也曾經以為，只要我聽話，就能救下幾個人。」\n\n你身後傳來一聲很短的聲音。然後是很長的安靜。'); } });
        if (s.rep.choir >= 3 || st.boons.indexOf('pact_choir') >= 0) out.push({ t: '讓你的影子把火把吃掉', run: (st, o) => {
          G.sflag(st, 'shadowFeast'); G.sflag(st, 'exilesFled'); G.rep(st, 'choir', 3); G.rep(st, 'fallen', -3); G.fate(st, 'kaen', 'gone');
          const x = o.x, y = o.y; o.dead = true; G.cleanup(st);
          G.addDread(st, 25);
          G.jot(st, '影子吃掉了城牆上的守衛——還有一半的流亡者。');
          return END3('你的影子站了起來，比城牆還高。\n\n火把一支一支地熄滅。尖叫聲一個一個地停止。等你回過神來，城牆上已經沒有人了——井口也是。\n\n活下來的流亡者不敢看你。卡恩抱著一個不再動的孩子，從你身邊走過。\n\n「這就是你帶我們回家的方法。」他說。他再也沒有回頭。'); } });
        return out;
      } },
    liftSignal: { npc: 'seran',
      text: (st) => `升降機停下來的時候，井口已經被火把照得像白天一樣。\n\n${G.alive(st, 'seran') && !G.hasF(st, 'seranTurned') ? '審判官瑟蘭站在最前面。她看著你，又看著你身後的流亡者。' : '一名灰燼主教站在最前面，對你行了一個禮。'}\n\n「辛苦了，聖徒。」\n\n卡恩轉過頭來看著你。他什麼都明白了。`,
      choices: (st) => [
        { t: '別開視線', run: (st, o) => { G.sflag(st, 'exilesTaken'); G.fate(st, 'kaen', 'dead'); G.rep(st, 'order', 2); G.rep(st, 'fallen', -4); if (G.hasOath(st, 'surface')) G.breakOath(st, 'surface'); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); st.gold += 150; G.addDread(st, 20); G.dropItem(st, x, y, G.genItem(st, { rarity: 3 })); return END3('你聽見了所有的聲音。你只是沒有看。\n\n有人把一袋金幣塞進你手裡，又在你的額頭上抹了一撮灰燼。\n\n「宗主會親自接見你。」他們說，「你是我們的英雄。」\n\n可是要塞的隊長看著你的眼神，和看流亡者的一模一樣。'); } },
        { t: '「我反悔了。」（拔劍）', run: (st, o) => { G.sflag(st, 'exilesFled'); G.sflag(st, 'gateHeld'); G.rep(st, 'order', -5); G.rep(st, 'fallen', 1); G.unpact(st, 'pact_order'); if (G.hasOath(st, 'order')) G.breakOath(st, 'order'); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); if (G.alive(st, 'seran') && !G.hasF(st, 'seranTurned')) G.spawnFoe(st, 'seranFoe', x, y, { name: '審判官瑟蘭', sid: 'seran', elite: ['shielded'] }); G.storySquad(st, x, y, ['zealot', 'zealot', 'hound'], { minD: 2 }); { const sp = G.storyNear(st, G.P(st).x, G.P(st).y, 1, 1)[0]; if (sp && G.alive(st, 'kaen')) G.spawnAlly(st, 'kaenAlly', sp[0], sp[1], { sid: 'kaen' }); } return END3('你把信號火丟在地上，用腳踩熄。\n\n「跑！」\n\n卡恩看了你一眼——那一眼裡有很多東西，但沒有原諒。然後他轉身，帶著所有人衝進了黑暗的街道。'); } },
      ] },
    liftAlone: { npc: 'guard',
      text: () => '升降機停下來的時候，一個年輕的守衛正在打瞌睡。他看見你，手裡的長矛掉在了地上。\n\n「有、有人上來了！」他對著要塞大喊，「從井裡！」\n\n警鐘開始響。你是三百年來，第一個從井裡爬上來的人。',
      choices: (st) => [
        { t: '在他喊來更多人之前讓他閉嘴', run: (st, o) => { G.rep(st, 'order', -1); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); G.storySquad(st, x, y, ['zealot', 'hound'], { minD: 3 }); return END3('他甚至沒有舉起長矛。\n\n警鐘還在響。'); } },
        { t: '「我是教團派下去的聖徒。」（說謊）', ok: S3(st).rep.order >= 1 || st.boons.indexOf('pact_order') >= 0, why: '你身上沒有教團的氣味', run: (st, o) => { G.rep(st, 'order', 1); o.dead = true; G.cleanup(st); return END3('守衛看見你額頭上的灰燼印記，立刻跪了下來。\n\n「聖、聖徒大人……要塞隊長在裡面。他會帶您去見宗主。」\n\n他不知道的是：要塞隊長收到的命令，是不管上來的是誰，都要活捉。'); } },
      ] },
    // ---------------------------------------------------------------- the cellar
    bellmaker: { npc: 'bellmaker',
      text: (st) => {
        const s = S3(st);
        if (!s.done.bell1) return '地窖裡掛滿了小小的銅鈴。一個駝背的老婦人坐在中間，用一把小錘子輕輕敲著其中一個。\n\n「我認得你的刻印。」鐘匠奧蒂莉說，眼睛沒有離開鈴鐺，「每一年，有人被丟下去的時候，都是我在大教堂敲鐘。七百次。」\n\n「你被丟下去的那天，我也在唱歌。你還記得嗎？」';
        return `奧蒂莉在擦一個很舊的鈴鐺。${G.hasF(st, 'exilesFled') ? '\n\n地窖裡擠滿了從井口逃出來的流亡者。孩子們在角落裡睡著了。' : '\n\n地窖很安靜。只有鈴鐺偶爾自己響一下。'}`;
      },
      choices: (st) => {
        const s = S3(st), out = [];
        if (!s.done.bell1) out.push({ t: '「你唱的是什麼歌？」', run: (st) => { s.done.bell1 = 1; G.quest(st, 'bells4', '墜落之歌', '在大教堂按照「晨、昏、夜、灰」的順序敲響四口鐘。'); G.jot(st, '墜落之歌：晨鐘、昏鐘、夜鐘、灰鐘。'); return END3('「墜落之歌。」她輕輕地哼了起來，「晨鐘，喚醒活著的人；昏鐘，送走死去的人；夜鐘，留給迷路的人；灰鐘——留給被丟下去的人。」\n\n「大教堂的四口鐘，要照這個順序敲，才會打開宗主之塔的門。教團忘了這件事。鐘可沒有忘。」'); } });
        if (!s.done.bell2) out.push({ t: '「我掉下去的時候……喊了什麼？」', run: (st) => { s.done.bell2 = 1; const m = G.storyMem(st); return END3(`她放下錘子，第一次看著你。\n\n「每一個掉下去的人都會喊。大部分喊『媽媽』，有些喊神，有些什麼都不喊。」她從架子上取下一本小冊子，翻到最後一頁。\n\n「你喊了一句很長的話。我記下來了。」\n\n${m ? `你看著那行字，頭痛欲裂——\n\n「${m}」` : '你看著那行字。那是你的名字——你早就知道了。'}`); } });
        out.push({ t: '「宗主是什麼樣的人？」', run: () => END3('「我小時候見過他一次。」奧蒂莉說，「我現在八十二歲了。」\n\n「他看起來，比那時候還年輕。」') });
        out.push({ t: '離開', run: () => END3('叮。') });
        return out;
      } },
    sproutSky: { npc: 'sprout',
      text: () => '小芽站在地窖的氣窗下面，仰著頭。外面的天空是灰色的，像一塊髒掉的布。\n\n他看了很久，然後轉過頭來看你。\n\n「這不是藍色。」他說。',
      choices: (st) => [
        { t: '「以前是。」', run: (st) => { S3(st).done.sky = 1; return END3('「那它去哪裡了？」\n\n你答不出來。他也沒有再問。'); } },
        { t: '「我會把它找回來。我保證。」', run: (st) => { G.oath(st, 'sky', '讓小芽看見藍色的天空'); G.rep(st, 'fallen', 1); return END3('他很認真地點頭，像是在把這句話收進一個很小的盒子裡。\n\n「那我等你。」他說，「藍色、藍色、藍色。」'); } },
      ] },
    lisSurface: { npc: 'lis',
      text: () => '莉絲坐在地窖的樓梯上，手裡轉著一支沒有箭頭的箭。\n\n「卡恩說太陽很亮，亮到會痛。」她說，「我上來三天了。一點都不痛。」\n\n「我好像比較想念營火。」',
      choices: () => [
        { t: '「我們會找到真正的天空。」', run: (st) => { G.rep(st, 'fallen', 1); return END3('「你每次都這樣說。」她把箭插回箭筒，「……但我每次都信。真煩。」'); } },
        { t: '離開', run: () => END3('她朝你揮揮手。') },
      ] },
    kaenSurface: { npc: 'kaen',
      text: () => '卡恩靠在地窖的牆上，斷臂的繃帶滲著血。他在削一把新的木刀。\n\n「我以為回家是一個地方。」他說，「結果上來之後，才發現它早就沒了。」\n\n「孩子們還活著。這樣就夠了。剩下的路，你得自己走了，刻印者——宗主的塔底下，那個傷口，只容得下一個名字。」',
      choices: (st) => [
        { t: '接過他的木刀', run: (st, o) => { G.dropItem(st, o.x, o.y + 1, G.genItem(st, { kind: 'weapon', rarity: 3 })); G.rep(st, 'fallen', 1); S3(st).done.kaenSurface = 1; o.used = true; return END3('「它砍不死什麼東西。」他說，「但每次你握著它，就會記得有一群人在等你。」'); } },
        { t: '離開', run: () => END3('他點點頭，繼續削他的刀。') },
      ] },
    citizen: { npc: 'citizen',
      text: (st) => `一個瘦得像影子的男人蹲在熄滅的街燈下，懷裡抱著一個睡著的孩子。他的手背上烙著一個數字：三九〇七。\n\n「別出聲。」他說，「宵禁的時候，說話會被聽見。被聽見，就會被記住。被記住的人……都會被叫去大教堂。」\n\n「你手上那個——那是刻印？」他盯著你的手，「我小時候也有一個名字。後來我把它忘了。大家都忘了。教團說這樣比較安全。」${G.hasF(st, 'knowsAslan') ? '\n\n你想起編年史上的「已食」。' : ''}`,
      choices: (st) => [
        { t: '把一半的燈油分給他（燈油 -60）', ok: st.lamp && st.lamp.oil >= 60, why: '你的燈油不夠', run: (st, o) => { st.lamp.oil -= 60; G.rep(st, 'fallen', 1); G.sflag(st, 'helpedCitizen'); const m = G.storyMem(st); o.dead = true; G.cleanup(st); return END3(`他用顫抖的手接過燈油，點亮了街燈。光照在孩子的臉上，孩子在夢裡笑了一下。\n\n「我想起來了。」他突然說，「我女兒的名字。我想起來了。」他哭了，「你也想起一點什麼吧，刻印者。」\n\n${m ? `「${m}」` : '你覺得心裡亮了一點。'}`); } },
        { t: '「你們的名字，是被宗主吃掉的。」', ok: G.hasF(st, 'knowsAslan'), why: '你還不知道這件事', run: (st, o) => { G.sflag(st, 'cityTold'); G.rep(st, 'order', -2); o.dead = true; G.cleanup(st); return END3('他看著你，很久。然後他把孩子抱得更緊了一點。\n\n「我知道。」他說，「大家都知道。只是沒有人說出來。」\n\n「謝謝你說出來。」他消失在黑暗的巷子裡。第二天，城裡有三扇窗戶在宵禁後亮著燈。'); } },
        { t: '離開', run: (st, o) => { o.dead = true; G.cleanup(st); return END3('你走開的時候，聽見他在哼一首很老的搖籃曲，沒有歌詞。'); } },
      ] },
    doctor: { npc: 'doctor',
      text: (st) => `一個戴著鳥嘴面具的醫師，跪在一排咳嗽的人中間。面具裡塞滿了乾薰衣草。\n\n「這不是瘟疫。」他頭也不抬地說，「是深淵在呼吸。教團每丟一枚刻印下去，底下就多一個洞。那些被嚼碎的名字，就從洞裡飄上來，飄進人的肺裡。」${S3(st).past === 'healer' ? '\n\n他突然停下來，盯著你看。「……你的手。我認得那雙手。你以前也戴過這個面具，對不對？」' : ''}`,
      choices: (st) => {
        const out = [
          { t: '把一瓶血瓶給最小的那個孩子（血瓶 -1）', ok: st.flask.charges > 0, why: '你沒有血瓶', run: (st, o) => { st.flask.charges--; G.rep(st, 'fallen', 1); st.sup.incense = (st.sup.incense || 0) + 2; o.used = true; return END3('孩子咳出了一口灰，然後第一次順暢地呼吸。\n\n醫師把兩束鎮魂香塞給你。「底下很黑。」他說，「害怕的時候點一根。這是我唯一能給的藥。」\n\n【獲得 2 根鎮魂香】'); } },
          { t: '「怎麼去大教堂？」', run: () => END3('「舊下水道。」他指著隔離區的深處，「教團封了閘門，但壓板還在。把石頭推上去，閘門就會開。小心推——那些石頭一動就停不下來。」') },
          { t: '搶走他的藥箱', run: (st, o) => { G.sflag(st, 'cruel'); G.rep(st, 'choir', 1); st.gold += 60; st.sup.incense = (st.sup.incense || 0) + 3; o.dead = true; G.cleanup(st); G.addDread(st, 10); return END3('他沒有反抗。他只是轉過身，繼續跪在那些咳嗽的人中間，用空空的雙手按著他們的背。'); } },
        ];
        if (S3(st).past === 'healer' && S3(st).mem < 4) out.unshift({ t: '「告訴我，我以前是誰。」', run: (st) => { const m = G.storyMem(st); return END3(`「你是我的老師。」他說，「你教我怎麼分辨柳樹皮和毒芹。然後有一天，你把證據寫成了傳單——」\n\n${m ? `「${m}」` : ''}`); } });
        return out;
      } },
    // ---------------------------------------------------------------- the truth at the top of the spire
    aslan: { npc: 'aslan',
      text: (st) => `灰燼宗主的鎧甲碎了。裡面不是一個人——是七百年。\n\n一個乾得像紙的老人從鎧甲裡爬出來，皮膚底下有無數細小的字在蠕動。他抬頭看你，眼睛年輕得可怕。\n\n「第七百號。」阿斯蘭說，「你知道我吃了多少個名字嗎？每一個。每一個丟下去的人，我都先嚐一半。剩下的一半，才餵給底下那個東西。」\n\n「它吃不飽，所以它醒了。我吃得太飽，所以我死不了。」他笑了，「你是我心臟的最後一塊。吃掉你，我就能再活一百年。」${G.hasF(st, 'cityTold') ? '\n\n塔外傳來聲音。城裡亮了很多燈。' : ''}`,
      choices: (st) => {
        const s = S3(st), out = [];
        out.push({ t: '「結束了。」（殺了他）', run: (st, o) => { G.sflag(st, 'aslanDead'); G.sflag(st, 'aslanDone'); G.rep(st, 'order', -3); o.dead = true; G.cleanup(st); G.campRefreshObjective(st); G.jot(st, '殺死了阿斯蘭。從今天起，不會再有人被丟下去。'); return END3('他沒有掙扎。他化成灰的時候，七百個細小的字從他的皮膚裡飛出來，像一群終於醒來的蛾子，往塔底飛去。\n\n不會再有人被丟下去了。\n\n可是，底下那個東西也不會再被餵食了。塔在震動。大教堂的祭壇底下，傷口裂開了。\n\n你知道你得下去。一個人。'); } });
        if (s.mem < 4) out.push({ t: '「把你吃掉的，還給我。」', run: (st, o) => { G.sflag(st, 'aslanReturned'); G.sflag(st, 'aslanDone'); const a = G.storyMem(st); const b = G.storyMem(st); o.dead = true; G.cleanup(st); G.campRefreshObjective(st); return END3(`他愣了一下，然後笑得很難看。「沒有人這樣要求過。」\n\n他把乾枯的手按在你的刻印上。有什麼東西從他的身體裡流回你的身體——他每還一個字，就老一歲。\n\n「${a || ''}」\n\n「${b || ''}」\n\n等你睜開眼睛，地上只剩下一件空的長袍。`); } });
        out.push({ t: '戴上他的灰燼之冠（你來坐這個位子）', run: (st, o) => { G.sflag(st, 'crown'); G.sflag(st, 'crown2'); G.sflag(st, 'aslanDone'); G.rep(st, 'choir', 2); G.rep(st, 'fallen', -3); G.addDread(st, 20); o.dead = true; G.cleanup(st); G.dropItem(st, o.x, o.y, G.genItem(st, { kind: 'helm', rarity: 3 })); G.campRefreshObjective(st); return END3('冠冕還是溫的。你戴上它的瞬間，聽見了七百個名字在你的腦子裡說話——它們在求你，也在恨你。\n\n阿斯蘭看著你，像在看一面鏡子。\n\n「歡迎。」他說，然後就碎了。'); } });
        if (G.alive(st, 'seran') && (G.hasF(st, 'seranTurned') || s.rep.order >= 2)) out.push({ t: '「讓瑟蘭來審判他。」', run: (st, o) => { G.sflag(st, 'seranJudged'); G.sflag(st, 'aslanDone'); G.sflag(st, 'aslanDead'); G.rep(st, 'order', 1); o.dead = true; G.cleanup(st); G.campRefreshObjective(st); return END3('瑟蘭走進塔頂的房間。她看著那個她跪了一輩子的人。\n\n「我姊姊的名字。」她說，「你吃掉的那一半。它是什麼？」\n\n阿斯蘭想了很久。「我不記得了。」他說，「太多了。」\n\n瑟蘭舉起了她的提燈。她沒有再說話。'); } });
        return out;
      } },
    // ---------------------------------------------------------------- the lonely camp at the edge of the wound
    edwinLast: { npc: 'edwinLast',
      text: (st) => `傷口的邊緣，插著一根木樁。木樁上掛著一盞你認得的提燈——守夜人艾德溫的燈。\n\n燈還亮著。旁邊有一個新挖的坑，坑裡什麼都沒有。\n\n這裡沒有營火，沒有人等你。${S3(st).done.edwinLamp ? '' : '\n\n燈下壓著一張紙條。'}`,
      choices: (st) => {
        const s = S3(st), out = [];
        if (!s.done.edwinLamp) out.push({ t: '讀紙條，取下他的燈（燈油上限 +80）', run: (st) => { s.done.edwinLamp = 1; if (st.lamp) { st.lamp.max += 80; st.lamp.oil = st.lamp.max; } G.jot(st, '艾德溫比你先下來了。他留下了他的燈。'); return END3('「孩子：\n\n我挖了六百九十九個坑。第七百個，我想自己來挖——不是給你的。是給我自己的。我想看看，坑的底下到底有什麼。\n\n燈留給你。底下很黑，比你想的還黑。\n\n如果有一天，不再需要挖了——記得回來告訴我。我會在下面聽。\n\n——E」\n\n【燈油上限 +80】'); } });
        out.push({ t: '在坑邊坐一會兒', run: (st) => { G.heal(st, G.P(st), 999); return END3('你坐了很久。風從傷口底下吹上來，帶著很多很多的聲音。\n\n其中一個，好像在說「繼續走」。'); } });
        return out;
      } },
  });
  // the lake's ice breaks after you look into the mirror
  const choose0 = G.storyChoose;
  G.storyChoose = function (st, o, sceneId, idx) {
    const r = choose0(st, o, sceneId, idx);
    if (r && r.end != null && st.mode === 'story' && st.story && st.story.zone === 'lake' && sceneId === 'mirror' && !st.collapse) G.startCollapse(st, 12);
    return r;
  };

  // ================================================================ quests (journal entries)
  G.quest = function (st, id, name, text) { const s = st.story; s.quests = s.quests || {}; if (!s.quests[id]) { s.quests[id] = { name, text, done: false }; G.jot(st, `任務：${name}——${text}`); G.emit('quest', { name }); } };
  G.questDone = function (st, id) { const q = st.story.quests && st.story.quests[id]; if (q && !q.done) { q.done = true; G.jot(st, `完成：${q.name}`); } };

  // ================================================================ story-mode start
  G.campStart = function (st) {
    const s = st.story;
    s.unlocked = {}; s.visited = {}; s.bossDone = {}; s.notes = {}; s.quests = {}; s.anchors = {}; s.hubKnown = {}; s.zs = {}; s.cleared = {}; s.restock = 0;
    G.lampInit(st);
    G.campEnterZone(st, 'well');
  };
  // called when a boss in the campaign dies
  G.campBossDown = function (st) {
    const s = st.story, z = G.ZONES[s.zone];
    if (!z || !z.boss) return;
    s.bossDone[z.id] = 1;
    if (z.id === 'regent') G.unlockFeature(st, 'ascend');
    const P = G.P(st);
    if (z.id === 'colossus') { G.questDone(st, 'lift'); const sp = G.storyNear(st, P.x, P.y, 1, 2)[0]; if (sp) G.mkObj(st, 'npc', sp[0], sp[1], { npc: 'lift', scene: 'lift', qmark: 1 }); G.objective(st, '巨像倒下了。升降機就在那裡。'); }
    if (z.id === 'patriarch' || z.id === 'spire') { const sp = G.storyNear(st, P.x, P.y, 1, 2)[0]; if (sp) G.mkObj(st, 'npc', sp[0], sp[1], { npc: 'aslan', scene: 'aslan', qmark: 1 }); G.objective(st, '宗主的鎧甲裡，還有東西在動。'); }
    G.campRefreshObjective(st);
  };
  // where the stairs of a zone lead
  G.campNextZone = function (st) {
    const i = G.ZONE_ORDER.indexOf(st.story.zone);
    return i >= 0 && i + 1 < G.ZONE_ORDER.length ? G.ZONE_ORDER[i + 1] : null;
  };
  // what taking the exit of the current zone does: { zone } or { hub: act }
  G.exitTarget = function (st) {
    const z = G.ZONES[st.story.zone];
    if (!z || z.final) return null;
    if (z.toHub) return { hub: z.act };
    const next = G.campNextZone(st), nz = next && G.ZONES[next];
    if (!nz) return null;
    if (nz.act !== z.act) { const A = G.ACTS[nz.act - 1]; return A.arrive === next ? { zone: next } : { hub: nz.act }; }
    return { zone: next };
  };
})();
