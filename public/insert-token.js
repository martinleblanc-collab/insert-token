/* Insert Token game stats: play time, load time, errors and your own steps.
   No cookies, no stored ids, nothing about who plays. Does nothing on localhost. https://www.inserttoken.games/guides/game-stats */
(function () {
  if (window.insertToken) return; // Games hosted on Insert Token already have this.
  var tag = document.currentScript, slug = tag && tag.getAttribute("data-game");
  var quiet = !slug || /^(localhost|127\.|\[::1\]|.*\.local$)/.test(location.hostname) || location.protocol === "file:";
  var total = 0, was = 0, fresh = 1, load, steps = [], errors = [], sent = {};
  window.insertToken = {
    event: function (name) {
      name = String(name).trim().slice(0, 40);
      if (!name || sent["s" + name] || steps.length > 30) return;
      sent["s" + name] = 1; steps.push(name);
    }
  };
  if (quiet) return;
  function problem(message) {
    message = String(message || "").slice(0, 200);
    if (!message || sent["e" + message] || errors.length > 4) return;
    sent["e" + message] = 1; errors.push(message);
  }
  addEventListener("error", function (e) { if (e.message) problem(e.message + (e.filename ? " (" + e.filename.split(/[?#]/)[0].split("/").pop() + ":" + e.lineno + ")" : "")); });
  addEventListener("unhandledrejection", function (e) { problem((e.reason && e.reason.message) || e.reason); });
  function loaded() { load = Math.round(performance.now()); }
  if (document.readyState === "complete") loaded(); else addEventListener("load", loaded);
  setInterval(function () { if (!document.hidden) total++; }, 1000);
  function send() {
    if (!fresh && total === was && !steps.length && !errors.length) return;
    navigator.sendBeacon(new URL("/session/" + slug, tag.src).href, JSON.stringify({ n: fresh, t: total, w: was, l: load, s: steps, e: errors }));
    fresh = 0; was = total; load = undefined; steps = []; errors = [];
  }
  addEventListener("visibilitychange", function () { if (document.hidden) send(); });
  addEventListener("pagehide", send);
})();
