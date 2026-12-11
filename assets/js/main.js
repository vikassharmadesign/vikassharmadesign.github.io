/* Vikas Sharma · Portfolio interactions */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.remove("no-js");

  /* ---- Booking link: paste your Calendly (or similar) URL here ---- */
  var BOOKING_URL = "";
  document.querySelectorAll("[data-booking]").forEach(function (el) {
    if (BOOKING_URL) { el.href = BOOKING_URL; el.hidden = false; } else { el.hidden = true; }
  });
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 992px)");
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  /* ---- Page themes ---- */
  var LIGHT = { bg: "#F5F2EC", fg: "#363962", muted: "#6E6E7A", line: "#E6E3DC" };
  var DARK  = { bg: "#363962", fg: "#FFFFFF", muted: "#C9CBEA", line: "#595D8D" };
  var b = document.body.dataset;
  if (b.bg) LIGHT = { bg: b.bg, fg: b.fg, muted: b.muted, line: b.line };
  var base = LIGHT, hover = null;
  /* Homepage: Branding sits on yellow, Art direction on white */
  var YELLOW = { bg: "#FFD753", fg: "#0B0B0F", muted: "#4A4126", line: "#E2BC3E" };
  var WHITE  = { bg: "#FFFFFF", fg: "#1E2226", muted: "#5E666E", line: "#E3E7EA" };
  var zone2 = document.querySelector("[data-zone-white]");
  var zone3 = document.querySelector("[data-zone-green]");
  var GREEN = { bg: "#C9DCB8", fg: "#1B2418", muted: "#4E5C48", line: "#B3C8A2" };
  if (zone2) base = YELLOW;
  function isDarkBg(hex) { var n = parseInt(String(hex).slice(1), 16); return (((n >> 16) & 255) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) < 140; }

  function apply() {
    var t = hover || base;
    root.style.setProperty("--page-bg", t.bg);
    root.style.setProperty("--page-fg", t.fg);
    root.style.setProperty("--page-muted", t.muted);
    root.style.setProperty("--page-line", t.line);
    root.classList.toggle("theme-dark", zone2 ? isDarkBg(t.bg) : t !== LIGHT);
    root.classList.toggle("theme-yellow", t === YELLOW);
    root.classList.toggle("theme-green", t === GREEN);
    if (themeMeta) themeMeta.setAttribute("content", t.bg);
  }

  /* ---- Scroll: page turns dark once the bio section reaches mid-screen ---- */
  var zone = document.querySelector("[data-dark-zone]");
  if (zone) {
    var ticking = false;
    var check = function () {
      ticking = false;
      var vh = window.innerHeight;
      var lastZ = zone3 || zone2, lastRow = lastZ ? lastZ.querySelector("[data-work-list] > li:last-child .t") : null;
      var goDark = lastRow ? lastRow.getBoundingClientRect().bottom < vh * 0.25 && zone.getBoundingClientRect().top < vh * 0.75
                           : zone.getBoundingClientRect().top < vh * 0.55;
      var next = goDark ? DARK
        : zone3 && zone3.getBoundingClientRect().top < vh * 0.5 ? GREEN
        : zone2 ? (zone2.getBoundingClientRect().top < vh * 0.5 ? WHITE : YELLOW) : LIGHT;
      if (next !== base) { base = next; clearHover(); apply(); }
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(check); } }, { passive: true });
    window.addEventListener("resize", check);
    check();
  }

  /* ---- Hover: full-page colour + project art (desktop pointers only) ---- */
  /* Sound rule: browsers only allow sound after the visitor has clicked, tapped or
     pressed a key on the page. Before that the logo plays silently. */
  var userActive = false;
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
    window.addEventListener(ev, function () { userActive = true; }, { capture: true, passive: true });
  });
  function canSound() { return userActive || !!(navigator.userActivation && navigator.userActivation.hasBeenActive); }

  var arts = document.querySelectorAll(".art[data-art]");
  var activeId = null, leaveTimer = null;

  /* ---- Logo player: transparent frames drawn on a canvas + a separate sound track.
     First play: with sound (if the browser allows it). Then it loops silently while hovered. */
  function LogoPlayer(el) {
    var cv = el.querySelector("canvas"), ctx = cv.getContext("2d"), audio = el.querySelector("audio");
    var n = +el.dataset.frames, cols = +el.dataset.cols, size = +el.dataset.size, step = 1000 / (+el.dataset.fps || 20);
    var img = null, frame = 0, running = false, last = 0, raf = 0;
    function load() { if (img) return; img = new Image(); img.decoding = "async"; img.src = el.dataset.sprite; if (audio) audio.preload = "auto"; }
    function draw(i) {
      if (!img || !img.complete || !img.naturalWidth) return;
      ctx.clearRect(0, 0, size, size);
      var u = Math.min(i, (+el.dataset.last || n) - 1), cs = +el.dataset.cell || size;   /* frames past "last" hold the final drawing */
      ctx.drawImage(img, (u % cols) * cs, Math.floor(u / cols) * cs, cs, cs, 0, 0, size, size);
    }
    function tick(t) {
      if (!running) return;
      if (!last) last = t;
      while (t - last >= step) {
        last += step; frame++;
        if (frame >= n) frame = 0;          /* loop silently: the sound only plays on the first pass */
      }
      draw(frame);
      raf = requestAnimationFrame(tick);
    }
    this.load = load;
    this.play = function (withSound) {
      load();
      frame = 0; last = 0;
      if (reduced) { var hold = function () { draw(n - 1); }; if (img.complete) hold(); else img.onload = hold; return; }
      if (audio) {
        audio.pause();
        try { audio.currentTime = 0; } catch (err) {}
        if (withSound) { audio.muted = false; var p = audio.play(); if (p && p.catch) p.catch(function () {}); }
      }
      if (!running) { running = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
    };
    this.stop = function () {
      running = false; cancelAnimationFrame(raf);
      if (audio) { audio.pause(); try { audio.currentTime = 0; } catch (err) {} }
      ctx.clearRect(0, 0, size, size);
    };
  }

  arts.forEach(function (art) {
    var el = art.querySelector("[data-logo]");
    if (!el) return;
    var player = new LogoPlayer(el);
    art._logo = player;
    if (finePointer.matches) {
      var warm = function () { player.load(); };
      if ("requestIdleCallback" in window) requestIdleCallback(warm); else setTimeout(warm, 1200);
    }
    /* pointing at the logo replays it from the start, with sound if allowed */
    el.addEventListener("pointerenter", function () { if (art.classList.contains("is-active")) player.play(canSound()); });
  });

  /* Animated images restart from a copy held in memory: no network, no flicker */
  function replayImg(im) {
    if (!im._blob) { if (window.fetch && !im._fetching) { im._fetching = true; fetch(im.getAttribute('src')).then(function (r) { return r.blob(); }).then(function (b) { im._blob = b; replayImg(im); }).catch(function () {}); } return; }
    var u = URL.createObjectURL(im._blob), old = im._url;
    var pre = new Image(); pre.src = u;
    var swap = function () { im.src = u; im._url = u; if (old) setTimeout(function () { URL.revokeObjectURL(old); }, 1000); };
    if (pre.decode) pre.decode().then(swap, swap); else swap();
  }
  /* Videos fade in only once a frame is actually showing */
  document.querySelectorAll('.bg-art video').forEach(function (v) {
    var ready = function () { v.classList.add('ready'); };
    v.addEventListener('playing', ready); v.addEventListener('loadeddata', ready);
  });
  /* Warm every hover file in the background, in list order, once the page is idle (mouse devices only) */
  if (finePointer.matches && arts) {
    var warmAll = function () {
      var order = [];
      document.querySelectorAll('[data-work-list] [data-id]').forEach(function (li) { var a = document.querySelector('.art[data-art="' + li.dataset.id + '"]'); if (a) order.push(a); });
      var i = 0;
      var next = function () {
        if (i >= order.length) return;
        var a = order[i++], waits = [];
        a.querySelectorAll('img').forEach(function (im) {
          if (im.hasAttribute('data-replay') && !im._blob && window.fetch) waits.push(fetch(im.getAttribute('src')).then(function (r) { return r.blob(); }).then(function (b) { im._blob = b; }).catch(function () {}));
          else if (im.decode) waits.push(im.decode().catch(function () {}));
        });
        a.querySelectorAll('video').forEach(function (v) {
          if (v.preload !== 'auto') { v.preload = 'auto'; try { v.load(); } catch (e) {} }
          waits.push(new Promise(function (res) { if (v.readyState >= 3) return res(); var d = function () { res(); }; v.addEventListener('canplaythrough', d, { once: true }); v.addEventListener('error', d, { once: true }); setTimeout(d, 6000); }));
        });
        if (a._logo) a._logo.load();
        Promise.all(waits).then(function () { setTimeout(next, 60); });
      };
      next();
    };
    var kick = function () { if ('requestIdleCallback' in window) requestIdleCallback(warmAll, { timeout: 2500 }); else setTimeout(warmAll, 800); };
    if (document.readyState === 'complete') kick(); else window.addEventListener('load', kick);
  }

  function showArt(id) {
    if (!arts) return;
    arts.forEach(function (a) {
      var on = a.getAttribute("data-art") === id;
      var was = a.classList.contains("is-active");
      a.classList.toggle("is-active", on);
      if (a._logo) { if (on && !was) a._logo.play(canSound()); if (!on && was) a._logo.stop(); }
      if (on) a.querySelectorAll('iframe[data-src]').forEach(function (f) { if (!f.getAttribute('src')) f.setAttribute('src', f.dataset.src); });
      a.querySelectorAll('video[data-replay-video]').forEach(function (v) { if (on && !was) { if (v.preload === 'none') v.preload = 'auto'; try { v.currentTime = 0; } catch (e) {} var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else if (!on && was) { v.pause(); } });
      if (on && !was) a.querySelectorAll('img[data-replay]').forEach(replayImg);
    });
  }
  function clearHover() { hover = null; activeId = null; showArt(null); document.querySelectorAll('[data-work-list] .is-on').forEach(function (x) { x.classList.remove('is-on'); }); }
  function activate(li) {
    clearTimeout(leaveTimer);
    if (!finePointer.matches || base === DARK) return;
    var id = li.getAttribute("data-id");
    if (id === activeId) return;
    activeId = id;
    document.querySelectorAll('[data-work-list] [data-id]').forEach(function (x) { x.classList.toggle('is-on', x === li); });
    hover = { bg: li.dataset.bg, fg: li.dataset.fg, muted: li.dataset.muted, line: li.dataset.line };
    showArt(id);
    apply();
  }
  function reset() { clearTimeout(leaveTimer); clearHover(); apply(); }
  function leaveSoon() { clearTimeout(leaveTimer); leaveTimer = setTimeout(reset, 300); }

  /* Hover stays on while the pointer is over the project name OR any of its artwork pieces */
  document.querySelectorAll("[data-work-list] [data-id]").forEach(function (li) {
    var link = li.querySelector("a, .work-link") || li;
    link.addEventListener("pointerenter", function () { activate(li); });
    link.addEventListener("pointerleave", leaveSoon);
    link.addEventListener("focus", function () { activate(li); });
    link.addEventListener("blur", reset);
    var sub = li.querySelector(".hw-sub");
    if (sub) { sub.addEventListener("pointerenter", function () { if (activeId) clearTimeout(leaveTimer); }); sub.addEventListener("pointerleave", function () { if (activeId) leaveSoon(); }); }
  });
  document.querySelectorAll("[data-art-piece]").forEach(function (piece) {
    piece.addEventListener("pointerenter", function () { if (activeId) clearTimeout(leaveTimer); });
    piece.addEventListener("pointerleave", leaveSoon);
  });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") reset(); });
  if (finePointer.addEventListener) finePointer.addEventListener("change", reset);
  window.addEventListener("pageshow", reset);
  apply();

  /* ---- Character design hover: walk sits under the word "design" ---- */
  var ANCHORED = { cd: 1, mi: 0.78, ex: 1, pa: 1.25, dg: 1 };
  function placeCd(forId, dry) {
    var aid = forId || activeId;
    if (!ANCHORED[aid]) return;
    var cdArt = document.querySelector('.art[data-art="' + aid + '"]'), cdLi = document.querySelector('[data-work-list] [data-id="' + aid + '"]');
    if (!cdArt || !cdLi) return;
    var t = cdLi.querySelector(".t"), tn = t && t.firstChild;
    if (!tn || tn.nodeType !== 3) return;
    var txt = tn.textContent, rg = document.createRange();
    rg.setStart(tn, txt.lastIndexOf(" ") + 1); rg.setEnd(tn, txt.length);
    var w = rg.getBoundingClientRect(), tr = t.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var pad = Math.max(28, vh * 0.045);
    var k = ANCHORED[aid];
    var size = function (top) { return Math.max(170, Math.min(vw * 0.265 * k, vh * 0.56 * k, vh - top - 16)); };
    var top = tr.bottom + pad, cw = size(top);
    var sub = cdLi.querySelector(".hw-sub");
    if (sub) {
      /* sit beside the subtext if the hair clears its last word, otherwise drop below it */
      var subRight = 0, rr = document.createRange();
      sub.querySelectorAll("span").forEach(function (s) { rr.selectNodeContents(s); var q = rr.getClientRects(); for (var k = 0; k < q.length; k++) subRight = Math.max(subRight, q[k].right); });
      var cx = Math.max(w.left - cw * 0.08, subRight + 24 - cw * 0.12);
      if (cx - (w.left - cw * 0.08) > vw * 0.05 || cx + cw > vw * 0.985) {
        var sr = sub.getBoundingClientRect();
        top = Math.max(top, sr.top + sub.scrollHeight + 16 + pad); cw = size(top); cx = w.left - cw * 0.08;
      }
    } else var cx = w.left - cw * 0.08;
    if (aid === "cd") {
      /* walk sits on the right, under the title, in the same column as the Okay icon */
      top = tr.bottom - 4;
      var cRight = 0, r4 = document.createRange();
      cdLi.querySelectorAll(".hw-sub span").forEach(function (s) { r4.selectNodeContents(s); var q = r4.getClientRects(); for (var k4 = 0; k4 < q.length; k4++) cRight = Math.max(cRight, q[k4].right); });
      cx = cRight + 48;
      cw = Math.max(200, Math.min(vw * 0.32, vh * 0.66, vh - top - 12, vw * 0.975 - cx));
    }
    if (aid === "ex") {
      /* wide film loop: right of the subtext, just under the title */
      top = tr.bottom + 4;
      var eRight = 0, r3 = document.createRange();
      cdLi.querySelectorAll(".hw-sub span").forEach(function (s) { r3.selectNodeContents(s); var q = r3.getClientRects(); for (var k3 = 0; k3 < q.length; k3++) eRight = Math.max(eRight, q[k3].right); });
      cx = eRight + 48;
      cw = Math.max(260, Math.min(vw * 0.42, vw * 0.97 - cx));
    }
    if (aid === "dg") {
      var gRight = tr.right, r6 = document.createRange();
      cdLi.querySelectorAll(".hw-sub span").forEach(function (s) { r6.selectNodeContents(s); var q = r6.getClientRects(); for (var k6 = 0; k6 < q.length; k6++) gRight = Math.max(gRight, q[k6].right); });
      top = tr.top - tr.height * 1.6;
      var gh = Math.min(vh - top - 30, vh * 0.78);
      cw = Math.max(180, gh * 0.72); cx = Math.max(gRight + 70, vw * 0.66 - cw / 2);
      if (cx + cw > vw * 0.97) { cw = vw * 0.97 - cx; }
    }
    if (aid === "pa") {
      var pRight = tr.right, r5 = document.createRange();
      cdLi.querySelectorAll(".hw-sub span").forEach(function (s) { r5.selectNodeContents(s); var q = r5.getClientRects(); for (var k5 = 0; k5 < q.length; k5++) pRight = Math.max(pRight, q[k5].right); });
      cx = pRight + 8; top = tr.top - tr.height * 1.15;
      cw = Math.max(260, Math.min(vw * 0.56, vw * 0.99 - cx, (vh - top - 8) * 760 / 600));
    }
    if (aid === "mi") {
      /* icon sits on the right, under the end of the title, beside the subtext */
      top = tr.bottom - 4;
      var sRight = 0, r2 = document.createRange();
      cdLi.querySelectorAll(".hw-sub span").forEach(function (s) { r2.selectNodeContents(s); var q = r2.getClientRects(); for (var k2 = 0; k2 < q.length; k2++) sRight = Math.max(sRight, q[k2].right); });
      cx = sRight + 48;
      cw = Math.max(200, Math.min(vw * 0.32, vh * 0.66, vh - top - 12, vw * 0.955 - cx));
    }
    /* never sit on another title: slide right past any title it would cover */
    var ar = aid === "ex" ? 478 / 1120 : aid === "pa" ? 600 / 760 : aid === "dg" ? 1 / 0.72 : aid === "cd" ? 750 / 900 : 1;
    var others = [];
    document.querySelectorAll("[data-work-list] [data-id]").forEach(function (o) { if (o !== cdLi && (o.closest("[data-zone-white]") || o.closest("[data-zone-green]"))) others.push(o.querySelector(".t").getBoundingClientRect()); });
    for (var pass = 0; pass < 3; pass++) {
      others.forEach(function (r) {
        var ins = aid === "cd" ? 0.1 : 0.06;
        var y0 = top + cw * ar * 0.06, y1 = top + cw * ar * 0.94, x0 = cx + cw * ins;
        if (r.bottom > y0 && r.top < y1 && r.right + 28 > x0) {
          cx = Math.max(cx, r.right + 28 - cw * ins);
          cw = Math.max(160, Math.min(cw, vw * 0.975 - cx));
        }
      });
    }
    if (aid === "cd" && !dry) {
      /* match the Okay icon size, keep clear of the right edge */
      var tgt = Math.min(vw * 0.24, vh * 0.48) * 0.95 / 0.84; /* the loop leaves room round her: she fills 84% of the frame width */
      if (cw > tgt) { cx += (cw - tgt) / 2; cw = tgt; }
      if (cx + cw > vw * 0.975) cw = vw * 0.975 - cx;
    }
    /* floor: never reach into the next section */
    var info = document.querySelector(".home-info");
    var floor = Math.min(vh - 12, info ? info.getBoundingClientRect().top - 24 : vh);
    /* or the next section's pill, if one sits below this list */
    var myZone = cdLi.closest("[data-zone-white],[data-zone-green]");
    document.querySelectorAll(".hw-label").forEach(function (lb) { var t = lb.getBoundingClientRect().top; if (myZone && !myZone.contains(lb) && t > tr.bottom) floor = Math.min(floor, t - 20); });
    var arF = aid === "ex" ? 478 / 1120 : aid === "pa" ? 600 / 760 : aid === "dg" ? 1 / 0.72 : aid === "cd" ? 750 / 900 : 1;
    if (top + cw * arF > floor) { var ncw2 = Math.max(120, (floor - top) / arF); cx += (cw - ncw2) / 2; cw = ncw2; }
    if (dry) return { cx: cx, top: top, cw: cw };
    var st = cdArt.querySelector(".art-stage");
    st.style.setProperty("--cx", Math.round(cx) + "px");
    st.style.setProperty("--cy", Math.round(top) + "px");
    st.style.setProperty("--cw", Math.round(cw) + "px");
  }
  document.querySelectorAll('[data-work-list] [data-id="cd"], [data-work-list] [data-id="mi"], [data-work-list] [data-id="ex"], [data-work-list] [data-id="pa"], [data-work-list] [data-id="dg"]').forEach(function (cdLi) {
    /* follow the arrow and subtext as they open, then hold */
    var follow = function () { var end = Date.now() + 800; (function f() { placeCd(); if (Date.now() < end && ANCHORED[activeId]) requestAnimationFrame(f); })(); };
    cdLi.addEventListener("pointerenter", function () { requestAnimationFrame(follow); }, true);
    cdLi.addEventListener("focusin", function () { requestAnimationFrame(follow); });
  });
  window.addEventListener("scroll", function () { if (ANCHORED[activeId]) placeCd(); }, { passive: true });
  window.addEventListener("resize", placeCd);

  /* ---- Scroll reveal ---- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- Videos: only play while on screen ---- */
  var vids = document.querySelectorAll("video[data-autoplay]");
  if ("IntersectionObserver" in window) {
    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting && !reduced) e.target.play().catch(function () {}); else e.target.pause(); });
    }, { threshold: 0.25 });
    vids.forEach(function (v) { vo.observe(v); });
  }
})();

