# Troubleshooting by message

> Find the message GTM OS shows you, learn why it appears, and fix it in the console, through your coding agent, or with an operation.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html

Find the words you see on screen. Each entry says why it happens and gives up to three ways to fix it:
in the console, by asking your coding agent (Claude Code or Codex), and with an operation over MCP or the `gtm` CLI.
It also says who is allowed to make the fix.

> [!TIP]
> Search for a few exact words from the message, not the whole line. Words in angle brackets, such as `<engine>`, stand for your own values. An error from an operation also carries a `remediation` line: read it first, it names the exact fix.

> [!NOTE]
> An agent can read, explain and propose. On its own authority it never approves, signs, executes, or loosens a safety switch. Those steps are a person's. The one exception is a limited right that the sole owner of a one-person organization can give one named agent: see [Approvals](#approvals).

"From 0.3.3" boxes mark behaviour that changed since 0.3.2, and "From 0.3.2" boxes behaviour that changed since 0.3.1. If you still run the older version, read its note in that box. The open limits of each version are on [Known limits](https://ay-automate.github.io/gtmos-releases/help/known-limits.html).

## Definitions and going live {#definitions-and-going-live}

### My change is not used (no error) {#my-change-is-not-used}

**What you see:** you changed a scoring model, a lane or another definition, but the engine still behaves as before. A Qualification result names a built-in policy such as `score.default.v2` instead of `definition.scoring_model:default:v<N>`.

**Why:** engines read only a **signed** version, in the environment the call runs in. The live environment is `prod`. A draft or proposed version is ignored. A version signed in `dev` is not used in `prod` until it is promoted. With no signed version, the engine uses its built-in default.

**Fix it**

- **Console:** Environments > Go live. Click "Review & sign all proposed (N)", then "Promote dev → prod".
- **Ask your agent:** "Which definitions are not live yet, and why? Check config.promotion_status." The agent can propose the promotion. A person signs and approves.
- **MCP or CLI:** read `config.promotion_status` (what waits for a signature, what is not live) and `config.history` with `kind`, `key` and `env` (each version's status: draft, proposed or signed). Then a person runs `gtm definition sign <kind>/<key> --env dev`, and `gtm promote --all dev prod` proposes the promotion.

**Who can do it:** signing is for a person only (`definition.sign`). Anyone with the build scope proposes a promotion. A person approves it.

### N definitions are in dev, not live {#definitions-are-in-dev-not-live}

**Message:** `N definitions are in dev, not live (prod).`

**What you see:** a banner on Home, Engines and Apps.

**Why:** signed or proposed definitions sit in `dev`. Nothing in `dev` affects live work.

**Fix it**

- **Console:** click the banner, or open Environments > Go live. Sign, then promote.
- **Ask your agent:** "What is waiting in dev? Propose the promotion to prod."
- **MCP or CLI:** `config.promotion_status`, then a person runs `gtm definition sign-all --env dev`, then `gtm promote --all dev prod`.

**Who can do it:** a person signs. A different person approves the promotion, unless your organization allows self-approval.

### Cannot promote to prod-class environment: not signed {#cannot-promote-not-signed}

**Message:** `Cannot promote "<kind>/<key>" to prod-class environment "prod" -- the source version (v<N>) is "draft", not "signed"`

**Why:** only a signed version can reach `prod`.

**Fix it**

- **Console:** Environments > Go live > "Review & sign all proposed (N)", then promote again.
- **Ask your agent:** "Submit this definition for signing." The agent runs `definition.propose_for_signing`. A person signs.
- **MCP or CLI:** a person runs `gtm definition sign <kind>/<key> --env dev`, then `gtm promote <kind> <key> dev prod`.

**Who can do it:** a person signs (`definition.sign` is human only).

### Definitions cannot be published directly into a prod-class environment {#definitions-cannot-be-published-into-prod}

**Message:** `Definitions cannot be published directly into a prod-class environment ("prod") -- publish to a lower environment, sign it, then promote`

**Why:** a definition is published to a lower environment such as `dev`, signed there, then promoted. It is never written straight into `prod`.

**Fix it**

- **Console:** make the change in `dev`, then use Environments > Go live.
- **Ask your agent:** "Apply this to dev and tell me what to sign."
- **MCP or CLI:** apply with `--env dev` (or `env: "dev"`), then sign and promote.

**Who can do it:** anyone with the build scope applies to `dev`. A person signs.

### Cannot sign: a different person must sign it {#cannot-sign-different-person}

**Message:** `Cannot sign: you proposed this version for signing -- a different person must sign it (four-eyes)`

Also: `Cannot sign: your own agent proposed this version for signing -- a different person must sign it (four-eyes)`

**Why:** under the default approval policy, the person who proposed a version, or whose agent proposed it, cannot sign it.

**Fix it**

- **Console:** another person signs in Environments > Go live. If you work alone, choose "I can approve my own changes" in Settings > Safety.
- **Ask your agent:** "Ask the owners to let me approve my own changes." The agent can only record the request (`org.approval_policy.request_change`).
- **MCP or CLI:** a second person runs `gtm definition sign <ref> --env <env>`.

**Who can do it:** any human member who did not propose the version and whose agent did not propose it, or the same person once an owner or admin allows self-approval.

### definition.sign is human-only {#definition-sign-is-human-only}

**Message:** `definition.sign is human-only -- an agent principal can never sign a definition`

**Why:** your coding agent tried to sign. Signing is a person's decision.

**Fix it**

- **Console:** a person signs in Environments > Go live.
- **Ask your agent:** "List what needs a signature."
- **MCP or CLI:** a person runs `gtm definition sign <ref> --env <env>` from their own signed-in session.

**Who can do it:** a person. In a solo organization, the owner can let one named agent sign some reviewed definition kinds (`approval.solo_grant.create` with `signKinds`). That agent signs with `definition.agent_sign`, never with `definition.sign`.

## Dry Mode and engine modes {#dry-mode-and-engine-modes}

Two switches hold outward actions, and one setting holds AI calls. Turning one off does not release what another holds. A new organization starts with organization Dry Mode on and every engine dry.

| Switch | Where | Operation | Who can loosen it | What you see while it holds |
|---|---|---|---|---|
| Organization Dry Mode | Settings > Safety > Dry Mode | `policy.set_dry_mode` | Owner or admin, signed in as a person. An agent can only turn it on: its "off" becomes a proposal. | "Held by organization-wide Dry Mode (the org switch, currently on)." A banner on every page. |
| Each engine's own mode | Settings > Safety > Engines | `policy.engine_modes.set` | Owner or admin. An agent can set an engine dry at once: "live" from an agent becomes a proposal. | "Held by the `<Engine>` engine's own mode (`<key>` = dry), not by organization Dry Mode." |
| Plays engine mode | Settings > Safety > Engines | `policy.engine_modes.set` with engine `plays` | Owner or admin. | "Held by the Lifecycle plays engine's own mode (plays = dry), which applies to every action a play takes; organization Dry Mode is not what holds it." |
| The AI hold, switch "AI calls are held while Dry Mode is on" | Settings > Safety > AI calls under Dry Mode | `policy.dry_mode.ai_hold.set` | Owner or admin, signed in as a person. Never an agent. | "`<what>` did not use the model: AI calls are held while Dry Mode is on (the AI hold). Nothing was sent to a provider." |

Read the state at any time with `policy.dry_status`: one line per engine, which switch holds it, and how to change it.

### Held by organization-wide Dry Mode {#held-by-organization-wide-dry-mode}

**Message:** `Held by organization-wide Dry Mode (the org switch, currently on). Turn it off in Settings > Safety > Dry Mode (policy.set_dry_mode: an owner or admin, signed in as a person; an agent can only turn it on). Engines that are still dry stay held after that until each is set live too (policy.dry_status lists which).`

Often after `Drafted, nothing was done:` or `Held as a draft.`

**Why:** organization Dry Mode is on. Every customer-facing action becomes a draft. Nothing leaves GTM OS.

**Fix it**

- **Console:** Settings > Safety > Dry Mode: switch it off. Tick "Also set the N dry engines live" if you want those engines live too.
- **Ask your agent:** "Why is this held? Read policy.dry_status." The agent explains. It cannot turn Dry Mode off: its call only creates a proposal for a person.
- **MCP or CLI:** a person runs `policy.set_dry_mode` with `{"enabled": false}`. From an agent key, the same call returns `status: "proposed"` with an approval id.

**Who can do it:** owner or admin, signed in as a person.

> [!CHANGED] From 0.3.2
> The message names the exact switch and where to change it. In 0.3.1 it read "Dry Mode is on for this organization. Turn it off to run actions for real."

### Held by the engine's own mode, not by organization Dry Mode {#held-by-the-engine-own-mode}

**Message:** `Held by the <Engine> engine's own mode (<key> = dry), not by organization Dry Mode. Set the <key> engine live in Settings > Safety > Engines (policy.engine_modes.set with engine "<key>" and mode "live": an owner or admin; an agent can only propose it). Turning organization Dry Mode off does not change this.`

**Why:** the engine itself is in dry mode. Organization Dry Mode may already be off.

**Fix it**

- **Console:** Settings > Safety > Engines: set that engine live.
- **Ask your agent:** "Propose setting the outreach engine live." The agent's call becomes a proposal. A person approves it.
- **MCP or CLI:** a person runs `policy.engine_modes.set` with `{"changes": [{"engine": "<key>", "mode": "live"}]}`.

**Who can do it:** owner or admin. Setting an engine live is always a person's decision.

> [!CHANGED] From 0.3.2
> The message says which switch holds the action. In 0.3.1 many console and approval messages said "Dry Mode is on" even when only the engine's own mode held the action.

### The engine follows the organization's engine default, which is dry {#engine-follows-the-default-which-is-dry}

**Message:** `Held by the <Engine> engine's mode (<key>): it has no mode of its own yet, so it follows the organization's engine default, which is dry; organization Dry Mode is not what holds it.`

**Why:** the engine was never set live. New organizations start with every engine dry.

**Fix it:** as in the entry above, set that engine live in Settings > Safety > Engines (`policy.engine_modes.set`).

**Who can do it:** owner or admin.

### Organization Dry Mode is off, but engines are still dry {#org-dry-mode-off-engines-still-dry}

**Message:** `Organization Dry Mode is off, but N engines are still in its own dry mode and only draft: <names>. Turning organization Dry Mode off does not set an engine live. Set them live in Settings > Safety > Engines.`

Also: the Mission Control chip `Live, N engines dry`.

**Why:** turning organization Dry Mode off does not set any engine live. Each engine keeps its own mode.

**Fix it**

- **Console:** Settings > Safety > Engines. Set each engine you want live.
- **Ask your agent:** "Which engines are still dry? Read policy.dry_status."
- **MCP or CLI:** `policy.dry_status`, then a person runs `policy.engine_modes.set`.

**Who can do it:** owner or admin.

> [!CHANGED] From 0.3.2
> This banner and the Mission Control chip are new. In 0.3.1 nothing warned that engines stayed dry after organization Dry Mode was turned off: check Settings > Safety > Engines.

## AI calls under Dry Mode {#ai-calls-under-dry-mode}

### Did not use the model: AI calls are held while Dry Mode is on {#did-not-use-the-model-ai-hold}

**Message:** `<what> did not use the model: AI calls are held while Dry Mode is on (the AI hold). Nothing was sent to a provider.`

Examples of `<what>`: "The stage map AI suggestion", "The studio draft", "The adapter mapping".

**Why:** while organization Dry Mode is on, AI calls are held by default. These paths fall back to their plain result, made without a model, and say so.

**Fix it**

- **Console:** Settings > Safety > AI calls under Dry Mode: switch it so it reads "AI calls can run while Dry Mode is on". Or turn Dry Mode off.
- **Ask your agent:** "Is the AI hold on? Read policy.get_dry_mode." The agent cannot release the hold.
- **MCP or CLI:** a person runs `policy.dry_mode.ai_hold.set` with `{"holdAiCalls": false}`.

**Who can do it:** owner or admin, signed in as a person. Never an agent.

> [!WARNING]
> Releasing the hold lets prompts and the data they refer to reach your AI provider. Spend caps and privacy rules still apply, and external sends stay held. Embeddings and search indexing are outside the hold.

> [!CHANGED] From 0.3.2
> The setting is new. In 0.3.1, Dry Mode already held AI calls made through the model gateway (AI drafts), with no way to let them run while Dry Mode stayed on. AI field fill, Studio drafting, the stage map AI suggestion and the adapter mapping called the model directly and ran under Dry Mode.

### field.backfill did not run: AI calls are held {#field-backfill-did-not-run}

**Message:** `field.backfill did not run: AI calls are held while Dry Mode is on (the AI hold). Nothing was sent to a provider.`

Also: `field.backfill for "<field>" on <type> did not run: AI calls are held while Dry Mode is on (the AI hold). Nothing was sent to a provider.`, with code `POLICY_DENIED` and reason `ai_hold`.

**Why:** AI field fill has no plain fallback, so it is refused before anything is queued.

**Fix it:** as in the entry above. Release the AI hold, or turn Dry Mode off, then run the fill again.

**Who can do it:** owner or admin, signed in as a person.

> [!CHANGED] From 0.3.2
> New. In 0.3.1 AI field fill called the model directly and ran under Dry Mode.

### Dry Mode is on, so the AI call was held {#dry-mode-on-ai-call-held}

**Message:** `Dry Mode is on, so the AI call was held and nothing was spent. An owner or admin can turn Dry Mode off, or let AI calls run under Dry Mode, in Settings > Safety.`

Also: `This engine is still in dry mode, so the AI call was held and nothing was spent. An owner or admin can set the engine live in Settings > Safety.`

**Why:** an AI draft or AI step ran while Dry Mode, or the engine's own dry mode, holds it.

**Fix it**

- **Console:** Settings > Safety. Turn Dry Mode off, or let AI calls run under Dry Mode. For the engine variant, set the engine live in Settings > Safety > Engines.
- **Ask your agent:** "Which switch holds this AI call? Read policy.dry_status."
- **MCP or CLI:** a person runs `policy.dry_mode.ai_hold.set` or `policy.engine_modes.set`.

**Who can do it:** owner or admin, signed in as a person.

## Approvals {#approvals}

Who approves depends on one setting, **Who can approve changes** in Settings > Safety (`org.approval_policy.get`):

- **A second person must approve** (`second_person_required`, the default): the person who proposed a change, or whose agent proposed it, cannot approve or run it.
- **I can approve my own changes** (`self_approval_allowed`): an owner or admin signed in as a person approves, signs and runs their own changes and their agents' proposals.

Only an owner or admin signed in as a person changes it. An agent never approves on its own authority.

In a solo organization ("I can approve my own changes" and one owner who can approve), the owner, signed in as a person, can give one named agent a limited, time-limited, revocable right (`approval.solo_grant.create`). By default it covers internal effects up to risk tier T2, never a send, never the agent's own proposals, never policy, safety, access or money settings. The owner can opt in to more: definition kinds the agent may sign (`signKinds`), promotions (`promote`), and a broad grant up to T3 that also lets the agent approve its own work (flagged in the audit). A broad grant also lifts a reviewed list of human-only operations (for example `signals.verify`, `signals.settings.set`, `brand.set`); it never covers sends, Dry Mode, engine modes, guardrails, the approval policy, access or money.

### An action proposed by your own agent must be approved by a different person {#own-agent-different-person}

**Message:** `An action proposed by your own agent must be approved by a different person`

Also: `An action cannot be approved by the identity that proposed it`

**Why:** your organization uses "A second person must approve". You proposed the change, or your agent proposed it for you.

**Fix it**

- **Console:** another owner or admin approves in Approvals. If you work alone, open Settings > Safety > Who can approve changes and choose "I can approve my own changes", then approve and run it.
- **Ask your agent:** "Ask the owners to let me approve my own changes." The agent records a request with `org.approval_policy.request_change`. Nothing changes until an owner or admin confirms it in Settings > Safety.
- **MCP or CLI:** a person runs `org.approval_policy.set` with `{"policy": "self_approval_allowed"}` from their own signed-in session, or a second owner or admin approves (`gtm member add --email approver@example.com --password <password> --role admin` adds one).

**Who can do it:** owner or admin, signed in as a person.

### Only one person here can approve changes, and a second person must approve each one {#only-member-second-person}

**Message:** `Only one person here can approve changes, and a second person must approve each one, so that person's own changes and their agents' changes cannot be approved. Invite a second owner or admin, or turn on "I can approve my own changes" in Settings > Safety.`

**Why:** the organization uses the team setting ("A second person must approve"), but only one person in it is an owner or admin, the roles that approve. That person's own changes, and their agents' changes, wait for a second approver who does not exist yet. A new organization starts this way. Changes other members propose can still be approved by that person. Nothing changes by itself.

**Fix it**

- **Console:** the notice's "Open the setting" link, or Settings > Safety > Who can approve changes > "I can approve my own changes". Or invite a second owner or admin in Settings > Members.
- **Ask your agent:** "Request self-approval for this organization." It records the request only.
- **MCP or CLI:** a person runs `org.approval_policy.set` with `{"policy": "self_approval_allowed"}`. Or add a second owner or admin with `gtm member add --email approver@example.com --password <password> --role admin` (without `--role admin` the new person is a member, who cannot approve).

**Who can do it:** owner or admin, signed in as a person.

### Only an owner or admin signed in as a person can change who approves changes {#only-owner-admin-person-approval-policy}

**Message:** `Only an owner or admin signed in as a person can change who approves changes. An agent, a service, an API key or an automation cannot.`

**Why:** an agent key, API key or automation called `org.approval_policy.set`, which only a person may call. This setting decides who may approve, so only a person changes it.

**Fix it**

- **Console:** Settings > Safety > Who can approve changes.
- **Ask your agent:** "Record a request to change who approves." (`org.approval_policy.request_change`). The answer reads "Asked. An owner or admin must confirm it in Settings > Safety; nothing has changed yet."
- **MCP or CLI:** a person calls `org.approval_policy.set` from their own signed-in session, never with an agent key.

**Who can do it:** owner or admin, signed in as a person.

### An agent principal cannot approve or reject an action approval {#agent-cannot-approve}

**Message:** `An agent principal cannot approve or reject an action approval -- only a human can`

Also: `Operation "<operation>" can only be performed by a human`

**Why:** your coding agent tried to approve, reject, execute, sign, or change its own authority.

**Fix it**

- **Console:** a person opens Approvals (or Needs a human) and decides.
- **Ask your agent:** "Give me the approval id and the link." The agent reports and stops.
- **MCP or CLI:** a person runs the step from their own session.

**Who can do it:** an owner or admin, signed in as a person.

### Role does not hold action.approve {#role-does-not-hold-action-approve}

**Message:** `Role "<role>" does not hold action.approve`

**Why:** only owners and admins approve.

**Fix it:** ask an owner or admin. In the console they see the approval in Approvals. Roles are managed in Settings > Members.

**Who can do it:** owner or admin.

### This approval expired {#approval-expired}

**Message:** `This approval expired. Archive it, or ask the proposer to propose again.`

Over MCP or REST: `ActionApproval has expired` (code `CONFLICT`).

**Why:** a proposal waits 7 days. After that it cannot be approved or run.

**Fix it**

- **Console:** archive it in Approvals, then propose the change again.
- **Ask your agent:** "Propose this change again."
- **MCP or CLI:** run the proposing operation again.

**Who can do it:** whoever proposed it proposes again. A person approves.

### Approved, but nothing ran {#approved-but-nothing-ran}

**Message:** `Approved, but <cause>, so running it now would only make a draft and nothing would be done.`

**What you see:** an approved action that never started.

**Why:** approving never runs an action by itself. `runtime.get_approval` returns `execution.reason`:

| Reason | What to do |
|---|---|
| `needs_person_to_execute` | A person opens the approval and clicks "Run it now". |
| `blocked_by_dry_mode` | A dry switch holds it. Read `policy.dry_status` and change the switch it names. |
| `distinct_executor_required` | Under "A second person must approve", the approver or another owner or admin runs it, not the proposer. |
| `self_approval_needs_signed_in_person` | Run it while signed in as yourself, not with an API key or a flow. |
| `agent_cannot_execute` | An agent never runs it. A person does. |

**Fix it**

- **Console:** Approvals > open the approval > "Run it now", while signed in as yourself.
- **Ask your agent:** "Why did approval `<id>` not run? Read runtime.get_approval."
- **MCP or CLI:** a person runs `runtime.execute_approval`.

**Who can do it:** an owner or admin, signed in as a person.

## Outreach and sending {#outreach-and-sending}

A send goes out only when all of these hold: organization Dry Mode is off, the Outreach engine is live, the send has an activated lane with a mailbox, the draft passes its checks, and the send was approved under your approval policy. The [FAQ](https://ay-automate.github.io/gtmos-releases/help/faq.html#why-was-nothing-sent) walks through them in order.

### This draft is not fit to send {#draft-not-fit-to-send}

**Message:** `this draft is not fit to send -- <reason>; <reason>`

Code `VALIDATION_FAILED`, with `blocked_draft_hygiene` in the details.

**Why:** the draft is checked when its send is proposed. These problems block it:

| Reason starts with | What it means |
|---|---|
| `the <field> contains placeholder or internal text` | Template or note text would be sent as written. |
| `the <field> still contains an unfilled merge token` | A merge field was left unfilled. |
| `the <field> has doubled or stray punctuation` | A sign of a broken template substitution. |
| `the company name "<company>" is written "<name>" at the start of a sentence` | A lowercase company name starts a sentence. |
| `the <field> states something about the recipient's own Google position` | A claim with no finding attached to the draft. |
| `the <field> opens with a generic line` | A fake personal opener that names no fact. |
| `the <field> promises an outcome` | The draft promises a result. Describe the process or a checkable finding. |
| `the greeting says "<name>" but the recipient is "<name>"` | The greeting names someone else. |
| `the body has a sentence that cannot be read as written` | A broken sentence. |
| `the body is <n> words: a first message over 200 words is not read` | Too long. From 121 to 200 words it is only a warning. |

**Fix it**

- **Console:** Outreach > held drafts. Open the draft, read the reasons, edit it, or regenerate it. Owners and admins can discard flagged drafts in bulk from Outreach > Approve lane ("Drafts that need a fix").
- **Ask your agent:** "Fix the held drafts that need a fix." The agent can edit a draft (`outreach.edit_draft`) or write it again (`outreach.draft_personalized_message`). It cannot approve the send.
- **MCP or CLI:** `outreach.lint_drafts` lists held drafts with their problems. Then `outreach.edit_draft`, and propose the send again.

**Who can do it:** any member with the operate scope edits a draft. The send is approved under your approval policy.

> [!NOTE]
> The "Needs a fix" badge in the console shows the template problems (placeholder text, merge tokens, punctuation, company name, Google claim) and queue problems (empty body, a greeting only, an archived recipient or one with no address, several open drafts for one person). The other problems in the table appear when the send is proposed. The check is a best-effort lint: it misses rephrasings, other languages and facts that are simply wrong. Each send still waits for approval under the organization's approval policy.

> [!CHANGED] From 0.3.2
> These checks are new. In 0.3.1 such drafts could be proposed and approved.

### This draft breaks the brand's safety rules {#draft-breaks-brand-safety}

**Message:** `this draft breaks the brand's safety rules -- <violations>`

`<violations>` lists items such as `[forbidden claim] "<phrase>" in <field>`, `[avoid word] "<phrase>" in <field>` or `[missing line] <label>`.

**Why:** the draft makes a claim your brand forbids, uses a word to avoid, or misses a line your brand voice requires (a sender identity line or an unsubscribe line, per channel). Checked when the send is proposed and again when it runs.

**Fix it**

- **Console:** edit or regenerate the draft. The rules are on Settings > Brand & compliance > Brand safety.
- **Ask your agent:** "Rewrite this draft to follow the brand rules. Read brand.get first."
- **MCP or CLI:** `brand.get` shows the rules. `outreach.edit_draft` fixes the draft. An owner or admin changes the rules with `brand.set`.

**Who can do it:** any member with the operate scope edits a draft. Only an owner or admin, signed in as a person, changes the rules.

> [!CHANGED] From 0.3.2
> Required lines (`[missing line]`) are new.

### The contact already has an open draft {#contact-already-has-open-draft}

**Message:** `"<contact>" already has an open draft email message in this sequence (<message id>) -- cancel or send that one before drafting another`

**Why:** one person gets at most one open draft per sequence and channel, so two drafts cannot both go out.

**Fix it**

- **Console:** open the first draft. Edit it, send it, or discard it.
- **Ask your agent:** "Edit the existing draft instead of writing a new one."
- **MCP or CLI:** edit the first draft (`outreach.edit_draft`), or discard it, then draft again.

**Who can do it:** any member with the operate scope.

> [!CHANGED] From 0.3.2
> New.

### No AI model is connected, so this draft cannot be written {#no-ai-model-draft-cannot-be-written}

**Message:** `No AI model is connected, so this draft cannot be written: a message is never built from the goal text.`

**Why:** a personalised draft needs an AI model. GTM OS no longer builds one from the play's goal text.

**Fix it**

- **Console:** Integrations > Agents: add an AI model key, or turn on "Use a subscription (no API key)". The message's own hint may still name an older page: the model keys are on Integrations > Agents.
- **Ask your agent:** "Is an AI model connected? Read model.status."
- **MCP or CLI:** `model.status`. Or write the message yourself with a template: a one-to-many tier with a template needs no model.

**Who can do it:** owner or admin adds the key.

> [!CHANGED] From 0.3.2
> New. In 0.3.1 a draft could be built from the play's goal text.

### Refusing an un-laned send {#refusing-an-un-laned-send}

**Message:** `refusing an un-laned email send: no sending lane is bound to message "<id>", so consent, suppression, caps, open-deal, reply-stop and unsubscribe would not run.`

Code `FORBIDDEN`, check `lane_required`.

**Why:** every send needs an activated lane. The lane carries the consent, suppression, caps and unsubscribe rules.

**Fix it**

- **Console:** set a lane on the sequence, then propose the send again.
- **Ask your agent:** "Bind this send to the primary email lane." The agent passes `laneKey` and `environmentId` to `outreach.send_message`, or sets the lane on the sequence.
- **MCP or CLI:** activate the lane first with `gtm lane activate <laneKey> --env <environment id>` (the environment's id from `env.list`, not its key such as prod). It proposes the activation. A different person approves it.

**Who can do it:** anyone with the build scope proposes the activation. A person approves.

### This sequence needs a lane for some steps {#sequence-needs-lane}

**Message:** `This sequence needs a LinkedIn lane for steps 2 and 4: give an activated lane of that channel (lanes.linkedin), then try again.` (or "an email lane for steps ...").

Code `VALIDATION_FAILED`. In the console: "Needs a LinkedIn lane for steps 2 and 4. Those steps are held until one is set."

**Why:** from 0.3.3 a sequence can mix email and LinkedIn steps and takes one sending lane per channel. Each step sends on the lane of its channel, so every channel its steps use needs an activated lane.

**Fix it**

- **Console:** open the sequence, "Sending lanes", "Change lanes", pick the "LinkedIn lane" (or "Email lane"), then "Save lanes". A lane marked "(not activated yet)" cannot be picked: an owner or admin activates it in Outreach > Sending lanes.
- **Ask your agent:** "Bind an activated LinkedIn lane to this sequence." The agent calls `sequence.update` with `lanes.linkedin`.
- **MCP or CLI:** `sequence.create` or `sequence.update` with `lanes: { email: { laneKey, environmentId, mailbox }, linkedin: { laneKey, environmentId } }`. Give `lane` or `lanes`, not both.

**Who can do it:** anyone who builds sequences. Activating a lane is proposed and approved by a person.

> [!CHANGED] From 0.3.3
> New. On 0.3.2 a sequence has one lane, so it cannot mix email and LinkedIn steps.

### The lane sends on another channel {#lane-sends-on-another-channel}

**Message:** `lane "<laneKey>" sends on linkedin, not email: bind the message to an email lane` (or `... not LinkedIn -- bind the message to a LinkedIn lane`).

Code `FORBIDDEN`, check `lane_channel`. On a sequence: `Lane "<laneKey>" sends on LinkedIn, not email: give it as lanes.linkedin, or pick an email lane for lanes.email.`

**Why:** a lane belongs to one channel. From 0.3.3 a lane you choose at send time wins over the lane stamped on the draft, and a lane of the wrong channel is refused before anything is sent.

**Fix it**

- **Console:** pick a "Sending lane" of the message's channel, then propose the send again.
- **Ask your agent:** "Send this draft on an email lane."
- **MCP or CLI:** pass a `laneKey` of the right channel to `outreach.send_message`, or set the lane under the right channel key on the sequence.

**Who can do it:** anyone who proposes sends.

### LinkedIn sending is off until an owner or admin accepts the risk {#linkedin-risk-not-accepted}

**Message:** `LinkedIn sending is high-risk (LinkedIn may restrict or ban automated accounts) and is off until an owner or admin accepts the risk for "<capability>".`

Code `FORBIDDEN`, check `linkedin_high_risk_not_accepted`. On a sequence the step shows "Held".

**Why:** LinkedIn may restrict or ban accounts that send automated messages, so a person decides once to take that risk. An agent cannot accept it.

**Fix it**

- **Console:** an owner or admin presses "Accept the LinkedIn risk" in Settings > Safety (High-risk channels), on the Unipile card in Integrations > Other, or in Outreach > Sending lanes, then "Accept the risk". It cannot be withdrawn. After it, each LinkedIn send follows your approval policy.
- **Ask your agent:** "Where do I accept the LinkedIn risk?" It tells you where; it cannot accept it.
- **MCP or CLI:** none for an agent: `broker.accept_high_risk` can only be performed by a person.

**Who can do it:** an owner or admin, signed in as a person. Anyone else sees "Only an owner or admin can accept it. Ask an owner or admin."

> [!CHANGED] From 0.3.3
> On 0.3.2 the risk is accepted only in the Outreach Sending lanes panel, once a LinkedIn lane exists.

### There is no custom field for a merge field {#merge-field-not-defined}

**Message:** `{{custom.x}}: there is no custom field "x" on contacts -- create it first (Settings > Fields), or use a field that exists` (or "on companies" for `{{account.custom.x}}`).

In the Steps editor: `{{custom.x}} is not a custom field on contacts yet -- create it first (Settings > Fields), or pick one from the list`.

Also, on a held step: `step N: the contact has no value for the custom field "x", needed by the template (fill it in, or give the merge field a default in the step, e.g. {{custom.x|there}})`.

**Why:** from 0.3.3 custom fields are merge fields. A field the workspace has not defined is refused before saving, and a contact with no value and no default is held, never sent with a gap.

**Fix it**

- **Console:** create the field in Settings > Fields, or pick one from the fields the Steps editor lists. For a held step, fill the value on the contact, or add a default such as `{{custom.city|there}}`.
- **Ask your agent:** "Which contacts in this sequence have no value for the field `x`?"
- **MCP or CLI:** fix the template in the sequence definition, then propose it again.

**Who can do it:** anyone who edits sequences.

### Not enrolled: no lawful basis on record {#no-lawful-basis-not-enrolled}

**Message:** `No lawful basis on record, so this person was not enrolled. On the person's Consent tab, use Record consent to record consent or a legitimate interest, then enroll them.`

In the console: "1 person enrolled. 2 skipped (2 have no lawful basis on record (record consent first))."

**Why:** outreach needs consent or a legitimate interest on record for each person. The others in the same enroll are still enrolled.

**Fix it**

- **Console:** open the person, Consent tab, "Record consent", then enroll them again.
- **Ask your agent:** "Which people were skipped for no lawful basis?"
- **MCP or CLI:** record the consent, then enroll again.

**Who can do it:** a person who may record consent for your organization.

### Email sends require a bound mailbox {#email-sends-require-a-bound-mailbox}

**Message:** `email sends require a bound mailbox so warm-up and per-mailbox daily caps can be enforced`

Also: `mailbox "<mailbox>" has reached its warm-up daily send cap`.

**Why:** an email send needs a connected mailbox, so warm-up and the daily cap per mailbox apply. A mailbox that reached its cap waits for the next day.

**Fix it**

- **Console:** connect a Gmail or Microsoft 365 mailbox with sending turned on in Settings > Connected accounts, and bind it to the lane or the send. For the cap: wait, or add mailboxes.
- **Ask your agent:** "Which mailbox is bound to this lane?"
- **MCP or CLI:** bind `mailbox` on the sequence lane or on the send.

**Who can do it:** an owner or admin connects the mailbox. Do not raise caps to skip warm-up.

### The email lane has no sender postal address {#lane-has-no-sender-postal-address}

**Message:** `email lane "<laneKey>" has no sender postal address: a live email send must carry one in its footer (anti-spam law), so this send is refused`

Code `FORBIDDEN`, check `sender_address_required`.

**Why:** a live email must carry the sender's postal address in its footer.

**Fix it**

- **Console:** approve the sender postal address on the consent card in Setup.
- **Ask your agent:** "Propose the lane again with the sender postal address." The agent proposes the lane with `senderPhysicalAddress` (`definition.lane`).
- **MCP or CLI:** propose the lane with `senderPhysicalAddress`, then a person signs and promotes it.

**Who can do it:** a person approves the consent card, or signs the lane.

> [!CHANGED] From 0.3.2
> Re-applying a blueprint keeps the stored address, and the consent card can be reached after setup.

### Lane activation refused: the sending domain does not pass SPF/DKIM/DMARC {#lane-activation-refused-spf-dkim-dmarc}

**Message:** `lane activation refused: sending domain "<domain>" does not pass SPF/DKIM/DMARC -- spf=<result> (<reason>); dkim=<result>; dmarc=<result>; a prod-class env requires an explicit pass`

**Why:** in `prod`, a lane with a `sendingDomain` activates only when SPF, DKIM and DMARC all pass on real DNS. A result that cannot be read counts as a failure. In `dev` and `staging` it is only a warning (`domainAuth.warning`).

**Fix it**

- **Console:** fix the DNS records at your domain host, then activate the lane again.
- **Ask your agent:** "Activate the lane again and show me which leg fails."
- **MCP or CLI:** `gtm lane activate <laneKey> --env <environment id>` (the environment's id, not its key such as prod). In prod the refusal message itself lists each leg (`spf=`, `dkim=`, `dmarc=`); the CLI prints only `FORBIDDEN: <message>`. `--json` shows `domainAuth` only when the activation is proposed. Pass `dkimSelector` on `lane.activate` when your provider uses its own selector (Resend uses `resend`).

**Who can do it:** whoever manages the domain's DNS fixes the records. Anyone with the build scope proposes the activation. A person approves it.

### Held, nothing was done yet: held until the send window opens {#held-until-send-window-opens}

**Message:** `Held, nothing was done yet: The sequence step's send window for the recipient (<time zone>) is <window>. Held until it opens. It runs when the hold ends (<time>).`

**Why:** quiet hours or the step's send window apply in the recipient's local time. The send waits. It is not dropped.

**Fix it:** wait, or change the step's send window or the quiet hours in the guardrails.

When the two windows never overlap, the send is refused instead of held: `The sequence step's send window (<start>-<end>) never overlaps the quiet hours (<start>-<end>), so this step can never be sent. Change the step's window in the sequence or the quiet hours.`

**Who can do it:** an owner or admin changes guardrails.

## CRM sync and stage maps {#crm-sync-and-stage-maps}

### Records held on unmapped stage values {#records-held-on-unmapped-stage-values}

**Message:** `<n> record(s) held on <v> unmapped stage value(s) -- map them in Settings > Journeys`

Also: the "Held" column in Data health, and `<n> record(s) are held because their stage value is not mapped yet.`

**What you see:** deals or companies from your CRM do not appear, revenue and funnel numbers stay empty.

**Why:** a CRM stage value (for example a HubSpot pipeline stage id) that no stage map entry covers is held for a person to decide. It is never guessed. A record already in GTM OS keeps its previous stage. A new one is created on the next sync after its value is mapped.

**Fix it**

- **Console:** Settings > Journeys > Stage maps. Map each value that "Needs you" to a journey stage, or ignore it. "Guess for me" suggests stages without a model.
- **Ask your agent:** "List the unmapped stage values and suggest a stage for each." The agent reads `stage_map.unmapped` and `stage_map.suggest`. Its `stage_map.set` becomes a proposal that a person approves.
- **MCP or CLI:** `stage_map.unmapped`, `stage_map.suggest`, then `stage_map.set {mapKey: "<system>.<account|contact|deal>", set: [{field, value, journey, stage}]}` (or an entry `{field, value, ignore: true}`). A person's call publishes the map signed. A map key is, for example, `hubspot.deal`.

**Who can do it:** owner or admin decides. An agent with the build scope proposes.

> [!NOTE]
> "Guess with the model" (`stage_map.ai_suggest`) is held while the AI hold is on. It then returns the plain guesses and says the model was not used.

### Preview what the first CRM sync will do {#preview-first-crm-sync}

**What you see:** you are about to run the first HubSpot sync and want to know what it will create.

**Why:** the first sync creates companies, people and deals, and can merge rows into accounts you already have.

**Fix it**

- **Ask your agent:** "Preview the first CRM sync with crm.sync_preview."
- **MCP or CLI:** `crm.sync_preview`. It reads your CRM with read tools only and writes nothing. It returns how many rows would be created, merged by domain or name, or skipped, how new companies would be classed (prospect, customer, other, your own company), and a warning for rows on a free-mail domain.

**Who can do it:** owner, admin or builder. An agent key needs the connection.manage scope and the CRM app grant.

> [!CHANGED] From 0.3.2
> New. A HubSpot import now makes a company a prospect only with evidence (a deal, a lifecycle stage past lead, a lead a person created, or an assigned owner). Other new companies are "other". Your own company is created as other. Existing accounts are never changed.

### Archived in GTM OS {#archived-in-gtm-os}

**Message:** `<object>: <n> read, <m> mirrored (<a> new, <b> updated, <c> already up to date), <k> not mirrored (<x> archived in GTM OS, so hidden and not counted in Data health; <other reasons>)`

Also: `Last sync <time>: <status>, <n> rows read (<x> archived in GTM OS), <w> warnings.`

**Why:** a person archived those records in GTM OS. The sync does not bring them back, and Data health does not count them, so completeness reads lower than what the CRM holds.

**Fix it:** restore a record in GTM OS if you want it mirrored again. Otherwise nothing is wrong.

**Who can do it:** any member who may edit the record.

> [!CHANGED] From 0.3.2
> Archived records are counted on their own. In 0.3.1 they were counted as "unchanged".

### Change how often the CRM syncs {#change-crm-sync-schedule}

**What you see:** the CRM app's Data tab, section Sync, control "How often": "Every 15 minutes", "Every hour", "Every 6 hours", "Every 12 hours", "Every day", "Every week", "Custom (minutes)" or "Off (only Sync now)".

**Why:** the default is every 6 hours. A shorter interval makes more calls to your CRM provider.

**Fix it**

- **Console:** the CRM app page > Data > Sync > How often.
- **Ask your agent:** "Make the CRM sync less frequent." An agent may only make it less frequent or turn it off.
- **MCP or CLI:** `crm.sync_schedule.set` with one of `intervalMinutes` (15 to 10080), `off: true` or `reset: true`.

**Who can do it:** owner or admin. An agent asking for a shorter interval, or to turn it back on, is refused: "An agent may make the scheduled sync less frequent or turn it off, but not make it more frequent or turn it on: that uses more of the provider's calls."

### Accounts created from mailbox senders {#accounts-from-mailbox-senders}

**What you see:** companies you never sold to (vendors, newsletters, notification senders) show up as prospects and get scored.

**Why:** when a person turns on "create contacts from new correspondents" for their mailbox sync, GTM OS creates a company for each new sender domain that is not free mail. Those companies start as prospects.

**Fix it**

- **Console:** open the company, Overview, field Status, and set it to Other. For many at once: Companies, select them, Actions > Set status.
- **Ask your agent:** "Mark these sender companies as other." The agent's `canon.edit` becomes a proposal.
- **MCP or CLI:** `canon.edit` with `values.relationshipStatus` set to `other`.

**Who can do it:** any member who may edit companies. Only the mailbox owner changes their own mailbox sync settings. An agent is refused: "An agent cannot change a person's mailbox sync settings (mailSync, calendarSync, autoCreateContacts)."

### No data source has been connected yet {#no-data-source-connected-yet}

**Message:** `No data source has been connected yet.`

**What you see:** an item on the first-win checklist stays open although your CRM is connected.

**Why:** in 0.3.1 the checklist counted only a connection created through the older connection flow. A CRM connected through Integrations > Apps did not count.

**Fix it**

- **Console:** check Integrations > Apps: the CRM app should show an active account. Run Sync now on its Data tab.
- **Ask your agent:** "Read sources.coverage and onboarding.first_win."
- **MCP or CLI:** `sources.coverage` lists each source with `connected`, record count and last sync.

**Who can do it:** owner or admin connects apps.

> [!CHANGED] From 0.3.2
> An active Integrations account or connection of a data-source app counts as connected. The checklist is computed live from events and from what is actually there.

## Signals {#signals}

### My new signals do not count {#new-signals-do-not-count}

**Message:** `Held for review: it does not count toward scores and sellers do not see it until it is verified.`

**What you see:** a scan or a recorded signal succeeded, but scores did not move and sellers see nothing.

**Why:** a new organization starts with the verification gate set to Strict. Under Strict, only verified signals count toward scores and reach sellers (hot list, lead queue, outreach drafts, routing, alerts, plays). A scan creates unverified signals. Verifying is a person's decision.

| Gate | What counts |
|---|---|
| Off | Every signal counts and reaches sellers when recorded. |
| Hide from sellers | Unverified signals count toward scores but never reach a seller until verified. |
| Strict | Only verified signals count and reach sellers. |

**Fix it**

- **Console:** Signals > Review (`/org/<orgId>/signals?view=review`). Read the evidence, then Verify or Dispute (a dispute needs a reason). The gate is in the Signals dock, Settings, "Verification gate".
- **Ask your agent:** "List the signals waiting for review and summarize the evidence." The agent reads `signals.review_queue`. It cannot verify.
- **MCP or CLI:** a person runs `signals.verify` with `signalIds` (up to 500) and `action` `verify` or `dispute`. There is no `gtm` CLI command to verify.

**Who can do it:** any person who is a member verifies. Only an owner or admin changes the gate (`signals.settings.set`).

> [!NOTE]
> A bulk verify skips web signals flagged low relevance (the result does not mention the account). A person verifies those one at a time, or passes `includeLowRelevance: true` to `signals.verify`.

> [!CHANGED] From 0.3.2
> Unverified signals are visible in `signals.feed` and `signals.review_queue` for agents and people alike, marked `sellerVisible: false` and `countsInScore: false`. In 0.3.1 an agent saw an empty feed under Strict: use the console Review view there.

### Operation signals.verify can only be performed by a human {#signals-verify-human-only}

**Message:** `Operation "signals.verify" can only be performed by a human`

Also: `Only a human can verify or dispute a signal.`

**Why:** your coding agent tried to verify. Verifying decides what counts toward scores and what sellers see.

**Fix it:** a person verifies in Signals > Review. Ask your agent for the list and the evidence, then decide yourself.

**Who can do it:** a person. In a solo organization the owner can give one named agent a broad grant (`approval.solo_grant.create`): a broad grant also lifts a reviewed list of human-only operations (for example `signals.verify`, `signals.settings.set`, `brand.set`); it never covers sends, Dry Mode, engine modes, guardrails, the approval policy, access or money.

### Record a signal: the date is refused {#record-a-signal-date-refused}

**Message (form):** `That is not a real date. Pick a day from the calendar.` / `That date is before 1990. Give the day it happened.` / `That date is in the future. Give the day it happened, not a day to come.`

**Message (operation):** `signal.occurredAt is not a valid date: <value>`, `signal.occurredAt is before 1990-01-01 (<date>); give the date the event happened`, `signal.occurredAt is in the future (<date>); give the date the event happened`

**Why:** every signal needs the real day the event happened: a valid date, not before 1990-01-01, and not more than 24 hours ahead.

**Fix it**

- **Console:** Signals > "Record a signal". Fill Company, What kind of signal, What happened, Date it happened and, if you have one, Source link. The form keeps what you typed after a refusal.
- **Ask your agent:** "Record this signal with the date it happened." An agent records it unverified.
- **MCP or CLI:** `signals.record` with a valid `occurredAt`.

**Who can do it:** any member, and agents. A recorded signal is saved unverified. Under Strict it does not count until a person verifies it.

> [!CHANGED] From 0.3.2
> The form and the date rule are new. In 0.3.1 `signals.record` dropped an unreadable date without a word.

### Web research is not connected, so nothing was scanned {#web-research-not-connected}

**Message:** `Web research is not connected, so nothing was scanned and no sample data was saved. Connect looot in Integrations > Other to scan for signals.` (Before 0.3.3 it named an older page, Settings > Connections.)

**Why:** the signal scan uses the looot data provider and finds no key for your organization.

**Fix it**

- **Console:** Integrations > Other > Looot card: paste your organization's looot key and click Test.
- **Ask your agent:** "Test the looot connection and tell me which key real calls use." From 0.3.2 the agent can run `connections.test` itself when its key holds connection.manage, and it reads which key real calls use from `instance.readiness` (`credentials`).
- **MCP or CLI:** a person's `connections.test` result carries `resolver`: which key a real call uses (console connection, instance .env or missing) and whether it is usable.

**Who can do it:** owner or admin adds the key.

> [!CHANGED] From 0.3.2
> A key saved in the console works at once for the scan, enrichment and the worker, with no restart. In 0.3.1 the scan read only the instance key: set `LOOOT_TOKEN` in the instance `.env` as well as saving the console connection, then recreate the api, worker and mcp containers (`docker compose up -d`).

### Signal scan: accounts scanned, cost and the spend cap {#signal-scan-accounts-and-cap}

**Message:** `signal scan: <a>/<b> accounts, <n> new signals, $<spent> of $<cap>; <x> of <N> accounts scanned, <k> skipped as scanned within the last 7 days`

When it stops: `signal scan STOPPED at the spend cap after <a>/<b> accounts`, and an alert "Daily signal scan stopped at its spend cap" with `Raise signals.scan.perRunCapUsd or the org looot budget to scan the remaining accounts.`

**Why:** by default a run takes 10 accounts, spends at most $1, and skips accounts scanned in the last 7 days. Only accounts marked prospect are scanned by default. The least recently scanned go first, so the whole book is covered over several runs.

**Fix it**

- **Console:** Feature flags (`/org/<orgId>/flags`), flag `signals.scan`: change `maxAccounts` (1 to 500), `perRunCapUsd` (0 to 1000) or `freshnessDays` (0 turns the skip off) for the daily scan.
- **Ask your agent:** "Start a signal scan for 25 accounts." The agent can call `signals.scan_now` only when its key holds the build scope and acts for an owner or admin.
- **MCP or CLI:** `signals.scan_now` with `maxAccounts` (1 to 500) for one run. An on-demand scan never spends more than $1, whatever the flag says. Read the result with `signals.scan_status`.

**Who can do it:** owner or admin starts a scan now. Changing the flag needs the build scope.

> [!WARNING]
> A scan spends looot credits. In Dry Mode `signals.scan_now` queues nothing: "An on-demand scan would spend real looot credits, so nothing was queued."

> [!CHANGED] From 0.3.2
> Never-scanned and least recently scanned accounts go first, and `maxAccounts` on `signals.scan_now` is new. In 0.3.1 a second scan on the same day repeated the same 10 accounts.

## Qualification (Score) {#qualification-score}

### Not scored: Score only considers prospect and customer accounts {#not-scored}

**Message:** `Not scored` with `Marked <relationship>` in the Companies list.

Also: `The account is marked other, and Score only considers prospect and customer accounts. Mark it prospect or customer to score it.`

And above the ranked list: `<n> accounts are marked other and not scored.`

**Why:** Qualification (the Score engine) scores only accounts marked prospect or customer. Accounts marked other, partner or former customer stay in your CRM but leave the rescan, tiers, ranked and hot lists and KPIs. A contact follows its companies: it is scored when it works at a prospect or customer account, or has no company.

**Fix it**

- **Console:** open the company, Overview, field Status, set Prospect or Customer. For many: Companies, select, Actions > Set status. The note above the ranked list links to the accounts ("See the accounts").
- **Ask your agent:** "Mark these accounts as prospects." The agent's `canon.edit` becomes a proposal.
- **MCP or CLI:** `canon.edit` with `values.relationshipStatus` set to `prospect` or `customer`.

**Who can do it:** any member who may edit companies.

> [!CHANGED] From 0.3.2
> New. The account keeps its earlier score and gets it back when it is marked prospect again. The first rescan after the upgrade re-scores every scored account once.

### No data in Why this score {#no-data-why-this-score}

**Message:** `No data`, with `Nothing is recorded on this account for it. It earns nothing, and the real value is never guessed.`

**Why:** the account has no value for that criterion. It earns no points. GTM OS never invents the value.

**Fix it:** fill the field (enrich the account, or edit it), then rescore. Ask your agent: "Which criteria have no data for this account?"

**Who can do it:** any member who may edit the account. Enrichment may spend credits.

## Enrichment and the data provider {#enrichment-and-the-data-provider}

### Queued as a background run {#enrichment-queued-as-run}

**Message:** `Queued as run <id>. It runs in the background, one record at a time; the fills of each record are stored as soon as its lookups come back. Read progress with enrichment.list_runs { "runId": "<id>" }.`

In the console: "Run queued", then Recent runs shows "`<n>` of `<N>`".

From 0.3.3, a refresh or extra step run that cannot start says why: `Queued as run <id>, but it has not started: Enrichment refresh runs are switched off for this organization, so no worker takes this job. An owner or admin can switch them on in Settings > Worker. Nothing is looked up or spent until it runs.` (or that no worker is running, or that the worker is an older version). A run no worker starts within 20 minutes is closed: "No worker started this run within 20 minutes, so nothing was looked up or spent."

**Why:** an enrichment run over more than 2 records is a background job. A worker on the same version must be running.

**Fix it**

- **Console:** Enrichment > Recent runs. If it stays Queued, check Settings > Worker.
- **Ask your agent:** "Read the progress of run `<id>`."
- **MCP or CLI:** `enrichment.list_runs` with `runId`.

**Who can do it:** any member with the operate scope.

> [!CHANGED] From 0.3.2
> New. In 0.3.1 a bulk run ran inside one request with a 30 second limit: a long run failed, its cost was booked and nothing was saved. On 0.3.1, enrich a handful of records at a time and check the run log.

### An enrichment run for this record type is already running {#enrichment-already-running}

**Message:** `An enrichment run for this record type is already <status> (run <id>), so nothing new was queued or spent.` (`<status>` is queued or running.)

**Why:** one run per record type at a time.

**Fix it:** wait for that run, and read it with `enrichment.list_runs`. A run whose worker stopped is closed after 20 minutes with no heartbeat: "The worker stopped before the run finished. Results already stored are kept; start the run again to continue."

**Who can do it:** any member with the operate scope.

### A paid lookup with this idempotency key is in progress or used {#paid-lookup-idempotency-key}

**Message:** `Operation "capability.acquire:<capability>" with this idempotency key is already in progress`

Code `CONFLICT`, reason `idempotency_in_progress`. Also: `idempotency key already used for "<capability>" with different arguments` (reason `idempotency_key_args_mismatch`), and `idempotency key for "<capability>" was already used, and its stored record is past the provider-data retention period ...; nothing was submitted or charged` (reason `idempotency_record_expired`).

**Why:** from 0.3.3 a paid lookup is not paid twice. A repeat with the same idempotency key replays the first answer at no cost (`replayed: true`, `costUsd: 0`) for 30 days. The same key while the first call still runs, or with other arguments, is refused, and nothing is charged.

**Fix it**

- **Console:** wait for the first lookup to finish, then run it again.
- **Ask your agent:** "Retry after the first lookup finishes, with the same arguments." For a different request it uses a new key.
- **MCP or CLI:** wait and retry with the same key to get the first result, or use a new idempotency key for a different request. After 30 days, use a new key.

**Who can do it:** whoever made the call.

> [!CHANGED] From 0.3.3
> New. On 0.3.2 a repeated paid lookup with the same key is looked up and paid again.

### Headcount was not filled {#headcount-not-filled}

**What you see:** employee count stays empty for some accounts after enrichment.

**Why:** the headcount lookup needs the company's LinkedIn URL. A record without one skips that step, with no call and no spend, and falls back to the company lookup.

**Fix it**

- **Console:** add the LinkedIn company URL on the account, then enrich again.
- **Ask your agent:** "Re-apply the blueprint so the headcount binding gets the new mapping."
- **MCP or CLI:** re-apply your blueprint (`blueprint.apply`). An organization created before 0.3.2 keeps its old binding until it is re-applied.

**Who can do it:** a person approves the re-applied definitions.

> [!CHANGED] From 0.3.2
> The shipped binding passes the LinkedIn URL. Existing organizations keep the binding they applied.

### Limit and maxEntities differ {#limit-and-maxentities-differ}

**Message:** `limit and maxEntities are the same cap and differ here`

**Why:** `limit` is accepted as another name for `maxEntities`. Give only one.

**Fix it:** send `limit` or `maxEntities`, not both.

> [!CHANGED] From 0.3.2
> `limit` is accepted. In 0.3.1 it was silently ignored.

## Keys, connections and agent access {#keys-connections-and-agent-access}

### Test says OK, but the scan or quote says not connected {#test-ok-but-not-connected}

**What you see (0.3.1):** the console Test button for the data provider passes, but the signal scan or a capability quote says it is not connected.

**Why:** in 0.3.1 the capability broker and the signal scan read only the instance key (`LOOOT_TOKEN` in the `.env`), while the Test button used the console connection.

**Fix it**

- **0.3.1:** set `LOOOT_TOKEN` in the instance `.env` (legacy name `LOOOT_API_KEY`) and save the console connection. Then recreate the containers from the instance folder: `docker compose --env-file .env -f docker-compose.yml up -d`. Keys in `.env` apply only after the api, worker and mcp containers are recreated.
- **0.3.2:** a console key alone is enough, with no restart. `connections.test` shows `resolver`: which key real calls use. If both are set and differ: "Both a console connection and the instance .env hold a key for this provider and they are different. The console key is used. Remove one so there is a single source."

**Who can do it:** owner or admin saves the console key. The person who runs the instance edits `.env`.

> [!CHANGED] From 0.3.2
> One place for credentials: the console connection first, then the instance `.env`. A removed connection never falls back to the `.env` key: "The instance .env holds a key, but this organization removed its own connection, so the instance key is not used for it."

### Agents cannot use the tool: its app is in the category {#agents-cannot-use-the-tool}

**Message:** `Agents cannot use the tool "<tool>": its app is in the category "<category>". A person can run it, or allow it for agents in the tool's policy.`

Code `FORBIDDEN`, reason `agent_denied_tool`.

**Why:** agent keys are closed to some app categories. For a granted app labelled automation or developer tools (or with no category), only proven read-only tools are open; its write, destructive and unclassified tools stay closed. Apps in people or contact data, enrichment, lead generation, prospecting, web search, scraping or crawling, browser, HTTP, webhook, proxy or AI model categories stay closed to agents, reads included.

**Fix it**

- **Console:** a person runs the action. There is no console control to allow a tool for agents.
- **Ask your agent:** "Search the tools and tell me why this one is blocked." `integrations.search_tools` returns `agentBlockedReason`.
- **MCP or CLI:** a person runs `integrations.tool_policy.set` with `{"appSlug", "toolSlug", "allowAgents": true}`. It becomes a proposal that a different person approves.

**Who can do it:** owner or admin, signed in as a person.

> [!CHANGED] From 0.3.2
> An agent key that holds an app's grant can read that app's proven read-only tools even when it is labelled automation or developer tools (for example a CRM's pipeline stages). The people-data, enrichment, lead generation, prospecting, search, scraping, browser, HTTP and AI model categories stay closed. In 0.3.1 such reads were refused for apps labelled as marketing automation.

### Unipile v2 has no DSN {#unipile-v2-has-no-dsn}

**Message:** `Unipile v2 has no DSN: it uses one fixed address. Leave the DSN out, or choose Unipile v1.` (from the server: `... Remove the DSN, or choose Unipile v1 (API key and DSN).`)

Also: `A Unipile v2 account id starts with acc_ (accounts copied from v1 get new ids). Copy it from the Unipile v2 dashboard.`

**Why:** from 0.3.3 the Unipile card asks for the version first. v2 uses an API key only. v1 needs the API key and the DSN.

**Fix it**

- **Console:** on the Unipile card in Integrations > Other, choose "Unipile v2 (API key only)" and leave the DSN out, or choose "Unipile v1 (API key and DSN)". Use the key from the dashboard of the same version.
- **Ask your agent:** "Which Unipile version is this connection?" Keys go in the console, never in chat.
- **MCP or CLI:** none: a person enters the key.

**Who can do it:** an owner or admin.

### Google Search Console is required for SEO & GEO {#gsc-required-for-seo-geo}

**Message:** `Google Search Console is required for SEO & GEO -- no Search Console property is connected for this organization.`

Code `NOT_CONFIGURED` with `requirement: "gsc"` (or `gsc_property` when the property is missing or ambiguous).

**Why:** on a live instance, SEO & GEO needs a connected Search Console property.

**Fix it**

- **Console:** Settings > Connected accounts > Google: tick Search Console, connect, and use it for the organization. Then set the property.
- **Ask your agent:** "List the Search Console properties and set ours." It reads `seo_geo.gsc_properties`.
- **MCP or CLI:** `seo_geo.gsc_properties`, then `connections.set_provider_setting` for `gsc/site_url` with `sc-domain:example.com` or `https://www.example.com/`. `gtm doctor` reports it until it is live.

**Who can do it:** owner or admin.

### Ahrefs not connected {#ahrefs-not-connected}

**Message:** `No Ahrefs keywords recorded: connect Ahrefs through your integrations account, then open the Visibility tab and choose Run visibility now.`

Also on SEO & GEO: `Ahrefs not connected`.

**Why:** Ahrefs data comes from your own Ahrefs account, connected as an app.

**Fix it:** connect Ahrefs on Integrations > Apps, then run visibility again on SEO & GEO.

**Who can do it:** owner or admin connects apps.

## Install, upgrade, worker and backups {#install-upgrade-worker-and-backups}

### Upgrading needs a newer gtm CLI {#upgrade-needs-newer-cli}

**Message:** `upgrading to <version> needs gtm CLI <need> or newer (you have <cli>) -- first run: npm i -g @gtmos/cli@<need>`

Printed as `[gtm upgrade] upgrading to <version> needs gtm CLI <need> or newer (you have <cli>) -- first run: npm i -g @gtmos/cli@<need>. Nothing was changed.`

**Why:** the CLI writes the compose file your instance runs with, so it must be at least as new as the release you move to.

**Fix it**

- **Console:** none. This runs on the machine that hosts GTM OS.
- **Ask your agent:** "Explain this message and give me the commands to run." The agent explains it and gives you the commands. It cannot check for or start an update.
- **MCP or CLI:** `npm i -g @gtmos/cli@<need>`, then `gtm upgrade --check`, then `gtm upgrade`. A person runs these on the machine; `instance.update.check` and `instance.update.request` (Settings > Updates) are for people only, never an agent.

**Who can do it:** the person who runs the instance.

> [!IMPORTANT]
> Order: update the CLI, take a backup (`gtm backup`), then run `gtm upgrade`. The upgrade's own backup is a verified database dump (`pg_dump`). It does not copy the Docker volume or your master key. Keep your `.env` out of git.

### Port is already in use on this machine {#port-already-in-use}

**Message:** `port <port> is already in use on this machine (<service>). Set <VARIABLE> in .env, or pass <--flag> <free-port>.`

**Why:** another program uses one of the four host ports: console 3000, API 3001, MCP 3004, Postgres 5432.

**Fix it**

- **MCP or CLI:** on a new install, pass `--console-port`, `--api-port`, `--mcp-port` or `--postgres-port`. On an existing install, edit `CONSOLE_HOST_PORT`, `API_HOST_PORT`, `MCP_HOST_PORT` or `POSTGRES_HOST_PORT` in `.env`: a flag is ignored once `.env` exists. Keep `PUBLIC_API_URL` and `PUBLIC_CONSOLE_URL` in step with the new ports.

**Who can do it:** the person who runs the instance.

### Could not run Docker, or docker compose exited {#could-not-run-docker}

**Message:** `[gtm up] could not run Docker: <error>`

Also: `[gtm up] docker compose exited <code>. Check the output above`

**Why:** Docker is not installed, not running, or could not pull the images. GTM OS has no separate "Docker is not running" message: read the Docker lines printed above.

**Fix it**

- **MCP or CLI:** install Docker Engine 24 or newer with the Compose v2 plugin, or start Docker Desktop. Then run `gtm up` again.

**Who can do it:** the person who runs the instance.

### No worker is running {#no-worker-is-running}

**Message:** `No worker is running. The last one reported <time> ago. <N> jobs are waiting for one.`

Members see: `Background work is off. Some tasks will wait until it is started.`

**Why:** background jobs (syncs, scans, enrichment runs, setup builds) need a worker. Without one they wait in the queue. They are not lost.

**Fix it**

- **Console:** Settings > Worker. If you see "Start worker", click it. If the card shows a command instead, run that command.
- **Ask your agent:** "Is a worker running? Read worker.status." The agent cannot start it.
- **MCP or CLI:** in the folder where you ran `gtm up`, run `gtm worker start`, then `gtm worker status`.

**Who can do it:** in the console, an owner or admin signed in as a person (`worker.start`). On the host, the person who runs the instance.

> [!CHANGED] From 0.3.2
> Settings > Worker and `gtm worker` are new.

### The console cannot start or stop the worker on this install {#console-cannot-start-worker}

**Message:** ``The console cannot start or stop the worker on this install. Start it yourself with `gtm worker start` (or run the worker service of your install; `gtm up` starts it).``

**Why:** the Start and Stop buttons work only where the API runs the opt-in supervisor. A Docker install shows the start command instead.

**Fix it:** run `gtm worker start` in the folder where you ran `gtm up` (on Windows PowerShell: `Set-Location "<folder>"`, then `gtm worker start`).

**Who can do it:** the person who runs the instance.

### Paid and outward kinds of background work are off {#paid-outward-work-off}

**Message:** `Paid and outward kinds of background work are off. They wait in the queue until you switch them on.`

**Why:** in an organization created on 0.3.2 or later, job kinds that spend money or act outside GTM OS start switched off.

**Fix it**

- **Console:** Settings > Worker > Paid and outward work. Switch on each kind you want. The toast reads "`<kind>` is on. A worker will take it."
- **Ask your agent:** "Which job kinds are off? Read jobs.policy.get." The agent cannot switch them on.
- **MCP or CLI:** a person runs `jobs.policy.set` with `kind` and `enabled: true`.

**Who can do it:** owner or admin, signed in as a person.

> [!CHANGED] From 0.3.2
> New. Organizations created before 0.3.2 keep running what they ran.

### No readable .meta.json next to a backup {#restore-no-meta}

**Message:** `WARNING: No readable <dump>.meta.json next to this backup: make sure the instance's GTMOS_MASTER_KEY is the key the backed-up data was sealed with.`

Also, from 0.3.3, for a pre-upgrade backup: `WARNING: The <dump>.meta.json next to this backup does not record which master key sealed it (a backup taken by gtm upgrade 0.3.2 or earlier): make sure the instance's GTMOS_MASTER_KEY is the key the backed-up data was sealed with.`

**Why:** the `.meta.json` file beside a backup records which master key sealed it. Without it, or when it cannot be read, `gtm restore` cannot compare keys before it starts. It warns and goes on, also with `--yes`, and checks the key once the data is restored.

**Fix it**

- **CLI:** make sure `GTMOS_MASTER_KEY` in `.env` is the key the backed-up instance used, then let the restore run. If that key cannot open the restored data, the restore is not kept: your previous database is put back and the apps start again, with exit code 3. See [KEY CHECK FAILED after a restore](#restore-key-check-failed).
- Keep each backup's `.meta.json` with it when you copy it off the machine.

**Who can do it:** the person who runs the instance.

> [!CHANGED] From 0.3.3
> A failed key check after such a restore puts your previous database back. On 0.3.2 the restored data stays in place and your previous database is only kept as `gtmos_before_restore_<stamp>`: on 0.3.2, restore such a file without `--yes`, and confirm only when you are sure of the key.

### Refusing an unattended restore with a mismatched master key {#restore-mismatched-master-key}

**Message:** `refusing an unattended (--yes) restore with a mismatched master key; nothing was changed.`

Exit code 3. Before it: `WARNING: GTMOS_MASTER_KEY fingerprint <a> differs from the backup's <b>: restored credentials will NOT open with it.`

**Why:** the backup never holds the master key. Stored credentials in it are sealed with the master key the backup was made with, so without that key a restore brings your data back but not your connections. The file is not encrypted and holds personal data: keep it private.

**Fix it**

- **MCP or CLI:** put the original `GTMOS_MASTER_KEY` in the instance `.env`, then run `gtm restore <file>` again. Use `--force-key-mismatch` only if you accept that every stored credential must be reconnected.
- **A pre-upgrade backup and `KEK provider "undefined"`:** on gtm 0.3.2, a `gtmos-pre-upgrade-<stamp>.dump` is refused with `The backup was sealed with KEK provider "undefined"` even with the right key: that `.meta.json` records no key. Update the CLI (`npm i -g @gtmos/cli@latest`): from 0.3.3 such a backup is restored, and if the key check after the restore fails, your previous database is put back and the apps start again (exit code 3, see the next entry).

**Who can do it:** the person who runs the instance.

> [!NOTE]
> `gtm restore` never writes over the live database. It renames it to `gtmos_before_restore_<stamp>` and keeps it until you drop it yourself.

> [!CHANGED] From 0.3.2
> `gtm backup` and `gtm restore` are new.

### KEY CHECK FAILED after a restore {#restore-key-check-failed}

**Message:** `KEY CHECK FAILED: GTMOS_MASTER_KEY fingerprint <a> does NOT open this database's data keys; ...`

Printed by `gtm restore` once the data is restored. Exit code 3.

**Why:** the master key in the instance `.env` cannot open the stored credentials (connections, OAuth tokens, SSO) of the restored data. What happened depends on the backup:

- Its `.meta.json` records no key (no `.meta.json`, or a pre-upgrade backup of `gtm upgrade` 0.3.2 or earlier): the restore was not kept. The new database was dropped, your previous database is back and the apps were started again. The last line says `The backup could not be read with this instance's master key` and `Your previous 'gtmos' is back as it was.`
- Its `.meta.json` records the key, or you passed `--force-key-mismatch`: the restored data stays, the previous database is kept as `gtmos_before_restore_<stamp>`, and stored credentials cannot be opened. Start the apps yourself.

**Fix it**

- **MCP or CLI:** find the key the backup was made with: the `GTMOS_MASTER_KEY` in the `.env` the backed-up instance ran with (a pre-upgrade backup's `.meta.json` names that copy, `.env.pre-upgrade-<stamp>`, in `envBackup`), or the copy in your secret store. Put it in the instance `.env`, then run `gtm restore <file>` again. If that key is lost, `--force-key-mismatch` keeps the restored data, and every stored credential must be reconnected.

**Who can do it:** the person who runs the instance.

> [!CHANGED] From 0.3.3
> A restore whose key could not be checked first (no key recorded) is put back when this check fails. On 0.3.2 the restored data stays with the apps stopped.

### Rollback refused: an enrichment run is still queued or running {#rollback-refused-enrichment-run}

**Message:** `Rollback to <version> refused: An enrichment run is still queued or running; wait for it to finish (or cancel it) before going back to <version>.`

Printed by `gtm upgrade --rollback-check <version>` and `gtm upgrade --rollback <version> --yes` for a version from 0.2.5 to 0.3.1 (older releases have no list of enrichment runs). Exit code 1. No data is changed. `--rollback-check` changes nothing. `--rollback` refuses before it stops anything when it finds the run at its first check; when the run appears after it stopped api, worker, mcp and console, those services stay stopped, and the message tells you to start them again (`docker compose --env-file .env -f docker-compose.yml up -d`) so the run can finish.

**Why:** since 0.3.2 an enrichment run is stored before it ends, with no end time yet. Releases 0.2.5 to 0.3.1 expect every run to have one, so their list of enrichment runs (the Enrichment page) would fail.

**Fix it**

- **Console:** wait until the run ends on the Enrichment page, then run the check again.
- **Ask your agent:** "Which enrichment run is still running? Read enrichment.list_runs." The agent cannot cancel it.
- **MCP or CLI:** a person (owner or admin) cancels a run that has not started yet with `jobs.cancel` and the job id from `jobs.queue`. A run whose worker stopped never ends on its own until another run of that kind starts: after 20 minutes without progress, run the `UPDATE ... enrichment_run ...` statement the refusal prints (it marks only those runs failed and keeps their results), then the check again.

**Who can do it:** the person who runs the instance.

> [!CHANGED] From 0.3.3
> New. On 0.3.2 the rollback check does not look at enrichment runs: wait until none is `queued` or `running` yourself before you go back to 0.3.1 or 0.3.0.

### GTMOS_MASTER_KEY is required {#master-key-required}

**Message:** `GTMOS_MASTER_KEY is required to wrap/unwrap per-org data keys (envelope encryption) -- refusing an insecure default. This installation has no encryption key set, so it cannot store a key or a sign-in safely.`

Also: `GTMOS_MASTER_KEY must decode (base64) to exactly 32 bytes for AES-256-GCM -- got <n> byte(s)`

**Why:** the instance has no master key, or a malformed one.

**Fix it:** set `GTMOS_MASTER_KEY` in the instance `.env` (generate one with `gtm init secrets`) and restart. Replacing a key that already protects stored credentials means reconnecting them.

**Who can do it:** the person who runs the instance.

### Is not configured, and GTMOS_LIVE=true forbids the fixture fallback {#not-configured-live-mode}

**Message:** `<subject> is not configured, and GTMOS_LIVE=true forbids the fixture fallback (no fake data on a live instance)`

Code `NOT_CONFIGURED`. The `remediation` names the key or connection to add.

**Why:** the instance runs in live mode. A tool with no key fails instead of serving demo data.

**Fix it**

- **Console:** add the key named in the remediation. AI model keys go on Integrations > Agents. The data provider (looot), MCP servers and the messaging add-on go on Integrations > Other. Apps, mailboxes and senders go on Integrations > Apps.
- **Ask your agent:** "Run gtm doctor and list what is MISSING."
- **MCP or CLI:** `gtm doctor --status not_configured`. Each `MISSING` line is followed by the fix.

**Who can do it:** owner or admin adds keys in the console. Env-only keys are set by the person who runs the instance.

### No model provider is configured for this workspace {#no-model-provider-configured}

**Message:** `No model provider is configured for this workspace`

In `gtm doctor`: `STEP ONE  AI model not connected.`

**Why:** no AI model key and no subscription runner. Most AI steps need one.

**Fix it**

- **Console:** Integrations > Agents. Add a key (OpenRouter, Anthropic, OpenAI or Gemini), or turn on "Use a subscription (no API key)".
- **Ask your agent:** "Read model.status and tell me which route each kind of work uses."
- **MCP or CLI:** `model.status`, then `gtm doctor`.

**Who can do it:** owner or admin.

### The model subscription runner is on, but no runner has been seen {#subscription-runner-not-seen}

**Message:** `The model subscription runner is on, but no runner has been seen in the last 60 seconds.`

Also, from "Check it now": ``No runner has been seen in the last minute. Start `gtm runner run` on the computer where the CLI is signed in, then check again.``

**Why:** the subscription runner sends AI work to a vendor CLI on a person's own computer. That computer must run `gtm runner run`.

**Fix it**

- **Console:** Integrations > Agents > Use a subscription (no API key) > "Check it now".
- **Ask your agent:** "Read model.runner.status."
- **MCP or CLI:** on that computer: `gtm runner doctor`, then `gtm runner run`. A person runs `model.runner.verify` to check it.

**Who can do it:** the runner key is created by an owner or admin signed in as a person ("Create a runner key"). It is shown once.

> [!CHANGED] From 0.3.2
> The subscription runner is new. `model.status` says `verified: true` only while a check passed in the last 6 hours and a runner is online.

## MCP, REST and your coding agent {#mcp-rest-and-your-coding-agent}

### The gtmos tools vanished after a restart {#gtmos-tools-vanished-after-restart}

**Message:** `GTM OS is starting or restarting, or its database is not reachable yet.` (MCP, HTTP 503 with `Retry-After`)

**What you see:** after the stack was recreated or restarted, your coding agent lost its GTM OS tools.

**Why:** the MCP server keeps no session. The same key works again as soon as the stack is up.

**Fix it**

- **Ask your agent:** nothing to ask until it reconnects.
- **In Claude Code:** wait until the stack is healthy, type `/mcp`, pick gtmos and reconnect. No restart of Claude Code is needed. If the tools do not come back, restart the coding agent.
- **MCP or CLI:** `gtm doctor` (its Access section checks the key and the MCP server).

**Who can do it:** the person using the coding agent.

> [!NOTE]
> The `/mcp` reconnect is checked for Claude Code. Other clients, such as Codex, may need a restart. See [Known limits](https://ay-automate.github.io/gtmos-releases/help/known-limits.html).

### No valid session or agent token {#no-valid-session-or-agent-token}

**Message:** `No valid session or agent token (send Authorization: Bearer <session-token-or-agent-token>): <reason>`

| Reason | Meaning |
|---|---|
| `no_authorization_header` | No Authorization header was sent. |
| `not_a_bearer_header` | The header is not a Bearer token. |
| `empty_token` | The token is empty: an unset `GTMOS_AGENT_TOKEN` expands to nothing. |
| `token_not_recognised` | Wrong, revoked, rotated or expired. Agent keys default to 90 days. |

**Fix it**

- **Console:** create a new agent key on the developer page (Connect Claude Code / Codex). Copy it at once: it is shown once.
- **In Claude Code:** sign in with OAuth instead of a key: `gtm harness . --oauth --force`, then type `/mcp`, pick gtmos and choose Authenticate.
- **MCP or CLI:** `gtm token create --name <agent> --preset full-gtm-engineer`, set `GTMOS_AGENT_TOKEN`, restart the client. On Windows, `setx` applies only to new terminals.

**Who can do it:** a person creates agent keys. An agent never creates its own.

### Copy it now: it is shown once {#key-shown-once}

**Message:** `Agent key created for "<name>". Copy it now -- it is shown once.`

Also on Integrations: `Keys are stored sealed and never shown again.`

**Why:** agent keys are stored hashed. Provider keys (AI model, data provider, apps) and the single sign-on client secret are stored sealed. Nobody can read them back, not even an owner.

**Fix it:** keep keys in your own password manager. If one is lost, create a new key and revoke the old one (`gtm token revoke <key-id>`, or on the developer page). For a provider key, paste a new one on its card.

**Who can do it:** a person.

### Unknown key "input". Nothing ran. {#unknown-key-input-nothing-ran}

**Message:** `Invalid input for "<operation>": unknown key "input". Nothing ran.`

Code `VALIDATION_FAILED`.

**Why:** REST bodies are flat. `POST /v1/operations/<name>` takes the operation's fields as the JSON body itself. A body wrapped in `{"input": {...}}` sends one unknown key named `input`.

**Fix it**

- **MCP or CLI:** send the fields directly, for example `{"enabled": false}`, not `{"input": {"enabled": false}}`. A GET reads `?input=<JSON object>`. `GET /v1/openapi.json` describes every operation.
- **Ask your agent:** "Describe the operation first with gtm_describe."

**Who can do it:** whoever writes the client.

### Invalid input: unknown key. Nothing ran. {#unknown-key-nothing-ran}

**Message:** `Invalid input for "<operation>": unknown key "<key>". Nothing ran.`

**Why:** every operation refuses input keys it does not know, before anything runs. This protects you from a paid run with a mistyped key.

**Fix it**

- **Ask your agent:** "Read the operation's inputs with gtm_describe, then send only those keys."
- **MCP or CLI:** `gtm_describe {"name": "<operation>"}` (MCP) or the `gtm.describe` operation. Neither runs anything.

**Who can do it:** anyone.

> [!CHANGED] From 0.3.2
> New. In 0.3.1 an unknown key was silently ignored and the operation ran with its defaults.
