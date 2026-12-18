# GTM OS user guide

> Run GTM OS day to day: set it up, connect your tools, use each engine, approve what goes out, upgrade, back up and fix common errors.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/user-guide.html

## Run your go-to-market on GTM OS {#intro}

GTM OS is a governed system for your revenue team: a CRM, engines in the console (Signals, Qualification, Outreach, Performance Ads, SEO & GEO, Enrichment, Merges, Plays and Routing) and a research agent. Your coding agent builds and runs it. By default, a person approves anything that touches a customer or goes live, and every factual claim in what you send is checked against proof you approved.

This guide is written for GTM OS 0.3.3 (CLI `@gtmos/cli` 0.3.3). Where behaviour changed in 0.3.3, a "From 0.3.3" note says what 0.3.2 does instead, and a "From 0.3.2" note what 0.3.1 does. Console paths are written as **Group > Page**, and every page lives under `/org/<orgId>/`.

Building or customizing GTM OS by prompting Claude? The [engineer guide](https://ay-automate.github.io/gtmos-releases/gtm-engineer-guide.html) goes deeper, with recipes for every engine. The [product documentation](https://ay-automate.github.io/gtmos-releases/product-documentation.html) describes each part of the system.

Where to start:

- [Quickstart](#quickstart): an empty folder to a live system in 10 steps, with Claude Code doing the work and Setup in the console.
- [Customize anything](#flexibility): ask your agent to change engines, the data model, data, integrations and screens.
- [Something broke?](#troubleshooting): real error messages and the fix for each.

#### Rules that explain most of what you will see

- **Who approves.** By default, whoever proposes a change can never approve it: a second person (the approver) does. Since 0.3.1 setup is for one person by default: an owner or admin signed in as themselves may approve their own changes ("I can approve my own changes" in **Settings > Safety**). Agents, API keys, flow steps and jobs do not approve their own work by default; the exceptions a person can set up are under [Approvals](#approvals).
- **Dev first, then prod.** Config your agent writes lands in `dev`. It goes live only after a person signs it and promotes it to `prod`.
- **looot for outside data, integrations for your own apps.** looot supplies enrichment, emails, lists and intent. Integrations connect your CRM, Slack, Search Console and about 1,700 other apps, with as many accounts as you need.
- **Dry first, then live.** Start in Dry Mode (for the whole organization and for each engine) and see what would have happened before anything real goes out.

## Quickstart: from an empty folder to live engines {#quickstart}

Claude Code runs the install and the configuration. It stops and asks you only for what a person must do: sign-ins, keys, DNS records and approvals. Plan for about an hour.

### 1. Check the prerequisites (5 min) {#qs-1}

- **Docker Desktop** installed and running.
- **10 GB or more** free disk on the drive you install to (images plus database).
- **4 GB or more free RAM** for the stack (Postgres, API, worker, MCP, console). Close heavy apps. On Windows, Docker runs in WSL 2: if containers get killed, raise the memory limit in `%UserProfile%\.wslconfig` and restart Docker.
- **Node 22** or newer, and **Claude Code**.
- The **gtm CLI**, from npm:

```bash
npm i -g @gtmos/cli
```

Check them:

```bash
docker version
node -v
gtm version --offline
```

You should see a Docker server version, `v22.x` or newer, and the gtm CLI version.

### 2. Make an empty folder and start Claude (1 min) {#qs-2}

```bash
mkdir my-gtm && cd my-gtm
claude
```

This folder becomes your agent workspace. The GTM OS instance itself goes in a subfolder later.

### 3. Run gtm init inside Claude, then restart Claude (1 min) {#qs-3}

In the Claude prompt, the `!` prefix runs a shell command:

```bash
! gtm init
```

It answers "No GTM OS instance connected yet. Open Claude Code here and run /setup-gtmos: Claude will install and configure GTM OS with you." The folder now holds `.claude/` (skills, slash commands), `.mcp.json`, `CLAUDE.md`, `AGENTS.md` and `docs/gtmos/`.

Quit Claude Code and start it again in the same folder (`claude`). Claude reads new commands only at startup.

### 4. Run /setup-gtmos (20 to 40 min) {#qs-4}

```bash
/setup-gtmos
```

Claude checks the prerequisites, then asks you **one grouped question**:

- use an instance already running on this machine, or install a new one;
- organization name and owner email (you);
- **just you, or a team?** Just you is the default: you approve your own changes and no second person is needed. A team: a second person approves every change, and Claude asks for the approver's email (a different person). You can change it later in **Settings > Safety**;
- version (`stable`, or a local image tag) and ports (defaults 3000 console, 3001 API, 3004 MCP, 5432 Postgres). The ports are reachable from this machine only (`127.0.0.1`). To reach the instance from elsewhere, see [Self-host on a server](#selfhost);
- which keys you have ready: the AI model key first (Anthropic or OpenRouter; OpenAI or Gemini also work), then looot and Resend.

| Phase | Claude does | You do |
|---|---|---|
| Install | Runs `gtm setup instance ... --solo --no-harness` into `./instance` (for a team, `--team --approver-email <approver>` instead of `--solo`). It takes a few minutes and is safe to run again. | Nothing. |
| Passwords | Tells you your password is not in `instance/.env`: `gtm setup` kept it in your OS keychain (or a sealed private file where there is none). Never prints them. | See it in your own terminal with `gtm login --instance instance --as owner --reveal`. For a team, run `gtm login --instance instance --as approver --reveal-once` (it shows the approver password once) and give it to the approver privately. |
| Agent key | Signs in with `gtm login --instance instance` (it reads the stored password and never prints it), mints its own agent key (preset Full GTM engineer), runs `gtm init --url ... --key ...` and `gtm doctor`. | Set `GTMOS_AGENT_TOKEN` in your environment and restart Claude (see [Connect Claude Code](#agent)). Then run `/mcp`: **gtmos** shows connected. |
| Connections | Sends you a one-time link for each key you have (it never takes a key pasted in chat), tests the connections, links your integrations account, connects your apps, sets the CRM of record and the Search Console property. | Steps 5 and 6 below. |
| Sending domain | Prints the SPF, DKIM and DMARC records and checks them with `nslookup`. | Add the records at your DNS host. |

> [!CHANGED] From 0.3.3
> With CLI 0.3.2, `gtm setup` saves the passwords in `instance/.env` as `GTMOS_OWNER_PASSWORD` and `GTMOS_APPROVER_PASSWORD`.

### 5. Sign in to the console {#qs-5}

A person does this step.

1. Open the console URL Claude printed (default `http://localhost:3000`). Type `localhost`, not `127.0.0.1`: the sign-in cookie is set for `localhost`.
2. Sign in as the **owner** with the owner password (`gtm login --instance instance --as owner --reveal` shows it in your own terminal).
3. Team only: open a **second browser profile** (or a private window) and sign in as the **approver** with the approver password. Keep both windows open.

You should see Mission Control (the home page). An approver also sees **Settings**, because the approver is an admin.

### 6. Connect your tools in Integrations {#qs-6}

A person does this step.

1. Owner window: **Integrations**, tab **Apps**.
2. If the banner **Link your Composio account** shows, paste the project key (it starts with `ak_`, from the project settings) and click **Link and test**. Then copy the **Callback verifier** address from the banner and paste it once into the project's callback verifier setting.
3. Click an app in the grid, then **Connect**, and finish the sign-in. GTM OS checks who the account is and reads one safe record before it says Connected.
4. The AI model key: Setup, step **Connect your AI**, or **Integrations > Agents**, **Model connections**. Paste the key, click **Test and save**, and set the **Monthly spend cap**. No API key? See [Run the built-in agents on your subscription](#subscription-runner).
5. looot: **Integrations > Other**, the looot card. Resend, if you send email through it rather than Gmail or Microsoft 365.
6. Using SEO & GEO? Make sure Search Console is connected ([Settings > Connected accounts](#google), or as an app with its three signed recipes). It is required for that engine.

You should see the model provider and looot as connected. **Integrations > Needs** lists what the engines you use still need under **Required now**. The Apps banner is gone once the integrations account is linked.

When Claude needs a key, it sends you a one-time link (`connections.request_secret`) and you type the key there, so it goes from your browser to GTM OS and never through the chat.

### 7. Set up and build your system (20 to 40 min) {#qs-7}

Two ways in, and you can mix them: [Setup](#wizard) in the console, or your agent with:

```bash
/build-gtm-system
```

1. Answer the discovery interview (offer, ICP, signals, personas, regions, channels, CRM, volumes, who approves). Pasting a one-page brief saves time. In Setup these are the cards you review.
2. Claude recommends the closest blueprint, applies it in `dev`, then customizes each engine for you. Engines start in Dry Mode.
3. When Claude says a proposal is waiting: **Approvals**, open it, **Approve**, then **Execute** (you when it is just you, the approver for a team).

Claude reports each engine as built and verified, and lists Open items in `.claude/memory/setup-status.md`. A banner says "N definitions are in dev, not live".

### 8. Go live: sign, promote, approve {#qs-8}

A person does this step. Open **CRM > Environments**. The **Go live** card is at the top.

1. Click **Review & sign all proposed (N)**, read the diffs, confirm. For a team, the approver signs: the owner cannot sign what the owner's agent proposed.
2. Click **Promote dev → prod**, check the list, confirm. This proposes one approval.
3. **Approvals**, open the promotion, **Approve**, then **Execute**.

The Go live card reads "Everything is live." and the "in dev, not live" banner is gone. Sending email? Activate the lane once it is in prod: [Email sending](#email), step 4.

### 9. See the engines working (15 min) {#qs-9}

- **Signals:** **Engines > Signals**, **Review**. Verify or dispute the signals the daily scan found. An owner or admin can start a scan at once with `signals.scan_now`.
- **Accounts:** **CRM > Companies**, open one. Its Overview shows the score and **Why this score**.
- **Qualification:** **Engines > Qualification**, **Today**: the ranked accounts beside the Why this score panel.
- **Workflow:** **Settings > Workflow automation**. The qualified-account handoff and signal reactions are on by default.
- **Outreach:** **Engines > Outreach**, **Today**. Sends waiting for approval sit in the Approve lane and in **Approvals**.
- **SEO & GEO:** **Engines > SEO & GEO**, **Today** shows five numbers. **Results > Search Console** holds **Site visibility** with **Run visibility**.
- **Search:** **Settings > Search index**, click **Reindex now**.
- **Agent:** open a company, **Agent** tab, ask "Why is this account a fit for us?".

### 10. Run the go-live check (5 min) {#qs-10}

```bash
/go-live-check
```

You get one line per check marked GO, NO-GO or N-A with its evidence, then one overall result. NO-GO comes with an ordered list of fixes. The [first-win checklist](#first-win) on Home shows the same journey as milestones computed from what really happened in your workspace.

> [!TIP]
> Everything Claude built can be changed by asking it. See [Customize anything with your agent](#flexibility).

### Prefer to do it by hand? {#by-hand}

Goal: install an instance and connect an agent workspace without `/setup-gtmos`. Commands are bash. In PowerShell use `$env:NAME = "value"` instead of `export`.

1. Install the instance into its own folder. Passwords are generated and kept in your OS keychain (or a sealed private file where there is none), not in its `.env` (CLI 0.3.2 writes them into `.env`). Just you:

   ```bash
   gtm setup gtm-instance --org "Example Co" --email you@example.com
   ```

   For a team, add `--team --approver-email cofounder@example.com`. Port busy? Add `--console-port`, `--api-port`, `--mcp-port` or `--postgres-port`. Local images only? Add `--version <tag> --no-pull`. The ports bind to `127.0.0.1` unless you change `GTMOS_BIND_ADDRESS` (see [Self-host on a server](#selfhost)).
2. Sign in as the owner. Your org id is the `Org id` line `gtm setup` printed (also `ORGANIZATION_ID` in `gtm-instance/.env`).

   ```bash
   export GTMOS_API_URL=http://127.0.0.1:3001 GTMOS_ORG=<org id>
   gtm login --instance gtm-instance --email you@example.com --console-url http://localhost:3000
   ```

   `--instance` reads the owner password where `gtm setup` kept it and never prints it. Run the `export GTMOS_TOKEN=...` line it prints.
3. Create the agent key (shown once):

   ```bash
   gtm token create --name claude-code --client claude-code --preset full-gtm-engineer --expires-days 90
   ```

4. Put the key in `GTMOS_AGENT_TOKEN` ([per OS](#agent)), then connect your workspace folder and check:

   ```bash
   gtm init --url http://127.0.0.1:3001 --key <agent key> --yes
   gtm doctor
   ```

5. Start `claude` in the workspace and run `/mcp`.

`gtm doctor` prints one line per provider (LIVE, UNVERIF, FAILED, FIXTURE or MISSING) with the remediation for each.

### What changed in 0.3.3 {#whats-new-033}

- **One Setup list** of everything between your workspace and its first dry-run draft, with who does each item, and a **Next step** card on Mission Control > Today. A company without a website can describe itself in text. See [Setup](#wizard).
- **Sequences mix email and LinkedIn steps,** with one sending lane per channel. A held step shows on the Members tab and the contact timeline with the fix. Custom fields work as merge fields. See [Outreach](#e-outreach).
- **Unipile v2** works next to v1, and the Unipile card helps move LinkedIn accounts from v1 to v2. Accept the LinkedIn risk on the Unipile card, in Settings > Safety or in Outreach > Sending lanes. See [LinkedIn through Unipile](#linkedin).
- **The Approver seat,** for the person whose name is on outbound messages, and a standing yes for one agent's record edits. See [Approvals](#approvals).
- **Passkeys** for sensitive grants, in Settings > Security. See [Security defaults](#security).
- **Paid lookups are not paid twice:** a repeat with the same idempotency key replays the first answer for 30 days. Long enrichment refreshes and step runs can run as background jobs. See [Enrichment](#e-enrich).
- **Dry Mode holds search reindexing,** so no embedding spend happens while it is on. See [Dry Mode](#dry-mode).
- **Safer upgrades:** the console banner names the commands in order, the upgrade ends with a restart checklist, the owner password leaves `.env`, and `gtm restore` puts your previous database back when the key check fails. See [Moving to 0.3.3 from 0.3.2](#upgrade-033).

Full notes: [GTM OS 0.3.3](https://ay-automate.github.io/gtmos-releases/release-0.3.3.html). 0.3.3 is not released yet.
### What changed in 0.3.2 {#whats-new-032}

- **Engines.** [Signals](#e-hot) is its own engine, first in Engines. The Score engine is shown as [Qualification](#e-score). Outreach, SEO & GEO, Enrichment, Routing, Plays and Performance Ads are Today and Results pages with sub-tabs, and Merges is one page. Old engine addresses open the matching Today or Results page.
- **Outreach drafts are checked before they can go out.** Placeholder text, unfilled tokens, a generic hook, an outcome promise and duplicate drafts are refused at send with a named reason. See [Draft checks](#e-outreach-checks).
- **The [Agent builder](#agent-builder)** on **Settings > Agents**: draft, deploy, pause, resume, roll back, and a [Post to Slack step](#post-to-slack) that only proposes the post.
- **[The subscription runner](#subscription-runner):** the built-in agents can run on a person's Claude or Codex subscription, with no API key.
- **[`gtm backup` and `gtm restore`](#backup).** A restore never writes over the live database.
- **New settings pages:** [Security, Website tracking and Worker](#settings-pages).
- **HubSpot import:** a company is a prospect only with evidence, and `crm.sync_preview` shows the first sync before it runs. See [Bring data in](#data-in).
- **One place for credentials:** a key saved in the console works at once, with no restart. See [API keys](#api-keys).
- **Dry Mode explains itself:** each held message names the engine and the switch, and an AI hold covers more model paths. See [Dry Mode](#dry-mode).
- **Setup** is one rail of eight steps, and the scoring card can be edited in place. See [Setup](#wizard).
- **Before you upgrade,** read [Moving to 0.3.2 from 0.3.1](#upgrade-032): operations refuse unknown input keys, enrichment over two records runs as a background job, and the first rescan re-scores every scored account once.

Full notes: [GTM OS 0.3.2](https://ay-automate.github.io/gtmos-releases/release-0.3.2.html). `gtm upgrade --check` says whether your channel offers it.

### What changed in 0.3.1 {#whats-new-031}

- **One person can finish setup.** `gtm setup` asks for no second approver; `--team` opts in. The console, the CLI and MCP all say who approves and why.
- **An agent never stores a key you paste in chat.** An agent that calls `connections.create` or `connections.rotate` gets a request for a person to type the key (`connections.request_secret`).
- **Agents do more directly.** `connections.test`, `connections.preflight` and `crm.sync` run directly with a granted agent key, within per-minute, per-day and per-organization limits. Send `mode: "propose"` for the old proposal. With Dry Mode on, an agent's `crm.sync` is still a proposal. Agents can also lower spend caps, turn Dry Mode on and ask a person for a secret. Raising a cap, turning Dry Mode off, signing, approving and customer-facing actions stay with people.
- **Live email lanes need a postal address.** Sends from a lane without one are refused until you add it.
- **Scores from the stock model are provisional.** They stay below qualified and never drive seeds, enrichment order or outreach. New organizations score only with a signed model.
- **Go live signing.** Applying a change proposes its definitions for signing in one step. Packages can be enabled and promoted in bulk, and matching approvals approved together.
- **A step-up factor** for sensitive grants exists, off by default. It needs `GTMOS_STEPUP_KEY` and an email transport.
- Gong transcripts need the Gong pack, BigQuery pack version 2 needs a project id, and embeddings are not retried by themselves.

Full notes: [GTM OS 0.3.1](https://ay-automate.github.io/gtmos-releases/release-0.3.1.html).

### What changed in 0.3.0 {#whats-new-030}

- **Apps connect inside GTM OS.** Link your integrations account once with a project key, then connect any of about 1,700 apps from **Integrations > Apps**. See [Connect your own apps](#integrations).
- **Many accounts per app.** Add as many accounts of one app as you need. Every row records the account it came from.
- **Honest sync results.** Every read says **data**, **empty**, **unrecognised** or **failed**. A sync is "Succeeded" only when rows came back.
- **Writes are proposals, with a monthly limit.** Writing into an app is a proposal a different person approves. App calls are metered and an owner or admin sets a monthly limit.
- **Outside agents get per-key access.** An agent key reaches only the apps and tools its grant allows. Keys that used the old `composio.*` operations need a grant: see [Moving to 0.3.0](#upgrade-030).

The mapping packs and recipe templates are **beta**: they were not checked against live app accounts. Full notes: [GTM OS 0.3.0](https://ay-automate.github.io/gtmos-releases/release-0.3.0.html).

## How-to guides {#howto}

Each guide gives the goal, the steps, what you should see, and the common errors. "A person does this" marks steps your agent cannot do for you.

### Accounts and team {#team}

Goal: the right people with the right roles.

| Role | Can do |
|---|---|
| `owner`, `admin` | Everything, including approve, reject and execute proposals. Only these roles approve. |
| `member` | Read and write records. Cannot approve or change settings. |
| `builder` | Delegated agency role: everything except approve. |
| Role profile (on top of a role) | Optional narrowing. Built-in profiles are Operator, Ops lead, Exec and Engineer, and you can add your own. A profile is a base role plus operations the person never runs, and the KPIs and actions of their Mission Control. It only ever narrows. Agents act under the profile of the person they act for. |

There is no read-only viewer role. Role profiles live in **Settings > Members** (a Profile column and a **Role profiles** editor). In Setup, saving the operator, ops lead and exec seats assigns the matching profile. Changes to your own profile may only narrow you; widening needs another owner or admin.

1. **Settings > Members**, **Invite a member**: email, role (member, admin or owner), **Invite**. Pending invitations are listed below.
2. Or provision a verified teammate from a terminal (run it yourself, so your agent never sees the password):

   ```bash
   gtm member add --email approver@example.com --password '<password>' --role admin --org <org id>
   ```

3. Stop an agent everywhere: **Settings > Agents**, **Stop agent**. Bring it back there later with **Resume**.
4. Agencies: **Settings > Delegations** lists access granted to an agency org; revoke it there.

Invitations are sent by email. If your instance has no email transport yet, set one up first ([Email for invitations](#email-transport)), or use `gtm member add`, which needs no email.

You should see who approves in **Settings > Safety**, **Who can approve changes**: "A second person must approve" needs at least two people with owner or admin; "I can approve my own changes" lets a solo owner work alone.

Common errors:

- `Role "member" does not hold action.approve`: ask an owner or admin.
- "An action proposed by your own agent must be approved by a different person": the workspace requires a second person, and you created the agent key. A second admin approves, or an owner switches the workspace to "I can approve my own changes".

### Email for invitations, password reset and nudges {#email-transport}

A person does this. Goal: your instance can send its system mail: team invitations, password reset, email verification and setup reminders. This is a different thing from the sending lane you use for outreach (see [Email sending](#email)).

GTM OS does not ship with a mail provider. You choose one for your instance in `.env`. SMTP works with almost any provider, so it is the usual choice.

| Variable | What it does |
|---|---|
| `EMAIL_TRANSPORT` | `smtp`, `webhook` or `none`. Left empty, GTM OS works it out: `SMTP_HOST` set means smtp, otherwise a webhook address for that kind of mail means webhook, otherwise none. If you choose `smtp` without `SMTP_HOST`, or `webhook` without the address, it falls back to none instead of failing. |
| `SMTP_HOST`, `SMTP_PORT` | Your mail server. The port defaults to 587. |
| `SMTP_SECURE` | `true` or `false`. Left empty, implicit TLS is used only on port 465 and STARTTLS otherwise. |
| `SMTP_USER`, `SMTP_PASS` | The login. It is used only when both are set, so an internal relay that accepts mail from a trusted network works without them. |
| `EMAIL_FROM` | The sender address (`SMTP_FROM` is also read). With neither set, mail goes out from `no-reply@localhost`, which a mail server will usually refuse, so set it. |
| `RESET_PASSWORD_WEBHOOK_URL`, `VERIFICATION_EMAIL_WEBHOOK_URL`, `INVITATION_EMAIL_WEBHOOK_URL`, `OPERATOR_NUDGE_WEBHOOK_URL` | The webhook route, one address per kind of mail. GTM OS posts JSON with the recipient, the action link, the subject, the text and the kind of mail, and your service sends it. The generated `.env` lists the first three; add the nudge one by hand if you use it. |

1. Set the variables in `.env`, for example:

   ```bash
   EMAIL_TRANSPORT=smtp
   SMTP_HOST=smtp.example.com
   SMTP_PORT=587
   SMTP_USER=postmaster@example.com
   SMTP_PASS=<password>
   EMAIL_FROM=GTM OS <no-reply@example.com>
   ```

2. Run `gtm up` again so the containers are recreated with the new values (changes to `.env` apply only then).
3. Check it: `gtm doctor` lists the email transport. Then invite a teammate in **Settings > Members** and confirm the mail arrives.

You should see the identity email transport as live in `gtm doctor`, and an invitation reaches the invited address.

#### What breaks without it

- **Invitations** and **email verification** need a transport. A person who signs up and is never sent a verification mail cannot accept an invitation meant for them.
- **Password reset** mail is not sent, so people who forget a password cannot reset it themselves.
- **Setup reminder emails** to your own team (operator nudges) are not sent. The reminder still appears in the console, and the nudge says email is not configured.
- The instance still starts and the first owner can be created, because a missing mailer never blocks setup. Each skipped mail writes a warning with the recipient and the kind of mail to the API log. The link itself is never logged by the release images, because a reset or verification link is a secret.
- A mail server that is configured but broken is an error you will see, unlike a missing one.

Without email today, add a teammate with `gtm member add` (see [Accounts and team](#team)). It creates a verified account without sending anything.

> [!NOTE]
> This is not the daily update or open-ask reminder mail. Those use the organization's own Resend connection (see [Run the system day to day](#day-to-day)), not these variables.

Common errors:

- Nothing arrives and the API log says "no email transport is configured": `SMTP_HOST` (or the webhook address) is empty in the running container. Check `.env` and run `gtm up` again.
- `EMAIL_TRANSPORT=smtp` set but still no mail: `SMTP_HOST` is missing, which downgrades the transport to none.
- Mail is rejected by the provider: the `EMAIL_FROM` address or domain is not allowed to send through that server.

### Connect your tools {#connect}

Goal: every engine you use has what it needs. **Integrations** is one hub with five tabs.

| What | Where |
|---|---|
| Your own apps (CRM, Slack as an app, Typeform, Stripe, Ahrefs, Search Console and more) | **Integrations > Apps** |
| Model keys, the monthly spend cap, the subscription runner, agent keys | **Integrations > Agents** |
| What each engine still needs | **Integrations > Needs** |
| Proposals waiting for a person's signature | **Integrations > To sign** |
| looot, MCP servers, LinkedIn sending (the Messaging add-on, Unipile), AI visibility vendors, other stored connections | **Integrations > Other** |
| Google or Microsoft mail, calendar, Search Console, GA4, Google Ads | **Settings > Connected accounts** |
| Slack channels, member matching, agent posts | **Settings > Slack** |

Keys are sealed on save and never shown again. Connecting needs an owner or admin. An agent never stores a key you paste in chat: it sends you a one-time link to type it. Sign-in buttons (OAuth) always need a person to click.

#### The Integrations page

- **Apps** leads with the apps you named in Setup, then a grid you can search. Tools that connect only natively live on the **Other** tab.
- The **Slack** card on Apps says what it does: "Posts alerts only. Agent Slack steps and channels need the Slack install in Settings > Slack."
- **Needs** groups what the engines read into **Required now**, **Optional** and **Not used by an engine in use**, with what needs each one and its coverage. From 0.3.2, an engine in Dry Mode no longer makes its connectors required.
- Connectors with no native card yet (Instantly, lemlist, Smartlead, Gong, Mixpanel, Amplitude) connect as apps in **Integrations > Apps**.

### Connect your own apps (integrations) {#integrations}

A person does this. Goal: GTM OS can read and act in your CRM and other apps. Integrations are never used to buy data (that is looot).

1. **Integrations > Apps.** Link your integrations account once (the banner, see [Quickstart step 6](#qs-6)). Use the project key that starts with `ak_`. A Connect key (`ck_`) is refused, and there is no sign-in to link the account.
2. Search the grid, click an app, click **Connect**. A sign-in opens (the link lasts about 10 minutes) or a form asks for a key. Add a second account of the same app the same way (a warning shows at 10).
3. A personal account is shared with the team only after you confirm the sharing sentence.
4. **CRM of record:** open the connected CRM app, choose one account or merge all, choose where changes are written back, then **Sync now**. It then syncs every 6 hours by default.
5. Any other app: open it, **Data**, then map it to the ontology. A person can also generate a mapping from a real sample (`integrations.pack.generate`, or `gtm integrations pack generate`).
6. Writes into an app (create a note, update a record) are proposals: a different person approves. The app's **Access** tab shows this month's usage against the monthly limit. An owner or admin sets the limit (`integrations.usage.set_cap`).

You should see the app with a Connected badge, "Connected as" the account's email, and under Data a result per object: **data**, **empty** or **unrecognised**, never a plain "Succeeded" with nothing read.

The ready-made mapping packs and recipe templates are **beta**. Their tool names and answer shapes come from the vendors' documentation and were not checked against live accounts. A wrong guess fails loudly (the install is refused, or the read is "unrecognised"); it never writes guessed data.

Common errors:

- "The project key was not accepted. Paste a valid project key.": paste a new project key.
- "The linked key is a Composio Connect key (it starts with ck_). It does not work here.": paste the project key that starts with `ak_`.
- "... is no longer connected. Reconnect it in Integrations.": open the app and connect again.
- Pipedrive, Meta Ads, LinkedIn Ads, Webflow and some others need your own OAuth app: the connect sheet asks for that app's client details first.
- "Succeeded, read nothing": the app answered with an empty list. Check the account and workspace named in the warning.
- Apps you connected under the old sign-in: connect them again (the banner lists **Apps to connect again**).
- A second sign-in cannot finish: set the verifier address in the project settings once.

### API keys: model, looot, email {#api-keys}

Goal: a model provider and looot are live (and Resend if you send through it).

1. **Model:** **Integrations > Agents**, **Model connections**, or Setup, step **Connect your AI**. Paste the key and click **Test and save**. Anthropic, OpenRouter, OpenAI and Gemini work. At least one model is required, or the [subscription runner](#subscription-runner), or your own agent connected over MCP.
2. **looot:** **Integrations > Other**, the looot card.
3. **Resend:** only if you send email through it rather than a Gmail or Microsoft 365 mailbox.
4. Your agent can also ask for any of these: it calls `connections.request_secret` and gives you a one-time link, and you type the key there.

You should see "Passed: the provider accepted the key and answered a test call." and the provider as connected in **Integrations > Needs**.

> [!CHANGED] From 0.3.2
> A key saved in the console works at once for the capability broker, the signal scan, enrichment and the worker, with no restart. When a console key and an instance `.env` key both exist and differ, the console key wins. A removed connection never falls back to the `.env` key. On 0.3.1 the signal scan and some backends read only the instance `.env`: put the key in `.env` too (for looot, `LOOOT_TOKEN`), keep the console connection, then recreate the api, worker and mcp containers with `docker compose --env-file .env -f docker-compose.yml up -d`.

OpenRouter is a model router: one key reaches the models of many vendors (named `<vendor>/<model>`). Semantic search needs an OpenAI, Gemini or OpenRouter key; Anthropic has no embedding model here. Without one, search is full-text only.

Common errors:

- Do not put keys in `instance/.env` after install to fix a console problem: env changes apply only when containers are recreated.
- looot `402 insufficient_balance`: top up your looot balance.

### Google and Microsoft accounts {#google}

A person does this. Goal: mail and calendar sync, sending from your mailbox, and Search Console, GA4 and Google Ads data.

1. **Settings > Connected accounts**.
2. Choose **Google** or **Microsoft**, tick the features (Read mail, Send mail, Calendar; Google also Search Console, Google Ads), connect and accept the consent screen.
3. For Search Console, GA4 and Google Ads, click **Use for org** on the Google account. Those read through the org default account.
4. Ask your agent to set the Search Console property, or give it: `sc-domain:example.com` or `https://www.example.com/`.

You should see the account marked **Connected** and **Org default**. Mail and calendar sync every 10 minutes by default and log activity with known contacts. **Sync now** forces a sync.

Common errors:

- `NOT_CONFIGURED` "Google Search Console is required for SEO & GEO": connect Search Console here (or as an app, with its three signed recipes) and set the property.
- "Needs reconnect": click **Reconnect**.

### Slack {#slack}

A person does this. Goal: alerts, approvals and agent posts reach your team in Slack.

1. **Settings > Slack**, connect the workspace and accept the consent. The instance needs `SLACK_CLIENT_ID` and `SLACK_CLIENT_SECRET` (without them the connect button stays off), and `SLACK_SIGNING_SECRET` for anything Slack sends back.
2. **Channels**: search, join, or **Create** a channel with the GTM OS bot in it.
3. **People matching**: **Match by email** links members to Slack users; fix the rest with **Set match**.

You should see **Connected workspace** with the bot user and granted scopes.

Slack reaches GTM OS in two ways, and they do not do the same things:

| Slack feature | Install on Settings > Slack | Slack as a connected app |
|---|---|---|
| Alerts and notifications in a channel | Yes | Yes, without buttons |
| Approve or reject from the message | Yes, needs `SLACK_SIGNING_SECRET` | No, links to the console |
| The `/gtm` slash command | Yes, needs `SLACK_SIGNING_SECRET` | No |
| List, join and create channels; match members | Yes | No |
| An agent's [Post to Slack step](#post-to-slack) | Yes | No |

**Microsoft Teams.** Teams connects as an app in **Integrations > Apps**, signed in by one person, and reads that person's chats and channels. It has no settings page of its own like **Settings > Slack**, so there is no channel or member matching screen for it, and routing notifications go by Slack or email. **CRM > Conversations** lists Teams as one of the reply channels.

### Email sending: domain, lane, mailbox {#email}

Goal: real emails can go out, only through an approved lane and a bound mailbox.

1. **Sender.** Best: a Gmail or Microsoft 365 account with **Send mail** in **Settings > Connected accounts**. Otherwise a `resend` connection (verify your domain in Resend first).
2. **DNS** (a person does this): at your DNS host add SPF (one TXT starting `v=spf1`), DKIM (the record your provider shows at `<selector>._domainkey.<domain>`) and DMARC (TXT at `_dmarc.<domain>`, for example `v=DMARC1; p=none; rua=mailto:dmarc@<domain>`). Check:

   ```bash
   nslookup -type=TXT example.com
   nslookup -type=TXT _dmarc.example.com
   ```

3. **Lane.** Your agent writes the lane (`definition.lane`: daily cap, sending domain, sender postal address, budget). Sign and promote it ([Environments](#environments)).
4. **Activate the lane.** **Engines > Outreach**, **Write a draft**: the **Sending lanes** panel in that drawer has **Activate lane** (with an optional DKIM selector; Resend uses `resend`). Or:

   ```bash
   gtm lane activate <laneKey> --env <envId>
   ```

   `<envId>` is the environment's id, not its name: read it with `env.list`.

   A different person approves and executes it in Approvals (you, when you approve your own changes).
5. **Mailbox.** Bind it when you send: pick it in **Sending mailbox** in the draft drawer or on a new sequence.

You should see SPF, DKIM and DMARC checks in the activation result. In prod all three must pass or activation is refused; dev and staging only warn. New mailboxes warm up by default: 20 a day, then 20 more each day, up to 200.

Before the first live email, check: the sender postal address is set (the consent card in Setup, **Rules and people**), the sending domain passes SPF, DKIM and DMARC, the DKIM selector is right, and the lane was activated through an approval.

Common errors:

- `lane_required` "refusing an un-laned email send": pick a sending lane, and activate it first.
- `mailbox_required`: connect a mailbox with Send mail and pick it.
- `mailbox_daily_cap`: wait, or add mailboxes.
- `sender_address_required` "... has no sender postal address: a live email send must carry one in its footer": approve the address on the consent card in Setup, or propose the lane with `senderPhysicalAddress`, then sign and promote it.
- "lane ... envelope budget exhausted ... re-approval required": activate the lane again, or raise its budget.
- Lane activation refused in prod: fix DNS, activate again.

### LinkedIn through Unipile {#linkedin}

A person does this. Goal: read LinkedIn profiles, inbox and connections, and send LinkedIn steps through the same approval path as email.

1. **Integrations > Other**, the **Messaging add-on (Unipile)** card.
2. Choose the "Unipile version". "Unipile v2 (API key only)" needs the API key only. "Unipile v1 (API key and DSN)" also needs the DSN, your account's API host (for example `apiN.unipile.com:PORT`). Optionally add the LinkedIn account id: a v2 account id starts with `acc_`.
3. Click **Save and test**.
4. Accept the LinkedIn risk, once. LinkedIn may restrict or ban accounts that send automated messages, so LinkedIn sending is off until an owner or admin accepts that. Click **Accept the LinkedIn risk** on the Unipile card, in **Settings > Safety** (High-risk channels), or in **Outreach > Sending lanes**, then **Accept the risk**. It cannot be withdrawn, and after it each LinkedIn send follows your approval policy. It is recorded in the audit log, and there is one acceptance for connection requests and one for messages. A person does it, never an agent. Until then every LinkedIn send is refused, and the control says so.
5. The same panel shows the Unipile webhook address and the header it expects. Point Unipile at it so acceptances and replies arrive at once (an hourly check is the backstop).

To move LinkedIn accounts from v1 to v2, an owner or admin presses **Check accounts** in "Moving LinkedIn accounts from v1 to v2" on the Unipile card, then **Propose the change**. A different person approves it, and v1 keeps sending until then. Seats that match no new account, or more than one, are never changed.

> [!CHANGED] From 0.3.3
> On 0.3.2 the Unipile card takes v1 only (API key and DSN), and the LinkedIn risk is accepted only in the Outreach Sending lanes panel, once a LinkedIn lane exists.

LinkedIn steps in a sequence send through Unipile only as your approval policy allows, within your seat caps, with an accept-wait step after a connection request. A real Unipile account is required, and live sending is not yet verified against one.

### Add your own MCP server {#mcp-servers}

Goal: an internal tool becomes a data source or capability for GTM OS (the opposite direction from your agent's MCP).

1. **Integrations > Other**, **MCP servers** card, **Add an MCP server**: server name (lowercase), server URL (a streamable-HTTP endpoint, usually ending `/mcp`), optional auth header name and value. Credentials go in the header, never in the URL.
2. Test it: the tool catalog loads.
3. A person marks each tool **Read** or **Write (approval)**. An unmarked tool cannot be used.
4. Ask your agent to bind a capability to it, or map its records (see the [example prompt](#flexibility)).

You should see the server marked **Connected** with its tools listed.

Common errors:

- "initialize failed ... did not answer with a JSON-RPC result": the URL is not an MCP endpoint (often missing `/mcp`).
- `FORBIDDEN` "no declared effect": mark the tool Read or Write.

### Required connections and readiness {#required}

Goal: know what is live and what is missing.

1. **Integrations > Needs**: **Required now**, **Optional** and **Not used by an engine in use**, with what needs each provider, its coverage and when it was last read.
2. From a terminal:

   ```bash
   gtm doctor --strict
   ```

Exit code 0 with `--strict` means every needed item is live. A model provider is always required; looot while you use Signals or Enrichment; a sender while you use Outreach; Search Console while you use SEO & GEO. An applied blueprint makes its declared connections required. Readiness says "live" only when a real call can run.

### Connect Claude Code, Codex or any MCP agent {#agent}

Goal: your agent talks to GTM OS through MCP with its own key, acting for you.

1. **Settings > Developer**, **Connect Claude Code / Codex**: choose the coding agent, an agent name and the Full GTM engineer preset, then **Create agent key**. Copy the key now: it is shown once. The page also shows the org id, the MCP endpoint and setup snippets. **Integrations > Agents** also has **New agent key**.
2. Or from a terminal with your owner session (`gtm login` first):

   ```bash
   gtm token create --name claude-code --client claude-code --preset full-gtm-engineer --expires-days 90
   ```

3. Put the key in your environment, never in a file.

   Windows PowerShell (persistent; then open a new terminal):

   ```powershell
   [Environment]::SetEnvironmentVariable('GTMOS_AGENT_TOKEN', '<agent key>', 'User')
   ```

   macOS or Linux: add this line to `~/.zshrc` or `~/.bashrc`, then open a new terminal:

   ```bash
   export GTMOS_AGENT_TOKEN='<agent key>'
   ```

4. In your workspace folder, connect it to the instance (writes `.mcp.json` with `Bearer ${GTMOS_AGENT_TOKEN}`, `AGENTS.md` for Codex, `.claude/` and `docs/gtmos/`):

   ```bash
   gtm init --url http://127.0.0.1:3001 --key <agent key> --yes
   ```

5. Restart the agent in that folder. In Claude Code run `/mcp`.
6. Later, pull fresh docs, skills and subagents from your live org (files you edited are kept):

   ```bash
   gtm init --refresh --yes
   ```

You should see **gtmos** connected in `/mcp`. The agent's first call is usually `gtm_describe`.

| Your agent can (Full GTM engineer) | Your agent cannot, by default |
|---|---|
| Everything an owner or admin does in the console: records, custom fields, pipelines, definitions (proposed), research profile and settings, CRM settings, workflow flags, connection tests, MCP servers, syncs, scans, blueprints, proposals. It can turn Dry Mode on and lower spend caps. | Approve, reject or execute; sign definitions or publish ontology changes; store a key typed in chat; create keys, agents, roles or members; click OAuth consent (it gives you the link); turn Dry Mode off; raise a cap; mark MCP tool effects; turn on research auto-apply. |

Presets are `full-gtm-engineer`, `strategist`, `revops`, `sales`, `read-write` and `read-only`. Codex and other clients default to `record.read`, `record.write`, `engine.configure`. Choose the Full GTM engineer preset if they should manage connections too.

> [!CHANGED] From 0.3.2
> An agent key that holds an app's grant can read that app's proven read-only tools whatever the app's category label says. Writes, destructive and unclassified tools, tools that reach an address, free text sent to a search tool, and the people-data, enrichment, lead generation, web search, scrape, browser and model categories stay refused. On 0.3.1 such reads are refused with `agent_denied_tool` ("its app is in the category ..."): an owner or admin, signed in as a person, calls `integrations.tool_policy.set` for that tool, which is a person's decision. The console cannot do this: its tool editor sets only the effect class and on or off.

Common errors:

- `UNAUTHORIZED` "No valid session or agent token": the variable is missing, wrong, revoked or expired (`gtm token create` keys last 90 days unless you choose otherwise). Create a new key, set it, restart.
- MCP tools fail after an upgrade or a restart of the stack: wait until the stack is healthy, then in Claude Code type `/mcp`, pick gtmos and reconnect. If the tools do not come back, restart the coding agent. The key stays valid unless it was rotated or revoked.
- "This agent key does not hold the "engine.configure" scope": create a new key with the Full GTM engineer preset.
- "GTMOS_TOKEN holds an API key. Keys cannot mint keys": use `gtm login` and its session token.
- `gtm init` warns that `.mcp.json` held a literal key: it rewrote it. Revoke that key (`gtm token revoke <key-id>`) and use a fresh one.

### Skills, subagents and agents {#skills-agents}

Goal: know what your coding agent arrives with, and how GTM OS runs agents of its own.

| What | What it is | How you get it |
|---|---|---|
| **Skills** | 107 task playbooks your agent loads when they fit (setup, onboarding, each engine, each data tool, SEO, ads and more). | `gtm init` installs them. The skills release is pinned and checked against a checksum manifest, and a copy is bundled for offline use. |
| **Role subagents** | 11 specialists you can ask for by name, such as `gtm-operator`, `revops-analyst`, `deal-reviewer`, `sales-researcher`, `content-strategist`, `seo-refresher`, `customer-success-manager`, `competitive-analyst`, `ads-analyst`, `data-steward` and `eval-reviewer`. | Written to `.claude/agents`, `.agents/agents` and `.codex/agents` by `gtm init`. |
| **Builder subagents and slash commands** | The architect, ontology designer, play builder, connector wirer and others behind `/build-gtm-system`, `/go-live-check` and the rest (see [Customize anything](#flexibility)). | `gtm init`. |
| **Organization agents** | Agents that run inside GTM OS on a trigger: a schedule, an event or a manual run. A triggered run knows which event or occurrence it is running for. | Installed when you turn on a pack in **Settings > Agents**, under **Agent packs**. They follow the same governance as any agent you register. |

#### The organization agent packs

| Pack | Agents | Starts when |
|---|---|---|
| CRM (`stdlib/pack.crm-agents`) | inbound responder, meeting prep, follow-up, pipeline review, deal desk | a form is submitted, a meeting is booked, a transcript is ingested, Mondays 07:00 UTC, a deal changes stage |
| Revenue (`stdlib/pack.revenue-agents`) | signal watch, routing steward, scoring steward, reply triage | weekdays 07:00 UTC, hourly 09:00 to 17:00 UTC on weekdays, Mondays 05:00 UTC, a reply is received |
| Data (`stdlib/pack.data-agents`) | enrichment, data steward | Mondays 06:00 UTC; nightly 02:00 UTC and when an account is created |
| Growth (`stdlib/pack.growth-agents`) | SEO and GEO watch | daily 06:00 UTC |
| Ops (`stdlib/pack.ops-agents`) | onboarding guide, ops copilot (read only) | only when you run them |
| Core (`stdlib/pack.core-agents`) | SDR, account research | a verified funding, hiring or intent surge signal; or when you run it |

The Insight agents pack is described under [AI model](#ai-model).

They read, draft and propose. By default, every send, CRM write, merge and publish they propose is approved by a person, the claims gate checks the content, and Dry Mode ends at the draft. They cite the records behind what they say. They never run a paid enrichment themselves: they quote the cost and hand it to a person. Turning a pack on or off is a proposal that goes through **Approvals**. Turn on `stdlib/pack.core-skills` before the core agents, because they use its skills. Pack agents that start on a trigger keep the storm guards: no bulk sources and the default fire cap.

1. After you upgrade the CLI, take the newest skills and subagents in each project folder:

   ```bash
   gtm init --refresh
   ```

   Skills and agent files you edited are kept.
2. Ask for a role by name, for example "gtm-operator, brief me on today" or "deal-reviewer, review the deals closing this month".
3. Watch, pause or stop agents in **Settings > Agents** (see [the Agent builder](#agent-builder)). An evaluation pass by `eval-reviewer` shows what organization agents did before you widen their autonomy.

You should see the role subagents in `.claude/agents`, and no stale Harness line in `gtm doctor`. An operation that spends money inside itself is never granted to an agent skill.

Your agent reaches GTM OS over MCP with eight meta-tools: `gtm_describe` (always first, it lists every operation), `gtm_query`, `gtm_get`, `gtm_search`, `gtm_act`, `gtm_approvals`, `gtm_lineage` (the audit trail behind one approved or executed action) and `gtm_lineage_trace` (the receipts behind a record's values), plus `search_records` for ranked search. Everything the console does is an operation, so console and MCP stay in step. The agent proposes. By default, a person approves.

### The Agent builder {#agent-builder}

**Settings > Agents** is the Agent builder.

- Every agent is a card of the same size with its status (draft, active, paused or stopped), its version, and its runs and cost over the last 30 days.
- Each card has the one button that fits its state: **Deploy** for a draft, **Pause** for an active agent, **Resume** for a paused one, **Restart** for a stopped one. A button is switched off, with the reason shown, for a role that may not use it.
- **New draft agent** creates an agent that runs nothing (no key, no trigger) until its spec is signed and an owner or admin who is a person deploys it. Deploy refuses unless the spec is published and signed in the live environment.
- **Versions and cost** opens the history: each version, the spec version it ran on, who changed what and why, a rollback to any earlier version with a reason (the spec comes back with it, or nothing changes), what a draft still needs before it can go live, and spend per day and per run.
- **Pause** is a reversible hold, separate from **Stop agent** (the kill switch). A paused agent starts no run and its triggers and keys are refused. Events and scheduled runs that arrive while it is paused, a draft or stopped are skipped with a recorded reason. They are not replayed after it resumes.
- Reviving an agent that was never deployed returns it as a draft, never as active.
- Pause, resume and rollback are never done with an agent's own credential.

The same lifecycle is available as operations: `agent.register` (with `draft: true`), `agent.deploy`, `agent.pause`, `agent.resume`, `agent.rollback`, `agent.history` and `agent.cost`.

#### Post to Slack step {#post-to-slack}

In **Versions and cost** you can give an agent a **Post to Slack** step.

1. Pick the channel from your connected Slack workspace. It needs the install on **Settings > Slack**, and a channel the GTM OS bot is not in cannot be picked.
2. Write the message. The page lists the tokens you can use under the message box (the run summary, the result, the agent and the run), and **Preview with sample values** shows the result.
3. Save. Saving sends one proposal that keeps the rest of the agent's spec. Nothing changes for the agent until it is approved and live.

When a run completes and passes its checks, the step proposes the post through `slack.post_message`. It never posts on its own. Dry Mode drafts it, and a different person approves it in **Approvals** and runs it. An agent cannot approve its own post. **Allow @channel, @here and group mentions** is off by default. The caps are 10 proposals per agent per hour and 200 per organization per day. A paused or stopped agent posts nothing.

A live Slack post from an agent was not verified against a real workspace before release.

### Run the built-in agents on your subscription {#subscription-runner}

Goal: the built-in agents (insights, the setup assistant, chat, the agent loop) use a Claude or Codex subscription a person already pays for, with no API key.

1. On a computer you use, install the vendor CLI and sign in with your subscription: Claude Code (`claude`, then `/login`) or Codex (`codex login`).
2. An owner or admin opens **Integrations > Agents**, **Use a subscription (no API key)**: pick the CLI, read the notice, tick the box, click **Turn on**. Then **Create a runner key** and copy it: it is shown once.
3. On the computer with the CLI:

   ```bash
   gtm runner login --api-url <your API address> --org <organization id> --vendor claude
   gtm runner doctor
   gtm runner run
   ```

   Paste the key when asked. `gtm runner doctor` checks the CLI, its sign-in and the runner key, and prints how to keep the runner running as a service. Run it as your own user, never as root or SYSTEM.
4. The card shows **Runner online**. Click **Check it now** (the operation `model.runner.verify`): it sends one small test request. Setup and `model.status` say the subscription is verified only for 6 hours after a passed check, and only while a runner is online.

How it behaves:

- An API key for a kind of work still wins, unless the owner picks **Subscription first**.
- Calls on the runner are booked at $0 with the cost source "subscription". The caps on the card are tasks per 24 hours (default 200) and tasks at once (default 2).
- The runner key holds only the `model.runner` scope: it can pass model requests and nothing else. Only a signed-in owner or admin can create it. An agent never can.
- The CLI gets the text of one request: no GTM OS key, no tool, no MCP server, and its own tools turned off in an empty temporary folder.
- If Dry Mode holds AI calls ([the AI hold](#dry-mode)), the check is held too.

Honest limits: it uses one machine's CLI login, so calls fail with "no runner seen" when that machine is off or signed out. The vendor's rate limits and terms on automated use apply to you. It handles text only. A residency or zero-data-retention rule in your compliance profile refuses it. Answers are slower than an API call, and one CLI vendor runs at a time per organization. The live runner smoke test was not run before release.

### AI model and recommendations {#ai-model}

A person does this. Goal: connect a model so GTM OS can write recommendations from your numbers and label titles, industries, signals and replies. It is the first real step of Setup.

1. Open Setup, step **Connect your AI** (an owner or admin), or **Integrations > Agents**. Paste a model key: Anthropic or OpenRouter first, OpenAI and Gemini also work. A person types the key, never an agent. GTM OS seals it, tests it, and publishes a default model policy when none exists. A teammate may need to approve that policy. The step shows which way your AI works (API key, subscription, or none yet) and whether a runner is online.
2. Set a monthly cap (**Monthly spend cap** on **Integrations > Agents**, or `model.budget.set`, an owner or admin, a person). A call that would pass the cap is held for a budget approval. With no cap, spend is bounded only by the per-call limits.
3. Turn on the **Insight agents** pack in **Settings > Agents** (or accept the Setup step that proposes it). It goes through Approvals.

- **No model, no recommendation.** The console shows an **AI not connected** warning wherever recommendations are expected. Open it for the ways in: a model key, the [subscription runner](#subscription-runner), or your own agent over MCP (`recommendation.context` and `recommendation.submit`). There is no rule-based fallback.
- **Code decides what is kept.** Each recommendation must cite numbers present in your data, use an allowed action and pass your tiers and caps. The agent never accepts, dismisses, acts or approves. A person accepts, and approvals work as before.
- **Labels.** **Settings > Classification** (owner or admin) shows how much is labeled and takes corrections. A person's correction wins. Imports never wait for the model.
- **Limits.** Members below owner or admin are limited to `GTMOS_MODEL_CALLS_PER_MINUTE` model calls per minute (default 60). Output tokens are capped per task class.
- **Plain errors.** A failure from the AI model reads in plain words; the raw provider text stays under "Technical details".

You should see your key as connected and your spend against the cap in `model.status`, and the warning is gone.

### Setup {#wizard}

A person does this. Goal: turn what your company already knows (answers, website, connected data, documents) into the definitions your engines run on. Open **Setup** in the console. Your agent can run the same steps over MCP (say "set up GTM OS for my company") and you can take turns: what one saves, the other sees.

Setup is one rail of eight steps. Its section "Before your first draft" lists everything still between you and the first dry-run draft, with who does each item and a link to where it is done; the rail, Mission Control and the sidebar badge count from that one list (see [Setup in order](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#setup-list)). With no website, use "No website yet? Describe your company" in step 3.

Setup is one rail of eight steps:

| Step | You do |
|---|---|
| 1. Welcome | Start. |
| 2. Connect your AI | Paste a model key or turn on the subscription runner, and set a monthly cap (see [AI model](#ai-model)). |
| 3. Your company | Company profile, team size, an optional private ARR band, where you sell, your sales cycle and motion, what a deal is worth, up to three pains and a few free answers. Suggested first engines. |
| 4. Starting point | Pick what fits from what GTM OS can see (the suggestions show the facts they rest on). |
| 5. Connect your data | See real coverage per source, connect sources, **Pull now**, and send access requests to the people who hold the keys. Each missing grant becomes a numbered open ask. |
| 6. Your definitions | Upload setup documents (ICP notes, stage definitions, pricing, brand voice, suppression lists, a DPA). Review each drafted card with its evidence: edit, skip or approve. |
| 7. Rules and people | Buying roles, consent per channel, trust rules (Dry Mode, caps, quiet hours), autonomy per engine, who approves, seats and role profiles. |
| 8. Build and launch | Check engine readiness, run the build and follow its live log, shape the 90-day plan, refresh the operating-system brief, preview and run **Launch**. |

#### Rules that hold on every step

- **No invented values.** Every suggestion shows the facts it rests on: an answer you gave, a page of your site, a document, a real count from a connected source. A value nobody knows yet stays empty and becomes a numbered open ask with an owner. With no model configured the page says so and fills only what the data supports.
- **Every saved answer changes engine behavior.** A card is published through the operation that owns that definition, with the same permissions, approvals and audit as anywhere else.
- **The proposer never approves** in a team workspace. Change sets, journeys, blueprints and promotions go through Approvals, and definitions are signed by someone other than the proposer.
- **It says what is true.** A step can be marked done only while the facts it needs hold, and the last step cannot finish until Launch has signed, proposed or promoted something.

#### Good to know

- **The scoring card can be edited in place.** You can change each signal's points and how many days it takes to fade, group signals that are alternatives so only the best one counts, and list several ways to match your ideal customer profile. The card only proposes the change; a person approves it.
- Documents: PDF with text, Word, Excel, CSV, JSON, Markdown and text, up to 10 MB each and 50 per organization. Scanned PDFs and images are refused with the reason. Suppression lists, a DPA and any file with emails or phone numbers are restricted: only owners and admins read their text, and they are never sent to a model.
- The ARR band is private: only a human owner or admin sets or reads it, and it is hidden from agents.
- Cards approved on **Connect your data** and **Your definitions** land in `dev`. **Launch** is human only: it signs and promotes the setup definitions and turns an engine live only where its autonomy card says so.
- Seats narrow what a role may do and never widen it. **Never put the sole owner in the Operator or Exec seat.** GTM OS refuses any change that would remove the last person who can still run the build, approve cards and launch.
- If Setup says someone else changed the session, re-read it and redo the step.

You should see every step done, the build log ending with "ready", and the [first-win card](#first-win) lighting up its first milestones.

Common errors:

- A card is refused with a list of issues (for example an ICP with no rules and no closed-won deals): fill it with your own criteria, or skip it for now.
- The revenue card offers only connected revenue sources. With none, it opens the ask "Connect a CRM with deals or Stripe".
- The do-not-contact card is empty after an agent drafted the cards: an owner or admin redrafts it, because only they can read the restricted documents.

### Build your GTM system with your agent {#build}

Goal: a full, customized setup from one conversation.

1. Run `/build-gtm-system` (optionally with a goal, for example `/build-gtm-system B2B SaaS sales-led, outbound + SEO`).
2. Answer the discovery interview, asked in batches: business and offer, ICP and tiers, personas, markets and compliance, channels, CRM and tools, data volumes, team and who approves.
3. Claude reads the live state, recommends the closest general blueprint with a reason, and applies it in `dev`.
4. Engine by engine (data first, then Qualification, routing and plays, then Outreach, SEO & GEO, Ads), it explains, shows defaults, asks only what matters, writes the definitions, and verifies live.
5. You approve proposals, then go live with [sign and promote](#environments).

You should see each engine reported as verified, decisions in `.claude/memory/decision-records.md`, and human tasks as Open items in `.claude/memory/setup-status.md`.

The 10 blueprints you can start from: `b2b-saas-sales-led`, `enterprise-abm`, `b2b-saas-plg`, `devtools`, `agency-services`, `b2b-marketplace`, `dtc-b2c`, and the starters `outbound`, `seo`, `full-gtm` (the last two require Search Console). Browse them in **CRM > Blueprints**, **View & apply**.

### Blueprints: what each one sets up {#blueprints}

Goal: pick the closest general template, know what it creates and which connections it makes required. A blueprint seeds a whole motion (personas, segments, scoring, suppression, bindings, lanes, plays, metrics) in one change set. They are general templates: start from the closest and customize, never one per customer.

| Blueprint | What it sets up | Engines | Required connections |
|---|---|---|---|
| `b2b-saas-sales-led` | The classic sales-led motion: an enterprise ICP, firmographic and intent scoring, a human-run outbound lane with deliverability guardrails, an opportunity pipeline on a compliance floor, and identity resolution. | CRM, Enrichment, Outreach, Research, Qualification, Signals | Model provider, looot, email sender, CRM. Optional: LinkedIn seats, booking calendar. |
| `enterprise-abm` | A named-account motion: a hand-picked target list, a buying committee rather than a single lead, account-level intent and engagement scoring, a multithreaded lane, an account journey, and research across web, news, pages and people. | CRM, Enrichment, Outreach, Research, Qualification, Signals | Model provider, looot, email sender, CRM. Optional: LinkedIn seats, booking calendar. |
| `b2b-saas-plg` | Self-serve product-led growth: product-qualified signals (activation, seat expansion, usage surge, plan limits) and a low-touch nurture lane that engages a person once an account crosses the bar. | CRM, Enrichment, Outreach, Qualification | Model provider, looot, email sender. CRM optional. |
| `devtools` | A developer-first motion where signups and API usage are the signal: adoption scoring (API usage growth, team spread, production keys, repo activity) and a help-first DevRel lane. | CRM, Enrichment, Outreach, Qualification | Model provider, looot, email sender. CRM optional. |
| `agency-services` | An agency selling done-for-you services to small businesses: outside-in scoring (ad spend, weak web presence, review velocity, marketing hiring) and a high-volume services lane with strict suppression and a tight bounce guardrail. | CRM, Enrichment, Outreach, Research, Qualification | Model provider, looot, email sender. Optional: CRM, booking calendar. |
| `b2b-marketplace` | A two-sided marketplace: a supply acquisition lane, a second segment and a liquidity metric for the demand side, scoring that favours providers who fulfil fast at quality. | CRM, Enrichment, Outreach, Research, Qualification | Model provider, looot, email sender. CRM optional. |
| `dtc-b2c` | A consumer lifecycle motion: scoring on recency, frequency and basket value, a lifecycle email lane (welcome, replenish, win-back) with strict consent and suppression and a tight complaint-rate guardrail, and ad pacing gated by unit economics. | Enrichment, Outreach, Performance Ads, Qualification | Model provider, looot, email sender, ad platform (Google Ads or Meta Ads). |
| `outbound` | A generic zero-to-running outbound starter: persona and segment, scoring on researched signals, suppression, an email lane, account enrichment and the plays that run it (first touch, daily rescore, weekly enrichment). | CRM, Enrichment, Outreach, Research, Qualification | Model provider, looot, email sender. Optional: CRM, LinkedIn seats. |
| `seo` | A search and generative-engine starter: tracked pages, freshness monitoring, a daily audit play, AI-answer visibility (ChatGPT, Perplexity, Gemini, Copilot, Google AI Overview), and Google rank and keyword data. | CRM, Search | Search Console, model provider, looot. |
| `full-gtm` | Every built engine on one shared foundation (identity, pipeline, compliance, suppression): scoring, signals and research, enrichment, identity and data quality, outreach, CRM sync, SEO and GEO, and performance ads. | CRM, Enrichment, Outreach, Performance Ads, Research, Qualification, Search, Signals | Model provider, looot, email sender, CRM, ad platform, Search Console. Optional: LinkedIn seats, booking calendar. |

"Model provider" means Anthropic, OpenAI, Gemini or OpenRouter. "Email sender" means Gmail, Microsoft or Resend. "CRM" means HubSpot, Salesforce or a CRM connected as an app. Applying a blueprint makes its declared connections required in readiness, and optional ones are listed without being required.

Creating a motion from a template keeps your signed scoring model, ICP threshold, lane caps, monitors and other definitions, and lists what it kept. Replacing one is an explicit opt-in (`overwrite`).

#### Blueprints on the command line

| Command | What it does |
|---|---|
| `gtm blueprint list` | The catalog: the installable blueprints and the generic starters, offline. |
| `gtm blueprint show <id>` | One blueprint's motion and the resources it seeds, offline. |
| `gtm blueprint upstream --org <id>` | Which blueprint and version your organization derives from (reads your instance). |
| `gtm blueprint upgrade <id> [--to <file>] [--from <file>] --org <id> [--env <env>] [--dry-run] [--yes] [--allow-breaking]` | A reviewable diff from the installed blueprint to the new one, never a clobber. Without `--yes` it applies nothing. With `--yes` it proposes a change set that goes through Approvals. A diff that removes a resource needs `--allow-breaking`. |

To start from a blueprint, `gtm plan --from <id>` previews it and `gtm apply --from <id> --env dev` proposes it. Once it is approved, you sign and promote the definitions (see [Environments and going live](#environments)). A search blueprint needs `--gsc-property` on a live instance.

### First wins and operator nudges {#first-win}

Goal: always know the next useful step, based on what really happened in your workspace.

1. Open **Home** or **Setup**. The first-win card lists the milestones: your AI model is connected and tested, your instance is ready, you connected your first data source, your first sync finished, a person signed your first definition, your first dry-mode draft was produced, your accounts have fit scores, a second person approved a proposed action, and your first live message went out.
2. Each open milestone says what to do next. A fact GTM OS cannot read reads "unknown", never a guess.
3. Ask your agent "what is my next first-win step?" for the same answer.

Milestones are computed from events and from the live state of your workspace, never from clicks. The "a second person approved" milestone also reads the approvals already recorded.

> [!CHANGED] From 0.3.2
> An app connected through **Integrations > Apps**, and a source with a completed sync, count as connected, so "No data source has been connected yet." no longer shows while a CRM is live. On 0.3.1 that message and an unticked milestone can appear for an app connected through Integrations: open the app and run **Sync now**; the CRM still works.

#### Operator nudges

- Owners and admins get an **in-app nudge** when something needs them.
- **Email is opt-in.** Each person turns it on in their own notification preferences. Every email carries a signed unsubscribe link that works without signing in, and nobody gets more than one a week.
- If email is not configured on the instance, the nudge says so plainly instead of pretending it was sent. `gtm doctor` shows the email transport as an optional line.
- An owner or admin can invalidate every earlier unsubscribe link (`notification.preferences.revoke_links`, a human-only operation).

#### Does your harness match?

`gtm init` records which CLI, which skills release and which operation list it generated your project files from. `gtm doctor` compares that with what is running and reports a stale harness with the fix: `gtm init --refresh`. A project created before 0.2.5 reads "unstamped", which is informational.

### Customize engines {#customize}

Goal: the engines follow your rules, not the defaults. Ask your agent in plain words; it edits the definition in `dev`, and you sign and promote it. For engine-by-engine knobs, prompts and checks, see the [engineer guide](https://ay-automate.github.io/gtmos-releases/gtm-engineer-guide.html).

| What | What changes | Where you check it |
|---|---|---|
| Scoring model | `definition.scoring_model`: key `default` (signal weights, qualified and review thresholds), key `icp_fit` (firmographic fit; always set your own), key `signals` (half-life, hot and warm). Scoring also proposes new versions from outcomes (see [Qualification](#e-score)). | Company page, Why this score; **Engines > Qualification** |
| Routing | Territories, team capacity (caps per type, weights, out-of-office, stickiness) and the handoff's owner pool. There is no routing definition kind. | **Engines > Routing** |
| Plays | `definition.play`: trigger (manual, event, schedule, metric, webhook, segment), steps, guardrails | **Engines > Plays**, **Operate > Runs** |
| Lanes and sequences | `definition.lane` (daily cap, checks, budget, sending domain, sender postal address); `definition.sequence` (ordered steps, waits, send windows, A/B variants, exits); sequences with a lane and mailbox | **Engines > Outreach**, Results, Sequences |
| Unit economics | `definition.unit_economics`: the target the ads engine paces and allocates toward (target CAC or ROAS, or a payback limit with gross margin) | **Engines > Performance Ads** |
| Brand voice | `definition.brand_voice` key `default` (tone, preferred and avoided words, and lines a draft must carry per channel) | Drafted messages |
| Workflow automation | Qualified-account handoff (owner, follow-up task, enrol in sequence) and signal reactions (re-score, route, enrol, alert). On by default. | **Settings > Workflow automation** |
| Research agent | Workspace profile, enabled, auto-apply verified facts, daily budget, re-check days, meeting-prep lead time | **CRM > Research**, Settings |

Simulate a play before it runs (zero writes):

```bash
gtm play simulate <playKey> --env dev --since 30d
```

You should see your model version (`definition.scoring_model:default:vN`) when you score an account after sign and promote, not `score.default.v1`. Since 0.3.1, scores from the stock model are provisional: they stay below qualified and never drive seeds, enrichment order or outreach.

Common errors:

- "My change is not used": it is still in dev, unsigned, or you checked another environment. Engines read only signed definitions in the call's environment.
- `CONFLICT` "ChangeSet ... is stale": a newer version landed; ask your agent to re-propose from the current state.
- A change that would overwrite an item another waiting change already writes is refused when it is proposed, with the items named.

### Customize the data model {#data-model}

Goal: track the fields and objects your business needs.

#### Custom fields (companies, contacts, deals)

1. **Settings > Custom fields**, pick Companies, Contacts or Deals.
2. Create a field: label, type (text, long text, number, date, checkbox, select, url, email, phone, user), options for a select, then **Required**, **Show on record**, **Show in tables**, **Allow filtering** and **Allow agent fill** (with instructions) as needed.
3. **Create field**. It takes effect at once, with no approval, and appears on the record page.
4. Know what the two list flags do today: **Show in tables** and **Allow filtering** are saved, but the Companies and Contacts lists do not read them yet. Meanwhile the field works in `records.list` filters and for your agent.

#### Custom objects

1. Check first whether a module already has it (for partners: `stdlib/gtm.partner` in **Settings > Packages**).
2. **CRM > Model**, **Define a custom object**: label, description, fields. **Validate**.
3. A person clicks **Publish**; the change goes through Approvals.

You should see the field on the record page (not yet as a list column or filter) and the object under **CRM > Records**.

Common errors:

- `FORBIDDEN` "... cannot change custom fields (field.create)": the key lacks engine.configure or acts for a member.
- Object keys must start with `custom.`. You can add fields to a built-in object but never redefine its fields.

### Bring data in {#data-in}

Goal: your accounts, contacts and deals in GTM OS, clean and de-duplicated.

#### From your CRM

1. Connect the CRM on the Apps tab, open it, choose the account mode.
2. Preview first: before the first sync, an owner or admin can run `crm.sync_preview`. It says which companies and people would be created or merged into existing accounts (by domain or name), with counts per relationship (prospect, customer, neutral, your own company), and writes nothing.
3. Click **Sync now**.

You should see **Last sync** with counts. The status line says per object "N read, M mirrored (new, updated, already up to date), K not mirrored" with the reason. Records a person archived in GTM OS are counted on their own, not as unchanged. A run reads up to 10,000 records per object ("Truncated" if more).

**Who becomes a prospect (HubSpot).** A new company is a prospect only with evidence: a deal association, a lifecycle stage past lead, a lead a person created, or an assigned owner. It is a customer for a customer lifecycle stage, and other otherwise. Known vendors and notification or newsletter sender subdomains never become a prospect on an owner alone. Your own company (its website domain or name) is created as other. The reason is kept on the record, and existing accounts are never changed. A contact's job title, HubSpot Lead Status and HubSpot owner id are kept as well; the owner id never becomes a GTM OS person.

#### From any other app

1. Open the connected app, tab **Data**, map it to the ontology.
2. Pick a list tool, preview live sample data, map fields to a target (company, contact, deal, signal or a custom object).
3. Propose it; a person signs it (and promotes it if prod should run it); then **Sync now**.

You should see sync counts: created, updated, unchanged, skipped, invalid, unresolved. "Unresolved" means the contact or company is not in GTM OS yet; nothing is invented.

#### From a CSV

1. **CRM > Import**, **What are you importing?**: companies, contacts or deals.
2. Choose the CSV file (or paste it). The first row is read as headers.
3. **Map your columns**, then **Preview**: every row shows Create, Update or an error. For contacts, a `company` column links each contact to an account: GTM OS matches by website first, then by name.
4. **Commit** (owner or admin by default; see [Security defaults](#security)). Large files run in chunks, and files that link contacts to companies run in chunks of 200 rows.

You should see "Import complete" with a result per row. Contacts whose company matched no account, and contacts that matched more than one, are listed so you can fix them. The import never creates accounts. Yes/no and number cells are accepted in typed columns.

#### From looot (lists and enrichment)

Ask your agent, for example "find 50 logistics companies in Germany with 200 to 2,000 staff". It prices the request first and asks before more than about 100 paid calls. Each call is capped (default $0.05); above the cap it waits for an approval.

#### After every import

Run the data-quality pass on **Engines > Merges**, or ask your agent to normalize, backfill domains, scan duplicates and propose merges.

### Use each engine day to day {#engines}

Goal: know which button does what. The engines appear in the console in this order: Signals, Qualification, Outreach, Performance Ads, SEO & GEO, Enrichment, Merges, Plays and Routing. Most open on **Today** (what needs you now) with **Results** beside it. The open Results sub-tab is in the address, so a link to it can be shared. Old engine addresses never dead-end: they open that engine's Today, or the Results section their name suggests.

#### Signals {#e-hot}

The CRM Hot list page is gone. The ranked list of accounts lives on [Qualification](#e-score), and signals have their own engine, first in **Engines**.

1. **Engines > Signals**, **Review**: four numbers (waiting for review, oldest waiting, new this week, verified share), one next step, and a dense list with the evidence beside it. Verify or dispute with the reason typed in place; keyboard shortcuts work. Verifying or disputing is always a person's decision: agents cannot verify.
2. **Evidence** groups the feed by account or person and shows Signal strength: how much recent evidence there is. It drives alerts and enrolment and is not the qualification score. When it cannot be read it shows Unknown, never 0.
3. **Record a signal**: pick the company and the kind, say what happened, give the day it happened and, if you have one, the source link. The signal is saved unverified, the form says from your verification gate whether it counts toward Hot or Warm before someone verifies it (it does not under Strict), and a link opens it in Review. Recording the same signal twice adds nothing.
4. The verification gate is in the page's **Settings**: **Off**, **Hide from sellers** or **Strict** (owners and admins). Under Strict (the default for new workspaces) an unverified signal never scores and never reaches a seller or outreach. Every account is rescored when the choice changes which signals count.
5. **The scan.** The daily looot scan takes 10 accounts per run and spends at most $1 per run by default, least recently scanned first. It skips accounts scanned in the last 7 days and reports "x of N accounts scanned". An owner or admin can start one at once with `signals.scan_now` (up to 500 accounts for that run; the cap still applies) and read it with `signals.scan_status`. Nothing is queued while organization Dry Mode is on, because a scan spends real looot credits, or while the scan is switched off in **Settings > Feature flags** (`signals.scan`). Raise `maxAccounts` or `perRunCapUsd` in that flag, or the org looot budget, to scan more.

> [!CHANGED] From 0.3.2
> Signals is its own engine, and `signals.feed` and `signals.review_queue` list unverified signals for agents and people alike (they still never reach sellers, outreach or scores). The scan rotates through the whole book and skips accounts scanned in the last 7 days. On 0.3.1 the feed and the review queue are on **CRM > Signals**, an agent or MCP client sees an empty feed under Strict (verify in the console), and a same-day rescan repeats the same 10 accounts: name accounts with `accountIds`, or raise `maxAccounts` in the `signals.scan` flag.

Good to know:

- A strong signal does not enrol a contact or alert the owner for a poor-fit account (not qualified, or a hard disqualifier fired). The skip says why.
- Repeated weak evidence does not inflate strength: within one signal kind, contributions are capped at that kind's own weight.
- Every signal date must be a real date, not before 1990-01-01 and not more than 24 hours ahead, on every ingest path. A bad date cell in a source sync is one invalid row, not a failed sync.
- A web result is kept only when it is verifiably about the account, an undated or too-old result is dropped, and one event reported by several outlets in the same week is one signal.

You should see the last scan's result: signals created and spend against the cap.

#### Companies, contacts, deals {#e-crm}

- **CRM > Companies / Contacts**: search, filter, create, bulk actions. The filter menus count how many records hold each value across everything that matches the search, not only the rows loaded. A company page has tabs: Overview (firmographics, score, signals, custom fields), Contacts, Deals, Tasks, Activity, Research, Evidence, Agent.
- A company page shows its **Primary contact**, with a Change control that picks among people who currently work there.
- A timeline row for a synced email or meeting has **View thread** or **View meeting**. The **Auto-log** card on company and contact pages turns on emails and meetings landing on timelines.
- The Companies list shows "Not scored" with the relationship in plain words for accounts Qualification leaves out.
- **CRM > Deals**: pipeline board and table. Edit pipelines and stages in **Settings > Pipelines**.
- **CRM > Tasks**: due today, overdue, done.
- **CRM > Records** shows how many records each built-in kind has. A kind with no total says "Open to see".
- The **Evidence** tab shows where each value came from. A value you edit by hand is never overwritten by automation.

#### Enrichment {#e-enrich}

1. **CRM > Companies**, select rows, choose **Enrich N records** in the bulk actions.
2. Read the cost preview, confirm.

You should see empty fields filled. Spend above the cap shows "This spend needs approval before it runs."

- **Engines > Enrichment**: Today shows the empty fields to fill, stale values to refresh and spend against the monthly cap. Results has **Runs and cost**, **Freshness**, **Providers** and **Extra steps**.
- Every value written carries **when it was verified, a freshness window and a confidence**. Stale values that enrichment owns are re-checked on a schedule. A value you edited by hand is never touched.
- A newer enriched value replaces the one on a record only through an **approval, with undo**.
- A **monthly spend cap** applies, and when money is limited the best accounts are enriched first.
- If a provider is down (unavailable, a timeout or a server error), enrichment moves on to the next provider in the binding instead of stopping. Lookups run with your workspace key; the instance key is only a fallback.
- The headcount step skips an account without a LinkedIn company URL (no call, no spend) and falls back to the company lookup. An organization created earlier keeps the binding it applied until it updates it: `gtm blueprint refresh-check` says whether the lookup is current, and `gtm blueprint refresh-propose` proposes the shipped version (Settings > Definitions shows "Older shipped version" with "Propose update").
- **A paid lookup is not paid twice.** A repeat with the same idempotency key replays the first answer at no cost for 30 days. The same key with different arguments, or while the first call still runs, is refused with `CONFLICT`. A company record that fails the sanity checks counts as a miss and fills nothing.
- **Long runs.** With **Enrichment refresh runs** and **Enrichment step runs** switched on in **Settings > Worker**, a refresh or an extra step run queues as a background run; both are off by default. A queued run that no worker starts within 20 minutes is closed, with nothing looked up or spent.

> [!CHANGED] From 0.3.3
> On 0.3.2 a repeated paid lookup is paid again, and refresh and step runs always run inline. A blueprint applied before 0.3.2 keeps its old headcount lookup until the blueprint is applied again.

> [!CHANGED] From 0.3.2
> A run over more than two records is a background job: the console says "Run queued", and its status and counts appear under Recent runs as it goes. `enrichment.enrich_accounts` returns a run id; read it with `enrichment.list_runs` (`runId`). Each record is saved on its own, so a failed run keeps what was paid for. The worker must run 0.3.2. On 0.3.1 the whole call runs inside one 30 second transaction: enrich a handful of records at a time and check the run log.

#### Qualification (the Score engine) {#e-score}

The Score engine is shown as Qualification in the console. It is a display name only: the engine key `score`, the `score.*` operations and the routes are unchanged, and some operation descriptions and skills text still say "Score".

1. **Engines > Qualification**, **Today**: four numbers, one next-step banner, and the ranked accounts (tabs **Hot list**, **All accounts**, **To create**) beside the **Why this score** panel, with filters. The tile reads "Hot and warm". The hot count on the segment cards is the top band only.
2. **Model and results**: four sub-tabs, **Numbers**, **Learning**, **Approvals and actions** and **Plays**. The open sub-tab is in the address and remembered per person.
3. **Why this score** shows the full calculation: every criterion with the account's value, its sub-score, weight and points, the sum, what moved it before the final score, the band thresholds, and the model that signed it. A criterion with no data says "No data" and what is missing, never a silent 0.
4. Reps flag a score they disagree with (**Flag this score**).
5. The **Learning** sub-tab shows the last run, proposed changes with their evidence and lift, calibration and rep disagreement. Scoring records each verdict, measures what happened afterwards (a positive reply, a meeting, an opportunity, a won deal), and proposes a new scoring model version, which a person approves.
6. Owners and admins rerun every scored account with **Rescan workspace** in the page header. Ask your agent for a preview first (`score.rescan_preview`).

**Only prospects and customers are scored.** An account marked other, partner or former customer stays in the CRM but is not scored, tiered, ranked or counted, and shows "Not scored". A note above the ranked list says how many accounts are left out. Mark it prospect again and it is scored again with its earlier score; stored scores are never deleted. A contact follows its companies.

You should see a verdict (Qualified, Needs review, Not qualified) with evidence. Signals fade by family and age from when the event happened, intent is weighted by who it comes from, hard disqualifiers and negative reply or bounce behavior count, and the ICP default is neutral. The company page shows the stored qualification and no longer scores on every view.

> [!CHANGED] From 0.3.2
> The engine page is **Engines > Qualification** with Today and Model and results, and only prospects and customers are scored. The first rescan after the update re-scores every scored account once, and scores can move: signals now age from the event date, and archived accounts leave the numbers. The upgrade rescore never hands off, routes or enrols anyone. On 0.3.1 the console names the engine Score and scores every account whatever its relationship.

#### Outreach {#e-outreach}

1. **Engines > Outreach**, **Today**: five numbers, one next step, and the lanes of a working day: sends that **May have gone out**, **Steps due**, **New signals**, **Approve** and **Replies**. **Results** has **Overview**, **Replies and lanes**, **Sequences**, **Deliverability** and **What is working**.
2. **Write a draft** (in the page header) opens a drawer: pick the contact and channel, say what the message should do, choose how personal it is, then **Write the draft**. Edit the subject and body.
3. Pick the **Sending lane** and the **Sending mailbox**, then **Propose send**.
4. A person other than you approves and executes it in **Approvals** (you, when you approve your own changes). The Approve lane lets owners and admins approve or reject in place.
5. **Steps due**: **Propose now** drafts that step now and, where the sequence sends through a lane, proposes it. It never sends. **Skip** moves the contact to the next step and **Snooze** moves the due time out by 1 to 14 days (owners and admins, people only; `sequence.step.skip`, `sequence.step.snooze`). Neither drafts, proposes or sends.
6. **New signals**: **Draft from this signal** starts a draft from one verified signal in an active sequence, only if the enrolment checks pass.
7. **Log a touch**: record a call, a LinkedIn message sent by hand, an email, a meeting or a note against a contact. It writes to the contact's timeline and sends nothing.
8. Cadences: **Results > Sequences**, **New sequence** (name, goal, sending lane, sending mailbox). A sequence opens in a drawer. Edit its steps: ordered steps, waits in days or business days counted in the recipient's timezone, send windows, templates or briefs, weighted A/B variants, and exits on reply, unsubscribe, bounce, a booked meeting or a stage change. Enrol people from a company page with **Enroll people in sequence**.
9. Signal plays (funding, hiring, intent) enrol one person per signal into an approved sequence, with a daily cap. Personalization is tiered (1:1, 1:few, 1:many) and grounded in your [proof library](#proof).
10. Reply next steps are proposals, never automatic. Gmail and Outlook delivery-failure reports are applied as hard or soft bounces and never read as replies. Undoing a bounce (`outreach.bounce_undo`) is human only.
11. **Results > What is working** shows reply and meeting rates per group.

**Email and LinkedIn in one sequence.** A sequence takes one sending lane per channel ("Email lane", "LinkedIn lane") in the New sequence dialog and under "Sending lanes" in the sequence drawer. A sequence missing a lane for a channel its steps use is refused, naming the steps. A step a send check holds shows "Held" on the Members tab and on the contact timeline, with the reason and "To fix". Merge `{{custom.<field>}}` for a contact field and `{{account.custom.<field>}}` for its company, with a default like `{{custom.city|there}}`: a contact with no value and no default is held, never sent with a gap. Owners and admins discard a held draft with **Discard draft...** and a reason; nothing is sent. **Cancel sequence** asks first and cannot be undone there.

> [!CHANGED] From 0.3.3
> On 0.3.2 a sequence has one sending lane, so it cannot mix email and LinkedIn steps, custom fields are not merge fields, and a held step is not shown on the sequence.

You should see the proposed message with an approval link. A sent email cannot be un-sent. Every send is checked at propose time and again right before it runs: Dry Mode, engine mode, the [claims gate](#proof), draft checks, brand safety, suppression, consent, reply stop, quiet hours, caps and the lane. The first message to someone nobody has ever written to always needs a person.

#### Draft checks before a send {#e-outreach-checks}

Every draft (a drafter's, a sequence step's or one written by hand) is checked when it is written and again when its send is proposed.

- **Blocks the send** with a named reason (`blocked_draft_hygiene`): placeholder text, unfilled merge tokens, doubled punctuation, a lowercase company name at a sentence start, a generic hook, an outcome promise, a greeting that names someone else, a broken sentence, and a claim about the recipient's Google position with no finding attached.
- **Advice only**, never blocks: length, subject, number of asks, links, weak or spam wording, language and name-spelling mismatches, and "recent" wording against an old signal.
- **Duplicate drafts.** A second open draft for the same person, sequence and channel is refused (`duplicate_draft`, naming the first).
- **Needs a fix.** Held drafts made before the checks are judged by `outreach.lint_drafts` (read-only), which also flags another open draft for the same person, a body that is only a greeting, and a recipient that is archived or has no address. The held drafts list shows a **Needs a fix** badge with the reasons. Held drafts can be read in full and edited; saving keeps a draft held.
- **Approve lane triage.** Flagged drafts are grouped by problem, each group says what is wrong and what to do next. Owners and admins can select drafts (or **Select extra copies**) and discard them together after a confirmation that names the count and asks for a reason. Each goes through `actions.undo`, so it is audited and nothing is sent. Members see the groups read-only.
- **Brand voice required lines.** `definition.brand_voice` can require lines per channel, such as a sender identity line or an unsubscribe line. A draft without them is blocked at send.
- **Language.** For a market with two languages, the company's website language decides. With no website-language signal the draft carries no language and is flagged.
- **No AI model.** With no AI model connected, a personalised draft is refused (`CAPABILITY_NOT_CONFIGURED`) instead of being built from the play's goal text.

The checks are a best-effort lint that calls no model. They will miss rephrasings, other languages and facts that are simply wrong. Every send still goes through Dry Mode and the send gates, and by default a person approves it.

> [!CHANGED] From 0.3.2
> Drafts are checked before they can go out. On 0.3.1 nothing checks the text of a draft: read every draft in full before you approve it, and discard duplicates by hand.

#### Merges, identity and data quality {#e-dq}

1. **Engines > Merges** is one page: **Duplicate candidates**, merges waiting for approval, recent merges with undo, the data quality report and the merge rules.
2. The duplicate scan follows your signed identity rule. Choose the survivor, **Merge**. Conflicts are decided per field by a strategy and listed on the approval. The merge is a proposal; once executed it can be reversed with **Unmerge**, and fields you set by hand on the survivor are kept.
3. **Not a duplicate** on a candidate stops it being suggested, with an **Undo** that lets the next scan suggest it again.
4. Uncertain identity matches wait in **Operate > Needs a human**.

Two people who share only a first name are not offered as duplicates when both names have a surname and none agrees. Spelling variants, an extra surname, an initial, reversed order and an apostrophe still match. For accounts, `identity_dq.scan_duplicates` also returns `relatedDomains`: a read-only preview of accounts on different hosts of one registrable domain (for example `example.com` and `app.example.com`). It never makes a duplicate pair and changes no row.

#### SEO & GEO {#e-seo}

Search Console is required for this engine.

1. **Engines > SEO & GEO**, **Today**: five numbers (organic clicks with the change since the previous run, AI citation share, pages tracked with how many are live and indexed, open fixes, organic and AI pipeline), one next step, and one queue with **Fix**, **Publish** and **Refresh** chips. A number that could not be measured is a dash with its reason, never 0.
2. **Results** has four sub-tabs: **Search Console** (overview, **Site visibility** with **Run visibility**, keywords), **Pages and audits** (the fix queue, the refresh calendar, publish history), **GEO prompts and citations**, and **Content factory** (the factory board and topic clusters). Each part reads nothing until you open it.
3. Track a page (**Track page**), audit it, get a recommendation and propose the change. A person approves it.
4. Plan content with **topic clusters**, briefs and drafts in **Content factory**. A draft passes a quality gate and moves through lifecycle states. Pages needing a refresh are listed with the reason.
5. A person publishes an approved draft to your CMS: see [Set up SEO publishing](#e-seo-publish).

Recommendations come from real data only: Search Console opportunities (queries just below the top results, queries at positions 21 to 50, low click rates), page audit findings on tracked pages, and AI citation gaps. Two spellings of the same page address are one finding, and there is one fix per page. After a task is done and the measure-after days pass, the same source is read again and the result is recorded as improved, unchanged, worse or inconclusive. A query that names your brand is not a recommendation. The readiness score is a rough check of our own, not a prediction of citation.

You should see audit findings, a recommendation, and visibility for your domain. Visits from AI assistants are credited to SEO & GEO.

#### Set up SEO publishing {#e-seo-publish}

1. A person connects where pages go. For Webflow or WordPress.com, connect it as an app in **Integrations > Apps** with your own credentials. For your own site, including self-hosted WordPress, register a publish endpoint with a URL and a signing secret (`webhooks.create`) and put a small receiver on your site. Composio has no toolkit for self-hosted WordPress.
2. **Results > Content factory**, open an approved item and its **Publish** panel, then **Settings** (owners and admins): set the **Default target** and the **Site URL** (without it a new page's live address is unknown). For Webflow add the **Webflow collection id**. For WordPress.com add the **WordPress.com site id**. For the webhook add the **Webhook endpoint id**.
3. Webflow reads three fields from each draft: title into `name`, address into `slug` and body into `post-body`. If your collection uses other field names, set the field map (`webflow_field_map` under the `cms` provider settings, with keys `title`, `slug` and `body`; your agent can set it, there is no form field for it).
4. Choose the **CMS target**, check the preview of exactly what will be sent, and click **Propose publish**. A different person approves it in Approvals. The page moves from Approved to Published once the CMS confirms.

You should see a status timeline on the Publish panel and the target ready. With no CMS ready it says nothing can be published until one is connected, and the page stays approved.

- WordPress.com stages **drafts only**. The toolkit never publishes, so the page is never called published.
- The body is read from the approved draft and bound to its hash. Editing the draft voids the approval, and the claims gate and brand safety run again when the publish executes. A retry never creates a second page.
- **Undo**: **Propose take-down** on the same panel. A different person approves it.
- **Refresh**: the refresh calendar lists pages that decayed, with the reason: clicks down (20% by default), ranking down (3 places), a lost AI citation, or age (180 days by default). The two thresholds are organization settings (`refresh_traffic_drop_pct` and `refresh_age_days` under `cms`). A refresh is a revised draft through the same flow.

#### Performance Ads {#e-ads}

1. Connect Google Ads (a connected Google account with Google Ads) or a `meta_ads` connection.
2. **Engines > Performance Ads**, **Today**: your campaigns with real CAC against target and the budget or status changes waiting on a decision. Open the **Campaign workbench** section for one campaign's pacing and performance.
3. In the workbench, **Propose a change**: a new budget (increases capped at 2x) or status. A person approves: this is real money.
4. Set a target in `definition.unit_economics` (ask your agent) and the engine paces toward it. A nightly allocator proposes budget moves of at most 20% of a campaign's budget per run, one approval per move. It never executes them. With no target set, behavior is as before.
5. **Results** has **Economics**, **Platforms**, **Campaigns** and **Allocator**.

You should see MER, aMER, ACoS and CAC payback tiles, and a table of what each platform reports against your real numbers. A number that cannot be computed (for example untagged campaigns) shows a dash and the reason.

#### Routing {#e-routing}

1. **Engines > Routing**, **Today**: the records that waited too long, requests waiting for approval, and manual assignment and territories (criteria, stickiness, overflow) in drawers.
2. **Results**: **Response time**, **Team capacity** (caps per type, weights and out-of-office per person) and **Assignment history** with the reason for each decision. A full owner's records are spread over the eligible pool.
3. Lead-to-account matching attaches a lead on its own only on an exact domain match. Use the match preview to see who a lead would route to.

#### Plays {#e-plays}

1. **Engines > Plays**: every published play with its trigger and state, and a drawer to simulate it, fire it, or turn it on or off. **Results** has **All plays**, **Run funnel** and **Revenue and outcomes**: runs, actions, outcomes, credited revenue and spend per play.
2. Nine plays ship in the blueprints: speed to lead, meeting prep, meeting follow-up, stage-stuck nudge, closed-lost win-back, renewal runway, champion change, content refresh and enrich on create.

#### Attribution {#e-attr}

1. **Settings > Money**, **Attribution**: choose position-based or a per-channel model next to the equal split. Until you choose, your numbers stay on the equal split.

You should see visits from AI assistants (Copilot, Claude and others) credited to SEO & GEO. Ad click-id values are opt-in, never shown to agents, removed after 90 days and blocked by Global Privacy Control.

#### Research agent {#e-research}

- **CRM > Research**: what it researches now, scheduled re-checks, failures to retry or cancel.
- Its **Settings**: **Workspace profile** (enter your website, Refresh), Research enabled, Auto-apply verified facts, Daily budget (USD), re-check days, meeting-prep lead time.
- Per company: the **Research** tab.

#### Search index {#e-search}

1. **Settings > Search index**: records indexed and with vectors per type, the embedding model. **Reindex now** (owner or admin).

You should see "Reindex queued." Vectors need an OpenAI, Gemini or OpenRouter key.

#### Agent tab and AI chat {#e-chat}

- Open a company, contact or deal, **Agent** tab: ask about that record.
- **CRM > AI chat**: ask about the workspace. Its changes (log activity, tasks, edits, stage moves, enrolments) are only proposed. Needs a model provider.

#### Watch the system {#e-operate}

- **Mission Control**: today's move, KPIs, risks, the overnight engine log.
- **Operate**: Needs a human, Open asks, Daily update, Actions, Runs (step-by-step traces), Monitors, Cost (every cost line back to the run that spent it).
- **Settings > Navigation**: choose which tabs, pages and engine tabs show for everyone or just for you.

### Run the system day to day {#day-to-day}

Goal: know which page answers which daily question: what happened, what waits on me, what was sent and can it be pulled back, what to build next, what customers said, and whether the data is whole.

#### Daily update (Operate > Daily update) {#d-daily}

A fixed report card with four numbered sections: **Done yesterday** (what each engine executed and how many have an outcome, approvals given, asks closed), **Waiting on a human** (approvals pending, items held by a guardrail, signals to review), **Open questions** (the numbered asks with owner, due date and an Overdue mark) and **Sync health** (the last result per source sync). It covers the day before. The history opens any earlier card.

1. **Get it yourself.** In **Send it to me**, switch **Daily update** on and choose the channels: In-app, Email, Slack DM. Nobody receives it until they opt in, and you see only what you are allowed to see.
2. **Schedule it for the team** (an owner or admin). In **Schedule**: **Generate every day**, the local hour (0 to 23), the time zone, and an optional team Slack channel id. The default is 08:00 UTC, with no AI summary.
3. Optionally switch on **Add an AI summary**. It is written from the card by your model, needs a live model route, and is always labelled as an AI summary written from the card, to check before acting. It is written from organization-wide records only, so private and team records never appear in it. If it cannot be produced, the card says why instead of inventing one.
4. **Generate now** rebuilds today's card from live data, replaces the stored one and delivers it to everyone who opted in.

You should see a card dated today in the history, with a number against each section. A card that has not been generated yet reads "Live preview".

Email and Slack delivery use the organization's own Resend connection and Slack connection (matched members only). Without them the delivery reports not configured, and in-app always works. This is separate from the instance mail described in [Email for invitations](#email-transport).

#### Open asks (Operate > Open asks) {#d-asks}

The numbered ledger of every question the system is waiting on a person to answer. Each ask is numbered (#1, #2, and so on), has an owner, a due date, a priority (Low, Normal, High, Urgent) and a status (Open, Answered, Resolved, Dropped). New asks come from you, from Setup (a missing access grant becomes an ask), from Studio, from stage-mapping reviews and from data completeness flags. Kinds you can create are Question, Document request, Access request, Approval needed and Data gap.

1. Read the strip at the top, including **Waiting on you**: open asks you own, directly or through your role.
2. Filter by status, kind, priority or overdue, tick **Waiting on me**, or search by words or by number (for example `#12`). The list shows the exact total and a **Load more** button.
3. Click an ask to open it. You can answer, resolve, drop, reassign or **Remind now**.
4. **New ask**: choose the kind and priority, write one clear question and the context, choose an owner (a person or a role) and a due date.
5. Owners and admins: open the chasing settings. **Send reminders**, remind every N days (1 to 30), the local hour, the time zone, the default due date (1 to 90 days), how many days overdue before it escalates (0 to 30), the escalation contact (the owners and admins by default), and the channels In-app, Email and Slack DM.

You should see the ask's number and status. Nobody gets more than one batched reminder a day, and an overdue ask escalates once.

The **Waiting on you** badge in the header counts the open asks you own plus, if you are an approver, the approvals waiting for your decision. It is hidden at zero, refreshes about every minute, and opens Open asks filtered to you. Agents see open asks in their context and do not ask the same thing twice. Reminders go by email through the organization's Resend connection, and by Slack when the member is matched in **Settings > Slack**. People outside your team are reminded by email only.

#### Actions (Operate > Actions) {#d-actions}

The ledger of everything the engines drafted or did: a draft, a send, a budget change, a page publish, a CRM write, a merge, a task, a meeting. Each row shows the engine, its status (Drafted, Pending approval, Approved, Executed, Failed, Undone, Rejected, Cancelled), the gate it went through, the outcome it produced and its undo.

1. Pick a window (7, 30 or 90 days) on the strip at the top. It counts drafted, approved, executed and with an outcome, per engine, with a conversion rate.
2. On the **Actions** tab, filter by engine, status, gate, type or outcome, or search. Click a row for the approval, the audit trail, its batch and its undo plan.
3. **Undo** one action from its detail. A sent message cannot be un-sent, so for a message the undo records a retraction note. An undo that changes the outside world is proposed for approval, and the row shows **Undo pending** until it is decided.
4. On the **Batches** tab, each send batch shows its counts. **Pull back** cancels every draft and every send not yet out, withdraws proposals waiting for approval (or rejects them if an owner or admin does it), revokes approved ones, and leaves anything executing right now alone. The box **Also undo what already executed** is ticked by default. Add a reason if you want one kept on the record. **View actions** opens the Actions tab filtered to that batch.

You should see the batch read **Pulled back**, or **Partly pulled back** when some actions could not be reversed.

#### Studio (CRM > Studio) {#d-studio}

Ask for a new play or app in a sentence. The system drafts the spec, every open question becomes a numbered ask, and it ships once it is approved. The page has three tabs: **Plays** (the play catalog scored on impact and ease for your organization, sortable and filterable, each score explained), **Requests** (the board: ask, spec, numbered asks, approval, shipped) and **Scoring** (the weights behind the scores; owners and admins change them). Click **Ask for a play**, describe what you wish existed, and follow the request across the board.

#### Conversations (CRM > Conversations) {#d-conv}

Conversation memory, in four tabs. **Replies**: every reply with its label (interested, not now, objection, referral, unsubscribe, out of office, bounce and the labels you define) and what the label triggered; you can relabel a reply, re-run it, or link it to a record. **Calls**: transcripts; add one, sync from Fireflies, edit, archive. **Coverage**: how much conversation GTM OS holds per source. **Labels**: your reply labels, the words and senders that recognise each, and the effect of each (stop a sequence, suppress an address, raise a signal, open an ask, create a follow-up task).

#### Data health (CRM > Data health) {#d-health}

How much of each connected source GTM OS actually holds. Per source (your CRM of record and each signed source mapping) you see its state, its connection and its last and last full sync. Per object you see the source count (and how it was counted), what is mirrored, what is held on unmapped stages, how many records are archived in GTM OS, a completeness bar against the threshold, a flag when it falls below, and the latest parity check against the live source. Click an object for the field-by-field differences (money to the cent) and its audit history.

1. Owners and admins: **Run audit**, **Check parity** and **Sync now**.
2. **Audit settings**: the flag threshold (1 to 100 percent), the parity sample size, auto backfill (it never runs while the organization or the CRM write-back engine is in Dry Mode) and the nightly audit.

You should see every source read as healthy, or the flagged object name the reason. To mark a duplicate candidate as different, use **Not a duplicate** on [Engines > Merges](#e-dq).

### Approvals {#approvals}

A person does this. Goal: by default, nothing customer-facing or live happens without a person's decision.

1. **Approvals** (top of the sidebar) or **Operate > Needs a human**. Open a proposal: **The change** shows exactly what will run.
2. **Approve** or **Reject**. Approving does not run it: **Run it now** does.
3. Veto your agent's proposal: as the person the agent acts for, open it and click **Withdraw my agent's request**.
4. Pause everything customer-facing: **Settings > Safety**, switch **Dry Mode** on. Effects become drafts and a banner shows on every page. More in [Dry Mode and guardrails](#dry-mode).

#### Who can approve changes

One setting per workspace in **Settings > Safety**, **Who can approve changes**:

- **A second person must approve** (the default for a team): the proposer, and the person whose agent proposed, never approve, sign or execute it. Another owner or admin does.
- **I can approve my own changes** (a solo workspace): an owner or admin signed in as themselves may approve, sign and execute their own changes and their own agents' proposals. A personal API key, a flow step or a job still cannot.

Only an owner or admin signed in as a person changes this setting. An agent can only record a request (`org.approval_policy.request_change`), which a person confirms in **Settings > Safety**. Dry Mode, engine modes, guardrails, Launch, spend and credentials stay a person's decision either way.

| Who | Can approve? | Can execute? |
|---|---|---|
| The proposer, with "A second person must approve" | No | No |
| The person whose agent proposed it, with "A second person must approve" | No (the button shows; the server refuses) | No |
| An owner or admin signed in as a person, with "I can approve my own changes" | Yes, including their own | Yes |
| Another owner or admin | Yes | Yes |
| Any agent, API key, flow step or job | Not by default (see the exceptions below) | Not by default |

**Exceptions a person sets up.** An envelope a person approved lets the autonomy executor run the agent actions it covers, within its caps, without a new approval each time; for example, a play sends on its own only inside a lane that a person activated. In a solo workspace the owner can grant one named agent a limited right to approve and run internal actions (see [Security defaults](#security)). **Settings > Agent authority** shows what each agent can do without a person today. The first message or meeting invite to someone nobody has ever written to always needs a person.

**The Approver seat.** Give someone the role "approver" in **Settings > Members** (console only). An approver decides waiting messages one at a time in **Review** (Approve, Edit, Reject with a reason, Skip) and sees **Your decisions**, and nothing else: no sending, running, settings or record search. While Dry Mode is on, approving sends nothing. See [The Approver seat](https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html#approver-seat).

**Let an agent edit records.** In **Settings > Safety**, an owner or admin can give one agent a standing yes for edits to accounts and contacts, within limits (at most 25 records per call, 500 in total, 7 days). See [Let an agent edit records](https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html#let-an-agent-edit-records).

> [!CHANGED] From 0.3.3
> On 0.3.2 there is no Approver seat (a team's approver is an admin), no standing permission for record edits, and no notice when only one person can approve under "A second person must approve".

You should see the approval timeline: Proposed, Approved, Executed (or Rejected, Withdrawn, Expired). Proposals expire after 7 days. A decided approval shows its final state instead of Approve and Reject buttons. When the content makes factual claims, the approval shows a claims panel (see [Proof library and claims](#proof)).

Common errors:

- `CONFLICT` "ActionApproval has expired": propose it again.
- "Action payload no longer matches the approved payload hash": it changed after approval; propose again.
- "Lane "x" is paused": a monitor paused it after failures; investigate, then resume it in **Operate > Monitors**.

### Dry Mode and guardrails {#dry-mode}

Goal: see what would have happened before anything real goes out, and keep going live a deliberate choice, one engine at a time.

1. **Organization-wide.** **Settings > Safety**, the **Dry Mode** switch. Customer-facing actions become drafts: logged, never executed, no approval created. A banner shows on every page. Turning it off is a person's decision (an owner or admin signed in as a person); an agent can only turn it on. When you turn it off, you can also set the dry engines live; without that they stay in their own dry mode.
2. **Per engine.** In **Settings > Safety** (the Engines card) and in the header of each engine page, every engine has its own Dry or Live mode: outreach and sequences, meeting booking, performance ads, SEO & GEO publishing, lifecycle plays, routing notifications, CRM write-back, enrichment spend and merges. The **stricter** of the organization mode and the engine mode applies. Signals has no mode of its own, because nothing leaves the workspace from it.
3. **Going live** is an owner or admin action. It asks you to confirm and is audited. An agent can set an engine dry at once but can only propose live. Each engine shows a **shadow accuracy** report from its dry runs, so you can judge it before you flip it.
4. **The AI hold.** **Hold AI calls under Dry Mode** in **Settings > Safety**. While Dry Mode is on and the hold is not released, AI field fill (`field.backfill`), Studio drafting, the AI stage-map suggestion and the adapter AI mapping send nothing to a model provider. The last three keep their plain result and say so; field fill refuses with `POLICY_DENIED` (reason `ai_hold`) before queueing anything. Embeddings and search indexing are not held. An owner or admin, as a person, releases the hold; releasing it lets your prompts and the data they refer to reach your AI provider while Dry Mode is on.
5. **Guardrails** (**Settings > Safety**): emails a day, new accounts contacted a week, ad spend a day (above it a person approves), a send window in the recipient's timezone with quiet hours, and allowed channels. A hit **holds** the action, raises an alert and runs it later by itself. It never drops it. Held actions are listed with a Cancel button.

| Switch | Where | Who loosens it | What a held action says |
|---|---|---|---|
| Organization Dry Mode | **Settings > Safety**, Dry Mode | An owner or admin as a person; an agent can only turn it on | "Held by organization-wide Dry Mode ..." |
| Each engine's mode | **Settings > Safety**, Engines; the engine header | An owner or admin; an agent can set dry, and only propose live | "Held by the ... engine's own mode ..., not by organization Dry Mode." |
| The AI hold | **Settings > Safety**, Hold AI calls under Dry Mode | An owner or admin as a person | "... did not use the model: AI calls are held while Dry Mode is on (the AI hold). Nothing was sent to a provider." |

`policy.dry_status` lists each engine's mode in one line per engine.

Organization Dry Mode also holds search reindexing: no embedding spend while it is on. After you turn it off, an owner or admin presses **Reindex now** in **Settings > Search index** to run what was held.

> [!CHANGED] From 0.3.3
> On 0.3.2 search reindexing is outside the Dry Mode hold and can spend while Dry Mode is on.

> [!CHANGED] From 0.3.2
> Every held message names the engine, the exact switch and where to change it. Turning organization Dry Mode off offers to set the dry engines live, a banner shows when the two disagree, and a Dry Mode change leaves an audit line agents can read. On 0.3.1 a held message can name the wrong switch: check both the organization Dry Mode switch and the engine's own mode in **Settings > Safety**. On both versions, turning organization Dry Mode off does not by itself set an engine live.

You should see a live or dry dot on every engine page, and the Actions page lists each draft and execution with its gate. Sends stay drafts, with no approval, while Dry Mode applies.

One rule is not configurable: the first message or meeting invite to someone nobody has ever written to is never sent automatically, whatever the autonomy setting.

### Proof library and claims {#proof}

A person does this. Goal: nothing you send states a fact you cannot back up.

1. **Settings > Proof library**, add proof: case studies, metrics, testimonials and logos. Give each a **permission** (public, anonymized or internal only) and an optional expiry.
2. Or upload a document. Claims are extracted and kept **only when the quote is verbatim in the source** and any numbers appear in that quote.
3. A different person activates each proof. Customer phrases mined from your calls, replies and won deals are approved one by one.
4. **Claims check** (same page): choose the policy. **Block** is the default: an unbacked claim stops the action. The alternative routes it to an approver, who acknowledges each claim in the claims panel (the proposer and the agent cannot). An acknowledgement is recorded.

You should see every factual claim in outbound content (statistics, results, named customers, outcomes with no number) read **Backed**, **Close** (similar wording, never treated as backed) or **No proof**, when an action is proposed and again right before it runs. It covers outreach on every channel, sequence steps, SEO publishes and meeting invites.

Common errors:

- `POLICY_DENIED` `blocked_unbacked_claim`: add active proof for the claim, change the wording, or (with the route-to-approver policy) have an approver acknowledge it.
- A customer is never named unless its proof is public. Proof that was archived or expired between approval and run fails the run: propose it again.

### Settings pages that shape reporting and rules {#settings-pages}

Goal: know what each less obvious page controls before you change it. Most are for owners and admins, and the server enforces that.

#### Security (Settings > Security)

Who may sign in, for owners and admins. Both cards are a person's decision, never an agent's.

- **Sign-in allow-list**: email domains and individual addresses. Both empty means sign-up is by invitation only.
- **Single sign-on**: **Add a provider** with the email domain, the provider address (issuer), the client ID and the client secret. The client secret is never shown again after it is saved.
- **Authenticator**: an optional second check for sensitive grants. It is never asked at sign-in.

#### Agent authority (Settings > Agent authority)

What each agent can do without a person, today: its allowlist, envelopes, modes and the risk tier of every operation it can reach. It is computed from the same rules the runtime applies. Revoke an envelope here.

#### Agents (Settings > Agents)

The [Agent builder](#agent-builder) and the agent packs.

#### Worker (Settings > Worker)

Whether background work is running, what is waiting in the queue, how to start a worker (the exact command for your shell), and a switch for each paid or outward kind of work a worker may take (owners and admins). Where the API runs with the opt-in supervisor, an owner or admin can start and stop the worker here. From a terminal: `gtm worker start`, `gtm worker status`, `gtm worker stop`. For an organization created on 0.3.2, the background job kinds that spend money or send outward are off until an owner or admin switches each one on. An organization created earlier keeps running what it ran.

#### Updates (Settings > Updates)

For instance administrators: the GTM OS version, the available versions, **Update now**, the update settings, the last update, activity and the update log. It needs the updater service (`gtm updater install`).

#### Website tracking (Settings > Website tracking)

Sets up tracking, shows the install snippet, checks that a page has it, pauses it, replaces the site key, changes the privacy settings and shows traffic sources over 7, 30 or 90 days. The snippet loads from your API, so a visitor's browser must reach it: put the public https address of the API in `PUBLIC_API_URL`, run `gtm up`, and read the snippet again. Until then the page says what to set. Only the domains you allow on the site are accepted.

#### Money (Settings > Money)

Your money definitions, which every report, dashboard and agent uses. **Where does revenue truth live?** picks the one source of money truth (your CRM deal amounts, or a warehouse or billing object), and revenue numbers and attribution are reconciled against it. **Attribution** sets the window and the model (see [Attribution](#e-attr)). **Currency and FX rates** sets the reporting currency and whether market rates or your finance team's dated rate sheet apply, with the drift between the two shown. **Reconciliation** compares your revenue truth source with the CRM's won-deal amounts (there is nothing to reconcile while the CRM is the truth). **Your words for deals** holds your deal types and the raw CRM values that mean each one, so synced deals are typed automatically; removing a type never rewrites deals, they show as retired.

#### Journeys (Settings > Journeys)

The lifecycles companies, people and deals follow, each with its funnel, and the stage maps that say what each CRM or source stage value means. Choose for each value: map it to a journey stage, ignore it, or ask GTM OS to guess. Saving a journey proposes a change in `dev` that goes through Approvals, then it is signed and promoted like any definition. A mapping decision takes effect at once and is applied again to the records carrying the value. A value no map knows reads **Needs you**, and its records keep their stage until someone decides. An unmapped value is held for review, never defaulted.

#### Brand and compliance (Settings > Brand & compliance)

Three cards, all human-only to change. **GDPR mode**: when on, every outreach send on any channel and every contact enrichment needs a lawful basis recorded for that channel (on the contact's Consent tab); when off, only a withdrawal, a refusal or an expiry blocks a channel. **Buying roles**: the roles a person can hold on a deal and at their company. The defaults are there for every workspace and you add your own; deal contacts and account roles must use one of them, and removing a role never rewrites stored records. **Brand safety**: your voice, words to avoid, claims no draft may ever make, and voice samples. Every outreach message and SEO or GEO draft is scanned after it is generated, and a violation blocks the send or publish with the reason and a Regenerate option. **Try it** scans any text you paste.

#### Navigation (Settings > Navigation)

Choose which tabs, pages and engine tabs show for everyone or just for you, review a suggested layout, and set the accent colour, logo and light or dark default. A hidden item disappears for every member when an owner or admin hides it for the workspace. Mission Control, Approvals and Settings cannot be hidden. The page lists the pages the engines really have, and a layout saved before keeps working.

#### Feature flags (Settings > Feature flags)

Per-organization flags read by the API, the worker and the MCP server. Any member can read them, and only owners and admins change them. A value is free-form JSON, so a flag can hold a switch, a number, a string or a small configuration object. Examples you meet in this guide are `signals.reaction` and `signals.scan`.

#### Notifications

Open it from the bell in the header. Your own list of tasks assigned to you, due dates, approval requests and setup reminders, with **Load more** and **Mark all read**. At the top is your own switch to also receive setup reminders by email, at most once a week; it needs the instance email transport (see [Email for invitations](#email-transport)).

#### Adapters (CRM > Adapters)

The adapter builder for a source. Introspect a connected source, audit completeness first, review every proposed field mapping with its confidence, answer the numbered questions, publish the signed mapping through the usual definition flow, start its nightly and incremental syncs, and read or download the mapping document.

#### Data health

Described under [Run the system day to day](#d-health).

### Environments and going live {#environments}

Goal: config moves from `dev` to `prod` safely. Every org has `dev`, `staging` and `prod`. The runtime reads `prod`. Effects in dev and staging go to a sink.

1. The **environment switcher** in the console header picks which environment you view (default prod).
2. **CRM > Environments**, **Go live** card:
   - **Review & sign all proposed (N)**: a person signs. In a team workspace, that is someone other than the proposer and other than the person whose agent proposed.
   - **Promote dev → prod**: proposes one approval for everything signed, which then goes through Approvals.
3. Same from a terminal:

   ```bash
   gtm definition sign-all --env dev
   gtm promote --all dev prod --preview
   gtm promote --all dev prod
   ```

4. One resource only, or roll back:

   ```bash
   gtm promote definition.lane primary-email dev prod
   gtm rollback definition.scoring_model default --to-version 3 --env prod
   ```

You should see "Everything is live." on the Go live card, and no "N definitions are in dev, not live" banner. A change applied in `dev` reads "Not applied (dev)" rather than "executed": applying, promoting and rolling back act in the change set's own environment, whichever environment you are viewing.

Common errors:

- "Definitions cannot be published directly into a prod-class environment": publish to dev, sign, promote.
- "Cannot promote ... the source version (vN) is "draft", not "signed"": sign it first.
- "Cannot sign: you proposed this version for signing ... a different person must sign it (four-eyes)": another admin signs, or an owner switches the workspace to "I can approve my own changes".
- "Illegal promotion prod -> dev": promote upward only.

### Packages {#packages}

Goal: install, enable and upgrade engines, screens, connectors and modules.

1. **Settings > Packages**. Tabs: **Installed** and **Available**.
2. Install: **Available**, **Install** (a proposal).
3. Enable or disable per environment with the toggle on the installed package (a proposal).
4. Upgrade: **Preview upgrade** (changes, breaking or not), then **Propose upgrade**.
5. Remove: **Uninstall**, then **Propose uninstall** (your data is never deleted).
6. Each goes through Approvals.

CLI equivalents:

```bash
gtm pkg enable <name> --env <env>
gtm pkg upgrade <name> --dry-run
```

You should see the engine packages installed and enabled in every environment. `gtm doctor` prints the exact enable command if one is missing.

**Engine app updates.** **Settings > Packages** shows a card when engine apps have updates. An upgrade of GTM OS never changes an installed engine app by itself. An owner or admin proposes the update (one approval), edits your workspace made to the app are merged in, and if an edit overlaps the release that app is not updated and you choose **Keep mine** or **Take new**. Every update is a new config version you can roll back.

### Self-host on a server {#selfhost}

Goal: people reach GTM OS at `https://app.example.com` while the instance stays closed to everything except your proxy.

> [!NOTE]
> Since 0.2.5 the console (3000), API (3001) and MCP (3004) ports, like Postgres, bind to `127.0.0.1` by default. If you only use GTM OS on one machine, nothing changes for you.

| `GTMOS_BIND_ADDRESS` | Meaning |
|---|---|
| `127.0.0.1` (default) | Reachable from this machine only. Use it with a reverse proxy on the same machine. |
| `0.0.0.0` | Reachable on every network interface. Only behind a firewall that allows exactly the ports you intend. |
| A private IP such as `10.0.0.5` | Reachable on that interface only, for a proxy on another host in the same private network. |

#### Put a reverse proxy in front (recommended)

1. **DNS and firewall** (a person does this): point `app.example.com` (console), `api.example.com` (API) and, if coding agents outside the server need it, `mcp.example.com` at the server. Use one parent domain so the login cookie is shared. Open only ports 80 and 443. Do not open 3000, 3001, 3004 or 5432.
2. Keep `GTMOS_BIND_ADDRESS=127.0.0.1`, and set the public URLs in `.env` (the origins a browser really uses, with `https://` and no trailing slash), then run `gtm up` again:

   ```bash
   PUBLIC_API_URL=https://api.example.com
   PUBLIC_CONSOLE_URL=https://app.example.com
   PUBLIC_MCP_URL=https://mcp.example.com
   ```

3. Proxy each host to its local port. With Caddy (it gets and renews the HTTPS certificates) the whole `Caddyfile` is:

   ```text
   app.example.com {
       reverse_proxy 127.0.0.1:3000
   }

   api.example.com {
       reverse_proxy 127.0.0.1:3001
   }

   mcp.example.com {
       reverse_proxy 127.0.0.1:3004
   }
   ```

   nginx works the same way: one `server` block per host with `proxy_pass` to its local port, the `Host` and `X-Forwarded-Proto` headers, and the `Upgrade` headers for the console.
4. Check it:

   ```bash
   curl https://api.example.com/health
   curl -I https://app.example.com
   ss -tlnp | grep -E ':(3000|3001|3004|5432)\b'
   ```

You should see the health call answer `ok`, the console answer 200 or redirect to the login page, and every line of the last command show `127.0.0.1`, never `0.0.0.0` or `*`.

#### Open the ports on purpose instead

Edit `GTMOS_BIND_ADDRESS` in `.env` and run `gtm up` again, or create the instance with `gtm up --bind 0.0.0.0`. `gtm up` rewrites `docker-compose.yml` on every run, so never edit the compose file to open or close ports. The `.env` value is kept across runs. A `--bind` flag passed to an existing instance is ignored and reported, because the existing `.env` wins.

#### Upgrading an older instance

The first `gtm up` or `gtm upgrade` on 0.2.5 or later prints a warning when your `.env` has no `GTMOS_BIND_ADDRESS`, and writes `127.0.0.1` into it so the choice is explicit from then on. If a teammate's browser, a webhook or an MCP client on another machine was reaching the instance by IP address, choose a reverse proxy or `0.0.0.0` as above.

Common errors:

- Login redirects loop or cookies are not stored: the public URLs in `.env` do not match what the browser uses (for example `http://` in `.env` and `https://` in the browser).
- Nothing answers by IP address after an upgrade: the ports are local-only. See above.

### Security defaults an operator must know {#security}

Goal: know what is closed by default and the few settings that change it.

| Setting | What it does |
|---|---|
| `GTMOS_BIND_ADDRESS` | Which network address the console, API and MCP ports bind to. Default `127.0.0.1`. See [Self-host on a server](#selfhost). |
| `GTMOS_LIVE` | Must be `true` or `false` in production. The API, worker and MCP images refuse to start without it. `true` means an unconfigured model, connector or sender fails with `NOT_CONFIGURED`. `false` serves visibly fixture demo data. New installs write `true`. Set `true` and restart the API and worker to go live. |
| `GTMOS_PLATFORM_CREDENTIAL_PROVIDERS` | Which instance-level keys in `.env` an organization may fall back to when it has no connection of its own. Setting it **replaces** the default list, it does not add to it. The default shares the model keys, Resend, looot, the integrations key and the Google Ads developer token, and does not share CRM, ads-account, LinkedIn or Search Console credentials. `gtm doctor` names the variable when a key is outside the list. |
| Who may sign in | **Settings > Security**: the sign-in allow-list and single sign-on, owners and admins, a person only. Public sign-up is closed by default: only invitees and addresses on the allow-list can join. |
| Who can approve | One setting per workspace in **Settings > Safety**: "A second person must approve" or "I can approve my own changes" for an owner or admin signed in as themselves. Agents, API keys and automations do not approve their own work by default (see [Approvals](#approvals)). |
| One named agent in a solo workspace | The owner, signed in as a person, can let one named agent approve and run approvals for them, inside a hard ceiling: internal effects only, risk tier T2 at most, a spend cap that is 0 by default, never the agent's own proposals, never policy, safety, access or money settings, time-limited and revocable. The owner can also opt in to wider scopes for that agent: signing proposed low-risk definitions and approving promotions, in dev and staging unless production is allowed explicitly. The agent never approves or signs its own work. |
| **CRM settings > Members can import CSVs and bulk-edit** | Off by default: members can preview a file but not commit an import or a bulk edit. An owner or admin can turn it on. |
| `EMAIL_TRANSPORT`, `SMTP_*`, `EMAIL_FROM` | How the instance sends invitations, password reset, verification and setup reminder mail. Unset means no system mail is sent. The link in a reset or verification mail is a secret and is not written to the logs of the release images. See [Email for invitations](#email-transport). |
| Private and team records | A record set to private or team is visible only to its owner, its creator and the organization's owners and admins, in lists, search, counts, timelines and the dashboard. Opening it by id reads "not found". An agent sees what the person it acts for sees. |
| Agent keys | Follow the person's current role: demote or remove the person and their agents narrow or stop at once. Keys expire (90 days unless you choose otherwise) and are shown once. A lost key cannot be recovered: create a new one and revoke the old one. |
| `GTMOS_MCP_ALLOWED_PRIVATE_HOSTS` | Org MCP servers are checked against an egress policy. A human owner or admin may add an internal server, an agent may add public ones only, and loopback, cloud metadata and GTM OS's own services are blocked for everyone. List exact hostnames here to let agents reach specific internal hosts, then restart the api, worker and mcp services. |
| `GTMOS_MODEL_CALLS_PER_MINUTE` | Model calls per minute for each member below owner or admin (default 60). Owners, admins, service principals and system actors are not limited. |
| Approval payloads | Owners, admins and the proposer see an approval's full payload. Other members see a short summary of the plain fields that name the action. |
| Changing a definition | Proposing recommendation rules, revenue targets, the data quality policy or merge rules needs the build scope, and goes through Approvals. |
| `PUBLIC_CONSOLE_URL` | The console address the api uses for the page a connect returns to, and for the verifier address in the Apps banner. Required for connecting apps. |
| `GTMOS_CUSTOM_MODEL_PRIVATE` | Whether an owner's own model endpoint may sit on a private address. Default: allowed on a single-organization installation, refused once it holds more than one. `on` allows, `off` refuses. Set it on the api and worker services. |
| App call limits | A monthly limit an owner or admin sets in **Integrations** or with `integrations.usage.set_cap`. An agent key calling apps has a default limit of $1.50 per rolling 24 hours (`GTMOS_INTEGRATIONS_AGENT_DAILY_CAP_USD`; 0 blocks those calls). Background runs share an hourly budget of 3000 calls per organization and 1500 per app (`GTMOS_INTEGRATIONS_JOB_CALLS_PER_HOUR`, `GTMOS_INTEGRATIONS_JOB_CALLS_PER_APP_PER_HOUR`). A run that meets it stops, keeps what it read, and continues on its next scheduled run. |
| Your master key | `GTMOS_MASTER_KEY` seals every stored credential. Backups do not contain it. Keep it somewhere safe, apart from the backups. A missing or malformed key gives a clear "not configured" error with what to do. |
| `org.offboard` | Needs a real approval by a second owner or admin, then a run by someone other than the proposer. |
| Passkeys | **Settings > Security**, the **Passkeys** card: the only factor that unlocks grant scopes wider than the minimum, after a cooling period (`GTMOS_STEPUP_COOLING_HOURS`, default 72) and an owner's confirmation from a different session. Needs an email transport and `PUBLIC_CONSOLE_URL` on https or localhost. See [Passkeys](https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html#passkeys). New in 0.3.3. |
| The owner password | From CLI 0.3.3 kept in the OS keychain or a sealed private file, not in `.env`. `gtm login --instance <dir> --as owner --reveal` shows it in your own terminal. |

You should see credentials encrypted at rest and never shown again after you save them. Every action is written to a tamper-evident audit log (**Settings > Audit log**).

### Upgrade GTM OS {#upgrade}

Goal: move your instance to a newer release without losing anything. **An upgrade never touches, removes or loses your data.** Every release migration is additive: new tables, nullable or defaulted columns, and their indexes and checks. The updater refuses any release whose migrations would drop, rename, retype, delete or overwrite data, and there is no override.

#### Which version am I on?

The CLI version and the instance version are separate things. `gtm upgrade --check` (or `gtm version`) shows both, plus what the signed release list offers, and changes nothing.

#### The upgrade, in order

1. **Update the CLI first.** It renders the compose file your instance runs on, so it must be at least as new as the release you move to. If it is too old, `gtm upgrade` stops and names the version to install. `gtm backup` exists from CLI 0.3.2.

   ```bash
   npm i -g @gtmos/cli@latest
   ```

2. **Back up** (from the instance folder, or add `--dir <path>`). See [Backup](#backup).

   ```bash
   gtm backup
   ```

3. **See what is available**, then **rehearse**. These change nothing.

   ```bash
   gtm upgrade --check
   gtm upgrade --channel stable --dry-run
   ```

4. **Upgrade.** `--yes` is required because it migrates your live database.

   ```bash
   gtm upgrade --channel stable --yes
   ```

5. **Run the worker on the same version.** The upgrade restarts the api, worker, mcp and console on the new release. A worker you run elsewhere must move to the same version.
6. In Claude Code run `/mcp` to reconnect, then refresh your project files in each project folder with `gtm init --refresh`.

From CLI 0.3.3 the upgrade ends with a restart checklist (API, worker, console reload, MCP reconnect, `gtm doctor`), and with the updater service installed the console shows a banner with these commands in order when a newer release is available.

> [!IMPORTANT]
> A plain `gtm upgrade` never moves a pinned install. With neither `--channel` nor `--to` it only re-pulls and re-verifies the release you already run, and its last line reads `RE-VERIFIED <version>, NOT UPGRADED`. To move, choose the target on purpose: `--channel stable`, or `--to <version>` for an exact release.

#### What the upgrade does

The signed release list is fetched and its signature checked, and the path is planned by its rules (no downgrade, no skipped required stop, additive-only releases, a minimum CLI). Preflight runs one update at a time and needs free disk of at least twice the database size plus 2 GB. The target images are pulled, and each digest must match the signed digest. The additive-only guard reads every pending migration. The api, worker, mcp and console stop gracefully, a backup is taken and read back, and a rehearsal restores it into a scratch database, migrates it and compares it with your live data. Then the migration runs inside the new image, services start, and health and schema are verified. The newest five backups are kept. Any failed check refuses the upgrade before anything changes.

The upgrade's backup is a database dump only. It is not a copy of the Docker volume: take your own if you want one. Keep the `.env` file (it holds the master key) safe and out of git.

#### Roll back

- **A failed upgrade** rolls back by swapping the images back: the previous compose and `.env` files and the previous images are restored and the services restart on them. **The database is never restored, dropped or recreated by an upgrade**, and the verified backup is kept.
- **After a successful upgrade**, go back by image swap with a check first:

  ```bash
  gtm upgrade --rollback <previous version> --dry-run
  gtm upgrade --rollback <previous version> --yes
  ```

  It runs a read-only check, stops the api, worker, mcp and console, checks again, then restores the upgrade's own `.env` and `docker-compose.yml` copies and starts. `gtm upgrade --rollback-check <version>` runs the check alone. The previous images must still be in the local cache or on the registry, so do not remove old images until you are sure.

  Before you roll back from 0.3.2 to 0.3.1 or 0.3.0, read the runs with `enrichment.list_runs` and wait until no run is `queued` or `running`: 0.3.2 stores an unfinished enrichment run without a finish time, and the older release cannot read it, so its enrichment run listing fails. The rollback check does not warn about this on 0.3.2. A run whose worker stopped can stay `queued` or `running` until the next run of that record type starts, which first marks it failed. So if a run's `updatedAt` is more than 20 minutes old, start a new run of that record type with the worker running, wait for it to finish, read the list again, then roll back. From 0.3.3 the rollback check refuses while such a run exists. If you already rolled back and the enrichment run listing fails, open an issue at https://github.com/ay-automate/gtmos-releases/issues with the message you see and the output of `gtm upgrade --check`.
- **Restoring a backup** is the last resort for damaged data, never part of an upgrade: `gtm restore <file>` (see [Backup](#backup)).

#### Moving to 0.3.3 from 0.3.2 {#upgrade-033}

Take a backup with `gtm backup`, then `gtm upgrade --to 0.3.3 --yes` (or `--channel stable` once stable offers 0.3.3). Read these first:

- **Ten additive migrations.** Nothing you stored changes, and nothing is backfilled. One new index, on stored paid lookup results, is built without CONCURRENTLY: with a lot of paid lookup history, upgrade at a quiet time.
- **Organizations on the schema isolation tier** get the new columns from a step that only `gtm upgrade` runs. Do not upgrade them by pulling images and running `gtm up`.
- **The owner password moves out of `.env`** into the OS keychain, or a sealed private file, on the first `gtm upgrade`, `gtm up` or `gtm doctor` with CLI 0.3.3. Stay on CLI 0.3.3: CLI 0.3.2 reads it from `.env` only. See [The owner password after the upgrade](https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html#owner-password).
- **Existing organizations keep their settings.** Only new organizations start with every engine dry and every paying or outward background job off.
- **Envelope permissions granted before 0.3.3 cover no record edit.** Grant "Let an agent edit records" again if you want one.
- **Work through the restart checklist** at the end of the upgrade: API, worker, a console reload, an MCP reconnect, `gtm doctor`.
- **Going back** to 0.3.2 swaps the images and keeps the added columns and tables: `gtm upgrade --rollback-check 0.3.2`, then `gtm upgrade --rollback 0.3.2 --yes`. Nothing in 0.3.3's data blocks it.

Full notes: [GTM OS 0.3.3](https://ay-automate.github.io/gtmos-releases/release-0.3.3.html).

#### Moving to 0.3.2 from 0.3.1 {#upgrade-032}

Once `gtm upgrade --check` offers 0.3.2, follow the steps above. Read these first:

- **Operations refuse input keys they do not know.** Before, an unknown key was ignored. Now the call fails with `VALIDATION_FAILED` and nothing runs. A script or client that sends extra keys must drop them. Use `gtm_describe` to read an operation's inputs. Text with an unpaired half of an emoji is refused the same way.
- **`records.list`, `records.aggregate` and `records.facets` refuse a kind that is not a canon typed object** (for example `gtm.lane`) with `VALIDATION_FAILED` instead of a database error.
- **Enrichment runs over more than two records are background jobs.** The worker must run 0.3.2. `limit` is now an accepted name for `maxEntities`.
- **Agents read more by default** (see [Connect your agent](#agent)), and unverified signals are visible to the verifier (see [Signals](#e-hot)).
- **Background job kinds that spend money or send outward are off by default for organizations created on 0.3.2.** An owner or admin switches each on in **Settings > Worker**. Existing organizations keep running what they ran.
- **Qualification only considers prospects and customers**, and the first rescan after the update re-scores every scored account once. Run a rescore when you want fresh numbers at once.
- **Outreach drafts are checked before they can go out.** Read the held drafts under **Needs a fix** before you approve a batch.
- **Signal dates are checked everywhere**, and a two-language market no longer defaults to its first language.
- **Existing orgs keep the enrichment binding they applied.** Re-apply the blueprint to pick up the new headcount mapping.
- **Eight additive migrations**: new columns on the enrichment run, the agent record, the worker heartbeat, the instance state row and the HubSpot completeness snapshot, and three new tables. Nothing you stored changes.
- **Going back** swaps the images to 0.3.1 and keeps the added columns and tables. Wait until no enrichment run is `queued` or `running` first: 0.3.1 cannot read an unfinished 0.3.2 run (see Roll back above). From 0.3.3 the rollback check refuses while one exists.

Full notes: [GTM OS 0.3.2](https://ay-automate.github.io/gtmos-releases/release-0.3.2.html).

#### Moving to 0.3.1 from 0.3.0 {#upgrade-031}

- 0.3.1 is reached from 0.3.0 and needs `@gtmos/cli` 0.3.1 or newer. Pin it with `gtm upgrade --to 0.3.1 --yes`. If anything fails, `gtm upgrade --rollback 0.3.0` swaps the images back.
- Agents run `connections.test`, `connections.preflight` and `crm.sync` directly with a granted key; send `mode: "propose"` for the old proposal.
- An agent never stores a key pasted in chat, and live email lanes need a postal address.
- Scores from the stock model become provisional. On an existing organization, an owner can run the one-time rescore.
- Full notes: [GTM OS 0.3.1](https://ay-automate.github.io/gtmos-releases/release-0.3.1.html).

#### Moving to 0.3.0 from 0.2.6 {#upgrade-030}

- **From 0.2.6 only.** An instance on 0.2.5 goes to 0.2.6 first; `gtm upgrade` plans that hop. 0.3.0 needs CLI 0.3.0 or newer.
- Pin it with `gtm upgrade --to 0.3.0 --yes`. The images come from `ghcr.io/ay-automate`.
- This release has 27 migrations since 0.2.6, and every one only adds. An organization marked as schema tier whose data is still in the shared tables blocks the update; the updater names it and prints the fix.
- **Before you upgrade, find the agent-key automations that will stop.** From 0.3.0 an outside agent key can no longer run the old `composio.*` operations, or the operations that reach connected apps outside `integrations.*`. They answer `FORBIDDEN`. Read the operation log (`audit.list` as an owner or admin) to find the keys, then grant each one the apps and tools it needs with `agent.set_grants` in a signed-in session. People and the built-in agents are not affected.
- Set `PUBLIC_CONSOLE_URL` on the api service, then link the project key in **Integrations > Apps**, paste the verifier address into the project's callback verifier setting, and connect again the apps made under the old sign-in.
- In production, an `UNSUBSCRIBE_TOKEN_SECRET` left at the public default value is refused for contact unsubscribe links too. Set a real secret before you upgrade.
- Organizations on a dedicated database are not migrated by any upgrade path.
- Going back to 0.2.6 is `gtm upgrade --rollback 0.2.6 --yes`, which refuses while the database holds what 0.2.6 cannot read and prints the fix. Never swap by hand.
- Full notes: [GTM OS 0.3.0](https://ay-automate.github.io/gtmos-releases/release-0.3.0.html).

#### Older upgrades

- **0.2.6 from 0.2.5:** needs CLI 0.2.6 or newer. 5 additive migrations. Connect a model and set a monthly cap afterwards. Full notes: [GTM OS 0.2.6](https://ay-automate.github.io/gtmos-releases/release-0.2.6.html).
- **0.2.5 from 0.2.2 (or CLI 0.2.3 or 0.2.4 on 0.2.2 images):** upgrade the CLI first, and name the target (`--channel stable`), because an install set up with `--version 0.2.2` is pinned. Ports become local-only (see [Self-host on a server](#selfhost)), and [Security defaults](#security) apply. Full notes: [GTM OS 0.2.5](https://ay-automate.github.io/gtmos-releases/release-0.2.5.html).
- When a release in between is marked as a required stop, `gtm upgrade` plans it as an extra hop and takes a backup at each hop.

#### Check it worked

1. `gtm doctor` shows the sources you expect as live, and its Harness section has no stale line.
2. `GET /health` reports the new version on the API, worker, MCP server and console.
3. The upgrade reported that verification passed, and a backup exists in your backups folder.
4. Row counts of your main tables match what you noted before.
5. A rescan preview (`score.rescan_preview`) looks reasonable before the first rescan.
6. Dry Mode send check: propose one send to an internal address and confirm that it waits for approval.
7. **Settings > Proof library**: add one proof and check the claims check passes and blocks as expected.

With the updater service installed (`gtm updater install`), instance admins can also update from **Settings > Updates**.

If something looks wrong:

- The upgrade refused before changing anything: read the message. It names the failed check (signature, path rule, CLI too old, disk, a non-additive migration).
- It failed part way: the images were swapped back and your backup is in the backups folder. Run `gtm doctor` and `GET /health` to confirm what is running.
- You need data from a backup: use `gtm restore` (see [Backup](#backup)). It never writes over the live database.

### Backup, export, restore and verify a release {#backup}

Goal: take your own backup, restore without ever writing over live data, leave with an organization's data, and check that a release is the one that was published.

#### Take a backup

```bash
gtm backup
gtm backup --out /safe/place/before-change.dump
```

`gtm backup` takes a verified `pg_dump` of the whole instance (every organization) into the instance's `backups` folder, as `gtmos-backup-<stamp>.dump` with a `.meta.json` next to it. It changes nothing.

- The backup is read back before it counts. An unreadable file is renamed `.unverified` and the command fails.
- The `.meta.json` names the master key the backup needs as a fingerprint, never the key. `gtm backup` exits 3 when the key in your `.env` does not open the database's data keys; the backup is still kept.
- It **never holds the master key**: no `GTMOS_MASTER_KEY` and no database role passwords. Your stored credentials are in it, sealed with the master key. Keep the key apart from the backup: without it a restore brings your data back but not your connections.
- It is **not encrypted** and holds personal data. Keep the `backups` folder private and copy backups off the machine, encrypted.
- It is a logical dump, consistent as of one moment, not point-in-time recovery. Schedule `gtm backup` yourself (cron, Task Scheduler).

Every `gtm upgrade` also takes and rehearses a `gtmos-pre-upgrade-<stamp>.dump`, and keeps `.env.pre-upgrade-<stamp>` and `docker-compose.yml.pre-upgrade-<stamp>` beside it. The newest five are kept. It can be restored the same way, but on 0.3.2 without `--yes`: its `.meta.json` lacks the master key details, so `gtm restore <file> --yes` is refused with exit code 3 and changes nothing. From 0.3.3 this is fixed.

#### Keep the master key apart

Every stored credential (connections, OAuth tokens, SSO secrets) is sealed with `GTMOS_MASTER_KEY`. Without it a restore brings back all your data, but every stored credential is unreadable. Copy the key from `.env` into a password manager or secret store when you install, and again whenever you change it, and keep it somewhere other than next to the backups.

#### Restore

```bash
gtm restore backups/gtmos-backup-<stamp>.dump
gtm restore <file> --yes
```

Interactively it asks you to type the database name. What it does, in order:

1. Before touching anything, it checks the file is readable and the database roles exist (on a brand-new instance, run `gtm up` once first). If the master key in `.env` differs from the one the backup was sealed with, an unattended `--yes` restore is refused; interactively you see the warning first. `--force-key-mismatch` is only for when you accept losing stored credentials.
2. It stops the api, worker, mcp and console.
3. It **never restores over the live database**: `gtmos` is renamed to `gtmos_before_restore_<stamp>` and kept, and the backup is restored into a new database by section.
4. If any step fails, the new database is dropped, the old one is renamed back, the apps are started again, and the command says so.
5. On success it checks the master key opens the restored data keys and prints how to start the apps: `docker compose --env-file .env -f docker-compose.yml up -d`. Drop `gtmos_before_restore_<stamp>` yourself when you are satisfied.

There is no organization-scoped restore. To recover one organization, restore a backup into a scratch instance and copy what you need.

> [!CHANGED] From 0.3.2
> `gtm backup` and `gtm restore` are new. On 0.3.1, take a dump from the instance folder in a POSIX shell (a PowerShell redirect corrupts the binary file): `docker compose --env-file .env -f docker-compose.yml exec -T postgres pg_dump -U gtmos -d gtmos -Fc > backups/gtmos-manual.dump`. To restore on 0.3.1, follow the manual steps `gtm upgrade --help` prints, and never skip renaming the live database first.

#### Export one organization

```bash
gtm org export --org <id> --out <dir> [--format parquet|sql] [--env <env>] [--dry-run] [--database-url <url>]
```

- It writes a portable bundle for one organization: one Parquet file per organization table (the default), or with `--format sql` a single dump of column-by-column INSERT statements, plus a manifest of each table with its row count and file.
- With `--env` and `GTMOS_API_URL` set, it adds the configuration of that environment as config files.
- It connects as the restricted application database role with the one organization selected, so row-level security applies and it can only read that organization's rows. It does not read user accounts or sessions, and it never changes the database.
- `--dry-run` prints the plan and writes nothing. Nothing loads this bundle back into an instance yet.

#### Verify a release

- **The signed release list.** Releases are announced in `releases.json`, signed with an ed25519 key (`releases.json.sig`). The CLI trusts only the release keys built into it. The default address is `https://ay-automate.github.io/gtmos-releases/releases.json`, and `GTMOS_RELEASE_MANIFEST_URL` overrides it (an air-gapped site serves a mirrored list that is still signed).
- **What the list says.** For each release: the version, date and channel, whether it is a security release, the minimum CLI version, the oldest version it can be reached from, any required stops, whether it is additive-only, and the sha-256 digest of each of the api, worker, mcp and console images. A list may claim at most 90 days of life.
- **What the CLI checks, before anything changes.** The signature, the schema and the expiry; the path; that the images come from an allowed registry (`ghcr.io/ay-automate` unless you mirror); and after the pull, that every pulled image's digest equals the signed digest. Any failure refuses the upgrade.
- **Check it yourself.** `gtm upgrade --check` fetches and verifies the list and prints what it offers, and changes nothing. To check an image by hand, pull it and compare its registry digest with the one in `releases.json` for that service.

#### Your own cloud (BYOC)

`gtm byoc plan|apply|destroy --cloud aws|gcp|azure --region <region>` provisions one GTM OS instance in your own cloud account with Terraform: a managed Postgres database, the api, console, worker and MCP services, storage, a secret store and a load balancer, with the same four images as self-host. `aws` is the default. `plan` works offline without cloud credentials and shows what it would create. `apply` and `destroy` refuse to run without `--yes`, real credentials and Terraform installed. **Honest scope:** a live deployment into a real cloud account has not been performed, and the GCP and Azure setups are a preview.

### Troubleshooting {#troubleshooting}

Errors carry a `remediation` field: read it first. If nothing matches, ask your agent to read `docs/gtmos/guides/08-troubleshooting.md` in your workspace.

| You see | Fix |
|---|---|
| "No commands match /setup-gtmos" | Restart Claude Code in the folder after `gtm init`. |
| `/mcp` shows gtmos failed, or `UNAUTHORIZED` "No valid session or agent token" | Set `GTMOS_AGENT_TOKEN`, open a new terminal, restart Claude. Expired or revoked key: create a new one. |
| MCP tools stop working after a stack restart or upgrade | Wait until the stack is healthy, then `/mcp`, pick gtmos, reconnect. If tools do not return, restart the coding agent. |
| A port is already in use during setup | Re-run setup with `--console-port`, `--api-port`, `--mcp-port` or `--postgres-port`. |
| Sign-in sits on "Signing in..." with no error | Open the console at `localhost`, not `127.0.0.1`. |
| "An action proposed by your own agent must be approved by a different person" | The approver (a second admin) approves, or an owner switches **Settings > Safety** to "I can approve my own changes". |
| "An action cannot be executed by the identity that proposed it" | The approver or another member executes. |
| Banner "N definitions are in dev, not live" | **CRM > Environments**, Go live: sign all, promote, approve. |
| Qualification shows `score.default.v1` | Sign and promote your `definition.scoring_model` `default`. |
| An account shows "Not scored" | It is not marked prospect or customer. Mark it prospect and it is scored again. |
| `VALIDATION_FAILED` `Invalid input for "<op>": unknown key "x". Nothing ran.` | Drop the extra key (from 0.3.2 unknown keys are refused). Read the inputs with `gtm_describe`. |
| `unknown key "input"` over REST | Send the operation's fields directly as the JSON body, with no `input` wrapper. |
| "The project key was not accepted" | Paste a new project key in **Integrations > Apps**. |
| "The linked key is a Composio Connect key" | Use the project key (`ak_`), not a sign-in or Connect key. |
| "... is no longer connected. Reconnect it in Integrations." | Open the app and connect again. |
| The connect sheet asks for client details (Pipedrive, Meta Ads, LinkedIn Ads, Webflow and some others) | That app needs your own OAuth app: enter its client details first. |
| "Succeeded, read nothing" | The app answered with an empty list. Check the account and workspace named in the warning. |
| "No data source has been connected yet." while a CRM is live | On 0.3.1, open the app in **Integrations > Apps** and run **Sync now**. Fixed in 0.3.2. |
| The signal scan says "Web research is not connected, so nothing was scanned" although looot is connected in the console | On 0.3.1, also put `LOOOT_TOKEN` in `.env` and recreate the api, worker and mcp containers. From 0.3.2 the console key is enough. |
| An agent or MCP client sees no signals | Under Strict, unverified signals wait for a person. On 0.3.1 agents see an empty feed: verify in the console. |
| An agent is refused an app read with `agent_denied_tool` | On 0.3.1 an owner or admin, signed in as a person, calls `integrations.tool_policy.set` for that tool. The console cannot do this: its tool editor sets only the effect class and on or off. From 0.3.2 granted read-only tools work. |
| A large enrichment run times out | On 0.3.1 enrich a handful at a time. From 0.3.2 runs over two records are background jobs; check that the worker runs. |
| `lane_required` | Pick a sending lane; activate it first. |
| `mailbox_required` | Connect Gmail or Microsoft 365 with Send mail; pick the mailbox. |
| `sender_address_required` | Add the sender postal address on the consent card in Setup, or in the lane, then sign and promote it. |
| `blocked_draft_hygiene` or `duplicate_draft` | Edit the draft as the reason says, or discard the duplicate. See [Draft checks](#e-outreach-checks). |
| Sends stay drafts, no approval appears | Dry Mode applies. The held message names the switch: organization Dry Mode or the engine's own mode, both in **Settings > Safety**. |
| "... did not use the model: AI calls are held while Dry Mode is on" | An owner or admin releases the AI hold in **Settings > Safety**, or turns Dry Mode off. |
| `NOT_CONFIGURED` "Google Search Console is required for SEO & GEO"; `gtm doctor` ERROR `connector.gsc` | Connect Search Console (Connected accounts, Use for org, or as an app) and set the property. |
| "The GSC property must be a Search Console property" | Use `sc-domain:example.com` or `https://www.example.com/`. |
| "... does not hold the "engine.configure" scope" / "connection.manage" | New agent key with the Full GTM engineer preset. |
| `APPROVAL_REQUIRED` on enrichment or data | Spend is above the per-call cap; approve it, or price smaller batches. |
| `402 insufficient_balance` | Top up looot. Do not retry. |
| Search results say `mode: "text_only"` | Add an OpenAI, Gemini or OpenRouter key, then **Settings > Search index**, **Reindex now**. |
| "Sent" in demo mode but nothing arrived | Demo mode uses a fixture sender. Run live with a real sender. |
| Readiness says FIXTURE | Demo data, not real. Configure the provider; never present it as real. |
| `VALIDATION_FAILED` "Unknown environment" | Typo in the environment name; use `dev`, `staging` or `prod`. |
| The console or API stops answering by IP address or hostname after an upgrade | The ports are local-only since 0.2.5. Put a reverse proxy in front, or set `GTMOS_BIND_ADDRESS=0.0.0.0` in `.env` and run `gtm up`. See [Self-host on a server](#selfhost). |
| The API, worker or MCP container exits at start and the log names `GTMOS_LIVE` | Set `GTMOS_LIVE` to `true` or `false` in `.env` and run `gtm up`. |
| `gtm upgrade` says the CLI is too old | `npm i -g @gtmos/cli@latest`, then run it again. |
| `gtm upgrade` did not move my instance | A plain `gtm upgrade` never moves a pinned install. Use `--channel stable` or `--to <version>`. |
| `gtm restore` refuses with a key mismatch | Put the original `GTMOS_MASTER_KEY` in `.env`, or restore interactively and accept losing stored credentials. |
| `POLICY_DENIED` `blocked_unbacked_claim` | The content states a fact with no active proof. Add proof in **Settings > Proof library**, or reword it. See [Proof library and claims](#proof). |
| A member gets `FORBIDDEN` on a CSV import or bulk edit | An owner or admin turns on **CRM settings > Members can import CSVs and bulk-edit records**. |
| CSV import lists contacts with no company match | Fix the `company` column (website or exact name) and import those rows again. The import never creates accounts. |
| `gtm doctor` reports a stale harness | Run `gtm init --refresh` in the project folder. "Unstamped" on an older project is informational. |
| A key is set in `.env` but the organization reads "not configured" | The provider is not in `GTMOS_PLATFORM_CREDENTIAL_PROVIDERS`. Add it, or add a connection in the organization. |
| No nudge email arrives | Email is opt-in per person (notification preferences), and the instance needs an email transport. `gtm doctor` shows it. See [Email for invitations](#email-transport). |
| An invitation, verification or password reset email never arrives | The instance has no email transport. Set one in `.env` and run `gtm up` again, or add the teammate with `gtm member add`. |
| Disk or RAM low, Docker stuck | Close heavy apps, restart Docker Desktop. Never delete volumes of a stack you need. |

## Customize anything with your agent {#flexibility}

Your agent (Claude Code, Codex, or any MCP agent) reaches GTM OS through the same operations the console uses: 1025 of them, and 47 definition kinds. If you can do it in the console, your agent can do it, and much more you would not want to click through: engines, the data model, data, integrations, blueprints and screens. You describe the outcome. It reads the live schema, writes the change in `dev`, verifies it, and tells you what a person must approve.

| Area | Your agent can change |
|---|---|
| Engines | Scoring models and thresholds, ICP fit, signal weights, plays and triggers, lanes, sequences, brand voice, workflow flags, research settings, model routing |
| Data model | Custom fields, custom objects and relationships, identity rules |
| Data | Imports, CRM sync, any-app source mappings, enrichment runs, de-duplication, record fixes (as proposals) |
| Integrations | Connection tests, connected apps and their accounts, MCP servers, capability bindings |
| Blueprints and packages | Apply the closest blueprint, customize it, propose package installs and upgrades |
| Screens | Declarative apps (record page, queue, table, dashboard) under **Apps** |

Slash commands in your workspace: `/setup-gtmos`, `/build-gtm-system`, `/go-live-check`, `/define-object`, `/create-play`, `/wire-connector`, `/build-app`, `/onboard-blueprint`, `/describe-ops`, `/compile-rule`, `/tune-economics`, `/design-abm`, `/set-brand-split`.

### Example prompts

#### Add a custom object

```text
Add a custom object Partner with a name, a tier (gold, silver, bronze) and a link to the company. Let deals point to the partner who referred them.
```

Claude checks the `stdlib/gtm.partner` module first; otherwise it proposes and validates an ontology ChangeSet. You publish it in **CRM > Model**, and it goes through Approvals.

#### Map an app to signals

```text
Map our Typeform demo-request responses to signals, every hour, matched to contacts by email.
```

Claude previews the Typeform list tool live, writes a source mapping (append mode, hourly), proposes it, and syncs once it is signed. You connect Typeform on the Apps tab and sign the mapping.

#### Post qualified accounts to Slack

```text
Create a Slack bot that posts every newly qualified account to #sales with its top reasons, and wire it in.
```

Claude recommends the install on **Settings > Slack** for alerts, creates or joins the channel, writes a play that reacts to qualification and posts, and simulates it. You click the Slack consent, sign and promote the play, and approve the posts that go out through the gate. For an agent of your own, use its [Post to Slack step](#post-to-slack).

#### Tune scoring

```text
Change the scoring weights: hiring signals 35, funding 25, and qualify accounts at 65 instead of 60.
```

Claude edits `definition.scoring_model` key `default` in dev and shows the diff; after promotion, it scores an account to prove your version is used. You sign and promote (**CRM > Environments**, Go live).

#### Use an internal API

```text
Add our internal API as an MCP server (https://tools.example.com/mcp) and use its company lookup tool in enrichment.
```

Claude registers and tests the server, binds an enrichment capability to the tool, and verifies it in readiness. You paste the auth value in the MCP servers card if you keep it private, mark the tool Read, and sign the binding.

#### Add a screen

```text
Build a table app of open deals by stage with value and owner, and a queue of accounts that need review.
```

Claude scaffolds declarative apps from the object types and proposes them. You approve them and open them under **Apps**.

### What needs a person by default

- **Approve, reject, execute** any proposal, **sign** definitions and **publish** ontology changes.
- **OAuth consent clicks**: linking the integrations account and every app sign-in, Google, Microsoft, Slack. Your agent gives you the link.
- **Typing a key**: your agent sends a one-time link and never takes a key from the chat.
- **Dry Mode off**, an engine live, the AI hold released (**Settings > Safety**).
- **Deploying an agent**, agent keys, roles, members, gate policies, and MCP tool effects (no agent can widen its own authority).
- DNS records at your domain host, and turning on research auto-apply.

The exceptions are set up by a person: an envelope a person approved, and in a solo workspace one named agent with a limited grant (see [Approvals](#approvals)).

## CLI reference {#cli}

Every `gtm` command, grouped by task. `gtm help` prints the same list for your installed version. Commands that talk to a running instance read `GTMOS_API_URL` (the base address, without `/v1`), `GTMOS_TOKEN` (a session token or an agent key) and `GTMOS_ORG` (the organization id). Where `--org` is shown, those variables are the default.

#### Install and first run

| Command | What it does | Key flags |
|---|---|---|
| `gtm up` | Writes a pinned `docker-compose.yml` and a `.env` with generated secrets into a folder, then starts the released images with Docker. Never overwrites an existing `.env` without `--force`. | `--version`, `--channel`, `--registry`, `--dir`, `--dry-run`, `--no-start`, `--force`, `--no-pull`, `--bind`, `--postgres-port`, `--api-port`, `--console-port`, `--mcp-port` |
| `gtm setup [dir]` | First run in one command: up, wait for the API, bootstrap, who approves (just you or a team), onboard, worker, harness. Just you is the default without `--approver-email`. Idempotent. `gtm setup --help` lists every option. | `--org`, `--email`, `--blueprint`, `--solo`, `--team`, `--approver-email`, `--password`, `--no-harness`, `--demo`, `--live` |
| `gtm bootstrap` | Creates the first operator and organization on a self-hosted instance. Idempotent. | `--email`, `--password`, `--org`, `--slug`, `--name`, `--dir` |
| `gtm onboard` | Creates an organization and seeds it from a blueprint in one run. `--dry-run` creates nothing. | `--org`, `--email`, `--password`, `--slug`, `--name`, `--blueprint`, `--env`, `--dry-run` |
| `gtm member add` | Adds a verified teammate (for example the second approver) without sending email. Idempotent. | `--email`, `--password`, `--role` (admin or member), `--org`, `--name` |
| `gtm init [dir]` | One-command workspace bootstrap: checks the instance and your agent key, writes the Claude Code and Codex harness and `docs/gtmos/`, and prints GO or NO-GO. `gtm init --refresh` updates files made by an older CLI. `gtm harness` is the same scaffold on its own. | `--url`, `--key`, `--env`, `--yes`, `--refresh`, `--offline` |
| `gtm init secrets` | Generates the random secrets a fresh self-host needs (`BETTER_AUTH_SECRET`, `GTMOS_MASTER_KEY`, `AUDIT_CHECKPOINT_SIGNING_KEY`). | `--write [file]`, `--force`, `--bytes` |
| `gtm init --org <id> --blueprint <file>` | Seeds the config store directly from a blueprint (it proposes a change set). Add `--git` for an optional git mirror of your configuration. | `--org`, `--env`, `--blueprint`, `--git`, `--repo` |
| `gtm login` | Signs in and prints the `GTMOS_TOKEN` export line. `--instance <dir>` reads the stored owner password, and the email and console URL from that folder's `.env`, and never prints them. In your own terminal, `--as owner --reveal` shows the owner password and `--as approver --reveal-once` shows the approver password once. | `--email`, `--password`, `--console-url`, `--instance`, `--as`, `--reveal`, `--reveal-once` |
| `gtm token create`, `list`, `revoke` | Agent keys for MCP: `create` shows the key once, `list` shows agent, scopes and last use, `revoke <key-id>` stops one at once. | `--name`, `--client` (claude-code, codex or other), `--preset` (full-gtm-engineer, strategist, revops, sales, read-write or read-only), `--scopes`, `--expires-days` (1 to 365, or never), `--json` |
| `gtm runner login`, `run`, `doctor` | The [subscription runner](#subscription-runner): store the runner key, run the built-in agents on your model subscription CLI, and check the CLI, its sign-in and the key. | `--api-url`, `--org`, `--vendor` (claude or codex), `--dir`, `--once`, `--concurrency` |
| `gtm doctor` | One line per model provider, capability backend, connector and sender: live, fixture or not configured, with the fix. Also checks default content per environment and your harness. | `--status` (live, fixture or not_configured), `--json`, `--strict` (exit 1 unless everything needed is live) |

#### Config as code

| Command | What it does | Key flags |
|---|---|---|
| `gtm plan` | Previews what a change would do against your live configuration. | `--env`, `--org`, `--from <blueprint>`, `--repo`, `--json` |
| `gtm apply` | Proposes the change set, which goes through Approvals. With `--from` the blueprint is validated first. | `--env`, `--org`, `--from`, `--param name=value`, `--sender-physical-address`, `--gsc-property`, `--breaking` |
| `gtm check` | For CI: plans across environments and exits non-zero on issues or drift. | `--envs a,b`, `--org`, `--from`, `--repo` |
| `gtm mirror export` | Writes the current configuration onto the optional git mirror. | `--repo`, `--env`, `--org` |
| `gtm definition propose-for-signing`, `sign`, `sign-all` | Moves a definition from draft to proposed to signed. Signing is for a person, never an agent. `sign-all` signs every proposed definition in an environment except the ones you proposed. | `<kind>/<key>`, `--env`, `--version`, `--kind`, `--json` |
| `gtm promote` | Proposes promoting one resource (`<kind> <key> <from> <to>`), or with `--all <from> <to>` every signed definition under one approval. | `--all`, `--preview` |
| `gtm rollback` | Proposes rolling one resource back to an earlier version. | `<kind> <key> --to-version <n>`, `--env` |
| `gtm blueprint list`, `show`, `upstream`, `upgrade` | Browse blueprints, see where an organization's blueprint came from, and diff an upgrade. See [Blueprints](#blueprints). | `--org`, `--to`, `--from`, `--env`, `--dry-run`, `--yes`, `--allow-breaking` |
| `gtm lane activate <laneKey>` | Proposes activating a sending lane. The approval grants the lane's budget and lets it go live. | `--env`, `--json` |
| `gtm play simulate <playKey>` | Replays a play over the last N days with no writes. | `--env`, `--since 30d`, `--json` |
| `gtm integrations pack generate <app>` | Proposes a mapping pack for one object of a connected app from a small metered sample read. Nothing is signed. | `--object` (contacts, accounts, deals or signals), `--tool`, `--account`, `--json` |
| `gtm app generate <objectType>` | Scaffolds a declarative app from an object type. | `--kind` (record_page, queue, table or dashboard), `--metrics`, `--out`, `--label`, `--icon` |
| `gtm connect <provider>` | Binds a source: stores the connection, sets its binding mode, runs preflight and profiling, and prints the access board. | `--mode` (replicate, soft_merge, federate, in_zone or sheet), `--object-type`, `--org`, `--env`, `--secret`, `--label`, `--fill-rate-floor`, `--json` |
| `gtm capabilities discover`, `inspect` | `discover` lists the backend operations that can serve a capability and can pin one into your bindings. `inspect` shows an operation's price and inputs for free. | `--pin`, `--repo`, `--backend` (native, composio, looot, nango, mcp or fixture), `--capability` |
| `gtm pkg scaffold`, `validate`, `build`, `test`, `sign`, `publish`, `registry list`, `provenance`, `lock`, `upgrade` | Offline package tooling: write a starter manifest, lint it, hash it with a software bill of materials, check eval files, sign it with Ed25519, publish to a local registry, and plan an upgrade. | `--tier`, `--dir`, `--out`, `--key` or `--generate-key`, `--registry`, `--to`, `--dry-run`, `--yes`, `--env`, `--org` |
| `gtm pkg install`, `enable`, `disable`, `uninstall` | Proposes the lifecycle change through the approval gate (needs your instance). | `--org`, `--env`, `--purge` |

#### Watch and diagnose

| Command | What it does | Key flags |
|---|---|---|
| `gtm logs` | Lists durable flow runs, newest first. | `--status`, `--flow`, `--limit`, `--json` |
| `gtm trace <runId>` | Shows one run with its step journal. | `--json` |
| `gtm describe` | Prints the operation catalog. Needs no login. | `--class` (Q, D, T, E or M) |
| `gtm hooks list` | Shows the registered guards, transforms, listeners and lifecycle hooks. | |
| `gtm profile` | Profiles one object type: fill rate, cardinality and a drift baseline. Reads the database. | `--object-type`, `--org` |
| `gtm codegen` | Regenerates the SDK, OpenAPI document, reference docs and `llms.txt` from the live operation registry. Meant for working on GTM OS itself. | `--org` |
| `gtm enqueue-retention-sweep`, `gtm enqueue-listener-dispatch`, `gtm enqueue-webhook-dispatch` | Seeds the first tick of a self-rescheduling background job for one organization. | `--org` |

#### Run and upgrade the instance

| Command | What it does | Key flags |
|---|---|---|
| `gtm upgrade` | Upgrades an installed instance: signed release list, pull, additive-only check, verified backup, rehearsal, migrate, verify, image swap back on failure. `--rollback <v>` goes back after a successful upgrade, after a check. See [Upgrade GTM OS](#upgrade). | `--to`, `--channel` (stable, beta or edge), `--dir`, `--dry-run`, `--yes`, `--wait-timeout`, `--skip-rehearsal`, `--keep-compose`, `--check`, `--rollback-check <v>`, `--rollback <v>` |
| `gtm backup` | A verified `pg_dump` of every organization into the instance's `backups` folder, with a `.meta.json` naming the master key it needs as a fingerprint. Changes nothing. See [Backup](#backup). | `--dir`, `--out` |
| `gtm restore <file>` | Restores a backup without ever writing over the live database: it renames it to `gtmos_before_restore_<stamp>`, restores into a new one, and puts the old one back on failure. | `--dir`, `--yes`, `--force-key-mismatch` |
| `gtm worker start`, `status`, `stop` | The background worker: start it, read in plain words whether it runs and what waits, or stop it. | `--dir` |
| `gtm version` | The CLI and instance versions and what the release list offers. Same as `gtm upgrade --check`. `--check-install` checks that this install loads its database client. | `--dir`, `--check-install` |
| `gtm updater install`, `uninstall`, `status`, `run` | The updater service behind **Settings > Updates**. `run` runs its loop in this terminal. | `--dir`, `--once` |
| `gtm org export` | Exports one organization's data and configuration. See [Backup](#backup). | `--org`, `--out`, `--format` (parquet or sql), `--env`, `--dry-run`, `--database-url` |
| `gtm byoc plan`, `apply`, `destroy` | Deploys into your own cloud account with Terraform. | `--cloud` (aws, gcp or azure), `--region`, `--registry`, `--version`, `--project`, `--api-url`, `--console-url`, `--dry-run`, `--force`, `--yes` |
| `gtm fleet list`, `rollout`, `billing`, `token`, `agent`, `serve` | The managed-fleet control plane for an operator who runs many instances, and the instance-side agent that enrolls and pulls a desired version. | `--channel`, `--version`, `--region`, `--health`, `--wave`, `--dry-run`, `--durable`, `--json` |

Anything that approves, signs, executes or turns Dry Mode off stays with a person, so none of these commands does it for an agent.

## Glossary {#glossary}

| Term | Meaning |
|---|---|
| Operation | One capability (for example `score.score_account`). Console, CLI, API and MCP all call the same operations, 1025 in all. Classes: Q read, D data write, T stage change, E customer-facing effect, M config. |
| Engine | An installed package that does one GTM job. In the console: Signals, Qualification, Outreach, Performance Ads, SEO & GEO, Enrichment, Merges, Plays and Routing. The research agent supports them. |
| Qualification | The display name of the Score engine. Its key, its `score.*` operations and its routes keep the word score. |
| Definition | Versioned config an engine reads: scoring model, lane, play, binding, source mapping, segment, persona. There are 47 definition kinds. |
| Blueprint | A general template that seeds a whole motion (definitions, plays, lanes, metrics) in one change. |
| Package | Anything installable: engines, screens, connectors, ontology modules, blueprints. |
| Ontology | The data model: built-in `gtm.*` objects plus your custom fields and `custom.*` objects. |
| Proposal / approval | A pending action that, by default, runs only after a person approves and executes it. |
| Four-eyes | Under "A second person must approve", the proposer, and the person whose agent proposed, can never approve, sign or execute it. |
| Environment | `dev`, `staging`, `prod`. Runtime reads prod. |
| Sign / promote | A person signs a definition in dev; promoting copies signed versions up to prod. |
| Lane | A sending channel with caps, checks, budget, domain and sender postal address. Every send needs an activated lane. |
| Agent key | A `gtm_...` key your agent uses. It acts for you and, by default, cannot approve. |
| Agent builder | **Settings > Agents**: draft, deploy, pause, resume and roll back the agents that run inside GTM OS. |
| Subscription runner | A way for the built-in agents to use a person's Claude or Codex subscription instead of an API key. |
| Dry Mode | A switch that turns customer-facing actions into drafts. It exists for the whole organization and for each engine, and the stricter one applies. |
| AI hold | The part of Dry Mode that keeps AI calls from reaching a model provider until an owner or admin releases it. |
| Claims gate | The check that every factual claim in outbound content is backed by active proof, when an action is proposed and again before it runs. |
| Proof library | Your approved case studies, metrics, testimonials and logos, each with a permission and an optional expiry. |
| Signal strength | How much recent evidence there is for an account or person. It drives alerts and enrolment and is not the qualification score. |
| First win | One of the milestones, computed from events and the live state of your workspace, that shows how far your workspace has come. |
| Harness | The files `gtm init` writes in your project (skills, subagents, commands, MCP config, docs) so your agent can run GTM OS. |
| looot | The third-party data provider: enrichment, emails, phones, lists, intent, SEO keyword data. |
| Integrations | The hub for your apps, models and keys, with the tabs Apps, Agents, Needs, To sign and Other. |
| Source mapping | A signed rule that maps any app's records into GTM OS objects. |
| Readiness | The live status of every connection: live, stored not verified, failed, fixture, not configured. |
| Demo vs live mode | Demo serves fake fixture data where a key is missing. Live fails with `NOT_CONFIGURED` instead. Real go-live needs live mode. |

## Known limitations and what is not in this release {#not-built}

Plan around these before you promise them to your team.

#### Not built yet

- **Create in CRM.** There is no gated "create a record in the CRM" action. CRM writes stay update-only, and high-risk writes into connected apps need per-record approval.
- **Custom field display and filters.** "Show in tables" and "Allow filtering" on a custom field are stored, but the Companies and Contacts lists have no such columns or filters yet. Record filters over the API and MCP do work.
- **Company context for AI steps.** Only brand voice, proof and customer phrases reach drafts. The rest of your company context does not yet.
- **Connectors without a native card:** Instantly, lemlist, Smartlead, Gong, Mixpanel and Amplitude. Connect them as apps.
- **Deferred engines and features:** new engines (ABM, sales intelligence, lifecycle, reporting); the ads creative loop, audience sync and offline conversions; routing SLAs and escalation; merge batches and learning from rulings; play holdouts and a larger play library; GEO gap fixes and a link graph; more vendor skill packs.
- **Not in 0.3.3:** messaging channels other than email and LinkedIn (WhatsApp, Instagram, Telegram, Messenger). See [Known limits](https://ay-automate.github.io/gtmos-releases/help/known-limits.html) for what else 0.3.3 does not do yet.
- **White-label per client** (a custom domain per client) is not available. Agencies use delegations. **Settings > Navigation** sets a workspace accent colour, logo and light or dark default.
- **Expansion and reorder** for existing customers is not a shipped motion. Your agent can compose a custom segment and play, and renewal runway ships as a play.
- No **DNS** operation: lane activation checks SPF, DKIM and DMARC, but you add the records at your DNS host.
- There is no **viewer** role, and no organization-scoped restore.

#### Works, with a caveat

- **Nudge email needs SMTP.** Setup reminders to your own team are emailed only when the instance has an email transport, and only to people who opted in. Otherwise they appear in the console only.
- **CSV import limits.** One import call takes up to 1,000 rows (the console splits larger files into chunks for you) and 10,000,000 characters of CSV text. Members cannot commit an import or a bulk edit unless an owner or admin turns that on. A contact or deal whose company is not found is imported without a company link: the import never creates a company. A row that looks like an existing record, or like an earlier row of the same file, is held for review instead of written.
- **Dry Mode stops customer-facing actions only.** While it is on, every customer-facing (E-class) operation becomes a logged draft with no approval. Data writes (D), stage transitions (T) and configuration (M) operations still run, so a record edit, an import or a config change is real.
- **The strict signal gate can look like an empty ranked list on a first test.** New workspaces start on Strict, so third-party signals (a scan, looot data) wait for a person to verify them before they count or reach a seller. See [Signals](#e-hot).
- **Draft checks are a best-effort lint.** They miss rephrasings, other languages and facts that are simply wrong. Every send still goes through the send gates, and by default a person approves it.
- **Signal strength thresholds.** Because repeated evidence of one kind is now capped, accounts that sat near the enrol and alert thresholds on repeated evidence may no longer cross them.
- **Some text still says "Score".** Operation descriptions, the skills text and the Score app label keep the old name until the next skills release and a signed package refresh.
- **Only bulk enrichment is a background job.** Estimates, one or two record runs, refreshing stale values and extra steps still run inside one 30 second transaction, and an organization created earlier keeps its headcount binding until the blueprint is applied again.
- **A timed-out model call** is refused at the model so it cannot spend, but the HTTP request itself is not cancelled.
- **LinkedIn sending** is high risk for your account, needs your explicit acceptance and a real Unipile account, and is not yet verified live.

#### Rough edges

- The Records and Model pages still list ontology keys and type names, because they are model-builder pages.
- A few small icon buttons are under 28 px wide at phone width.
- Derived and metric lineage is empty, and relationship cardinality is recorded but not enforced.

#### Integration maturity

| Integration | Where it stands |
|---|---|
| HubSpot, Google Ads, Meta Ads, Google Search Console, GA4, Resend, looot | Native connectors with a live path (needs your credential) and a fixture path. Google Ads and Meta Ads can also be read through a connected app, which is read-only. |
| Salesforce | The native adapter is fixture-first: it is tested against recorded Salesforce responses, not against a real organization. Connect Salesforce as an app instead. |
| LinkedIn Ads, TikTok Ads | Read-only through a connected app (campaign performance reads). No changes are made from GTM OS. |
| Webflow | Publishing through a connected app, tested with simulated responses and not against a real site. |
| WordPress.com | Drafts only. It never publishes. |
| Self-hosted WordPress | Only through the signed webhook and a receiver you run. |
| LinkedIn through Unipile | High risk, off until an owner or admin accepts it, tested against recorded Unipile responses and not yet verified live. |
| Gmail and Google Calendar | Polled. The wire formats are not yet verified against a live account. |
| Microsoft Teams | A connected app signed in by one person, reading that person's chats and channels, with no settings page of its own. |

#### Needs a live check with real accounts

The code is tested against fake providers, contracts and a live database, but treat these as unverified until you have checked them with a real account:

- Unipile: a LinkedIn message, a connection request and the accept wait.
- Webflow and WordPress.com publishing through connected apps, and self-hosted WordPress through the signed webhook.
- Gmail: a real bounce report arriving in a connected mailbox.
- Resend: send, bounce and complaint events.
- Salesforce: the native adapter is not verified against a real organization. Connect Salesforce as an app instead.
- From 0.3.2: the new and redesigned console pages were not checked visually or walked in a browser, and live Search Console, a live page crawl, live recommendations, the subscription runner, a live Slack post from an agent and a 24 hour soak were not run.

---

GTM OS user guide for 0.3.3. Your project holds more detail in `docs/gtmos/` (refresh it with `gtm init --refresh`). When this page and your live instance disagree, the instance wins.
