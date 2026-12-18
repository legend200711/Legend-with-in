# The Legend Within

The personal website and blog of Chris Legend of Shadows.
Plain HTML, CSS and JavaScript. No server, no database, no accounts, no build step.

## Add or change something

Open this folder in Claude Code and say what you want, in your own words:

- "Add a new section to my About page explaining my music journey."
- "Add three photographs to my Memories page."
- "Add a new AI project to my Projects page."
- "Add a blog article about my mental health advocacy."
- "Add a new accomplishment to my timeline."
- "What is still missing? Ask me about it one thing at a time."
- "Show me the drafts" or "Publish the letters."

Claude reads `CLAUDE.md`, finds the right file, changes it, checks it and leaves the rest of the site alone.

You can also edit the files yourself. Every word, picture and link is in `content`, one file for each page, and `content/GUIDE.md` has an example of everything.

## What visitors see

Only finished things. If a section, a list, a button or a whole page has nothing in it, it is hidden and the space closes up. Empty pages leave the menu, and come back by themselves when they get their first real content. A picture whose file is missing is hidden too.

**Drafts** are words written for you that you have not approved yet. Only you see them:

- Add `?preview` to any address, for example `letters.html?preview`. It stays on while you look around. **Close preview** turns it off.
- The preview also shows what is hidden, and why.
- To publish a draft, remove its `"draft": true` line, or ask Claude to.

## The check

`node tools/check.js` looks for missing pictures, titles, files and descriptions, links that go nowhere, repeated ids, unknown section types and missing settings. It explains each one in plain words, in the terminal only. It also refreshes the menu, the titles, the sitemap and the picture sizes, so run it after every change. It needs [Node.js](https://nodejs.org) and nothing else.

| Command | What it does |
| --- | --- |
| `node tools/check.js` | Check everything and refresh the pages |
| `node tools/check.js --questions` | List what is still empty, with a question about each |
| `node tools/check.js --types` | List every kind of section, its layouts and its settings |
| `node tools/check.js --clean-photos` | Remove hidden location data from photographs |

`tools/samples.html` shows every section design with its name. It is not linked from the site and search engines are told to skip it.

## Look at it on a computer

Opening `index.html` by double-clicking will not work, because browsers block pages from reading files that way. Run `python3 -m http.server` in this folder and open `http://localhost:8000`.

## Put it online with GitHub Pages

1. In the repository, open **Settings > Pages**. Under **Branch**, choose `main` and `/ (root)`, then **Save**. This only has to be done once.
2. Merge a pull request into `main`. After a minute or two the change is at `https://legend200711.github.io/Legend-with-in/`.

Keep the file named `.nojekyll`. Without it, some files may not load. If the repository is ever renamed, change `address` in `content/site-settings.json` and run the check. It updates the address everywhere else.

When an article link is shared on social media, the preview card shows the site's general title and picture, because those services do not run JavaScript. The link itself opens the right article.

## Photographs and music

Photographs go in `assets/img/photos` and screenshots in `assets/img/projects`. About 2000 pixels wide and under 600 KB is right. Phone photos often contain the exact place they were taken: the check warns you about it. Ask before posting other people.

Songs you own the rights to can play on the site: put the mp3 in `assets/audio`. Videos and songs from YouTube, TikTok, Vimeo, Twitch, Spotify, Apple Music and SoundCloud only load when a visitor presses play.

## Crisis lines

They are in `support` in `content/mental-health.json`, in the top of `mental-health.html`, and in the footer of every page. They were last checked on 17 December 2026. The check reminds you after six months.

## The artwork

The scenes were made for this site as 3D digital artwork. They are not photographs, and the footer says so. They live in `assets/img/art`, most in two sizes: `name.webp` and `name-800.webp`. To swap one, replace both and keep the names.

| File | Where it appears |
| --- | --- |
| `home-storm-dark`, `-lit`, `-figure` | Homepage cover on wide screens. Lightning fades from the dark version to the lit one, and the figure stands in front of the title |
| `home-storm-tall-...` | The same cover for phones and upright tablets |
| `home-storm-empty-...` | The cover without the figure, used when your own character is set in `content/home.json` |
| `about-doorway` | About, and the homepage until you add a portrait |
| `light-dock` | Mental health, homepage, Green Heart Family |
| `letters-desk`, `figure-lantern` | Letters, and the figure on the Songs page |
| `lab-hall`, `project-...` | Projects |
| `hobby-...` | Hobbies, What I offer, Songs |
| `story-...` | Blog covers |
| `memories-darkroom`, `legacy-stairs`, `community-table`, `contact-booth` | Memories, Achievements, Community, Contact |

Projects, hobbies, services and articles have an `image` and an `art` setting. A real `image` takes the place of the artwork.

## What is where

| Place | What is in it |
| --- | --- |
| `content/` | Everything the site says. One file per page, and `blog/` for articles |
| `content/site-settings.json` | Name, email, social links, the menu |
| `content/generated.json` | Picture sizes and reading times. Made by the check: do not edit |
| `*.html` | One file per page. `project.html` shows any project, `article.html` any article, `404.html` is the lost page |
| `assets/js/sections.js` | Every kind of section, and the rules for when it is hidden |
| `assets/js/app.js` | Puts pages together: menu, filters, photo viewer, players |
| `assets/js/storm.js` | Lightning, rain and the sky on the Songs page |
| `assets/css/site.css` | Colours, type, spacing, menu, footer |
| `assets/css/sections.css` | How every kind of section looks |
| `assets/css/pages/` | The opening of each page |
| `tools/` | The check and the section samples |

Fonts are Grenze Gotisch, Newsreader, Hanken Grotesk and Saira, all under the SIL Open Font License. See `assets/fonts/LICENSES.txt`.

The site remembers one thing about a visitor, on their own device only: whether they turned the storm effects off.
