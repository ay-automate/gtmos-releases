---
title: Dry Mode and approvals
description: The three Dry Mode switches, who can flip each one and what you see when it holds something, plus who approves changes on a team or alone.
section: governance
order: 10
nav: Dry Mode and approvals
updated: 2026-11-30
---
GTM OS holds anything that leaves your organization behind switches that only people can loosen, and it needs a person to approve each change. There are three Dry Mode switches (the organization switch, one per engine, and the AI hold), and one approval setting that says whether a second person must approve. This page lists each switch, where it lives, who can flip it and what you see when it holds something.

From 0.3.2 every held message names the engine, the exact switch and where to change it. <!-- release-status:start -->0.3.2 is not released yet. <!-- release-status:end -->On 0.3.1 some messages named the wrong switch: if a message says Dry Mode is on but the organization switch is off, look at the engine switch.

The short rule: an agent can only make things stricter, or propose. A person turns Dry Mode off, sets an engine live, releases the AI hold, approves and signs.

## The three switches

| Switch | Where it lives | Who can flip it | What you see when it holds |
|---|---|---|---|
| **Organization Dry Mode** | Settings > Safety > Dry Mode. Operation `policy.set_dry_mode`. | An owner or admin signed in as a person turns it on or off. An agent can only turn it on. An agent that asks to turn it off creates a proposal that a signed-in owner or admin approves and executes. | "Held by organization-wide Dry Mode (the org switch, currently on)." |
| **Engine mode** (each engine has its own) | Settings > Safety > Engines. Operations `policy.engine_modes.set` and `policy.engine_modes.get`. | An owner or admin sets an engine live. An agent can set an engine to dry at once, but live only as a proposal that a person approves. | "Held by the <Label> engine's own mode (<key> = dry), not by organization Dry Mode." |
| **AI hold** ("Hold AI calls under Dry Mode") | Settings > Safety. Operation `policy.dry_mode.ai_hold.set`. | An owner or admin signed in as themselves. Never an agent, an API key, a flow, a job or a service, and not an agent that holds a solo approval grant. | "<what> did not use the model: AI calls are held while Dry Mode is on (the AI hold). Nothing was sent to a provider." |

A new organization starts with organization Dry Mode on and every engine dry. Organizations created before 0.3.1 that never set it have it off. `policy.dry_status` gives one line per engine: what is held, by which switch and why.

### What each message says

Organization switch. The full text is: "Held by organization-wide Dry Mode (the org switch, currently on). Turn it off in Settings > Safety > Dry Mode (policy.set_dry_mode: an owner or admin, signed in as a person; an agent can only turn it on). Engines that are still dry stay held after that until each is set live too (policy.dry_status lists which)."

Engine switch. The full text is: "Held by the <Label> engine's own mode (<key> = dry), not by organization Dry Mode. Set the <key> engine live in Settings > Safety > Engines (policy.engine_modes.set with engine "<key>" and mode "live": an owner or admin; an agent can only propose it). Turning organization Dry Mode off does not change this."

An engine that has no mode of its own yet follows the organization's engine default, which is dry. Its message says so: "it has no mode of its own yet, so it follows the organization's engine default, which is dry; organization Dry Mode is not what holds it". The Plays engine has its own mode too, and it applies to every action a play takes.

AI hold. A held AI call says "To run AI calls while Dry Mode stays on for everything external, an owner or admin turns off "Hold AI calls under Dry Mode" in Settings > Safety (policy.dry_mode.ai_hold.set: a person signed in as themselves; never an agent). Spend caps and PII masking stay on and external sends stay held." A path that needs a model and has no fallback is refused with `POLICY_DENIED` (reason `ai_hold`) before anything is queued.

### Two layers, one trap

Turning organization Dry Mode off does not set an engine live. The console says so in two places:

- A banner on the Safety page: "Organization Dry Mode is off, but N engines are still in its own dry mode and only draft: <names>. Turning organization Dry Mode off does not set an engine live. Set them live in Settings > Safety > Engines."
- The Mission Control mode chip reads "Live, N engines dry" instead of "Live".

When you turn the organization switch off, the console offers "Also set the N dry engines live (each stays under your approval rules)". Launching from Setup (`onboarding.launch`) is also a person's act.

## Go live in order

1. **Make sure approvals are set up for you.** See "Who approves" below.

   Done when: Settings > Safety shows who can approve changes.

2. **Turn organization Dry Mode off.** An owner or admin does this in Settings > Safety > Dry Mode.

   Done when: the status line says the organization-wide hold is off.

3. **Set each engine live, one at a time.** Do the engine you have checked first. Settings > Safety > Engines.

   Done when: `policy.dry_status` shows that engine as live, and the Mission Control chip no longer counts it as dry.

4. **Decide on the AI hold.** Leave it on while you test, or release it so AI calls run while sends stay held.

   Done when: the setting shows the value you chose.

## Who approves

A change that matters (a definition, a send, a promotion) is proposed first and approved by a person. Settings > Safety > "Who can approve changes" has two choices:

- **A second person must approve.** The person who proposed a change, or whose agent proposed it, does not approve, sign or run it. This is the default until someone chooses.
- **I can approve my own changes.** An owner or admin who is signed in as themselves can approve, sign and run the changes they or their agents propose. A personal API key, a flow step or a job cannot use this.

Only an owner or admin signed in as a person can change this setting (`org.approval_policy.set`), or an MCP client that an owner or admin connected through sign-in and allowed, on a consent screen, to change this one setting. An agent can only record a request (`org.approval_policy.request_change`) that a person confirms in Settings > Safety. Setup asks "Who will approve changes here?" with "Just me" or "A team". `gtm setup` is solo by default; `--team` opts in to a second approver.

One person path: choose "I can approve my own changes", then sign, promote and approve your own proposals. Dry Mode, engine modes, the AI hold, guardrails, launch, spend through `capability.*` and credentials stay a person's decision even then.

### Agents never approve

An agent proposes and a person approves. Under both settings agents do not approve or run anything on their own. The one exception is a grant that the sole owner, signed in as a person, gives to one named agent (`approval.solo_grant.*`). Creating, widening, listing and revoking a grant are always a person's act, and a grant can be revoked at once. A default grant lasts 24 hours, allows 25 approvals, reaches risk tier T2 at most and has a spend cap of 0. Wider opt-ins exist (signing some definition kinds, approving promotions, reaching production, and a "broad" grant up to T3). They are separate choices the owner makes, and the audit view shows each use. Policy, safety, access and money settings stay with people.

## If something goes wrong

- **A message says "Held by organization-wide Dry Mode" and you turned it off.** Read the message again: it may be an engine switch. Run `policy.dry_status` or open Settings > Safety > Engines.
- **Organization Dry Mode is off but nothing goes out.** The engine is still dry. Set it live in Settings > Safety > Engines.
- **An agent turned Dry Mode on and cannot turn it off.** That is by design. Turn it off yourself, or approve the agent's proposal.
- **"Only an owner or admin signed in as a person can change who approves changes."** You called it with an agent key, API key or automation. Use the console, or the CLI signed in as yourself.
- **A model call "did not use the model".** The AI hold is on. Release it in Settings > Safety, or turn Dry Mode off.
- **You are the only person and cannot approve.** Choose "I can approve my own changes".
