# The Legend Within

The personal website and blog of Chris Legend of Shadows.
Plain HTML, CSS and JavaScript. No server, no database, no accounts, no build step.

## Put it online with GitHub Pages

1. The site lives in the public repository `legend200711/Legend-with-in`.
2. Choose **Add file > Upload files** and upload everything in this folder, keeping the folders as they are. `index.html` must sit at the top level. Include the file named `.nojekyll`; without it, blog posts may not load. Phones and Macs often hide files that start with a dot. If you cannot see it, choose **Add file > Create new file**, type `.nojekyll` as the name, and save it empty.
3. Open **Settings > Pages**. Under **Branch**, choose `main` and `/ (root)`, then **Save**.
4. After a minute or two the site is at `https://legend200711.github.io/Legend-with-in/`.
5. That address is already set in every `.html` file, `sitemap.xml` and `robots.txt`, because search engines and link previews use it. If the repository is ever renamed, replace it everywhere. On a computer, press `.` on your repository page to open an editor with find-and-replace across all files.

Opening `index.html` by double-clicking will not work, because browsers block pages from reading files that way. To test on a computer, run `python3 -m http.server` in this folder and open `http://localhost:8000`.

## Edit the site

Everything you change lives in `content`. On GitHub, open a file, tap the pencil, edit, and choose **Commit changes**.

| To change | Edit |
| --- | --- |
| Email address, portrait, hero artwork, preview mode | `content/site.json` |
| Biography chapters and life timeline | `content/biography.json` |
| Mental health chapters | `content/mental-health.json` |
| Letters from the Shadows | `content/letters.json` |
| A Song for the Moment, featured music | `content/songs.json` |
| Crisis lines | `content/support.json` |
| Projects | `content/projects.json` |
| Hobbies and Currently into | `content/hobbies.json` |
| What I offer | `content/offers.json` |
| Photographs | `content/gallery.json` |
| Accomplishments and goals | `content/achievements.json` |
| Social links, Green Heart Family | `content/social-links.json` |
| Blog list / blog articles | `content/blog-posts.json` / `content/posts/` |

Rules for these files: keep the quote marks, put a comma between items and none after the last one. To use a quote mark inside text, write `\"`. If something breaks, the page names the file and the mistake. Text in `"body"` is a list, one entry per paragraph:

    "body": ["First paragraph.", "Second paragraph."]

## Preview mode, and going live

While `"previewMode": true` is set in `content/site.json`, the site shows:

- notes marked **Chris to add**, with a dashed green line, for things only you can write
- **Draft for Chris to approve** labels, on words written for you

When you have read and approved a draft, delete its `"draft": true,` line. When you are ready for visitors, set `"previewMode": false`. The notes disappear, unfinished chapters are left out, and any draft you have not approved is hidden, articles included.

Share the address widely only after you have done this.

## Publish a blog article

1. Create `content/posts/my-article-name.md`. Use lowercase letters and dashes.
2. Write it. `## Heading`, `**bold**`, `*italic*`, `- list item`, `> quote`, `[link](https://example.com)` and `![description](assets/img/photo.jpg)` all work. Leave an empty line between paragraphs.
3. Add an entry to the `posts` list in `content/blog-posts.json`:

       {
         "slug": "my-article-name",
         "title": "My article name",
         "date": "2027-01-15",
         "category": "Personal Thoughts",
         "summary": "One sentence about it.",
         "tags": ["music"],
         "image": "",
         "imageAlt": ""
       },

Leave `image` empty and the article gets one of the site's scenes as its cover. `slug` must match the file name without `.md`, and `category` must match one in the `categories` list. Reading time, search, filters, related articles and previous/next links are worked out for you. Optionally add the new address to `sitemap.xml`.

When an article link is shared on social media, the preview card shows the site's general title and picture, because those services do not run JavaScript. The link itself opens the right article.

## Add photographs

