/* Electrica · Anatomy of an alternator
   A 50 kVA, 415 V, 50 Hz, 1500 rpm, four-pole salient-pole alternator with slip rings, star connected, open drip-proof.
   One unit = 20 mm. The shaft runs along z; the engine drives it at +z, the slip rings are at -z, up is +y.
   Stator bore 240 mm, core 200 mm long, 36 slots, 54 turns a phase; shaft height 225 mm.
   The air gap is drawn about 5 mm wide so it can be seen. */
(function () {
  'use strict';
  const { TAU, D2R, cl, lp } = Anatomy.math, ui = Anatomy.ui, $ = (s) => document.querySelector(s), PH = Anatomy.PHASE;

  /* ================================================================ the alternator in numbers
     Per phase: rated 239.6 V, 69.6 A; synchronous reactance 3.0 ohm, resistance neglected in the phasor diagram.
     Open-circuit curve E = 690 If / (3.75 + If): 240 V at 2.0 A, 401 V at 5.2 A. */
  const VR = 415 / Math.sqrt(3), IR = 50000 / (3 * VR), XS = 3, emf = (f) => (690 * f) / (3.75 + f), field = (e) => (3.75 * e) / (690 - e);
  function solve(x, pf, lead, f, avr) {
    const s = Math.sqrt(1 - pf * pf) * (lead ? -1 : 1), I = x * IR, d = I * XS;
    let V, E;
    if (avr) { V = VR; E = Math.hypot(V * pf, V * s + d); f = field(E); } else { E = emf(f); const b = d * s, q = b * b - d * d + E * E; V = q > 0 ? Math.max(0, -b + Math.sqrt(q)) : 0; }
    return { x, I, V, E, f, pf, s, d, P: 3 * V * I * pf, load: Math.atan2(d * pf, V + d * s) / D2R };
  }
  Anatomy.numbers = { solve, emf, field };
  let run = solve(1, 0.8, 0, 5.2, true), rpm = 1500, thR = 0, air = 0;

  function build(K) {
    const { S, T, add, layer, group } = K, { pol, hole, path, poly, disc, roundRect, extrude, turn, rod, box, tube, merge, stand } = S, M = K.materials, kit = Anatomy.kit(K), { each, at3, cut, signPair, PH_OF } = kit;
    M.field = () => K.matte('#c4590f', 0.32, { metalness: 0.4 }); M.pole = () => K.metal('#7d8894', 0.42); M.poleL = () => K.metal('#8a95a1', 0.38, { map: kit.stripes('#525b65', '#ffffff', 4) });
    const st = kit.stator({ slots: 36, bore: 6, depth: 1.5, w0: 0.13, w1: 0.27, w2: 0.42, out: 8.9 });

    /* ---- frame with air outlets, feet, terminal box ---- */
    {
      const L = layer('frame', cut('paint')), seg = (r0, r1, a0, a1) => { const p = []; for (let j = 0; j <= 14; j++) p.push(pol(r1, (a0 + ((a1 - a0) * j) / 14) * D2R)); for (let j = 14; j >= 0; j--) p.push(pol(r0, (a0 + ((a1 - a0) * j) / 14) * D2R)); return poly(p); };
      add(L, turn([[8.9, -5.4], [9.6, -5.4], [9.6, 5.4], [8.9, 5.4]], 128), 'paint');
      [1, -1].forEach((s) => { const z = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)]; add(L, turn([[8.9, s * 7.7], [9.9, s * 7.7], [9.9, s * 8.5], [8.9, s * 8.5]], 128), 'paint'); [[60, 120], [150, 210], [-30, 30], [235, 305]].forEach(([a, b]) => add(L, extrude(seg(8.95, 9.55, a, b), ...z(5.4, 7.7)), 'paint')); for (let q = 0; q < 4; q++) [[31, 59], [121, 149], [211, 234], [306, 329]].forEach(([a, b]) => { if (q < 3) add(L, extrude(seg(8.95, 9.55, a, b), ...z(5.75 + q * 0.62, 5.95 + q * 0.62)), 'paint'); }); });
      kit.feet(L, { x: 7.6, w: 4.2, len: 15, z0: 0, hx: 7.8, holes: [-5.6, 5.6], hr: 0.5, t: 0.9, y: -11.25, r: 9.3, a0: 22, a1: 48, webs: [[3.6, 6.4], [-6.4, -3.6]] }, 'paint');
      const B = layer('tbox', Object.assign({ ex: [0, 5, 0] }, cut('press', -1))), ring = roundRect(10, 8.6, 0.6, 0, 0); ring.holes.push(roundRect(9.2, 7.8, 0.4, 0, 0));
      add(B, stand(extrude(ring, 9.7, 13.4)), 'press'); add(B, stand(extrude(roundRect(10, 8.6, 0.6, 0, 0), 9.5, 9.9)), 'press');
      const D = layer('lid', Object.assign({ ex: [0, 11, 0] }, cut('press', -1))); add(D, stand(extrude(roundRect(10.3, 8.9, 0.7, 0, 0), 13.4, 14.1, { bev: 0.15 })), 'press'); add(D, merge([[-4.3, -3.6], [4.3, -3.6], [-4.3, 3.6], [4.3, 3.6]].map(([x, z]) => stand(rod(0.28, 14.1, 14.28, x, z, 20)))), 'zinc');
      const C = layer('terms', { ex: [0, 5, 0] }), nut = (x, z, y, r) => stand(extrude(poly(each(6, (i, a) => { const q = pol(r, a); return [x + q[0], -z + q[1]]; })), y, y + 0.28));
      add(C, stand(extrude(roundRect(2.2, 7, 0.25, 2.4, 0), 10.2, 10.9, { bev: 0.07 })), 'board'); [-2.4, -0.8, 0.8, 2.4].forEach((z) => { add(C, stand(rod(0.24, 10.9, 12.3, 2.4, -z, 18)), 'brass'); add(C, merge([nut(2.4, z, 10.9, 0.5), nut(2.4, z, 11.5, 0.5)]), 'brass'); });
      ['R', 'Y', 'B', 'black'].forEach((m, i) => { const z = -2.4 + i * 1.6; add(C, tube([[2.2, 11.35, z], [0.9, 11.6, z], [0.1, 10.9, z], [0, 10, z]], 0.17, 24, 8), m, { line: false }); });
      add(C, box(2.6, 1.5, 4.6, -2.6, 10.8, 0), 'fan'); add(C, merge([-1.5, 0, 1.5].map((z) => stand(rod(0.3, 11.55, 11.8, -2.6, -z, 18)))), 'white');
    }
    /* ---- stator core and winding ---- */
    const ZS = 22, lams = [];
    {
      const L = layer('core', Object.assign({ ex: [0, 0, ZS] }, cut('steel', -1))), sh = st.sheet(); add(L, extrude(sh, -5, 4.3), ['lamF', 'lamS']);
      const G = layer('lams', Object.assign({ ex: [0, 0, ZS] }, cut('steel', -1))), one = extrude(sh, -0.06, 0.06); for (let i = 0; i < 6; i++) { const g = group(G); add(G, one, 'lamF', { to: g }); lams.push(g); }
      add(layer('liner', Object.assign({ ex: [0, 0, ZS] }, cut('paper'))), merge(each(36, (i) => extrude(st.liner(i), -5.35, 5.35))), 'paper', { line: false });
      const w = kit.winding36({ rs: 6.92, half: 5, zt: 7.35, tiers: [6.6, 7.45, 8.25], v: [-0.36, -0.12, 0.12, 0.36], squash: 0.85, wire: 0.112 });
      ['R', 'Y', 'B'].forEach((p) => add(layer('w' + p, Object.assign({ ex: [0, 0, ZS] }, cut(p))), w[p], p, { line: false }));
    }
    /* ---- rotor: hub with four poles, field coils, damper bars, shaft ---- */
    const ZR = 50, PA = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2), rot = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
    const shoe = () => { const p = []; for (let j = 0; j <= 16; j++) { const t = (-31 + (62 * j) / 16) * D2R, r = 5.76 - 0.12 * Math.pow(Math.abs(t) / (31 * D2R), 2); p.push([r * Math.cos(t), r * Math.sin(t)]); } return p; };
        const spider = (z0, z1) => { const p = []; PA.forEach((a) => { p.push(...rot([[1.95, -1.42], [4.65, -1.42], [4.78, -2.72], ...shoe(), [4.78, 2.72], [4.65, 1.42], [1.95, 1.42]], a)); }); return extrude(poly(p, [hole(1.6)]), z0, z1); };
    const coilPts = (u, z, r) => { const q = 0.55; return [[-u, -z + q], [-u, z - q], [-u + q * 0.3, z - q * 0.3], [-u + q, z], [u - q, z], [u - q * 0.3, z - q * 0.3], [u, z - q], [u, -z + q], [u - q * 0.3, -z + q * 0.3], [u - q, -z], [-u + q, -z], [-u + q * 0.3, -z + q * 0.3]].map(([y, zz]) => [r, y, zz]); };
    {
      add(layer('poles', { ex: [0, 0, ZR] }), spider(-5, 5), ['pole', 'poleL']);
      const F = layer('field', { ex: [0, 0, ZR] }), list = []; PA.forEach((a) => { for (let k = 0; k < 7; k++) for (let j = 0; j < 4; j++) { const r = 2.62 + k * 0.29, u = 1.62 + j * 0.27; if (u > r * 0.97 - 0.05) continue; const g = tube(coilPts(u, 5.25 + j * 0.27, r), 0.128, 80, 6, true); g.rotateZ(a); list.push(g); } }); add(F, merge(list), 'field', { line: false });
      const D = layer('damper', { ex: [0, 0, ZR] }), bars = []; PA.forEach((a) => [-24, -14.4, -4.8, 4.8, 14.4, 24].forEach((d) => { const q = pol(5.5, a + d * D2R); bars.push(rod(0.13, -5.4, 5.4, q[0], q[1], 14)); })); add(D, merge(bars), 'copper', { th: 50 });
      [1, -1].forEach((s) => add(D, merge(PA.map((a) => { const p = []; for (let j = 0; j <= 10; j++) p.push(pol(5.7, a + (-27 + 5.4 * j) * D2R)); for (let j = 10; j >= 0; j--) p.push(pol(5.28, a + (-27 + 5.4 * j) * D2R)); return extrude(poly(p), Math.min(s * 5.2, s * 5.4), Math.max(s * 5.2, s * 5.4)); })), 'copper'));
      const H = layer('shaft', { ex: [0, 0, ZR] }); add(H, turn([[0, -15.2], [0.9, -15.2], [1, -15.1], [1, -10.9], [1.2, -10.85], [1.2, -9.1], [1.45, -9.05], [1.45, -5.4], [1.6, -5.3], [1.6, 5.3], [1.55, 5.4], [1.55, 8.9], [1.45, 8.95], [1.45, 11.3], [1.4, 11.35], [1.4, 17.2], [1.28, 17.3], [0, 17.3]], 64), 'bright'); add(H, rod(0.28, 17.26, 17.33, 0, 0, 24), 'black');
      add(layer('key', { ex: [0, 0, ZR] }), stand(extrude(roundRect(0.75, 4, 0.37, 0, -14.6), 1, 1.72, { bev: 0.04 })), 'brass');
      const R = layer('rings', { ex: [0, 0, ZR] }); [-12.1, -13.7].forEach((z) => add(R, turn([[1.35, z - 0.5], [2.15, z - 0.5], [2.15, z - 0.12], [2.05, z - 0.06], [2.05, z + 0.06], [2.15, z + 0.12], [2.15, z + 0.5], [1.35, z + 0.5]], 72), 'brass', { th: 40 }));
      add(R, turn([[1, -14.5], [1.36, -14.5], [1.36, -11.3], [1, -11.3]], 64), 'board');
    }
    const bears = [kit.bearing(layer('bearD', { ex: [0, 0, ZR] }), 10.1, 1.45, 3.1, 0.8, 9), kit.bearing(layer('bearN', { ex: [0, 0, ZR] }), -10, 1.2, 2.6, 0.7, 8)];
    {
      const F = layer('fan', { ex: [0, 0, ZR] }); add(F, turn([[1.55, 6.3], [2.4, 6.3], [2.6, 7.7], [7.7, 8.15], [7.7, 8.3], [1.55, 8.3]], 72), 'fan'); add(F, merge(each(12, (i, a) => { const g = extrude(poly([[2.6, 8.1], [7.7, 8.2], [7.7, 6.9], [5, 6.7], [2.6, 6.4]]), -0.07, 0.07); g.rotateX(Math.PI / 2); g.rotateZ(a); return g; })), 'fan');
      /* brush gear on an insulated stud from the end shield */
      const B = layer('brush', { ex: [0, 0, -13] }), H = layer('holder', { ex: [0, 0, -13] });
      [-12.1, -13.7].forEach((z) => [1, -1].forEach((s) => { const a = s * 32 * D2R + Math.PI / 2, put = (g) => { g.rotateZ(a - Math.PI / 2); return g; }; add(B, put(box(0.62, 1.1, 0.72, 0, 2.72, z)), 'carbon'); add(H, put(merge([box(0.14, 0.95, 0.95, -0.42, 3.05, z), box(0.14, 0.95, 0.95, 0.42, 3.05, z), box(0.98, 0.14, 0.95, 0, 3.6, z)])), 'brass'); }));
      add(H, merge([rod(0.24, -14.4, -10.7, 0, 4.1, 16)]), 'zinc'); [-12.1, -13.7].forEach((z) => add(H, box(4.6, 0.3, 0.8, 0, 3.95, z), 'board')); add(H, tube([[1.9, 3.6, -12.1], [2.6, 4.3, -12], [3, 4.6, -11.4], [3, 4.7, -10.7]], 0.1, 24, 6), 'R', { line: false }); add(H, tube([[-1.9, 3.6, -13.7], [-2.6, 4.3, -13.4], [-3, 4.6, -12.2], [-3, 4.7, -10.7]], 0.1, 24, 6), 'black', { line: false });
    }
    /* ---- end shields, slip-ring cover ---- */
    {
      const vent = (n, r, w, h, o) => each(n, (i, a) => { const p = [], da = w / r / 2; for (let j = 0; j <= 8; j++) p.push(pol(r + h / 2, a + o - da + (da * j) / 4)); for (let j = 8; j >= 0; j--) p.push(pol(r - h / 2, a + o - da + (da * j) / 4)); return path(p); });
      const D = layer('shieldD', Object.assign({ ex: [0, 0, 60] }, cut('press', -1))), N = layer('shieldN', Object.assign({ ex: [0, 0, -6] }, cut('press', -1))), C = layer('cover', Object.assign({ ex: [0, 0, -20] }, cut('press')));
      add(D, turn([[8.9, 8.5], [9.9, 8.5], [9.9, 9.1], [9.5, 9.4], [8.9, 9.4]], 128), 'press'); add(D, extrude(disc(8.95, [hole(3.1), ...vent(9, 6.4, 3, 1.9, 0)]), 8.8, 9.4), 'press'); add(D, turn([[3.1, 9], [3.95, 9], [3.95, 11.2], [1.7, 11.2], [1.7, 10.95], [3.1, 10.95]], 96), 'press');
      add(N, turn([[8.9, -8.5], [9.9, -8.5], [9.9, -9.1], [9.5, -9.4], [8.9, -9.4]], 128), 'press'); add(N, extrude(disc(8.95, [hole(2.6), ...vent(9, 6.4, 3, 1.9, 0.2)]), -9.4, -8.8), 'press'); add(N, turn([[2.6, -9], [3.5, -9], [3.5, -10.9], [1.4, -10.9], [1.4, -10.7], [2.6, -10.7]], 96), 'press');
      add(C, turn([[4.9, -9.4], [5.2, -9.4], [5.2, -15.3], [4.9, -15.8], [4.6, -15.9], [4.6, -15.6], [4.9, -15.2]], 96), 'press'); add(C, extrude(disc(4.65, vent(3, 1.7, 1.5, 0.45, 0).concat(vent(6, 2.8, 2, 0.45, 0), vent(8, 3.8, 2.2, 0.45, 0))), -15.9, -15.7), 'press');
      add(layer('boltsD', Object.assign({ ex: [0, 0, 64] }, cut('steel'))), kit.boltRing(6, 9.4, 0.3, 9.4, 1, 0.36, 2.4), 'zinc'); add(layer('boltsN', Object.assign({ ex: [0, 0, -10] }, cut('steel'))), kit.boltRing(6, 9.4, 0.3, -9.4, -1, 0.36, 2.4), 'zinc');
    }

    /* ================================================================ the slice */
    const sl = (n, o) => layer(n, Object.assign({ mod: 'slice' }, o)), signs = [], poles = [], spinners = [], flows = [];
    {
      add(sl('sCore'), extrude(st.sheet(), -0.6, 0), ['lamF', 'lamS']); add(sl('sLiner'), merge(each(36, (i) => extrude(st.slot(i), -0.55, 0.02))), 'paper', { th: 30 });
      const w = { R: [], Y: [], B: [] }; for (let i = 0; i < 36; i++) w[PH_OF(i)[0]].push(...st.wires(i, 0.17)); Object.keys(w).forEach((p) => add(sl('s' + p), merge(w[p]), p, { line: false }));
      const G = sl('sSign', { hidden: true, top: true }); for (let i = 0; i < 36; i++) { const q = pol(st.rm, i * st.pitch), p = signPair(G, 0.42); p.g.position.set(q[0], q[1], 0.12); p.k = i; signs.push(p); }
      const P = sl('sPoles'), F = sl('sField'), D = sl('sDamp'), H = sl('sShaft'), FS = sl('sFieldS', { hidden: true, top: true }); spinners.push(P, F, D, H, FS);
      add(P, spider(-0.6, 0), 'pole'); add(H, extrude(disc(1.58), -0.6, 0.1), 'bright'); add(H, rod(0.18, 0.1, 0.14, 1.05, 0, 20), 'force', { line: false });
      const f = [], d = []; PA.forEach((a, n) => { [1, -1].forEach((s) => { for (let k = 0; k < 7; k++) for (let j = 0; j < 4; j++) { const r = 2.62 + k * 0.29, u = 1.62 + j * 0.27; if (u > r * 0.97 - 0.05) continue; const q = rot([[r, s * u]], a)[0]; f.push(rod(0.128, -0.55, 0.05, q[0], q[1], 12)); } const q = rot([[3.75, s * 2.03]], a)[0], p = signPair(FS, 0.5); p.g.position.set(q[0], q[1], 0.12); p.show((n % 2 ? -1 : 1) * s); }); [-24, -14.4, -4.8, 4.8, 14.4, 24].forEach((g) => { const q = pol(5.5, a + g * D2R); d.push(rod(0.13, -0.55, 0.05, q[0], q[1], 14)); }); });
      add(F, merge(f), 'field', { line: false }); add(D, merge(d), 'copper', { th: 50 });
      /* field lines: out of each N pole, round the stator core, back through the next S pole and the hub */
      const FX = sl('sFlux', { hidden: true, top: true }); spinners.push(FX);
      [0, Math.PI].forEach((ax) => [1, -1].forEach((s) => [3, 9, 15.5, 22, 28.5].forEach((g, i) => {
        const t = g * D2R, u = [0.12, 0.4, 0.68, 0.96, 1.22][i], ry = [8.65, 8.42, 8.18, 7.94, 7.72][i], rh = [1.72, 1.8, 1.88, 1.98, 2.1][i], lim = (r, y) => [r, y];
        const half = [lim(rh + 0.35, u * 0.9), [2.9, u], [4.3, u], [5.2, 5.2 * Math.sin(t) * 0.92], [5.75 * Math.cos(t), 5.75 * Math.sin(t)], [6.4 * Math.cos(t), 6.4 * Math.sin(t)], [7.3 * Math.cos(t), 7.3 * Math.sin(t)]];
        const p = [...half]; for (let j = 0; j <= 10; j++) { const b = t + 3 * D2R + ((Math.PI / 2 - 2 * t - 6 * D2R) * j) / 10; p.push([ry * Math.cos(b), ry * Math.sin(b)]); }
        half.slice().reverse().forEach(([x, y]) => p.push([y, x])); p.push([rh * 0.78, rh * 0.78]); p.push(p[0]);
        const c = new T.CatmullRomCurve3(p.map(([x, y]) => { const q = rot([[x, s * y]], ax)[0]; return new T.Vector3(q[0], q[1], 0.3); }), false, 'centripetal').getPoints(130).map((v) => [v.x, v.y, v.z]);
        flows.push(K.flow(FX, c, 4, 1.6, '#0b6e69', 'flux', 0.38));
      })));
      const O = sl('sPole', { hidden: true, top: true }); [0, 1, 2, 3].forEach((i) => poles.push(add(O, new T.CircleGeometry(0.55, 40), i % 2 ? 'poleS' : 'poleN', { line: false, shadow: false })));
    }

    /* ================================================================ parts and states */
    const onR = (r, d, z) => () => { const q = pol(r, d * D2R + thR); return [q[0], q[1], z]; };
    const WIND = ['wR', 'wY', 'wB', 'sR', 'sY', 'sB', 'sSign'], ROT = ['poles', 'field', 'damper', 'shaft', 'key', 'rings', 'bearD', 'bearN', 'fan'];
    const ph = (p, d, r, n) => ({ L: ['w' + p, 's' + p], lab: [['w' + p, at3(r, d, 7.6), n + ' phase', 'L'], ['s' + p, at3(6.9, { R: 10, Y: 70, B: 130 }[p], 0.1), n + ' phase', 'R']] });
    const parts = {
      frame: { L: ['frame'], lab: [['frame', [-7.2, 6.4, 3], 'Frame', 'L']] },
      stator: { L: ['core', 'lams', 'liner', ...WIND, 'sCore', 'sLiner'], lab: [['core', [-6.3, 6.3, -2], 'Stator', 'L'], ['sCore', at3(8.4, 215, 0), 'Stator', 'L']] },
      core: { L: ['core', 'lams', 'sCore'], lab: [['core', [-6.3, 6.3, -2], 'Stator core', 'L'], ['sCore', at3(8.4, 215, 0), 'Stator core', 'L']] },
      winding: { L: WIND, lab: [['wB', at3(8.3, 135, 7.5), 'Armature winding', 'L'], ['sR', at3(6.9, 10, 0.1), 'Winding', 'R']] },
      phR: ph('R', 55, 6.6, 'R'), phY: ph('Y', 115, 7.45, 'Y'), phB: ph('B', 175, 8.25, 'B'),
      rotor: { L: [...ROT, 'sPoles', 'sField', 'sFieldS', 'sDamp', 'sShaft'], lab: [['poles', [-3.8, 4.2, 2], 'Rotor', 'L'], ['sPoles', onR(5, 0, 0), 'Rotor', 'R']] },
      poles: { L: ['poles', 'sPoles'], lab: [['poles', onR(5.7, 90, 2), 'Pole', 'R'], ['sPoles', onR(5, 0, 0), 'Pole', 'R']] },
      field: { L: ['field', 'sField', 'sFieldS'], lab: [['field', onR(4, 60, 5.6), 'Field coil', 'R'], ['sField', onR(4.2, 30, 0), 'Field coil', 'R']] },
      damper: { L: ['damper', 'sDamp'], lab: [['damper', onR(5.5, 90, 5.4), 'Damper bars', 'R'], ['sDamp', onR(5.5, 14, 0), 'Damper bars', 'R']] },
      rings: { L: ['rings'], lab: [['rings', [-1.5, 1.5, -13.7], 'Slip rings', 'L']] },
      brushes: { L: ['brush', 'holder'], lab: [['brush', [-1.5, 2.6, -13.7], 'Brushes', 'L']] },
      shaft: { L: ['shaft', 'key', 'sShaft'], lab: [['shaft', [0, 1.4, 15], 'Shaft', 'R']] },
      shields: { L: ['shieldD', 'shieldN', 'boltsD', 'boltsN'], lab: [['shieldD', [-5, 6, 9.4], 'Drive-end shield', 'R'], ['shieldN', [-6.6, 6.8, -9], 'Slip-ring-end shield', 'L']] },
      cover: { L: ['cover'], lab: [['cover', [-3.6, 3.7, -13], 'Slip-ring cover', 'L']] },
      bearings: { L: ['bearD', 'bearN'], lab: [['bearD', [-2, 2.2, 10.8], 'Bearing', 'R'], ['bearN', [-1.8, 1.8, -10.6], 'Bearing', 'L']] },
      fan: { L: ['fan'], lab: [['fan', [-5.2, 5.2, 8], 'Fan', 'R']] },
      tbox: { L: ['tbox', 'lid', 'terms'], lab: [['tbox', [-5, 12.5, 3], 'Terminal box', 'L']] },
      avr: { L: ['terms'], lab: [['terms', [-2.6, 11.6, 1], 'Terminals and AVR', 'R']] },
      flux: { L: ['sFlux', 'sPole'], lab: [] },
    };
    const noRot = { poles: 0, field: 0, damper: 0, shaft: 0, key: 0, rings: 0, bearD: 0, bearN: 0, fan: 0 }, states = [
      { e: 0, az: 41, el: 21, H: 48, W: 45, at: [0, 0.8, 0], lab: [] },
      { e: 1, az: 61, el: 28, H: 92, W: 95, at: [0, 1, 20],
        lab: [['cover', [0, 5.2, -13], 'Slip-ring cover', 'R'], ['holder', [0, 4, -13], 'Brush gear', 'R'], ['lid', [4.6, 14, 0], 'Terminal box', 'R'], ['core', [0, 8.9, 0], 'Stator core', 'R'], ['wB', at3(8.3, 75, 7.4), 'Winding', 'R'], ['rings', [0, 2.1, -13], 'Slip rings', 'R'], ['field', [0, 5, 4], 'Rotor', 'R'], ['frame', [-8.6, -10.4, 5], 'Frame', 'L'], ['fan', [-5.6, -5.2, 8], 'Fan', 'L'], ['shieldD', [-8.4, -5, 9.2], 'Drive-end shield', 'L']] },
      { e: 1, F: ['frame'], rest: 0.03, B: { tbox: 1, lid: 1, terms: 1 }, pos: { lid: [0, 6, 0], tbox: [0, 0, 0], terms: [0, 0, 0] }, az: 42, el: 26, H: 48, W: 50, at: [0, 2.5, 0],
        lab: [['lid', [-5, 13.8, 3], 'Lid', 'L'], ['terms', [2.4, 12.3, 2.4], 'Terminals R Y B N', 'R'], ['terms', [-2.6, 11.7, 2], 'Voltage regulator', 'L'], ['frame', at3(9.6, 135, 6.6), 'Air outlet', 'L'], ['frame', [-9, -10.4, 5], 'Foot', 'L'], ['frame', [6.4, -5.8, 8], 'Bore', 'R']] },
      { e: 1, F: ['core', 'liner'], rest: 0.03, B: { liner: 0 }, k: { lam: 1 }, az: 47, el: 21, H: 35, W: 38, at: ['core', 0, 0, 3],
        lab: [['lams', () => [0, 8.9, lams[5].position.z], 'One lamination', 'R'], ['lams', () => { const q = pol(6.8, -50 * D2R); return [q[0], q[1], lams[5].position.z]; }, 'Slot', 'R'], ['lams', () => { const q = pol(6.4, 215 * D2R); return [q[0], q[1], lams[5].position.z]; }, 'Tooth', 'L'], ['core', [-7.4, 5, -3], 'Core back', 'L']] },
      { e: 1, F: ['winding', 'liner'], rest: 0.02, B: { core: 0.08, lams: 0.08, liner: 0.35 }, az: 42, el: 24, H: 32, W: 36, at: ['core', 0, 0, 0],
        lab: [['wR', at3(6.6, 40, 7.6), 'R phase', 'R'], ['wY', at3(7.45, 100, 7.6), 'Y phase', 'R'], ['wB', at3(8.25, 340, 7.6), 'B phase', 'R'], ['wR', at3(7.2, 190, 0), 'Coil side', 'L'], ['wB', at3(8.5, 160, -7.3), 'End winding', 'L']] },
      { e: 1, F: ['poles', 'shaft', 'damper', 'field'], rest: 0.03, B: { fan: 0, bearD: 0.05, bearN: 0.05, rings: 0.3, shieldD: 0, boltsD: 0 }, k: { pull: 1 }, az: 46, el: 24, H: 34, W: 38, at: ['poles', 0, 0, 0.5],
        lab: [['poles', () => { const q = pol(5.7, 90 * D2R); return [q[0], q[1], 1]; }, 'Pole shoe', 'R'], ['damper', () => { const q = pol(5.5, 85.2 * D2R); return [q[0], q[1], 5.4]; }, 'Damper bars', 'R'], ['field', () => coilAt(0), 'Field coil', 'R'], ['poles', at3(2.2, 45, 5), 'Hub', 'L'], ['shaft', [0, -1.4, 14], 'Shaft', 'R'], ['field', () => coilAt(2), 'Field coil', 'L']] },
      { e: 1, F: ['rings', 'brushes', 'shaft'], rest: 0.03, B: { bearN: 0.6, field: 0.08, poles: 0.06, fan: 0, damper: 0.03 }, pos: { brush: [0, 0, ZR], holder: [0, 0, ZR] }, az: -42, el: 24, H: 15, W: 17, at: ['rings', 0, 0.6, -12.6],
        lab: [['rings', [-1.5, 1.52, -13.7], 'Slip ring', 'L'], ['rings', [-1.36, 0.2, -12.9], 'Insulating sleeve', 'L'], ['brush', [-1.7, 2.5, -13.3], 'Carbon brush', 'L'], ['holder', [-1.9, 3.4, -12.1], 'Brush holder', 'R'], ['holder', [0, 4.1, -11], 'Insulated stud', 'R'], ['shaft', [-0.6, -0.6, -15.1], 'Shaft end', 'L']] },
      { mod: 'slice', B: { sFlux: 1, sPole: 1, sSign: 1, sFieldS: 1, sPoles: 0.75 }, az: 83, el: 5, H: 23, W: 26, at: [0, 0, 0],
        lab: [['sR', at3(7.1, 290, 0.1), 'R phase', 'R'], ['sY', at3(7.1, 60, 0.1), 'Y phase', 'R'], ['sB', at3(7.1, 140, 0.1), 'B phase', 'L'], ['sField', onR(3.8, 209, 0.05), 'Field coil', 'L', 0.82]] },
      { e: 0, F: ['rotor', 'winding'], rest: 0.04, B: { frame: 0.1, core: 0.12, lams: 0.12, liner: 0, shieldD: 0.04, shieldN: 0.04, tbox: 0.25, lid: 0.1, terms: 1, brush: 1, holder: 1, cover: 0.05 }, az: 42, el: 20, H: 44, W: 46, at: [0, 0.8, 0],
        lab: [['terms', [-2.6, 11.7, 2], 'Voltage regulator', 'L'], ['holder', [0, 4, -13.4], 'Field current in', 'L'], ['terms', [2.4, 12.3, 0], 'Three-phase output', 'R'], ['shaft', [0, 1.4, 15.5], 'Driven by the engine', 'R']] },
      { e: 1, F: ['shields', 'fan', 'bearings', 'shaft'], rest: 0.02, B: { boltsN: 0, shieldN: 0, poles: 0.05, field: 0.05 }, pos: { shieldD: [0, 0, ZR + 14], boltsD: [0, 0, ZR + 19] }, az: 46, el: 20, H: 45, W: 48, at: ['shaft', 0, 0, 15],
        lab: [['fan', [0, 7.7, 8.2], 'Fan', 'L'], ['bearD', [0, 3.1, 10.1], 'Bearing', 'L'], ['shieldD', at3(6.4, 40, 9.4), 'Air inlet', 'R'], ['shieldD', [0, 3.9, 10.6], 'Bearing housing', 'R'], ['boltsD', at3(9.4, 17, 9.8), 'Bolt', 'R'], ['shaft', [-1, -1, 15.6], 'Shaft', 'L']] },
      { e: 0, k: { cut: 1 }, az: 35, el: 26, H: 47, W: 56, at: [0, 0.8, 0],
        lab: [['rings', [-1.4, 1.5, -13], 'Slip rings', 'L'], ['frame', [-9.3, 0, -3], 'Frame', 'L'], ['core', [-8.2, 0, 1], 'Stator core', 'L'], ['wY', at3(7.5, 100, 7), 'End winding', 'R'], ['field', [-2.2, 4.4, 2], 'Rotor', 'R'], ['fan', [-4.4, 5, 8.2], 'Fan', 'R'], ['shaft', [0, 1.4, 15.5], 'Shaft', 'R'], ['terms', [2.4, 12.3, 1], 'Terminals', 'R']] },
    ];
    const GEN = 7, LOAD = 8, spin = ['poles', 'field', 'damper', 'shaft', 'key', 'rings', 'fan'].map((n) => K.LY[n]).concat(spinners);
    const coilAt = (i) => { const a = PA[i], q = rot([[3.6, 2.4]], a)[0]; return [q[0], q[1], 5.9]; };

    function tick(dt, info) {
      const sp = info.on === GEN ? rpm / 1500 : 1, hold = info.X.pull || 0;
      /* the rotor pauses, square on, while its parts are being pointed out */
      if (hold < 0.05) { thR += info.rev * TAU * dt * sp; } else { const t = Math.round(thR / (Math.PI / 2)) * (Math.PI / 2); thR = lp(thR, t, Math.min(1, hold * dt * 5)); }
      air += info.rev * dt * 10;
      spin.forEach((L) => { L.userData.body.rotation.z = thR; }); bears.forEach((b) => b.spin(thR));
      lams.forEach((g, i) => { g.position.z = 4.36 + i * 0.128 + (info.X.lam || 0) * (i + 1) * 1.05; }); K.LY.lams.userData.lm.visible = (info.X.lam || 0) > 0.03;
      /* a dot where a north pole is passing: the rotor field sweeps past conductors that stand still */
      const wt = 2 * thR - 20 * D2R, e = { R: Math.cos(wt), Y: Math.cos(wt - TAU / 3), B: Math.cos(wt + TAU / 3) }; info.wt = wt; info.e = e;
      signs.forEach((p) => { const [q, s] = PH_OF(p.k); p.show(e[q] * s); });
      flows.forEach((f) => f.move(air * 0.35)); poles.forEach((m, i) => { const q = pol(9.65, thR + PA[i]); m.position.set(q[0], q[1], 0.1); });
      waves.move(wt / D2R);
    }
    const sg = (x) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(0);
    function hud(i, info) {
      if (i === 0) return '1500 rpm, shown ' + Math.round(25 / Math.max(0.001, info.shown)) + '× slower';
      if (i === GEN) { const k = (339 * rpm) / 1500; return `R ${sg(k * info.e.R)} · Y ${sg(k * info.e.Y)} · B ${sg(k * info.e.B)} V`; }
      if (i === LOAD) return `${(run.V * Math.sqrt(3)).toFixed(0)} V · field ${run.f.toFixed(1)} A`;
      return '';
    }
    return { states, parts, tick, hud };
  }

  /* ================================================================ charts, sliders and buttons */
  const waves = ui.waves('#wave', [{ name: 'e R', color: PH.R }, { name: 'e Y', color: PH.Y, lag: 120 }, { name: 'e B', color: PH.B, lag: 240 }]);
  ui.slide('#rpm', (v) => { rpm = v; ui.read('#read1', [['Speed', v + ' rpm'], ['Frequency', ((4 * v) / 120).toFixed(1) + ' Hz'], ['Phase voltage', ((240 * v) / 1500).toFixed(0) + ' V'], ['Line voltage', ((415 * v) / 1500).toFixed(0) + ' V']]); });

  /* phasor diagram of one phase: V along the axis, I at the load angle, E = V + jI Xs */
  let pf = [0.8, 0], avr = true;
  const phasor = ui.chart('#phasor', 250, (w, h) => {
    const m = run, k = Math.min((w - 130) / 430, (h - 62) / 300), x0 = 24, y0 = h - 24 - 90 * Math.min((w - 130) / 430, (h - 62) / 300), P = (x, y) => [x0 + x * k, y0 - y * k];
    const O = [x0, y0], V = P(m.V, 0), I = P(m.I * 2.1 * m.pf, -m.I * 2.1 * m.s), E = P(m.V + m.d * m.s, m.d * m.pf);
    const L = (a, b, c, d) => { const L2 = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L2 < 6) return ''; const u = [(b[0] - a[0]) / L2, (b[1] - a[1]) / L2], q = [b[0] - u[0] * 11, b[1] - u[1] * 11]; return `<line x1="${a[0]}" y1="${a[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${c}" stroke-width="2.6" ${d ? 'stroke-dasharray="6 4"' : ''}/><polygon points="${b} ${q[0] - u[1] * 5},${q[1] + u[0] * 5} ${q[0] + u[1] * 5},${q[1] - u[0] * 5}" fill="${c}"/>`; };
    const t = (p, dx, dy, s, a) => `<text x="${p[0] + dx}" y="${p[1] + dy}" text-anchor="${a || 'start'}">${s}</text>`;
    return L(O, V, '#1c1a17') + L(O, I, '#a8541c') + L(V, E, '#0b6e69') + L(O, E, '#2456a6') + t(V, 8, 5, `V ${m.V.toFixed(0)} V`) + (m.I > 4 ? t(I, 6, m.s < 0 ? -6 : 15, `I ${m.I.toFixed(0)} A`) + t([(V[0] + E[0]) / 2, (V[1] + E[1]) / 2], 10, 4, `I Xs ${m.d.toFixed(0)} V`) : '') + t(E, 0, -10, `E ${m.E.toFixed(0)} V`, 'middle');
  });
  const set = () => {
    run = solve(+$('#load').value / 100, pf[0], pf[1], +$('#fld').value / 10, avr); if (avr) $('#fld').value = run.f * 10; $('#fld').disabled = avr; phasor.redraw();
    ui.read('#read', [['Line voltage', (run.V * Math.sqrt(3)).toFixed(0) + ' V'], ['Line current', run.I.toFixed(0) + ' A'], ['Field', run.f.toFixed(1) + ' A'], ['Power', (run.P / 1000).toFixed(1) + ' kW'], ['Load angle', run.load.toFixed(0) + '°']]);
  };
  ui.pick('#pf', (v) => { pf = [[1, 0], [0.8, 0], [0.8, 1]][+v]; set(); }); ui.pick('#avr', (v) => { avr = v === '1'; set(); });
  ['#load', '#fld'].forEach((s) => $(s).addEventListener('input', set));

  Anatomy.start({ speed: 28, build });
})();
