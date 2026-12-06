'use strict';
// Procedural sprites: every unit is drawn in unit space (1 = one tile), facing +x, feet at y≈0.38.
(function () {
  const S = G.SPR = {};
  const OL = '#0b0709';
  const TAU = Math.PI * 2;
  function hexA(hex, a) {
    const h = (hex || '#ffffff').replace('#', '');
    return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
  }
  S.hexA = hexA;
  function shadeHex(hex, k) {
    const h = hex.replace('#', '');
    const f = (i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k)));
    return `rgb(${f(0)},${f(2)},${f(4)})`;
  }
  S.shade = shadeHex;
  // ---------------------------------------------------------------- primitives
  function fs(c, fill, lw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw !== 0) { c.lineWidth = lw || 0.035; c.strokeStyle = OL; c.stroke(); }
  }
  const circ = (c, x, y, r, fill, lw) => { c.beginPath(); c.arc(x, y, Math.max(0.001, r), 0, TAU); fs(c, fill, lw); };
  const ell = (c, x, y, rx, ry, fill, lw, rot) => { c.beginPath(); c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot || 0, 0, TAU); fs(c, fill, lw); };
  function poly(c, pts, fill, lw) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); fs(c, fill, lw);
  }
  function ln(c, x1, y1, x2, y2, col, w) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); c.lineCap = 'butt';
  }
  function glow(c, x, y, r, col, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function eyes(c, x, y, gap, r, col) {
    glow(c, x, y, r * 4, col, 0.45); glow(c, x + gap, y, r * 4, col, 0.45);
    circ(c, x, y, r, col, 0); circ(c, x + gap, y, r, col, 0);
  }
  function limb(c, x1, y1, x2, y2, col, w) { ln(c, x1, y1, x2, y2, OL, w + 0.035); ln(c, x1, y1, x2, y2, col, w); }
  S.prim = { circ, ell, poly, ln, glow, eyes, limb };

  // ---------------------------------------------------------------- weapons (held at origin, pointing up/right)
  const RCOL = () => G.RCOL;
  S.weapon = function (c, base, rar, elem) {
    const edge = rar >= 1 ? RCOL()[rar] : '#d8dce8';
    switch (base) {
      case 'sword':
        poly(c, [-0.02, 0, 0.02, 0, 0.025, -0.42, 0, -0.47, -0.025, -0.42], '#c8ccd8', 0.025);
        ln(c, 0, -0.04, 0, -0.42, edge, 0.012);
        poly(c, [-0.09, 0.0, 0.09, 0.0, 0.09, 0.03, -0.09, 0.03], '#8a6a30', 0.02);
        ln(c, 0, 0.03, 0, 0.13, '#4a3020', 0.04);
        break;
      case 'spear':
        ln(c, 0, 0.18, 0, -0.5, OL, 0.06); ln(c, 0, 0.18, 0, -0.5, '#7a5a38', 0.035);
        poly(c, [0, -0.66, 0.045, -0.52, 0, -0.48, -0.045, -0.52], '#c8ccd8', 0.025);
        ln(c, 0, -0.6, 0, -0.52, edge, 0.012);
        break;
      case 'hammer':
        ln(c, 0, 0.16, 0, -0.32, OL, 0.065); ln(c, 0, 0.16, 0, -0.32, '#6a4a2a', 0.04);
        poly(c, [-0.12, -0.32, 0.12, -0.32, 0.12, -0.46, -0.12, -0.46], '#7a8090', 0.03);
        ln(c, -0.12, -0.39, 0.12, -0.39, edge, 0.015);
        break;
      case 'axe':
        ln(c, 0, 0.16, 0, -0.38, OL, 0.06); ln(c, 0, 0.16, 0, -0.38, '#6a4a2a', 0.035);
        c.beginPath(); c.moveTo(0, -0.3); c.quadraticCurveTo(0.22, -0.42, 0.16, -0.18); c.quadraticCurveTo(0.08, -0.24, 0, -0.22); c.closePath(); fs(c, '#a8acb8', 0.025);
        ln(c, 0.18, -0.36, 0.16, -0.2, edge, 0.012);
        break;
      case 'dagger':
        poly(c, [-0.018, 0, 0.018, 0, 0.012, -0.24, 0, -0.29, -0.012, -0.24], '#d0d4e0', 0.02);
        ln(c, 0, -0.02, 0, -0.24, edge, 0.01);
        poly(c, [-0.06, 0, 0.06, 0, 0.06, 0.025, -0.06, 0.025], '#5a3a28', 0.018);
        ln(c, 0, 0.025, 0, 0.1, '#3a2418', 0.035);
        break;
      case 'staff': {
        ln(c, 0, 0.22, 0, -0.42, OL, 0.06); ln(c, 0, 0.22, 0, -0.42, '#5a3a24', 0.035);
        const oc = elem || '#9a80ff';
        glow(c, 0, -0.5, 0.18, oc, 0.6);
        circ(c, 0, -0.5, 0.065, oc, 0.025);
        circ(c, -0.02, -0.52, 0.02, '#ffffff', 0);
        break;
      }
      case 'scythe':
        ln(c, 0, 0.2, 0, -0.46, OL, 0.06); ln(c, 0, 0.2, 0, -0.46, '#4a3424', 0.035);
        c.beginPath(); c.moveTo(0, -0.46); c.quadraticCurveTo(-0.3, -0.5, -0.36, -0.28); c.quadraticCurveTo(-0.22, -0.4, 0, -0.38); c.closePath(); fs(c, '#a8acb8', 0.025);
        ln(c, -0.34, -0.3, -0.08, -0.45, edge, 0.012);
        break;
      case 'rapier':
        ln(c, 0, 0.02, 0, -0.52, '#d8dce8', 0.018); ln(c, 0, -0.04, 0, -0.5, edge, 0.008);
        c.beginPath(); c.arc(0, 0.02, 0.07, Math.PI * 1.1, Math.PI * 1.9, true); c.strokeStyle = '#c0a050'; c.lineWidth = 0.02; c.stroke();
        ln(c, 0, 0.02, 0, 0.12, '#3a2418', 0.035);
        break;
      case 'flail':
        ln(c, 0, 0.16, 0, -0.18, OL, 0.06); ln(c, 0, 0.16, 0, -0.18, '#5a4030', 0.035);
        ln(c, 0, -0.18, 0.12, -0.34, '#8a8a90', 0.015);
        circ(c, 0.14, -0.38, 0.075, '#6a6e78', 0.025);
        for (let i = 0; i < 6; i++) { const an = i * TAU / 6; ln(c, 0.14 + Math.cos(an) * 0.07, -0.38 + Math.sin(an) * 0.07, 0.14 + Math.cos(an) * 0.11, -0.38 + Math.sin(an) * 0.11, '#c8ccd8', 0.015); }
        break;
      case 'mace':
        ln(c, 0, 0.16, 0, -0.3, OL, 0.06); ln(c, 0, 0.16, 0, -0.3, '#5a3a24', 0.035);
        circ(c, 0, -0.36, 0.08, '#7a7e88', 0.025);
        for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + (i - 2) * 0.6; poly(c, [Math.cos(an) * 0.07, -0.36 + Math.sin(an) * 0.07, Math.cos(an) * 0.14, -0.36 + Math.sin(an) * 0.14, Math.cos(an + 0.2) * 0.07, -0.36 + Math.sin(an + 0.2) * 0.07], '#c8ccd8', 0.01); }
        circ(c, 0, -0.36, 0.03, edge, 0);
        break;
      case 'greatsword':
        poly(c, [-0.035, 0, 0.035, 0, 0.04, -0.58, 0, -0.66, -0.04, -0.58], '#b8bcc8', 0.03);
        ln(c, 0, -0.04, 0, -0.6, edge, 0.014);
        poly(c, [-0.13, 0.0, 0.13, 0.0, 0.11, 0.04, -0.11, 0.04], '#5a4a40', 0.02);
        ln(c, 0, 0.04, 0, 0.2, '#3a2418', 0.045);
        break;
      default:
        circ(c, 0, 0, 0.05, '#c8a888', 0.025);
    }
  };

  // ---------------------------------------------------------------- hero
  const CLOAK = { wanderer: '#7a2a24', runeling: '#2a3a7a', hunter: '#2e5a30', warden: '#5a6070', shade: '#3a2448', alchemist: '#5a6a24', trickster: '#5a2a6a' };
  S.heroLook = function (st) {
    const g = st.inv.gear;
    const w = g.weapon, a = g.armor;
    let elem = null;
    const t0 = st.inv.skills.find((t) => t);
    if (t0) { const s = t0.sockets.find((x) => x && G.SUPPORTS[x] && ['fire', 'frost', 'storm', 'poison', 'bleed', 'void', 'earth'].indexOf(x) >= 0); if (s) elem = G.SUPPORTS[s].color; }
    const legs = G.GEAR_SLOTS.filter((s2) => g[s2] && g[s2].rarity === 3).length;
    return { cloak: CLOAK[st.origin] || '#5a2a24', weapon: w ? w.base : 'fist', wRar: w ? w.rarity : 0, armor: a ? a.base : 'none', aRar: a ? a.rarity : 0, amulet: g.amulet ? G.RCOL[g.amulet.rarity] : null, elem, legendary: legs, helm: g.helm ? g.helm.base : null, hRar: g.helm ? g.helm.rarity : 0, boots: !!g.boots, gloves: !!g.gloves };
  };
  S.hero = function (c, a, look, tint) {
    const step = a.step || 0, sw = Math.sin(step * TAU) * 0.08;
    const atk = a.atk || 0;
    const L = look;
    // cloak (behind)
    c.save();
    if (tint) c.globalAlpha *= tint.alpha;
    const cl = tint ? tint.cloak : L.cloak;
    c.beginPath(); c.moveTo(-0.06, -0.2); c.quadraticCurveTo(-0.26 - sw * 0.5, 0.05, -0.2 + Math.sin(a.t * 2) * 0.02, 0.32); c.lineTo(0.02, 0.3); c.closePath(); fs(c, cl, 0.03);
    // legs
    const legC = tint ? tint.body : '#2a2028';
    limb(c, -0.03, 0.12, -0.05 - sw, 0.36, legC, 0.06);
    limb(c, 0.05, 0.12, 0.07 + sw, 0.36, legC, 0.06);
    ell(c, -0.06 - sw, 0.37, 0.05, 0.025, '#1a1418', 0.02); ell(c, 0.08 + sw, 0.37, 0.05, 0.025, '#1a1418', 0.02);
    // torso by armour
    const trim = L.aRar >= 1 ? G.RCOL[L.aRar] : null;
    let body = '#6a5a4a';
    const AB = { robe: '#5a4a6a', leather: '#6a4a2a', mail: '#7a808c', plate: '#a8b0c0', shroud: '#2a2234', ritual: '#5a1a2a', bone: '#c8c0a8', scale: '#4a6a5a', spiked: '#5a5a62' };
    if (AB[L.armor]) body = AB[L.armor];
    if (tint) body = tint.body;
    if (L.armor === 'robe' || L.armor === 'shroud' || L.armor === 'ritual') poly(c, [-0.12, -0.22, 0.12, -0.22, 0.15, 0.18, -0.15, 0.18], body, 0.03);
    else poly(c, [-0.12, -0.22, 0.12, -0.22, 0.11, 0.13, -0.11, 0.13], body, 0.03);
    if (!tint) {
      if (L.armor === 'mail') { c.fillStyle = 'rgba(30,30,40,0.5)'; for (let yy = -0.16; yy < 0.12; yy += 0.05) for (let xx = -0.08; xx < 0.1; xx += 0.05) c.fillRect(xx, yy, 0.02, 0.02); }
      if (L.armor === 'plate') { poly(c, [-0.1, -0.2, 0.1, -0.2, 0.08, -0.02, -0.08, -0.02], '#c8d0e0', 0.02); ln(c, 0, -0.2, 0, 0.12, 'rgba(255,255,255,0.35)', 0.015); }
      if (L.armor === 'leather') ln(c, -0.11, 0.04, 0.11, 0.04, '#3a2414', 0.035);
      if (L.armor === 'bone') for (let i = 0; i < 3; i++) ln(c, -0.09, -0.14 + i * 0.07, 0.09, -0.14 + i * 0.07, '#8a8270', 0.02);
      if (L.armor === 'spiked') for (const sx2 of [-0.12, 0.12]) poly(c, [sx2, -0.24, sx2 + (sx2 > 0 ? 0.08 : -0.08), -0.3, sx2, -0.18], '#c8ccd8', 0.015);
      if (L.armor === 'scale') { c.fillStyle = 'rgba(20,40,30,0.55)'; for (let yy = -0.16; yy < 0.12; yy += 0.06) for (let xx = -0.08; xx < 0.1; xx += 0.06) { c.beginPath(); c.arc(xx + 0.015, yy, 0.022, 0, Math.PI); c.fill(); } }
      if (L.armor === 'ritual') { ln(c, 0, -0.2, 0, 0.16, '#d0a040', 0.02); circ(c, 0, -0.04, 0.03, '#d04040', 0.01); }
      if (L.gloves) { circ(c, 0.14, 0.0, 0.035, '#3a3036', 0.015); }
      if (L.boots) { ell(c, -0.06, 0.36, 0.055, 0.03, '#3a2a20', 0.015); ell(c, 0.08, 0.36, 0.055, 0.03, '#3a2a20', 0.015); }
      if (trim) { ln(c, -0.12, -0.22, 0.12, -0.22, trim, 0.025); }
      if (L.amulet) { glow(c, 0.02, -0.13, 0.08, L.amulet, 0.7); circ(c, 0.02, -0.13, 0.022, L.amulet, 0.015); }
    }
    // head
    const skin = tint ? tint.body : '#c89a78';
    if (L.armor === 'plate') {
      poly(c, [-0.09, -0.4, 0.09, -0.4, 0.1, -0.22, -0.1, -0.22], tint ? tint.body : '#9aa2b2', 0.03);
      ln(c, -0.02, -0.32, 0.09, -0.32, '#101018', 0.025);
      if (!tint) { ln(c, 0, -0.42, 0, -0.48, '#c03030', 0.04); }
    } else if (L.armor === 'mail') {
      circ(c, 0.01, -0.31, 0.1, tint ? tint.body : '#80868f', 0.03);
      ell(c, 0.05, -0.3, 0.055, 0.06, skin, 0.02);
    } else {
      circ(c, 0.01, -0.31, 0.1, cl, 0.03);
      ell(c, 0.05, -0.3, 0.055, 0.065, tint ? tint.body : '#2a1e1a', 0);
      if (!tint) { circ(c, 0.06, -0.31, 0.012, '#ffe8b0', 0); circ(c, 0.09, -0.31, 0.012, '#ffe8b0', 0); }
    }
    // helm overlay
    if (L.helm && !tint) {
      const hr = L.hRar >= 1 ? G.RCOL[L.hRar] : null;
      if (L.helm === 'ironhelm') { c.beginPath(); c.arc(0.01, -0.33, 0.105, Math.PI, 0); c.closePath(); fs(c, '#8a909c', 0.025); ln(c, 0.01, -0.43, 0.01, -0.3, '#5a606a', 0.02); }
      else if (L.helm === 'horned') { c.beginPath(); c.arc(0.01, -0.33, 0.105, Math.PI, 0); c.closePath(); fs(c, '#6a6058', 0.025); for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(0.01 + sg * 0.09, -0.36); c.quadraticCurveTo(0.01 + sg * 0.22, -0.4, 0.01 + sg * 0.17, -0.52); c.lineTo(0.01 + sg * 0.12, -0.4); c.closePath(); fs(c, '#e8dcc0', 0.015); } }
      else if (L.helm === 'plague') { poly(c, [0.06, -0.33, 0.24, -0.27, 0.06, -0.25], '#d8d0b8', 0.02); circ(c, 0.07, -0.32, 0.02, '#ff5040', 0); }
      else if (L.helm === 'bonecrown') { for (let i = -2; i <= 2; i++) poly(c, [0.01 + i * 0.045 - 0.02, -0.39, 0.01 + i * 0.045, -0.5 - (i === 0 ? 0.04 : 0), 0.01 + i * 0.045 + 0.02, -0.39], '#e8e0c8', 0.012); ln(c, -0.1, -0.39, 0.12, -0.39, hr || '#c8b890', 0.025); }
      else if (L.helm === 'hood') { c.beginPath(); c.arc(0.0, -0.32, 0.125, Math.PI * 0.9, Math.PI * 2.1); fs(c, shadeHex(cl, 0.7), 0.025); }
      if (hr && L.helm !== 'bonecrown') glow(c, 0.01, -0.4, 0.05, hr, 0.4);
    }
    // weapon arm
    const ang = -0.5 + atk * 2.4 - Math.sin(a.t * 2) * 0.04;
    c.save(); c.translate(0.1, -0.08);
    limb(c, 0, -0.06, 0.06, 0.06, tint ? tint.body : skin, 0.05);
    c.translate(0.07, 0.06); c.rotate(ang);
    if (!tint || tint.weapon) S.weapon(c, L.weapon, L.wRar, L.elem);
    c.restore();
    // off arm
    limb(c, -0.1, -0.15, -0.14, 0.05, tint ? tint.body : skin, 0.045);
    c.restore();
  };

  // ---------------------------------------------------------------- monsters
  const M = S.M = {};
  const bob = (a, k) => Math.sin(a.t * (k || 3)) * 0.02;
  M.ghoul = (c, a) => {
    const b = bob(a), lunge = a.atk * 0.12;
    limb(c, -0.05, 0.12, -0.1, 0.36, '#4a5a32', 0.055); limb(c, 0.07, 0.12, 0.1, 0.36, '#4a5a32', 0.055);
    ell(c, 0, 0.04 + b, 0.18, 0.15, '#6f8a4a', 0.03, -0.3);
    limb(c, 0.08, -0.02 + b, 0.26 + lunge, 0.1, '#7a9a52', 0.045);
    for (const k of [-1, 0, 1]) ln(c, 0.26 + lunge, 0.1, 0.32 + lunge, 0.1 + k * 0.03, '#e8e0c0', 0.015);
    circ(c, 0.14, -0.1 + b, 0.1, '#8aa25a', 0.03);
    poly(c, [0.12, -0.05 + b, 0.24, -0.05 + b, 0.2, 0.0 + b], '#3a2018', 0.02);
    eyes(c, 0.13, -0.13 + b, 0.06, 0.018, '#f0e040');
  };
  M.archer = (c, a) => {
    const b = bob(a, 2);
    const bone = '#e6dcb8';
    limb(c, -0.03, 0.08, -0.06, 0.36, bone, 0.03); limb(c, 0.04, 0.08, 0.07, 0.36, bone, 0.03);
    ln(c, 0, -0.18 + b, 0, 0.1, bone, 0.035);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, -0.11 + i * 0.06 + b, 0.08 - i * 0.01, 0.025, 0, 0, Math.PI); c.strokeStyle = bone; c.lineWidth = 0.022; c.stroke(); }
    circ(c, 0.02, -0.27 + b, 0.09, bone, 0.03);
    circ(c, 0.04, -0.28 + b, 0.022, '#1a1010', 0); circ(c, 0.085, -0.28 + b, 0.02, '#1a1010', 0);
    circ(c, 0.04, -0.28 + b, 0.008, '#ff5040', 0);
    const pull = a.atk * 0.08;
    c.beginPath(); c.arc(0.12, -0.08 + b, 0.24, -1.2, 1.2); c.strokeStyle = OL; c.lineWidth = 0.05; c.stroke(); c.strokeStyle = '#7a5030'; c.lineWidth = 0.03; c.stroke();
    ln(c, 0.12 + 0.24 * Math.cos(-1.2), -0.08 + b + 0.24 * Math.sin(-1.2), 0.08 - pull, -0.08 + b, '#e0e0e0', 0.008);
    ln(c, 0.08 - pull, -0.08 + b, 0.12 + 0.24 * Math.cos(1.2), -0.08 + b + 0.24 * Math.sin(1.2), '#e0e0e0', 0.008);
    limb(c, 0.02, -0.14 + b, 0.3, -0.08 + b, bone, 0.025);
  };
  M.bloater = (c, a) => {
    const p = 1 + Math.sin(a.t * (a.danger ? 12 : 3)) * (a.danger ? 0.07 : 0.03);
    limb(c, -0.08, 0.2, -0.1, 0.37, '#7a6a30', 0.05); limb(c, 0.08, 0.2, 0.1, 0.37, '#7a6a30', 0.05);
    ell(c, 0, 0.02, 0.3 * p, 0.27 * p, a.danger ? '#d0703a' : '#b8a040', 0.035);
    for (const [x, y, r] of [[-0.12, -0.05, 0.05], [0.1, 0.1, 0.04], [0.05, -0.12, 0.03]]) circ(c, x * p, y * p, r, '#8a9a30', 0.015);
    ln(c, -0.18 * p, 0.05, -0.05 * p, 0.12, '#3a2a10', 0.015);
    for (let i = 0; i < 4; i++) ln(c, -0.16 * p + i * 0.035, 0.04, -0.15 * p + i * 0.035, 0.1, '#3a2a10', 0.012);
    circ(c, 0.08, -0.27 * p, 0.07, '#c8b050', 0.025);
    eyes(c, 0.07, -0.28 * p, 0.04, 0.012, '#ff4020');
    if (a.danger) glow(c, 0, 0, 0.4, '#ff6020', 0.25 + 0.2 * Math.sin(a.t * 12));
  };
  M.slime = (c, a, e, small) => {
    const k = small ? 0.6 : 1, w = Math.sin(a.t * 4) * 0.05;
    c.save(); c.scale(k, k); c.translate(0, small ? 0.25 : 0);
    c.globalAlpha *= 0.9;
    c.beginPath(); c.moveTo(-0.3 * (1 + w), 0.36);
    c.quadraticCurveTo(-0.32, -0.12 - w * 0.5, 0, -0.2 + w * 0.6);
    c.quadraticCurveTo(0.32, -0.12 - w * 0.5, 0.3 * (1 + w), 0.36); c.closePath();
    fs(c, small ? '#8fe8b8' : '#4fc488', 0.035);
    c.globalAlpha /= 0.9;
    for (const [x, y, r] of [[-0.12, 0.2, 0.04], [0.1, 0.24, 0.03], [-0.02, 0.1, 0.025]]) circ(c, x, y, r, 'rgba(255,255,255,0.25)', 0);
    ell(c, -0.1, -0.08, 0.06, 0.03, 'rgba(255,255,255,0.45)', 0, -0.4);
    circ(c, 0.04, 0.02, 0.05, '#ffffff', 0.02); circ(c, 0.15, 0.02, 0.045, '#ffffff', 0.02);
    circ(c, 0.06, 0.025, 0.022, '#101010', 0); circ(c, 0.165, 0.025, 0.02, '#101010', 0);
    c.restore();
  };
  M.slimelet = (c, a, e) => M.slime(c, a, e, true);
  M.bat = (c, a) => {
    const f = Math.sin(a.t * 14) * 0.16;
    poly(c, [0, -0.05, -0.32, -0.15 - f, -0.24, 0.0 - f * 0.4, -0.16, 0.06], '#4a2838', 0.025);
    poly(c, [0, -0.05, 0.32, -0.15 - f, 0.24, 0.0 - f * 0.4, 0.16, 0.06], '#4a2838', 0.025);
    ell(c, 0, 0.0, 0.1, 0.12, '#6a3448', 0.03);
    poly(c, [-0.06, -0.1, -0.04, -0.2, 0.0, -0.11], '#6a3448', 0.02); poly(c, [0.06, -0.1, 0.04, -0.2, 0.0, -0.11], '#6a3448', 0.02);
    eyes(c, -0.03, -0.04, 0.06, 0.014, '#ff3050');
    ln(c, -0.02, 0.05, -0.01, 0.08, '#ffffff', 0.012); ln(c, 0.02, 0.05, 0.01, 0.08, '#ffffff', 0.012);
  };
  M.toad = (c, a) => {
    const s = 1 + Math.sin(a.t * 3) * 0.15 + a.atk * 0.5;
    ell(c, 0, 0.18, 0.26, 0.18, '#6a8a30', 0.035);
    ell(c, 0.02, 0.24, 0.18, 0.1, '#b8c870', 0);
    circ(c, 0.14, 0.18, 0.06 * s, '#d8e090', 0.02);
    limb(c, -0.18, 0.28, -0.28, 0.37, '#5a7a28', 0.05); limb(c, 0.14, 0.3, 0.22, 0.37, '#5a7a28', 0.05);
    circ(c, 0.02, -0.0, 0.07, '#7a9a38', 0.03); circ(c, 0.14, 0.0, 0.07, '#7a9a38', 0.03);
    circ(c, 0.03, -0.01, 0.035, '#f0d040', 0); circ(c, 0.15, -0.01, 0.035, '#f0d040', 0);
    ln(c, 0.0, -0.01, 0.06, -0.01, '#101010', 0.015); ln(c, 0.12, -0.01, 0.18, -0.01, '#101010', 0.015);
    for (const [x, y] of [[-0.1, 0.1], [-0.15, 0.18], [0.05, 0.08]]) circ(c, x, y, 0.025, '#4a6a20', 0);
  };
  M.sporeling = (c, a) => {
    const b = Math.abs(Math.sin(a.t * 5)) * 0.03;
    limb(c, -0.06, 0.25, -0.08, 0.37, '#8a7aa0', 0.03); limb(c, 0.06, 0.25, 0.08, 0.37, '#8a7aa0', 0.03);
    poly(c, [-0.06, 0.28 - b, 0.06, 0.28 - b, 0.05, 0.05 - b, -0.05, 0.05 - b], '#e0d8e8', 0.025);
    c.beginPath(); c.ellipse(0, 0.05 - b, 0.22, 0.17, 0, Math.PI, TAU); c.closePath(); fs(c, '#9a60c8', 0.03);
    for (const [x, y] of [[-0.12, -0.02], [0.02, -0.08], [0.12, -0.01]]) circ(c, x, y - b, 0.025, '#e8c8ff', 0);
    eyes(c, -0.01, 0.15 - b, 0.05, 0.012, '#f0f0ff');
  };
  M.charger = (c, a) => {
    const b = bob(a, 4), l = Math.sin((a.step || 0) * TAU) * 0.05;
    for (const [x, d] of [[-0.16, 1], [-0.08, -1], [0.08, 1], [0.15, -1]]) limb(c, x, 0.12, x + l * d, 0.37, '#6a3018', 0.05);
    ell(c, -0.02, 0.06 + b, 0.26, 0.15, '#a0502a', 0.035);
    ell(c, -0.06, 0.0 + b, 0.18, 0.08, '#c06a3a', 0);
    circ(c, 0.22, 0.02 + b, 0.11, '#b05a30', 0.03);
    c.beginPath(); c.moveTo(0.2, -0.06 + b); c.quadraticCurveTo(0.28, -0.22 + b, 0.38, -0.16 + b); c.strokeStyle = OL; c.lineWidth = 0.055; c.stroke(); c.strokeStyle = '#e8dcc0'; c.lineWidth = 0.03; c.stroke();
    c.beginPath(); c.moveTo(0.14, -0.06 + b); c.quadraticCurveTo(0.16, -0.24 + b, 0.26, -0.24 + b); c.strokeStyle = OL; c.lineWidth = 0.05; c.stroke(); c.strokeStyle = '#d8ccb0'; c.lineWidth = 0.026; c.stroke();
    eyes(c, 0.25, -0.01 + b, 0.0001, 0.018, '#ffd040');
    poly(c, [-0.28, 0.02 + b, -0.36, -0.06 + b, -0.32, 0.06 + b], '#6a3018', 0.02);
  };
  M.spinner = (c, a) => {
    const w = a.t * 8;
    for (let i = 0; i < 4; i++) {
      const o = Math.sin(w + i) * 0.03;
      for (const s of [-1, 1]) {
        const bx = 0.02 + i * 0.04 - 0.06, kx = bx + 0.12 * Math.cos(0.6 + i * 0.5) * (i < 2 ? 1 : -0.6), ky = -0.08 - i * 0.01;
        ln(c, bx, 0.12, kx, ky + o, OL, 0.045); ln(c, kx, ky + o, kx + (i < 2 ? 0.08 : -0.08), 0.36, OL, 0.045);
        ln(c, bx, 0.12, kx, ky + o, '#4a3468', 0.025); ln(c, kx, ky + o, kx + (i < 2 ? 0.08 : -0.08), 0.36, '#4a3468', 0.025);
        void s;
      }
    }
    ell(c, -0.12, 0.08, 0.17, 0.14, '#6a4a90', 0.035);
    for (let i = 0; i < 3; i++) ln(c, -0.2 + i * 0.07, 0.0, -0.18 + i * 0.07, 0.16, '#c0a0ff', 0.015);
    circ(c, 0.1, 0.12, 0.09, '#5a3a80', 0.03);
    for (const [x, y] of [[0.12, 0.08], [0.16, 0.1], [0.13, 0.13], [0.17, 0.14]]) circ(c, x, y, 0.014, '#ff4060', 0);
  };
  M.knight = (c, a, e) => {
    const b = bob(a, 2);
    const bone = '#d8d4c4';
    limb(c, -0.04, 0.1, -0.06, 0.36, '#6a7088', 0.05); limb(c, 0.05, 0.1, 0.07, 0.36, '#6a7088', 0.05);
    poly(c, [-0.12, -0.2 + b, 0.12, -0.2 + b, 0.1, 0.13, -0.1, 0.13], '#7a8098', 0.03);
    ln(c, -0.1, -0.06 + b, 0.1, -0.06 + b, '#5a6078', 0.02);
    circ(c, 0.01, -0.29 + b, 0.095, bone, 0.03);
    poly(c, [-0.1, -0.3 + b, 0.1, -0.3 + b, 0.1, -0.4 + b, -0.1, -0.4 + b], '#8a90a8', 0.03);
    ln(c, -0.02, -0.4 + b, -0.12, -0.5 + b, '#c03838', 0.04);
    circ(c, 0.05, -0.27 + b, 0.015, '#ff6040', 0);
    // sword behind
    c.save(); c.translate(-0.14, -0.05 + b); c.rotate(-0.4 - a.atk * 1.4); S.weapon(c, 'sword', 0); c.restore();
    // shield in front
    poly(c, [0.12, -0.2 + b, 0.26, -0.2 + b, 0.26, 0.05 + b, 0.19, 0.16 + b, 0.12, 0.05 + b], '#4a5070', 0.035);
    poly(c, [0.15, -0.15 + b, 0.23, -0.15 + b, 0.23, 0.03 + b, 0.19, 0.1 + b, 0.15, 0.03 + b], '#6a7090', 0);
    ln(c, 0.19, -0.13 + b, 0.19, 0.08 + b, '#d8c080', 0.02); ln(c, 0.15, -0.05 + b, 0.23, -0.05 + b, '#d8c080', 0.02);
  };
  M.leech = (c, a) => {
    for (let i = 4; i >= 0; i--) {
      const x = -0.2 + i * 0.1, y = 0.22 + Math.sin(a.t * 5 - i * 0.9) * 0.04;
      circ(c, x, y, 0.07 + i * 0.012, i === 4 ? '#c04848' : '#9a3838', 0.025);
      if (i < 4) ln(c, x - 0.02, y - 0.05, x + 0.02, y - 0.05, '#e07070', 0.012);
    }
    const hy = 0.22 + Math.sin(a.t * 5 - 3.6) * 0.04;
    circ(c, 0.26, hy, 0.04, '#300808', 0.02);
    for (let k = 0; k < 6; k++) { const ang = k * TAU / 6; ln(c, 0.26 + Math.cos(ang) * 0.03, hy + Math.sin(ang) * 0.03, 0.26 + Math.cos(ang) * 0.05, hy + Math.sin(ang) * 0.05, '#f0e0d0', 0.01); }
  };
  M.wraith = (c, a) => {
    const f = Math.sin(a.t * 3) * 0.03;
    glow(c, 0, -0.05, 0.4, '#a0e4ff', 0.25);
    c.globalAlpha *= 0.85;
    c.beginPath(); c.moveTo(-0.14, -0.28 + f); c.quadraticCurveTo(0, -0.42 + f, 0.14, -0.28 + f);
    c.lineTo(0.18, 0.1); for (let i = 0; i < 4; i++) c.lineTo(0.14 - i * 0.1, 0.26 + (i % 2 ? -0.06 : 0.04) + Math.sin(a.t * 6 + i) * 0.03); c.lineTo(-0.18, 0.1); c.closePath();
    fs(c, '#8ac8e8', 0.03);
    c.globalAlpha /= 0.85;
    ell(c, 0.03, -0.22 + f, 0.08, 0.07, '#0a1a28', 0);
    eyes(c, 0.0, -0.22 + f, 0.07, 0.016, '#c0f4ff');
    limb(c, 0.1, -0.1 + f, 0.26 + a.atk * 0.1, -0.04 + f, '#8ac8e8', 0.035);
  };
  M.doppel = (c, a, e, st) => {
    c.save(); c.globalAlpha *= 0.75 + 0.15 * Math.sin(a.t * 5);
    S.hero(c, a, st ? S.heroLook(st) : { weapon: 'sword', armor: 'leather' }, { alpha: 1, cloak: '#d8d8f0', body: '#b8b8d8', weapon: true });
    c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -0.05, 0.4, '#c0c0ff', 0.2 + 0.1 * Math.sin(a.t * 3)); c.restore();
  };
  M.brute = (c, a) => {
    const b = bob(a, 2), swing = a.atk;
    limb(c, -0.1, 0.12, -0.12, 0.37, '#6a3434', 0.08); limb(c, 0.1, 0.12, 0.12, 0.37, '#6a3434', 0.08);
    ell(c, 0, -0.02 + b, 0.27, 0.24, '#a04848', 0.04);
    for (let i = 0; i < 3; i++) ln(c, -0.12 + i * 0.03, -0.12 + i * 0.08 + b, -0.02 + i * 0.03, -0.1 + i * 0.08 + b, '#3a1010', 0.015);
    circ(c, 0.12, -0.24 + b, 0.08, '#b05858', 0.03);
    eyes(c, 0.12, -0.25 + b, 0.04, 0.013, '#ffe040');
    limb(c, 0.2, -0.1 + b, 0.3 + swing * 0.08, 0.1 - swing * 0.1 + b, '#b05050', 0.08);
    circ(c, 0.31 + swing * 0.08, 0.13 - swing * 0.1 + b, 0.07, '#904040', 0.03);
    limb(c, -0.22, -0.08 + b, -0.28, 0.12 + b, '#904040', 0.075);
  };
  M.cultist = (c, a) => {
    const b = bob(a, 2);
    poly(c, [-0.16, 0.37, 0.16, 0.37, 0.08, -0.18 + b, -0.08, -0.18 + b], '#6a2464', 0.035);
    poly(c, [-0.04, 0.37, 0.04, 0.37, 0.02, -0.1 + b, -0.02, -0.1 + b], '#a04898', 0);
    c.beginPath(); c.moveTo(-0.11, -0.16 + b); c.quadraticCurveTo(0, -0.46 + b, 0.11, -0.16 + b); c.closePath(); fs(c, '#5a1c58', 0.03);
    ell(c, 0.02, -0.2 + b, 0.06, 0.06, '#100410', 0);
    eyes(c, 0.0, -0.21 + b, 0.05, 0.014, '#ff70f0');
    ln(c, 0.18, -0.3 + b, 0.18, 0.36, OL, 0.04); ln(c, 0.18, -0.3 + b, 0.18, 0.36, '#4a2a1a', 0.022);
    const fl = 0.05 + Math.sin(a.t * 12) * 0.01;
    glow(c, 0.18, -0.36 + b, 0.15, '#ff9a50', 0.5);
    poly(c, [0.16, -0.32 + b, 0.2, -0.32 + b, 0.18, -0.32 - fl * 1.6 + b], '#ffd070', 0);
  };
  M.imp = (c, a) => {
    const b = Math.sin(a.t * 6) * 0.03;
    const wf = Math.sin(a.t * 12) * 0.05;
    poly(c, [-0.06, -0.04 + b, -0.24, -0.18 + b - wf, -0.18, 0.02 + b], '#8a2818', 0.02);
    ln(c, -0.08, 0.14 + b, -0.24, 0.24 + b, '#c04020', 0.025); poly(c, [-0.24, 0.24 + b, -0.3, 0.2 + b, -0.27, 0.29 + b], '#c04020', 0.015);
    limb(c, -0.03, 0.15 + b, -0.05, 0.36, '#a03818', 0.04); limb(c, 0.05, 0.15 + b, 0.07, 0.36, '#a03818', 0.04);
    ell(c, 0, 0.06 + b, 0.11, 0.13, '#d85a2a', 0.03);
    circ(c, 0.04, -0.12 + b, 0.09, '#e06a30', 0.03);
    poly(c, [-0.02, -0.18 + b, -0.06, -0.3 + b, 0.02, -0.2 + b], '#3a1a10', 0.015); poly(c, [0.08, -0.19 + b, 0.12, -0.3 + b, 0.11, -0.18 + b], '#3a1a10', 0.015);
    eyes(c, 0.04, -0.13 + b, 0.05, 0.014, '#ffee60');
    glow(c, 0.2, -0.02 + b, 0.16, '#ff8a2a', 0.6);
    circ(c, 0.2, -0.02 + b, 0.04 + Math.sin(a.t * 15) * 0.008, '#ffd060', 0);
    limb(c, 0.08, 0.02 + b, 0.18, -0.01 + b, '#d85a2a', 0.035);
  };
  M.golem = (c, a) => {
    const b = bob(a, 1.5);
    limb(c, -0.1, 0.12, -0.12, 0.37, '#3a2e28', 0.09); limb(c, 0.1, 0.12, 0.12, 0.37, '#3a2e28', 0.09);
    poly(c, [-0.24, -0.18 + b, 0.2, -0.22 + b, 0.26, 0.06 + b, 0.14, 0.16, -0.18, 0.16, -0.28, 0.02 + b], '#4a3a34', 0.04);
    const gl = 0.6 + 0.4 * Math.sin(a.t * 2);
    c.strokeStyle = `rgba(255,${(120 + 60 * gl) | 0},30,${0.7 + 0.3 * gl})`; c.lineWidth = 0.02;
    c.beginPath(); c.moveTo(-0.15, -0.12 + b); c.lineTo(-0.04, -0.02 + b); c.lineTo(-0.1, 0.1); c.moveTo(-0.04, -0.02 + b); c.lineTo(0.12, -0.08 + b); c.lineTo(0.18, 0.04 + b); c.stroke();
    glow(c, 0, 0, 0.32, '#ff6a20', 0.18 * gl);
    poly(c, [0.02, -0.38 + b, 0.16, -0.36 + b, 0.18, -0.22 + b, 0.0, -0.2 + b], '#5a463c', 0.035);
    eyes(c, 0.07, -0.3 + b, 0.06, 0.016, '#ffb040');
    limb(c, 0.22, -0.12 + b, 0.32 + a.atk * 0.1, 0.08 + b, '#4a3a34', 0.1);
    limb(c, -0.24, -0.1 + b, -0.3, 0.1 + b, '#4a3a34', 0.09);
  };
  M.berserker = (c, a) => {
    const b = bob(a, 3), r = a.rage || 0;
    limb(c, -0.05, 0.1, -0.08, 0.37, '#5a3a2a', 0.06); limb(c, 0.06, 0.1, 0.09, 0.37, '#5a3a2a', 0.06);
    poly(c, [-0.14, -0.2 + b, 0.14, -0.2 + b, 0.1, 0.12, -0.1, 0.12], '#c07050', 0.035);
    ln(c, -0.1, -0.12 + b, 0.1, -0.02 + b, '#a01818', 0.025); ln(c, -0.1, -0.02 + b, 0.1, -0.12 + b, '#a01818', 0.025);
    poly(c, [-0.12, 0.06, 0.12, 0.06, 0.13, 0.16, -0.13, 0.16], '#4a3020', 0.025);
    circ(c, 0.02, -0.29 + b, 0.085, '#c88060', 0.03);
    poly(c, [-0.08, -0.32 + b, -0.16, -0.24 + b, -0.12, -0.38 + b, 0.04, -0.4 + b], '#a03010', 0.02);
    eyes(c, 0.03, -0.3 + b, 0.045, 0.014, r ? '#ff2010' : '#ffd040');
    c.save(); c.translate(0.16, -0.08 + b); c.rotate(0.3 + a.atk * 1.5); S.weapon(c, 'axe', 0); c.restore();
    c.save(); c.translate(-0.16, -0.08 + b); c.rotate(-0.5 - a.atk * 0.8); c.scale(-1, 1); S.weapon(c, 'axe', 0); c.restore();
    if (r) glow(c, 0, -0.05, 0.4, '#ff2010', 0.2);
  };
  M.revenant = (c, a) => {
    const f = Math.sin(a.t * 2) * 0.03;
    c.globalAlpha *= 0.85;
    poly(c, [-0.16, 0.3 + f, 0.16, 0.3 + f, 0.1, -0.2 + f, -0.1, -0.2 + f], '#3a7a6a', 0.03);
    c.globalAlpha /= 0.85;
    c.beginPath(); c.moveTo(-0.11, -0.18 + f); c.quadraticCurveTo(0, -0.46 + f, 0.11, -0.18 + f); c.closePath(); fs(c, '#2a5a4e', 0.03);
    ell(c, 0.02, -0.22 + f, 0.055, 0.06, '#081a16', 0);
    eyes(c, 0.0, -0.23 + f, 0.045, 0.013, '#a0ffe0');
    ln(c, 0.16, -0.12 + f, 0.2, 0.04 + f, '#8a7a50', 0.015);
    glow(c, 0.2, 0.08 + f, 0.2, '#80ffd0', 0.45 + 0.15 * Math.sin(a.t * 4));
    poly(c, [0.16, 0.04 + f, 0.24, 0.04 + f, 0.24, 0.13 + f, 0.16, 0.13 + f], '#c0ffe8', 0.02);
  };
  M.yeti = (c, a) => {
    const b = bob(a, 1.5);
    limb(c, -0.1, 0.14, -0.12, 0.37, '#c8d0dc', 0.1); limb(c, 0.1, 0.14, 0.12, 0.37, '#c8d0dc', 0.1);
    ell(c, 0, 0.0 + b, 0.29, 0.26, '#e8eef6', 0.04);
    for (let i = 0; i < 6; i++) ln(c, -0.2 + i * 0.08, -0.15 + b + (i % 2) * 0.05, -0.22 + i * 0.08, -0.05 + b + (i % 2) * 0.05, '#b8c4d4', 0.02);
    ell(c, 0.12, -0.12 + b, 0.1, 0.09, '#5a6a80', 0.03);
    eyes(c, 0.1, -0.14 + b, 0.06, 0.015, '#80d0ff');
    poly(c, [0.06, -0.06 + b, 0.18, -0.06 + b, 0.12, -0.02 + b], '#ffffff', 0.012);
    limb(c, 0.24, -0.06 + b, 0.32, 0.18 - a.atk * 0.2 + b, '#dde4ee', 0.1);
    limb(c, -0.24, -0.06 + b, -0.32, 0.18 - a.atk * 0.2 + b, '#dde4ee', 0.1);
  };
  M.mortar = (c, a) => {
    const b = bob(a, 2);
    limb(c, -0.1, 0.18, -0.13, 0.37, '#6a4a2a', 0.07); limb(c, 0.1, 0.18, 0.13, 0.37, '#6a4a2a', 0.07);
    ell(c, 0, 0.1 + b, 0.22, 0.16, '#a07040', 0.035);
    c.save(); c.translate(-0.06, -0.02 + b); c.rotate(-0.5 - a.atk * 0.3);
    poly(c, [-0.06, 0.04, 0.06, 0.04, 0.08, -0.32, -0.08, -0.32], '#5a5a62', 0.035);
    ell(c, 0, -0.32, 0.08, 0.03, '#202024', 0.02);
    if (a.charging) glow(c, 0, -0.32, 0.18, '#ffa040', 0.5 + 0.3 * Math.sin(a.t * 10));
    c.restore();
    circ(c, 0.14, 0.0 + b, 0.08, '#b88050', 0.03);
    eyes(c, 0.13, -0.01 + b, 0.04, 0.012, '#ffe080');
  };
  M.gargoyle = (c, a, e) => {
    const stone = e && e.statue;
    const body = stone ? '#8a8a92' : '#6a6a78', wing = stone ? '#7a7a82' : '#4a4a5a';
    const f = stone ? 0 : Math.sin(a.t * 6) * 0.06;
    poly(c, [-0.04, -0.12, -0.32, -0.32 - f, -0.26, -0.08, -0.34, 0.02, -0.12, 0.04], wing, 0.03);
    poly(c, [0.04, -0.12, 0.3, -0.34 - f, 0.24, -0.1, 0.3, 0.0, 0.1, 0.04], wing, 0.03);
    limb(c, -0.07, 0.14, -0.12, 0.37, body, 0.06); limb(c, 0.07, 0.14, 0.12, 0.37, body, 0.06);
    ell(c, 0, 0.06, 0.15, 0.17, body, 0.035);
    circ(c, 0.08, -0.16, 0.09, body, 0.03);
    poly(c, [0.03, -0.22, 0.0, -0.32, 0.07, -0.24], body, 0.015); poly(c, [0.12, -0.23, 0.16, -0.33, 0.15, -0.22], body, 0.015);
    if (!stone) eyes(c, 0.07, -0.17, 0.05, 0.015, '#ff3030');
    else { ln(c, 0.05, -0.17, 0.09, -0.17, '#3a3a40', 0.012); ln(c, 0.11, -0.17, 0.15, -0.17, '#3a3a40', 0.012); c.strokeStyle = 'rgba(40,40,46,0.6)'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(-0.05, -0.05); c.lineTo(0.03, 0.05); c.lineTo(-0.02, 0.15); c.stroke(); }
  };
  M.necro = (c, a) => {
    const b = bob(a, 2);
    poly(c, [-0.16, 0.37, 0.16, 0.37, 0.09, -0.18 + b, -0.09, -0.18 + b], '#1a1e3a', 0.035);
    ln(c, -0.12, 0.2, 0.12, 0.2, '#5a6aa0', 0.02);
    c.beginPath(); c.moveTo(-0.11, -0.16 + b); c.quadraticCurveTo(0, -0.46 + b, 0.11, -0.16 + b); c.closePath(); fs(c, '#141830', 0.03);
    circ(c, 0.02, -0.22 + b, 0.06, '#d8d4c4', 0.02);
    circ(c, 0.0, -0.23 + b, 0.014, '#101018', 0); circ(c, 0.04, -0.23 + b, 0.014, '#101018', 0);
    ln(c, 0.18, -0.36 + b, 0.18, 0.36, OL, 0.045); ln(c, 0.18, -0.36 + b, 0.18, 0.36, '#3a2a40', 0.025);
    glow(c, 0.18, -0.42 + b, 0.18, '#6a9aff', 0.5);
    circ(c, 0.18, -0.42 + b, 0.05, '#e0dcd0', 0.02);
    circ(c, 0.17, -0.43 + b, 0.011, '#4080ff', 0); circ(c, 0.195, -0.43 + b, 0.011, '#4080ff', 0);
  };
  M.bonelet = (c, a) => {
    c.save(); c.scale(0.75, 0.75); c.translate(0, 0.12);
    const b = bob(a, 5), bone = '#d6d6d6';
    limb(c, -0.03, 0.08, -0.06, 0.36, bone, 0.03); limb(c, 0.04, 0.08, 0.07, 0.36, bone, 0.03);
    ln(c, 0, -0.15 + b, 0, 0.1, bone, 0.035);
    for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(0, -0.1 + i * 0.06 + b, 0.07, 0.022, 0, 0, Math.PI); c.strokeStyle = bone; c.lineWidth = 0.02; c.stroke(); }
    circ(c, 0.02, -0.24 + b, 0.085, bone, 0.03);
    circ(c, 0.04, -0.25 + b, 0.02, '#1a1010', 0); circ(c, 0.08, -0.25 + b, 0.018, '#1a1010', 0);
    limb(c, 0.02, -0.1 + b, 0.18 + a.atk * 0.08, -0.02 + b, bone, 0.025);
    c.restore();
  };
  M.skeleton = (c, a) => {
    const b = bob(a, 4), bone = '#d8e8dc';
    glow(c, 0, -0.1, 0.42, '#60f0a0', 0.18);
    limb(c, -0.04, 0.1, -0.07, 0.36, bone, 0.032); limb(c, 0.05, 0.1, 0.08, 0.36, bone, 0.032);
    ln(c, 0, -0.18 + b, 0, 0.12, bone, 0.04);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, -0.13 + i * 0.055 + b, 0.085, 0.024, 0, 0, Math.PI); c.strokeStyle = bone; c.lineWidth = 0.022; c.stroke(); }
    circ(c, 0.02, -0.28 + b, 0.095, bone, 0.03);
    glow(c, 0.05, -0.29 + b, 0.08, '#60ff90', 0.8);
    circ(c, 0.045, -0.29 + b, 0.02, '#80ffb0', 0); circ(c, 0.09, -0.29 + b, 0.018, '#80ffb0', 0);
    poly(c, [-0.2, -0.16 + b, -0.08, -0.18 + b, -0.07, 0.04 + b, -0.14, 0.1 + b, -0.21, 0.04 + b], '#5a6a5a', 0.022);
    c.save(); c.translate(0.14, -0.08 + b); c.rotate(-0.4 + a.atk * 2.2); S.weapon(c, 'sword', 0); c.restore();
  };
  M.totem = (c, a) => {
    poly(c, [-0.13, 0.37, 0.13, 0.37, 0.11, -0.36, -0.11, -0.36], '#6a5a3a', 0.035);
    for (let i = 0; i < 3; i++) ln(c, -0.12, -0.2 + i * 0.18, 0.12, -0.2 + i * 0.18, '#3a2e1a', 0.02);
    const gl = 0.5 + 0.5 * Math.sin(a.t * 4);
    glow(c, 0, -0.1, 0.3, '#f4e870', 0.15 + 0.2 * gl);
    eyes(c, -0.05, -0.28, 0.1, 0.02, '#f8f080');
    poly(c, [-0.03, -0.12, 0.04, -0.12, -0.01, -0.02, 0.04, -0.02, -0.04, 0.12, -0.01, 0.0, -0.05, 0.0], `rgba(248,236,128,${0.6 + 0.4 * gl})`, 0);
    poly(c, [-0.16, -0.36, 0.16, -0.36, 0.0, -0.48], '#8a7a4a', 0.03);
  };
  M.stalker = (c, a) => {
    const f = Math.sin(a.t * 4) * 0.02;
    glow(c, 0, 0, 0.36, '#5a2a8a', 0.3);
    c.globalAlpha *= 0.9;
    c.beginPath(); c.moveTo(-0.1, -0.3 + f); c.quadraticCurveTo(0.04, -0.44 + f, 0.12, -0.28 + f); c.lineTo(0.14, 0.2);
    for (let i = 0; i < 5; i++) c.lineTo(0.12 - i * 0.065, 0.36 - (i % 2) * 0.08 + Math.sin(a.t * 7 + i) * 0.02);
    c.lineTo(-0.14, 0.1); c.closePath(); fs(c, '#2a1a3a', 0.03);
    c.globalAlpha /= 0.9;
    eyes(c, 0.02, -0.24 + f, 0.06, 0.016, '#c080ff');
    c.save(); c.translate(0.16, 0.0); c.rotate(0.9 + a.atk * 1.2); S.weapon(c, 'dagger', 0); c.restore();
    c.save(); c.translate(-0.15, 0.02); c.rotate(-0.6); S.weapon(c, 'dagger', 0); c.restore();
  };
  M.caller = (c, a) => {
    const b = bob(a, 2);
    poly(c, [-0.15, 0.37, 0.15, 0.37, 0.08, -0.18 + b, -0.08, -0.18 + b], '#3a3a6a', 0.035);
    ln(c, -0.12, 0.25, 0.12, 0.25, '#e8d060', 0.02);
    c.beginPath(); c.moveTo(-0.11, -0.16 + b); c.quadraticCurveTo(0, -0.44 + b, 0.11, -0.16 + b); c.closePath(); fs(c, '#2a2a58', 0.03);
    ell(c, 0.02, -0.2 + b, 0.055, 0.06, '#0a0a18', 0);
    eyes(c, 0.0, -0.21 + b, 0.045, 0.014, '#fff070');
    ln(c, 0.18, -0.4 + b, 0.18, 0.36, OL, 0.045); ln(c, 0.18, -0.4 + b, 0.18, 0.36, '#8a7a50', 0.025);
    poly(c, [0.15, -0.4 + b, 0.21, -0.4 + b, 0.18, -0.52 + b], '#e8d060', 0.02);
    glow(c, 0.18, -0.46 + b, 0.2, '#fff070', 0.3 + 0.3 * Math.abs(Math.sin(a.t * 7)));
    if (Math.random() < 0.15) ln(c, 0.18, -0.5 + b, 0.18 + (Math.random() - 0.5) * 0.2, -0.62 + b, '#fff8c0', 0.012);
  };
  M.magnet = (c, a) => {
    const b = bob(a, 1.5);
    limb(c, -0.1, 0.12, -0.12, 0.37, '#4a5468', 0.09); limb(c, 0.1, 0.12, 0.12, 0.37, '#4a5468', 0.09);
    poly(c, [-0.22, -0.2 + b, 0.22, -0.2 + b, 0.24, 0.14, -0.24, 0.14], '#6a7890', 0.04);
    for (const [x, y] of [[-0.18, -0.16], [0.18, -0.16], [-0.2, 0.1], [0.2, 0.1]]) circ(c, x, y + b, 0.018, '#c0c8d8', 0);
    c.beginPath(); c.arc(0.02, -0.02 + b, 0.11, Math.PI * 0.15, Math.PI * 1.85); c.strokeStyle = OL; c.lineWidth = 0.09; c.stroke();
    c.strokeStyle = '#c03030'; c.lineWidth = 0.06; c.stroke();
    ln(c, 0.1, -0.07 + b, 0.14, -0.07 + b, '#e8e8f0', 0.06); ln(c, 0.1, 0.03 + b, 0.14, 0.03 + b, '#e8e8f0', 0.06);
    if (a.charging) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0.1, -0.02, 0.4, '#a0b8ff', 0.2 + 0.15 * Math.sin(a.t * 8)); c.restore(); }
    poly(c, [-0.08, -0.36 + b, 0.1, -0.36 + b, 0.1, -0.2 + b, -0.08, -0.2 + b], '#5a6478', 0.035);
    ln(c, -0.04, -0.28 + b, 0.08, -0.28 + b, '#80d0ff', 0.025);
  };
  M.jailer = (c, a) => {
    const b = bob(a, 2);
    limb(c, -0.08, 0.12, -0.1, 0.37, '#4a3a2a', 0.07); limb(c, 0.08, 0.12, 0.1, 0.37, '#4a3a2a', 0.07);
    ell(c, 0, -0.02 + b, 0.22, 0.22, '#7a5a3a', 0.04);
    c.beginPath(); c.moveTo(-0.12, -0.18 + b); c.quadraticCurveTo(0.02, -0.5 + b, 0.15, -0.18 + b); c.closePath(); fs(c, '#3a2a1a', 0.03);
    eyes(c, 0.03, -0.24 + b, 0.05, 0.014, '#ffb040');
    for (let i = 0; i < 6; i++) { const ang = a.t * 2 + i; circ(c, 0.22 + Math.cos(ang) * 0.06, 0.06 + Math.sin(ang) * 0.08 + b, 0.025, null, 0); c.strokeStyle = '#a8a8b0'; c.lineWidth = 0.015; c.stroke(); }
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-0.14 + i * 0.09, 0.08 + b, 0.03, 0.02, 0.5, 0, TAU); c.strokeStyle = '#9a9aa4'; c.lineWidth = 0.015; c.stroke(); }
  };
  M.host = (c, a) => {
    const p = 1 + Math.sin(a.t * 2) * 0.04;
    for (const [x, y, r, col] of [[-0.14, 0.18, 0.16, '#7a4a98'], [0.12, 0.2, 0.14, '#8a5aa8'], [0, 0.04, 0.2 * p, '#9a68b8']]) ell(c, x, y, r, r * 0.85, col, 0.035);
    for (const [x, y] of [[-0.08, -0.02], [0.06, 0.0], [-0.02, 0.1], [0.1, 0.14], [-0.16, 0.16]]) {
      circ(c, x, y, 0.025, '#3a1a4a', 0.012);
      glow(c, x, y, 0.06, '#e0a0ff', 0.4 + 0.3 * Math.sin(a.t * 3 + x * 20));
    }
  };
  M.voidwalker = (c, a) => {
    const f = Math.sin(a.t * 2.5) * 0.04;
    glow(c, 0, -0.05 + f, 0.38, '#8040ff', 0.3);
    for (let i = 0; i < 5; i++) {
      const bx = -0.14 + i * 0.07;
      c.beginPath(); c.moveTo(bx, 0.02 + f);
      c.quadraticCurveTo(bx + Math.sin(a.t * 4 + i) * 0.08, 0.2, bx + Math.sin(a.t * 3 + i * 2) * 0.06, 0.36);
      c.strokeStyle = OL; c.lineWidth = 0.05; c.stroke(); c.strokeStyle = '#5a2a8a'; c.lineWidth = 0.03; c.stroke();
    }
    circ(c, 0, -0.08 + f, 0.17, '#3a1a5a', 0.035);
    circ(c, 0.04, -0.08 + f, 0.1, '#e8d8ff', 0.02);
    circ(c, 0.07, -0.08 + f, 0.05, '#a040ff', 0);
    circ(c, 0.08, -0.08 + f, 0.022, '#100018', 0);
  };
  // bosses
  M.regent = (c, a) => {
    const b = bob(a, 1.5), bone = '#ece2c4';
    c.beginPath(); c.moveTo(-0.08, -0.24 + b); c.quadraticCurveTo(-0.38, 0.0, -0.3, 0.38); c.lineTo(0.18, 0.38); c.closePath(); fs(c, '#6a1828', 0.035);
    poly(c, [-0.18, 0.38, 0.2, 0.38, 0.14, -0.2 + b, -0.14, -0.2 + b], '#4a1a3a', 0.035);
    ln(c, -0.16, 0.3, 0.18, 0.3, '#d8b050', 0.03);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, -0.12 + i * 0.06 + b, 0.1, 0.025, 0, 0, Math.PI); c.strokeStyle = bone; c.lineWidth = 0.025; c.stroke(); }
    circ(c, 0.02, -0.3 + b, 0.12, bone, 0.035);
    circ(c, 0.0, -0.31 + b, 0.03, '#1a0a0a', 0); circ(c, 0.07, -0.31 + b, 0.028, '#1a0a0a', 0);
    eyes(c, 0.0, -0.31 + b, 0.07, 0.012, '#ff3020');
    poly(c, [-0.1, -0.4 + b, 0.14, -0.4 + b, 0.15, -0.5 + b, 0.1, -0.44 + b, 0.06, -0.54 + b, 0.02, -0.44 + b, -0.03, -0.54 + b, -0.06, -0.44 + b, -0.11, -0.5 + b], '#e8c040', 0.025);
    circ(c, 0.02, -0.46 + b, 0.018, '#ff3060', 0);
    ln(c, 0.24, -0.4 + b, 0.24 + a.atk * 0.06, 0.38, OL, 0.05); ln(c, 0.24, -0.4 + b, 0.24 + a.atk * 0.06, 0.38, '#c8a040', 0.03);
    glow(c, 0.24, -0.44 + b, 0.16, '#ff5070', 0.5); circ(c, 0.24, -0.44 + b, 0.04, '#ff5070', 0.02);
  };
  M.eye = (c, a, e, st) => {
    const f = Math.sin(a.t * 1.5) * 0.04;
    for (let i = 0; i < 6; i++) {
      const bx = -0.2 + i * 0.08;
      c.beginPath(); c.moveTo(bx, 0.1 + f);
      c.quadraticCurveTo(bx + Math.sin(a.t * 3 + i) * 0.1, 0.26, bx + Math.sin(a.t * 2 + i * 1.7) * 0.1, 0.42);
      c.strokeStyle = OL; c.lineWidth = 0.06; c.stroke(); c.strokeStyle = '#7a2030'; c.lineWidth = 0.04; c.stroke();
    }
    glow(c, 0, -0.05 + f, 0.5, '#ff3050', 0.25);
    circ(c, 0, -0.05 + f, 0.28, '#e8d8d0', 0.04);
    c.strokeStyle = 'rgba(180,30,40,0.6)'; c.lineWidth = 0.012;
    for (let i = 0; i < 7; i++) { const ang = i * 0.9; c.beginPath(); c.moveTo(Math.cos(ang) * 0.27, -0.05 + f + Math.sin(ang) * 0.27); c.quadraticCurveTo(Math.cos(ang + 0.3) * 0.18, -0.05 + f + Math.sin(ang + 0.3) * 0.18, Math.cos(ang) * 0.12, -0.05 + f + Math.sin(ang) * 0.12); c.stroke(); }
    let lx = 0.06, ly = 0;
    if (st) { const P = G.P(st); const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1; lx = dx / d * 0.08 * (a.flip ? -1 : 1); ly = dy / d * 0.08; }
    circ(c, lx, -0.05 + f + ly, 0.13, '#c81830', 0.025);
    circ(c, lx, -0.05 + f + ly, 0.06, '#100008', 0);
    circ(c, lx - 0.03, -0.09 + f + ly, 0.02, '#ffffff', 0);
  };
  M.mother = (c, a) => {
    const w = Math.sin(a.t * 2) * 0.04;
    c.globalAlpha *= 0.92;
    c.beginPath(); c.moveTo(-0.44 * (1 + w), 0.4);
    c.quadraticCurveTo(-0.46, -0.3 - w, 0, -0.4 + w); c.quadraticCurveTo(0.46, -0.3 - w, 0.44 * (1 + w), 0.4); c.closePath();
    fs(c, '#3a9a6a', 0.04);
    c.globalAlpha /= 0.92;
    for (const [x, y, r] of [[-0.18, 0.16, 0.08], [0.16, 0.2, 0.06], [-0.02, 0.26, 0.07]]) { circ(c, x + Math.sin(a.t + x * 9) * 0.02, y, r, '#6ad6a6', 0.02); circ(c, x + 0.02, y - 0.01, r * 0.25, '#103020', 0); }
    for (let i = 0; i < 5; i++) circ(c, -0.2 + i * 0.1, -0.32 + Math.sin(a.t * 3 + i) * 0.03 - (i === 2 ? 0.06 : 0), 0.04, '#9af0c8', 0.02);
    eyes(c, -0.08, -0.1, 0.18, 0.035, '#f0ff80');
    c.beginPath(); c.arc(0.01, 0.02, 0.1, 0.2, Math.PI - 0.2); c.strokeStyle = '#103020'; c.lineWidth = 0.03; c.stroke();
  };
  M.colossus = (c, a) => {
    const b = bob(a, 1.2), gl = 0.6 + 0.4 * Math.sin(a.t * 2);
    limb(c, -0.14, 0.16, -0.18, 0.42, '#2e2420', 0.13); limb(c, 0.14, 0.16, 0.18, 0.42, '#2e2420', 0.13);
    poly(c, [-0.34, -0.26 + b, 0.3, -0.3 + b, 0.38, 0.1 + b, 0.2, 0.22, -0.24, 0.22, -0.4, 0.04 + b], '#3a2c26', 0.045);
    c.strokeStyle = `rgba(255,${(120 + 80 * gl) | 0},30,0.9)`; c.lineWidth = 0.03;
    c.beginPath(); c.moveTo(-0.24, -0.18 + b); c.lineTo(-0.06, 0.0 + b); c.lineTo(-0.16, 0.16); c.moveTo(-0.06, 0.0 + b); c.lineTo(0.18, -0.12 + b); c.lineTo(0.26, 0.08 + b); c.moveTo(0.0, -0.26 + b); c.lineTo(-0.06, 0.0 + b); c.stroke();
    glow(c, -0.06, 0, 0.5, '#ff6a20', 0.2 * gl);
    poly(c, [-0.06, -0.52 + b, 0.18, -0.5 + b, 0.2, -0.3 + b, -0.06, -0.28 + b], '#4a3a32', 0.04);
    eyes(c, 0.02, -0.42 + b, 0.1, 0.025, '#ffc040');
    limb(c, 0.32, -0.18 + b, 0.44 + a.atk * 0.1, 0.12 + b, '#3a2c26', 0.15);
    limb(c, -0.36, -0.16 + b, -0.44, 0.12 + b, '#3a2c26', 0.14);
    circ(c, 0.45 + a.atk * 0.1, 0.16 + b, 0.08, '#4a3a32', 0.035);
  };
  M.tempest = (c, a) => {
    const b = bob(a, 1.5);
    c.save(); c.globalCompositeOperation = 'lighter';
    c.beginPath(); c.arc(0.02, -0.34 + b, 0.2, 0, TAU); c.strokeStyle = `rgba(255,240,120,${0.5 + 0.3 * Math.sin(a.t * 6)})`; c.lineWidth = 0.02; c.stroke();
    glow(c, 0.02, -0.34 + b, 0.3, '#fff070', 0.25);
    c.restore();
    limb(c, -0.1, 0.14, -0.12, 0.42, '#4a4a5a', 0.09); limb(c, 0.1, 0.14, 0.12, 0.42, '#4a4a5a', 0.09);
    poly(c, [-0.24, -0.22 + b, 0.24, -0.22 + b, 0.2, 0.18, -0.2, 0.18], '#6a6a80', 0.04);
    poly(c, [-0.18, -0.2 + b, 0.18, -0.2 + b, 0.14, 0.0 + b, -0.14, 0.0 + b], '#b8a050', 0.025);
    poly(c, [-0.09, -0.46 + b, 0.13, -0.46 + b, 0.13, -0.24 + b, -0.09, -0.24 + b], '#5a5a70', 0.035);
    ln(c, -0.06, -0.36 + b, 0.13, -0.36 + b, '#fff070', 0.03);
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(0.3, -0.1 + i * 0.07 + b, 0.03, 0.02, 0.3, 0, TAU); c.strokeStyle = '#a8a8b8'; c.lineWidth = 0.015; c.stroke(); }
    if (Math.random() < 0.2) ln(c, 0.02, -0.55 + b, 0.02 + (Math.random() - 0.5) * 0.3, -0.75 + b, '#fff8c0', 0.015);
  };
  // allies
  M.captive = (c, a) => S.hero(c, a, { cloak: '#2a6a3a', weapon: 'sword', wRar: 0, armor: 'leather', aRar: 0, amulet: null });
  M.decoy = (c, a, e, st) => {
    c.save(); c.globalAlpha *= 0.55 + 0.2 * Math.sin(a.t * 6);
    S.hero(c, a, st ? S.heroLook(st) : { weapon: 'sword', armor: 'robe' }, { alpha: 1, cloak: '#6ab0ff', body: '#4a80c0', weapon: true });
    c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 0.45, '#80c0ff', 0.25); c.restore();
  };

  // ================================================================ objects & NPCs (unit space, base at y≈0.38)
  const O = S.O = {};
  function barrelBody(c, body, hoop, sym, a) {
    ell(c, 0, 0.36, 0.22, 0.06, 'rgba(0,0,0,0.35)', 0);
    c.beginPath(); c.moveTo(-0.2, -0.26); c.quadraticCurveTo(-0.26, 0.04, -0.2, 0.34); c.lineTo(0.2, 0.34); c.quadraticCurveTo(0.26, 0.04, 0.2, -0.26); c.closePath(); fs(c, body, 0.035);
    for (let i = -2; i <= 2; i++) ln(c, i * 0.075, -0.24, i * 0.08, 0.32, 'rgba(0,0,0,0.25)', 0.012);
    ell(c, 0, -0.26, 0.2, 0.06, shadeHex(body, 1.25), 0.03);
    for (const y of [-0.15, 0.22]) { c.beginPath(); c.moveTo(-0.235, y); c.quadraticCurveTo(0, y + 0.04, 0.235, y); c.strokeStyle = OL; c.lineWidth = 0.05; c.stroke(); c.strokeStyle = hoop; c.lineWidth = 0.03; c.stroke(); }
    sym(c, a);
  }
  O.barrel = (c, a) => barrelBody(c, '#8a4a22', '#5a5a64', (c2) => { poly(c2, [0, -0.08, 0.09, 0.1, -0.09, 0.1], '#f0c040', 0.02); ln(c2, 0, -0.03, 0, 0.04, '#301000', 0.02); circ(c2, 0, 0.07, 0.01, '#301000', 0); }, a);
  O.gasBarrel = (c, a) => barrelBody(c, '#4a6a28', '#3a3a40', (c2) => { circ(c2, 0, 0.03, 0.08, '#c8f060', 0.02); for (let i = 0; i < 3; i++) { const g2 = i * 2.1; circ(c2, Math.cos(g2) * 0.04, 0.03 + Math.sin(g2) * 0.04, 0.025, '#2a3a10', 0); } if (Math.random() < 0.03) R0().parts.push({ x: a.ex + (Math.random() - 0.5) * 0.2, y: a.ey - 0.3, vx: 0, vy: -0.3, life: 1, max: 1, c: '#a8e848', s: 0.05 }); }, a);
  O.frostBarrel = (c, a) => barrelBody(c, '#2a5a80', '#c0d8e8', (c2) => { for (let i = 0; i < 3; i++) { const g2 = i * Math.PI / 3; ln(c2, Math.cos(g2) * 0.09, 0.03 + Math.sin(g2) * 0.09, -Math.cos(g2) * 0.09, 0.03 - Math.sin(g2) * 0.09, '#e8f8ff', 0.02); } }, a);
  const R0 = () => G.R;
  O.sporePod = (c, a) => {
    const p = 1 + Math.sin(a.t * 3) * 0.05;
    ell(c, 0, 0.36, 0.2, 0.05, 'rgba(0,0,0,0.35)', 0);
    for (const [x, r] of [[-0.12, 0.05], [0.12, 0.05]]) limb(c, x, 0.34, x * 0.5, 0.15, '#5a3a70', r);
    c.beginPath(); c.moveTo(0, 0.32); c.bezierCurveTo(-0.3 * p, 0.25, -0.26 * p, -0.28 * p, 0, -0.3 * p); c.bezierCurveTo(0.26 * p, -0.28 * p, 0.3 * p, 0.25, 0, 0.32); fs(c, '#8a50b8', 0.035);
    for (const [x, y] of [[-0.08, -0.05], [0.07, 0.06], [0.0, -0.18], [-0.1, 0.14], [0.11, -0.12]]) { glow(c, x * p, y * p, 0.07, '#e8b0ff', 0.5 + 0.3 * Math.sin(a.t * 4 + x * 30)); circ(c, x * p, y * p, 0.02, '#f8e0ff', 0); }
  };
  O.brazier = (c, a) => {
    ell(c, 0, 0.36, 0.2, 0.05, 'rgba(0,0,0,0.35)', 0);
    for (const s of [-1, 1]) limb(c, 0, 0.05, s * 0.14, 0.36, '#3a3a40', 0.035);
    limb(c, 0, 0.05, 0, 0.36, '#3a3a40', 0.035);
    c.beginPath(); c.moveTo(-0.22, -0.06); c.quadraticCurveTo(0, 0.18, 0.22, -0.06); c.closePath(); fs(c, '#5a4a3a', 0.035);
    ell(c, 0, -0.06, 0.22, 0.05, '#2a1a10', 0.03);
    for (let i = 0; i < 3; i++) {
      const fh = 0.22 + Math.sin(a.t * 10 + i * 2) * 0.05, fx = -0.1 + i * 0.1;
      c.beginPath(); c.moveTo(fx - 0.07, -0.06); c.quadraticCurveTo(fx, -0.06 - fh * 1.8, fx + 0.07, -0.06); fs(c, i === 1 ? '#ffd060' : '#ff7a2a', 0);
    }
    glow(c, 0, -0.2, 0.3, '#ff9040', 0.35);
  };
  O.boulder = (c) => {
    ell(c, 0, 0.36, 0.3, 0.07, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.28, 0.2, -0.3, -0.06, -0.14, -0.28, 0.12, -0.3, 0.3, -0.1, 0.3, 0.2, 0.12, 0.34, -0.14, 0.34], '#8a7c68', 0.04);
    poly(c, [-0.14, -0.28, 0.12, -0.3, 0.04, -0.08, -0.18, -0.04], '#a89880', 0);
    poly(c, [0.3, -0.1, 0.3, 0.2, 0.12, 0.34, 0.08, 0.06], '#6a5c4a', 0);
    ln(c, -0.12, 0.08, 0.02, 0.18, 'rgba(0,0,0,0.35)', 0.015);
    for (const [x, y] of [[-0.2, 0.0], [0.18, 0.1], [-0.05, 0.25]]) circ(c, x, y, 0.025, '#5a8040', 0);
  };
  O.tesla = (c, a, e) => {
    const on = !(e && e.cd);
    ell(c, 0, 0.36, 0.2, 0.05, 'rgba(0,0,0,0.35)', 0);
    poly(c, [-0.16, 0.36, 0.16, 0.36, 0.1, 0.22, -0.1, 0.22], '#4a4a52', 0.03);
    poly(c, [-0.06, 0.22, 0.06, 0.22, 0.04, -0.24, -0.04, -0.24], '#8a6a30', 0.03);
    for (let i = 0; i < 5; i++) ell(c, 0, 0.15 - i * 0.08, 0.12 - i * 0.012, 0.025, '#c89a40', 0.02);
    if (on) glow(c, 0, -0.32, 0.25, '#fff070', 0.45 + 0.25 * Math.sin(a.t * 9));
    circ(c, 0, -0.32, 0.08, on ? '#fff4a0' : '#6a6050', 0.03);
    if (on && Math.random() < 0.25) { c.beginPath(); c.moveTo(0, -0.32); let x = 0, y = -0.32; for (let i = 0; i < 4; i++) { x += (Math.random() - 0.5) * 0.12; y -= 0.06; c.lineTo(x, y); } c.strokeStyle = '#fffbd0'; c.lineWidth = 0.012; c.stroke(); }
  };
  O.bell = (c, a, e) => {
    const sw = e && e.used ? 0 : Math.sin(a.t * 1.5) * 0.06;
    ell(c, 0, 0.36, 0.28, 0.06, 'rgba(0,0,0,0.35)', 0);
    limb(c, -0.26, 0.36, -0.22, -0.36, '#5a3a20', 0.05); limb(c, 0.26, 0.36, 0.22, -0.36, '#5a3a20', 0.05);
    limb(c, -0.26, -0.34, 0.26, -0.34, '#6a4a28', 0.06);
    c.save(); c.translate(0, -0.3); c.rotate(sw);
    ln(c, 0, 0, 0, 0.06, '#3a3a40', 0.03);
    c.beginPath(); c.moveTo(-0.17, 0.4); c.quadraticCurveTo(-0.15, 0.06, 0, 0.06); c.quadraticCurveTo(0.15, 0.06, 0.17, 0.4); c.closePath(); fs(c, e && e.used ? '#6a5a40' : '#b8902e', 0.035);
    ln(c, -0.16, 0.34, 0.16, 0.34, '#e8c060', 0.02); ln(c, -0.1, 0.16, 0.1, 0.16, 'rgba(255,240,200,0.4)', 0.015);
    circ(c, 0, 0.44, 0.035, '#5a4a30', 0.02);
    c.restore();
  };
  O.cage = (c, a) => {
    ell(c, 0, 0.36, 0.28, 0.06, 'rgba(0,0,0,0.4)', 0);
    c.save(); c.translate(0, 0.02); c.scale(0.8, 0.8); M.captive(c, Object.assign({}, a, { atk: 0 })); c.restore();
    poly(c, [-0.28, 0.36, 0.28, 0.36, 0.28, 0.3, -0.28, 0.3], '#3a3a42', 0.03);
    c.beginPath(); c.moveTo(-0.28, -0.3); c.quadraticCurveTo(0, -0.5, 0.28, -0.3); c.lineTo(0.28, -0.26); c.lineTo(-0.28, -0.26); c.closePath(); fs(c, '#3a3a42', 0.03);
    for (let i = 0; i < 6; i++) { const x = -0.26 + i * 0.104; ln(c, x, -0.28, x, 0.32, OL, 0.035); ln(c, x, -0.28, x, 0.32, '#7a7a86', 0.02); }
    poly(c, [0.06, 0.0, 0.14, 0.0, 0.14, 0.1, 0.06, 0.1], '#b89040', 0.02);
  };
  O.fountain = (c, a, e) => {
    const used = e && e.used;
    ell(c, 0, 0.36, 0.34, 0.07, 'rgba(0,0,0,0.4)', 0);
    c.beginPath(); c.moveTo(-0.34, 0.12); c.lineTo(-0.3, 0.34); c.lineTo(0.3, 0.34); c.lineTo(0.34, 0.12); c.closePath(); fs(c, '#6a7280', 0.035);
    ell(c, 0, 0.12, 0.34, 0.09, '#8a929e', 0.035);
    ell(c, 0, 0.12, 0.28, 0.065, used ? '#2a3440' : '#3a90d8', 0);
    poly(c, [-0.05, 0.1, 0.05, 0.1, 0.04, -0.22, -0.04, -0.22], '#7a828e', 0.03);
    ell(c, 0, -0.22, 0.1, 0.035, '#8a929e', 0.025);
    if (!used) {
      for (let i = 0; i < 4; i++) { const ang = i * Math.PI / 2 + 0.6, p = (a.t * 0.8 + i * 0.25) % 1; c.beginPath(); c.moveTo(0, -0.24); c.quadraticCurveTo(Math.cos(ang) * 0.12, -0.4, Math.cos(ang) * 0.22 * p, -0.24 + p * 0.34); c.strokeStyle = 'rgba(160,220,255,0.7)'; c.lineWidth = 0.02; c.stroke(); }
      glow(c, 0, 0.1, 0.35, '#80c8ff', 0.3);
    }
  };
  O.chest = (c, a) => {
    ell(c, 0, 0.36, 0.32, 0.07, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.3, -0.02, 0.3, -0.02, 0.3, 0.34, -0.3, 0.34], '#6a4018', 0.035);
    c.beginPath(); c.moveTo(-0.3, -0.02); c.quadraticCurveTo(0, -0.3, 0.3, -0.02); c.closePath(); fs(c, '#82521e', 0.035);
    for (const x of [-0.22, 0.22]) { ln(c, x, -0.14 + Math.abs(x) * 0.4, x, 0.34, OL, 0.06); ln(c, x, -0.14 + Math.abs(x) * 0.4, x, 0.34, '#d8a838', 0.035); }
    ln(c, -0.3, -0.02, 0.3, -0.02, '#d8a838', 0.03);
    poly(c, [-0.06, -0.06, 0.06, -0.06, 0.06, 0.1, -0.06, 0.1], '#e8c050', 0.025);
    circ(c, 0, 0.03, 0.018, '#3a2008', 0);
    glow(c, 0, 0.0, 0.4, '#ffd060', 0.12 + 0.06 * Math.sin(a.t * 3));
  };
  O.shrine = (c, a, e) => {
    const used = e && e.used, f = Math.sin(a.t * 2) * 0.03;
    ell(c, 0, 0.36, 0.3, 0.07, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.26, 0.36, 0.26, 0.36, 0.2, 0.18, -0.2, 0.18], '#5a6070', 0.035);
    poly(c, [-0.14, 0.18, 0.14, 0.18, 0.1, 0.04, -0.1, 0.04], '#6a7080', 0.03);
    for (let i = 0; i < 3; i++) ln(c, -0.18 + i * 0.18, 0.28, -0.14 + i * 0.18, 0.28, '#9ae4ff', 0.015);
    if (!used) {
      glow(c, 0, -0.2 + f, 0.36, '#9ae4ff', 0.45);
      poly(c, [0, -0.42 + f, 0.1, -0.2 + f, 0, -0.02 + f, -0.1, -0.2 + f], '#bff0ff', 0.03);
      poly(c, [0, -0.42 + f, 0.03, -0.2 + f, 0, -0.02 + f], 'rgba(255,255,255,0.5)', 0);
    }
  };
  O.merchant = (c, a) => {
    const b = Math.sin(a.t * 1.8) * 0.012;
    ell(c, 0, 0.37, 0.26, 0.06, 'rgba(0,0,0,0.4)', 0);
    // backpack
    poly(c, [-0.3, -0.2 + b, -0.06, -0.24 + b, -0.06, 0.22, -0.32, 0.2], '#6a4a2a', 0.035);
    for (let i = 0; i < 3; i++) ln(c, -0.3, -0.1 + i * 0.1 + b, -0.08, -0.12 + i * 0.1 + b, '#3a2414', 0.015);
    circ(c, -0.2, -0.3 + b, 0.07, '#8a3a2a', 0.025); ln(c, -0.26, -0.26 + b, -0.3, -0.36 + b, '#c8a060', 0.02);
    // robe
    poly(c, [-0.14, 0.36, 0.16, 0.36, 0.1, -0.18 + b, -0.08, -0.18 + b], '#7a5a2a', 0.035);
    ln(c, -0.12, 0.08, 0.14, 0.08, '#c89a40', 0.03);
    c.beginPath(); c.moveTo(-0.11, -0.14 + b); c.quadraticCurveTo(0.01, -0.46 + b, 0.13, -0.14 + b); c.closePath(); fs(c, '#5a3e1e', 0.03);
    ell(c, 0.04, -0.2 + b, 0.06, 0.06, '#c89a78', 0);
    circ(c, 0.03, -0.21 + b, 0.012, '#201008', 0); circ(c, 0.07, -0.21 + b, 0.012, '#201008', 0);
    poly(c, [0.0, -0.16 + b, 0.08, -0.16 + b, 0.04, -0.08 + b], '#e8e0d0', 0);
    // lantern
    ln(c, 0.18, -0.1 + b, 0.2, 0.04 + b, '#5a4a30', 0.015);
    glow(c, 0.2, 0.1 + b, 0.25, '#ffc060', 0.5);
    poly(c, [0.16, 0.04 + b, 0.24, 0.04 + b, 0.24, 0.15 + b, 0.16, 0.15 + b], '#ffe0a0', 0.02);
    // coin
    if (Math.sin(a.t) > 0.6) { circ(c, 0.12, -0.02 + b, 0.025, '#f2d256', 0.012); }
  };
  // events
  const EV = O.ev = {};
  EV.adventurer = (c, a) => {
    ell(c, 0, 0.34, 0.32, 0.06, 'rgba(0,0,0,0.4)', 0);
    ell(c, 0.06, 0.32, 0.14, 0.04, 'rgba(120,10,10,0.7)', 0);
    c.save(); c.translate(-0.05, 0.1); c.rotate(-0.5); c.scale(0.85, 0.85); S.hero(c, { t: 0, step: 0, atk: 0 }, { cloak: '#3a4a6a', weapon: 'sword', wRar: 0, armor: 'mail', aRar: 0, amulet: null }); c.restore();
    if (Math.sin(a.t * 1.2) > 0.3) R0().texts.length < 60 && Math.random() < 0.01 && 0;
  };
  EV.statue = (c, a) => {
    ell(c, 0, 0.36, 0.26, 0.06, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.2, 0.36, 0.2, 0.36, 0.16, 0.26, -0.16, 0.26], '#7a7a80', 0.03);
    poly(c, [-0.12, 0.26, 0.12, 0.26, 0.09, -0.14, -0.09, -0.14], '#9a9aa2', 0.035);
    circ(c, 0, -0.24, 0.1, '#a8a8b0', 0.035);
    limb(c, -0.1, -0.08, -0.04, 0.04, '#9a9aa2', 0.05); limb(c, 0.1, -0.08, 0.04, 0.04, '#9a9aa2', 0.05);
    c.beginPath(); c.ellipse(0, 0.04, 0.1, 0.05, 0, 0, Math.PI); c.closePath(); fs(c, '#8a8a92', 0.03);
    glow(c, 0, 0.02, 0.2, '#f2d256', 0.2 + 0.1 * Math.sin(a.t * 2));
  };
  EV.fountain = (c, a) => {
    ell(c, 0, 0.36, 0.34, 0.07, 'rgba(0,0,0,0.4)', 0);
    c.beginPath(); c.moveTo(-0.34, 0.1); c.lineTo(-0.3, 0.34); c.lineTo(0.3, 0.34); c.lineTo(0.34, 0.1); c.closePath(); fs(c, '#4a3a40', 0.035);
    ell(c, 0, 0.1, 0.34, 0.09, '#5a4a50', 0.035);
    ell(c, 0, 0.1 + Math.sin(a.t * 3) * 0.005, 0.28, 0.065, '#a01828', 0);
    for (let i = 0; i < 3; i++) { const p = (a.t * 0.7 + i / 3) % 1; circ(c, -0.12 + i * 0.12, 0.1 - p * 0.2, 0.02 * (1 - p), '#ff3040', 0); }
    glow(c, 0, 0.06, 0.4, '#ff2030', 0.25);
    for (const s of [-1, 1]) { poly(c, [s * 0.3, 0.1, s * 0.36, -0.2, s * 0.26, 0.06], '#3a2a30', 0.025); }
  };
  EV.cursedChest = (c, a) => {
    glow(c, 0, 0.05, 0.45, '#9040ff', 0.25 + 0.1 * Math.sin(a.t * 2));
    ell(c, 0, 0.36, 0.32, 0.07, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.3, -0.02, 0.3, -0.02, 0.3, 0.34, -0.3, 0.34], '#1e1826', 0.035);
    c.beginPath(); c.moveTo(-0.3, -0.02); c.quadraticCurveTo(0, -0.3, 0.3, -0.02); c.closePath(); fs(c, '#2a2234', 0.035);
    for (const s of [-1, 1]) { ln(c, -0.3, s > 0 ? 0.3 : -0.06, 0.3, s > 0 ? -0.06 : 0.3, OL, 0.05); ln(c, -0.3, s > 0 ? 0.3 : -0.06, 0.3, s > 0 ? -0.06 : 0.3, '#8a8a96', 0.025); }
    circ(c, 0, 0.12, 0.05, '#c060ff', 0.02);
    eyes(c, -0.05, 0.12, 0.1, 0.012, '#e090ff');
  };
  EV.altar = (c, a) => {
    ell(c, 0, 0.36, 0.32, 0.07, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.3, 0.36, 0.3, 0.36, 0.26, 0.04, -0.26, 0.04], '#5a5468', 0.035);
    poly(c, [-0.32, 0.04, 0.32, 0.04, 0.32, -0.04, -0.32, -0.04], '#6a6478', 0.03);
    c.save(); c.translate(0, -0.2); c.rotate(Math.sin(a.t * 0.8) * 0.15);
    poly(c, [-0.09, -0.14, 0.09, -0.14, 0, 0, 0.09, 0.14, -0.09, 0.14, 0, 0], '#d8c8a0', 0.025);
    const p = (a.t * 0.15) % 1;
    poly(c, [-0.06 * (1 - p), -0.12 + p * 0.1, 0.06 * (1 - p), -0.12 + p * 0.1, 0, 0], '#f2d256', 0);
    poly(c, [-0.06 * p, 0.12, 0.06 * p, 0.12, 0, 0.12 - p * 0.1], '#f2d256', 0);
    c.restore();
    glow(c, 0, -0.2, 0.3, '#c8b8ff', 0.25);
  };
  EV.gambler = (c, a) => {
    ell(c, 0, 0.36, 0.3, 0.06, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.28, 0.08, 0.1, 0.08, 0.1, 0.12, -0.28, 0.12], '#5a3a20', 0.03);
    limb(c, -0.24, 0.12, -0.24, 0.36, '#4a2a18', 0.035); limb(c, 0.06, 0.12, 0.06, 0.36, '#4a2a18', 0.035);
    for (const [x, r] of [[-0.18, 0.2], [-0.06, -0.3]]) { c.save(); c.translate(x, 0.04 + Math.sin(a.t * 4 + x * 10) * 0.01); c.rotate(r); poly(c, [-0.035, -0.035, 0.035, -0.035, 0.035, 0.035, -0.035, 0.035], '#f0ece0', 0.015); circ(c, 0, 0, 0.008, '#a01010', 0); c.restore(); }
    c.save(); c.translate(0.18, 0.04); c.scale(0.8, 0.8); M.imp(c, a); c.restore();
  };
  EV.library = (c) => {
    ell(c, 0, 0.36, 0.3, 0.06, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.28, 0.36, 0.28, 0.36, 0.28, -0.4, -0.28, -0.4], '#4a3020', 0.035);
    const cols = ['#7a2a2a', '#2a4a7a', '#5a6a2a', '#6a4a8a', '#8a6a2a', '#2a6a6a'];
    for (let r = 0; r < 3; r++) {
      const y0 = -0.36 + r * 0.24;
      poly(c, [-0.26, y0 + 0.21, 0.26, y0 + 0.21, 0.26, y0 + 0.24, -0.26, y0 + 0.24], '#2a1a10', 0);
      let x = -0.24;
      for (let i = 0; i < 6; i++) { const w = 0.06 + ((r * 7 + i * 3) % 3) * 0.012; const h = 0.15 + ((r + i) % 3) * 0.02; if (!(r === 1 && i === 3)) poly(c, [x, y0 + 0.21, x + w, y0 + 0.21, x + w, y0 + 0.21 - h, x, y0 + 0.21 - h], cols[(r * 2 + i) % 6], 0.012); x += w + 0.01; }
    }
  };
  EV.obelisk = (c, a) => {
    ell(c, 0, 0.36, 0.24, 0.06, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.13, 0.36, 0.13, 0.36, 0.08, -0.38, 0, -0.5, -0.08, -0.38], '#3a3448', 0.035);
    for (let i = 0; i < 5; i++) {
      const y = -0.3 + i * 0.13, gl = 0.5 + 0.5 * Math.sin(a.t * 2 + i);
      glow(c, 0, y, 0.08, '#b080ff', 0.4 * gl);
      ln(c, -0.04, y - 0.03, 0.04, y + 0.03, `rgba(200,160,255,${0.5 + 0.5 * gl})`, 0.018); ln(c, 0.04, y - 0.03, -0.04, y + 0.03, `rgba(200,160,255,${0.5 + 0.5 * gl})`, 0.018);
    }
  };
  EV.idol = (c, a) => {
    ell(c, 0, 0.36, 0.28, 0.06, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.18, 0.36, 0.18, 0.36, 0.14, 0.22, -0.14, 0.22], '#4a3a2a', 0.03);
    ell(c, 0, 0.04, 0.14, 0.2, '#6a5030', 0.035);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      const ay = -0.08 + i * 0.1, ax = s * (0.22 + i * 0.03);
      limb(c, s * 0.1, ay, ax, ay - 0.1 + i * 0.03, '#7a5a34', 0.03);
      glow(c, ax, ay - 0.12 + i * 0.03, 0.06, ['#ff8c2e', '#f2d256', '#7896ff'][i], 0.7);
      circ(c, ax, ay - 0.12 + i * 0.03, 0.022, ['#ff8c2e', '#f2d256', '#7896ff'][i], 0.012);
    }
    circ(c, 0, -0.24, 0.1, '#7a5a34', 0.035);
    eyes(c, -0.04, -0.25, 0.08, 0.016, '#ff3020');
  };
  EV.alchemyTable = (c, a) => {
    ell(c, 0, 0.36, 0.32, 0.06, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.32, 0.04, 0.32, 0.04, 0.32, 0.1, -0.32, 0.1], '#6a4a2a', 0.03);
    limb(c, -0.26, 0.1, -0.26, 0.36, '#4a3018', 0.04); limb(c, 0.26, 0.1, 0.26, 0.36, '#4a3018', 0.04);
    const fl = [['#80e040', -0.2], ['#ff5070', -0.04], ['#60a0ff', 0.14]];
    fl.forEach(([col, x], i) => {
      circ(c, x, -0.04, 0.07, hexA(col, 0.85), 0.025);
      poly(c, [x - 0.02, -0.1, x + 0.02, -0.1, x + 0.02, -0.18, x - 0.02, -0.18], '#c8d8e0', 0.015);
      const p = (a.t * 0.8 + i * 0.3) % 1; circ(c, x + Math.sin(a.t * 3 + i) * 0.01, -0.2 - p * 0.15, 0.015 * (1 - p), col, 0);
    });
  };
  EV.forge = (c, a) => {
    ell(c, 0, 0.36, 0.34, 0.07, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.32, 0.36, -0.04, 0.36, -0.06, -0.3, -0.3, -0.3], '#4a3a36', 0.035);
    c.beginPath(); c.arc(-0.18, 0.06, 0.08, Math.PI, 0); c.lineTo(-0.1, 0.2); c.lineTo(-0.26, 0.2); c.closePath(); fs(c, '#100810', 0.025);
    glow(c, -0.18, 0.1, 0.22, '#60a0ff', 0.6 + 0.2 * Math.sin(a.t * 6));
    for (let i = 0; i < 2; i++) { const fh = 0.1 + Math.sin(a.t * 9 + i) * 0.03; c.beginPath(); c.moveTo(-0.24 + i * 0.08, 0.2); c.quadraticCurveTo(-0.21 + i * 0.08, 0.2 - fh * 1.6, -0.18 + i * 0.08, 0.2); fs(c, '#90c8ff', 0); }
    poly(c, [0.04, 0.12, 0.32, 0.12, 0.28, 0.2, 0.22, 0.2, 0.22, 0.36, 0.12, 0.36, 0.12, 0.2, 0.08, 0.2], '#3a3a44', 0.035);
    poly(c, [0.04, 0.12, 0.32, 0.12, 0.36, 0.06, 0.0, 0.06], '#5a5a66', 0.03);
    c.save(); c.translate(0.2, 0.02); c.rotate(-0.8 + Math.max(0, Math.sin(a.t * 2.5)) * 0.6); S.weapon(c, 'hammer', 0); c.restore();
  };
  O.event = (c, a, e) => (EV[e && e.event] || EV.statue)(c, a, e);
  O.shrineUsed = O.shrine;


  // ================================================================ story cast
  const NPC = S.NPC = {};
  const look = (o) => Object.assign({ cloak: '#5a2a24', weapon: 'fist', wRar: 0, armor: 'leather', aRar: 0, amulet: null, elem: null, legendary: 0, helm: null, hRar: 0 }, o);
  NPC.prisoner = (c, a) => {
    c.save(); c.translate(0, 0.08); c.scale(1, 0.92);
    S.hero(c, Object.assign({}, a, { atk: 0, step: 0 }), look({ cloak: '#3a3430', armor: 'robe', weapon: 'fist' }), null);
    c.restore();
    for (const sx of [-1, 1]) { ln(c, sx * 0.12, -0.08, sx * 0.42, -0.3, '#6a6a70', 0.025); for (let i = 1; i < 5; i++) circ(c, sx * (0.12 + i * 0.07), -0.08 - i * 0.055, 0.018, '#8a8a90', 0.008); }
    circ(c, -0.12, -0.06, 0.03, '#5a5050', 0.01);
  };
  NPC.lis = (c, a) => {
    S.hero(c, a, look({ cloak: '#7a3a18', armor: 'leather', weapon: 'dagger', helm: 'hood' }), null);
    c.beginPath(); c.arc(-0.14, -0.05, 0.22, -1.2, 1.2); c.strokeStyle = '#6a4a2a'; c.lineWidth = 0.025; c.stroke();
    ln(c, -0.06, -0.26, -0.06, 0.16, '#d8d0b0', 0.008);
    glow(c, 0.0, -0.3, 0.1, '#ff8a3a', 0.25);
  };
  NPC.seran = (c, a) => {
    S.hero(c, a, look({ cloak: '#c8b070', armor: 'plate', aRar: 2, weapon: 'mace' }), null);
    const fl = 0.7 + 0.3 * Math.sin(a.t * 6);
    ln(c, -0.2, -0.12, -0.24, 0.08, '#8a7a50', 0.015);
    poly(c, [-0.29, 0.08, -0.19, 0.08, -0.2, 0.22, -0.28, 0.22], '#d8c890', 0.015);
    glow(c, -0.24, 0.15, 0.3 * fl, '#fff4d0', 0.75);
    circ(c, -0.24, 0.15, 0.035, '#ffffff', 0);
  };
  NPC.prophet = (c, a) => {
    const b = Math.sin(a.t * 1.5) * 0.03;
    glow(c, 0, -0.1 + b, 0.5, '#8a60ff', 0.35);
    c.beginPath(); c.moveTo(-0.2, 0.34 + b); c.quadraticCurveTo(-0.24, -0.1 + b, -0.1, -0.24 + b); c.lineTo(0.1, -0.24 + b); c.quadraticCurveTo(0.24, -0.1 + b, 0.2, 0.34 + b);
    for (let i = 0; i < 5; i++) c.lineTo(0.2 - i * 0.1, 0.34 + b + (i % 2 ? -0.05 : 0.02));
    c.closePath(); c.fillStyle = '#2a1840'; c.fill(); c.strokeStyle = OL; c.lineWidth = 0.025; c.stroke();
    ell(c, 0, -0.3 + b, 0.1, 0.13, '#f0eee8', 0.025);
    ln(c, -0.05, -0.33 + b, -0.02, -0.33 + b, '#c8c4bc', 0.008); ln(c, 0.02, -0.33 + b, 0.05, -0.33 + b, '#c8c4bc', 0.008);
    for (let i = 0; i < 3; i++) { const an = a.t * 0.8 + i * 2.1; circ(c, Math.cos(an) * 0.3, -0.1 + Math.sin(an) * 0.12 + b, 0.02, '#c8a8ff', 0); }
  };
  NPC.kaen = (c, a) => {
    S.hero(c, a, look({ cloak: '#5a3418', armor: 'leather', weapon: 'greatsword' }), null);
    ell(c, 0.05, -0.24, 0.07, 0.05, '#c8c0b0', 0.01);
    poly(c, [-0.16, -0.18, -0.1, -0.2, -0.12, -0.05, -0.17, -0.07], '#5a3418', 0.01);
  };
  NPC.regent = (c, a, e, st) => { c.save(); c.globalAlpha *= 0.55 + 0.15 * Math.sin(a.t * 3); glow(c, 0, -0.1, 0.5, '#f4e4b4', 0.4); if (M.regent) M.regent(c, a, e, st); c.restore(); };
  NPC.mirror = (c, a) => {
    poly(c, [-0.22, 0.36, 0.22, 0.36, 0.24, -0.42, -0.24, -0.42], '#3a2a20', 0.03);
    const g = c.createLinearGradient(-0.18, -0.38, 0.18, 0.3); g.addColorStop(0, '#9ab8d8'); g.addColorStop(0.5, '#2a3a5a'); g.addColorStop(1, '#c8e0ff');
    c.fillStyle = g; c.fillRect(-0.18, -0.38, 0.36, 0.7);
    c.save(); c.globalAlpha = 0.35 + 0.15 * Math.sin(a.t * 2); circ(c, 0, -0.18, 0.07, '#e8f0ff', 0); poly(c, [-0.09, 0.2, 0.09, 0.2, 0.06, -0.08, -0.06, -0.08], '#e8f0ff', 0); c.restore();
    glow(c, 0, -0.05, 0.4, '#a0c8ff', 0.25);
  };
  NPC.gate = (c, a) => {
    for (let i = 0; i < 4; i++) {
      const x = -0.33 + i * 0.22, col = ['#c8b890', '#8a60c0', '#8a5030', '#e8e8e8'][i];
      c.beginPath(); c.moveTo(x - 0.08, 0.36); c.lineTo(x - 0.08, -0.12); c.arc(x, -0.12, 0.08, Math.PI, 0); c.lineTo(x + 0.08, 0.36); c.closePath(); fs(c, '#141018', 0.02);
      c.strokeStyle = col; c.lineWidth = 0.02; c.stroke();
      glow(c, x, 0.05, 0.12, col, 0.25 + 0.1 * Math.sin(a.t * 2 + i));
    }
  };
  NPC.ghostchild = (c, a) => { c.save(); c.globalAlpha *= 0.55 + 0.1 * Math.sin(a.t * 2); glow(c, 0, 0, 0.35, '#c8e8ff', 0.5); c.scale(0.7, 0.7); c.translate(0, 0.14); S.hero(c, a, look({ cloak: '#a8c8e8', armor: 'robe' }), { alpha: 1, cloak: '#c8e0ff', body: '#e0f0ff', weapon: false }); c.restore(); };
  NPC.deserter = (c, a) => { S.hero(c, a, look({ cloak: '#5a5a5a', armor: 'mail', weapon: 'sword' }), null); ln(c, -0.08, -0.15, -0.02, -0.1, '#8a1c24', 0.02); };
  NPC.oracle = (c, a) => {
    c.save(); c.translate(0, 0.06); c.scale(0.95, 0.88);
    S.hero(c, Object.assign({}, a, { atk: 0 }), look({ cloak: '#4a2a5a', armor: 'robe', weapon: 'staff', elem: '#d8b0ff' }), null);
    c.restore();
    ln(c, -0.07, -0.27, 0.11, -0.27, '#d8d0c0', 0.04);
    for (let i = 0; i < 3; i++) circ(c, -0.2 + i * 0.05, 0.33, 0.02, '#e8e0d0', 0.008);
  };
  NPC.hollow = (c, a) => { c.save(); c.globalAlpha *= 0.85; S.hero(c, Object.assign({}, a, { step: 0 }), look({ cloak: '#2a2a30', armor: 'plate', weapon: 'sword' }), null); c.restore(); circ(c, 0.03, -0.06, 0.04, '#3a3030', 0.01); glow(c, 0.03, -0.06, 0.12, '#ff6030', 0.3 + 0.2 * Math.sin(a.t * 3)); c.fillStyle = '#000'; c.fillRect(-0.02, -0.34, 0.1, 0.04); };
  NPC.zealotw = (c, a) => { c.save(); c.translate(0, 0.16); c.rotate(-1.2); c.scale(0.9, 0.9); M.zealot(c, Object.assign({}, a, { atk: 0, step: 0 })); c.restore(); ell(c, 0.05, 0.3, 0.2, 0.05, 'rgba(120,10,20,0.6)', 0); };
  NPC.initiate = (c, a) => { c.save(); c.scale(0.85, 0.85); c.translate(0, 0.06); M.chorister(c, a); c.restore(); };
  // story enemies & allies share the cast's look
  M.zealot = (c, a) => { S.hero(c, a, look({ cloak: '#a89050', armor: 'robe', weapon: 'mace' }), null); glow(c, -0.16, -0.12, 0.16, '#ffb050', 0.4); circ(c, -0.16, -0.12, 0.03, '#ffd080', 0); ln(c, -0.16, -0.1, -0.16, 0.08, '#5a3a20', 0.02); };
  M.hound = (c, a) => {
    const b = Math.sin(a.t * 6) * 0.015, lg = Math.sin((a.step || 0) * TAU) * 0.06;
    ell(c, 0, 0.05 + b, 0.24, 0.11, '#6a5040', 0.03);
    for (const [x, o] of [[-0.14, lg], [-0.06, -lg], [0.1, lg], [0.17, -lg]]) limb(c, x, 0.1, x + o, 0.34, '#5a4030', 0.04);
    poly(c, [0.18, -0.02 + b, 0.38 + a.atk * 0.08, 0.03 + b, 0.36 + a.atk * 0.08, 0.1 + b, 0.2, 0.1 + b], '#7a5a48', 0.025);
    poly(c, [0.22, -0.04 + b, 0.26, -0.14 + b, 0.29, -0.03 + b], '#5a4030', 0.015);
    circ(c, 0.3, 0.03 + b, 0.018, '#ffd040', 0);
    ln(c, -0.22, 0.0, -0.34, -0.1, '#6a5040', 0.03);
  };
  M.chorister = (c, a) => {
    const b = Math.sin(a.t * 2) * 0.02;
    c.beginPath(); c.moveTo(-0.17, 0.36); c.quadraticCurveTo(-0.2, -0.1 + b, -0.06, -0.38 + b); c.lineTo(0.08, -0.38 + b); c.quadraticCurveTo(0.2, -0.1 + b, 0.17, 0.36); c.closePath(); fs(c, '#3a2a50', 0.03);
    ell(c, 0.02, -0.24 + b, 0.07, 0.08, '#0a0610', 0);
    glow(c, 0.03, -0.2 + b, 0.12, '#b890ff', 0.7 + 0.3 * Math.sin(a.t * 5));
    ell(c, 0.03, -0.2 + b, 0.025, 0.03 + a.atk * 0.02, '#e0d0ff', 0);
  };
  M.exileFoe = M.exile = (c, a) => S.hero(c, a, look({ cloak: '#7a4a2a', armor: 'leather', weapon: 'axe' }), null);
  M.lisFoe = M.lis = (c, a) => NPC.lis(c, a);
  M.seranFoe = M.seranAlly = (c, a) => NPC.seran(c, a);
  M.kaenFoe = M.kaenAlly = (c, a) => NPC.kaen(c, a);
  M.hollowFoe = (c, a) => NPC.hollow(c, a);
  M.zealotAlly = (c, a) => M.zealot(c, a);
  M.choristerAlly = (c, a) => M.chorister(c, a);

  NPC.edwin = (c, a) => {
    c.save(); c.translate(0, 0.03); c.rotate(-0.08);
    S.hero(c, Object.assign({}, a, { atk: 0 }), look({ cloak: '#4a4038', armor: 'robe', weapon: 'fist' }), null);
    c.restore();
    ell(c, 0.04, -0.22, 0.08, 0.05, '#d8d0c0', 0.01);
    ln(c, 0.2, -0.3, 0.16, 0.34, '#6a5040', 0.03); poly(c, [0.12, 0.3, 0.22, 0.3, 0.2, 0.4, 0.14, 0.4], '#8a8a90', 0.015);
    const fl = 0.8 + 0.2 * Math.sin(a.t * 7);
    ln(c, -0.18, -0.12, -0.18, 0.02, '#4a3a2a', 0.015); poly(c, [-0.23, 0.02, -0.13, 0.02, -0.14, 0.14, -0.22, 0.14], '#c8a050', 0.015);
    glow(c, -0.18, 0.08, 0.28 * fl, '#ffc060', 0.7); circ(c, -0.18, 0.08, 0.025, '#fff0c0', 0);
  };
  NPC.vorg = (c, a) => {
    c.save(); c.scale(1.12, 1.08);
    S.hero(c, a, look({ cloak: '#3a2418', armor: 'leather', weapon: 'hammer' }), null);
    c.restore();
    poly(c, [-0.1, -0.14, 0.12, -0.14, 0.1, 0.1, -0.08, 0.1], '#5a3a24', 0.015);
    ell(c, 0.05, -0.25, 0.08, 0.06, '#6a3a20', 0.01);
    if (Math.sin(a.t * 3) > 0.9) glow(c, 0.25, -0.2, 0.12, '#ffb050', 0.8);
  };
  NPC.ilma = (c, a) => { c.save(); c.globalAlpha *= 0.6 + 0.15 * Math.sin(a.t * 2.5); glow(c, 0, -0.1, 0.45, '#ffb070', 0.45); S.hero(c, a, look({ cloak: '#8a5a30', armor: 'leather', weapon: 'hammer' }), null); c.restore(); ell(c, 0.05, -0.31, 0.08, 0.03, '#3a2a20', 0.012); circ(c, 0.02, -0.31, 0.022, '#ffd080', 0); circ(c, 0.08, -0.31, 0.022, '#ffd080', 0); };
  NPC.cells = (c, a) => {
    for (let i = 0; i < 3; i++) { c.save(); c.translate(-0.18 + i * 0.18, 0.06 + (i % 2) * 0.04); c.scale(0.55, 0.55); S.hero(c, Object.assign({}, a, { t: a.t + i, atk: 0 }), look({ cloak: ['#7a4a2a', '#5a4a3a', '#6a3a2a'][i], armor: 'robe' }), null); c.restore(); }
    for (let i = 0; i < 6; i++) ln(c, -0.32 + i * 0.13, -0.42, -0.32 + i * 0.13, 0.38, '#5a5a62', 0.025);
    ln(c, -0.36, -0.42, 0.36, -0.42, '#4a4a52', 0.03); ln(c, -0.36, 0.0, 0.36, 0.0, '#4a4a52', 0.02);
  };
  NPC.sprout = (c, a) => { c.save(); c.scale(0.68, 0.68); c.translate(0, 0.17); S.hero(c, a, look({ cloak: '#5a7a3a', armor: 'leather', weapon: 'fist' }), null); c.restore(); glow(c, 0.12, 0.02, 0.1, '#c8f0a0', 0.6); circ(c, 0.12, 0.02, 0.025, '#e0ffc0', 0); };
  NPC.sea = (c, a) => {
    for (let k = 0; k < 4; k++) { const y = 0.25 - k * 0.12, ph = a.t * 1.5 + k; c.beginPath(); for (let i = 0; i <= 12; i++) { const x = -0.42 + i * 0.07; const yy = y + Math.sin(ph + i * 0.8) * 0.03; if (i) c.lineTo(x, yy); else c.moveTo(x, yy); } c.strokeStyle = `rgba(184,160,255,${0.6 - k * 0.12})`; c.lineWidth = 0.025; c.stroke(); }
    glow(c, 0, 0, 0.45, '#8060ff', 0.3);
    for (let i = 0; i < 5; i++) { const an = a.t * 0.5 + i * 1.3; circ(c, Math.cos(an) * 0.3, -0.2 + Math.sin(an * 1.3) * 0.15, 0.015, '#e8e0ff', 0); }
  };
  NPC.brand = (c, a) => S.hero(c, a, look({ cloak: '#a07830', armor: 'plate', aRar: 1, weapon: 'greatsword', helm: 'ironhelm' }), null);
  M.brandFoe = (c, a) => NPC.brand(c, a);
  M.prophetFoe = (c, a) => NPC.prophet(c, a);
  O.anvil = (c, a) => {
    poly(c, [-0.3, -0.04, 0.32, -0.04, 0.24, 0.06, 0.1, 0.08, 0.12, 0.24, 0.2, 0.3, -0.2, 0.3, -0.12, 0.24, -0.1, 0.08, -0.22, 0.06], '#5a5e68', 0.03);
    ln(c, -0.28, -0.04, 0.3, -0.04, '#9aa0aa', 0.02);
    ln(c, 0.18, -0.3, 0.05, -0.08, '#6a4a2a', 0.03); poly(c, [0.12, -0.36, 0.26, -0.3, 0.22, -0.22, 0.08, -0.28], '#7a7e88', 0.015);
    if (Math.sin(a.t * 2.3) > 0.85) for (let i = 0; i < 4; i++) circ(c, -0.05 + i * 0.05, -0.12 - i * 0.03, 0.012, '#ffc060', 0);
    glow(c, 0, -0.06, 0.3, '#ff9040', 0.18);
  };
  O.altar = (c, a) => {
    poly(c, [-0.26, 0.32, 0.26, 0.32, 0.2, 0.0, -0.2, 0.0], '#4a4050', 0.03);
    poly(c, [-0.3, 0.0, 0.3, 0.0, 0.26, -0.06, -0.26, -0.06], '#6a6070', 0.02);
    const p = 0.7 + 0.3 * Math.sin(a.t * 2);
    glow(c, 0, -0.2, 0.32 * p, '#f2d256', 0.6);
    c.save(); c.translate(0, -0.2); c.rotate(a.t * 0.4);
    for (let i = 0; i < 6; i++) { const an = i * TAU / 6; ln(c, Math.cos(an) * 0.05, Math.sin(an) * 0.05, Math.cos(an) * 0.12, Math.sin(an) * 0.12, '#ffe8a0', 0.02); }
    c.restore(); circ(c, 0, -0.2, 0.035, '#fff4d0', 0);
  };
  O.waystone = (c, a) => {
    poly(c, [-0.14, 0.34, 0.14, 0.34, 0.1, -0.36, 0, -0.44, -0.1, -0.36], '#4a5060', 0.03);
    const p = 0.6 + 0.4 * Math.sin(a.t * 2.2);
    for (let i = 0; i < 3; i++) { const y = -0.24 + i * 0.16; ln(c, -0.05, y, 0.05, y + 0.04, `rgba(150,210,255,${p})`, 0.02); }
    glow(c, 0, -0.08, 0.34 * p, '#9ad0ff', 0.45);
  };
  O.note = (c, a, e) => {
    c.save(); c.translate(0, 0.16); c.rotate(-0.2);
    poly(c, [-0.18, -0.12, 0.18, -0.12, 0.2, 0.1, -0.16, 0.12], e && e.used ? '#8a8070' : '#d8ccb0', 0.02);
    for (let i = 0; i < 3; i++) ln(c, -0.12, -0.06 + i * 0.05, 0.12, -0.06 + i * 0.05, '#6a5a48', 0.008);
    c.restore();
    if (!(e && e.used)) glow(c, 0, 0.12, 0.25, '#ffe8b0', 0.25 + 0.1 * Math.sin(a.t * 3));
  };
  // ================================================================ the descent: fires, sockets, anchors, paths, horrors
  O.beacon = (c, a, e) => {
    const lit = e && e.lit;
    ell(c, 0, 0.36, 0.26, 0.07, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.2, 0.36, 0.2, 0.36, 0.14, 0.04, -0.14, 0.04], '#4a4048', 0.03);
    poly(c, [-0.26, 0.04, 0.26, 0.04, 0.22, -0.06, -0.22, -0.06], '#5a5058', 0.03);
    if (e && e.anchor) { ln(c, 0.2, 0.0, 0.34, -0.36, '#8a6a40', 0.025); c.beginPath(); c.moveTo(0.34, -0.36); c.quadraticCurveTo(0.42, 0.0, 0.3, 0.3); c.strokeStyle = '#a08050'; c.lineWidth = 0.015; c.stroke(); }
    if (lit) {
      for (let i = 0; i < 4; i++) { const fh = 0.26 + Math.sin(a.t * 9 + i * 1.7) * 0.06, fx = -0.13 + i * 0.087; c.beginPath(); c.moveTo(fx - 0.07, -0.06); c.quadraticCurveTo(fx, -0.06 - fh * 1.9, fx + 0.07, -0.06); fs(c, i % 2 ? '#ffd060' : '#ff8a2a', 0); }
      glow(c, 0, -0.25, 0.45, '#ffa040', 0.5);
    } else {
      for (let i = 0; i < 3; i++) circ(c, -0.08 + i * 0.08, -0.08, 0.035, '#2a2024', 0.008);
      if (Math.sin(a.t * 1.3) > 0.7) circ(c, 0.02, -0.1, 0.012, '#ff8040', 0);
    }
  };
  O.socket = (c, a, e) => {
    ell(c, 0, 0.34, 0.3, 0.08, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.3, 0.32, 0.3, 0.32, 0.26, -0.1, -0.26, -0.1], '#4a4450', 0.03);
    ell(c, 0, -0.1, 0.26, 0.08, '#2a2630', 0.03);
    for (let i = 0; i < 6; i++) { const an = i * TAU / 6 + 0.3; ln(c, Math.cos(an) * 0.18, -0.1 + Math.sin(an) * 0.05, Math.cos(an) * 0.24, -0.1 + Math.sin(an) * 0.07, '#8a7a5a', 0.012); }
    if (e && e.filled) { glow(c, 0, -0.2, 0.35, '#ffd070', 0.5); circ(c, 0, -0.16, 0.12, e.need === 'q_core' ? '#ff6020' : '#c8a050', 0.025); }
    else { const p = 0.5 + 0.5 * Math.sin(a.t * 3); ell(c, 0, -0.1, 0.12, 0.035, `rgba(255,208,112,${0.25 + 0.35 * p})`, 0); }
  };
  O.wardstone = (c, a, e) => {
    const p = 0.6 + 0.4 * Math.sin(a.t * 3 + (e ? e.id : 0));
    ell(c, 0, 0.36, 0.24, 0.06, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.2, 0.34, -0.24, 0.0, -0.1, -0.34, 0.12, -0.36, 0.24, -0.02, 0.2, 0.34], '#3a3048', 0.035);
    for (let i = 0; i < 3; i++) { const y = -0.2 + i * 0.18; ln(c, -0.24, y, 0.24, y + 0.06, '#6a6a78', 0.03); }
    glow(c, 0, -0.05, 0.32 * p, '#c890ff', 0.55);
    for (const [x, y] of [[-0.06, -0.14], [0.08, 0.02], [-0.02, 0.18]]) circ(c, x, y, 0.025, '#e8c8ff', 0);
  };
  O.upstair = (c, a) => {
    ell(c, 0, 0.3, 0.3, 0.1, 'rgba(0,0,0,0.45)', 0);
    for (let i = 0; i < 4; i++) poly(c, [-0.26 + i * 0.03, 0.3 - i * 0.12, 0.26 - i * 0.03, 0.3 - i * 0.12, 0.24 - i * 0.03, 0.22 - i * 0.12, -0.24 + i * 0.03, 0.22 - i * 0.12], i % 2 ? '#5a5a68' : '#6a6a78', 0.015);
    ln(c, 0.0, -0.18, 0.0, -0.5, '#a08050', 0.02);
    glow(c, 0, -0.35, 0.25, '#a0c0e0', 0.2 + 0.1 * Math.sin(a.t * 2));
  };
  O.descent = (c, a) => {
    ell(c, 0, 0.1, 0.36, 0.2, '#07050a', 0.02);
    ell(c, 0, 0.1, 0.36, 0.2, 'rgba(0,0,0,0)', 0.03);
    ln(c, -0.3, -0.4, -0.3, 0.1, '#6a4a2a', 0.04); ln(c, 0.3, -0.4, 0.3, 0.1, '#6a4a2a', 0.04); ln(c, -0.34, -0.38, 0.34, -0.38, '#7a5a30', 0.04);
    c.beginPath(); c.moveTo(0.0, -0.38); for (let i = 0; i < 6; i++) c.lineTo(Math.sin(a.t * 1.2 + i) * 0.03, -0.38 + i * 0.09); c.strokeStyle = '#c8a060'; c.lineWidth = 0.018; c.stroke();
    glow(c, 0, 0.1, 0.3, '#ffd070', 0.15 + 0.08 * Math.sin(a.t * 2));
  };
  M.watcher = (c, a, e) => {
    const gaze = e && e.gazed;
    const b = Math.sin(a.t * (gaze ? 0.5 : 2)) * 0.02;
    c.save(); c.globalAlpha *= gaze ? 0.95 : 0.8;
    c.beginPath(); c.moveTo(-0.2, 0.38); c.quadraticCurveTo(-0.3, -0.1 + b, -0.12, -0.46 + b); c.lineTo(0.12, -0.46 + b); c.quadraticCurveTo(0.3, -0.1 + b, 0.2, 0.38);
    for (let i = 0; i < 6; i++) c.lineTo(0.2 - i * 0.08, 0.38 + (i % 2 ? 0.06 : -0.02));
    c.closePath(); fs(c, '#0c0a14', 0.03);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.16, -0.1); c.quadraticCurveTo(s * 0.42, 0.05, s * 0.36, 0.36); c.strokeStyle = '#1a1624'; c.lineWidth = 0.04; c.stroke(); }
    ell(c, 0, -0.3 + b, 0.11, 0.13, '#e8e4dc', 0.02);
    const ey = gaze ? 1 : 0.5 + 0.5 * Math.sin(a.t * 0.7);
    ell(c, -0.04, -0.31 + b, 0.025, 0.035 * ey, '#000', 0); ell(c, 0.04, -0.31 + b, 0.025, 0.035 * ey, '#000', 0);
    glow(c, 0, -0.3 + b, 0.25, gaze ? '#ff3050' : '#8070c0', gaze ? 0.5 : 0.3);
    c.restore();
  };
  M.patriarch = (c, a) => {
    c.save(); c.scale(1.25, 1.25); c.translate(0, -0.04);
    S.hero(c, a, look({ cloak: '#c8a850', armor: 'plate', aRar: 3, weapon: 'mace', helm: 'bonecrown', hRar: 3 }), null);
    c.restore();
    glow(c, 0, -0.1, 0.5, '#ffd890', 0.25);
    for (let i = 0; i < 5; i++) { const an = a.t * 0.6 + i * 1.25; circ(c, Math.cos(an) * 0.4, -0.15 + Math.sin(an * 1.3) * 0.18, 0.012, '#f0e0b0', 0); }
  };
  NPC.aslan = (c, a) => {
    c.save(); c.translate(0, 0.08); c.scale(0.85, 0.8);
    S.hero(c, Object.assign({}, a, { atk: 0 }), look({ cloak: '#8a7a5a', armor: 'robe', weapon: 'fist' }), null);
    c.restore();
    ell(c, 0.02, -0.22, 0.09, 0.07, '#d8ccb0', 0.01);
    for (let i = 0; i < 6; i++) { const an = a.t * 1.5 + i; circ(c, Math.cos(an) * 0.25, -0.05 + Math.sin(an * 1.7) * 0.2, 0.01, '#3a2a20', 0); }
    glow(c, 0, -0.2, 0.3, '#f0d890', 0.2);
  };
  NPC.bellmaker = (c, a) => {
    c.save(); c.translate(0, 0.05); c.rotate(0.06); S.hero(c, Object.assign({}, a, { atk: 0 }), look({ cloak: '#6a5040', armor: 'robe', weapon: 'fist' }), null); c.restore();
    ell(c, 0.03, -0.22, 0.08, 0.05, '#c8c0b8', 0.01);
    c.save(); c.translate(-0.2, 0.05); c.rotate(Math.sin(a.t * 2) * 0.1);
    c.beginPath(); c.moveTo(-0.06, 0.1); c.quadraticCurveTo(-0.05, -0.02, 0, -0.02); c.quadraticCurveTo(0.05, -0.02, 0.06, 0.1); c.closePath(); fs(c, '#c8a040', 0.012); c.restore();
  };
  NPC.citizen = (c, a) => { c.save(); c.translate(0, 0.08); c.scale(0.9, 0.85); S.hero(c, Object.assign({}, a, { atk: 0 }), look({ cloak: '#4a4a48', armor: 'robe', weapon: 'fist' }), null); c.restore(); c.save(); c.translate(0.14, 0.12); c.scale(0.45, 0.45); S.hero(c, Object.assign({}, a, { atk: 0, t: a.t + 2 }), look({ cloak: '#5a5450', armor: 'robe', weapon: 'fist' }), null); c.restore(); };
  NPC.doctor = (c, a) => {
    S.hero(c, Object.assign({}, a, { atk: 0 }), look({ cloak: '#2a2a2a', armor: 'robe', weapon: 'staff' }), null);
    poly(c, [0.02, -0.28, 0.22, -0.2, 0.04, -0.2], '#d8ccb0', 0.012);
    circ(c, 0.0, -0.3, 0.025, '#8ac0a0', 0.008);
  };
  NPC.guard = (c, a) => M.zealot(c, a);
  NPC.lift = (c, a) => {
    for (const s of [-1, 1]) ln(c, s * 0.3, -0.5, s * 0.3, 0.34, '#8a6a30', 0.04);
    poly(c, [-0.32, 0.34, 0.32, 0.34, 0.32, 0.22, -0.32, 0.22], '#6a5030', 0.03);
    for (let i = 0; i < 4; i++) ln(c, -0.32 + i * 0.21, 0.22, -0.32 + i * 0.21, -0.12, '#5a4028', 0.02);
    c.save(); c.translate(0, -0.3); c.rotate(a.t * 0.3);
    for (let i = 0; i < 8; i++) { const an = i * TAU / 8; poly(c, [Math.cos(an - 0.2) * 0.1, Math.sin(an - 0.2) * 0.1, Math.cos(an) * 0.15, Math.sin(an) * 0.15, Math.cos(an + 0.2) * 0.1, Math.sin(an + 0.2) * 0.1], '#c8a050', 0.008); }
    circ(c, 0, 0, 0.1, '#c8a050', 0.02); c.restore();
    c.save(); c.globalAlpha *= 0.5 + 0.15 * Math.sin(a.t * 2.5); NPC.ilma(c, Object.assign({}, a)); c.restore();
  };
  NPC.edwinLast = (c, a) => {
    ln(c, 0, 0.36, 0, -0.42, '#5a4030', 0.04); ln(c, 0, -0.4, 0.16, -0.4, '#5a4030', 0.03);
    ln(c, 0.16, -0.4, 0.16, -0.3, '#3a3a3a', 0.012);
    poly(c, [0.11, -0.3, 0.21, -0.3, 0.2, -0.16, 0.12, -0.16], '#c8a050', 0.015);
    const fl = 0.8 + 0.2 * Math.sin(a.t * 6);
    glow(c, 0.16, -0.23, 0.32 * fl, '#ffc060', 0.75); circ(c, 0.16, -0.23, 0.025, '#fff0c0', 0);
    ln(c, -0.2, 0.36, -0.12, -0.1, '#6a5040', 0.025); poly(c, [-0.25, 0.3, -0.15, 0.3, -0.16, 0.4, -0.24, 0.4], '#8a8a90', 0.012);
  };
  // the exiles' fire, with a wooden sword stuck in the ground beside it (where kaen should have been)
  NPC.campfire = (c, a) => {
    ell(c, 0, 0.36, 0.3, 0.07, 'rgba(0,0,0,0.4)', 0);
    for (let i = 0; i < 5; i++) { const ang = i * 1.25; ell(c, Math.cos(ang) * 0.2, 0.32 + Math.sin(ang) * 0.04, 0.07, 0.04, '#4a4450', 0.015); }
    limb(c, -0.16, 0.32, 0.14, 0.22, '#5a3a20', 0.045); limb(c, 0.16, 0.32, -0.12, 0.22, '#4a3018', 0.045);
    const fl = 0.85 + 0.15 * Math.sin(a.t * 7);
    glow(c, 0, 0.08, 0.42 * fl, '#ff9040', 0.55);
    for (let i = 0; i < 3; i++) { const fh = (0.24 + Math.sin(a.t * 9 + i * 2.1) * 0.05) * fl, fx = -0.08 + i * 0.08; c.beginPath(); c.moveTo(fx - 0.06, 0.26); c.quadraticCurveTo(fx, 0.26 - fh * 1.6, fx + 0.06, 0.26); fs(c, i === 1 ? '#ffd060' : '#ff7a2a', 0); }
    ln(c, 0.3, 0.36, 0.3, -0.2, '#8a6a48', 0.035); ln(c, 0.24, -0.06, 0.36, -0.06, '#8a6a48', 0.03);
  };
  O.lever = (c, a) => {
    ell(c, 0, 0.34, 0.2, 0.05, 'rgba(0,0,0,0.4)', 0);
    poly(c, [-0.16, 0.34, 0.16, 0.34, 0.12, 0.18, -0.12, 0.18], '#4a4450', 0.025);
    ln(c, 0, 0.2, 0.16, -0.24, '#8a6a40', 0.035); circ(c, 0.16, -0.26, 0.05, '#c89a40', 0.015);
    for (let i = 0; i < 4; i++) circ(c, -0.2 - i * 0.03, 0.22 - i * 0.12, 0.022, '#6a6a70', 0.008);
    glow(c, 0.16, -0.26, 0.15, '#ffd070', 0.15 + 0.1 * Math.sin(a.t * 3));
  };
  O.npc = (c, a, e) => (NPC[e && e.npc] || NPC.prisoner)(c, a, e);
  const ptCache = {};
  S.npcPortrait = function (npc) {
    if (ptCache[npc]) return ptCache[npc];
    const n = 112, cv = document.createElement('canvas'); cv.width = n; cv.height = n;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(n / 2, n * 0.45, 4, n / 2, n / 2, n * 0.7); g.addColorStop(0, '#2a2030'); g.addColorStop(1, '#0a070c');
    c.fillStyle = g; c.fillRect(0, 0, n, n);
    c.translate(n / 2, n * 0.62); c.scale(n * 0.95, n * 0.95);
    try { (NPC[npc] || NPC.prisoner)(c, { t: 1.3, step: 0, atk: 0 }, { npc }); } catch (err) { /* ignore */ }
    return (ptCache[npc] = cv.toDataURL());
  };
  // ================================================================ item & skill icons (data URLs)
  const iconCache = {};
  function mkCanvas(n) { const cv = document.createElement('canvas'); cv.width = n; cv.height = n; return cv; }
  const CORE_GLYPH = {
    bolt: (c) => { ln(c, -0.3, 0.3, 0.25, -0.25, '#e8e0ff', 0.08); poly(c, [0.32, -0.32, 0.08, -0.26, 0.26, -0.08], '#e8e0ff', 0); },
    shove: (c) => { for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-0.2, 0, 0.18 + i * 0.13, -0.8, 0.8); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.07 - i * 0.015; c.stroke(); } },
    dash: (c) => { for (const o of [-0.18, 0.08]) { c.beginPath(); c.moveTo(o - 0.12, -0.22); c.lineTo(o + 0.1, 0); c.lineTo(o - 0.12, 0.22); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.08; c.stroke(); } },
    nova: (c) => { circ(c, 0, 0, 0.1, '#e8e0ff', 0); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ln(c, Math.cos(a) * 0.18, Math.sin(a) * 0.18, Math.cos(a) * 0.34, Math.sin(a) * 0.34, '#e8e0ff', 0.06); } },
    blink: (c) => { for (let i = 0; i < 8; i++) { const a = i * 0.7; circ(c, Math.cos(a) * (0.05 + i * 0.035), Math.sin(a) * (0.05 + i * 0.035), 0.035, '#e8e0ff', 0); } },
    hook: (c) => { c.beginPath(); c.moveTo(-0.05, -0.32); c.lineTo(-0.05, 0.1); c.arc(0.07, 0.1, 0.12, Math.PI, 0, true); c.lineTo(0.19, 0.0); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.07; c.stroke(); },
    swap: (c) => { ln(c, -0.28, -0.1, 0.25, -0.1, '#e8e0ff', 0.06); poly(c, [0.3, -0.1, 0.16, -0.2, 0.16, 0.0], '#e8e0ff', 0); ln(c, 0.28, 0.12, -0.25, 0.12, '#e8e0ff', 0.06); poly(c, [-0.3, 0.12, -0.16, 0.02, -0.16, 0.22], '#e8e0ff', 0); },
    quake: (c) => { c.beginPath(); c.moveTo(-0.32, 0.1); c.lineTo(-0.15, -0.08); c.lineTo(0.0, 0.12); c.lineTo(0.14, -0.1); c.lineTo(0.32, 0.06); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.07; c.stroke(); },
    barrier: (c) => { for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) poly(c, [-0.28 + k * 0.28 + (r % 2) * 0.14, -0.3 + r * 0.2, -0.04 + k * 0.28 + (r % 2) * 0.14, -0.3 + r * 0.2, -0.04 + k * 0.28 + (r % 2) * 0.14, -0.14 + r * 0.2, -0.28 + k * 0.28 + (r % 2) * 0.14, -0.14 + r * 0.2], '#e8e0ff', 0); },
    beam: (c) => { ln(c, -0.34, 0, 0.34, 0, '#e8e0ff', 0.1); glow(c, 0, 0, 0.35, '#c0b0ff', 0.6); },
    meteor: (c) => { circ(c, 0.1, 0.1, 0.14, '#e8e0ff', 0); for (let i = 0; i < 3; i++) ln(c, -0.3 + i * 0.06, -0.3 + i * 0.02, 0.0 + i * 0.03, 0.0 + i * 0.03, '#e8e0ff', 0.04); },
    vortex: (c) => { c.beginPath(); for (let i = 0; i < 60; i++) { const a = i * 0.25, r = 0.02 + i * 0.0055; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.05; c.stroke(); },
    whirl: (c) => { for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 0.26, i * 2.1, i * 2.1 + 1.4); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.07; c.stroke(); } },
    leap: (c) => { c.beginPath(); c.moveTo(-0.3, 0.25); c.quadraticCurveTo(0, -0.45, 0.28, 0.2); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.07; c.stroke(); ln(c, 0.15, 0.3, 0.4, 0.3, '#e8e0ff', 0.05); },
    throw: (c) => { c.beginPath(); c.arc(0, 0.1, 0.25, Math.PI, 0); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.07; c.stroke(); poly(c, [-0.25, 0.25, -0.35, 0.05, -0.13, 0.08], '#e8e0ff', 0); circ(c, 0.25, 0.1, 0.07, '#e8e0ff', 0); },
    ricochet: (c) => { c.beginPath(); c.moveTo(-0.32, 0.2); c.lineTo(-0.12, -0.2); c.lineTo(0.08, 0.2); c.lineTo(0.3, -0.2); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.07; c.stroke(); },
    breath: (c) => { c.beginPath(); c.moveTo(-0.3, 0); c.lineTo(0.32, -0.28); c.lineTo(0.32, 0.28); c.closePath(); fs(c, 'rgba(232,224,255,0.85)', 0); },
    grenade: (c) => { circ(c, 0, 0.06, 0.2, '#e8e0ff', 0); ln(c, 0.1, -0.12, 0.2, -0.28, '#e8e0ff', 0.05); glow(c, 0.22, -0.3, 0.1, '#ffd070', 0.9); },
    rune: (c) => { for (const s of [1, -1]) poly(c, [0, -0.3 * s, 0.26 * s, 0.15 * s, -0.26 * s, 0.15 * s], null, 0); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.05; for (const s of [1, -1]) { c.beginPath(); c.moveTo(0, -0.3 * s); c.lineTo(0.26 * s, 0.15 * s); c.lineTo(-0.26 * s, 0.15 * s); c.closePath(); c.stroke(); } },
    decoy: (c) => { circ(c, 0, -0.18, 0.1, 'rgba(232,224,255,0.7)', 0); poly(c, [-0.15, 0.3, 0.15, 0.3, 0.1, -0.06, -0.1, -0.06], 'rgba(232,224,255,0.7)', 0); },
    twist: (c) => { c.beginPath(); c.arc(0, 0, 0.24, -2.4, 1.6); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.07; c.stroke(); poly(c, [-0.02, 0.32, -0.14, 0.14, 0.08, 0.16], '#e8e0ff', 0); },
    charm: (c) => { c.beginPath(); c.moveTo(0, 0.28); c.bezierCurveTo(-0.4, 0.0, -0.2, -0.34, 0, -0.12); c.bezierCurveTo(0.2, -0.34, 0.4, 0.0, 0, 0.28); fs(c, '#ffa0d8', 0); },
    detonate: (c) => { const p = []; for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 0.14 : 0.34; p.push(Math.cos(a) * r, Math.sin(a) * r); } poly(c, p, '#e8e0ff', 0); },
    rift: (c) => { c.beginPath(); c.moveTo(0.05, -0.34); c.lineTo(-0.08, -0.1); c.lineTo(0.06, 0.02); c.lineTo(-0.06, 0.34); c.lineTo(0.12, 0.04); c.lineTo(-0.02, -0.08); c.closePath(); fs(c, '#d0b0ff', 0); },
    guard: (c) => { poly(c, [-0.24, -0.26, 0.24, -0.26, 0.22, 0.06, 0, 0.32, -0.22, 0.06], '#e8e0ff', 0); },
    raise: (c) => { circ(c, 0, -0.08, 0.17, '#d8f0e0', 0); circ(c, -0.06, -0.1, 0.04, '#102018', 0); circ(c, 0.06, -0.1, 0.04, '#102018', 0); poly(c, [-0.1, 0.06, 0.1, 0.06, 0.08, 0.16, -0.08, 0.16], '#d8f0e0', 0); for (const x of [-0.25, 0.25]) ln(c, x, 0.34, x * 0.4, 0.2, '#a0f0c0', 0.05); },
    corpseBlast: (c) => { const p = []; for (let i = 0; i < 14; i++) { const a = i * TAU / 14, r = i % 2 ? 0.12 : 0.32; p.push(Math.cos(a) * r, Math.sin(a) * r); } poly(c, p, '#c0e0a0', 0); circ(c, 0, 0, 0.09, '#2a3020', 0); },
    bloodLance: (c) => { ln(c, -0.32, 0.32, 0.22, -0.22, '#ff6070', 0.07); poly(c, [0.34, -0.34, 0.12, -0.26, 0.26, -0.12], '#ff8090', 0); circ(c, -0.2, 0.26, 0.05, '#c02030', 0); },
    reap: (c) => { c.beginPath(); c.arc(0.04, 0.08, 0.3, Math.PI * 1.05, Math.PI * 1.75); c.strokeStyle = '#ff8090'; c.lineWidth = 0.09; c.stroke(); ln(c, 0.04, 0.08, 0.04, 0.38, '#e8e0ff', 0.05); },
    arc: (c) => { c.beginPath(); c.moveTo(-0.32, -0.2); c.lineTo(-0.12, 0.05); c.lineTo(-0.02, -0.12); c.lineTo(0.12, 0.12); c.lineTo(0.2, -0.04); c.lineTo(0.34, 0.2); c.strokeStyle = '#c0e8ff'; c.lineWidth = 0.065; c.stroke(); for (const [x, y] of [[-0.32, -0.2], [-0.02, -0.12], [0.2, -0.04]]) circ(c, x, y, 0.05, '#e8f8ff', 0); },
    glacier: (c) => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ln(c, 0, 0, Math.cos(a) * 0.32, Math.sin(a) * 0.32, '#c0f0ff', 0.05); ln(c, Math.cos(a) * 0.18, Math.sin(a) * 0.18, Math.cos(a + 0.5) * 0.26, Math.sin(a + 0.5) * 0.26, '#c0f0ff', 0.03); } },
    quagmire: (c) => { for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, 0.1 - i * 0.05, 0.32 - i * 0.08, 0.1 - i * 0.02, 0, 0, TAU); c.strokeStyle = '#c0a070'; c.lineWidth = 0.05; c.stroke(); } circ(c, 0.08, -0.18, 0.05, '#c0a070', 0); },
    stasis: (c) => { poly(c, [-0.22, -0.32, 0.22, -0.32, 0, 0, 0.22, 0.32, -0.22, 0.32, 0, 0], '#d0c0ff', 0); ln(c, -0.26, -0.32, 0.26, -0.32, '#e8e0ff', 0.05); ln(c, -0.26, 0.32, 0.26, 0.32, '#e8e0ff', 0.05); },
    gravityWell: (c) => { circ(c, 0, 0, 0.1, '#1a1028', 0.04); for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(0, 0, 0.1 + i * 0.08, i, i + 4.2); c.strokeStyle = '#c0a0ff'; c.lineWidth = 0.045; c.stroke(); } },
    boomerang: (c) => { c.beginPath(); c.moveTo(-0.3, 0.2); c.quadraticCurveTo(0, -0.5, 0.3, 0.2); c.lineTo(0.18, 0.22); c.quadraticCurveTo(0, -0.24, -0.18, 0.22); c.closePath(); fs(c, '#e8e0ff', 0); },
    tether: (c) => { for (const [x, y] of [[-0.24, -0.16], [0.24, 0.16]]) { c.beginPath(); c.arc(x, y, 0.1, 0, TAU); c.strokeStyle = '#d0b0ff'; c.lineWidth = 0.05; c.stroke(); } for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-0.12 + i * 0.08, -0.08 + i * 0.053, 0.05, 0.03, 0.6, 0, TAU); c.strokeStyle = '#e8e0ff'; c.lineWidth = 0.03; c.stroke(); } },
    curse: (c) => { circ(c, 0, -0.04, 0.22, '#c060e0', 0); circ(c, -0.08, -0.06, 0.05, '#1a0a20', 0); circ(c, 0.08, -0.06, 0.05, '#1a0a20', 0); for (let i = 0; i < 4; i++) ln(c, -0.12 + i * 0.08, 0.14, -0.12 + i * 0.08, 0.3 + (i % 2) * 0.06, '#c060e0', 0.04); },
  };
  S.coreIcon = function (core, rar) {
    const key = 'c' + core + rar;
    if (iconCache[key]) return iconCache[key];
    const n = 64, cv = mkCanvas(n), c = cv.getContext('2d');
    c.translate(n / 2, n / 2); c.scale(n, n);
    poly(c, [-0.42, -0.36, 0.42, -0.42, 0.44, 0.4, -0.4, 0.44], '#4a4450', 0.03);
    poly(c, [-0.36, -0.3, 0.36, -0.35, 0.38, 0.34, -0.34, 0.38], '#5e5866', 0);
    const rc = G.RCOL[rar] || '#cfc8bb';
    c.strokeStyle = rc; c.lineWidth = 0.03; c.strokeRect(-0.46, -0.46, 0.92, 0.92);
    c.save(); c.scale(0.8, 0.8); c.globalCompositeOperation = 'source-over';
    glow(c, 0, 0, 0.45, '#9a80ff', 0.35);
    (CORE_GLYPH[core] || CORE_GLYPH.bolt)(c);
    c.restore();
    return (iconCache[key] = cv.toDataURL());
  };
  const imgCache = {};
  S.iconImg = function (it) {
    const url = S.itemIcon(it);
    let im = imgCache[url];
    if (!im) { im = new Image(); im.src = url; imgCache[url] = im; }
    return im.complete ? im : null;
  };
  S.matIcon = function (k) {
    const key = 'mat' + k;
    if (iconCache[key]) return iconCache[key];
    const n = 48, cv = mkCanvas(n), c = cv.getContext('2d');
    c.translate(n / 2, n / 2); c.scale(n, n);
    const M = G.MATS[k], col = M.color;
    glow(c, 0, 0, 0.5, col, M.r >= 3 ? 0.6 : 0.35);
    switch (k) {
      case 'ash': for (const [x, y, r] of [[-0.12, 0.1, 0.16], [0.12, 0.12, 0.14], [0, -0.06, 0.15]]) circ(c, x, y, r, '#8a8478', 0.03); for (let i = 0; i < 4; i++) circ(c, -0.15 + i * 0.1, -0.05 + (i % 2) * 0.12, 0.025, '#ff9040', 0); break;
      case 'whet': poly(c, [-0.34, 0.1, 0.24, -0.22, 0.34, -0.08, -0.22, 0.24], '#b8b0a0', 0.03); ln(c, -0.28, 0.12, 0.26, -0.16, '#e8e0d0', 0.02); break;
      case 'dust': for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.06 + i * 0.03; circ(c, Math.cos(a) * r, Math.sin(a) * r, 0.04 - i * 0.002, col, 0); } break;
      case 'drill': poly(c, [-0.06, -0.34, 0.06, -0.34, 0.04, 0.12, 0, 0.36, -0.04, 0.12], '#c8a070', 0.03); poly(c, [-0.2, -0.36, 0.2, -0.36, 0.16, -0.24, -0.16, -0.24], '#6a4a30', 0.025); break;
      case 'extract': ln(c, -0.3, 0.3, 0.24, -0.24, '#d0e8e0', 0.05); circ(c, 0.26, -0.26, 0.06, col, 0.02); ln(c, -0.3, 0.3, -0.2, 0.2, OL, 0.07); break;
      case 'inscribe': poly(c, [-0.16, -0.06, 0.16, -0.06, 0.2, 0.32, -0.2, 0.32], '#2a3a5a', 0.03); poly(c, [-0.1, -0.06, 0.1, -0.06, 0.08, -0.22, -0.08, -0.22], '#6a5a40', 0.025); circ(c, 0, 0.14, 0.08, col, 0); break;
      case 'corrupt': c.beginPath(); c.moveTo(0, -0.36); c.bezierCurveTo(0.28, -0.04, 0.28, 0.32, 0, 0.32); c.bezierCurveTo(-0.28, 0.32, -0.28, -0.04, 0, -0.36); fs(c, '#a01028', 0.03); circ(c, -0.07, 0.08, 0.05, '#ff6070', 0); break;
      case 'fuse': circ(c, -0.1, 0, 0.18, '#ff70a0', 0.03); circ(c, 0.1, 0, 0.18, '#a070ff', 0.03); circ(c, 0, 0, 0.1, '#ffffff', 0); break;
      case 'prism': poly(c, [0, -0.36, 0.3, 0.26, -0.3, 0.26], '#e0c0ff', 0.03); ln(c, -0.36, 0.0, 0, 0.0, '#ffffff', 0.03); for (const [cc, dy] of [['#ff6060', -0.06], ['#60ff80', 0.04], ['#6080ff', 0.14]]) ln(c, 0.1, 0.04, 0.4, dy + 0.08, cc, 0.025); break;
      default: {
        const sides = k === 'aug' ? 4 : k === 'annul' ? 3 : k === 'chaos' ? 7 : k === 'exalt' ? 5 : k === 'ascend' ? 6 : 8;
        const p = []; for (let i = 0; i < sides; i++) { const a = -Math.PI / 2 + i * TAU / sides; p.push(Math.cos(a) * 0.3, Math.sin(a) * 0.3); }
        poly(c, p, col, 0.035);
        const q = []; for (let i = 0; i < sides; i++) { const a = -Math.PI / 2 + i * TAU / sides; q.push(Math.cos(a) * 0.14, Math.sin(a) * 0.14 - 0.03); }
        poly(c, q, 'rgba(255,255,255,0.35)', 0);
        if (k === 'ascend') { ln(c, 0, 0.16, 0, -0.16, '#fff4e0', 0.05); poly(c, [-0.1, -0.06, 0, -0.2, 0.1, -0.06], '#fff4e0', 0); }
        if (k === 'exalt') circ(c, 0, -0.02, 0.06, '#ffffff', 0);
      }
    }
    return (iconCache[key] = cv.toDataURL());
  };
  S.itemIcon = function (it) {
    if (it.kind === 'mat') return S.matIcon(it.mat);
    if (it.kind === 'oil' || it.kind === 'sup') {
      const key = it.kind + (it.sup || '');
      if (iconCache[key]) return iconCache[key];
      const n = 64, cv = mkCanvas(n), c = cv.getContext('2d');
      c.translate(n / 2, n / 2); c.scale(n, n);
      if (it.kind === 'oil') { glow(c, 0, 0.05, 0.45, '#ffb040', 0.45); poly(c, [-0.14, -0.16, 0.14, -0.16, 0.2, 0.28, -0.2, 0.28], '#7a5a2a', 0.03); poly(c, [-0.06, -0.28, 0.06, -0.28, 0.06, -0.16, -0.06, -0.16], '#5a4020', 0.02); ell(c, 0, 0.1, 0.12, 0.1, '#ffb040', 0); }
      else if (it.sup === 'candle') { glow(c, 0, -0.2, 0.4, '#ffe0a0', 0.6); poly(c, [-0.07, -0.1, 0.07, -0.1, 0.07, 0.32, -0.07, 0.32], '#e8e0d0', 0.02); c.beginPath(); c.moveTo(-0.04, -0.12); c.quadraticCurveTo(0, -0.38, 0.04, -0.12); fs(c, '#ffd060', 0); }
      else { glow(c, 0, -0.1, 0.4, '#c0e0d0', 0.45); for (let i = 0; i < 3; i++) ln(c, -0.12 + i * 0.12, 0.3, -0.08 + i * 0.1, -0.1, '#6a5040', 0.03); c.beginPath(); c.moveTo(0, -0.12); c.bezierCurveTo(0.15, -0.25, -0.15, -0.3, 0.05, -0.42); c.strokeStyle = 'rgba(220,230,230,0.8)'; c.lineWidth = 0.025; c.stroke(); }
      return (iconCache[key] = cv.toDataURL());
    }
    if (it.kind === 'quest') {
      const key = 'quest' + it.id;
      if (iconCache[key]) return iconCache[key];
      const n = 64, cv = mkCanvas(n), c = cv.getContext('2d');
      c.translate(n / 2, n / 2); c.scale(n, n);
      glow(c, 0, 0, 0.5, '#ffd070', 0.6);
      if (it.id === 'q_core') { circ(c, 0, 0.02, 0.2, '#ff6020', 0.03); circ(c, -0.05, -0.03, 0.08, '#ffd080', 0); }
      else if (it.id === 'q_gear') { for (let i = 0; i < 10; i++) { const an = i * TAU / 10; poly(c, [Math.cos(an - 0.15) * 0.22, Math.sin(an - 0.15) * 0.22, Math.cos(an) * 0.32, Math.sin(an) * 0.32, Math.cos(an + 0.15) * 0.22, Math.sin(an + 0.15) * 0.22], '#c8a050', 0.01); } circ(c, 0, 0, 0.22, '#c8a050', 0.03); circ(c, 0, 0, 0.08, '#3a2a10', 0); }
      else if (it.id === 'q_lantern') { poly(c, [-0.12, -0.2, 0.12, -0.2, 0.14, 0.2, -0.14, 0.2], '#c8a050', 0.03); circ(c, 0, 0, 0.08, '#fff0c0', 0); }
      else if (it.id === 'q_wheel') { c.beginPath(); c.arc(0, 0, 0.26, 0, TAU); c.strokeStyle = '#7a5a3a'; c.lineWidth = 0.06; c.stroke(); for (let i = 0; i < 6; i++) { const an = i * TAU / 6; ln(c, 0, 0, Math.cos(an) * 0.26, Math.sin(an) * 0.26, '#8a6a4a', 0.03); } circ(c, 0, 0, 0.06, '#5a4030', 0.02); }
      else if (it.id === 'q_ledger') { poly(c, [-0.24, -0.3, 0.24, -0.3, 0.26, 0.3, -0.22, 0.32], '#3a2a20', 0.03); poly(c, [-0.18, -0.24, 0.18, -0.24, 0.2, 0.24, -0.16, 0.26], '#c8b890', 0); ln(c, -0.1, -0.1, 0.12, -0.1, '#8a1c24', 0.03); ln(c, -0.1, 0.04, 0.12, 0.04, '#3a3a3a', 0.015); }
      else if (it.id === 'q_shard') { poly(c, [0, -0.32, 0.18, -0.02, 0.06, 0.32, -0.16, 0.08], '#b890ff', 0.03); }
      else { poly(c, [-0.22, -0.28, 0.22, -0.28, 0.24, 0.28, -0.2, 0.3], '#8a5a30', 0.03); poly(c, [-0.16, -0.22, 0.16, -0.22, 0.18, 0.22, -0.14, 0.24], '#d8ccb0', 0); for (let i = 0; i < 4; i++) ln(c, -0.1, -0.14 + i * 0.09, 0.12, -0.14 + i * 0.09, '#6a5a48', 0.012); }
      return (iconCache[key] = cv.toDataURL());
    }
    const key = it.kind + (it.base || '') + (it.core || '') + (it.sup || '') + it.rarity + (it.leg || '') + (it.corrupt ? 'c' : '');
    if (iconCache[key]) return iconCache[key];
    if (it.kind === 'tablet') return (iconCache[key] = S.coreIcon(it.core, it.rarity));
    const n = 64, cv = mkCanvas(n), c = cv.getContext('2d');
    c.translate(n / 2, n / 2); c.scale(n, n);
    const rc = it.kind === 'support' ? G.SUPPORTS[it.sup].color : (G.RCOL[it.rarity] || '#cfc8bb');
    if (it.rarity >= 1 || it.kind === 'support') glow(c, 0, 0, 0.5, rc, it.rarity === 3 ? 0.55 : 0.3);
    switch (it.kind) {
      case 'weapon': c.save(); c.rotate(0.75); c.translate(0, it.base === 'spear' ? 0.2 : it.base === 'staff' ? 0.16 : 0.18); c.scale(it.base === 'spear' ? 0.75 : 0.95, it.base === 'spear' ? 0.75 : 0.95); S.weapon(c, it.base, it.rarity, '#9a80ff'); c.restore(); break;
      case 'armor': {
        const col = { robe: '#6a5a80', leather: '#7a5030', mail: '#8a909c', plate: '#b0b8c8', shroud: '#3a3048', ritual: '#7a2a3a', bone: '#d0c8b0', scale: '#4a7a62', spiked: '#6a6a72' }[it.base] || '#888';
        const long = it.base === 'robe' || it.base === 'shroud' || it.base === 'ritual';
        poly(c, [-0.18, -0.3, -0.06, -0.24, 0.06, -0.24, 0.18, -0.3, 0.3, -0.18, 0.22, -0.04, 0.18, -0.08, 0.18, long ? 0.36 : 0.28, -0.18, long ? 0.36 : 0.28, -0.18, -0.08, -0.22, -0.04, -0.3, -0.18], col, 0.03);
        if (it.base === 'bone') for (let i = 0; i < 4; i++) ln(c, -0.14, -0.14 + i * 0.1, 0.14, -0.14 + i * 0.1, '#8a8270', 0.025);
        if (it.base === 'spiked') for (const x of [-0.24, 0.24]) poly(c, [x - 0.04, -0.2, x, -0.36, x + 0.04, -0.2], '#d0d4e0', 0.015);
        if (it.base === 'scale') { c.fillStyle = 'rgba(10,30,20,0.6)'; for (let y = -0.15; y < 0.25; y += 0.08) for (let x = -0.12; x < 0.16; x += 0.08) { c.beginPath(); c.arc(x, y, 0.03, 0, Math.PI); c.fill(); } }
        if (it.base === 'ritual') ln(c, 0, -0.22, 0, 0.34, '#d0a040', 0.03);
        if (it.base === 'mail') { c.fillStyle = 'rgba(20,20,30,0.5)'; for (let y = -0.15; y < 0.25; y += 0.06) for (let x = -0.14; x < 0.16; x += 0.06) c.fillRect(x, y, 0.025, 0.025); }
        if (it.base === 'plate') { ln(c, 0, -0.22, 0, 0.26, 'rgba(255,255,255,0.4)', 0.02); ln(c, -0.16, 0.02, 0.16, 0.02, '#6a7080', 0.02); }
        if (it.base === 'leather') ln(c, -0.18, 0.1, 0.18, 0.1, '#3a2010', 0.04);
        ln(c, -0.06, -0.24, 0.06, -0.24, rc, 0.03);
        break;
      }
      case 'amulet':
        c.beginPath(); c.arc(0, -0.12, 0.22, 0.2, Math.PI - 0.2, true); c.strokeStyle = '#c8a050'; c.lineWidth = 0.025; c.stroke();
        poly(c, [0, 0.02, 0.12, 0.16, 0, 0.32, -0.12, 0.16], { bonependant: '#e0d8c0', amber: '#e89a30', obsidian: '#2a2030', jade: '#50c080', moon: '#c8e0ff' }[it.base] || rc, 0.03);
        if (it.rarity >= 1) ln(c, -0.12, 0.16, 0.12, 0.16, rc, 0.02);
        circ(c, -0.03, 0.12, 0.025, '#ffffff', 0);
        break;
      case 'ring': {
        const band = { ironring: '#9aa0aa', goldring: '#e8c050', moonstone: '#c8d0e0', bloodjade: '#c8a060', amethyst: '#b0a0c0' }[it.base] || '#d8b050';
        const gem = { moonstone: '#d0e8ff', bloodjade: '#d02840', amethyst: '#a060e0', ironring: '#8a8a90' }[it.base];
        c.beginPath(); c.arc(0, 0.08, 0.2, 0, TAU); c.strokeStyle = OL; c.lineWidth = 0.1; c.stroke(); c.strokeStyle = band; c.lineWidth = 0.06; c.stroke();
        poly(c, [0, -0.24, 0.1, -0.12, 0, -0.04, -0.1, -0.12], gem || rc, 0.03);
        if (gem && it.rarity >= 1) circ(c, 0, -0.14, 0.03, rc, 0);
        break;
      }
      case 'helm': {
        const b = it.base;
        if (b === 'hood') { c.beginPath(); c.moveTo(-0.26, 0.3); c.quadraticCurveTo(-0.3, -0.34, 0, -0.34); c.quadraticCurveTo(0.3, -0.34, 0.26, 0.3); c.closePath(); fs(c, '#4a3a5a', 0.03); c.beginPath(); c.ellipse(0, 0.04, 0.14, 0.18, 0, 0, TAU); fs(c, '#120c16', 0); }
        else if (b === 'plague') { circ(c, -0.04, -0.04, 0.22, '#4a4038', 0.03); poly(c, [0.06, -0.06, 0.38, 0.12, 0.06, 0.1], '#d8d0b8', 0.025); circ(c, 0.0, -0.08, 0.05, '#ff5040', 0.015); }
        else if (b === 'bonecrown') { poly(c, [-0.28, 0.16, 0.28, 0.16, 0.26, -0.02, -0.26, -0.02], '#d8d0b8', 0.03); for (let i = -2; i <= 2; i++) poly(c, [i * 0.11 - 0.05, -0.02, i * 0.11, -0.26 - (i === 0 ? 0.08 : 0), i * 0.11 + 0.05, -0.02], '#e8e0c8', 0.02); circ(c, 0, 0.07, 0.04, rc, 0.01); }
        else { c.beginPath(); c.arc(0, 0.08, 0.26, Math.PI, 0); c.lineTo(0.26, 0.2); c.lineTo(-0.26, 0.2); c.closePath(); fs(c, b === 'horned' ? '#6a6058' : '#8a909c', 0.03); ln(c, 0, -0.18, 0, 0.2, 'rgba(255,255,255,0.3)', 0.02); ln(c, -0.18, 0.08, 0.18, 0.08, '#202028', 0.03);
          if (b === 'horned') for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * 0.2, -0.04); c.quadraticCurveTo(sg * 0.42, -0.08, sg * 0.36, -0.36); c.lineTo(sg * 0.26, -0.1); c.closePath(); fs(c, '#e8dcc0', 0.02); } }
        ln(c, -0.12, 0.24, 0.12, 0.24, rc, 0.03);
        break;
      }
      case 'gloves': {
        const col = { wraps: '#a89880', gauntlet: '#8a909c', claws: '#5a4030', runeglove: '#3a3a6a', ashglove: '#5a3a30' }[it.base] || '#888';
        poly(c, [-0.16, 0.3, 0.12, 0.3, 0.14, 0.0, 0.22, -0.12, 0.16, -0.16, 0.1, -0.06, 0.1, -0.3, 0.04, -0.3, 0.02, -0.08, -0.02, -0.32, -0.08, -0.32, -0.08, -0.08, -0.14, -0.28, -0.2, -0.26, -0.18, 0.0], col, 0.03);
        if (it.base === 'claws') for (const x of [0.07, 0.0, -0.08]) poly(c, [x - 0.02, -0.3, x, -0.42, x + 0.02, -0.3], '#e8e0d0', 0.01);
        if (it.base === 'runeglove') circ(c, -0.02, 0.1, 0.05, '#80a0ff', 0.01);
        if (it.base === 'ashglove') glow(c, 0, -0.1, 0.25, '#ff7030', 0.5);
        ln(c, -0.16, 0.24, 0.12, 0.24, rc, 0.03);
        break;
      }
      case 'boots': {
        const col = { sandals: '#a08060', greaves: '#8a909c', stalker: '#2a2430', wader: '#3a5a6a', pilgrim: '#7a6040' }[it.base] || '#888';
        poly(c, [-0.14, -0.32, 0.06, -0.32, 0.06, 0.08, 0.3, 0.16, 0.3, 0.28, -0.14, 0.28], col, 0.03);
        if (it.base === 'greaves') ln(c, -0.04, -0.3, -0.04, 0.06, 'rgba(255,255,255,0.35)', 0.025);
        ln(c, -0.14, -0.22, 0.06, -0.22, rc, 0.03);
        break;
      }
      case 'support': {
        poly(c, [0, -0.32, 0.26, -0.1, 0.18, 0.26, -0.18, 0.26, -0.26, -0.1], rc, 0.035);
        poly(c, [0, -0.32, 0.1, -0.08, 0, 0.26, -0.1, -0.08], 'rgba(255,255,255,0.25)', 0);
        poly(c, [-0.26, -0.1, 0.26, -0.1, 0, -0.32], 'rgba(255,255,255,0.3)', 0);
        break;
      }
    }
    if (it.corrupt) { c.strokeStyle = 'rgba(220,30,50,0.85)'; c.lineWidth = 0.04; c.strokeRect(-0.46, -0.46, 0.92, 0.92); }
    return (iconCache[key] = cv.toDataURL());
  };
})();
