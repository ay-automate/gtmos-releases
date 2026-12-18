# Dry Mode and approvals

> The three Dry Mode switches and who can flip each one, who approves changes on a team or alone, the Approver seat, and passkeys for sensitive grants.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html

GTM OS holds anything that leaves your organization behind switches that only people can loosen, and it needs a person to approve each change. There are three Dry Mode switches (the organization switch, one per engine, and the AI hold), and one approval setting that says whether a second person must approve. This page lists each switch, where it lives, who can flip it and what you see when it holds something.

From 0.3.2 every held message names the engine, the exact switch and where to change it. On 0.3.1 some messages named the wrong switch: if a message says Dry Mode is on but the organization switch is off, look at the engine switch.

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

### Search reindexing under Dry Mode {#reindex-under-dry-mode}

From 0.3.3, organization Dry Mode also holds search reindexing, so no embedding provider is called and no embedding spend happens while it is on. Settings > Search index shows what is held. "Reindex now" pressed while Dry Mode is on is held too. Turning Dry Mode off spends nothing by itself: an owner or admin then presses "Reindex now" in Settings > Search index (`search.reindex_now`) to do the held work, and the spend happens then. A definition change in dev or staging no longer queues organization-wide reindex jobs.

> [!CHANGED] From 0.3.3
> On 0.3.2 embeddings and search indexing are outside the Dry Mode hold, so a reindex can spend while Dry Mode is on.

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

Approving a change does not run it. An approved message or Slack post goes out when someone runs it, with the "Run it now" button. Under "A second person must approve", a different owner or admin approves, and the approver or any other member runs the change, never its proposer. Under "I can approve my own changes", an owner or admin signed in as themselves approves and runs their own changes and their own agents' changes. Who approves is unchanged from 0.3.2; from 0.3.3 the console and the help say it exactly.

When only one person in the organization is an owner or admin and "A second person must approve" is set, Approvals, Needs a human and each approval show a notice: "Only one person here can approve changes, and a second person must approve each one, so that person's own changes and their agents' changes cannot be approved. Invite a second owner or admin, or turn on "I can approve my own changes" in Settings > Safety." Its "Open the setting" link opens the setting. `gtm member add` adds a member by default; add `--role admin` for someone who can approve.

### The Approver seat {#approver-seat}

From 0.3.3 an organization can give a seat to the person whose name is on outbound messages and who decides whether a waiting message goes out.

- **Give the seat.** In Settings > Members, invite someone with the role "approver", or change a member's role to it. Only the console does this: `gtm member add` takes `member` or `admin`.
- **Where an approver works.** Review shows the waiting messages one at a time: "Approve" (A), "Edit" (E) to change the text, then "Save and approve", "Reject" (R) with a reason the sender sees, and "Skip" (S or the right arrow). "Your decisions" lists their own past decisions. Any other page says it is not part of the seat.
- **What an approver cannot do.** An approver decides waiting messages and nothing else: no sending, running, undoing, settings, members, keys or record search. They never approve a message they proposed. The seat works only for a person signed in as themselves, never an agent, an API key or a connected app.
- **Dry Mode.** While Dry Mode is on, approving records the decision and sends nothing. An approved message is sent only when someone runs it.

### Let an agent edit records {#let-an-agent-edit-records}

From 0.3.3 an owner or admin can give one agent a standing yes for edits to accounts and contacts, in Settings > Safety, on the card "Let an agent edit records". Edits inside the limits apply at once and nobody is asked; anything else still waits for approval.

- Pick the "Agent", the "Records it may edit" (accounts, contacts or both), the fields, and whether it edits one record at a time or several in one call.
- Set the limits: "Records per call (at most 25)", "Records in total (at most 500)" and "Days it lasts (at most 7)", with an optional label that Approvals shows. Then press "Grant permission".
- Picking a custom field shows a warning, because it can change later message text and what a play picks. The permission never approves a send: sends follow your approval policy.
- It never covers names, emails, consent, owner, deals, deletes or sending. Identity fields, links, creating, archiving, restoring and importing records still wait for a person.
- "Current permissions" lists each grant with its usage and a "Revoke" button. After a revoke the agent's next edit waits for a person; edits already applied stay.
- Approvals names the grant: "Approved by the envelope <label>, granted by <person>".

Permissions granted before 0.3.3 cover no record edit. An edit under the permission counts against its record limit even when it fails or is still waiting.

## Passkeys for sensitive grants {#passkeys}

From 0.3.3, Settings > Security has a "Passkeys" card next to the authenticator app. A passkey is the only factor that can unlock grant scopes wider than the minimum, and only once an owner confirms it from a different session. An authenticator code stays limited to the minimum. Passkeys are opt-in: they are never asked at sign-in and change nothing about how anyone signs in.

1. **Ask for the link.** An owner or admin presses "Email me a link". The link works once and expires in 2 minutes: open it in the same browser, signed in.

   Done when: the card offers "Add a passkey".

2. **Add the passkey.** Give it a name if you like and press "Add a passkey". Your device checks you (PIN, fingerprint or face). A person can hold up to 10 passkeys.

   Done when: the passkey is listed. It says "Not yet confirmed by an owner: it can only authorize the minimum."

3. **Wait out the cooling period.** A new passkey cannot authorize any sensitive grant for 72 hours by default (`GTMOS_STEPUP_COOLING_HOURS` on the instance). The owners and admins of the workspace are emailed.

   Done when: the cooling period has ended.

4. **Have an owner confirm it from a different session.** The owner presses "Confirm as owner from this session". An owner can confirm their own passkey from a second session, but that is only a second look: when the workspace has another owner, let that owner confirm it.

   Done when: the passkey says "Confirmed by an owner."

To remove a passkey, press "Remove", then "Email me a link", then "Remove with a passkey and the link". With a lost device, "Request removal with the link alone" completes after the cooling period, and the passkey can cancel it ("Cancel the removal with this passkey").

Passkeys need an email transport, and the console served over https (or from localhost) at the address in `PUBLIC_CONSOLE_URL`.

### Agents never approve

An agent proposes and a person approves. Under both settings agents do not approve or run anything on their own. The one exception is a grant that the sole owner, signed in as a person, gives to one named agent (`approval.solo_grant.*`). Creating, widening, listing and revoking a grant are always a person's act, and a grant can be revoked at once. A default grant lasts 24 hours, allows 25 approvals, reaches risk tier T2 at most and has a spend cap of 0. Wider opt-ins exist (signing some definition kinds, approving promotions, reaching production, and a "broad" grant up to T3). They are separate choices the owner makes, and the audit view shows each use. Policy, safety, access and money settings stay with people.

## If something goes wrong

- **A message says "Held by organization-wide Dry Mode" and you turned it off.** Read the message again: it may be an engine switch. Run `policy.dry_status` or open Settings > Safety > Engines.
- **Organization Dry Mode is off but nothing goes out.** The engine is still dry. Set it live in Settings > Safety > Engines.
- **An agent turned Dry Mode on and cannot turn it off.** That is by design. Turn it off yourself, or approve the agent's proposal.
- **"Only an owner or admin signed in as a person can change who approves changes."** You called it with an agent key, API key or automation. Use the console, or the CLI signed in as yourself.
- **A model call "did not use the model".** The AI hold is on. Release it in Settings > Safety, or turn Dry Mode off.
- **You are the only person and cannot approve.** Choose "I can approve my own changes".
