#!/usr/bin/env node
/*
 * build-docs.mjs: build the documentation site from docs-src/ into docs/. Node 18+, no dependencies.
 *
 *   node tools/build-docs.mjs                       build every page and the site files
 *   node tools/build-docs.mjs --check               build in memory, write nothing; exit 1 if a file is out of
 *                                                   date, a link or anchor is broken, or a house rule fails
 *   node tools/build-docs.mjs --check --names-file <path>
 *                                                   also fail on any name listed in that file (one per line).
 *                                                   Keep that file OUTSIDE this public repo.
 *
 * What it writes (all inside docs/):
 *   <section>/<page>.html and <section>/<page>.md  every page in docs-src (the .md is the clean source for agents)
 *   <section>/index.html                           a landing page per section (docs-src/<section>/index.md if present)
 *   index.html                                     the home page
 *   releases/index.html                            every release, with its status
 *   404.html, search-index.json, sitemap.xml, llms.txt, llms-full.txt
 *
 * What it never touches: releases.json and its signature, release-<version>.html (tools/render-release.mjs
 * builds those), the videos pages and media, fonts and vendor files.
 *
 * Authoring rules: docs-src/README.md.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { esc, parseFrontmatter, renderMarkdown } from "./lib/markdown.mjs";
import { abs, breadcrumbs, footer, head, header, navItems, REPO, SITE } from "./lib/site.mjs";

const SRC = join(REPO, "docs-src");
const OUT = join(REPO, "docs");
const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const namesFileArg = args.includes("--names-file") ? args[args.indexOf("--names-file") + 1] : process.env.GTMOS_DOCS_NAMES_FILE;

const problems = [];
const problem = (where, msg) => problems.push(`${where}: ${msg}`);
const outputs = new Map(); // docs-relative path -> content
const emit = (path, content) => outputs.set(path, content);
const toPosix = (p) => p.split("\\").join("/");
const rootOf = (outPath) => "../".repeat(outPath.split("/").length - 1);
const relFrom = (fromOut, toPath) => {
  const r = posix.relative(posix.dirname(fromOut), toPath);
  return r || posix.basename(toPath);
};
const SECTION_KEYS = SITE.sections.map((s) => s.key);
const sectionLabel = (k) => (SITE.sections.find((s) => s.key === k) || { label: k }).label;
const fmtDate = (d) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || "");
  if (!m) return d || "";
  return `${+m[3]} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][+m[2] - 1]} ${m[1]}`;
};

/* ------------------------------------------------------------ release state */
const statusText = readFileSync(join(OUT, "assets", "release-status.js"), "utf8");
const STATUS = {
  version: (statusText.match(/version:\s*"([^"]+)"/) || [])[1],
  published: /published:\s*true/.test(statusText),
};
const RELEASE_LIST = JSON.parse(readFileSync(join(OUT, "releases.json"), "utf8"));
const cmpVer = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
const latestPublished = STATUS.published ? STATUS.version : RELEASE_LIST.releases.filter((r) => r.channel === "stable").map((r) => r.version).sort(cmpVer).pop();
function releaseState(v) {
  if (cmpVer(v, latestPublished) <= 0) return "published";
  if (v === STATUS.version && !STATUS.published) return "rolling-out";
  return "upcoming";
}
const RELEASES = readdirSync(join(REPO, "releases"))
  .filter((f) => /^\d+\.\d+\.\d+\.md$/.test(f))
  .map((f) => {
    const version = f.slice(0, -3);
    const md = readFileSync(join(REPO, "releases", f), "utf8").replace(/\r/g, "");
    const listed = RELEASE_LIST.releases.find((r) => r.version === version);
    const page = existsSync(join(OUT, `release-${version}.html`)) ? `release-${version}.html` : null;
    return { version, md, listed, page, state: releaseState(version), date: listed ? listed.date.slice(0, 10) : null };
  })
  .sort((a, b) => cmpVer(b.version, a.version));

/* ------------------------------------------------------------------ pages */
function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith(".md")) out.push(p);
  }
  return out;
}
const pages = [];
for (const file of walk(SRC)) {
  const rel = toPosix(relative(SRC, file));
  if (rel === "README.md" || rel.split("/").some((s) => s.startsWith("_"))) continue;
  const raw = readFileSync(file, "utf8");
  const { data, body, hasFrontmatter } = parseFrontmatter(raw);
  const where = `docs-src/${rel}`;
  if (!hasFrontmatter) { problem(where, "no frontmatter"); continue; }
  const folder = rel.includes("/") ? rel.split("/")[0] : "";
  for (const k of ["title", "description", "section"]) if (!data[k]) problem(where, `frontmatter needs "${k}"`);
  if (data.section && !SECTION_KEYS.includes(data.section)) problem(where, `unknown section "${data.section}"`);
  if (data.section && folder !== data.section) problem(where, `section "${data.section}" does not match its folder "${folder}"`);
  if (data.title && data.title.length > 60) problem(where, `title is ${data.title.length} characters (60 at most)`);
  if (data.description && (data.description.length < 110 || data.description.length > 160)) problem(where, `description is ${data.description.length} characters (110 to 160)`);
  if (data.updated && !/^\d{4}-\d{2}-\d{2}$/.test(data.updated)) problem(where, "updated must be YYYY-MM-DD");
  if (data.schema && !["article", "howto", "faq", "reference"].includes(data.schema)) problem(where, `unknown schema "${data.schema}"`);
  const isIndex = /(^|\/)index\.md$/.test(rel);
  const out = data.output || rel.replace(/\.md$/, ".html");
  pages.push({
    rel, where, data, body, out, isIndex,
    section: data.section || folder,
    title: data.title || rel,
    nav: data.nav || data.title || rel,
    order: Number(data.order ?? (isIndex ? 0 : 100)),
    updated: data.updated || SITE.updated,
  });
}
const bySrc = new Map(pages.map((p) => [p.rel, p]));
const byOut = new Map(pages.map((p) => [p.out, p]));
for (const p of pages) if (pages.filter((q) => q.out === p.out).length > 1) problem(p.where, `two pages write ${p.out}`);

