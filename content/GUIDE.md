# Content guide

Examples to copy. The words in them are samples: replace all of them. Only the settings marked "needed" by `node tools/check.js --types` have to be there. Leave out anything you do not use.

Run `node tools/check.js` after every change.

## How the files are written

- Quote marks around every name and every piece of text, a comma between entries, none after the last one. Inside text, write a quote mark as `\"`.
- `"text"` is one paragraph or a list of paragraphs: `["First.", "Second."]`.
- `**bold**`, `*italic*` and `[a link](contact.html)` work in any paragraph.
- Links to this site use the file name only: `about.html`, `about.html#timeline`, `project.html?id=ulas`, `article.html?post=my-article`.
- `"id"` is lowercase letters, numbers and dashes. It becomes the address of that section: `about.html#music-journey`.

## A picture

```json image
{ "src": "assets/img/photos/studio.jpg", "alt": "A microphone in a dark studio", "caption": "Late night in the studio", "credit": "Name of the photographer", "focus": "50% 20%" }
```

`src` and `alt` are needed. `alt` says what the picture shows, for people who cannot see it. `focus` says which part to keep in view when the picture is cropped: across, then down. Sizes are worked out by the check. About 2000 pixels wide and under 600 KB is right for a photograph. File names are case-sensitive.

## Entries

### A project: `projects.json`, in `projects`

```json projects.json#projects
{
  "id": "my-new-project",
  "title": "My New Project",
  "status": "In development",
  "description": "What it is, in a sentence or two.",
  "purpose": "Why it exists.",
  "technologies": ["JavaScript", "Python"],
  "goals": "Where it is going next.",
  "progress": [{ "when": "March 2027", "title": "First working version", "text": "What changed." }],
  "image": { "src": "", "alt": "" },
  "screenshots": [],
  "links": [{ "label": "Visit the project", "url": "https://example.com" }]
}
```

For a website Chris built, add `"kind": "Website"` and `"features": ["One thing it does", "Another"]`, and put a screenshot in `assets/img/projects/`. It then appears in the portfolio on the Website building page and the homepage. `"kind"` on a projects section shows only projects of that kind.

It gets its own page at `project.html?id=my-new-project`. Without a picture, its first letters are set large on a blue plate. The progress bar reads the status: idea, building, testing or released. `"featured": true` gives it the whole screen at the top of the Projects page. `"video"` and `"sections"` add a video and any other sections to its page, such as a case study.

### A blog article: a text file, and an entry in `blog/index.json`, in `articles`

Write `content/blog/my-article-name.md`:

```
The first paragraph.

## A heading

More words, with **bold**, *italic* and [links](https://example.com).

- A list
- Of things

> A quote that stands out

![What the picture shows](assets/img/photos/photo.jpg "An optional caption")

https://www.youtube.com/watch?v=aqz-KE-bpKQ
```

A video or song address alone on its line becomes a player. Then add the entry:

```json blog/index.json#articles
{
  "slug": "my-article-name",
  "title": "My article name",
  "date": "2026-12-01",
  "category": "Personal Thoughts",
  "summary": "One sentence that makes someone want to read it.",
  "tags": ["music"],
  "image": { "src": "", "alt": "" }
}
```

`slug` is the file name without `.md`. Order, reading time, search, categories, related articles and previous and next links are worked out. Without a picture it gets one of the site's scenes as its cover.

### Photographs: `memories.json`, in `photos`

```json memories.json#photos
{ "src": "assets/img/photos/studio.jpg", "alt": "A microphone in a dark studio", "caption": "Late night in the studio", "date": "2026-11-02", "category": "Studio" }
```

A category appears as a filter once a photograph uses it. For a new one, add its name to `categories` as well.

### An accomplishment or a goal: `achievements.json`, in `accomplishments` or `goals`

```json achievements.json#accomplishments
{ "when": "March 2027", "title": "What happened", "text": ["Why it matters, in a sentence or two."], "links": [{ "label": "Hear it", "url": "https://example.com" }] }
```

### A number: `achievements.json`, in `numbers`

```json achievements.json#numbers
{ "number": "10,000", "label": "streams on Spotify", "note": "Reached in March 2027" }
```

### A moment in life: `about.json`, in `timeline`

```json about.json#timeline
{ "when": "2019", "title": "What happened", "text": ["What it meant."] }
```

### A chapter of the biography: `about.json`, in `chapters`

