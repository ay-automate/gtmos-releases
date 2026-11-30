/* Shared behaviour: theme toggle, copy buttons, menu, search, section nav. No dependencies, no requests
   except search-index.json from this site, loaded the first time search opens. */
(function () {
  var KEY = "gtmos-theme";
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var t = stored();
  if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);

  function current() {
    var a = document.documentElement.getAttribute("data-theme");
    if (a) return a;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function root() { return document.documentElement.getAttribute("data-root") || ""; }

  document.addEventListener("DOMContentLoaded", function () {
    /* theme */
    var btn = document.querySelector(".theme-btn");
    if (btn) {
      var sync = function () {
        var d = current() === "dark";
        btn.setAttribute("aria-pressed", String(d));
        btn.setAttribute("aria-label", d ? "Switch to light theme" : "Switch to dark theme");
        btn.textContent = d ? "☀" : "☾";
      };
      sync();
      btn.addEventListener("click", function () {
        var n = current() === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", n);
        save(n); sync();
      });
    }

    /* copy buttons */
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-copy]");
      if (!b) return;
      var text = b.getAttribute("data-copy");
      var done = function () {
        var old = b.textContent; b.textContent = "Copied"; b.setAttribute("data-done", "");
        setTimeout(function () { b.textContent = old; b.removeAttribute("data-done"); }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); });
      } else { fallback(text); done(); }
    });
    function fallback(text) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }

    /* menu (narrow screens) */
    var menu = document.querySelector(".menu-btn");
    var nav = document.getElementById("site-nav");
    if (menu && nav) {
      menu.addEventListener("click", function () {
        var open = menu.getAttribute("aria-expanded") !== "true";
        menu.setAttribute("aria-expanded", String(open));
        nav.classList.toggle("open", open);
      });
    }

    /* section nav: open on wide screens, a closed drawer on phones */
    var side = document.querySelector(".side-details");
    if (side && window.matchMedia) {
      var mq = matchMedia("(max-width: 860px)");
      var place = function () { if (mq.matches) side.removeAttribute("open"); else side.setAttribute("open", ""); };
      place();
      if (mq.addEventListener) mq.addEventListener("change", place);
    }

    /* "On this page": mark the section in view */
    var toc = document.querySelectorAll(".doc-toc a[href^='#']");
    if (toc.length && "IntersectionObserver" in window) {
      var map = {};
      Array.prototype.forEach.call(toc, function (a) { map[decodeURIComponent(a.getAttribute("href").slice(1))] = a; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var a = map[en.target.id]; if (!a) return;
          Array.prototype.forEach.call(toc, function (x) { x.classList.remove("on"); });
          a.classList.add("on");
        });
      }, { rootMargin: "-90px 0px -70% 0px" });
      Object.keys(map).forEach(function (id) { var h = document.getElementById(id); if (h) io.observe(h); });
    }

    /* search */
    var dlg = document.getElementById("search-dialog");
    var input = document.getElementById("search-input");
    var list = document.getElementById("search-results");
    var sbtn = document.querySelector(".search-btn");
    if (!dlg || !input || !list || typeof dlg.showModal !== "function") { if (sbtn) sbtn.hidden = true; return; }
    var index = null, loading = null;
    function load() {
      if (index) return Promise.resolve();
      if (loading) return loading;
      loading = fetch(root() + "search-index.json").then(function (r) { return r.json(); }).then(function (d) {
        index = d.map(function (e) { return { e: e, t: (e.t || "").toLowerCase(), h: (e.h || "").toLowerCase(), x: (e.x || "").toLowerCase() }; });
      }).catch(function () { index = []; });
      return loading;
    }
    function open() { load(); if (!dlg.open) dlg.showModal(); input.focus(); input.select(); if (input.value) run(); }
    if (sbtn) sbtn.addEventListener("click", open);
    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      if (e.key === "/" && !dlg.open && !/INPUT|TEXTAREA|SELECT/.test(tag) && !e.target.isContentEditable) { e.preventDefault(); open(); }
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    function words(q) { return q.toLowerCase().replace(/[^\w.@/:-]+/g, " ").split(" ").filter(function (w) { return w.length > 1; }); }
    function mark(text, ws) {
      var frag = document.createDocumentFragment();
      if (!ws.length) { frag.appendChild(document.createTextNode(text)); return frag; }
      var re = new RegExp("(" + ws.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")", "gi");
      var last = 0, m;
      while ((m = re.exec(text))) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var k = document.createElement("mark"); k.textContent = m[0]; frag.appendChild(k);
        last = m.index + m[0].length;
        if (m[0].length === 0) re.lastIndex++;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      return frag;
    }
    function snippet(x, ws) {
      var lx = x.toLowerCase(), at = -1;
      for (var i = 0; i < ws.length && at < 0; i++) at = lx.indexOf(ws[i]);
      var s = Math.max(0, at - 60);
      return (s ? "…" : "") + x.slice(s, s + 180) + (x.length > s + 180 ? "…" : "");
    }
    function run() {
      var q = input.value.trim();
      list.textContent = "";
      if (q.length < 2) return;
      if (!index) { load().then(run); return; }
      var ws = words(q), phrase = q.toLowerCase();
      var hits = [];
      for (var i = 0; i < index.length; i++) {
        var it = index[i], score = 0, ok = true;
        for (var j = 0; j < ws.length; j++) {
          var w = ws[j], s = 0;
          if (it.t.indexOf(w) >= 0) s += 6;
          if (it.h.indexOf(w) >= 0) s += 4;
          if (it.x.indexOf(w) >= 0) s += 1;
          if (!s) { ok = false; break; }
          score += s;
        }
        if (!ok) continue;
        if (phrase.length > 6 && (it.x.indexOf(phrase) >= 0 || it.h.indexOf(phrase) >= 0)) score += 20;
        if (it.e.k === "message") score += 2;
        hits.push({ s: score, e: it.e });
      }
      hits.sort(function (a, b) { return b.s - a.s; });
      hits = hits.slice(0, 25);
      if (!hits.length) {
        var li = document.createElement("li"); li.className = "none";
        li.textContent = "Nothing found. Try fewer words, or the exact message you see.";
        list.appendChild(li); return;
      }
      hits.forEach(function (h) {
        var e = h.e, li = document.createElement("li"), a = document.createElement("a");
        a.href = root() + e.u;
        var s = document.createElement("span"); s.className = "r-s"; s.textContent = e.s + (e.h ? " / " + e.t : ""); a.appendChild(s);
        var tt = document.createElement("span"); tt.className = "r-t"; tt.appendChild(mark(e.h || e.t, ws)); a.appendChild(tt);
        if (e.x) { var x = document.createElement("span"); x.className = "r-x"; x.appendChild(mark(snippet(e.x, ws), ws)); a.appendChild(x); }
        a.addEventListener("click", function () { dlg.close(); });
        li.appendChild(a); list.appendChild(li);
      });
    }
    var timer;
    input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 80); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || (e.key === "Enter" && list.querySelector("a"))) {
        var first = list.querySelector("a"); if (first) { e.preventDefault(); if (e.key === "Enter") first.click(); else first.focus(); }
      }
    });
    list.addEventListener("keydown", function (e) {
      var a = e.target.closest && e.target.closest("a"); if (!a) return;
      var li = a.parentNode;
      if (e.key === "ArrowDown" && li.nextSibling) { e.preventDefault(); li.nextSibling.querySelector("a").focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); if (li.previousSibling) li.previousSibling.querySelector("a").focus(); else input.focus(); }
    });
  });
})();