/* LinkedIn row: drag, buttons, keys */
(function(){
  document.querySelectorAll('[data-li-row]').forEach(function(row){
    var sec=row.closest('section'), prev=sec.querySelector('[data-li-prev]'), next=sec.querySelector('[data-li-next]');
    var isStrip=row.hasAttribute('data-strip');function step(){if(isStrip)return Math.round(row.clientWidth*0.8);var c=row.querySelector('.li-card');return c?c.getBoundingClientRect().width+16:300}
    function upd(){var m=row.scrollWidth-row.clientWidth-2;prev.disabled=row.scrollLeft<=2;next.disabled=row.scrollLeft>=m}
    prev.addEventListener('click',function(){row.scrollBy({left:-step()})});
    next.addEventListener('click',function(){row.scrollBy({left:step()})});
    row.addEventListener('keydown',function(ev){if(ev.key==='ArrowRight'){ev.preventDefault();row.scrollBy({left:step()})}else if(ev.key==='ArrowLeft'){ev.preventDefault();row.scrollBy({left:-step()})}});
    row.addEventListener('scroll',upd,{passive:true});window.addEventListener('resize',upd);upd();
    var down=false,sx=0,sl=0,moved=0;
    row.addEventListener('pointerdown',function(ev){if(ev.pointerType!=='mouse')return;down=true;moved=0;sx=ev.clientX;sl=row.scrollLeft});
    window.addEventListener('pointermove',function(ev){if(!down)return;var dx=ev.clientX-sx;moved=Math.max(moved,Math.abs(dx));if(moved>4)row.classList.add('dragging');row.scrollLeft=sl-dx});
    window.addEventListener('pointerup',function(){if(!down)return;down=false;if(row.classList.contains('dragging')){row.classList.remove('dragging');if(!isStrip){var w=step(),t=Math.round(row.scrollLeft/w)*w;row.scrollTo({left:t})}}});
  });
})();

