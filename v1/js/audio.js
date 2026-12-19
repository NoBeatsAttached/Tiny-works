// Sound. Owned by Interface & Sound. Everything is synthesised; one shared D major pentatonic scale.
window.TW = window.TW || {};
(function () {
  'use strict';
  const SCALE = [0, 2, 4, 7, 9]; // pentatonic steps: any two notes get along
  const hz = deg => 293.66 * Math.pow(2, Math.floor(deg / 5) + SCALE[((deg % 5) + 5) % 5] / 12); // degree 0 = D4
  const ORDER = ['wood', 'plank', 'toy', 'music'];

  // The instrument rack works on any AudioContext, so dev/ui.html can render it offline and measure it.
  TW.createSynth = function (ctx, random) {
    const rnd = random || Math.random;
    const out = ctx.createGain(), comp = ctx.createDynamicsCompressor(), sfx = ctx.createGain(), music = ctx.createGain();
    comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    out.gain.value = 0.6; sfx.gain.value = 1; music.gain.value = 1;
    const echo = ctx.createDelay(1), back = ctx.createGain(), soft = ctx.createBiquadFilter(), wet = ctx.createGain();
    echo.delayTime.value = 0.42; back.gain.value = 0.28; soft.type = 'lowpass'; soft.frequency.value = 1800; wet.gain.value = 0.3;
    music.connect(wet).connect(echo).connect(soft).connect(comp); soft.connect(back).connect(echo);
    sfx.connect(comp); music.connect(comp); comp.connect(out).connect(ctx.destination);

    let ends = []; // when each sounding partial stops, so a burst can never pile up
    // partials: [ratio, level, decay share]. Upper partials fade first, like struck wood or a steel comb.
    const MARIMBA = [[1, 1, 1], [3.93, 0.16, 0.25]], BOX = [[1, 1, 1], [2, 0.22, 0.6], [5.04, 0.06, 0.18]], PAD = [[1, 1, 1], [2, 0.12, 1]];
    function note(bus, deg, t, level, len, kind, attack) {
      ends = ends.filter(e => e > t);
      if (ends.length >= 64) return;
      const a = attack || 0.005, f0 = hz(deg);
      kind.forEach(([ratio, amp, share]) => {
        if (f0 * ratio > 9000) return;
        const o = ctx.createOscillator(), g = ctx.createGain(), end = t + a + len * share;
        o.frequency.value = f0 * ratio;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * amp, t + a);
        g.gain.setTargetAtTime(0, t + a, len * share / 6); g.gain.setValueAtTime(level * amp * Math.exp(-6), end); g.gain.linearRampToValueAtTime(0, end + 0.02);
        o.connect(g).connect(bus); o.start(t); o.stop(end + 0.04);
        ends.push(end); o.onended = () => g.disconnect();
      });
    }
    const run = (degs, t, gap, level, len, kind) => degs.forEach((d, i) => note(sfx, d, t + i * gap, level, len, kind));
    const at = id => Math.max(0, ORDER.indexOf(id));
    let climb = 0, lastBuy = -9;

    const EFFECTS = { // minimum gap in seconds, then the sound
      click:        [0.04, t => note(sfx, 7, t, 0.07, 0.12, MARIMBA)],
      tap:          [0.05, (t, p) => note(sfx, at(p.id) + [0, 2, 3][Math.floor(rnd() * 3)], t, 0.2, 0.3, MARIMBA)],
      buy:          [0.06, (t, p) => { climb = t - lastBuy < 0.6 ? (climb + 1) % 8 : 0; lastBuy = t; note(sfx, at(p.id) + climb, t, 0.18, 0.28, MARIMBA); note(sfx, at(p.id) + climb + 5, t + 0.045, 0.09, 0.3, BOX); }],
      sell:         [0.45, (t, p) => note(sfx, 12 + at(p.id), t, 0.022, 0.25, BOX)],
      hire:         [0.2, t => run([2, 5, 4, 7], t, 0.09, 0.16, 0.45, MARIMBA)],
      milestone:    [0.25, (t, p) => run([5, 7, 8, 10].map(d => d + (at(p.id) % 2)), t, 0.075, 0.13, 0.7, BOX)],
      unlock:       [0.3, t => { run([0, 3, 5, 8, 10], t, 0.1, 0.15, 0.8, BOX); note(sfx, -5, t, 0.2, 0.9, MARIMBA); }],
      boostStart:   [0.3, t => run([0, 1, 2, 3, 4, 5, 7, 10], t, 0.042, 0.12, 0.35, MARIMBA)],
      boostEnd:     [0.3, t => run([5, 3, 0], t, 0.1, 0.08, 0.4, MARIMBA)],
      order:        [0.4, t => run([8, 5], t, 0.2, 0.14, 0.9, BOX)],
      orderDone:    [0.3, t => run([5, 8, 10, 12], t, 0.065, 0.14, 0.6, BOX)],
      orderExpired: [0.4, t => run([2, 0], t, 0.16, 0.08, 0.5, MARIMBA)],
      franchise:    [1, t => { run([0, 2, 3, 5, 7, 8, 10, 12, 15], t, 0.11, 0.13, 1.3, BOX); run([-5, 0], t, 0.45, 0.2, 1.4, MARIMBA); }]
    };
    const last = {};
    function play(name, payload, when) {
      const fx = EFFECTS[name], t = (when === undefined ? ctx.currentTime : when) + 0.005;
      if (!fx || (last[name] !== undefined && t - last[name] < fx[0])) return false;
      last[name] = t; fx[1](t, payload || {}); return true;
    }

    // Music: eighth notes, four-bar rounds. A short tune is made up, repeated with small changes, then replaced.
    const STEP = 60 / 76 / 2, ROOTS = [0, -1, -2, -3], CHORDS = [[0, 2, 3], [-1, 1, 4], [0, 1, 3], [-2, 1, 4]];
    let tune = [];
    function compose() {
      let d = 5 + Math.floor(rnd() * 3); tune = [];
      for (let i = 0; i < 16; i++) {
        const strong = i % 4 === 0;
        if (rnd() < (strong ? 0.85 : i % 2 ? 0.18 : 0.42)) { d = Math.max(3, Math.min(11, d + Math.floor(rnd() * 5) - 2)); tune.push(d); } else tune.push(null);
      }
    }
    function step(n, t, layers) {
      if (n % 128 === 0 || !tune.length) compose();
      const bar = Math.floor(n / 8) % 4, s = n % 8, m = tune[n % 16], chord = CHORDS[bar];
      if (m !== null && rnd() < 0.9) note(music, m + (rnd() < 0.08 ? 1 : 0), t + rnd() * 0.012, 0.055 + (s ? 0 : 0.012), 1.5, BOX);
      if (layers > 1 && (s === 0 || s === 5)) note(music, ROOTS[bar] - 5, t, s ? 0.05 : 0.08, 1.1, MARIMBA);
      if (layers > 2 && s % 2 === 1) note(music, chord[((s - 1) / 2) % 3] + 5, t, 0.03, 0.6, MARIMBA);
      if (layers > 3) {
        if (s === 0) chord.forEach(d => note(music, d, t, 0.014, STEP * 8, PAD, 0.5));
        if (s === 6 && bar % 2) note(music, chord[2] + 10, t, 0.018, 1.4, BOX);
      }
    }
    return { out, sfx, music, play, step, STEP, effects: Object.keys(EFFECTS) };
  };

  TW.createAudio = function (engine) {
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx = null, synth = null, n = 0, nextT = 0, hideT = 0;
    const cfg = () => engine.state.settings;
    const layers = () => ORDER.filter(id => engine.state.stations[id] && engine.state.stations[id].level > 0).length;

    function wake() {
      if (!AC || document.hidden) return;
      try {
        if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); synth = TW.createSynth(ctx); synth.music.gain.value = 0; synth.sfx.gain.value = cfg().sound ? 1 : 0; setInterval(pump, 120); }
        if (ctx.state !== 'running') ctx.resume().then(sync, () => {}); else sync();
      } catch (e) { ctx = null; }
    }
    const glide = (p, v, tau) => { const t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
    let sOn = null, mOn = null;
    function sync() {
      if (!ctx) return;
      const s = !!cfg().sound, m = !!cfg().music;
      if (s !== sOn) { glide(synth.sfx.gain, s ? 1 : 0, 0.012); sOn = s; }
      if (m !== mOn) { glide(synth.music.gain, m ? 1 : 0, m ? 0.25 : 0.015); mOn = m; if (m) nextT = 0; }
    }
    function pump() { // look-ahead scheduler, so a busy frame never makes the tune stumble
      if (!ctx || ctx.state !== 'running' || document.hidden) return;
      sync(); if (!mOn) return;
      const now = ctx.currentTime;
      if (nextT < now) nextT = now + 0.08;
      while (nextT < now + 0.4) { synth.step(n++, nextT, layers()); nextT += synth.STEP; }
    }
    const play = (name, p) => { if (ctx && ctx.state === 'running' && cfg().sound && !document.hidden) { sync(); synth.play(name, p); } };

    ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(e => window.addEventListener(e, () => { if (!ctx || ctx.state !== 'running') wake(); }, { capture: true, passive: true }));
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return; clearTimeout(hideT);
      if (document.hidden) { glide(synth.out.gain, 0, 0.015); hideT = setTimeout(() => { if (document.hidden) ctx.suspend(); }, 90); }
      else ctx.resume().then(() => glide(synth.out.gain, 0.6, 0.08), () => {});
    });
    ['tap', 'buy', 'sell', 'hire', 'milestone', 'unlock', 'boostStart', 'boostEnd', 'order', 'orderDone', 'orderExpired', 'franchise'].forEach(e => engine.on(e, p => play(e, p)));
    return { click: () => play('click'), sync, get running() { return !!ctx && ctx.state === 'running'; } };
  };
})();
