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
    const type = { js: "text/javascript", css: "text/css", html: "text/html; charset=utf-8", webp: "image/webp", mp3: "audio/mpeg" }[file.split(".").pop()];
    r.fulfill({ contentType: type, body: fs.readFileSync(dir + file) });
  });
  // Faster clock, and a hook that lets the test see who is fake.
  await page.route("**/game.js", r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(dir + "game.js", "utf8")
    .replace("new Promise(r => setTimeout(r, ms))", "new Promise(r => setTimeout(r, ms / 25))")
    .replace(/\n  title\(\);\n}/, "\n  window.peek = () => ({ g, keep });\n  window.visitor = (night, id, fake) => { heard.asked = {}; g = { night, over: true, events: [{ type: \"one\" }], n: 1, said: [], news: 0, taught: true, voice: NIGHTS[night].voice }; const p = id === \"grandma\" ? GRANDMA : person(id); const v = speaker(p, fake, undefined, p.tales && pick(p.tales)); return { v, say: q => readyReply(v, q) }; };\n  window.sitting = (ids, bad) => witnesses(ids.map(person), bad);\n  title();\n}") }));
  if (mockAI) await page.addInitScript(() => { window.claude = { use: async n => n === "sample" ? async () => ({ text: "Τρεις, σου λέω." }) : null }; });
  await page.addInitScript(l => localStorage.getItem("dodeka-glossa") || localStorage.setItem("dodeka-glossa", l), lang);
  await page.goto("http://game.test/index.html");
  return page;
}
const ready = page => page.waitForFunction(() => { const { g } = peek(); return !document.getElementById("end").hidden || !document.getElementById("away").disabled || g && !g.busy && g.list[g.sel]?.quiz?.length; }, null, { timeout: 20000 });
// The questions of the last night, answered rightly or wrongly.
async function quizzed(page, right) {
  for (;;) {
    await ready(page);
    const i = await page.evaluate(right => peek().g.list[0].quiz?.[0]?.options.findIndex(o => o.ok === right) ?? -1, right);
    if (i < 0 || await page.isVisible("#end")) return;
    await page.click(`#chips button >> nth=${i}`);
  }
}
const twice = async (page, id) => { await page.click("#" + id); await page.click("#" + id); };

// smart = lets humans in and keeps fakes out
async function night(page, smart, shot) {
  await page.click("#shut");
  for (let step = 0; step < 12; step++) {
    await ready(page);
    if (await page.isVisible("#end")) break;
    const s = await page.evaluate(() => { const { g } = peek(); return { type: g.events[g.n - 1].type, fakes: g.list.map(v => v.fake), n: g.night, sieve: !g.sieved }; });
    if (s.type === "self") { await quizzed(page, true); if (await page.isVisible("#end")) break; }
    // On some nights the questions run out before everyone has been asked.
    const canAsk = () => page.evaluate(() => peek().g.voice !== 0);
    if (await canAsk()) { await page.click("#chips button:not(.hearth) >> nth=0"); await ready(page); }
    if (await canAsk()) { await page.fill("#line", await page.evaluate(() => document.documentElement.lang) === "el" ? "Έχεις τρία; Ξέρεις τη γιαγιά μου;" : "Have you three? Do you know my grandma?"); await page.click("#say"); await ready(page); }
    if (await page.isVisible("#end")) break;
    if (shot && step === 0) await page.screenshot({ path: `/tmp/w/${shot}-night${s.n + 1}.png` });
    const stillSame = await page.evaluate(() => peek().g.events[peek().g.n - 1].type);
    if (stillSame !== s.type) continue;
    if (await page.isVisible("#sieve") && await page.isEnabled("#sieve")) { await page.click("#sieve"); await ready(page); }
    if (await page.isVisible("#wood") && await page.isEnabled("#wood")) await page.click("#wood");
    const fakeAt = s.fakes.indexOf(true), humanAt = s.fakes.indexOf(false);
    const tab = i => page.click(`#tabs button >> nth=${i}`);
    if (s.type === "inside") { await tab(smart ? fakeAt : humanAt); await twice(page, "away"); }
    else if (s.type === "chimney") {
      // Refusing is a struggle for the fire, which has its own test. Here the fire is full, and the player keeps blowing.
      await page.evaluate(() => { peek().g.fire = 100; const blow = setInterval(() => peek().g.over ? clearInterval(blow) : document.getElementById("blow").click(), 4); });
      await twice(page, smart ? "away" : "open");
    }
    else if (s.type === "self") await twice(page, smart ? "open" : "away");
    else if (s.type === "pair") {
      // The false one is sent away first. Opening while both are there lets both in.
      if (smart) { await tab(fakeAt); await twice(page, "away"); await ready(page); }
      await twice(page, "open");
    }
    else await twice(page, s.fakes[0] === !smart ? "open" : "away");
    await page.waitForTimeout(120);
  }
  await page.waitForSelector("#end:not([hidden])", { timeout: 20000 });
  return page.innerText("#endTitle");
}

// Saying no to the chimney: a low fire dies if nobody blows on it, and holds if somebody does.
async function chimney(browser) {
  // The last of them has a full fire and throws logs on it, but never blows.
  for (const [blows, fire] of [[false, 30], [true, 30], [false, 100]]) {
    const page = await open(browser, "chimney", { width: 360, height: 640 });
    await page.addInitScript(() => localStorage.setItem("dodeka-nychtes", JSON.stringify({ night: 10, saved: ["stathis"] })));
    await page.reload();
    await page.click("#play"); await page.click("#shut");
    await ready(page);
    await page.evaluate(() => { peek().g.list[0].fake = false; });
    await twice(page, "open");
    await page.waitForFunction(() => { const { g } = peek(); return g.list[0].id === "chimney" && !g.busy; }, null, { timeout: 20000 });
    await page.evaluate(([blows, fire]) => {
      Object.assign(peek().g, { fire, wood: 3 });
      if (fire === 100) setInterval(() => peek().g.fire < 70 && document.getElementById("wood").click(), 4);
      if (blows) setInterval(() => document.getElementById("blow").click(), 4);
    }, [blows, fire]);
    await twice(page, "away");
    await page.waitForSelector("#end:not([hidden])", { timeout: 20000 });
    const title = await page.innerText("#endTitle"), held = !/φωτιά|fire/i.test(title);
    if (held !== blows) problems.push(`chimney: ${blows ? "blew and the fire died" : "did nothing and survived"}: ${title}`);
    if (await page.isVisible("#blow")) problems.push("chimney: the blow button stayed");
    await page.close();
  }
  console.log("chimney: checked");
}