/* Film sound toggle */
(function(){
  document.querySelectorAll('[data-sound]').forEach(function(b){
    var v=b.parentElement.querySelector('video');if(!v)return;
    b.addEventListener('click',function(){var on=v.muted;v.muted=!on;b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?'Sound on':'Sound off';if(on){v.play().catch(function(){})}});
  });
})();

/* Flip cards */
(function(){
  document.querySelectorAll('[data-flip]').forEach(function(b){
    b.addEventListener('click',function(){var on=b.classList.toggle('is-flipped');b.setAttribute('aria-pressed',on?'true':'false')});
  });
})();

/* Paged cards */
(function(){
  document.querySelectorAll('[data-pages]').forEach(function(c){
    var tr=c.querySelector('.pp-track'),n=tr.children.length,i=0,
        pv=c.querySelector('[data-pp-prev]'),nx=c.querySelector('[data-pp-next]'),
        ct=c.querySelector('.pp-count'),ds=c.querySelectorAll('.pd');
    function go(k){i=Math.max(0,Math.min(n-1,k));tr.style.transform='translateX('+(-100*i)+'%)';
      pv.disabled=i===0;nx.disabled=i===n-1;ct.textContent=(i+1)+' / '+n;
      ds.forEach(function(d,j){d.classList.toggle('on',j===i)});
      var im=tr.children[i];if(im&&im.loading==='lazy'){im.loading='eager'}}
    [pv,nx].forEach(function(b){b.addEventListener('pointerdown',function(e){e.stopPropagation()})});
    pv.addEventListener('click',function(e){e.stopPropagation();go(i-1)});
    nx.addEventListener('click',function(e){e.stopPropagation();go(i+1)});
    c.addEventListener('keydown',function(e){if(e.target.closest('.pp-btn')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();e.stopPropagation();go(i+(e.key==='ArrowRight'?1:-1))}});
  });
})();

