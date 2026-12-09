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
| `_plugins/git_dates.rb` | Adds each page's created and updated dates from git history (see "Created and updated dates"). |
| `resume/` | LaTeX source of the resume (`res.cls` style). The build turns it into the PDF (see "Resume"). |
| `_plugins/resume.rb` | Compiles the resume to `assets/files/mehmet-ozan-kabak-resume.pdf` on every build. |
| `assets/css/main.css` | All styling, including dark mode colours at the top. |
| `assets/js/side-notes.js` | Shows a footnote as a side note when the reader hovers over or taps its marker. |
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

Contact details (address, phone, email) live in `resume/contact.tex`, are not under version control, so they never reach GitHub or the website. Compiling the `.tex` yourself (e.g. in TeXShop or with `pdflatex`) includes them; the website build leaves them out. PDFs and LaTeX by-products inside `resume/` are gitignored too.

To build the resume in the local preview you need `pdflatex`: install [MacTeX](https://www.tug.org/mactex/) or the smaller BasicTeX (`brew install --cask basictex`). Without it the preview warns, and the resume link is broken in the preview only (the live site is built on GitHub, which has LaTeX). The preview doesn't watch `resume/`, so restart `jekyll serve` after editing the resume.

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
| `created`     | no       | Overrides the "Created" date (see below). |
| `updated`     | no       | Overrides the "Updated" date (see below). |

Drafts can also live in `_drafts/` without a date in the name; they are only shown when you run `bundle exec jekyll serve --drafts` locally.

### Created and updated dates

Every page and post shows two dates, filled in automatically from version control history:

- **Created**: the first commit that added the file. Renames are followed, so moving or renaming a file keeps its date.
- **Updated**: the last commit that changed the file.

A file that isn't committed yet shows today's date for both. Posts show the dates under the title (and the created date in post lists); other pages show them in a small line at the bottom.

To set either date by hand, for example for something you wrote long before it went on the site, add it to the front matter of any page or post:

```yaml
created: 2019-05-04
updated: 2026-12-01 14:30:00
```

For a post, a `date:` in the front matter also counts as its created date (the date in the filename doesn't). An override always wins over version control. The deploy workflow checks out the full history (`fetch-depth: 0`) so these dates are right on the live site too.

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
- The Turkish page is marked `lang="tr"`, and its dates, "dk okuma" and "Daha eski / Daha yeni" links are in Turkish. These strings live in `_data/i18n.yml`.
- Both pages list each other as `hreflang` alternates, so search engines show the right language.
- Each language has its own feed: English posts in `/feed.xml`, Turkish ones in `/tr/feed.xml`. Older/Newer links stay within the post's language.

If the two filenames ever need to differ, put the same `translation_key: some-key` in both files' front matter instead.

You can write the Turkish yourself, or use AI to draft `_posts/tr/<same filename>.md` from the English post and then review it before publishing. A Turkish file with no English twin still publishes; it just has no switch.

