// The game in its own window, served from inside the program so that it needs no internet.
const { app, BrowserWindow, protocol, net, shell, Menu } = require("electron");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "app");
protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

app.whenReady().then(() => {
  protocol.handle("app", request => {
    const file = path.join(ROOT, decodeURIComponent(new URL(request.url).pathname));
    if (!file.startsWith(ROOT + path.sep)) return new Response(null, { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({ width: 480, height: 900, useContentSize: true, backgroundColor: "#170b0a", title: "Ως τα Φώτα", autoHideMenuBar: true });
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
  // Installing and updating belong to the web version.
  win.webContents.on("did-finish-load", () => win.webContents.insertCSS("#install, #update, #update + * { display: none !important }"));
  win.loadURL("app://game/index.html");
});
app.on("second-instance", () => { const [win] = BrowserWindow.getAllWindows(); if (win) { win.restore(); win.focus(); } });
app.on("window-all-closed", () => app.quit());
