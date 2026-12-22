// The «Σχόλια» button: a report the player sends by hand. Nothing leaves the phone by itself.
// Loaded before the game's other scripts, so that their errors are caught too.
const Feedback = (() => {
  const VERSION = "2026-12-22k", KEY = "dodeka-anafora", PROGRESS = "dodeka-nychtes";
  // The creator's Google Form. ENTRY is the id of its one paragraph question; while it is empty the form is not used.
  const FORM = "https://docs.google.com/forms/d/e/1FAIpQLSes2E4ivP0yNxDI9VYMwXjvhB7DpwrixTgNWERWJrpbGFJcBQ/formResponse", ENTRY = "entry.1951739835";
  const WORDS = {
    el: { open: "Σχόλια", title: "Στείλε σχόλιο", intro: "Γράψε τι έγινε. Μαζί στέλνονται οι τελευταίες κινήσεις στο παιχνίδι, ό,τι έγραψες στους επισκέπτες και στοιχεία της συσκευής. Τίποτα δεν φεύγει αν δεν το στείλεις εσύ.",
      comment: "Το σχόλιό σου", details: "Δες τι θα σταλεί", send: "Στείλε", copy: "Αντιγραφή", copied: "Αντιγράφηκε. Επικόλλησέ το σε ένα μήνυμα.", manual: "Πάτα παρατεταμένα στο κείμενο και αντίγραψέ το.", close: "Πίσω στο παιχνίδι",
      introForm: "Γράψε τι έγινε και πάτα «Στείλε». Η αναφορά πάει στον δημιουργό του παιχνιδιού μέσω Google Forms, μαζί με τις τελευταίες κινήσεις, ό,τι έγραψες στους επισκέπτες και στοιχεία της συσκευής.", sent: "Στάλθηκε. Ευχαριστούμε!", failed: "Δεν στάλθηκε. Πάτα «Αντιγραφή» και στείλε το με μήνυμα." },
    en: { open: "Feedback", title: "Send feedback", intro: "Say what happened. Your latest moves in the game, what you typed to the visitors and some details about your device go with it. Nothing leaves unless you send it.",
      comment: "Your comment", details: "See what will be sent", send: "Send", copy: "Copy", copied: "Copied. Paste it into a message.", manual: "Press and hold the text to copy it.", close: "Back to the game",
      introForm: "Say what happened and tap “Send”. The report goes to the game's creator through Google Forms, with your latest moves, what you typed to the visitors and some details about your device.", sent: "Sent. Thank you!", failed: "It did not go through. Tap “Copy” and send it in a message." }
  };
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const log = saved.log || [], errors = saved.errors || [];
  const keep = (list, line, max) => {
    list.push(line.slice(0, 400));
    list.splice(0, list.length - max);
    try { localStorage.setItem(KEY, JSON.stringify({ log, errors })); } catch {}
  };
  const rec = line => keep(log, line, 80);
  const time = () => new Date().toTimeString().slice(0, 8);
  const fail = what => keep(errors, `${VERSION} ${time()} ${what}`, 10);
  // Only the file name, never the full address of the page.
  addEventListener("error", e => fail(`${e.message} @ ${(e.filename || "").split("/").pop()}:${e.lineno}`));
  addEventListener("unhandledrejection", e => fail(`promise: ${e.reason?.message || e.reason}`));
  rec(`=== ${time()} ${VERSION} ===`);

  const $ = id => document.getElementById(id);
  const lang = () => document.documentElement.lang === "en" ? "en" : "el";
  function report() {
    let progress = "";
    try { progress = localStorage.getItem(PROGRESS) || ""; } catch {}
    const end = $("end").hidden ? "" : $("endTitle").textContent;
    return [
      "ΩΣ ΤΑ ΦΩΤΑ: αναφορά",
      `Σχόλιο: ${$("fbComment").value.trim() || "-"}`,
      `Έκδοση: ${VERSION} | Γλώσσα: ${lang()} | AI: ${$("ai").checked ? "ναι" : "όχι"}`,
      `Συσκευή: ${navigator.userAgent}`,
      `Οθόνη: ${innerWidth}x${innerHeight}`,
      `Φωτιά: ${$("fireBar").getAttribute("aria-valuenow") || "-"}${end ? ` | Οθόνη τέλους: ${end}` : ""}`,
      `Πρόοδος: ${progress || "-"}`,
      `Λάθη κώδικα: ${errors.length ? "\n" + errors.join("\n") : "κανένα"}`,
      "Τελευταίες κινήσεις:",
      ...log
    ].join("\n");
  }
  const refresh = () => { $("fbReport").value = report(); };
  function show() {
    const w = WORDS[lang()];
    for (const el of document.querySelectorAll("[data-fb]")) el.textContent = w[ENTRY && el.dataset.fb === "intro" ? "introForm" : el.dataset.fb];
    $("fbStatus").textContent = "";
    $("fbSend").hidden = !ENTRY && !navigator.share;
    $("fbSend").disabled = false;
    refresh();
    $("feedback").hidden = false;
    $("feedback").scrollTop = 0;
  }
  function manual() {
    $("fbDetails").open = true;
    $("fbReport").focus(); $("fbReport").select();
    $("fbStatus").textContent = WORDS[lang()].manual;
  }
  async function copy() {
    refresh();
    try { await navigator.clipboard.writeText($("fbReport").value); $("fbStatus").textContent = WORDS[lang()].copied; }
    catch { manual(); }
  }
  addEventListener("DOMContentLoaded", () => {
    const label = () => { $("fbOpen").textContent = WORDS[lang()].open; };
    label();
    new MutationObserver(label).observe(document.documentElement, { attributeFilter: ["lang"] });
    $("fbOpen").onclick = show;
    $("fbClose").onclick = () => { $("feedback").hidden = true; };
    $("fbComment").oninput = refresh;
    $("fbCopy").onclick = copy;
    $("fbSend").onclick = async () => {
      refresh();
      if (ENTRY) {
        // Google's answer cannot be read from another site, so only a failed connection is reported.
        $("fbSend").disabled = true;
        try {
          await fetch(FORM, { method: "POST", mode: "no-cors", body: new URLSearchParams({ [ENTRY]: $("fbReport").value }) });
          $("fbStatus").textContent = WORDS[lang()].sent; $("fbComment").value = "";
        } catch { $("fbStatus").textContent = WORDS[lang()].failed; $("fbSend").disabled = false; }
        return;
      }
      try { await navigator.share({ text: $("fbReport").value }); }
      catch (e) { if (e.name !== "AbortError") copy(); }
    };
  });
  return { rec, report, VERSION };
})();