// Someone saved who knocks at a pair or with the telephone has left the fire, and the morning says of a false one only
// what the player heard.
async function leaving(browser) {
  for (const [night, id] of [[3, "vaso"], [2, "marina"]]) {
    const page = await open(browser, "leaving", { width: 360, height: 640 });
    await page.addInitScript(s => localStorage.setItem("dodeka-nychtes", JSON.stringify(s)), { night, saved: [id] });
    await page.reload(); await page.click("#play"); await page.click("#shut"); await ready(page);
    const said = await page.evaluate(id => document.getElementById("log").textContent.split(LANG.el.T.seatEmpty(LANG.el.PEOPLE.find(p => p.id === id).the)).length - 1, id);
    if (said !== 1) problems.push(`leaving: ${id} left the fire and it was said ${said} times`);
    await page.close();
  }
  for (const asked of [false, true]) {
    const page = await open(browser, "caught", { width: 360, height: 640 });
    await page.addInitScript(() => localStorage.setItem("dodeka-nychtes", JSON.stringify({ night: 5 })));
    await page.reload(); await page.click("#play"); await page.click("#shut"); await ready(page);
    await page.evaluate(() => Object.assign(peek().g.list[0], { fake: true, kind: "story" }));
    if (asked) { await page.click("#chips button:not(.hearth) >> nth=0"); await ready(page); }
    await page.evaluate(() => { peek().g.fire = 1; }); await page.waitForSelector("#end:not([hidden])", { timeout: 20000 });
    if (!await page.evaluate(asked => document.getElementById("truths").textContent.includes(LANG.el.T[asked ? "gaveAway" : "wouldGive"].story), asked)) problems.push(`caught: the morning does not fit what was heard (asked: ${asked})`);
    await page.close();
  }
  console.log("leaving: checked");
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

// What comes right up to the player covers the whole screen, unless milder scares were asked for. And the title says
// which night it is, from Christmas to Epiphany only.
async function covering(browser) {
  const check = (ok, what) => { if (!ok) problems.push("cover: " + what); };
  for (const calm of [false, true]) {
    const page = await open(browser, "cover", { width: 390, height: 844 });
    await page.evaluate(calm => localStorage.setItem("dodeka-rythmiseis", JSON.stringify({ calm })), calm);
    await page.reload(); await page.click("#play"); await page.click("#shut"); await ready(page);
    await page.evaluate(() => {
      peek().g.list[0].fake = true;
      window.covered = 0;
      const look = () => { const o = document.getElementById("over"), r = o.getBoundingClientRect(); if (!o.hidden) window.covered = Math.max(window.covered, r.height / innerHeight); requestAnimationFrame(look); };
      look();
    });
    await twice(page, "open");
    await page.waitForSelector("#end:not([hidden])", { timeout: 20000 });
    const covered = await page.evaluate(() => window.covered);
    check(calm ? covered === 0 : covered === 1, `${calm ? "mild" : "full"} scare covered ${covered} of the screen`);
    await page.close();
  }
  const page = await open(browser, "tonight", { width: 360, height: 640 });
  for (const [date, want] of [["2026-12-24T22:00", ""], ["2026-12-25T20:00", "νύχτα 1,"], ["2026-12-31T20:00", "νύχτα 7, Τα κάλαντα"], ["2027-01-01T02:00", "νύχτα 7,"], ["2027-01-05T20:00", "νύχτα 12,"], ["2027-01-06T12:00", "τα Φώτα"], ["2027-01-07T12:00", ""]]) {
    await page.clock.setFixedTime(new Date(date)); await page.reload();
    const got = await page.isVisible("#tonight") ? await page.innerText("#tonight") : "";
    check(want ? got.includes(want) : !got, `${date} says "${got}"`);
  }
  console.log("cover: checked");
  await page.close();
}

// Logs stay from night to night and are never fewer than two, a second game has another order, and tonight's night is
// the same for everyone and keeps nothing.
async function later(browser) {
  const check = (ok, what) => { if (!ok) problems.push("later: " + what); };
  const page = await open(browser, "later", { width: 360, height: 640 });
  const begin = async (save, button = "play") => {
    await page.evaluate(s => { localStorage.clear(); localStorage.setItem("dodeka-glossa", "el"); localStorage.setItem("dodeka-nychtes", JSON.stringify(s)); }, save);
    await page.reload(); await page.click("#" + button); await page.click("#shut"); await ready(page);
    return page.evaluate(() => { const { g, keep } = peek(); return { wood: g.wood, events: g.events.map(e => [e.type, e.id || e.ids, e.fake]), perm: keep.perm, keep }; });
  };
  for (const [save, want] of [[{ night: 3 }, 2], [{ night: 3, wood: 0 }, 2], [{ night: 3, wood: 4 }, 4], [{ night: 3, wood: 0, saved: ["stathis", "vaso", "lenio", "marina"] }, 4], [{ night: 3, wood: 99 }, 6]]) {
    const got = (await begin(save)).wood;
    check(got === want, `${JSON.stringify(save)} starts with ${got} logs`);
  }
  check((await begin({ night: 0 })).perm === null, "the first game is shuffled");
  const again = await begin({ night: 0, done: ["keeper"] });
  check(again.perm?.length === 9 || again.perm?.length === new Set(again.perm).size, "no new order after an ending");
  await page.clock.install({ time: new Date("2026-12-31T21:00:00") });
  const save = { night: 6, done: ["keeper"], saved: ["stathis"] };
  const one = await begin(save, "daily"), two = await begin(save, "daily");
  check(JSON.stringify(one.events) === JSON.stringify(two.events), "tonight's night is not the same twice");
  await page.evaluate(() => { peek().g.fire = .05; });
  await page.waitForSelector("#end:not([hidden])", { timeout: 20000 });
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem("dodeka-nychtes")));
  check(JSON.stringify(after) === JSON.stringify(save), "tonight's night changed the progress: " + JSON.stringify(after));
  const brag = await page.innerText("#echo");
  check(/31\/12/.test(brag) && !/Στάθ|Λενι|Βάσ|Γιώργ|Αντών|Μαρίν|Φώτη|Ελπίδ/.test(brag), "what is shared gives someone away: " + brag);
  console.log("later: checked");
  await page.close();
}

