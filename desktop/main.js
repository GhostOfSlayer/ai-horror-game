// The game in its own window, served from inside the program so that it needs no internet.
const { app, BrowserWindow, protocol, net, shell, Menu } = require("electron");
const path = require("path");
const { pathToFileURL } = require("url");
const { newest, update } = require("./update");

protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

// Never kept in memory by the window, or a reload after an update would still show the old files.
const read = async file => {
  const r = await net.fetch(pathToFileURL(file).toString()), headers = new Headers(r.headers);
  headers.set("cache-control", "no-store");
  return new Response(r.body, { status: r.status, headers });
};

app.whenReady().then(() => {
  let root = newest(), win;
  protocol.handle("app", async request => {
    const name = decodeURIComponent(new URL(request.url).pathname);
    // The game's own "check for updates": the answer is the feedback.js of the version now on this computer.
    if (name === "/__update") {
      try { root = await update(root, win.webContents); } catch (e) { console.error(e.message); return new Response(null, { status: 503 }); }
      return read(path.join(root, "feedback.js"));
    }
    const file = path.join(root, name);
    if (!file.startsWith(root + path.sep)) return new Response(null, { status: 404 });
    return read(file);
  });
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({ width: 480, height: 900, useContentSize: true, backgroundColor: "#170b0a", title: "Ως τα Φώτα", autoHideMenuBar: true });
  // F11 for the whole screen, Esc to come back.
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); }
    else if (input.key === "Escape" && win.isFullScreen()) win.setFullScreen(false);
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("did-finish-load", () => {
    // Installing belongs to the web version.
    win.webContents.insertCSS("#install { display: none !important }");
    // The game asks for feedback.js to learn the newest version. Here that question goes to update.js.
    win.webContents.executeJavaScript(`{ const ask = window.fetch;
      window.fetch = (url, options) => ask(url === "feedback.js" && options?.cache === "no-store" ? "__update" : url, options); }`);
  });
  win.loadURL("app://game/index.html");
});
app.on("second-instance", () => { const [win] = BrowserWindow.getAllWindows(); if (win) { win.restore(); win.focus(); } });
app.on("window-all-closed", () => app.quit());
