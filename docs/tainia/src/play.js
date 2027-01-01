// Η προβολή: παίζει σε αληθινό χρόνο και χαμηλώνει μόνη της την ανάλυση όπου η κάρτα δεν προλαβαίνει.
const words = document.getElementById("w"), btn = document.getElementById("m"); let scale = .6, begun = 0, playing = false, last = 0, slow = [];
window.film = { ready: false, render: (t, w, h, spp, shutter) => { playing = false; draw(t, w, h, spp, shutter); gl.finish(); return cv.toDataURL("image/png").slice(22); } };
let ac; function sound() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); score(ac, ac.destination, ac.currentTime + .05); } catch {} }
function frame(ms) {
  if (!playing) return; const t = (ms - begun) / 1000; if (t >= DUR) { playing = false; words.textContent = "Ξανά"; btn.className = ""; return; }
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.min(1920, cv.clientWidth * dpr), w = Math.max(160, Math.round(W * scale / 2) * 2), h = Math.round(w * 9 / 32) * 2; draw(Math.max(0, t), w, h);
  slow.push(ms - last); last = ms; if (slow.length >= 8) { const a = slow.sort((a, b) => a - b)[4]; slow = []; if (a > 40) scale = Math.max(.2, scale * Math.max(.6, Math.sqrt(30 / a))); else if (a < 21) scale = Math.min(1, scale * 1.08); }
  requestAnimationFrame(frame);
}
btn.onclick = () => { if (!film.ready || playing) return; btn.className = "off"; sound(); playing = true; requestAnimationFrame(ms => { begun = last = ms; frame(ms); }); };
if (!ok) words.textContent = "Αυτή η συσκευή δεν μπορεί να σχεδιάσει το φιλμ. Δες το βίντεο.";
else { compile(); const ext = gl.getExtension("KHR_parallel_shader_compile"); const wait = () => { if (ext && !Object.values(P).every(p => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR))) return setTimeout(wait, 60); init(new URLSearchParams(location.search).get("tex") | 0 || 2048); film.ready = true; words.textContent = "Πάτα για να αρχίσει"; }; setTimeout(wait, 30); }
