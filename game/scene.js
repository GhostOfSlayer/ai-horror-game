// Draws the room, the visitor behind the glass of the door and the firelight on one canvas.
const Scene = (() => {
  const cv = document.getElementById("view"), c = cv.getContext("2d"), ctx = c;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const s = { fire: 1, visitor: null, second: null, frost: false, near: 0, target: 0, shake: 0, scare: 0, dawn: 0, ajar: 0, unmasked: null, lurk: 0, thaw: 0, leer: null, close: 0, lunge: 0, push: 0, palm: 0, dim: 0, eyes: 0, hearth: 0, hang: 0, reveal: 0, indoors: false, upside: false, mirror: false, entering: null, enter: 0, circle: null, sel: null };
  // The portraits, one for each neighbour and mood. Until one has loaded, the hooded shape stands in for it.
  const load = name => { const i = new Image(); i.src = `faces/${name}.webp`; return i; };
  const PEOPLE_FACES = ["stathis", "lenio", "vaso", "giorgis", "antonis", "marina", "fotis", "elpida", "grandma"];
  const faces = Object.fromEntries(PEOPLE_FACES.map(id => [id, { calm: load(`${id}-calm`), scared: load(`${id}-scared`), wrong: load(`${id}-wrong`), leer: load(`${id}-leer`), close: load(`${id}-close`) }]));
  const beast = load("kallikantzaros");
  // The room is a rendered picture at three hours: night, and dusk and morning for when the day breaks.
  // The places below are pixels of that picture.
  const photo = name => { const i = new Image(); i.src = `room-${name}.webp`; return i; };
  const HOURS = [photo("night"), photo("dusk"), photo("morning")];
  const DOOR = { x: 432, y: 216, w: 294, h: 458 }, FACE = { x: 530, y: 267 };
  // The glass of the two leaves. When two stand outside, the post between the leaves is out of the way.
  const PAIR = [-.09, .72];   // where two stand, in widths of the pane from a single face
  const GLASS = [[458, 251, 143, 275], [649, 251, 43, 275]], WIDE = [[458, 251, 234, 275]];
  let W = 0, H = 0, box, at = { k: 1, x: 0, y: 0 };
  // From a place in the picture to a place on the canvas.
  const place = (x, y, w, h) => ({ x: at.x + x * at.k, y: at.y + y * at.k, w: w * at.k, h: h * at.k });
  const panes = () => (s.second ? WIDE : GLASS).map(p => place(...p));
  const glazed = () => { c.beginPath(); for (const p of panes()) c.rect(p.x, p.y, p.w, p.h); };
  const flakes = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: .05 + Math.random() * .1, r: .6 + Math.random() * 1.5 }));
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function resize() {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    // The picture covers the canvas with the door in the middle, but never so large that the glass is cut.
    const k = Math.min(Math.max(H / 660, W / 1080), H / 520);
    const x = Math.min(0, Math.max(W - 1080 * k, W / 2 - 576 * k));
    at = { k, x: 1080 * k < W ? (W - 1080 * k) / 2 : x, y: Math.min(0, Math.max(H - 840 * k, H / 2 - 420 * k)) };
    box = place(DOOR.x, DOOR.y, DOOR.w, DOOR.h);
    // What the faces and the marks are measured against: its middle is where a face belongs.
    box.win = place(FACE.x - 71.5, FACE.y, 143, 223);
  }

  // The room at this hour.
  function room() {
    c.fillStyle = "#0b0605"; c.fillRect(0, 0, W, H);
    const d = s.dawn * 2;
    HOURS.forEach((img, i) => {
      const a = i ? Math.min(1, Math.max(0, d - i + 1)) : 1;
      if (!a || !img.complete || !img.naturalWidth) return;
      c.globalAlpha = a;
      c.drawImage(img, at.x, at.y, 1080 * at.k, 840 * at.k);
    });
    c.globalAlpha = 1;
  }

  // What is seen through the doorway once it is not only the glass that shows it: the view in the glass, made as
  // large as the doorway.
  function outside(alpha) {
    const d = s.dawn * 2;
    c.globalAlpha = alpha;
    c.fillStyle = "#07090b"; c.fillRect(box.x, box.y, box.w, box.h);
    HOURS.forEach((img, i) => {
      const a = i ? Math.min(1, Math.max(0, d - i + 1)) : 1;
      if (!a || !img.complete || !img.naturalWidth) return;
      c.globalAlpha = alpha * a;
      c.drawImage(img, 466, 255, 50, 268, box.x, box.y, box.w, box.h);
    });
    c.globalAlpha = 1;
  }

  // The door itself, cut out of the picture, with holes where the glass is.
  function door() {
    const img = HOURS[0];
    if (!img.complete || !img.naturalWidth) return;
    c.save();
    c.beginPath(); c.rect(box.x, box.y, box.w, box.h);
    for (const p of panes()) c.rect(p.x, p.y, p.w, p.h);
    c.clip("evenodd");
    room();
    c.restore();
  }

  function drawNight(t) {
    const w = box.win;
    c.save();
    c.beginPath(); c.rect(box.x, box.y, box.w, box.h); c.clip();
    // With the door shut the picture's own view stays. It gives way as the door swings, or for two.
    const open = s.second ? 1 : Math.min(1, s.ajar * 6);
    if (open) outside(open);
    if (s.visitor && s.near > .01) {
      // Whoever is coming in is drawn later, in front of the door.
      if (s.second) { if (s.entering !== s.visitor) figure(t, s.visitor, PAIR[0], .8); if (s.entering !== s.second) figure(t, s.second, PAIR[1], .8); }
      else if (s.entering !== s.visitor) {
        const v = s.visitor, shown = v.detail && !v.choice && s.near > .5 && !s.ajar && !(v.goal < 1);
        if (shown && v.detail === "shadow") shadow(v);
        figure(t, v, 0, 1);
        if (shown && v.detail === "hand") hand(v);
      }
    }
    if (s.lurk) watcher(t);
    c.fillStyle = "#eef4ef";
    for (const f of flakes) {
      const y = calm.matches ? f.y : (f.y + t * f.v) % 1, x = (f.x + (calm.matches ? 0 : Math.sin(t * .6 + f.y * 9) * .03) + 1) % 1;
      c.globalAlpha = .55;
      c.beginPath(); c.arc(box.x + x * box.w, box.y + y * box.h, f.r * .7, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
  }

  // Small things to notice at the window. Anyone may have them, and only on a false one can they be wrong:
  // a shadow with horns, or a palm left on the glass with one finger too many.
  // Someone standing behind them, in the narrow leaf. Everything that tells them apart stays within its width,
  // and a cold edge of light lifts it from the dark outside.
  function shadow(v) {
    const w = box.win, leaf = panes()[1] || box, x = leaf.x + leaf.w * .5, y = w.y + w.h * .4, u = leaf.w * .5;
    c.save();
    c.globalAlpha = Math.min(1, s.near * 1.2);
    c.shadowColor = "#b9dde4"; c.shadowBlur = u * .9;
    c.fillStyle = "#05080a";
    // Head, neck and shoulders in one outline, wider than the leaf further down.
    c.beginPath(); c.moveTo(x - u * 2, w.y + w.h * 1.2);
    c.bezierCurveTo(x - u * 1.9, y + u * 1.7, x - u * .5, y + u * 1.5, x - u * .34, y + u * .6);
    c.bezierCurveTo(x - u * .9, y + u * .1, x - u * .72, y - u * 1, x, y - u * 1);
    c.bezierCurveTo(x + u * .72, y - u * 1, x + u * .9, y + u * .1, x + u * .34, y + u * .6);
    c.bezierCurveTo(x + u * .5, y + u * 1.5, x + u * 1.9, y + u * 1.7, x + u * 2, w.y + w.h * 1.2);
    c.fill();
    // Horns, tall and curling in, well clear of the head.
    if (v.wrong) for (const m of [-1, 1]) {
      c.beginPath(); c.moveTo(x + m * u * .15, y - u * .82);
      c.bezierCurveTo(x + m * u * 1.05, y - u * 1.3, x + m * u * 1.05, y - u * 2.3, x + m * u * .25, y - u * 2.65);
      c.bezierCurveTo(x + m * u * .6, y - u * 2.1, x + m * u * .6, y - u * 1.55, x + m * u * .62, y - u * .66);
      c.fill();
    }
    c.restore();
  }
  const prints = {};
  function hand(v) {
    const w = box.win, n = v.wrong ? 5 : 4, u = w.h * .66;   // and a thumb; large enough to be counted on a phone
    if (!prints[n]) {
      const l = document.createElement("canvas"), g = l.getContext("2d"), r = rnd(11);
      l.width = l.height = 130;
      g.translate(60, 88); g.fillStyle = g.strokeStyle = "#dfe9e6"; g.lineCap = "round";
      g.beginPath(); g.moveTo(-21, -14); g.bezierCurveTo(-10, -22, 12, -22, 21, -13); g.bezierCurveTo(25, 6, 14, 27, 2, 27); g.bezierCurveTo(-14, 27, -25, 8, -21, -14); g.fill();
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1) - .5, long = 42 - Math.abs(k + .08) * 24;
        g.lineWidth = n > 4 ? 7.5 : 9.5;
        g.beginPath(); g.moveTo(k * 40, -24 + Math.abs(k) * 8); g.lineTo(k * 74, -26 - long); g.stroke();
      }
      g.lineWidth = 10; g.beginPath(); g.moveTo(25, 4); g.lineTo(45, -16); g.stroke();
      // Skin does not touch the glass everywhere.
      g.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 150; i++) { g.globalAlpha = .1 + r() * .35; g.beginPath(); g.arc((r() - .5) * 90, r() * 90 - 62, .6 + r() * 2.2, 0, 7); g.fill(); }
      // A dark edge, so that the fingers can be told from a pale face behind them.
      const edged = prints[n] = document.createElement("canvas"), e = edged.getContext("2d");
      edged.width = edged.height = 130; e.shadowColor = "#0a1012"; e.shadowBlur = 7; e.drawImage(l, 0, 0);
    }
    c.save();
    c.globalAlpha = .74 * Math.min(1, s.near * 1.2);
    c.translate(w.x + w.w * .32, w.y + w.h * .72); c.rotate(-.12);
    c.drawImage(prints[n], -u / 2, -u / 2, u, u);
    c.restore();
  }

  // The kallikantzaros outside, looking in. It only breathes, until it throws itself at the glass.
  function watcher(t) {
    if (!beast.complete || !beast.naturalWidth) return;
    const w = box.win, breath = calm.matches ? 0 : Math.sin(t * 2.2) * 2;
    const h = w.h * (1.5 + s.lunge * 1.5), bw = h * beast.naturalWidth / beast.naturalHeight;
    const x = w.x + w.w * .5 - bw * .51, y = w.y + w.h * .46 - h * .38 + breath;
    c.save();
    // Hanging from the roof by its feet.
    if (s.upside) { c.translate(w.x + w.w * .5, w.y + w.h * .46); c.rotate(Math.PI); c.translate(-w.x - w.w * .5, -w.y - w.h * .46); }
    c.globalAlpha = s.lurk;
    c.drawImage(beast, x, y, bw, h);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = s.lurk * .5;
    c.drawImage(beast, x, y, bw, h);
    c.restore();
  }

  // What it leaves on the glass: a palm, with claws. Drawn once, small, so that its edges melt into the ice.
  let mark = null;
  function palm() {
    const w = box.win, u = w.h * .72;
    if (!mark) {
      mark = document.createElement("canvas"); mark.width = mark.height = 80;
      const g = mark.getContext("2d"), r = rnd(5);
      g.translate(38, 54); g.fillStyle = g.strokeStyle = "#e6f1ee"; g.lineCap = "round";
      g.beginPath(); g.moveTo(-12, -8); g.bezierCurveTo(-6, -15, 7, -15, 12, -7); g.bezierCurveTo(14, 4, 8, 15, 1, 15); g.bezierCurveTo(-8, 15, -14, 5, -12, -8); g.fill();
      for (const [x, y, tx, ty] of [[-10, 2, -25, -9], [-9, -9, -17, -33], [-1, -12, -2, -40], [7, -11, 13, -35], [11, -6, 25, -24]]) {
        g.lineWidth = 5.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (tx - x) * .72, y + (ty - y) * .72); g.stroke();
        g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + (tx - x) * .7, y + (ty - y) * .7); g.lineTo(tx, ty); g.stroke();
      }
      // The skin does not touch the glass everywhere.
      g.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 90; i++) { g.globalAlpha = .2 + r() * .5; g.beginPath(); g.arc((r() - .5) * 56, r() * 56 - 40, .6 + r() * 2, 0, 7); g.fill(); }
    }
    c.save();
    c.globalAlpha = s.palm * .7;
    c.translate(w.x + w.w * (s.upside ? .22 : .7), w.y + w.h * (s.upside ? .7 : .55)); c.rotate(s.upside ? -.5 : .15);
    c.drawImage(mark, -u / 2, -u / 2, u, u);
    c.restore();
  }

  function frost() {
    for (const w of panes()) {
      const ice = c.createRadialGradient(w.x + w.w / 2, w.y + w.h / 2, 0, w.x + w.w / 2, w.y + w.h / 2, w.h * .6);
      ice.addColorStop(0, "#c9dcd6ee"); ice.addColorStop(1, "#eef6f2");
      c.fillStyle = ice; c.fillRect(w.x, w.y, w.w, w.h);
      // Ferns of ice creeping in from the edges.
      const r = rnd(9);
      c.save(); c.beginPath(); c.rect(w.x, w.y, w.w, w.h); c.clip();
      c.strokeStyle = "#ffffffb0"; c.lineWidth = 1; c.beginPath();
      for (let i = 0; i < 70; i++) {
        const side = i % 4, x = w.x + (side < 2 ? r() * w.w : side === 2 ? 0 : w.w), y = w.y + (side > 1 ? r() * w.h : side ? w.h : 0);
        const to = Math.atan2(w.y + w.h / 2 - y, w.x + w.w / 2 - x) + (r() - .5) * 1.6, long = 7 + r() * w.w * .22;
        c.moveTo(x, y); c.lineTo(x + Math.cos(to) * long, y + Math.sin(to) * long);
        for (const [m, at] of [[-1, .4], [1, .65]]) {
          const bx = x + Math.cos(to) * long * at, by = y + Math.sin(to) * long * at;
          c.moveTo(bx, by); c.lineTo(bx + Math.cos(to + m) * long * .35, by + Math.sin(to + m) * long * .35);
        }
      }
      c.stroke(); c.restore();
    }
  }

  // The mood never tells who is false: everyone is calm, and everyone looks afraid when the fire runs low or
  // when sent away. The wrong smile shows only once the game itself has given the false one away.
  const mood = v => s.leer === v ? "leer" : s.unmasked === v ? "wrong" : s.fire < .3 || v.choice === "away" || v.choice === "out" ? "scared" : "calm";

  // The long coat and boots under each portrait, as wide as its shoulders (a part of the picture's size).
  const WIDTH = { stathis: .298, lenio: .33, vaso: .355, giorgis: .35, antonis: .33, marina: .33, fotis: .33, elpida: .3, grandma: .312 };
  function body(id, S, floor) {
    const a = S * WIDTH[id], top = S * .1, shoulder = S * .34, hem = floor - box.h * .09, r = rnd(id.length * 97 + id.charCodeAt(0));
    if (hem <= S * .5) return;
    // Boots first, so the hem falls over them.
    c.fillStyle = "#120c0a";
    for (const m of [-1, 1]) {
      c.beginPath(); c.roundRect(m * a * .42 - a * .2, hem - 6, a * .4, floor - hem + 4, 5); c.fill();
      c.beginPath(); c.ellipse(m * a * .46, floor - 4, a * .28, 7, 0, 0, 7); c.fill();
    }
    const cloth = c.createLinearGradient(0, S * .47, 0, hem);
    cloth.addColorStop(0, "#0b0d0d"); cloth.addColorStop(1, "#1d1512");
    c.fillStyle = cloth;
    c.beginPath(); c.moveTo(-a * .96, shoulder); c.quadraticCurveTo(-a * .8, top, 0, top); c.quadraticCurveTo(a * .8, top, a * .96, shoulder);
    c.bezierCurveTo(a * .98, hem * .5, a * .84, hem * .65, a * 1.04, hem);
    c.quadraticCurveTo(a * .5, hem + 7, 0, hem - 2);
    c.quadraticCurveTo(-a * .5, hem + 7, -a * 1.04, hem);
    c.bezierCurveTo(-a * .84, hem * .65, -a * .98, hem * .5, -a * .96, shoulder);
    c.fill();
    // Folds, and the opening down the front.
    c.lineCap = "round";
    for (const [x, from, color, width] of [[-.6, .55, "#050606", 3], [.55, .6, "#050606", 3], [.04, .48, "#040505", 2], [-.3, .72, "#8a5a4030", 2], [.34, .68, "#8a5a4030", 2]]) {
      c.strokeStyle = color; c.lineWidth = width;
      c.beginPath(); c.moveTo(a * x * .7, hem * from); c.quadraticCurveTo(a * x * 1.05, hem * (from + 1) / 2, a * x * .95, hem - 2); c.stroke();
    }
    // Snow caught in the cloth, thicker near the ground.
    c.fillStyle = "#c9d2d266";
    for (let i = 0; i < 26; i++) {
      const y = hem - (hem - S * .5) * r() ** 2, x = (r() * 2 - 1) * a * .85;
      c.beginPath(); c.arc(x, y, .5 + r() * 1.1, 0, 7); c.fill();
    }
  }

  // Yourself, on the last night: hooded, wrapped to the nose in a red scarf, behind ice. The ice clears from
  // the eyes outwards with every question, so that who is outside is found out a little at a time.
  let shade = null, shown = -1;
  function own() {
    const img = faces.fotis.scared, k = Math.round(s.reveal * 40) / 40, door = Math.round(Math.min(1, s.ajar * 2) * 10) / 10;
    if (!img.complete || !img.naturalWidth) return null;
    if (shade && k + door * 10 === shown) return shade;
    const layer = () => { const l = document.createElement("canvas"); l.width = l.height = 360; return l; };
    shade ||= layer(); shown = k + door * 10;
    const g = shade.getContext("2d");
    g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, 360, 360);
    g.save(); g.translate(360, 0); g.scale(-1, 1); g.drawImage(img, 0, 0, 360, 360); g.restore();
    // The scarf.
    const wool = g.createLinearGradient(130, 0, 230, 0);
    wool.addColorStop(0, "#2a0b09"); wool.addColorStop(.4, "#6a2018"); wool.addColorStop(1, "#22090a");
    g.fillStyle = wool;
    g.beginPath(); g.moveTo(143, 146); g.quadraticCurveTo(180, 137, 217, 146); g.bezierCurveTo(226, 185, 232, 205, 222, 224);
    g.quadraticCurveTo(180, 240, 138, 224); g.bezierCurveTo(128, 205, 134, 185, 143, 146); g.fill();
    // Loose folds, none quite like the next, and the grain of the wool.
    g.save(); g.clip(); g.lineCap = "round";
    const w = rnd(17);
    for (const [y, dip] of [[164, 16], [190, 9], [207, 21]]) {
      g.strokeStyle = "#1c0605a0"; g.lineWidth = 5; g.beginPath(); g.moveTo(128, y - 9); g.bezierCurveTo(160, y + dip, 196, y + dip * .4, 232, y - 4); g.stroke();
      g.strokeStyle = "#a8473840"; g.lineWidth = 3; g.beginPath(); g.moveTo(132, y - 3); g.bezierCurveTo(162, y + dip + 5, 196, y + dip * .4 + 5, 228, y + 2); g.stroke();
    }
    for (let n = 0; n < 500; n++) { g.fillStyle = w() < .5 ? "#00000038" : "#d8a09028"; g.fillRect(128 + w() * 104, 138 + w() * 100, 2, 2); }
    g.restore();
    // The ice on the glass in front, with a hole around the eyes that grows.
    const ice = layer(), i = ice.getContext("2d"), r = rnd(31);
    i.fillStyle = `rgba(150,176,178,${.9 - k * .6})`; i.fillRect(0, 0, 360, 360);
    i.strokeStyle = "rgba(235,246,244,.38)"; i.lineWidth = 1;
    for (let n = 0; n < 150; n++) {
      const x = 90 + r() * 180, y = 50 + r() * 270, to = r() * 7, long = 5 + r() * 16;
      i.beginPath(); i.moveTo(x, y); i.lineTo(x + Math.cos(to) * long, y + Math.sin(to) * long);
      i.moveTo(x + Math.cos(to) * long * .5, y + Math.sin(to) * long * .5); i.lineTo(x + Math.cos(to + .9) * long * .8, y + Math.sin(to + .9) * long * .8); i.stroke();
    }
    i.globalCompositeOperation = "destination-out";
    const R = 26 + k * 105, hole = i.createRadialGradient(180, 126, R * .35, 180, 126, R);
    hole.addColorStop(0, "#000"); hole.addColorStop(1, "#0000");
    i.fillStyle = hole; i.fillRect(0, 0, 360, 360);
    // The ice is on the glass: an open door leaves it behind.
    g.globalCompositeOperation = "source-atop"; g.globalAlpha = 1 - door; g.drawImage(ice, 0, 0); g.globalAlpha = 1;
    return shade;
  }
  function breath(t, x, y, r) {
    const k = calm.matches ? .6 : .45 + Math.sin(t * 1.3) * .3, fog = c.createRadialGradient(x, y, 0, x, y, r);
    fog.addColorStop(0, `rgba(214,228,224,${k})`); fog.addColorStop(1, "rgba(214,228,224,0)");
    c.fillStyle = fog; c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // With the door open a portrait ends at the chest, and its lower edge sinks into the dark of the night outside.
  let cut = null;
  function sunk(img) {
    if (!cut) cut = document.createElement("canvas");
    const n = img.width;
    if (cut.width !== n) cut.width = cut.height = n;
    const g = cut.getContext("2d");
    g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, n, n); g.drawImage(img, 0, 0);
    const fade = g.createLinearGradient(0, n * .62, 0, n * .97);
    fade.addColorStop(0, "#000"); fade.addColorStop(1, "#0000");
    g.globalCompositeOperation = "destination-in"; g.fillStyle = fade; g.fillRect(0, 0, n, n);
    return cut;
  }

  function figure(t, v, dx, scale) {
    const w = box.win, k = s.near, move = calm.matches ? 0 : 1;
    v.at = (v.at || 1) + ((v.goal || 1) - (v.at || 1)) * .05;   // nearer to the fire, or further from it
    const size = v.at * w.h * (v.id === "lenio" ? .72 : 1) * (.55 + k * .45) * scale;
    const shiver = move * (v.shivers ? Math.sin(t * 34) * .7 : 0);
    c.save();
    c.globalAlpha = Math.min(1, k * 1.4) * (1 - (v.faded || 0));
    const u = size, img = v.self ? own() : faces[v.id]?.[mood(v)];
    if (v.self ? img : img?.complete && img.naturalWidth) {
      // Placed by the chin, so every head sits at the same height in the window.
      // The child is shorter than the rest, but close enough to the glass to be seen.
      const S = u * (v.id === "lenio" ? 1.95 : 1.75), chin = w.h * (v.id === "lenio" ? .76 : .72);
      c.translate(w.x + w.w * (.5 + dx) + shiver, w.y + chin);
      c.rotate(v.tilt || 0);
      const seen = s.ajar || s.entering === v ? sunk(img) : img;
      c.drawImage(seen, -S / 2, -S * .528, S, S);
      if (v.self) { c.globalAlpha *= .5; breath(t, 0, -S * .08, S * .07); c.restore(); return; }
      // Added once more, faintly: the light of the room on the face. Dark cloth stays dark.
      c.globalCompositeOperation = "lighter"; c.globalAlpha *= .35;
      c.drawImage(seen, -S / 2, -S * .528, S, S);
      c.restore();
      return;
    }
    // Until the portrait has loaded: a hooded shape.
    c.translate(w.x + w.w * (.5 + dx) + shiver, w.y + w.h * 1.04);
    c.fillStyle = "#0b0d0d";
    c.beginPath(); c.moveTo(-u * .52, u * .2); c.bezierCurveTo(-u * .5, -u * .35, -u * .25, -u * .42, 0, -u * .45);
    c.bezierCurveTo(u * .25, -u * .42, u * .5, -u * .35, u * .52, u * .2); c.fill();
    if (!s.ajar) c.fillRect(-u * .52, u * .19, u * 1.04, u * 2);
    c.translate(0, -u * .42); c.rotate(v.tilt || 0);
    c.fillStyle = "#0b0d0d";
    c.beginPath(); c.moveTo(-u * .25, u * .12); c.bezierCurveTo(-u * .34, -u * .3, -u * .14, -u * .5, 0, -u * .5);
    c.bezierCurveTo(u * .14, -u * .5, u * .34, -u * .3, u * .25, u * .12); c.fill();
    c.fillStyle = "#4b4038";
    c.beginPath(); c.ellipse(0, -u * .14, u * .145, u * .2, 0, 0, 7); c.fill();
    c.fillStyle = "#0b0d0de0";
    c.beginPath(); c.ellipse(0, -u * .27, u * .17, u * .17, 0, 0, 7); c.fill();
    c.fillStyle = "#d9cfc0";
    const blink = move && t % 4.3 < .12 ? .1 : 1;
    for (const x of [-.055, .055]) { c.beginPath(); c.ellipse(u * x, -u * .16, u * .016, u * .012 * blink, 0, 0, 7); c.fill(); }
    c.restore();
  }

  // The night inside: the three of them across the fire, each on a chair. Whoever has been put out leaves theirs empty.
  const seat = i => {
    const S = Math.min(H * .74, W * .6), gap = Math.min(W * .315, S * .64);
    return { x: W / 2 + (i - (s.circle.length - 1) / 2) * gap, chin: H * (i === 1 ? .47 : .53), S };
  };
  // A chair seen from the fire: two posts and the slats between them.
  function chair(c, x, top, S, floor, wood = "#1a0c08", slat = "#3a1c11") {
    const a = S * .3;
    c.fillStyle = wood;
    for (const m of [-1, 1]) { c.beginPath(); c.roundRect(x + m * a - a * .09, top - S * .1, a * .18, floor, 5); c.fill(); }
    c.fillStyle = slat;
    for (const y of [0, .17, .34]) { c.beginPath(); c.roundRect(x - a, top + S * y, a * 2, S * .07, 4); c.fill(); }
  }
  function fireside(t) {
    room();
    c.fillStyle = "#0b060599"; c.fillRect(0, 0, W, H);
    for (const i of [1, 0, 2]) {
      const v = s.circle[i], { x, chin, S } = seat(i), top = chin + S * .02;
      chair(c, x, top, S, H);
      const img = v && faces[v.id]?.[mood(v)];
      if (!img?.complete || !img.naturalWidth) continue;
      v.at = (v.at || 1) + (1 + ((v.goal || 1) - 1) * .6 - (v.at || 1)) * .05;
      const size = S * v.at * (v.id === "lenio" ? .9 : 1), lit = s.sel === v;
      const sway = calm.matches ? 0 : Math.sin(t * .9 + i * 2) * 1.2 + (v.shivers ? Math.sin(t * 34) * .5 : 0);
      c.save();
      c.translate(x + sway, chin + (v.id === "lenio" ? S * .06 : 0)); c.rotate(v.tilt || 0);
      body(v.id, size, H);
      c.drawImage(img, -size / 2, -size * .528, size, size);
      c.globalCompositeOperation = "lighter"; c.globalAlpha = lit ? .75 : .15;
      c.drawImage(img, -size / 2, -size * .528, size, size);
      c.restore();
    }
    if (s.dawn) { c.fillStyle = `rgba(246,214,196,${s.dawn * .22})`; c.fillRect(0, 0, W, H); }
  }
  // Which of the three was tapped.
  s.seatAt = x => s.circle ? s.circle.map((v, i) => [v ? Math.abs(seat(i).x - x) : 1e9, i]).sort((a, b) => a[0] - b[0])[0][1] : -1;

  // Someone who was let in walks over the threshold towards you, a little larger with each step, and is past.
  function comingIn(t) {
    const v = s.entering, k = s.enter, w = box.win, dx = s.second ? PAIR[v === s.second ? 1 : 0] : 0;
    const x = w.x + w.w * (.5 + dx), floor = box.y + box.h, big = 1 + k * .7;
    const bob = calm.matches ? 0 : Math.abs(Math.sin(k * Math.PI * 4)) * box.h * .015;
    c.save();
    c.translate(x + (w.x + w.w / 2 - x) * k, floor + k * box.h * .08 - bob); c.scale(big, big); c.translate(-x, -floor);
    v.faded = Math.max(0, (k - .65) / .35);
    figure(t, v, dx, s.second ? .8 : 1);
    c.restore();
  }

  // The kallikantzaros, rushing at the glass: it grows until its face fills the screen.
  function face(k, c, W, H) {
    c.fillStyle = "#050202"; c.fillRect(0, 0, W, H);
    if (!beast.complete || !beast.naturalWidth) return;
    // Where the face is in the picture, as parts of its width and height.
    const fx = .51, fy = .38, h = (W < H ? Math.max(W, H * .55) : Math.min(W, H * 1.2)) * (1.3 + k * 1.3), w = h * beast.naturalWidth / beast.naturalHeight;
    c.save();
    if (s.mirror) { c.translate(W, 0); c.scale(-1, 1); c.rotate(-.12); }
    c.drawImage(beast, W / 2 - w * fx, H * .5 - h * fy, w, h);
    c.restore();
  }

  // The fireplace of the picture, seen close: what speaks in the chimney hangs head down into it.
  // All places here are pixels of the picture, drawn under the same view as the room.
  function chimney(t) {
    const p = (x, y) => [at.x + x * at.k, at.y + y * at.k], k = at.k, move = calm.matches ? 0 : 1;
    if (s.hang > 0 && beast.complete && beast.naturalWidth) {
      const h = 470 * k, bw = h * beast.naturalWidth / beast.naturalHeight;
      const [x, y] = p(165 + move * Math.sin(t * 1.4) * 5, 300 + s.hang * 210);
      c.save();
      c.beginPath(); c.rect(...p(0, 374), 310 * k, 420 * k); c.clip();
      c.translate(x, y); c.rotate(Math.PI);
      c.drawImage(beast, -bw * .5, -h * .37, bw, h);
      c.globalCompositeOperation = "lighter"; c.globalAlpha = .25 + .45 * s.fire;
      c.drawImage(beast, -bw * .5, -h * .37, bw, h);
      // Its eyes, which keep their light when the fire loses its own.
      for (const m of [-1, 1]) {
        const ex = m * bw * .04, ey = -h * .006, glow = c.createRadialGradient(ex, ey, 0, ex, ey, h * .03);
        c.globalAlpha = 1; glow.addColorStop(0, "#ffb050cc"); glow.addColorStop(1, "#ff6a2000");
        c.fillStyle = glow; c.fillRect(ex - h * .04, ey - h * .04, h * .08, h * .08);
      }
      c.restore();
    }
    // The dark of the flue, which it comes out of.
    const flue = c.createLinearGradient(0, p(0, 374)[1], 0, p(0, 470)[1]);
    flue.addColorStop(0, `rgba(8,4,3,${s.hearth})`); flue.addColorStop(1, "rgba(8,4,3,0)");
    c.fillStyle = flue; c.fillRect(...p(0, 300), 300 * k, 170 * k);
    // Soot coming down the flue.
    c.save(); c.fillStyle = "#050302";
    for (let i = 0; i < 26; i++) {
      const f = flakes[i], [x, y] = p(20 + f.x * 270, 375 + ((f.y + move * t * f.v * 3) % 1) * 330);
      c.globalAlpha = .75 * s.hearth; c.beginPath(); c.arc(x, y, f.r * 2.4 * k, 0, 7); c.fill();
    }
    flames(t);
    c.restore();
  }
  // The flames over the logs, as high as the fire is strong. Painted very small and then stretched, which takes the
  // edge off them in every browser.
  let blaze = null;
  // Also used for the pictures of the endings, with their own canvas, view and strength.
  function flames(t, c = ctx, view = at, show = s.hearth, fire = s.fire) {
    const at = view, k = at.k, move = calm.matches ? 0 : 1, W0 = 64, H0 = 80;   // the small canvas: a quarter of 256 x 320 of the picture
    if (!blaze) { blaze = document.createElement("canvas"); blaze.width = W0; blaze.height = H0; }
    const g = blaze.getContext("2d");
    g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W0, H0);
    g.globalCompositeOperation = "lighter";
    // Red outside, orange within, almost white at the heart. Each tongue leans and leaps on its own.
    for (const [color, size, spread] of [["#c8300cd0", 1, 1], ["#ff7d1ad8", .7, .85], ["#ffd873e0", .42, .6]]) {
      for (let i = 0; i < 7; i++) {
        const side = (i - 3) / 3, flick = move * (Math.sin(t * (6.3 + i % 3 * 1.7) + i * 2.1) * .2 + Math.sin(t * 13.7 + i * 5) * .1);
        const tall = (8 + 62 * fire) * size * (1 - Math.abs(side) * .5) * (1 + flick), wide = 8 * (size * .5 + .5);
        const x = W0 / 2 + side * 21 * spread, y = H0 - 5 - Math.abs(side) * 4, sway = move * Math.sin(t * 3.4 + i * 1.3) * 5;
        g.fillStyle = color; g.beginPath(); g.moveTo(x - wide, y);
        g.bezierCurveTo(x - wide, y - tall * .45, x + sway * .3 - 1, y - tall * .55, x + sway, y - tall);
        g.bezierCurveTo(x + sway * .2 + 3, y - tall * .5, x + wide, y - tall * .4, x + wide, y);
        g.quadraticCurveTo(x, y + 5, x - wide, y); g.fill();
      }
    }
    // Sparks going up.
    g.fillStyle = "#ffd27a";
    for (let i = 0; i < 9; i++) {
      const up = (t * move * (.45 + i % 4 * .12) + i * .31) % 1;
      g.globalAlpha = (1 - up) * Math.min(1, fire * 1.5);
      g.fillRect(W0 / 2 + Math.sin(i * 7 + t * move * 2) * (8 + up * 18), H0 - 20 - up * 56, 1, 1.6);
    }
    g.globalAlpha = 1;
    c.globalAlpha = show * Math.min(1, .35 + fire * 1.5) * (fire ? .9 : 0);
    c.drawImage(blaze, at.x + (150 - W0 * 2) * k, at.y + (748 - H0 * 4) * k, W0 * 4 * k, H0 * 4 * k);
  }

  // Where the eye is while it is turned to the fireplace: how much larger, and on which point of the canvas.
  function gaze() {
    const n = Math.max(1, Math.min(W / 380, H / 420) / at.k), cx = Math.max(170, W / (2 * at.k * n));   // never past the left edge of the picture
    const to = place(cx, 560, 0, 0);
    return { n: 1 + (n - 1) * s.hearth, x: W / 2 + (to.x - W / 2) * s.hearth, y: H / 2 + (to.y - H / 2) * s.hearth };
  }

  // The hearth of the picture lights the room from the left. As the fire sinks the dark closes in on it.
  function light(t) {
    const flick = calm.matches ? 0 : Math.sin(t * 9) * .02 + Math.sin(t * 23 + 1) * .015;
    const f = Math.max(0, Math.min(1, s.fire + (s.fire ? flick : 0)));
    const view = gaze(), from = place(95, 640, 0, 0);
    const h = { x: W / 2 + (from.x - view.x) * view.n, y: H / 2 + (from.y - view.y) * view.n }, dark = (1 - f) ** 1.6 * (1 - s.dawn * .6), R = Math.max(W, H) * (.35 + f);
    const g = c.createRadialGradient(h.x, h.y, 0, h.x, h.y, R);
    g.addColorStop(0, `rgba(10,3,3,${.93 * dark})`);
    g.addColorStop(.5, `rgba(10,3,3,${.8 * dark})`);
    g.addColorStop(1, `rgba(10,3,3,${Math.min(.95, .97 * dark + .06 * (1 - s.dawn))})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // Its warmth, which breathes with the flames.
    const glow = c.createRadialGradient(h.x, h.y, 0, h.x, h.y, R * .8);
    glow.addColorStop(0, `rgba(255,112,44,${Math.max(0, .3 * f + flick * 2 * f)})`); glow.addColorStop(1, "rgba(255,112,44,0)");
    c.save(); c.globalCompositeOperation = "lighter";
    c.fillStyle = glow; c.fillRect(0, 0, W, H);
    c.restore();
  }

  // The window is too small to read a face on a phone, so what matters comes out of it: the room goes dark
  // and the face grows from the glass until it fills the picture. The grin of whoever was found out, or else
  // the kallikantzaros watching.
  // In the dark of the chimney, when the fire is out.
  function eyes() {
    const d = Math.min(W, H) * .085, x0 = W / 2, y0 = H * .46;
    for (const m of [-1, 1]) {
      c.save();
      c.translate(x0 + m * d * 1.5, y0); c.rotate(m * -.22); c.globalAlpha = Math.min(1, s.eyes * 1.6);
      const glow = c.createRadialGradient(0, 0, 0, 0, 0, d * 1.6);
      glow.addColorStop(0, "#ff7a2a55"); glow.addColorStop(1, "#ff7a2a00");
      c.fillStyle = glow; c.fillRect(-d * 2, -d * 2, d * 4, d * 4);
      const open = d * .42 * s.eyes, iris = c.createRadialGradient(0, 0, d * .05, 0, 0, d * .7);
      iris.addColorStop(0, "#ffd98a"); iris.addColorStop(.6, "#ff8a2e"); iris.addColorStop(1, "#7a2408");
      c.beginPath(); c.moveTo(-d * .8, 0); c.quadraticCurveTo(0, -open * 2, d * .8, 0); c.quadraticCurveTo(0, open * 1.5, -d * .8, 0); c.clip();
      c.fillStyle = iris; c.fillRect(-d, -d, d * 2, d * 2);
      c.fillStyle = "#0a0302"; c.beginPath(); c.ellipse(0, 0, d * .22, d * .1, 0, 0, 7); c.fill();   // a goat's pupil
      c.restore();
    }
  }

  function closeUp(t, c, W, H) {
    const w = box.win, v = s.leer, img = v ? faces[v.id]?.close : beast;
    if (!img?.complete || !img.naturalWidth) return;
    const in1 = Math.min(1, s.close), k = in1 * in1 * (3 - 2 * in1) + Math.max(0, s.close - 1) * 1.6, mix = (a, b) => a + (b - a) * k;
    const move = calm.matches ? 0 : 1, breath = 1 + move * Math.sin(t * 2.2) * .012, jolt = move * s.shake * Math.sin(t * 90) * 6;
    c.fillStyle = `rgba(5,2,2,${Math.min(1, 1.05 * k)})`; c.fillRect(0, 0, W, H);
    c.save();
    c.globalAlpha = Math.min(1, s.close * 2.5);
    if (v) {
      // Starts where the small portrait's face is (see figure).
      const p = w.h * (v.id === "lenio" ? .72 * 1.95 : 1.75), chin = w.y + w.h * (v.id === "lenio" ? .76 : .72);
      // By the fire it starts from their chair.
      const place = s.indoors && s.circle?.includes(v) && seat(s.circle.indexOf(v));
      // It covers the screen: on a tall phone the sides of the picture are cut, on a wide one the top and bottom.
      const size = mix((place ? place.S : p) * .42, W < H ? Math.min(H, W * 1.85) : Math.min(W, H * 1.4)) * breath;
      c.drawImage(img, mix(place ? place.x : w.x + w.w / 2, W / 2) + jolt - size / 2, mix(place ? place.chin - place.S * .128 : s.indoors ? H * .6 : chin - p * .128, H * .48) - size / 2, size, size);
    } else {
      const h = mix(w.h * 2.1, Math.min(H * 2.1, W * 2.4)) * breath, bw = h * img.naturalWidth / img.naturalHeight;
      const x = mix(w.x + w.w / 2, W / 2) - bw * .51, y = mix(w.y + w.h * .46, H * .46) - h * .38;
      c.drawImage(img, x, y, bw, h);
      c.globalCompositeOperation = "lighter"; c.globalAlpha *= .4;
      c.drawImage(img, x, y, bw, h);
    }
    c.restore();
  }

  // A second canvas over everything, text and buttons too, for what comes right up to the player. The game never
  // calls for either when the player has asked for milder scares.
  const over = document.getElementById("over"), o = over.getContext("2d");
  function overlay(t) {
    const on = s.scare || s.close;
    over.hidden = !on;
    if (!on) return;
    const r = over.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (over.width !== w || over.height !== h) { over.width = w; over.height = h; }
    o.setTransform(d, 0, 0, d, 0, 0); o.clearRect(0, 0, r.width, r.height);
    if (s.scare) face(s.scare, o, r.width, r.height); else closeUp(t, o, r.width, r.height);
  }

  // The picture of an ending, put together from what the game already has: the room, the portraits, the fire.
  s.art = (cv, kind, saved) => {
    const c = cv.getContext("2d"), W = cv.width = 640, H = cv.height = 400;
    const ready = i => i.complete && i.naturalWidth;
    // A part of the picture of the room, as wide as the canvas.
    const crop = (x, y, w) => {
      const k = W / w, view = { x: -x * k, y: -y * k, k };
      c.fillStyle = "#0b0605"; c.fillRect(0, 0, W, H);
      if (ready(HOURS[0])) c.drawImage(HOURS[0], view.x, view.y, 1080 * k, 840 * k);
      return view;
    };
    const shade = a => { c.fillStyle = `rgba(8,4,3,${a})`; c.fillRect(0, 0, W, H); };
    if (kind === "keeper" || kind === "empty") {
      const view = crop(0, 270, 912), full = kind === "keeper";
      shade(full ? .1 : .3);
      flames(1.7, c, view, 1, full ? .85 : .2);
      // Those who were saved, or the chairs they would have sat in.
      const who = full ? saved.filter(id => faces[id]).slice(0, 6) : [null, null, null];
      const step = Math.min(150, 390 / who.length), S = Math.min(215, step * 1.75);
      who.forEach((id, i) => {
        const x = 445 + (i - (who.length - 1) / 2) * step, chin = full ? 232 + (i % 2) * 26 : 215 + (i === 1 ? 0 : 18), size = id === "lenio" ? S * .88 : S;
        chair(c, x, chin + S * .08, full ? S : 190, H, full ? undefined : "#4a2616", full ? undefined : "#7a4526");
        if (id && ready(faces[id].calm)) c.drawImage(sunk(faces[id].calm), x - size / 2, chin - size * .528 + (id === "lenio" ? S * .08 : 0), size, size);
      });
    } else if (kind === "chimney") {
      const view = crop(0, 290, 576), k = view.k;
      shade(.2);
      if (ready(beast)) {
        const h = 440 * k, bw = h * beast.naturalWidth / beast.naturalHeight;
        c.save(); c.beginPath(); c.rect(0, view.y + 374 * k, 330 * k, H); c.clip();
        c.translate(view.x + 170 * k, view.y + 520 * k); c.rotate(Math.PI);
        c.drawImage(beast, -bw / 2, -h * .37, bw, h);
        c.restore();
      }
      flames(1.7, c, view, .8, .55);
    } else {
      // Yourself, on the other side of the glass.
      const view = crop(283, 216, 584), k = view.k;
      shade(.25);
      const was = [s.reveal, s.ajar];
      Object.assign(s, { reveal: .8, ajar: 0 });
      const me = own();
      [s.reveal, s.ajar] = was; shown = -1;
      const pane = [view.x + 458 * k, view.y + 251 * k, 143 * k, 275 * k];
      c.save(); c.beginPath(); c.rect(...pane); c.clip();
      if (me) {
        const size = pane[3] * 1.3;
        c.drawImage(me, pane[0] + pane[2] / 2 - size / 2, pane[1] + pane[3] * .42 - size * .36, size, size);
      }
      c.fillStyle = "#eef4ef"; c.globalAlpha = .55;
      for (const f of flakes) { c.beginPath(); c.arc(pane[0] + f.x * pane[2], pane[1] + f.y * pane[3], f.r, 0, 7); c.fill(); }
      c.restore();
    }
    const edge = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .62);
    edge.addColorStop(0, "rgba(8,3,3,0)"); edge.addColorStop(1, "rgba(8,3,3,.85)");
    c.fillStyle = edge; c.fillRect(0, 0, W, H);
  };

  let last = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!W || document.hidden || s.paused) return;
    const t = ms / 1000, dt = Math.min(.05, t - last); last = t;
    s.near += (s.target - s.near) * Math.min(1, dt * 1.6);
    s.shake *= Math.exp(-dt * 11);
    if (s.scare) {
      s.scare = Math.min(1, s.scare + dt * (calm.matches ? 9 : 4.5));
      overlay(t); return;
    }
    if (s.lunge) s.lunge = Math.min(1, s.lunge + dt * (calm.matches ? 12 : 7));
    if (s.circle) {
      fireside(t); light(t); veil(t); overlay(t);
      return;
    }
    // The eye goes to the window, with the frame still around it: whatever is there is outside.
    const w = box.win, near = 1 + s.push * Math.max(.4, Math.min(1.4, W / w.w / 1.5 - 1));
    c.save();
    c.translate(W / 2 + (w.x + w.w / 2 - W / 2) * (1 - s.push), w.y + w.h / 2 + (H * .47 - w.y - w.h / 2) * s.push);
    c.scale(near, near); c.translate(-w.x - w.w / 2, -w.y - w.h / 2);
    if (s.hearth) { const view = gaze(); c.translate(W / 2, H / 2); c.scale(view.n, view.n); c.translate(-view.x, -view.y); }
    room();
    drawNight(t);
    if (s.palm) palm();
    const j = calm.matches ? 0 : s.shake * Math.sin(t * 90) * 4;
    // An opening door swings on its left hinge.
    c.save();
    c.translate(box.x + j, 0); c.scale(1 - s.ajar * .72, 1); c.translate(-box.x, 0);
    // The ice is on the glass, so it swings with the door. It clears a little when there is something to see.
    if (s.frost) { c.globalAlpha = 1 - s.thaw * .75; frost(); c.globalAlpha = 1; }
    // The night's shade on whoever is behind the glass.
    c.fillStyle = `rgba(20,30,50,${.14 * (1 - s.dawn)})`; glazed(); c.fill();
    door();
    c.restore();
    if (s.hearth) chimney(t);
    if (s.entering) comingIn(t);
    c.restore();
    light(t); veil(t); overlay(t);
  }
  // What is laid over the scene.
  function veil(t) {
    if (s.dim) { c.fillStyle = `rgba(4,2,2,${s.dim})`; c.fillRect(0, 0, W, H); }
    if (s.eyes) eyes();
  }

  new ResizeObserver(resize).observe(cv);
  resize();
  requestAnimationFrame(frame);
  return s;
})();
