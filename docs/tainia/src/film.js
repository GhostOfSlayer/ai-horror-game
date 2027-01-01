// «Ως τα Φώτα»: φιλμ 12 δευτερολέπτων, μόνο με κώδικα.
const DUR = 12, cv = document.getElementById("f"), gl = cv.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
const src = id => document.getElementById(id).textContent.trim();
const ok = !!gl && !!gl.getExtension("EXT_color_buffer_float"); gl?.getExtension("OES_texture_float_linear");
const VS = `#version 300 es\nout vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}`;
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p["s" + t] = h; }
  gl.linkProgram(p); const loc = {}; p.u = n => n in loc ? loc[n] : loc[n] = gl.getUniformLocation(p, n); return p;
}
function check(p) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { for (const k of [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER]) console.error(gl.getShaderInfoLog(p["s" + k])); throw Error("shader " + gl.getProgramInfoLog(p)); } return p; }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const sss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10); };
const mix3 = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
const norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const noise = x => { const i = Math.floor(x), f = x - i, h = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; return mix(h(i), h(i + 1), f * f * (3 - 2 * f)); };

// Η σκηνοθεσία: ό,τι αλλάζει με τον χρόνο είναι εδώ.
const FIRE = [-2.18, .56, 2.02], KNOCKS = [1.75, 2.32], GHOST = 2.90, CATCH = 4.0, FALL = 8.05;
function direct(t) {
  const d = {};
  const flick = .90 + .16 * noise(t * 8.3) + .08 * noise(t * 19.1 + 5) - .08;
  const up = ss(CATCH, CATCH + .62, t) * (1 + .40 * Math.exp(-Math.pow((t - CATCH - .80) / .42, 2))), down = 1 - sss(FALL, FALL + 2.0, t);
  d.fire = up * down * flick; d.flame = up * Math.pow(down, .75) * mix(.9, 1.08, noise(t * 3.1));
  const pulse = .75 + .35 * noise(t * 1.3) + .15 * noise(t * 4.1);
  d.ember = mix(.62 * pulse * (1 - .80 * ss(2.9, 3.75, t)), 1, ss(CATCH - .12, CATCH + .5, t)) * mix(1, .16, ss(FALL + .7, FALL + 2.3, t)) ;
  d.fire = Math.max(d.fire, .022 * d.ember + .034 * ss(FALL + 1, FALL + 2, t) * (.7 + .5 * noise(t * 2.3)));
  d.reach = mix(2.2, 7.2, ss(CATCH + .05, CATCH + 1.75, t) ** .9); d.front = mix(-.7, 7.0, ss(CATCH + .28, CATCH + 2.0, t) ** .92);
  const back = sss(FALL + .1, FALL + 2.0, t); d.reach = mix(d.reach, 4.2, back); d.front = mix(d.front, -.8, sss(FALL - .05, FALL + 1.85, t));
  const at = (p, soft = 1.0) => ss(0, soft, d.front - Math.hypot(p[0] - FIRE[0], p[1] - FIRE[1], p[2] - FIRE[2]));
  d.s = [at([.95, .76, 2.9], 1.5), at([1.47, .8, 2.7], 1.5), at([1.35, .9, 2.94], 1.2), at([-1.02, .6, 1.02]), at([-.6, 2.2, 1.8]), at([-1.2, 1.6, .15]), at([.98, 1.6, .1]), at([-1.95, 1.5, 1.5])];
  d.s[0] = Math.min(d.s[0] > .02 || t < 7 ? 1 : 0, sss(5.05, 5.62, t)); d.s[1] = Math.min(d.s[1], ss(5.34, 5.86, t));
  d.candle = d.s[2] * (.92 + .14 * noise(t * 6.7 + 9)); d.frost = 1 - ss(CATCH + .9, CATCH + 2.1, t) * (1 - .45 * ss(9.6, 12.2, t));
  // χτυπάει δύο φορές. Το τρίτο δεν έρχεται.
  d.jolt = KNOCKS.reduce((a, k) => a + (t > k ? Math.exp(-(t - k) * 17) * Math.cos((t - k) * 75) : 0), 0);
  const raise = ss(1.05, 1.5, t) * (1 - ss(3.25, 3.95, t)); let z = mix(-.34, -.165, raise);
  for (const k of KNOCKS) { const q = t - k; z += q < 0 ? .085 * Math.pow(ss(-.15, 0, q), 2.2) : .085 * (1 - ss(0, .20, q)); z -= .035 * ss(-.34, -.15, q) * (1 - ss(-.15, -.02, q)); }
  z += .045 * ss(GHOST - .16, GHOST - .02, t) * (1 - ss(GHOST + .30, GHOST + .75, t)) - .035 * ss(GHOST - .36, GHOST - .18, t) * (1 - ss(GHOST - .18, GHOST - .03, t));
  d.fist = [mix(.13, .035, raise), mix(.86, 1.235, raise), z, raise]; d.elbow = [mix(.20, .23, raise), mix(1.05, 1.00, raise), -.36];
  // έρχεται μέσα από το χιόνι, σταματάει, γέρνει το κεφάλι
  const come = ss(-.9, 1.25, t), step = Math.sin(t * 5.2) * (1 - ss(.5, 1.2, t)), lean = sss(8.9, 10.8, t);
  d.vis = [mix(.02, -.215, come) + .010 * step - .055 * lean, 1.49 - .018 * Math.abs(step) + .004 * Math.sin(t * 1.7) - .035 * lean, mix(-2.0, -.40, come) + .06 * lean];
  const tilt = .04 * Math.sin(t * .5) + .15 * sss(7.0, 8.3, t) + .22 * sss(8.9, 10.4, t);
  d.turn = [.10 * (1 - ss(4.6, 5.6, t)) + .02 * Math.sin(t * .8), .10 * Math.sin(t * .35 + .5) + .22 * (ss(4.7, 5.2, t) - ss(5.7, 6.3, t)) * -1 + .05, tilt];
  d.horn = sss(FALL + .55, FALL + 1.75, t); d.eyes = ss(9.85, 10.5, t);
  const blink = (a, q) => Math.exp(-Math.pow((t - a) / q, 4)); d.lid = Math.max(.12, blink(5.35, .09), blink(6.75, .08), blink(11.02, .10), ss(11.66, 11.9, t)); if (t > 9.6) d.lid = Math.max(blink(11.02, .11), ss(11.62, 11.86, t));
  d.breath = [3.05, 5.9, 7.6, 10.7].reduce((a, k) => a + (t > k - .2 ? ss(k - .2, k + .35, t) * Math.exp(-Math.max(0, t - k - .35) * 1.25) : 0), 0);
  d.moon = (1 - .42 * ss(4.6, 6.4, t) - .06 * ss(FALL + .9, 10.2, t)) * (1 - .90 * ss(10.35, 11.4, t));
  // κάμερα: ένα πλάνο, από το τραπέζι προς την πόρτα
  const a = .10 * ss(0, 3.4, t) + .90 * sss(4.9, 9.9, t), hand = .006;
  d.cam = mix3([1.42, 1.44, 5.30], [.06, 1.43, 2.45], a); d.cam[0] += hand * (noise(t * .7) - .5) * 2; d.cam[1] += hand * (noise(t * .9 + 7) - .5) * 2 - .003 * d.jolt;
  const look = mix3([-.72, .98, 0], [-.150, 1.43, 0], ss(0, 1, a)); look[0] += .012 * (noise(t * .55 + 3) - .5); look[1] += .012 * (noise(t * .6 + 11) - .5);
  d.tan = mix(.345, .275, a); d.fwd = norm(look.map((x, i) => x - d.cam[i])); d.right = norm(cross(d.fwd, [0, 1, 0])); d.up = cross(d.right, d.fwd);
  d.focus = mix(4.3, Math.hypot(d.cam[0] + .2, d.cam[2] + .3), ss(.1, .8, a)); d.ap = mix(.030, .046, a);
  d.exp = mix(1.7, .92, ss(CATCH, CATCH + 1.1, t)) + .30 * ss(FALL + 1, FALL + 2.4, t); d.fade = ss(-.02, .5, t) * (1 - ss(11.84, 11.99, t));
  return d;
}

