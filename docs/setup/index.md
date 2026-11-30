# Setup

> The order to set up a GTM OS organization at a glance: fourteen steps from the CLI to live engines, each with a check that says it is done.
> Written for GTM OS 0.3.2. Updated 2026-11-30. Web page: https://ay-automate.github.io/gtmos-releases/setup/

Set up an organization in this order. Each step builds on the one before it, and each has a "done when" check on [Set up GTM OS in order](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html). Engines go live last, after everything they read is signed and promoted.

| Step | What it gives you |
|---|---|
| [1. Install and upgrade the CLI](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-1-install-the-cli) | A `gtm` command that is at least as new as your instance. |
| [2. Bring up the stack](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-2-bring-up-the-stack) | A running instance, your organization, your owner sign-in and a worker. |
| [3. Create the agent key](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-3-create-the-agent-key) | Claude Code or Codex connected over MCP, acting as an agent that proposes. |
| [4. Connect models](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-4-connect-models) | An AI model with a monthly spend cap. |
| [5. Connect the data provider](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-5-connect-the-data-provider) | looot for company data, enrichment and signal research. |
| [6. Connect the CRM and map pipeline stages](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-6-connect-the-crm) | Your companies, people and deals, with every stage value mapped. |
| [7. Profile and ICP](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-7-profile-and-icp) | Your company described and your ideal customer profile approved. |
| [8. Define scoring](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-8-define-scoring) | How accounts are ranked, as a version waiting for a signature. |
| [9. Run a signal scan](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-9-run-a-signal-scan) | A first set of signals, inside a $1 cap. |
| [10. Verify signals](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-10-verify-signals) | Signals a person checked, so they count toward scores. |
| [11. Enrich a few accounts](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-11-enrich-a-few-accounts) | Empty fields filled on a handful of accounts, with the run recorded. |
| [12. Outreach prerequisites](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-12-outreach-prerequisites) | A mailbox, a sender postal address, a sending domain that passes SPF, DKIM and DMARC, and an activated lane. |
| [13. Sign and promote](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-13-sign-and-promote) | Your definitions signed and live in `prod`. |
| [14. Set engine modes live, last](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-14-set-engines-live) | Engines acting for real, one at a time, under your approval rules. |

Then follow the track that fits how you work:

- [One person](https://ay-automate.github.io/gtmos-releases/setup/one-person.html): you approve your own changes, keep the safety switches, cap the spend and work in small batches.
- [Agency](https://ay-automate.github.io/gtmos-releases/setup/agency.html): one organization per client, a second approver, delegations, promotion per client, and a sending domain per client.

New to GTM OS? Do the [Quick start](https://ay-automate.github.io/gtmos-releases/start/quickstart.html) first. It covers steps 1 to 5, 9 and 10 for one person.
