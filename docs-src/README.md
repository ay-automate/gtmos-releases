# docs-src: the source of the documentation site

Every documentation page on https://ay-automate.github.io/gtmos-releases/ is written here in Markdown and
built into `docs/` by `node tools/build-docs.mjs`. Never edit a generated `.html` file by hand: edit the
Markdown, run the build, and commit both.

```bash
node tools/build-docs.mjs            # build every page, the search index, sitemap, llms.txt and 404
node tools/build-docs.mjs --check    # exit 1 if anything is out of date, a link is broken or a rule fails
```

This file is not published.

## Where a page goes

| Folder | Section in the site nav | What belongs there |
|---|---|---|
| `start/` | Start | Install, the 30 minute quick start, one person or a team |
| `setup/` | Setup | The setup steps in order, each with a "done when" check |
| `operate/` | Operate | Daily and weekly work, upgrade, rollback, backup and restore, images, day two |
| `governance/` | Governance | Approvals, sign and promote, Dry Mode switches, one-person approval |
| `engines/` | Engines | One page per engine |
| `reference/` | Reference | CLI, operations, definition kinds, the long single-page guides |
| `help/` | Help | Troubleshooting by the message on screen, FAQ, known limits |

A file `docs-src/<section>/<name>.md` is built to `docs/<section>/<name>.html`. `index.md` in a folder is
the section's landing page. A page can set `output:` to keep an older public URL (the user guide, the
product documentation and the engineer guide keep their root URLs this way).

## Frontmatter

Every page starts with a frontmatter block. Values are plain text on one line, no quotes needed.

```markdown
---
title: Back up and restore
description: Take a backup with gtm backup, keep the master key apart, and restore without ever writing over live data.
section: operate
order: 30
nav: Backup and restore
schema: howto
since: 0.3.2
updated: 2026-11-30
---
```

| Key | Required | Meaning |
|---|---|---|
| `title` | yes | The page H1 and the browser title. Under 60 characters. |
| `description` | yes | Search result text, 110 to 160 characters, one plain sentence. |
| `section` | yes | One of the folders above. Must match the folder. |
| `order` | no | Position in the section sidebar, lowest first (default 100). |
| `nav` | no | Short label for the sidebar (default: the title). |
| `schema` | no | `article` (default), `howto` (numbered steps), `faq` (each `###` heading is a question), `reference`. |
| `since` | no | The GTM OS version a page first applies to, for example `0.3.2`. Shown as a "From 0.3.2" chip. |
| `version` | no | The GTM OS version the page is written for (default: the site version in `site.json`). |
| `updated` | no | Last content change, `YYYY-MM-DD`. Used for the sitemap `lastmod` and the page footer. |
| `output` | no | Override the output path inside `docs/`, for example `user-guide.html`. |
| `toc` | no | `false` hides the "On this page" list. |

## Markdown that the build understands

Write plain CommonMark. The build supports exactly this, and `--check` fails on anything it cannot place:

- Headings `##`, `###`, `####`. Do not write a `#` H1: the title comes from the frontmatter. Give a heading
  a fixed id with `{#id}` at the end, for example `## Upgrade {#upgrade}`, whenever other pages or older
  URLs link to it. Without it the id is made from the heading text.
- Paragraphs, `**bold**`, `*italic*`, `` `code` ``, links `[text](url)`, images `![alt text](path)`.
  Alt text is required.
- Links to other pages use the Markdown file path, for example `[Back up first](../operate/backup-restore.md#before)`.
  The build rewrites `.md` to `.html` and `--check` fails if the page or the `#anchor` does not exist.
  Links to the release pages use `../release-0.3.2.html` style paths (they are built by `tools/render-release.mjs`).
- Bullet lists `- ` and numbered lists `1. `, nested by indenting two or more spaces. A continuation
  line, a code block or a nested list inside an item is indented to match the item text.
- Code blocks with three backticks and an optional language. They get a Copy button.
- Tables in pipe form with a header separator row (`|---|---|`).
- Callouts in the GitHub form. The first line chooses the kind and may carry a title:

  ```markdown
  > [!NOTE]
  > Plain information.

  > [!TIP]
  > A shortcut or a good habit.

  > [!IMPORTANT]
  > Something you must do.

  > [!WARNING]
  > A step that can cost money, send something or lose data.

  > [!CAUTION]
  > A breaking change.

  > [!LIMITS] Known limits in 0.3.2 (2026-11-30)
  > - One honest limit per line, removed when it is fixed.

  > [!CHANGED] From 0.3.2
  > What behaves differently from this version, and what older versions do instead.
  ```
- `---` on its own line is a horizontal rule. HTML comments are removed. No other raw HTML.
- Numbers that change from release to release come from `docs-src/site.json` (`facts`). Write
  `{{operations}}`, `{{definition_kinds}}`, `{{version}}` and so on, never the number itself, so one edit
  at the release cut updates every page. Inside code blocks the placeholders are replaced too.

## House rules (checked by `--check`)

- Plain words, short sentences. No em dashes or en dashes: use a colon, a comma or a new sentence.
- No organization, customer, brand, project or person names. GTM OS and the names of vendor tools it
  connects to (HubSpot, Slack, Google, Claude, Codex, Docker, npm, GitHub and so on) are fine. Use
  Example Co, `example.com`, `you@example.com` and `approver@example.com` in examples. The `ay-automate`
  GitHub organization appears only inside the required URLs (`github.com/ay-automate/...`,
  `ay-automate.github.io/...`, `ghcr.io/ay-automate/...`).
- No keys, tokens or secrets, not even fake ones that look real. Write `<your key>`.
- Never say a version is released before its tag, images and npm package exist. Release state lives in
  `docs/assets/release-status.js`; the pages describe behaviour and say "from 0.3.2" where it changed.
- Every claim about how GTM OS behaves must be checked against the GTM OS source before it is written.
