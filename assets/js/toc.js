// Table of contents for long posts, turned on with `toc: true` in front matter.
// It lists the post's second-level headings, after an entry for the opening
// that leads back to the top, in one of two places:
// - On a screen wide enough to leave room beside the text, a list in the left
//   margin, with the section being read marked.
// - On a narrower screen, a thin bar that appears at the top once the reader
//   scrolls past the post's title. It names the section being read and shows
//   how far down the page they are; tapping it opens the list. When the reader
//   zooms in, the bar follows the zoomed view, so it stays in sight.
// CSS decides which of the two shows. Without JavaScript, and in feeds, there
// is nothing: the post reads as before.
(function () {
  var script = document.currentScript;
  var label = (script && script.dataset.label) || "Contents";
  var intro = (script && script.dataset.intro) || "Introduction";

  function init() {
    var prose = document.querySelector(".prose");
    if (!prose) return;
    var headings = [].filter.call(prose.querySelectorAll("h2[id]"), function (h) {
      return !h.closest(".footnotes");
    });
    if (headings.length < 2) return;
    document.documentElement.classList.add("has-toc");

    var links = [];
    function list() {
      var ol = document.createElement("ol");
      function add(href, text, id) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = href;
        a.textContent = text;
        a.dataset.id = id;
        li.appendChild(a);
        ol.appendChild(li);
        links.push(a);
      }
      // "#top" scrolls to the top of the page when no element has that id.
      add("#top", intro, "");
      headings.forEach(function (h) { add("#" + h.id, h.textContent.trim(), h.id); });
      return ol;
    }

    var side = document.createElement("nav");
    side.className = "toc-side";
    side.setAttribute("aria-label", label);
    var title = document.createElement("div");
    title.className = "toc-title";
    title.textContent = label;
    side.appendChild(title);
    side.appendChild(list());

    var header = document.querySelector(".post-header") || headings[0];

    var bar = document.createElement("nav");
    bar.className = "toc-bar";
    bar.setAttribute("aria-label", label);
    var button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", "toc-sheet");
    var lab = document.createElement("span");
    lab.className = "toc-label";
    lab.textContent = label + ":";
    var current = document.createElement("span");
    current.className = "toc-current";
    var chevron = document.createElement("span");
    chevron.className = "toc-chevron";
    chevron.setAttribute("aria-hidden", "true");
    button.append(lab, current, chevron);
    var sheet = document.createElement("div");
    sheet.className = "toc-sheet";
    sheet.id = "toc-sheet";
    sheet.appendChild(list());
    var progress = document.createElement("div");
    progress.className = "toc-progress";
    bar.append(button, sheet, progress);

    document.body.append(side, bar);

    function setOpen(open) {
      bar.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
    }
    button.addEventListener("click", function () { setOpen(!bar.classList.contains("is-open")); });
    sheet.addEventListener("click", function (event) { if (event.target.closest("a")) setOpen(false); });
    document.addEventListener("click", function (event) { if (!bar.contains(event.target)) setOpen(false); });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && bar.classList.contains("is-open")) { setOpen(false); button.focus(); }
    });

    // A fixed bar sits at the top of the layout viewport. When the reader
    // zooms in, the part they see can be lower down, which leaves the bar out
    // of sight, so it moves to the top of the visible part instead, and that
    // top is what the bar measures from.
    var vv = window.visualViewport;
    function viewTop() { return vv && vv.scale > 1.01 ? vv.offsetTop : 0; }
    function follow() {
      var zoomed = vv.scale > 1.01;
      bar.style.top = zoomed ? vv.offsetTop + "px" : "";
      bar.style.left = zoomed ? vv.offsetLeft + "px" : "";
      bar.style.right = zoomed ? "auto" : "";
      bar.style.width = zoomed ? vv.width + "px" : "";
    }

    // The section being read is the last one whose heading has passed the top.
    var ticking = false;
    function update() {
      ticking = false;
      if (vv) follow();
      var top = viewTop();
      var offset = top + bar.offsetHeight + 16;
      var cur = null;
      headings.forEach(function (h) { if (h.getBoundingClientRect().top < offset + 1) cur = h; });
      var curId = cur ? cur.id : "";
      links.forEach(function (a) {
        var on = a.dataset.id === curId;
        a.classList.toggle("is-current", on);
        if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
      current.textContent = cur ? cur.textContent.trim() : intro;
      var shown = header.getBoundingClientRect().bottom < top;
      bar.classList.toggle("is-shown", shown);
      if (!shown) setOpen(false);
      var root = document.documentElement;
      var max = root.scrollHeight - root.clientHeight;
      progress.style.width = (max > 0 ? Math.min(100, 100 * root.scrollTop / max) : 0) + "%";
    }
    function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    if (vv) {
      vv.addEventListener("scroll", schedule);
      vv.addEventListener("resize", schedule);
    }
    update();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