/* Editing timeline panel */
(function(){
  document.querySelectorAll('[data-ae]').forEach(function(ae){
    var v=ae.querySelector('video'),D=parseFloat(ae.dataset.dur)||v.duration||1,
        ph=ae.querySelector('[data-ae-ph]'),tc=ae.querySelector('[data-ae-tc]'),
        rows=[].slice.call(ae.querySelectorAll('.ae-row')),sc=ae.querySelector('[data-ae-scrub2]'),
        ru=ae.querySelector('[data-ae-scrub]'),pl=ae.querySelector('[data-ae-play]'),sn=ae.querySelector('[data-ae-sound]');
    function pad(n){return (n<10?'0':'')+n}
    function draw(){var t=v.currentTime||0,w=sc.getBoundingClientRect().width;
      ph.style.transform='translateX('+(t/D*w)+'px)';
      var s=Math.floor(t),f=Math.floor((t-s)*30);tc.textContent='0:00:'+pad(s)+':'+pad(f);
      rows.forEach(function(r){var a=+r.dataset.in,b=+r.dataset.out;r.classList.toggle('on',t>=a&&t<b)})}
    function loop(){draw();if(!v.paused)requestAnimationFrame(loop)}
    v.addEventListener('play',function(){pl.textContent='❚❚';pl.setAttribute('aria-label','Pause');requestAnimationFrame(loop)});
    v.addEventListener('pause',function(){pl.textContent='▶';pl.setAttribute('aria-label','Play');draw()});
    v.addEventListener('seeked',draw);v.addEventListener('loadedmetadata',draw);window.addEventListener('resize',draw);
    pl.addEventListener('click',function(){v.paused?v.play().catch(function(){}):v.pause()});
    sn.addEventListener('click',function(){var on=v.muted;v.muted=!on;sn.setAttribute('aria-pressed',on?'true':'false');sn.textContent=on?'Sound on':'Sound off';if(on)v.play().catch(function(){})});
    function seek(ev){var r=sc.getBoundingClientRect(),x=Math.max(0,Math.min(r.width,ev.clientX-r.left));
      if(v.preload==='none'){v.preload='auto'}v.currentTime=x/r.width*D;draw()}
    [sc,ru].forEach(function(el){var down=false;
      el.addEventListener('pointerdown',function(e){down=true;el.setPointerCapture&&el.setPointerCapture(e.pointerId);seek(e)});
      el.addEventListener('pointermove',function(e){if(down)seek(e)});
      el.addEventListener('pointerup',function(){down=false});el.addEventListener('pointercancel',function(){down=false})});
    draw();
  });
})();

