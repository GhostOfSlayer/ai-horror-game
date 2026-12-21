// Plays every night and every ending in a phone-sized browser. Run: node test.js
const { chromium } = require("playwright");
const fs = require("fs");
const dir = __dirname + "/game/";
const problems = [];

async function open(browser, name, viewport, mockAI) {
  const page = await browser.newPage({ viewport });
  page.on("pageerror", e => problems.push(`${name}: ${e}`));
  await page.route("**/fonts.g*/**", r => r.abort());
  // Faster clock, and a hook that lets the test see who is fake.
  await page.route("**/game.js", r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(dir + "game.js", "utf8")
    .replace("new Promise(r => setTimeout(r, ms))", "new Promise(r => setTimeout(r, ms / 25))")
    .replace(/\n  title\(\);\n}/, "\n  window.peek = () => ({ g, keep });\n  title();\n}") }));
  if (mockAI) await page.addInitScript(() => { window.claude = { use: async n => n === "sample" ? async () => ({ text: "Τρεις, σου λέω." }) : null }; });
  await page.goto("file://" + dir + "index.html");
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
    await page.fill("#line", "Έχεις τρία; Ξέρεις τη γιαγιά μου;"); await page.click("#say"); await ready(page);
    if (await page.isVisible("#end")) break;
    if (shot && step === 0) await page.screenshot({ path: `/tmp/w/night${s.n + 1}.png` });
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

async function campaign(browser, name, viewport, { mockAI, from = 0, frozen = [], shots }) {
  const page = await open(browser, name, viewport, mockAI);
  await page.evaluate(([from, frozen]) => localStorage.setItem("dodeka-nychtes", JSON.stringify({ night: from, frozen, saved: ["stathis", "vaso"], lines: ["Πού μένεις;"] })), [from, frozen]);
  await page.reload();
  if (mockAI) await page.check("#ai");
  await page.click("#play");
  const log = [];
  for (let n = from; n < 12; n++) {
    const title = await night(page, true, shots);
    log.push(title);
    if (/Άνοιξες|φωτιά|άνθρωπο/.test(title)) { problems.push(`${name}: died on night ${n + 1}: ${title}`); break; }
    if (shots && n === 11) await page.screenshot({ path: "/tmp/w/finale.png" });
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
  console.log("death:", title, "| remembered:", /ψίθυρος/.test(whisper));
  await page.close();
}

function words() {
  const vm = require("vm"), box = {};
  vm.createContext(box);
  vm.runInContext(["story.js", "nights.js"].map(f => fs.readFileSync(dir + f, "utf8")).join("\n") + ";globalThis.X={PEOPLE,COMMON,SHRUG,GRANDMA,saysThree}", box);
  const { PEOPLE, COMMON, SHRUG, GRANDMA, saysThree } = box.X;
  const lies = [...PEOPLE, GRANDMA].flatMap(p => p.lines.map(l => l[2])).concat(COMMON.flatMap(c => c[2]), SHRUG[1], GRANDMA.hello);
  for (const s of lies) if (saysThree(s)) problems.push("a fake line says the word: " + s);
}

(async () => {
  fs.mkdirSync("/tmp/w", { recursive: true });
  words();
  const browser = await chromium.launch();
  await Promise.all([
    campaign(browser, "clean", { width: 390, height: 760 }, { shots: true }),
    campaign(browser, "ai-mock", { width: 360, height: 640 }, { mockAI: true }),
    campaign(browser, "with-losses", { width: 1100, height: 700 }, { from: 4, frozen: ["lenio", "antonis", "marina", "elpida", "fotis"] }),
    death(browser)
  ]);
  await browser.close();
  console.log(problems.length ? problems.join("\n") : "no problems");
  process.exit(problems.length ? 1 : 0);
})();