/* ----------------------------------------------------------- link resolver */
const linkChecks = []; // { from, target (docs path), anchor, where }
function makeResolver(page) {
  const srcDir = posix.dirname(page.rel) === "." ? "" : posix.dirname(page.rel);
  return (href, opts = {}) => {
    if (!href) { problem(page.where, "empty link"); return href; }
    if (/^(mailto:|tel:)/.test(href)) return href;
    let h = href;
    if (h.startsWith(SITE.base)) {
      // An absolute link to this site: make it relative so local previews work, and check it.
      let p = h.slice(SITE.base.length);
      p = p.replace(/^releases\/(\d+\.\d+\.\d+)\.html/, "release-$1.html");
      const [path, hash] = p.split("#");
      const target = path === "" || path.endsWith("/") ? path + "index.html" : path;
      linkChecks.push({ from: page.out, target, anchor: hash, where: page.where, href });
      return relFrom(page.out, target) + (hash ? "#" + hash : "");
    }
    if (/^[a-z]+:\/\//i.test(h)) return h;
    if (h.startsWith("#")) { linkChecks.push({ from: page.out, target: page.out, anchor: h.slice(1), where: page.where, href }); return h; }
    const [path, hash] = h.split("#");
    if (path.endsWith(".md")) {
      const srcTarget = posix.normalize(posix.join(srcDir, path));
      const tp = bySrc.get(srcTarget);
      if (!tp) { problem(page.where, `link to a missing page: ${href}`); return h; }
      linkChecks.push({ from: page.out, target: tp.out, anchor: hash, where: page.where, href });
      return relFrom(page.out, tp.out) + (hash ? "#" + hash : "");
    }
    // Any other relative path is a file under docs/, written relative to the source folder.
    const target = posix.normalize(posix.join(srcDir, path));
    if (target.startsWith("..")) { problem(page.where, `link leaves the site: ${href}`); return h; }
    linkChecks.push({ from: page.out, target, anchor: hash, where: page.where, href, image: !!opts.image });
    return relFrom(page.out, target) + (hash ? "#" + hash : "");
  };
}

/* -------------------------------------------------------------- rendering */
const FACTS = SITE.facts || {};
function substitute(page, text) {
  return text.replace(/\{\{\s*([A-Za-z_][\w]*)\s*\}\}/g, (m, k) => {
    if (FACTS[k] === undefined) { problem(page.where, `unknown placeholder ${m}`); return m; }
    return String(FACTS[k]);
  });
}
for (const p of pages) {
  p.md = substitute(p, p.body).replace(/<!--[\s\S]*?-->\n?/g, "");
  const r = renderMarkdown(p.md, { resolveLink: makeResolver(p) });
  for (const x of new Set(r.problems)) problem(p.where, x);
  p.html = r.html;
  p.headings = r.headings;
  p.mermaid = r.usesMermaid;
  p.ids = new Set(r.headings.map((h) => h.id));
}

function sectionPages(key) {
  return pages.filter((p) => p.section === key && !p.isIndex).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

function sinceChip(v) { return v ? `<span class="chip-since">From ${esc(v)}</span>` : ""; }

function cardsFor(list, fromOut) {
  return `<div class="cards">${list.map((p) => `<a class="card linkcard" href="${relFrom(fromOut, p.out)}"><h3>${esc(p.title)}</h3><p>${esc(p.data.description || "")}</p>${p.data.since ? sinceChip(p.data.since) : ""}</a>`).join("")}</div>`;
}

function textOf(html) {
  return html.replace(/<button[\s\S]*?<\/button>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

/** Split rendered HTML into sections at h2/h3 for search and FAQ data. */
function sectionsOf(html) {
  const parts = [];
  const re = /<h([23]) id="([^"]+)">([\s\S]*?)<\/h\1>/g;
  let m, last = 0, cur = { id: "", text: "", level: 0 };
  while ((m = re.exec(html))) {
    cur.body = html.slice(last, m.index);
    parts.push(cur);
    cur = { id: m[2], text: textOf(m[3]), level: +m[1] };
    last = m.index + m[0].length;
  }
  cur.body = html.slice(last);
  parts.push(cur);
  return parts;
}

function jsonLdFor(p, crumbsList) {
  const url = abs(p.out);
  const base = {
    "@context": "https://schema.org",
    headline: p.title,
    description: p.data.description,
    url,
    inLanguage: "en",
    dateModified: p.updated,
    isPartOf: { "@type": "WebSite", name: "GTM OS documentation", url: SITE.base },
    about: { "@type": "SoftwareApplication", name: "GTM OS", softwareVersion: p.data.version || SITE.version },
  };
  const list = [];
  if (p.data.schema === "faq") {
    const qa = sectionsOf(p.html).filter((s) => s.level === 3 && s.id).map((s) => ({ "@type": "Question", name: s.text, acceptedAnswer: { "@type": "Answer", text: textOf(s.body).slice(0, 1000) } }));
    if (qa.length) list.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa, url });
    else list.push({ ...base, "@type": "TechArticle" });
  } else if (p.data.schema === "howto") {
    const steps = p.headings.filter((h) => h.level === 2 && h.depth === 0).map((h, i) => ({ "@type": "HowToStep", position: i + 1, name: h.text, url: `${url}#${h.id}` }));
    list.push({ "@context": "https://schema.org", "@type": "HowTo", name: p.title, description: p.data.description, url, step: steps });
  } else {
    list.push({ ...base, "@type": "TechArticle" });
  }
  list.push(breadcrumbs(crumbsList));
  return list;
}

