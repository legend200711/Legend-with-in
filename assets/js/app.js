/* THE LEGEND WITHIN: puts each page together and makes it work.

   1. Reads the files in /content.
   2. Asks sections.js for the HTML of every section on this page, in the order the page's file lists them.
      A section with nothing to show gives back nothing, so it leaves no gap.
   3. Switches on the moving parts: menu, book, lights, letters, filters, photo viewer, players.

   You do not need this file to change words, pictures or sections. See CLAUDE.md. */
(function () {
  "use strict";
  var T = window.TLW, root = document.documentElement, main = document.getElementById("main"), ID = document.body.dataset.page || "", OWN = document.body.dataset.content || "", LABELS = "labels" in document.body.dataset;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var still = function () { return TLW_storm.isStill(); }, C = null, trouble = [];

  /* Add ?preview to any address to see drafts. It stays on until it is closed, only in that browser tab.
     Visitors never see drafts, notes or warnings. */
  var query = new URLSearchParams(location.search), preview = (function () {
    try {
      if (query.has("preview")) { if (query.get("preview") === "off") sessionStorage.removeItem("tlw-preview"); else sessionStorage.setItem("tlw-preview", "1"); }
      return sessionStorage.getItem("tlw-preview") === "1";
    } catch (e) { return query.has("preview") && query.get("preview") !== "off"; }
  })();

  /* ------------------------------------------------------------------ reading the content files */
  function get(path) { return fetch("content/" + path, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("content/" + path + " was not found."); return r.text(); }); }
  function read(path, quiet) {
    return get(path).then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error("content/" + path + " has a typing mistake, usually a missing comma or quote mark. " + e.message); } })
      .catch(function (e) { if (!quiet) trouble.push(e.message); return null; });
  }

  /* tools/check.js writes the names of the files into the page, so all of them can be asked for at once */
  var early = {}; (document.body.dataset.files || "").split(" ").filter(Boolean).forEach(function (f) { early[f] = read(f, true); });
  function fetched(path) { return (early[path] || Promise.resolve(null)).then(function (d) { return d || read(path); }); }

  /* ------------------------------------------------------------------ pictures that are missing or still unknown */
  function proven(img) {
    img.removeAttribute("data-unproven"); if (img.naturalWidth && !img.hasAttribute("width")) { img.width = img.naturalWidth; img.height = img.naturalHeight; }
    if (img.naturalHeight > img.naturalWidth * 1.05 && img.closest(".print")) img.closest(".print").classList.add("up");
    var s = img.closest(".s[hidden]"); if (s) s.hidden = false;
  }
  /* Takes a broken picture away, along with its frame, and the whole section if the picture was all it had */
  function gone(el) {
    if (el.dataset.instead) { var u = el.dataset.instead; el.removeAttribute("data-instead"); el.removeAttribute("srcset"); el.removeAttribute("data-unproven"); el.src = u; return; }
    if (el.dataset.plate) { el.insertAdjacentHTML("beforebegin", T.plate(el.dataset.plate)); el.remove(); return; }
    var s = el.closest(".s"), box = el.closest("[data-pic]") || el; box.dataset.gone = "1"; box.remove(); if (s) settle(s);
  }
  function settle(s) {
    if (s.dataset.needs && !$(s.dataset.needs, s)) { s.remove(); return; }
    if (!$("figure, .shot img", s)) s.classList.add("no-pic");
    var m = $(".mosaic[data-photos]", s); if (m) { var p = $$(".print", m), z = T.tiles(p.length, true); p.forEach(function (x, i) { x.className = "print " + z[i] + (x.classList.contains("up") ? " up" : ""); }); }
  }
  document.addEventListener("error", function (e) { var t = e.target; if (/^(IMG|VIDEO)$/.test(t.tagName)) gone(t); }, true);
  document.addEventListener("load", function (e) { var t = e.target; if (t.tagName === "IMG" && t.hasAttribute("data-unproven")) proven(t); }, true);
  function checkPictures(r) {
    $$("img", r).forEach(function (i) { if (i.complete && i.getAttribute("src") && !i.naturalWidth && i.loading !== "lazy") gone(i); });
    $$(".s[data-needs]", r).forEach(function (s) { var all = $$("[data-pic] img", s); if (all.length && all.every(function (i) { return i.hasAttribute("data-unproven"); })) s.hidden = true; });
  }

  /* ------------------------------------------------------------------ the top of the page */
  /* The words and picture at the top are already in the .html file so they appear at once.
     If the content file says something newer, it wins. */
  function opening(o, c) {
    var same = function (a, b) { var t = document.createElement("template"); t.innerHTML = b; return a.textContent.replace(/\s+/g, " ").trim() === t.content.textContent.replace(/\s+/g, " ").trim(); };
    $$("[data-text]").forEach(function (el) { var k = el.dataset.text, v = o[k]; if (!T.has(v)) { el.remove(); return; } var h = T.openingWords(k, v, c); if (!same(el, h)) el.innerHTML = h; });
    $$("[data-links]").forEach(function (el) {
      var h = T.actions(o[el.dataset.links], c), t = document.createElement("template"); t.innerHTML = h; if (!h) { el.remove(); return; }
      var at = function (r) { return $$("a", r).map(function (a) { return a.getAttribute("href") + a.textContent; }).join(); }; if (at(el) !== at(t.content)) el.innerHTML = h;
    });
    $$("[data-picture]").forEach(function (el) {
      var p = T.pictureOf(o[el.dataset.picture]), i = $("img", el); if (!T.has(p.src)) { el.remove(); return; }
      if (!i || i.getAttribute("src") !== p.src) el.innerHTML = T.img(p, c, { eager: true, sizes: el.dataset.sizes });
    });
    /* your own character on the homepage cover: the scene without the hooded figure, and your picture standing in it */
    var who = T.pictureOf(o.character); if (!T.has(who.src)) return;
    $$(".storm").forEach(function (h) {
      var i = new Image(); i.className = "storm-custom"; i.alt = who.alt || ""; i.onload = function () {
        $(".storm-figure", h).replaceWith(i); h.dataset.custom = "1";
        $$(".storm-dark source, .storm-dark img, .storm-lit source, .storm-lit img", h).forEach(function (x) { ["src", "srcset"].forEach(function (a) { if (x.hasAttribute(a)) x.setAttribute(a, x.getAttribute(a).replace(/home-storm-(?!empty)/g, "home-storm-empty-")); }); });
        TLW_storm.repaint();
      }; i.src = T.safeUrl(who.src);
    });
  }
  function meta(title, desc, when) {
    var full = title + " | " + (C.site.name || "The Legend Within"), here = location.href.split("#")[0]; document.title = full;
    [["name", "description", desc], ["property", "og:title", full], ["property", "og:description", desc], ["property", "og:url", here]].concat(when ? [["property", "og:type", "article"], ["property", "article:published_time", when]] : []).forEach(function (m) { var t = $("meta[" + m[0] + '="' + m[1] + '"]'); if (!t) { t = document.createElement("meta"); t.setAttribute(m[0], m[1]); document.head.append(t); } t.content = m[2]; });
    var can = $("link[rel=canonical]") || document.createElement("link"); can.rel = "canonical"; can.href = here; document.head.append(can);
  }
  /* Lines sized to fill the width of the poster, whatever they say */
  function fit() {
    $$("[data-fit]").forEach(function (h) {
      var l = $$("span", h); if (!l.length || getComputedStyle(l[0]).display !== "block" || getComputedStyle(l[l.length - 1]).textAlign === "right") { l.forEach(function (s) { s.style.fontSize = ""; }); return; }
      l.forEach(function (s) { s.style.cssText = "font-size:100px;display:table"; var w = s.offsetWidth; s.style.cssText = ""; if (w) s.style.fontSize = Math.min(innerWidth * .37, 100 * h.clientWidth / (w + 1)) + "px"; });
    });
  }

  /* ------------------------------------------------------------------ moving parts */
  /* Buttons that show one panel at a time, with arrow keys: the lights, the letters and the feelings */
  function tabs(buttons, panels, after) {
    function pick(i, focus, quiet) {
      buttons.forEach(function (b, j) { b.setAttribute("aria-selected", j === i); b.tabIndex = j === i ? 0 : -1; }); panels.forEach(function (p, j) { p.hidden = j !== i; });
      if (focus) buttons[i].focus({ preventScroll: true }); if (after) after(i, quiet);
    }
    buttons.forEach(function (b, i) {
      b.onclick = function () { pick(i); };
      b.onkeydown = function (e) { var k = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); pick((k + buttons.length) % buttons.length, true); };
    });
    return pick;
  }
  var WIRE = {
    /* an open book: one chapter on screen at a time, each with its own address, such as about.html#music */
    "chapters book": function (el) {
      var links = $$(".book-index a", el), pages = $$(".spread", el), ids = pages.map(function (p) { return p.dataset.chapter; });
      function show(h, move) {
        var n = ids.indexOf(h); if (n < 0) { if (move && h) return; n = 0; }
        pages.forEach(function (p, i) { p.hidden = i !== n; }); links.forEach(function (a, i) { if (i === n) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
        var row = $(".book-index", el); if (row) row.scrollLeft = links[n].offsetLeft - row.clientWidth / 2 + links[n].offsetWidth / 2;
        if (move) { el.scrollIntoView(); pages[n].focus({ preventScroll: true }); }
      }
      addEventListener("hashchange", function () { show(location.hash.slice(1), true); }); var h = location.hash.slice(1);
      show(h); if (ids.indexOf(h) >= 0) later(function () { el.scrollIntoView(); });
    },
    /* a string of lights */
    "timeline lights": function (el) {
      var bulbs = $$(".bulb", el), box = $(".wire", el), run = $(".wire-track", el);
      tabs(bulbs, $$(".wire-panel", el), function (i) { run.scrollTo({ left: bulbs[i].offsetLeft - run.clientWidth / 2 + bulbs[i].offsetWidth / 2, behavior: still() ? "auto" : "smooth" }); });
      new ResizeObserver(function () {
        var w = box.offsetWidth, d = "", step = 2; if (!w) return;
        for (var i = 0; i < bulbs.length; i += step) {
          var a = i ? bulbs[i - 1].offsetLeft + bulbs[i - 1].offsetWidth : 0, last = Math.min(i + step, bulbs.length) - 1, b = last === bulbs.length - 1 ? w : bulbs[last].offsetLeft + bulbs[last].offsetWidth;
          d += "M" + a + " 6Q" + (a + b) / 2 + " 92 " + b + " 6";
          for (var j = i; j <= last; j++) { var x = bulbs[j].offsetLeft + bulbs[j].offsetWidth / 2, t = (x - a) / (b - a); bulbs[j].style.setProperty("--y", 6 + 172 * t * (1 - t) + "px"); }
        }
        $("svg", box).innerHTML = '<path d="' + d + '" fill="none" stroke="#3a5596" stroke-width="2"/>';
      }).observe(box);
    },
    "letters reader": function (el) {
      var b = $$(".envelopes button", el), p = $$(".sheet", el); if (!b.length) return;
      var pick = tabs(b, p, function (i) { p[i].classList.remove("open"); void p[i].offsetWidth; p[i].classList.add("open"); });
      function go() { var m = location.hash.match(/^#letter-(\d+)$/); if (m && b[m[1] - 1]) pick(m[1] - 1); } addEventListener("hashchange", go); go();
    },
    "moods sky": function (el) {
      var b = $$(".mood-list button", el), pick = tabs(b, $$(".song-now", el), function (i) { TLW_storm.weather(+b[i].dataset.storm || 0); syncPlay(); });
      var go = function () { var i = b.findIndex(function (x) { return "#" + x.id.slice(5) === location.hash; }); pick(i < 0 ? 0 : i); }; addEventListener("hashchange", go); go();
    },
    /* the blog: filters and search */
    "articles front-page": function (el) {
      var all = T.articles(C), cat = "", q = "", out = $(".out", el), lead = $(".lead-slot", el), box = $("input[type=search]", el), shelf = $$(".shelves button", el), said = $("[role=status]", el), read = null;
      var info = $(".masthead-info"); if (info) info.innerHTML = "<span>By " + T.esc(C.site.owner) + "</span><span>" + all.length + (all.length === 1 ? " story" : " stories") + "</span><span>Latest: " + T.esc(T.date(all[0].date)) + "</span>";
      function draw() {
        var plain = !q && !cat, l = all.filter(function (a) { return (!cat || a.category === cat) && q.split(/\s+/).every(function (w) { return (a.title + " " + a.summary + " " + a.category + " " + T.list(a.tags).join(" ") + " " + (a.text || "")).toLowerCase().indexOf(w) >= 0; }); });
        shelf.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.c === cat); }); if (said) said.textContent = l.length + (l.length === 1 ? " story" : " stories") + " shown";
        out.className = "out " + (plain ? "front" : "results"); lead.innerHTML = plain ? T.story(l[0], C, "lead") : "";
        out.innerHTML = l.length ? l.slice(plain ? 1 : 0).map(function (a) { return T.story(a, C); }).join("") : '<div class="none"><p class="lede">No story matches \u201c' + T.esc(q) + "\u201d" + (cat ? " in " + T.esc(cat) : "") + '.</p><button class="btn" type="button" data-reset>Show all stories</button></div>';
        lightUp(el);
      }
      el.addEventListener("click", function (e) {
        var b = e.target.closest(".shelves button"); if (b) { cat = b.dataset.c; try { history.replaceState(null, "", cat ? "#" + T.slugify(cat) : location.pathname + location.search); } catch (x) {} draw(); }
        if (e.target.closest("[data-reset]")) { cat = ""; q = ""; if (box) box.value = ""; draw(); }
      });
      /* the full text of every article is only fetched once someone starts to search */
      if (box) { box.onfocus = function () { read = read || Promise.all(all.map(function (a) { return get(T.articleFile(a)).then(function (t) { a.text = t; }, function () {}); })); }; box.oninput = function () { q = box.value.trim().toLowerCase(); draw(); box.onfocus(); read.then(function () { if (q) draw(); }); }; }
      var go = function () { var h = decodeURIComponent(location.hash.slice(1)), b = shelf.filter(function (x) { return x.dataset.c && T.slugify(x.dataset.c) === h; })[0]; if (b) { cat = b.dataset.c; draw(); later(function () { $(".desk", el).scrollIntoView(); }); } }; addEventListener("hashchange", go); go();
    }
  };
  /* Photographs: collections to filter by, and the viewer */
  var viewer, prints = [], at = 0;
  function soft(fn) { if (document.startViewTransition && !still()) document.startViewTransition(fn); else fn(); }
  function look(i) {
    at = (i + prints.length) % prints.length; var p = prints[at], im = $("img", p).cloneNode(), word = $("em", p), more = [p.dataset.date, p.dataset.credit && "Photo: " + p.dataset.credit].filter(Boolean).join(". ");
    im.loading = "eager"; im.sizes = "100vw"; im.removeAttribute("style"); $(".box-img", viewer).replaceChildren(im);
    $("p", viewer).innerHTML = T.esc(word ? word.textContent : "") + (more ? '<span class="meta">' + T.esc(more) + "</span>" : ""); $(".go-back", viewer).hidden = $(".go-on", viewer).hidden = prints.length < 2;
  }
  function openViewer(list, i) {
    if (!viewer) {
      viewer = document.createElement("dialog"); viewer.className = "box"; viewer.setAttribute("aria-label", "Photograph viewer");
      viewer.innerHTML = '<button class="close" type="button">Close</button><div class="box-img"></div><div class="box-bar"><button class="go-back" type="button">Previous</button><p aria-live="polite"></p><button class="go-on" type="button">Next</button></div>'; document.body.append(viewer);
      $(".go-back", viewer).onclick = function () { look(at - 1); }; $(".go-on", viewer).onclick = function () { look(at + 1); }; $(".close", viewer).onclick = function () { viewer.close(); };
      viewer.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") look(at - 1); if (e.key === "ArrowRight") look(at + 1); });
      var sx = null, sy, f = $(".box-img", viewer);
      f.addEventListener("touchstart", function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
      f.addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) look(at + (dx < 0 ? 1 : -1)); sx = null; });
      f.addEventListener("click", function (e) { if (e.target === f) viewer.close(); });
    }
    prints = list; var s = list[i]; s.style.viewTransitionName = "photo";
    soft(function () { s.style.viewTransitionName = ""; look(i); $(".box-img", viewer).firstChild.style.viewTransitionName = "photo"; viewer.showModal(); });
  }
  function photos(wall) {
    var s = wall.closest(".s") || main, all = $$(".print", wall), bar = $(".collections", s);
    wall.addEventListener("click", function (e) { var p = e.target.closest(".print"); if (p) { var l = $$(".print", wall); openViewer(l, l.indexOf(p)); } });
    if (bar) bar.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      soft(function () { var l = all.filter(function (p) { return !p.dataset.gone && (!b.dataset.c || p.dataset.category === b.dataset.c); }); $$("button", bar).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); wall.replaceChildren.apply(wall, l); $("[role=status]", s).textContent = l.length + " shown"; });
    });
  }
  function article(p) {
    var ld = document.createElement("script"); ld.type = "application/ld+json"; ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.summary, datePublished: p.date, articleSection: p.category, author: { "@type": "Person", name: C.site.owner } }); document.head.append(ld);
    var note = $("#shared"), bar = $(".progress"), prose = $(".prose"), sh = $("#share");
    addEventListener("scroll", function () { var b = prose.getBoundingClientRect(); bar.style.transform = "scaleX(" + Math.max(0, Math.min(1, (innerHeight * .6 - b.top) / b.height)) + ")"; }, { passive: true });
    $("#copy").onclick = function () { var ok = function () { note.textContent = "Link copied."; }, no = function () { note.textContent = "Copy this link: " + location.href; }; if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(ok, no); else no(); };
    if (sh) sh.onclick = function () { navigator.share({ title: p.title, url: location.href }).catch(function () {}); };
  }

  /* Music on the site itself, and players from other services (loaded only when pressed) */
  var audio, bar, now;
  var PLAY = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2l13 8-13 8z" fill="currentColor"/></svg>', PAUSE = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2h4v16H4zM12 2h4v16h-4z" fill="currentColor"/></svg>';
  function clock(s) { s = s | 0; return (s / 60 | 0) + ":" + ("0" + s % 60).slice(-2); }
  function syncPlay() { var on = audio && !audio.paused; $$(".play").forEach(function (b) { var me = on && b.dataset.src === now; b.innerHTML = me ? PAUSE : PLAY; b.setAttribute("aria-label", (me ? "Pause " : "Play ") + b.dataset.title); }); }
  function play(src, title) {
    if (!audio) {
      audio = new Audio(); bar = document.createElement("div"); bar.className = "player"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Music player");
      bar.innerHTML = '<button class="play" type="button"></button><b></b><input type="range" min="0" max="1000" value="0" aria-label="Position in song"><span class="t">0:00</span>'; document.body.append(bar); root.classList.add("playing");
      var s = $("input", bar); s.oninput = function () { if (audio.duration) audio.currentTime = s.value / 1000 * audio.duration; };
      audio.ontimeupdate = function () { if (audio.duration) s.value = audio.currentTime / audio.duration * 1000; $(".t", bar).textContent = clock(audio.currentTime); };
      audio.onplay = audio.onpause = audio.onended = syncPlay; audio.onerror = function () { $("b", bar).textContent = "That song file could not be played"; };
    }
    if (now === src) { if (audio.paused) audio.play().catch(function () {}); else audio.pause(); return; }
    now = src; audio.src = src; $("b", bar).textContent = title; var b = $(".play", bar); b.dataset.src = src; b.dataset.title = title; audio.play().catch(function () {}); syncPlay();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".play"), w = e.target.closest(".watch"), n = e.target.closest(".step");
    if (b) play(b.dataset.src, b.dataset.title);
    if (w) {
      var f = document.createElement("iframe"), st = w.closest(".stage"); if (audio && !audio.paused) audio.pause();
      f.src = w.dataset.player.replace("{host}", location.hostname); f.title = w.dataset.name; f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin"; st.classList.add("on"); st.replaceChildren(f); f.focus();
    }
    if (n) { var r = $(".reel", n.closest(".s")); r.scrollBy({ left: n.dataset.d * r.firstElementChild.offsetWidth, behavior: still() ? "auto" : "smooth" }); }
  });

  /* ------------------------------------------------------------------ menu, footer and what stays on every page */
  var bar0 = $(".top"), burger = $(".burger"), nav = $(".nav"), up = $(".to-top"), pb;
  function menu(open) { root.classList.toggle("menu-open", open); burger.setAttribute("aria-expanded", open); burger.textContent = open ? "Close" : "Menu"; $$("main,.foot,.next").forEach(function (m) { m.inert = open; }); }
  burger.onclick = function () { menu(!root.classList.contains("menu-open")); };
  addEventListener("keydown", function (e) { if (e.key === "Escape" && root.classList.contains("menu-open")) { menu(false); burger.focus(); } });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) menu(false); });
  matchMedia("(min-width:700px)").addEventListener("change", function () { menu(false); });
  function onScroll() { bar0.classList.toggle("solid", scrollY > 40); up.classList.toggle("on", scrollY > innerHeight); if (pb) pb.classList.toggle("on", scrollY > 240); }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  up.onclick = function () { scrollTo({ top: 0 }); $(".brand").focus({ preventScroll: true }); };
  function fxLabel() { $$(".fx-toggle").forEach(function (b) { b.textContent = still() ? "Turn the storm effects on" : "Turn the storm effects off"; }); }
  $$(".fx-toggle").forEach(function (b) { b.onclick = function () { TLW_storm.setStill(!still()); fxLabel(); }; }); fxLabel();

  /* The app: sw.js keeps the site's own files on the visitor's device so it can be installed and opened offline.
     "Install the app" appears in the footer only where the browser offers it, and goes once it is installed. */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  var install = null, unoffer = function () { install = null; $$(".install").forEach(function (x) { x.hidden = true; }); };
  addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); install = e;
    $$(".foot-note").forEach(function (n) {
      var b = $(".install", n);
      if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "linkish install"; b.textContent = "Install the app"; n.append(b); }
      b.hidden = false;
      b.onclick = function () { if (!install) return; install.prompt(); install.userChoice.then(unoffer); };
    });
  });
  addEventListener("appinstalled", unoffer);
  function centre() { var here = $(".nav [aria-current]"), row = $(".nav ul"); if (here && row.scrollWidth > row.clientWidth) row.scrollLeft = here.offsetLeft - row.clientWidth / 2 + here.offsetWidth / 2; }
  centre();

  /* Pictures light up as you reach them, like a lantern being carried past */
  var lamp = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); lamp.unobserve(e.target); } }); }, { rootMargin: "0px 0px -14%" });
  function lightUp(r) { $$(".lit:not(.in)", r).forEach(function (x) { lamp.observe(x); }); }

  /* The picture you tap grows into the next page */
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-morph]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; var p = $("img", a); if (!p) return;
    $$(".morph").forEach(function (x) { x.classList.remove("morph"); }); p.classList.add("morph"); root.classList.add("morphing");
  }, true);
  addEventListener("pageshow", function (e) { if (e.persisted) { root.classList.remove("morphing"); menu(false); } });

  var waiting = []; function later(fn) { if (root.classList.contains("ready")) fn(); else waiting.push(fn); }

  /* ------------------------------------------------------------------ putting the page together */
  function previewBar(hidden) {
    pb = document.createElement("div"); pb.className = "previewbar"; pb.innerHTML = "<p><b>Preview.</b> Drafts are showing. Visitors cannot see this.</p><button type=\"button\">Close preview</button>"; document.body.append(pb); onScroll();
    $("button", pb).onclick = function () { try { sessionStorage.removeItem("tlw-preview"); } catch (e) {} query.delete("preview"); location.replace(location.pathname + (query.toString() ? "?" + query : "") + location.hash); };
    if (trouble.length) main.insertAdjacentHTML("beforeend", '<div class="oops"><strong>Something needs fixing.</strong>' + trouble.map(function (t) { return "<p>" + T.esc(t) + "</p>"; }).join("") + "</div>");
  }
  function off(r, file) { return '<p class="off">Hidden from visitors: <b>' + T.esc(r.s.title || r.s.id || r.s.type) + "</b>. Reason: " + T.esc(r.why) + ". <small>content/" + T.esc(file) + "</small></p>"; }

  function label(s) { return '<p class="label">Type <b>' + T.esc(s.type) + "</b>, layout <b>" + T.esc(s.layout) + "</b>" + (s.look ? ", look <b>" + T.esc(s.look) + "</b>" : "") + (s.background ? ", with a <b>background</b>" : "") + ": " + T.esc(T.types[s.type].layouts[s.layout]) + ".</p>"; }

  /* Pictures, songs and videos that tools/check.js has not listed yet: ask whether each one is really there,
     so that nothing is drawn for a file that does not exist */
  function unlisted(files, made, lost, sure) {
    var want = {}, seen = [made.images || {}, made.files || {}];
    JSON.stringify(files).replace(/"(assets\/(?:img|audio|video)\/[^"\\]+)"/g, function (_, f) { if (!seen[0][f] && !seen[1][f] && (made.images || !/^assets\/img\/art\//.test(f))) want[f] = 1; });
    return Promise.all(Object.keys(want).slice(0, 120).map(function (f) { return fetch(f, { method: "HEAD" }).then(function (r) { (r.ok ? sure : lost)[f] = true; }, function () {}); }));
  }

  function build(site, files, made, texts, lost, sure) {
    var c = C = T.context(site, files, made, { preview: preview || LABELS, texts: texts, lost: lost, sure: sure }), page = c.page(ID), file = page ? page.content : OWN, html = "", end = "", ink = "";
    c = c.at(file || "");
    if (ID === "article" || ID === "project") {
      var slug = query.get(ID === "article" ? "post" : "id") || location.hash.slice(1);
      var r = ID === "article" ? T.articlePage(slug, c, texts["blog/" + slug + ".md"], { url: location.href.split("#")[0].replace(/([?&])preview(=[^&]*)?&?/, "$1").replace(/[?&]$/, ""), share: !!navigator.share }) : T.projectPage(slug, c);
      meta(r.title, r.description || "", r.date); main.innerHTML = r.html + (r.after || ""); if (r.article) article(r.article);
    } else if (file) {
      if (files[file]) opening(files[file].opening || {}, c);          /* if the file cannot be read, the copy in the page stays */
      T.sections(file, c).forEach(function (r) {
        var slot = r.s && r.s.id && $('[data-slot="' + r.s.id + '"]'), h = r.html || (preview || LABELS ? off(r, file) : ""); if (r.html) ink = r.look; if (LABELS) h = label(r.s) + h;
        if (slot) slot.innerHTML = h; else html += h;
      });
      main.insertAdjacentHTML("beforeend", html); end = T.next(c, ID);
      var info = $(".masthead-info"); if (info && !T.articles(c).length) info.remove();
    }
    if (end) { main.insertAdjacentHTML("afterend", end); $(".next").classList.add("after-" + (ink || "night")); }

    /* menu and footer: only pages with something on them (the .html files carry the same list, so this rarely changes anything) */
    if (site.pages) [[".nav ul", T.menu(c, page ? ID : document.body.dataset.under)], [".foot-links", T.footer(c)]].forEach(function (x) {
      var ul = $(x[0]), t = document.createElement("template"), at = function (n) { return $$("a", n).map(function (a) { return a.getAttribute("href"); }).join(); }; t.innerHTML = x[1]; if (ul && at(ul) !== at(t.content)) { ul.innerHTML = x[1]; centre(); }
    });

    checkPictures(main);
    $$(".s").forEach(function (el) { var w = WIRE[el.dataset.type + " " + el.dataset.layout]; if (w) try { w(el); } catch (e) { trouble.push(e.message); } });
    $$("[data-photos]").forEach(photos);
    if (preview) previewBar();
  }

  Promise.all([read("site-settings.json"), read("generated.json", true)]).then(function (r) {
    var site = r[0] || {}, made = r[1] || {}, files = {}, texts = {}, lost = {}, sure = {}, names = T.list(site.pages).map(function (p) { return p.content; }).concat(OWN).filter(Boolean);
    return Promise.all(names.map(function (n) { return fetched(n).then(function (d) { if (d) files[n] = d; }); })).then(function () {
      /* the words this page needs, and articles that tools/check.js has not listed yet */
      var here = T.list(site.pages).filter(function (p) { return p.id === ID; })[0], want = {}, seen = made.minutes || {}; made.minutes = seen;
      T.list(here && files[here.content] && files[here.content].sections).forEach(function (s) { if (s && s.file) want[s.file] = 1; });
      if (ID === "article") want["blog/" + (query.get("post") || location.hash.slice(1)) + ".md"] = 1;
      T.list((files["blog/index.json"] || {}).articles).forEach(function (a) { if (a && T.has(a.slug) && !seen[T.articleFile(a)]) want[T.articleFile(a)] = 1; });
      return Promise.all(Object.keys(want).map(function (f) { return get(f).then(function (t) { texts[f] = t; seen[f] = seen[f] || T.minutesOf(t); }, function () { lost[f] = true; }); }).concat(unlisted(files, made, lost, sure)));
    }).then(function () { build(site, files, made, texts, lost, sure); });
  }).catch(function (e) { trouble.push(e.message); if (preview && !pb) previewBar(); }).then(function () {
    if (trouble.length && (preview || /^(localhost|127\.|\[::1\])/.test(location.host))) trouble.forEach(function (t) { console.warn(t); });
    lightUp(document); root.classList.add("ready"); if (document.fonts) document.fonts.ready.then(fit); else fit(); addEventListener("resize", fit);
    waiting.forEach(function (f) { f(); });
    var t = location.hash && document.getElementById(location.hash.slice(1)); if (t) { if (t.matches("details")) t.open = true; if (!t.matches("[role=tab]")) t.scrollIntoView(); }
  });
})();
