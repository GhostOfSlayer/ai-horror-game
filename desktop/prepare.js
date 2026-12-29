// Copies ../game into app/ and saves the Google Fonts beside it, so that nothing is loaded from outside.
const fs = require("fs"), path = require("path");
const app = path.join(__dirname, "app");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const get = async url => {
  const r = await fetch(url, { headers: { "user-agent": UA } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r;
};
(async () => {
  fs.rmSync(app, { recursive: true, force: true });
  fs.cpSync(path.join(__dirname, "..", "game"), app, { recursive: true });
  const page = path.join(app, "index.html");
  let html = fs.readFileSync(page, "utf8");
  const link = html.match(/<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com[^"]+)">/);
  if (!link) throw new Error("font link not found");
  let css = await (await get(link[1].replace(/&amp;/g, "&"))).text();
  fs.mkdirSync(path.join(app, "fonts"));
  const urls = [...new Set(css.match(/https:\/\/fonts\.gstatic\.com[^)]+/g))];
  for (const [i, url] of urls.entries()) {
    fs.writeFileSync(path.join(app, "fonts", `${i}.woff2`), Buffer.from(await (await get(url)).arrayBuffer()));
    css = css.split(url).join(`${i}.woff2`);
  }
  fs.writeFileSync(path.join(app, "fonts", "fonts.css"), css);
  html = html.replace(link[0], '<link rel="stylesheet" href="fonts/fonts.css">').replace(/<link rel="preconnect"[^>]*>\n?/g, "");
  fs.writeFileSync(page, html);
  console.log(`app/ ready, ${urls.length} font files`);
})().catch(e => { console.error(e.message); process.exit(1); });