function renderDocPage(p) {
  const root = rootOf(p.out);
  const label = sectionLabel(p.section);
  const siblings = sectionPages(p.section);
  const indexOut = `${p.section}/index.html`;
  const crumbsList = [{ name: "GTM OS", path: "index.html" }, { name: label, path: indexOut }, ...(p.isIndex ? [] : [{ name: p.title, path: p.out }])];
  const side = `<aside class="doc-side">
      <details class="side-details" open>
        <summary>${esc(label)}: ${esc(p.isIndex ? "overview" : p.nav)}</summary>
        <nav aria-label="${esc(label)} pages">
          <p class="side-h">${esc(label)}</p>
          <ul>
            <li><a href="${relFrom(p.out, indexOut)}"${p.isIndex ? ' aria-current="page"' : ""}>Overview</a></li>
            ${siblings.map((s) => `<li><a href="${relFrom(p.out, s.out)}"${s === p ? ' aria-current="page"' : ""}>${esc(s.nav)}</a></li>`).join("\n            ")}
          </ul>
          <ul class="side-other">
            ${navItems().filter((n) => n.key !== p.section).map((n) => `<li><a href="${root}${n.href}">${esc(n.label)}</a></li>`).join("\n            ")}
          </ul>
        </nav>
      </details>
    </aside>`;
  const tocItems = p.headings.filter((h) => h.depth === 0 && (h.level === 2 || (h.level === 3 && p.headings.length <= 40)));
  const toc = p.data.toc === "false" || tocItems.length < 2 ? "" : `<aside class="doc-toc" aria-label="On this page">
      <p class="toc-h">On this page</p>
      <ul>
        ${tocItems.map((h) => `<li class="l${h.level}"><a href="#${h.id}">${esc(h.text)}</a></li>`).join("\n        ")}
      </ul>
    </aside>`;
  const idx = siblings.indexOf(p);
  const prev = idx > 0 ? siblings[idx - 1] : null;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;
  const pager = p.isIndex ? "" : `<nav class="pager" aria-label="Previous and next page">${prev ? `<a href="${relFrom(p.out, prev.out)}"><small>Previous</small>${esc(prev.nav)}</a>` : `<span class="off"></span>`}${next ? `<a href="${relFrom(p.out, next.out)}"><small>Next</small>${esc(next.nav)}</a>` : `<span class="off"></span>`}</nav>`;
  const mdName = posix.basename(p.out).replace(/\.html$/, ".md");
  const body = p.isIndex ? `${p.html}\n${cardsFor(siblings, p.out)}` : p.html;
  return `${head({ title: p.title, description: p.data.description, path: p.out, root, jsonld: jsonLdFor(p, crumbsList), mermaid: p.mermaid })}
${header({ root, active: p.section })}

<main id="main" class="doc">
  <div class="wrap doc-grid">
    ${side}
    <article class="doc-body prose">
      <nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbsList.map((c, i) => (i === crumbsList.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${relFrom(p.out, c.path)}">${esc(c.name)}</a></li>`)).join("")}</ol></nav>
      <h1>${esc(p.title)}</h1>
      <p class="doc-meta">${sinceChip(p.data.since)}<span>Written for GTM OS ${esc(p.data.version || SITE.version)}</span><span>Updated ${esc(fmtDate(p.updated))}</span></p>
${body}
      <footer class="doc-foot">
        ${pager}
        <p class="edit"><a href="${SITE.repo}/blob/main/docs-src/${p.rel}">Edit this page on GitHub</a>. <a href="${mdName}">Read this page as Markdown</a>.</p>
      </footer>
    </article>
    ${toc}
  </div>
</main>${p.mermaid ? `\n<script>document.addEventListener("DOMContentLoaded",function(){if(window.mermaid){var d=document.documentElement.getAttribute("data-theme")==="dark"||(!document.documentElement.getAttribute("data-theme")&&matchMedia("(prefers-color-scheme: dark)").matches);mermaid.initialize({startOnLoad:true,theme:d?"dark":"neutral",securityLevel:"strict"});}});</script>` : ""}

${footer({ root })}`;
}

/** The Markdown copy of a page for agents: links point at the live site, comments and placeholders resolved. */
function cleanMarkdown(p) {
  const md = p.md.replace(/\]\(([^)\s]+)\)/g, (m, href) => {
    if (/^(https?:|mailto:|#)/.test(href)) return m;
    const [path, hash] = href.split("#");
    const srcDir = posix.dirname(p.rel) === "." ? "" : posix.dirname(p.rel);
    if (path.endsWith(".md")) { const tp = bySrc.get(posix.normalize(posix.join(srcDir, path))); if (tp) return `](${abs(tp.out)}${hash ? "#" + hash : ""})`; }
    return `](${abs(posix.normalize(posix.join(srcDir, path)))}${hash ? "#" + hash : ""})`;
  });
  return `# ${p.title}\n\n> ${p.data.description}\n> Written for GTM OS ${p.data.version || SITE.version}. Updated ${p.updated}. Web page: ${abs(p.out)}\n\n${md.trim()}\n`;
}

/* --------------------------------------------- section landing pages */
for (const key of SECTION_KEYS) {
  if (pages.some((p) => p.section === key && p.isIndex)) continue;
  const s = SITE.sections.find((x) => x.key === key);
  const synthetic = {
    rel: `${key}/index.md`, where: `docs-src/${key}/index.md (generated)`, data: { title: s.label, description: s.blurb, section: key, schema: "article", toc: "false" },
    out: `${key}/index.html`, isIndex: true, section: key, title: s.label, nav: s.label, order: 0, updated: SITE.updated,
    md: s.blurb, html: `<p class="doc-lede">${esc(s.blurb)}</p>${sectionPages(key).length ? "" : "<p>Pages for this section are being written.</p>"}`, headings: [], ids: new Set(), mermaid: false, synthetic: true,
  };
  if (synthetic.data.description.length < 110) synthetic.data.description = `${s.blurb} Part of the GTM OS documentation.`;
  pages.push(synthetic);
  byOut.set(synthetic.out, synthetic);
}

for (const p of pages) {
  emit(p.out, renderDocPage(p));
  if (!p.synthetic) emit(p.out.replace(/\.html$/, ".md"), cleanMarkdown(p));
}

