#!/usr/bin/env node
/* THE LEGEND WITHIN: checks the content, then gets it ready for the website.

     node tools/check.js                 check everything and refresh what the pages need
     node tools/check.js --look-only     check, but change no files
     node tools/check.js --questions     list what is still empty, with a question to ask Chris for each
     node tools/check.js --types         list every kind of section, its layouts and what it accepts
     node tools/check.js --types gallery the same for one kind
     node tools/check.js --clean-photos  remove hidden location data from the photographs in assets/img

   It needs Node.js and nothing else. It is a tool for whoever edits the site: visitors never see its
   warnings, and the website works without it. It uses the same file the website uses to draw its sections
   (assets/js/sections.js), so "hidden" here means hidden there.

   What it refreshes: content/generated.json (picture sizes and reading times), sitemap.xml, and the copies
   of the menu, titles and opening words inside the .html files. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), T = require("../assets/js/sections.js");
const ROOT = path.resolve(__dirname, ".."), args = process.argv.slice(2), LOOK_ONLY = args.includes("--look-only"), { list, has } = T;
const at = (f) => path.join(ROOT, f), read = (f) => fs.readFileSync(at(f), "utf8").replace(/^\uFEFF/, "");

if (args.includes("--types")) {
  const one = args[args.indexOf("--types") + 1], show = (o) => Object.entries(o).map(([k, v]) => k.replace("!", "") + (k.endsWith("!") ? " (needed)" : "") + (Array.isArray(v) && typeof v[0] === "string" ? " (" + v.join(" or ") + ")" : "")).join(", "), o = [""];
  if (one && !T.types[one]) { console.log(`There is no type called "${one}". Types: ${Object.keys(T.types).join(", ")}.`); process.exit(1); }
  for (const [k, t] of Object.entries(T.types)) if (!one || one === k) {
    o.push(k + ": " + t.says, "  layouts"); for (const [l, d] of Object.entries(t.layouts)) o.push("    " + l.padEnd(11) + " " + d); o.push("  settings   " + show(t.fields)); if (t.item) o.push("  each entry " + show(t.item)); if (t.from) o.push("  uses       " + t.from + " unless you say otherwise"); o.push("");
  }
  if (!one) { o.push("Every section can also have: " + show(T.every), "", "look"); for (const [k, d] of Object.entries(T.looks)) o.push("    " + k.padEnd(11) + " " + d); o.push("voice"); for (const [k, d] of Object.entries(T.voices)) o.push("    " + k.padEnd(11) + " " + d); o.push(""); }
  console.log(o.join("\n")); process.exit(0);
}

/* ------------------------------------------------------------------ the report */
const report = { fix: [], look: [], draft: [], empty: [] };
const say = (kind) => (file, where, text) => { if (!report[kind].some((r) => r.file === file && r.where === where && r.text === text)) report[kind].push({ file, where, text }); };
const fix = say("fix"), look = say("look"), draft = say("draft"), empty = say("empty");

/* ------------------------------------------------------------------ which files exist */
const files = new Set();
(function walk(dir) {
  for (const e of fs.readdirSync(at(dir), { withFileTypes: true })) {
    if (/^(\.git|node_modules|\.claude)$/.test(e.name)) continue;
    const f = dir ? dir + "/" + e.name : e.name; if (e.isDirectory()) walk(f); else files.add(f);
  }
})("");
const lower = new Map([...files].map((f) => [f.toLowerCase(), f]));
function close(word, choices) {                         /* the nearest spelling, for "did you mean" */
  const d = (a, b) => { const m = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m[a.length][b.length]; };
  const best = choices.map((c) => [d(String(word).toLowerCase(), c.toLowerCase()), c]).sort((a, b) => a[0] - b[0])[0]; return best && best[0] <= Math.max(2, String(word).length / 3) ? best[1] : "";
}
function missing(f) {
  const same = lower.get(f.toLowerCase()); if (same) return `There is a file called ${same}. Capital letters have to match exactly.`;
  const near = close(path.basename(f), [...files].filter((x) => path.dirname(x) === path.dirname(f)).map((x) => path.basename(x))); return near ? `Did you mean ${path.dirname(f)}/${near}?` : "";
}

