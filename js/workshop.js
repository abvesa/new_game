'use strict';
// Workshop (crafting) UI, merchant with currency/gambling, and abyss-tier selection.
(function () {
  const UI = G.UI;
  const esc = G.esc;
  const $ = (s) => document.querySelector(s);

  function refLabel(st, ref) {
    if (ref.src === 'gear') return `已裝備・${G.SLOT_NAMES[ref.i]}`;
    if (ref.src === 'skill') return `技能槽 ${ref.i + 1}`;
    return '背包';
  }
  function allRefs(st) {
    const out = [];
    for (const sl of G.GEAR_SLOTS) if (st.inv.gear[sl]) out.push({ src: 'gear', i: sl });
    for (let i = 0; i < 4; i++) if (st.inv.skills[i]) out.push({ src: 'skill', i });
    st.inv.bag.forEach((it, i) => { if (it && G.craftFor(it, st).length) out.push({ src: 'bag', i }); });
    return out;
  }
  function matsBar(st) {
    const ks = G.MAT_ORDER.filter((k) => st.mats[k]);
    return `<div class="ws-mats">${ks.length ? ks.map((k) => `<span class="matc" data-tip="mat:${k}"><img src="${G.SPR.matIcon(k)}"><b>${st.mats[k]}</b><i>${esc(G.MATS[k].name)}</i></span>`).join('') : '<span class="dim">你還沒有任何通貨。</span>'}</div>`;
  }
  function itemChip(it) {
    return `<img class="ws-ic" src="${G.SPR.itemIcon(it)}"><span style="color:${G.itemColor(it)}">${esc(it.kind === 'tablet' ? G.coreName(it) + '石板' : it.name)}</span>`;
  }

  // ---------------------------------------------------------------- workshop
  UI.openCraft = function (ref, note, sub) {
    const st = UI.st;
    if (!st || st.over) return;
    if (!G.featureOn(st, 'workshop')) { UI.toast(`工坊尚未解鎖：${G.FEATURES.workshop.how}`, 'mini', 3500); G.A.play('deny'); return; }
    if (UI.inCombat()) { UI.toast('戰鬥中無法使用工坊——先解決眼前的敵人。', 'bad'); G.A.play('deny'); return; }
    $('#menu').style.display = 'none';
    if (!ref) return UI.openCraftPicker(note);
    const it = G.refItem(st, ref);
    if (!it) return UI.openCraftPicker(note);
    let h = `<h2>工坊</h2><p class="sub">${refLabel(st, ref)}・<a data-act="pick">換一件物品</a></p>${matsBar(st)}`;
    if (note) h += `<div class="ws-note">${note}</div>`;
    h += `<div class="ws"><div class="ws-item tt">${UI.itemHTML(it)}</div><div class="ws-ops">`;
    if (sub) h += sub;
    else {
      for (const k of G.craftFor(it, st)) {
        const c = G.CRAFT[k];
        const can = G.craftCan(st, it, k, ref);
        const cost = G.craftCost(st, it, k);
        const icon = c.mat ? `<img src="${G.SPR.matIcon(c.mat)}">` : '<span class="noi">◎</span>';
        h += `<button class="wop ${c.destroys || k === 'corrupt' ? 'risky' : ''}" data-act="op" data-k="${k}" ${can === true ? '' : 'disabled'}>${icon}<span class="wt"><b>${esc(c.name)}</b>${c.mat ? `<small>${esc(G.MATS[c.mat].name)} ×${cost}（有 ${st.mats[c.mat] || 0}）</small>` : ''}<span class="wd">${esc(can === true ? c.desc : can)}</span></span></button>`;
      }
    }
    h += '</div></div><div class="btns"><button data-act="close" class="primary">完成</button></div>';
    UI.openModal(h, (act, el) => handleCraft(ref, act, el), { wide: true });
  };
  UI.openCraftPicker = function (note) {
    const st = UI.st;
    const refs = allRefs(st);
    let h = `<h2>工坊</h2><p class="sub">選擇要打造的物品。裝備可以淬鍊、磨礪、增幅、銘刻、融合與腐化；技能石板與支援符文可以灌注經驗、吞噬同名符文、鑿孔與異化。</p>${matsBar(st)}`;
    if (note) h += `<div class="ws-note">${note}</div>`;
    h += '<div class="ws-pick">';
    for (const r of refs) { const it = G.refItem(st, r); h += `<button class="wpi" data-act="sel" data-src="${r.src}" data-i="${r.i}">${itemChip(it)}<small>${refLabel(st, r)}${it.ilvl ? `・物品等級 ${it.ilvl}` : it.lvl ? `・等級 ${it.lvl}` : ''}</small></button>`; }
    if (!refs.length) h += '<div class="dim">沒有可以打造的物品。</div>';
    h += '</div><div class="btns"><button data-act="close" class="primary">完成</button></div>';
    UI.openModal(h, (act, el) => { if (act === 'sel') UI.openCraft({ src: el.dataset.src, i: el.dataset.src === 'gear' ? el.dataset.i : +el.dataset.i }); }, { wide: true });
  };

  function done(ref, msg) {
    const st = UI.st;
    UI.saveRun(); UI.renderSide();
    G.A.play('craft');
    const it = G.refItem(st, ref);
    const note = `<b>${esc(msg)}</b>`;
    if (!it) UI.openCraftPicker(note); else UI.openCraft(ref, note);
  }
  function backBtn() { return '<button class="wop back" data-act="back"><span class="wt"><b>← 返回</b></span></button>'; }
  function handleCraft(ref, act, el) {
    const st = UI.st;
    const it = G.refItem(st, ref);
    if (act === 'pick') return UI.openCraftPicker();
    if (act === 'back') return UI.openCraft(ref);
    if (!it) return UI.openCraftPicker();
    if (act === 'op') {
      const k = el.dataset.k, c = G.CRAFT[k];
      if (G.craftCan(st, it, k, ref) !== true) return;
      if (c.pick === 'affix') {
        let sub = `<div class="ws-q">${k === 'extract' ? '<span class="bad">萃取會摧毀這件物品。</span>選擇要封存成銘文的詞綴：' : k === 'annul' ? '選擇要移除的詞綴：' : '選擇要提升的詞綴：'}</div>`;
        it.affixes.forEach((a, i) => {
          const ok = c.pickOk(st, it, a);
          const nxt = k === 'whet' && ok ? ` → ${esc(G.AFFIXES[a.k].t(G.affixVal(a.k, a.t + 1)))}（${G.roman(a.t + 1)}）` : '';
          sub += `<button class="wop" data-act="arg" data-k="${k}" data-i="${i}" ${ok ? '' : 'disabled'}><span class="wt"><b>${esc(G.AFFIXES[a.k].t(a.v))}</b><small>${a.fix ? '固定' : G.roman(a.t) + ' 階'}${nxt}</small></span></button>`;
        });
        return UI.openCraft(ref, null, sub + backBtn());
      }
      if (c.pick === 'ins') {
        let sub = '<div class="ws-q">選擇要刻上的銘文（會取代目前的銘刻）：</div>';
        st.inscr.forEach((x, i) => { const ok = c.pickOk(st, it, x); sub += `<button class="wop" data-act="arg" data-k="${k}" data-i="${i}" ${ok ? '' : 'disabled'}><span class="wt"><b>${esc(G.AFFIXES[x.k].t(x.v))}</b><small>${x.fix ? '固定' : G.roman(x.t) + ' 階'}${ok ? '' : '・物品已有相同詞綴'}</small></span></button>`; });
        return UI.openCraft(ref, null, sub + backBtn());
      }
      if (c.pick === 'variant') {
        let sub = '<div class="ws-q">選擇異化的形態：</div>';
        sub += `<button class="wop" data-act="arg" data-k="prism" data-v="" ${it.vt ? '' : 'disabled'}><span class="wt"><b>${esc(G.CORES[it.core].name)}（原型）</b><small>恢復原本的形態</small></span></button>`;
        for (const v of G.VARIANTS[it.core]) sub += `<button class="wop" data-act="arg" data-k="prism" data-v="${v.id}" ${it.vt === v.id ? 'disabled' : ''}><span class="wt"><b>${esc(G.CORES[it.core].name)}·${esc(v.name)}</b><span class="wd">${esc(v.desc)}</span></span></button>`;
        return UI.openCraft(ref, null, sub + backBtn());
      }
      if (k === 'fuse') {
        let sub = '<div class="ws-q">選擇要融合進來的物品（會被消耗）：</div>';
        for (const bi of G.fuseCands(st, it, ref)) { const b = st.inv.bag[bi]; sub += `<button class="wop" data-act="fuse1" data-b="${bi}"><span class="wt">${itemChip(b)}<small>物品等級 ${b.ilvl || 1}・${b.affixes.length} 條詞綴</small></span></button>`; }
        return UI.openCraft(ref, null, sub + backBtn());
      }
      if (k === 'devour') {
        let sub = '<div class="ws-q">選擇要吞噬的同名符文（會被消耗）：</div>';
        for (const bi of G.devourCands(st, it, ref)) { const b = st.inv.bag[bi]; sub += `<button class="wop" data-act="arg" data-k="devour" data-i="${bi}"><span class="wt">${itemChip(b)}<small>等級 ${b.lvl || 1}・提供 ${G.totalXp(b) + 40} 經驗</small></span></button>`; }
        return UI.openCraft(ref, null, sub + backBtn());
      }
      if (k === 'corrupt') {
        const sub = `<div class="ws-q"><span class="bad">腐化無法復原。</span>可能的結果：${it.kind === 'tablet' ? '等級上限 +3、額外插槽、被扭曲成變體、或失去一個插槽' : '詞綴全部 +2 階、獲得強大的腐化詞綴、重鑄為六詞綴、或被詛咒'}。之後這件物品無法再被修改。</div>
          <button class="wop risky" data-act="arg" data-k="corrupt"><span class="wt"><b>以血腐化</b><small>腐化之血 ×1</small></span></button>${backBtn()}`;
        return UI.openCraft(ref, null, sub);
      }
      const msg = G.craftApply(st, ref, k, null);
      if (msg != null) done(ref, msg);
      return;
    }
    if (act === 'arg') {
      const k = el.dataset.k;
      const arg = k === 'prism' ? (el.dataset.v || null) : el.dataset.i != null ? +el.dataset.i : null;
      const msg = G.craftApply(st, ref, k, arg);
      if (msg != null) done(ref, msg);
      return;
    }
    if (act === 'fuse1') {
      const bi = +el.dataset.b, b = st.inv.bag[bi];
      const pool = G.fusePool(it, b), r = G.fuseResult(it, b);
      UI._fuse = { bi, keep: pool.map((_, i) => i).sort((x, y) => (pool[y].fix ? 0 : pool[y].t) - (pool[x].fix ? 0 : pool[x].t)).slice(0, r.max) };
      return renderFuse(ref);
    }
    if (act === 'fusetoggle') {
      const i = +el.dataset.i, F = UI._fuse, b = st.inv.bag[F.bi];
      const r = G.fuseResult(it, b);
      const j = F.keep.indexOf(i);
      if (j >= 0) F.keep.splice(j, 1); else if (F.keep.length < r.max) F.keep.push(i);
      return renderFuse(ref);
    }
    if (act === 'fusego') {
      const F = UI._fuse;
      const msg = G.craftApply(st, ref, 'fuse', { ref: F.bi, keep: F.keep });
      UI._fuse = null;
      if (msg != null) done(ref, msg);
    }
  }
  function renderFuse(ref) {
    const st = UI.st, it = G.refItem(st, ref), F = UI._fuse, b = st.inv.bag[F.bi];
    const pool = G.fusePool(it, b), r = G.fuseResult(it, b);
    let sub = `<div class="ws-q">融合 ${itemChip(b)}：結果為${G.RARITY[r.rarity]}，物品等級 ${r.ilvl}${r.sameLeg ? `，<b class="gold">${'★'.repeat(r.rank)}</b>` : ''}。選擇最多 <b>${r.max}</b> 條要保留的詞綴：</div>`;
    pool.forEach((a, i) => {
      const on = F.keep.indexOf(i) >= 0;
      sub += `<button class="wop ${on ? 'on' : ''}" data-act="fusetoggle" data-i="${i}"><span class="wt"><b>${on ? '☑' : '☐'} ${esc(G.AFFIXES[a.k].t(a.v))}</b><small>${a.fix ? '固定' : G.roman(a.t) + ' 階'}・來自${a.from ? '素材' : '本體'}</small></span></button>`;
    });
    sub += `<button class="wop risky" data-act="fusego"><span class="wt"><b>熔合（熔合核 ×1）</b><small>保留 ${F.keep.length}/${r.max} 條</small></span></button>${backBtn()}`;
    UI.openCraft(ref, null, sub);
  }

  // ---------------------------------------------------------------- merchant (items, currency, gambling, services)
  const GAMBLE = [['weapon', '武器'], ['armor', '護甲'], ['helm', '頭盔'], ['gloves', '手套'], ['boots', '靴子'], ['amulet', '護符'], ['ring', '戒指'], ['tablet', '技能石板']];
  UI.gamblePrice = (st) => Math.round((40 + st.depth * 5 + (st.tier || 0) * 10) * (st.mode === 'story' && st.story ? Math.pow(1.35, st.story.gambles || 0) : 1));
  const gambleKinds = (st) => st.mode === 'story' ? GAMBLE.filter(([k]) => k !== 'tablet') : GAMBLE;
  UI.openMerchant = function (o) {
    const st = UI.st;
    if (o.shopKey && st.story && st.story.shops && st.story.shops[o.shopKey]) o.stock = st.story.shops[o.shopKey].stock;
    if (!o.mstock) {
      const R = { rng: G.hash(st.seed, o.id * 31 + st.depth, 777) };
      const keys = G.shuffle(R, G.MAT_ORDER.slice()).slice(0, 6);
      const disc = st.boons.indexOf('pact_fallen') >= 0 ? 0.8 : 1;
      o.mstock = keys.map((k) => ({ k, n: G.MATS[k].r >= 3 ? 1 : G.MATS[k].r === 2 ? 2 : 4, p: Math.round(G.MATS[k].price * (1 + st.depth * 0.03) * disc) }));
    }
    const render = () => {
      let h = `<h2>流浪商人</h2><p class="sub">「深淵裡什麼都能買到……只要你付得起。」　你有 <b class="gold">${st.gold}</b> 金幣・背包空位 ${st.inv.bag.filter((x) => !x).length}</p><h3>貨架</h3><div class="shop">`;
      o.stock.forEach((s, i) => {
        h += `<div class="sitem ${s.sold ? 'sold' : ''}" data-tip="stock:${o.id}:${i}"><img class="ws-ic" src="${G.SPR.itemIcon(s.item)}"><span style="color:${G.itemColor(s.item)}">${esc(s.item.kind === 'tablet' ? G.coreName(s.item) + '石板' : s.item.name)}</span><small>${G.SLOT_NAMES[s.item.kind]}</small><button data-act="buy" data-i="${i}" ${s.sold || st.gold < s.price || G.bagFree(st) < 0 ? 'disabled' : ''}>${s.sold ? '已售出' : s.price + ' 金'}</button></div>`;
      });
      h += '</div><h3>通貨</h3><div class="shop">';
      o.mstock.forEach((m, i) => { h += `<div class="sitem" data-tip="mat:${m.k}"><img class="ws-ic" src="${G.SPR.matIcon(m.k)}"><span style="color:${G.MATS[m.k].color}">${esc(G.MATS[m.k].name)}</span><small>庫存 ${m.n}</small><button data-act="mat" data-i="${i}" ${m.n <= 0 || st.gold < m.p ? 'disabled' : ''}>${m.p} 金</button></div>`; });
      h += `</div><h3>賭博 <small class="dim">${UI.gamblePrice(st)} 金：隨機一件該部位的物品（物品等級 +3，稀有度提高）</small></h3><div class="gamble">`;
      for (const [k, n] of gambleKinds(st)) h += `<button data-act="gamble" data-k="${k}" ${st.gold < UI.gamblePrice(st) || G.bagFree(st) < 0 ? 'disabled' : ''}>${n}</button>`;
      h += '</div><h3>服務</h3><div class="shop">';
      const svc = UI.services(o);
      svc.forEach((s, i) => { h += `<div class="sitem"><span>${esc(s.t)}</span><button data-act="svc" data-i="${i}" ${st.gold < s.p || s.ok === false ? 'disabled' : ''}>${s.p} 金</button></div>`; });
      h += '</div><div class="btns"><button data-act="craft">工坊</button><button data-act="close" class="primary">離開</button></div>';
      return h;
    };
    const handler = (act, el) => {
      if (act === 'buy') {
        const s = o.stock[+el.dataset.i];
        const fi = G.bagFree(st);
        if (s.sold || st.gold < s.price || fi < 0) return;
        st.gold -= s.price; s.sold = true; st.inv.bag[fi] = s.item; G.discoverItem(s.item);
        G.log(st, `購買了 ${s.item.name}`, 'r' + s.item.rarity);
      } else if (act === 'mat') {
        const m = o.mstock[+el.dataset.i];
        if (m.n <= 0 || st.gold < m.p) return;
        st.gold -= m.p; m.n--; st.mats[m.k] = (st.mats[m.k] || 0) + 1;
        G.log(st, `購買了 ${G.MATS[m.k].name}`, 'craft');
      } else if (act === 'gamble') {
        const fi = G.bagFree(st), p = UI.gamblePrice(st);
        if (fi < 0 || st.gold < p) return;
        st.gold -= p;
        if (st.mode === 'story' && st.story) st.story.gambles = (st.story.gambles || 0) + 1;
        const it = G.genItem(st, { kind: el.dataset.k, bonus: st.lootBonus + 3, ilvl: st.depth + 3 + 2 * (st.tier || 0) });
        st.inv.bag[fi] = it; G.discoverItem(it);
        G.log(st, `賭博得到：${it.kind === 'tablet' ? G.coreName(it) + '石板' : it.name}`, 'r' + it.rarity);
        G.A.play(it.rarity >= 3 ? 'legend' : 'pickup');
        UI.toast(`賭博得到 <span style="color:${G.itemColor(it)}">${esc(it.kind === 'tablet' ? G.coreName(it) + '石板' : it.name)}</span>`, it.rarity >= 2 ? 'combo' : 'mini', 3000);
      } else if (act === 'svc') {
        const s = UI.services(o)[+el.dataset.i];
        if (st.gold < s.p || s.ok === false) return;
        st.gold -= s.p; s.run();
      } else if (act === 'craft') { UI.closeModal(); UI.openCraft(null); return; } else return;
      G.recalc(st);
      UI.saveRun(); UI.renderSide();
      UI.openModal(render(), handler, { wide: true });
    };
    UI.openModal(render(), handler, { wide: true });
  };
  UI.services = function (o) {
    const st = UI.st, P = G.P(st);
    o.svc = o.svc || {};
    const out = [
      { t: '補充一瓶血瓶', p: 25 + st.depth * 3, ok: st.flask.charges < st.flask.max, run: () => { st.flask.charges++; } },
      { t: `治療（回復 ${Math.ceil(P.mhp * 0.4)} 生命）`, p: 20 + st.depth * 3, ok: P.hp < P.mhp, run: () => { G.heal(st, P, Math.ceil(P.mhp * 0.4)); } },
      { t: '購買回溯沙（本層回溯 +1）', p: 80 + (o.svc.undo || 0) * 60, ok: st.mutators.indexOf('cursed') < 0, run: () => { st.undo++; o.svc.undo = (o.svc.undo || 0) + 1; } },
      { t: '購買灰燼 ×10', p: 30 + st.depth, run: () => { st.mats.ash = (st.mats.ash || 0) + 10; } },
    ];
    if (st.mode !== 'story') out.push({ t: '重新進貨', p: 30, run: () => { o.stock = G.genStock(st); o.mstock = null; UI.openMerchant(o); } });
    else if (st.lamp) {
      const s = st.story, act = G.campAct(st), shop = o.shopKey && s.shops && s.shops[o.shopKey];
      if (!s.inHub) out.push({ t: '燈油 +100', p: 30 + st.depth * 2, ok: st.lamp.oil < st.lamp.max, run: () => { G.addOil(st, 100); } });
      out.push({ t: '鎮魂香（恐懼 -35）', p: 50 + act * 15, run: () => { st.sup.incense = (st.sup.incense || 0) + 1; } });
      if (shop) out.push({ t: `歸途燭（本次補貨剩 ${shop.candle || 0}）`, p: 140 + act * 50, ok: (shop.candle || 0) > 0, run: () => { shop.candle--; st.sup.candle = (st.sup.candle || 0) + 1; } });
      if (s.inHub) {
        const lv = st.lamp.lv || 0;
        if (st.lamp.max >= 300 && lv < 4) out.push({ t: `改良提燈（燈油上限 +60，第 ${lv + 1}/4 次）`, p: 120 + lv * 90, run: () => { st.lamp.lv = lv + 1; st.lamp.max += 60; st.lamp.oil = st.lamp.max; } });
        for (const k of st.scars || []) out.push({ t: `治療傷痕【${G.SCARS[k].name}】`, p: 110 + act * 45, run: () => { st.scars.splice(st.scars.indexOf(k), 1); G.recalc(st); G.log(st, `傷痕【${G.SCARS[k].name}】癒合了。`, 'good'); } });
      }
    }
    st.inv.skills.forEach((t) => {
      if (t && t.sockets.length < 5) out.push({ t: `為【${G.coreName(t)}】鑿一個插槽`, p: 60 + t.sockets.length * 35, ok: !o.svc['sock' + t.uid], run: () => { t.sockets.push(null); t.slv = t.slv || []; t.sxp = t.sxp || []; t.slv.push(1); t.sxp.push(0); o.svc['sock' + t.uid] = 1; } });
    });
    return out;
  };

  // ---------------------------------------------------------------- abyss tiers
  G.TIER_INFO = (t) => t === 0 ? '標準的深淵。每層 1 次回溯。'
    : `敵人生命 +${35 * t}%、傷害 +${15 * t}%，精英與稀有怪更多${t >= 2 ? '，精英詞綴更多，沒有基礎回溯' : ''}。物品等級 +${2 * t}、通貨 +${25 * t}%、記憶碎片 +${50 * t}%。`;
})();

