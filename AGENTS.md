# AGENTS.md

This repository is my personal site and blog, built with Jekyll 4 and deployed to GitHub Pages from `master` by `.github/workflows/pages.yml`. I'm Mehmet Ozan Kabak, and [the About page](about.md) tells you more about me and my work.

## Writing

Before drafting, editing or translating any prose, read my writing guide: [`_private/_posts/2026-12-06-my-writing-style.md`](_private/_posts/2026-12-06-my-writing-style.md), in the [private submodule](README.md#private-files). If `_private/` is empty, stop and ask me instead of writing without the guide. Its "Voice" section describes the voice to match, and its "Working with agents" section describes how a post is built, starting from a transcript of a voice recording.

The rules that matter most:

- My voice wins. Edit rather than rewrite, explain non-trivial changes, and ask before changing any claim of fact or opinion.
- Invent nothing. No made-up facts, numbers, quotes or references. Open every link before adding it. Mark any claim you couldn't confirm with an inline `TODO(verify)` next to it; the build warns about leftover markers outside code, and a production build fails on them.
- Propose each figure with its justification before building it.
- Give every post a `description` that states its answer or main finding in a few sentences. Include key numeric results when they don't depend on inputs the reader can change. Search engines and AI answers quote it.
- Every number and claim a post shows must be in the HTML the build writes, not only drawn by a script. Crawlers and AI engines don't run scripts. Live documents already follow this; the build script renders their defaults.

## Working in this repository

- I sometimes manually edit files while you work. Re-read a file right before changing it, and never revert a change you didn't make.
- Never copy anything from `_private/` into a file in this repository, and never commit or publish a resume PDF in the repository root; it holds my contact details.

## Where things go

- Posts: `_posts/YYYY-MM-DD-slug.md`. The [README](README.md#writing-posts) describes the front matter.
- Turkish versions: the same path under `tr/` (`tr/about.md`, `tr/_posts/<same filename>`). A Turkish original sets `original: true`; translations follow step 9 of the guide. Interface text and the home page intro are in `_data/i18n.yml`, one block per language.
- When you change a page or post that has a translation, make the same change in the other version, translating it by meaning, and tell me anything you couldn't carry over.
- Figures, banners and covers: SVG in `_includes/figures/` (a post's own under `<slug>/`, Turkish as `<name>.tr.svg`), colored with the site's CSS variables so they follow light and dark mode; see ["Figures"](README.md#figures). A cover is `<slug>/cover.svg` (1200x630) and its PNG is the `image:`; a banner is `<slug>/banner.svg` (1200x300), the `banner:`. Embed a figure with `<figure class="diagram"><div class="scroll">{% include figures/<name>.svg %}</div><figcaption>…</figcaption></figure>`.
- Whenever you add or change a figure, run `script/render-figures` and commit its PNGs with it; the build fails otherwise.
- Other post images: `assets/images/posts/<slug>/`.
- Files I don't want public yet: the same path inside `_private/`. Commit there first, then commit the submodule change here.
- `hidden: true` in front matter keeps a post at its URL but out of lists and feeds.
- Preview: `bundle exec jekyll serve --livereload`; restart it after changing `_config.yml` or `_plugins/`.

## Version control

- Commit, never push. Publishing is my call: CI publishes a post or note once its commit is in `origin/master`.
- Before committing, run `bundle exec jekyll build` and fix every error and warning, except `TODO(verify)` markers in a draft that isn't ready to publish yet. The pre-push hook never runs for you, so the build is your only check for broken `updates:` lists.
- Keep each commit to one logical change.
- Give each commit a clear, specific title and, when the change needs it, a body that explains what the commit changes and why.
- No AI co-author or session trailers in commit messages.
- When a commit changes what a published post or page says, such as a correction or an addition, it also appends a one-line note for readers, in its language, to its `updates:` list ([README](README.md#updates)). Typo fixes and rewording that keeps the meaning get no note; the list shows them as "Minor edits" on its own.
- Once I push a note, it never changes. Before that, you can rewrite unpushed commits you made however you like, as long as the resulting chain of commits passes the build. Finish your rewrite before you run the build: until then, an edited note fails it.
- If a pushed note is wrong, add a new note, in quotes, that starts with "Correction to an earlier note:" ("Önceki bir notun düzeltmesi:" in Turkish); only such a note may come in a commit that changes nothing else in the post.
