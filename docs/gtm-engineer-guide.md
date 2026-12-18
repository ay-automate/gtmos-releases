# GTM engineer guide

> Install, connect, run and govern GTM OS as a GTM engineer, from core concepts and setup to engines, agents, backups, upgrades and security.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/gtm-engineer-guide.html

This is the guide for the person who installs, configures and runs GTM OS for a company. It goes in order: the
ideas you need, installing an instance, connecting tools, the CRM, each engine, the agent harness, day 2
operations, security, and a reference. It is written for GTM OS 0.3.3. Where behaviour changed in 0.3.3 or 0.3.2,
the page says so.

When in doubt, `gtm help`, `gtm setup --help` and `gtm describe` print what your installed version supports, the
`.env` that `gtm up` writes lists every setting with a comment, and `gtm upgrade --check` shows the release your
instance runs.

**Building with an agent (Claude Code or Codex)?** First read the guides that `gtm init` and `gtm harness` install in
your workspace under `docs/gtmos/guides/` (start with `00-start-here.md`). They are the step-by-step manual the
harness agents follow. This page is the operator overview. For the console screens, read the
[user guide](https://ay-automate.github.io/gtmos-releases/user-guide.html). For what each part of the product does, read the
[product documentation](https://ay-automate.github.io/gtmos-releases/product-documentation.html).

## Who the GTM engineer is {#ch01}

GTM OS is to go-to-market what WordPress is to the web: a small, stable core you install on your own
infrastructure, plus packages that do the work. It is not a no-code app. A **GTM engineer** operates it the way a
website needs a developer:

- **You define** the rules of the go-to-market (ICP, stages, scoring weights, brand voice, suppression, who
  approves what) as reviewed configuration, not clicks.
- **You connect** the company's real tools (model providers, email, LinkedIn, data, analytics, CRM) as encrypted
  per-organization connections or instance keys.
- **You run** the engines, watch what they propose, and approve or reject.
- **You extend** with packages, apps, plays and blueprints without forking the core.

Everything that changes state follows one path: validate, authorize, check policy, gate for approval, execute, then
write a hash-chained audit record. There is no second way in.

## Core concepts {#core-concepts}

### Kernel

The stable core: identity and multi-tenant row-level security, the ontology, the Operation Registry, the capability
broker and cost ledger, the approval gate, durable flows, lanes, the agent runtime and the model gateway. The kernel
holds no GTM business objects. Those come from packages. You rarely touch it directly.

### Ontology

A typed model of the company's go-to-market (`gtm.*`) that every surface reads and writes. The CRM objects you will
use most are `gtm.account` (companies), `gtm.contact` (people) and `gtm.deal`. The catalog also covers pipeline,
motion, signals and intelligence objects. Every field carries **provenance** (which source wrote it, and when) and
**survivorship** rules (a human edit is never overwritten by a sync). Browse it on **CRM > Records** and extend it on
**CRM > Model** (tenant-custom objects) or **Settings > Custom fields** (fields on companies, contacts and deals).

### Operations: Q, D, T, E and M {#operation-classes}

Every capability is a registered **operation** with a class:

| Class | Meaning | Example |
|---|---|---|
| **Q** Query | Read only | `records.list`, `crm.dashboard`, `instance.readiness` |
| **D** Do | Internal write | `canon.edit`, `task.create`, `score.score_account` |
| **T** Transition | A governed state change | `deal.advance_stage`, `lane.activate`, `consent.withdraw` |
| **E** Effect | Touches the outside world | `outreach.send_message`, `capability.acquire`, `seo_geo.publish_content_change` |
| **M** Meta | Changes config, policy or identities | `config.apply`, `agent.register`, `privacy.erase` |

GTM OS 0.3.3 has 1025 operations: 450 Q, 386 D, 5 T,
35 E and 149 M.

The REST API, the TypeScript SDK, the `gtm` CLI and the MCP server are all generated from this one registry. Over
HTTP, call `GET /v1/operations/{name}?input=<json>` for Q, and `POST /v1/operations/{name}` with the input as the
JSON body for the rest, with a bearer token and the `X-Gtmos-Organization-Id` header. The catalog is at
`GET /v1/operations` and the OpenAPI schema at `GET /v1/openapi.json`. Errors return
`{ error: { code, message, remediation } }`.

> [!CHANGED] From 0.3.2
> Operations refuse input keys they do not know. Before, an unknown key was ignored. Now the call fails with
> `VALIDATION_FAILED` and nothing runs, so a script or client that sends extra keys must drop them. Read an
> operation's inputs with `gtm_describe`. Operations also refuse lone surrogates, and `records.*` refuses kinds that
> are not canon typed objects. See [the rules for every record read and write](#record-rules).

### Definitions as code {#ch05}

A **definition** is a signed, versioned piece of configuration that an engine reads at run time: a scoring model, a
stage machine, a brand voice, a capability binding, a lane, an agent and so on. GTM OS 0.3.3 has
47 definition kinds and 4 other config kinds. You change them as config,
never by hand:

1. **Draft.** Write the resource (`kind`, `key`, `spec`) in a ChangeSet: `gtm plan --from <file>`, then
   `gtm apply --from <file> --env dev` (or `config.propose_changeset` and `config.apply` over MCP). The approval
   rule in [Approvals](#ch12) decides who approves the ChangeSet.
2. **Proposed for signing.** When the approved `config.apply` runs in a lower environment, every definition version
   it publishes is proposed for signing, with its proposer recorded.
3. **Sign.** A person signs it: `gtm definition sign <kind>/<key> --env dev`, or every proposed definition in one
   environment with `gtm definition sign-all --env dev`. Under the default approval rule, the signer is never the
   proposer, nor the person an agent proposer acts for.
4. **Promote.** `gtm promote --all dev prod` (console **CRM > Environments**, Go live) proposes one approval for
   every signed definition, walked from dev through staging to prod. `gtm promote <kind> <key> dev prod` promotes
   one resource. Production accepts only a signed source.

Engines read the signed version in the call's environment. With none, they use their built-in default, and unsigned
drafts are ignored. A data monitor (`definition.data_monitor`) is the exception: it is active as soon as it is
published. **Settings > Definitions** shows every definition in each environment, its versions and which one is in
use. `gtm rollback <kind> <key> --to-version <n> [--env <env>]` proposes going back to an earlier version.

Video: [Definitions as code and environments](https://ay-automate.github.io/gtmos-releases/videos/watch.html?clip=16)
(recorded on an earlier release, so some page names differ).

### Approvals {#ch12}

An **E** operation (and many **M** operations) does not run when called: it is **proposed**. A proposal waits in
**Approvals** (`/org/<orgId>/approvals`) until a human approves it, then a human executes it. One rule covers
approving, signing and executing (`org.approval_policy.get`):

- **"A second person must approve"** (`second_person_required`, the default rule). The proposer, and the person whose
  agent proposed it, never approve, sign or execute it. The approver or any other owner or admin executes it. That is
  why `gtm setup --team --approver-email` creates a second admin.
- **"I can approve my own changes"** (`self_approval_allowed`, for a solo organization). This is what
  `gtm setup --solo` records, and it is the default when you give no approver. A person signed in as themselves
  (console, their own CLI or MCP session) may approve, sign and execute their own change and their own agents'
  changes. An API key, a flow step or a job stays under the default rule.

Agent writes and AI chat writes are proposals too. Agents never approve, sign or execute, with one narrow exception
for solo organizations, described next.

**Settings > Safety** turns on org-wide **Dry Mode**: effects return drafts and never execute (`policy.get_dry_mode`
reads it). **Operate > Needs a human** (`/org/<orgId>/inbox`) gathers effect approvals, config decisions and
resolution reviews in one queue. See [Dry Mode and approvals](https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html) for the
switches, the go-live order and who approves.

#### The solo agent grant {#solo-agent-grant}

In a solo organization (the "I can approve my own changes" rule and exactly one owner who can approve), the owner,
signed in as a person, may grant ONE named agent the right to approve and run approvals for them
(`approval.solo_grant.create`):

By default, the grant covers internal proposals only, up to risk tier T2 (`maxTier` can lower it to T0 or T1), with a
spend cap of 0 EUR (at most 100), for 24 hours (at most 30 days) and 25 uses (at most 200):

- The agent approves (`approval.agent_approve`) and runs (`approval.agent_execute`) other people's and other agents'
  proposals inside that ceiling. By default it never approves its own proposals. It never decides policy, safety,
  access or money settings.
- The grant is revocable at any time (`approval.solo_grant.revoke`) and audited. It is inert the moment solo mode ends
  or a second owner or admin joins.

The owner can opt in to wider grants. Each option is off by default and set by a person when granting:

- `signKinds`: a reviewed list of definition kinds the agent may sign (`definition.agent_sign`). Without `broad`, never
  a version it wrote or proposed. The signature records the agent as signer.
- `promote`: the agent may approve and run promotions (`config.promote`, `env.promote`, `packages.promote`).
- `broad`: approvals up to risk tier T3, including eligible definition applies and rollbacks. It allows the agent's own
  work, and each such use is flagged in the audit.
- `allowProd`: signing and promotion may reach production, not only dev and staging. It needs a scope: on its own it
  is refused.

Some things always stay with a person. Policy, safety, money, access, authority and outward-effect definition kinds
are always signed by a person. `definition.sign`, `definition.sign_many`, `runtime.approve_action` and
`runtime.execute_approval` stay human-only on every organization, and every policy change stays a person's decision.
By default an agent never signs a version it wrote or proposed, so without `broad` a go-live run by agents needs two
agents (one proposes, the other signs and approves) or a person on one side. `approval.solo_grant.mine` shows an agent
its own scopes.

Videos: [Approvals and the human queue](https://ay-automate.github.io/gtmos-releases/videos/watch.html?clip=32) and
[Dry Mode and guardrails](https://ay-automate.github.io/gtmos-releases/videos/watch.html?clip=33) (recorded on an
earlier release).

### Engines {#ch08}

Engines are packages that act on real data. Each has a deterministic core plus bounded AI, runs on the
organization's signed definitions in the call's environment (falling back to its built-in default), and gates
every outward effect. The console lists them in this order:

| Engine | What it does | Main operations |
|---|---|---|
| Signals | Records and scores intent and first-party signals, with a Review tab and an Evidence tab | `signals.record`, `signals.ingest_intent`, `signals.score`, `signals.surge_report`, `signals.review_queue`, `signals.feed` |
| Qualification | Scores accounts with evidence and explains the verdict (engine key `score`) | `score.score_account`, `score.explain_qualification`, `score.rescan_organization`, `score.ingest_market_signals` |
| Outreach | Drafts and sends sequenced email and LinkedIn touches | `outreach.draft_message`, `outreach.draft_personalized_message`, `outreach.send_message`, `sequence.*` |
| Performance Ads | Paces campaigns and proposes budget and status changes | `perf_ads.sync_performance`, `perf_ads.scan_campaign`, `perf_ads.get_pacing_recommendation`, `perf_ads.update_campaign` |
| SEO & GEO | Audits tracked pages and proposes content changes, with Search Console data | `seo_geo.create_tracked_page`, `seo_geo.run_audit`, `seo_geo.get_recommendation`, `seo_geo.publish_content_change` |
| Enrichment | Fills firmographics and contacts through a provider waterfall (looot) | `enrichment.enrich_accounts`, `enrichment.enrich_contacts`, `enrichment.coverage_report` |
| Merges | Identity and data quality: normalizes, validates, finds and merges duplicates | `identity_dq.scan`, `identity_dq.scan_duplicates`, `identity_dq.merge_records`, `identity_dq.quality_report` |
| Plays | Runs published plays on their triggers, simulates them and counts their results | `play.simulate`, `play.trigger`, `play.binding.set_status`, `plays.kpis` |
| Routing | Assigns owners by name or round robin and measures response time | `routing.assign`, `routing.reconcile`, `routing.match_account`, `routing.kpis` |

How they connect:

- Enrichment and Signals bring the data. The `enrich-on-create` play enriches a new record, then scores it.
- Qualification scores accounts from firmographics, verified signals and committee coverage. Unverified signals never
  reach sellers, outreach or scores.
- A verified funding, hiring or intent signal starts a signal play that enrols one person in an Outreach sequence
  (`outreach.signal_enroll`). The `speed-to-lead` play routes a new lead's contact (`routing.assign`) and drafts the
  reply.
- Every outward effect, from a send to a published page or a budget change, waits in Approvals.

Build one engine at a time: data first (Enrichment, Signals), then Qualification, then Outreach, SEO & GEO and
Performance Ads. Check each one live before you move on. [The engines, one by one](#ch09) covers each in turn.

Video: [How the engines work together](https://ay-automate.github.io/gtmos-releases/videos/watch.html?clip=31)
(recorded on an earlier release, so some engine names differ).

### Connectors and the capability broker

Connectors bind outside tools to **capabilities** (for example `enrich.company`, `seo.read_search_analytics`,
`outreach.linkedin_send_message`). The broker quotes, meters and governs every outside call (`capability.quote`,
`capability.acquire`) and records the cost in the ledger (**Operate > Cost**). Shipped connectors: looot, Composio,
Nango, MCP, HubSpot, Salesforce, Unipile, Cal.com, Gmail inbound, Resend, GA4, GSC, Ads, webform and output-docgen,
plus the Anthropic, OpenAI and Gemini model providers.

Which backend operation serves a capability is a **binding** (`definition.binding`, in `bindings.yaml`). A capability
speaks one generic set of arguments (`intent.topic_surge` takes `topics`, `country` and `limit`). When you pin a
specific provider endpoint (`gtm capabilities discover <capability> --pin <opId>`), that endpoint usually names its
fields differently and rejects unknown ones. Map them in the same binding with an `args` block, which the broker
applies right before every quote and run:

```yaml
spec:
  capability: intent.topic_surge
  backend: looot
  opId: theirstack-companies-buying-intents
  args:
    rename:    { topics: keyword_slug_or, country: company_country_code_or }  # caller arg -> endpoint field
    transform: { keyword_slug_or: slugify }      # slugify | lowercase | join_csv | first (or a list)
    clamp:     { limit: { max: 25 } }            # numeric bounds
    # drop: [thresholds]                         # caller args the endpoint has no field for
    # static: { order_by: [...] }                # endpoint constants; caller wins unless override: true
```

The order is drop, rename, static, transform, clamp. A fallback takes its own `args`. `discover --pin` writes a
commented stub of this block listing the endpoint's fields whenever they differ from the capability's arguments.
`gtm capabilities inspect <opId> --capability <capability>` shows the same gap.

### Blueprints

A blueprint seeds a whole motion (pipelines, scoring, plays, sequences, suppression, committee and unit-economics
config) as a proposed change. The industry blueprints are signed packages (`stdlib/blueprint.<id>`):
`agency-services`, `b2b-marketplace`, `b2b-saas-plg`, `b2b-saas-sales-led`, `devtools`, `dtc-b2c` and
`enterprise-abm`. The generic starters are `outbound`, `seo` and `full-gtm`. That makes 10 in all. List
them with `gtm blueprint list`, inspect one with `gtm blueprint show <id>`, and browse them on **CRM > Blueprints**.
[Applying a blueprint](#ch07) shows how to put one on an organization.

### Plays and lanes {#plays-and-lanes}

A **play** is a compiled, durable workflow (trigger, steps, effects).
`gtm play simulate <playKey> --env <envId> --since 30d` replays it over past data with zero writes. A **lane** is
the autonomy envelope a play runs in.
`gtm lane activate <laneKey> --env <envId>` proposes activation, and a different person approves it to grant the
envelope. **Operate > Monitors** shows data-quality monitors and lets you resume a paused lane.

#### Shipped plays

The blueprints ship GTM plays that run on operations already in GTM OS. Each is adapted from a licence-checked
source (its `upstream` field, shown in Studio's plays catalog and on the Plays page; the licence notice that ships
with the plays lists them):

| Play | Starts when | What it does | Ships in |
|---|---|---|---|
| `speed-to-lead` | a lead submits a form (the `form_submitted` signal; one a person must verify waits for them) | routes the contact (`routing.assign`) without taking it from a rep who already owns it, and does nothing for a customer's contact; gives the owner a task due in 15 minutes, drafts the reply and **proposes** the send | every blueprint with an outbound lane |
| `meeting-prep` | a meeting is booked with a known company (`gtm.meeting.booked`) | asks the research agent for the meeting-prep brief, with a prep task due at the start | sales-led, enterprise ABM, agency, full GTM |
| `meeting-follow-up` | every 30 minutes, for each meeting that ended in the last 3 hours with a known contact | drafts the follow-up, with a task due 2 hours after the end | same |
| `stage-stuck-nudge` | daily at 08:00 UTC, for each open deal 21 or more days in its stage and over 1.5 times the stage median | a task to the owner: set a dated next step, move it, or close it lost | sales-led, enterprise ABM, full GTM |
| `closed-lost-win-back` | daily, for deals lost 90 to 104 days ago (not acquired, closed down or a duplicate; no new deal since) | a win-back draft to the deal's contact and a review task | sales-led, full GTM |
| `renewal-runway` | daily, for subscriptions ending in 90, 60 and 30 days | a renewal task per milestone; at 30 days, a check-in draft | SaaS (sales-led, PLG), agency, full GTM |
| `champion-change` | daily, for champions whose job at a company you sell to ended in the last 60 days | a task to find a new champion; a congratulations draft when the new employer is known | sales-led, enterprise ABM, full GTM |
| `content-refresh` | daily, for content factory items marked refresh due | a refresh brief (`seo_geo.create_brief`) and a task to the owner | SEO, full GTM |
| `enrich-on-create` | a company or contact is created by one live write | enriches its empty fields, then scores it. It runs only when the organization has a monthly enrichment cap, and spends at most $0.25 per record | every blueprint with an outbound lane |

#### How plays behave

- **Never on bulk.** Event plays skip imports, CRM syncs and the projector (`sourceCategory: bulk`).
- **Audiences.** A schedule play can fan out over an audience (`trigger.audience`). Each firing starts one run per
  member, oldest first, at most `maxPerRun` per firing (the rest wait for the next firing). It starts once per member
  for each occasion: a stuck spell, a renewal milestone, a meeting. `play.simulate` reports the audience as it is now.
- **What they do on their own, and what waits for a person.** Steps assign owners, create tasks, drafts and briefs,
  and some spend (a model, a data provider) inside a cap: the play's per-run `maxBudgetUsd` (enforced per run even
  without a cost budget) and, for enrichment, `maxUsd`. The only customer-facing step, the send in `speed-to-lead`, is
  proposed for a different person to approve. Bind your sending mailbox on the draft step's `lane.mailbox` when you
  adopt the play. Until then the proposal is refused with `mailbox_required`, but the task and the draft are still
  made. The Plays page says, per play, what it does on its own.
- **Guards that end a play.** An operation can answer `stopPlay` (`routing.assign` with `skipCustomers` for a
  customer, an enrichment operation with `requireMonthlyCap` when no cap is set). The run ends there, no later step
  runs, and `plays.kpis` shows the outcome as `stopped:<reason>`.
- **Turned on by people.** Applying a blueprint publishes its plays into an environment (default `dev`) after a
  distinct person approves. A play runs on its trigger only once a person signs it and promotes it to the live
  environment. The promotion card says what it does to each play ("This will start 3 plays: ...", also on the
  `config.promote` card and in the Launch preview). Promotion starts only a play that is new to the live environment.
  A play already live without a binding stays off when a newer version is promoted: an owner or admin turns it on in
  the Plays page (`play.binding.set_status`, resume). A paused play stays paused. The binding is written in the same
  transaction as the promotion. An organization that applied a blueprint earlier gets these plays only by applying it
  again.
- **Pause and resume.** The Plays page shows each play as Running, Paused, Not turned on, Draft only or By hand. An
  owner or admin pauses and resumes it there (`play.binding.set_status`, human only; agents read
  `play.binding.list`). A paused play starts no new runs; runs already started finish.
- **Measured.** **Engines > Plays**, Results (`plays.kpis`), counts each play's runs, steps, approvals and outcomes.
- **Optional input references.** In a play step, an input reference whose path ends in `?` (for example
  `steps.route.output.ownerId?`) leaves the field out when the value is empty (null, empty text, or the step did not
  run). It must be the whole value, only on a field the operation declares optional, and never on a field that scopes
  the step (`ids`, `*Ids`, `subject*`, `maxEntities`, `ownerId`, `territoryKey` and the like). A path that does not
  exist in the output of a step that ran is an error, not an empty value. `task.create` also takes `dueInMinutes`.

### Live mode and the demo floor {#live-mode}

`GTMOS_LIVE` is the instance switch:

- **Live** (`GTMOS_LIVE=true`, what `gtm up` and `gtm setup` write into a new `.env`). An unconfigured model provider,
  capability backend, connector or sender fails with `NOT_CONFIGURED`, and the remediation names the key or
  connection to set. It never fakes data.
- **Demo floor** (`GTMOS_LIVE=false`, from `gtm up --demo` or `gtm setup --demo`). Unconfigured pieces serve
  deterministic, visibly fixture data, so a demo runs without any key.

`gtm doctor` (operation `instance.readiness`) prints one line per provider, backend, connector and sender: live,
fixture, or not configured, with the variable to set.

### Governance

Proposer is never approver. Definitions (scoring models, stage machines, metrics) are signed before production.
Packages declare the objects they may write (`permissions.write`) and the runtime refuses anything else. Package
signatures must come from the built-in first-party key or a key in `GTMOS_TRUSTED_PUBLISHER_KEYS`. Every operation is
written to the hash-chained audit log (**Settings > Audit log**).

## Install {#ch02}

### Prerequisites

- **Docker Desktop**, running.
- **Node.js 22 or newer** (`node --version`).
- Windows 10 or 11, macOS or Linux. The CLI is pure Node.
- Optional: Claude Code or Codex for the agent harness.

### Install the CLI

```bash
npm i -g @gtmos/cli
gtm help
```

The CLI is `@gtmos/cli` on npm. It runs the four GTM OS images (ghcr.io/ay-automate/gtmos-{api,worker,mcp,console}) and Postgres, wired by a generated
`docker-compose.yml`.

**A packed CLI (pre-release builds).** When the CLI and the images are built locally instead of published, install
the packed CLI from its path and start from the local image cache:

```bash
npm i -g <path-to>/gtmos-cli-<version>.tgz
gtm setup ./gtm_example --org "Example Co" --email you@example.com --registry <your-registry> --version <version>-local --no-pull
```

`--no-pull` starts the locally tagged images (`<your-registry>/gtmos-{api,worker,mcp,console}:<version>-local`)
without contacting the registry.

### One-command setup {#one-command-setup}

```bash
gtm setup ./gtm_example --org "Example Co" --email you@example.com --blueprint b2b-saas-sales-led
```

Just you, or a team? Without `--approver-email` (or with `--solo`) it is set up for just you: you approve your own
changes and no second approver is asked for. With `--team --approver-email approver@example.com` a second person
approves every change. Change it any time in **Settings > Safety**.

`gtm setup [dir]` runs seven steps. Each is also a command of its own:

1. `gtm up` writes `docker-compose.yml` and `.env` (with generated secrets) and starts the stack. The `migrate`
   service runs inside it.
2. It waits for `PUBLIC_API_URL/health`.
3. `gtm bootstrap` creates the owner and the organization. When you omit `--password`, the password is generated and
   kept in your OS keychain (or a sealed private file where there is none), not in `.env` (CLI 0.3.2 saved it in `.env` as `GTMOS_OWNER_PASSWORD`). Then it records who approves changes: solo records "I can approve my own changes"
   (`org.approval_policy.set`, as the signed-in owner), and a team adds the second approver (`gtm member add`, only
   with `--approver-email`; its password is kept the same way, and CLI 0.3.2 saved it as `GTMOS_APPROVER_PASSWORD`).
4. `gtm onboard` seeds the blueprint as a **proposed** change in `dev` (only with `--blueprint`).
5. It reports who approves changes.
6. It writes `ORGANIZATION_ID` to `.env` (the default organization for `gtm` commands). No worker restart is needed:
   the default worker mode serves every organization on its own, and `ORGANIZATION_ID` only pins a worker when you
   set `WORKER_MODE=pinned` (then restart that worker).
7. `gtm harness` scaffolds the Claude Code and Codex workspace (skip it with `--no-harness`).

It is idempotent: re-running keeps the `.env` and its secrets, finds the existing owner and organization, and only
does what is missing. Name the folder per company (`gtm_<company>`), because Docker Compose takes its project name
from it.

All `gtm setup` options: `--org`, `--email`, `--password`, `--blueprint <id|file>`, `--env` (default `dev`),
`--solo`, `--team`, `--approver-email`, `--approver-password`, `--registry` (default `ghcr.io/ay-automate`),
`--version` (a channel or a version, default `stable`), `--postgres-port`, `--api-port`, `--console-port`,
`--mcp-port`, `--no-pull`, `--no-harness`, `--demo`, `--live`.

Video: [First setup with Claude](https://ay-automate.github.io/gtmos-releases/videos/watch.html?clip=2) (recorded on
an earlier release).

### Ports

| Service | Default host port | Flag | `.env` variable |
|---|---|---|---|
| Console | 3000 | `--console-port` | `CONSOLE_HOST_PORT` |
| API | 3001 | `--api-port` | `API_HOST_PORT` |
| MCP | 3004 | `--mcp-port` | `MCP_HOST_PORT` |
| Postgres (127.0.0.1 only) | 5432, or the next free one | `--postgres-port` | `POSTGRES_HOST_PORT` |

`gtm up` and `gtm setup` check these before starting and name the flag or variable to change when one is taken. If
you change the API or console port, keep `PUBLIC_API_URL` and `PUBLIC_CONSOLE_URL` in the `.env` in step.

The console, API and MCP ports bind to `127.0.0.1` (this machine only) by default. To reach them from other machines,
set `GTMOS_BIND_ADDRESS=0.0.0.0` in the `.env` and re-run `gtm up` (then firewall them), or put a reverse proxy in
front. Video: [Self-hosting on a server](https://ay-automate.github.io/gtmos-releases/videos/watch.html?clip=41)
(recorded on an earlier release).

### Live or demo

A new `.env` is live (`GTMOS_LIVE=true`). For a keyless demo, add `--demo`. To switch an existing instance, edit
`GTMOS_LIVE` in the `.env` (or re-run `gtm setup` with `--live` or `--demo`) and restart the stack. See
[Live mode and the demo floor](#live-mode).

### Other install paths

- **Just the stack**: run `gtm up` yourself, then `gtm bootstrap` and `gtm member add`:

  ```bash
  gtm up --dir ./gtm_example [--version <v>|--channel <c>] [--registry <r>] [--dry-run] [--no-start] [--force] [--no-pull] [port flags]
  ```
- **From source**: only for contributors to GTM OS itself. Ask your GTM OS support contact.
- **Your own AWS account**: `gtm byoc plan|apply|destroy --cloud aws --region <r> ...`. `gtm byoc --help` prints
  every option.

### Restart after editing .env {#restart}

Run this from the instance folder:

```bash
docker compose --env-file .env -f docker-compose.yml up -d
```

Compose recreates every container whose configuration changed.

## First login and the organization {#first-login}

1. Open the console at `http://localhost:3000` (`PUBLIC_CONSOLE_URL`). Type **localhost**, not `127.0.0.1`: the
   console's sign-in cookie and trusted origin are set for `localhost`, so signing in through `127.0.0.1` can sit on
   "Signing in..." with no error.
2. Sign in with the owner email and the owner password. See it in your own terminal with
   `gtm login --instance <dir> --as owner --reveal` (with CLI 0.3.2 it is `GTMOS_OWNER_PASSWORD` in `.env`).
3. You land on **Mission Control** (`/org/<orgId>`): today's move, KPIs, ranked risks, the overnight engine log and
   the sales dashboard.
4. If you seeded a blueprint, approve the seed in **Approvals** and execute it. In a team, sign in as the approver to
   do it; in a solo organization, you do it yourself.
5. Invite the team on **Settings > Members**. Public signup is closed by default (`GTMOS_SIGNUP_OPEN` unset): only
   invitees, or addresses on the organization's sign-in allow-list (`auth.allowlist.set`), can join.

### The console sidebar

| Group | Pages |
|---|---|
| Top | Mission Control, Setup, Approvals |
| Engines | Signals, Qualification, Outreach, Performance Ads, SEO & GEO, Enrichment, Merges, Plays, Routing |
| CRM | Companies, Contacts, Funnel, Recommendations, Deals, Tasks, AI chat, Sequences, Conversations, Research, Import, Adapters, Data health, Records, Model, Environments, Blueprints, Studio |
| Integrations | One hub, **Integrations**, with five tabs: Apps, Agents (model keys, the subscription runner, the Agent builder entry points), Needs, To sign, and Other (stored connections, MCP servers, LinkedIn sending, the looot key) |
| Operate | Needs a human, Open asks, Daily update, Actions, Runs, Monitors, Cost |
| Apps | All apps |
| Settings (owner or admin) | Members, Safety (org-wide Dry Mode), Security (sign-in allow-list and single sign-on), Agent authority, Updates, Worker, Delegations, Agents (the Agent builder), Developer (agent keys), Audit log, Workflow automation, Feature flags, Navigation, Custom fields, CRM settings, Pipelines, Search index, Website tracking, Slack, Connected accounts, Packages, plus Definitions and the definition pages (Markets, Buying triggers, Personas, Positioning, Offers, Motions and others) |

Owners can hide whole groups per organization on **Settings > Navigation**. Setup cannot be hidden.

### A token for the CLI {#cli-token}

`gtm doctor`, `gtm logs`, `gtm play`, `gtm lane`, `gtm plan`, `gtm apply` and `gtm pkg install` call the API. Set
three variables: `GTMOS_API_URL` (without `/v1`), `GTMOS_TOKEN` (a bearer token) and `GTMOS_ORG` (the organization
id from `ORGANIZATION_ID` in `.env`). Get a session token by signing in through the API, the same call `gtm setup`
makes. From CLI 0.3.3 the owner password is not in `.env`: set `GTMOS_OWNER_PASSWORD` in your shell first (see
it with `gtm login --instance . --as owner --reveal`), or use the shorter `gtm login` below.

```powershell
# PowerShell, from the instance folder
$cfg = @{}; Get-Content .env | ForEach-Object { if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') { $cfg[$Matches[1]] = $Matches[2].Trim().Trim('"') } }
$pw = if ($env:GTMOS_OWNER_PASSWORD) { $env:GTMOS_OWNER_PASSWORD } else { $cfg.GTMOS_OWNER_PASSWORD }
$body = @{ email = $cfg.GTMOS_OWNER_EMAIL; password = $pw } | ConvertTo-Json
$r = Invoke-WebRequest -Method Post -Uri "http://localhost:3001/api/auth/sign-in/email" -ContentType "application/json" -Headers @{ origin = "http://localhost:3000" } -Body $body -UseBasicParsing
$env:GTMOS_API_URL = "http://localhost:3001"
$env:GTMOS_TOKEN = $r.Headers["set-auth-token"]
$env:GTMOS_ORG = $cfg.ORGANIZATION_ID
```

```bash
# bash, from the instance folder
set -a; . ./.env; set +a
export GTMOS_API_URL=http://localhost:3001 GTMOS_ORG=$ORGANIZATION_ID
export GTMOS_TOKEN=$(curl -s -D - -o /dev/null -X POST "$GTMOS_API_URL/api/auth/sign-in/email" \
  -H 'content-type: application/json' -H 'origin: http://localhost:3000' \
  -d "{\"email\":\"$GTMOS_OWNER_EMAIL\",\"password\":\"$GTMOS_OWNER_PASSWORD\"}" | awk 'tolower($1)=="set-auth-token:"{print $2}' | tr -d '\r')
```

Shorter: `gtm login --email <owner email>` signs in and prints the `GTMOS_TOKEN` line, and
`gtm login --instance <dir>` reads the stored owner password without printing it. For a long-lived credential,
mint an organization API key with `apikey.create` (it is shown once). A `gtm_...` key is accepted as
`Authorization: Bearer gtm_...` or as `x-api-key`. For a coding agent, mint an [agent key](#ch04) instead.

## Connecting your tools {#ch10}

### Where credentials come from

The broker resolves credentials in this order:

1. **A per-organization connection** (bring your own key), on **Integrations** (`/org/<orgId>/integrations`): the
   Agents tab for model keys, the Apps tab for apps and senders, and the Other tab for MCP servers, LinkedIn sending
   and the looot key. The old Connections page address still redirects there, for old bookmarks. The secret is
   sealed with the organization's envelope key and never shown again. The console's provider list is `anthropic`,
   `gemini`, `openai`, `looot`, `resend`, `composio`, `google_ads`, `meta_ads`, `gsc` and `hubspot`. Google and
   Microsoft *accounts* (OAuth, refreshable) connect on **Settings > Connected accounts** instead (see
   [Notes per tool](#notes-per-tool)). Other providers connect from the CLI
   (`gtm connect <provider> --mode <mode> --secret <your key>`) or through the operation `connections.create`.
2. **An instance key** in the instance `.env`, which applies to every organization on the instance. The console shows
   these as "instance key" with a "Use own key" action.

A key saved in the console works at once for the capability broker, the signal scan, enrichment and the worker, with
no restart. `connections.test` says which key a real call uses, and `instance.readiness` (CLI `gtm doctor`) lists
where each credential comes from (console connection, instance `.env`, or missing). After you change a key in the `.env`, [restart](#restart) and run
`gtm doctor`.

### A model subscription instead of an API key {#subscription-runner}

The built-in agents (insights, the setup assistant, chat, the agent loop) can run on a model subscription a person
already pays for, with no API key:

1. An owner or admin turns it on at **Integrations > Agents > Use a subscription (no API key)** after reading a plain
   notice, and creates a runner key. It holds only the `model.runner` scope, so it can pass model requests and
   nothing else. Only a signed-in owner or admin can create it; an agent never can.
2. On a computer where Claude Code or Codex is signed in, run `gtm runner login`, then `gtm runner run`.
   `gtm runner doctor` checks the setup and prints how to keep the runner running as a service.
3. "Check it now" on the card (operation `model.runner.verify`) sends one small test request through the runner. The
   status says verified only while a check passed in the last 6 hours and a runner is online.

A `cli_runner` model backend queues each call, and the runner answers it with the vendor CLI: no shell, an empty
temporary folder, a scrubbed environment, and every CLI tool, hook, MCP server and slash command off. The answer is
booked at 0 USD with the cost source `subscription`, and run caps (tasks per 24 hours, tasks at once) replace USD
caps. An API key for a kind of work still wins, unless the owner picks "Subscription first". See
[Run built-in agents on your model subscription](https://ay-automate.github.io/gtmos-releases/operate/subscription-runner.html) for the full setup.

> [!LIMITS] Known limits in 0.3.2 (2026-11-30)
> - The runner uses one machine's CLI sign-in. If that machine is off, asleep or signed out, calls fail with "no runner seen".
> - The vendor's rate limits and terms on automated use apply to you.
> - Text only: a call with images needs an API key.
> - A residency or zero-data-retention rule in your compliance profile refuses the runner.
> - There is no per-token cost in GTM OS; your plan bills you.

### Tools and their keys

| Tool | What it powers | Instance `.env` keys | Per-organization connection |
|---|---|---|---|
| **Anthropic** | Qualification explanations, drafting, AI chat, agents | `ANTHROPIC_API_KEY` | `anthropic` |
| **OpenAI** | Embeddings (semantic search) and generation | `OPENAI_API_KEY` | `openai` |
| **Gemini** | Generation, selectable per task class | `GEMINI_API_KEY` (in the generated `.env`) | `gemini` |
| **looot** | Enrichment, list building, intent, research (about 80 providers, one prepaid account) | `LOOOT_TOKEN`, optional `LOOOT_MAX_COST_USD` | `looot` |
| **Resend** | Outreach and transactional email | `RESEND_API_KEY`, `RESEND_FROM_ADDRESS` (a sender on a domain verified in Resend) | `resend` |
| **Unipile** | LinkedIn profile and inbox reads, connection requests, messages | `UNIPILE_API_KEY`, `UNIPILE_DSN` (your Unipile API base, for example `https://apiN.unipile.com:PORT`) | none in the console; keep it in `.env` |
| **Google Search Console** | SEO and GEO search analytics, sitemap submit | `GSC_SITE_URL` (required); `GSC_ACCESS_TOKEN` only as a short-lived fallback | **Settings > Connected accounts** (Google, Search Console), or a `gsc` token connection |
| **GA4** | Search engine analytics | `GA4_PROPERTY_ID`; `GA4_ACCESS_TOKEN` only as a fallback | **Settings > Connected accounts** (Google, GA4) |
| **Gmail and Google Calendar** | CRM auto-logging of emails and meetings (`autolog.start`) | none | `gtm connect gmail`, `gtm connect google_calendar` (a Google OAuth access token) |
| **Google and Microsoft sign-in** | "Sign in with Google" and "Sign in with Microsoft" | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`; `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID` | none |
| **Slack** | Workspace connect, channels, member matching, agent posts, slash commands (see [Slack](#slack)) | `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET`, `SLACK_SIGNING_SECRET` | created by the Slack connect flow on **Settings > Slack** |
| **Cal.com** | Booking webhooks as discovery-call signals | none | `cal_com` (the webhook signing secret); webhook URL `<api>/webhooks/cal-com/<orgId>` |
| **HubSpot** | CRM read and sync | `HUBSPOT_ACCESS_TOKEN` | `hubspot` |
| **Salesforce** | CRM read and sync | `SALESFORCE_ACCESS_TOKEN` | through the API or CLI (credential and instance URL) |
| **Google Ads and Meta Ads** | Performance Ads pacing and changes | `GOOGLE_ADS_ACCESS_TOKEN`, `GOOGLE_ADS_CUSTOMER_ID`, `GOOGLE_ADS_DEVELOPER_TOKEN`; `META_ADS_ACCESS_TOKEN` | `google_ads`, `meta_ads` |
| **Composio** | CRM and tool execution through Composio | `COMPOSIO_API_KEY`, `COMPOSIO_WEBHOOK_SECRET` | `composio` |

### Slack: native install or connected app {#slack}

Slack reaches GTM OS in two ways, and they do not do the same things.

- **The native install** is the GTM OS Slack app, connected on **Settings > Slack**. The instance needs
  `SLACK_CLIENT_ID` and `SLACK_CLIENT_SECRET` (without them the Connect Slack button stays off), and
  `SLACK_SIGNING_SECRET` for anything Slack sends back (buttons and the `/gtm` command). It does everything below.
- **Slack as a connected app** (Integrations > Apps) only posts alerts and notifications. When an organization has no
  native install, `channel.deliver` posts through it, without buttons: an approval card links to the console instead.

| Slack feature | Native install | Connected app |
|---|---|---|
| Alerts and notifications in a channel (approval notices, monitor alerts, digests) | yes | yes, without buttons |
| Approve or reject from the message (buttons) | yes, needs `SLACK_SIGNING_SECRET` | no, links to the console |
| The `/gtm` slash command | yes, needs `SLACK_SIGNING_SECRET` | no |
| List, join and create channels (`slack.channels.*`) | yes | no |
| Match members to Slack people (`slack.people.*`) | yes | no |
| Agent posts (`slack.message.send`, and the agent [Post to Slack step](#post-to-slack)) | yes | no |

`slack.status` returns the same list as `capabilities` (each with `nativeOnly`, `nativeReady` and `viaApp`), plus
`nativeAppConfigured` and `signingSecretConfigured` (presence only; values are never read out). Settings > Slack
shows it.

### Notes per tool {#notes-per-tool}

- **Google OAuth client.** One Google Cloud OAuth 2.0 *Web application* client serves both "Sign in with Google" and
  the per-user Google connections. Authorized redirect URI: `${PUBLIC_API_URL}/api/auth/callback/google` (locally
  `http://localhost:3001/api/auth/callback/google`). Put its id and secret in `GOOGLE_CLIENT_ID` and
  `GOOGLE_CLIENT_SECRET`. In the same Google Cloud project, enable the **Google Search Console API** and the **Google
  Analytics Data API**. On the OAuth consent screen, add the scopes
  `https://www.googleapis.com/auth/webmasters.readonly` and `https://www.googleapis.com/auth/analytics.readonly`.
  While the app is in *Testing* mode, add every Google account you will connect as a **test user**. The instance
  also needs `GTMOS_MASTER_KEY` (generated by `gtm up`; it seals the tokens) and `GTMOS_LIVE=true`.
- **Connecting Google (Search Console, GA4).** Open **Settings > Connected accounts**
  (`/org/<orgId>/connected-accounts`), tick **Search Console** (and **Google Analytics (GA4)** if you use it), click
  **Connect Google** and consent. Then click **Use for org** on the account row. This step is required: background
  jobs and agents read Search Console and GA4 through the account marked as the organization default, so nothing
  reads Search Console until an admin marks one. The Google account may use a different email from your GTM OS
  login. Tokens are refreshed automatically.
- **Search Console property.** `GSC_SITE_URL` must match the property exactly: `sc-domain:example.com` for a domain
  property, or `https://www.example.com/` for a URL-prefix property. For GA4, set `GA4_PROPERTY_ID`. A raw
  `GSC_ACCESS_TOKEN` or `GA4_ACCESS_TOKEN` still works as a fallback but expires after about an hour.
- **Microsoft.** An Entra ID app registration with the Web redirect URI
  `<PUBLIC_API_URL>/api/auth/callback/microsoft` enables Microsoft sign-in, and **Connect Microsoft** on **Settings >
  Connected accounts** connects an Outlook mailbox and calendar. Outreach email still sends through Resend (the
  instance `RESEND_*` keys), not through the connected Google or Microsoft mailbox. Sending from the connected mailbox
  is planned, not shipped.
- **Slack.** Create a Slack app, set its OAuth redirect URL to `<PUBLIC_API_URL>/api/auth/oauth2/callback/slack`, put
  the three keys in `.env`, restart, then connect on **Settings > Slack**.
- **Resend.** Verify the sending domain in the Resend dashboard (DNS records) before you send. `RESEND_FROM_ADDRESS`
  must be an address on that verified domain.
- **Unipile.** LinkedIn sends are high-risk and off by default. Each send is an approval-gated effect, and an owner
  must accept the high-risk capability once (`broker.accept_high_risk`, audited). Keep your Unipile LinkedIn account
  id at hand: every Unipile call takes it as input. A LinkedIn lane sends from a *seat*: that account id, from the
  lane's `linkedin.seat`, else the Unipile card's default account. Each seat has daily and weekly caps for
  connection requests and for messages, which ramp up over a 4-week warm-up. A send over a cap is held until the cap
  resets. Point a Unipile webhook (`new_relation`, plus `message_received`) at
  `<PUBLIC_API_URL>/webhooks/unipile/<org id>` with the header `x-gtmos-webhook-secret`. Its value is the
  organization's own secret, which owners see in Outreach, Sending lanes (derived from `UNIPILE_WEBHOOK_SECRET`, or
  the connection's `webhookSecret`). Acceptances and replies then arrive at once. Without it, the hourly poll catches
  them. The [0.2.5 release notes](https://ay-automate.github.io/gtmos-releases/release-0.2.5.html) cover the LinkedIn changes.
- **looot.** Each capability call becomes a looot *job* with a cost cap (`LOOOT_MAX_COST_USD`) plus the organization
  budget. The receipt is written as `looot:<capability>:<runId>` provenance on every field it fills.
- **Model routing.** With no policy, a live call routes to the first configured provider in the order Anthropic
  (`claude-sonnet-5-5`), OpenAI (`gpt-4o`), Gemini (`gemini-3.8-flash`). The others become failovers. With only
  Anthropic and Gemini keys set, that is `claude-sonnet-5-5` with `gemini-3.8-flash` as failover. Override a
  provider's default model with `GTMOS_DEFAULT_MODEL_<PROVIDER>` (for example `GTMOS_DEFAULT_MODEL_ANTHROPIC`), or
  publish a `definition.model_policy` to pin a provider and model per task class. Embeddings come from OpenAI, then
  Gemini, then OpenRouter (`openai/text-embedding-3-small`). With none of those keys, semantic search is not
  configured.

## Check readiness: gtm doctor {#gtm-doctor}

```bash
gtm doctor                         # every row
gtm doctor --status not_configured # only what still needs a key
gtm doctor --json                  # machine-readable
gtm doctor --strict                # exit 1 if anything is not live (a go-live gate)
```

Each row reads `live`, `fixture` (demo floor) or `not configured` (live mode), with the variable or connection to
set. Work down the `not configured` list until every tool you intend to use is `live`. Rows for tools you do not use
(for example ads on an instance with no ad accounts) stay `not configured`, and operations that need them fail with
`NOT_CONFIGURED` instead of faking results. Readiness says "live" only when a real call can run.

## Applying a blueprint {#ch07}

There are three ways, and all produce a **proposed** change that is approved in Approvals (by you when solo, by a
second person in a team):

```bash
# at install time
gtm setup ./gtm_example --org "Example Co" --email you@example.com --blueprint enterprise-abm

# later, on an existing instance: re-run setup with --blueprint (idempotent; it only seeds)
gtm setup ./gtm_example --blueprint enterprise-abm

# config as code, from a blueprint file
gtm plan --org <orgId> --env dev --from <path to blueprint.yaml>
gtm apply --org <orgId> --env dev --from <path to blueprint.yaml>
```

The same apply is the operation `blueprint.apply` (`{"id":"<blueprint id>","env":"dev"}`, M class). It validates the
catalog blueprint, drafts the config ChangeSet and proposes `config.apply` for approval.
`gtm onboard ... --blueprint <id or file>` seeds a new organization the same way. **CRM > Blueprints** shows what
each blueprint sets up, the engines it drives and the connectors it needs, and Setup (`/org/<orgId>/onboarding`)
applies the generic motions.

A blueprint seeds configuration only. Before its lanes send, an operator still verifies the sending domain in Resend,
connects the accounts it reads (Search Console, Unipile), and activates each lane with
`gtm lane activate <laneKey> --env <envId>` (the environment id comes from the `env.list` operation). A different
person approves each activation. Each blueprint file's header comments list these steps.

Then approve and execute the change in **Approvals**, and sign and promote its definitions as described in
[Definitions as code](#ch05). Check what an organization derives from with `gtm blueprint upstream --org <orgId>`.
Preview an upgrade with `gtm blueprint upgrade <id> --to <new.yaml> --org <orgId> --env dev --dry-run`.

Blueprints are general templates. Apply the closest one, then change the definitions you need (ICP criteria, weights,
thresholds, lane caps, brand voice) through the same config path, never by hand. Creating a motion from a template
keeps your signed values and lists what it kept; replacing one is an explicit opt-in (`overwrite`).

## The CRM, day to day {#crm}

| Task | Console | Operations |
|---|---|---|
| Import companies, then contacts, from CSV | **CRM > Import**, Companies, Contacts | `canon.import` (`mode: "preview"`, then `"commit"`; up to 1,000 rows per call) |
| Create or edit a record | record detail | `canon.edit`, `canon.edit_many` |
| Archive, restore, purge | record detail or list | `canon.archive`, `canon.restore`, `canon.purge` |
| Custom fields | **Settings > Custom fields**, inline on records | `field.create`, `field.update`, `field.reorder`, `field.coverage`, `field.backfill` |
| Pipelines and stages | Deals | `pipeline.create`, `pipeline.stage.create`, `pipeline.stage.reorder` |
| Work deals | Deals board and detail | `deal.move_stage`, `deal.close` (`won`, `lost` with a reason, or `cancelled`), `deal.reopen` |
| Timeline | record detail | `activity.list`, `activity.log`, `activity.update`, `activity.delete` |
| Tasks | **CRM > Tasks** | `task.create`, `task.list`, `task.update`, `task.delete` |
| Saved views | Companies, Contacts and Deals lists | `records.list`, `records.facets`, `view.create`, `view.update`, `view.delete` |
| Primary contact | company page (a Change control) | `account.relationship` returns `primaryContact` |
| Email thread and meeting detail | "View thread" and "View meeting" on a timeline row | `email.thread.get`, `meeting.get` |
| Sales dashboard | **Mission Control** | `crm.dashboard` (`scope: "me"` or `"everyone"`) |
| AI chat | **CRM > AI chat** or a record | `chat.conversation.create`, `chat.message.send`; proposed writes need approval |
| Currency | **Settings > CRM settings** | `crm.settings.set`, `fx.rates.set`, `fx.rates.refresh` |
| Slack | **Settings > Slack** | `slack.status`, `slack.channels.list`, `slack.channels.join`, `slack.people.match` |
| Website tracking | **Settings > Website tracking** | `tracking.site.create`, `tracking.site.get` (the snippet), `tracking.site.update`, `tracking.site.rotate_key`, `tracking.verify`, `tracking.activity`, `tracking.sources` |
| Who may sign in | **Settings > Security** (owners and admins; a person, never an agent) | `auth.allowlist.get`, `auth.allowlist.set`, `sso.list`, `sso.create`, `sso.delete` |
| Auto-log email and meetings | the Auto-log card on company and contact pages, or operations | `autolog.start` (needs the `gmail` or `google_calendar` connections) |

### Website tracking

Website tracking loads `<PUBLIC_API_URL>/t/crm.js?site=<siteKey>` on your site and posts to
`<PUBLIC_API_URL>/t/collect`, so the visitor's browser must reach your API. The snippet is built from
`PUBLIC_API_URL` (the public address in the instance `.env`; in single-origin mode, your one public address). When the
only address known is internal (the `api` service name, `localhost` or a private IP), `tracking.site.get` returns
`snippet.ready: false`, empty `html` and `gtm`, and a `snippet.instruction` that says what to set: put the public
https address of the API in `PUBLIC_API_URL`, run `gtm up`, and read the snippet again. Only the domains you allow on
the site are accepted.

The **Website tracking** page sets tracking up, shows the install snippet, checks that a page has it, pauses it,
replaces the site key, changes the privacy settings and shows traffic sources over 7, 30 or 90 days.

### Rules for every record read and write {#record-rules}

- **Canon only on `records.*`.** `records.list`, `records.aggregate` and `records.facets` work on canon typed objects.
  Any other kind answers `VALIDATION_FAILED` ("not a canon typed object") instead of a database error. That includes
  the catalog kind `gtm.lane`, which shares its name with the runtime `lane` table and has a different shape. The
  console reads that answer as "this kind has no total".
- **Unknown input keys are refused.** An operation input with a key the operation does not declare fails with
  `VALIDATION_FAILED`, and nothing runs. Read the inputs with `gtm_describe`.
- **Lone surrogates are refused.** An operation input that carries an unpaired UTF-16 half of an emoji (for example
  `"a\ud800b"`) in any string value or key is refused up front with a coded `VALIDATION_FAILED` that names where it
  is, instead of failing later with a database error. Well-formed text, emoji included, is unchanged.
- **Record visibility.** A record link is shown only to a viewer who may see the record it points at. For example,
  `account.relationship` returns `primaryContact` as `null` when none is set, when the person left the company, or
  when the viewer cannot see them. A record the viewer may not see is left out or shown as `null`, never named in an
  error.
- **Facet counts cover the whole search.** The Companies and Contacts filter menus count how many records hold each
  value across everything that matches the search, not only the rows loaded so far.

> [!CHANGED] From 0.3.2
> The three refusals above are new in 0.3.2. On 0.3.1, an unknown input key was ignored, and a lone surrogate or a
> non canon kind on `records.*` failed later with a database error.

## The engines, one by one {#ch09}

The engines are described here in the order the console lists them. Signals, Qualification and Outreach draft
quality also have pages of their own: [Signals](https://ay-automate.github.io/gtmos-releases/engines/signals.html), [Qualification](https://ay-automate.github.io/gtmos-releases/engines/qualification.html)
and [Outreach draft quality](https://ay-automate.github.io/gtmos-releases/engines/outreach-draft-quality.html).

### Signals

`signals.record` writes a first-party signal (a demo request, a pricing-page visit). `signals.ingest_intent` pulls
third-party intent. `signals.score` and `signals.surge_report` rank accounts by blended intent, and
`signals.retract_signals` undoes bad data. Website tracking and Cal.com bookings feed signals, and looot's
`intent.topic_surge`, `research.news` and `research.jobs` add outside intent.

Signals is its own engine in the console (**Engines > Signals**, first in the list), with two tabs:

- **Review** is the queue of signals waiting for a person to verify or dispute, with four numbers (waiting for review,
  new in 7 days, verified share, oldest waiting) and one next step. Verifying or disputing stays a person's decision.
- **Evidence** lists every signal grouped by account or person, with its signal strength and "Unknown", never 0, when
  that cannot be read. Signal strength is how much recent evidence there is. It drives alerts and enrolment, and it
  is not the qualification score.

The verification gate and the LinkedIn engagers source are in the dock's Settings. Signals has no Dry or Live mode.
Unverified signals never reach sellers, outreach or scores; `signals.feed` and `signals.review_queue` list them for
the verifier. A strong signal does not enrol or alert for an account whose qualification is `not_qualified` or that
has a fired disqualifier, and within one signal kind the strength is capped at that kind's own weight.

The daily scan takes the least recently scanned accounts first, skips accounts scanned in the last 7 days
(`freshnessDays`; 0 turns it off) and reports "x of N accounts scanned". An owner or admin can raise `maxAccounts`
for one run with `signals.scan_now`.

**Record a signal by hand.** The Signals page has a "Record a signal" button. It calls `signals.record`, the same
operation the CLI and MCP use. Pick the company and the kind, say in a sentence what happened, give the day it
happened and, if you have one, the source link. The signal is saved unverified and arrives in Review. The form says,
from your verification gate, whether it counts toward Hot or Warm before someone verifies it (it does not under
Strict). Recording the same signal twice adds nothing.

**One date rule for every signal.** An `occurredAt` or `observedAt` that is not a real date, is before 1990-01-01 or
is more than 24 hours ahead is refused at every ingest path, not only `signals.record`. A booked call's start time is
exempt from the future check. A webform timestamp that fails the rule is dropped, and the signal counts from the
receipt time. A bad date cell in a source sync is one invalid row, not a failed sync. Signals already stored are not
changed.

**A status on `signals.record` is a review.** A person who records a signal with a status is reviewing it: the row is
written unverified, then the review runs through the same write path as `signals.verify`, with the review history,
the verifier and time stamped by the server, and the verification-changed event. `disputed` needs a `reviewNote`.
`retracted` is refused (use `signals.retract_signals`). Agents and service principals can only record unverified. The
result gains `reviewed` when a status was applied. See [Signals](https://ay-automate.github.io/gtmos-releases/engines/signals.html).

> [!CHANGED] From 0.3.2
> Signals is its own engine with Review and Evidence tabs. Before, signals lived under the CRM (the Hot list).
> Unverified signals are now listed for the verifier, agents included, and the date rule applies at every ingest
> path.

### Qualification

The engine page is **Engines > Qualification**. Qualification is a display name: the engine key `score`, the
`score.*` operations and the routes did not change. The page has two tabs:

- **Today** shows the shared KPI strip (hot accounts, worked today, untouched for 30 days, whether a top score wins),
  one next-step banner, and the ranked accounts beside the "Why this score" panel.
- **Model and results** has four sub-tabs: Numbers, Learning, Approvals and actions, and Plays.

Pick an account and run it, or call `score.score_account`. The verdict lists its evidence (firmographics, signals,
committee coverage). **Why this score** shows the full calculation: every criterion with the account's value, its
sub-score, weight and points, the sum, the band thresholds and the model that signed it. A criterion with no data says
"No data", never a silent 0. `score.explain_qualification` adds the bounded LLM explanation (it needs a model
provider). `score.rescan_organization` rescores every scored account. The company page reads the stored
qualification; run a rescore to refresh it.

Only accounts whose relationship is **prospect** or **customer** are scored. An account marked **other** (a vendor, a
mailbox sender, your own company), **partner** or **former customer** stays in the CRM but is not scored, tiered,
ranked, queued or counted, and the Qualification page says how many are left out. Mark it prospect again and it is
scored again; its earlier scores are never deleted. A contact is scored when any of its current companies is scored
(or it has none).

Signal windows age a signal from when the event happened, not from when it was recorded. Blueprints seed the committee
model and the scoring weights. Change them as config ([Definitions as code](#ch05)), not by hand. See
[Qualification](https://ay-automate.github.io/gtmos-releases/engines/qualification.html).

#### HubSpot import: who becomes a prospect

`crm.sync_preview` (read-only, owner or admin) reads the CRM of record before the first sync and says which companies
and people would be created or merged into existing accounts (by domain or name), and how many would be prospect,
customer, neutral or your own company. It writes nothing.

- A new company is a `prospect` only with evidence (a deal association, a lifecycle stage past lead, a lead a person
  created, or an assigned owner), a `customer` for a customer lifecycle stage, and `other` otherwise.
- Known vendors and notification or newsletter sender subdomains never become a prospect on an owner alone. Your own
  company (its website domain or name) is created as `other` and marked `custom.ownCompany`.
- The reason is kept as `custom.relationshipBasis`. Existing accounts are never changed.
- A contact's job title lands on its current employment and as `custom.job_title`. HubSpot Lead Status is kept as
  `custom.leadStatus`, and the HubSpot owner id as `custom.externalOwner` (never turned into a GTM OS person).

The Companies list shows "Not scored", with the relationship in plain words, for accounts Qualification leaves out,
and `records.list` on companies returns that state per row (`scoring`).

> [!CHANGED] From 0.3.2
> The Score engine is shown as Qualification, and only prospects and customers are scored. The first rescan after the
> update re-scores every scored account once, and scores and disqualifiers can move because signals now age from the
> event date. Some generated text (operation descriptions such as `score.kpis`, skills text and the Score app label)
> still says "Score engine".

### Outreach

Build a sequence (`sequence.create`, `sequence.enroll`). Drafts come from `outreach.draft_personalized_message`, using
brand voice and the record's context. Every send (`outreach.send_message`: email through Resend, LinkedIn through
Unipile) is an **E** class proposal: it appears in **Approvals** and a different human approves it. Before proposing,
the engine checks suppression, consent, unsubscribes and bounces, and the Unipile first-degree snapshot stops
connection requests to people you already know. `outreach.undo_send_message` records an undo where the channel allows
it. Replies come back through `sequence.replies`. A lane must be active (`gtm lane activate`) before a play may send
on its own within its envelope.

The page has two tabs. **Today** shows five numbers, one next step and the lanes of a working day: sends that may have
gone out, steps due, new verified signals, Approve, and replies. **Results** has the sub-tabs Overview, Replies and
lanes, Sequences, Deliverability, and What is working. Sequences open in a drawer on the Outreach page, and the old
Sequences address redirects there.

- **Propose now** on a due step drafts that step now and, where the sequence sends through a lane, proposes it for
  approval. It never sends: every send gate still runs, a person still approves, and Dry Mode still holds it.
- **Skip** and **Snooze** on a due step (owners and admins, human only): `sequence.step.skip` moves the contact to the
  next step, and `sequence.step.snooze` moves the due time out by 1 to 14 days. Neither drafts, proposes or sends.
- **The Log lane** records a call, a LinkedIn message sent by hand, an email, a meeting or a note against a contact.
  It writes to the contact's timeline and sends nothing.
- **Draft from signal**: a verified signal can start a draft in an active sequence, only if the enrolment checks
  pass. Nothing is sent until a person approves.
- Held drafts can be read in full and edited (`outreach.edit_draft`). Saving keeps a draft held.

#### Draft quality and hygiene

Every draft (a drafter's, a sequence step's or one written by hand) is linted when it is written and again when its
send is proposed. These are refused with a named reason: placeholder text, unfilled merge tokens, a greeting that names
someone else, an outcome promise, a generic hook, a claim about the recipient's Google position with no finding
attached, and a second open draft for the same person, sequence and channel. Length, subject, asks, links and tone are
advice only.

- `outreach.lint_drafts` (read-only, any member with the operate scope) re-runs the lint over every open draft you may
  see and adds whole-queue checks (duplicate person, empty body, recipient archived or without an address). The
  held-drafts list shows a "Needs a fix" badge, and the Approve lane groups flagged drafts by problem.
- Owners and admins can discard selected flagged drafts together, with a required reason of at most 500 characters.
  Each goes through `actions.undo`, so it is audited and nothing is sent.
- With no AI model, a personalised draft is refused (`CAPABILITY_NOT_CONFIGURED`) instead of being built from the
  play's goal text.
- A brand voice can require lines (`definition.brand_voice` `requiredLines`, for example a sender identity line or an
  unsubscribe line, per channel), and a draft without them is blocked at send.
- A multilingual market no longer defaults to its first language. The company's website language decides; otherwise
  the draft carries no language and says which languages the market has.

See [Outreach draft quality](https://ay-automate.github.io/gtmos-releases/engines/outreach-draft-quality.html) for the rubric and the reason codes.

> [!LIMITS] Known limits in 0.3.2 (2026-11-30)
> - Draft quality is a best-effort lint. It will miss rephrasings, other languages and facts that are simply wrong. Every send still needs a person, and Dry Mode and the send gates still run.

#### Proof and customer language

**Settings > Proof library** holds what copy is allowed to claim: case studies, metrics, testimonials and logos, each
with a permission (public: the customer may be named; anonymized: the result only; internal only: never in copy) and
an optional expiry. Upload a document or paste text (`proof.extract_from_document`): your model proposes claims, each
quoted word for word from the text, and anything it cannot quote is dropped. With no model configured, you add the
claims yourself.

A proof backs nothing until someone proposes activation (`proof.propose_activation`, human only) and a different
person approves it in **Approvals**. From then on, a draft that claims a result must match an active claim with the
same numbers (40% never backs 4x), and a named customer needs public proof; otherwise the draft is blocked. Legacy
`approved_claim` evidence still counts.

The **Customer language** tab lists your customers' own words found in calls, classified replies and won-deal notes
(`voice.customer_language.mine`), each linked to where it was said. Approved phrases and active proof ground
`outreach.draft_personalized_message`, which returns the `citations` it used.

#### The claims check

Every factual claim in outbound content (a stat, a result, a named customer, an outcome without a number such as "cut
onboarding time in half" or "doubled pipeline") is checked against the active proof when the action is proposed, and
again right before it runs. This covers outreach messages on every channel (email, LinkedIn, sequence steps), SEO page
publishes and meeting invites.

- A claim is **backed** when an active proof states the same result with the same numbers (and, for a named customer,
  the proof is public).
- It is **close** when a proof has the same numbers and direction but only part of the wording.
- It has **no proof** otherwise.

**Settings > Proof library > Claims check** (`policy.claims.get`, `policy.claims.set`, human only) chooses what
happens to a claim without exact proof. In **block** mode (the default) the proposal is refused, with the claim named.
In **route to the approver** mode the proposal is created, the approval's **Claims** panel shows each claim with its
verdict and a link to its proof, and the approver acknowledges each flagged claim (`runtime.acknowledge_claim`) before
Approve works. The proposer cannot acknowledge, and no policy or envelope can auto-approve it. If a proof is archived
or expires between approval and sending, the send fails with the reason. The Proof library shows where each claim was
used (`proof.usage`).

#### Importing a customer's proof

Proof lives in the customer's own organization.

1. Upload the case study, metrics sheet or testimonial in **Settings > Proof library > Add proof**, or call
   `proof.extract_from_document` with the file (or `text`). The model proposes claims, each quoted word for word, and
   anything it cannot quote is dropped. For hand-entered proof, use `proof.create` with the text and its claims; each
   excerpt must appear in the text and hold the claim's numbers.
2. Set the permission (public only if the customer may be named) and the expiry. Ask the customer for both; never
   guess.
3. Review the claims (`proof.update`). Then a person proposes activation (`proof.propose_activation`), and a different
   person approves and executes the `proof.activate` approval. Only then do the claims back copy. Check the result
   with `policy.claims.get` and a test draft.

#### Signal plays, tiers, reply next actions and deliverability

- **Signal plays.** The outbound, full-gtm, sales-led and ABM blueprints ship three plays
  (`signal-funding-to-sequence`, `signal-hiring-to-sequence`, `signal-intent-to-sequence`) and a step plan
  `definition.sequence` `signal_follow_up`. A funding, hiring or intent signal starts its play (never on a bulk import
  or CRM sync; a signal held by the verification gate waits for a person), and the play runs `outreach.signal_enroll`.
  That operation enrols ONE person (the signal's contact, else the account's primary or best-scored contact with an
  email) in the active, lane-bound sequence that follows the signed `signal_follow_up`. It skips customers, people in
  another active sequence, anyone who replied in the last 90 days, and anything past `dailyCap` (25) signal
  enrolments a day. Each skip comes back with its reason. The member carries `custom.triggeredBy` (signal, play). The
  cadence drafts step 1 and proposes it, and nothing is sent until a different person approves. To turn it on: sign
  `signal_follow_up`, run `sequence.create` with `stepsKey: signal_follow_up` on your lane, activate it, and set
  `signals.reaction` `enrol: false` so the play is the one path that enrols.
- **Tiered personalisation.** `outreach.draft_personalized_message` takes `tier`:
  - `1:1` uses the stored research briefs, the signals, the context and 3 proofs, in one full model call;
  - `1:few` writes a segment angle with 1 proof and 2 customer phrases, in one short model call;
  - `1:many` renders a `template` with merge fields, with no model call and no spend.

  The default, `auto`, takes the account's ABM tier (account custom field `abmTier` or `tier`), else its score band
  (hot is 1:1, warm is 1:few, cool or cold is 1:many), else 1:1. A step-plan brief step sets `personalisation`. The
  result's `tier` says which tier ran and why. Drafts stamp `custom.citations` and `custom.proofIds`, which feed "What
  is working", By proof.
- **Reply next actions.** A confidently labeled reply PROPOSES its next action as an `outreach.reply_next_action`
  approval:
  - interested (any positive label except referral): a task for the owner to book the meeting;
  - not now: re-open the person's sequence membership after the label's `followUpDays`, if they have not replied since
    and are not suppressed;
  - wrong person or referral: create the referred contact (identity-resolved) and a task for the owner to reach out;
  - unsubscribe or bounce: nothing, because the suppression already ran.

  **CRM > Conversations**, Replies, shows the proposal and its state. `replies.next_actions` reads it, and
  `replies.next_action` asks again.
- **Deliverability.** The delivery reports (DSN and NDR) that land in a synced Gmail or Outlook sending mailbox are
  read as bounces, and so are the Gmail inbound poll's (a report is never ingested as a reply). A hard bounce (5.1.x,
  or "the address does not exist") suppresses the address and excludes it from every sequence. A soft bounce (a full
  mailbox, a policy block, a transient failure) counts toward the rate only. Every bounce re-checks the lane's
  auto-pause threshold. A wrong hard bounce is reversed with `outreach.bounce_undo` (human only; a different person
  approves): the suppression it wrote ends, and the memberships it excluded go back to paused. Resend opens and clicks
  are recorded only for recipients with a granted, consent-based email consent (purpose `tracking` or every purpose).
  Resend's tracking is a domain setting that embeds the pixel for EVERY recipient, so turn it on only for a sending
  domain whose recipients have all consented, never on a cold lane.
- **Where to look.** `outreach.deliverability` and the Deliverability results list each mailbox and lane.
  `outreach.kpis` `funnel` runs sent, delivered, opened, replied, positive and meeting, per channel and per sequence.
  Opens are always flagged unreliable, because mail privacy features load the tracking pixel without a person opening
  the message. Rates stay null under 20 sends.

### Performance Ads

On **Engines > Performance Ads**: `perf_ads.sync_performance`, `perf_ads.scan_campaign`,
`perf_ads.get_pacing_recommendation`, then `perf_ads.update_campaign` (approval-gated). It needs Google Ads or Meta
credentials. **Today** shows the budget and status changes waiting on a decision and your campaigns with real CAC
against target. **Results** has the economics, per platform, and the allocator.

Set a target in `definition.unit_economics` (`targetCac`, or `targetRoas`, or `maxPaybackMonths` with `grossMargin`
and `monthlyRevenuePerCustomer`) and pacing steers on real CAC (`perf_ads.kpis` per campaign). The nightly allocator
(`perf_ads.reallocate`; preview with `perf_ads.reallocation_plan`, history in `perf_ads.allocator_runs`) proposes
bounded, budget-neutral moves: at most 20% per campaign, one approval per move. Tag each ad's `utm_campaign` with its
campaign id or exact name so paid visits credit their campaign.

The first-order-profit gate uses the blueprint's unit economics. The spend-ceiling rule still needs an aMER curve and
stays deferred.

### SEO & GEO

On **Engines > SEO & GEO**: `seo_geo.create_tracked_page` for each important URL, `seo_geo.run_audit` (the crawl
audit works without keys; Search Console data needs `gsc`), `seo_geo.get_recommendation` for the proposed change,
`seo_geo.publish_content_change` (an **E** effect, approval-gated) and `seo_geo.undo_content_change`.
`seo_geo.get_readiness_view` summarizes what is ready.

The page has two tabs, **Today** and **Results**. Today shows five numbers (organic clicks from Search Console with the
change since the previous run, AI citation share, pages tracked with how many are live and indexed, open fixes,
organic and AI pipeline), one next step, and one queue with Fix, Publish and Refresh chips. A number that could not be
measured is a dash with its reason, never 0. Results has four sub-tabs: Search Console, Pages and audits, GEO prompts
and citations, and Content factory. The open sub-tab is in the address (`?tab=results&group=`), remembered per person
and shareable. Old engine addresses (`/seo-geo?tab=...` and the Pages, Fix queue, Publish queue, Refresh calendar and
Keywords routes) redirect to where their content now lives.

A Search Console finding is stored as an SEO & GEO recommendation, there is one audit recommendation per page, and a
recommendation is re-measured from its own source. Two spellings of the same page address (trailing slash, www,
scheme, fragment) are one finding.

> [!CHANGED] From 0.3.2
> SEO & GEO opens on Today and Results. Existing findings are re-measured with a 14-day grace period, and old tab
> addresses redirect.

### Enrichment

`enrichment.enrich_accounts` and `enrichment.enrich_contacts` fill gaps through the looot capabilities, each a looot
job with a cost cap:

| Capability | looot job | Use |
|---|---|---|
| `enrich.company` | `company.enrich` | firmographics from a domain |
| `enrich.find_email` | `people.email.find` | work email from name and domain |
| `enrich.find_phone` | `people.phone.find` | direct dial |
| `enrich.technographics` | `company.technographics` | tech stack |
| `enrich.headcount` | `company.employees.count` | size and growth |
| `find.companies` | `company.search` | build an account list |
| `find.people` | `people.search` | find decision makers |
| `find.lookalikes` | `company.lookalike` | companies like your best customers |
| `research.web_search`, `research.news`, `research.jobs` | `web.search`, `news.search`, `jobs.search` | research and trigger events |

`enrichment.coverage_report` shows fill rates, and `capability.quote` prices a call before you make it. The Enrichment
page has **Today** (the empty fields to fill, stale values to refresh, and what you have spent against the monthly
cap) and **Results** (fill rate, provider win rate and freshness). Every run shows its cost first. The run is recorded
first, each record is saved on its own, and a failed run keeps what was paid for.

> [!CHANGED] From 0.3.2
> An enrichment run over more than two records is a background job. `enrichment.enrich_accounts` returns a run id;
> read the run with `enrichment.list_runs` (`runId`). The worker must run the same version. `limit` is now accepted
> as a name for `maxEntities`.

### Merges: identity and data quality

**Engines > Merges** is one page: duplicate companies and contacts to review and merge under approval, the merges
waiting, recent merges with undo, the data quality report, and the merge rules.

`identity_dq.scan_duplicates` finds duplicate candidates for people and accounts. Two people who share only a first
name are not offered as duplicates (when both names have a surname and none agrees, the similarity stays below the
floor). Spelling variants, an extra surname, an initial, reversed order and an apostrophe ("O'Brien Sean" and "Sean
OBrien") still match. For accounts it also returns `relatedDomains`, a read-only preview of accounts on different
hosts of one registrable domain (for example `example.com` and `app.example.com`). It never makes a duplicate pair,
changes no row, and leaves out accounts the caller cannot see.

Each duplicate candidate has "Not a duplicate" with an Undo (`identity_dq.mark_not_duplicate`,
`identity_dq.unmark_not_duplicate`). Data health and the HubSpot completeness rows say how many records are archived
in GTM OS (`archivedCount`); the percentage is unchanged.

### Plays

**Engines > Plays** lists every published play with its trigger and state, and a drawer to simulate it, fire it
(`play.trigger`) or turn it on or off. Its Results count runs, outcomes, revenue credited and cost per play
(`plays.kpis`). How plays start, what they do on their own and who turns them on is in
[Plays and lanes](#plays-and-lanes).

### Routing

**Engines > Routing** shows, on Today, the records that waited too long, the requests waiting for approval, and manual
assignment and territories in drawers. Results shows response time by owner, team capacity and the assignment history.

- `routing.assign` gives a company, contact or deal an owner, named or by round robin, and records an auditable
  decision.
- `routing.reconcile` gives every unowned record (or one owned by someone who left) an owner by round robin.
- `routing.match_account` matches a lead to an account by email domain (free-mail excluded, subdomains handled),
  read-only.
- `routing.kpis` counts how many routed records got a first touch within a response time, per owner, and which
  breaches wait longest.

## The agent harness (Claude Code and Codex) {#ch06}

```bash
gtm harness .            # or: gtm harness <dir> --org <orgId> [--mcp-url <u>] [--no-context] [--dry-run] [--force]
```

`gtm setup` runs it for you. The guides the agents follow are installed in your workspace under
`docs/gtmos/guides/`. Run `gtm init --refresh` in each project folder after an upgrade to take the new skills and
subagents; files you edited are kept.

### What the harness installs {#ch15}

- `CLAUDE.md` and `AGENTS.md` (project root): the GTM engineer guide for Claude Code and Codex. No instance yet? Both
  say to run `/setup-gtmos` first (the `gtmos-setup` skill installs or connects GTM OS with you).
- `.claude/agents/`, in two groups. The build group is `gtm-architect` (lead), `ontology-designer`, `play-builder`,
  `connector-wirer`, `app-scaffolder`, `blueprint-onboarder`, `reviewer`, `rule-compiler`, `abm-strategist`,
  `brand-strategist` and `economics-advisor`. The role group (`gtm-operator`, `deal-reviewer`, `revops-analyst`,
  `sales-researcher`, `data-steward` and others) comes from the GTM OS skills release. Codex copies sit under
  `.agents/agents/` and `.codex/agents/`.
- `.claude/commands/` (about a dozen): `/setup-gtmos`, `/build-gtm-system`, `/go-live-check`, `/define-object`,
  `/create-play`, `/wire-connector`, `/build-app`, `/onboard-blueprint`, `/describe-ops`, `/compile-rule`,
  `/design-abm`, `/set-brand-split`, `/tune-economics`.
- `.claude/skills/`, a long list that grows with each release (`gtm init --refresh` updates it): one tool skill per
  tool (hubspot, salesforce, unipile, cal-com, gmail, google-calendar, ga4, gsc, ads, resend, webform, nango, mcp,
  output-docgen, slack, model-providers, composio), plus gtmos-setup (the setup runbook), gtmos-engine-catalog,
  gtmos-source-mapping, gtmos-looot and looot-resources, plus the GTM OS skills release (the `gtmos-*` playbooks for
  outreach, SEO, ads, content and more, each with reference files).
- `.mcp.json`: the GTM OS MCP server at `${GTMOS_MCP_URL:-http://localhost:3004/mcp}` with
  `Authorization: Bearer ${GTMOS_AGENT_TOKEN}`. `.claude/settings.json` enables it and allow-lists the tools.
- `.claude/gtm-context.md`: generated from the live registry (every operation, object type and blueprint).
- `.claude/MCP-SETUP.md`: how to get the token.

To build a system by prompting, start with `/setup-gtmos` (install and connect), then `/build-gtm-system` (engine by
engine, each checked live), and `/go-live-check` before you tell anyone it is live.

### The agent key {#ch04}

`GTMOS_AGENT_TOKEN` is a long-lived, revocable agent key. Create it on **Settings > Developer** ("Connect Claude Code
/ Codex", then copy the snippet) or with `gtm token create --name <agent> [--client claude-code|codex]` (after
`gtm login`). `gtm token list` and `gtm token revoke <id>` manage keys.

Set it in the shell you start Claude Code from: `$env:GTMOS_AGENT_TOKEN = "<your key>"` in PowerShell, or
`export GTMOS_AGENT_TOKEN=<your key>` in bash. On Windows, a terminal that was already open keeps its old
environment: `$env:...` lasts for that window only, and `setx GTMOS_AGENT_TOKEN "<your key>"` does not reach open
terminals. Persist it with `setx` and open a NEW terminal (or restart the editor).

The agent acts for you, so what it proposes is approved and executed under the [approval rule](#ch12). `agent.kill`
is the kill switch. A missing or wrong key is an HTTP 401 whose body names the reason and the fix, and `gtm doctor`
(Access section) checks it from your terminal.

### The MCP tools {#ch03}

| Tool | What it does |
|---|---|
| `gtm_describe` | Discover operations and their inputs. Call it first. |
| `gtm_query` | Run a read (Q) operation. |
| `gtm_get`, `gtm_search`, `search_records` | Find records. |
| `gtm_act` | Writes. Effects are proposed, never sent. |
| `gtm_approvals` | Follow a proposal through Approvals. |
| `gtm_lineage`, `gtm_lineage_trace` | Where a value came from. |

### Agents inside the product {#ch11}

Agent principals (**Settings > Agents**) can run on triggers: `agent.trigger.create` (manual, a schedule with a cron
subset, or a CRM event), `agent.trigger.fire` and `agent.trigger.list`. The worker drives each run until it ends or
waits for an approval. `agent.run_list` and `agent.run_get` show the step journal.

A run activates every skill its agent lists. It may dispatch any operation that one of those skills grants and that
skill's own package permits. Another skill's package never widens a grant. `agent.kpis` gives each agent's runs,
success rate, approvals proposed against approved, actions executed, cost and eval pass rate. A rate whose sample is
too small is returned as null with the reason, and demo-model runs are left out. The Agents page shows these figures
as tiles and columns.

Video: [Predefined agents](https://ay-automate.github.io/gtmos-releases/videos/watch.html?clip=8) (recorded on an
earlier release, before the Agent builder).

### Triggers shipped in a pack or a blueprint

A pack lists trigger files under `contributes.triggers`. A blueprint puts the same documents inline in
`blueprint.yaml`:

```yaml
kind: agent.trigger
key: on-meeting-booked          # stable within the package; the upgrade identity
spec:
  agent: sdr-agent              # the agent principal's name (or specRef)
  type: event                   # schedule | event | manual
  eventObjectType: meeting
  eventKind: booked
  goal: Prepare the booked meeting.
```

Shipped triggers are provisioned when an approver enables the package, or approves the blueprint apply, in the
organization's default environment. Triggers start runs there, so enabling a package in dev provisions none. A
trigger may only name an agent the package ships (`definition.agent` in its agents files or blueprint) or one of the
packages it requires. They are ordinary agent trigger rows, and packages handle them as follows:

- A new version updates the triggers the organization has not edited. Edited and deleted triggers are left as they
  are.
- Disabling the package in its last environment, or uninstalling it, switches its triggers off. Re-enabling turns
  back on only the ones the package switched off.
- A rollback returns them to that version's set.

A shipped trigger cannot set run bounds, scopes or attribution. Each fire still goes through the agent's own envelope
and the organization's Dry Mode. Trigger files are package files: they are covered by the same manifest signing and
content-addressed install as the rest of the package, and a changed file is a different package. A blueprint's
`agent.trigger.provision` approval is re-checked against the blueprint catalog when it runs, and only
`blueprint.apply` can propose it.

Two guards stop event storms:

- Events from bulk writers carry `sourceCategory: "bulk"`. The bulk writers are `canon.import`, the CRM mirror and
  sync, the projector job, enrichment and mailbox contact capture. `canon.edit_many` and the first sync of a mailbox
  or call recorder also count as bulk. Agent event triggers and event plays skip bulk events unless they set
  `includeBulkSources: true`.
- Each trigger may start at most `maxFiresPerHour` schedule or event runs. The default is
  `GTMOS_AGENT_TRIGGER_MAX_FIRES_PER_HOUR`, or 60 when that is unset. A fire over the cap is skipped and recorded on
  the trigger (`lastSkippedAt`, `lastSkipReason`, `skippedFireCount`).

A package cannot loosen either guard. A shipped `includeBulkSources: true` is ignored, and a shipped
`maxFiresPerHour` can only lower the instance cap. Only a person can turn bulk sources on or raise the cap, with
`agent.trigger.update`. The `packages.enable` and blueprint approval cards list each trigger with its cap and bulk
setting. A calendar's first sync and full resyncs do not announce `gtm.meeting.booked`.

Agent event triggers and event plays can start on these events:

- `gtm.meeting.booked`: a new upcoming meeting from a calendar or booking page.
- `gtm.reply.received`: any reply ingest.
- `gtm.record.created`: a new account, contact or deal from any writer, or a `records.create`.
- `gtm.transcript.ingested`: `transcripts.ingest` or `transcripts.sync`.
- `gtm.mission.step`: a mission step ran. It starts the plays bound to a `mission_step` trigger of that step kind and
  resumes the plays waiting on it.

### Agents shipped in a pack {#ch13}

A pack ships agents in `contributes.agents` (`definition.agent` documents) with the skills they use in
`contributes.skills` (`definition.skill` documents). Enabling the pack installs them through the approved
`packages.enable` effect, the same governance as `agent.register`: a person with the build scope (owner, admin or
builder), or an agent acting for such a person, proposes it, and a different person approves and runs it.

Since 0.3.1, an agent acting for an owner, admin or builder may propose installing, enabling, upgrading or rolling back
a pack that ships agents, one pack per proposal (`packages.enable`, never inside `packages.enable_many` or a
promotion), and it gets the approval back. This is the one intended exception: proposing, never registering. An agent
never approves or executes it, so an agent never installs agents by itself. A member's agent and a service key cannot
propose it. The approval card lists each agent with its spec ref, scopes, skills and bounds.

**The specRef convention.** An agent a pack ships is registered with the package-qualified specRef
`<package>/agents/<key>`, for example `stdlib/pack.crm-agents/agents/meeting-prep-agent`, and the principal name is
the key. A shipped trigger's `agent: <key>` resolves only to the principal registered with exactly that specRef, in the
package itself or a package it requires, never by display name. Principal names are unique per workspace, so a pack
never takes over an agent with the same name that it did not install; that agent is reported as skipped.

```yaml
kind: definition.agent
key: meeting-prep-agent
metadata:                       # read by the console and the eval harness, never by the runtime
  displayName: Meeting prep
  autonomy: propose             # read (reads and suggests only) | propose (drafts and proposes)
spec:
  agentSpecVersion: 1
  authorityScopes: [record.read, record.write]
  skillRefs: [gtmos-crm-meeting-prep]
  bounds: { maxSteps: 12, maxCostUsd: 1.0, deadlineMs: 180000 }
  systemPrompt: ...
  goal: ...
```

The installer enforces the package's grant:

- A skill is installed only when its `packageRef` is the pack itself, every operation is in the pack's
  `permissions.operations` and none is human-only, and every unmask path is covered by `permissions.read`.
- An agent's scopes come only from its spec. Each scope must be one an agent can hold, never `action.approve`, and
  must be needed by an operation its skills are granted: a read needs `record.read`, anything else `record.write`, and
  a build-scoped operation `engine.configure`. A wider scope refuses the agent.
- No skill may grant an operation marked `spendsInline`: one that spends inside its own execute (a paid provider or
  model call that no approval and no run budget sees, for example `enrichment.enrich_contacts` or
  `seo_geo.get_recommendation`). A person runs those; an agent quotes (`capability.quote`) and hands over.
  `outreach.draft_message` spends nothing itself: the agent writes the text in its own `model.call`, which the run's
  `maxCostUsd` counts.
- Schedule triggers are UTC crons. Each field is `*`, a number, a list (`1,3,5`), a range (`1-5`, `9-17`) or a step
  (every 15 minutes). A scheduled run carries the occurrence it fired for, which the agent sees.
- `skillRefs` may name only the pack's own skills or those of a package it requires. Enable the required pack first
  (for example `stdlib/pack.core-skills` before `stdlib/pack.core-agents`).

Each agent's spec is published, keyed by its principal id, into every environment the pack is enabled in. Its
triggers run in the default environment. Updates never touch your changes:

- An upgrade re-binds an agent's spec ref and scopes only when you have not changed them with `agent.bump_version`,
  and republishes its spec only when the current one is the pack's own.
- A version that no longer ships an agent switches it off.
- Disabling the pack in its last environment, or uninstalling it, switches its agents off (status `disabled`). They
  cannot run or be resumed until the pack is enabled again (a pack agent you stopped cannot be resumed while its pack
  is off either, and an agent a version dropped cannot be resumed at all). Enabling restores exactly the ones the pack
  switched off; an agent you stopped stays stopped.

Pack agents read, draft and propose. Anything that leaves GTM OS (a send, a CRM write, a merge, a publish) is proposed
under the agent and approved by a different person, passes the claims check when it carries content, and ends at the
draft in Dry Mode. An event-triggered run carries the event that started it (its type and record ids), so the agent
reads the right records. `packages.agents` lists every pack with its agents, bounds, triggers and this workspace's
principals. The console's **Settings > Agents** page shows it with a turn on and off control. Each pack ships a
per-agent eval corpus (`evals.yaml`).

### The Agent builder and the agent lifecycle {#agent-builder}

**Settings > Agents** is the Agent builder. Every agent is a card with its status (draft, active, paused or stopped),
the version it is on, its runs and what it cost in the last 30 days, and the one button that fits its state: Deploy
for a draft, Pause for an active agent, Resume for a paused one, Restart for a stopped one. A button is switched off,
with the reason shown, for a role that may not use it. "Versions and cost" opens the history. The same lifecycle is
available as operations:

| Step | Operation | Who and what |
|---|---|---|
| Create a draft | `agent.register` with `draft: true` | The caller becomes the agent's owner. The agent runs nothing, holds no token and no trigger until it is deployed. |
| Deploy | `agent.deploy` | An owner or admin who is a person (human-only). Refuses unless the agent's spec is published and signed in the live environment, valid, within the agent's permissions and naming only signed skills. Refuses a second deploy. Never touches Dry Mode or approvals. |
| Pause and resume | `agent.pause`, `agent.resume` | An owner or admin, or a builder for an agent they registered. Never the agent's own credential. |
| Roll back | `agent.rollback` (`toVersion`, a reason) | Same as pause. Restores the spec ref, the scopes and the spec together as a new version, or refuses and changes nothing. History is never edited. |
| History | `agent.history` | Every version and lifecycle event (registered, bumped, rolled back, paused, resumed, killed, revived) with who, why and when, every spec version with its sign-off, which spec versions each agent version ran with, and what a draft still needs before it can be deployed. |
| Cost | `agent.cost` | Per-run and per-day spend, from the same ledger as `agent.kpis`. |
| Kill and revive | `agent.kill`, revive | The kill switch. A killed draft that is revived comes back as a draft, never active. |

Pause is a reversible hold, separate from the kill switch. A paused agent starts no run, and its triggers and keys are
refused. A run already in flight waits and continues after resume (a run waiting on an approval freezes too; the
approval itself stays decidable by a person). Events and scheduled runs that arrive while an agent is paused, a draft
or stopped are skipped with a recorded reason, and they are never replayed after it resumes.

#### Post to Slack step {#post-to-slack}

An agent definition can carry a `slackPost` step: a channel id, a message template, and `allowBroadcast` (off by
default). The template can use the `summary`, `result`, `agent` and `run` placeholders, each written inside double
curly braces.

- When a run completes and passes its checks, the step only proposes the post, through the `slack.post_message`
  operation. It never posts. Dry Mode drafts it, a different person approves it in Approvals and executes it, and an
  agent can never approve its own post.
- The channel must be one the connected workspace can reach (found, not archived, the bot is in it). That is checked
  when the post is proposed and again when it is posted.
- The message is at most 3,000 characters. It may not use @channel, @here, @everyone, group mentions or Slack commands
  (or mention more than 5 people) unless the definition allows it, and secret-shaped values and personal data are
  masked.
- An agent can call the operation only from its own definition's step, for that channel, once per run. The caps are 10
  proposals per agent per hour and 200 per organization per day.
- A paused or killed agent posts nothing, even a post it proposed earlier. A refused post never fails the run.

In the console, open "Versions and cost" on an agent, pick the channel from your connected workspace, write the message
and save. That sends one proposal that keeps the rest of the spec, and it goes live through Go live after approval.
Owners, admins and the person who registered the agent can change the step. The step needs the native Slack install
([Slack](#slack)); Slack connected as an app posts alerts only.

> [!CHANGED] From 0.3.2
> The Agent builder, the draft, deploy, pause, resume and rollback lifecycle, and the Post to Slack step are new in
> 0.3.2. Reviving an agent that was never deployed returns it as a draft, not an active agent.

## Day 2 operations {#ch14}

The full pages: [Upgrade and roll back](https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html),
[Back up and restore](https://ay-automate.github.io/gtmos-releases/operate/backup-and-restore.html) and
[Images and architectures](https://ay-automate.github.io/gtmos-releases/operate/images-and-architectures.html).

### Logs and runs

```bash
docker compose --env-file .env -f docker-compose.yml ps
docker compose --env-file .env -f docker-compose.yml logs -f api worker
gtm logs --status failed --limit 20     # durable flow runs (needs GTMOS_API_URL, GTMOS_TOKEN and GTMOS_ORG)
gtm trace <runId>                       # one run's step journal
```

In the console: **Operate > Runs**, **Operate > Cost** and **Settings > Audit log**.

**Settings > Worker** shows whether a worker is running, what is waiting, how to start a worker, and which paid or
outward kinds of background work it may take. Where the API runs with the opt-in supervisor, an owner or admin can
start and stop the worker there.

> [!CHANGED] From 0.3.2
> Background job kinds that spend money or send outward are off by default for organizations created from this
> version on. An owner or admin switches each kind on in **Settings > Worker**. An organization created before keeps
> running what it ran.

### Back up and restore {#backup}

Run these from the instance folder (or pass `--dir`):

```bash
gtm backup                                     # verified pg_dump of every organization into <dir>/backups/ (+ .meta.json); changes nothing
gtm backup --out /safe/place/before-change.dump
gtm restore backups/gtmos-backup-<stamp>.dump  # asks you to type the database name
gtm restore <file> --yes                       # unattended
gtm restore <file> --yes --force-key-mismatch  # only if you accept losing stored credentials
```

The rules:

- **The master key is never in the backup.** It holds no `GTMOS_MASTER_KEY` and no database role passwords. Your
  stored credentials are in it, sealed with the master key. The `.meta.json` names the master key the backup needs as
  a fingerprint, never the key.
- **Keep `GTMOS_MASTER_KEY` apart from the backup**, in your secret store, and never lose it. Without it, a restore
  brings back all your data but every stored credential (connections, OAuth tokens, single sign-on) is unreadable.
  `gtm backup` exits 3 when the key in your `.env` does not open the database's data keys; the backup is still kept.
- **A backup is verified before it counts.** It is read back, and an unreadable file is renamed `.unverified` and the
  command fails.
- **The live database is never overwritten.** `gtm restore` stops the apps, renames the live database to
  `gtmos_before_restore_<stamp>`, and restores into a new one by section. If anything fails, it drops the new one,
  puts the old one back and restarts the apps. On success it prints how to start the apps again. Drop
  `gtmos_before_restore_<stamp>` yourself when you are satisfied.
- **An unattended restore with a different key is refused.** When the master key in `.env` differs from the one the
  backup was sealed with, a `--yes` restore is refused (exit 3), unless you also pass `--force-key-mismatch` and
  accept losing stored credentials. Interactively, you see the warning first.
- **Onto a brand-new instance**, run `gtm up` once so the database roles exist, put the original `GTMOS_MASTER_KEY` in
  `.env`, then run `gtm restore`.

`gtm upgrade` also takes a verified backup before every update, and it can be restored the same way. For one
organization, `gtm org export --org <id> --out <dir> [--format parquet|sql]` writes a portable export, read under
row-level security. See [Back up and restore](https://ay-automate.github.io/gtmos-releases/operate/backup-and-restore.html).

> [!LIMITS] Known limits in 0.3.2 (2026-11-30)
> - Backups are not encrypted by GTM OS and hold personal data. Keep the `backups` folder private and encrypt the copies you move off the host.
> - There is no organization-scoped restore. `gtm org export` writes one organization's data, but nothing loads it back. To recover one organization, restore a backup into a scratch instance and copy what you need.
> - A backup is a logical dump, consistent as of one moment. It is not point-in-time recovery. Schedule `gtm backup` yourself (cron, Task Scheduler) and copy the files off the host.

> [!CHANGED] From 0.3.2
> `gtm backup` and `gtm restore` replace the manual `pg_dump` path for an installed instance. A missing or malformed
> `GTMOS_MASTER_KEY` now gives a clear "not configured" error with what to do.

### Upgrade and roll back {#upgrade}

1. **Upgrade the CLI first.** The CLI renders the compose file your instance runs with, so it must be at least as new
   as the release you move to. If it is too old, `gtm upgrade` stops and says which version to install. `gtm backup`
   exists from CLI 0.3.2.
2. **Back up** with `gtm backup`. Keep `GTMOS_MASTER_KEY` apart from the backup.
3. **Check, preview, then upgrade**, from the instance folder (or with `--dir <path>`):

   ```bash
   npm i -g @gtmos/cli@latest
   gtm upgrade --check                     # the CLI you run, the release your instance runs, what is offered
   gtm upgrade --channel stable --dry-run  # or --to <version>; changes nothing
   gtm upgrade --channel stable --yes      # or --to <version> --yes
   ```

4. **Run the worker on the new version**, and run `gtm doctor` afterwards. From CLI 0.3.3 the upgrade ends with this
   as a restart checklist: the API, the worker, a console reload, an MCP reconnect in your agent client, and
   `gtm doctor`.

A pinned install stays pinned: when `GTMOS_VERSION` in your `.env` names a release, a plain `gtm upgrade` only
re-verifies that release and says `RE-VERIFIED <version>, NOT UPGRADED`. Name the target with `--channel` (`stable`,
`beta` or `edge`) or `--to <version>`.

The upgrade checks the signed release list, pins the running images, pulls the target (each digest must match the
signed digest), refuses any migration that is not additive, stops the services, takes and verifies a backup, rehearses
the migration on a scratch copy and compares it with your live data, migrates inside the new image, starts the
services and verifies them. If it fails, it swaps the images back. The database is never restored, dropped or
recreated by an upgrade.

**Going back after a successful upgrade.** Every upgrade leaves `.env.pre-upgrade-<stamp>` and
`docker-compose.yml.pre-upgrade-<stamp>` next to your `.env` (the newest five are kept). If one upgrade ran several
version steps, use the oldest stamp from that run.

```bash
docker compose --env-file .env -f docker-compose.yml stop api worker mcp console
cp .env.pre-upgrade-<stamp> .env
cp docker-compose.yml.pre-upgrade-<stamp> docker-compose.yml
docker compose --env-file .env -f docker-compose.yml up -d
```

Your data is not touched: every release migration is additive, so the previous release runs on the migrated
database. The previous images must still be available (in the local cache, or pulled again with a matching digest),
so do not remove them until you are sure. Use `docker compose` as above, not `gtm up`, which writes the compose file
again from the installed CLI. Then run `gtm upgrade --check` to confirm which release your instance runs. Restoring a
backup with `gtm restore` is the last resort, for data damaged by something other than the upgrade.
`gtm upgrade --rollback <version> --yes` does the same swap with a read-only check first (`--rollback-check <version>`
runs the check alone).

Before you roll back from 0.3.2 to 0.3.1 or 0.3.0, read the runs with `enrichment.list_runs` and wait until no run is `queued` or `running`: 0.3.2 stores an unfinished enrichment run without a finish time, and the older release cannot read it, so its enrichment run listing fails. The rollback check does not warn about this on 0.3.2. A run whose worker stopped can stay `queued` or `running` until the next run of that record type starts, which first marks it failed. So if a run's `updatedAt` is more than 20 minutes old, start a new run of that record type with the worker running, wait for it to finish, read the list again, then roll back. From 0.3.3 the rollback check refuses while such a run exists. If you already rolled back and the enrichment run listing fails, open an issue at https://github.com/ay-automate/gtmos-releases/issues with the message you see and the output of `gtm upgrade --check`.

A configuration change is rolled back separately: `gtm rollback <kind> <key> --to-version <n> [--env <env>]` proposes
it. See [Upgrade and roll back](https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html), and
[Images and architectures](https://ay-automate.github.io/gtmos-releases/operate/images-and-architectures.html) for an arm64 host.

> [!CHANGED] From 0.3.3
> Moving to 0.3.3 runs ten migrations, all additive, and nothing is backfilled. One index on stored paid lookup
> results is built without CONCURRENTLY, so upgrade at a quiet time when that history is large. Organizations on the
> schema isolation tier get the new columns from a step that only `gtm upgrade` runs, never `gtm up`. CLI 0.3.3 moves
> the owner password out of `.env` into the OS keychain or a sealed private file, and CLI 0.3.2 cannot read it there.
> Going back to 0.3.2 is an image swap that nothing in the 0.3.3 data blocks. The full list is in the
> [0.3.3 release notes](https://ay-automate.github.io/gtmos-releases/release-0.3.3.html).

> [!CHANGED] From 0.3.2
> Moving to 0.3.2 runs eight migrations, all additive. Enrichment over more than two records needs the worker on the
> same version. Rolling back is an image swap to 0.3.1 that never restores the database; wait until no enrichment run
> is queued or running first (see above). The first rescan after the
> update re-scores every scored account once. The full list is in the [0.3.2 release notes](https://ay-automate.github.io/gtmos-releases/release-0.3.2.html).

### Troubleshooting {#ch16}

Operation errors carry one of these codes plus a remediation. Read the remediation first: it usually names the exact
fix. To look up the exact message on your screen, see [Troubleshooting by message](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html) (for
example [Install, upgrade, worker and backups](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#install-upgrade-worker-and-backups) or
[MCP, REST and your coding agent](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#mcp-rest-and-your-coding-agent)), the
[FAQ](https://ay-automate.github.io/gtmos-releases/help/faq.html) and the [known limits](https://ay-automate.github.io/gtmos-releases/help/known-limits.html).

| Code | What it means | What to do |
|---|---|---|
| `NOT_CONFIGURED` or `CAPABILITY_NOT_CONFIGURED` | Live mode, and the provider has no key | Set the key named in the remediation (`.env` or connection), restart, run `gtm doctor` |
| `APPROVAL_REQUIRED` | The operation was proposed, not run | It is approved in **Approvals** under the [approval rule](#ch12) |
| `UNAUTHORIZED` or `AUTH_EXPIRED` | Missing or expired token | Sign in again; re-export `GTMOS_TOKEN` or `GTMOS_AGENT_TOKEN` (agent tokens last 15 minutes) |
| `FORBIDDEN` or `POLICY_DENIED` | A role, scope, package permission or policy refuses it | Use an owner or admin, widen the agent scopes, or change the policy as reviewed config. Under Dry Mode, `POLICY_DENIED` with reason `ai_hold` means an AI call is held (owners and admins release the hold in **Settings > Safety**) |
| `VALIDATION_FAILED` | The input does not match the schema, has a key the operation does not know, or holds a lone surrogate | Check the inputs with `gtm_describe` or `GET /v1/operations` |
| `BUDGET_EXCEEDED` | A cost cap or the organization budget is reached | Raise `LOOOT_MAX_COST_USD` or the budget, or narrow the request |
| `RATE_LIMITED` | A provider or per-organization quota | Wait and retry later; lower the batch size |
| `UPSTREAM_UNAVAILABLE`, `PROVIDER_ERROR` or `TIMEOUT` | The outside provider failed | Check the provider status and key; retry |
| `CONFLICT` | A concurrent change or a duplicate | Reload and retry |
| `NOT_FOUND` | A wrong id or organization header | Check `X-Gtmos-Organization-Id` or `GTMOS_ORG` |
| `RESULT_TOO_LARGE` | The backend payload is over the ceiling | Page or filter the request |
| `UNCERTAIN` or `INTERNAL` | Unexpected | Check `docker compose logs api worker` |

Install problems:

| Symptom | Fix |
|---|---|
| A port is in use | Re-run with `--api-port`, `--console-port`, `--mcp-port` or `--postgres-port`, or edit the `*_HOST_PORT` variable it names |
| Image pull denied | `gtm up` detects it and prints the fix. For a private registry, run `docker login` with a token that has package read access, then re-run. Or use `--no-pull` with images already in the local cache |
| "The API did not become healthy in time" | `docker compose --env-file .env -f docker-compose.yml logs api migrate` |
| Console sign-in loops | `PUBLIC_API_URL` and `PUBLIC_CONSOLE_URL` must be the origins the browser uses; restart after changing them |
| Sign-in sits on "Signing in..." | Open the console at `localhost`, not `127.0.0.1` |
| A send says it succeeded but nothing arrived | You are on the demo floor (`GTMOS_LIVE=false`): set the key or switch to live |

Video: [Tutorial: when something looks wrong](https://ay-automate.github.io/gtmos-releases/videos/watch.html?clip=43)
(recorded on an earlier release).

## Security and GDPR {#security}

- **Tenancy.** Every tenant table is under Postgres row-level security. The app connects as `gtmos_app`, which cannot
  bypass it.
- **Secrets.** Connection secrets are envelope-encrypted with `GTMOS_MASTER_KEY`. The `.env` holds the master key, the
  auth secret and the database passwords: keep a copy in your secret store, apart from the database backups, and
  never commit it.
- **Access.** Closed signup, invitations, the organization sign-in allow-list (`auth.allowlist.set`; domains and
  addresses, and both empty means invitation only) and per-organization OIDC single sign-on (`sso.create`; the client
  secret is never shown again). Both are on **Settings > Security**, for owners and admins, and person-only. Also
  Google and Microsoft sign-in, and organization API keys (`apikey.create`, `apikey.revoke`).
- **Approvals and audit.** The proposer never approves under the default rule (see [Approvals](#ch12)), and every
  operation lands in the hash-chained audit log.
- **Packages.** Signed by the first-party key or a key in `GTMOS_TRUSTED_PUBLISHER_KEYS`; writes are limited to the
  manifest's `permissions.write`.
- **Egress.** Outbound calls from capability backends are enforced by the per-package egress guard: a package can only
  reach the hosts its manifest declares.
- **GDPR.** `privacy.erase` (M class) erases a person across the CRM, website-tracking visitors and events, form
  submissions, chat content, activities, tasks, synced email and meetings, and deal links, and keeps them from being
  re-ingested. `privacy.list_erasures` lists erasures, and `privacy.unsuppress` reverses the suppression.
  `consent.withdraw` records an opt-out, and `retention.set_policy` sets retention.

> [!LIMITS] Known limits in 0.3.2 (2026-11-30)
> - `privacy.erase` does not yet erase some copies inside approval payloads, the outbox and the hash-chained operation log. That work is in progress.

## Reference and glossary {#ch17}

### The gtm commands

| Command | What it does |
|---|---|
| `gtm setup [dir]` | One-command install: stack, owner, organization, approver, blueprint and harness ([details](#one-command-setup)) |
| `gtm up` | Writes `docker-compose.yml` and `.env` and starts the stack |
| `gtm bootstrap`, `gtm member add` | Creates the owner and organization; adds a member |
| `gtm onboard` | Seeds a blueprint as a proposed change |
| `gtm login`, `gtm token create`, `gtm token list`, `gtm token revoke` | Signs in and prints `GTMOS_TOKEN`; manages agent keys |
| `gtm doctor` | Readiness per provider, backend, connector and sender |
| `gtm connect <provider>` | Stores a per-organization connection |
| `gtm capabilities discover`, `gtm capabilities inspect` | Pins a provider endpoint; shows argument gaps |
| `gtm blueprint list`, `show`, `upstream`, `upgrade` | The blueprint catalog and blueprint upgrades |
| `gtm plan`, `gtm apply` | Config as code: preview and propose a ChangeSet |
| `gtm definition sign`, `gtm definition sign-all` | Signs proposed definitions |
| `gtm promote`, `gtm rollback` | Proposes a promotion or a config rollback |
| `gtm play simulate`, `gtm lane activate` | Replays a play over past data; proposes a lane activation |
| `gtm harness`, `gtm init --refresh` | Scaffolds or refreshes the agent workspace |
| `gtm runner login`, `run`, `doctor` | The subscription runner |
| `gtm logs`, `gtm trace` | Flow runs and one run's step journal |
| `gtm backup`, `gtm restore` | Back up and restore the whole instance |
| `gtm upgrade` | Checks, previews and runs an upgrade |
| `gtm org export` | Exports one organization |
| `gtm byoc` | Plans, applies or destroys an install in your own AWS account |
| `gtm pkg install` | Installs a package |
| `gtm describe`, `gtm help` | Prints what your installed version supports |

### Glossary

| Term | Meaning |
|---|---|
| Approval gate | Where a proposed effect waits for a human to approve it |
| Blueprint | An installable motion: the config that seeds pipelines, scoring, plays and sequences |
| Broker | The kernel service that quotes, meters and governs every outside call |
| Canon | The governed CRM records (`gtm.account`, `gtm.contact`, `gtm.deal`) and their edits |
| Capability | A named outside ability (for example `enrich.company`) served by a connector backend |
| ChangeSet | A proposed config change, applied with `gtm apply` after approval |
| Config Store | The per-organization source of truth for configuration (git is an optional mirror) |
| Connection | A per-organization, encrypted credential for a provider |
| Definition | A signed, versioned piece of configuration that an engine reads at run time |
| Demo floor | `GTMOS_LIVE=false`: unconfigured pieces serve fixture data |
| Effect (E) | An operation that touches the outside world; always proposed first |
| Engine | A package that acts on data: Signals, Qualification, Outreach, Performance Ads, SEO & GEO, Enrichment, Merges, Plays, Routing |
| Envelope | The permissions an agent or lane may use |
| Lane | The autonomy envelope a play runs in, activated through the gate |
| Live mode | `GTMOS_LIVE=true`: unconfigured pieces fail with `NOT_CONFIGURED` |
| looot | The data-acquisition layer behind enrichment, list building and research |
| MCP | Model Context Protocol; the GTM OS MCP server exposes the registry to Claude Code and Codex |
| Ontology | The typed `gtm.*` model of the go-to-market |
| Operation | A registered, governed capability with a class (Q, D, T, E or M) |
| Play | A compiled, durable workflow of steps and effects |
| Provenance | Which source wrote a field, and when |
| Qualification | The console name of the scoring engine (key `score`) |
| Signal | An intent or behaviour event attached to an account or contact |
| Survivorship | The rule that decides which source's value wins; a human edit is never overwritten |