/* Sound toggles on strip videos and the app teaser */
(function(){
  document.querySelectorAll('[data-st-sound]').forEach(function(b){
    var v=(b.closest('.st-vid')||b.closest('figure')).querySelector('video');if(!v)return;
    b.addEventListener('pointerdown',function(e){e.stopPropagation()});
    b.addEventListener('click',function(e){e.stopPropagation();var on=v.muted;
      document.querySelectorAll('[data-st-sound][aria-pressed="true"]').forEach(function(o){if(o!==b){var ov=(o.closest('.st-vid')||o.closest('figure')).querySelector('video');ov.muted=true;o.setAttribute('aria-pressed','false');o.textContent='Sound off'}});
      v.muted=!on;b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?'Sound on':'Sound off';if(on)v.play().catch(function(){})});
  });
})();

/* Colour bands: tap to open on touch screens */
(function(){
  document.querySelectorAll('[data-bands] .band').forEach(function(b){
    b.addEventListener('click',function(){var on=!b.classList.contains('on');b.parentNode.querySelectorAll('.band').forEach(function(x){x.classList.remove('on')});if(on)b.classList.add('on')});
  });
})();

/* Photography tile: hard cuts between photos */
(function(){
  var t=document.querySelector('[data-cuts]'); if(!t) return;
  var ims=[].slice.call(t.querySelectorAll('.pcut')), blur=t.querySelector('.b-blur'), i=0, timer=null;
  var rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(k){ims.forEach(function(im,j){im.classList.toggle('on',j===k)}); if(blur) blur.style.backgroundImage='url('+ims[k].currentSrc+')';}
  ims.forEach(function(im){im.loading='eager'});
  if(blur) blur.style.backgroundImage='url('+ims[0].src+')';
  if(rm) return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){
    if(e.isIntersecting&&!timer){timer=setInterval(function(){i=(i+1)%ims.length;show(i)},900)}
    else if(!e.isIntersecting&&timer){clearInterval(timer);timer=null}
  })},{threshold:.2});
  io.observe(t);
})();