/* ------------------------------------------------------------------ pictures: size, and hidden location data */
function exif(b) {                                      /* reads a TIFF block: which way up, and whether it says where */
  try {
    const le = b.toString("latin1", 0, 2) === "II", u16 = (o) => (le ? b.readUInt16LE(o) : b.readUInt16BE(o)), u32 = (o) => (le ? b.readUInt32LE(o) : b.readUInt32BE(o));
    let o = u32(4), n = u16(o), turn = 1, gps = false;
    for (let i = 0; i < n; i++) { const e = o + 2 + i * 12, tag = u16(e); if (tag === 0x0112) turn = u16(e + 8); if (tag === 0x8825) { const g = u32(e + 8), m = u16(g); for (let j = 0; j < m; j++) if ([2, 4].includes(u16(g + 2 + j * 12))) gps = true; } }
    return { turn, gps };
  } catch (e) { return { turn: 1, gps: false }; }
}
function picture(b) {                                   /* width, height, and what the file gives away */
  const s = (a, z) => b.toString("latin1", a, z); let turn = 1, gps = false;
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let o = 2; o < b.length - 9;) {
      if (b[o] !== 0xff) { o++; continue; } const m = b[o + 1]; if (m === 0xff) { o++; continue; } if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7)) { o += 2; continue; }
      const len = b.readUInt16BE(o + 2);
      if (m === 0xe1 && s(o + 4, o + 8) === "Exif") { const x = exif(b.subarray(o + 10, o + 2 + len)); turn = x.turn; gps = gps || x.gps; }
      if (m === 0xe1 && /GPSLatitude/.test(s(o + 4, o + 2 + len))) gps = true;
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { const h = b.readUInt16BE(o + 5), w = b.readUInt16BE(o + 7); return { size: turn >= 5 ? [h, w] : [w, h], gps }; }
      o += 2 + len;
    }
  }
  if (s(1, 4) === "PNG") { const i = b.indexOf("eXIf"); if (i > 0) gps = exif(b.subarray(i + 4)).gps; return { size: [b.readUInt32BE(16), b.readUInt32BE(20)], gps }; }
  if (s(0, 3) === "GIF") return { size: [b.readUInt16LE(6), b.readUInt16LE(8)], gps };
  if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") {
    const k = s(12, 16); for (let o = 12; o < b.length - 8;) { const len = b.readUInt32LE(o + 4); if (s(o, o + 4) === "EXIF") gps = exif(b.subarray(o + 8 + (s(o + 8, o + 12) === "Exif" ? 6 : 0), o + 8 + len)).gps; o += 8 + len + (len % 2); }
    if (k === "VP8 ") return { size: [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], gps };
    if (k === "VP8L") { const n = b.readUInt32LE(21); return { size: [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1], gps }; }
    if (k === "VP8X") return { size: [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1], gps };
  }
  if (s(4, 8) === "ftyp" && /avif|avis/.test(s(8, 32))) { const i = b.indexOf("ispe"); if (i > 0) return { size: [b.readUInt32BE(i + 8), b.readUInt32BE(i + 12)], gps }; }
  if (/<svg[\s>]/.test(s(0, 600))) { const v = s(0, 2000), a = (n) => parseFloat((v.match(new RegExp("<svg[^>]*\\s" + n + '="([\\d.]+)')) || [])[1]), q = (v.match(/viewBox="([^"]+)"/) || [])[1]; const box = q ? q.trim().split(/[\s,]+/).map(Number) : []; return { size: [Math.round(a("width") || box[2] || 300), Math.round(a("height") || box[3] || 150)], gps }; }
  return null;
}
function clean(b) {                                     /* the same picture without the hidden data; keeps it the right way up */
  const s = (a, z) => b.toString("latin1", a, z), keep = [];
  if (b[0] === 0xff && b[1] === 0xd8) {
    let turn = 1, o = 2; const rest = [];
    while (o < b.length) {
      if (b[o] !== 0xff || b[o + 1] === 0xda) { rest.push(b.subarray(o)); break; }
      const m = b[o + 1], len = b.readUInt16BE(o + 2), seg = b.subarray(o, o + 2 + len);
      if (m === 0xe1 && s(o + 4, o + 8) === "Exif") turn = exif(b.subarray(o + 10, o + 2 + len)).turn;
      if (![0xe1, 0xed, 0xfe].includes(m)) rest.push(seg); o += 2 + len;
    }
    const tag = Buffer.from("ffe1002245786966000049492a000800000001001201030001000000000000000000000000000000".slice(0, 72), "hex"); tag.writeUInt16LE(turn, 28);
    return Buffer.concat([b.subarray(0, 2), ...(turn > 1 ? [tag] : []), ...rest]);
  }
  if (s(1, 4) === "PNG") { keep.push(b.subarray(0, 8)); for (let o = 8; o < b.length;) { const len = b.readUInt32BE(o) + 12; if (!/eXIf|iTXt|tEXt|zTXt/.test(s(o + 4, o + 8))) keep.push(b.subarray(o, o + len)); o += len; } return Buffer.concat(keep); }
  if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") { for (let o = 12; o < b.length;) { const len = b.readUInt32LE(o + 4), n = 8 + len + (len % 2); if (!/EXIF|XMP /.test(s(o, o + 4))) { const c = Buffer.from(b.subarray(o, o + n)); if (s(o, o + 4) === "VP8X") c[8] &= ~0x0c; keep.push(c); } o += n; } const body = Buffer.concat(keep), h = Buffer.from(b.subarray(0, 12)); h.writeUInt32LE(body.length + 4, 4); return Buffer.concat([h, body]); }
  return b;
}
const made = { images: {}, files: {}, minutes: {} }, facts = {};
for (const f of [...files].sort()) {
  if (/^assets\/img\/.*\.(jpe?g|png|webp|gif|avif|svg)$/i.test(f)) {
    let b = fs.readFileSync(at(f)), p = picture(b);
    if (p && p.gps && args.includes("--clean-photos")) { b = clean(b); fs.writeFileSync(at(f), b); p = picture(b); console.log("Removed hidden location data from " + f); }
    if (p && p.size[0] > 0) { made.images[f] = p.size; facts[f] = { gps: p.gps, bytes: b.length }; } else fix(f, "", "this file is not a picture a browser can show. It may be damaged, or saved under the wrong ending.");
  } else if (/^assets\/(audio|video)\/.*\.\w+$/.test(f) && !/\.txt$/.test(f)) made.files[f] = 1;
  else if (/^content\/.*\.md$/.test(f) && !/(README|GUIDE)\.md$/.test(f)) { const t = read(f).trim(); if (t) made.minutes[f.slice(8)] = T.minutesOf(t); }
}

