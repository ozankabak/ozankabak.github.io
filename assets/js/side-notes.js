// Side notes. A marker's note shows next to the text: in the right margin
// when the window is wide enough, otherwise in a box under the marker. Each
// marker is a link to the full text further down the page, which stays as it
// is, so without this script, or in a browser without popovers, the marker
// still works as a plain link. Two kinds of marker use it:
//
// - A footnote marker shows its footnote. A shared footnote (an intro plus
//   one bullet per citing place) shows only its intro and the bullet for the
//   marker the reader is on. The footnote_backlinks plugin puts each place's
//   backlink inside its bullet, which is how the bullet is found.
// - The "Updated" date of a post shows its list of updates, from the
//   Updates section at the end of its text. On a page, where the list sits
//   right under the date, clicking the date opens and closes that list
//   instead (see the end of this file).
//
// Clicking or tapping a marker opens its note, and clicking it again closes
// it; so does a click anywhere outside the note, or Escape. With a mouse,
// hovering opens the note until the pointer leaves. The marker itself no
// longer jumps down the page; the note's last line links there instead.
// Tab moves from a marker into its open note.
(function () {
  var script = document.currentScript;
  // Pages without a .prose block (the home page, the blog list) use <main>.
  var prose = document.querySelector(".prose") || document.querySelector("main");
  if (!prose) return;

  function target(marker) {
    return document.getElementById(decodeURIComponent(marker.getAttribute("href").slice(1)));
  }

  function footnote(marker) {
    var refId = marker.parentNode.id;
    var note = target(marker);
    if (!note) return null;
    var out = document.createElement("div");
    var list = note.querySelector(":scope > ul");
    var item = null;
    if (list) {
      list.querySelectorAll(":scope > li").forEach(function (li) {
        if (li.querySelector('a.reversefootnote[href="#' + CSS.escape(refId) + '"]')) item = li;
      });
    }
    Array.prototype.forEach.call(note.children, function (child) {
      if (child === list && item) {
        var p = document.createElement("p");
        p.innerHTML = item.innerHTML;
        out.appendChild(p);
      } else {
        out.appendChild(child.cloneNode(true));
      }
    });
    out.querySelectorAll("a.reversefootnote").forEach(function (a) { a.remove(); });
    return out;
  }

  function updates(marker) {
    var section = target(marker);
    var list = section && section.querySelector("ul");
    if (!list) return null;
    var out = document.createElement("div");
    out.appendChild(list.cloneNode(true));
    return out;
  }

  var markers = [];
  prose.querySelectorAll('sup[id^="fnref:"] > a.footnote').forEach(function (m) {
    markers.push({ el: m, content: footnote, label: (script && script.dataset.notes) || "Notes" });
  });
  var pageUpdates = document.querySelector(".post-updates.on-target");
  if (!pageUpdates) {
    document.querySelectorAll("a.updates-link").forEach(function (m) {
      markers.push({ el: m, content: updates, label: (script && script.dataset.updates) || "Updates" });
    });
  }
  if (markers.length) sideNotes();
  if (pageUpdates) pageList(pageUpdates);

  // The note is a popover: the browser keeps it above everything else, puts it
  // right after its marker in the Tab order (showPopover's `source`), and
  // closes it on Escape or a click outside. A browser without popovers
  // leaves the markers as plain links.
  function sideNotes() {
    if (!HTMLElement.prototype.hasOwnProperty("popover")) return;
    var box = document.createElement("aside");
    box.className = "side-note";
    box.setAttribute("role", "note");
    box.popover = "auto";
    document.body.appendChild(box);

    // current: the marker whose note is open. pinned: the marker last
    // clicked; its note stays open when the pointer or focus leaves. With a
    // mouse, hovering has already opened the note, so the first click keeps
    // it open and the second closes it.
    var current = null, pinned = null, hideTimer = null, showTimer = null;
    var canHover = window.matchMedia("(hover: hover)").matches;

    function isOpen() { return box.matches(":popover-open"); }

    function place(marker) {
      var r = marker.getBoundingClientRect();
      var pr = prose.getBoundingClientRect();
      var gap = 32, width = 288;
      var sx = window.scrollX, sy = window.scrollY;
      box.classList.remove("below");
      if (window.innerWidth - pr.right >= width + gap + 16) {
        box.style.width = width + "px";
        box.style.left = (pr.right + gap + sx) + "px";
        box.style.top = (r.top + sy - 4) + "px";
        return;
      }
      box.classList.add("below");
      var w = Math.min(pr.width, 448);
      box.style.width = w + "px";
      var left = Math.max(pr.left, Math.min(r.left - 16, pr.right - w));
      box.style.left = (left + sx) + "px";
      box.style.top = (r.bottom + sy + 6) + "px";
      var h = box.offsetHeight;
      if (r.bottom + 6 + h > window.innerHeight && r.top - 6 - h > 0) {
        box.style.top = (r.top + sy - 6 - h) + "px";
      }
    }

    // Returns whether the note is open.
    function show(m) {
      clearTimeout(hideTimer);
      if (pinned !== m.el) pinned = null;
      if (current === m.el && isOpen()) return true;
      var c = m.content(m.el);
      if (!c) return false;
      // The last line links to the full text further down the page.
      var more = document.createElement("p");
      more.className = "side-note-more";
      var link = document.createElement("a");
      link.href = m.el.getAttribute("href");
      link.textContent = "↓ " + m.label;
      // Closes the note even when the address already ends in this link's
      // target, where following it fires no hashchange.
      link.addEventListener("click", hide);
      more.appendChild(link);
      c.appendChild(more);
      // Reopened, not refilled, for another marker, so that it follows that
      // marker in the Tab order.
      if (isOpen()) box.hidePopover();
      box.replaceChildren(c);
      box.showPopover({ source: m.el });
      if (current && current !== m.el) current.setAttribute("aria-expanded", "false");
      current = m.el;
      current.setAttribute("aria-expanded", "true");
      place(m.el);
      return true;
    }

    function hide() {
      if (isOpen()) box.hidePopover();
    }

    // Closing a note that holds focus gives focus back to its marker; that
    // focus mustn't open the note again.
    var closing = false;
    box.addEventListener("beforetoggle", function (e) {
      if (e.newState !== "closed") return;
      closing = true;
      setTimeout(function () { closing = false; });
    });

    // However the note closes (here, Escape or a click outside), forget it.
    box.addEventListener("toggle", function (e) {
      if (e.newState !== "closed") return;
      if (current) current.setAttribute("aria-expanded", "false");
      current = null;
      pinned = null;
    });

    function hideSoon() {
      clearTimeout(showTimer);
      if (pinned) return; // a clicked note stays until the reader closes it
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        // Not while the pointer or focus is in the note, say on its link.
        if (!box.matches(":hover") && !box.contains(document.activeElement)) hide();
      }, 250);
    }

    markers.forEach(function (m) {
      var el = m.el;
      el.setAttribute("aria-expanded", "false");
      if (canHover) {
        el.addEventListener("mouseenter", function () {
          clearTimeout(hideTimer);
          showTimer = setTimeout(function () { show(m); }, 120);
        });
        el.addEventListener("mouseleave", hideSoon);
        el.addEventListener("focus", function () { if (!closing) show(m); });
        el.addEventListener("blur", hideSoon);
      }
      // A click or tap opens the note, and a second one closes it. Whether it
      // was open is read on pointerdown: a browser that can't tie the note to
      // its marker closes it as a click outside before the click arrives.
      var wasOpen = null;
      el.addEventListener("pointerdown", function () { wasOpen = pinned === el && isOpen(); });
      el.addEventListener("click", function (e) {
        e.preventDefault();
        clearTimeout(showTimer);
        var open = wasOpen === null ? pinned === el && isOpen() : wasOpen;
        wasOpen = null;
        if (open) hide();
        else if (show(m)) pinned = el;
      });
    });

    box.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
    box.addEventListener("mouseleave", hideSoon);
    box.addEventListener("focusout", hideSoon);
    window.addEventListener("resize", function () { if (current && isOpen()) place(current); });
    window.addEventListener("hashchange", hide);
  }

  // On a page, the list of updates under the dates stays hidden until the
  // reader clicks the update date, and a second click hides it again (see
  // .post-updates.on-target in main.css). A link to #post-updates opens it.
  function pageList(section) {
    var openOnHash = function () { if (location.hash === "#post-updates") section.classList.add("open"); };
    openOnHash();
    window.addEventListener("hashchange", openOnHash);
    document.querySelectorAll("a.updates-link").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        if (section.classList.toggle("open")) section.scrollIntoView({ block: "nearest" });
      });
    });
  }
})();