// Παγωμένα λουλούδια στο τζάμι: φτέρες που φυτρώνουν από τις άκρες.
function frostMap(n) {
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, l = document.createElement("canvas"); l.width = l.height = n; const g = l.getContext("2d"), k = n / 1024;
  g.fillStyle = "#1c1c1c"; g.fillRect(0, 0, n, n); g.lineCap = "round"; g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 260; i++) { const x = r() * n, y = r() * n, R = (30 + r() * 120) * k, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(255,255,255,${.03 + r() * .05})`); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
  const fern = (x, y, a, len, deep) => { const steps = Math.max(3, Math.round(len / (deep ? 5 : 7))), bend = (r() - .5) * .05, side0 = r() < .5 ? 1 : -1;
    for (let i = 0; i < steps; i++) { const left = 1 - i / steps, st = len / steps * k; const nx = x + Math.cos(a) * st, ny = y + Math.sin(a) * st; g.strokeStyle = `rgba(255,255,255,${(deep > 1 ? .20 : deep ? .30 : .5) * (.5 + .5 * left)})`; g.lineWidth = (deep > 1 ? .8 : deep ? 1.15 : 2.1) * (.4 + .6 * left) * k; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += bend + (r() - .5) * .07;
      if (deep < 2 && i > 0) for (const m of [-1, 1]) if (r() < .86) fern(x, y, a + m * (.95 + r() * .2) * 1, len * left * (deep ? .34 : .40) * (.7 + r() * .5), deep + 1); } };
  for (let i = 0; i < 230; i++) { const e = i % 4, inside = i > 90; const x = inside ? r() * n : e < 2 ? r() * n : e === 2 ? 0 : n, y = inside ? r() * n : e === 0 ? n : e === 1 ? 0 : r() * n; const to = inside ? r() * 6.28 : Math.atan2(n / 2 - y, n / 2 - x) + (r() - .5) * 1.5; fern(x, y, to, (inside ? 50 : 80) + r() * (inside ? 110 : 190), 0); }
  const soft = document.createElement("canvas"); soft.width = soft.height = n; const sg = soft.getContext("2d"); sg.filter = `blur(${7 * k}px)`; sg.drawImage(l, 0, 0); g.globalAlpha = .75; g.drawImage(soft, 0, 0); g.globalAlpha = 1;
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,255,255,${r() * .16})`; g.fillRect(r() * n, r() * n, (1 + r() * 1.6) * k, (1 + r() * 1.6) * k); }
  const w = document.createElement("canvas"); w.width = w.height = n; const q = w.getContext("2d"); q.fillStyle = "#000"; q.fillRect(0, 0, n, n); q.lineCap = "round";
  for (let i = 0; i < 70; i++) { let x = r() * n, y = r() * n * .8; const len = (40 + r() * 260) * k, W = (1 + r() * 1.6) * k; q.strokeStyle = "rgba(255,255,255,.42)"; q.lineWidth = W; q.beginPath(); q.moveTo(x, y); for (let s = 0; s < 8; s++) { x += (r() - .5) * 5 * k; y += len / 8; q.lineTo(x, y); } q.stroke(); q.fillStyle = "#fff"; q.beginPath(); q.ellipse(x, y, W * 1.35, W * 2, 0, 0, 7); q.fill(); }
  for (let i = 0; i < 900; i++) { q.fillStyle = `rgba(255,255,255,${.15 + r() * .5})`; q.beginPath(); q.arc(r() * n, r() * n, (.5 + r() * r() * 2.2) * k, 0, 7); q.fill(); }
  const A = g.getImageData(0, 0, n, n).data, B = q.getImageData(0, 0, n, n).data, O = new Uint8Array(n * n * 4), at = (x, y) => A[(((y + n) % n) * n + (x + n) % n) * 4];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; O[i] = A[i]; O[i + 1] = clamp(128 + (at(x - 2, y) - at(x + 2, y)) * 1.1, 0, 255); O[i + 2] = clamp(128 + (at(x, y + 2) - at(x, y - 2)) * 1.1, 0, 255); O[i + 3] = B[i]; }
  return O;
}
let P, T = {}, fbo, vao0, vaoP, nDust = 620, nSpark = 90, nFall = 180;
function tex2(w, h, ifmt, fmt, type, data, filter = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); t.w = w; t.h = h; return t; }
const target = (w, h) => tex2(Math.max(1, w), Math.max(1, h), gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null);
function into(t, layer) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? fbo : null); if (t) { layer === undefined ? gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0) : gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, layer); gl.viewport(0, 0, t.w, t.h); } else gl.viewport(0, 0, cv.width, cv.height); }
const tri = () => { gl.bindVertexArray(vao0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const bind = (p, name, unit, t, kind = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); gl.uniform1i(p.u(name), unit); };
function compile() { P = { bake: prog(VS, src("bake")), bake2: prog(VS, src("bake2")), scene: prog(VS, src("scene")), dof: prog(VS, src("dof")), down: prog(VS, src("down")), up: prog(VS, src("up")), final: prog(VS, src("final")), pts: prog(src("ptv"), src("ptf")) }; }
function init(size) {
  Object.values(P).forEach(check);
  fbo = gl.createFramebuffer(); vao0 = gl.createVertexArray();
  const L = 6, arr = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(size) + 1, gl.RGBA8, size, size, L); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); t.w = t.h = size; return t; };
  T.A = arr(); T.B = arr(); const depth = [.065, .014, .007, .016, .003, .010];
  gl.useProgram(P.bake); for (let i = 0; i < L; i++) { into(T.A, i); gl.uniform1i(P.bake.u("uLayer"), i); gl.uniform1f(P.bake.u("uSize"), size); tri(); }
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, T.A); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.useProgram(P.bake2); for (let i = 0; i < L; i++) { into(T.B, i); bind(P.bake2, "uA", 0, T.A, gl.TEXTURE_2D_ARRAY); gl.uniform1f(P.bake2.u("uLayerF"), i); gl.uniform1f(P.bake2.u("uDepth"), depth[i]); gl.uniform1f(P.bake2.u("uSize"), size); tri(); }
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, T.B); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  const N = 32, data = new Uint8Array(N * N * N); let seed = 1; for (let i = 0; i < data.length; i++) data[i] = (seed = seed * 16807 % 2147483647) >> 8 & 255;
  T.N = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, T.N); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, N, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  T.F = tex2(1024, 1024, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, frostMap(1024), gl.LINEAR, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
  let s2 = 3; const r = () => (s2 = s2 * 16807 % 2147483647) / 2147483647, pts = new Float32Array((nDust + nSpark + nFall) * 4); for (let i = 0; i < nDust + nSpark + nFall; i++) pts.set([r(), r(), r(), r() * .99 + (i < nDust ? 0 : i < nDust + nSpark ? 3 : i % 2 ? 6 : 7)], i * 4);
  vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
}
let size = "";
function resize(w, h) { if (size === w + "x" + h) return; size = w + "x" + h; for (const t of [T.acc, T.one, T.dof, ...(T.bl || [])]) if (t) gl.deleteTexture(t); T.acc = target(w, h); T.one = target(w, h); T.dof = target(w, h); T.bl = []; for (let i = 1; i <= 6; i++) T.bl.push(target(w >> i, h >> i)); }
function camera(p, d, w, h) { gl.uniform3fv(p.u("uCam"), d.cam); gl.uniform3fv(p.u("uRight"), d.right); gl.uniform3fv(p.u("uUp"), d.up); gl.uniform3fv(p.u("uFwd"), d.fwd); gl.uniform1f(p.u("uTan"), d.tan); gl.uniform2f(p.u("uRes"), w, h); }
// Ένα καρέ. spp = πόσα δείγματα ανά σημείο, shutter = πόσο χρόνο μένει ανοιχτό το διάφραγμα.
function draw(t, w, h, spp = 1, shutter = 0) {
  resize(w, h); const mid = direct(t); if (window.film?.cam) Object.assign(mid, film.cam);  gl.disable(gl.BLEND);
  into(T.acc); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let i = 0; i < spp; i++) {
    const tt = clamp(t + ((i + .5) / spp - .5) * shutter, 0, DUR), d = shutter ? direct(tt) : mid, p = P.scene; gl.useProgram(p); into(T.acc);
    const halton = (n, b) => { let f = 1, r = 0; while (n) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; };
    camera(p, d, w, h); gl.uniform2f(p.u("uJit"), spp > 1 ? halton(i + 1, 2) - .5 : 0, spp > 1 ? halton(i + 1, 3) - .5 : 0); gl.uniform1f(p.u("uSeed"), i + Math.floor(t * 24) * 7 % 61);
    for (const [k, v] of Object.entries({ uT: tt, uFire: d.fire, uFlame: d.flame, uEmber: d.ember, uFront: d.front, uReach: d.reach, uJolt: d.jolt, uEyes: d.eyes, uLid: d.lid, uBreath: d.breath, uHorn: d.horn, uFrostS: d.frost, uCandle: d.candle, uMoon: d.moon })) gl.uniform1f(p.u(k), v);
    gl.uniform3fv(p.u("uVis"), d.vis); gl.uniform3fv(p.u("uTurn"), d.turn); gl.uniform4fv(p.u("uFist"), d.fist); gl.uniform4f(p.u("uElbow"), ...d.elbow, 0); gl.uniform1fv(p.u("uS"), d.s);
    bind(p, "uA", 0, T.A, gl.TEXTURE_2D_ARRAY); bind(p, "uB", 1, T.B, gl.TEXTURE_2D_ARRAY); bind(p, "uN", 2, T.N, gl.TEXTURE_3D); bind(p, "uFrost", 3, T.F);
    gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / spp); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); tri(); gl.disable(gl.BLEND); gl.flush();
  }
  const d = mid; let p = P.dof; gl.useProgram(p); into(T.dof); bind(p, "uS", 0, T.acc); gl.uniform2f(p.u("uRes"), w, h); gl.uniform1f(p.u("uFocus"), d.focus); gl.uniform1f(p.u("uAp"), d.ap); tri();
  p = P.pts; gl.useProgram(p); camera(p, d, w, h); bind(p, "uS", 0, T.acc); gl.uniform1f(p.u("uAsp"), w / h); gl.uniform1f(p.u("uT"), t); gl.uniform1f(p.u("uFire"), d.fire); gl.uniform1f(p.u("uFlame"), d.flame); gl.uniform1f(p.u("uReach"), d.reach); gl.uniform1f(p.u("uMoon"), d.moon); gl.uniform1f(p.u("uFocus"), d.focus); gl.uniform3fv(p.u("uVis"), d.vis);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(vaoP); gl.drawArrays(gl.POINTS, 0, nDust + nSpark + nFall); gl.disable(gl.BLEND);
  p = P.down; gl.useProgram(p); T.bl.forEach((b, i) => { into(b); bind(p, "uS", 0, i ? T.bl[i - 1] : T.dof); gl.uniform1f(p.u("uFirst"), i ? 0 : 1); tri(); });
  p = P.up; gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = T.bl.length - 1; i > 0; i--) { into(T.bl[i - 1]); bind(p, "uS", 0, T.bl[i]); gl.uniform1f(p.u("uK"), .85); tri(); } gl.disable(gl.BLEND);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  p = P.final; gl.useProgram(p); into(null); bind(p, "uS", 0, T.dof); bind(p, "uB", 1, T.bl[0]); gl.uniform2f(p.u("uRes"), w, h); gl.uniform1f(p.u("uT"), t); gl.uniform1f(p.u("uExp"), d.exp); gl.uniform1f(p.u("uBloom"), .085); gl.uniform1f(p.u("uFade"), d.fade); tri();
}
