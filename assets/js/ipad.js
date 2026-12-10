/* Digital: illustrations on an iPad screen, swipe like the Photos app. */
(function () {
  var root = document.querySelector("[data-dg]");
  if (!root) return;
  var screen = root.querySelector("[data-dg-screen]"), track = root.querySelector("[data-dg-track]");
  var slides = [].slice.call(track.children), N = slides.length;
  var title = root.querySelector("[data-dg-title]"), dotsEl = root.querySelector("[data-dg-dots]"), count = root.querySelector("[data-dg-count]");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var i = 0, x = 0, W = 1, anim = 0;

  for (var k = 0; k < N; k++) dotsEl.appendChild(document.createElement("i"));
  var dots = [].slice.call(dotsEl.children);

  function measure() { W = screen.clientWidth; set(-i * W); }
  function set(v) { x = v; track.style.transform = "translate3d(" + v.toFixed(1) + "px,0,0)"; }
  function label() {
    var img = slides[i].querySelector("img");
    title.textContent = img.alt;
    count.textContent = (i + 1) + " of " + N;
    dots.forEach(function (d, n) { d.classList.toggle("on", n === i); });
    /* warm the neighbours */
    [i - 1, i + 1, i + 2].forEach(function (n) { if (n >= 0 && n < N) { var im = slides[n].querySelector("img"); im.loading = "eager"; } });
  }
  function go(n) {
    i = Math.max(0, Math.min(N - 1, n)); label();
    var from = x, to = -i * W, t0 = performance.now(), dur = reduced ? 0 : 420;
    cancelAnimationFrame(anim);
    (function f(now) {
      var p = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - p, 3);
      set(from + (to - from) * e);
      if (p < 1) anim = requestAnimationFrame(f);
    })(t0);
  }

  /* drag / swipe with a little resistance at the ends */
  var drag = null;
  screen.addEventListener("pointerdown", function (ev) {
    if (ev.button > 0) return;
    cancelAnimationFrame(anim);
    drag = { x0: ev.clientX, y0: ev.clientY, s0: x, moved: 0, v: 0, lx: ev.clientX, lt: performance.now(), lock: null };
    screen.setPointerCapture(ev.pointerId);
  });
  screen.addEventListener("pointermove", function (ev) {
    if (!drag) return;
    var dx = ev.clientX - drag.x0, dy = ev.clientY - drag.y0;
    if (drag.lock === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) drag.lock = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (drag.lock !== "x") return;
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    var now = performance.now(); drag.v = (ev.clientX - drag.lx) / Math.max(1, now - drag.lt); drag.lx = ev.clientX; drag.lt = now;
    var v = drag.s0 + dx, min = -(N - 1) * W;
    if (v > 0) v *= 0.35; if (v < min) v = min + (v - min) * 0.35;
    set(v);
  });
  function up() {
    if (!drag) return; var d = drag; drag = null;
    if (d.lock !== "x") { if (d.moved < 6 && d.lock === null) openZoom(); return; }
    var f = -x / W, n = Math.round(f);
    if (d.v < -0.35) n = Math.ceil(f); else if (d.v > 0.35) n = Math.floor(f);
    go(n);
  }
  screen.addEventListener("pointerup", up);
  screen.addEventListener("pointercancel", up);
  screen.addEventListener("wheel", function (ev) {
    if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
    ev.preventDefault();
    clearTimeout(screen._w); cancelAnimationFrame(anim);
    var min = -(N - 1) * W; set(Math.max(min - 40, Math.min(40, x - ev.deltaX)));
    screen._w = setTimeout(function () { go(Math.round(-x / W)); }, 120);
  }, { passive: false });

  root.querySelector("[data-dg-prev]").addEventListener("click", function () { go(i - 1); });
  root.querySelector("[data-dg-next]").addEventListener("click", function () { go(i + 1); });

  var inView = false;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting && es[0].intersectionRatio > 0.4; }, { threshold: [0, 0.4, 1] }).observe(screen);
  document.addEventListener("keydown", function (ev) {
    if (!zoomV.hidden) { if (ev.key === "Escape") closeZoom(); if (ev.key === "ArrowRight") { go(i + 1); fillZoom(); } if (ev.key === "ArrowLeft") { go(i - 1); fillZoom(); } return; }
    if (!inView) return;
    if (ev.key === "ArrowRight") { ev.preventDefault(); go(i + 1); }
    if (ev.key === "ArrowLeft") { ev.preventDefault(); go(i - 1); }
  });

  var zoomV = document.querySelector("[data-dg-zoomview]"), zin = zoomV.querySelector(".sk-zoom-in");
  function fillZoom() { var im = slides[i].querySelector("img"); zin.innerHTML = '<img src="' + im.getAttribute("src") + '" alt="' + im.alt + '">'; }
  function openZoom() { fillZoom(); zoomV.hidden = false; document.documentElement.classList.add("sk-lock"); zoomV.querySelector(".sk-x").focus(); }
  function closeZoom() { zoomV.hidden = true; document.documentElement.classList.remove("sk-lock"); }
  root.querySelector("[data-dg-zoom]").addEventListener("click", openZoom);
  zoomV.querySelector("[data-dg-zoomclose]").addEventListener("click", closeZoom);
  zoomV.addEventListener("click", function (ev) { if (ev.target === zoomV || ev.target === zin) closeZoom(); });

  window.addEventListener("resize", measure);
  measure(); label();
})();