/* ------------------------------------------------------------------ the content files */
function json(f) {
  if (!files.has(f)) { fix(f, "", "this file is missing. " + missing(f)); return null; }
  const text = read(f); try { return JSON.parse(text); } catch (e) {
    const m = /position (\d+)/.exec(e.message), pos = m ? +m[1] : text.trimEnd().length, before = text.slice(0, pos).trimEnd(), here = text[pos] || "", line = text.slice(0, pos).split("\n").length;
    const why = /[\u201c\u201d]/.test(text.slice(Math.max(0, pos - 2), pos + 2)) ? "it uses curly quote marks. Use straight ones." : /,$/.test(before) && /[}\]]/.test(here) ? "there is a comma after the last item. Remove it." : here === '"' && /["}\]\dle]$/.test(before) ? `a comma is missing at the end of line ${before.split("\n").length}.` : "look for a missing comma, quote mark or bracket. " + e.message;
    fix(f, "line " + line, why + "  >  " + (text.split("\n")[line - 1] || "").trim().slice(0, 90)); return null;
  }
}
const site = json("content/site-settings.json") || { pages: [] }, pages = list(site.pages), data = {};
for (const p of pages) if (p.content && !data[p.content]) { const d = json("content/" + p.content); if (d) data[p.content] = d; }
const C = T.context(site, data, made, { strict: true }), WITH = T.context(site, data, made, { strict: true, preview: true });

/* where things live, for checking links */
const ids = {};                                         /* every address on a page: about.html -> music, timeline, ... */
for (const p of pages) if (files.has(p.file)) {
  const html = read(p.file) + T.sections(p.content, WITH).map((r) => r.html || "").join(""); ids[p.file] = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1].replace(/^(read|mood)-/, "")));
  list((data[p.content] || {}).sections).forEach((s) => s && s.id && ids[p.file].add(s.id));
}
if (ids["blog.html"]) list((data["blog/index.json"] || {}).categories).concat(list((data["blog/index.json"] || {}).articles).map((a) => a.category)).forEach((c) => ids["blog.html"].add(T.slugify(c)));
for (const f of Object.keys(data)) { const p = pages.find((x) => x.content === f); for (const k of Object.keys(data[f])) if (Array.isArray(data[f][k])) data[f][k].forEach((x) => x && x.id && p && ids[p.file] && ids[p.file].add(x.id)); }