// ---------------------------------------------------------------- ascendancy (昇華)
(function () {
  const UI = G.UI, esc = G.esc;
  UI.ascTreeHTML = function (origin, st) {
    const T = G.ASCEND[origin];
    const key = st ? G.ascKeystone(st) : null;
    let h = `<div class="asc-passive"><b>天賦・${esc(T.passive.name)}</b>　${esc(T.passive.desc)}</div><div class="asc-tree">`;
    for (const b of T.branches) {
      h += `<div class="asc-br"><div class="asc-bn">${esc(b.name)}</div>`;
      b.nodes.forEach((n, i) => {
        const r = st ? G.ascRank(st, n.id) : 0;
        const can = st ? G.ascCan(st, n.id) : false;
        const cc = st && r ? G.ascCanCancel(st, n.id) : false;
        const nextCost = r < n.max ? G.ascCost(n, r + 1) : 0;
        const pips = n.key ? '' : `<i class="pips">${'●'.repeat(r)}${'○'.repeat(n.max - r)}</i>`;
        const cur = r ? G.ascDesc(n, r) : G.ascDesc(n, 1);
        const nxt = !n.key && r && r < n.max ? `<em>下一階：${esc(G.ascDesc(n, r + 1))}</em>` : '';
        const locked = n.key && key && key !== n.id;
        h += `<div class="asc-node ${r ? 'have' : ''} ${n.key ? 'key' : ''} ${locked ? 'locked' : ''}">
          <div class="an-h"><b>${n.key ? '◆ ' : ''}${esc(n.name)}</b>${pips}</div><span>${esc(cur)}</span>${nxt}
          ${st ? `<div class="an-btns">${r < n.max ? `<button data-act="asc" data-id="${n.id}" ${can === true ? '' : 'disabled'}>${r ? '升階' : '取得'}（${nextCost} 點）</button>` : '<small class="dim">已達最高階</small>'}${r ? `<button class="cancel" data-act="ascx" data-id="${n.id}" ${cc === true ? '' : 'disabled'} title="${esc(cc === true ? '' : cc)}">取消</button>` : ''}</div>${can !== true && r < n.max && can !== `需要 ${nextCost} 點` ? `<small>${esc(can)}</small>` : ''}` : `<small class="dim">${n.key ? `${G.ASC_KEY_COST} 點・只能選一個` : `${n.max} 階・1+2+3 點`}</small>`}
        </div>`;
        if (i < b.nodes.length - 1) h += '<div class="asc-link">│</div>';
      });
      h += '</div>';
    }
    return h + '</div>';
  };
  UI.openAscend = function () {
    const st = UI.st;
    if (!st || !G.ASCEND[st.origin]) return;
    if (!G.featureOn(st, 'ascend')) { UI.toast(`昇華尚未解鎖：${G.FEATURES.ascend.how}`, 'mini', 3500); G.A.play('deny'); return; }
    const render = (note) => `<h2>昇華・${esc(G.ORIGINS[st.origin].name)}</h2><p class="sub">可用點數 <b class="gold">${st.ascPts || 0}</b>・已投入 ${G.ascSpent(st)} / ${G.ascTreeCost(st.origin) - 2 * G.ASC_KEY_COST}　——　點數來自首領（每名 ${G.ASC_BOSS_PTS} 點）。第 r 階花費 r 點；◆ 終極節點整局只能選一個。取消一階需要手上有同樣多的未用點數，且那一階的投入會作廢。</p>${note ? `<div class="ws-note">${note}</div>` : ''}${UI.ascTreeHTML(st.origin, st)}<div class="btns"><button data-act="close" class="primary">完成</button></div>`;
    const handler = (act, el) => {
      if (act === 'asc') { if (G.ascTake(st, el.dataset.id)) { G.A.play('levelup'); UI.saveRun(); UI.renderSide(); } }
      else if (act === 'ascx') {
        const n = G.ascNode(el.dataset.id), c = G.ascCost(n, G.ascRank(st, n.id));
        if (UI._ascConfirm !== n.id) { UI._ascConfirm = n.id; UI.openModal(render(`確定要取消「${esc(n.name)}」的一階嗎？投入的 ${c} 點會作廢。再按一次「取消」確認。`), handler, { wide: true }); return; }
        UI._ascConfirm = null;
        if (G.ascCancel(st, n.id)) { G.A.play('deny'); UI.saveRun(); UI.renderSide(); }
      } else return;
      UI._ascConfirm = null;
      UI.openModal(render(), handler, { wide: true });
    };
    UI._ascConfirm = null;
    UI.openModal(render(), handler, { wide: true });
  };
})();
