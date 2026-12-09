# ozankabak.github.io

Personal homepage and blog, built with [Jekyll](https://jekyllrb.com/) and published by GitHub Pages at <https://ozankabak.github.io>. No theme gem: push to `master` and a GitHub Actions workflow builds the site with Jekyll 4 and deploys it.

## What's where

| Path | What it is |
|------|------------|
| `_config.yml` | Name, bio, social links and nav configuration. |
| `index.html` | Home page: introduction plus the most recent posts. |
| `about.md` | About page, plain Markdown. |
| `blog/index.html` | All posts, grouped by year. |
| `_posts/` | Blog posts, one Markdown file each (see "Writing posts"). Turkish translations go in `_posts/tr/` (see "Translations"). |
| `_data/i18n.yml` | Interface text (dates, "min read", …) for each language. |
| `_plugins/translations.rb` | Pairs each post with its translation for the EN/TR switch and hreflang links, and marks which version is the original. |
| `_layouts/`, `_includes/` | HTML templates. |
| `_plugins/git_dates.rb` | Adds each page's creation and update dates from git history (see "Creation and update dates"). |
| `_plugins/post_updates.rb` | Dates each post's list of updates and links each entry to its commit; stops the build if the list's rules are broken (see "Updates"). |
| `script/check-updates`, `.githooks/pre-push` | Run the same check before every push (see "Updates"). |
| `_private/` | A submodule with the files I keep private, such as unpublished posts and the resume's contact lines (see ["Private files"](#private-files)). |
| `_plugins/private.rb` | Shows the private posts in a local preview, never on the live site. |
| `resume/` | LaTeX source of the resume (`res.cls` style). The build turns it into the PDF (see "Resume"). |
| `_plugins/resume.rb` | Compiles the resume to `assets/files/mehmet-ozan-kabak-resume.pdf` on every build. |
| `assets/css/main.css` | All styling, including dark mode colours at the top. |
| `assets/js/side-notes.js` | Shows a footnote, or a post's list of updates, as a side note when the reader hovers over or taps its marker. |
| `assets/js/collapse-sublists.js` | Clamps long sub-bullets to three lines with click to expand (pages with `collapse_sublists: true`). |
| `Gemfile` | Jekyll 4 and its plugins, used both locally and by the deploy workflow. |
| `.github/workflows/pages.yml` | Builds the site and deploys it to GitHub Pages on every push to `master`. |

To add another page, drop a Markdown file in the root (e.g. `projects.md`) with `title` and `permalink` front matter, and add it to `nav` in `_config.yml`.

## Run locally

You need Ruby and Bundler. Then:

```sh
bundle install
bundle exec jekyll serve --livereload
```

and open <http://localhost:4000>. The preview uses the same Gemfile as the live build, so what you see locally is what you will publish.

## Resume

The resume's source is `resume/Mehmet Ozan Kabak Resume.tex`. Every build (local and on GitHub) compiles it with `pdflatex` and publishes the PDF at `/assets/files/mehmet-ozan-kabak-resume.pdf`; the About page links to it and shows its last update time (the last commit that touches `resume/`, or `resume.updated` in `_config.yml` to set it manually). Settings are under `resume:` in `_config.yml`.

Contact details (address, phone, email) live in `_private/resume/contact.tex`, in the [private submodule](#private-files), so they never reach this repository or the website. Compiling the `.tex` yourself (e.g. in TeXShop or with `pdflatex`) includes them; the website build leaves them out. PDFs and LaTeX by-products inside `resume/` are gitignored.

To build the resume in the local preview you need `pdflatex`: install [MacTeX](https://www.tug.org/mactex/) or the smaller BasicTeX (`brew install --cask basictex`). Without it the preview warns, and the resume link is broken in the preview only (the live site is built on GitHub, which has LaTeX). The preview doesn't watch `resume/`, so restart `jekyll serve` after editing the resume.

## Private files

`_private/` is a git submodule that points to a private repository, `ozankabak.github.io-private`. It holds what I keep out of this repository: posts I haven't published, such as my writing guide, and the resume's contact lines. Its folders mirror this repository's (`_posts/`, `_includes/`, `assets/`, `resume/`), so publishing a file means moving it to the same path here.

Without access to the private repository, `_private/` stays empty and everything else still works. The deploy workflow doesn't fetch it either, so nothing in it reaches the site. With access, `git submodule update --init` fills it. A local preview then shows the private posts as hidden posts at their usual URLs, with their figures and images (`_plugins/private.rb`); a production build leaves them out.

A change inside `_private/` is a commit in the private repository, followed by a commit here that moves the submodule to it. Push the private repository first, so this one never points to a commit that GitHub doesn't have.

## Publishing

In the repository's **Settings → Pages**, under "Build and deployment", set **Source** to "GitHub Actions". After that every push to `master` runs `.github/workflows/pages.yml`, which builds the site with the Gemfile's Jekyll 4 and deploys it. You can watch or re-run a deploy in the **Actions** tab, or start one by hand with "Run workflow".

## Writing posts

Every post is one Markdown file. Add a file, commit, push, and the deploy workflow rebuilds the site in a minute or two.

### 1. Create the file

Put it in `_posts/` and name it `YYYY-MM-DD-slug.md`:

```
_posts/2026-11-30-hello-world.md
```

- The date in the name is the publish date. A future date stays hidden until that day.
- The slug becomes the URL (`/blog/2026/hello-world/`), so use lowercase words joined by hyphens.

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

| Field         | Required | Notes |
|---------------|----------|-------|
| `layout`      | no       | Defaults to `post` (set in `_config.yml`). |
| `title`       | yes      | Quote it if it contains a colon. |
| `date`        | no       | Overrides the date in the filename; add a time to order same-day posts. |
| `description` | no       | Summary on the blog index and in search/social previews. |
| `tags`        | no       | A list, e.g. `[jekyll, notes]`; shown on the post. |
| `image`       | no       | Social preview image, e.g. `/assets/images/posts/<slug>/cover.jpg`. Use .jpg or .png; social sites ignore SVG. |
| `banner`      | no       | Wide image shown above the post title, e.g. `/assets/images/posts/<slug>/band.png`. Leave the title out of it, since the page shows the title right below. |
| `banner_dark` | no       | Dark-mode version of `banner`, swapped in by the theme toggle. Without it, `banner` is used in both themes. |
| `banner_alt`  | no       | Alt text for the banner. Leave it out if the banner is decorative. |
| `math`        | no       | Set to `true` to load MathJax on a post whose math the build doesn't detect (see "Code and math" below). |
| `published`   | no       | Set to `false` to keep a draft out of the site. |
| `original`    | no       | Set to `true` on the version you wrote, when that isn't the English one (see "Translations"). |
| `hidden`      | no       | Set to `true` to build the post but leave it out of every list, feed and the sitemap, with no Older/Newer links and a `noindex` tag. Its URL still works, so you can keep it for yourself or share it privately. |
| `created`     | no       | Sets the creation date by hand (see "Creation and update dates"). |
| `updated`     | no       | Sets the update date by hand (see "Creation and update dates"). |
| `updates`     | no       | Notes for readers on what changed since publishing (see "Updates"). |
| `redirect_from` | no     | Old URLs that should forward to this post (see "Renaming a post"). |

Drafts can also live in `_drafts/` without a date in the name; they are only shown when you run `bundle exec jekyll serve --drafts` locally.

### 3. Add images

Put a post's images in a folder named after its slug:

```
assets/images/posts/hello-world/cover.svg
```

Reference them from the site root:

```markdown
![Describe the image](/assets/images/posts/hello-world/cover.svg)
```

### 4. Code and math

Fenced code blocks (```` ```python ````) get syntax highlighting.

Write math in LaTeX between double dollar signs: `$$\sigma$$` inside a sentence, or on separate lines with a blank line before and after for a formula on a line of its own. MathJax renders it, and it loads only on posts that contain math. Every formula on a line of its own gets a number. Give it a `\label{eq:name}` and refer to it in the text with `\eqref{eq:name}`. The Math section of [`_posts/2026-11-30-hello-world.md`](_posts/2026-11-30-hello-world.md) shows a working example.

To preview before pushing, see "Run locally" above.

## Dates, updates and renames

### Creation and update dates

Every page and post shows its dates, filled in automatically from git history:

- **Creation date**: the date of the first commit to add the file. The build follows renames, so moving or renaming a file keeps its date.
- **Update date**: on a page, the date of the last commit to change the file. On a post, the date of its newest entry in the list of updates (see ["Updates"](#updates)). A post with no entries shows no update date, since typo fixes and rewording don't count as updates.

A file that isn't committed yet shows today's date. Posts show the dates under the title (and the creation date in post lists); other pages show them in a small line at the bottom.

To set either date by hand, for example for something you wrote long before it went on the site, add it to the front matter of any page or post:

```yaml
created: 2019-05-04
updated: 2026-12-01 14:30:00
```

For a post, a `date:` in the front matter also counts as its creation date (the date in the filename doesn't). A date set by hand always wins over git history. The deploy workflow checks out the full history (`fetch-depth: 0`), so these dates are right on the live site too.

All dates and times are in UTC (`timezone: UTC` in `_config.yml`). The build converts git's timestamps to UTC, and a date or time you write by hand means UTC too, unless it carries an offset such as `2026-12-01 14:30:00 +03:00`.

### Updates

A post keeps a list of the changes a reader should know about: corrections, additions, changed conclusions. You write the notes in the front matter, oldest first, and add each one in the same commit as the change it describes:

```yaml
updates:
  - Corrected the write-after-write example
  - Added a section on retries
```

The build looks up the commit adding each note and shows the list in an "Updates" section at the end of the post, newest first: the commit's date, then the note, linked to that commit's diff of the post on GitHub. The update date under the title is the date of the newest entry. It links to the section, and hovering over (or tapping) it shows the list as a side note, the same way footnotes do. A note you haven't committed yet shows today's date and no link.

Three rules tie every entry to the right commit, and the build (`_plugins/post_updates.rb`) stops with an error naming the commit if one is broken:

1. **New notes go at the end.**
2. **No commit changes or removes a note that an earlier commit adds.** The build checks only the history as it stands, so before you push you can rewrite unpushed commits however you like, as long as the resulting chain of commits follows the rules. Finish the rewrite before you run the build: until then, an edited note fails it. Once you push, a wrong note stays, and a correction note (rule 3) fixes it.
3. **A commit that adds a note also changes something else in the post**, so its link shows the change itself. The one exception is a note that corrects an earlier note. It starts with "Correction to an earlier note:" ("Önceki bir notun düzeltmesi:" in Turkish; both are `note_correction` in `_data/i18n.yml`) and may come in a commit that changes nothing else in the post. Because of its colon, YAML needs the note in quotes: `- "Correction to an earlier note: …"`.

The same check runs before every push, because a broken rule that reaches GitHub can only be fixed by rewriting history. Turn the hook on once per clone:

```sh
git config core.hooksPath .githooks
```

To run the check by hand: `bundle exec ruby script/check-updates`.

The build follows the file through renames. Each language version keeps its own list, in its own language. Links need `repository:` in `_config.yml`.

### Renaming a post

A post's URL comes from its filename, so renaming the file (or setting `slug:`) moves the post to a new URL. Keep the old URL working by listing it in the front matter. [jekyll-redirect-from](https://github.com/jekyll/jekyll-redirect-from) then publishes a page there that forwards readers to the new URL:

```yaml
redirect_from:
  - /blog/2026/old-slug/
```

After a later rename, add the newer old URL to the list and keep the earlier ones. Each old URL then forwards straight to the current one. Do the same in the translation, with its own old URL (`/tr/blog/2026/old-slug/`). The creation date and the list of updates follow the file through the rename on their own.

## Translations

Any post can have a Turkish version with its own URL, which you can share with Turkish readers:

```
_posts/2026-11-30-hello-world.md       ->  /blog/2026/hello-world/
_posts/tr/2026-11-30-hello-world.md    ->  /tr/blog/2026/hello-world/
```

To add one, copy the English file into `_posts/tr/` **with the same filename**, then translate the title, description, tags and text. Keep the `date:` line, so both versions show the same publish date. That's all: the build pairs the two files by name.

One version is the original, the one I wrote, and the other is its translation. The original is the English version unless the Turkish one has `original: true` in its front matter. A post that exists in only one language is its own original.

When a post has a translation:

- Both versions get a small **EN | TR** switch above the title that jumps to the other one. Posts without a translation show no switch.
- The home page and the blog list show the post once, in its original language, with a small button next to its title that goes straight to the translation.
- The translation ends with a line saying it is a translation of the original, made by AI.
- The Turkish page is marked `lang="tr"`, and its dates, "dk okuma" and "Daha eski / Daha yeni" links are in Turkish. These strings live in `_data/i18n.yml`.
- Both pages list each other as `hreflang` alternates, so search engines show the right language.
- Each language has its own feed: English posts in `/feed.xml`, Turkish ones in `/tr/feed.xml`. Older/Newer links stay within the post's language.

If the two filenames ever need to differ, put the same `translation_key: some-key` in both files' front matter instead.

You can write the Turkish yourself, or use AI to draft `_posts/tr/<same filename>.md` from the English post and then review it before publishing. A Turkish file with no English twin still publishes; it just has no switch.

