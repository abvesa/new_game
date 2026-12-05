'use strict';
(function () {
  const T = G.T, D = G.DIRS8;
  const UI = G.UI = { st: null, meta: null, aim: null, hover: null, hoverEnt: null, preview: null, pvKey: '', undo: [], auto: null, showMap: false, modal: null, mouse: { x: 0, y: 0 } };
  const $ = (s) => document.querySelector(s);
  const esc = G.esc;
  const META_KEY = 'sigil_meta_v1', RUN_KEY = 'sigil_run_v3';

  // ================================================================ meta
  UI.defaultMeta = () => ({ settings: { master: 0.8, music: 0.55, sfx: 0.8, mute: false }, shards: 0, unlocked: [], codex: { endings: {}, biomes: {}, enemies: {}, elites: {}, cores: {}, supports: {}, legends: {}, combos: {}, mutators: {} }, best: { depth: 0 }, runs: 0, wins: 0, hints: {}, daily: {}, tierMax: 0, tier: 0 });
  UI.loadMeta = function () {
    let m = null;
    try { m = JSON.parse(localStorage.getItem(META_KEY)); } catch (e) { m = null; }
    const d = UI.defaultMeta();
    if (!m) m = d;
    for (const k in d) if (m[k] == null) m[k] = d[k];
    for (const k in d.codex) if (!m.codex[k]) m.codex[k] = {};
    UI.meta = m;
  };
  UI.saveMeta = () => { try { localStorage.setItem(META_KEY, JSON.stringify(UI.meta)); } catch (e) { /* ignore */ } };
  UI.saveRun = () => { try { if (UI.st && !UI.st.over) localStorage.setItem(RUN_KEY, JSON.stringify(UI.st)); } catch (e) { /* ignore */ } };
  UI.clearRun = () => { try { localStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ } };
  UI.hasRun = () => { try { return !!localStorage.getItem(RUN_KEY); } catch (e) { return false; } };
  const unlocked = (id) => UI.meta.unlocked.indexOf(id) >= 0;
  UI.pool = function () {
    const p = { cores: G.BASE_POOL.cores.slice(), supports: G.BASE_POOL.supports.slice(), legends: G.BASE_POOL.legends.slice() };
    for (const u of G.UNLOCKS) if (unlocked(u.id) && p[u.kind]) p[u.kind].push(u.key);
    return p;
  };
  UI.perks = function () { const p = {}; for (const u of G.UNLOCKS) if (u.kind === 'perks' && unlocked(u.id)) p[u.key] = 1; return p; };
  UI.originOk = (o) => G.BASE_POOL.origins.indexOf(o) >= 0 || unlocked('o_' + o);

  const KIND_NAMES = { endings: '結局', biomes: '地域', enemies: '敵人', elites: '精英詞綴', cores: '核心符文', supports: '支援符文', legends: '傳奇', combos: '連鎖反應', mutators: '變異' };
  const codexSrc = (kind) => ({ endings: G.ENDINGS, biomes: G.BIOMES, enemies: Object.assign({}, G.ENEMIES, G.BOSSES), elites: G.ELITES, cores: G.CORES, supports: G.SUPPORTS, legends: G.LEGENDS, combos: G.COMBOS, mutators: G.MUTATORS })[kind];
  UI.coreDesc = function (key) {
    const c = G.CORES[key];
    return c.desc({ core: key, dmg: c.dmg || 0, range: c.range || 0, push: c.push || 0, dur: c.dur || 0, cd: c.cd, fork: 0 });
  };
  UI.onDiscover = function (kind, id) {
    const cx = UI.meta.codex[kind];
    if (!cx || cx[id]) return;
    cx[id] = 1;
    const gain = kind === 'combos' ? 3 : 1;
    UI.meta.shards += gain;
    if (UI.st) UI.st.stats.found = (UI.st.stats.found || 0) + gain;
    UI.saveMeta();
    const src = codexSrc(kind)[id];
    if (!src) return;
    let desc = src.desc;
    if (typeof desc === 'function') desc = '';
    if (kind === 'combos') UI.toast(`<b>新連鎖反應：</b><span class="hl">${esc(src.name)}</span> <span class="gain">+${gain}</span>${desc ? `<div class="sub">${esc(desc)}</div>` : ''}`, 'combo', 5000);
    else G.A.play('discover');
    if (kind !== 'combos') UI.toast(`<span class="dim">發現${KIND_NAMES[kind]}</span> <span class="hl">${esc(src.name)}</span> <span class="gain">+${gain}</span>`, 'mini', 2600);
  };
  UI.hint = function (id, html) {
    if (UI.meta.hints[id]) return;
    UI.meta.hints[id] = 1; UI.saveMeta();
    UI.toast(html, 'hint', 9000);
  };

  // ================================================================ toasts & tooltips
  UI.toast = function (html, cls, ms) {
    const el = document.createElement('div');
    el.className = 'toast ' + (cls || '');
    el.innerHTML = html;
    if (UI.mobile) {
      ms = Math.min(ms || 3000, cls === 'hint' ? 6500 : cls === 'combo' ? 3500 : 2200);
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); el.remove(); });
    }
    $('#toasts').appendChild(el);
    setTimeout(() => el.classList.add('out'), (ms || 4200));
    setTimeout(() => el.remove(), (ms || 4200) + 600);
    const all = $('#toasts').children;
    const cap = UI.mobile ? 2 : 5;
    while (all.length > cap) all[0].remove();
  };
  function showTip(html, x, y) {
    const tip = $('#tip');
    if (!html) { tip.style.display = 'none'; return; }
    tip.innerHTML = html; tip.style.display = 'block';
    const r = tip.getBoundingClientRect();
    let tx = x + 16, ty = y + 14;
    if (tx + r.width > window.innerWidth - 8) tx = x - r.width - 12;
    if (ty + r.height > window.innerHeight - 8) ty = window.innerHeight - r.height - 8;
    tip.style.left = Math.max(4, tx) + 'px'; tip.style.top = Math.max(4, ty) + 'px';
  }

  // ================================================================ descriptions
  const affLine = (a, cls) => `<div class="aff ${cls || ''}">${esc(G.AFFIXES[a.k].t(a.v))}${a.fix ? '' : `<span class="tier">${G.roman(a.t)}</span>`}</div>`;
  UI.supRankHTML = function (sup, lvl) {
    const st = UI.st, S = G.SUPPORTS[sup];
    const L = st ? G.supLevel(st, lvl) : (lvl || 1), r = G.rankOf(L);
    return `<div class="tt-stats">等級 ${lvl || 1}${L !== (lvl || 1) ? `（有效 ${L}）` : ''}・強度 <b>${G.roman(r)}</b>：${esc(S.rt(r))}${r < 5 ? `<span class="dim">　下一階（等級 ${r * 5 + 1}）：${esc(S.rt(r + 1))}</span>` : ''}</div>`;
  };
  UI.matHTML = function (k, n) {
    const M = G.MATS[k];
    return `<img class="tt-icon" src="${G.SPR.matIcon(k)}"><div class="tt-name" style="color:${M.color}">${esc(M.name)}${n != null ? ` ×${n}` : ''}</div><div class="tt-sub">通貨・${['常見', '常見', '少見', '稀有'][M.r]}</div><div class="tt-body">${esc(M.desc)}</div>`;
  };
  UI.itemHTML = function (it, cmp) {
    const st = UI.st;
    if (!it) return '';
    if (it.kind === 'mat') return UI.matHTML(it.mat, it.n);
    if (it.kind === 'quest') return `<img class="tt-icon" src="${G.SPR.itemIcon(it)}"><div class="tt-name gold">${esc(it.name)}</div><div class="tt-sub">任務物品</div><div class="tt-body">走過去撿起它。</div>`;
    if (it.kind === 'support') {
      const s = G.SUPPORTS[it.sup];
      return `<img class="tt-icon" src="${G.SPR.itemIcon(it)}"><div class="tt-name" style="color:${s.color}">${esc(s.name)}符文</div><div class="tt-sub">支援符文${s.req ? '・限：' + G.REQ_NAMES[s.req] : '・適用所有技能'}</div><div class="tt-body">${esc(s.desc)}</div>${UI.supRankHTML(it.sup, it.lvl)}${xpBar(it)}<div class="tt-hint">點擊後選擇要鑲嵌的技能石板</div>`;
    }
    if (it.kind === 'tablet') {
      const c = G.CORES[it.core], s = G.buildSkill(st, it), v = G.variantOf(it);
      const E = G.coreLevel(st, it);
      const socks = it.sockets.map((sp, i) => {
        if (!sp) return '<span class="dim">◇ 空插槽</span>';
        const r = G.rankOf(G.supLevel(st, it.slv && it.slv[i]));
        return `<span style="color:${G.SUPPORTS[sp].color}">◆ ${G.SUPPORTS[sp].name} ${G.roman(r)}</span> <span class="dim">Lv${(it.slv && it.slv[i]) || 1}・${esc(G.SUPPORTS[sp].rt(r))}</span>${G.supValid(sp, it.core) ? '' : ' <span class="bad">（此技能無效）</span>'}`;
      }).join('<br>');
      const bonus = G.coreBonusText(E, c);
      return `<img class="tt-icon" src="${G.SPR.itemIcon(it)}"><div class="tt-name" style="color:${G.RCOL[it.rarity]}">${esc(G.coreName(it))}石板</div><div class="tt-sub">${G.RARITY[it.rarity]}技能石板・${c.target === 'dir' ? '方向' : c.target === 'tile' ? '指定格子' : '自身'}・等級 <b>${it.lvl || 1}</b>${E !== (it.lvl || 1) ? `（有效 ${E}）` : ''}${it.corrupt ? '・<span class="bad">已腐化</span>' : ''}</div>` +
        (v ? `<div class="tt-leg">異化【${esc(v.name)}】：${esc(v.desc)}</div>` : '') +
        `<div class="tt-body">${esc(c.desc(s))}</div><div class="tt-stats">冷卻 ${s.cd} 回合${s.range && c.target !== 'self' ? `・射程 ${s.range}` : ''}${it.cdLeft ? `・<span class="warn">剩餘冷卻 ${it.cdLeft}</span>` : ''}${bonus ? `・<span class="good">等級加成：${bonus}</span>` : ''}</div>${xpBar(it, G.runeMax(it))}<div class="tt-socks">${socks}</div>`;
    }
    const L = it.leg ? G.LEGENDS[it.leg] : null;
    let base = '';
    if (it.kind === 'weapon') base = `基礎傷害 ${G.weaponDmg(it)}。${(G.WEAPONS[it.base] || G.FIST).desc}`;
    else if (it.kind === 'armor') base = `最大生命 +${G.ARMORS[it.base].hp + Math.floor((it.ilvl || 1) / 4)}`;
    const rc = G.RCOL[it.rarity];
    let h = `<img class="tt-icon" src="${G.SPR.itemIcon(it)}"><div class="tt-name" style="color:${rc}">${esc(it.name)}${it.rank > 1 ? ` <span class="stars">${'★'.repeat(it.rank)}</span>` : ''}</div><div class="tt-sub">${G.RARITY[it.rarity]}${G.SLOT_NAMES[it.kind]}・${esc(G.baseName(it))}・物品等級 <b>${it.ilvl || 1}</b>${it.corrupt ? '・<span class="bad">已腐化</span>' : ''}</div>`;
    if (base) h += `<div class="tt-base">${esc(base)}</div>`;
    if (it.imp && it.imp.length) h += `<div class="tt-imp">${it.imp.map((a) => affLine(a, 'imp')).join('')}</div>`;
    if (L) h += `<div class="tt-leg">${esc(L.desc)}</div>`;
    if (it.affixes.length) h += '<div class="tt-aff">' + it.affixes.map((a) => affLine(a)).join('') + '</div>';
    if (it.cmods && it.cmods.length) h += '<div class="tt-cor">' + it.cmods.map((a) => `<div class="aff">${esc(G.modText(a.k, a.v))}</div>`).join('') + '</div>';
    if (it.ins) h += `<div class="tt-ins"><span class="dim">銘刻：</span>${esc(G.AFFIXES[it.ins.k].t(it.ins.v))}</div>`;
    h += `<div class="tt-meta dim">詞綴 ${it.affixes.length}/${G.maxAffix(it)}・可擲最高階 ${G.roman(G.affixTier(it.ilvl || 1))}</div>`;
    if (L && L.lore) h += `<div class="tt-lore">${esc(L.lore)}</div>`;
    if (cmp) h += `<div class="tt-cmp"><div class="tt-sub">目前裝備：</div>${UI.itemHTML(cmp)}</div>`;
    return h;
  };
  function xpBar(it, max) {
    const L = it.lvl || 1;
    if (L >= (max || G.RUNE_MAX)) return '<div class="xpbar max"><i style="width:100%"></i><span>最高等級</span></div>';
    const need = G.xpNeed(L);
    return `<div class="xpbar"><i style="width:${Math.min(100, (it.xp || 0) / need * 100)}%"></i><span>經驗 ${it.xp || 0}/${need}</span></div>`;
  }
  UI.xpBar = xpBar;
  UI.entHTML = function (e) {
    const st = UI.st, d = G.edef(e);
    if (e.kind === 'player') {
      return `<div class="tt-name" style="color:#f0c060">你（${esc(G.ORIGINS[st.origin].name)}）</div><div>生命 ${e.hp}/${e.mhp}${e.block ? `・格擋 ${e.block}` : ''}</div>${statusLine(e)}`;
    }
    if (e.kind === 'ally') return `<div class="tt-name" style="color:${d.color}">${esc(d.name)}</div><div>生命 ${e.hp}/${e.mhp}${e.timer ? `・剩餘 ${e.timer} 回合` : ''}</div>${statusLine(e)}<div class="tt-body">${esc(d.desc)}</div>`;
    if (e.kind === 'obj' && e.type === 'npc') { const N = G.NPCS[e.npc] || {}; return `<div class="tt-name" style="color:${N.color}">${esc(N.name || '人物')}</div><div class="tt-sub">${esc(N.title || '')}</div><div class="tt-body">${e.used ? '已經沒有什麼好說的了。' : '走向對方來交談。'}</div>`; }
    if (e.kind === 'ally' && e.sid && G.NPCS[e.sid]) return `<div class="tt-name" style="color:${d.color}">${esc(d.name)}</div><div>生命 ${e.hp}/${e.mhp}</div>${statusLine(e)}<div class="tt-body">${esc(d.desc)}</div>`;
    if (e.kind === 'obj') return `<div class="tt-name" style="color:${d.color}">${esc(e.type === 'event' && G.EVENTS[e.event] ? G.EVENTS[e.event].title : d.name)}</div><div class="tt-body">${esc(d.desc)}</div>`;
    let h = `<div class="tt-name" style="color:${e.elite.length ? '#f2d256' : d.color}">${esc(G.ename(e))}</div><div>生命 ${e.hp}/${e.mhp}${e.block ? `・護盾 ${e.block}` : ''}${d.dmg ? `・攻擊 ${G.eDmg(st, e, d.dmg)}` : ''}</div>`;
    h += `<div class="tt-intent">意圖：${esc(G.intentText(st, e))}</div>`;
    h += statusLine(e);
    h += `<div class="tt-body">${esc(d.desc)}</div>`;
    if (e.elite.length) h += '<div class="tt-aff">' + e.elite.map((a) => `<b>${G.ELITES[a].name}</b>：${esc(G.ELITES[a].desc)}`).join('<br>') + '</div>';
    if (d.shield) h += `<div class="warn">盾牌朝向：${G.DIRNAMES[e.face]}（從這個方向與兩側斜角來的直接傷害無效）</div>`;
    if (d.flying) h += '<div class="dim">飛行：不受深淵、熔岩與地面陷阱影響</div>';
    if (d.heavy) h += '<div class="dim">沉重：被推動距離 -1</div>';
    if (G.immovable(st, e)) h += '<div class="dim">無法被推動</div>';
    return h;
  };
  function statusLine(e) {
    const s = [];
    if (e.burn) s.push(`<span style="color:#ff9a40">燃燒 ${e.burn}</span>`);
    if (e.frz) s.push(`<span style="color:#8ae0ff">冰凍 ${e.frz}</span>`);
    if (e.mark) s.push('<span style="color:#ff8080">標記</span>');
    if (e.root) s.push('<span style="color:#d0c0a0">定身</span>');
    if (e.poison) s.push(`<span style="color:#a8e848">劇毒 ${e.poison}</span>`);
    if (e.bleed) s.push(`<span style="color:#ff5a5a">流血 ${e.bleed}</span>`);
    if (e.daze) s.push('<span style="color:#f0e0a0">震暈</span>');
    if (e.charm > 0) s.push(`<span style="color:#ff90d0">被蠱惑 ${e.charm}</span>`);
    if (e.statue) s.push('<span style="color:#c0c0c8">石像（無敵）</span>');
    if (e.phased) s.push('<span style="color:#c0a0ff">虛化（無敵）</span>');
    if (e.frostImm > 0) s.push('<span style="color:#6090b0">寒霜抗性</span>');
    return s.length ? `<div>${s.join('・')}</div>` : '';
  }
  UI.tileHTML = function (x, y) {
    const st = UI.st, t = G.tile(st, x, y), td = G.TERR[t];
    let h = `<div class="tt-name">${esc(td.name)}</div>${td.desc ? `<div class="tt-body">${esc(td.desc)}</div>` : ''}`;
    const cl = G.cloudAt(st, x, y);
    if (cl) h += `<div class="tt-cmp"><div class="tt-name">${G.CLOUDS[cl].name}</div><div class="tt-body">${esc(G.CLOUDS[cl].desc)}</div></div>`;
    const tr = st.traps.find((r) => r.x === x && r.y === y);
    if (tr) h += `<div class="tt-cmp"><div class="tt-name" style="color:#80c0ff">你的符文陷阱</div><div class="tt-body">敵人踏上時觸發。</div></div>`;
    if (t === G.T.VENT) h += `<div class="dim">風向：${G.DIRNAMES[st.map.tm[y * st.map.w + x] & 7]}</div>`;
    const gi = st.ground.filter((g) => g.x === x && g.y === y);
    for (const g of gi) h += `<div class="tt-cmp">${UI.itemHTML(g.item)}</div>`;
    return h;
  };
  UI.effectsHTML = function () {
    const st = UI.st, m = st.mods, raw = st.rawMods || {};
    const rows = [];
    for (const k in m) {
      if (k.indexOf('leg_') === 0 || !m[k]) continue;
      const f = G.AFFIXES[k] ? G.AFFIXES[k].t : G.EXTRA_MODS[k];
      if (m[k] < 0 && G.AFFIXES[k]) { rows.push(`・<span class="bad">${esc(G.AFFIXES[k].t(m[k]).replace('+-', '-'))}</span>`); continue; }
      if (!f) continue;
      const capped = G.CAPS[k] != null && (raw[k] || 0) >= G.CAPS[k];
      rows.push(`・${esc(f(m[k]))}${capped ? ` <span class="warn">（已達上限${(raw[k] || 0) > G.CAPS[k] ? '，溢出 ' + ((raw[k] || 0) - G.CAPS[k]) : ''}）</span>` : ''}`);
    }
    const legs = Object.keys(m).filter((k) => k.indexOf('leg_') === 0).map((k) => `<div class="tt-leg"><b>${G.LEGENDS[k.slice(4)].name}</b>：${esc(G.LEGENDS[k.slice(4)].desc)}</div>`);
    return `<div class="tt-name">目前的效果</div><div class="tt-sub">來自裝備（含固有、銘刻、腐化詞綴）與祝福的總和。規則類效果有上限；數值類效果隨詞綴階級成長。</div>${rows.length ? '<div class="tt-aff">' + rows.join('<br>') + '</div>' : '<div class="dim">尚無</div>'}${legs.join('')}`;
  };
  UI.tipFor = function (key) {
    const st = UI.st;
    const [k, a, b] = key.split(':');
    if (k === 'skill') { const t = st.inv.skills[+a]; return t ? UI.itemHTML(t) + '<div class="tt-hint">左鍵：施放・右鍵：卸下到背包</div>' : '<div class="dim">空的技能槽。從背包放入技能石板。</div>'; }
    if (k === 'sock') { const t = st.inv.skills[+a]; const s = t && t.sockets[+b]; return s ? `<div class="tt-name" style="color:${G.SUPPORTS[s].color}">${G.SUPPORTS[s].name}符文</div><div class="tt-body">${esc(G.SUPPORTS[s].desc)}</div>${UI.supRankHTML(s, t.slv && t.slv[+b])}${UI.xpBar({ lvl: (t.slv && t.slv[+b]) || 1, xp: (t.sxp && t.sxp[+b]) || 0 })}${G.supValid(s, t.core) ? '' : '<div class="bad">此技能無法使用這個支援符文</div>'}<div class="tt-hint">點擊取下到背包</div>` : '<div class="dim">空插槽：從背包點擊支援符文來鑲嵌。</div>'; }
    if (k === 'mat') return UI.matHTML(a, st.mats[a] || 0);
    if (k === 'ins') { const ins = st.inscr[+a]; return ins ? `<div class="tt-name" style="color:#80c0ff">銘文</div><div class="tt-body">${esc(G.AFFIXES[ins.k].t(ins.v))}${ins.fix ? '' : `（${G.roman(ins.t)} 階）`}</div><div class="dim">用銘刻墨刻到任何裝備的銘刻欄位，無視部位限制。</div>` : ''; }
    if (k === 'gear') { const it = st.inv.gear[a]; return it ? UI.itemHTML(it) + '<div class="tt-hint">點擊卸下</div>' : `<div class="dim">${G.SLOT_NAMES[a]}：空</div>`; }
    if (k === 'bag') {
      const it = st.inv.bag[+a]; if (!it) return '';
      let cmp = null;
      if (it.kind === 'ring') cmp = st.inv.gear.ring1;
      else if (G.GEAR_SLOTS.indexOf(it.kind) >= 0) cmp = st.inv.gear[it.kind];
      else if (it.kind === 'tablet') cmp = null;
      return UI.itemHTML(it, cmp) + `<div class="tt-hint">點擊查看選項・分解可得 ${esc(G.yieldText(st, it))}</div>`;
    }
    if (k === 'boon') { const B = G.BOONS[a]; return `<div class="tt-name" style="color:#9ae4ff">${B.name}</div><div class="tt-body">${esc(B.desc)}</div>`; }
    if (k === 'mut') { const M = G.MUTATORS[a]; return `<div class="tt-name" style="color:#ff8080">${M.name}</div><div class="tt-body">${esc(M.desc)}</div>`; }
    if (k === 'rew') { const Rw = G.REWARDS[a]; return `<div class="tt-name" style="color:#f2d256">${Rw.name}</div><div class="tt-body">${esc(Rw.desc)}</div>`; }
    if (k === 'stock') { const o = st.ents.find((e) => e.id === +a); const s = o && o.stock[+b]; return s ? UI.itemHTML(s.item) : ''; }
    if (k === 'effects') return UI.effectsHTML();
    if (k === 'txt') return `<div class="tt-body">${esc(decodeURIComponent(a))}</div>`;
    return '';
  };

  // ================================================================ sidebar & hud
  UI.renderSide = function () {
    const st = UI.st; if (!st) return;
    const P = G.P(st);
    const need = G.flaskNeed(st);
    const pct = Math.max(0, P.hp / P.mhp * 100);
    void pct;
    let h = `<div class="sec top"><div class="toprow">
      <div class="orbwrap" data-tip="txt:${encodeURIComponent('生命。歸零時冒險結束。')}"><canvas class="orbcv" width="88" height="88"></canvas><div class="orbtxt">${P.hp}<small>/${P.mhp}</small></div></div>
      <div class="topinfo">
      <div class="row1"><span class="origin">${esc(st.story && st.story.mem >= 4 ? st.story.tname : G.ORIGINS[st.origin].name)}</span><span>${st.story ? '<button class="iconbtn fatebtn" data-act="journal">命運</button>' : ''}<button class="iconbtn ascbtn ${st.ascPts ? 'glow' : ''} ${G.featureOn(st, 'ascend') ? '' : 'hidden'}" data-act="ascend">昇華${st.ascPts ? ' +' + st.ascPts : ''}</button><button class="iconbtn" data-act="settings" title="音效設定">♪</button></span></div>
      <div class="depth">${esc(UI.placeName(st))}・<span class="b-${st.biome}">${G.BIOMES[st.biome].name}</span>${st.tier ? `・<span class="tierc">階級 ${G.roman(st.tier)}</span>` : ''}</div>
      <div class="chips">
        <span class="chip blk" data-tip="txt:${encodeURIComponent('格擋：在敵人行動時抵擋傷害，你的下回合開始時歸零。')}">格擋 ${P.block}</span>
        <span class="chip flask" data-tip="txt:${encodeURIComponent(`血瓶（F）：回復 ${G.flaskHeal(st)} 生命（最大生命的 35%）並清除燃燒、劇毒與流血。每擊殺 ${need} 名敵人充能一次。`)}">血瓶 ${st.flask.charges}/${st.flask.max} <small>${st.flask.prog}/${need}</small></span>
        <span class="chip undo" data-tip="txt:${encodeURIComponent('回溯（R）：倒轉回上一回合。每層有限次數。')}">回溯 ${st.undo}</span>
        <span class="chip gold">金幣 ${st.gold}</span>
        <span class="chip fx" data-tip="effects">效果</span>
      </div></div></div>${UI.vitalsHTML ? UI.vitalsHTML(st) : ''}${statusLine(P)}${st.momentum ? `<div class="dim">動能 +${st.momentum}</div>` : ''}
    </div>`;
    h += `<div class="sec"><h4>技能 <small>${UI.mobile ? '點擊查看詳情・在下方技能列施放' : '按 1–4 瞄準，再點擊施放'}</small></h4>`;
    st.inv.skills.forEach((t, i) => {
      if (!t) { h += `<div class="skill empty" data-tip="skill:${i}"><span class="key">${i + 1}</span><span class="nm dim">（空）</span></div>`; return; }
      const c = G.CORES[t.core];
      const aim = UI.aim && UI.aim.slot === i;
      const cc = G.canCast(st, i);
      h += `<div class="skill ${cc.ok ? 'ready' : 'cd'} ${aim ? 'aim' : ''}" data-act="skill" data-i="${i}" data-tip="skill:${i}">
        <span class="key">${i + 1}</span><img class="sicon" src="${G.SPR.coreIcon(t.core, t.rarity)}"><span class="nm" style="color:${G.RCOL[t.rarity]}">${esc(G.coreName(t))}<small class="lv">${t.lvl || 1}</small></span>
        <span class="socks">${t.sockets.map((s, j) => `<span class="sock ${s ? '' : 'empty'} ${s && !G.supValid(s, t.core) ? 'bad' : ''}" ${s ? `style="background:${G.SUPPORTS[s].color}"` : ''} data-act="sock" data-i="${i}" data-j="${j}" data-tip="sock:${i}:${j}">${s ? esc(G.SUPPORTS[s].name[0]) : ''}${s ? `<sup>${G.roman(G.rankOf(G.supLevel(st, t.slv && t.slv[j])))}</sup>` : ''}</span>`).join('')}</span>
        <span class="cdv">${t.cdLeft ? t.cdLeft : '✓'}</span></div>`;
    });
    h += '</div><div class="sec"><h4>裝備</h4><div class="gear">';
    for (const s of G.GEAR_SLOTS) {
      const it = st.inv.gear[s];
      h += `<div class="slot ${it ? '' : 'empty'} ${it && it.corrupt ? 'cor' : ''}" data-act="gear" data-s="${s}" data-tip="gear:${s}" ${it ? `style="border-color:${G.RCOL[it.rarity]}"` : ''}>${it ? `<img class="gicon" src="${G.SPR.itemIcon(it)}">` : ''}<small>${G.SLOT_NAMES[s]}${it ? `<i>${it.ilvl || 1}</i>` : ''}</small><span style="color:${it ? G.RCOL[it.rarity] : '#555'}">${it ? esc(it.name) : '—'}</span></div>`;
    }
    h += '</div></div>';
    const used = st.inv.bag.filter(Boolean).length;
    h += `<div class="sec"><h4>背包 <small>${used}/${st.inv.bag.length}</small></h4><div class="bag">`;
    st.inv.bag.forEach((it, i) => {
      if (!it) { h += '<div class="cell empty"></div>'; return; }
      const c = G.itemColor(it);
      const badge = it.kind === 'tablet' || it.kind === 'support' ? (it.lvl || 1) : (it.ilvl || '');
      h += `<div class="cell r${it.rarity} ${it.corrupt ? 'cor' : ''}" data-act="bag" data-i="${i}" data-tip="bag:${i}" style="border-color:${c}"><img class="ic" src="${G.SPR.itemIcon(it)}"><b class="badge">${badge}</b></div>`;
    });
    h += '</div></div>';
    const mats = G.MAT_ORDER.filter((k) => st.mats[k]);
    h += `<div class="sec"><h4>通貨 ${G.featureOn(st, 'workshop') ? '<button class="iconbtn wsbtn" data-act="craft">⚒ 工坊</button>' : '<small>還不知道這些碎片的用途</small>'}</h4><div class="mats">${mats.length ? mats.map((k) => `<span class="matc" data-tip="mat:${k}"><img src="${G.SPR.matIcon(k)}"><b>${st.mats[k]}</b></span>`).join('') : '<span class="dim">擊殺敵人、打開寶箱、分解物品來收集通貨。</span>'}</div>`;
    if (st.inscr.length) h += `<div class="inscr">${st.inscr.map((x, i) => `<span class="insc" data-tip="ins:${i}">銘・${esc(G.AFFIXES[x.k].adj)}</span>`).join('')}</div>`;
    h += '</div>';
    if (st.boons.length) h += `<div class="sec"><h4>祝福</h4><div class="boons">${st.boons.map((b) => `<span class="boon" data-tip="boon:${b}">${G.BOONS[b].name}</span>`).join('')}</div></div>`;
    h += '<div class="sec log" id="log">' + st.log.slice(-40).map((l) => `<div class="l lc-${l.c}">${esc(l.m)}</div>`).join('') + '</div>';
    if (UI.mobile) h = `<div class="sheet-head" data-act="closesheet"><span>背包與裝備</span><b>✕</b></div>` + h;
    const side = $('#side');
    side.innerHTML = h;
    const lg = $('#log'); if (lg) lg.scrollTop = lg.scrollHeight;
    UI.renderHud();
    if (UI.renderMobile) UI.renderMobile();
  };
  UI.renderHud = function () {
    const st = UI.st; if (!st) return;
    const awake = st.ents.filter((e) => e.kind === 'enemy' && e.awake && !e.dead && G.lastVis && G.lastVis[e.y * st.map.w + e.x]).length;
    let h = st.story && st.story.obj ? `<span class="hobj" data-act-hud="journal" data-tip="txt:${encodeURIComponent('目前的目標（按 O 查看命運）：' + st.story.obj)}">◈ ${esc(st.story.obj)}</span>` : '';
    h += `<span class="hd">${st.mode === 'story' ? esc(UI.placeName(st)) : `第 ${st.depth} 層`}</span><span class="hb b-${st.biome}" data-tip="txt:${encodeURIComponent(G.BIOMES[st.biome].desc)}">${G.BIOMES[st.biome].name}</span><span class="ht">回合 ${st.turn}</span>`;
    const allies = st.ents.filter((e) => e.kind === 'ally' && !e.dead).length;
    if (allies) h += `<span class="hal">盟友・${allies}</span>`;
    if (st.reward && G.REWARDS[st.reward]) h += `<span class="hrew" data-tip="rew:${st.reward}">${G.REWARDS[st.reward].name}</span>`;
    for (const m of st.mutators) h += `<span class="hmut" data-tip="mut:${m}">${G.MUTATORS[m].name}</span>`;
    if (awake) h += `<span class="hen">交戰中・${awake}</span>`;
    if (st.enrageAt && G.isBossDepth(st.depth) && st.ents.some((e) => e.kind === 'enemy' && G.edef(e).boss && !e.dead)) h += st.turn >= st.enrageAt ? '<span class="hen">首領狂暴中</span>' : `<span class="hmut" data-tip="txt:${encodeURIComponent('時間拖得越久，首領越危險：倒數結束後，它的傷害每 4 回合提高一次。')}">狂暴倒數 ${st.enrageAt - st.turn}</span>`;
    $('#hud').innerHTML = h;
    const ab = $('#aimbar');
    if (UI.aim) {
      const c = G.CORES[UI.aim.core];
      ab.innerHTML = `<b>【${esc(c.name)}】</b> ${c.target === 'dir' ? '滑鼠指向或按方向鍵選擇方向' : c.target === 'tile' ? '滑鼠指向或方向鍵移動游標選擇目標' : '確認施放'}，<b>點擊 / Enter</b> 施放，<b>Esc / 右鍵</b> 取消`;
      ab.style.display = 'block';
    } else {
      ab.innerHTML = '移動 WASD/方向鍵（QEZC 斜向）・撞擊敵人＝攻擊・空白鍵 等待・1–4 技能・F 血瓶・R 回溯・X 自動探索・G 前往階梯・I 工坊・M 地圖・? 說明';
      ab.style.display = 'block';
    }
  };

  // ================================================================ actions
  UI.inCombat = function () {
    const st = UI.st, P = G.P(st), vis = G.lastVis;
    return st.ents.some((e) => e.kind === 'enemy' && !e.dead && e.awake && G.cheb(e.x, e.y, P.x, P.y) <= 10 && vis && vis[e.y * st.map.w + e.x]);
  };
  UI.doAct = function (a) {
    const st = UI.st;
    if (!st || st.over || UI.modal) return { used: false };
    const snap = G.clone(st);
    const res = G.act(st, a);
    if (res.used) { UI.undo.push(snap); if (UI.undo.length > 40) UI.undo.shift(); }
    UI.after(res);
    return res;
  };
  UI.after = function (res) {
    const st = UI.st;
    UI.preview = null; UI.pvKey = '';
    if (UI.aim) UI.cancelAim(true);
    if (res && res.interact) UI.interact(res.interact);
    if (st.over) { UI.renderSide(); setTimeout(UI.onDeath, 900); return; }
    if (st.fell) {
      const opts = G.genDescent(st);
      UI.descend(opts[G.ri(st, 0, opts.length - 1)]);
      UI.toast('你跌落到了下一層！', 'bad');
      return;
    }
    if (st.victory && !st.victoryShown) { st.victoryShown = true; setTimeout(UI.openVictory, 700); }
    else if (res && res.used && st.onStairs) { if (st.mode === 'story') UI.openZoneExit(); else UI.openDescent(); }
    if (st.ents.some((e) => e.kind === 'enemy' && e.intent && G.lastVis && G.lastVis[e.y * st.map.w + e.x])) {
      UI.hint('intent', '<b>敵人意圖</b>：紅色格子是敵人「下一回合」會攻擊的位置，數字是傷害。<br>移開、把它推走、冰凍它，或讓它的攻擊打到別的敵人。');
    }
    const P = G.P(st);
    if (P.hp * 2 < P.mhp) UI.hint('lowhp', '<b>生命偏低</b>：按 <b>F</b> 喝血瓶（擊殺敵人會重新充能），或按 <b>R</b> 回溯上一回合重新思考。');
    if (res && res.used && st.onStairs && st.mode !== 'story') UI.hint('stairs', '<b>下行階梯</b>：每條道路帶有不同的獎勵與變異。變異越多越危險，但戰利品越好。');
    if (Object.keys(st.mats).some((k) => st.mats[k] > 0)) UI.hint('mats', '<b>通貨</b>：深淵裡的每一件戰利品都有用。用通貨在<b>工坊</b>（背包裡的 ⚒ 按鈕、物品選單，或按 <b>I</b>）淬鍊、磨礪、銘刻、融合你的裝備，讓舊裝備跟著你一路變強。');
    if (st.inv.skills.some((t) => t && (t.lvl || 1) >= 3)) UI.hint('runelv', '<b>符文等級</b>：裝備中的核心與支援符文會隨擊殺升級。核心每 3 級傷害 +1、10 級冷卻 -1；支援符文每 5 級提升一階強度。重複的符文可以在工坊「吞噬」。');
    if (st.inv.bag.some((it) => it && it.kind === 'support')) UI.hint('support', '<b>支援符文</b>：點擊背包中的符文，把它鑲嵌到技能石板的插槽裡。同一顆符文在不同技能上效果完全不同。');
    UI.music();
    UI.saveRun();
    UI.renderSide();
  };
  UI.music = function () {
    const st = UI.st;
    if (!st) { G.A.setTheme('title'); G.A.setIntensity(0); return; }
    G.A.setTheme(st.biome, G.isBossDepth(st.depth));
    G.A.setIntensity(UI.inCombat() ? 1 : 0);
  };
  UI.invOp = function (fn) {
    const st = UI.st;
    if (!st || st.over) return;
    const combat = UI.inCombat();
    const snap = G.clone(st);
    if (!fn()) { UI.renderSide(); return; }
    if (combat) {
      UI.undo.push(snap);
      G.log(st, '戰鬥中更換裝備花費了一回合。', 'warn');
      G.act(st, { t: 'pass' });
      UI.after({ used: true });
    } else { UI.saveRun(); UI.renderSide(); }
  };
  UI.doUndo = function () {
    const st = UI.st;
    if (!st || st.over || UI.modal) return;
    if (st.mutators.indexOf('cursed') >= 0) { UI.toast('詛咒：這一層無法回溯。', 'bad'); return; }
    if (st.undo <= 0) { UI.toast('這一層的回溯次數已經用完了。', 'bad'); return; }
    if (!UI.undo.length) { UI.toast('沒有可以回溯的回合。'); return; }
    const prev = UI.undo.pop();
    prev.undo = st.undo - 1;
    prev.log = st.log.slice();
    G.log(prev, '時光倒流……', 'event');
    UI.st = prev;
    G.updateAwake(prev);
    G.FX.length = 0;
    UI.aim = null; UI.preview = null; UI.pvKey = '';
    UI.saveRun(); UI.renderSide();
  };
  UI.descend = function (opt) {
    const st = UI.st;
    G.descend(st, opt);
    UI.undo = [];
    UI.closeModal();
    R().snap(st);
    UI.saveRun(); UI.renderSide();
    G.A.play('descend');
    UI.music();
    UI.titleCard(st);
    if (G.isBossDepth(st.depth)) UI.toast(`<b>首領層</b>：${esc(G.BOSSES[G.bossTypeFor(st.depth)].name)}在等待著你。`, 'bad', 5000);
    if (st.depth > (UI.meta.best.depth || 0)) { UI.meta.best.depth = st.depth; UI.saveMeta(); }
  };
  const R = () => G.R;

  // ================================================================ aiming & preview
  UI.startAim = function (slot) {
    const st = UI.st;
    if (!st || st.over || UI.modal) return;
    if (UI.aim && UI.aim.slot === slot) { UI.confirmAim(); return; }
    const cc = G.canCast(st, slot);
    if (!cc.ok) { UI.toast(esc(cc.why)); G.A.play('deny'); return; }
    UI.stopAuto();
    const tab = st.inv.skills[slot], s = G.buildSkill(st, tab), core = G.CORES[tab.core];
    const P = G.P(st);
    const A = UI.aim = { slot, s, core: tab.core, dirMode: core.target === 'dir', self: core.target === 'self', targets: core.target === 'tile' ? G.tileTargets(st, s) : null, dir: null, tx: null, ty: null };
    const vis = G.lastVis;
    const enemies = st.ents.filter((e) => e.kind === 'enemy' && !e.dead && vis && vis[e.y * st.map.w + e.x]).sort((a, b) => G.cheb(a.x, a.y, P.x, P.y) - G.cheb(b.x, b.y, P.x, P.y));
    if (A.dirMode) {
      if (UI.hover && (UI.hover.x !== P.x || UI.hover.y !== P.y)) A.dir = G.snapDir(UI.hover.x - P.x, UI.hover.y - P.y);
      else if (enemies[0]) A.dir = G.snapDir(enemies[0].x - P.x, enemies[0].y - P.y);
    } else if (!A.self) {
      const cand = enemies.find((e) => G.validTarget(st, s, { x: e.x, y: e.y }));
      if (cand) { A.tx = cand.x; A.ty = cand.y; } else if (A.targets.length) { A.tx = A.targets[0][0]; A.ty = A.targets[0][1]; }
      if (!A.targets.length) { UI.toast('沒有可用的目標。'); UI.aim = null; return; }
    }
    UI.updateAimPreview();
    UI.renderSide();
  };
  UI.cancelAim = function (silent) { UI.aim = null; UI.preview = null; UI.pvKey = ''; if (!silent) UI.renderSide(); };
  UI.aimTarget = function () {
    const A = UI.aim; if (!A) return null;
    if (A.self) return {};
    if (A.dirMode) return A.dir != null && A.dir >= 0 ? { dir: A.dir } : null;
    return A.tx != null ? { x: A.tx, y: A.ty } : null;
  };
  UI.updateAimPreview = function () {
    const A = UI.aim; if (!A) return;
    const tg = UI.aimTarget();
    const key = 'aim' + A.slot + JSON.stringify(tg);
    if (key === UI.pvKey) return;
    UI.pvKey = key;
    if (!tg || !G.validTarget(UI.st, A.s, tg)) { UI.preview = null; return; }
    UI.preview = UI.computePreview({ t: 'skill', slot: A.slot, tg });
  };
  UI.confirmAim = function () {
    const A = UI.aim; if (!A) return;
    const tg = UI.aimTarget();
    if (!tg || !G.validTarget(UI.st, A.s, tg)) { UI.toast('無效的目標。'); return; }
    const slot = A.slot;
    UI.aim = null;
    UI.doAct({ t: 'skill', slot, tg });
  };
  UI.computePreview = function (action) {
    const st = UI.st;
    const c = G.clone(st);
    const hits = [];
    G.PREVIEW = hits;
    try {
      if (action.t === 'skill') G.castSkill(c, action.slot, action.tg);
      else if (action.t === 'melee') G.melee(c, action.dir);
    } catch (err) { console.error(err); } finally { G.PREVIEW = null; }
    const diff = [];
    for (const e of st.ents) {
      if (e.dead) continue;
      const ce = c.ents.find((x) => x.id === e.id);
      if (!ce) { diff.push({ id: e.id, x: e.x, y: e.y, dead: true }); continue; }
      const dmg = Math.max(0, e.hp - ce.hp);
      const moved = ce.x !== e.x || ce.y !== e.y;
      let status = '';
      if (!e.frz && ce.frz && !ce.dead) status += '凍';
      if (!e.burn && ce.burn && !ce.dead) status += '燃';
      if (!e.mark && ce.mark && !ce.dead) status += '標';
      if (e.kind === 'player' && !moved && !dmg) continue;
      if (dmg > 0 || ce.dead || moved || status) diff.push({ id: e.id, x: e.x, y: e.y, nx: ce.x, ny: ce.y, dmg, dead: !!ce.dead, moved, status, isPlayer: e.kind === 'player' });
    }
    return { hits, diff, player: { x: c.ents[0].x, y: c.ents[0].y } };
  };

  // ================================================================ auto travel / explore
  function passFor(st, x, y, goal) {
    const P = G.P(st);
    if (!st.map.seen[y * st.map.w + x]) return false;
    if (!G.walkable(st, x, y, P)) return false;
    const t = G.tile(st, x, y);
    if (!goal && (t === T.FIRE || t === T.WEB || t === T.STAIRS)) return false;
    const o = G.entAt(st, x, y);
    if (o && o !== P && !goal) return false;
    return true;
  }
  function bfsPath(st, goalFn, exactGoal) {
    const P = G.P(st), w = st.map.w, h = st.map.h;
    const prev = new Int32Array(w * h).fill(-1);
    const start = P.y * w + P.x;
    prev[start] = start;
    const q = [start];
    for (let qi = 0; qi < q.length; qi++) {
      const i = q[qi], x = i % w, y = (i / w) | 0;
      if (i !== start && goalFn(x, y)) {
        const path = []; let c = i;
        while (c !== start) { path.push(c); c = prev[c]; }
        return path.reverse().map((k) => [k % w, (k / w) | 0]);
      }
      for (const [dx, dy] of D) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const k = ny * w + nx;
        if (prev[k] >= 0) continue;
        const isGoal = exactGoal && exactGoal[0] === nx && exactGoal[1] === ny;
        if (!passFor(st, nx, ny, isGoal)) continue;
        prev[k] = i; q.push(k);
      }
    }
    return null;
  }
  function danger(st) {
    const P = G.P(st), vis = G.lastVis;
    return st.ents.some((e) => e.kind === 'enemy' && !e.dead && vis && vis[e.y * st.map.w + e.x] && (e.awake || G.cheb(e.x, e.y, P.x, P.y) <= 6));
  }
  UI.stopAuto = function () { if (UI.auto) { clearTimeout(UI.auto.timer); UI.auto = null; } };
  UI.startTravel = function (tx, ty) {
    const st = UI.st;
    if (danger(st)) { UI.toast('附近有敵人，無法自動移動。'); return; }
    const path = bfsPath(st, (x, y) => x === tx && y === ty, [tx, ty]);
    if (!path) return;
    UI.auto = { kind: 'travel', path, i: 0, hp: G.P(st).hp };
    UI.autoTick();
  };
  UI.stairsPos = function (st) {
    const i = st.map.t.findIndex((t, k) => t === T.STAIRS && st.map.seen[k]);
    return i >= 0 ? [i % st.map.w, (i / st.map.w) | 0] : null;
  };
  // nothing left to explore or pick up (cheap BFS, used to swap the 探索 button for 階梯)
  UI.floorExplored = function (st) {
    const m = st.map, w = m.w;
    return !bfsPath(st, (x, y) => {
      if (st.ground.some((g) => g.x === x && g.y === y) && G.bagFree(st) >= 0) return true;
      for (const [dx, dy] of D) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < m.h && !m.seen[ny * w + nx] && !G.opaqueT(G.tile(st, x, y))) return true; }
      return false;
    });
  };
  UI.goStairs = function () {
    const st = UI.st;
    if (!st || st.over || UI.modal) return;
    const p = UI.stairsPos(st), P = G.P(st);
    if (!p) { UI.toast('還沒有找到下行階梯。'); return; }
    if (p[0] === P.x && p[1] === P.y) { if (st.mode === 'story') UI.openZoneExit(); else UI.openDescent(); return; }
    if (danger(st)) { UI.toast('附近有敵人，無法自動移動。'); return; }
    UI.startTravel(p[0], p[1]);
  };
  UI.startExplore = function () {
    const st = UI.st;
    if (danger(st)) { UI.toast('附近有敵人，無法自動探索。'); return; }
    UI.auto = { kind: 'explore', hp: G.P(st).hp };
    UI.autoTick();
  };
  UI.autoTick = function () {
    const A = UI.auto, st = UI.st;
    if (!A || !st || st.over || UI.modal) { UI.stopAuto(); return; }
    const P = G.P(st);
    if (P.hp < A.hp || (A.started && danger(st))) { UI.stopAuto(); UI.toast('發現敵人！'); return; }
    A.started = true;
    let step = null;
    if (A.kind === 'travel') {
      step = A.path[A.i++];
      if (!step) { UI.stopAuto(); return; }
    } else {
      const m = st.map, w = m.w;
      const path = bfsPath(st, (x, y) => {
        if (st.ground.some((g) => g.x === x && g.y === y) && G.bagFree(st) >= 0) return true;
        for (const [dx, dy] of D) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < m.h && !m.seen[ny * w + nx] && !G.opaqueT(G.tile(st, x, y))) return true; }
        return false;
      });
      if (!path) {
        UI.stopAuto();
        const si = st.map.t.findIndex((t, i) => t === T.STAIRS && st.map.seen[i]);
        UI.toast(si >= 0 ? (UI.mobile ? '這一層已經探索完畢。按「階梯」直接前往。' : '這一層已經探索完畢。按 G 直接前往階梯。') : '這一層已經探索完畢。');
        if (UI.renderMobile) UI.renderMobile();
        return;
      }
      step = path[0];
    }
    const dir = G.dirOf(step[0] - P.x, step[1] - P.y);
    if (dir < 0 || G.cheb(step[0], step[1], P.x, P.y) !== 1) { UI.stopAuto(); return; }
    const res = UI.doAct({ t: 'move', dir });
    if (!res.used || UI.modal) { UI.stopAuto(); return; }
    if (UI.auto) UI.auto.timer = setTimeout(UI.autoTick, 55);
  };

  // ================================================================ interactions & modals
  UI.openModal = function (html, handler, opts) {
    UI.stopAuto();
    UI.modal = { handler, closable: !opts || opts.closable !== false };
    const m = $('#modal');
    m.innerHTML = `<div class="mbox ${opts && opts.wide ? 'wide' : ''}">${html}</div>`;
    m.classList.remove('hidden');
    showTip(null);
  };
  UI.closeModal = function () {
    UI.modal = null;
    $('#modal').classList.add('hidden');
    $('#modal').innerHTML = '';
    showTip(null);
  };
  UI.interact = function (id) {
    const st = UI.st, o = st.ents.find((e) => e.id === id);
    if (!o) return;
    const d = G.edef(o);
    if (d.interact === 'chest') { G.openChest(st, o); UI.saveRun(); UI.renderSide(); return; }
    if (d.interact === 'shrine') return UI.openShrine(o);
    if (d.interact === 'merchant') return UI.openMerchant(o);
    if (d.interact === 'event') return UI.openEvent(o);
    if (d.interact === 'npc') return UI.openStory(o);
    if (d.interact === 'note') return UI.openNote(o);
    if (d.interact === 'waystone') return UI.openTravel();
    if (d.interact === 'anvil') return UI.openCraft(null);
    if (d.interact === 'altar') return UI.openAscend();
    if (G.useObject(st, o)) { UI.saveRun(); UI.renderSide(); }
  };
  UI.openDescent = function () {
    const st = UI.st;
    const opts = G.genDescent(st);
    const next = st.depth + 1;
    let h = `<h2>通往深處的道路</h2><p class="sub">選擇第 ${next} 層的道路。變異越多，戰利品越好——也越危險。</p><div class="cards">`;
    opts.forEach((o, i) => {
      const bonus = o.mut.length + Math.floor(next / 4);
      h += `<div class="card ${o.boss ? 'boss' : ''}" data-act="pick" data-i="${i}">
        <div class="biome b-${o.biome}">${G.BIOMES[o.biome].name}</div><div class="bdesc">${esc(G.BIOMES[o.biome].desc)}</div>
        <div class="reward">${G.REWARDS[o.reward].name}</div><div class="rdesc">${esc(G.REWARDS[o.reward].desc)}</div>
        <div class="muts">${o.mut.length ? o.mut.map((m) => `<div class="mut"><b>${G.MUTATORS[m].name}</b>　${esc(G.MUTATORS[m].desc)}</div>`).join('') : '<div class="calm">無變異</div>'}</div>
        <div class="bonus">戰利品品質 +${bonus}</div></div>`;
    });
    h += '</div><div class="btns"><button data-act="close">留在這一層</button></div>';
    UI.openModal(h, (act, el) => { if (act === 'pick') UI.descend(opts[+el.dataset.i]); }, { wide: true });
  };
  UI.openShrine = function (o) {
    let h = '<h2>祝福神龕</h2><p class="sub">選擇一項祝福。它會伴隨你直到這趟冒險結束。</p><div class="cards">';
    o.choices.forEach((b, i) => { h += `<div class="card" data-act="boon" data-i="${i}"><div class="reward" style="color:#9ae4ff">${G.BOONS[b].name}</div><div class="rdesc">${esc(G.BOONS[b].desc)}</div></div>`; });
    h += '</div><div class="btns"><button data-act="close">稍後再說</button></div>';
    UI.openModal(h, (act, el) => {
      if (act === 'boon') { G.takeBoon(UI.st, o, o.choices[+el.dataset.i]); UI.closeModal(); UI.saveRun(); UI.renderSide(); }
    }, { wide: true });
  };
  UI.openEvent = function (o) {
    const st = UI.st, ev = G.EVENTS[o.event];
    const choices = ev.choices(st);
    let h = `<h2>${esc(ev.title)}</h2><p class="story">${esc(ev.text)}</p><div class="choices">`;
    choices.forEach((c, i) => { h += `<button class="choice" data-act="ev" data-i="${i}" ${c.ok === false ? 'disabled' : ''}>${esc(c.t)}</button>`; });
    h += '</div>';
    UI.openModal(h, (act, el) => {
      if (act !== 'ev') return;
      const msg = G.runEvent(st, o, +el.dataset.i);
      UI.saveRun(); UI.renderSide();
      if (msg) UI.openModal(`<h2>${esc(ev.title)}</h2><p class="story">${esc(msg)}</p><div class="btns"><button data-act="close">繼續</button></div>`, () => {});
      else UI.closeModal();
    });
  };
  UI.openVictory = function () {
    const st = UI.st;
    G.A.play('victory');
    if (st.mode === 'story') {
      const firstClear = !UI.meta.storyClear;
      UI.meta.storyClear = 1; UI.meta.wins++; UI.meta.shards += 60; UI.saveMeta();
      st.storyEnded = true;
      UI.openModal(`${UI.endingHTML(st)}<p class="story">${firstClear ? '<b class="gold">無盡模式與每日挑戰已解鎖。</b><br>現在你知道深淵裡的一切是從哪裡來的了——在無盡模式裡，它們會以純粹的形式等著你：沒有故事，只有更深的黑暗。<br>' : ''}+60 記憶碎片</p><div class="btns"><button data-act="end" class="primary">闔上這段故事</button></div>`, (act) => {
        if (act === 'end') { st.over = true; st.retired = true; UI.clearRun(); UI.closeModal(); UI.showTitle(); }
      }, { closable: false, wide: true });
      return;
    }
    let unl = '';
    if (!st.daily && (st.tier || 0) >= (UI.meta.tierMax || 0)) { UI.meta.tierMax = (st.tier || 0) + 1; UI.saveMeta(); unl = `<br><br><b class="gold">解鎖了深淵階級 ${G.roman(UI.meta.tierMax)}。</b>更深的黑暗，更好的戰利品。`; }
    UI.openModal(`${st.story ? UI.endingHTML(st) : '<h2 class="gold">深淵之眼閉上了</h2>'}<p class="story">${st.story ? '' : '你擊敗了第十層的守門者。<br>'}傳說在此止步——但階梯仍向下延伸，通往沒有盡頭的黑暗。<br>在<b>無盡深淵</b>中，每一層都會帶著更多變異。你能走多深？${unl}</p>
      <div class="btns"><button data-act="cont" class="primary">繼續深入無盡深淵</button><button data-act="retire">凱旋而歸（結束冒險，額外 +40 記憶碎片）</button></div>`, (act) => {
      if (act === 'cont') { UI.closeModal(); UI.meta.wins++; UI.saveMeta(); }
      if (act === 'retire') { UI.meta.wins++; st.retired = true; st.over = true; UI.closeModal(); UI.onDeath(); }
    }, { closable: false });
  };
  UI.onDeath = function () {
    const st = UI.st;
    if (st && st.mode === 'story' && !st.retired && !st.storyEnded) { UI.storyRevive(); return; }
    if (!st || st.deathShown) return;
    st.deathShown = true;
    UI.stopAuto();
    let gain = st.depth * 2 + st.stats.bosses * 10 + Math.floor(st.stats.kills / 8) + Math.max(0, st.depth - 10) * 2;
    if (st.retired) gain += 40;
    gain = Math.round(gain * (1 + 0.5 * (st.tier || 0)));
    UI.meta.shards += gain; UI.meta.runs++;
    if (st.depth > (UI.meta.best.depth || 0)) UI.meta.best.depth = st.depth;
    if (st.daily) { const d = UI.meta.daily[st.daily] || 0; UI.meta.daily[st.daily] = Math.max(d, st.depth); }
    UI.saveMeta(); UI.clearRun();
    const combos = Object.keys(st.stats.combos).map((k) => `${G.COMBOS[k].name}×${st.stats.combos[k]}`).join('　') || '無';
    const QUOTES = ['深淵不會記得你的名字。', '黑暗吞下了最後一絲火光。', '你的骨頭，將成為下一個人的路標。', '低語聲停了。這一次，是為了你。', '刻印碎裂了，但深淵仍在呼吸。'];
    UI.openModal(`<h2 class="${st.retired ? 'gold' : 'bad'}">${st.retired ? '凱旋而歸' : '你倒在了深淵之中'}</h2>${st.retired ? '' : `<p class="story quote">「${QUOTES[st.seed % QUOTES.length]}」</p>`}
      <div class="summary">
        <div><span>到達深度</span><b>${st.depth}</b></div><div><span>擊殺</span><b>${st.stats.kills}</b></div><div><span>深淵階級</span><b>${st.tier ? G.roman(st.tier) : '標準'}</b></div>
        <div><span>擊敗首領</span><b>${st.stats.bosses}</b></div><div><span>經過回合</span><b>${st.stats.turns}</b></div>
      </div><p class="dim">觸發的連鎖反應：${esc(combos)}</p>
      <p class="gain">獲得 <b>${gain}</b> 記憶碎片（本次冒險中的新發現另外獲得 ${st.stats.found || 0}）</p>
      <div class="btns"><button data-act="title" class="primary">返回聖所</button></div>`, (act) => { if (act === 'title') { UI.closeModal(); UI.showTitle(); } }, { closable: false });
  };

  UI.openSettings = function () {
    const S = UI.meta.settings;
    const row = (k, label) => `<div class="setrow"><span>${label}</span><input type="range" min="0" max="100" value="${Math.round(S[k] * 100)}" data-set="${k}"><b id="sv-${k}">${Math.round(S[k] * 100)}</b></div>`;
    UI.openModal(`<h2>音效設定</h2><div class="settings">${row('master', '主音量')}${row('music', '音樂')}${row('sfx', '音效')}
      <label class="setrow"><span>靜音</span><input type="checkbox" data-set="mute" ${S.mute ? 'checked' : ''}></label></div>
      <p class="dim">音樂會依地域變化，進入戰鬥時加入鼓點，首領戰節奏更快。</p>
      <div class="btns"><button data-act="close" class="primary">完成</button></div>`, () => {});
    const box = document.querySelector('#modal .settings');
    box.addEventListener('input', (e) => {
      const k = e.target.dataset.set; if (!k) return;
      if (k === 'mute') S.mute = e.target.checked; else { S[k] = e.target.value / 100; const lab = document.getElementById('sv-' + k); if (lab) lab.textContent = e.target.value; }
      G.A.load(S); UI.saveMeta();
      if (k === 'sfx') G.A.play('ui');
    });
  };
  // item context menu
  UI.itemMenu = function (src, idx, ev) {
    const st = UI.st;
    const opts = [];
    if (src === 'bag') {
      const it = st.inv.bag[idx]; if (!it) return;
      if (it.kind === 'ring') { opts.push(['裝備到戒指（左）', () => G.equipGear(st, idx, 'ring1')]); opts.push(['裝備到戒指（右）', () => G.equipGear(st, idx, 'ring2')]); }
      else if (G.isGear(it)) opts.push(['裝備', () => G.equipGear(st, idx)]);
      else if (it.kind === 'tablet') {
        for (let i = 0; i < 4; i++) { const cur = st.inv.skills[i]; opts.push([`放入技能槽 ${i + 1}${cur ? `（替換 ${G.coreName(cur)}）` : ''}`, () => G.equipTablet(st, idx, i)]); }
      } else if (it.kind === 'support') {
        st.inv.skills.forEach((t, i) => {
          if (!t) return;
          t.sockets.forEach((s, j) => {
            const ok = G.supValid(it.sup, t.core);
            opts.push([`鑲嵌到 ${i + 1}【${G.coreName(t)}】插槽 ${j + 1}${s ? `（替換 ${G.SUPPORTS[s].name}）` : ''}${ok ? '' : ' ⚠無效'}`, () => G.socketGem(st, idx, { skill: i }, j), ok ? '' : 'warnopt']);
          });
        });
        if (!opts.length) opts.push(['（沒有已裝備的技能石板可以鑲嵌）', null]);
      }
      if (G.craftFor(it, st).length) opts.push(['⚒ 工坊（打造）', () => { setTimeout(() => UI.openCraft({ src: 'bag', i: idx }), 0); return false; }, 'craftopt']);
      opts.push([`分解 → ${G.yieldText(st, it)}`, () => { const got = G.salvage(st, idx); G.log(st, `分解了 ${it.kind === 'tablet' ? G.coreName(it) : it.name}：${Object.keys(got).map((k) => k === 'gold' ? got[k] + ' 金' : G.MATS[k].name + '×' + got[k]).join('、')}`, 'craft'); G.A.play('salvage'); return true; }, 'danger']);
    } else if (src === 'gear') {
      const it = st.inv.gear[idx]; if (!it) return;
      opts.push(['⚒ 工坊（打造）', () => { setTimeout(() => UI.openCraft({ src: 'gear', i: idx }), 0); return false; }, 'craftopt']);
      opts.push(['卸下到背包', () => G.unequipGear(st, idx)]);
    } else if (src === 'skill') {
      const it = st.inv.skills[idx]; if (!it) return;
      opts.push(['⚒ 工坊（打造）', () => { setTimeout(() => UI.openCraft({ src: 'skill', i: idx }), 0); return false; }, 'craftopt']);
      opts.push(['卸下到背包', () => G.unequipTablet(st, idx)]);
    } else if (src === 'sock') {
      const [si, sj] = String(idx).split(':').map(Number);
      const t = st.inv.skills[si]; if (!t) return;
      if (t.sockets[sj]) opts.push(['取下符文到背包', () => G.unsocket(st, si, sj)]);
    }
    const menu = $('#menu');
    menu.classList.toggle('msheet', !!UI.mobile);
    const detail = UI.mobile ? `<div class="mi-detail">${src === 'bag' ? UI.tipFor('bag:' + idx) : src === 'gear' ? UI.tipFor('gear:' + idx) : src === 'sock' ? UI.tipFor('sock:' + idx) : UI.tipFor('skill:' + idx)}</div>` : '';
    menu.innerHTML = detail + opts.map((o, i) => `<div class="mi ${o[1] ? '' : 'dis'} ${o[2] || ''}" data-i="${i}">${esc(o[0])}</div>`).join('');
    if (UI.mobile) menu.innerHTML += '<div class="mi mi-close" data-i="-1">關閉</div>';
    menu.style.display = 'block';
    if (UI.mobile) { menu.style.left = ''; menu.style.top = ''; menu.onclick = (e) => { const el = e.target.closest('.mi'); if (!el) return; menu.style.display = 'none'; const o = opts[+el.dataset.i]; if (o && o[1]) UI.invOp(o[1]); }; showTip(null); return; }
    const r = menu.getBoundingClientRect();
    let x = ev.clientX, y = ev.clientY;
    if (x + r.width > window.innerWidth) x = window.innerWidth - r.width - 6;
    if (y + r.height > window.innerHeight) y = window.innerHeight - r.height - 6;
    menu.style.left = x + 'px'; menu.style.top = y + 'px';
    menu.onclick = (e) => {
      const el = e.target.closest('.mi'); if (!el) return;
      const o = opts[+el.dataset.i];
      menu.style.display = 'none';
      if (o && o[1]) UI.invOp(o[1]);
    };
    showTip(null);
  };

  // ================================================================ screens
  UI.showScreen = function (html) {
    const s = $('#screen');
    s.innerHTML = html; s.classList.remove('hidden');
  };
  UI.hideScreen = () => { $('#screen').classList.add('hidden'); $('#screen').innerHTML = ''; };
  const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  UI.showTitle = function () {
    UI.st = null;
    UI.closeModal();
    const m = UI.meta;
    const cx = m.codex;
    let found = 0, total = 0;
    for (const k in cx) { const src = codexSrc(k); total += Object.keys(src).length; found += Object.keys(src).filter((id) => cx[k][id]).length; }
    const daily = m.daily[todayStr()];
    UI.music();
    UI.showScreen(`<canvas id="titlecv"></canvas><div class="title-wrap">
      <div class="logo"><div class="l1">深淵刻印</div><div class="l2">SIGIL OF THE ABYSS</div></div>
      <p class="tag">回合制・意圖可見・符文組合<br>每一步都是一道謎題。深淵沒有盡頭。</p>
      <div class="menu">
        ${UI.hasRun() ? `<button data-s="continue" class="primary">繼續冒險 <small>${UI.runModeLabel()}</small></button>` : ''}
        <button data-s="story" class="${UI.hasRun() ? '' : 'primary'}">故事模式 <small>《第七百號》${m.storyClear ? '・已通關' : ''}</small></button>
        <button data-s="new" ${m.storyClear ? '' : 'disabled'}>無盡模式 <small>${m.storyClear ? '純粹的深淵' : '完成故事後解鎖'}</small></button>
        <button data-s="daily" ${m.storyClear ? '' : 'disabled'}>每日挑戰 <small>${!m.storyClear ? '完成故事後解鎖' : daily != null ? `今日最佳：第 ${daily} 層` : todayStr()}</small></button>
        <button data-s="sanctum">聖所 <small>記憶碎片 ${m.shards}</small></button>
        <button data-s="codex">圖鑑 <small>${found} / ${total}</small></button>
        <button data-s="help">遊戲說明</button>
        <button data-s="settings">音效設定</button>
        <button data-s="reset" class="resetbtn">清除存檔 <small>從頭開始</small></button>
      </div>
      <div class="dim tapnote">（點擊任意處啟用音效）</div>
      <div class="meta-line">最深紀錄：第 ${m.best.depth || 0} 層・冒險次數 ${m.runs}・凱旋 ${m.wins}</div>
    </div>`);
  };
  UI.runModeLabel = function () { try { const r = JSON.parse(localStorage.getItem(RUN_KEY)); return r.mode === 'story' && r.story ? '故事：' + (r.story.inHub ? G.HUBS[r.story.hub].name : G.ZONES[r.story.zone].name) : `無盡：第 ${r.depth} 層`; } catch (e) { return ''; } };
  UI.showOrigins = function (daily, mode) {
    UI.newMode = mode || 'endless';
    if (daily) {
      const ds = todayStr(), seed = G.strHash('daily' + ds);
      const ors = Object.keys(G.ORIGINS);
      const o = ors[seed % ors.length];
      UI.startRun(o, seed, ds);
      return;
    }
    const m = UI.meta;
    m.tier = Math.min(m.tier || 0, m.tierMax || 0);
    let h = `<div class="panel-screen"><h2>選擇你的起源</h2>${UI.newMode === 'story' ? '<p class="sub" style="text-align:center">故事模式：四幕的漫長旅程。你的起源決定你的戰鬥方式——故事，由你的選擇決定。</p>' : ''}`;
    if (UI.newMode !== 'story') h += `<div class="tiers"><div class="tlabel">深淵階級</div>`;
    if (UI.newMode !== 'story') for (let t = 0; t <= (m.tierMax || 0) + 1; t++) h += `<button data-s="tier" data-t="${t}" class="${t === m.tier ? 'on' : ''}" ${t > (m.tierMax || 0) ? 'disabled' : ''}>${t === 0 ? '標準' : G.roman(t)}</button>`;
    if (UI.newMode !== 'story') h += `<div class="tdesc">${esc(G.TIER_INFO(m.tier))}${(m.tierMax || 0) < 20 ? `<span class="dim">　在階級 ${(m.tierMax ? G.roman(m.tierMax) : '標準')} 擊敗第 10 層首領，解鎖下一階。</span>` : ''}</div></div>`;
    h += '<div class="cards">';
    for (const k in G.ORIGINS) {
      const o = G.ORIGINS[k], ok = UI.originOk(k) || UI.newMode === 'story';
      const u = G.UNLOCKS.find((x) => x.key === k && x.kind === 'origins');
      h += `<div class="card ${ok ? '' : 'locked'}" ${ok ? `data-s="origin" data-o="${k}"` : ''}>
        <div class="reward">${o.name}</div><div class="rdesc">${esc(o.desc)}</div>
        <div class="opass"><b>天賦・${esc(G.ASCEND[k].passive.name)}</b>：${esc(G.ASCEND[k].passive.desc)}</div>
        <div class="obr">昇華：${G.ASCEND[k].branches.map((b) => esc(b.name)).join('・')} <a data-s="tree" data-o="${k}">查看</a></div>
        <div class="ostats">生命 ${o.hp}・${G.WEAPONS[o.weapon].name}<br>${o.skills.map(([c, s]) => G.CORES[c].name + (s.filter(Boolean).length ? '（' + s.filter(Boolean).map((x) => G.SUPPORTS[x].name).join('、') + '）' : '')).join('・')}</div>
        ${ok ? '' : `<div class="lock">在聖所以 ${u ? u.cost : '?'} 記憶碎片解鎖</div>`}</div>`;
    }
    h += '</div><div class="btns"><button data-s="title">返回</button></div></div>';
    UI.showScreen(h);
  };
  UI.startRun = function (origin, seed, daily) {
    const story = !daily && UI.newMode === 'story';
    const pool = daily || story ? { cores: Object.keys(G.CORES), supports: Object.keys(G.SUPPORTS), legends: Object.keys(G.LEGENDS) } : UI.pool();
    UI.st = G.newRun(origin, seed >>> 0, { pool, perks: daily ? {} : UI.perks(), daily: daily || null, tier: daily ? 1 : story ? 0 : Math.min(UI.meta.tier || 0, UI.meta.tierMax || 0), mode: story ? 'story' : 'endless' });
    UI.undo = []; UI.aim = null; UI.preview = null;
    G.FX.length = 0;
    for (const t of UI.st.inv.skills) if (t) { UI.meta.codex.cores[t.core] = 1; for (const sp of t.sockets) if (sp) UI.meta.codex.supports[sp] = 1; }
    UI.saveMeta();
    UI.hideScreen();
    G.R.snap(UI.st);
    UI.saveRun(); UI.renderSide();
    UI.music();
    if (UI.st.story) UI.openPrologue();
    if (UI.mobile) UI.hint('start_m', '<b>歡迎來到深淵。</b>回合制：你行動一次，敵人才行動一次。<br><b>滑動</b>移動一步・<b>點相鄰格</b>移動或攻擊・<b>點遠處</b>自動前往・<b>長按</b>查看任何東西。<br>點技能 → 點目標看<b>預覽</b> → 再點一次施放。');
    else UI.hint('start', '<b>歡迎來到深淵。</b>這是一個回合制遊戲：你行動一次，敵人才行動一次。<br>按 <b>1–4</b> 瞄準技能，滑鼠指向會<b>預覽結果</b>，點擊施放。按 <b>?</b> 查看完整說明。');
  };
  UI.continueRun = function () {
    try { UI.st = JSON.parse(localStorage.getItem(RUN_KEY)); } catch (e) { UI.st = null; }
    if (!UI.st) { UI.showTitle(); return; }
    UI.undo = []; UI.aim = null; UI.preview = null;
    G.FX.length = 0;
    G.updateAwake(UI.st);
    UI.hideScreen();
    G.R.snap(UI.st);
    UI.renderSide();
    UI.music();
  };
  UI.showSanctum = function () {
    const m = UI.meta;
    let h = `<div class="panel-screen"><h2>聖所</h2><p class="sub">記憶碎片：<b class="gold">${m.shards}</b>　——　解鎖的是「更多選擇」，而不是更強的數值。新的符文與傳奇會加入掉落池。</p><div class="unlocks">`;
    for (const u of G.UNLOCKS) {
      const have = unlocked(u.id);
      let desc = '';
      if (u.kind === 'origins') desc = G.ORIGINS[u.key].desc;
      else if (u.kind === 'cores') desc = UI.coreDesc(u.key);
      else if (u.kind === 'supports') desc = G.SUPPORTS[u.key].desc;
      else if (u.kind === 'legends') desc = G.LEGENDS[u.key].desc;
      h += `<div class="unl ${have ? 'have' : ''}"><div><b>${esc(u.name)}</b><div class="dim">${esc(desc)}</div></div>${have ? '<span class="ok">已解鎖</span>' : `<button data-s="buy" data-u="${u.id}" ${m.shards < u.cost ? 'disabled' : ''}>${u.cost} 碎片</button>`}</div>`;
    }
    h += '</div><div class="btns"><button data-s="title">返回</button></div></div>';
    UI.showScreen(h);
  };
  UI.showCodex = function (tab) {
    tab = tab || 'combos';
    const cx = UI.meta.codex;
    let h = '<div class="panel-screen"><h2>圖鑑</h2><div class="tabs">';
    for (const k in KIND_NAMES) {
      const src = codexSrc(k), n = Object.keys(src).filter((id) => cx[k][id]).length;
      h += `<button data-s="ctab" data-t="${k}" class="${k === tab ? 'on' : ''}">${KIND_NAMES[k]} <small>${n}/${Object.keys(src).length}</small></button>`;
    }
    h += '</div><div class="codex">';
    const src = codexSrc(tab);
    for (const id in src) {
      const e = src[id], got = cx[tab][id];
      let desc = e.desc;
      if (typeof desc === 'function') desc = UI.coreDesc(id);
      h += `<div class="centry ${got ? '' : 'unk'}"><b>${got ? esc(e.name) : '？？？'}</b><div>${got ? esc(desc || '') : '尚未發現'}</div></div>`;
    }
    h += '</div><div class="btns"><button data-s="title">返回</button></div></div>';
    UI.showScreen(h);
  };
  UI.helpHTML = function () {
    return `<h2>遊戲說明</h2><div class="help">
      <h3>成長：深淵沒有盡頭，你也沒有</h3>
      <p>・<b>物品等級與詞綴階級</b>：每件裝備都有物品等級（掉落的深度）。物品等級決定底材屬性、固有詞綴，以及能擲出的詞綴階級（I、II、III……）。越深的裝備階級越高。</p>
      <p>・<b>通貨與工坊</b>：分解任何物品都會得到通貨。<b>淬鍊</b>（灰燼）提高物品等級；<b>磨石</b>提升一條詞綴一階；<b>增幅、剝離、混沌、崇高</b>控制詞綴；<b>升階石</b>一次 +5 物品等級並全詞綴升階——你最愛的舊裝備，可以一路帶到更深的地方。</p>
      <p>・<b>銘刻</b>：用萃取針把一條詞綴從裝備上「拔」下來封存成銘文，再用銘刻墨刻到任何裝備的銘刻欄位——無視部位限制。</p>
      <p>・<b>熔合</b>：兩件同部位的裝備融合成一件，自選保留的詞綴；同名傳奇融合會升星。<b>腐化</b>是最後的賭注。</p>
      <p>・<b>符文等級</b>：裝備中的核心與支援符文隨擊殺成長（最高 20，腐化可突破）。支援符文每 5 級提升一階強度；重複的符文可以吞噬。<b>異化稜鏡</b>把核心符文變成它的變體形態。</p>
      <p>・<b>起源與昇華</b>：每個起源都能使用所有技能，但各有一個常駐的<b>天賦</b>，以及一棵三分支的<b>昇華</b>樹（開局 1 點，每擊敗一名首領 +2，按 <b>P</b> 或點「昇華」）。一般節點有 3 階，第 r 階花費 r 點，越往上越貴；每條分支最後的 ◆ 終極節點會改變玩法，但整局只能選一個——那就是你的道路。取消一階需要手上有同樣多的未用點數，投入的點數會作廢。整棵樹約需 39 點，要走到很深的地方才點得滿。</p>
      <p>・<b>深淵階級</b>：擊敗第 10 層首領解鎖下一個階級——更強的敵人、更少的回溯、更好的戰利品，沒有上限。</p>
      <h3>核心規則</h3>
      <p>這是<b>回合制</b>遊戲：你行動一次，所有敵人才行動一次。不需要任何反應速度。</p>
      <p>敵人會<b>提前一回合宣告攻擊</b>：紅色格子就是它下回合要打的地方。攻擊會跟著敵人移動——把它推開，攻擊方向也跟著改變，甚至可以讓它打到自己的同伴。</p>
      <p>你的技能結果是<b>完全確定</b>的。瞄準時會預覽每一個傷害、擊退和擊殺。</p>
      <h3>戰鬥的思路</h3>
      <p>・<b>推擊</b>：把敵人推向牆壁或其他單位造成撞擊傷害；推進深淵直接秒殺。</p>
      <p>・<b>元素與地形</b>：火會點燃枯草與油漬；寒霜讓水結冰、讓敵人跳過回合；雷霆在水中傳導；冰面讓被推的單位滑行。</p>
      <p>・<b>碎冰</b>：冰凍的敵人受到非冰霜攻擊時額外 +2 傷害。</p>
      <p>・<b>格擋</b>：只在敵人的回合有效，你的回合開始時歸零。</p>
      <p>・<b>七種元素</b>：烈焰、寒霜、雷霆、劇毒、撕裂（流血）、岩脈（大地）、虛空。它們彼此反應：點燃中毒的敵人會「毒爆」；火遇水化為遮蔽視線的蒸汽；點燃毒氣會整片爆燃；流血的敵人被推動時每格受傷；岩脈在目標身後立起石牆讓推擊變成撞牆；寒霜或大地能冷卻熔岩、大地能填平深淵。</p>
      <p>・<b>地形與物件</b>：水晶會反彈投射物、傳送門會讓被推的單位從另一端飛出、風口每回合吹動單位、泥沼讓擊退停下、巨石一推到底、雷霆塔一碰就放電、裂牆後藏著密室。把滑鼠移到任何東西上都能看到說明。</p>
      <p>・<b>敵人</b>也各有規則：騎士的盾牌擋正面、鏡魔反向模仿你的移動、石像鬼只在攻擊時脆弱、迫擊炮與落雷會提前兩回合標記。</p>
      <h3>成長</h3>
      <p>・<b>技能石板</b>決定核心效果，<b>支援符文</b>鑲嵌在石板插槽中改變它的行為。同一顆符文在不同石板上效果完全不同——試試看。</p>
      <p>・裝備詞綴大多是<b>規則</b>而不是數值。數值很小、上限很低：深處的敵人不會被數值碾壓，只會被聰明的組合擊敗。</p>
      <p>・階梯處可以選擇下一層的道路：<b>變異</b>越多，戰利品越好。第 10 層之後是沒有盡頭的<b>無盡深淵</b>。</p>
      <p>・死亡後獲得<b>記憶碎片</b>，在聖所解鎖新的起源、符文與傳奇（更多選擇，而非更強）。發現新的連鎖反應也會獲得碎片。</p>
      <h3>手機操作</h3>
      <p>在畫面上<b>滑動</b>：朝該方向走一步（8 方向）。<b>點相鄰格</b>：移動或攻擊。<b>點遠處</b>：自動前往。<b>長按</b>任何格子、技能、物品：查看說明。</p>
      <p>技能：點下方技能鍵 → 點目標（或往目標方向滑動）會顯示預覽 → <b>再點一次同一目標</b>或按「施放」。底部還有等待、血瓶、回溯、自動探索與背包。可以「加入主畫面」以全螢幕直式遊玩，並支援離線。</p>
      <h3>鍵盤操作</h3>
      <p>移動：WASD / 方向鍵 / 數字鍵盤，斜向 Q E Z C。撞向敵人＝近戰攻擊。滑鼠點擊相鄰格移動，點擊遠處自動前往。</p>
      <p>1–4 瞄準技能（再按一次或點擊施放）・空白鍵 等待・F 血瓶・R 回溯一回合・X 自動探索・M 地圖・Esc 取消</p>
      <p>戰鬥中更換裝備或符文會花費一回合。</p>
    </div><div class="btns"><button data-act="close" data-s="title">關閉</button></div>`;
  };

  // ================================================================ input
  const KEYDIR = { arrowup: 0, arrowright: 2, arrowdown: 4, arrowleft: 6, w: 0, d: 2, s: 4, a: 6, k: 0, l: 2, j: 4, h: 6, q: 7, e: 1, z: 5, c: 3, y: 7, u: 1, b: 5, n: 3 };
  const CODEDIR = { Numpad8: 0, Numpad9: 1, Numpad6: 2, Numpad3: 3, Numpad2: 4, Numpad1: 5, Numpad4: 6, Numpad7: 7 };
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    $('#menu').style.display = 'none';
    if (UI.modal) {
      if (key === 'escape' && UI.modal.closable) UI.closeModal();
      return;
    }
    if (!UI.st || !$('#screen').classList.contains('hidden')) return;
    const st = UI.st;
    if (st.over) return;
    if (UI.auto) { UI.stopAuto(); e.preventDefault(); return; }
    let dir = CODEDIR[e.code];
    if (dir == null) dir = KEYDIR[key];
    if (UI.aim) {
      const A = UI.aim, P = G.P(st);
      if (key === 'escape') { UI.cancelAim(); e.preventDefault(); return; }
      if (key === 'enter' || key === ' ' || e.code === 'Numpad5') { UI.confirmAim(); e.preventDefault(); return; }
      if (/^[1-4]$/.test(key)) { const sl = +key - 1; if (sl === A.slot) UI.confirmAim(); else { UI.aim = null; UI.startAim(sl); } e.preventDefault(); return; }
      if (dir != null) {
        if (A.dirMode) { if (A.dir === dir) { UI.confirmAim(); } else { A.dir = dir; UI.updateAimPreview(); } }
        else if (!A.self) {
          const nx = (A.tx != null ? A.tx : P.x) + D[dir][0], ny = (A.ty != null ? A.ty : P.y) + D[dir][1];
          if (G.cheb(nx, ny, P.x, P.y) <= A.s.range) { A.tx = nx; A.ty = ny; UI.updateAimPreview(); }
        }
        e.preventDefault();
      }
      return;
    }
    if (UI.showMap && (key === 'm' || key === 'escape')) { UI.showMap = false; return; }
    if (dir != null) { UI.doAct({ t: 'move', dir }); e.preventDefault(); return; }
    if (/^[1-4]$/.test(key)) { UI.startAim(+key - 1); e.preventDefault(); return; }
    switch (key) {
      case ' ': case '.': UI.doAct({ t: 'wait' }); e.preventDefault(); break;
      case 'f': UI.doAct({ t: 'flask' }); break;
      case 'r': case 'backspace': UI.doUndo(); e.preventDefault(); break;
      case 'x': UI.startExplore(); break;
      case 'i': UI.openCraft(null); break;
      case 'p': UI.openAscend(); break;
      case 'o': UI.openJournal(); break;
      case 'm': UI.showMap = !UI.showMap; break;
      case '>': case 'g': UI.goStairs(); break;
      case '?': case '/': UI.openModal(UI.helpHTML(), () => {}, { wide: true }); break;
      case 'escape': UI.openPause(); break;
    }
    if (e.code === 'Numpad5') UI.doAct({ t: 'wait' });
  }

  function onMouseMove(e) {
    if (Date.now() - (UI.lastTouch || 0) < 900) return;
    UI.mouse.x = e.clientX; UI.mouse.y = e.clientY;
    const st = UI.st;
    if (!st || UI.modal) return;
    const rect = $('#cv').getBoundingClientRect();
    const t = G.R.toTile(e.clientX - rect.left, e.clientY - rect.top);
    const changed = !UI.hover || UI.hover.x !== t.x || UI.hover.y !== t.y;
    UI.hover = t;
    const vis = G.lastVis, m = st.map;
    const inb = t.x >= 0 && t.y >= 0 && t.x < m.w && t.y < m.h;
    const ent = inb && vis && vis[t.y * m.w + t.x] ? G.entAt(st, t.x, t.y) : null;
    UI.hoverEnt = ent && ent.kind === 'enemy' ? ent.id : null;
    if (changed) {
      const P = G.P(st);
      if (UI.aim) {
        const A = UI.aim;
        if (A.dirMode) { if (t.x !== P.x || t.y !== P.y) A.dir = G.snapDir(t.x - P.x, t.y - P.y); }
        else if (!A.self && A.targets.some(([x, y]) => x === t.x && y === t.y)) { A.tx = t.x; A.ty = t.y; }
        UI.updateAimPreview();
      } else if (ent && ent.kind === 'enemy' && G.cheb(t.x, t.y, P.x, P.y) === 1) {
        const key = 'melee' + t.x + ',' + t.y + st.turn;
        if (UI.pvKey !== key) { UI.pvKey = key; UI.preview = UI.computePreview({ t: 'melee', dir: G.dirOf(t.x - P.x, t.y - P.y) }); }
      } else if (UI.preview) { UI.preview = null; UI.pvKey = ''; }
    }
    if (!inb || !m.seen[t.y * m.w + t.x]) { showTip(null); return; }
    if (ent && (ent.kind !== 'enemy' || vis[t.y * m.w + t.x])) showTip(UI.entHTML(ent) + (G.tile(st, t.x, t.y) !== T.FLOOR ? `<div class="tt-cmp">${UI.tileHTML(t.x, t.y)}</div>` : ''), e.clientX, e.clientY);
    else {
      const tt = G.tile(st, t.x, t.y);
      if (tt !== T.FLOOR || G.cloudAt(st, t.x, t.y) || st.traps.some((r) => r.x === t.x && r.y === t.y) || st.ground.some((g) => g.x === t.x && g.y === t.y)) showTip(UI.tileHTML(t.x, t.y), e.clientX, e.clientY);
      else showTip(null);
    }
  }
  function onCanvasClick(e) {
    if (Date.now() - (UI.lastTouch || 0) < 900) return;
    const st = UI.st;
    if (!st || UI.modal || st.over) return;
    $('#menu').style.display = 'none';
    if (UI.auto) { UI.stopAuto(); return; }
    const rect = $('#cv').getBoundingClientRect();
    const t = G.R.toTile(e.clientX - rect.left, e.clientY - rect.top);
    if (UI.showMap) { UI.showMap = false; return; }
    if (UI.aim) {
      const A = UI.aim, P = G.P(st);
      if (A.dirMode) { if (t.x !== P.x || t.y !== P.y) A.dir = G.snapDir(t.x - P.x, t.y - P.y); UI.confirmAim(); }
      else if (A.self) UI.confirmAim();
      else if (A.targets.some(([x, y]) => x === t.x && y === t.y)) { A.tx = t.x; A.ty = t.y; UI.confirmAim(); }
      return;
    }
    const P = G.P(st);
    const d = G.cheb(t.x, t.y, P.x, P.y);
    if (d === 0) { if (G.tile(st, P.x, P.y) === T.STAIRS) UI.openDescent(); return; }
    if (d === 1) { UI.doAct({ t: 'move', dir: G.dirOf(t.x - P.x, t.y - P.y) }); return; }
    if (t.x >= 0 && t.y >= 0 && t.x < st.map.w && t.y < st.map.h && st.map.seen[t.y * st.map.w + t.x]) UI.startTravel(t.x, t.y);
  }

  // Diablo-style health orb
  let orbT = 0;
  UI.drawOrb = function () {
    if (!UI.st) return;
    orbT += 0.03;
    for (const cvs of document.querySelectorAll('canvas.orbcv')) { if (cvs.offsetParent) drawOrbOn(cvs); }
  };
  function drawOrbOn(cvs) {
    const c = cvs.getContext('2d'), P = G.P(UI.st), n = cvs.width, r = n / 2 - 4;
    c.clearRect(0, 0, n, n);
    c.save(); c.beginPath(); c.arc(n / 2, n / 2, r, 0, 7); c.clip();
    c.fillStyle = '#1a0608'; c.fillRect(0, 0, n, n);
    const lvl = n / 2 + r - (2 * r) * Math.max(0, P.hp / P.mhp);
    const g = c.createLinearGradient(0, lvl, 0, n);
    const poison = P.poison > 0;
    g.addColorStop(0, poison ? '#7ac030' : '#e03030'); g.addColorStop(1, poison ? '#2a5010' : '#600808');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, n);
    for (let x = 0; x <= n; x += 2) c.lineTo(x, lvl + Math.sin(x * 0.12 + orbT * 3) * 2.2 + Math.sin(x * 0.05 - orbT * 2) * 1.5);
    c.lineTo(n, n); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,200,200,0.12)'; for (let i = 0; i < 4; i++) { const bx = (i * 23 + orbT * 20) % n, by = n - ((orbT * 30 + i * 37) % (n - lvl + 1)); c.beginPath(); c.arc(bx, by, 2, 0, 7); c.fill(); }
    c.restore();
    const hl = c.createRadialGradient(n * 0.36, n * 0.3, 2, n * 0.4, n * 0.38, r);
    hl.addColorStop(0, 'rgba(255,255,255,0.35)'); hl.addColorStop(0.35, 'rgba(255,255,255,0.05)'); hl.addColorStop(1, 'rgba(0,0,0,0.35)');
    c.fillStyle = hl; c.beginPath(); c.arc(n / 2, n / 2, r, 0, 7); c.fill();
    c.strokeStyle = '#8a6a30'; c.lineWidth = 4; c.beginPath(); c.arc(n / 2, n / 2, r + 1, 0, 7); c.stroke();
    c.strokeStyle = '#2a1a08'; c.lineWidth = 1.5; c.beginPath(); c.arc(n / 2, n / 2, r + 3, 0, 7); c.stroke();
    if (P.block > 0) { c.strokeStyle = 'rgba(122,184,255,0.9)'; c.lineWidth = 3; c.beginPath(); c.arc(n / 2, n / 2, r - 2, -Math.PI / 2, -Math.PI / 2 + Math.min(1, P.block / 8) * Math.PI * 2); c.stroke(); }
  }
  // animated title backdrop
  const tparts = [];
  let tT = 0;
  UI.drawTitle = function () {
    const cvs = document.getElementById('titlecv');
    if (!cvs) return;
    const W = window.innerWidth, H = window.innerHeight;
    if (cvs.width !== W || cvs.height !== H) { cvs.width = W; cvs.height = H; }
    const c = cvs.getContext('2d');
    tT += 0.016;
    const g = c.createRadialGradient(W / 2, H * 0.36, 10, W / 2, H * 0.4, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#2a1624'); g.addColorStop(0.5, '#100a14'); g.addColorStop(1, '#050307');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // rotating sigil
    c.save(); c.translate(W / 2, H * 0.36); c.globalAlpha = 0.18 + 0.05 * Math.sin(tT);
    for (let ring = 0; ring < 3; ring++) {
      c.rotate(tT * (ring % 2 ? -0.05 : 0.07));
      c.strokeStyle = ring === 1 ? '#ff9a40' : '#c08a50'; c.lineWidth = 1.5;
      const R0 = 150 + ring * 70;
      c.beginPath(); c.arc(0, 0, R0, 0, 7); c.stroke();
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(Math.cos(a) * R0, Math.sin(a) * R0); c.lineTo(Math.cos(a + 0.6) * (R0 - 30), Math.sin(a + 0.6) * (R0 - 30)); c.stroke(); }
    }
    c.restore();
    // embers and fog
    if (tparts.length < 120) tparts.push({ x: Math.random() * W, y: H + 10, vx: (Math.random() - 0.5) * 0.4, vy: -0.4 - Math.random() * 1.2, s: 1 + Math.random() * 2.5, l: 1 });
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = tparts.length - 1; i >= 0; i--) {
      const p = tparts[i]; p.x += p.vx + Math.sin(tT * 2 + i) * 0.3; p.y += p.vy; p.l -= 0.002;
      if (p.y < -10 || p.l <= 0) { tparts.splice(i, 1); continue; }
      c.fillStyle = `rgba(255,${120 + (i % 5) * 20},40,${0.5 * p.l})`; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill();
    }
    c.restore();
    for (let i = 0; i < 4; i++) {
      const fx = ((tT * 20 * (i + 1)) % (W + 600)) - 300, fy = H * (0.6 + i * 0.1);
      const fg = c.createRadialGradient(fx, fy, 10, fx, fy, 300);
      fg.addColorStop(0, 'rgba(60,40,70,0.18)'); fg.addColorStop(1, 'rgba(60,40,70,0)');
      c.fillStyle = fg; c.fillRect(fx - 300, fy - 300, 600, 600);
    }
  };

  UI.init = function () {
    UI.loadMeta();
    G.A.load(UI.meta.settings);
    const unlock = () => { G.A.unlock(); UI.music(); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener('click', (e) => { if (e.target.closest('button') || e.target.closest('.card') || e.target.closest('.mi')) G.A.play('ui'); }, true);
    G.R.init($('#cv'));
    window.addEventListener('keydown', onKey);
    const cv = $('#cv');
    cv.addEventListener('mousemove', onMouseMove);
    cv.addEventListener('mouseleave', () => { UI.hover = null; UI.hoverEnt = null; showTip(null); });
    cv.addEventListener('click', onCanvasClick);
    cv.addEventListener('contextmenu', (e) => { e.preventDefault(); if (UI.aim) UI.cancelAim(); });
    document.addEventListener('mouseover', (e) => {
      if (UI.mobile) { showTip(null); return; }
      const el = e.target.closest && e.target.closest('[data-tip]');
      if (!el || !UI.st) { if (!e.target.closest || !e.target.closest('#cv')) showTip(null); return; }
      const h = UI.tipFor(el.dataset.tip);
      showTip(h, e.clientX, e.clientY);
    });
    document.addEventListener('mousemove', (e) => {
      if (e.target.closest && e.target.closest('[data-tip]')) {
        const tip = $('#tip');
        if (tip.style.display === 'block') showTip(tip.innerHTML, e.clientX, e.clientY);
      }
    });
    $('#side').addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]'); if (!el || !UI.st || UI.modal) return;
      const act = el.dataset.act;
      if (act === 'settings') { UI.openSettings(); return; }
      if (act === 'craft') { UI.openCraft(null); return; }
      if (act === 'ascend') { UI.openAscend(); return; }
      if (act === 'journal') { UI.openJournal(); return; }
      if (act === 'closesheet') { UI.closeSheet(); return; }
      if (UI.mobile && (act === 'skill' || act === 'sock')) {
        e.stopPropagation();
        if (act === 'skill') UI.itemMenu('skill', +el.dataset.i, e);
        else UI.itemMenu('sock', el.dataset.i + ':' + el.dataset.j, e);
        return;
      }
      if (act === 'sock') { e.stopPropagation(); const i = +el.dataset.i, j = +el.dataset.j; if (UI.st.inv.skills[i].sockets[j]) UI.invOp(() => G.unsocket(UI.st, i, j)); return; }
      if (act === 'skill') UI.startAim(+el.dataset.i);
      if (act === 'bag') UI.itemMenu('bag', +el.dataset.i, e);
      if (act === 'gear') UI.itemMenu('gear', el.dataset.s, e);
    });
    $('#hud').addEventListener('click', (e) => { if (e.target.closest('[data-act-hud="journal"]')) UI.openJournal(); });
    $('#side').addEventListener('contextmenu', (e) => {
      const el = e.target.closest('[data-act="skill"]'); if (!el || !UI.st) return;
      e.preventDefault(); UI.itemMenu('skill', +el.dataset.i, e);
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('#menu') && !e.target.closest('#side')) $('#menu').style.display = 'none'; });
    $('#modal').addEventListener('click', (e) => {
      if (!UI.modal) return;
      const el = e.target.closest('[data-act]');
      if (!el) { if (e.target.id === 'modal' && UI.modal.closable) UI.closeModal(); return; }
      if (el.disabled) return;
      const act = el.dataset.act;
      if (act === 'close') { UI.closeModal(); return; }
      UI.modal.handler(act, el);
    });
    $('#screen').addEventListener('click', (e) => {
      const el = e.target.closest('[data-s]'); if (!el || el.disabled) return;
      const s = el.dataset.s;
      if (s === 'continue') UI.continueRun();
      else if (s === 'new') UI.showOrigins(false, 'endless');
      else if (s === 'story') UI.showOrigins(false, 'story');
      else if (s === 'daily') UI.showOrigins(true);
      else if (s === 'origin') UI.startRun(el.dataset.o, (Date.now() ^ (Math.random() * 1e9)) >>> 0);
      else if (s === 'tree') { e.stopPropagation(); UI.openModal(`<h2>昇華・${esc(G.ORIGINS[el.dataset.o].name)}</h2><p class="sub">冒險開始時有 1 點，之後每擊敗一名首領獲得 2 點。第 r 階花費 r 點，◆ 終極節點整局只能選一個。</p>${UI.ascTreeHTML(el.dataset.o, null)}<div class="btns"><button data-act="close" class="primary">關閉</button></div>`, () => {}, { wide: true }); return; }
      else if (s === 'tier') { UI.meta.tier = +el.dataset.t; UI.saveMeta(); UI.showOrigins(false, UI.newMode); }
      else if (s === 'reset') UI.openReset();
      else if (s === 'sanctum') UI.showSanctum();
      else if (s === 'codex') UI.showCodex();
      else if (s === 'ctab') UI.showCodex(el.dataset.t);
      else if (s === 'help') UI.showScreen(`<div class="panel-screen">${UI.helpHTML()}</div>`);
      else if (s === 'title') UI.showTitle();
      else if (s === 'settings') UI.openSettings();
      else if (s === 'buy') {
        const u = G.UNLOCKS.find((x) => x.id === el.dataset.u);
        if (u && UI.meta.shards >= u.cost && !unlocked(u.id)) { UI.meta.shards -= u.cost; UI.meta.unlocked.push(u.id); UI.saveMeta(); }
        UI.showSanctum();
      }
    });
    UI.showTitle();
    if (UI.initMobile) UI.initMobile();
    const frame = () => {
      if (G.FX.length) {
        const evs = G.FX.splice(0, G.FX.length);
        const rest = [];
        for (const ev of evs) {
          if (ev.type === 'discover') UI.onDiscover(ev.kind, ev.id);
          else if (ev.type === 'questitem') setTimeout(() => UI.openQuestItem(ev.name, ev.text), 250);
          else if (ev.type === 'unlockfeat') UI.toast(`<b class="gold">解鎖：${esc(G.FEATURES[ev.k].name)}</b><div class="sub">${esc(G.FEATURES[ev.k].desc)}</div>`, 'combo', 5000);
          else if (ev.type === 'ascpt') { if (G.featureOn(UI.st, 'ascend')) UI.toast('<b class="gold">獲得昇華點數</b>　點擊「昇華」或按 <b>P</b> 分配。', 'combo', 4500); G.A.play('levelup'); }
          else if (UI.onFx && UI.onFx(ev)) { /* handled */ }
          else rest.push(ev);
        }
        G.R.consume(rest, UI.st);
      }
      G.R.draw(UI.st, UI);
      UI.drawOrb();
      if (!$('#screen').classList.contains('hidden')) UI.drawTitle();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
})();
