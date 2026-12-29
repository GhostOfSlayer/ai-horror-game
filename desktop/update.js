// The newest game on the web page, kept on this computer so that it also plays without internet.
const { app, net } = require("electron");
const fs = require("fs"), path = require("path");

const SOURCE = (!app.isPackaged && process.env.OSTAFOTA_SOURCE) || "https://ghostofslayer.github.io/ai-horror-game/game/";
const BUNDLED = path.join(__dirname, "app");
const versionIn = text => text.match(/VERSION = "([\w.-]+)"/)?.[1] || "";
const versionOf = dir => { try { return versionIn(fs.readFileSync(path.join(dir, "feedback.js"), "utf8")); } catch { return ""; } };
const store = () => path.join(app.getPath("userData"), "versions");

// The folder to play from: the newest of what came with the program and what was downloaded since.
function newest() {
  let best = BUNDLED;
  try {
    for (const name of fs.readdirSync(store())) {
      const dir = path.join(store(), name);
      if (!name.endsWith(".part") && versionOf(dir) > versionOf(best)) best = dir;
    }
  } catch {}
  return best;
}

async function get(file, tag) {
  const r = await net.fetch(`${SOURCE}${file}?v=${tag}`, { cache: "no-store", signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${r.status} ${file}`);
  return Buffer.from(await r.arrayBuffer());
}

// Downloads the web version if it is newer than `current` and returns its folder, otherwise `current`.
// The list of files is the one the web page keeps for offline play (FILES in sw.js). The page reads it,
// inside its sandbox, so that nothing downloaded is ever run with the program's own rights.
async function update(current, page) {
  const tag = Date.now();
  const version = versionIn(String(await get("feedback.js", tag)));
  if (!version) throw new Error("no version");
  if (version <= versionOf(current)) return current;
  const list = String(await get("sw.js", tag)).match(/const FILES = (\[[\s\S]*?);\s*\nself\./)?.[1];
  if (!list) throw new Error("no file list");
  const files = (await page.executeJavaScript(list)).filter(f => f !== "./");
  const dir = path.join(store(), version), part = dir + ".part";
  fs.rmSync(part, { recursive: true, force: true });
  for (const file of files) {
    const to = path.join(part, file);
    if (!to.startsWith(part + path.sep)) throw new Error("bad file name");
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, await get(file, tag));
  }
  if (versionOf(part) !== version) throw new Error("the page changed while downloading");
  fs.cpSync(path.join(BUNDLED, "fonts"), path.join(part, "fonts"), { recursive: true });
  const index = path.join(part, "index.html");
  fs.writeFileSync(index, fs.readFileSync(index, "utf8").replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^"]*">/, '<link rel="stylesheet" href="fonts/fonts.css">'));
  fs.rmSync(dir, { recursive: true, force: true });
  fs.renameSync(part, dir);
  return dir;
}

module.exports = { newest, update, versionOf };