// Someone let in one night and left outside on a later one is lost, and only lost. The morning says so even if
// another was rescued. And a death on the last night starts that night again.
async function losing(browser) {
  const page = await open(browser, "lose", { width: 360, height: 640 });
  const seed = s => page.evaluate(s => localStorage.setItem("dodeka-nychtes", JSON.stringify(s)), s);
  await seed({ night: 5, saved: ["fotis"], frozen: ["stathis"] });
  await page.reload();
  await page.click("#play"); await page.click("#shut");
  for (const act of ["open", "away", "away"]) {
    await ready(page);
    await page.evaluate(human => { peek().g.list[0].fake = !human; }, await page.evaluate(() => peek().g.n < 3));
    await twice(page, act);
    await page.waitForTimeout(120);
  }
  await page.waitForSelector("#end:not([hidden])", { timeout: 20000 });
  const { saved, frozen } = await page.evaluate(() => peek().keep);
  if (String(saved) !== "stathis" || String(frozen) !== "fotis") problems.push(`lose: saved ${saved}, lost ${frozen}`);
  if (!/σχήμα ανθρώπου/.test(await page.innerText("#endText"))) problems.push("lose: the morning does not speak of the loss");
  await seed({ night: 11, saved: ["stathis"] });
  await page.reload();
  await page.click("#play"); await page.click("#shut"); await ready(page);
  await page.evaluate(() => { peek().g.fire = .05; });
  await page.waitForSelector("#end:not([hidden])", { timeout: 20000 });
  await page.click("#again");
  if (!await page.isVisible("#notebook")) problems.push("lose: a death on the last night does not start it again");
  console.log("lose: checked");
  await page.close();
}

// The last night turned round: who listens decides, the word cannot be typed, and the quiet questions of the first night
// stay remembered.
async function finale(browser, lang) {
  const page = await open(browser, "finale-" + lang, { width: 360, height: 640 }, false, lang);
  const check = (ok, what) => ok || problems.push(`finale-${lang}: ${what}`);
  const begin = async s => { await page.evaluate(s => localStorage.setItem("dodeka-nychtes", JSON.stringify(s)), s); await page.reload(); await page.click("#play"); await page.click("#shut"); await ready(page); };
  const end = () => page.waitForSelector("#end:not([hidden])", { timeout: 20000 }).then(() => page.evaluate(() => { const T = LANG[document.documentElement.lang].T, h = document.getElementById("endTitle").textContent; return Object.keys(T.endings).find(k => T.endings[k][0] === h) || (h === T.castOut[0] ? "cast" : h); }));
  for (const [name, save, right, act, want] of [
    ["all well", { saved: ["stathis", "vaso"], frozen: [] }, true, "open", "grandma"],
    ["some lost", { saved: ["stathis", "vaso"], frozen: ["fotis"] }, true, "open", "keeper"],
    ["most lost", { saved: ["stathis"], frozen: ["fotis", "vaso"] }, true, "open", "empty"],
    ["one given away", { saved: ["stathis", "vaso"], frozen: [], handed: true }, true, "open", "keeper"],
    ["shut out", { saved: ["stathis", "vaso"], frozen: [] }, true, "away", "chimney"],
    ["not believed", { saved: ["stathis", "vaso"], frozen: ["fotis"] }, false, null, "cast"],
    ["nobody by the fire", { saved: [], frozen: ["stathis", "fotis"] }, true, "open", "empty"],
  ]) {
    await begin({ night: 11, lines: [], ...save });
    check(await page.isDisabled("#open") && await page.isDisabled("#away"), name + ": the door can be decided before the questions");
    await quizzed(page, right);
    if (act) await twice(page, act);
    const got = await end();
    check(got === want, `${name}: ended with ${got}, not ${want}`);
    check(await page.isVisible("#endArt") === (want !== "cast"), name + ": the picture of the ending");
    if (want === "cast") { await page.click("#again"); check(await page.isVisible("#notebook"), "being put out does not start the night again"); }
  }
  // Typed answers, and the word that goes as it is typed.
  await begin({ night: 11, lines: [], saved: ["stathis", "vaso"], frozen: ["fotis"] });
  // Two of these answers are trees: the word they share must not confuse them.
  await page.evaluate(() => { const [ask, right, wrong] = LANG[document.documentElement.lang].T.quiz.find(q => /Fotis|Φώτης/.test(q[0])); peek().g.list[0].quiz[0] = { ask, options: [{ text: right, ok: true }, ...wrong.map(text => ({ text, ok: false }))] }; });
  await page.fill("#line", "xyz"); await page.click("#say");
  check(await page.evaluate(() => peek().g.list[0].quiz.length) === 3, "nonsense was taken for an answer");
  for (let i = 0; i < 2; i++) {
    await page.fill("#line", await page.evaluate(() => peek().g.list[0].quiz[0].options.find(o => o.ok).text.toUpperCase())); await page.click("#say");
    await page.waitForFunction(n => peek().g.list[0].quiz.length === n, 2 - i); await ready(page);
  }
  await page.fill("#line", ""); await page.type("#line", lang === "el" ? "Τρεις " : "Three ");
  await page.waitForFunction(() => !peek().g.list[0].quiz.length);
  await page.waitForFunction(() => !document.getElementById("away").disabled);
  check(await page.evaluate(() => peek().g.list[0].trust) === 3, "typed answers were not understood");
  check(!/^(Τρεις|Τρία|Three)$/m.test(await page.innerText("#log")), "the player said the word");
  // The hint of the first night looks at everything that was said, not only the last answer.
  await page.evaluate(() => localStorage.clear()); await page.evaluate(l => localStorage.setItem("dodeka-glossa", l), lang);
  await page.reload(); await page.click("#play"); await page.click("#shut"); await ready(page);
  await page.evaluate(() => { const v = peek().g.list[0]; Object.assign(v, { fake: false, shaken: false, faults: [] }); });
  for (const n of [0, 2, 3]) { await page.fill("#line", await page.evaluate(n => peek().g.list[0].asks[n], n)); await page.click("#say"); await page.waitForFunction(() => peek().g.busy); await ready(page); }
  check(await page.evaluate(() => document.getElementById("hint").textContent === LANG[document.documentElement.lang].T.hints.said), "the hint forgets that the word was said");
  // The title lists all four endings once one has been found, and marks those found. Before that, none.
  check(!await page.evaluate(() => peek().keep.done.length) && !await page.evaluate(() => { document.getElementById("end").hidden = true; return !document.getElementById("endings").hidden; }), "endings are listed before any was found");
  await page.evaluate(() => localStorage.setItem("dodeka-nychtes", JSON.stringify({ done: ["keeper", "chimney"] })));
  await page.reload();
  check(await page.isVisible("#endings") && await page.locator("#endingList li").count() === 4 && await page.locator("#endingList li.found").count() === 2, "the title does not list the endings");
  console.log(`finale-${lang}: checked`);
  await page.close();
}

