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
// The default layout loads this script only when a page uses either one.
// Blocks that fit in three lines stay as they are. The styles live here,
// so the feature never depends on a cached stylesheet.
(function () {
  var script = document.currentScript;
  var root = document.querySelector(".prose");
  if (!root) return;

  var items = [];
  function add(el) {
    if (items.indexOf(el) < 0) items.push(el);
  }
  root.querySelectorAll(".clamp").forEach(function (el) {
    if (el.matches("ul, ol")) Array.prototype.forEach.call(el.children, add);
    else add(el);
  });
  if (script && script.dataset.sublists) {
    root.querySelectorAll("li > ul > li, li > ol > li").forEach(add);
  }
  if (!items.length) return;
  var showMore = (script && script.dataset.showMore) || "Show more";
  var showLess = (script && script.dataset.showLess) || "Show less";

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
})();