/* Replay tile animations on hover */
(function(){
  if(!window.matchMedia('(hover: hover)').matches) return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.bento .b').forEach(function(tile){
    var busy=false;
    tile.addEventListener('mouseenter',function(){
      if(busy||!tile.classList.contains('in')) return;
      busy=true; setTimeout(function(){busy=false},600);
      tile.getAnimations({subtree:true}).forEach(function(a){
        var t=a.effect&&a.effect.getTiming?a.effect.getTiming():{};
        if(t.iterations===Infinity) return;
        if(a.effect&&a.effect.target===tile) return;
        a.cancel(); a.play();
      });
      if(tile.classList.contains('b-colors')){
        tile.querySelectorAll('.band').forEach(function(b){b.style.transition='none';b.style.transform='translateY(105%)'});
        void tile.offsetWidth;
        tile.querySelectorAll('.band').forEach(function(b){b.style.transition='';b.style.transform=''});
      }
      var h=tile.querySelector('.b-heart');
      if(h){var s=h.getAttribute('src');h.setAttribute('src','');h.setAttribute('src',s.split('?')[0]+'?r='+Date.now())}
    });
  });
})();

/* MEWRR bento: counters, cat cuts, hover replay */
(function(){
  var root=document.querySelector('.mwbento'); if(!root) return;
  var rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function count(el){var to=parseFloat(el.dataset.to),dec=+(el.dataset.dec||0);if(rm){el.textContent=to.toFixed(dec);return}
    var t0=null;function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/1300);p=1-Math.pow(1-p,3);el.textContent=(to*p).toFixed(dec);if(p<1)requestAnimationFrame(f)}requestAnimationFrame(f)}
  root.querySelectorAll('.m').forEach(function(tile){
    var cs=tile.querySelectorAll('.cnt'); if(!cs.length) return;
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){cs.forEach(count);io.disconnect()}})},{threshold:.3}); io.observe(tile);
    tile.addEventListener('mouseenter',function(){if(tile.classList.contains('in'))cs.forEach(count)});
  });
  var cats=root.querySelector('.m-cats');
  if(cats&&!rm){var ims=cats.querySelectorAll('.ct'),i=0,tm=null;
    new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&!tm){tm=setInterval(function(){ims[i].classList.remove('on');i=(i+1)%ims.length;ims[i].classList.add('on')},900)}else if(!e.isIntersecting&&tm){clearInterval(tm);tm=null}})},{threshold:.2}).observe(cats);}
  if(!window.matchMedia('(hover: hover)').matches||rm) return;
  root.querySelectorAll('.m').forEach(function(tile){
    var busy=false;
    tile.addEventListener('mouseenter',function(){
      if(busy||!tile.classList.contains('in')) return; busy=true; setTimeout(function(){busy=false},600);
      tile.getAnimations({subtree:true}).forEach(function(a){var t=a.effect&&a.effect.getTiming?a.effect.getTiming():{};if(t.iterations===Infinity)return;a.cancel();a.play()});
      if(tile.classList.contains('m-core')||tile.classList.contains('m-prod')){tile.classList.add('rs');void tile.offsetWidth;requestAnimationFrame(function(){requestAnimationFrame(function(){tile.classList.remove('rs')})})}
    });
  });
})();

