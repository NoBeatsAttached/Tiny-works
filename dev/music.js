// Music checks for dev/ui.html. Nobody can listen from a script, so read the score and measure the sound.
(function () {
  const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'], nm = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);

  // On paper: bar lengths, chord tones on strong beats, clashes, ranges, voice leading.
  window.checkScore = function (id) {
    const S = TW.musicScore(id), B = S.bars, beats = S.theme.beats, strong = beats === 4 ? [0, 2] : [0], issues = [], range = {}, moves = [], leaps = [];
    let prev = null, prevNote = null;
    B.forEach((b, i) => {
      const at = x => b.chords.filter(c => c.at <= x + 0.001).pop(), where = `bar ${i + 1}`;
      [['melody', b.melody], ['counter', b.counter]].forEach(([n, l]) => {
        if (Math.abs(l.length - beats) > 1e-6) issues.push(`${where} ${n} has ${l.length} beats`);
        l.notes.forEach(x => { if (strong.includes(x.beat) && !at(x.beat).pcs.includes(x.midi % 12)) issues.push(`${where} ${n} ${nm(x.midi)} on beat ${x.beat + 1} is not in ${at(x.beat).name}`); });
      });
      b.melody.notes.forEach(x => { if (prevNote !== null) leaps.push(Math.abs(x.midi - prevNote)); prevNote = x.midi; });
      const ev = b.events.filter(e => e.part !== 'drums');
      ev.forEach((x, k) => {
        const r = range[x.part] || (range[x.part] = [999, 0]); r[0] = Math.min(r[0], x.midi); r[1] = Math.max(r[1], x.midi);
        ev.slice(k + 1).forEach(y => {
          const d = Math.abs(x.midi - y.midi), over = Math.min(x.beat + x.dur, y.beat + y.dur) - Math.max(x.beat, y.beat);
          if (x.part !== y.part && over > 0.3 && (d === 1 || d === 13)) issues.push(`${where} ${x.part} ${nm(x.midi)} rubs ${y.part} ${nm(y.midi)} for ${over.toFixed(1)} beats`);
        });
      });
      b.chords.forEach(c => { if (prev) moves.push(Math.max(...c.voicing.map((m, k) => Math.abs(m - prev[k])))); prev = c.voicing; });
    });
    return { id, seconds: +S.seconds.toFixed(1), bars: B.length, issues, range: Object.fromEntries(Object.entries(range).map(([k, v]) => [k, nm(v[0]) + '-' + nm(v[1])])), biggestVoiceMove: Math.max(...moves), meanVoiceMove: +(moves.reduce((a, b) => a + b, 0) / moves.length).toFixed(2), biggestLeap: Math.max(...leaps) };
  };

  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + len / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
  }
  function spectrum(a, sr) { // share of energy per band, averaged over the piece
    const N = 4096, p = new Float64Array(N / 2);
    for (let o = 0; o + N < a.length; o += N * 24) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = a[o + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); for (let i = 1; i < N / 2; i++) p[i] += re[i] * re[i] + im[i] * im[i]; }
    const tot = p.reduce((x, y) => x + y, 0), band = (lo, hi) => { let s = 0; for (let i = 1; i < N / 2; i++) { const f = i * sr / N; if (f >= lo && f < hi) s += p[i]; } return +(100 * s / tot).toFixed(2); };
    return { below150: band(0, 150), to500: band(150, 500), to2k: band(500, 2000), to5k: band(2000, 5000), above5k: band(5000, 30000) };
  }
  const db = x => +(20 * Math.log10(Math.max(x, 1e-9))).toFixed(1);
  window.measureBuffer = function (buf) {
    const L = buf.getChannelData(0), R = buf.getChannelData(1), sr = buf.sampleRate; let peak = 0, sum = 0, kink = 0, side = 0;
    const win = []; let w = 0;
    for (let i = 2; i < L.length; i++) {
      const m = (L[i] + R[i]) / 2; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); sum += m * m; side += (L[i] - R[i]) ** 2 / 4;
      kink = Math.max(kink, Math.abs(L[i] - 2 * L[i - 1] + L[i - 2])); w += m * m; if (i % (sr >> 1) === 0) { win.push(Math.sqrt(w / (sr >> 1))); w = 0; }
    }
    const body = win.slice(1, -5);
    return { peak: +peak.toFixed(3), rmsDb: db(Math.sqrt(sum / L.length)), quietest: db(Math.min(...body)), loudest: db(Math.max(...body)), widthDb: db(Math.sqrt(side / sum)), kink: +kink.toFixed(3), end: +Math.abs(L[L.length - 1]).toFixed(5), ...spectrum(L, sr) };
  };
  // Is each sampled note in tune? Compare with its own autocorrelation peak.
  window.tuning = async function (inst, midi) {
    const ctx = new OfflineAudioContext(1, 44100, 44100), r = TW.createRack(ctx, () => 0.5); r.note(ctx.destination, inst, midi, 0, 1, 1);
    const a = (await ctx.startRendering()).getChannelData(0).slice(6000, 20000), f = 440 * 2 ** ((midi - 69) / 12), P = 44100 / f, per = Math.max(1, Math.floor(1200 / P)), ac = l => { let s = 0; for (let i = 0; i + l < 9000; i++) s += a[i] * a[i + l]; return s; };
    const c = Math.round(P * per); let best = c, bv = -1e9; for (let l = c - Math.ceil(c * 0.04); l <= c + Math.ceil(c * 0.04); l++) { const v = ac(l); if (v > bv) { bv = v; best = l; } }
    const y0 = ac(best - 1), y2 = ac(best + 1), off = (y0 - y2) / (2 * (y0 - 2 * bv + y2));
    return +(1200 * Math.log2(P * per / (best + off))).toFixed(1); // cents
  };
  // Loudness as the ear weighs it (close to LUFS: treble shelf, no rumble, quiet gaps ignored), to match the themes.
  window.loudness = async function (buf) {
    const c = new OfflineAudioContext(2, buf.length, buf.sampleRate), n = c.createBufferSource(), sh = c.createBiquadFilter(), hp = c.createBiquadFilter();
    n.buffer = buf; sh.type = 'highshelf'; sh.frequency.value = 1500; sh.gain.value = 4; hp.type = 'highpass'; hp.frequency.value = 38; n.connect(sh).connect(hp).connect(c.destination); n.start();
    const o = await c.startRendering(), L = o.getChannelData(0), R = o.getChannelData(1), W = Math.round(o.sampleRate * 0.4), p = [];
    for (let i = 0; i + W <= L.length; i += W) { let s = 0; for (let k = i; k < i + W; k++) s += L[k] * L[k] + R[k] * R[k]; p.push(s / W); }
    const lufs = v => -0.691 + 10 * Math.log10(v), mean = v => v.reduce((x, y) => x + y, 0) / v.length, loud = p.filter(x => lufs(x) > -70), gate = lufs(mean(loud)) - 10;
    return +lufs(mean(loud.filter(x => lufs(x) > gate))).toFixed(1);
  };
  window.checkMusic = async function (id) {
    const out = { score: checkScore(id), full: measureBuffer(await TW.renderMusic(id, {})), layers: {}, parts: {} };
    for (const n of [1, 2, 3]) out.layers[n] = measureBuffer(await TW.renderMusic(id, { layers: n, bars: 8 }));
    out.boost = measureBuffer(await TW.renderMusic(id, { boost: true, bars: 8 }));
    for (const p of ['lead', 'counter', 'comp', 'bass', 'pad', 'drums']) { const m = measureBuffer(await TW.renderMusic(id, { only: [p], from: 4, bars: 8 })); out.parts[p] = { rmsDb: m.rmsDb, peak: m.peak, kink: m.kink, above5k: m.above5k }; }
    return out;
  };
  window.checkEffects = async function () {
    const rows = {};
    for (const key of Object.keys(TW.MUSIC)) {
      const names = TW.createRack(new OfflineAudioContext(2, 1, 44100)).effects;
      for (const e of names) { const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), r = TW.createRack(ctx); r.harmony(key, null); r.play(e, { streak: 2, glow: 4 }, 0.05); const m = measureBuffer(await ctx.startRendering()); rows[key + ' ' + e] = `peak ${m.peak} kink ${m.kink} end ${m.end}`; }
      const ctx = new OfflineAudioContext(2, 44100 * 5, 44100), r = TW.createRack(ctx); r.harmony(key, null);
      for (let i = 0; i < 60; i++) r.play('tap', { streak: Math.min(3, 1 + i * 0.1) }, 0.1 + i / 15);
      const m = measureBuffer(await ctx.startRendering()); rows[key + ' taps at 15/s'] = `peak ${m.peak} rms ${m.rmsDb} above5k ${m.above5k}% end ${m.end}`;
    }
    return rows;
  };
})();
