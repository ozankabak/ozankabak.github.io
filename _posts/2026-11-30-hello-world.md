---
layout: post
title: "Hello, world"
date: 2026-11-30 09:00:00
description: "A first post, and a working example of everything a post can use."
audience: "me"
tags: [meta, writing]
hidden: true   # reference post for the author; not listed anywhere
# image: /assets/images/posts/hello-world/cover.jpg   # optional social preview (.jpg/.png)
updates:
  - Added examples of footnotes, long passages, figures, links within the post and updates
  - Added an example of the audience line
  - Added an example of tabs
  - Added an example of live numbers
  - Added an example of a section that folds
  - Added an example of a figure with its own layout for phones
  - Added an example of sets of default values
live: hello-world
---

This is the first post on the new site. It doubles as a reference: copy this file, rename it, and replace the text. The "Audience" line under the dates comes from `audience:` in the front matter. A technical article uses it to say who it is for.

## Text

Write plain Markdown. *Italic*, **bold**, `inline code` and [links](https://github.com) all work.

> Block quotes work too.

- Bulleted lists
- Like this one

1. Numbered lists
2. Like this one

## Images

Put images in `assets/images/posts/<slug>/` and reference them from the site root:

![Cover image for this post](/assets/images/posts/hello-world/cover.svg)

## Code

```python
def greet(name):
    return f"Hello, {name}!"
```

## Math

Put inline math between double dollar signs, such as $$\sigma$$ for the standard deviation. A formula on a line of its own goes between double dollar signs on separate lines, with a blank line before and after, and ends with the punctuation its sentence needs:

$$
\operatorname{SE}(\bar{x}) = \frac{\sigma}{\sqrt{n}}, \label{eq:standard-error}
$$

where $$n$$ is the sample size. Every such formula gets a number automatically. To refer to one, give it a `\label{…}` and name it by a phrase as well as its number: The standard-error formula \eqref{eq:standard-error} says that quadrupling the samples halves the error.

## Footnotes

A footnote holds a comment that would interrupt the sentence.[^aside] Hovering over its number, or clicking it, shows the footnote next to the text: in the margin on a wide screen, under the number on a narrow one. The full text stays at the end of the post, and the side note's last line links to it.

When several places cite the same source, they share one footnote. It opens with a sentence about the source, then gives one bullet per citing place, in text order, each named after its place. Each bullet links back to its own place, and the side note shows the opening sentence and only the bullet for the number the reader is on. The README footnote below is one: two sections cite it.

## Long passages
{:.clamp .open}

A long paragraph, bullet or list can show only its first three lines, with the rest a click away. Mark a paragraph with `{:.clamp}` on the line right after it, with no blank line in between.[^readme] This paragraph has the mark, so on most screens it stops after three lines. Clicking it, or pressing Enter on its hidden "Show more" button, shows the rest, and another click folds it again. Text that fits in three lines stays as it is, so the mark does no harm on a short paragraph.
{:.clamp}

- {:.clamp} A single bullet takes the mark at its start, like this one. It folds the same way as the paragraph above: the first three lines stay visible, and a click shows the rest. Use it for a bullet with a long aside that most readers can skip, while the bullets around it stay short and fully visible.
- A bullet without the mark stays as it is.

A whole list takes the mark on the line right after it, and then each of its items folds on its own:

- The first item of a marked list. On a narrow screen this text runs past three lines, so it stays folded until the reader clicks it. On a wide screen it may fit, and then it stays as it is.
- The second item, folded separately from the first. Clicking one item never opens another, so a reader can open only the items they care about and leave the rest folded.
{:.clamp}

To fold every bullet under another bullet without marking each one, set `collapse_sublists: true` in the front matter, as the About page does.

A heading takes the mark on the line right after it, and then its whole section starts folded, as a paragraph does: the reader sees the heading with "…", and clicking it opens the section. Use it in a long post for a part most readers can skip, such as an appendix. With `{:.clamp .open}`, a section, paragraph, bullet or list starts open instead, as if the reader had already clicked it, and a click folds it. This section's heading has that mark, so it starts open; click the heading to fold it.

## Figures

A figure is an inline SVG in `_includes/figures/`, drawn with the site's CSS variables so it follows light and dark mode. Its Turkish version, when its text needs one, sits next to it as `<name>.tr.svg`. Embed it like this:

```liquid
{% raw %}<figure class="diagram"><div class="scroll">{% include figures/hello-world.svg %}</div><figcaption>…</figcaption></figure>{% endraw %}
```

<figure class="diagram"><div class="scroll">{% include figures/hello-world.svg %}</div><figcaption>How a post becomes a page: Jekyll turns the Markdown into HTML.</figcaption></figure>

On a phone, a figure keeps its size and scrolls sideways, as the one above does. A figure whose text would be cut off there can have its own layout for phones next to it, `<name>.narrow.svg` (`<name>.narrow.tr.svg` in Turkish), with the class `fig-narrow` on its `<svg>`. Include both in the same figure; narrow screens show the second, wider ones the first:

```liquid
{% raw %}<figure class="diagram"><div class="scroll">{% include figures/hello-world-steps.svg %}{% include figures/hello-world-steps.narrow.svg %}</div><figcaption>…</figcaption></figure>{% endraw %}
```

<figure class="diagram"><div class="scroll">{% include figures/hello-world-steps.svg %}{% include figures/hello-world-steps.narrow.svg %}</div><figcaption>The steps of a post: in a row on wide screens, in a column on phones.</figcaption></figure>

## Tabs

Alternatives that a reader picks between, such as the same table for two cases, can share one place as tabs. Mark each block with its label, `{: data-tab="Label"}` on the line right after it, and neighboring marked blocks become one tabbed view.[^readme] A figure or other HTML block takes the attribute on its tag, and `<div data-tab="Label" markdown="1">` makes several blocks one tab.

Light mode shows dark text on a pale background.
{: data-tab="Light"}

Dark mode shows pale text on a dark background.
{: data-tab="Dark"}

Choosing a label in one view chooses it in every view on the page that has it, so this table follows the paragraphs above:

| Color | Value |
|---|---|
| Background | `#fcfcfb` |
| Text | `#1c1c1e` |
{: data-tab="Light"}

| Color | Value |
|---|---|
| Background | `#111113` |
| Text | `#ececee` |
{: data-tab="Dark"}

Without JavaScript, every block shows under its label.

## Live numbers

A post can compute its numbers from a model that the reader can change. This post has a small one: Saving {% live x.deposit usd auto %} a month for {% live x.years %} years, at a yearly return of {% live x.rate pct 1 %}, grows to {% live balance usd auto %} from {% live paid usd auto %} paid in, or {% live real usd auto %} in today's money{% liveif beats_inflation %}, so the savings beat inflation{% endliveif %}{% liveif !beats_inflation %}, so inflation eats the return{% endliveif %}. Change a value in the panel below, and the text and the table follow.[^readme]

{% liveblock sets %}

{% liveblock table %}

{% liveblock panel %}

The model is in `code/hello-world/page.js`, and `live: hello-world` in the front matter points to it. The build fills in the defaults, so without JavaScript the page reads the same, with the panel turned off. The buttons above the table switch between sets of defaults, `SETS` in the model; a value you change in the panel stays as you set it.

## Links within the post

To link to a section, use its heading's anchor, as in [the math section](#math). kramdown builds the anchor from the heading, so renaming the heading changes it. To link to a single bullet, give the bullet an anchor of its own with `{:#name}` at its start:

- {:#example-bullet} This bullet has the anchor `example-bullet`.
- This one has none.

A link to it looks like [this](#example-bullet). Keep these anchors in plain ASCII: kramdown ignores an anchor with letters such as ş or ğ, and drops such letters from the anchors it builds out of headings.

## Updates

A post keeps a list of the changes a reader should know about. Each note goes into the `updates:` list in the front matter, in the same commit as the change it describes, and the build dates it and links it to that commit.[^readme] This post's own list, at the end, shows how it looks, and the update date under the title opens it. A commit that changes the text without a note shows up in the list as "Minor edits".

## What's next

To write another post, see ["Writing posts" in the README](https://github.com/ozankabak/ozankabak.github.io/blob/master/README.md#writing-posts).

[^aside]: Like this one. Leave a blank line before every footnote definition: after a footnote with bullets, kramdown can't read the next one without it.

[^readme]: The README of this site's repository, which explains how to write and publish posts.
    - **Long passages:** Its "5. Long passages" section shows both ways to mark a block.
    - **Tabs:** Its "6. Tabs" section says how blocks become one tabbed view.
    - **Live numbers:** Its "7. Live documents" section lists the tags and what the model's module exports.
    - **Updates:** Its "Updates" section gives the rules that tie each note to its commit.