/* ------------------------------------------------------------------ checking one value */
function link(u, file, where) {
  u = String(u).trim(); if (!u) return;
  if (!T.safeUrl(u)) return fix(file, where, `"${u}" is not an address a button can open.`);
  if (/^https?:/i.test(u)) { if (!/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(u)) fix(file, where, `"${u}" is not a complete web address.`); else if (/\s/.test(u)) fix(file, where, `"${u}" has a space in it.`); const own = String(site.address || "").replace(/\/$/, ""); if (own && u.startsWith(own)) look(file, where, `"${u}" is a page of this site. Use just the file name, such as about.html.`); return; }
  if (/^(mailto|tel):/i.test(u)) return;
  if (/^[\\/]/.test(u)) return fix(file, where, `"${u}" starts with a slash. Leave it out, or it will not work on GitHub Pages.`);
  const [, page = "", query = "", hash = ""] = u.match(/^([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/) || [], self = (pages.find((p) => "content/" + p.content === file) || {}).file, target = page || self;
  if (page && !files.has(page)) return fix(file, where, `the link to "${page}" goes nowhere. ${missing(page) || "That file does not exist."}`);
  if (target === "article.html" || target === "project.html") {
    const key = target === "article.html" ? "post" : "id", want = new URLSearchParams(query).get(key), all = target === "article.html" ? list((data["blog/index.json"] || {}).articles).map((a) => a.slug) : list((data["projects.json"] || {}).projects).map((p) => p.id);
    if (!all.includes(want)) fix(file, where, `the link to "${u}" goes nowhere. There is no ${key === "post" ? "article" : "project"} called "${want}".`); return;
  }
  if (hash && ids[target] && !ids[target].has(hash)) return fix(file, where, `the link to "${u}" goes nowhere. Nothing on ${target} is called "${hash}".${close(hash, [...ids[target]]) ? ` Did you mean #${close(hash, [...ids[target]])}?` : ""}`);
}
const unfinished = /\b(lorem ipsum|todo|tbd|tbc|coming soon|placeholder|under construction|insert (text|title|photo)|your (text|title|name) here|xxx+)\b/i;
function words(v, file, where) {
  for (const t of list(v)) {
    if (typeof t !== "string") { if (t && typeof t === "object") fix(file, where, "this should be plain text."); continue; }
    if (unfinished.test(t)) look(file, where, `this reads like unfinished text: "${t.slice(0, 70)}"`);
    for (const m of t.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) link(m[2], file, where);
  }
}
function image(v, file, where, o = {}) {
  const im = T.pictureOf(v), u = String(im.src || "").trim(); if (!u) return;
  for (const k of Object.keys(im)) if (!["src", "alt", "caption", "credit", "focus", "tall", "width", "height", "date", "category", "draft", "hidden", "prompt", "note"].includes(k)) look(file, where, `a picture does not use "${k}".` + maybe(k, ["src", "alt", "caption", "credit", "focus", "date", "category"]));
  for (const f of [u, im.tall].filter(Boolean)) {
    if (/^https?:/i.test(f)) { look(file, where, `the picture ${f} is on another website and could disappear. Save it in assets/img/photos.`); continue; }
    if (/^[\\/.]/.test(f) || /\\/.test(f)) { fix(file, where, `write the picture as assets/img/..., not "${f}".`); continue; }
    if (/\.hei[cf]$/i.test(f)) { fix(file, where, `${f} is an iPhone HEIC photo, which most browsers cannot show. Save it as a JPG.`); continue; }
    if (!files.has(f)) { fix(file, where, `the picture ${f} does not exist, so it is hidden. ${missing(f)}`); continue; }
    const s = made.images[f], x = facts[f]; if (!s) continue;
    if (x.gps) fix(file, where, `${f} contains the exact place it was taken. Run: node tools/check.js --clean-photos`);
    if (!/^assets\/img\/art\//.test(f) && !/\.svg$/i.test(f)) {
      if (x.bytes > 900000 || Math.max(...s) > 3000) look(file, where, `${f} is larger than it needs to be (${s[0]} by ${s[1]}, ${(x.bytes / 1048576).toFixed(1)} MB). About 2000 pixels wide and under 600 KB keeps the page fast.`);
      else if (Math.max(...s) < 700) look(file, where, `${f} is small (${s[0]} by ${s[1]}) and may look blurry.`);
    }
  }
  if (!o.art && !has(im.alt) && files.has(u)) fix(file, where, `${u} needs "alt": a few words saying what it shows, for people who cannot see it.`);
}
const maybe = (k, choices) => { const c = close(k, choices); return c ? ` Did you mean "${c}"?` : ""; };
const COMMON = ["id", "platform", "group", "label", "title", "category", "prompt", "note", "draft", "hidden", "signature", "reason", "storm", "name", "line", "art"];
const label = (x, i) => (has(x.title || x.name || x.label || x.platform || x.slug || x.id) ? `"${x.title || x.name || x.label || x.platform || x.slug || x.id}"` : "entry " + (i + 1));

/* one entry of a list, against the description in sections.js */
function entry(x, spec, file, where, type) {
  if (!x || typeof x !== "object") return fix(file, where, "this entry should be in { } brackets.");
  const keys = Object.keys(spec).map((k) => k.replace("!", "")), filled = Object.keys(x).some((k) => !COMMON.includes(k) && has(x[k]));
  for (const k of Object.keys(x)) if (!keys.includes(k) && !["prompt", "note", "hidden", "draft"].includes(k)) look(file, where, `"${k}" is not something this uses, so it does nothing.` + maybe(k, keys));
  for (const k of Object.keys(spec)) {
    const name = k.replace("!", ""), v = x[name];
    if (!has(v)) { if (k.endsWith("!") && filled && !(name === "alt")) fix(file, where, name === "title" && type === "articles" ? "this article has no title, so it is hidden." : name === "summary" ? "this article has no summary. It shows on the blog and in search results." : `"${name}" is missing, so this is ${type === "quote" ? "hidden" : "not shown properly or is hidden"}.`); continue; }
    value(v, spec[k], file, where + (typeof spec[k] === "string" && /^(line|text|points|id|flag|number|date)$/.test(spec[k]) ? "" : ", " + name), name);
  }
}
function value(v, kind, file, where, name) {
  if (Array.isArray(kind) && typeof kind[0] === "string") { if (!kind.includes(v)) fix(file, where, `"${name}" can be ${kind.join(" or ")}, not "${v}".`); return; }
  if (Array.isArray(kind)) return list(v).forEach((x, i) => entry(x, kind[0], file, `${where} ${list(v).length > 1 ? label(x || {}, i) : ""}`.trim()));
  if (kind && typeof kind === "object") return typeof v === "string" ? value(v, kind["url!"] || "line", file, where, name) : entry(v, kind, file, `${where}, ${name}`);
  switch (kind) {
    case "line": if (typeof v === "object") fix(file, where, `"${name}" should be one line of text.`); else words(v, file, where); break;
    case "text": case "points": words(v, file, where); break;
    case "id": if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)) fix(file, where, `"${v}" cannot be used as ${name === "slug" ? "a slug" : "an id"}. Use lowercase letters, numbers and dashes, such as "${T.slugify(v)}".`); break;
    case "image": image(v, file, where, { art: name === "art" || /, video\b/.test(where) }); break;
    case "images": list(v).forEach((x, i) => image(x, file, `${where} ${i + 1}`)); break;
    case "url": link(v, file, where); break;
    case "video": { const p = T.player(v); if (!p) fix(file, where, `"${v}" is not a video or music address this site can play.${/vm\.tiktok|tiktok\.com\/t\//.test(v) ? " It is a short link: open it in a browser and copy the long address." : ""}`); else if (p.from === "file" && !/^https?:/.test(v) && !files.has(v)) fix(file, where, `${v} does not exist. ${missing(v)}`); break; }
    case "file": if (!/^https?:/.test(v) && !files.has(v)) fix(file, where, `${v} does not exist. ${missing(v)}`); break;
    case "textfile": if (!files.has("content/" + v)) fix(file, where, `content/${v} does not exist. ${missing("content/" + v)}`); else markdown("content/" + v); break;
    case "number": if (typeof v !== "number") fix(file, where, `"${name}" should be a number without quote marks.`); break;
    case "flag": if (typeof v !== "boolean") fix(file, where, `"${name}" should be true or false without quote marks.`); break;
    case "date": { const d = new Date(v + "T12:00:00"); if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(d) || d.toISOString().slice(0, 10) !== v) fix(file, where, `the date "${v}" should look like 2027-01-15.`); else if (name === "date" && d > new Date(Date.now() + 864e5)) look(file, where, `the date ${v} has not happened yet.`); break; }
    case "pages": list(v).forEach((x) => { const id = x && x.page ? x.page : x; if (!C.page(id)) fix(file, where, `there is no page called "${id}".` + maybe(id, pages.map((p) => p.id))); }); break;
    case "projects": list(v).forEach((x) => { if (!list((data["projects.json"] || {}).projects).some((p) => p.id === x)) fix(file, where, `there is no project with the id "${x}".`); }); break;
    case "sections": list(v).forEach((s, i) => section(s, file, i, list(v), where + ", ")); break;
    case "from": case "items": case "only": case "any": case "note": break;
    default: break;
  }
}

