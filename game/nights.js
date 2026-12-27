// The twelve nights: what happens, in order. The words are in lang/.
const one = id => ({ type: "one", id });
// Who knows whom well: by the fire, they are never wrong about each other.
const BOND = { stathis: "fotis", fotis: "stathis", lenio: "marina", marina: "lenio", vaso: "giorgis", giorgis: "vaso", antonis: "elpida", elpida: "antonis" };
// voice: so many questions for the whole night. The sieve and the fireside make up for what is missing: it is always
// enough with the sieve on the ninth, and with the sieve and a friend by the fire on the sixth.
// few: only two questions for each. The false ones then know both facts, so that two are enough with the fire or the sieve.
const NIGHTS = [
  { events: [one("stathis"), one("lenio"), one("vaso")] },
  { sieve: true, events: [one("giorgis"), one("antonis"), one("stathis")] },
  { events: [{ type: "pair", ids: ["marina", "elpida"] }, { type: "pair", ids: ["lenio", "antonis"] }] },
  { events: [{ type: "phone", id: "vaso" }, one("fotis"), { type: "phone", id: "giorgis" }] },
  { events: [one("elpida"), { type: "return" }, one("marina")] },
  { frost: true, voice: 5, events: [one("stathis"), one("fotis"), one("vaso")] },
  { few: true, carols: true, events: [one("lenio"), one("marina"), one("antonis")] },
  { few: true, events: [{ type: "inside" }] },
  { mute: true, voice: 2, events: [one("fotis"), one("stathis"), one("lenio")] },
  { few: true, events: [one("elpida"), { type: "grandma" }] },
  { few: true, events: [one("giorgis"), { type: "chimney" }] },
  { events: [{ type: "self" }] },
];