/* ------------------------------------------------------------- home page */
/** While a release rolls out (published: false), how to get it before the stable channel moves. Shown by release-banner.js. */
function rolloutHint() {
  if (STATUS.published) return "";
  const v = esc(STATUS.version);
  return `<p class="hint" data-rollout hidden><b>Release ${v} (rolling out).</b> Until the stable channel moves to ${v}, a plain install or upgrade gives ${esc(latestPublished)}. To get ${v} now, update the CLI first (<code>npm i -g @gtmos/cli@latest</code>), then pin it: <code>gtm setup --version ${v}</code> for a new install, or <code>gtm upgrade --to ${v} --yes</code> from ${esc(latestPublished)}.</p>`;
}
/** A shell command in <code>, wrapping only at its spaces (never inside a flag such as --yes). */
const cmd = (s) => `<code>${esc(s).split(" ").map((t) => `<span class="nb">${t}</span>`).join(" ")}</code>`;
function latestCard() {
  const show = RELEASES.find((r) => r.version === STATUS.version) || RELEASES[0];
  const listed = show.listed;
  const rolling = show.state === "rolling-out";
  const summary = listed ? listed.summary : (show.md.split("\n\n").find((b) => b && !b.startsWith("#") && !b.startsWith("CLI:") && !b.startsWith("<!--") && !/^Release date/.test(b)) || "").replace(/\s+/g, " ");
  const older = RELEASES.filter((r) => r !== show && r.page && r.state === "published").slice(0, 3);
  return `<div class="card release">
        <div>
          <p class="step-label">${rolling ? `Release ${esc(show.version)} (rolling out)` : "Latest release"}</p>
          <p class="big-ver">GTM OS ${esc(show.version)}</p>
          <p style="color:var(--muted);margin-top:12px">${esc(summary)}</p>
          ${rolling ? rolloutHint() : ""}
          <p style="margin-top:20px">${show.page ? `<a class="btn btn-ghost btn-sm" href="${show.page}">Release notes</a> ` : ""}${older.map((r) => `<a class="btn btn-ghost btn-sm" href="${r.page}">${esc(r.version)}</a>`).join(" ")} <a class="btn btn-ghost btn-sm" href="releases/index.html">All releases</a></p>
        </div>
        <dl>
          <dt>CLI</dt><dd><a href="https://www.npmjs.com/package/@gtmos/cli"><code>@gtmos/cli</code></a> ${esc(show.version)}</dd>
          <dt>Images</dt><dd><code>ghcr.io/ay-automate/gtmos-{api,worker,mcp,console}:${esc(show.version)}</code></dd>
          <dt>Install</dt><dd><code>npm i -g @gtmos/cli</code>, then <code>gtm init</code></dd>
          <dt>Upgrade</dt><dd>${cmd("gtm upgrade --check")}, then ${cmd(`gtm upgrade --to ${show.version} --yes`)}, or ${cmd("gtm upgrade --channel stable --yes")} for the latest stable release</dd>
        </dl>
      </div>`;
}
function renderHome() {
  const docsVersion = SITE.version;
  const ahead = cmpVer(docsVersion, latestPublished) > 0;
  const limits = pages.find((p) => p.section === "help" && /known-limits/.test(p.out));
  const verLine = ahead
    ? `Docs written for GTM OS ${esc(docsVersion)}, which is not released yet. The latest release is ${esc(latestPublished)}; pages say what changes from ${esc(docsVersion)}.`
    : `Docs for GTM OS ${esc(docsVersion)}.`;
  const cards = SITE.sections.map((s) => `<a class="card linkcard" href="${s.key}/index.html"><h3>${esc(s.label)}</h3><p>${esc(s.blurb)}</p></a>`).join("\n        ");
  const description = "GTM OS is a self-hosted go-to-market operating system for GTM engineers. AI agents find signals, score accounts and draft outreach, human-approved by default.";
  const ld = [
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "GTM OS", applicationCategory: "BusinessApplication", operatingSystem: "macOS, Windows, Linux (Docker)", softwareVersion: latestPublished, description, url: SITE.base, downloadUrl: "https://www.npmjs.com/package/@gtmos/cli", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
    { "@context": "https://schema.org", "@type": "WebSite", name: "GTM OS documentation", url: SITE.base, inLanguage: "en" },
  ];
  return `${head({ title: "GTM OS: the operating system for go-to-market", description, path: "index.html", root: "", type: "website", jsonld: ld })}
${header({ root: "", active: "" })}

<main id="main">
  <section class="hero" aria-labelledby="hero-h">
    <div class="wrap hero-grid">
      <div>
        <p class="eyebrow">Self-hosted. Agent-first. Approved by people.</p>
        <h1 id="hero-h">Your go-to-market, run by <em>agents you can trust.</em></h1>
        <p class="lede">GTM OS is a self-hosted operating system for go-to-market. It keeps one typed record of who you sell to, runs the engines that find, score, route and reach them, and by default holds every customer-facing action until a person approves it.</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="start/index.html">Start here</a>
          <a class="btn btn-ghost" href="help/index.html">Find a fix</a>
          <a class="btn btn-ghost" href="videos/index.html">Watch the videos</a>
        </div>
        <pre class="codebox" aria-label="Install commands"><span class="p">$ </span>npm i -g @gtmos/cli
<span class="p">$ </span>mkdir my-gtm &amp;&amp; cd my-gtm
<span class="p">$ </span>gtm init<button class="copy" type="button" data-copy="npm i -g @gtmos/cli&#10;mkdir my-gtm &amp;&amp; cd my-gtm&#10;gtm init" aria-label="Copy install commands">Copy</button></pre>
        ${rolloutHint()}
        <p class="note-first" style="color:var(--muted)!important">${verLine}${limits ? ` <a href="${limits.out}">Known limits</a>.` : ""}</p>
      </div>
      <div class="queue" role="img" aria-label="Illustration, simplified example: an agent proposes an email and waits for a person to approve it">
        <div class="queue-h">Needs a human <small>Example, simplified</small></div>
        <div class="q-item">
          <b>Send first email to the buying committee</b>
          <span>Proposed by an agent for an example account. Claims checked against your proof library.</span>
          <div class="q-row"><span class="pill pill-gate">Waiting for approval</span><span class="pill">Dry Mode on</span></div>
        </div>
        <div class="q-item">
          <b>Move budget to the better channel</b>
          <span>The allocator proposes. It cannot execute.</span>
          <div class="q-row"><span class="pill pill-ok">Approved by a person</span></div>
        </div>
        <div class="q-item">
          <b>Merge two duplicate accounts</b>
          <span>Undo stays available after the merge.</span>
          <div class="q-row"><span class="pill pill-ember">Reviewed</span></div>
        </div>
      </div>
    </div>
  </section>

  <section class="block alt" aria-labelledby="steps-h">
    <div class="wrap">
      <div class="block-h">
        <h2 id="steps-h">Three steps to a first result</h2>
        <p>Setup runs inside Claude Code, which asks only for what a person has to provide.</p>
      </div>
      <ol class="steps3">
        <li><h3>Install</h3><p>Install the CLI and create a folder for your instance.</p><pre class="codebox"><span class="p">$ </span>npm i -g @gtmos/cli
<span class="p">$ </span>gtm init<button class="copy" type="button" data-copy="npm i -g @gtmos/cli&#10;gtm init" aria-label="Copy install commands">Copy</button></pre></li>
        <li><h3>Set up with your agent</h3><p>Open Claude Code in that folder and run the setup command. It brings the stack up and walks you through each step.</p><pre class="codebox"><span class="p">&gt; </span>/setup-gtmos<button class="copy" type="button" data-copy="/setup-gtmos" aria-label="Copy the setup command">Copy</button></pre></li>
        <li><h3>Get a first result</h3><p>Follow the quick start. It ends with something real in your instance, and every page says how to check it worked.</p><p style="margin-top:12px"><a class="btn btn-ghost btn-sm" href="start/index.html">Open the quick start</a></p></li>
      </ol>
    </div>
  </section>

  <section class="block" aria-labelledby="need-h">
    <div class="wrap grid g2" style="align-items:start;gap:40px">
      <div>
        <h2 id="need-h" style="margin-bottom:20px">What you need</h2>
        <ul class="needs">
          <li><b>Docker</b> on the machine that runs GTM OS. A pilot host needs about 2 CPUs and 4 GB of memory.</li>
          <li><b>Node 22 or later</b> for the <code>gtm</code> CLI.</li>
          <li><b>Claude Code</b>, which runs the setup with you.</li>
          <li><b>An AI model</b>: a provider key, or a Claude or Codex subscription from 0.3.2.</li>
          <li><b>A looot API key</b>: looot is the data provider behind company data, enrichment and signal research.</li>
          <li><b>A Composio account</b> and its project key (it starts with <code>ak_</code>), to connect your CRM and other apps in Integrations &gt; Apps.</li>
          <li><b>Your CRM</b>, if you have one. It is optional.</li>
        </ul>
      </div>
      <div>
        <h2 style="margin-bottom:20px">How it keeps you safe</h2>
        <ul class="safety">
          <li><b>Agents propose</b><span>An agent drafts the email, the change or the spend, with its reasons.</span></li>
          <li><b>A person approves</b><span>By default, customer-facing actions wait for a person. On a team, a second person approves.</span></li>
          <li><b>Dry Mode first</b><span>A new organization starts in Dry Mode. Engines draft until a person sets them live.</span></li>
        </ul>
        <p class="hint" style="color:var(--muted);margin-top:14px">Paid runs show their cost and stop at a cap. <a href="governance/index.html">How approvals and Dry Mode work</a>.</p>
      </div>
    </div>
  </section>

  <section class="block alt" aria-labelledby="map-h">
    <div class="wrap">
      <div class="block-h"><h2 id="map-h">Find what you need</h2></div>
      <div class="grid g3">
        ${cards}
        <a class="card linkcard" href="releases/index.html"><h3>Releases</h3><p>Every release with its notes, what changed and how to upgrade.</p></a>
        <a class="card linkcard" href="videos/index.html"><h3>Videos</h3><p>A video series that follows the real order of building a GTM system.</p></a>
      </div>
    </div>
  </section>

  <section class="block" aria-labelledby="rel-h">
    <div class="wrap">
      <div class="block-h"><h2 id="rel-h">Latest release</h2></div>
      ${latestCard()}
    </div>
  </section>

  <section class="block alt" aria-labelledby="gains-h">
    <div class="wrap">
      <div class="block-h">
        <h2 id="gains-h">Four gains, from the first day</h2>
        <p>Built for GTM engineers who wire the system and strategists who run it.</p>
      </div>
      <div class="grid g4">
        <article class="card gain"><span class="n">01</span><h3>One source of truth for who you sell to</h3><p>Accounts, contacts, deals and signals live in one typed model. Your ICP, scoring and voice are defined once, and every engine obeys.</p></article>
        <article class="card gain"><span class="n">02</span><h3>Agents that never act alone</h3><p>Agents propose and people decide. By default, every customer-facing action waits for a person's approval, and an agent never approves its own work.</p></article>
        <article class="card gain"><span class="n">03</span><h3>Safe by default with Dry Mode</h3><p>Start in Dry Mode, see exactly what would have happened, then go live one engine at a time with caps.</p></article>
        <article class="card gain"><span class="n">04</span><h3>Updates that never touch your data</h3><p>Every upgrade takes a verified backup first, and its migrations are additive. If a step fails, the images roll back to where you were.</p></article>
      </div>
    </div>
  </section>

  <section class="block" aria-labelledby="vid-h">
    <div class="wrap">
      <div class="block-h">
        <h2 id="vid-h">Learn it in six parts</h2>
        <p>A video series that follows the real order of building a GTM system. Each clip shows the console and the exact prompt to ask your agent. <span id="avail-count">Clips are added as they are ready.</span> Some clips were recorded on an earlier version, so a few page names on screen are older than these docs.</p>
      </div>
      <ol class="ladder" aria-label="The levels ladder">
        <li><a href="videos/index.html#part-1"><span class="pt">Part 1</span><span class="lv">Plan</span><span class="tt">Understand and get running</span></a></li>
        <li><a href="videos/index.html#part-2"><span class="pt">Part 2</span><span class="lv">Build</span><span class="tt">Your data</span></a></li>
        <li><a href="videos/index.html#part-3"><span class="pt">Part 3</span><span class="lv">Operate</span><span class="tt">Your definitions</span></a></li>
        <li><a href="videos/index.html#part-4"><span class="pt">Part 4</span><span class="lv">Automate</span><span class="tt">The engines</span></a></li>
        <li><a href="videos/index.html#part-5"><span class="pt">Part 5</span><span class="lv">Optimize</span><span class="tt">Trust and going live</span></a></li>
        <li><a href="videos/index.html#part-6"><span class="pt">Part 6</span><span class="lv">Scale</span><span class="tt">Extending and operating</span></a></li>
      </ol>
    </div>
  </section>
</main>
<script>
fetch("videos/videos.json").then(function(r){return r.json()}).then(function(d){
  var n=d.clips.filter(function(c){return c.mp4&&c.status!=="coming-soon"}).length, t=d.clips.length;
  var e=document.getElementById("avail-count"); if(e&&n) e.textContent=n+" of "+t+" clips are available now.";
}).catch(function(){});
</script>

${footer({ root: "" })}`;
}
emit("index.html", renderHome());

