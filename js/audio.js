'use strict';
// Procedural audio: synthesized SFX + adaptive generative music per biome.
(function () {
  const A = G.A = { ctx: null, ready: false, settings: { master: 0.8, music: 0.55, sfx: 0.8, mute: false }, intensity: 0, theme: null, last: {} };
  let ctx, master, sfxBus, musicBus, reverb, revSend, delay, noiseBuf, comp;

  A.load = function (s) { if (s) Object.assign(A.settings, s); A.apply(); };
  A.apply = function () {
    if (!ctx) return;
    const s = A.settings, t = ctx.currentTime;
    master.gain.setTargetAtTime(s.mute ? 0 : s.master, t, 0.05);
    sfxBus.gain.setTargetAtTime(s.sfx, t, 0.05);
    musicBus.gain.setTargetAtTime(s.music * 0.55, t, 0.3);
  };
  A.unlock = function () {
    if (A.ready) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = A.ctx = new AC();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
    master = ctx.createGain(); master.connect(comp);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.connect(master);
    // reverb (generated impulse)
    reverb = ctx.createConvolver();
    const len = ctx.sampleRate * 3, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    reverb.buffer = ir;
    revSend = ctx.createGain(); revSend.gain.value = 0.5; revSend.connect(reverb); reverb.connect(master);
    delay = ctx.createDelay(1.5); delay.delayTime.value = 0.42;
    const fb = ctx.createGain(); fb.gain.value = 0.35; const dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2200;
    delay.connect(dl); dl.connect(fb); fb.connect(delay); dl.connect(musicBus); dl.connect(revSend);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.ready = true;
    A.apply();
    startScheduler();
  };

  // ================================================================ synth primitives
  function out(bus, rev) {
    const g = ctx.createGain();
    g.connect(bus || sfxBus);
    if (rev) { const s = ctx.createGain(); s.gain.value = rev; g.connect(s); s.connect(revSend); }
    return g;
  }
  function env(g, t, a, peak, d, sustain) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain || 0.0001), t + a + d);
  }
  function tone(o) {
    const t = (o.t || ctx.currentTime) + (o.at || 0);
    const osc = ctx.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.glide || o.d || 0.2));
    if (o.det) osc.detune.value = o.det;
    const g = out(o.bus, o.rev);
    let node = osc;
    if (o.lp || o.hp || o.bp) {
      const f = ctx.createBiquadFilter(); f.type = o.lp ? 'lowpass' : o.hp ? 'highpass' : 'bandpass';
      f.frequency.setValueAtTime(o.lp || o.hp || o.bp, t); if (o.q) f.Q.value = o.q;
      if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + (o.d || 0.2));
      osc.connect(f); node = f;
    }
    const vg = ctx.createGain(); node.connect(vg); vg.connect(g);
    env(vg, t, o.a || 0.005, o.v || 0.3, o.d || 0.2);
    osc.start(t); osc.stop(t + (o.a || 0.005) + (o.d || 0.2) + 0.05);
    return osc;
  }
  function noise(o) {
    const t = (o.t || ctx.currentTime) + (o.at || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t); f.Q.value = o.q || 1;
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.d || 0.2));
    const g = out(o.bus, o.rev), vg = ctx.createGain();
    src.connect(f); f.connect(vg); vg.connect(g);
    env(vg, t, o.a || 0.005, o.v || 0.3, o.d || 0.2);
    src.start(t, Math.random() * 1.5); src.stop(t + (o.a || 0.005) + (o.d || 0.2) + 0.05);
  }
  function bell(o) {
    const t = (o.t || ctx.currentTime) + (o.at || 0);
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain();
    car.frequency.value = o.f; mod.frequency.value = o.f * (o.ratio || 3.5);
    mg.gain.setValueAtTime(o.f * (o.index || 2), t); mg.gain.exponentialRampToValueAtTime(1, t + (o.d || 1));
    mod.connect(mg); mg.connect(car.frequency);
    const g = out(o.bus, o.rev != null ? o.rev : 0.4), vg = ctx.createGain();
    car.connect(vg); vg.connect(g);
    env(vg, t, o.a || 0.003, o.v || 0.2, o.d || 1);
    car.start(t); mod.start(t); car.stop(t + (o.d || 1) + 0.1); mod.stop(t + (o.d || 1) + 0.1);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ================================================================ sound effects
  const SFX = A.SFX = {
    step: (o) => {
      const t = o && o.tile;
      if (t === G.T.WATER) { noise({ f: 900, f2: 400, q: 2, v: 0.12, d: 0.18 }); tone({ f: rnd(300, 500), f2: 900, v: 0.05, d: 0.08, at: 0.03 }); }
      else if (t === G.T.METAL) { tone({ f: rnd(900, 1200), type: 'triangle', v: 0.05, d: 0.08 }); noise({ f: 3000, q: 3, v: 0.05, d: 0.04 }); }
      else if (t === G.T.GRASS || t === G.T.BRAMBLE) noise({ type: 'highpass', f: 3500, v: 0.07, d: 0.09 });
      else if (t === G.T.ICE) tone({ f: rnd(1800, 2400), type: 'triangle', v: 0.03, d: 0.06 });
      else if (t === G.T.MUD) { noise({ f: 300, f2: 150, q: 3, v: 0.12, d: 0.15 }); }
      else noise({ type: 'lowpass', f: rnd(500, 700), v: 0.1, d: 0.06 });
    },
    swing: (o) => {
      const w = o && o.w;
      const low = w === 'hammer' || w === 'axe' ? 0.6 : w === 'dagger' ? 1.6 : 1;
      noise({ f: 1800 * low, f2: 500 * low, q: 1.5, v: 0.18, d: w === 'whirl' ? 0.35 : 0.15, a: 0.02 });
    },
    hit: (o) => {
      const n = (o && o.n) || 1;
      tone({ f: 160, f2: 50, v: 0.28 + Math.min(0.25, n * 0.04), d: 0.14 });
      noise({ type: 'lowpass', f: 1400, v: 0.22, d: 0.08 });
      if (n >= 4) tone({ f: 70, f2: 35, v: 0.3, d: 0.3 });
    },
    bonehit: () => { for (let i = 0; i < 3; i++) noise({ f: rnd(2000, 3500), q: 6, v: 0.12, d: 0.03, at: i * 0.025 }); tone({ f: 140, f2: 60, v: 0.18, d: 0.08 }); },
    hurt: () => { tone({ f: 120, f2: 45, v: 0.45, d: 0.25 }); noise({ type: 'lowpass', f: 900, v: 0.3, d: 0.18 }); tone({ f: 220, f2: 150, type: 'sawtooth', lp: 700, v: 0.08, d: 0.18 }); },
    block: () => { bell({ f: 820, ratio: 2.76, index: 3, v: 0.12, d: 0.35, rev: 0.2 }); noise({ f: 4000, q: 4, v: 0.08, d: 0.05 }); },
    die: (o) => {
      if (o && o.bone) { for (let i = 0; i < 6; i++) noise({ f: rnd(1500, 4000), q: 8, v: 0.1, d: 0.04, at: i * rnd(0.03, 0.06) }); return; }
      if (o && o.slime) { tone({ f: 300, f2: 80, v: 0.2, d: 0.3, type: 'sine' }); noise({ f: 600, f2: 200, q: 4, v: 0.15, d: 0.3 }); return; }
      tone({ f: 200, f2: 40, type: 'sawtooth', lp: 600, lp2: 120, v: 0.18, d: 0.45 }); noise({ type: 'lowpass', f: 800, f2: 150, v: 0.2, d: 0.4 });
      if (o && o.big) { tone({ f: 60, f2: 25, v: 0.5, d: 1.5, rev: 0.5 }); bell({ f: 110, ratio: 1.4, index: 4, v: 0.25, d: 3 }); }
    },
    boom: (o) => {
      const big = !(o && o.small);
      noise({ type: 'lowpass', f: big ? 1800 : 2500, f2: 120, v: big ? 0.6 : 0.3, d: big ? 0.9 : 0.4, rev: 0.25 });
      tone({ f: big ? 90 : 140, f2: 30, v: big ? 0.6 : 0.3, d: big ? 0.6 : 0.3 });
    },
    fire: () => { noise({ f: 700, f2: 2400, q: 1, v: 0.14, d: 0.35, a: 0.05 }); for (let i = 0; i < 4; i++) noise({ f: rnd(2500, 5000), q: 10, v: 0.05, d: 0.02, at: rnd(0, 0.3) }); },
    frost: () => { for (let i = 0; i < 4; i++) bell({ f: rnd(1800, 3200), ratio: 1.5, index: 1, v: 0.05, d: 0.5, at: i * 0.04, rev: 0.5 }); noise({ type: 'highpass', f: 5000, v: 0.08, d: 0.2 }); },
    zap: () => { const o = tone({ f: rnd(200, 400), type: 'sawtooth', v: 0.12, d: 0.18, hp: 400 }); if (o) for (let i = 0; i < 6; i++) o.frequency.setValueAtTime(rnd(150, 1500), ctx.currentTime + i * 0.025); noise({ type: 'highpass', f: 3000, v: 0.12, d: 0.15 }); },
    poison: () => { for (let i = 0; i < 5; i++) tone({ f: rnd(300, 700), f2: rnd(800, 1400), v: 0.06, d: 0.06, at: i * rnd(0.03, 0.07) }); },
    bleed: () => { noise({ f: 900, f2: 300, q: 5, v: 0.18, d: 0.15 }); tone({ f: 300, f2: 120, v: 0.08, d: 0.12 }); },
    stone: () => { noise({ type: 'lowpass', f: 500, f2: 120, v: 0.3, d: 0.35 }); tone({ f: 80, f2: 45, v: 0.3, d: 0.3 }); },
    void: () => { tone({ f: 120, f2: 600, type: 'sine', v: 0.15, d: 0.4, a: 0.25, rev: 0.6 }); tone({ f: 123, f2: 590, type: 'triangle', v: 0.08, d: 0.4, a: 0.25 }); },
    blink: () => { tone({ f: 1400, f2: 300, type: 'sine', v: 0.12, d: 0.25, rev: 0.5 }); tone({ f: 300, f2: 1400, type: 'sine', v: 0.08, d: 0.25, at: 0.12, rev: 0.5 }); },
    shatter: () => { noise({ type: 'highpass', f: 2500, v: 0.3, d: 0.25 }); for (let i = 0; i < 5; i++) bell({ f: rnd(2000, 4500), ratio: 2.2, index: 1.5, v: 0.06, d: 0.4, at: i * 0.02 }); },
    steam: () => noise({ type: 'highpass', f: 2500, f2: 5000, v: 0.12, d: 0.6, a: 0.05 }),
    proj: (o) => { tone({ f: (o && o.hook) ? 500 : 1100, f2: 300, type: (o && o.hook) ? 'square' : 'sine', lp: 2500, v: 0.1, d: 0.15 }); noise({ f: 2500, f2: 900, q: 2, v: 0.08, d: 0.15 }); if (o && o.hook) for (let i = 0; i < 4; i++) noise({ f: 4000, q: 8, v: 0.06, d: 0.02, at: 0.04 * i }); },
    arrow: () => { tone({ f: 220, f2: 180, type: 'triangle', v: 0.12, d: 0.12 }); noise({ f: 3000, f2: 1200, q: 3, v: 0.1, d: 0.12, at: 0.02 }); },
    beam: (o) => { tone({ f: (o && o.low) ? 110 : 220, type: 'sawtooth', lp: 1600, v: 0.12, d: 0.35, a: 0.02 }); tone({ f: (o && o.low) ? 111 : 221, type: 'sawtooth', lp: 1600, det: 15, v: 0.1, d: 0.35, a: 0.02 }); },
    lob: () => noise({ f: 500, f2: 1800, q: 2, v: 0.1, d: 0.25 }),
    cast: (o) => {
      const el = o && o.el;
      if (el === 'fire') SFX.fire(); else if (el === 'frost') SFX.frost(); else if (el === 'storm') SFX.zap(); else if (el === 'poison') SFX.poison(); else if (el === 'void') SFX.void(); else if (el === 'earth') SFX.stone(); else if (el === 'bleed') SFX.bleed();
      tone({ f: 440, f2: 880, type: 'triangle', v: 0.05, d: 0.15, rev: 0.4 });
    },
    summon: () => { for (const m of [45, 48, 52]) tone({ f: mtof(m), type: 'sawtooth', lp: 500, v: 0.05, d: 0.8, a: 0.3, rev: 0.6 }); },
    shield: () => { tone({ f: 600, f2: 1200, type: 'sine', v: 0.08, d: 0.4, rev: 0.6 }); bell({ f: 1500, ratio: 2, index: 1, v: 0.04, d: 0.6 }); },
    gold: () => { bell({ f: rnd(1900, 2200), ratio: 3.1, index: 1.2, v: 0.07, d: 0.25, rev: 0.2 }); bell({ f: rnd(2400, 2700), ratio: 3.1, index: 1.2, v: 0.06, d: 0.25, at: 0.06, rev: 0.2 }); },
    loot: (o) => {
      const r = o ? o.r : 0;
      if (r <= 0) { tone({ f: 600, f2: 400, type: 'triangle', v: 0.05, d: 0.1 }); return; }
      if (r === 1) { bell({ f: 880, v: 0.08, d: 0.5 }); bell({ f: 1320, v: 0.06, d: 0.5, at: 0.08 }); return; }
      if (r === 2) { [880, 1108, 1320, 1760].forEach((f, i) => bell({ f, v: 0.08, d: 0.7, at: i * 0.07 })); return; }
      // legendary drop: the moment
      tone({ f: 55, f2: 110, type: 'sine', v: 0.35, d: 1.2, a: 0.05, rev: 0.6 });
      [523, 659, 784, 1046, 1318].forEach((f, i) => bell({ f, ratio: 2.01, index: 1.5, v: 0.1, d: 1.8, at: i * 0.09, rev: 0.7 }));
      for (const m of [60, 64, 67, 72]) tone({ f: mtof(m), type: 'sawtooth', lp: 1800, v: 0.03, d: 2, a: 0.4, rev: 0.8 });
    },
    pickup: () => { tone({ f: 500, f2: 900, type: 'triangle', v: 0.06, d: 0.1 }); },
    heal: () => { for (let i = 0; i < 3; i++) tone({ f: 200 + i * 40, f2: 120, v: 0.08, d: 0.08, at: i * 0.09 }); [523, 659, 784].forEach((f, i) => bell({ f, v: 0.05, d: 0.8, at: 0.25 + i * 0.05, rev: 0.6 })); },
    chest: () => { tone({ f: 90, f2: 140, type: 'sawtooth', lp: 400, v: 0.12, d: 0.5 }); SFX.gold(); setTimeout(() => A.ready && SFX.gold(), 120); },
    descend: () => { tone({ f: 55, f2: 41, type: 'sawtooth', lp: 300, v: 0.25, d: 2.5, a: 0.3, rev: 0.8 }); bell({ f: 220, ratio: 1.41, index: 3, v: 0.2, d: 3.5 }); },
    combo: () => { [659, 784, 988].forEach((f, i) => bell({ f, ratio: 2, index: 1.2, v: 0.09, d: 0.6, at: i * 0.07, rev: 0.5 })); },
    discover: () => bell({ f: 1318, ratio: 2, index: 0.8, v: 0.05, d: 0.6, rev: 0.6 }),
    bell: () => { bell({ f: 98, ratio: 2.76, index: 5, v: 0.45, d: 5, rev: 0.8 }); bell({ f: 196, ratio: 2.4, index: 3, v: 0.2, d: 4 }); },
    tesla: () => { SFX.zap(); tone({ f: 60, type: 'sawtooth', lp: 400, v: 0.2, d: 0.4 }); },
    portal: () => { tone({ f: 300, f2: 900, type: 'sine', v: 0.1, d: 0.35 }); tone({ f: 450, f2: 200, type: 'triangle', v: 0.06, d: 0.35 }); },
    rumble: () => { noise({ type: 'lowpass', f: 300, v: 0.35, d: 0.8, a: 0.05 }); tone({ f: 50, v: 0.25, d: 0.8 }); },
    fall: () => tone({ f: 900, f2: 120, type: 'sine', v: 0.1, d: 0.7 }),
    clang: () => SFX.block(),
    ui: () => tone({ f: 800, f2: 600, type: 'triangle', v: 0.04, d: 0.05 }),
    deny: () => tone({ f: 180, f2: 140, type: 'square', lp: 900, v: 0.06, d: 0.12 }),
    pdeath: () => { tone({ f: 110, f2: 40, type: 'sawtooth', lp: 500, v: 0.3, d: 3, rev: 0.8 }); bell({ f: 73, ratio: 2.7, index: 4, v: 0.35, d: 6 }); },
    victory: () => { [392, 523, 659, 784, 1046].forEach((f, i) => bell({ f, v: 0.12, d: 2, at: i * 0.15, rev: 0.7 })); },
    growl: (o) => { const f = (o && o.f) || 90; tone({ f, f2: f * 0.7, type: 'sawtooth', lp: 500, v: 0.1, d: 0.25 }); noise({ f: f * 4, q: 3, v: 0.06, d: 0.2 }); },
    charge: () => { noise({ type: 'lowpass', f: 400, v: 0.25, d: 0.4 }); for (let i = 0; i < 4; i++) tone({ f: 70, f2: 40, v: 0.15, d: 0.08, at: i * 0.08 }); },
    rune: () => { [880, 1175].forEach((f, i) => bell({ f, v: 0.05, d: 0.6, at: i * 0.05 })); },
    twist: () => tone({ f: 300, f2: 700, type: 'triangle', v: 0.08, d: 0.25 }),
    craft: () => { bell({ f: 330, ratio: 2.76, index: 2.5, v: 0.12, d: 1.2, rev: 0.5 }); noise({ f: 3500, q: 3, v: 0.08, d: 0.06 }); tone({ f: 110, f2: 70, type: 'sawtooth', lp: 500, v: 0.08, d: 0.3 }); },
    salvage: () => { noise({ type: 'lowpass', f: 1200, f2: 300, v: 0.2, d: 0.3 }); for (let i = 0; i < 3; i++) noise({ f: rnd(2500, 4500), q: 8, v: 0.05, d: 0.03, at: 0.05 + i * 0.04 }); },
    levelup: () => { [392, 523, 784].forEach((f, i) => bell({ f, ratio: 2, index: 1, v: 0.07, d: 1.2, at: i * 0.09, rev: 0.7 })); tone({ f: 196, f2: 392, type: 'sine', v: 0.06, d: 0.5, rev: 0.6 }); },
    roar: () => { tone({ f: 70, f2: 40, type: 'sawtooth', lp: 400, v: 0.35, d: 1.6, rev: 0.7 }); noise({ type: 'lowpass', f: 700, f2: 150, v: 0.35, d: 1.4, a: 0.1 }); bell({ f: 55, ratio: 1.41, index: 6, v: 0.25, d: 3 }); },
    raise: () => { for (let i = 0; i < 4; i++) noise({ f: rnd(1500, 3000), q: 7, v: 0.08, d: 0.04, at: i * 0.06 }); tone({ f: 90, f2: 180, type: 'sawtooth', lp: 600, v: 0.1, d: 0.6, a: 0.2, rev: 0.7 }); },
    legend: () => SFX.loot({ r: 3 }),
  };
  A.play = function (name, o) {
    if (!A.ready || A.settings.mute) return;
    const now = performance.now();
    const k = name + (o && o.tile != null ? o.tile : '');
    if (A.last[k] && now - A.last[k] < 45) return;
    A.last[k] = now;
    try { if (SFX[name]) SFX[name](o); } catch (e) { /* audio errors never break the game */ }
  };

  const BONE = { archer: 1, knight: 1, bonelet: 1, regent: 1, gargoyle: 1 };
  const SLIME = { slime: 1, slimelet: 1, mother: 1, toad: 1, leech: 1, sporeling: 1, host: 1, bloater: 1 };
  // map a render FX event to sound
  A.onFx = function (ev, st) {
    if (!A.ready) return;
    switch (ev.type) {
      case 'dmg': if (ev.pl) A.play('hurt'); else { const e = st && st.ents.find((x) => x.id === ev.id); if (e && BONE[e.type]) A.play('bonehit'); else A.play('hit', { n: ev.n }); } break;
      case 'die': if (ev.ekind === 'obj') break; A.play('die', { bone: BONE[ev.etype], slime: SLIME[ev.etype], big: ev.big }); break;
      case 'boom': if (ev.ring) { if (ev.implode) A.play('void'); else A.play('swing', { w: 'whirl' }); } else A.play('boom', { small: ev.small || ev.r === 0 }); break;
      case 'fire': A.play('fire'); break;
      case 'frost': A.play('frost'); break;
      case 'zap': A.play('zap'); break;
      case 'shatter': A.play('shatter'); break;
      case 'steam': A.play('steam'); break;
      case 'proj': A.play('proj', { hook: ev.hook }); break;
      case 'eproj': if (ev.beam) A.play('beam', { low: true }); else if (ev.fx === 'web' || ev.fx === 'banish' || ev.fx === 'hook') A.play('proj', { hook: ev.fx === 'hook' }); else A.play('arrow'); break;
      case 'beam': A.play('beam'); break;
      case 'lob': A.play('lob'); break;
      case 'leap': A.play('swing', { w: 'hammer' }); break;
      case 'blink': A.play('blink'); break;
      case 'bump': A.play('stone'); break;
      case 'clang': A.play('block'); break;
      case 'fall': A.play('fall'); break;
      case 'stone': case 'crumble': A.play('stone'); break;
      case 'rift': A.play('void'); break;
      case 'shield': A.play('shield'); break;
      case 'summon': A.play('summon'); break;
      case 'loot': A.play('loot', { r: ev.r }); break;
      case 'gold': A.play('gold'); break;
      case 'heal': A.play('heal'); break;
      case 'swing': A.play('swing', { w: ev.w }); break;
      case 'eattack': A.play('growl', { f: 70 + (ev.id % 5) * 20 }); break;
      case 'charge': A.play('charge'); break;
      case 'cone': A.play('fire'); break;
      case 'twist': A.play('twist'); break;
      case 'runeset': A.play('rune'); break;
      case 'combo': A.play('combo'); break;
      case 'pdeath': A.play('pdeath'); break;
      case 'text': if (ev.t === '格擋 ' || /^格擋/.test(ev.t)) A.play('block'); break;
      case 'step': A.play('step', { tile: ev.tile }); break;
      case 'skill': A.play('cast', { el: ev.el }); if (!ev.el) A.play('swing', { w: 'dagger' }); break;
      case 'bell': A.play('bell'); break;
      case 'pickup': A.play('pickup'); break;
      case 'chest': A.play('chest'); break;
      case 'levelup': A.play('levelup'); break;
      case 'roar': A.play('roar'); break;
      case 'raise': A.play('raise'); break;
      case 'ehit': if (ev.el === 'bleed') A.play('bleed'); else if (ev.el === 'poison') A.play('poison'); else if (ev.el === 'earth') A.play('stone'); break;
    }
  };

  // ================================================================ music
  // Each theme: root midi, scale (semitones), progression of scale degrees, tempo, timbres, specials.
  const THEMES = {
    title: { root: 45, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 5, 4], bpm: 48, pad: 'saw', lead: 'bell', dens: 0.2, lp: 700, special: 'choir' },
    crypt: { root: 45, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 5, 1, 6], bpm: 54, pad: 'organ', lead: 'bell', dens: 0.25, lp: 800, special: 'choir' },
    mire: { root: 47, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 0, 6], bpm: 52, pad: 'saw', lead: 'pluck', dens: 0.3, lp: 500, special: 'bubbles' },
    forge: { root: 43, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 1, 4, 0], bpm: 72, pad: 'saw', lead: 'pluck', dens: 0.28, lp: 700, special: 'anvil' },
    glacier: { root: 50, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 5, 3, 4], bpm: 48, pad: 'glass', lead: 'bell', dens: 0.32, lp: 1800, special: 'sparkle' },
    fungal: { root: 48, scale: [0, 2, 3, 6, 7, 9, 10], prog: [0, 3, 1, 4], bpm: 58, pad: 'wobble', lead: 'pluck', dens: 0.38, lp: 1000, special: 'drip' },
    storm: { root: 49, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 6, 1, 4], bpm: 86, pad: 'saw', lead: 'arp', dens: 0.5, lp: 1300, special: 'thunder' },
    void: { root: 44, scale: [0, 1, 4, 5, 6, 8, 11], prog: [0, 1, 4, 3], bpm: 44, pad: 'glass', lead: 'bell', dens: 0.22, lp: 1100, special: 'swell' },
  };
  A.THEMES = THEMES;
  let sched = null, nextTime = 0, beat = 0, cur = null, padVoices = [], boss = false;
  A.setTheme = function (name, isBoss) {
    if (!THEMES[name]) name = 'crypt';
    boss = !!isBoss;
    if (A.theme === name) return;
    A.theme = name;
    cur = THEMES[name];
    beat = 0;
  };
  A.setIntensity = function (v) { A.intensity = v; };
  let combatLevel = 0;
  function startScheduler() {
    if (sched) return;
    nextTime = ctx.currentTime + 0.1;
    sched = setInterval(tick, 60);
  }
  function chordNotes(th, deg) {
    const sc = th.scale, n = [];
    for (const k of [0, 2, 4]) { const d = deg + k; n.push(th.root + sc[d % 7] + 12 * Math.floor(d / 7)); }
    return n;
  }
  function padChord(th, notes, t, dur) {
    for (const v of padVoices) { try { v.g.gain.setTargetAtTime(0.0001, t, 0.6); v.o.stop(t + 3); } catch (e) { /* ignore */ } }
    padVoices = [];
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = th.lp;
    const bus = ctx.createGain(); bus.gain.value = 1; lp.connect(bus); bus.connect(musicBus);
    const rs = ctx.createGain(); rs.gain.value = 0.7; bus.connect(rs); rs.connect(revSend);
    for (const m of notes.concat([notes[0] - 12])) {
      for (const det of th.pad === 'glass' ? [0] : [-8, 8]) {
        const o = ctx.createOscillator();
        o.type = th.pad === 'organ' ? 'square' : th.pad === 'glass' ? 'sine' : th.pad === 'wobble' ? 'triangle' : 'sawtooth';
        o.frequency.value = mtof(m); o.detune.value = det;
        if (th.pad === 'wobble') { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 0.3 + Math.random() * 0.3; lg.gain.value = 12; l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + dur + 4); }
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(th.pad === 'glass' ? 0.035 : 0.022, t + 1.2);
        o.connect(g); g.connect(lp);
        o.start(t); o.stop(t + dur + 4);
        padVoices.push({ o, g });
      }
    }
  }
  function leadNote(th, t, m, kind, vol) {
    const f = mtof(m);
    if (kind === 'bell') bell({ f, ratio: 3.01, index: 1.4, v: 0.05 * vol, d: 2.2, t, bus: musicBus, rev: 0.8 });
    else if (kind === 'pluck') tone({ f, type: 'triangle', v: 0.06 * vol, d: 0.6, t, bus: musicBus, rev: 0.5, lp: 2000, lp2: 300 });
    else tone({ f, type: 'square', v: 0.035 * vol, d: 0.25, t, bus: musicBus, rev: 0.3, lp: 1800, lp2: 500 });
  }
  function drum(t, kind, vol) {
    if (kind === 'kick') tone({ f: 120, f2: 38, v: 0.32 * vol, d: 0.28, t, bus: musicBus });
    else if (kind === 'tom') tone({ f: 160, f2: 80, v: 0.18 * vol, d: 0.22, t, bus: musicBus, rev: 0.3 });
    else if (kind === 'hat') noise({ type: 'highpass', f: 7000, v: 0.05 * vol, d: 0.04, t, bus: musicBus });
    else if (kind === 'anvil') { bell({ f: 1180, ratio: 2.41, index: 2.5, v: 0.06 * vol, d: 0.5, t, bus: musicBus, rev: 0.4 }); }
    else if (kind === 'thunder') noise({ type: 'lowpass', f: 400, f2: 80, v: 0.3 * vol, d: 2.5, t, bus: musicBus, rev: 0.8 });
  }
  function tick() {
    if (!A.ready || !cur) return;
    const th = boss ? Object.assign({}, cur, { bpm: cur.bpm * 1.3 }) : cur;
    const spb = 60 / th.bpm / 2; // eighth notes
    const target = A.intensity > 0 || boss ? 1 : 0;
    combatLevel += (target - combatLevel) * 0.08;
    while (nextTime < ctx.currentTime + 0.25) {
      const t = nextTime, step = beat % 64, bar = Math.floor(beat / 8) % th.prog.length;
      const deg = th.prog[bar];
      const notes = chordNotes(th, deg);
      if (beat % 8 === 0) padChord(th, notes, t, spb * 8);
      // bass
      if (beat % 8 === 0) tone({ f: mtof(notes[0] - 24), type: 'triangle', v: 0.13, d: spb * 7, t, bus: musicBus, lp: 400 });
      // abyssal drone: a low root that never resolves, and a rare dissonant whisper
      if (beat % 32 === 0) { tone({ f: mtof(th.root - 24), type: 'sawtooth', lp: 160, v: 0.05, a: 2, d: spb * 30, t, bus: musicBus, rev: 0.6 }); tone({ f: mtof(th.root - 24) * 1.005, type: 'sawtooth', lp: 160, v: 0.04, a: 2, d: spb * 30, t, bus: musicBus }); }
      if (beat % 64 === 40 && Math.random() < 0.6) tone({ f: mtof(th.root + 6 + 12), type: 'sine', v: 0.018, a: 2.5, d: 1.5, t, bus: musicBus, rev: 0.95 });
      // melody
      const dens = th.dens * (0.6 + combatLevel * 0.6);
      if (th.lead === 'arp') { if (beat % 1 === 0 && Math.random() < 0.7) leadNote(th, t, notes[beat % 3] + 12, 'arp', 0.8); }
      else if (Math.random() < dens * (beat % 2 === 0 ? 0.6 : 0.25)) {
        const d = deg + [0, 2, 4, 5, 7, 9][Math.floor(Math.random() * 6)];
        leadNote(th, t, th.root + 12 + th.scale[d % 7] + 12 * Math.floor(d / 7), th.lead, 1);
      }
      // specials (ambience)
      if (th.special === 'anvil' && (beat % 8 === 0 || beat % 8 === 5)) drum(t, 'anvil', 0.6);
      if (th.special === 'thunder' && Math.random() < 0.012) drum(t, 'thunder', 0.8);
      if (th.special === 'bubbles' && Math.random() < 0.12) tone({ f: rnd(200, 500), f2: rnd(600, 1200), v: 0.025, d: 0.08, t, bus: musicBus, rev: 0.4 });
      if (th.special === 'drip' && Math.random() < 0.08) bell({ f: rnd(1500, 2500), ratio: 1.01, index: 0.3, v: 0.03, d: 0.4, t, bus: musicBus, rev: 0.7 });
      if (th.special === 'sparkle' && Math.random() < 0.1) bell({ f: rnd(2500, 4000), ratio: 2, index: 0.5, v: 0.02, d: 1, t, bus: musicBus, rev: 0.8 });
      if (th.special === 'swell' && beat % 16 === 8) tone({ f: mtof(notes[1] + 12), type: 'sine', v: 0.04, a: 1.5, d: 0.4, t, bus: musicBus, rev: 0.9 });
      if (th.special === 'choir' && beat % 16 === 0) for (const m of notes) tone({ f: mtof(m + 12), type: 'sawtooth', lp: 900, v: 0.012, a: 1.2, d: 2.5, t, bus: musicBus, rev: 0.9 });
      // combat layer
      if (combatLevel > 0.05) {
        const v = combatLevel;
        if (step % 8 === 0 || step % 8 === 3 || (boss && step % 8 === 6)) drum(t, 'kick', v);
        if (step % 8 === 4) drum(t, 'tom', v * 0.8);
        if (beat % 1 === 0) drum(t, 'hat', v * (beat % 2 ? 0.5 : 1));
        if (beat % 2 === 0) tone({ f: mtof(notes[0] - 12 + (beat % 4 === 2 ? 7 : 0)), type: 'sawtooth', lp: 500, v: 0.035 * v, d: spb * 1.6, t, bus: musicBus });
      }
      nextTime += spb;
      beat++;
    }
  }
})();
