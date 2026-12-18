# The Legend Within: how to work on this site

The personal website and blog of Chris Legend of Shadows. It introduces Chris himself, built on four parts of who he is: **the person** (About), **mental health advocacy**, **his AI-assisted music**, and **website building** (people email him to have a site made). It is not a company site or a social network. Chris edits it by telling you what to add. He often works from a tablet, so do the work yourself and explain it in plain words.

Every word, picture and link lives in `content/`. The pages build themselves from those files. Adding something almost never means touching HTML, CSS or JavaScript.

## For every content request

1. Find the file in the table below. Change that file and nothing else.
2. If there is a picture, put it in `assets/img/photos/` (screenshots go in `assets/img/projects/`).
3. Run `node tools/check.js`. Fix everything under TO FIX. Read WORTH A LOOK.
4. Look at the page: `python3 -m http.server 8000`, then open `http://localhost:8000/about.html`.
5. Commit what you changed together with what the check refreshed (`content/generated.json`, `sitemap.xml`, the `.html` files). Tell Chris what changed and where.

## Which file

| Chris says | Edit | Where in it |
| --- | --- | --- |
| Add a section to a page | that page's file | `sections` |
| Change words at the top of a page | that page's file | `opening` |
| My story, background, family | `content/about.json` | `sections`, or `chapters` for the book |
| A moment in my life | `content/about.json` | `timeline` |
| An accomplishment, a milestone | `content/achievements.json` | `accomplishments` |
| A goal | `content/achievements.json` | `goals` |
| A number (streams, releases) | `content/achievements.json` | `numbers` |
| A project, its status, a screenshot | `content/projects.json` | `projects` |
| A website I built (Website showcase) | `content/services.json` | `websites`: `title`, `text`, `image` (screenshot in `assets/img/projects/`), `links`. Only real sites |
| AI artwork | `content/ai-creativity.json` | `artwork`: `title`, `text`, `image` |
| A creation for the AI & creativity showcase (picture, song or video link) | `content/ai-creativity.json` | `showcase`: `title`, `text`, `image`, `links` |
| A blog article | `content/blog/my-article.md` and `content/blog/index.json` | `articles` |
| Photographs, a photo category | `content/memories.json` | `photos`, `categories` |
| Website-building page words | `content/services.json` | `sections` |
| A service I offer | `content/services.json` | `services` |
| A reason to email me | `content/contact.json` | `reasons` |
| A hobby, what I am into now | `content/hobbies.json` | `hobbies`, `currently` |
| Mental health writing, crisis lines | `content/mental-health.json` | `sections`, `support` |
| A letter | `content/letters.json` | `letters` |
| A song | `content/songs.json` | `featured`, and under one of the `moods` if it fits a feeling |
| An album, EP or single | `content/songs.json` | `releases` |
| A music milestone | `content/songs.json` | `milestones` |
| TikTok, Spotify and other links, my email | `content/site-settings.json` | `social`, `email` |
| The Green Heart Family | `content/community.json` | `sections`, `green-heart-family` |
| My portrait | `content/home.json` | `sections`, `world`, `image` |
| My character on the homepage cover | `content/home.json` | `opening`, `character` (tall, see-through PNG or WebP) |
| Order or names in the menu | `content/site-settings.json` | `pages` |

The page files are `home`, `about`, `mental-health`, `letters`, `songs`, `ai-creativity`, `projects`, `hobbies`, `services`, `blog/index`, `memories`, `achievements`, `community` and `contact`. Four addresses have older names: `offer.html` is Website building (services), `songs.html` is Music, `gallery.html` is memories, `accomplishments.html` is achievements.

`content/GUIDE.md` has an example of every entry and every section to copy from.

## Adding a section

Put an entry in the page's `sections` list, in the place it should appear:

```json
{
  "id": "music-journey",
  "type": "image-text",
  "layout": "split",
  "title": "My music journey",
  "text": ["First paragraph.", "Second paragraph."],
  "image": { "src": "assets/img/photos/studio.jpg", "alt": "Chris at a microphone in a dark studio" }
}
```

- `type` is what it is, `layout` is how it is arranged. Run `node tools/check.js --types` for the full list, and open `tools/samples.html` in a browser to see every one.
- `look` changes its colour treatment, `voice` its heading style, `background` puts a picture behind it. All optional.
- The section takes on the style of the page it is on. You do not need to design anything.
- Choose the layout that suits the content and differs from the sections next to it. Do not use the same layout three times in a row. Keep `electric`, `ice` and `cinematic` for one moment each on a page.

## What hides itself

A section, list entry, button or page with nothing in it is not shown, and the space closes up. So is a picture whose file is missing, and any link that would lead to an empty page. A page comes back to the menu by itself when it gets its first real content.

- Leave fields empty rather than writing "coming soon". Never write placeholder text.
- `"draft": true` on a section or entry keeps it private. Chris reads drafts by adding `?preview` to the page's address.
- `"hidden": true` switches something off without deleting it.
- `"prompt"` is a note about what belongs there. It is never shown. `node tools/check.js --questions` lists them all: use it to interview Chris when he wants to fill in his story.

## Email

Chris's address is `email` in `content/site-settings.json` (Nthntjrn@gmail.com). Never change it unless he asks. In any link, write `mailto:?subject=Website%20Building%20Inquiry` without the address: the site fills it in. Website-building buttons always use the subject `Website Building Inquiry`.

## Rules

- **Never invent anything about Chris**: no experiences, dates, names, numbers, achievements, qualifications or project details. Use only what he tells you. If something is missing, ask, or leave the field empty.
- If you write words in his voice that he has not seen, mark them `"draft": true` and tell him. Remove the mark when he approves them.
- Chris is not a licensed mental health professional, and the site must never suggest he is. Keep the crisis lines. If you change one, check it against the organisation's own website and update `checked`.
- Ask before publishing photographs or names of other people. Phone photos can contain the exact place they were taken: the check warns you, and `node tools/check.js --clean-photos` removes it.
- Never use a stock or generated picture as if it were Chris or his family. The scenes in `assets/img/art` are artwork, and the footer says so.
- Never say a project is released or finished unless Chris says so.
- His music is made with AI-assisted tools. Never describe it as traditionally recorded or performed.
- No server, database, Firebase, Supabase, accounts, registration, login, comments, contact form or tracking. HTML, CSS, plain JavaScript and the files in `content/` only. No frameworks and no build step.
- Do not rewrite or reformat files the request is not about.

## If Chris asks for a change to the design

- Colours, type and spacing: the top of `assets/css/site.css`.
- How a kind of section looks: `assets/css/sections.css`. Check it in `tools/samples.html`, which also has links to see it in the other two page styles.
- The opening of one page: `assets/css/pages/`.
- A new kind of section: add it to `assets/js/sections.js` by copying the closest one, style it in `sections.css`, and add it to `tools/samples.json`.
- Green is the lantern. It marks what is selected, where you are, and ways to reach help. Do not use it for decoration.
- Each page has its own look. Keep it that way.
- Look at the result at 390, 800 and 1440 pixels wide.

## The app

The site installs as an app on phones and computers (`manifest.webmanifest`, `sw.js`, icons in `assets/img/icon-*.png`). Pages and `content/` always load fresh when there is a connection, and pages already visited open offline. Changing words or pictures needs nothing here. A new page copied from `community.html` already has the app's tags in its `<head>`.

## Putting it online

GitHub Pages publishes the `main` branch. Work on a branch, open a pull request, and let Chris merge it.
