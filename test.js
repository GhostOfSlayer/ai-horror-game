// Plays every night in a phone-sized browser, in both languages. Run: node test.js
const { chromium } = require("playwright");
const fs = require("fs");
const dir = __dirname + "/game/";
const problems = [];

async function open(browser, name, viewport, mockAI, lang = "el") {
  const page = await browser.newPage({ viewport });
  page.on("pageerror", e => problems.push(`${name}: ${e}`));
  await page.route("**/fonts.g*/**", r => r.abort());
  // Served from a made-up web address: saved progress is not reliable across reloads on file://.
  await page.route("http://game.test/**", r => {
    const file = new URL(r.request().url()).pathname.slice(1);
    const type = { js: "text/javascript", css: "text/css", html: "text/html; charset=utf-8" }[file.split(".").pop()];
    r.fulfill({ contentType: type, body: fs.readFileSync(dir + file) });
  });
  // Faster clock, and a hook that lets the test see who is fake.
  await page.route("**/game.js", r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(dir + "game.js", "utf8")
    .replace("new Promise(r => setTimeout(r, ms))", "new Promise(r => setTimeout(r, ms / 25))")
    .replace(/\n  title\(\);\n}/, "\n  window.peek = () => ({ g, keep });\n  title();\n}") }));
  if (mockAI) await page.addInitScript(() => { window.claude = { use: async n => n === "sample" ? async () => ({ text: "Τρεις, σου λέω." }) : null }; });
  await page.addInitScript(l => localStorage.getItem("dodeka-glossa") || localStorage.setItem("dodeka-glossa", l), lang);
  await page.goto("http://game.test/index.html");
  return page;
}
const ready = page => page.waitForFunction(() => !document.getElementById("away").disabled || !document.getElementById("end").hidden, null, { timeout: 20000 });
const twice = async (page, id) => { await page.click("#" + id); await page.click("#" + id); };

// smart = lets humans in and keeps fakes out
async function night(page, smart, shot) {
  await page.click("#shut");
  for (let step = 0; step < 12; step++) {
    await ready(page);
    if (await page.isVisible("#end")) break;
    const s = await page.evaluate(() => { const { g } = peek(); return { type: g.events[g.n - 1].type, fakes: g.list.map(v => v.fake), n: g.night, sieve: !g.sieved }; });
    await page.click("#chips button >> nth=0"); await ready(page);
    await page.fill("#line", await page.evaluate(() => document.documentElement.lang) === "el" ? "Έχεις τρία; Ξέρεις τη γιαγιά μου;" : "Have you three? Do you know my grandma?"); await page.click("#say"); await ready(page);
    if (await page.isVisible("#end")) break;
    if (shot && step === 0) await page.screenshot({ path: `/tmp/w/${shot}-night${s.n + 1}.png` });
    const stillSame = await page.evaluate(() => peek().g.events[peek().g.n - 1].type);
    if (stillSame !== s.type) continue;
    if (await page.isVisible("#sieve") && await page.isEnabled("#sieve")) { await page.click("#sieve"); await ready(page); }
    if (await page.isVisible("#wood") && await page.isEnabled("#wood")) await page.click("#wood");
    const fakeAt = s.fakes.indexOf(true), humanAt = s.fakes.indexOf(false);
    const tab = i => page.click(`#tabs button >> nth=${i}`);
    if (s.type === "inside") { await tab(smart ? fakeAt : humanAt); await twice(page, "away"); }
    else if (s.type === "chimney") await twice(page, smart ? "away" : "open");
    else if (s.type === "self") await twice(page, smart ? "open" : "away");
    else if (s.type === "pair") { if (smart) await tab(humanAt); await twice(page, "open"); }
    else await twice(page, s.fakes[0] === !smart ? "open" : "away");
    await page.waitForTimeout(120);
  }
  await page.waitForSelector("#end:not([hidden])", { timeout: 20000 });
  return page.innerText("#endTitle");
}

