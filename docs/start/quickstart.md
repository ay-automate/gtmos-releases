# Quick start

> Install GTM OS, connect one AI model and looot, scan 10 accounts and verify your first signal, alone, in about 30 minutes.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/start/quickstart.html

This is the one-person path. At the end you have a running GTM OS, one AI model, the looot data provider, a first signal scan over 10 accounts and one signal you checked and verified yourself. Nothing is sent to anyone along the way: engines stay dry.

Before you start, check [what you need](https://ay-automate.github.io/gtmos-releases/start/#what-you-need): Docker running, Node.js 22 or later, Claude Code, an AI model key or subscription, and a looot API key. Pages are written for 0.3.3, which is not released yet. Where 0.3.2 behaves differently, a "From 0.3.3" box says so, and a "From 0.3.2" box says what 0.3.1 does.

## 1. Install the CLI {#step-1-install-the-cli}

**What to do.** In a terminal:

```bash
npm i -g @gtmos/cli
gtm --version
```

**Done when:** `gtm --version` prints a version number.

**What goes wrong most:** an older CLI left on the machine. Install again with `@latest`, and update the CLI before you ever upgrade an instance. See [Upgrading needs a newer gtm CLI](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#upgrade-needs-newer-cli).

## 2. Start GTM OS {#step-2-start-gtm-os}

**What to do.** In an empty folder, scaffold the workspace, then let Claude Code install GTM OS with you:

```bash
gtm init
```

Open Claude Code in that folder and type `/setup-gtmos`. Claude checks Docker, Node and free memory, asks you one grouped question (organization name, your email, just you or a team, version and ports), installs the stack in the `instance` folder, and creates an agent key with the Full GTM engineer preset. It never asks for your password, and it sends you to the console for the model and looot keys. When it asks, set `GTMOS_AGENT_TOKEN` in your environment, restart Claude Code in the folder, and type `/mcp`.

Choose "just you". You then approve your own changes, and no second person is needed.

Prefer the terminal? `gtm setup` does the install in one command, and "just you" is its default:

```bash
gtm setup ./my-gtm --org "Example Co" --email you@example.com
```

Then create the agent key yourself in Settings > Developer (see [step 3 of Setup](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-3-create-the-agent-key)).

**Done when:** you can sign in at `http://localhost:3000` with your email and the owner password (see it in your own terminal with `gtm login --instance instance --as owner --reveal`, or `--instance ./my-gtm` after `gtm setup`; with CLI 0.3.2 it is `GTMOS_OWNER_PASSWORD` in the instance `.env`), the first line of `gtm doctor` says `LIVE mode (GTMOS_LIVE=true)`, and `/mcp` in Claude Code shows the gtmos server connected.

**What goes wrong most:** Docker is not running, so the stack cannot start. Start Docker and run the same step again: it is safe to repeat. See [Could not run Docker](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#could-not-run-docker). If Claude Code answers "No commands match /setup-gtmos", restart Claude Code in the folder: it loads new commands only at startup.

## 3. Connect one AI model {#step-3-connect-one-model}

**What to do.** In the console open Setup > Connect your AI. On the card "Use your own API key", pick the Provider, paste the API key and press "Test and save". Or use the card "Use your Claude or ChatGPT subscription" (see [Subscription runner](https://ay-automate.github.io/gtmos-releases/operate/subscription-runner.html)). Then set a "Monthly spend cap" and press "Save cap".

A new organization holds AI calls while Dry Mode is on, so the test call may not run. If the page says "AI calls are held by Dry Mode.", press "Release AI calls" (an owner or admin), then press "Test and save" again. External sends stay held.

Your agent never takes the key. Ask Claude "Read model.status" to check the result.

**Done when:** the card says "The provider accepted the key and answered a test call.", and `model.status` returns `configured: true` and `verified: true`.

**What goes wrong most:** the test was held by the AI hold, so the key is saved but not verified. See [Did not use the model: AI calls are held](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#did-not-use-the-model-ai-hold).

> [!CHANGED] From 0.3.2
> The "Hold AI calls under Dry Mode" setting and the subscription card are new, and the Setup step is called "Connect your AI". In 0.3.1 the step is called "AI model" and only an API key works. In 0.3.1, Dry Mode held AI calls made through the model gateway (AI drafts) and you could not let them run while Dry Mode was on; AI field fill, Studio drafting, the stage map AI suggestion and the adapter mapping were not held.

## 4. Connect looot {#step-4-connect-looot}

**What to do.** Open Integrations > Other. On the card "Looot (company data and enrichment)", paste your key in "Looot API key" and press "Save and test". The key is stored sealed and never shown again, so keep your own copy in a password manager.

Or ask Claude "Connect looot". It sends you a private link to type the key (`connections.request_secret`), then tests the connection. The key never passes through the chat.

**Done when:** the card shows "Connected", and `connections.test` on the looot connection returns a `resolver` that says the key is usable.

**What goes wrong most (0.3.1):** the Test passes but the scan says looot is not connected. See [Test says OK, but the scan says not connected](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#test-ok-but-not-connected).

> [!CHANGED] From 0.3.2
> A key saved in the console works at once for the scan, enrichment and the worker, with no restart. In 0.3.1 also set `LOOOT_TOKEN` in the instance `.env`, then recreate the containers from the instance folder with `docker compose --env-file .env -f docker-compose.yml up -d`.

## 5. Add ten companies {#step-5-add-ten-companies}

**What to do.** The scan looks at companies marked prospect. A company you import starts as a prospect. Open CRM > Import, choose companies, upload or paste a CSV with at least a company name and its website, map the columns, press "Preview import", read the rows, then import them. If your CRM is already connected and synced, you can skip this step.

**Done when:** Companies lists the companies you imported.

**What goes wrong most:** the companies are marked other, partner or former customer, so the scan skips them. Only prospects are scanned by default. See [Signal scan: accounts scanned, cost and the spend cap](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#signal-scan-accounts-and-cap).

## 6. Scan 10 accounts {#step-6-scan-10-accounts}

**What to do.**

1. **Turn organization Dry Mode off.** A scan spends real looot credits, so it does not run while organization Dry Mode is on. Open Settings > Safety, and on the Dry Mode card turn it off. Leave "Also set the N dry engines live" unticked. Every engine stays dry, so nothing is sent or written outside GTM OS.
2. **Switch the scan on (from 0.3.2, new organizations).** Open Settings > Worker. Under "Paid and outward work", switch on "Daily signal scan". This also lets the daily scan run once a day under the same per-run cap.
3. **Start the scan.** The console has no scan button. Ask Claude: "Run a signal scan on 10 prospects, then read signals.scan_status." It calls `signals.scan_now`, which an owner or admin, or their agent with the Full GTM engineer preset, may run.

A run takes 10 accounts by default, spends at most $1 and skips accounts scanned in the last 7 days.

**Done when:** `signals.scan_status` shows the last run finished, with the accounts scanned and the signals created, and Engines > Signals shows a "Review" tab with a count.

**What goes wrong most:** the scan was queued but waits, because "Daily signal scan" is still off. See [Paid and outward kinds of background work are off](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#paid-outward-work-off).

> [!CHANGED] From 0.3.2
> The Worker switches are new, and each run takes the accounts scanned least recently, so runs walk your whole list. In 0.3.1 there is no switch to turn on, and a second scan on the same day takes the same 10 accounts again.

## 7. Verify one signal {#step-7-verify-one-signal}

**What to do.** Open Engines > Signals > Review. Pick a signal, read its evidence and where it came from, write how you checked it under "Your reason" (optional to verify, required to dispute), and press "Verify". If it is wrong, press "Dispute".

Your agent can list and summarize what waits ("List the signals waiting for review and summarize the evidence"), but only a person verifies.

**Done when:** the signal leaves the Review list and shows as Verified. It now counts toward scores and can reach sellers.

**What goes wrong most:** you expect new signals to count before anyone verifies them. A new organization only counts verified signals. See [My new signals do not count](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#new-signals-do-not-count).

> [!CHANGED] From 0.3.2
> Signals has its own Review view. In 0.3.1 you verify from the "Waiting for review" list on the Signals page.

## What next {#what-next}

- Finish the setup in order: [Set up GTM OS in order](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html), from step 6 (your CRM and its stages).
- Read [the one-person track](https://ay-automate.github.io/gtmos-releases/setup/one-person.html): approvals, caps and small batches when you work alone.
- Something on screen you do not understand? Search [Troubleshooting](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html) for its words.
