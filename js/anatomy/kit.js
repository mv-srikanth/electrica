/* Electrica · Anatomy pages: parts and charts that several machines share.
   Anatomy.kit(K) returns ready-made materials and components for the 3D figure.
   Anatomy.ui holds the small charts, sliders and buttons used in the text. */
window.Anatomy = window.Anatomy || {};

(function () {
  'use strict';
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const PHASE = { R: '#b3261e', Y: '#c98a00', B: '#2456a6' };
  Anatomy.PHASE = PHASE;

  Anatomy.kit = function (K) {
    const { S, add, group, T } = K, { pol, hole, path, poly, extrude, turn, rod, box, ball, tube, bolt, merge } = S, M = K.materials;
    const each = (n, f) => Array.from({ length: n }, (_, i) => f(i, (i * TAU) / n));
    const at3 = (r, deg, z) => pol(r, deg * D2R).concat(z);

    /* ---- materials. Neighbouring parts always differ in tone; R, Y, B mean phases only. ---- */
    const stripes = (lo, hi, n) => K.canvas(8, 256, (g, w, h) => { for (let i = 0; i < n; i++) { const y = (i * h) / n; g.fillStyle = hi; g.fillRect(0, y, w, h / n); g.fillStyle = lo; g.fillRect(0, y, w, (h / n) * 0.34); } }, { repeat: [1, 1] });
    Object.assign(M, {
      paint: () => K.matte('#1f4a5e', 0.42, { metalness: 0.12 }), press: () => K.matte('#3b7488', 0.36, { metalness: 0.15 }),
      steel: () => K.metal('#d0d3d6', 0.26), bright: () => K.metal('#eceef0', 0.12), zinc: () => K.metal('#c9c6ba', 0.3), ball: () => K.metal('#98a3ad', 0.1),
      lamF: () => K.metal('#d3d8dc', 0.42), lamS: () => K.metal('#d3d8dc', 0.38, { map: stripes('#6d7075', '#ffffff', 4) }),
      rotF: () => K.metal('#6b7683', 0.45), rotS: () => K.metal('#76818e', 0.4, { map: stripes('#4c545e', '#ffffff', 4) }),
      brass: () => K.metal('#e0b160', 0.2), copper: () => K.metal('#e08a4a', 0.28), copperD: () => K.metal('#a9512a', 0.32),
      enamel: () => K.matte('#c4590f', 0.32, { metalness: 0.4 }), enamelD: () => K.matte('#6b2412', 0.34, { metalness: 0.35 }),
      black: () => K.matte('#26262a', 0.6), carbon: () => K.matte('#33363b', 0.55), fan: () => K.matte('#2f8a4e', 0.45), board: () => K.matte('#efe7d6', 0.55),
      paper: () => K.matte('#ecdfba', 0.8), press2: () => K.matte('#e6d3a3', 0.75), cord: () => K.matte('#f6f1e4', 0.8), earth: () => K.matte('#4f8a3a', 0.5), porcelain: () => K.matte('#8a4b2d', 0.18), white: () => K.matte('#f4f2ec', 0.35),
      force: () => new T.MeshBasicMaterial({ color: K.lin('#f08a2c'), toneMapped: false }), flux: () => new T.MeshBasicMaterial({ color: K.lin('#0b6e69'), toneMapped: false }), airM: () => new T.MeshBasicMaterial({ color: K.lin('#3f7fb0'), toneMapped: false }),
    });
    Object.keys(PHASE).forEach((p) => { M[p] = () => K.matte(PHASE[p], 0.3, { metalness: 0.35 }); });
    const flatTx = (w, h, draw) => () => new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, map: K.canvas(w, h, draw) });
    /* section colours: pale tint with hatching in the part's own colour */
    const CUTS = { paint: ['#e4edf1', '#3b6477'], press: ['#e4edf1', '#3b7488'], steel: ['#f4f4f2', '#6f757c'], copper: ['#f3d2b8', '#b0602c'], copperD: ['#e6bba4', '#8f3a1c'], paper: ['#f3ead0', '#c9b98a'], R: ['#d98a84', PHASE.R], Y: ['#e6c477', PHASE.Y], B: ['#8fa8d4', PHASE.B] };
    const cut = (k, hatch) => ({ cut: true, cutCol: CUTS[k][0], cutInk: CUTS[k][1], hatch: hatch || 1 });

    /* ---- signs: a dot is current towards the reader, a cross is current away; discs for N and S ---- */
    const sign = (cross) => flatTx(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.strokeStyle = '#1c1a17'; g.lineWidth = 10; g.beginPath(); g.arc(64, 64, 56, 0, TAU); g.fill(); g.stroke(); if (cross) { g.beginPath(); g.moveTo(34, 34); g.lineTo(94, 94); g.moveTo(94, 34); g.lineTo(34, 94); g.stroke(); } else { g.fillStyle = '#1c1a17'; g.beginPath(); g.arc(64, 64, 20, 0, TAU); g.fill(); } });
    M.dot = sign(false); M.cross = sign(true);
    ['N', 'S'].forEach((c) => { M['pole' + c] = flatTx(160, 160, (g) => { g.clearRect(0, 0, 160, 160); g.fillStyle = c === 'N' ? '#0b6e69' : '#fff'; g.strokeStyle = '#0b6e69'; g.lineWidth = 9; g.beginPath(); g.arc(80, 80, 70, 0, TAU); g.fill(); g.stroke(); g.fillStyle = c === 'N' ? '#fff' : '#0b6e69'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 92px "Public Sans", Arial, sans-serif'; g.fillText(c, 80, 86); }); });
    const flat = (r) => new T.CircleGeometry(r, 28);
    function signPair(L, r, to) {
      const g = group(L); if (to) to.add(g);
      const d = add(L, flat(r), 'dot', { line: false, shadow: false, to: g }), x = add(L, flat(r), 'cross', { line: false, shadow: false, to: g });
      return { g, show(v) { g.scale.setScalar(Math.max(0.001, Math.sqrt(Math.abs(v)))); d.visible = v >= 0; x.visible = v < 0; } };
    }
    function arrowGeo(len, w) { const h = Math.min(len * 0.45, w * 4), a = new T.CylinderGeometry(w * 0.7, w * 0.7, len - h, 10), b = new T.ConeGeometry(w * 2.1, h, 16); a.translate(0, (len - h) / 2, 0); b.translate(0, len - h / 2, 0); return merge([a, b]); }

    /* ---- deep-groove ball bearing: bore radius a, outside radius b, half width w, n balls ---- */
    function bearing(L, z, a, b, w, n) {
      const h = b - a, ri = a + h * 0.3, ro = b - h * 0.3, rb = (ro - ri) * 0.7, rp = (ri + ro) / 2, k = w * 0.62;
      const groove = (r, s) => each(7, (i) => { const t = -k * 0.9 + (i / 6) * k * 1.8, y = Math.sqrt(Math.max(0, rb * rb - t * t)); return [rp + s * Math.max(Math.abs(r - rp), y), t]; });
      const inner = group(L, 0, 0, z), balls = group(L, 0, 0, z), outer = group(L, 0, 0, z);
      add(L, turn([[a, -w], [ri, -w], [ri, -k], ...groove(ri, -1), [ri, k], [ri, w], [a, w]], 72), 'bright', { to: inner, th: 40 });
      add(L, turn([[b, w], [ro, w], [ro, k], ...groove(ro, 1).reverse(), [ro, -k], [ro, -w], [b, -w]], 72), 'bright', { to: outer, th: 40 });
      add(L, merge(each(n, (i, t) => { const q = pol(rp, t); return ball(rb * 0.97, q[0], q[1], 0); })), 'ball', { to: balls, line: false });
      add(L, turn([[rp - 0.12, -w * 0.36], [rp + 0.12, -w * 0.36], [rp + 0.12, w * 0.36], [rp - 0.12, w * 0.36]], 72), 'brass', { to: balls });
      return { z, spin(a2) { inner.rotation.z = a2; balls.rotation.z = a2 * 0.38; }, part(u) { balls.position.z = z + u * w * 2; outer.position.z = z + u * w * 4.2; }, balls, outer };
    }

    /* ---- slotted stator sheet: n semi-closed slots in a bore ---- */
    const spot = (a, u, r) => [r * Math.cos(a) - u * Math.sin(a), r * Math.sin(a) + u * Math.cos(a)];
    function stator(o) {
      const n = o.slots, p = TAU / n, rb = o.bore, d = o.depth, w0 = o.w0, w1 = o.w1, w2 = o.w2, rs = rb + d;
      const xy = [[-w0, rb], [-w0, rb + 0.14], [-w1, rb + 0.32], [-w2, rs - 0.22], [-w2 * 0.62, rs], [w2 * 0.62, rs], [w2, rs - 0.22], [w1, rb + 0.32], [w0, rb + 0.14], [w0, rb]];
      const bore = () => { const q = []; for (let i = 0; i < n; i++) { const a = i * p; xy.forEach(([u, r]) => q.push(spot(a, u, r))); [0.26, 0.5, 0.74].forEach((f) => q.push(pol(rb, a + f * p))); } return path(q); };
      const sheet = () => S.disc(o.out, [bore()]);
      const inn = xy.slice(2, 8), slot = (i, k) => poly(inn.map(([u, r]) => spot(i * p, u * (k || 1), r)));
      const liner = (i) => poly(inn.map(([u, r]) => spot(i * p, u, r)), [path(inn.map(([u, r]) => spot(i * p, u * 0.86, (rb + 0.32 + rs) / 2 + (r - (rb + 0.32 + rs) / 2) * 0.95)))]);
      /* round wires that fill a slot, for the thin slices */
      const wires = (i, dia) => { const out = []; let row = 0; for (let r = rb + 0.32 + dia; r < rs - dia * 0.55; r += dia * 0.95, row++) { const w = w1 + ((w2 - w1) * (r - rb - 0.32)) / d - dia * 0.6; for (let u = -w + (row % 2 ? dia / 2 : 0); u <= w + 1e-3; u += dia * 1.06) { const q = spot(i * p, u, r); out.push(rod(dia * 0.46, -0.5, 0.06, q[0], q[1], 9)); } } return out; };
      return { sheet, slot, liner, wires, rm: (rb + 0.32 + rs) / 2, pitch: p };
    }

    /* ---- three-phase, four-pole, single-layer concentric winding for 36 slots; one mesh a phase ---- */
    function winding36(o) {
      const p = 10 * D2R, c3 = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z], out = {};
      ['R', 'Y', 'B'].forEach((ph, j) => {
        const list = [], rt = o.tiers[j];
        for (let g = 0; g < 2; g++) for (let c = 0; c < 3; c++) {
          const s0 = j * 6 + g * 18, aA = (s0 + c) * p, aB = (s0 + 11 - c) * p, zt = o.zt - c * 0.6, zs = o.half - 0.1;
          for (const uo of [-0.13, 0.13]) for (const vv of o.v) {
            const rs = o.rs + vv, re = rt + vv * o.squash, da = uo / o.rs, side = (a, s, up) => up.map((z) => c3(a + s * da, rs, z)), mid = (a, s, z) => c3(a + s * da, rs * 0.55 + re * 0.45, z);
            const arc = (z, rev) => { const f = [0.075, 0.18, 0.34, 0.5, 0.66, 0.82, 0.925], q = f.map((t, i) => c3(aA + (aB - aA) * t, re, z * (i === 0 || i === 6 ? 0.965 : 1) + Math.sign(z) * uo)); return rev ? q.reverse() : q; };
            const zm = (zs + zt) / 2 - 0.25;
            list.push(tube([...side(aA, -1, [-zs, -zs / 3, zs / 3, zs]), mid(aA, -1, zm), ...arc(zt), mid(aB, 1, zm), ...side(aB, 1, [zs, zs / 3, -zs / 3, -zs]), mid(aB, 1, -zm), ...arc(-zt, 1), mid(aA, -1, -zm)], o.wire, 140, 6, true));
          }
        }
        out[ph] = merge(list);
      });
      return out;
    }
    const PH_OF = (k) => [['R', 1], ['B', -1], ['Y', 1], ['R', -1], ['B', 1], ['Y', -1]][Math.floor((((k % 36) + 36) % 36) / 3) % 6];

    /* a ring of bolts with hexagon heads facing dir */
    const boltRing = (n, r, a0, z, dir, size, len) => merge(each(n, (i, a) => { const q = pol(r, a + a0); return [...bolt(q[0], q[1], z, dir, size), rod(size * 0.58, Math.min(z, z - dir * len), Math.max(z, z - dir * len), q[0], q[1], 16)]; }).flat());
    /* a rail of feet: elongated holes, webs up to a drum of radius r */
    function feet(L, o, mat) {
      [1, -1].forEach((s) => {
        const rail = S.roundRect(o.w, o.len, 0.5, s * o.x, -o.z0);
        o.holes.forEach((z) => { const h = new T.Path(); h.absarc(s * (o.hx - 0.2), -z, o.hr, Math.PI / 2, Math.PI * 1.5, false); h.absarc(s * (o.hx + 0.2), -z, o.hr, -Math.PI / 2, Math.PI / 2, false); rail.holes.push(h); });
        const g = S.stand(extrude(rail, 0, o.t, { bev: 0.08 })); g.translate(0, o.y, 0); add(L, g, mat);
        o.webs.forEach(([z0, z1]) => add(L, extrude(poly([pol(o.r, (270 + s * o.a0) * D2R), pol(o.r, (270 + s * o.a1) * D2R), [s * (o.x + o.w * 0.1), o.y + o.t], [s * (o.x - o.w * 0.38), o.y + o.t]]), z0, z1), mat));
      });
    }
    return { each, at3, stripes, flatTx, cut, signPair, arrowGeo, bearing, stator, winding36, PH_OF, boltRing, feet, spot, flat };
  };

  /* ================================================================ charts and controls for the text */
  const $ = (s) => document.querySelector(s), cl = (v) => Math.max(0, Math.min(1, v));
  const ui = Anatomy.ui = {};
  /* an SVG drawn at its real width, redrawn when that changes */
  ui.chart = (sel, h, paint, after) => {
    const svg = $(sel), c = { svg, w: 0, h, redraw() { c.w = svg.clientWidth; if (!c.w) return; svg.setAttribute('viewBox', `0 0 ${c.w} ${h}`); svg.setAttribute('height', h); svg.innerHTML = paint(c.w, h, c); if (after) after(c); } };
    const ro = new ResizeObserver(c.redraw); ro.observe(svg); return c;
  };
  /* sine waves over one cycle with a cursor. series: [{ name, color, amp, lag (degrees) }] ; .move(degrees) */
  ui.waves = (sel, series, h) => {
    h = h || 176; const X0 = 8, m = (h - 12) / 2, A = m - 24, y = (s, t) => m - A * (s.amp == null ? 1 : s.amp) * (s.f ? s.f(t) : Math.cos((t - (s.lag || 0)) * D2R));
    let el = null;
    const c = ui.chart(sel, h, (w) => {
      const x1 = w - 104, X = (t) => X0 + (t / 360) * (x1 - X0);
      return `<line x1="${X0}" x2="${x1}" y1="${m}" y2="${m}" class="ax"/>${[0, 90, 180, 270, 360].map((t) => `<text x="${X(t)}" y="${h - 6}" text-anchor="${t ? (t === 360 ? 'end' : 'middle') : 'start'}">${t}°</text><line x1="${X(t)}" x2="${X(t)}" y1="${m - 3}" y2="${m + 3}" class="ax"/>`).join('')}
        ${series.map((s) => `<path d="${Array.from({ length: 181 }, (_, i) => `${i ? 'L' : 'M'}${X(i * 2).toFixed(1)},${y(s, i * 2).toFixed(1)}`).join('')}" stroke="${s.color}"/>`).join('')}<line y1="14" y2="${h - 24}" class="cur"/>
        ${series.map((s) => `<circle r="5" fill="${s.color}" stroke="#fff" stroke-width="2"/>`).join('')}${series.map((s, i) => { const ky = m - ((series.length - 1) * 24) / 2 + i * 24; return `<line x1="${x1 + 12}" x2="${x1 + 28}" y1="${ky}" y2="${ky}" stroke="${s.color}" stroke-width="2.6"/><text x="${x1 + 34}" y="${ky + 4.5}">${s.name}</text>`; }).join('')}`;
    }, (c) => { el = { w: c.w, cur: c.svg.querySelector('.cur'), dots: [...c.svg.querySelectorAll('circle')] }; });
    return { redraw: c.redraw, series, move(deg) { if (!el) return; const t = ((deg % 360) + 360) % 360, x = X0 + (t / 360) * (el.w - 104 - X0); el.cur.setAttribute('x1', x); el.cur.setAttribute('x2', x); series.forEach((s, i) => { el.dots[i].setAttribute('cx', x); el.dots[i].setAttribute('cy', y(s, t)); }); } };
  };
  /* a line chart of y against x with one moving point.
     o: { x: [min, max, ticks, unit], y: [min, max, ticks, unit], lines: [{ pts, color, dash, label, at }], marks: [{ x, y, text, dx, dy, anchor }], read(x) } */
  ui.curve = (sel, h, o) => {
    const L = 46, RR = 14, TP = 16, B = 34;
    const X = (v, w) => L + ((v - o.x[0]) / (o.x[1] - o.x[0])) * (w - L - RR), Y = (v) => TP + (1 - (v - o.y[0]) / (o.y[1] - o.y[0])) * (h - TP - B);
    let pt = null;
    const c = ui.chart(sel, h, (w) => {
      const lines = typeof o.lines === 'function' ? o.lines() : o.lines, marks = typeof o.marks === 'function' ? o.marks() : o.marks || [];
      return `${o.y[2].map((t) => `<line x1="${L}" x2="${w - RR}" y1="${Y(t)}" y2="${Y(t)}" class="${t === o.y[0] ? 'ax' : 'grid'}"/><text x="${L - 7}" y="${Y(t) + 4.5}" text-anchor="end">${t}</text>`).join('')}
      ${o.x[2].map((t, i) => i === o.x[2].length - 2 && X(o.x[2][i + 1], w) - X(t, w) < 8.5 * (`${o.x[2][i + 1]} ${o.x[3] || ''}`.length + `${t}`.length / 2) ? '' : `<text x="${X(t, w)}" y="${h - 13}" text-anchor="${i === o.x[2].length - 1 ? 'end' : i ? 'middle' : 'start'}">${t}${i === o.x[2].length - 1 && o.x[3] ? ' ' + o.x[3] : ''}</text>`).join('')}<text x="${L + 6}" y="${TP + 13}">${o.y[3]}</text>
      ${lines.map((l) => `<path d="${l.pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0], w).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('')}" stroke="${l.color || '#1c1a17'}" ${l.dash ? 'stroke-dasharray="5 4"' : ''}/>${l.label ? `<text x="${X(l.at[0], w)}" y="${Y(l.at[1])}" text-anchor="${l.anchor || 'start'}">${l.label}</text>` : ''}`).join('')}
      ${marks.map((m) => `<circle cx="${X(m.x, w)}" cy="${Y(m.y)}" r="4" fill="#1c1a17"/><text x="${X(m.x, w) + (m.dx || 0)}" y="${Y(m.y) + (m.dy || 0)}" text-anchor="${m.anchor || 'start'}">${m.text}</text>`).join('')}
      <g class="pt"><line class="cur" y2="${h - B}"/><circle r="7" fill="#a8541c" stroke="#fff" stroke-width="2"/></g>`;
    }, () => { if (pt) c.point(pt[0], pt[1]); });
    c.point = (x, y) => { pt = [x, y]; const g = c.svg.querySelector('.pt'); if (!g || !c.w) return; const px = X(x, c.w), py = Y(Math.max(o.y[0], Math.min(o.y[1], y))); g.querySelector('circle').setAttribute('cx', px); g.querySelector('circle').setAttribute('cy', py); const l = g.querySelector('line'); l.setAttribute('x1', px); l.setAttribute('x2', px); l.setAttribute('y1', py); };
    return c;
  };
  ui.read = (sel, rows) => { $(sel).innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); };
  ui.slide = (sel, f) => { const e = $(sel), go = () => f(+e.value); e.addEventListener('input', go); go(); return e; };
  /* one choice from a small set of buttons */
  ui.pick = (sel, f) => { const box = $(sel), bs = [...box.querySelectorAll('button')]; const set = (b) => { bs.forEach((x) => x.setAttribute('aria-pressed', x === b)); f(b.value, b); }; bs.forEach((b) => b.addEventListener('click', () => set(b))); set(bs.find((b) => b.getAttribute('aria-pressed') === 'true') || bs[0]); };
  ui.cl = cl;
})();