async function switching(browser) {
  const page = await open(browser, "switch", { width: 360, height: 640 }, false, "el");
  if (await page.isVisible("#fire")) problems.push("switch: the fire shows behind the title");
  await page.click("#langs button[value=en]");
  const en = await page.innerText("#start");
  await page.reload();
  const kept = await page.innerText("#play");
  await page.screenshot({ path: "/tmp/w/title-en.png" });
  await page.click("#langs button[value=el]");
  if (/[α-ω]{3}/i.test(en.replace("Ελληνικά", "")) || kept !== "Play" || await page.innerText("#play") !== "Παίξε") problems.push("switch: language did not change cleanly");
  await page.close();
}

// Pause stops the fire and the visitor, settings open from there, and leaving starts the night over.
async function pausing(browser) {
  const page = await open(browser, "pause", { width: 360, height: 640 });
  const state = () => page.evaluate(() => ({ fire: peek().g.fire, n: peek().g.n, log: document.getElementById("log").innerText }));
  const check = (ok, what) => { if (!ok) problems.push("pause: " + what); };
  const still = async what => {
    await page.waitForTimeout(100);   // whatever was already being said this instant
    const before = await state();
    await page.waitForTimeout(1500);
    check(JSON.stringify(await state()) === JSON.stringify(before), what);
  };
  await page.click("#play"); await page.click("#shut");
  check(await page.isVisible("#fire"), "no fire during the night");
  await page.click("#pause");
  await still("the visitor came while paused");
  await page.click("#resume"); await ready(page);
  await page.click("#pause");
  await still("the fire burned while paused");
  await page.screenshot({ path: "/tmp/w/pause.png" });
  await page.click("#pausedSettings");
  await page.fill("#volume", "40");
  await page.screenshot({ path: "/tmp/w/settings.png" });
  check(await page.evaluate(() => JSON.parse(localStorage.getItem("dodeka-rythmiseis")).volume) === .4, "volume was not kept");
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  check(!await page.isVisible("#paused") && !await page.isVisible("#settings"), "Escape does not go back");
  const fire = (await state()).fire;
  // It waits a little first, while the last words are being read.
  check(await page.waitForFunction(f => peek().g.fire < f, fire, { timeout: 9000 }).then(() => true, () => false), "the fire does not burn after the pause");
  // Another app comes to the front.
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; });
  check(await page.isVisible("#paused"), "leaving the page does not pause");
  await page.click("#resume");
  // Leave in the middle of an answer: none of it may reach the next night.
  await page.click("#chips button:not(.hearth) >> nth=0");
  await page.click("#pause"); await twice(page, "leave");
  check(await page.isVisible("#start") && !await page.isVisible("#pause"), "leaving does not reach the title");
  await page.click("#play");
  await page.waitForTimeout(800);
  const fresh = await state();
  check(fresh.n === 0 && fresh.fire === 80 && fresh.log.split("\n\n").length === 2, "the old night went on: " + JSON.stringify(fresh));
  const title = await night(page, true);
  check(/1/.test(title), "the night does not finish after leaving: " + title);
  check(!await page.isVisible("#pause"), "pause is offered on the end screen");
  console.log("pause: then", title);
  await page.close();
}

