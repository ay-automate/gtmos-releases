# Set up GTM OS in order

> The fourteen setup steps in order, from the CLI to live engines: what to do in each, the check that says it is done, and what goes wrong most.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html

Do these steps in this order. Each one has three parts: **What to do** (in the console, with the `gtm` CLI, or by asking your coding agent over MCP), **Done when** (a check you can run), and **What goes wrong most** (with the Help entry that fixes it).

Two rules hold in every step. Your agent never handles a secret: it sends you to the page that takes the key. And by default your agent proposes while a person approves, signs, and loosens a safety switch.

Console paths read like Settings > Safety. Labels are in quotes. Pages are written for 0.3.3, which is not released yet. A "From 0.3.3" box says what 0.3.2 does instead, and a "From 0.3.2" box what 0.3.1 does instead.

> [!CHANGED] From 0.3.2
> Setup is one rail of eight items: Welcome, Connect your AI, Your company, Starting point, Connect your data, Your definitions, Rules and people, Build and launch. In 0.3.1 the rail reads AI model, Welcome, Connect your data, Your definitions, Rules and who approves what, The build, First motion and 90 days.

## What still stands before your first draft {#setup-list}

The Setup page lists, in order, everything between your workspace and its first dry-run draft, in the section "Before your first draft": the setup steps, what still holds the engines (Dry Mode, an engine's missing parts), approvals waiting, open asks and the first draft. Each item says who does it (for example "An owner or admin"), says "An agent may do this." or "A person does this.", and links to where it is done ("Open in Setup", "Open Safety", "Open Approvals", "Open Asks", "Open Outreach"). Optional parts, such as a LinkedIn sender, read "Optional, not needed for a first draft." and never count as blocking.

The rail ("N of M done"), the launch panel, Mission Control's Today and its Next step card, and the sidebar Setup badge all count from this one list, so they agree, and the approval and ask counts match the Approvals and Asks pages. Something that could not be read shows as "Unknown", never as done or 0. Your agent reads the same list with `onboarding.setup_list`.

Mission Control > Today opens with a Next step card that names the one thing to do next, with one button: "Continue setup", "Review approvals", "Review signals" or "Work today's touches". It shows only steps your seat may act on. With nothing left it says "Nothing is waiting for you."

> [!CHANGED] From 0.3.3
> On 0.3.2 the Setup rail, the launch panel and Mission Control count separately and can disagree, there is no Next step card, and agents have no `onboarding.setup_list`. Read Approvals and Asks themselves for the waiting counts.

## 1. Install and upgrade the CLI {#step-1-install-the-cli}

**What to do.** Install or update the CLI, then check its version:

```bash
npm i -g @gtmos/cli@latest
gtm --version
```

The CLI writes the compose file your instance runs with. Before you upgrade an instance, update the CLI first. See [Upgrade and roll back](https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html).

**Done when:** `gtm --version` prints a version that is not older than the release your instance runs or will run.

**What goes wrong most:** `gtm upgrade` stops because the CLI is too old. See [Upgrading needs a newer gtm CLI](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#upgrade-needs-newer-cli).

## 2. Bring up the stack {#step-2-bring-up-the-stack}

**What to do.** Pick one way:

- **With Claude Code.** In an empty folder run `gtm init`, open Claude Code there and type `/setup-gtmos`. Claude checks the machine, asks one grouped question, installs the stack in the `instance` folder and creates your agent key (step 3). It stops only where a person must act.
- **In a terminal.** `gtm setup` runs everything in one command: it starts the stack in live mode, creates the owner and the organization, records who approves changes, points the worker at the organization and scaffolds the Claude Code and Codex workspace.

  ```bash
  gtm setup ./my-gtm --org "Example Co" --email you@example.com
  ```

  Without `--approver-email` this means "just you": you approve your own changes. For a team, add `--team --approver-email approver@example.com`.

`gtm up` only starts the stack. `gtm setup` and `/setup-gtmos` do the rest for you.

The instance `.env` holds the master key, the auth secret and the database passwords. From CLI 0.3.3 the generated owner password is not in it: it is kept in your OS keychain (or a sealed private file where there is none), and `gtm login --instance <dir> --as owner --reveal` shows it in your own terminal. CLI 0.3.2 saves it in `.env` as `GTMOS_OWNER_PASSWORD`. Keep `.env` private and out of git, and keep a copy of `GTMOS_MASTER_KEY` apart from your backups.

**Done when:**

- you can sign in at `http://localhost:3000` with the owner email and password;
- the first line of `gtm doctor` says `LIVE mode (GTMOS_LIVE=true)` (it needs `GTMOS_API_URL`, `GTMOS_TOKEN` and `GTMOS_ORG`; `gtm login --email you@example.com` prints the `GTMOS_TOKEN` line);
- Settings > Worker says "Running", or `gtm worker status` says "A worker is running."

**What goes wrong most:** Docker is not running or cannot pull the images. Start Docker and run the same command again: setup is safe to repeat. See [Could not run Docker](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#could-not-run-docker).

> [!CHANGED] From 0.3.2
> Settings > Worker and `gtm worker start|status|stop` are new. In 0.3.1 check the worker with `docker compose ps` in the instance folder.

## 3. Create the agent key with the full preset {#step-3-create-the-agent-key}

**What to do.** The agent key lets Claude Code or Codex work in GTM OS over MCP. A person creates it: an agent cannot create its own key.

- **Console.** Settings > Developer, "Connect Claude Code / Codex". Under "1. Create an agent key", pick the "Coding agent", give an "Agent name", choose the preset "Full GTM engineer" and press "Create agent key". Copy the key at once: it is not shown again. "2. Connect it" gives the `.mcp.json`, shell and Codex snippets.
- **CLI.** Sign in, then create the key:

  ```bash
  gtm login --email you@example.com
  gtm token create --name claude-code --client claude-code --preset full-gtm-engineer
  ```

Put the key in the `GTMOS_AGENT_TOKEN` environment variable, start Claude Code from a terminal that has it, and type `/mcp`. Never write the key into a file.

With Full GTM engineer the agent can set up and configure everything you can, except approving, creating or killing agent keys, changing roles, browser sign-ins (OAuth) and Dry Mode.

**Done when:** `/mcp` in Claude Code shows the gtmos server connected, the Access section of `gtm doctor` accepts the key, and asking the agent to call `agent.whoami` returns who it acts for.

**What goes wrong most:** the key is not set in the shell the agent started from, so MCP calls are refused. See [No valid session or agent token](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#no-valid-session-or-agent-token).

## 4. Connect models {#step-4-connect-models}

**What to do.** Open Setup > Connect your AI (or Integrations > Agents).

- **An API key.** On "Use your own API key", pick the "Provider", paste the "API key" and press "Test and save".
- **A subscription.** On "Use your Claude or ChatGPT subscription", follow the steps to run the subscription runner on your own computer. See [Subscription runner](https://ay-automate.github.io/gtmos-releases/operate/subscription-runner.html).
- **A cap.** Under "Monthly spend cap", enter a cap in dollars per month and press "Save cap". Model spend above the cap is held for approval.

A new organization holds AI calls while organization Dry Mode is on, so a key test can be held. If the page says "AI calls are held by Dry Mode.", an owner or admin presses "Release AI calls", then tests again. External sends stay held.

Your agent never sees the key. Ask it to read `model.status` after you saved it.

**Done when:** `model.status` returns `configured: true` and `verified: true`, and the cap line reads "Cap: $N per month." (or "No cap set." if you chose "No cap: I understand spend is not limited").

**What goes wrong most:** the key is saved but its test call was held. See [Did not use the model: AI calls are held](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#did-not-use-the-model-ai-hold).

> [!CHANGED] From 0.3.2
> The "Hold AI calls under Dry Mode" setting and the subscription runner are new. In 0.3.1 a model connects with an API key only. In 0.3.1, Dry Mode held AI calls made through the model gateway (AI drafts) and you could not let them run while Dry Mode was on; AI field fill, Studio drafting, the stage map AI suggestion and the adapter mapping were not held.

## 5. Connect the data provider {#step-5-connect-the-data-provider}

**What to do.**

- **Console.** Integrations > Other, card "Looot (company data and enrichment)". Paste the key in "Looot API key" and press "Save and test". The key is sealed and never shown again: keep your own copy.
- **Ask your agent.** "Connect looot." It calls `connections.request_secret` and gives you a private link to type the key, then runs `connections.test`. An agent key that holds `connection.manage` runs the test itself.
- **On 0.3.1, also the instance key.** Set `LOOOT_TOKEN` in the instance `.env` (the older name `LOOOT_API_KEY` also works), then recreate the containers from the instance folder:

  ```bash
  docker compose --env-file .env -f docker-compose.yml up -d
  ```

**Done when:** the card shows "Connected", `connections.test` returns a `resolver` that says a real call uses your key and it is usable, and `gtm doctor` shows the looot backend live.

**What goes wrong most:** on 0.3.1 the Test passes while a scan or a quote says looot is not connected, because only the instance key was read. See [Test says OK, but the scan says not connected](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#test-ok-but-not-connected).

> [!CHANGED] From 0.3.2
> One place for credentials: the console connection first, then the instance `.env`. A key saved in the console works at once for the scan, enrichment and the worker, with no restart. In 0.3.1 the signal scan and quotes read only `LOOOT_TOKEN` from the instance `.env`, so set both.

## 6. Connect the CRM and map pipeline stages {#step-6-connect-the-crm}

**What to do.**

1. **Link your apps account once.** Integrations > Apps, "Link your Composio account": paste the project key (it starts with `ak_`) and press "Link and test".
2. **Connect the CRM.** On the CRM's card (for example HubSpot) press "Connect" and finish the sign-in.
3. **Make it your CRM of record.** On the app's page, Overview tab: "Use as my CRM of record".
4. **Preview the first sync (from 0.3.2).** Ask your agent: "Preview the first CRM sync with crm.sync_preview." It reads only and writes nothing. There is no console page for it.
5. **Sync.** On the app's Data tab press "Sync now". An agent key granted the CRM app can run `crm.sync` itself.
6. **Map every stage value.** Settings > Journeys > Stage maps (also the Setup card "Your CRM stage values"). Press "Guess for me", pick a journey stage for each value or choose "Ignore (no lifecycle meaning)", then press "Save N decisions". An agent's `stage_map.set` becomes a proposal that a person approves.

Revenue and funnel numbers depend on this map. A stage value with no mapping is held: the record keeps its previous stage and a new record waits until the value is mapped.

**Done when:** `crm.sync_status` shows a finished run for each object that read rows, Stage maps shows no value marked "Needs you", and `stage_map.unmapped` returns `total: 0`.

**What goes wrong most:** deals and companies do not appear because their stage value is not mapped. See [Records held on unmapped stage values](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#records-held-on-unmapped-stage-values).

## 7. Profile and ICP {#step-7-profile-and-icp}

**What to do.** In Setup, fill "Your company". No website yet? Use "No website yet? Describe your company" (on Setup > Your company while the website is empty, or on Research > Workspace profile): fill "What do you sell?", "Who do you sell to?" and "What problem do you solve?", optionally "Proof or results (optional)" and "Anything else (optional)", and press "Save description". The profile card then reads "Source: typed by" and your name, the build uses your description, and a later website refresh asks before it replaces it. Then open "Your definitions" and press "Draft from my data". Open each card with "Review and edit", correct it and press "Approve". The card "ICP and the weights sheet" describes your ideal customer. Traits that cannot all be true at once (three industries, for example) share an "Alternatives group (optional)", so only the best one counts.

Ask your agent "Walk me through Setup" to have it draft each card with its evidence. It saves only what you confirm, and approving stays yours.

**Done when:** the Setup rail marks "Your company" done and `onboarding.get` lists the ICP card as approved.

> [!CHANGED] From 0.3.3
> On 0.3.2 a company without a website cannot describe itself in text, and the build skips the profile step.

**What goes wrong most:** an approved definition is not used yet, because engines read only signed versions in `prod`. That is step 13. See [My change is not used](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#my-change-is-not-used).

## 8. Define scoring {#step-8-define-scoring}

**What to do.** In Setup > Your definitions, open the card "How we rank accounts". Set "What each signal is worth" and "How fast each kind of signal fades", then approve the card. The card says it plainly: "Changing these only proposes a new version of how accounts are ranked. A person signs it before anything is ranked differently."

Your agent can explain the card and propose a change (`onboarding.card.edit`). It never signs. See [Qualification](https://ay-automate.github.io/gtmos-releases/engines/qualification.html) for what each part does.

**Done when:** after step 13, `score.score_account` on a real prospect names your signed model (`definition.scoring_model:default:v<N>`), not a built-in default.

**What goes wrong most:** an account shows "Not scored" because it is marked other: only prospects and customers are scored from 0.3.2. See [Not scored](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#not-scored).

## 9. Run a signal scan {#step-9-run-a-signal-scan}

**What to do.**

1. **Turn organization Dry Mode off.** A scan spends real looot credits, so it does not run while organization Dry Mode is on: nothing is queued. In Settings > Safety, on the Dry Mode card, turn it off and leave "Also set the N dry engines live" unticked. Every engine keeps its own mode and stays dry until step 14.
2. **Switch the scan on (from 0.3.2, new organizations).** Settings > Worker, "Paid and outward work": switch on "Daily signal scan". From then on the daily scan also runs once a day.
3. **Start a scan.** The console has no scan button. Ask your agent: "Run a signal scan on our next 10 prospects and tell me what it found." It runs `signals.scan_now`, then `signals.scan_status`. An owner or admin, or their agent with the Full GTM engineer preset, may start a scan.

Limits: 10 accounts per run by default (an owner or admin can pass `maxAccounts` up to 500 for one run), prospects only by default, accounts scanned in the last 7 days are skipped, and at most $1 per run. An on-demand scan never spends more than $1. One scan runs at a time. The daily defaults live in the `signals.scan` flag in Settings > Feature flags.

**Done when:** `signals.scan_status` shows the last run finished, with accounts scanned and signals created, and Engines > Signals shows a "Review" tab with a count.

**What goes wrong most:** the scan waits in the queue because "Daily signal scan" is off. See [Paid and outward kinds of background work are off](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#paid-outward-work-off) and [Signal scan: accounts scanned, cost and the spend cap](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#signal-scan-accounts-and-cap).

> [!CHANGED] From 0.3.2
> Accounts never scanned, then those scanned least recently, go first, so runs cover your whole list, and `maxAccounts` on `signals.scan_now` is new. Paid and outward work is switched off in a new organization until an owner or admin switches it on. In 0.3.1 a second scan on the same day takes the same 10 accounts again, and there is no Worker switch.

## 10. Verify signals {#step-10-verify-signals}

**What to do.** Open Engines > Signals > Review. Read the evidence beside each signal, write how you checked it under "Your reason", and press "Verify" or "Dispute" (a dispute needs the reason). "Verify selected" verifies several at once. The keys V, D and X verify, dispute and select. "Record a signal" adds one you know yourself: it is saved unverified.

Your agent reads the queue (`signals.review_queue`) and can summarize it, but only a person verifies (`signals.verify`). There is no CLI command to verify.

A new organization starts with the verification gate on strict: an unverified signal does not count toward scores and does not reach sellers. Only an owner or admin changes the gate, under "Verification gate" in the Signals settings.

**Done when:** Review has nothing waiting that you mean to keep, and `signals.review_queue` returns the `total` you expect.

**What goes wrong most:** scores do not move after a scan because nobody has verified the new signals. See [My new signals do not count](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#new-signals-do-not-count).

> [!CHANGED] From 0.3.2
> Signals has its own Review view, and agents see unverified signals in `signals.feed` and `signals.review_queue`. In 0.3.1 verify from the "Waiting for review" list on the Signals page, and an agent sees an empty feed while the gate is strict.

## 11. Enrich a few accounts {#step-11-enrich-a-few-accounts}

**What to do.**

1. **Set the Enrichment engine live.** Lookups run only when organization Dry Mode is off and the Enrichment engine is live. In Settings > Safety > Engines, turn on the Live switch of "Enrichment spend" and confirm with "Go live". Enrichment writes only empty fields of your own records and sends nothing to anyone, so it is the one engine you set live this early.
2. **Switch the runs on (from 0.3.2, new organizations).** Settings > Worker, "Paid and outward work": switch on "Enrichment runs".
3. **Run a small batch.** Engines > Enrichment, "Run enrichment". Set "Records to scan for work (1 to 500)" to 3 or 5, press "Update preview" to see the cost, then "Run now". Or ask your agent to run `enrichment.enrich_accounts` with `estimate: true` first, then with `limit: 5`.

While a switch holds it, the button reads "Run, held by organization Dry Mode" or "Run, held by engine Dry Mode", and nothing is spent.

**Done when:** Recent runs shows the run "Done", and `enrichment.coverage_report` shows the fields filled.

**What goes wrong most:** the run stays "Queued" because no worker of the same version takes it. See [Queued as a background run](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#enrichment-queued-as-run).

> [!CHANGED] From 0.3.2
> A run over more than 2 records is a background job: read its progress with `enrichment.list_runs` and its `runId`. `limit` works as another name for `maxEntities`. In 0.3.1 a whole run happens inside one 30 second request, so enrich a handful at a time and check the run log.

## 12. Outreach prerequisites {#step-12-outreach-prerequisites}

**What to do.** Before any live email, make sure every email lane has all of this:

- **A mailbox.** Connect a Gmail or Microsoft 365 mailbox with sending turned on in Settings > Connected accounts, and bind it to the lane or the send.
- **A sender postal address.** In Setup > Rules and people, card "Consent and GDPR", fill "Sender postal address (email footer)" and approve the card. It fills every email lane that has none.
- **A sending domain that passes SPF, DKIM and DMARC.** Set `sendingDomain` on the lane (and `dkimSelector` when your provider uses its own selector), and publish the three records at your DNS host.
- **The lane activated.** `gtm lane activate <laneKey> --env <envId>` checks the domain against real DNS and proposes the activation. A person approves and runs it in Approvals. In `prod` the activation is refused unless all three records pass. In `dev` and `staging` it only warns.

Ask your agent "Check our outreach prerequisites and propose what is missing." It reads `instance.readiness` and proposes; it does not approve.

**Done when:** `instance.readiness` lists no lane under `emailSenderAddress`, the `domainAuth` result of the activation shows `spf`, `dkim` and `dmarc` as pass, and Setup > Build and launch shows no "Blocks live sends" list.

**What goes wrong most:** a live email is refused because its lane has no sender postal address. See [The email lane has no sender postal address](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#lane-has-no-sender-postal-address) and, for the DNS check, [Lane activation refused](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#lane-activation-refused-spf-dkim-dmarc).

## 13. Sign and promote {#step-13-sign-and-promote}

**What to do.** Definitions are written in `dev`, signed by a person, and promoted to `prod`, where the engines read them.

- **Console.** Environments > Go live: press "Review & sign all proposed (N)", then "Promote dev → prod". Then approve the promotion in Approvals with "Approve" and run it with "Run it now". Setup > Build and launch offers the same as "Sign and promote to prod".
- **CLI.** A person signs, then proposes the promotion (one approval):

  ```bash
  gtm definition sign-all --env dev
  gtm promote --all dev prod
  ```

Your agent can read `config.promotion_status` and propose `env.promote`. It does not sign.

**Done when:** the banner "N definitions are in dev, not live (prod)." is gone, and `config.promotion_status` has nothing waiting.

**What goes wrong most:** you cannot sign what you or your agent proposed while "A second person must approve" is set. See [Cannot sign: a different person must sign it](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#cannot-sign-different-person).

## 14. Set engine modes live, last {#step-14-set-engines-live}

**What to do.** In Settings > Safety > Engines, turn on the Live switch of one engine. The dialog asks "Take <Engine> live?" and says that a first message to a contact nobody has written to before still always waits for a person. Press "Go live". Start with one engine, and send one test to an internal address before the next.

Your agent can set an engine dry at once, but its request to set one live is a proposal a person approves.

**Done when:** `policy.dry_status` shows each engine you use as live, and the Mission Control mode chip reads "Live" (or "Live, N engines dry" only for engines you chose to keep dry).

**What goes wrong most:** organization Dry Mode is off but nothing goes out, because the engine itself is still dry. See [Organization Dry Mode is off, but engines are still dry](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#org-dry-mode-off-engines-still-dry). The full rules are on [Dry Mode and approvals](https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html).

## Next {#next}

Follow the track that fits you: [one person](https://ay-automate.github.io/gtmos-releases/setup/one-person.html) or [an agency](https://ay-automate.github.io/gtmos-releases/setup/agency.html).
