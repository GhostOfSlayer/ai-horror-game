// Flow of the night: who comes, what is said, how it ends.
{
  const $ = id => document.getElementById(id);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const MAX_QUESTIONS = 8, LOG_HEAT = 25, WORD_COST = 30;
  const FIRE_PER_SECOND = .2, FIRE_PER_QUESTION = 3;

  let ask = null;      // Claude, when this page may use it
  let useAI = false;
  let run = 0;         // changes on every new night, so old timers stop
  let g = null;        // state of the current night

  $("people").innerHTML = PEOPLE.map(p => `<dt>${p.name}</dt><dd>${p.note}</dd>`).join("");
  window.claude?.use?.("sample").then(s => {
    if (!s) return;
    ask = s;
    $("playAI").hidden = $("aiNote").hidden = false;
    $("play").textContent = "Παίξε χωρίς AI";
    $("play").classList.remove("main");
    $("play").style.cssText = "display:block;width:100%;margin-bottom:12px";
  }).catch(() => {});

  // ---------- small helpers ----------
  function add(text, cls) {
    const p = document.createElement("p");
    p.className = cls; p.textContent = text;
    $("log").append(p);
    $("log").scrollTop = 1e6;
    return p;
  }
  async function speak(text, v, me) {
    const p = add("", "them"), step = Math.max(12, Math.min(32, 2200 / text.length));
    for (let i = 1; i <= text.length; i++) {
      if (me !== run) return;
      p.textContent = text.slice(0, i);
      if (i % 3 === 0 && /\S/.test(text[i - 1])) Sound.murmur(v.pitch);
      $("log").scrollTop = 1e6;
      await wait(step);
    }
  }
  function controls(on) {
    const done = g?.v && g.v.asked >= MAX_QUESTIONS;
    $("line").disabled = $("say").disabled = !on || done;
    $("open").disabled = $("away").disabled = !on;
    for (const b of $("chips").children) b.disabled = !on || done;
    $("line").placeholder = done ? "Δεν μιλάει άλλο. Αποφάσισε." : "Μίλα μέσα από την πόρτα";
  }
  function chips(list) {
    $("chips").replaceChildren(...list.map(t => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = t;
      b.onclick = () => { b.remove(); question(t); };
      return b;
    }));
  }
  function heat(by) {
    if (!g || g.over) return;
    g.fire = Math.max(0, Math.min(100, g.fire + by));
    Scene.fire = g.fire / 100;
    $("fireBar").firstElementChild.style.width = g.fire + "%";
    $("fireBar").setAttribute("aria-valuenow", Math.round(g.fire));
    $("fire").classList.toggle("low", g.fire < 30);
    $("wood").textContent = `Ρίξε ξύλο (${g.wood})`;
    $("wood").disabled = !g.wood;
    if (!g.fire) die("Η φωτιά έσβησε", "Κάτι γλίστρησε μέσα στην καμινάδα. Στο σκοτάδι δεν πρόλαβες να δεις τι.");
  }

  // ---------- the night ----------
  function cast() {
    const order = [...PEOPLE].sort(() => Math.random() - .5);
    // One or two of the three are fake, never none and never all.
    const fakes = Math.random() < .5 ? 1 : 2;
    const roles = order.map((_, i) => i < fakes).sort(() => Math.random() - .5);
    return order.map((p, i) => ({ ...p, fake: roles[i], seen: {}, asked: 0, history: [], choice: "" }));
  }

  async function begin(ai) {
    Sound.start();
    if (ai) {
      // The first call asks for permission, so it happens before the night starts.
      $("playAI").disabled = $("play").disabled = true;
      $("playAI").textContent = "Ανάβει η φωτιά";
      try { await ask("Απάντησε μόνο με τη λέξη: ναι"); useAI = true; }
      catch { useAI = false; }
      $("playAI").disabled = $("play").disabled = false;
      $("playAI").textContent = "Παίξε με AI";
    } else useAI = false;

    const me = ++run;
    g = { list: cast(), n: 0, v: null, fire: 85, wood: 4, over: false, busy: true, paused: true, said: [] };
    Object.assign(Scene, { visitor: null, near: 0, target: 0, tilt: 0, shake: 0, scare: 0, dawn: 0, ajar: 0 });
    $("log").replaceChildren(); chips([]);
    heat(0); controls(false);
    $("start").hidden = $("end").hidden = true;
    if (ai && !useAI) add("Το AI δεν απάντησε. Οι επισκέπτες θα λένε έτοιμες ατάκες.", "note");
    add("25 Δεκεμβρίου. Πρώτη νύχτα.", "note");
    add("Πάνω στο τραπέζι είναι το τετράδιο της γιαγιάς.", "note");
    $("shut").textContent = "Κλείσε το τετράδιο";
    $("notebook").hidden = false;
    await new Promise(r => $("shut").addEventListener("click", r, { once: true }));
    if (me === run) next(me);
  }

  async function next(me) {
    if (g.n >= g.list.length) return dawn(me);
    const v = g.v = g.list[g.n++];
    g.busy = true; controls(false); chips([]);
    await wait(1800);
    if (me !== run || g.over) return;
    Object.assign(Scene, { visitor: v, near: 0, target: 1, tilt: 0 });
    // Three knocks can only be a person. Two can be anyone.
    const knocks = !v.fake && Math.random() < .5 ? 3 : 2;
    for (let i = 0; i < knocks; i++) {
      if (me !== run || g.over) return;
      Sound.knock(); Scene.shake = 1;
      await wait(480);
    }
    add(knocks === 3 ? "Ντουπ. Ντουπ. Ντουπ." : "Ντουπ. Ντουπ.", "note");
    await wait(900);
    if (me !== run || g.over) return;
    v.history.push({ text: v.hello });
    await speak(v.hello, v, me);
    if (me !== run || g.over) return;
    chips(["Τι θες τέτοια ώρα;", "Πού μένεις;", "Πόσων χρονών είσαι;", "Μέτρα ως το πέντε."]);
    g.busy = false; controls(true);
  }

  async function reply(v, text) {
    if (!useAI) { await wait(500 + Math.random() * 700); return readyReply(v, text); }
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      const r = await ask(prompt(v, v.history, g.said), { cache: false, modelTier: "default", signal: stop.signal });
      const out = r.text.trim().replace(/^ΕΣΥ:\s*/, "").replace(/^[«"]|[»"]$/g, "");
      // The rule of the game must hold even if the AI forgets it.
      if (!out || (v.fake && saysThree(out))) return readyReply(v, text);
      return out.slice(0, 320);
    } catch { return readyReply(v, text); }
    finally { clearTimeout(timer); }
  }

  async function question(text) {
    text = text.trim();
    if (!text || !g || g.busy || g.over || g.v.asked >= MAX_QUESTIONS) return;
    const me = run, v = g.v;
    g.busy = true; v.asked++; controls(false);
    add(text, "me");
    v.history.push({ me: true, text });
    if (saysThree(text)) {
      Sound.gust();
      add("Η λέξη βγήκε από το στόμα σου. Η φωτιά έσκυψε να την πιάσει.", "note");
      heat(-WORD_COST);
    } else heat(-FIRE_PER_QUESTION);
    if (g.over) return;
    const wait4 = add("…", "them");
    const out = await reply(v, text);
    if (me !== run) return;
    wait4.remove();
    if (g.over) return;
    g.said.push(text);
    v.history.push({ text: out });
    if (v.fake && v.asked >= 4) Scene.tilt = (v.asked - 3) * .07;
    await speak(out, v, me);
    if (me !== run || g.over) return;
    if (v.asked >= MAX_QUESTIONS) add("Σώπασε. Περιμένει να αποφασίσεις.", "note");
    g.busy = false; controls(true);
  }

  async function decide(open) {
    if (!g || g.busy || g.over) return;
    const me = run, v = g.v;
    g.busy = true; controls(false); v.choice = open ? "open" : "away";
    if (open) {
      Sound.creak();
      for (let i = 0; i <= 20; i++) { if (me !== run) return; Scene.ajar = i / 20; await wait(45); }
      if (v.fake) return die("Άνοιξες", `Δεν ήταν ${v.the}. Το κατάλαβες όταν χαμογέλασε.`);
      Scene.target = 0;
      g.wood++;
      add(`${v.name} μπήκε μέσα. Άνθρωπος. Έφερε κι ένα ξύλο για τη φωτιά.`, "note");
      heat(0);
      await wait(900);
      Scene.ajar = 0; Sound.knock();
    } else {
      Scene.target = 0;
      await wait(700);
      if (me !== run || g.over) return;
      if (v.fake) {
        Sound.scratch(); Scene.shake = .8;
        add("Νύχια στο ξύλο. Μετά ένα γέλιο που απομακρύνεται.", "note");
      } else add("Βήματα στο χιόνι. Αργά. Μετά τίποτα.", "note");
    }
    await wait(1700);
    if (me === run && !g.over) next(me);
  }

  // ---------- endings ----------
  function truths() {
    $("truths").replaceChildren(...g.list.filter(v => v.choice || v === g.v).map(v => {
      const li = document.createElement("li"), b = document.createElement("b");
      b.textContent = v.name + ": ";
      const what = v.fake ? "καλικάντζαρος. " : "άνθρωπος. ";
      const did = v.choice === "open" ? (v.fake ? "Άνοιξες." : "Μπήκε και σώθηκε.")
        : v.choice === "away" ? (v.fake ? "Καλά έκανες και δεν άνοιξες." : "Έμεινε έξω στο χιόνι ως το πρωί.")
        : "Ήταν ακόμα στην πόρτα.";
      li.append(b, what + did);
      return li;
    }));
  }
  function show(title, text, echo) {
    $("endTitle").textContent = title; $("endText").textContent = text;
    $("echo").textContent = echo;
    truths();
    $("notebook").hidden = true;
    $("end").hidden = false; $("end").scrollTop = 0;
    $("again").focus({ preventScroll: true });
  }
  async function die(title, text) {
    if (g.over) return;
    const me = run;
    g.over = true; controls(false); $("wood").disabled = true;
    document.activeElement?.blur();
    $("notebook").hidden = true;
    await wait(500);
    if (me !== run) return;
    Sound.scream(); Scene.scare = .01;
    await wait(1700);
    if (me === run) show(title, text, "");
  }
  async function dawn(me) {
    g.over = true; Scene.visitor = null; chips([]);
    add("Χαράζει. Λάλησε ο κόκορας.", "note");
    for (let i = 0; i <= 60; i++) { if (me !== run) return; Scene.dawn = i / 60; await wait(40); }
    const lost = g.list.filter(v => !v.fake && v.choice === "away").length;
    // The best line to steal is a long one that the player wrote.
    const line = [...g.said].sort((a, b) => b.length - a.length)[0];
    show("Έβγαλες την πρώτη νύχτα",
      lost ? "Ζεις. Αλλά το πρωί, στα σκαλιά σου, το χιόνι είχε σχήμα ανθρώπου." : "Ζεις, και κανείς δεν έμεινε έξω.",
      line ? `Από την καμινάδα, με τη δική σου φωνή: «${line}». Μένουν έντεκα νύχτες.` : "Μένουν έντεκα νύχτες.");
  }

  // ---------- events ----------
  $("playAI").onclick = () => begin(true);
  $("play").onclick = () => begin(false);
  $("again").onclick = () => { $("end").hidden = true; $("start").hidden = false; Scene.scare = Scene.dawn = Scene.ajar = 0; Scene.visitor = null; };
  $("ask").onsubmit = e => {
    e.preventDefault();
    const t = $("line").value;
    if (!t.trim() || !g || g.busy) return;
    $("line").value = "";
    question(t);
  };
  $("wood").onclick = () => {
    if (!g || g.over || !g.wood) return;
    g.wood--; Sound.log(); heat(LOG_HEAT);
  };
  $("book").onclick = () => { if (g && !g.over) $("notebook").hidden = false; };
  $("shut").onclick = () => { $("notebook").hidden = true; };
  // Opening and sending away cannot be undone, so each needs a second tap.
  for (const [id, label, open] of [["open", "Άνοιξε", true], ["away", "Διώξε", false]]) {
    let timer;
    const calmDown = () => { clearTimeout(timer); $(id).classList.remove("sure"); $(id).textContent = label; };
    $(id).onclick = () => {
      if ($(id).classList.contains("sure")) { calmDown(); decide(open); return; }
      $(id).classList.add("sure"); $(id).textContent = "Σίγουρα;";
      timer = setTimeout(calmDown, 2500);
    };
  }
  // The fire burns only while the player can act: not in the notebook, not while an answer is awaited.
  setInterval(() => {
    if (!g || g.over || document.hidden || !$("notebook").hidden) return;
    if (Math.random() < .5) Sound.crackle();
    if (!g.busy) heat(-FIRE_PER_SECOND / 2);
  }, 500);
}
