# Frequently asked questions

> Short answers to the questions people ask most when running GTM OS: definitions, Dry Mode, approvals, signals, scores, sends, keys and agents.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/help/faq.html

Short answers, each with the place to act. For a message you see on screen, use [Troubleshooting](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html).

## Definitions and safety {#definitions-and-safety}

### Why does my engine not use my new definition? {#why-does-my-engine-not-use-my-new-definition}

Engines read only a signed version in the environment the call runs in, and the live environment is `prod`. A draft or proposed version is ignored, and a version signed in `dev` is not used until it is promoted. Open Environments > Go live: "Review & sign all proposed", then "Promote dev → prod". Over MCP, `config.promotion_status` lists what is waiting. A person signs. See [My change is not used](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#my-change-is-not-used).

### I turned Dry Mode off. Why are my engines still dry? {#why-are-engines-still-dry}

Organization Dry Mode and each engine's own mode are separate switches. Turning organization Dry Mode off does not set any engine live. Set each engine live in Settings > Safety > Engines (`policy.engine_modes.set`). `policy.dry_status` shows which switch holds each engine. Only an owner or admin does this. See [Dry Mode and engine modes](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#dry-mode-and-engine-modes).

### What does "Hold AI calls under Dry Mode" do? {#what-does-hold-ai-calls-do}

While organization Dry Mode is on, AI calls are held by default: AI field fill, Studio drafting, the stage map AI suggestion, the adapter AI mapping and direct model calls. An owner or admin can let AI calls run while Dry Mode stays on for everything external: Settings > Safety > AI calls under Dry Mode (`policy.dry_mode.ai_hold.set`). Embeddings and search indexing are outside the hold. The setting is new in 0.3.2. In 0.3.1, Dry Mode already held AI calls made through the model gateway (AI drafts), with no way to let them run, while AI field fill, Studio drafting, the stage map AI suggestion and the adapter mapping ran under Dry Mode.

### Who can turn Dry Mode off or set an engine live? {#who-can-turn-dry-mode-off}

An owner or admin, signed in as a person. An agent can turn Dry Mode on, or set an engine dry, at once. When an agent asks to turn Dry Mode off or set an engine live, its call becomes a proposal that a person approves. The AI hold is never changed by an agent.

## Approvals and agents {#approvals-and-agents}

### I work alone. How do I approve my own changes? {#how-do-i-approve-my-own-changes}

Open Settings > Safety > Who can approve changes and choose "I can approve my own changes". From then on you approve, sign and run your own changes and your agents' proposals, signed in as yourself. Only an owner or admin signed in as a person can change this. An agent can only ask for it (`org.approval_policy.request_change`). Dry Mode and engine modes stay a person's switches either way.

### Can an agent send email on its own? {#can-an-agent-send-email-on-its-own}

No. A send (`outreach.send_message`) is always a proposal. A person approves it, and it runs only when Dry Mode is off, the Outreach engine is live, the send has an activated lane, and the draft passes its checks. An agent never approves or runs a send, even in a one-person organization with a solo grant: sends are outside what any agent may approve. A first message to a contact never contacted before always waits for a person.

### Can my agent approve or sign anything? {#can-my-agent-approve-or-sign}

Not on its own authority. One exception: in a solo organization the sole owner can give one named agent a limited, time-limited right (`approval.solo_grant.create`). By default it approves internal changes up to T2, never its own proposals. Opt-ins add signing of listed definition kinds, promotions, and a broad grant up to T3 that includes its own work, flagged in the audit; a broad grant also lifts a reviewed list of human-only operations (for example `signals.verify`, `signals.settings.set`, `brand.set`). It never covers sends, Dry Mode, engine modes, guardrails, the approval policy, access or money, and the owner can revoke it at any time.

### Which reads can an agent do by default? {#which-reads-can-an-agent-do}

An agent key reads GTM OS data allowed by its scopes. For connected apps, from 0.3.2 an agent key that holds an app's grant can read that app's proven read-only tools, even when the app is labelled automation or developer tools. The category-label lift covers proven read-only tools only: write, destructive and unclassified tools of such an app stay refused, as do tools that reach any web address and every tool of an app in the people or contact data, enrichment, lead generation, prospecting, web search, scraping, browser, HTTP or AI model categories. A person can allow one tool for agents with `integrations.tool_policy.set` (`allowAgents: true`), which a different person approves. There is no console control for it. On 0.3.1, reads of apps labelled marketing automation (for example a CRM's pipeline stages) also needed that tool policy.

## Signals and scores {#signals-and-scores}

### Why do my new signals not count? {#why-do-my-new-signals-not-count}

A new organization starts with the verification gate on Strict: only verified signals count toward scores and reach sellers. A scan creates unverified signals. A person verifies them on Signals > Review. Agents cannot verify. One exception: in a solo organization the owner can give one named agent a broad grant (`approval.solo_grant.create`), which lifts a reviewed list of human-only operations, `signals.verify` among them; it never covers sends, Dry Mode, engine modes, guardrails, the approval policy, access or money. See [My new signals do not count](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#new-signals-do-not-count).

### What does "verified" mean, and where do I do it? {#what-does-verified-mean}

A verified signal is one a person checked and marked as supported. Open Signals > Review, read the evidence beside each signal, then Verify or Dispute (a dispute needs a reason). Verifying rescores the account. There is no `gtm` CLI command to verify, and an MCP agent cannot verify. One exception: in a solo organization the owner can give one named agent a broad grant (`approval.solo_grant.create`), which lifts a reviewed list of human-only operations, `signals.verify` among them; it never covers sends, Dry Mode, engine modes, guardrails, the approval policy, access or money.

### How much does a signal scan cost, and how many accounts does it cover? {#how-much-does-a-signal-scan-cost}

By default a run scans 10 prospect accounts and stops at $1 of looot spend. Accounts scanned in the last 7 days are skipped, and the least recently scanned go first, so runs cover the whole book over time. An owner or admin can raise the number for one run with `signals.scan_now` (`maxAccounts` 1 to 500). An on-demand run never spends more than $1. The daily scan's settings are in the `signals.scan` feature flag.

### Why does my account say "Not scored"? {#why-does-my-account-say-not-scored}

Qualification scores only accounts marked prospect or customer. An account marked other, partner or former customer shows "Not scored". A contact follows its companies. Set the account's Status to Prospect or Customer on its company page. It gets its earlier score back. From 0.3.2.

## Sends and outreach {#sends-and-outreach}

### Why was nothing sent? {#why-was-nothing-sent}

Check these in order:

1. **Organization Dry Mode** is off: Settings > Safety > Dry Mode (`policy.get_dry_mode`).
2. **The Outreach engine** is live: Settings > Safety > Engines (`policy.dry_status`).
3. **An approval** was given and run: Approvals. Approving does not run an action by itself (`runtime.get_approval` shows `execution.reason`).
4. **A lane** is activated and bound to the send, with a mailbox and a sender postal address.
5. **The draft** passed its checks: no "this draft is not fit to send" or brand safety refusal.
6. **The send window** is open in the recipient's time zone.
7. **Live mode**: on a demo instance (`GTMOS_LIVE=false`) a send uses a fake sender and nothing leaves.

### What must be in place before the first live email? {#what-before-the-first-live-email}

A sending lane that a person activated, a connected mailbox bound to it, a sender postal address (the consent card in Setup), when the lane names a sending domain (`sendingDomain`), SPF, DKIM and DMARC passing for it (checked when the lane is activated in `prod`), organization Dry Mode off, the Outreach engine live, and an approver: a second person, or "I can approve my own changes" if you work alone.

## Keys, connections and agents {#keys-connections-and-agents}

### Do I need to restart after saving a key? {#do-i-need-to-restart-after-saving-a-key}

From 0.3.2, a key saved in the console works at once, with no restart. A key set only in the instance `.env` applies after the api, worker and mcp containers are recreated: from the instance folder, `docker compose --env-file .env -f docker-compose.yml up -d`. On 0.3.1, the data provider (looot) needed the `.env` key as well: set `LOOOT_TOKEN` and recreate.

### I lost my agent key. Can I see it again? {#lost-agent-key}

No. An agent key is shown once and stored hashed. Provider keys and the single sign-on client secret are stored sealed and never shown again. Create a new key, update your coding agent, and revoke the old one (`gtm token revoke <key-id>`). Keep keys in your own password manager.

### Where do I see which key a real call uses? {#which-key-does-a-real-call-use}

Run Test on the connection's card, or `connections.test`: a person's result carries `resolver`, which names the source a real call uses (console connection, instance .env or missing) and whether it is usable. `instance.readiness` lists the same per provider in `credentials`. From 0.3.2.

### My coding agent lost its GTM OS tools. What do I do? {#coding-agent-lost-its-tools}

After the stack restarts, wait until it is healthy. In Claude Code, type `/mcp`, pick gtmos and reconnect: the MCP server keeps no session, so the same key works again. If the tools do not come back, restart the coding agent. A 401 after a restart means the key was rotated or revoked.

### Why does my REST call fail with unknown key "input"? {#rest-unknown-key-input}

REST bodies are flat. Send the operation's fields as the JSON body itself, not wrapped in `{"input": ...}`. From 0.3.2 every operation refuses unknown keys before anything runs. Read an operation's inputs with `gtm_describe` first.

## LinkedIn through Unipile {#unipile}

### Why is my DSN refused with Unipile v2? {#unipile-v2-no-dsn}

Unipile v2 uses one fixed address, so a v2 connection has no DSN, and a DSN given with v2 is refused ("Unipile v2 has no DSN: it uses one fixed address."). On the Unipile card, choose "Unipile v2 (API key only)" and leave the DSN out. The DSN belongs to Unipile v1 only. On an instance, `UNIPILE_API_KEY` alone means v2; add `UNIPILE_DSN` for v1. New in 0.3.3: on 0.3.2 the card takes v1 only.

### My Unipile v2 login does not open the v1 dashboard {#unipile-separate-logins}

Unipile v1 and v2 are separate environments with separate sign-ups, logins and keys. Sign in to the dashboard of the version you chose. If you only have a v1 account, keep the v1 choice on the card, or sign up on v2 and create a key there.

### Why does my Unipile key fail? {#unipile-key-fails}

The test says the credential was rejected (401). A v1 key does not work on v2, and a v2 key does not work on v1. Check that the version chosen on the card matches the dashboard the key came from. Use an Account API key (a scoped one is best), never a Service Key.

### How do I move LinkedIn accounts from v1 to v2? {#unipile-move-to-v2}

Unipile's migration copies an account and gives it a new id that starts with `acc_`, and GTM OS refuses an id without it on a v2 connection. On the Unipile card, "Check accounts" lists each v1 seat with its matching new account, and "Propose the change" prepares the lane seat changes as an approval: a different person approves and runs it, then signs the new lane versions, and v1 keeps sending until then. Seats with no match, or two, are never changed. Copy the connection's own default account id from the v2 dashboard into the connection yourself.

## Running the instance {#running-the-instance}

### In what order do I upgrade? {#in-what-order-do-i-upgrade}

Update the CLI first (`npm i -g @gtmos/cli@latest`), take a backup (`gtm backup`), then run `gtm upgrade` (for example `gtm upgrade --to 0.3.3 --yes`). From 0.3.3, with the updater service installed, the console banner shows these commands in this order. The upgrade refuses when the CLI is older than the target and changes nothing. Its own backup is a verified database dump only: it does not copy the Docker volume or the master key. Keep your `.env` out of git and the master key apart from backups.

### Will an upgrade touch my data? {#will-an-upgrade-touch-my-data}

Release migrations are additive: new tables and columns, with their indexes and checks. The updater refuses any release whose migrations would drop, rename, retype, delete or overwrite data, so nothing you stored is dropped or rewritten. A failed upgrade rolls back by swapping the images back, never by restoring the database. An upgrade to 0.3.3 changes no stored row and backfills nothing; existing organizations keep their safety settings. After an upgrade to 0.3.2, the first rescan re-scores every scored account once.

### Why is my enrichment run "Queued"? {#why-is-my-enrichment-run-queued}

From 0.3.2, a run over more than 2 records is a background job. It needs a worker on the same version. Check Settings > Worker, or run `gtm worker start` in the folder where you ran `gtm up`. Read progress with `enrichment.list_runs` and the run id.

### Why do jobs wait and never run? {#why-do-jobs-wait}

No worker is running, or the job kind is switched off. Open Settings > Worker: it says whether a worker runs and how many jobs wait. In an organization created on 0.3.2 or later, kinds that spend money or act outside GTM OS start switched off: an owner or admin switches each one on there (`jobs.policy.set`).
