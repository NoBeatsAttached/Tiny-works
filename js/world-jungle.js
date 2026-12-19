// Chocolate Jungle: a sunny island in a chocolate river, under a thick green canopy. Art only; world.js runs it. Owned by the World team.
(function () {
  window.TW = window.TW || {}; TW.WORLD_KITS = TW.WORLD_KITS || {};
  TW.WORLD_KITS.jungle = function (A) {
    const { TAU, clamp, lerp, rnd, mix, rgba, dark, INK, SHADE, GOLD, PLOT, TOPZ, P, PX, PY, hull, trace, poly, rrPts, onGround, onY, onX, onCyl, circ, ext, rim, slab, cyl, dome, ball, castBox, castCyl, opening, windowAt, sprite, atScale, blit, rr, lathe, halo } = A;
    const CHOC = '#8E5036', CHOC_L = '#B9774F', CHOC_D = '#6A3827', CREAM = '#FFF3DC', PINK = '#EE7FA8', TEAL = '#2FA58E', POD = '#F09A35', LEAF = '#3FA364', LIME = '#8FD36A', ROCK = '#D9BC97', WOOD = '#D9A468';
    const HB = 5.5, RB = 2.1;
    const line = (g, a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };

    // ---------- shared pieces ----------
    function leafAt(g, x, y, L, ang, w, c) { // broad leaf with a pale midrib, in screen units
      g.save(); g.translate(x, y); g.rotate(ang); const G = g.createLinearGradient(0, -w, 0, w); G.addColorStop(0, mix(c, '#F4FFB8', 0.3)); G.addColorStop(0.5, c); G.addColorStop(1, mix(c, '#1F5F5C', 0.28)); g.fillStyle = G;
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.2, -w * 1.35, L * 0.75, -w * 1.1, L, 0); g.bezierCurveTo(L * 0.75, w * 1.1, L * 0.2, w * 1.35, 0, 0); g.fill();
      g.strokeStyle = 'rgba(240,255,200,.55)'; g.lineWidth = Math.max(0.6, w * 0.12); g.lineCap = 'round'; g.beginPath(); g.moveTo(L * 0.06, 0); g.lineTo(L * 0.86, 0); g.stroke(); g.restore();
    }
    function podAt(g, x, y, L, ang, c) { // whole cocoa pod, stem at the origin, hanging along ang
      const w = L * 0.36; g.save(); g.translate(x, y); g.rotate(ang); const path = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.08, -w * 1.25, L * 0.66, -w * 1.3, L, 0); g.bezierCurveTo(L * 0.66, w * 1.3, L * 0.08, w * 1.25, 0, 0); };
      const G = g.createLinearGradient(0, -w, 0, w); G.addColorStop(0, mix(c, '#FFF2A8', 0.55)); G.addColorStop(0.45, c); G.addColorStop(1, mix(c, '#A33B2E', 0.45)); path(); g.fillStyle = G; g.fill();
      g.strokeStyle = rgba('#A84A22', 0.5); g.lineWidth = Math.max(0.5, L * 0.035); for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(L * 0.05, 0); g.quadraticCurveTo(L * 0.5, w * 1.5 * k, L * 0.95, 0); g.stroke(); } g.restore();
    }
    function bar(g, x, y, z, w, d, h, nx, ny) { // chocolate bar with raised squares
      slab(g, x, y, z, w, d, h, 0.04 * w, CHOC, '#A4613F'); const cw = w / nx, cd = d / ny, i = Math.min(cw, cd) * 0.1;
      for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) slab(g, x + a * cw + i, y + b * cd + i, z + h, cw - i * 2, cd - i * 2, h * 0.42, i, '#96573A', CHOC_L);
    }
    function pleats(g, x, y, z, r, h, r2, col, n) { // fluted paper cup
      cyl(g, x, y, z, r, h, col, r2); n = n || 7; g.lineCap = 'round';
      for (let i = -n; i <= n; i++) { const a = Math.PI / 4 + i / n * 1.5; line(g, P(x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.01), P(x + Math.cos(a) * r2, y + Math.sin(a) * r2, z + h), i % 2 ? 'rgba(255,255,255,.75)' : rgba(mix(col, '#9A4A62', 0.5), 0.45), Math.max(0.6, A.C * r * 0.07)); }
    }
    const PROF = [[0.8, 0], [1, 0.3], [0.97, 0.6], [0.74, 0.95], [0.4, 1.14], [0.03, 1.2]];
    const KINDS = [['#8E5036', '#FF9DBE'], ['#F07FA8', '#7A4130'], ['#FFE9C4', '#8E5036'], ['#B9774F', '#FFF3DC']];
    function bonbon(g, x, y, z, r, kind, loops) { // glossy round sweet with a zigzag of icing
      const K = KINDS[kind || 0], rad = h => { for (let i = 1; i < PROF.length; i++) if (h <= PROF[i][1]) { const a = PROF[i - 1], b = PROF[i]; return lerp(a[0], b[0], (h - a[1]) / (b[1] - a[1])); } return 0; };
      lathe(g, x, y, z, PROF.map(q => [q[0] * r, q[1] * r]), K[0], 0.6);
      const S = (a, h) => P(x + Math.cos(a) * rad(h) * r * 1.01, y + Math.sin(a) * rad(h) * r * 1.01, z + h * r), n = loops || 7; g.strokeStyle = K[1]; g.lineWidth = Math.max(0.9, r * A.C * 0.13); g.lineCap = g.lineJoin = 'round'; g.beginPath();
      for (let i = 0; i <= n * 6; i++) { const k = i / (n * 6), c = Math.cos(k * n * Math.PI), q = S(Math.PI / 4 + 1.45 - k * 2.9, 0.77 + 0.27 * Math.sign(c) * Math.pow(Math.abs(c), 0.7)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke();
      const s = P(x, y, z + r * 0.86); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(s[0] - r * A.C * 0.42, s[1] - r * A.C * 0.12, r * A.C * 0.17, r * A.C * 0.09, -0.6, 0, TAU); g.fill();
    }
    function bow(g, x, y, s, col, sq) {
      g.save(); g.translate(x, y); g.scale(sq || 1, 2 - (sq || 1));
      for (const d of [-1, 1]) {
        g.fillStyle = mix(col, SHADE, 0.16); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(d * s * 0.3, s * 0.12, d * s * 0.6, s * 0.75); g.lineTo(d * s * 0.34, s * 0.66); g.lineTo(d * s * 0.16, s * 0.84); g.quadraticCurveTo(d * s * 0.1, s * 0.3, 0, 0); g.fill();
        g.fillStyle = d < 0 ? mix(col, '#FFFFFF', 0.2) : col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(d * s * 0.3, -s * 0.8, d * s * 1.05, -s * 0.72, d * s * 0.98, -s * 0.16); g.bezierCurveTo(d * s * 0.9, s * 0.24, d * s * 0.35, s * 0.16, 0, 0); g.fill();
        g.fillStyle = mix(col, SHADE, 0.3); g.beginPath(); g.ellipse(d * s * 0.62, -s * 0.24, s * 0.17, s * 0.12, d * 0.35, 0, TAU); g.fill();
      }
      g.fillStyle = mix(col, '#FFFFFF', 0.3); rr(g, -s * 0.17, -s * 0.2, s * 0.34, s * 0.34, s * 0.12); g.fill(); g.restore();
    }
    function sweetBox(g, x, y, z, w, d, h, nx, ny, full, r) { // open box: lid up at the back, sweets in paper cups inside
      const lh = d * 0.9, t = d * 0.1; slab(g, x - t * 0.3, y - t, z + h * 0.55, w + t * 0.6, t, lh, t * 0.4, '#37B59C', '#7FDCC8'); poly(g, rrPts(x + w * 0.06, z + h * 0.55 + lh * 0.1, w * 0.88, lh * 0.8, w * 0.06, onY(y)), '#FFF3DC'); poly(g, rrPts(x + w * 0.11, z + h * 0.55 + lh * 0.16, w * 0.78, lh * 0.68, w * 0.05, onY(y)), '#FBD3DD');
      slab(g, x, y, z, w, d, h, w * 0.05, TEAL, '#7FDCC8'); const i = w * 0.055; poly(g, rrPts(x + i, y + i, w - i * 2, d - i * 2, w * 0.03, onGround(z + h)), '#C9A382'); poly(g, rrPts(x + i, y + i * 1.5, w - i * 2, d - i * 2.5, w * 0.03, onGround(z + h * 0.99)), '#FFF3DC');
      if (full) { const cw = (w - i * 2) / nx, cd = (d - i * 2) / ny; for (let s = 0; s < nx + ny; s++) for (let a = 0; a < nx; a++) { const b = s - a; if (b < 0 || b >= ny) continue; const px = x + i + (a + 0.5) * cw, py = y + i + (b + 0.5) * cd; cyl(g, px, py, z + h * 0.86, r * 0.95, r * 0.4, '#FFFBF0', r * 1.14, '#FFFBF0'); bonbon(g, px, py, z + h * 0.86 + r * 0.22, r, (a + b * 2) % 3, 5); } }
    }

    // ---------- buildings ----------
    function wheel(g, ang, wet) { // faces right; drawn in the wall plane at x
      const X = 1.45, Y = -1.5, Z = 0.92, R = 0.84;
      for (const [dx, back] of [[-0.3, 1], [0, 0]]) {
        const o = P(X + dx, Y, Z); g.save(); g.transform(A.C, -A.C * A.K, 0, -A.C * A.H, o[0], o[1]); g.rotate(-ang);
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.save(); g.rotate(a); g.fillStyle = back ? '#9E6A42' : '#E8B878'; g.fillRect(R * 0.8, -0.07, R * 0.34, 0.14); if (!back && i % 2) { g.fillStyle = '#C98F56'; g.fillRect(0, -0.035, R * 0.82, 0.07); } g.restore(); }
        g.strokeStyle = back ? '#8F5E3B' : '#C4853F'; g.lineWidth = 0.15; g.beginPath(); g.arc(0, 0, R * 0.84, 0, TAU); g.stroke(); if (!back) { g.strokeStyle = '#F2CB8E'; g.lineWidth = 0.045; g.beginPath(); g.arc(0, 0, R * 0.88, 0, TAU); g.stroke(); g.fillStyle = '#C4853F'; g.beginPath(); g.arc(0, 0, 0.2, 0, TAU); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, 0.12, 0, TAU); g.fill(); }
        g.restore();
      }
      if (wet) { const a = P(X - 0.12, Y - R * 0.95, Z + 0.62), b = P(X - 0.12, Y - R * 0.98, 0.1); g.lineCap = 'round'; line(g, a, b, CHOC, A.C * 0.2); line(g, [a[0] - A.C * 0.05, a[1]], [b[0] - A.C * 0.05, b[1]], '#D69A72', A.C * 0.05); }
    }
    const build = {
      cocoa(g, s) { // a hut inside a giant cocoa pod
        const x = -0.42, y = -0.45, q = 0.98 + s * 0.045; castCyl(g, x, y, 0.95 * q, 1.5);
        if (s >= 2) { castBox(g, 0.75, -1.8, 0.95, 0.9, 0.5); slab(g, 0.75, -1.8, 0, 0.95, 0.9, 0.5, 0.06, '#E6BE88', '#B98354'); for (let i = 1; i < 4; i++) line(g, P(0.79, -0.9, i * 0.13), P(1.66, -0.9, i * 0.13), 'rgba(150,95,55,.45)', Math.max(0.7, A.C * 0.03)); for (const [a, b, c] of [[0.8, -1.5, POD], [1.2, -1.6, '#F6C445'], [0.95, -1.15, '#E2603F'], [1.35, -1.2, POD]]) { const p = P(a, b, 0.62); podAt(g, p[0], p[1], A.C * 0.62, 0.2, c); } }
        cyl(g, x, y, 0, 0.84 * q, 0.13, '#B98354');
        const prof = [[0.6, 0], [0.82, 0.28], [0.92, 0.72], [0.88, 1.2], [0.7, 1.72], [0.45, 2.12], [0.2, 2.44], [0.03, 2.62]].map(p => [p[0] * q, p[1] * q]); lathe(g, x, y, 0.1, prof, '#F2962F', 0.5);
        const at = (a, h) => { let i = 1; while (i < prof.length - 1 && prof[i][1] < h * q) i++; const k = (h * q - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1]), R = lerp(prof[i - 1][0], prof[i][0], k) * 1.01; return P(x + Math.cos(a) * R, y + Math.sin(a) * R, 0.1 + h * q); };
        g.lineCap = g.lineJoin = 'round'; for (const [off, c, w] of [[0, 'rgba(184,70,36,.6)', 0.085], [0.09, 'rgba(255,226,130,.75)', 0.06]]) for (let j = -2; j <= 2; j++) { const a = Math.PI / 4 - (j + 0.5) * 0.6 - off; g.strokeStyle = c; g.lineWidth = A.C * w; g.beginPath(); for (let i = 0; i <= 26; i++) { const h = i / 10 + 0.01, u = at(a + Math.sin(i * 2.2) * 0.02, h); i ? g.lineTo(u[0], u[1]) : g.moveTo(u[0], u[1]); } g.stroke(); }
        // the opened side: white pulp and rows of beans, like the good itself
        const oval = k => { const o = []; for (let i = 0; i < 30; i++) { const b = i / 30 * TAU; o.push(at(Math.PI / 4 - 0.02 + Math.cos(b) * 0.46 * k, 1.36 + Math.sin(b) * 0.52 * k)); } return o; }; poly(g, oval(1.16), '#C9602A'); poly(g, oval(1.06), '#FFD66B'); poly(g, oval(0.92), '#FFF8E4');
        for (let i = 0; i < 4; i++) for (const d of i === 0 || i === 3 ? [0] : [-1, 1]) { const u = at(Math.PI / 4 - 0.02 - d * 0.18, 1.02 + i * 0.225); bean(g, u[0], u[1], A.C * 0.125, d * 0.5 + (d ? 0 : 0.2)); }
        const m = onCyl(x, y, 0.86 * q); opening(g, m, -0.02, 0.5, 0.6); windowAt(g, m, 0.46, 0.4, 0.28, 0.32, 0.14); windowAt(g, m, -0.78, 0.4, 0.28, 0.32, 0.14);
        const t = P(x, y, 0.1 + 2.5 * q), u = A.C; leafAt(g, t[0], t[1], u * 0.8, 2.6, u * 0.19, '#4DB06A'); leafAt(g, t[0], t[1], u * 0.85, 0.5, u * 0.19, '#5DBB6C'); line(g, t, [t[0] + u * 0.1, t[1] - u * 0.26], '#9A6B42', u * 0.12);
        TOPZ.cocoa = [x + 0.12, y, 2.62 * q];
      },
      choc(g, s) { // a mill roofed with a giant chocolate bar, its wheel under the chocolate fall
        const x = -1.62, w = 2.1, h = 1.0 + Math.min(s, 3) * 0.04, f = x + w; castBox(g, x, x, w, w, h + 0.5);
        slab(g, x - 0.05, x - 0.05, 0, w + 0.1, w + 0.1, 0.22, 0.14, ROCK); slab(g, x, x, 0.18, w, w, h - 0.18, 0.12, '#FFEFD2');
        g.lineCap = 'butt'; for (const u of [x + 0.08, f - 0.08]) line(g, P(u, f, 0.22), P(u, f, h), '#C08A58', A.C * 0.11); line(g, P(f, f - 0.1, 0.22), P(f, f - 0.1, h), '#A8744E', A.C * 0.1); line(g, P(f, x + 0.1, 0.22), P(f, x + 0.1, h), '#A8744E', A.C * 0.1);
        opening(g, onY(f), 0, 0.66, 0.62); opening(g, onX(f), 0, 0.66, 0.62); windowAt(g, onY(f), -1.3, 0.42, 0.5, 0.38, 0.12); windowAt(g, onX(f), 0.74, 0.5, 0.46, 0.34, 0.12);
        line(g, P(f, -1.5, 0.92), P(1.5, -1.5, 0.92), '#A8744E', A.C * 0.12);
        const o = 0.17, X = x - o, Wd = w + o * 2; bar(g, X, X, h, Wd, Wd, 0.3, 3, 3);
        // wrapper: gold foil and a red paper sleeve peeled back from the rear half
        const e = X + Wd, zt = h + 0.46, cut = X + Wd * 0.36, n = 7, foil = []; for (let i = 0; i <= n; i++) foil.push([X - 0.03 + i / n * (Wd + 0.06), cut + (i % 2 ? 0.17 : 0)]);
        poly(g, [P(X - 0.04, X - 0.04, zt), P(e + 0.04, X - 0.04, zt)].concat(foil.slice().reverse().map(q => P(q[0], q[1], zt))), '#FBD468', 0.03); poly(g, [P(e + 0.04, X - 0.04, zt), P(e + 0.04, cut + 0.15, zt), P(e + 0.04, cut + 0.1, h - 0.04), P(e + 0.04, X - 0.04, h - 0.04)], '#D99A3C', 0.03);
        poly(g, rrPts(X - 0.06, X - 0.06, Wd + 0.12, Wd * 0.27, 0.04, onGround(zt + 0.02)), '#E9574B'); poly(g, [P(e + 0.06, X - 0.06, zt + 0.02), P(e + 0.06, X + Wd * 0.21, zt + 0.02), P(e + 0.06, X + Wd * 0.21, h - 0.06), P(e + 0.06, X - 0.06, h - 0.06)], '#B93F49'); poly(g, rrPts(X + Wd * 0.3, X + 0.1, Wd * 0.4, Wd * 0.13, 0.08, onGround(zt + 0.025)), CREAM);
        if (s >= 1) { slab(g, -1.52, -0.55, zt - 0.04, 0.42, 0.42, 0.5, 0.06, '#F3D7AE'); slab(g, -1.58, -0.61, zt + 0.46, 0.54, 0.54, 0.13, 0.07, CREAM, CHOC_D); }
        if (s >= 2) { const c = [-1.5, 1.3]; castCyl(g, c[0], c[1], 0.36, 0.6); cyl(g, c[0], c[1], 0, 0.36, 0.5, '#E6BE88', 0.4, CHOC_D); poly(g, circ(c[0], c[1], 0.33, 0.51), '#A4613F'); const p = P(c[0], c[1], 0.52); g.strokeStyle = '#F3D3B0'; g.lineWidth = Math.max(0.8, A.C * 0.045); g.beginPath(); g.ellipse(p[0], p[1], A.C * 0.2, A.C * 0.1, 0.2, 0.6, 5.4); g.stroke(); line(g, P(c[0] - 0.3, c[1] + 0.22, 0.25), P(c[0] + 0.36, c[1] + 0.1, 0.25), 'rgba(140,85,50,.5)', Math.max(0.8, A.C * 0.05)); }
        TOPZ.choc = [e - 0.12, X + 0.5, zt]; TOPZ.stack = s >= 1 ? [-1.31, -0.34, zt + 0.6] : null;
      },
      bonbon(g, s) { // a fluted paper cup with a huge bonbon for a roof
        const x = -0.45, r = 1.12, h = 0.98 + Math.min(s, 3) * 0.04; castCyl(g, x, x, 1.15, h + 1);
        if (s >= 2) { castCyl(g, -1.5, 1.15, 0.36, 0.7); pleats(g, -1.5, 1.15, 0, 0.3, 0.32, 0.4, '#BDEBDD', 5); bonbon(g, -1.5, 1.15, 0.28, 0.4, 1); }
        cyl(g, x, x, 0, r + 0.05, 0.12, '#E6BE88'); pleats(g, x, x, 0.1, r - 0.02, h, r + 0.13, '#FFDDE6', 10);
        const m = onCyl(x, x, r + 0.04); opening(g, m, -0.04, 0.56, 0.6); windowAt(g, m, 0.56, 0.38, 0.36, 0.36, 0.18); windowAt(g, m, -1.0, 0.38, 0.36, 0.36, 0.18);
        const z = h + 0.06, R = 1.1; cyl(g, x, x, z - 0.02, r + 0.1, 0.08, '#FFF7EC'); bonbon(g, x, x, z + 0.04, R, 0, 9);
        const top = z + R * 1.2; if (s >= 1) { bar(g, x - 0.22, x - 0.22, top - 0.02, 0.44, 0.44, 0.12, 2, 2); ball(g, x + 0.02, x + 0.02, top + 0.32, 0.17, '#E5484F'); } else ball(g, x, x, top + 0.1, 0.17, '#E5484F');
        if (s >= 4) { castCyl(g, 1.72, 0.2, 0.28, 0.6); pleats(g, 1.72, 0.2, 0, 0.24, 0.28, 0.32, '#FFE9A8', 5); bonbon(g, 1.72, 0.2, 0.24, 0.32, 2); }
        TOPZ.bonbon = [x + 0.75, x - 0.5, z + 0.75]; TOPZ.vent = [x - 0.6, x - 0.6, z + 1.0];
      },
      box(g, s) { // the shop is an open chocolate box
        const x = -1.5, w = 1.98, h = 0.9 + Math.min(s, 3) * 0.04, f = x + w; castBox(g, x, x, w, w, h + 0.4);
        slab(g, x - 0.06, x - 0.06, 0, w + 0.12, w + 0.12, 0.12, 0.12, '#E6BE88');
        const n = s >= 2 ? 3 : 2; sweetBox(g, x, x, 0.1, w, w, h, n, n, true, s >= 2 ? 0.27 : 0.4);
        // gold ribbon round the walls, tied at the front corner
        poly(g, rrPts(x, h - 0.16, w, 0.15, 0.01, onY(f + 0.005)), '#FFD873'); poly(g, rrPts(-f, h - 0.16, w, 0.15, 0.01, onX(f + 0.005)), '#D9A046');
        opening(g, onY(f), -0.2, 0.5, 0.54); windowAt(g, onY(f), -1.2, 0.3, 0.5, 0.36, 0.1); windowAt(g, onX(f), -0.06, 0.26, 1.2, 0.36, 0.1); for (const [u, k] of [[0.18, 0], [0.54, 1], [0.9, 2]]) { const p = onX(f)(u, 0.36), q = A.C * 0.12; g.fillStyle = KINDS[k][0]; g.beginPath(); g.arc(p[0], p[1], q, 0, TAU); g.fill(); g.strokeStyle = KINDS[k][1]; g.lineWidth = q * 0.35; g.beginPath(); g.moveTo(p[0] - q * 0.6, p[1] - q * 0.1); g.lineTo(p[0], p[1] - q * 0.45); g.lineTo(p[0] + q * 0.55, p[1] - q * 0.1); g.stroke(); }
        const lid = P(x + w * 0.5, x, h * 0.65 + w * 0.5), k = A.C * 0.2; g.fillStyle = PINK; g.beginPath(); g.moveTo(lid[0], lid[1] + k * 1.2); g.bezierCurveTo(lid[0] - k * 2.3, lid[1] - k * 0.4, lid[0] - k * 0.9, lid[1] - k * 1.9, lid[0], lid[1] - k * 0.6); g.bezierCurveTo(lid[0] + k * 0.9, lid[1] - k * 1.9, lid[0] + k * 2.3, lid[1] - k * 0.4, lid[0], lid[1] + k * 1.2); g.fill();
        if (s >= 1) { castBox(g, -1.75, 0.95, 0.7, 0.7, 0.4); for (let i = 0; i < (s >= 3 ? 3 : 2); i++) { const c = ['#F28BA9', '#FFD873', '#7FDCC8'][i], q = -1.75 + i * 0.07, y = 0.95 + i * 0.07, d = 0.7 - i * 0.14, z = i * 0.27; slab(g, q, y, z, d, d, 0.27, 0.06, c); poly(g, rrPts(q + d / 2 - 0.06, z, 0.12, 0.27, 0.01, onY(y + d)), CREAM); poly(g, rrPts(-y - d / 2 - 0.06, z, 0.12, 0.27, 0.01, onX(q + d)), '#E6CFC0'); } const t = s >= 3 ? 0.81 : 0.54, p = P(-1.4, 1.3, t); bow(g, p[0], p[1] - A.C * 0.06, A.C * 0.24, PINK); }
        TOPZ.box = [f - 0.1, x - 0.05, h + w * 0.88]; TOPZ.knot = [f, f, h + 0.02];
      }
    };

    // ---------- benches ----------
    const table = (g, c) => { castBox(g, 0.62, 0.6, 1.1, 0.82, 0.45); slab(g, 0.68, 0.66, 0, 0.98, 0.7, 0.36, 0.1, c); slab(g, 0.62, 0.6, 0.36, 1.1, 0.82, 0.1, 0.1, '#FFF8EA'); };
    const bean = (g, x, y, r, a) => { g.fillStyle = '#7A3F35'; g.beginPath(); g.ellipse(x, y, r, r * 0.66, a, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,214,180,.75)'; g.lineWidth = Math.max(0.5, r * 0.2); g.beginPath(); g.moveTo(x - r * 0.55 * Math.cos(a), y - r * 0.55 * Math.sin(a)); g.lineTo(x + r * 0.55 * Math.cos(a), y + r * 0.55 * Math.sin(a)); g.stroke(); };
    const bench = {
      cocoa(g) { // chopping block and a basket of beans
        castCyl(g, 0.82, 1.0, 0.38, 0.3); cyl(g, 0.82, 1.0, 0, 0.4, 0.3, '#B98354', 0.38, '#F3D2A0'); trace(g, circ(0.82, 1.0, 0.2, 0.3)); g.strokeStyle = '#D2A066'; g.lineWidth = Math.max(0.6, A.C * 0.035); g.stroke();
        castCyl(g, 1.56, 0.72, 0.36, 0.3); cyl(g, 1.56, 0.72, 0, 0.3, 0.34, '#F2CE8C', 0.38, '#FFF3DC'); const m = onCyl(1.56, 0.72, 0.36); for (let i = -2; i <= 2; i++) poly(g, rrPts(i * 0.2 - 0.07, (i & 1) ? 0.08 : 0.18, 0.14, 0.08, 0.03, m), 'rgba(190,120,60,.5)'); const p = P(1.56, 0.72, 0.36), u = A.C; for (const [a, b, r] of [[-0.2, 0.0, 0.3], [0.02, -0.1, 1], [0.2, 0.0, 2], [-0.06, 0.06, 0.8], [0.1, 0.08, 2.4], [0, -0.02, 0]]) bean(g, p[0] + a * u, p[1] + b * u, u * 0.1, r);
      },
      choc(g) { // hopper on the left, moulding tray on the right
        table(g, '#E9574B'); slab(g, 0.66, 0.66, 0.46, 0.46, 0.6, 0.36, 0.09, '#7CCFC0'); poly(g, rrPts(-1.16, 0.5, 0.4, 0.2, 0.06, onX(1.12)), CHOC_D); cyl(g, 0.89, 0.95, 0.8, 0.12, 0.28, '#FBD468', 0.34, '#A9713A'); poly(g, circ(0.89, 0.95, 0.27, 1.08), CHOC_D);
      },
      bonbon(g) { table(g, PINK); cyl(g, 1.2, 1.02, 0.46, 0.36, 0.05, '#FFFFFF'); const a = P(0.76, 0.72, 0.46), b = P(0.76, 0.72, 1.5), c = P(1.2, 1.02, 1.62); g.lineCap = g.lineJoin = 'round'; for (const [k, w] of [['#C99A46', 0.16], ['#FFE39A', 0.06]]) { g.strokeStyle = k; g.lineWidth = A.C * w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.stroke(); } cyl(g, 1.2, 1.02, 1.36, 0.07, 0.26, '#F28BA9', 0.2, '#FFC2D3'); },
      box(g) { table(g, TEAL); cyl(g, 1.56, 0.74, 0.46, 0.14, 0.05, CREAM); cyl(g, 1.56, 0.74, 0.51, 0.1, 0.15, '#FFD873'); cyl(g, 1.56, 0.74, 0.66, 0.14, 0.05, CREAM); }
    };

    // ---------- goods ----------
    function openPod(g) { // split pod standing on its belly: orange shell, white pulp, two rows of beans
      const u = A.C * 1.08; g.save(); g.translate(0, -u * 0.26); g.rotate(-0.3); const path = (k, dy) => { g.beginPath(); g.moveTo(-u * 0.56 * k, dy); g.bezierCurveTo(-u * 0.46 * k, -u * 0.42 * k + dy, u * 0.34 * k, -u * 0.44 * k + dy, u * 0.6 * k, dy); g.bezierCurveTo(u * 0.34 * k, u * 0.44 * k + dy, -u * 0.46 * k, u * 0.42 * k + dy, -u * 0.56 * k, dy); };
      path(1, u * 0.07); g.fillStyle = '#C96A28'; g.fill(); path(1, 0); const G = g.createLinearGradient(0, -u * 0.32, 0, u * 0.32); G.addColorStop(0, '#FFD05E'); G.addColorStop(1, '#F08F2E'); g.fillStyle = G; g.fill(); path(0.78, 0); g.fillStyle = '#FFF8E4'; g.fill();
      for (let i = 0; i < 4; i++) for (const d of [-1, 1]) { const e = i === 0 || i === 3 ? 0.072 : 0.1; bean(g, u * (-0.27 + i * 0.19), d * u * e, u * 0.1, d * 0.35); } g.fillStyle = '#7B9B43'; rr(g, -u * 0.68, -u * 0.05, u * 0.15, u * 0.1, u * 0.04); g.fill(); g.restore();
    }
    const goods = {
      cocoa: openPod,
      choc(g) { poly(g, rrPts(-0.56, -0.42, 1.12, 0.84, 0.05, onGround(0)), '#FFF6E4', 0.03); bar(g, -0.5, -0.36, 0.02, 1.0, 0.72, 0.13, 3, 2); const z = 0.225, cut = -0.17, pts = []; for (let i = 0; i <= 6; i++) pts.push(P(cut + (i % 2 ? 0.09 : 0), -0.39 + i * 0.13, z)); poly(g, [P(-0.53, 0.39, z), P(-0.53, -0.39, z)].concat(pts), '#FFDC78', 0.02); poly(g, [P(-0.53, 0.39, z), P(cut, 0.39, z), P(cut, 0.39, 0), P(-0.53, 0.39, 0)], '#F0B848', 0.02); poly(g, [P(-0.55, 0.41, z + 0.01), P(-0.55, -0.41, z + 0.01), P(-0.29, -0.41, z + 0.01), P(-0.29, 0.41, z + 0.01)], '#E9574B', 0.02); poly(g, [P(-0.55, 0.41, z), P(-0.29, 0.41, z), P(-0.29, 0.41, 0), P(-0.55, 0.41, 0)], '#F0766A', 0.02); },
      bonbon(g) { pleats(g, 0, 0, 0, 0.29, 0.24, 0.41, '#FFE3EA', 6); bonbon(g, 0, 0, 0.15, 0.38, 0, 5); const t = 0.15 + 0.38 * 1.16; slab(g, -0.1, -0.1, t, 0.2, 0.2, 0.09, 0.02, '#96573A', '#D69A72'); },
      box(g) { sweetBox(g, -0.43, -0.37, 0, 0.86, 0.78, 0.24, 2, 2, true, 0.175); poly(g, rrPts(-0.065, 0, 0.13, 0.24, 0.01, onY(0.415)), '#FFD873'); poly(g, rrPts(-0.085, 0, 0.13, 0.24, 0.01, onX(0.435)), '#E0A94E'); }
    };

    // ---------- helpers: a monkey, a bear, a red panda and a rabbit ----------
    const ear = (h, x, y, r, c, inn) => { h.E(x, y, r, r, c); h.E(x, y + r * 0.1, r * 0.58, r * 0.58, inn); };
    const folk = {
      cocoa: { skin: '#A8714C', top: '#57B46B', hair: '#A8714C', k: 0.98, beat: 1, arm: [-0.75, 0.75], // Kiko the monkey: straw hat, overalls, pod knife
        body: h => { h.g.fillStyle = '#FFE08A'; rr(h.g, -0.14 * h.k, -0.46 * h.k, 0.3 * h.k, 0.12 * h.k, 0.04 * h.k); h.g.fill(); h.E(-0.12, -0.36, 0.028, 0.028, GOLD); h.E(0.15, -0.36, 0.028, 0.028, GOLD); },
        behind: h => { const g = h.g, k = h.k; g.strokeStyle = '#8F5C3D'; g.lineWidth = 0.075 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.2 * k, -0.12 * k); g.bezierCurveTo(-0.55 * k, -0.05 * k, -0.58 * k, -0.45 * k, -0.4 * k, -0.42 * k); g.stroke(); ear(h, -0.31, -0.74, 0.13, '#A8714C', '#F6CFA6'); ear(h, 0.33, -0.74, 0.12, '#A8714C', '#F6CFA6'); },
        hat: h => { const g = h.g, k = h.k; h.E(-0.02, -0.77, 0.135, 0.13, '#FBDDB8'); h.E(0.17, -0.77, 0.115, 0.13, '#FBDDB8'); h.E(0.07, -0.63, 0.2, 0.13, '#FBDDB8'); h.E(0.09, -0.69, 0.025, 0.018, '#7A4A38'); g.fillStyle = h.grad(-0.5, 0.5, '#FBD88A'); g.beginPath(); g.ellipse(0, -0.96 * k, 0.45 * k, 0.11 * k, -0.06, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, -1.0 * k, 0.25 * k, 0.21 * k, 0, Math.PI, 0); g.fill(); g.fillStyle = '#E9574B'; rr(g, -0.25 * k, -1.04 * k, 0.5 * k, 0.07 * k, 0.02 * k); g.fill(); leafAt(g, 0.2 * k, -1.04 * k, 0.26 * k, -0.8, 0.07 * k, '#5DBB6C'); },
        tool: (c, k) => { c.strokeStyle = '#A8673F'; c.lineWidth = k * 0.075; c.beginPath(); c.moveTo(0, k * 0.07); c.lineTo(0, -k * 0.12); c.stroke(); c.fillStyle = '#DCE3EC'; c.beginPath(); c.moveTo(-k * 0.05, -k * 0.12); c.lineTo(k * 0.05, -k * 0.12); c.quadraticCurveTo(k * 0.15, -k * 0.34, k * 0.04, -k * 0.5); c.quadraticCurveTo(-k * 0.04, -k * 0.3, -k * 0.05, -k * 0.12); c.fill(); } },
      choc: { skin: '#C98F62', top: '#4E9FC4', hair: '#C98F62', k: 1.1, round: 0.05, beat: 1, arm: [-0.15, 0.45], // Bram the bear: miller's cap, cream apron, stirring paddle
        body: h => { h.g.fillStyle = '#FFF6E4'; rr(h.g, -0.17 * h.k, -0.42 * h.k, 0.37 * h.k, 0.36 * h.k, 0.09 * h.k); h.g.fill(); h.g.fillStyle = CHOC; rr(h.g, -0.04 * h.k, -0.28 * h.k, 0.12 * h.k, 0.12 * h.k, 0.02 * h.k); h.g.fill(); },
        behind: h => { ear(h, -0.24, -0.98, 0.12, '#B67C52', '#F3CFA6'); ear(h, 0.25, -0.98, 0.12, '#B67C52', '#F3CFA6'); },
        hat: h => { const g = h.g, k = h.k; h.E(0.08, -0.63, 0.16, 0.115, '#FFE7C6'); h.E(0.09, -0.695, 0.05, 0.034, INK); g.fillStyle = h.grad(-0.3, 0.34, '#F4EFE6'); g.beginPath(); g.ellipse(-0.02 * k, -1.06 * k, 0.28 * k, 0.15 * k, -0.08, 0, TAU); g.fill(); g.fillStyle = '#E9574B'; rr(g, -0.23 * k, -1.02 * k, 0.45 * k, 0.085 * k, 0.04 * k); g.fill(); },
        tool: (c, k) => { c.strokeStyle = '#E8B878'; c.lineWidth = k * 0.06; c.beginPath(); c.moveTo(0, k * 0.1); c.lineTo(0, -k * 0.36); c.stroke(); c.fillStyle = '#E8B878'; rr(c, -k * 0.09, -k * 0.6, k * 0.18, k * 0.27, k * 0.07); c.fill(); c.fillStyle = CHOC; rr(c, -k * 0.09, -k * 0.6, k * 0.18, k * 0.14, k * 0.06); c.fill(); } },
      bonbon: { skin: '#E5804A', top: '#FFF3EA', hair: '#E5804A', k: 1.0, beat: 1, arm: [-0.45, 0.5], // Suki the red panda: pink chef hat, striped tail, icing bag
        body: h => { h.g.fillStyle = PINK; rr(h.g, -0.17 * h.k, -0.36 * h.k, 0.36 * h.k, 0.3 * h.k, 0.08 * h.k); h.g.fill(); h.E(0.01, -0.47, 0.15, 0.05, PINK); },
        behind: h => { const g = h.g, k = h.k; g.lineCap = 'butt'; for (let i = 0; i < 6; i++) { g.strokeStyle = i % 2 ? '#FFD9A8' : '#C9622F'; g.lineWidth = (0.16 + Math.sin(i / 5 * Math.PI) * 0.05) * k; g.beginPath(); g.arc(-0.2 * k, -0.32 * k, 0.3 * k, Math.PI * (0.62 + i * 0.1), Math.PI * (0.73 + i * 0.1)); g.stroke(); } for (const d of [-1, 1]) { g.fillStyle = '#FFF3EA'; g.beginPath(); g.moveTo(d * 0.12 * k, -0.94 * k); g.lineTo(d * 0.36 * k, -1.12 * k); g.lineTo(d * 0.34 * k, -0.78 * k); g.fill(); g.fillStyle = '#A84B2C'; g.beginPath(); g.moveTo(d * 0.19 * k, -0.94 * k); g.lineTo(d * 0.32 * k, -1.04 * k); g.lineTo(d * 0.31 * k, -0.84 * k); g.fill(); } },
        hat: h => { const g = h.g, k = h.k; h.E(-0.17, -0.64, 0.1, 0.09, '#FFF3EA'); h.E(0.25, -0.65, 0.045, 0.08, '#FFF3EA'); h.E(0.08, -0.63, 0.12, 0.085, '#FFF3EA'); h.E(-0.06, -0.85, 0.055, 0.032, '#FFF3EA'); h.E(0.19, -0.85, 0.05, 0.032, '#FFF3EA'); h.E(0.085, -0.685, 0.035, 0.025, INK); for (const q of [[-0.12, -1.17, 0.13], [0.12, -1.17, 0.13], [0, -1.24, 0.15]]) { g.fillStyle = h.grad(-0.28, 0.32, '#FFB5CB'); g.beginPath(); g.arc(q[0] * k, q[1] * k, q[2] * k, 0, TAU); g.fill(); } g.fillStyle = h.grad(-0.2, 0.2, PINK); rr(g, -0.19 * k, -1.11 * k, 0.38 * k, 0.15 * k, 0.04 * k); g.fill(); },
        tool: (c, k) => { c.fillStyle = '#FFF8F0'; c.beginPath(); c.moveTo(-k * 0.12, -k * 0.36); c.lineTo(k * 0.14, -k * 0.36); c.lineTo(k * 0.02, k * 0.02); c.fill(); c.fillStyle = PINK; c.beginPath(); c.ellipse(k * 0.01, -k * 0.37, k * 0.14, k * 0.06, 0, 0, TAU); c.fill(); c.fillStyle = GOLD; c.beginPath(); c.arc(k * 0.02, k * 0.02, k * 0.035, 0, TAU); c.fill(); } },
      box: { skin: '#FFF8F2', top: '#2FA58E', hair: '#FFF8F2', k: 1.0, beat: 1, arm: [-0.6, 0.5], // Coco the rabbit: long ears, gold bow, ribbon wand
        body: h => { const g = h.g, k = h.k; g.fillStyle = '#FFD873'; rr(g, -0.27 * k, -0.22 * k, 0.54 * k, 0.07 * k, 0.03 * k); g.fill(); bow(g, 0.02 * k, -0.44 * k, 0.13 * k, PINK); },
        behind: h => { const g = h.g, k = h.k; for (const [x, a] of [[-0.14, -0.16], [0.15, 0.2]]) { g.save(); g.translate(x * k, -0.92 * k); g.rotate(a); g.fillStyle = '#F3E6E2'; g.beginPath(); g.ellipse(0, -0.2 * k, 0.1 * k, 0.28 * k, 0, 0, TAU); g.fill(); g.fillStyle = '#FFB9C8'; g.beginPath(); g.ellipse(0.005 * k, -0.18 * k, 0.05 * k, 0.2 * k, 0, 0, TAU); g.fill(); g.restore(); } h.E(-0.27, -0.16, 0.1, 0.1, '#FFFFFF'); },
        hat: h => { h.E(0.085, -0.685, 0.032, 0.024, '#F0869F'); bow(h.g, -0.16 * h.k, -0.98 * h.k, 0.16 * h.k, '#FFC94F'); },
        tool: (c, k) => { c.strokeStyle = '#FFF3DC'; c.lineWidth = k * 0.06; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, k * 0.06); c.lineTo(0, -k * 0.2); c.stroke(); c.strokeStyle = PINK; c.lineWidth = k * 0.07; c.beginPath(); c.moveTo(0, -k * 0.2); c.bezierCurveTo(k * 0.22, -k * 0.24, k * 0.2, -k * 0.46, 0, -k * 0.42); c.bezierCurveTo(-k * 0.16, -k * 0.4, -k * 0.14, -k * 0.56, k * 0.06, -k * 0.6); c.stroke(); } }
    };

    // ---------- moving parts ----------
    const put = (e, s, p, kx, ky, a) => { const c = e.ctx; c.save(); if (a != null) c.globalAlpha = a; c.translate(p[0], p[1]); c.scale(kx, ky == null ? kx : ky); blit(c, s, 0, 0); c.restore(); };
    const live = {
      cocoa: {
        front(e, v, on) { // a whole pod lands on the block, splits, and its beans hop into the basket
          const c = e.ctx, u = e.calm ? 0.6 : (v.phase * 0.8) % 1, p = P(0.82, 1.0, 0.31), C = A.C; if (!on || u < 0.34) { const d = on ? clamp(1 - u / 0.16, 0, 1) : 0; podAt(c, p[0] - C * 0.36, p[1] - C * 0.14 - d * C * 0.7, C * 0.78, 0.08, POD); return; }
          const k = 1 + Math.max(0, 0.46 - u) * 1.6; put(e, e.art.good.cocoa, [p[0], p[1]], 0.84 * k, 0.84 * (2 - k), clamp((1 - u) * 9, 0, 1));
          const b = P(1.56, 0.72, 0.4); if (!e.calm) for (let i = 0; i < 3; i++) { const q = (u - 0.46 - i * 0.1) / 0.3; if (q <= 0 || q >= 1) continue; bean(c, lerp(p[0], b[0], q), lerp(p[1] - C * 0.3, b[1], q) - Math.sin(q * Math.PI) * C * 0.55, C * 0.1, q * 7 + i); }
        },
        fx(e, v, u) { v.emit = 0.9; const x = rnd(-1.5, 0.5), p = e.at('cocoa', x, -1.5, 1.7); e.emit('leaf', p[0], p[1], { vx: rnd(4, 18) * u, vy: 18 * u, life: 2.2, size: 5 * u, col: Math.random() < 0.5 ? '#8FD36A' : '#57B46B', rot: rnd(0, 6), vr: 2 }); }
      },
      choc: {
        top(e, v) { wheel(e.ctx, e.calm ? 0.2 : v.phase * TAU * 0.22 + e.t * 0.25, true); },
        still(g) { wheel(g, 0.2, true); },
        front(e, v, on) { // beans go down the hopper, a bar slides out of the mould
          if (!on) return; const c = e.ctx, C = A.C, u = e.calm ? 0.75 : (v.phase * 0.85) % 1, h = P(0.89, 0.95, 1.1); if (!e.calm) for (let i = 0; i < 4; i++) { const q = (v.phase * 1.7 + i * 0.25) % 1; bean(c, h[0] + (i - 1.5) * C * 0.1, h[1] - C * 0.62 * (1 - q * q), C * 0.095, i * 1.3 + q * 3); }
          if (!e.calm && u < 0.34) { const q = u / 0.34; put(e, e.art.good.cocoa, [h[0], h[1] - C * (0.95 - 0.3 * q)], 0.62 * (1 - q * 0.5), null, clamp((1 - q) * 4, 0, 1)); }
          const o = clamp((u - 0.2) / 0.6, 0, 1), p = P(lerp(1.15, 1.46, o), 1.04, 0.47); put(e, e.art.good.choc, p, lerp(0.35, 0.78, o), lerp(0.4, 0.78, o), clamp(Math.min(o * 5, (1 - u) * 8), 0, 1));
        },
        fx(e, v, u) { v.emit = 0.34; const p = e.at('choc', 1.35, -2.1, 0.25); for (let i = 0; i < 2; i++) e.emit('dust', p[0] + rnd(-12, 12) * u, p[1], { vx: rnd(-40, 30) * u, vy: rnd(-90, -40) * u, g: 260 * u, life: 0.5, size: rnd(1.6, 3) * u, col: i ? '#C98A62' : '#F3D3B0' }); if (v.tops && v.tops.stack && Math.random() < 0.6) { const q = e.at('choc', v.tops.stack[0], v.tops.stack[1], v.tops.stack[2]); e.emit('puff', q[0], q[1], { vx: rnd(4, 12) * u, vy: -28 * u, life: 1.7, size: rnd(6, 9) * u, a: 0.7, grow: 9 * u }); } }
      },
      bonbon: {
        front(e, v, on) { // a bar lands under the nozzle, icing pours, a bonbon pops up
          if (!on) return; const c = e.ctx, C = A.C, u = e.calm ? 0.85 : (v.phase * 0.7) % 1, p = P(1.2, 1.02, 0.52), n = P(1.2, 1.02, 1.36), made = u > 0.42;
          if (u > 0.22 && u < 0.66) { const w = C * (0.09 + 0.02 * Math.sin(v.phase * 40)); c.lineCap = 'round'; line(c, n, [p[0], p[1] - C * (made ? 0.5 : 0.1)], '#F28BA9', w); line(c, [n[0] - w * 0.25, n[1]], [p[0] - w * 0.25, p[1] - C * (made ? 0.52 : 0.12)], '#FFD0DD', w * 0.3); }
          const k = made ? 1 + Math.max(0, 0.6 - u) * 1.2 : u < 0.12 ? 0.6 + u * 3.3 : 1 - Math.max(0, u - 0.24) * 2.4; put(e, e.art.good[made ? 'bonbon' : 'choc'], p, (made ? 0.92 : 0.74) * k, (made ? 0.92 * (2 - k) : 0.74 * k), made ? clamp((1 - u) * 9, 0, 1) : 1);
        },
        fx(e, v, u) { v.emit = 0.4; const p = e.at('bonbon', 1.2, 1.02, 1.0); e.emit('chip', p[0] + rnd(-12, 12) * u, p[1], { vx: rnd(-34, 34) * u, vy: rnd(-50, -20) * u, g: 190 * u, life: 0.6, size: rnd(2.5, 4) * u, col: ['#FF9DBE', '#FFD873', '#7FDCC8', '#FFFFFF'][Math.floor(rnd(0, 4))], rot: rnd(0, 6), vr: 8 }); }
      },
      box: {
        top(e, v) { const q = v.tops && v.tops.knot; if (!q) return; const p = P(q[0], q[1], q[2]); bow(e.ctx, p[0], p[1], A.C * 0.5, PINK, 1 + (e.calm ? 0 : Math.sin(v.phase * TAU) * 0.05 * v.work)); },
        still(g) { const p = P(0.48, 0.48, 0.96); bow(g, p[0], p[1], A.C * 0.5, PINK); },
        front(e, v, on) { // bonbons drop into an empty box until it is full
          if (!on) return; const C = A.C, u = e.calm ? 0.9 : (v.phase * 0.6) % 1, p = P(1.1, 1.02, 0.47), full = u > 0.6, k = full ? 1 + Math.max(0, 0.74 - u) * 1.1 : 1; put(e, full ? e.art.good.box : e.art.emptyBox, p, 0.86 * k, 0.86 * (2 - k), clamp((1 - u) * 9, 0, 1));
          if (!full) for (let i = 0; i < 4; i++) { const q = clamp((u - i * 0.13) / 0.16, 0, 1); if (q <= 0) continue; const x = [0, -0.36, 0.36, 0][i] * C * 0.68, y = [-0.36, -0.2, -0.2, -0.04][i] * C * 0.66; put(e, e.art.good.bonbon, [p[0] + x, p[1] + y - (1 - q * q) * C * 0.95], 0.42); }
        },
        fx(e, v, u) { v.emit = 0.6; const p = e.at('box', 1.1, 1.02, 1.0); for (let i = 0; i < 3; i++) e.emit('confetti', p[0], p[1], { vx: rnd(-50, 50) * u, vy: rnd(-90, -40) * u, g: 150 * u, drag: 1.2, life: 0.9, size: rnd(2.5, 4) * u, col: [PINK, '#FFD873', '#7FDCC8'][i], rot: rnd(0, 6), vr: rnd(-6, 6) }); }
      }
    };

    // ---------- canopy, moat, island ----------
    const ring = (o, z, r) => rrPts(-HB - o, -HB - o, (HB + o) * 2, (HB + o) * 2, (r || RB) + o, onGround(z));
    const MOAT = 1.75, horizon = e => e.Hh * (e.small ? 0.26 : 0.2);
    function crown(g, x, y, r, c, rand) { // a puffy treetop lit from the upper left; y is its foot
      const lobes = [[-0.62, -0.5, 0.55], [0.62, -0.46, 0.55], [-0.3, -0.98, 0.58], [0.36, -0.94, 0.56], [0, -0.55, 0.72]]; g.fillStyle = mix(c, '#14575A', 0.3); g.beginPath(); for (const q of lobes) { g.moveTo(x + (q[0] + q[2]) * r, y + q[1] * r); g.arc(x + q[0] * r, y + q[1] * r, q[2] * r, 0, TAU); } g.fill();
      for (const q of lobes) { const a = x + q[0] * r, b = y + (q[1] - 0.1) * r, R = q[2] * r * 0.92, G = g.createRadialGradient(a - R * 0.4, b - R * 0.5, R * 0.05, a, b, R); G.addColorStop(0, mix(c, '#F6FFA6', 0.5)); G.addColorStop(0.55, c); G.addColorStop(1, rgba(c, 0)); g.fillStyle = G; g.beginPath(); g.arc(a, b, R, 0, TAU); g.fill(); }
      if (rand() < 0.3) { g.fillStyle = rand() < 0.5 ? '#FF9A76' : '#FFE07A'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + (rand() - 0.5) * r * 1.3, y - r * (0.3 + rand() * 0.9), Math.max(1.1, r * 0.07), 0, TAU); g.fill(); } }
    }
    function frond(g, x, y, s, c) { for (const [a, L, d] of [[-2.75, 0.95, 0.1], [-0.4, 0.95, 0.1], [-2.15, 1.1, 0], [-0.98, 1.1, 0]]) leafAt(g, x, y, s * L, a, s * 0.3, mix(c, '#1F6F5C', d)); }
    function sky(g, e) {
      const W = e.W, H = e.Hh, u = Math.min(W, H), y0 = horizon(e); let r = 11; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
      let G = g.createLinearGradient(0, 0, 0, y0 * 1.1); G.addColorStop(0, '#79D3EA'); G.addColorStop(0.55, '#C4EFE6'); G.addColorStop(1, '#FFF8C9'); g.fillStyle = G; g.fillRect(0, 0, W, H);
      G = g.createRadialGradient(W * 0.14, H * 0.08, 0, W * 0.14, H * 0.08, u * 0.6); G.addColorStop(0, 'rgba(255,253,225,1)'); G.addColorStop(0.12, 'rgba(255,247,190,.85)'); G.addColorStop(1, 'rgba(255,244,180,0)'); g.fillStyle = G; g.fillRect(0, 0, W, H);
      // table mountains with blue waterfalls, far off in the haze
      const mesa = (x, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w, y0 + 4); g.bezierCurveTo(x - w * 0.72, y0 - h * 0.5, x - w * 0.74, y0 - h, x - w * 0.5, y0 - h); g.lineTo(x + w * 0.46, y0 - h * 1.05); g.bezierCurveTo(x + w * 0.74, y0 - h, x + w * 0.7, y0 - h * 0.4, x + w, y0 + 4); g.fill(); g.fillStyle = 'rgba(232,250,180,.6)'; rr(g, x - w * 0.56, y0 - h * 1.06, w * 1.06, h * 0.14, h * 0.07); g.fill(); };
      const fall = (x, h, w) => { const q = g.createLinearGradient(0, y0 - h, 0, y0); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(190,236,246,.75)'); g.fillStyle = q; g.fillRect(x - w / 2, y0 - h, w, h + 4); };
      mesa(W * 0.3, u * 0.16, u * 0.15, '#A9DFC9'); mesa(W * 0.1, u * 0.2, u * 0.19, '#92D3B8'); fall(W * 0.1, u * 0.185, u * 0.022); fall(W * 0.15, u * 0.185, u * 0.01); mesa(W * 0.93, u * 0.2, u * 0.2, '#92D3B8'); fall(W * 0.91, u * 0.2, u * 0.02); fall(W * 0.3, u * 0.145, u * 0.01);
      G = g.createLinearGradient(0, y0, 0, H); G.addColorStop(0, '#8ED38A'); G.addColorStop(0.5, '#48AE74'); G.addColorStop(1, '#2C8A6C'); g.fillStyle = G; g.fillRect(0, y0 - u * 0.02, W, H);
      // treetops fill everything outside the moat, pale far away and deep nearby
      const inside = (x, y, m) => { const a = (x - e.ox) / A.C, b = (y - e.oy) / (A.C * A.K); return Math.max(Math.abs((a + b) / 2), Math.abs((b - a) / 2)) < HB + m; }, trees = [];
      for (let y = y0 + u * 0.01; y < H + u * 0.12;) { const d = clamp((y - y0) / (H - y0), 0, 1), q = u * (0.042 + 0.045 * d); for (let x = -q + rand() * q; x < W + q; x += q * (1.25 + rand() * 0.4)) trees.push([x, y + (rand() - 0.5) * q * 0.5, q * (0.85 + rand() * 0.35), d, rand()]); y += q * 0.78; }
      const front = t => t[1] > e.oy, draw = t => { const c = mix(mix('#A9DC86', '#4DB673', clamp(t[3] * 2.2, 0, 1)), '#25876B', clamp(t[3] * 1.5 - 0.5, 0, 1)), k = t[4] < 0.35 ? mix(c, '#D6EE6B', 0.22) : c; crown(g, t[0], t[1], t[2], k, rand); if (t[4] > 0.86) frond(g, t[0], t[1] - t[2] * 1.25, t[2] * 1.15, mix(k, '#8FE07A', 0.35)); };
      trees.filter(t => !front(t) && !inside(t[0], t[1], MOAT - 0.2)).forEach(draw);
      g.save(); g.translate(e.ox, e.oy); moat(g); g.restore();
      trees.filter(t => front(t) && !inside(t[0], t[1] - t[2] * 1.3, MOAT - 0.5)).forEach(draw);
      // warm light falling through the leaves
      g.save(); g.globalCompositeOperation = 'soft-light'; for (const [x, w, a] of [[0.02, 0.09, 0.7], [0.2, 0.05, 0.5], [0.34, 0.08, 0.55], [0.6, 0.05, 0.4]]) { const q = g.createLinearGradient(0, 0, 0, H * 0.5); q.addColorStop(0, `rgba(255,252,200,${a})`); q.addColorStop(1, 'rgba(255,252,200,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(W * x, 0); g.lineTo(W * (x + w), 0); g.lineTo(W * (x + w * 1.8) + H * 0.42, H); g.lineTo(W * x + H * 0.4, H); g.fill(); } g.restore();
      // big leaves frame the lower corners
      const s = u * 0.2; for (const [x, d] of [[0, 1], [W, -1]]) for (const [a, L, c] of [[-1.35, 1.0, '#2E9A6B'], [-0.2, 1.0, '#2E9A6B'], [-1.0, 1.15, '#43B072'], [-0.55, 1.2, '#5CC277']]) leafAt(g, x - d * s * 0.1, H + s * 0.12, s * L, d > 0 ? a : Math.PI - a, s * 0.2, c);
    }
    function moat(g) { // the chocolate river all round the island
      poly(g, ring(MOAT + 0.16, -0.36), '#2F8C62'); poly(g, ring(MOAT + 0.06, -0.4), '#F1DBA8'); const a = ring(MOAT - 0.1, -0.46), q = ext(a), G = g.createLinearGradient(q[0], q[2], q[1] * 0.7, q[3]); G.addColorStop(0, '#A8634A'); G.addColorStop(0.4, '#8A4C34'); G.addColorStop(1, '#6E3A29'); poly(g, a, G);
      g.save(); trace(g, a); g.clip(); trace(g, ring(0.42, -0.46)); g.fillStyle = 'rgba(70,32,24,.32)'; g.fill(); for (let i = 0; i < 26; i++) { const f = i / 26 * 4, w = HB + 1.02, u = ((f % 1) * 2 - 1) * (w - 1.5), o = i % 2 ? 0.22 : -0.12, c = f < 1 ? [u, w + o] : f < 2 ? [w + o, -u] : f < 3 ? [-u, -w - o] : [-w - o, u], p = P(c[0], c[1], -0.46), R = A.C * (1.1 + 0.5 * Math.sin(i * 3)); g.save(); g.translate(p[0], p[1]); g.scale(1, A.K * 0.75); halo(g, 0, 0, R, '#D69A78', 0.4); g.restore(); } let r = 5; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 170; i++) { const x = lerp(q[0], q[1], rand()), y = lerp(q[2], q[3], rand()), w = A.C * (0.2 + 0.42 * rand()), pale = rand() < 0.62; g.strokeStyle = pale ? `rgba(255,236,216,${0.3 + 0.45 * rand()})` : 'rgba(74,34,26,.3)'; g.lineCap = 'round'; g.lineWidth = A.C * (pale ? 0.045 : 0.1); g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.5, y - A.C * 0.08, x, y); g.quadraticCurveTo(x + w * 0.5, y + A.C * 0.07, x + w, y - A.C * 0.01); g.stroke(); } g.restore();
    }
    const RIVER = [[0.05, -5.15], [0.1, -4.3], [-0.08, -3.4], [0.08, -2.4], [-0.02, -1.3], [0, 0], [0.04, 1.3], [-0.1, 2.4], [0.1, 3.5], [0, 4.6], [0, 5.5]];
    function strip(w, z) { const l = [], r = []; for (let i = 0; i < RIVER.length - 1; i++) for (let k = 0; k < 5; k++) { const a = RIVER[i], b = RIVER[i + 1], t = k / 5, s = t * t * (3 - 2 * t), x = lerp(a[0], b[0], s), y = lerp(a[1], b[1], t); l.push(P(x - w, y, z)); r.push(P(x + w, y, z)); } l.push(P(-w, 5.5, z)); r.push(P(w, 5.5, z)); return l.concat(r.reverse()); }
    const FALL = { x0: -2.1, x1: -0.3, y: -5.08, z: 2.8 };
    function bigLeaf(g, x, y, s, c) { const p = P(x, y, 0), u = A.C * s; g.fillStyle = rgba('#24503C', 0.2); g.beginPath(); g.ellipse(p[0] + u * 0.3, p[1], u * 0.8, u * 0.26, 0, 0, TAU); g.fill(); for (const [a, L] of [[-2.8, 0.95], [-0.35, 0.95], [-2.15, 1.2], [-1.0, 1.25]]) leafAt(g, p[0], p[1], u * L, a, u * 0.33, L > 1.22 ? mix(c, '#B9EE7A', 0.25) : c); }
    function cliff(g) {
      const block = (x, y, w, d, h, R) => { slab(g, x, y, -0.5, w, d, h + 0.5, R, '#E2C59E', '#EAD3AE'); for (const k of [0.3, 0.62]) poly(g, rrPts(x + w * 0.16, h * k, w * 0.3, 0.1, 0.05, onY(y + d + 0.005)), 'rgba(160,116,82,.28)'); slab(g, x - 0.06, y - 0.06, h - 0.1, w + 0.12, d + 0.12, 0.2, R + 0.04, '#6CC25F', '#BDEB80'); const m = onY(y + d + 0.06); for (let i = 0; i < 4; i++) { const u = x + R * 0.6 + i / 3 * (w - R * 1.2) - 0.09; poly(g, rrPts(u, h - 0.24 - (i % 2) * 0.1, 0.2, 0.28, 0.1, m), '#7CCB66'); } };
      block(-3.45, -6.0, 1.15, 0.8, 1.55, 0.36); block(-2.7, -6.15, 2.95, 1.0, 2.7, 0.42); block(0.0, -6.0, 0.95, 0.85, 1.5, 0.36); block(0.72, -5.85, 0.62, 0.6, 0.62, 0.28);
      const F = FALL, m = onY(F.y), C = A.C, T = (x, y) => P(x, y, F.z + 0.05), bk = -6.2;
      { const a = T(F.x0 + 0.3, bk), b = T(F.x1 - 0.3, bk), c = T(F.x1, F.y), d = T(F.x0, F.y), G = g.createLinearGradient(a[0], a[1], c[0], c[1]); G.addColorStop(0, '#A8603F'); G.addColorStop(1, '#C98258'); poly(g, [a, b, c, d], G, 0.06); line(g, T(F.x0 + 0.42, bk + 0.1), T(F.x0 + 0.22, F.y - 0.1), 'rgba(255,232,208,.7)', C * 0.07); }
      // one thick glossy pour: rounded shoulders, smooth folds, drips running over the moss beside it
      const L = [], R = []; for (let i = 0; i <= 24; i++) { const k = i / 24, z = lerp(F.z + 0.05, -0.02, k), f = 0.2 * k * k * k; L.push(m(F.x0 - f, z)); R.push(m(F.x1 + f, z)); }
      for (const [x, n, w] of [[F.x0 - 0.12, 0.75, 0.2], [F.x0 - 0.28, 0.4, 0.16], [F.x1 + 0.1, 0.95, 0.22], [F.x1 + 0.27, 0.5, 0.17]]) { poly(g, rrPts(x - w / 2, F.z - n, w, n + 0.07, w / 2, m), x < -1.5 ? '#9A573C' : '#6E3A29'); const p = m(x - w * 0.15, F.z - n + w * 0.6), q = m(x - w * 0.15, F.z - 0.12); line(g, p, q, 'rgba(255,226,200,.45)', C * 0.04); }
      const pts = L.concat(R.reverse()), q = ext(pts), G = g.createLinearGradient(q[0], 0, q[1], 0); for (const [k, c] of [[0, '#A8603F'], [0.13, '#D08A5E'], [0.24, '#A8603F'], [0.4, '#8C4B32'], [0.56, '#BC7650'], [0.7, '#8C4B32'], [1, '#6E3A29']]) G.addColorStop(k, c); poly(g, pts, G, 0.08);
      g.lineCap = 'round'; for (const [x, a, b, w, al] of [[0.15, 0.12, 0.7, 0.13, 0.75], [0.15, 0.8, 0.88, 0.1, 0.6], [0.29, 0.1, 0.4, 0.05, 0.6], [0.58, 0.14, 0.52, 0.07, 0.4]]) line(g, m(lerp(F.x0, F.x1, x), lerp(F.z, 0, a)), m(lerp(F.x0, F.x1, x - 0.02), lerp(F.z, 0, b)), `rgba(255,240,224,${al})`, C * w);
      line(g, m(F.x0 + 0.08, F.z + 0.05), m(F.x1 - 0.08, F.z + 0.05), '#EDBB94', Math.max(1.4, C * 0.12));
      for (let i = 0; i < 9; i++) { const p = m(lerp(F.x0 - 0.12, F.x1 + 0.14, i / 8), 0.0), R0 = C * (0.13 + 0.05 * Math.sin(i * 2.3)); g.fillStyle = i % 2 ? '#E9BE9A' : '#FFE9CF'; g.beginPath(); g.ellipse(p[0], p[1], R0 * 1.2, R0 * 0.85, 0, 0, TAU); g.fill(); }
      leafAt(g, ...P(-2.62, -5.2, 2.8), A.C * 0.75, 2.2, A.C * 0.2, LEAF); leafAt(g, ...P(0.05, -5.3, 2.8), A.C * 0.8, -0.2, A.C * 0.2, '#5DBB6C'); leafAt(g, ...P(0.0, -5.2, 2.75), A.C * 0.7, 0.95, A.C * 0.18, LEAF);
    }
    function land(g) {
      const C = A.C, a = ring(0.12, -0.46), b = hull(a.concat(ring(0, 0))), q = ext(b); let G = g.createLinearGradient(q[0], 0, q[1], 0); G.addColorStop(0, '#FFEDC4'); G.addColorStop(0.46, '#F3D7A2'); G.addColorStop(0.56, '#D3AC80'); G.addColorStop(1, '#BE9272'); trace(g, b); g.fillStyle = G; g.fill();
      const top = ring(0, 0), t = ext(top); poly(g, top, '#FFF1CC'); rim(g, top, 0.8); const gr = ring(-0.3, 0); G = g.createLinearGradient(t[0], t[2], t[1] * 0.6, t[3]); G.addColorStop(0, '#D9F07F'); G.addColorStop(0.55, '#AEE070'); G.addColorStop(1, '#7FCB6B'); trace(g, gr); g.fillStyle = G; g.fill();
      // cookie stepping stones beside the river, then the river itself
      const stone = (x, y) => { poly(g, circ(x, y + 0.04, 0.25, 0, 18), '#7DBB5E'); poly(g, circ(x, y, 0.25, 0.01, 18), '#FFE2AC'); for (const [i, j] of [[-0.08, 0.03], [0.09, -0.06], [0.04, 0.11]]) { const p = P(x + i, y + j, 0.02); g.fillStyle = '#B9774F'; g.beginPath(); g.arc(p[0], p[1], Math.max(0.8, C * 0.035), 0, TAU); g.fill(); } };
      for (let i = 0; i < 8; i++) { stone(1.35 + i * 0.52, (i % 2 - 0.5) * 0.16); if (i < 7) stone(-1.35 - i * 0.52, (i % 2 - 0.5) * 0.16); }
      const back = rrPts(-2.1, -5.36, 2.5, 0.46, 0.2, onGround(0)); poly(g, rrPts(-2.2, -5.46, 2.72, 0.62, 0.26, onGround(0)), '#FFF1CC'); poly(g, strip(0.52, 0), '#FFF1CC'); poly(g, circ(0, 0, 1.06, 0), '#FFF1CC'); G = g.createLinearGradient(t[0], t[2], t[1] * 0.5, t[3]); G.addColorStop(0, '#9A573C'); G.addColorStop(1, '#7E4430'); poly(g, back, '#8A4C34'); poly(g, strip(0.39, 0), G); poly(g, strip(0.27, 0), 'rgba(190,120,90,.35)'); poly(g, circ(0, 0, 0.9, 0), G);
      g.strokeStyle = 'rgba(255,232,200,.8)'; g.lineWidth = Math.max(1, C * 0.07); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40, an = k * TAU * 1.8, p = P(Math.cos(an) * 0.68 * k, Math.sin(an) * 0.68 * k, 0); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
      { const f = [P(-0.39, 5.48, 0.01), P(0.39, 5.48, 0.01), P(0.43, 5.62, -0.45), P(-0.43, 5.62, -0.45)]; poly(g, f, '#7E4430', 0.04); line(g, P(-0.2, 5.5, -0.03), P(-0.21, 5.6, -0.34), 'rgba(255,236,216,.65)', C * 0.07); line(g, f[0], f[1], '#C98A6C', Math.max(1, C * 0.06)); }
      cliff(g);
      // lush edges
      bigLeaf(g, -4.95, -0.45, 1.0, '#3FA364'); bigLeaf(g, -5.05, 0.42, 0.62, '#57B46B'); bigLeaf(g, 5.05, -0.42, 0.62, '#57B46B'); bigLeaf(g, 5.0, 0.5, 0.5, LEAF); bigLeaf(g, 0.75, 5.1, 0.52, LEAF); bigLeaf(g, -0.8, 5.12, 0.44, '#57B46B'); bigLeaf(g, 0.78, -4.6, 0.66, LEAF);
      const bloom = (x, y, c) => { const p = P(x, y, 0.12), r = Math.max(1.1, C * 0.075); g.fillStyle = c; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(p[0] + Math.cos(i / 5 * TAU) * r, p[1] + Math.sin(i / 5 * TAU) * r * 0.8, r * 0.78, 0, TAU); g.fill(); } g.fillStyle = '#FFE07A'; g.beginPath(); g.arc(p[0], p[1], r * 0.6, 0, TAU); g.fill(); };
      for (const [x, y, c] of [[-0.7, 3.0, '#FF8E7A'], [0.68, 2.1, '#FFFFFF'], [0.66, 3.9, '#FF8FB4'], [-0.62, 1.5, '#FFFFFF'], [2.3, 0.5, '#FF8FB4'], [3.7, -0.5, '#FFFFFF'], [4.5, 0.48, '#FF8E7A'], [-3.5, 0.5, '#FFFFFF'], [0.6, -3.6, '#FF8FB4'], [-2.6, 5.08, '#FF8E7A'], [2.6, 5.08, '#FFFFFF'], [5.08, 2.6, '#FF8FB4'], [5.08, -2.8, '#FF8E7A'], [-5.08, 2.4, '#FF8FB4']]) bloom(x, y, c);
    }
    // ---------- live surroundings ----------
    function butterfly(c, s, flap) { // seen from above, nose up; golden wings with cocoa edges
      for (const d of [-1, 1]) { c.save(); c.scale(d * flap, 1); c.fillStyle = '#A8582A'; c.beginPath(); c.moveTo(0, -s * 0.1); c.bezierCurveTo(s * 0.35, -s * 1.15, s * 1.45, -s * 1.1, s * 1.2, -s * 0.22); c.bezierCurveTo(s * 1.1, s * 0.08, s * 0.5, s * 0.1, 0, s * 0.05); c.bezierCurveTo(s * 0.6, s * 0.05, s * 1.1, s * 0.35, s * 0.82, s * 0.78); c.bezierCurveTo(s * 0.55, s * 1.05, s * 0.15, s * 0.6, 0, s * 0.2); c.fill();
        c.fillStyle = '#FFC531'; c.beginPath(); c.moveTo(s * 0.05, -s * 0.12); c.bezierCurveTo(s * 0.4, -s * 0.98, s * 1.28, -s * 0.95, s * 1.07, -s * 0.28); c.bezierCurveTo(s * 0.95, -s * 0.02, s * 0.45, 0, s * 0.05, -s * 0.02); c.fill(); c.beginPath(); c.moveTo(s * 0.1, s * 0.12); c.bezierCurveTo(s * 0.55, s * 0.12, s * 0.95, s * 0.36, s * 0.72, s * 0.68); c.bezierCurveTo(s * 0.5, s * 0.88, s * 0.2, s * 0.5, s * 0.08, s * 0.2); c.fill();
        c.fillStyle = '#FFF0A6'; c.beginPath(); c.ellipse(s * 0.68, -s * 0.46, s * 0.26, s * 0.19, -0.5, 0, TAU); c.ellipse(s * 0.5, s * 0.42, s * 0.15, s * 0.13, 0.5, 0, TAU); c.fill(); c.restore(); }
      c.fillStyle = '#6A3827'; c.beginPath(); c.ellipse(0, s * 0.05, s * 0.1, s * 0.42, 0, 0, TAU); c.fill(); c.strokeStyle = '#6A3827'; c.lineWidth = Math.max(0.8, s * 0.07); c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -s * 0.32); c.quadraticCurveTo(-s * 0.08, -s * 0.6, -s * 0.26, -s * 0.7); c.moveTo(0, -s * 0.32); c.quadraticCurveTo(s * 0.08, -s * 0.6, s * 0.26, -s * 0.7); c.stroke();
    }
    function under(e) { // cream ripples in the moat, and a golden haze while the sugar rush lasts
      const c = e.ctx, C = A.C; c.save(); c.translate(e.ox, e.oy); if (e.glow > 0.01) { trace(c, ring(0.5, -0.4)); for (const [w, a] of [[0.5, 0.22], [0.26, 0.4], [0.09, 0.9]]) { c.strokeStyle = `rgba(255,${w < 0.1 ? 240 : 206},${w < 0.1 ? 170 : 84},${a * (0.45 + 0.55 * e.glow)})`; c.lineWidth = C * w * (0.5 + 0.9 * e.glow); c.stroke(); } }
      { const k = e.calm ? 0.5 : 0.5 + 0.5 * Math.sin(e.t * 1.1); trace(c, ring(0.2 + 0.1 * k, -0.46)); c.strokeStyle = `rgba(255,236,206,${0.35 + 0.25 * (1 - k)})`; c.lineWidth = Math.max(1, C * 0.07); c.stroke(); }
      if (!e.calm) for (let i = 0; i < 16; i++) { const a = Math.pow(Math.max(0, Math.sin(e.t * 1.2 + i * 2.1)), 6); if (a < 0.03) continue; const f = (i * 0.618 % 1) * 4, w = HB + 0.95 + 0.35 * Math.sin(i * 5), u = ((f % 1) * 2 - 1) * (w - 1.6), q = f < 1 ? [u, w] : f < 2 ? [w, u] : f < 3 ? [-w, u] : [u, -w], p = P(q[0], q[1], -0.46); c.fillStyle = `rgba(255,244,222,${0.85 * a})`; c.beginPath(); c.ellipse(p[0], p[1], C * 0.17 * a, C * 0.05 * a, 0, 0, TAU); c.fill(); } c.restore();
    }
    function ground(e) { // the falls and the river never stop
      const c = e.ctx, C = A.C, F = FALL, m = onY(F.y + 0.01), t = e.calm ? 0 : e.t; c.save(); c.translate(e.ox, e.oy); c.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const k = e.calm ? (i + 0.5) / 7 : (t * (0.5 + (i % 3) * 0.09) + i * 0.37) % 1, x = lerp(F.x0 + 0.2, F.x1 - 0.2, (i * 0.61) % 1), z = F.z * (1 - k), L = 0.42, a = m(x, Math.min(F.z, z + L)), b = m(x, Math.max(0.1, z)); line(c, a, b, `rgba(255,232,208,${0.6 * Math.sin(Math.min(1, k * 1.1) * Math.PI)})`, C * (i % 2 ? 0.14 : 0.08)); }
      const along = k => { const f = k * (RIVER.length - 1), i = Math.min(RIVER.length - 2, Math.floor(f)), q = f - i; return [lerp(RIVER[i][0], RIVER[i + 1][0], q), lerp(RIVER[i][1], RIVER[i + 1][1], q)]; };
      for (let i = 0; i < 12; i++) { const k = e.calm ? (i + 0.5) / 12 : (t * 0.05 + i / 12) % 1, q = along(k), p = P(q[0] + Math.sin(i * 2.4) * 0.2, q[1], 0.01); c.strokeStyle = `rgba(255,230,200,${0.65 * Math.min(1, Math.sin(k * Math.PI) * 4)})`; c.lineWidth = Math.max(1, C * 0.045); c.beginPath(); c.moveTo(p[0] - C * 0.16, p[1]); c.quadraticCurveTo(p[0] - C * 0.04, p[1] - C * 0.07, p[0] + C * 0.06, p[1]); c.quadraticCurveTo(p[0] + C * 0.12, p[1] + C * 0.04, p[0] + C * 0.2, p[1]); c.stroke(); }
      for (let i = 0; i < 4; i++) { const k = e.calm ? 0.2 + i * 0.22 : (t * 0.035 + i * 0.26) % 1, q = along(k), p = P(q[0] + (i % 2 ? 0.14 : -0.14), q[1], 0.03), z = C * 0.13 * clamp(Math.min(k * 16, (1 - k) * 30), 0, 1), b = e.calm ? 0 : Math.sin(t * 2 + i) * C * 0.015; c.fillStyle = 'rgba(96,48,32,.35)'; c.beginPath(); c.ellipse(p[0], p[1] + z * 0.35, z * 1.15, z * 0.6, 0, 0, TAU); c.fill(); rr(c, p[0] - z, p[1] - z * 1.1 + b, z * 2, z * 1.5, z * 0.5); c.fillStyle = i % 2 ? '#FFD0DD' : '#FFFDF6'; c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(p[0], p[1] - z * 0.75 + b, z * 0.8, z * 0.32, 0, 0, TAU); c.fill(); }
      for (let i = 0; i < 6; i++) { const k = e.calm ? 0.5 : (t * 0.9 + i * 0.37) % 1, p = P(lerp(F.x0, F.x1, i / 5), F.y + 0.12, 0.06); c.fillStyle = `rgba(255,236,208,${0.9 * (1 - k * 0.7)})`; c.beginPath(); c.ellipse(p[0], p[1] - k * C * 0.07, C * (0.09 + 0.09 * k), C * (0.06 + 0.05 * k), 0, 0, TAU); c.fill(); }
      for (let i = 0; i < 3; i++) { const k = e.calm ? 0.4 : (t * 0.8 + i / 3) % 1, p = P(-0.3 + i * 0.3, 5.72, -0.46); c.fillStyle = `rgba(255,236,208,${0.85 * (1 - k)})`; c.beginPath(); c.ellipse(p[0], p[1], C * (0.1 + 0.16 * k), C * (0.05 + 0.08 * k), 0, 0, TAU); c.fill(); }
      c.restore();
    }
    function over(e) { // sugar rush: one small butterfly for every stack, and drifting golden sugar
      if (e.glow < 0.02) return; const c = e.ctx, C = A.C, n = Math.round(e.glow * ((TW.DATA.starfall && TW.DATA.starfall.glowMax) || 10)); c.save(); c.translate(e.ox, e.oy);
      for (let i = 0; i < n; i++) { const a = i / Math.max(1, n) * TAU + (e.calm ? 0 : e.t * 0.22), w = e.calm ? 0 : Math.sin(e.t * 2 + i * 1.7) * 0.2, p = P(Math.cos(a) * (5.1 + w), Math.sin(a) * (5.1 + w), 0.75 + (e.calm ? 0 : Math.sin(e.t * 1.6 + i) * 0.25)); c.save(); c.translate(p[0], p[1]); c.rotate(Math.sin(a) * 0.5); butterfly(c, Math.max(6, C * 0.19), e.calm ? 0.9 : 0.35 + 0.65 * Math.abs(Math.sin(e.t * 9 + i))); c.restore(); } c.restore();
      if (!e.calm && Math.random() < e.dt * 16 * e.glow) e.emit('spark', e.ox + rnd(-8, 8) * C, e.oy + rnd(-3, 4) * C, { vx: rnd(-8, 8), vy: rnd(-34, -14), life: rnd(0.9, 1.6), size: rnd(2.5, 5) * e.U(), col: '#FFE27A', rot: rnd(0, 6), vr: 2 });
    }
    function cocoaTree(g, v) { // pods grow straight from the trunk, as they really do
      const u = A.C, w = u * 0.2; g.lineCap = 'round'; for (const [c, k, d] of [['#8A5A40', 1, 0], ['#B98560', 0.4, -0.22]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(d * w, 0); g.quadraticCurveTo(d * w + u * 0.05, -u * 0.6, d * w, -u * 1.15); g.stroke(); }
      const top = -u * 1.3, c = v ? '#4DB06A' : '#389A62'; for (const [a, L] of [[2.75, 0.95], [0.4, 0.95], [2.2, 0.72], [0.95, 0.72]]) leafAt(g, 0, top + u * 0.12, u * L, a, u * 0.2, mix(c, '#1F6F5C', 0.25));
      for (const q of [[-0.42, -0.1, 0.4], [0.42, -0.06, 0.4], [0, -0.22, 0.52]]) { const x = q[0] * u, y = top + q[1] * u, R = q[2] * u, G = g.createRadialGradient(x - R * 0.4, y - R * 0.5, R * 0.05, x, y, R); G.addColorStop(0, mix(c, '#E9FF9A', 0.5)); G.addColorStop(0.6, c); G.addColorStop(1, mix(c, '#1F6F5C', 0.3)); g.fillStyle = G; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); }
      for (const [x, y, a] of [[-0.5, -0.2, 2.6], [-0.1, -0.5, -2.2], [0.3, -0.4, -0.7], [0.45, 0.0, 0.5], [-0.15, 0.0, 2.2], [0.1, -0.1, 0.9]]) leafAt(g, x * u, top + y * u, u * 0.4, a, u * 0.12, mix(c, '#C9F27A', 0.35));
      const pods = v ? [[-0.1, -1.0, 1.95, '#F6C445'], [0.12, -0.92, 1.2, POD], [-0.06, -0.55, 2.1, '#E2603F']] : [[-0.12, -0.95, 2.0, POD], [0.1, -1.05, 1.05, '#E2603F'], [0.08, -0.55, 1.1, '#F6C445'], [-0.4, -1.12, 1.7, '#F6C445']]; for (const p of pods) podAt(g, p[0] * u, p[1] * u, u * 0.46, p[2], p[3]);
    }

    return {
      build, bench, goods, folk, live, sky, land, under, ground, over, butterfly, flies: true, plants: [g => cocoaTree(g, 0), g => cocoaTree(g, 1)],
      sprites(art, e) { const gs = art.gs * 0.92, C = A.C; art.emptyBox = atScale(C * gs, () => sprite(A.C * 0.95, A.C * 1.1, A.C * 0.95, A.C * 0.85, g => sweetBox(g, -0.43, -0.37, 0, 0.86, 0.78, 0.24, 2, 2, false, 0.175))); void e; },
      pile: { cocoa: [1.5, -0.35], choc: [-1.25, 1.35], bonbon: [1.4, -1.3], box: [1.55, -0.95] },
      man: { cocoa: [0.85, 1.75], choc: [0.95, 1.82], bonbon: [0.9, 1.85], box: [0.95, 1.88] },
      stack: { cocoa: [0.3, 1.15], choc: [0.23, 1.1], bonbon: [0.46, 1.15], box: [0.42, 1.25] },
      plantsAt: { cocoa: [[-1.6, -1.45, 1.1, 0], [-1.75, -0.35, 1.0, 1], [-1.55, 0.85, 0.95, 0], [-0.7, -1.8, 1.0, 1], [-1.2, 1.65, 0.75, 1], [1.8, 0.2, 0.6, 0], [0.5, -1.85, 0.8, 0]] },
      pal: { open: '#FFF5DE', top: '#FFF7E2', lock: ['#8CCB68', '#CDEB92', '#D6AE7C', '#F0D6A4', '#B98658', '#3FA364', '#E9DCC4'], rail: ['#F6C35B', '#FFE6A6'], bed: '#FFF6E0', cloud: ['#FFFFFF', '#E6F7EE'], veil: '#DDF5C9', mist: '#E2F5CC', rays: 0.6, bob: 0, sky: 0.4, chip: 0.5 }
    };
  };
})();
