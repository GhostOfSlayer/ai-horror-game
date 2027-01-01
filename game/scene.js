// Draws the room, the visitor behind the glass of the door and the firelight on one canvas.
const Scene = (() => {
  const cv = document.getElementById("view");
  let c = cv.getContext("2d");   // the scenes of the endings borrow every brush here for their own canvas
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const s = { fire: 1, visitor: null, second: null, frost: false, near: 0, target: 0, shake: 0, scare: 0, dawn: 0, ajar: 0, unmasked: null, lurk: 0, thaw: 0, leer: null, close: 0, lunge: 0, push: 0, palm: 0, dim: 0, eyes: 0, hearth: 0, hang: 0, reveal: 0, peace: 0, indoors: false, upside: false, mirror: false, entering: null, enter: 0, circle: null, sel: null };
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
  // How the fire flickers. One rhythm for the room, the faces and the glass.
  const flicker = t => calm.matches ? 0 : Math.sin(t * 9) * .02 + Math.sin(t * 23 + 1) * .015;
  const canvas = (w, h = w) => { const l = document.createElement("canvas"); l.width = w; l.height = h; return l; };
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // A device that cannot keep up gets a coarser picture, fewer flakes and half the frames, in two steps. It is
  // judged by how long the frames really take, and it stays down until the page is loaded again.
  s.low = 0;
  const sharp = () => [Math.min(devicePixelRatio || 1, 2), 1, .75][s.low];
  let before = 0, took = 0, frames = 0, drawnAt = 0;
  function judge(ms) {
    const gap = ms - before; before = ms;
    if (gap > 500) return;   // the page was away
    took += gap;
    if (++frames < 90) return;
    if (took / frames > 34 && s.low < 2) { s.low++; resize(); }
    took = frames = 0;
  }
  function resize() {
    const r = cv.getBoundingClientRect(), d = sharp();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    // The picture covers the canvas with the door in the middle, but never so large that the glass is cut.
    // Where not all of it fits, the fire stays in the picture with the door: the fire on the left, the door on the right.
    const k = Math.min(Math.max(H / 690, W / 1080), H / 460);
    const x = Math.min(0, Math.max(W - 1080 * k, Math.min(W / 2 - 420 * k, W - 764 * k)));
    at = { k, x: 1080 * k < W ? (W - 1080 * k) / 2 : x, y: Math.min(0, Math.max(H - 840 * k, H / 2 - 462 * k)) };
    measure();
  }
  function measure() {
    box = place(DOOR.x, DOOR.y, DOOR.w, DOOR.h);
    // What the faces and the marks are measured against: its middle is where a face belongs.
    box.win = place(FACE.x - 71.5, FACE.y, 143, 223);
  }

  // The room at this hour.
  function room(t = 0) {
    if (Stage.ready) { stage(t, false); return; }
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

  // How the room burns now. It follows the fire of the game a little late, as light does: a log that catches flares up, and
  // as the fire sinks the dark takes the room back from the far end, with all that the warmth had laid on it.
  const burn = { level: null, flare: 0, at: 0, still: 0 };
  s.wake = () => { if (!calm.matches) { burn.level = .04; burn.flare = 0; burn.still = .9; } };
  function kindle(t) {
    const dt = Math.min(.1, Math.max(0, t - burn.at)); burn.at = t;
    if (burn.level === null || calm.matches || s.acting) burn.level = s.fire;
    if (burn.still > 0) { burn.still -= dt; return; }
    const gap = s.fire - burn.level;
    if (gap > .08) burn.flare = Math.min(.42, burn.flare + dt * 1.1); else burn.flare *= Math.exp(-dt * 2.2);
    burn.level += gap * Math.min(1, dt * (gap > 0 ? 1.5 : 2.6));
  }
  const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const wave = (x, n = 0) => { const i = Math.floor(x), f = x - i; return chance(i, n) + (chance(i + 1, n) - chance(i, n)) * f * f * (3 - 2 * f); };
  // Draws the room, or the room with the door and the night in it, where the brush now is.
  let people = null;
  function stage(t, door, whom) {
    const m = c.getTransform(), cw = c.canvas.width, ch = c.canvas.height, live = calm.matches ? 0 : 1;
    const f = Math.max(0, Math.min(1, burn.level ?? s.fire)), beat = live ? .90 + .16 * wave(t * 8.3) + .08 * wave(t * 19.1, 5) - .08 : 1;
    const warm = smooth(.04, .46, f), cell = (live * t * 20) % 64, breath = door && whom?.breath || [0, 0, 1, 0];
    const fire = (.16 + .9 * smooth(.02, .8, f) + burn.flare * 1.1) * beat * (f > .005 ? 1 : 0);
    // Two thirds of the canvas' own pixels are enough for a light this soft on very large screens.
    const q = Math.min(1, 1500 / Math.max(cw, ch)) * (s.low ? .8 : 1), w = Math.round(cw * q), h = Math.round(ch * q);
    const pic = Stage.draw(w, h, { x: (m.e + m.a * at.x) * q, y: (m.f + m.d * at.y) * q, k: m.a * at.k * q }, {
      uT: live * t % 3000, uGrain: live * Math.floor(t * 24) % 97 / 97, uFire: fire, uFlame: f > .005 ? .22 + .78 * smooth(.03, .6, f) + burn.flare * .3 : 0, uCell: [Math.floor(cell), cell % 1],
      uEmber: (.10 + .9 * smooth(0, .2, f)) * (.75 + .25 * beat), uFront: -.9 + 9.4 * warm, uReach: 1.5 + 8 * smooth(.02, .4, f), uCandle: 1.35 + .18 * (live ? wave(t * 6.7, 9) : .5),
      uMoon: 1 - .48 * warm, uDawn: s.dawn, uExp: (1.7 - .74 * warm) * (1 - .34 * s.dawn), uFrost: door ? Math.max(0, (1 - warm) * .30) : 0, uIce: s.frost ? 1 - s.thaw * .75 : 0,
      uAjar: s.ajar * 1.18, uJolt: live * s.shake * Math.sin(t * 90) * 2.4, uWide: s.second ? 1 : 0, uSnow: 1, uBreath: breath, uBase: 0,
    }, door ? whom?.canvas : null);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(pic, 0, 0, cw, ch); c.restore();
  }
  // Dust in the light of the window, and sparks over the fire.
  let speck = null;
  function motes(t) {
    if (calm.matches || s.low > 1) return;
    speck ||= ["255,150,60", "150,185,225"].map(rgb => { const l = canvas(16), g = l.getContext("2d"), soft = g.createRadialGradient(8, 8, 0, 8, 8, 8); soft.addColorStop(0, `rgba(${rgb},1)`); soft.addColorStop(.3, `rgba(${rgb},.55)`); soft.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = soft; g.fillRect(0, 0, 16, 16); return l; });
    const f = burn.level ?? s.fire, dot = (img, x, y, r, a) => { if (a < .01) return; c.globalAlpha = Math.min(1, a); c.drawImage(img, at.x + (x - r) * at.k, at.y + (y - r) * at.k, r * 2 * at.k, r * 2 * at.k); };
    c.save(); c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 16; i++) {
      const life = 1.1 + chance(i, 1) * 1.5, n = Math.floor(t / life + chance(i, 2)), up = (t / life + chance(i, 2)) % 1, a = chance(n + i * 31, 3);
      if (a < .45 - burn.flare) continue;
      dot(speck[0], 128 + (a - .6) * 90 + Math.sin(up * 6 + a * 40) * 16 * up, 690 - up * (110 + 150 * f), 2.6 * (1 - up * .5) * (.6 + chance(i, 4)), (1 - up) ** 1.4 * Math.min(1, f * 3));
    }
    for (let i = 0; i < 26; i++) {
      const x = (chance(i, 5) * 420 + t * (3 + chance(i, 6) * 4)) % 420, y = (chance(i, 7) * 430 + Math.sin(t * .2 + i) * 14 + t * 2.5) % 430, near = chance(i, 8);
      dot(speck[f > .3 && x < 200 ? 0 : 1], 330 + x, 250 + y, 1.5 + near * near * 3.2, (.30 - near * .16) * Math.min(1, Math.min(y, 430 - y) / 60) * (.6 + .4 * Math.sin(t * .7 + i * 2)));
    }
    c.restore();
  }
  // Whoever stands outside, painted by the same brushes on a canvas of their own, which the light of the stage then takes.
  function gather(t) {
    const R = Stage.WHO, m = c.getTransform(), q = Math.min(2.4, Math.max(.5, m.a * at.k)) * (s.low ? .7 : 1);
    if (!(s.visitor && s.near > .01) && !s.lurk) return null;
    people ||= canvas(8); const w = Math.round(R.w * q), h = Math.round(R.h * q);
    if (people.width !== w || people.height !== h) { people.width = w; people.height = h; }
    const main = c, k = q / at.k; c = people.getContext("2d");
    try {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      c.setTransform(k, 0, 0, k, -(at.x + R.x * at.k) * k, -(at.y + R.y * at.k) * k);
      if (s.visitor && s.near > .01) for (const [v, dx, size] of s.second ? [[s.visitor, PAIR[0], .8], [s.second, PAIR[1], .8]] : [[s.visitor, 0, 1]]) {
        if (s.entering === v) continue;
        if (!s.second && noticed(v) && v.detail === "shadow") shadow(v);
        figure(t, v, dx, size);
      }
      if (s.lurk) watcher(t);
    } finally { c = main; }
    return { canvas: people, breath: s.second ? null : breathing(t, s.visitor) };
  }
  const noticed = v => v.detail && !v.choice && s.near > .5 && !s.ajar && !(v.goal < 1);
  // Where the breath of whoever stands there is on the glass now, in the picture, and how thick.
  function breathing(t, v) {
    if (!v || s.near < .5 || s.ajar || v.faded || s.entering) return null;
    const small = v.id === "lenio", p = calm.matches ? .3 : (t / 4.4 + seed(v.id) * .37) % 1, left = p < .22 ? p / .22 : (1 - (p - .22) / .78) ** 1.4;
    return [FACE.x, FACE.y + 223 * (small ? .74 : .70) - 8, 34 + 26 * Math.min(1, p / .5), left * .62 * (noticed(v) && v.detail === "hand" ? .45 : 1) * Math.min(1, (s.near - .5) * 2.5)];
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
      c.drawImage(img, 463, 255, 118, 268, box.x, box.y, box.w, box.h);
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
      if (s.second) { if (s.entering !== s.visitor) figure(t, s.visitor, PAIR[0], .8); if (s.entering !== s.second) figure(t, s.second, PAIR[1], .8); flurry(t); fog(t, s.visitor, PAIR[0], .8, 1); fog(t, s.second, PAIR[1], .8, 1); }
      else if (s.entering !== s.visitor) {
        const v = s.visitor, shown = v.detail && !v.choice && s.near > .5 && !s.ajar && !(v.goal < 1);
        if (shown && v.detail === "shadow") shadow(v);
        figure(t, v, 0, 1);
        // It snows between them and the glass, and their breath is on it. A palm print stays clear of both.
        flurry(t);
        fog(t, v, 0, 1, shown && v.detail === "hand" ? .45 : 1);
        if (shown && v.detail === "hand") hand(v);
      }
    }
    if (s.lurk) watcher(t);
    c.fillStyle = "#eef4ef";
    for (let i = 0; i < flakes.length; i += 1 + s.low) {
      const f = flakes[i], y = calm.matches ? f.y : (f.y + t * f.v) % 1, x = (f.x + (calm.matches ? 0 : Math.sin(t * .6 + f.y * 9) * .03) + 1) % 1;
      c.globalAlpha = .55;
      c.beginPath(); c.arc(box.x + x * box.w, box.y + y * box.h, f.r * .7, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
  }

  // The glass. Everything on it and in front of it is the same for whoever stands there: none of it says who is false.
  // Large, soft flakes close to the glass.
  let flake = null;
  function flurry(t) {
    if (!flake) {
      flake = canvas(24); const g = flake.getContext("2d"), soft = g.createRadialGradient(12, 12, 0, 12, 12, 12);
      soft.addColorStop(0, "#eef4f2f0"); soft.addColorStop(.35, "#dfe9ea90"); soft.addColorStop(1, "#dfe9ea00");
      g.fillStyle = soft; g.fillRect(0, 0, 24, 24);
    }
    const move = calm.matches ? 0 : 1;
    for (let i = 0; i < 17; i += 1 + s.low) {
      const f = flakes[i], r = box.h * (.006 + (f.r - .6) * .007), y = (f.x + move * t * (.1 + f.v)) % 1.04 - .02;
      const x = (f.y + move * (Math.sin(t * .8 + i) * .02 + t * .03) + 1) % 1;
      c.globalAlpha = .75;
      c.drawImage(flake, box.x + x * box.w - r, box.y + y * box.h - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
  }
  // Breath on the glass, below the mouth: it comes quickly and goes slowly.
  let mist = null;
  function fog(t, v, dx, scale, strength) {
    if (s.near < .5 || s.ajar || v.faded) return;
    if (!mist) {
      mist = canvas(96); const g = mist.getContext("2d"), r = rnd(23);
      for (let i = 0; i < 46; i++) {
        const a = r() * 7, d = r() ** .7 * 24, x = 48 + Math.cos(a) * d * 1.15, y = 48 + Math.sin(a) * d * .85, R = 9 + r() * 12;
        const puff = g.createRadialGradient(x, y, 0, x, y, R);
        puff.addColorStop(0, "rgba(205,220,222,.13)"); puff.addColorStop(1, "rgba(205,220,222,0)");
        g.fillStyle = puff; g.fillRect(x - R, y - R, R * 2, R * 2);
      }
    }
    const w = box.win, small = v.id === "lenio", S = w.h * (small ? .72 * 1.95 : 1.75) * scale;
    const p = calm.matches ? .3 : (t / 4.4 + seed(v.id) * .37) % 1, out = Math.min(1, p / .22), left = p < .22 ? out : (1 - (p - .22) / .78) ** 1.4;
    const r = S * (.1 + .06 * Math.min(1, p / .5));
    c.globalAlpha = left * .8 * strength * Math.min(1, (s.near - .5) * 2.5);
    c.drawImage(mist, w.x + w.w * (.5 + dx) - r * 1.1, w.y + w.h * (small ? .76 : .72) - S * .025 - r, r * 2.2, r * 2);
    c.globalAlpha = 1;
  }
  // What the pane itself shows: damp gathered low in the corners, snow lying outside against the wood, and the fire of the
  // room mirrored faintly. Drawn once, small.
  let pane = null, mirrored = null;
  function glass(t) {
    if (!pane) {
      pane = canvas(143, 275); const g = pane.getContext("2d");
      for (const [x, y, R, a] of [[0, 275, 95, .3], [143, 275, 80, .24], [70, 290, 80, .2], [0, 0, 60, .12], [143, 0, 50, .1]]) {
        const damp = g.createRadialGradient(x, y, 0, x, y, R);
        damp.addColorStop(0, `rgba(176,198,206,${a})`); damp.addColorStop(1, "rgba(176,198,206,0)");
        g.fillStyle = damp; g.fillRect(0, 0, 143, 275);
      }
      for (let i = 0; i < 6; i++) {   // the edge of the snow is soft
        g.fillStyle = `rgba(${150 + i * 8},${166 + i * 8},${178 + i * 7},.42)`; g.beginPath(); g.moveTo(0, 275); g.lineTo(0, 259 + i);
        g.bezierCurveTo(22, 260 + i, 34, 270 + i * .7, 66, 269 + i * .8); g.bezierCurveTo(96, 268 + i * .8, 112, 266 + i, 143, 264 + i); g.lineTo(143, 275); g.fill();
      }
      mirrored = canvas(143, 275); const m = mirrored.getContext("2d");
      const hot = m.createRadialGradient(8, 215, 0, 8, 215, 130);
      hot.addColorStop(0, "rgba(255,138,58,.3)"); hot.addColorStop(.4, "rgba(255,120,50,.1)"); hot.addColorStop(1, "rgba(255,120,50,0)");
      m.fillStyle = hot; m.fillRect(0, 0, 143, 275);
      // Two slanting bands, where the glass catches the light.
      m.transform(1, 0, -.42, 1, 60, 0);
      for (const [x, w, a] of [[42, 26, .03], [76, 9, .02]]) {
        const band = m.createLinearGradient(x, 0, x + w, 0);
        band.addColorStop(0, "rgba(255,214,170,0)"); band.addColorStop(.5, `rgba(255,214,170,${a})`); band.addColorStop(1, "rgba(255,214,170,0)");
        m.fillStyle = band; m.fillRect(x, 0, w, 275);
      }
    }
    const warm = Math.max(0, Math.min(1, s.fire + flicker(t) * 5)) * (1 - s.dawn);
    for (const [i, p] of panes().entries()) {
      const from = i ? 100 : 0;   // the narrow leaf shows only a part of it
      c.drawImage(pane, from, 0, 143 - from, 275, p.x, p.y, p.w, p.h);
      if (i || !warm) continue;
      c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = warm;
      c.drawImage(mirrored, p.x, p.y, p.w, p.h);
      c.restore();
    }
  }

  // Small things to notice at the window. Anyone may have them, and only on a false one can they be wrong:
  // a shadow with horns, or a palm left on the glass with one finger too many.
  // Someone standing behind them, in the narrow leaf. Everything that tells them apart stays within its width,
  // and a cold edge of light lifts it from the dark outside.
  function shadow(v) {
    const w = box.win, leaf = panes()[1] || box, x = leaf.x + leaf.w * .5, y = w.y + w.h * .4, u = leaf.w * .5;
    c.save();
    c.globalAlpha = Math.min(1, s.near * 1.2);
    c.shadowColor = Stage.ready ? "#8fb4c8" : "#b9dde4"; c.shadowBlur = u * (Stage.ready ? 1.5 : .9);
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

  // The eyes of each portrait, calm and afraid: the middle of the left and the right one, the edge of the upper lid and
  // the edge of the lower (pixels of the 360 x 360 picture). Of the other two moods nothing moves.
  const EYES = {
    stathis: { calm: [164, 198, 124.2, 129], scared: [163.8, 198, 123.4, 129.2] }, lenio: { calm: [162.8, 197.8, 128.4, 135], scared: [163, 197.8, 128, 135] },
    vaso: { calm: [162.5, 199.5, 117.4, 123], scared: [162.5, 198.2, 116.6, 124] }, giorgis: { calm: [164.3, 197.3, 126.4, 131.4], scared: [164, 196.8, 124.8, 132.4] },
    antonis: { calm: [163, 198, 129.8, 134.4], scared: [162.4, 196.7, 128.2, 135.2] }, marina: { calm: [162, 198.3, 129.2, 135.6], scared: [162, 198.3, 128, 136.8] },
    fotis: { calm: [164.5, 197, 123.6, 128.6], scared: [165.3, 196.7, 122.8, 129.8] }, elpida: { calm: [165.3, 194.8, 116.2, 120.9], scared: [165, 195, 115.6, 121.8] },
    grandma: { calm: [164.5, 198, 127.4, 132.6], scared: [165, 197, 112, 119.5] },
  };
  const seed = id => { let n = 0; for (const l of id) n += l.charCodeAt(0); return n; };
  const chance = (n, k) => { const x = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  // What the eyes do now: 0 open, 1 half shut, 2 shut, 3 and 4 a glance to either side. It hangs on the name and the
  // hour alone, never on who is false.
  function look(id, t) {
    if (calm.matches) return 0;
    const k = seed(id), n = Math.floor(t / 4.3 + k * .13), into = (t / 4.3 + k * .13 - n) * 4.3 - .3 - chance(n, k) * 3;
    for (const p of chance(n, k + 1) < .2 ? [into, into - .34] : [into]) if (p > 0 && p < .22) return p < .05 || p > .15 ? 1 : 2;
    const m = Math.floor(t / 5.9 + k * .29), side = chance(m, k + 2), at = (t / 5.9 + k * .29 - m) * 5.9 - 1 - side * 2;
    return side < .6 && at > 0 && at < 1.1 ? (side < .3 ? 3 : 4) : 0;
  }
  // Shuts or turns the eyes of a portrait already drawn on g. The skin over the eye, lashes included, is drawn
  // down over it, so every lid keeps its own colour and its own light.
  let bit = null;
  function lids(g, img, [left, right, up, low], state) {
    bit ||= canvas(96, 80);
    const b = bit.getContext("2d"), z = 4, turn = state > 2, edge = turn ? low : up + (low - up) * (state === 2 ? 1 : .55);
    for (const x of [left, right]) {
      const rx = turn ? 6.4 : 10.5, ry = turn ? (low - up) / 2 + .6 : (low - up) / 2 + 4, cy = (up + low) / 2 - (turn ? 0 : 1.2), top = cy - 10;
      b.globalCompositeOperation = "source-over"; b.clearRect(0, 0, 96, 80);
      if (turn) b.drawImage(img, x - 12, top, 24, 20, (state === 3 ? -1.3 : 1.3) * z, 0, 96, 80);
      else {
        b.drawImage(img, x - 12, top, 24, 20, 0, 0, 96, 80);
        b.drawImage(img, x - 12, up - 4.5, 24, 5.6, 0, (up - 4.5 - top) * z, 96, (edge + 1.1 - up + 4.5) * z);
        // The lashes, where the lid now ends.
        const y = (edge - top) * z;
        b.lineCap = "round"; b.strokeStyle = "rgba(20,11,10,.62)"; b.lineWidth = 3.6;
        b.beginPath(); b.moveTo(48 - 7.6 * z, y - 1.6 * z); b.quadraticCurveTo(48, y + 1.5 * z, 48 + 7.6 * z, y - 1.6 * z); b.stroke();
      }
      b.globalCompositeOperation = "destination-in";
      b.save(); b.translate(48, (cy - top) * z); b.scale(rx * z, ry * z);
      const soft = b.createRadialGradient(0, 0, 0, 0, 0, 1);
      soft.addColorStop(0, "#000"); soft.addColorStop(.62, "#000"); soft.addColorStop(1, "#0000");
      b.fillStyle = soft; b.fillRect(-3, -3, 6, 6); b.restore();
      g.drawImage(bit, x - 12, top, 24, 20);
    }
  }

  // A portrait in the light of this house: the night behind it, cold on its far edge, and the fire on the side of the
  // hearth. The fire is a second picture, added over the first as strongly as it burns. Each is put together once
  // for every look and kept while it is in use.
  const kept = new Map();
  function lit(img, key, eyes, state, sink) {
    key += `|${eyes ? state : 0}|${sink ? 1 : 0}`;
    let pair = kept.get(key);
    if (pair) { kept.delete(key); kept.set(key, pair); return pair; }
    const n = 360, face = canvas(n), f = face.getContext("2d");
    f.drawImage(img, 0, 0, n, n);

    if (eyes && state) lids(f, img, eyes, state);
    // With the door open a portrait ends at the chest, and its lower edge sinks into the dark of the night outside.
    if (sink && !Stage.ready) {
      const fade = f.createLinearGradient(0, n * .62, 0, n * .97);
      fade.addColorStop(0, "#000"); fade.addColorStop(1, "#0000");
      f.globalCompositeOperation = "destination-in"; f.fillStyle = fade; f.fillRect(0, 0, n, n);
    }
    const cold = canvas(n), g = cold.getContext("2d");
    g.drawImage(face, 0, 0);
    g.globalCompositeOperation = "source-atop";
    // In the blue of the night, as the film has it: the moon is behind them.
    if (Stage.ready) { g.globalCompositeOperation = "multiply"; g.fillStyle = "#86a3cf"; g.fillRect(0, 0, n, n); g.globalCompositeOperation = "destination-in"; g.drawImage(face, 0, 0); g.globalCompositeOperation = "source-atop"; }
    const far = g.createLinearGradient(130, 0, 235, 30);
    far.addColorStop(0, "rgba(8,14,26,.08)"); far.addColorStop(.5, "rgba(8,14,26,.2)"); far.addColorStop(1, "rgba(8,14,26,.55)");
    g.fillStyle = far; g.fillRect(0, 0, n, n);
    const low = g.createLinearGradient(0, 185, 0, 300);
    low.addColorStop(0, "rgba(6,10,18,0)"); low.addColorStop(1, `rgba(6,10,18,${sink && Stage.ready ? .4 : .6})`);
    g.fillStyle = low; g.fillRect(0, 0, n, n);
    // The snow's light around the edge.
    const rim = canvas(n), r = rim.getContext("2d");
    r.drawImage(face, 0, 0);
    r.globalCompositeOperation = "source-in"; r.fillStyle = "#86a9bd"; r.fillRect(0, 0, n, n);
    r.globalCompositeOperation = "destination-out"; r.drawImage(face, -2.2, 1.8); r.drawImage(face, -1.2, 1);
    if (Stage.ready) { const l = rim.cloneNode().getContext("2d"); l.drawImage(face, 0, 0); l.globalCompositeOperation = "source-in"; l.fillStyle = "#9cc3e0"; l.fillRect(0, 0, n, n); l.globalCompositeOperation = "destination-out"; l.drawImage(face, 1.6, 2.4); r.globalCompositeOperation = "lighter"; r.drawImage(l.canvas, 0, 0); }
    g.globalCompositeOperation = "lighter"; g.globalAlpha = .5; g.drawImage(rim, 0, 0);
    g.globalAlpha = .34; g.drawImage(face, 0, 0);   // enough light to read a face when the fire is low
    const warm = canvas(n), w = warm.getContext("2d");
    w.drawImage(face, 0, 0);
    w.globalCompositeOperation = "multiply";
    const fire = w.createLinearGradient(110, 200, 232, 140);
    for (const [k, color] of Stage.ready ? [[0, "#ffc283"], [.42, "#f29a58"], [.75, "#9a4c26"], [1, "#3a1a10"]] : [[0, "#ffb36e"], [.45, "#e08a50"], [1, "#3a1c12"]]) fire.addColorStop(k, color);
    w.fillStyle = fire; w.fillRect(0, 0, n, n);
    w.globalCompositeOperation = "destination-in"; w.drawImage(face, 0, 0);
    // The shoulders do not end with the picture, and below the chest it goes into the coat.
    if (Stage.ready) for (const l of [g, w]) {
      l.globalAlpha = 1; l.globalCompositeOperation = "destination-in";
      const side = l.createLinearGradient(0, 0, n, 0); for (const [k, a] of [[0, 0], [.1, 1], [.9, 1], [1, 0]]) side.addColorStop(k, `rgba(0,0,0,${a})`);
      l.fillStyle = side; l.fillRect(0, 0, n, n);
      if (sink) { const low = l.createLinearGradient(0, n * .57, 0, n * .72); low.addColorStop(0, "#000"); low.addColorStop(1, "#0000"); l.fillStyle = low; l.fillRect(0, 0, n, n); }
    }
    pair = [cold, warm];
    kept.set(key, pair);
    if (kept.size > 26) kept.delete(kept.keys().next().value);
    return pair;
  }
  // Draws one at the origin, which is its chin. It keeps the brush's own alpha.
  function portrait(t, img, key, eyes, state, sink, S, fire) {
    const [cold, warm] = lit(img, key, eyes, state, sink), a = c.globalAlpha;
    c.drawImage(cold, -S / 2, -S * .528, S, S);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = a * Math.max(0, Math.min(1, fire * (1 + flicker(t) * 5)));
    c.drawImage(warm, -S / 2, -S * .528, S, S);
    c.globalCompositeOperation = "source-over"; c.globalAlpha = a;
  }

  // The long coat and boots under each portrait, as wide as its shoulders (a part of the picture's size).
  const WIDTH = { stathis: .298, lenio: .33, vaso: .355, giorgis: .35, antonis: .33, marina: .33, fotis: .33, elpida: .3, grandma: .312 };
  // Draws several brushes as one thing, so that what is half gone does not show its own layers.
  let sheet = null;
  function together(alpha, paint) {
    if (alpha >= .995) return paint();
    if (alpha <= 0) return;
    const main = c, cv = main.canvas;
    sheet ||= canvas(1);
    if (sheet.width !== cv.width || sheet.height !== cv.height) { sheet.width = cv.width; sheet.height = cv.height; }
    const g = sheet.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(main.getTransform()); c = g;
    try { paint(); } finally { c = main; }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alpha; c.drawImage(sheet, 0, 0); c.restore();
  }
  const coats = {}, WOMEN = ["lenio", "vaso", "marina", "elpida", "grandma"];
  for (const k of ["coat", "shawl"]) for (const l of ["cold", "warm"]) { const i = coats[k + l] = new Image(); i.src = `room/${k}-${l}.webp`; }
  function body(id, S, floor, fire = .9) {
    const kind = WOMEN.includes(id) ? "shawl" : "coat", cold = coats[kind + "cold"], warm = coats[kind + "warm"];
    if (Stage.ready && cold.naturalWidth && warm.naturalWidth) {   // the coat of the film, in the same two lights as the face
      const w = S * .84 * WIDTH[id] / .325, k = floor / 1.615, h = k * 1.68, a = c.globalAlpha;
      c.drawImage(cold, -w / 2, -.03 * k, w, h);
      c.globalCompositeOperation = "lighter"; c.globalAlpha = a * Math.max(0, Math.min(1, fire)) * .36;
      c.drawImage(warm, -w / 2, -.03 * k, w, h);
      c.globalCompositeOperation = "source-over"; c.globalAlpha = a;
      return;
    }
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
  // The picture is turned round, and so are its eyes.
  const OWN_EYES = ["scared", "calm"].map(m => EYES.fotis[m]).map(([l, r, ...rest]) => [360 - r, 360 - l, ...rest]);
  let shade = null, shown = -1;
  function own() {
    const img = faces.fotis.scared, k = Math.round(s.reveal * 40) / 40, door = Math.round(Math.min(1, s.ajar * 2) * 10) / 10;
    if (!img.complete || !img.naturalWidth) return null;
    // Once inside, the fear goes from the face.
    const ease = Math.round(s.peace * 12) / 12, now = k + door * 10 + ease * 1000;
    if (shade && now === shown) return shade;
    const layer = () => { const l = document.createElement("canvas"); l.width = l.height = 360; return l; };
    shade ||= layer(); shown = now;
    const g = shade.getContext("2d");
    g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, 360, 360);
    g.save(); g.translate(360, 0); g.scale(-1, 1); g.drawImage(img, 0, 0, 360, 360);
    if (ease && faces.fotis.calm.naturalWidth) { g.globalAlpha = ease; g.drawImage(faces.fotis.calm, 0, 0, 360, 360); g.globalAlpha = 1; }
    g.restore();
    // The scarf: wound three times, so that each turn lies over the one below it and leaves it in shadow.
    const w = rnd(17);
    g.save();
    g.beginPath(); g.moveTo(146, 146); g.bezierCurveTo(158, 139, 172, 136, 184, 137); g.bezierCurveTo(198, 137, 208, 140, 215, 146); g.bezierCurveTo(221, 170, 231, 200, 226, 219);
    g.bezierCurveTo(205, 238, 160, 240, 135, 221); g.bezierCurveTo(129, 202, 139, 172, 145, 147); g.clip();
    for (const [y, tilt, tall] of [[208, -5, 34], [183, 6, 32], [138, -3, 42]]) {
      const turn = g.createLinearGradient(0, y - 6, 0, y + tall);
      turn.addColorStop(0, "#6f2a20"); turn.addColorStop(.35, "#571c16"); turn.addColorStop(.8, "#35100d"); turn.addColorStop(1, "#1a0706");
      g.fillStyle = turn; g.strokeStyle = "#12040480"; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(122, y - 6 - tilt); g.bezierCurveTo(150, y + 5 - tilt, 205, y + 5 + tilt, 238, y - 6 + tilt);
      g.lineTo(238, y + tall - 6 + tilt); g.bezierCurveTo(205, y + tall + 8 + tilt, 155, y + tall + 8 - tilt, 122, y + tall - 6 - tilt); g.closePath(); g.stroke(); g.fill();
      // The knit runs along each turn, and here and there it creases.
      for (let i = 0; i < 90; i++) {
        const x = 126 + w() * 108, k = (x - 122) / 116, z = y - 4 + tilt * (k * 2 - 1) + Math.sin(k * Math.PI) * 8 + w() * (tall - 4);
        g.strokeStyle = w() < .5 ? "#1a060638" : "#c2705a26"; g.lineWidth = .9; g.beginPath(); g.moveTo(x, z); g.lineTo(x + 2.4, z + 2.8); g.lineTo(x + 4.8, z); g.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const x = 134 + w() * 88, z = y + 4 + w() * tall * .5;
        g.strokeStyle = "#1406064a"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, z); g.quadraticCurveTo(x + 9, z + 5, x + 20, z + 3 + tilt * .5); g.stroke();
      }
    }
    // It turns away from the light at both sides, and the hood shades it.
    const round = g.createLinearGradient(130, 0, 230, 0);
    round.addColorStop(0, "rgba(10,4,5,.85)"); round.addColorStop(.3, "rgba(10,4,5,.1)"); round.addColorStop(.6, "rgba(10,4,5,.05)"); round.addColorStop(1, "rgba(10,4,5,.8)");
    g.fillStyle = round; g.fillRect(120, 130, 120, 115);
    g.fillStyle = "#c4d0d2a0";
    for (let n = 0; n < 34; n++) { g.beginPath(); g.arc(132 + w() * 96, 150 + w() ** .6 * 84, .4 + w() * .8, 0, 7); g.fill(); }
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
  function figure(t, v, dx, scale) {
    const w = box.win, k = s.near, move = calm.matches ? 0 : 1;
    v.at = (v.at || 1) + ((v.goal || 1) - (v.at || 1)) * .05;   // nearer to the fire, or further from it
    const size = v.at * w.h * (v.id === "lenio" ? .72 : 1) * (.55 + k * .45) * scale * (Stage.ready ? .88 : 1);
    const shiver = move * (v.shivers ? Math.sin(t * 34) * .7 : 0);
    c.save();
    c.globalAlpha = Math.min(1, k * 1.4) * (1 - (v.faded || 0));
    const u = size, img = v.self ? own() : faces[v.id]?.[mood(v)];
    if (v.self ? img : img?.complete && img.naturalWidth) {
      // With the door open all of them is seen, down to the boots in the snow.
      const whole = Stage.ready && !v.self && WIDTH[v.id] && (s.ajar > 0 || s.entering === v);
      // Placed by the chin, so every head sits at the same height in the window.
      // The child is shorter than the rest, but close enough to the glass to be seen.
      // As the door opens they step back from the glass: then they are as tall as a person in a doorway.
      const back = whole ? smooth(0, .8, Math.max(s.ajar, s.entering === v ? 1 : 0)) : 0;
      const S = u * (v.id === "lenio" ? 1.95 : 1.75) * (1 - (v.id === "lenio" ? .5 : .46) * back), chin = w.h * ((v.id === "lenio" ? .76 : .72) - (v.id === "lenio" ? -.12 : .2) * back);
      c.translate(w.x + w.w * (.5 + dx) + shiver + (whole && !s.second ? box.w * .2 * smooth(.45, .95, s.entering === v ? 1 : s.ajar) : 0), w.y + chin);
      c.rotate(v.tilt || 0);
      // It breathes, and shifts its weight.
      c.translate(move * Math.sin(t * .5 + seed(v.id)) * S * .004, move * Math.sin(t * 1.43 + seed(v.id)) * S * .0035);
      const how = mood(v), key = v.self ? `self${shown}` : v.id + how, eyes = v.self ? OWN_EYES[s.peace > .5 ? 1 : 0] : EYES[v.id]?.[how];
      const warmth = Stage.ready ? .06 + .9 * smooth(.05, .55, burn.level ?? s.fire) + burn.flare * .5 : .3 + .4 * s.fire + .2 * s.ajar;
      const seen = c.globalAlpha; c.globalAlpha = 1;
      together(seen, () => {
        if (whole) {   // the dark under their feet, on the snow of the threshold
          const y = box.y + box.h - w.y - chin - box.h * .03;
          c.save(); c.translate(S * .05, y); c.scale(1, .16);
          const under = c.createRadialGradient(0, 0, 0, 0, 0, S * .42); under.addColorStop(0, "rgba(2,4,10,.8)"); under.addColorStop(.5, "rgba(2,4,10,.45)"); under.addColorStop(1, "rgba(2,4,10,0)");
          c.fillStyle = under; c.fillRect(-S * .5, -S * .5, S, S); c.restore();
        }
        if (whole) body(v.id, S, box.y + box.h - w.y - chin - box.h * .03, warmth);
        portrait(t, img, key, eyes, eyes ? look(v.id, t) : 0, (s.ajar > 0 || s.entering === v), S, warmth);
      });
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
  function chair(x, top, S, floor, wood = "#1a0c08", slat = "#3a1c11") {
    const a = S * .3;
    c.fillStyle = wood;
    for (const m of [-1, 1]) { c.beginPath(); c.roundRect(x + m * a - a * .09, top - S * .1, a * .18, floor, 5); c.fill(); }
    c.fillStyle = slat;
    for (const y of [0, .17, .34]) { c.beginPath(); c.roundRect(x - a, top + S * y, a * 2, S * .07, 4); c.fill(); }
  }
  function fireside(t) {
    kindle(t); room(t);
    c.fillStyle = "#0b060599"; c.fillRect(0, 0, W, H);
    for (const i of [1, 0, 2]) {
      const v = s.circle[i], { x, chin, S } = seat(i), top = chin + S * .02;
      chair(x, top, S, H);
      const img = v && faces[v.id]?.[mood(v)];
      if (!img?.complete || !img.naturalWidth) continue;
      v.at = (v.at || 1) + (1 + ((v.goal || 1) - 1) * .6 - (v.at || 1)) * .05;
      const size = S * v.at * (v.id === "lenio" ? .9 : 1), chosen = s.sel === v;
      const sway = calm.matches ? 0 : Math.sin(t * .9 + i * 2) * 1.2 + (v.shivers ? Math.sin(t * 34) * .5 : 0);
      c.save();
      c.translate(x + sway, chin + (v.id === "lenio" ? S * .06 : 0)); c.rotate(v.tilt || 0);
      body(v.id, size, Stage.ready ? size * 1.6 : H, chosen ? .8 : .4);
      const eyes = EYES[v.id][mood(v)];
      portrait(t, img, v.id + mood(v), eyes, eyes ? look(v.id, t) : 0, Stage.ready, size, chosen ? .9 : .4);
      c.restore();
    }
    if (Stage.ready) {   // the light of the fire does not reach their knees
      const low = c.createLinearGradient(0, H * .55, 0, H); low.addColorStop(0, "rgba(8,4,4,0)"); low.addColorStop(1, "rgba(8,4,4,.92)");
      c.fillStyle = low; c.fillRect(0, H * .55, W, H * .45);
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
    // The opening of the hearth, under the slanting shelf.
    const now = Stage.ready, top = now ? 488 : 365;
    c.save(); c.beginPath();
    if (now) [[30, 695], [18, 600], [32, 540], [55, 515], [150, 504], [250, 493], [290, 501], [310, 526], [316, 590], [296, 668]].forEach((q, i) => i ? c.lineTo(...p(...q)) : c.moveTo(...p(...q)));
    else { c.moveTo(...p(0, 394)); c.lineTo(...p(291, 351)); c.lineTo(...p(300, 640)); c.lineTo(...p(300, 840)); c.lineTo(...p(0, 840)); }
    c.clip();
    if (s.hang > 0 && beast.complete && beast.naturalWidth) {
      const h = (now ? 360 : 470) * k, bw = h * beast.naturalWidth / beast.naturalHeight;
      const [x, y] = p((now ? 172 : 165) + move * Math.sin(t * 1.4) * 5, now ? 440 + s.hang * 150 : 300 + s.hang * 210);
      c.save();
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
    const flue = c.createLinearGradient(0, p(0, top)[1], 0, p(0, top + 115)[1]);
    flue.addColorStop(0, `rgba(8,4,3,${s.hearth})`); flue.addColorStop(1, "rgba(8,4,3,0)");
    c.fillStyle = flue; c.fillRect(...p(0, top - 65), 330 * k, 180 * k);
    // Soot coming down the flue.
    c.save(); c.fillStyle = "#050302";
    for (let i = 0; i < 26; i++) {
      const f = flakes[i], [x, y] = p(20 + f.x * 270, top + 10 + ((f.y + move * t * f.v * 3) % 1) * (now ? 190 : 330));
      c.globalAlpha = .75 * s.hearth; c.beginPath(); c.arc(x, y, f.r * 2.4 * k, 0, 7); c.fill();
    }
    c.restore();
    c.restore();
    flames(t);
  }
  // The flames over the logs, as high as the fire is strong: soft lights that rise, thin out and go from white to red.
  // Painted very small and then stretched, which takes the edge off them in every browser.
  let blaze = null, coals = null;
  function flames(t, show = s.hearth, fire = s.fire) {
    if (Stage.ready) {   // they burn in the room already: here only in front of what hangs there
      if (!s.hang || !fire) return;
      const n = Math.floor(calm.matches ? 0 : t * 20) % 64, tall = .35 + .65 * fire, p = place(20, 470 + 276 * .8 * (1 - tall), 216, 276 * tall);
      c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = show * .9;
      c.drawImage(Stage.fire(), n % 8 * 144, (n >> 3) * 184, 144, 184, p.x, p.y, p.w, p.h); c.restore();
      return;
    }
    const k = at.k, move = calm.matches ? 0 : 1, W0 = 64, H0 = 80;   // the small canvas: a quarter of 256 x 320 of the picture
    if (!blaze) {
      blaze = canvas(W0, H0);
      coals = ["255,214,120", "255,134,34", "214,54,10"].map(rgb => {
        const l = canvas(24), g = l.getContext("2d"), soft = g.createRadialGradient(12, 12, 0, 12, 12, 12);
        soft.addColorStop(0, `rgba(${rgb},.62)`); soft.addColorStop(.45, `rgba(${rgb},.3)`); soft.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = soft; g.fillRect(0, 0, 24, 24);
        return l;
      });
    }
    const g = blaze.getContext("2d");
    g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W0, H0);
    g.globalCompositeOperation = "lighter";
    // Every tongue is a string of lights that sways like a rope and narrows to its tip.
    for (let n = 0; n < 6; n++) {
      const side = (n - 2.5) / 2.5, beat = move * (Math.sin(t * (2.3 + n * .55) + n * 2) * .2 + Math.sin(t * (7.1 + n) + n) * .07);
      const tall = (9 + 56 * fire) * (1 - Math.abs(side) * .45) * (.92 + (n * .37 % 1) * .25 + beat), wide = 5.2 + fire * 3.4;
      for (let i = 0; i < 22; i++) {
        const up = (i + (move * t * 9) % 1) / 22, bend = move * Math.sin(t * 4.2 + n * 1.9 - up * 4.5) * up * 6 + Math.sin(n * 3 + up * 5) * up * 3;
        const x = W0 / 2 + side * 20 * (1 - up * .3) + bend, y = H0 - 7 - Math.abs(side) * 3 - up * tall, r = wide * (1 - up) ** .75 * (1 + Math.sin(up * 9 + n) * .12) + .5;
        g.globalAlpha = .3 * Math.min(1, (1 - up) * 2.2);
        g.drawImage(coals[2], x - r * 1.25, y - r * 1.7, r * 2.5, r * 3.4);
        if (up < .66) g.drawImage(coals[1], x - r * .85, y - r * 1.3, r * 1.7, r * 2.6);
        if (up < .34) g.drawImage(coals[0], x - r * .45, y - r, r * .9, r * 2);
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
    c.globalAlpha = show * Math.min(1, .15 + fire * 2.4) * (fire ? .95 : 0);
    c.drawImage(blaze, at.x + (150 - W0 * 2) * k, at.y + (748 - H0 * 4) * k, W0 * 4 * k, H0 * 4 * k);
    c.globalAlpha = 1;
  }

  // Where the eye is while it is turned to the fireplace: how much larger, and on which point of the canvas.
  function gaze() {
    const n = Math.max(1, Math.min(W / 380, H / 420) / at.k), cx = Math.max(170, W / (2 * at.k * n));   // never past the left edge of the picture
    const to = place(cx, Stage.ready ? 600 : 560, 0, 0);
    return { n: 1 + (n - 1) * s.hearth, x: W / 2 + (to.x - W / 2) * s.hearth, y: H / 2 + (to.y - H / 2) * s.hearth };
  }

  // The hearth of the picture lights the room from the left. As the fire sinks the dark closes in on it.
  function light(t) {
    if (Stage.ready && !s.circle) return;   // the layers of the room already hold it
    const flick = flicker(t);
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
    const r = over.getBoundingClientRect(), d = sharp(), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (over.width !== w || over.height !== h) { over.width = w; over.height = h; }
    o.setTransform(d, 0, 0, d, 0, 0); o.clearRect(0, 0, r.width, r.height);
    if (s.scare) face(s.scare, o, r.width, r.height); else closeUp(t, o, r.width, r.height);
  }

  // ---------- the endings ----------
  // Each is a short scene that then goes on quietly, put together from what the game already has. Everything above
  // draws it too, on the canvas of the ending and with a state of its own.
  // An ending with a picture of its own is named here, and its file is game/end/<name>.webp (it goes in the list of sw.js
  // too). Nothing that is not named is ever asked for.
  const PICTURES = [];
  const pictures = {};
  // For whoever adds sound or words: what happens in each scene and when, in seconds. s.oncue(kind, name) is called then.
  s.cues = {
    keeper: [[.3, "fire"], [2.8, "gather"], [6.5, "dawn"]],
    empty: [[.3, "fire"], [3, "door"], [7, "out"]],
    grandma: [[.3, "knock"], [3.2, "door"], [5, "inside"]],
    chimney: [[.3, "outside"], [2.4, "turn"], [5, "comes"], [7.6, "eyes"]],
  };
  s.oncue = null;
  const REST = { fire: 1, visitor: null, second: null, frost: false, near: 1, shake: 0, dawn: 0, ajar: 0, unmasked: null, lurk: 0, thaw: 0, leer: null, push: 0, palm: 0, dim: 0, hearth: 0, hang: 0, reveal: 1, peace: 0, upside: false, entering: null, circle: null };
  const ease = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  const between = (a, b, k) => a + (b - a) * k;
  // The part of the room that is seen, from one place [x, y, width] to another.
  function shot(from, to = from, k = 0) {
    const [x, y, w] = from.map((n, i) => between(n, to[i], k)), z = W / w;
    at = { k: z, x: -x * z, y: -y * z }; measure();
  }
  // A light on the canvas, round a place in the picture.
  function pool(x, y, r, color, flat = 1) {
    const p = place(x, y, r, 0);
    c.save(); c.globalCompositeOperation = "lighter"; c.translate(p.x, p.y); c.scale(1, flat);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, p.w);
    g.addColorStop(0, color); g.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
    c.fillStyle = g; c.fillRect(-p.w, -p.w, p.w * 2, p.w * 2); c.restore();
  }

  // An old chair with a straw seat, facing us. Drawn twice: as the dark shows it, and as the fire does.
  let chairs = null;
  function straw(warm) {
    const l = canvas(200, 320), g = l.getContext("2d");
    const wood = g.createLinearGradient(20, 0, 180, 0);
    for (const [k, color] of warm ? [[0, "#c8692c"], [.35, "#8a3f1a"], [1, "#2a0f06"]] : [[0, "#241a18"], [.5, "#1a1416"], [1, "#2b2a30"]]) wood.addColorStop(k, color);
    g.lineCap = "round"; g.strokeStyle = wood; g.fillStyle = wood;
    const line = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); };
    // The far legs and the rungs, then the back, the seat and the near legs.
    line(9, 50, 190, 54, 282); line(9, 150, 190, 146, 282); line(5, 54, 252, 146, 252);
    line(11, 40, 14, 50, 190); line(11, 160, 14, 150, 190);
    for (const [y, h, bow] of [[34, 22, 7], [80, 18, 6], [124, 16, 5]]) {
      g.beginPath(); g.moveTo(44, y); g.quadraticCurveTo(100, y - bow, 156, y); g.lineTo(155, y + h); g.quadraticCurveTo(100, y + h - bow, 45, y + h); g.fill();
      g.save(); g.globalAlpha = .5; g.strokeStyle = warm ? "#ffb066" : "#3d3a42"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(46, y + 1); g.quadraticCurveTo(100, y - bow + 1, 154, y + 1); g.stroke(); g.restore();
    }
    line(11, 27, 208, 25, 312); line(11, 173, 208, 175, 312); line(6, 27, 268, 173, 268);
    const seat = g.createLinearGradient(20, 0, 180, 0);
    for (const [k, color] of warm ? [[0, "#d08a42"], [.5, "#94582a"], [1, "#3a1e0e"]] : [[0, "#2c2524"], [1, "#312f34"]]) seat.addColorStop(k, color);
    g.fillStyle = seat; g.beginPath(); g.moveTo(44, 178); g.lineTo(156, 178); g.lineTo(182, 208); g.quadraticCurveTo(100, 218, 18, 208); g.fill();
    // The straw is woven from the four sides to the middle.
    g.lineWidth = 1;
    for (let i = 1; i < 12; i++) {
      const k = i / 12;
      g.strokeStyle = i % 2 ? "#00000050" : warm ? "#ffd09040" : "#ffffff10";
      g.beginPath(); g.moveTo(44 + 56 * k, 178 + 15 * k); g.lineTo(156 - 56 * k, 178 + 15 * k); g.lineTo(182 - 82 * k, 209 - 16 * k); g.lineTo(18 + 82 * k, 209 - 16 * k); g.closePath(); g.stroke();
    }
    return l;
  }
  function empties(t, warm) {
    chairs ||= [straw(false), straw(true)];
    for (const [x, floor, size, turn] of [[610, 752, .8, .02], [440, 790, .92, -.03], [755, 818, .98, .05]]) {
      const p = place(x, floor, 200 * size, 320 * size);
      c.save(); c.translate(p.x, p.y);
      // Its shadow, thrown away from the hearth.
      c.save(); c.transform(1, 0, 0, .16, p.w * .45, 0);
      const dark = c.createRadialGradient(0, 0, 0, 0, 0, p.w * 1.1);
      dark.addColorStop(0, "rgba(3,2,3,.75)"); dark.addColorStop(.5, "rgba(3,2,3,.4)"); dark.addColorStop(1, "rgba(3,2,3,0)");
      c.fillStyle = dark; c.fillRect(-p.w * 1.1, -p.w * 1.1, p.w * 2.2, p.w * 2.2); c.restore();
      c.transform(1, turn, 0, 1, 0, 0);
      c.drawImage(chairs[0], -p.w / 2, -p.h, p.w, p.h);
      c.globalAlpha = Math.max(0, Math.min(1, warm * (1 + flicker(t) * 6)));
      c.drawImage(chairs[1], -p.w / 2, -p.h, p.w, p.h);
      c.restore();
    }
  }

  const me = { id: "self", self: true, shivers: true, at: 1, goal: 1 };
  const SCENES = {
    // The fire comes up, and the ones who were saved come out of the dark around it. Then the day breaks behind them.
    keeper(t, saved) {
      const open = ease(t, .8, 5);
      Object.assign(s, { fire: between(.25, .95, ease(t, .2, 3.5)), dawn: .5 * ease(t, 6.5, 10) });
      shot([0, 470, 520], [20, 268, 900], open);
      house(t);
      pool(150, 660, 420, `rgba(255,120,40,${.26 * s.fire})`);
      flames(t, 1);
      const who = saved.filter(id => faces[id]).slice(0, 8), back = who.length > 3 ? Math.floor(who.length / 2) : 0;
      who.forEach((id, i) => {
        const far = i < back, n = far ? back : who.length - back, j = far ? i : i - back, img = faces[id].calm;
        if (!img.complete || !img.naturalWidth) return;
        const here = ease(t, 2.8 + i * .45, 4.2 + i * .45), small = id === "lenio", S = (far ? 400 : 500) * (small ? .88 : 1);
        const step = Math.min(far ? 185 : 215, (far ? 430 : 470) / n);
        const p = place(615 + (far ? 20 : 0) + (j - (n - 1) / 2) * step + (1 - here) * 40, (far ? 505 : 640) + (j % 2) * 16 + (small ? 34 : 0), S, 0);
        if (!here) return;
        c.save(); c.translate(p.x, p.y);
        c.translate(0, calm.matches ? 0 : Math.sin(t * 1.3 + seed(id)) * p.w * .003);
        together(here, () => {
          body(id, p.w, p.w * (Stage.ready ? 1.6 : .8), (far ? .4 : .75) * s.fire);
          portrait(t, img, `${id}calm`, EYES[id].calm, look(id, t), Stage.ready, p.w, (far ? .4 : .75) * s.fire);
        });
        c.restore();
      });
      const floor = c.createLinearGradient(0, H * .74, 0, H);
      floor.addColorStop(0, "rgba(10,5,4,0)"); floor.addColorStop(1, "rgba(10,5,4,.96)");
      c.fillStyle = floor; c.fillRect(0, H * .74, W, H * .26);
      light(t);
    },
    // Three chairs and a fire that nobody feeds. The door swings open by itself, and the cold comes in.
    empty(t) {
      Object.assign(s, { fire: between(.5, .09, ease(t, 1, 8)), ajar: calm.matches ? .8 : ease(t, 3, 6) * (.8 + Math.sin(t * .7) * .03), dawn: between(.45, 1, ease(t, 3, 9)) });
      shot([0, 268, 900], [125, 318, 800], ease(t, 1, 10));
      house(t);
      c.fillStyle = `rgba(6,8,16,${.2 + .12 * ease(t, 2, 8)})`; c.fillRect(0, 0, W, H);
      pool(150, 700, 300, `rgba(255,96,30,${.3 * s.fire + .05})`);
      flames(t, 1);
      const cold = ease(t, 3, 7);
      if (cold) pool(590, 745, 330, `rgba(150,180,215,${.42 * cold})`, .34);
      empties(t, s.fire * 1.5);
      // Snow blowing in through the door, and settling.
      if (cold) for (let i = 0; i < 40; i++) {
        const f = flakes[i], up = calm.matches ? f.x : (t * (.09 + f.v * .8) + f.x) % 1, p = place(560 + (f.y - .5) * 190 + (f.y - .35) * up * 520, 430 + f.y * 60 + up * up * 390, 1, 0);
        c.globalAlpha = cold * Math.min(1, up * 5) * Math.min(1, (1 - up) * 6) * .75;
        c.fillStyle = "#dbe6ee"; c.beginPath(); c.arc(p.x, p.y, f.r * (.7 + up * .9), 0, 7); c.fill();
      }
      c.globalAlpha = 1;
      light(t);
    },
    // Yourself behind the ice. The ice clears, the door opens, and you come in to the fire with the morning behind you.
    grandma(t) {
      const near = ease(t, 4.6, 8.5);
      Object.assign(s, { fire: .85, reveal: ease(t, .3, 2.8), peace: ease(t, 5.5, 8), ajar: ease(t, 3.2, 5.2), dawn: ease(t, 4, 9) });
      me.faded = ease(near, .04, .3); s.visitor = me;
      if (t < 4.4) shot([283, 216, 584], [330, 236, 440], ease(t, 0, 4.4)); else shot([330, 236, 440], [352, 226, 470], ease(t, 4.4, 8.5));
      house(t);
      if (near) {
        const w = box.win, x = w.x + w.w / 2, y = w.y + w.h * .72, to = place(590, 448, 0, 0), big = 1 + near * .42;
        c.save(); c.translate(between(x, to.x, near), between(y, to.y, near)); c.scale(big, big); c.translate(-x, -y);
        me.faded = 1 - Math.min(1, near * 6);
        figure(t, me, 0, 1);
        c.restore();
      }
      light(t);
      pool(300, 520, 560, `rgba(255,140,60,${.2 * near})`);
    },
    // You, outside, going under the ice. Inside, what has taken your place comes down to the warm.
    chimney(t) {
      const turn = ease(t, 2.4, 5.2), hang = ease(t, 5, 8);
      Object.assign(s, { fire: .75 - .4 * ease(t, 4, 6) + .45 * ease(t, 7.5, 10), reveal: 1 - .75 * ease(t, .5, 4.5), visitor: me, near: 1 - .12 * turn });
      me.faded = .35 * turn;
      if (t < 6) shot([345, 226, 400], [0, 290, 745], turn); else shot([0, 290, 745], [0, 312, 655], ease(t, 6, 12));
      house(t);
      Object.assign(s, { hearth: 1, hang });
      chimney(t);
      s.hearth = 0;
      light(t);
    },
  };

  // Starts the scene of an ending on this canvas. It stops by itself when the canvas is no longer shown, or when another
  // begins. For those who asked for less motion it is a picture: how the scene ends.
  let playing = 0, edge = null;
  s.art = (cv, kind, saved) => {
    const g = cv.getContext("2d"), w = cv.width = 640, h = cv.height = 400, mine = ++playing, cues = [...s.cues[kind] || []];
    const scene = SCENES[kind];
    if (PICTURES.includes(kind) && !pictures[kind]) { const i = pictures[kind] = new Image(); i.src = `end/${kind}.webp`; }
    let start = 0, drawn = -1e9;
    s.acting = true;
    const step = ms => {
      if (mine !== playing) return;
      if (!cv.getClientRects().length) { s.acting = false; return; }
      requestAnimationFrame(step);
      // Thirty times a second is enough, and once a second when nothing moves.
      if (document.hidden || ms - drawn < (calm.matches ? 1000 : 30)) return;
      start ||= ms;
      // Time does not run while the page is away.
      if (drawn > 0 && ms - drawn > 1500) start += ms - drawn;
      drawn = ms;
      const t = (ms - start) / 1000;
      while (cues.length && cues[0][0] <= t) { const [, name] = cues.shift(); s.oncue?.(kind, name); }
      paint(g, w, h, kind, scene, saved, calm.matches ? 60 : t);
    };
    requestAnimationFrame(step);
  };
  function paint(g, w, h, kind, scene, saved, t) {
    const was = [c, W, H, at, box], state = { ...s }, own = pictures[kind];
    [c, W, H] = [g, w, h];
    Object.assign(s, REST);
    try {
      c.globalAlpha = 1; c.fillStyle = "#070303"; c.fillRect(0, 0, W, H);
      if (own?.complete && own.naturalWidth) {
        const k = Math.max(W / own.naturalWidth, H / own.naturalHeight) * (1.08 - .08 * ease(t, 0, 9)), x = own.naturalWidth * k, y = own.naturalHeight * k;
        c.drawImage(own, (W - x) / 2, (H - y) / 2, x, y);
      } else scene(t, saved);
      if (!edge) {
        edge = canvas(160, 100); const e = edge.getContext("2d"), dark = e.createRadialGradient(80, 50, 38, 80, 50, 100);
        dark.addColorStop(0, "rgba(8,3,3,0)"); dark.addColorStop(1, "rgba(8,3,3,.9)");
        e.fillStyle = dark; e.fillRect(0, 0, 160, 100);
      }
      c.drawImage(edge, 0, 0, W, H);
      const dark = 1 - ease(t, 0, 1);
      if (dark) { c.fillStyle = `rgba(7,3,3,${dark})`; c.fillRect(0, 0, W, H); }
    } finally {
      Object.assign(s, state);
      [c, W, H, at, box] = was;
    }
  }

  let last = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!W || document.hidden || s.paused || s.acting) { before = ms; return; }   // the scene of an ending covers the room
    judge(ms);
    if (s.low && ms - drawnAt < 30) return;
    drawnAt = ms;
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
    house(t);
    if (s.hearth) chimney(t);
    if (s.entering) comingIn(t);
    c.restore();
    light(t); veil(t); overlay(t);
  }
  // The room, the night behind the door, and the door.
  function house(t) {
    kindle(t);
    if (Stage.ready) {
      stage(t, true, gather(t));
      // What is on the glass itself, on this side of the ice.
      const v = s.visitor;
      if (v && !s.second && s.near > .01 && s.entering !== v && noticed(v) && v.detail === "hand") { c.save(); glazed(); c.clip(); hand(v); c.restore(); }
      if (s.palm) palm();
      motes(t);
      return;
    }
    room();
    drawNight(t);
    if (s.palm) palm();
    const j = calm.matches ? 0 : s.shake * Math.sin(t * 90) * 4;
    // An opening door swings on its left hinge.
    c.save();
    c.translate(box.x + j, 0); c.scale(1 - s.ajar * .72, 1); c.translate(-box.x, 0);
    // The ice is on the glass, so it swings with the door. It clears a little when there is something to see.
    if (!s.frost) glass(t);
    if (s.frost) { c.globalAlpha = 1 - s.thaw * .75; frost(); c.globalAlpha = 1; }
    // The night's shade on whoever is behind the glass.
    c.fillStyle = `rgba(20,30,50,${.14 * (1 - s.dawn)})`; glazed(); c.fill();
    door();
    c.restore();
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
