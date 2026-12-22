/* Electrica · Anatomy of a distribution transformer
   A 1000 kVA, 11 kV / 433 V, 50 Hz, Dyn11, ONAN oil-immersed transformer with cable boxes, 5 % impedance.
   One unit = 50 mm, y is up, the front is +z, the HV end is -x and the LV end +x.
   Design used for the drawing: 15.6 V a turn, 16 LV turns, 704 HV turns at tap 3, 250 mm limbs at 1.6 T. */
(function () {
  'use strict';
  const { TAU, D2R, cl, sm, lp } = Anatomy.math, ui = Anatomy.ui, $ = (s) => document.querySelector(s), PH = Anatomy.PHASE;

  const TAPS = [[11550, 739], [11275, 722], [11000, 704], [10725, 686], [10450, 669]];
  let tap = 2, tapA = 2, supply = 11000, fault = 0, fa = 0, fb = 0, wt = 0, oil = 0;

  function build(K) {
    const { S, T, add, layer, group } = K, { pol, hole, path, poly, disc, roundRect, extrude, turn, rod, box, tube, merge, stand } = S, M = K.materials, kit = Anatomy.kit(K), { each, cut } = kit;
    const LX = { R: -10, Y: 0, B: 10 }, PHS = ['R', 'Y', 'B'];
    M.coreF = () => K.metal('#8d99a6', 0.4); M.coreS = () => K.metal('#98a3af', 0.36, { map: kit.stripes('#59626c', '#ffffff', 3) });
    M.hvR = () => K.matte('#c4685c', 0.6); M.hvY = () => K.matte('#dcb04a', 0.6); M.hvB = () => K.matte('#6485c2', 0.6);
    M.gel = () => K.matte('#2f62c9', 0.4); M.glass = () => new T.MeshStandardMaterial({ color: K.lin('#dfeef2'), roughness: 0.1, transparent: true, opacity: 0.35 }); M.oilM = () => new T.MeshStandardMaterial({ color: K.lin('#d9a13a'), roughness: 0.2, transparent: true, opacity: 0.28, depthWrite: false });
    M.bag = () => K.matte('#3f4348', 0.6); M.hot = () => new T.MeshBasicMaterial({ color: K.lin('#c8401c'), toneMapped: false }); M.cool = () => new T.MeshBasicMaterial({ color: K.lin('#1f6fb5'), toneMapped: false }); M.red = () => K.matte('#c03028', 0.4);
    const mv = (g, x, y, z) => { g.translate(x || 0, y || 0, z || 0); return g; }, up = (g, x, y, z) => mv(stand(g), x, y, z);         /* a solid built along z, stood upright */
    const alongX = (g, x, y, z) => { g.rotateY(Math.PI / 2); return mv(g, x, y, z); };
    const shell = (w, d, y0, y1, t, r) => { const s = roundRect(w, d, r, 0, 0); s.holes.push(roundRect(w - 2 * t, d - 2 * t, Math.max(0.05, r - t), 0, 0)); return stand(extrude(s, y0, y1)); };

    /* ---- core: packets of different widths make a stepped, nearly round limb ---- */
    {
      const E = layer('coreE', Object.assign({}, cut('steel', -1))), I = layer('coreI', Object.assign({ ex: [0, 0, 0] }, cut('steel', -1)));
      const pk = [[4.8, 0, 0.72], [4.3, 0.72, 1.3], [3.6, 1.3, 1.78], [2.7, 1.78, 2.12], [1.7, 2.12, 2.36]], e = [], t = [];
      pk.forEach(([w, a, b]) => { const h = w / 2, yi = 8.5 - h, yo = 8.5 + h, x = 10 + h, p = [[-x, yi], [-x, -yo], [x, -yo], [x, yi], [10 - h, yi], [10 - h, -yi], [h, -yi], [h, yi], [-h, yi], [-h, -yi], [-10 + h, -yi], [-10 + h, yi]], q = [[-x, yi + 0.03], [x, yi + 0.03], [x, yo], [-x, yo]];
        (a ? [[a, b], [-b, -a]] : [[-b, b]]).forEach(([z0, z1]) => { e.push([p, z0, z1]); t.push([q, z0, z1]); }); });
      e.forEach(([p, a, b]) => add(E, extrude(poly(p), a, b), ['coreF', 'coreS'])); t.forEach(([p, a, b]) => add(I, extrude(poly(p), a, b), ['coreF', 'coreS']));
    }
    /* ---- windings: LV next to the core, HV discs outside, pressboard between ---- */
    PHS.forEach((p) => {
      const x = LX[p], cutB = p === 'B' ? cut('copper') : {}, L = layer('lv' + p, cutB), H = layer('hv' + p, p === 'B' ? cut('B') : {}), N = layer('ins' + p, p === 'B' ? cut('paper') : {}), lv = [], hv = [];
      for (let i = 0; i < 16; i++) { const y = -5.28 + i * 0.704; lv.push(turn([[2.86, y - 0.31], [3.2, y - 0.31], [3.2, y + 0.31], [2.86, y + 0.31]], 56)); }
      for (let i = 0; i < 44; i++) { const y = -5.2 + i * 0.242; if (i === 21 || i === 22) continue; hv.push(turn([[3.72, y - 0.088], [4.6, y - 0.088], [4.6, y + 0.088], [3.72, y + 0.088]], 52)); }
      add(L, up(merge(lv), x), 'copper', { line: false }); add(H, up(merge(hv), x), 'hv' + p, { line: false });
      add(N, up(merge([turn([[2.62, -5.9], [2.7, -5.9], [2.7, 5.9], [2.62, 5.9]], 56), turn([[3.42, -5.9], [3.5, -5.9], [3.5, 5.9], [3.42, 5.9]], 56)]), x), 'press2');
      add(N, up(merge([-5.95, 5.55].map((y) => turn([[2.75, y], [4.55, y], [4.55, y + 0.36], [2.75, y + 0.36]], 56))), x), 'press2');
      add(N, up(merge(each(12, (i, a) => { const q = pol(4.62, a + 0.26), g = box(0.1, 0.3, 11, q[0], q[1], 0); return g; })), x), 'press2', { line: false });
    });
    add(layer('barrier'), merge([-5, 5].map((x) => box(0.1, 11.6, 8.4, x, 0, 0))), 'press2');
    /* ---- clamps, tie rods, lifting eyes ---- */
    {
      const L = layer('clamp');
      [1, -1].forEach((s) => [1, -1].forEach((f) => { add(L, merge([box(27, 3.4, 0.24, 0, s * 8.5, f * 2.62), box(27, 0.24, 1.2, 0, s * 10.1, f * 3.2), box(27, 0.24, 1.2, 0, s * 6.9, f * 3.2)]), 'paint'); add(L, merge([-12.4, -7.6, -2.4, 2.4, 7.6, 12.4].map((x) => { const g = extrude(poly(each(6, (i, a) => pol(0.32, a))), f > 0 ? 2.74 : -2.98, f > 0 ? 2.98 : -2.74); return mv(g, x, s * 8.5, 0); })), 'zinc'); }));
      add(L, merge([-14, 14].flatMap((x) => [2.9, -2.9].map((z) => mv(stand(rod(0.16, -10.6, 10.6, 0, 0, 12)), x, 0, z)))), 'zinc'); add(L, merge([-14, 14].flatMap((x) => [10.4, -10.4].map((y) => box(1.2, 0.3, 7, x, y, 0)))), 'paint');
      [-11, 11].forEach((x) => { const g = new T.TorusGeometry(0.55, 0.16, 10, 28); add(L, mv(g, x, 11, 3.2), 'zinc', { line: false }); });
    }
    /* ---- connections: HV delta at the front, LV star at the back, each lead in its phase colour ---- */
    {
      const D = layer('delta'), W = layer('star'), y0 = 5.6, tb = (p, m, L, r) => add(L, tube(p, r || 0.17, 60, 8), m, { line: false });
      /* end of one winding to the start of the next: R to Y, Y to B, B back to R */
      tb([[-10, -5.4, 4.6], [-9.4, -6.4, 5.3], [-6, -4, 5.7], [-4.6, 3.6, 5.7], [-1.2, 6.1, 5.4], [0, 5.5, 4.6]], 'Y', D); tb([[0, -5.4, 4.6], [0.6, -6.4, 5.3], [4, -4, 5.7], [5.4, 3.6, 5.7], [8.8, 6.1, 5.4], [10, 5.5, 4.6]], 'B', D);
      tb([[10, -5.4, 4.6], [9, -6.6, 5.3], [4, -7.2, 5.6], [-8, -7.2, 5.6], [-13.4, -6, 5.6], [-14.4, 0, 5.4], [-13.2, 5.6, 5.2], [-10, 5.5, 4.6]], 'R', D);
      [['R', -10, -2.8], ['Y', 0, 0], ['B', 10, 2.8]].forEach(([p, x, z], i) => tb([[x, y0, 4.6], [x - 0.5, 6.6, 5.2 + i * 0.12], [Math.min(x - 2, -12), 7.2 + i * 0.4, 5 - i * 0.2], [-14.6, 6.4, (z + 4) / 2], [-15.9, 5, z]], p, D));
      const bar = (p, m) => { const c = new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q)), false, 'catmullrom', 0.05); add(W, new T.TubeGeometry(c, 60, 0.3, 4, false), m, { line: false }); };
      PHS.forEach((p, i) => { const x = LX[p]; bar([[x, 5.4, -3.1], [x, 6.9 + i * 0.25, -4.8], [x + 0.6, 7.2 + i * 0.7, -5.3], [13.6, 7.2 + i * 0.7, -5.3], [14.8, 6, -3.9 + i * 2.6], [15.9, 5, -3.9 + i * 2.6]], p); });
      add(W, box(24.4, 0.7, 0.3, 1.6, -7, -4.9), 'copper'); PHS.forEach((p) => add(W, tube([[LX[p], -5.4, -3.1], [LX[p], -6.4, -4.4], [LX[p], -7, -4.9]], 0.28, 14, 6), 'copper', { line: false })); bar([[13.6, -7, -4.9], [14.8, -6.4, -4], [15.2, 2, 2], [15.9, 5, 3.9]], 'black');
    }
    /* ---- off-circuit tap switch: a shaft from the handle on the cover turns the moving contacts ---- */
    const TP = layer('tapsw'), tapG = [];
    {
      add(TP, box(26, 1.3, 0.35, 0, 8.4, 4.2), 'press2');
      PHS.forEach((p) => { const x = LX[p]; add(TP, merge(each(5, (i) => mv(rod(0.26, 4.36, 4.9), x + (i - 2) * 1.05, 8.4, 0))), 'copper'); each(5, (i) => add(TP, tube([[x + (i - 2) * 1.05, 8.4, 4.7], [x + (i - 2) * 0.8, 7.4, 5.1], [x + (i - 2) * 0.3, 5, 4.95], [x + (i - 2) * 0.12, 0.05 + (i - 2) * 0.12, 4.7]], 0.075, 24, 6), 'hv' + p, { line: false })); const g = group(TP); add(TP, merge([box(0.62, 0.95, 0.5, 0, 8.4, 5.15), box(0.24, 1.2, 0.2, 0, 9.2, 5.15)]), 'brass', { to: g }); tapG.push([g, x]); });
      const rail = group(TP); add(TP, box(23, 0.24, 0.24, 0, 9.75, 5.15), 'board', { to: rail }); tapG.push([rail, 0]);
    }
    const H = layer('handle', { ex: [0, 6, 0] }), hub = group(H, -11, 13.4, 3.6);
    add(H, mv(stand(rod(0.28, 9.9, 14.2)), -11, 0, 3.6), 'zinc'); M.dialT = kit.flatTx(512, 512, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#f4f2ec'; g.strokeStyle = '#1c1a17'; g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 246, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#1c1a17'; g.font = '700 84px "Public Sans", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 5; i++) { const a = (-90 + (i - 2) * 38) * D2R; g.fillText(i + 1, 256 + 178 * Math.cos(a), 256 + 178 * Math.sin(a)); } });
    { const d = new T.CircleGeometry(1.75, 48); d.rotateX(-Math.PI / 2); add(H, mv(d, -11, 13.62, 3.6), 'dialT', { line: false, shadow: false }); add(H, up(turn([[1.75, 0], [1.95, 0], [1.95, 0.3], [1.75, 0.3]], 48), -11, 13.4, 3.6), 'zinc'); add(H, merge([box(0.34, 0.24, 1.5, 0, 0.55, -0.45), stand(rod(0.5, 0.2, 0.8, 0, 0, 24)), mv(stand(rod(0.16, 0.4, 1.4, 0, 0, 14)), 0, 0, 0.9), box(0.34, 0.24, 1.2, 0, 0.55, 0.5)]), 'red', { to: hub }); }

    /* ---- tank, base, rollers, rating plate ---- */
    {
      const L = layer('tank', Object.assign({ ex: [0, -27, 0] }, cut('paint')));
      add(L, shell(32.4, 12.8, -13, 12.7, 0.2, 0.5), 'paint'); add(L, stand(extrude(roundRect(32.4, 12.8, 0.5, 0, 0), -13.3, -13)), 'paint'); add(L, shell(34, 14.4, 12.4, 12.8, 0.98, 0.7), 'paint');
      [1, -1].forEach((f) => add(L, merge([-15, -1.9, 1.9, 15].map((x) => box(0.34, 25, 0.5, x, -0.4, f * 6.62))), 'paint'));
      add(L, merge([-11, 11].flatMap((x) => [box(1, 1.1, 14.6, x, -13.9, 0)]).concat([1, -1].map((z) => box(26, 1, 0.8, 0, -13.8, z * 4.4)))), 'paint');
      [-11, 11].forEach((x) => [5.6, -5.6].forEach((z) => { add(L, mv(rod(1, -0.45, 0.45, 0, 0, 32), x, -15.2, z), 'zinc'); add(L, box(1.5, 0.9, 1.3, x, -14.7, z), 'zinc'); }));
      add(L, merge([-14.6, 14.6].flatMap((x) => [7.1, -7.1].map((z) => { const g = extrude(disc(0.7, [hole(0.32)]), -0.14, 0.14); return mv(g, x, 10.8, z); }))), 'paint');
      const P = layer('plate', { ex: [0, -27, 0] }); M.plateTx = () => { const t = K.canvas(900, 1000, (g, w, h) => { g.fillStyle = '#e9e7e1'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c1a17'; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40); g.fillStyle = '#1c1a17'; g.textBaseline = 'middle'; g.font = '700 58px "Public Sans", Arial, sans-serif'; g.fillText('DISTRIBUTION TRANSFORMER', 52, 88, w - 104); [['kVA', '1000'], ['Volts HV / LV', '11000 / 433'], ['Amperes HV / LV', '52.5 / 1333'], ['Phases / Hz', '3 / 50'], ['Vector group', 'Dyn11'], ['Cooling', 'ONAN'], ['Impedance', '5 %'], ['Oil / winding rise', '50 / 55 °C'], ['Insulation', '75 kVp / 28 kV']].forEach(([a, b], i) => { const y = 180 + i * 90; g.font = '500 42px "Public Sans", Arial, sans-serif'; g.fillText(a, 52, y); g.textAlign = 'right'; g.font = '700 50px "Public Sans", Arial, sans-serif'; g.fillText(b, w - 52, y); g.textAlign = 'left'; g.lineWidth = 2; g.beginPath(); g.moveTo(36, y + 44); g.lineTo(w - 36, y + 44); g.stroke(); }); }); return new T.MeshStandardMaterial({ map: t, metalness: 0.4, roughness: 0.4 }); };
      add(P, box(3.3, 3.7, 0.1, 0, -8, 6.5), 'steel'); const q = new T.PlaneGeometry(3.15, 3.5); add(P, mv(q, 0, -8, 6.57), 'plateTx', { line: false });
    }
    /* ---- cover with its bolts, inspection hatch and fittings ---- */
    {
      const L = layer('cover', Object.assign({ ex: [0, 6, 0] }, cut('press', -1)));
      add(L, stand(extrude(roundRect(34, 14.4, 0.7, 0, 0), 12.9, 13.4)), 'press'); const b = []; for (let x = -16; x <= 16; x += 2.67) [6.8, -6.8].forEach((z) => b.push(mv(stand(rod(0.26, 13.4, 13.75, 0, 0, 6)), x, 0, z))); [-4, -1.3, 1.3, 4].forEach((z) => [-16.6, 16.6].forEach((x) => b.push(mv(stand(rod(0.26, 13.4, 13.75, 0, 0, 6)), x, 0, z)))); add(L, merge(b), 'zinc');
      add(L, stand(extrude(roundRect(6, 4.4, 0.4, -3, 3.8), 13.4, 14, { bev: 0.1 })), 'press');
      const V = layer('prv', { ex: [0, 6, 0] }); add(V, up(turn([[0, 13.4], [1.3, 13.4], [1.3, 13.9], [1, 14], [1, 14.7], [1.25, 14.8], [1.25, 15.1], [0.4, 15.4], [0, 15.4]], 48), 13.6, 0, -3.4), 'red');
      const N = layer('neutral', { ex: [0, 6, 0] }), sh = [[0, 13.4], [0.8, 13.4], [0.8, 14]]; for (let i = 0; i < 4; i++) sh.push([0.5, 14.1 + i * 0.62], [0.95, 14.35 + i * 0.62], [0.95, 14.45 + i * 0.62], [0.5, 14.6 + i * 0.62]); sh.push([0.45, 16.7], [0, 16.7]);
      add(N, up(turn(sh, 40), 13.4, 0, 3.6), 'porcelain', { th: 50 }); add(N, mv(stand(rod(0.2, 16.7, 17.6, 0, 0, 14)), 13.4, 0, 3.6), 'brass'); add(N, up(turn([[0.98, 13.42], [1.7, 13.42], [1.7, 14], [0.98, 14]], 40), 13.4, 0, 3.6), 'black'); add(N, tube([[13.4, 17.2, 3.6], [15, 17, 3.6], [17.4, 15.4, 3.8], [17.6, 13, 4]], 0.14, 30, 6), 'earth', { line: false });
    }
    /* ---- radiators: pressed fins between a top and a bottom header, with valves ---- */
    [['radF', 1], ['radB', -1]].forEach(([n, f]) => {
      const L = layer(n, { ex: [0, -27, f * 9] }), fin = []; [-8.5, 8.5].forEach((x) => {
        for (let i = 0; i < 13; i++) { const s = roundRect(4.6, 20.6, 0.5, 0, 0), g = extrude(s, -0.1, 0.1); g.rotateY(Math.PI / 2); fin.push(mv(g, x + (i - 6) * 0.86, -1.4, f * 10.6)); }
        [8, -10.8].forEach((y) => { add(L, alongX(rod(0.5, -5.7, 5.7, 0, 0, 24), x, y, f * 10.6), 'press'); add(L, mv(rod(0.45, Math.min(f * 6.4, f * 10.6), Math.max(f * 6.4, f * 10.6), 0, 0, 20), x, y, 0), 'press'); add(L, merge([mv(rod(0.8, -0.14, 0.14, 0, 0, 24), x, y, f * 7.1), mv(rod(0.8, -0.14, 0.14, 0, 0, 24), x, y, f * 7.5), box(0.16, 0.16, 1.1, x, y + 1, f * 7.3), box(0.2, 1, 0.2, x, y + 0.5, f * 7.3)]), 'zinc'); });
      }); add(L, merge(fin), 'press', { th: 40 });
    });
    /* ---- conservator with its rubber air cell, oil gauge and breather ---- */
    const CY = 20.4, CR = 2.7;
    {
      const L = layer('cons', Object.assign({ ex: [0, 10, 0] }, cut('press'))), pr = [[0, -10.6], [1.6, -10.4], [2.4, -10], [CR, -9.4], [CR, 9.4], [2.4, 10], [1.6, 10.4], [0, 10.6], [0, 10.4], [1.55, 10.2], [2.3, 9.85], [2.55, 9.35], [2.55, -9.35], [2.3, -9.85], [1.55, -10.2], [0, -10.4]];
      add(L, alongX(turn(pr, 72), -2, CY, 0), 'press'); add(L, merge([-9, 5].flatMap((x) => [box(0.5, 5, 0.5, x, 15.6, 1.7), box(0.5, 5, 0.5, x, 15.6, -1.7), box(0.7, 0.4, 4.6, x, 18, 0)])), 'paint'); add(L, mv(stand(rod(0.5, 0, 0.8, 0, 0, 20)), 3, CY + CR - 0.1, 0), 'zinc');
      const B = layer('bag', { ex: [0, 10, 0] }), o = roundRect(16.5, 2.6, 1.2, 0, 0), g = extrude(o, -1.9, 1.9, { bev: 0.35 }); add(B, mv(g, -2, CY + 0.75, 0), 'bag'); add(B, mv(stand(rod(0.25, CY + 1.6, CY + 3.4, 0, 0, 14)), -8, 0, 0), 'zinc');
      const O = layer('consoil', { ex: [0, 10, 0], hidden: true }); { const s = new T.Shape(); s.absarc(0, 0, 2.5, Math.PI + 0.22, TAU - 0.22, false); s.closePath(); add(O, alongX(extrude(s, -9.4, 9.4), -2, CY, 0), 'oilM', { line: false, shadow: false }); }
      const G = layer('mog', { ex: [0, 10, 0] }); add(G, alongX(rod(1.15, 8.5, 9, 0, 0, 40), 0, CY - 0.4, 0), 'white'); add(G, alongX(turn([[1.15, 8.4], [1.35, 8.4], [1.35, 9.1], [1.15, 9.1]], 40), 0, CY - 0.4, 0), 'black'); add(G, box(0.06, 0.95, 0.14, 9.06, CY - 0.05, 0), 'red', { line: false });
      const R = layer('breather', { ex: [0, 10, 0] }); add(R, tube([[-8, CY + 3.3, 0], [-9.4, CY + 3.6, 0.6], [-14.2, CY + 2.4, 2.8], [-15.3, CY - 2, 4.4], [-15.3, 13, 7.6], [-15.3, 7.4, 8]], 0.24, 70, 10), 'zinc', { line: false });
      add(R, up(merge([turn([[0, 6.6], [0.95, 6.6], [0.95, 7.2], [0, 7.2]], 36), turn([[0, 2.6], [0.95, 2.6], [0.95, 3], [0, 3]], 36)]), -15.3, 0, 8), 'zinc'); add(R, up(turn([[0, 3], [0.72, 3], [0.72, 6.5], [0, 6.5]], 36), -15.3, 0, 8), 'gel'); add(R, up(turn([[0.8, 3], [0.88, 3], [0.88, 6.6], [0.8, 6.6]], 36), -15.3, 0, 8), 'glass', { shadow: false }); add(R, up(turn([[0, 1.2], [0.6, 1.2], [0.75, 1.5], [0.75, 2.6], [0, 2.6]], 36), -15.3, 0, 8), 'oilM', { shadow: false });
    }
    /* ---- Buchholz relay in the pipe that rises to the conservator ---- */
    const BX = 6.4, BY = 15.6, fl = [];
    {
      const P = layer('pipe', { ex: [0, 8, 0] }); add(P, tube([[10.6, 13.4, 0], [10.6, 14.4, 0], [10, 15.05, 0], [8.4, 15.35, 0]], 0.42, 30, 14), 'press', { line: false }); add(P, tube([[4.4, 15.85, 0], [2.8, 16.15, 0], [2, 16.7, 0], [2, 18, 0]], 0.42, 30, 14), 'press', { line: false });
      const L = layer('relay', Object.assign({ ex: [0, 8, 0] }, cut('press', -1))), tilt = (g) => { g.rotateZ(-0.12); return mv(g, BX, BY, 0); };
      add(L, tilt(merge([shell(3, 2.4, -1.25, 1.15, 0.2, 0.35), stand(extrude(roundRect(3, 2.4, 0.35, 0, 0), -1.4, -1.2)), stand(extrude(roundRect(3.3, 2.7, 0.4, 0, 0), 1.15, 1.45, { bev: 0.05 }))])), 'red');
      add(L, tilt(merge([1.5, -1.5].map((x) => alongX(turn([[0.42, -0.5], [0.8, -0.5], [0.8, 0.5], [0.42, 0.5]], 32), x + Math.sign(x) * 0.4, -0.05, 0)))), 'zinc'); add(L, tilt(mv(stand(rod(0.16, 1.45, 2.2, 0, 0, 12)), 0.6, 0, 0)), 'brass'); add(L, tilt(box(1, 0.5, 1, -0.7, 1.65, 0)), 'black');
      const F = layer('floats', { ex: [0, 8, 0] }); [[0.42, 'R'], [-0.62, 'brass']].forEach(([y, m]) => { const g = group(F, BX - 0.75, BY + y, 0); add(F, merge([alongX(rod(0.36, -0.36, 0.36, 0, 0, 24), 1.25, 0, 0), box(1.1, 0.09, 0.09, 0.5, 0, 0)]), m, { to: g }); add(F, mv(rod(0.09, -0.4, 0.4, 0, 0, 12), BX - 0.75, BY + y, 0), 'zinc'); fl.push(g); });
      const G = layer('relayoil', { ex: [0, 8, 0], hidden: true }); const og = group(G, BX, BY - 1.15, 0); add(G, mv(box(2.55, 1, 1.9), 0, 0.5, 0), 'oilM', { to: og, line: false, shadow: false }); fl.push(og);
    }
    /* ---- cable boxes, bushings, marshalling box ---- */
    {
      const bush = (L, x, y, z, s, m) => { const p = [[0, -1.6], [0.36, -1.6], [0.36, -0.4], [0.75, -0.3], [0.75, 0.3]]; for (let i = 0; i < 4; i++) p.push([0.42, 0.4 + i * 0.5], [0.8, 0.58 + i * 0.5], [0.8, 0.68 + i * 0.5], [0.42, 0.84 + i * 0.5]); p.push([0.36, 2.5], [0, 2.5]); const g = turn(p, 32); g.rotateY((s * Math.PI) / 2); add(L, mv(g, x, y, z), 'porcelain', { th: 50 }); const r = rod(0.17, 2.4, 3.3, 0, 0, 14); r.rotateY((s * Math.PI) / 2); add(L, mv(r, x, y, z), m); };
      const HB = layer('hvbush', { ex: [0, -27, 0] }), LB = layer('lvbush', { ex: [0, -27, 0] }); PHS.forEach((p, i) => bush(HB, -16.4, 5, -2.8 + i * 2.8, -1, p)); ['R', 'Y', 'B', 'black'].forEach((p, i) => bush(LB, 16.4, 5, -3.9 + i * 2.6, 1, p));
      const boxS = (w, d, y0, y1) => shell(w, d, y0, y1, 0.16, 0.3), HV = layer('hvbox', Object.assign({ ex: [-10, -27, 0] }, cut('press'))), LV = layer('lvbox', Object.assign({ ex: [10, -27, 0] }, cut('press')));
      [[HV, -20.4, 7.6, 10, -5, 8.8], [LV, 21, 8.8, 12, -7, 9]].forEach(([L, x, w, d, y0, y1]) => { add(L, mv(boxS(w, d, y0, y1), x), 'press'); add(L, mv(stand(extrude(roundRect(w + 0.3, d + 0.3, 0.35, 0, 0), y1, y1 + 0.3, { bev: 0.06 })), x), 'press'); add(L, mv(stand(extrude(roundRect(w, d, 0.3, 0, 0), y0 - 0.2, y0)), x), 'press'); });
      const HC = layer('hvcable', { ex: [-10, -27, 0] }), LC = layer('lvcable', { ex: [10, -27, 0] });
      PHS.forEach((p, i) => { const z = -2.8 + i * 2.8; add(HC, tube([[-19.6, 5, z], [-20.6, 4.6, z], [-21, 3, z * 0.9], [-21, -1.4, z * 0.35], [-21, -3.6, z * 0.16]], 0.2, 40, 8), p, { line: false }); add(HC, merge([0.6, 1.4, 2.2].map((y) => up(turn([[0.2, y], [0.55, y - 0.2], [0.55, y - 0.1], [0.2, y + 0.16]], 24), -21, 0, z * (0.55 + y * 0.12)))), 'red', { line: false }); });
      add(HC, mv(stand(rod(0.75, -9.4, -3.4, 0, 0, 24)), -21, 0, 0), 'black'); add(HC, mv(stand(rod(1.1, -5.5, -4.9, 0, 0, 24)), -21, 0, 0), 'brass');
      ['R', 'Y', 'B', 'black'].forEach((p, i) => { const z = -3.9 + i * 2.6; add(LC, box(2.6, 0.9, 0.24, 20.7, 5, z), 'copper'); add(LC, box(0.9, 4.4, 0.24, 21.6, 3.2, z), 'copper'); [0, 1, 2].forEach((j) => add(LC, tube([[21.6, 2.4 - j * 0.5, z + 0.2], [21 + j * 0.9, 1, z * 0.9], [19 + j * 2.4, -3, z * 0.3], [19 + j * 2.4, -6, z * 0.12]], 0.19, 34, 7), p, { line: false })); });
      add(LC, merge([19, 21.4, 23.8].map((x) => mv(stand(rod(0.8, -10.8, -5.6, 0, 0, 24)), x, 0, 0))), 'black'); add(LC, merge([19, 21.4, 23.8].map((x) => mv(stand(rod(1.05, -7.6, -7, 0, 0, 24)), x, 0, 0))), 'brass');
      const Q = layer('marsh', { ex: [0, -27, 5] }); add(Q, mv(extrude(roundRect(3.3, 6.4, 0.2, 0, 0), 6.7, 8.3), 0, 1.4, 0), 'press'); add(Q, mv(extrude(roundRect(2.9, 6, 0.2, 0, 0), 8.3, 8.45, { bev: 0.04 }), 0, 1.4, 0), 'press');
      M.gauge = kit.flatTx(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.strokeStyle = '#1c1a17'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.fill(); g.stroke(); for (let i = 0; i < 9; i++) { const a = (135 + i * 33.75) * D2R; g.lineWidth = 7; g.beginPath(); g.moveTo(128 + 88 * Math.cos(a), 128 + 88 * Math.sin(a)); g.lineTo(128 + 108 * Math.cos(a), 128 + 108 * Math.sin(a)); g.stroke(); } g.strokeStyle = '#c03028'; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 78 * Math.cos(-2.1), 128 + 78 * Math.sin(-2.1)); g.stroke(); });
      [3, 0.6].forEach((y) => { const c = new T.CircleGeometry(0.95, 36); add(Q, mv(c, 0, y, 8.5), 'gauge', { line: false, shadow: false }); });
    }

    /* ---- flux in the three limbs, and the path of the oil ---- */
    const FX = layer('flux', { hidden: true, top: true }), limbs = {}, yokes = [];
    PHS.forEach((p) => { limbs[p] = [-1.5, -0.5, 0.5, 1.5].map((d) => K.flow(FX, [[LX[p] + d, -8.4, 2.5], [LX[p] + d, 0, 2.5], [LX[p] + d, 8.4, 2.5]], 3, 1.9, '#0b6e69', 'flux', 0.85)); });
    [[-10, 0, 'R', 1], [0, 10, 'B', -1]].forEach(([a, b, p, s]) => [1, -1].forEach((v) => [-1.5, -0.5, 0.5, 1.5].forEach((d, i) => { const y = v * (8.5 + d); yokes.push({ p, s: s * v, f: K.flow(FX, [[a + (v > 0 ? -d : -d) * 1, y, 2.5], [(a + b) / 2, y, 2.5], [b + (v > 0 ? d : d) * 1, y, 2.5]], 2, 1.9, '#0b6e69', 'flux', 0.85) }); })));
    const OF = layer('oilhot', { hidden: true, top: true }), OC = layer('oilcool', { hidden: true, top: true }), hots = [], cools = [];
    [1, -1].forEach((f) => [-10, 0, 10].forEach((x, i) => { const xr = [-11, x < 0 ? 0 : 6.4, 11][i] + (i === 1 ? 0 : 0), rx = i === 1 ? 5.6 * f : [-8.5, 0, 8.5][i] + (i - 1) * 1.6;
      const smooth = (p) => new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q)), false, 'centripetal').getPoints(60).map((v) => [v.x, v.y, v.z]);
      hots.push(K.flow(OF, smooth([[x, -5.5, f * 3.6], [x, 0, f * 3.6], [x, 5.6, f * 3.6], [x, 8, f * 4.6], [(x + rx) / 2, 9.2, f * 5.6], [rx, 8.4, f * 7.4], [rx, 8, f * 10.4]]), 5, 2.4, '#c8401c', 'hot', 0.95));
      cools.push(K.flow(OC, smooth([[rx, 8, f * 10.4], [rx, 6, f * 11.6], [rx, -1, f * 11.8], [rx, -9, f * 11.4], [rx, -10.8, f * 9.4], [(x + rx) / 2, -10.8, f * 6], [x, -9.4, f * 4.2], [x, -5.5, f * 3.6]]), 6, 2.4, '#1f6fb5', 'cool', 0.95)); }));

    /* ================================================================ parts and states */
    const CORE = ['coreE', 'coreI'], LVW = ['lvR', 'lvY', 'lvB'], HVW = ['hvR', 'hvY', 'hvB'], INS = ['insR', 'insY', 'insB', 'barrier'], ACT = [...CORE, ...LVW, ...HVW, ...INS, 'clamp', 'delta', 'star', 'tapsw'];
    const parts = {
      active: { L: ACT, lab: [['clamp', [-13, 10, 3.6], 'Core and windings', 'L']] }, core: { L: CORE, lab: [['coreE', [-12.4, -8.6, 0.7], 'Core', 'L']] },
      lv: { L: LVW, lab: [['lvY', [-3.2, 3, 0], 'LV winding', 'L']] }, hv: { L: HVW, lab: [['hvR', [-14.6, 1, 0], 'HV winding', 'L']] }, ins: { L: INS, lab: [['insB', [10 + 3.5, 5.8, 0], 'Pressboard', 'R']] }, clamps: { L: ['clamp'], lab: [['clamp', [13.4, 8.6, 2.8], 'Clamping frame', 'R']] },
      delta: { L: ['delta'], lab: [['delta', [-4.8, 2, 5.7], 'Delta links', 'L']] }, star: { L: ['star'], lab: [['star', [13, -7, -4.9], 'Star bar', 'R']] }, taps: { L: ['tapsw', 'handle'], lab: [['tapsw', [-10, 8.4, 5.3], 'Tap switch', 'L'], ['handle', [-11, 14.6, 3.6], 'Handle', 'L']] },
      tank: { L: ['tank', 'plate'], lab: [['tank', [-16.2, -6, 6.4], 'Tank', 'L']] }, cover: { L: ['cover'], lab: [['cover', [-17, 13.2, 7], 'Cover', 'L']] }, rads: { L: ['radF', 'radB'], lab: [['radF', [-13.6, -4, 12.9], 'Radiators', 'L']] },
      cons: { L: ['cons', 'bag', 'mog'], lab: [['cons', [-12, CY, 1], 'Conservator', 'L']] }, breather: { L: ['breather'], lab: [['breather', [-15.3, 5, 8.8], 'Breather', 'L']] }, mog: { L: ['mog'], lab: [['mog', [9, CY - 0.4, 1], 'Oil level gauge', 'R']] },
      relay: { L: ['relay', 'floats', 'pipe'], lab: [['relay', [BX, BY + 1, 1.3], 'Buchholz relay', 'R']] }, prv: { L: ['prv'], lab: [['prv', [13.6, 15, -3], 'Pressure relief valve', 'R']] }, marsh: { L: ['marsh'], lab: [['marsh', [1.5, 1, 8.5], 'Marshalling box', 'R']] },
      bush: { L: ['hvbush', 'lvbush'], lab: [['hvbush', [-18, 5.6, 2.8], 'HV bushings', 'L'], ['lvbush', [18, 5.6, 3.9], 'LV bushings', 'R']] }, hvbox: { L: ['hvbox', 'hvcable'], lab: [['hvbox', [-24, 4, 5], 'HV cable box', 'L']] }, lvbox: { L: ['lvbox', 'lvcable'], lab: [['lvbox', [25, 4, 6], 'LV cable box', 'R']] }, neutral: { L: ['neutral'], lab: [['neutral', [13.4, 16, 4.4], 'Neutral and its CT', 'R']] },
      plate: { L: ['plate'], lab: [['plate', [1.6, -8, 6.6], 'Rating plate', 'R']] },
    };
    const OUT = ['tank', 'plate', 'cover', 'prv', 'neutral', 'radF', 'radB', 'cons', 'bag', 'mog', 'breather', 'pipe', 'relay', 'floats', 'hvbush', 'lvbush', 'hvbox', 'lvbox', 'hvcable', 'lvcable', 'marsh', 'handle'], hide = (list, v) => Object.fromEntries(list.map((n) => [n, v || 0]));
    const up0 = Object.fromEntries(['cover', 'prv', 'neutral', 'cons', 'bag', 'mog', 'breather', 'pipe', 'relay', 'floats', 'relayoil', 'consoil', 'handle'].map((n) => [n, [0, 0, 0]]));
    const states = [
      { e: 0, az: 32, el: 20, H: 60, W: 60, at: [0.5, 3, 0], lab: [] },
      { e: 1, az: 30, el: 20, H: 98, W: 108, at: [0, -6, 0],
        lab: [['cons', [-9, CY + 2, 1.6], 'Conservator', 'L'], ['breather', [-15.3, 5, 8.8], 'Breather', 'L'], ['cover', [16.6, 13.2, 5], 'Cover', 'R'], ['relay', [BX + 1.4, BY, 1.2], 'Buchholz relay', 'R'], ['hvR', [-14.6, 0, 1], 'HV winding', 'L'], ['clamp', [13.4, 8.6, 2.8], 'Core and clamps', 'R'], ['tank', [16.2, 10, 5], 'Tank', 'R'], ['radF', [13.6, -4, 12.9], 'Radiator', 'R'], ['hvbox', [-24, 2, 5], 'HV cable box', 'L'], ['lvbox', [25, 0, 6], 'LV cable box', 'R']] },
      { e: 0, F: ['core'], rest: 0, B: { flux: 1 }, az: 10, el: 9, H: 32, W: 36, at: [0, 0, 0],
        lab: [['coreE', [-10, 2, 2.4], 'R limb', 'L'], ['coreE', [10, 2, 2.4], 'B limb', 'R'], ['coreI', [6, 9.6, 2.2], 'Top yoke', 'R', 0.2], ['coreE', [-7.6, -4, 0.6], 'Stepped sides', 'L']] },
      { e: 0, F: ['lv', 'core'], rest: 0, B: { hvR: 0, hvY: 0.1, hvB: 0.1, insB: 0.1, star: 0.12 }, az: 24, el: 16, H: 30, W: 42, at: [-1, 0, 0],
        lab: [['lvR', [-13.2, 1, 0.4], '16 turns of copper', 'L'], ['lvY', [2.4, -2, 2.2], 'LV winding', 'R'], ['coreE', [-10, 6.6, 2.4], 'Core limb', 'L'], ['star', [13.2, -7, -4.8], 'Star bar', 'R']] },
      { e: 0, F: ['hv', 'ins', 'clamps'], rest: 0, B: { coreE: 1, coreI: 1, lvR: 1, lvY: 1, lvB: 1 }, k: { cut: 1 }, az: 22, el: 15, H: 30, W: 47, at: [0, 0, 0],
        lab: [['hvR', [-10, 2, 4.6], 'HV discs', 'L'], ['hvY', [0, 0.05, 4.6], 'Tapping gap', 'L'], ['hvB', [14.2, -2, 0], 'HV in section', 'R'], ['insB', [13.46, 3.4, 0], 'Pressboard barrier', 'R'], ['lvB', [13.1, -4.6, 0], 'LV winding', 'R'], ['barrier', [-5, 5.6, 4.2], 'Phase barrier', 'R'], ['clamp', [-12, -8.6, 2.8], 'Clamping frame', 'L']] },
      { e: 0, F: ['delta', 'star', 'hv'], rest: 0, B: { coreE: 0.12, coreI: 0.12, clamp: 0.06, lvR: 0.3, lvY: 0.3, lvB: 0.3, hvR: 0.75, hvY: 0.75, hvB: 0.75, hvbush: 1, lvbush: 1 }, pos: { hvbush: [0, 0, 0], lvbush: [0, 0, 0] }, az: 14, el: 17, H: 34, W: 56, at: [0, 0, 0],
        lab: [['delta', [-4.8, 2, 5.7], 'Delta link', 'L', 0.72], ['hvbush', [-19.2, 5, 2.8], 'HV terminals', 'L', 0.2], ['lvbush', [19.2, 5, 3.9], 'LV terminals', 'R', 0.2], ['star', [13, -7, -4.9], 'Star point', 'R', 0.76]] },
      { e: 0, F: ['taps'], rest: 0, B: { hvR: 0.9, hvY: 0.25, hvB: 0.25, coreE: 0.1, coreI: 0.1, clamp: 0.12, cover: 0.12 }, pos: up0, az: 20, el: 24, H: 19, W: 21, at: [-9, 7.4, 4],
        lab: [['handle', [-11.6, 14.4, 3.6], 'Handle', 'R'], ['handle', [-12.7, 13.6, 4], 'Tap position', 'L'], ['tapsw', () => [-10 + (tapA - 2) * 1.05, 8.4, 5.4], 'Moving contact', 'R'], ['tapsw', [-12.1, 8.4, 4.9], 'Fixed contacts', 'L'], ['tapsw', [-10.2, 4, 4.95], 'Tapping leads', 'L']] },
      { e: 0, F: ['oilhot', 'oilcool'], rest: 0, B: { tank: 0.13, radF: 0.3, radB: 0.12, hvR: 0.55, hvY: 0.55, hvB: 0.55, coreE: 0.25, coreI: 0.25, cover: 0.08, clamp: 0.08 }, pos: Object.assign({ tank: [0, 0, 0], radF: [0, 0, 0], radB: [0, 0, 0] }, up0), az: 62, el: 12, H: 36, W: 41, at: [0, -1, 1],
        lab: [['oilhot', [10, 2, 3.6], 'Hot oil rises', 'L'], ['oilcool', [10.1, -2, 11.8], 'Cooled oil sinks', 'L', 0.7], ['radF', [12, 5, 12.9], 'Radiator fins', 'R'], ['radF', [8.5, -10.8, 7.3], 'Valve', 'R', 0.82]] },
      { e: 0, F: ['cons', 'breather'], rest: 0, B: { consoil: 1, cover: 0.7, pipe: 1, relay: 0.7 }, k: { cut: 1 }, pos: Object.assign({ tank: [0, 0, 0], hvbox: [0, 0, 0] }, up0), az: 26, el: 14, H: 30, W: 47, at: [-5, 13, 0],
        lab: [['cons', [-2, CY + 2.6, 0], 'Conservator', 'R'], ['bag', [2, CY + 1, 1.9], 'Rubber air cell', 'R'], ['consoil', [-9, CY - 1.4, 0], 'Oil', 'L'], ['mog', [9.1, CY - 0.4, 0.8], 'Oil level gauge', 'R'], ['breather', [-15.3, 4.8, 8.8], 'Silica gel', 'L'], ['breather', [-15.3, 2, 8.7], 'Oil cup', 'L'], ['pipe', [2, 17, 0], 'To the tank', 'R']] },
      { e: 0, F: ['relay'], rest: 0, B: { relayoil: 1 }, k: { cut: 1 }, pos: up0, az: 14, el: 12, H: 7.4, W: 9.4, at: [BX, BY, 0],
        lab: [['floats', [BX + 0.6, BY + 0.5, 0.36], 'Upper float: alarm', 'R'], ['floats', [BX + 0.6, BY - 0.6, 0.36], 'Lower float: trip', 'R', 0.7], ['pipe', [10, 15, 0.4], 'From the tank', 'R', 0.82], ['pipe', [3.4, 16.1, 0.4], 'To the conservator', 'L'], ['relay', [BX - 0.4, BY + 1.95, 0.4], 'Contacts', 'L']] },
      { e: 0, F: ['bush', 'hvbox', 'lvbox', 'neutral'], rest: 0, B: { hvbox: 0.13, lvbox: 0.13, tank: 0.14, cover: 0.2, hvcable: 1, lvcable: 1, marsh: 0.1 }, pos: Object.assign(Object.fromEntries(['hvbush', 'lvbush', 'hvbox', 'lvbox', 'hvcable', 'lvcable', 'tank', 'marsh'].map((n) => [n, [0, 0, 0]])), up0), az: 22, el: 17, H: 46, W: 74, at: [0, 2, 0],
        lab: [['hvbush', [-18, 5.6, 2.8], 'HV bushing', 'L'], ['hvcable', [-21.4, 1, 1.6], 'Termination', 'L', .5], ['hvcable', [-21, -7, 0.7], '11 kV cable', 'L', .62], ['lvbush', [18, 5.6, 3.9], 'LV bushing', 'R'], ['lvcable', [21.6, 4, 4], 'Copper busbar', 'R'], ['lvcable', [23.8, -9, 0.7], 'LV cables', 'R'], ['neutral', [13.4, 16, 4.3], 'Neutral bushing', 'R'], ['neutral', [14.8, 13.7, 4.6], 'Current transformer', 'R']] },
      { e: 0, k: { cut: 1 }, B: { radF: 0, marsh: 0, plate: 0, consoil: 1, breather: 0.35 }, az: 24, el: 17, H: 50, W: 72, at: [0, 3, 0],
        lab: [['cons', [-10, CY + 2, 0], 'Conservator', 'L'], ['hvbox', [-23.8, 0, 0], 'HV cable box', 'L'], ['hvR', [-13.4, -1, 3], 'HV winding', 'L'], ['tank', [-16.1, -10, 0], 'Tank', 'L'], ['relay', [BX + 1.4, BY, 0], 'Buchholz relay', 'R'], ['tapsw', [10, 8.4, 5.2], 'Tap switch', 'R'], ['lvB', [13, 0, 0], 'LV winding', 'R'], ['clamp', [12, -8.6, 2.8], 'Clamping frame', 'R']] },
    ];
    const CORES = 2, CONN = 5, TAPC = 6, RELAY = 9;

    function tick(dt, info) {
      wt += TAU * info.rev * dt; oil += info.rev * dt * 16; const e = { R: Math.cos(wt), Y: Math.cos(wt - TAU / 3), B: Math.cos(wt + TAU / 3) }; info.e = e;
      const wv = (p) => Math.sin(wt - { R: 0, Y: TAU / 3, B: -TAU / 3 }[p]) * 7;
      PHS.forEach((p) => limbs[p].forEach((f, i) => f.move(wv(p) + i * 1.1, e[p] < 0 ? -1 : 1, 0.2 + 1.0 * Math.abs(e[p])))); yokes.forEach(({ p, s, f }, i) => f.move(s * wv(p) + i * 0.7, e[p] * s < 0 ? -1 : 1, 0.2 + 1.0 * Math.abs(e[p])));
      hots.forEach((f, i) => f.move(oil + i * 2)); cools.forEach((f, i) => f.move(oil + i * 3));
      const k = 1 - Math.exp(-dt * 6); tapA += (tap - tapA) * k; tapG.forEach(([g, x]) => { g.position.x = x + (tapA - 2) * 1.05; }); hub.rotation.y = -(tapA - 2) * 38 * D2R;
      fa += ((fault === 1 ? 1 : 0) - fa) * k; fb += ((fault === 2 ? 1 : 0) - fb) * k; fl[0].rotation.z = -0.62 * fa - 0.1 + 0.05 * Math.sin(oil * 2) * fb; fl[1].rotation.z = -0.1 - 0.55 * fb; fl[2].scale.y = lp(2.25, 1.35, fa);
    }
    const sg = (x) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(2);
    function hud(i, info) {
      if (i === 0) return '1000 kVA · 11 kV to 433 V';
      if (i === CORES) return `R ${sg(info.e.R)} · Y ${sg(info.e.Y)} · B ${sg(info.e.B)} · sum 0`;
      if (i === TAPC) return `Tap ${tap + 1} · ${TAPS[tap][0].toLocaleString('en-IN')} V`;
      if (i === RELAY) return ['Healthy: relay full of oil', 'Gas collecting: alarm', 'Oil surge: breaker tripped'][fault];
      return '';
    }
    return { states, parts, tick, hud };
  }

  /* ================================================================ diagrams, sliders and buttons */
  /* Dyn11: the HV triangle, the LV star, and the clock face. HV line voltage at 12, LV line voltage at 11. */
  ui.chart('#clock', 210, (w, h) => {
    const u = Math.min(w / 3, 176), r = u * 0.34, cy = h / 2 - 12, cx = [w / 6, w / 2, (w * 5) / 6], P = (c, a, k) => [cx[c] + r * k * Math.sin(a * D2R), cy - r * k * Math.cos(a * D2R)], C = [PH.R, PH.Y, PH.B], N1 = ['1U', '1V', '1W'], N2 = ['2u', '2v', '2w'];
    const A = [0, 120, 240].map((a) => P(0, a, 1)), B = [-30, 90, 210].map((a) => P(1, a, 1)), ln = (a, b, c, k) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${k || 3}" stroke-linecap="round"/>`, tx = (p, s, dy, a) => `<text x="${p[0]}" y="${p[1] + (dy || 0)}" text-anchor="${a || 'middle'}">${s}</text>`;
    const tick = Array.from({ length: 12 }, (_, i) => { const n = i || 12, on = n === 12 || n === 11; return `<text x="${P(2, i * 30, 1.18)[0]}" y="${P(2, i * 30, 1.18)[1] + 4.5}" text-anchor="middle" ${on ? 'font-weight="700"' : 'opacity=".55"'}>${n}</text>`; }).join('');
    return [0, 1, 2].map((i) => ln(A[i], A[(i + 1) % 3], C[i])).join('') + [0, 1, 2].map((i) => tx(P(0, i * 120, 1.24), N1[i], 5)).join('') + tx([cx[0], h - 8], 'HV: delta')
      + [0, 1, 2].map((i) => ln([cx[1], cy], B[i], C[i])).join('') + `<circle cx="${cx[1]}" cy="${cy}" r="5" fill="#1c1a17"/>` + [0, 1, 2].map((i) => tx(P(1, -30 + i * 120, 1.24), N2[i], 5)).join('') + tx([cx[1] + 10, cy + 18], 'n', 0, 'start') + tx([cx[1], h - 8], 'LV: star')
      + `<circle cx="${cx[2]}" cy="${cy}" r="${r * 1.38}" fill="none" stroke="#b9b3a8"/>` + tick + ln([cx[2], cy], P(2, 0, 0.98), '#1c1a17', 3) + ln([cx[2], cy], P(2, -30, 0.72), '#a8541c', 5) + `<circle cx="${cx[2]}" cy="${cy}" r="4" fill="#1c1a17"/>` + tx([cx[2], h - 8], '11 o’clock');
  });
  const setT = () => { const lv = (supply / TAPS[tap][1]) * 16 * Math.sqrt(3), off = (lv / 433 - 1) * 100; ui.read('#read', [['Supply', supply.toLocaleString('en-IN') + ' V'], ['HV turns', TAPS[tap][1]], ['LV at no load', lv.toFixed(0) + ' V'], ['From 433 V', (off < -0.05 ? '−' : off > 0.05 ? '+' : '') + Math.abs(off).toFixed(1) + ' %']]); };
  ui.pick('#tap', (v) => { tap = +v; setT(); }); ui.slide('#sup', (v) => { supply = v; setT(); });
  ui.pick('#fault', (v) => { fault = +v; $('#faultT').textContent = ['The relay is full of oil and both floats ride high. Nothing is reported.', 'A slow fault, such as a hot joint, breaks oil down into gas. It collects at the top, the upper float sinks with the oil level, and an alarm sounds.', 'A short circuit inside vaporises oil. A surge rushes towards the conservator, tips the lower float, and the circuit breaker is tripped.'][fault]; });

  Anatomy.start({ speed: 30, turn: 0, cut: [[[0, 0, 1], 0]], far: 24, build });
})();