Put pictures in `assets/img/photos`. Make them about 1600 pixels wide and under 400 KB so pages stay fast. Then in `content/gallery.json`:

    { "src": "assets/img/photos/studio-night.jpg", "alt": "A microphone in a dark studio", "caption": "Late night in the studio", "date": "2026-11-02", "category": "Studio" },

`alt` describes the picture for people who cannot see it. Photographs often carry hidden location data, so remove it first, and ask before posting other people.

Portrait: set `"portrait"` in `content/site.json`. `"heroArtwork"` puts your own character on the homepage cover in place of the hooded figure. Use a tall PNG or WebP with a transparent background, about 900 pixels high.

## Add music

In `content/songs.json` give a song a `title`, an optional `note`, and links. For playback on the site, put an mp3 you own the rights to in `assets/audio` and set `"audio": "assets/audio/song.mp3"`. A play button appears.

## Crisis lines

Details in `content/support.json` were checked on 17 December 2026. Check them again every few months.

## Add a page later, such as live chat

Copy `contact.html`, rename it, and replace what is inside `<main>`. Then list it in `content/site.json`:

    "extraPages": [{ "title": "Live chat", "url": "chat.html" }]

It appears in the menu and footer of every page. A chat service would live in that one page, separate from the rest.

## The artwork

The scenes on this site were made for it as 3D digital artwork. They are not photographs, and the footer says so. They live in `assets/img/art`. Most come in two sizes: `name.webp` for large screens and `name-800.webp` for small ones. To swap one, replace **both** files and keep their names.

| File | Where it appears |
| --- | --- |
| `home-storm-dark`, `home-storm-lit`, `home-storm-figure` | Homepage cover, wide screens. Lightning fades from the dark version to the lit one. The figure is a cut-out that stands in front of the title. |
| `home-storm-tall-...` | The same cover for phones and upright tablets |
| `home-storm-empty-...` | The cover without the hooded figure, used when you set `"heroArtwork"` |
| `about-doorway` | About, and the homepage until you add a portrait |
| `light-dock` | Mental health, homepage, Green Heart Family |
| `letters-desk`, `figure-lantern` | Letters, and the figure on the Songs page |
| `lab-hall`, `project-...` | Projects. Each project's `"art"` in `content/projects.json` |
| `hobby-...` | Hobbies, What I offer, Songs |
| `story-...` | Blog covers. Each article's `"art"` in `content/blog-posts.json` |
| `memories-darkroom`, `legacy-stairs`, `community-table`, `contact-booth` | Memories, Achievements, Community, Contact |

Projects, hobbies, offers and articles each have an `"image"` and an `"art"` setting. Fill in `"image"` with a real picture or screenshot and it takes the place of the artwork.

## What is where

- `*.html`: one file per page. `project.html` shows any project, `article.html` shows any blog article, `404.html` is the lost page
- `assets/css/site.css`: the shared design system, with colours, type sizes and spacing at the top
- `assets/css/` (the other files): one stylesheet per page, which gives that page its own layout
- `assets/js/storm.js`: lightning, rain and the changing sky
- `assets/js/app.js`: loads content, menus, gallery, blog, music player
- `assets/img/photos`, `assets/img/projects`: for your own photographs and screenshots
- `assets/fonts`: Grenze Gotisch, Newsreader, Hanken Grotesk and Saira, under the SIL Open Font License

| Page | Stylesheet |
| --- | --- |
| Home | `home.css` |
| About | `about.css` |
| Mental health | `light.css` |
| Letters, Songs | `letters.css`, `songs.css` |
| Projects, one project | `lab.css`, `case.css` |
| Hobbies | `hobbies.css` |
| What I offer | `offer.css` |
| Blog, one article | `blog.css`, `article.css` |
| Memories | `vault.css` |
| Achievements | `legacy.css` |
| Community | `community.css` |
| Contact | `contact.css` |
| Page not found | `lost.css` |

If you edit a stylesheet or script, raise the number after `?v=` in every `.html` file. Browsers keep old copies otherwise.

The site stores one thing in a visitor's browser: whether they turned the storm effects off. Preview mode also remembers if you hid its note.
