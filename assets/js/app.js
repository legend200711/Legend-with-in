/* Shared behaviour: loads the files in /content and lays them out on each page.
   You do not need to edit this file to change the website's words, pictures, posts or links. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement, SITE = { previewMode: true };

  /* ---------- helpers ---------- */
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function safeUrl(u) { u = String(u || "").trim(); return /^(https?:|mailto:|tel:)/i.test(u) || (u && !/^[a-z][a-z0-9+.-]*:/i.test(u) && u.indexOf("//") !== 0) ? u : ""; }
  function has(v) { return Array.isArray(v) ? v.some(has) : !!(v && String(v).trim()); }
  function paras(v) { return (Array.isArray(v) ? v : [v]).filter(has).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join(""); }
  function slugify(c) { return c.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  var cache = {};
  function load(name) {
    if (!cache[name]) cache[name] = fetch("content/" + name, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("content/" + name + " was not found (" + r.status + ").");
      return r.text();
    }).then(function (t) {
      if (!/\.json$/.test(name)) return t;
      try { return JSON.parse(t); } catch (e) { throw new Error("content/" + name + " has a typing mistake, usually a missing comma or quote mark. " + e.message); }
    });
    return cache[name];
  }
  /* Preview mode: an unfilled spot shows what to write and where. With previewMode off it shows nothing. */
  function todo(what, file) { return SITE.previewMode ? '<div class="todo"><b>Chris to add</b> ' + esc(what) + " <small>content/" + esc(file) + "</small></div>" : ""; }
  function draftTag(o) { return o && o.draft && SITE.previewMode ? '<p class="draft">Draft for Chris to approve</p>' : ""; }
  function visible(list) { return (list || []).filter(function (o) { return SITE.previewMode || !o.draft; }); }
  function fmtDate(d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return d || "";
    var p = d.split("-"); return new Date(+p[0], p[1] - 1, +p[2]).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }
  /* Pictures. Files in assets/img/art come in two sizes; everything else is used as it is. */
  function img(src, alt, o) {
    src = safeUrl(src); o = o || {}; if (!src) return "";
    var two = /^assets\/img\/art\/[^.]+\.webp$/.test(src);
    return '<img src="' + esc(src) + '"' + (two ? ' srcset="' + esc(src.replace(".webp", "-800.webp")) + " 800w, " + esc(src) + ' 1600w" sizes="' + (o.sizes || "100vw") + '"' : "") + ' alt="' + esc(alt || "") + '"' + (o.eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"' + (o.cls ? ' class="' + o.cls + '"' : "") + ">";
  }
  /* A real picture if there is one, otherwise the artwork made for that spot, otherwise one of the site's scenes */
  var SCENES = ["story-open-door", "light-dock", "legacy-stairs", "story-two-lights", "memories-darkroom", "community-table"];
  function pic(p, o) {
    if (has(p.image)) return img(p.image, p.imageAlt, o); if (has(p.art)) return img(p.art, p.artAlt || "", o);
    var t = String(p.slug || p.id || p.title || ""), n = 0; for (var i = 0; i < t.length; i++) n = (n * 31 + t.charCodeAt(i)) % 9973;
    return img("assets/img/art/" + SCENES[n % SCENES.length] + ".webp", "", o);
  }

  /* ---------- Markdown for blog posts ---------- */
  function inline(t) {
    return esc(t)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, a, u) { u = safeUrl(u); return u ? '<img src="' + u + '" alt="' + a + '" loading="lazy">' : ""; })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, a, u) { u = safeUrl(u); return u ? '<a href="' + u + '"' + (/^https?:/.test(u) ? ' rel="noopener"' : "") + ">" + a + "</a>" : a; })
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>");
  }
  function markdown(src) {
    return src.replace(/\r/g, "").trim().split(/\n{2,}/).map(function (b) {
      var m, L = b.split("\n");
      if ((m = b.match(/^(#{1,4})\s+(.+)$/))) { var n = Math.min(4, Math.max(2, m[1].length)); return "<h" + n + ">" + inline(m[2]) + "</h" + n + ">"; }
      if (/^(-{3,}|\*{3,})$/.test(b)) return "<hr>";
      if (L.every(function (l) { return /^>/.test(l); })) return "<blockquote><p>" + inline(L.map(function (l) { return l.replace(/^>\s?/, ""); }).join(" ")) + "</p></blockquote>";
      if (L.every(function (l) { return /^([-*]|\d+\.)\s|^\s{2,}/.test(l); })) {
        var tag = /^\d/.test(b) ? "ol" : "ul", items = [];
        L.forEach(function (l) { if (/^([-*]|\d+\.)\s/.test(l)) items.push(l.replace(/^([-*]|\d+\.)\s+/, "")); else items[items.length - 1] += " " + l.trim(); });
        return "<" + tag + ">" + items.map(function (i) { return "<li>" + inline(i) + "</li>"; }).join("") + "</" + tag + ">";
      }
      return "<p>" + inline(L.join(" ")) + "</p>";
    }).join("\n");
  }

  /* ---------- shared data ---------- */
  function postUrl(p) { return "article.html?post=" + encodeURIComponent(p.slug); }
  function posts() {
    return load("blog-posts.json").then(function (d) {
      var list = visible(d.posts).map(function (p, i) { return Object.assign({ _i: i }, p); }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a._i - b._i; });
      return Promise.all(list.map(function (p) { return load("posts/" + p.slug + ".md").then(function (t) { p.text = t; p.minutes = Math.max(1, Math.round(t.split(/\s+/).length / 220)); return p; }, function () { p.text = ""; return p; }); })).then(function () { return { categories: d.categories, posts: list }; });
    });
  }
  function byline(p) { return '<p class="meta">' + esc(fmtDate(p.date)) + (p.minutes ? ", " + p.minutes + " minute read" : "") + "</p>"; }
  var STAGES = ["Idea", "Building", "Testing", "Released"];
  /* reads the first stage word in the status, so "In development, testing soon" counts as building */
  function stageOf(s) {
    s = String(s || "").toLowerCase(); if (!s) return -1; var best = 0, at = 1e9;
    [[1, /develop|progress|build|prototyp|alpha|working on/], [2, /test|beta/], [3, /\b(released|launched|live|complete|completed|finished)\b/]].forEach(function (w) { var k = s.search(w[1]); if (k >= 0 && k < at && !/(not|never|un)\W*(yet\W*)?$/.test(s.slice(0, k))) { at = k; best = w[0]; } });
    return best;
  }
  function stages(p) {
    var n = stageOf(p.status);
    return '<div class="stages" role="img" aria-label="Status: ' + esc(has(p.status) ? p.status : "not announced yet") + '">' + STAGES.map(function (t, i) { return '<span class="' + (i < n ? "past" : i === n ? "on" : "") + '">' + t + "</span>"; }).join("") + '</div><p class="stage-text">' + esc(has(p.status) ? p.status : "Status not announced yet") + "</p>";
  }
  function projectUrl(p) { return "project.html?id=" + encodeURIComponent(p.id); }

  /* ---------- music ---------- */
  var audio, bar, current;
  var PLAY = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2l13 8-13 8z" fill="currentColor"/></svg>', PAUSE = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2h4v16H4zM12 2h4v16h-4z" fill="currentColor"/></svg>';
  function mmss(s) { s = s | 0; return (s / 60 | 0) + ":" + ("0" + s % 60).slice(-2); }
  function syncPlay() {
    var on = audio && !audio.paused;
    $$(".play").forEach(function (b) { var me = on && b.dataset.src === current; b.innerHTML = me ? PAUSE : PLAY; b.setAttribute("aria-label", (me ? "Pause " : "Play ") + b.dataset.title); });
  }
  function play(src, title) {
    if (!audio) {
      audio = new Audio(); bar = document.createElement("div"); bar.className = "player"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Music player");
      bar.innerHTML = '<button class="play" type="button"></button><b></b><input type="range" min="0" max="1000" value="0" aria-label="Position in song"><span class="t">0:00</span>';
      document.body.append(bar); root.classList.add("playing");
      var s = $("input", bar); s.oninput = function () { if (audio.duration) audio.currentTime = s.value / 1000 * audio.duration; };
      audio.ontimeupdate = function () { if (audio.duration) s.value = audio.currentTime / audio.duration * 1000; $(".t", bar).textContent = mmss(audio.currentTime); };
      audio.onplay = audio.onpause = audio.onended = syncPlay;
      audio.onerror = function () { $("b", bar).textContent = "That song file could not be played"; };
    }
    if (current === src) { if (audio.paused) audio.play().catch(function () {}); else audio.pause(); return; }
    current = src; audio.src = src; $("b", bar).textContent = title; var b = $(".play", bar); b.dataset.src = src; b.dataset.title = title;
    audio.play().catch(function () {}); syncPlay();
  }
  document.addEventListener("click", function (e) { var b = e.target.closest(".play"); if (b) play(b.dataset.src, b.dataset.title); });
  function track(s) {
    var links = (s.links || []).filter(function (l) { return safeUrl(l.url); }), a = safeUrl(s.audio);
    return '<li class="track">' + (a ? '<button class="play" type="button" data-src="' + esc(a) + '" data-title="' + esc(s.title) + '" aria-label="Play ' + esc(s.title) + '">' + PLAY + "</button>" : "") + "<div><strong>" + esc(s.title) + "</strong>" + esc(s.note || "") + "</div>" + links.map(function (l) { return '<a class="link" href="' + esc(safeUrl(l.url)) + '" rel="noopener">' + esc(l.label) + "</a>"; }).join("") + "</li>";
  }

  /* ---------- building blocks ---------- */
  function written(c) { return SITE.previewMode || has(c.body) || has(c.points); }
  function chapterBody(c, file) {
    var body = draftTag(c) + paras(c.body), need = c.prompt ? todo(c.prompt, file) : "";
    if (has(c.points)) body += '<ul class="points">' + c.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>";
    (c.photos || []).forEach(function (p) { if (has(p.src)) body += "<figure>" + img(p.src, p.alt) + (has(p.caption) ? "<figcaption>" + esc(p.caption) + "</figcaption>" : "") + "</figure>"; });
    return body + need || '<p class="meta">This part is still being written.</p>';
  }
  /* An open book: one chapter on screen at a time. Each has its own address, such as about.html#music */
  function book(el, list, file) {
    list = visible(list).filter(written);
    if (!list.length) { el.innerHTML = '<p class="lede">The first chapter is being written.</p>'; return; }
    el.innerHTML = '<nav class="book-index" aria-label="Chapters">' + list.map(function (c) { return '<a href="#' + esc(c.id) + '">' + esc(c.title) + "</a>"; }).join("") + '</nav><div class="book">' + list.map(function (c, i) {
      var a = list[i - 1], b = list[i + 1];
      return '<section class="spread" id="read-' + esc(c.id) + '" tabindex="-1" hidden><div class="leaf left"><span class="initial" aria-hidden="true">' + esc(c.title.replace(/^(my|the|how|what|where|who)\s+/i, "").charAt(0).toUpperCase()) + '</span><p class="meta">Chapter ' + (i + 1) + " of " + list.length + "</p><h2>" + esc(c.title) + '</h2></div><div class="leaf right">' + chapterBody(c, file) +
        '<div class="turn">' + (a ? '<a class="link" href="#' + esc(a.id) + '">Back</a>' : "") + (b ? '<a class="btn" href="#' + esc(b.id) + '">Next: ' + esc(b.title) + "</a>" : "") + "</div></div></section>";
    }).join("") + "</div>";
    var links = $$(".book-index a", el), pages = $$(".spread", el);
    function show(h, move) {
      var n = list.findIndex(function (c) { return c.id === h; }); if (n < 0) { if (move && h) return; n = 0; }
      pages.forEach(function (p, i) { p.hidden = i !== n; });
      links.forEach(function (a, i) { if (i === n) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      var row = $(".book-index", el); row.scrollLeft = links[n].offsetLeft - row.clientWidth / 2 + links[n].offsetWidth / 2;
      if (move) { el.scrollIntoView(); pages[n].focus({ preventScroll: true }); }
      countTodos();
    }
    addEventListener("hashchange", function () { show(location.hash.slice(1), true); });
    var start = location.hash.slice(1); show(start, list.some(function (c) { return c.id === start; }));
  }

  /* A string of lights. Choose a bulb to read about that moment. */
  function lights(el, list, file, name) {
    list = visible(list).filter(function (n) { return SITE.previewMode || has(n.body); });
    if (!list.length) { el.innerHTML = '<p class="wire-panel">The timeline is still being written.</p>'; return; }
    var id = "tl-" + name;
    el.innerHTML = '<div class="wire-track"><div class="wire" role="tablist" aria-label="Timeline"><svg aria-hidden="true"></svg>' + list.map(function (n, i) {
      return '<button class="bulb" role="tab" id="' + id + i + '" aria-controls="' + id + '"><i></i><span>' + esc(n.title) + "</span></button>";
    }).join("") + '</div></div><div class="wire-panel" role="tabpanel" id="' + id + '" tabindex="0"></div>';
    var nodes = $$(".bulb", el), panel = $(".wire-panel", el), box = $(".wire", el);
    function pick(i, focus) {
      nodes.forEach(function (b, j) { b.setAttribute("aria-selected", j === i); b.tabIndex = j === i ? 0 : -1; });
      var n = list[i]; panel.setAttribute("aria-labelledby", id + i);
      panel.innerHTML = "<div>" + (has(n.when) ? '<p class="when">' + esc(n.when) + "</p>" : "") + "<h3>" + esc(n.title) + "</h3></div><div>" + draftTag(n) + paras(n.body) + (has(n.when) && has(n.body) ? "" : todo(n.prompt || "When this happened and what it meant.", file)) + "</div>";
      var t = $(".wire-track", el); t.scrollTo({ left: nodes[i].offsetLeft - t.clientWidth / 2 + nodes[i].offsetWidth / 2, behavior: TLW_storm.isStill() ? "auto" : "smooth" });
      if (focus) nodes[i].focus({ preventScroll: true });
      countTodos();
    }
    nodes.forEach(function (b, i) {
      b.onclick = function () { pick(i); };
      b.onkeydown = function (e) { var k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: nodes.length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); pick((k + nodes.length) % nodes.length, true); };
    });
    function hang() {
      var w = box.offsetWidth; if (!w) return; var d = "", step = 2;
      for (var i = 0; i < nodes.length; i += step) {
        var a = i ? nodes[i - 1].offsetLeft + nodes[i - 1].offsetWidth : 0, last = Math.min(i + step, nodes.length) - 1, b = last === nodes.length - 1 ? w : nodes[last].offsetLeft + nodes[last].offsetWidth;
        d += "M" + a + " 6Q" + (a + b) / 2 + " 92 " + b + " 6";
        for (var j = i; j <= last; j++) { var x = nodes[j].offsetLeft + nodes[j].offsetWidth / 2, t = (x - a) / (b - a); nodes[j].style.setProperty("--y", 6 + 172 * t * (1 - t) + "px"); }
      }
      $("svg", box).innerHTML = '<path d="' + d + '" fill="none" stroke="#3a5596" stroke-width="2"/>';
    }
    new ResizeObserver(hang).observe(box); pick(0);
  }

  /* ---------- views: every <div data-view="name"> is filled by the function of that name ---------- */
  var V = {
    /* home */
    portrait: function (el) {
      el.innerHTML = has(SITE.portrait) ? "<figure>" + img(SITE.portrait, SITE.portraitAlt) + "</figure>" : "<figure>" + img("assets/img/art/about-doorway.webp", "Artwork: a hooded figure with a lantern standing in a tall, bright doorway", { sizes: "(min-width:700px) 45vw, 100vw" }) + "</figure>" + todo("Your portrait or character artwork. Put the picture in assets/img/photos and write its path next to \"portrait\".", "site.json");
    },
    "bio-short": function (el) { return load("biography.json").then(function (d) { var c = d.chapters[0]; el.innerHTML = has(c.body) && (SITE.previewMode || !c.draft) ? draftTag(c) + paras(c.body) : ""; }); },
    "project-reel": function (el) { return load("projects.json").then(function (d) {
      el.innerHTML = '<div class="reel" tabindex="0" role="region" aria-label="Projects">' + d.projects.map(function (p) { return '<a class="frame" data-morph href="' + projectUrl(p) + '">' + pic(p, { sizes: "(min-width:700px) 60vw, 82vw" }) + "<strong>" + esc(p.title) + "</strong><span>" + esc(has(p.status) ? p.status : "Status not announced yet") + "</span></a>"; }).join("") + '</div><div class="reel-nav"><button type="button" class="step" data-d="-1">Previous</button><button type="button" class="step" data-d="1">Next</button></div>';
      var r = $(".reel", el); $$(".step", el).forEach(function (b) { b.onclick = function () { r.scrollBy({ left: b.dataset.d * $(".frame", r).offsetWidth, behavior: TLW_storm.isStill() ? "auto" : "smooth" }); }; });
    }); },
    journal: function (el) { return posts().then(function (d) {
      var l = d.posts; if (!l.length) { el.innerHTML = '<p class="meta">The first story is on its way.</p>'; return; }
      el.innerHTML = '<a class="j-lead" data-morph href="' + postUrl(l[0]) + '"><figure class="lit">' + pic(l[0], { sizes: "(min-width:700px) 60vw, 100vw" }) + "</figure><h3>" + esc(l[0].title) + "</h3><p>" + esc(l[0].summary) + "</p></a><div class=\"j-more\">" + l.slice(1, 4).map(function (p) { return '<a href="' + postUrl(p) + '"><span class="meta">' + esc(p.category) + "</span><h3>" + esc(p.title) + "</h3></a>"; }).join("") + '<a class="link" href="blog.html">All stories</a></div>';
    }); },

    /* about */
    biography: function (el) { return load("biography.json").then(function (d) { book(el, d.chapters, "biography.json"); }); },
    values: function (el) { return load("biography.json").then(function (d) { el.innerHTML = (d.values || []).map(function (v) { return "<li>" + esc(v) + "</li>"; }).join(""); }); },
    "life-timeline": function (el) { return load("biography.json").then(function (d) { lights(el, d.timeline, "biography.json", "life"); }); },
    "about-memories": function (el) { return load("gallery.json").then(function (d) {
      var l = d.photos.filter(function (p) { return has(p.src) && /Personal Life|Family and Friends|Special Moments/.test(p.category); }).slice(0, 3);
      el.innerHTML = l.length ? '<div class="keepsakes">' + l.map(function (p) { return "<figure>" + img(p.src, p.alt) + "<figcaption>" + esc(p.caption) + "</figcaption></figure>"; }).join("") + "</div>" : todo("Photographs for the important memories. Pictures you add to the gallery under Personal Life, Family and Friends or Special Moments also appear here.", "gallery.json");
    }); },

    /* mental health */
    hope: function (el) { return load("mental-health.json").then(function (d) {
      var c = d.chapters.find(function (c) { return c.id === "messages-of-hope"; });
      el.innerHTML = c && has(c.points) && (SITE.previewMode || !c.draft) ? c.points.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + draftTag(c) : "";
    }); },
    part: function (el) { return load("mental-health.json").then(function (d) {
      var c = d.chapters.find(function (c) { return c.id === el.dataset.id; }); if (!c || (c.draft && !SITE.previewMode) || !written(c)) { el.remove(); return; }
      el.id = c.id; el.innerHTML = "<h2>" + esc(c.title) + "</h2><div>" + chapterBody(c, "mental-health.json") + "</div>";
    }); },
    "more-parts": function (el) { return load("mental-health.json").then(function (d) {
      var known = ["messages-of-hope"].concat($$('[data-view="part"]').map(function (x) { return x.dataset.id; }));
      el.innerHTML = visible(d.chapters).filter(written).filter(function (c) { return known.indexOf(c.id) < 0; }).map(function (c) { return '<section class="part" id="' + esc(c.id) + '"><h2>' + esc(c.title) + "</h2><div>" + chapterBody(c, "mental-health.json") + "</div></section>"; }).join("");
    }); },
    "letter-titles": function (el) { return load("letters.json").then(function (d) { el.innerHTML = visible(d.letters).map(function (l, i) { return '<li><a href="letters.html#letter-' + (i + 1) + '">' + esc(l.title) + "</a></li>"; }).join(""); }); },
    moods: function (el) { return load("songs.json").then(function (d) { el.innerHTML = d.themes.map(function (t) { return '<a href="songs.html#' + esc(t.id) + '">' + esc(t.name) + "</a>"; }).join(" "); }); },
    "blog-topic": function (el) { return posts().then(function (d) {
      var l = d.posts.filter(function (p) { return p.category === el.dataset.topic; });
      el.innerHTML = l.length ? l.map(function (p) { return '<a class="topic" data-morph href="' + postUrl(p) + '"><figure class="lit">' + pic(p, { sizes: "(min-width:700px) 45vw, 100vw" }) + "</figure><h3>" + esc(p.title) + "</h3><p>" + esc(p.summary) + "</p></a>"; }).join("") : '<p class="meta">Articles on this are on the way.</p>';
    }); },
    support: function (el) { return load("support.json").then(function (d) {
      el.innerHTML = d.lines.map(function (r) { return "<div><strong>" + (safeUrl(r.url) ? '<a href="' + esc(safeUrl(r.url)) + '" rel="noopener">' + esc(r.action) + "</a>" : esc(r.action)) + "</strong><span>" + esc(r.detail) + "</span></div>"; }).join("");
    }); },

    /* letters and songs */
    letters: function (el) { return load("letters.json").then(function (d) {
      var l = visible(d.letters); if (!l.length) { el.innerHTML = '<p class="meta">The first letter is being written.</p>'; return; }
      el.innerHTML = '<div class="envelopes" role="tablist" aria-label="Choose a letter">' + l.map(function (x, i) { return '<button type="button" role="tab" id="letter-' + (i + 1) + '" aria-controls="sheet">' + esc(x.title) + "</button>"; }).join("") + '</div><article class="sheet" id="sheet" role="tabpanel" tabindex="0"></article>';
      var b = $$(".envelopes button", el), s = $(".sheet", el);
      function pick(i, focus) {
        var x = l[i]; b.forEach(function (q, j) { q.setAttribute("aria-selected", j === i); q.tabIndex = j === i ? 0 : -1; }); s.setAttribute("aria-labelledby", b[i].id);
        s.classList.remove("open"); void s.offsetWidth; s.classList.add("open"); s.innerHTML = draftTag(x) + "<h2>" + esc(x.title) + "</h2>" + paras(x.body) + '<p class="signed">' + esc(x.signature || "Chris") + "</p>";
        if (focus) b[i].focus(); countTodos();
      }
      b.forEach(function (q, i) { q.onclick = function () { pick(i); }; q.onkeydown = function (e) { var k = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[e.key]; if (k !== undefined) { e.preventDefault(); pick((k + b.length) % b.length, true); } }; });
      function fromHash() { var m = location.hash.match(/^#letter-(\d+)$/); pick(m && l[m[1] - 1] ? m[1] - 1 : 0); } addEventListener("hashchange", fromHash); fromHash();
    }); },
    songs: function (el) { return load("songs.json").then(function (d) {
      el.innerHTML = '<div class="mood-list" role="tablist" aria-label="Choose how you feel">' + d.themes.map(function (t) { return '<button role="tab" type="button" aria-controls="song-panel" id="mood-' + esc(t.id) + '">' + esc(t.name) + "</button>"; }).join("") + '</div><div class="song-now" role="tabpanel" id="song-panel" tabindex="0"></div>';
      var b = $$(".mood-list button", el), p = $(".song-now", el);
      function pick(i, focus) {
        var t = d.themes[i], s = (t.songs || []).filter(function (x) { return has(x.title); });
        b.forEach(function (x, j) { x.setAttribute("aria-selected", j === i); x.tabIndex = j === i ? 0 : -1; });
        p.setAttribute("aria-labelledby", b[i].id);
        p.innerHTML = "<h2>" + esc(t.line) + "</h2>" + (s.length ? '<ul class="tracks">' + s.map(track).join("") + "</ul>" : todo("A song of yours for " + t.name.toLowerCase() + ": the title, why it fits, and a Spotify or YouTube link (or an mp3 in assets/audio).", "songs.json") || '<p class="meta">Songs for this moment are on the way.</p>');
        if (focus) b[i].focus(); TLW_storm.weather(t.storm); syncPlay(); countTodos();
      }
      b.forEach(function (x, i) { x.onclick = function () { pick(i); }; x.onkeydown = function (e) { var k = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[e.key]; if (k !== undefined) { e.preventDefault(); pick((k + b.length) % b.length, true); } }; });
      var h = d.themes.findIndex(function (t) { return "#" + t.id === location.hash; }); pick(h < 0 ? 0 : h);
    }); },
    "featured-music": function (el) { return load("songs.json").then(function (d) {
      var s = (d.featured || []).filter(function (x) { return has(x.title); });
      el.innerHTML = s.length ? '<ul class="tracks">' + s.map(track).join("") + "</ul>" : todo("Your featured songs: title, a line about each, and where to listen.", "songs.json") || '<p class="meta">Featured songs are on the way.</p>';
    }); },

    /* projects */
    projects: function (el) { return load("projects.json").then(function (d) {
      el.innerHTML = d.projects.map(function (p) {
        return '<article class="exhibit" style="--n:' + Math.max(8, p.title.length) + '" id="' + esc(p.id) + '"><a data-morph href="' + projectUrl(p) + '"><figure class="lit">' + pic(p, { sizes: "(min-width:700px) 75vw, 100vw" }) + "</figure><h2>" + esc(p.title) + "</h2></a>" + '<div class="exhibit-notes">' + (has(p.description) ? "<p>" + esc([].concat(p.description)[0]) + "</p>" : "") + stages(p) + "</div></article>";
      }).join("");
    }); },
    project: function (el) { return load("projects.json").then(function (d) {
      var id = new URLSearchParams(location.search).get("id") || location.hash.slice(1), i = d.projects.findIndex(function (p) { return p.id === id; }), p = d.projects[i], f = "projects.json";
      if (!p) { el.innerHTML = '<div class="missing"><h1>That project is not here</h1><p>It may have been renamed.</p><a class="btn" href="projects.html">See all projects</a></div>'; document.title = "Project not found | The Legend Within"; return; }
      meta(p.title, has(p.description) ? [].concat(p.description)[0] : p.title + ", a project by Chris Legend of Shadows.");
      var need = [], n = d.projects[(i + 1) % d.projects.length], links = (p.links || []).filter(function (l) { return safeUrl(l.url); }), shots = (p.screenshots || []).filter(function (s) { return has(s.src); });
      var row = function (t, v, ask) { if (!has(v)) need.push(ask); var b = paras(v); return b ? "<section><h2>" + t + "</h2>" + b + "</section>" : ""; };
      if (!has(p.status)) need.push("its honest status today (idea, building, testing or released)");
      var facts = row("What it is", p.description, "what it is, in a sentence or two") + row("Why it exists", p.purpose, "why you started it") + row("Built with", has(p.technologies) ? p.technologies.join(", ") : "", "what it is built with") + row("Where it is going", p.goals, "where it is going next");
      if (!has(p.image)) need.push("a featured image"); if (!shots.length) need.push("screenshots");
      el.innerHTML = '<article class="case" data-v="' + i % 4 + '"><header><figure>' + pic(p, { eager: 1 }) + (has(p.image) ? "" : "<figcaption>Concept artwork, not a screenshot</figcaption>") + "</figure><h1>" + esc(p.title) + "</h1></header>" +
        '<div class="case-body"><div class="case-stage"><h2>Development</h2>' + stages(p) + (links.length ? links.map(function (l) { return '<a class="btn" href="' + esc(safeUrl(l.url)) + '" rel="noopener">' + esc(l.label) + "</a>"; }).join("") : "") + '</div><div class="case-facts">' + (facts || '<p class="lede">The full story of this project is being written.</p>') + (need.length ? todo("For " + p.title + ": " + need.join("; ") + ".", f) : "") + "</div></div>" +
        (shots.length ? '<div class="case-shots">' + shots.map(function (s) { return '<a href="' + esc(safeUrl(s.src)) + '">' + img(s.src, s.alt) + "</a>"; }).join("") + "</div>" : "") +
        '</article><a class="next-project" data-morph href="' + projectUrl(n) + '">' + pic(n) + "<span><small>Next project</small>" + esc(n.title) + '</span></a><p class="case-back"><a class="link" href="projects.html#' + esc(p.id) + '">Back to the laboratory</a></p>';
    }); },

    /* hobbies */
    hobbies: function (el) { return load("hobbies.json").then(function (d) {
      el.innerHTML = d.hobbies.map(function (h) { return '<article class="pastime"><figure class="lit">' + pic(h, { sizes: "(min-width:700px) 60vw, 100vw" }) + "</figure><div><h2>" + esc(h.title) + "</h2>" + (has(h.text) ? paras(h.text) : todo(h.prompt, "hobbies.json")) + "</div></article>"; }).join("");
    }); },
    "currently-into": function (el) { return load("hobbies.json").then(function (d) {
      var l = d.currentlyInto.filter(function (c) { return has(c.value) || SITE.previewMode; });
      el.innerHTML = l.length ? l.map(function (c) { return "<div><dt>" + esc(c.label) + "</dt><dd>" + (has(c.value) ? esc(c.value) : todo(c.prompt, "hobbies.json")) + "</dd></div>"; }).join("") : "<div><dt>Right now</dt><dd>The next update is on its way.</dd></div>";
    }); },

    /* what I offer */
    offers: function (el) { return load("offers.json").then(function (d) {
      el.innerHTML = visible(d.offers).map(function (o, i) {
        var ex = (o.projects || []).map(function (p) { return '<a class="link" href="' + projectUrl(p) + '">' + esc(p.title) + "</a>"; }).join(", ");
        return '<details class="service" name="service" id="' + esc(o.id) + '"' + (i ? "" : " open") + "><summary><h2>" + esc(o.title) + '</h2><i aria-hidden="true"></i></summary><div class="service-body"><div>' + draftTag(o) + '<div class="lede">' + paras(o.description) + '</div><h3>What I can help with</h3><ul class="points">' + o.help.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
          (has(o.experience) ? "<h3>Relevant experience</h3>" + paras(o.experience) : "") + (ex ? "<h3>Project examples</h3><p>" + ex + "</p>" : "") +
          (has(o.experience) && ex ? "" : todo([has(o.experience) ? "" : "what you have actually done in this area", ex ? "" : "projects that show it, by their id from projects.json"].filter(Boolean).join("; ") + ".", "offers.json")) +
          '<a class="btn" href="contact.html#' + esc(o.contact || "business") + '">Ask about this</a></div><figure>' + pic(o, { sizes: "(min-width:700px) 40vw, 100vw" }) + "</figure></div></details>";
      }).join("") || '<p class="lede soon">Details are being confirmed. <a class="link" href="contact.html">Get in touch</a> to talk about an idea.</p>';
    }); },
    "offer-work": function (el) { return load("projects.json").then(function (d) { el.innerHTML = d.projects.slice(0, 3).map(function (p) { return '<a data-morph href="' + projectUrl(p) + '"><figure class="lit">' + pic(p, { sizes: "(min-width:700px) 40vw, 100vw" }) + "</figure>" + esc(p.title) + "</a>"; }).join(""); }); },

    /* blog */
    blog: function (el) { return posts().then(function (d) {
      var cat = "", q = "", hash = decodeURIComponent(location.hash.slice(1));
      d.categories.forEach(function (c) { if (slugify(c) === hash) cat = c; });
      var info = $(".masthead-info"); if (info && d.posts.length) info.innerHTML = "<span>By Chris Legend of Shadows</span><span>" + d.posts.length + (d.posts.length === 1 ? " story" : " stories") + "</span><span>Latest: " + esc(fmtDate(d.posts[0].date)) + "</span>";
      el.innerHTML = '<h2 class="vh">Stories</h2><div class="front lead-slot"></div><div class="desk"><div class="sections" role="group" aria-label="Filter by category">' + ["All stories"].concat(d.categories).map(function (c, i) { return '<button type="button" data-c="' + (i ? esc(c) : "") + '">' + esc(c) + "</button>"; }).join("") + '</div><label class="search"><span>Search the stories</span><input type="search" id="q" autocomplete="off"></label></div><p class="vh" role="status"></p><div class="out"></div>';
      var out = $(".out", el);
      function story(p, cls) { return '<article class="story ' + cls + '"><a data-morph href="' + postUrl(p) + '"><figure class="lit">' + pic(p, { sizes: "(min-width:700px) 60vw, 100vw" }) + '</figure><div><span class="meta">' + esc(p.category) + "</span><h3>" + esc(p.title) + "</h3><p>" + esc(p.summary) + "</p>" + byline(p) + "</div></a></article>"; }
      function draw() {
        var l = d.posts.filter(function (p) { return (!cat || p.category === cat) && q.split(/\s+/).every(function (w) { return (p.title + " " + p.summary + " " + p.category + " " + p.text).toLowerCase().indexOf(w) >= 0; }); });
        $$(".sections button", el).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.c === cat); });
        $("[role=status]", el).textContent = l.length + " stories shown";
        out.className = "out " + (!q && !cat ? "front" : "results");
        out.innerHTML = !l.length ? '<p class="lede">' + (q ? "No story matches \u201c" + esc(q) + "\u201d" + (cat ? " in " + esc(cat) : "") + "." : "Nothing in " + esc(cat) + " yet.") + '</p><button class="btn" type="button" id="reset">Show all stories</button>' : l.slice(!q && !cat ? 1 : 0).map(function (p) { return story(p, ""); }).join("");
        $(".lead-slot", el).innerHTML = !q && !cat && l.length ? story(l[0], "cover") : "";
        lightUp(el);
      }
      el.addEventListener("click", function (e) { var b = e.target.closest(".sections button"); if (b) { cat = b.dataset.c; try { history.replaceState(null, "", cat ? "#" + slugify(cat) : location.pathname); } catch (x) {} draw(); } if (e.target.id === "reset") { cat = ""; q = ""; $("#q").value = ""; draw(); } });
      $("#q").oninput = function () { q = this.value.trim().toLowerCase(); draw(); };
      draw();
    }); },
    article: function (el) { return posts().then(function (d) {
      var id = new URLSearchParams(location.search).get("post") || location.hash.slice(1), i = d.posts.findIndex(function (p) { return p.slug === id; }), p = d.posts[i];
      if (!p) { el.innerHTML = '<div class="missing"><h1>That story is not here</h1><p>It may have been renamed or removed.</p><a class="btn" href="blog.html">See all stories</a></div>'; document.title = "Article not found | The Legend Within"; return; }
      meta(p.title, p.summary, p.date);
      var ld = document.createElement("script"); ld.type = "application/ld+json"; ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.summary, datePublished: p.date, articleSection: p.category, author: { "@type": "Person", name: SITE.owner || "Chris Legend of Shadows" } }); document.head.append(ld);
      var rel = d.posts.filter(function (x) { return x !== p; }).map(function (x) { var s = x.category === p.category ? 3 : 0; (x.tags || []).forEach(function (t) { if ((p.tags || []).indexOf(t) >= 0) s++; }); return [s, x]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 2).map(function (x) { return x[1]; });
      var newer = d.posts[i - 1], older = d.posts[i + 1], u = encodeURIComponent(location.href), ti = encodeURIComponent(p.title);
      var side = function (x, t) { return x ? '<a data-morph class="' + (t === "Next" ? "fwd" : "") + '" href="' + postUrl(x) + '">' + pic(x, { sizes: "50vw" }) + "<span><small>" + t + " story</small>" + esc(x.title) + "</span></a>" : ""; };
      el.innerHTML = '<div class="progress" aria-hidden="true"></div><article><header class="essay-head"><figure>' + pic(p, { eager: 1 }) + '</figure><div><p class="meta"><a href="blog.html#' + slugify(p.category) + '">' + esc(p.category) + "</a></p><h1>" + esc(p.title) + '</h1><p class="stand">' + esc(p.summary) + '</p><p class="meta">By ' + esc(SITE.owner || "Chris Legend of Shadows") + ', <time datetime="' + esc(p.date) + '">' + esc(fmtDate(p.date)) + "</time>, " + p.minutes + " minute read</p>" + draftTag(p) + '</div></header><div class="essay"><aside class="share"><h2>Share</h2><button type="button" id="copy">Copy link</button>' + (navigator.share ? '<button type="button" id="share">Share</button>' : "") + '<a rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '">Facebook</a><a rel="noopener" href="https://twitter.com/intent/tweet?text=' + ti + "&url=" + u + '">X</a><p role="status" class="meta" id="shared"></p></aside><div class="prose' + (/^[A-Za-z][^\n]{110,}/.test(p.text.trim()) ? " cap" : "") + '">' + markdown(p.text) + "</div></div></article>" +
        '<nav class="pager" aria-label="More stories">' + side(older, "Previous") + side(newer, "Next") + "</nav>" +
        (rel.length ? '<section class="related"><h2>Related stories</h2><ul>' + rel.map(function (x) { return '<li><a href="' + postUrl(x) + '"><h3>' + esc(x.title) + "</h3><p>" + esc(x.summary) + "</p></a></li>"; }).join("") + '</ul><a class="link" href="blog.html">All stories</a></section>' : "");
      var note = $("#shared"), prog = $(".progress"), prose = $(".prose");
      addEventListener("scroll", function () { var b = prose.getBoundingClientRect(); prog.style.transform = "scaleX(" + Math.max(0, Math.min(1, (innerHeight * .6 - b.top) / b.height)) + ")"; }, { passive: true });
      $("#copy").onclick = function () { var ok = function () { note.textContent = "Link copied."; }, no = function () { note.textContent = "Copy this link: " + location.href; }; if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(ok, no); else no(); };
      if ($("#share")) $("#share").onclick = function () { navigator.share({ title: p.title, url: location.href }).catch(function () {}); };
    }); },

    /* memories */
    gallery: function (el) { return load("gallery.json").then(function (d) {
      var all = d.photos.filter(function (p) { return has(p.src) || SITE.previewMode; }), cat = "", shown = all, at = 0;
      if (!all.length) { el.innerHTML = '<p class="lede">The first photographs are still developing.</p>'; return; }
      el.innerHTML = '<div class="collections" role="group" aria-label="Collections">' + ["Everything"].concat(d.categories).map(function (c, i) { return '<button type="button" data-c="' + (i ? esc(c) : "") + '">' + esc(c) + "</button>"; }).join("") + '</div><p class="vh" role="status"></p><div class="wall"></div>';
      var body = function (p, big) { return has(p.src) ? img(p.src, p.alt) : '<span class="blank"><b>' + esc(p.category) + "</b>Waiting for a photograph" + (big ? "<small>Add one in content/gallery.json</small>" : "") + "</span>"; };
      function draw() {
        shown = all.filter(function (p) { return !cat || p.category === cat; });
        $$(".collections button", el).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.c === cat); });
        $("[role=status]", el).textContent = shown.length + " shown";
        $(".wall", el).innerHTML = shown.map(function (p, i) { return '<button type="button" class="print' + (has(p.src) ? "" : " empty") + '" data-i="' + i + '">' + body(p) + (has(p.src) ? "<em>" + esc(p.caption || p.category) + "</em>" : "") + "</button>"; }).join("") || "<p>Nothing here yet.</p>";
      }
      var soft = function (fn) { if (document.startViewTransition && !TLW_storm.isStill()) document.startViewTransition(fn); else fn(); };
      var box = document.createElement("dialog"); box.className = "box"; box.setAttribute("aria-label", "Photograph viewer");
      box.innerHTML = '<button class="close" type="button">Close</button><div class="box-img"></div><div class="box-bar"><button class="go-back" type="button">Previous</button><p aria-live="polite"></p><button class="go-on" type="button">Next</button></div>';
      document.body.append(box);
      function show(i) { at = (i + shown.length) % shown.length; var p = shown[at]; $(".box-img", box).innerHTML = body(p, true).replace('loading="lazy"', ""); $("p", box).innerHTML = esc(has(p.src) ? p.caption || p.category : "Empty frame: " + p.category) + (has(p.date) ? '<br><span class="meta">' + esc(fmtDate(p.date)) + "</span>" : ""); }
      el.addEventListener("click", function (e) {
        var c = e.target.closest(".collections button"), s = e.target.closest(".print"); if (c) soft(function () { cat = c.dataset.c; draw(); });
        if (s) { s.style.viewTransitionName = "photo"; soft(function () { s.style.viewTransitionName = ""; show(+s.dataset.i); $(".box-img", box).firstChild.style.viewTransitionName = "photo"; box.showModal(); }); }
      });
      $(".go-back", box).onclick = function () { show(at - 1); }; $(".go-on", box).onclick = function () { show(at + 1); }; $(".close", box).onclick = function () { box.close(); };
      box.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") show(at - 1); if (e.key === "ArrowRight") show(at + 1); });
      var sx = null, sy; var pi = $(".box-img", box);
      pi.addEventListener("touchstart", function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
      pi.addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(at + (dx < 0 ? 1 : -1)); sx = null; });
      pi.addEventListener("click", function (e) { if (e.target === pi) box.close(); });
      draw();
    }); },

    /* achievements */
    accomplishments: function (el) { return load("achievements.json").then(function (d) {
      var l = visible(d.accomplishments).filter(function (a) { return SITE.previewMode || has(a.body); });
      el.innerHTML = l.length ? l.map(function (a, i) { return '<li><details name="win"' + (i ? "" : " open") + "><summary>" + (has(a.when) ? '<span class="when">' + esc(a.when) + "</span>" : "") + "<h3>" + esc(a.title) + "</h3></summary><div>" + draftTag(a) + paras(a.body) + (has(a.when) && has(a.body) ? "" : todo(a.prompt, "achievements.json")) + "</div></details></li>"; }).join("") : "<li><p>The first milestones are being written up.</p></li>";
    }); },
    goals: function (el) { return load("achievements.json").then(function (d) {
      var l = visible(d.goals).filter(written); if (!l.length) { el.innerHTML = "<li><p>The next steps are being written down.</p></li>"; return; }
      el.innerHTML = l.map(function (g, i) { return '<li style="--i:' + i + '"><h3>' + esc(g.title) + "</h3><div>" + (has(g.when) ? '<p class="when">' + esc(g.when) + "</p>" : "") + draftTag(g) + paras(g.body) + (has(g.body) ? "" : todo(g.prompt, "achievements.json")) + "</div></li>"; }).join("");
    }); },

    /* community and contact */
    social: function (el) { return load("social-links.json").then(function (d) {
      var l = d.links.filter(function (s) { return (!el.dataset.group || el.dataset.group.split(" ").indexOf(s.group) >= 0) && (safeUrl(s.url) || SITE.previewMode); });
      el.innerHTML = l.length ? l.map(function (s) { var u = safeUrl(s.url); return u ? '<a class="channel" rel="me noopener" href="' + esc(u) + '"><strong>' + esc(s.platform) + "</strong><span>" + esc(s.handle || s.action || "Open " + s.platform) + "</span></a>" : '<div class="channel"><strong>' + esc(s.platform) + "</strong>" + todo("The web address of your " + s.platform + " page.", "social-links.json") + "</div>"; }).join("") : '<p class="meta">Links are on their way.</p>';
    }); },
    family: function (el) { return load("social-links.json").then(function (d) { el.innerHTML = has(d.greenHeartFamily.body) ? paras(d.greenHeartFamily.body) : todo("The approved public description of the Green Heart Family: what it is, who it is for, and how someone can join.", "social-links.json") || "<p>More about the family is coming soon.</p>"; }); },
    contact: function (el) {
      var main = SITE.email;
      el.innerHTML = (has(main) ? '<p><a class="mail" href="mailto:' + esc(main) + '">' + esc(main).replace("@", "<wbr>@") + "</a></p>" : todo("The email address you want the public to use.", "site.json") || '<p class="lede">An email address is on its way. Until then, reach out through the links below.</p>') +
        '<h2 class="vh">Reasons to write</h2><div class="ways">' + (SITE.inquiries || []).map(function (q) { var m = q.email || main; return '<div id="' + esc(q.id) + '"><h3>' + esc(q.title) + "</h3><p>" + esc(q.text) + "</p>" + (has(m) ? '<a class="link" href="mailto:' + esc(m) + "?subject=" + encodeURIComponent(q.subject || q.title) + '">Email about this</a>' : "") + "</div>"; }).join("") + "</div>";
    }
  };
  function meta(title, desc, date) {
    var full = title + " | The Legend Within", here = location.href.split("#")[0]; document.title = full;
    [["name", "description", desc], ["property", "og:title", full], ["property", "og:description", desc], ["property", "og:url", here]].concat(date ? [["property", "og:type", "article"], ["property", "article:published_time", date]] : []).forEach(function (m) { var t = $("meta[" + m[0] + '="' + m[1] + '"]'); if (!t) { t = document.createElement("meta"); t.setAttribute(m[0], m[1]); document.head.append(t); } t.content = m[2]; });
    var can = document.createElement("link"); can.rel = "canonical"; can.href = here; document.head.append(can);
  }

  /* ---------- preview bar: steps through what is still missing ---------- */
  var pb;
  function countTodos() {
    if (!SITE.previewMode) return;
    var n = $$(".todo,.draft").length;
    if (!pb) {
      try { if (sessionStorage.getItem("tlw-pb")) return; } catch (e) {}
      pb = document.createElement("div"); pb.className = "previewbar"; pb.innerHTML = '<button type="button"></button><button type="button" aria-label="Hide this note">\u00d7</button>'; document.body.append(pb);
      var at = -1, b = $$("button", pb);
      b[0].onclick = function () { var t = $$(".todo,.draft").filter(function (x) { return x.offsetParent; }); if (!t.length) return; at = (at + 1) % t.length; $$(".hit").forEach(function (x) { x.classList.remove("hit"); }); t[at].classList.add("hit"); t[at].scrollIntoView({ block: "center" }); };
      b[1].onclick = function () { pb.hidden = true; try { sessionStorage.setItem("tlw-pb", "1"); } catch (e) {} };
    }
    onScroll(); pb.hidden = !n; $("button", pb).textContent = "Preview: " + n + " to finish. Show next";
  }

  /* ---------- navigation and page furniture ---------- */
  var top = $(".top"), burger = $(".burger"), nav = $(".nav"), up = $(".to-top");
  function menu(open) { root.classList.toggle("menu-open", open); burger.setAttribute("aria-expanded", open); burger.textContent = open ? "Close" : "Menu"; $$("main,.foot,.next").forEach(function (m) { m.inert = open; }); }
  burger.onclick = function () { menu(!root.classList.contains("menu-open")); };
  addEventListener("keydown", function (e) { if (e.key === "Escape" && root.classList.contains("menu-open")) { menu(false); burger.focus(); } });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) menu(false); });
  matchMedia("(min-width:700px)").addEventListener("change", function () { menu(false); });
  function onScroll() { top.classList.toggle("solid", scrollY > 40); up.classList.toggle("on", scrollY > innerHeight); if (pb) pb.classList.toggle("on", scrollY > 240); }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  up.onclick = function () { scrollTo({ top: 0 }); $(".brand").focus({ preventScroll: true }); };
  function fxLabel() { $$(".fx-toggle").forEach(function (b) { b.textContent = TLW_storm.isStill() ? "Turn the storm effects on" : "Turn the storm effects off"; }); }
  $$(".fx-toggle").forEach(function (b) { b.onclick = function () { TLW_storm.setStill(!TLW_storm.isStill()); fxLabel(); }; }); fxLabel();
  var here = $(".nav [aria-current]"), row = $(".nav ul"); if (here && row.scrollWidth > row.clientWidth) row.scrollLeft = here.offsetLeft - row.clientWidth / 2 + here.offsetWidth / 2;

  /* Pictures light up as you reach them, like a lantern being carried past */
  var lamp = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); lamp.unobserve(e.target); } }); }, { rootMargin: "0px 0px -14%" });
  function lightUp(r) { $$(".lit:not(.in)", r).forEach(function (x) { lamp.observe(x); }); }
  lightUp(document);

  /* The picture you tap grows into the next page */
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-morph]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; var p = $("img", a); if (!p) return;
    $$(".morph").forEach(function (x) { x.classList.remove("morph"); }); p.classList.add("morph"); root.classList.add("morphing");
  }, true);
  addEventListener("pageshow", function (e) { if (e.persisted) { root.classList.remove("morphing"); menu(false); } });

  load("site.json").then(function (s) {
    SITE = s;
    (s.extraPages || []).forEach(function (p) { if (safeUrl(p.url)) $$(".nav ul,.foot-links").forEach(function (u) { var li = document.createElement("li"), a = document.createElement("a"); a.href = safeUrl(p.url); a.textContent = p.title; if (location.pathname.split("/").pop() === p.url) a.setAttribute("aria-current", "page"); li.append(a); u.append(li); }); });
    /* your own character art on the cover: the scene without the hooded figure, and your picture standing in it */
    if (has(s.heroArtwork)) $$(".storm").forEach(function (h) {
      var i = new Image(); i.className = "storm-custom"; i.alt = s.heroArtworkAlt || ""; i.src = safeUrl(s.heroArtwork); $(".storm-figure", h).replaceWith(i); h.dataset.custom = "1";
      $$(".storm-dark source, .storm-dark img, .storm-lit source, .storm-lit img", h).forEach(function (x) { ["src", "srcset"].forEach(function (a) { if (x.hasAttribute(a)) x.setAttribute(a, x.getAttribute(a).replace(/home-storm-(?!empty)/g, "home-storm-empty-")); }); });
      TLW_storm.repaint();
    });
  }).catch(function (e) { SITE.error = e.message; console.error(e); }).then(function () {
    return Promise.all($$("[data-view]").map(function (el) {
      return Promise.resolve().then(function () { if (SITE.error) throw new Error(SITE.error); return V[el.dataset.view](el); }).catch(function (e) {
        console.error(e);
        el.innerHTML = '<div class="oops"><strong>This part could not load.</strong><br>' + esc(location.protocol === "file:" ? "The site has to be opened from a web address, such as GitHub Pages. README.md explains how." : e.message) + "</div>";
      });
    }));
  }).then(function () {
    countTodos(); lightUp(document); root.classList.add("ready");
    var t = location.hash && document.getElementById(location.hash.slice(1));
    if (t) { if (t.matches("details")) t.open = true; if (!t.matches("[role=tab]")) t.scrollIntoView(); }
  });
})();