async function updating(browser) {
  const page = await open(browser, "update", { width: 360, height: 640 });
  const check = (ok, what) => { if (!ok) problems.push("update: " + what); };
  const press = async () => { await page.click("#update"); await page.waitForFunction(() => !document.getElementById("update").disabled); return page.innerText("#updateNote"); };
  await page.click("#startSettings");
  check(/20\d\d-/.test(await page.innerText("#updateNote")), "no version on screen");
  check(/πιο νέα/.test(await press()), "same version not recognised");
  await page.route("**/feedback.js", r => r.abort());
  check(/internet/.test(await press()), "a failed check is not reported");
  await page.unroute("**/feedback.js");
  await page.route("**/feedback.js", r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(dir + "feedback.js", "utf8").replace(/VERSION = "[^"]+"/, 'VERSION = "2099-01-01a"') }));
  check(/νέα έκδοση/.test(await press()), "newer version not found");
  await page.screenshot({ path: "/tmp/w/update.png" });
  await Promise.all([page.waitForEvent("load"), page.click("#update")]);
  await page.click("#startSettings");
  check((await page.innerText("#updateNote")).includes("2099-01-01a"), "the new version was not loaded");
  console.log("update: checked");
  await page.close();
}

// The instructions open from both menus, and a copy of the progress comes back whole.
async function moving(browser) {
  const page = await open(browser, "move", { width: 360, height: 640 });
  const check = (ok, what) => { if (!ok) problems.push("move: " + what); };
  const kept = () => page.evaluate(() => localStorage.getItem("dodeka-nychtes"));
  const mine = { night: 4, saved: ["stathis", "vaso"], frozen: ["lenio"], lines: ["Πού μένεις; <b>☃</b>"], death: { 4: "Την άλλη φορά άνοιξες." }, handed: false, done: ["keeper"] };
  await page.evaluate(p => localStorage.setItem("dodeka-nychtes", JSON.stringify(p)), mine);
  await page.reload();
  await page.click("#startHow");
  check(await page.locator("#howList li").count() === await page.evaluate(() => LANG.el.T.howto.length + (matchMedia("(pointer:fine)").matches ? 1 : 0)), "the instructions are not all there");
  await page.screenshot({ path: "/tmp/w/howto.png" });
  await page.click("#howClose");
  await page.click("#startSettings"); await page.click("#backupOpen");
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("#exportFile")]);
  const code = fs.readFileSync(await file.path(), "utf8");
  // On a phone with nothing saved.
  await page.evaluate(() => localStorage.removeItem("dodeka-nychtes"));
  await page.reload();
  await page.click("#startSettings"); await page.click("#backupOpen");
  for (const bad of ["", "γεια", code.slice(0, -9), "FOTA1:" + Buffer.from('{"night":99}').toString("base64") + ":", "FOTA1:" + Buffer.from('{"night":3}').toString("base64") + ":"]) {
    await page.fill("#importCode", bad); await page.click("#importLoad");
    check(/δεν άλλαξε/.test(await page.innerText("#importNote")) && await kept() === null, "accepted a bad code: " + bad.slice(0, 20));
  }
  await page.setInputFiles("#importFile", { name: "x.txt", mimeType: "text/plain", buffer: Buffer.from(code) });
  await page.waitForSelector("#importLoad.sure");
  check(await kept() === null, "loaded without asking");
  await page.screenshot({ path: "/tmp/w/import.png" });
  await page.click("#importLoad");
  const back = JSON.parse(await kept());
  check(Object.keys(mine).every(k => JSON.stringify(back[k]) === JSON.stringify(mine[k])), "the progress changed on the way: " + JSON.stringify(back));
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  check((await page.innerText("#play")).includes("5"), "the title does not show the loaded night");
  // In the middle of a night: the night stops, and does not write over what was loaded.
  await page.click("#play"); await page.click("#shut"); await page.click("#pause");
  await page.click("#pausedHow"); await page.keyboard.press("Escape");
  check(await page.isVisible("#paused") && !await page.isVisible("#howto"), "Escape from the instructions does not go back to the pause");
  await page.click("#pausedSettings"); await page.click("#backupOpen");
  await page.fill("#importCode", "Το αντίγραφο: " + code.replace(/(.{60})/g, "$1\n") + " γεια"); await twice(page, "importLoad");
  await page.click("#backupClose"); await page.click("#settingsClose");
  check(await page.isVisible("#start") && !await page.isVisible("#paused"), "loading during a night does not reach the title");
  await page.waitForTimeout(500);
  check(JSON.parse(await kept()).night === 4, "the old night wrote over the loaded progress");
  console.log("move: checked");
  await page.close();
}

// The chosen text size is applied and kept, and nothing spills off a small phone at the largest.
async function sizing(browser) {
  const page = await open(browser, "size", { width: 360, height: 560 });
  const check = (ok, what) => { if (!ok) problems.push("size: " + what); };
  const px = () => page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  await page.click("#install");
  check(await page.isVisible("#installNote"), "no install instructions");
  const normal = await px();
  await page.click("#startSettings"); await page.selectOption("#textSize", "1.3");
  check(Math.abs(await px() - normal * 1.3) < .1, "text did not grow");
  await page.screenshot({ path: "/tmp/w/big-settings.png" });
  await page.reload();
  check(Math.abs(await px() - normal * 1.3) < .1, "size was not kept");
  await page.click("#play"); await page.click("#shut"); await ready(page);
  await page.screenshot({ path: "/tmp/w/big-night.png" });
  check(await page.evaluate(() => document.getElementById("open").getBoundingClientRect().bottom <= innerHeight && document.getElementById("log").clientHeight >= 90), "no room left to read at the largest size");
  console.log("size: checked");
  await page.close();
}