/* a whole list, such as projects or photos: every entry, and no two with the same id */
const done = new Set();
function entries(items, type, file, name) {
  const t = T.types[type], seen = {}; if (done.has(file + "#" + name + type) || !t.item) return; done.add(file + "#" + name + type);
  if (!Array.isArray(items)) return fix(file, name, "this should be a list in [ ] brackets.");
  items.forEach((x, i) => {
    if (typeof x === "string" && t.plain) return words(x, file, `${name} ${i + 1}`);
    const where = `${name}, ${label(x || {}, i)}`;
    if (type === "gallery") { if (has(x && x.src)) { image(x, file, where); if (has(x.date)) value(x.date, "date", file, where, "date"); } }
    else entry(x, t.item, file, where, type);
    const id = x && (x.slug || x.id); if (has(id)) { if (seen[id]) fix(file, where, `two entries share the ${x.slug ? "slug" : "id"} "${id}". Each needs its own.`); seen[id] = 1; }
    if (x && x.draft) draft(file, name, x.title || x.platform || `entry ${i + 1}`);
  });
}
function section(s, file, i, all, before = "") {
  if (!s || typeof s !== "object") return fix(file, `${before}section ${i + 1}`, "this section should be in { } brackets.");
  const where = before + "section " + (has(s.title) ? `"${s.title}"` : has(s.id) ? `"${s.id}"` : i + 1), t = T.types[s.type], types = Object.keys(T.types);
  if (!has(s.type)) return fix(file, where, 'it has no "type", so it is hidden. Types: ' + types.join(", ") + ".");
  if (!t) return fix(file, where, `there is no section type called "${s.type}", so it is hidden.${maybe(s.type, types) || " Types: " + types.join(", ") + "."}`);
  if (has(s.layout) && !t.layouts[s.layout]) fix(file, where, `"${s.type}" has no layout called "${s.layout}". Choose from: ${Object.keys(t.layouts).join(", ")}.`);
  if (has(s.look) && !T.looks[s.look]) fix(file, where, `there is no look called "${s.look}". Choose from: ${Object.keys(T.looks).join(", ")}.`);
  if (has(s.voice) && !T.voices[s.voice]) fix(file, where, `there is no voice called "${s.voice}". Choose from: ${Object.keys(T.voices).join(", ")}.`);
  if (!has(s.id)) look(file, where, 'give it an "id", so links can point to it.'); else if (all.filter((x) => x && x.id === s.id).length > 1) fix(file, where, `two sections on this page share the id "${s.id}".`);
  const keys = [...Object.keys(T.every), ...Object.keys(t.fields)].map((k) => k.replace("!", ""));
  for (const k of Object.keys(s)) if (!keys.includes(k)) look(file, where, `a ${s.type} section does not use "${k}", so it does nothing.` + maybe(k, keys));
  for (const k of [...Object.keys(T.every), ...Object.keys(t.fields)]) { const n = k.replace("!", ""); if (has(s[n]) && !["type", "layout", "look", "voice"].includes(n)) value(s[n], T.every[k] || t.fields[k], file, where, n); }
  list(s.links).forEach((l) => { if (l && has(l.label) && !has(l.url)) look(file, where, `the button "${l.label}" has no address, so it is hidden.`); });
  const from = s.items || s.images ? null : s.from || t.from;
  if (from) {
    const [a, b] = String(from).includes("#") ? String(from).split("#") : ["", from], f = a || file.slice(8), d = f === "site-settings.json" ? site : data[f];
    if (!d || !(b in d)) fix(file, where, `it takes its content from "${from}", which does not exist.`); else entries(d[b], s.type, "content/" + f, b);
    (used[f] = used[f] || new Set()).add(b);
  } else if (s.items) entries(s.items, s.type, file, where);
  if (s.draft) draft(file, "sections", s.title || s.id);
  if (s.type === "support" && s.checked && Date.now() - new Date(s.checked) > 180 * 864e5) look(file, where, `the crisis lines were last checked on ${s.checked}. Please check that every number and link still works, then update "checked".`);
}

