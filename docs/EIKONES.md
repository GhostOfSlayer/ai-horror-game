# Εικόνες που λείπουν · prompts για το Google Flow

> Παλιό: από τη μεγάλη αλλαγή της όψης τα πρόσωπα φτιάχνονται με κώδικα (`docs/tainia/src/stage/people.js`) και δεν χρειάζονται έτοιμες εικόνες.

Ώσπου να φτιαχτούν, το παιχνίδι τις ζωγραφίζει με κώδικα ή τις παραλείπει. Δεν χρειάζεται καμία για να παίζεται.

## Πώς τις φτιάχνεις
- Σε κάθε prompt ανέβασε για αναφορά ύφους το `game/room-night.webp` και, όπου υπάρχει πρόσωπο, το `game/faces/<όνομα>-calm.webp`.
- Βάλε το **κοινό ύφος** στην αρχή κάθε prompt. Τα prompts είναι στα αγγλικά γιατί έτσι αποδίδει καλύτερα το Flow.
- Ζήτα τις διαστάσεις ως αναλογία. Το τελικό μέγεθος και τη μετατροπή σε WebP τα κάνω εγώ.

**Κοινό ύφος:**
> Painterly realistic 3D illustration, Greek mountain village, winter night around Christmas, 1950s. Warm orange firelight from the lower left, cold blue moonlit snow light from the other side, deep shadows, muted earthy colours, soft film grain. No text, no watermark, no frame.

## 1. Ολόσωμοι γείτονες
Διαστάσεις 600x1200 (1:2), ενιαίο σκούρο φόντο για να κοπεί εύκολα, όλο το σώμα ως τα πόδια. Ανέβασε το αντίστοιχο πορτρέτο.

> Full-body standing portrait of exactly the same person as in the reference portrait, same face, same clothes, front view, arms at the sides, hands visible with five fingers, heavy winter boots with a little snow, plain very dark background.

| Αρχείο | Ποιος |
|---|---|
| `game/full/stathis.webp` | Στάθης |
| `game/full/lenio.webp` | Λενιώ (παιδί) |
| `game/full/vaso.webp` | Κυρα-Βάσω |
| `game/full/giorgis.webp` | Παπα-Γιώργης |
| `game/full/antonis.webp` | Αντώνης |
| `game/full/marina.webp` | Μαρίνα |
| `game/full/fotis.webp` | Φώτης |
| `game/full/elpida.webp` | Ελπίδα |
| `game/full/grandma.webp` | Γιαγιά |

## 2. Το δικό σου πρόσωπο (νύχτα 12)
`game/faces/self-calm.webp`, 900x900 (1:1).

> Head and shoulders portrait of a person in their early twenties seen through a frosty window at night, red wool scarf, dark hair dusted with snow, androgynous features half hidden by the scarf and shadow, tired calm eyes looking straight at the viewer.

## 3. Το δωμάτιο με ανοιχτή πόρτα
`game/room-open.webp`, 1080x840 (9:7). Ανέβασε το `game/room-night.webp`.

> Exactly the same room, same camera, same furniture and light as the reference image, but the wooden front door is wide open inward. Outside: deep snow, a narrow path, dark pine trees, falling snow, nobody there. A little snow has blown onto the floor.

## 4. Τα τέσσερα τέλη
1600x1000 (16:10). Το σημαντικό να είναι στο κέντρο, γιατί οι άκρες κόβονται. Αυτά έχουν ήδη θέση στο παιχνίδι: μπαίνουν μόλις τα ανεβάσεις.

**`game/end/keeper.webp`** (Ο φύλακας)
> The same cottage room at dawn. A big fire in the hearth, several villagers in winter clothes sitting and standing close around it, warming their hands, soft golden morning light entering from the window.

**`game/end/empty.webp`** (Το άδειο χωριό)
> The same cottage room, three empty old chairs with straw seats in front of an almost dead fire, the front door hanging open, snow drifting across the floor, cold blue light, nobody.

**`game/end/grandma.webp`** (Η Τριανταφυλλιά)
> View from inside the cottage: the door open, a young person with a red scarf stepping in from the snow into warm firelight, the morning sky pink behind them, an old woman's knitted shawl on a chair by the hearth.

**`game/end/chimney.webp`** (Η θέση στην καμινάδα)
> The cottage hearth seen from the room. A dark horned creature with long six-fingered hands climbing down the chimney into the warm firelight, and in the frosted window behind, the faint face of a person left outside. Frightening but not gory.