// The language changes from the settings too, and endings are erased only when asked for by name.
async function settingsExtras(browser) {
  const check = (ok, what) => { if (!ok) problems.push("extras: " + what); };
  const page = await open(browser, "extras", { width: 360, height: 640 });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("dodeka-nychtes")));
  const lang = () => page.evaluate(() => document.documentElement.lang);
  await page.evaluate(() => localStorage.setItem("dodeka-nychtes", JSON.stringify({ night: 3, done: ["keeper"] })));
  await page.reload();
  await page.click("#startSettings");
  await page.click("#langRow button[value=en]");
  check(await lang() === "en" && (await page.innerText("#settingsTitle")) === "Settings" && (await saved()).night === 3, "language from the title");
  await page.click("#settingsClose");
  await page.click("#play"); await page.click("#shut");
  await page.click("#pause"); await page.click("#pausedSettings");
  check(!await page.isVisible("#wipe"), "erasing offered during a night");
  await page.click("#langRow button[value=el]");
  check(await lang() === "en" && await page.isVisible("#langNote"), "changed during a night without asking");
  await page.screenshot({ path: "/tmp/w/settings-lang.png" });
  await page.click("#langRow button[value=el]");
  check(await lang() === "el" && !await page.isVisible("#paused") && (await saved()).night === 3, "language during a night");
  await page.click("#settingsClose");
  check(await page.isVisible("#start"), "not back on the title");
  await page.click("#restart"); await page.click("#restart");
  check((await saved()).night === 0 && String((await saved()).done) === "keeper", "start over lost the endings");
  await page.click("#startSettings"); await page.click("#wipe");
  check(String((await saved()).done) === "keeper", "erased on the first tap");
  await page.click("#wipe");
  check(!(await saved()).done.length && !await page.isVisible("#wipe"), "endings were not erased");
  await page.click("#settingsClose");
  check(!await page.isVisible("#restart"), "start over still offered");
  console.log("extras: checked");
  await page.close();
}

// A night is counted once, nothing personal travels, and the note is shown.
async function counting(browser) {
  const check = (ok, what) => { if (!ok) problems.push("count: " + what); };
  const sent = [];
  const page = await open(browser, "count", { width: 360, height: 640 });
  await page.route("**/*.goatcounter.com/**", r => { sent.push(new URL(r.request().url())); r.fulfill({ contentType: "image/gif", body: "" }); });
  // The test address ends in .test, which is never counted, so that rule is lifted here.
  await page.route("**/analytics.js", r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(dir + "analytics.js", "utf8").replace('"ostafota-game"', '"probe"').replace("|\\.test$", "") }));
  await page.reload();
  await page.click("#startSettings");
  check(await page.isVisible("#privacy"), "no privacy note");
  await page.click("#settingsClose");
  await page.click("#play");
  await night(page, true);
  await page.reload();
  await page.click("#restart"); await page.click("#restart");
  await page.click("#play");
  await page.waitForTimeout(300);
  const names = sent.map(u => u.searchParams.get("p"));
  check(names.filter(n => n === "event-night-1").length === 1 && names.includes("event-dawn-1") && names.filter(n => n === "/").length === 2, "wrong counts: " + names);
  check(sent.every(u => [...u.searchParams.keys()].every(k => "pte".includes(k))), "more than a name was sent");
  const rules = await page.evaluate(() => {
    const ok = { code: "x", protocol: "https:", hostname: "a.github.io", online: true };
    return [ok, { ...ok, code: "" }, { ...ok, dnt: "1" }, { ...ok, online: false }, { ...ok, claude: true }, { ...ok, protocol: "file:" }].map(Analytics.allowed);
  });
  check(String(rules) === "true,false,false,false,false,false", "rules: " + rules);
  console.log("count: checked");
  await page.close();
}

