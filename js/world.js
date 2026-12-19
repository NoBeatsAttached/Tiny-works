// Tiny Works: the living diorama. Owned by the World team.
// Everything is drawn in code. Static art is cached to offscreen canvases; only moving parts are drawn live.
(function () {
  window.TW = window.TW || {};
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- colour ----------
  const INK = '#3B3346', MUTED = '#756B80', MINT = '#7CCBA2', CREAM = '#FFF6E9', SHADE = '#5B3F72', GOLD = '#F6C453';
  const WALL = '#FFF0DC', TIMBER = '#E2B488', STEEL = '#C9CCDA';
  const FONT = 'ui-rounded, "SF Pro Rounded", Nunito, "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif';
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function mix(a, b, t) {
    const A = hex(a), B = hex(b);
    return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('');
  }
  const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const lit = c => mix(c, '#FFFFFF', 0.26), dark = c => mix(c, SHADE, 0.24);

  function fmt(n) {
    if (TW.format) return TW.format(n);
    if (n < 1000) return String(n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n));
    const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No']; let i = -1;
    while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : n.toFixed(0)) + u[i];
  }

  // ---------- projection (camera scale C, tilt K, height H) ----------
  let C = 40, K = 0.6, H = 1.13, DPR = 1;
  const PX = (x, y) => (x - y) * C;
  const PY = (x, y, z) => (x + y) * C * K - (z || 0) * C * H;
  const P = (x, y, z) => [PX(x, y), PY(x, y, z)];

  // ---------- shape helpers ----------
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    lo.pop(); up.pop(); return lo.concat(up);
  }
  function trace(g, pts) { g.beginPath(); for (let i = 0; i < pts.length; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]); g.closePath(); }
  function poly(g, pts, fill, round) {
    trace(g, pts); g.fillStyle = fill; g.fill();
    if (round) { g.strokeStyle = fill; g.lineWidth = round * C; g.lineJoin = 'round'; g.stroke(); }
  }
  // Rounded rect outline in an arbitrary (u,v) plane mapped to the screen.
  function rrPts(u, v, w, h, r, map) {
    r = Math.min(r, w / 2, h / 2); const out = [], n = 7;
    const cs = [[u + w - r, v + h - r, 0], [u + r, v + h - r, 1], [u + r, v + r, 2], [u + w - r, v + r, 3]];
    for (const c of cs) for (let i = 0; i <= n; i++) { const a = (c[2] + i / n) * Math.PI / 2; out.push(map(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r)); }
    return out;
  }
  const onGround = z => (u, v) => P(u, v, z);
  const onY = y => (u, v) => P(u, y, v);      // left-facing wall (+y)
  const onX = x => (u, v) => P(x, -u, v);     // right-facing wall (+x); u runs left to right on screen
  const onCyl = (cx, cy, r) => (u, v) => { const a = Math.PI / 4 - u / r; return P(cx + Math.cos(a) * r, cy + Math.sin(a) * r, v); };
  const circ = (x, y, r, z, n) => { const o = []; n = n || 36; for (let i = 0; i < n; i++) o.push(P(x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r, z)); return o; };
  const ext = pts => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of pts) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } return [a, b, c, d]; };

  function rim(g, pts, a) { trace(g, pts); g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = Math.max(0.6, C * 0.03); g.lineJoin = 'round'; g.stroke(); }
  // Rounded box. The house shape language: light top, warm left side, violet-shaded right side, thin light rim.
  function slab(g, x, y, z, w, d, h, r, col, top) {
    const lo = rrPts(x, y, w, d, r, onGround(z)), hi = rrPts(x, y, w, d, r, onGround(z + h));
    const body = hull(lo.concat(hi)), e = ext(body), fx = PX(x + w, y + d), W = e[1] - e[0] || 1;
    const G = g.createLinearGradient(e[0], 0, e[1], 0), m = (fx - e[0]) / W, s = Math.max(0.012, r * C * 0.75 / W);
    G.addColorStop(0, mix(col, '#FFFFFF', 0.06)); G.addColorStop(clamp(m - s, 0, 1), col); G.addColorStop(clamp(m + s, 0, 1), dark(col)); G.addColorStop(1, mix(col, SHADE, 0.3));
    trace(g, body); g.fillStyle = G; g.fill();
    const A = g.createLinearGradient(0, e[3], 0, e[3] - Math.max(C * 0.5, h * C * 0.6));
    A.addColorStop(0, rgba(SHADE, 0.13)); A.addColorStop(1, rgba(SHADE, 0)); g.fillStyle = A; g.fill();
    const t = top || lit(col), te = ext(hi), T = g.createLinearGradient(te[0], te[2], te[1], te[3]);
    T.addColorStop(0, mix(t, '#FFFFFF', 0.2)); T.addColorStop(1, t); trace(g, hi); g.fillStyle = T; g.fill(); rim(g, hi, 0.4);
  }
  function roundGrad(g, e, col) {
    const G = g.createLinearGradient(e[0], 0, e[1], 0);
    G.addColorStop(0, mix(col, SHADE, 0.04)); G.addColorStop(0.28, mix(col, '#FFFFFF', 0.16)); G.addColorStop(0.6, mix(col, SHADE, 0.1)); G.addColorStop(1, mix(col, SHADE, 0.32)); return G;
  }
  function cyl(g, x, y, z, r, h, col, r2, top) {
    const hi = circ(x, y, r2 == null ? r : r2, z + h), b = hull(circ(x, y, r, z).concat(hi));
    trace(g, b); g.fillStyle = roundGrad(g, ext(b), col); g.fill();
    if (r2 !== 0) { trace(g, hi); g.fillStyle = top || lit(col); g.fill(); rim(g, hi, 0.4); }
  }
  function dome(g, x, y, z, r, h, col, pow) {
    let pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts = pts.concat(circ(x, y, r * Math.pow(Math.cos(t * Math.PI / 2), pow || 1), z + h * Math.sin(t * Math.PI / 2), 24)); }
    const b = hull(pts), e = ext(b); trace(g, b); g.fillStyle = roundGrad(g, e, col); g.fill();
    const G = g.createRadialGradient(lerp(e[0], e[1], 0.33), lerp(e[2], e[3], 0.26), 0, lerp(e[0], e[1], 0.33), lerp(e[2], e[3], 0.3), (e[1] - e[0]) * 0.42);
    G.addColorStop(0, 'rgba(255,255,255,.5)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fill();
  }
  function ball(g, x, y, z, r, col) {
    const p = P(x, y, z), R = r * C, G = g.createRadialGradient(p[0] - R * 0.35, p[1] - R * 0.4, R * 0.1, p[0], p[1], R);
    G.addColorStop(0, mix(col, '#FFFFFF', 0.55)); G.addColorStop(0.5, col); G.addColorStop(1, dark(col)); g.fillStyle = G; g.beginPath(); g.arc(p[0], p[1], R, 0, TAU); g.fill();
  }
  // Pitched roof, ridge along x, with a wall-coloured gable on the right.
  function gable(g, x, y, z, w, d, h, o, col, wall) {
    const zo = z - h * o / (d / 2), R1 = P(x - o, y + d / 2, z + h), R2 = P(x + w + o, y + d / 2, z + h);
    const A = P(x - o, y + d + o, zo), B = P(x + w + o, y + d + o, zo), c = P(x + w + o, y - o, zo), D = P(x - o, y - o, zo);
    poly(g, [R1, R2, c, D], dark(col), 0.1);
    poly(g, [P(x + w, y + d, z - 0.02), P(x + w, y + d / 2, z + h * 0.96), P(x + w, y, z - 0.02)], dark(wall));
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = mix(col, SHADE, 0.36); g.lineWidth = 0.2 * C;
    g.beginPath(); g.moveTo(B[0], B[1] + 0.05 * C); g.lineTo(R2[0], R2[1] + 0.05 * C); g.lineTo(c[0], c[1] + 0.05 * C); g.stroke();
    const G = g.createLinearGradient(R1[0], R1[1], A[0] + (B[0] - A[0]) * 0.3, B[1]); G.addColorStop(0, mix(col, '#FFFFFF', 0.34)); G.addColorStop(1, col);
    poly(g, [A, B, R2, R1], G, 0.16);
    g.strokeStyle = rgba(SHADE, 0.1); g.lineWidth = Math.max(0.6, C * 0.035);
    for (let i = 1; i < 4; i++) { const t = i / 4; g.beginPath(); g.moveTo(lerp(R1[0], A[0], t), lerp(R1[1], A[1], t)); g.lineTo(lerp(R2[0], B[0], t), lerp(R2[1], B[1], t)); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(0.7, C * 0.045); g.beginPath(); g.moveTo(R1[0], R1[1] - C * 0.05); g.lineTo(R2[0], R2[1] - C * 0.05); g.stroke();
  }
  // Soft cast shadow: one light, upper left, so everything falls to the right.
  function shadow(g, pts, blur, a) {
    g.save(); g.shadowColor = rgba('#4A3263', a); g.shadowBlur = blur * C * DPR; g.shadowOffsetX = 9000 * DPR; g.translate(-9000, 0); trace(g, pts); g.fillStyle = '#000'; g.fill(); g.restore();
  }
  function castBox(g, x, y, w, d, h) { const a = rrPts(x, y, w, d, 0.2, onGround(0)), dx = h * 0.62, dy = -h * 0.2; shadow(g, hull(a.concat(rrPts(x + dx, y + dy, w, d, 0.2, onGround(0)))), 0.22, 0.3); }
  function castCyl(g, x, y, r, h) { shadow(g, hull(circ(x, y, r, 0).concat(circ(x + h * 0.62, y - h * 0.2, r * 0.9, 0))), 0.2, 0.28); }
  function opening(g, map, u, w, h) {
    poly(g, rrPts(u - w / 2 - 0.07, 0.06, w + 0.14, h + 0.09, 0.2, map), '#D9B694'); poly(g, rrPts(u - w / 2, 0.06, w, h, 0.16, map), '#5E4A66');
  }
  let LIGHTS = true; // windows glow while a station works, and go dark while it waits
  function windowAt(g, map, u, v, w, h, r) {
    poly(g, rrPts(u - 0.05, v - 0.05, w + 0.1, h + 0.1, (r || 0.08) + 0.04, map), '#FFFDF7'); poly(g, rrPts(u, v, w, h, r || 0.08, map), LIGHTS ? '#FFD98A' : '#9A8BA6');
    poly(g, rrPts(u, v + h * 0.5, w, h * 0.5, r || 0.08, map), LIGHTS ? '#FFE9B8' : '#B3A6BC');
  }

  // ---------- sprites ----------
  function sprite(l, t, r, b, draw) {
    const cv = document.createElement('canvas'), w = Math.max(1, Math.ceil((l + r) * DPR)), h = Math.max(1, Math.ceil((t + b) * DPR));
    cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, l * DPR, t * DPR); draw(g); return { cv, l, t, w: w / DPR, h: h / DPR };
  }
  function atScale(c, fn) { const o = C; C = c; try { return fn(); } finally { C = o; } }
  const blit = (g, s, x, y) => g.drawImage(s.cv, x - s.l, y - s.t, s.w, s.h);

  // ---------- gifts ----------
  // A present: box, overhanging lid and a ribbon that runs up both visible walls and crosses on top. Returns the top height.
  function giftBox(g, x, y, z, w, h, col, rib) {
    const b = w * 0.17, m = x + w / 2, n = y + w / 2, o = w * 0.045, lh = h * 0.26, f = x + w, e = y + w, t = z + h + lh;
    slab(g, x, y, z, w, w, h, w * 0.07, col);
    poly(g, rrPts(m - b / 2, z, b, h, 0.01, onY(e)), mix(rib, '#FFFFFF', 0.1)); poly(g, rrPts(-n - b / 2, z, b, h, 0.01, onX(f)), dark(rib));
    slab(g, x - o, y - o, z + h, w + o * 2, w + o * 2, lh, w * 0.08, mix(col, '#FFFFFF', 0.12));
    poly(g, rrPts(m - b / 2, z + h, b, lh, 0.01, onY(e + o)), mix(rib, '#FFFFFF', 0.16)); poly(g, rrPts(-n - b / 2, z + h, b, lh, 0.01, onX(f + o)), dark(rib));
    poly(g, rrPts(m - b / 2, y - o, b, w + o * 2, 0.01, onGround(t)), lit(rib)); poly(g, rrPts(x - o, n - b / 2, w + o * 2, b, 0.01, onGround(t)), lit(rib));
    return t;
  }
  function drawBow(g, x, y, s, col, sq) { // sq squashes the loops for a soft flutter
    g.save(); g.translate(x, y); g.scale(sq, 2 - sq); g.lineJoin = 'round';
    for (const d of [-1, 1]) {
      g.fillStyle = mix(col, SHADE, 0.14); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(d * s * 0.3, s * 0.12, d * s * 0.62, s * 0.5); g.lineTo(d * s * 0.34, s * 0.46); g.lineTo(d * s * 0.2, s * 0.62); g.quadraticCurveTo(d * s * 0.12, s * 0.3, 0, 0); g.fill();
      g.fillStyle = d < 0 ? mix(col, '#FFFFFF', 0.16) : col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(d * s * 0.3, -s * 0.75, d * s * 1.05, -s * 0.7, d * s * 0.95, -s * 0.18); g.bezierCurveTo(d * s * 0.9, s * 0.22, d * s * 0.35, s * 0.16, 0, 0); g.fill();
      g.fillStyle = mix(col, SHADE, 0.3); g.beginPath(); g.ellipse(d * s * 0.62, -s * 0.24, s * 0.17, s * 0.13, d * 0.35, 0, TAU); g.fill();
    }
    g.fillStyle = mix(col, '#FFFFFF', 0.28); rr(g, -s * 0.17, -s * 0.2, s * 0.34, s * 0.34, s * 0.12); g.fill(); g.restore();
  }

  // ---------- goods ----------
  const GOODS = {};

  // ---------- buildings (local to plot centre, stage 0..4) ----------
  const TOPZ = {}; // live ornament heights, filled while drawing
  const BUILD = {}; // every district kit fills these tables
  function goldTrim(g, id, s) { // stage 4: gilded ornament so the last tier reads instantly
    const t = id === 'plank' ? TOPZ.plank : id === 'wood' ? TOPZ.wood : null;
    if (t) { ball(g, t[0] - 0.05, t[1], t[2] + 0.12, 0.13, GOLD); }
    for (const [x, y] of [[1.95, 0.75], [0.75, 1.95]]) { cyl(g, x, y, 0, 0.05, 0.6, '#B98A5E'); ball(g, x, y, 0.7, 0.13, '#FFE09A'); }
  }

  const BENCH = {};

  // ---------- helpers ----------
  const FOLK = {};
  function folkBody(g, id, k) {
    const f = FOLK[id], round = f.round || 0;
    const E = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * k, y * k, rx * k, ry * k, 0, 0, TAU); g.fill(); };
    const grad = (x0, x1, c) => { const G = g.createLinearGradient(x0 * k, 0, x1 * k, 0); G.addColorStop(0, mix(c, '#FFFFFF', 0.14)); G.addColorStop(0.5, c); G.addColorStop(1, dark(c)); return G; };
    E(-0.11, -0.05, 0.1, 0.07, INK); E(0.11, -0.05, 0.1, 0.07, INK);
    g.fillStyle = grad(-0.28, 0.28, f.top); rr(g, (-0.25 - round) * k, -0.52 * k, (0.5 + round * 2) * k, 0.48 * k, 0.2 * k); g.fill();
    const hk = { g, k, E, grad, f }; if (f.body) f.body(hk); if (f.behind) f.behind(hk);
    g.fillStyle = grad(-0.3, 0.32, f.skin); g.beginPath(); g.arc(0, -0.74 * k, 0.29 * k, 0, TAU); g.fill();
    E(-0.1, -0.66, 0.05, 0.032, 'rgba(239,110,100,.45)'); E(0.22, -0.66, 0.045, 0.032, 'rgba(239,110,100,.45)');
    f.hat(hk);
  }
  function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function starPath(g, x, y, r, rot) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }

  // ---------- world ----------
  const D = 2.75, HALF = 5.25, PLOT = 2.12;
  const SLOTS = [[-D, D], [-D, -D], [D, -D], [D, D]]; // left, back, right, front: every chain runs this way round
  const SPOT = {};
  const PILE = {}, MAN = {}, STACKZ = {};
  // Swaying plants around a station: x, y, scale, sprite index. More appear as it grows.
  const PLANTS = {};
  const LIVE = {}; // moving parts of stations defined in district files: top (on the building), front (on the bench), fx (particles)
  const PAL = { open: '#FFF0DC', top: '#FCEBD3', lock: ['#A5D3A0', '#D6EEC2', '#CFA884', '#E6C8A4', '#B4835F', '#67B78E', '#D8CCD2'], rail: ['#F1D9BC', '#FFF3E0'], bed: '#8B7F9C', cloud: ['#FFFFFF', '#F3E3EA'], veil: '#FFF3E4', mist: '#E9E4EA', rays: 0.75, bob: 1 };
  const DISTS = {};

  // Solid of revolution from a [radius, height] profile.
  function lathe(g, x, y, z, prof, col, light) {
    const rings = prof.map(q => circ(x, y, q[0], z + q[1], 30)), all = [].concat.apply([], rings), e = ext(all), G = roundGrad(g, e, col);
    g.lineWidth = 0.8; g.lineJoin = 'round'; g.fillStyle = G; g.strokeStyle = G;
    for (let i = 1; i < rings.length; i++) { trace(g, hull(rings[i - 1].concat(rings[i]))); g.fill(); g.stroke(); }
    if (light === 0) return; const w = e[1] - e[0], cx = e[0] + w * 0.3, cy = e[2] + (e[3] - e[2]) * 0.32, L = g.createRadialGradient(cx, cy, 0, cx, cy, w * 0.36);
    L.addColorStop(0, `rgba(255,255,255,${light || 0.35})`); L.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = L; g.beginPath();
    for (let i = 1; i < rings.length; i++) { hull(rings[i - 1].concat(rings[i])).forEach((q, j) => j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); } g.fill();
  }
  const disc3 = (c, n, r, k) => { // a circle in space, facing direction n
    const l = Math.hypot(n[0], n[1]) || 1, a = [-n[1] / l, n[0] / l], b = [-n[2] * n[0] / l, -n[2] * n[1] / l, l], o = []; k = k || 26;
    for (let i = 0; i < k; i++) { const u = Math.cos(i / k * TAU) * r, v = Math.sin(i / k * TAU) * r; o.push(P(c[0] + a[0] * u + b[0] * v, c[1] + a[1] * u + b[1] * v, c[2] + b[2] * v)); } return o;
  };
  function halo(g, x, y, r, col, a) { const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, rgba(col, a)); G.addColorStop(0.4, rgba(col, a * 0.4)); G.addColorStop(1, rgba(col, 0)); g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const KIT = {
    get C() { return C; }, get K() { return K; }, get H() { return H; }, get DPR() { return DPR; }, get LIGHTS() { return LIGHTS; },
    TAU, clamp, lerp, rnd, mix, rgba, lit, dark, INK, MUTED, MINT, SHADE, GOLD, WALL, TIMBER, STEEL, FONT, D, HALF, PLOT, TOPZ, SLOTS,
    P, PX, PY, hull, trace, poly, rrPts, onGround, onY, onX, onCyl, circ, ext, rim, slab, roundGrad, cyl, dome, ball, gable, shadow, castBox, castCyl, opening, windowAt, sprite, atScale, blit, rr, starPath, lathe, disc3, halo
  };
  // ---------- Toy Town: a sunny building-brick island in a world of giant toys ----------
  function toyTown() {
    const RED = '#F0564B', ORANGE = '#FF9440', YEL = '#FFCB45', BLUE = '#4A83EE', AZURE = '#62B8F5', VIOLET = '#8C7BEC', ROSE = '#FF86A8', JADE = '#35BD97', CREAM = '#FFF5E1', BARK = '#B8703F', LOGEND = '#FFE1A6';
    const HB = 5.5, RB = 2.1, TR = HB + 1.22, TRR = RB + 1.1, ZM = -0.5; // island half size, rail loop half size, mat level
    const line = (g, a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
    const E = (g, x, y, rx, ry, c, a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, TAU); g.fill(); };

    // ---------- shared pieces ----------
    const ringX = (x, y, z, r, n) => { const o = []; n = n || 26; for (let i = 0; i < n; i++) o.push(P(x, y + Math.cos(i / n * TAU) * r, z + Math.sin(i / n * TAU) * r)); return o; };
    function log(g, x0, x1, y, z, r) { // lying along x, cut end toward the right
      const b = hull(ringX(x0, y, z + r, r).concat(ringX(x1, y, z + r, r))), e = ext(b), G = g.createLinearGradient(0, e[2], 0, e[3]); G.addColorStop(0, '#DE9A5E'); G.addColorStop(0.45, BARK); G.addColorStop(1, '#84472F'); trace(g, b); g.fillStyle = G; g.fill();
      g.lineCap = 'round'; for (const [a, u, w] of [[2.1, 0.1, 0.5], [2.6, 0.35, 0.85], [3.1, 0.12, 0.6]]) line(g, P(lerp(x0, x1, u), y - Math.cos(a) * r, z + r + Math.sin(a) * r * 0.9), P(lerp(x0, x1, w), y - Math.cos(a) * r, z + r + Math.sin(a) * r * 0.9), 'rgba(110,55,32,.4)', Math.max(0.6, r * C * 0.12));
      poly(g, ringX(x1, y, z + r, r), '#9A5937'); poly(g, ringX(x1, y, z + r, r * 0.86), LOGEND); g.strokeStyle = '#DC9C58'; g.lineWidth = Math.max(0.6, r * C * 0.1); for (const k of [0.6, 0.3]) { trace(g, ringX(x1, y, z + r, r * k)); g.stroke(); }
    }
    function brick(g, x, y, z, w, d, h, col, nx, ny) { // toy brick with studs
      slab(g, x, y, z, w, d, h, 0.07, col, mix(col, '#FFFFFF', 0.22)); const r = Math.min(w / nx, d / ny) * 0.29;
      for (let s = 0; s < nx + ny; s++) for (let a = 0; a < nx; a++) { const b = s - a; if (b >= 0 && b < ny) stud(g, x + (a + 0.5) * w / nx, y + (b + 0.5) * d / ny, z + h, r, col); }
    }
    function stud(g, x, y, z, r, col) { const p = P(x, y, z), w = r * 1.414 * C, k = w * K, h = r * 0.5 * C * H; g.fillStyle = mix(col, SHADE, 0.22); g.beginPath(); g.ellipse(p[0], p[1], w, k, 0, 0, Math.PI); g.lineTo(p[0] - w, p[1] - h); g.ellipse(p[0], p[1] - h, w, k, 0, Math.PI, TAU); g.lineTo(p[0] + w, p[1]); g.fill(); E(g, p[0], p[1] - h, w, k, mix(col, '#FFFFFF', 0.34)); }
    // A box turned to any heading, for the train
    function obox(g, o, a, u, v, L, W, z, h, r, col, top) {
      const ca = Math.cos(a), sa = Math.sin(a), M = q => (i, j) => P(o[0] + i * ca - j * sa, o[1] + i * sa + j * ca, q), lo = rrPts(u - L / 2, v - W / 2, L, W, r, M(z)), hi = rrPts(u - L / 2, v - W / 2, L, W, r, M(z + h)), b = hull(lo.concat(hi)), e = ext(b), G = g.createLinearGradient(e[0], 0, e[1], 0);
      let m = -1e9, fx = 0; for (const p of lo) if (p[1] > m) { m = p[1]; fx = p[0]; } const t = clamp((fx - e[0]) / (e[1] - e[0] || 1), 0.04, 0.96);
      G.addColorStop(0, mix(col, '#FFFFFF', 0.1)); G.addColorStop(clamp(t - 0.04, 0, 1), col); G.addColorStop(clamp(t + 0.04, 0, 1), dark(col)); G.addColorStop(1, mix(col, SHADE, 0.32)); trace(g, b); g.fillStyle = G; g.fill(); trace(g, hi); g.fillStyle = top || lit(col); g.fill(); rim(g, hi, 0.45);
    }
    function wheelAt(g, x, y, z, r, hub) { // faces left, on a +y wall
      const m = onY(y), m2 = onY(y - 0.16); poly(g, hull(rrPts(x - r, z - r, r * 2, r * 2, r, m).concat(rrPts(x - r, z - r, r * 2, r * 2, r, m2))), '#2E2A44'); poly(g, rrPts(x - r, z - r, r * 2, r * 2, r, m), '#4A4466'); poly(g, rrPts(x - r * 0.62, z - r * 0.62, r * 1.24, r * 1.24, r * 0.62, m), hub); poly(g, rrPts(x - r * 0.24, z - r * 0.24, r * 0.48, r * 0.48, r * 0.24, m), '#FFF6D8');
    }
    const starOn = (map, u, v, r) => { const o = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; o.push(map(u + Math.cos(a) * q, v + Math.sin(a) * q)); } return o; };

    // ---------- buildings ----------
    const build = {
      wood(g, s) { // a house in a giant tree stump, its rings showing like the logs it makes
        const x = -0.42, y = -0.45, q = 1 + s * 0.045, h = 1.36 * q; castCyl(g, x, y, 1.02 * q, h);
        if (s >= 2) { castBox(g, 0.62, -1.75, 1.2, 0.8, 0.7); log(g, 0.6, 1.75, -1.52, 0, 0.3); log(g, 0.6, 1.75, -0.96, 0, 0.3); if (s >= 3) log(g, 0.6, 1.75, -1.24, 0.5, 0.3); }
        for (const [a, r] of [[2.55, 0.36], [-0.75, 0.36], [1.75, 0.34], [0.02, 0.34], [0.5, 0.2], [1.1, 0.2]]) dome(g, x + Math.cos(a) * 1.0 * q, y + Math.sin(a) * 1.0 * q, 0, r, r * 1.2, '#A8653A', 0.9);
        const prof = [[1.16, 0], [1.02, 0.16], [0.95, 0.42], [0.92, 0.86], [0.98, 1.18], [1.03, 1.36]].map(p => [p[0] * q, p[1] * q]); lathe(g, x, y, 0, prof, BARK, 0.3);
        const rad = z => { let i = 1; while (i < prof.length - 1 && prof[i][1] < z) i++; return lerp(prof[i - 1][0], prof[i][0], (z - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1])); }, at = (a, z) => { const r = rad(z) * 1.005; return P(x + Math.cos(a) * r, y + Math.sin(a) * r, z); };
        g.lineCap = g.lineJoin = 'round'; for (let j = 0; j < 17; j++) { const a = Math.PI / 4 + (j - 8) * 0.19, z0 = (0.1 + 0.32 * Math.abs(Math.sin(j * 2.7))) * h, z1 = z0 + (0.32 + 0.25 * Math.abs(Math.sin(j * 1.3))) * h; g.strokeStyle = j % 3 ? 'rgba(112,54,28,.5)' : 'rgba(255,206,148,.6)'; g.lineWidth = C * (j % 3 ? 0.055 : 0.045); g.beginPath(); for (let i = 0; i <= 6; i++) { const p = at(a + Math.sin(i * 1.4 + j) * 0.03, Math.min(h * 0.97, lerp(z0, z1, i / 6))); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); }
        const R = 1.03 * q; poly(g, circ(x, y, R, h), '#8F4F30'); poly(g, circ(x, y, R * 0.91, h + 0.01), '#FFEBC0'); g.strokeStyle = '#E3A35E'; for (const [k, w] of [[0.74, 0.07], [0.55, 0.06], [0.36, 0.06], [0.17, 0.06]]) { trace(g, circ(x - 0.05 * (1 - k), y - 0.05 * (1 - k), R * k, h + 0.01)); g.lineWidth = C * w; g.stroke(); } line(g, P(x + 0.1, y + 0.1, h + 0.01), P(x + R * 0.86, y + R * 0.22, h + 0.01), '#D58F4C', C * 0.05);
        const m = onCyl(x, y, 0.94 * q); opening(g, m, -0.06, 0.52, 0.62); windowAt(g, m, 0.5, 0.42, 0.34, 0.34, 0.17); windowAt(g, m, -0.96, 0.42, 0.34, 0.34, 0.17);
        for (const [u, w] of [[-0.46, 0.2], [0.34, 0.17]]) { const p = m(u, 0.06), r = C * w; g.fillStyle = '#FFF3DC'; rr(g, p[0] - r * 0.28, p[1] - r * 0.7, r * 0.56, r * 0.9, r * 0.2); g.fill(); g.fillStyle = RED; g.beginPath(); g.ellipse(p[0], p[1] - r * 0.6, r, r * 0.8, 0, Math.PI, 0); g.fill(); E(g, p[0] - r * 0.3, p[1] - r * 0.95, r * 0.18, r * 0.14, '#FFFFFF'); E(g, p[0] + r * 0.36, p[1] - r * 0.82, r * 0.14, r * 0.11, '#FFFFFF'); }
        const leaf = (p, L, an, c) => { g.save(); g.translate(p[0], p[1]); g.rotate(an); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.45, -L * 0.52, L, 0); g.quadraticCurveTo(L * 0.45, L * 0.52, 0, 0); g.fill(); line(g, [L * 0.1, 0], [L * 0.8, 0], 'rgba(255,255,255,.5)', Math.max(0.6, L * 0.06)); g.restore(); };
        { const a = P(x - 0.62 * q, y - 0.5 * q, h), b = [a[0] - C * 0.1, a[1] - C * 0.5]; line(g, a, b, '#8F5A33', C * 0.1); leaf(b, C * 0.6, -2.7, '#4FC07F'); leaf(b, C * 0.62, -0.5, '#7BD36B'); leaf(b, C * 0.5, -1.6, '#5FCB86'); }
        if (s >= 1) { const a = P(x + 0.34, y - 0.02, h), u = C; g.save(); g.translate(a[0], a[1]); g.rotate(0.5); g.fillStyle = '#E9B070'; rr(g, -u * 0.06, -u * 1.0, u * 0.12, u * 0.98, u * 0.05); g.fill(); g.fillStyle = RED; rr(g, -u * 0.07, -u * 1.02, u * 0.14, u * 0.26, u * 0.05); g.fill(); g.restore(); g.save(); g.translate(a[0], a[1]); g.rotate(0.5); g.fillStyle = '#E4EAF6'; g.beginPath(); g.moveTo(-u * 0.12, -u * 0.22); g.lineTo(u * 0.14, -u * 0.22); g.quadraticCurveTo(u * 0.12, 0, u * 0.24, u * 0.06); g.lineTo(-u * 0.26, u * 0.06); g.quadraticCurveTo(-u * 0.1, -u * 0.04, -u * 0.12, -u * 0.22); g.fill(); g.restore(); }
        TOPZ.wood = [x + 0.5, y - 0.6, h];
      },
      plank(g, s) { // walls of stacked planks; the saw blade in the roof is live
        const x = -1.58, w = 2.1, n = 5, lh = 0.235, h = n * lh, f = x + w; castBox(g, x, x, w, w, h + 0.6);
        for (let i = 0; i < n; i++) {
          const odd = i % 2, c = odd ? '#F0AC3E' : '#FFCB55', a = odd ? 0 : 0.09, b = odd ? 0.09 : 0, z = i * lh; slab(g, x - a, x - b, z, w + a * 2, w + b * 2, lh - 0.02, 0.04, c, '#FFDD86');
          g.lineCap = 'butt'; for (let j = 1; j < 5; j++) { const u = x + w * j / 5; if (odd) line(g, P(u, f + b, z + 0.02), P(u, f + b, z + lh - 0.03), 'rgba(150,88,20,.6)', Math.max(0.8, C * 0.05)); else line(g, P(f + a, u, z + 0.02), P(f + a, u, z + lh - 0.03), 'rgba(120,62,30,.5)', Math.max(0.8, C * 0.05)); }
          if (odd) for (let j = 0; j < 5; j++) poly(g, rrPts(x + w * (j + 0.28) / 5, z + 0.06, w * 0.09, lh * 0.36, 0.04, onY(f + b)), '#FFE3A2'); else line(g, P(x + 0.1, f, z + 0.11), P(x + 1.3, f, z + 0.11), 'rgba(190,118,30,.4)', Math.max(0.7, C * 0.03));
        }
        opening(g, onY(f + 0.09), 0.0, 0.7, 0.66); opening(g, onX(f + 0.09), 0, 0.7, 0.66); windowAt(g, onY(f + 0.09), -1.28, 0.46, 0.46, 0.36, 0.1); windowAt(g, onX(f + 0.09), 0.8, 0.46, 0.46, 0.36, 0.1);
        gable(g, x, x, h, w, w, 0.74, 0.2, RED, '#FFCB55');
        { const R1 = P(x + 0.12, x + w / 2, h + 0.8), R2 = P(f + 0.06, x + w / 2, h + 0.8); g.lineCap = 'round'; line(g, R1, R2, '#7E2F3F', C * 0.15); }
        poly(g, rrPts(0.28, h + 0.12, 0.5, 0.4, 0.1, onX(f)), CREAM); { const p = onX(f)(0.53, h + 0.32); E(g, p[0], p[1], C * 0.12, C * 0.14, '#8A94B4'); E(g, p[0], p[1], C * 0.05, C * 0.06, RED); }
        if (s >= 1) { castBox(g, -1.75, 0.66, 0.95, 0.55, 0.5); for (let i = 0; i < (s >= 2 ? 5 : 3); i++) slab(g, -1.78 + (i % 2) * 0.06, 0.66 + (i % 2) * 0.04, i * 0.13, 0.94, 0.5, 0.12, 0.04, i % 2 ? '#F0AC3E' : '#FFCB55'); }
        if (s >= 2) { cyl(g, -1.42, -0.1, h + 0.1, 0.15, 0.66, '#E2E7F3'); cyl(g, -1.42, -0.1, h + 0.76, 0.2, 0.12, RED, 0.2, '#5A4560'); TOPZ.chimney = [-1.42, -0.1, h + 0.94]; } else TOPZ.chimney = null;
        TOPZ.blade = [x + w / 2 + 0.22, x + w / 2, h + 0.82]; TOPZ.plank = [f + 0.12, x + w / 2, h + 0.74];
      },
      toy(g, s) { // the workshop is a giant wind-up car; its key is live
        const x0 = -1.8, x1 = 0.72, y0 = -1.45, y1 = 0.32, z = 0.34, b = 0.66; castBox(g, x0, y0, x1 - x0, y1 - y0, 1.3);
        for (const x of [x0 + 0.5, x1 - 0.5]) { poly(g, rrPts(x - 0.4, 0, 0.8, 0.8, 0.4, onY(y0 + 0.2)), '#2E2A44'); }
        slab(g, x0 - 0.08, y0 - 0.06, z - 0.06, x1 - x0 + 0.16, y1 - y0 + 0.12, 0.2, 0.18, s >= 4 ? GOLD : '#DDE4F2'); slab(g, x0, y0, z, x1 - x0, y1 - y0, b, 0.24, RED, '#FF8A78');
        const t = z + b, cx0 = x0 + 0.28, cx1 = x1 - 0.72, cy0 = y0 + 0.14, cy1 = y1 - 0.14, ch = 0.72; slab(g, cx0, cy0, t - 0.02, cx1 - cx0, cy1 - cy0, ch, 0.2, CREAM); slab(g, cx0 - 0.08, cy0 - 0.08, t + ch - 0.04, cx1 - cx0 + 0.16, cy1 - cy0 + 0.16, 0.17, 0.24, RED, '#FF8A78');
        const glass = (map, u, v, w, h) => { poly(g, rrPts(u - 0.05, v - 0.05, w + 0.1, h + 0.1, 0.12, map), '#FFFDF7'); poly(g, rrPts(u, v, w, h, 0.09, map), LIGHTS ? '#7FD3F7' : '#8A9DB8'); poly(g, [map(u + w * 0.12, v + h * 0.94), map(u + w * 0.42, v + h * 0.94), map(u + w * 0.22, v + h * 0.06), map(u + 0.02, v + h * 0.06)], 'rgba(255,255,255,.55)'); };
        glass(onY(cy1), cx0 + 0.2, t + 0.14, 0.5, 0.4); glass(onY(cy1), cx0 + 0.84, t + 0.14, 0.5, 0.4); glass(onX(cx1), -cy1 + 0.16, t + 0.12, cy1 - cy0 - 0.32, 0.42);
        // stripe, door, star badge, lamps and grille
        poly(g, rrPts(x0 + 0.1, t - 0.24, x1 - x0 - 0.2, 0.1, 0.04, onY(y1)), CREAM); opening(g, onY(y1), -0.54, 0.62, 0.72); poly(g, rrPts(-y1 + 0.16, z + 0.16, y1 - y0 - 0.32, 0.3, 0.1, onX(x1)), '#8E3648'); for (let i = 0; i < 4; i++) poly(g, rrPts(-y1 + 0.5 + i * 0.22, z + 0.18, 0.08, 0.26, 0.03, onX(x1)), '#FFF3DA');
        for (const u of [-y1 + 0.3, -y0 - 0.3]) { poly(g, rrPts(u - 0.2, z + 0.2, 0.4, 0.4, 0.2, onX(x1 + 0.01)), CREAM); poly(g, rrPts(u - 0.14, z + 0.26, 0.28, 0.28, 0.14, onX(x1 + 0.02)), LIGHTS ? '#FFE07A' : '#BBAFC0'); }
        for (const x of [x0 + 0.5, x1 - 0.5]) wheelAt(g, x, y1 + 0.12, 0.4, 0.4, YEL);
        poly(g, starOn((u, v) => P(u, v, t + 0.004), x1 - 0.36, (y0 + y1) / 2, 0.3), YEL, 0.05);
        if (s >= 1) { brick(g, cx0 + 0.1, cy0 + 0.04, t + ch + 0.13, 0.44, 0.44, 0.26, BLUE, 2, 2); brick(g, cx0 + 0.16, cy0 + 0.74, t + ch + 0.13, 0.44, 0.44, 0.26, JADE, 2, 2); }
        if (s >= 2) { const a = -1.72, c = 0.95, d = 0.72; castBox(g, a, c, d, d, 0.7); slab(g, a + 0.03, c - 0.08, 0.56, d - 0.06, 0.1, 0.56, 0.06, '#FFB23E'); slab(g, a, c, 0, d, d, 0.6, 0.08, BLUE, '#3A3260'); poly(g, starOn(onY(c + d), a + d / 2, 0.3, 0.22), YEL, 0.03); poly(g, starOn(onX(a + d), -c - d / 2, 0.3, 0.22), YEL, 0.03); TOPZ.jack = [a + d / 2, c + d / 2, 0.56]; } else TOPZ.jack = null;
        TOPZ.key = [cx1 - 0.5, (cy0 + cy1) / 2, t + ch + 0.12]; TOPZ.toy = [cx1 - 0.02, cy0 + 0.02, t + ch + 0.12];
      },
      music(g, s) { // the Gift Shop: a giant present with a door
        const x = -1.14, w = 1.72, h = 0.94 + Math.min(s, 3) * 0.04, f = x + w, m = x + w / 2, B = BLUE, R = RED;
        castBox(g, x, x, w, w, h + 0.3);
        if (s >= 1) { castBox(g, 0.78, -1.6, 0.7, 0.7, 0.6); giftBox(g, 0.78, -1.6, 0, 0.7, 0.54, JADE, CREAM); let q = P(1.13, -1.25, 0.7); if (s >= 3) { giftBox(g, 0.9, -1.48, 0.68, 0.46, 0.34, ROSE, CREAM); q = P(1.13, -1.25, 1.14); } drawBow(g, q[0], q[1], C * 0.3, CREAM, 1); }
        slab(g, x - 0.08, x - 0.08, 0, w + 0.16, w + 0.16, 0.1, 0.16, '#FFB23E');
        slab(g, x, x, 0.08, w, w, h, 0.1, B);
        const dots = (map, u0, u1, v0, v1) => { for (let i = 0, v = v0; v < v1; v += 0.25, i++) for (let u = u0 + (i % 2) * 0.17; u < u1; u += 0.34) poly(g, rrPts(u, v, 0.12, 0.12, 0.06, map), 'rgba(255,255,255,.5)'); }; dots(onY(f), x + 0.08, f - 0.12, 0.16, h - 0.04); dots(onX(f), -f + 0.08, -x - 0.12, 0.16, h - 0.04);
        const bw = 0.34, z = 0.08 + h, o = 0.09, lh = 0.27, t = z + lh; poly(g, rrPts(m - bw / 2, 0.08, bw, h, 0.01, onY(f)), lit(R)); poly(g, rrPts(-m - bw / 2, 0.08, bw, h, 0.01, onX(f)), dark(R));
        opening(g, onY(f + 0.005), m, 0.54, 0.6); for (const u of [m - 0.74, m + 0.4]) windowAt(g, onY(f), u, 0.38, 0.34, 0.36, 0.1); for (const u of [-m - 0.74, -m + 0.4]) windowAt(g, onX(f), u, 0.38, 0.34, 0.36, 0.1);
        slab(g, x - o, x - o, z, w + o * 2, w + o * 2, lh, 0.12, '#6A9DF7', '#8FB9FF');
        for (const [map, dk] of [[onY(f + o), 0], [onX(f + o), 1]]) { poly(g, rrPts((dk ? -m : m) - bw / 2, z, bw, lh, 0.01, map), dk ? dark(R) : mix(R, '#FFFFFF', 0.16)); for (let i = 0; i < 7; i++) { const u = (dk ? -f - o : x - o) + (i + 0.5) * (w + o * 2) / 7; poly(g, rrPts(u - 0.14, z - 0.12, 0.28, 0.2, 0.14, map), i === 3 ? (dk ? dark(R) : lit(R)) : dk ? '#E6C2A0' : '#FFF8EA'); } }
        poly(g, rrPts(m - bw / 2, x - o, bw, w + o * 2, 0.01, onGround(t)), '#FF8A78'); poly(g, rrPts(x - o, m - bw / 2, w + o * 2, bw, 0.01, onGround(t)), '#FF8A78');
        if (s >= 2) { castBox(g, -1.78, 0.82, 0.64, 0.64, 0.5); giftBox(g, -1.78, 0.82, 0, 0.64, 0.48, YEL, VIOLET); const q = P(-1.46, 1.14, 0.63); drawBow(g, q[0], q[1], C * 0.28, VIOLET, 1); }
        TOPZ.note = [m, m, t]; TOPZ.music = [f - 0.04, x + 0.06, t];
      }
    };

    // ---------- benches ----------
    const table = (g, c, t) => { castBox(g, 0.6, 0.6, 1.16, 0.84, 0.45); slab(g, 0.66, 0.66, 0, 1.04, 0.72, 0.36, 0.09, c); for (let i = 0; i < 3; i++) poly(g, rrPts(0.78 + i * 0.32, 0.1, 0.16, 0.16, 0.08, onY(1.38)), 'rgba(255,255,255,.75)'); slab(g, 0.6, 0.6, 0.36, 1.16, 0.84, 0.1, 0.09, t || CREAM); };
    const bench = {
      wood(g) { castCyl(g, 0.95, 0.95, 0.42, 0.35); lathe(g, 0.95, 0.95, 0, [[0.46, 0], [0.38, 0.1], [0.37, 0.34]], BARK, 0.3); poly(g, circ(0.95, 0.95, 0.37, 0.34), '#8F4F30'); poly(g, circ(0.95, 0.95, 0.32, 0.345), LOGEND); g.strokeStyle = '#DC9C58'; g.lineWidth = Math.max(0.6, 0.04 * C); for (const r of [0.22, 0.12]) { trace(g, circ(0.95, 0.95, r, 0.345)); g.stroke(); } log(g, 1.35, 1.85, 1.5, 0, 0.13); log(g, 1.35, 1.85, 1.24, 0, 0.13); },
      plank(g) { table(g, RED, '#FFE3A2'); line(g, P(0.7, 0.98, 0.465), P(1.66, 0.98, 0.465), '#8A6A58', C * 0.06); },
      toy(g) { table(g, BLUE); for (const [x, c] of [[0.76, ROSE], [0.94, YEL]]) { cyl(g, x, 0.74, 0.46, 0.08, 0.14, '#E6EBF6', 0.08, c); } },
      music(g) { table(g, BLUE); for (const [x, y, c] of [[1.58, 0.76, RED], [1.36, 0.72, YEL]]) { cyl(g, x, y, 0.46, 0.12, 0.04, CREAM); cyl(g, x, y, 0.5, 0.085, 0.15, c); cyl(g, x, y, 0.65, 0.12, 0.04, CREAM); } }
    };

    // ---------- goods ----------
    const goods = {
      wood(g) { log(g, -0.42, 0.42, 0, 0, 0.21); },
      plank(g) { for (const [x, w, z, c] of [[-0.45, 0.9, 0, '#F0AC3E'], [-0.42, 0.86, 0.14, '#FFCB55']]) { slab(g, x, -0.21, z, w, 0.42, 0.12, 0.04, c, '#FFDD86'); } line(g, P(-0.3, -0.06, 0.265), P(0.3, -0.06, 0.265), 'rgba(200,130,40,.55)', Math.max(0.6, C * 0.03)); line(g, P(-0.2, 0.08, 0.265), P(0.36, 0.08, 0.265), 'rgba(200,130,40,.55)', Math.max(0.6, C * 0.03)); },
      toy(g) { // a little wooden car with plank yellow showing under the paint
        slab(g, -0.45, -0.21, 0.07, 0.9, 0.42, 0.08, 0.06, '#FFCB55'); slab(g, -0.43, -0.2, 0.14, 0.86, 0.4, 0.17, 0.09, RED, '#FF8A78'); slab(g, -0.3, -0.16, 0.31, 0.46, 0.32, 0.19, 0.08, CREAM, RED); poly(g, rrPts(-0.23, 0.34, 0.14, 0.11, 0.03, onY(0.16)), AZURE); poly(g, rrPts(-0.05, 0.34, 0.14, 0.11, 0.03, onY(0.16)), AZURE); poly(g, rrPts(-0.12, 0.34, 0.24, 0.11, 0.03, onX(0.16)), '#4F96D6');
        for (const x of [-0.24, 0.25]) { poly(g, rrPts(x - 0.13, -0.02, 0.26, 0.26, 0.13, onY(0.23)), '#3C3658'); poly(g, rrPts(x - 0.06, 0.05, 0.12, 0.12, 0.06, onY(0.235)), YEL); } },
      music(g) { giftBox(g, -0.29, -0.29, 0, 0.58, 0.34, BLUE, RED); const q = P(0, 0, 0.46); drawBow(g, q[0], q[1], C * 0.32, RED, 1); }
    };

    // ---------- helpers: the toys run the town ----------
    const folk = {
      wood: { skin: '#F5C29B', top: '#3FA877', k: 1.04, beat: 2, arm: [-0.9, 1], mouth: false, // Moss, a garden gnome with an axe
        body: h => { h.g.fillStyle = '#7A4A2E'; h.g.fillRect(-0.27 * h.k, -0.24 * h.k, 0.54 * h.k, 0.08 * h.k); h.E(0.03, -0.2, 0.05, 0.05, GOLD); },
        hat: h => { const { g, k } = h; g.fillStyle = h.grad(-0.3, 0.34, '#FFFDF6'); g.beginPath(); g.moveTo(-0.29 * k, -0.74 * k); g.quadraticCurveTo(-0.34 * k, -0.3 * k, 0.05 * k, -0.24 * k); g.quadraticCurveTo(0.36 * k, -0.32 * k, 0.3 * k, -0.74 * k); g.quadraticCurveTo(0.2 * k, -0.62 * k, 0.07 * k, -0.64 * k); g.quadraticCurveTo(-0.16 * k, -0.62 * k, -0.29 * k, -0.74 * k); g.fill(); h.E(0.07, -0.645, 0.06, 0.05, '#F09A80');
          g.fillStyle = h.grad(-0.38, 0.38, RED); g.beginPath(); g.moveTo(-0.37 * k, -0.84 * k); g.quadraticCurveTo(-0.24 * k, -1.2 * k, 0.1 * k, -1.52 * k); g.quadraticCurveTo(0.2 * k, -1.1 * k, 0.37 * k, -0.86 * k); g.quadraticCurveTo(0, -0.98 * k, -0.37 * k, -0.84 * k); g.fill(); h.E(0.1, -1.5, 0.07, 0.07, '#FFE07A'); },
        tool: (c, k) => { c.strokeStyle = '#E0A060'; c.lineWidth = k * 0.07; c.beginPath(); c.moveTo(0, k * 0.08); c.lineTo(0, -k * 0.44); c.stroke(); c.fillStyle = '#E4EAF6'; c.beginPath(); c.moveTo(-k * 0.05, -k * 0.5); c.quadraticCurveTo(k * 0.14, -k * 0.52, k * 0.25, -k * 0.58); c.quadraticCurveTo(k * 0.31, -k * 0.4, k * 0.23, -k * 0.22); c.lineTo(-k * 0.05, -k * 0.3); c.fill(); } },
      plank: { skin: '#B87646', top: '#4A83EE', k: 1.0, beat: 1, arm: [0.1, 0.28], mouth: false, // Pip, a busy beaver in a hard hat
        body: h => { h.E(0.03, -0.24, 0.17, 0.17, '#F3CFA0'); for (const x of [-0.17, 0.2]) { h.g.fillStyle = '#4A83EE'; rr(h.g, (x - 0.04) * h.k, -0.5 * h.k, 0.08 * h.k, 0.3 * h.k, 0.03 * h.k); h.g.fill(); } },
        behind: h => { const { g, k } = h; g.save(); g.translate(-0.3 * k, -0.14 * k); g.rotate(-0.7); g.fillStyle = h.grad(-0.2, 0.2, '#7A4530'); g.beginPath(); g.ellipse(-0.14 * k, 0, 0.3 * k, 0.17 * k, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,210,160,.4)'; g.lineWidth = k * 0.02; for (const q of [-0.28, -0.14, 0]) { g.beginPath(); g.moveTo(q * k, -0.13 * k); g.lineTo((q + 0.06) * k, 0.13 * k); g.moveTo((q + 0.06) * k, -0.13 * k); g.lineTo(q * k, 0.13 * k); g.stroke(); } g.restore(); for (const x of [-0.27, 0.27]) { h.E(x, -0.93, 0.1, 0.1, '#9A5F38'); h.E(x, -0.92, 0.055, 0.055, '#E8A98A'); } },
        hat: h => { const { g, k } = h; h.E(0.08, -0.61, 0.17, 0.12, '#F3CFA0'); g.fillStyle = '#FFFFFF'; rr(g, 0.02 * k, -0.58 * k, 0.12 * k, 0.12 * k, 0.025 * k); g.fill(); g.fillStyle = 'rgba(120,80,60,.5)'; g.fillRect(0.075 * k, -0.57 * k, 0.012 * k, 0.1 * k); h.E(0.08, -0.665, 0.06, 0.042, '#4A2B28');
          g.fillStyle = h.grad(-0.32, 0.32, '#FFC531'); g.beginPath(); g.arc(0, -0.88 * k, 0.28 * k, Math.PI, 0); g.fill(); rr(g, -0.33 * k, -0.92 * k, 0.74 * k, 0.085 * k, 0.04 * k); g.fill(); g.fillStyle = '#FFE9A0'; rr(g, -0.05 * k, -1.17 * k, 0.1 * k, 0.26 * k, 0.05 * k); g.fill(); } },
      toy: { skin: '#BFE0F0', top: '#FF8A5C', k: 1.06, beat: 1.5, arm: [-0.6, 0.75], // Juno, a wind-up tin robot
        behind: h => { const { g, k } = h; g.strokeStyle = '#E0A032'; g.lineWidth = k * 0.06; g.beginPath(); g.moveTo(-0.24 * k, -0.34 * k); g.lineTo(-0.36 * k, -0.34 * k); g.stroke(); for (const y of [-0.45, -0.23]) { g.beginPath(); g.ellipse(-0.42 * k, y * k, 0.075 * k, 0.1 * k, 0, 0, TAU); g.stroke(); } },
        body: h => { h.E(0.04, -0.28, 0.13, 0.13, CREAM); h.E(0.04, -0.28, 0.1, 0.1, '#8FE0F2'); h.g.strokeStyle = RED; h.g.lineWidth = h.k * 0.03; h.g.beginPath(); h.g.moveTo(0.04 * h.k, -0.28 * h.k); h.g.lineTo(0.1 * h.k, -0.34 * h.k); h.g.stroke(); },
        hat: h => { const { g, k } = h; for (const x of [-0.35, 0.36]) h.E(x, -0.74, 0.07, 0.11, ORANGE); g.fillStyle = h.grad(-0.34, 0.36, '#A9D6EC'); rr(g, -0.34 * k, -1.04 * k, 0.7 * k, 0.58 * k, 0.17 * k); g.fill(); g.fillStyle = '#F4FCFF'; rr(g, -0.19 * k, -0.93 * k, 0.5 * k, 0.38 * k, 0.13 * k); g.fill(); h.E(-0.1, -0.63, 0.05, 0.032, 'rgba(255,110,120,.5)'); h.E(0.24, -0.63, 0.045, 0.032, 'rgba(255,110,120,.5)'); g.strokeStyle = '#7C8CA8'; g.lineWidth = k * 0.045; g.beginPath(); g.moveTo(0.01 * k, -1.04 * k); g.lineTo(0.01 * k, -1.24 * k); g.stroke(); h.E(0.01, -1.29, 0.085, 0.085, RED); h.E(-0.015, -1.315, 0.028, 0.028, '#FFD6CC'); },
        tool: (c, k) => { c.strokeStyle = '#E0A060'; c.lineWidth = k * 0.065; c.beginPath(); c.moveTo(0, k * 0.06); c.lineTo(0, -k * 0.42); c.stroke(); c.fillStyle = '#5E6C92'; rr(c, -k * 0.13, -k * 0.54, k * 0.3, k * 0.17, k * 0.05); c.fill(); } },
      music: { skin: '#FFD3B0', top: '#3E63D6', k: 1.1, round: 0.02, beat: 1, arm: [-0.8, 0.5], mouth: false, // Otto, a nutcracker with a curl of ribbon
        body: h => { for (const y of [-0.4, -0.28, -0.16]) h.E(0.04, y, 0.032, 0.032, GOLD); h.g.fillStyle = '#FFF6E2'; h.g.fillRect(-0.26 * h.k, -0.13 * h.k, 0.54 * h.k, 0.05 * h.k); for (const x of [-0.25, 0.26]) h.E(x, -0.47, 0.1, 0.06, GOLD); },
        behind: h => { h.E(-0.2, -0.72, 0.16, 0.22, '#FFFDF8'); h.E(0.22, -0.72, 0.12, 0.2, '#FFFDF8'); },
        hat: h => { const { g, k } = h; h.E(0.08, -0.5, 0.14, 0.12, '#FFFDF8'); h.E(-0.03, -0.625, 0.12, 0.052, '#FFFDF8'); h.E(0.17, -0.625, 0.12, 0.052, '#FFFDF8'); h.E(0.07, -0.67, 0.045, 0.036, '#F09A80'); g.fillStyle = h.grad(-0.3, 0.3, '#3E63D6'); rr(g, -0.28 * k, -1.5 * k, 0.56 * k, 0.6 * k, 0.12 * k); g.fill(); g.fillStyle = GOLD; rr(g, -0.29 * k, -1.0 * k, 0.58 * k, 0.08 * k, 0.03 * k); g.fill(); g.fillStyle = '#2B3C86'; g.beginPath(); g.ellipse(0.08 * k, -0.9 * k, 0.27 * k, 0.055 * k, 0.04, 0, TAU); g.fill(); g.fillStyle = YEL; starPath(g, 0.04 * k, -1.2 * k, 0.12 * k, 0); g.fill(); h.E(0.0, -1.58, 0.08, 0.13, RED); },
        tool: (c, k) => { c.strokeStyle = RED; c.lineWidth = k * 0.06; c.beginPath(); c.moveTo(0, k * 0.06); c.bezierCurveTo(k * 0.2, -k * 0.08, -k * 0.16, -k * 0.2, k * 0.06, -k * 0.36); c.stroke(); } }
    };

    // ---------- moving parts ----------
    const blade = new Path2D(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, b = (i + 0.75) / 18 * TAU; blade.lineTo(Math.cos(a), Math.sin(a)); blade.lineTo(Math.cos(b) * 0.85, Math.sin(b) * 0.85); } blade.closePath();
    function saw(c, o, r, cut, ang) { // upright blade facing left; cut is how far above its centre the slot sits
      c.save(); c.transform(C, C * K, 0, -C * H, o[0], o[1]); c.beginPath(); c.rect(-2, cut, 4, 3); c.clip(); c.scale(r, r); c.rotate(-ang); c.fillStyle = '#8D97B8'; c.fill(blade); c.fillStyle = '#E3E9F6'; c.beginPath(); c.arc(0, 0, 0.8, 0, TAU); c.fill(); c.strokeStyle = '#A9B4D2'; c.lineWidth = 0.07; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.moveTo(Math.cos(a) * 0.4, Math.sin(a) * 0.4); c.lineTo(Math.cos(a) * 0.66, Math.sin(a) * 0.66); } c.stroke(); c.fillStyle = RED; c.beginPath(); c.arc(0, 0, 0.28, 0, TAU); c.fill(); c.fillStyle = YEL; c.beginPath(); c.arc(0, 0, 0.12, 0, TAU); c.fill(); c.restore();
    }
    function put(c, s, p, x, y) { c.save(); c.translate(p[0], p[1]); c.scale(x, y == null ? x : y); blit(c, s, 0, 0); c.restore(); }
    const live = {
      wood: {
        front(e, v) { const sp = e.calm ? 0 : Math.max(0, Math.sin(v.phase * TAU * 2)) * v.work; put(e.ctx, e.art.good.wood, P(0.95, 0.95, 0.35), 0.8 + sp * 0.1, 0.8 - sp * 0.12); },
        fx(e, v, u) { v.emit = 0.42; const p = e.at('wood', 0.95, 0.95, 0.6); e.emit('chip', p[0], p[1], { vx: rnd(-70, 70) * u, vy: rnd(-120, -70) * u, g: 320 * u, life: 0.6, size: rnd(3, 5) * u, col: '#FFDFA6', vr: 8 }); if (Math.random() < 0.4) { const q = e.at('wood', rnd(-1.6, 1), -1.5, 1.4); e.emit('leaf', q[0], q[1], { vx: rnd(6, 22) * u, vy: 16 * u, life: 2.2, size: 5 * u, col: '#5FCB86', rot: rnd(0, 6), vr: 2 }); } }
      },
      plank: {
        top(e, v) { const q = v.tops && v.tops.blade; if (q) saw(e.ctx, P(q[0], q[1], q[2]), 1.12, 0, v.phase * TAU * 0.8); },
        front(e, v, on) { const c = e.ctx; saw(c, P(1.17, 0.98, 0.46), 0.48, 0, v.phase * TAU * 1.5); if (on) { const u = e.calm ? 0.5 : (v.phase * 0.9) % 1; c.globalAlpha = Math.min(1, Math.sin(u * Math.PI) * 2.4); put(c, e.art.good.plank, P(lerp(0.75, 1.5, u), 1.22, 0.47), 0.62); c.globalAlpha = 1; } },
        fx(e, v, u) { v.emit = 0.11; const p = e.at('plank', 1.4, 1.0, 0.55); e.emit('dust', p[0], p[1], { vx: rnd(20, 85) * u, vy: rnd(-95, -30) * u, g: 240 * u, life: 0.55, size: rnd(1.4, 2.8) * u, col: '#FFE3A0' }); const q = v.tops && v.tops.chimney; if (q && Math.random() < 0.28) { const a = e.at('plank', q[0], q[1], q[2] + 0.1); e.emit('puff', a[0], a[1], { vx: rnd(5, 14) * u, vy: -30 * u, life: 1.9, size: rnd(7, 10) * u, a: 0.75, grow: 10 * u }); } }
      },
      toy: {
        top(e, v) {
          const c = e.ctx, k = v.tops && v.tops.key, j = v.tops && v.tops.jack; c.lineCap = 'round';
          if (k) { const q = P(k[0], k[1], k[2]), a = Math.cos(v.phase * TAU * 0.5), w = C * 0.44, L = C * 0.34; line(c, q, [q[0], q[1] - L], '#C9862B', C * 0.18); line(c, [q[0] - C * 0.03, q[1]], [q[0] - C * 0.03, q[1] - L], '#FFD97A', C * 0.05); for (const d of [-1, 1]) { c.strokeStyle = d * a > 0 ? '#FFD04F' : '#E0A032'; c.lineWidth = C * 0.17; c.beginPath(); c.ellipse(q[0] + d * a * w * 0.85, q[1] - L - C * 0.26, Math.max(C * 0.03, Math.abs(a) * w * 0.72), w * 0.72, 0, 0, TAU); c.stroke(); } E(c, q[0], q[1] - L - C * 0.26, C * 0.1, C * 0.12, '#F2B53C'); }
          if (j) { // the jack bounces on its spring
            const q = P(j[0], j[1], j[2]), bob = e.calm ? 0 : Math.sin(e.t * 3 + v.phase * 4) * (0.05 + 0.1 * v.work), L = C * (0.62 + bob), x1 = q[0] + (e.calm ? 0 : Math.sin(e.t * 1.7) * C * 0.06); c.strokeStyle = '#B7C3DE'; c.lineWidth = C * 0.07; c.beginPath(); for (let i = 0; i <= 24; i++) { const f = i / 24; c.lineTo(lerp(q[0], x1, f) + Math.sin(f * TAU * 4) * C * 0.14, q[1] - L * f); } c.stroke();
            const y = q[1] - L - C * 0.2, r = C * 0.29; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; E(c, x1 + Math.cos(a) * r * 0.95, y + r * 0.85 + Math.sin(a) * r * 0.2, r * 0.3, r * 0.26, i % 2 ? YEL : CREAM); }
            for (const d of [-1, 1]) { c.fillStyle = d < 0 ? ROSE : JADE; c.beginPath(); c.moveTo(x1, y - r * 1.15); c.quadraticCurveTo(x1 + d * r * 1.1, y - r * 2.0, x1 + d * r * 1.45, y - r * 0.5); c.quadraticCurveTo(x1 + d * r * 1.0, y - r * 1.0, x1 + d * r * 0.86, y - r * 0.1); c.fill(); E(c, x1 + d * r * 1.45, y - r * 0.45, r * 0.2, r * 0.2, YEL); }
            E(c, x1, y, r, r, '#FFE2C4'); c.fillStyle = INK; for (const d of [-0.3, 0.36]) { c.beginPath(); c.ellipse(x1 + d * r, y - r * 0.1, r * 0.1, r * 0.16, 0, 0, TAU); c.fill(); } E(c, x1 + r * 0.04, y + r * 0.18, r * 0.17, r * 0.15, RED); c.strokeStyle = INK; c.lineWidth = Math.max(0.8, r * 0.09); c.beginPath(); c.arc(x1 + r * 0.04, y + r * 0.2, r * 0.42, 0.4, Math.PI - 0.4); c.stroke();
          }
        },
        front(e, v, on) {
          const c = e.ctx, hit = e.calm ? 0 : Math.pow(Math.max(0, Math.sin(v.phase * TAU * 1.5)), 3) * v.work, b = P(1.2, 1.04, 0.46); if (on) put(c, e.art.good.toy, b, 0.85 * (1 + hit * 0.12), 0.85 * (1 - hit * 0.2));
          const a = P(1.2, 0.68, 0.46), tz = C * H * 1.0; c.strokeStyle = '#5E6C92'; c.lineWidth = C * 0.14; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0], a[1] - tz); c.lineTo(b[0], b[1] - tz); c.stroke(); const hd = lerp(0.76, 0.52, hit) * C * H; line(c, [b[0], b[1] - tz], [b[0], b[1] - hd], '#D6DDEE', C * 0.09); c.fillStyle = YEL; rr(c, b[0] - C * 0.22, b[1] - hd - C * 0.09, C * 0.44, C * 0.18, C * 0.06); c.fill();
        },
        fx(e, v, u) { v.emit = 0.66; const p = e.at('toy', 1.2, 1.02, 0.8); for (let i = 0; i < 2; i++) e.emit('spark', p[0], p[1], { vx: rnd(-60, 60) * u, vy: rnd(-80, -30) * u, g: 160 * u, life: 0.5, size: rnd(3, 5) * u, col: i ? '#FFB3A5' : GOLD, vr: 4 }); }
      },
      music: {
        top(e, v) { const q = v.tops && v.tops.note; if (!q) return; const p = P(q[0], q[1], q[2]); drawBow(e.ctx, p[0], p[1] - C * 0.12, C * 0.8, RED, 1 + (e.calm ? 0 : Math.sin(v.phase * TAU) * 0.06 * v.work)); },
        front(e, v, on) { if (!on) return; const u = e.calm ? 0.8 : v.phase % 1, gift = u > 0.42, k = gift ? 1 + Math.max(0, 0.62 - u) * 1.1 : 1 - Math.max(0, u - 0.3) * 4; put(e.ctx, e.art.good[gift ? 'music' : 'toy'], P(1.1, 1.08, 0.46), k * 0.92, (gift ? 2 - k : k) * 0.92); },
        fx(e, v, u) { v.emit = 0.7; const p = e.at('music', 1.1, 1.06, 0.9); for (let i = 0; i < 3; i++) e.emit('confetti', p[0], p[1], { vx: rnd(-55, 55) * u, vy: rnd(-95, -45) * u, g: 150 * u, drag: 1.2, life: 0.9, size: rnd(2.5, 4) * u, col: [RED, YEL, '#8CB4FF'][i], rot: rnd(0, 6), vr: rnd(-6, 6) }); }
      }
    };

    // ---------- surroundings ----------
    const ring = (o, z, r) => rrPts(-HB - o, -HB - o, (HB + o) * 2, (HB + o) * 2, (r || RB) + o, onGround(z)), horizon = e => e.Hh * (e.small ? 0.24 : 0.2);
    const SIDE = (TR - TRR) * 2, BEND = TRR * Math.PI / 2, LOOP = (SIDE + BEND) * 4;
    function track(d) { // point and heading on the rail loop, running left, back, right, front like the goods
      d = ((d % LOOP) + LOOP) % LOOP; const q = Math.floor(d / (SIDE + BEND)), r = d - q * (SIDE + BEND), h = TR - TRR; let x, y, a; if (r < SIDE) { x = -TR; y = h - r; a = -Math.PI / 2; } else { const t = (r - SIDE) / TRR; x = -h - Math.cos(t) * TRR; y = -h - Math.sin(t) * TRR; a = -Math.PI / 2 + t; }
      for (let i = 0; i < q; i++) { const n = -y; y = x; x = n; } return [x, y, a + q * Math.PI / 2];
    }
    function rails(g) {
      for (let d = 0; d < LOOP; d += 0.42) { const [x, y, a] = track(d), c = Math.cos(a), s = Math.sin(a), q = (u, v, z) => P(x + u * c - v * s, y + u * s + v * c, z); poly(g, [q(-0.1, -0.5, ZM + 0.02), q(0.1, -0.5, ZM + 0.02), q(0.1, 0.5, ZM + 0.02), q(-0.1, 0.5, ZM + 0.02)], '#E0A060', 0.05); }
      for (const [v, dz, c, w] of [[-0.29, 0.0, 'rgba(60,50,120,.35)', 0.14], [0.29, 0.0, 'rgba(60,50,120,.35)', 0.14], [-0.29, 0.07, RED, 0.12], [0.29, 0.07, RED, 0.12], [-0.29, 0.1, '#FFB9A8', 0.04], [0.29, 0.1, '#FFB9A8', 0.04]]) { const o = []; for (let d = 0; d < LOOP; d += 0.3) { const [x, y, a] = track(d); o.push(P(x - Math.sin(a) * v, y + Math.cos(a) * v, ZM + dz)); } trace(g, o); g.strokeStyle = c; g.lineWidth = C * w; g.lineJoin = 'round'; g.stroke(); }
    }
    function car(g, kind, a) {
      const z = ZM + 0.1, O = [0, 0], c = Math.cos(a), s = Math.sin(a), q = (u, v, zz) => P(u * c - v * s, u * s + v * c, zz), col = { loco: RED, loco2: BLUE, w0: YEL, w1: JADE, w2: AZURE, w3: ORANGE }[kind], loco = kind[0] === 'l';
      poly(g, rrPts(-0.6, -0.36, 1.24, 0.8, 0.14, (i, j) => q(i, j, ZM)), 'rgba(50,40,110,.28)');
      const wheels = v => { for (const u of loco ? [-0.4, -0.05, 0.32] : [-0.34, 0.34]) { const o = []; for (let i = 0; i < 16; i++) { const t = i / 16 * TAU; o.push(q(u + Math.cos(t) * 0.17, v, z + 0.15 + Math.sin(t) * 0.17)); } poly(g, o, '#3C3658'); poly(g, o.map(p => [lerp(q(u, v, z + 0.15)[0], p[0], 0.5), lerp(q(u, v, z + 0.15)[1], p[1], 0.5)]), '#FFE07A'); } };
      obox(g, O, a, 0, 0, 1.14, 0.62, z + 0.1, 0.16, 0.07, loco ? '#3C3658' : '#B97E4A');
      if (loco) { const back = c + s > 0, boiler = () => { obox(g, O, a, 0.2, 0, 0.72, 0.46, z + 0.26, 0.42, 0.16, col); cyl(g, 0.4 * c, 0.4 * s, z + 0.66, 0.1, 0.16, '#3C3658', 0.13); cyl(g, 0.4 * c, 0.4 * s, z + 0.82, 0.15, 0.07, GOLD); cyl(g, 0.08 * c, 0.08 * s, z + 0.66, 0.1, 0.07, GOLD); }, cab = () => { obox(g, O, a, -0.34, 0, 0.46, 0.6, z + 0.26, 0.56, 0.07, CREAM); obox(g, O, a, -0.34, 0, 0.6, 0.74, z + 0.82, 0.1, 0.08, YEL); const w = []; for (const [u, v] of [[-0.46, 0.5], [-0.22, 0.5], [-0.22, 0.72], [-0.46, 0.72]]) w.push(q(u, 0.302 * (c > 0 ? 1 : -1), z + v)); if (Math.abs(c) > 0.2) poly(g, w, AZURE); else { const f = [[-0.18, 0.5], [0.18, 0.5], [0.18, 0.72], [-0.18, 0.72]].map(p => q(s > 0 ? -0.108 : -0.572, p[0], z + p[1])); if (s < 0) poly(g, f, AZURE); } }; if (back) { cab(); boiler(); } else { boiler(); cab(); } }
      else { obox(g, O, a, 0, 0, 1.02, 0.66, z + 0.26, 0.24, 0.08, col); obox(g, O, a, 0, 0, 0.88, 0.52, z + 0.48, 0.02, 0.06, dark(col), mix(col, SHADE, 0.4)); }
      wheels(0.33 * (c >= 0 ? 1 : -1));
    }
    function drawTrain(e, front) {
      const c = e.ctx, art = e.art, kinds = ['loco', 'w0', 'w1', 'w2', 'w3'], ids = DISTS.toytown.ids, cars = [], run = e.calm ? 13.6 : e.t * 1.05 + (art.dash || 0); if (!e.calm && e.boost > 0.01 && front) art.dash = (art.dash || 0) + e.dt * e.boost * 1.6;
      for (let n = 0; n < 2; n++) for (let i = 0; i < kinds.length; i++) { const d = run + n * LOOP / 2 - i * 1.3, q = track(d); if ((q[0] + q[1] > 0) === front) cars.push([q, i ? kinds[i] : n ? 'loco2' : 'loco', i - 1]); }
      cars.sort((a, b) => a[0][0] + a[0][1] - b[0][0] - b[0][1]); c.save(); c.translate(e.ox, e.oy);
      for (const [q, kind, load] of cars) {
        const N = 32, h = ((Math.round(q[2] / TAU * N) % N) + N) % N, key = kind + h, s = art.cars[key] || (art.cars[key] = sprite(C * 1.2, C * 1.4, C * 1.2, C * 1.1, g => car(g, kind, h / N * TAU))), p = P(q[0], q[1], 0); blit(c, s, p[0], p[1]);
        if (load >= 0) { const id = ids[load]; put(c, e.state.stations[id].level > 0 ? art.good[id] : art.cube, P(q[0], q[1], ZM + 0.58), 0.74 / art.gs); }
        else if (!e.calm && Math.random() < e.dt * 5) { const f = P(q[0] + Math.cos(q[2]) * 0.4, q[1] + Math.sin(q[2]) * 0.4, ZM + 1.1); e.emit('puff', e.ox + f[0], e.oy + f[1], { vx: rnd(-6, 8), vy: -26, life: 1.3, size: rnd(5, 8) * e.U(), a: 0.85, grow: 9 }); }
      }
      c.restore();
    }
    function cube(g) { const s = 0.44; slab(g, -s / 2, -s / 2, 0, s, s, 0.44, 0.06, YEL, '#FFE38F'); poly(g, starOn(onY(s / 2), 0, 0.22, 0.15), RED); poly(g, starOn(onX(s / 2), 0, 0.22, 0.15), BLUE); }

    function crayon(g, x, y, L, w, a, c) { // standing on its flat end at x, y
      g.save(); g.translate(x, y); g.rotate(a); const G = (k) => { const q = g.createLinearGradient(-w / 2, 0, w / 2, 0); q.addColorStop(0, mix(k, '#FFFFFF', 0.12)); q.addColorStop(0.3, mix(k, '#FFFFFF', 0.34)); q.addColorStop(0.62, k); q.addColorStop(1, mix(k, SHADE, 0.3)); return q; };
      g.fillStyle = G(c); g.beginPath(); g.moveTo(-w * 0.42, -L * 0.8); g.lineTo(-w * 0.16, -L * 0.97); g.quadraticCurveTo(0, -L * 1.01, w * 0.16, -L * 0.97); g.lineTo(w * 0.42, -L * 0.8); g.fill(); rr(g, -w / 2, -L * 0.8, w, L * 0.9, w * 0.08); g.fill();
      g.fillStyle = G(mix(c, '#FFFFFF', 0.28)); g.fillRect(-w / 2, -L * 0.7, w, L * 0.8); g.fillStyle = G(mix(c, '#2B2350', 0.3)); g.fillRect(-w / 2, -L * 0.66, w, L * 0.035); g.fillRect(-w / 2, -L * 0.6, w, L * 0.016); g.beginPath(); g.ellipse(0, -L * 0.34, w * 0.3, L * 0.12, 0, 0, TAU); g.fill(); g.restore();
    }
    const HUES = [BLUE, '#5B9BF5', AZURE, VIOLET, BLUE, '#7C93F3', AZURE, RED, YEL, ROSE, ORANGE, '#5B9BF5', JADE];
    function sky(g, e) {
      const W = e.W, Hh = e.Hh, u = Math.min(W, Hh), y0 = horizon(e); let r = 23; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
      let G = g.createLinearGradient(0, 0, 0, y0 * 1.15); G.addColorStop(0, '#3FA9F2'); G.addColorStop(0.6, '#9ADCFB'); G.addColorStop(1, '#FFF2C6'); g.fillStyle = G; g.fillRect(0, 0, W, Hh);
      // a painted wooden rainbow and a hazy skyline of blocks
      const rx = W * 0.15, R = Math.min(u * 0.235, y0 * 1.1 + 20); [[RED, 1], [ORANGE, 0.86], [YEL, 0.72], [JADE, 0.58], [AZURE, 0.44]].forEach(([c, k]) => { g.strokeStyle = mix(c, '#E8F6FF', 0.22); g.lineWidth = R * 0.142; g.beginPath(); g.arc(rx, y0 + u * 0.03, R * k, Math.PI, 0); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = R * 0.02; g.beginPath(); g.arc(rx, y0 + u * 0.03, R * (k + 0.045), Math.PI * 1.05, Math.PI * 1.6); g.stroke(); });
      for (let x = -u * 0.02, i = 0; x < W; i++) { const w = u * (0.05 + rand() * 0.05), h = u * (0.035 + rand() * 0.09), c = mix([AZURE, VIOLET, '#FFB6C6', '#8FB4FF', '#FFD98A'][i % 5], '#CDEBFF', 0.5), k = rand(); g.fillStyle = c; rr(g, x, y0 - h, w * 0.96, h + u * 0.06, u * 0.006); g.fill(); g.fillStyle = mix(c, '#FFFFFF', 0.3); if (k < 0.36) { g.beginPath(); g.moveTo(x - w * 0.04, y0 - h); g.lineTo(x + w * 0.48, y0 - h - w * 0.62); g.lineTo(x + w, y0 - h); g.fill(); } else if (k < 0.62) { g.beginPath(); g.arc(x + w * 0.48, y0 - h, w * 0.44, Math.PI, 0); g.fill(); } else for (const q of [0.2, 0.62]) g.fillRect(x + w * q - w * 0.06, y0 - h - w * 0.13, w * 0.26, w * 0.14); x += w; }
      G = g.createLinearGradient(0, y0, 0, Hh); G.addColorStop(0, '#A9C9FF'); G.addColorStop(0.45, '#86A6FA'); G.addColorStop(1, '#6C84EE'); g.fillStyle = G; g.fillRect(0, y0, W, Hh - y0);
      g.save(); g.translate(e.ox, e.oy);
      // foam play mat with puzzle joints
      const T = 2.4, lim = Math.ceil((W / 2 / C + Hh / C / K) / T / 1.2), vis = (x, y) => { const p = P(x, y, 0); return p[0] > -W / 2 - 3 * C && p[0] < W / 2 + 3 * C && p[1] + e.oy > y0 - 3 * C && p[1] + e.oy < Hh + 3 * C; };
      g.save(); g.beginPath(); g.rect(-e.ox, y0 - e.oy, W, Hh); g.clip(); for (let i = -lim; i <= lim; i++) for (let j = -lim; j <= lim; j++) { const x = i * T, y = j * T; if (!vis(x, y) || (i + j) % 2) continue; poly(g, rrPts(x, y, T, T, 0.06, onGround(ZM)), 'rgba(255,255,255,.17)'); for (const [a, b] of [[x + T / 2, y - 0.16], [x + T + 0.16, y + T / 2]]) poly(g, circ(a, b, 0.3, ZM, 18), 'rgba(255,255,255,.17)'); } g.restore();
      poly(g, ring(0.34, ZM), 'rgba(50,45,130,.26)'); rails(g);
      // building-brick hills all round, pale far away and bright nearby
      const S = 1.5, n = Math.ceil(lim * T / S), list = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = i * S, y = j * S, cx = x + S / 2, cy = y + S / 2, m = Math.max(Math.abs(cx), Math.abs(cy)) - S / 2, p = P(cx, cy, 0), sy = p[1] + e.oy, k = rand(), k2 = rand(); rand(); if (p[0] < -W / 2 - 2 * C || p[0] > W / 2 + 2 * C || sy < y0 + C * 0.3 || sy > Hh + 3 * C) continue; const fr = cx + cy > 0, edge = Math.max(cx, cy) > Math.max(-cx, -cy) ? 1 : 0; if (m < TR + (fr || edge ? 0.62 : 0.5)) continue; let lv = Math.floor((m - TR) * (fr ? 0.55 : 0.5) + k * 1.7); lv = clamp(lv, k < 0.2 && m > TR + 1.4 ? 1 : 0, 3); list.push([x, y, lv, k2, clamp((sy - y0) / (Hh - y0), 0, 1)]); }
      list.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
      for (const [x, y, lv, k2, d] of list) for (let z = 0; z < lv; z++) { const c = HUES[Math.floor(((k2 + z * 0.37) % 1) * HUES.length)], q = mix(c, '#CFE6FF', clamp(0.5 - d * 1.1, 0, 0.5)), s = z === lv - 1; s ? brick(g, x + 0.02, y + 0.02, ZM + z * 0.72, S - 0.04, S - 0.04, 0.72, q, 2, 2) : slab(g, x + 0.02, y + 0.02, ZM + z * 0.72, S - 0.04, S - 0.04, 0.72, 0.07, q); }
      g.restore();
      // the big wheel's stand
      const w = wheelSpot(e); g.lineCap = 'round'; E(g, w.x + w.r * 0.15, w.y + w.h, w.r * 0.85, w.r * 0.2, 'rgba(50,45,130,.28)'); for (const [d, c] of [[0.62, '#E3C9D4'], [-0.62, CREAM]]) line(g, [w.x, w.y], [w.x + d * w.r, w.y + w.h], c, w.r * 0.12); g.fillStyle = '#B93F55'; rr(g, w.x - w.r * 0.86, w.y + w.h - w.r * 0.04, w.r * 1.72, w.r * 0.22, w.r * 0.08); g.fill(); g.fillStyle = RED; rr(g, w.x - w.r * 0.86, w.y + w.h - w.r * 0.1, w.r * 1.72, w.r * 0.18, w.r * 0.08); g.fill();
      // crayons and a toy ball in the near corners
      const L = u * 0.36, cw = u * 0.066, bx = u * 0.035; crayon(g, bx - u * 0.03, Hh + u * 0.02, L * 0.95, cw, -0.16, VIOLET); crayon(g, bx + u * 0.04, Hh + u * 0.05, L * 1.02, cw, 0.1, RED); crayon(g, bx + u * 0.12, Hh + u * 0.06, L * 0.86, cw, 0.36, YEL); crayon(g, bx + u * 0.2, Hh + u * 0.09, L * 0.74, cw, 0.62, JADE);
      const br = u * 0.095, X = W - u * 0.19, Y = Hh - u * 0.035; E(g, X + br * 0.3, Y + br * 0.75, br * 1.1, br * 0.3, 'rgba(50,45,130,.3)'); g.save(); g.beginPath(); g.arc(X, Y, br, 0, TAU); g.clip(); g.fillStyle = CREAM; g.fillRect(X - br, Y - br, br * 2, br * 2); [[RED, -1.9], [YEL, -0.2], [AZURE, 1.5], [JADE, 3.1]].forEach(([c, a]) => { g.fillStyle = c; g.beginPath(); g.moveTo(X - br * 0.25, Y - br * 0.4); g.quadraticCurveTo(X + Math.cos(a) * br * 0.6 + br * 0.2, Y + Math.sin(a) * br * 0.6, X + Math.cos(a) * br * 1.5, Y + Math.sin(a) * br * 1.5); g.lineTo(X + Math.cos(a + 0.85) * br * 1.5, Y + Math.sin(a + 0.85) * br * 1.5); g.quadraticCurveTo(X + Math.cos(a + 0.85) * br * 0.5, Y + Math.sin(a + 0.85) * br * 0.7, X - br * 0.25, Y - br * 0.4); g.fill(); }); G = g.createRadialGradient(X - br * 0.35, Y - br * 0.45, br * 0.1, X, Y, br * 1.05); G.addColorStop(0, 'rgba(255,255,255,.65)'); G.addColorStop(0.4, 'rgba(255,255,255,0)'); G.addColorStop(1, 'rgba(60,40,110,.4)'); g.fillStyle = G; g.fillRect(X - br, Y - br, br * 2, br * 2); g.restore(); E(g, X - br * 0.25, Y - br * 0.4, br * 0.13, br * 0.11, CREAM);
    }
    const wheelSpot = e => { const u = Math.min(e.W, e.Hh), r = u * (e.small ? 0.088 : 0.105), h = r * 1.42; return { x: e.W - r * 1.3, y: (e.small ? Math.max(horizon(e) * 0.7, 62 + r * 0.7) : horizon(e) * 0.74), r, h }; };
    function land(g) {
      const a = ring(0.04, ZM), b = hull(a.concat(ring(0, 0))), q = ext(b); let G = g.createLinearGradient(q[0], 0, q[1], 0); G.addColorStop(0, '#FFC23A'); G.addColorStop(0.47, '#F7A32C'); G.addColorStop(0.53, '#D97A2E'); G.addColorStop(1, '#C0622F'); trace(g, b); g.fillStyle = G; g.fill();
      const top = ring(0, 0), t = ext(top); G = g.createLinearGradient(t[0], t[2], t[1] * 0.6, t[3]); G.addColorStop(0, '#FFE884'); G.addColorStop(0.55, '#FFD84F'); G.addColorStop(1, '#FFC53A'); trace(g, top); g.fillStyle = G; g.fill(); rim(g, top, 0.85);
      const s = 0.62, free = (x, y) => { const px = Math.abs(Math.abs(x) - D) < PLOT + 0.16 && Math.abs(Math.abs(y) - D) < PLOT + 0.16; if (px) return false; const m = HB - RB, dx = Math.max(0, Math.abs(x) - m), dy = Math.max(0, Math.abs(y) - m); return Math.hypot(dx, dy) < RB - 0.22 && Math.abs(x) < HB - 0.2 && Math.abs(y) < HB - 0.2 && Math.hypot(x, y) > 1.25; };
      const st = []; for (let i = -9; i < 9; i++) for (let j = -9; j < 9; j++) { const x = (i + 0.5) * s, y = (j + 0.5) * s; if (free(x, y)) st.push([x, y]); } st.sort((m, n) => m[0] + m[1] - n[0] - n[1]); for (const [x, y] of st) stud(g, x, y, 0, 0.19, '#FFC43C');
      // the town square: a big star badge
      poly(g, circ(0, 0.03, 1.06, 0), '#E79A2E'); poly(g, circ(0, 0, 1.04, 0.02), RED); poly(g, circ(0, 0, 0.88, 0.02), CREAM); poly(g, starOn((u, v) => { const r = Math.PI / 4; return P(u * Math.cos(r) - v * Math.sin(r), -u * Math.sin(r) - v * Math.cos(r), 0.03); }, 0, 0, 0.66), YEL, 0.08);
    }
    function lock(g, id, col) { // an unopened plot: a bright tile with loose bricks waiting to be built
      const w = PLOT * 2; slab(g, -PLOT, -PLOT, 0, w, w, 0.1, 0.5, mix(col, '#FFFFFF', 0.2), mix(col, '#FFFFFF', 0.55)); poly(g, rrPts(-1.5, -1.5, 3, 3, 0.5, onGround(0.1)), mix(col, '#FFFFFF', 0.76));
      g.setLineDash([C * 0.3, C * 0.24]); g.lineCap = 'round'; trace(g, rrPts(-PLOT + 0.26, -PLOT + 0.26, w - 0.52, w - 0.52, 0.35, onGround(0.1))); g.strokeStyle = '#FFFFFF'; g.lineWidth = Math.max(1.4, C * 0.08); g.stroke(); g.setLineDash([]);
      const set = [RED, BLUE, YEL, JADE].filter(c => c !== col), i = DISTS.toytown.ids.indexOf(id); brick(g, -1.15, -1.3, 0.1, 0.8, 0.4, 0.3, set[i % 3], 2, 1); brick(g, -0.95, -1.28, 0.4, 0.4, 0.4, 0.3, set[(i + 1) % 3], 1, 1); brick(g, 0.85, -0.75, 0.1, 0.4, 0.8, 0.3, set[(i + 2) % 3], 1, 2); brick(g, -1.3, 0.75, 0.1, 0.42, 0.42, 0.3, set[(i + 2) % 3], 1, 1); brick(g, 0.6, 1.05, 0.1, 0.8, 0.4, 0.3, set[(i + 1) % 3], 2, 1);
    }
    function pinwheel(g, r) { const c = [RED, YEL, BLUE, ROSE, JADE, ORANGE]; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i / 6 * TAU); g.fillStyle = c[i]; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.quadraticCurveTo(r * 0.62, -r * 0.95, r * 0.6, -r * 0.42); g.closePath(); g.fill(); g.fillStyle = mix(c[i], SHADE, 0.28); g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.6, -r * 0.42); g.quadraticCurveTo(r * 0.3, -r * 0.5, 0, -r * 0.5); g.closePath(); g.fill(); g.restore(); } E(g, 0, 0, r * 0.14, r * 0.14, CREAM); E(g, 0, 0, r * 0.07, r * 0.07, GOLD); }
    function balloon(g, r) { // hot-air balloon, basket at the bottom
      const cols = [RED, CREAM, YEL, CREAM, RED]; g.save(); g.beginPath(); g.moveTo(-r * 0.3, r * 1.15); g.bezierCurveTo(-r * 0.6, r * 0.7, -r, r * 0.5, -r, 0); g.arc(0, 0, r, Math.PI, 0); g.bezierCurveTo(r, r * 0.5, r * 0.6, r * 0.7, r * 0.3, r * 1.15); g.closePath(); g.save(); g.clip(); cols.forEach((c, i) => { g.fillStyle = c; g.beginPath(); const a = -1 + i * 0.4, b = a + 0.4; g.moveTo(0, -r * 1.02); g.quadraticCurveTo(a * r * 1.25, -r * 0.3, a * r * 0.34, r * 1.2); g.lineTo(b * r * 0.34, r * 1.2); g.quadraticCurveTo(b * r * 1.25, -r * 0.3, 0, -r * 1.02); g.fill(); if (!i || i === 4) { g.fillRect(i ? r * 0.62 : -r * 1.1, -r, r * 0.5, r * 1.8); } });
      const G = g.createRadialGradient(-r * 0.4, -r * 0.4, 0, 0, 0, r * 1.3); G.addColorStop(0, 'rgba(255,255,255,.5)'); G.addColorStop(0.45, 'rgba(255,255,255,0)'); G.addColorStop(1, 'rgba(70,40,110,.35)'); g.fillStyle = G; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.6); g.restore(); g.restore();
      for (const d of [-1, 1]) line(g, [d * r * 0.26, r * 1.14], [d * r * 0.2, r * 1.5], '#A8734A', Math.max(0.8, r * 0.04)); g.fillStyle = '#D99A55'; rr(g, -r * 0.26, r * 1.46, r * 0.52, r * 0.36, r * 0.1); g.fill(); g.fillStyle = '#F6C98A'; rr(g, -r * 0.29, r * 1.44, r * 0.58, r * 0.1, r * 0.05); g.fill();
    }
    function kite(c, x, y, s, a, b, sway) { c.save(); c.translate(x, y); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(0, s * 0.8); c.bezierCurveTo(sway * s * 0.5, s * 1.4, -sway * s * 0.6, s * 1.9, sway * s * 0.4, s * 2.5); c.stroke(); for (let i = 0; i < 3; i++) { const k = 1.25 + i * 0.45, q = sway * s * 0.12 * Math.sin(i * 2.6 + 1); c.fillStyle = i % 2 ? b : a; c.beginPath(); c.moveTo(q, s * k); c.lineTo(q - s * 0.18, s * (k - 0.1)); c.lineTo(q - s * 0.18, s * (k + 0.1)); c.lineTo(q + s * 0.18, s * (k - 0.1)); c.lineTo(q + s * 0.18, s * (k + 0.1)); c.fill(); } c.rotate(0.2 + sway * 0.12); const P4 = [[0, -s], [s * 0.66, -s * 0.15], [0, s * 0.85], [-s * 0.66, -s * 0.15]]; for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? b : a; c.beginPath(); c.moveTo(0, -s * 0.15); c.lineTo(P4[i][0], P4[i][1]); c.lineTo(P4[(i + 1) % 4][0], P4[(i + 1) % 4][1]); c.fill(); } c.restore(); }
    function bigWheel(e) {
      const c = e.ctx, w = wheelSpot(e), t = e.calm ? 0.3 : e.t * 0.3, n = 8, r = w.r, at = i => [w.x + Math.cos(t + i / n * TAU) * r, w.y + Math.sin(t + i / n * TAU) * r]; c.lineCap = 'round';
      for (const [k, col, lw] of [[1, '#C93F56', 0.1], [1, '#FF8A78', 0.045], [0.6, YEL, 0.05]]) { c.strokeStyle = col; c.lineWidth = r * lw; c.beginPath(); c.arc(w.x, w.y, r * k, 0, TAU); c.stroke(); }
      c.strokeStyle = CREAM; c.lineWidth = r * 0.05; c.beginPath(); for (let i = 0; i < n; i++) { const p = at(i); c.moveTo(w.x, w.y); c.lineTo(p[0], p[1]); } c.stroke(); E(c, w.x, w.y, r * 0.17, r * 0.17, YEL); E(c, w.x, w.y, r * 0.08, r * 0.08, RED);
      const cols = [BLUE, YEL, JADE, ROSE], s = r * 0.165; for (let i = 0; i < n; i++) { const p = at(i), col = cols[i % 4]; c.fillStyle = CREAM; c.fillRect(p[0] - s * 0.72, p[1], s * 1.44, s * 0.7); c.fillStyle = col; rr(c, p[0] - s * 0.86, p[1] + s * 0.6, s * 1.72, s * 0.86, s * 0.36); c.fill(); c.beginPath(); c.moveTo(p[0] - s * 1.02, p[1] + s * 0.22); c.quadraticCurveTo(p[0], p[1] - s * 1.0, p[0] + s * 1.02, p[1] + s * 0.22); c.fill(); }
    }
    function behind(e) {
      const c = e.ctx, W = e.W, Hh = e.Hh, u = Math.min(W, Hh), t = e.calm ? 0 : e.t, y0 = horizon(e); blit(c, e.art.balloon, W * 0.685 + Math.sin(t * 0.25) * u * 0.02, y0 * 0.42 + Math.sin(t * 0.6) * u * 0.008); kite(c, W * 0.315 + Math.sin(t * 0.7) * u * 0.012, y0 * (e.small ? 0.86 : 0.66) + Math.sin(t * 1.1) * u * 0.01, u * 0.034, ROSE, YEL, Math.sin(t * 1.6)); bigWheel(e);
      for (const [x, y, k, sp] of [[W - u * 0.06, Hh - u * 0.3, 1, 1.1], [u * 0.055, Hh * 0.335, 0.72, -1.5]]) { const p = e.art.pin, s = k; c.lineCap = 'round'; line(c, [x, y], [x, y + u * 0.34 * k], '#E9EDF8', u * 0.014 * k); line(c, [x + u * 0.003, y], [x + u * 0.003, y + u * 0.34 * k], '#B4BEDC', u * 0.005 * k); c.save(); c.translate(x, y); c.rotate(e.calm ? 0.2 : t * sp); c.scale(s, s); blit(c, p, 0, 0); c.restore(); }
    }

    // ---------- toy trees: stacking rings on a wooden peg ----------
    function tree(g, s, hue) { const c = hue ? ['#2FB48C', '#4CC98F', '#7DDC86', '#B6EA7C'] : ['#1FA598', '#36BBA0', '#62D0A4', '#A2E39A']; cyl(g, 0, 0, 0, 0.12 * s, 0.4 * s, '#D08A4E', 0.1 * s); [[0.34, 0.58, 0.4], [0.7, 0.48, 0.38], [1.04, 0.37, 0.35], [1.35, 0.26, 0.3]].forEach(([z, r, h], i) => lathe(g, 0, 0, z * s, [[r * 0.72 * s, 0], [r * s, h * 0.3 * s], [r * s, h * 0.6 * s], [r * 0.66 * s, h * s]], c[i], 0.45)); ball(g, 0, 0, 1.76 * s, 0.15 * s, hue ? YEL : RED); }

    return {
      build, bench, goods, folk, live, sky, land, lock, behind, under: e => drawTrain(e, false), ground: e => drawTrain(e, true), plants: [g => tree(g, 1, 0), g => tree(g, 1, 1)],
      sprites(art, e) { const u = Math.min(e.W, e.Hh), q = u * 0.085, b = u * 0.05; art.cars = {}; art.cube = atScale(C * art.gs * 0.92, () => sprite(C, C * 1.1, C, C, cube)); art.pin = sprite(q * 1.1, q * 1.1, q * 1.1, q * 1.1, g => pinwheel(g, q)); art.balloon = sprite(b * 1.2, b * 1.2, b * 1.2, b * 2, g => balloon(g, b)); },
      pile: { wood: [1.5, -0.2], plank: [1.35, -1.38], toy: [1.5, -1.3], music: [1.62, -0.3] }, man: { wood: [0.62, 1.66], plank: [0.98, 1.8], toy: [1.0, 1.88], music: [0.95, 1.9] }, stack: { wood: [0.36, 1], plank: [0.26, 1], toy: [0.48, 1.05], music: [0.38, 1.1] },
      plantsAt: { wood: [[-1.6, -1.55, 1.1, 0], [1.05, -1.75, 0.0, 1], [-1.72, -0.3, 0.95, 1], [-1.55, 1.35, 0.85, 0], [-0.7, -1.8, 1.0, 1], [-0.75, 1.78, 0.62, 1]] },
      pal: { open: '#FFF6E2', top: '#FFF1D6', rail: ['#E3E9F8', '#FFFFFF'], bed: '#5B62A8', cloud: ['#FFFFFF', '#E4F1FF'], veil: '#DDF0FF', mist: '#DCEBFF', rays: 0.6, bob: 0, sky: 0.45, chip: 0.3 }
    };
  }

  // Stand-in art for a district in data.js whose own file is missing: plain huts, boxes and helpers, so the game still runs.
  function plainKit(A, did) {
    const ss = TW.DATA.stations.filter(q => q.district === did), col = TW.DATA.districts.find(q => q.id === did).color, per = f => ss.reduce((o, q) => { o[q.id] = f(q); return o; }, {}), hex = '#F3E7DA';
    return {
      build: per(q => (g, s) => { const h = 1.1 + s * 0.12; castBox(g, -1.5, -1.5, 1.9, 1.9, h); slab(g, -1.5, -1.5, 0, 1.9, 1.9, h, 0.2, q.color); opening(g, onY(0.4), -0.55, 0.6, 0.7); windowAt(g, onX(0.4), 0.35, 0.4, 0.45, 0.45, 0.1); TOPZ[q.id] = [-0.55, -0.55, h]; }),
      bench: per(() => g => { castBox(g, 0.6, 0.6, 1.1, 0.8, 0.4); slab(g, 0.6, 0.6, 0, 1.1, 0.8, 0.4, 0.1, hex); }),
      goods: per(q => g => slab(g, -0.3, -0.3, 0, 0.6, 0.6, 0.5, 0.1, q.color)),
      folk: per(q => ({ skin: '#FFD9B8', top: q.color, k: 1, beat: 1, arm: [-0.4, 0.5], hat: h => h.E(0, -0.98, 0.26, 0.12, q.color) })),
      live: per(() => ({})), pile: per(() => [1.55, -0.3]), man: per(() => [0.95, 1.82]), stack: per(() => [0.5, 1.1]), plantsAt: {},
      sky(g, e) { const G = g.createLinearGradient(0, 0, 0, e.Hh); G.addColorStop(0, mix(col, '#FFFFFF', 0.45)); G.addColorStop(1, mix(col, '#FFFFFF', 0.8)); g.fillStyle = G; g.fillRect(0, 0, e.W, e.Hh); },
      land(g) { const r = z => rrPts(-5.5, -5.5, 11, 11, 2.1, onGround(z)); trace(g, hull(r(-0.6).concat(r(0)))); g.fillStyle = mix(col, SHADE, 0.3); g.fill(); trace(g, r(0)); g.fillStyle = '#FFF0DC'; g.fill(); },
      lock(g, id, c) { slab(g, -PLOT, -PLOT, 0, PLOT * 2, PLOT * 2, 0.1, 0.5, mix(c, '#FFFFFF', 0.6)); }
    };
  }
  // To add a district: list it in data.js, then set TW.WORLD_KITS.<id> in js/world-<id>.js, loaded before this file.
  // A kit only defines functions at this point. Its pictures are drawn the first time the district is shown (buildSteps).
  const KITS = Object.assign({ toytown: toyTown }, TW.WORLD_KITS);
  for (const key of TW.DATA.districts.map(q => q.id)) {
    let kit = null; try { kit = KITS[key] && KITS[key](KIT); } catch (err) { console.error('World art for ' + key + ' failed to load', err); }
    const d = DISTS[key] = kit || plainKit(KIT, key); d.id = key; d.pal = Object.assign({}, PAL, d.pal);
    for (const pair of [[BUILD, d.build], [BENCH, d.bench], [GOODS, d.goods], [FOLK, d.folk], [PILE, d.pile], [MAN, d.man], [STACKZ, d.stack], [PLANTS, d.plantsAt], [LIVE, d.live]]) Object.assign(pair[0], pair[1]);
  }
  for (const key in DISTS) { const d = DISTS[key]; d.ids = TW.DATA.stations.filter(q => (q.district || 'toytown') === key).map(q => q.id); d.ids.forEach((id, i) => { SPOT[id] = SLOTS[i]; }); }
  // Belts: fixed axis value, start, end, and which axis they run on.
  const beltsFor = ids => [{ from: ids[0], to: ids[1], ax: 'y', f: -D, a: D - 0.95, b: -D + 0.5 }, { from: ids[1], to: ids[2], ax: 'x', f: -D, a: -D + 0.5, b: D - 1.5 }, { from: ids[2], to: ids[3], ax: 'y', f: D, a: -D + 0.5, b: D - 1.2 }].map(b => Object.assign({ items: [], queue: 0, gap: 0, pop: 0, popV: 0, off: 0, len: Math.abs(b.b - b.a) }, b));
  const MAXP = 260;

  TW.createWorld = function (canvas, engine) {
    const ctx = canvas.getContext('2d');
    const defs = {}; TW.DATA.stations.forEach(s => { defs[s.id] = s; });
    let W = 0, Hh = 0, ox = 0, oy = 0, ready = false, t = 0, small = false, fs = 13;
    let art = {}, boostA = 0, flash = 0, starRise = null, hover = null, ptr = null, parX = 0, parY = 0, celebrate = 0;
    const tapFns = [], parts = [], free = [];
    let cur = DISTS.toytown, IDS = cur.ids, belts = beltsFor(IDS), target = cur.id, trans = null, arts = {}, ghost = false, glowA = 0, heat = 0, tapTok = 12, coinTok = 4, ringAt = 0, hits = 0, pressAt = -9, press = [0, 0], bank = null, bankAt = -9;
    const view = {}, starFns = [], stars = [];
    for (const key in DISTS) DISTS[key].ids.forEach((id, i) => { view[id] = { id, i, did: key }; });
    function resetViews() {
      IDS.forEach((id, i) => { const s = engine.state.stations[id], open = s.level > 0, v = view[id]; Object.assign(v, { stage: -1, open, pop: open ? 1 : 0, popV: 0, sq: 0, sqV: 0, work: s.running ? 1 : 0, phase: i * 0.37, hov: 0, man: s.auto ? 1 : 0, manV: 0, emit: 0, shownP: 0, lw: 0, heat: 0, bub: 0, label: null, saleAt: 0, saleSum: 0, hopAt: -9 }); });
      belts.forEach(b => { const on = view[b.from].open && view[b.to].open; b.pop = on ? 1 : 0; b.popV = 0; b.queue = 0; b.items.length = 0; if (on && engine.state.stations[b.to].auto) for (let q = b.len - 0.5; q > 0.3; q -= 1.15) b.items.push(q); });
    }
    resetViews();
    const isOpen = did => { const q = engine.state.districts; return did === 'toytown' || !q || !!(q[did] && q[did].open); };
    const shown = id => ready && view[id] && view[id].did === cur.id && isOpen(cur.id);
    const landKey = () => IDS.map(id => +view[id].open).join('');
    const rm = () => !!(engine.state.settings && engine.state.settings.reducedMotion);
    const stageOf = lv => { let n = 0; for (const m of TW.DATA.milestones) if (lv >= m) n++; return Math.min(4, n); };
    const origin = id => { const s = SPOT[id]; return [ox + PX(s[0], s[1]), oy + PY(s[0], s[1], 0)]; };

    // ---------- layout ----------
    function measure() {
      const host = canvas.parentElement; if (!host) return [0, 0];
      return [host.clientWidth, host.clientHeight];
    }
    let stacked = false;
    function layout(w, h) {
      W = w; Hh = h; ready = false; parts.length = 0; arts = {};
      if (w < 40 || h < 40) return;
      DPR = clamp(window.devicePixelRatio || 1, 1, w * h > 1.6e6 ? 1.5 : 2);
      canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; canvas.style.display = 'block';
      small = Math.min(w, h * 1.1) < 560;
      const mx = small ? 8 : w * 0.035, my = small ? 12 : h * 0.045;
      // When the panel sits underneath, its round corners cover the last 22px of the stage.
      stacked = canvas.getBoundingClientRect().bottom < window.innerHeight - 40; if (stacked) h -= 22;
      const bar = stacked || w < 560 ? Math.min(60, h * 0.2) : 0; // narrow stages: the district tabs float across the top, so the island sits below them
      // Pick the camera tilt by aspect: tall stages look down more steeply so the island fills the frame.
      const up = k => 6 * k + 3.25 * Math.sqrt(2 * (1 - k * k)), dn = k => 9.9 * k + 0.75 * Math.sqrt(2 * (1 - k * k));
      let best = 0;
      for (let k = 0.48; k <= (small ? 0.74 : 0.64); k += 0.02) {
        const c = Math.min((w - mx * 2) / (19.2), (h - (bar ? bar + 16 : my * 2 + (small ? 12 : 16))) / (up(k) + dn(k)));
        if (c >= best * 0.995) { best = Math.max(best, c); C = c; K = k; }
      }
      H = Math.sqrt(2 * (1 - K * K));
      ox = w / 2; const used = (up(K) + dn(K)) * C; oy = bar + (bar ? Math.min((h - bar - used) / 2, 14) : (h - used) / 2) + up(K) * C - (small ? 2 : 0);
      fs = clamp(C * 0.29, 11, 15);
      ready = true; IDS.forEach(id => { view[id].stage = -1; }); build();
    }

    // What the district files get to work with.
    const env = { ctx, get W() { return W; }, get Hh() { return Hh; }, get ox() { return ox; }, get oy() { return oy; }, get small() { return small; }, get t() { return t; }, get calm() { return rm(); }, get boost() { return boostA; }, get glow() { return glowA; }, get art() { return art; }, get fs() { return fs; }, get parX() { return parX; }, get state() { return engine.state; }, dt: 0, emit: (a, b, c, d) => emit(a, b, c, d), at: (a, b, c, d) => at(a, b, c, d), U: () => U(), plane: (a, b, c) => plane(a, b, c), pill: (a, b, c, d, e, f) => pill(a, b, c, d, e, f) };
    // Art is made in small steps, so a district switch can spread the work over a few veiled frames.
    function build() { buildSteps().forEach(f => f()); }
    function buildSteps() {
      if (arts[cur.id]) { art = arts[cur.id]; return []; }
      const steps = [];
      const keep = Object.keys(arts); if (keep.length > 1) delete arts[keep[0]]; // at most two districts stay in memory
      art = arts[cur.id] = { meta: {}, b: {}, dim: {}, bench: {}, good: {}, folk: {}, tree: [], belt: [] };
      steps.push(() => { art.sky = sprite(0, 0, W, Hh, drawSky); });
      const gs = small ? 1.28 : 0.98;
      art.gs = gs;
      IDS.forEach(id => steps.push(() => {
        view[id].stage = -1; view[id].lw = 0;
        art.bench[id] = sprite(2 * C, 2 * C, 4 * C, 4 * C, g => BENCH[id](g));
        art.good[id] = atScale(C * gs * 0.92, () => sprite(C * 0.95, C * 1.1, C * 0.95, C * 0.85, g => GOODS[id](g)));
        const k = C * FOLK[id].k * (small ? 1.22 : 1.05);
        art.folk[id] = sprite(k * 0.6, k * 1.5, k * 0.6, k * 0.2, g => folkBody(g, id, k)); art.folk[id].k = k;
      }));
      steps.push(() => {
      for (const q of cur.plants || []) art.tree.push(sprite(C * 1.5, C * 2.6, C * 1.5, C, q));
      if (cur.sprites) cur.sprites(art, env);
      });
      steps.push(() => belts.forEach((b, i) => { const v = b.ax === 'y', lo = Math.min(b.a, b.b), hi = Math.max(b.a, b.b), w = 0.5, m = C * 0.8, q = ext(v ? [P(b.f - w, lo, 0.4), P(b.f + w, lo, 0), P(b.f - w, hi, 0), P(b.f + w, hi, 0)] : [P(lo, b.f - w, 0.4), P(lo, b.f + w, 0), P(hi, b.f - w, 0), P(hi, b.f + w, 0)]); art.belt[i] = sprite(m - q[0], m - q[2], q[1] + m, q[3] + m, g => drawBelt(g, b)); }));
      steps.push(() => {
      art.coin = sprite(16, 16, 16, 16, g => { g.fillStyle = '#D9973A'; g.beginPath(); g.arc(0, 1, 11, 0, TAU); g.fill(); const G = g.createRadialGradient(-4, -5, 1, 0, 0, 12); G.addColorStop(0, '#FFF0B8'); G.addColorStop(0.6, GOLD); G.addColorStop(1, '#EBA93C'); g.fillStyle = G; g.beginPath(); g.arc(0, -0.5, 10.5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(190,120,40,.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, -0.5, 7, 0, TAU); g.stroke(); });
      art.puff = sprite(20, 20, 20, 20, g => { const G = g.createRadialGradient(-5, -6, 2, 0, 0, 18); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.65, 'rgba(255,250,244,.85)'); G.addColorStop(1, 'rgba(235,220,232,0)'); g.fillStyle = G; g.fillRect(-20, -20, 40, 40); });
      art.clouds = [0, 1].map(v => { const q = clamp(W / 1000, 0.5, 1.1); return sprite(150 * q, 70 * q, 150 * q, 50 * q, g => { g.scale(q, q); const G = g.createLinearGradient(0, -55, 0, 30); G.addColorStop(0, cur.pal.cloud[0]); G.addColorStop(1, cur.pal.cloud[1]); g.fillStyle = G; g.beginPath(); const c = v ? [[-70, 4, 24], [-32, -12, 34], [16, -20, 38], [62, 0, 28]] : [[-58, 4, 24], [-12, -14, 36], [38, -2, 28]]; for (const p of c) { g.moveTo(p[0] + p[2], p[1]); g.arc(p[0], p[1], p[2], 0, TAU); } g.fill(); rr(g, v ? -96 : -82, 2, v ? 188 : 150, 26, 13); g.fill(); }); });
      art.warm = sprite(0, 0, 128, 128, g => { const G = g.createRadialGradient(64, 52, 8, 64, 64, 92); G.addColorStop(0, 'rgba(255,214,130,.5)'); G.addColorStop(0.55, 'rgba(255,170,90,.32)'); G.addColorStop(1, 'rgba(240,110,90,.42)'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); });
      art.rays = sprite(256, 256, 256, 256, g => { const G = g.createRadialGradient(0, 0, 20, 0, 0, 250); G.addColorStop(0, 'rgba(255,205,110,.75)'); G.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = G; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 250, a, a + 0.26); g.closePath(); g.fill(); } });
      });
      return steps;
    }

    function drawSky(g) {
      cur.sky(g, env);
    }

    function drawLand(g) {
      cur.land(g, env); for (const id of IDS) drawPlot(g, id);
    }
    function drawPlot(g, id) {
      const [cx, cy] = SPOT[id], open = ghost || view[id].open, pal = cur.pal, L = pal.lock, o = P(cx, cy, 0), w = PLOT * 2; g.save(); g.translate(o[0], o[1]);
      shadow(g, rrPts(-PLOT + 0.06, -PLOT + 0.02, w + 0.06, w, 0.5, onGround(0)), 0.12, 0.2);
      if (open) {
        slab(g, -PLOT, -PLOT, 0, w, w, 0.1, 0.5, mix(defs[id].color, pal.open, 0.5), pal.top); if (cur.deck) cur.deck(g, id);
        trace(g, rrPts(-PLOT + 0.15, -PLOT + 0.15, w - 0.3, w - 0.3, 0.38, onGround(0.1))); g.strokeStyle = rgba(defs[id].color, 0.55); g.lineWidth = Math.max(1, C * 0.05); g.stroke();
      } else if (cur.lock) cur.lock(g, id, defs[id].color);
      else {
        slab(g, -PLOT, -PLOT, 0, w, w, 0.07, 0.5, L[0], L[1]);
        poly(g, rrPts(-1.45, -1.45, 2.9, 2.9, 0.6, onGround(0.07)), L[2]); poly(g, rrPts(-1.45, -1.39, 2.9, 2.84, 0.6, onGround(0.07)), L[3]);
        g.setLineDash([C * 0.3, C * 0.24]); g.lineCap = 'round'; trace(g, rrPts(-PLOT + 0.24, -PLOT + 0.24, w - 0.48, w - 0.48, 0.35, onGround(0.07))); g.strokeStyle = 'rgba(255,250,240,.95)'; g.lineWidth = Math.max(1.2, C * 0.07); g.stroke(); g.setLineDash([]);
        // raked soil, a few sprouts and stones
        g.strokeStyle = rgba(L[4], 0.24); g.lineWidth = Math.max(1, C * 0.09); for (let i = -2; i <= 2; i++) { const a = P(-1.05, i * 0.5, 0.07), b = P(1.05, i * 0.5, 0.07); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
        for (const [x, y, q] of [[-1.62, -0.9, 0.2], [1.6, -1.35, 0.15], [-1.45, 1.6, 0.17]]) dome(g, x, y, 0.06, q, q, L[6]);
        for (const [x, y] of [[-0.5, -1.3], [1.2, 0.4], [-1.4, 0.2], [0.2, 1.35]]) { const p = P(x, y, 0.07); g.fillStyle = L[5]; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(p[0] + d * C * 0.1, p[1] - C * 0.16, C * 0.12, C * 0.06, d * -0.6, 0, TAU); g.fill(); } g.strokeStyle = L[5]; g.lineWidth = Math.max(0.8, C * 0.04); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - C * 0.14); g.stroke(); }
      }
      g.restore();
    }
    function relandscape() { art.landKey = landKey(); art.land = sprite(W / 2 + 20, oy + 20, W / 2 + 20, Hh - oy + 60, drawLand); }
    function drawBelt(g, b) {
      const lo = Math.min(b.a, b.b), L = b.len, v = b.ax === 'y', w = 0.42;
      const X = v ? b.f - w : lo, Y = v ? lo : b.f - w, WW = v ? w * 2 : L, DD = v ? L : w * 2;
      castBox(g, X, Y, WW, DD, 0.3); slab(g, X, Y, 0, WW, DD, 0.26, 0.12, cur.pal.rail[0], cur.pal.rail[1]);
      const i = 0.12; poly(g, v ? rrPts(X + i, Y, WW - i * 2, DD, 0.05, onGround(0.265)) : rrPts(X, Y + i, WW, DD - i * 2, 0.05, onGround(0.265)), cur.pal.bed);
    }

    function buildStation(id) {
      const v = view[id], s = stageOf(engine.state.stations[id].level); if (art.meta[id] && art.meta[id].stage === s) { Object.assign(v, art.meta[id]); return; } v.stage = s;
      const make = on => { LIGHTS = on; const r = sprite(C * 4.8, C * 5.6, C * 5.6, C * 4.6, g => { BUILD[id](g, s); if (s >= 4) goldTrim(g, id, s); }); LIGHTS = true; return r; };
      art.b[id] = make(true); art.dim[id] = make(false);
      v.flag = TOPZ[id]; v.tops = Object.assign({}, TOPZ); art.meta[id] = { stage: s, flag: v.flag, tops: v.tops };
    }

    // ---------- particles ----------
    function emit(type, x, y, o) {
      if (parts.length >= MAXP) return null;
      const p = free.pop() || {}; p.type = type; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.g = 0; p.drag = 0; p.life = 1; p.age = 0; p.size = 4; p.rot = 0; p.vr = 0; p.col = '#fff'; p.text = ''; p.delay = 0; p.a = 1;
      Object.assign(p, o); parts.push(p); return p;
    }
    const at = (id, x, y, z) => { const o = origin(id); return [o[0] + PX(x, y), o[1] + PY(x, y, z || 0)]; };
    const U = () => clamp(C / 44, 0.55, 1.2);
    function burst(type, x, y, n, speed, o) { if (rm()) return; const u = U(); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(0.4, 1) * speed * u; emit(type, x, y, Object.assign({ vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - speed * 0.5 * u, g: 260 * u, life: rnd(0.5, 1), size: rnd(3, 6) * u, rot: rnd(0, TAU), vr: rnd(-7, 7) }, typeof o === 'function' ? o(i) : o)); } }
    const CONF = ['#EF7B6C', '#F2C14E', '#7CCBA2', '#6C8AE4', '#FFFFFF', '#F9B4A8'];
    function confetti(x, y, n, sp) { burst('confetti', x, y, n, sp, i => ({ col: CONF[i % CONF.length], life: rnd(1, 1.9), drag: 1.6, g: 170 * U(), size: rnd(4, 7) * U() })); }
    function dustRing(id, n) { if (rm()) return; for (let i = 0; i < n; i++) { const a = i / n * TAU, p = at(id, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.1); emit('puff', p[0], p[1], { vx: Math.cos(a + Math.PI / 4) * 60 * U(), vy: Math.sin(a + Math.PI / 4) * 26 * U(), life: rnd(0.45, 0.75), size: rnd(8, 15) * U(), drag: 2.5, a: 0.9 }); } }
    function say(id, text, col, big) {
      const p = at(id, -0.4, -0.4, 2.5), size = fs * (big ? 1.35 : 1.1), rise = rm() ? 10 : 34; ctx.font = `800 ${size}px ${FONT}`;
      const half = ctx.measureText(text).width / 2 + size * 0.3, x = clamp(p[0], half, Math.max(half, W - half)); let y = Math.max(p[1], 34);
      // start low enough that the message finishes its rise below any name label in its path
      for (const o of IDS.map(q => view[q].label).filter(Boolean).sort((m, n) => n[1] - m[1])) if (x + half > o[0] && x - half < o[0] + o[2] && y + size > o[1] && y - rise - size < o[1] + o[3]) { y = o[1] + o[3] + rise + size; break; }
      emit('text', x, y, { vy: rm() ? -8 : -34, drag: 1, life: big ? 1.9 : 1.1, text, col, size });
    }
    function kick(id, f) { if (!rm()) view[id].sqV += f; }

    function coinTarget() { // the coin counter, wherever the page shows it; otherwise just off the top right
      if (t - bankAt < 1 && bank) return bank; bankAt = t; const el = document.querySelector('.coin-big');
      if (el) { const a = el.getBoundingClientRect(), b = canvas.getBoundingClientRect(); if (a.width) return (bank = [a.left + a.width / 2 - b.left, a.top + a.height / 2 - b.top]); }
      return (bank = [W + 24, 44]);
    }
    function flyCoin(x, y, size, delay) { const q = coinTarget(), u = U(); emit('fly', x, y, { x0: x, y0: y, x1: q[0], y1: q[1], cx: x + (q[0] - x) * 0.12 + rnd(-40, 40) * u, cy: Math.min(y, q[1] + 120) - rnd(60, 130) * u, life: rnd(0.95, 1.15), size, rot: rnd(0, 3), vr: rnd(8, 13), delay }); }
    function onTap(e) {
      const T = engine.state.tap || {}, max = (TW.DATA.tap && TW.DATA.tap.streak.max) || 3, h = clamp(((e.streak || T.streak || 1) - 1) / (max - 1), 0, 1); heat = Math.max(heat, h);
      if (!shown(e.id)) return; const v = view[e.id]; v.heat = Math.min(1, v.heat + 0.22 + 0.25 * h); if (rm()) return;
      const u = U(), fresh = t - pressAt < 0.12, q = fresh ? press : at(e.id, 1.05, 1.0, 0.5), x = q[0], y = q[1], col = defs[e.id].color;
      v.sqV = Math.min(v.sqV, -(2.8 + 2.4 * h)); if (v.man > 0.9) v.manV = Math.max(v.manV, 1.6 + 1.6 * h);
      // a small budget keeps 15 taps a second lively without a pile-up
      const n = Math.min(Math.floor(tapTok), 2 + Math.round(4 * h)); tapTok -= n;
      for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0), s = rnd(70, 130 + 90 * h) * u, gold = Math.random() < h * 0.7; emit(gold ? 'spark' : 'chip', x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30 * u, g: 420 * u, life: rnd(0.35, 0.6), size: (gold ? rnd(4, 7) : rnd(4, 6.5)) * u, col: gold ? '#FFD15C' : i % 2 ? mix(col, '#FFFFFF', 0.45) : col, rot: rnd(0, 6), vr: rnd(-9, 9) }); }
      if (t - ringAt > 0.075) { ringAt = t; emit('ring', x, y, { life: 0.34, size: lerp(20, 36, h) * Math.max(0.8, u), col: h > 0.55 ? '#FFD876' : '#FFFFFF', a: 0.95 }); }
      if (h > 0.95 && ++hits % 10 === 0) burst('spark', x, y, 7, 210, { col: '#FFE08A', life: 0.7, size: 7 * u });
    }

    const offs = [
      engine.on('tap', onTap),
      engine.on('buy', e => { if (!shown(e.id)) return; kick(e.id, 3); const p = at(e.id, -0.4, -0.4, 1.4); burst('spark', p[0], p[1], 6, 130, { col: GOLD }); }),
      engine.on('gloves', () => { if (!ready || !isOpen(cur.id)) return; IDS.forEach(id => { if (!view[id].open) return; view[id].heat = 1; kick(id, 3); const p = at(id, 0, 0, 1.2); burst('spark', p[0], p[1], 6, 170, { col: GOLD }); }); }),
      engine.on('unlock', e => { if (shown(e.id)) openStation(view[e.id], true); }),
      engine.on('milestone', e => { if (!shown(e.id)) return; kick(e.id, 7); const p = at(e.id, -0.4, -0.4, 1.8); confetti(p[0], p[1], 34, 250); burst('spark', p[0], p[1], 10, 200, { col: GOLD, size: 7 * U(), life: 1 }); dustRing(e.id, 10); say(e.id, 'Level ' + e.level + '  x2', INK, true); }),
      engine.on('hire', e => { if (!shown(e.id)) return; const v = view[e.id]; v.man = rm() ? 1 : 0.01; v.manV = 0; const m = MAN[e.id], p = at(e.id, m[0], m[1], 0.8); burst('heart', p[0], p[1], 6, 100, { col: '#EF7B6C', g: -30, life: 1.1, vr: 0, rot: 0 }); say(e.id, defs[e.id].helper.name + ' joined', INK, true); }),
      engine.on('produce', e => { if (!shown(e.id)) return; const v = view[e.id]; if (t - v.hopAt < 0.12) return; v.hopAt = t; kick(e.id, 1.7); const m = PILE[e.id], a = at(e.id, 0.3, 0.1, 0.7), b = at(e.id, m[0], m[1], 0.4); if (!rm()) emit('hop', a[0], a[1], { x0: a[0], y0: a[1], x1: b[0], y1: b[1], id: e.id, life: 0.45 }); }),
      engine.on('consume', e => { if (!shown(e.id)) return; const b = belts.find(q => q.from === e.id); if (b) b.queue = Math.min(6, b.queue + Math.max(1, Math.min(4, Math.round(e.amount)))); }),
      engine.on('sell', e => {
        if (!shown(e.id) || !(e.coins > 0)) return; const m = PILE[e.id], p = at(e.id, m[0], m[1], 0.6), u = U(), v = view[e.id];
        if (!rm()) { const n = Math.min(Math.floor(coinTok), e.coins > 50 ? 2 : 1); coinTok -= n; for (let i = 0; i < n; i++) flyCoin(p[0] + rnd(-6, 6) * u, p[1], rnd(0.62, 0.78) * Math.max(0.72, u), i * 0.09); }
        v.saleSum += e.coins;
        if (!v.saleAt || t - v.saleAt > 0.95) { emit('text', p[0], p[1] - 16 * u, { vy: rm() ? -10 : -46, drag: 1.2, life: 1, text: '+' + fmt(v.saleSum), col: '#9A5F14', size: fs }); v.saleAt = t; v.saleSum = 0; }
      }),
      engine.on('boostStart', () => { if (!ready || rm() || !isOpen(cur.id)) return; IDS.forEach(id => { if (view[id].open) { kick(id, 4); const p = at(id, 0, 0, 1.2); burst('spark', p[0], p[1], 8, 220, { col: '#FFB84D', size: 6 * U() }); } }); }),
      engine.on('orderDone', () => { if (!ready || rm()) return; for (let i = 0; i < 12; i++) flyCoin(ox + rnd(-14, 14), oy, rnd(0.8, 1.05) * U(), i * 0.05); confetti(ox, oy, 16, 200); }),
      engine.on('district', e => { if (!ready || e.id !== cur.id) return; art.mist = null; resetViews(); flash = 0.75; celebrate = rm() ? 0 : 1.6; if (isOpen(cur.id)) openStation(view[IDS[0]], true); }),
      engine.on('star', e => { if (stars.length > 5) stars.shift(); stars.push({ id: e.id, life: e.life || 5, age: 0, dir: Math.random() < 0.5 ? 1 : -1, a: rnd(0, TAU), b: rnd(1.1, 1.6), x: -99, y: -99, hit: -9 }); }),
      engine.on('starCaught', e => {
        const i = stars.findIndex(q => q.id === e.id), q = stars[i]; if (i < 0) return; stars.splice(i, 1); if (!ready || !cur.flies || rm()) return; const u = Math.max(0.8, U());
        burst('spark', q.x, q.y, 16, 260, j => ({ col: ['#FFC531', '#FFE27A', '#FFFFFF'][j % 3], life: rnd(0.6, 1.1), size: rnd(5, 10) * u, g: 120 }));
        for (let j = 0; j < 2; j++) emit('ring', q.x, q.y, { life: 0.5 + j * 0.2, size: 40 + j * 26, col: j ? '#FFFFFF' : '#FFD34D', delay: j * 0.08 });
        for (let j = 0; j < 8; j++) { const a = ox + rnd(-3, 3) * C, b = oy + rnd(-1, 2) * C; emit('fly2', q.x, q.y, { x0: q.x, y0: q.y, x1: a, y1: b, cx: lerp(q.x, a, 0.4) + rnd(-80, 80), cy: Math.min(q.y, b) - 40, life: rnd(0.6, 1), size: rnd(2, 4) * u, col: '#FFD34D', delay: j * 0.03 }); }
      }),
      engine.on('franchise', e => { if (!ready) return; flash = 1; celebrate = rm() ? 0 : 2.6; heat = 0; stars.length = 0; starRise = { age: 0, text: '+' + fmt(e.stars) + (e.stars === 1 ? ' star' : ' stars') }; belts.forEach(b => { b.items.length = 0; b.queue = 0; }); })
    ];
    function openStation(v, show) {
      v.open = true; v.pop = rm() || !show ? 1 : 0.02; v.popV = 0; if (!ready) return;
      buildStation(v.id); relandscape();
      if (show) { dustRing(v.id, 16); const p = at(v.id, 0, 0, 1.4); confetti(p[0], p[1], 40, 270); say(v.id, defs[v.id].name + ' open', INK, true); }
    }

    // ---------- input ----------
    function pick(mx, my) {
      if (!ready || trans || !isOpen(cur.id)) return null;
      for (const id of IDS) { const l = view[id].label; if (l && mx >= l[0] - 4 && mx <= l[0] + l[2] + 4 && my >= l[1] - 6 && my <= l[1] + l[3] + 6) return id; }
      for (const id of [IDS[3], IDS[0], IDS[2], IDS[1]]) {
        const o = origin(id), a = (mx - o[0]) / C, b = (my - o[1]) / (C * K), x = (a + b) / 2, y = (b - a) / 2;
        if (Math.abs(x) < PLOT + 0.08 && Math.abs(y) < PLOT + 0.08) return id;
        if (view[id].open && Math.abs(a) < 2 && my < o[1] && my > o[1] - C * (K * 1.1 + H * 1.95)) return id;
      }
      return null;
    }
    const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const onMove = e => { if (e.pointerType === 'touch') return; ptr = local(e); const star = pickStar(ptr[0], ptr[1]); hover = star ? null : pick(ptr[0], ptr[1]); canvas.style.cursor = star || hover ? 'pointer' : 'default'; };
    const onLeave = () => { hover = null; ptr = null; canvas.style.cursor = 'default'; };
    const onDown = e => { if (e.button) return; const p = local(e), star = pickStar(p[0], p[1]); if (star) { star.hit = t; for (const f of starFns.slice()) f(star.id); return; } const id = pick(p[0], p[1]); if (!id) return; press = p; pressAt = t; if (!view[id].open) view[id].wig = 1; for (const f of tapFns.slice()) f(id); };
    canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerleave', onLeave); canvas.addEventListener('pointerdown', onDown);
    canvas.style.touchAction = 'manipulation'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Your toy factory: grove, sawmill, toy bench and gift shop');

    // ---------- live drawing ----------
    const spring = (o, k, v, target, stiff, damp, dt) => { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { o[v] += ((target - o[k]) * stiff - o[v] * damp) * h; o[k] += o[v] * h; } };
    function plane(a, b, o) { ctx.transform(a[0], a[1], b[0], b[1], o[0], o[1]); }

    function drawStationBack(v, dt) {
      const id = v.id, s = engine.state.stations[id], o = origin(id); ctx.save(); ctx.translate(o[0], o[1]);
      if (v.hov > 0.01) { trace(ctx, rrPts(-PLOT, -PLOT, PLOT * 2, PLOT * 2, 0.5, onGround(0.1))); ctx.fillStyle = `rgba(255,255,255,${0.3 * v.hov})`; ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${0.95 * v.hov})`; ctx.lineWidth = Math.max(1.5, C * 0.07); ctx.stroke(); }
      if (!v.open) { drawSign(v); ctx.restore(); return; }
      const pop = Math.max(0, v.pop), breathe = rm() ? 0 : Math.sin(v.phase * TAU * 2) * 0.012 * v.work, sy = pop * (1 + v.sq + breathe), sx = pop * (1 - v.sq * 0.55 - breathe * 0.6);
      if (v.heat > 0.02) { trace(ctx, rrPts(-PLOT + 0.06, -PLOT + 0.06, PLOT * 2 - 0.12, PLOT * 2 - 0.12, 0.46, onGround(0.1))); ctx.fillStyle = `rgba(255,214,120,${0.22 * v.heat * (0.4 + heat)})`; ctx.fill(); ctx.strokeStyle = `rgba(255,${Math.round(lerp(250, 196, heat))},${Math.round(lerp(235, 84, heat))},${v.heat})`; ctx.lineWidth = C * (0.05 + 0.07 * heat); ctx.stroke(); }
      drawTrees(v, s, true, pop);
      ctx.save(); ctx.translate(0, -C * 0.1 * H); ctx.scale(sx, sy); blit(ctx, v.work < 0.5 ? art.dim[id] : art.b[id], 0, 0); drawOrnaments(v); ctx.restore();
      drawTrees(v, s, false, pop);
      drawPile(id, s, pop); ctx.restore();
    }
    function drawTrees(v, s, back, pop) {
      const TREES = PLANTS[v.id]; if (!TREES) return;
      const n = 3 + v.stage, grow = 0.92 + v.stage * 0.045;
      for (let i = 0; i < Math.min(n, TREES.length); i++) {
        const T = TREES[i]; if ((T[0] + T[1] < -0.5) !== back) continue;
        const sway = rm() ? 0 : Math.sin(t * 1.1 + i * 1.9) * 0.018 + v.work * Math.sin(v.phase * TAU * 2 + i) * 0.016 + v.sq * 0.25 * (i % 2 ? 1 : -1), z = T[2] * grow * pop;
        ctx.fillStyle = rgba('#4A3263', 0.16); ctx.beginPath(); ctx.ellipse(PX(T[0], T[1]) + C * 0.32, PY(T[0], T[1], 0.1) + C * 0.04, C * 0.72 * z, C * 0.3 * z, 0.1, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(PX(T[0], T[1]), PY(T[0], T[1], 0.1)); ctx.transform(1, 0, sway, 1, 0, 0); ctx.scale(z * (1 - v.sq * 0.3), z * (1 + v.sq * 0.5)); blit(ctx, art.tree[T[3]], 0, 0); ctx.restore();
      }
    }
    function drawOrnaments(v) {
      const id = v.id, calm = rm();
      if (v.stage >= 3 && v.flag) { // waving pennant
        const q = P(v.flag[0] - 0.12, v.flag[1], v.flag[2]), h = C * 0.75, w = C * 0.62, f = calm ? 0 : Math.sin(t * 4) * C * 0.06; ctx.strokeStyle = '#B98A5E'; ctx.lineWidth = Math.max(1, C * 0.06); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0], q[1] - h); ctx.stroke();
        ctx.fillStyle = v.stage >= 4 ? GOLD : defs[id].color; ctx.beginPath(); ctx.moveTo(q[0], q[1] - h); ctx.quadraticCurveTo(q[0] + w * 0.5, q[1] - h + f, q[0] + w, q[1] - h * 0.76 - f); ctx.quadraticCurveTo(q[0] + w * 0.5, q[1] - h * 0.55 + f, q[0], q[1] - h * 0.5); ctx.fill();
      }
      if (LIVE[id] && LIVE[id].top) LIVE[id].top(env, v);
    }
    const STACK = [[0, 0.3, 0], [0, -0.3, 0], [0, 0, 1], [0, 0.3, 2], [0, -0.3, 2], [0, 0, 3]];
    function drawPile(id, s, pop) {
      const n = s.stock < 1 ? 0 : clamp(1 + Math.floor(Math.log2(s.stock) * 0.62), 1, 6), p = PILE[id], g = art.gs * 0.92; ctx.save(); ctx.translate(PX(p[0], p[1]), PY(p[0], p[1], 0.1)); ctx.scale(pop, pop);
      if (id !== 'wood') { trace(ctx, rrPts(-0.5, -0.5, 1, 1, 0.14, onGround(0))); ctx.fillStyle = rgba('#C79B74', 0.4); ctx.fill(); }
      const zs = STACKZ[id][0] * g, sp = STACKZ[id][1];
      const list = STACK.slice(0, n).sort((a, b) => a[2] - b[2] || a[1] - b[1]);
      for (const q of list) blit(ctx, art.good[id], PX(0, q[1] * sp * (small ? 1.2 : 1)), PY(0, q[1] * sp, q[2] * zs));
      ctx.restore();
    }
    function drawSign(v) {
      const p = P(0, 0, 0.07), can = v.can, w = C * (small ? 1.7 : 1.45), h = w * 0.66; v.wig = Math.max(0, (v.wig || 0) - 0.03);
      const sw = rm() ? 0 : Math.sin(t * 26) * 0.09 * v.wig + (can ? Math.sin(t * 3.2) * 0.035 : 0); ctx.save(); ctx.translate(p[0], p[1]);
      ctx.fillStyle = rgba('#4A3263', 0.18); ctx.beginPath(); ctx.ellipse(C * 0.3, C * 0.03, C * 0.7, C * 0.16, 0.12, 0, TAU); ctx.fill(); ctx.rotate(sw);
      ctx.fillStyle = '#A8735B'; rr(ctx, -C * 0.09, -h * 1.6, C * 0.18, h * 1.62, C * 0.06); ctx.fill();
      ctx.fillStyle = '#B98260'; rr(ctx, -w / 2, -h * 1.75 + C * 0.07, w, h, C * 0.16); ctx.fill(); ctx.fillStyle = '#FFF3DF'; rr(ctx, -w / 2, -h * 1.75, w, h, C * 0.16); ctx.fill();
      ctx.strokeStyle = can ? MINT : rgba(defs[v.id].color, 0.75); ctx.lineWidth = Math.max(1.4, C * 0.08); rr(ctx, -w / 2 + C * 0.08, -h * 1.75 + C * 0.08, w - C * 0.16, h - C * 0.16, C * 0.11); ctx.stroke();
      ctx.globalAlpha = can ? 1 : 0.85; blit(ctx, art.good[v.id], 0, -h * 1.75 + h * 0.66); ctx.restore();
    }

    function drawStationFront(v) {
      if (!v.open) return; const id = v.id, o = origin(id), calm = rm(), ph = v.phase, w = v.work, s = engine.state.stations[id]; ctx.save(); ctx.translate(o[0], o[1] - C * 0.1 * H); const pop = Math.max(0, v.pop); ctx.scale(pop, pop);
      blit(ctx, art.bench[id], 0, 0); if (LIVE[id] && LIVE[id].front) LIVE[id].front(env, v, w > 0.15 || s.running);
      if (v.man > 0.01) drawFolk(v);
      ctx.restore();
    }
    function drawFolk(v) {
      const id = v.id, f = art.folk[id], k = f.k, m = MAN[id], p = P(m[0], m[1], 0), calm = rm(), w = v.work, ph = v.phase, st = engine.state.stations[id];
      const fk = FOLK[id], beat = fk.beat, swing = calm ? 0 : Math.sin(ph * TAU * beat), bob = calm ? 0 : w * Math.abs(swing) * 0.05 * k + (1 - w) * Math.sin(t * 2 + v.i) * 0.012 * k, drop = calm ? 0 : Math.max(0, 1 - v.man) * C * 2.2 - Math.max(0, v.man - 1) * C * 1.1;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.fillStyle = rgba('#4A3263', 0.22); ctx.beginPath(); ctx.ellipse(k * 0.1, 0, k * 0.36, k * 0.12, 0, 0, TAU); ctx.fill(); ctx.translate(0, -bob - drop);
      const sq = 1 + clamp(v.manV * 0.02, -0.15, 0.15) + (calm ? 0 : w * swing * 0.025); ctx.scale(2 - sq, sq); if (st.starved && !calm) ctx.rotate(Math.sin(t * 1.2) * 0.04);
      blit(ctx, f, 0, 0);
      // eyes
      const bl = (t + v.i * 0.9) % 3.9 < 0.13; ctx.fillStyle = INK; for (const x of [0, 0.17]) { ctx.beginPath(); ctx.ellipse(x * k - 0.02 * k, -0.74 * k, 0.034 * k, (bl ? 0.008 : 0.046) * k, 0, 0, TAU); ctx.fill(); }
      if (fk.mouth !== false) { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.7, k * 0.025); ctx.lineCap = 'round'; ctx.beginPath(); if (st.starved) { ctx.moveTo(0.03 * k, -0.615 * k); ctx.lineTo(0.11 * k, -0.615 * k); } else ctx.arc(0.07 * k, -0.655 * k, 0.05 * k, 0.3, Math.PI - 0.3); ctx.stroke(); }
      // working arm and tool
      const ang = lerp(0.9, fk.arm[0] + swing * fk.arm[1], w), sx = 0.16 * k, sy = -0.4 * k, ex = sx + Math.cos(ang) * 0.27 * k, ey = sy + Math.sin(ang) * 0.27 * k;
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang); ctx.lineCap = 'round';
      if (fk.tool) fk.tool(ctx, k, env, v);
      ctx.restore(); ctx.strokeStyle = mix(FOLK[id].top, SHADE, 0.14); ctx.lineWidth = k * 0.13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.fillStyle = FOLK[id].skin; ctx.beginPath(); ctx.arc(ex, ey, k * 0.075, 0, TAU); ctx.fill(); ctx.restore();
    }

    function drawBeltLive(b, i, dt, speed) {
      const pop = b.pop; if (pop < 0.01) return; ctx.save(); ctx.translate(ox, oy);
      if (pop < 0.995) { const m = (b.a + b.b) / 2, c = b.ax === 'y' ? P(b.f, m, 0) : P(m, b.f, 0); ctx.globalAlpha = clamp(pop * 2, 0, 1); ctx.translate(c[0], c[1]); ctx.scale(pop, pop); ctx.translate(-c[0], -c[1]); }
      const w = 0.3, dir = Math.sign(b.b - b.a), pos = (s, o, z) => b.ax === 'y' ? P(b.f + o, b.a + dir * s, z) : P(b.a + dir * s, b.f + o, z);
      const sp = art.belt[i]; blit(ctx, sp, 0, 0);
      b.off = (b.off + dt * speed) % 0.42; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = Math.max(1, C * 0.05); ctx.lineCap = 'round'; ctx.beginPath(); for (let s = b.off; s < b.len - 0.05; s += 0.42) { const q = pos(s, -w * 0.8, 0.265), r = pos(Math.min(b.len, s + 0.12), 0, 0.265), u = pos(s, w * 0.8, 0.265); ctx.moveTo(q[0], q[1]); ctx.lineTo(r[0], r[1]); ctx.lineTo(u[0], u[1]); } ctx.stroke();
      b.gap -= dt * speed; if (b.queue > 0 && b.gap <= 0) { b.items.push(0); b.queue--; b.gap = small ? 1.25 : 1.0; }
      for (let j = b.items.length - 1; j >= 0; j--) if ((b.items[j] += dt * speed) > b.len) b.items.splice(j, 1);
      const order = dir > 0 ? -1 : 1; for (let n = 0; n < b.items.length; n++) { const s = b.items[order > 0 ? n : b.items.length - 1 - n], q = pos(s, 0, 0.27), z = clamp(Math.min(s / 0.3, (b.len - s) / 0.35), 0, 1); ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(z, z); ctx.fillStyle = 'rgba(50,35,70,.25)'; ctx.beginPath(); ctx.ellipse(C * 0.06, 0, C * 0.4, C * 0.2, 0, 0, TAU); ctx.fill(); blit(ctx, art.good[b.from], 0, 0); ctx.restore(); }
      ctx.restore();
    }

    function pill(x, y, w, h, r, fill) { rr(ctx, x, y + 2.5, w, h, r); ctx.fillStyle = rgba('#4A3263', 0.16); ctx.fill(); rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }
    function drawLabel(v) {
      const id = v.id, d = defs[id], s = engine.state.stations[id], o = origin(id), y0 = o[1] + PY(PLOT, PLOT, 0) - fs * (small ? 0.9 : 0.75) - v.hov * 2; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      const num = v.open ? String(s.level) : fmt(v.cost || 0), key = v.open + num; ctx.font = `700 ${fs}px ${FONT}`;
      if (v.lkey !== key || !v.lw) { v.lkey = key; v.lw = ctx.measureText(d.name).width; ctx.font = `800 ${fs * 0.86}px ${FONT}`; v.nw = ctx.measureText(num).width; ctx.font = `700 ${fs}px ${FONT}`; }
      const pad = fs * 0.6, chip = Math.max(fs * 1.5, v.nw + fs * 0.75) + (v.open ? 0 : fs * 0.85), tiny = C < 14, w = tiny ? chip + fs * 0.56 : v.lw + chip + pad * 2.1, h = fs * 1.95 + (v.open && !tiny ? fs * 0.55 : 0), x = clamp(o[0] - w / 2, 3, W - w - 3), y = Math.min(y0, Hh - h - 4); v.label = [x, y, w, h];
      pill(x, y, w, h, fs * 0.85, v.open ? 'rgba(255,255,255,.97)' : 'rgba(255,252,246,.94)'); const cy = y + fs * 0.98;
      rr(ctx, x + fs * 0.28, cy - fs * 0.7, chip, fs * 1.4, fs * 0.62); ctx.fillStyle = v.open ? mix(d.color, '#FFFFFF', cur.pal.chip || 0.25) : v.can ? mix(MINT, '#FFFFFF', 0.3) : '#EFE5DE'; ctx.fill();
      ctx.font = `800 ${fs * 0.86}px ${FONT}`; ctx.fillStyle = INK;
      if (v.open) { ctx.textAlign = 'center'; ctx.fillText(num, x + fs * 0.28 + chip / 2, cy + 0.5); } else { ctx.save(); ctx.translate(x + fs * 0.95, cy); ctx.scale(fs / 27, fs / 27); blit(ctx, art.coin, 0, 0); ctx.restore(); ctx.fillText(num, x + fs * 1.5, cy + 0.5); }
      ctx.textAlign = 'left'; ctx.font = `700 ${fs}px ${FONT}`; ctx.fillStyle = v.open || v.can ? INK : MUTED; if (!tiny) ctx.fillText(d.name, x + chip + pad * 1.15, cy + 0.5); // very short stages keep only the level chip
      if (v.open && !tiny) { const bx = x + fs * 0.6, bw = w - fs * 1.2, bh = Math.max(4, fs * 0.36), by = y + h - bh - fs * 0.42; rr(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = '#EDE4E6'; ctx.fill(); if (v.shownP > 0.01) { rr(ctx, bx, by, Math.max(bh, bw * v.shownP), bh, bh / 2); ctx.fillStyle = s.starved ? '#C9BFCB' : mix(d.color, SHADE, 0.06); ctx.fill(); } }
      // status bubble: what it is waiting for, or an invitation to tap
      if (!v.open || v.pop < 0.9) return; const i = v.i, need = s.starved && i > 0 ? IDS[i - 1] : null, idle = !s.running && !s.auto && !need; v.bub = lerp(v.bub || 0, need || idle ? 1 : 0, 0.15); if (v.bub < 0.05 || (!need && !idle)) return;
      const q = P(1.1, 1.0, small ? 1.75 : 1.7), bx = o[0] + q[0], by = o[1] + q[1] - (rm() ? 0 : Math.abs(Math.sin(t * (need ? 1.4 : 3))) * C * (need ? 0.05 : 0.14)), r = Math.max(13, C * 0.46) * v.bub; ctx.save(); ctx.translate(bx, by); ctx.fillStyle = rgba('#4A3263', 0.16); ctx.beginPath(); ctx.arc(0, 2.5, r, 0, TAU); ctx.fill(); ctx.fillStyle = need ? '#FFFFFF' : MINT; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-r * 0.32, r * 0.85); ctx.lineTo(0, r * 1.38); ctx.lineTo(r * 0.32, r * 0.85); ctx.fill();
      if (need) { const z = r / (C * art.gs * 0.92) * 1.15; ctx.save(); ctx.globalAlpha = 0.55; ctx.translate(0, r * 0.06); ctx.scale(z, z); blit(ctx, art.good[need], 0, 0); ctx.restore(); ctx.fillStyle = MUTED; for (let j = 0; j < 3; j++) { ctx.globalAlpha = rm() ? 0.8 : 0.35 + 0.65 * Math.max(0, Math.sin(t * 3 - j * 0.8)); ctx.beginPath(); ctx.arc((j - 1) * r * 0.36, r * 0.62, Math.max(1.3, r * 0.1), 0, TAU); ctx.fill(); } }
      else { ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#FFFFFF'; ctx.lineJoin = 'round'; ctx.lineWidth = r * 0.22; ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.32); ctx.lineTo(r * 0.36, 0); ctx.lineTo(-r * 0.2, r * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }

    function ambience(v, dt) { // machine exhaust while working
      if (rm() || v.work < 0.4 || v.pop < 0.9) return; v.emit -= dt * (1 + boostA); if (v.emit > 0) return; const u = U(), id = v.id; v.emit = 1; if (LIVE[id] && LIVE[id].fx) LIVE[id].fx(env, v, u);
    }
    function drawParts(dt, words) { // words are drawn in a second pass so coins never cover them
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; if ((p.type === 'text') !== words) continue; if (p.delay > 0) { p.delay -= dt; continue; } p.age += dt; const q = p.age / p.life;
        if (q >= 1) { parts[i] = parts[parts.length - 1]; parts.pop(); if (free.length < MAXP) { p.grow = p.wob = undefined; free.push(p); } continue; }
        p.vy += p.g * dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const fade = Math.min(1, (1 - q) * 3) * p.a; ctx.globalAlpha = fade; ctx.fillStyle = p.col;
        switch (p.type) {
          case 'puff': { const s = (p.size + (p.grow || 4) * p.age) / 18; ctx.globalAlpha = fade * (1 - q * 0.5); ctx.drawImage(art.puff.cv, p.x - 20 * s, p.y - 20 * s, 40 * s, 40 * s); break; }
          case 'coin': { const s = p.size, c = Math.abs(Math.cos(p.rot)) * 0.8 + 0.2; ctx.drawImage(art.coin.cv, p.x - 16 * s * c, p.y - 16 * s, 32 * s * c, 32 * s); break; }
          case 'fly': { // sale coins arc toward the coin total
            const k = q * q * (2.2 - 1.2 * q), m = 1 - k, x = m * m * p.x0 + 2 * m * k * p.cx + k * k * p.x1, y = m * m * p.y0 + 2 * m * k * p.cy + k * k * p.y1, s = p.size * (1 - k * 0.25), c = Math.abs(Math.cos(p.rot)) * 0.8 + 0.2; ctx.globalAlpha = Math.min(1, (1 - q) * 6); ctx.drawImage(art.coin.cv, x - 16 * s * c, y - 16 * s, 32 * s * c, 32 * s); break; }
          case 'fly2': { const k = q * q, m = 1 - k; ctx.beginPath(); ctx.arc(m * m * p.x0 + 2 * m * k * p.cx + k * k * p.x1, m * m * p.y0 + 2 * m * k * p.cy + k * k * p.y1, p.size, 0, TAU); ctx.fill(); break; }
          case 'ring': { const k = 1 - (1 - q) * (1 - q); ctx.globalAlpha = (1 - q) * p.a; ctx.strokeStyle = p.col; ctx.lineWidth = p.size * 0.16 * (1 - q) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * (0.35 + k), p.size * (0.35 + k) * 0.72, 0, 0, TAU); ctx.stroke(); break; }
          case 'bubble': { const s = p.size * Math.min(1, q * 5); ctx.strokeStyle = p.col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.globalAlpha = fade * 0.3; ctx.fill(); ctx.globalAlpha = fade; ctx.stroke(); break; }
          case 'hop': { const x = lerp(p.x0, p.x1, q), y = lerp(p.y0, p.y1, q) - Math.sin(q * Math.PI) * C * 0.9; ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); const z = 0.5 + q * 0.5; ctx.scale(z, z); blit(ctx, art.good[p.id], 0, 0); ctx.restore(); break; }
          case 'text': { ctx.font = `800 ${p.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = p.size * 0.34; ctx.strokeStyle = 'rgba(255,253,247,.95)'; ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y); break; }
          case 'spark': starPath(ctx, p.x, p.y, p.size, p.rot); ctx.fill(); break;
          case 'heart': { const s = p.size * 1.3; ctx.beginPath(); ctx.moveTo(p.x, p.y + s * 0.8); ctx.bezierCurveTo(p.x - s * 1.5, p.y - s * 0.3, p.x - s * 0.6, p.y - s * 1.2, p.x, p.y - s * 0.35); ctx.bezierCurveTo(p.x + s * 0.6, p.y - s * 1.2, p.x + s * 1.5, p.y - s * 0.3, p.x, p.y + s * 0.8); ctx.fill(); break; }
          case 'leaf': ctx.beginPath(); ctx.ellipse(p.x + Math.sin(p.age * 3) * 6, p.y, p.size, p.size * 0.5, p.rot, 0, TAU); ctx.fill(); break;
          case 'dust': ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); break;
          default: ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, p.type === 'confetti' ? Math.cos(p.rot * 1.7) : 0.55); ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7); ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    }
    function drawClouds(front) {
      const list = front ? [[0.1, 0.97, 0.9, 5, 0, 0.85], [0.75, 1.0, 1.0, 4, 1, 0.85]] : [[0.12, 0.3, 0.55, 5, 1, 0.8], [0.62, 0.09, 0.45, 3.5, 0, 0.75], [0.94, 0.36, 0.62, 6, 1, 0.8], [0.4, 0.72, 0.5, 3, 0, 0.5]], span = W + 320;
      for (const c of list) { const s = art.clouds[c[4]], x = ((c[0] * W + (rm() ? 0 : t * c[3]) + 160) % span) - 160 + parX * (front ? -10 : 4), y = c[1] * Hh * (cur.pal.sky || 1) + parY * (front ? -5 : 2); ctx.globalAlpha = c[5]; ctx.drawImage(s.cv, x - s.l * c[2], y - s.t * c[2], s.w * c[2], s.h * c[2]); }
      ctx.globalAlpha = 1;
    }
    function drawBirds() {
      if (rm()) return; const u = small ? 0.6 : 1; ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1.9 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = 0; i < 3; i++) { const x = ((t * 26 * u + i * 30 * u) % (W * 1.7 + 200)) - 60, y = Hh * 0.13 + Math.sin(t * 0.6 + i) * 7 + Math.abs(i - 1) * 13 * u, f = Math.sin(t * 7 + i * 1.3) * 4.5 * u; if (x > W + 30) continue; ctx.beginPath(); ctx.moveTo(x - 8 * u, y - f); ctx.quadraticCurveTo(x - 3 * u, y - 3 * u, x, y); ctx.quadraticCurveTo(x + 3 * u, y - 3 * u, x + 8 * u, y - f); ctx.stroke(); }
    }

    function sync(dt) {
      const st = engine.state; let redo = false;
      for (const id of IDS) {
        const v = view[id], s = st.stations[id]; if (s.level > 0 && !v.open) openStation(v, false); // covers loaded saves
        if (s.level <= 0 && v.open) { v.open = false; v.pop = 0; v.man = 0; v.stage = -1; redo = true; }
        if (v.open && v.stage !== stageOf(s.level)) buildStation(id);
        if (rm()) { v.pop = v.open ? 1 : 0; v.sq = v.sqV = 0; v.man = s.auto ? 1 : 0; } else { if (v.open) spring(v, 'pop', 'popV', 1, 190, 13, dt); v.sqV = clamp(v.sqV, -8, 8); spring(v, 'sq', 'sqV', 0, 320, 15, dt); v.sq = clamp(v.sq, -0.3, 0.3); if (s.auto) spring(v, 'man', 'manV', 1, 150, 14, dt); else v.man = 0; }
        v.heat = Math.max(0, v.heat - dt * 1.7);
        v.work += ((s.running && !s.starved ? 1 : 0) - v.work) * Math.min(1, dt * 7); v.phase += dt * v.work * (1 + boostA * 1.1); v.hov += ((hover === id ? 1 : 0) - v.hov) * Math.min(1, dt * 14); const pr = s.running ? clamp(s.progress, 0, 1) : 0; v.shownP = pr < v.shownP ? pr : lerp(v.shownP, pr, Math.min(1, dt * 22));
        if (!v.open) { v.cost = engine.buyCost(id, 1); v.can = st.coins >= v.cost; }
      }
      belts.forEach(b => { const on = view[b.from].open && view[b.to].open; if (!on) { b.pop = 0; b.popV = 0; b.items.length = 0; } else if (rm()) b.pop = 1; else spring(b, 'pop', 'popV', 1, 120, 14, dt); });
      if (redo) relandscape();
    }

    // ---------- golden butterflies (the engine calls them stars): above everything, clear of the tabs and of every name label ----------
    const starR = () => small ? 34 : 42; // hit radius, so the target is 68 to 84px across
    function pickStar(x, y) { if (!ready || trans || !cur.flies || !isOpen(cur.id)) return null; let best = null, bd = 1e9; for (const q of stars) { const d = Math.hypot(q.x - x, q.y - y); if (d < starR() && d < bd && t - q.hit > 0.3) { best = q; bd = d; } } return best; }
    function drawStars(dt) {
      for (let i = stars.length - 1; i >= 0; i--) { const q = stars[i]; q.age += dt; if (q.age >= q.life) stars.splice(i, 1); }
      if (!cur.flies || !isOpen(cur.id)) return; const calm = rm(), u = small ? 0.78 : 1, R = starR(), y0 = stacked || W < 560 ? 62 + R : 64 + R * 0.6, l = view[IDS[1]].label, y1 = Math.max(y0, (l ? l[1] : Hh * 0.4) - R - 4);
      for (const q of stars) {
        const k = q.age / q.life, e = 0.5 + (k - 0.5) * (0.55 + 1.8 * (k - 0.5) * (k - 0.5)), m = q.dir > 0 ? e : 1 - e, w = 0.5 + 0.5 * Math.sin(q.a + k * TAU * q.b), ox0 = q.x, oy0 = q.y; // quick at the edges, unhurried in the middle
        q.x = calm ? W * (q.dir > 0 ? 0.22 : 0.78) : lerp(W * 0.03, W * 0.97, m) + Math.sin(k * 26 + q.a) * 7 * u; q.y = calm ? lerp(y0, y1, 0.3) : clamp(lerp(y0, y1, w) + Math.sin(k * 34) * 6 * u, y0, y1);
        if (!calm && ox0 > 0 && Math.random() < dt * 16) emit('spark', q.x, q.y, { vx: rnd(-14, 14), vy: rnd(4, 26), g: 30, life: rnd(0.5, 0.9), size: rnd(2.5, 5) * u, col: Math.random() < 0.5 ? '#FFE27A' : '#FFFFFF', rot: rnd(0, 6), vr: 3 });
        const a = clamp(Math.min(q.age * 5, (q.life - q.age) * 2.5), 0, 1), tilt = calm || ox0 < 0 ? 0.25 * q.dir : clamp((q.y - oy0) * q.dir * 0.12, -0.4, 0.4) + q.dir * 0.45; ctx.save(); ctx.globalAlpha = a; ctx.translate(q.x, q.y);
        halo(ctx, 0, 0, 46 * u, '#FFF3B0', 0.95); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, (31 + (calm ? 0 : Math.sin(t * 5) * 2)) * u, 0, TAU); ctx.stroke();
        ctx.rotate(tilt); cur.butterfly(ctx, 20 * u, calm ? 1 : 0.3 + 0.7 * Math.abs(Math.sin(t * 10 + q.id))); ctx.restore();
      }
    }

    // ---------- districts ----------
    function switchTo(id, spread) { if (spread) trans.clouds = art.clouds; cur = DISTS[id]; IDS = cur.ids; belts = beltsFor(IDS); hover = null; canvas.style.cursor = 'default'; while (parts.length) { const p = parts.pop(); if (free.length < MAXP) { p.grow = p.wob = undefined; free.push(p); } } resetViews(); canvas.setAttribute('aria-label', 'Your factory: ' + IDS.map(q => defs[q].name).join(', ')); if (!ready) return; if (!spread) { build(); return; } trans.jobs = buildSteps().concat(isOpen(id) ? IDS.filter(q => view[q].open).map(q => () => buildStation(q)).concat(() => { if (!art.land || art.landKey !== landKey()) relandscape(); }) : [() => { if (!art.mist) buildMist(); }]); }
    function setDistrict(id) {
      if (!DISTS[id] || id === target) return false; const keys = Object.keys(DISTS), dir = keys.indexOf(id) > keys.indexOf(target) ? 1 : -1; target = id;
      if (!ready || !t) { switchTo(id); return true; }
      if (trans && trans.jobs) { trans.jobs.forEach(f => f()); trans.jobs = null; } // changed their mind mid-switch: finish this art first
      trans = { k: !trans ? 0 : trans.done ? clamp(0.38 * (1 - trans.k) / 0.42, 0, 0.45) : trans.k, c: trans && !trans.done ? trans.c : 0, clouds: trans && trans.clouds, dir, done: false, rest: rnd(0, 9) }; return true;
    }
    function drawVeil() {
      const k = trans.k, a = k < 0.5 ? clamp(k / 0.38, 0, 1) : clamp((1 - k) / 0.42, 0, 1), e = a * a * (3 - 2 * a); ctx.fillStyle = rgba(DISTS[target].pal.veil, e); ctx.fillRect(0, 0, W, Hh); if (rm()) return;
      ctx.globalAlpha = Math.min(1, e * 1.1) * 0.95; for (let i = 0; i < 7; i++) { const s = (trans.clouds || art.clouds)[i % 2], z = (2.1 + (i * 0.37 + trans.rest) % 1) * (W < Hh ? 1.5 : 1), x = W * (0.5 + trans.dir * (1.25 - trans.c * 2.5 + ((i * 0.31) % 1 - 0.5) * 0.9)), y = Hh * (i + 0.5) / 7; ctx.drawImage(s.cv, x - s.l * z, y - s.t * z, s.w * z, s.h * z); } ctx.globalAlpha = 1;
    }
    function buildMist() { // the whole island, finished but far away in haze: a promise, not a spoiler
      ghost = true; art.mist = sprite(W / 2 + 20, oy + 20, W / 2 + 20, Hh - oy + 60, g => {
        drawLand(g); const place = (id, f) => { const q = SPOT[id]; g.save(); g.translate(PX(q[0], q[1]), PY(q[0], q[1], 0.1)); f(); g.restore(); };
        const back = id => place(id, () => { BUILD[id](g, 1); if (LIVE[id] && LIVE[id].still) LIVE[id].still(g, art); }), front = id => place(id, () => blit(g, art.bench[id], 0, 0));
        back(IDS[1]); blit(g, art.belt[0], 0, 0); blit(g, art.belt[1], 0, 0); front(IDS[1]); back(IDS[0]); front(IDS[0]); back(IDS[2]); blit(g, art.belt[2], 0, 0); front(IDS[2]); back(IDS[3]); front(IDS[3]);
        g.globalCompositeOperation = 'source-atop'; const G = g.createLinearGradient(0, -oy, 0, Hh - oy); G.addColorStop(0, rgba(cur.pal.mist, 0.5)); G.addColorStop(1, rgba(cur.pal.mist, 0.86)); g.fillStyle = G; g.fillRect(-W, -oy - 20, W * 2, Hh + 80); g.globalCompositeOperation = 'source-over';
      }); ghost = false;
    }
    function drawLocked() {
      if (!art.mist) buildMist(); const calm = rm(); ctx.save(); if (!calm) ctx.translate(0, Math.sin(t * 0.7) * C * 0.06 * cur.pal.bob); blit(ctx, art.mist, ox, oy); ctx.restore();
      for (let i = 0; i < 6; i++) { const s = art.clouds[i % 2], z = (small ? 1.5 : 1.35) + (i % 3) * 0.35, span = W + 700, x = ((i * 0.37 * W + (calm ? 0 : t * (9 + i * 2)) * (i % 2 ? 1 : -1)) % span + span) % span - 350, y = Hh * (0.3 + i * 0.115); ctx.globalAlpha = 0.5; ctx.drawImage(s.cv, x - s.l * z, y - s.t * z, s.w * z, s.h * z); } ctx.globalAlpha = 1;
      const R = clamp(C * 0.95, 25, 46), y = oy - C * 0.2 + (calm ? 0 : Math.sin(t * 1.5) * 3), col = TW.DATA.districts.find(d => d.id === cur.id).color; halo(ctx, ox, y, R * 2.4, '#FFFFFF', 0.8); ctx.fillStyle = rgba('#4A3263', 0.18); ctx.beginPath(); ctx.arc(ox, y + 4, R, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFDF8'; ctx.beginPath(); ctx.arc(ox, y, R, 0, TAU); ctx.fill();
      ctx.strokeStyle = mix(col, SHADE, 0.2); ctx.lineWidth = R * 0.13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ox - R * 0.22, y + R * 0.05); ctx.lineTo(ox - R * 0.22, y - R * 0.14); ctx.arc(ox, y - R * 0.14, R * 0.22, Math.PI, 0); ctx.lineTo(ox + R * 0.22, y + R * 0.05); ctx.stroke(); ctx.fillStyle = col; rr(ctx, ox - R * 0.36, y - R * 0.08, R * 0.72, R * 0.54, R * 0.13); ctx.fill(); ctx.fillStyle = '#FFFDF8'; ctx.beginPath(); ctx.arc(ox, y + R * 0.17, R * 0.09, 0, TAU); ctx.fill();
    }

    function render(dt) {
      dt = clamp(dt || 0, 0, 0.1); const m = measure(), ratio = clamp(window.devicePixelRatio || 1, 1, m[0] * m[1] > 1.6e6 ? 1.5 : 2); if (m[0] !== W || m[1] !== Hh || (ready && ratio !== DPR)) { if (trans) { trans = null; if (cur.id !== target) switchTo(target); } layout(m[0], m[1]); } if (!ready) return;
      t += dt; env.dt = dt; const calm = rm(), st = engine.state, B = st.boost;
      if (trans) {
        const step = Math.min(dt, 0.034) / (calm ? 0.35 : 0.85); trans.c += step;
        if (trans.jobs) { // fully veiled: make one piece of art per frame, then lift the veil
          const f = trans.jobs.shift(); if (f) f(); if (!trans.jobs.length) trans.jobs = null; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1; drawVeil(); return;
        }
        trans.k += step; if (!trans.done && trans.k >= 0.46) { trans.done = true; trans.k = 0.46; if (cur.id !== target) { switchTo(target, true); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1; drawVeil(); return; } } if (trans.k >= 1) trans = null;
      }
      const open = isOpen(cur.id); boostA += ((B && B.active && open ? 1 : 0) - boostA) * Math.min(1, dt * 4); heat = Math.max(0, heat - dt * 0.9); tapTok = Math.min(12, tapTok + dt * 26); coinTok = Math.min(4, coinTok + dt * 5);
      const sf = st.starfall; glowA += ((sf ? clamp(sf.glow / ((TW.DATA.starfall && TW.DATA.starfall.glowMax) || 10), 0, 1) : 0) - glowA) * Math.min(1, dt * 3);
      const tx = ptr && !calm ? ptr[0] / W - 0.5 : 0, ty = ptr && !calm ? ptr[1] / Hh - 0.5 : 0; parX += (tx - parX) * Math.min(1, dt * 3); parY += (ty - parY) * Math.min(1, dt * 3);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(art.sky.cv, 0, 0, W, Hh);
      if (boostA > 0.01) { ctx.save(); ctx.globalAlpha = boostA * cur.pal.rays; ctx.translate(ox, oy - C); ctx.rotate(calm ? 0 : t * 0.12); const R = Math.max(W, Hh) * 0.72; ctx.drawImage(art.rays.cv, -R, -R, R * 2, R * 2); ctx.restore(); }
      if (cur.behind) cur.behind(env); if (!cur.noClouds) drawClouds(false); if (!cur.noBirds) drawBirds();
      ctx.save(); let lift = calm ? 0 : Math.sin(t * 0.7) * C * 0.05 * cur.pal.bob; if (trans && trans.done && !calm) { const q = 1 - clamp((trans.k - 0.46) / 0.54, 0, 1); lift += q * q * q * Hh * 0.16; } else if (trans && !calm) lift -= trans.k * trans.k * Hh * 0.12; ctx.translate(0, lift);
      if (!open) drawLocked();
      else {
        sync(dt); if (!art.land || art.landKey !== landKey()) relandscape(); const speed = (1.15 + boostA * 0.9), a = view[IDS[0]], b = view[IDS[1]], c = view[IDS[2]], d = view[IDS[3]];
        if (cur.under) cur.under(env); blit(ctx, art.land, ox, oy); if (cur.ground) cur.ground(env);
        drawStationBack(b, dt); drawBeltLive(belts[0], 0, dt, speed); drawBeltLive(belts[1], 1, dt, speed); drawStationFront(b);
        drawStationBack(a, dt); drawStationFront(a); drawStationBack(c, dt); drawBeltLive(belts[2], 2, dt, speed); drawStationFront(c); drawStationBack(d, dt); drawStationFront(d);
        if (cur.over) cur.over(env); for (const id of IDS) ambience(view[id], dt);
        if (boostA > 0.01) { ctx.save(); ctx.globalAlpha = boostA; ctx.globalCompositeOperation = 'soft-light'; ctx.drawImage(art.warm.cv, 0, -10, W, Hh + 20); ctx.restore(); if (!calm && B.active && Math.random() < dt * 14) emit('dust', rnd(0.1, 0.9) * W, rnd(0.35, 0.95) * Hh, { vx: rnd(-8, 8), vy: rnd(-60, -25), life: rnd(1, 2), size: rnd(1.5, 3.2) * U(), col: '#FFC864', a: 0.9 }); }
        drawParts(dt, false); drawParts(dt, true); for (const id of IDS) drawLabel(view[id]); // names stay readable above effects
      }
      ctx.restore(); drawStars(dt);
      if (!small && !cur.pal.sky) drawClouds(true);
      if (celebrate > 0) { celebrate -= dt; if (Math.random() < dt * 11) confetti(rnd(0.12, 0.88) * W, rnd(0.1, 0.45) * Hh, 12, 210); }
      if (starRise) { const a = starRise.age += dt, q = calm ? 1 : clamp(a / 0.6, 0, 1), e = 1 + 2.7 * Math.pow(q - 1, 3) + 1.7 * Math.pow(q - 1, 2), out = clamp((3 - a) * 2, 0, 1), R = clamp(Math.min(W, Hh) * 0.12, 34, 90) * e, y = oy - C * 1.5 - a * (calm ? 0 : 8); if (a > 3) starRise = null; else { ctx.globalAlpha = out; starPath(ctx, ox, y + R * 0.07, R, 0); ctx.lineJoin = 'round'; ctx.lineWidth = R * 0.3; ctx.strokeStyle = '#DE9C38'; ctx.stroke(); starPath(ctx, ox, y, R, 0); ctx.strokeStyle = GOLD; ctx.fillStyle = '#FFDB85'; ctx.stroke(); ctx.fill(); ctx.font = `800 ${fs * 1.9}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = fs * 0.6; ctx.strokeStyle = '#FFFDF7'; ctx.strokeText(starRise.text, ox, y + R * 1.5); ctx.fillStyle = INK; ctx.fillText(starRise.text, ox, y + R * 1.5); ctx.globalAlpha = 1; } }
      if (flash > 0) { ctx.fillStyle = `rgba(255,250,238,${(calm ? 0.35 : 0.9) * flash * flash})`; ctx.fillRect(0, 0, W, Hh); flash = Math.max(0, flash - dt * 1.3); }
      if (trans) drawVeil();
    }

    return {
      render,
      stationAnchor(id) { const r = canvas.getBoundingClientRect(); if (!ready || !SPOT[id] || view[id].did !== cur.id) return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; const p = at(id, 0, 0, 0.8); return { x: r.left + p[0], y: r.top + p[1] }; },
      onStationTap(fn) { tapFns.push(fn); return () => { const i = tapFns.indexOf(fn); if (i >= 0) tapFns.splice(i, 1); }; },
      onStarTap(fn) { starFns.push(fn); return () => { const i = starFns.indexOf(fn); if (i >= 0) starFns.splice(i, 1); }; },
      setDistrict, district: () => target,
      debug() { return { district: cur.id, stars: stars.map(q => [q.id, q.x, q.y]), W, H: Hh, C, K, DPR, parts: parts.length, labels: IDS.map(id => view[id].label) }; },
      destroy() { offs.forEach(f => typeof f === 'function' && f()); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerleave', onLeave); canvas.removeEventListener('pointerdown', onDown); }
    };
  };
})();
