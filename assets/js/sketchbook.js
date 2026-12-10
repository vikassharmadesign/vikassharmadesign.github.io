/* Sketchbook: a compact book that opens, with pages that bend over the spine as they turn. */
(function () {
  var root = document.querySelector("[data-sk]");
  if (!root) return;
  var N = +root.dataset.skN || 30;           /* pages */
  var SHEETS = Math.ceil(N / 2);             /* each sheet = front + back */
  var LAST = Math.floor((N - 1) / 2);         /* spreads 0..LAST, left = 2s, right = 2s+1 */
  var stage = root.querySelector("[data-sk-stage]");
  var count = root.querySelector("[data-sk-count]");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var src = function (i) { return i < 0 || i >= N ? "" : "assets/sk/p" + pad(i + 1) + ".webp"; };
  var thumb = function (i) { return "assets/sk/t" + pad(i + 1) + ".webp"; };
  var STRIPS = 16;

  /* ---------- DOM ---------- */
  var bk = document.createElement("div"); bk.className = "bk";
  bk.innerHTML =
    '<div class="bk-floor"></div><div class="bk-block"></div>' +
    '<div class="bk-pg bk-l"><div class="bk-face"></div></div>' +
    '<div class="bk-pg bk-r"><div class="bk-face"></div></div>' +
    '<canvas class="bk-turn" aria-hidden="true"></canvas>' +
    '<div class="bk-cover"><div class="bk-cv-f"><span class="sk-cover-t">Sketchbook</span><span class="sk-cover-n">Vikas Sharma</span><span class="sk-cover-hint">Click to open</span></div><div class="bk-cv-b"></div></div>';
  stage.appendChild(bk);
  var L = bk.querySelector(".bk-l"), R = bk.querySelector(".bk-r");
  var LF = L.firstChild, RF = R.firstChild;
  var turnEl = bk.querySelector(".bk-turn"), cover = bk.querySelector(".bk-cover");
  var oldCover = root.querySelector("[data-sk-cover]"); if (oldCover) oldCover.remove();
  cover.setAttribute("role", "button"); cover.tabIndex = 0; cover.setAttribute("aria-label", "Open the sketchbook");

  var block = bk.querySelector(".bk-block"), floor = bk.querySelector(".bk-floor");
  var cv = turnEl, cx = cv.getContext("2d"), PADX = 0, PADY = 0, DPR = 1;
  var imgCache = {};
  function getImg(i) {
    if (i < 0 || i >= N) return null;
    if (!imgCache[i]) { var im = new Image(); im.decoding = "async"; im.src = src(i); imgCache[i] = im; }
    return imgCache[i];
  }
  /* page bitmaps with rounded outer corners, made once per page and side */
  var faceCache = {};
  function face(i, side) {
    var key = i + side + W;
    if (faceCache[key]) return faceCache[key];
    var im = getImg(i), c = document.createElement("canvas"), w = Math.round(W * DPR), h = Math.round(H * DPR);
    c.width = w; c.height = h;
    var g = c.getContext("2d"), r = 14 * DPR;
    g.beginPath();
    if (side === "f") { g.moveTo(0, 0); g.lineTo(w - r, 0); g.quadraticCurveTo(w, 0, w, r); g.lineTo(w, h - r); g.quadraticCurveTo(w, h, w - r, h); g.lineTo(0, h); }
    else { g.moveTo(w, 0); g.lineTo(r, 0); g.quadraticCurveTo(0, 0, 0, r); g.lineTo(0, h - r); g.quadraticCurveTo(0, h, r, h); g.lineTo(w, h); }
    g.closePath(); g.clip();
    g.fillStyle = "#F3EEE2"; g.fillRect(0, 0, w, h);
    if (im && im.complete && im.naturalWidth) { g.drawImage(im, 0, 0, w, h); faceCache[key] = c; }
    return c;
  }
  /* ---------- state ---------- */
  var W = 300, H = 420, phone = false;
  var s = 0;            /* open spread: left = page 2s-1, right = page 2s */
  var c = 0;            /* cover open 0..1 */
  var sh = 0;           /* book x shift in px */
  var view = "r";       /* phone: which page of the spread is in frame */
  var turn = null;      /* {dir: 1|-1, t: 0..1, sheet} */
  var busy = false;

  function measure() {
    phone = window.innerWidth < 760;
    var sw = stage.clientWidth;
    if (phone) { W = Math.round(sw * 0.84); }
    else { var sh0 = Math.min(window.innerHeight * 0.7, 660); W = Math.round(Math.min((sh0 - 40) / 1.4, sw * 0.34)); }
    H = Math.round(W * 1.4);
    root.style.setProperty("--pw", W + "px");
    root.style.setProperty("--ph", H + "px");
    root.style.setProperty("--sw", (W / STRIPS) + "px");
    root.classList.toggle("is-phone", phone);
    DPR = Math.min(2, window.devicePixelRatio || 1); faceCache = {};
    PADX = Math.round(W * 0.15); PADY = Math.round(H * 0.16);
    cv.width = Math.round((2 * W + 2 * PADX) * DPR); cv.height = Math.round((H + 2 * PADY) * DPR);
    cv.style.left = -PADX + "px"; cv.style.top = -PADY + "px";
    cv.style.width = (2 * W + 2 * PADX) + "px"; cv.style.height = (H + 2 * PADY) + "px";
  }

  function setBg(el, i) { var u = src(i); el.style.backgroundImage = u ? "url(" + u + ")" : ""; el.classList.toggle("blank", !u); }
  function leftIdx(sp) { return 2 * sp < N ? 2 * sp : -1; }
  function rightIdx(sp) { return 2 * sp + 1 < N ? 2 * sp + 1 : -1; }

  function targetShift() {
    var closed = -W / 2;
    if (!phone) return closed * (1 - c);
    var open = view === "r" ? -W / 2 : W / 2;
    return closed + (open - closed) * c;
  }

  function render() {
    /* static pages */
    var ls = s, rs = s;
    if (turn) { if (turn.dir > 0) rs = s + 1; else ls = s - 1; }
    setBg(LF, leftIdx(ls)); setBg(RF, rightIdx(rs));
    /* while the cover swings, its inside shows the left page, so nothing pops in */
    L.style.visibility = c > 0.995 ? "visible" : "hidden";
    var cb = cover.querySelector(".bk-cv-b"), li = leftIdx(s);
    cb.style.backgroundImage = li >= 0 ? "url(" + src(li) + ")" : "";
    /* stack thickness on both sides */
    var lt = Math.min(ls + 1, 10), rt = Math.min(LAST - rs + 1, 10);
    L.style.setProperty("--n", lt); R.style.setProperty("--n", rt);
    var th = phone ? 1.2 : 1.7;
    block.style.left = (c > 0.995 ? -lt * th : W - 2) + "px"; block.style.right = (-rt * th) + "px";
    floor.style.left = (W * (1 - c)) + "px";
    block.style.bottom = (-Math.max(lt, rt) * th * 0.6 - 2) + "px";
    block.style.setProperty("--lt", lt); block.style.setProperty("--rt", rt);
    block.style.setProperty("--lt", c > 0.995 ? lt : 0);
    /* turning sheet */
    if (turn) { cv.style.display = "block"; drawTurn(turn.sheet, turn.t, turn.dir); }
    else cv.style.display = "none";
    /* cover */
    cover.style.transform = "translateZ(3px) rotateY(" + (-180 * c).toFixed(2) + "deg)";
    cover.style.visibility = c > 0.995 ? "hidden" : "visible";
    cover.style.zIndex = c > 0.5 ? 1 : 30;
    bk.style.transform = "translateX(" + sh.toFixed(1) + "px)";
    /* label */
    if (count) {
      if (c < 0.5) count.textContent = N + " pages";
      else if (phone) { var pi = view === "r" ? rightIdx(s) : leftIdx(s); count.textContent = pi < 0 ? N + " pages" : "Page " + (pi + 1) + " of " + N; }
      else { var a = leftIdx(s), b2 = rightIdx(s); count.textContent = a < 0 ? "Page " + (b2 + 1) + " of " + N : b2 < 0 ? "Page " + (a + 1) + " of " + N : "Pages " + (a + 1) + "–" + (b2 + 1) + " of " + N; }
    }
  }
  /* The turning page, drawn into one canvas column by column so it bends with no seams. */
  var COLS = 140, D = 2600;
  function drawTurn(sheet, t, dir) {
    var g = cx; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    var F = face(2 * sheet + 1, "f"), B = face(2 * sheet + 2, "b");
    var spineX = PADX + W, cy = PADY + H / 2;
    var theta = Math.PI * t, bend = Math.sin(Math.PI * t) * (phone ? 0.75 : 0.95) * (dir > 0 ? 1 : -1);
    var pts = [], x = 0, z = 0;
    for (var k = 0; k <= COLS; k++) {
      var u = k / COLS;
      var a = theta + bend * Math.pow(u, 1.6) * (1 - 0.35 * u);
      pts.push({ x: x, z: z, a: a });
      if (k < COLS) { x += Math.cos(a) * W / COLS; z += Math.sin(a) * W / COLS; }
    }
    var pr = function (p) { var s = D / (D - p.z); return { x: spineX + p.x * s, s: s }; };
    var P = pts.map(pr), sw = F.width / COLS;
    for (k = 0; k < COLS; k++) {
      var p0 = P[k], p1 = P[k + 1], front = p1.x >= p0.x - 0.01;
      var img = front ? F : B, sx = front ? k * sw : (COLS - k - 1) * sw;
      var x0 = Math.min(p0.x, p1.x), w = Math.abs(p1.x - p0.x) + 0.9, sc = (p0.s + p1.s) / 2, h = H * sc;
      g.drawImage(img, sx, 0, sw + 0.5, img.height, x0, cy - h / 2, w, h);
      var na = (pts[k].a + pts[k + 1].a) / 2, lit = Math.cos(na);
      var shade = front ? 0.32 * (1 - Math.max(0, lit)) : 0.26 * (1 - Math.max(0, -lit));
      if (shade > 0.01) { g.fillStyle = "rgba(40,32,16," + shade.toFixed(3) + ")"; g.fillRect(x0, cy - h / 2, w, h); }
    }
    /* sheet thickness on the free edge */
    var e0 = P[COLS - 1], e1 = P[COLS], eh = H * e1.s;
    g.fillStyle = "#DDD4BE"; g.fillRect(Math.min(e0.x, e1.x) + (e1.x > e0.x ? Math.abs(e1.x - e0.x) - 1.5 : 0), cy - eh / 2 + 10, 1.5, eh - 20);
    /* soft shadow the page casts on the page beneath */
    var reach = Math.sin(Math.PI * t) * W * 0.35, sx2 = dir > 0 ? spineX : spineX - reach;
    var gr = g.createLinearGradient(dir > 0 ? spineX : spineX, 0, dir > 0 ? spineX + reach : spineX - reach, 0);
    gr.addColorStop(0, "rgba(30,25,10,.14)"); gr.addColorStop(1, "rgba(30,25,10,0)");
    g.globalCompositeOperation = "destination-over"; g.fillStyle = gr;
    g.fillRect(Math.min(sx2, spineX), PADY, reach, H);
    g.globalCompositeOperation = "source-over";
  }
  function stack(dir, n) {
    var out = [], th = phone ? 1.1 : 1.6;
    for (var k = 1; k <= Math.max(1, n); k++) out.push((dir * k * th).toFixed(1) + "px " + (k * th * 0.55).toFixed(1) + "px 0 " + (k % 2 ? "#E6DFCC" : "#D8D0BA"));
    out.push((dir * 6) + "px 22px 30px -12px rgba(20,30,15,.35)");
    return out.join(",");
  }

  /* ---------- animation ---------- */
  function tween(dur, step, done) {
    if (reduced) { step(1); if (done) done(); return; }
    var t0 = performance.now();
    (function f(now) {
      var p = Math.min(1, (now - t0) / dur), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      step(e); render();
      if (p < 1) requestAnimationFrame(f); else if (done) done();
    })(t0);
  }

  function openBook(v) {
    if (busy) return; busy = true;
    var c0 = c, s0 = sh;
    if (v) { view = "l"; }
    var c1 = v ? 1 : 0;
    root.classList.toggle("is-open", v);
    cover.setAttribute("aria-label", v ? "Close the sketchbook" : "Open the sketchbook");
    tween(1000, function (e) { c = c0 + (c1 - c0) * e; sh = s0 + (targetShift() - s0) * e; }, function () { busy = false; if (!v) { s = 0; render(); } });
  }

  function flip(dir, from, done) {
    /* dir 1: forward (sheet s goes right -> left). dir -1: back (sheet s-1 goes left -> right) */
    if (dir > 0 && s >= LAST) return done && done();
    if (dir < 0 && s <= 0) return done && done();
    busy = true;
    if (!turn) turn = { dir: dir, sheet: dir > 0 ? s : s - 1, t: dir > 0 ? 0 : 1 };
    warmAround(s + dir);
    var t0 = from != null ? from : turn.t, t1 = dir > 0 ? 1 : 0;
    var sh0 = sh, v1 = phone ? (dir > 0 ? "l" : "r") : view;
    var shTo = phone ? (v1 === "r" ? -W / 2 : W / 2) : sh;
    tween(Math.max(260, 760 * Math.abs(t1 - t0)), function (e) { turn.t = t0 + (t1 - t0) * e; sh = sh0 + (shTo - sh0) * e; }, function () {
      s += dir; turn = null; view = v1; busy = false; render(); if (done) done();
    });
  }
  function ready(sheet) { var a = getImg(2 * sheet + 1), b = getImg(2 * sheet + 2); return (!a || (a.complete && a.naturalWidth)) && (!b || (b.complete && b.naturalWidth)); }
  function cancel() {
    if (!turn) return;
    busy = true; var t0 = turn.t, t1 = turn.dir > 0 ? 0 : 1;
    tween(320, function (e) { turn.t = t0 + (t1 - t0) * e; }, function () { turn = null; busy = false; render(); });
  }
  function slideTo(v) {
    if (busy) return; busy = true; var sh0 = sh; view = v; var to = targetShift();
    tween(520, function (e) { sh = sh0 + (to - sh0) * e; }, function () { busy = false; });
  }

  function next() {
    if (busy) return; if (c < 0.5) return openBook(true);
    if (phone) { if (view === "l" && rightIdx(s) >= 0) return slideTo("r"); return flip(1); }
    flip(1);
  }
  function prev() {
    if (busy || c < 0.5) return;
    if (phone) { if (view === "r") return slideTo("l"); return flip(-1); }
    flip(-1);
  }
  function jump(pageIdx) {
    s = Math.floor(pageIdx / 2); view = pageIdx % 2 ? "r" : "l"; turn = null;
    if (c < 0.5) { openBook(true); } else { sh = targetShift(); render(); }
  }

  /* ---------- input ---------- */
  cover.addEventListener("click", function () { if (c < 0.5) openBook(true); });
  cover.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); openBook(c < 0.5); } });
  root.querySelector("[data-sk-close]").addEventListener("click", function () { openBook(c < 0.5); });
  root.querySelector("[data-sk-prev]").addEventListener("click", prev);
  root.querySelector("[data-sk-next]").addEventListener("click", next);

  var drag = null;
  stage.addEventListener("pointerdown", function (ev) {
    if (busy || c < 0.5 || ev.button > 0 || ev.target.closest(".bk-cover")) return;
    var r = bk.getBoundingClientRect(), spine = r.left + r.width / 2;
    drag = { x0: ev.clientX, y0: ev.clientY, side: ev.clientX > spine ? 1 : -1, moved: 0, started: false, v: 0, lx: ev.clientX, lt: performance.now() };
    stage.setPointerCapture(ev.pointerId);
  });
  stage.addEventListener("pointermove", function (ev) {
    if (!drag) return;
    var dx = ev.clientX - drag.x0; drag.moved = Math.max(drag.moved, Math.abs(dx));
    var now = performance.now(); drag.v = (ev.clientX - drag.lx) / Math.max(1, now - drag.lt); drag.lx = ev.clientX; drag.lt = now;
    if (phone || drag.moved < 8) return;
    var dir = dx < 0 ? 1 : -1;
    if (!drag.started) {
      if ((dir > 0 && s >= LAST) || (dir < 0 && s <= 0)) return;
      drag.started = true; drag.dir = dir; turn = { dir: dir, sheet: dir > 0 ? s : s - 1, t: dir > 0 ? 0 : 1 }; warmAround(s + dir);
    }
    var p = Math.max(0, Math.min(1, Math.abs(dx) / (W * 1.7)));
    turn.t = drag.dir > 0 ? p : 1 - p; render();
  });
  function up() {
    if (!drag) return; var d = drag; drag = null;
    if (phone) {
      if (d.moved > 30) { if (d.lx < d.x0) next(); else prev(); }
      else if (d.moved < 8) { if (d.x0 > stage.getBoundingClientRect().left + stage.clientWidth / 2) next(); else prev(); }
      return;
    }
    if (d.started) {
      var prog = d.dir > 0 ? turn.t : 1 - turn.t, fling = d.dir > 0 ? d.v < -0.4 : d.v > 0.4;
      if (prog > 0.35 || fling) flip(d.dir, turn.t); else cancel();
    } else if (d.moved < 8) { if (d.side > 0) next(); else prev(); }
  }
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);

  var inView = false;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting && es[0].intersectionRatio > 0.4; }, { threshold: [0, 0.4, 1] }).observe(stage);
  document.addEventListener("keydown", function (ev) {
    if (!zoomV.hidden) { if (ev.key === "Escape") closeZoom(); return; }
    if (!gridV.hidden) { if (ev.key === "Escape") closeGrid(); return; }
    if (!inView) return;
    if (ev.key === "ArrowRight") { ev.preventDefault(); next(); }
    if (ev.key === "ArrowLeft") { ev.preventDefault(); prev(); }
  });

  /* ---------- grid ---------- */
  var gridV = document.querySelector("[data-sk-gridview]"), gl = gridV.querySelector("ol");
  for (var g = 0; g < N; g++) {
    var li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.dataset.i = g; b.setAttribute("aria-label", "Go to page " + (g + 1));
    b.innerHTML = '<img src="' + thumb(g) + '" alt="" loading="lazy"><span>' + (g + 1) + "</span>";
    li.appendChild(b); gl.appendChild(li);
  }
  gl.addEventListener("click", function (ev) { var bb = ev.target.closest("button"); if (!bb) return; closeGrid(); jump(+bb.dataset.i); });
  function closeGrid() { gridV.hidden = true; document.documentElement.classList.remove("sk-lock"); }
  root.querySelector("[data-sk-grid]").addEventListener("click", function () { gridV.hidden = false; document.documentElement.classList.add("sk-lock"); gridV.querySelector(".sk-x").focus(); });
  gridV.querySelector("[data-sk-gridclose]").addEventListener("click", closeGrid);
  gridV.addEventListener("click", function (ev) { if (ev.target === gridV) closeGrid(); });

  /* ---------- zoom ---------- */
  var zoomV = document.querySelector("[data-sk-zoomview]"), zin = zoomV.querySelector(".sk-zoom-in");
  function openZoom() {
    var list = c < 0.5 ? [0] : phone ? [view === "r" ? rightIdx(s) : leftIdx(s)] : [leftIdx(s), rightIdx(s)];
    zin.innerHTML = list.filter(function (i) { return i >= 0; }).map(function (i) { return '<img src="' + src(i) + '" alt="Sketchbook page ' + (i + 1) + '">'; }).join("");
    zoomV.hidden = false; document.documentElement.classList.add("sk-lock"); zoomV.querySelector(".sk-x").focus();
  }
  function closeZoom() { zoomV.hidden = true; document.documentElement.classList.remove("sk-lock"); }
  root.querySelector("[data-sk-zoom]").addEventListener("click", openZoom);
  zoomV.querySelector("[data-sk-zoomclose]").addEventListener("click", closeZoom);
  zoomV.addEventListener("click", function (ev) { if (ev.target === zoomV || ev.target === zin) closeZoom(); });

  function warmAround(sp) { for (var q = 2 * sp - 3; q <= 2 * sp + 4; q++) getImg(q); }
  /* preload the next few pages quietly */
  var warm = function () { for (var i = 0; i < Math.min(N, 8); i++) getImg(i); };
  if ("requestIdleCallback" in window) requestIdleCallback(warm); else setTimeout(warm, 1500);

  window.addEventListener("resize", function () { measure(); sh = targetShift(); render(); });
  measure(); sh = targetShift(); render();
})();
