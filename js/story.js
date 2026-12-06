'use strict';
// 故事：《第七百號》
// 每年，地表的灰燼教團把一名「刻印者」丟進深淵。刻印會一點一點吃掉你的名字。
// 三股勢力都想要你手上的刻印——而你只想知道自己是誰。
// 每次冒險：你的過去、你的名字、以及一個隱藏的真相都是隨機的；每個選擇都會被世界記住。
(function () {
  // ================================================================ cast
  G.NPCS = {
    prisoner: { name: '第六百九十九號', title: '被遺忘的囚徒', color: '#c8b8a0', fac: null },
    lis: { name: '莉絲', title: '燼火斥候', color: '#e8a060', fac: 'fallen' },
    seran: { name: '審判官瑟蘭', title: '灰燼教團', color: '#f0e0b0', fac: 'order' },
    prophet: { name: '無面先知', title: '低語聖歌團', color: '#b890ff', fac: 'choir' },
    kaen: { name: '卡恩', title: '燼火營地的獨臂老兵', color: '#d09060', fac: 'fallen' },
    regent: { name: '骨冠領主的殘影', title: '上一位鑰匙', color: '#f4e4b4', fac: null },
    mirror: { name: '記憶之鏡', title: '映出你忘記的東西', color: '#c0e0ff', fac: null, object: true },
    gate: { name: '誓約之門', title: '四扇門，一條命', color: '#ffd070', fac: null, object: true },
    ghostchild: { name: '幽魂孩童', title: '在找自己的名字', color: '#c8e8ff', fac: null },
    deserter: { name: '教團逃兵', title: '把灰燼徽章扔進了深淵', color: '#c0b090', fac: 'order' },
    oracle: { name: '盲眼占卜師', title: '看得見還沒發生的事', color: '#d8b0ff', fac: null },
    hollow: { name: '空殼騎士', title: '某一年的刻印者', color: '#a8b0c0', fac: null },
    zealotw: { name: '負傷的狂信者', title: '灰燼教團', color: '#e0c080', fac: 'order' },
    initiate: { name: '年輕的信徒', title: '想逃離聖歌團', color: '#c0a0e0', fac: 'choir' },
  };
  G.FACTIONS = {
    order: { name: '灰燼教團', color: '#f0d090', desc: '地表的教會。每年把一名刻印者丟進深淵，只為了「封印」。他們相信犧牲是唯一的救贖。' },
    choir: { name: '低語聖歌團', color: '#b890ff', desc: '崇拜深淵底部之物的信徒。他們想要一個容器，讓沉睡者醒來。' },
    fallen: { name: '燼火流亡者', title: '燼火', color: '#e8a060', desc: '活下來的前刻印者與逃犯。他們在深淵裡點起一團不熄的火，夢想著回到地面。' },
  };
  G.REP_WORDS = (v) => v <= -4 ? ['死敵', '#ff5050'] : v <= -2 ? ['敵視', '#ff8a60'] : v < 1 ? ['陌生', '#a09aa8'] : v < 3 ? ['認可', '#c8d8a0'] : v < 5 ? ['信任', '#90e0a0'] : ['誓盟', '#f2d256'];

  // ================================================================ your past (random each run)
  G.PASTS = {
    soldier: { name: '逃兵', bonus: ['maxHpPct', 4], btxt: '每段記憶：最大生命 +4%',
      frags: ['北境的城牆。雪落在你的頭盔上，你身邊的人在發抖——你把自己的斗篷給了他。',
        '命令下來了：燒掉那座不肯納貢的村子。你看著火把，手在抖。',
        '你沒有點火。你帶著那個發抖的朋友逃進了森林。三天後，獵犬找到了你們。',
        '教團的審判庭。他們問你為什麼違抗。你說：「因為他們也是人。」法官笑了，在你手背烙下刻印。'],
      end: '你曾經是一名拒絕點火的士兵。這一次，你也沒有。' },
    healer: { name: '瘟疫醫師', bonus: ['flaskHeal', 2], btxt: '每段記憶：血瓶回復 +2',
      frags: ['鳥嘴面具裡塞滿了乾薰衣草。下城區的病人排到了河邊。',
        '你發現瘟疫不是天譴——是教團封了井，逼窮人喝河水。',
        '你把證據寫成了傳單。第二天，整個下城區被灰燼淨化了。',
        '你跪在焦黑的街上，手裡還捏著沒發完的藥。他們說你是瘟疫的源頭，在你手背烙下刻印。'],
      end: '你曾經是一名醫師。你治不好那座城，但你沒有忘記他們。' },
    thief: { name: '竊賊', bonus: ['matFind', 1], btxt: '每段記憶：通貨掉落率 +10%',
      frags: ['灰燼大教堂的屋頂。月光下，你數著守衛的腳步。',
        '聖物庫的最深處，有一枚還在發燙的印記，像心臟一樣跳動。',
        '你伸手拿它。它咬住了你——燒進你的皮膚，再也拿不下來。',
        '教團沒有審判你。主教只是看著你的手，輕聲說：「它選了你。今年的祭品，就是你。」'],
      end: '你曾經是一名竊賊。你偷走的那個印記，最後偷走了你——直到你搶了回來。' },
    priest: { name: '前教團神父', bonus: ['castBlock', 1], btxt: '每段記憶：施放技能時格擋 +1',
      frags: ['你在灰燼大教堂的禁書室裡，讀到一本不該存在的編年史。',
        '每一年的祭品名單。七百個名字，被墨水一個一個塗黑。',
        '編年史的最後一頁寫著：「封印從未成功。深淵以名字為食，而我們餵養它。」',
        '你向主教質問。他沒有反駁，只是遞給你一枚刻印：「那就親眼去看吧。」你接了下來。'],
      end: '你曾經是一名神父。你自願走進深淵，只為了知道真相。' },
    parent: { name: '代替孩子的雙親', bonus: ['lowHpDmg', 1], btxt: '每段記憶：生命低於一半時傷害 +1',
      frags: ['一個小小的手掌，握著你的手指。窗外是灰色的雪。',
        '抽籤的那天，教團的使者在你家門口停了下來。名單上是你孩子的名字。',
        '你在審判官面前跪了一整夜。最後她說：「刻印只認一個人。你可以代替。」',
        '烙鐵落下的時候，你一直看著人群裡那雙哭紅的眼睛。你答應過要回去。'],
      end: '你曾經是一個父親，或一個母親。你答應過要回去。' },
  };
  G.TRUE_NAMES = ['艾希', '洛恩', '薇拉', '卡西安', '伊瑟', '奧倫', '米蕾', '諾瓦', '賽倫', '黎恩', '塔莉亞', '葛溫'];
  G.TWISTS = {
    seranSister: { name: '瑟蘭的姊姊', desc: '第六百九十九號是審判官瑟蘭的姊姊。' },
    kaenOrder: { name: '卡恩的過去', desc: '卡恩曾是教團的審判官，親手把第一批刻印者推下深淵。' },
    prophetKey: { name: '先知的真身', desc: '無面先知是第一位刻印者——它就是深淵本身的聲音。' },
  };

  // ================================================================ endings
  G.ENDINGS = {
    seal: { name: '封印', desc: '與教團同行，把自己鎖進深淵之門。' },
    awaken: { name: '甦醒', desc: '成為容器，讓沉睡者睜開眼睛。' },
    exodus: { name: '歸途', desc: '打開上行之門，帶著流亡者回到地面。' },
    unbound: { name: '我名', desc: '想起自己的名字，打碎刻印，走自己的路。' },
    usurper: { name: '篡位', desc: '背叛所有人，奪走深淵的王座。' },
    nameless: { name: '無名', desc: '什麼都沒有改變。你成了下一個傳說。' },
  };

  // ================================================================ state
  G.storyInit = function (st, R) {
    const pasts = Object.keys(G.PASTS), tw = Object.keys(G.TWISTS);
    st.story = {
      rep: { order: 0, choir: 0, fallen: 0 },
      flags: {}, mem: 0, past: G.pick(R, pasts), tname: G.pick(R, G.TRUE_NAMES), twist: G.pick(R, tw), twistKnown: false,
      fates: {}, met: {}, oaths: [], broken: 0, done: {}, path: null, pending: null,
      obj: '活下去。弄清楚手上的刻印是什麼。', sideDone: {}, journal: [],
    };
  };
  const S = (st) => st.story;
  G.rep = function (st, f, n) {
    const s = S(st); if (!s) return;
    s.rep[f] = Math.max(-6, Math.min(8, (s.rep[f] || 0) + n));
    if (!G.PREVIEW) G.emit('rep', { f, n });
  };
  G.sflag = (st, k, v) => { S(st).flags[k] = v === undefined ? 1 : v; };
  G.hasF = (st, k) => !!(S(st) && S(st).flags[k]);
  G.fate = (st, npc, v) => { S(st).fates[npc] = v; };
  G.alive = (st, npc) => { const f = S(st).fates[npc]; return f !== 'dead' && f !== 'captured'; };
  G.objective = (st, t) => { S(st).obj = t; G.jot(st, '目標：' + t); };
  G.jot = (st, t) => { const s = S(st); s.journal.push({ d: st.depth, t }); if (s.journal.length > 40) s.journal.shift(); };
  G.oath = (st, id, text) => { const s = S(st); if (!s.oaths.some((o) => o.id === id)) { s.oaths.push({ id, text, kept: null }); G.jot(st, '立誓：' + text); } };
  G.hasOath = (st, id) => S(st).oaths.some((o) => o.id === id && o.kept === null);
  G.breakOath = function (st, id) {
    const o = S(st).oaths.find((x) => x.id === id && x.kept === null);
    if (!o) return;
    o.kept = false; S(st).broken++;
    if (st.boons.indexOf('oathbreaker') < 0) st.boons.push('oathbreaker');
    G.recalc(st);
    G.log(st, `你違背了誓言：${o.text}`, 'bad');
    G.jot(st, '背誓：' + o.text);
  };
  G.keepOath = (st, id) => { const o = S(st).oaths.find((x) => x.id === id && x.kept === null); if (o) { o.kept = true; G.jot(st, '守誓：' + o.text); } };
  G.pact = function (st, id) { if (st.boons.indexOf(id) < 0) st.boons.push(id); G.recalc(st); };
  G.unpact = function (st, id) { const i = st.boons.indexOf(id); if (i >= 0) { st.boons.splice(i, 1); G.recalc(st); } };
  // memory fragments: your own past, recovered piece by piece
  G.storyMem = function (st) {
    const s = S(st), P = G.PASTS[s.past];
    if (s.mem >= 4) return null;
    const t = P.frags[s.mem];
    s.mem++;
    G.recalc(st);
    G.jot(st, `記憶 ${s.mem}/4：${t}`);
    if (s.mem >= 4) { G.jot(st, `你想起了自己的名字：${s.tname}。`); G.emit('text', { x: G.P(st).x, y: G.P(st).y, t: s.tname, c: '#ffe8a0' }); }
    return s.mem >= 4 ? `${t}\n\n……你想起來了。你的名字是——「${s.tname}」。` : t;
  };
  G.storyMods = function (st, add) {
    const s = S(st); if (!s) return;
    const P = G.PASTS[s.past];
    if (s.mem && P) add(P.bonus[0], P.bonus[1] * s.mem);
  };
  G.nameKnown = (st) => S(st) && S(st).mem >= 4;
  G.youName = (st) => (G.nameKnown(st) ? S(st).tname : '第七百號');

  // ================================================================ spawning helpers
  function near(st, x, y, n, minD) {
    const out = [];
    for (let r = minD || 1; r <= 6 && out.length < n; r++) {
      for (let dy = -r; dy <= r && out.length < n; dy++) for (let dx = -r; dx <= r && out.length < n; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = x + dx, ny = y + dy;
        if (!G.walkable(st, nx, ny, null) || G.entAt(st, nx, ny) || G.TERR[G.tile(st, nx, ny)].hazard) continue;
        out.push([nx, ny]);
      }
    }
    return out;
  }
  G.storyNear = near;
  G.spawnFoe = function (st, type, x, y, o) {
    o = o || {};
    if (type === 'seranFoe' && G.hasF(st, 'seranWeak')) o.hpMul = 0.6;
    const e = G.mkEnemy(st, st, type, x, y, { awake: true, pack: 77, elite: o.elite || null, rare: o.name || null, hpMul: o.hpMul || null });
    if (o.sid) e.storyId = o.sid;
    G.emit('summon', { x, y, c: '#ff6050' });
    return e;
  };
  G.spawnAlly = function (st, type, x, y, o) {
    o = o || {};
    const a = G.mkAlly(st, type, x, y, { sid: o.sid || null });
    const sc = Math.pow(G.ws(st), 1.2);
    a.hp = a.mhp = Math.round(G.ALLIES[type].hp * sc) + G.mod(st, 'allyHp');
    a.adm = Math.round(G.ALLIES[type].dmg * G.ws(st)) + G.mod(st, 'allyDmg');
    G.emit('summon', { x, y, c: '#80e8a0' });
    return a;
  };
  function squad(st, x, y, kinds, opts) {
    const spots = near(st, x, y, kinds.length, (opts && opts.minD) || 2);
    return kinds.map((k, i) => spots[i] ? G.spawnFoe(st, k, spots[i][0], spots[i][1], { elite: st.depth >= 6 && i === 0 ? G.rollElites(st, st, k).slice(0, 1) : null }) : null).filter(Boolean);
  }
  G.storySquad = squad;
  function turnFoe(st, o, type, name, opts) {
    // an NPC object becomes a hostile, named enemy in place
    const x = o.x, y = o.y;
    o.dead = true; G.cleanup(st);
    const e = G.spawnFoe(st, type, x, y, Object.assign({ name, sid: o.npc }, opts || {}));
    return e;
  }
  function turnAlly(st, o, type) {
    const x = o.x, y = o.y;
    o.dead = true; G.cleanup(st);
    return G.spawnAlly(st, type, x, y, { sid: o.npc });
  }

  // ================================================================ scenes
  // scene: { npc, text(st,o) -> string, choices(st,o) -> [{ t, ok?, why?, run(st,o) -> next scene id | {end:text} | null }] }
  const END = (text) => ({ end: text });
  const pastName = (st) => G.PASTS[S(st).past].name;
  G.SCENES = {
    // ---------------------------------------------------------------- depth 1
    prisoner: { npc: 'prisoner',
      text: () => '一個被鐵鍊鎖在牆上的人，瘦得只剩骨頭。他的手背上，有一枚和你一模一樣的刻印——已經黯淡成灰色。\n\n「又一個……」他咧開乾裂的嘴，「他們每年都丟一個下來。你知道刻印在吃什麼嗎？名字。先是名字，然後是臉，最後是你為什麼活著。」\n\n「我已經想不起自己是誰了。」',
      choices: (st) => [
        { t: '「我會讓你解脫。」（結束他的痛苦）', run: (st) => { G.fate(st, 'prisoner', 'dead'); G.sflag(st, 'prisonerMercy'); const m = G.storyMem(st); return END(`他閉上眼，像是在等這一刻很久了。\n\n他死去的瞬間，兩枚刻印同時發燙——一段不屬於他的記憶湧進你的腦海。那是你的。\n\n「${m}」`); } },
        { t: '把一瓶血瓶給他（血瓶 -1）', ok: st.flask.charges > 0, why: '你沒有血瓶', run: (st) => { st.flask.charges--; G.fate(st, 'prisoner', 'alive'); G.sflag(st, 'knowsCamp'); G.rep(st, 'fallen', 1); G.sflag(st, 'prisonerSaved'); return END('他顫抖著喝下去，眼裡第一次有了光。\n\n「往下走……第六層，有一團不會熄滅的火。那裡的人不屬於教團，也不屬於底下那個東西。告訴卡恩，六百九十九號還活著。」\n\n他用指甲在牆上刻下一道記號，像是怕自己又忘了。'); } },
        { t: '翻他的口袋', run: (st, o) => { st.gold += 15; G.dropItem(st, o.x, o.y, G.mkMat(st, 'whet', 1)); G.rep(st, 'choir', 1); G.sflag(st, 'cruel'); return END('他沒有反抗，只是看著你。\n\n「深淵會記得你的。」他說，「它最喜歡你這種人。」\n\n黑暗深處，好像有什麼東西輕輕地笑了。'); } },
        { t: '轉身離開', run: () => END('鍊子在你身後輕輕晃動。他沒有再說話。') },
      ] },
    // ---------------------------------------------------------------- depth 2
    lis: { npc: 'lis',
      text: (st) => `一把短刀抵上你的喉嚨。刀的主人是個滿臉煤灰的年輕女人，眼神像受傷的狼。\n\n「教團的狗？」她盯著你的刻印，愣了一下，「……不，你是今年的祭品。」\n\n遠處傳來獵犬的吠聲和鐵靴的聲音。灰燼教團的獵犬隊，正沿著她的血跡追下來。${G.hasF(st, 'knowsCamp') ? '\n\n你想起囚徒說的那團火。她手臂上，也燒著同樣的火焰紋。' : ''}`,
      choices: (st) => [
        { t: '「我幫你擋住他們。」', run: (st, o) => {
          const a = turnAlly(st, o, 'lis'); G.fate(st, 'lis', 'ally'); G.rep(st, 'fallen', 2); G.rep(st, 'order', -1);
          squad(st, a.x, a.y, ['zealot', 'zealot', 'hound'], { minD: 3 });
          G.oath(st, 'lis', '把莉絲的信物交給燼火營地的卡恩');
          G.objective(st, '活過獵犬隊的追殺。然後找到第六層的燼火營地。');
          return END('她愣了一下，然後把刀收起來，塞給你一枚燒焦的木牌。\n\n「如果我死了，把這個交給卡恩。第六層，燼火營地。」\n\n吠聲近了。她拉滿了弓：「別讓我後悔相信祭品。」'); } },
        { t: '「獵犬在這裡！」（把她交給教團）', run: (st, o) => {
          G.fate(st, 'lis', 'captured'); G.sflag(st, 'betrayLis'); G.rep(st, 'order', 2); G.rep(st, 'fallen', -3);
          const x = o.x, y = o.y; o.dead = true; G.cleanup(st);
          st.gold += 30 + st.depth * 4; G.dropItem(st, x, y, G.genItem(st, { rarity: 2 }));
          G.objective(st, '教團注意到你了。繼續往下走。');
          return END('獵犬隊的鐵靴包圍了她。她沒有尖叫，只是一直看著你，直到她被拖進黑暗。\n\n帶隊的狂信者丟給你一袋金幣：「審判官會記得你的虔誠，祭品。」'); } },
        { t: '先下手為強（攻擊她）', run: (st, o) => { turnFoe(st, o, 'lisFoe', '莉絲'); G.rep(st, 'fallen', -3); G.rep(st, 'choir', 1); G.sflag(st, 'attackedLis'); return END('她的眼神從驚訝變成憤怒。\n\n「果然——祭品都是一樣的。」'); } },
        { t: '「我誰也不幫。」', run: (st, o) => { const x = o.x, y = o.y; o.dead = true; G.cleanup(st); G.fate(st, 'lis', 'gone'); squad(st, x, y, ['zealot', 'hound'], { minD: 4 }); return END('她啐了一口，消失在黑暗裡。\n\n但獵犬隊沒有分辨誰是誰——牠們聞到的是刻印的味道。'); } },
      ] },
    // ---------------------------------------------------------------- depth 3
    prophet: { npc: 'prophet',
      text: (st) => `一座用骨頭堆成的聖壇。聖壇上沒有神像，只有一張沒有五官的白色面具，懸浮在半空中。\n\n你還沒開口，聲音就直接在你的腦子裡響起：\n\n「你聞起來像一扇門，${G.youName(st)}。」\n\n「教團說你是鎖。流亡者說你是鑰匙。他們都錯了——你是一個邀請。」\n\n「讓我們進到你身體裡一點點。只要一點點，你就再也不必害怕。」`,
      choices: (st) => [
        { t: '接受「低語之契」（傷害大幅提升，最大生命 -15%）', run: (st) => { G.pact(st, 'pact_choir'); G.rep(st, 'choir', 3); G.oath(st, 'choir', '讓沉睡者醒來'); G.objective(st, '低語說：往下走。在最深處，張開你的身體。'); return END('面具輕輕貼上你的臉，又滑落。你的影子多了一個不屬於你的輪廓。\n\n從此以後，你殺戮的時候，會聽見有人在你耳邊合唱。'); } },
        { t: '「離我的腦子遠一點。」', run: (st) => { G.rep(st, 'choir', -1); return END('「你會回來的。」聲音笑著，「每一個都會。」'); } },
        { t: '砸碎聖壇', run: (st, o) => { const x = o.x, y = o.y; o.dead = true; G.cleanup(st); G.rep(st, 'choir', -3); G.rep(st, 'order', 1); G.dropItem(st, x, y, G.genItem(st, { rarity: 2, kind: 'amulet' })); squad(st, x, y, ['chorister', 'chorister'], { minD: 2 }); G.sflag(st, 'smashedAltar'); return END('面具碎成了白色的粉末。整層樓的牆壁同時發出了尖叫。\n\n黑暗裡，穿著灰袍的信徒們一個接一個轉過頭來。'); } },
      ] },
    // ---------------------------------------------------------------- depth 4
    seran: { npc: 'seran',
      text: (st) => {
        let t = `一盞燃著白色火焰的提燈。提燈下站著一個穿著灰金色鎧甲的女人，兩名狂信者守在她身後。\n\n「第七百號。」審判官瑟蘭說，「或者你更喜歡我叫你鑰匙。」\n\n「深淵是世界的傷口。每一年，我們送一枚刻印下來，讓它走到最深處，把門鎖上。你不是囚犯——你是殉道者。完成封印，你的名字會被刻在大教堂的牆上，永遠不被遺忘。」`;
        if (G.hasF(st, 'betrayLis')) t += '\n\n她頓了一下：「你交出的那個女孩，在灰燼裡尖叫了三天。教團記得你的虔誠。」';
        if (G.hasF(st, 'smashedAltar')) t += '\n\n「你砸了聖歌團的聖壇。很好。或許你真的是我們的人。」';
        if (S(st).twist === 'seranSister' && S(st).twistKnown) t += '\n\n你想起第六百九十九號的臉——和她一模一樣的眉骨。';
        return t;
      },
      choices: (st) => {
        const s = S(st), out = [
          { t: '立下「灰燼之誓」（血瓶上限 +1、每層回溯 +1、火焰抗性）', run: (st) => { G.pact(st, 'pact_order'); G.rep(st, 'order', 3); G.oath(st, 'order', '走到最深處，完成封印'); G.objective(st, '完成封印：抵達深淵第十層的最深處。'); return END('她把一撮溫熱的灰燼抹在你的額頭上。\n\n「從今天起，你不再是祭品。你是聖徒。」她轉身離開時，你注意到她的手——也在發抖。'); } },
          { t: '告訴她燼火營地的位置', ok: G.hasF(st, 'knowsCamp') || G.hasOath(st, 'lis'), why: '你不知道營地在哪', run: (st) => { G.sflag(st, 'betrayCamp'); G.rep(st, 'order', 3); G.rep(st, 'fallen', -4); if (G.hasOath(st, 'lis')) G.breakOath(st, 'lis'); st.gold += 60; G.objective(st, '教團會處理營地。你繼續往下。'); return END('她點點頭，一名狂信者立刻轉身消失在黑暗中。\n\n「第六層。火焰會燒得很漂亮。」'); } },
          { t: '「我不是任何人的殉道者。」', run: (st) => { G.rep(st, 'order', -1); return END('「每個刻印者一開始都這麼說。」她提起提燈，「我們還會再見的，鑰匙。」'); } },
          { t: '拔劍（攻擊審判官）', run: (st, o) => { const e = turnFoe(st, o, 'seranFoe', '審判官瑟蘭', { elite: ['shielded'] }); squad(st, e.x, e.y, ['zealot', 'zealot']); G.rep(st, 'order', -4); G.sflag(st, 'attackedSeran'); G.objective(st, '你向教團宣戰了。'); return END('提燈的白火瞬間暴漲。\n\n「異端。」她的聲音沒有任何起伏，「那就讓深淵吃掉你。」'); } },
        ];
        if (s.twist === 'seranSister' && G.hasF(st, 'prisonerSaved')) out.splice(2, 0, { t: '「第六百九十九號還活著。他長得跟你很像。」', run: (st) => { s.twistKnown = true; G.sflag(st, 'seranDoubt'); G.rep(st, 'order', -1); G.jot(st, '真相：第六百九十九號是瑟蘭的姊姊。'); return END('她的提燈晃了一下。\n\n很久很久，她才開口：「……我姊姊是十年前的祭品。她的名字是——」她停住了，臉色慘白，「我想不起來。」\n\n她轉身離開，腳步第一次亂了。'); } });
        return out;
      } },
    // ---------------------------------------------------------------- depth 5 (after boss)
    regent: { npc: 'regent',
      text: () => '骨冠碎裂的地方，浮起一道半透明的身影。他的手背上也有一枚刻印——已經爛成了黑色的洞。\n\n「三百年前，我也是鑰匙。」殘影說，「他們告訴我，封印會讓我永垂不朽。」\n\n「我走到了最深處。那裡沒有門，沒有鎖。只有一張嘴，和七百個被吃掉的名字。我沒有封印任何東西——我只是被留下來，守著它。」\n\n「你也會的。除非……」',
      choices: (st) => [
        { t: '「除非什麼？」（聽完他的話）', run: (st) => { if (G.unlockFeature) G.unlockFeature(st, 'ascend'); const m = G.storyMem(st); G.sflag(st, 'knowsTruth'); G.jot(st, '真相：封印從未成功，深淵以名字為食。'); return END(`「除非你在它吃掉你之前，先想起自己是誰。」\n\n殘影伸手碰了碰你的刻印。一段記憶浮上來：\n\n「${m || '……但你已經想起來了。'}」\n\n他笑了，在光裡散去。你的刻印第一次發出了金色的光——它記住了這場戰鬥。\n\n【解鎖：昇華】擊敗首領獲得的力量，可以在營地的刻印祭壇分配。`); } },
        { t: '戴上他的骨冠（獲得骨冠的力量）', run: (st, o) => { if (G.unlockFeature) G.unlockFeature(st, 'ascend'); G.sflag(st, 'crown'); G.rep(st, 'choir', 2); G.dropItem(st, o.x, o.y, G.mkLegend(st, 'lichCrown', st.depth + 2)); G.sflag(st, 'knowsTruth'); return END('骨冠還帶著他的體溫。他沒有阻止你，只是嘆了口氣：\n\n「每一個國王，一開始都只是想活下去。」\n\n【解鎖：昇華】'); } },
      ] },
    // ---------------------------------------------------------------- depth 6: the camp
    kaen: { npc: 'kaen',
      text: (st) => {
        let t = '一團燃燒在巨大鐵鍋裡的火，四周是破帳篷、晾著的衣服和孩子的笑聲——在深淵裡，這聲音陌生得讓人想哭。\n\n一個獨臂老人坐在火邊，用僅剩的手削著木頭。\n\n「又一個被丟下來的。」卡恩說，「坐吧。這裡沒有人會問你要什麼。」';
        if (G.alive(st, 'lis') && S(st).fates.lis === 'ally') t += '\n\n莉絲靠在帳篷邊，朝你點了點頭。';
        if (G.hasOath(st, 'lis')) t += '\n\n你口袋裡那枚燒焦的木牌，好像變重了。';
        if (G.hasF(st, 'prisonerSaved')) t += '\n\n你提起第六百九十九號。卡恩手裡的刀停了：「他還活著？……好，好。」';
        t += '\n\n「我們想回家。」他說，「深淵最底下有一扇往上的門，只有刻印打得開。我不會逼你——但如果你願意，整個營地都會站在你身後。」';
        return t;
      },
      choices: (st) => {
        const s = S(st), out = [];
        if (G.hasOath(st, 'lis')) out.push({ t: '把莉絲的木牌交給卡恩（守住誓言）', run: (st) => { G.keepOath(st, 'lis'); G.rep(st, 'fallen', 2); G.heal(st, G.P(st), 999); st.flask.charges = st.flask.max; return END(`卡恩接過木牌，看了很久。\n\n「${s.fates.lis === 'dead' ? '她沒有回來。……謝謝你帶她回家。' : '那丫頭……'}」他把木牌放進火裡，火焰變成了溫柔的金色。\n\n有人給你端來熱湯。你已經忘了熱湯是什麼味道。`); } });
        out.push({ t: '「我站在你們這邊。」（結下「燼火之盟」）', run: (st) => { G.pact(st, 'pact_fallen'); G.rep(st, 'fallen', 3); G.oath(st, 'fallen', '打開上行之門，帶流亡者回家'); G.objective(st, '燼火之盟：在最深處打開上行之門。'); return END('卡恩站起來，用獨臂重重拍了你的肩膀。整個營地安靜下來，然後爆出了歡呼。\n\n「那就說好了。」他說，「這次，我們一起回去。」'); } });
        if (s.twist === 'kaenOrder') out.push({ t: '「你的獨臂上，有教團審判官的烙印。」', run: (st) => { s.twistKnown = true; G.sflag(st, 'kaenSecret'); G.jot(st, '真相：卡恩曾是教團的審判官。'); return END('火堆旁的笑聲停了。\n\n卡恩沒有否認。「我推下去的第一個祭品，是個十二歲的孩子。」他說，「之後我就跟著跳下來了。我砍掉了戴著戒指的那隻手。」\n\n「這個營地，是我欠他們的。」'); } });
        if (G.rep && s.rep.order >= 2) out.push({ t: '點燃教團給的信號火（出賣營地）', run: (st, o) => { G.sflag(st, 'betrayCamp'); G.rep(st, 'order', 3); G.rep(st, 'fallen', -6); if (G.hasOath(st, 'lis')) G.breakOath(st, 'lis'); if (G.hasOath(st, 'fallen')) G.breakOath(st, 'fallen'); const e = turnFoe(st, o, 'kaenFoe', '卡恩'); squad(st, e.x, e.y, ['exileFoe', 'exileFoe']); squad(st, e.x, e.y, ['zealot', 'zealot', 'hound'], { minD: 4 }); G.fate(st, 'kaen', 'hostile'); return END('白色的火焰沖上天頂。\n\n卡恩看著信號，又看著你。他什麼都沒說，只是把削到一半的木頭丟進火裡，拔出了刀。\n\n營地的孩子們開始尖叫。教團的鐵靴從四面八方響起。'); } });
        out.push({ t: '屠戮營地（攻擊卡恩）', run: (st, o) => { G.sflag(st, 'massacre'); G.rep(st, 'fallen', -6); G.rep(st, 'choir', 3); if (G.hasOath(st, 'lis')) G.breakOath(st, 'lis'); if (G.hasOath(st, 'fallen')) G.breakOath(st, 'fallen'); const e = turnFoe(st, o, 'kaenFoe', '卡恩'); squad(st, e.x, e.y, ['exileFoe', 'exileFoe', 'exileFoe']); return END('低語在你的腦子裡歡呼。\n\n卡恩站起來，把孩子們推到身後。「跑。」他說。然後他轉向你：「來吧，祭品。」'); } });
        out.push({ t: '「我只是路過。」（休息，回滿生命與血瓶）', run: (st) => { G.heal(st, G.P(st), 999); st.flask.charges = st.flask.max; G.rep(st, 'fallen', 1); return END('你在火堆旁睡了一覺。沒有夢。\n\n醒來的時候，有人在你的背包裡塞了一塊乾麵包。'); } });
        return out;
      } },
    burnedCamp: { npc: 'kaen',
      text: (st) => `你到的時候，火已經熄了。\n\n帳篷燒成了骨架，鐵鍋翻倒在地上，灰燼裡有小小的鞋子。教團來過這裡——因為你告訴了他們。\n\n卡恩靠在燒焦的柱子上，獨臂按著肚子上的傷口。${G.alive(st, 'lis') && S(st).fates.lis === 'ally' ? '莉絲跪在他身邊，抬頭看見你的瞬間，眼神變成了刀。' : ''}\n\n「……是你。」他說。`,
      choices: (st) => {
        const out = [
          { t: '「我很抱歉。」', run: (st, o) => { G.fate(st, 'kaen', 'dead'); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); G.rep(st, 'fallen', 1); G.dropItem(st, x, y, G.genItem(st, { rarity: 2, kind: 'weapon' })); return END('卡恩看了你很久。\n\n「我也曾經對別人說過這句話。」他閉上眼睛，「它從來不夠。」\n\n他再也沒有睜開。'); } },
          { t: '結束他（不留活口）', run: (st, o) => { G.fate(st, 'kaen', 'dead'); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); G.rep(st, 'order', 1); G.rep(st, 'choir', 1); G.dropItem(st, x, y, G.genItem(st, { rarity: 2, kind: 'weapon' })); return END('灰燼落在他的臉上。沒有人哭。已經沒有人可以哭了。'); } },
        ];
        if (G.alive(st, 'lis') && S(st).fates.lis === 'ally') out.push({ t: '面對莉絲', run: (st, o) => { G.fate(st, 'kaen', 'dead'); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); const sp = near(st, x, y, 1, 1)[0] || [x, y]; G.spawnFoe(st, 'lisFoe', sp[0], sp[1], { name: '莉絲', sid: 'lis' }); G.fate(st, 'lis', 'hostile'); return END('「你說你會幫我擋住他們。」她拉滿了弓，手穩得可怕，「你說的。」'); } });
        return out;
      } },
    // ---------------------------------------------------------------- depth 7: the reckoning (depends on you)
    hunt: { npc: 'seran',
      text: (st) => `白色的提燈在黑暗中亮起。這一次，審判官瑟蘭身後站著整支獵犬隊。\n\n「${G.hasF(st, 'attackedSeran') ? '你的劍還欠我一次。' : '鑰匙不能落在叛徒手裡。'}」她說，「把刻印交出來——連同你的手。」${G.hasF(st, 'seranDoubt') ? '\n\n但她的聲音有一絲裂縫。她還在想那個想不起來的名字。' : ''}`,
      choices: (st) => {
        const out = [
          { t: '戰鬥', run: (st, o) => { const e = turnFoe(st, o, 'seranFoe', '審判官瑟蘭', { elite: ['shielded', 'commander'] }); squad(st, e.x, e.y, ['zealot', 'zealot', 'hound', 'hound']); G.objective(st, '擊敗審判官瑟蘭，或者死在這裡。'); return END('「那就這樣吧。」她舉起提燈，「願灰燼記得你。」'); } },
          { t: '跪下投降（失去一件裝備，被迫立下灰燼之誓）', run: (st, o) => { const sl = G.GEAR_SLOTS.filter((k) => st.inv.gear[k]); if (sl.length) { const k = G.pick(st, sl); st.inv.gear[k] = null; } G.unpact(st, 'pact_choir'); G.unpact(st, 'pact_fallen'); if (G.hasOath(st, 'fallen')) G.breakOath(st, 'fallen'); if (G.hasOath(st, 'choir')) G.breakOath(st, 'choir'); G.pact(st, 'pact_order'); G.oath(st, 'order', '走到最深處，完成封印'); S(st).rep.order = Math.max(S(st).rep.order, 2); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); void x; void y; G.objective(st, '完成封印——你已經沒有別的路了。'); G.recalc(st); return END('她沒收了你的一件裝備，在你額頭上抹了灰。\n\n「你還有用。」她說，「但記住，你的命是教團借給你的。」'); } },
        ];
        if (G.hasF(st, 'seranDoubt') && S(st).mem >= 2) out.splice(1, 0, { t: `「你姊姊的名字被吃掉了。下一個就是你。」`, run: (st, o) => { G.sflag(st, 'seranTurned'); G.fate(st, 'seran', 'turned'); G.rep(st, 'order', -2); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); void x; void y; G.objective(st, '瑟蘭放你走了。走到最深處，選擇你的命運。'); return END('長久的沉默。\n\n然後她熄滅了提燈。「……走吧。」她說，「在我改變主意之前。」\n\n獵犬隊面面相覷，最後跟著她消失在黑暗中。'); } });
        return out;
      } },
    tithe: { npc: 'prophet',
      text: () => '你的影子突然站了起來，戴上那張白色面具。\n\n「契約要求代價。」先知說，「深淵餓了。給它一點東西——你的血，或者你的記憶。」',
      choices: (st) => [
        { t: '獻上血（永久失去 4 點最大生命）', run: (st) => { st.baseHp = Math.max(6, st.baseHp - 4); G.recalc(st); G.rep(st, 'choir', 1); return END('你的血流進影子裡，影子滿意地躺了回去。'); } },
        { t: '獻上記憶（失去一段記憶，所有符文等級 +1）', ok: S(st).mem > 0, why: '你沒有可以獻出的記憶', run: (st) => { S(st).mem--; G.sflag(st, 'gaveMemory'); st.mats.dust = (st.mats.dust || 0) + 4; for (const t of st.inv.skills) if (t) t.lvl = Math.min(G.runeMax(t), (t.lvl || 1) + 1); G.recalc(st); G.rep(st, 'choir', 2); return END('有一張臉從你的腦海裡消失了。你不記得是誰的。\n\n你只覺得手裡的符文變得更燙了。'); } },
        { t: '撕毀契約', run: (st, o) => { G.unpact(st, 'pact_choir'); if (G.hasOath(st, 'choir')) G.breakOath(st, 'choir'); G.rep(st, 'choir', -5); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); squad(st, x, y, ['chorister', 'chorister', 'chorister']); return END('面具裂開了一條縫，發出刺耳的尖叫。\n\n「背誓者。」整層的黑暗同時說，「我們會一直聽著你。」'); } },
      ] },
    // ---------------------------------------------------------------- depth 8: the mirror
    mirror: { npc: 'mirror',
      text: (st) => `一面立在黑暗中的鏡子。鏡子裡的你，手背上沒有刻印。\n\n鏡中人張開嘴，用你的聲音說：「你想看看自己原本的樣子嗎？」${S(st).mem >= 4 ? `\n\n你已經知道了。你叫${S(st).tname}。` : ''}`,
      choices: (st) => {
        const s = S(st), out = [];
        if (s.mem < 4) out.push({ t: '看下去', run: (st) => { const m = G.storyMem(st); return END(`鏡面像水一樣晃動。\n\n「${m}」`); } });
        out.push({ t: '打碎鏡子（拒絕過去，換取力量：核心符文等級 +1）', run: (st, o) => { G.sflag(st, 'brokeMirror'); for (const t of st.inv.skills) if (t) t.lvl = Math.min(G.runeMax(t), (t.lvl || 1) + 1); o.dead = true; G.cleanup(st); return END('碎片割破了你的手。鏡中人在碎裂前微笑著說：\n\n「沒關係。過去會等你。」'); } });
        if (!s.twistKnown) out.push({ t: '問它：「這一切背後，還藏著什麼？」', run: (st) => { s.twistKnown = true; const T = G.TWISTS[s.twist]; G.jot(st, '真相：' + T.desc); return END(`鏡中人湊近你的耳邊：\n\n「${T.desc}」\n\n然後鏡子變回了普通的鏡子。`); } });
        return out;
      } },
    // ---------------------------------------------------------------- depth 9: the gate of oaths
    gate: { npc: 'gate',
      text: (st) => {
        const s = S(st);
        return `四扇門立在深淵的崖邊。最底下，有什麼東西在呼吸。\n\n灰色的門上刻著教團的火焰。紫色的門上，是一張沒有五官的臉。燒焦的木門後，傳來遠方營火的劈啪聲。第四扇門——沒有任何記號，只有一個空白的凹槽，大小剛好容得下一個名字。\n\n${s.mem >= 4 ? `你知道自己的名字：${s.tname}。` : `你還想不起自己的名字（記憶 ${s.mem}/4）。`}\n\n你只能走過其中一扇。`;
      },
      choices: (st) => {
        const s = S(st), r = s.rep, killed = ['seran', 'kaen', 'prophet', 'lis'].filter((k) => s.fates[k] === 'dead' && (s.flags['killed_' + k])).length;
        const pick = (path, obj, text) => (st) => { s.path = path; G.objective(st, obj); G.jot(st, '命運：' + G.ENDINGS[path].name); return END(text); };
        return [
          { t: '灰色之門——完成封印（教團）', ok: r.order >= 2 && !G.hasF(st, 'attackedSeran'), why: '教團不信任你', run: pick('seal', '封印：擊敗深淵的守門者，把自己鎖進門裡。', '灰燼在你腳下鋪成一條路。你聽見遠方大教堂的鐘聲——為你而響。') },
          { t: '紫色之門——成為容器（聖歌團）', ok: r.choir >= 3 || st.boons.indexOf('pact_choir') >= 0, why: '低語還沒有接納你', run: pick('awaken', '甦醒：擊敗守門者，讓沉睡者進入你的身體。', '門後沒有地板。你往下墜，墜進一片溫暖的合唱裡。') },
          { t: '燒焦的門——打開上行之門（流亡者）', ok: r.fallen >= 3 && (G.alive(st, 'kaen') || G.hasF(st, 'exilesFled') || G.hasF(st, 'exilesBelow')), why: r.fallen >= 3 ? '已經沒有人在等你帶他們回家了' : '流亡者不信任你', run: pick('exodus', '歸途：擊敗守門者，打開上行之門。', G.alive(st, 'kaen') && S(st).fates.kaen !== 'hostile' && S(st).fates.kaen !== 'gone' ? '你推開門的時候，背後傳來腳步聲——卡恩帶著所有還拿得動武器的人，跟了上來。' : '你推開門的時候，背後傳來腳步聲。卡恩不在了，但他的人還在——他們拿著木刀，跟了上來。') },
          { t: '空白之門——刻上你的名字', ok: s.mem >= 4, why: '你還想不起自己的名字', run: pick('unbound', '我名：擊敗守門者，打碎刻印。', `你把手按在凹槽上，輕聲說出「${s.tname}」。\n\n門開了。門後什麼都沒有——沒有教團，沒有低語，沒有營火。只有你自己。`) },
          { t: '劈開所有的門——我才是深淵的主人', ok: killed >= 2 || G.hasF(st, 'crown2') || G.hasF(st, 'crown') && (G.hasF(st, 'massacre') || G.hasF(st, 'betrayCamp') || G.hasF(st, 'exilesTaken')), why: '你還不夠……殘忍', run: pick('usurper', '篡位：擊敗守門者，奪走王座。', '四扇門同時碎裂。整個深淵安靜了一瞬——然後所有的黑暗都轉過頭來，看著你。\n\n像是在看一個新的國王。') },
          { t: '不選擇——沉默地往下走', run: pick('nameless', '擊敗守門者。', '你沒有碰任何一扇門。你從崖邊跳了下去。') },
        ];
      } },
    // ---------------------------------------------------------------- side encounters (random floors)
    ghostchild: { npc: 'ghostchild',
      text: () => '一個半透明的小孩蹲在角落，用手指在地上畫圈。\n\n「大哥哥大姊姊，你有看到我的名字嗎？」它抬起頭，臉是一片模糊，「我把它弄丟了。媽媽叫我的時候，我聽不見了。」',
      choices: (st) => [
        { t: '「我幫你一起找。」（花費 1 個血瓶）', ok: st.flask.charges > 0, why: '你沒有血瓶', run: (st, o) => { st.flask.charges--; const m = G.storyMem(st); o.dead = true; G.cleanup(st); return END(`你陪它在黑暗裡坐了很久。它突然笑了：「找到了！」然後化成一團光，鑽進你的刻印裡。\n\n${m ? `你的腦海裡浮現：「${m}」` : '你覺得心裡暖了一點。'}`); } },
        { t: '「名字不重要。」', run: (st, o) => { o.dead = true; G.cleanup(st); G.rep(st, 'choir', 1); return END('它歪著頭看你：「那你為什麼一直在找你的？」\n\n然後它消失了。'); } },
      ] },
    deserter: { npc: 'deserter',
      text: () => '一個扯掉了灰燼徽章的教團士兵，蜷縮在陰影裡。\n\n「別、別告訴審判官……」他說，「我看過大教堂的帳本。每年的祭品，有一半根本不是罪人。他們只是……名額。」',
      choices: (st) => [
        { t: '放他走，並給他 30 金幣', ok: st.gold >= 30, why: '金幣不足', run: (st, o) => { st.gold -= 30; G.rep(st, 'fallen', 1); G.rep(st, 'order', -1); G.sflag(st, 'savedDeserter'); o.dead = true; G.cleanup(st); return END('「營地……我會去營地。」他對你鞠了一個躬，「謝謝你，鑰匙大人。」'); } },
        { t: '把他交給教團', run: (st, o) => { G.rep(st, 'order', 2); st.gold += 40; o.dead = true; G.cleanup(st); return END('他沒有哭。他只是說：「我以為祭品會懂。」'); } },
        { t: '問他關於審判官的事', run: (st) => { G.sflag(st, 'seranWeak'); G.jot(st, '情報：瑟蘭的提燈是她力量的來源。'); return '{deserter2}'; } },
      ] },
    deserter2: { npc: 'deserter',
      text: () => '「瑟蘭審判官的提燈——那是她的力量。燈裡燒的是歷代祭品的名字。」他壓低聲音，「如果有一天你得跟她打……先打破燈。她會弱很多。」',
      choices: () => [{ t: '「謝謝。」', run: (st, o) => { o.dead = true; G.cleanup(st); return END('他鬆了一口氣，消失在黑暗裡。'); } }] },
    oracle: { npc: 'oracle',
      text: () => '一個眼睛被布條纏住的老婦人，用骨頭在地上擲骰。\n\n「坐吧，刻印者。我看不見現在，只看得見還沒發生的事。」她伸出乾枯的手，「一個問題，二十枚金幣。」',
      choices: (st) => [
        { t: '「我是誰？」（20 金）', ok: st.gold >= 20 && S(st).mem < 4, why: S(st).mem >= 4 ? '你已經知道了' : '金幣不足', run: (st) => { st.gold -= 20; const m = G.storyMem(st); return END(`她的骨頭停在一個奇怪的角度。\n\n「${m}」`); } },
        { t: '「這一切背後藏著什麼？」（20 金）', ok: st.gold >= 20 && !S(st).twistKnown, why: S(st).twistKnown ? '你已經知道了' : '金幣不足', run: (st) => { st.gold -= 20; S(st).twistKnown = true; const T = G.TWISTS[S(st).twist]; G.jot(st, '真相：' + T.desc); return END(`「${T.desc}」她說，「但知道真相的人，通常都活不久。」`); } },
        { t: '「我會怎麼死？」（20 金）', ok: st.gold >= 20, why: '金幣不足', run: (st) => { st.gold -= 20; const lines = ['「站在灰燼裡，被你最信任的人。」', '「在最深處，一邊笑一邊。」', '「你不會死。這才是最可怕的。」', '「名字比你先死。」']; return END(`她沉默了很久。\n\n${G.pick(st, lines)}`); } },
        { t: '離開', run: () => END('「我們會再見的。」她說，「或者不會。我已經看過了。」') },
      ] },
    hollow: { npc: 'hollow',
      text: () => '一具跪著的騎士空殼，鎧甲裡沒有人——只有一枚燃盡的刻印，懸在胸口的位置。\n\n當你靠近，空殼緩緩抬起頭，發出生鏽的聲音：「……你……也……要……去……底下？」',
      choices: (st) => [
        { t: '讓它安息（取走它的刻印殘片）', run: (st, o) => { const m = G.storyMem(st); const x = o.x, y = o.y; o.dead = true; G.cleanup(st); G.dropItem(st, x, y, G.genItem(st, { kind: 'armor', rarity: 2 })); return END(`鎧甲散落一地。殘片在你手裡化開，${m ? `帶來一段記憶：\n\n「${m}」` : '溫暖得像一聲道謝。'}`); } },
        { t: '喚醒它（戰鬥，掉落更好的戰利品）', run: (st, o) => { turnFoe(st, o, 'hollowFoe', '空殼騎士', { elite: ['armored', 'deathless'] }); G.sflag(st, 'hollowFight'); return END('空殼站了起來，舉起了劍。它的動作很慢——但每一下都帶著三百年的重量。'); } },
      ] },
    zealotw: { npc: 'zealotw',
      text: () => '一名受傷的灰燼狂信者靠在牆邊，盔甲被撕開了一個大洞。\n\n「祭品……」他喘著氣，「幫我……審判官會獎賞你……」',
      choices: (st) => [
        { t: '替他包紮（花費 1 個血瓶）', ok: st.flask.charges > 0, why: '你沒有血瓶', run: (st, o) => { st.flask.charges--; G.rep(st, 'order', 2); o.dead = true; G.cleanup(st); G.dropItem(st, o.x, o.y, G.mkMat(st, 'exalt', 1)); return END('他把一枚教團的聖印塞給你：「我會告訴審判官……你是好人。」'); } },
        { t: '結束他', run: (st, o) => { G.rep(st, 'choir', 1); G.rep(st, 'order', -1); o.dead = true; G.cleanup(st); st.gold += 25; return END('他的眼神裡沒有驚訝。或許他也知道，祭品不欠教團任何東西。'); } },
        { t: '逼問他教團的計畫', run: (st, o) => { G.sflag(st, 'seranWeak'); G.jot(st, '情報：瑟蘭的提燈是她力量的來源。'); o.dead = true; G.cleanup(st); return END('「審判官的提燈……打破它……她就……」他沒能說完。'); } },
      ] },
    initiate: { npc: 'initiate',
      text: () => '一個穿著灰袍的年輕信徒，正用石頭拼命刮掉自己額頭上的符號。\n\n「我不想被吃掉。」她說，「他們說醒來的神會愛我們。可是我聽見了——底下的東西，它只是餓。」',
      choices: (st) => [
        { t: '「往上走，去找燼火營地。」', run: (st, o) => { G.rep(st, 'fallen', 1); G.rep(st, 'choir', -1); o.dead = true; G.cleanup(st); return END('她用力點頭，跑進了黑暗裡。你不知道她能不能活下來。'); } },
        { t: '把她帶回聖壇（獻給先知）', run: (st, o) => { G.rep(st, 'choir', 2); G.sflag(st, 'cruel'); o.dead = true; G.cleanup(st); st.mats.dust = (st.mats.dust || 0) + 3; return END('她沒有反抗。她只是一直在哼一首歌，直到再也聽不見。'); } },
        { t: '「這不關我的事。」', run: (st, o) => { o.dead = true; G.cleanup(st); return END('你走開的時候，還聽得見石頭刮在皮膚上的聲音。'); } },
      ] },
  };
  G.SIDE_POOL = ['ghostchild', 'deserter', 'oracle', 'hollow', 'zealotw', 'initiate'];

  // which main beat happens on this floor
  G.storyBeat = function (st) {
    const s = S(st); if (!s) return null;
    const d = st.depth;
    if (d === 1) return 'prisoner';
    if (d === 2) return 'lis';
    if (d === 3) return 'prophet';
    if (d === 4) return 'seran';
    if (d === 6) return G.hasF(st, 'betrayCamp') && !G.hasF(st, 'massacre') ? 'burnedCamp' : 'kaen';
    if (d === 7) {
      const hunted = (s.rep.order <= -2 || G.hasF(st, 'attackedSeran') || st.boons.indexOf('pact_fallen') >= 0) && G.alive(st, 'seran') && !G.hasF(st, 'seranTurned') && st.boons.indexOf('pact_order') < 0;
      if (hunted) return 'hunt';
      if (st.boons.indexOf('pact_choir') >= 0) return 'tithe';
      return s.sideDone.deserter ? null : 'deserter';
    }
    if (d === 8) return 'mirror';
    if (d === 9) return 'gate';
    return null;
  };
  // place story NPCs while a floor is generated (called by map.js with candidate rooms)
  G.storyPlace = function (st, R, spotFor) {
    const s = S(st); if (!s || st.depth > 9) return;
    const beat = G.storyBeat(st);
    if (beat && !s.done[beat + st.depth]) {
      const camp = beat === 'kaen' || beat === 'burnedCamp';
      const c = spotFor(beat === 'prisoner' ? 'near' : camp ? 'camp' : 'any') || spotFor('any');
      if (c) {
        G.mkObj(st, 'npc', c[0], c[1], { npc: G.SCENES[beat].npc, scene: beat });
        if (beat === 'kaen') {
          const sp = near(st, c[0], c[1], 3, 2);
          if (sp[0]) G.mkObj(st, 'merchant', sp[0][0], sp[0][1], { stock: G.genStock(st) });
          if (sp[1]) G.mkObj(st, 'fountain', sp[1][0], sp[1][1]);
          if (sp[2]) G.mkObj(st, 'brazier', sp[2][0], sp[2][1]);
        }
      }
      s.done[beat + st.depth] = 1;
    }
    if (st.depth >= 2 && st.depth <= 9 && G.chance(R, 0.45)) {
      const pool = G.SIDE_POOL.filter((k) => !s.sideDone[k] && k !== beat);
      if (pool.length) {
        const k = G.pick(R, pool); s.sideDone[k] = 1;
        const c = spotFor('any');
        if (c) G.mkObj(st, 'npc', c[0], c[1], { npc: G.SCENES[k].npc, scene: k });
      }
    }
    // faction reprisals: your enemies come looking for you
    if (st.depth >= 3 && st.depth !== 9) {
      const hunts = [];
      if (s.rep.order <= -3 && G.chance(R, 0.55)) hunts.push(['zealot', 'zealot', 'hound', 'knight']);
      if (s.rep.choir <= -3 && G.chance(R, 0.5)) hunts.push(['chorister', 'chorister', 'stalker']);
      if (s.rep.fallen <= -4 && G.chance(R, 0.4) && G.alive(st, 'kaen')) hunts.push(['exileFoe', 'exileFoe', 'archer']);
      for (const h of hunts) { const c = spotFor('far'); if (c) { squad(st, c[0], c[1], h, { minD: 1 }); G.sflag(st, 'huntedThisFloor'); } }
    }
  };
  // boss floors: depth 5 regent ghost after the kill; depth 10 the final battle shaped by your path
  G.storyBossSetup = function (st, boss) {
    const s = S(st); if (!s) return;
    if (s.zone !== 'eye') return;
    const P = G.P(st), path = s.path || 'nameless';
    const allies = [], foes = [];
    const kaenHere = G.alive(st, 'kaen') && s.fates.kaen !== 'hostile' && s.fates.kaen !== 'gone';
    if (path === 'seal') { if (G.alive(st, 'seran')) allies.push('seranAlly'); allies.push('zealotAlly'); foes.push('chorister', 'chorister'); }
    if (path === 'exodus') { if (kaenHere) allies.push('kaenAlly'); allies.push('exile', 'exile'); if (G.alive(st, 'lis') && s.fates.lis === 'ally') allies.push('lis'); foes.push('zealot', 'hound'); }
    if (path === 'awaken') { if (G.alive(st, 'seran') && !G.hasF(st, 'seranTurned')) foes.push('seranFoe'); foes.push('zealot', 'zealot'); allies.push('choristerAlly'); }
    if (path === 'unbound') { if (G.hasF(st, 'seranTurned') && G.alive(st, 'seran')) allies.push('seranAlly'); if (G.alive(st, 'seran') && !G.hasF(st, 'seranTurned')) foes.push('seranFoe'); foes.push('chorister'); }
    if (path === 'usurper') { if (G.alive(st, 'seran')) foes.push('seranFoe'); if (G.alive(st, 'kaen') && s.fates.kaen !== 'gone') foes.push('kaenFoe'); foes.push('chorister', 'zealot'); }
    const asp = near(st, P.x, P.y - 2, allies.length, 1);
    allies.forEach((k, i) => { if (asp[i]) G.spawnAlly(st, k, asp[i][0], asp[i][1], { sid: k.replace('Ally', '') }); });
    const fsp = near(st, boss.x, boss.y, foes.length, 2);
    const names = { seranFoe: '審判官瑟蘭', kaenFoe: '卡恩' };
    foes.forEach((k, i) => { if (fsp[i]) G.spawnFoe(st, k, fsp[i][0], fsp[i][1], { name: names[k] || null, sid: names[k] ? k.replace('Foe', '') : null }); });
    for (const e of st.ents) if (e.kind === 'enemy') e.awake = true;
  };
  G.storyOnKill = function (st, e, src) {
    const s = S(st); if (!s || !e.storyId) return;
    const id = e.storyId;
    s.fates[id] = 'dead';
    if (!src || src.by === 'player' || src.by === 'ally' || src.charmed) s.flags['killed_' + id] = 1;
    const n = G.NPCS[id];
    G.log(st, `${n ? n.name : '某人'}倒下了。`, 'bad');
    G.jot(st, `${n ? n.name : '某人'}死在你面前。`);
    if (id === 'seran') { G.rep(st, 'order', -3); if (G.hasOath(st, 'order')) G.breakOath(st, 'order'); G.unpact(st, 'pact_order'); }
    if (id === 'kaen') { G.rep(st, 'fallen', -4); if (G.hasOath(st, 'fallen')) G.breakOath(st, 'fallen'); G.unpact(st, 'pact_fallen'); }
    if (id === 'lis') { G.rep(st, 'fallen', -2); if (G.hasOath(st, 'lis')) G.breakOath(st, 'lis'); }
    if (id === 'prophet') { G.rep(st, 'choir', -4); if (G.hasOath(st, 'choir')) G.breakOath(st, 'choir'); G.unpact(st, 'pact_choir'); }
  };
  G.storyAllyDeath = function (st, a) {
    const s = S(st); if (!s || !a.sid) return;
    if (G.NPCS[a.sid] && s.fates[a.sid] !== 'dead') { s.fates[a.sid] = 'dead'; G.jot(st, `${G.NPCS[a.sid].name}為你而死。`); G.log(st, `${G.NPCS[a.sid].name}倒下了……`, 'bad'); }
  };
  // after a boss dies
  G.storyBossDeath = function (st) {
    const s = S(st); if (!s) return;
    if (s.zone === 'regent') { const sp = near(st, G.P(st).x, G.P(st).y, 1, 2)[0]; if (sp) G.mkObj(st, 'npc', sp[0], sp[1], { npc: 'regent', scene: 'regent', qmark: 1 }); G.objective(st, '骨冠領主倒下了。它的殘影似乎有話想說。'); }
    if (s.zone === 'eye') s.pending = 'ending';
  };

  // ================================================================ running a scene
  G.sceneOf = (o) => G.SCENES[o.scene];
  G.storyChoices = function (st, o, sceneId) {
    const sc = G.SCENES[sceneId];
    return sc.choices(st, o);
  };
  G.storyChoose = function (st, o, sceneId, idx) {
    const ch = G.storyChoices(st, o, sceneId)[idx];
    if (!ch || ch.ok === false) return null;
    const s = S(st);
    s.met[G.SCENES[sceneId].npc] = 1;
    const r = ch.run(st, o);
    if (typeof r === 'string' && r[0] === '{') return { next: r.slice(1, -1) };
    if (r && r.end != null) {
      if (!o.persist) { o.used = true; s.done[sceneId] = 1; if (o.flagOnDone) G.sflag(st, o.flagOnDone); }
      G.cleanup(st); G.recalc(st);
      if (G.campRefreshObjective && st.mode === 'story') G.campRefreshObjective(st);
      return { end: r.end };
    }
    return { end: '' };
  };

  // ================================================================ omens: one line of dread when you arrive
  const OMENS = {
    1: ['你被丟下來的時候，上面的人在唱歌。', '黑暗裡有東西在數你的心跳。'],
    2: ['牆上刻滿了名字，大部分都被刮掉了。', '獵犬的吠聲從上方傳來。牠們聞得到刻印。'],
    3: ['空氣裡有合唱聲，但你看不見任何人。', '你的影子比你慢了半拍。'],
    4: ['遠處有一盞白色的燈。它在等你。', '灰燼像雪一樣落下——這裡離地面已經很遠了。'],
    5: ['王座的方向傳來骨頭摩擦的聲音。', '這一層的空氣是靜止的。像墳墓。'],
    6: ['你聞到了火的味道。不是燃燒，是溫暖。', '有人在這裡生活過。也許還在。'],
    7: ['你做過的每一件事，都在前面等著你。', '黑暗終於注意到你了。'],
    8: ['你開始想不起上面的天空是什麼顏色。', '每一步，刻印都燙得更厲害。'],
    9: ['最底下有什麼東西在呼吸。它知道你的名字——即使你不知道。', '你已經走得夠深了。現在，選擇吧。'],
    10: ['它醒著。它一直都醒著。', '這裡是一切的盡頭。也是一切的開始。'],
  };
  G.storyOmen = function (st) {
    const s = S(st);
    if (st.depth > 10) return G.pick(st, ['結局之後，深淵依然向下延伸。', '你已經不需要任何人的指引了。', '更深處，還有更古老的名字。']);
    let t = G.pick(st, OMENS[st.depth] || ['……']);
    if (s && s.rep.choir >= 4 && st.depth > 3) t += '　低語說：「快了。」';
    if (s && G.hasF(st, 'huntedThisFloor')) t += '　有人在獵殺你。';
    return t;
  };

  // ================================================================ endings
  G.storyEnding = function (st) {
    const s = S(st), path = s.path || 'nameless', E = G.ENDINGS[path];
    const P = G.PASTS[s.past], named = s.mem >= 4;
    const fate = (k) => s.fates[k];
    const lines = [];
    if (path === 'seal') {
      lines.push('你走進門裡。門在你身後關上，灰燼從四面八方湧來，把你的身體變成了鎖。');
      lines.push(named ? `大教堂的牆上，刻下了一個名字。他們本來想刻「第七百號」——但你在最後一刻，用刻印燒出了真正的名字：${s.tname}。` : '大教堂的牆上，又多了一行「第七百號」。明年，還會有第七百零一號。');
      if (G.hasF(st, 'knowsTruth')) lines.push('你知道封印從未成功。但你選擇相信——也許這一次，會不一樣。');
    } else if (path === 'awaken') {
      lines.push('沉睡者睜開了眼睛。祂從你的嘴裡吐出第一口氣，地表的天空變成了紫色。');
      lines.push(named ? `但在神的身體深處，還有一個小小的聲音記得自己叫${s.tname}。神做的每一件事，都有一點點猶豫。` : '你的名字是第一個被吃掉的。之後，就再也沒有人記得你是誰——包括你自己。');
    } else if (path === 'exodus') {
      lines.push('上行之門在刻印的光裡打開。流亡者們一個接一個走進光裡，很多人在看見天空的瞬間跪下來哭了。');
      lines.push(fate('kaen') === 'dead' ? '卡恩沒能看見這一天。他們把他的木刀插在門口。' : fate('kaen') === 'gone' ? '卡恩沒有走出來。有人說在黑暗的街道上看見過他的背影——他們在門口給他留了一盞燈。' : fate('kaen') === 'hostile' ? '卡恩沒有來。他還活著，在某個地方，恨著你。流亡者們沒有提起他的名字。' : '卡恩是最後一個走出來的。他回頭看了深淵一眼，什麼都沒說。');
      if (fate('lis') === 'ally') lines.push('莉絲把一枚新的木牌塞進你手裡。上面刻著你的名字。');
      lines.push(G.hasF(st, 'aslanDead') ? '地面上已經沒有宗主了。灰燼之城的人點亮了所有的燈，迎接從井裡走出來的人。' : '教團的軍隊在地面上等著你們。戰爭開始了——但這一次，是站著的戰爭。');
    } else if (path === 'unbound') {
      lines.push(`你把手按在刻印上，說出自己的名字：「${s.tname}。」刻印碎了。七百個名字從碎片裡飛出來，像一群終於找到出口的鳥。`);
      lines.push(P.end);
      if (G.hasF(st, 'seranTurned')) lines.push('瑟蘭在灰燼裡找到了一個名字。她跪了很久，終於哭出聲來。');
      lines.push('沒有人再需要被丟下來了。至於你——你還有很長的路要走。這一次，是你自己的路。');
    } else if (path === 'usurper') {
      lines.push('你坐上了骨頭的王座。深淵在你腳下翻湧，像一頭終於找到主人的野獸。');
      lines.push(s.broken ? `你違背了 ${s.broken} 個誓言。每一個背叛你的人，現在都得跪在你面前。` : '沒有人再能把你丟下來。因為現在，是你決定誰該被丟下來。');
      lines.push('三百年後，會有一個新的刻印者走到這裡。祂會看見一個戴著骨冠的身影——而那就是你。');
    } else {
      lines.push('你擊敗了深淵之眼。但什麼都沒有改變。');
      lines.push('教團還在地面上抽籤。聖歌團還在低語。營火還在燒——或者已經熄了。');
      lines.push('你繼續往下走，因為除了往下，你已經不記得還有什麼方向了。你成了深淵的一個傳說：一個不知道自己是誰的、很強的人。');
    }
    if (G.hasF(st, 'aslanDead') && path !== 'usurper' && path !== 'awaken') lines.push('從那一年起，再也沒有人被丟進深淵。大教堂的鐘，只在早晨響。');
    if (G.hasF(st, 'exilesTaken') && path !== 'usurper') lines.push('你在井口交出去的那些人，沒有一個人的名字被刻在任何地方。只有你記得。');
    const sky = s.oaths.find((o) => o.id === 'sky');
    if (sky && (path === 'unbound' || path === 'exodus') && G.hasF(st, 'aslanDead')) { sky.kept = true; lines.push('灰燼散去的那個早晨，小芽爬上了大教堂的屋頂。天空是藍色的。很藍很藍。'); }
    else if (sky && sky.kept === null) lines.push('小芽還在等。天空還是灰色的。');
    if (s.broken >= 2 && path !== 'usurper') lines.push(`（你一共違背了 ${s.broken} 個誓言。有些人永遠不會原諒你。）`);
    return { id: path, name: E.name, lines };
  };
})();
