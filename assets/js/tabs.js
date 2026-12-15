// Shows alternatives as tabs: neighboring blocks marked with a `data-tab` label become one
// tabbed view, with one button per label. Mark any block with kramdown's attribute syntax,
// `{: data-tab="Label"}` on the line after a paragraph, table or list, or write the attribute
// on an HTML block such as a figure. For a tab of several blocks, wrap them in
// `<div data-tab="Label" markdown="1">…</div>`.
//
// Choosing a label shows it in every tabbed view on the page that has it, so the views stay
// on the same alternative. Without JavaScript, every block shows with its label above it
// (main.css). The default layout loads this script only when a page uses `data-tab`; the
// styles live here, so the feature never depends on a cached stylesheet.
(function () {
  var root = document.querySelector(".prose");
  if (!root || !root.querySelector("[data-tab]")) return;
  var style = document.createElement("style");
  style.textContent = [
    ".prose .tab-panel[hidden] { display: none !important; }",
    ".prose .tab-list { display: flex; flex-wrap: wrap; gap: .25rem; margin: 1.5rem 0 .75rem; border-bottom: 1px solid var(--border); }",
    // Every panel sits right under its list, not only the first: a later one follows a hidden panel.
    ".prose .tab-list ~ .tab-panel { margin-top: 0; }",
    ".prose .tab-list button { font: inherit; font-size: .9rem; padding: .35rem .8rem; margin-bottom: -1px; color: var(--muted); background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; }",
    ".prose .tab-list button:hover { color: var(--text); }",
    ".prose .tab-list button[aria-selected=true] { color: var(--accent); border-bottom-color: var(--accent); font-weight: 600; }",
    ".prose .tab-list button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 4px; }"
  ].join("\n");
  document.head.appendChild(style);

  // Neighboring marked blocks form one group.
  var groups = [];
  root.querySelectorAll("[data-tab]").forEach(function (el) {
    var prev = el.previousElementSibling, last = groups[groups.length - 1];
    if (last && prev === last[last.length - 1]) last.push(el);
    else groups.push([el]);
  });

  var tabs = []; // every tab button on the page
  function select(label) {
    tabs.forEach(function (b) {
      if (b.parentNode.labels.indexOf(label) < 0) return; // views without it keep their choice
      var on = b.textContent === label;
      b.setAttribute("aria-selected", on);
      b.tabIndex = on ? 0 : -1;
      b.panel.hidden = !on;
    });
  }

  groups.forEach(function (panels, g) {
    var list = document.createElement("div");
    list.className = "tab-list";
    list.setAttribute("role", "tablist");
    list.labels = [];
    panels.forEach(function (panel, i) {
      var b = document.createElement("button"), id = "tab-" + g + "-" + i;
      b.type = "button";
      b.id = id;
      b.setAttribute("role", "tab");
      b.textContent = panel.dataset.tab;
      b.panel = panel;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", id);
      panel.classList.add("tab-panel");
      b.addEventListener("click", function () { select(b.textContent); });
      b.addEventListener("keydown", function (e) {
        var step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        var all = list.children, next = all[(i + step + all.length) % all.length];
        next.click();
        next.focus();
      });
      list.labels.push(b.textContent);
      list.appendChild(b);
      tabs.push(b);
    });
    panels[0].parentNode.insertBefore(list, panels[0]);
    list.querySelectorAll("button").forEach(function (b, i) {
      b.setAttribute("aria-selected", i === 0);
      b.tabIndex = i === 0 ? 0 : -1;
      b.panel.hidden = i !== 0;
    });
  });
})();
