'use strict';
// Story presentation: dialogue scenes, floor title cards, the journal (命運), objective line, prologue and endings.
(function () {
  const UI = G.UI, esc = G.esc;
  const $ = (s) => document.querySelector(s);
  const paras = (t) => String(t).split('\n\n').map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const FATE = { alive: ['活著', '#a0e0a0'], dead: ['死亡', '#ff6060'], captured: ['被教團帶走', '#ffa060'], ally: ['同行', '#90e0a0'], gone: ['下落不明', '#a09aa8'], hostile: ['敵對', '#ff8060'], turned: ['動搖', '#f2d256'] };

  function portrait(npc) {
    const url = G.SPR.npcPortrait(npc);
    const N = G.NPCS[npc] || { name: '？', title: '' };
    return `<div class="sc-head"><img class="sc-pt" src="${url}"><div><div class="sc-name" style="color:${N.color}">${esc(N.name)}</div><div class="sc-title">${esc(N.title || '')}</div></div></div>`;
  }
  UI.openStory = function (o, sceneId) {
    const st = UI.st;
    if (!st || !st.story) return;
    const id = sceneId || o.scene;
    const sc = G.SCENES[id];
    if (!sc) return;
    UI.stopAuto();
    const chs = G.storyChoices(st, o, id);
    let h = `<div class="scene">${portrait(o && o.npc && G.NPCS[o.npc] ? o.npc : sc.npc)}<div class="sc-text">${paras(sc.text(st, o))}</div><div class="choices">`;
    chs.forEach((c, i) => { h += `<button class="choice" data-act="sc" data-i="${i}" ${c.ok === false ? 'disabled' : ''}>${esc(c.t)}${c.ok === false && c.why ? `<small>（${esc(c.why)}）</small>` : ''}</button>`; });
    h += '</div><div class="sc-leave dim">（點擊外面可以暫時離開）</div></div>';
    UI.openModal(h, (act, el) => {
      if (act !== 'sc') return;
      const r = G.storyChoose(st, o, id, +el.dataset.i);
      if (!r) return;
      UI.saveRun(); UI.renderSide();
      if (r.next) { UI.openStory(o, r.next); return; }
      G.A.play(o.dead ? 'combo' : 'discover');
      if (r.end) UI.openModal(`<div class="scene">${portrait(sc.npc)}<div class="sc-text">${paras(r.end)}</div><div class="btns"><button data-act="close" class="primary">繼續</button></div></div>`, () => {});
      else UI.closeModal();
      UI.after({ used: false });
    }, { wide: true });
  };

  // ---------------------------------------------------------------- title card on each floor
  UI.titleCard = function (st) {
    const el = $('#card');
    if (!el || !st) return;
    let omen, t1, t2;
    if (st.mode === 'story' && st.story) {
      const s = st.story, z = G.ZONES[s.zone];
      if (s.inHub) { t1 = `${G.ACTS[s.hubAct - 1].sub}・${G.ACTS[s.hubAct - 1].name}`; t2 = G.HUBS[s.hub].name; omen = s.hubAct && !s.seenAct ? '' : ''; omen = G.ACTS[s.hubAct - 1].desc; }
      else { t1 = `${G.ACTS[z.act - 1].sub}・${G.ACTS[z.act - 1].name}`; t2 = z.name; omen = z.intro || ''; }
    } else { omen = ''; t1 = `${st.depth > 10 ? '無盡深淵' : '深淵'}・第 ${st.depth} 層`; t2 = G.BIOMES[st.biome].name; }
    el.innerHTML = `<div class="tc-1">${esc(t1)}</div><div class="tc-2 b-${st.biome}">${esc(t2)}</div>${omen ? `<div class="tc-3">${esc(omen)}</div>` : ''}`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    if (omen) G.log(st, omen, 'omen');
  };

  // ---------------------------------------------------------------- prologue
  UI.openPrologue = function () {
    const st = UI.st;
    UI.openModal(`<div class="scene prologue"><h2>序章・第七百號</h2><div class="sc-text">${paras('每一年，灰燼教團會從地表選出一個人，在手背烙下刻印，把他丟進深淵。\n\n他們說這是為了封印。他們說這是榮耀。\n\n今年，輪到了你。\n\n你不記得自己的名字。你只記得墜落的時候，上面的人在唱歌。')}</div><div class="btns"><button data-act="close" class="primary">睜開眼睛</button></div></div>`, () => {}, { wide: true });
    const m = $('#modal');
    const done = () => { m.removeEventListener('click', onClose, true); setTimeout(() => UI.titleCard(st), 150); };
    const onClose = (e) => { if (e.target.closest('[data-act="close"]') || e.target.id === 'modal') done(); };
    m.addEventListener('click', onClose, true);
  };

  // ---------------------------------------------------------------- journal
  UI.openJournal = function () {
    const st = UI.st;
    if (!st || !st.story) return;
    const s = st.story, P = G.PASTS[s.past];
    let h = `<h2>命運</h2><div class="jr">${st.mode === 'story' ? `<div class="jr-where dim">${esc(UI.placeName(st))}・閱讀過的遺留文字 ${Object.keys(s.notes || {}).length} / ${Object.keys(G.NOTES).length}</div>` : ''}<div class="jr-obj"><b>目標</b>　${esc(s.obj)}</div>`;
    const qs = Object.keys(s.quests || {}).map((k) => s.quests[k]);
    if (qs.length) h += `<h3>任務</h3><div class="jr-oath">${qs.map((q) => `<div class="${q.done ? 'good' : ''}">${q.done ? '✓' : '◇'} <b>${esc(q.name)}</b>　${esc(q.text)}</div>`).join('')}</div>`;
    if (st.mode === 'story') { const un = Object.keys(G.FEATURES); h += `<h3>深淵的知識</h3><div class="jr-oath">${un.map((k) => `<div class="${s.unlocked[k] ? 'good' : 'dim'}">${s.unlocked[k] ? '✓' : '？'} <b>${G.FEATURES[k].name}</b>　${esc(s.unlocked[k] ? G.FEATURES[k].desc : G.FEATURES[k].how)}</div>`).join('')}</div>`; }
    h += `<h3>你</h3><div class="jr-you">名字：<b class="gold">${s.mem >= 4 ? esc(s.tname) : '第七百號（想不起來）'}</b>　・記憶 ${s.mem}/4${s.mem ? `　・過去：${esc(P.name)}（${esc(P.btxt)}）` : ''}</div>`;
    const frags = P.frags.slice(0, s.mem);
    if (frags.length) h += `<div class="jr-mem">${frags.map((f, i) => `<p><span class="dim">${i + 1}.</span> ${esc(f)}</p>`).join('')}</div>`;
    h += '<h3>勢力</h3><div class="jr-fac">';
    for (const f in G.FACTIONS) {
      const v = s.rep[f], [w, c] = G.REP_WORDS(v), pct = Math.max(0, Math.min(100, (v + 6) / 14 * 100));
      h += `<div class="fac"><b style="color:${G.FACTIONS[f].color}">${G.FACTIONS[f].name}</b><span class="fbar"><i style="width:${pct}%;background:${c}"></i></span><span style="color:${c}">${w}</span><div class="dim">${esc(G.FACTIONS[f].desc)}</div></div>`;
    }
    h += '</div>';
    const pacts = ['pact_order', 'pact_choir', 'pact_fallen', 'oathbreaker'].filter((b) => st.boons.indexOf(b) >= 0);
    if (pacts.length) h += `<div class="jr-pacts">${pacts.map((b) => `<span class="boon">${esc(G.BOONS[b].name)}</span> <span class="dim">${esc(G.BOONS[b].desc)}</span>`).join('<br>')}</div>`;
    const met = Object.keys(s.met).filter((k) => G.NPCS[k] && !G.NPCS[k].object);
    if (met.length) {
      h += '<h3>人物</h3><div class="jr-npc">';
      for (const k of met) { const f = FATE[s.fates[k]] || ['見過', '#c8c0d0']; h += `<span><b style="color:${G.NPCS[k].color}">${esc(G.NPCS[k].name)}</b> <i style="color:${f[1]}">${f[0]}</i></span>`; }
      h += '</div>';
    }
    if (s.oaths.length) h += `<h3>誓言</h3><div class="jr-oath">${s.oaths.map((o) => `<div class="${o.kept === false ? 'bad' : o.kept ? 'good' : ''}">${o.kept === false ? '✕ 背棄' : o.kept ? '✓ 守住' : '◇ 進行中'}：${esc(o.text)}</div>`).join('')}</div>`;
    if (s.twistKnown) h += `<h3>真相</h3><div class="jr-twist">${esc(G.TWISTS[s.twist].desc)}</div>`;
    h += `<h3>旅誌</h3><div class="jr-log">${s.journal.slice(-14).reverse().map((j) => `<div><span class="dim">第 ${j.d} 層</span>　${esc(j.t)}</div>`).join('') || '<div class="dim">尚無</div>'}</div>`;
    h += '</div><div class="btns"><button data-act="close" class="primary">關閉</button></div>';
    UI.openModal(h, () => {}, { wide: true });
  };

  // ---------------------------------------------------------------- ending
  UI.endingHTML = function (st) {
    const en = G.storyEnding(st);
    const cx = UI.meta.codex.endings = UI.meta.codex.endings || {};
    const first = !cx[en.id];
    if (first) { cx[en.id] = 1; UI.meta.shards += 15; UI.saveMeta(); }
    const seen = Object.keys(cx).length, total = Object.keys(G.ENDINGS).length;
    return `<div class="ending"><div class="en-k">結局</div><h2 class="gold">${esc(en.name)}</h2>${en.lines.map((l) => `<p>${esc(l)}</p>`).join('')}<div class="en-meta dim">${first ? '<b class="gold">新結局！</b> +15 記憶碎片・' : ''}已見證結局 ${seen} / ${total}</div></div>`;
  };
})();

