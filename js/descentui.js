'use strict';
// 下行的介面：燈具面板（燈油、恐懼、傷痕、搬運）、往上的路、營地的下行之路、出口、敲鐘、死亡。
(function () {
  const UI = G.UI, esc = G.esc;
  const $ = (s) => document.querySelector(s);
  const paras = (t) => String(t).split('\n\n').map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const inStoryZone = (st) => st && st.mode === 'story' && st.story && !st.story.inHub;

  // ================================================================ vitals: lamp & dread live right under your life
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lw]'); if (!b) return;
    e.stopPropagation(); e.preventDefault();
    const k = b.dataset.lw;
    if (k === 'drop') UI.dropCarry();
    else if (k === 'incense') UI.useIncense();
    else if (k === 'candle') UI.askCandle();
    else if (k === 'info') UI.openLampInfo();
  }, true);
  UI.vitalsHTML = function (st, compact) {
    if (!st || st.mode !== 'story' || !st.lamp) return '';
    const L = st.lamp, f = Math.max(0, Math.min(1, L.oil / L.max)), lv = G.dreadLv(st), d = Math.round(st.dread || 0);
    const hub = st.story.inHub;
    const oilCol = L.oil <= 0 ? '#ff5050' : L.oil < 40 ? '#ff9a40' : '#ffc860';
    const oilTip = encodeURIComponent(`燈油 ${L.oil}/${L.max}${L.res ? `（備用油壺 ${L.res}，燈快熄時自動倒入）` : ''}\n每回合消耗 1（黑暗區域 1.5、搬運時 +1，越深越快）。燈越暗視野越小；燈熄了黑暗會咬人。\n補充：擊殺敵人會洩出殘火、打碎火盆與油桶、地上的燈油、待在點燃的歸火台旁（慢慢補到 35%，每座火台能分出的燈油有限）；燈熄時刻印會燒掉你的理智換一小團火。\n點擊看完整說明。`);
    const drTip = encodeURIComponent(`恐懼 ${d}（${G.DREAD_NAMES[lv]}）\n25 起看見幻影；50 起傷害 +1；75 起傷害 +2，凝視者會來找你；100 崩潰並留下傷痕。\n恐懼快崩潰時會自動點燃鎮魂香（剩 ${st.sup.incense || 0}）。`);
    let h = `<div class="vitals ${compact ? 'cmp' : ''} ${lv >= 3 ? 'mad' : ''}">`;
    h += `<div class="vt" data-lw="info" data-tip="txt:${oilTip}"><span class="vk" style="color:${oilCol}">燈</span><span class="vbar"><i style="width:${f * 100}%;background:${oilCol}"></i>${L.res ? `<em style="width:${Math.min(100, L.res / L.max * 100)}%"></em>` : ''}</span><b style="color:${oilCol}">${L.oil}</b></div>`;
    h += `<div class="vt" data-lw="info" data-tip="txt:${drTip}"><span class="vk" style="color:${G.DREAD_COL[lv]}">懼</span><span class="vbar"><i style="width:${d}%;background:${G.DREAD_COL[lv]}"></i></span><b style="color:${G.DREAD_COL[lv]}">${compact ? d : G.DREAD_NAMES[lv]}</b></div>`;
    const extra = [];
    if (st.carry) extra.push(`<button class="vbtn hot" data-lw="drop" title="放下（V）">放下${esc(st.carry.name)}</button>`);
    if (st.collapse) extra.push('<span class="vwarn">崩塌中！</span>');
    if (!hub && st.sup.candle && !compact) extra.push(`<button class="vbtn" data-lw="candle" title="歸途燭：回到這一幕的營地">歸途燭 ${st.sup.candle}</button>`);
    if (!compact && st.scars && st.scars.length) extra.push(st.scars.map((k) => `<span class="scar" data-tip="txt:${encodeURIComponent('傷痕・' + G.SCARS[k].name + '：' + G.SCARS[k].desc + '\n回到營地可以花錢治療。')}">${esc(G.SCARS[k].name)}</span>`).join(''));
    if (extra.length) h += `<div class="vx">${extra.join('')}</div>`;
    return h + '</div>';
  };
  UI.renderLamp = function () {
    const old = $('#lampw'); if (old) old.remove();
    const st = UI.st;
    if (!st || st.mode !== 'story' || !st.lamp || st.story.inHub || !UI.meta) return;
    const lv = G.dreadLv(st);
    UI.hint('lamp', '<b>燈油與恐懼</b>就在你的生命下面。燈越暗看得越近，燈熄了黑暗會咬人。<br>擊殺敵人會洩出殘火補一點燈油；點燃的<b>歸火台</b>是庇護所，旁邊會慢慢回油，也讓你之後能從營地直接下到這裡。');
    if (st.carry) UI.hint('carry', '<b>搬運</b>：抱著重物時無法施放技能、燈油消耗加倍，追獵者會更快找到你。按 <b>V</b>（或點「放下」）先放下來戰鬥，再回來抱起。');
    if (lv >= 1) UI.hint('dread', '<b>恐懼</b>：越高傷害越高，但你會看見<b>幻影</b>——和真的一模一樣，一碰就散。快崩潰時會自動點燃鎮魂香；崩潰會留下永久傷痕。點燃的歸火台、血瓶與擊殺會讓你冷靜。');
    if (st.ents.some((e) => e.type === 'wardstone' && !e.dead && G.lastVis && G.lastVis[e.y * st.map.w + e.x])) UI.hint('ward', '<b>錨石</b>：紫色鎖鏈連著的守護者在錨石存在時不會受傷。先找到並打碎所有錨石（撞上去即可攻擊）。');
  };
  const hud0 = UI.renderHud;
  UI.renderHud = function () { hud0(); UI.renderLamp(); };

  UI.dropCarry = function () {
    const st = UI.st; if (!st || !st.carry || UI.modal) return;
    G.dropCarry(st); G.A.play('pickup');
    UI.saveRun(); UI.renderSide();
  };
  UI.useIncense = function () {
    const st = UI.st; if (!st || UI.modal || !inStoryZone(st)) return;
    if (G.useIncense(st)) { G.A.play('discover'); UI.saveRun(); UI.renderSide(); }
  };
  UI.askCandle = function () {
    const st = UI.st; if (!st || UI.modal || !inStoryZone(st)) return;
    const act = G.campAct(st);
    if (!G.hubKnown(st, act)) { UI.toast('這一幕還沒有可以回去的地方。', 'bad'); return; }
    if (UI.inCombat()) { UI.toast('附近有敵人，燭火點不起來。', 'bad'); return; }
    UI.openModal(`<div class="scene note"><div class="nt-k">歸途燭</div><h2>回到${esc(G.HUBS[G.hubFor(st, act)].name)}？</h2><div class="sc-text">${paras(`這是你身上僅有的 ${st.sup.candle} 根歸途燭之一。點燃它，燭光會帶你走回營地。\n\n${st.carry ? `你抱著的${st.carry.name}帶不走——下次回來時，它會回到原來被找到的地方。` : ''}再下來的時候，你只能從這一幕的第一個區域、或點燃過的歸火台旁開始——地形會重新塑形，這裡的怪物都會回來。`)}</div><div class="btns"><button data-act="go" class="primary">點燃</button><button data-act="close">算了</button></div></div>`, (a) => {
      if (a !== 'go') return;
      st.sup.candle--;
      G.jot(st, '點燃了一根歸途燭。');
      UI.campGo(() => G.campEnterHub(st, act));
    }, { wide: true });
  };
  UI.openLampInfo = function () {
    const st = UI.st; if (!st || !st.lamp) return;
    const sc = (st.scars || []).map((k) => `<div><b class="bad">${esc(G.SCARS[k].name)}</b>　${esc(G.SCARS[k].desc)}</div>`).join('') || '<div class="dim">沒有。</div>';
    UI.openModal(`<h2>燈與恐懼</h2><div class="lampinfo">
      <p><b class="gold">燈油 ${st.lamp.oil} / ${st.lamp.max}</b>${st.lamp.res ? `（備用油壺 ${st.lamp.res}）` : ''}　每回合消耗 1（黑暗區域 1.5、搬運時 +1）。燈油 &lt; 100 視野 6、&lt; 40 視野 4、用完只剩 2，而且黑暗每 3 回合咬你一口。</p><p><b class="gold">補充燈油</b>（全部自動）：擊殺敵人會洩出一點殘火（精英、稀有怪更多；循著燈光來的追獵者身上沒有火）；打碎火盆與油桶；撿起地上的燈油（燈滿時裝進備用油壺，燈快熄時自動倒入）；待在點燃的歸火台旁會慢慢回到 35%（每座火台能分出的燈油有限）；燈熄的瞬間，刻印會燒掉你的一點理智換來一小團火（恐懼 +15，不能連續使用）。越深的地方，燈油燒得越快。回到營地會補滿。</p>
      <p><b style="color:${G.DREAD_COL[G.dreadLv(st)]}">恐懼 ${Math.round(st.dread || 0)}（${G.DREAD_NAMES[G.dreadLv(st)]}）</b>　越恐懼，你的攻擊越狂亂（恐懼 50 起傷害 +1、75 起 +2），但你會開始看見<b>幻影</b>——它們看起來和真的一模一樣，一碰就散。瘋狂時，<b>凝視者</b>會從黑暗裡來找你：它只在你看不見它的時候移動。恐懼滿 100 會崩潰，留下永久的傷痕。</p>
      <p><b class="gold">歸火台</b>　花 25 燈油點燃：周圍 3 格是庇護所（不耗燈油、恐懼下降、幻影與凝視者無法進入）。每個區域都有一座標著繩索的歸火台——點燃它之後，你就能從營地直接下到這個區域。</p>
      <p><b class="gold">往上</b>　沒有傳送石。往上只能走「來時的路」回到上一個區域（怪物會回來），或燒掉一根稀有的<b>歸途燭</b>。</p>
      <h3>傷痕</h3>${sc}
      <h3>補給</h3><div>鎮魂香 ×${st.sup.incense || 0}（恐懼 -35；快崩潰時自動點燃，也可以按 T）　歸途燭 ×${st.sup.candle || 0}</div>
    </div><div class="btns"><button data-act="close" class="primary">關閉</button></div>`, () => {}, { wide: true });
  };

  // ================================================================ interactions
  const interact0 = UI.interact;
  UI.interact = function (id) {
    const st = UI.st, o = st.ents.find((e) => e.id === id);
    if (!o) return;
    if (o.type === 'beacon') return UI.openBeacon(o);
    if (o.type === 'socket') { const msg = G.fillSocket(st, o); if (msg) { if (o.filled) { G.A.play('legend'); UI.openModal(`<div class="scene note"><div class="nt-k">封印</div><h2 class="gold">${esc(o.label || '嵌槽')}</h2><div class="sc-text">${paras(msg)}</div><div class="btns"><button data-act="close" class="primary">繼續</button></div></div>`, () => {}, { wide: true }); } else UI.toast(esc(msg), 'mini', 3200); } UI.saveRun(); UI.renderSide(); return; }
    if (o.type === 'upstair') return UI.openUpPath();
    if (o.type === 'lever') { const msg = G.pullLever(st); G.A.play('rumble'); UI.toast(G.esc(msg), 'mini', 3000); UI.saveRun(); UI.renderSide(); return; }
    if (o.type === 'descent') return UI.openTravel();
    if (o.type === 'bell' && o.quest) return UI.openBell(o);
    return interact0(id);
  };
  UI.openBeacon = function (o) {
    const st = UI.st;
    if (o.lit) { UI.toast('火光很穩。這裡是安全的。', 'mini'); return; }
    const can = st.lamp && st.lamp.oil >= 25;
    UI.openModal(`<div class="scene note"><div class="nt-k">${o.anchor ? '歸火台（繩索錨點）' : o.seal ? '封印的火台' : '火台'}</div><h2>${o.anchor ? '在這裡留下一條回來的路？' : '點燃它？'}</h2><div class="sc-text">${paras(`點燃需要 25 燈油（你有 ${st.lamp ? st.lamp.oil : 0}）。\n\n點燃之後，周圍 3 格會成為庇護所：不耗燈油、恐懼下降、幻影與凝視者無法靠近。${o.anchor ? '\n\n你也會在這裡綁好繩索：之後從營地出發，可以直接下到這座歸火台旁。深淵每次都會重新塑形，但點燃的火會一直亮著，也會標在你的地圖上。' : ''}${o.seal ? '\n\n這也是解開這個區域封印的一部分。' : ''}`)}</div><div class="btns"><button data-act="lit" class="primary" ${can ? '' : 'disabled'}>點燃（-25 燈油）</button><button data-act="close">離開</button></div></div>`, (a) => {
      if (a !== 'lit') return;
      const msg = G.lightBeacon(st, o);
      G.A.play('discover');
      UI.saveRun(); UI.renderSide();
      UI.openModal(`<div class="scene note"><div class="nt-k">火</div><div class="sc-text">${paras(msg)}</div><div class="btns"><button data-act="close" class="primary">繼續</button></div></div>`, () => {}, { wide: true });
    }, { wide: true });
  };
  UI.openBell = function (o) {
    const st = UI.st;
    if (G.bellEcho(st, o)) { UI.renderSide(); UI.saveRun(); }
    const zs = G.zs(st);
    if (zs.bells) { UI.toast('鐘聲已經沉下去了。門是開的。', 'mini'); return; }
    if (o.used && (zs.seq || []).indexOf(o.tag) >= 0) { UI.toast(`這口鐘已經敲過了（${zs.seq.length}/${st.ents.filter((e) => e.type === 'bell' && e.quest).length}）。去找下一口。`, 'mini', 3000); return; }
    UI.openModal(`<div class="scene note"><div class="nt-k">古鐘</div><h2>鐘身刻著：「${esc(o.label || '……')}」</h2><div class="sc-text">${paras('這口鐘是一個序列的一部分。其他的鐘在黑暗裡跟著低鳴，你知道它們在哪裡了——打開地圖就看得到。敲錯順序，所有的鐘都會走調、重新來過——而且會吵醒黑暗裡的東西。\n\n（敲響時，周圍 4 格的敵人會被震暈一回合，但整個區域的敵人都會醒來。）')}</div><div class="btns"><button data-act="ring" class="primary">敲響</button><button data-act="close">先不要</button></div></div>`, (a) => {
      if (a !== 'ring') return;
      const msg = G.ringQuestBell(st, o);
      G.A.play('bell');
      UI.saveRun(); UI.renderSide();
      UI.openModal(`<div class="scene note"><div class="nt-k">鐘聲</div><div class="sc-text">${paras(msg)}</div><div class="btns"><button data-act="close" class="primary">繼續</button></div></div>`, () => {}, { wide: true });
    }, { wide: true });
  };

  // ================================================================ moving between places
  UI.openUpPath = function () {
    const st = UI.st, s = st.story, z = G.ZONES[s.zone];
    const tg = G.upTarget(st);
    if (!tg) { UI.toast(z && z.noUp ? z.noUp : '往上的路被黑暗吞掉了。你得先找到這一幕的營地。', 'bad', 3500); return; }
    if (st.collapse) { UI.toast('來時的路已經塌了！', 'bad'); return; }
    if (UI.inCombat()) { UI.toast('附近有敵人，你沒辦法轉身爬上去。', 'bad'); return; }
    const where = tg.hub ? G.HUBS[G.hubFor(st, tg.hub)].name : G.ZONES[tg.zone].name;
    UI.openModal(`<div class="scene note"><div class="nt-k">來時的路</div><h2>往上走，回到「${esc(where)}」？</h2><div class="sc-text">${paras(`${tg.hub ? '沿著繩索爬回營地。到了那裡，生命、血瓶與燈油都會補滿。' : '回到上一個區域的出口。深淵會重新塑形——那裡的怪物會回來。'}${st.carry ? `\n\n${st.carry.name}太重了，你沒辦法抱著它往上爬。你得把它放下——等你回來時，深淵會把它擺回原來被找到的地方。` : ''}`)}</div><div class="btns"><button data-act="go" class="primary">往上走</button><button data-act="close">留下</button></div></div>`, (a) => {
      if (a !== 'go') return;
      if (tg.hub) UI.campGo(() => G.campEnterHub(st, tg.hub));
      else UI.campGo(() => G.campEnterZone(st, tg.zone, { atExit: true }));
    }, { wide: true });
  };
  UI.openTravel = function () {
    const st = UI.st;
    if (!st || st.mode !== 'story') return;
    const s = st.story, act = s.hubAct || G.campAct(st), A = G.ACTS[act - 1];
    const list = G.descentTargets(st, act);
    let h = `<h2>下行之路</h2><p class="sub">${esc(A.sub)}・${esc(A.name)}。繩索只通到這一幕的第一個區域，以及你點燃過歸火台的區域——有歸火台的話，你會直接落在它的火光旁。下去之後，回來就不容易了——準備好燈油、血瓶與勇氣。</p><div class="travel"><div class="tv-act">`;
    for (const t of list) {
      const z = G.ZONES[t.id], done = G.zoneDone(st, t.id);
      h += `<button class="tv-z ${done ? 'done' : ''} ${z.boss ? 'boss' : ''}" data-act="zone" data-z="${t.id}" ${t.ok ? '' : 'disabled'}>${z.boss ? '☠ ' : ''}${esc(z.name)}${z.dark ? ' <i class="tv-dark">黑暗</i>' : ''}<small>${t.ok ? (done ? '已解開封印' : '可以前往') : esc(t.why)}</small></button>`;
    }
    h += '</div></div><div class="btns"><button data-act="close" class="primary">留在營地</button></div>';
    UI.openModal(h, (a, el) => { if (a === 'zone') UI.campGo(() => G.campEnterZone(st, el.dataset.z, { atAnchor: true })); }, { wide: true });
  };
  UI.openZoneExit = function () {
    const st = UI.st, s = st.story, z = G.ZONES[s.zone];
    if (!z) return;
    if (!G.zoneDone(st, z.id)) { UI.toast(`出口被封印住了。<br><span class="dim">${esc(G.zoneGoalText(st, z))}</span>`, 'bad', 3800); return; }
    const tg = G.exitTarget(st);
    if (!tg) return;
    let title, desc;
    if (tg.hub) { const A = G.ACTS[tg.hub - 1]; title = tg.hub === z.act ? G.HUBS[G.hubFor(st, tg.hub)].name : `${A.sub}・${A.name}`; desc = tg.hub === z.act ? '終於可以喘一口氣了。' : A.desc; }
    else { const nz = G.ZONES[tg.zone]; const A = G.ACTS[nz.act - 1]; title = (nz.act !== z.act ? `${A.sub}・${A.name}・` : '') + nz.name; desc = nz.act !== z.act ? A.desc : nz.intro || ''; }
    const back = !tg.hub && !G.hubKnown(st, G.ZONES[tg.zone].act) ? '' : '';
    UI.openModal(`<div class="scene note"><div class="nt-k">往下</div><h2>${esc(title)}</h2><div class="sc-text">${paras(`${desc}\n\n${tg.hub ? '' : `燈油 ${st.lamp ? st.lamp.oil : '-'} / ${st.lamp ? st.lamp.max : '-'}・血瓶 ${st.flask.charges} / ${st.flask.max}・恐懼 ${Math.round(st.dread || 0)}\n\n往下之後，要回來就只能走回來，或燒掉一根歸途燭。`}`)}${back}</div><div class="btns"><button data-act="go" class="primary">${tg.hub ? '前往' : '往下走'}</button><button data-act="close">還沒</button></div></div>`, (a) => {
      if (a !== 'go') return;
      if (tg.hub) UI.campGo(() => G.campEnterHub(st, tg.hub));
      else UI.campGo(() => G.campEnterZone(st, tg.zone));
    }, { wide: true });
  };

  // ================================================================ notes in the deep lie to you
  const note0 = UI.openNote;
  UI.openNote = function (o) {
    const st = UI.st;
    const first = !(st.story.notes || {})[o.note];
    note0(o);
    if (first && st.mode === 'story') {
      const z = G.zoneOf(st);
      if (z && z.act >= 4) { G.addDread(st, 3); UI.renderSide(); }
      if ((st.dread || 0) >= 60) {
        const txt = document.querySelector('#modal .sc-text');
        if (txt) txt.insertAdjacentHTML('beforeend', `<p class="glitch">${esc(G.pick(st, ['（紙的背面，有人用你的筆跡寫著：「不要再往下了。」）', '（你再看一次，字全部變成了你的名字——你想不起來的那個。）', '（最後一行在你讀的時候，慢慢地自己寫了出來：「它在你後面。」）']))}</p>`);
      }
    }
  };

  // ================================================================ death leaves a mark
  UI.storyRevive = function () {
    const st = UI.st, P = G.P(st);
    const lost = Math.floor(st.gold * 0.3);
    st.gold -= lost; st.over = false; P.dead = false; P.hp = P.mhp;
    st.stats.deaths = (st.stats.deaths || 0) + 1;
    const act = G.campAct(st), zone = st.story.zone;
    const scar = G.addScar ? G.addScar(st) : null;
    const hub = G.hubKnown(st, act);
    if (hub) G.campEnterHub(st, act);
    else G.campEnterZone(st, zone || G.ACTS[act - 1].arrive || G.ACTS[act - 1].from);
    P.hp = P.mhp;
    UI.openModal(`<div class="scene"><h2 class="bad">你倒下了</h2><div class="sc-text">${paras(`黑暗吞沒了你。\n\n不知道過了多久，你聽見有人在叫你——叫的是「第七百號」。${hub ? '有人沿著繩索把你拖回了營地。' : '你在入口醒來，渾身是血，不知道自己是怎麼回來的。'}\n\n口袋裡少了 ${lost} 枚金幣。${scar ? `你的身上多了一道永遠不會好的傷痕：【${G.SCARS[scar].name}】${G.SCARS[scar].desc}（營地的商人可以花錢治療）` : ''}\n\n深淵還沒有打算放你走。`)}</div><div class="btns"><button data-act="close" class="primary">站起來</button></div></div>`, () => {}, { closable: false });
    UI.undo = []; G.R.snap(st);
    UI.saveRun(); UI.renderSide(); UI.music();
    UI.titleCard(st);
  };

  // ================================================================ effects from the world
  UI.onFx = function (ev) {
    const st = UI.st;
    switch (ev.type) {
      case 'dread': if (ev.lv >= 2) { G.A.play(ev.lv >= 3 ? 'roar' : 'deny'); UI.toast(`<b style="color:${G.DREAD_COL[ev.lv]}">${G.DREAD_NAMES[ev.lv]}</b>　${ev.lv >= 3 ? '你看見的東西，不一定在那裡。有什麼東西開始找你了。' : '傷害 +1。黑暗裡開始出現不該存在的東西。'}`, 'bad', 3500); } return true;
      case 'scar': G.A.play('roar'); UI.toast(`<b class="bad">崩潰</b>　留下傷痕【${esc(G.SCARS[ev.k].name)}】${esc(G.SCARS[ev.k].desc)}`, 'bad', 5000); return true;
      case 'lampout': G.A.play('deny'); UI.toast('<b class="bad">燈熄了</b>　視野只剩 2 格，黑暗會咬人，恐懼快速上升。找燈油、點燃的歸火台，或回到營地。', 'bad', 5000); return true;
      case 'unseal': G.A.play('combo'); return true;
      case 'hunters': UI.toast('有東西循著你的燈光來了。', 'mini', 2500); return false;
      case 'watcher': G.A.play('roar'); UI.toast('<b class="bad">凝視者</b>　它只在你看不見它的時候移動。不要背對它。歸火台的光可以驅散它。', 'bad', 5000); return false;
      case 'collapse': G.A.play('roar'); return false;
      default: return false;
    }
    void st;
  };

  // ================================================================ hotkeys
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || UI.modal || UI.aim) return;
    const st = UI.st; if (!st || st.over || st.mode !== 'story') return;
    const k = e.key.toLowerCase();
    if (k === 'v') { UI.dropCarry(); e.preventDefault(); }
    else if (k === 't') { UI.useIncense(); e.preventDefault(); }
  });
})();
(function () {
  const UI = G.UI;
  const ih0 = UI.itemHTML;
  UI.itemHTML = function (it) {
    if (it.kind === 'oil') return `<div class="tt-name" style="color:#ffc060">燈油</div><div class="tt-body">走上去撿起：燈油 +${it.n}。</div>`;
    if (it.kind === 'sup') return `<div class="tt-name" style="color:#e8d8b0">${G.SUPS[it.sup].name}</div><div class="tt-body">${G.esc(G.SUPS[it.sup].desc)}</div>`;
    if (it.kind === 'quest' && it.heavy) return `<div class="tt-name gold">${G.esc(it.name)}</div><div class="tt-body">沉重的東西。走上去抱起來：抱著時無法施放技能、燈油消耗 +1、追獵者更快找上門。把它搬到出口附近的「嵌槽」。</div>`;
    return ih0(it);
  };
})();
// saves from before the descent: give them a lamp and wake them at their camp
(function () {
  const UI = G.UI;
  const cont0 = UI.continueRun;
  UI.continueRun = function () {
    cont0();
    const st = UI.st;
    if (!st || st.mode !== 'story' || !st.story || st.lamp) return;
    G.lampInit(st);
    st.lamp.max = st.lamp.oil = 300;
    const s = st.story;
    s.anchors = s.anchors || {}; s.hubKnown = s.hubKnown || {}; s.zs = s.zs || {}; s.cleared = s.cleared || {};
    const act = Math.min(G.ACTS.length, G.ZONES[s.zone] ? G.ZONES[s.zone].act : (s.hubAct || 1));
    for (let a = 1; a <= act; a++) s.hubKnown[a] = 1;
    G.campEnterHub(st, act);
    G.R.snap(st); UI.saveRun(); UI.renderSide();
    UI.toast('深淵改變了形狀。你在營地醒來——這一次，你帶著一盞燈。', 'mini', 5000);
  };
  const lbl0 = UI.runModeLabel;
  UI.runModeLabel = function () { try { return lbl0(); } catch (e) { return '故事'; } };
})();
// title screen: wipe saves to start over
(function () {
  const UI = G.UI;
  UI.openReset = function () {
    const hasRun = UI.hasRun && UI.hasRun();
    UI.openModal(`<h2>清除存檔</h2><p class="sub">這些動作無法復原。</p><div class="choices">
      <button class="choice" data-act="run" ${hasRun ? '' : 'disabled'}>刪除目前的冒險<small>（保留聖所、圖鑑、通關紀錄與設定）</small></button>
      <button class="choice danger" data-act="all">刪除全部資料，從頭開始<small>（冒險、聖所解鎖、記憶碎片、圖鑑、故事通關、提示、設定，並清除離線快取）</small></button>
    </div><div class="btns"><button data-act="close" class="primary">取消</button></div>`, (a, el) => {
      if (a === 'run') { UI.clearRun(); UI.closeModal(); UI.showTitle(); UI.toast('目前的冒險已刪除。', 'mini'); return; }
      if (a === 'all') {
        if (!el.dataset.sure) { el.dataset.sure = 1; el.innerHTML = '<b class="bad">真的要全部刪除嗎？再按一次確認。</b>'; return; }
        try { Object.keys(localStorage).filter((k) => k.indexOf('sigil_') === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
        const done = () => location.reload();
        const jobs = [];
        try { if (window.caches) jobs.push(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k))))); } catch (e) { /* ignore */ }
        try { if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister())))); } catch (e) { /* ignore */ }
        Promise.all(jobs).then(done, done);
        setTimeout(done, 1500);
      }
    }, { wide: false });
  };
})();
