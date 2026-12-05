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
    let h = `<div class="scene">${portrait(sc.npc)}<div class="sc-text">${paras(sc.text(st, o))}</div><div class="choices">`;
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
    const omen = G.storyOmen ? G.storyOmen(st) : '';
    el.innerHTML = `<div class="tc-1">${st.depth > 10 ? '無盡深淵' : '深淵'}・第 ${st.depth} 層</div><div class="tc-2 b-${st.biome}">${esc(G.BIOMES[st.biome].name)}</div>${omen ? `<div class="tc-3">${esc(omen)}</div>` : ''}`;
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
    let h = `<h2>命運</h2><div class="jr"><div class="jr-obj"><b>目標</b>　${esc(s.obj)}</div>`;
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