```json about.json#chapters
{ "id": "first-studio", "title": "My first studio", "text": ["First paragraph.", "Second paragraph."], "images": [] }
```

### A service: `services.json`, in `services`

```json services.json#services
{ "id": "mixing", "title": "Mixing", "description": "What it is, in a sentence.", "help": ["One thing it helps with", "Another"], "experience": "What you have really done in this area.", "projects": ["ulas"], "reason": "creative", "image": { "src": "", "alt": "" } }
```

`projects` are project ids, shown as examples. `reason` is where "Ask about this" leads: an id from `reasons` in `contact.json`.

### A reason to email: `contact.json`, in `reasons`

```json contact.json#reasons
{ "id": "music", "title": "Music collaboration", "text": "A line about it.", "subject": "Music collaboration", "body": ["Hi Chris,", "A prompt for the visitor:"], "button": "Email me about music" }
```

`body` pre-fills the email. Elsewhere, a button can email Chris with `"url": "mailto:?subject=Hello"`: the address comes from `site-settings.json`.

### A social link: `site-settings.json`, in `social`

```json site-settings.json#social
{ "platform": "Instagram", "group": "social", "url": "https://www.instagram.com/example", "handle": "@example" }
```

`group` is `social`, `music` or `community`. It appears on the Community and Contact pages.

### A letter: `letters.json`, in `letters`

```json letters.json#letters
{ "title": "To the one who needs it", "text": ["First paragraph.", "Second paragraph."], "signature": "Chris" }
```

### A song: `songs.json`, in `featured`, or in `songs` under one of the `moods`

```json songs.json#featured
{ "title": "Song title", "note": "A line about it", "links": [{ "label": "Spotify", "url": "https://open.spotify.com/track/example" }] }
```

`"audio": "assets/audio/song.mp3"` adds a play button, for a song Chris owns the rights to. `"player"` with a Spotify, Apple Music or SoundCloud address puts that player on the page.

### A hobby: `hobbies.json`, in `hobbies`

```json hobbies.json#hobbies
{ "title": "Drawing", "text": "A sentence or two about it.", "image": { "src": "", "alt": "" }, "art": { "src": "assets/img/art/hobby-books.webp", "alt": "" } }
```

`art` is one of the site's own pictures, shown until there is a real `image`.

## Sections

Each of these goes in a page's `sections` list. `node tools/check.js --types` lists every layout and setting. `tools/samples.html` shows them.

### Words

```json section
{ "id": "my-words", "type": "text", "layout": "split", "title": "A heading", "text": ["A paragraph.", "Another."], "points": ["A point", "Another"], "links": [{ "label": "Read more", "url": "blog.html" }] }
```

Layouts: `split`, `column`, `minimal`, `statement`.

### A longer piece, with its own headings

```json section
{ "id": "my-essay", "type": "rich-text", "layout": "split", "title": "A heading", "markdown": ["The first paragraph.", "## A smaller heading", "More words."] }
```

For something long, keep the words in a file such as `content/about/my-essay.md` and use `"file": "about/my-essay.md"` instead of `markdown`.

### A picture with words

```json section
{ "id": "my-picture", "type": "image-text", "layout": "overlap", "title": "A heading", "text": ["A paragraph."], "image": { "src": "assets/img/photos/photo.jpg", "alt": "What it shows" } }
```

Layouts: `split` (editorial), `cinematic` (fills the screen), `overlap`, `portrait`. `"side": "right"` fixes which side the picture is on. If the picture is missing, the words stay and close up.

### One full-width picture

```json section
{ "id": "my-view", "type": "image", "layout": "wide", "image": { "src": "assets/img/photos/photo.jpg", "alt": "What it shows", "caption": "A caption" } }
```

Layouts: `wide`, `inset`, `full`.

### A gallery

```json section
{ "id": "my-gallery", "type": "gallery", "layout": "mosaic", "title": "A heading", "images": [{ "src": "assets/img/photos/photo.jpg", "alt": "What it shows" }, { "src": "assets/img/photos/studio.jpg", "alt": "What it shows" }] }
```

Layouts: `wall`, `masonry`, `mosaic` (asymmetric), `strip` (slides sideways). To show photographs from Memories instead, leave out `images` and use `"categories": ["Studio"]` and `"limit": 6`.

### A video

