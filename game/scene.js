// Draws the door, the window, the visitor and the firelight on one canvas.
const Scene = (() => {
  const cv = document.getElementById("view"), c = cv.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const s = { fire: 1, visitor: null, second: null, frost: false, near: 0, target: 0, shake: 0, scare: 0, dawn: 0, ajar: 0, unmasked: null, lurk: 0, thaw: 0, leer: null, close: 0, lunge: 0, push: 0, palm: 0, dim: 0, eyes: 0, indoors: false, upside: false, mirror: false, entering: null, enter: 0, circle: null, sel: null };
  // The portraits, one for each neighbour and mood. Until one has loaded, the hooded shape stands in for it.
  const load = name => { const i = new Image(); i.src = `faces/${name}.webp`; return i; };
  const PEOPLE_FACES = ["stathis", "lenio", "vaso", "giorgis", "antonis", "marina", "fotis", "elpida", "grandma"];
  const faces = Object.fromEntries(PEOPLE_FACES.map(id => [id, { calm: load(`${id}-calm`), scared: load(`${id}-scared`), wrong: load(`${id}-wrong`), leer: load(`${id}-leer`), close: load(`${id}-close`) }]));
  const beast = load("kallikantzaros");
  let W = 0, H = 0, wall, room, door, box;
  const flakes = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: .05 + Math.random() * .1, r: .6 + Math.random() * 1.5 }));
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function layer(draw) {
    const l = document.createElement("canvas");
    l.width = cv.width; l.height = cv.height;
    const g = l.getContext("2d");
    g.scale(cv.width / W, cv.height / H);
    draw(g);
    return l;
  }

  function resize() {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    const h = H * .93, w = Math.min(h * .72, W * .7);
    box = { x: (W - w) / 2, y: H * .07, w, h };
    box.win = { x: box.x + w * .27, y: box.y + h * .13, w: w * .46, h: h * .36 };
    wall = layer(drawWall);
    room = layer(g => { drawWall(g); drawFrame(g); });
    door = layer(drawDoor);
  }

  function drawWall(g) {
    const r = rnd(77);
    g.fillStyle = "#2a1512"; g.fillRect(0, 0, W, H);
    const rows = 9, rh = H / rows;
    for (let y = 0; y < rows; y++) {
      let x = -r() * 50;
      while (x < W) {
        const w = 42 + r() * 56, tone = 38 + r() * 26;
        g.fillStyle = `rgb(${tone + 34},${tone + 6},${tone - 4})`;
        g.beginPath(); g.roundRect(x + 2, y * rh + 2, w - 4, rh - 4, 9); g.fill();
        g.fillStyle = "#0004";
        g.beginPath(); g.roundRect(x + 2, y * rh + rh * .62, w - 4, rh * .38 - 2, 9); g.fill();
        x += w;
      }
    }
  }

  function drawFrame(g) {
    // Door frame, with the hole left open for the night outside.
    const b = box, f = b.w * .09;
    g.fillStyle = "#1c0c08"; g.fillRect(b.x - f, b.y - f, b.w + f * 2, H);
    g.fillStyle = "#4a2618"; g.fillRect(b.x - f, b.y - f, f * .8, H); g.fillRect(b.x + b.w + f * .2, b.y - f, f * .8, H);
    g.fillStyle = "#5c3120"; g.fillRect(b.x - f * 1.4, b.y - f * 1.2, b.w + f * 2.8, f);
    g.clearRect(b.x, b.y, b.w, b.h + H * .1);
  }

  function drawDoor(g) {
    const b = box, w = b.win, r = rnd(31), n = 5, pw = b.w / n;
    for (let i = 0; i < n; i++) {
      const x = b.x + i * pw, t = r() * 14;
      g.fillStyle = `rgb(${104 + t},${54 + t * .6},${34 + t * .4})`; g.fillRect(x, b.y, pw, b.h + H * .1);
      g.fillStyle = "#1c0b07"; g.fillRect(x + pw - 2, b.y, 2.5, b.h + H * .1);
      g.fillStyle = "#ffb07a22"; g.fillRect(x, b.y, 1.5, b.h + H * .1);
      g.strokeStyle = "#2c120b66"; g.lineWidth = 1;
      for (let k = 0; k < 7; k++) {
        const gx = x + 4 + r() * (pw - 8), gy = b.y + r() * b.h;
        g.beginPath(); g.moveTo(gx, gy); g.bezierCurveTo(gx + 3, gy + 20, gx - 3, gy + 40, gx + 1, gy + 50 + r() * 50); g.stroke();
      }
    }
    for (const y of [b.y + b.h * .06, b.y + b.h * .62]) {
      g.fillStyle = "#170d0c"; g.fillRect(b.x, y, b.w * .9, b.h * .045);
      g.beginPath(); g.arc(b.x + b.w * .9, y + b.h * .0225, b.h * .04, 0, 7); g.fill();
      g.fillStyle = "#6b4a3f"; g.fillRect(b.x, y, b.w * .9, 1.5);
      for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(b.x + b.w * (.08 + k * .19), y + b.h * .022, 2.6, 0, 7); g.fill(); }
    }
    // Ring handle
    g.strokeStyle = "#120908"; g.lineWidth = 6;
    g.beginPath(); g.arc(b.x + b.w * .86, b.y + b.h * .56, b.w * .055, 0, 7); g.stroke();
    g.strokeStyle = "#8b6352"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(b.x + b.w * .86, b.y + b.h * .56, b.w * .055, 3.4, 5.4); g.stroke();
    // Window frame, then cut the panes
    const p = b.w * .035;
    g.fillStyle = "#2b130c"; g.fillRect(w.x - p, w.y - p, w.w + p * 2, w.h + p * 2);
    g.fillStyle = "#8a4c2f"; g.fillRect(w.x - p, w.y - p, w.w + p * 2, 2);
    g.clearRect(w.x, w.y, w.w, w.h);
    g.fillStyle = "#2b130c";
    g.fillRect(w.x, w.y + w.h * .8, w.w, 6);   // one low bar, so the faces can be read
  }

  function drawNight(t) {
    const b = box, w = b.win;
    const sky = c.createLinearGradient(0, b.y, 0, b.y + b.h);
    const mix = (n, d) => n.map((v, i) => Math.round(v + (d[i] - v) * s.dawn));
    sky.addColorStop(0, `rgb(${mix([38, 58, 58], [214, 170, 160])})`);
    sky.addColorStop(.6, `rgb(${mix([128, 152, 143], [246, 224, 208])})`);
    c.fillStyle = sky; c.fillRect(b.x, b.y, b.w, b.h + H * .1);
    c.fillStyle = `rgb(${mix([30, 44, 43], [130, 116, 118])})`;
    for (const [x, h] of [[.1, .3], [.3, .2], [.72, .24], [.94, .33]]) {
      const px = w.x + w.w * x, base = w.y + w.h * 1.05;
      c.beginPath(); c.moveTo(px, base - b.h * h); c.lineTo(px + b.w * .1, base); c.lineTo(px - b.w * .1, base); c.fill();
    }
    if (s.visitor && s.near > .01) {
      // Whoever is coming in is drawn later, in front of the door.
      if (s.second) { if (s.entering !== s.visitor) figure(t, s.visitor, -.23, .8); if (s.entering !== s.second) figure(t, s.second, .23, .8); }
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
      c.globalAlpha = .8;
      c.beginPath(); c.arc(b.x + x * b.w, b.y + y * b.h, f.r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }

  // Small things to notice at the window. Anyone may have them, and only on a false one can they be wrong:
  // a shadow with horns, or a palm left on the glass with one finger too many.
  function shadow(v) {
    const w = box.win, x = w.x + w.w * .8, y = w.y + w.h * .34, u = w.h * .18;
    c.save();
    c.globalAlpha = Math.min(1, s.near * 1.2); c.fillStyle = c.strokeStyle = "#1c2524"; c.lineCap = "round";
    c.beginPath(); c.ellipse(x, y, u * .62, u * .8, .08, 0, 7); c.fill();
    c.beginPath(); c.moveTo(x - u * 1.7, w.y + w.h); c.bezierCurveTo(x - u * 1.6, y + u * 1.1, x - u * .6, y + u * .9, x, y + u * .5);
    c.bezierCurveTo(x + u * .6, y + u * .9, x + u * 1.6, y + u * 1.1, x + u * 1.7, w.y + w.h); c.fill();
    if (v.wrong) for (const m of [-1, 1]) {
      c.lineWidth = u * .2;
      c.beginPath(); c.moveTo(x + m * u * .34, y - u * .6); c.quadraticCurveTo(x + m * u * .85, y - u * .95, x + m * u * .62, y - u * 1.42); c.stroke();
    }
    c.restore();
  }
  const prints = {};
  function hand(v) {
    const w = box.win, n = v.wrong ? 5 : 4, u = w.h * .84;   // and a thumb; large enough to be counted on a phone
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
    c.translate(w.x + w.w * .37, w.y + w.h * .52); c.rotate(-.12);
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
    c.translate(w.x + w.w * (s.upside ? .18 : .66), w.y + w.h * (s.upside ? .55 : .42)); c.rotate(s.upside ? -.5 : .15);
    c.drawImage(mark, -u / 2, -u / 2, u, u);
    c.restore();
  }

  function frost() {
    const w = box.win;
    const ice = c.createRadialGradient(w.x + w.w / 2, w.y + w.h / 2, 0, w.x + w.w / 2, w.y + w.h / 2, w.h * .75);
    ice.addColorStop(0, "#c9dcd6ee"); ice.addColorStop(1, "#eef6f2");
    c.fillStyle = ice; c.fillRect(w.x, w.y, w.w, w.h);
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

  // Yourself, on the last night: a cap, a scarf and a coat, but the glass keeps the face.
  let shade = null;
  function own() {
    const img = faces.elpida.calm;
    if (shade || !img.complete || !img.naturalWidth) return shade;
    shade = document.createElement("canvas"); shade.width = shade.height = 90;   // small, so that it is blurred when drawn
    const g = shade.getContext("2d");
    g.drawImage(img, 0, 0, 90, 90);
    g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(7,9,10,.8)"; g.fillRect(0, 0, 90, 90);
    return shade;
  }
  function breath(t, x, y, r) {
    const k = calm.matches ? .6 : .45 + Math.sin(t * 1.3) * .3, fog = c.createRadialGradient(x, y, 0, x, y, r);
    fog.addColorStop(0, `rgba(214,228,224,${k})`); fog.addColorStop(1, "rgba(214,228,224,0)");
    c.fillStyle = fog; c.fillRect(x - r, y - r, r * 2, r * 2);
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
      // Seen when the door opens. The threshold is where the door ends.
      body(v.self ? "elpida" : v.id, S, box.y + box.h - w.y - chin);
      c.drawImage(img, -S / 2, -S * .528, S, S);
      if (v.self) { breath(t, 0, -S * .06, S * .17); c.restore(); return; }
      // Added once more, faintly: the light of the room on the face. Dark cloth stays dark.
      c.globalCompositeOperation = "lighter"; c.globalAlpha *= .35;
      c.drawImage(img, -S / 2, -S * .528, S, S);
      c.restore();
      return;
    }
    // Until the portrait has loaded: a hooded shape.
    c.translate(w.x + w.w * (.5 + dx) + shiver, w.y + w.h * 1.04);
    c.fillStyle = "#0b0d0d";
    c.beginPath(); c.moveTo(-u * .52, u * .2); c.bezierCurveTo(-u * .5, -u * .35, -u * .25, -u * .42, 0, -u * .45);
    c.bezierCurveTo(u * .25, -u * .42, u * .5, -u * .35, u * .52, u * .2); c.fill();
    // The coat below the window only shows when the door is open.
    c.fillRect(-u * .52, u * .19, u * 1.04, u * 2);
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
  function fireside(t) {
    c.drawImage(wall, 0, 0, W, H);
    for (const i of [1, 0, 2]) {
      const v = s.circle[i], { x, chin, S } = seat(i), a = S * .3, top = chin + S * .02;
      // The chair: two posts and the slats between them.
      c.fillStyle = "#1a0c08";
      for (const m of [-1, 1]) { c.beginPath(); c.roundRect(x + m * a - a * .09, top - S * .1, a * .18, H, 5); c.fill(); }
      c.fillStyle = "#3a1c11";
      for (const y of [0, .17, .34]) { c.beginPath(); c.roundRect(x - a, top + S * y, a * 2, S * .07, 4); c.fill(); }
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
    const v = s.entering, k = s.enter, w = box.win, dx = s.second ? (v === s.second ? .23 : -.23) : 0;
    const x = w.x + w.w * (.5 + dx), floor = box.y + box.h, big = 1 + k * .7;
    const bob = calm.matches ? 0 : Math.abs(Math.sin(k * Math.PI * 4)) * box.h * .015;
    c.save();
    c.translate(x + (w.x + w.w / 2 - x) * k, floor + k * box.h * .08 - bob); c.scale(big, big); c.translate(-x, -floor);
    v.faded = Math.max(0, (k - .65) / .35);
    figure(t, v, dx, s.second ? .8 : 1);
    c.restore();
  }

  // The kallikantzaros, rushing at the glass: it grows until its face fills the screen.
  function face(k) {
    c.fillStyle = "#050202"; c.fillRect(0, 0, W, H);
    if (!beast.complete || !beast.naturalWidth) return;
    // Where the face is in the picture, as parts of its width and height.
    const fx = .51, fy = .38, h = Math.min(W, H * 1.2) * (1.3 + k * 1.3), w = h * beast.naturalWidth / beast.naturalHeight;
    c.save();
    if (s.mirror) { c.translate(W, 0); c.scale(-1, 1); c.rotate(-.12); }
    c.drawImage(beast, W / 2 - w * fx, H * .5 - h * fy, w, h);
    c.restore();
  }

  function light(t) {
    const flick = calm.matches ? 0 : Math.sin(t * 9) * .02 + Math.sin(t * 23 + 1) * .015;
    const f = Math.max(.05, s.fire + flick), R = Math.max(W, H) * (.5 + f * .75);
    const g = c.createRadialGradient(W / 2, H * 1.12, H * .1, W / 2, H * 1.12, R);
    g.addColorStop(0, `rgba(255,112,44,${.34 * f})`);
    g.addColorStop(.45, `rgba(60,16,8,${.5 - f * .28})`);
    g.addColorStop(1, `rgba(12,4,4,${.94 - f * .3})`);
    c.globalAlpha = 1 - s.dawn * .6;
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
    // Flames licking up from the hearth at the bottom edge
    const n = Math.ceil(W / 26);
    for (const [color, hgt, off] of [["#a92a10", .3, 0], ["#ff6a2b", .2, 1.7], ["#ffc163", .1, 3.1]]) {
      c.fillStyle = color; c.beginPath(); c.moveTo(0, H);
      for (let i = 0; i <= n; i++) {
        const wob = calm.matches ? Math.sin(i * 2.1 + off) : Math.sin(t * (5 + i % 3) + i * 2.1 + off);
        const mid = 1 - Math.abs(i / n - .5) * .9;
        c.quadraticCurveTo((i - .5) * W / n, H, i * W / n, H - Math.min(H, 360) * hgt * f * mid * (.62 + wob * .38));
      }
      c.lineTo(W, H); c.fill();
    }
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

  function closeUp(t) {
    const w = box.win, v = s.leer, img = v ? faces[v.id]?.close : beast;
    if (!img?.complete || !img.naturalWidth) return;
    const in1 = Math.min(1, s.close), k = in1 * in1 * (3 - 2 * in1) + Math.max(0, s.close - 1) * 1.6, mix = (a, b) => a + (b - a) * k;
    const move = calm.matches ? 0 : 1, breath = 1 + move * Math.sin(t * 2.2) * .012, jolt = move * s.shake * Math.sin(t * 90) * 6;
    c.fillStyle = `rgba(5,2,2,${Math.min(1, .96 * k)})`; c.fillRect(0, 0, W, H);
    c.save();
    c.globalAlpha = Math.min(1, s.close * 2.5);
    if (v) {
      // Starts where the small portrait's face is (see figure).
      const p = w.h * (v.id === "lenio" ? .72 * 1.95 : 1.75), chin = w.y + w.h * (v.id === "lenio" ? .76 : .72);
      // By the fire it starts from their chair.
      const place = s.indoors && s.circle?.includes(v) && seat(s.circle.indexOf(v));
      const size = mix((place ? place.S : p) * .42, Math.min(H * 1.16, W * 1.25)) * breath;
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

  let last = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!W || document.hidden || s.paused) return;
    const t = ms / 1000, dt = Math.min(.05, t - last); last = t;
    s.near += (s.target - s.near) * Math.min(1, dt * 1.6);
    s.shake *= Math.exp(-dt * 11);
    if (s.scare) {
      s.scare = Math.min(1, s.scare + dt * (calm.matches ? 9 : 4.5));
      face(s.scare); return;
    }
    if (s.lunge) s.lunge = Math.min(1, s.lunge + dt * (calm.matches ? 12 : 7));
    if (s.circle) {
      fireside(t); light(t); veil(t);
      return;
    }
    // The eye goes to the window, with the frame still around it: whatever is there is outside.
    const w = box.win, near = 1 + s.push * Math.max(.4, Math.min(1.4, W / w.w / 1.5 - 1));
    c.save();
    c.translate(W / 2 + (w.x + w.w / 2 - W / 2) * (1 - s.push), w.y + w.h / 2 + (H * .47 - w.y - w.h / 2) * s.push);
    c.scale(near, near); c.translate(-w.x - w.w / 2, -w.y - w.h / 2);
    drawNight(t);
    if (s.palm) palm();
    const j = calm.matches ? 0 : s.shake * Math.sin(t * 90) * 4;
    // An opening door swings on its left hinge.
    c.save();
    c.translate(box.x + j, 0); c.scale(1 - s.ajar * .72, 1); c.translate(-box.x, 0);
    // The ice is on the glass, so it swings with the door. It clears a little when there is something to see.
    if (s.frost) { c.globalAlpha = 1 - s.thaw * .75; frost(); c.globalAlpha = 1; }
    c.drawImage(door, 0, 0, W, H);
    c.restore();
    c.drawImage(room, 0, 0, W, H);
    if (s.entering) comingIn(t);
    c.restore();
    light(t); veil(t);
  }
  // What is laid over everything else.
  function veil(t) {
    if (s.dim) { c.fillStyle = `rgba(4,2,2,${s.dim})`; c.fillRect(0, 0, W, H); }
    if (s.eyes) eyes();
    if (s.close) closeUp(t);
  }

  new ResizeObserver(resize).observe(cv);
  resize();
  requestAnimationFrame(frame);
  return s;
})();
