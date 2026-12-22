/* Electrica · Anatomy pages: small geometry helpers.
   Everything is built along the z axis (the machine's shaft). One unit = 10 mm. */
window.Anatomy = window.Anatomy || {};

Anatomy.shapes = function (T) {
  'use strict';
  const TAU = Math.PI * 2;
  const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

  /* ---- flat outlines ---- */
  const hole = (r, x, y) => { const p = new T.Path(); p.absarc(x || 0, y || 0, r, 0, TAU, true); return p; };
  const path = (pts) => { const p = new T.Path(); pts.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q[0], q[1])); p.closePath(); return p; };
  const poly = (pts, holes) => { const s = new T.Shape(); pts.forEach((q, i) => s[i ? 'lineTo' : 'moveTo'](q[0], q[1])); s.closePath(); (holes || []).forEach((h) => s.holes.push(h)); return s; };
  const disc = (r, holes) => { const s = new T.Shape(); s.absarc(0, 0, r, 0, TAU, false); (holes || []).forEach((h) => s.holes.push(h)); return s; };
  const roundRect = (w, h, r, x, y) => {
    const s = new T.Shape(), l = (x || 0) - w / 2, b = (y || 0) - h / 2;
    s.moveTo(l + r, b); s.lineTo(l + w - r, b); s.absarc(l + w - r, b + r, r, -Math.PI / 2, 0, false);
    s.lineTo(l + w, b + h - r); s.absarc(l + w - r, b + h - r, r, 0, Math.PI / 2, false);
    s.lineTo(l + r, b + h); s.absarc(l + r, b + h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(l, b + r); s.absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };

  /* ---- solids ---- */
  /* push an outline from z0 to z1; o.bev = chamfer, o.twist = skew in radians over the length */
  function extrude(shape, z0, z1, o) {
    o = o || {};
    const b = o.bev || 0;
    const g = new T.ExtrudeGeometry(shape, { depth: z1 - z0 - 2 * b, steps: o.steps || 1, curveSegments: o.seg || 48,
      bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 });
    g.translate(0, 0, z0 + b);
    if (o.twist) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = o.twist * ((p.getZ(i) - z0) / (z1 - z0) - 0.5), c = Math.cos(a), s = Math.sin(a), x = p.getX(i), y = p.getY(i);
        p.setXY(i, x * c - y * s, x * s + y * c);
      }
      g.computeVertexNormals();
    }
    return g;
  }
  /* spin a closed [r, z] outline round the shaft. Corners stay crisp, shallow bends shade smoothly. */
  function turn(prof, seg) {
    seg = seg || 96;
    let area = 0;
    prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length]; area += p[0] * q[1] - q[0] * p[1]; });
    const P = area < 0 ? prof.slice().reverse() : prof, n = P.length;
    const nor = P.map((p, i) => { const q = P[(i + 1) % n], dr = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dr, dz) || 1; return [dz / l, -dr / l]; });
    const mix = (a, b) => { const d = a[0] * b[0] + a[1] * b[1]; if (d < 0.8) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const pos = [], nrm = [], uv = [];
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n];
      if (a[0] < 1e-6 && b[0] < 1e-6) continue;
      const na = mix(nor[i], nor[(i + n - 1) % n]), nb = mix(nor[i], nor[(i + 1) % n]);
      for (let j = 0; j < seg; j++) {
        const t0 = (j / seg) * TAU, t1 = ((j + 1) / seg) * TAU, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
        const v = (p, m, c, s, u) => { pos.push(p[0] * c, p[0] * s, p[1]); nrm.push(m[0] * c, m[0] * s, m[1]); uv.push(u, p[1]); };
        if (a[0] > 1e-6) { v(a, na, c0, s0, t0); v(a, na, c1, s1, t1); v(b, nb, c1, s1, t1); }
        if (b[0] > 1e-6) { v(a, na, c0, s0, t0); v(b, nb, c1, s1, t1); v(b, nb, c0, s0, t0); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return g;
  }
  const rod = (r, z0, z1, x, y, seg) => { const g = new T.CylinderGeometry(r, r, z1 - z0, seg || 32); g.rotateX(Math.PI / 2); g.translate(x || 0, y || 0, (z0 + z1) / 2); return g; };
  const box = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x || 0, y || 0, z || 0); return g; };
  const ball = (r, x, y, z) => { const g = new T.SphereGeometry(r, 28, 20); g.translate(x, y, z); return g; };
  const tube = (pts, r, seg, rad, closed) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), !!closed, 'centripetal'), seg, r, rad || 8, !!closed);
  /* hexagon-head bolt pointing along z; dir = +1 when its head faces +z */
  const bolt = (x, y, z, dir, r) => {
    r = r || 0.62;
    const a0 = Math.atan2(y, x), hex = poly([0, 1, 2, 3, 4, 5].map((i) => { const q = pol(r, a0 + (i * TAU) / 6); return [x + q[0], y + q[1]]; }));
    return dir > 0 ? [rod(r * 1.25, z, z + 0.12, x, y, 28), extrude(hex, z + 0.12, z + 0.12 + r * 0.8, { bev: 0.05 })]
      : [rod(r * 1.25, z - 0.12, z, x, y, 28), extrude(hex, z - 0.12 - r * 0.8, z - 0.12, { bev: 0.05 })];
  };
  /* join many small solids into one mesh, which draws far faster */
  function merge(list) {
    const L = list.flat().map((g) => (g.index ? g.toNonIndexed() : g)), n = L.reduce((s, g) => s + g.attributes.position.count, 0);
    const out = new T.BufferGeometry();
    [['position', 3], ['normal', 3], ['uv', 2]].forEach(([k, w]) => {
      const a = new Float32Array(n * w);
      let o = 0;
      L.forEach((g) => { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * w; });
      out.setAttribute(k, new T.BufferAttribute(a, w));
    });
    return out;
  }
  /* turn a solid built along z so that it stands along y (z becomes up) */
  const stand = (g) => { g.rotateX(-Math.PI / 2); return g; };

  return { TAU, pol, hole, path, poly, disc, roundRect, extrude, turn, rod, box, ball, tube, bolt, merge, stand };
};
