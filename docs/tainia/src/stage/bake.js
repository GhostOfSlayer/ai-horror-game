// Ψήνει τις στρώσεις του δωματίου: node bake.js φάκελος πλάτος δείγματα [ονόματα,...]
const { chromium } = require("playwright"), fs = require("fs");
const off = { noVis: 1, glass: 0, fire: 0, flame: 0, ember: 0, candle: 0, moon: 0 };
const cold = { ...off, warm: 0 }, G = { "night-cold": 14, "night-warm": 14, fire: 2.2, ember: 10, candle: 8, out: 5, dawn: 1.6, flames: .45 };
const LAYERS = {
  "night-cold": [{ ...cold, moon: 1, haze: { glass: 1, frost: .3 } }, {}], "night-warm": [{ ...off, moon: 1, haze: { glass: 1, frost: 0 } }, {}],
  fire: [{ ...off, fire: 1, ember: 1, haze: { flame: .8 } }, { bloom: .055 }], ember: [{ ...cold, fire: .10, ember: .62, reach: 3.4 }, {}],
  candle: [{ ...off, candle: 1 }, {}], maps: [{ ...off, mode: 1, ap: .03 }, { raw: 1, bloom: 0 }],
  out: [{ ...off, glassOnly: 1, moon: 1, ap: 0 }, { bloom: 0 }], dawn: [{ ...off, glassOnly: 1, moon: 1, day: 1, ap: 0 }, { bloom: 0 }],
};
(async () => { const [out, w, spp, only] = process.argv.slice(2), b = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] }), p = await b.newPage(); let bad; p.on("console", m => { if (m.type() === "error") console.log(m.text().slice(0, 1500)); }); p.on("pageerror", e => { bad = 1; console.log(String(e).slice(0, 1500)); }); p.setDefaultTimeout(0);
  fs.mkdirSync(out, { recursive: true }); await p.goto("file:///tmp/stage.html?tex=" + (process.env.TEX || 2048)); while (!await p.evaluate("window.ready") && !bad) await p.waitForTimeout(100); if (bad) return b.close();
  for (const [name, [o, q]] of Object.entries(LAYERS)) { if (only && !only.split(",").includes(name)) continue; const a = Date.now(); fs.writeFileSync(`${out}/${name}.png`, Buffer.from(await p.evaluate(a => bakeLayer(...a), [o, +w, Math.round(w * 7 / 9), +spp, { gain: G[name], ...q }]), "base64")); console.log(name, Date.now() - a); }
  if (!only || only.includes("flames")) { // 64 στιγμές της φλόγας, που στο τέλος δένουν με την αρχή
    const s = await p.evaluate(async ([w, h, g]) => { const all = document.createElement("canvas"); all.width = w * 8; all.height = h * 8; const c = all.getContext("2d"); for (let i = 0; i < 64; i++) await flameCell(c, i, w, h, g); return all.toDataURL("image/png").slice(22); }, [144, 184, G.flames]); fs.writeFileSync(out + "/flames.png", Buffer.from(s, "base64")); }
  if (!only || only.includes("frost")) { const s = await p.evaluate(() => { const n = 512, o = frostMap(n), l = document.createElement("canvas"); l.width = l.height = n; const c = l.getContext("2d"), d = c.createImageData(n, n); for (let i = 0; i < n * n; i++) { for (let k = 0; k < 3; k++) d.data[i * 4 + k] = o[i * 4 + k]; d.data[i * 4 + 3] = 255; } c.putImageData(d, 0, 0); return l.toDataURL("image/png").slice(22); }); fs.writeFileSync(out + "/frost.png", Buffer.from(s, "base64")); }
  await b.close(); })();
