# Run GTM OS as one person

> The one-person track: approve your own changes, keep the safety switches, cap the spend, work in small batches, and when to let one agent approve.
> Written for GTM OS 0.3.2. Updated 2026-11-30. Web page: https://ay-automate.github.io/gtmos-releases/setup/one-person.html

You run GTM OS alone. Follow [Set up GTM OS in order](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html), and apply these five rules on the way.

## Approve your own changes {#approve-your-own-changes}

Open Settings > Safety, card "Who can approve changes", and choose "I can approve my own changes". `gtm setup` without `--approver-email`, and the "just you" answer of `/setup-gtmos`, already record it.

You then approve, sign and run your own changes and the ones your agents propose, while you are signed in as yourself (the console, or your own CLI or MCP session). A personal API key, a flow step or a job cannot use this setting.

Only an owner or admin signed in as a person changes it, or an MCP client they connected through sign-in and allowed to change this one setting. Your agent can only ask (`org.approval_policy.request_change`): the request waits in Settings > Safety until you confirm it.

If it is not set, you are stuck: nobody else can approve. See [You are the only member and a second person must approve](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#only-member-second-person).

## Keep the safety switches yours {#keep-the-safety-switches-yours}

Even when you approve your own changes, these stay a person's decision. Your agent can turn Dry Mode on or set an engine dry at once, and it can ask for some of these as a proposal, but it never loosens them itself:

- turning organization Dry Mode off (Settings > Safety > Dry Mode);
- setting an engine live (Settings > Safety > Engines);
- releasing the AI hold ("Release AI calls", or Settings > Safety);
- switching on paid and outward work (Settings > Worker, "Paid and outward work");
- who approves changes, agent keys and roles.

See [Dry Mode and approvals](https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html) for each switch and the message it shows.

## Cap the spend before you spend {#cap-the-spend}

- **AI model:** the monthly cap in Setup > Connect your AI ("Monthly spend cap", "Save cap"). Spend above it is held for approval.
- **Signal scan:** $1 per run by default. On-demand runs never go above $1. The daily defaults (`maxAccounts`, `perRunCapUsd`, `freshnessDays`) are in the `signals.scan` flag in Settings > Feature flags.
- **Enrichment:** a monthly cap with `enrichment.policy.set` (`monthlyCapUsd`). Run an estimate first: it spends nothing.
- **Connected apps:** a monthly limit with `integrations.usage.set_cap`. An agent may lower it at once. Raising or removing it is a proposal you approve.

## Work in small batches {#work-in-small-batches}

Scan 10 accounts, verify what came back, enrich 3 to 5 accounts, and read each run before you ask for more. Set one engine live at a time and send one test to an internal address first.

## Letting one agent approve {#letting-one-agent-approve}

By default an agent never approves. From 0.3.2, in a one-person organization, the owner can give one named agent a limited right to approve and run internal changes for them (`approval.solo_grant.create`). Only the owner, signed in as a person, can create, widen or revoke it. There is no console button for it yet: the "Agent permissions" card in Settings > Safety says so.

A default grant:

- lasts 24 hours and allows 25 approvals;
- reaches risk tier T2 at most, for internal effects only;
- has a spend cap of 0, so nothing that spends money;
- never covers the agent's own proposals.

Wider grants exist. Each is off by default and only the owner turns it on: signing a reviewed list of definition kinds (`signKinds`), approving and running promotions (`promote`), reaching production for those (`allowProd`), and a broad grant up to T3 that also covers the agent's own work, which the audit flags (`broad`). Policy, safety, access and money settings stay with you under every grant. Revoke a grant at any time with `approval.solo_grant.revoke`. Details are in the [engineer guide](https://ay-automate.github.io/gtmos-releases/gtm-engineer-guide.html#solo-agent-grant).
