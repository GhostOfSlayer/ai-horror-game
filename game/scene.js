// Draws the door, the window, the visitor and the firelight on one canvas.
const Scene = (() => {
  const cv = document.getElementById("view"), c = cv.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const s = { fire: 1, visitor: null, second: null, frost: false, near: 0, target: 0, shake: 0, scare: 0, dawn: 0, ajar: 0 };
  let W = 0, H = 0, room, door, box;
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
    room = layer(drawRoom);
    door = layer(drawDoor);
  }

  function drawRoom(g) {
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
    g.fillRect(w.x + w.w / 2 - 3, w.y, 6, w.h); g.fillRect(w.x, w.y + w.h * .55, w.w, 6);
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
      if (s.second) { figure(t, s.visitor, -.23, .8); figure(t, s.second, .23, .8); }
      else figure(t, s.visitor, 0, 1);
    }
    if (s.frost) {
      const ice = c.createRadialGradient(w.x + w.w / 2, w.y + w.h / 2, 0, w.x + w.w / 2, w.y + w.h / 2, w.h * .75);
      ice.addColorStop(0, "#c9dcd6ee"); ice.addColorStop(1, "#eef6f2");
      c.fillStyle = ice; c.fillRect(w.x, w.y, w.w, w.h);
    }
    c.fillStyle = "#eef4ef";
    for (const f of flakes) {
      const y = calm.matches ? f.y : (f.y + t * f.v) % 1, x = (f.x + (calm.matches ? 0 : Math.sin(t * .6 + f.y * 9) * .03) + 1) % 1;
      c.globalAlpha = .8;
      c.beginPath(); c.arc(b.x + x * b.w, b.y + y * b.h, f.r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }

  // The same hooded shape for everyone; only size and small movements differ.
  function figure(t, v, dx, scale) {
    const w = box.win, k = s.near, move = calm.matches ? 0 : 1;
    const size = w.h * (v.id === "lenio" ? .72 : 1) * (.55 + k * .45) * scale;
    const shiver = move * (v.shivers ? Math.sin(t * 34) * .7 : 0);
    c.save();
    c.globalAlpha = Math.min(1, k * 1.4);
    c.translate(w.x + w.w * (.5 + dx) + shiver, w.y + w.h * 1.04);
    const u = size;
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

  function face(k) {
    const r = rnd(9), u = Math.min(W, H * 1.2) * (.25 + k * .95), x = W / 2, y = H * .5;
    c.fillStyle = "#050202"; c.fillRect(0, 0, W, H);
    c.save(); c.translate(x, y);
    c.fillStyle = "#1d0f0c";
    for (const m of [-1, 1]) {
      c.beginPath(); c.moveTo(m * u * .3, -u * .12); c.quadraticCurveTo(m * u * .8, -u * .5, m * u * .68, u * .02); c.quadraticCurveTo(m * u * .5, u * .02, m * u * .3, u * .1); c.fill();
      c.fillStyle = "#3c2a20";
      c.beginPath(); c.moveTo(m * u * .14, -u * .36); c.quadraticCurveTo(m * u * .3, -u * .75, m * u * .1, -u * .9); c.quadraticCurveTo(m * u * .14, -u * .62, m * u * .02, -u * .38); c.fill();
      c.fillStyle = "#1d0f0c";
    }
    c.beginPath(); c.ellipse(0, 0, u * .4, u * .52, 0, 0, 7); c.fill();
    c.lineWidth = Math.max(1, u * .007);
    for (let i = 0; i < 230; i++) {
      const a = r() * 6.28, q = .74 + r() * .3, hx = Math.cos(a) * u * .4 * q, hy = Math.sin(a) * u * .52 * q;
      c.strokeStyle = r() > .6 ? "#5a3526" : "#120706";
      c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx * (1.15 + r() * .2), hy * 1.15 + u * .06); c.stroke();
    }
    c.fillStyle = "#4e2c21";
    c.beginPath(); c.ellipse(0, -u * .03, u * .27, u * .3, 0, 0, 7); c.fill();
    for (const m of [-1, 1]) {
      c.fillStyle = "#080202"; c.beginPath(); c.ellipse(m * u * .13, -u * .12, u * .1, u * .085, m * .3, 0, 7); c.fill();
      c.fillStyle = "#ff3b14"; c.beginPath(); c.arc(m * u * .125, -u * .115, u * .042, 0, 7); c.fill();
      c.fillStyle = "#fff0c8"; c.beginPath(); c.ellipse(m * u * .125, -u * .115, u * .03, u * .007, 0, 0, 7); c.fill();
      c.strokeStyle = "#1a0a07"; c.lineWidth = u * .035;
      c.beginPath(); c.moveTo(m * u * .03, -u * .17); c.lineTo(m * u * .25, -u * .25); c.stroke();
    }
    c.fillStyle = "#120504"; c.beginPath(); c.ellipse(-u * .03, u * .03, u * .02, u * .03, .4, 0, 7); c.ellipse(u * .03, u * .03, u * .02, u * .03, -.4, 0, 7); c.fill();
    const mh = u * (.05 + k * .15);
    c.fillStyle = "#1c0303"; c.beginPath(); c.ellipse(0, u * .22, u * .25, mh, 0, 0, 7); c.fill();
    c.fillStyle = "#d8c79b";
    for (let i = -5; i <= 5; i++) {
      const tx = i * u * .042, edge = Math.sqrt(1 - (tx / (u * .25)) ** 2) * mh;
      for (const m of [-1, 1]) {
        c.beginPath(); c.moveTo(tx - u * .02, u * .22 + m * edge); c.lineTo(tx + u * .02, u * .22 + m * edge); c.lineTo(tx + u * .004 * i, u * .22 + m * edge * (.25 + r() * .3)); c.fill();
      }
    }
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
    drawNight(t);
    const j = calm.matches ? 0 : s.shake * Math.sin(t * 90) * 4;
    // An opening door swings on its left hinge.
    c.save();
    c.translate(box.x + j, 0); c.scale(1 - s.ajar * .72, 1); c.translate(-box.x, 0);
    c.drawImage(door, 0, 0, W, H);
    c.restore();
    c.drawImage(room, 0, 0, W, H);
    light(t);
  }

  new ResizeObserver(resize).observe(cv);
  resize();
  requestAnimationFrame(frame);
  return s;
})();
