/* Electrica · Anatomy of a DC motor
   A 1.5 kW, 220 V, 1500 rpm, two-pole DC shunt motor, S1 duty, Class F, drip-proof with its own fan.
   One unit = 10 mm. The shaft runs along z; the drive end is +z, the commutator end is -z, up is +y.
   16 slots, 16 coils and 16 commutator segments, so that one coil can be followed all the way round.
   The air gap is drawn 1.5 mm wide so it can be seen. */
(function () {
  'use strict';
  const { TAU, D2R, cl, lp } = Anatomy.math, ui = Anatomy.ui, $ = (s) => document.querySelector(s);

  /* ================================================================ the motor in numbers
     V = 220 V, Ra = 1.9 ohm with brushes, field 489 ohm; at full load Ia = 8.19 A, 1500 rpm, 9.55 N·m, 78.9 % */
  const V = 220, RA = 1.9, RF = 489, IFN = V / RF, WN = 157.08, IAN = 8.19, KF = (V - IAN * RA) / WN, TROT = KF * IAN - 1500 / WN;
  /* flux against field current, with a little saturation, as a fraction of its rated value */
  const phi = (f) => (f * 1.6) / (0.6 + f);
  function motor(T, f) { const k = KF * phi(f), ia = (T + TROT) / k, eb = V - ia * RA, w = eb / k, If = IFN * f, pin = V * (ia + If), out = T * w; return { T, f, ia, eb, w, n: (w * 60) / TAU, If, il: ia + If, pin, out, eff: out / pin, cua: ia * ia * RA, cuf: V * If, rot: TROT * w }; }
  Anatomy.numbers = { motor };
  let run = motor(1500 / WN, 1), dir = 1, thR = 0, air = 0;

  function build(K) {
    const { S, T, add, layer, group } = K, { pol, hole, path, poly, disc, roundRect, extrude, turn, rod, box, tube, merge, stand } = S, M = K.materials, kit = Anatomy.kit(K), { each, at3, cut, signPair, spot } = kit;
    const NS = 16, P = TAU / NS;
    M.field = () => K.matte('#6b2412', 0.36, { metalness: 0.35 }); M.arm = () => K.matte('#d0691c', 0.3, { metalness: 0.45 }); M.pole = () => K.metal('#aab2ba', 0.4); M.poleL = () => K.metal('#aab2ba', 0.38, { map: kit.stripes('#5d646c', '#ffffff', 4) });
    M.seg = () => K.metal('#e8965a', 0.16); M.mica = () => K.matte('#f3ead0', 0.7); M.hot = () => K.matte('#0b6e69', 0.35, { metalness: 0.2 });

    /* ---- yoke: a thick steel ring that is also part of the magnetic path; feet, eye, plate, terminal box ---- */
    {
      const L = layer('yoke', cut('paint'));
      add(L, turn([[8.3, -9], [10, -9], [10, 9], [8.3, 9]], 128), 'paint');
      kit.feet(L, { x: 8, w: 4, len: 15.5, z0: 0, hx: 8, holes: [-6, 6], hr: 0.5, t: 0.9, y: -11.2, r: 9.7, a0: 22, a1: 46, webs: [[4.2, 6.8], [-6.8, -4.2]] }, 'paint');
      add(L, merge([-3, 3].flatMap((z) => [90, 270].map((d) => { const a = d * D2R, g = merge([rod(0.75, 0, 0.12), extrude(poly(each(6, (i, t) => pol(0.6, t))), 0.12, 0.6, { bev: 0.05 })]); g.rotateX(-Math.PI / 2); if (d === 270) g.rotateZ(Math.PI); g.translate(0, d === 90 ? 10 : -10, z); return g; }))), 'zinc');
      const E = layer('eye', { ex: [0, 4, 0] }), ring = new T.TorusGeometry(0.95, 0.25, 14, 40); ring.translate(0, 11.5, 0); add(E, ring, 'zinc', { line: false }); add(E, stand(rod(0.7, 9.8, 10.6, 0, 0, 28)), 'zinc');
      const B = layer('tbox', Object.assign({ ex: [-7, 0, 0] }, cut('press', -1)));
      const g1 = extrude(roundRect(6, 5.4, 0.5, 0, 0.4), 9.6, 12.6), g2 = extrude(roundRect(6.3, 5.7, 0.6, 0, 0.4), 12.6, 13.2, { bev: 0.12 }); [g1, g2].forEach((g) => { g.rotateY(-Math.PI / 2); add(B, g, 'press'); });
      const gl = merge([S.stand(extrude(poly(each(6, (i, a) => pol(0.95, a))), -3.6, -2.3, { bev: 0.06 }))]); gl.translate(-11.1, 0, 0); add(B, gl, 'brass');
      add(B, tube([[-11.1, -3.4, 0], [-11.1, -5.2, 0.1], [-11.3, -7.2, 0.6], [-12, -9, 1.6]], 0.55, 30, 14), 'black');
    }
    /* ---- two field poles with their coils ---- */
    const PO = layer('poles', cut('steel', -1)), FC = layer('field', cut('copperD'));
    [1, -1].forEach((s) => {
      const c = (s * Math.PI) / 2, arc = (r, a0, a1, n) => each(n + 1, (i) => pol(r, c + (a0 + ((a1 - a0) * i) / n) * D2R));
      const p = [...arc(5.3, -54, 54, 20), ...arc(6.05, 54, 24, 4), pol(8.32, c + 17.5 * D2R), pol(8.32, c), pol(8.32, c - 17.5 * D2R), ...arc(6.05, -24, -54, 4)];
      add(PO, extrude(poly(s > 0 ? p : p), -6, 6), ['pole', 'poleL']);
      const list = []; for (let k = 0; k < 6; k++) for (let j = 0; j < 5; j++) { const r = 6.32 + k * 0.3, u = 2.75 + j * 0.29 - (k < 1 ? 0 : 0), z = 6.35 + j * 0.29, q = 0.35 + j * 0.25; const pts = [[-u, -z + q], [-u, z - q], [-u + q * 0.3, z - q * 0.3], [-u + q, z], [u - q, z], [u - q * 0.3, z - q * 0.3], [u, z - q], [u, -z + q], [u - q * 0.3, -z + q * 0.3], [u - q, -z], [-u + q, -z], [-u + q * 0.3, -z + q * 0.3]].map(([x, zz]) => [x, s * r, zz]); if (Math.hypot(u, r) < 8.2) list.push(tube(pts, 0.135, 84, 6, true)); }
      add(FC, merge(list), 'field', { line: false });
    });

    /* ---- armature: 16 open-mouthed slots, coils, commutator, shaft ---- */
    const ZR = 46, sl = [[-0.22, 5.15], [-0.22, 4.95], [-0.5, 4.78], [-0.42, 3.5], [0.42, 3.5], [0.5, 4.78], [0.22, 4.95], [0.22, 5.15]];
    const armS = () => { const q = []; for (let i = 0; i < NS; i++) { const a = i * P; sl.forEach(([u, r]) => q.push(spot(a, u, r))); [0.2, 0.35, 0.5, 0.65, 0.8].forEach((f) => q.push(pol(5.15, a + f * P))); } return poly(q, [hole(1.5), ...each(6, (i, a) => { const c = pol(2.35, a); return hole(0.4, c[0], c[1]); })]); };
    {
      add(layer('acore', { ex: [0, 0, ZR] }), extrude(armS(), -6, 6), ['rotF', 'rotS']);
      const W = layer('awind', { ex: [0, 0, ZR] }), H = layer('coil', { ex: [0, 0, ZR] }), c3 = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z];
      /* coil k: top side in slot k, bottom side 7 slots on; ends on segments k and k + 1 (lap winding) */
      const list = []; for (let k = 0; k < NS; k++) {
        const a = k * P, b = a + 7 * P, sg = a + 3.5 * P, hot = k === 0, g = [];
        for (const v of [-0.17, 0.17]) for (const u of [-0.15, 0.15]) {
          const rt = 4.45 + v, rbm = 3.82 + v, ua = u / 4.4, end = (z, s) => [0.14, 0.32, 0.5, 0.68, 0.86].map((f) => c3(lp(a, b, f) + ua, lp(rt, rbm, f) - 0.15, s * (z + 0.85 * Math.sin(f * Math.PI))));
          g.push(tube([c3(a + ua, rt, -5.8), c3(a + ua, rt, 0), c3(a + ua, rt, 5.8), c3(a + ua + 0.04, rt, 6.7), ...end(7.1, 1), c3(b + ua - 0.04, rbm, 6.7), c3(b + ua, rbm, 5.8), c3(b + ua, rbm, 0), c3(b + ua, rbm, -5.8), c3(b + ua - 0.04, rbm, -6.6), ...[0.16, 0.34].map((f) => c3(lp(b, sg + P / 2, f * 2) + ua * 0.6, lp(rbm, 2.9, f * 2), -7 - f * 2.4)), c3(sg + P / 2, 2.75, -8.7), c3(sg + P / 2, 2.72, -9.4)], hot ? 0.15 : 0.14, 120, 6));
          g.push(tube([c3(a + ua, rt, -5.8), c3(a + ua + 0.04, rt, -6.6), ...[0.16, 0.34].map((f) => c3(lp(a, sg - P / 2, f * 2) + ua * 0.6, lp(rt, 3.05, f * 2), -7.15 - f * 2.4)), c3(sg - P / 2, 2.8, -8.7), c3(sg - P / 2, 2.72, -9.4)], hot ? 0.15 : 0.14, 34, 6));
        }
        if (hot) add(H, merge(g), 'hot', { line: false }); else list.push(...g);
      }
      add(W, merge(list), 'arm', { line: false });
      /* binding bands hold the coil ends against centrifugal force */
      add(layer('bands', { ex: [0, 0, ZR] }), merge([7.35, -6.95].map((z) => turn([[4.62, z - 0.28], [4.74, z - 0.28], [4.74, z + 0.28], [4.62, z + 0.28]], 72))), 'cord', { th: 40 });
      const C = layer('comm', { ex: [0, 0, ZR] }), sg = (r0, r1, z0, z1) => { const g = 0.055, out = []; for (let i = 0; i < NS; i++) { const a0 = i * P + g / 1, a1 = (i + 1) * P - g, q = []; for (let j = 0; j <= 5; j++) q.push(pol(r1, a0 + ((a1 - a0) * j) / 5)); for (let j = 5; j >= 0; j--) q.push(pol(r0, a0 + ((a1 - a0) * j) / 5)); out.push(extrude(poly(q), z0, z1)); } return merge(out); };
      add(C, sg(1.95, 2.75, -13, -9.2), 'seg'); add(C, sg(2.4, 3.05, -9.7, -9.0), 'seg');
      add(layer('mica', { ex: [0, 0, ZR] }), turn([[1.35, -13.2], [2.66, -13.2], [2.66, -9.1], [1.35, -9.1]], 72), 'mica');
      const A = layer('shaft', { ex: [0, 0, ZR] });
      add(A, turn([[0, -17.2], [1.0, -17.2], [1.05, -17.1], [1.05, -14.1], [1.35, -14.05], [1.35, -6.1], [1.5, -6.05], [1.5, 6.05], [1.35, 6.1], [1.35, 9.6], [1.25, 9.65], [1.25, 14.05], [1.2, 14.1], [1.2, 18.4], [1.08, 18.5], [0, 18.5]], 64), 'bright');
      add(A, rod(0.25, 18.46, 18.53, 0, 0, 24), 'black'); add(layer('key', { ex: [0, 0, ZR] }), stand(extrude(roundRect(0.7, 3.4, 0.35, 0, -16.2), 0.85, 1.5, { bev: 0.04 })), 'brass');
    }
    const bears = [kit.bearing(layer('bearD', { ex: [0, 0, ZR] }), 12.6, 1.25, 3.1, 0.8, 8), kit.bearing(layer('bearN', { ex: [0, 0, ZR] }), -15.1, 1.05, 2.6, 0.7, 8)];

    /* ---- brush gear: rocker ring, box holders, carbon brushes, springs, flexible leads ---- */
    {
      const R = layer('rocker', Object.assign({ ex: [0, 0, -13] }, cut('press', -1))), B = layer('brush', { ex: [0, 0, -13] }), F = layer('pig', { ex: [0, 0, -13] });
      add(R, turn([[4.7, -13.7], [5.5, -13.7], [5.5, -13.1], [4.7, -13.1]], 96), 'press');
      [1, -1].forEach((s) => {
        const bx = (w, h, d, x, y, z) => box(w, h, d, s * x, y, z);
        add(R, bx(0.9, 0.5, 2.6, 5.05, 0, -12.2), 'press');
        [[0.62, 0], [-0.62, 0]].forEach(([y]) => add(R, bx(1.7, 0.16, 2.5, 4.1, y, -11.2), 'brass')); [-12.4, -10].forEach((z) => add(R, bx(1.7, 1.4, 0.14, 4.1, 0, z), 'brass'));
        add(B, bx(1.75, 1.06, 2.2, 3.66, 0, -11.2), 'carbon');
        const sp = each(60, (i) => { const t = i / 59, a = t * TAU * 4; return [s * (4.58 + t * 0.62), 0.28 * Math.cos(a), -11.2 + 0.28 * Math.sin(a)]; }); add(B, tube(sp, 0.045, 160, 5), 'zinc', { line: false });
        add(F, tube([[s * 4.5, 0.3, -11.2], [s * 5.2, 1.1, -11], [s * 6.2, 1.4, -10.6], [s * 7.1, 0.8, -9.8], [s * 7.5, 0.2, -8.8]], 0.12, 40, 8), 'arm', { line: false });
      });
    }
    /* ---- end covers and fan ---- */
    {
      const vents = (n, r, w, h) => each(n, (i, a) => { const p = []; const da = w / r / 2; for (let j = 0; j <= 8; j++) p.push(pol(r + h / 2, a - da + (2 * da * j) / 8)); for (let j = 8; j >= 0; j--) p.push(pol(r - h / 2, a - da + (2 * da * j) / 8)); return path(p); });
      const D = layer('coverD', Object.assign({ ex: [0, 0, 64] }, cut('press', -1))), N = layer('coverN', Object.assign({ ex: [0, 0, -23] }, cut('press', -1)));
      add(D, turn([[9.2, 8.95], [10, 8.95], [10, 11.4], [9.6, 11.8], [9.2, 11.8]], 128), 'press'); add(D, extrude(disc(9.25, [hole(3.1), ...vents(8, 6.6, 3.2, 1.7)]), 11.2, 11.8), 'press'); add(D, turn([[3.1, 11.4], [3.9, 11.4], [3.9, 13.7], [1.5, 13.7], [1.5, 13.45], [3.1, 13.45]], 96), 'press');
      /* commutator-end cover has four windows, so the brushes can be reached */
      const win = [45, 135, 225, 315].map((d) => { const p = [], c = d * D2R, w = 26 * D2R; for (let j = 0; j <= 8; j++) p.push(pol(10, c + w + ((90 * D2R - 2 * w) * j) / 8)); for (let j = 8; j >= 0; j--) p.push(pol(9.2, c + w + ((90 * D2R - 2 * w) * j) / 8)); return poly(p); });
      win.forEach((q) => add(N, extrude(q, -14.6, -10.2), 'press')); add(N, turn([[9.2, -10.2], [10, -10.2], [10, -8.95], [9.2, -8.95]], 128), 'press'); add(N, turn([[9.2, -15.3], [10, -15.3], [10, -14.6], [9.2, -14.6]], 128), 'press');
      add(N, extrude(disc(9.25, [hole(2.6), ...vents(6, 6.4, 3.4, 1.6)]), -15.3, -14.7), 'press'); add(N, turn([[2.6, -14.5], [3.4, -14.5], [3.4, -16.4], [1.3, -16.4], [1.3, -16.05], [2.6, -16.05]], 96), 'press');
      add(layer('boltsD', Object.assign({ ex: [0, 0, 69] }, cut('steel'))), kit.boltRing(4, 9.6, Math.PI / 4, 11.8, 1, 0.42, 4), 'zinc');
      add(layer('boltsN', Object.assign({ ex: [0, 0, -29] }, cut('steel'))), kit.boltRing(4, 9.6, 0, -15.3, -1, 0.42, 6), 'zinc');
      const F = layer('fan', { ex: [0, 0, ZR] });
      add(F, turn([[1.35, 7.95], [2.2, 7.95], [2.4, 9.3], [7.4, 9.75], [7.4, 9.9], [1.35, 9.9]], 72), 'fan'); add(F, merge(each(10, (i, a) => { const g = extrude(poly([[2.2, 9.6], [7.4, 9.75], [7.4, 8.5], [4.9, 8.35], [2.3, 8.0]]), -0.08, 0.08); g.rotateX(Math.PI / 2); g.rotateZ(a); return g; })), 'fan');
    }

    /* ================================================================ the slice */
    const sln = (n, o) => layer(n, Object.assign({ mod: 'slice' }, o)), spinners = [], slotSign = [], forces = [];
    {
      add(sln('sYoke'), turn([[8.3, -0.8], [10, -0.8], [10, 0], [8.3, 0]], 128), 'paint');
      const Pk = sln('sPoles'), Fk = sln('sField'), FS = sln('sFieldS', { hidden: true, top: true });
      [1, -1].forEach((s) => {
        const c = (s * Math.PI) / 2, arc = (r, a0, a1, n) => each(n + 1, (i) => pol(r, c + (a0 + ((a1 - a0) * i) / n) * D2R));
        add(Pk, extrude(poly([...arc(5.3, -54, 54, 20), ...arc(6.05, 54, 24, 4), pol(8.32, c + 17.5 * D2R), pol(8.32, c), pol(8.32, c - 17.5 * D2R), ...arc(6.05, -24, -54, 4)]), -0.8, 0), 'pole');
        [1, -1].forEach((h) => { const w = []; for (let k = 0; k < 6; k++) for (let j = 0; j < 5; j++) { const x = 2.75 + j * 0.29, y = 6.32 + k * 0.3; if (Math.hypot(x, y) < 8.2) w.push(rod(0.135, -0.7, 0.05, h * x, s * y, 12)); } add(Fk, merge(w), 'field', { line: false }); const p = signPair(FS, 0.62); p.g.position.set(h * 3.3, s * 6.95, 0.2); p.h = h; slotSign.push(Object.assign(p, { field: 1 })); });
      });
      const A = sln('sArm'), W = sln('sWind'), H = sln('sShaft'), SG = sln('sSign', { hidden: true, top: true }), FO = sln('sForce', { hidden: true, top: true }); spinners.push(A, W, H);
      add(A, extrude(armS(), -0.8, 0), 'rotF');
      add(W, merge(each(NS, (i, a) => [[0, 4.42], [0, 3.86]].map(([u, r]) => { const q = [[-0.4, 0.23], [0.4, 0.23], [0.36, -0.23], [-0.36, -0.23]].map(([x, y]) => spot(a, x, r + y)); return extrude(poly(q), -0.7, 0.05); })).flat()), 'arm');
      add(H, extrude(disc(1.48), -0.8, 0.1), 'bright'); add(H, rod(0.18, 0.1, 0.14, 1.0, 0, 20), 'force', { line: false });
      const ar = kit.arrowGeo(1.5, 0.11);
      for (let i = 0; i < NS; i++) { const p = signPair(SG, 0.46); p.i = i; slotSign.push(p); const g = group(FO); add(FO, ar, 'force', { line: false, to: g, shadow: false }); forces.push(g); }
    }
    /* field lines: N pole at the top, down through the armature, back round both sides of the yoke */
    const FX = sln('sFlux', { hidden: true, top: true }), flows = [];
    [1, -1].forEach((s) => [0.45, 1.3, 2.1].forEach((d, i) => {
      const xg = [0.9, 2.6, 4.0][i], rY = [9.7, 9.2, 8.7][i], p = [[s * d, 8.4], [s * d * 1.02, 7], [s * lp(d, xg, 0.75), 5.9], [s * xg, Math.sqrt(27 - xg * xg)], [s * xg * 0.93, 3], [s * xg * 0.9, 0], [s * xg * 0.93, -3], [s * xg, -Math.sqrt(27 - xg * xg)], [s * lp(d, xg, 0.75), -5.9], [s * d * 1.02, -7], [s * d, -8.4]];
      const a0 = -Math.PI / 2 + s * Math.asin((d + 0.5) / rY), a1 = Math.PI / 2 - s * Math.asin((d + 0.5) / rY), e = s > 0 ? a1 : a1 - TAU, b = s > 0 ? a0 : a0; for (let j = 0; j <= 22; j++) p.push(pol(rY, lp(b, s > 0 ? e : -Math.PI * 1.5 + Math.asin((d + 0.5) / rY), j / 22)));
      p.push(p[0]); const c = new T.CatmullRomCurve3(p.map(([x, y]) => new T.Vector3(x, y, 0.3)), false, 'centripetal').getPoints(150).map((v) => [v.x, v.y, v.z]);
      flows.push(K.flow(FX, c, 6, 1.7, '#0b6e69', 'flux', 0.55));
    }));
    const PL = sln('sPole', { hidden: true, top: true }); [[0, 11.2, 'poleN'], [0, -11.2, 'poleS']].forEach(([x, y, m]) => { const g = new T.CircleGeometry(0.85, 40); g.translate(x, y, 0.1); add(PL, g, m, { line: false, shadow: false }); });
    /* the brushes, drawn at the axis where the armature currents change over */
    const BR = sln('sBrush', { hidden: true }); [1, -1].forEach((s) => add(BR, box(1.3, 0.8, 0.5, s * 6.1, 0, 0.1), 'carbon'));

    /* ================================================================ parts and states */
    const onR = (r, d, z) => () => { const q = pol(r, d * D2R + thR); return [q[0], q[1], z]; };
    const ARM = ['acore', 'awind', 'coil', 'bands', 'comm', 'mica', 'shaft', 'key', 'bearD', 'bearN', 'fan'];
    const parts = {
      yoke: { L: ['yoke', 'eye', 'sYoke'], lab: [['yoke', [-7.2, 7, 5], 'Yoke', 'L'], ['sYoke', at3(9.2, 200, 0), 'Yoke', 'L']] },
      poles: { L: ['poles', 'sPoles'], lab: [['poles', [-3.6, 4.2, 6], 'Pole shoe', 'L'], ['sPoles', [1, 7.4, 0], 'Field pole', 'R']] },
      field: { L: ['field', 'sField', 'sFieldS'], lab: [['field', [-3.6, 7, 6.6], 'Field coil', 'L'], ['sField', [3.6, 6.9, 0], 'Field coil', 'R']] },
      armature: { L: [...ARM, 'sArm', 'sWind', 'sShaft'], lab: [['acore', [-3.6, 3.6, 2], 'Armature', 'L'], ['sArm', at3(2.6, 200, 0), 'Armature', 'L']] },
      acore: { L: ['acore', 'sArm'], lab: [['acore', [-3.6, 3.6, 2], 'Armature core', 'L'], ['sArm', at3(2.6, 200, 0), 'Armature core', 'L']] },
      awind: { L: ['awind', 'coil', 'bands', 'sWind', 'sSign'], lab: [['awind', [-3, 3.6, -7], 'Armature winding', 'L'], ['sWind', onR(4.2, 45, 0), 'Conductors', 'R']] },
      coil: { L: ['coil'], lab: [['coil', onR(4.6, 0, 3), 'One coil', 'R']] },
      comm: { L: ['comm', 'mica'], lab: [['comm', [-1.9, 1.9, -11], 'Commutator', 'L']] },
      brushes: { L: ['brush', 'rocker', 'pig', 'sBrush'], lab: [['brush', [-3.8, 0.5, -11], 'Brush', 'L'], ['sBrush', [6.4, 0, 0.3], 'Brush axis', 'R']] },
      shaft: { L: ['shaft', 'key', 'sShaft'], lab: [['shaft', [0, 1.2, 16], 'Shaft', 'R']] },
      bearings: { L: ['bearD', 'bearN'], lab: [['bearD', [-2, 2.2, 13.3], 'Bearing', 'R'], ['bearN', [-1.8, 1.8, -15.7], 'Bearing', 'L']] },
      covers: { L: ['coverD', 'coverN', 'boltsD', 'boltsN'], lab: [['coverD', [-6, 6.6, 11.8], 'Drive-end cover', 'R'], ['coverN', [-7, 7, -15], 'Commutator-end cover', 'L']] },
      fan: { L: ['fan'], lab: [['fan', [-5, 5, 9.7], 'Fan', 'R']] },
      tbox: { L: ['tbox'], lab: [['tbox', [-13, 2, 1], 'Terminal box', 'L']] },
      force: { L: ['sForce'], lab: [] },
    };
    const none = { tbox: 0.03, eye: 0.03 }, states = [
      { e: 0, az: 40, el: 20, H: 45, W: 43, at: [0, 0, 0.5], lab: [] },
      { e: 1, az: 60, el: 28, H: 92, W: 95, at: [0, 0, 22],
        lab: [['coverN', [0, 10, -12], 'Commutator-end cover', 'R'], ['brush', [0, 5.4, -13.4], 'Brush gear', 'R'], ['yoke', [0, 10, 3], 'Yoke', 'R'], ['comm', [0, 2.7, -11], 'Commutator', 'R'], ['acore', [0, 5.2, 0], 'Armature', 'R'], ['fan', [0, 7.4, 9.7], 'Fan', 'R'], ['tbox', [-13, -2, 0], 'Terminal box', 'L'], ['poles', [-4.2, -4, 6], 'Field pole', 'L'], ['bearD', [-2.8, -1.4, 13], 'Bearing', 'L'], ['coverD', [-8.6, -4.8, 11.6], 'Drive-end cover', 'L']] },
      { e: 1, F: ['yoke'], rest: 0.03, B: { poles: 0.12, field: 0.12 }, az: 42, el: 20, H: 42, W: 44, at: [0, 0, 0],
        lab: [['yoke', [0, 9.2, 9], 'Thick steel ring', 'R'], ['yoke', [-8.5, 5, 0], 'Yoke', 'L'], ['eye', [0, 12.4, 0], 'Lifting eye', 'L'], ['yoke', [0, 10.6, 3], 'Pole bolt', 'R'], ['yoke', [-9.4, -10.3, 3], 'Foot', 'L']] },
      { e: 1, F: ['poles', 'field'], rest: 0.03, B: { yoke: 0.14 }, az: 40, el: 20, H: 31, W: 34, at: [0, 0, 0],
        lab: [['poles', [0, 8.2, 6], 'Pole core', 'R'], ['poles', at3(5.8, 48, 6), 'Pole shoe', 'R'], ['field', [-3.9, 7, 4], 'Field coil', 'L'], ['poles', at3(5.3, 100, 6), 'Pole face', 'L'], ['field', [-3.9, -7, 5], 'South-pole coil', 'L']] },
      { e: 1, F: ['acore', 'shaft'], rest: 0.03, B: { awind: 0, coil: 0, bands: 0, comm: 0.1, mica: 0, fan: 0, bearD: 0.1, bearN: 0.1, coverD: 0, boltsD: 0, key: 1 }, az: 44, el: 22, H: 30, W: 34, at: ['acore', 0, 0, 1],
        lab: [['acore', onR(4.3, 90, 6), 'Slot', 'R'], ['acore', onR(4.7, 125, 6), 'Tooth', 'L'], ['acore', onR(2.35, 0, 6), 'Air hole', 'R'], ['acore', [-4.6, -2, -3], 'Laminated core', 'L'], ['shaft', [0, -1.2, 16], 'Shaft', 'R']] },
      { e: 1, F: ['awind', 'comm'], rest: 0.03, B: { acore: 0.1, shaft: 0.25, fan: 0, coverD: 0, boltsD: 0, bearD: 0, bearN: 0.05 }, az: -48, el: 20, H: 27, W: 30, at: ['acore', 0, 0, -2.6],
        lab: [['coil', onR(4.6, 0, -4), 'One coil', 'U'], ['bands', [0, 4.7, -6.95], 'Binding band', 'R'], ['awind', [-2.6, 2.4, -8.4], 'Coil ends', 'L'], ['comm', [-2.2, 1.6, -11.5], 'Commutator', 'L'], ['awind', [-3.6, -2.6, 0], 'Conductors in slots', 'R']] },
      { e: 1, F: ['comm', 'brushes'], rest: 0.03, B: { awind: 0.14, coil: 1, shaft: 0.7, acore: 0.05, bearN: 0.03, fan: 0, bands: 0.05 }, pos: { rocker: [0, 0, ZR], brush: [0, 0, ZR], pig: [0, 0, ZR] }, az: -38, el: 26, H: 16, W: 18, at: ['comm', 0, 0, -11],
        lab: [['comm', [-1.4, 2.3, -11], 'Copper segment', 'L'], ['mica', [0, 2.66, -13.1], 'Mica between', 'L'], ['brush', [-2.95, 0.55, -11.6], 'Carbon brush', 'L'], ['brush', [-4.9, 0.3, -11.2], 'Spring', 'R'], ['rocker', [0, 5.4, -13.5], 'Rocker ring', 'R'], ['pig', [6.2, 1.4, -10.6], 'Flexible lead', 'R']] },
      { mod: 'slice', B: { sFlux: 0.75, sPole: 1, sSign: 1, sFieldS: 1, sForce: 1, sBrush: 1, sYoke: 0.8 }, az: 83, el: 5, H: 27, W: 30, at: [0, 0, 0],
        lab: [['sField', [3.6, 7, 0], 'Field coil', 'R', 0.2], ['sForce', [-3, -1.5, 0.2], 'Force', 'L', 0.8], ['sBrush', [6.4, 0, 0.3], 'Brush axis', 'R'], ['sYoke', at3(9.1, 160, 0), 'Yoke', 'L']] },
      { e: 0, F: ['armature'], rest: 0.05, B: { yoke: 0.1, poles: 0.2, field: 0.2, coverD: 0.05, coverN: 0.05, brush: 1, rocker: 0.4, tbox: 0.05 }, az: 42, el: 20, H: 40, W: 48, at: [0, 0, 0.5],
        lab: [['acore', [-3.6, 3.6, 2], 'Armature', 'L'], ['comm', [-1.9, 1.9, -11], 'Commutator', 'L'], ['shaft', [0, 1.2, 16], 'Shaft', 'R']] },
      { e: 1, F: ['covers', 'fan', 'bearings'], rest: 0.03, B: { shaft: 0.8, acore: 0.05, awind: 0.05, bearN: 1, boltsN: 0, coverN: 0 }, pos: { coverD: [0, 0, ZR + 17], fan: [0, 0, ZR], boltsD: [0, 0, ZR + 22] }, az: 46, el: 20, H: 44, W: 48, at: ['shaft', 0, 0, 18],
        lab: [['fan', [0, 7.4, 9.7], 'Fan', 'L'], ['bearD', [0, 3.1, 12.6], 'Bearing', 'L'], ['coverD', [0, 3.9, 13], 'Bearing housing', 'R'], ['coverD', at3(6.6, 45, 11.8), 'Air opening', 'R'], ['boltsD', [6.8, 6.8, 12.2], 'Bolt', 'R'], ['shaft', [-0.8, -0.9, 16], 'Shaft', 'L']] },
      { e: 0, k: { cut: 1 }, az: 34, el: 26, H: 46, W: 57, at: [0, 0, 0.5],
        lab: [['coverN', [-9.6, 0, -15], 'Brush window', 'L'], ['brush', [-3.8, 0.5, -11], 'Brush', 'L'], ['yoke', [-9.2, 0, -2], 'Yoke', 'L'], ['field', [-0.2, 7.4, 6.8], 'Field coil', 'R'], ['poles', [0, 6.6, 3], 'Pole', 'R'], ['acore', [-2.6, 4.4, 1], 'Armature', 'R'], ['fan', [-4, 5, 9.7], 'Fan', 'R'], ['shaft', [0, 1.2, 16.4], 'Shaft', 'R']] },
    ];
    const TORQUE = 7;

    const spin = ARM.slice(0, 8).concat('fan').map((n) => K.LY[n]).concat(spinners);
    function tick(dt, info) {
      const sp = info.rev * TAU * Math.min(1.3, run.w / WN); thR += dir * sp * dt; air += info.rev * dt * 14;
      spin.forEach((L) => { L.userData.body.rotation.z = thR; }); bears.forEach((b) => b.spin(thR));
      flows.forEach((f) => f.move(air * 0.45)); FX.userData.extra.forEach((m) => { m.linewidth = 0.7 + 1.1 * run.f; });
      const mag = Math.min(1.1, 0.3 + (0.7 * run.ia) / IAN);
      /* the brushes keep the current pattern still in space: with N at the top, conductors under N carry current one way, under S the other */
      let k = 0; slotSign.forEach((p) => {
        if (p.field) { p.show(p.h); return; }
        const a = p.i * P + thR, y = Math.sin(a), edge = cl(Math.abs(y) / 0.16), v = Math.sign(y) * -dir * edge * mag, q = pol(4.14, a); p.g.position.set(q[0], q[1], 0.22); p.show(v);
        const f = forces[k++], B = cl((Math.abs(y) - 0.55) / 0.12), w = pol(3.05, a); f.position.set(w[0], w[1], 0.24); f.rotation.z = a + (dir < 0 ? Math.PI : 0); f.scale.setScalar(Math.max(0.001, B * mag * run.f));
      });
    }
    const slow = (info) => 'shown ' + Math.round(25 / Math.max(0.001, info.shown)) + '× slower';
    function hud(i, info) {
      if (i === 0) return '1500 rpm, ' + slow(info);
      if (i === TORQUE) return `Armature ${run.ia.toFixed(1)} A · torque ${(run.T).toFixed(1)} N·m`;
      if (i === 8) return `Back EMF ${run.eb.toFixed(0)} V · ${Math.round(run.n)} rpm`;
      return '';
    }
    return { states, parts, tick, hud };
  }

  /* ================================================================ chart, sliders and buttons */
  let field = 1;
  const curve = ui.curve('#ts', 236, { x: [0, 20, [0, 5, 10, 15, 20], 'N·m'], y: [0, 2500, [0, 500, 1000, 1500, 2000, 2500], 'rpm'],
    lines: () => [...(field < 0.995 ? [{ pts: [0, 20].map((t) => [t, motor(t, 1).n]), color: '#8f887c', dash: 1, label: 'full field', at: [19.6, motor(19, 1).n - 150], anchor: 'end' }] : []), { pts: Array.from({ length: 41 }, (_, i) => [i / 2, motor(i / 2, field).n]) }] });
  const set = () => { field = +$('#fld').value / 100; run = motor(+$('#load').value, field); curve.redraw(); curve.point(run.T, run.n);
    ui.read('#read', [['Speed', Math.round(run.n) + ' rpm'], ['Back EMF', run.eb.toFixed(0) + ' V'], ['Armature', run.ia.toFixed(1) + ' A'], ['Field', run.If.toFixed(2) + ' A'], ['Efficiency', run.T ? (run.eff * 100).toFixed(0) + ' %' : '0 %']]); };
  ['#load', '#fld'].forEach((s) => $(s).addEventListener('input', set)); set();
  $('#rev').addEventListener('click', (e) => { dir = -dir; e.target.textContent = dir > 0 ? 'Reverse the armature current' : 'Change it back'; });

  Anatomy.start({ speed: 30, build });
})();
