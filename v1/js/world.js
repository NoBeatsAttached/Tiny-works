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

  // ---------- goods ----------
  const GOODS = {
    wood(g) {
      const r = 0.2, L = 0.42, end = (x, rr) => { const o = []; for (let i = 0; i < 24; i++) o.push(P(x, Math.cos(i / 24 * TAU) * rr, r + Math.sin(i / 24 * TAU) * rr)); return o; };
      const b = hull(end(-L, r).concat(end(L, r))), e = ext(b), G = g.createLinearGradient(0, e[2], 0, e[3]);
      G.addColorStop(0, '#D08E5C'); G.addColorStop(1, '#8F5A47'); trace(g, b); g.fillStyle = G; g.fill();
      poly(g, end(L, r), '#FBD9A6'); g.strokeStyle = '#D79A62'; g.lineWidth = Math.max(0.7, 0.04 * C); trace(g, end(L, r * 0.55)); g.stroke();
    },
    plank(g) { slab(g, -0.45, -0.2, 0, 0.9, 0.42, 0.12, 0.05, '#EDB84A'); slab(g, -0.42, -0.2, 0.13, 0.86, 0.38, 0.12, 0.05, '#F8D071'); },
    toy(g) {
      slab(g, -0.42, -0.2, 0.09, 0.84, 0.42, 0.19, 0.09, '#EF7B6C'); slab(g, -0.26, -0.16, 0.28, 0.44, 0.34, 0.19, 0.08, '#FFF3E0', '#EF7B6C');
      poly(g, rrPts(-0.18, 0.31, 0.28, 0.1, 0.03, onY(0.18)), '#8FC7DC');
      for (const x of [-0.23, 0.24]) { poly(g, rrPts(x - 0.12, -0.02, 0.24, 0.24, 0.12, onY(0.23)), INK); poly(g, rrPts(x - 0.05, 0.05, 0.1, 0.1, 0.05, onY(0.23)), GOLD); }
    },
    music(g) {
      slab(g, -0.3, -0.36, 0.3, 0.6, 0.09, 0.36, 0.04, '#8CA4EE'); slab(g, -0.3, -0.28, 0, 0.6, 0.58, 0.3, 0.08, '#6C8AE4', '#F7DFA6');
      poly(g, rrPts(-0.3, 0.12, 0.6, 0.06, 0.02, onY(0.305)), GOLD); ball(g, 0, 0, 0.44, 0.13, GOLD); ball(g, 0.36, 0.05, 0.2, 0.07, GOLD);
    }
  };

  function tree(g, s, hue) {
    cyl(g, 0, 0, 0, 0.11 * s, 0.5 * s, '#A8735B', 0.09 * s);
    const col = hue ? '#62B78E' : MINT;
    for (const [z, r, h] of [[0.34, 0.56, 0.85], [0.78, 0.44, 0.78], [1.2, 0.3, 0.66]]) dome(g, 0, 0, z * s, r * s, h * s, mix(col, '#E4F3B5', z * 0.18), 1.25);
  }

  // ---------- buildings (local to plot centre, stage 0..4) ----------
  const TOPZ = {}; // live ornament heights, filled while drawing
  const BUILD = {
    wood(g, s) {
      const h = 0.84 + s * 0.12, w = 1.25 + Math.min(s, 2) * 0.1, x = -0.85, y = -0.95;
      castBox(g, x, y, w, w, h + 0.5);
      slab(g, x, y, 0, w, w, h, 0.1, '#EBC49A');
      g.strokeStyle = rgba('#9A6350', 0.28); g.lineWidth = Math.max(0.6, C * 0.035);
      for (let z = 0.2; z < h - 0.05; z += 0.2) { let a = P(x + 0.06, y + w, z), b = P(x + w - 0.04, y + w, z), c = P(x + w, y + w - 0.04, z), d = P(x + w, y + 0.06, z); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.moveTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke(); }
      opening(g, onY(y + w), x + w * 0.36, 0.42, 0.52); windowAt(g, onX(x + w), -(y + w * 0.62), 0.3, 0.32, 0.28);
      gable(g, x, y, h, w, w, 0.66, 0.12, '#E39B5B', '#EBC49A');
      if (s >= 2) { slab(g, x + 0.38, y + 0.72, h + 0.1, 0.55, 0.45, 0.58, 0.05, WALL); windowAt(g, onY(y + 1.17), x + 0.52, h + 0.31, 0.27, 0.24, 0.06); gable(g, x + 0.36, y + 0.7, h + 0.68, 0.59, 0.48, 0.24, 0.05, '#E39B5B', WALL); }
      if (s >= 1) { cyl(g, 0.95, -0.45, 0, 0.09, 0.2, WALL); dome(g, 0.95, -0.45, 0.17, 0.2, 0.18, '#EF7B6C'); cyl(g, 1.2, -0.3, 0, 0.06, 0.12, WALL); dome(g, 1.2, -0.3, 0.1, 0.14, 0.12, '#EF7B6C'); }
      TOPZ.wood = [x + w + 0.1, y + w / 2, h + 0.66];
    },
    plank(g, s) {
      const x = -1.6, w = 2.15, h = 1.02 + Math.min(s, 3) * 0.13;
      castBox(g, x, x, w, w, h + 0.6);
      slab(g, x, x, 0, w, w, h, 0.14, WALL); slab(g, x - 0.04, x - 0.04, 0, w + 0.08, w + 0.08, 0.13, 0.16, TIMBER);
      slab(g, x + 0.02, x + 0.02, 0.1, w - 0.04, w - 0.04, h - 0.1, 0.14, WALL);
      const f = x + w; opening(g, onY(f), 0, 0.66, 0.6); opening(g, onX(f), 0, 0.66, 0.6);
      windowAt(g, onY(f), -1.28, 0.42, 0.5, 0.38); windowAt(g, onX(f), 0.78, 0.42, 0.5, 0.38);
      gable(g, x, x, h, w, w, 0.82, 0.16, '#F2C14E', WALL);
      poly(g, rrPts(0.36, h + 0.14, 0.36, 0.36, 0.18, onX(f)), '#FFFDF7'); poly(g, rrPts(0.42, h + 0.2, 0.24, 0.24, 0.12, onX(f)), '#F2C14E');
      cyl(g, -1.22, -0.2, h + 0.42, 0.19, 0.62 + s * 0.05, '#D9907C'); cyl(g, -1.22, -0.2, h + 1.04 + s * 0.05, 0.25, 0.12, WALL, 0.25, '#6B5670');
      if (s >= 2) { slab(g, -0.72, -0.9, h + 0.4, 0.95, 0.75, 0.68, 0.06, WALL); windowAt(g, onY(-0.15), -0.58, h + 0.64, 0.26, 0.24); windowAt(g, onY(-0.15), -0.16, h + 0.64, 0.26, 0.24); gable(g, -0.72, -0.9, h + 1.08, 0.95, 0.75, 0.34, 0.08, '#F2C14E', WALL); }
      if (s >= 1) { slab(g, -1.75, 0.62, 0, 0.9, 0.5, 0.1, 0.06, TIMBER); for (let i = 0; i < 3; i++) slab(g, -1.7, 0.64 + (i % 2) * 0.04, 0.1 + i * 0.13, 0.82, 0.42, 0.12, 0.04, i % 2 ? '#EDB84A' : '#F8D071'); }
      TOPZ.plank = s >= 2 ? [0.2, -0.52, h + 1.38] : [f + 0.1, -0.52, h + 0.82]; TOPZ.chimney = [-1.22, -0.2, h + 1.2 + s * 0.05];
    },
    toy(g, s) {
      const x = -1.6, w = 2.15, h = 0.9, f = x + w, R = '#EF7B6C';
      castBox(g, x, x, w, w, 1.2 + s * 0.2);
      slab(g, x - 0.04, x - 0.04, 0, w + 0.08, w + 0.08, 0.13, 0.22, TIMBER); slab(g, x, x, 0.1, w, w, h - 0.1, 0.2, WALL);
      opening(g, onY(f), 0, 0.66, 0.6); windowAt(g, onY(f), -1.26, 0.32, 0.52, 0.42, 0.2);
      windowAt(g, onX(f), -0.3, 0.26, 1.5, 0.4, 0.1);
      // striped awning over the display window
      for (let i = 0; i < 7; i++) { const a = 0.45 - i * 0.26; poly(g, [P(f, a, 0.86), P(f, a - 0.26, 0.86), P(f + 0.34, a - 0.26, 0.68), P(f + 0.34, a, 0.68)], i % 2 ? '#FFF8EE' : mix(R, SHADE, 0.08), 0.02); }
      slab(g, x - 0.12, x - 0.12, h, w + 0.24, w + 0.24, 0.24, 0.26, R);
      let z = h + 0.24;
      const stud = (a, b, c) => cyl(g, a, b, z, 0.17, 0.11, c);
      if (s >= 1) {
        stud(-1.3, 0.25, R); stud(0.25, -1.3, R); stud(0.25, 0.25, R);
        slab(g, -1.35, -1.35, z, 1.5, 1.5, 0.5, 0.18, '#8FD3B0'); windowAt(g, onY(0.15), -1.0, z + 0.12, 0.3, 0.26, 0.15); windowAt(g, onY(0.15), -0.5, z + 0.12, 0.3, 0.26, 0.15); windowAt(g, onX(0.15), 0.25, z + 0.12, 0.3, 0.26, 0.15); windowAt(g, onX(0.15), 0.75, z + 0.12, 0.3, 0.26, 0.15); z += 0.5;
      } else { stud(-1.2, -1.2, R); stud(0.1, -1.2, R); stud(-1.2, 0.1, R); stud(0.1, 0.1, R); }
      if (s >= 2) { const b = 1.16 - 0.06; slab(g, -1.15, -1.15, z, b, b, 0.42, 0.16, '#F7CF72'); windowAt(g, onY(-0.05), -0.75, z + 0.1, 0.28, 0.22, 0.1); windowAt(g, onX(-0.05), 0.45, z + 0.1, 0.28, 0.22, 0.1); z += 0.42; }
      TOPZ.key = [-0.6, -0.6, z]; TOPZ.toy = [0.5, -1.4, h + 0.24];
    },
    music(g, s) {
      const x = -0.5, r = 1.12, h = 0.98 + Math.min(s, 3) * 0.1, B = '#6C8AE4';
      castCyl(g, x, x, r, h + 0.8);
      if (s >= 1) { castCyl(g, 0.75, -1.3, 0.42, 1.2); cyl(g, 0.75, -1.3, 0, 0.42, 1.05, WALL); dome(g, 0.75, -1.3, 1.0, 0.52, 0.6, B); ball(g, 0.75, -1.3, 1.66, 0.09, GOLD); windowAt(g, onCyl(0.75, -1.3, 0.42), -0.1, 0.45, 0.24, 0.32, 0.12); }
      cyl(g, x, x, 0, r + 0.06, 0.13, TIMBER); cyl(g, x, x, 0.1, r, h - 0.1, WALL);
      const m = onCyl(x, x, r); poly(g, rrPts(-1.2, h - 0.22, 2.4, 0.09, 0.03, m), mix(B, '#FFFFFF', 0.25));
      opening(g, m, 0.05, 0.5, 0.56); windowAt(g, m, -0.95, 0.28, 0.32, 0.44, 0.16); windowAt(g, m, 0.68, 0.28, 0.32, 0.44, 0.16);
      dome(g, x, x, h - 0.04, r + 0.17, 0.74, B, 0.9);
      if (s >= 2) { castCyl(g, -1.35, 0.95, 0.36, 0.9); cyl(g, -1.35, 0.95, 0, 0.36, 0.78, WALL); dome(g, -1.35, 0.95, 0.74, 0.45, 0.5, B); ball(g, -1.35, 0.95, 1.3, 0.08, GOLD); windowAt(g, onCyl(-1.35, 0.95, 0.36), -0.1, 0.28, 0.22, 0.28, 0.11); }
      TOPZ.note = [x, x, h + 0.7]; TOPZ.music = [0.2, -1.1, h + 0.42];
    }
  };
  function goldTrim(g, id, s) { // stage 4: gilded ornament so the last tier reads instantly
    const t = id === 'plank' ? TOPZ.plank : id === 'wood' ? TOPZ.wood : null;
    if (t) { ball(g, t[0] - 0.05, t[1], t[2] + 0.12, 0.13, GOLD); }
    for (const [x, y] of [[1.95, 0.75], [0.75, 1.95]]) { cyl(g, x, y, 0, 0.05, 0.6, '#B98A5E'); ball(g, x, y, 0.7, 0.13, '#FFE09A'); }
  }

  const BENCH = {
    wood(g) { castCyl(g, 0.95, 0.95, 0.32, 0.35); cyl(g, 0.95, 0.95, 0, 0.34, 0.34, '#B97E5C', 0.3, '#FBD9A6'); trace(g, circ(0.95, 0.95, 0.17, 0.34)); g.strokeStyle = '#D79A62'; g.lineWidth = Math.max(0.6, 0.035 * C); g.stroke(); },
    plank(g) { castBox(g, 0.6, 0.62, 1.15, 0.72, 0.45); slab(g, 0.66, 0.68, 0, 1.03, 0.6, 0.36, 0.08, TIMBER); slab(g, 0.6, 0.62, 0.36, 1.15, 0.72, 0.1, 0.08, '#FFF3E0'); },
    toy(g) { castBox(g, 0.7, 0.62, 1.05, 0.8, 0.45); slab(g, 0.76, 0.68, 0, 0.93, 0.68, 0.36, 0.08, TIMBER); slab(g, 0.7, 0.62, 0.36, 1.05, 0.8, 0.1, 0.08, '#FFF3E0'); },
    music(g) { castBox(g, 0.66, 0.6, 1.1, 0.9, 0.4); slab(g, 0.66, 0.6, 0, 1.1, 0.9, 0.36, 0.14, '#5F79CC', '#F5D9AE'); }
  };

  // ---------- helpers ----------
  const FOLK = {
    wood: { skin: '#F2BE97', top: '#5FAE86', hair: '#C9773F', k: 1 }, plank: { skin: '#FFD7B0', top: '#F2C14E', hair: '#7A5548', k: 0.92 },
    toy: { skin: '#B97A5B', top: '#EF7B6C', hair: '#4A3548', k: 1.04 }, music: { skin: '#F5C6A5', top: '#6C8AE4', hair: '#F7F0EA', k: 1.06 }
  };
  function folkBody(g, id, k) {
    const f = FOLK[id], round = id === 'music' ? 0.04 : id === 'plank' ? -0.02 : 0;
    const E = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * k, y * k, rx * k, ry * k, 0, 0, TAU); g.fill(); };
    const grad = (x0, x1, c) => { const G = g.createLinearGradient(x0 * k, 0, x1 * k, 0); G.addColorStop(0, mix(c, '#FFFFFF', 0.14)); G.addColorStop(0.5, c); G.addColorStop(1, dark(c)); return G; };
    E(-0.11, -0.05, 0.1, 0.07, INK); E(0.11, -0.05, 0.1, 0.07, INK);
    g.fillStyle = grad(-0.28, 0.28, f.top); rr(g, (-0.25 - round) * k, -0.52 * k, (0.5 + round * 2) * k, 0.48 * k, 0.2 * k); g.fill();
    if (id === 'plank' || id === 'toy') { g.fillStyle = id === 'toy' ? '#FFF3E0' : '#8A6A9A'; rr(g, -0.15 * k, -0.36 * k, 0.32 * k, 0.28 * k, 0.07 * k); g.fill(); }
    if (id === 'music') { for (const y of [-0.34, -0.2]) E(0.05, y, 0.03, 0.03, GOLD); }
    if (id === 'toy') { E(0, -1.12, 0.15, 0.14, f.hair); E(0, -0.8, 0.33, 0.33, f.hair); }
    if (id === 'music') { E(-0.02, -0.82, 0.32, 0.28, f.hair); }
    g.fillStyle = grad(-0.3, 0.32, f.skin); g.beginPath(); g.arc(0, -0.74 * k, 0.29 * k, 0, TAU); g.fill();
    E(-0.1, -0.66, 0.05, 0.032, 'rgba(239,110,100,.45)'); E(0.22, -0.66, 0.045, 0.032, 'rgba(239,110,100,.45)');
    if (id === 'wood') { // hooded Moss: leaf-tipped hood and a little beard
      g.fillStyle = grad(-0.34, 0.34, '#5FAE86'); g.beginPath(); g.moveTo(-0.31 * k, -0.66 * k); g.quadraticCurveTo(-0.36 * k, -1.06 * k, 0.02 * k, -1.24 * k); g.quadraticCurveTo(0.34 * k, -1.04 * k, 0.31 * k, -0.72 * k); g.quadraticCurveTo(0.05 * k, -0.98 * k, -0.31 * k, -0.66 * k); g.fill();
      g.fillStyle = '#A9DDB0'; g.beginPath(); g.ellipse(0.1 * k, -1.27 * k, 0.13 * k, 0.06 * k, -0.6, 0, TAU); g.fill();
      g.fillStyle = f.hair; g.beginPath(); g.arc(0.05 * k, -0.6 * k, 0.19 * k, 0.05, Math.PI - 0.05); g.fill();
    } else if (id === 'plank') { // Pip: hard cap and freckles
      g.fillStyle = grad(-0.32, 0.32, '#F7C948'); g.beginPath(); g.arc(0, -0.82 * k, 0.31 * k, Math.PI, 0); g.fill(); rr(g, -0.33 * k, -0.86 * k, 0.76 * k, 0.085 * k, 0.04 * k); g.fill();
      g.fillStyle = '#FFE9A9'; rr(g, -0.05 * k, -1.14 * k, 0.1 * k, 0.28 * k, 0.05 * k); g.fill();
    } else if (id === 'toy') { // Juno: big bun, goggles pushed up
      g.fillStyle = f.hair; g.beginPath(); g.arc(0, -0.78 * k, 0.315 * k, Math.PI * 1.02, -0.1); g.quadraticCurveTo(0.1 * k, -0.94 * k, -0.31 * k, -0.78 * k); g.fill();
      g.fillStyle = GOLD; rr(g, -0.24 * k, -1.02 * k, 0.5 * k, 0.07 * k, 0.03 * k); g.fill(); E(-0.06, -0.985, 0.095, 0.085, GOLD); E(0.16, -0.985, 0.095, 0.085, GOLD); E(-0.06, -0.985, 0.06, 0.052, '#A6DCEB'); E(0.16, -0.985, 0.06, 0.052, '#A6DCEB');
    } else { // Otto: beret, white moustache
      g.fillStyle = grad(-0.36, 0.36, '#4F69BD'); g.beginPath(); g.ellipse(-0.03 * k, -0.99 * k, 0.36 * k, 0.13 * k, -0.14, 0, TAU); g.fill(); E(0, -1.13, 0.035, 0.05, '#4F69BD');
      E(-0.01, -0.625, 0.1, 0.045, '#FFFDF8'); E(0.14, -0.625, 0.1, 0.045, '#FFFDF8');
    }
  }
  function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function starPath(g, x, y, r, rot) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }

  // ---------- world ----------
  const D = 2.75, HALF = 5.25, PLOT = 2.12;
  const IDS = ['wood', 'plank', 'toy', 'music'];
  const SPOT = { wood: [-D, D], plank: [-D, -D], toy: [D, -D], music: [D, D] };
  const PILE = { wood: [1.5, -0.95], plank: [1.35, -1.38], toy: [1.45, -1.3], music: [1.5, -0.75] };
  const MAN = { wood: [0.72, 1.62], plank: [0.98, 1.78], toy: [1.0, 1.85], music: [0.95, 1.9] };
  const TREES = [[-1.55, -1.45, 1.15, 0], [1.45, -1.72, 1.0, 1], [-1.62, -0.2, 0.95, 1], [-1.5, 1.35, 0.9, 0], [-0.75, -1.72, 1.05, 1], [0.75, -1.75, 0.85, 0], [-0.75, 1.72, 0.7, 1]];
  // Belts: fixed axis value, start, end, and which axis they run on.
  const BELTS = [{ from: 'wood', to: 'plank', ax: 'y', f: -D, a: D - 0.95, b: -D + 0.5 }, { from: 'plank', to: 'toy', ax: 'x', f: -D, a: -D + 0.5, b: D - 1.5 }, { from: 'toy', to: 'music', ax: 'y', f: D, a: -D + 0.5, b: D - 1.4 }];
  const MAXP = 260;

  TW.createWorld = function (canvas, engine) {
    const ctx = canvas.getContext('2d');
    const defs = {}; TW.DATA.stations.forEach(s => { defs[s.id] = s; });
    let W = 0, Hh = 0, ox = 0, oy = 0, ready = false, t = 0, small = false, fs = 13;
    let art = {}, boostA = 0, flash = 0, starRise = null, hover = null, ptr = null, parX = 0, parY = 0, celebrate = 0;
    const tapFns = [], parts = [], free = [];
    const view = {}, belts = BELTS.map(b => Object.assign({ items: [], queue: 0, gap: 0, pop: 0, popV: 0, off: 0, len: Math.abs(b.b - b.a) }, b));
    IDS.forEach((id, i) => {
      const s = engine.state.stations[id];
      view[id] = { id, i, stage: -1, open: s.level > 0, pop: s.level > 0 ? 1 : 0, popV: 0, sq: 0, sqV: 0, work: 0, phase: i * 0.37, hov: 0, man: s.auto ? 1 : 0, manV: 0, emit: 0, press: 0, shownP: 0, lw: 0 };
    });
    belts.forEach(b => { b.pop = view[b.to].open ? 1 : 0; });
    const rm = () => !!(engine.state.settings && engine.state.settings.reducedMotion);
    const stageOf = lv => { let n = 0; for (const m of TW.DATA.milestones) if (lv >= m) n++; return Math.min(4, n); };
    const origin = id => { const s = SPOT[id]; return [ox + PX(s[0], s[1]), oy + PY(s[0], s[1], 0)]; };

    // ---------- layout ----------
    function measure() {
      const host = canvas.parentElement; if (!host) return [0, 0];
      return [host.clientWidth, host.clientHeight];
    }
    function layout(w, h) {
      W = w; Hh = h; ready = false; parts.length = 0;
      if (w < 40 || h < 40) return;
      DPR = clamp(window.devicePixelRatio || 1, 1, w * h > 1.6e6 ? 1.5 : 2);
      canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; canvas.style.display = 'block';
      small = Math.min(w, h * 1.1) < 560;
      const mx = small ? 8 : w * 0.035, my = small ? 12 : h * 0.045;
      // Pick the camera tilt by aspect: tall stages look down more steeply so the island fills the frame.
      const up = k => 6 * k + 3.25 * Math.sqrt(2 * (1 - k * k)), dn = k => 9.9 * k + 0.75 * Math.sqrt(2 * (1 - k * k));
      let best = 0;
      for (let k = 0.48; k <= (small ? 0.74 : 0.64); k += 0.02) {
        const c = Math.min((w - mx * 2) / (19.2), (h - my * 2 - (small ? 12 : 16)) / (up(k) + dn(k)));
        if (c >= best * 0.995) { best = Math.max(best, c); C = c; K = k; }
      }
      H = Math.sqrt(2 * (1 - K * K));
      ox = w / 2; const used = (up(K) + dn(K)) * C; oy = (h - used) / 2 + up(K) * C - (small ? 2 : 0);
      fs = clamp(C * 0.29, 11, 15);
      build(); ready = true;
    }

    function build() {
      art = { b: {}, dim: {}, bench: {}, good: {}, folk: {}, tree: [], belt: [] };
      art.sky = sprite(0, 0, W, Hh, drawSky);
      art.land = sprite(W / 2 + 20, oy + 20, W / 2 + 20, Hh - oy + 60, drawLand);
      const gs = small ? 1.28 : 0.98;
      art.gs = gs;
      IDS.forEach(id => {
        view[id].stage = -1; view[id].lw = 0;
        art.bench[id] = sprite(2 * C, 2 * C, 4 * C, 4 * C, g => BENCH[id](g));
        art.good[id] = atScale(C * gs * 0.92, () => sprite(C * 0.95, C * 1.1, C * 0.95, C * 0.85, g => GOODS[id](g)));
        const k = C * FOLK[id].k * (small ? 1.22 : 1.05);
        art.folk[id] = sprite(k * 0.6, k * 1.5, k * 0.6, k * 0.2, g => folkBody(g, id, k)); art.folk[id].k = k;
      });
      for (const hue of [0, 1]) art.tree.push(sprite(C * 1.5, C * 2.6, C * 1.5, C, g => tree(g, 1, hue)));
      belts.forEach((b, i) => { art.belt[i] = sprite(W / 2, oy, W / 2, Hh - oy, g => drawBelt(g, b)); });
      art.coin = sprite(16, 16, 16, 16, g => { g.fillStyle = '#D9973A'; g.beginPath(); g.arc(0, 1, 11, 0, TAU); g.fill(); const G = g.createRadialGradient(-4, -5, 1, 0, 0, 12); G.addColorStop(0, '#FFF0B8'); G.addColorStop(0.6, GOLD); G.addColorStop(1, '#EBA93C'); g.fillStyle = G; g.beginPath(); g.arc(0, -0.5, 10.5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(190,120,40,.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, -0.5, 7, 0, TAU); g.stroke(); });
      art.puff = sprite(20, 20, 20, 20, g => { const G = g.createRadialGradient(-5, -6, 2, 0, 0, 18); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.65, 'rgba(255,250,244,.85)'); G.addColorStop(1, 'rgba(235,220,232,0)'); g.fillStyle = G; g.fillRect(-20, -20, 40, 40); });
      art.clouds = [0, 1].map(v => { const q = clamp(W / 1000, 0.5, 1.1); return sprite(150 * q, 70 * q, 150 * q, 50 * q, g => { g.scale(q, q); const G = g.createLinearGradient(0, -55, 0, 30); G.addColorStop(0, '#FFFFFF'); G.addColorStop(1, '#F3E3EA'); g.fillStyle = G; g.beginPath(); const c = v ? [[-70, 4, 24], [-32, -12, 34], [16, -20, 38], [62, 0, 28]] : [[-58, 4, 24], [-12, -14, 36], [38, -2, 28]]; for (const p of c) { g.moveTo(p[0] + p[2], p[1]); g.arc(p[0], p[1], p[2], 0, TAU); } g.fill(); rr(g, v ? -96 : -82, 2, v ? 188 : 150, 26, 13); g.fill(); }); });
      art.warm = sprite(0, 0, 128, 128, g => { const G = g.createRadialGradient(64, 52, 8, 64, 64, 92); G.addColorStop(0, 'rgba(255,214,130,.5)'); G.addColorStop(0.55, 'rgba(255,170,90,.32)'); G.addColorStop(1, 'rgba(240,110,90,.42)'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); });
      art.rays = sprite(256, 256, 256, 256, g => { const G = g.createRadialGradient(0, 0, 20, 0, 0, 250); G.addColorStop(0, 'rgba(255,205,110,.75)'); G.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = G; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 250, a, a + 0.26); g.closePath(); g.fill(); } });
    }

    function drawSky(g) {
      let G = g.createLinearGradient(0, 0, 0, Hh); G.addColorStop(0, '#CFE6EC'); G.addColorStop(0.42, '#F3EFE4'); G.addColorStop(0.72, '#FFEFDC'); G.addColorStop(1, '#FBD9C6'); g.fillStyle = G; g.fillRect(0, 0, W, Hh);
      const sx = W * 0.16, sy = Hh * 0.15, R = Math.max(W, Hh); G = g.createRadialGradient(sx, sy, 0, sx, sy, R * 0.6); G.addColorStop(0, 'rgba(255,247,218,.95)'); G.addColorStop(0.12, 'rgba(255,240,200,.6)'); G.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = G; g.fillRect(0, 0, W, Hh);
      // hazy ranges of rounded hills, each nearer layer a little warmer
      const hill = (y, amp, len, ph, c0, c1) => { g.beginPath(); g.moveTo(0, Hh); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, y - amp * (0.5 + 0.5 * Math.sin(x / len + ph)) - amp * 0.4 * Math.sin(x / len * 2.3 + ph * 2)); g.lineTo(W, Hh); g.closePath(); const q = g.createLinearGradient(0, y - amp * 1.4, 0, y + Hh * 0.2); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fill(); };
      const u = Math.min(W, Hh);
      hill(Hh * 0.58, u * 0.1, u * 0.17, 0.6, 'rgba(186,208,222,.55)', 'rgba(250,236,224,0)');
      hill(Hh * 0.74, u * 0.09, u * 0.21, 2.4, 'rgba(176,212,200,.55)', 'rgba(252,232,216,0)');
      hill(Hh * 0.92, u * 0.08, u * 0.26, 4.6, 'rgba(240,196,182,.5)', 'rgba(251,217,198,.2)');
    }

    function drawLand(g) {
      // soft shade under the island
      g.save(); const bot = PY(HALF, HALF, 0); g.translate(0, bot * 0.93 + C * 1.1); g.scale(1, 0.2); let G = g.createRadialGradient(0, 0, 0, 0, 0, C * 8.5); G.addColorStop(0, rgba('#8A5F86', 0.3)); G.addColorStop(1, rgba('#8A5F86', 0)); g.fillStyle = G; g.fillRect(-C * 9, -C * 9, C * 18, C * 18); g.restore();
      const ring = (ins, z) => rrPts(-HALF + ins, -HALF + ins, (HALF - ins) * 2, (HALF - ins) * 2, 1.7 - ins * 0.2, onGround(z));
      const band = (i0, z0, i1, z1, l, r) => { const b = hull(ring(i0, z0).concat(ring(i1, z1))), e = ext(b), q = g.createLinearGradient(e[0], 0, e[1], 0); q.addColorStop(0, mix(l, '#FFFFFF', 0.12)); q.addColorStop(0.42, l); q.addColorStop(0.58, r); q.addColorStop(1, mix(r, SHADE, 0.12)); trace(g, b); g.fillStyle = q; g.fill(); };
      band(0.9, -1.35, 0.25, -0.7, '#B7826F', '#93637A'); band(0.28, -0.95, 0.08, -0.35, '#D7A17C', '#AE7778'); band(0.08, -0.45, 0.05, -0.28, '#EBC69C', '#C6937F');
      band(0, -0.3, 0, 0, '#6FBF97', '#559A8B');
      const top = ring(0, 0), e = ext(top); G = g.createLinearGradient(e[0], e[2], e[1] * 0.6, e[3]); G.addColorStop(0, '#C4E9B8'); G.addColorStop(0.55, '#A3DBAF'); G.addColorStop(1, '#88CFA6'); trace(g, top); g.fillStyle = G; g.fill(); rim(g, top, 0.5);
      // plaza and stepping stones
      poly(g, circ(0, 0, 1.0, 0), '#8CCBA0'); poly(g, circ(-0.03, -0.03, 0.95, 0), '#F6E5CB'); poly(g, circ(0, 0, 0.66, 0), '#FFF4E2');
      const st = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? 0.2 : 0.42; st.push(P(Math.cos(a) * q, Math.sin(a) * q, 0)); } poly(g, st, '#F3CE86', 0.07);
      for (const [x, y] of [[0, 1.45], [0.05, 2.05], [-0.04, 2.7], [0.03, 3.4], [0.05, 4.1], [1.45, 0], [2.1, 0.05], [2.75, -0.04], [3.4, 0.04], [4.1, 0.02], [-1.45, 0.03], [0, -1.45]]) { poly(g, rrPts(x - 0.24, y - 0.18 + 0.04, 0.48, 0.36, 0.16, onGround(0)), '#83C59B'); poly(g, rrPts(x - 0.24, y - 0.18, 0.48, 0.36, 0.16, onGround(0)), '#F3E6CF'); }
      // tufts and flowers
      const tuft = (x, y) => { const p = P(x, y, 0); g.strokeStyle = '#6DBB93'; g.lineWidth = Math.max(0.8, C * 0.05); g.lineCap = 'round'; g.beginPath(); for (const a of [-0.1, 0, 0.1]) { g.moveTo(p[0] + a * C * 0.5, p[1]); g.lineTo(p[0] + a * C * 1.3, p[1] - C * (0.2 - Math.abs(a) * 0.6)); } g.stroke(); };
      const flower = (x, y, c) => { const p = P(x, y, 0.12), r = Math.max(0.9, C * 0.05); g.fillStyle = c; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(p[0] + Math.cos(i / 5 * TAU) * r, p[1] + Math.sin(i / 5 * TAU) * r * 0.8, r * 0.75, 0, TAU); g.fill(); } g.fillStyle = GOLD; g.beginPath(); g.arc(p[0], p[1], r * 0.6, 0, TAU); g.fill(); };
      [[-5, -0.3], [-0.5, -4.9], [0.55, -0.0 - 4.2], [4.95, 0.45], [0.5, 4.95], [-0.45, 4.3], [-4.2, 0.1], [4.5, -0.35], [1.1, 1.25], [-0.8, 1.1], [-4.98, 3.4], [3.6, 5.0]].forEach(q => tuft(q[0], q[1]));
      [[-0.45, 3.1, '#FFFFFF'], [-0.5, 3.35, '#F9B4A8'], [3.2, 0.42, '#FFFFFF'], [3.5, 0.5, '#F9B4A8'], [-5.0, 0.3, '#FFFFFF'], [0.3, -5.0, '#F9B4A8'], [5.02, -1.2, '#FFFFFF'], [-1.5, 5.0, '#C9D3FA'], [1.4, 5.02, '#F9B4A8'], [5.0, 1.5, '#C9D3FA']].forEach(q => flower(q[0], q[1], q[2]));
      for (const id of IDS) drawPlot(g, id);
    }
    function drawPlot(g, id) {
      const [cx, cy] = SPOT[id], open = view[id].open, o = P(cx, cy, 0), w = PLOT * 2; g.save(); g.translate(o[0], o[1]);
      shadow(g, rrPts(-PLOT + 0.06, -PLOT + 0.02, w + 0.06, w, 0.5, onGround(0)), 0.12, 0.2);
      if (open) {
        slab(g, -PLOT, -PLOT, 0, w, w, 0.1, 0.5, mix(defs[id].color, '#FFF0DC', 0.5), '#FCEBD3');
        trace(g, rrPts(-PLOT + 0.15, -PLOT + 0.15, w - 0.3, w - 0.3, 0.38, onGround(0.1))); g.strokeStyle = rgba(defs[id].color, 0.55); g.lineWidth = Math.max(1, C * 0.05); g.stroke();
      } else {
        slab(g, -PLOT, -PLOT, 0, w, w, 0.07, 0.5, '#A5D3A0', '#D6EEC2');
        poly(g, rrPts(-1.45, -1.45, 2.9, 2.9, 0.6, onGround(0.07)), '#CFA884'); poly(g, rrPts(-1.45, -1.39, 2.9, 2.84, 0.6, onGround(0.07)), '#E6C8A4');
        g.setLineDash([C * 0.3, C * 0.24]); g.lineCap = 'round'; trace(g, rrPts(-PLOT + 0.24, -PLOT + 0.24, w - 0.48, w - 0.48, 0.35, onGround(0.07))); g.strokeStyle = 'rgba(255,250,240,.95)'; g.lineWidth = Math.max(1.2, C * 0.07); g.stroke(); g.setLineDash([]);
        // raked soil, a few sprouts and stones
        g.strokeStyle = rgba('#B4835F', 0.24); g.lineWidth = Math.max(1, C * 0.09); for (let i = -2; i <= 2; i++) { const a = P(-1.05, i * 0.5, 0.07), b = P(1.05, i * 0.5, 0.07); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
        for (const [x, y, q] of [[-1.62, -0.9, 0.2], [1.6, -1.35, 0.15], [-1.45, 1.6, 0.17]]) dome(g, x, y, 0.06, q, q, '#D8CCD2');
        for (const [x, y] of [[-0.5, -1.3], [1.2, 0.4], [-1.4, 0.2], [0.2, 1.35]]) { const p = P(x, y, 0.07); g.fillStyle = '#67B78E'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(p[0] + d * C * 0.1, p[1] - C * 0.16, C * 0.12, C * 0.06, d * -0.6, 0, TAU); g.fill(); } g.strokeStyle = '#67B78E'; g.lineWidth = Math.max(0.8, C * 0.04); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - C * 0.14); g.stroke(); }
      }
      g.restore();
    }
    function relandscape() { art.land = sprite(W / 2 + 20, oy + 20, W / 2 + 20, Hh - oy + 60, drawLand); }
    function drawBelt(g, b) {
      const lo = Math.min(b.a, b.b), L = b.len, v = b.ax === 'y', w = 0.42;
      const X = v ? b.f - w : lo, Y = v ? lo : b.f - w, WW = v ? w * 2 : L, DD = v ? L : w * 2;
      castBox(g, X, Y, WW, DD, 0.3); slab(g, X, Y, 0, WW, DD, 0.26, 0.12, '#F1D9BC', '#FFF3E0');
      const i = 0.12; poly(g, v ? rrPts(X + i, Y, WW - i * 2, DD, 0.05, onGround(0.265)) : rrPts(X, Y + i, WW, DD - i * 2, 0.05, onGround(0.265)), '#8B7F9C');
    }

    function buildStation(id) {
      const v = view[id], s = stageOf(engine.state.stations[id].level); v.stage = s;
      const make = on => { LIGHTS = on; const r = sprite(C * 4.8, C * 5.6, C * 5.6, C * 4.6, g => { BUILD[id](g, s); if (s >= 4) goldTrim(g, id, s); }); LIGHTS = true; return r; };
      art.b[id] = make(true); art.dim[id] = make(false);
      if (id === 'plank') v.chim = TOPZ.chimney; if (id === 'toy') v.key = TOPZ.key; if (id === 'music') v.note = TOPZ.note; v.flag = TOPZ[id];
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

    const offs = [
      engine.on('tap', e => { const v = view[e.id]; if (!v) return; kick(e.id, -3.4); const p = at(e.id, 0.6, 0.6, 0.6); burst('puff', p[0], p[1], 4, 70, { size: rnd(5, 9) * U(), g: -20, a: 0.8 }); }),
      engine.on('buy', e => { if (!view[e.id]) return; kick(e.id, 3); const p = at(e.id, -0.4, -0.4, 1.4); burst('spark', p[0], p[1], 6, 130, { col: GOLD }); }),
      engine.on('unlock', e => { const v = view[e.id]; if (!v) return; openStation(v, true); }),
      engine.on('milestone', e => { if (!view[e.id] || !ready) return; kick(e.id, 7); const p = at(e.id, -0.4, -0.4, 1.8); confetti(p[0], p[1], 34, 250); burst('spark', p[0], p[1], 10, 200, { col: GOLD, size: 7 * U(), life: 1 }); dustRing(e.id, 10); say(e.id, 'Level ' + e.level + '  x2', INK, true); }),
      engine.on('hire', e => { const v = view[e.id]; if (!v || !ready) return; v.man = rm() ? 1 : 0.01; v.manV = 0; const m = MAN[e.id], p = at(e.id, m[0], m[1], 0.8); burst('heart', p[0], p[1], 6, 100, { col: '#EF7B6C', g: -30, life: 1.1, vr: 0, rot: 0 }); say(e.id, defs[e.id].helper.name + ' joined', INK, true); }),
      engine.on('produce', e => { const v = view[e.id]; if (!v || !ready) return; kick(e.id, 1.7); v.press = 1; const m = PILE[e.id], a = at(e.id, 0.3, 0.1, 0.7), b = at(e.id, m[0], m[1], 0.4); if (!rm()) emit('hop', a[0], a[1], { x0: a[0], y0: a[1], x1: b[0], y1: b[1], id: e.id, life: 0.45 }); }),
      engine.on('consume', e => { const b = belts.find(q => q.from === e.id); if (b) b.queue = Math.min(6, b.queue + Math.max(1, Math.min(4, Math.round(e.amount)))); }),
      engine.on('sell', e => {
        if (!view[e.id] || !ready || !(e.coins > 0)) return; const m = PILE[e.id], p = at(e.id, m[0], m[1], 0.6), u = U();
        if (!rm()) { const n = clamp(1 + Math.floor(Math.log10(e.coins + 1) * 1.2), 1, 5); for (let i = 0; i < n; i++) emit('coin', p[0] + rnd(-6, 6) * u, p[1], { vx: rnd(-34, 34) * u, vy: rnd(-230, -170) * u, g: 250 * u, life: rnd(0.8, 1.05), size: rnd(0.62, 0.8) * u, rot: rnd(0, 3), vr: rnd(8, 13), delay: i * 0.06 }); }
        const v = view[e.id]; v.saleSum = (v.saleSum || 0) + e.coins; v.saleN = (v.saleN || 0) + 1;
        if (!v.saleAt || t - v.saleAt > 0.95) { emit('text', p[0], p[1] - 16 * u, { vy: rm() ? -10 : -46, drag: 1.2, life: 1, text: '+' + fmt(v.saleSum), col: '#9A5F14', size: fs }); v.saleAt = t; v.saleSum = 0; }
      }),
      engine.on('boostStart', () => { if (!ready || rm()) return; IDS.forEach(id => { if (view[id].open) { kick(id, 4); const p = at(id, 0, 0, 1.2); burst('spark', p[0], p[1], 8, 220, { col: '#FFB84D', size: 6 * U() }); } }); }),
      engine.on('orderDone', e => { if (!ready || rm()) return; for (let i = 0; i < 12; i++) emit('coin', ox + rnd(-14, 14), oy, { vx: rnd(-110, 110) * U(), vy: rnd(-320, -200) * U(), g: 420 * U(), life: 1.2, size: rnd(0.8, 1.05) * U(), vr: rnd(7, 13), delay: i * 0.03 }); confetti(ox, oy, 16, 200); }),
      engine.on('franchise', e => { if (!ready) return; flash = 1; celebrate = rm() ? 0 : 2.6; starRise = { age: 0, text: '+' + fmt(e.stars) + (e.stars === 1 ? ' star' : ' stars') }; belts.forEach(b => { b.items.length = 0; b.queue = 0; }); })
    ];
    function openStation(v, show) {
      v.open = true; v.pop = rm() || !show ? 1 : 0.02; v.popV = 0; if (!ready) return;
      buildStation(v.id); relandscape();
      if (show) { dustRing(v.id, 16); const p = at(v.id, 0, 0, 1.4); confetti(p[0], p[1], 40, 270); say(v.id, defs[v.id].name + ' open', INK, true); }
    }

    // ---------- input ----------
    function pick(mx, my) {
      if (!ready) return null;
      for (const id of IDS) { const l = view[id].label; if (l && mx >= l[0] - 4 && mx <= l[0] + l[2] + 4 && my >= l[1] - 6 && my <= l[1] + l[3] + 6) return id; }
      for (const id of ['music', 'wood', 'toy', 'plank']) {
        const o = origin(id), a = (mx - o[0]) / C, b = (my - o[1]) / (C * K), x = (a + b) / 2, y = (b - a) / 2;
        if (Math.abs(x) < PLOT + 0.08 && Math.abs(y) < PLOT + 0.08) return id;
        if (view[id].open && Math.abs(a) < 2 && my < o[1] && my > o[1] - C * (K * 1.1 + H * 1.95)) return id;
      }
      return null;
    }
    const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const onMove = e => { if (e.pointerType === 'touch') return; ptr = local(e); hover = pick(ptr[0], ptr[1]); canvas.style.cursor = hover ? 'pointer' : 'default'; };
    const onLeave = () => { hover = null; ptr = null; canvas.style.cursor = 'default'; };
    const onDown = e => { if (e.button) return; const p = local(e), id = pick(p[0], p[1]); if (!id) return; if (!view[id].open) view[id].wig = 1; for (const f of tapFns.slice()) f(id); };
    canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerleave', onLeave); canvas.addEventListener('pointerdown', onDown);
    canvas.style.touchAction = 'manipulation'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Your toy factory: grove, sawmill, toy bench and music studio');

    // ---------- live drawing ----------
    const spring = (o, k, v, target, stiff, damp, dt) => { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { o[v] += ((target - o[k]) * stiff - o[v] * damp) * h; o[k] += o[v] * h; } };
    function plane(a, b, o) { ctx.transform(a[0], a[1], b[0], b[1], o[0], o[1]); }
    const blade = new Path2D(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, b = (i + 0.75) / 18 * TAU; blade.lineTo(Math.cos(a) * 1.0, Math.sin(a) * 1.0); blade.lineTo(Math.cos(b) * 0.84, Math.sin(b) * 0.84); } blade.closePath();

    function drawStationBack(v, dt) {
      const id = v.id, s = engine.state.stations[id], o = origin(id); ctx.save(); ctx.translate(o[0], o[1]);
      if (v.hov > 0.01) { trace(ctx, rrPts(-PLOT, -PLOT, PLOT * 2, PLOT * 2, 0.5, onGround(0.1))); ctx.fillStyle = `rgba(255,255,255,${0.3 * v.hov})`; ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${0.95 * v.hov})`; ctx.lineWidth = Math.max(1.5, C * 0.07); ctx.stroke(); }
      if (!v.open) { drawSign(v); ctx.restore(); return; }
      const pop = Math.max(0, v.pop), breathe = rm() ? 0 : Math.sin(v.phase * TAU * 2) * 0.012 * v.work, sy = pop * (1 + v.sq + breathe), sx = pop * (1 - v.sq * 0.55 - breathe * 0.6);
      if (id === 'wood') drawTrees(v, s, true, pop);
      ctx.save(); ctx.translate(0, -C * 0.1 * H); ctx.scale(sx, sy); blit(ctx, v.work < 0.5 ? art.dim[id] : art.b[id], 0, 0); drawOrnaments(v); ctx.restore();
      if (id === 'wood') drawTrees(v, s, false, pop);
      drawPile(id, s, pop); ctx.restore();
    }
    function drawTrees(v, s, back, pop) {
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
      if (id === 'toy' && v.key) { // the wind-up key
        const q = P(v.key[0], v.key[1], v.key[2]), a = Math.cos(v.phase * TAU * 0.5), w = C * 0.34, L = C * 0.3; ctx.lineCap = 'round';
        ctx.strokeStyle = '#D79A3C'; ctx.lineWidth = C * 0.15; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0], q[1] - L); ctx.stroke();
        for (const d of [-1, 1]) { ctx.strokeStyle = d * a > 0 ? GOLD : '#E0A743'; ctx.lineWidth = C * 0.13; ctx.beginPath(); ctx.ellipse(q[0] + d * a * w * 0.85, q[1] - L - C * 0.2, Math.max(C * 0.03, Math.abs(a) * w * 0.72), w * 0.72, 0, 0, TAU); ctx.stroke(); }
      }
      if (id === 'music' && v.note) { // golden note turning on the dome
        const q = P(v.note[0], v.note[1], v.note[2]), a = Math.cos(v.phase * TAU * 0.4), y = q[1] - C * 0.12 - (calm ? 0 : Math.abs(Math.sin(v.phase * TAU)) * C * 0.06 * v.work); ctx.save(); ctx.translate(q[0], y); ctx.scale(Math.abs(a) * 0.65 + 0.35, 1); drawNote(0, 0, C * 0.5, '#E9AE3D'); drawNote(-C * 0.03, -C * 0.03, C * 0.5, GOLD); ctx.restore();
      }
    }
    function drawNote(x, y, s, col) { ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = s * 0.12; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.ellipse(x - s * 0.22, y - s * 0.12, s * 0.17, s * 0.13, -0.35, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + s * 0.32, y - s * 0.22, s * 0.17, s * 0.13, -0.35, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - s * 0.08, y - s * 0.14); ctx.lineTo(x - s * 0.08, y - s * 0.8); ctx.lineTo(x + s * 0.46, y - s * 0.92); ctx.lineTo(x + s * 0.46, y - s * 0.24); ctx.stroke(); }
    const STACK = [[0, 0.3, 0], [0, -0.3, 0], [0, 0, 1], [0, 0.3, 2], [0, -0.3, 2], [0, 0, 3]];
    function drawPile(id, s, pop) {
      const n = s.stock < 1 ? 0 : clamp(1 + Math.floor(Math.log2(s.stock) * 0.62), 1, 6), p = PILE[id], g = art.gs * 0.92; ctx.save(); ctx.translate(PX(p[0], p[1]), PY(p[0], p[1], 0.1)); ctx.scale(pop, pop);
      if (id !== 'wood') { trace(ctx, rrPts(-0.5, -0.5, 1, 1, 0.14, onGround(0))); ctx.fillStyle = rgba('#C79B74', 0.4); ctx.fill(); }
      const zs = { wood: 0.34, plank: 0.26, toy: 0.46, music: 0.38 }[id] * g, sp = { wood: 1, plank: 1.0, toy: 1.05, music: 1.1 }[id];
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
      blit(ctx, art.bench[id], 0, 0);
      if (id === 'wood') { const p = P(0.95, 0.95, 0.34), split = calm ? 0 : Math.max(0, Math.sin(ph * TAU * 2)) * w; ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(0.8 + split * 0.1, 0.8 - split * 0.12); blit(ctx, art.good.wood, 0, 0); ctx.restore(); }
      if (id === 'plank') {
        ctx.save(); plane([C, C * K], [0, -C * H], P(1.17, 0.98, 0.46)); ctx.beginPath(); ctx.rect(-1, 0, 2, 1); ctx.clip(); ctx.scale(0.5, 0.5); ctx.rotate(-ph * TAU * 1.5); ctx.fillStyle = '#A9ADC4'; ctx.fill(blade); ctx.fillStyle = '#DDE0EC'; ctx.beginPath(); ctx.arc(0, 0, 0.78, 0, TAU); ctx.fill(); ctx.strokeStyle = '#B4B8CE'; ctx.lineWidth = 0.07; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.moveTo(Math.cos(a) * 0.36, Math.sin(a) * 0.36); ctx.lineTo(Math.cos(a) * 0.62, Math.sin(a) * 0.62); } ctx.stroke(); ctx.fillStyle = '#EF7B6C'; ctx.beginPath(); ctx.arc(0, 0, 0.26, 0, TAU); ctx.fill(); ctx.restore();
        if (w > 0.3 || s.running) { const u = calm ? 0.5 : (ph * 0.9) % 1, p = P(lerp(0.75, 1.5, u), 1.2, 0.47); ctx.globalAlpha = Math.min(1, Math.sin(u * Math.PI) * 2.4); ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(0.62, 0.62); blit(ctx, art.good.plank, 0, 0); ctx.restore(); ctx.globalAlpha = 1; }
      }
      if (id === 'toy') {
        const hit = calm ? 0 : Math.pow(Math.max(0, Math.sin(ph * TAU * 1.5)), 3) * w, b = P(1.2, 1.02, 0.46);
        if (w > 0.15 || s.running) { ctx.save(); ctx.translate(b[0], b[1]); ctx.scale(0.85 * (1 + hit * 0.12), 0.85 * (1 - hit * 0.2)); blit(ctx, art.good.toy, 0, 0); ctx.restore(); }
        // press arm
        const a = P(1.2, 0.66, 0.46), tz = C * H * 1.0; ctx.strokeStyle = '#8A7C9C'; ctx.lineWidth = C * 0.13; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0], a[1] - tz); ctx.lineTo(b[0], b[1] - tz); ctx.stroke(); const hd = lerp(0.74, 0.5, hit) * C * H; ctx.strokeStyle = STEEL; ctx.lineWidth = C * 0.09; ctx.beginPath(); ctx.moveTo(b[0], b[1] - tz); ctx.lineTo(b[0], b[1] - hd); ctx.stroke(); ctx.fillStyle = '#F2C14E'; rr(ctx, b[0] - C * 0.2, b[1] - hd - C * 0.08, C * 0.4, C * 0.17, C * 0.06); ctx.fill();
      }
      if (id === 'music') {
        ctx.save(); plane([C, C * K], [-C, C * K], P(1.12, 1.08, 0.4)); ctx.rotate(ph * TAU * 0.8); ctx.fillStyle = '#463A55'; ctx.beginPath(); ctx.arc(0, 0, 0.37, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 0.02; for (const r of [0.2, 0.27, 0.33]) { ctx.beginPath(); ctx.arc(0, 0, r, 0.2, 1.3); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r, 3.3, 4.4); ctx.stroke(); } ctx.fillStyle = '#EF7B6C'; ctx.beginPath(); ctx.arc(0, 0, 0.13, 0, TAU); ctx.fill(); ctx.restore();
        const a = P(1.5, 0.72, 0.36), q = 1 + (calm ? 0 : Math.sin(ph * TAU * 3) * 0.06 * w), hx = a[0] - C * 0.05, hy = a[1] - C * 0.72; ctx.strokeStyle = '#D79A3C'; ctx.lineWidth = C * 0.09; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(a[0] + C * 0.3, a[1] - C * 0.35, hx, hy); ctx.stroke(); ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.5); ctx.scale(q, q); ctx.fillStyle = '#E3A73C'; ctx.beginPath(); ctx.moveTo(C * 0.1, -C * 0.05); ctx.quadraticCurveTo(-C * 0.2, -C * 0.08, -C * 0.34, -C * 0.38); ctx.lineTo(-C * 0.34, C * 0.36); ctx.quadraticCurveTo(-C * 0.2, C * 0.08, C * 0.1, C * 0.05); ctx.fill(); ctx.fillStyle = '#FFDD8E'; ctx.beginPath(); ctx.ellipse(-C * 0.34, 0, C * 0.14, C * 0.38, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#C98A34'; ctx.beginPath(); ctx.ellipse(-C * 0.31, 0, C * 0.07, C * 0.2, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
      if (v.man > 0.01) drawFolk(v);
      ctx.restore();
    }
    function drawFolk(v) {
      const id = v.id, f = art.folk[id], k = f.k, m = MAN[id], p = P(m[0], m[1], 0), calm = rm(), w = v.work, ph = v.phase, st = engine.state.stations[id];
      const beat = { wood: 2, plank: 1, toy: 1.5, music: 1 }[id], swing = calm ? 0 : Math.sin(ph * TAU * beat), bob = calm ? 0 : w * Math.abs(swing) * 0.05 * k + (1 - w) * Math.sin(t * 2 + v.i) * 0.012 * k, drop = calm ? 0 : Math.max(0, 1 - v.man) * C * 2.2;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.fillStyle = rgba('#4A3263', 0.22); ctx.beginPath(); ctx.ellipse(k * 0.1, 0, k * 0.36, k * 0.12, 0, 0, TAU); ctx.fill(); ctx.translate(0, -bob - drop);
      const sq = 1 + clamp(v.manV * 0.02, -0.15, 0.15) + (calm ? 0 : w * swing * 0.025); ctx.scale(2 - sq, sq); if (st.starved && !calm) ctx.rotate(Math.sin(t * 1.2) * 0.04);
      blit(ctx, f, 0, 0);
      // eyes
      const bl = (t + v.i * 0.9) % 3.9 < 0.13; ctx.fillStyle = INK; for (const x of [0, 0.17]) { ctx.beginPath(); ctx.ellipse(x * k - 0.02 * k, -0.74 * k, 0.034 * k, (bl ? 0.008 : 0.046) * k, 0, 0, TAU); ctx.fill(); }
      if (id !== 'wood' && id !== 'music') { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.7, k * 0.025); ctx.lineCap = 'round'; ctx.beginPath(); if (st.starved) { ctx.moveTo(0.03 * k, -0.615 * k); ctx.lineTo(0.11 * k, -0.615 * k); } else ctx.arc(0.07 * k, -0.655 * k, 0.05 * k, 0.3, Math.PI - 0.3); ctx.stroke(); }
      // working arm and tool
      const ang = lerp(0.9, { wood: -0.9, plank: 0.1, toy: -0.6, music: -0.8 }[id] + swing * { wood: 1, plank: 0.28, toy: 0.75, music: 0.5 }[id], w), sx = 0.16 * k, sy = -0.4 * k, ex = sx + Math.cos(ang) * 0.27 * k, ey = sy + Math.sin(ang) * 0.27 * k;
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang); ctx.lineCap = 'round';
      if (id !== 'plank') { ctx.strokeStyle = id === 'music' ? '#FFFDF8' : '#B98260'; ctx.lineWidth = k * (id === 'music' ? 0.035 : 0.06); ctx.beginPath(); ctx.moveTo(0, k * 0.06); ctx.lineTo(0, -k * 0.42); ctx.stroke(); }
      if (id === 'wood') { ctx.fillStyle = '#D5D8E6'; ctx.beginPath(); ctx.moveTo(-k * 0.03, -k * 0.46); ctx.quadraticCurveTo(k * 0.14, -k * 0.5, k * 0.22, -k * 0.54); ctx.quadraticCurveTo(k * 0.27, -k * 0.38, k * 0.2, -k * 0.24); ctx.lineTo(-k * 0.03, -k * 0.3); ctx.fill(); }
      if (id === 'toy') { ctx.fillStyle = STEEL; rr(ctx, -k * 0.1, -k * 0.5, k * 0.27, k * 0.15, k * 0.04); ctx.fill(); }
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
      rr(ctx, x + fs * 0.28, cy - fs * 0.7, chip, fs * 1.4, fs * 0.62); ctx.fillStyle = v.open ? mix(d.color, '#FFFFFF', 0.25) : v.can ? mix(MINT, '#FFFFFF', 0.3) : '#EFE5DE'; ctx.fill();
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
      if (rm() || v.work < 0.4 || v.pop < 0.9) return; v.emit -= dt * (1 + boostA); if (v.emit > 0) return; const u = U(), id = v.id;
      if (id === 'wood') { v.emit = 0.42; const p = at(id, 0.95, 0.95, 0.6); emit('chip', p[0], p[1], { vx: rnd(-70, 70) * u, vy: rnd(-120, -70) * u, g: 320 * u, life: 0.6, size: rnd(3, 5) * u, col: '#FBD9A6', vr: 8 }); if (Math.random() < 0.4) { const T = TREES[Math.floor(rnd(0, 3))], q = at(id, T[0], T[1], 1.4); emit('leaf', q[0], q[1], { vx: rnd(6, 22) * u, vy: 16 * u, life: 2.2, size: 5 * u, col: '#7CCBA2', rot: rnd(0, 6), vr: 2 }); } }
      if (id === 'plank') { v.emit = 0.11; const p = at(id, 1.4, 1.0, 0.55); emit('dust', p[0], p[1], { vx: rnd(20, 85) * u, vy: rnd(-95, -30) * u, g: 240 * u, life: 0.55, size: rnd(1.4, 2.8) * u, col: '#FFE3A0' }); if (v.chim && Math.random() < 0.28) { const q = at(id, v.chim[0], v.chim[1], v.chim[2] + 0.1); emit('puff', q[0], q[1], { vx: rnd(5, 14) * u, vy: -30 * u, life: 1.9, size: rnd(7, 10) * u, a: 0.75, grow: 10 * u }); } }
      if (id === 'toy') { v.emit = 0.66; const p = at(id, 1.2, 1.02, 0.8); for (let i = 0; i < 2; i++) emit('spark', p[0], p[1], { vx: rnd(-60, 60) * u, vy: rnd(-80, -30) * u, g: 160 * u, life: 0.5, size: rnd(3, 5) * u, col: i ? '#F9B4A8' : GOLD, vr: 4 }); }
      if (id === 'music') { v.emit = 0.75; const p = at(id, 1.2, 1.0, 1.1); emit('note', p[0], p[1], { vx: rnd(-18, 10) * u, vy: rnd(-40, -28) * u, life: 1.8, size: rnd(11, 15) * u, col: Math.random() < 0.5 ? '#6C8AE4' : '#EF7B6C', wob: rnd(0, 6) }); }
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
          case 'hop': { const x = lerp(p.x0, p.x1, q), y = lerp(p.y0, p.y1, q) - Math.sin(q * Math.PI) * C * 0.9; ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); const z = 0.5 + q * 0.5; ctx.scale(z, z); blit(ctx, art.good[p.id], 0, 0); ctx.restore(); break; }
          case 'text': { ctx.font = `800 ${p.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = p.size * 0.34; ctx.strokeStyle = 'rgba(255,253,247,.95)'; ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y); break; }
          case 'spark': starPath(ctx, p.x, p.y, p.size, p.rot); ctx.fill(); break;
          case 'note': drawNote(p.x + Math.sin(p.age * 3 + p.wob) * 5, p.y, p.size, p.col); break;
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
      for (const c of list) { const s = art.clouds[c[4]], x = ((c[0] * W + (rm() ? 0 : t * c[3]) + 160) % span) - 160 + parX * (front ? -10 : 4), y = c[1] * Hh + parY * (front ? -5 : 2); ctx.globalAlpha = c[5]; ctx.drawImage(s.cv, x - s.l * c[2], y - s.t * c[2], s.w * c[2], s.h * c[2]); }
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
        v.work += ((s.running && !s.starved ? 1 : 0) - v.work) * Math.min(1, dt * 7); v.phase += dt * v.work * (1 + boostA * 1.1); v.hov += ((hover === id ? 1 : 0) - v.hov) * Math.min(1, dt * 14); const pr = s.running ? clamp(s.progress, 0, 1) : 0; v.shownP = pr < v.shownP ? pr : lerp(v.shownP, pr, Math.min(1, dt * 22));
        if (!v.open) { v.cost = engine.buyCost(id, 1); v.can = st.coins >= v.cost; }
      }
      belts.forEach(b => { const on = view[b.from].open && view[b.to].open; if (!on) { b.pop = 0; b.popV = 0; b.items.length = 0; } else if (rm()) b.pop = 1; else spring(b, 'pop', 'popV', 1, 120, 14, dt); });
      if (redo) relandscape();
    }

    function render(dt) {
      dt = clamp(dt || 0, 0, 0.1); const m = measure(), ratio = clamp(window.devicePixelRatio || 1, 1, m[0] * m[1] > 1.6e6 ? 1.5 : 2); if (m[0] !== W || m[1] !== Hh || (ready && ratio !== DPR)) layout(m[0], m[1]); if (!ready) return;
      t += dt; const calm = rm(), B = engine.state.boost; boostA += ((B && B.active ? 1 : 0) - boostA) * Math.min(1, dt * 4); sync(dt);
      const tx = ptr && !calm ? ptr[0] / W - 0.5 : 0, ty = ptr && !calm ? ptr[1] / Hh - 0.5 : 0; parX += (tx - parX) * Math.min(1, dt * 3); parY += (ty - parY) * Math.min(1, dt * 3);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(art.sky.cv, 0, 0, W, Hh);
      if (boostA > 0.01) { ctx.save(); ctx.globalAlpha = boostA * 0.75; ctx.translate(ox, oy - C); ctx.rotate(calm ? 0 : t * 0.12); const R = Math.max(W, Hh) * 0.72; ctx.drawImage(art.rays.cv, -R, -R, R * 2, R * 2); ctx.restore(); }
      drawClouds(false); drawBirds();
      ctx.save(); if (!calm) ctx.translate(0, Math.sin(t * 0.7) * C * 0.05);
      blit(ctx, art.land, ox, oy); const speed = (1.15 + boostA * 0.9);
      drawStationBack(view.plank, dt); drawBeltLive(belts[0], 0, dt, speed); drawBeltLive(belts[1], 1, dt, speed); drawStationFront(view.plank);
      drawStationBack(view.wood, dt); drawStationFront(view.wood); drawStationBack(view.toy, dt); drawBeltLive(belts[2], 2, dt, speed); drawStationFront(view.toy); drawStationBack(view.music, dt); drawStationFront(view.music);
      for (const id of IDS) ambience(view[id], dt);
      if (boostA > 0.01) { ctx.save(); ctx.globalAlpha = boostA; ctx.globalCompositeOperation = 'soft-light'; ctx.drawImage(art.warm.cv, 0, -10, W, Hh + 20); ctx.restore(); if (!calm && B.active && Math.random() < dt * 14) emit('dust', rnd(0.1, 0.9) * W, rnd(0.35, 0.95) * Hh, { vx: rnd(-8, 8), vy: rnd(-60, -25), life: rnd(1, 2), size: rnd(1.5, 3.2) * U(), col: '#FFC864', a: 0.9 }); }
      drawParts(dt, false); drawParts(dt, true); for (const id of IDS) drawLabel(view[id]); ctx.restore(); // names stay readable above effects
      if (!small) drawClouds(true);
      if (celebrate > 0) { celebrate -= dt; if (Math.random() < dt * 11) confetti(rnd(0.12, 0.88) * W, rnd(0.1, 0.45) * Hh, 12, 210); }
      if (starRise) { const a = starRise.age += dt, q = calm ? 1 : clamp(a / 0.6, 0, 1), e = 1 + 2.7 * Math.pow(q - 1, 3) + 1.7 * Math.pow(q - 1, 2), out = clamp((3 - a) * 2, 0, 1), R = clamp(Math.min(W, Hh) * 0.12, 34, 90) * e, y = oy - C * 1.5 - a * (calm ? 0 : 8); if (a > 3) starRise = null; else { ctx.globalAlpha = out; starPath(ctx, ox, y + R * 0.07, R, 0); ctx.lineJoin = 'round'; ctx.lineWidth = R * 0.3; ctx.strokeStyle = '#DE9C38'; ctx.stroke(); starPath(ctx, ox, y, R, 0); ctx.strokeStyle = GOLD; ctx.fillStyle = '#FFDB85'; ctx.stroke(); ctx.fill(); ctx.font = `800 ${fs * 1.9}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = fs * 0.6; ctx.strokeStyle = '#FFFDF7'; ctx.strokeText(starRise.text, ox, y + R * 1.5); ctx.fillStyle = INK; ctx.fillText(starRise.text, ox, y + R * 1.5); ctx.globalAlpha = 1; } }
      if (flash > 0) { ctx.fillStyle = `rgba(255,250,238,${(calm ? 0.35 : 0.9) * flash * flash})`; ctx.fillRect(0, 0, W, Hh); flash = Math.max(0, flash - dt * 1.3); }
    }

    return {
      render,
      stationAnchor(id) { const r = canvas.getBoundingClientRect(); if (!ready || !SPOT[id]) return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; const p = at(id, 0, 0, 0.8); return { x: r.left + p[0], y: r.top + p[1] }; },
      onStationTap(fn) { tapFns.push(fn); return () => { const i = tapFns.indexOf(fn); if (i >= 0) tapFns.splice(i, 1); }; },
      debug() { return { W, H: Hh, C, K, DPR, parts: parts.length, labels: IDS.map(id => view[id].label) }; },
      destroy() { offs.forEach(f => typeof f === 'function' && f()); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerleave', onLeave); canvas.removeEventListener('pointerdown', onDown); }
    };
  };
})();
