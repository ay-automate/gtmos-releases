/*
 * markdown.mjs: the Markdown dialect of docs-src (see docs-src/README.md), rendered to HTML.
 * Node 18+, no dependencies. Block parser with nesting for lists and quotes, GFM pipe tables,
 * GitHub callouts plus [!LIMITS] and [!CHANGED], explicit heading ids {#id}, and a link hook so the
 * build can rewrite and check every link.
 *
 *   import { renderMarkdown, slugify } from "./markdown.mjs";
 *   const { html, headings, problems } = renderMarkdown(text, { resolveLink, version });
 */

export const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The heading id rule: lowercase, drop backticks, keep a-z 0-9 space and hyphen, each space becomes a hyphen. */
export function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/`/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .trim()
    .replace(/ /g, "-");
}

const CALLOUTS = {
  NOTE: "Note",
  TIP: "Tip",
  IMPORTANT: "Important",
  WARNING: "Warning",
  CAUTION: "Caution",
  LIMITS: "Known limits",
  CHANGED: "Changed",
};

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+-]*)\s*$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const HR = /^ {0,3}([-*_])(\s*\1){2,}\s*$/;
const BULLET = /^( {0,3})([-*+])(\s+)(.*)$/;
const ORDERED = /^( {0,3})(\d{1,9})([.)])(\s+)(.*)$/;
const TABLE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

function isListStart(line) { return BULLET.test(line) || ORDERED.test(line); }
function startsBlock(line) {
  return FENCE.test(line) || HEADING.test(line) || HR.test(line) || /^ {0,3}>/.test(line) || isListStart(line);
}
function indentOf(line) { const m = line.match(/^ */); return m ? m[0].length : 0; }
function splitRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells = [];
  let cur = "", inCode = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "`") inCode = !inCode;
    if (ch === "\\" && s[i + 1] === "|") { cur += "|"; i++; continue; }
    if (ch === "|" && !inCode) { cells.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

export function renderMarkdown(text, opts = {}) {
  const resolveLink = opts.resolveLink || ((href) => href);
  const problems = [];
  const headings = [];
  const used = new Map();
  let usesMermaid = false;

  function uniqueId(id) {
    if (!used.has(id)) { used.set(id, 1); return id; }
    let n = used.get(id) + 1;
    while (used.has(`${id}-${n}`)) n++;
    used.set(id, n);
    used.set(`${id}-${n}`, 1);
    return `${id}-${n}`;
  }

  /* ---------------------------------------------------------------- inline */
  function inline(src) {
    const tokens = [];
    const keep = (html) => { tokens.push(html); return `\u0000${tokens.length - 1}\u0000`; };
    let t = src;
    // code spans first: nothing inside them is Markdown
    t = t.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, ticks, code) => keep(`<code>${esc(code.replace(/^ (.*) $/, "$1"))}</code>`));
    // backslash escapes
    t = t.replace(/\\([\\`*_{}\[\]()#+\-.!|<>~])/g, (_, c) => keep(esc(c)));
    // images
    t = t.replace(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"([^"]*)")?\s*\)/g, (_, alt, src, title) => {
      if (!alt.trim()) problems.push(`image without alt text: ${src}`);
      const r = resolveLink(src, { image: true });
      return keep(`<img src="${esc(r)}" alt="${esc(alt)}"${title ? ` title="${esc(title)}"` : ""} loading="lazy">`);
    });
    // links: text may contain inline markup; the href is resolved by the build
    t = t.replace(/\[((?:[^\[\]]|\[[^\]]*\])+)\]\(\s*<?([^)\s>]*)>?(?:\s+"([^"]*)")?\s*\)/g, (_, label, href, title) => {
      const r = resolveLink(href, {});
      const ext = /^https?:\/\//.test(r);
      return keep(`<a href="${esc(r)}"${title ? ` title="${esc(title)}"` : ""}${ext ? ' rel="noopener"' : ""}>`) + label + keep("</a>");
    });
    // autolinks <https://...>
    t = t.replace(/<(https?:\/\/[^>\s]+)>/g, (_, u) => keep(`<a href="${esc(u)}" rel="noopener">${esc(u)}</a>`));
    // bare URLs
    t = t.replace(/(^|[\s(])(https?:\/\/[^\s<)\u0000]+[^\s<).,;:!?'"\u0000])/g, (_, pre, u) => pre + keep(`<a href="${esc(u)}" rel="noopener">${esc(u)}</a>`));
    t = esc(t);
    t = t.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, "$1<strong>$2</strong>");
    t = t.replace(/(^|[^*\w])\*(?=[^\s*])([\s\S]*?[^\s*])\*(?!\*)/g, "$1<em>$2</em>");
    t = t.replace(/(^|[^\w])_(?=[^\s_])([\s\S]*?[^\s_])_(?!\w)/g, "$1<em>$2</em>");
    t = t.replace(/~~(?=\S)([\s\S]*?\S)~~/g, "<del>$1</del>");
    t = t.replace(/ {2,}\n|\\\n/g, "<br>\n");
    let prev;
    do { prev = t; t = t.replace(/\u0000(\d+)\u0000/g, (_, i) => tokens[+i]); } while (t !== prev);
    return t;
  }
  const plain = (s) => inline(s).replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

  /* ----------------------------------------------------------------- blocks */
  function parse(lines, depth) {
    const out = []; // { type, html }
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }
      let m;

      if ((m = line.match(FENCE))) {
        const fence = m[1], lang = m[2];
        const ind = indentOf(line);
        const buf = [];
        i++;
        while (i < lines.length && !new RegExp(`^ {0,3}${fence[0]}{${fence.length},}\\s*$`).test(lines[i])) {
          buf.push(lines[i].slice(Math.min(ind, indentOf(lines[i]))));
          i++;
        }
        if (i >= lines.length) problems.push(`code block not closed (opened with ${fence})`);
        i++;
        const code = buf.join("\n");
        if (lang === "mermaid") {
          usesMermaid = true;
          out.push({ type: "mermaid", html: `<div class="diagram"><pre class="mermaid">${esc(code)}</pre></div>` });
        } else {
          const data = esc(code).replace(/\n/g, "&#10;");
          out.push({ type: "code", html: `<pre class="codebox"${lang ? ` data-lang="${esc(lang)}"` : ""}><code${lang ? ` class="language-${esc(lang)}"` : ""}>${esc(code)}</code><button class="copy" type="button" data-copy="${data}" aria-label="Copy code">Copy</button></pre>` });
        }
        continue;
      }

      if ((m = line.match(HEADING))) {
        let level = m[1].length;
        let raw = m[2];
        let id = null;
        const idm = raw.match(/^(.*?)\s*\{#([A-Za-z0-9_-]+)\}$/);
        if (idm) { raw = idm[1]; id = idm[2]; }
        if (level === 1) problems.push(`"# ${raw}": no H1 in the body, the title comes from the frontmatter`);
        if (level > 4) { problems.push(`heading level ${level} is deeper than ####: "${raw}"`); level = 4; }
        if (level === 1) level = 2;
        const html = inline(raw);
        const finalId = id ? (used.has(id) ? (problems.push(`duplicate heading id #${id}`), uniqueId(id)) : (used.set(id, 1), id)) : uniqueId(slugify(raw) || "section");
        headings.push({ level, id: finalId, text: plain(raw), depth });
        out.push({ type: "heading", level, id: finalId, html: `<h${level} id="${finalId}">${html}<a class="anchor" href="#${finalId}" aria-label="Link to this section"></a></h${level}>` });
        i++;
        continue;
      }

      if (HR.test(line)) { out.push({ type: "hr", html: "<hr>" }); i++; continue; }

      if (/^ {0,3}>/.test(line)) {
        const buf = [];
        while (i < lines.length && /^ {0,3}>/.test(lines[i])) { buf.push(lines[i].replace(/^ {0,3}> ?/, "")); i++; }
        const first = buf[0] || "";
        const cm = first.match(/^\[!([A-Z]+)\]\s*(.*)$/);
        if (cm) {
          const kind = cm[1];
          if (!CALLOUTS[kind]) problems.push(`unknown callout [!${kind}]`);
          const title = cm[2].trim() || CALLOUTS[kind] || kind;
          const inner = parse(buf.slice(1), depth + 1).map((b) => b.html).join("\n");
          const k = kind.toLowerCase();
          out.push({ type: "callout", html: `<aside class="callout callout-${k}" role="note" aria-label="${esc(plain(title))}"><p class="callout-title">${inline(title)}</p>${inner}</aside>` });
        } else {
          out.push({ type: "quote", html: `<blockquote>${parse(buf, depth + 1).map((b) => b.html).join("\n")}</blockquote>` });
        }
        continue;
      }

      if (line.includes("|") && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1]) && lines[i + 1].includes("-")) {
        const head = splitRow(line);
        const aligns = splitRow(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? "center" : /-:$/.test(c) ? "right" : ""));
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes("|")) { rows.push(splitRow(lines[i])); i++; }
        const cell = (tag, c, j, scope) => `<${tag}${scope ? ` scope="${scope}"` : ""}${aligns[j] ? ` style="text-align:${aligns[j]}"` : ""}>${inline(c || "")}</${tag}>`;
        const thead = `<thead><tr>${head.map((c, j) => cell("th", c, j, "col")).join("")}</tr></thead>`;
        const tbody = `<tbody>${rows.map((r) => `<tr>${head.map((_, j) => cell("td", r[j], j)).join("")}</tr>`).join("")}</tbody>`;
        out.push({ type: "table", html: `<div class="table-wrap" role="region" tabindex="0" aria-label="${esc(head.map(plain).join(", ").slice(0, 80))}"><table>${thead}${tbody}</table></div>` });
        continue;
      }

      if (isListStart(line)) {
        const ordered = ORDERED.test(line) && !BULLET.test(line);
        const first = line.match(ordered ? ORDERED : BULLET);
        const start = ordered ? parseInt(first[2], 10) : 1;
        const marker = ordered ? first[3] : first[2];
        const items = [];
        let loose = false;
        while (i < lines.length) {
          const lm = lines[i].match(ordered ? ORDERED : BULLET);
          if (!lm || (ordered ? lm[3] !== marker : lm[2] !== marker)) break;
          const contentCol = lm[1].length + (ordered ? lm[2].length + 1 : 1) + Math.min(lm[ordered ? 4 : 3].length, 4);
          const body = [ordered ? lm[5] : lm[4]];
          i++;
          while (i < lines.length) {
            const l = lines[i];
            if (!l.trim()) {
              // a blank line continues the item only if indented content follows
              let j = i; while (j < lines.length && !lines[j].trim()) j++;
              if (j < lines.length && indentOf(lines[j]) >= Math.min(contentCol, 2) && !(indentOf(lines[j]) < contentCol && isListStart(lines[j]) && indentOf(lines[j]) <= lm[1].length)) {
                for (; i < j; i++) body.push("");
                loose = loose || !isListStart(lines[j].trimStart());
                continue;
              }
              break;
            }
            const ind = indentOf(l);
            if (ind >= Math.min(contentCol, 2) && !(ind <= lm[1].length && isListStart(l))) { body.push(l.slice(Math.min(ind, contentCol))); i++; continue; }
            if (ind <= lm[1].length && (isListStart(l) || startsBlock(l))) break;
            // lazy paragraph continuation
            if (!startsBlock(l)) { body.push(l.trim()); i++; continue; }
            break;
          }
          items.push(body);
          // a blank line between two items makes the list loose
          let j = i; while (j < lines.length && !lines[j].trim()) j++;
          if (j > i && j < lines.length && (lines[j].match(ordered ? ORDERED : BULLET) || [])[ordered ? 3 : 2] === marker) { loose = true; i = j; }
        }
        const tag = ordered ? "ol" : "ul";
        const lis = items.map((body) => {
          const blocks = parse(body, depth + 1);
          const html = blocks.map((b) => (!loose && b.type === "p" ? b.inner : b.html)).join("\n");
          return `<li>${html}</li>`;
        });
        out.push({ type: "list", html: `<${tag}${ordered && start !== 1 ? ` start="${start}"` : ""}>${lis.join("")}</${tag}>` });
        continue;
      }

      // paragraph
      const buf = [line.trim()];
      i++;
      while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) {
        if (lines[i].includes("|") && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1])) break;
        buf.push(lines[i].replace(/^\s+/, "")); i++;
      }
      const raw = buf.join("\n");
      if (/^<\/?[a-zA-Z][\w-]*(\s[^>]*)?>/.test(raw)) problems.push(`raw HTML is not allowed: ${raw.slice(0, 60)}`);
      const inner = inline(raw);
      out.push({ type: "p", inner, html: `<p>${inner}</p>` });
    }
    return out;
  }

  const src = String(text).replace(/\r\n?/g, "\n").replace(/\t/g, "    ").replace(/<!--[\s\S]*?-->/g, "");
  const blocks = parse(src.split("\n"), 0);
  return { html: blocks.map((b) => b.html).join("\n"), headings, problems, usesMermaid, plain };
}

/** Split frontmatter from a Markdown file. Values are single-line strings. */
export function parseFrontmatter(text) {
  const src = String(text).replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: {}, body: src, hasFrontmatter: false };
  const data = {};
  for (const line of m[1].split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    data[kv[1]] = v;
  }
  return { data, body: src.slice(m[0].length), hasFrontmatter: true };
}
