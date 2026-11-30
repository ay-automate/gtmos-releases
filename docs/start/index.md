# Start

> Who GTM OS is for, what you need before you install it, what a first run costs, and the two ways in: the quick start, then Setup in order.
> Written for GTM OS 0.3.2. Updated 2026-11-30. Web page: https://ay-automate.github.io/gtmos-releases/start/

GTM OS is a self-hosted go-to-market system. It is run by a GTM engineer: the person who connects the data, writes the rules (who to target, how to rank accounts, what may be sent) and runs the engines, usually with a coding agent such as Claude Code at their side. It runs on your own machine or server, for one person, a team, or an agency with several clients.

## What you need {#what-you-need}

- **A host with Docker running.** Docker Desktop, or Docker Engine with the Compose plugin. A pilot host has about 2 CPUs and 4 GB of memory.
- **Node.js 22 or later**, for the `gtm` command line.
- **Claude Code**, to run the setup command `/setup-gtmos` and to work with GTM OS through MCP. Codex can connect too.
- **An AI model.** An API key from a model provider (for example OpenRouter or Anthropic), or, from 0.3.2, your own Claude or ChatGPT subscription through the subscription runner. See [Subscription runner](https://ay-automate.github.io/gtmos-releases/operate/subscription-runner.html).
- **A looot API key.** looot is the data provider behind company data, enrichment and signal research.
- **A Composio account.** You link it once with its project key (it starts with `ak_`) from the "Link your Composio account" banner in Integrations > Apps. It connects your CRM and about 1,700 other apps. A Connect key (`ck_`) does not work.
- **A CRM, if you have one** (for example HubSpot). It is optional for the quick start.

## Two ways in {#two-ways-in}

1. **[Quick start](https://ay-automate.github.io/gtmos-releases/start/quickstart.html).** About 30 minutes, one person. You install GTM OS, connect a model and looot, scan 10 accounts and verify one signal.
2. **[Set up GTM OS in order](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html).** The full setup in 14 steps, each with a check that tells you it is done. Then follow the track that fits you: [one person](https://ay-automate.github.io/gtmos-releases/setup/one-person.html) or [an agency](https://ay-automate.github.io/gtmos-releases/setup/agency.html).

## What a run costs {#what-a-run-costs}

You pay your own providers. GTM OS caps the spend:

- **A signal scan** takes 10 accounts per run by default and stops at $1. A scan you start on demand never spends more than $1. It spends your own looot credit.
- **AI model calls** count against the monthly spend cap you set when you connect the model. Model spend above the cap is held for approval.
- **Enrichment** shows its cost before a run, and an estimate spends nothing. You can set a monthly cap for it.
- **From 0.3.2, in a new organization**, background work that spends money or acts outside GTM OS (the daily signal scan, enrichment runs and others) stays switched off until an owner or admin switches each kind on in Settings > Worker.

## Nothing goes out by default {#nothing-goes-out-by-default}

A new organization starts with organization Dry Mode on and every engine dry: engines draft and score, but nothing is sent or written outside GTM OS. By default an agent proposes and a person approves, and anything customer-facing runs only within what a person approved, such as an activated sending lane. Turning Dry Mode off and setting an engine live stay a person's decision. See [Dry Mode and approvals](https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html).
