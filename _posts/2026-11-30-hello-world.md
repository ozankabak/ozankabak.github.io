---
layout: post
title: "Hello, world"
date: 2026-11-30 09:00:00
description: "A first post, and a working example of everything a post can use."
tags: [meta, writing]
hidden: true   # reference post for the author; not listed anywhere
# image: /assets/images/posts/hello-world/cover.jpg   # optional social preview (.jpg/.png)
---

This is the first post on the new site. It doubles as a reference: copy this file, rename it, and replace the text.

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

## What's next

To write another post, see ["Writing posts" in the README](https://github.com/ozankabak/ozankabak.github.io/blob/master/README.md#writing-posts).
