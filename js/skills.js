'use strict';
(function () {
  const T = G.T, D = G.DIRS8;

  // ================================================================ core runes
  // tags: hit dmg push pierce fork range end dir move
  G.CORES = {
    bolt: { name: '射擊', cd: 2, dmg: 2, range: 6, target: 'dir', tags: ['hit', 'dmg', 'push', 'pierce', 'fork', 'range', 'end', 'dir'],
      desc: (s) => `朝一個方向射出飛彈，命中直線上第一個單位，造成 ${s.dmg} 傷害${s.push ? `並擊退 ${s.push} 格` : ''}。撞到水晶會反彈。沒有命中時，元素效果作用於落點地形。` },
    shove: { name: '衝擊掌', cd: 2, dmg: 1, push: 2, range: 0, target: 'dir', tags: ['hit', 'dmg', 'push', 'fork', 'dir'],
      desc: (s) => `對相鄰一格造成 ${s.dmg} 傷害並推開 ${s.push} 格。` },
    dash: { name: '疾走', cd: 3, dmg: 1, push: 1, range: 4, target: 'dir', tags: ['hit', 'dmg', 'push', 'move', 'pierce', 'range', 'end', 'dir'],
      desc: (s) => `直線移動最多 ${s.range} 格。若撞上單位，對其造成 ${s.dmg} 傷害並推開 ${s.push} 格。被定身時無法使用。` },
    nova: { name: '震波', cd: 4, dmg: 1, push: 1, target: 'self', tags: ['hit', 'dmg', 'push', 'fork'],
      desc: (s) => `對周圍 ${s.fork ? 2 : 1} 格內所有單位造成 ${s.dmg} 傷害，並向外推開 ${s.push} 格。` },
    blink: { name: '閃現', cd: 4, range: 4, target: 'tile', tags: ['move', 'range', 'end'],
      desc: (s) => `瞬移到 ${s.range} 格內視線可及的空位。` },
    hook: { name: '鎖鉤', cd: 3, dmg: 1, range: 5, target: 'dir', tags: ['hit', 'dmg', 'fork', 'range', 'end', 'dir'],
      desc: (s) => `擲出鎖鉤（射程 ${s.range}），把直線上第一個單位拉到你身邊並造成 ${s.dmg} 傷害。若目標無法移動，改為把你拉過去。拉過深淵或熔岩的敵人會掉下去。` },
    swap: { name: '換位', cd: 3, range: 5, target: 'tile', tags: ['hit', 'range', 'end'],
      desc: (s) => `與 ${s.range} 格內視線可及的一個單位交換位置（首領與無法移動者除外）。` },
    quake: { name: '裂地', cd: 3, dmg: 2, range: 3, target: 'dir', tags: ['hit', 'dmg', 'push', 'fork', 'range', 'dir'],
      desc: (s) => `對前方直線 ${s.range} 格內的所有單位造成 ${s.dmg} 傷害${s.push ? `並推開 ${s.push} 格` : ''}。可以打破裂牆。` },
    barrier: { name: '石牆', cd: 4, range: 3, dur: 4, target: 'tile', tags: ['fork', 'range', 'end'],
      desc: (s) => `在 ${s.range} 格內的空地升起石牆${s.fork ? '（3 格寬）' : ''}，持續 ${s.dur} 回合。石牆會擋下攻擊，也是撞擊的好牆面。` },
    beam: { name: '光束', cd: 4, dmg: 1, range: 8, target: 'dir', tags: ['hit', 'dmg', 'push', 'fork', 'range', 'dir'],
      desc: (s) => `放出貫穿的光束（射程 ${s.range}），對直線上所有單位造成 ${s.dmg} 傷害${s.push ? `並推開 ${s.push} 格` : ''}。` },
    meteor: { name: '隕石', cd: 5, dmg: 3, range: 5, target: 'tile', tags: ['hit', 'dmg', 'push', 'fork', 'range'],
      desc: (s) => `標記 ${s.range} 格內的區域，於你下回合開始時落下，對 ${s.fork ? '5x5' : '3x3'} 範圍內所有單位造成 ${s.dmg} 傷害——包括你自己。` },
    vortex: { name: '漩渦', cd: 4, range: 4, target: 'tile', tags: ['hit', 'fork', 'range', 'end'],
      desc: (s) => `把目標點周圍 ${s.fork ? 3 : 2} 格內的所有單位往中心拉近 1 格（由近到遠）。撞在一起的單位會受到撞擊傷害。` },
    whirl: { name: '迴旋斬', cd: 3, dmg: 2, target: 'self', tags: ['hit', 'dmg', 'push', 'fork'],
      desc: (s) => `旋身斬擊周圍 ${s.fork ? 2 : 1} 格內所有單位，造成 ${s.dmg} 傷害${s.push ? `並向外推開 ${s.push} 格` : ''}。` },
    leap: { name: '躍擊', cd: 4, dmg: 1, push: 1, range: 3, target: 'tile', tags: ['hit', 'dmg', 'push', 'fork', 'range', 'move'],
      desc: (s) => `躍向 ${s.range} 格內的空位（可越過單位與深淵），落地時對周圍 ${s.fork ? 2 : 1} 格造成 ${s.dmg} 傷害並推開 ${s.push} 格。` },
    throw: { name: '投擲', cd: 3, dmg: 2, range: 3, target: 'dir', tags: ['hit', 'dmg', 'push', 'fork', 'range', 'dir'],
      desc: (s) => `抓起該方向相鄰的單位，越過你的頭頂往反方向丟出最多 ${s.range} 格，落地造成 ${s.dmg} 傷害。撞上東西會造成撞擊；丟進深淵或熔岩……你懂的。` },
    ricochet: { name: '彈射', cd: 2, dmg: 1, range: 6, target: 'dir', tags: ['hit', 'dmg', 'fork', 'range', 'end', 'dir'],
      desc: (s) => `射出彈射飛刃，命中第一個單位後在 3 格內的敵人之間彈跳 ${s.fork ? 4 : 2} 次，每次造成 ${s.dmg} 傷害。` },
    breath: { name: '吐息', cd: 3, dmg: 1, push: 1, range: 3, target: 'dir', tags: ['hit', 'dmg', 'push', 'fork', 'range', 'dir'],
      desc: (s) => `朝一個方向噴出 ${s.fork ? 90 : 60}° 扇形吐息（射程 ${s.range}），對範圍內所有單位造成 ${s.dmg} 傷害並推開 ${s.push} 格。最適合搭配元素。` },
    grenade: { name: '擲彈', cd: 3, dmg: 1, push: 1, range: 4, target: 'tile', tags: ['hit', 'dmg', 'push', 'fork', 'range'],
      desc: (s) => `投擲到 ${s.range} 格內的位置，立即對 ${s.fork ? '5x5' : '3x3'} 範圍造成 ${s.dmg} 傷害並向外推開 ${s.push} 格（包括你）。` },
    rune: { name: '符文陷阱', cd: 2, dmg: 2, push: 1, range: 4, target: 'tile', tags: ['hit', 'dmg', 'push', 'range'],
      desc: (s) => `在 ${s.range} 格內的空地刻下隱形符文（最多 ${3} 個，可提升）。敵人踏上或被推上時觸發：${s.dmg} 傷害並沿移動方向推開 ${s.push} 格，附帶所有支援效果。` },
    decoy: { name: '誘餌', cd: 5, dmg: 1, range: 4, target: 'tile', tags: ['hit', 'dmg', 'range'],
      desc: (s) => `在 ${s.range} 格內召喚符文誘餌（3 生命，持續 4 回合）。敵人會優先攻擊它。誘餌消散或被擊破時，對周圍造成 ${Math.max(1, s.dmg)} 傷害並附帶支援效果。` },
    twist: { name: '扭轉', cd: 3, range: 5, target: 'tile', tags: ['hit', 'fork', 'range'],
      desc: (s) => `把 ${s.range} 格內一名敵人「已宣告的攻擊」順時針旋轉 ${s.fork ? 180 : 90}°。讓它打向別處——最好是它的同伴。` },
    charm: { name: '蠱惑', cd: 5, range: 4, target: 'tile', tags: ['hit', 'range'],
      desc: (s) => `蠱惑 ${s.range} 格內一名敵人 2 回合：它會攻擊最近的其他敵人，其他敵人也會攻擊它。首領與「不屈」免疫。` },
    detonate: { name: '引爆', cd: 3, dmg: 0, range: 5, target: 'tile', tags: ['hit', 'dmg', 'fork', 'range'],
      desc: (s) => `引爆 ${s.range} 格內一個單位身上的狀態：造成（燃燒回合 + 劇毒層數 + 流血回合 + 冰凍 3${s.dmg ? ` + ${s.dmg}` : ''}）傷害並清除它們。${s.fork ? '相鄰的單位也會被引爆。' : ''}` },
    rift: { name: '裂隙', cd: 5, range: 4, dur: 3, target: 'tile', tags: ['fork', 'range', 'end'],
      desc: (s) => `在 ${s.range} 格內的空地撕開虛空裂隙${s.fork ? '（3 格寬）' : ''}，成為深淵 ${s.dur} 回合。把敵人推進去吧。` },
    guard: { name: '守勢', cd: 3, target: 'self', tags: ['hit', 'fork'],
      desc: (s) => `立即獲得 4 格擋。支援的元素與狀態效果會作用於周圍 ${s.fork ? 2 : 1} 格的所有單位。` },
  };

  G.SUPPORTS = {
    fire: { name: '烈焰', color: '#ff7a2a', req: 'hit', desc: '命中時點燃目標（3 回合，每回合 1 傷害）。地形：枯草荊棘燃燒、油漬爆燃、毒氣爆燃、冰融化、水化為蒸汽。點燃中毒的目標會引發毒爆。', mod: (s) => { s.fire = 1; } },
    frost: { name: '寒霜', color: '#7ad8ff', req: 'hit', desc: '命中時冰凍目標：跳過它的下一次行動，並取消它已宣告的攻擊。地形：水結冰、火熄滅、熔岩冷卻、蒸汽消散。', mod: (s) => { s.frost = 1; } },
    storm: { name: '雷霆', color: '#f0e060', req: 'hit', desc: '命中時電流連鎖至 3 格內最近的 1 名敵人（1 傷害）。命中水中或金屬上的單位時，電流傳導整片區域。會觸發雷霆塔。', mod: (s) => { s.storm = 1; } },
    poison: { name: '劇毒', color: '#a0e040', req: 'hit', desc: '命中時施加 2 層劇毒（每回合 1 傷害並減少 1 層，可疊加）。點燃中毒的單位會毒爆。地形：水面冒出毒氣。', mod: (s) => { s.poison = 1; } },
    bleed: { name: '撕裂', color: '#ff4a5a', req: 'hit', desc: '命中時造成 3 回合流血：單位每移動一格（包括被推動）受到 1 傷害。與推擊、拉扯是絕配。', mod: (s) => { s.bleed = 1; } },
    earth: { name: '岩脈', color: '#c8a070', req: 'hit', desc: '命中時在目標「被推的方向」或身後升起石牆——推擊立刻變成撞牆。地形：填平深淵、冷卻熔岩。', mod: (s) => { s.earth = 1; } },
    void: { name: '虛空', color: '#b080ff', req: 'hit', desc: '命中單位後，把它周圍 2 格內的其他單位往它拉近 1 格（會撞在一起）。', mod: (s) => { s.void = 1; } },
    force: { name: '重擊', color: '#c8a880', req: 'push', desc: '推擊距離 +1。', mod: (s) => { s.push += 1; } },
    pull: { name: '牽引', color: '#d0b0ff', req: 'push', desc: '推擊改為「拉向你」。', mod: (s) => { s.pull = 1; } },
    power: { name: '增幅', color: '#ff5a5a', req: 'dmg', desc: '傷害 +1，冷卻 +1。', mod: (s) => { s.dmg += 1; s.cd += 1; } },
    execute: { name: '處決', color: '#ff8080', req: 'dmg', desc: '對生命值在一半以下的目標傷害 +2。', mod: (s) => { s.execute = 1; } },
    sacrifice: { name: '獻祭', color: '#e04060', desc: '施放時失去 2 生命。傷害 +2（若有傷害），冷卻 -1。', mod: (s) => { s.sacrifice = 1; if (s.dmg > 0 || G.CORES[s.core].tags.indexOf('dmg') >= 0) s.dmg += 2; s.cd -= 1; } },
    haste: { name: '迅捷', color: '#8cf0a0', desc: '冷卻 -1（最少 1）。', mod: (s) => { s.cd -= 1; } },
    pierce: { name: '穿透', color: '#e0e0ff', req: 'pierce', desc: '射擊：貫穿所有單位。疾走：穿過路上的敵人並對每一個造成傷害。', mod: (s) => { s.pierce = 1; } },
    fork: { name: '分岔', color: '#d0a0ff', req: 'fork', desc: '方向技能額外朝左右 45° 各施放一次；範圍技能的範圍擴大；扭轉改為 180°。', mod: (s) => { s.fork = 1; } },
    mirror: { name: '鏡射', color: '#c0e0ff', req: 'dir', desc: '方向技能同時朝正後方施放一次。', mod: (s) => { s.mirror = 1; } },
    echo: { name: '回響', color: '#a0c0ff', desc: '技能連續施放兩次。冷卻 +2。', mod: (s) => { s.echo = 1; s.cd += 2; } },
    leech: { name: '汲取', color: '#ff7090', req: 'hit', desc: '此技能每擊殺一名敵人，回復 2 生命。', mod: (s) => { s.leech = 1; } },
    siphon: { name: '汲能', color: '#80e0ff', req: 'hit', desc: '每命中一名敵人，你其他技能的冷卻 -1（每次施放最多 -2）。', mod: (s) => { s.siphon = 1; } },
    mark: { name: '獵印', color: '#ff9090', req: 'hit', desc: '命中時標記目標：它下一次受到的傷害加倍。', mod: (s) => { s.mark = 1; } },
    spread: { name: '擴散', color: '#b0f0a0', req: 'hit', desc: '施加的燃燒、冰凍、劇毒、流血與標記，也會擴散到目標相鄰的敵人。', mod: (s) => { s.spread = 1; } },
    sunder: { name: '破甲', color: '#e0c0a0', req: 'hit', desc: '命中前移除目標的護盾與格擋，並無視騎士的盾牌。', mod: (s) => { s.sunder = 1; } },
    slick: { name: '油膩', color: '#9a7ac0', desc: '在受影響的格子與你離開的格子留下油漬。', mod: (s) => { s.slick = 1; } },
    burst: { name: '爆裂', color: '#ffb060', req: 'end', desc: '在技能的終點周圍 1 格造成 1 傷害（套用元素效果）。', mod: (s) => { s.burst = 1; } },
    reach: { name: '延伸', color: '#90d0d0', req: 'range', desc: '射程 +2。', mod: (s) => { s.range += 2; } },
  };
  G.REQ_NAMES = { hit: '會影響單位的技能', dmg: '有傷害的技能', push: '有推擊的技能', pierce: '射擊、疾走', fork: '可分岔的技能', range: '有射程的技能', end: '有終點的技能', dir: '方向技能' };
  G.supValid = (sup, core) => { const r = G.SUPPORTS[sup].req; return !r || G.CORES[core].tags.indexOf(r) >= 0; };

  G.buildSkill = function (st, tab) {
    const c = G.CORES[tab.core];
    const s = { core: tab.core, dmg: c.dmg || 0, range: c.range || 0, push: c.push || 0, cd: c.cd, dur: c.dur || 0, by: 'player' };
    tab.sockets.forEach((sp, i) => {
      if (!sp || !G.supValid(sp, tab.core)) return;
      G.SUPPORTS[sp].mod(s);
      if (i === 0 && G.leg(st, 'twinRune')) G.SUPPORTS[sp].mod(s);
    });
    if (c.range) s.range += G.mod(st, 'range');
    if (s.push > 0 && c.tags.indexOf('push') >= 0) s.push += G.mod(st, 'push');
    if (s.dmg > 0) s.dmg += G.mod(st, 'skillDmg');
    if (s.dur) s.dur += G.mod(st, 'wallDur');
    const P = G.P(st);
    let cdr = G.mod(st, 'cdr');
    if (G.mod(st, 'lowHpCdr') && P.hp * 2 < P.mhp) cdr += G.mod(st, 'lowHpCdr');
    s.cd = Math.max(1, s.cd - cdr);
    return s;
  };
  G.skillColor = function (s) {
    if (s.fire) return '#ff8a3a';
    if (s.frost) return '#8ae0ff';
    if (s.storm) return '#f4e870';
    if (s.poison) return '#a8e848';
    if (s.bleed) return '#ff5060';
    if (s.void) return '#b888ff';
    if (s.earth) return '#d0a878';
    return '#e8e0ff';
  };

  // ================================================================ hit pipeline
  G.hitTile = function (st, s, x, y, o) {
    o = o || {};
    G.emit('hit', { x, y });
    G.emit('ehit', { x, y, c: G.skillColor(s), el: s.fire ? 'fire' : s.frost ? 'frost' : s.storm ? 'storm' : s.poison ? 'poison' : s.bleed ? 'bleed' : s.void ? 'void' : s.earth ? 'earth' : '' });
    if (s.slick) G.oilTile(st, x, y);
    if (s.fire) G.ignite(st, x, y, 'player');
    if (s.frost) G.freezeTile(st, x, y);
    if (s.earth) G.earthTile(st, x, y);
    if (s.poison) G.poisonTile(st, x, y);
    if (o.terrainOnly) return null;
    const e = G.entAt(st, x, y);
    if (!e) return null;
    if (e.kind === 'player' && !o.hitPlayer) return null;
    G.hitEntity(st, s, e, o);
    return e;
  };

  function applyStatuses(st, s, e) {
    if (e.dead || e.kind === 'obj') return;
    const isP = e.kind === 'player';
    if (s.fire) G.applyBurn(st, e, 'player');
    if (s.frost && !isP) G.applyFreeze(st, e);
    if (s.poison) G.applyPoison(st, e, 2, 'player');
    if (s.bleed) G.applyBleed(st, e, 3, 'player');
    if (s.mark && !isP) { e.mark = 1; G.emit('text', { x: e.x, y: e.y, t: '標記', c: '#ff9090' }); }
  }
  G.hitEntity = function (st, s, e, o) {
    o = o || {};
    if (e.dead) return;
    const P = G.P(st);
    const isP = e.kind === 'player';
    const ox = o.ox != null ? o.ox : P.x, oy = o.oy != null ? o.oy : P.y;
    let dmg = o.dmg != null ? o.dmg : s.dmg;
    if (s.sunder && e.block > 0) { e.block = 0; G.emit('text', { x: e.x, y: e.y, t: '破甲', c: '#e0c0a0' }); }
    if (e.kind === 'obj' && G.edef(e).tesla) { G.teslaDischarge(st, e); return; }
    if (dmg > 0 && e.kind === 'enemy') {
      if (e.frz > 0 && !s.frost) {
        dmg += 2 + G.mod(st, 'shatter') + (G.edef(e).brittle ? 3 : 0); e.frz = 0;
        G.combo(st, 'shatter', e.x, e.y); G.emit('shatter', { x: e.x, y: e.y });
      }
      if (e.burn > 0) dmg += G.mod(st, 'dmgVsBurning');
      if (!e.awake && G.mod(st, 'sleeperDmg')) dmg *= 2;
      if (s.execute && e.hp * 2 <= e.mhp) dmg += 2;
    }
    if (dmg > 0) G.damage(st, e, dmg, { by: 'player', kind: s.melee ? 'melee' : 'skill', ox, oy, sunder: s.sunder });
    if (s.melee && e.kind === 'enemy' && G.hasEl(e, 'thorns')) G.damage(st, P, 2, { by: 'enemy', eid: e.id, kind: 'thorns' });
    if (e.dead) { if (s.leech && e.kind === 'enemy') G.heal(st, P, 2); return; }
    applyStatuses(st, s, e);
    if (s.spread && (s.fire || s.frost || s.poison || s.bleed || s.mark)) {
      for (const [dx, dy] of D) {
        const a = G.entAt(st, e.x + dx, e.y + dy);
        if (a && a.kind === 'enemy') { G.emit('zap', { x1: e.x, y1: e.y, x2: a.x, y2: a.y, c: '#b0f0a0' }); applyStatuses(st, s, a); }
      }
    }
    if (s.storm && !isP && e.kind === 'enemy' && !e.dead) G.stormFrom(st, e.x, e.y, 1 + G.mod(st, 'chain'), [e.id]);
    if (e.dead) { if (s.leech) G.heal(st, P, 2); return; }
    if (s.siphon && e.kind === 'enemy' && (s._siph || 0) < 2) {
      s._siph = (s._siph || 0) + 1;
      G.reduceCds(st, 1, st.inv.skills[s.slot]);
    }
    let p = o.push != null ? o.push : s.push;
    let dir = o.pushDir;
    if (s.pull && p > 0 && !isP) {
      const dd = G.cheb(P.x, P.y, e.x, e.y);
      dir = G.dirOf(P.x - e.x, P.y - e.y);
      p = Math.min(p, dd - 1);
    }
    if (s.earth && !isP && e.kind !== 'obj') {
      const ed = (p > 0 && dir != null && dir >= 0) ? dir : G.dirOf(e.x - ox, e.y - oy);
      if (ed >= 0) {
        const wx = e.x + D[ed][0], wy = e.y + D[ed][1];
        if (G.floorLike(G.tile(st, wx, wy)) && !G.entAt(st, wx, wy)) { G.setT(st, wx, wy, T.STONE, 3 + G.mod(st, 'wallDur')); G.emit('stone', { x: wx, y: wy }); }
      }
    }
    if (p > 0 && dir != null && dir >= 0) G.push(st, e, dir, p, { by: 'player' });
    if (s.void && !e.dead && !isP) G.implode(st, e.x, e.y, e.id);
  };

  G.burstAt = function (st, s, x, y) {
    const bs = Object.assign({}, s, { burst: 0, slick: 0, push: 0, dmg: 1, void: 0, earth: 0 });
    G.emit('boom', { x, y, r: 1, small: true, c: G.skillColor(s) });
    for (const [dx, dy] of D) G.hitTile(st, bs, x + dx, y + dy, { dmg: 1, push: 0, ox: x, oy: y });
  };

  function fan(d, s) {
    let out = s.fork ? [d, G.rot(d, -1), G.rot(d, 1)] : [d];
    if (s.mirror) out = out.concat(out.map((x) => G.rot(x, 4)));
    return out;
  }
  function trail(st, s, x, y) {
    if (s.slick) G.oilTile(st, x, y);
    if (s.frost) G.freezeTile(st, x, y);
    if (s.fire || G.leg(st, 'emberWalk')) G.ignite(st, x, y, 'player');
    if (s.poison) G.setCloud(st, x, y, 1, 3);
  }
  function lineTiles(st, x, y, d, range) {
    const out = []; let cx = x, cy = y;
    for (let i = 0; i < range; i++) {
      cx += D[d][0]; cy += D[d][1];
      if (G.blocksAt(st, cx, cy)) { G.breakTile(st, cx, cy); break; }
      out.push([cx, cy]);
    }
    return out;
  }
  function areaTiles(cx, cy, r, withCenter) {
    const list = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (withCenter || dx || dy) list.push([dx, dy]);
    list.sort((a, b) => Math.max(Math.abs(b[0]), Math.abs(b[1])) - Math.max(Math.abs(a[0]), Math.abs(a[1])));
    return list;
  }

  // ================================================================ core behaviours
  function shoot(st, s, x, y, d, range) {
    let dx = D[d][0], dy = D[d][1];
    let cx = x, cy = y, sx = x, sy = y, i = 0, bounces = 0;
    const col = G.skillColor(s);
    while (i < range) {
      const nx = cx + dx, ny = cy + dy;
      if (G.blocksAt(st, nx, ny)) {
        const crystal = G.tile(st, nx, ny) === T.CRYSTAL;
        if ((crystal || (G.leg(st, 'prism') && bounces === 0)) && bounces < 3) {
          if (!crystal && dx && dy) {
            const bx = G.blocksAt(st, cx + dx, cy), by = G.blocksAt(st, cx, cy + dy);
            if (bx && !by) dx = -dx; else if (by && !bx) dy = -dy; else { dx = -dx; dy = -dy; }
          } else { dx = -dx; dy = -dy; }
          bounces++;
          G.emit('proj', { x0: sx, y0: sy, x1: cx, y1: cy, c: col });
          sx = cx; sy = cy;
          continue;
        }
        G.breakTile(st, nx, ny);
        break;
      }
      cx = nx; cy = ny; i++;
      G.emit('path', { x: cx, y: cy });
      const e = G.entAt(st, cx, cy);
      if (e && e.kind !== 'player') {
        G.hitTile(st, s, cx, cy, { pushDir: G.dirOf(dx, dy), ox: cx - dx, oy: cy - dy });
        if (!s.pierce) { G.emit('proj', { x0: sx, y0: sy, x1: cx, y1: cy, c: col }); if (s.burst) G.burstAt(st, s, cx, cy); return; }
      }
    }
    G.emit('proj', { x0: sx, y0: sy, x1: cx, y1: cy, c: col });
    if (cx !== x || cy !== y) {
      if (!G.entAt(st, cx, cy)) G.hitTile(st, s, cx, cy, { terrainOnly: true });
      if (s.burst) G.burstAt(st, s, cx, cy);
    }
  }
  const C = G.CORES;
  C.bolt.run = function (st, s, tg) { const P = G.P(st); for (const d of fan(tg.dir, s)) shoot(st, s, P.x, P.y, d, s.range); };
  C.shove.run = function (st, s, tg) {
    const P = G.P(st);
    for (const d of fan(tg.dir, s)) { G.emit('swing', { x: P.x, y: P.y, dir: d, w: 'palm' }); G.hitTile(st, s, P.x + D[d][0], P.y + D[d][1], { pushDir: d }); }
  };
  C.dash.run = function (st, s, tg) {
    const P = G.P(st), d = tg.dir, dx = D[d][0], dy = D[d][1];
    if (P.root > 0) return;
    if (s.pierce) {
      const tiles = []; let cx = P.x, cy = P.y;
      for (let i = 0; i < s.range; i++) {
        cx += dx; cy += dy;
        if (!G.walkable(st, cx, cy, P)) break;
        const o = G.entAt(st, cx, cy);
        if (o && o.kind === 'obj' && !G.edef(o).hp) break;
        tiles.push([cx, cy]);
      }
      let land = -1;
      for (let i = tiles.length - 1; i >= 0; i--) if (!G.entAt(st, tiles[i][0], tiles[i][1])) { land = i; break; }
      if (land < 0) { if (tiles.length) G.hitTile(st, s, tiles[0][0], tiles[0][1], { pushDir: d }); }
      else {
        const passed = [];
        for (let i = 0; i <= land; i++) { const o = G.entAt(st, tiles[i][0], tiles[i][1]); if (o) passed.push(o); G.emit('path', { x: tiles[i][0], y: tiles[i][1] }); }
        let px = P.x, py = P.y;
        for (let i = 0; i <= land; i++) if (!G.entAt(st, tiles[i][0], tiles[i][1])) { trail(st, s, px, py); px = tiles[i][0]; py = tiles[i][1]; }
        P.x = tiles[land][0]; P.y = tiles[land][1];
        G.enterTile(st, P, { by: 'player' }, false, d);
        for (const o of passed) if (!o.dead) { G.emit('hit', { x: o.x, y: o.y }); G.hitEntity(st, s, o, { push: 0 }); }
      }
    } else {
      for (let i = 0; i < s.range; i++) {
        const nx = P.x + dx, ny = P.y + dy;
        if (!G.walkable(st, nx, ny, P)) { if (G.blocksAt(st, nx, ny)) G.breakTile(st, nx, ny); break; }
        const o = G.entAt(st, nx, ny);
        if (o) { G.hitTile(st, s, nx, ny, { pushDir: d }); break; }
        trail(st, s, P.x, P.y);
        G.emit('path', { x: nx, y: ny });
        if (G.stepTo(st, P, nx, ny, { by: 'player' }, false)) break;
      }
    }
    if (s.burst && !P.dead) G.burstAt(st, s, P.x, P.y);
  };
  function ringHit(st, s, cx, cy, r, dmg) {
    G.emit('boom', { x: cx, y: cy, r, ring: true, c: G.skillColor(s) });
    for (const [dx, dy] of areaTiles(cx, cy, r, false)) G.hitTile(st, s, cx + dx, cy + dy, { pushDir: G.dirOf(dx, dy), dmg, ox: cx, oy: cy });
  }
  C.nova.run = function (st, s) { const P = G.P(st); ringHit(st, s, P.x, P.y, s.fork ? 2 : 1); };
  C.whirl.run = function (st, s) { const P = G.P(st); G.emit('swing', { x: P.x, y: P.y, dir: 0, w: 'whirl' }); ringHit(st, s, P.x, P.y, s.fork ? 2 : 1); };
  C.guard.run = function (st, s) {
    const P = G.P(st);
    P.block += 4;
    G.emit('text', { x: P.x, y: P.y, t: '+4 格擋', c: '#7ab8ff' });
    if (s.fire || s.frost || s.poison || s.bleed || s.mark || s.storm || s.void || s.earth || s.slick) ringHit(st, s, P.x, P.y, s.fork ? 2 : 1, 0);
  };
  C.blink.run = function (st, s, tg) {
    const P = G.P(st);
    if (P.x === tg.x && P.y === tg.y) return;
    if (!G.walkable(st, tg.x, tg.y, P) || G.entAt(st, tg.x, tg.y)) return;
    trail(st, s, P.x, P.y);
    G.emit('blink', { x0: P.x, y0: P.y, x1: tg.x, y1: tg.y });
    G.emit('path', { x: tg.x, y: tg.y });
    P.x = tg.x; P.y = tg.y;
    G.enterTile(st, P, { by: 'player' }, false, -1);
    if (s.burst && !P.dead) G.burstAt(st, s, P.x, P.y);
  };
  C.leap.run = function (st, s, tg) {
    const P = G.P(st);
    if (P.x === tg.x && P.y === tg.y) return;
    if (!G.walkable(st, tg.x, tg.y, P) || G.entAt(st, tg.x, tg.y)) return;
    trail(st, s, P.x, P.y);
    G.emit('leap', { x0: P.x, y0: P.y, x1: tg.x, y1: tg.y });
    P.x = tg.x; P.y = tg.y;
    G.enterTile(st, P, { by: 'player' }, false, -1);
    if (!P.dead) { G.emit('shake', { n: 5 }); ringHit(st, s, P.x, P.y, s.fork ? 2 : 1); }
  };
  function hookDir(st, s, d) {
    const P = G.P(st), dx = D[d][0], dy = D[d][1];
    let cx = P.x, cy = P.y, tgt = null;
    for (let i = 0; i < s.range; i++) {
      if (G.blocksAt(st, cx + dx, cy + dy)) { G.breakTile(st, cx + dx, cy + dy); break; }
      cx += dx; cy += dy;
      G.emit('path', { x: cx, y: cy });
      const e = G.entAt(st, cx, cy);
      if (e) { tgt = e; break; }
    }
    G.emit('proj', { x0: P.x, y0: P.y, x1: cx, y1: cy, c: '#c8c8d0', hook: true });
    if (!tgt) return;
    if (G.immovable(st, tgt)) {
      while (G.cheb(P.x, P.y, tgt.x, tgt.y) > 1) {
        const nx = P.x + dx, ny = P.y + dy;
        if (!G.walkable(st, nx, ny, P) || G.entAt(st, nx, ny)) break;
        if (G.stepTo(st, P, nx, ny, { by: 'player' }, true)) break;
      }
    } else {
      while (G.cheb(P.x, P.y, tgt.x, tgt.y) > 1 && !tgt.dead) {
        const nx = tgt.x - dx, ny = tgt.y - dy;
        if (G.blocksAt(st, nx, ny) || G.entAt(st, nx, ny)) break;
        if (G.stepTo(st, tgt, nx, ny, { by: 'player' }, true)) break;
      }
    }
    if (!tgt.dead && !P.dead) {
      G.hitTile(st, s, tgt.x, tgt.y, { push: 0 });
      if (s.burst && !tgt.dead) G.burstAt(st, s, tgt.x, tgt.y);
    }
  }
  C.hook.run = function (st, s, tg) { for (const d of fan(tg.dir, s)) hookDir(st, s, d); };
  C.swap.run = function (st, s, tg) {
    const P = G.P(st), e = G.entAt(st, tg.x, tg.y);
    if (!e || e === P || G.immovable(st, e)) return;
    const px = P.x, py = P.y;
    G.emit('blink', { x0: px, y0: py, x1: e.x, y1: e.y });
    G.emit('hit', { x: e.x, y: e.y }); G.emit('path', { x: px, y: py });
    P.x = e.x; P.y = e.y; e.x = px; e.y = py;
    trail(st, s, px, py);
    G.enterTile(st, e, { by: 'player' }, true, -1);
    G.enterTile(st, P, { by: 'player' }, false, -1);
    if (!e.dead && e.kind !== 'obj') G.hitEntity(st, s, e, { dmg: 0, push: 0 });
    if (s.burst && !P.dead) G.burstAt(st, s, P.x, P.y);
  };
  function lineSkill(st, s, tg, range) {
    const P = G.P(st), cx = P.x, cy = P.y;
    for (const d of fan(tg.dir, s)) {
      const tiles = lineTiles(st, cx, cy, d, range);
      for (let i = tiles.length - 1; i >= 0; i--) G.hitTile(st, s, tiles[i][0], tiles[i][1], { pushDir: d });
      if (tiles.length) G.emit('beam', { x0: cx, y0: cy, x1: tiles[tiles.length - 1][0], y1: tiles[tiles.length - 1][1], c: G.skillColor(s), core: s.core });
    }
  }
  C.quake.run = function (st, s, tg) { lineSkill(st, s, tg, s.range); G.emit('shake', { n: 5 }); };
  C.beam.run = function (st, s, tg) { lineSkill(st, s, tg, s.range); };
  function wallTiles(st, s, tg) {
    const P = G.P(st), tiles = [[tg.x, tg.y]];
    if (s.fork) {
      const d = G.snapDir(tg.x - P.x, tg.y - P.y);
      for (const k of [2, -2]) tiles.push([tg.x + D[G.rot(d, k)][0], tg.y + D[G.rot(d, k)][1]]);
    }
    return tiles;
  }
  C.barrier.run = function (st, s, tg) {
    for (const [x, y] of wallTiles(st, s, tg)) {
      const t = G.tile(st, x, y);
      if (G.blocksT(t) || t === T.CHASM || t === T.STAIRS || t === T.LAVA || G.entAt(st, x, y)) continue;
      G.setT(st, x, y, T.STONE, s.dur + 1);
      G.emit('stone', { x, y }); G.emit('hit', { x, y });
    }
    if (s.burst) G.burstAt(st, s, tg.x, tg.y);
  };
  C.rift.run = function (st, s, tg) {
    for (const [x, y] of wallTiles(st, s, tg)) {
      const t = G.tile(st, x, y);
      if (!G.floorLike(t) || G.entAt(st, x, y)) continue;
      G.setT(st, x, y, T.CHASM, s.dur);
      G.setCloud(st, x, y, 0, 0);
      G.emit('rift', { x, y }); G.emit('hit', { x, y });
    }
    if (s.burst) G.burstAt(st, s, tg.x, tg.y);
  };
  C.meteor.run = function (st, s, tg) {
    const r = s.fork ? 2 : 1;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) G.emit('zone', { x: tg.x + dx, y: tg.y + dy });
    st.pending.push({ k: 'meteor', x: tg.x, y: tg.y, r, s: Object.assign({}, s, { echo: 0 }), at: st.turn + 1 });
    G.emit('cast', { x: tg.x, y: tg.y, c: '#ff9a40' });
  };
  C.grenade.run = function (st, s, tg) {
    const r = s.fork ? 2 : 1;
    const P = G.P(st);
    G.emit('lob', { x0: P.x, y0: P.y, x1: tg.x, y1: tg.y, c: G.skillColor(s) });
    G.emit('boom', { x: tg.x, y: tg.y, r, c: G.skillColor(s) });
    for (const [dx, dy] of areaTiles(tg.x, tg.y, r, true)) G.hitTile(st, s, tg.x + dx, tg.y + dy, { pushDir: (dx || dy) ? G.dirOf(dx, dy) : -1, hitPlayer: true, ox: tg.x, oy: tg.y });
  };
  C.vortex.run = function (st, s, tg) {
    const r = s.fork ? 3 : 2;
    const list = st.ents.filter((e) => !e.dead && e.kind !== 'player' && G.cheb(e.x, e.y, tg.x, tg.y) <= r && !(e.x === tg.x && e.y === tg.y));
    list.sort((a, b) => G.cheb(a.x, a.y, tg.x, tg.y) - G.cheb(b.x, b.y, tg.x, tg.y) || a.id - b.id);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) G.emit('zone', { x: tg.x + dx, y: tg.y + dy });
    G.emit('boom', { x: tg.x, y: tg.y, r, ring: true, c: '#b090ff', implode: true });
    for (const e of list) {
      if (e.dead || G.immovable(st, e)) continue;
      G.push(st, e, G.dirOf(tg.x - e.x, tg.y - e.y), 1, { by: 'player' });
      if (!e.dead && e.kind !== 'obj') { G.emit('hit', { x: e.x, y: e.y }); G.hitEntity(st, s, e, { dmg: 0, push: 0 }); }
    }
    if (s.burst) G.burstAt(st, s, tg.x, tg.y);
  };
  C.throw.run = function (st, s, tg) {
    const P = G.P(st);
    for (const d of fan(tg.dir, s)) {
      const u = G.entAt(st, P.x + D[d][0], P.y + D[d][1]);
      if (!u || u.kind === 'player' || G.immovable(st, u)) continue;
      const b = G.rot(d, 4), bx = D[b][0], by = D[b][1];
      let lx = P.x, ly = P.y, hitO = null, hitWall = false;
      for (let i = 1; i <= s.range; i++) {
        const nx = P.x + bx * i, ny = P.y + by * i;
        if (G.blocksAt(st, nx, ny)) { hitWall = true; G.breakTile(st, nx, ny); break; }
        const o = G.entAt(st, nx, ny);
        if (o && o !== u) { hitO = o; break; }
        lx = nx; ly = ny;
      }
      if (lx === P.x && ly === P.y) { G.hitEntity(st, s, u, { pushDir: -1, push: 0 }); continue; }
      G.emit('leap', { x0: u.x, y0: u.y, x1: lx, y1: ly, c: G.edef(u).color || '#fff' });
      u.x = lx; u.y = ly;
      if (G.enterTile(st, u, { by: 'player' }, true, b) || u.dead) continue;
      if (hitWall || hitO) {
        const c = G.colDmg(st, { by: 'player' });
        G.combo(st, hitO ? 'collide' : 'slam', u.x, u.y);
        G.damage(st, u, c, { by: 'player', kind: 'collision' });
        if (hitO) G.damage(st, hitO, c, { by: 'player', kind: 'collision' });
      }
      if (!u.dead) G.hitEntity(st, s, u, { pushDir: b, ox: P.x, oy: P.y });
    }
  };
  C.ricochet.run = function (st, s, tg) {
    const P = G.P(st);
    for (const d of fan(tg.dir, s)) {
      const r = G.traceLine(st, P.x, P.y, d, s.range, P, false, true);
      const col = G.skillColor(s);
      G.emit('proj', { x0: P.x, y0: P.y, x1: r.x, y1: r.y, c: col });
      for (const p of r.path) G.emit('path', { x: p[0], y: p[1] });
      let cur = r.ents[0];
      if (!cur) { if (s.burst) G.burstAt(st, s, r.x, r.y); continue; }
      const hit = new Set();
      let bounces = s.fork ? 4 : 2;
      let last = cur;
      while (cur) {
        hit.add(cur.id); last = cur;
        const cx = cur.x, cy = cur.y;
        G.hitTile(st, s, cx, cy, { pushDir: -1, push: 0, ox: cx, oy: cy });
        if (bounces-- <= 0) break;
        let nxt = null, bd = 99;
        for (const o of st.ents) {
          if (o.dead || hit.has(o.id) || o.kind !== 'enemy') continue;
          const dd = G.cheb(cx, cy, o.x, o.y);
          if (dd <= 3 && dd < bd && G.los(st, cx, cy, o.x, o.y)) { bd = dd; nxt = o; }
        }
        if (nxt) G.emit('proj', { x0: cx, y0: cy, x1: nxt.x, y1: nxt.y, c: col });
        cur = nxt;
      }
      if (s.burst && last) G.burstAt(st, s, last.x, last.y);
    }
  };
  function coneTiles(st, P, d, r, wide) {
    const ang = Math.atan2(D[d][1], D[d][0]), lim = (wide ? 45 : 30) * Math.PI / 180 + 0.01;
    const out = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (!dx && !dy) continue;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > r) continue;
      let a = Math.atan2(dy, dx) - ang;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) > lim) continue;
      const x = P.x + dx, y = P.y + dy;
      if (G.blocksAt(st, x, y) || !G.los(st, P.x, P.y, x, y)) continue;
      out.push([x, y, Math.max(Math.abs(dx), Math.abs(dy))]);
    }
    out.sort((a, b) => b[2] - a[2]);
    return out;
  }
  C.breath.run = function (st, s, tg) {
    const P = G.P(st), px = P.x, py = P.y;
    for (const d of fan(tg.dir, s)) {
      const tiles = coneTiles(st, { x: px, y: py }, d, s.range, s.fork);
      G.emit('cone', { x: px, y: py, dir: d, r: s.range, c: G.skillColor(s), wide: !!s.fork });
      for (const [x, y] of tiles) G.hitTile(st, s, x, y, { pushDir: G.dirOf(x - px, y - py), ox: px, oy: py });
    }
  };
  C.rune.run = function (st, s, tg) {
    const max = 3 + G.mod(st, 'trapMax');
    st.traps.push({ x: tg.x, y: tg.y, s: Object.assign({}, s, { echo: 0, burst: s.burst }) });
    while (st.traps.length > max) st.traps.shift();
    G.emit('runeset', { x: tg.x, y: tg.y });
  };
  C.decoy.run = function (st, s, tg) {
    if (G.entAt(st, tg.x, tg.y)) return;
    G.mkAlly(st, 'decoy', tg.x, tg.y, { timer: 4, sk: Object.assign({}, s, { echo: 0 }) });
    G.emit('summon', { x: tg.x, y: tg.y, c: '#a0d0ff' });
  };
  C.twist.run = function (st, s, tg) {
    const e = G.entAt(st, tg.x, tg.y);
    if (!e || e.kind !== 'enemy') return;
    if (G.rotateIntent(st, e, s.fork ? 2 : 1)) { G.emit('twist', { x: e.x, y: e.y }); G.emit('text', { x: e.x, y: e.y, t: '扭轉', c: '#e0c0ff' }); }
    G.hitEntity(st, s, e, { dmg: 0, push: 0 });
  };
  C.charm.run = function (st, s, tg) {
    const e = G.entAt(st, tg.x, tg.y);
    if (!e || e.kind !== 'enemy') return;
    G.applyCharm(st, e, 2 + (G.leg(st, 'puppeteer') ? 1 : 0));
    G.hitEntity(st, s, e, { dmg: 0, push: 0 });
  };
  C.detonate.run = function (st, s, tg) {
    const first = G.entAt(st, tg.x, tg.y);
    if (!first) return;
    const list = [first];
    if (s.fork) for (const [dx, dy] of D) { const o = G.entAt(st, tg.x + dx, tg.y + dy); if (o && o.kind !== 'player' && o.kind !== 'obj') list.push(o); }
    for (const t of list) {
      if (t.dead || t.kind === 'obj') continue;
      const v = s.dmg + (t.burn || 0) + (t.poison || 0) + (t.bleed || 0) + (t.frz ? 3 : 0);
      t.burn = 0; t.poison = 0; t.bleed = 0; t.frz = 0;
      G.emit('boom', { x: t.x, y: t.y, r: 0, c: '#e080ff' });
      if (v >= 4) G.combo(st, 'detonate', t.x, t.y);
      G.hitEntity(st, Object.assign({}, s, { frost: 0 }), t, { dmg: v, push: 0, ox: t.x, oy: t.y });
    }
  };

  // rotate an enemy's declared attack clockwise by k*90 degrees
  G.rotateIntent = function (st, e, k) {
    const it = e.intent;
    if (!it) return false;
    const rotv = (x, y) => { for (let i = 0; i < k; i++) { const t = x; x = -y; y = t; } return [x, y]; };
    switch (it.k) {
      case 'tiles': it.offs = it.offs.map(([x, y]) => rotv(x, y)); if (it.dir != null) it.dir = G.rot(it.dir, 2 * k); break;
      case 'line': case 'charge': it.dir = G.rot(it.dir, 2 * k); break;
      case 'multi': it.dirs = it.dirs.map((d) => G.rot(d, 2 * k)); break;
      case 'lob': it.tiles = it.tiles.map(([x, y]) => { const r = rotv(x - e.x, y - e.y); return [e.x + r[0], e.y + r[1]]; }); break;
      default: return false;
    }
    it.twisted = true;
    return true;
  };

  G.resolvePending = function (st, p) {
    if (p.k === 'meteor') {
      G.emit('boom', { x: p.x, y: p.y, r: p.r, meteor: true });
      G.emit('shake', { n: 10 });
      for (const [dx, dy] of areaTiles(p.x, p.y, p.r, true)) G.hitTile(st, p.s, p.x + dx, p.y + dy, { pushDir: (dx || dy) ? G.dirOf(dx, dy) : -1, hitPlayer: true, ox: p.x, oy: p.y });
    } else if (p.k === 'rock') {
      G.emit('boom', { x: p.x, y: p.y, r: 0, c: '#a09080' });
      G.breakTile(st, p.x, p.y);
      const o = G.entAt(st, p.x, p.y);
      if (o) G.damage(st, o, 3, { by: 'env', kind: 'trap' });
    }
  };

  // ================================================================ targeting
  G.validTarget = function (st, s, tg) {
    const c = G.CORES[s.core], P = G.P(st);
    if (!tg) return false;
    if (c.target === 'self') return true;
    if (c.target === 'dir') {
      if (tg.dir == null || tg.dir < 0) return false;
      if (s.core === 'dash' && P.root > 0) return false;
      if (s.core === 'throw') { const u = G.entAt(st, P.x + D[tg.dir][0], P.y + D[tg.dir][1]); return !!u && !G.immovable(st, u); }
      return true;
    }
    const x = tg.x, y = tg.y;
    if (x == null) return false;
    const dd = G.cheb(P.x, P.y, x, y);
    if (dd > s.range) return false;
    if (dd > 0 && !G.los(st, P.x, P.y, x, y)) return false;
    const e = G.entAt(st, x, y);
    const t = G.tile(st, x, y);
    switch (s.core) {
      case 'blink': case 'leap': return dd > 0 && G.walkable(st, x, y, P) && !e;
      case 'swap': return !!e && e !== P && !G.immovable(st, e);
      case 'barrier': return dd > 0 && !G.blocksT(t) && t !== T.CHASM && t !== T.STAIRS && t !== T.LAVA && !e;
      case 'rift': return dd > 0 && G.floorLike(t) && !e;
      case 'rune': return dd > 0 && !G.blocksT(t) && t !== T.CHASM && t !== T.LAVA && !e && !st.traps.some((r) => r.x === x && r.y === y);
      case 'decoy': return dd > 0 && G.walkable(st, x, y, null) && !e;
      case 'twist': return !!e && e.kind === 'enemy' && !!e.intent && e.intent.k !== 'pull';
      case 'charm': return !!e && e.kind === 'enemy' && !G.edef(e).boss;
      case 'detonate': return !!e && e !== P && e.kind !== 'obj';
      default: return !G.blocksT(t);
    }
  };
  G.tileTargets = function (st, s) {
    const P = G.P(st), out = [];
    for (let dy = -s.range; dy <= s.range; dy++) for (let dx = -s.range; dx <= s.range; dx++) {
      const x = P.x + dx, y = P.y + dy;
      if (G.validTarget(st, s, { x, y })) out.push([x, y]);
    }
    return out;
  };
  G.canCast = function (st, slot) {
    const tab = st.inv.skills[slot];
    if (!tab) return { ok: false, why: '這個技能槽是空的' };
    if (tab.cdLeft > 0) return { ok: false, why: `冷卻中（還要 ${tab.cdLeft} 回合）` };
    if (tab.core === 'dash' && G.P(st).root > 0) return { ok: false, why: '被定身時無法疾走' };
    return { ok: true };
  };

  G.castSkill = function (st, slot, tg) {
    const tab = st.inv.skills[slot];
    if (!tab || tab.cdLeft > 0) return false;
    const s = G.buildSkill(st, tab);
    s.slot = slot;
    if (!G.validTarget(st, s, tg)) return false;
    const c = G.CORES[s.core];
    const P = G.P(st);
    G.log(st, `施放【${c.name}】`, 'skill');
    if (s.sacrifice) { G.damage(st, P, 2, { by: 'env', kind: 'sacrifice' }); if (P.dead) return true; }
    const el = s.fire ? 'fire' : s.frost ? 'frost' : s.storm ? 'storm' : s.poison ? 'poison' : s.bleed ? 'bleed' : s.void ? 'void' : s.earth ? 'earth' : null;
    G.emit('skill', { core: s.core, el, c: G.skillColor(s), x: P.x, y: P.y });
    c.run(st, s, tg);
    if (s.echo && !P.dead) c.run(st, s, tg);
    st.castCount = (st.castCount || 0) + 1;
    if (G.leg(st, 'echoCrown') && st.castCount % 3 === 0 && !P.dead) {
      G.emit('text', { x: P.x, y: P.y, t: '回音！', c: '#ff8c2e' });
      c.run(st, s, tg);
    }
    if (G.leg(st, 'chrono') && !st.floorFlags.chrono) { st.floorFlags.chrono = 1; tab.cdLeft = 0; G.emit('text', { x: P.x, y: P.y, t: '時之裂隙', c: '#ff8c2e' }); }
    else tab.cdLeft = s.cd;
    return true;
  };
})();