// From the third night: no question put the same to everyone may tell people from the false ones,
// while whoever asks what the notebook says of each neighbour can always tell.
async function doubting(browser, lang) {
  const page = await open(browser, "doubt-" + lang, { width: 360, height: 640 }, false, lang);
  const r = await page.evaluate(() => {
    const L = LANG[document.documentElement.lang], ids = L.PEOPLE.map(p => p.id), el = L.T.code === "el";
    // All that lines are remembered by is storage, which is slow: not needed here.
    Storage.prototype.setItem = () => {};
    const typed = el
      ? ["Τι ώρα είναι;", "Ξέρεις τη γιαγιά μου;", "Είσαι καλικάντζαρος;", "Πες τα κάλαντα", "Μέτρα ως το πέντε", "Δείξε μου τα πόδια σου", "Τι έφαγες;", "Ποιος είσαι;", "Είσαι μόνος;", "Τι μέρα είναι;", "Φύγε", "Με θυμάσαι;", "Κρυώνεις;", "Μπλα",
        "Πες μου για παιδιά, αδέρφια, γάτες, καμπάνα, χωριά, τάξη, καιρό, βράδια", "Πες μου για σκύλο, χήνες, πόδι, γυαλιά, μηχανάκι, χέρι, χωράφι, δρόμο"]
      : ["What time is it?", "Do you know my grandma?", "Are you a monster?", "Sing a carol", "Count to five", "Show me your feet", "Hungry?", "Who are you?", "Are you alone?", "What day is it?", "Go away", "Do you remember me?", "Are you cold?", "Blah",
        "Tell me of children, brothers, cats, the bell, villages, class, how long, nights", "Tell me of the dog, geese, leg, glasses, moped, hand, field, road"];
    const questions = [...new Set([...typed, L.T.hourAsk, L.T.carolsAsk, L.T.storyAsk, ...L.PEOPLE.flatMap(p => p.asks)])];
    let worst = [0], empty = 0, unfair = [];
    for (const q of questions) {
      // How often someone who knew every line by heart would be right after this one answer, the first time
      // they put it to each neighbour. Later the false ones have learned it.
      let right = 0, all = 0;
      for (const id of ids) {
        const tally = {};
        for (let i = 0; i < 600; i++) {
          const fake = Math.random() < .5 ? 1 : 0;   // in no order, because lines rotate
          const out = visitor(2 + i % 10, id, !!fake).say(q);
          if (!out) empty++;
          (tally[out] ||= [0, 0])[fake]++;
        }
        for (const [a, b] of Object.values(tally)) { right += Math.max(a, b); all += a + b; }
      }
      if (right / all > worst[0]) worst = [right / all, q];
    }
    const topicAsk = (p, i) => p.asks.find(q => p.lines.findIndex(l => l[0].test(L.plain(q))) === +i);
    const kinds = {};
    for (const p of [...L.PEOPLE, L.GRANDMA]) for (let i = 0; i < 200; i++) for (const fake of [true, false]) {
      const night = p.id === "grandma" ? 9 : [2, 3, 4, 5, 6, 9, 10][i % 7];   // the mute night and the one by the fire have their own ways
      const { v, say } = visitor(night, p.id, fake), facts = Object.keys(p.facts), word = Object.keys(p.dodges)[0];
      // The player may have no button for a fact, so its question must be there.
      if (facts.some(f => !topicAsk(p, f))) { unfair.push(p.id + " has no button for a fact"); break; }
      const said = word !== undefined && L.saysThree(say(topicAsk(p, word)));
      // What a careful player has: the facts, the story, the one thing more that the story invites, and the fire.
      const told = say(L.T.storyAsk), story = !p.tales || p.tales.some(t => told.startsWith(t[0]));
      let more = true;
      if (v.hook) {
        if (!L.T.hooks[v.hook].some(h => told.endsWith(h))) unfair.push(p.id + " ends a story without saying what to ask");
        const answer = say(L.T.follow[v.hook]);
        more = (v.hook === "road" ? L.T.news[0].agree : v.hook === "after" ? L.T.after.human : L.T.seen.human).includes(answer);
      }
      const human = said || facts.map(f => p.facts[f].right.includes(say(topicAsk(p, f)))).every(Boolean) && story && more && (night < 4 || v.drawn !== "back");
      if (night === 5 && v.kind === "fire") unfair.push(p.id + " needs the fire on the night of ice");
      // Where only two questions are allowed, the facts give nobody away: the story and the fire must be enough.
      if ([6, 9, 10].includes(night) && v.kind === "fact" && p.id !== "grandma") unfair.push(p.id + " needs a third question on night " + (night + 1));
      if (!fake && v.wrong) unfair.push(p.id + " is human and has something wrong at the glass");
      if (!fake && night >= 4 && v.drawn === "back") unfair.push(p.id + " is human and draws back from the fire");
      if (fake && night >= 4) kinds[v.kind] = (kinds[v.kind] || 0) + 1;
      if (human === fake || said && fake) unfair.push(`${p.id} fake=${fake}`);
    }
    for (const k of ["fact", "story", "fire", "follow"]) if (!kinds[k]) unfair.push("nobody is given away by " + k);
    // By the fire: with one liar among the three, what they say must fit only one of them.
    for (let i = 0; i < 400; i++) {
      const three = ids.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]), bad = i % 3;
      const the = j => L.PEOPLE.find(p => p.id === three[j]).the, said = sitting(three, bad);
      const fits = [0, 1, 2].filter(x => said.every((s, j) => j === x || [0, 1, 2].every(k => !(L.T.vouch.some(l => l(the(k)) === s) && k === x) && !(L.T.accuse(the(k)) === s && k !== x))));
      if (String(fits) !== String(bad) || new Set(said).size !== 3) { unfair.push("by the fire: " + said.join(" / ")); break; }
    }
    // No fixed order of moves may settle everyone from the fifth night on. A recipe asks for the story and always the
    // same thing more, throws wood, asks a fact where there is room, hangs the sieve on one in three, and takes
    // whoever nothing caught for a person.
    let recipe = [0];
    for (const which of ["road", "who", "after"]) for (const night of [4, 5, 6, 9, 10]) {
      let right = 0;
      const all = 3000;
      for (let i = 0; i < all; i++) {
        const p = L.PEOPLE[i % L.PEOPLE.length], fake = Math.random() < .5, { v, say } = visitor(night, p.id, fake);
        const told = say(L.T.storyAsk), answer = say(L.T.follow[which]);
        const innocent = which === "road" ? [...L.T.news[0].agree, L.T.nothingMore.road] : which === "after" ? [...L.T.after.human, L.T.nothingMore.after] : [...L.T.seen.human, L.T.nothingMore.who];
        const fact = Object.keys(p.facts)[i % 2], roomForFact = night === 4 || night === 5;
        const caught = !p.tales.some(t => told.startsWith(t[0])) || !innocent.includes(answer) || v.drawn === "back" || v.wrong
          || roomForFact && !p.facts[fact].right.includes(say(topicAsk(p, fact))) || fake && i % 3 === 0;   // the sieve
        if (caught === fake) right++;
      }
      if (right / all > recipe[0]) recipe = [right / all, `night ${night + 1}, ${which}`];
    }
    return { worst, empty, recipe, unfair: [...new Set(unfair)] };
  });
  console.log(`doubt-${lang}: the best recipe is right for ${Math.round(r.recipe[0] * 100)}% (${r.recipe[1]})`);
  if (r.recipe[0] > .85) problems.push(`doubt-${lang}: a recipe tells ${Math.round(r.recipe[0] * 100)}% apart (${r.recipe[1]})`);
  if (r.worst[0] > .85) problems.push(`doubt-${lang}: one question tells ${Math.round(r.worst[0] * 100)}% apart: ${r.worst[1]}`);
  if (r.empty) problems.push(`doubt-${lang}: ${r.empty} empty answers`);
  if (r.unfair.length) problems.push(`doubt-${lang}: cannot be told with three questions: ${r.unfair}`);
  console.log(`doubt-${lang}: best single question is right ${Math.round(r.worst[0] * 100)}% of the time (${r.worst[1]})`);
  await page.close();
}

