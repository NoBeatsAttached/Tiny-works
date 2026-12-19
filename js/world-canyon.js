// Robot Canyon: a red-rock mesa above a turquoise river, watched over by a giant friendly robot. Art only; world.js runs it. Owned by the World team.
(function () {
  window.TW = window.TW || {}; TW.WORLD_KITS = TW.WORLD_KITS || {};
  TW.WORLD_KITS.canyon = function (A) {
    const { TAU, clamp, lerp, rnd, mix, INK, PLOT, TOPZ, P, hull, trace, poly, rrPts, onGround, onY, onX, onCyl, circ, ext, rim, slab, cyl, ball, castBox, castCyl, opening, windowAt, sprite, blit, rr, lathe, halo } = A;
    const CREAM = '#FFF4E0', TURQ = '#23BFC6', STEEL = '#A6DDEB', NAVY = '#41507F', YEL = '#FFC638', INDIGO = '#6A7FE0', CORAL = '#FF7F5C', HOT = '#FFB02E', WOOD = '#C98850', GREEN = '#35AE83';
    const HB = 5.5, RB = 2.1, ZM = -0.6, TX = HB + 1.45, RY = [HB + 1.0, HB + 3.1]; // floor level, rail line, river banks
    const line = (g, a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
    const E = (g, x, y, rx, ry, c, a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, TAU); g.fill(); };
    const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

    // ---------- shared pieces ----------
    // Low-poly rock: rings of points, each facet shaded by the way it faces.
    const DOME = [[1, 0], [1.05, 0.34], [0.82, 0.78], [0.4, 1]];
    function rock(g, x, y, z, r, h, seed, col, prof, n) {
      prof = prof || DOME; n = n || 8; const V = [1, 1, 2 * A.K / A.H], rings = prof.map((q, j) => Array.from({ length: n }, (_, i) => { const a = (i + (j % 2) * 0.5) / n * TAU + seed, k = r * q[0] * (0.88 + 0.24 * hash(seed * 7 + i * 3.1 + j * 11.7)); return [x + Math.cos(a) * k, y + Math.sin(a) * k, z + h * q[1] * (j ? 0.95 + 0.1 * hash(seed + i + j * 5) : 1)]; })), F = [];
      for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = rings[j][i], b = rings[j][(i + 1) % n], c = rings[j + 1][i], d = rings[j + 1][(i + 1) % n]; if (j % 2) F.push([a, b, d], [a, d, c]); else F.push([a, b, c], [b, d, c]); }
      const top = rings[rings.length - 1]; for (let i = 1; i < n - 1; i++) F.push([top[0], top[i], top[i + 1]]); const L = [-0.5, 0.42, 0.76];
      for (const f of F) {
        const u = [0, 1, 2].map(k => f[1][k] - f[0][k]), v = [0, 1, 2].map(k => f[2][k] - f[0][k]); let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const m = Math.hypot(N[0], N[1], N[2]) || 1, o = [f[0][0] - x, f[0][1] - y, f[0][2] - z - h * 0.4]; if (N[0] * o[0] + N[1] * o[1] + N[2] * o[2] < 0) N = N.map(q => -q);
        if (N[0] * V[0] + N[1] * V[1] + N[2] * V[2] <= 0) continue; const s = (N[0] * L[0] + N[1] * L[1] + N[2] * L[2]) / m, c = s > 0.2 ? mix(col, '#FFF1D6', (s - 0.2) * 0.62) : mix(col, '#5A2A55', Math.min(0.5, (0.2 - s) * 0.5));
        poly(g, f.map(q => P(q[0], q[1], q[2])), c, 0.012);
      }
    }
    const nugget = (g, x, y, z, r, seed) => { rock(g, x, y, z, r, r * 1.5, seed, '#8FD9EC', [[0.8, 0], [1, 0.4], [0.55, 0.85], [0.2, 1]], 6); const p = P(x, y, z + r * 1.1); E(g, p[0] - r * A.C * 0.4, p[1] - r * A.C * 0.25, r * A.C * 0.22, r * A.C * 0.13, '#FFFFFF', -0.5); };
    function ingot(g, x, y, z, w, d, h) { // shiny bar, narrower on top; long side along x
      const i = h * 0.42, q = (a, b, c) => P(a, b, z + c), lo = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], hi = [[x + i, y + i], [x + w - i, y + i], [x + w - i, y + d - i], [x + i, y + d - i]], f = (a, b, c) => poly(g, [q(lo[a][0], lo[a][1], 0), q(lo[b][0], lo[b][1], 0), q(hi[b][0], hi[b][1], h), q(hi[a][0], hi[a][1], h)], c, 0.02); f(1, 2, '#5C93B8');
      const a = P(x, y + d, z), b = P(x + w, y + d, z), G = g.createLinearGradient(a[0], 0, b[0], 0); for (const [k, c] of [[0, '#9AD6E8'], [0.3, '#F4FDFF'], [0.42, '#A9DFEE'], [1, '#79B9D4']]) G.addColorStop(k, c); f(2, 3, G);
      const t = hi.map(p => q(p[0], p[1], h)), T = g.createLinearGradient(t[0][0], t[0][1], t[2][0], t[2][1]); T.addColorStop(0, '#E3F8FD'); T.addColorStop(0.45, '#FFFFFF'); T.addColorStop(0.55, '#BDE8F4'); T.addColorStop(1, '#D5F2FA'); poly(g, t, T, 0.02);
      const m = [0.28, 0.72].map(k => lerp(x + i, x + w - i, k)), n = [0.3, 0.7].map(k => lerp(y + i, y + d - i, k)); poly(g, [q(m[0], n[0], h), q(m[1], n[0], h), q(m[1], n[1], h), q(m[0], n[1], h)], 'rgba(70,140,175,.42)', 0.01);
    }
    const SIDES = {}, shade = c => SIDES[c] || (SIDES[c] = mix(c, '#2E3560', 0.45)), PATHS = {}; function gearPath(n) { if (PATHS[n]) return PATHS[n]; const p = new Path2D(), s = TAU / n; for (let i = 0; i < n; i++) { const a = i * s; for (const [k, r] of [[-0.29, 0.8], [-0.17, 1], [0.17, 1], [0.29, 0.8]]) { const b = a + k * s; p.lineTo(Math.cos(b) * r, Math.sin(b) * r); } } p.closePath(); return (PATHS[n] = p); }
    const FACES = {}; // a gear's face is painted once at each size, then only turned
    function face(g, R, n, ang, col, hub) { // gear face in the current plane
      hub = hub || YEL; const px = R * (R < 5 ? A.C : 1) * A.DPR, size = px < 30 ? 32 : px < 62 ? 64 : 136, key = [n, size, col, hub].join(); let f = FACES[key];
      if (!f) { f = FACES[key] = document.createElement('canvas'); f.width = f.height = size * 2; const q = f.getContext('2d'); q.translate(size, size); faceArt(q, size * 0.98, n, col, hub); }
      g.save(); g.rotate(ang); const k = R / 0.98; g.drawImage(f, -k, -k, k * 2, k * 2); g.restore();
    }
    function faceArt(g, R, n, col, hub) {
      const disc = (r, c, x, y) => { g.fillStyle = c; g.beginPath(); g.arc(x || 0, y || 0, r, 0, TAU); g.fill(); };
      g.save(); g.scale(R, R); g.fillStyle = col; g.fill(gearPath(n)); disc(0.68, mix(col, '#FFFFFF', 0.45)); disc(0.58, col); const h = n > 9 ? 6 : 5; for (let i = 0; i < h; i++) { const a = i / h * TAU; disc(0.115, mix(col, NAVY, 0.62), Math.cos(a) * 0.39, Math.sin(a) * 0.39); } disc(0.2, hub); disc(0.08, mix(hub, '#7A3A40', 0.45)); g.restore();
    }
    function gearIn(g, pl, o, R, n, ang, col, hub, t) { // pl: 'y' left wall, 'x' right wall, 's' facing the viewer
      const C = A.C, m = pl === 'y' ? [C, C * A.K, 0, -C * A.H] : pl === 'x' ? [C, -C * A.K, 0, -C * A.H] : [C, 0, 0, -C], d = (t || 0.1) * C, dx = pl === 'x' ? -d : d, dy = pl === 's' ? d * 0.25 : -d * A.K;
      const side = shade(col); for (let i = 2; i > 0; i--) { g.save(); g.transform(m[0], m[1], m[2], m[3], o[0] + dx * i / 2, o[1] + dy * i / 2); g.rotate(ang); g.scale(R, R); g.fillStyle = side; g.fill(gearPath(n)); g.restore(); } g.save(); g.transform(m[0], m[1], m[2], m[3], o[0], o[1]); face(g, R, n, ang, col, hub); g.restore();
    }
    function gearFlat(g, x, y, z, R, n, ang, t, col, hub) { const C = A.C; const side = shade(col), N = 4; for (let i = 0; i <= N; i++) { const p = P(x, y, z + t * i / N); g.save(); g.transform(C, C * A.K, -C, C * A.K, p[0], p[1]); if (i < N) { g.rotate(ang); g.scale(R, R); g.fillStyle = side; g.fill(gearPath(n)); } else face(g, R, n, ang, col, hub); g.restore(); } }
    const fr = (x, y) => (u, v) => P(x + u * 0.7, y - u * 0.7, v); // a plane facing the viewer
    function bolt(g, map, u, v, r) { const p = map(u, v), q = r * A.C; E(g, p[0], p[1], q, q, 'rgba(50,50,100,.35)'); E(g, p[0] - q * 0.15, p[1] - q * 0.2, q * 0.72, q * 0.72, '#F1FAFD'); }
    function bot(g, x, y, z, s, o) { // capsule robot with a gear on its chest; the good and the factory share this shape
      o = o || {}; const c = o.col || INDIGO, up = k => k.map(q => [q[0] * s, q[1] * s]);
      for (const k of [1, -1]) { const a = Math.PI / 4 + k * Math.PI / 2, u = x + Math.cos(a) * 0.98 * s, v = y + Math.sin(a) * 0.98 * s; cyl(g, u, v, z + 0.28 * s, 0.14 * s, 0.6 * s, '#8FB9D6'); ball(g, u, v, z + 0.26 * s, 0.22 * s, CORAL); ball(g, u, v, z + 0.95 * s, 0.22 * s, YEL); }
      lathe(g, x, y, z, up([[0.7, 0], [0.86, 0.1], [0.88, 0.8], [0.74, 1.06], [0.4, 1.16]]), c, 0.4); cyl(g, x, y, z + 1.12 * s, 0.34 * s, 0.14 * s, NAVY);
      lathe(g, x, y, z + 1.22 * s, up([[0.56, 0], [0.74, 0.08], [0.76, 0.56], [0.6, 0.78], [0.25, 0.88]]), '#DDF1F8', 0.5);
      poly(g, rrPts(-0.62 * s, z + 1.36 * s, 1.24 * s, 0.4 * s, 0.2 * s, onCyl(x, y, 0.765 * s)), NAVY); if (!o.noEyes) eyes(g, x, y, z, s, 1);
      const t = P(x, y, z + 2.1 * s), u = A.C * s; g.lineCap = 'round'; line(g, t, [t[0], t[1] - u * 0.26], '#7C8FB5', Math.max(1, u * 0.07)); E(g, t[0], t[1] - u * 0.33, u * 0.12, u * 0.12, CORAL);
    }
    function eyes(g, x, y, z, s, open) { const m = onCyl(x, y, 0.775 * s); for (const k of [-0.27, 0.27]) poly(g, rrPts((k - 0.1) * s, z + (1.56 - 0.12 * open) * s, 0.2 * s, Math.max(0.04, 0.24 * open) * s, Math.min(0.1, 0.12 * open) * s, m), '#7DF3FF'); }
    function cart(g, x, y, z, s, full) { // mine cart running along y
      for (const d of [-0.28, 0.28]) { const m = onX(x + 0.27 * s); poly(g, rrPts(-y + (d - 0.13) * s, z, 0.26 * s, 0.26 * s, 0.13 * s, m), '#35365C'); poly(g, rrPts(-y + (d - 0.05) * s, z + 0.08 * s, 0.1 * s, 0.1 * s, 0.05 * s, m), YEL); }
      slab(g, x - 0.36 * s, y - 0.52 * s, z + 0.18 * s, 0.72 * s, 1.04 * s, 0.4 * s, 0.1 * s, TURQ, '#167F92'); slab(g, x - 0.39 * s, y - 0.55 * s, z + 0.54 * s, 0.78 * s, 1.1 * s, 0.07 * s, 0.1 * s, '#DDF1F8', '#2A4A6A');
      if (full) for (const [a, b, q, k] of [[-0.12, -0.28, 0.24, 1], [0.08, 0.02, 0.27, 2], [-0.1, 0.3, 0.23, 3]]) { rock(g, x + a * s, y + b * s, z + 0.56 * s, q * s, q * 1.25 * s, k, '#B4513F'); nugget(g, x + (a + 0.11) * s, y + (b + 0.08) * s, z + (0.6 + q * 0.5) * s, 0.1 * s, k); }
    }
    const molten = (g, pts) => { const e = ext(pts), x = (e[0] + e[1]) / 2, y = (e[2] + e[3]) / 2, G = g.createRadialGradient(x, y, 0, x, y, (e[1] - e[0]) / 2); G.addColorStop(0, '#FFFBD0'); G.addColorStop(0.5, '#FFD54A'); G.addColorStop(1, '#FF8B2E'); poly(g, pts, G); };

    // ---------- buildings ----------
    const build = {
      ore(g, s) { // a giant lump of ore with a mine inside
        const x = -0.48, y = -0.48, q = 1 + s * 0.04, C = A.C; castCyl(g, x, y, 1.15 * q, 1.5);
        if (s >= 2) for (const [a, b, r, k] of [[1.2, -1.45, 0.42, 4], [0.75, -1.7, 0.3, 5]]) { castCyl(g, a, b, r, 0.4); rock(g, a, b, 0, r, r * 1.5, k, '#B04C3E'); nugget(g, a + 0.14, b + 0.16, r * 0.7, 0.17, k); }
        rock(g, x, y, 0, 1.2 * q, 1.95 * q, 2.1, '#BF5340', [[0.96, 0], [1.04, 0.22], [1.0, 0.5], [0.72, 0.82], [0.34, 1]], 9);
        for (const [a, h, r, k] of [[1.95, 0.95, 0.27, 1], [-0.3, 0.85, 0.3, 2], [1.2, 1.45, 0.24, 3], [0.3, 1.4, 0.3, 4], [2.3, 0.35, 0.2, 5], [-0.5, 0.3, 0.2, 7], [0.85, 1.75, 0.22, 6]]) { const R = (h < 1 ? 1.06 : h < 1.5 ? 0.84 : 0.5) * q; nugget(g, x + Math.cos(a) * R, y + Math.sin(a) * R, h * q, r * q, k); }
        // the glowing mouth, framed in timber
        const m = fr(x + 0.8 * q, y + 0.8 * q), o = m(0, 0.3), R = g.createRadialGradient(o[0], o[1] + C * 0.1, 0, o[0], o[1], C * 0.75), L = A.LIGHTS; R.addColorStop(0, L ? '#FFF0A0' : '#8C6F86'); R.addColorStop(0.4, L ? '#FFA63C' : '#6B4D72'); R.addColorStop(1, L ? '#A83A3E' : '#4A3557');
        poly(g, rrPts(-0.66, 0, 1.32, 1.08, 0.34, m), '#7A3A3C'); poly(g, rrPts(-0.5, 0.02, 1.0, 0.92, 0.4, m), R); g.lineCap = 'round'; for (const u of [-0.56, 0.56]) { line(g, m(u, 0.02), m(u, 0.95), '#8A5233', C * 0.2); line(g, m(u - 0.03, 0.04), m(u - 0.03, 0.93), '#E0A15F', C * 0.11); } line(g, m(-0.74, 0.98), m(0.74, 0.98), '#8A5233', C * 0.24); line(g, m(-0.74, 1.01), m(0.74, 1.01), '#E9AD6B', C * 0.14); for (const u of [-0.56, 0.56]) bolt(g, m, u, 0.99, 0.07);
        if (s >= 1) { const p = m(0, 1.02); g.fillStyle = YEL; rr(g, p[0] - C * 0.3, p[1] - C * 0.36, C * 0.6, C * 0.34, C * 0.1); g.fill(); g.lineCap = 'round'; for (const d of [-1, 1]) { line(g, [p[0] - d * C * 0.15, p[1] - C * 0.08], [p[0] + d * C * 0.12, p[1] - C * 0.28], '#8A5233', C * 0.05); g.strokeStyle = NAVY; g.lineWidth = C * 0.06; g.beginPath(); g.arc(p[0], p[1] - C * 0.08, C * 0.22, d < 0 ? Math.PI * 1.12 : Math.PI * 1.6, d < 0 ? Math.PI * 1.4 : Math.PI * 1.88); g.stroke(); } }
        if (s >= 3) { castCyl(g, -1.6, 1.15, 0.34, 0.5); cyl(g, -1.6, 1.15, 0, 0.34, 0.5, WOOD, 0.36, '#7A4A33'); for (const [a, b, k] of [[-1.7, 1.05, 1], [-1.45, 1.2, 2], [-1.65, 1.35, 3]]) nugget(g, a, b, 0.45, 0.17, k); }
        TOPZ.ore = [x + 0.1, y - 0.2, 1.9 * q]; TOPZ.glint = [[x + 0.95 * q, y - 0.2 * q, 1.2 * q], [x - 0.15 * q, y + 1.0 * q, 1.25 * q], [x + 0.7 * q, y + 0.3 * q, 1.75 * q]];
      },
      bar(g, s) { // a furnace carrying a great crucible; the pour is live
        const x = -0.5, h = 0.92 + Math.min(s, 3) * 0.03, C = A.C; castCyl(g, x, x, 1.18, h + 0.9);
        if (s >= 1) { const a = -1.35; cyl(g, a, a, 0, 0.27, 2.5, '#D9694A', 0.21); for (const k of [0.9, 1.6, 2.2]) cyl(g, a, a, k, 0.27, 0.1, CREAM, 0.26); cyl(g, a, a, 2.5, 0.29, 0.16, NAVY, 0.29, '#3A2C4C'); }
        cyl(g, x, x, 0, 1.22, 0.14, NAVY); cyl(g, x, x, 0.12, 1.12, h - 0.12, '#E8754F', 1.06); const m = onCyl(x, x, 1.13); for (let r = 0; r < 5; r++) for (let i = -4; i <= 4; i++) { const u = i * 0.38 + (r % 2) * 0.19, v = 0.2 + r * 0.15; if (Math.abs(u) < 1.65) poly(g, rrPts(u - 0.16, v, 0.32, 0.12, 0.03, m), (i + r) % 3 ? 'rgba(255,190,140,.22)' : 'rgba(150,50,60,.2)'); }
        opening(g, m, -0.02, 0.6, 0.62); const p = m(-0.02, 0.2); g.save(); trace(g, rrPts(-0.32, 0.06, 0.6, 0.62, 0.16, m)); g.clip(); halo(g, p[0], p[1], C * 0.6, A.LIGHTS ? '#FF9A35' : '#9A7A9C', 0.95); g.restore(); windowAt(g, m, 0.58, 0.36, 0.34, 0.32, 0.16); windowAt(g, m, -0.96, 0.36, 0.34, 0.32, 0.16);
        // the crucible
        lathe(g, x, x, h - 0.04, [[0.82, 0], [1.02, 0.18], [1.16, 0.6], [1.22, 0.86]], '#5874A8', 0.45); const z = h + 0.82, b = onCyl(x, x, 1.18); cyl(g, x, x, h + 0.36, 1.13, 0.13, STEEL, 1.17, STEEL); for (let i = -4; i <= 4; i++) bolt(g, b, i * 0.36, h + 0.43, 0.05); cyl(g, x, x, z - 0.1, 1.27, 0.17, STEEL, 1.27, '#D9F2F9'); molten(g, circ(x, x, 1.06, z + 0.05));
        slab(g, x + 1.1, x - 0.2, z - 0.16, 0.42, 0.4, 0.2, 0.05, STEEL); poly(g, [P(x + 0.95, x - 0.1, z + 0.06), P(x + 1.5, x - 0.1, z + 0.05), P(x + 1.5, x + 0.12, z + 0.05), P(x + 0.95, x + 0.12, z + 0.06)], '#FFD54A'); // spout
        slab(g, 0.72, -0.78, 0, 0.72, 0.62, 0.22, 0.08, NAVY, '#2F3A63'); molten(g, rrPts(0.8, -0.7, 0.56, 0.46, 0.08, onGround(0.225)));
        if (s >= 1) { castBox(g, -1.85, 0.72, 1.05, 0.9, 0.5); ingot(g, -1.86, 0.72, 0, 1.0, 0.44, 0.3); ingot(g, -1.86, 1.2, 0, 1.0, 0.44, 0.3); if (s >= 2) ingot(g, -1.86, 0.96, 0.3, 1.0, 0.44, 0.3); }
        TOPZ.bar = [x - 0.6, x - 0.9, z]; TOPZ.pour = [x + 1.48, x, z]; TOPZ.melt = [x, x, z + 0.06]; TOPZ.flue = s >= 1 ? [-1.35, -1.35, 2.75] : null;
      },
      gear(g, s) { // a works whose walls and roof are turning gears; the gears are live
        const x = -1.55, w = 2.0, h = 1.32 + Math.min(s, 3) * 0.03, f = x + w; castBox(g, x, x, w, w, h + 0.5);
        slab(g, x - 0.07, x - 0.07, 0, w + 0.14, w + 0.14, 0.16, 0.14, NAVY); slab(g, x, x, 0.12, w, w, h - 0.12, 0.14, '#2FA3BB'); for (const [a, b] of [[onY(f + 0.005), x], [onX(f + 0.005), -f]]) { poly(g, rrPts(b + 0.08, h - 0.15, w - 0.16, 0.1, 0.04, a), 'rgba(255,255,255,.28)'); for (let i = 0; i < 6; i++) bolt(g, a, b + 0.16 + i * (w - 0.32) / 5, h - 0.1, 0.045); }
        opening(g, onY(f), 0.08, 0.56, 0.62); windowAt(g, onX(f), -0.3, 0.3, 0.4, 0.44, 0.12);
        if (s >= 1) { castCyl(g, -1.5, 1.2, 0.5, 0.2); gearFlat(g, -1.45, 1.25, 0.02, 0.52, 9, 0.2, 0.18, '#FFB84A', CORAL); if (s >= 2) gearFlat(g, -1.45, 1.25, 0.2, 0.4, 8, 0.5, 0.17, STEEL); }
        cyl(g, x + w / 2, x + w / 2, h, 0.5, 0.12, NAVY);
        TOPZ.gear = [x + 0.5, x - 0.1, h + 0.3]; TOPZ.gw = { x, w, h, f, s };
      },
      robot(g, s) { // the factory is a robot with a door in its chest
        const x = -0.5, q = 1.16 + Math.min(s, 3) * 0.025; castCyl(g, x, x, 1.1, 2); cyl(g, x, x, 0, 1.24, 0.14, NAVY); cyl(g, x, x, 0.12, 1.14, 0.06, YEL);
        bot(g, x, x, 0.14, q, { noEyes: true }); const m = onCyl(x, x, 0.89 * q); poly(g, rrPts(-0.46, 0.2, 0.92, 0.66, 0.2, m), STEEL); opening(g, m, 0, 0.6, 0.66); for (const u of [-0.4, 0.4]) bolt(g, m, u, 0.76, 0.05); windowAt(g, m, 0.62, 0.42, 0.26, 0.3, 0.13); windowAt(g, m, -0.9, 0.42, 0.26, 0.3, 0.13);
        if (s >= 2) { castBox(g, -1.8, 0.9, 0.66, 0.66, 0.5); slab(g, -1.8, 0.9, 0, 0.66, 0.66, 0.42, 0.06, WOOD, '#E8B47C'); bot(g, -1.47, 1.23, 0.44, 0.3, { col: CORAL }); }
        if (s >= 3) { castBox(g, 1.0, -1.75, 0.66, 0.66, 0.5); slab(g, 1.0, -1.75, 0, 0.66, 0.66, 0.42, 0.06, WOOD, '#E8B47C'); bot(g, 1.33, -1.42, 0.44, 0.3, { col: GREEN }); }
        TOPZ.robot = [x - 0.45, x + 0.1, 2.1 * q]; TOPZ.face = [x, x, 0.14, q];
      }
    };

    // ---------- benches ----------
    const table = (g, c) => { castBox(g, 0.6, 0.6, 1.16, 0.84, 0.45); slab(g, 0.66, 0.66, 0, 1.04, 0.72, 0.36, 0.09, c); for (let i = 0; i < 4; i++) bolt(g, onY(1.385), 0.78 + i * 0.27, 0.18, 0.05); slab(g, 0.6, 0.6, 0.36, 1.16, 0.84, 0.1, 0.08, '#E4F2F7', '#F4FBFD'); };
    const bench = {
      ore(g) { for (let i = 0; i < 5; i++) poly(g, rrPts(0.72, 0.5 + i * 0.32, 0.78, 0.12, 0.03, onGround(0.01)), '#B9774A'); for (const d of [0.86, 1.36]) { line(g, P(d, 0.45, 0.02), P(d, 1.95, 0.02), '#6B7AA5', A.C * 0.08); line(g, P(d, 0.45, 0.06), P(d, 1.95, 0.06), '#C8DCEB', A.C * 0.05); } castBox(g, 0.75, 0.5, 0.72, 1.04, 0.5); cart(g, 1.11, 1.06, 0.06, 0.98, false); },
      bar(g) { castBox(g, 0.62, 0.62, 1.12, 0.8, 0.4); slab(g, 0.62, 0.62, 0, 1.12, 0.8, 0.36, 0.1, NAVY, '#56689C'); slab(g, 0.74, 0.74, 0.36, 0.88, 0.56, 0.07, 0.06, '#E8754F', '#8E3B40'); },
      gear(g) { table(g, '#2FA3BB'); },
      robot(g) { table(g, INDIGO); cyl(g, 1.15, 1.02, 0.46, 0.34, 0.06, YEL); }
    };

    // ---------- goods ----------
    const goods = {
      ore(g) { rock(g, 0, 0, 0, 0.36, 0.48, 1.2, '#B04C3E'); nugget(g, 0.2, 0.16, 0.13, 0.15, 2); nugget(g, -0.14, 0.24, 0.2, 0.13, 3); nugget(g, 0.14, -0.1, 0.34, 0.12, 5); },
      bar(g) { ingot(g, -0.45, -0.25, 0, 0.9, 0.5, 0.27); },
      gear(g) { gearIn(g, 's', P(0, 0, 0.36), 0.43, 8, 0.39, '#A6E3F2', YEL, 0.13); },
      robot(g) { const s = 0.36; bot(g, 0, 0, 0, s); gearIn(g, 's', onCyl(0, 0, 0.9 * s)(0, 0.5 * s), 0.19, 8, 0.39, '#B9ECF7', YEL, 0.03); }
    };

    // ---------- helpers: desert folk ----------
    const folk = {
      ore: { skin: '#F0BD94', top: '#D9663E', k: 1.02, beat: 2, arm: [-0.9, 1], mouth: false, // Dusty, an armadillo miner
        behind: h => { const { g, k } = h; h.E(-0.14, -0.36, 0.34, 0.36, '#9C6A72'); g.strokeStyle = '#D9A9A0'; g.lineWidth = k * 0.045; for (const r of [0.3, 0.23, 0.16]) { g.beginPath(); g.ellipse(-0.16 * k, -0.36 * k, r * k, 0.35 * k, 0, 2.2, 4.1); g.stroke(); } g.strokeStyle = '#9C6A72'; g.lineWidth = k * 0.09; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.36 * k, -0.12 * k); g.quadraticCurveTo(-0.52 * k, -0.06 * k, -0.56 * k, -0.2 * k); g.stroke(); for (const x of [-0.22, 0.2]) { h.E(x, -1.02, 0.09, 0.17, '#B98078'); h.E(x, -1.0, 0.045, 0.11, '#FFC9B0'); } },
        body: h => { h.E(0.05, -0.24, 0.16, 0.17, '#FFE3C4'); },
        hat: h => { const { g, k } = h; h.E(0.19, -0.62, 0.17, 0.09, '#F8D2AE'); h.E(0.33, -0.65, 0.05, 0.042, '#5A3040'); g.strokeStyle = '#7A4A50'; g.lineWidth = k * 0.025; g.beginPath(); g.arc(0.18 * k, -0.62 * k, 0.08 * k, 0.5, 2.2); g.stroke(); g.fillStyle = h.grad(-0.32, 0.32, '#FFC638'); g.beginPath(); g.arc(0, -0.87 * k, 0.29 * k, Math.PI, 0); g.fill(); rr(g, -0.34 * k, -0.91 * k, 0.74 * k, 0.085 * k, 0.04 * k); g.fill(); h.E(0.1, -1.03, 0.11, 0.11, NAVY); h.E(0.1, -1.03, 0.08, 0.08, '#FFF7B8'); },
        tool: (c, k) => { c.strokeStyle = WOOD; c.lineWidth = k * 0.07; c.beginPath(); c.moveTo(0, k * 0.08); c.lineTo(0, -k * 0.46); c.stroke(); c.strokeStyle = '#DCEFF7'; c.lineWidth = k * 0.09; c.beginPath(); c.arc(0, -k * 0.18, k * 0.32, Math.PI * 1.22, Math.PI * 1.78); c.stroke(); } },
      bar: { skin: '#FF8246', top: '#7A4A63', k: 1.02, beat: 1, arm: [-0.2, 0.35], // Ember, a fire lizard with a flame for hair
        behind: h => { const { g, k } = h; g.strokeStyle = '#FF8246'; g.lineWidth = k * 0.13; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.2 * k, -0.1 * k); g.quadraticCurveTo(-0.56 * k, 0, -0.5 * k, -0.34 * k); g.stroke(); h.E(-0.5, -0.45, 0.1, 0.15, '#FFD54A'); h.E(-0.5, -0.43, 0.05, 0.08, '#FFF7C4');
          for (const [c, q] of [['#FF6A3A', 1], ['#FFB02E', 0.72], ['#FFF0A0', 0.4]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-0.3 * q * k, -0.86 * k); g.quadraticCurveTo(-0.46 * q * k, (-0.9 - 0.32 * q) * k, -0.2 * q * k, (-0.95 - 0.42 * q) * k); g.quadraticCurveTo(-0.14 * q * k, (-0.95 - 0.22 * q) * k, 0.02 * k, (-0.95 - 0.66 * q) * k); g.quadraticCurveTo(0.12 * q * k, (-0.95 - 0.26 * q) * k, 0.24 * q * k, (-0.95 - 0.38 * q) * k); g.quadraticCurveTo(0.42 * q * k, (-0.95 - 0.14 * q) * k, 0.3 * q * k, -0.86 * k); g.fill(); } },
        body: h => { h.g.fillStyle = '#E9B27C'; rr(h.g, -0.17 * h.k, -0.44 * h.k, 0.38 * h.k, 0.38 * h.k, 0.08 * h.k); h.g.fill(); h.E(0.02, -0.2, 0.06, 0.07, HOT); },
        hat: h => { const { g, k } = h; h.E(0.08, -0.62, 0.17, 0.09, '#FFD2A0'); for (const x of [0.05, 0.12]) h.E(x, -0.66, 0.012, 0.012, '#9A3A30'); g.fillStyle = NAVY; rr(g, -0.3 * k, -1.0 * k, 0.6 * k, 0.07 * k, 0.03 * k); g.fill(); for (const x of [-0.08, 0.16]) { h.E(x, -0.965, 0.105, 0.095, NAVY); h.E(x, -0.965, 0.07, 0.062, '#7DE6EA'); h.E(x - 0.02, -0.985, 0.025, 0.02, '#FFFFFF'); } },
        tool: (c, k) => { c.strokeStyle = '#6B7AA5'; c.lineWidth = k * 0.045; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * k * 0.06, k * 0.1); c.lineTo(-d * k * 0.05, -k * 0.3); c.lineTo(0, -k * 0.44); c.stroke(); } c.fillStyle = '#FFE27A'; rr(c, -k * 0.14, -k * 0.56, k * 0.28, k * 0.15, k * 0.03); c.fill(); } },
      gear: { skin: '#A8D672', top: '#2F9DB4', k: 1.04, beat: 1, arm: [-0.4, 0.55], // Cog, a tortoise whose shell is a gear
        behind: h => { const { g, k } = h; g.save(); g.translate(-0.13 * k, -0.4 * k); g.rotate(0.2); for (const [d, c] of [[0.04, '#5C86A8'], [0, '#A6DDEB']]) { g.save(); g.translate(-d * k, d * k * 0.5); g.scale(0.5 * k, 0.5 * k); g.fillStyle = c; g.fill(gearPath(10)); g.restore(); } g.restore(); h.E(-0.2, -0.38, 0.28, 0.28, '#7CC0D6'); },
        body: h => { h.E(0.04, -0.26, 0.16, 0.17, '#F3EDB4'); for (const y of [-0.32, -0.23]) line(h.g, [-0.08 * h.k, y * h.k], [0.16 * h.k, y * h.k], 'rgba(150,140,70,.5)', h.k * 0.02); },
        hat: h => { const { g, k } = h; g.fillStyle = h.grad(-0.3, 0.32, CORAL); g.beginPath(); g.ellipse(0, -0.9 * k, 0.28 * k, 0.2 * k, 0, Math.PI, 0); g.fill(); rr(g, -0.04 * k, -0.93 * k, 0.46 * k, 0.07 * k, 0.03 * k); g.fill(); h.E(-0.02, -1.1, 0.04, 0.035, YEL); g.strokeStyle = '#5A4A3A'; g.lineWidth = k * 0.025; for (const x of [-0.02, 0.17]) { g.beginPath(); g.arc(x * k, -0.74 * k, 0.085 * k, 0, TAU); g.stroke(); } },
        tool: (c, k) => { c.strokeStyle = '#8FB4D0'; c.lineWidth = k * 0.085; c.beginPath(); c.moveTo(0, k * 0.08); c.lineTo(0, -k * 0.36); c.stroke(); c.lineWidth = k * 0.07; c.beginPath(); c.arc(0, -k * 0.46, k * 0.1, -0.9, Math.PI + 0.9); c.stroke(); } },
      robot: { skin: '#4FA3F0', top: '#4FA3F0', k: 1.06, beat: 1.5, arm: [-0.6, 0.6], mouth: false, // Bolt, a roadrunner with a lightning crest
        behind: h => { const { g, k } = h; for (const [a, c] of [[-2.75, '#2F78C8'], [-2.5, '#3C8BDD'], [-2.25, '#FFC638']]) { g.save(); g.translate(-0.18 * k, -0.2 * k); g.rotate(a); E(g, 0.26 * k, 0, 0.27 * k, 0.065 * k, c); g.restore(); } g.fillStyle = YEL; g.beginPath(); for (const [x, y] of [[-0.12, -0.9], [-0.42, -1.24], [-0.2, -1.22], [-0.32, -1.56], [0.16, -1.2], [-0.02, -1.2], [0.14, -0.92]]) g.lineTo(x * k, y * k); g.fill(); },
        body: h => { const { g, k } = h; h.E(0.05, -0.25, 0.17, 0.18, '#FFF4E0'); g.fillStyle = CORAL; rr(g, -0.24 * k, -0.53 * k, 0.5 * k, 0.11 * k, 0.05 * k); g.fill(); g.beginPath(); g.moveTo(-0.2 * k, -0.48 * k); g.lineTo(-0.5 * k, -0.5 * k); g.lineTo(-0.42 * k, -0.36 * k); g.fill(); },
        hat: h => { const { g, k } = h; g.fillStyle = '#FF9A3D'; g.beginPath(); g.moveTo(0.12 * k, -0.68 * k); g.quadraticCurveTo(0.34 * k, -0.7 * k, 0.5 * k, -0.6 * k); g.quadraticCurveTo(0.3 * k, -0.54 * k, 0.12 * k, -0.57 * k); g.fill(); line(g, [0.14 * k, -0.62 * k], [0.44 * k, -0.605 * k], '#C8621E', k * 0.02); },
        tool: (c, k) => { c.fillStyle = CORAL; rr(c, -k * 0.05, -k * 0.12, k * 0.1, k * 0.24, k * 0.04); c.fill(); c.strokeStyle = '#DCEFF7'; c.lineWidth = k * 0.05; c.beginPath(); c.moveTo(0, -k * 0.12); c.lineTo(0, -k * 0.46); c.stroke(); } }
    };

    // ---------- moving parts ----------
    function put(c, s, p, x, y, a) { c.save(); if (a != null) c.globalAlpha *= a; c.translate(p[0], p[1]); c.scale(x, y == null ? x : y); blit(c, s, 0, 0); c.restore(); }
    function works(g, t, ph) { // all the turning gears of the Gear Works, meshed
      const { x, w, h, f, s } = t, a = ph * TAU * 0.16; gearIn(g, 'y', P(-1.02, f + 0.12, 0.68), 0.52, 10, a, '#B4E6F2', CORAL, 0.1); gearIn(g, 'y', P(-0.3, f + 0.12, 1.02), 0.29, 6, -a * 10 / 6 + 0.2, YEL, CORAL, 0.1);
      gearIn(g, 'x', P(f + 0.12, -1.0, 0.7), 0.54, 10, -a, '#8CCBE0', YEL, 0.1); gearIn(g, 'x', P(f + 0.12, -0.28, 1.04), 0.28, 6, a * 10 / 6 + 0.25, '#FF9A6B', YEL, 0.1);
      const c = x + w / 2; gearFlat(g, c, c, h + 0.1, 1.36, 14, a * 0.7, 0.26, '#B4E6F2', NAVY); gearFlat(g, c, c, h + 0.38, 0.74, 10, -a * 1.2, 0.22, YEL, CORAL); if (s >= 2) gearFlat(g, c, c, h + 0.62, 0.42, 8, a * 1.7, 0.2, '#FF8A66', YEL);
    }
    const chest = (g, f, ph) => gearIn(g, 's', onCyl(f[0], f[1], 0.92 * f[3])(0, f[2] + 0.92 * f[3]), 0.34, 8, ph * TAU * 0.4, '#B9ECF7', YEL, 0.05);
    const pour = (g, q, k, t) => { // molten metal from spout to mould
      const C = A.C, a = P(q[0], q[1], q[2] + 0.02), b = P(1.08, q[1], 0.24), x = lerp(a[0], b[0], 0.5) + C * 0.12, y = a[1] + C * 0.02, s = a[0] - C * 0.1; g.lineCap = 'round'; for (const [c, w] of [['#FF8B2E', 0.28], ['#FFC93E', 0.19], ['#FFF6B8', 0.08]]) { g.strokeStyle = c; g.lineWidth = C * w * k; g.beginPath(); g.moveTo(s, a[1]); g.quadraticCurveTo(x, y, b[0], b[1]); g.stroke(); }
      if (t != null) for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1, m = 1 - u; E(g, m * m * s + 2 * m * u * x + u * u * b[0], m * m * a[1] + 2 * m * u * y + u * u * b[1], C * 0.035 * k, C * 0.1 * k, 'rgba(255,255,255,.85)'); } halo(g, b[0], b[1], C * 0.55, '#FFB63E', 0.65 * k);
    };
    const live = {
      ore: {
        top(e, v) { const c = e.ctx, q = v.tops && v.tops.glint; if (!q) return; q.forEach((p, i) => { const a = e.calm ? 0.7 : Math.pow(Math.max(0, Math.sin(e.t * 1.6 + i * 2.1)), 4); if (a < 0.05) return; const s = P(p[0], p[1], p[2]), r = A.C * 0.22 * a; c.fillStyle = '#FFFFFF'; for (const d of [0, 1]) { c.beginPath(); c.moveTo(s[0] - (d ? r : r * 0.2), s[1]); c.lineTo(s[0], s[1] - (d ? r * 0.2 : r)); c.lineTo(s[0] + (d ? r : r * 0.2), s[1]); c.lineTo(s[0], s[1] + (d ? r * 0.2 : r)); c.fill(); } }); },
        front(e, v, on) { const c = e.ctx, w = e.calm ? 0 : v.work, k = e.calm ? 1 : v.phase % 1, p = P(1.1, 1.05, 0.62), g = e.art.good.ore; put(c, g, [p[0] - A.C * 0.15, p[1] - A.C * 0.1], 0.62); put(c, g, [p[0] + A.C * 0.17, p[1] + A.C * 0.08], 0.66, 0.66 * (1 - 0.06 * w * Math.sin(k * TAU))); if (on && !e.calm && k < 0.5) { const q = k * 2; put(c, g, [p[0] - A.C * 0.9 * (1 - q), p[1] - A.C * (0.2 + Math.sin(q * Math.PI) * 0.8)], 0.5); } },
        fx(e, v, u) { v.emit = 0.3; const p = e.at('ore', 0.8, 1.2, 0.5); e.emit('chip', p[0], p[1], { vx: rnd(-70, 60) * u, vy: rnd(-120, -60) * u, g: 330 * u, life: 0.6, size: rnd(3, 5) * u, col: Math.random() < 0.4 ? '#BDEFFA' : '#C9583F', vr: 8 }); }
      },
      bar: {
        top(e, v) { const c = e.ctx, t = v.tops; if (!t || !t.pour) return; const m = P(t.melt[0], t.melt[1], t.melt[2]), C = A.C, k = e.calm ? 0.9 : 0.8 + 0.2 * Math.sin(e.t * 5); halo(c, m[0], m[1] - C * 0.1, C * 1.5, '#FFB63E', (0.16 + 0.2 * v.work) * k); if (!e.calm) for (let i = 0; i < 4; i++) { const q = (v.phase * 0.9 + i * 0.27) % 1, r = C * 0.11 * Math.sin(q * Math.PI) * (0.3 + 0.7 * v.work), a = i * 2.1; E(c, m[0] + Math.cos(a) * C * 0.75, m[1] + Math.sin(a) * C * 0.4, r, r * 0.8, i % 2 ? '#FFF3A8' : '#FFAE3A'); } if (v.work > 0.05) pour(c, t.pour, e.calm ? 1 : v.work, e.calm ? null : v.phase); },
        still(g) { pour(g, TOPZ.pour, 1); },
        front(e, v, on) { if (!on) return; const c = e.ctx, C = A.C, u = e.calm ? 0.9 : (v.phase * 0.8) % 1, p = P(1.18, 1.02, 0.43), hot = clamp(1.5 - u * 2.1, 0, 1); put(c, e.art.good.bar, p, 0.82, 0.82, clamp(u * 5, 0, 1)); if (hot > 0.02) { c.globalAlpha = hot * 0.9; poly(c, rrPts(0.8, 0.84, 0.76, 0.38, 0.05, onGround(0.62)), '#FFC23A', 0.12); c.globalAlpha = 1; halo(c, p[0], p[1] - C * 0.15, C * 0.75, '#FFA030', 0.7 * hot); } },
        fx(e, v, u) { v.emit = 0.2; const p = e.at('bar', 1.08, -0.5, 0.3); e.emit('spark', p[0], p[1], { vx: rnd(-40, 70) * u, vy: rnd(-110, -40) * u, g: 260 * u, life: 0.5, size: rnd(2, 4) * u, col: Math.random() < 0.5 ? '#FFE27A' : '#FF9A3D', vr: 5 }); const q = v.tops && v.tops.flue; if (q && Math.random() < 0.35) { const a = e.at('bar', q[0], q[1], q[2]); e.emit('puff', a[0], a[1], { vx: rnd(4, 12) * u, vy: -30 * u, life: 1.8, size: rnd(7, 10) * u, a: 0.75, grow: 10 * u }); } }
      },
      gear: {
        top(e, v) { if (v.tops && v.tops.gw) works(e.ctx, v.tops.gw, v.phase); }, still(g) { works(g, TOPZ.gw, 0); },
        front(e, v, on) { const c = e.ctx, C = A.C, u = e.calm ? 0.8 : (v.phase * 0.8) % 1, hit = e.calm ? 0 : Math.max(0, 1 - Math.abs(u - 0.42) * 9), p = P(1.2, 1.04, 0.46), done = u > 0.42; if (on) put(c, e.art.good[done ? 'gear' : 'bar'], p, (done ? 0.9 + Math.max(0, 0.6 - u) * 0.8 : 0.72) * (1 + hit * 0.1), (done ? 0.9 : 0.72) * (1 - hit * 0.2));
          const a = P(1.2, 0.66, 0.46), z = C * 1.45, d = lerp(0.98, 0.72, hit) * C; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = NAVY; c.lineWidth = C * 0.15; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0], a[1] - z); c.lineTo(p[0], p[1] - z + C * 0.1); c.stroke(); line(c, [p[0], p[1] - z + C * 0.1], [p[0], p[1] - d], '#DCEFF7', C * 0.1); c.fillStyle = YEL; rr(c, p[0] - C * 0.27, p[1] - d - C * 0.1, C * 0.54, C * 0.17, C * 0.05); c.fill(); },
        fx(e, v, u) { v.emit = 0.5; const p = e.at('gear', 1.2, 1.04, 0.7); for (let i = 0; i < 2; i++) e.emit('spark', p[0], p[1], { vx: rnd(-70, 70) * u, vy: rnd(-90, -30) * u, g: 200 * u, life: 0.5, size: rnd(3, 5) * u, col: i ? '#D5F6FF' : YEL, vr: 4 }); }
      },
      robot: {
        top(e, v) { const f = v.tops && v.tops.face; if (!f) return; const bl = !e.calm && (e.t + 1.3) % 3.6 < 0.13; eyes(e.ctx, f[0], f[1], f[2], f[3], bl ? 0.12 : 1); chest(e.ctx, f, v.phase); const p = P(f[0], f[1], f[2] + 2.1 * f[3]); halo(e.ctx, p[0], p[1] - A.C * f[3] * 0.33, A.C * 0.5, '#FFB08A', (e.calm ? 0.5 : 0.35 + 0.35 * Math.sin(e.t * 4)) * (0.3 + 0.7 * v.work)); },
        still(g) { const f = TOPZ.face; eyes(g, f[0], f[1], f[2], f[3], 1); chest(g, f, 0); },
        front(e, v, on) { if (!on) return; const c = e.ctx, u = e.calm ? 0.9 : (v.phase * 0.7) % 1, p = P(1.15, 1.02, 0.52); if (u < 0.4) put(c, e.art.good.gear, [p[0], p[1] - (1 - u / 0.4) * A.C * 0.5], 0.6, 0.6, clamp(u * 8, 0, 1)); else { const k = 1 + Math.max(0, 0.6 - u) * 1.2, h = e.calm ? 0 : Math.abs(Math.sin(u * 14)) * A.C * 0.08; put(c, e.art.good.robot, [p[0], p[1] - h], 0.92 * k, 0.92 * (2 - k)); } },
        fx(e, v, u) { v.emit = 0.7; const p = e.at('robot', 1.15, 1.02, 1.1); for (let i = 0; i < 3; i++) e.emit('confetti', p[0], p[1], { vx: rnd(-55, 55) * u, vy: rnd(-95, -45) * u, g: 150 * u, drag: 1.2, life: 0.9, size: rnd(2.5, 4) * u, col: [CORAL, YEL, '#7DE6EA'][i], rot: rnd(0, 6), vr: rnd(-6, 6) }); }
      }
    };

    // ---------- canyon ----------
    const ring = (o, z) => rrPts(-HB - o, -HB - o, (HB + o) * 2, (HB + o) * 2, RB + o, onGround(z)), horizon = e => e.Hh * (e.small ? 0.25 : 0.21);
    const BANDS = ['#F4824F', '#FFB070', '#DF5B40', '#F79A5C', '#C94A45', '#FFC587', '#E36A45', '#B8414A'];
    function mesa(g, x, y, w, h, seed, haze, steps) { // layered rock with a flat top; x is its middle, y its foot
      steps = steps || 4; const u = w * 0.06, side = d => { const o = []; let q = w * 0.5; for (let i = 0; i <= steps; i++) { const z = i / steps; o.push([x + d * q, y - h * z]); if (i < steps) { q -= w * (0.02 + 0.05 * hash(seed + i * 3 + (d > 0 ? 9 : 0))); o.push([x + d * q, y - h * (z + 0.1 / steps)]); } } return o; }, pts = side(-1).concat(side(1).reverse()), path = () => { g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); }, tint = c => mix(c, '#FFD9D6', haze);
      g.lineJoin = 'round'; path(); g.fillStyle = g.strokeStyle = tint(BANDS[0]); g.lineWidth = u * 0.6; g.fill(); g.stroke(); g.save(); path(); g.clip();
      const n = 7, k = h / n; for (let i = 0; i < n; i++) { const z = k * i; g.fillStyle = tint(BANDS[(i + Math.floor(seed)) % BANDS.length]); g.beginPath(); g.moveTo(x - w, y - z + 2); for (let j = 0; j <= 10; j++) g.lineTo(x - w * 0.6 + j * w * 0.12, y - z - k * 0.16 * Math.sin(j * 1.3 + seed + i)); g.lineTo(x + w, y - z - k * 1.5); g.lineTo(x - w, y - z - k * 1.5); g.fill(); }
      const G = g.createLinearGradient(x - w * 0.5, 0, x + w * 0.5, 0); G.addColorStop(0, 'rgba(255,240,200,.34)'); G.addColorStop(0.42, 'rgba(255,240,200,0)'); G.addColorStop(0.62, `rgba(110,30,80,${0.14 * (1 - haze)})`); G.addColorStop(1, `rgba(110,30,80,${0.5 * (1 - haze)})`); g.fillStyle = G; g.fillRect(x - w, y - h - u, w * 2, h + u * 2);
      g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = x + (hash(seed + i * 5) - 0.5) * w * 0.8, b = y - h * (0.15 + 0.5 * hash(seed + i)); line(g, [a, b], [a + u * 0.1, b - h * (0.14 + 0.2 * hash(i + seed * 2))], `rgba(110,30,70,${0.22 * (1 - haze)})`, u * 0.16); } g.restore();
      const t = pts[steps * 2], r = pts[steps * 2 + 1]; g.fillStyle = tint('#FFDFA6'); rr(g, t[0] - u * 0.35, t[1] - u * 0.55, r[0] - t[0] + u * 0.7, u * 0.8, u * 0.4); g.fill();
    }
    function cactus(g, x, y, s, c) { // saguaro; x, y is its foot
      const w = s * 0.2; E(g, x + s * 0.16, y, s * 0.34, s * 0.07, 'rgba(90,30,70,.25)'); g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [cc, o, q] of [[mix(c, '#2B3F72', 0.35), 0, 1], [c, -0.14, 0.76], [mix(c, '#E9FFC4', 0.45), -0.26, 0.16]]) { const X = x + w * o; line(g, [X, y - w * 0.3], [X, y - s * 0.95], cc, w * q); for (const [d, h, L] of [[-1, 0.38, 0.28], [1, 0.5, 0.24]]) { g.lineWidth = w * 0.72 * q; g.beginPath(); g.moveTo(X + d * w * 0.3, y - s * h); g.lineTo(X + d * s * 0.2, y - s * h); g.quadraticCurveTo(X + d * s * 0.31, y - s * h, X + d * s * 0.31, y - s * (h + 0.1)); g.lineTo(X + d * s * 0.31, y - s * (h + L)); g.stroke(); } }
      for (const [a, b] of [[0, 1.05], [-0.31, 0.74], [0.31, 0.82]]) for (let i = 0; i < 5; i++) E(g, x + a * s + Math.cos(i / 5 * TAU) * s * 0.045, y - b * s + Math.sin(i / 5 * TAU) * s * 0.035, s * 0.035, s * 0.032, i % 2 ? '#FF7FA8' : '#FF9FBE');
    }
    const RX = x => Math.sin(x * 0.9) * 0.16 + Math.sin(x * 0.37 + 1) * 0.2; // bends in the river bank
    function river(g) {
      const band = (o, z) => { const a = [], b = []; for (let x = -18; x <= 18; x += 0.5) { a.push(P(x, RY[0] - o + RX(x), z)); b.push(P(x, RY[1] + o + RX(x + 2), z)); } return a.concat(b.reverse()); }; poly(g, band(0.34, ZM), '#FFC78C'); poly(g, band(0.14, ZM), '#B8474A'); const w = band(0, ZM - 0.1), q = ext(w), G = g.createLinearGradient(0, q[2], 0, q[3]); G.addColorStop(0, '#6FE6DE'); G.addColorStop(0.55, '#26C2CC'); G.addColorStop(1, '#159DB8'); poly(g, w, G); poly(g, band(-0.5, ZM - 0.1), 'rgba(150,246,236,.35)');
      g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = lerp(-12, 12, hash(i)), y = lerp(RY[0] + 0.2, RY[1] - 0.2, hash(i * 2.3)) + RX(x + 1); line(g, P(x, y, ZM - 0.1), P(x + 0.4 + hash(i * 5) * 0.5, y + 0.02, ZM - 0.1), `rgba(255,255,255,${0.25 + 0.35 * hash(i * 7)})`, Math.max(1, A.C * 0.045)); }
    }
    function rails(g) {
      const C = A.C, y0 = -14, y1 = 14; for (let y = y0; y < y1; y += 0.46) { if (y > RY[0] - 0.3 && y < RY[1] + 0.6) for (const x of [-0.36, 0.36]) cyl(g, TX + x, y, ZM - 0.7, 0.07, 0.7, '#9A5A3C'); poly(g, rrPts(TX - 0.5, y, 1.0, 0.18, 0.04, onGround(ZM + 0.02)), '#8E4A3C'); poly(g, rrPts(TX - 0.5, y - 0.04, 1.0, 0.18, 0.04, onGround(ZM + 0.05)), '#D99560'); }
      g.lineCap = 'butt'; for (const x of [-0.27, 0.27]) { line(g, P(TX + x, y0, ZM + 0.07), P(TX + x, y1, ZM + 0.07), '#5C6A98', C * 0.12); line(g, P(TX + x - 0.02, y0, ZM + 0.12), P(TX + x - 0.02, y1, ZM + 0.12), '#D5ECF6', C * 0.055); }
    }
    const giant = e => { const u = Math.min(e.W, e.Hh), s = u * (e.small ? 0.094 : 0.104); return { s, x: e.W * 0.84, y: e.small ? Math.max(62 + s * 0.45, horizon(e) * 0.8) : horizon(e) * 0.65 }; };
    function sky(g, e) {
      const W = e.W, H = e.Hh, u = Math.min(W, H), y0 = horizon(e); let G = g.createLinearGradient(0, 0, 0, y0 * 1.1); G.addColorStop(0, '#1FB5C9'); G.addColorStop(0.55, '#8CE4DF'); G.addColorStop(1, '#FFF0C0'); g.fillStyle = G; g.fillRect(0, 0, W, H);
      G = g.createRadialGradient(W * 0.35, y0 * 0.4, 0, W * 0.35, y0 * 0.4, u * 0.4); G.addColorStop(0, 'rgba(255,255,232,1)'); G.addColorStop(0.11, 'rgba(255,249,205,.95)'); G.addColorStop(0.16, 'rgba(255,240,180,.5)'); G.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = G; g.fillRect(0, 0, W, H);
      for (const [x, w, h, s] of [[0.38, 0.17, 0.09, 3], [0.52, 0.13, 0.065, 5], [0.66, 0.2, 0.1, 2], [0.98, 0.24, 0.14, 6]]) mesa(g, W * x, y0 + u * 0.03, u * w, u * h, s, 0.5);
      G = g.createLinearGradient(0, y0, 0, H); G.addColorStop(0, '#FFC27E'); G.addColorStop(0.3, '#F78F55'); G.addColorStop(0.7, '#E56C47'); G.addColorStop(1, '#C94F49'); g.fillStyle = G; g.fillRect(0, y0, W, H - y0);
      for (let i = 0; i < 46; i++) { const y = y0 + Math.pow(hash(i), 1.3) * (H - y0), k = (y - y0) / (H - y0), x = hash(i * 3) * W, w = u * (0.04 + 0.1 * k); g.strokeStyle = i % 2 ? 'rgba(255,214,150,.4)' : 'rgba(150,40,66,.18)'; g.lineWidth = Math.max(1, u * 0.006 * (0.4 + k)); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * 0.16, x + w, y); g.stroke(); }
      // the left canyon wall with a rock arch
      mesa(g, W * 0.2, y0 + u * 0.075, u * 0.22, u * 0.17, 4, 0.14); mesa(g, 0, y0 + u * 0.16, u * 0.36, u * 0.29, 1, 0);
      const ax = W * 0.225, ay = y0 + u * 0.11, r = u * 0.062; g.lineCap = 'butt'; for (const [c, w, o] of [['#B8414A', 0.62, 0.1], ['#F4824F', 0.5, 0], ['#FFB070', 0.2, -0.13]]) { g.strokeStyle = c; g.lineWidth = r * w; g.beginPath(); g.moveTo(ax - r * (1 - o), ay); g.lineTo(ax - r * (0.95 - o), ay - r * 0.5); g.quadraticCurveTo(ax - r * (0.8 - o), ay - r * (1.35 - o), ax + r * o, ay - r * (1.35 - o)); g.quadraticCurveTo(ax + r * (0.9 + o), ay - r * (1.35 - o), ax + r * (0.95 + o), ay - r * 0.5); g.lineTo(ax + r * (1.05 + o), ay); g.stroke(); }
      g.save(); g.translate(e.ox, e.oy); poly(g, ring(0.42, ZM), 'rgba(110,30,74,.3)'); river(g); rails(g);
      // boulders and ore lying about, clear of the island, the rails and the water
      const lie = []; for (let i = 0; i < 80; i++) { const x = lerp(-13, 13, hash(i * 1.7)), y = lerp(-13, 13, hash(i * 2.9 + 4)), p = P(x, y, ZM), sy = p[1] + e.oy; if (Math.max(Math.abs(x), Math.abs(y)) < HB + 1 || sy < y0 + u * 0.06 || Math.abs(p[0]) > W / 2 + 20 || sy > H + 20 || (y > RY[0] - 0.8 && y < RY[1] + 0.8) || Math.abs(x - TX) < 1) continue; lie.push([x, y, 0.2 + 0.4 * hash(i * 9), i]); }
      lie.sort((a, b) => a[0] + a[1] - b[0] - b[1]); for (const [x, y, r, i] of lie) { const p = P(x, y, ZM); E(g, p[0] + r * A.C * 0.4, p[1], r * A.C * 1.3, r * A.C * 0.5, 'rgba(90,24,70,.25)'); rock(g, x, y, ZM, r, r * 1.2, i, ['#E36A45', '#C94A45', '#F08A55'][i % 3]); if (i % 3 === 0) nugget(g, x + r * 0.5, y + r * 0.45, ZM + r * 0.35, r * 0.36, i); } g.restore();
      for (const [x, y, s] of [[0.06, 0.2, 0.075], [0.16, 0.155, 0.055], [0.955, 0.225, 0.07]]) cactus(g, W * x, y0 + u * y, u * s, GREEN);
    }
    function corner(g, e) { // near corners: cacti and boulders left, rocks round the great gear right
      const W = e.W, H = e.Hh, u = Math.min(W, H), big = (x, y, r, s, c) => { g.save(); g.translate(x, y); rock(g, 0, 0, 0, r * u / A.C, r * 1.3 * u / A.C, s, c); g.restore(); }; big(u * 0.02, H - u * 0.03, 0.085, 3, '#D9573F'); cactus(g, u * 0.1, H - u * 0.015, u * 0.27, GREEN); cactus(g, u * 0.225, H + u * 0.01, u * 0.155, '#4CC089'); big(u * 0.165, H + u * 0.03, 0.05, 6, '#F08A55'); big(W - u * 0.27, H + u * 0.025, 0.055, 8, '#D9573F');
    }
    function ridge(g, e) { const W = e.W, u = Math.min(W, e.Hh), y0 = horizon(e); mesa(g, W * 0.83, y0 + u * 0.125, u * 0.46, u * 0.065, 7, 0.06, 2); mesa(g, W * 1.02, y0 + u * 0.21, u * 0.3, u * 0.19, 2, 0, 3); }
    // The giant: s is half its head width. Parts are cached; only their pose changes.
    const hg = (g, x0, x1, c) => { const G = g.createLinearGradient(x0, 0, x1, 0); G.addColorStop(0, mix(c, '#FFFFFF', 0.12)); G.addColorStop(0.28, mix(c, '#FFFFFF', 0.42)); G.addColorStop(0.6, c); G.addColorStop(1, mix(c, '#7A3560', 0.36)); return G; };
    const box = (g, c, x, y, w, h, r) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill(); };
    function giantHead(g, s) {
      for (const d of [-1, 1]) box(g, hg(g, d * s * 1.2 - s * 0.15, d * s * 1.2 + s * 0.15, CORAL), d * s * 1.08 - s * 0.16, -s * 0.28, s * 0.32, s * 0.56, s * 0.12); g.lineCap = 'round'; line(g, [0, -s * 0.7], [0, -s * 1.02], '#7C8FB5', s * 0.08);
      box(g, hg(g, -s, s, YEL), -s, -s * 0.78, s * 2, s * 1.5, s * 0.42); box(g, '#E09A24', -s * 0.82, -s * 0.5, s * 1.64, s, s * 0.32); box(g, '#2F3C6C', -s * 0.78, -s * 0.48, s * 1.56, s * 0.94, s * 0.3);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(-s * 0.5, -s * 0.48); g.lineTo(-s * 0.1, -s * 0.48); g.lineTo(-s * 0.45, s * 0.46); g.lineTo(-s * 0.74, s * 0.4); g.fill(); for (const d of [-0.8, 0.8]) E(g, d * s, -s * 0.64, s * 0.06, s * 0.06, '#FFF3C4'); E(g, -s * 0.5, -s * 0.66, s * 0.28, s * 0.05, 'rgba(255,255,255,.65)');
    }
    function giantBody(g, s) { g.fillStyle = hg(g, -s * 0.3, s * 0.3, '#8FB9D6'); g.fillRect(-s * 0.36, s * 0.5, s * 0.72, s * 0.4); box(g, hg(g, -s * 1.5, s * 1.5, YEL), -s * 1.42, s * 0.78, s * 2.84, s * 1.2, s * 0.45); box(g, CREAM, -s * 0.75, s * 0.9, s * 1.5, s * 1.0, s * 0.22); for (const d of [-1.62, 1.62]) E(g, d * s, s * 1.12, s * 0.42, s * 0.42, hg(g, (d - 0.4) * s, (d + 0.4) * s, CORAL)); }
    function giantArm(g, s) { // shoulder at the origin, hand up
      g.lineCap = 'round'; for (const [c, w, o] of [['#6C93B5', 0.36, 0], ['#A9D2E6', 0.24, -0.05]]) line(g, [o * s, 0], [o * s, -s * 1.15], c, s * w); for (let i = 1; i < 5; i++) line(g, [-s * 0.16, -s * 0.22 * i], [s * 0.16, -s * 0.22 * i], 'rgba(50,60,110,.3)', s * 0.05); box(g, hg(g, -s * 0.3, s * 0.3, CORAL), -s * 0.27, -s * 1.42, s * 0.54, s * 0.34, s * 0.1);
      for (const [a, L] of [[-0.62, 0.42], [-0.16, 0.52], [0.3, 0.48]]) { const x = Math.sin(a) * s * L, y = -s * 1.45 - Math.cos(a) * s * L, b = Math.sin(a) * s * 0.18; line(g, [b, -s * 1.42], [x, y], '#D99420', s * 0.26); line(g, [b - s * 0.03, -s * 1.42], [x - s * 0.03, y], '#FFD75E', s * 0.18); } line(g, [s * 0.22, -s * 1.28], [s * 0.52, -s * 1.46], '#FFD75E', s * 0.2);
    }
    function behind(e) { // the giant nods, looks around, blinks and waves over the canyon wall
      const c = e.ctx, t = e.calm ? 0.9 : e.t, q = giant(e), s = q.s, bob = e.calm ? 0 : Math.sin(t * 0.9) * s * 0.06, look = e.calm ? -0.12 : Math.sin(t * 0.43) * 0.2 - 0.06, tilt = e.calm ? -0.05 : Math.sin(t * 0.6) * 0.07, hi = e.calm ? 1 : clamp(Math.sin(t * 0.5) * 3 + 1.2, 0, 1), wave = e.calm ? -0.35 : lerp(-0.62, -0.36 + Math.sin(t * 5) * 0.2, hi);
      c.save(); c.translate(q.x, q.y + bob); c.save(); c.translate(-s * 1.62, s * 1.12); c.rotate(wave); blit(c, e.art.gArm, 0, 0); c.restore(); blit(c, e.art.gBody, 0, 0); c.save(); c.translate(0, s * 1.28); face(c, s * 0.34, 10, t * 0.5, STEEL, CORAL); c.restore();
      c.rotate(tilt); blit(c, e.art.gHead, 0, 0); E(c, 0, -s * 1.08, s * 0.14, s * 0.14, CORAL); halo(c, 0, -s * 1.08, s * 0.45, '#FFD0A8', e.calm ? 0.5 : 0.4 + 0.4 * Math.sin(t * 3)); const bl = !e.calm && t % 4.3 < 0.16, x = look * s * 1.2; for (const d of [-0.36, 0.36]) { box(c, '#7DF3FF', x + d * s - s * 0.14, bl ? -s * 0.1 : -s * 0.28, s * 0.28, bl ? s * 0.06 : s * 0.4, bl ? s * 0.03 : s * 0.14); if (!bl) E(c, x + d * s - s * 0.04, -s * 0.18, s * 0.05, s * 0.06, '#FFFFFF'); }
      c.strokeStyle = '#7DF3FF'; c.lineWidth = s * 0.075; c.lineCap = 'round'; c.beginPath(); c.arc(x, s * 0.14, s * 0.2, 0.35, Math.PI - 0.35); c.stroke(); c.restore(); blit(c, e.art.ridge, e.W * 0.55, 0);
      const u = Math.min(e.W, e.Hh), r = u * 0.13; c.save(); c.translate(e.W - u * 0.075, e.Hh - u * 0.045); for (let i = 4; i > 0; i--) { c.save(); c.translate(i * r * 0.03, i * r * 0.045); c.rotate(t * 0.16); c.scale(r, r); c.fillStyle = '#4A6C94'; c.fill(gearPath(12)); c.restore(); } face(c, r, 12, t * 0.16, '#9AD6E6', YEL); c.restore(); current(e);
    }
    function current(e) { // the current in the river
      const c = e.ctx, C = A.C; c.save(); c.translate(e.ox, e.oy); c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const k = e.calm ? hash(i) : (e.t * (0.045 + 0.02 * hash(i)) + hash(i * 3)) % 1, x = lerp(-8, 9, k), y = lerp(RY[0] + 0.25, RY[1] - 0.25, hash(i * 7)), q = x + 0.75; line(c, P(x, y + RX(x + 1), ZM - 0.1), P(q, y + RX(q + 1), ZM - 0.1), `rgba(255,255,255,${0.75 * Math.sin(k * Math.PI)})`, Math.max(1, C * (i % 2 ? 0.07 : 0.045))); } c.restore(); blit(c, e.art.corner, 0, e.Hh);
    }
    function ground(e) { // loaded carts roll down from the cliffs and over the trestle
      const c = e.ctx, gap = 5.2, off = e.calm ? 3.1 : (e.t * 1.15) % gap, n0 = e.calm ? 0 : Math.floor(e.t * 1.15 / gap); c.save(); c.translate(e.ox, e.oy); for (let i = 0; i < 5; i++) { const y = -11 + off + i * gap; if (y > 12) continue; const j = e.calm ? 0 : Math.sin(e.t * 17 + (i - n0) * 2) * A.C * 0.01, p = P(TX, y, ZM + 0.12); blit(c, e.art.cart, p[0], p[1] + j); } c.restore();
    }
    function land(g) {
      const C = A.C, layer = (z0, z1, o, l, r) => { const b = hull(ring(o, z0).concat(ring(o, z1))), q = ext(b), G = g.createLinearGradient(q[0], 0, q[1], 0); G.addColorStop(0, mix(l, '#FFFFFF', 0.12)); G.addColorStop(0.46, l); G.addColorStop(0.55, r); G.addColorStop(1, mix(r, '#5A2A55', 0.15)); trace(g, b); g.fillStyle = G; g.fill(); }; layer(ZM, -0.4, 0.14, '#C94A45', '#96364C'); layer(-0.42, -0.26, 0.06, '#FFC07C', '#D98258'); layer(-0.28, -0.1, 0.02, '#EE7449', '#B84A48'); layer(-0.12, 0, 0, '#FFE2A8', '#E0A468');
      const top = ring(0, 0), t = ext(top), G = g.createLinearGradient(t[0], t[2], t[1] * 0.6, t[3]); G.addColorStop(0, '#FFE9B4'); G.addColorStop(0.55, '#FFCF8A'); G.addColorStop(1, '#FFB670'); trace(g, top); g.fillStyle = G; g.fill(); rim(g, top, 0.85);
      for (let i = 0; i < 60; i++) { const x = (hash(i) - 0.5) * 10.4, y = (hash(i * 2.7) - 0.5) * 10.4, p = P(x, y, 0); if (Math.hypot(Math.max(0, Math.abs(x) - 3.4), Math.max(0, Math.abs(y) - 3.4)) > 1.9) continue; E(g, p[0], p[1], C * 0.07, C * 0.035, i % 2 ? 'rgba(200,92,60,.45)' : 'rgba(255,246,214,.9)'); }
      // riveted turquoise walkways and a gear for a town square
      const plate = (x, y) => { const w = 0.76; poly(g, rrPts(x, y + 0.04, w, w, 0.08, onGround(0)), '#C97A4E'); poly(g, rrPts(x, y, w, w, 0.08, onGround(0.03)), '#3FBFC8'); poly(g, rrPts(x + 0.07, y + 0.07, w - 0.14, w - 0.14, 0.05, onGround(0.03)), '#74DAD9'); for (const [a, b] of [[0.13, 0.13], [w - 0.13, 0.13], [0.13, w - 0.13], [w - 0.13, w - 0.13]]) { const p = P(x + a, y + b, 0.03); E(g, p[0], p[1], Math.max(0.8, C * 0.035), Math.max(0.6, C * 0.025), '#F4FEFF'); } };
      for (let i = 0; i < 5; i++) { const a = 1.12 + i * 0.84; plate(-0.38, a); plate(a, -0.38); plate(-0.38, -a - 0.76); plate(-a - 0.76, -0.38); }
      gearFlat(g, 0, 0, 0, 1.12, 12, 0.13, 0.08, '#A6DDEB', CORAL);
      for (const [x, y, r, i] of [[-5.0, -0.95, 0.2, 1], [-0.92, 5.05, 0.17, 2], [5.06, 0.95, 0.18, 3], [0.95, -5.0, 0.22, 4], [-4.95, 3.6, 0.15, 5], [3.5, 5.08, 0.15, 6]]) { rock(g, x, y, 0, r, r * 1.2, i, '#E36A45'); if (i % 2) nugget(g, x + r * 0.6, y + r * 0.5, 0, r * 0.45, i); }
      for (const [x, y, s] of [[-4.9, 0.75, 0.75], [0.85, -4.75, 0.65], [4.95, -0.9, 0.55]]) { const p = P(x, y, 0); cactus(g, p[0], p[1], C * s, GREEN); }
    }
    function lock(g, id, col) { // an unopened plot: a bright steel plate with parts laid out
      const C = A.C, w = PLOT * 2; slab(g, -PLOT, -PLOT, 0, w, w, 0.1, 0.5, mix(col, '#FFFFFF', 0.2), mix(col, '#FFFFFF', 0.55)); poly(g, rrPts(-1.5, -1.5, 3, 3, 0.4, onGround(0.1)), mix(col, '#FFFBF0', 0.8)); g.setLineDash([C * 0.3, C * 0.24]); g.lineCap = 'round'; trace(g, rrPts(-PLOT + 0.26, -PLOT + 0.26, w - 0.52, w - 0.52, 0.35, onGround(0.1))); g.strokeStyle = '#FFFFFF'; g.lineWidth = Math.max(1.4, C * 0.08); g.stroke(); g.setLineDash([]);
      for (const [a, b] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) bolt(g, onGround(0.1), a, b, 0.1); gearFlat(g, -1.0, -1.15, 0.1, 0.36, 8, 0.3, 0.12, '#A6DDEB', CORAL); rock(g, 1.2, -0.45, 0.1, 0.27, 0.34, 3, '#C9583F'); nugget(g, 1.36, -0.3, 0.16, 0.12, 2); gearFlat(g, 1.0, 1.1, 0.1, 0.3, 7, 0.1, 0.12, YEL, CORAL); ingot(g, -1.5, 0.75, 0.1, 0.62, 0.32, 0.18);
    }
    const plants = [g => { rock(g, 0, 0, 0, 0.42, 0.6, 2, '#E36A45'); nugget(g, 0.2, 0.2, 0.2, 0.2, 1); nugget(g, -0.22, 0.22, 0.1, 0.16, 4); }, g => cactus(g, 0, 0, A.C * 1.15, GREEN)];

    return {
      build, bench, goods, folk, live, sky, land, lock, behind, ground, plants,
      sprites(art, e) {
        const s = giant(e).s, u = Math.min(e.W, e.Hh), x0 = e.W * 0.55; art.cart = sprite(A.C * 1.5, A.C * 1.8, A.C * 1.5, A.C * 1.2, g => { poly(g, rrPts(-0.42, -0.6, 1.0, 1.2, 0.15, onGround(-0.1)), 'rgba(90,24,70,.28)'); cart(g, 0, 0, 0, 1.12, true); });
        art.gHead = sprite(s * 1.5, s * 1.3, s * 1.5, s, g => giantHead(g, s)); art.gBody = sprite(s * 2.2, 0, s * 2.2, s * 3.3, g => giantBody(g, s)); art.gArm = sprite(s * 0.8, s * 2.2, s * 0.9, s * 0.3, g => giantArm(g, s)); art.corner = sprite(0, u * 0.36, e.W, 0, g => { g.translate(0, -e.Hh); corner(g, e); }); art.ridge = sprite(0, 0, e.W - x0, horizon(e) + u * 0.24, g => { g.translate(-x0, 0); ridge(g, e); });
      },
      pile: { ore: [1.55, -0.3], bar: [1.6, 0.25], gear: [1.4, -1.35], robot: [1.62, -0.35] }, man: { ore: [0.45, 1.72], bar: [0.95, 1.82], gear: [0.95, 1.86], robot: [0.95, 1.88] }, stack: { ore: [0.42, 1.05], bar: [0.26, 1.1], gear: [0.5, 1.1], robot: [0.6, 1.1] },
      plantsAt: { ore: [[-1.65, -1.5, 1.0, 1], [-1.75, 0.1, 0.8, 0], [-1.55, 1.1, 0.85, 1], [1.75, 0.75, 0.6, 0], [-0.6, -1.85, 0.8, 1]] },
      pal: { open: '#FFF6E4', top: '#FFF3DC', rail: ['#E79A4A', '#FFCF7A'], bed: '#4B4C7A', cloud: ['#FFFFFF', '#FFE7D6'], veil: '#FFE3C4', mist: '#FFE6D0', rays: 0.6, bob: 0, sky: 0.45, chip: 0.35 }
    };
  };
})();
