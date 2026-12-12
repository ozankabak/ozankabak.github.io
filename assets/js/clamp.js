// Clamps long blocks to three lines. Clicking a clamped block (or pressing
// Enter/Space on its "Show more" button, whose text comes from the page's
// language) expands or collapses it. Two ways to mark what to clamp:
//
// - A `clamp` class on any block in the text, set with kramdown's
//   attribute syntax: `{:.clamp}` on the line after a paragraph, or
//   `- {:.clamp} text` on a bullet. On a whole list, it clamps each item.
// - `collapse_sublists: true` in the front matter, which clamps every
//   nested list item (bullets under bullets), as on the About page.
//
// On a heading, `{:.clamp}` clamps its section instead: everything up to the
// next heading of the same or a higher level folds, leaving the heading with
// "…", and clicking the heading opens it. A link to a folded section or to
// something inside it, or the browser's find in page, opens it.
//
// Everything marked starts short. With an `open` class as well
// (`{:.clamp .open}`), it starts open instead, as if the reader had clicked it.
// A block that fits in three lines has nothing to open or close either way.
//
// The default layout loads this script only when a page uses either one.
// Blocks that fit in three lines stay as they are. The styles live here,
// so the feature never depends on a cached stylesheet.
(function () {
  var script = document.currentScript;
  var root = document.querySelector(".prose");
  if (!root) return;

  var HEADING = "h1, h2, h3, h4, h5, h6";
  root.querySelectorAll(".clamp").forEach(function (el) {
    if (el.matches(HEADING)) foldable(el);
  });
  if (root.querySelector(".fold-body")) {
    unfold(decodeURIComponent(location.hash.slice(1)));
    window.addEventListener("hashchange", function () { unfold(decodeURIComponent(location.hash.slice(1))); });
    document.addEventListener("click", function (event) {
      var a = event.target.closest && event.target.closest('a[href^="#"]');
      if (a) unfold(decodeURIComponent(a.getAttribute("href").slice(1)));
    }, true);
  }

  var items = [];
  function add(el) {
    if (items.indexOf(el) < 0) items.push(el);
  }
  root.querySelectorAll(".clamp").forEach(function (el) {
    if (el.matches(HEADING)) return;
    if (el.matches("ul, ol")) Array.prototype.forEach.call(el.children, add);
    else add(el);
  });
  if (script && script.dataset.sublists) {
    root.querySelectorAll("li > ul > li, li > ol > li").forEach(add);
  }
  if (!items.length) return;
  var showMore = (script && script.dataset.showMore) || "Show more";
  var showLess = (script && script.dataset.showLess) || "Show less";
  // `open` on the block itself, or on the list whose items it clamps.
  function startsOpen(el) {
    return el.classList.contains("open") || (el.matches("li") && el.parentElement.matches(".clamp.open"));
  }

  var style = document.createElement("style");
  style.textContent = [
    ".prose .clamped:not(.is-expanded) > .clamp-body { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; }",
    ".prose .clamped.is-collapsible { cursor: pointer; border-radius: 6px; transition: background-color .15s ease; }",
    ".prose .clamped.is-collapsible:hover { background: var(--surface); box-shadow: 0 0 0 4px var(--surface); }",
    ".prose .clamped:has(> .clamp-toggle:focus-visible) { outline: 2px solid var(--accent); outline-offset: 4px; }",
    ".prose .clamped > .clamp-toggle { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }"
  ].join("\n");
  document.head.appendChild(style);

  items.forEach(function (el) {
    // A paragraph can't hold a <div>, so its wrapper is a <span>.
    var body = document.createElement(el.matches("p") ? "span" : "div");
    body.className = "clamp-body";
    while (el.firstChild) body.appendChild(el.firstChild);
    el.appendChild(body);

    var button = document.createElement("button");
    button.type = "button";
    button.className = "clamp-toggle";
    button.hidden = true;
    button.setAttribute("aria-expanded", "false");
    button.textContent = showMore;
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      toggle(el);
    });
    el.appendChild(button);
    el.classList.add("clamped");

    // The browser scrolls a folded block's text to show a link target or a
    // focused link inside it (say, a footnote's backlink), which would hide
    // its first lines. Keep the text at its start, and open the block
    // instead (see `reveal` below).
    body.addEventListener("scroll", function () {
      if (!el.classList.contains("is-expanded")) body.scrollTop = 0;
    });
    body.addEventListener("focusin", function (event) {
      if (!event.target.matches(":focus-visible")) return; // keyboard focus only, not a click
      if (el.classList.contains("is-collapsible") && !el.classList.contains("is-expanded")) toggle(el);
    });

    el.addEventListener("click", function (event) {
      if (!el.classList.contains("is-collapsible")) return;
      if (event.target.closest("a, button")) return;
      var selection = window.getSelection && window.getSelection();
      if (selection && String(selection).length) return;
      event.stopPropagation(); // a clamped item inside a clamped item
      toggle(el);
    });
  });

  function toggle(el) {
    el.settled = true;
    var expanded = el.classList.toggle("is-expanded");
    var button = el.querySelector(":scope > .clamp-toggle");
    button.setAttribute("aria-expanded", String(expanded));
    button.textContent = expanded ? showLess : showMore;
  }

  function measure() {
    items.forEach(function (el) {
      if (el.classList.contains("is-expanded")) return;
      var body = el.firstElementChild;
      var overflows = body.scrollHeight > body.clientHeight + 1;
      el.classList.toggle("is-collapsible", overflows);
      el.querySelector(":scope > .clamp-toggle").hidden = !overflows;
      // A block that starts open opens the first time it is long enough to fold.
      if (overflows && !el.settled && startsOpen(el)) toggle(el);
    });
  }

  // A link to something inside a folded block opens the block first.
  function reveal() {
    var id = decodeURIComponent(location.hash.slice(1));
    var target = id && document.getElementById(id);
    var el = target && target.closest(".clamped");
    if (!el || el.classList.contains("is-expanded")) return;
    toggle(el);
    target.scrollIntoView();
  }

  measure();
  reveal();
  window.addEventListener("hashchange", reveal);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  var timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(measure, 100);
  });

  // A clamped heading: its section, up to the next heading of the same or a
  // higher level, folds behind a button that holds the heading's text.
  function foldable(heading) {
    if (!foldable.styled) {
      foldable.styled = true;
      var css = document.createElement("style");
      css.textContent = [
        ".prose .fold-toggle { font: inherit; color: inherit; letter-spacing: inherit; text-align: inherit; background: none; border: 0; padding: 0; cursor: pointer; }",
        ".prose .fold-toggle:hover { color: var(--accent); }",
        ".prose .fold-toggle:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; border-radius: 4px; }",
        ".prose .is-folded > .fold-toggle::after { content: \" …\"; color: var(--muted); }"
      ].join("\n");
      document.head.appendChild(css);
    }
    var level = +heading.tagName[1];
    var body = document.createElement("div");
    body.className = "fold-body";
    // Every node, not only elements: display math is bare text until MathJax renders it.
    var ends = function (n) { return n.nodeType === 1 && ((n.matches(HEADING) && +n.tagName[1] <= level) || n.matches(".footnotes")); };
    var next = heading.nextSibling;
    while (next && !ends(next)) {
      var after = next.nextSibling;
      body.appendChild(next);
      next = after;
    }
    heading.after(body);

    var button = document.createElement("button");
    button.type = "button";
    button.className = "fold-toggle";
    button.setAttribute("aria-expanded", "true");
    while (heading.firstChild) button.appendChild(heading.firstChild);
    heading.appendChild(button);

    function set(open) {
      heading.classList.toggle("is-folded", !open);
      button.setAttribute("aria-expanded", String(open));
      // "until-found": the browser's find in page still sees the text, and opens it.
      if (open) body.removeAttribute("hidden");
      else body.setAttribute("hidden", "until-found");
      // Blocks clamped inside a folded section had no size to measure until now.
      if (open && items) measure();
    }
    button.addEventListener("click", function () { set(heading.classList.contains("is-folded")); });
    body.addEventListener("beforematch", function () { set(true); });
    body.open = heading.open = function () { set(true); };
    if (!heading.classList.contains("open")) set(false);
  }

  // A link to a folded section, or to something inside one, opens it first.
  function unfold(id) {
    var target = id && document.getElementById(id);
    if (target && target.classList.contains("is-folded")) target.open();
    var body = target && target.closest(".fold-body[hidden]");
    if (body) body.open();
  }
})();