/* Character design: hard-cut flip tiles */
(function(){
  var rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-flip]').forEach(function(t){
    var ims=t.querySelectorAll('.fl'); if(ims.length<2||rm) return; var i=0,tm=null,ms=+t.dataset.flip||700;
    function step(){ims[i].classList.remove('on');i=(i+1)%ims.length;ims[i].classList.add('on')}
    new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&!tm){tm=setInterval(step,ms)}else if(!e.isIntersecting&&tm){clearInterval(tm);tm=null}})},{threshold:.2}).observe(t);
  });
})();

/* Paper hover: remove the recorded green so the book sits straight on the section colour */
(function () {
  var v = document.querySelector("video[data-keyed]"); if (!v) return;
  var cv = v.parentNode.querySelector(".pa-key"), ctx = cv.getContext("2d", { willReadFrequently: true }), raf = 0;
  function frame() {
    if (v.readyState >= 2) {
      ctx.drawImage(v, 0, 0, cv.width, cv.height);
      var im = ctx.getImageData(0, 0, cv.width, cv.height), d = im.data, w = cv.width, h = cv.height;
      /* the key colour as this browser decodes it, from the four corners */
      var kr = 0, kg = 0, kb = 0;
      [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]].forEach(function (p) { var o = (p[1] * w + p[0]) * 4; kr += d[o] / 4; kg += d[o + 1] / 4; kb += d[o + 2] / 4; });
      var km = Math.min(kr, kb) - kg;
      for (var i = 0; i < d.length; i += 4) {
        var r = d[i], g = d[i + 1], b = d[i + 2], m = Math.min(r, b) - g;
        if (m <= 18) continue;                                  /* paper and ink: untouched */
        var a = 1 - Math.min(1, (m - 18) / (km * 0.78 - 18));   /* how much of the pixel is book */
        if (a <= 0.02) { d[i + 3] = 0; continue; }
        /* take the magenta out of the soft edge */
        d[i] = Math.max(0, Math.min(255, (r - (1 - a) * kr) / a));
        d[i + 1] = Math.max(0, Math.min(255, (g - (1 - a) * kg) / a));
        d[i + 2] = Math.max(0, Math.min(255, (b - (1 - a) * kb) / a));
        var lo = Math.min(d[i], d[i + 2]); if (lo > d[i + 1]) { d[i] -= lo - d[i + 1]; d[i + 2] -= lo - d[i + 1]; }
        d[i + 3] = Math.round(a * 255);
      }
      ctx.putImageData(im, 0, 0);
    }
    if (!v.paused) raf = requestAnimationFrame(frame);
  }
  v.addEventListener("play", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); });
  v.addEventListener("seeked", function () { if (v.paused) frame(); });
})();

