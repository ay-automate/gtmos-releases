# GTM OS product documentation

> How GTM OS works: its architecture, core concepts, engines, end-to-end flows, integrations, agents, security and the honest limits of 0.3.3.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/product-documentation.html

GTM OS is a self-hosted platform that holds your go-to-market data in one typed model, runs the work through engines, and lets people and AI agents operate all of it through one governed interface. This page explains how it is built and how it behaves, for GTM teams and for engineers. The [user guide](https://ay-automate.github.io/gtmos-releases/user-guide.html) covers daily work in the console. The [GTM engineer guide](https://ay-automate.github.io/gtmos-releases/gtm-engineer-guide.html) covers install, configuration and operations step by step.

Written for GTM OS 0.3.3, which is not released yet. The 0.3.1 and 0.3.2 changes are folded in here: see the [0.3.1 release notes](https://ay-automate.github.io/gtmos-releases/release-0.3.1.html) and the [0.3.2 release notes](https://ay-automate.github.io/gtmos-releases/release-0.3.2.html). For 0.3.3, the [user guide](https://ay-automate.github.io/gtmos-releases/user-guide.html#whats-new-033) lists what changed, [Before you upgrade to 0.3.3](#before-you-upgrade) says what to read first, and the [0.3.3 release notes](https://ay-automate.github.io/gtmos-releases/release-0.3.3.html) have the full list. When this page and a live instance disagree, the live registry (`gtm_describe`) wins.

## What GTM OS is {#what}

An operating system for go-to-market that you host and agents run.

At a glance:

- 1025 operations in one registry.
- 47 definition kinds, plus 4 other config kinds.
- 35 canon object types.
- 10 blueprints.
- The engines in the console rail, in order: Signals, Qualification, Outreach, Performance Ads, SEO & GEO, Enrichment, Merges, Plays and Routing.

**For GTM teams.** Most GTM teams run on a stack of tools that each hold a slice of the customer and none of which agree. GTM OS replaces that with one system: your accounts, contacts, deals, signals and activity live in one place, and the work on top of them (finding intent, enriching records, scoring accounts, routing, sequencing, merging duplicates, running plays, SEO, paid ads) runs as engines you configure. You describe your motion once (who your ICP is, which signals matter, how many emails a mailbox may send, who must never be contacted) and the engines follow it. Nothing reaches a customer, a CRM or an ad account until a person on your team approves it.

**Under the hood.** A small kernel holds the runtimes and the meta-model and contains no GTM business objects. Everything a company recognizes as GTM ships as packages on top (engines, ontology modules, connectors, screens, packs, blueprints). Every capability is an **operation** in one registry. REST, the TypeScript SDK, the `gtm` CLI and the MCP server are all generated from it and all call the same `runOperation` pipeline, so authorization and approvals cannot be bypassed. Stack: Next.js console, NestJS API, Postgres with pgvector, Prisma, Better Auth, Cedar authorization, CEL expressions, a Postgres-native durable flow runtime, pnpm and Turborepo.

### Who it is for

| Who | What they do |
|---|---|
| GTM engineers | Design the scoring, routing, sequencing and data rules, usually working through Claude Code or Codex. |
| Revenue and marketing leaders | Owners and admins who approve sends, merges, budget changes and config before they go live. |
| Agencies | Run GTM inside client organizations through delegations, with the client keeping approval rights. |

### The core idea

GTM OS is built so that an AI agent can do the work of a GTM engineer without being trusted blindly. The agent gets the same operations a human admin has. What it cannot do, by default, is approve its own work (the one exception is a grant a person gives it in a one-person organization), widen its own authority, consent to OAuth in a browser, or loosen a safety switch (it can turn Dry Mode on, never off). Those stay with people. In plain terms: the agent builds and proposes, a person decides, and the kernel records who did what.

GTM OS is to go-to-market what WordPress is to the web: a stable core you install on your own infrastructure, plus packages that deliver the work. You own the data and the deployment, and you can take an organization's data out at any time with `gtm org export`.

### How it is delivered

**What you get.** A complete go-to-market workspace that runs on your own machine or cloud: a web console with your CRM (companies, contacts, deals), the engines that find, score, route and reach accounts, an approvals inbox, and a built-in agent workspace so Claude Code or Codex can set up and run the system with you. It is self-hosted, so your pipeline data never sits in someone else's SaaS.

**How you set it up.** You do not configure it by hand. In an empty folder you open Claude Code and run `gtm init`, then `/setup-gtmos`. Claude installs GTM OS, creates your organization, connects it to itself, and asks you only for the things a person has to provide:

- your organization name and your email, and for a team, the email of a second approver (a different person);
- link your integrations account once, then connect each app you use (CRM, Gmail, Calendar, Slack, Search Console, Ahrefs, and about 1,700 more) from one grid;
- a way for the built-in agents to reach an AI model: an API key, or a Claude or Codex subscription you already pay for (the subscription runner);
- the API keys you choose to add (looot for data, an email sender), which you paste in the console;
- the DNS records for your sending domain, if you will send email.

Since 0.3.1, setup is for one person by default: you approve your own changes and no second approver is asked for. A team opts in to "A second person must approve". Change it any time in Settings > Safety, on the card "Who can approve changes".

**From setup to working system.** Then **Setup** in the console or `/build-gtm-system` with your agent. Setup is one rail of eight steps, from connecting an AI model to going live, and a step can be marked done only while the facts it needs hold. Either path interviews you about your ICP, offer, markets, channels and goals, drafts each definition with the evidence behind it, and builds the engines. You review and approve. When you are happy, **Environments > Go live** signs everything and promotes it to production with a single approval. Expect roughly an hour for a first setup, most of it answering questions and approving. A **first-win checklist** on Home shows eight milestones computed from what really happened in your workspace, and opt-in operator nudges tell owners and admins when something needs them.

**Safe by default.** A new install runs in **live mode**: anything not connected says so plainly and names the missing key, instead of showing invented numbers. A new organization starts with organization Dry Mode on and every engine dry, so it drafts and records but sends and writes nothing outside until an owner or admin turns Dry Mode off and sets each engine live. Nothing is sent, merged or published without a person approving it. Dry Mode, for the whole organization and for each engine, shows what would have happened first, and the claims gate checks every factual claim in outbound content against proof you approved. A separate demo mode with sample data exists only for walkthroughs: never use it with real prospects.

**Who does what.** A GTM lead owns the decisions and approvals. The agent (or a GTM engineer) does the building. An IT person is only needed if you host it on company servers. Day to day, the team works in the console: Qualification's Today tab, company pages, outreach approvals and the engine pages.

**What it costs to run.** The software itself has no license fee. You pay only for what you connect: the AI model you choose (or the subscription you already have), looot data credits for enrichment and signals (with per-run spend caps), your integrations plan and metered app calls (with a monthly limit), and the machine it runs on.

**Staying current.** New versions arrive as an upgrade command. Back up, upgrade the CLI first, then the instance: it takes its own verified backup, rehearses the migration on a copy, and rolls back by swapping the images if anything fails. An upgrade never touches, removes or loses your data: every release migration is additive. Your configuration, data and approvals history carry over.

**Under the hood.** Four images, `gtmos-api`, `gtmos-console`, `gtmos-worker` and `gtmos-mcp`, plus `pgvector/pgvector:pg16`, wired by a generated `docker-compose.yml`. Default ports: console 3000, API 3001, MCP 3004, all bound to `127.0.0.1` (see below). The `gtm` CLI installs from npm (`@gtmos/cli`). The images are public on GHCR (`ghcr.io/ay-automate/gtmos-{api,worker,mcp,console}`), tagged with each release version and with `stable`, and the releases and docs live in the [GTM OS releases repository](https://github.com/ay-automate/gtmos-releases). `gtm setup` pulls them. `--version <tag>` pins a release, and the default follows the `stable` channel. Locally built images can still be used with `--version <tag> --no-pull`.

```bash
npm i -g @gtmos/cli
mkdir my-gtm && cd my-gtm && claude
! gtm init                      # agent workspace + docs, even with no instance yet
/setup-gtmos                    # Claude runs gtm setup, the agent key, connections

# by hand instead, just you:
gtm setup ./instance --org "Example Co" --email you@example.com
# or a team, where a second person approves:
gtm setup ./instance --org "Example Co" --email you@example.com --team --approver-email approver@example.com
gtm doctor --strict             # what is live, unverified, missing
```

`gtm init` writes `CLAUDE.md` at the project root, `AGENTS.md`, `.mcp.json` (the key is read from `GTMOS_AGENT_TOKEN`, never written to a file), the skills and commands, and `docs/gtmos/` (reference generated from the live registry, plus the guides). `GTMOS_LIVE=true` is written into a new `.env`, and `--demo` writes the keyless demo floor. Upgrades: `gtm upgrade --check`, then `gtm upgrade --channel stable --dry-run` and `--yes` (see below).

> [!CHANGED] From 0.3.2
> The four images are built for linux/amd64 and linux/arm64 and published as one multi-architecture tag, so Apple Silicon and Linux arm64 hosts run them natively. 0.3.1 and earlier are amd64 only. arm64 was proven under emulation; the first run on real arm64 hardware is still to be confirmed. Upgrading from 0.3.1 on an arm64 host pulls the new arm64 images.

### Self-hosting and upgrading

**For GTM teams.** *Closed by default.* A self-hosted instance accepts connections from its own machine only. To let your team in from the network you put a reverse proxy with HTTPS in front (the safe choice, and a short job for whoever hosts the server), or you open the ports on purpose. If you only use GTM OS on one machine, nothing changes.

*Upgrades.* Take a backup, update the CLI, then check what is available, rehearse, and upgrade. The upgrade backs up and verifies your data again before anything changes, and its migrations are additive. If a step fails, GTM OS puts the previous version back. Your data is never restored over the live database.

**Under the hood.** *Bind address.* `gtm up` publishes the console, API and MCP ports on `127.0.0.1`, like Postgres. The address is one `.env` variable, `GTMOS_BIND_ADDRESS` (`127.0.0.1` by default; `0.0.0.0` for every interface, only behind a firewall; a private IP for a proxy on another host). Change it by editing `.env` and running `gtm up` again, or create the instance with `gtm up --bind 0.0.0.0`. `gtm up` rewrites `docker-compose.yml` on every run, so never edit the compose file to open ports. A `--bind` flag passed to an existing instance is ignored and reported, because the existing `.env` wins.

*Reverse proxy.* Point `app.`, `api.` and optionally `mcp.` hosts at the server (one parent domain, so the session cookie is shared), open only 80 and 443, set `PUBLIC_API_URL`, `PUBLIC_CONSOLE_URL` and `PUBLIC_MCP_URL` in `.env` to the https origins, and proxy each host to `127.0.0.1:3001`, `:3000` and `:3004`. Caddy gets the certificates for you. Verify with `curl https://api.example.com/health` and `ss -tlnp | grep -E ':(3000|3001|3004|5432)\b'`: every line must show `127.0.0.1`. A mismatch between the public URLs and the browser origin shows up as login loops or unstored cookies.

*Upgrade path.* Update the CLI first: `npm i -g @gtmos/cli@latest`, because the CLI renders the compose file (and `gtm backup` exists from CLI 0.3.2). Then take a backup with `gtm backup`. Then `gtm upgrade --check` (read-only), `gtm upgrade --channel stable --dry-run` and `gtm upgrade --channel stable --yes` (or `--to 0.3.3`). A plain `gtm upgrade` never moves a pinned install: use `--channel` or `--to <version>`. Steps: fetch and verify the signed release list (no downgrade, no skipped required stop, additive-only, minimum CLI), preflight (one update at a time, free disk of twice the database plus 2 GB), pull and check image digests, refuse any non-additive migration (no override), stop the services, take and verify a backup, rehearse the migration on a restored copy and compare tables, columns, row counts and checksums, migrate inside the new image, start, verify, keep the newest five backups. Run the worker on the new version. Rollback is an image swap only. Before you roll back from 0.3.2 to 0.3.1 or 0.3.0, read the runs with `enrichment.list_runs` and wait until no run is `queued` or `running`: 0.3.2 stores an unfinished enrichment run without a finish time, and the older release cannot read it, so its enrichment run listing fails. The rollback check does not warn about this on 0.3.2. A run whose worker stopped can stay `queued` or `running` until the next run of that record type starts, which first marks it failed. So if a run's `updatedAt` is more than 20 minutes old, start a new run of that record type with the worker running, wait for it to finish, read the list again, then roll back. From 0.3.3 this is fixed. `gtm restore` is the last resort for damaged data (see [Back up and restore](#backup)).

*Migrations in 0.3.3.* Ten, all expand-only: `20270729000000_recommendation_withdraw`, `20270730000000_new_org_safety_defaults`, `20270731000000_workspace_profile_typed`, `20270801000000_dry_mode_held_reindex`, `20270802000000_stepup_passkey`, `20270803000000_provider_data_retention`, `20270803500000_approver_seat_role_profile`, `20270804000000_envelope_record_edits`, `20270805100000_crm_deal_amount_stage_order`, `20270805200000_enrichment_run_kind_result`. They add nullable or defaulted columns, one table (passkeys), one index (on stored paid lookup results, built without CONCURRENTLY), two widened checks and a trigger that writes the safety settings of a new organization. Nothing is backfilled and nothing you stored is rewritten or removed. Organizations on the schema isolation tier get the same changes in their own schema from a step that only `gtm upgrade` runs. Going back swaps the images to 0.3.2, and nothing in the 0.3.3 data blocks it. From CLI 0.3.3 the upgrade ends with a restart checklist, and the owner password moves out of `.env` into the OS keychain or a sealed private file.

*Migrations in 0.3.2.* Eight, all expand-only: `20270720000000_enrichment_run_progress`, `20270721000000_model_runner`, `20270722000000_model_runner_detected`, `20270722000100_worker_heartbeat_detail`, `20270726000000_worker_desired_state`, `20270727000000_dq_not_duplicate`, `20270728000000_b12_agent_lifecycle`, `20270729000000_sync_completeness_archived`. They add columns to the enrichment run, the agent record, the worker heartbeat, the instance state row and the HubSpot completeness snapshot, and three tables (two for the subscription runner, one for "Not a duplicate"). Nothing you stored is rewritten or removed. Going back swaps the images to 0.3.1 and keeps the added columns and tables; wait until no enrichment run is `queued` or `running` first (see the upgrade path above). After the upgrade, the first rescan re-scores every scored account once.

*System email.* Invitations, password reset, email verification and setup reminders go out through a transport you choose in `.env`: `EMAIL_TRANSPORT` (`smtp`, `webhook` or `none`; left empty it is inferred), with `SMTP_HOST`, `SMTP_PORT` (587), `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` and `EMAIL_FROM`, or per-purpose webhook addresses (`RESET_PASSWORD_WEBHOOK_URL`, `VERIFICATION_EMAIL_WEBHOOK_URL`, `INVITATION_EMAIL_WEBHOOK_URL`, `OPERATOR_NUDGE_WEBHOOK_URL`). With none configured the instance still runs and the first owner can be created, but those mails are not sent: each skip is logged with the recipient and the kind of mail, and the link itself is never logged in production. `gtm member add` creates a verified teammate without email. The daily update and open-ask reminders use the organization's own Resend connection instead.

*Operator settings.* `GTMOS_LIVE` must be `true` or `false` in production or the api, worker and mcp images refuse to start (an upgrade writes `false` into an older `.env`). `GTMOS_PLATFORM_CREDENTIAL_PROVIDERS` lists the providers whose instance keys organizations may fall back to; setting it replaces the default list. After the CLI upgrade, `gtm init --refresh` takes the new skills and subagents. Settings > Worker shows whether a worker is running and which paid or outward kinds of background work it may take.

### Back up and restore {#backup}

`gtm backup` takes a verified `pg_dump` of the whole database (every organization) into the instance's `backups` folder, reads it back before it counts, and changes nothing. A `.meta.json` next to it names the master key the backup needs as a fingerprint, never the key.

- **Backups never hold the master key.** No `GTMOS_MASTER_KEY` and no role passwords. Your stored credentials are in them, sealed with the master key. Keep the master key apart from the backup, in your secret store: without it a restore brings back your data but every stored credential is unreadable.
- **Backups are not encrypted** and hold personal data. Keep the folder private and move copies off the machine.
- **`gtm restore <file>` never restores over the live database.** It renames the live one to `gtmos_before_restore_<stamp>`, restores into a new one by section, and puts the old one back and restarts the apps if anything fails.
- An unattended `--yes` restore is refused when the master key differs from the one the backup was sealed with.
- A missing or malformed `GTMOS_MASTER_KEY` gives a clear "not configured" error with what to do.

```bash
gtm backup                                     # backups/gtmos-backup-<stamp>.dump (+ .meta.json)
gtm backup --out /safe/place/before-change.dump
gtm restore backups/gtmos-backup-<stamp>.dump  # asks you to type the database name
gtm restore <file> --yes                       # unattended
```

> [!CHANGED] From 0.3.2
> `gtm backup` and `gtm restore` are new. On 0.3.1, `gtm upgrade` still takes its own verified backup before each update, and a manual backup is a `pg_dump` from the instance folder: `docker compose --env-file .env -f docker-compose.yml exec -T postgres pg_dump -U gtmos -d gtmos -Fc > gtmos-backup.dump`.

There is no organization-scoped restore: `gtm org export` writes one organization's data, but nothing loads that bundle back. Backups are consistent as of one moment, not point-in-time recovery, so schedule `gtm backup` yourself.

### Before you upgrade to 0.3.3 {#before-you-upgrade}

> [!CAUTION] Before you upgrade to 0.3.3
> - **Update the CLI first, then take a backup.** `npm i -g @gtmos/cli@latest`, `gtm backup`, then `gtm upgrade --to 0.3.3 --yes`. The console banner says the same, in this order.
> - **The owner password leaves `.env`.** The first `gtm upgrade`, `gtm up` or `gtm doctor` with CLI 0.3.3 moves it into the OS keychain or a sealed private file. `gtm login --instance <dir> --as owner --reveal` shows it in your own terminal. CLI 0.3.2 cannot read it there.
> - **Schema isolation tier:** upgrade with `gtm upgrade`, never by pulling images and running `gtm up`.
> - **Plan a quiet time** when you have a lot of paid lookup history: one index on those results is built without CONCURRENTLY.
> - **New organizations start safe:** organization Dry Mode on, every engine dry, every paying or outward background job off. Existing organizations keep their settings.
> - **Envelope permissions granted before 0.3.3 cover no record edit.** Grant "Let an agent edit records" if you want one.
> - **A repeated paid lookup replays.** The same idempotency key within 30 days returns the first answer at no cost; the same key with other arguments is refused with `CONFLICT`.
> - **After the upgrade,** work through the restart checklist: API, worker, a console reload, an MCP reconnect and `gtm doctor`.

### Before you upgrade to 0.3.2 {#before-you-upgrade-032}

> [!CAUTION] Before you upgrade to 0.3.2
> - **Operations refuse input keys they do not know.** Before, an unknown key was ignored. Now the call fails with `VALIDATION_FAILED` and nothing runs. A script or client that sends extra keys must drop them. Use `gtm_describe` to read an operation's inputs.
> - **Operations refuse a lone surrogate.** Text with an unpaired half of an emoji in any string value or key is refused up front with `VALIDATION_FAILED` that names where it is. Well-formed text, emoji included, is unchanged.
> - **`records.list`, `records.aggregate` and `records.facets` refuse a kind that is not a canon typed object.** The built-in kind `gtm.lane` is the one known case. It now answers `VALIDATION_FAILED` ("not a canon typed object") instead of a database error.
> - **Enrichment runs over more than two records are background jobs.** `enrichment.enrich_accounts` returns a run id; read it with `enrichment.list_runs` (`runId`). The worker must run this version. `limit` is now an accepted name for `maxEntities`.
> - **Agents read more by default.** A key that holds an app's grant can read that app's read-only tools whatever the app's category label says. Egress, search, scrape, model, enrichment and people-data categories stay denied.
> - **Unverified signals are visible to the verifier.** `signals.feed` and `signals.review_queue` list them for agents and people alike. They still never reach sellers, outreach or scores.
> - **Existing organizations keep the binding they applied.** The headcount rule now skips an account without a LinkedIn company URL and falls back to the company lookup. Re-apply the blueprint to pick up the new mapping.
> - **Background job kinds that spend money or send outward are off by default for organizations created from this version on.** An owner or admin switches each kind on in Settings > Worker. An organization created before keeps running what it ran.
> - **Qualification only scores prospects and customers.** An account marked other, partner or former customer stays in the CRM but drops out of the rescan, tiers, ranked and hot lists, KPIs and the qualified hand-off. Its stored scores are kept.
> - **The first rescan after the update re-scores every scored account once,** and scores and disqualifiers can move: signals now age from the event date.
> - **Outreach drafts are checked before they can go out,** and with no AI model connected a personalised draft is refused. Read the held drafts under "Needs a fix" before you approve a batch.
> - **Signal dates are checked everywhere.** A date that is not real, before 1990-01-01 or more than 24 hours ahead is refused at every ingest path.
> - **Migrations are additive.** Eight, expand-only (listed above).

## Architecture {#architecture}

The product has four layers. The kernel is the stable core. The standard library (stdlib) is the first-party GTM content built on it. Apps are the processes you run. The SDK is the public API that packages build against.

```mermaid
flowchart TB
  subgraph People["Humans and agents"]
    H["Console users"]
    AG["Claude Code, Codex, any MCP agent"]
    OP["Operator with the gtm CLI"]
  end
  subgraph Apps["apps"]
    CON["console (Next.js)"]
    API["api (REST, tRPC, OpenAPI)"]
    MCP["mcp (streamable HTTP)"]
    WK["worker (jobs, plays, agent loops)"]
  end
  subgraph Kernel["kernel"]
    REG["Operation registry and pipeline"]
    POL["Policy: Cedar, gate, Dry Mode"]
    DP["Data plane: observe, resolve, project"]
    BR["Broker and cost ledger"]
    MG["Model gateway"]
    FL["Flow runtime, plays, lanes"]
    CFG["Config store, environments"]
  end
  subgraph Stdlib["stdlib packages"]
    ENG["Engines"]
    ONT["Ontology modules"]
    CNX["Connectors"]
    SCR["Screens and packs"]
  end
  DB[("Postgres with RLS and pgvector")]
  H --> CON
  AG --> MCP
  OP --> API
  CON --> API
  API --> REG
  MCP --> REG
  WK --> REG
  REG --> POL
  REG --> DP
  REG --> BR
  REG --> MG
  REG --> FL
  REG --> CFG
  ENG --> REG
  CNX --> BR
  DP --> DB
  CFG --> DB
```

### The kernel

The kernel imports nothing from stdlib, and packages never get a raw database connection: the only database access goes through kernel stores under row-level security. CI enforces these boundaries.

| Part | In plain words | Technically |
|---|---|---|
| `operations` | The single list of everything the system can do. | Operation registry and the unified pipeline: validate, org context, authz, guards, disposition, approval, execute, events and audit. Generates the SDK and OpenAPI. |
| `runtime` | The approval queue and the record of what ran. | Runs, actions, approvals, executions, receipts, the claim-due queue and fair scheduler. |
| `policy`, `cel` | Who may do what, and the rule language for criteria. | Two layers: Cedar authorization ("can this principal do this at all") and an ordered decision table for disposition (allow, require approval, draft, deny). CEL (pinned `@bufbuild/cel`) for segment, persona, predicate and scoring conditions. |
| `data-plane` | How outside data becomes one clean record. | Observe (append-only observations), normalize, resolve (identity), project, with survivorship, monitors, lineage and privacy. |
| `broker` | Every paid call is priced and logged. | `capability.acquire` resolves a `definition.binding`, quotes and holds spend on a double-entry cost ledger, runs the backend, settles at actual cost. |
| `model-gateway` | One door for every LLM and embedding call. | `model.call` resolves `definition.model_policy` (and `definition.model_pin`), meters on the same ledger, applies region and budget constraints and the Dry Mode AI hold. The `cli_runner` backend serves the subscription runner. |
| `flow`, `flow-play`, `lanes` | Automations that survive restarts, and send limits per channel. | Postgres-native step journaling with durable sleep; `definition.play` compiled to versioned flows; lanes enforce the pre-send gate, deliverability and compliance. |
| `config` | Settings as reviewable, versioned files. | Resource envelopes with per-kind JSON Schema, the config store, mixed-kind ChangeSets, environments and promotion. |
| `ontology` | The shared data model. | Catalog parser and validator, core pack, ontology ChangeSets and the extension layer for custom fields and objects. |
| `auth`, `db` | Sign-in and tenant isolation. | Better Auth, role mapping; Prisma schema and migrations, RLS with a `NOBYPASSRLS` app role. |
| `indexing`, `memory` | Search across records, and what agents remember. | Hybrid retrieval (Postgres full-text plus pgvector) built by a background job; agent memory as a governed view over records, decisions and run history. |
| `agent-runtime` | Agents that run step by step and pause for approval. | Durable perceive, decide, act, observe loop; decisions go through `model.call`, actions through operations. Each agent has a lifecycle: draft, active, paused, stopped. |
| `channels`, `connectors`, `observability` | Notifications, outside systems, monitoring. | Push delivery (Slack adapter); capability contracts and fixture adapters only (real adapters live in stdlib); OpenTelemetry traces, logs and metrics. |

### stdlib, apps and the SDK

- **stdlib.** First-party packages: the engines (`stdlib/engine.signals`, `stdlib/engine.score`, `stdlib/engine.outreach`, `stdlib/engine.performance-ads`, `stdlib/engine.search`, `stdlib/engine.enrichment`, `stdlib/engine.identity-dq`), ontology modules (`gtm-base`, `gtm-pipeline`, `gtm-motion`, `gtm-intelligence` always on; `gtm-company`, `gtm-partner`, `gtm-ads`, `gtm-b2c`, `gtm-search` optional), `gtm-routing`, `gtm-plays`, `gtm-compliance`, connectors, packs and the stdlib apps (Mission Control, Focus Queue, Account Workspace).
- **apps.** **api**: NestJS, tRPC, OpenAPI; the only database writer besides the worker. **worker**: multi-org durable jobs, plays, agent loops, outbox relay. **mcp**: MCP server on the official SDK with the same authorization path as the API. **console**: the Next.js operator UI and CRM. **cli**: install, org lifecycle, plan and apply, packages, harness, backup and restore, and the subscription runner.
- **sdk.** `@gtmos/sdk` is the typed client generated from the operation registry plus the `define*` kit (for example `defineEngine`, `definePlay`). Stdlib and third-party packages import only the SDK, never kernel internals.
- **Packages.** Everything installable is a package with a manifest (`gtmos.package.yaml`), declared permissions and one of three execution tiers. Install, enable, upgrade and rollback are proposals a person approves. Details below.

### Packages and execution tiers

**For GTM teams.** Think of packages as apps for your GTM system. Most are configuration only (a blueprint, a set of scoring rules, a screen layout) and carry no code at all. Packages that do carry code must be signed by a publisher the instance trusts, and third-party code runs in a sandbox that cannot touch your session or other data.

**Under the hood.**

| Tier | Runs | Signature |
|---|---|---|
| `declarative` | No code (definitions, apps, blueprints) | Optional; verified if present |
| `trusted` | Code in-process | Required and verified |
| `sandboxed` | Code in an isolated iframe | Required and verified |

Signatures are Ed25519 (or sigstore keyless) against the first-party key plus `GTMOS_TRUSTED_PUBLISHER_KEYS`. A trust ladder (`community`, `verified`, `certified`) grades versions; `community` runs only sandboxed and outside prod.

Package lifecycle operations: `packages.install`, `packages.enable` and `packages.disable` (per environment), `packages.upgrade`, `packages.rollback`, `packages.uninstall`, with `packages.preview_upgrade` as a read-only diff. The CLI mirrors them under `gtm pkg`, plus offline tooling to `scaffold`, `validate`, `build` (hash and SBOM) and `sign`.

### The operation pipeline: an agent asks, a person decides

This is the path every call takes, whether it comes from the console, the CLI or an agent over MCP. A read runs straight through. A customer-facing effect stops at the gate and waits for a person.

```mermaid
sequenceDiagram
  participant A as Agent
  participant M as MCP server
  participant K as runOperation
  participant G as Approval gate
  participant H as Approver (a person)
  A->>M: gtm_describe outreach.send_message
  A->>M: gtm_act outreach.send_message
  M->>K: validate, org context, authz, guards
  K->>G: disposition is require approval
  G-->>A: approval id, state proposed
  H->>G: runtime.approve_action
  H->>G: runtime.execute_approval
  G->>K: execute
  K->>K: outbox event and hash-chained audit row
```

The pipeline stages, in order: validate the input against the operation's schema (unknown keys are refused), resolve the org context, authorize (Cedar plus scope checks), run guards and transforms, compute the disposition (gate policy, Dry Mode, autonomy caps, lane controls, binding mode), create an approval if one is needed, execute, then write the outbox event and the audit record in the same org transaction.

## Core concepts {#concepts}

The ideas you need before anything else.

### Operations and their classes

**For GTM teams.** Every action in GTM OS has a name, such as `score.score_account` or `outreach.send_message`. Reading data is free to run. Writing your own data is logged. Anything a customer, a CRM or an ad platform would see is only proposed until someone approves it.

**Under the hood.** 1025 operations: 450 Q, 386 D, 5 T, 35 E, 149 M. Q runs as `GET /v1/operations/<name>?input=<json>`; the rest as `POST /v1/operations/<name>` with the operation's fields as the JSON body (there is no `input` wrapper). Each descriptor declares its class, input and output schema, required scopes and whether it needs approval. Errors return `{ error: { code, message, remediation } }`, and a mistake in a request (a bad id, a name already taken, an id that does not exist) comes back as 400, 404 or 409 with a next step.

| Class | Meaning | Example | Gate |
|---|---|---|---|
| **Q** | Query: read | `query.list_qualifications` | None |
| **D** | Data write inside GTM OS | `signals.record` | Logged; some agent writes become proposals |
| **T** | Stage transition | `lane.activate`, `play.trigger` | Per operation |
| **E** | Customer-facing effect | `crm.update_record`, `perf_ads.update_campaign` | Always proposed; a person approves and executes it (a different person under the default rule) |
| **M** | Meta: config, ontology, platform | `policy.set_dry_mode` | Many are human-only |

> [!CHANGED] From 0.3.2
> Every operation refuses an input key it does not know: `Invalid input for "<operation>": unknown key "<key>". Nothing ran.` (`VALIDATION_FAILED`). In 0.3.1 an unknown key was ignored, so a misspelled or wrapped field could run with defaults. On either version, read an operation's inputs with `gtm_describe` before calling it, and never probe a write operation with guessed keys.

### New operations in 0.3.2 {#new-operations}

| Area | Operations |
|---|---|
| Agent lifecycle | `agent.deploy`, `agent.pause`, `agent.resume`, `agent.rollback`, `agent.history`, `agent.cost`; `agent.register` takes `draft: true` |
| Post to Slack | `slack.post_message` (E) |
| Subscription runner | `model.runner.enable`, `model.runner.disable`, `model.runner.status`, `model.runner.verify`, `model.runner.create_key`, and the runner's own `model.runner.heartbeat`, `model.runner.claim`, `model.runner.complete`, `model.runner.fail` |
| Solo approval grant | `approval.solo_grant.create`, `approval.solo_grant.list`, `approval.solo_grant.mine`, `approval.solo_grant.revoke`, `approval.agent_approve`, `approval.agent_reject`, `approval.agent_execute`, `definition.agent_sign`, `definition.agent_sign_many` |
| Dry Mode | `policy.dry_status`, `policy.dry_mode.ai_hold.set` |
| Outreach | `outreach.lint_drafts` (Q), `outreach.edit_draft`, `sequence.step.skip`, `sequence.step.snooze` |
| CRM | `crm.sync_preview` (Q) |
| Merges | `identity_dq.mark_not_duplicate`, `identity_dq.unmark_not_duplicate`, `identity_dq.list_not_duplicates` |
| Worker and jobs | `worker.status`, `worker.start`, `worker.stop`, `jobs.queue`, `jobs.cancel`, `jobs.policy.get`, `jobs.policy.set` |
| Integrations | `integrations.catalogue.refresh` |

Changed behaviour on existing operations: `signals.record` checks dates (a real date, not before 1990-01-01, not more than 24 hours ahead), and a person who records with a status runs the same audited path as `signals.verify`. `identity_dq.scan_duplicates` also returns `relatedDomains`. `enrichment.enrich_accounts` over more than two records queues a background run.

### Definitions

**For GTM teams.** A definition is one piece of your GTM playbook written down: an ICP segment, a persona, a scoring model, a sending lane, a play, a brand voice, a suppression rule. Engines read your definitions instead of hard-coded settings. Change the definition and the engine changes behavior, after review.

**Under the hood.** 47 definition kinds plus 4 other config kinds (`ontology.object`, `ontology.field`, `ontology.relationship`, `package.manifest`). Each is a resource envelope (`apiVersion`, `kind`, `metadata.key`, `spec`) validated by a strict per-kind JSON Schema; unknown keys are rejected.

| Kind | What it sets | Read by |
|---|---|---|
| `definition.segment` | Which records a motion works (CEL criteria) | Plays, lists, Mission Control |
| `definition.persona` | Who to target inside an account | Qualification, plays, Outreach |
| `definition.scoring_model` | Weighted rules and thresholds (keys `default`, `icp_fit`, `signals`) | Qualification, Signals |
| `definition.committee_model` | Required buying-committee roles | Qualification (ABM) |
| `definition.lane` | A sending channel with caps, checks, budget and domain | Outreach |
| `definition.brand_voice` | Tone and vocabulary for generated copy, and lines a draft must carry | Outreach drafting and the send check |
| `definition.suppression_rule`, `definition.compliance_policy` | Who must never be contacted; regulatory rules | Pre-send gate |
| `definition.play` | Trigger, filter, steps, gate and guardrails | Flow runtime |
| `definition.binding` | Which backend serves a capability, and the price cap | Broker |
| `definition.source_mapping` | How an app's list maps into the ontology | Source sync |
| `definition.identity_rule`, `definition.data_monitor` | Matching and survivorship; data-quality checks | Data plane, Merges |
| `definition.metric`, `definition.stage_machine`, `definition.predicate` | KPIs as SQL aggregates; legal stage transitions; reusable CEL | Apps, ontology, segments |
| `definition.model_policy`, `definition.model_pin` | Which model serves each task class | Model gateway |
| `definition.unit_economics` | Margin, AOV, CAC targets | Performance Ads |
| `definition.agent`, `definition.skill` | Agent authority, skills, run bounds and an optional Post to Slack step | Agent runtime |
| `definition.app`, `definition.brand_kit` | Declarative screens; console theme tokens | Console |
| `definition.customer_type` | One kind of customer in your own words (agency, reseller, mid-market SaaS), the criteria that match a company, and the journeys it follows | Journey and territory routing, plays, search index, agent context |
| `definition.deal_taxonomy` | Your deal types (pilot, demo, expansion) and the raw CRM values that mean each one | Deal type on records, dashboards, agent context |
| `definition.enrichment_policy` | How long an enriched value stays fresh, per field, and the monthly enrichment spend cap | Enrichment, the capability broker |
| `definition.journey` | A lifecycle a company, person or deal follows: ordered stages (open, won, lost) and the segments routed to it | Journey engine, CRM and source mirrors, lead scoring |
| `definition.money` | Where revenue truth lives, the attribution window and the FX convention | CRM dashboard, metrics, the money operations, the Actions ledger |
| `definition.reply_labels` | The labels a reply gets (interested, not now, objection, unsubscribe, bounce), how each is recognised, and what each one triggers | Reply ingest and classification, Conversations |
| `definition.sequence` | A sequence's ordered email or LinkedIn steps, waits, send windows, A/B variants and exits | Outreach cadence |
| `definition.stage_map` | What each value of one source's stage field means; an unmapped value is held for review, never defaulted | CRM and source mirrors |

### Lifecycle: draft, propose, sign, promote

A definition cannot be published straight into prod. It is drafted in `dev` through a ChangeSet, applied after approval (which proposes its definitions for signing in the same step), signed by a person, then promoted. Under the default rule the signer is a different person from the proposer. When the organization allows self-approval, a person signed in as themselves may sign their own change. Agents do not sign, except under the [solo approval grant](#solo-agent-grant), and by default never a version they wrote or proposed. Engines read only the **signed** version in the call's environment; with none, they fall back to their stdlib default. Editing a definition creates a new version that must be signed again. `definition.data_monitor` is the one sign-exempt kind.

```text
config.propose_changeset       -> draft ChangeSet                       (gtm plan / gtm apply --env dev)
config.validate_changeset      -> issues, nothing applied
config.apply                   -> approval; a person approves -> published in dev, proposed for signing
definition.propose_for_signing -> proposed (for an older draft)         (gtm definition propose-for-signing)
definition.sign_many           -> signed by a person                    (gtm definition sign-all)
env.promote dev -> prod        -> ONE approval                          (gtm promote --all dev prod)
```

### Environments

**For GTM teams.** Every org has three spaces: `dev` to build, `staging` to check, `prod` where things run for real. Emails sent from dev or staging go to a sink and never reach anyone. The console shows a banner ("N definitions are in dev, not live") until you sign and promote.

**Under the hood.** `prod` is the default for MCP and REST calls that name no environment. MCP takes an `environment` argument or the `x-gtmos-environment` header; an unknown key is refused. `env.promote` plans every changed resource, proposes one approval and walks dev, staging, prod in that order; backward is refused. `config.promotion_status` reports what is not live.

### Approvals and four-eyes {#approvals}

One rule decides who approves, signs and executes (`org.approval_policy.get`), shown in Settings > Safety on the card "Who can approve changes":

- **"A second person must approve"** (`second_person_required`, for a team). The person or agent who proposed an action cannot approve it, sign it or execute it, and neither can the person an agent acts for. Another owner or admin does.
- **"I can approve my own changes"** (`self_approval_allowed`, for one person). A person signed in as themselves (console, their own CLI or MCP session) may approve, sign and execute their own changes and their own agents' changes. A personal API key, a flow step or a job stays under the default rule.

Only a person can change the rule (`org.approval_policy.set`: an owner or admin signed in as themselves). An agent can only record a request for a person to confirm (`org.approval_policy.request_change`). Only an owner or admin can approve. The proposer can still **withdraw** a proposal, and any approver can **reject** (veto) it. Agents never approve on their own. The one narrow exception is the [solo approval grant](#solo-agent-grant).

**For GTM teams.** Every send, CRM write-back, record merge, page publish, ad budget change and config change that goes live lands in **Approvals** or **Operate > Needs a human**. A person reviews it, approves, then executes. If you are the only person in your organization, choose "I can approve my own changes" in Settings > Safety, or add a second owner or admin.

**Under the hood.** An E-class call creates an `ActionApproval` in state `proposed`. States: proposed, approved, rejected, withdrawn, revoked, expired (after 7 days), executing, executed, failed. Ops: `runtime.approve_action`, `runtime.reject_action`, `runtime.execute_approval`, `runtime.withdraw_action`. At execution the gate re-checks that a valid approver is stored. Actions auto-approved by a gate policy or a pre-approval envelope are exempt: the standing rule is their approver.

### Dry Mode {#dry-mode}

Three switches hold outward work. The effective mode of an engine is the **stricter** of the organization switch and its own mode, and turning one off never frees what the other holds.

| Switch | Where | Who loosens it | What it holds |
|---|---|---|---|
| Organization Dry Mode (`policy.set_dry_mode`, read with `policy.get_dry_mode`) | Settings > Safety | An owner or admin signed in as a person. An agent can only turn it on. | Every E-class operation becomes a draft: logged, never executed, no approval created. D, T and M operations still run. Every console page shows a banner. |
| Engine mode (`policy.engine_modes.get`, `policy.engine_modes.set`) | Settings > Safety, and the header of each engine page | An owner or admin sets an engine live. An agent can set an engine dry at once and can only propose live. | That engine's outward work: outreach and sequences, meeting booking, performance ads, SEO & GEO publishing, lifecycle plays, routing notifications, CRM write-back, enrichment spend and merges. |
| AI hold (`policy.dry_mode.ai_hold.set`) | Settings > Safety | An owner or admin signed in as a person | Model calls while organization Dry Mode is on. Embeddings and search indexing stay outside the hold. |

A new organization starts with organization Dry Mode on and every engine dry. Turning organization Dry Mode off does not set an engine live: each engine is set live on its own, and the console offers to do it and shows a banner when the two disagree. `policy.dry_status` gives one line per engine: which switch holds it and where to change it. Signals has no Dry or Live mode. `policy.shadow_report` shows each engine's accuracy from its dry runs.

> [!CHANGED] From 0.3.2
> Every held message names the engine, the exact switch and where to change it, and a Dry Mode change leaves an audit line agents can read. While Dry Mode is on and the AI hold is not released, model calls are held too, including AI field fill (`field.backfill`, refused with `POLICY_DENIED`, reason `ai_hold`), Studio drafting (`studio.request`, `studio.draft_spec`), the AI stage-map suggestion (`stage_map.ai_suggest`) and the adapter AI mapping (`adapter.propose`); the last three keep their plain result and say so. In 0.3.1 there was no AI hold, `policy.dry_status` did not exist, and a held message could name the wrong switch: check both Settings > Safety and the engine page header.

**Guardrails** are enforced by the kernel for every engine and agent: emails a day, new accounts contacted a week, ad spend a day (above it a person approves), a send window in the recipient's timezone with quiet hours, and allowed channels (`policy.guardrails.set`). A hit holds the action instead of dropping it, raises an alert and runs it later. One rule has no setting: the first message to someone nobody has written to is never sent automatically.

### Proof library and the claims gate

**For GTM teams.** Settings > Proof library holds your case studies, metrics, testimonials and logos, each with a permission (public, anonymized or internal only) and an optional expiry. Claims are taken from documents you upload and kept only when the quote is verbatim in the source. A person activates each proof through an approval. Before anything goes out, every factual claim in it (a statistic, a result, a named customer, an outcome with no number) is checked against active proof. A claim with no proof blocks the action, or goes to an approver who must acknowledge it, depending on the policy you choose. A customer whose proof is not public can never be named.

**Under the hood.** The gate runs when an action is proposed and again right before it runs, so proof archived or expired in between fails the run. It covers outreach on every channel, sequence steps and batches, SEO publishes and undo, and meeting invites and cancellations. Verdicts: Backed, Close (at least half the wording matches, never treated as backed) and No proof. Modes: block (default, `POLICY_DENIED` `blocked_unbacked_claim`) or route to the approver, who acknowledges each claim in the claims panel (the proposer and the agent cannot). Ops: `proof.create`, `proof.extract_from_document`, `proof.propose_activation`, `proof.list`, `proof.archive`, `policy.claims.*`, `voice.customer_language.*`. Customer language mined from calls, replies and won deals is approved phrase by phrase.

### Budgets and spend caps

| Cap | Set where | When exceeded |
|---|---|---|
| Per-call data cap | `LOOOT_MAX_COST_USD` (default 0.05) and binding `maxUnitCostUsd` | `APPROVAL_REQUIRED`; waits for a person |
| Ledger budgets | Mission runs, agents, plays (internal) | `BUDGET_EXCEEDED`; acquire and model calls turn into proposals |
| Lane envelope | `envelopeBudgetEur` over `windowDays` | Sends stop until re-approval |
| Play guardrails | `maxBudgetUsd`, `maxActionsPerRun` | The play stops |
| Model policy | `maxUsd` per route | Per route |
| Signal scan | The `signals.scan` flag: `perRunCapUsd` (default 1 USD) and `maxAccounts` (default 10 accounts per run) | The scan stops and alerts with what to raise |
| Subscription runner | Tasks per 24 hours (default 200) and tasks at once (default 2), on the runner card | The call stops with "daily task cap", or waits and retries briefly |
| Pre-approval envelope | `envelope.grant` (human only) | Scoped, time-bound auto-approval ends |

Spend is visible in Operate > Cost (`ledger.list`). Price before running with `capability.quote` or `enrichment.enrich_accounts {estimate: true}`. A quote over the binding ceiling says so.

### Provenance and lineage

Every value on a record knows where it came from: the winning observation, the others that competed, the survivorship rule, a confidence from 0 to 1, a band (`VERIFIED`, `PROBABLE`, `POSSIBLE`) and a status. A human edit is `VERIFIED` and automation never overwrites it. Read it with `records.provenance` and `lineage.trace` (MCP `gtm_lineage_trace`); the CRM record pages show a provenance panel.

### Readiness and where keys come from

`instance.readiness` (CLI `gtm doctor`) lists every seam with a status: `live`, `configured_unverified`, `failed`, `fixture` or `not_configured`. Items are `required` while the engine that needs them is in use, otherwise informational, and an engine in dry mode no longer makes its connectors required. Applying a blueprint makes its declared connections required. The **Needs** tab on Integrations shows what the engines read. To see where a key comes from (a console connection, the instance `.env`, or missing), read `credentials` in `instance.readiness` (CLI `gtm doctor`), or the `resolver` that `connections.test` returns to a person: which key a real call resolves to for this organization.

> [!CHANGED] From 0.3.2
> A key saved in the console works at once for the capability broker, the signal scan, enrichment and the worker, with no restart, and readiness says "live" only when a real call can run. When both a console key and an instance key exist and differ, the console key wins and readiness warns. On 0.3.1 the signal scan and some backends read only the instance key: put the key in the `.env` file and save the console connection, then recreate the containers (`docker compose --env-file .env -f docker-compose.yml up -d`).

## Ontology and data {#ontology}

One model of your market.

**For GTM teams.** The ontology is the shared vocabulary every engine uses: accounts, contacts, deals, signals, activities and more. Your CRM data, enrichment results, form fills and intent data all land on the same records. You can add your own fields (an account tier, a product line) and your own objects (partners, projects) without waiting for a release.

**Under the hood.** 35 canon object types in the reserved `gtm.*` namespace (ontology 0.1.0-draft), interfaces `Subject`, `Engageable`, `Touch`, `Monetary`, and stage machines such as `gtm.pipeline.deal_stage`. Every object carries common fields (`id`, `revision`, timestamps, `owner_principal_id`, `archived_at`, a `custom` JSON bag). Live list: `query.object_types`.

### Canon objects you will use most

| Object | Key fields |
|---|---|
| `gtm.account` | `name`, `domain`, `relationship_status` (prospect, customer, partner, former_customer, other), `industry`, `employee_count`, `country_code` |
| `gtm.contact` | `display_name`, `primary_email`, `phone`, `linkedin_url`, `contactability` (unknown, allowed, restricted, do_not_contact) |
| `gtm.deal` | `name`, `account_id`, `pipeline_id`, `stage_id`, `value`, `status` (open, won, lost, cancelled) |
| `gtm.signal` | `kind`, `subject`, `observed_at`, `summary`, `verification_status` |
| `gtm.employment`, `gtm.deal_contact` | Links contact to account, and contacts to a deal (the buying committee) |
| `gtm.activity`, `gtm.task`, `gtm.meeting`, `gtm.message` | Timeline and work items |
| `gtm.campaign`, `gtm.campaign_member` | Sequences and their rosters |
| `gtm.qualification`, `gtm.outcome`, `gtm.suppression` | Engine outputs and lifecycle |

Optional ontology modules add more when enabled: `gtm.partner` (partners, tiers, partner deals, referrals, commissions), `gtm.search` (properties, pages, keywords, SERP positions), `gtm.ads`, `gtm.b2c`, `gtm.company` (products, price books, territories, quotas). Check `packages.catalog` before inventing an object a module already provides.

`records.list`, `records.aggregate` and `records.facets` work on canon typed objects only. Any other kind, including the catalog kind `gtm.lane`, answers `VALIDATION_FAILED` ("not a canon typed object").

### Custom fields and custom objects at runtime

**For GTM teams.** Add a field to companies, contacts or deals in Settings > Custom fields: text, number, date, checkbox, select, URL, email, phone or user. It appears on the record page at once. Show in tables and Allow filtering are saved with the field, but list columns and filters for custom fields arrive in a later release; until then `records.list` filters and your agent can already use the field. A new object type (say, "Partner") is designed in CRM > Model and goes live after a person approves it.

**Under the hood.** Fields: `field.create` (no approval, owner/admin or their agent with `engine.configure`), plus `field.update`, `field.archive`, `field.coverage`, `field.backfill`. Objects: `ontology.propose_changeset` with `create_object`, `add_field`, `add_relationship` (keys `custom.<slug>`), `ontology.validate_changeset`, then `ontology.publish_changeset` (human only, approval). Canon fields can be extended, never redefined. Scoring reads custom fields stored as flat `custom.<name>` keys.

### Identity resolution

Two layers keep one record per real company and person.

1. **Observation to entity** (data plane). An account matches on `domain` (authoritative) and `name` (corroborating); a contact on `primaryEmail` and `displayName`. Matching runs deterministic, then blocking, then probabilistic; unsafe matches go to a human review (`resolve.review.decide`). A signed `definition.identity_rule` overrides the keys and survivorship (`most_recent`, `highest_confidence`, `first_write_wins`, `longest_non_empty`, `source_priority`).
2. **Record dedupe** (the Merges engine). `identity_dq.scan_duplicates` follows the signed `definition.identity_rule`, then `identity_dq.merge_records` as an approval that lists each field conflict and the strategy that decides it, reversible with `identity_dq.unmerge_records`. A merge keeps survivor columns a person set by hand.

Automated writes onto an existing record must resolve to that record by domain, email or source id. A write that cannot resolve never creates a duplicate; source mappings report it as `unresolved`.

### Mirror (binding) modes

| Mode | What happens to outside data |
|---|---|
| `replicate` (default) | Full local copy, authoritative, metered |
| `soft_merge` | Overlay that never overwrites a human-set value |
| `federate` | No local row; read through |
| `in_zone` | No row-level data leaves the customer's zone; aggregates only; fails closed |
| `sheet` | Low-trust overlay; effects need explicit human confirmation |

Set per object type with `binding.set_mode` or `gtm connect <provider> --mode <mode>`. CRM sync and source mappings respect it.

### Vectors and search

`search_records` (MCP) fuses Postgres full-text rank with pgvector similarity over accounts, contacts, deals and activities. Embeddings come from OpenAI, then Gemini, then OpenRouter, whichever key the org has. Anthropic has no embedding model; without one of those keys, results come back `mode: "text_only"`. Indexing runs as a daily background sweep; `search.index_status` shows coverage and `search.reindex_now` runs it on demand. Once a record's text is sent to an embedding provider, the job is not retried by itself: `search.reindex_now` runs it again.

### The CRM

**For GTM teams.** The console includes a full CRM: Companies, Contacts, Funnel, Recommendations, Deals with managed pipelines and stage moves, Tasks, AI chat, Sequences, Conversations (replies with labels, calls, coverage), Research, Import, Adapters, Data health (completeness and parity per source), Records, Model, Environments, Blueprints and Studio (ask for a play or app, plays scored on impact and ease). Under Operate sit Needs a human, Open asks (the numbered ledger), Daily update, Actions (the ledger of what engines drafted or did, with undo and send batches you can pull back), Runs, Monitors and Cost. It can be your system of record, or mirror the CRM you already use.

From 0.3.2: a timeline row for a synced email or meeting has "View thread" or "View meeting"; a company page shows its primary contact with a Change control; company and contact pages have an Auto-log card; the Companies and Contacts filter menus count how many records hold each value across the whole search (`records.facets`); the Records page shows how many records each built-in kind has; and the Companies list shows "Not scored" with the relationship in plain words for accounts Qualification leaves out.

**Under the hood.** CRM screens live in the console under `/org/<orgId>/`. Writes: `canon.edit` / `canon.edit_many` for canon objects (an agent's call becomes a proposal), `records.create` for custom objects, `canon.import` (max 1000 rows per call; it manages its own transactions, so a large import is not cut off by the 30 second operation limit; a contact file with a `company` column links each contact by website, then name, and lists rows with no or several matches without creating accounts; members cannot commit it unless an owner allows it), `deal.move_stage`, `deal.close`, `pipeline.create`, `view.create`, `task.create`.

## The engines {#engines}

What does the work. For engineers, the [GTM engineer guide](https://ay-automate.github.io/gtmos-releases/gtm-engineer-guide.html) has a section per engine with prompts and verification.

The console rail lists the engines in this order: Signals, Qualification, Outreach, Performance Ads, SEO & GEO, Enrichment, Merges, Plays and Routing. Every engine has its own mode, Dry or Live (Signals has none). Most engines open on **Today** (a few real numbers, one next step and the queue of the day) and keep their detail on **Results**, split into sub-tabs; the open sub-tab is in the address, so it can be shared. Old engine addresses never dead-end: they open that engine's Today, or the Results section their name suggests. Around the engines sit the research agent, CRM sync, source mappings, the search index and agent chat. Every engine runs on your **signed** definitions in the call's environment and falls back to a stdlib default. Build in this order: data first, then scoring, then routing and plays, then the outbound channels.

### Signals {#eng-signals}

Package `stdlib/engine.signals` 1.0.0.

**For GTM teams.** Captures the reasons to reach out: funding, hiring, expansion, a pricing-page visit, a booked call, an intent-topic surge. Each signal gets a strength that fades over time, so last month's funding round counts less than this week's. Signals is its own engine, first in the rail, with two tabs. **Review** is a dense list of signals waiting for a person, with the evidence beside each one: you verify or dispute in place, with the reason typed there and keyboard shortcuts. **Evidence** groups the feed by account or person and shows **Signal strength**: how much recent evidence there is. It drives alerts and enrolment, it is not the qualification score, and when it cannot be read it shows Unknown, never 0. Both tabs show four numbers (waiting for review, oldest waiting, new this week, verified share) and one next step. A **Record a signal** button lets you pick the company and the kind, say what happened, give the day it happened and, if you have one, the source link; the signal is saved unverified, the form says whether it counts toward Hot or Warm before someone verifies it (it does not under Strict), and recording the same signal twice adds nothing.

**Under the hood.** Records typed `gtm.signal` rows (idempotent, 1 to 1000 per call), computes recency-weighted strength (default half-life 30 days; 60 or more is hot, 30 or more is warm) and surge reports. Intent comes from looot capabilities such as `intent.topic_surge` and `intent.visitor_identification`. The verification gate has three modes (`off`, `seller_surfaces`, `strict`), and a new organization starts on `strict`: only verified signals count in scores and reach sellers and outreach. Verifying (`signals.verify`) is always a person's decision; agents and service principals cannot verify. Within one signal kind, contributions are capped at that kind's own weight, so repeated weak evidence does not inflate strength.

- **Key ops:** `signals.record`, `signals.ingest_intent`, `signals.score`, `signals.surge_report`, `signals.feed`, `signals.review_queue`, `signals.verify`, `signals.retract_signals`, `signals.undo_retraction`, `signals.scan_now`, `signals.scan_status`, `signals.settings.get`, `signals.settings.set`.
- **Dates:** an `occurredAt` or `observedAt` that is not a real date, is before 1990-01-01 or is more than 24 hours ahead is refused at every ingest path (a booked call's start time is exempt from the future check). A webform timestamp that fails is dropped and the signal counts from the receipt time. A bad date cell in a source sync is one invalid row, not a failed sync.
- **A status on `signals.record` is a review:** a person who records with a status gets the same audited trail as `signals.verify`. `disputed` needs a `reviewNote`, and `retracted` is refused with a pointer to `signals.retract_signals`. Agents can only record unverified.
- **Definitions:** `definition.scoring_model` key `signals` (a `signalStrength` block); `definition.binding` for `intent.*`.
- **Scans:** the daily scan takes the least recently scanned accounts first, skips accounts scanned in the last 7 days (`freshnessDays`, 0 turns it off) and reports "x of N accounts scanned". A web result is kept only when it is verifiably about the account, an undated or too-old result is dropped, and one event reported by several outlets in the same week is one signal. An owner or admin can raise `maxAccounts` for one run through `signals.scan_now`.
- **Reactions:** the workflow flag `signals.reaction` (on by default) re-scores, routes unowned accounts, enrols on strong signals (strength 50 or more) and alerts the owner (60 or more). A strong signal does not enrol or alert for a poor-fit account (not qualified, or a hard disqualifier fired), and the skip says why.
- **Integrations:** looot; website tracking (Settings > Website tracking) for page visits; Cal.com and webform for inbound.
- **Console:** Engines > Signals (`/signals`), with the Review and Evidence tabs. The verification gate and the LinkedIn engagers source are in the dock's Settings.
- **KPIs:** hot and warm accounts from the surge report.

> [!CHANGED] From 0.3.2
> Signals moved out of the CRM into its own engine, and the Hot list is gone (its address opens Qualification). `signals.feed` and `signals.review_queue` list unverified signals for every caller, marked as not visible to sellers and not counting in scores. On 0.3.1 an agent or MCP client saw an empty feed under Strict and a same-day rescan repeated the same accounts: verify signals in the console, and expect the scan to cover new accounts only on later days.

### Qualification {#eng-score}

Package `stdlib/engine.score` 0.1.0. Qualification is the display name of the Score engine: the engine key `score`, the `score.*` operations, the routes (`/a/score`, `/score`), `definition.scoring_model` and stored layouts keep the word score.

**For GTM teams.** Decides which accounts deserve attention now. It combines two views: **fit** (does this company match your ICP by region, size, industry) and **intent** (are they showing buying signals). Each verdict comes with the evidence behind it. Signals fade by family, intent is weighted by who it comes from, hard disqualifiers and negative reply or bounce behavior count, and committee coverage is visible. The engine **learns from outcomes**: it measures what happened after each verdict and proposes a better model for a person to approve.

The page has two tabs. **Today** shows four numbers (hot accounts, worked today, untouched for 30 days, whether a top score wins), one next-step banner, the ranked accounts beside the **Why this score** panel, and filters. The tile reads "Hot and warm", and the segment cards say that their hot count is the top band only. **Model and results** has four sub-tabs: Numbers, Learning, Approvals and actions, Plays. **Why this score** shows the full calculation: every criterion with the account's value, its sub-score, weight and points, the sum, what moved it, the band thresholds and the model that signed it. A criterion with no data says "No data" and what is missing, never a silent 0. On Setup, the scoring card lets you change each signal's points and fade days in place, group alternative signals so only the best one counts, and list several ways to match your ICP; it still only proposes the change for a person to approve.

**Under the hood.** Rule-based scoring of `gtm.signal` against a versioned policy, producing `gtm.qualification`. Key `default` scores intent (the stdlib fallback is `score.default.v2`: qualified at 60 or more, review at 30 or more); key `icp_fit` matches the synthetic `firmographic` kind with CEL conditions over account fields. Since 0.3.1, scores from the stock model are provisional: capped below qualified, and they never drive seeds, enrichment order or outreach. New organizations score only with a signed model. Signal windows age a signal from when the event happened, not from when it was recorded.

- **Who is scored:** only accounts whose relationship is prospect or customer. An account marked other, partner or former customer stays in the CRM but is not scored, tiered, ranked, queued or counted; `score.account_tiers`, `score.kpis` and `score.list_ranked` return how many are left out, and a note above the ranked list links to them. Mark it prospect again and it is scored again with its earlier score. A contact is scored when any of its current companies is scored. Archived accounts leave the rescan, tiers and KPIs.
- **Key ops:** `score.score_account`, `score.explain_qualification`, `score.explain_subject`, `score.rescan_organization`, `score.rescan_preview`, `score.list_ranked`, `score.account_tiers`, `score.kpis`, `score.ingest_market_signals`, `query.list_qualifications`.
- **Definitions:** `definition.scoring_model` (`default`, `icp_fit`), `definition.committee_model` (ABM), `definition.segment`, `definition.persona`.
- **Learning:** scoring records an immutable snapshot of each verdict. `score.learn` measures outcomes (a confirmed positive reply, a meeting, an opportunity, a won deal), computes lift per criterion and proposes a new signed `definition.scoring_model` version. Reps flag a score with `score.feedback`. `score.rescan_preview` shows what a rescan would change before it runs, and a rescan never hands off, routes or enrols anyone.
- **Jobs:** scheduled `score.rescan_organization`; hooks for signal scans and the qualified hand-off. A rescan notices a changed scoring reader and re-scores the affected accounts. The company page reads the stored qualification instead of scoring on every view.
- **Integrations:** a model provider for explanations.
- **Console:** Engines > Qualification (`/a/score`).
- **KPIs:** qualified coverage (Mission Control), hot and warm accounts.

Verify: `score.score_account` on a real account must report `definition.scoring_model:default:vN` (your model), not `score.default.v2`.

> [!CHANGED] From 0.3.2
> The engine is shown as Qualification (0.3.1 said Score), the Accounts and KPIs pages are gone (their old links redirect), and only prospects and customers are scored (0.3.1 also scored accounts marked other, partner or former customer). Some generated text still says "Score engine": operation descriptions such as `score.kpis`, the vendored skills text and the Score app label.

### Outreach {#eng-outreach}

Package `stdlib/engine.outreach` 0.1.0.

**For GTM teams.** Drafts, personalizes, sequences and sends email (and LinkedIn steps through Unipile). Every send is a proposal a person approves, and its factual claims are checked against your proof. Sends go out through a **lane**: a channel with a daily cap, a minimum gap between touches, a monthly budget, automatic pause on high bounce or complaint rates, and a checked sending domain. Your brand voice shapes the copy.

**Today** shows five numbers, one next step and the lanes of a working day: sends that may have gone out, steps due, new verified signals, Approve, and replies. **Results** has sub-tabs: Overview, Replies and lanes, Sequences, Deliverability, and What is working. Sequences open in a drawer on the Outreach page.

- **Propose now** on a due step drafts that step now and, where the sequence sends through a lane, proposes it for approval. It never sends.
- **Skip** and **Snooze** on a due step (owners and admins, signed in as a person; `sequence.step.skip`, `sequence.step.snooze`). Skip moves the contact to the next step; Snooze moves the due time out by 1 to 14 days. Neither drafts, proposes or sends.
- **Draft from signal** starts a draft in an active sequence from a verified signal, only if the enrolment checks pass.
- **Log lane** records a call, a LinkedIn message sent by hand, an email, a meeting or a note on a contact's timeline. It sends nothing.
- **Held drafts** can be read in full and edited (`outreach.edit_draft`). Saving keeps a draft held.
- **Needs a fix.** Every draft is linted when written and again when its send is proposed. Placeholder text, an unfilled merge token, doubled punctuation, a lowercase company name at a sentence start, a generic hook, an outcome promise, a greeting that names someone else, a broken sentence, or a claim about the recipient's Google position with no finding blocks the send with a named reason (`blocked_draft_hygiene`). Length, subject, number of asks, links, weak or spam wording, language and name-spelling mismatches are advice and never block. A second open draft for the same person, sequence and channel is refused (`duplicate_draft`). `outreach.lint_drafts` re-runs the lint over every open draft and adds whole-queue checks; the held drafts list shows a "Needs a fix" badge with the reasons.
- **Approve lane triage.** Flagged drafts are grouped by problem, each group says what is wrong and what to do. Owners and admins approve or reject in place, and can discard selected drafts together after a confirmation that names the count and asks for a reason; each goes through `actions.undo`, so it is audited and nothing is sent.
- **Brand voice required lines.** `definition.brand_voice` can require lines (a sender identity line, an unsubscribe line, per channel). A draft without them is blocked at send.
- **Language.** In a multilingual market the company's website language decides. With no website-language signal the draft carries no language and is flagged.
- **No AI model, no personalised draft.** With no model connected, a personalised draft is refused (`CAPABILITY_NOT_CONFIGURED`) instead of being built from the play's goal text.

**Under the hood.** `outreach.send_message` is E-class and needs an active lane and a bound mailbox, otherwise `lane_required` or `mailbox_required`. Pre-send checks: `suppression`, `consent`, `mailbox_health`, `daily_cap`, `template_integrity`, `declared_params`, `recent_touch`, `open_deal`, `reply_stop`, plus Dry Mode, the engine mode, the claims gate, brand safety, draft hygiene, quiet hours and the net-new rule, at propose time and again at execution. On a live instance, an email send from a lane with no sender postal address is refused (`sender_address_required`). New mailboxes warm up from 20 per day, +20 per day, to 200. The model call for an AI draft runs with no database transaction open, stops after 150 seconds, and at most 8 AI drafts per workspace run at once per API process; if it fails or times out, nothing is saved.

- **Key ops:** `outreach.draft_message`, `outreach.draft_personalized_message`, `outreach.edit_draft`, `outreach.lint_drafts`, `outreach.send_message`, `sequence.create`, `sequence.enroll` (max 500), `sequence.update`, `sequence.step.skip`, `sequence.step.snooze`, `lane.activate`, `outreach.sending_mailboxes`.
- **Definitions:** `definition.lane`, `definition.brand_voice` (`default`), `definition.suppression_rule`, `definition.compliance_policy` (seed with `compliance.seed_policies`).
- **Sequences:** `definition.sequence`: ordered steps, waits in days or business days counted in the recipient's timezone, send windows, templates or briefs, weighted A/B variants, and exits on reply, unsubscribe, bounce, an optional meeting and a stage change. Three signal plays (funding, hiring, intent) enrol one person per signal into an approved sequence, with a daily cap. Personalization is tiered (1:1, 1:few, 1:many) and grounded in the proof library. Reply next actions are proposals, never automatic.
- **LinkedIn:** steps send through Unipile on the same approval path as email, with seat caps and an accept-wait step. High-risk use needs explicit acceptance, and live use needs a real Unipile account (not yet verified live).
- **Deliverability:** Gmail and Outlook delivery reports are applied as hard or soft bounces and never ingested as replies. `outreach.bounce_undo` is human only. `outreach.learning_report` powers "What is working" (a group needs at least 30 sends before its rates show).
- **Jobs:** `outreach.rescan_cadences`, `outreach.advance_cadence`, Gmail and LinkedIn reply ingestion, mail and calendar auto-logging.
- **Sending domain:** `lane.activate` checks SPF, DKIM and DMARC for the lane's `sendingDomain`; prod refuses activation unless all three pass.
- **Integrations:** a Gmail or Microsoft 365 connected mailbox (preferred) or Resend; Unipile for LinkedIn; a model provider.
- **Console:** Engines > Outreach (`/a/outreach`); CRM > Sequences opens the Sequences sub-tab of Results; Operate > Needs a human.
- **KPIs:** reply rate, sends per lane against the daily cap, bounce and complaint rate.

A sent email cannot be un-sent: `outreach.undo_send_message` only records a retraction. Draft quality is a best-effort lint: it will miss rephrasings, other languages and facts that are simply wrong, so every send still needs a person.

> [!CHANGED] From 0.3.2
> The draft lint, the duplicate-draft guard, "Needs a fix", brand voice required lines, Propose now, Skip and Snooze, Draft from signal, Log lane and editing held drafts are new. On 0.3.1 an AI draft could fail after about 30 seconds and a two-language market defaulted to its first language: read every draft before you approve it.

### Performance Ads {#eng-ads}

Package `stdlib/engine.performance-ads` 0.1.0.

**For GTM teams.** Pulls spend and conversions from Google Ads and Meta Ads, compares them with the economics you set (margin, CAC target, order value), and recommends pacing. A nightly allocator proposes budget moves toward your target and never executes them. Any budget or status change is real money, so it is a proposal. **Today** shows the budget and status changes waiting on a decision and your campaigns with real CAC against target; **Results** holds the economics, the numbers per platform and the allocator.

**Under the hood.** Reads performance into `gtm.outcome`, proposes changes on `gtm.campaign` through the gate. The economics gate reads `definition.unit_economics` key `default` (`targetCac` or `targetRoas` or `maxPaybackMonths`, with `grossMargin`); with no target set, the allocator makes no moves and says why. The allocator runs nightly at 02:00 UTC and only proposes: each campaign moves at most 20% of its budget, and every move is its own proposal a person approves. The page shows MER, aMER, ACoS and CAC payback tiles and a table of platform numbers against real ones; real CAC and ROAS come from paid visits credited by `utm_campaign` and read as a dash with the reason when campaigns are untagged.

- **Key ops:** `perf_ads.sync_performance`, `perf_ads.scan_all_campaigns`, `perf_ads.get_pacing_recommendation`, `perf_ads.update_campaign` (E), `perf_ads.undo_campaign_change`, `perf_ads.reallocate`.
- **Integrations:** Google Ads through the connected Google account (`ads` feature) and `google_ads/customer_id`; Meta through a `meta_ads` connection.
- **Console:** Engines > Performance Ads (`/a/perf-ads`). Old tab addresses redirect.
- **KPIs:** `perf_ads_spend_total`, `perf_ads_conversions_total`, `perf_ads_campaign_count`.

### SEO and GEO {#eng-seo}

Package `stdlib/engine.search` 0.1.0.

**For GTM teams.** Tracks your important pages, audits technical SEO and readiness for AI search engines (GEO), recommends fixes, and records whole-site visibility from Search Console (and Ahrefs if you have it). It also groups demand into topic clusters, runs a content factory (briefs, drafts, a quality gate, lifecycle states) and publishes an approved draft to your CMS. A content change to your site is a proposal a person approves, and its claims are checked against your proof.

**Today** shows five real numbers (organic clicks with the change since the previous run, AI citation share, pages tracked with how many are live and indexed, open fixes, organic and AI pipeline), one next step, and one queue with Fix, Publish and Refresh chips. A number that could not be measured is a dash with its reason, never 0. **Results** has four sub-tabs: Search Console, Pages and audits, GEO prompts and citations, and Content factory. Each reads nothing until you open it.

**Under the hood.** Audits `gtm.content_asset` pages and proposes content, meta and schema publishes. **Google Search Console is required** for orgs that use this engine, through a Google connected account or the three signed Search Console recipes on the org's own connected account, plus the property `gsc/site_url`. Without it, `gtm doctor` reports an error and blueprint SEO plays are held back.

- **Recommendations from real data:** Search Console opportunities (queries just below the top results, queries at positions 21 to 50, and low click rates), page audit findings on tracked pages, and AI citation gaps. They are made without an AI model and never from demo, test or too-old data. A query that names your brand is not a recommendation. Two spellings of one page address are one finding, and `seo_geo.create_tracked_page` returns the existing page when the address is already tracked.
- **Re-measurement:** after a task is done and the measure-after days pass, the daily job (or "Measure") reads the same real source again and records improved, unchanged, worse or inconclusive, with the reason.
- **Honest wording:** GA4 sample numbers are never shown next to real search data. The readiness score is described as a rough check, not a measure or prediction of citation, and advice never implies a change guarantees an AI citation. A GEO row held by Dry Mode says so with the run date.
- **Key ops:** `seo_geo.create_tracked_page`, `seo_geo.audit_page`, `seo_geo.scan_all_pages`, `seo_geo.run_visibility`, `seo_geo.get_visibility`, `seo_geo.get_recommendation`, `seo_geo.gsc_properties`, `seo_geo.publish_content_change` (E).
- **Publishing:** Webflow as a connected app, WordPress.com as drafts only, or a signed webhook (also the route for self-hosted WordPress). The body published is read from the approved draft and bound to its hash. Publishing needs a live check with a real CMS account.
- **Definitions:** `definition.play` (daily `seo_geo.scan_all_pages`), `definition.metric` (search KPIs).
- **Integrations:** Search Console (required), Ahrefs optional on your own account, GA4 optional, looot for keyword data. Search Console, GA4 and Ahrefs can be read through signed recipes on the org's own accounts, and `seo_geo.get_visibility` reports `engineCoverage` (which AI engines are covered).
- **Console:** Engines > SEO & GEO (`/a/seo-geo`). Old addresses (the Pages, Fix queue, Publish queue, Refresh calendar and Keywords routes) redirect to where their content now lives.
- **KPIs:** `search_organic_traffic`, `search_avg_rank`, `search_geo_readiness`, `search_tracked_pages`.

> [!CHANGED] From 0.3.2
> SEO & GEO opens on Today and Results instead of tabs per tool, and existing findings are re-measured with a 14-day grace period. On 0.3.1 a recommendation was usually re-measured as inconclusive, and the same page could carry two findings under two spellings of its address.

### Enrichment {#eng-enrichment}

Package `stdlib/engine.enrichment` 1.0.0.

**For GTM teams.** Fills in what is missing on companies and contacts: emails, phones, headcount, technographics. It fills **empty** fields and never overwrites what your team typed. Every value it writes carries when it was verified, how long it stays fresh and how confident it is, and stale ones are re-checked. A newer value replaces an existing one only through an approval, with undo. It always prices a batch first, and a monthly cap spends on your best accounts first. **Today** shows the empty fields to fill, stale values to refresh and what you have spent against the monthly cap; **Results** shows fill rate, provider win rate and freshness.

**Under the hood.** A provider waterfall over `capability.acquire`: per-field try order, first satisfactory result stops the chain. Capabilities `enrich.company`, `enrich.find_email`, `enrich.verify_email`, `enrich.find_phone`, `enrich.technographics`, `enrich.headcount`, resolved by `definition.binding` with a price cap. The headcount rule needs a LinkedIn company URL: a record without one skips it (no call, no spend) and falls back to `enrich.company`.

- **Key ops:** `enrichment.enrich_accounts`, `enrichment.enrich_contacts` (default 25, max 500; `estimate: true` prices without running), `enrichment.list_runs`, `enrichment.coverage_report`.
- **Background runs:** a run over more than two records is queued as a background job and answers `{ queued: true, runId, status: "queued", entitiesPlanned }`. The run is recorded first, each record is saved on its own, a failed run keeps what was paid for, and only one run per organization and object type runs at a time. Read progress with `enrichment.list_runs` (`runId`). It needs a worker on the same version.
- **Definitions:** `definition.binding` per capability (blueprints seed `enrich.find_email` on looot, max 0.05 USD per call).
- **Freshness:** each written value stamps `verifiedAt`, a freshness window and a confidence. `enrichment.refresh_stale` re-checks stale values the engine owns. A monthly spend cap applies, best accounts first. If a provider is down (unavailable, a timeout or a server error) the next provider in the binding runs. looot lookups use the workspace key, with the instance key only as a fallback.
- **Integrations:** looot (required).
- **Console:** Engines > Enrichment; CRM > Companies and Contacts (enriched fields).
- **KPIs:** field coverage.

> [!CHANGED] From 0.3.2
> Bulk enrichment is a background job, and `limit` is accepted as `maxEntities`. On 0.3.1 the whole call ran inside one 30 second transaction and could lose results: enrich a handful of records at a time and check the run log.

### Merges, identity and data quality {#eng-dq}

Package `stdlib/engine.identity-dq` 1.0.0.

**For GTM teams.** Keeps the database clean: finds duplicate companies and contacts, normalizes formats, flags invalid records, fills missing company domains from work emails at no cost, and scores overall data quality. The duplicate scan follows your signed identity rule. Merges are proposals that list each field conflict and how it is decided, and they can be undone. Each duplicate candidate has **Not a duplicate**, with an Undo. Two people who share only a first name are not offered as duplicates when both names have a surname and none agrees; spelling variants, an extra surname, an initial, reversed order and an apostrophe still match.

**Under the hood.** Deterministic, reversible normalization; zero-spend domain backfill; looot-backed firmographic enrichment through the broker. Thresholds live in the flag `identity_dq.thresholds` (defaults `maxDupRate 0.05`, `minMeanQuality 0.5`, `maxStaleRate 0.8`; daily scan). For accounts, `identity_dq.scan_duplicates` also returns `relatedDomains`: a read-only preview of accounts on different hosts of one registrable domain (for example `example.com` and `app.example.com`). It never makes a duplicate pair and changes no row.

- **Key ops:** `identity_dq.quality_report`, `identity_dq.scan_duplicates`, `identity_dq.normalize_records`, `identity_dq.backfill_domains`, `identity_dq.merge_records` (E), `identity_dq.unmerge_records`, `identity_dq.mark_not_duplicate`, `identity_dq.unmark_not_duplicate`.
- **Definitions:** `definition.identity_rule`, `definition.data_monitor`.
- **Jobs:** `identity_dq.scan` data monitors on the claim-due loop.
- **Console:** Engines > Merges, one page with the duplicates to review and merge under approval, the merges waiting, recent merges with undo, the data quality report and the merge rules; Operate > Monitors.
- **KPIs:** fill rate, duplicate rate, staleness, mean quality score.

### Plays {#eng-plays}

Packages `kernel/flow-play` and `stdlib/gtm-plays`.

**For GTM teams.** When an account qualifies, someone has to own it and something has to happen. Out of the box, a qualified account gets an owner, a follow-up task due in two days, and its contact enrolled in the right sequence. Plays let you add your own automations. The Plays page lists every published play with its trigger and state, with a drawer to simulate, fire or turn it on or off; **Results** shows runs, outcomes, credited revenue and cost per play. Nine ship in the blueprints: speed to lead, meeting prep, meeting follow-up, stage-stuck nudge, closed-lost win-back, renewal runway, champion change, content refresh and enrich on create.

**Under the hood.** Workflow flags `qualification.handoff` and `signals.reaction` are toggled with `flags.set`. `definition.play` compiles to a versioned flow: triggers `manual`, `event`, `schedule`, `metric`, `webhook`, `segment`, `mission_step`; steps `action`, `wait`, `branch`; guardrails cap actions and budget per run. Event plays skip bulk events (imports, CRM syncs) unless they opt in.

- **Key ops:** `play.simulate` (zero writes, always first), `play.trigger`, `runs.list`, `runs.get`, `flow.cancel`, `flags.set`, `play.binding.set_status`.
- **Definitions:** `definition.play`, `definition.segment`.
- **Shipped plays:** `signal_based_outbound`, `inbound_speed_to_lead`, `dormant_account_reactivation` in `stdlib/gtm-plays`; blueprints add first-touch-outreach, daily-rescore, daily-seo-audit, the nine plays above and more. Results per play: `plays.kpis`.
- **Console:** Engines > Plays (with Results), Settings > Workflow automation (`/workflow`), Operate > Runs.

### Routing {#eng-routing}

Package `stdlib/gtm-routing`.

**For GTM teams.** A qualified account gets an owner (round-robin over members, or a list you set). Customers, partners and former customers are skipped, and an open deal blocks enrolment. Routing has its own page with territories, **team capacity** (caps per type, weights, out-of-office, stickiness) and lead-to-account matching, where only an exact domain match attaches on its own. **Today** shows the records that waited too long, requests waiting for approval, and manual assignment and territories in drawers; **Results** shows response time by owner, team capacity and the assignment history.

**Under the hood.** `routing.assign` sets the owner and records an auditable decision with its reason (no routing definition kind; capacity and weights are per-member settings, a queued cool-off is evaluated in SQL, and a full owner's records spread over the eligible pool). Owner pool: members round-robin, or `route.ownerIds` in the `qualification.handoff` flag.

- **Key ops:** `routing.assign`, `flags.set`.
- **Console:** Engines > Routing.

### Research agent {#eng-research}

Runs on the kernel agent runtime.

**For GTM teams.** Researches people and companies for you: identity, social profiles, company profile, meeting prep 24 hours before a call, and periodic re-checks. It proposes facts with the evidence attached. It also builds your own "who we are" workspace profile from your website.

**Under the hood.** Defaults: enabled, auto-applies verified facts, daily budget 5 USD, re-checks at 14, 90 and 365 days. Uses looot capabilities (`enrich.person`, `research.web_search`, `research.extract_page`). Switching `autoApplyVerified` on stays a human decision. Writes must resolve onto the existing record by domain or email.

- **Key ops:** `research.request`, `research.queue`, `research.subject.get`, `research.fact.decide` (human), `research.settings.set`, `research.workspace_profile.refresh`.
- **Console:** CRM > Research.

### CRM sync (CRM of record) {#eng-crm}

Hosted by `stdlib/engine.score`, through `stdlib/connector.composio` (the adapter behind the integrations gateway).

**For GTM teams.** Keep using HubSpot, Salesforce, Pipedrive, Attio or Zoho. GTM OS mirrors its companies, contacts and deals every six hours (or on demand), scores and enriches them, and can write results back, such as an account tier, after approval. Before the first sync, a preview says which companies and people would be created or merged into existing accounts.

**Under the hood.** Through a connected app: `crm.settings.set {crmOfRecord, mode, selectedAccountId, writeBack}` (needs an active account of that app; `mode` reads one account or merges all, `writeBack` is `none`, `primary` or `origin`), `crm.sync_preview` (read-only, owner or admin), `crm.sync` (one job per org, 10,000 records per object cap), `crm.sync_status`. Records are keyed on `custom.crm = {toolkit, object, recordId}`. Write-back: `crm.update_record` (E), undo with `crm.undo_update_record`.

- **Who becomes a prospect (HubSpot):** a new company is a prospect only with evidence (a deal association, a lifecycle stage past lead, a lead a person created, or an assigned owner), a customer for a customer lifecycle stage, and other otherwise. Known vendors and notification or newsletter sender subdomains never become a prospect on an owner alone. Your own company is created as other and marked `custom.ownCompany`; the reason is kept as `custom.relationshipBasis`. Existing accounts are never changed.
- **More fields read:** a contact's job title lands on its current employment and as `custom.job_title`; HubSpot Lead Status is kept as `custom.leadStatus`; the HubSpot owner id as `custom.externalOwner` (never turned into a GTM OS person).
- **Honest sync wording:** the status line says per object "N read, M mirrored (new, updated, already up to date), K not mirrored" with the reason, and records a person archived in GTM OS are counted on their own (`archivedLinked`).
- **Console:** Integrations > Apps > the CRM app: choose the account mode and write-back scope, then **Sync now**.
- **After sync:** run `identity_dq.quality_report` and `identity_dq.scan_duplicates`.

> [!CHANGED] From 0.3.2
> A HubSpot import no longer calls every company a prospect, and `crm.sync_preview` is new. On 0.3.1, review the new accounts after the first sync and mark vendors, mail senders and your own company as other.

### Source mappings (any app to the ontology) {#eng-sources}

The `source.*` operations.

**For GTM teams.** Any other app you connect (Typeform, Stripe, Intercom, Airtable, Notion, an internal tool) can feed records into GTM OS. You preview real rows from the app, map its fields to companies, contacts, signals or your own objects, and schedule it.

**Under the hood.** A signed `definition.source_mapping`: `source {backend: composio | mcp, toolkit, listTool, args, pagination, itemsPath}`, `target {objectType}`, `idField`, `fields[{from, to, transform}]`, `match`, `mode: mirror | append` (signals must append), `schedule`, optional approval-gated `writeBack`. Only a signed version runs.

- **Key ops:** `source.list_tools`, `source.preview` (no writes), `source.targets`, `source.suggest_mapping`, `source.sync`, `source.sync_status`, `source.update_record` (E).
- **Console:** Integrations > Apps > the app > Data.
- **Outcome counts:** created, updated, unchanged, skipped, invalid, unresolved, truncated.

### Search index {#eng-search}

Part of the kernel (`indexing`).

**For GTM teams.** Lets people and agents ask in plain language ("SaaS companies in Germany that raised money this year") and get matching records, not just exact keyword hits.

**Under the hood.** Hybrid retrieval over a `search_index` table: tsvector plus pgvector, with content-hash skip. No configuration beyond an embedding key. `search.index_status` reports records, indexed and vector coverage per type and the embedding model. Console: Settings > Search index.

### Agent chat {#eng-chat}

The `chat.*` operations.

**For GTM teams.** An AI assistant inside the CRM. Ask about an account, log an activity, create a task, move a deal. Anything it would change is proposed, and a person approves it.

**Under the hood.** `chat.conversation.create`, `chat.message.send`: a bounded tool loop through the model gateway (8 steps, 120 s). Write tools (`activity.log`, `task.create`, `task.update`, `canon.edit`, `deal.move_stage`, `sequence.enroll`) are only proposed. Needs a model provider or the subscription runner. Console: CRM > AI chat (`/chat`).

## End-to-end flows {#flows}

How the pieces move together.

### From signal to approved send

This is the default path with both workflow flags on (`signals.reaction`, `qualification.handoff`). No custom play is needed.

```mermaid
flowchart TD
  S["Signal recorded: funding, hiring, visit, form"] --> V{"Counts under your verification gate?"}
  V -- "not yet" --> RV["A person verifies it in Signals, Review tab"]
  RV --> R
  V -- "yes" --> R["signals.reaction re-scores the account"]
  R --> Q{"Qualified by your scoring model?"}
  Q -- "no" --> W["Stays warm, watched by scans"]
  Q -- "yes" --> HO["qualification.handoff"]
  HO --> O["Owner assigned, round-robin or your list"]
  HO --> T["Follow-up task due in 2 days"]
  HO --> E["Contact enrolled in the lane-bound sequence"]
  E --> D["Message drafted in your brand voice and linted"]
  D --> P["outreach.send_message proposed"]
  P --> C{"Pre-send checks pass, claims backed by proof?"}
  C -- "no" --> X["Blocked: suppression, cap, open deal, unbacked claim, draft needs a fix"]
  C -- "yes" --> A["A person approves and executes"]
  A --> M["Sent from the lane mailbox, logged"]
```

**For GTM teams.** Your reps see qualified accounts on Qualification's Today tab with an owner and a task already set. Sends wait in Needs a human. Only prospects and customers are scored. Customers, partners and former customers are excluded from the hand-off by default, and an open deal stops enrolment.

**Under the hood.** Strong buying or intent signals (strength 50 or more) enrol directly; 60 or more alerts the owner; neither happens for a poor-fit account. Owner pool: members round-robin, or `route.ownerIds` in the flag. Both flags are edited with `flags.set` (keep the other keys). The lane's envelope, daily cap, postal address and DNS state apply at send time.

### Connect an app and sync it into the ontology

```mermaid
flowchart LR
  L["Link the integrations account once (project key)"] --> A["Connect an app: sign-in or key"]
  A --> P["Probe read: who the account is, one safe read"]
  P --> B["Account active"]
  B --> C{"Is it your CRM?"}
  C -- "yes" --> PV["crm.settings.set, then crm.sync_preview"]
  PV --> D["crm.sync every 6 hours"]
  C -- "no" --> E["source.preview and source.suggest_mapping"]
  E --> F["definition.source_mapping, signed by a person"]
  F --> G["source.sync on its schedule"]
  D --> H["gtm.account, gtm.contact, gtm.deal, gtm.signal"]
  G --> H
  H --> I["Identity resolution and dedupe review"]
  G --> RC["Each sync leaves a receipt: data, empty, unrecognised or failed"]
```

### Build and go live

```mermaid
flowchart LR
  A["Discovery interview"] --> B["blueprint.apply into dev"]
  B --> C["Customize definitions in dev"]
  C --> D["config.apply approved by a person"]
  D --> E["Definitions proposed for signing"]
  E --> F["definition.sign_many by a person"]
  F --> G["env.promote dev to prod, one approval"]
  G --> H["lane.activate, SPF DKIM DMARC checked"]
  H --> I["go-live-check returns GO"]
```

In the console, Environments > Go live does the sign and promote in two steps: "Review & sign all proposed (N)", then promote dev to prod. The `/go-live-check` command runs a read-only GO or NO-GO list: live mode, `gtm doctor --strict`, readiness, the Search Console requirement (if SEO is used), engines enabled, definitions signed in the target environment, a live check per engine, who approves (the solo rule, or a second approver for a team), Dry Mode off, and caps.

## Integrations {#integrations}

What GTM OS connects to, and why.

> [!IMPORTANT]
> The split that matters: looot is for buying third-party *data*. Integrations are for *your own apps* and actions in them. Never use integrations to buy data, and never use looot to write into your CRM.

### looot: third-party data

**For GTM teams.** The single source for outside data: company and people search, lookalikes, email and phone finding and verification, intent, news, jobs, web search, page extraction and SEO keyword data. Every call is priced, capped and recorded with its source.

**Under the hood.** Reached only through capabilities (`capability.quote`, `capability.acquire`) resolved by a `definition.binding` with `backend: looot`; there are no `looot.*` operations. Credential: a per-org `looot` connection (Integrations > Other) or the instance `LOOOT_TOKEN`; the console key wins when both exist. Values carry provenance `looot:<capability>:<runId>`. Pin an endpoint with `gtm capabilities discover`.

### Integrations: your own apps and actions

**For GTM teams.** Link your integrations account once with a project key, then connect any of about 1,700 apps from GTM OS: your CRM, Slack, Typeform, Stripe, Ahrefs, Search Console and more, with as many accounts per app as you need. Every read says whether it returned data, nothing, an answer it did not recognise, or a failure. Writes into an app are proposals a person approves, and app calls are metered against a monthly limit. Ready-made mapping packs and recipes for SEO, GEO, ads and CRM data ship as **beta**: they were not checked against live app accounts.

**Under the hood.** One project key per org (`ak_`; a `ck_` Connect key is refused, and there is no sign-in to link the account), sealed; the instance `COMPOSIO_API_KEY` is only a fallback. A callback verifier set once in the project proves which person finished a sign-in. The gateway sends one request per call and never retries. Every call is metered (about 0.0003 USD) on the cost ledger with a monthly limit (`integrations.usage.set_cap`). `integrations.read` runs read tools; `integrations.act` proposes writes (effect class T2) and `integrations.act_destructive` deletes and unclassified tools (T3). Needs, signed recipes and provider policy decide which app serves which data (`integrations.read_need` reports `not_connected` instead of guessing). Status is truthful: `data`, `empty`, `unrecognised` or `failed`, with receipts and drop alerts. A healthy connection with a data payload reads as connected, and a plan or usage limit reads as "connected, plan limit reached".

### Agents and MCP

Outside agents (Claude Code, Codex, any MCP client) reach connected apps only through an agent key with a per-key grant: which apps, which tools, which account, calls per minute and an end date. Other `integrations.*` operations and the older operations that reach connected apps (`source.*` except `source.update_record`, `adapter.*`, `transcripts.sync`, `mcp_servers.*` and others) are closed to agent keys by default. An agent key's app calls made outside an agent run have a default limit of 1.50 USD per rolling 24 hours (about 5,000 calls). The operator changes it with `GTMOS_INTEGRATIONS_AGENT_DAILY_CAP_USD`, and an organization's own cost budget for the agent replaces it.

- **Reads of granted apps.** A key that holds an app's grant reads that app's proven read-only tools whatever the app's category label says, so an agent can, for example, read a CRM's pipeline stage names before `stage_map.set`. Writes, destructive and unclassified tools keep the category deny, and so do tools that reach an address, free text to a search tool, a tool a person disabled, and the egress, search, scrape, model, enrichment and people-data categories (hard denied even when granted).
- **Direct checks.** `connections.test`, `connections.preflight` and `crm.sync` run directly for a granted agent key (6 a minute per key, one per connection every 30 seconds, 100 a day per organization). Send `mode: "propose"` for a proposal instead. With Dry Mode on, an agent's `crm.sync` still becomes a proposal.
- **Secrets.** An agent never stores a key you paste in chat: `connections.create` and `connections.rotate` from an agent become a request for a person to type the key (`connections.request_secret`).
- Two built-in agents, `seo-analyst` and `provider-policy-manager`, read needs and propose provider policy; every figure they give carries its need, provider, account and read time. Perplexity and your own OpenAI-compatible endpoint are model connections; a private-address endpoint is refused by default once the installation holds more than one organization (`GTMOS_CUSTOM_MODEL_PRIVATE`).

> [!CHANGED] From 0.3.2
> Agent keys read granted apps' read-only tools by default, and `connections.test` and `connections.preflight` also run directly for model provider connections. On 0.3.1 an agent key holding an app's grant could be refused a read because of the app's category (`agent_denied_tool`): an owner or admin, signed in as a person, calls `integrations.tool_policy.set` for that tool. The console cannot do this: its tool editor sets only the effect class and on or off.

### Per-org MCP servers

Any streamable-HTTP MCP server can become a capability backend for one org, without a restart. `mcp_servers.add` stores the URL and auth header sealed, `mcp_servers.test` runs a live `initialize` and `tools/list`, and a person marks each tool `read` or `write` with `mcp_servers.set_tool_effects`. Bind it with `definition.binding {backend: "mcp", opId: "mcp:<server>:<tool>"}`. An undeclared tool is unusable; a write tool needs `riskClass: "high_risk"`, `broker.accept_high_risk` and a person's approval on every call.

### Native connections

| Connection | Used for | How |
|---|---|---|
| Google account (OAuth) | Search Console, GA4, Google Ads, Gmail send and sync, Calendar | Settings > Connected accounts; "Use for org" for the org default |
| Microsoft account (OAuth) | Mail, send, calendar | Settings > Connected accounts |
| Slack (OAuth install) | Alerts with buttons, channels, member matching, the `/gtm` command, agent posts | Settings > Slack |
| Slack as a connected app | Alerts only, without buttons | Integrations > Apps |
| Resend | Email sending when no mailbox is connected | `resend` connection or `RESEND_API_KEY` |
| Unipile | LinkedIn reads and sends (high risk, needs your explicit acceptance, same approval path as email) | Unipile card: API key + DSN |
| Webform, Cal.com | Inbound forms and bookings as signals | HMAC-verified webhooks |
| Website tracking | Page views, sources, first and last touch | Settings > Website tracking: set it up, copy the snippet, check a page, pause, replace the site key, privacy settings, traffic sources over 7, 30 or 90 days |
| Meta Ads | Ad performance and changes | `meta_ads` connection |

Mail and calendar sync every 10 minutes and auto-log activities with known contacts. An agent's Post to Slack step and its channels need the Slack install in Settings > Slack, not Slack as a connected app.

### The Integrations page

Integrations (`/org/<orgId>/integrations`; the old `/connections` address still redirects) is one hub with five tabs, in this order: **Apps** (the default) is a grid of about 1,700 apps in every category, led by the apps you named in setup. **Agents** is a grid of model cards, including "Use a subscription (no API key)". **Needs** shows what the engines read. **To sign** lists the proposals a person signs. **Other** holds the looot card, stored connections, MCP servers, the messaging add-on (LinkedIn through Unipile) and the GEO vendor cards. Each tile shows whether it connects natively or as a connected app, with a choice where both exist. To see which key a real call uses, read `credentials` in `instance.readiness` (CLI `gtm doctor`) or the `resolver` that `connections.test` returns. Press `/` to jump to the search box. Sort by relevance to your setup (the default), A to Z or connected first. Statuses are honest (live, stored but not verified, failed, not connected), and in demo mode a tile says it uses built-in sample responses, not your data. Instance keys are shared with an organization only for the providers in `GTMOS_PLATFORM_CREDENTIAL_PROVIDERS`. No native card exists yet for Instantly, lemlist, Smartlead, Gong, Mixpanel or Amplitude: connect them as apps through Composio.

### Model providers and the subscription runner {#model}

At least one way to reach a model must be live. **API keys:** Anthropic, OpenAI, Gemini or OpenRouter (one key for many vendors, generate-only), as an org connection or an instance key. Default models: `claude-sonnet-5-5`, `gpt-4o`, `gemini-3.8-flash`, overridable per provider with `GTMOS_DEFAULT_MODEL_<PROVIDER>`. Pin routes per task class (`reasoning`, `drafting`, `classification`, `extraction`, `embedding`) with `definition.model_policy`. Region-specific routing fails closed without a configured regional endpoint. `model.status` says what each kind of work runs on.

**The subscription runner** (new in 0.3.2) lets the built-in agents (insights, the setup assistant, chat, the agent loop) run on a person's own Claude or Codex subscription, with no API key.

- An owner or admin reads a short notice, ticks the box and turns it on at Integrations > Agents, "Use a subscription (no API key)", then creates a runner key there (shown once).
- On a computer where Claude Code or Codex is signed in: `gtm runner login`, then `gtm runner doctor` (it checks the CLI and prints how to keep the runner running as a service), then `gtm runner run`.
- The `cli_runner` model backend puts each model call in a queue (the `model_runner_task` table). The runner starts the vendor CLI with no shell, in an empty temporary folder, with a scrubbed environment and the CLI's tools, hooks, MCP servers and slash commands off. Structured answers are checked against their schema on the runner and again in GTM OS.
- The runner key holds only the `model.runner` scope: it can send a heartbeat, take a task, return an answer or report a failure, and nothing else. Only a signed-in owner or admin can create it. An agent never can.
- An API key for a kind of work still wins, unless the owner picks "Subscription first".
- Calls are booked at 0 USD with the cost source `subscription`. Run caps replace USD caps: tasks per 24 hours (default 200) and tasks at once (default 2).
- `model.runner.verify` ("Check it now" on the card) sends one small test request. `model.status` and `model.runner.status` say `verified: true` only while a check passed in the last 6 hours and a runner is online. Dry Mode and the AI hold apply to the check too.
- Honest limits: it uses one machine's CLI login; the vendor's rate limits and terms apply; text only; refused under a residency or zero-data-retention rule; answers are slower than an API call; one CLI vendor at a time per organization; no per-token cost in GTM OS.

## Flexibility and customization {#customize}

Change almost anything, through an agent, under review. For engineers, the [GTM engineer guide](https://ay-automate.github.io/gtmos-releases/gtm-engineer-guide.html) has prompt recipes for every kind of change and explains who approves what.

GTM OS is designed so that you, through Claude Code, Codex or any MCP agent, can reshape the system to fit your motion. Engines, data model, data sources, integrations, starting templates, packages and screens are all configuration. The agent writes it, a person signs it, and it goes live.

**For GTM teams.** You do not file a feature request to change how leads are scored or which accounts get a sequence. You tell the agent what you want ("weight hiring signals higher, and only DACH companies with 200 to 5,000 people"). It writes the definition in dev, shows you the diff, and a person signs it. The same goes for a new field, a new object, a new data source or a new automation.

**Under the hood.** Every customization point is an operation or a definition kind with a strict schema, so the agent never guesses a field (`gtm_describe` returns the exact JSON Schema, and an unknown key is refused). Config changes travel as ChangeSets, are validated before anything applies, and go through the same sign and promote path as anything else. Nothing is edited in the database directly.

### What you can customize

| Area | What |
|---|---|
| Engines | Scoring models and thresholds (`definition.scoring_model`, also from the Setup scoring card), buying committees, segments, personas, lanes (caps, checks, budget, domain), sequences, brand voice and required lines, suppression and compliance, unit economics, workflow flags (`qualification.handoff`, `signals.reaction`, `identity_dq.thresholds`) and routing owners. |
| Ontology | Custom fields on accounts, contacts and deals (`field.create`, immediate). Custom objects and relationships (`ontology.propose_changeset`, published after approval). Optional modules such as `gtm.partner`. Pipelines and stages. |
| Data | Source mappings from any connected app or MCP server into any canon or custom object, with transforms, match keys, schedule and optional gated write-back. Identity rules and survivorship. Mirror modes per object type. CSV import. |
| Integrations | Connect any of about 1,700 apps; add your own MCP servers; bind any capability to looot, integrations, MCP or native backends with a price cap and fallbacks (`definition.binding`). Build Composio-powered automations as plays whose steps call operations, or as agents with triggers. |
| Blueprints | Start from the closest general blueprint (`blueprint.apply`), then change only what your motion needs. Blueprints are general templates: no customer-specific blueprint ships, and you should not create one. Applying a template motion keeps your signed values and lists what it kept; replacing one is an explicit opt-in (`overwrite`). |
| Packages | Ship your standard setup as a declarative package of definitions and parameters (`gtm pkg scaffold --tier declarative`). Code goes in a signed trusted or sandboxed package. |
| Apps and screens | Declarative screens with `definition.app` (routes, audiences, pages composed from view types over operations), served at `/org/<org>/a/<key>`. Sandboxed code apps for custom UI. Console theme tokens via `definition.brand_kit`. Saved views and nav settings per org (Settings > Navigation lists the pages the engines really have). |
| Agents and automations | Register agents with a signed `definition.agent` (scopes, skills, step, cost and deadline bounds, an optional Post to Slack step), and fire them manually, on a schedule or on CRM events (`agent.trigger.create`). See [Agents](#agents). |

### Agents: the Agent builder and lifecycle {#agents}

**Settings > Agents** is the Agent builder. Every agent is a card of the same size with its status (draft, active, paused or stopped), its version, and its runs and cost over the last 30 days. Each card has the one button that fits its state: **Deploy** for a draft, **Pause** for an active agent, **Resume** for a paused one, **Restart** for a stopped one. A button is switched off, with the reason shown, for a role that may not use it. **Versions and cost** opens the history.

| Step | Operation | Who and what |
|---|---|---|
| Create a draft | `agent.register` with `draft: true` ("New draft agent") | The agent runs nothing, holds no token and no trigger until it is deployed. |
| Deploy | `agent.deploy` | An owner or admin who is a person. Refuses unless the agent's spec is published and signed in the live environment. Starts no run and changes neither Dry Mode nor any approval rule. |
| Pause and resume | `agent.pause`, `agent.resume` | The agent's registered owner, or an owner or admin; never the agent's own credential. Pause is a reversible hold, separate from the kill switch. |
| Roll back | `agent.rollback` (a version and a reason) | Same as pause. Restores the spec ref, the scopes and the spec together as a new version, or refuses and changes nothing. History is never edited. |
| History | `agent.history` | Every version and lifecycle event with who, why and when, the spec version each agent version ran with, and what a draft still needs before it can be deployed. |
| Cost | `agent.cost` | Spend per run and per day from the same ledger as `agent.kpis`. |
| Kill and revive | `agent.kill`, `agent.revive` | The kill switch. Reviving an agent that was never deployed returns it as a draft, never active. |

A paused agent starts no run, a running one stops at its next step, and its triggers and keys are refused. Events and scheduled runs that arrive while an agent is paused, a draft or stopped are skipped with a recorded reason and are not replayed after it resumes.

**Agent packs.** Packs install organization agents when you enable them, with the same governance: Core (SDR, account research), CRM (inbound responder, meeting prep, follow-up, pipeline review, deal desk), Revenue (signal watch, routing steward, scoring steward, reply triage), Data (enrichment, data steward), Growth (SEO and GEO watch), Ops (onboarding guide, ops copilot, read only) and Insight (recommendation agent, SEO analyst, provider policy manager). They start on a schedule, an event (a form submitted, a meeting booked, a transcript ingested, a reply received, an account created, a verified funding, hiring or intent signal) or when you run them. Packs and blueprints can ship triggers. Operations that spend inside themselves are never granted to an agent skill. Long jobs run as missions with one human approval moment.

#### Post to Slack step {#post-to-slack}

In **Versions and cost** you can give an agent a Post to Slack step. You pick the channel from your connected Slack workspace (a channel the GTM OS bot is not in cannot be picked) and write the message; it can use four placeholders, written in double curly braces: `summary`, `result`, `agent` and `run`. A preview shows sample values. Saving sends one proposal that keeps the rest of the agent's spec, and nothing changes for the agent until it is approved and live.

When a run completes and passes its checks, the step only proposes the post through `slack.post_message` (E). It never posts on its own. Dry Mode drafts it, a person other than the agent approves it in Approvals and runs it, and an agent can never approve its own post. The channel is checked when the post is proposed and again when it is posted. The message is at most 3,000 characters; @channel, @here, @everyone, group mentions and Slack commands are off unless the definition allows them; secret-shaped values are masked. Caps: 10 proposals per agent per hour and 200 per organization per day. A paused or killed agent posts nothing. The step needs the Slack install in Settings > Slack.

> [!CHANGED] From 0.3.2
> The Agent builder, draft agents, deploy, pause, resume, rollback, history, cost and the Post to Slack step are new. On 0.3.1 an agent was active as soon as it was registered, and there was no deploy, pause or rollback: stop an agent with the kill switch (`agent.kill`).

### Agent parity

An agent key with the **Full GTM engineer** preset (the Claude Code default), acting for an owner or admin, can do everything that person can do in the console through operations: records, fields, pipelines, definitions (proposed), research settings, CRM settings, workflow flags, connections and keys the user hands over, MCP servers, syncs, scans. Agents can also lower spend caps, turn Dry Mode on, ask a person for a secret through a one-time link and leave "Needs a human" items. These stay with people. An agent's call is refused with `FORBIDDEN`, except setting an engine live, which becomes a proposal:

| Stays with a person | Why | Examples |
|---|---|---|
| Approve, reject, execute, sign, publish | Four-eyes | `runtime.approve_action`, `runtime.execute_approval`, `definition.sign`, `ontology.publish_changeset`, `mission.approve`, `research.fact.decide` (the [solo approval grant](#solo-agent-grant) is the one narrow exception) |
| Widen its own authority | No self-escalation | `agent.create_key`, `agent.revive`, `policy.set_gate_policy`, `envelope.grant`, `delegation.grant`, `mcp_servers.set_tool_effects`, `org.approval_policy.set` |
| Give browser OAuth consent | A person must click | `integrations.connect`, linking or replacing the project key, disconnecting an app, changing tool policy, Google, Microsoft and Slack sign-ins (the agent gets the link) |
| Loosen a safety switch | Safety | Turning Dry Mode off (`policy.set_dry_mode`), setting an engine live, releasing the AI hold, raising a cap |
| Lifecycle of its own and other agents | A person decides | `agent.deploy`, `agent.pause`, `agent.resume`, `agent.rollback`, creating a runner key |

Effective authority is the intersection of the key's scopes, the agent's scopes and the creating person's **current** role, re-checked on every call. Demote the person and the key shrinks. `action.approve` can never be granted to a key. Kill an agent everywhere with `agent.kill`.

### The harness: `gtm init`

**For GTM teams.** Open an empty folder in Claude Code, run `gtm init`, then type `/setup-gtmos`. Claude installs or connects GTM OS, sets up the agent key, connections and who approves with you, then runs `/build-gtm-system`: an interview about your business, a blueprint recommendation, and an engine-by-engine build. It stops wherever a person must act. `/go-live-check` tells you GO or NO-GO.

**Under the hood.** `gtm init` (alias of `gtm harness`) scaffolds: `CLAUDE.md` and `AGENTS.md`; 11 builder subagents (lead `gtm-architect`) and 11 role subagents (gtm-operator, revops-analyst, deal-reviewer, sales-researcher, content-strategist, seo-refresher, customer-success-manager, competitive-analyst, ads-analyst, data-steward, eval-reviewer) written to `.claude/agents`, `.agents/agents` and `.codex/agents`; 13 slash commands; the 107 skills of the pinned GTM OS skills release (checked against a sha-256 manifest, with a bundled offline copy) plus the CLI's own tool skills; `.mcp.json`; a session-start hook; `.claude/gtm-context.md` generated from the live registry; memory seeds; and `docs/gtmos/` with the 11 guides (from start here to the setup wizard) and generated reference. Idempotent; `gtm init --refresh` takes new skills, subagents and docs and keeps your edits. It stamps the CLI version, skills release and operation list it generated from into `.claude/gtmos-instance.json`, and `gtm doctor` reports a stale harness with the fix.

The agent's tools over MCP: `gtm_describe` (always first), `gtm_query`, `gtm_get`, `gtm_search`, `gtm_act`, `gtm_approvals`, `gtm_lineage`, `gtm_lineage_trace`, `search_records`. After the stack is recreated, wait for it to be healthy, then reconnect the gtmos server with `/mcp` in Claude Code; the key stays valid unless it was rotated or revoked.

### Blueprints {#blueprints}

10 general templates, applied with `blueprint.apply` or `gtm apply --from <id>`. Each seeds a whole motion in one change set and makes its declared connections required. Every blueprint needs a model provider and looot, and every one except `seo` needs an email sender (a Gmail or Microsoft 365 mailbox, or Resend).

| Blueprint | Motion | Engines | Also required |
|---|---|---|---|
| `b2b-saas-sales-led` | Enterprise ICP, firmographic and intent scoring, human-run outbound lane (39 resources) | `crm`, `enrichment`, `identity_dq`, `outreach`, `research`, `score`, `signals` | CRM |
| `enterprise-abm` | Named accounts, buying committee, multithreaded lane, account journey (39) | `crm`, `enrichment`, `identity_dq`, `outreach`, `research`, `score`, `signals` | CRM |
| `b2b-saas-plg` | Product-qualified signals and a low-touch nurture lane (19) | `crm`, `enrichment`, `outreach`, `score` | None |
| `devtools` | Developer-first adoption signals and a help-first lane (17) | `crm`, `enrichment`, `outreach`, `score` | None |
| `agency-services` | Done-for-you services to small businesses, outside-in scoring (28) | `crm`, `enrichment`, `identity_dq`, `outreach`, `research`, `score` | None |
| `b2b-marketplace` | Two-sided marketplace, supply acquisition lane (19) | `crm`, `enrichment`, `outreach`, `research`, `score` | None |
| `dtc-b2c` | Consumer lifecycle email and ad pacing (15) | `enrichment`, `outreach`, `performance-ads`, `score` | Ad platform (Google Ads or Meta Ads) |
| `outbound` | Generic outbound starter (22) | `crm`, `enrichment`, `outreach`, `research`, `score` | None |
| `seo` | SEO and GEO starter (19); no email sender needed | `crm`, `search` | Search Console |
| `full-gtm` | Every built engine on one foundation (58) | `crm`, `enrichment`, `identity_dq`, `outreach`, `performance-ads`, `research`, `score`, `search`, `signals` | CRM, ad platform, Search Console |

`gtm blueprint list` and `gtm blueprint show <id>` browse the catalog offline, `gtm blueprint upstream --org <id>` shows which blueprint an organization derives from, and `gtm blueprint upgrade` produces a reviewable diff and, with `--yes`, proposes it for approval. The [user guide](https://ay-automate.github.io/gtmos-releases/user-guide.html) lists what each one sets up.

### Customizable now, or needs a new release

| Change | Config, today | Needs a release |
|---|---|---|
| Scoring rules, thresholds, segments, personas, committees | Yes | |
| Lanes, sequences, brand voice, suppression, compliance | Yes | |
| Plays, schedules, workflow flags, routing owners | Yes | |
| Custom fields, custom objects, relationships, pipelines | Yes | |
| New data source from any connected app or MCP server | Yes | |
| Capability backends, price caps, model routing | Yes | |
| Declarative screens, theme tokens, saved views | Yes | |
| Agents, skills, triggers, Post to Slack steps | Yes | |
| Your own declarative, trusted or sandboxed package | Yes, signed if it carries code | |
| Redefining a canon `gtm.*` field | | Ontology release |
| A new definition kind or operation class | | Kernel release |
| A new first-party engine, native connector adapter or model provider | | Stdlib release |
| Weakening four-eyes, agent limits or tenant isolation | | Not possible by design |

## Security and governance {#security}

Who can see, do and approve what.

**For GTM teams.** Each organization's data is walled off from every other organization at the database level. API keys and OAuth tokens are encrypted and never shown again after you save them. Every action, by a person or an agent, is written to a tamper-evident audit log with who proposed it, which agent did it, for whom, and who approved it.

**Under the hood.** Every tenant table is under Postgres row-level security and the app connects as a non-superuser `NOBYPASSRLS` role. Credentials are AES-256-GCM encrypted under a per-org data key (envelope encryption), rotatable with `secret.rotate_org_key`. The operation audit log is hash-chained per org with signed daily checkpoints.

### Roles

| Role | Permissions |
|---|---|
| `owner`, `admin` | `record.read`, `record.write`, `engine.configure`, `connection.manage`, `action.approve` |
| `builder` (delegated agency role) | Everything except `action.approve` |
| `member` | `record.read`, `record.write` |
| `service` | `record.write` |
| Role profile (optional, on top of a role) | Only narrows. A base role plus the operations the person never runs and the KPIs and actions of their Mission Control. Built in: Operator, Ops lead, Exec, Engineer; add your own (`roles.upsert`, `roles.assign`, human only). Agents act under the profile of the person they act for. |

### Controls at a glance

- **Sign-in.** Better Auth sessions, Google and Microsoft sign-in. Settings > Security (owners and admins only) holds the sign-in allow-list (domains and addresses; both empty means invitation only, `auth.allowlist.*`) and single sign-on providers (`sso.*`; the client secret is never shown again). Both are person-only. An optional authenticator protects sensitive grants and is never asked at sign-in.
- **Agent keys.** `gtm_` keys shown once, default expiry 90 days (1 to 365 or never), revocable; 15-minute exchanged tokens; kill switch `agent.kill`. A lost key cannot be recovered: create a new one and revoke the old one.
- **Runner keys.** Hold only the `model.runner` scope, are created only by a signed-in owner or admin, and are revoked like any API key.
- **Signing.** Definitions are signed by a person. Packages are Ed25519-signed. The release list is signed, and `gtm upgrade` checks that each pulled image's digest matches the signed digest.
- **Sandboxing.** Sandboxed code apps run in an opaque-origin iframe with a strict CSP, deny-by-default egress, and a bridge that only runs operations listed in the manifest.
- **Privacy.** `privacy.erase` (right to erasure with a re-ingest guard), `retention.set_policy` per class, governed `org.offboard`.
- **Network exposure.** The console, API and MCP ports bind to `127.0.0.1` by default (`GTMOS_BIND_ADDRESS`), so a reverse proxy with HTTPS is the only thing exposed. `GTMOS_LIVE` must be set explicitly in production.
- **System email.** Invitations, password reset, verification and setup reminders need `EMAIL_TRANSPORT` and `SMTP_*` (or webhook addresses) in `.env`. Unset means those mails are not sent, and reset or verification links are never written to production logs.
- **Instance keys.** An organization falls back to an instance key only for providers listed in `GTMOS_PLATFORM_CREDENTIAL_PROVIDERS`. CRM, ads-account, LinkedIn and Search Console credentials are not shared by default.
- **Claims and proof.** Every factual claim in outbound content is checked against active, permissioned proof at propose time and again at execution. A customer is never named without public proof.
- **Record privacy.** Records set to private or team are visible only to their owner, creator and the organization's owners and admins, across lists, search, counts and the dashboard. A record link is only shown to a viewer who may see the record it points at. Members cannot commit CSV imports or bulk edits unless an owner allows it. Tasks are editable only by their creator, assignee or an owner or admin. Agent keys follow the person's current role.
- **Background work.** Settings > Worker lists which paid or outward kinds of background work the worker may take; for organizations created from 0.3.2 on, those kinds start off.
- **Audit and lineage.** `audit.list` (Settings > Audit log), `runtime.get_approval` with full attribution, `lineage.trace` per value. OpenTelemetry tracing across the pipeline.

### One person approving with an agent {#solo-agent-grant}

In a solo organization (the rule "I can approve my own changes" and exactly one owner who can approve), the owner, signed in as a person, can let **one named agent** approve and run approvals for them (`approval.solo_grant.create`; the agent then uses `approval.agent_approve` and `approval.agent_execute`). By default the grant sits inside a hard ceiling:

- internal effects only, risk tier T2 at most (`maxTier`, default T2);
- a spend cap that is 0 EUR by default (`maxSpendEur`), and a cap on uses (25 by default);
- by default, never the agent's own proposals;
- never policy, safety, access or money settings;
- time-limited (24 hours by default) and revocable at any time (`approval.solo_grant.revoke`), and every use is recorded on the approval's audit trail.

When granting, the owner can opt in to wider grants. Each option is off by default and set by a person: `signKinds` (a list, from a reviewed set of definition kinds, that the agent may sign with `definition.agent_sign`), `promote` (the agent may approve and run promotions: `config.promote`, `env.promote`, `packages.promote`), and `broad` (a reviewed set of human-only operations and approval types up to risk tier T3, which allows the agent's own work within that ceiling and flags it in the audit). Signing and promotion reach dev and staging only; `allowProd` lets them reach production, and on its own, without one of those scopes, it is refused. Policy, safety, money, access, authority and outward-effect definition kinds are always signed by a person, whatever the grant says. Turning solo mode off, or a second owner or admin joining, makes the grant inert at once. `runtime.approve_action` and `runtime.execute_approval` stay human-only, and agents still never approve on their own.

> [!CHANGED] From 0.3.2
> The solo approval grant is new. On 0.3.1 a one-person organization approved everything itself under "I can approve my own changes", and no agent could approve.

### Backups and images

- **Backups never hold the master key.** `gtm backup` writes no master key and no role passwords. Your stored credentials are in the file, sealed with the master key. Keep `GTMOS_MASTER_KEY` apart from the backup. Backups are not encrypted by GTM OS and hold personal data: keep them private and use an encrypted disk for copies. See [Back up and restore](#backup).
- **Images for two architectures.** From 0.3.2 the four images are published for linux/amd64 and linux/arm64 under one tag. The first run on real arm64 hardware is still to be confirmed.

## Glossary {#glossary}

Terms, GTM and technical.

| GTM term | Meaning |
|---|---|
| ABM | Account-based marketing: selling to a named list of accounts and covering their buying committee. |
| ACV | Annual contract value of a deal. |
| Buying committee | The people who sign off a purchase. Modelled with `definition.committee_model`. |
| GEO | Generative engine optimization: being cited by AI search engines. |
| GSC | Google Search Console. Required for the SEO & GEO engine. |
| Hot and warm | The top two score bands. Qualification's Today tile counts both; a segment card's hot count is the top band only. |
| ICP | Ideal customer profile. Scored by the `icp_fit` model. |
| Intent surge | A spike of research activity on topics you care about at an account. |
| Lane | A sending channel with caps, checks, budget and a sending domain. |
| Persona | A role you target inside an account, defined by title and seniority criteria. |
| Play | An automation: a trigger, optional filter, steps and guardrails. |
| PLG, PQL | Product-led growth; a product-qualified lead or account. |
| Qualification | The engine that scores accounts. Its key, operations and routes keep the name score. |
| Segment | A rule that selects which records a motion works. |
| Signal | A dated reason to engage (funding, hiring, visit, booking), stored as `gtm.signal`. |
| Signal strength | How much recent evidence an account or person has. It drives alerts and enrolment; it is not the qualification score. |
| SPF, DKIM, DMARC | DNS records that prove a sending domain is yours; checked at lane activation. |
| Suppression | People or companies who must never be contacted. |

| Technical term | Meaning |
|---|---|
| Agent builder | Settings > Agents: each agent's status, version, runs and cost, and its lifecycle (draft, deploy, pause, resume, roll back). |
| AI hold | Under Dry Mode, model calls are held too until an owner or admin releases the hold. |
| Binding | Config that says which backend serves a capability, at what price cap. |
| Capability | A named outside ability (for example `enrich.find_email`) acquired through the broker. |
| CEL, Cedar | Common Expression Language for criteria; Cedar for authorization policy. |
| ChangeSet | A batch of config or ontology changes validated and applied together. |
| Claims gate | The check that each factual claim in outbound content is backed by active proof, at propose time and again before it runs. |
| Definition | A signed, versioned piece of config an engine reads at run time. |
| Dry Mode | A switch, for the organization and for each engine, that turns customer-facing effects into drafts. The stricter one applies. |
| Envelope | A scoped, time-bound pre-approval with a budget (for example a lane's send budget). |
| First win | One of eight milestones computed from events and the state of your workspace (`onboarding.first_win`), never from clicks. |
| Fixture | Deterministic fake data served only in demo mode. |
| Four-eyes | Under the default rule, the proposer, and the person an agent acts for, can never approve, sign or execute. |
| Harness | The files `gtm init` writes in a project (skills, subagents, commands, MCP config, docs) so an agent can run GTM OS. |
| Ledger | Double-entry record of every quoted, held and settled cost. |
| MCP | Model Context Protocol: how Claude Code, Codex and other agents call GTM OS. |
| Mirror mode | How outside data materializes per object type (replicate, soft_merge, federate, in_zone, sheet). |
| Observation | An immutable raw fact from a source, before resolution and projection. |
| Outbox | Events written in the same transaction as the change, relayed by the worker. |
| Provenance | Per-value evidence: source, confidence, band and survivorship rule. |
| RLS | Postgres row-level security isolating each tenant's rows. |
| Subscription runner | Runs the built-in agents' model calls through a person's own Claude or Codex CLI login, with no API key. |

## Honest limits in 0.3.2 {#not-built}

These come from the release notes and the shipped guides. Plan around them rather than discovering them during a pilot.

Everything in 0.3.2 was tested against fake providers and automated tests. These checks were not done against real accounts or in a browser:

> [!LIMITS] What was not live-verified for 0.3.2
> - Visual checks of the new and redesigned console pages.
> - Playwright walks of the new pages.
> - Live Search Console, live page crawl and live `recommendation.generate`.
> - The subscription runner live smoke.
> - A live Slack post from an agent.
> - The 24 hour soak.

### Known limits

| Area | Status |
|---|---|
| Live checks against app accounts | Every mapping pack and recipe template ships as beta: tool names, arguments and answer shapes come from vendor documentation and are not verified against the live services. A wrong guess fails loudly; it never writes guessed data. |
| arm64 images | Built for linux/arm64 and proven under emulation. The first run on real arm64 hardware is still to be confirmed. The arm64 console image shares the amd64 build's JavaScript bundle. |
| Linking the integrations account | Only the project key (`ak_`). There is no sign-in, and a Connect key (`ck_`) is refused. |
| Source mappings signed before 2026-11-17 (UTC) | A mapping signed before the start of 2026-11-17 UTC that sends its own query text, or reads a person's own app without naming whose account, keeps running with a warning on every run. One signed on or after that date is refused until it is published again through the shipped pack or with an account pin. |
| Snowflake | Held: its pack ships but cannot be installed, because the app's query tool can also change data. |
| Dedicated-database organizations | An organization on the database or instance tier is not migrated by any upgrade path. `gtm upgrade` migrates the instance database only. |
| Backups | No organization-scoped restore. Backups are logical dumps, not point-in-time recovery, and are not encrypted by GTM OS. |
| Shared call budget | Background syncs and GEO recipe reads share an hourly budget per organization (default 3000 calls) and per app (default 1500). It does not cover the CRM sync, the mailbox readers or GEO vendor sources with your own key, and there is no instance-wide budget. |
| Create in CRM | There is no gated "create a record in the CRM" action. CRM writes stay update-only, and high-risk writes into connected apps need per-record approval. |
| Custom field display and filters | "Show in tables" and "Allow filtering" are stored, but the Companies and Contacts lists do not show or filter by custom fields yet. `records.list` filters and your agent can already use the field. |
| Company context for AI steps | Only brand voice, proof and customer phrases reach drafts. The rest of the company context does not yet. |
| Draft quality | A best-effort lint. It will miss rephrasings, other languages and facts that are simply wrong. Every send still follows your approval policy, and Dry Mode and the send gates still run. |
| Model step timeouts | HTTP provider backends ignore the abort signal. When a model step times out, the late call is refused at the model so it cannot spend, but the HTTP request itself is not cancelled. |
| Long operations | Enrichment runs over two records are background jobs, and `enrichment.refresh_stale`, `enrichment.run_steps` and the `job_change_detect` step over more than two records can be too, once "Enrichment refresh runs" and "Enrichment step runs" are switched on in Settings > Worker (off by default). Agents always run them inside the call. `identity_dq.scan_duplicates`, `identity_dq.quality_report`, `classification.sweep`, `canon.import`, `sync.completeness.run` and `onboarding.launch`, still run inside the 30 second operation limit. |
| "Score engine" wording | Operation descriptions (for example `score.kpis`), the vendored skills text and the Score app label still say "Score engine" or "Score". They change with the next skills release and a signed package refresh. |
| Signal strength thresholds | Because repeated evidence of one kind is now capped, accounts that sat near the enrol (50) and alert (60) thresholds on repeated evidence of one kind may no longer cross them. |
| Subscription runner | One machine's CLI login, the vendor's rate limits and terms, text only, refused under a residency or zero-data-retention rule, one CLI vendor at a time per organization. |
| Connectors without a native card | Instantly, lemlist, Smartlead, Gong, Mixpanel and Amplitude. Connect them as apps. |
| More engines | New engines (ABM, sales intelligence, lifecycle, reporting) are deferred, as are the ads creative loop, audience sync and offline conversions, routing SLAs and escalation, merge batches and learning from rulings, an enrichment catalog with job-change triggers, play holdouts and a larger play library, GEO gap fixes and a link graph, more vendor skill packs, engine-dependent agents and per-agent evaluation sets. |
| Not in this release | Messaging channels other than email and LinkedIn. The rest of what 0.3.3 does not do yet is in [Known limits](https://ay-automate.github.io/gtmos-releases/help/known-limits.html). |
| Signal scan quality | A web result is kept only when it is verifiably about the account. To stop scanning, press "Pause daily scan" on the Signal scan card, or set the `signals.scan` flag to `enabled: false`. |
| White-label for agencies | Custom branding or domain per client is not available. Delegations, `agency.overview` and agency-private packages exist; `definition.brand_kit` re-themes one app only. |
| Expansion and reorder motion | Not a shipped motion. You can compose a customer segment plus a custom play; renewal runway ships as a play. |
| Lineage | Derived and metric lineage are stubbed (empty). Value lineage works. |
| Relationships | Custom relationship cardinality is recorded, not enforced. |
| Gate policies | One org-wide gate policy per org; per-operation-family policies are supported in storage, not routed yet. |
| Console rough edges | The Records page lists each kind by its ontology key (for example `gtm.account`), and the Model page asks for keys such as `custom.renewal_note`. They are model-builder pages. |
| Roles | No viewer role. |
| Nudge email | Setup reminder emails to your own team need an email transport (SMTP or a webhook). Without one they stay in the console, and only for people who opted in. |
| CSV import | Up to 1,000 rows and 10,000,000 characters of CSV text per call (the console chunks larger files). Members cannot commit unless an owner or admin allows it. A company that is not found is never created: the row is imported without a link. Look-alike rows are held for review. |
| Dry Mode scope | Dry Mode turns customer-facing (E) operations into drafts and, unless the AI hold is released, holds model calls. Data writes (D), stage transitions (T) and configuration (M) operations still run, and embeddings and search indexing are not held. |
| Strict signal gate | New workspaces start on Strict: third-party signals do not count or reach sellers until a person verifies them, so a first test can show no hot accounts. First-party signals verify by default. |
| Ontology version | Canon ontology is 0.1.0-draft. |

### Integration maturity

| Integration | Where it stands in 0.3.2 |
|---|---|
| HubSpot, Google Ads, Meta Ads, Search Console, GA4, Resend, looot | Native connectors with a live path (needs your credential) and a fixture path. Google Ads and Meta Ads can also be read through a connected app with the ads recipe templates (beta), which is read-only. |
| Salesforce | Native adapter is fixture-first (recorded Salesforce responses), not verified against a real organization. Connect Salesforce as an app instead. |
| LinkedIn Ads, TikTok Ads | LinkedIn Ads is read-only through a connected app (recipe template, beta). TikTok Ads has no recipe. |
| Webflow | Publishing through a connected app, tested with simulated responses. |
| WordPress.com | Drafts only. Self-hosted WordPress goes through the signed webhook. |
| LinkedIn through Unipile | High risk, off until an owner or admin accepts it, tested against recorded responses, not verified live. |
| Gmail, Google Calendar | Polled; wire formats not yet verified against a live account. |
| Slack (agent posts) | The Post to Slack step was tested against fake providers; a live post from an agent was not run. |

### Needs a live check with real accounts

The code is tested against contracts and a live database, but these need a real account. Treat them as unverified until you have checked them.

| Integration | What to check |
|---|---|
| Unipile | A LinkedIn message, a connection request and the accept wait. |
| Webflow and WordPress.com | CMS publishing through connected apps, and self-hosted WordPress through the signed webhook. |
| Gmail | A real bounce report arriving in a connected mailbox. |
| Resend | Send, bounce and complaint events. |
| Salesforce | The native adapter is not verified against a real organization. Connect Salesforce as an app instead. |
| Search Console | Live reads, the page crawl and recommendation generation. |
| Slack | A post from an agent's Post to Slack step after approval. |
| Subscription runner | A run on a real Claude or Codex subscription, then "Check it now". |

---

This page describes GTM OS release 0.3.2. Counts come from the generated reference shipped with the CLI (operations, definition kinds, canon object types, blueprints); your instance may differ, and its live registry (`gtm_describe`) wins.
