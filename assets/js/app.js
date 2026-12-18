/* Shared behaviour: loads the files in /content, draws them into the pages, and runs navigation.
   You do not need to edit this file to change the website's words, photos, posts or links. */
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
  function todo(what, file) { return SITE.previewMode ? '<div class="todo"><b>Chris to add</b>' + esc(what) + "<small>Edit: content/" + esc(file) + "</small></div>" : ""; }
  function draftTag(o) { return o && o.draft && SITE.previewMode ? '<div><span class="draft" data-draft>Draft for Chris to approve</span></div>' : ""; }
  function visible(list) { return (list || []).filter(function (o) { return SITE.previewMode || !o.draft; }); }
  function fmtDate(d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return d || "";
    var p = d.split("-"); return new Date(+p[0], p[1] - 1, +p[2]).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }

  /* ---------- artwork: every name gets its own lightning strike ---------- */
  function seed(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h += 0x6D2B79F5; var t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var INKS = [["#0d2260", "#dbe8ff", "#1f5cff"], ["#1f5cff", "#ffffff", "#0d2260"], ["#020a26", "#8db4ff", "#1a3f9e"], ["#dbe8ff", "#1f5cff", "#86abff"], ["#12348f", "#ffffff", "#020a26"]];
  function art(name, o) {
    o = o || {}; var r = seed(name), w = o.w || 600, h = o.h || 400, ink = INKS[r() * (o.dark ? 3 : INKS.length) | 0];
    if (o.green) ink = ["#04210f", "#39ff88", "#0d5c2f"];
    var x0 = w * (.25 + r() * .5), x1 = w * (.25 + r() * .5), bolt = window.TLW_makeBolt(x0, -10, x1, h + 10, r), s = Math.min(w, h) / 100;
    var path = function (dx, col, m, op) {
      return bolt.map(function (g) { return '<path d="M' + g.p.map(function (p) { return (p[0] + dx).toFixed(1) + " " + p[1].toFixed(1); }).join("L") + '" fill="none" stroke="' + col + '" stroke-opacity="' + op + '" stroke-linejoin="round" stroke-linecap="round" stroke-width="' + Math.max(.8, g.w * s * m).toFixed(2) + '"/>'; }).join("");
    };
    var side = x0 < w / 2 ? 1 : -1, main = bolt[bolt.length - 1].p;
    var fill = '<path d="M' + main.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + "L" + (side > 0 ? w + 20 : -20) + " " + (h + 10) + "L" + (side > 0 ? w + 20 : -20) + ' -10Z" fill="' + ink[2] + '" opacity=".55"/>';
    return '<svg class="art" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100%" height="100%" fill="' + ink[0] + '"/>' + fill + path(0, ink[1], 2.6, 1) + "</svg>";
  }
  function picture(src, alt, name, o) {
    src = safeUrl(src);
    return src ? '<img src="' + esc(src) + '" alt="' + esc(alt || "") + '" loading="lazy" decoding="async">' : art(name, o);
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

  /* ---------- reusable pieces ---------- */
  /* One chapter on screen at a time, like turning pages. Each has its own address: about.html#music */
  function chapters(el, list, file) {
    list = visible(list);
    var id = function (c) { return "read-" + c.id; };
    el.innerHTML = '<div class="reader"><nav class="index" aria-label="Chapters">' + list.map(function (c) { return '<a href="#' + esc(c.id) + '">' + esc(c.title) + "</a>"; }).join("") + '</nav><div class="pages">' + list.map(function (c, i) {
      var body = draftTag(c) + paras(c.body), need = c.prompt ? todo(c.prompt, file) : "";
      if (has(c.points)) body += '<ul class="bullets">' + c.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>";
      (c.photos || []).forEach(function (p) { if (has(p.src)) body += '<figure><img src="' + esc(safeUrl(p.src)) + '" alt="' + esc(p.alt) + '" loading="lazy">' + (has(p.caption) ? "<figcaption>" + esc(p.caption) + "</figcaption>" : "") + "</figure>"; });
      if (!body && !need) body = '<p class="muted">This chapter is still being written.</p>';
      var a = list[i - 1], b = list[i + 1];
      return '<section class="chapter" id="' + esc(id(c)) + '" tabindex="-1" hidden><p class="muted count">' + (i + 1) + " of " + list.length + "</p><h2>" + esc(c.title) + "</h2>" + body + need +
        '<div class="turn">' + (a ? '<a class="btn" href="#' + esc(a.id) + '">Back</a>' : "") + (b ? '<a class="btn solid" href="#' + esc(b.id) + '">Next: ' + esc(b.title) + "</a>" : "") + "</div></section>";
    }).join("") + "</div></div>";
    var links = $$(".index a", el), pages = $$(".chapter", el);
    function show(h, move) {
      var n = list.findIndex(function (c) { return c.id === h; }); if (n < 0) { if (move && h) return; n = 0; }
      pages.forEach(function (p, i) { p.hidden = i !== n; });
      links.forEach(function (a, i) { if (i === n) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      var bar = $(".index", el); bar.scrollLeft = links[n].offsetLeft - bar.clientWidth / 2 + links[n].offsetWidth / 2;
      if (move) { $(".reader", el).scrollIntoView(); pages[n].focus({ preventScroll: true }); }
      countTodos();
    }
    addEventListener("hashchange", function () { show(location.hash.slice(1), true); });
    var start = location.hash.slice(1); show(start, list.some(function (c) { return c.id === start; }));
  }

  function timeline(el, list, file, name) {
    list = visible(list).filter(function (n) { return SITE.previewMode || has(n.body); });
    if (!list.length) { el.innerHTML = '<p class="muted">The timeline is still being written.</p>'; return; }
    var r = seed(name), ys = list.map(function (_, i) { return i % 2 ? 112 + r() * 12 : 72 + r() * 12; }), id = "tl-" + name;
    el.innerHTML = '<div class="tl-track"><div class="tl-in" role="tablist" aria-label="Timeline"><svg aria-hidden="true"></svg>' + list.map(function (n, i) {
      return '<button class="tl-node ' + (i % 2 ? "dn" : "up") + '" role="tab" id="' + id + i + '" aria-controls="' + id + '" style="--y:' + ys[i] + 'px"><span>' + esc(n.title) + "</span></button>";
    }).join("") + '</div></div><div class="tl-panel" role="tabpanel" id="' + id + '" tabindex="0"></div>';
    var nodes = $$(".tl-node", el), panel = $(".tl-panel", el), box = $(".tl-in", el);
    function pick(i, focus) {
      nodes.forEach(function (b, j) { b.setAttribute("aria-selected", j === i); b.tabIndex = j === i ? 0 : -1; });
      var n = list[i]; panel.setAttribute("aria-labelledby", id + i);
      panel.innerHTML = (has(n.when) ? '<p class="tl-when">' + esc(n.when) + "</p>" : "") + "<h3>" + esc(n.title) + "</h3>" + draftTag(n) + paras(n.body) + (has(n.when) && has(n.body) ? "" : todo(n.prompt || "When this happened and what it meant.", file));
      var t = $(".tl-track", el); t.scrollTo({ left: nodes[i].offsetLeft - t.clientWidth / 2 + nodes[i].offsetWidth / 2, behavior: TLW_storm.isStill() ? "auto" : "smooth" });
      if (focus) nodes[i].focus({ preventScroll: true });
      countTodos();
    }
    nodes.forEach(function (b, i) {
      b.onclick = function () { pick(i); };
      b.onkeydown = function (e) { var k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: nodes.length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); pick((k + nodes.length) % nodes.length, true); };
    });
    function wire() {
      var w = box.offsetWidth; if (!w) return; var q = seed(name + "w"), pts = [[0, 98]];
      nodes.forEach(function (b, i) { pts.push([b.offsetLeft + b.offsetWidth / 2, ys[i]]); }); pts.push([w, 98]);
      var d = "M0 98"; for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i]; for (var j = 1; j < 6; j++) { var f = j / 6; d += "L" + (a[0] + (b[0] - a[0]) * f + (q() - .5) * 16).toFixed(1) + " " + (a[1] + (b[1] - a[1]) * f + (q() - .5) * 34).toFixed(1); } d += "L" + b[0] + " " + b[1]; }
      $("svg", box).innerHTML = '<path d="' + d + '" fill="none" stroke="#1f5cff" stroke-width="3" stroke-linejoin="round"/>';
    }
    new ResizeObserver(wire).observe(box); pick(0);
  }

  function postUrl(p) { return "article.html?post=" + encodeURIComponent(p.slug); }
  function postArt(p, o) { return picture(p.image, p.imageAlt, p.slug, Object.assign({ green: p.category === "Mental Health Awareness" }, o)); }
  function postCard(p, lead) {
    return '<article class="card' + (lead ? " lead-card" : "") + '"><div class="frame">' + postArt(p) + "</div><div><p class=\"meta\">" + esc(p.category) + "</p><h3><a href=\"" + postUrl(p) + '">' + esc(p.title) + '</a></h3><p style="margin:10px 0">' + esc(p.summary) + '</p><p class="meta">' + esc(fmtDate(p.date)) + (p.minutes ? ", " + p.minutes + " min read" : "") + "</p></div></article>";
  }
  function posts() {
    return load("blog-posts.json").then(function (d) {
      var list = visible(d.posts).map(function (p, i) { return Object.assign({ _i: i }, p); }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a._i - b._i; });
      return Promise.all(list.map(function (p) { return load("posts/" + p.slug + ".md").then(function (t) { p.text = t; p.minutes = Math.max(1, Math.round(t.split(/\s+/).length / 220)); return p; }, function () { p.text = ""; return p; }); })).then(function () { return { categories: d.categories, posts: list }; });
    });
  }

    function projectBody(p) {
    var f = "projects.json", need = [], row = function (t, v, ask) { if (!has(v)) need.push(ask); var b = paras(v); return b ? "<div><dt>" + t + "</dt><dd>" + b + "</dd></div>" : ""; };
    var links = (p.links || []).filter(function (l) { return safeUrl(l.url); });
    var shots = (p.screenshots || []).filter(function (s) { return has(s.src); });
    var status = '<div><dt>Development status</dt><dd>' + (has(p.status) ? paras(p.status) : "<p>Not announced yet.</p>") + "</dd></div>"; if (!has(p.status)) need.push("its honest status today (idea, in development, testing or released)");
    var facts = row("What it is", p.description, "what it is, in a sentence or two") + row("Why it exists", p.purpose, "why you started it") +
      row("Built with", has(p.technologies) ? p.technologies.join(", ") : "", "what it is built with") + row("Where it is going", p.goals, "where it is going next");
    if (!has(p.image)) need.push("a featured image"); if (!shots.length) need.push("screenshots");
    return '<div><div class="frame">' + picture(p.image, p.imageAlt, p.title, { w: 600, h: 450 }) + "</div>" +
      (shots.length ? '<div class="shots">' + shots.map(function (s) { return '<a href="' + esc(safeUrl(s.src)) + '"><img src="' + esc(safeUrl(s.src)) + '" alt="' + esc(s.alt) + '" loading="lazy"></a>'; }).join("") + "</div>" : "") + "</div>" +
      '<dl class="facts">' + status + facts +
      (links.length ? "<div><dt>Links</dt><dd>" + links.map(function (l) { return '<a href="' + esc(safeUrl(l.url)) + '" rel="noopener">' + esc(l.label) + "</a>"; }).join("<br>") + "</dd></div>" : "") + (need.length ? "<div><dd>" + todo("For " + p.title + ": " + need.join("; ") + ".", f) + "</dd></div>" : "") + "</dl>";
  }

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
    return '<li class="track">' + (a ? '<button class="play" type="button" data-src="' + esc(a) + '" data-title="' + esc(s.title) + '" aria-label="Play ' + esc(s.title) + '">' + PLAY + "</button>" : "") + "<div><strong>" + esc(s.title) + "</strong>" + esc(s.note || "") + "</div>" + links.map(function (l) { return '<a href="' + esc(safeUrl(l.url)) + '" rel="noopener">' + esc(l.label) + "</a>"; }).join("") + "</li>";
  }

  /* ---------- views: <div data-view="name"> ---------- */
  var V = {
    biography: function (el) { return load("biography.json").then(function (d) { chapters(el, d.chapters, "biography.json"); }); },
    "life-timeline": function (el) { return load("biography.json").then(function (d) { timeline(el, d.timeline, "biography.json", "life"); }); },
    portrait: function (el) {
      el.innerHTML = '<figure style="margin:0"><div class="frame portrait">' + picture(SITE.portrait, SITE.portraitAlt, "Chris Legend of Shadows", { w: 400, h: 500 }) + "</div>" + (has(SITE.portrait) ? "" : '<div style="margin-top:12px">' + todo("Your portrait or character artwork. Put the picture in assets/img and write its name next to \"portrait\".", "site.json") + "</div>") + "</figure>";
    },
    "bio-short": function (el) { return load("biography.json").then(function (d) { var c = d.chapters[0]; el.innerHTML = (has(c.body) && (SITE.previewMode || !c.draft) ? draftTag(c) + paras(c.body) : ""); }); },
    advocacy: function (el) { return load("mental-health.json").then(function (d) { chapters(el, d.chapters, "mental-health.json"); }); },
    support: function (el) { return load("support.json").then(function (d) {
      var l = d.lines; if (el.dataset.limit) l = l.slice(0, +el.dataset.limit);
      el.innerHTML = '<div class="help">' + l.map(function (r) { return "<div><strong>" + (safeUrl(r.url) ? '<a href="' + esc(safeUrl(r.url)) + '" rel="noopener">' + esc(r.action) + "</a>" : esc(r.action)) + "</strong><span>" + esc(r.detail) + "</span></div>"; }).join("") + "</div>";
    }); },
    letters: function (el) { return load("letters.json").then(function (d) {
      var l = visible(d.letters);
      el.innerHTML = '<div class="letters">' + l.map(function (x, i) { return '<details class="letter"' + (i ? "" : " open") + "><summary>" + esc(x.title) + '<i class="plus"></i></summary><div class="letter-body">' + draftTag(x) + paras(x.body) + "<p>" + esc(x.signature || "Chris") + "</p></div></details>"; }).join("") + "</div>" + (l.length ? "" : '<p>The first letter is being written.</p>');
    }); },
    songs: function (el) { return load("songs.json").then(function (d) {
      el.innerHTML = '<div class="chips" role="tablist" aria-label="Choose how you feel">' + d.themes.map(function (t) { return '<button class="chip" role="tab" type="button" aria-controls="song-panel" id="mood-' + esc(t.id) + '">' + esc(t.name) + "</button>"; }).join("") + '</div><div class="song-now" role="tabpanel" id="song-panel" tabindex="0"></div>';
      var b = $$(".chip", el), p = $(".song-now", el);
      function pick(i, focus) {
        var t = d.themes[i], s = (t.songs || []).filter(function (x) { return has(x.title); });
        b.forEach(function (x, j) { x.setAttribute("aria-selected", j === i); x.tabIndex = j === i ? 0 : -1; });
        p.setAttribute("aria-labelledby", b[i].id);
        p.innerHTML = "<h2>" + esc(t.line) + "</h2>" + (s.length ? '<ul class="tracks">' + s.map(track).join("") + "</ul>" : todo("A song of yours for " + t.name.toLowerCase() + ": the title, why it fits, and a Spotify or YouTube link (or an mp3 in assets/audio).", "songs.json") || '<p class="muted">Songs for this moment are on the way.</p>');
        if (focus) b[i].focus(); TLW_storm.weather(t.storm); syncPlay(); countTodos();
      }
      b.forEach(function (x, i) { x.onclick = function () { pick(i); }; x.onkeydown = function (e) { var k = { ArrowRight: i + 1, ArrowLeft: i - 1 }[e.key]; if (k !== undefined) { e.preventDefault(); pick((k + b.length) % b.length, true); } }; });
      pick(0);
    }); },
    "featured-music": function (el) { return load("songs.json").then(function (d) {
      var s = (d.featured || []).filter(function (x) { return has(x.title); });
      el.innerHTML = s.length ? '<ul class="tracks">' + s.map(track).join("") + "</ul>" : todo("Your featured songs: title, a line about each, and where to listen.", "songs.json") || '<p class="muted">Featured songs are on the way.</p>';
    }); },
    projects: function (el) { return load("projects.json").then(function (d) {
      el.innerHTML = d.projects.map(function (p) { return '<details class="proj" id="' + esc(p.id) + '"><summary>' + picture(p.image, "", p.title, { w: 300, h: 224 }).replace("<img ", '<img class="art" ') + "<h2>" + esc(p.title) + '</h2><i class="plus"></i></summary><div class="proj-body" data-p="' + esc(p.id) + '"></div></details>'; }).join("");
      $$(".proj", el).forEach(function (x, i) { x.addEventListener("toggle", function () { var b = $(".proj-body", x); if (x.open && !b.innerHTML) { b.innerHTML = projectBody(d.projects[i]); countTodos(); } }); });
      var go = function () { var t = location.hash && document.getElementById(location.hash.slice(1)); if (t && t.classList.contains("proj")) { t.open = true; t.scrollIntoView(); } };
      addEventListener("hashchange", go); if (location.hash) go(); else $(".proj", el).open = true;
    }); },
    "project-names": function (el) { return load("projects.json").then(function (d) {
      el.innerHTML = '<ul class="names">' + d.projects.map(function (p) { return '<li><a href="projects.html#' + esc(p.id) + '">' + art(p.title, { w: 200, h: 200 }) + "<span>" + esc(p.title) + "</span></a></li>"; }).join("") + "</ul>";
    }); },
    hobbies: function (el) { return load("hobbies.json").then(function (d) {
      el.innerHTML = '<div class="hob">' + d.hobbies.map(function (h) { return "<article>" + picture(h.image, h.imageAlt, h.title + " hobby", { w: 600, h: 300, dark: true }) + "<h3>" + esc(h.title) + "</h3>" + (has(h.text) ? paras(h.text) : todo(h.prompt, "hobbies.json")) + "</article>"; }).join("") + "</div>";
    }); },
    "currently-into": function (el) { return load("hobbies.json").then(function (d) {
      var l = d.currentlyInto.filter(function (c) { return has(c.value) || SITE.previewMode; });
      el.innerHTML = l.length ? '<dl class="now">' + l.map(function (c) { return "<div><dt>" + esc(c.label) + "</dt><dd>" + (has(c.value) ? esc(c.value) : todo(c.prompt, "hobbies.json")) + "</dd></div>"; }).join("") + "</dl>" : "<p>The next update is on its way.</p>";
    }); },
    offers: function (el) { return load("offers.json").then(function (d) {
      var l = visible(d.offers);
      el.innerHTML = l.map(function (o) {
        var ex = (o.projects || []).map(function (p) { return '<a href="projects.html#' + esc(p.id) + '">' + esc(p.title) + "</a>"; }).join(", ");
        return '<details class="proj" name="offer" id="' + esc(o.id) + '"><summary>' + art(o.title, { w: 300, h: 224 }) + "<h2>" + esc(o.title) + '</h2><i class="plus"></i></summary><div class="offer-body">' + draftTag(o) + paras(o.description) + '<h3>What I can help with</h3><ul class="bullets">' + o.help.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
          (has(o.experience) ? "<h3>Relevant experience</h3>" + paras(o.experience) : SITE.previewMode ? "<h3>Relevant experience</h3>" + todo("What you have actually done in this area. Only list what you can stand behind.", "offers.json") : "") +
          (ex ? "<h3>Project examples</h3><p>" + ex + "</p>" : SITE.previewMode ? "<h3>Project examples</h3>" + todo("Projects that show this, by their id from projects.json.", "offers.json") : "") +
          '<p style="margin-top:22px"><a href="contact.html#' + esc(o.contact || "business") + '">Ask about ' + esc(o.title.charAt(0) === "A" && o.title.charAt(1) === "I" ? o.title : o.title.charAt(0).toLowerCase() + o.title.slice(1)) + "</a></p></div></details>";
      }).join("") || '<p class="lead">Details are being confirmed. <a href="contact.html">Get in touch</a> to talk about an idea.</p>';
    }); },
    "blog-latest": function (el) { return posts().then(function (d) { el.innerHTML = d.posts.length ? postCard(d.posts[0], true) + '<div class="cards">' + d.posts.slice(1, 4).map(function (p) { return postCard(p); }).join("") + "</div>" : "<p>The first article is on its way.</p>"; }); },
    "blog-topic": function (el) { return posts().then(function (d) { var l = d.posts.filter(function (p) { return p.category === el.dataset.topic; }); el.innerHTML = l.length ? '<div class="cards">' + l.map(function (p) { return postCard(p); }).join("") + "</div>" : "<p>Articles on this are on the way.</p>"; }); },
    blog: function (el) { return posts().then(function (d) {
      var cat = "", q = "", hash = decodeURIComponent(location.hash.slice(1));
      var slug = function (c) { return c.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
      d.categories.forEach(function (c) { if (slug(c) === hash) cat = c; });
      el.innerHTML = '<div class="tools"><label class="search"><span>Search articles</span><input type="search" id="q" autocomplete="off" placeholder="Try: support"></label><div class="chips" role="group" aria-label="Filter by category">' + ["All articles"].concat(d.categories).map(function (c, i) { return '<button class="chip" type="button" data-c="' + (i ? esc(c) : "") + '">' + esc(c) + "</button>"; }).join("") + '</div></div><h2 class="vh">Articles</h2><p class="vh" role="status"></p><div class="out"></div>';
      var out = $(".out", el);
      function draw() {
        var l = d.posts.filter(function (p) { return (!cat || p.category === cat) && q.split(/\s+/).every(function (w) { return (p.title + " " + p.summary + " " + p.category + " " + p.text).toLowerCase().indexOf(w) >= 0; }); });
        $$(".chip", el).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.c === cat); });
        $("[role=status]", el).textContent = l.length + " articles shown";
        out.innerHTML = !l.length ? '<p class="lead">' + (q ? "No article matches \u201c" + esc(q) + "\u201d" + (cat ? " in " + esc(cat) : "") + "." : "Nothing in " + esc(cat) + " yet.") + '</p><button class="btn" type="button" id="reset">Show all articles</button>' : !q && !cat ? postCard(l[0], true) + '<div class="cards">' + l.slice(1).map(function (p) { return postCard(p); }).join("") + "</div>" : '<div class="cards">' + l.map(function (p) { return postCard(p); }).join("") + "</div>";
      }
      el.addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (b) { cat = b.dataset.c; try { history.replaceState(null, "", cat ? "#" + slug(cat) : location.pathname); } catch (x) {} draw(); } if (e.target.id === "reset") { cat = ""; q = ""; $("#q").value = ""; draw(); } });
      $("#q").oninput = function () { q = this.value.trim().toLowerCase(); draw(); };
      draw();
    }); },
    article: function (el) { return posts().then(function (d) {
      var id = new URLSearchParams(location.search).get("post") || location.hash.slice(1), i = d.posts.findIndex(function (p) { return p.slug === id; }), p = d.posts[i];
      if (!p) { el.innerHTML = '<div class="wrap post-head" style="padding-bottom:120px"><h1>That article is not here</h1><p class="lead">It may have been renamed or removed.</p><div class="btns"><a class="btn solid" href="blog.html">See all articles</a></div></div>'; document.title = "Article not found | The Legend Within"; return; }
      var full = p.title + " | The Legend Within"; document.title = full;
      [["name", "description", p.summary], ["property", "og:title", full], ["property", "og:description", p.summary], ["property", "og:url", location.href.split("#")[0]], ["property", "og:type", "article"], ["property", "article:published_time", p.date]].forEach(function (m) { var t = $("meta[" + m[0] + '="' + m[1] + '"]'); if (!t) { t = document.createElement("meta"); t.setAttribute(m[0], m[1]); document.head.append(t); } t.content = m[2]; });
      var can = document.createElement("link"); can.rel = "canonical"; can.href = location.href.split("#")[0]; document.head.append(can);
      var ld = document.createElement("script"); ld.type = "application/ld+json"; ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.summary, datePublished: p.date, articleSection: p.category, author: { "@type": "Person", name: SITE.owner || "Chris Legend of Shadows" } }); document.head.append(ld);
      var rel = d.posts.filter(function (x) { return x !== p; }).map(function (x) { var s = x.category === p.category ? 3 : 0; (x.tags || []).forEach(function (t) { if ((p.tags || []).indexOf(t) >= 0) s++; }); return [s, x]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 3).map(function (x) { return x[1]; });
      var newer = d.posts[i - 1], older = d.posts[i + 1], u = encodeURIComponent(location.href), ti = encodeURIComponent(p.title);
      el.innerHTML = '<article><header class="wrap post-head"><p><a href="blog.html#' + p.category.toLowerCase().replace(/[^a-z0-9]+/g, "-") + '">' + esc(p.category) + "</a></p><h1>" + esc(p.title) + "</h1>" + draftTag(p) + '<p class="muted"><time datetime="' + esc(p.date) + '">' + esc(fmtDate(p.date)) + "</time>, " + p.minutes + ' min read</p></header><div class="frame post-cover">' + postArt(p, { w: 2100, h: 900 }) + '</div><div class="wrap sec"><div class="prose">' + markdown(p.text) + '</div><div class="share"><h2 style="font-size:1.3rem">Share this article</h2><div class="btns"><button class="btn" type="button" id="copy">Copy link</button>' + (navigator.share ? '<button class="btn" type="button" id="share">Share</button>' : "") + '<a class="btn" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '">Facebook</a><a class="btn" rel="noopener" href="https://twitter.com/intent/tweet?text=' + ti + "&url=" + u + '">X</a></div><p role="status" class="muted" id="shared" style="margin-top:12px"></p></div></div></article>' +
        '<nav class="pager" aria-label="More articles">' + (older ? '<a href="' + postUrl(older) + '"><small>Previous article</small>' + esc(older.title) + "</a>" : "<span></span>") + (newer ? '<a class="next" href="' + postUrl(newer) + '"><small>Next article</small>' + esc(newer.title) + "</a>" : "") + "</nav>" +
        (rel.length ? '<section class="sec"><div class="wrap"><div class="head"><h2>Related articles</h2><a href="blog.html">All articles</a></div><div class="cards">' + rel.map(function (x) { return postCard(x); }).join("") + "</div></div></section>" : "");
      var note = $("#shared");
      $("#copy").onclick = function () { var ok = function () { note.textContent = "Link copied."; }, no = function () { note.textContent = "Copy this link: " + location.href; }; if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(ok, no); else no(); };
      if ($("#share")) $("#share").onclick = function () { navigator.share({ title: p.title, url: location.href }).catch(function () {}); };
    }); },
    gallery: function (el) { return load("gallery.json").then(function (d) {
      var all = d.photos.filter(function (p) { return has(p.src) || SITE.previewMode; }), cat = "", shown = all, at = 0;
      if (!all.length) { el.innerHTML = '<p class="lead">The first photographs are on their way.</p>'; return; }
      el.innerHTML = '<div class="chips" role="group" aria-label="Filter photographs">' + ["Everything"].concat(d.categories).map(function (c, i) { return '<button type="button" class="chip" data-c="' + (i ? esc(c) : "") + '">' + esc(c) + "</button>"; }).join("") + '</div><p class="vh" role="status"></p><div class="grid"></div>';
      var pic = function (p) { return picture(p.src, p.alt, "photo " + p.category, { w: 600, h: 400 }); };
      var cap = function (p) { return has(p.src) ? p.caption || p.category : "Photo slot: " + p.category; };
      function draw() {
        shown = all.filter(function (p) { return !cat || p.category === cat; });
        $$(".chip", el).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.c === cat); });
        $("[role=status]", el).textContent = shown.length + " shown";
        $(".grid", el).innerHTML = shown.map(function (p, i) { return '<button type="button" class="shot' + (p.wide ? " wide" : "") + '" data-i="' + i + '">' + pic(p) + "<span>" + esc(cap(p)) + "</span></button>"; }).join("") || "<p>Nothing here yet.</p>";
      }
      var box = document.createElement("dialog"); box.className = "box"; box.setAttribute("aria-label", "Photograph viewer");
      box.innerHTML = '<button class="icon close" type="button" aria-label="Close"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M3 3l14 14M17 3L3 17" stroke="currentColor" stroke-width="3"/></svg></button><div class="box-img"></div><div class="box-bar"><button class="icon prev" type="button" aria-label="Previous photograph"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M13 3l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3"/></svg></button><p aria-live="polite"></p><button class="icon next" type="button" aria-label="Next photograph"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M7 3l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3"/></svg></button></div>';
      document.body.append(box);
      function show(i) { at = (i + shown.length) % shown.length; var p = shown[at]; $(".box-img", box).innerHTML = pic(p).replace('loading="lazy"', ""); $("p", box).innerHTML = esc(cap(p)) + (has(p.date) ? '<br><span class="muted">' + esc(fmtDate(p.date)) + "</span>" : has(p.src) ? "" : '<br><span class="muted">' + esc("Add a picture in content/gallery.json") + "</span>"); }
      el.addEventListener("click", function (e) { var c = e.target.closest(".chip"), s = e.target.closest(".shot"); if (c) { cat = c.dataset.c; draw(); } if (s) { show(+s.dataset.i); box.showModal(); } });
      $(".prev", box).onclick = function () { show(at - 1); }; $(".next", box).onclick = function () { show(at + 1); }; $(".close", box).onclick = function () { box.close(); };
      box.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") show(at - 1); if (e.key === "ArrowRight") show(at + 1); });
      var sx = null, sy; var pi = $(".box-img", box);
      pi.addEventListener("touchstart", function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
      pi.addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(at + (dx < 0 ? 1 : -1)); sx = null; });
      pi.addEventListener("click", function (e) { if (e.target === pi) box.close(); });
      draw();
    }); },
    "gallery-strip": function (el) { return load("gallery.json").then(function (d) {
      var l = d.photos.filter(function (p) { return has(p.src) || SITE.previewMode; }).slice(0, 7);
      el.innerHTML = l.length ? l.map(function (p) { return '<a class="shot" href="gallery.html">' + picture(p.src, p.alt, "photo " + p.category, { w: 500, h: 500 }) + "<span>" + esc(has(p.src) ? p.caption || p.category : "Photo slot: " + p.category) + "</span></a>"; }).join("") : '<p>The first photographs are on their way.</p>';
    }); },
    accomplishments: function (el) { return load("achievements.json").then(function (d) { timeline(el, d.accomplishments, "achievements.json", "wins"); }); },
    goals: function (el) { return load("achievements.json").then(function (d) { timeline(el, d.goals, "achievements.json", "goals"); }); },
    "wins-short": function (el) { return load("achievements.json").then(function (d) {
      var l = d.accomplishments.filter(function (a) { return has(a.body) && (SITE.previewMode || !a.draft); }).slice(0, 4);
      el.innerHTML = l.length ? '<ul class="bullets">' + l.map(function (a) { return "<li><strong>" + esc(a.title) + "</strong><br>" + esc([].concat(a.body)[0]) + "</li>"; }).join("") + "</ul>" : todo("Your first accomplishments. They will appear here as soon as you write them.", "achievements.json") || "<p>The first milestones are being written up.</p>";
    }); },
    social: function (el) { return load("social-links.json").then(function (d) {
      var l = d.links.filter(function (s) { return (!el.dataset.group || s.group === el.dataset.group) && (safeUrl(s.url) || SITE.previewMode); });
      el.innerHTML = l.length ? '<div class="socials">' + l.map(function (s) { var u = safeUrl(s.url); return u ? '<a class="social" rel="me noopener" href="' + esc(u) + '"><strong>' + esc(s.platform) + "</strong><span>" + esc(s.handle || s.action || "Open " + s.platform) + "</span></a>" : '<div class="social"><strong>' + esc(s.platform) + "</strong>" + todo("The web address of your " + s.platform + " page.", "social-links.json") + "</div>"; }).join("") + "</div>" : '<p class="muted">Links are on their way.</p>';
    }); },
    family: function (el) { return load("social-links.json").then(function (d) { el.innerHTML = has(d.greenHeartFamily.body) ? paras(d.greenHeartFamily.body) : todo("The approved public description of the Green Heart Family: what it is, who it is for, and how someone can join.", "social-links.json") || "<p>More about the family is coming soon.</p>"; }); },
    contact: function (el) {
      var main = SITE.email;
      el.innerHTML = (has(main) ? '<p><a class="mail" href="mailto:' + esc(main) + '">' + esc(main) + "</a></p>" : todo("The email address you want the public to use.", "site.json") || '<p class="lead">An email address is on its way. Until then, reach out through the links below.</p>') +
        '<h2 class="vh">Reasons to write</h2><div class="ways" style="margin-top:40px">' + (SITE.inquiries || []).map(function (q) { var m = q.email || main; return '<div id="' + esc(q.id) + '"><h3>' + esc(q.title) + "</h3><div><p>" + esc(q.text) + "</p>" + (has(m) ? '<a href="mailto:' + esc(m) + "?subject=" + encodeURIComponent(q.subject || q.title) + '">Email about this</a>' : "") + "</div></div>"; }).join("") + "</div>";
    }
  };

  /* ---------- preview bar: steps through what is still missing ---------- */
  var pb;
  function countTodos() {
    if (!SITE.previewMode) return;
    var l = $$(".todo,.draft"), n = l.length;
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
  var top = $(".top"), burger = $(".burger"), nav = $(".nav");
  function menu(open) { root.classList.toggle("menu-open", open); burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "Close menu" : "Open menu"); $$("main,.foot").forEach(function (m) { m.inert = open; }); }
  burger.onclick = function () { menu(!root.classList.contains("menu-open")); };
  addEventListener("keydown", function (e) { if (e.key === "Escape" && root.classList.contains("menu-open")) { menu(false); burger.focus(); } });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) menu(false); });
  matchMedia("(min-width:700px)").addEventListener("change", function () { menu(false); });
  var up = $(".to-top");
  function onScroll() { top.classList.toggle("solid", scrollY > 40); up.classList.toggle("on", scrollY > innerHeight); if (pb) pb.classList.toggle("on", scrollY > 240); }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  up.onclick = function () { scrollTo({ top: 0 }); $(".brand").focus({ preventScroll: true }); };
  function fxLabel() { $$(".fx-toggle").forEach(function (b) { b.textContent = TLW_storm.isStill() ? "Turn the storm effects on" : "Turn the storm effects off"; }); }
  $$(".fx-toggle").forEach(function (b) { b.onclick = function () { TLW_storm.setStill(!TLW_storm.isStill()); fxLabel(); }; }); fxLabel();

  var here = $(".nav [aria-current]"), row = $(".nav ul"); if (here && row.scrollWidth > row.clientWidth) row.scrollLeft = here.offsetLeft - row.clientWidth / 2 + here.offsetWidth / 2;
  $$(".door").forEach(function (d, i) { d.classList.add("pop"); d.style.setProperty("--d", (i % 4) * 70 + "ms"); });
  var rio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8%" });
  $$(".reveal,.pop").forEach(function (x) { rio.observe(x); });

  load("site.json").then(function (s) {
    SITE = s;
    (s.extraPages || []).forEach(function (p) { if (safeUrl(p.url)) $$(".nav ul,.foot-links").forEach(function (u) { var li = document.createElement("li"), a = document.createElement("a"); a.href = safeUrl(p.url); a.textContent = p.title; if (location.pathname.split("/").pop() === p.url) a.setAttribute("aria-current", "page"); li.append(a); u.append(li); }); });
    if (has(s.heroArtwork)) $$(".hero .scene-people").forEach(function (c) { var i = new Image(); i.className = "scene-art"; i.alt = ""; i.src = safeUrl(s.heroArtwork); c.replaceWith(i); });
  }).catch(function (e) { SITE.error = e.message; console.error(e); }).then(function () {
    return Promise.all($$("[data-view]").map(function (el) {
      return Promise.resolve().then(function () { if (SITE.error) throw new Error(SITE.error); return V[el.dataset.view](el); }).catch(function (e) {
        console.error(e);
        el.innerHTML = '<div class="oops"><strong>This part could not load.</strong><br>' + esc(location.protocol === "file:" ? "The site has to be opened from a web address, such as GitHub Pages. README.md explains how." : e.message) + "</div>";
      });
    }));
  }).then(function () {
    countTodos(); root.classList.add("ready");
    if (location.hash && !$(".proj,.reader")) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  });
})();