function words() {
  const vm = require("vm"), box = {};
  vm.createContext(box);
  vm.runInContext("const LANG = {};" + ["lang/el.js", "lang/en.js", "nights.js"].map(f => fs.readFileSync(dir + f, "utf8")).join("\n") + ";globalThis.X={LANG,NIGHTS}", box);
  const { LANG, NIGHTS } = box.X;
  for (const [code, L] of Object.entries(LANG)) {
    if (L.T.quiz.length !== 5 || L.T.quizWord.some(q => !L.saysThree(q[1]) || q[2].some(L.saysThree)) || L.T.quiz.some(q => q.flat().some(L.saysThree))) problems.push(`${code}: the word is where it should not be in the last questions`);
    if (L.T.quiet.some(L.saysThree)) problems.push(`${code}: a quiet exit says the word`);
    // On the mute night whatever has the word in the notebook can be told by knocks.
    for (const id of NIGHTS.find(n => n.mute).events.map(e => e.id)) {
      const p = L.PEOPLE.find(p => p.id === id);
      for (const q of p.asks) { const i = p.lines.findIndex(l => l[0].test(L.plain(q))); if (p.dodges[i] && !p.num.some(n => n[0].test(L.plain(q)) && n[1] >= 3)) problems.push(`${code}: no knocks for: ${q}`); }
    }
    const lies = [...L.PEOPLE, L.GRANDMA].flatMap(p => p.lines.flatMap(l => l.slice(1).filter((_, i) => i % 2))).concat(L.COMMON.flatMap(c => c[2]), L.SHRUG[1], L.GRANDMA.hello, L.T.carolFake,
      [...L.PEOPLE, L.GRANDMA].flatMap(p => [...Object.values(p.facts).flatMap(f => [...f.right, ...f.wrong]), ...Object.values(p.dodges).flat()]));
    lies.push(...L.T.news.flatMap(n => [n.report, ...n.clash, ...n.agree]), ...L.T.seen.spy, ...L.T.after.fake, ...Object.values(L.T.hooks).flat(), ...Object.values(L.T.nothingMore));
    if (L.T.news.length !== LANG.el.T.news.length) problems.push(code + ": news missing");
    for (const s of lies) if (L.saysThree(s)) problems.push(`${code}: a fake line says the word: ${s}`);
    for (const p of L.PEOPLE) {
      for (const [i, l] of p.lines.entries()) {
        const word = L.saysThree(L.plain(l[1] || "").replace(L.T.herName, ""));
        if (!p.facts[i] !== l.length > 1 || word !== !!p.dodges[i]) problems.push(`${code}: topic ${i} of ${p.name} is not one of word, fact or small talk`);
      }
      for (const q of [...p.asks, L.T.storyAsk, L.T.besideAsk, L.T.hourAsk, L.T.carolsAsk, L.T.hearthAsk]) if (!L.T.short[q]) problems.push(`${code}: no short name for: ${q}`);
      if (new Set(p.asks.map(q => L.T.short[q])).size !== p.asks.length) problems.push(`${code}: two buttons of ${p.name} say the same`);
      if (Object.keys(p.facts).length !== 2) problems.push(`${code}: ${p.name} needs two facts`);
      for (const q of p.asks) if (!p.lines.some(l => l[0].test(L.plain(q)))) problems.push(`${code}: ${p.name} has no answer of their own for: ${q}`);
      // A question that forces the word on the first visit must force it on every visit.
      for (const l of p.lines) if (l[1] && L.saysThree(L.plain(l[1]).replace(L.T.herName, "")) && !l.slice(1).every((x, i) => i % 2 || L.saysThree(x))) problems.push(`${code}: a later answer of ${p.name} drops the word: ${l[1]}`);
      if (!p.asks.some(q => L.saysThree(p.lines.find(l => l[0].test(L.plain(q)))?.[1] || ""))) problems.push(`${code}: no question of ${p.name} forces the word`);
    }
    for (const p of L.PEOPLE) {
      if (p.tales.length !== p.more.length + 1) problems.push(`${code}: ${p.name} needs one story for each greeting`);
      for (const s of [...p.tales.flat(), ...L.T.leftTale, ...L.T.backTale]) if (L.saysThree(s)) problems.push(`${code}: a story holds the word: ${s}`);
    }
    if (L.PEOPLE.some(p => p.lines.some(l => l[0].test(L.plain(L.T.storyAsk))) || p.asks.some(q => L.T.story.test(L.plain(q)) || L.T.beside.test(L.plain(q)))) || !L.T.story.test(L.plain(L.T.storyAsk)) || !L.T.beside.test(L.plain(L.T.besideAsk))) problems.push(code + ": the new questions are mixed up with the old ones");
    const spoken = new Set([...L.PEOPLE.flatMap(p => [...p.lines.flatMap(l => l.slice(1)), ...Object.values(p.facts).flatMap(f => [...f.right, ...f.wrong]), ...Object.values(p.dodges).flat()]), ...L.COMMON.flatMap(c => c.slice(1).flat()), ...L.SHRUG.flat(), L.T.sieveHuman]);
    for (const [from, to] of Object.entries(L.INSIDE)) if (!spoken.has(from) || L.saysThree(from) !== L.saysThree(to)) problems.push(`${code}: bad line for inside the house: ${from}`);
    if (L.NIGHT_TEXT.length !== NIGHTS.length || L.MORNING.length !== NIGHTS.length) problems.push(code + ": nights without text");
    const missing = Object.keys(LANG.el.T).filter(k => !(k in L.T));
    if (missing.length) problems.push(`${code}: missing texts ${missing}`);
    // Every text the game and the page ask for by name.
    const read = f => fs.readFileSync(dir + f, "utf8");
    const used = [...read("game.js").matchAll(/\bT\.(\w+)/g), ...read("index.html").matchAll(/data-(?:t|label)="(\w+)"/g)].map(m => m[1]);
    const gone = [...new Set(used)].filter(k => !(k in L.T));
    if (gone.length) problems.push(`${code}: texts that do not exist: ${gone}`);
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
    losing(browser),
    doubting(browser, "el"),
    doubting(browser, "en"),
    finale(browser, "el"),
    finale(browser, "en"),
    switching(browser),
    pausing(browser),
    sizing(browser),
    counting(browser),
    settingsExtras(browser),
    updating(browser),
    moving(browser),
    chimney(browser),
    leaving(browser),
    covering(browser),
    later(browser)
  ]);
  await browser.close();
  console.log(problems.length ? problems.join("\n") : "no problems");
  process.exit(problems.length ? 1 : 0);
})();
