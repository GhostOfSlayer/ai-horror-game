// Anonymous counts with GoatCounter (https://www.goatcounter.com): no cookies, no identifier, nothing
// the player wrote. A count is one image request that carries only a name such as "dawn-3".
// CODE is the game's own GoatCounter site. While it is empty nothing is sent.
const Analytics = (() => {
  const CODE = "", ONCE_KEY = "dodeka-metrisi";
  // Never from a file or a test machine, without internet, inside claude.ai, or with Do Not Track.
  const allowed = ({ code = CODE, protocol, hostname, online, dnt, claude }) =>
    !!code && /^https?:$/.test(protocol) && !/^(localhost|127\.0\.0\.1|\[::1\])$|\.test$/.test(hostname) &&
    online !== false && !claude && dnt !== "1" && dnt !== "yes";
  const url = (name, code = CODE) => {
    const q = new URLSearchParams(name ? { p: `event-${name}`, t: name, e: "true" } : { p: "/", t: "Ως τα Φώτα" });
    return `https://${code}.goatcounter.com/count?${q}`;
  };
  // Without a name it counts a visit. A failure is swallowed: counting must never touch play.
  const send = name => {
    try {
      if (!allowed({ protocol: location.protocol, hostname: location.hostname, online: navigator.onLine, dnt: navigator.doNotTrack, claude: !!window.claude })) return;
      const img = new Image(1, 1);
      img.referrerPolicy = "no-referrer";
      img.src = url(name);
    } catch {}
  };
  // Only the first time on this phone, so that the numbers count players and not replays.
  const once = name => {
    try {
      const seen = JSON.parse(localStorage.getItem(ONCE_KEY) || "[]");
      if (seen.includes(name)) return;
      localStorage.setItem(ONCE_KEY, JSON.stringify([...seen, name]));
      send(name);
    } catch {}
  };
  addEventListener("appinstalled", () => once("install"));
  send();
  return { on: !!CODE, send, once, allowed, url };
})();
