/* Electrica · Anatomy pages: the scroll-driven figure.
   The page is a column of chapters (.ch) beside one sticky 3D figure. Each chapter has a state
   (what is in view, how far apart the machine is, where the camera sits) and scrolling blends
   from one state to the next. A machine file supplies the geometry, states and labels:

     Anatomy.start({ build(K) { ...; return { states, parts, tick, hud } } })

   Layers      K.layer(name, { ex, mod, cut, hidden, top })   one named part; top draws it over everything else
   Solids      K.add(layer, geometry, material, { th, line })  th = angle that draws an ink edge
   Options     def.turn  how the model stands (0 = as built)   def.cut  planes of the section   def.far  its reach
   States      { e, F, B, pos, az, el, H, at, k, mod, lab }
                 e   0 assembled … 1 exploded        F   parts in focus (others fade to a ghost)
                 B   opacity of other parts          pos offsets that replace the exploded ones
                 az, el, H   camera turn, tilt and height of view   at  what it looks at
                 k   extra dials for tick()          mod which model is shown (default 'main')  */
window.Anatomy = window.Anatomy || {};

(function () {
  'use strict';
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const cl = (v) => Math.max(0, Math.min(1, v)), sm = (v) => v * v * (3 - 2 * v), lp = (a, b, t) => a + (b - a) * t;
  const $ = (s) => document.querySelector(s);
  const INK = '#1c1a17', ACC = '#96480f';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  Anatomy.math = { TAU, D2R, cl, sm, lp };

  /* ------------------------------------------------------------------ page furniture */
  function footnotes() {
    const place = (fn) => {
      const pop = fn.querySelector('.fn-pop'), s = fn.querySelector('sup').getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
      const x = Math.max(12, Math.min(innerWidth - w - 12, s.left + s.width / 2 - w / 2));
      let y = s.bottom + 8;
      if (y + h > innerHeight - 12 && s.top - 8 - h > 12) y = s.top - 8 - h;
      pop.style.left = x + 'px'; pop.style.top = y + 'px';
    };
    document.querySelectorAll('.fn').forEach((fn, i) => {
      const sup = document.createElement('sup'); sup.textContent = i + 1; fn.prepend('\u2060', sup); /* the joiner keeps the number on the same line as its word */
      fn.tabIndex = 0; fn.setAttribute('role', 'note'); fn.setAttribute('aria-label', 'Note ' + (i + 1));
      ['pointerenter', 'focus'].forEach((t) => fn.addEventListener(t, () => place(fn)));
    });
    const again = () => document.querySelectorAll('.fn:hover,.fn:focus').forEach(place);
    addEventListener('scroll', again, { passive: true }); addEventListener('resize', again);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.activeElement.closest('.fn')) document.activeElement.blur(); });
  }

  function contents() {
    const toc = $('#toc');
    const secs = [...document.querySelectorAll('.ch, .band')].map((el) => ({ el, name: el.dataset.n || el.querySelector('h2').textContent }));
    const rows = secs.map((s) => {
      if (!s.el.id) s.el.id = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const li = document.createElement('li'), a = document.createElement('a'), t = document.createElement('span');
      a.href = '#' + s.el.id; t.textContent = s.name; a.append(t); li.append(a); toc.append(li);
      a.addEventListener('click', (e) => { e.preventDefault(); try { history.replaceState(null, '', a.hash); } catch (err) { /* sandboxed */ } go(s, true); });
      return a;
    });
    function go(s, ease) { s.el.scrollIntoView({ behavior: ease && !reduce ? 'smooth' : 'auto', block: s.el.matches('.ch') && innerWidth > 899 ? 'center' : 'start' }); }
    let cur = -1;
    const track = () => {
      const m = innerHeight / 2; let b = 0, bd = 1e9;
      secs.forEach((s, i) => { const r = s.el.getBoundingClientRect(), d = r.top > m ? r.top - m : r.bottom < m ? m - r.bottom : 0; if (d < bd) { bd = d; b = i; } });
      if (b === cur) return;
      if (cur >= 0) rows[cur].removeAttribute('aria-current');
      cur = b; rows[b].setAttribute('aria-current', 'true');
    };
    addEventListener('scroll', track, { passive: true }); addEventListener('resize', track); track();
    const land = (ease) => { const s = secs.find((x) => x.el.id === decodeURIComponent(location.hash.slice(1))); if (s) go(s, ease); };
    if (location.hash) addEventListener('load', () => setTimeout(land, 60), { once: true });
    addEventListener('hashchange', () => land(true));
  }

  /* ------------------------------------------------------------------ the figure */
  Anatomy.start = function (def) {
    footnotes(); contents();
    const msg = $('#msg');
    const say = (t) => { const s = msg.querySelector('span'); s.textContent = t; s.style.animation = 'none'; };
    if (!window.THREE || !THREE.LineMaterial) { say('The 3D view could not load.'); return; }
    /* let the page paint its first words before the heavy work starts */
    requestAnimationFrame(() => setTimeout(() => { try { run(def, msg); } catch (err) { say('The 3D view could not start on this device.'); console.error(err); } }, 0));
  };

  function run(def, msg) {
    const T = THREE, frame = $('#frame'), chs = [...document.querySelectorAll('.ch')];
    frame.insertAdjacentHTML('afterbegin', `<canvas id="gl"></canvas>
      <svg id="ov" aria-hidden="true"><defs><marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.2 L7,4 L0,6.8Z" fill="${ACC}"/></marker></defs><g id="ln" fill="none" stroke="${ACC}" stroke-width="1.5"></g></svg>
      <div id="labels" aria-hidden="true"></div><p id="hud"></p><p id="fig"></p>
      <div class="ctl"><button id="pz" type="button"></button><label for="spd">speed <input id="spd" type="range" min="1" max="100" value="${def.speed || 30}"></label></div>`);
    const cv = $('#gl'), hudEl = $('#hud'), figEl = $('#fig'), lnEl = $('#ln');
    const lin = (h) => new T.Color(h).convertSRGBToLinear();

    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.localClippingEnabled = true;
    const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);

    /* a photographer's studio: bright panels in a grey room, mirrored in the metal */
    {
      const s = new T.Scene(), g = new T.BoxGeometry(); s.background = new T.Color(0.36, 0.36, 0.37);
      [[8, 0, 15, 1, 18, 0.2, 8], [6, -16, 5, 4, 0.2, 9, 5], [4.5, 16, 5, -3, 0.2, 8, 4], [2.6, 0, 4, 16, 14, 5, 0.2], [2, 3, 5, -16, 18, 7, 0.2], [0.8, 0, -12, 0, 40, 0.2, 40]].forEach(([v, x, y, z, a, b, c]) => {
        const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(v, v, v) })); m.position.set(x, y, z); m.scale.set(a, b, c); s.add(m);
      });
      scene.environment = new T.PMREMGenerator(R).fromScene(s, 0.04).texture;
    }
    const sun = new T.DirectionalLight(0xffffff, 1.15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
    scene.add(sun, sun.target);

    /* ---- section cut: a quarter of the casing is clipped away; cut faces get drawing-office hatching ---- */
    /* def.cut lists what is removed: [direction, distance]; a point goes when it is past every one of them */
    const CUTS = def.cut || [[[0, 1, 0], 0], [[0, 0, 1], 0]], FAR = def.far || 26;
    const PL = CUTS.map(([d]) => new T.Plane(new T.Vector3(-d[0], -d[1], -d[2]), 99));
    const CUT = { on: { value: 0 }, dpr: { value: R.getPixelRatio() } };
    function sectioned(m, L) {
      const u = L.userData, dir = u.hatch < 0 ? '-' : '+';
      m.side = T.DoubleSide; m.clippingPlanes = PL; m.clipIntersection = true; m.clipShadows = true;
      m.onBeforeCompile = (s) => {
        s.uniforms.cutOn = CUT.on; s.uniforms.cutDpr = CUT.dpr; s.uniforms.cutCol = { value: new T.Color(u.cutCol || '#fbf6ee') }; s.uniforms.cutInk = { value: new T.Color(u.cutInk || '#b88a62') };
        s.fragmentShader = 'uniform float cutOn, cutDpr; uniform vec3 cutCol, cutInk;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
          if (!gl_FrontFacing) { if (cutOn < .5) discard; float h = mod(gl_FragCoord.x ${dir} gl_FragCoord.y, 7. * cutDpr); gl_FragColor = vec4(h < 1.2 * cutDpr ? cutInk : cutCol, opacity); }`);
      };
      m.customProgramCacheKey = () => 'cut' + dir;
    }

    /* ---- layers ---- */
    const outer = new T.Group(); outer.rotation.y = def.turn == null ? Math.PI / 2 : def.turn; scene.add(outer); /* normally the shaft (local z) runs along world x */
    const LY = {}, LAYERS = [], LMATS = [], MATS = {};
    const lineMat = (o) => { const m = new T.LineMaterial(Object.assign({ color: lin(INK), linewidth: 1, transparent: true, toneMapped: false }, o)); LMATS.push(m); return m; };
    const K = {
      T, S: Anatomy.shapes(T), LY, lin, INK, ACC, reduce, materials: MATS,
      layer(name, o) {
        o = o || {};
        const g = new T.Group(), body = new T.Group(); g.add(body);
        const u = g.userData = { name, ex: o.ex || [0, 0, 0], top: !!o.top, mod: o.mod || 'main', hidden: !!o.hidden, cut: !!o.cut, cutCol: o.cutCol, cutInk: o.cutInk, hatch: o.hatch || 1, body, mats: {}, extra: [], meshes: [], op: -1 };
        u.lm = lineMat({ linewidth: o.lw || 1.05 });
        if (u.cut) { u.lm.clippingPlanes = PL; u.lm.clipIntersection = true; }
        outer.add(g); LY[name] = g; LAYERS.push(g); return g;
      },
      mat(L, k) {
        const c = L.userData.mats; if (c[k]) return c[k];
        const m = MATS[k](); if (L.userData.top) { m.depthTest = false; m.transparent = true; } m.userData.base = m.opacity; m.userData.glassy = m.transparent; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1;
        if (L.userData.cut) sectioned(m, L);
        return (c[k] = m);
      },
      add(L, geo, mat, o) {
        o = o || {};
        const m = new T.Mesh(geo, Array.isArray(mat) ? mat.map((k) => K.mat(L, k)) : K.mat(L, mat));
        m.castShadow = o.shadow !== false; m.receiveShadow = true; (o.to || L.userData.body).add(m); L.userData.meshes.push(m); if (L.userData.top) m.renderOrder = 20;
        if (o.line !== false) { const e = new T.EdgesGeometry(geo, o.th || 30); if (e.attributes.position.count) m.add(new T.LineSegments2(new T.LineSegmentsGeometry().fromEdgesGeometry(e), L.userData.lm)); }
        return m;
      },
      group(L, x, y, z) { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); L.userData.body.add(g); return g; },
      wire(L, pts, width, color, to) {
        const g = new T.LineGeometry(); g.setPositions(pts.flat());
        const c = L.userData.wm || (L.userData.wm = {}), id = width + color;
        if (!c[id]) { c[id] = lineMat({ color: lin(color), linewidth: width, depthTest: !L.userData.top }); L.userData.extra.push(c[id]); }
        const l = new T.Line2(g, c[id]); if (L.userData.top) l.renderOrder = 19; (to || L.userData.body).add(l); return l;
      },
      /* a line with small arrowheads that travel along it; call .move(phase) each frame */
      flow(L, pts, n, width, color, matKey, size, to) {
        K.wire(L, pts, width, color, to);
        const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
        const len = acc[acc.length - 1], g = new T.ConeGeometry(size * 0.42, size, 10), up = new T.Vector3(0, 1, 0), d = new T.Vector3();
        const heads = Array.from({ length: n }, () => { const m = new T.Mesh(g, K.mat(L, matKey)); if (L.userData.top) m.renderOrder = 20; (to || L.userData.body).add(m); return m; });
        return { len, move(ph, sign, size2) { /* sign -1 turns the arrows round; size2 scales them */
          heads.forEach((m, j) => {
            const s = ((((ph / len + j / n) % 1) + 1) % 1) * len; let i = 1; while (i < acc.length - 1 && acc[i] < s) i++;
            const f = (s - acc[i - 1]) / (acc[i] - acc[i - 1] || 1), a = pts[i - 1], b = pts[i];
            m.position.set(lp(a[0], b[0], f), lp(a[1], b[1], f), lp(a[2], b[2], f));
            d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (sign < 0) d.negate();
            m.quaternion.setFromUnitVectors(up, d); if (size2 != null) m.scale.setScalar(Math.max(0.001, size2));
          });
        } };
      },
      canvas(w, h, draw, o) {
        o = o || {};
        const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
        const t = new T.CanvasTexture(c); if (o.srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = 8;
        if (o.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
        if (document.fonts) document.fonts.ready.then(() => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; });
        return t;
      },
      metal: (color, roughness, extra) => new T.MeshStandardMaterial(Object.assign({ color: lin(color), metalness: 1, roughness }, extra)),
      matte: (color, roughness, extra) => new T.MeshStandardMaterial(Object.assign({ color: lin(color), metalness: 0, roughness }, extra)),
    };

    const M = def.build(K), ST = M.states, PARTS = M.parts;
    if (ST.length !== chs.length) console.warn('Anatomy: ' + ST.length + ' states for ' + chs.length + ' chapters');
    const has = (st, n) => st.F && st.F.some((f) => f === n || (PARTS[f] && PARTS[f].L.includes(n)));
    const modOf = (st) => st.mod || 'main';
    const opOf = (st, u) => {
      if (u.mod !== modOf(st)) return 0;
      if (st.B && st.B[u.name] != null) return st.B[u.name];
      if (u.hidden) return has(st, u.name) ? 1 : 0;
      return st.F ? (has(st, u.name) ? 1 : st.rest == null ? 0.05 : st.rest) : 1;
    };
    const offOf = (st, u, i) => (st.pos && st.pos[u.name] ? st.pos[u.name][i] : u.ex[i] * (st.e || 0));
    const DIALS = [...new Set(ST.flatMap((s) => Object.keys(s.k || {})))];

    /* ---- controls ---- */
    let azO = 0, elO = 0, drag = null, lastDrag = -1e9, paused = reduce, speed = 0;
    cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (!drag) return; azO -= (e.clientX - drag.x) * 0.35; if (e.pointerType !== 'touch') elO = Math.max(-60, Math.min(60, elO + (e.clientY - drag.y) * 0.3)); drag.x = e.clientX; drag.y = e.clientY; lastDrag = performance.now(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => cv.addEventListener(t, () => { drag = null; }));
    const spd = $('#spd'), pz = $('#pz'), setS = () => { speed = Math.pow(spd.value / 100, 1.6) * 1.6; };
    spd.addEventListener('input', setS); setS();
    const setP = () => { pz.setAttribute('aria-label', paused ? 'Play' : 'Pause'); pz.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="' + (paused ? 'M3 1.5v11l9.5-5.5z' : 'M2.5 1.5h3v11h-3zM8.5 1.5h3v11h-3z') + '" fill="currentColor"/></svg>'; };
    pz.addEventListener('click', () => { paused = !paused; setP(); }); setP();
    const ctl = $('.ctl');
    document.querySelectorAll('[data-ctl]').forEach((el) => { [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]].forEach(([t, on]) => el.addEventListener(t, () => ctl.classList.toggle('hl', !!on))); });

    /* pointing at an underlined word picks that part out in the figure */
    let hov = null, hovLast = null, hk = 0, hp = 0, hT = 0, hEl = null;
    document.querySelectorAll('[data-part]').forEach((el) => { el.classList.add('part'); el.tabIndex = 0; if (!PARTS[el.dataset.part]) console.warn('Anatomy: no part called ' + el.dataset.part); });
    const setHov = (el) => { if (hEl && hEl !== el) hEl.classList.remove('on'); hEl = el; hov = el ? el.dataset.part : null; if (el) el.classList.add('on'); };
    const onHov = (e) => { const el = e.target.closest && e.target.closest('[data-part]'); clearTimeout(hT); if (!el) setHov(null); else if (el !== hEl) hT = setTimeout(() => setHov(el), e.type === 'focusin' ? 0 : 160); };
    document.addEventListener('pointerover', onHov); document.addEventListener('focusin', onHov); document.addEventListener('focusout', () => { clearTimeout(hT); setHov(null); });

    /* ---- scroll position -> state ---- */
    let SI = 0, SK = 0;
    function readScroll() {
      const line = innerHeight * (innerWidth < 900 ? 0.78 : 0.5), c = chs.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; }), last = c.length - 1;
      let i = 0, t = 0;
      if (line >= c[last]) i = last; else if (line > c[0]) { while (i < last && c[i + 1] < line) i++; t = (line - c[i]) / (c[i + 1] - c[i]); }
      SI = i; SK = sm(cl((t - 0.22) / 0.56));
    }
    addEventListener('scroll', readScroll, { passive: true });
    let W = 1, H = 1;
    function size() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; R.setSize(W, H, false); LMATS.forEach((m) => m.resolution.set(W, H)); readScroll(); }
    new ResizeObserver(size).observe(frame); size();

    /* ---- callouts ---- */
    const NS = 'http://www.w3.org/2000/svg', widths = new Map();
    if (document.fonts) document.fonts.ready.then(() => widths.clear());
    const pool = Array.from({ length: 16 }, () => { const d = document.createElement('div'); d.className = 'lb'; $('#labels').append(d); const p = document.createElementNS(NS, 'path'); p.setAttribute('marker-end', 'url(#ah)'); lnEl.append(p); return { d, p }; });
    const v = new T.Vector3(), v2 = new T.Vector3();
    function labels(list, qv) {
      const cL = W < 560 ? 6 : Math.max(14, W * 0.045), cR = W - cL, items = [];
      pool.forEach((el, j) => {
        const it = list[j]; el.p.setAttribute('d', ''); el.d.style.opacity = 0;
        if (!it || it.w * qv < 0.02) return;
        const [ln, at, text, side, fixY] = it.l, L = LY[ln]; if (!L || !L.visible) return;
        const q = typeof at === 'function' ? at() : at; v.set(q[0], q[1], q[2]); L.localToWorld(v); v.project(cam);
        const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H; if (x < 0 || x > W || y < 0 || y > H) return;
        if (el.d.textContent !== text) el.d.textContent = text;
        let tw = widths.get(text); if (!tw) { tw = el.d.offsetWidth; widths.set(text, tw); }
        const fitR = x + 22 + tw <= W - 4, fitL = x - 22 - tw >= 4;
        items.push({ el, x, y, ly: fixY ? fixY * H : y, tw, w: it.w, g: it.g, s: side === 'R' ? (fitR ? 'R' : 'U') : side === 'L' ? (fitL ? 'L' : 'U') : 'U' });
      });
      for (const g of [0, 1]) for (const s of ['L', 'R']) {
        const c = items.filter((i) => i.s === s && i.g === g).sort((a, b) => a.y - b.y);
        c.forEach((i, n) => { i.ly = Math.max(i.ly, W < 560 ? 66 : 92, n ? c[n - 1].ly + 33 : 0); });
        const over = c.length ? c[c.length - 1].ly - (H - 70) : 0; if (over > 0) c.forEach((i) => { i.ly -= over; });
      }
      /* side labels keep their column; the rest try spots round their part until one is free */
      const boxes = [], hit = (a, g) => boxes.some((b) => b.g === g && a[0] < b.r[2] + 5 && a[2] > b.r[0] - 5 && a[1] < b.r[3] + 4 && a[3] > b.r[1] - 4);
      const put = (it, lx, ly, d) => { const { el, tw, w, g } = it; boxes.push({ g, r: [lx, ly - 14, lx + tw, ly + 14] }); el.d.style.transform = `translate(${lx.toFixed(1)}px,${(ly - 14).toFixed(1)}px)`; el.d.style.opacity = qv * w; el.p.style.opacity = qv * w; el.p.setAttribute('d', d); };
      items.filter((i) => i.s !== 'U').forEach((it) => {
        const { x, y, ly, tw } = it, R2 = it.s === 'R', lx = R2 ? Math.min(W - tw - 4, Math.max(cR - tw, x + 22)) : Math.max(4, Math.min(cL, x - 22 - tw));
        put(it, lx, ly, R2 ? `M${lx - 1},${ly}L${x + 3},${y}` : `M${lx + tw + 1},${ly}L${x - 3},${y}`);
      });
      items.filter((i) => i.s === 'U').forEach((it) => {
        const { x, y, tw, g } = it, fit = (v) => Math.max(4, Math.min(W - tw - 4, v)); let best = null;
        for (const dy of [-42, 42, -78, 78, -114, 114, -150, 150]) { for (const dx of [0, -tw * 0.45, tw * 0.45]) { const lx = fit(x - tw / 2 + dx), ly = y + dy; if (ly < (W < 560 ? 66 : 92) || ly > H - 70 || hit([lx, ly - 14, lx + tw, ly + 14], g)) continue; best = [lx, ly]; break; } if (best) break; }
        if (!best) best = [fit(x - tw / 2), y > 130 ? y - 42 : y + 42];
        const [lx, ly] = best, up = ly < y; put(it, lx, ly, `M${Math.max(lx + 8, Math.min(lx + tw - 8, x))},${ly + (up ? 15 : -15)}L${x},${y + (up ? -3 : 3)}`);
      });
    }

    /* ---- one frame ---- */
    const tgt = new T.Vector3(), X = {}, info = { rev: 0, on: 0, X };
    function setOp(L, o) {
      const u = L.userData; L.visible = o > 0.004; if (Math.abs(u.op - o) < 0.002) return; u.op = o;
      for (const k in u.mats) { const m = u.mats[k]; m.opacity = m.userData.base * o; m.transparent = m.userData.glassy || o < 0.995; }
      u.lm.opacity = Math.max(o < 0.2 ? o * 2.2 : 0, o * 0.6); u.extra.forEach((m) => { m.opacity = o; });
      u.meshes.forEach((m) => { if (m.userData.cs == null) m.userData.cs = m.castShadow; m.castShadow = m.userData.cs && o > 0.5; });
    }
    function look(st, out) {
      const at = st.at || [0, 0, 0];
      if (typeof at[0] === 'string') { const L = LY[at[0]], u = L.userData; out.set((at[1] || 0) + offOf(st, u, 0), (at[2] || 0) + offOf(st, u, 1), (at[3] || 0) + offOf(st, u, 2)); } else out.set(at[0], at[1], at[2]);
      return outer.localToWorld(out);
    }
    let last = performance.now(), vis = true, fig = -1, first = true;
    new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; }).observe(frame);

    function draw(now, dt) {
      const a = ST[SI], b = ST[Math.min(SI + 1, ST.length - 1)], k = SK, on = k < 0.5 ? SI : Math.min(SI + 1, ST.length - 1), S = ST[on];
      DIALS.forEach((d) => { X[d] = lp((a.k && a.k[d]) || 0, (b.k && b.k[d]) || 0, k); });
      info.on = on; info.rev = paused ? 0 : speed; info.shown = speed;
      M.tick(dt, info);
      CUT.on.value = X.cut > 0.01 ? 1 : 0; CUT.dpr.value = R.getPixelRatio();
      PL.forEach((p, i) => { p.constant = lp(FAR, CUTS[i][1], sm(X.cut || 0)); });

      const hs = hov && PARTS[hov].L.some((n) => LY[n].userData.mod === modOf(S) && !LY[n].userData.hidden);
      if (hs) hovLast = hov;
      hp = hs ? Math.min(1, hp + dt / 0.3) : Math.max(0, hp - dt / 0.3); hk = sm(hp);
      const HP = hk > 0.002 && hovLast ? PARTS[hovLast] : null;
      for (const L of LAYERS) {
        const u = L.userData; L.position.set(lp(offOf(a, u, 0), offOf(b, u, 0), k), lp(offOf(a, u, 1), offOf(b, u, 1), k), lp(offOf(a, u, 2), offOf(b, u, 2), k));
        let o = lp(opOf(a, u), opOf(b, u), k);
        if (HP && u.mod === modOf(S)) o = lp(o, HP.L.includes(u.name) ? 1 : Math.min(o, 0.07), hk);
        setOp(L, o);
      }
      outer.updateMatrixWorld(true);

      look(a, tgt); tgt.lerp(look(b, v2), k);
      if (!drag && now - lastDrag > 2500) { azO *= 0.95; elO *= 0.95; }
      const az = (lp(a.az, b.az, k) + azO) * D2R, el = Math.max(-80, Math.min(88, lp(a.el, b.el, k) + elO)) * D2R, asp = W / H;
      const need = (s) => Math.max(s.H, (s.W || s.H * 0.9) / asp);
      const h = lp(need(a), need(b), k);
      cam.left = (-h * asp) / 2; cam.right = (h * asp) / 2; cam.top = h / 2; cam.bottom = -h / 2; cam.updateProjectionMatrix();
      cam.position.set(tgt.x + 300 * Math.cos(el) * Math.sin(az), tgt.y + 300 * Math.sin(el), tgt.z + 300 * Math.cos(el) * Math.cos(az)); cam.lookAt(tgt); cam.updateMatrixWorld();
      sun.position.set(tgt.x + 70, tgt.y + 120, tgt.z + 90); sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
      const sc = sun.shadow.camera, r = Math.max(24, h * 0.75); sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 420; sc.updateProjectionMatrix();
      R.render(scene, cam);

      const qv = 1 - Math.min(1, Math.min(k, 1 - k) * 3.4);
      const mine = (S.lab || []).map((l) => ({ l, w: 1 - (HP ? hk : 0), g: 0 })), its = HP ? HP.lab.filter((l) => LY[l[0]].userData.mod === modOf(S)).map((l) => ({ l, w: hk, g: 1 })) : [];
      Anatomy.stats = R.info.render; labels(mine.slice(0, 11).concat(its.slice(0, 6)), qv);
      const t = M.hud ? M.hud(on, info) : ''; if (t && hudEl.textContent !== t) hudEl.textContent = t; hudEl.classList.toggle('on', !!t && qv > 0.4);
      if (on !== fig) { fig = on; figEl.textContent = 'Fig ' + (on + 1) + ' · ' + chs[on].dataset.n; }
      if (first) { first = false; msg.classList.add('gone'); setTimeout(() => msg.remove(), 700); }
    }
    function loop(now) {
      if (!Anatomy.hold) requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; if (vis) draw(now, dt);
    }
    Anatomy.frame = (dt) => { readScroll(); draw(performance.now(), dt || 0); }; /* draws one frame by hand, for testing with Anatomy.hold = true */
    readScroll(); requestAnimationFrame(loop);
  }
})();
