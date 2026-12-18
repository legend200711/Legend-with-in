/* THE LEGEND WITHIN: every kind of section a page can have.

   Each page has a file in /content with a list called "sections". Every entry in that list names a "type"
   from this file, and this file turns the entry into HTML. A section with nothing to show gives back a
   reason instead of HTML, so its heading, its background and its spacing never reach the page.

   The website uses this file to draw pages. tools/check.js uses the very same file to check them, so the
   two can never disagree about what visitors see. Nothing here touches the page itself: buttons, players
   and other behaviour are in app.js, and the styles are in assets/css/sections.css.

   To add a new type, copy one that is close, give it a name, and style .s-name in sections.css. */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(); else root.TLW = make();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* ==================================================================== small helpers */
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function list(v) { return Array.isArray(v) ? v : v === undefined || v === null || v === "" ? [] : [v]; }
  function has(v) {
    if (Array.isArray(v)) return v.some(has);
    if (v && typeof v === "object") return Object.keys(v).some(function (k) { return has(v[k]); });
    return v !== undefined && v !== null && v !== false && String(v).trim() !== "";
  }
  function slugify(t) { return String(t).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  /* Only web, email, phone and local addresses. Anything else, such as javascript:, becomes nothing. */
  function safeUrl(u) { u = String(u == null ? "" : u).trim(); return /^(https?:|mailto:|tel:)/i.test(u) || (u && !/^[a-z][a-z0-9+.-]*:/i.test(u) && u.indexOf("//") !== 0) ? u : ""; }
  function no(why) { return { why: why }; }
  function merge(a, b) { var o = {}; [a, b].forEach(function (x) { for (var k in x || {}) o[k] = x[k]; }); return o; }
  function date(d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return d || "";
    var p = d.split("-"); return new Date(+p[0], p[1] - 1, +p[2]).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }

  /* ==================================================================== words */
  /* **bold**, *italic*, `code` and [links](page.html) work inside any paragraph */
  function inline(t, c) {
    return esc(t)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, a, u) { u = dest(u.replace(/&amp;/g, "&"), c); return u ? '<a href="' + esc(u) + '"' + (/^https?:/.test(u) ? ' rel="noopener"' : "") + ">" + a + "</a>" : a; })
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^\w*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  }
  function words(v, c) { return list(v).filter(has).map(function (p) { return "<p>" + inline(p, c) + "</p>"; }).join(""); }
  function points(v, c) { v = list(v).filter(has); return v.length ? '<ul class="points">' + v.map(function (p) { return "<li>" + inline(p, c) + "</li>"; }).join("") + "</ul>" : ""; }
  function lines(v) { v = list(v).filter(has); return v.length > 1 ? v.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join(" ") : esc(v[0]); }

  /* Markdown, for articles and rich-text sections */
  function markdown(src, c) {
    var L = String(src || "").replace(/\r/g, "").replace(/\t/g, "  ").split("\n"), out = [], i = 0, m;
    var starts = /^(#{1,4}\s|>|```|\s{0,3}([-*]|\d+[.)])\s|(-{3,}|\*{3,})\s*$|!\[[^\]]*\]\([^)]*\)\s*$)/;
    function bullets(indent) {
      var first = L[i].match(/^\s*([-*]|\d+[.)])\s/), tag = /\d/.test(first[1]) ? "ol" : "ul", items = [];
      while (i < L.length) {
        var l = L[i].match(/^(\s*)([-*]|\d+[.)])\s+(.*)$/);
        if (l && l[1].length < indent) break;
        if (l && l[1].length > indent + 1) { items[items.length - 1] += bullets(l[1].length); continue; }
        if (l) { items.push(inline(l[3], c)); i++; continue; }
        if (/^\s{2,}\S/.test(L[i])) { items[items.length - 1] += " " + inline(L[i].trim(), c); i++; continue; }
        if (!L[i].trim() && /^\s*([-*]|\d+[.)])\s/.test(L[i + 1] || "")) { i++; continue; }
        break;
      }
      return "<" + tag + ">" + items.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</" + tag + ">";
    }
    while (i < L.length) {
      var l = L[i], t = l.trim();
      if (!t) { i++; continue; }
      if (/^```/.test(t)) { var code = []; i++; while (i < L.length && !/^```/.test(L[i].trim())) code.push(L[i++]); i++; out.push("<pre><code>" + esc(code.join("\n")) + "</code></pre>"); continue; }
      if ((m = t.match(/^(#{1,4})\s+(.+?)\s*#*$/))) { var n = Math.min(4, Math.max(2, m[1].length)); out.push("<h" + n + ' id="' + slugify(m[2]) + '">' + inline(m[2], c) + "</h" + n + ">"); i++; continue; }
      if (/^(-{3,}|\*{3,})$/.test(t)) { out.push("<hr>"); i++; continue; }
      if (/^>/.test(t)) { var q = []; while (i < L.length && /^\s*>/.test(L[i])) q.push(L[i++].replace(/^\s*>\s?/, "")); out.push("<blockquote>" + q.join("\n").split(/\n\s*\n/).map(function (p) { return "<p>" + inline(p.replace(/\n/g, " "), c) + "</p>"; }).join("") + "</blockquote>"); continue; }
      /* a picture on its own line: ![what it shows](assets/img/photos/x.jpg "An optional caption") */
      if ((m = t.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)$/))) { out.push(figure({ src: m[2], alt: m[1], caption: m[3] }, c, { sizes: "(min-width:900px) 60vw, 100vw" })); i++; continue; }
      /* a video or song address on its own line becomes a player */
      if (/^https?:\/\/\S+$/.test(t) && player(t)) { out.push(stage({ url: t }, c)); i++; continue; }
      if (/^\s{0,3}([-*]|\d+[.)])\s/.test(l)) { out.push(bullets(l.match(/^\s*/)[0].length)); continue; }
      var p = [t]; i++; while (i < L.length && L[i].trim() && !starts.test(L[i])) p.push(L[i++].trim()); out.push("<p>" + inline(p.join(" "), c) + "</p>");
    }
    return out.join("\n");
  }

  /* ==================================================================== links */
  /* Where a link really goes, or nothing if it goes nowhere: an empty address, a page with nothing on it yet,
     a section that is hidden, or an article or project that does not exist. Dead links are never drawn. */
  function dest(u, c) {
    u = safeUrl(u); if (!u || !c) return u;
    /* "mailto:?subject=..." writes to the address in site-settings.json, so it only has to be changed in one place */
    if (/^mailto:(\?|$)/i.test(u)) return has(c.site && c.site.email) ? "mailto:" + c.site.email + u.slice(7) : "";
    var m = u.match(/^([\w-]+\.html)?(?:\?([^#]*))?(?:#(.*))?$/); if (!m || (!m[1] && !m[3])) return u;
    var page = m[1] ? c.byFile[m[1]] : null, find = function (k) { var q = (m[2] || "").match(new RegExp("(?:^|&)" + k + "=([^&]*)")); return q && decodeURIComponent(q[1]); };
    if (m[1] === "article.html") return articles(c).some(function (a) { return a.slug === find("post"); }) ? u : "";
    if (m[1] === "project.html") return project(find("id"), c) ? u : "";
    if (page && !c.open(page.id)) return "";
    if (m[3]) {
      var file = page ? page.content : c.file, s = list((c.files[file] || {}).sections).filter(function (x) { return x && x.id === m[3]; })[0];
      if (s && !c.shows(file, s)) return m[1] ? m[1] : "";
    }
    return u;
  }
  function external(u) { return /^https?:/.test(u) ? ' rel="noopener"' : ""; }
  /* The first link is a button, the rest are quiet links */
  function actions(v, c, plain) {
    var l = list(v).map(function (x) { return x && has(x.label) && { label: x.label, url: dest(x.url, c) }; }).filter(function (x) { return x && x.url; });
    return l.length ? '<p class="actions">' + l.map(function (x, i) { return '<a class="' + (i || plain ? "link" : "btn") + '" href="' + esc(x.url) + '"' + external(x.url) + ">" + esc(x.label) + "</a>"; }).join("") + "</p>" : "";
  }

  /* ==================================================================== pictures */
  function pictureOf(im) { return im && typeof im === "object" ? im : { src: im || "" }; }
  function art(u) { return /^assets\/img\/art\//.test(u); }
  /* One <img>. Sizes come from content/generated.json, which tools/check.js writes. For a picture that is not listed
     there yet, app.js first asks whether the file exists. A picture that fails to load is taken away. */
  function img(im, c, o) {
    im = pictureOf(im); o = o || {};
    var u = safeUrl(im.src); if (!u) return "";
    var size = c.made.images[u], half = u.replace(/(\.\w+)$/, "-800$1"), little = c.made.images[half];
    if (c.lost[u] || (!size && c.strict)) return "";
    var sure = size || c.sure[u] || (art(u) && !c.listed);
    if (!little && art(u) && !c.listed) little = [800, 0];
    /* "tall" is a second version of the picture for upright screens */
    var tall = safeUrl(im.tall), ts = tall && c.made.images[tall], lead = tall && (ts || !c.strict) ? '<source media="(max-aspect-ratio: 1/1)" srcset="' + (small(tall, c) !== tall ? esc(small(tall, c)) + " 800w, " : "") + esc(tall) + " " + (ts ? ts[0] : 1600) + 'w" sizes="100vw">' : "";
    return (lead ? "<picture>" + lead : "") + '<img src="' + esc(u) + '"' +
      (little ? ' srcset="' + esc(half) + " " + little[0] + "w, " + esc(u) + " " + (size ? size[0] : 1600) + 'w" sizes="' + (o.sizes || "100vw") + '"' : "") +
      (size ? ' width="' + size[0] + '" height="' + size[1] + '"' : "") +
      ' alt="' + esc(im.alt || "") + '"' + (o.eager ? ' fetchpriority="high"' : sure ? ' loading="lazy"' : "") + ' decoding="async"' +
      (sure || o.eager ? "" : " data-unproven") +
      (has(im.focus) ? ' style="object-position:' + esc(String(im.focus).replace(/[^\w.% -]/g, "")) + '"' : "") +
      (o.instead ? ' data-instead="' + esc(o.instead) + '"' : "") + (o.plate ? ' data-plate="' + esc(o.plate) + '"' : "") + ">" + (lead ? "</picture>" : "");
  }
  function small(u, c) { var s = String(u || "").replace(/(\.\w+)$/, "-800$1"); return c.made.images[s] || (art(s) && !c.listed) ? s : u; }
  function caption(im) {
    im = pictureOf(im); if (!has(im.caption) && !has(im.credit)) return "";
    return "<figcaption>" + (has(im.caption) ? "<span>" + esc(im.caption) + "</span>" : "") + (has(im.credit) ? "<small>Photo: " + esc(im.credit) + "</small>" : "") + "</figcaption>";
  }
  function figure(im, c, o) {
    var i = img(im, c, o); o = o || {};
    return i ? "<figure" + (o.cls ? ' class="' + o.cls + '"' : "") + " data-pic>" + (o.shot ? '<span class="shot ' + o.shot + '">' + i + "</span>" : i) + (o.bare ? "" : caption(im)) + "</figure>" : "";
  }
  /* The picture for a project, hobby, service or article: the real one if there is one, then the artwork made for it,
     then (articles only) one of the site's own scenes, and last its name set large on a blue plate. */
  var SCENES = ["story-open-door", "story-two-lights", "light-dock", "hobby-books", "letters-desk", "story-two-chairs"];
  function plate(name) { return '<span class="plate" aria-hidden="true"><b>' + esc(String(name || "").replace(/^(the|a|an)\s+/i, "").slice(0, 2)) + "</b></span>"; }
  function cover(p, c, o) {
    var a = pictureOf(p.art), name = p.title || "", scene = "";
    if (o && o.scene) { var t = String(p.slug || name), n = 0; for (var i = 0; i < t.length; i++) n = (n * 31 + t.charCodeAt(i)) % 9973; scene = "assets/img/art/" + SCENES[n % SCENES.length] + ".webp"; }
    var back = safeUrl(a.src) || scene;
    return img(p.image, c, merge(o, { instead: back, plate: name })) || img(a, c, merge(o, { instead: scene, plate: name })) || (scene && img(scene, c, merge(o, { plate: name }))) || plate(name);
  }
  function isArtwork(p, c) { return !img(p.image, c); }

  /* Arranges any number of pictures into a grid with no gaps: sizes for wide screens (c r) and for phones (p) */
  function tiles(n, photos) {
    var A = ["c2 r2 pr2", "c4", "c2", "c2 p2"], B = ["c4 p2", "c2 r2 pr2", "c2", "c2"], rest = [[], [photos || n === 1 ? "c6 r2 p2 pr2" : "c6 p2"], ["c4 p2", "c2 p2"], ["c4 r2 p2", "c2", "c2"]][n % 4], out = [], blocks = Math.floor(n / 4);
    if (n % 4 === 3) out = out.concat(rest);
    for (var i = 0; i < blocks; i++) out = out.concat((i + (n % 4 === 3 ? 1 : 0)) % 2 ? B : A);
    return n % 4 === 3 ? out : out.concat(rest);
  }

  /* ==================================================================== video and music players */
  /* Understands ordinary addresses from these services. Nothing is loaded from them until someone presses play. */
  function player(url) {
    var u = String(url || "").trim(), m;
    if ((m = u.match(/^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/))) return { from: "YouTube", src: "https://www.youtube-nocookie.com/embed/" + m[1] + "?autoplay=1&rel=0&playsinline=1", tall: /\/shorts\//.test(u) };
    if ((m = u.match(/^https?:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d+)/))) return { from: "Vimeo", src: "https://player.vimeo.com/video/" + m[1] + "?autoplay=1&dnt=1" };
    if ((m = u.match(/^https?:\/\/(?:www\.)?tiktok\.com\/(?:@[\w.-]+\/video|player\/v1|embed(?:\/v\d)?)\/(\d+)/))) return { from: "TikTok", src: "https://www.tiktok.com/player/v1/" + m[1] + "?autoplay=1", tall: true };
    if ((m = u.match(/^https?:\/\/(?:www\.)?twitch\.tv\/videos\/(\d+)/))) return { from: "Twitch", src: "https://player.twitch.tv/?video=" + m[1] + "&parent={host}&autoplay=true" };
    if ((m = u.match(/^https?:\/\/(?:www\.)?twitch\.tv\/(\w+)\/?$/))) return { from: "Twitch", src: "https://player.twitch.tv/?channel=" + m[1] + "&parent={host}&autoplay=true" };
    if ((m = u.match(/^https?:\/\/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist|artist|episode|show)\/(\w+)/))) return { from: "Spotify", src: "https://open.spotify.com/embed/" + m[1] + "/" + m[2], sound: true, height: m[1] === "track" ? 152 : 352 };
    if ((m = u.match(/^https?:\/\/(?:geo\.)?music\.apple\.com\/(.+)$/))) return { from: "Apple Music", src: "https://embed.music.apple.com/" + m[1], sound: true, height: /[?&]i=|\/song\//.test(u) ? 175 : 450 };
    if (/^https?:\/\/(?:www\.|m\.)?soundcloud\.com\/[^/]+\/.+/.test(u)) return { from: "SoundCloud", src: "https://w.soundcloud.com/player/?url=" + encodeURIComponent(u) + "&visual=false", sound: true, height: 166 };
    if (/\.(mp4|webm|m4v)(\?.*)?$/i.test(u) && safeUrl(u)) return { from: "file", src: u };
    return null;
  }
  function there(path, c) { return /^https?:/.test(path) || !!c.made.files[path] || (!c.strict && !c.lost[path]); }      /* a sound or video file of your own */
  /* The place a video or song player appears: a picture with a play button, or a video file of your own */
  function stage(v, c, o) {
    v = v && typeof v === "object" ? v : { url: v }; o = o || {};
    var p = player(v.url); if (!p) return "";
    var name = v.title || "this " + (p.sound ? "music" : "video"), shown = img(v.image, c, { sizes: o.sizes || "(min-width:900px) 70vw, 100vw" });
    if (p.from === "file") {
      if (!there(p.src, c)) return "";
      return '<div class="stage own" data-pic><video controls playsinline preload="metadata" src="' + esc(p.src) + '"' + (has(v.image) && shown ? ' poster="' + esc(safeUrl(pictureOf(v.image).src)) + '"' : "") + ' aria-label="' + esc(name) + '"></video></div>';
    }
    return '<div class="stage' + (p.tall ? " tall" : "") + (p.sound ? " sound" : "") + (shown ? "" : " bare") + '"' + (p.height ? ' style="--h:' + p.height + 'px"' : "") + ">" + (shown ? '<span data-pic>' + shown + "</span>" : "") +
      '<button type="button" class="watch" data-player="' + esc(p.src) + '" data-name="' + esc(name) + '"><i aria-hidden="true"></i><b>' + (p.sound ? "Listen" : "Play") + (has(v.title) ? ": " + esc(v.title) : " the " + (p.sound ? "music" : "video")) + "</b><small>Plays from " + p.from + "</small></button></div>";
  }

  /* ==================================================================== what is ready to be seen */
  function live(items, c) { return list(items).filter(function (x) { return x && !x.hidden && (c.preview || !x.draft); }); }
  function mark(o, c) { return o && o.draft && c.preview ? '<p class="draft">Draft. Visitors do not see this yet.</p>' : ""; }
  function taken(s, c, type) { return live(s.items || c.list(s.from || T[type].from), c); }
  function cut(l, s) { return s.limit > 0 ? l.slice(0, s.limit) : l; }
  function top(s, c, links) {                                          /* the heading, and beside it a short line and any links */
    var h = has(s.title) ? "<h2>" + esc(s.title) + "</h2>" : "", p = has(s.intro) ? "<p>" + inline(s.intro, c) + "</p>" : ""; links = links || "";
    return h || p || links ? '<div class="s-top">' + h + (links ? '<div class="s-side">' + p + links + "</div>" : p) + "</div>" : "";
  }
  function head(s) { return has(s.title) ? "<h2>" + esc(s.title) + "</h2>" : ""; }
  function under(s) { return has(s.title) ? "h3" : "h2"; }              /* heading level for the things inside a section */
  function uid(s) { return esc(s.id || s.type); }

  function articleFile(a) { return "blog/" + a.slug + ".md"; }
  function articles(c) {
    return live(c.list("blog/index.json#articles"), c).map(function (a, i) { return merge(a, { _i: i, minutes: c.made.minutes[articleFile(a)] }); })
      .filter(function (a) { return has(a.slug) && has(a.title) && !c.lost[articleFile(a)] && (!c.strict || a.minutes); })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a._i - b._i; });
  }
  function project(id, c) { return live(c.list("projects.json#projects"), c).filter(function (p) { return p.id === id && has(p.title); })[0]; }
  function projectUrl(p) { return "project.html?id=" + encodeURIComponent(p.id); }
  function articleUrl(a) { return "article.html?post=" + encodeURIComponent(a.slug); }
  function byline(a) { var d = date(a.date); return d || a.minutes ? '<p class="meta">' + [esc(d), a.minutes ? a.minutes + " minute read" : ""].filter(Boolean).join(", ") + "</p>" : ""; }
  function photos(s, c) {
    var l = live(s.images || c.list(s.from || T.gallery.from), c).map(pictureOf).filter(function (p) { return img(p, c); });
    if (has(s.categories)) l = l.filter(function (p) { return list(s.categories).indexOf(p.category) >= 0; });
    return cut(l, s);
  }
  /* The categories in use, in the order the page lists them. Ones with nothing in them are left out. */
  function inUse(items, order) {
    var used = {}; items.forEach(function (x) { if (has(x.category)) used[x.category] = 1; });
    return list(order).filter(function (k) { var y = used[k]; delete used[k]; return y; }).concat(Object.keys(used));
  }
  function filters(cls, label, all, cats) { return '<div class="' + cls + '" role="group" aria-label="' + label + '">' + [""].concat(cats).map(function (k) { return '<button type="button" data-c="' + esc(k) + '" aria-pressed="' + !k + '">' + esc(k || all) + "</button>"; }).join("") + "</div>"; }

  /* Development stages. Reads the first stage word, so "In development, testing soon" counts as building. */
  var STAGES = ["Idea", "Building", "Testing", "Released"];
  function stageOf(s) {
    s = String(s || "").toLowerCase(); if (!s) return -1; var best = 0, at = 1e9;
    [[1, /develop|progress|build|prototyp|alpha|working on/], [2, /test|beta/], [3, /\b(released|launched|live|complete|completed|finished)\b/]].forEach(function (w) { var k = s.search(w[1]); if (k >= 0 && k < at && !/(not|never|un)\W*(yet\W*)?$/.test(s.slice(0, k))) { at = k; best = w[0]; } });
    return best;
  }
  function stages(p) {
    if (!has(p.status)) return ""; var n = stageOf(p.status);
    return '<div class="stages" role="img" aria-label="Status: ' + esc(p.status) + '">' + STAGES.map(function (t, i) { return '<span class="' + (i < n ? "past" : i === n ? "on" : "") + '">' + t + "</span>"; }).join("") + "</div>" + (STAGES[n].toLowerCase() === String(p.status).trim().toLowerCase() ? "" : '<p class="stage-text">' + esc(p.status) + "</p>");
  }

  /* A song: something to play here, somewhere to hear it, or both */
  var PLAY = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2l13 8-13 8z" fill="currentColor"/></svg>';
  function songs(v, c) { return live(v, c).filter(function (s) { return has(s.title) && track(s, c); }); }
  function track(s, c) {
    var a = safeUrl(s.audio), here = a && there(a, c), l = list(s.links).filter(function (x) { return x && has(x.label) && dest(x.url, c); }), p = player(s.player);
    if (!here && !l.length && !(p && p.sound)) return "";
    return '<li class="track">' + (here ? '<button class="play" type="button" data-src="' + esc(a) + '" data-title="' + esc(s.title) + '" aria-label="Play ' + esc(s.title) + '">' + PLAY + "</button>" : "") + "<div><strong>" + esc(s.title) + "</strong>" + inline(s.note || "", c) + mark(s, c) + "</div>" +
      l.map(function (x) { return '<a class="link" href="' + esc(dest(x.url, c)) + '"' + external(x.url) + ">" + esc(x.label) + "</a>"; }).join("") + (p && p.sound ? stage({ url: s.player, title: s.title }, c) : "") + "</li>";
  }

  /* ==================================================================== THE SECTION TYPES
     says     one line about what it is for
     layouts  the arrangements it can take; the first is the one you get if you do not choose
     fields   what it accepts besides the settings every section has (see EVERY below)
     item     what one entry in its list looks like; a name ending in ! must be filled in
     from     the list it uses when the section does not name one
     draw     gives back HTML, or no("reason") when there is nothing to show
     counts   false for sections that support a page but are not its content, so they never keep an empty page in the menu */
  var LINKS = [{ "label!": "line", "url!": "url" }], T = {};
  var EVERY = { "id": "id", "type!": "type", layout: "layout", look: "look", voice: "voice", title: "line", intro: "line", background: "image", draft: "flag", hidden: "flag", supporting: "flag", prompt: "note", note: "note" };
  var LOOKS = { night: "straight on the page's own background", navy: "a deep blue glow that fades in and out", electric: "flat electric blue", ice: "pale, with dark words", grid: "fine laboratory lines", dawn: "dark at the top, breaking into daylight", day: "full daylight, follows on from dawn" };
  var VOICES = { legend: "gothic headings", quiet: "calm serif headings", tech: "wide engineered headings" };

  T.text = {
    says: "Words: a heading with paragraphs, a list of points, or both.",
    layouts: { split: "heading on one side, words on the other; sides swap from one to the next", column: "a large heading with the words set in below it", minimal: "a few large words with a lot of room around them", statement: "one large sentence with its link beside it" },
    fields: { text: "text", points: "points", links: LINKS, side: ["left", "right"] },
    draw: function (s, c, L) {
      if (!has(s.text) && !has(s.points)) return no("no words yet");
      if (L === "statement") return { html: head(s) + '<div class="words">' + words(s.text, c) + points(s.points, c) + "</div>" + actions(s.links, c, true) };
      return { html: head(s) + '<div class="words">' + words(s.text, c) + points(s.points, c) + actions(s.links, c, true) + "</div>", flips: L === "split" };
    }
  };
  T["rich-text"] = {
    says: "A longer piece in Markdown, with its own headings, pictures and lists. Typed here or kept in a file.",
    layouts: { column: "one reading column", split: "the heading stays beside the words as you read" },
    fields: { markdown: "text", file: "textfile", links: LINKS },
    draw: function (s, c) {
      var t = has(s.markdown) ? list(s.markdown).join("\n\n") : has(s.file) ? c.texts[s.file] : "";
      if (t === undefined && !c.lost[s.file] && (!c.strict || c.made.minutes[s.file])) return "<p></p>";     /* on another page: there, but not read */
      if (!has(t)) return no(has(s.file) ? "content/" + s.file + " is missing or empty" : "no words yet");
      return (head(s) || "") + '<div class="words"><div class="prose">' + markdown(t, c) + "</div>" + actions(s.links, c, true) + "</div>";
    }
  };
  T.quote = {
    says: "Something worth saying large.",
    layouts: { featured: "one quote, very large", portrait: "lines beside a tall picture", voices: "several short quotes, set left and right" },
    fields: { quote: "points", by: "line", items: "items", image: "image", text: "text", links: LINKS },
    item: { "quote!": "line", by: "line", draft: "flag" }, plain: "quote",
    draw: function (s, c, L) {
      var by = function (x) { return has(x.by) ? '<cite>' + esc(x.by) + "</cite>" : ""; };
      if (L === "voices") {
        var v = live(s.items || s.quote, c).map(function (x) { return typeof x === "string" ? { quote: x } : x; }).filter(function (x) { return has(x.quote); });
        return v.length ? head(s) + '<div class="voices">' + v.map(function (x) { return "<p>" + inline(x.quote, c) + by(x) + "</p>"; }).join("") + "</div>" : no("no quotes yet");
      }
      if (!has(s.quote)) return no("no quote yet");
      var q = "<blockquote>" + list(s.quote).filter(has).map(function (l) { return "<span>" + inline(l, c) + "</span>"; }).join("") + "</blockquote>" + by(s), f = L === "portrait" ? figure(s.image, c, { cls: "por", sizes: "(min-width:700px) 42vw, 100vw" }) : "";
      return { html: f + '<div class="say-so">' + head(s) + q + (has(s.text) ? '<div class="words">' + words(s.text, c) + "</div>" : "") + actions(s.links, c, true) + "</div>", cls: L === "portrait" && !f ? "no-pic" : "" };
    }
  };
  T["image-text"] = {
    says: "A picture and words together.",
    layouts: { split: "picture to the edge of the screen, words beside it; sides swap from one to the next", cinematic: "the picture fills the screen, a huge heading and the words over it", overlap: "a wide picture with the heading breaking out of its lower edge", portrait: "a tall picture with the heading large beside it" },
    fields: { text: "text", points: "points", image: "image", links: LINKS, side: ["left", "right"] },
    draw: function (s, c, L) {
      if (!has(s.text) && !has(s.points)) return no("no words yet");
      var f = figure(s.image, c, { cls: L === "cinematic" ? "back" : "", shot: "lit", bare: L === "cinematic", sizes: L === "cinematic" || L === "overlap" ? "100vw" : "(min-width:700px) 58vw, 100vw" }), w = words(s.text, c) + points(s.points, c);
      if (!f) return { html: head(s) + '<div class="words">' + w + actions(s.links, c, true) + "</div>", as: "text", layout: "split", flips: true };
      if (L === "cinematic" || L === "overlap") return { html: f + head(s) + '<div class="words"><div>' + w + "</div>" + actions(s.links, c) + "</div>" };
      return { html: f + '<div class="words">' + head(s) + w + actions(s.links, c, true) + "</div>", flips: L === "split" };
    }
  };
  T.image = {
    says: "One picture, given the whole width.",
    layouts: { wide: "edge to edge", inset: "set in, with its caption beside it", full: "fills the screen" },
    fields: { image: "image" },
    draw: function (s, c, L) { var f = figure(s.image, c, { shot: "lit" + (L === "inset" ? "" : " drift") }); return f ? { html: top(s, c) + f, needs: "figure" } : no("no picture yet"); }
  };
  T.gallery = {
    says: "Photographs. Tap one to see it large.",
    layouts: { wall: "prints of different sizes hung across a wall, with category filters", masonry: "tight columns that keep every picture's own shape", mosaic: "an asymmetric grid with no gaps", strip: "a film strip you slide sideways" },
    fields: { images: "images", from: "from", categories: "points", limit: "number", filter: "flag", links: LINKS },
    item: { "src!": "file", "alt!": "line", caption: "line", credit: "line", date: "line", category: "line", focus: "line", tall: "file", draft: "flag", hidden: "flag" }, from: "memories.json#photos",
    draw: function (s, c, L) {
      var l = photos(s, c); if (!l.length) return no("no photographs yet");
      var f = String(s.from || T.gallery.from).split("#")[0], cats = inUse(l, (c.files[f] || {}).categories), size = tiles(l.length, true);
      var bar = (L === "wall" || L === "masonry") && s.filter !== false && cats.length > 1 ? filters("collections", "Collections", "Everything", cats) + '<p class="vh" role="status"></p>' : "";
      return { needs: ".print", html: top(s, c) + bar + '<div class="' + (L === "strip" ? "strip reel" : L) + '" data-photos' + (L === "strip" ? ' tabindex="0" role="region" aria-label="' + esc(s.title || "Photographs") + '"' : "") + ">" + l.map(function (p, i) {
        return '<button type="button" class="print' + (L === "mosaic" ? " " + size[i] : "") + (upright(p, c) ? " up" : "") + '" data-pic data-category="' + esc(p.category || "") + '" data-credit="' + esc(p.credit || "") + '" data-date="' + esc(date(p.date)) + '">' + img(p, c, { sizes: L === "strip" ? "80vw" : "(min-width:700px) 50vw, 100vw" }) + (has(p.caption) ? "<em>" + esc(p.caption) + "</em>" : "") + "</button>";
      }).join("") + "</div>" + (L === "strip" && l.length > 1 ? steps() : "") + actions(s.links, c, true) };
    }
  };
  function upright(p, c) { var z = c.made.images[pictureOf(p).src]; return !!z && z[1] > z[0] * 1.05; }
  function steps() { return '<div class="reel-nav"><button type="button" class="step" data-d="-1">Previous</button><button type="button" class="step" data-d="1">Next</button></div>'; }
  T.video = {
    says: "A video from YouTube, TikTok, Vimeo or Twitch, or a file of your own. Nothing loads from those sites until play is pressed.",
    layouts: { wide: "across the whole page", split: "with words beside it" },
    fields: { "video!": { "url!": "video", title: "line", image: "image" }, text: "text", links: LINKS, side: ["left", "right"] },
    draw: function (s, c, L) {
      var v = s.video && typeof s.video === "object" ? s.video : { url: s.video };
      if (!has(v.url)) return no("no video yet");
      var st = stage(merge({ title: s.title }, v), c); if (!st) return no("the video address is not one this site can play");
      var w = has(s.text) ? words(s.text, c) : "", a = actions(s.links, c, true);
      return { needs: ".stage", cls: / tall/.test(st) ? "is-tall" : "", flips: L === "split", html: st + (has(s.title) || w || a ? '<div class="words">' + head(s) + w + a + "</div>" : "") };
    }
  };
  T.music = {
    says: "Songs to hear: an mp3 of yours, links to where they live, or a Spotify, Apple Music or SoundCloud player.",
    layouts: { list: "a plain track list", records: "a picture with the tracks beside it" },
    fields: { items: "items", from: "from", image: "image", limit: "number", links: LINKS },
    item: { "title!": "line", note: "line", audio: "file", links: LINKS, player: "video", draft: "flag" }, from: "songs.json#featured",
    draw: function (s, c, L) {
      var l = cut(songs(s.items || c.list(s.from || T.music.from), c), s); if (!l.length) return no("no songs yet");
      var f = L === "records" ? figure(s.image, c, { shot: "lit", sizes: "(min-width:700px) 55vw, 100vw" }) : "";
      return { needs: ".track", cls: L === "records" && !f ? "no-pic" : "", html: f + '<div class="words">' + top(s, c) + '<ul class="tracks">' + l.map(function (x) { return track(x, c); }).join("") + "</ul>" + actions(s.links, c, true) + "</div>" };
    }
  };
  T.projects = {
    says: "Your projects. Each opens its own page.",
    layouts: { rooms: "every project in a differently shaped room", reel: "large frames you slide sideways", feature: "one project at a time, filling the screen", grid: "an even grid, for when there are many", trio: "three pictures of different heights" },
    fields: { from: "from", only: "only", kind: "line", limit: "number", links: LINKS },
    item: { "id!": "id", "title!": "line", kind: "line", status: "line", description: "text", purpose: "text", features: "points", technologies: "points", goals: "text", progress: [{ when: "line", "title!": "line", text: "text" }], image: "image", art: "image", screenshots: "images", links: LINKS, video: "any", featured: "flag", sections: "sections", draft: "flag", hidden: "flag" }, from: "projects.json#projects", wants: ["description", "status"],
    draw: function (s, c, L) {
      var l = live(c.list(s.from || T.projects.from), c).filter(function (p) { return has(p.id) && has(p.title); }), H = under(s), links = actions(s.links, c, true);
      if (s.only === "featured") l = l.filter(function (p) { return p.featured; }); else if (s.only === "others") l = l.filter(function (p) { return !p.featured; }); else if (has(s.only)) l = list(s.only).map(function (id) { return project(id, c); }).filter(Boolean);
      if (has(s.kind)) l = l.filter(function (p) { return list(s.kind).map(function (k) { return String(k).toLowerCase(); }).indexOf(String(p.kind || "").toLowerCase()) >= 0; });
      l = cut(l, s); if (!l.length) return no(s.only === "featured" ? 'no project is marked "featured"' : "no projects yet");
      var pic = function (p, z) { return cover(p, c, { sizes: z }); }, first = function (p) { return has(p.description) ? inline(list(p.description).filter(has)[0], c) : ""; };
      if (L === "reel") return top(s, c, links) + '<div class="reel" tabindex="0" role="region" aria-label="Projects">' + l.map(function (p) { return '<a class="frame" data-morph href="' + projectUrl(p) + '"><span class="shot">' + pic(p, "(min-width:700px) 60vw, 82vw") + "</span><strong>" + esc(p.title) + "</strong>" + (has(p.status) ? "<span>" + esc(p.status) + "</span>" : "") + "</a>"; }).join("") + "</div>" + (l.length > 1 ? steps() : "");
      if (L === "trio") return top(s, c) + '<div class="trio">' + l.map(function (p) { return '<a data-morph href="' + projectUrl(p) + '"><span class="shot lit">' + pic(p, "(min-width:700px) 40vw, 100vw") + "</span>" + esc(p.title) + "</a>"; }).join("") + "</div>" + links;
      if (L === "feature") return top(s, c) + l.map(function (p) { return '<article class="star" id="' + esc(p.id) + '"><a data-morph href="' + projectUrl(p) + '"><span class="shot lit">' + pic(p, "100vw") + "</span><" + H + ">" + esc(p.title) + "</" + H + "></a>" + (first(p) || has(p.status) || p.draft ? '<div class="exhibit-notes">' + (first(p) || p.draft ? "<div>" + mark(p, c) + (first(p) ? "<p>" + first(p) + "</p>" : "") + "</div>" : "") + (has(p.status) ? "<div>" + stages(p) + "</div>" : "") + "</div>" : "") + "</article>"; }).join("") + links;
      if (L === "grid") return top(s, c) + '<div class="plates">' + l.map(function (p) { return '<a data-morph href="' + projectUrl(p) + '"><span class="shot lit">' + pic(p, "(min-width:1140px) 32vw, (min-width:700px) 48vw, 100vw") + "</span><" + H + ">" + esc(p.title) + "</" + H + ">" + (first(p) ? "<p>" + first(p) + "</p>" : "") + (has(p.status) || has(p.kind) ? "<small>" + esc(p.status || p.kind) + "</small>" : "") + "</a>"; }).join("") + "</div>" + links;
      return top(s, c) + '<div class="rooms">' + l.map(function (p) {
        var n = mark(p, c) + (first(p) ? "<p>" + first(p) + "</p>" : "") + stages(p);
        return '<article class="exhibit' + (p.title.length > 20 ? " long" : "") + '" style="--n:' + Math.max(8, p.title.length) + '" id="' + esc(p.id) + '"><a data-morph href="' + projectUrl(p) + '"><span class="shot lit">' + pic(p, "(min-width:700px) 75vw, 100vw") + "</span><" + H + ">" + esc(p.title) + "</" + H + "></a>" + (n ? '<div class="exhibit-notes">' + n + "</div>" : "") + "</article>";
      }).join("") + "</div>" + links;
    }
  };
  T.timeline = {
    says: "Things that happened, or will, in order.",
    layouts: { lights: "a string of lights across the page; choose one to read it", spine: "entries left and right of a line, opening one at a time", stairs: "steps that climb upward, for goals", list: "dates down the side, plainly" },
    fields: { items: "items", from: "from", limit: "number", links: LINKS }, looks: { lights: "navy" },
    item: { when: "line", "title!": "line", text: "text", image: "image", links: LINKS, id: "id", draft: "flag", hidden: "flag", prompt: "note" }, wants: ["text"],
    draw: function (s, c, L) {
      var l = cut(taken(s, c, "timeline").filter(function (x) { return has(x.title) && (has(x.text) || has(x.when) || img(x.image, c) || actions(x.links, c)); }), s), id = uid(s), H = under(s);
      if (!l.length) return no("no entries yet");
      if (L === "lights" && l.length < 2) { L = "list"; s = merge(s, { intro: "" }); }                  /* one light is not a string */
      var when = function (x, tag) { tag = tag || "p"; return has(x.when) ? "<" + tag + ' class="when">' + esc(x.when) + "</" + tag + ">" : ""; }, name = function (x) { return "<" + H + ">" + esc(x.title) + "</" + H + ">"; };
      var body = function (x) { return mark(x, c) + words(x.text, c) + figure(x.image, c, { sizes: "(min-width:700px) 45vw, 100vw" }) + actions(x.links, c, true); }, at = function (x) { return has(x.id) ? ' id="' + esc(x.id) + '"' : ""; }, h;
      if (L === "lights") h = '<div class="wire-track"><div class="wire" role="tablist" aria-label="' + esc(s.title || "Timeline") + '"><svg aria-hidden="true"></svg>' + l.map(function (x, i) { return '<button type="button" class="bulb" role="tab" id="' + id + "-" + (i + 1) + '" aria-controls="' + id + "-" + (i + 1) + '-text" aria-selected="' + !i + '"' + (i ? ' tabindex="-1"' : "") + "><i></i><span>" + esc(x.title) + "</span></button>"; }).join("") + "</div></div>" +
        l.map(function (x, i) { return '<div class="wire-panel" role="tabpanel" id="' + id + "-" + (i + 1) + '-text" aria-labelledby="' + id + "-" + (i + 1) + '" tabindex="0"' + (i ? " hidden" : "") + "><div>" + when(x) + name(x) + "</div><div>" + body(x) + "</div></div>"; }).join("");
      else if (L === "spine") h = '<ol class="deeds">' + l.map(function (x) { var b = body(x), t = when(x, "span") + name(x); return "<li" + at(x) + ">" + (b ? '<details name="' + id + '"><summary>' + t + "</summary><div>" + b + "</div></details>" : '<div class="plain">' + t + "</div>") + "</li>"; }).join("").replace("<details ", "<details open ") + "</ol>";
      else if (L === "stairs") h = '<ol class="climb">' + l.map(function (x, i) { return "<li" + at(x) + ' style="--i:' + Math.min(i, 8) + '">' + name(x) + "<div>" + when(x) + body(x) + "</div></li>"; }).join("") + "</ol>";
      else h = '<ol class="ledger">' + l.map(function (x) { return "<li" + at(x) + ">" + (when(x) || '<p class="when"></p>') + "<div>" + name(x) + body(x) + "</div></li>"; }).join("") + "</ol>";
      return { html: top(s, c) + h + actions(s.links, c, true), layout: L };
    }
  };
  T.stats = {
    says: "Numbers you can stand behind, such as streams, years or releases.",
    layouts: { figures: "one enormous number to a line", ledger: "numbers side by side" },
    fields: { items: "items", from: "from", limit: "number", links: LINKS },
    item: { "number!": "line", "label!": "line", note: "line", draft: "flag", prompt: "note" },
    draw: function (s, c) {
      var l = cut(taken(s, c, "stats").filter(function (x) { return has(x.number) && has(x.label); }), s);
      return l.length ? top(s, c) + '<dl class="figures">' + l.map(function (x) { return "<div><dt>" + esc(x.label) + (has(x.note) ? "<small>" + inline(x.note, c) + "</small>" : "") + "</dt><dd>" + esc(x.number) + "</dd></div>"; }).join("") + "</dl>" + actions(s.links, c, true) : no("no numbers yet");
    }
  };
  function story(a, c, cls, H, z) { H = H || "h3"; return '<article class="story' + (cls ? " " + cls : "") + '"><a data-morph href="' + articleUrl(a) + '"><span class="shot lit">' + cover(a, c, { scene: true, sizes: z || "(min-width:700px) 60vw, 100vw" }) + "</span><div>" + (has(a.category) ? '<span class="meta">' + esc(a.category) + "</span>" : "") + "<" + H + ">" + esc(a.title) + "</" + H + ">" + (has(a.summary) ? "<p>" + esc(a.summary) + "</p>" : "") + byline(a) + mark(a, c) + "</div></a></article>"; }
  T.articles = {
    says: "Blog articles, newest first.",
    layouts: { "front-page": "the blog itself: a cover story, filters, search and everything else", magazine: "covers of different sizes", journal: "one large story with headlines beside it", pair: "two columns of stories", headlines: "titles only" },
    fields: { category: "points", only: "only", limit: "number", links: LINKS },
    item: { "slug!": "id", "title!": "line", "date!": "date", category: "line", "summary!": "line", tags: "points", image: "image", art: "image", draft: "flag", hidden: "flag" }, from: "blog/index.json#articles",
    draw: function (s, c, L) {
      var l = articles(c); if (has(s.category)) l = l.filter(function (a) { return list(s.category).indexOf(a.category) >= 0; });
      if (has(s.only)) l = list(s.only).map(function (k) { return l.filter(function (a) { return a.slug === k; })[0]; }).filter(Boolean);
      l = cut(l, s); if (!l.length) return no("no articles yet");
      var t = top(s, c), a = actions(s.links, c, true);
      if (L === "front-page") {
        var cats = inUse(l, (c.files["blog/index.json"] || {}).categories), desk = (cats.length > 1 ? filters("shelves", "Filter by category", "All stories", cats) : "") + (l.length > 3 ? '<label class="search"><span>Search the stories</span><input type="search" autocomplete="off"></label>' : "");
        return { html: (t || '<h2 class="vh">Stories</h2>') + '<div class="lead-slot">' + story(l[0], c, "lead") + "</div>" + (desk ? '<div class="desk">' + desk + '</div><p class="vh" role="status"></p>' : "") + '<div class="out front">' + l.slice(1).map(function (x) { return story(x, c); }).join("") + "</div>" + a };
      }
      if (L === "journal") return t + '<div class="papers"><a class="j-lead" data-morph href="' + articleUrl(l[0]) + '"><span class="shot lit">' + cover(l[0], c, { scene: true, sizes: "(min-width:700px) 60vw, 100vw" }) + "</span><h3>" + esc(l[0].title) + "</h3><p>" + esc(l[0].summary) + "</p></a>" + (l.length > 1 || a ? '<div class="j-more">' + l.slice(1).map(function (p) { return '<a class="j-line" href="' + articleUrl(p) + '"><span class="meta">' + esc(p.category || "") + "</span><h3>" + esc(p.title) + "</h3></a>"; }).join("") + a + "</div>" : "") + "</div>";
      if (L === "headlines") return t + '<ul class="headlines">' + l.map(function (p) { return '<li><a href="' + articleUrl(p) + '"><h3>' + esc(p.title) + "</h3><p>" + esc(p.summary) + "</p></a></li>"; }).join("") + "</ul>" + a;
      if (L === "pair") return t + '<div class="pair">' + l.map(function (p) { return '<a class="topic" data-morph href="' + articleUrl(p) + '"><span class="shot lit">' + cover(p, c, { scene: true, sizes: "(min-width:700px) 45vw, 100vw" }) + "</span><h3>" + esc(p.title) + "</h3><p>" + esc(p.summary) + "</p></a>"; }).join("") + "</div>" + a;
      return t + '<div class="out front">' + l.map(function (x) { return story(x, c); }).join("") + "</div>" + a;
    }
  };
  T["call-to-action"] = {
    says: "An invitation to do one thing. Hidden if its link leads nowhere.", counts: false,
    layouts: { plate: "a pale plate with a very large heading", band: "a full-width band of electric blue", quiet: "two calm columns between fine lines" },
    fields: { text: "text", "links!": LINKS }, looks: { plate: "ice", band: "electric" },
    draw: function (s, c, L) {
      var a = actions(s.links, c, L === "quiet"); if (!a) return no("its link leads nowhere yet");
      return has(s.title) || has(s.text) ? head(s) + '<div class="words">' + words(s.text, c) + a + "</div>" : no("no words yet");
    }
  };
  T.social = {
    says: "Links to your profiles. Only the ones with an address appear.",
    layouts: { mosaic: "big blocks of colour", rows: "names in two columns", line: "names running on, very large" },
    fields: { items: "items", from: "from", groups: "points", links: LINKS },
    item: { "platform!": "line", "url!": "url", group: "line", handle: "line", hidden: "flag" }, from: "site-settings.json#social",
    draw: function (s, c, L) {
      var l = taken(s, c, "social").filter(function (x) { return has(x.platform) && safeUrl(x.url) && (!has(s.groups) || list(s.groups).indexOf(x.group) >= 0); });
      if (!l.length) return no("no links yet");
      return (top(s, c) || '<h2 class="vh">Find me here</h2>') + '<div class="channels">' + l.map(function (x) { return '<a class="channel" rel="me noopener" href="' + esc(safeUrl(x.url)) + '"><strong>' + esc(x.platform) + "</strong>" + (L === "line" ? "" : "<span>" + esc(x.handle || "Open " + x.platform) + "</span>") + "</a>"; }).join("") + "</div>" + actions(s.links, c, true);
    }
  };
  T.links = {
    says: "A short list of places to go.", counts: false,
    layouts: { rows: "large names with a line about each" },
    fields: { items: "items", from: "from" }, item: { "title!": "line", text: "line", "url!": "url", hidden: "flag" },
    draw: function (s, c) {
      var l = taken(s, c, "links").filter(function (x) { return has(x.title) && dest(x.url, c); });
      return l.length ? top(s, c) + "<ul>" + l.map(function (x) { var u = dest(x.url, c); return '<li><a href="' + esc(u) + '"' + external(u) + "><strong>" + esc(x.title) + "</strong><span>" + inline(x.text || "", c) + "</span></a></li>"; }).join("") + "</ul>" : no("none of its links lead anywhere yet");
    }
  };
  T.doors = {
    says: "Pictures that open other pages of this site. Pages with nothing on them are left out.", counts: false,
    layouts: { mosaic: "an asymmetric grid with no gaps" },
    fields: { "pages!": "pages" },
    draw: function (s, c) {
      var l = list(s.pages).map(function (x) { var p = c.page(x && x.page ? x.page : x); return p && c.open(p.id) ? merge(p, typeof x === "object" ? x : {}) : null; }).filter(Boolean), z = tiles(l.length);
      return l.length ? top(s, c) + '<div class="mosaic">' + l.map(function (p, i) {
        var im = p.plain ? "" : img(p.image, c, { sizes: /c4|c6/.test(z[i]) ? "(min-width:700px) 67vw, 100vw" : "(min-width:700px) 34vw, 50vw" });
        return '<a class="door ' + z[i] + (im ? "" : " flat") + '"' + (im ? " data-morph" : "") + ' href="' + esc(p.file) + '">' + im + "<span><strong>" + esc(p.headline || p.menu) + "</strong>" + (has(p.note) ? "<small>" + esc(p.note) + "</small>" : "") + "</span></a>";
      }).join("") + "</div>" : no("none of these pages have anything on them yet");
    }
  };
  T.list = {
    says: "Short things in a row, such as what you value.",
    layouts: { giant: "each one enormous", columns: "fine lines in columns" },
    fields: { points: "points", links: LINKS },
    draw: function (s, c) { var l = list(s.points).filter(has); return l.length ? top(s, c) + '<ul class="creed">' + l.map(function (x) { return "<li>" + inline(x, c) + "</li>"; }).join("") + "</ul>" + actions(s.links, c, true) : no("nothing on the list yet"); }
  };
  T.facts = {
    says: "Pairs, such as \"Playing: a game\" or \"Based in: a city\".",
    layouts: { strip: "a band of electric blue", table: "quiet rows" },
    fields: { items: "items", from: "from" }, looks: { strip: "electric" }, item: { "label!": "line", value: "line", prompt: "note", hidden: "flag" }, wants: ["value"],
    draw: function (s, c) {
      var l = taken(s, c, "facts").filter(function (x) { return has(x.label) && has(x.value); });
      return l.length ? top(s, c) + '<dl style="--n:' + Math.min(5, l.length) + '">' + l.map(function (x) { return "<div><dt>" + esc(x.label) + "</dt><dd>" + inline(x.value, c) + "</dd></div>"; }).join("") + "</dl>" : no("nothing filled in yet");
    }
  };
  T.showcase = {
    says: "Pictures with a name and a few words each, such as hobbies.",
    layouts: { magazine: "every picture a different size and place", rows: "picture and words, swapping sides", cards: "a neat grid of cards, a small picture on each, for things like services" },
    fields: { items: "items", from: "from", limit: "number", links: LINKS },
    item: { "title!": "line", text: "text", image: "image", art: "image", links: LINKS, id: "id", draft: "flag", hidden: "flag", prompt: "note" }, wants: ["text"],
    draw: function (s, c, L) {
      var H = under(s), l = cut(taken(s, c, "showcase").filter(function (x) { return has(x.title) && (has(x.text) || img(x.image, c) || img(x.art, c)); }), s);
      return l.length ? top(s, c) + '<div class="' + (L === "rows" ? "pastimes" : L === "cards" ? "offers" : "feature") + '">' + l.map(function (x) { return '<article class="pastime"' + (has(x.id) ? ' id="' + esc(x.id) + '"' : "") + '><span class="shot lit">' + cover(x, c, { sizes: "(min-width:700px) 60vw, 100vw" }) + "</span><div><" + H + ">" + esc(x.title) + "</" + H + ">" + mark(x, c) + words(x.text, c) + actions(x.links, c, true) + "</div></article>"; }).join("") + "</div>" + actions(s.links, c, true) : no("nothing to show yet");
    }
  };
  T.chapters = {
    says: "A longer story in chapters. Each has its own address, such as about.html#music.",
    layouts: { book: "an open book, one chapter at a time", stack: "all of them, one after another" },
    fields: { items: "items", from: "from" },
    item: { "id!": "id", "title!": "line", text: "text", points: "points", images: "images", links: LINKS, draft: "flag", hidden: "flag", prompt: "note" }, wants: ["text"],
    draw: function (s, c, L) {
      var pics = function (x) { return list(x.images).map(function (p) { return figure(p, c, { sizes: "(min-width:700px) 45vw, 100vw" }); }).join(""); };
      var l = taken(s, c, "chapters").filter(function (x) { return has(x.title) && (has(x.text) || has(x.points) || pics(x)); }); if (!l.length) return no("no chapters yet");
      var body = function (x) { return mark(x, c) + words(x.text, c) + points(x.points, c) + pics(x); };
      if (L === "stack") return top(s, c) + l.map(function (x) { return '<article class="leafed" id="' + esc(x.id) + '"><h3>' + esc(x.title) + '</h3><div class="words">' + body(x) + actions(x.links, c, true) + "</div></article>"; }).join("");
      return (top(s, c) || '<h2 class="vh">The story</h2>') + (l.length > 1 ? '<nav class="book-index" aria-label="Chapters">' + l.map(function (x) { return '<a href="#' + esc(x.id) + '">' + esc(x.title) + "</a>"; }).join("") + "</nav>" : "") + '<div class="book">' + l.map(function (x, i) {
        var a = l[i - 1], b = l[i + 1], turn = (a ? '<a class="link" href="#' + esc(a.id) + '">Back</a>' : "") + (b ? '<a class="btn" href="#' + esc(b.id) + '">Next: ' + esc(b.title) + "</a>" : "");
        return '<article class="spread" id="read-' + esc(x.id) + '" data-chapter="' + esc(x.id) + '" tabindex="-1"' + (i ? " hidden" : "") + '><div class="leaf left"><span class="initial" aria-hidden="true">' + esc(x.title.replace(/^(my|the|how|what|where|who)\s+/i, "").charAt(0).toUpperCase()) + "</span>" + (l.length > 1 ? '<p class="meta">Chapter ' + (i + 1) + " of " + l.length + "</p>" : "") + "<h3>" + esc(x.title) + '</h3></div><div class="leaf right">' + body(x) + actions(x.links, c, true) + (turn ? '<div class="turn">' + turn + "</div>" : "") + "</div></article>";
      }).join("") + "</div>";
    }
  };
  T.services = {
    says: "What you offer. One opens at a time.",
    layouts: { accordion: "large names that open" },
    fields: { items: "items", from: "from" },
    item: { "id!": "id", "title!": "line", "description!": "text", help: "points", experience: "text", projects: "projects", reason: "line", image: "image", art: "image", draft: "flag", hidden: "flag" }, from: "services.json#services",
    draw: function (s, c) {
      var H = under(s), h = H === "h3" ? "h4>" : "h3>", l = taken(s, c, "services").filter(function (x) { return has(x.title) && has(x.description); });
      return l.length ? top(s, c) + '<div class="offers">' + l.map(function (o, i) {
        var ex = list(o.projects).map(function (id) { var p = project(id, c); return p ? '<a class="link" href="' + projectUrl(p) + '">' + esc(p.title) + "</a>" : ""; }).filter(Boolean).join(" ");
        return '<details class="service" name="' + uid(s) + '" id="' + esc(o.id) + '"' + (i ? "" : " open") + "><summary><" + H + ">" + esc(o.title) + "</" + H + '><i aria-hidden="true"></i></summary><div class="service-body"><div>' + mark(o, c) + '<div class="lede">' + words(o.description, c) + "</div>" + (has(o.help) ? "<" + h + "What I can help with</" + h + points(o.help, c) : "") +
          (has(o.experience) ? "<" + h + "Relevant experience</" + h + words(o.experience, c) : "") + (ex ? "<" + h + "Project examples</" + h + '<p class="actions">' + ex + "</p>" : "") + actions({ label: "Ask about this", url: "contact.html" + (has(o.reason) ? "#" + o.reason : "") }, c) + '</div><span class="shot">' + cover(o, c, { sizes: "(min-width:700px) 40vw, 100vw" }) + "</span></div></details>";
      }).join("") + "</div>" : no("no services yet");
    }
  };
  T.letters = {
    says: "Letters from the Shadows.",
    layouts: { reader: "choose a letter and read it on paper", desk: "the titles, over a picture of the desk" },
    fields: { items: "items", from: "from", image: "image" },
    item: { "title!": "line", "text!": "text", signature: "line", draft: "flag", hidden: "flag" }, from: "letters.json#letters",
    draw: function (s, c, L) {
      var l = taken(s, c, "letters").filter(function (x) { return has(x.title) && has(x.text); }); if (!l.length) return no("no letters yet");
      if (L === "desk") { var f = figure(s.image, c, { cls: "back", shot: "lit", bare: true }); return { cls: f ? "" : "no-pic", html: f + '<div class="words">' + head(s) + "<ul>" + l.map(function (x, i) { return '<li><a href="letters.html#letter-' + (i + 1) + '">' + esc(x.title) + "</a></li>"; }).join("") + "</ul></div>" }; }
      return (top(s, c) || '<h2 class="vh">Letters</h2>') + (l.length > 1 ? '<div class="envelopes" role="tablist" aria-label="Choose a letter">' + l.map(function (x, i) { return '<button type="button" role="tab" id="letter-' + (i + 1) + '" aria-controls="sheet-' + (i + 1) + '" aria-selected="' + !i + '"' + (i ? ' tabindex="-1"' : "") + ">" + esc(x.title) + "</button>"; }).join("") + "</div>" : "") +
        '<div class="sheets">' + l.map(function (x, i) { return '<article class="sheet open" id="sheet-' + (i + 1) + '"' + (l.length > 1 ? ' role="tabpanel" aria-labelledby="letter-' + (i + 1) + '" tabindex="0"' : "") + (i ? " hidden" : "") + ">" + mark(x, c) + "<h3>" + esc(x.title) + "</h3>" + words(x.text, c) + '<p class="signed">' + esc(x.signature || "Chris") + "</p></article>"; }).join("") + "</div>";
    }
  };
  T.moods = {
    says: "A Song for the Moment. A feeling appears once it has a song.",
    layouts: { sky: "choose a feeling; the weather and the songs answer", words: "the feelings as large words that lead to the Songs page" },
    fields: { items: "items", from: "from" },
    item: { "id!": "id", "name!": "line", storm: "number", line: "line", songs: [{ "title!": "line", note: "line", audio: "file", links: LINKS, player: "video", draft: "flag" }], hidden: "flag" }, from: "songs.json#moods",
    draw: function (s, c, L) {
      var l = taken(s, c, "moods").filter(function (x) { return has(x.name) && songs(x.songs, c).length; }); if (!l.length) return no("no songs yet");
      if (L === "words") return top(s, c) + '<div class="feelings">' + l.map(function (t) { return '<a href="songs.html#' + esc(t.id) + '">' + esc(t.name) + "</a>"; }).join(" ") + "</div>";
      return { bare: true, html: (has(s.intro) ? '<p class="lede">' + inline(s.intro, c) + "</p>" : "") + '<div class="mood-desk"><div class="mood-list" role="tablist" aria-label="Choose how you feel">' + l.map(function (t, i) { return '<button role="tab" type="button" id="mood-' + esc(t.id) + '" data-storm="' + esc(t.storm) + '" aria-controls="song-' + esc(t.id) + '" aria-selected="' + !i + '"' + (i ? ' tabindex="-1"' : "") + ">" + esc(t.name) + "</button>"; }).join("") + "</div><div>" +
        l.map(function (t, i) { return '<div class="song-now" role="tabpanel" id="song-' + esc(t.id) + '" aria-labelledby="mood-' + esc(t.id) + '" tabindex="0"' + (i ? " hidden" : "") + "><h2>" + esc(t.line || t.name) + '</h2><ul class="tracks">' + songs(t.songs, c).map(function (x) { return track(x, c); }).join("") + "</ul></div>"; }).join("") + "</div></div>" };
    }
  };
  T.support = {
    says: "Crisis lines and places to get help. Keep these correct: check them every few months and update \"checked\".",
    layouts: { lines: "large names with what each is for" },
    fields: { text: "text", items: "items", from: "from", checked: "date" },
    item: { "action!": "line", url: "url", "detail!": "line" }, from: "mental-health.json#support",
    draw: function (s, c) {
      var l = taken(s, c, "support").filter(function (x) { return has(x.action) && has(x.detail); });
      return l.length ? head(s) + (has(s.text) ? '<div class="lede">' + words(s.text, c) + "</div>" : "") + '<div class="lines">' + l.map(function (x) { return "<div><strong>" + (safeUrl(x.url) ? '<a href="' + esc(safeUrl(x.url)) + '"' + external(x.url) + ">" + esc(x.action) + "</a>" : esc(x.action)) + "</strong><span>" + esc(x.detail) + "</span></div>"; }).join("") + "</div>" : no("no support lines");
    }
  };
  T.contact = {
    says: "Your email address and the reasons people might write. Uses the visitor's own email app; nothing is collected.",
    layouts: { ways: "the address large, then each reason" },
    fields: { items: "items", from: "from" },
    item: { "id!": "id", "title!": "line", text: "line", subject: "line", body: "text", button: "line", email: "line", hidden: "flag" }, from: "contact.json#reasons",
    draw: function (s, c) {
      var e = String(c.site.email || "").trim(), l = taken(s, c, "contact").filter(function (q) { return has(q.title) && (has(q.email) || e); });
      if (!e && !l.length) return no("no email address yet");
      return { bare: true, html: (e ? '<p><a class="mail" href="mailto:' + esc(e) + '">' + esc(e).replace("@", "<wbr>@") + "</a></p>" : "") + (l.length ? '<h2 class="vh">Reasons to write</h2><div class="ways">' + l.map(function (q) { return '<div id="' + esc(q.id) + '"><h3>' + esc(q.title) + "</h3><p>" + inline(q.text || "", c) + '</p><a class="link" href="mailto:' + esc(q.email || e) + "?subject=" + encodeURIComponent(q.subject || q.title) + (has(q.body) ? "&amp;body=" + encodeURIComponent(list(q.body).filter(has).join("\n\n")) : "") + '">' + esc(q.button || "Email about this") + "</a></div>"; }).join("") + "</div>" : "") };
    }
  };

  /* ==================================================================== drawing */
  /* One section, ready for the page, or the reason it is not shown */
  function section(s, c, o) {
    var t = s && T[s.type]; o = o || {};
    if (!t) return { why: s && has(s.type) ? 'there is no section type called "' + s.type + '"' : "it has no type" };
    if (s.hidden) return { why: 'switched off with "hidden"' };
    if (s.draft && !c.preview) return { why: "a draft", draft: true };
    var L = s.layout && t.layouts[s.layout] ? s.layout : Object.keys(t.layouts)[0], r = t.draw(s, c, L);
    if (typeof r === "string") r = { html: r };
    if (!r || !r.html) return { why: r && r.why || "nothing in it yet" };
    var type = r.as || s.type; L = r.layout || L;
    var look = LOOKS[s.look] ? s.look : t.looks && t.looks[L] || o.look || "", back = img(s.background, c), flip = s.side ? s.side === "right" : r.flips && o.flip;
    var cls = ["s", "s-" + type, "l-" + L, look && look !== "night" ? "look-" + look : "", VOICES[s.voice] ? "voice-" + s.voice : "", back ? "has-back" : "", flip ? "flip" : "", r.cls].filter(Boolean).join(" ");
    return { look: look, flips: r.flips && !s.side, html: '<section class="' + cls + '"' + (has(s.id) ? ' id="' + esc(s.id) + '"' : "") + ' data-type="' + type + '" data-layout="' + L + '"' + (r.needs ? ' data-needs="' + r.needs + '"' : "") + ">" + (back ? '<figure class="s-back" data-pic>' + back + "</figure>" : "") + mark(s, c) + (r.bare ? "" : '<div class="s-in">') + r.html + (r.bare ? "" : "</div>") + "</section>" };
  }
  /* Every section of one page, in order. Neighbouring picture-and-words sections swap sides by themselves. */
  function sections(file, c, only) {
    var n = 0, day = false; c = c.at(file);
    return list(only || (c.files[file] || {}).sections).map(function (s) {
      var r = section(s, c, { flip: n % 2 === 1, look: day ? "day" : "" });
      if (r.html && r.flips) n++; if (r.html && r.look === "dawn") day = true;
      r.s = s; return r;
    });
  }

  /* Everything the drawing functions need to know: the content files, the picture sizes, and whether this is a preview */
  function context(site, files, made, o) {
    made = made || {}; o = o || {};
    var open = {}, seen = {}, c = {
      site: site || {}, files: merge(files, { "site-settings.json": site || {} }), texts: o.texts || {}, lost: o.lost || {}, sure: o.sure || {}, preview: !!o.preview, strict: !!o.strict, listed: !!made.images, file: "",
      made: { images: made.images || {}, minutes: made.minutes || {}, files: made.files || {} }, pages: list(site && site.pages), byFile: {}
    };
    c.pages.forEach(function (p) { c.byFile[p.file] = p; });
    c.page = function (id) { return c.pages.filter(function (p) { return p.id === id; })[0]; };
    c.at = function (file) { var d = Object.create(c); d.file = file; return d; };
    c.list = function (from) { var m = String(from || "").split("#"), two = m.length > 1; return list(((two && m[0] ? c.files[m[0]] : c.files[this.file]) || {})[two ? m[1] : m[0]]); };
    /* does this section appear? (while it is being worked out, assume yes, so two sections may link to each other) */
    c.shows = function (file, s) {
      var k = file + "#" + (s.id || list(c.files[file].sections).indexOf(s)); if (k in seen) return seen[k];
      seen[k] = true; return (seen[k] = !!section(s, c.at(file)).html);
    };
    /* a page is open when at least one section with content of its own appears on it */
    c.open = function (id) {
      var p = c.page(id), f = p && c.files[p.content]; if (!p || p.id === "home" || p.always || c.preview || !f) return true;      /* "always": true keeps a page in the menu while it is empty */
      if (id in open) return open[id];
      open[id] = true; return (open[id] = list(f.sections).some(function (s) { return s && !s.supporting && T[s.type] && T[s.type].counts !== false && c.shows(p.content, s); }));
    };
    return c;
  }

  /* The menu, the footer links and the page that comes next. Pages with nothing on them are left out. */
  function current(p, id) { return p.id === id; }
  function menu(c, id) {
    var here = c.page(id); if (here && here.under) id = here.under;
    return c.pages.filter(function (p) { return p.place !== "footer" && c.open(p.id); }).map(function (p) { return '<li><a href="' + esc(safeUrl(p.file)) + '"' + (current(p, id) ? ' aria-current="page"' : "") + "><span>" + esc(p.menu) + "</span>" + img({ src: small(p.image, c), focus: p.focus }, c) + "</a></li>"; }).join("\n        ");
  }
  function footer(c) { var l = c.pages.filter(function (p) { return c.open(p.id); }); return l.filter(function (p) { return p.place !== "footer"; }).concat(l.filter(function (p) { return p.place === "footer"; })).map(function (p) { return '<li><a href="' + esc(safeUrl(p.file)) + '">' + esc(p.menu) + "</a></li>"; }).join("\n        "); }
  function next(c, id) {
    var p = c.page(id); if (!p || p.next === false) return "";
    var i = c.pages.indexOf(p), n = has(p.next) && c.open(p.next) ? c.page(p.next) : c.pages.slice(i + 1).filter(function (x) { return x.place !== "footer" && x.content && c.open(x.id); })[0];
    return n ? '<a class="next' + (n.voice ? " voice-" + esc(n.voice) : "") + '" data-morph href="' + esc(n.file) + '">' + img(n.image, c) + "<span><small>Next: " + esc(n.menu) + "</small>" + esc(n.headline || n.menu) + "</span></a>" : "";
  }

  /* ==================================================================== one project, one article */
  function projectPage(id, c) {
    var all = live(c.list("projects.json#projects"), c).filter(function (p) { return has(p.id) && has(p.title); }), i = all.map(function (p) { return p.id; }).indexOf(id), p = all[i];
    if (!p) return { title: "Project not found", html: '<div class="missing"><h1>That project is not here</h1><p>It may have been renamed.</p><a class="btn" href="projects.html">See all projects</a></div>' };
    var row = function (t, v) { return has(v) ? "<section><h2>" + t + "</h2>" + words(v, c) + "</section>" : ""; }, n = all.length > 1 ? all[(i + 1) % all.length] : null, links = actions(p.links, c);
    var facts = row("Type", p.kind) + row("What it is", p.description) + row("Why it exists", p.purpose) + (has(p.features) ? "<section><h2>Features</h2>" + points(p.features, c) + "</section>" : "") + row("Built with", has(p.technologies) ? list(p.technologies).filter(has).join(", ") : "") + row("Where it is going", p.goals);
    var stage = has(p.status) || links ? '<div class="case-stage">' + (has(p.status) ? "<h2>Development</h2>" + stages(p) : "") + links + "</div>" : "";
    var more = [{ id: "progress", type: "timeline", layout: "list", title: "Progress so far", items: p.progress }, { id: "video", type: "video", layout: "wide", video: p.video }, { id: "screenshots", type: "gallery", layout: "mosaic", title: "Screenshots", images: p.screenshots }].concat(list(p.sections));
    return {
      title: p.title, description: has(p.description) ? list(p.description).filter(has)[0] : p.title + ", a project by Chris Legend of Shadows.", project: p,
      html: '<article class="case" data-v="' + i % 4 + '"><header><figure data-pic>' + cover(p, c, { eager: 1 }) + (isArtwork(p, c) && img(p.art, c) ? "<figcaption>Concept artwork, not a screenshot</figcaption>" : "") + "</figure><h1>" + esc(p.title) + "</h1></header>" + mark(p, c) +
        (stage || facts ? '<div class="case-body' + (stage && facts ? "" : " one") + '">' + stage + (facts ? '<div class="case-facts">' + facts + "</div>" : "") + "</div>" : "") + "</article>" +
        sections("projects.json", c, more).map(function (r) { return r.html || ""; }).join(""),
      after: (n ? '<a class="next-project" data-morph href="' + projectUrl(n) + '">' + cover(n, c) + "<span><small>Next project</small>" + esc(n.title) + "</span></a>" : "") + '<p class="case-back"><a class="link" href="projects.html#' + esc(p.id) + '">Back to the laboratory</a></p>'
    };
  }
  function articlePage(slug, c, text, o) {
    var all = articles(c), i = all.map(function (a) { return a.slug; }).indexOf(slug), p = all[i]; o = o || {};
    if (!p || !has(text)) return { title: "Article not found", html: '<div class="missing"><h1>That story is not here</h1><p>It may have been renamed or removed.</p><a class="btn" href="' + (c.open("blog") ? "blog.html" : "index.html") + '">' + (c.open("blog") ? "See all stories" : "Go to the homepage") + "</a></div>" };
    var minutes = p.minutes || minutesOf(text), who = esc(c.site.owner || ""), newer = all[i - 1], older = all[i + 1], u = encodeURIComponent(o.url || "");
    var rel = all.filter(function (x) { return x !== p; }).map(function (x) { var s = x.category === p.category ? 3 : 0; list(x.tags).forEach(function (t) { if (list(p.tags).indexOf(t) >= 0) s++; }); return [s, x]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 2).map(function (x) { return x[1]; });
    var side = function (x, t) { return x ? '<a data-morph class="' + (t === "Next" ? "fwd" : "") + '" href="' + articleUrl(x) + '">' + cover(x, c, { scene: true, sizes: "50vw" }) + "<span><small>" + t + " story</small>" + esc(x.title) + "</span></a>" : ""; };
    return {
      title: p.title, description: p.summary, date: p.date, article: p,
      html: '<div class="progress" aria-hidden="true"></div><article><header class="essay-head"><figure data-pic>' + cover(p, c, { eager: 1, scene: true }) + "</figure><div>" + (has(p.category) ? '<p class="meta"><a href="blog.html#' + slugify(p.category) + '">' + esc(p.category) + "</a></p>" : "") + "<h1>" + esc(p.title) + "</h1>" + (has(p.summary) ? '<p class="stand">' + esc(p.summary) + "</p>" : "") + '<p class="meta">By ' + who + (has(p.date) ? ', <time datetime="' + esc(p.date) + '">' + esc(date(p.date)) + "</time>" : "") + ", " + minutes + " minute read</p>" + mark(p, c) +
        '</div></header><div class="essay"><aside class="share"><h2>Share</h2><button type="button" id="copy">Copy link</button>' + (o.share ? '<button type="button" id="share">Share</button>' : "") + '<a rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '">Facebook</a><a rel="noopener" href="https://twitter.com/intent/tweet?text=' + encodeURIComponent(p.title) + "&amp;url=" + u + '">X</a><p role="status" class="meta" id="shared"></p></aside><div class="prose' + (/^[A-Za-z][^\n]{110,}/.test(String(text).trim()) ? " cap" : "") + '">' + markdown(text, c) + "</div></div></article>" +
        (older || newer ? '<nav class="pager" aria-label="More stories">' + side(older, "Previous") + side(newer, "Next") + "</nav>" : "") +
        (rel.length ? '<section class="related"><h2>Related stories</h2><ul class="headlines">' + rel.map(function (x) { return '<li><a href="' + articleUrl(x) + '"><h3>' + esc(x.title) + "</h3><p>" + esc(x.summary) + "</p></a></li>"; }).join("") + '</ul><a class="link" href="blog.html">All stories</a></section>' : "")
    };
  }
  function openingWords(key, v, c) { return key === "title" ? lines(v) : list(v).filter(has).map(function (x) { return inline(x, c); }).join("<br>"); }
  function minutesOf(text) { return Math.max(1, Math.round(String(text).trim().split(/\s+/).length / 220)); }

  return {
    types: T, every: EVERY, looks: LOOKS, voices: VOICES, context: context, section: section, sections: sections, menu: menu, footer: footer, next: next, projectPage: projectPage, articlePage: articlePage,
    articles: articles, articleFile: articleFile, story: story, inUse: inUse, minutesOf: minutesOf, slugify: slugify, img: img, plate: plate, lines: lines, markdown: markdown, openingWords: openingWords, tiles: tiles, actions: actions, dest: dest, player: player, list: list, has: has, esc: esc, safeUrl: safeUrl, date: date, pictureOf: pictureOf
  };
});
