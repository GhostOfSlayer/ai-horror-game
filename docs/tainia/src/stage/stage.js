// Το ακίνητο σκηνικό: εικόνα 1080 x 840, με τα τζάμια της πόρτας πάντα στο ίδιο σημείο.
const PX = 1080, PY = 840, DOORX = 575.7, M = 211.5;   // M: σημεία ανά μέτρο στο επίπεδο της πόρτας
const SET = { cam: [-.3, 1.36, 5.0], he: [-1.66, 1.0, -.8, .84], tab: [-1.05, .05], chair: [2.42, -.35], icon: [.05, .2], rug: [0, 0], wall: .4, door: 1, glass: 1, glassOnly: 0, noVis: 0, day: 0, mode: 0, focus: 5, ap: .03, moon: 1, fire: 1, flame: 1, ember: 1, candle: 1, icon5: .42, warm: 1, frost: 0, reach: 9, t: 5.9, jitter: 1, prop: 0 };
const halton = (n, b) => { let f = 1, r = 0; while (n) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; };
function shootStage(o, w, h, spp, seed = 0) {
  const s = { ...SET, ...o }, [cx, cy, cz] = s.cam, d = direct(5.9), p = P.scene, F = M * cz;
  Object.assign(d, { cam: s.cam, fwd: [0, 0, -1], right: [1, 0, 0], up: [0, 1, 0], tan: 420 / F, focus: s.focus, ap: s.ap });
  resize(w, h); gl.disable(gl.BLEND); into(T.acc); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p);
  for (let i = 0; i < spp; i++) {
    gl.useProgram(p); into(T.acc); camera(p, d, w, h); const n = seed * spp + i + 1;
    gl.uniform2f(p.u("uShift"), (540 - (DOORX + cx * M)) / 420, (388.5 + (1.34 - cy) * M - 420) / 420 * 1);
    gl.uniform2f(p.u("uJit"), (halton(n, 2) - .5), (halton(n, 3) - .5)); gl.uniform1f(p.u("uSeed"), n);
    for (const [k, v] of Object.entries({ uT: s.t, uFire: s.fire, uFlame: s.flame, uEmber: s.ember, uFront: s.warm ? 20 : -.8, uReach: s.reach, uJolt: 0, uEyes: 0, uLid: 0, uBreath: 0, uHorn: 0, uFrostS: s.frost, uCandle: s.candle, uMoon: s.moon, uWall: s.wall, uDoor: s.door, uGlass: s.glass, uGlassOnly: s.glassOnly, uNoVis: s.noVis, uDay: s.day, uMode: s.mode })) gl.uniform1f(p.u(k), v);
    gl.uniform1i(p.u("uProp"), s.prop); gl.uniform2fv(p.u("uTab"), s.tab); gl.uniform2fv(p.u("uChair"), s.chair); gl.uniform2fv(p.u("uIcon"), s.icon); gl.uniform2fv(p.u("uRug"), s.rug); gl.uniform4fv(p.u("uHe"), s.he);
    gl.uniform3fv(p.u("uVis"), [-.215, 1.49, -.40]); gl.uniform3fv(p.u("uTurn"), [0, .05, 0]); gl.uniform4f(p.u("uFist"), 0, 0, 0, 0); gl.uniform4f(p.u("uElbow"), 0, 0, 0, 0);
    const w1 = s.warm ? 1 : 0; gl.uniform1fv(p.u("uS"), [w1, w1, s.warm && s.candle ? 1 : 0, w1, w1, s.warm && s.candle ? s.icon5 : 0, w1, w1]);
    bind(p, "uA", 0, T.A, gl.TEXTURE_2D_ARRAY); bind(p, "uB", 1, T.B, gl.TEXTURE_2D_ARRAY); bind(p, "uN", 2, T.N, gl.TEXTURE_3D); bind(p, "uFrost", 3, T.F);
    gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / spp); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); if (s.cut) { const [x, y, cw, ch] = s.cut, k = w / PX; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.round(x * k), Math.round(h - (y + ch) * k), Math.round(cw * k), Math.round(ch * k)); } tri(); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.finish();
  }
  let q = P.dof; gl.useProgram(q); into(T.dof); bind(q, "uS", 0, T.acc); gl.uniform2f(q.u("uRes"), w, h); gl.uniform1f(q.u("uFocus"), s.focus); gl.uniform1f(q.u("uAp"), s.ap); tri();
  q = P.down; gl.useProgram(q); T.bl.forEach((b, i) => { into(b); bind(q, "uS", 0, i ? T.bl[i - 1] : T.dof); gl.uniform1f(q.u("uFirst"), i ? 0 : 1); tri(); });
  q = P.up; gl.useProgram(q); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = T.bl.length - 1; i > 0; i--) { into(T.bl[i - 1]); bind(q, "uS", 0, T.bl[i]); gl.uniform1f(q.u("uK"), .85); tri(); } gl.disable(gl.BLEND);
}
// Δοκιμαστική εικόνα, όπως θα την έδειχνε η ταινία.
function preview(o, w, h, spp, exp = .92) {
  shootStage(o, w, h, spp); cv.width = w; cv.height = h;
  const p = P.final; gl.useProgram(p); into(null); bind(p, "uS", 0, T.dof); bind(p, "uB", 1, T.bl[0]); gl.uniform2f(p.u("uRes"), w, h); gl.uniform1f(p.u("uT"), 1); gl.uniform1f(p.u("uExp"), exp); gl.uniform1f(p.u("uBloom"), .085); gl.uniform1f(p.u("uFade"), 1); tri(); gl.finish();
  return cv.toDataURL("image/png").slice(22);
}
// Γράφει μια στρώση: φως σε 8 bit, e = (g x / (1 + g x)) ^ (1 / 2.2). Το παιχνίδι το ξεδιπλώνει με το ίδιο g.
let coder, sum;
function bakeLayer(o, w, h, spp, { gain = 4, bloom = .085, raw = 0, passes = 1, times = [5.9] } = {}) {
  coder ||= check(prog(VS, `#version 300 es
precision highp float; uniform sampler2D uS,uB; uniform float uG,uK,uRaw; in vec2 v; out vec4 o;
void main(){ vec3 x=texture(uS,v).rgb+texture(uB,v).rgb*uK*vec3(1.,.90,.82); if(uRaw<.5){ x=max(x,0.)*uG; x=pow(x/(1.+x),vec3(1./2.2)); } o=vec4(x,1.); }`));
  let lit = null; // η λάμψη από τις φλόγες και από τα τζάμια ψήνεται, οι φλόγες και τα τζάμια τα ζωγραφίζει το παιχνίδι
  if (o.haze) { shootStage({ ...o, ...o.haze }, w, h, 6); lit = T.bl; T.bl = null; size = ""; }
  shootStage(o, w, h, spp); cv.width = w; cv.height = h; const glow = lit ? lit[0] : T.bl[0];
  const p = coder; gl.useProgram(p); into(null); bind(p, "uS", 0, T.dof); bind(p, "uB", 1, glow); gl.uniform1f(p.u("uG"), gain); gl.uniform1f(p.u("uK"), bloom); gl.uniform1f(p.u("uRaw"), raw); tri(); gl.finish();
  return cv.toDataURL("image/png").slice(22);
}
// Ένα κελί με φλόγες: το κομμάτι της εικόνας FL, σε μικρό.
const FL = [20, 470, 216, 276];   // x, y, πλάτος, ύψος στην εικόνα
async function flameCell(c, i, w, h, gain) {
  const k = w / FL[2], W = Math.round(1080 * k), H = Math.round(840 * k), put = (t, a) => { const s = bakeLayer({ noVis: 1, glass: 0, fire: 0, ember: 0, candle: 0, moon: 0, mode: 2, ap: 0, flame: .8, t }, W, H, 3, { gain, bloom: 0 }); const im = new Image(); im.src = "data:image/png;base64," + s; return im.decode().then(() => { c.globalAlpha = a; c.drawImage(im, FL[0] * k, FL[1] * k, w, h, i % 8 * w, (i >> 3) * h, w, h); c.globalAlpha = 1; }); };
  const t = 20 + i / 20; await put(t, 1); if (i >= 50) await put(t - 64 / 20, (i - 49) / 15);
}
compile(); init(new URLSearchParams(location.search).get("tex") | 0 || 2048); window.ready = true;
