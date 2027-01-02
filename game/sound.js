// Web Audio. The claws, the laugh and the telephone are recordings (see sounds/CREDITS.md); the rest is
// made in code, which also stands in when a recording cannot be loaded.
const Sound = (() => {
  let ac, out, noise, bed, drone, blaze, quiet = 0, level = 1, soft = false;
  const RECORDINGS = ["claws1", "claws2", "claws3", "laugh", "ring", "scream1", "scream2"], tapes = {}, heads = {};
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
        .then(buffer => {
          tapes[name] = buffer;
          // An mp3 begins with a moment of silence. What has to land with a picture starts after it.
          const d = buffer.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .06) i++;
          heads[name] = i / buffer.sampleRate;
        }).catch(() => {});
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
  let lastCry = 0;
  const cry = (loud, len) => {
    const name = `scream${lastCry = lastCry === 1 ? 2 : 1}`;
    if (!tapes[name]) return false;
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = tapes[name]; s.playbackRate.value = .96 + Math.random() * .08;
    g.gain.setValueAtTime(loud, t); g.gain.setValueAtTime(loud, t + len - .02); g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(g).connect(out); s.start(t, heads[name]); s.stop(t + len);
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
  // A place round the house, from the left (-1) to the right (1). It goes through the bed, so that a hush takes it too.
  const place = side => {
    const pan = ac.createStereoPanner?.();
    if (!pan) return bed;
    pan.pan.value = side; pan.connect(bed);
    return pan;
  };
  // Noise or a note that rises and falls softly at a place, through one filter.
  const far = (src, type, freq, q, peak, at, len, to, rise = .3) => {
    const f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + len * rise); g.gain.exponentialRampToValueAtTime(.0001, at + len);
    src.connect(f).connect(g).connect(to);
    src.start(at); src.stop(at + len);
  };
  const air = () => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; return s; };
  const note = (type, from, to, at, len) => {
    const o = ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
    return o;
  };
  // What is heard round the house now and then. None of it is a knock or a step, which mean something in the game.
  const AROUND = [
    (t, to) => far(air(), "lowpass", 340, .7, .28, t, 1.6, to),                                                     // snow sliding off the roof
    (t, to) => far(note("sawtooth", 118, 92, t, .7), "bandpass", 620, 5, .12, t, .7, to),                           // a beam
    (t, to) => { for (const at of [0, .34, 1.3]) far(note("sawtooth", 430, 270, t + at, .18), "lowpass", 800, 1, .045, t + at, .18, to, .15); },   // a dog, far off
    (t, to) => far(air(), "bandpass", 520 + Math.random() * 300, 3, .3, t, 2.8, to, .5),                            // wind on that side
    (t, to) => far(note("sine", 2350, 2300, t, .5), "highpass", 900, .7, .035, t, .5, to, .03),                     // ice
  ];
  // A few bars on something like a lyra, over one held note, in the mode of the old songs.
  const PHRASES = {
    night: [[0, 1, 2, 1, 0], [4, 3, 2, 1, 2], [2, 3, 4, 3, 2, 1, 0]],
    low: [[2, 1, 0]], warm: [[0, 2, 3, 4]], dawn: [[0, 2, 4, 5, 4, 5]],
  };
  const SCALE = [293.66, 311.13, 369.99, 392, 440, 587.33];
  const play = (kind, loud) => {
    let t = ac.currentTime + .1;
    const notes = pick(PHRASES[kind]), begun = t;
    notes.forEach((n, i) => {
      const len = i === notes.length - 1 ? 2.4 : .55 + Math.random() * .35, hz = SCALE[n];
      const o = note("sawtooth", hz * .985, hz, t, .12), shake = ac.createOscillator(), depth = ac.createGain();
      shake.frequency.value = 5.4; depth.gain.value = hz * .009; shake.connect(depth).connect(o.frequency);
      shake.start(t); shake.stop(t + len);
      far(o, "lowpass", 1500, 2.2, loud, t, len, bed, .25);
      t += len * .9;
    });
    for (const hz of [146.83, 220]) far(note("triangle", hz, hz, begun, 1), "lowpass", 600, .7, loud * .5, begun, t - begun + 2, bed);
  };
  let nextSound = 0, nextTune = 0;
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
    // Called while a night goes on. It keeps its own time: a sound every while, and seldom a tune.
    around: ready(() => {
      const t = ac.currentTime;
      nextSound ||= t + 6; nextTune ||= t + 20;
      if (t < quiet) return;
      if (t >= nextSound) { pick(AROUND)(t, place((Math.random() < .5 ? -1 : 1) * (.45 + Math.random() * .5))); nextSound = t + 9 + Math.random() * 14; }
      if (t >= nextTune) { play("night", soft ? .025 : .035); nextTune = t + 50 + Math.random() * 45; }
    }),
    tune: ready(kind => play(kind, .06)),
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
    // A piece of the same voice, behind the glass.
    bark: ready(() => cry(.5 * jolt(), .42)),
    slam: ready(() => { const t = ac.currentTime; const k = jolt(); tone("sine", 180, 40, k, t, .4); hiss("bandpass", 1500, .8, k, t, .3); for (const f of [440, 466]) tone("sawtooth", f, f * .8, .14 * k, t, .35); }),
    // The face: everything at once, at full strength from the first instant, and cut off as sharply. Two recordings,
    // so that it is not the same one each time.
    scream: ready(() => {
      const t = ac.currentTime, k = jolt();
      if (cry(.9 * k, 1.2)) { tone("sine", 95, 30, .3 * k, t, .9); return; }
      hiss("bandpass", 1300, .7, .9 * k, t, 1.3);
      for (const f of [233, 311, 622, 659]) tone("sawtooth", f * 1.7, f * .7, .16 * k, t, 1.3);
      tone("sine", 90, 28, .9 * k, t, 1.5);
    })
  };
})();
