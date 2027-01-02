<div align="center">

# Until Epiphany · Ως τα Φώτα

**Someone is knocking. It has your neighbour's voice.**

A mobile horror game from Greek folklore, in English and Greek.

[![Play now](https://img.shields.io/badge/▶_Play_now_·_Παίξε_τώρα-ff6a2b?style=for-the-badge)](https://ghostofslayer.github.io/ai-horror-game/)

![Three screens of the game: grandma's notebook, a visitor at the window with two neighbours already by the fire, and the title screen](docs/media/banner.jpg)

[English](#the-story) · [Ελληνικά](#η-ιστορία)

</div>

## The story

Christmas, at your grandmother's house, high in the mountains. The snow has closed the road. From tonight until Epiphany, every night someone will ask you to let them in. Not all of them are human.

## How to play

1. **Listen.** The visitor tells you who they are.
2. **Ask.** Grandma's notebook tells you how to unmask them.
3. **Decide.** Open or send them away, before the fire dies.

Twelve nights, four endings, progress saved on your phone. Pick your language on the first screen or in Settings.

🎧 Best with headphones, in a dark room. Contains sudden scares.

## Η ιστορία

Χριστούγεννα, στο σπίτι της γιαγιάς, ψηλά στο βουνό. Ο δρόμος έκλεισε από το χιόνι. Από απόψε ως τα Φώτα, κάθε νύχτα κάποιος θα ζητάει να του ανοίξεις. Δεν είναι όλοι άνθρωποι.

## Πώς παίζεται

1. **Άκου.** Ο επισκέπτης σου λέει ποιος είναι.
2. **Ρώτα.** Το τετράδιο της γιαγιάς λέει πώς θα τον ξεσκεπάσεις.
3. **Αποφάσισε.** Του ανοίγεις ή τον διώχνεις, πριν σβήσει η φωτιά.

## Τι έχει

- 12 νύχτες, καθεμία με κάτι καινούργιο, δικό της ουρανό και δική της αυγή
- Όποιον σώζεις τον βλέπεις να κάθεται δίπλα στο τζάκι
- 4 διαφορετικά τέλη
- Δεύτερο παιχνίδι με άλλη σειρά και κρυφές σελίδες, και «Σημερινή νύχτα» ίδια για όλους
- Πληκτρολόγιο και πλήρης οθόνη στον υπολογιστή
- Αποθήκευση της προόδου στο κινητό σου
- Δωμάτιο, άνθρωποι, χιόνι, πάγος και φλόγες φτιαγμένα σε 3D με κώδικα, χωρίς έτοιμα μοντέλα

🎧 Παίζεται καλύτερα με ακουστικά, σε σκοτεινό δωμάτιο. Έχει ξαφνικά τρομάγματα.

## Credits · Συντελεστές

- **Game, story and claw recordings · Παιχνίδι, ιστορία και ήχοι από νύχια:** [GhostOfSlayer](https://github.com/GhostOfSlayer)
- **Room and people · Δωμάτιο και πρόσωπα:** rendered from this project's own code, written with AI (Claude) · από κώδικα του ίδιου του project, γραμμένο με AI (Claude)
- **Room on devices without WebGL2 · Δωμάτιο σε συσκευές χωρίς WebGL2:** 3D render by an acquaintance of the creator, licence still missing · από γνωστό του δημιουργού, η άδεια λείπει ([details](game/CREDITS.md))
- **Scream · Κραυγή:** mixed from CC0 recordings · από ηχογραφήσεις CC0 ([sources](game/sounds/CREDITS.md))
- **Laugh · Γέλιο:** ["Evil Laughter"](https://opengameart.org/content/evil-laughter) by qubodup, CC0
- **Bell · Καμπανάκι:** ["100 CC0 SFX"](https://opengameart.org/content/100-cc0-sfx) by rubberduck, CC0
- **Fonts · Γραμματοσειρές:** GFS Didot, Literata (Google Fonts)

## License · Άδεια

The code is MIT. The story, text and art are all rights reserved, with a note about the pictures made with AI. See [LICENSE](LICENSE).

Ο κώδικας είναι MIT. Η ιστορία, τα κείμενα και τα γραφικά έχουν όλα τα δικαιώματα κατοχυρωμένα, με μια επιφύλαξη για τις εικόνες που έγιναν με AI. Δες το [LICENSE](LICENSE).

---

<details>
<summary><b>For developers</b></summary>

<br>

Plain HTML, CSS and JavaScript, no build step. To run locally, open `game/index.html`.

| File | What it does |
|---|---|
| `game/lang/en.js`, `game/lang/el.js` | All the words, per language |
| `game/nights.js` | What happens each night |
| `game/game.js` | Flow and saving |
| `game/scene.js` | Graphics |
| `game/stage.js`, `game/room/` | The room in layers of light |
| `game/people/` | The people, rendered by `docs/tainia/src/stage/people.js` |
| `game/sound.js` | Sound |

Test the whole game in both languages with `node test.js` (needs Playwright). The code contains spoilers.

The plan of the work is in `docs/PLANO_MEGALI.md`.

On GitHub Pages visitors answer with ready-made lines. Free AI answers only work when the game is opened inside Claude.

</details>
