// Web Audio. The claws, the laugh and the telephone are recordings (see sounds/CREDITS.md); the rest is
// made in code, which also stands in when a recording cannot be loaded.
const Sound = (() => {
  let ac, out, noise, bed, drone, blaze, quiet = 0, level = 1, soft = false;
  const RECORDINGS = ["claws1", "claws2", "claws3", "laugh", "ring"], tapes = {};
  const set = (volume, calm) => { level = volume; soft = calm; if (out) out.gain.value = .8 * level; };
  const jolt = () => soft ? .3 : 1;
  const start = () => {
    if (ac) return void ac.resume();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    out = ac.createGain();
    out.gain.value = .8 * level;
    out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    bed = ac.createGain(); bed.connect(out);   // all that goes on by itself, so that it can stop at once
    wind(); under();
    for (const name of RECORDINGS)
      fetch(`sounds/${name}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
        .then(data => new Promise((done, failed) => ac.decodeAudioData(data, done, failed)))
        .then(buffer => { tapes[name] = buffer; }).catch(() => {});
  };
  // Plays one recording, a little faster or slower each time so that it never sounds quite the same.
  const tape = (name, loud, spread = .08, away = false) => {
    if (!tapes[name]) return false;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = tapes[name]; s.playbackRate.value = 1 - spread / 2 + Math.random() * spread; g.gain.value = loud;
    if (away) { g.gain.setValueAtTime(loud * .8, ac.currentTime); g.gain.exponentialRampToValueAtTime(.02, ac.currentTime + s.buffer.duration); }
    s.connect(g).connect(out); s.start();
    return true;
  };
  const CLAWS = ["claws1", "claws2", "claws3"];
  let lastClaws;
  const env = (g, peak, at, len) => {
    g.gain.setValueAtTime(.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + .008);
    g.gain.exponentialRampToValueAtTime(.0001, at + len);
  };
  const hiss = (type, freq, q, peak, at, len) => {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    env(g, peak, at, len);
    s.connect(f).connect(g).connect(out);
    s.start(at, Math.random() * 3); s.stop(at + len);
  };
  const tone = (type, from, to, peak, at, len) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + len);
    env(g, peak, at, len);
    o.connect(g).connect(out);
    o.start(at); o.stop(at + len);
  };
  function wind() {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    const lfo = ac.createOscillator(), depth = ac.createGain();
    s.buffer = noise; s.loop = true;
    f.type = "bandpass"; f.frequency.value = 380; f.Q.value = 2.5;
    g.gain.value = .16;
    lfo.frequency.value = .09; depth.gain.value = 190;
    lfo.connect(depth).connect(f.frequency);
    s.connect(f).connect(g).connect(bed);
    s.start(); lfo.start();
  }
  // The body of the fire, and two low notes a little apart that beat against each other when things are bad.
  function under() {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), low = ac.createGain();
    s.buffer = noise; s.loop = true; f.type = "lowpass"; f.frequency.value = 210;
    blaze = low.gain; blaze.value = 0;
    s.connect(f).connect(low).connect(bed); s.start();
    const g = ac.createGain(); drone = g.gain; drone.value = 0; g.connect(bed);
    for (const hz of [73.4, 77.1, 110.4]) { const o = ac.createOscillator(); o.type = "triangle"; o.frequency.value = hz; o.connect(g); o.start(); }
  }
  // Rises and falls slowly, unlike a knock.
  const swell = (freq, q, peak, at, len) => {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + len * .45); g.gain.exponentialRampToValueAtTime(.0001, at + len);
    s.connect(f).connect(g).connect(out); s.start(at, Math.random() * 2); s.stop(at + len);
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const ready = fn => (...a) => { if (ac && ac.state === "running") fn(...a); };
  return {
    start, set,
    // start() brings the sound back.
    pause: () => { ac?.suspend(); },
    resume: () => { ac?.resume(); },
    knock: ready(() => { const t = ac.currentTime; tone("sine", 130, 48, .9, t, .22); hiss("lowpass", 700, 1, .5, t, .09); }),
    // How strong the fire is and how tense the moment, both from 0 to 1.
    mood: ready((fire, tension) => {
      const t = ac.currentTime;
      blaze.setTargetAtTime(.05 + fire * .3, t, 1); drone.setTargetAtTime(tension * (soft ? .03 : .075), t, 1.5);
    }),
    // Someone breathing on the other side of the door. The same for everyone, because it proves nothing.
    breath: ready((loud = .16) => { const t = ac.currentTime; swell(820, 1.4, loud, t, 1.1); swell(520, 1.6, loud * .8, t + 1.25, 1.5); }),
    crackle: ready(() => ac.currentTime > quiet && hiss("highpass", 1800 + Math.random() * 2500, 1, .05 + Math.random() * .08, ac.currentTime, .03)),
    murmur: ready(p => tone("triangle", p * (.92 + Math.random() * .16), p * .85, .07, ac.currentTime, .08)),
    log: ready(() => { const t = ac.currentTime; hiss("lowpass", 420, 1, .7, t, .2); hiss("highpass", 2500, 1, .15, t + .1, .5); }),
    gust: ready(() => hiss("bandpass", 600, 1, .7, ac.currentTime, 1.6)),
    // Claws on wood: each stroke is many tiny splinters over the dull body of the door.
    scratch: ready(() => {
      lastClaws = pick(CLAWS.filter(n => n !== lastClaws));
      if (tape(lastClaws, 1.1, .14)) return;
      for (let i = 0; i < 3; i++) {
        const t = ac.currentTime + i * .42;
        hiss("lowpass", 520, .7, .35, t, .3);
        for (let k = 0; k < 26; k++) hiss("bandpass", 1500 - k * 32 + Math.random() * 500, 1.1, .12 + Math.random() * .4, t + k * .012 + Math.random() * .008, .014 + Math.random() * .012);
      }
    }),
    // A broken laugh that moves away from the door.
    laugh: ready(away => {
      if (tape("laugh", .9, .08, away)) return;
      let t = ac.currentTime + .1;
      for (let i = 0; i < 11; i++) {
        const base = (i % 4 === 3 ? 390 : 300 - i * 9) * (.93 + Math.random() * .14), loud = .55 * Math.pow(.88, i);
        for (const [formant, share] of [[750, 1], [1250, .7], [2600, .25]]) {
          const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
          o.type = "sawtooth";
          o.frequency.setValueAtTime(base * 1.18, t); o.frequency.exponentialRampToValueAtTime(base * .8, t + .13);
          f.type = "bandpass"; f.frequency.value = formant; f.Q.value = 6;
          env(g, loud * share * 2, t, .13);
          o.connect(f).connect(g).connect(out);
          o.start(t); o.stop(t + .14);
        }
        hiss("bandpass", 1600, 1, loud * .25, t, .06);
        t += .14 + i * .008 + Math.random() * .03;
      }
    }),
    // The old telephone: two rings of a small bell struck very fast.
    ring: ready(() => {
      if (tape("ring", .7, 0)) return;
      for (const at of [0, 1.3]) for (let k = 0; k < 17; k++) {
        const t = ac.currentTime + at + k * .05;
        tone("sine", 1320, 1320, .22, t, .09); tone("sine", 1670, 1670, .16, t, .09); tone("triangle", 2640, 2640, .05, t, .05);
      }
    }),
    // A boot in deep snow, from the left (-1) to the right (1).
    step: ready(side => {
      const t = ac.currentTime, pan = ac.createStereoPanner?.();
      if (pan) { pan.pan.value = side * .8; pan.connect(out); }
      for (const [freq, peak, at, len] of [[420, .5, 0, .12], [1500, .16, .03, .16], [900, .22, .13, .14]]) {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise; f.type = "bandpass"; f.frequency.value = freq * (.9 + Math.random() * .2); f.Q.value = .8;
        env(g, peak, t + at, len);
        s.connect(f).connect(g).connect(pan || out);
        s.start(t + at, Math.random() * 3); s.stop(t + at + len);
      }
    }),
    // Something heavy coming down the chimney: it slides, stops, and slides again.
    drag: ready(() => { let t = ac.currentTime; for (const len of [.7, .5, 1]) { hiss("lowpass", 260, 2, .9, t, len); hiss("bandpass", 950, 1.5, .14, t + .05, len); t += len + .15; } tone("sine", 70, 38, .7, t, .3); }),
    // The door shuts. Lower and shorter than a knock, with the bolt after it.
    shut: ready(() => { const t = ac.currentTime; tone("sine", 80, 34, .9, t, .3); hiss("lowpass", 380, 1, .6, t, .16); hiss("bandpass", 2300, 4, .3, t + .28, .05); }),
    creak: ready(() => tone("sawtooth", 95, 190, .08, ac.currentTime, 1.1)),
    // Night 8, someone is put out of the house. Silent until there is a recording: add sounds/door.mp3,
    // and "door" to RECORDINGS above and to the files in sw.js.
    putOut: ready(() => { tape("door", .9); }),
    // The wind stops. Silence is what makes the next sound land.
    hush: ready(sec => { const t = ac.currentTime; quiet = t + sec; const b = bed.gain; b.cancelScheduledValues(t); b.setTargetAtTime(.01, t, .06); b.setTargetAtTime(1, t + sec, .8); }),
    slam: ready(() => { const t = ac.currentTime; const k = jolt(); tone("sine", 180, 40, k, t, .4); hiss("bandpass", 1500, .8, k, t, .3); for (const f of [440, 466]) tone("sawtooth", f, f * .8, .14 * k, t, .35); }),
    scream: ready(() => {
      const t = ac.currentTime, k = jolt();
      hiss("bandpass", 1300, .7, .9 * k, t, 1.3);
      for (const f of [233, 311, 622, 659]) tone("sawtooth", f * 1.7, f * .7, .16 * k, t, 1.3);
      tone("sine", 90, 28, .9 * k, t, 1.5);
    })
  };
})();
