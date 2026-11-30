Through-line: An agent proposes, a person decides, and approving is not the same as running.

# Clip 32: Approvals and the human queue

## Transcript

### The gate

Last clip you followed one account through the loop. Now you stand at the gate. An agent or a flow proposes an action, and it waits for a person. Nothing goes out before someone decides.

### The promise

By the end you'll read one approval, know who may decide it, and know what to do when nobody can.

### Why it waits

Orbit proposes a change to your set-up. It would change how your organization runs, so it waits here, and Sophia reads it first. A send waits here too once outreach is live. In a new organization Dry Mode is on, so a send stays a draft until then.

### Proposed, approved, executed

Three words carry the whole flow. Proposed means someone or something asked, and nobody has decided. Approved means a person said yes, but nothing has run yet. Executed means it ran. The console says Waiting for a decision, Approved not run yet, and Done. A proposal nobody decides expires after seven days. Rejected, withdrawn, revoked, expired and failed are the other endings.

### Where the queue lives

In the console, open Approvals. The Waiting tab is your queue. Ready to run holds what's approved but not run. Or ask your agent: "What is waiting for approval, and what is the oldest one". Everything waiting on a person also shows in Operate, Needs a human.

### Read one request

Open one request. The top says in plain words what is asked and by whom. Then your decision: what happens if you approve, what happens if you reject, whether it goes outside the company, and whether it can be undone. Below that is the exact change.

### Read the risk

Open More details for the risk block. The tier says how careful to be. Tier two is outward facing or hard to undo, one record. Bulk, configuration and destructive changes are tier three. Under the default setting they need a named person other than the proposer. Tier four is never for agents. Why this risk level gives the reasons, and the agent's own justification sits next to them.

### Claims check

Outbound content gets a claims check. Each claim reads Backed by proof, Close to proof, or No proof. By default, a claim with no proof stops the proposal before it reaches anyone. If your claims policy routes it to the approver instead, the approver must check every flagged claim before Approve works. A customer you may not name always blocks. The check runs again right before the send.

### Decide

Now decide. Approve records your yes. Reject asks for a reason, and the person who proposed it reads that reason. The proposer can withdraw their own request. Every step lands in the history.

### Run it now

Here is the step people miss. Approving does not run it. The page then shows Next step, with a button, Run it now. Press it and the change is made. If it ran in dev or staging, the receipt says Not applied, because nothing real was sent. If Dry Mode holds it, the Next step panel says Held by a dry switch. Then there is no Run it now button until the hold is lifted. The Dry Mode clip covers that.

### Who can decide

Who can decide? Owners and admins. Anyone else sees, Only an owner or an admin can decide this. Unless your organization chose otherwise, a second person must approve. The proposer, or the person whose agent proposed it, can't approve it or run it. Once it's approved, the approver or any other signed in person can run it.

### Team of one

On a team of one, that default would lock you out. So open Settings, Safety, Who can approve changes, and choose I can approve my own changes, then Save. Signed in as yourself, you can then approve and run what you and your agents propose. Setup asks Just me or A team, if nobody has chosen yet. A key, a flow step or a job can't use this, and Dry Mode, consent and claims still apply.

### Agents never approve

Without the owner's grant, an agent never approves anything, its own proposals included. Ask Orbit, "Approve that request for me". It stops, and names the screen. Turning Dry Mode off or changing who approves stays a person's act, even in solo mode.

### The solo grant

One narrow exception exists. A sole owner, with solo mode on, can give one named agent a time limited right to approve and run small internal changes. It is off until granted. By default it lasts twenty four hours, stops at tier two, and allows no spend. An owner can widen it, carefully. There is no console button for it yet.

### When nobody can approve

What if nobody can approve? The page tells you. If you're the only member, it says so, and offers two ways out. Choose I can approve my own changes, or add a second owner or admin. If you do nothing, the proposal expires after seven days. Then the proposer asks again.

### The objection

You may think a gate slows you down. Alone, on a change you proposed yourself, Approve and run this one does both steps in one click. For an agent's proposals, the Waiting list offers Approve and run selected.

### Recap and close

Run it back. A proposal waits. A person approves. Then someone presses Run it now. Open one approval today and read it top to bottom. Next, Dry Mode and guardrails, which decide how fast you go live.

## Ask your agent

- "What is waiting for approval, and what is the oldest one?"
- "Show me what you left for a person to do." (an agent lists only the items it left itself; the full list is in Operate > Needs a human)
- "Which open asks are mine, and which are overdue?"
- "Approve that request for me." (without a solo grant from the owner it stops and names the screen)
- "Propose this set-up change and tell me the approval id." (a send becomes a draft while Dry Mode is on)

The agent proposes and reports the approval id. Unless the owner has given it a solo grant, it never approves, rejects or runs a request.

Next clip: Dry Mode and guardrails.