/* --------------------------------------------------------- releases index */
function renderReleases() {
  const path = "releases/index.html";
  const root = "../";
  const label = { published: "Released", "rolling-out": "Rolling out", upcoming: "Not released yet" };
  const rows = RELEASES.map((r) => {
    const h1 = (r.md.match(/^# (.*)$/m) || [, `GTM OS ${r.version}`])[1];
    const summary = r.listed ? r.listed.summary : (r.md.split("\n\n").find((b) => b && !/^(#|CLI:|<!--|Release date|Status:)/.test(b)) || "").replace(/\s+/g, " ").slice(0, 400);
    const href = r.page ? relFrom(path, r.page) : r.listed ? r.listed.notesUrl : `${SITE.repo}/blob/main/releases/${r.version}.md`;
    return `<a class="card linkcard" href="${esc(href)}"><h3>${esc(h1)}</h3><p>${esc(summary)}</p><p class="q-row"><span class="pill${r.state === "published" ? " pill-ok" : " pill-gate"}">${label[r.state]}</span>${r.date && r.state === "published" ? `<span class="pill">${esc(fmtDate(r.date))}</span>` : ""}</p></a>`;
  }).join("\n        ");
  const description = "Every GTM OS release with its notes and status: what is new, how to upgrade, and the honest limits of each version.";
  const crumbsList = [{ name: "GTM OS", path: "index.html" }, { name: "Releases", path }];
  return `${head({ title: "Releases", description, path, root, jsonld: [{ "@context": "https://schema.org", "@type": "CollectionPage", name: "GTM OS releases", description, url: abs(path) }, breadcrumbs(crumbsList)] })}
${header({ root, active: "releases" })}

<main id="main">
  <div class="wrap page-h">
    <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../index.html">GTM OS</a></li><li aria-current="page">Releases</li></ol></nav>
    <p class="eyebrow">Releases</p>
    <h1>Releases</h1>
    <p>The latest release is GTM OS ${esc(latestPublished)}. Upgrade with ${cmd("gtm upgrade --check")}, then ${cmd(`gtm upgrade --to ${latestPublished} --yes`)}, or ${cmd("gtm upgrade --channel stable --yes")} for the latest stable release. The CLI reads the signed <a href="../releases.json">release list</a> and checks every image against it before it changes anything.</p>
  </div>
  <div class="wrap" style="padding-bottom:64px">
    <div class="grid g2">
        ${rows}
    </div>
    <p style="margin-top:28px;color:var(--muted)">Older releases and the release files are on <a href="${SITE.repo}/releases">GitHub</a>. How to move between versions: <a href="../operate/index.html">Operate</a>.</p>
  </div>
</main>

${footer({ root })}`;
}
emit("releases/index.html", renderReleases());

/* ------------------------------------------------------------------- 404 */
emit("404.html", `${head({ title: "Page not found", description: "This page does not exist. Search the GTM OS docs, or start again from the home page and pick a section: Start, Setup, Operate, Engines or Help.", path: "404.html", root: SITE.base, noindex: true })}
${header({ root: SITE.base })}

<main id="main">
  <div class="wrap page-h">
    <p class="eyebrow">404</p>
    <h1>This page does not exist</h1>
    <p>It may have moved when the docs were reorganised. Search the docs with the Search button above, or pick a section.</p>
  </div>
  <div class="wrap" style="padding-bottom:64px">
    <div class="grid g3">
      ${navItems().map((n) => `<a class="card linkcard" href="${SITE.base}${n.href}"><h3>${esc(n.label)}</h3><p>${esc((SITE.sections.find((s) => s.key === n.key) || { blurb: n.key === "releases" ? "Every release and its notes." : "The video series." }).blurb)}</p></a>`).join("\n      ")}
    </div>
  </div>
</main>

${footer({ root: SITE.base })}`);

/* ------------------------------------------------------------ video pages */
// The two video pages are hand-written inside <main>. The build keeps that part and gives them the shared
// head, header and footer, so every page of the site has the same navigation.
for (const [file, o] of [
  ["videos/index.html", { title: "Video series", fullTitle: "GTM OS video series", body: 'data-page="series"', crumbs: [{ name: "GTM OS", path: "index.html" }, { name: "Videos", path: "videos/index.html" }],
    description: "A video series in six parts that takes you from install to a trusted, running GTM system. Each clip shows the console and the prompt to ask your agent." }],
  ["videos/watch.html", { title: "Watch a clip", fullTitle: "Watch a clip | GTM OS video series", body: 'data-page="watch"', crumbs: [{ name: "GTM OS", path: "index.html" }, { name: "Videos", path: "videos/index.html" }],
    description: "Watch a clip from the GTM OS video series, with captions, a full transcript and the exact prompts to ask your AI agent in Claude Code." }],
]) {
  const cur = readFileSync(join(OUT, file), "utf8");
  const main = (cur.match(/<main id="main">[\s\S]*?<\/main>/) || [])[0];
  if (!main) { problem(`docs/${file}`, 'no <main id="main"> to keep'); continue; }
  const root = rootOf(file);
  emit(file, `${head({ title: o.title, fullTitle: o.fullTitle, description: o.description, path: file, root, extraHead: '<script src="videos.js" defer></script>', jsonld: [{ "@context": "https://schema.org", "@type": "CollectionPage", name: o.fullTitle, description: o.description, url: abs(file) }, breadcrumbs(o.crumbs)] })}
${header({ root, active: "videos", bodyAttrs: o.body })}

${main}

${footer({ root, note: "Clips are for GTM engineers and strategists." })}`);
}

/* ---------------------------------------------------------- search index */
const search = [];
const clip = (s, n = 320) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "\u2026" : s);
for (const p of pages) {
  const label = sectionLabel(p.section);
  search.push({ t: p.title, h: "", u: p.out, s: label, x: p.data.description || "" });
  for (const sec of sectionsOf(p.html)) {
    if (!sec.id) continue;
    search.push({ t: p.title, h: sec.text, u: `${p.out}#${sec.id}`, s: label, x: clip(textOf(sec.body)) });
  }
}
for (const r of RELEASES) {
  if (!r.page) continue;
  const html = readFileSync(join(OUT, r.page), "utf8");
  const art = (html.match(/<article class="prose">([\s\S]*?)<\/article>/) || [, ""])[1];
  const title = `GTM OS ${r.version} release notes`;
  search.push({ t: title, h: "", u: r.page, s: "Releases", x: r.listed ? r.listed.summary : "" });
  for (const sec of sectionsOf(art)) if (sec.id) search.push({ t: title, h: sec.text, u: `${r.page}#${sec.id}`, s: "Releases", x: clip(textOf(sec.body)) });
}
try {
  const vids = JSON.parse(readFileSync(join(OUT, "videos", "videos.json"), "utf8"));
  for (const c of vids.clips) search.push({ t: c.title, h: "", u: `videos/watch.html?clip=${String(c.number).padStart(2, "0")}`, s: "Videos", x: clip([c.outcome, c.summary, c.description].filter(Boolean).join(" ")) });
} catch { problem("docs/videos/videos.json", "cannot read it for the search index"); }
const messagesFile = join(SRC, "help", "messages.json");
if (existsSync(messagesFile)) {
  try {
    const msgs = JSON.parse(readFileSync(messagesFile, "utf8"));
    for (const m of msgs.messages || msgs) {
      // "page" may be the built page (help/troubleshooting.html) or the source (troubleshooting.md).
      let pg = (m.page || "troubleshooting.md").replace(/\.html$/, ".md");
      if (!pg.startsWith("help/")) pg = `help/${pg}`;
      const target = posix.normalize(pg);
      const tp = bySrc.get(target);
      if (!tp) { problem("docs-src/help/messages.json", `page not found: ${m.page}`); continue; }
      if (m.anchor && !tp.ids.has(m.anchor)) problem("docs-src/help/messages.json", `anchor #${m.anchor} not found in ${tp.rel}`);
      search.push({ t: tp.title, h: m.message || m.text, u: `${tp.out}${m.anchor ? "#" + m.anchor : ""}`, s: "Help", x: m.fix || m.summary || m.title || "", k: m.type === "symptom" ? "symptom" : "message" });
    }
  } catch (e) { problem("docs-src/help/messages.json", "not valid JSON: " + e.message); }
}
emit("search-index.json", JSON.stringify(search) + "\n");

/* ---------------------------------------------------------------- sitemap */
const urls = [
  { loc: abs("index.html"), lastmod: SITE.updated },
  ...pages.map((p) => ({ loc: abs(p.out), lastmod: p.updated })),
  { loc: abs("releases/index.html"), lastmod: SITE.updated },
  ...RELEASES.filter((r) => r.page).map((r) => ({ loc: abs(r.page), lastmod: r.date || SITE.updated })),
  { loc: abs("videos/index.html"), lastmod: SITE.updated },
].sort((a, b) => a.loc.localeCompare(b.loc));
emit("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join("\n")}
</urlset>
`);

/* ------------------------------------------------------------------- llms */
{
  const lines = [
    "# GTM OS",
    "",
    "> GTM OS is a self-hosted operating system for go-to-market. It keeps one typed record of who you sell to, runs engines that find, score, route and reach them, and by default holds every customer-facing action until a person approves it. You install it with the `gtm` CLI (`npm i -g @gtmos/cli`) and run it on Docker; agents work with it over MCP.",
    "",
    `These docs are written for GTM OS ${SITE.version}. The latest release is ${latestPublished}. Pages mark behaviour that changed with "From <version>". Every page is also published as Markdown: replace .html with .md in its URL.`,
    "",
  ];
  for (const s of SITE.sections) {
    const list = pages.filter((p) => p.section === s.key && !p.synthetic).sort((a, b) => (a.isIndex ? -1 : b.isIndex ? 1 : a.order - b.order));
    if (!list.length) continue;
    lines.push(`## ${s.label}`, "");
    for (const p of list) lines.push(`- [${p.title}](${abs(p.out.replace(/\.html$/, ".md"))}): ${p.data.description}`);
    lines.push("");
  }
  lines.push("## Releases", "");
  for (const r of RELEASES.filter((x) => x.page)) lines.push(`- [GTM OS ${r.version} release notes](${abs(r.page)}): ${r.state === "published" ? "released" : r.state === "rolling-out" ? "rolling out" : "not released yet"}${r.listed ? `. ${r.listed.summary}` : ""}`);
  lines.push("", "## Optional", "", `- [All docs pages as one Markdown file](${abs("llms-full.txt")})`, `- [Signed release list](${abs("releases.json")}): versions, channels and image digests the CLI verifies`, `- [Video series](${abs("videos/index.html")})`, "");
  emit("llms.txt", lines.join("\n"));
  const full = pages.filter((p) => !p.synthetic).sort((a, b) => SECTION_KEYS.indexOf(a.section) - SECTION_KEYS.indexOf(b.section) || (a.isIndex ? -1 : b.isIndex ? 1 : a.order - b.order)).map(cleanMarkdown);
  emit("llms-full.txt", `# GTM OS documentation (GTM OS ${SITE.version})\n\n${full.join("\n---\n\n")}`);
}

/* ------------------------------------------------------------- link check */
const fileIds = new Map();
function idsOf(target) {
  if (byOut.has(target)) return byOut.get(target).ids;
  if (fileIds.has(target)) return fileIds.get(target);
  let ids = null;
  const content = outputs.get(target) ?? (existsSync(join(OUT, target)) ? readFileSync(join(OUT, target), "utf8") : null);
  if (content != null && target.endsWith(".html")) ids = new Set([...content.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  fileIds.set(target, ids);
  return ids;
}
for (const l of linkChecks) {
  const target = l.target.split("?")[0];
  const exists = outputs.has(target) || existsSync(join(OUT, target));
  if (!exists) { problem(l.where, `broken link ${l.href} (no docs/${target})`); continue; }
  if (l.anchor) {
    const ids = idsOf(target);
    if (ids && !ids.has(l.anchor)) problem(l.where, `broken anchor ${l.href} (no #${l.anchor} in ${target})`);
  }
}
// Links in hand-written pages and generated release pages that point into the docs.
for (const f of ["videos/index.html", "videos/watch.html", ...RELEASES.filter((r) => r.page).map((r) => r.page)]) {
  const html = readFileSync(join(OUT, f), "utf8");
  for (const m of html.matchAll(/href="([^"#?:]+\.html)(?:#([^"]+))?"/g)) {
    const target = posix.normalize(posix.join(posix.dirname(f), m[1]));
    if (!outputs.has(target) && !existsSync(join(OUT, target))) problem(`docs/${f}`, `broken link ${m[1]}`);
  }
}

/* ------------------------------------------------------------ house rules */
const DASHES = /[\u2013\u2014]/;
const PLACEHOLDER_NAMES = /\b(Acme|Initech|Globex|Northwind|Contoso|Fabrikam|Hooli|Wayne Enterprises|Umbrella Corp)\b/;
const SECRETS = [/\bsk-(?:ant-)?[A-Za-z0-9_-]{20,}/, /\bgtm_[A-Za-z0-9]{16,}/, /\bgh[pousr]_[A-Za-z0-9]{20,}/, /\bAKIA[0-9A-Z]{16}\b/, /\bxox[abprs]-[A-Za-z0-9-]{10,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bAIza[0-9A-Za-z_-]{30,}/];
let privateNames = [];
if (namesFileArg) {
  if (!existsSync(namesFileArg)) problem("--names-file", `not found: ${namesFileArg}`);
  else privateNames = readFileSync(namesFileArg, "utf8").split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("#"))
    .map((n) => ({ n, re: new RegExp(`(^|[^A-Za-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`, "i") }));
}
function scan(where, text, { dashes = true } = {}) {
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    const at = `${where}:${i + 1}`;
    if (dashes && DASHES.test(line)) problem(at, "em or en dash (use a colon, a comma or a new sentence)");
    const noUrls = line.replace(/https?:\/\/[^\s"'<>)]+/g, " ").replace(/\b(?:ghcr\.io|github\.com|[a-z0-9-]+\.github\.io)\/[^\s"'<>)`]+/gi, " ");
    const pm = noUrls.match(PLACEHOLDER_NAMES);
    if (pm) problem(at, `placeholder company name "${pm[1]}" (use Example Co)`);
    for (const re of SECRETS) if (re.test(line)) problem(at, "looks like a key or token");
    for (const { n, re } of privateNames) if (re.test(noUrls)) problem(at, `listed name "${n}"`);
  });
}
for (const p of pages) if (!p.synthetic) scan(p.where, readFileSync(join(SRC, p.rel), "utf8"));
for (const [path, content] of outputs) scan(`docs/${path} (generated)`, content, { dashes: !path.endsWith(".json") || true });
const handWritten = ["README.md", ...readdirSync(join(REPO, "releases")).filter((f) => f.endsWith(".md")).map((f) => `releases/${f}`), "docs/videos/videos.json", "docs/videos/README.md", "docs/videos/videos.js",
  ...readdirSync(OUT).filter((f) => f.endsWith(".html") && !outputs.has(f)).map((f) => `docs/${f}`)];
for (const f of handWritten) if (existsSync(join(REPO, f))) scan(f, readFileSync(join(REPO, f), "utf8"));

/* Every generated HTML page carries a search description of 110 to 160 characters. */
for (const [path, content] of outputs) {
  if (!path.endsWith(".html")) continue;
  const m = content.match(/<meta name="description" content="([^"]*)"/);
  if (!m) { problem(`docs/${path} (generated)`, "no meta description"); continue; }
  const text = m[1].replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  if (text.length < 110 || text.length > 160) problem(`docs/${path} (generated)`, `meta description is ${text.length} characters (110 to 160)`);
}

/* ------------------------------------------------------- write or compare */
const stale = [];
for (const [path, content] of outputs) {
  const file = join(OUT, path);
  const cur = existsSync(file) ? readFileSync(file, "utf8") : null;
  if (cur === content) continue;
  if (CHECK) stale.push(path);
  else { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, content); }
}
if (CHECK) {
  for (const v of RELEASES.filter((r) => r.page).map((r) => r.version)) {
    const r = spawnSync(process.execPath, [join(REPO, "tools", "render-release.mjs"), v, "--check"], { encoding: "utf8" });
    if (r.status !== 0) problems.push(`docs/release-${v}.html: out of date (node tools/render-release.mjs ${v})`);
  }
  const sv = spawnSync(process.execPath, [join(REPO, "tools", "sync-videos.mjs"), "--check"], { encoding: "utf8" });
  if (sv.status !== 0) problems.push("docs/videos: node tools/sync-videos.mjs --check failed:\n" + (sv.stderr || sv.stdout).trim());
  for (const s of stale) problems.push(`docs/${s}: out of date (run node tools/build-docs.mjs)`);
}
const uniq = [...new Set(problems)];
if (uniq.length) {
  console.error(uniq.map((p) => "PROBLEM  " + p).join("\n"));
  console.error(`\n${uniq.length} problem(s). ${CHECK ? "" : "Files were written anyway; fix the problems and build again."}`);
  process.exit(1);
}
console.log(CHECK ? `OK: ${outputs.size} generated files are up to date, every link resolves, and the house rules pass.` : `wrote ${outputs.size} files into docs/`);
