/* THE LEGEND WITHIN: rain over the opening of the About page.
   Draws falling streaks on a canvas inside any element with data-rain. It stops when the storm effects
   are switched off in the footer, when the device asks for less motion, and when the opening is off screen. */
(function () {
  "use strict";
  var still = function () { return window.TLW_storm && TLW_storm.isStill(); };
  document.querySelectorAll("[data-rain]").forEach(function (host) {
    var c = document.createElement("canvas"), x = c.getContext("2d"), drops = [], w = 0, h = 0, seen = true, on = false, last = 0;
    c.setAttribute("aria-hidden", "true"); host.appendChild(c);
    function size() {
      var r = Math.min(devicePixelRatio || 1, 2); w = host.clientWidth; h = host.clientHeight; c.width = w * r; c.height = h * r; x.setTransform(r, 0, 0, r, 0, 0);
      var n = Math.round(w * h / 3400); drops = [];
      for (var i = 0; i < n; i++) drops.push(drop(Math.random() * h));
    }
    function drop(y) { var z = Math.random(); return { x: Math.random() * (w + 200) - 100, y: y, z: z, l: 10 + z * 26, v: 600 + z * 900 }; }
    function paint(dt) {
      x.clearRect(0, 0, w, h); x.lineCap = "round";
      drops.forEach(function (d) {
        d.y += d.v * dt; d.x -= d.v * dt * .16; if (d.y - d.l > h) { var n = drop(-40); d.x = n.x; d.y = n.y; d.z = n.z; d.l = n.l; d.v = n.v; }
        x.strokeStyle = "rgba(175,200,255," + (.1 + d.z * .26) + ")"; x.lineWidth = .6 + d.z * .9;
        x.beginPath(); x.moveTo(d.x, d.y); x.lineTo(d.x + d.l * .16, d.y - d.l); x.stroke();
      });
    }
    function loop(t) { if (!seen || still() || document.hidden) { on = false; return; } paint(Math.min(.05, (t - last) / 1000 || 0)); last = t; requestAnimationFrame(loop); }
    function wake() { if (!on && seen && !still()) { on = true; last = performance.now(); requestAnimationFrame(loop); } }
    function rest() { if (still()) x.clearRect(0, 0, w, h); else wake(); }
    size(); new ResizeObserver(function () { size(); if (still()) x.clearRect(0, 0, w, h); }).observe(host);
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; wake(); }).observe(host);
    document.addEventListener("visibilitychange", wake);
    new MutationObserver(rest).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    wake();
  });
})();