```json section
{ "id": "my-video", "type": "video", "layout": "wide", "title": "A heading", "text": "A sentence.", "video": { "url": "https://www.youtube.com/watch?v=aqz-KE-bpKQ", "title": "What the video is", "image": { "src": "assets/img/photos/photo.jpg", "alt": "" } } }
```

Works with YouTube, TikTok, Vimeo, Twitch, or your own `assets/video/clip.mp4`. `image` is what shows before play is pressed.

### Music

```json section
{ "id": "my-music", "type": "music", "layout": "records", "title": "A heading", "image": { "src": "assets/img/art/hobby-turntable.webp", "alt": "A record player" }, "items": [{ "title": "Song title", "note": "A line about it", "links": [{ "label": "Spotify", "url": "https://open.spotify.com/track/example" }] }] }
```

### Projects

```json section
{ "id": "my-projects", "type": "projects", "layout": "trio", "title": "A heading", "only": ["ulas", "monica-ai", "fallen"] }
```

Layouts: `rooms`, `reel`, `feature` (showcase), `grid`, `trio`. Leave out `only` to show them all, or use `"only": "featured"`.

### A timeline

```json section
{ "id": "my-years", "type": "timeline", "layout": "lights", "title": "A heading", "items": [{ "when": "2020", "title": "One thing", "text": ["What happened."] }, { "when": "2021", "title": "Another", "text": ["What happened."] }] }
```

Layouts: `lights` (horizontal), `spine`, `stairs`, `list`. To use a list that is already on the site, write `"from": "achievements.json#goals"` instead of `items`.

### Numbers

```json section
{ "id": "my-numbers", "type": "stats", "layout": "figures", "title": "A heading", "items": [{ "number": "12", "label": "songs released", "note": "Where the number comes from" }] }
```

### Articles

```json section
{ "id": "my-reading", "type": "articles", "layout": "magazine", "title": "A heading", "category": "Music and Creativity", "limit": 3 }
```

Layouts: `front-page`, `magazine`, `journal`, `pair`, `headlines`.

### A quote

```json section
{ "id": "my-quote", "type": "quote", "layout": "featured", "quote": ["The words."], "by": "Who said it", "background": { "src": "assets/img/art/light-dock.webp", "alt": "Two figures on a dock at night" } }
```

Layouts: `featured`, `portrait` (beside a picture), `voices` (several, in `items`).

### A call to action

```json section
{ "id": "my-ask", "type": "call-to-action", "layout": "band", "title": "A heading", "text": ["A sentence."], "links": [{ "label": "Write to me", "url": "contact.html" }] }
```

Layouts: `plate`, `band`, `quiet`. Hidden if its link leads nowhere.

### Social links

```json section
{ "id": "my-links", "type": "social", "layout": "line", "groups": ["social", "music"] }
```

### Pictures with names

```json section
{ "id": "my-things", "type": "showcase", "layout": "magazine", "title": "A heading", "items": [{ "title": "One", "text": "A sentence.", "image": { "src": "assets/img/photos/photo.jpg", "alt": "What it shows" } }] }
```

Layouts: `magazine`, `rows`, `cards` (a neat grid, for services).

### Others

`list` (short things, enormous or in columns), `facts` (pairs such as "Playing: a game"), `chapters`, `links`, `doors` (pictures that open other pages), `services`, `letters`, `moods`, `support`, `contact`.

## Settings any section can have

| Setting | What it does |
| --- | --- |
| `"look"` | `navy`, `electric`, `ice`, `grid`, `dawn`, `day`. Leave it out for the page's own background |
| `"voice"` | `legend`, `quiet` or `tech` headings. Leave it out to match the page |
| `"background"` | A picture behind the section: `{ "src": "...", "alt": "..." }` |
| `"intro"` | A short line beside the heading, on sections that show a list |
| `"draft": true` | Only seen in the private preview |
| `"hidden": true` | Switched off |
| `"supporting": true` | Does not count as content, so a page with nothing else stays out of the menu |
| `"prompt"` | A note about what belongs here. Never shown |

## A new page

1. Copy `community.html` to `new-page.html`. Change `data-page="community"` to `data-page="new-page"` and the comment near the bottom.
2. Create `content/new-page.json` with `seo`, `opening` and `sections`, like `content/community.json`.
3. Add it to `pages` in `content/site-settings.json`.
4. Give it an opening of its own: copy `assets/css/pages/community.css` to `new-page.css`, point the page at it, and change the design. Every page should look different from the others.
5. Run the check. It fills in the menu, the titles and the sitemap.
