// The twelve nights: what happens, in order. The words are in lang/.
const one = id => ({ type: "one", id });
// Who knows whom well: by the fire, they are never wrong about each other.
const BOND = { stathis: "fotis", fotis: "stathis", lenio: "marina", marina: "lenio", vaso: "giorgis", giorgis: "vaso", antonis: "elpida", elpida: "antonis" };
const NIGHTS = [
  { events: [one("stathis"), one("lenio"), one("vaso")] },
  { sieve: true, events: [one("giorgis"), one("antonis"), one("stathis")] },
  { events: [{ type: "pair", ids: ["marina", "elpida"] }, { type: "pair", ids: ["lenio", "antonis"] }] },
  { events: [{ type: "phone", id: "vaso" }, one("fotis"), { type: "phone", id: "giorgis" }] },
  { events: [one("elpida"), { type: "return" }, one("marina")] },
  { frost: true, events: [one("stathis"), one("fotis"), one("vaso")] },
  { carols: true, events: [one("lenio"), one("marina"), one("antonis")] },
  { events: [{ type: "inside" }] },
  { mute: true, events: [one("fotis"), one("stathis"), one("lenio")] },
  { events: [one("elpida"), { type: "grandma" }] },
  { events: [one("giorgis"), { type: "chimney" }] },
  { events: [{ type: "self" }] },
];
