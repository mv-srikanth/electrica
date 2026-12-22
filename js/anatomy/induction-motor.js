/* Electrica · Anatomy of an induction motor
   A 3.7 kW, 4-pole, 415 V delta, 50 Hz squirrel-cage motor in a 112M frame (TEFC, IP55).
   One unit = 10 mm. The shaft runs along z; the drive end is +z, the fan end is -z, up is +y.
   Overall sizes follow the 112M frame: shaft height 112, feet 190 x 140, shaft 28 x 60, bearings 6306.
   The air gap is drawn 1 mm wide so it can be seen; the real one is about 0.3 mm. */
(function () {
  'use strict';
  const { TAU, D2R, cl, sm, lp } = Anatomy.math, $ = (s) => document.querySelector(s);
  const PHASE = { R: '#b3261e', Y: '#c98a00', B: '#2456a6' };

  /* ================================================================ the motor in numbers
     Per-phase equivalent circuit (delta, 415 V a phase), fitted to catalogue values for this size:
     3.7 kW, 1440 rpm, 7.27 A, 88.4 %. Rotor resistance and reactance vary a little with slip (deep-bar effect). */
  const NS = 1500, WS = TAU * 25, VPH = 415, R1 = 3.5, X1 = 2.453, X2 = 15.929, XM = 188.979, RC = 5053.022, RR = 4.783, RL = 4.696, PFW = 55;
  function motor(s) {
    const r2 = (RR + (RL - RR) * Math.sqrt(s)) / s, x2 = X2 * (1 - 0.25 * Math.sqrt(s)), d2 = r2 * r2 + x2 * x2;
    const g = 1 / RC + r2 / d2, b = -1 / XM - x2 / d2, y2 = g * g + b * b;          /* magnetising branch in parallel with the rotor */
    const zr = R1 + g / y2, zi = X1 - b / y2, z2 = zr * zr + zi * zi, i1 = VPH / Math.sqrt(z2), e2 = (i1 * i1) / y2;
    const pag = (3 * e2 * r2) / d2, n = NS * (1 - s), pfw = PFW * (1 - s) * (1 - s);
    return { s, n, T: pag / WS - (s < 1 ? pfw / (WS * (1 - s)) : 0), I: i1 * Math.sqrt(3), pf: zr / Math.sqrt(z2), Pin: 3 * i1 * i1 * zr, Pout: pag * (1 - s) - pfw, cu1: 3 * i1 * i1 * R1, core: (3 * e2) / RC, cu2: s * pag, pfw };
  }
  const CURVE = Array.from({ length: 400 }, (_, i) => motor(Math.max(0.0005, 1 - i / 399))), PEAK = CURVE.reduce((a, b) => (b.T > a.T ? b : a));
  function atTorque(t) { let lo = 0.0002, hi = PEAK.s; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (motor(m).T < t) lo = m; else hi = m; } return motor(hi); }
  Anatomy.motor = { motor, atTorque, PEAK };

  let run = atTorque(24.54), dir = 1, star = 0, starK = 0, thF = 0, thR = 0, air = 0;

  /* ================================================================ geometry */
  function build(K) {
    const { S, add, layer, group } = K, { pol, hole, path, poly, disc, roundRect, extrude, turn, rod, box, ball, tube, bolt, merge, stand } = S, M = K.materials;
    const each = (n, f) => Array.from({ length: n }, (_, i) => f(i, (i * TAU) / n));

    /* ---- materials ---- */
    const stripes = (lo, hi, n) => K.canvas(8, 256, (g, w, h) => { for (let i = 0; i < n; i++) { const y = (i * h) / n; g.fillStyle = hi; g.fillRect(0, y, w, h / n); g.fillStyle = lo; g.fillRect(0, y, w, (h / n) * 0.34); } }, { repeat: [1, 1] });
    /* The scheme is chosen so neighbouring parts always differ in tone: dark slate frame against lighter shields,
       box and cowl; light stator steel against dark rotor steel; bright cage; green fan. R, Y, B mean phases only. */
    M.paint = () => K.matte('#1f4a5e', 0.42, { metalness: 0.12 });
    M.press = () => K.matte('#3b7488', 0.36, { metalness: 0.15 });
    M.steel = () => K.metal('#d0d3d6', 0.26);
    M.bright = () => K.metal('#eceef0', 0.12);
    M.zinc = () => K.metal('#c9c6ba', 0.3);
    M.lamF = () => K.metal('#d3d8dc', 0.42);
    M.rotF = () => K.metal('#6b7683', 0.45);
    M.rotS = () => K.metal('#76818e', 0.4, { map: stripes('#4c545e', '#ffffff', 4) });
    M.lamS = () => { const t = stripes('#6d7075', '#ffffff', 4); return K.metal('#d3d8dc', 0.38, { map: t }); };
    M.alu = () => K.metal('#fbfbfa', 0.3);
    M.ball = () => K.metal('#98a3ad', 0.1);
    M.brass = () => K.metal('#e0b160', 0.2);
    M.black = () => K.matte('#26262a', 0.6);
    M.fan = () => K.matte('#2f8a4e', 0.45);
    M.board = () => K.matte('#efe7d6', 0.55);
    M.paper = () => K.matte('#ecdfba', 0.8);
    M.cord = () => K.matte('#f6f1e4', 0.8);
    M.earth = () => K.matte('#4f8a3a', 0.5);
    Object.keys(PHASE).forEach((p) => { M[p] = () => K.matte(PHASE[p], 0.3, { metalness: 0.35 }); });
    M.flux = () => new K.T.MeshBasicMaterial({ color: K.lin('#0b6e69'), toneMapped: false });
    M.airM = () => new K.T.MeshBasicMaterial({ color: K.lin('#3f7fb0'), toneMapped: false });
    M.force = () => new K.T.MeshBasicMaterial({ color: K.lin('#f08a2c'), toneMapped: false });

    /* ---- frame: finned barrel, feet, lifting eye, rating plate ---- */
    const DE = 10.6, inQuiet = (d) => Math.abs(d - 90) < 27 || Math.abs(d - 270) < 31 || Math.abs(d - 180) < 13;
    {
      const L = layer('frame', { cut: true, cutCol: '#e4edf1', cutInk: '#3b6477' });
      const pts = [];
      each(40, (i, a) => {
        const d = (a / D2R + 4.5) % 360, c = d * D2R;
        [-4.5, -3].forEach((o) => pts.push(pol(9.45, c + o * D2R)));
        if (!inQuiet(d)) { const w0 = 0.17 / 9.45, w1 = 0.1 / 11; pts.push(pol(9.45, c - w0), pol(11, c - w1), pol(11, c + w1), pol(9.45, c + w0)); }
        pts.push(pol(9.45, c + 3 * D2R));
      });
      add(L, extrude(poly(pts, [hole(8.75)]), -9.3, 9.3), 'paint');
      [1, -1].forEach((s) => {
        add(L, turn([[8.75, s * 9.3], [9.95, s * 9.3], [9.95, s * DE], [8.75, s * DE]], 128), 'paint');
        each(4, (i, a) => { const q = pol(10.15, a + Math.PI / 4); add(L, rod(0.95, Math.min(s * 8.7, s * DE), Math.max(s * 8.7, s * DE), q[0], q[1], 28), 'paint'); });
      });
      /* seat for the terminal box, pad for the plate */
      const seat = [[-4.3, 10.5], ...each(13, (i) => pol(9.3, (117.5 - (i * 55) / 12) * D2R)), [4.3, 10.5]];
      add(L, extrude(poly(seat), -2, 7), 'paint');
      const pad = [[-10.3, 2.35], [-10.3, -2.35], ...each(7, (i) => pol(9.3, (194.5 - (i * 29) / 6) * D2R))];
      add(L, extrude(poly(pad), -3.4, 3.4), 'paint');
      /* feet: two rails with elongated holes 190 x 140 apart, on webs */
      [1, -1].forEach((s) => {
        const rail = roundRect(4.5, 17.8, 0.5, s * 9.25, 1), slots = [-6, 8].map((z) => { const p = new K.T.Path(); p.absarc(s * 9.3, z, 0.6, Math.PI / 2, Math.PI * 1.5, false); p.absarc(s * 9.7, z, 0.6, -Math.PI / 2, Math.PI / 2, false); return p; });
        rail.holes.push(...slots);
        const g = stand(extrude(rail, 0, 1, { bev: 0.08 })); g.translate(0, -11.2, 0); add(L, g, 'paint');
        [[4.6, 7.4], [-9.4, -6.6]].forEach(([z0, z1]) => add(L, extrude(poly([pol(9.3, (270 + s * 26) * D2R), pol(9.3, (270 + s * 52) * D2R), [s * 8.6, -10.2], [s * 7.1, -10.2]]), z0, z1), 'paint'));
      });
      const E = layer('eye', { ex: [0, 5, 0] }), ring = new K.T.TorusGeometry(1.05, 0.27, 14, 40);
      ring.translate(0, 11.35, -6); add(E, ring, 'zinc', { line: false });
      add(E, stand(rod(0.75, 9.2, 10.15, 0, 6, 28)), 'zinc');
      const N = layer('plate', { ex: [-4, 0, 0], cut: true });
      M.plateTx = () => {
        const t = K.canvas(1240, 800, (g, w, h) => {
          g.fillStyle = '#e9e7e1'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c1a17'; g.lineWidth = 5; g.strokeRect(22, 22, w - 44, h - 44);
          g.fillStyle = '#1c1a17'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '600 64px "Source Serif 4", Georgia, serif'; g.fillText('Electrica', 60, 92);
          g.textAlign = 'right'; g.font = '500 38px "JetBrains Mono", monospace'; g.fillText('3-PHASE INDUCTION MOTOR', w - 60, 94);
          const rows = [['kW', '3.7', 'V', '415 Δ', 'A', '7.27'], ['rpm', '1440', 'Hz', '50', 'cos φ', '0.80'], ['Eff', '88.4 %', 'Class', 'IE3', 'Frame', '112M'], ['Ins', 'F', 'IP', '55', 'Duty', 'S1'], ['Brg', '6306', 'Cooling', 'IC411', 'Conn', 'Δ / Y']];
          rows.forEach((r, i) => { const y = 150 + i * 122; g.lineWidth = 3; g.beginPath(); g.moveTo(22, y); g.lineTo(w - 22, y); g.stroke();
            [0, 1, 2].forEach((c) => { const x = 60 + c * 395; g.textAlign = 'left'; g.font = '400 32px "JetBrains Mono", monospace'; g.fillText(r[c * 2], x, y + 34); g.font = '600 56px "Source Serif 4", Georgia, serif'; g.fillText(r[c * 2 + 1], x, y + 85); if (c) { g.beginPath(); g.moveTo(x - 28, y); g.lineTo(x - 28, i < 4 ? y + 122 : h - 22); g.stroke(); } }); });
        });
        return new K.T.MeshStandardMaterial({ map: t, metalness: 0.45, roughness: 0.4 });
      };
      add(N, box(0.08, 3.92, 6.08, -10.36, 0, 0), 'steel');
      const face = new K.T.PlaneGeometry(6, 3.84); face.rotateY(-Math.PI / 2); face.translate(-10.415, 0, 0); add(N, face, 'plateTx', { line: false });
      [[1.7, 2.8], [-1.7, 2.8], [1.7, -2.8], [-1.7, -2.8]].forEach(([y, z]) => { const g = new K.T.SphereGeometry(0.13, 12, 8); g.translate(-10.42, y, z); add(N, g, 'bright', { line: false }); });
    }

    /* ---- terminal box: studs, links, leads, lid ---- */
    const ZC = [0.8, 2.5, 4.2], XF = -0.85, XB = 0.85, links = [];
    {
      const B = layer('tbox', { ex: [0, 3, 0], cut: true, hatch: -1, cutCol: '#e4edf1', cutInk: '#3b6477' });
      const ring = roundRect(8.6, 9, 0.7, 0, -2.5); ring.holes.push(roundRect(7.8, 8.2, 0.4, 0, -2.5));
      add(B, stand(extrude(ring, 10.6, 14.2)), 'press'); add(B, stand(extrude(roundRect(8.6, 9, 0.7, 0, -2.5), 10.5, 10.9)), 'press');
      const gl = (r, x0, x1, hex) => { const g = hex ? extrude(poly(each(6, (i, a) => pol(r, a))), x0, x1, { bev: 0.06 }) : rod(r, x0, x1, 0, 0, 32); g.rotateY(-Math.PI / 2); g.translate(0, 12.4, 2.5); return g; };
      add(B, gl(1.25, 4.3, 5.1, 1), 'brass'); add(B, gl(1.0, 5.1, 5.5), 'brass'); add(B, gl(1.15, 5.5, 6.3, 1), 'brass');
      const C = layer('cable', { ex: [0, 3, 0], cut: true, cutCol: '#d9d9d9', cutInk: '#444' });
      add(C, tube([[-3.6, 12.4, 2.5], [-6.6, 12.4, 2.5], [-8.4, 12.32, 2.3], [-10.2, 11.9, 1.6], [-11.6, 11.2, 0.4]], 0.72, 40, 18), 'black');
      const D = layer('lid', { ex: [0, 9, 0], cut: true, cutCol: '#e4edf1', cutInk: '#3b6477' });
      add(D, stand(extrude(roundRect(8.5, 8.9, 0.7, 0, -2.5), 14.2, 14.35)), 'black'); add(D, stand(extrude(roundRect(8.8, 9.2, 0.8, 0, -2.5), 14.35, 15.05, { bev: 0.18 })), 'press');
      [[-3.7, -1.35], [3.7, -1.35], [-3.7, 6.35], [3.7, 6.35]].forEach(([x, z]) => { add(D, stand(rod(0.32, 15.05, 15.25, x, -z, 24)), 'zinc'); add(D, box(0.46, 0.04, 0.1, x, 15.26, z), 'black', { line: false }); });
      const P = layer('board', { ex: [0, 3, 0] });
      add(P, stand(extrude(roundRect(5.4, 5.9, 0.3, 0, -2.5), 11.1, 11.9, { bev: 0.08 })), 'board');
      M.names = () => {
        const t = K.canvas(1080, 1180, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1c1a17'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 116px "Public Sans", Arial, sans-serif';
          ZC.forEach((z, i) => [[-2.05, 'U1V1W1'], [2.05, 'W2U2V2']].forEach(([x, n]) => { g.save(); g.translate((x / 5.4 + 0.5) * w, ((z - 0.22 - 2.5) / 5.9 + 0.5) * h); g.rotate(Math.PI / 2); g.fillText(n.slice(i * 2, i * 2 + 2), 0, 0); g.restore(); })); });
        return new K.T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false });
      };
      const nm = new K.T.PlaneGeometry(5.4, 5.9); nm.rotateX(-Math.PI / 2); nm.translate(0, 11.92, 2.5); add(P, nm, 'names', { line: false, shadow: false });
      const nut = (x, z, y, r) => stand(extrude(poly(each(6, (i, a) => { const q = pol(r, a); return [x + q[0], -z + q[1]]; })), y, y + 0.26, { bev: 0.03 }));
      const W = layer('studs', { ex: [0, 3, 0] });
      ZC.forEach((z) => [XF, XB].forEach((x) => { add(W, stand(rod(0.2, 11.9, 13.1, x, -z, 20)), 'brass'); add(W, nut(x, z, 11.9, 0.42), 'brass'); add(W, nut(x, z, 12.5, 0.42), 'brass'); }));
      const Q = layer('links', { ex: [0, 3, 0] });
      ZC.forEach(() => { const g = group(Q), s = roundRect(2.55, 0.72, 0.36, 0, 0); s.holes.push(hole(0.21, 0.85, 0), hole(0.21, -0.85, 0)); add(Q, stand(extrude(s, -0.07, 0.07)), 'brass', { to: g }); links.push(g); });
      /* supply leads L1 L2 L3 onto the front studs, motor leads up from the winding, green earth */
      const A = layer('leads', { ex: [0, 3, 0], cut: true, cutCol: '#e0b28a', cutInk: '#8a4a1c' });
      ['R', 'Y', 'B'].forEach((p, i) => {
        const z = ZC[i], z0 = 2.5 + (i - 1) * 0.42;
        add(A, tube([[-3.9, 12.4, z0], [-3.4, 12.5, z0 + 0.1], [-2.9, 12.9, lp(z0, z + 0.5, 0.75)], [-2.2, 13.05, z + 0.5], [-1.5, 12.95, z + 0.36], [-1.0, 12.88, z + 0.08]], 0.16, 40, 10), p, { line: false });
        add(A, stand(rod(0.36, 12.82, 12.94, XF, -z, 24)), 'zinc');
        [XF, XB].forEach((x, r) => add(A, tube([[x + (r ? 1 : -1) * 2.15, 10.9, z + 0.62], [x + (r ? 1 : -1) * 2.2, 11.8, z + 0.6], [x + (r ? 1 : -1) * 1.7, 12.3, z + 0.55], [x + (r ? 1 : -1) * 0.9, 12.32, z + 0.45], [x + (r ? 1 : -1) * 0.2, 12.28, z + 0.15]], 0.12, 26, 8), r ? ['B', 'R', 'Y'][i] : p, { line: false }));
      });
      add(A, tube([[-3.9, 12.1, 2.9], [-3.4, 11.9, 4.4], [-2.6, 11.7, 5.95], [0, 11.5, 6.1], [2.4, 11.5, 6.05], [3.25, 11.5, 5.6]], 0.16, 48, 8), 'earth', { line: false }); add(A, stand(rod(0.36, 10.9, 11.62, 3.3, -5.45, 20)), 'brass');
    }

    /* ---- stator core: 36 semi-closed slots ---- */
    const RB = 5.5, SLOT = 10 * D2R;
    const slotXY = [[-0.11, RB], [-0.11, 5.64], [-0.25, 5.82], [-0.38, 7.05], [-0.24, 7.27], [0.24, 7.27], [0.38, 7.05], [0.25, 5.82], [0.11, 5.64], [0.11, RB]];
    const spot = (a, u, r) => [r * Math.cos(a) - u * Math.sin(a), r * Math.sin(a) + u * Math.cos(a)];
    const boreHole = () => { const p = []; for (let i = 0; i < 36; i++) { const a = i * SLOT; slotXY.forEach(([u, r]) => p.push(spot(a, u, r))); [2.6, 5, 7.4].forEach((d) => p.push(pol(RB, a + d * D2R))); } return path(p); };
    const lamShape = () => { const p = []; for (let i = 0; i < 6; i++) { const a = i * 60 * D2R + 0.35; for (let j = 0; j < 14; j++) p.push(pol(8.75, a + (3 + (j * 54) / 13) * D2R)); p.push(pol(8.5, a + 58.2 * D2R), pol(8.5, a + 61.8 * D2R)); } return poly(p, [boreHole()]); };
    const ZS = 24, lams = [];
    {
      const L = layer('core', { ex: [0, 0, ZS], cut: true, hatch: -1, cutCol: '#f4f4f2', cutInk: '#6f757c' });
      const shape = lamShape(); add(L, extrude(shape, -6.5, 5.66), ['lamF', 'lamS']);
      const G = layer('lams', { ex: [0, 0, ZS], cut: true, hatch: -1, cutCol: '#f4f4f2', cutInk: '#6f757c' }), one = extrude(shape, -0.06, 0.06);
      for (let i = 0; i < 7; i++) { const g = group(G, 0, 0, 5.72 + i * 0.12); add(G, one, 'lamF', { to: g }); lams.push(g); }
      const C = layer('cleats', { ex: [0, 0, ZS], cut: true, cutCol: '#f4f4f2', cutInk: '#6f757c' });
      for (let i = 0; i < 6; i++) { const a = (i * 60 + 60) * D2R + 0.35, g = box(0.22, 0.5, 13, 8.62, 0, 0); g.rotateZ(a); add(C, g, 'steel'); }
      const P = layer('liner', { ex: [0, 0, ZS], cut: true, cutCol: '#ecdfba', cutInk: '#c9b98a' }), inn = slotXY.slice(2, 8), out = [];
      for (let i = 0; i < 36; i++) { const a = i * SLOT, s = poly(inn.map(([u, r]) => spot(a, u, r)), [path(inn.map(([u, r]) => spot(a, u * 0.86, 6.54 + (r - 6.54) * 0.95)))]); out.push(extrude(s, -6.95, 6.95)); }
      add(P, merge(out), 'paper', { line: false });
    }

    /* ---- stator winding: 4 poles, 3 slots per pole per phase, concentric coils of 11, 9 and 7 slots ---- */
    {
      const cyl3 = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z], tier = [6.15, 7.1, 8.05];
      ['R', 'Y', 'B'].forEach((p, ph) => {
        const L = layer('w' + p, { ex: [0, 0, ZS], cut: true, cutCol: { R: '#d98a84', Y: '#e6c477', B: '#8fa8d4' }[p], cutInk: PHASE[p] }), list = [], rt = tier[ph];
        for (let g = 0; g < 2; g++) for (let c = 0; c < 3; c++) {
          const s0 = ph * 6 + g * 18, aA = (s0 + c) * SLOT, aB = (s0 + 11 - c) * SLOT, zt = 9.1 - c * 0.6;
          for (const uo of [-0.12, 0.12]) for (const vv of [-0.42, -0.14, 0.14, 0.42]) {
            const rs = 6.55 + vv, re = rt + vv * 0.82, da = uo / 6.5, side = (a, s, up) => up.map((z) => cyl3(a + s * da, rs, z));
            const arc = (z, rev) => { const f = [0.075, 0.18, 0.34, 0.5, 0.66, 0.82, 0.925], o = f.map((t, i) => cyl3(lp(aA, aB, t), re, z * (i === 0 || i === 6 ? 0.965 : 1) + Math.sign(z) * uo)); return rev ? o.reverse() : o; };
            const mid = (a, s, z) => cyl3(a + s * da, lp(rs, re, 0.45), z);
            list.push(tube([...side(aA, -1, [-6.4, -2, 2, 6.4]), mid(aA, -1, 7.25), ...arc(zt), mid(aB, 1, 7.25), ...side(aB, 1, [6.4, 2, -2, -6.4]), mid(aB, 1, -7.25), ...arc(-zt, 1), mid(aA, -1, -7.25)], 0.125, 150, 6, true));
          }
        }
        add(L, merge(list), p, { line: false });
      });
      const T = layer('lace', { ex: [0, 0, ZS], cut: true, cutCol: '#f6f1e4', cutInk: '#c9b98a' }), ties = [];
      for (const s of [1, -1]) for (let i = 0; i < 24; i++) {
        const d = i * 15 + 6, on = [0, 1, 2].filter((ph) => { const q = (((d - ph * 60) % 180) + 180) % 180; return q > 14 && q < 96; }); if (!on.length) continue;
        const a = d * D2R, r0 = tier[on[0]] - 0.55, r1 = tier[on[on.length - 1]] + 0.55, m = (r0 + r1) / 2;
        const deep = on.some((ph) => { const q = (((d - ph * 60) % 180) + 180) % 180; return q > 34 && q < 76; }) ? 7.58 : 8.1;
        ties.push(tube([[r0, deep + 0.25], [r0, 9.2], [r0 + 0.22, 9.44], [m, 9.47], [r1 - 0.22, 9.44], [r1, 9.2], [r1, deep + 0.25], [r1 - 0.22, deep], [m, deep - 0.03], [r0 + 0.22, deep]].map(([r, z]) => cyl3(a, r, s * z)), 0.06, 56, 5, true));
      }
      add(T, merge(ties), 'cord', { line: false });
    }

    /* ---- rotor: skewed core, cast cage, shaft ---- */
    const ZR = 56, NB = 28, SKEW = 10 * D2R;
    const barXY = (k) => [[-0.09, 5.4], [-0.09, 5.22], [-0.27 * k, 5.0], [-0.27 * k, 4.75], [-0.13 * k, 3.95], [0.13 * k, 3.95], [0.27 * k, 4.75], [0.27 * k, 5.0], [0.09, 5.22], [0.09, 5.4]];
    const rotorShape = () => { const p = []; for (let i = 0; i < NB; i++) { const a = (i * TAU) / NB; barXY(1).forEach(([u, r]) => p.push(spot(a, u, r))); [0.25, 0.5, 0.75].forEach((f) => p.push(pol(5.4, a + (f * TAU) / NB))); } return poly(p, [hole(1.9)]); };
    const barShape = (a) => poly(barXY(0.97).map(([u, r]) => spot(a, u, r)));
    {
      const L = layer('rcore', { ex: [0, 0, ZR] }); add(L, extrude(rotorShape(), -6.5, 6.5, { steps: 8, twist: SKEW }), ['rotF', 'rotS']);
      const C = layer('cage', { ex: [0, 0, ZR] });
      add(C, merge(each(NB, (i, a) => extrude(barShape(a), -6.7, 6.7, { steps: 8, twist: (SKEW * 13.4) / 13 }))), 'alu', { th: 34 });
      [1, -1].forEach((s) => {
        add(C, turn([[3.75, s * 6.52], [5.36, s * 6.52], [5.36, s * 7.35], [5.15, s * 7.6], [3.95, s * 7.6], [3.75, s * 7.4]], 96), 'alu');
        add(C, merge(each(7, (i, a) => { const g = box(1.05, 0.28, 1.5, 4.6, 0, s * 8.3); g.rotateZ(a); return g; })), 'alu');
        add(C, merge(each(7, (i, a) => { const q = pol(4.5, a + TAU / 14); return rod(0.2, Math.min(s * 7.5, s * 8.2), Math.max(s * 7.5, s * 8.2), q[0], q[1], 14); })), 'alu', { th: 40 });
      });
      const H = layer('shaft', { ex: [0, 0, ZR] });
      add(H, turn([[0, -16.4], [1.1, -16.4], [1.2, -16.3], [1.2, -12.6], [1.5, -12.5], [1.5, -10.35], [1.8, -10.3], [1.8, -6.7], [1.9, -6.6], [1.9, 6.6], [1.8, 6.7], [1.8, 10.3], [1.5, 10.35], [1.5, 13], [1.4, 13.05], [1.4, 18.85], [1.25, 19], [0, 19]], 64), 'bright');
      add(H, rod(0.3, 18.95, 19.03, 0, 0, 24), 'black');
      const key = roundRect(0.8, 4.5, 0.4, 0, -16); add(layer('key', { ex: [0, 0, ZR] }), stand(extrude(key, 1.0, 1.72, { bev: 0.04 })), 'brass');
    }

    /* ---- 6306 deep-groove ball bearings: 30 x 72 x 19 mm, eight balls ---- */
    const bears = [];
    [['bearD', 11.35], ['bearN', -11.35]].forEach(([n, z]) => {
      const L = layer(n, { ex: [0, 0, ZR] }), groove = (r, d) => each(9, (i) => { const t = -0.62 + (i / 8) * 1.24; return [r + d * (0.62 - Math.sqrt(Math.max(0, 0.65 * 0.65 - t * t)) + 0.2), t]; });
      const inner = group(L, 0, 0, z), balls = group(L, 0, 0, z), outerR = group(L, 0, 0, z);
      add(L, turn([[1.5, -0.95], [2.12, -0.95], [2.12, -0.62], ...groove(2.12, -0.9).slice(1, 8), [2.12, 0.62], [2.12, 0.95], [1.5, 0.95]], 80), 'bright', { to: inner, th: 40 });
      add(L, turn([[3.6, 0.95], [2.98, 0.95], [2.98, 0.62], ...groove(2.98, 0.9).slice(1, 8).reverse(), [2.98, -0.62], [2.98, -0.95], [3.6, -0.95]], 80), 'bright', { to: outerR, th: 40 });
      add(L, merge(each(8, (i, a) => { const q = pol(2.55, a); return ball(0.6, q[0], q[1], 0); })), 'ball', { to: balls, line: false });
      add(L, turn([[2.42, -0.34], [2.68, -0.34], [2.68, 0.34], [2.42, 0.34]], 80), 'brass', { to: balls });
      bears.push({ inner, balls, outerR, z });
    });

    /* ---- end shields, seals, bolts ---- */
    [['shieldD', 'sealD', 'boltsD', 1, 69, 74], ['shieldN', 'sealN', 'boltsN', -1, -7, -11.5]].forEach(([n, sn, bn, s, off, boff]) => {
      const L = layer(n, { ex: [0, 0, off], cut: true, hatch: -1, cutCol: '#e4edf1', cutInk: '#3b6477' });
      add(L, turn([[3.6, 9.7], [4.4, 9.7], [4.5, 10.6], [8.1, 10.0], [8.2, 9.8], [8.72, 9.8], [8.72, 10.6], [9.95, 10.6], [9.95, 11.25], [9.5, 11.5], [8.7, 11.55], [5.0, 12.2], [4.75, 12.95], [1.75, 12.95], [1.75, 12.32], [3.6, 12.32]].map(([r, z]) => [r, s * z]), 128), 'press');
      each(4, (i, a) => { const q = pol(10.15, a + Math.PI / 4); add(L, rod(0.95, Math.min(s * 10.6, s * 11.5), Math.max(s * 10.6, s * 11.5), q[0], q[1], 28), 'press'); });
      each(8, (i, a) => { const g = new K.T.BufferGeometry().copy(extrude(poly([[4.6, 11.8], [8.9, 11.2], [8.9, 11.75], [4.6, 12.75]].map(([r, z]) => [r, s * z])), -0.16, 0.16)); g.rotateX(Math.PI / 2); g.rotateZ(a + TAU / 16); add(L, g, 'press'); });
      const V = layer(sn, { ex: [0, 0, s > 0 ? ZR : -9] }); if (s > 0) add(V, turn([[1.5, 13.0], [2.5, 13.0], [2.0, 13.25], [2.2, 13.6], [1.5, 13.6]], 64), 'black');
      add(layer(bn, { ex: [0, 0, boff], cut: true, cutCol: '#eceae2', cutInk: '#8d8872' }), merge(each(4, (i, a) => { const q = pol(10.15, a + Math.PI / 4); return [...bolt(q[0], q[1], s * 11.5, s, 0.6), rod(0.36, Math.min(s * 8.6, s * 11.5), Math.max(s * 8.6, s * 11.5), q[0], q[1], 18)]; }).flat()), 'zinc');
    });

    /* ---- fan and cowl ---- */
    {
      const L = layer('fan', { ex: [0, 0, -12] });
      add(L, turn([[1.2, -16], [1.9, -16], [2.1, -13.6], [8.3, -13.3], [8.3, -13.1], [1.2, -13.1]], 72), 'fan');
      add(L, merge(each(8, (i, a) => { const g = extrude(poly([[1.9, -13.25], [8.3, -13.25], [8.3, -15.1], [7.6, -15.6], [2, -15.6]].map(([r, z]) => [r, z])), -0.09, 0.09); g.rotateX(Math.PI / 2); g.rotateZ(a); return g; })), 'fan');
      const C = layer('cowl', { ex: [0, 0, -17], cut: true, cutCol: '#e4edf1', cutInk: '#3b6477' });
      add(C, turn([[10.35, -11], [10.35, -18.2], [9.95, -18.85], [9.6, -19], [9.6, -18.86], [9.85, -18.75], [10.2, -18.15], [10.2, -11]], 128), 'press');
      const slots = [];
      [[1.7, 4], [2.8, 6], [3.9, 8], [5, 8], [6.1, 8], [7.2, 8], [8.3, 8]].forEach(([r, n]) => { for (let i = 0; i < n; i++) { const a0 = (i * TAU) / n + 0.28 / r, a1 = ((i + 1) * TAU) / n - 0.28 / r, p = new K.T.Path(); p.absarc(0, 0, r + 0.33, a0, a1, false); p.absarc(0, 0, r - 0.33, a1, a0, true); p.closePath(); slots.push(p); } });
      add(C, extrude(disc(9.65, slots), -19, -18.86, { seg: 20 }), 'press');
      add(C, merge(each(4, (i, a) => { const q = pol(10.35, a + 0.5), g = rod(0.3, 0, 0.16, 0, 0, 18); g.rotateY(Math.PI / 2); g.rotateZ(a + 0.5); g.translate(q[0], q[1], -11.7); return g; })), 'zinc');
    }
    const AL = layer('air', { hidden: true }), airs = each(9, (i) => {
      const a = (i * 40 + 20) * D2R, c = Math.cos(a), s = Math.sin(a), pts = new K.T.CatmullRomCurve3([[4.4, -44], [4.4, -38], [4.4, -30], [5.2, -23], [8.6, -21.4], [10.4, -17.5], [11.5, -11], [11.6, -3], [11.6, 9]].map(([r, z]) => new K.T.Vector3(r * c, r * s, z)), false, 'centripetal').getPoints(70).map((q) => [q.x, q.y, q.z]);
      return K.flow(AL, pts, 5, 1.5, '#3f7fb0', 'airM', 0.95);
    });

    /* ================================================================ the slice: a 6 mm section across the motor */
    const sl = (n, o) => layer(n, Object.assign({ mod: 'slice' }, o)), signs = [], bars = [], forces = [], spinners = [];
    const PH_OF = (k) => [['R', 1], ['B', -1], ['Y', 1], ['R', -1], ['B', 1], ['Y', -1]][Math.floor((((k % 36) + 36) % 36) / 3) % 6];
    const signTx = (cross) => () => new K.T.MeshBasicMaterial({ transparent: true, toneMapped: false, map: K.canvas(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.strokeStyle = '#1c1a17'; g.lineWidth = 10; g.beginPath(); g.arc(64, 64, 56, 0, TAU); g.fill(); g.stroke(); if (cross) { g.beginPath(); g.moveTo(34, 34); g.lineTo(94, 94); g.moveTo(94, 34); g.lineTo(34, 94); g.stroke(); } else { g.fillStyle = '#1c1a17'; g.beginPath(); g.arc(64, 64, 20, 0, TAU); g.fill(); } }) });
    M.dot = signTx(false); M.cross = signTx(true);
    ['N', 'S'].forEach((c) => { M['pole' + c] = () => new K.T.MeshBasicMaterial({ transparent: true, toneMapped: false, map: K.canvas(160, 160, (g) => { g.clearRect(0, 0, 160, 160); g.fillStyle = c === 'N' ? '#0b6e69' : '#fff'; g.strokeStyle = '#0b6e69'; g.lineWidth = 9; g.beginPath(); g.arc(80, 80, 70, 0, TAU); g.fill(); g.stroke(); g.fillStyle = c === 'N' ? '#fff' : '#0b6e69'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 92px "Source Serif 4", Georgia, serif'; g.fillText(c, 80, 86); }) }); });
    {
      add(sl('sCore'), extrude(lamShape(), -0.6, 0), ['lamF', 'lamS']);
      const P = sl('sLiner'), inn = slotXY.slice(2, 8), li = [], wires = { R: [], Y: [], B: [] };
      for (let i = 0; i < 36; i++) {
        const a = i * SLOT; li.push(extrude(poly(inn.map(([u, r]) => spot(a, u, r))), -0.55, 0.02));
        let row = 0; for (let r = 5.98; r < 7.2; r += 0.15, row++) { const w = lp(0.25, 0.38, (r - 5.82) / 1.23) - 0.12; for (let u = -w + (row % 2 ? 0.085 : 0); u <= w + 0.001; u += 0.17) { const q = spot(a, u, r); wires[PH_OF(i)[0]].push(rod(0.076, -0.5, 0.06, q[0], q[1], 9)); } }
      }
      add(P, merge(li), 'paper', { th: 30 });
      Object.keys(wires).forEach((p) => add(sl('s' + p), merge(wires[p]), p, { line: false }));
      const flat = (r) => new K.T.CircleGeometry(r, 28), pair = (L, r, to) => { const g = group(L); if (to) to.add(g); const d = add(L, flat(r), 'dot', { line: false, shadow: false, to: g }), x = add(L, flat(r), 'cross', { line: false, shadow: false, to: g }); return { g, d, x }; };
      const G = sl('sSign', { hidden: true }); for (let i = 0; i < 36; i++) { const q = pol(6.55, i * SLOT), p = pair(G, 0.42); p.g.position.set(q[0], q[1], 0.12); p.ph = PH_OF(i); signs.push(p); }
      const RO = sl('sRotor'), RBAR = sl('sBars'), SH = sl('sShaft'); spinners.push(RO, RBAR, SH);
      add(RO, extrude(rotorShape(), -0.6, 0), ['rotF', 'rotS']);
      add(RBAR, merge(each(NB, (i, a) => extrude(barShape(a), -0.6, 0.05))), 'alu');
      const sg = extrude(disc(1.88), -0.6, 0.1); add(SH, sg, 'bright'); add(SH, rod(0.2, 0.1, 0.14, 1.3, 0, 20), 'force', { line: false });
      const BS = sl('sSignR', { hidden: true }), F = sl('sForce', { hidden: true });
      const arrow = merge([(() => { const g = new K.T.CylinderGeometry(0.09, 0.09, 0.62, 10); g.translate(0, 0.31, 0); return g; })(), (() => { const g = new K.T.ConeGeometry(0.26, 0.5, 16); g.translate(0, 0.83, 0); return g; })()]);
      for (let i = 0; i < NB; i++) { const p = pair(BS, 0.33); bars.push(p); const g = group(F); add(F, arrow, 'force', { line: false, to: g }); forces.push(g); }
    }
    /* flux lines are contours of the magnetic vector potential A(r) cos 2θ, equal steps of A, so equal flux between neighbours */
    const FX = sl('sFlux', { hidden: true }), flows = [];
    const ramp = (t) => Math.sin(cl(t) * Math.PI / 2), Af = (r) => (r < 4 ? ramp((r - 1.95) / 2.05) : r > 7.3 ? ramp((8.72 - r) / 1.42) : 1);
    const solve = (c, lo, hi) => { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if ((Af(m) < c) === (Af(lo) < c)) lo = m; else hi = m; } return (lo + hi) / 2; };
    for (let q = 0; q < 4; q++) for (const c of [0.12, 0.34, 0.56, 0.78, 0.94]) {
      const r0 = solve(c, 1.95, 4), r1 = solve(c, 8.72, 7.3), up = [], n = 60, g = (u) => (1 - Math.cos(u * Math.PI)) / 2;
      for (let i = 0; i <= n; i++) { const r = lp(r1, r0, g(g(i / n))), th = i === 0 || i === n ? 0 : 0.5 * Math.acos(cl(c / Math.max(c, Af(r)))); up.push([r, th]); }
      const loop = [...up, ...up.slice().reverse().map(([r, th]) => [r, -th])].map(([r, th]) => { const p = pol(r, th + (q * Math.PI) / 2); return [p[0], p[1], 0.3]; });
      if (q % 2) loop.reverse();
      flows.push(K.flow(FX, loop, 4, 1.7, '#0b6e69', 'flux', 0.36));
    }
    const PO = sl('sPole', { hidden: true }), poles = [0, 1, 2, 3].map((i) => add(PO, new K.T.CircleGeometry(0.85, 40), i % 2 ? 'poleN' : 'poleS', { line: false, shadow: false }));

    /* ================================================================ what the words point at */
    const onRotor = (r, a, z) => () => { const q = pol(r, a * D2R + thR); return [q[0], q[1], z]; };
    const nearBar = (r, deg) => () => { const p = TAU / NB, a = Math.round((deg * D2R - thR) / p) * p + thR, q = pol(r, a); return [q[0], q[1], 0.06]; };
    const WIND = ['wR', 'wY', 'wB', 'lace', 'sR', 'sY', 'sB', 'sSign'], END = [-5.1, 6.2, 9.2];
    const parts = {
      stator: { L: ['core', 'lams', 'cleats', 'liner', ...WIND, 'sCore', 'sLiner'], lab: [['core', [-6.2, 6.2, -2], 'Stator core', 'L'], ['wB', END, 'Winding', 'R'], ['sCore', pol(8.2, 2.2).concat(0), 'Stator', 'L']] },
      core: { L: ['core', 'lams', 'cleats', 'sCore'], lab: [['core', [-6.2, 6.2, -2], 'Stator core', 'L'], ['sCore', pol(8.2, 2.2).concat(0), 'Stator core', 'L']] },
      winding: { L: WIND, lab: [['wB', END, 'Stator winding', 'L'], ['sR', pol(6.6, 20 * D2R).concat(0.1), 'Winding', 'R']] },
      phR: { L: ['wR', 'sR'], lab: [['wR', [6.1 * Math.cos(0.96), 6.1 * Math.sin(0.96), 9.1], 'R phase', 'R'], ['sR', pol(6.6, 10 * D2R).concat(0.1), 'R phase', 'R']] },
      phY: { L: ['wY', 'sY'], lab: [['wY', [7.1 * Math.cos(2), 7.1 * Math.sin(2), 9.1], 'Y phase', 'L'], ['sY', pol(6.6, 70 * D2R).concat(0.1), 'Y phase', 'R']] },
      phB: { L: ['wB', 'sB'], lab: [['wB', [8 * Math.cos(3.05), 8 * Math.sin(3.05), 9.1], 'B phase', 'L'], ['sB', pol(6.6, 130 * D2R).concat(0.1), 'B phase', 'L']] },
      slots: { L: ['core', 'lams', 'cleats', 'liner', 'sCore', 'sLiner'], lab: [['lams', pol(6.6, 100 * D2R).concat(6.5), 'Slot', 'L'], ['sLiner', pol(6.6, 110 * D2R).concat(0), 'Slot', 'L']] },
      liner: { L: ['liner', 'sLiner'], lab: [['liner', pol(6.6, 100 * D2R).concat(6.95), 'Slot liner', 'L'], ['sLiner', pol(6.6, 110 * D2R).concat(0), 'Slot liner', 'L']] },
      rotor: { L: ['rcore', 'cage', 'shaft', 'key', 'bearD', 'bearN', 'sealD', 'sRotor', 'sBars', 'sShaft', 'sSignR'], lab: [['rcore', [-3.6, 4, 0], 'Rotor', 'L'], ['sRotor', pol(3.2, 2.4).concat(0), 'Rotor', 'L']] },
      rcore: { L: ['rcore', 'sRotor'], lab: [['rcore', [-3.8, 3.8, 0], 'Rotor core', 'L'], ['sRotor', pol(3.2, 2.4).concat(0), 'Rotor core', 'L']] },
      cage: { L: ['cage', 'sBars', 'sSignR'], lab: [['cage', [-3.4, 4.1, 7.3], 'Squirrel cage', 'L'], ['sBars', nearBar(4.8, 60), 'Rotor bar', 'R']] },
      shaft: { L: ['shaft', 'key', 'sShaft'], lab: [['shaft', [0, 1.4, 16.5], 'Shaft', 'R'], ['sShaft', [0, 0, 0.1], 'Shaft', 'R']] },
      key: { L: ['key'], lab: [['key', onRotor(1.7, 90, 16), 'Key', 'R']] },
      bearings: { L: ['bearD', 'bearN'], lab: [['bearD', [-2.5, 2.5, 12.3], 'Drive-end bearing', 'R'], ['bearN', [-2.5, 2.5, -12.3], 'Fan-end bearing', 'L']] },
      shields: { L: ['shieldD', 'shieldN', 'boltsD', 'boltsN'], lab: [['shieldD', [-5, 5.4, 11.9], 'Drive-end shield', 'R'], ['shieldN', [-7, 7, -10.6], 'Fan-end shield', 'L']] },
      frame: { L: ['frame', 'eye', 'plate'], lab: [['frame', [-7.6, 7.9, -6], 'Frame', 'L']] },
      fins: { L: ['frame'], lab: [['frame', [-7.9, 7.6, -5], 'Cooling fins', 'L']] },
      eye: { L: ['eye'], lab: [['eye', [0, 12.4, -6], 'Lifting eye', 'L']] },
      plate: { L: ['plate'], lab: [['plate', [-10.4, -1.6, 2.6], 'Rating plate', 'R']] },
      tbox: { L: ['tbox', 'lid', 'cable', 'board', 'studs', 'links', 'leads'], lab: [['tbox', [-4.3, 13.4, 6], 'Terminal box', 'R']] },
      links: { L: ['links'], lab: [['links', [0, 12.3, 4.2], 'Links', 'R']] },
      studs: { L: ['studs', 'board'], lab: [['studs', [XF, 13.1, 4.2], 'Terminals', 'R']] },
      fan: { L: ['fan'], lab: [['fan', [-5.6, 5.6, -13.2], 'Fan', 'L']] },
      cowl: { L: ['cowl'], lab: [['cowl', [-7.3, 7.3, -16], 'Cowl', 'L']] },
      flux: { L: ['sFlux', 'sPole'], lab: [] },
      moving: { L: ['rcore', 'cage', 'shaft', 'key', 'bearD', 'bearN', 'fan', 'sealD'], lab: [['shaft', [0, 1.4, 16.5], 'Shaft', 'R'], ['fan', [-5.6, 5.6, -13.2], 'Fan', 'L']] },
    };

    /* ================================================================ one state per chapter, in page order */
    const lamAt = (r, deg) => () => { const q = pol(r, deg * D2R); return [q[0], q[1], lams[6].position.z]; }, at3 = (r, deg, z) => pol(r, deg * D2R).concat(z);
    const states = [
      { e: 0, az: 42, el: 24, H: 50, W: 47, at: [0, 0.6, 0.5], lab: [] },
      { e: 1, az: 62, el: 30, H: 88, W: 90, at: [0, 0.5, 26],
        lab: [['cowl', [0, 10.35, -13], 'Fan cowl', 'R'], ['lid', [4.4, 14.9, 2], 'Terminal box', 'R'], ['core', [0, 8.75, 0], 'Stator core', 'R'], ['wB', [2, 7.8, 9.3], 'Winding', 'R'], ['rcore', [1, 5.3, 0], 'Rotor', 'R'], ['fan', [-8.3, -1, -13.2], 'Fan', 'L'], ['frame', [-9.3, -10.6, 2], 'Frame', 'L'], ['bearD', [-3.2, -1.6, 12.3], 'Bearing', 'L'], ['shaft', [-1.2, -0.8, 17], 'Shaft', 'L'], ['shieldD', [-8.6, -4.6, 11.2], 'End shield', 'L']] },
      { e: 1, F: ['frame'], rest: 0.03, az: 40, el: 20, H: 46, W: 48, at: ['frame', 0, 0.6, 0],
        lab: [['eye', [0, 12.4, -6], 'Lifting eye', 'L'], ['frame', [-8.9, 6.4, -7], 'Cooling fins', 'L'], ['plate', [-10.4, -1.7, -2.7], 'Rating plate', 'L'], ['frame', [-9.6, -10.2, -6], 'Foot', 'L'], ['frame', [6.6, 7.1, DE], 'Machined seat', 'R'], ['frame', [6.3, -6.2, 8], 'Bore', 'R']] },
      { e: 1, F: ['tbox'], rest: 0.03, B: { frame: 0.14 }, pos: { lid: [11.5, 0, 0], tbox: [0, 0, 0], cable: [0, 0, 0], board: [0, 0, 0], studs: [0, 0, 0], links: [0, 0, 0], leads: [0, 0, 0] }, az: 12, el: 63, H: 17.5, W: 17.5, at: [-0.4, 12, 2.5],
        lab: [['links', [0.35, 12.45, 0.8], 'Link', 'L'], ['board', [-2.4, 11.9, 0], 'Terminal board', 'L'], ['cable', [-6.8, 13, 2.5], 'Supply cable', 'L'], ['studs', [XB, 13.1, 4.2], 'Terminal V2', 'R'], ['leads', [-2.2, 13.1, 4.7], 'Supply lead', 'R'], ['leads', [3.3, 11.7, 5.45], 'Earth', 'R'], ['tbox', [-5.8, 13.4, 3.1], 'Cable gland', 'R']] },
      { e: 1, F: ['core', 'liner'], rest: 0.03, B: { liner: 0 }, k: { lam: 1 }, az: 47, el: 21, H: 37, W: 38, at: ['core', 0, 0, 3.5],
        lab: [['lams', lamAt(8.75, 84), 'One lamination', 'R'], ['lams', lamAt(6.6, -50), 'Slot', 'R'], ['lams', lamAt(5.9, 215), 'Tooth', 'L'], ['core', [-7.2, 5, -4], 'Core back', 'L'], ['cleats', at3(8.7, 200, -3), 'Cleat', 'L']] },
      { e: 1, F: ['winding', 'liner'], rest: 0.02, B: { core: 0.08, lams: 0.08, cleats: 0, liner: 0.35 }, az: 42, el: 24, H: 34, W: 36, at: ['core', 0, 0, 0.5],
        lab: [['wR', at3(6.15, 40, 9.35), 'R phase', 'R'], ['wY', at3(7.1, 100, 9.35), 'Y phase', 'R'], ['wB', at3(8.05, 340, 9.35), 'B phase', 'R'], ['wR', at3(6.8, 190, 0), 'Coil side', 'L'], ['lace', at3(8.6, 216, 8.8), 'Lacing', 'L'], ['wB', at3(8.3, 160, -9.1), 'End winding', 'L']] },
      { mod: 'slice', B: { sRotor: 0.16, sBars: 0.16, sShaft: 0.16, sFlux: 1, sPole: 1, sSign: 1 }, az: 82, el: 6, H: 26, W: 27, at: [0, 0.2, 0],
        lab: [['sR', at3(6.9, 290, 0.1), 'R phase', 'R'], ['sY', at3(6.9, 60, 0.1), 'Y phase', 'R'], ['sB', at3(6.9, 140, 0.1), 'B phase', 'L'], ['sCore', at3(8.4, 228, 0), 'Core back', 'L']] },
      { e: 1, F: ['rcore', 'cage', 'shaft'], rest: 0.02, pos: { cage: [0, 0, ZR + 18.5], rcore: [0, 0, ZR - 3], shaft: [0, 0, ZR - 3], key: [0, 0, ZR - 3] }, B: { bearD: 0, bearN: 0, sealD: 0, shieldD: 0, boltsD: 0, key: 0 }, az: 46, el: 24, H: 46, W: 46, at: ['rcore', 0, 0, 9],
        lab: [['cage', [0, 5.3, 7.2], 'End ring', 'R'], ['cage', [-0.6, 5.2, -1], 'Rotor bar', 'R'], ['cage', [-4.6, -1, 8.8], 'Cast fan blade', 'L'], ['rcore', [-3.9, 3.7, -1], 'Skewed slot', 'L'], ['rcore', [-4.7, -2.6, -4], 'Rotor core', 'L'], ['shaft', [0, 1.5, -11.4], 'Bearing seat', 'R']] },
      { mod: 'slice', az: 84, el: 5, H: 4.7, W: 4.7, at: [0.55, 5.75, 0],
        lab: [['sLiner', [-0.14, 5.88, 0.02], 'Slot liner', 'L'], ['sR', [-0.1, 6.92, 0.06], 'Copper wire', 'L'], ['sCore', at3(6.5, 85, 0), 'Stator tooth', 'R'], ['sCore', at3(5.45, 75.5, 0), 'Air gap', 'R'], ['sBars', nearBar(4.85, 92), 'Rotor bar', 'L']] },
      { mod: 'slice', B: { sFlux: 0.55, sPole: 1, sSignR: 1, sForce: 1, sR: 0.5, sY: 0.5, sB: 0.5, sLiner: 0.5, sCore: 0.65 }, az: 82, el: 6, H: 25, W: 26, at: [0, 0.2, 0],
        lab: [['sBars', nearBar(4.8, 52), 'Rotor bar', 'R', 0.17], ['sForce', nearBar(3.5, 232), 'Force on the bars', 'L', 0.84]] },
      { e: 1, F: ['shaft', 'key', 'bearings'], rest: 0.03, B: { bearN: 1, sealD: 0, shieldD: 0, boltsD: 0 }, k: { bear: 1 }, az: 46, el: 22, H: 19, W: 19.5, at: ['shaft', 0, 0, 14.4],
        lab: [['bearD', [0, 2.12, 11.4], 'Inner ring', 'L'], ['bearD', () => [0, 3.15, bears[0].balls.position.z], 'Balls in a cage', 'L'], ['bearD', () => [0, 3.6, bears[0].outerR.position.z], 'Outer ring', 'R'], ['key', onRotor(1.7, 90, 17), 'Key', 'R'], ['shaft', [-0.9, -1, 18], 'Shaft extension', 'R'], ['shaft', [0, -1.8, 9], 'Shoulder', 'L']] },
      { e: 1, F: ['shields'], rest: 0.02, B: { shaft: 0, key: 0, bearD: 0, bearN: 0, rcore: 0, cage: 0, sealD: 0, boltsN: 0 }, pos: { shieldN: [0, 0, ZR + 13] }, az: 50, el: 20, H: 47, W: 47, at: ['shieldD', 0, 0, 0.5],
        lab: [['shieldN', [0, 8.7, -10], 'Spigot', 'R'], ['shieldN', [-3.4, 1.4, -10.4], 'Bearing seat', 'L'], ['shieldN', [-7, -5.8, -10.6], 'Inside face', 'L'], ['shieldD', [0, 4.7, 12.6], 'Bearing housing', 'R'], ['boltsD', [7.2, 7.2, 12.1], 'Bolt', 'R'], ['shieldD', [-6.6, -2.7, 11.9], 'Stiffening rib', 'L'], ['shieldD', [0, -1.75, 12.95], 'Shaft hole', 'R']] },
      { e: 1, F: ['fan', 'cowl'], rest: 0.02, B: { frame: 0.5, shieldN: 0.55, air: 1, boltsN: 0.4, eye: 0.3, plate: 0.3, core: 0, lams: 0, cleats: 0, liner: 0, wR: 0, wY: 0, wB: 0, lace: 0 }, pos: { frame: [0, 0, 0], eye: [0, 0, 0], plate: [0, 0, 0], shieldN: [0, 0, -1], boltsN: [0, 0, -2], fan: [0, 0, -7], cowl: [0, 0, -18], tbox: [0, 0, 0], lid: [0, 0, 0], cable: [0, 0, 0], board: [0, 0, 0], studs: [0, 0, 0], links: [0, 0, 0], leads: [0, 0, 0] }, az: -44, el: 21, H: 52, W: 57, at: [0, 0, -16],
        lab: [['cowl', [-5, 5, -19], 'Grille', 'L'], ['cowl', [0, 10.3, -14], 'Cowl', 'L'], ['fan', [0, 8.2, -14.2], 'Radial blades', 'R'], ['frame', [-8.4, 7, 2], 'Fins', 'R'], ['air', [-3.37, -2.83, -42.5], 'Air in', 'L']] },
      { e: 0, k: { cut: 1 }, az: 36, el: 27, H: 50, W: 53, at: [0, 0.4, 0.5],
        lab: [['fan', [-5.6, 3, -13.2], 'Fan', 'L'], ['cowl', [-10.2, -1.5, -16], 'Cowl', 'L'], ['frame', [-9.1, 0, -4], 'Frame', 'L'], ['core', [-8, 0, 1], 'Stator core', 'L'], ['wY', at3(7.1, 100, 9.2), 'End winding', 'R'], ['rcore', [-2.6, 4.7, 2], 'Rotor', 'R'], ['bearD', [-2.6, 2.4, 11.6], 'Bearing', 'R'], ['shieldD', [0, -8, 11.6], 'End shield', 'R'], ['shaft', [0, 1.4, 16.5], 'Shaft', 'R']] },
    ];
    const FIELD = 6, SLIP = 9;

    /* ================================================================ every frame */
    const spin = ['rcore', 'cage', 'shaft', 'key', 'fan', 'sealD'].map((n) => K.LY[n]).concat(spinners);
    function tick(dt, info) {
      const { X, rev } = info, sRot = info.on === FIELD ? 1 : 1 - run.s;
      thF += dir * TAU * rev * dt; thR += dir * TAU * rev * sRot * dt; air += rev * dt * 30;
      spin.forEach((L) => { L.userData.body.rotation.z = thR; });
      bears.forEach((b, i) => { const u = (X.bear || 0) * (i ? -1 : 1); b.inner.rotation.z = thR; b.balls.rotation.z = thR * 0.38; b.balls.position.z = b.z + u * 1.9; b.outerR.position.z = b.z + u * 4; });
      lams.forEach((g, i) => { g.position.z = 5.72 + i * 0.12 + (X.lam || 0) * (i + 1) * 1.05; });
      starK += (star - starK) * (1 - Math.exp(-dt * 6)); if (Math.abs(star - starK) < 0.002) starK = star;
      links.forEach((g, i) => { const t = sm(cl(starK * 1.5 - i * 0.25)), up = Math.sin(t * Math.PI) * 1.6; g.position.set(lp(0, XB, t), 12.33 + up + (i === 2 ? 0.15 * t : 0), lp(ZC[i], i === 0 ? 1.65 : 3.35, t)); g.rotation.y = (t * Math.PI) / 2; });
      airs.forEach((f) => f.move(air));
      /* field: with slot k at 10k degrees, the R belt is centred on slot 1, so the field axis is 10 degrees + thF */
      const psi = 2 * (10 * D2R + thF), wt = 2 * thF * dir, iN = { R: Math.cos(wt), Y: Math.cos(wt - (dir * TAU) / 3), B: Math.cos(wt + (dir * TAU) / 3) };
      info.i = iN; info.wt = wt;
      FX.userData.body.rotation.z = psi / 2; flows.forEach((f) => f.move(air * 0.12));
      const Br = (a) => -Math.sin(2 * a - psi), load = Math.min(1, 0.25 + 0.75 * Math.sqrt(Math.max(0, run.T) / 45));
      const show = (p, val) => { const m = Math.sqrt(Math.abs(val)); p.g.scale.setScalar(Math.max(0.001, m)); p.d.visible = val >= 0; p.x.visible = val < 0; };
      signs.forEach((p) => show(p, iN[p.ph[0]] * p.ph[1]));
      bars.forEach((p, i) => { const a = (i * TAU) / NB + thR, q = pol(4.62, a), f = Br(a); p.g.position.set(q[0], q[1], 0.12); show(p, dir * f * load); const w = pol(3.35, a), fg = forces[i]; fg.position.set(w[0], w[1], 0.2); fg.rotation.z = a + (dir < 0 ? Math.PI : 0); fg.scale.setScalar(i % 2 ? 0.001 : Math.max(0.001, f * f * load * 1.5)); });
      poles.forEach((m, i) => { const q = pol(9.75, psi / 2 + (i * Math.PI) / 2 - Math.PI / 4); m.position.set(q[0], q[1], 0.1); });
      wave.move(info);
    }
    const pct = (x) => (x * 100).toFixed(1) + ' %', slow = (info) => 'shown ' + Math.round(25 / Math.max(0.001, info.shown)) + '× slower', sg = (x) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(2);
    function hud(i, info) {
      if (i === 0) return '1440 rpm, ' + slow(info);
      if (i === 3) return star ? 'Star · 240 V on each winding' : 'Delta · 415 V on each winding';
      if (i === FIELD) return `R ${sg(info.i.R)} · Y ${sg(info.i.Y)} · B ${sg(info.i.B)}`;
      if (i === 8) return 'Gap drawn 1 mm; the real one is about 0.3 mm';
      if (i === SLIP) return `Field 1500 · rotor ${Math.round(run.n)} rpm · ${slow(info)}`;
      return '';
    }
    return { states, parts, tick, hud };
  }

  /* ================================================================ the two charts and the buttons in the text */
  const NSV = 'http://www.w3.org/2000/svg';
  const chart = (sel, h, paint) => {
    const svg = $(sel); let w = 0; const go = () => { w = svg.clientWidth; if (!w) return; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('height', h); svg.innerHTML = paint(w, h); after && after(w, h); };
    let after = null; const ro = new ResizeObserver(go); ro.observe(svg); return { svg, redraw: go, then(f) { after = f; go(); }, get w() { return w; } };
  };
  const wave = (() => {
    const c = chart('#wave', 176, (w, h) => {
      const x0 = 8, x1 = w - 86, m = 82, A = 58, X = (t) => x0 + (t / 360) * (x1 - x0);
      const line = (o) => Array.from({ length: 121 }, (_, i) => `${i ? 'L' : 'M'}${X(i * 3).toFixed(1)},${(m - A * Math.cos((i * 3 - o) * D2R)).toFixed(1)}`).join('');
      return `<line x1="${x0}" x2="${x1}" y1="${m}" y2="${m}" class="ax"/>${[0, 90, 180, 270, 360].map((t) => `<text x="${X(t)}" y="${h - 6}" text-anchor="${t ? (t === 360 ? 'end' : 'middle') : 'start'}">${t}°</text><line x1="${X(t)}" x2="${X(t)}" y1="${m - 3}" y2="${m + 3}" class="ax"/>`).join('')}
        <path d="${line(0)}" stroke="${PHASE.R}"/><path d="${line(dir > 0 ? 120 : 240)}" stroke="${PHASE.Y}"/><path d="${line(dir > 0 ? 240 : 120)}" stroke="${PHASE.B}"/><line id="wc" y1="16" y2="${h - 24}" class="cur"/>
        ${['R', 'Y', 'B'].map((p) => `<circle id="wd${p}" r="5" fill="${PHASE[p]}" stroke="#fff" stroke-width="2"/>`).join('')}<g id="wk">${['R', 'Y', 'B'].map((p, i) => `<line x1="${x1 + 14}" x2="${x1 + 30}" y1="${m - 24 + i * 24}" y2="${m - 24 + i * 24}" stroke="${PHASE[p]}" stroke-width="2.4"/><text x="${x1 + 36}" y="${m - 20 + i * 24}">i ${p}</text>`).join('')}</g>`;
    });
    let el = null;
    c.then((w) => { el = { w, c: $('#wc'), R: $('#wdR'), Y: $('#wdY'), B: $('#wdB') }; });
    return { redraw: c.redraw, move(info) { if (!el || (info.on !== 6 && info.on !== 5)) return; const t = ((((info.wt / D2R) % 360) + 360) % 360), x = 8 + (t / 360) * (el.w - 94); el.c.setAttribute('x1', x); el.c.setAttribute('x2', x); 'RYB'.split('').forEach((p) => { el[p].setAttribute('cx', x); el[p].setAttribute('cy', 82 - 58 * info.i[p]); }); } };
  })();

  (() => {
    const load = $('#load'), out = $('#read'), X0 = 34, Tm = 90;
    const px = (n, w) => X0 + (n / 1500) * (w - X0 - 10), py = (t, h) => 14 + (1 - t / Tm) * (h - 46);
    const st = CURVE[0], c = chart('#ts', 250, (w, h) => `${[0, 30, 60, 90].map((t) => `<line x1="${X0}" x2="${w - 10}" y1="${py(t, h)}" y2="${py(t, h)}" class="${t ? 'grid' : 'ax'}"/><text x="${X0 - 7}" y="${py(t, h) + 4}" text-anchor="end">${t}</text>`).join('')}
      ${[0, 500, 1000, 1500].map((n) => `<text x="${px(n, w)}" y="${h - 14}" text-anchor="${n === 1500 ? 'end' : n ? 'middle' : 'start'}">${n}${n === 1500 ? ' rpm' : ''}</text>`).join('')}
      <path d="${CURVE.map((p, i) => `${i ? 'L' : 'M'}${px(p.n, w).toFixed(1)},${py(Math.max(0, p.T), h).toFixed(1)}`).join('')}" stroke="#1c1a17"/>
      <circle cx="${px(0, w)}" cy="${py(st.T, h)}" r="4" fill="#1c1a17"/><text x="${px(0, w) + 10}" y="${py(st.T, h) + 20}">start ${st.T.toFixed(0)}</text>
      <circle cx="${px(PEAK.n, w)}" cy="${py(PEAK.T, h)}" r="4" fill="#1c1a17"/><text x="${px(PEAK.n, w) + 40}" y="${py(PEAK.T, h) - 11}" text-anchor="end">breakdown ${PEAK.T.toFixed(0)}</text>
      <text x="${X0 + 6}" y="${py(Tm, h) + 14}">N·m</text>
      <line id="tl" class="load"/><text id="tt" text-anchor="end"></text><circle id="tp" r="7" fill="${'#a8541c'}" stroke="#fff" stroke-width="2"/><g id="th" visibility="hidden"><line class="cur" y1="14" y2="${h - 32}"/><circle r="4" fill="#fff" stroke="#1c1a17" stroke-width="1.5"/></g>`);
    const set = () => {
      run = atTorque(+load.value); const w = c.w, h = 250, x = px(run.n, w), y = py(Math.max(0, run.T), h); if (!w) return;
      const l = $('#tl'); l.setAttribute('x1', X0); l.setAttribute('x2', x); l.setAttribute('y1', y); l.setAttribute('y2', y); $('#tp').setAttribute('cx', x); $('#tp').setAttribute('cy', y);
      const t = $('#tt'); t.textContent = 'load'; t.setAttribute('x', x - 14); t.setAttribute('y', y - 7);
      show(run);
    };
    const show = (m) => { out.innerHTML = [['Torque', m.T < 0.05 ? '0 N·m' : m.T.toFixed(1) + ' N·m'], ['Speed', Math.round(m.n) + ' rpm'], ['Slip', (m.s * 100).toFixed(m.s < 0.1 ? 1 : 0) + ' %'], ['Rotor currents', (50 * m.s).toFixed(1) + ' Hz'], ['Line current', m.I.toFixed(1) + ' A']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); };
    c.then(set); load.addEventListener('input', set);
    c.svg.addEventListener('pointermove', (e) => { const r = c.svg.getBoundingClientRect(), n = cl((e.clientX - r.left - X0) / (r.width - X0 - 10)), m = motor(Math.max(0.0005, 1 - n)), g = $('#th'); g.setAttribute('visibility', 'visible'); g.setAttribute('transform', `translate(${px(m.n, c.w)},0)`); g.querySelector('circle').setAttribute('cy', py(Math.max(0, m.T), 250)); show(m); });
    c.svg.addEventListener('pointerleave', () => { $('#th').setAttribute('visibility', 'hidden'); show(run); });
  })();

  $('#conn').addEventListener('click', (e) => { star = star ? 0 : 1; e.target.textContent = star ? 'Change to delta' : 'Change to star'; $('#connT').textContent = star ? 'Star: the back row is joined. Each winding gets 415 ÷ √3 = 240 V.' : 'Delta: each link joins front to back. Each winding gets the full 415 V.'; });
  $('#swap').addEventListener('click', (e) => { dir = -dir; wave.redraw(); e.target.textContent = dir > 0 ? 'Swap two supply leads' : 'Swap them back'; });

  Anatomy.start({ speed: 30, build });
})();
