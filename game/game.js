// Flow of the game: the night's events, what is said, what is saved, how it ends.
{
  const $ = id => document.getElementById(id);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const MAX_QUESTIONS = 3, FROZEN_COST = 10, LOG_HEAT = 25, WORD_COST = 25, SIEVE_COST = 12, REFUSE_COST = 40;
  const FIRE_PER_SECOND = .3, FIRE_PER_QUESTION = 6, KEY = "dodeka-nychtes";

  let ask = null;   // Claude, when this page may use it
  let useAI = false;
  let run = 0;      // changes on every new night, so old timers stop
  let g = null;     // state of the current night

  // ---------- what is kept between nights (written only at dawn or death) ----------
  const fresh = () => ({ night: 0, saved: [], frozen: [], lines: [], death: {}, handed: false, done: [] });
  let keep = fresh();
  try { keep = { ...keep, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch {} };

  const person = id => PEOPLE.find(p => p.id === id);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const acc = p => p.the.replace(/^ο /, "τον ").replace(/^η /, "την ").replace(/ης$/, "η");
  const speaker = (p, fake, tab) => ({ ...p, fake, tab, asked: 0, history: [], knows: true });
  // The grandmother's own name may be spoken by the player without cost.
  const playerSaysThree = t => saysThree(plain(t).replace(/τριανταφυλλ[α-ω]*/g, ""));

  // ---------- title screen ----------
  function title() {
    $("play").textContent = keep.night ? `Συνέχισε: νύχτα ${keep.night + 1} από 12` : "Παίξε";
    $("restart").hidden = !keep.night && !keep.done.length;
    $("restart").textContent = "Από την αρχή";
    $("end").hidden = true; $("start").hidden = false;
    Object.assign(Scene, { visitor: null, second: null, frost: false, scare: 0, dawn: 0, ajar: 0 });
  }
  window.claude?.use?.("sample").then(s => { if (s) { ask = s; $("aiRow").hidden = false; } }).catch(() => {});

  // ---------- small helpers ----------
  function add(text, cls) {
    const p = document.createElement("p");
    p.className = cls; p.textContent = text;
    $("log").append(p);
    $("log").scrollTop = 1e6;
    return p;
  }
  async function speak(text, v, me) {
    const who = g.list.length > 1 ? `${v.tab || v.name}: ` : "";
    const p = add("", "them"), full = who + text, step = Math.max(12, Math.min(32, 2200 / full.length));
    for (let i = who.length + 1; i <= full.length; i++) {
      if (me !== run) return;
      p.textContent = full.slice(0, i);
      if (i % 3 === 0 && /\S/.test(full[i - 1])) Sound.murmur(v.pitch);
      $("log").scrollTop = 1e6;
      await wait(step);
    }
  }
  const current = () => g.list[g.sel];
  function controls(on) {
    const v = g?.list[g.sel], done = v && v.asked >= MAX_QUESTIONS;
    $("line").disabled = $("say").disabled = !on || done;
    $("open").disabled = $("away").disabled = !on;
    $("sieve").disabled = !on || g?.sieved;
    for (const b of $("chips").children) b.disabled = !on || done;
    $("line").placeholder = done ? "Δεν μιλάει άλλο. Αποφάσισε." : "Μίλα";
  }
  // Some of a neighbour's questions force the word and some do not. The notebook tells which.
  function chips() {
    const v = current(), used = new Set(v.history.filter(h => h.me).map(h => h.text));
    v.order ||= [...shuffle(v.asks || []), "Μέτρα ως το πέντε.", NIGHTS[g.night].carols ? "Πες τα κάλαντα." : "Τι θες τέτοια ώρα;"];
    $("chips").replaceChildren(...v.order.filter(t => t.startsWith("Μέτρα") || !used.has(t)).map(t => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = t;
      b.onclick = () => question(t);
      return b;
    }));
  }
  function tabs() {
    $("tabs").hidden = g.list.length < 2;
    $("tabs").replaceChildren(...g.list.map((v, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = v.tab || v.name;
      b.setAttribute("aria-pressed", i === g.sel);
      b.onclick = () => { if (g.busy) return; g.sel = i; tabs(); chips(); controls(true); };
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
    if (!g.fire) die("Η φωτιά έσβησε", "Κάτι γλίστρησε μέσα στην καμινάδα. Στο σκοτάδι δεν πρόλαβες να δεις τι.", "Την άλλη φορά άφησες τη φωτιά να σβήσει.");
  }
  function labels(open, away) {
    g.label = { open, away };
    $("open").hidden = !open;
    $("open").textContent = open; $("away").textContent = away;
  }

  // ---------- the notebook ----------
  function notebook(n) {
    $("page").textContent = NIGHTS[n].page;
    $("older").hidden = !n;
    $("older").open = false;
    $("oldPages").replaceChildren(...NIGHTS.slice(0, n).map(x => {
      const p = document.createElement("p"); p.textContent = x.page; return p;
    }).reverse());
    const known = new Set(NIGHTS.slice(0, n + 1).flatMap(x => x.events.flatMap(e => e.ids || (e.id ? [e.id] : []))));
    $("people").replaceChildren(...PEOPLE.filter(p => known.has(p.id)).flatMap(p => {
      const t = document.createElement("dt"), d = document.createElement("dd");
      t.textContent = p.name; d.textContent = p.note; return [t, d];
    }));
    $("notebook").hidden = false;
    $("notebook").scrollTop = 0;
  }

  // ---------- the night ----------
  // Who is fake among the plain visitors: at least one, and not all of them.
  function cast(night) {
    const plainOnes = night.events.filter(e => e.type === "one").length;
    const fakes = plainOnes > 1 ? 1 + Math.floor(Math.random() * (plainOnes - 1)) : (Math.random() < .5 ? 1 : 0);
    const roles = shuffle([...Array(plainOnes)].map((_, i) => i < fakes));
    let i = 0;
    return night.events.map(e => e.type === "one" ? { ...e, fake: roles[i++] } : e);
  }

  async function begin() {
    Sound.start();
    useAI = false;
    if (ask && $("ai").checked) {
      // The first call asks for permission, so it happens before the night starts.
      $("play").disabled = true; $("play").textContent = "Ανάβει η φωτιά";
      try { await ask("Απάντησε μόνο με τη λέξη: ναι"); useAI = true; } catch {}
      $("play").disabled = false;
    }
    const me = ++run, n = keep.night, night = NIGHTS[n];
    g = { night: n, events: cast(night), n: 0, list: [], sel: 0, fire: 80, wood: 2, humans: 0, welcomed: 0, flashed: false, over: false, busy: true,
      said: [], met: [], saved: [...keep.saved], frozen: [...keep.frozen], handed: keep.handed, sieved: false };
    Object.assign(Scene, { visitor: null, second: null, frost: !!night.frost, near: 0, target: 0, tilt: 0, shake: 0, scare: 0, dawn: 0, ajar: 0 });
    $("log").replaceChildren(); $("chips").replaceChildren(); $("tabs").hidden = true;
    $("sieve").hidden = !NIGHTS.slice(0, n + 1).some(x => x.sieve);
    labels("Άνοιξε", "Διώξε");
    heat(0); controls(false);
    $("start").hidden = $("end").hidden = true;
    if ($("ai").checked && ask && !useAI) add("Το AI δεν απάντησε. Οι επισκέπτες θα λένε έτοιμες ατάκες.", "note");
    add(`${night.date}. Νύχτα ${n + 1}: ${night.title}.`, "note");
    if (keep.death[n]) add(`Από την καμινάδα, ένας ψίθυρος: «${keep.death[n]}»`, "note");
    $("shut").textContent = "Κλείσε το τετράδιο";
    notebook(n);
    await new Promise(r => $("shut").addEventListener("click", r, { once: true }));
    if (me === run) next(me);
  }

  async function knock(times, me) {
    for (let i = 0; i < times; i++) {
      if (me !== run || g.over) return;
      Sound.knock(); Scene.shake = 1;
      await wait(480);
    }
  }

  // Sets up who is at the door for one event. Returns the speakers.
  function arrive(e) {
    if (e.type === "one") {
      const p = person(e.id), hellos = [p.hello, ...p.more];
      const visits = NIGHTS.slice(0, g.night).filter(n => n.events.some(x => x.id === p.id)).length;
      return [{ ...speaker(p, e.fake), hello: hellos[visits % hellos.length] }];
    }
    if (e.type === "pair") {
      const bad = Math.random() < .5 ? 0 : 1;
      return e.ids.map((id, i) => ({ ...speaker(person(id), i === bad), rival: person(e.ids[1 - i]) }));
    }
    if (e.type === "phone") {
      const bad = Math.random() < .5;
      add("Χτυπάει το τηλέφωνο. Την ίδια στιγμή, χτυπάει και η πόρτα.", "note");
      return [speaker(person(e.id), bad, "Πόρτα"), speaker(person(e.id), !bad, "Τηλέφωνο")];
    }
    if (e.type === "return") {
      const left = g.frozen.map(person).filter(Boolean), real = Math.random() < .5;
      const p = left.length ? pick(left) : person(pick(g.saved.length ? g.saved : ALL()));
      const hello = left.length
        ? `${p.name} εδώ. Με άφησες στο χιόνι. Δεν σου κρατάω κακία. Άνοιξέ μου αυτή τη φορά.`
        : `Εγώ είμαι. Δεν μπήκα ποτέ μέσα. Όποιον έβαλες εκείνη τη νύχτα, δεν ήμουν εγώ.`;
      return [{ ...speaker(p, !real), hello, returned: true }];
    }
    if (e.type === "inside") {
      const guests = shuffle([...new Set(g.saved)]).map(person).slice(0, 3);
      for (const p of shuffle(PEOPLE)) if (guests.length < 3 && !guests.includes(p)) guests.push(p);
      const bad = Math.floor(Math.random() * 3);
      add("Δεν χτυπάει κανείς. Κάθεστε γύρω από το τζάκι, κι ένας από τους άλλους βγήκε πριν λίγο για ξύλα.", "note");
      return guests.map((p, i) => ({ ...speaker(p, i === bad), hello: pick(["Τι με κοιτάς έτσι;", "Κάνει κρύο έξω. Πολύ κρύο.", "Ρώτα ό,τι θες, αλλά μη με βγάλεις εκεί έξω."]) }));
    }
    if (e.type === "grandma") return [speaker(GRANDMA, true)];
    if (e.type === "chimney") {
      const id = g.saved.length ? pick(g.saved) : null, line = pick(keep.lines.length ? keep.lines : ["Ποιος είναι;"]);
      add("Στην πόρτα δεν είναι κανείς. Η φωνή έρχεται από την καμινάδα, και είναι η δική σου.", "note");
      return [{ id: "chimney", name: "Η καμινάδα", fake: true, pitch: 75, asked: 0, history: [], asks: ["Τι είσαι;", "Γιατί έχεις τη φωνή μου;"], lines: [], wants: id,
        who: "ο αρχηγός των καλικάντζαρων μέσα στην καμινάδα, μιλάει με τις φράσεις του παίκτη", note: "Ζητάει έναν από τους φιλοξενούμενους.",
        hello: `«${line}». Έτσι δεν μιλάς; ${id ? `Δώσε μου ${acc(person(id))}` : "Δώσε μου το τετράδιο"} και φεύγω ως του χρόνου.` }];
    }
    const line = pick(keep.lines.length ? keep.lines : ["Ποιος είναι;"]);
    return [{ id: "self", name: "Εσύ", fake: false, self: true, pitch: 140, asked: 0, history: [], asks: ["Ποιος είσαι;", "Πες «τρία»."], lines: [],
      who: "ο ίδιος ο παίκτης, παγωμένος έξω από την πόρτα του", note: "Μιλάει με τα λόγια του παίκτη.",
      hello: `Άνοιξε. Εγώ είμαι. Εσύ. Μου πήρες το σπίτι την πρώτη νύχτα που είπες: «${line}».` }];
  }

  async function next(me) {
    if (g.n >= g.events.length) return dawn(me);
    const e = g.events[g.n++];
    g.busy = true; controls(false); $("chips").replaceChildren(); $("tabs").hidden = true;
    await wait(1600);
    if (me !== run || g.over) return;
    g.list = arrive(e); g.sel = 0;
    const v = g.list[0], night = NIGHTS[g.night];
    const atDoor = e.type !== "inside" && e.type !== "chimney";
    Object.assign(Scene, { visitor: atDoor ? v : null, second: e.type === "pair" ? g.list[1] : null, near: 0, target: 1, tilt: 0 });
    if (e.type === "inside") labels("", "Βγάλε έξω");
    else if (e.type === "chimney") labels("Δώσε", "Αρνήσου");
    else labels("Άνοιξε", "Διώξε");
    if (atDoor) {
      // Three knocks can only be a person. Two can be anyone.
      const three = !v.fake && e.type === "one" && Math.random() < .5;
      await knock(three ? 3 : 2, me);
      add(three ? "Ντουπ. Ντουπ. Ντουπ." : "Ντουπ. Ντουπ.", "note");
      await wait(700);
    }
    for (const who of g.list) {
      if (me !== run || g.over) return;
      let hello = who.hello;
      if (night.carols && e.type === "one") hello = who.fake
        ? "Καλήν εσπέραν! Να σας τα πούμε; Μάγοι από την Ανατολή... με δώρα ήρθαν."
        : "Καλήν εσπέραν! Τρεις μάγοι από την Ανατολή, με τρία δώρα ήρθαν.";
      if (night.mute) hello = null;
      if (e.type === "pair") {
        hello = who.hello;
        if (who === g.list[1]) hello += ` Και μην πιστέψεις αυτό δίπλα μου. Δεν είναι ${who.rival.the}.`;
      }
      if (hello) { who.history.push({ text: hello }); await speak(hello, who, me); }
      else { await knock(1, me); add("Δεν μιλάει. Χτυπάει μόνο μια φορά, σιγά, και περιμένει.", "note"); }
    }
    if (me !== run || g.over) return;
    g.met.push(...g.list);
    g.busy = false; tabs(); chips(); controls(true);
  }

  // Night of the mute: the answer is knocks. A fake cannot even knock three times.
  async function knocks(v, text, me) {
    const t = plain(text), count = /μετρα|μετρησ|ωσ το|μεχρι το/.test(t);
    const hit = count ? [null, 5] : (v.num || []).find(x => x[0].test(t));
    if (!hit) { await knock(1, me); return "Ένας χτύπος. Τίποτα άλλο."; }
    const n = v.fake && hit[1] >= 3 ? 2 : hit[1];
    await knock(n, me);
    const beats = Array(n).fill("Ντουπ.").join(" ");
    if (v.fake && hit[1] >= 3) { Sound.scratch(); return `${beats} Μετά το χέρι σταματάει στον αέρα, και ακούς νύχια.`; }
    return beats;
  }

  async function reply(v, text) {
    if (v.self) {
      await wait(900);
      if (/τρια|τρεισ|3/.test(plain(text))) return "Τρία. Τρία, τρία. Βλέπεις; Εγώ μπορώ. Εσύ;";
      return pick(keep.lines.length ? keep.lines : ["Άνοιξε."]);
    }
    if (v.id === "chimney") {
      await wait(900);
      return /τρια|τρεισ/.test(plain(text)) ? "Μην το λες αυτό κάτω από την καμινάδα μου." : `«${pick(keep.lines.length ? keep.lines : [text])}». Ωραία τα λες. Θα τα λέω καλύτερα από σένα.`;
    }
    if (!useAI) { await wait(500 + Math.random() * 600); return readyReply(v, text); }
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    const extra = [
      NIGHTS[g.night].carols ? "Αν σου ζητήσουν τα κάλαντα, ο στίχος είναι: «Τρεις μάγοι από την Ανατολή, με τρία δώρα ήρθαν»." + (v.fake ? " Πες τον χωρίς τους αριθμούς." : "") : "",
      v.rival ? `Δίπλα σου στέκεται κάποιος που λέει ότι είναι ${v.rival.the}. ${v.fake ? "Προσπάθησε να κάνεις τον παίκτη να μην τον εμπιστευτεί." : "Τον φοβάσαι."}` : "",
      v.returned ? "Ο παίκτης σε ξέρει ήδη από άλλη νύχτα." : ""
    ].filter(Boolean).join("\n");
    try {
      const r = await ask(prompt(v, v.history, keep.lines.concat(g.said), extra), { cache: false, modelTier: "default", signal: stop.signal });
      const out = r.text.trim().replace(/^ΕΣΥ:\s*/, "").replace(/^[«"]|[»"]$/g, "");
      // The rule of the game must hold even if the AI forgets it.
      if (!out || (v.fake && saysThree(out))) return readyReply(v, text);
      return out.slice(0, 320);
    } catch { return readyReply(v, text); }
    finally { clearTimeout(timer); }
  }

  async function question(text) {
    text = text.trim();
    if (!text || !g || g.busy || g.over || current().asked >= MAX_QUESTIONS) return;
    const me = run, v = current();
    g.busy = true; v.asked++; controls(false);
    add(text, "me");
    v.history.push({ me: true, text });
    if (playerSaysThree(text) && !v.self) {
      Sound.gust();
      add("Η λέξη βγήκε από το στόμα σου. Η φωτιά έσκυψε να την πιάσει.", "note");
      heat(-WORD_COST);
    } else heat(-FIRE_PER_QUESTION);
    if (g.over) return;
    // Her real name sends the false grandmother away.
    if (v.id === "grandma" && /τριανταφυλλ/.test(plain(text))) {
      await speak("Μη... μη με λες έτσι.", v, me);
      if (me !== run) return;
      Sound.scratch(); Scene.target = 0; v.choice = "away";
      add("Είπες το όνομά της. Ό,τι στεκόταν στην πόρτα γέρνει, μικραίνει και φεύγει τρέχοντας με τα τέσσερα.", "note");
      await wait(2000);
      return me === run && next(me);
    }
    if (NIGHTS[g.night].mute) {
      const out = await knocks(v, text, me);
      if (me !== run || g.over) return;
      add(out, "note");
    } else {
      const dots = add("…", "them");
      const out = await reply(v, text);
      if (me !== run) return;
      dots.remove();
      if (g.over) return;
      v.history.push({ text: out });
      if (v.fake && v.asked >= 4) Scene.tilt = (v.asked - 3) * .07;
      await speak(out, v, me);
    }
    if (me !== run || g.over) return;
    g.said.push(text.slice(0, 80));
    if (v.asked >= MAX_QUESTIONS) add("Σώπασε. Περιμένει να αποφασίσεις.", "note");
    g.busy = false; chips(); controls(true);
  }

  // A scare that does not kill: silence, a wait of unknown length, then the face at the glass.
  async function flash(me) {
    g.flashed = true;
    Sound.hush(4);
    await wait(1500 + Math.random() * 2000);
    if (me !== run || g.over) return;
    Sound.slam(); Scene.scare = .4;
    await wait(420);
    if (me !== run || g.over) return;
    Scene.scare = 0;
    add("Στο τζάμι δεν είναι τίποτα. Μόνο μια παλάμη από αχνό, από μέσα.", "note");
    await wait(1200);
  }

  async function sieve() {
    if (!g || g.busy || g.over || g.sieved) return;
    const me = run, v = current();
    g.busy = true; g.sieved = true; controls(false);
    add("Κρεμάς το κόσκινο στην πόρτα.", "note");
    heat(-SIEVE_COST);
    if (g.over) return;
    await wait(900);
    if (me !== run) return;
    if (v.self) add("Το κοιτάς κι εσύ από έξω. Χαμογελάς. Δεν μετράς.", "note");
    else if (v.fake) { Sound.scratch(); await speak("Ένα... δύο... ένα... δύο... ένα... δύο... Πάρ' το από μπροστά μου!", v, me); }
    else await speak("Κόσκινο; Εγώ παγώνω κι εσύ κρεμάς κόσκινα;", v, me);
    if (me !== run || g.over) return;
    g.busy = false; controls(true);
  }

  async function decide(open) {
    if (!g || g.busy || g.over) return;
    const me = run, v = current(), e = g.events[g.n - 1];
    // Over the phone you can talk, but only the one at the door can be let in or sent away.
    const target = e.type === "phone" ? g.list[0] : v;
    g.busy = true; controls(false);

    if (e.type === "inside") {
      v.choice = "out";
      Sound.creak(); await wait(900);
      if (me !== run) return;
      if (!v.fake) {
        g.frozen.push(v.id);
        return die("Έβγαλες άνθρωπο", `${v.name} χτυπούσε την πόρτα ώρα πολλή. Πίσω σου, κάποιος άλλος γέλασε.`, `Έβγαλες ${acc(v)} στο χιόνι και κράτησες εμένα.`);
      }
      Sound.scratch(); add(`Στο κατώφλι ${v.name} έγινε κάτι άλλο και χάθηκε στο σκοτάδι. Καλά διάλεξες.`, "note");
      await wait(1800);
      return me === run && next(me);
    }
    if (e.type === "chimney") {
      if (open && v.wants) {
        g.handed = true; g.saved = g.saved.filter(id => id !== v.wants);
        v.choice = "open"; Sound.creak();
        add(`${person(v.wants).name} σε κοίταξε όσο ανέβαινε στην καμινάδα. Δεν φώναξε.`, "note");
      } else if (open) { v.choice = "open"; add("Ρίχνεις το τετράδιο στη φωτιά της καμινάδας. Ακούς χαρτί να σκίζεται, πολύ ψηλά.", "note"); g.handed = true; }
      else {
        v.choice = "away"; Sound.gust(); Sound.scratch();
        add("Λες όχι. Η καμινάδα φυσάει όλη τη δύναμή της πάνω στη φωτιά.", "note");
        heat(-REFUSE_COST);
        if (g.over) return;
      }
      await wait(2200);
      return me === run && next(me);
    }
    if (e.type === "self") {
      v.choice = open ? "open" : "away";
      if (open) { Sound.creak(); for (let i = 0; i <= 20; i++) { if (me !== run) return; Scene.ajar = i / 20; await wait(60); } }
      else { Scene.target = 0; }
      await wait(1500);
      return me === run && finale(open);
    }

    target.choice = open ? "open" : "away";
    if (!target.fake && target.id !== "grandma") { g.humans++; if (open) g.welcomed++; }
    // At a pair, whoever is not let in stays outside.
    const others = e.type === "pair" ? g.list.filter(x => x !== target) : [];
    if (open) {
      Sound.creak();
      for (let i = 0; i <= 20; i++) { if (me !== run) return; Scene.ajar = i / 20; await wait(45); }
      if (target.fake) return die("Άνοιξες", `Δεν ήταν ${target.the || "αυτός που νόμιζες"}. Το κατάλαβες όταν χαμογέλασε.`, `Την άλλη φορά άνοιξες, επειδή έμοιαζε με ${acc(target)}.`);
      Scene.target = 0;
      g.wood++; g.saved.push(target.id); g.frozen = g.frozen.filter(id => id !== target.id);
      add(`${target.name} μπήκε μέσα. Άνθρωπος. Έφερε κι ένα ξύλο για τη φωτιά.`, "note");
      if (target.returned && !keep.frozen.includes(target.id)) add("Τότε ποιος κοιμάται στο κρεβάτι; Πας να δεις. Το κρεβάτι είναι άδειο.", "note");
      heat(0);
      await wait(900);
      Scene.ajar = 0; Sound.knock();
    } else {
      Scene.target = 0;
      await wait(700);
      if (me !== run || g.over) return;
      if (e.type === "phone") add("Κλείνεις και το τηλέφωνο.", "note");
      if (target.fake) { Sound.scratch(); Scene.shake = .8; add("Νύχια στο ξύλο. Μετά ένα γέλιο που απομακρύνεται.", "note"); }
      else { add("Βήματα στο χιόνι. Αργά. Μετά τίποτα.", "note"); }
      if (!target.fake && target.id !== "grandma") others.push(target);
      // Frequent scares stop working, so at most one a night, and not every night.
      if (target.fake && !g.flashed && g.night >= 1 && (NIGHTS[g.night].frost || Math.random() < .35)) {
        await flash(me);
        if (me !== run || g.over) return;
      }
    }
    for (const x of others) {
      x.choice = x.choice || "away";
      // A real person at the other end of the phone is somewhere safe.
      if (!x.fake && x.id !== "grandma") {
        if (!g.frozen.includes(x.id)) g.frozen.push(x.id);
        if (e.type !== "phone" || x === target) { heat(-FROZEN_COST); add("Η φωτιά χαμηλώνει, σαν να κρύωσε κι αυτή.", "note"); }
      }
    }
    await wait(1700);
    if (me === run && !g.over) next(me);
  }

  // ---------- endings ----------
  function truths() {
    $("truths").replaceChildren(...g.met.filter(v => !v.self && v.id !== "chimney").map(v => {
      const li = document.createElement("li"), b = document.createElement("b");
      b.textContent = v.name + (v.tab ? ` (${v.tab.toLowerCase()})` : "") + ": ";
      const what = v.fake ? "καλικάντζαρος. " : "άνθρωπος. ";
      const did = v.choice === "open" ? (v.fake ? "Άνοιξες." : "Μπήκε και σώθηκε.")
        : v.choice === "out" ? (v.fake ? "Σωστά βγήκε έξω." : "Βγήκε στο χιόνι.")
        : v.choice === "away" ? (v.fake ? "Καλά έκανες και δεν άνοιξες." : "Έμεινε έξω στο χιόνι.")
        : "";
      li.append(b, what + did);
      return li;
    }));
  }
  function show(heading, text, echo, button) {
    $("endTitle").textContent = heading; $("endText").textContent = text;
    $("echo").textContent = echo; $("again").textContent = button;
    truths();
    $("notebook").hidden = true;
    $("end").hidden = false; $("end").scrollTop = 0;
    $("again").focus({ preventScroll: true });
  }
  async function die(heading, text, memory) {
    if (g.over) return;
    const me = run;
    g.over = true; controls(false); $("wood").disabled = true;
    keep.death[g.night] = memory; store();
    document.activeElement?.blur();
    $("notebook").hidden = true;
    Sound.hush(3);
    await wait(600 + Math.random() * 1600);
    if (me !== run) return;
    Sound.scream(); Scene.scare = .01;
    await wait(1700);
    if (me === run) show(heading, text, "", "Ξαναπαίξε τη νύχτα");
  }
  function commit() {
    keep.saved = g.saved; keep.frozen = g.frozen; keep.handed = g.handed;
    keep.lines = keep.lines.concat(g.said).slice(-60);
    delete keep.death[g.night];
  }
  async function dawn(me) {
    // Refusing everyone is not a way through.
    if (g.humans && !g.welcomed) return die("Έμεινες μόνος", "Δεν άνοιξες σε κανέναν. Η φωτιά δεν κρατάει χωρίς ανθρώπους γύρω της, και κάτι το ήξερε.", "Την άλλη φορά δεν άνοιξες σε κανέναν.");
    g.over = true; Object.assign(Scene, { visitor: null, second: null }); $("chips").replaceChildren(); $("tabs").hidden = true;
    add("Χαράζει. Λάλησε ο κόκορας.", "note");
    for (let i = 0; i <= 60; i++) { if (me !== run) return; Scene.dawn = i / 60; await wait(40); }
    const lost = g.frozen.length - keep.frozen.length;
    commit(); keep.night = g.night + 1; store();
    // The best line to steal is a long one that the player wrote.
    const line = [...g.said].sort((a, b) => b.length - a.length)[0];
    show(`Βγήκε η νύχτα ${g.night + 1}`,
      MORNING[g.night] + (lost > 0 ? " Στα σκαλιά το χιόνι έχει σχήμα ανθρώπου." : ""),
      line ? `Από την καμινάδα, με τη δική σου φωνή: «${line}».` : "", "Επόμενη νύχτα");
  }
  function finale(open) {
    g.over = true;
    const saved = new Set(g.saved).size, frozen = g.frozen.length;
    const end = !open ? ["Η θέση στην καμινάδα", "Δεν άνοιξες. Ξημέρωσαν τα Φώτα, και ακούς μέσα στο σπίτι κάποιον να φτιάχνει καφέ με τη δική σου φωνή. Εσύ είσαι κάπου στενά και ψηλά, και μυρίζει καπνό."]
      : !frozen && !g.handed ? ["Η Τριανταφυλλιά", "Άνοιξες, και μπήκες. Δεν πάγωσε κανένας σου και δεν έδωσες κανέναν. Στην τελευταία σελίδα γράφει: «Ήξερα ότι θα άνοιγες. Όποιος δεν αφήνει άνθρωπο έξω, δεν μπορεί να αφήσει ούτε τον εαυτό του». Το όνομά της το λες ολόκληρο, και η φωτιά δεν κουνιέται."]
      : saved > frozen ? ["Ο φύλακας", "Άνοιξες, και μπήκες. Το πρωί όλο το χωριό είναι στην πόρτα και φωνάζει το όνομα της γιαγιάς σου. Του χρόνου θα κρατάς εσύ τη φωτιά. Γράφεις στο τετράδιο: τρία."]
      : ["Το άδειο χωριό", "Άνοιξες, και μπήκες. Ξημέρωσαν τα Φώτα και δεν ήρθε κανείς να σε φωνάξει. Οι πόρτες στο χωριό χάσκουν ανοιχτές. Από την καμινάδα σου βγαίνει ακόμα καπνός."];
    keep.done = [...new Set([...keep.done, end[0]])];
    const found = keep.done.length;
    keep = { ...fresh(), done: keep.done }; store();
    show(end[0], end[1], `Τέλη που βρήκες: ${found} από 4.`, "Στην αρχή");
  }

  // ---------- events ----------
  $("play").onclick = begin;
  $("again").onclick = () => { if (g?.night < 11 && keep.night < 12 && $("again").textContent !== "Στην αρχή") begin(); else title(); };
  $("restart").onclick = () => {
    if ($("restart").textContent !== "Σίγουρα; Σβήνει η πρόοδος") { $("restart").textContent = "Σίγουρα; Σβήνει η πρόοδος"; return; }
    keep = { ...fresh(), done: keep.done }; store(); title();
  };
  $("ask").onsubmit = e => {
    e.preventDefault();
    const t = $("line").value;
    if (!t.trim() || !g || g.busy) return;
    $("line").value = "";
    question(t);
  };
  // From the ninth night the word slips away from the player as they type it.
  $("line").oninput = () => {
    if (!g || g.night < 8) return;
    const next = $("line").value.replace(/(^|[^\p{L}])(τρ[ίι]α|τρε[ίι]ς)(?!\p{L})/giu, "$1");
    if (next !== $("line").value) $("line").value = next;
  };
  $("sieve").onclick = sieve;
  $("wood").onclick = () => {
    if (!g || g.over || !g.wood) return;
    g.wood--; Sound.log(); heat(LOG_HEAT);
  };
  $("book").onclick = () => { if (g && !g.over) notebook(g.night); };
  $("shut").onclick = () => { $("notebook").hidden = true; };
  // What is decided at the door cannot be undone, so each needs a second tap.
  for (const [id, open] of [["open", true], ["away", false]]) {
    let timer;
    const calmDown = () => { clearTimeout(timer); $(id).classList.remove("sure"); if (g?.label) $(id).textContent = g.label[id]; };
    $(id).onclick = () => {
      if ($(id).classList.contains("sure")) { calmDown(); decide(open); return; }
      const names = g.list.length > 1 && g.events[g.n - 1]?.type !== "phone" ? ` ${current().name}` : "";
      $(id).classList.add("sure"); $(id).textContent = `Σίγουρα;${names}`;
      timer = setTimeout(calmDown, 2500);
    };
  }
  // The fire burns only while the player can act: not in the notebook, not while an answer is awaited.
  setInterval(() => {
    if (!g || g.over || document.hidden || !$("notebook").hidden) return;
    if (Math.random() < .5) Sound.crackle();
    if (!g.busy) heat(-FIRE_PER_SECOND / 2);
  }, 500);
  title();
}