/* an article or long text */
function markdown(f) {
  if (done.has(f)) return; done.add(f); const t = read(f);
  if (!t.trim()) return fix(f, "", "this file is empty, so the article is hidden.");
  if (unfinished.test(t)) look(f, "", `this reads like unfinished text: "${t.match(unfinished)[0]}"`);
  for (const m of t.replace(/```[\s\S]*?```/g, "").matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)/g)) { if (m[1]) image({ src: m[3], alt: m[2] }, f, "picture"); else link(m[3], f, "link"); }
}

/* ------------------------------------------------------------------ checking everything */
const used = {};
{
  const f = "content/site-settings.json", seen = {};
  if (has(site.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.email)) fix(f, "email", `"${site.email}" is not an email address.`);
  pages.forEach((p, i) => {
    const where = "pages, " + label(p, i); if (seen[p.id]) fix(f, where, `two pages share the id "${p.id}".`); seen[p.id] = 1;
    if (!/^https?:/.test(p.file || "") && !files.has(p.file)) fix(f, where, `${p.file} does not exist. ${missing(String(p.file))}`);
    image({ src: p.image, alt: "x" }, f, where); for (const k of ["next", "under"]) if (has(p[k]) && !pages.some((x) => x.id === p[k])) fix(f, where, `"${k}" points to "${p[k]}", which is not a page.`);
    if (!has(p.menu)) fix(f, where, 'it needs "menu": the word shown in the menu.');
  });
}
for (const [name, d] of Object.entries(data)) {
  const f = "content/" + name;
  if (!has(d.seo && d.seo.title)) fix(f, "seo", "the page has no title for the browser tab and search results."); if (!has(d.seo && d.seo.description)) look(f, "seo", "the page has no description for search results.");
  const o = d.opening || {}; if (!has(o.title)) fix(f, "opening", "the page has no heading.");
  for (const k of Object.keys(o)) { if (k === "links") { value(o[k], [{ "label!": "line", "url!": "url" }], f, "opening"); continue; } if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) image(o[k], f, "opening, " + k, { art: k === "second" }); else words(o[k], f, "opening"); }
  if (!Array.isArray(d.sections)) fix(f, "", 'this file needs a "sections" list.'); list(d.sections).forEach((s, i, all) => section(s, f, i, all));
  const p = pages.find((x) => x.content === name);
  const all = T.sections(name, WITH); for (const [i, r] of T.sections(name, C).entries()) if (!r.html && !all[i].html && r.s && T.types[r.s.type]) empty(f, r.s.title || r.s.id || r.s.type, r.why);
  for (const s of list(d.sections)) for (const l of [].concat(s && s.links || [], s && s.type === "links" ? s.items || [] : [])) if (l && has(l.url) && !T.dest(l.url, C.at(name)) && T.dest(l.url, WITH.at(name))) (report.waiting = report.waiting || new Set()).add(`${l.label || l.title} (${p ? p.menu : name})`);
}
for (const [name, d] of Object.entries(data)) for (const k of Object.keys(d)) if (!["seo", "opening", "sections", "categories", "note", "used"].includes(k) && !(used[name] && used[name].has(k))) look("content/" + name, k, "nothing on the site shows this list. Add a section that takes its content \"from\" it, or remove it.");
{
  const b = data["blog/index.json"] || {}, f = "content/blog/index.json", listed = new Set();
  list(b.articles).forEach((a, i) => {
    const where = "articles, " + label(a, i), file = "content/" + T.articleFile(a); listed.add(file); if (!has(a.slug)) return;
    if (!files.has(file)) fix(f, where, `the article itself, ${file}, does not exist, so it is hidden. ${missing(file)}`); else markdown(file);
    if (has(a.category) && !list(b.categories).includes(a.category)) look(f, where, `the category "${a.category}" is not in the "categories" list.` + maybe(a.category, list(b.categories)));
  });
  for (const x of files) if (/^content\/blog\/.*\.md$/.test(x) && !listed.has(x)) look(x, "", "this article is not in the list in content/blog/index.json, so nobody can find it.");
  const m = data["memories.json"] || {}; list(m.photos).forEach((x, i) => { if (has(x.category) && !list(m.categories).includes(x.category)) look("content/memories.json", "photos, entry " + (i + 1), `the category "${x.category}" is not in the "categories" list.` + maybe(x.category, list(m.categories))); });
}
for (const f of files) if (/^content\/.*\.json$/.test(f) && f !== "content/generated.json" && f !== "content/site-settings.json" && !data[f.slice(8)] && !report.fix.some((r) => r.file === f)) look(f, "", "no page uses this file.");
/* links and files written into the .html files themselves */
for (const f of files) if (/^[^/]+\.html$/.test(f)) {
  const h = read(f).replace(/<!-- (menu|footer) -->[\s\S]*?<!-- \/\1 -->/g, ""), id = (h.match(/<body data-page="([^"]+)"/) || [])[1];
  for (const m of h.matchAll(/<(?:a|link|script|img)\b[^>]*?\s(?:href|src)="([^"#?]+)[^"]*"/g)) if (!/^[a-z]+:/i.test(m[1]) && !files.has(m[1])) fix(f, "", `${m[1]} does not exist. ${missing(m[1])}`);
  if (id && !["404", "article", "project"].includes(id) && !C.page(id)) look(f, "", `its data-page is "${id}", but content/site-settings.json has no page with that id.`);
}
/* things that would be better with a little more */
const bare = {};
for (const [type, name, key] of [["projects", "projects.json", "projects"]]) for (const p of list((data[name] || {})[key])) if (!p.hidden) for (const w of T.types[type].wants) if (!has(p[w])) (bare[w] = bare[w] || []).push(p.title);
if (bare.description) look("content/projects.json", "projects", `${bare.description.length} of ${data["projects.json"].projects.length} have an empty description: ${bare.description.join(", ")}.`);
if (bare.status) look("content/projects.json", "projects", `${bare.status.length} of ${data["projects.json"].projects.length} have no status (idea, building, testing or released), so no progress is shown.`);

/* ------------------------------------------------------------------ refreshing what the pages need */
const changed = [], put = (f, text) => { if (files.has(f) && read(f) === text) return; changed.push(f); if (!LOOK_ONLY) fs.writeFileSync(at(f), text); };
const broken = report.fix.some((r) => /\.json$/.test(r.file) && /^(line \d+|)$/.test(r.where));
if (!broken) {
  const rows = (o) => Object.keys(o).sort().map((k) => "    " + JSON.stringify(k) + ": " + JSON.stringify(o[k])).join(",\n");
  put("content/generated.json", `{\n  "note": "Made by tools/check.js. Do not edit: run the check again instead.",\n  "images": {\n${rows(made.images)}\n  },\n  "files": {\n${rows(made.files)}\n  },\n  "minutes": {\n${rows(made.minutes)}\n  }\n}\n`);
  const base = String(site.address || "").replace(/\/?$/, "/"), move = (t, was) => (was && was !== base && /^https?:/.test(base) ? t.split(was).join(base) : t);      /* if the address of the site ever changes */
  const mark = (f) => crypto.createHash("sha256").update(read(f)).digest("hex").slice(0, 8), esc = T.esc;
  for (const f of files) if (/^([^/]+|tools\/samples)\.html$/.test(f)) {
    let h = read(f); h = move(h, (h.match(/og:image" content="([^"]+)assets\/img\/share\.jpg"/) || [])[1]); const body = h.match(/<body data-page="([^"]+)"(?: data-files="[^"]*")?(?: data-under="([^"]+)")?/); if (!body) continue;
    const p = C.page(body[1]), d = p && data[p.content], o = (d && d.opening) || {}, c = C.at(p ? p.content : ""), between = (n, t) => { h = h.replace(new RegExp(`(<!-- ${n} -->)[\\s\\S]*?(<!-- /${n} -->)`), (_, a, z) => `${a}\n        ${t}\n        ${z}`); };
    h = h.replace(/(<body data-page="[^"]+")(?: data-files="[^"]*")?/, (_, a) => `${a} data-files="${[...new Set(pages.map((x) => x.content).filter(Boolean))].join(" ")}"`);
    between("menu", T.menu(C, p ? p.id : body[2] || "")); between("footer", T.footer(C));
    h = h.replace(/((?:href|src)=")(assets\/(?:css|js)\/[\w./-]+\.(?:css|js))(?:\?v=[\w]*)?"/g, (m, a, x) => (files.has(x) ? `${a}${x}?v=${mark(x)}"` : m));
    if (d) {
      const title = p.id === "home" ? d.seo.title : `${d.seo.title} | ${site.name}`, set = (re, t) => { h = h.replace(re, (_, a, z) => a + esc(t) + z); };
      set(/(<title>)[^<]*(<\/title>)/, title); set(/(<meta property="og:title" content=")[^"]*(")/, title); set(/(<meta name="description" content=")[^"]*(")/, d.seo.description || ""); set(/(<meta property="og:description" content=")[^"]*(")/, d.seo.description || "");
      h = h.replace(/<(h1|h2|p|span|div)([^>]*\sdata-text="([\w-]+)"[^>]*)>[\s\S]*?<\/\1>/g, (_, tag, at2, k) => `<${tag}${at2}>${has(o[k]) ? T.openingWords(k, o[k], c) : ""}</${tag}>`);
      h = h.replace(/<div([^>]*\sdata-links="([\w-]+)"[^>]*)>[\s\S]*?<\/div>/g, (_, at2, k) => `<div${at2}>${T.actions(o[k], c)}</div>`);
      h = h.replace(/<figure([^>]*\sdata-picture="([\w-]+)"[^>]*)>[\s\S]*?<\/figure>/g, (_, at2, k) => `<figure${at2}>${T.img(o[k], c, { eager: true, sizes: (at2.match(/data-sizes="([^"]*)"/) || [])[1] })}</figure>`);
    }
    put(f, h);
  }
  if (files.has("robots.txt")) put("robots.txt", move(read("robots.txt"), (read("robots.txt").match(/Sitemap:\s*(\S+)sitemap\.xml/) || [])[1]));
  const urls = pages.filter((p) => p.content && files.has(p.file) && C.open(p.id)).map((p) => (p.id === "home" ? "" : p.file)).concat(list((data["projects.json"] || {}).projects).filter((p) => has(p.title) && !p.hidden && !p.draft).map((p) => "project.html?id=" + p.id), T.articles(C).map((a) => "article.html?post=" + a.slug));
  put("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => `  <url><loc>${esc(base + u)}</loc></url>\n`).join("") + "</urlset>\n");
}

/* ------------------------------------------------------------------ telling you about it */
const paint = process.stdout.isTTY && !process.env.NO_COLOR ? (n, t) => `\x1b[${n}m${t}\x1b[0m` : (n, t) => t, out = [];
const short = (f) => f.replace(/^content\//, "");
function part(title, colour, rows) { out.push("", paint(colour, title)); let last = ""; for (const r of rows) { if (r.file !== last) out.push("  " + paint(1, r.file)); last = r.file; out.push(`    ${r.where ? r.where + ": " : ""}${r.text}`); } }
out.push("", paint(1, "THE LEGEND WITHIN, content check"));
if (args.includes("--questions")) {
  out.push("", "Still empty. Each of these stays hidden until it is filled in.");
  const ask = (x, where) => { if (!x || typeof x !== "object") return; if (has(x.prompt) && !["text", "points", "value", "items", "songs", "quote", "images"].some((k) => has(x[k]))) out.push(`    ${where}: ${x.prompt}`); };
  for (const [name, d] of Object.entries(data)) { const n = out.length; list(d.sections).forEach((s) => { const key = s.from && !String(s.from).includes("#") ? d[s.from] : null; if (!key || !list(key).some(has)) ask(s, s.title || s.id); else if (s.type === "moods" && !key.some((m) => has(m.songs))) ask(s, s.title || s.id); }); for (const k of Object.keys(d)) if (Array.isArray(d[k]) && k !== "sections") d[k].forEach((x) => ask(x, `${k}, ${x.title || x.label}`)); if (name === "projects.json") list(d.projects).filter((p) => !has(p.description) || !has(p.status)).forEach((p) => out.push(`    projects, ${p.title}: ${[!has(p.description) && "What is it, in a sentence or two? Why did you start it?", !has(p.status) && "What stage is it honestly at: idea, building, testing or released?"].filter(Boolean).join(" ")}`)); if (name === "memories.json" && !list(d.photos).length) out.push("    photos: Photographs you are happy to make public, with a few words about what each one shows."); if (out.length > n) out.splice(n, 0, "  " + paint(1, "content/" + name)); }
  const links = list(site.social).filter((x) => !has(x.url)).map((x) => x.platform); if (links.length) out.push("  " + paint(1, "content/site-settings.json"), `    social: The web address of each of these: ${links.join(", ")}.`);
  console.log(out.join("\n") + "\n"); process.exit(0);
}
if (report.fix.length) part(`TO FIX (${report.fix.length})`, "1;31", report.fix.sort((a, b) => a.file.localeCompare(b.file)));
if (report.look.length) part(`WORTH A LOOK (${report.look.length})`, "1;33", report.look.sort((a, b) => a.file.localeCompare(b.file)));
const group = (rows, show) => { const g = {}; rows.forEach((r) => (g[r.file] = g[r.file] || []).push(show(r))); return Object.entries(g).map(([f, v]) => `  ${short(f).padEnd(22)} ${[...new Set(v)].join("; ")}`); };
if (report.draft.length) out.push("", paint("1;36", `DRAFTS WAITING FOR CHRIS (${report.draft.length}), hidden from visitors`), ...group(report.draft, (r) => r.text), '  To publish one, remove its "draft": true line. To read them first, add ?preview to the page\'s address.');
if (report.empty.length) out.push("", paint("1;36", `SECTIONS WITH NOTHING IN THEM (${report.empty.length}), hidden from visitors`), ...group(report.empty, (r) => `${r.where} (${r.text})`), "  For a question to ask Chris about each, run: node tools/check.js --questions");
const shut = pages.filter((p) => p.content && !C.open(p.id)).map((p) => p.menu);
if (shut.length) out.push("", paint("1;36", `PAGES NOT IN THE MENU (${shut.length})`), `  ${shut.join(", ")}. Nothing is published on them yet. Each comes back by itself as soon as something is.`);
out.push("", report.fix.length ? paint("1;31", `${report.fix.length} to fix.`) : paint("1;32", "Nothing is broken."), broken ? "The pages were not refreshed. Fix the files above first." : changed.length ? (LOOK_ONLY ? "Out of date: " : "Refreshed: ") + (changed.length > 6 ? changed.slice(0, 5).join(", ") + ` and ${changed.length - 5} more` : changed.join(", ")) + "." : "Everything is up to date.", "");
console.log(out.join("\n")); process.exit(report.fix.length ? 1 : 0);