// ---------------------------------------------------------------- campaign UI: travel, exits, notes, hub objects
(function () {
  const UI = G.UI, esc = G.esc;
  const paras = (t) => String(t).split('\n\n').map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  UI.placeName = function (st) {
    if (st.mode !== 'story' || !st.story) return `${st.depth > 10 ? '無盡深淵' : '深淵'} 第 ${st.depth} 層`;
    const s = st.story;
    if (s.inHub) return `${G.ACTS[s.hubAct - 1].sub}・${G.HUBS[s.hub].name}`;
    const z = G.ZONES[s.zone];
    return z ? `${G.ACTS[z.act - 1].sub}・${z.name}` : '';
  };
  UI.canTravel = function (st) { return !UI.inCombat(); };
  UI.openTravel = function () {
    const st = UI.st;
    if (!st || st.mode !== 'story') return;
    if (!UI.canTravel(st)) { UI.toast('附近有敵人，無法使用傳送石。', 'bad'); return; }
    const s = st.story;
    let h = '<h2>傳送石</h2><p class="sub">觸碰傳送石，前往營地或你已經開啟的區域。重新進入的區域會被深淵重新塑形——怪物會回來，但你完成的事不會消失。</p><div class="travel">';
    for (const A of G.ACTS) {
      const zs = G.ZONE_ORDER.filter((id) => G.ZONES[id].act === A.n);
      if (!zs.some((id) => G.zoneOpen(st, id))) continue;
      const hub = G.hubFor(st, A.n);
      h += `<div class="tv-act"><div class="tv-h">${A.sub}・${esc(A.name)}</div>`;
      h += `<button class="tv-z hub" data-act="hub" data-a="${A.n}" ${s.inHub && s.hubAct === A.n ? 'disabled' : ''}>⌂ ${esc(G.HUBS[hub].name)}</button>`;
      for (const id of zs) {
        const z = G.ZONES[id], open = G.zoneOpen(st, id), done = G.zoneDone(st, id);
        h += `<button class="tv-z ${done ? 'done' : ''} ${z.boss ? 'boss' : ''}" data-act="zone" data-z="${id}" ${open && s.zone !== id ? '' : 'disabled'}>${z.boss ? '☠ ' : ''}${esc(z.name)}<small>${!open ? '未開啟' : done ? '已完成' : s.zone === id ? '你在這裡' : '進行中'}</small></button>`;
      }
      h += '</div>';
    }
    h += '</div><div class="btns"><button data-act="close" class="primary">留在這裡</button></div>';
    UI.openModal(h, (act, el) => {
      if (act === 'hub') UI.campGo(() => G.campEnterHub(st, +el.dataset.a));
      if (act === 'zone') UI.campGo(() => G.campEnterZone(st, el.dataset.z));
    }, { wide: true });
  };
  UI.campGo = function (fn) {
    const st = UI.st;
    UI.closeModal();
    fn();
    UI.undo = [];
    G.R.snap(st);
    UI.saveRun(); UI.renderSide();
    G.A.play('descend');
    UI.music();
    UI.titleCard(st);
  };
  // stepping on the stairs of a zone
  UI.openZoneExit = function () {
    const st = UI.st, s = st.story, z = G.ZONES[s.zone];
    if (!z) return;
    if (!G.zoneDone(st, z.id)) { UI.toast(`通道被某種力量封住了。<br><span class="dim">${esc(G.zoneGoalText(st, z))}</span>`, 'bad', 3500); return; }
    const next = G.campNextZone(st);
    const nz = next && G.ZONES[next];
    let h = `<h2>${esc(z.name)}</h2><p class="sub">這個區域的事告一段落了。</p><div class="cards">`;
    if (z.final) h += '';
    else if (nz && nz.act !== z.act) h += `<div class="card" data-act="act" data-a="${nz.act}"><div class="reward">${G.ACTS[nz.act - 1].sub}・${esc(G.ACTS[nz.act - 1].name)}</div><div class="rdesc">${esc(G.ACTS[nz.act - 1].desc)}</div><div class="bonus">前往 ${esc(G.HUBS[G.hubFor(st, nz.act)].name)}</div></div>`;
    else if (nz) h += `<div class="card" data-act="next" data-z="${next}"><div class="biome b-${nz.biome}">${esc(G.BIOMES[nz.biome].name)}</div><div class="reward">${nz.boss ? '☠ ' : ''}${esc(nz.name)}</div><div class="rdesc">${esc(nz.intro || '')}</div></div>`;
    h += `<div class="card" data-act="hub"><div class="reward">返回營地</div><div class="rdesc">回到${esc(G.HUBS[G.hubFor(st, z.act)].name)}休息、整理裝備、和大家說說話。</div></div></div><div class="btns"><button data-act="close">留在這裡</button></div>`;
    UI.openModal(h, (act, el) => {
      if (act === 'next') UI.campGo(() => G.campEnterZone(st, el.dataset.z));
      if (act === 'act') UI.campGo(() => G.campEnterHub(st, +el.dataset.a));
      if (act === 'hub') UI.campGo(() => G.campEnterHub(st, z.act));
    }, { wide: true });
  };
  UI.openNote = function (o) {
    const st = UI.st, n = G.NOTES[o.note];
    if (!n) return;
    st.story.notes[o.note] = 1; o.used = true;
    UI.openModal(`<div class="scene note"><div class="nt-k">遺留的文字</div><h2>${esc(n.title)}</h2><div class="sc-text">${paras(n.text)}</div><div class="btns"><button data-act="close" class="primary">放回去</button></div></div>`, () => {}, { wide: true });
    G.A.play('discover');
    UI.saveRun(); UI.renderSide();
  };
  UI.openQuestItem = function (name, text) {
    UI.openModal(`<div class="scene note"><div class="nt-k">取得</div><h2 class="gold">${esc(name)}</h2><div class="sc-text">${paras(text || '')}</div><div class="btns"><button data-act="close" class="primary">收下</button></div></div>`, () => {}, { wide: true });
    G.A.play('legend');
  };
  // story-mode death: the abyss is not done with you
  UI.storyRevive = function () {
    const st = UI.st, P = G.P(st);
    const lost = Math.floor(st.gold * 0.25);
    st.gold -= lost; st.over = false; P.dead = false; P.hp = P.mhp;
    st.stats.deaths = (st.stats.deaths || 0) + 1;
    const act = G.campAct(st);
    UI.openModal(`<div class="scene"><h2 class="bad">你倒下了</h2><div class="sc-text">${paras(`黑暗吞沒了你。\n\n不知道過了多久，你聞到煙的味道，聽見有人在叫你——叫的是「第七百號」。\n\n有人把你拖回了營地。你醒來時，口袋裡少了 ${lost} 枚金幣，刻印還在發燙。\n\n深淵還沒有打算放你走。`)}</div><div class="btns"><button data-act="close" class="primary">站起來</button></div></div>`, () => {}, { closable: false });
    G.campEnterHub(st, act);
    UI.undo = []; G.R.snap(st);
    UI.saveRun(); UI.renderSide(); UI.music();
  };
})();
