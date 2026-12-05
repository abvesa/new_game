'use strict';
// Mobile / touch layer: portrait one-handed layout, swipe-to-move, tap-to-target, long-press to inspect.
(function () {
  const UI = G.UI;
  const $ = (s) => document.querySelector(s);
  const esc = G.esc;
  const T = G.T, D = G.DIRS8;

  UI.mobile = false;
  UI.lastTouch = 0;
  UI.detectMobile = function () {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    const m = small || (coarse && window.innerWidth < 900);
    if (m !== UI.mobile) {
      UI.mobile = m;
      document.body.classList.toggle('mobile', m);
      G.R.mobile = m;
      if (!m) UI.closeSheet();
      setTimeout(() => { G.R.resize(); if (UI.st) UI.renderSide(); }, 30);
    }
    return m;
  };

  // ---------------------------------------------------------------- top & bottom bars
  UI.renderMobile = function () {
    if (!UI.mobile) return;
    const st = UI.st;
    const top = $('#mtop'), bar = $('#mbar');
    if (!st) { top.innerHTML = ''; bar.innerHTML = ''; return; }
    const P = G.P(st);
    const need = G.flaskNeed(st);
    top.innerHTML = `<div class="m-orb"><canvas class="orbcv" width="96" height="96"></canvas><span>${P.hp}<small>/${P.mhp}</small></span></div>
      <div class="m-info"><div class="m-l1">${st.mode === 'story' ? `<b>${esc(UI.placeName(st))}</b>` : `<b>第 ${st.depth} 層</b> <span class="b-${st.biome}">${G.BIOMES[st.biome].name}</span>`}${st.tier ? ` <span class="tierc">${G.roman(st.tier)}</span>` : ''}${st.mutators.length ? ` <span class="m-mut" data-tip="txt:${encodeURIComponent(st.mutators.map((m) => G.MUTATORS[m].name + '：' + G.MUTATORS[m].desc).join('\n'))}">變異×${st.mutators.length}</span>` : ''}</div>
      <div class="m-l2"><span class="c-fl">血瓶 ${st.flask.charges}/${st.flask.max}<small>·${st.flask.prog}/${need}</small></span><span class="c-un">回溯 ${st.undo}</span><span class="c-go">金 ${st.gold}</span>${P.block ? `<span class="c-bl">格擋 ${P.block}</span>` : ''}</div>
      ${UI.vitalsHTML ? UI.vitalsHTML(st, true) : ''}${st.story && st.story.obj ? `<div class="m-obj" data-m="journal">◈ ${esc(st.story.obj)}</div>` : ''}${statusMini(P)}</div>
      <button class="m-menu ${st.ascPts ? 'glow' : ''}" data-m="menu" aria-label="選單">☰</button>`;
    const last = st.log[st.log.length - 1];
    let h = `<div class="m-ticker ${last ? 'lc-' + last.c : ''}">${last ? esc(last.m) : ''}</div><div class="m-skills">`;
    st.inv.skills.forEach((t, i) => {
      if (!t) { h += '<div class="m-sk empty"><span>空</span></div>'; return; }
      const cc = G.canCast(st, i);
      const aim = UI.aim && UI.aim.slot === i;
      h += `<div class="m-sk ${cc.ok ? '' : 'cd'} ${aim ? 'aim' : ''}" data-m="skill" data-i="${i}" data-tip="skill:${i}">
        <img src="${G.SPR.coreIcon(t.core, t.rarity)}"><span class="nm">${esc(G.CORES[t.core].name)}<small class="lv">${t.lvl || 1}</small></span>
        <span class="dots">${t.sockets.map((s) => `<i style="background:${s ? G.SUPPORTS[s].color : 'transparent'}"></i>`).join('')}</span>
        ${t.cdLeft ? `<b class="cdn">${t.cdLeft}</b>` : ''}</div>`;
    });
    h += '</div>';
    if (UI.aim) {
      const c = G.CORES[UI.aim.core];
      const how = c.target === 'dir' ? '滑動選方向' : c.target === 'tile' ? '點擊選目標' : '點畫面確認';
      h += `<div class="m-acts aimrow"><button data-m="cancel" class="m-cancel">✕ 取消</button><div class="m-aimtxt"><b>${esc(c.name)}</b><br><small>${how}・再點一次施放</small></div><button data-m="cast" class="m-cast">施放</button></div>`;
    } else {
      h += `<div class="m-acts">
        <button data-m="bag" class="${st.inv.bag.some(Boolean) ? 'has' : ''}"><i>🎒</i>背包</button>
        <button data-m="wait"><i>⏳</i>等待</button>
        <button data-m="flask" ${st.flask.charges ? '' : 'disabled'}><i>❤</i>血瓶</button>
        <button data-m="undo"><i>↺</i>回溯</button>
        ${UI.stairsPos(st) && UI.floorExplored(st) ? '<button data-m="stairs" class="has"><i>⇣</i>階梯</button>' : '<button data-m="explore"><i>⌖</i>探索</button>'}
      </div>`;
    }
    bar.innerHTML = h;
  };
  function statusMini(P) {
    const s = [];
    if (P.burn) s.push('<i class="s-burn">燃' + P.burn + '</i>');
    if (P.poison) s.push('<i class="s-poi">毒' + P.poison + '</i>');
    if (P.bleed) s.push('<i class="s-ble">血' + P.bleed + '</i>');
    if (P.root) s.push('<i class="s-root">定身</i>');
    return s.length ? `<div class="m-st">${s.join('')}</div>` : '';
  }

  // ---------------------------------------------------------------- sheet (inventory) & inspect panel
  UI.openSheet = function () { UI.sheetOpen = true; $('#side').classList.add('open'); UI.hideInspect(); };
  UI.closeSheet = function () { UI.sheetOpen = false; $('#side').classList.remove('open'); $('#menu').style.display = 'none'; };
  UI.inspect = function (html) {
    if (!html) return;
    const el = $('#inspect');
    el.innerHTML = `<div class="ins-body">${html}</div><div class="ins-close">點擊任意處關閉</div>`;
    el.classList.remove('hidden');
    UI.inspectOpen = true;
  };
  UI.hideInspect = function () { $('#inspect').classList.add('hidden'); UI.inspectOpen = false; };
  UI.inspectTile = function (t) {
    const st = UI.st, m = st.map;
    if (t.x < 0 || t.y < 0 || t.x >= m.w || t.y >= m.h || !m.seen[t.y * m.w + t.x]) return;
    const vis = G.lastVis, ent = G.entAt(st, t.x, t.y);
    let h = '';
    if (ent && (ent.kind !== 'enemy' || vis[t.y * m.w + t.x])) { h = UI.entHTML(ent); UI.hoverEnt = ent.kind === 'enemy' ? ent.id : null; }
    h += `<div class="tt-cmp">${UI.tileHTML(t.x, t.y)}</div>`;
    UI.inspect(h);
  };
  UI.openPause = function () {
    const st = UI.st;
    const fs = document.fullscreenElement;
    UI.openModal(`<h2>暫停</h2><div class="btns col"><button data-act="close" class="primary">繼續遊戲</button>
      <button data-act="journal">◈ 命運（目標・人物・誓言）</button>
      <button data-act="ascend">✦ 昇華${st && st.ascPts ? `（+${st.ascPts}）` : ''}</button>
      <button data-act="craft">⚒ 工坊（打造）</button>
      <button data-act="map">地圖</button>
      <button data-act="settings">音效設定</button>
      ${document.documentElement.requestFullscreen ? `<button data-act="fs">${fs ? '離開全螢幕' : '全螢幕'}</button>` : ''}
      <button data-act="help">遊戲說明</button><button data-act="quit">儲存並返回標題</button><button data-act="abandon" class="dangerbtn">放棄這次冒險</button></div>`, (act) => {
      if (act === 'help') UI.openModal(UI.helpHTML(), () => {}, { wide: true });
      if (act === 'settings') UI.openSettings();
      if (act === 'craft') { UI.closeModal(); UI.openCraft(null); }
      if (act === 'ascend') { UI.closeModal(); UI.openAscend(); }
      if (act === 'journal') { UI.closeModal(); UI.openJournal(); }
      if (act === 'map') { UI.closeModal(); UI.showMap = true; }
      if (act === 'fs') { UI.closeModal(); UI.toggleFullscreen(); }
      if (act === 'quit') { UI.saveRun(); UI.showTitle(); }
      if (act === 'abandon') { st.over = true; UI.closeModal(); UI.onDeath(); }
    });
  };
  UI.toggleFullscreen = function () {
    const de = document.documentElement;
    if (document.fullscreenElement) { document.exitFullscreen && document.exitFullscreen(); return; }
    if (de.requestFullscreen) de.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait').catch(() => {}); } catch (e) { /* ignore */ } }).catch(() => {});
  };

  // ---------------------------------------------------------------- canvas gestures
  let ptr = null, lpTimer = null;
  function tileAt(cx, cy) {
    const r = $('#cv').getBoundingClientRect();
    return G.R.toTile(cx - r.left, cy - r.top);
  }
  function onDown(e) {
    if (e.pointerType === 'mouse') return;
    UI.lastTouch = Date.now();
    G.A.unlock();
    if (!UI.st || UI.modal) return;
    e.preventDefault();
    ptr = { x: e.clientX, y: e.clientY, t: Date.now(), lp: false, id: e.pointerId };
    clearTimeout(lpTimer);
    lpTimer = setTimeout(() => {
      if (!ptr) return;
      ptr.lp = true;
      if (navigator.vibrate) navigator.vibrate(12);
      UI.inspectTile(tileAt(ptr.x, ptr.y));
    }, 420);
  }
  // drag = virtual stick: the first step happens as soon as the finger passes the threshold;
  // out of combat, keeping the finger down keeps walking (and you can steer by moving the finger)
  const STEP_MS = 150, FIRST_MS = 230;
  function holdStep() {
    if (!ptr || !ptr.moved) return;
    const st = UI.st;
    if (!st || st.over || UI.modal || UI.aim || UI.inCombat() || G.P(st).hp < ptr.hp) { stopHold(); return; }
    const res = UI.doAct({ t: 'move', dir: ptr.dir });
    if (!res.used || UI.modal) { stopHold(); return; }
    ptr.rep = setTimeout(holdStep, STEP_MS);
  }
  function stopHold() { if (ptr && ptr.rep) { clearTimeout(ptr.rep); ptr.rep = null; } }
  function onMove(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, dist = Math.hypot(dx, dy);
    if (dist > 14) clearTimeout(lpTimer);
    if (ptr.lp || UI.aim || dist <= 28) return;
    const st = UI.st;
    if (!st || st.over || UI.modal || UI.inspectOpen || UI.sheetOpen || UI.showMap) return;
    const dir = G.snapDir(dx, dy);
    if (dir < 0) return;
    if (!ptr.moved) {
      if (UI.auto) UI.stopAuto();
      ptr.moved = true; ptr.dir = dir; ptr.hp = G.P(st).hp;
      const combat = UI.inCombat();
      swipe(dir);
      if (!combat && !UI.inCombat()) ptr.rep = setTimeout(holdStep, FIRST_MS);
    } else if (dir !== ptr.dir) {
      // steering: re-anchor near the finger so small corrections stay responsive
      ptr.dir = dir;
      ptr.x = e.clientX - Math.cos(Math.atan2(dy, dx)) * 30; ptr.y = e.clientY - Math.sin(Math.atan2(dy, dx)) * 30;
    }
  }
  function onUp(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    clearTimeout(lpTimer);
    stopHold();
    const p = ptr; ptr = null;
    UI.lastTouch = Date.now();
    if (p.lp || p.moved) return;
    const st = UI.st;
    if (!st || st.over || UI.modal) return;
    if (UI.inspectOpen) { UI.hideInspect(); UI.hoverEnt = null; return; }
    if (UI.sheetOpen) { UI.closeSheet(); return; }
    if (UI.auto) { UI.stopAuto(); return; }
    if (UI.showMap) { UI.showMap = false; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y, dist = Math.hypot(dx, dy);
    if (dist > 28) return swipe(G.snapDir(dx, dy));
    tap(tileAt(e.clientX, e.clientY));
  }
  function swipe(dir) {
    if (dir < 0) return;
    const A = UI.aim;
    if (A) {
      if (A.dirMode) { if (A.dir === dir) UI.confirmAim(); else { A.dir = dir; UI.pvKey = ''; UI.updateAimPreview(); UI.renderMobile(); } }
      else if (!A.self) {
        const P = G.P(UI.st);
        const nx = (A.tx != null ? A.tx : P.x) + D[dir][0], ny = (A.ty != null ? A.ty : P.y) + D[dir][1];
        if (G.cheb(nx, ny, P.x, P.y) <= A.s.range) { A.tx = nx; A.ty = ny; UI.pvKey = ''; UI.updateAimPreview(); }
      }
      return;
    }
    UI.doAct({ t: 'move', dir });
  }
  function tap(t) {
    const st = UI.st, P = G.P(st);
    UI.hover = t;
    const A = UI.aim;
    if (A) {
      if (A.self) { UI.confirmAim(); return; }
      if (A.dirMode) {
        if (t.x === P.x && t.y === P.y) return;
        const d = G.snapDir(t.x - P.x, t.y - P.y);
        if (d === A.dir) UI.confirmAim(); else { A.dir = d; UI.pvKey = ''; UI.updateAimPreview(); }
        return;
      }
      if (A.targets.some(([x, y]) => x === t.x && y === t.y)) {
        if (A.tx === t.x && A.ty === t.y) UI.confirmAim();
        else { A.tx = t.x; A.ty = t.y; UI.pvKey = ''; UI.updateAimPreview(); }
      } else UI.toast('無效的目標');
      return;
    }
    const d = G.cheb(t.x, t.y, P.x, P.y);
    if (d === 0) { if (G.tile(st, P.x, P.y) === T.STAIRS) UI.openDescent(); else UI.toast('滑動移動・點相鄰格攻擊・長按查看'); return; }
    if (d === 1) { UI.doAct({ t: 'move', dir: G.dirOf(t.x - P.x, t.y - P.y) }); return; }
    if (G.inb(st, t.x, t.y) && st.map.seen[t.y * st.map.w + t.x]) UI.startTravel(t.x, t.y);
  }

  // ---------------------------------------------------------------- long-press on UI elements (skills, items, chips)
  let elTimer = null, elStart = null;
  function elDown(e) {
    if (!UI.mobile || e.pointerType === 'mouse') return;
    const el = e.target.closest('[data-tip]');
    if (!el || !UI.st) return;
    elStart = { x: e.clientX, y: e.clientY };
    clearTimeout(elTimer);
    elTimer = setTimeout(() => {
      UI.swallowClick = Date.now();
      if (navigator.vibrate) navigator.vibrate(12);
      UI.inspect(UI.tipFor(el.dataset.tip));
    }, 450);
  }
  function elMove(e) { if (elStart && Math.hypot(e.clientX - elStart.x, e.clientY - elStart.y) > 12) clearTimeout(elTimer); }
  function elUp() { clearTimeout(elTimer); elStart = null; }

  // ---------------------------------------------------------------- bar actions
  function barClick(e) {
    if (UI.swallowClick && Date.now() - UI.swallowClick < 600) { e.preventDefault(); e.stopPropagation(); return; }
    if (UI.inspectOpen) { UI.hideInspect(); }
    const el = e.target.closest('[data-m]');
    if (!el || !UI.st || UI.modal) return;
    const m = el.dataset.m, st = UI.st;
    switch (m) {
      case 'menu': UI.openPause(); break;
      case 'skill': if (UI.sheetOpen) UI.closeSheet(); UI.startAim(+el.dataset.i); UI.renderMobile(); break;
      case 'cancel': UI.cancelAim(); UI.renderMobile(); break;
      case 'cast': UI.confirmAim(); break;
      case 'bag': UI.sheetOpen ? UI.closeSheet() : UI.openSheet(); break;
      case 'wait': UI.doAct({ t: 'wait' }); break;
      case 'flask': UI.doAct({ t: 'flask' }); break;
      case 'undo': UI.doUndo(); break;
      case 'explore': UI.startExplore(); break;
      case 'stairs': UI.goStairs(); break;
      case 'journal': UI.openJournal(); break;
    }
    void st;
  }

  // ---------------------------------------------------------------- PWA
  function registerSW() {
    if (!('serviceWorker' in navigator) || !/^https?:/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  UI.initMobile = function () {
    const cv = $('#cv');
    cv.addEventListener('pointerdown', onDown, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', () => { stopHold(); ptr = null; clearTimeout(lpTimer); });
    document.addEventListener('pointerdown', elDown, true);
    document.addEventListener('pointermove', elMove, true);
    document.addEventListener('pointerup', elUp, true);
    document.addEventListener('click', (e) => { if (UI.swallowClick && Date.now() - UI.swallowClick < 600 && e.target.closest('#side,#mbar,#mtop')) { e.preventDefault(); e.stopPropagation(); } }, true);
    $('#mbar').addEventListener('click', barClick);
    $('#mtop').addEventListener('click', barClick);
    $('#inspect').addEventListener('click', () => { UI.hideInspect(); UI.hoverEnt = null; });
    window.addEventListener('resize', UI.detectMobile);
    window.addEventListener('orientationchange', () => setTimeout(UI.detectMobile, 200));
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    // no text selection / image callouts / context menus on long-press
    document.addEventListener('contextmenu', (e) => { if (UI.mobile && !e.target.closest('input,textarea')) e.preventDefault(); });
    document.addEventListener('selectstart', (e) => { if (UI.mobile && !e.target.closest('input,textarea')) e.preventDefault(); });
    document.addEventListener('dragstart', (e) => { if (e.target.tagName === 'IMG') e.preventDefault(); });
    UI.detectMobile();
    registerSW();
  };
})();
