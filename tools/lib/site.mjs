/*
 * site.mjs: the shared page shell of the GTM OS docs site (head, header, footer, search dialog).
 * Used by tools/build-docs.mjs and tools/render-release.mjs. Node 18+, no dependencies.
 * Every path is relative (`root` is "" for a page in docs/, "../" one folder down), so the site
 * works from GitHub Pages and from a local folder alike.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { esc } from "./markdown.mjs";

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const SITE = JSON.parse(readFileSync(join(REPO, "docs-src", "site.json"), "utf8"));

/** The primary navigation: the doc sections, then Releases and Videos. */
export function navItems() {
  return [
    ...SITE.sections.map((s) => ({ key: s.key, label: s.label, href: `${s.key}/index.html` })),
    { key: "releases", label: "Releases", href: "releases/index.html" },
    { key: "videos", label: "Videos", href: "videos/index.html" },
  ];
}

/** Absolute URL of a path inside docs/. */
export const abs = (path) => SITE.base + path.replace(/^\/+/, "").replace(/(^|\/)index\.html$/, "$1");

export function head({ title, description, path, root = "", type = "article", jsonld = [], mermaid = false, noindex = false, extraHead = "", fullTitle = null }) {
  const full = fullTitle || (path === "index.html" ? title : `${title} | GTM OS docs`);
  const canonical = abs(path);
  const ld = jsonld.length ? `\n<script type="application/ld+json">${JSON.stringify(jsonld.length === 1 ? jsonld[0] : { "@context": "https://schema.org", "@graph": jsonld.map(({ "@context": _, ...x }) => x) }).replace(/</g, "\\u003c")}</script>` : "";
  return `<!doctype html>
<html lang="en" data-root="${root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="light dark">${noindex ? '\n<meta name="robots" content="noindex">' : ""}
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" type="image/png" sizes="32x32" href="${root}assets/brand/favicon-32.png">
<link rel="apple-touch-icon" href="${root}assets/brand/apple-touch-icon.png">
<link rel="alternate" type="text/plain" title="llms.txt" href="${root}llms.txt">
<meta property="og:type" content="${type === "website" ? "website" : "article"}">
<meta property="og:site_name" content="GTM OS">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${abs("assets/brand/og-image.png")}">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta property="og:image:alt" content="The GTM OS logo: gtm, go to market os">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${abs("assets/brand/og-image.png")}">
<link rel="stylesheet" href="${root}assets/fonts.css">
<link rel="stylesheet" href="${root}assets/site.css">
<script src="${root}assets/site.js"></script>
<script src="${root}assets/release-status.js"></script>
<script src="${root}assets/release-banner.js"></script>${extraHead ? `\n${extraHead}` : ""}${mermaid ? `\n<script src="${root}assets/vendor/mermaid.min.js" defer></script>` : ""}${ld}
</head>`;
}

export function header({ root = "", active = "", bodyAttrs = "" }) {
  const links = navItems()
    .map((n) => `<a href="${root}${n.href}"${n.key === active ? ' aria-current="page"' : ""}>${n.label}</a>`)
    .join("\n      ");
  return `<body${bodyAttrs ? " " + bodyAttrs : ""}>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap hdr">
    <a class="brand" href="${root}index.html" aria-label="GTM OS home">
      <img class="logo logo-on-light" src="${root}assets/brand/lockup-on-light-176.png" srcset="${root}assets/brand/lockup-on-light-176.png 1x, ${root}assets/brand/lockup-on-light-320.png 2x" width="78" height="36" alt="GTM OS">
      <img class="logo logo-on-dark" src="${root}assets/brand/lockup-on-dark-176.png" srcset="${root}assets/brand/lockup-on-dark-176.png 1x, ${root}assets/brand/lockup-on-dark-320.png 2x" width="75" height="36" alt="GTM OS">
    </a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="site-nav" id="site-nav" aria-label="Primary">
      ${links}
    </nav>
    <div class="hdr-tools">
      <button class="search-btn" type="button" aria-label="Search the docs" aria-haspopup="dialog" aria-controls="search-dialog"><span>Search</span> <kbd>/</kbd></button>
      <button class="theme-btn" type="button" aria-label="Switch theme" aria-pressed="false"></button>
    </div>
  </div>
</header>`;
}

export function footer({ root = "", note = "" }) {
  const cols = navItems().map((n) => `<li><a href="${root}${n.href}">${n.label}</a></li>`).join("");
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="foot-brand">
      <p><b>GTM OS.</b> This site holds releases and documentation only.</p>
      ${note ? `<p>${note}</p>` : ""}
      <p>Written for GTM OS ${esc(SITE.version)}. <a href="${SITE.repo}">Source of this site on GitHub</a>. <a href="${SITE.repo}/issues">Ask for help or report a problem</a>.</p>
    </div>
    <nav aria-label="Footer">
      <ul class="foot-links">${cols}</ul>
      <ul class="foot-links foot-small"><li><a href="${root}llms.txt">llms.txt</a></li><li><a href="${root}sitemap.xml">Sitemap</a></li><li><a href="${root}releases.json">Release list</a></li></ul>
    </nav>
  </div>
</footer>
<dialog class="search-dialog" id="search-dialog" aria-label="Search the docs">
  <form method="dialog" class="search-form" role="search">
    <label class="sr" for="search-input">Search the docs</label>
    <input id="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Search the docs, or paste the message on your screen" aria-describedby="search-help" aria-controls="search-results">
    <button class="search-close" type="submit" aria-label="Close search">Esc</button>
  </form>
  <p id="search-help" class="search-help">Type at least two letters. Results come from every page, the release notes and the video titles.</p>
  <ul id="search-results" class="search-results" aria-live="polite"></ul>
</dialog>
</body>
</html>
`;
}

/** BreadcrumbList JSON-LD and HTML for a page. */
export function breadcrumbs(items) {
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, ...(it.path != null ? { item: abs(it.path) } : {}) })),
  };
  return ld;
}
