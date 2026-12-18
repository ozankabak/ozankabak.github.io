# ozankabak.github.io

Personal homepage and blog, built with [Jekyll](https://jekyllrb.com/) and published by GitHub Pages at <https://ozan.page>. It uses no theme gem. Every push to `master` runs a GitHub Actions workflow that builds the site with Jekyll 4 and deploys it.

## What's where

| Path | What it is |
|------|------------|
| `_config.yml` | Name, social links, languages and build settings. |
| `index.html` | Home page: introduction plus the most recent posts (`_includes/home.html`). |
| `about.md` | About page, plain Markdown. |
| `blog/index.html` | All posts, grouped by year (`_includes/blog.html`). |
| `tr/` | The Turkish site: the same pages at the same paths, and Turkish posts in `tr/_posts/` (see ["Translations"](#translations)). |
| `_posts/` | Blog posts, one Markdown file each (see ["Writing posts"](#writing-posts)). Turkish versions go in `tr/_posts/` (see ["Translations"](#translations)). |
| `_data/i18n.yml` | Text for each language: navigation, the home page intro, the AI note, dates, "min read" and so on. |
| `_plugins/translations.rb` | Pairs each post and page with its translation for the EN/TR switch and hreflang links, marks which version of a post is the original, and builds each language's list of posts. |
| `_layouts/`, `_includes/` | HTML templates. |
| `_includes/cite.html` | The note at the end of every post on sharing and quoting it, with a credit line built from its title, date and URL (see `LICENSE`). |
| `LICENSE` | My copyright, and how others may share and quote my posts. |
| `_plugins/git_dates.rb` | Adds each page's creation and update dates from git history (see ["Creation and update dates"](#creation-and-update-dates)). |
| `_plugins/post_updates.rb` | Dates each post's and page's list of updates and links each entry to its commit; stops the build if the list's rules are broken (see ["Updates"](#updates)). |
| `script/check-updates`, `.githooks/pre-push` | Run the same check before every push (see ["Updates"](#updates)). |
| `_private/` | A submodule with the files I keep private, such as unpublished posts and the resume's contact lines (see ["Private files"](#private-files)). |
| `_plugins/private.rb` | Shows the private posts in a local preview, never on the live site. |
| `_includes/figures/`, `assets/figures/` | Figures, banners and covers as SVG, and their PNG copies (see ["Figures"](#figures)). |
| `_plugins/figures.rb`, `script/render-figures` | Stop the build when a figure's PNGs are missing or out of date, and redraw them; swap figures for their PNGs in the feeds. |
| `resume/` | LaTeX source of the resume (`res.cls` style). The build turns it into the PDF (see ["Resume"](#resume)). |
| `_plugins/resume.rb` | Compiles the resume to `assets/files/mehmet-ozan-kabak-resume.pdf` on every build. |
| `assets/css/main.css` | All styling, including dark mode colours at the top. |
| `assets/js/side-notes.js` | Shows a footnote, or a list of updates, as a side note when the reader hovers over or clicks its marker; the note's last line links to the full text. |
| `code/<post>/` | Code behind a post, one folder per post, such as the model of a live document. |
| `_plugins/live_doc.rb`, `assets/js/live-*.js` | Live documents: posts whose numbers, tables and figures come from a model the reader can change (see ["7. Live documents"](#7-live-documents)). |
| `script/check-live` | Tests the live documents under every set of defaults (see ["7. Live documents"](#7-live-documents)). |
| `assets/js/tabs.js` | Shows neighboring blocks marked with `data-tab` as tabs (see ["6. Tabs"](#6-tabs)). |
| `assets/js/clamp.js` | Clamps long paragraphs or bullets to three lines with click to expand, and folds marked sections from their headings (see ["5. Long passages"](#5-long-passages)). |
| `Gemfile` | Jekyll 4 and its plugins, used both locally and by the deploy workflow. |
| `_includes/person.html`, `_plugins/seo.rb` | Who I am as structured data for search engines, and every post's author link to it (see ["Search engines"](#search-engines)). |
| `_includes/portrait.html`, `assets/images/portrait/` | My photo on the home and About pages (WebP with a transparent background, in three sizes) and in the structured data (900 px JPEG). |
| `assets/icons/`, `favicon.ico` | The site's icon in the sizes browsers and search engines ask for. |
| `script/indexnow`, `<key>.txt` | Tells IndexNow engines which pages changed after each deploy; the text file proves the site is mine (see ["Search engines"](#search-engines)). |
| `cloudflare/` | The Cloudflare Worker that relays visit counts to GoatCounter, and its Wrangler settings (see ["Analytics"](#analytics)). |
| `.github/workflows/pages.yml` | Builds the site and deploys it to GitHub Pages on every push to `master`. |
| `.github/workflows/worker.yml` | Deploys the Worker in `cloudflare/` when a push to `master` changes it. |

To add another page, drop a Markdown file in the root (for example `projects.md`) with `title` and `permalink` front matter, and add it to each language's `nav` in `_data/i18n.yml`. Its Turkish version goes at the same path in `tr/` (`tr/projects.md`, permalink `/tr/projects/`).

## Run locally

You need Ruby and Bundler, and Node 18 or later for live documents. Then:

```sh
bundle install
bundle exec jekyll serve --livereload
```

and open <http://localhost:4000>. The preview uses the same Gemfile as the live build, so what you see locally is what you will publish. The preview doesn't reload `_config.yml` or `_plugins/`, so restart it after changing them.

## Resume

The resume's source is `resume/Mehmet Ozan Kabak Resume.tex`. Every build (local and on GitHub) compiles it with `pdflatex` and publishes the PDF at `/assets/files/mehmet-ozan-kabak-resume.pdf`. The About page links to it and shows its update date: the date of the last commit to change `resume/`, or `resume.updated` in `_config.yml` to set it by hand. Settings are under `resume:` in `_config.yml`.

Contact details (address, phone, email) live in `_private/resume/contact.tex`, in the [private submodule](#private-files), so they never reach this repository or the website. Compiling the `.tex` yourself (in TeXShop or with `pdflatex`) includes them; the website build leaves them out. PDFs and LaTeX by-products inside `resume/` are git-ignored.

To build the resume in the local preview you need `pdflatex`: Install [MacTeX](https://www.tug.org/mactex/) or the smaller BasicTeX (`brew install --cask basictex`). Without it, the preview warns, and the resume link is broken in the preview only; the live site is built on GitHub, which has LaTeX. The preview doesn't watch `resume/`, so restart `jekyll serve` after editing the resume.

## Private files

`_private/` is a git submodule that points to a private repository, `ozankabak.github.io-private`. It holds what I keep out of this repository: posts I haven't published, such as my writing guide, and the resume's contact lines. Its folders mirror this repository's (`_posts/`, `tr/_posts/`, `_includes/`, `assets/`, `resume/`), so publishing a file means moving it to the same path here.

Without access to the private repository, `_private/` stays empty and everything else still works. The deploy workflow doesn't fetch it either, so nothing in it reaches the site. With access, `git submodule update --init` fills it. A local preview then shows the private posts like the others, at their usual URLs and in every list, with a "private" label (`_plugins/private.rb`). Their dates and lists of updates work as for public posts, under the same rules, but come from the private repository's history; links in the list open its commits (`private_repository` in `_config.yml`). A production build leaves them out.

A change inside `_private/` is a commit in the private repository, followed by a commit here that moves the submodule to it. Push the private repository first, so this one never points to a commit that GitHub doesn't have.

## Publishing

In the repository's **Settings → Pages**, under "Build and deployment", set **Source** to "GitHub Actions". After that, every push to `master` runs `.github/workflows/pages.yml`, which builds the site with the Gemfile's Jekyll 4 and deploys it. You can watch or re-run a deploy in the **Actions** tab, or start one by hand with "Run workflow".

## Search engines

jekyll-seo-tag writes each page's title, description, canonical URL, preview card and structured data, and jekyll-sitemap lists every public page and post, including Turkish ones, in `/sitemap.xml`. On top of that:

- **Who I am.** `_includes/person.html` adds a schema.org Person to the home and About pages (as a ProfilePage on About), in each language. Its one-line description is the About page's `description`; its photo, schools, topics and extra profiles are under `author` in `_config.yml`, and its other profile links come from `social`. Every post, and the site on every page, names this Person as its author by its `@id` (`_plugins/seo.rb`), and each post shows my name, linked to About, at the top.
- **Preview card.** Pages and posts without an `image` use the site card, `_includes/figures/site/cover.svg` (and `cover.tr.svg`), set as the default `image` in `_config.yml`.
- **Icons.** `assets/icons/` holds the favicon as SVG and PNGs, and `favicon.ico` sits at the root. Search engines show the icon only from a crawlable square file of at least 48x48 px.
- **Home page title and description.** The title is "title | tagline": `tagline` in `_config.yml` and in each language's block in `_data/i18n.yml`. Keep it short; search results cut long titles. The description, in `index.html` and `tr/index.html`, says who I am and what I write about; other pages without one use the site description.
- **IndexNow.** After each deploy, the workflow sends the URLs that changed since the last push to IndexNow (Bing, which ChatGPT search and Copilot use, Yandex and others), built by `script/indexnow`. The key is `indexnow_key` in `_config.yml`, and the site serves it from the file `<key>.txt` in the repository root. If you change the key, rename that file too.

## Analytics

GoatCounter counts visits (dashboard: <https://ozankabak.goatcounter.com>), in production builds only. Ad blockers block goatcounter.com and gc.zgo.at, so the page loads GoatCounter's script from `https://relay.ozan.page/r.js` and sends counts to `https://relay.ozan.page/r` (`_includes/head.html`). A Cloudflare Worker on that subdomain, `cloudflare/goatcounter-relay.js`, forwards both to GoatCounter, with the visitor's IP in `Fly-Client-Ip` so locations and unique visitors stay right. The script is GoatCounter's frozen `count.v5.js`, and the page pins it with its published SRI hash, so the browser won't run a changed file. To move to a newer version, change both the Worker's URL and the hash.

`.github/workflows/worker.yml` deploys the Worker with Wrangler (settings in `cloudflare/wrangler.jsonc`) whenever a push to `master` changes `cloudflare/`, using the repository secrets `CLOUDFLARE_API_TOKEN` (an "Edit Cloudflare Workers" token limited to this account and the ozan.page zone) and `CLOUDFLARE_ACCOUNT_ID`. Change the Worker here, not in the Cloudflare web UI: the next deploy overwrites edits made there.

Only `relay.ozan.page` goes through Cloudflare's proxy; the site's own DNS records stay "DNS only", pointing at GitHub Pages. The Worker's `workers.dev` address is off, and a rate limiting rule (Security rules in the zone) blocks an IP for 10 seconds after 50 requests in 10 seconds. The Workers Free plan allows 100,000 requests a day and never bills; past that, counts fail until midnight UTC while the site stays up.

## Writing posts

Every post is one Markdown file. Add a file, commit and push, and the deploy workflow rebuilds the site in a minute or two. My writing guide, `_private/_posts/2026-12-06-my-writing-style.md` in the [private submodule](#private-files), says how to write the text itself.

### 1. Create the file

Put it in `_posts/` and name it `YYYY-MM-DD-slug.md`:

```
_posts/2026-11-30-hello-world.md
```

- The date in the name is the publish date. A post with a future date stays hidden until that day.
- The slug becomes the URL (`/blog/2026/hello-world/`), so use lowercase words joined by hyphens.

Drafts can also live in `_drafts/` without a date in the name. They only show up when you run `bundle exec jekyll serve --drafts` locally.

### 2. Add front matter

Start the file with this block (copy it from `_posts/2026-11-30-hello-world.md`):

```yaml
---
layout: post
title: "Hello, world"
date: 2026-11-30 09:00:00
description: "One sentence shown in the post list and link previews."
tags: [meta, writing]
image: /assets/images/posts/hello-world/cover.jpg
---
```

| Field             | Required | Notes |
|-------------------|----------|-------|
| `layout`          | no       | Defaults to `post` (set in `_config.yml`). |
| `title`           | yes      | Quote it if it contains a colon. |
| `date`            | no       | Overrides the date in the filename; add a time to order same-day posts. |
| `description`     | no       | Summary on the blog index and in search and social previews. Search engines and AI answers often quote it, so write it as the post's answer in a few sentences, not as a teaser. |
| `audience`        | no       | Who the post is for, shown under the dates after an "Audience:" label (`audience` in `_data/i18n.yml`), e.g. `engineers who design agent harnesses`. Useful for technical articles. |
| `tags`            | no       | A list, e.g. `[jekyll, notes]`; shown on the post. |
| `image`           | no       | Social preview image, e.g. `/assets/figures/<slug>/cover.png`, the PNG of a cover drawn as a figure (see ["Figures"](#figures)). Social sites ignore SVG. |
| `banner`          | no       | Wide figure shown above the post title, as a path in `_includes/figures/`, e.g. `<slug>/banner.svg` (see ["Figures"](#figures)). Leave the title out of it, since the page shows the title right below. |
| `math`            | no       | Set to `true` to load MathJax on a post whose math the build doesn't detect (see ["4. Code and math"](#4-code-and-math)). |
| `published`       | no       | Set to `false` to keep a draft out of the site. |
| `hidden`          | no       | Set to `true` to build the post but leave it out of every list, feed and the sitemap, with no Older/Newer links and a `noindex` tag. Its URL still works, so you can keep it for yourself or share it privately. |
| `created`         | no       | Sets the creation date by hand (see ["Creation and update dates"](#creation-and-update-dates)). |
| `updated`         | no       | Sets the update date by hand (see ["Creation and update dates"](#creation-and-update-dates)). |
| `updates`         | no       | Notes for readers on what changed since publishing (see ["Updates"](#updates)). |
| `redirect_from`   | no       | Old URLs that should forward to this post (see ["Renaming a post"](#renaming-a-post)). |
| `original`        | no       | Set to `true` on the version you wrote, when that isn't the English one (see ["Translations"](#translations)). |
| `collapse_sublists` | no       | Set to `true` to clamp every bullet under another bullet (see ["5. Long passages"](#5-long-passages)). |
| `toc`             | no       | Set to `true` to show a table of contents (see ["8. Table of contents"](#8-table-of-contents)). |
| `translation_key` | no       | Pairs a post with its translation when their filenames differ (see ["Translations"](#translations)). |

### 3. Add images

Put a post's images in a folder named after its slug:

```
assets/images/posts/hello-world/cover.svg
```

Reference them from the site root:

```markdown
![Describe the image](/assets/images/posts/hello-world/cover.svg)
```

#### Figures

Figures, banners and covers are SVG files in `_includes/figures/`, a post's own in a folder named after its slug, and a Turkish version, when its text needs one, next to it as `<name>.tr.svg`. Draw them with the site's colors, `var(--text)`, `var(--accent)` and the other tokens at the top of `assets/css/main.css`, inside `style` (attributes such as `fill` can't hold `var()`). Then they follow light and dark mode, and use the site's fonts, because the page includes them inline:

```html
<figure class="diagram"><div class="scroll">{% include figures/<name>.svg %}</div><figcaption>…</figcaption></figure>
```

On a phone, a figure keeps its size (at least 34rem wide) and scrolls sideways. A figure that needs a different layout there can have one next to it, `<name>.narrow.svg` (`<name>.narrow.tr.svg` in Turkish), with the class `fig-narrow` on its `<svg>`. Include both in the same figure; below 37rem, `assets/css/main.css` shows the narrow one instead, and the feeds drop it. A live figure does the same by returning both drawings. The Figures section of [`_posts/2026-11-30-hello-world.md`](_posts/2026-11-30-hello-world.md) has one of each kind.

Give each figure a `<title>`; it becomes the alt text of its PNGs. IDs inside an SVG share the page with every other figure, so prefix them with the figure's name.

Every SVG except a phone layout also needs two PNG copies, one per theme, at the same path under `assets/figures/` (`<name>.png` and `<name>.dark.png`). `script/render-figures` draws the ones that are missing or out of date with Chrome, at twice the size; run it after changing a figure or the color tokens, and commit the PNGs with the figure. They stand in where inline SVG can't go: the feeds, which get the PNGs instead of the figure (many feed readers drop SVG, or the styles inside it), and `image:`, since social sites take only raster images. The build fails if any PNG is missing or was drawn from an older version of its SVG or of the colors.

### 4. Code and math

Fenced code blocks (```` ```python ````) get syntax highlighting.

Write math in LaTeX between double dollar signs: `$$\sigma$$` inside a sentence, or on separate lines with a blank line before and after for a formula on a line of its own. MathJax renders it, and it loads only on posts that contain math. Every formula on a line of its own gets a number. Give it a `\label{eq:name}` and refer to it in the text with `\eqref{eq:name}`. The "Notation and code" rule of my writing guide says how to write formulas: Each one ends with the punctuation its sentence needs, and the text refers to it by a phrase as well as its number. The Math section of [`_posts/2026-11-30-hello-world.md`](_posts/2026-11-30-hello-world.md) shows a working example.

### 5. Long passages

A long paragraph or bullet can show only its first three lines, with the rest a click away. Mark it with a `clamp` class:

```markdown
A long paragraph that most readers can skim past.
{:.clamp}

- {:.clamp} A long bullet.
```

The `{:.clamp}` line goes right after its paragraph or list, with no blank line between. On a whole list, every item is clamped. To clamp every bullet under another bullet without marking each one, set `collapse_sublists: true` in the front matter, as the About page does. Blocks that fit in three lines stay as they are. On a heading, `{:.clamp}` on the line after it folds the whole section, up to the next heading of the same or a higher level, behind the heading; a click on the heading, a link into the section or the browser's find in page opens it. Everything marked starts short; with `{:.clamp .open}`, a section, paragraph, bullet or list starts open instead, as if the reader had clicked it. This works on posts and pages alike.

### 6. Tabs

Alternatives a reader picks between, such as the same table or figure for two cases, can share one place as tabs. Mark each block with its label on the line right after it, and neighboring marked blocks become one tabbed view:

```markdown
| Case | Cost |
|---|---|
| … | … |
{: data-tab="Aselsan"}

| Case | Cost |
|---|---|
| … | … |
{: data-tab="Group"}
```

A figure or other HTML block takes `data-tab="…"` on its tag, and `<div data-tab="…" markdown="1">…</div>` makes several blocks one tab. Choosing a label shows it in every tabbed view on the page that has it. Without JavaScript, every block shows under its label. `assets/js/tabs.js` does the work, and the default layout loads it only on pages that use tabs. The Tabs section of [`_posts/2026-11-30-hello-world.md`](_posts/2026-11-30-hello-world.md) shows a working example.

### 7. Live documents

A post can take its numbers, tables and figures from a model, with a control panel where readers change the inputs and the page recomputes. Put the model in `code/<name>/page.js` (the contract is at the top of `assets/js/live-core.js`) and set `live: <name>` in the front matter. In the text, mark each live place with a Liquid tag:

```liquid
Saving {% live x.deposit usd auto %} a month grows to {% live balance usd auto %}.
{% liveblock table %}
{% liveif beats_inflation %}inline text shown only while a condition holds{% endliveif %}
{% liveifblock !beats_inflation %}
Whole paragraphs under a condition.
{% endliveifblock %}
{% liveblock panel %}
```

A value's format follows its path: a kind and, for some kinds, a number of decimals. `num` (the default) writes 28,000, and `num 1` writes 2.4; `pct` writes 51%, `pct 1` 5.5%, and `pct auto` gives a decimal only below 9.5%; `usd` writes $5, `usd 2` $5.97, and `usd auto` says the amount as the text would, such as $2.37 million or $361,000; `times 1` writes 1.7× (1,7 kat in Turkish); `round 2` rounds to two significant figures, such as 1,400. Tables and figures in `page.js` use the same formats, as `t.fmt("pct 1")(v)` or `t.pct(v, 1)`, and also have `kusd` (thousands of dollars) and `bool`. An unknown format stops the build. In the text, a value that rounds to a whole number drops its decimals, such as "2 times" rather than "2.0 times" or "$2 million" rather than "$2.0 million"; tables keep them so their columns line up, and cents always show, so "$5.89 against $6.00" reads alike.

A value that is a pair `[low, high]` reads as a range with its unit written once, such as $0.95–7.84, or as "about $0.95" when both ends show the same.

The build runs the model in Node with the default inputs and writes the results into the page, so it reads the same without JavaScript; an unknown value, block or condition stops the build, and so does a default (or a set's value) outside its input's limits or between a slider's steps, where the slider could never return to it (`step: "any"` lets a slider move freely). Feeds show each live figure and the panel as a line pointing to the post, drop the switch between sets, and leave out the text whose condition doesn't hold. In the browser, `assets/js/live-doc.js` enables the panel and reruns the model in a Web Worker when an input changes. A slider shades an input's plausible range (`range`) and marks its default; a changed input is highlighted and gets a ↺ button that resets it alone; a button under the panel resets them all. Values that differ from the defaults go in the address bar, so a link keeps them. A model can also offer sets of defaults (`SETS`), such as cautious and hopeful prices; `{% liveblock sets %}` places a switch between them, and the panel shows one at its top. Switching moves every input the reader hasn't changed to the new set's default and keeps the reader's own values; the set goes in the address bar too, and the conditions `defaults` and `set.<id>` let the text name it. Every script and import of a live document carries the build's version, so after an update a browser never mixes old and new files. `script/check-live` tests the formats and the address bar, then runs every live post's model under each set of defaults, in each language, and checks every value, block and condition its text names; run it after changing a model or `live-core.js`. The Live numbers section of [`_posts/2026-11-30-hello-world.md`](_posts/2026-11-30-hello-world.md), with its model in [`code/hello-world/`](code/hello-world/), is a small working example.

### 8. Table of contents

A long post can list its sections for the reader. Set `toc: true` in the front matter, and `assets/js/toc.js` lists the post's second-level headings, after an "Introduction" entry that leads back to the top. Where the screen leaves room beside the text, the list sits in the left margin and marks the section being read. On a narrower screen, a thin bar appears at the top once the reader scrolls past the title, and stays in sight when they zoom in; it names the section being read, shows how far down the page they are, and opens the list when tapped. Without JavaScript, and in feeds, nothing changes. A link in the list to a folded section opens it.

To preview a post before pushing, see ["Run locally"](#run-locally).

## Dates, updates and renames

### Creation and update dates

Every page and post shows its dates, filled in automatically from git history:

- **Creation date**: the date of the first commit to add the file. The build follows renames, so moving or renaming a file keeps its date.
- **Update date**: the date of the newest entry in the page or post's list of updates (see ["Updates"](#updates)). A page or post with no entries shows no update date, since typo fixes and rewording don't count as updates.

A file that isn't committed yet shows today's date. Posts show the dates under the title (and the creation date in post lists); other pages show them in a small line at the bottom.

To set either date by hand, for example for something you wrote long before it went on the site, add it to the front matter of any page or post:

```yaml
created: 2019-05-04
updated: 2026-12-01 14:30:00
```

For a post, a `date:` in the front matter also counts as its creation date (the date in the filename doesn't). A date set by hand always wins over git history. The deploy workflow checks out the full history (`fetch-depth: 0`), so these dates are right on the live site too.

All dates and times are in UTC (`timezone: UTC` in `_config.yml`). The build converts git's timestamps to UTC, and a date or time you write by hand means UTC too, unless it carries an offset such as `2026-12-01 14:30:00 +03:00`.

### Updates

A post or page keeps a list of the changes a reader should know about: corrections, additions, changed conclusions. You write the notes in the front matter, oldest first, and add each one in the same commit as the change it describes:

```yaml
updates:
  - Corrected the write-after-write example
  - Added a section on retries
```

The build looks up the commit adding each note and shows the list in an "Updates" section at the end of the text, newest first: the commit's date, then the note, linked to that commit's diff of the file on GitHub. The update date (under a post's title, at the bottom of a page) is the date of the newest entry. It links to the section, and hovering over or clicking it shows the list as a side note, the same way footnotes do. On a post, the section's heading ends with ↩, a link back to the date, as a footnote does. On a page, the section sits under the dates and stays hidden until the reader follows that link. A note you haven't committed yet shows today's date and no link.

A commit that changes what readers see without adding a note still shows up: the list gets a "Minor edits" entry ("Küçük düzenlemeler" in Turkish; `note_default` in `_data/i18n.yml`) for it, in lighter grey, linked to its diff. What readers see is the title, the description, the text with whitespace ignored (so rewrapping a line doesn't count) and the figures the text includes from `_includes/figures/`. Tags, images, `redirect_from` and renames don't count, and neither do HTML pages such as the home page. Uncommitted changes get no such entry, so the preview doesn't fill up while you edit. These entries come from the history, so they never change once pushed. Changing what counts, in `PostUpdates::History#reader_text`, changes them on old commits too. Squash small local commits before pushing, or each becomes its own entry.

Three rules tie every entry to the right commit, and the build (`_plugins/post_updates.rb`) stops with an error naming the commit if one is broken:

1. **New notes go at the end.**
2. **No commit changes or removes a note that an earlier commit adds.** The build checks only the history as it stands, so before you push you can rewrite unpushed commits however you like, as long as the resulting chain of commits follows the rules. Finish the rewrite before you run the build: until then, an edited note fails it. Once you push, a wrong note stays, and a correction note (rule 3) fixes it.
3. **A commit that adds a note also changes something else in the file** (or a figure it includes), so its link shows the change itself. The one exception is a note that corrects an earlier note. It starts with "Correction to an earlier note:" ("Önceki bir notun düzeltmesi:" in Turkish; both are `note_correction` in `_data/i18n.yml`) and may come in a commit that changes nothing else in the file. Because of its colon, YAML needs the note in quotes: `- "Correction to an earlier note: …"`.

The same check runs before every push, because a broken rule that reaches GitHub can only be fixed by rewriting history. Turn the hook on once per clone:

```sh
git config core.hooksPath .githooks
git -C _private config core.hooksPath .githooks
```

The second line turns on the same check for the private repository, whose hook runs `script/check-updates --private`.

To run the check by hand: `bundle exec ruby script/check-updates`.

Pages show the list under their dates at the bottom, folded until the reader clicks the update date. The build follows the file through renames. Each language version keeps its own list, in its own language. Links need `repository:` in `_config.yml`.

### Renaming a post

A post's URL comes from its filename, so renaming the file (or setting `slug:`) moves the post to a new URL. Keep the old URL working by listing it in the front matter. [jekyll-redirect-from](https://github.com/jekyll/jekyll-redirect-from) then publishes a page there that forwards readers to the new URL:

```yaml
redirect_from:
  - /blog/2026/old-slug/
```

After a later rename, add the newer old URL to the list and keep the earlier ones. Each old URL then forwards straight to the current one. Do the same in the translation, with its own old URL (`/tr/blog/2026/old-slug/`). The creation date and the list of updates follow the file through the rename on their own.

## Translations

The site has an English and a Turkish side. English pages live at the root, Turkish ones at the same path under `tr/`, and the build pairs them by URL:

```
index.html                             ->  /
tr/index.html                          ->  /tr/
about.md                               ->  /about/
tr/about.md                            ->  /tr/about/
_posts/2026-11-30-hello-world.md       ->  /blog/2026/hello-world/
tr/_posts/2026-11-30-hello-world.md    ->  /tr/blog/2026/hello-world/
```

Everything under `tr/` gets `lang: tr` from `defaults` in `_config.yml`. A page's language decides its navigation, the home page intro, the AI note, dates and other interface text, all of which live in `_data/i18n.yml`. The home page and the blog list are shared includes (`_includes/home.html`, `_includes/blog.html`), so `index.html` and `tr/index.html` hold only front matter.

Posts pair by filename. If the names ever need to differ, put the same `translation_key: some-key` in both files' front matter instead. Keep the `date:` line the same in both, so both versions show the same publish date.

One version of a post is the original, the one I wrote, and the others are its translations. The original is the English version unless another one has `original: true` in its front matter. A post that exists in only one language is its own original. Translations follow step 9 of my writing guide.

How the site uses this:

- Every page has an **EN | TR** switch in the header. It goes to the page's version in the other language, or to that language's home page when there is none.
- Each language's home page and blog list show every post that has a version in that language, in that language. They also show posts I wrote in English that have no version in that language, in English. A post written in another language, with no version in this one, doesn't appear. Next to a post's title, a small button links to another version: on English lists, one for each translation; on other lists, one for the English version, if there is one. A post shown in English on another language's list gets none.
- A translated post ends with a line saying it is a translation of the original, made by AI.
- Turkish pages are marked `lang="tr"`, and their dates, "dk okuma" and "Daha eski / Daha yeni" links are in Turkish.
- The versions of a page or post list each other as `hreflang` alternates, so search engines show the right language.
- Each language has its own feed: English posts in `/feed.xml`, Turkish ones in `/tr/feed.xml`. Older/Newer links stay within the post's language.
- The 404 page is a single page in both languages, because GitHub Pages serves only `/404.html`.