/* Footer star rating: shows the choice, says thanks. Set window.RATING_ENDPOINT to a form URL to collect ratings. */
(function () {
  var box = document.querySelector("[data-rate]"); if (!box) return;
  var stars = [].slice.call(box.querySelectorAll(".hf-star")), thanks = box.querySelector(".hf-rate-thanks"), q = box.querySelector(".hf-rate-q");
  var KEY = "vs-portfolio-rating", saved = 0;
  try { saved = +localStorage.getItem(KEY) || 0; } catch (e) {}
  function light(n) { stars.forEach(function (s, i) { s.classList.toggle("lit", i < n); }); }
  function done(n) {
    light(n); box.classList.add("done");
    stars.forEach(function (s, i) { s.setAttribute("aria-checked", i === n - 1 ? "true" : "false"); });
    q.hidden = true; thanks.hidden = false;
  }
  if (saved) done(saved);
  stars.forEach(function (s, i) {
    s.addEventListener("mouseenter", function () { if (!box.classList.contains("done")) light(i + 1); });
    s.addEventListener("focus", function () { if (!box.classList.contains("done")) light(i + 1); });
    s.addEventListener("click", function () {
      var n = i + 1; done(n);
      try { localStorage.setItem(KEY, String(n)); } catch (e) {}
      if (window.RATING_ENDPOINT) { try { fetch(window.RATING_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify({ rating: n, page: location.pathname }) }); } catch (e) {} }
    });
  });
  box.querySelector(".hf-stars").addEventListener("mouseleave", function () { if (!box.classList.contains("done")) light(0); });
})();

/* Confidentiality note: slides up once per visit after the first section */
(function () {
  var note = document.querySelector("[data-cf]"); if (!note) return;
  var KEY = "vs-cf-seen";
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  var shown = false;
  function trigger() {
    var vh = window.innerHeight, z2 = document.querySelector("[data-zone-white]");
    /* homepage: once the whole Branding section has scrolled up and Art direction leads the screen */
    if (z2) {
      var lists = document.querySelectorAll("[data-work-list]"), first = lists[0];
      var last = first && first.lastElementChild;
      return last ? last.getBoundingClientRect().bottom < 0 : z2.getBoundingClientRect().top < vh * 0.06;
    }
    /* project pages: once the opening screen (title, intro and first visual) is behind the reader */
    return window.scrollY > vh * 0.9;
  }
  function check() {
    if (shown || !trigger()) return;
    shown = true; note.hidden = false;
    requestAnimationFrame(function () { note.classList.add("show"); });
    window.removeEventListener("scroll", check);
  }
  function close() {
    note.classList.remove("show");
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    setTimeout(function () { note.hidden = true; }, 500);
  }
  note.querySelector("[data-cf-ok]").addEventListener("click", close);
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && shown && !note.hidden) close(); });
  window.addEventListener("scroll", check, { passive: true });
})();

/* Keshawa hover: lift the logo film off its dark backdrop so it sits straight on the page colour */
(function () {
  var v = document.querySelector("video[data-dkey]"); if (!v) return;
  var cv = v.parentNode.querySelector(".ks-key"), ctx = cv.getContext("2d", { willReadFrequently: true }), raf = 0;
  function frame() {
    if (v.readyState >= 2) {
      ctx.drawImage(v, 0, 0, cv.width, cv.height);
      var im = ctx.getImageData(0, 0, cv.width, cv.height), d = im.data, w = cv.width, h = cv.height;
      var br = 0, bg = 0, bb = 0;
      [[3, 3], [w - 4, 3], [3, h - 4], [w - 4, h - 4]].forEach(function (p) { var o = (p[1] * w + p[0]) * 4; br += d[o] / 4; bg += d[o + 1] / 4; bb += d[o + 2] / 4; });
      for (var i = 0; i < d.length; i += 4) {
        var r = d[i], g = d[i + 1], b = d[i + 2];
        /* how far the pixel rises above the backdrop, as a share of the room left to white */
        var a = Math.max((r - br) / (255 - br), (g - bg) / (255 - bg), (b - bb) / (255 - bb));
        a = (a - 0.025) / 0.975;
        if (a <= 0) { d[i + 3] = 0; continue; }
        if (a > 1) a = 1;
        d[i] = Math.min(255, br + (r - br) / a);
        d[i + 1] = Math.min(255, bg + (g - bg) / a);
        d[i + 2] = Math.min(255, bb + (b - bb) / a);
        d[i + 3] = Math.round(a * 255);
      }
      ctx.putImageData(im, 0, 0);
    }
    if (!v.paused && !v.ended) raf = requestAnimationFrame(frame);
  }
  v.addEventListener("play", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); });
  v.addEventListener("seeked", function () { if (v.paused) frame(); });
  v.addEventListener("ended", frame);
})();
