// Τα πρόσωπα του παιχνιδιού, φτιαγμένα όπως ο άνθρωπος της ταινίας. Χρειάζεται μόνο το people.glsl.
// node people.js look έξοδος.png πλάτος δείγματα '[{"who":0,"mood":0,"layer":1,"V":[x0,y0,w,h]},...]' στήλες
// node people.js bake φάκελος δείγματα 0,1,2... (ή in, grin, near, back για ένα μέρος τους)     και μετά python3 packpeople.py φάκελος
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const FS = fs.readFileSync(path.join(__dirname, "people.glsl"), "utf8"), [mode, out, a, b, c, d] = process.argv.slice(2);
function setup(FS) {
  const cv = document.createElement("canvas"), g = cv.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: false }), P = g.createProgram();
  for (const [k, s] of [[g.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}"], [g.FRAGMENT_SHADER, FS]]) { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); g.attachShader(P, o); }
  g.linkProgram(P); g.useProgram(P); const n = 32, N = new Float32Array(n ** 3); let s = 12345; for (let i = 0; i < N.length; i++) { s = (s * 16807) % 2147483647; N[i] = s / 2147483647; }
  const t = g.createTexture(); g.bindTexture(g.TEXTURE_3D, t); g.texImage3D(g.TEXTURE_3D, 0, g.R16F, n, n, n, 0, g.RED, g.FLOAT, N); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.REPEAT], [g.TEXTURE_WRAP_R, g.REPEAT]]) g.texParameteri(g.TEXTURE_3D, k, v);
  const u = n => g.getUniformLocation(P, n);
  window.render = (o, W, H, side) => { cv.width = W; cv.height = H; g.viewport(0, 0, W, H); const S = { who: 0, mood: 0, layer: 1, lid: 0, gaze: 0, glow: 1, horns_: 0, dry: 0, turn: 0, V: [-.5, -.472, 1, 1], ...o }; for (const k of ["who", "mood", "layer", "horns_", "dry"]) g.uniform1i(u(k), S[k]); for (const k of ["lid", "gaze", "glow", "turn"]) g.uniform1f(u(k), S[k]); g.uniform4f(u("V"), ...S.V); g.uniform2f(u("R"), W, H);
    const sum = new Float32Array(W * H * 4), px = new Uint8Array(W * H * 4), N = side * side; for (let i = 0; i < N; i++) { g.uniform2f(u("J"), (i % side + .5) / side - .5, (Math.floor(i / side) + .5) / side - .5); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); for (let k = 0; k < px.length; k++) sum[k] += px[k]; }
    const im = new ImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4, al = sum[s + 3]; if (al) for (let k = 0; k < 3; k++) im.data[d + k] = sum[s + k] / al * 255; im.data[d + 3] = al / N; }
    const l = document.createElement("canvas"); l.width = W; l.height = H; l.getContext("2d").putImageData(im, 0, 0); return l; };
}
(async () => { const br = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] }), p = await br.newPage(); p.setDefaultTimeout(0); await p.evaluate(`window.FS=${JSON.stringify(FS)}`); await p.evaluate(`(${setup.toString()})(window.FS)`).catch(e => { console.log(String(e).slice(0, 1500)); process.exit(1); });
  if (mode === "look") { const s = await p.evaluate(([w, side, list, cols]) => { const all = document.createElement("canvas"), hs = list.map(o => Math.round(w * (o.V ? o.V[3] / o.V[2] : 1))), h = Math.max(...hs); all.width = cols * w; all.height = Math.ceil(list.length / cols) * h; const c = all.getContext("2d"); c.fillStyle = "#2c3f58"; c.fillRect(0, 0, all.width, all.height); list.forEach((o, i) => c.drawImage(render(o, w, hs[i], side), i % cols * w, Math.floor(i / cols) * h)); return all.toDataURL("image/png").slice(22); }, [+a, +b, new Function("return " + c)(), +d || 3]); fs.writeFileSync(out, Buffer.from(s, "base64")); }
  if (mode === "bake" || mode === "in" || mode === "grin" || mode === "near" || mode === "back") {
    const A = { body: [-.31, -1.33, .62, 1.73, 248, 692], bust: [-.25, -.215, .5, .6, 360, 432], mood: [-.1, -.06, .2, .27, 144, 194], eyes: [-.075, .099, .15, .0556, 108, 40] };
    const save = async (name, o, W, H, k = 1) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await p.evaluate(([o, W, H, s]) => render(o, W, H, s).toDataURL("image/png").slice(22), [o, W, H, Math.round(+a * k)])), "base64"));
    for (const w of b.split(",").map(Number)) {
      if (mode === "back") { for (const l of [3, 4]) await save(`${w}-${l}-back`, { who: w, layer: l, dry: 1, turn: -2.5, V: [-.33, -.70, .66, 1.08] }, 264, 432); continue; }
      if (w === 10) { await save(`10-gape`, { who: 10, mood: 4, dry: 1, layer: 2, V: [-.16, -.15, .32, .42] }, 760, 998, .75); if (mode !== "near") for (const l of [0, 1]) await save(`10-${l}`, { who: 10, mood: 3, dry: 1, layer: l, V: [-.285, -.35, .57, .76] }, 720, 960, .75); continue; }
      if (w === 11) { for (const l of [0, 1]) await save(`11-${l}`, { who: 11, layer: l, V: [-.25, -1.39, .5, .92] }, 250, 460); continue; }
      if (mode !== "near") for (const l of [0, 1]) {
        const one = (key, tag, o = {}) => { const [x, y, vw, vh, W, H] = A[key]; return save(`${w}-${l}-${tag}`, { who: w, layer: l, ...o, V: [x, y, vw, vh] }, W, H); };
        if (mode === "grin") { await one("mood", "mood3", { mood: 3 }); continue; }
        if (mode === "in") { await one("body", "inbody", { dry: 1 }); await one("bust", "inbust", { dry: 1 }); continue; }
        await one("body", "body"); await one("bust", "bust");
        for (const m of [1, 2, 3]) await one("mood", "mood" + m, { mood: m });
        for (const m of [0, 1]) for (const [k, o] of [["half", { lid: .55 }], ["shut", { lid: 1 }], ["left", { gaze: -1 }], ["right", { gaze: 1 }]]) await one("eyes", `eyes${m}${k}`, { mood: m, ...o });
      }
      if (w < 9 && mode !== "in") for (const [n, m] of mode === "near" && c ? [[c, { close: 3, gape: 4 }[c]]] : [["close", 3], ["gape", 4]]) await save(`${w}-${n}`, { who: w, mood: m, layer: 2, V: [-.17, -.135, .34, .34] }, 760, 760, .75);
      console.log("πρόσωπο", w);
    }
  }
  await br.close(); })();
