// Ψήνει ό,τι έχει δικό της κάθε νύχτα: μόνο το κομμάτι της εικόνας που αλλάζει, με και χωρίς το αντικείμενο.
// node bakeprops.js φάκελος δείγματα νύχτα,νύχτα,... και μετά python3 packprops.py φάκελος φάκελος-στρώσεων
const { chromium } = require("playwright"), fs = require("fs");
const off = { noVis: 1, glass: 0, fire: 0, flame: 0, ember: 0, candle: 0, moon: 0 }, cold = { ...off, warm: 0 };
const LAYERS = { cold: [{ ...cold, moon: 1, haze: { glass: 1, frost: .3 } }, { gain: 14 }], warm: [{ ...off, moon: 1, haze: { glass: 1, frost: 0 } }, { gain: 14 }], fire: [{ ...off, fire: 1, ember: 1, haze: { flame: .8 } }, { gain: 2.2, bloom: .055 }], candle: [{ ...off, candle: 1 }, { gain: 8 }] };
const CUT = { 12: [0, 190, 470, 310], 8: [0, 90, 760, 680], 11: [0, 110, 440, 640], 20: [450, 500, 160, 180] }, SHELF = [30, 230, 400, 270];
(async () => { const [out, spp, which] = process.argv.slice(2), b = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] }), p = await b.newPage(); p.setDefaultTimeout(0); p.on("pageerror", e => { console.log(String(e).slice(0, 900)); process.exit(1); });
  fs.mkdirSync(out, { recursive: true }); await p.goto("file:///tmp/stage.html?tex=" + (process.env.TEX || 2048)); while (!await p.evaluate("window.ready")) await p.waitForTimeout(100);
  for (const n of which.split(",").map(Number)) for (const [name, [o, q]] of Object.entries(LAYERS)) for (const prop of [n, 0]) {
    const cut = CUT[n] || SHELF, file = prop ? `${out}/${n}-${name}.png` : `${out}/base-${cut.join("_")}-${name}.png`; if (fs.existsSync(file)) continue;
    fs.writeFileSync(file, Buffer.from(await p.evaluate(a => bakeLayer(...a), [{ ...o, prop, cut: [cut[0] - 14, cut[1] - 14, cut[2] + 28, cut[3] + 28] }, 1620, 1260, +spp, q]), "base64")); console.log(n, name, prop ? "με" : "χωρίς"); }
  await b.close(); })();
