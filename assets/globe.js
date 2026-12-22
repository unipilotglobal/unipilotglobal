/* UNIPILOT GLOBAL: the 3D globe on the home page. Plain WebGL, no library.
 * It shows real numbers: every country is coloured by how many scholarships and internships you list there.
 * Shapes come from assets/world.json (Natural Earth, public domain). It is loaded by assets/pg-index.js only on devices that can run it well;
 * everybody else sees the still picture images/globe.webp and the same country buttons. */
(function () {
  'use strict';
  const D2R = Math.PI / 180, TAU = Math.PI * 2, DIST = 6.2, FOV = 21 * D2R;
  const xyz = (lon, lat, r) => { const a = lon * D2R, b = lat * D2R, c = Math.cos(b) * (r || 1); return [c * Math.sin(a), (r || 1) * Math.sin(b), c * Math.cos(a)]; };
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const VS = 'attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform mat4 m,v;varying vec3 N,P;varying vec2 T;void main(){vec4 w=m*vec4(p,1.);N=mat3(m)*n;P=w.xyz;T=t;gl_Position=v*w;}';
  const FS_G = `precision highp float;varying vec3 N,P;varying vec2 T;uniform sampler2D map,hot;uniform float k;
  void main(){vec3 n=normalize(N),e=normalize(vec3(0.,0.,${DIST.toFixed(1)})-P);vec4 c=texture2D(map,T);float h=texture2D(hot,T).r*k;
  vec3 col=mix(c.rgb,vec3(.86,.64,.20),h);float land=step(.4,c.r);
  float d=dot(n,normalize(vec3(-.45,.62,.75))),l=.74+.34*smoothstep(-.4,1.,d);
  float s=pow(max(dot(reflect(-normalize(vec3(-.45,.62,.75)),n),e),0.),26.)*(1.-land)*.30;
  float f=pow(1.-max(dot(n,e),0.),2.6);
  col=col*l+s;col=mix(col,vec3(.62,.72,.84),f*.55);gl_FragColor=vec4(col,1.);}`;
  const FS_H = `precision highp float;varying vec3 N,P;varying vec2 T;void main(){vec3 e=normalize(vec3(0.,0.,${DIST.toFixed(1)})-P);float f=pow(max(-dot(normalize(N),e),0.),2.4)*1.5;gl_FragColor=vec4(vec3(1.),1.)*min(f,.85);}`;
  const FS_L = 'precision highp float;varying vec3 N,P;varying vec2 T;uniform vec4 c;uniform float k;void main(){if(T.x>k)discard;float l=.72+.34*max(dot(normalize(N),normalize(vec3(-.45,.62,.75))),0.);gl_FragColor=vec4(c.rgb*l,1.)*c.a;}';

  function mount(cv, opt) {
    const small = opt.small, gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: !opt.force, powerPreference: 'low-power' });
    if (!gl) return null;
    const info = gl.getExtension('WEBGL_debug_renderer_info'), chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    if (!opt.force && /swiftshader|llvmpipe|software|basic render/i.test(chip)) return null;      // no graphics chip: the still picture is better
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); ['p', 'n', 't'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); return { p, u: n => gl.getUniformLocation(p, n) }; };
    const G = prog(FS_G), H = prog(FS_H), LN = prog(FS_L);
    const mesh = () => ({ b: gl.createBuffer(), i: gl.createBuffer(), n: 0 });
    const fillMesh = (o, v, ix) => { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); o.n = ix.length; return o; };
    const draw = o => { if (!o.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.i); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(a => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 32, a[2]); }); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0); };

    // ball
    const sv = [], si = [], X = 120, Y = 72;
    for (let y = 0; y <= Y; y++) for (let x = 0; x <= X; x++) { const q = xyz(x / X * 360 - 180, 90 - y / Y * 180); sv.push(...q, ...q, x / X, y / Y); }
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const a = y * (X + 1) + x, b = a + X + 1; si.push(a, b, a + 1, a + 1, b, b + 1); }
    const ball = fillMesh(mesh(), sv, si);

    // small airliner, nose towards +z, top towards +y
    const plane = (() => {
      const v = [], ix = [], tri = (a, b, c, two) => { const n = nrm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); [a, b, c].forEach(q => { ix.push(v.length / 8); v.push(...q, ...n, 0, 0); }); if (two) tri(a, c, b); };
      const R = [[-1.0, .02, .10], [-.8, .07, .05], [-.45, .125, 0], [.55, .125, 0], [.8, .10, -.01], [.95, .05, -.03], [1.02, 0, -.04]], S = 10;
      for (let i = 0; i < R.length - 1; i++) for (let s = 0; s < S; s++) { const q = (r, k) => { const a = k / S * TAU; return [Math.cos(a) * r[1], Math.sin(a) * r[1] + r[2], r[0]]; }, a = q(R[i], s), b = q(R[i], s + 1), c = q(R[i + 1], s), d = q(R[i + 1], s + 1); tri(a, c, b); tri(b, c, d); }
      const body = v.length / 8;
      [-1, 1].forEach(s => { const w = (a, b, c, d) => { tri(a, b, c, 1); tri(a, c, d, 1); };
        w([s * .08, -.03, .34], [s * 1.0, .05, -.28], [s * 1.0, .05, -.42], [s * .08, -.03, -.10]);
        w([s * .03, .09, -.70], [s * .40, .13, -.94], [s * .40, .13, -1.04], [s * .03, .09, -.92]); });
      tri([0, .10, -.58], [0, .48, -.98], [0, .48, -1.10], 1); tri([0, .10, -.58], [0, .48, -1.10], [0, .08, -.98], 1);
      const o = fillMesh(mesh(), v, ix); o.body = body; return o;
    })();
    const pins = mesh(), arc = mesh();

    // map picture: drawn once from the shapes, then wrapped around the ball
    const W = opt.world, F = W.r.map(r => ({ name: r[0], rings: r[1].map(d => { const o = [d[0] / 10, d[1] / 10]; let x = d[0], y = d[1]; for (let i = 2; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; o.push(x / 10, y / 10); } return o; }) }));
    // shapes that cross the date line (Russia, Fiji, Antarctica) are unrolled, then drawn a second time one full turn further
    F.forEach(f => { f.rings.forEach(r => { for (let i = 2; i < r.length; i += 2) { while (r[i] - r[i - 2] > 180) r[i] -= 360; while (r[i] - r[i - 2] < -180) r[i] += 360; } const n = r.length, d = r[n - 2] - r[0]; if (Math.abs(d) > 300) { const y = r[1] < 0 ? -90 : 90; r.push(r[0] + (d > 0 ? 360 : -360), r[1], r[0] + (d > 0 ? 360 : -360), y, r[0], y); } });
      f.box = f.rings.map(r => { let a = 1e3, b = 1e3, c = -1e3, d = -1e3; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); } return [a, b, c, d]; }); });
    const maxT = gl.getParameter(gl.MAX_TEXTURE_SIZE), TW = Math.min(maxT, small ? 2048 : 4096), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const path = (g, f, s) => { g.beginPath(); f.rings.forEach((r, j) => [0, f.box[j][0] < -180 ? 360 : 0, f.box[j][2] > 180 ? -360 : 0].forEach((o, z) => { if (z && !o) return; for (let i = 0; i < r.length; i += 2) { const x = (r[i] + 180 + o) * s, y = (90 - r[i + 1]) * s; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); })); };
    const tex = unit => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, small ? 2 : 8); return t; };
    const tMap = tex(0), tHot = tex(1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    let count = opt.counts || {};
    // the more listings, the whiter the country (like the globe in the logo)
    const tone = n => !n ? '#7E95B6' : n < 3 ? '#A9BCD5' : n < 8 ? '#C8D5E6' : n < 20 ? '#E3EAF3' : '#FFFFFF';
    function paintMap() {
      const c = document.createElement('canvas'); c.width = TW; c.height = TW / 2; const g = c.getContext('2d'), s = TW / 360;
      g.fillStyle = '#153A6E'; g.fillRect(0, 0, c.width, c.height); g.lineJoin = 'round';
      F.forEach(f => { path(g, f, s); g.fillStyle = tone(count[f.name]); g.fill('evenodd'); g.strokeStyle = '#153A6E'; g.lineWidth = TW / 3400; g.stroke(); });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tMap); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);

    }
    const hc = document.createElement('canvas'); hc.width = 2048; hc.height = 1024; const hg = hc.getContext('2d');
    function paintHot(name) {
      hg.fillStyle = '#000'; hg.fillRect(0, 0, 2048, 1024); hg.fillStyle = '#fff'; F.filter(f => f.name && f.name === name).forEach(f => { path(hg, f, 2048 / 360); hg.fill('evenodd'); });
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tHot); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, hc); gl.generateMipmap(gl.TEXTURE_2D);
    }
    // places too small to see as a shape (Singapore, Hong Kong, Malta...) get a round pin
    const tiny = new Set(W.s);
    function disc(v, ix, lon, lat, r, h) { const n = xyz(lon, lat), a = nrm(cross([0, 1, 0], n)), b = cross(n, a), c = v.length / 8, S = 20; v.push(n[0] * h, n[1] * h, n[2] * h, ...n, 0, 0); for (let i = 0; i <= S; i++) { const t = i / S * TAU, x = Math.cos(t) * r, y = Math.sin(t) * r; v.push(n[0] * h + a[0] * x + b[0] * y, n[1] * h + a[1] * x + b[1] * y, n[2] * h + a[2] * x + b[2] * y, ...n, 0, 0); if (i) ix.push(c, c + i, c + i + 1); } }
    function buildPins() { const v = [], ix = []; Object.keys(W.p).forEach(k => { if (tiny.has(k) && count[k]) disc(v, ix, W.p[k][0], W.p[k][1], .014 + Math.min(.012, count[k] * .0006), 1.004); }); fillMesh(pins, v, ix); }

    // flight path from home to the chosen country
    let route = null;
    function buildRoute(from, to) {
      if (!from || !to) { route = null; arc.n = 0; return; }
      const a = xyz(from[0], from[1]), b = xyz(to[0], to[1]), w = Math.acos(Math.min(1, Math.max(-1, dot(a, b)))); if (w < .05) { route = null; arc.n = 0; return; }
      const at = t => { const s = Math.sin(w), p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s, h = 1.006 + Math.sin(Math.PI * t) * (.04 + w * .075); return [0, 1, 2].map(i => (a[i] * p + b[i] * q) * h); };
      const N = 72, S = 6, v = [], ix = [], r = .0085;
      for (let i = 0; i <= N; i++) { const t = i / N, c = at(t), n0 = at(Math.min(1, t + .01)), n1 = at(Math.max(0, t - .01)), d = nrm([0, 1, 2].map(k => n0[k] - n1[k])), sx = nrm(cross(d, c)), sy = cross(sx, d); for (let s = 0; s <= S; s++) { const g = s / S * TAU, n = [0, 1, 2].map(k => sx[k] * Math.cos(g) + sy[k] * Math.sin(g)); v.push(c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r, ...n, t, 0); if (i < N && s < S) { const q = i * (S + 1) + s, z = q + S + 1; ix.push(q, q + 1, z, z, q + 1, z + 1); } } }
      disc(v, ix, from[0], from[1], .016, 1.006); disc(v, ix, to[0], to[1], .02, 1.006);
      fillMesh(arc, v, ix); route = { at, w };
    }

    let lon = opt.start ? opt.start[0] : 40, lat = opt.start ? opt.start[1] : 22, goal = null, vx = 0, vy = 0, sel = '', hot = 0, fly = 1, run = false, raf = 0, last = 0, dirty = true, drag = null, w = 0, h = 0;
    const proj = () => { const f = 1 / Math.tan(FOV / 2), a = w / h, n = 1, z = 20; return new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); };
    const view = () => mul(proj(), new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -DIST, 1]));
    const model = () => { const a = -lon * D2R, b = lat * D2R, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); return mul(new Float32Array([1, 0, 0, 0, 0, cb, sb, 0, 0, -sb, cb, 0, 0, 0, 0, 1]), new Float32Array([ca, 0, -sa, 0, 0, 1, 0, 0, sa, 0, ca, 0, 0, 0, 0, 1])); };
    function size() { const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2); w = Math.max(2, Math.round(r.width * d)); h = Math.max(2, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; dirty = true; } }
    function render() {
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      const M = model(), V = view(), use = (P, m) => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u('m'), false, m); gl.uniformMatrix4fv(P.u('v'), false, V); };
      // soft light around the ball
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.depthMask(false);
      use(H, new Float32Array([1.1, 0, 0, 0, 0, 1.1, 0, 0, 0, 0, 1.1, 0, 0, 0, 0, 1])); draw(ball); gl.depthMask(true); gl.cullFace(gl.BACK); gl.disable(gl.BLEND);
      use(G, M); gl.uniform1i(G.u('map'), 0); gl.uniform1i(G.u('hot'), 1); gl.uniform1f(G.u('k'), hot); draw(ball); gl.disable(gl.CULL_FACE);
      use(LN, M); gl.uniform1f(LN.u('k'), 2); gl.uniform4f(LN.u('c'), .90, .72, .32, 1); draw(pins);
      if (route) {
        const t = fly, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; gl.uniform1f(LN.u('k'), e); gl.uniform4f(LN.u('c'), .90, .70, .28, 1); draw(arc);
        const q = Math.min(.985, Math.max(.015, e)), p = route.at(q), f = nrm([0, 1, 2].map(k => route.at(Math.min(1, q + .012))[k] - route.at(Math.max(0, q - .012))[k])), up0 = nrm(p), rt = nrm(cross(up0, f)), up = cross(f, rt), s = small ? .135 : .115, lift = .02;
        const PMs = (s, lift) => mul(M, new Float32Array([rt[0] * s, rt[1] * s, rt[2] * s, 0, up[0] * s, up[1] * s, up[2] * s, 0, f[0] * s, f[1] * s, f[2] * s, 0, p[0] + up0[0] * lift, p[1] + up0[1] * lift, p[2] + up0[2] * lift, 1]));
        // white aircraft with a navy outline, so it reads on ocean and on land
        gl.depthMask(false); use(LN, PMs(s * 1.24, lift)); gl.uniform1f(LN.u('k'), 2); gl.uniform4f(LN.u('c'), .04, .13, .25, 1); draw(plane); gl.depthMask(true);
        use(LN, PMs(s, lift + .012)); gl.uniform1f(LN.u('k'), 2); gl.uniform4f(LN.u('c'), 1, 1, 1, 1); draw(plane);
      }
    }
    const wrap = d => ((d + 540) % 360) - 180;
    function frame(now) {
      raf = 0; if (!run) return; const dt = Math.min(50, now - last || 16); last = now; let busy = !!drag;
      if (goal && !drag) { const dx = wrap(goal[0] - lon), dy = goal[1] - lat, k = opt.still ? 1 : 1 - Math.exp(-dt / 420); lon += dx * k; lat += dy * k; if (Math.abs(dx) + Math.abs(dy) < .05) goal = null; busy = true; }
      else if (!drag && Math.abs(vx) + Math.abs(vy) > .002) { lon += vx * dt; lat = Math.max(-65, Math.min(75, lat + vy * dt)); const f = Math.exp(-dt / 380); vx *= f; vy *= f; busy = true; }
      if (hot < 1) { hot = Math.min(1, hot + dt / 350); busy = true; } if (fly < 1) { fly = Math.min(1, fly + dt / (1300 + (route ? route.w * 500 : 0))); busy = true; }
      size(); if (busy || dirty) { dirty = false; render(); } if (busy) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    // which country is under the pointer
    function pick(px, py) {
      const r = cv.getBoundingClientRect(), t = Math.tan(FOV / 2), d = nrm([((px - r.left) / r.width * 2 - 1) * t * r.width / r.height, (1 - (py - r.top) / r.height * 2) * t, -1]), b = d[2] * DIST, q = b * b - (DIST * DIST - 1); if (q < 0) return null;
      const k = -b - Math.sqrt(q), P = [d[0] * k, d[1] * k, DIST + d[2] * k], cb = Math.cos(lat * D2R), sb = Math.sin(lat * D2R), y = P[1] * cb + P[2] * sb, z = -P[1] * sb + P[2] * cb;
      return [wrap(Math.atan2(P[0], z) / D2R + lon), Math.asin(Math.max(-1, Math.min(1, y))) / D2R];
    }
    function countryAt(q) {
      if (!q) return ''; let best = '', bd = 3.2; W.s.forEach(k => { if (!count[k]) return; const p = W.p[k], d = Math.hypot(wrap(p[0] - q[0]) * Math.cos(q[1] * D2R), p[1] - q[1]); if (d < bd) { bd = d; best = k; } }); if (best && bd < 1.6) return best;
      for (const f of F) { let c = false; for (let j = 0; j < f.rings.length; j++) { const b = f.box[j], x = q[0] < b[0] ? q[0] + 360 : q[0] > b[2] ? q[0] - 360 : q[0]; if (x < b[0] || x > b[2] || q[1] < b[1] || q[1] > b[3]) continue; const r = f.rings[j]; for (let i = 0, n = r.length, k = n - 2; i < n; k = i, i += 2) if ((r[i + 1] > q[1]) !== (r[k + 1] > q[1]) && x < (r[k] - r[i]) * (q[1] - r[i + 1]) / (r[k + 1] - r[i + 1]) + r[i]) c = !c; } if (c) return f.name; } return best;
    }
    cv.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, m: 0, t: e.timeStamp, lock: e.pointerType !== 'touch' }; goal = null; vx = vy = 0; if (drag.lock) try { cv.setPointerCapture(e.pointerId); } catch (x) { } opt.touched && opt.touched(); kick(); });
    cv.addEventListener('pointermove', e => {
      if (!drag) { if (e.pointerType === 'mouse') { const c = countryAt(pick(e.clientX, e.clientY)); cv.style.cursor = c && count[c] ? 'pointer' : 'grab'; cv.title = c ? c + (count[c] ? ': ' + count[c] + ' listed' : '') : ''; } return; }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(1, e.timeStamp - drag.t), s = 62 / (cv.clientHeight / 2); drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp; drag.m += Math.abs(dx) + Math.abs(dy); if (drag.m > 6) cv.style.cursor = 'grabbing';
      lon -= dx * s; lat = Math.max(-65, Math.min(75, lat + (drag.lock ? dy * s : 0))); vx = -dx * s / dt * .7; vy = drag.lock ? dy * s / dt * .7 : 0; if (opt.still) vx = vy = 0; dirty = true; kick();
    });
    const up = e => { if (!drag) return; const d = drag; drag = null; cv.style.cursor = 'grab'; if (d.m < 7 && e.type === 'pointerup') { vx = vy = 0; const c = countryAt(pick(e.clientX, e.clientY)); if (c) opt.pick(c); } kick(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); run = false; opt.lost && opt.lost(); });
    new ResizeObserver(() => { dirty = true; kick(); }).observe(cv);

    paintMap(); paintHot(''); buildPins(); size();
    if (!opt.force) { const px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < 3; i++) { render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } if (performance.now() - t > 260) return null; }      // too slow on this device
    return {
      select(name, home) { if (!W.p[name]) return false; sel = name; const p = W.p[name], a = home && home !== name ? W.p[home] : null; paintHot(name); hot = opt.still ? 1 : 0; buildRoute(a, p); fly = opt.still ? 1 : 0;
        // turn so that the country and most of the way there are in view
        let g = [p[0], p[1] * .72 + 6]; if (a) { const d = wrap(a[0] - p[0]); g = [p[0] + Math.max(-34, Math.min(34, d * .34)), p[1] * .7 + a[1] * .14 + 5]; } goal = g; dirty = true; kick(); return true; },
      counts(c) { count = c; paintMap(); buildPins(); dirty = true; kick(); },
      play(on) { run = on; if (on) { dirty = true; kick(); } },
      has: n => !!W.p[n], still() { hot = fly = 1; if (goal) { lon = goal[0]; lat = goal[1]; goal = null; } size(); render(); }
    };
  }
  window.UPGlobe = { mount };
})();
