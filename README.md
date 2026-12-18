<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/lockup-on-dark-640.png">
  <img src="docs/assets/brand/lockup-on-light-640.png" alt="GTM OS logo: an orange G with the words go to market os" width="320">
</picture>

### The self-hosted operating system for go-to-market

One typed record of who you sell to, engines that do the work, and agents that act only within what a person approved.

[![npm](https://img.shields.io/npm/v/@gtmos/cli?style=flat-square&label=%40gtmos%2Fcli&color=17181b)](https://www.npmjs.com/package/@gtmos/cli)
[![Docs](https://img.shields.io/badge/docs-site-f26a43?style=flat-square)](https://ay-automate.github.io/gtmos-releases/)
[![Node 22+](https://img.shields.io/badge/node-22%2B-17181b?style=flat-square)](#requirements)
[![Self-hosted](https://img.shields.io/badge/self--hosted-Docker-f26a43?style=flat-square)](#install)
[![Video series](https://img.shields.io/badge/videos-41%20clips-17181b?style=flat-square)](https://ay-automate.github.io/gtmos-releases/videos/index.html)

[Docs](https://ay-automate.github.io/gtmos-releases/) · [Start](https://ay-automate.github.io/gtmos-releases/start/) · [Install](#install) · [Upgrade](#upgrade) · [Releases](https://ay-automate.github.io/gtmos-releases/releases/) · [Videos](https://ay-automate.github.io/gtmos-releases/videos/index.html) · [Help](https://ay-automate.github.io/gtmos-releases/help/)

If GTM OS saves you time, please star this repository: it helps other GTM engineers find it.

</div>

---

**GTM OS is a self-hosted operating system for go-to-market.** It keeps one typed record of your accounts, contacts, deals and signals, runs the engines that find, score, route and reach them, and works through an agent: Claude Code, Codex or any MCP client. Agents propose; by default, a person approves anything that reaches a customer.

This repository holds **releases and documentation only**. The source code is not published here. The documentation site is built from [`docs-src/`](docs-src/README.md) into [`docs/`](docs/).

| | |
|---|---|
| **One record** | Accounts, contacts, deals and signals live in one typed model. Your ICP, scoring and voice are defined once, and every engine reads them. |
| **People approve** | By default, every customer-facing action waits for a person's approval. On a team a second person approves; working alone, you can approve your own changes. Agents never approve their own work by default. |
| **Dry Mode first** | A new organization starts in Dry Mode. Engines draft until a person sets each one live. |
| **Engines that act** | Signals, Qualification, Outreach, Performance Ads, SEO & GEO, Enrichment, Merges, Plays and Routing, on your own data. |
| **Upgrades that keep your data** | Every upgrade takes a verified backup first, and its migrations are additive. If a step fails, the images roll back. |

## Latest release

<!-- release-status:start -->
> **GTM OS 0.3.3 is rolling out.** It is on the beta channel; the stable channel still gives 0.3.2. To try 0.3.3 now, update the CLI first (`npm i -g @gtmos/cli@latest`, 0.3.3 or newer), then pin the version: `gtm setup --version 0.3.3` for a new install, or `gtm backup`, then `gtm upgrade --to 0.3.3 --yes` from 0.3.2. What changes: [0.3.3 release notes](https://ay-automate.github.io/gtmos-releases/release-0.3.3.html).
<!-- release-status:end -->

**GTM OS 0.3.2** (CLI `@gtmos/cli` 0.3.2, 30 November 2026) is the stable release. Images: `ghcr.io/ay-automate/gtmos-{api,worker,mcp,console}:0.3.2` for linux/amd64 and linux/arm64 (also tagged `stable`). Release notes: [0.3.2](https://ay-automate.github.io/gtmos-releases/release-0.3.2.html). Previous release: [0.3.1](https://ay-automate.github.io/gtmos-releases/release-0.3.1.html). Every release: [Releases](https://ay-automate.github.io/gtmos-releases/releases/).

## Requirements

- Docker on the machine that runs GTM OS. A pilot host needs about 2 CPUs and 4 GB of memory.
- Node 22 or later for the `gtm` CLI.
- Claude Code, which runs the setup with you (recommended).

## Install

```bash
npm i -g @gtmos/cli
mkdir my-gtm && cd my-gtm
gtm init
```

Then open Claude Code in that folder (restart it if it was already open) and run:

```
/setup-gtmos
```

Claude installs GTM OS, creates your organization and its owner, connects itself, and asks you only for what a person has to provide: names and emails, sign-ins, keys you keep private and DNS records. Then follow the [quick start](https://ay-automate.github.io/gtmos-releases/start/) and [Setup in order](https://ay-automate.github.io/gtmos-releases/setup/).

Manual setup, without Claude, for one person:

```bash
gtm setup ./instance --org "Example Co" --email you@example.com
```

For a team, where a second person approves changes, add `--team --approver-email approver@example.com`. From CLI 0.3.3 the passwords are kept in your OS keychain (or a sealed private file), not in `./instance/.env`: see the owner password in your own terminal with `gtm login --instance ./instance --as owner --reveal`. CLI 0.3.2 saves them in `./instance/.env`. Sign in to the console at http://localhost:3000, create an agent key in **Settings > Developer**, then connect the CLI and check the install:

```bash
gtm init --url http://localhost:3001 --key <agent key>
gtm doctor --strict
```

Install the CLI globally (`-g`). A project-local install or `npx` is not supported.

## Upgrade

Upgrade the CLI first, then the instance:

```bash
npm i -g @gtmos/cli@latest
gtm upgrade --check
gtm backup
gtm upgrade --channel stable --dry-run
gtm upgrade --channel stable --yes
gtm init --refresh        # in each project folder
```

A real upgrade needs `--yes`. A plain `gtm upgrade` never moves an install that is pinned to a version: choose the target with `--channel stable` or `--to <version>`. Upgrades never remove or rewrite your data, take a verified backup first, and roll back by swapping the images if a step fails. Your live database is never restored over. Full steps: [Upgrade and roll back](https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html).

Coming from an older release? Read the "Before you upgrade" part of each release you skip: [0.3.1](https://ay-automate.github.io/gtmos-releases/release-0.3.1.html), [0.3.0](https://ay-automate.github.io/gtmos-releases/release-0.3.0.html), [0.2.6](https://ay-automate.github.io/gtmos-releases/release-0.2.6.html), [0.2.5](https://ay-automate.github.io/gtmos-releases/release-0.2.5.html) (from 0.2.5 the ports bind to `127.0.0.1` only).

## Find what you need

| You want to | Read |
|---|---|
| Install and get a first result | [Start](https://ay-automate.github.io/gtmos-releases/start/) |
| Set up an organization step by step | [Setup](https://ay-automate.github.io/gtmos-releases/setup/) |
| Upgrade, roll back, back up and restore | [Operate](https://ay-automate.github.io/gtmos-releases/operate/) |
| Understand approvals and Dry Mode | [Governance](https://ay-automate.github.io/gtmos-releases/governance/) |
| Learn what each engine does | [Engines](https://ay-automate.github.io/gtmos-releases/engines/) |
| Look up the CLI, operations and the long guides | [Reference](https://ay-automate.github.io/gtmos-releases/reference/) |
| Fix a message you see on screen | [Help](https://ay-automate.github.io/gtmos-releases/help/) |
| Feed the docs to an AI agent | [llms.txt](https://ay-automate.github.io/gtmos-releases/llms.txt) |

## Video series

A six-part series from install to a system you trust: https://ay-automate.github.io/gtmos-releases/videos/index.html. All 41 clips are available. Some were recorded on earlier versions, so a few page names on screen are older than the docs. The MP4 files are assets of the `videos-v1` release; captions, transcripts and posters are in this repository. How clips are published: [docs/videos/README.md](docs/videos/README.md).

## Support

Open an issue in this repository: https://github.com/ay-automate/gtmos-releases/issues. Never paste keys, tokens or customer data into an issue.
