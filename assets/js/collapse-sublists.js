// Clamps nested list items to three lines on pages that opt in with
// `collapse_sublists: true` in their front matter. Clicking an item (or
// pressing Enter/Space on its "Show more" button, whose text comes from the
// page's language) expands or collapses it.
// The styles live here, so the feature never depends on a cached stylesheet.
(function () {
  var root = document.querySelector(".prose[data-collapse-sublists]");
  if (!root) return;

  var items = Array.prototype.slice.call(root.querySelectorAll("li > ul > li, li > ol > li"));
  if (!items.length) return;
  var showMore = root.dataset.showMore || "Show more";
  var showLess = root.dataset.showLess || "Show less";

  var style = document.createElement("style");
  style.textContent = [
    ".prose li.clamp:not(.is-expanded) > .clamp-body { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; }",
    ".prose li.clamp.is-collapsible { cursor: pointer; border-radius: 6px; transition: background-color .15s ease; }",
    ".prose li.clamp.is-collapsible:hover { background: var(--surface); box-shadow: 0 0 0 4px var(--surface); }",
    ".prose li.clamp:has(> .clamp-toggle:focus-visible) { outline: 2px solid var(--accent); outline-offset: 4px; }",
    ".prose li.clamp > .clamp-toggle { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }"
  ].join("\n");
  document.head.appendChild(style);

  items.forEach(function (li) {
    var body = document.createElement("div");
    body.className = "clamp-body";
    while (li.firstChild) body.appendChild(li.firstChild);
    li.appendChild(body);

    var button = document.createElement("button");
    button.type = "button";
    button.className = "clamp-toggle";
    button.hidden = true;
    button.setAttribute("aria-expanded", "false");
    button.textContent = showMore;
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      toggle(li);
    });
    li.appendChild(button);
    li.classList.add("clamp");

    li.addEventListener("click", function (event) {
      if (!li.classList.contains("is-collapsible")) return;
      if (event.target.closest("a, button")) return;
      var selection = window.getSelection && window.getSelection();
      if (selection && String(selection).length) return;
      toggle(li);
    });
  });

  function toggle(li) {
    var expanded = li.classList.toggle("is-expanded");
    var button = li.querySelector(":scope > .clamp-toggle");
    button.setAttribute("aria-expanded", String(expanded));
    button.textContent = expanded ? showLess : showMore;
  }

  function measure() {
    items.forEach(function (li) {
      if (li.classList.contains("is-expanded")) return;
      var body = li.firstElementChild;
      var overflows = body.scrollHeight > body.clientHeight + 1;
      li.classList.toggle("is-collapsible", overflows);
      li.querySelector(":scope > .clamp-toggle").hidden = !overflows;
    });
  }

  measure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  var timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(measure, 100);
  });
})();