async function campaign(browser, name, viewport, { mockAI, from = 0, frozen = [], shots, lang }) {
  const page = await open(browser, name, viewport, mockAI, lang);
  // Seed the saved progress before the page's scripts run.
  await page.addInitScript(([from, frozen]) => sessionStorage.seeded || (sessionStorage.seeded = 1, localStorage.setItem("dodeka-nychtes", JSON.stringify({ night: from, frozen, saved: ["stathis", "vaso"], lines: ["Πού μένεις;"] }))), [from, frozen]);
  await page.reload();
  if (mockAI) await page.check("#ai");
  await page.click("#play");
  const log = [];
  for (let n = from; n < 12; n++) {
    const title = await night(page, true, shots);
    log.push(title);
    if (n === from && from && !(await page.innerText("#endTitle")).includes(String(from + 1))) problems.push(`${name}: saved progress was not loaded: ${title}`);
    if (/Ξαναπαίξε|Replay/.test(await page.innerText("#again"))) { problems.push(`${name}: died on night ${n + 1}: ${title}`); break; }
    if (shots && n === 11) await page.screenshot({ path: `/tmp/w/${shots}-finale.png` });
    if (n < 11) await page.click("#again");
  }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0) problems.push(`${name}: page scrolls sideways by ${wide}px`);
  console.log(name, log.length, "nights, ended:", log.at(-1));
  await page.close();
}

async function death(browser) {
  const page = await open(browser, "death", { width: 360, height: 640 });
  await page.click("#play");
  const title = await night(page, false);
  await page.click("#again");
  const whisper = await page.innerText("#log");
  console.log("death:", title, "| remembered:", /ψίθυρος|whisper/.test(whisper));
  await page.close();
}

async function switching(browser) {
  const page = await open(browser, "switch", { width: 360, height: 640 }, false, "el");
  await page.click("#langs button[value=en]");
  const en = await page.innerText("#start");
  await page.reload();
  const kept = await page.innerText("#play");
  await page.screenshot({ path: "/tmp/w/title-en.png" });
  await page.click("#langs button[value=el]");
  if (/[α-ω]{3}/i.test(en.replace("Ελληνικά", "")) || kept !== "Play" || await page.innerText("#play") !== "Παίξε") problems.push("switch: language did not change cleanly");
  await page.close();
}

function words() {
  const vm = require("vm"), box = {};
  vm.createContext(box);
  vm.runInContext("const LANG = {};" + ["lang/el.js", "lang/en.js", "nights.js"].map(f => fs.readFileSync(dir + f, "utf8")).join("\n") + ";globalThis.X={LANG,NIGHTS}", box);
  const { LANG, NIGHTS } = box.X;
  for (const [code, L] of Object.entries(LANG)) {
    const lies = [...L.PEOPLE, L.GRANDMA].flatMap(p => p.lines.flatMap(l => l.slice(1).filter((_, i) => i % 2))).concat(L.COMMON.flatMap(c => c[2]), L.SHRUG[1], L.GRANDMA.hello, L.T.carolFake);
    for (const s of lies) if (L.saysThree(s)) problems.push(`${code}: a fake line says the word: ${s}`);
    for (const p of L.PEOPLE) {
      for (const q of p.asks) if (!p.lines.some(l => l[0].test(L.plain(q)))) problems.push(`${code}: ${p.name} has no answer of their own for: ${q}`);
      // A question that forces the word on the first visit must force it on every visit.
      for (const l of p.lines) if (L.saysThree(l[1]) && !l.slice(1).every((x, i) => i % 2 || L.saysThree(x))) problems.push(`${code}: a later answer of ${p.name} drops the word: ${l[1]}`);
      if (!p.asks.some(q => L.saysThree(p.lines.find(l => l[0].test(L.plain(q)))?.[1] || ""))) problems.push(`${code}: no question of ${p.name} forces the word`);
    }
    if (L.NIGHT_TEXT.length !== NIGHTS.length || L.MORNING.length !== NIGHTS.length) problems.push(code + ": nights without text");
    const missing = Object.keys(LANG.el.T).filter(k => !(k in L.T));
    if (missing.length) problems.push(`${code}: missing texts ${missing}`);
  }
}

(async () => {
  fs.mkdirSync("/tmp/w", { recursive: true });
  words();
  const browser = await chromium.launch();
  await Promise.all([
    campaign(browser, "greek", { width: 390, height: 760 }, { lang: "el", shots: "el" }),
    campaign(browser, "english", { width: 360, height: 640 }, { lang: "en", shots: "en" }),
    campaign(browser, "english-ai-mock", { width: 390, height: 760 }, { lang: "en", mockAI: true }),
    campaign(browser, "with-losses", { width: 1100, height: 700 }, { lang: "el", from: 4, frozen: ["lenio", "antonis", "marina", "elpida", "fotis"] }),
    death(browser),
    switching(browser)
  ]);
  await browser.close();
  console.log(problems.length ? problems.join("\n") : "no problems");
  process.exit(problems.length ? 1 : 0);
})();
