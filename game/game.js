// Flow of the game: the night's events, what is said, what is saved, how it ends.
{
  const $ = id => document.getElementById(id);
  const nap = ms => new Promise(r => setTimeout(r, ms));
  // Everything that happens in a night goes through here. It holds while the game is paused,
  // and never returns once the night has been left, so that nothing of it leaks into the next.
  const wait = async ms => {
    const me = run;
    await nap(ms);
    while (paused && me === run) { await paused; await nap(Math.min(ms, 600)); }
    if (me !== run) await new Promise(() => {});
  };
  const FROZEN_COST = 10, LOG_HEAT = 25, WORD_COST = 25, SIEVE_COST = 12, QUIZ_COST = 18;
  const FIRE_PER_SECOND = .3, FIRE_PER_QUESTION = 6, KEY = "dodeka-nychtes", LANG_KEY = "dodeka-glossa";

  // ---------- language ----------
  let plain, saysThree, PEOPLE, COMMON, SHRUG, prompt, NIGHT_TEXT, GRANDMA, MORNING, T, INSIDE;
  function setLang(code) {
    ({ plain, saysThree, PEOPLE, COMMON, SHRUG, prompt, NIGHT_TEXT, GRANDMA, MORNING, T, INSIDE } = LANG[code] || LANG.el);
    document.documentElement.lang = T.code;
    document.title = T.title;
    for (const el of document.querySelectorAll("[data-t]")) el.textContent = T[el.dataset.t];
    for (const el of document.querySelectorAll("[data-label]")) el.setAttribute("aria-label", T[el.dataset.label]);
    for (const b of document.querySelectorAll(".langs button")) b.setAttribute("aria-pressed", b.value === T.code);
    const rows = matchMedia("(pointer:fine)").matches ? [...T.howto, T.howKeys] : T.howto;
    $("howList").replaceChildren(...rows.map(([head, text]) => {
      const li = document.createElement("li"), b = document.createElement("b");
      b.textContent = head; li.append(b, text); return li;
    }));
  }
  let chosen;
  try { chosen = localStorage.getItem(LANG_KEY); } catch {}
  setLang(chosen || (/^el\b/i.test(navigator.language) ? "el" : "en"));

  let ask = null;   // Claude, when this page may use it
  let useAI = false;
  let run = 0;      // changes on every new night, so old timers stop
  let g = null;     // state of the current night
  const disarms = [];   // take back a first tap on the door buttons
  let paused = null, unpause;   // a promise while the game is paused, and what fulfils it

  // ---------- what is kept between nights (written only at dawn or death) ----------
  const fresh = () => ({ night: 0, saved: [], frozen: [], wood: 2, perm: null, pages: 0, lines: [], notes: null, death: {}, handed: false, lunges: 0, gone: 0, done: [], top: 0, at: {} });
  let keep = fresh();
  try { keep = { ...keep, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  const OLD_ENDINGS = { "Η θέση στην καμινάδα": "chimney", "Η Τριανταφυλλιά": "grandma", "Ο φύλακας": "keeper", "Το άδειο χωριό": "empty" };
  keep.done = [...new Set(keep.done.map(x => OLD_ENDINGS[x] || x))];
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch {} };

  const LINK = "https://ghostofslayer.github.io/ai-horror-game/", PREF_KEY = "dodeka-rythmiseis";
  let prefs = { volume: 1, calm: false, buzz: true, text: 1 };
  try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(PREF_KEY)) }; } catch {}
  // The picture with nothing going on in it.
  const calmScene = () => Object.assign(Scene, { visitor: null, second: null, scare: 0, dawn: 0, ajar: 0, unmasked: null, lurk: 0, thaw: 0, leer: null, black: 0, glint: 0, victim: null, sham: null,
    lunge: 0, push: 0, palm: 0, dim: 0, eyes: 0, hearth: 0, hang: 0, reveal: 0, upside: false, mirror: false, entering: null, enter: 0, circle: null, sel: null });
  const person = id => PEOPLE.find(p => p.id === id);
  // Chance goes through here, so that tonight's night can be dealt the same to everyone.
  let rnd = Math.random;
  const seeded = seed => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const dealt = (seed, make) => { const was = rnd; if (seed) rnd = seeded(seed); try { return make(); } finally { rnd = was; } };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => a.map(x => [rnd(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const acc = p => T.acc(p);
  const ALL = () => PEOPLE.map(p => p.id);
  // What has been heard so far, kept apart from progress: a replayed night or a new game sounds different too.
  const HEARD_KEY = "dodeka-akousmena";
  let heard = { seen: {}, turns: {}, asked: {} };
  try { heard = { ...heard, ...JSON.parse(localStorage.getItem(HEARD_KEY)) }; } catch {}
  const remember = () => { try { localStorage.setItem(HEARD_KEY, JSON.stringify(heard)); } catch {} };
  const visitsOf = id => heard.seen[id] || 0;
  // The first two nights teach the rule, so every sign can be trusted. After that people falter, the false
  // ones copy them better, and what gives someone away is several signs read together.
  const early = () => g.night < 2;
  const questions = () => NIGHTS[g.night].few ? 2 : 3;
  // On some nights the player's voice gives out: so many questions for everyone together.
  const spent = v => v.asked >= questions() || g.voice === 0;
  const chance = x => rnd() < x;
  // From the fifth night a false one may know all that the notebook says, and something else gives it away.
  // Each night can still be told: whoever answers both facts and their own story rightly is human, unless
  // they draw back from the fire. At most one a night is given away by the fire alone.
  const learned = () => g.night >= 4;
  function tell(p) {
    const type = g.events[g.n - 1]?.type, night = NIGHTS[g.night];
    if (type === "inside") return "alibi";
    if (!learned() || p.id === "grandma") return "fact";
    if (night.mute) return "knocks";
    if (g.night === 4 && !g.taught) { g.taught = true; return "follow"; }   // the page of that night speaks of it
    // Most are found out only by the one thing more that their own story invites. So that no order of questions
    // settles everyone, the other ways are kept few.
    if (!night.frost && !g.shy && chance(.08)) { g.shy = true; return "fire"; }
    const x = rnd();
    if (x < .06) return "story";
    if (x < .11 && !night.few && !night.voice) return "fact";
    return "follow";
  }
  // When the fire flares: a person never draws back from it.
  function drawnTo(fake, kind) {
    if (kind === "fire") return "back";
    const x = rnd();
    return x < (fake ? .3 : .6) ? "near" : fake && !learned() && x > .7 ? "back" : "still";
  }
  // From the third night some visitors have a shadow or a hand to be seen at the glass. It is wrong only on a
  // false one, and not always. The notebook says nothing of it, and there is always another way to tell.
  function detailOf(p, fake) {
    if (g.night < 2 || p.id === "grandma" || NIGHTS[g.night].frost || !chance(.6)) return {};
    return { detail: chance(.5) ? "hand" : "shadow", wrong: fake && chance(learned() ? .1 : .6) };
  }
  // tales: what agrees with the greeting and what does not, for those who gave a reason for being outside.
  const speaker = (p, fake, tab, tales) => {
    const shaken = !fake && !early() && chance(.5);   // too frightened to get the word out
    const kind = fake ? tell(p) : "";
    // A story told on a learned night ends so as to invite one question more. People and the others end theirs alike.
    const hook = learned() && tales && !NIGHTS[g.night].mute && g.events[g.n - 1]?.type !== "inside" ? pick(["road", "who", "after"]) : "";
    const tale = tales?.[kind === "story" ? 1 : 0];
    return { ...p, fake, tab, kind, hook, tale: hook ? `${tale} ${pick(T.hooks[hook])}` : tale, visit: visitsOf(p.id), asked: 0, history: [], knows: true, shaken, sings: !fake && !shaken,
      names: !fake && p.id !== "grandma" && chance(g.night < 9 ? .2 : .5),   // calls the grandmother by her name
      slip: fake && (early() || chance(.4)),                                                               // lets one strange line out
      leans: early() ? fake : chance(fake ? .45 : .2), shivers: early() ? !fake : chance(fake ? .4 : .8),
      ...detailOf(p, fake), drawn: drawnTo(fake, kind), faults: kind === "fact" ? faults(p) : [] };
  };
  // Which facts of the notebook a false one gets wrong: from the third night only one, the one asked less so far.
  function faults(p) {
    const topics = shuffle(Object.keys(p.facts)), times = i => heard.asked[`${p.id}/${i}`] || 0;
    // From the fifth night, one question is all there may be room for: both facts are wrong then.
    return early() || learned() ? topics : topics.sort((a, b) => times(a) - times(b)).slice(0, 1);
  }
  // The grandmother's own name may be spoken by the player without cost.
  const playerSaysThree = t => saysThree(plain(t).replace(T.herName, ""));

  // Lines rotate over the nights. The key never says who is false, or the order would give them away.
  function turn(key, list) {
    const n = heard.turns[key = `${T.code}/${key}`] || 0;
    heard.turns[key] = n + 1; remember();
    return list[n % list.length];
  }
  const topicOf = (v, text) => v.lines.findIndex(l => l[0].test(plain(text)));
  const sides = l => [l.slice(1).filter((_, i) => !(i % 2)), l.slice(1).filter((_, i) => i % 2)];
  const isWord = (v, i) => !!v.dodges[i];   // topics whose answer holds the word
  const hasName = line => plain(line).search(T.herName) >= 0;
  // Small talk. A false one repeats what people say, unless this is the moment it slips.
  function chat(v, key, human, fake) {
    if (v.slip && !(v.slipped && !early())) { v.slipped = true; return turn(key + "/slip", fake); }
    return turn(key, human.filter(l => hasName(l) ? v.names : !saysThree(l) || !v.fake && !v.shaken));
  }
  // Which of the three things more is being asked, if any.
  const followOf = (v, text) => v.hook && Object.keys(T.followLike).find(k => T.followLike[k].test(plain(text)));
  // One thing more about the story. Only what the story pointed at has anything in it, and only one is answered.
  function followUp(v, which) {
    if (v.followed) return T.nothingMore[which];
    v.followed = true;
    if (which !== v.hook) return T.nothingMore[which];
    const lies = v.fake && v.kind === "follow";
    if (lies) v.caught = true;
    if (which === "road") {
      const news = T.news[g.news ?? 0];
      return turn("road/" + (g.news ?? 0) + (lies ? "/clash" : "/agree"), lies ? news.clash : news.agree);
    }
    if (which === "after") return turn(lies ? "after/fake" : "after/human", lies ? T.after.fake : T.after.human);
    if (!lies) return turn("seen/human", T.seen.human);
    // What it heard down the chimney, if there is anything to have heard.
    const asked = g.said.concat(keep.lines).filter(l => !playerSaysThree(l));
    return asked.length && chance(.4) ? T.seen.heard(pick(asked)) : turn("seen/spy", T.seen.spy);
  }
  // A ready-made answer.
  function readyReply(v, text) {
    const t = plain(text), n = topicOf(v, text), more = followOf(v, text);
    if (more) return followUp(v, more);
    // caught: a false one has said the thing that gives it away, so the morning can say that it did.
    if (v.tale && T.story.test(t)) { if (v.kind === "story") v.caught = true; return v.tale; }
    if (v.witness && T.beside.test(t)) { v.caught = true; return v.witness; }
    if (n >= 0) {
      const key = `${v.id}/${n}`, [human, fake] = sides(v.lines[n]), fact = v.facts?.[n];
      if (fact) {
        heard.asked[key] = (heard.asked[key] || 0) + 1; remember();
        const wrong = v.faults.includes(String(n));
        if (wrong) v.caught = true;
        return turn(key, wrong ? fact.wrong : fact.right);
      }
      if (!isWord(v, n)) return chat(v, key, human, fake);
      if (v.fake ? early() : !v.shaken) return (v.fake ? fake : human)[v.visit % human.length];
      return turn(key + "/dodge", v.dodges[n]);
    }
    if (NIGHTS[g.night].carols && COMMON.find(l => l[0].test(plain(T.carolsAsk)))[0].test(t)) return v.sings ? T.carolTrue : T.carolFake;
    const i = COMMON.findIndex(l => l[0].test(t));
    if (i < 0) return chat(v, "shrug", ...SHRUG);
    return chat(v, i, COMMON[i][1], COMMON[i][2]);
  }

  const swallow = (text, words) => text.replace(words, w => playerSaysThree(w) ? "" : w);

  // ---------- a second game ----------
  // Once an ending has been found, the neighbours change places: other visitors, other pairs, in another order.
  // The mute night stays, because only some can answer it, and so does whoever comes last.
  function nightOf(n) {
    const night = NIGHTS[n], p = keep.perm;
    if (!p || night.mute) return night;
    const map = id => p[ALL().indexOf(id)] || id;
    const events = night.events.map(e => e.ids ? { ...e, ids: e.ids.map(map) } : e.id ? { ...e, id: map(e.id) } : e);
    if (events.every(e => e.type === "one")) events.push(...events.splice(0, 1 + n % 2));
    return { ...night, events };
  }
  const isOrder = p => Array.isArray(p) && p.length === PEOPLE.length && new Set(p).size === p.length && p.every(id => ALL().includes(id));

  // ---------- choosing a night ----------
  // "at" keeps who was in the house as each night began, so that going back to one finds them as they were.
  // "top" is the furthest night reached: going back does not lose it.
  const house = x => ({ saved: [...x.saved], frozen: [...x.frozen], handed: x.handed, wood: x.wood ?? 2 });
  const reached = () => Math.min(NIGHTS.length - 1, Math.max(keep.top || 0, keep.night));
  function nights() {
    $("nightList").replaceChildren(...NIGHTS.slice(0, reached() + 1).map((x, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "wide"; b.textContent = `${T.pickNight(i + 1)}: ${NIGHT_TEXT[i].title}`;
      b.onclick = () => goTo(i);
      return b;
    }));
    $("nights").hidden = false; $("nights").scrollTop = 0;
    $("nightsClose").focus({ preventScroll: true });
  }
  function closeNights() {
    $("nights").hidden = true;
    $("pick").focus({ preventScroll: true });
  }
  function goTo(n) {
    keep.top = reached();
    keep.at[keep.night] = house(keep);
    // Nights reached before this was kept start with whoever is in the house now.
    Object.assign(keep, house(n ? keep.at[n] || keep : fresh()), { night: n });
    store(); $("nights").hidden = true; title();
    $("play").click();
  }

  // ---------- title screen ----------
  function title() {
    $("play").textContent = keep.night ? T.cont(keep.night + 1) : T.play;
    $("restart").hidden = !keep.night && !keep.done.length;
    $("restart").textContent = T.restart;
    $("pick").hidden = !reached();
    $("daily").hidden = !keep.done.length;
    $("wood").textContent = T.wood(2);
    $("end").hidden = $("pause").hidden = $("fire").hidden = true; $("start").hidden = false; Sound.mood(.3, 0);
    calmScene(); Scene.frost = Scene.sieved = false; Scene.night = keep.night + 1;
    tonight();
    endings();
  }
  // From Christmas to Epiphany the title says which night it is out there. It opens and locks nothing. The small
  // hours still belong to the evening before.
  function tonight() {
    const d = new Date(Date.now() - 6 * 36e5), month = d.getMonth(), day = d.getDate();
    const n = month === 11 && day >= 25 ? day - 24 : month === 0 && day <= 5 ? day + 7 : 0;
    const text = n ? T.tonight(n, NIGHT_TEXT[n - 1].title) : month === 0 && day === 6 ? T.epiphany : "";
    $("tonight").hidden = !text;
    $("tonight").textContent = text;
  }
  // From the first ending on, the title shows all four: those found by name, the others by how to reach them.
  function endings() {
    $("endings").hidden = !keep.done.length;
    $("endingsHead").textContent = T.endingsHead(keep.done.length);
    $("endingList").replaceChildren(...Object.entries(T.endings).map(([id, [name]]) => {
      const li = document.createElement("li"), found = keep.done.includes(id);
      li.textContent = found ? `✓ ${name}` : T.endingHint[id];
      li.className = found ? "found" : "";
      return li;
    }));
  }
  window.claude?.use?.("sample").then(s => { if (s) { ask = s; $("aiRow").hidden = false; } }).catch(() => {});

  // ---------- small helpers ----------
  function add(text, cls) {
    const p = document.createElement("p");
    p.className = cls; p.textContent = text;
    if (text && text !== "…") Feedback.rec((cls === "me" ? "> " : "") + text);
    $("log").append(p);
    $("log").scrollTop = 1e6;
    return p;
  }
  async function speak(text, v, me) {
    const who = g.list.length > 1 ? `${v.tab || v.name}: ` : "";
    Feedback.rec((g.list.length > 1 ? `${v.tab || v.name}: ` : `${v.name}: `) + text);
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
  // By the fire nobody can ask to be let in, so some lines are said differently there.
  const indoors = () => g.events[g.n - 1]?.type === "inside";
  const inside = line => indoors() && INSIDE[line] || line;
  function controls(on) {
    const v = g?.list[g.sel], done = v && spent(v), asked = !!v?.quiz?.length;
    $("line").disabled = $("say").disabled = !on || done;
    $("open").disabled = $("away").disabled = !on || asked;
    $("sieve").disabled = !on || g?.sieved;
    for (const b of $("chips").children) b.disabled = !on || done && b.className !== "hearth";
    $("line").placeholder = asked ? T.answer : !done ? T.talk + (g?.voice ? ` (${g.voice})` : "") : g.voice === 0 && v.asked < questions() ? T.noVoice : T.done;
  }
  // Some of a neighbour's questions force the word and some do not. The notebook tells which.
  function chips() {
    const v = current();
    if (v.quiz?.length) {
      $("chips").replaceChildren(...v.quiz[0].options.map(o => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = o.text;
        b.onclick = () => answer(o);
        return b;
      }));
      return;
    }
    const used = new Set(v.history.filter(h => h.me).map(h => h.text));
    // What the night's page tells to ask comes first.
    v.order ||= [...(indoors() ? [T.besideAsk] : learned() && v.tale && !NIGHTS[g.night].mute ? [T.storyAsk] : []), ...shuffle(v.asks || []), ...(NIGHTS[g.night].carols ? [T.carolsAsk] : indoors() ? [] : [T.hourAsk])];
    $("chips").replaceChildren(...v.order.filter(t => !used.has(t)).map(t => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = t;
      b.onclick = () => question(t);
      return b;
    }));
    if (g.asker && g.wood && !g.sure) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "hearth"; b.textContent = T.giveTo(acc(person(g.asker)));
      b.onclick = warm;
      $("chips").prepend(b);
    }
    // Once the story has been told, the three things more that can be asked about it, until one is.
    if (v.hook && !v.followed && used.has(T.storyAsk)) for (const t of Object.values(T.follow).reverse()) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "follow"; b.textContent = t;
      b.onclick = () => question(t);
      $("chips").prepend(b);
    }
    if (g.night >= 3 && !g.advised && ["one", "phone", "return"].includes(g.events[g.n - 1].type) && fireside().length) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "hearth"; b.textContent = T.hearthAsk;
      b.onclick = advice;
      $("chips").prepend(b);
    }
    if (v.order.length > 3) for (const b of $("chips").children) { b.setAttribute("aria-label", b.textContent); b.textContent = T.short[b.textContent] || b.textContent; }
    // More buttons take room from the talk: what was last said stays in sight.
    $("log").scrollTop = 1e6;
  }
  // Those who were let in and are sitting by the fire now. Whoever has yet to knock tonight is not there.
  function fireside() {
    const later = g.tonight.events.flatMap(e => e.ids || [e.id]).filter(id => !g.entered.includes(id));
    return [...new Set(g.saved)].filter(id => !later.includes(id) && !g.hurt.includes(id) && !g.list.some(v => v.id === id));
  }
  // The same ones as the picture shows them. Whoever has yet to knock still sits there, or their empty place would say so.
  Scene.guests = () => !g ? [] : [...new Set(g.saved)].filter(id => !g.hurt.includes(id) && !g.list.some(v => v.id === id && !(v.choice === "open" && g.entered.includes(id) && v.faded === 1))).concat(Scene.sham || []).slice(-3);
  const fromHearth = (id, line) => { g.heardFrom.push(id); add(T.fromHearth(person(id).the, line), "note"); };
  // Once a night they say what they think of whoever is at the door. Each is right three times out of four,
  // and someone who knows the visitor well always is.
  async function advice() {
    if (!g || g.busy || g.over || g.advised) return;
    const me = run, v = g.events[g.n - 1].type === "phone" ? g.list[0] : current(), friend = BOND[v.id];
    g.busy = g.advised = true; controls(false);
    for (const id of shuffle(fireside()).sort((a, b) => (b === friend) - (a === friend)).slice(0, 3)) {
      await wait(700);
      if (me !== run || g.over) return;
      const human = id === friend || id === g.sure || chance(.75) ? !v.fake : v.fake, say = human ? "yes" : "no";
      fromHearth(id, turn(`hearth/${id}/${say}`, [person(id).hearth[say], ...T.moreHearth[id][say]]));
    }
    g.busy = false; chips(); controls(true);
  }
  // A log for whoever asked: they look closely tonight, and will not be wrong about the door.
  function warm() {
    if (!g || g.busy || g.over || g.sure || !g.wood) return;
    g.wood--; g.sure = g.asker; g.hurt = g.hurt.filter(id => id !== g.asker);
    Sound.log(); heat(5);
    add(T.warmed(person(g.asker).the), "note");
    chips(); controls(true);
  }
  function tabs() {
    Scene.sel = current();
    $("tabs").hidden = g.list.filter(v => !v.faded).length < 2;
    $("tabs").replaceChildren(...g.list.map((v, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = v.tab || v.name;
      b.setAttribute("aria-pressed", i === g.sel);
      b.onclick = () => { if (g.busy) return; disarms.forEach(f => f()); g.sel = i; tabs(); chips(); controls(true); };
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
    $("wood").textContent = T.wood(g.wood);
    $("wood").disabled = !g.wood;
    if (!g.fire) die(...T.fireOut, "dark");
  }
  function labels(open, away) {
    g.label = { open, away };
    $("open").hidden = !open;
    $("open").textContent = open; $("away").textContent = away;
  }

  // Small hints at the table during the very first night, for someone who has never finished a game.
  function hint(key) {
    const on = key && g.night === 0 && !keep.done.length && !g.noHints;
    $("hint").hidden = !on;
    if (on) $("hint").textContent = T.hints[key];
    $("log").scrollTop = 1e6;
  }
  $("hint").onclick = () => { g.noHints = true; hint(); };

  // ---------- the notebook ----------
  function notebook(n) {
    $("page").textContent = g?.daily ? T.dailyPage : NIGHT_TEXT[n].page;
    $("older").hidden = !n || !!g?.daily;
    $("older").open = false;
    $("oldPages").replaceChildren(...NIGHT_TEXT.slice(0, n).map(x => {
      const p = document.createElement("p"); p.textContent = x.page; return p;
    }).reverse());
    const known = new Set(NIGHTS.slice(0, n + 1).map((_, i) => nightOf(i)).concat(g?.daily ? [g.tonight] : []).flatMap(x => x.events.flatMap(e => e.ids || (e.id ? [e.id] : []))));
    $("people").replaceChildren(...PEOPLE.filter(p => known.has(p.id)).flatMap(p => {
      const t = document.createElement("dt"), d = document.createElement("dd");
      t.textContent = p.name; d.textContent = n >= 3 ? `${p.note} ${T.knownBy(p, person(BOND[p.id]))}` : p.note; return [t, d];
    }));
    heardPages(n);
    const found = keep.done.length ? T.hidden.slice(0, keep.pages) : [];
    $("hidden").hidden = !found.length;
    $("hiddenList").replaceChildren(...found.map(text => { const p = document.createElement("p"); p.textContent = text; return p; }));
    $("notebook").hidden = false;
    $("notebook").scrollTop = 0;
  }

  // What has been said, kept by the notebook so that nothing has to be learned by heart.
  function heardPages(n) {
    const before = keep.notes?.night === n - 1 ? keep.notes.lines : [], tonight = g && g.night === n && !g.over ? g.notes : [];
    $("heard").hidden = !before.length && !tonight.length;
    $("heardList").replaceChildren(...[[T.heardTonight, tonight], [T.heardBefore, before]].filter(x => x[1].length).flatMap(([head, lines]) => {
      const h = document.createElement("h4");
      h.textContent = head;
      return [h, ...lines.map(l => { const p = document.createElement("p"); p.textContent = l; return p; })];
    }));
  }

  // ---------- the night ----------
  // Who is fake among the plain visitors: at least one, and not all of them.
  function cast(night) {
    const plainOnes = night.events.filter(e => e.type === "one").length;
    const fakes = plainOnes > 1 ? 1 + Math.floor(rnd() * (plainOnes - 1)) : (rnd() < .5 ? 1 : 0);
    const roles = shuffle([...Array(plainOnes)].map((_, i) => i < fakes));
    let i = 0;
    return night.events.map(e => e.type === "one" ? { ...e, fake: roles[i++] } : e);
  }

  // Never fewer than two logs, so that no night can be out of reach. Those by the fire gather a little more.
  const MOST_LOGS = 6;
  const gathered = () => Math.min(2, Math.floor(new Set(keep.saved).size / 2));
  const logs = () => Math.min(MOST_LOGS, Math.max(2, keep.wood ?? 2) + gathered());
  // Tonight's night is dealt from the date: the same visitors, the same false ones, for everyone. It keeps nothing.
  const today = () => { const d = new Date(Date.now() - 6 * 36e5); return { seed: d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), date: `${d.getDate()}/${d.getMonth() + 1}` }; };
  const DAILY_NIGHT = 4;

  async function begin(daily) {
    daily = daily === true ? today() : null;
    Sound.start();
    useAI = false;
    if (ask && $("ai").checked) {
      // The first call asks for permission, so it happens before the night starts.
      $("play").disabled = true; $("play").textContent = T.lighting;
      try { await ask(T.aiPing); useAI = true; } catch {}
      $("play").disabled = false;
    }
    const me = ++run, n = daily ? DAILY_NIGHT : keep.night;
    if (!daily && keep.done.length && !keep.perm) { keep.perm = shuffle(ALL()); store(); }
    const night = daily ? { events: dealt(daily.seed, () => shuffle(ALL()).slice(0, 3).map(id => ({ type: "one", id }))) } : nightOf(n);
    if (!daily) Analytics.once(`night-${n + 1}`);
    g = { daily, night: n, tonight: night, events: dealt(daily?.seed, () => cast(night)), n: 0, list: [], sel: 0, fire: 80, wood: daily ? 2 : logs(), humans: 0, welcomed: 0, over: false, busy: true,
      notes: [], said: [], met: [], entered: [], hurt: [], heardFrom: [], advised: false, voice: night.voice,
      // Older saves could hold someone in both lists: whoever was left out later is lost.
      saved: daily ? [] : keep.saved.filter(id => !keep.frozen.includes(id)), frozen: daily ? [] : [...keep.frozen], lost: false, handed: keep.handed, sieved: false };
    calmScene(); Object.assign(Scene, { night: n + 1, sieved: false, frost: !!night.frost, near: 0, target: 0, shake: 0 });
    $("log").replaceChildren(); $("chips").replaceChildren(); $("tabs").hidden = $("hint").hidden = true;
    struggling(false);
    $("scene").classList.remove("hearth");
    $("sieve").hidden = !NIGHTS.slice(0, n + 1).some(x => x.sieve);
    labels(T.open, T.away);
    heat(0); controls(false);
    $("start").hidden = $("end").hidden = true; $("pause").hidden = $("fire").hidden = false;
    if ($("ai").checked && ask && !useAI) add(T.aiFail, "note");
    add(daily ? T.dailyHead(daily.date) : T.nightHead(NIGHT_TEXT[n].date, n + 1, NIGHT_TEXT[n].title), "note");
    if (!daily && gathered()) add(T.woodIn(gathered()), "note");
    // Said while the rules are new. Later the warning before the last knock is enough.
    if (n < 2) add(T.mustLetIn, "note");
    if (night.few) add(T.few, "note");
    if (night.voice) add(T.voice(night.voice), "note");
    // Kept as it was said, so it is left out if the language has changed since.
    if (!daily && keep.death[n] && /[α-ω]/i.test(keep.death[n]) === (T.code === "el")) add(T.whisper(keep.death[n]), "note");
    $("shut").textContent = T.shut;
    notebook(n);
    await new Promise(r => $("shut").addEventListener("click", r, { once: true }));
    if (me !== run) return;
    Scene.wake();
    // Someone who was let in has a word to say at nightfall. Not on the night when one of them is false.
    if (n && night.events[0].type !== "inside" && night.events[0].type !== "self") {
      const who = fireside();
      const scenes = T.scenes.filter(x => x.who.every(id => who.includes(id)));
      if (scenes.length && chance(.7)) {
        const scene = pick(scenes);
        scene.who.forEach((id, i) => fromHearth(id, scene.lines[i]));
      } else if (who.length) { const id = pick(who); fromHearth(id, turn(`hearth/${id}`, person(id).hearth.night)); }
      else if (!g.saved.length) add(T.hearthEmpty, "note");
    }
    village(night);
    // Now and then one of them asks for a log of their own. Nothing is owed: it can be left unanswered.
    const cold = fireside();
    if (n >= 2 && cold.length && chance(.35)) { g.asker = pick(cold); add(T.asksWood(person(g.asker).the), "note"); }
    next(me);
  }

  // What someone tells of the village before dark, on the nights when the false ones know the notebook. A false one
  // may later say otherwise.
  function village(night) {
    if (!learned() || night.mute || !night.events.some(e => e.type === "one" || e.type === "return")) return;
    g.news = Math.floor(dealt(g.daily?.seed, () => rnd()) * T.news.length);
    const tonight = night.events.flatMap(e => e.ids || [e.id]), free = id => !tonight.includes(id) && !g.frozen.includes(id);
    const inside = fireside().filter(free), line = T.news[g.news].report;
    const who = person(pick(inside.length ? inside : ALL().filter(free).length ? ALL().filter(free) : ALL()));
    if (inside.length) fromHearth(who.id, line); else add(T.newsCall(who.the, line), "note");
    note(who.name, line);
  }
  const note = (name, line) => { g.notes.push(`${name}: «${line}»`); };

  async function knock(times, me) {
    for (let i = 0; i < times; i++) {
      if (me !== run || g.over) return;
      Sound.knock(); Scene.shake = 1;
      if (prefs.buzz) navigator.vibrate?.(70);
      await wait(480);
    }
  }

  // Who was beside whom when one of the three went out. People tell the truth and the false one lies, and only
  // one of the three can be false without someone else having lied too.
  function witnesses(guests, bad) {
    const [a, b] = shuffle([0, 1, 2].filter(i => i !== bad)), said = [], vouch = shuffle(T.vouch);
    const beside = i => vouch.pop()(guests[i].the);   // no two in the same words
    const way = Math.floor(Math.random() * 4);
    said[a] = beside(b);
    said[b] = [T.accuse(guests[bad].the), T.asleep, T.asleep, beside(a)][way];
    // Nobody is accused by the false one unless a person has cleared them.
    said[bad] = way === 3 ? T.asleep : way === 1 ? T.vouch.find(l => l(guests[b].the) !== said[a])(guests[a].the) : T.accuse(guests[b].the);
    return said;
  }

  // Sets up who is at the door for one event. Returns the speakers.
  function arrive(e) {
    if (e.type === "one") {
      const p = person(e.id), hellos = [p.hello, ...p.more], i = (g.daily ? g.daily.seed : visitsOf(p.id)) % hellos.length;
      return [{ ...speaker(p, e.fake, undefined, p.tales[i]), hello: hellos[i] }];
    }
    if (e.type === "pair") {
      const bad = Math.random() < .5 ? 0 : 1;
      return e.ids.map((id, i) => ({ ...speaker(person(id), i === bad), rival: person(e.ids[1 - i]) }));
    }
    if (e.type === "phone") {
      const bad = Math.random() < .5;
      add(T.ring, "note");
      add(T.phoneRule(person(e.id).name), "note");
      // Whoever rings speaks from a house, so not with the words of someone at the door.
      return [speaker(person(e.id), bad, T.door), { ...speaker(person(e.id), !bad, T.phone), hello: T.phoneHello(person(e.id).name) }];
    }
    if (e.type === "return") {
      // Never someone who knocks on their own account tonight: three of the same neighbour reads as a bug.
      const tonight = g.tonight.events.map(x => x.id), free = id => !tonight.includes(id);
      const left = g.frozen.filter(free), inside = g.saved.filter(free);
      // Nor someone who has just spoken from beside the fire, if there is anyone else.
      const silent = inside.filter(id => !g.heardFrom.includes(id));
      const p = person(pick(left.length ? left : silent.length ? silent : inside.length ? inside : ALL().filter(free))), real = Math.random() < .5;
      const hello = left.length ? T.leftBehind(p.name) : inside.length ? T.cameBack(p.name) : p.hello;
      return [{ ...speaker(p, !real, undefined, left.length ? T.leftTale : inside.length ? T.backTale : p.tales[0]), hello }];
    }
    if (e.type === "inside") {
      const guests = shuffle([...new Set(g.saved)]).map(person).slice(0, 3);
      // Whoever was left in the snow is the last to be found sitting by the fire.
      const spare = shuffle(PEOPLE).sort((a, b) => g.frozen.includes(a.id) - g.frozen.includes(b.id));
      for (const p of spare) if (guests.length < 3 && !guests.includes(p)) guests.push(p);
      const bad = Math.floor(Math.random() * 3);
      // Those who fill the empty chairs came by daylight, or nobody would know why they are here.
      const joined = guests.filter(p => !g.saved.includes(p.id));
      if (joined.length) add(T.joined(joined.map(p => p.name).join(", ")), "note");
      add(T.insideIntro, "note");
      const hellos = shuffle(T.insideHello);   // no two say the same
      const said = witnesses(guests, bad);
      return guests.map((p, i) => ({ ...speaker(p, i === bad), hello: hellos[i], witness: said[i] }));
    }
    if (e.type === "grandma") return [speaker(GRANDMA, chance(.5))];
    if (e.type === "chimney") {
      const id = g.saved.length ? pick(g.saved) : null, line = pick(keep.lines.length ? keep.lines : [T.whoThere]);
      add(T.chimneyIntro, "note");
      return [{ id: "chimney", name: T.chimneyName, fake: true, pitch: 75, asked: 0, history: [], asks: T.chimneyAsks, lines: [], wants: id,
        who: T.chimneyWho, note: T.chimneyNote, hello: T.chimneyHello(line, id && acc(person(id))) }];
    }
    const line = pick(keep.lines.length ? keep.lines : [T.whoThere]);
    return [{ id: "self", name: T.selfName, fake: false, self: true, shivers: true, pitch: 140, asked: 0, history: [], asks: T.selfAsks, lines: [],
      who: T.selfWho, note: T.selfNote, hello: T.selfHello(line) }];
  }

  // While the chimney blows, the only button is the one that blows back.
  function struggling(on) {
    $("acts").classList.toggle("struggle", on);
    $("blow").hidden = !on;
  }
  // The chimney does not take no for an answer: it blows on the fire for seven seconds, and the player blows back.
  // Each of those who were saved stands in the way of some of the wind. When nobody blows back for a second and a
  // half, the wind grows and grows: not even a full fire with logs to spare lasts the seven seconds by itself.
  async function blowOut(me) {
    const guests = Math.min(new Set(g.saved).size, 6), gust = (prefs.calm ? 4 : 6) - guests * .25;
    // The button first, so that the last line is not left under it.
    struggling(true); Sound.gust();
    let still = 0; g.blown = false;
    add(T.refused, "note");
    if (guests) add(T.shield, "note");
    add(T.blowNow, "note");
    for (let i = 0; i < 14; i++) {
      await wait(500);
      if (me !== run || g.over) return;
      if (i % 4 === 3) Sound.gust();
      Scene.shake = .5;
      still = g.blown ? 0 : still + 1; g.blown = false;
      heat(-gust - Math.max(0, still - 3) * 2.2);
      if (g.over) return;
      // The lower the fire, the further down it comes.
      Scene.hang = .5 + .5 * (1 - g.fire / 100);
    }
    struggling(false);
    add(T.held, "note");
  }

  async function next(me) {
    if (g.n >= g.events.length) return dawn(me);
    const e = g.events[g.n++];
    g.busy = true; controls(false); $("chips").replaceChildren(); $("tabs").hidden = true;
    await wait(1600);
    if (me !== run || g.over) return;
    g.list = dealt(g.daily && g.daily.seed * 10 + g.n, () => arrive(e)); g.sel = 0;
    for (const id of new Set(g.list.map(x => x.id))) heard.seen[id] = visitsOf(id) + 1;
    remember();
    const v = g.list[0], night = NIGHTS[g.night];
    const atDoor = e.type !== "inside" && e.type !== "chimney";
    Object.assign(Scene, { visitor: atDoor ? v : null, second: e.type === "pair" ? g.list[1] : null, near: 0, target: 1, thaw: 0, circle: e.type === "inside" ? [...g.list] : null, sel: null });
    $("view").setAttribute("aria-label", e.type === "inside" ? T.circleLabel : T.viewLabel);
    if (e.type === "inside") labels("", T.putOut);
    else if (e.type === "chimney") labels(T.give, T.refuse);
    else if (e.type === "phone") labels(T.openDoor, T.keepShut);
    else labels(T.open, T.away);
    if (e.type === "phone") { Sound.ring(); await wait(3000); }
    // The eye leaves the door: it is in the fireplace, head down.
    $("scene").classList.toggle("hearth", e.type === "chimney");
    if (e.type === "chimney") { Sound.scratch(); await glide("hearth", 1, 900, me); await glide("hang", .7, 900, me); }
    if (atDoor) {
      // Three knocks can only be a person. Two can be anyone.
      const three = !v.fake && e.type === "one" && chance(early() ? .5 : v.shaken ? 0 : .4);
      await knock(three ? 3 : 2, me);
      add(Array(three ? 3 : 2).fill(T.knock).join(" "), "note");
      await wait(700);
    }
    for (const who of g.list) {
      if (me !== run || g.over) return;
      let hello = who.hello;
      if (night.carols && e.type === "one") {
        const song = who.sings ? T.carolTrue : T.carolFake;
        who.history.push({ text: song }); await speak(song, who, me);
      }
      if (night.mute) hello = null;
      if (e.type === "pair") {
        hello = who.hello;
        if (who === g.list[1]) hello += T.rival(who.rival.the);
      }
      if (hello) { who.history.push({ text: hello }); if (learned()) note(who.tab || who.name, hello); await speak(hello, who, me); }
      else { await knock(1, me); add(T.mute, "note"); }
    }
    if (me !== run || g.over) return;
    if (e.type === "pair") add(T.pairRule, "note");
    // Someone who was saved and knocks again has left the fire in the meantime.
    // Said a few times in a game: after that it is understood.
    if (["one", "pair", "phone"].includes(e.type)) for (const p of new Map(g.list.map(x => [x.id, x])).values())
      if (g.saved.includes(p.id) && keep.gone < 3) { keep.gone++; add(T.seatEmpty(p.the), "note"); }
    if (v.wants) fromHearth(v.wants, T.wanted);
    if (v.self && fireside().length) fromHearth(pick(fireside()), T.lastDoubt);
    if (v.self) { v.quiz = quiz(); v.trust = 0; await wait(700); await speak(`${T.quizIntro} ${v.quiz[0].ask}`, v, me); if (me !== run || g.over) return; }
    g.met.push(...g.list);
    // A warning before the last neighbour who can still be let in tonight. It says nothing about who they are.
    const lastDoor = g.events.findLastIndex(x => x.type !== "grandma" && x.type !== "chimney");
    if (g.n - 1 === lastDoor && g.n > 1 && !g.welcomed) add(T.lonely, "note");
    g.busy = false; tabs(); chips(); controls(true);
    hint(["ask", "fire", "humans"][g.n - 1]);
  }

  // The last night turns the game round: the one outside asks, and those who were saved listen. One question is from
  // the notebook, one is about what the player did, and the answer to the last is the word that has been slipping away.
  function quiz() {
    const names = ids => shuffle(ids).map(id => { const x = acc(person(id)); return x[0].toUpperCase() + x.slice(1); }), lost = [...new Set(g.frozen)];
    const others = [...names([...new Set(g.saved)]), ...names(ALL().filter(id => !g.saved.includes(id) && !lost.includes(id)))];
    const ask = (ask, right, wrong, word = false) => ({ ask, options: shuffle([{ text: right, ok: true, word }, ...wrong.map(text => ({ text, ok: false }))]) });
    const page = pick(T.quiz), count = pick(T.quizWord);
    return [ask(...page), lost.length ? ask(T.quizLost, names(lost)[0], [...others.slice(0, 1), T.nobody]) : ask(T.quizLost, T.nobody, others.slice(0, 2)), ask(...count, true)];
  }
  // What was typed instead of tapped: the answer that shares a word with it, or nothing if none or several do.
  function meant(text) {
    // The last word counts however short it is. A word that two answers share tells nothing: two of them are trees.
    const stems = o => plain(o.text).split(/[^\p{L}]+/u).filter((x, i, all) => x.length > 3 || i === all.length - 1).map(x => x.slice(0, 4));
    const options = current().quiz[0].options, all = options.flatMap(o => [...new Set(stems(o))]);
    const hits = options.filter(o => stems(o).some(x => all.indexOf(x) === all.lastIndexOf(x) && plain(text).includes(x)));
    return hits.length === 1 ? hits[0] : null;
  }
  async function answer(o) {
    const v = g && current();
    if (!v?.quiz?.length || g.busy || g.over) return;
    const me = run, judges = fireside(), last = v.quiz.length === 1;
    g.busy = true; controls(false); v.quiz.shift(); $("chips").replaceChildren();
    if (o.word) {
      // The mouth opens, and the word goes back in.
      const p = add("", "me"), start = [...o.text].slice(0, 3);
      Feedback.rec("> …");
      Sound.hush(4);
      for (const k of [1, 2, 3, 2, 1, 0]) { p.textContent = start.slice(0, k).join("") || "…"; await wait(k === 3 ? 700 : 260); if (me !== run || g.over) return; }
      add(T.wordGone, "note");
    } else add(o.text, "me");
    heat(-(o.ok ? FIRE_PER_QUESTION : QUIZ_COST));
    if (g.over) return;
    await wait(1000);
    if (me !== run || g.over) return;
    if (o.word) { await speak(T.selfThree, v, me); await wait(500); if (me !== run || g.over) return; }
    if (o.ok) v.trust++;
    // With every answer the ice clears a little more from the face outside.
    await glide("reveal", (3 - v.quiz.length) / 3, 900, me);
    if (me !== run || g.over) return;
    if (judges.length) fromHearth(pick(judges), o.word ? T.quizForYou(o.text) : turn(o.ok ? "quiz/yes" : "quiz/no", o.ok ? T.quizYes : T.quizNo));
    else if (!o.ok) add(T.quizCold, "note");
    await wait(1100);
    if (me !== run || g.over) return;
    if (!last) await speak(v.quiz[0].ask, v, me);
    else {
      // Two answers out of three, and they still take the player for one of them. Otherwise it goes as on the eighth night.
      if (judges.length && v.trust < 2) return castOut(v, me);
      if (judges.length) fromHearth(pick(judges), T.believed); else add(T.nobodyJudges, "note");
      await wait(1100);
      if (me !== run || g.over) return;
      await speak(T.quizEnd, v, me);
    }
    if (me !== run || g.over) return;
    g.busy = false; chips(); controls(true); $("log").scrollTop = 1e6;   // the buttons came back and took some of the room
  }
  // The ones by the fire open the door themselves: the other one walks in, and the player is left outside.
  async function castOut(v, me) {
    add(T.castRise, "note");
    Sound.drag();
    await wait(2200);
    if (me !== run || g.over) return;
    Sound.creak();
    await glide("ajar", 1, 900, me);
    await comeIn(v, me);
    if (me !== run || g.over) return;
    await glide("dim", 1, 900, me);
    Scene.ajar = 0; Scene.visitor = null; Sound.shut();
    return die(...T.castOut, "cast");
  }

  // Night of the mute: the answer is knocks. A fake cannot even knock three times.
  async function knocks(v, text, me) {
    // What has no number gets one knock, and a number too big to count gets many.
    const t = plain(text);
    const hit = (v.num || []).find(x => x[0].test(t));
    if (!hit) { await knock(1, me); return T.oneKnock; }
    const many = hit[1] > 5, n = v.fake && hit[1] >= 3 ? 2 : many ? 8 : hit[1];
    await knock(n, me);
    const beats = Array(n).fill(T.knock).join(" ");
    if (v.fake && hit[1] >= 3) { Sound.scratch(); return T.halfKnock(beats); }
    if (many) return T.manyKnocks;
    return beats;
  }

  async function reply(v, text) {
    if (v.self) {
      await wait(900);
      if (saysThree(text)) return T.selfThree;
      return pick(keep.lines.length ? keep.lines : [T.selfOpen]);
    }
    if (v.id === "chimney") {
      await wait(900);
      return saysThree(text) ? T.chimneyShush : T.chimneyEcho(pick(keep.lines.length ? keep.lines : [text]));
    }
    // What decides who is who is always a ready line, so that the signs stay fair with AI too.
    const topic = topicOf(v, text), ruled = v.id === "grandma" || followOf(v, text) || v.tale && T.story.test(plain(text)) || v.witness && T.beside.test(plain(text)) || topic >= 0 && (v.facts[topic] || isWord(v, topic));
    if (!useAI || ruled) { await wait(500 + Math.random() * 600); return inside(readyReply(v, text)); }
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    const extra = [
      NIGHTS[g.night].carols ? T.aiCarols(v.sings) : "",
      v.rival ? T.aiRival(v.rival.the, v.fake) : "",
      g.events[g.n - 1].type === "return" ? T.aiReturned : "",
      indoors() ? T.aiInside : ""
    ].filter(Boolean).join("\n");
    try {
      const r = await ask(prompt(v, v.history, keep.lines.concat(g.said), extra), { cache: false, modelTier: "default", signal: stop.signal });
      const out = r.text.trim().replace(T.aiPrefix, "").replace(/^[«“"]|[»”"]$/g, "");
      // The rule of the game must hold even if the AI forgets it.
      if (!out || ((v.fake || v.shaken) && saysThree(out)) || (!v.names && hasName(out))) return inside(readyReply(v, text));
      return out.slice(0, 320);
    } catch { return inside(readyReply(v, text)); }
    finally { clearTimeout(timer); }
  }

  async function question(text) {
    text = text.trim();
    if (!text || !g || g.busy || g.over || spent(current())) return;
    const me = run, v = current();
    g.busy = true; v.asked++; if (g.voice) g.voice--; controls(false);
    add(text, "me");
    v.history.push({ me: true, text });
    if (playerSaysThree(text) && !v.self) {
      Sound.gust();
      add(T.wordOut, "note");
      heat(-WORD_COST);
    } else heat(-FIRE_PER_QUESTION);
    if (g.over) return;
    // Her real name sends the false grandmother away, and the true one answers to it.
    if (v.id === "grandma" && hasName(text)) {
      Sound.gust(); add(T.nameCost, "note"); heat(-WORD_COST);
      if (g.over) return;
      if (!v.fake) {
        v.history.push({ text: T.soulName });
        await speak(T.soulName, v, me);
        if (me !== run || g.over) return;
        g.busy = false; chips(); controls(true);
        return;
      }
      await speak(T.nameHurts, v, me);
      if (me !== run) return;
      v.choice = "away"; Scene.unmasked = v;
      await vanish(v, me, false);
      if (me !== run || g.over) return;
      add(T.nameWorks, "note");
      await wait(1500);
      return me === run && !g.over && next(me);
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
      if (learned() && (followOf(v, text) || T.story.test(plain(text)))) note(v.tab || v.name, out);
      if (saysThree(out)) v.said = true;   // it counts even if they were asked something else since
      hint(v.said ? "said" : v.asked >= questions() ? "decide" : "more");
      // A small tell: after the last question the head leans, more often on a false one.
      if (v.leans && v.asked >= questions()) v.tilt = .12;
      await speak(out, v, me);
    }
    if (me !== run || g.over) return;
    g.said.push(text.slice(0, 80));
    if (spent(v)) add(v.asked < questions() ? T.noVoiceNow : T.silentNow, "note");
    g.busy = false; chips(); controls(true);
  }

  // One of n ways for a scare to go, never the same as the last time.
  function vary(key, n) {
    const last = heard.turns[key = "scare/" + key], i = pick([...Array(n).keys()].filter(x => x !== last));
    heard.turns[key] = i; remember();
    return i;
  }

  // Moves one number of the picture to a value, in small steps.
  async function glide(key, to, ms, me) {
    const from = Scene[key], n = Math.ceil(ms / 50);
    for (let i = 1; i <= n; i++) { if (me !== run) return; Scene[key] = from + (to - from) * i / n; await wait(50); }
  }

  // Sent away and found out. It has no reason to pretend any more, but it is still outside: a small smile behind
  // the glass, and it is gone. In one of three ways: the light goes and there are claws and a laugh, or it backs
  // off into the dark, or it smiles only in a flicker of light. Whoever fled from her name does not smile.
  // If it is about to come at the window it does not leave: it climbs to the roof, or the claws just stop.
  const lunges = () => g.night >= 2 && g.fire < 45 && keep.lunges < 2;
  // After the fourth night it often goes without a smile, so that the smile does not become a habit.
  async function vanish(v, me, smiles = true, stays = false) {
    if (smiles && !stays && g.night >= 4 && !chance(.4)) return slip(v, me);
    const way = !smiles ? 0 : stays ? (keep.lunges % 2 ? 2 : 3) : vary("away", 3);
    if (smiles) {
      if (way === 2) { Sound.hush(3); await glide("dim", 1, 250, me); await wait(700); }
      if (me !== run || g.over) return;
      Scene.leer = v; Scene.thaw = 1;   // the smile has to be seen through the ice too
      if (way === 2) { Scene.dim = .15; if (!prefs.calm) Scene.push = .6; await wait(450); Scene.dim = 1; }
      else {
        if (!prefs.calm) await glide("push", .6, 500, me);
        await wait(900);
      }
      if (me !== run || g.over) return;
    }
    if (way === 1) { v.goal = .55; for (let i = 0; i < 4; i++) { Sound.step(0); await wait(420); if (me !== run || g.over) return; } }
    if (way !== 2) await glide("dim", 1, way === 1 ? 700 : 250, me);
    Scene.visitor = null; Scene.leer = null; Scene.thaw = 0; Scene.push = 0;
    await wait(350);
    if (me !== run || g.over) return;
    if (way !== 1) { Sound.scratch(); Scene.shake = way === 2 ? 0 : .8; await wait(1300); }
    if (me !== run || g.over) return;
    if (smiles && way < 2) { Sound.laugh(true); await wait(1300); }
    if (me !== run || g.over) return;
    await glide("dim", 0, 500, me);
    if (smiles) add(T.claws[way], "note");
  }

  // The quiet way: a few steps back, and the dark closes.
  async function slip(v, me) {
    v.goal = .6;
    await wait(1100);
    if (me !== run || g.over) return;
    Sound.hush(3);
    await fadeOut(v, me);
    if (me !== run || g.over) return;
    Scene.visitor = null;
    await wait(1200);
    if (me !== run || g.over) return;
    add(turn("quiet", T.quiet), "note");
  }

  // The door is open to a false one, and milder scares were asked for: it only smiles.
  async function smile(v, me) {
    Scene.unmasked = Scene.leer = v; Scene.thaw = 1;
    await wait(1400);
  }

  const some = (from, to) => wait(from + Math.random() * (to - from));
  // The door is opening to a false one. What frightens is not the face but not knowing when: so nothing is shown that
  // says it is coming, everything goes quiet, and how long that lasts is never the same. In one of four ways, and never
  // the same twice running. None of it says anything that is not already decided.
  async function ambush(v, me, way) {
    const gone = () => me !== run || g.over;
    Scene.ready(v.id); Scene.victim = v.id;
    if (way === 0) return;   // the door is hardly open yet
    if (way !== 2) Sound.hush(12);
    await (way === 2 ? wait(900) : some(700, 2300));
    if (gone()) return;
    if (way === 1) {   // the light goes, and the eyes stay; then they are nearer
      Sound.gust(); await glide("black", .985, 110, me);
      await some(500, 900); if (gone()) return;
      Scene.glint = 1; await some(1300, 2600); if (gone()) return;
      Scene.glint = 0; await some(500, 1100); if (gone()) return;
      if (chance(.6)) { Scene.glint = 2; await wait(420); if (gone()) return; Scene.glint = 0; }
      Scene.black = 1;
      if (chance(.5)) Sound.breath(.5);
      await some(450, 2400);
    } else if (way === 2) {   // in it comes like anyone else, takes a chair by the fire, and the door is shut
      await comeIn(v, me);
      if (gone()) return;
      Scene.visitor = null; Scene.sham = v.id; Scene.ajar = 0; Sound.shut();
      await some(1700, 3400); if (gone()) return;
      Sound.hush(8); Scene.sham = null;   // the chair is empty
      await some(500, 1900);
    } else {   // a smile, far off in the doorway, for as long as a blink lasts
      Scene.unmasked = Scene.leer = v; Scene.thaw = 1;
      await wait(480); if (gone()) return;
      Scene.black = 1; await some(700, 2600);
    }
  }

  // A scare that does not kill, twice in a whole game at most, and only when the fire has sunk: that is what gives
  // it the courage. Footsteps go round the house and stop. All of it happens outside, behind the glass: the
  // kallikantzaros a little way off, then it throws itself at the window. The door shakes and holds, and it is gone.
  async function flash(me) {
    const roof = keep.lunges++ % 2 > 0;   // the second time it comes from above
    Scene.upside = roof;
    add(roof ? T.prowlRoof : T.prowl, "note");
    for (let i = 0; i < 8; i++) { Sound.step(roof ? 0 : Math.sin(i * .9)); await wait(430); if (me !== run || g.over) return; }
    Sound.hush(4);
    await wait(800 + Math.random() * 1200);
    if (me !== run || g.over) return;
    Scene.leer = null; Scene.thaw = 1;
    for (let i = 1; i <= 12; i++) { if (me !== run) return; Scene.lurk = i / 12; if (!prefs.calm) Scene.push = i / 12; await wait(50); }
    await wait(500 + Math.random() * 500);
    if (me !== run || g.over) return;
    Scene.lunge = .01;
    await wait(130);
    if (me !== run || g.over) return;
    Sound.knock(); Sound.slam(); Sound.bark(); Scene.shake = 2.5; Scene.palm = 1;
    if (prefs.buzz) navigator.vibrate?.(200);
    await wait(650);
    if (me !== run || g.over) return;
    Sound.scratch(); Scene.shake = 1;
    for (let i = 9; i >= 0; i--) { if (me !== run) return; Scene.lurk = i / 10; await wait(50); }
    Scene.lunge = 0;
    add(roof ? T.flashRoof : T.flash, "note");
    await wait(900);
    for (let i = 11; i >= 0; i--) { if (me !== run) return; Scene.push = Math.min(Scene.push, i / 12); Scene.palm = i / 12; await wait(50); }
    Scene.thaw = 0;
  }

  async function sieve() {
    if (!g || g.busy || g.over || g.sieved) return;
    // The sieve hangs on the door, so over the phone it is the one at the door who sees it.
    const me = run, v = g.events[g.n - 1].type === "phone" ? g.list[0] : current();
    g.busy = true; g.sieved = Scene.sieved = true; controls(false);
    add(T.sieveHang, "note");
    heat(-SIEVE_COST);
    if (g.over) return;
    await wait(900);
    if (me !== run) return;
    if (v.self) add(T.sieveSelf, "note");
    // A false one stops to count the holes, so no claws here: on the mute night the knocks come two by two.
    else if (NIGHTS[g.night].mute) { await knock(v.fake ? 2 : 1, me); if (v.fake) { await wait(300); await knock(2, me); } add(v.fake ? T.sieveMuteFake : T.sieveMuteHuman, "note"); }
    else if (v.fake) await speak(T.sieveFake, v, me);
    else await speak(v.id === "grandma" ? T.soulSieve : inside(T.sieveHuman), v, me);
    if (me !== run || g.over) return;
    g.busy = false; controls(true);
  }

  // Gone where they stand, without stepping back.
  async function fadeOut(v, me) {
    for (let i = 1; i <= 14; i++) { if (me !== run) return; v.faded = i / 14; await wait(50); }
  }

  // In through the open door, not back into the night.
  async function comeIn(v, me) {
    Scene.entering = v;
    for (let i = 1; i <= 24; i++) { if (me !== run) return; Scene.enter = i / 24; if (i % 7 === 1) Sound.step(0); await wait(65); }
    v.faded = 1; Scene.entering = null; Scene.enter = 0;
  }

  async function decide(open) {
    if (!g || g.busy || g.over || current().quiz?.length) return;
    const me = run, v = current(), e = g.events[g.n - 1];
    // Over the phone you can talk, but only the one at the door can be let in or sent away.
    const target = e.type === "phone" ? g.list[0] : v;
    Feedback.rec(`[${open ? "open" : "away"}] ${e.type} ${target.id} ${target.fake ? "fake" : "human"}`);
    g.busy = true; controls(false); hint();

    if (e.type === "inside") {
      v.choice = "out";
      // Seen from the fire: the door opens, they stand on the threshold, it shuts.
      Object.assign(Scene, { circle: null, visitor: v, near: 1, target: 1, unmasked: v.fake ? v : null, leer: v.fake ? v : null });
      Sound.creak(); Sound.putOut();
      await glide("ajar", 1, 900, me);
      await wait(1100);
      if (me !== run || g.over) return;
      if (v.fake) { await fadeOut(v, me); add(T.rightOut(v.name), "note"); }
      Scene.ajar = 0; Scene.leer = null; Sound.shut(); Scene.shake = .8;
      Scene.circle = g.list.map(x => x === v ? null : x); Scene.sel = null;   // one chair is empty now
      if (v.fake) { await wait(1800); return me === run && next(me); }
      g.frozen.push(v.id);
      await wait(900);
      await knock(2, me);
      if (me !== run || g.over) return;
      return die(T.wrongOut, T.wrongOutText(v.name), T.wrongOutMemory(acc(v)), "guest", g.list.find(x => x.fake));
    }
    if (e.type === "chimney") {
      if (open && v.wants) {
        g.handed = true; g.saved = g.saved.filter(id => id !== v.wants);
        v.choice = "open"; Sound.drag();
        add(T.gave(person(v.wants).name), "note");
      } else if (open) { v.choice = "open"; Sound.log(); Sound.drag(); add(T.gaveBook, "note"); g.handed = true; }
      else {
        v.choice = "away";
        await blowOut(me);
        if (me !== run || g.over) return;
      }
      await wait(1200);
      await glide("hang", 0, 700, me);
      await glide("hearth", 0, 900, me);
      $("scene").classList.remove("hearth");
      await wait(400);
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
    // At a pair, sending one away leaves the other at the door, still to be decided. Opening while both
    // stand there lets both in.
    const rest = e.type === "pair" ? g.list.filter(x => x !== target && !x.choice) : [];
    const waiting = open ? null : rest[0];
    const others = [];
    // While the other one of a pair is still at the door, nothing may tell who this one was: it would tell
    // who the other is. They leave without a sound, and the morning says who they were.
    // From here on the game gives this one away, so the face may do the same.
    if (target.fake && !waiting) Scene.unmasked = target;
    if (open) {
      const liar = target.fake ? target : rest[0]?.fake ? rest[0] : null, way = liar && !prefs.calm ? vary("open", e.type === "one" ? 4 : 2) : -1, till = way ? 20 : 7 + Math.floor(Math.random() * 9);
      if (way >= 0) Scene.ready(liar.id);
      Sound.creak();
      for (let i = 0; i <= till; i++) { if (me !== run) return; Scene.ajar = i / 20; await wait(45); }
      if (liar) { await (way < 0 ? smile(liar, me) : ambush(liar, me, way)); if (me !== run || g.over) return; }
      if (target.fake) return die(T.opened, T.openedText(target.the), T.openedMemory(acc(target)));
      if (liar) return die(T.opened, T.bothIn, T.bothInMemory);
      if (target.id === "grandma") {
        g.wood++; add(T.soulIn, "note"); heat(LOG_HEAT);
        await wait(1800);
        await fadeOut(target, me);
        if (me !== run) return;
        Scene.ajar = 0; Sound.shut();
        return next(me);
      }
      g.wood++; g.saved.push(target.id); g.entered.push(target.id); g.frozen = g.frozen.filter(id => id !== target.id);
      add(T.entered(target.name), "note");
      if (e.type === "phone") { add(T.lineWasFake, "note"); Sound.laugh(); }
      heat(0);
      await wait(900);
      await comeIn(target, me);
      if (me !== run) return;
      Scene.ajar = 0; Sound.shut();
    } else {
      // They stay a moment before fading, so that their face can be seen.
      await wait(1000);
      if (me !== run || g.over) return;
      if (waiting) await fadeOut(target, me);
      else if (!target.fake) { Scene.target = 0; if (target.id !== "grandma") for (let i = 0; i < 4; i++) { Sound.step(i / 4); await wait(450); } }
      if (me !== run || g.over) return;
      let back = false;
      if (waiting) {}
      else if (target.fake) { back = !waiting && lunges(); await vanish(target, me, true, back); if (me !== run || g.over) return; }
      else if (target.id === "grandma") { add(T.soulAway, "note"); heat(-FROZEN_COST); if (g.over) return; }
      else { add(T.steps, "note"); }
      if (e.type === "phone") add(target.fake ? T.lineWasReal(target.name) : T.hangUp, "note");
      if (!waiting && !target.fake && target.id !== "grandma") others.push(target);
      // With the pair decided, the cold takes the one who was sent away first, if they were human.
      if (!waiting && e.type === "pair") others.push(...g.list.filter(x => x !== target && x.choice === "away" && !x.fake));
      if (back) {
        await wait(900);
        await flash(me);
        if (me !== run || g.over) return;
      }
    }
    for (const x of others) {
      x.choice = x.choice || "away";
      // A real person at the other end of the phone is somewhere safe.
      if (!x.fake && x.id !== "grandma") {
        if (!g.frozen.includes(x.id)) g.frozen.push(x.id);
        g.saved = g.saved.filter(id => id !== x.id); g.lost = true;
        if (e.type !== "phone" || x === target) { heat(-FROZEN_COST); add(T.colder, "note"); }
        // Whoever knew them well will not forgive it tonight.
        const friend = BOND[x.id];
        if (fireside().includes(friend)) { g.hurt.push(friend); add(T.hurt(person(friend).the), "note"); }
      }
    }
    if (waiting) {
      await wait(600);
      if (me !== run || g.over) return;
      g.sel = g.list.indexOf(waiting);
      add(T.stillThere(waiting.name), "note");
      g.busy = false; tabs(); chips(); controls(true);
      return;
    }
    await wait(1700);
    if (me === run && !g.over) next(me);
  }

  // ---------- endings ----------
  function truths() {
    $("truths").replaceChildren(...g.met.filter(v => !v.self && v.id !== "chimney").map(v => {
      const li = document.createElement("li"), b = document.createElement("b");
      b.textContent = v.name + (v.tab ? ` (${v.tab.toLowerCase()})` : "") + ": ";
      const soul = v.id === "grandma" && !v.fake;
      const what = soul ? T.isSoul : v.fake ? T.isFake : T.isHuman;
      const did = soul && v.choice ? (v.choice === "open" ? T.didSoulIn : T.didSoulAway) : v.choice === "open" ? (v.fake ? T.didOpenFake : T.didSave)
        : v.choice === "out" ? (v.fake ? T.didOutFake : T.didOutHuman)
        : v.choice === "away" ? (v.fake ? T.didAwayFake : T.didAwayHuman)
        : "";
      const seen = v.wrong && !v.rival && !v.witness && v.tab !== T.phone ? T.noticed[v.detail] : "";
      const how = (v.fake && learned() && (v.caught ? T.gaveAway : T.wouldGive)[v.kind] || "") + seen;
      li.append(b, what + did + how);
      return li;
    }));
  }
  // The scene of an ending says when something happens in it, and is answered with a sound and a few words.
  const ENDING_SOUNDS = {
    keeper: { fire: () => Sound.log(), gather: () => { Sound.step(-.7); setTimeout(() => Sound.step(.7), 600); }, dawn: () => Sound.tune("dawn") },
    empty: { fire: () => Sound.crackle(), door: () => Sound.creak(), out: () => { Sound.gust(); Sound.tune("low"); } },
    grandma: { knock: () => [0, 550, 1100].forEach(ms => setTimeout(Sound.knock, ms)), door: () => Sound.creak(), inside: () => { Sound.log(); Sound.tune("warm"); } },
    chimney: { outside: () => Sound.gust(), turn: () => Sound.hush(2.4), comes: () => Sound.drag(), eyes: () => { Sound.breath(.3); Sound.tune("low"); } },
  };
  Scene.oncue = (kind, name) => {
    const at = Scene.cues[kind].findIndex(c => c[1] === name);
    $("endLine").textContent = T.endLines[kind][at] || "";
    ENDING_SOUNDS[kind]?.[name]?.();
  };
  function show(heading, text, echo, button, art) {
    $("endArt").hidden = !art;
    $("endLine").hidden = !art; $("endLine").textContent = "";
    $("end").classList.toggle("scene", !!art && !prefs.calm);
    if (art) Scene.art($("endArt"), art, [...new Set(g.saved)]);
    $("endTitle").textContent = heading; $("endText").textContent = text;
    $("echo").textContent = echo; $("again").textContent = button;
    Feedback.rec(`== ${heading} ==`);
    truths();
    Sound.mood(.3, 0);
    $("share").textContent = T.share; $("hint").hidden = true;
    $("notebook").hidden = $("pause").hidden = true;
    $("end").hidden = false; $("end").scrollTop = 0;
    $("again").focus({ preventScroll: true });
  }
  // See strike() in scene.js. The sound is cut off together with the picture, and the dark after it is silent.
  async function strike(me) {
    Sound.hush(6); Sound.scream();
    Object.assign(Scene, { scare: 1, struck: performance.now(), mirror: chance(.5), black: 0, glint: 0 });
    if (prefs.buzz) navigator.vibrate?.([400, 40, 500]);
    await wait(Scene.STRIKE + 1100);
  }
  // How a night is lost: the door was opened to one (see ambush and strike), the fire went out or was left
  // without people (darkness, something in the chimney, two eyes), or the false guest was kept in (its face).
  async function die(heading, text, memory, how = "beast", who) {
    if (g.over) return;
    const me = run;
    g.over = true; controls(false); struggling(false); $("wood").disabled = $("pause").hidden = true;
    if (!g.daily) { keep.death[g.night] = memory; store(); }
    document.activeElement?.blur();
    $("notebook").hidden = $("feedback").hidden = true;
    if (how === "dark") {
      Scene.fire = 0; $("fireBar").firstElementChild.style.width = "0%";
      Sound.hush(8);
      await glide("dim", 1, 1200, me);
      await wait(700);
      if (me !== run) return;
      Sound.drag();
      await wait(2600);
      if (me !== run) return;
      await glide("eyes", 1, 700, me);
      await wait(1500);
      if (me !== run) return;
      Scene.eyes = 0; Sound.scratch();
      await wait(1100);
    } else if (how === "cast") {
      Sound.gust(); Sound.hush(3);
      await wait(2200);
    } else if (how === "guest") {
      Sound.hush(12); Scene.ready(who.id); Scene.victim = who.id;
      await some(900, 2200);
      if (me !== run) return;
      Object.assign(Scene, { visitor: null, leer: who });
      if (prefs.calm) { Sound.laugh(); await wait(1800); }
      else { await wait(520); if (me !== run) return; Scene.black = 1; await some(600, 2400); if (me !== run) return; await strike(me); }
    } else if (prefs.calm) {
      Sound.hush(4); await wait(900);
      if (me !== run) return;
      Sound.scream(); await wait(1700);
    } else await strike(me);
    brag = T.bragDeath(g.night + 1);
    if (me === run && g.daily) return dailyEnd(heading, text);
    if (me === run) show(heading, text, "", T.again);
  }
  function commit() {
    keep.saved = g.saved; keep.frozen = g.frozen; keep.handed = g.handed; keep.wood = Math.min(MOST_LOGS, g.wood);
    if (keep.done.length) keep.pages = Math.min(T.hidden.length, (keep.pages || 0) + 1);
    keep.lines = keep.lines.concat(g.said).slice(-60);
    keep.notes = { night: g.night, lines: g.notes.slice(-12) };
    delete keep.death[g.night];
  }
  let brag = "";
  async function share() {
    Analytics.send("share");
    const text = `${brag} ${LINK}`, button = $("share");
    if (navigator.share) {
      try { return await navigator.share({ text }); } catch (e) { if (e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); button.textContent = T.copied; }
    catch { $("echo").textContent = text; }
  }
  // What is shared says how it went and nothing about who was who.
  function dailyEnd(heading, text) {
    const marks = g.events.map((_, i) => {
      const v = g.met[i];
      return !v?.choice ? "⬛" : (v.choice === "open") !== v.fake ? "✅" : "❌";
    }).join("");
    brag = T.dailyShare(g.daily.date, marks, Math.round(g.fire));
    show(heading, text, brag, T.toStart);
  }
  async function dawn(me) {
    // Refusing everyone is not a way through.
    if (g.humans && !g.welcomed) return die(...T.alone, "dark");
    g.over = $("pause").hidden = true; Object.assign(Scene, { visitor: null, second: null }); $("chips").replaceChildren(); $("tabs").hidden = true;
    add(T.rooster, "note");
    for (let i = 0; i <= 60; i++) { if (me !== run) return; Scene.dawn = i / 60; await wait(40); }
    if (g.daily) return dailyEnd(T.dailyDone, "");
    commit(); keep.night = g.night + 1; keep.top = reached(); keep.at[keep.night] = house(keep); store();
    Analytics.once(`dawn-${g.night + 1}`);
    // The best line to steal is a long one that the player wrote.
    const line = [...g.said].sort((a, b) => b.length - a.length)[0];
    brag = T.bragDawn(g.night + 1);
    show(T.nightOver(g.night + 1),
      MORNING[g.night] + (g.lost ? T.shape : ""),
      line ? T.echo(line) : "", T.nextNight);
  }
  function finale(open) {
    g.over = true;
    const saved = new Set(g.saved).size, frozen = g.frozen.length;
    const end = !open ? "chimney" : !frozen && !g.handed ? "grandma" : saved > frozen ? "keeper" : "empty";
    keep.done = [...new Set([...keep.done, end])];
    Analytics.once(`ending-${end}`);
    const found = keep.done.length;
    // Every night has been reached, so all of them stay open to choose.
    keep = { ...fresh(), done: keep.done, pages: keep.pages, top: NIGHTS.length - 1, at: keep.at }; store();
    brag = T.bragEnd(found);
    show(...T.endings[end], T.found(found), T.toStart, end);
  }

  // ---------- pause ----------
  function pause() {
    if (!g || g.over || paused) return;
    paused = new Promise(r => { unpause = r; });
    Scene.paused = true; Sound.pause(); Feedback.rec("[pause]");
    $("leave").textContent = T.leave;
    $("paused").hidden = false;
    $("resume").focus({ preventScroll: true });
  }
  function closePause() {
    paused = null; Scene.paused = false;
    $("paused").hidden = true;
  }
  function resume() {
    closePause(); unpause();
    Sound.start(); Feedback.rec("[resume]");
  }
  // Back to the title. The night is not saved, so it starts over next time.
  function abandon() {
    run++; g.over = true; calmScene();
    closePause(); Feedback.rec("[leave]");
    $("notebook").hidden = true;
    title();
  }
  function leave() {
    if ($("leave").textContent !== T.leaveSure) { $("leave").textContent = T.leaveSure; return; }
    abandon();
  }

  // ---------- how to play ----------
  function howto() {
    $("howto").hidden = false; $("howto").scrollTop = 0;
    $("howClose").focus({ preventScroll: true });
  }
  function closeHowto() {
    $("howto").hidden = true;
    $(paused ? "pausedHow" : "startHow").focus({ preventScroll: true });
  }

  // ---------- settings ----------
  let newer = false;   // a newer version than this one is on the server
  function updateRow(note) {
    $("update").textContent = newer ? T.updateFound : T.update;
    $("updateNote").textContent = [T.version(Feedback.VERSION), note].filter(Boolean).join(". ");
  }
  const updateReady = () => paused ? T.updateReadyNight : T.updateReady;
  function settings() {
    updateRow(newer && updateReady());
    langRow();
    wipeRow();
    $("settings").hidden = false; $("settings").scrollTop = 0;
    $("settingsClose").focus({ preventScroll: true });
  }
  // In the middle of a night the other language needs a second tap, because the night starts over.
  let other = null;   // the language that waits for it
  function langRow() {
    other = null; $("langNote").hidden = true;
  }
  function chooseLang(code) {
    setLang(code);
    try { localStorage.setItem(LANG_KEY, code); } catch {}
  }
  function switchLang(code) {
    if (code === T.code) return langRow();
    if (paused && other !== code) {
      other = code;
      $("langNote").textContent = LANG[code].T.langSure; $("langNote").hidden = false;
      return;
    }
    if (paused) abandon();
    chooseLang(code);
    title();
    langRow(); wipeRow(); updateRow(newer && updateReady());
  }
  // "Start over" keeps the endings that were found. This takes them too, and only from the title screen.
  function wipeRow() {
    $("wipe").hidden = !!paused || !keep.done.length;
    $("wipe").textContent = T.wipe; $("wipe").classList.remove("sure");
  }
  function wipe() {
    if ($("wipe").textContent !== T.wipeSure) { $("wipe").textContent = T.wipeSure; $("wipe").classList.add("sure"); return; }
    keep = fresh(); store(); title(); wipeRow();
    $("settingsClose").focus({ preventScroll: true });
  }
  function closeSettings() {
    $("settings").hidden = true;
    $(paused ? "pausedSettings" : "startSettings").focus({ preventScroll: true });
  }

  // ---------- moving progress to another phone ----------
  // The copy is one line of text, FOTA1:...: with the end marked, so that a cut one is noticed
  // and one pasted together with other words still works.
  let incoming = null;   // progress that was read and waits for the second tap
  function exportCode() {
    const bytes = new TextEncoder().encode(JSON.stringify(keep));
    return `FOTA1:${btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""))}:`;
  }
  // Returns the progress inside the text, or null. Only what the game knows is let through.
  function importCode(text) {
    try {
      const code = text.match(/FOTA1:([A-Za-z0-9+/=\s]+):/)[1].replace(/\s/g, "");
      const x = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code), c => c.charCodeAt(0))));
      if (!Number.isInteger(x.night) || x.night < 0 || x.night >= NIGHTS.length) return null;
      const known = (list, ids) => list.filter(id => ids.includes(id)).slice(0, 100);
      return {
        night: x.night, top: Number.isInteger(x.top) && x.top > x.night && x.top < NIGHTS.length ? x.top : x.night,
        at: Object.fromEntries(Object.entries(x.at || {}).filter(([n]) => NIGHTS[n]).map(([n, h]) => [n, { saved: known(h.saved, ALL()), frozen: known(h.frozen, ALL()), handed: h.handed === true, wood: Number.isInteger(h.wood) ? Math.min(MOST_LOGS, h.wood) : 2 }])),
        wood: Number.isInteger(x.wood) && x.wood >= 0 ? Math.min(MOST_LOGS, x.wood) : 2, perm: isOrder(x.perm) ? x.perm : null,
        pages: Number.isInteger(x.pages) && x.pages > 0 ? Math.min(T.hidden.length, x.pages) : 0,
        handed: x.handed === true, lunges: x.lunges > 0 ? 2 : 0, gone: x.gone > 0 ? 3 : 0,
        saved: known(x.saved, ALL()), frozen: known(x.frozen, ALL()), done: [...new Set(known(x.done, Object.keys(T.endings)))],
        lines: x.lines.filter(l => typeof l === "string").slice(-60).map(l => l.slice(0, 80)),
        notes: Number.isInteger(x.notes?.night) && Array.isArray(x.notes.lines) ? { night: x.notes.night, lines: x.notes.lines.filter(l => typeof l === "string").slice(-12).map(l => l.slice(0, 400)) } : null,
        death: Object.fromEntries(Object.entries(x.death).filter(([n, m]) => NIGHTS[n] && typeof m === "string").map(([n, m]) => [n, m.slice(0, 200)]))
      };
    } catch { return null; }
  }
  function forget(note = "") {
    incoming = null;
    $("importNote").textContent = note;
    $("importLoad").textContent = T.importCheck; $("importLoad").classList.remove("sure");
  }
  function backup() {
    $("backupNow").textContent = T.backupNow(keep.night + 1, keep.done.length);
    $("importCode").value = $("exportNote").textContent = "";
    forget();
    $("backup").hidden = false; $("backup").scrollTop = 0;
    $("backupClose").focus({ preventScroll: true });
  }
  function closeBackup() {
    $("backup").hidden = true;
    $("backupOpen").focus({ preventScroll: true });
  }
  function exportFile() {
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([exportCode()], { type: "text/plain" }));
    a.href = url; a.download = T.exportName; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    $("exportNote").textContent = T.exportSaved;
  }
  async function exportCopy() {
    try { await navigator.clipboard.writeText(exportCode()); $("exportNote").textContent = T.exportCopied; }
    catch { $("exportNote").textContent = T.exportManual; }
  }
  // The first tap reads the code and says what is in it, the second replaces the progress.
  function importLoad() {
    if (!incoming) {
      const found = importCode($("importCode").value);
      if (!found) return forget(T.importBad);
      incoming = found;
      $("importNote").textContent = T.importFound(found.night + 1, found.done.length) + (paused ? T.importNight : "");
      $("importLoad").textContent = T.importSure; $("importLoad").classList.add("sure");
      $("importLoad").scrollIntoView({ block: "nearest" });
      return;
    }
    keep = incoming; store();
    Feedback.rec("[import]");
    if (paused) abandon(); else title();
    backup();
    $("importNote").textContent = T.importDone;
  }
  async function importFile() {
    const file = $("importFile").files[0];
    $("importFile").value = "";   // so that the same file can be chosen again
    if (!file) return;
    forget();
    // A copy is a few KB. Anything much larger is some other file.
    $("importCode").value = file.size < 2e5 ? await file.text().catch(() => "") : "";
    importLoad();
  }

  // ---------- updates ----------
  // The version on the server is read out of feedback.js, where VERSION is written.
  async function update() {
    if (newer) return location.reload();
    $("update").disabled = true; updateRow(T.updateCheck);
    let note;
    try {
      const r = await fetch("feedback.js", { cache: "no-store" });
      const there = r.ok && (await r.text()).match(/VERSION = "([^"]+)"/)?.[1];
      if (!there) throw new Error("no version");
      newer = there !== Feedback.VERSION;
      note = newer ? updateReady() : T.updateNone;
    } catch { note = T.updateFailed; }
    $("update").disabled = false; updateRow(note);
  }

  // ---------- events ----------
  $("pause").onclick = pause;
  $("resume").onclick = resume;
  $("leave").onclick = leave;
  $("startSettings").onclick = $("pausedSettings").onclick = settings;
  $("settingsClose").onclick = closeSettings;
  $("startHow").onclick = $("pausedHow").onclick = howto;
  $("howClose").onclick = closeHowto;
  $("pick").onclick = nights;
  $("nightsClose").onclick = closeNights;
  $("backupOpen").onclick = backup;
  $("backupClose").onclick = closeBackup;
  $("exportFile").onclick = exportFile;
  $("exportCopy").onclick = exportCopy;
  $("importPick").onclick = () => $("importFile").click();
  $("importFile").onchange = importFile;
  $("importCode").oninput = () => forget();
  $("importLoad").onclick = importLoad;
  $("update").onclick = update;
  // Inside claude.ai the page is served whole and has no server of its own to ask.
  $("update").hidden = !!window.claude;
  // A call or another app must not cost the player the fire.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { pause(); Sound.pause(); }
    else if (!paused) Sound.resume();
  });
  // Closes whatever is on top, or pauses the night. False when there is nothing to step back from.
  function back() {
    if (!$("feedback").hidden) $("fbClose").click();
    else if (!$("howto").hidden) closeHowto();
    else if (!$("backup").hidden) closeBackup();
    else if (!$("nights").hidden) closeNights();
    else if (!$("settings").hidden) closeSettings();
    else if (paused) resume();
    else if (!g || g.over) return false;
    else if (!$("notebook").hidden) $("shut").click();
    else pause();
    return true;
  }
  addEventListener("keydown", e => { if (e.key === "Escape" && $("feedback").hidden) back(); });
  // The whole window of a computer. Not every browser allows it, and then the button is not there.
  const canFill = !!document.documentElement.requestFullscreen && document.fullscreenEnabled;
  const fill = () => { if (!canFill) return; (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); };
  $("full").hidden = !canFill || !matchMedia("(pointer:fine)").matches;
  $("full").onclick = fill;
  // A key for everything. They go by their place on the keyboard, so they work with Greek letters on as well.
  const KEYS = { KeyO: "open", KeyX: "away", KeyN: "book", KeyW: "wood", KeyK: "sieve", KeyB: "blow", KeyP: "pause" };
  const MENU = { KeyD: "daily", KeyH: ["startHow", "pausedHow"], KeyS: ["startSettings", "pausedSettings"] };
  const press = id => { const b = $(id); if (b && !b.disabled && b.getClientRects().length) { b.click(); return true; } };
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.matches("input:not([type=checkbox]):not([type=range]),textarea,select")) return;
    if (e.code === "KeyF") return fill();
    const sheet = [...document.querySelectorAll(".sheet")].find(x => !x.hidden);
    if (sheet) {
      if (e.code === "KeyN" && sheet.id === "notebook") press("shut");
      else if (e.code === "KeyP" && sheet.id === "paused") press("resume");
      else if (e.code === "Enter" && e.target === document.body) press({ start: "play", end: "again" }[sheet.id]);
      else if (MENU[e.code] && (sheet.id === "start" || sheet.id === "paused")) [MENU[e.code]].flat().some(press);
      return;
    }
    const digit = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (digit) $("chips").children[digit[2] - 1]?.click();
    else if (KEYS[e.code]) press(KEYS[e.code]);
    else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      const tabs = [...$("tabs").children];
      if ($("tabs").hidden || !tabs.length) return;
      const now = tabs.findIndex(t => t.getAttribute("aria-pressed") === "true" || t.getAttribute("aria-selected") === "true");
      tabs[(now + (e.code === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length].click();
    } else if (e.code === "Enter" && e.target === document.body && !$("line").disabled) { e.preventDefault(); $("line").focus(); }
  });
  // The phone's back button would leave the game. While there is something to step back from,
  // one extra history entry catches it. It is added after a tap, or browsers ignore it.
  let guarded = !!history.state?.guard;
  const guard = () => {
    const busy = (g && !g.over) || ["feedback", "howto", "backup", "settings", "nights"].some(id => !$(id).hidden);
    if (busy && !guarded) { history.pushState({ guard: true }, ""); guarded = true; }
  };
  addEventListener("click", guard);
  addEventListener("popstate", () => {
    guarded = false;
    if (back()) guard(); else history.back();
  });
  // ---------- installing on the phone ----------
  // Some browsers hand over their own install window. For the rest the button says where to look.
  let offer = null;
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  $("install").hidden = !!(installed || window.claude);
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); offer = e; $("installNote").hidden = true; });
  addEventListener("appinstalled", () => { $("install").hidden = $("installNote").hidden = true; });
  $("install").onclick = async () => {
    Feedback.rec("[install]");
    if (offer) { const o = offer; offer = null; o.prompt(); return; }
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    $("installNote").dataset.t = ios ? "installIos" : "installOther";
    $("installNote").textContent = T[$("installNote").dataset.t];
    $("installNote").hidden = false;
    $("installNote").scrollIntoView({ block: "nearest" });
  };
  for (const b of $("langs").children) b.onclick = () => { chooseLang(b.value); title(); };
  for (const b of $("langRow").querySelectorAll("button")) b.onclick = () => switchLang(b.value);
  $("wipe").onclick = wipe;
  $("play").onclick = () => begin();
  $("daily").onclick = () => begin(true);
  $("share").onclick = share;
  $("volume").value = prefs.volume * 100; $("calm").checked = prefs.calm; $("buzz").checked = prefs.buzz;
  $("buzzRow").hidden = !navigator.vibrate;
  $("privacy").hidden = !Analytics.on || !!window.claude;
  const textSize = () => document.documentElement.style.setProperty("--fs", prefs.text);
  $("textSize").value = prefs.text; textSize();
  $("opts").oninput = () => {
    prefs = { volume: $("volume").value / 100, calm: $("calm").checked, buzz: $("buzz").checked, text: +$("textSize").value };
    textSize();
    Sound.set(prefs.volume, prefs.calm);
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch {}
  };
  Sound.set(prefs.volume, prefs.calm);
  $("again").onclick = () => { if ($("again").textContent !== T.toStart) begin(); else title(); };
  $("restart").onclick = () => {
    if ($("restart").textContent !== T.restartSure) { $("restart").textContent = T.restartSure; return; }
    keep = { ...fresh(), done: keep.done, pages: keep.pages }; store(); title();
  };
  $("ask").onsubmit = e => {
    e.preventDefault();
    const raw = $("line").value, t = g && g.night >= 8 ? swallow(raw, /[\p{L}\p{N}]+/gu) : raw;
    if (!raw.trim() || !g || g.busy || g.over) return;
    if (current()?.quiz?.length) {
      const o = t !== raw ? theWord() : meant(raw);
      $("line").value = ""; $("line").placeholder = o ? T.answer : T.unclear;
      return o && answer(o);
    }
    if (!t.trim()) return;
    $("line").value = "";
    question(t);
  };
  const theWord = () => current().quiz[0].options.find(o => o.word);
  // From the ninth night the word slips away from the player as they type it.
  $("line").oninput = () => {
    if (!g || g.night < 8) return;
    // A word is taken once it is finished, so that a longer one (her name) is not cut while being typed.
    const next = swallow($("line").value, /[\p{L}\p{N}]+(?=[^\p{L}\p{N}])|\p{N}*3\p{N}*/gu);
    if (next !== $("line").value) {
      $("line").value = next;
      if (current()?.quiz?.length && theWord() && !g.busy) { $("line").value = ""; answer(theWord()); }
    }
  };
  $("sieve").onclick = sieve;
  $("blow").onclick = () => { if (g && !g.over && !paused) { Sound.crackle(); g.blown = true; heat(3); } };
  // By the fire, a tap on a face turns to them, like the tab with their name.
  $("view").onclick = e => {
    const i = Scene.seatAt?.(e.offsetX) ?? -1;
    if (i >= 0 && g && !g.busy && !g.over) $("tabs").children[i]?.click();
  };
  $("wood").onclick = () => {
    if (!g || g.over || !g.wood) return;
    g.wood--; Sound.log(); heat(LOG_HEAT);
    flare();
  };
  // From the fifth night the visitor shows whether they like the fire. A person never draws back from it.
  // If someone is in the middle of a sentence, it shows once they have finished, so that no log is wasted.
  async function flare() {
    const me = run, n = g.n;
    while (g.busy) { await wait(200); if (me !== run || g.over || g.n !== n) return; }
    const type = g.events[g.n - 1]?.type;
    if (!learned() || NIGHTS[g.night].frost || type === "chimney" || type === "self") return;
    const v = type === "phone" ? g.list[0] : current();
    if (!v?.drawn || v.flared || v.choice) return;
    v.flared = true;
    v.goal = { near: 1.16, back: .74, still: 1 }[v.drawn];   // the figure does what the words say
    const [out, by] = { near: [T.fireNear, T.hearthNear], back: [T.fireBack, T.hearthBack], still: [T.fireStill, T.hearthStill] }[v.drawn];
    add(indoors() ? by(v.the) : out, "note");
  }
  $("book").onclick = () => { if (g && !g.over) notebook(g.night); };
  $("shut").onclick = () => { $("notebook").hidden = true; };
  // What is decided at the door cannot be undone, so each needs a second tap.
  for (const [id, open] of [["open", true], ["away", false]]) {
    let timer;
    const calmDown = () => { clearTimeout(timer); $(id).classList.remove("sure"); if (g?.label) $(id).textContent = g.label[id]; };
    disarms.push(calmDown);
    $(id).onclick = () => {
      if ($(id).classList.contains("sure")) { calmDown(); decide(open); return; }
      const names = g.list.length > 1 && g.events[g.n - 1]?.type !== "phone" ? ` ${current().name}` : "";
      $(id).classList.add("sure"); $(id).textContent = T.sure(names);
      timer = setTimeout(calmDown, 6000);
    };
  }
  // The fire burns only while the player can act: not in the notebook, not while an answer is awaited.
  setInterval(() => {
    if (!g || g.over || paused || document.hidden || !$("notebook").hidden || !$("feedback").hidden) return;
    if (Math.random() < .5) Sound.crackle();
    think();
  }, 500);
  // The fire waits while the last words are being read. Then it sinks, and slowly faster for whoever takes long to
  // decide, up to twice as fast. With gentler scares it is slower and never hurries.
  let idle = 0, readUntil = 0;
  const attend = () => { idle = 0; };
  addEventListener("pointerdown", attend); $("line").addEventListener("input", attend);
  new MutationObserver(() => {
    const last = $("log").lastElementChild?.textContent.length || 0;
    readUntil = Date.now() + Math.min(6000, 800 + last * 45); idle = 0;
  }).observe($("log"), { childList: true, subtree: true, characterData: true });
  function think() {
    const type = g.events[g.n - 1]?.type, alone = g.busy || Date.now() < readUntil;
    if (!alone) {
      idle += .5;
      heat(-FIRE_PER_SECOND / 2 * (1 + .05 * Math.min(MOST_LOGS, new Set(g.saved).size)) * (prefs.calm ? .7 : 1 + Math.min(1, Math.max(0, idle - 10) / 20)));
      if (g.over) return;
      Sound.around();
      // Whoever is out there breathes while you think. Now and then everything goes quiet, and nothing happens.
      if (idle > 5 && idle % 6 === 0 && type !== "inside") Sound.breath();
      if (idle === 14 && !g.hushed && !prefs.calm) { g.hushed = true; Sound.hush(3); }
    }
    Sound.mood(g.fire / 100, Math.min(1, g.night / 22 + Math.max(0, 45 - g.fire) / 60 + Math.min(.35, idle / 60)));
  }
  title();
}
