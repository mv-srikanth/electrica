/* Electrica · Anatomy of a transformer
   A 2 kVA, 230 / 115 V, 50 Hz single-phase core-type transformer, air cooled, Class F.
   One unit = 10 mm, y is up, the front is +z. Core: 60 x 60 mm limbs, window 64 x 130 mm.
   Every turn is drawn: 200 on the primary, 100 on the secondary (1.15 V a turn, 1.51 T peak in the core).
   The two windings sit on separate limbs so they can be seen; a practical one puts half of each on both. */
(function () {
  'use strict';
  const { TAU, sm, lp } = Anatomy.math, ui = Anatomy.ui, $ = (s) => document.querySelector(s);

  /* ================================================================ the transformer in numbers */
  const E2 = 115, I2N = 2000 / 115, PC = 24, PCU = 64, R2 = PCU / (I2N * I2N), X2 = R2 * 1.095, I0 = 0.35;
  /* exact terminal voltage: E2² = (V cos φ + I R)² + (V sin φ + I X)² */
  function onLoad(x, pf, lead) {
    const s = Math.sqrt(1 - pf * pf) * (lead ? -1 : 1), I = x * I2N, b = I * (R2 * pf + X2 * s), c = I * I * (R2 * R2 + X2 * X2) - E2 * E2, V = -b + Math.sqrt(b * b - c), P = V * I * pf;
    return { x, I, V, P, reg: (E2 - V) / E2, cu: PCU * x * x, eff: P / (P + PC + PCU * x * x) || 0, I1: Math.hypot(I / 2 + I0 * 0.3, I0) };
  }
  Anatomy.numbers = { onLoad };
  let run = onLoad(1, 1, 0), pf = [1, 0], wt = 0;

  function build(K) {
    const { S, T, add, layer, group } = K, { path, poly, roundRect, extrude, rod, tube, merge, stand, bolt } = S, M = K.materials, kit = Anatomy.kit(K), { each, cut, signPair } = kit;
    const LX = 6.2, YK = 9.5, HW = 6.5;                      /* limb centres, yoke centres, half window height */

    /* ---- core: U-shaped and I-shaped sheets, laid alternately so the joints overlap ---- */
    const U = (up) => { const s = up ? -1 : 1; return poly([[-9.2, HW * s], [-9.2, -12.5 * s], [9.2, -12.5 * s], [9.2, HW * s], [3.2, HW * s], [3.2, -HW * s], [-3.2, -HW * s], [-3.2, HW * s]].map(([x, y]) => [x, y]), [-7.9, 7.9].map((x) => S.hole(0.33, x, -YK * s))); };
    const I = (up) => poly([[-9.2, 12.5], [-9.2, HW + 0.03], [9.2, HW + 0.03], [9.2, 12.5]].map(([x, y]) => [x, up ? -y : y]), [-7.9, 7.9].map((x) => S.hole(0.33, x, up ? -YK : YK)));
    M.coreF = () => K.metal('#8d99a6', 0.4); M.coreS = () => K.metal('#98a3af', 0.36, { map: kit.stripes('#59626c', '#ffffff', 5) });
    const lams = [];
    {
      const A = layer('coreU', cut('steel', -1)); add(A, extrude(U(), -3, 2.1), ['coreF', 'coreS']);
      const B = layer('coreI', Object.assign({ ex: [0, 30, 0] }, cut('steel', -1))); add(B, extrude(I(), -3, 2.1), ['coreF', 'coreS']);
      const L = layer('lams', cut('steel', -1)), g1 = [extrude(U(), -0.07, 0.07), extrude(I(), -0.07, 0.07)], g2 = [extrude(U(1), -0.07, 0.07), extrude(I(1), -0.07, 0.07)];
      for (let i = 0; i < 6; i++) { const g = group(L); (i % 2 ? g2 : g1).forEach((q) => add(L, q, 'coreF', { to: g })); lams.push(g); }
    }

    /* ---- windings: each turn is a wire bent round a square former ---- */
    function turns(half, rc, r, ys) {
      const P = []; for (let c = 0; c < 4; c++) { const a0 = (c * Math.PI) / 2, cx = (half - rc) * Math.sign(Math.cos(a0 + 0.785)), cz = (half - rc) * Math.sign(Math.sin(a0 + 0.785)); for (let i = 0; i <= 5; i++) { const a = a0 + (i / 5) * (Math.PI / 2); P.push([cx, cz, Math.cos(a), Math.sin(a)]); } }
      const n = P.length, m = 6, pos = [], nor = [], idx = [];
      ys.forEach((y, k) => { const b0 = k * n * m; P.forEach(([cx, cz, nx, nz], j) => { for (let q = 0; q < m; q++) { const t = (q / m) * TAU, c = Math.cos(t), s = Math.sin(t); pos.push(cx + nx * (rc + c * r), y + s * r, cz + nz * (rc + c * r)); nor.push(nx * c, s, nz * c); const j2 = (j + 1) % n, q2 = (q + 1) % m, a = b0 + j * m + q, b = b0 + j2 * m + q, d = b0 + j * m + q2, e = b0 + j2 * m + q2; idx.push(a, d, b, b, d, e); } }); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
    }
    const span = (n, d) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * d), frameS = (o, i, r) => { const s = roundRect(o * 2, o * 2, r + (o - i), 0, 0); s.holes.push(roundRect(i * 2, i * 2, r, 0, 0)); return s; };
    [['P', -LX, 'enamel', 0.112, [50, 50, 50, 50], 0.236], ['S', LX, 'enamelD', 0.16, [34, 33, 33], 0.345]].forEach(([n, x, mk, r, layers, pitch]) => {
      const s = Math.sign(x), W = layer('w' + n, Object.assign({ ex: [s * 10, 17, 0] }, cut(n === 'P' ? 'copper' : 'copperD'))), B = layer('bob' + n, Object.assign({ ex: [0, 17, 0] }, cut('paper')));
      const g = []; layers.forEach((k, i) => { const q = turns(3.42 + r + i * (2 * r + 0.045), 0.5 + i * r * 1.6, r, span(k, pitch)); q.translate(x, 0, 0); g.push(q); });
      g.forEach((q) => add(W, q, mk, { line: false }));
      const mv = (q) => { q.translate(x, 0, 0); return q; };
      add(B, mv(stand(extrude(frameS(3.4, 3.12, 0.4), -6.35, 6.35))), 'press2'); [-6.35, 6.13].forEach((y) => add(B, mv(stand(extrude(frameS(5.05, 3.12, 0.4), y, y + 0.22))), 'press2'));
      /* paper between layers, and an outer wrap at each end */
      const Q = layer('wrap' + n, Object.assign({ ex: [s * 10, 17, 0] }, cut('paper'))), o = 3.42 + layers.length * (2 * r + 0.045);
      [[-6.1, -5.2], [5.2, 6.1]].forEach(([a, b]) => add(Q, mv(stand(extrude(frameS(o + 0.06, o - 0.01, 0.9), a, b))), 'cord'));
    });

    /* ---- clamps, insulated bolts, feet ---- */
    [['clampT', 1, 38], ['clampB', -1, -9]].forEach(([n, s, off]) => {
      const L = layer(n, Object.assign({ ex: [0, off, 0] }, cut('paint')));
      [1, -1].forEach((f) => {
        const pr = poly([[f * 3.35, s * 7.4], [f * 3.35, s * 12.9], [f * 5.6, s * 12.9], [f * 5.6, s * 12.5], [f * 3.75, s * 12.5], [f * 3.75, s * 7.4]]);
        const g = extrude(pr, -9.8, 9.8); g.rotateY(Math.PI / 2); add(L, g, 'paint');
        const b = []; [-7.9, 7.9].forEach((x) => b.push(...bolt(x, s * YK, f * 3.75, f, 0.48)));
        add(L, merge(b), 'zinc'); add(L, merge([-7.9, 7.9].map((x) => rod(0.62, Math.min(f * 3.02, f * 3.35), Math.max(f * 3.02, f * 3.35), x, s * YK, 28))), 'press2');
      });
      add(L, merge([-7.9, 7.9].map((x) => rod(0.27, -3.75, 3.75, x, s * YK, 18))), 'zinc');
      if (s < 0) [-8.2, 8.2].forEach((x) => { const q = roundRect(3, 13.4, 0.3, x, 0); [4.9 + 0.9, -5.8].forEach((z) => q.holes.push(S.hole(0.45, x, z))); add(L, stand(extrude(q, -13.35, -12.9, { bev: 0.06 })), 'paint'); });
    });

    /* ---- terminal strip and leads ---- */
    {
      const L = layer('term', { ex: [0, 38, 0] });
      add(L, stand(extrude(roundRect(15.4, 2.1, 0.25, 0, -4.6), 12.95, 13.75, { bev: 0.08 })), 'board');
      M.tname = kit.flatTx(1540, 210, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1c1a17'; g.font = '700 92px "Public Sans", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('230 V', 385, h * 0.52); g.fillText('115 V', w - 385, h * 0.52); });
      const p = new T.PlaneGeometry(15.4, 2.1); p.rotateX(-Math.PI / 2); p.translate(0, 13.77, 4.6); add(L, p, 'tname', { line: false, shadow: false });
      const xs = [-6.6, -1.2, 1.2, 6.6], st = [];
      xs.forEach((x) => { st.push(stand(rod(0.2, 13.75, 15.1, x, -4.6, 18)), stand(extrude(poly(each(6, (i, a) => [x + 0.45 * Math.cos(a), -4.6 + 0.45 * Math.sin(a)])), 13.75, 14.05)), stand(rod(0.5, 14.3, 14.42, x, -4.6, 24)), stand(extrude(poly(each(6, (i, a) => [x + 0.42 * Math.cos(a), -4.6 + 0.42 * Math.sin(a)])), 14.42, 14.72))); });
      add(L, merge(st), 'brass');
      const D = layer('leads', { ex: [0, 17, 0] });
      [[-6.6, -9.3, 'enamel', 0.12], [-1.2, -3, 'enamel', 0.12], [1.2, 3, 'enamelD', 0.17], [6.6, 9.3, 'enamelD', 0.17]].forEach(([x, x0, m, r]) => add(D, tube([[x0, 5.6, 4.5], [x0, 6.6, 5.1], [x0 * 0.7 + x * 0.3, 9.6, 5.9], [x, 12.4, 6.1], [x, 14.1, 5.9], [x, 14.36, 5.0]], r, 50, 8), m, { line: false }));
    }

    /* ---- flux in the core, and the leakage round each winding ---- */
    M.leakM = () => new T.MeshBasicMaterial({ color: K.lin('#7a4fa3'), toneMapped: false });
    const FX = layer('flux', { hidden: true, top: true }), LK = layer('leak', { hidden: true, top: true }), flows = [], leaks = [];
    const loopR = (x0, x1, y0, y1, r, z) => { const c = [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]], p = []; c.forEach(([x, y, q]) => { for (let i = 0; i <= 8; i++) { const a = ((q + i / 8) * Math.PI) / 2; p.push([x + r * Math.cos(a), y + r * Math.sin(a), z]); } }); p.push(p[0].slice()); return p.reverse(); };
    [-2.2, -1.1, 0, 1.1, 2.2].forEach((d) => flows.push(K.flow(FX, loopR(-LX - d, LX + d, -YK - d, YK + d, 1.6 + Math.max(0, d) * 0.6, 3.2), 8, 1.9, '#0b6e69', 'flux', 0.75)));
    [0, 1, 2].forEach((i) => { const e = i * 0.8; leaks.push(K.flow(LK, loopR(-11.6 - e, -7.4 + i * 0.5, -7 - e * 0.7, 7 + e * 0.7, 1.7, 3.4).reverse(), 4, 1.5, '#7a4fa3', 'leakM', 0.6)); leaks.push(K.flow(LK, loopR(7.4 - i * 0.5, 11.6 + e, -7 - e * 0.7, 7 + e * 0.7, 1.7, 3.4), 4, 1.5, '#7a4fa3', 'leakM', 0.6)); });

    /* ---- current signs on the cut faces ---- */
    const SG = layer('signs', { hidden: true, top: true }), signs = [];
    [[-LX, 1], [LX, 2]].forEach(([x, w]) => [-1, 1].forEach((sd) => [-4, 0, 4].forEach((y) => { const p = signPair(SG, 0.78); p.g.position.set(x + sd * 3.95, y, 0.2); p.w = w; p.sd = -sd; signs.push(p); })));

    /* ================================================================ parts and states */
    const parts = {
      core: { L: ['coreU', 'coreI', 'lams'], lab: [['coreU', [-9.2, -9, 1], 'Core', 'L']] },
      yoke: { L: ['coreI'], lab: [['coreI', [7, 12.5, 0], 'Top yoke', 'R']] },
      primary: { L: ['wP', 'wrapP'], lab: [['wP', [-10.6, 2, 2], 'Primary, 200 turns', 'L']] },
      secondary: { L: ['wS', 'wrapS'], lab: [['wS', [10.6, 2, 2], 'Secondary, 100 turns', 'R']] },
      windings: { L: ['wP', 'wrapP', 'wS', 'wrapS'], lab: [['wP', [-10.6, 2, 2], 'Primary', 'L'], ['wS', [10.6, 2, 2], 'Secondary', 'R']] },
      bobbins: { L: ['bobP', 'bobS'], lab: [['bobP', [-11.2, 6.25, 3], 'Bobbin', 'L']] },
      clamps: { L: ['clampT', 'clampB'], lab: [['clampT', [9, 12.9, 5], 'Clamp', 'R'], ['clampB', [9, -12.9, 5], 'Clamp and feet', 'R']] },
      terminals: { L: ['term', 'leads'], lab: [['term', [6.6, 15, 4.6], 'Terminals', 'R']] },
    };
    const lz = (i) => () => lams[i].position.z, atL = (x, y, i) => () => [x, y, lams[i].position.z];
    const G = { flux: 0.0 }, states = [
      { e: 0, az: 30, el: 20, H: 42, W: 36, at: [0, 0.5, 0], lab: [] },
      { e: 1, B: { lams: 0 }, az: 30, el: 17, H: 96, W: 74, at: [0, 14, 0],
        lab: [['term', [6.6, 15, 4.6], 'Terminals', 'R'], ['clampT', [-9.6, 12.9, 5], 'Top clamp', 'L'], ['coreI', [9.2, 9.5, 2], 'Top yoke', 'R'], ['wP', [-11, 0, 2], 'Primary', 'L'], ['wS', [10.8, 0, 2], 'Secondary', 'R'], ['bobP', [-8, -6.2, 5], 'Bobbin', 'L'], ['coreU', [9.2, -2, 2], 'Core limb', 'R'], ['clampB', [-9.6, -12.9, 5], 'Clamp and feet', 'L']] },
      { e: 1, F: ['core'], rest: 0.02, pos: { coreI: [0, 0, 0] }, k: { lam: 1 }, az: 38, el: 18, H: 44, W: 50, at: [0, 0, 4],
        lab: [['lams', atL(7, 9.5, 5), 'U-shaped sheet', 'R'], ['lams', atL(4, -9.5, 5), 'I-shaped sheet', 'R'], ['lams', atL(-7, -6.5, 5), 'Joint', 'L'], ['lams', atL(-7, 0, 5), 'Limb', 'L'], ['lams', atL(-7.9, 9.5, 5), 'Bolt hole', 'L']] },
      { e: 0, F: ['clamps', 'core'], rest: 0.03, B: { coreU: 1, coreI: 1, lams: 1 }, pos: { clampT: [0, 0, 0], clampB: [0, 0, 0] }, az: 34, el: 14, H: 42, W: 44, at: [0, 0, 0],
        lab: [['clampT', [9, 11, 3.75], 'Steel clamp', 'R'], ['clampT', [-7.9, 9.5, 4.3], 'Insulated bolt', 'L'], ['clampB', [-8.2, -12.95, 6], 'Foot', 'L'], ['coreU', [6.2, -2, 3], 'Limb', 'R'], ['coreU', [0, -9.5, 3], 'Bottom yoke', 'R']] },
      { e: 1, F: ['primary'], rest: 0.03, B: { bobP: 1 }, pos: { wP: [0, 0, 0], wrapP: [0, 0, 0], bobP: [0, 0, 0], wS: [0, 0, 0], wrapS: [0, 0, 0], bobS: [0, 0, 0], coreI: [0, 0, 0], leads: [0, 0, 0], clampT: [0, 0, 0], clampB: [0, 0, 0], term: [0, 0, 0] }, az: 28, el: 20, H: 21, W: 24, at: [-LX, 0, 0],
        lab: [['wP', [-LX, 2, 4.4], '50 turns in this layer', 'R'], ['wrapP', [-LX - 2, 5.6, 4.5], 'End wrap', 'L'], ['bobP', [-LX + 4.6, -6.2, 4.9], 'Bobbin', 'R'], ['wP', [-10.5, -2, 3], 'Enamelled wire', 'L']] },
      { e: 1, F: ['secondary'], rest: 0.03, B: { bobS: 1 }, pos: { wP: [0, 0, 0], wrapP: [0, 0, 0], bobP: [0, 0, 0], wS: [0, 0, 0], wrapS: [0, 0, 0], bobS: [0, 0, 0], coreI: [0, 0, 0], leads: [0, 0, 0], clampT: [0, 0, 0], clampB: [0, 0, 0], term: [0, 0, 0] }, az: 26, el: 20, H: 21, W: 24, at: [LX, 0, 0],
        lab: [['wS', [LX, 2, 4.5], '34 turns in this layer', 'R'], ['wS', [LX - 4.4, -2, 3], 'Thicker wire', 'L'], ['bobS', [LX + 4.6, -6.2, 4.9], 'Bobbin', 'R'], ['wrapS', [LX - 2, 5.6, 4.6], 'End wrap', 'L']] },
      { e: 0, F: ['core', 'flux'], rest: 0.06, B: { coreU: 0.5, coreI: 0.5, lams: 0.5, wP: 0.35, wS: 0.35, bobP: 0.12, bobS: 0.12, flux: 1, clampT: 0.03, clampB: 0.03 }, az: 8, el: 6, H: 34, W: 37, at: [0, 0, 0],
        lab: [['wP', [-10.4, -3, 3], 'Primary', 'L'], ['wS', [10.4, -3, 3], 'Secondary', 'R'], ['flux', [0, YK + 2.2, 3.2], 'Mutual flux', 'R', 0.12]] },
      { e: 0, k: { cut: 1 }, B: { flux: 1, leak: 1, signs: 1, leads: 0, term: 0.1, clampT: 0.12, clampB: 0.12, coreU: 0.55, coreI: 0.55, lams: 0, wrapP: 0.6, wrapS: 0.6 }, az: 6, el: 5, H: 36, W: 50, at: [0, 0, 0],
        lab: [['wP', [-10, 2, 0], 'Primary', 'L'], ['wS', [10, 2, 0], 'Secondary', 'R'], ['leak', [-13.2, -4, 3.4], 'Leakage flux', 'L', 0.76], ['flux', [0, YK + 2.2, 3.2], 'Mutual flux', 'R', 0.12]] },
      { e: 0, k: { cut: 1 }, B: { leads: 0 }, az: 24, el: 16, H: 38, W: 41, at: [0, 0, 0],
        lab: [['coreU', [-LX, -1, 0], 'Core limb', 'L'], ['wP', [-10.1, 2.4, 0], 'Primary turns', 'L'], ['wS', [10.1, 2.4, 0], 'Secondary turns', 'R'], ['bobS', [LX + 3.3, -5, 0], 'Bobbin', 'R'], ['coreI', [0, YK, 0], 'Yoke', 'R'], ['clampB', [9, -12.9, -5], 'Clamp', 'R']] },
    ];
    const FLUX = 6, LOAD = 7;

    function tick(dt, info) {
      const X = info.X; wt += TAU * info.rev * dt; info.wt = wt;
      const phi = Math.sin(wt), a = Math.abs(phi), sgn = phi < 0 ? -1 : 1, i2 = Math.cos(wt - Math.acos(pf[0]) * (pf[1] ? -1 : 1));
      lams.forEach((g, i) => { g.position.z = 2.18 + i * 0.146 + (X.lam || 0) * (i + 1) * 1.9; });
      K.LY.lams.userData.lm.visible = (X.lam || 0) > 0.03;
      flows.forEach((f, i) => f.move(-Math.cos(wt) * 9 + i * 1.3, sgn, 0.25 + 0.95 * a));
      FX.userData.extra.forEach((m) => { m.linewidth = 0.6 + 2 * a; });
      const load = run.x, li = Math.abs(i2) * load;
      leaks.forEach((f, i) => f.move(Math.sin(wt) * 5 + i, i2 < 0 ? -1 : 1, li < 0.03 ? 0 : 0.3 + li)); LK.userData.extra.forEach((m) => { m.linewidth = 0.2 + 1.9 * li; });
      signs.forEach((p) => p.show(p.sd * i2 * Math.max(p.w === 1 ? 0.05 : 0, Math.min(1.2, load))));
      waves.move((wt * 360) / TAU);
    }
    const sg = (x) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(0);
    function hud(i, info) {
      if (i === 0) return '230 V in, 115 V out';
      if (i === FLUX) return `Primary ${sg(325 * Math.cos(wt))} V · flux ${(5.18 * Math.sin(wt)).toFixed(1).replace('-', '−')} mWb`;
      if (i === LOAD) return `${run.I1.toFixed(1)} A in · ${run.I.toFixed(1)} A out`;
      return '';
    }
    return { states, parts, tick, hud };
  }

  /* ================================================================ charts and buttons */
  const waves = ui.waves('#wave', [{ name: 'V₁ 230 V', color: '#c4590f' }, { name: 'V₂ 115 V', color: '#6b2412', amp: 0.5 }, { name: 'Flux', color: '#0b6e69', amp: 0.8, lag: 90 }]);
  const curve = ui.curve('#eff', 230, { x: [0, 125, [0, 25, 50, 75, 100, 125], '% load'], y: [80, 100, [80, 85, 90, 95, 100], 'Efficiency, %'],
    lines: () => [{ pts: Array.from({ length: 121 }, (_, i) => onLoad(0.05 + i * 0.01, pf[0], pf[1])).filter((m) => m.eff > 0.8).map((m) => [m.x * 100, m.eff * 100]) }],
    marks: () => { const m = onLoad(Math.sqrt(PC / PCU), pf[0], pf[1]); return [{ x: m.x * 100, y: m.eff * 100, text: `best ${(m.eff * 100).toFixed(1)} % at ${(m.x * 100).toFixed(0)} % load`, dy: 22, anchor: 'middle' }]; } });
  const set = () => {
    run = onLoad(+$('#load').value / 100, pf[0], pf[1]); curve.point(run.x * 100, run.eff * 100);
    ui.read('#read', [['Secondary', run.I.toFixed(1) + ' A'], ['Voltage', run.V.toFixed(1) + ' V'], ['Regulation', (run.reg * 100).toFixed(1).replace('-', '−') + ' %'], ['Copper loss', run.cu.toFixed(0) + ' W'], ['Efficiency', run.x ? (run.eff * 100).toFixed(1) + ' %' : '0 %']]);
  };
  ui.pick('#pf', (v) => { pf = [[1, 0], [0.8, 0], [0.8, 1]][+v]; curve.redraw(); set(); });
  $('#load').addEventListener('input', set);

  Anatomy.start({ speed: 34, turn: 0, cut: [[[0, 0, 1], 0]], far: 22, build });
})();
