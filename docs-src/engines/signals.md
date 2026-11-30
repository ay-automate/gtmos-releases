---
title: Signals
description: The Signals engine: record and scan buying signals, verify or dispute them in Review, and see why unverified signals do not count in scores.
section: engines
order: 10
nav: Signals
updated: 2026-11-30
---
Signals is the engine that collects buying and risk signals about your accounts (funding, hiring, a new executive, news) and lets a person decide which ones are real. A signal that nobody has verified is held back: under the Strict gate it does not count in scores and no seller or outreach draft sees it. From 0.3.2, Signals is its own engine in the console, first in the Engines list, with its own page and dock.

<!-- release-status:start -->0.3.2 is not released yet. <!-- release-status:end -->Items marked "From 0.3.2" do not exist on 0.3.1. Where the fix is unreleased, this page keeps the 0.3.1 workaround.

## The page

Signals has two tabs.

- **Review** is the queue of unverified signals, with the evidence beside each one. You verify or dispute with the reason typed in place, with keyboard shortcuts.
- **Evidence** groups every signal by account or person and shows its Signal strength.

Both tabs show four numbers: Waiting for review, Oldest waiting, New this week, and Verified share (the share verified among signals of the last 30 days), plus one next step.

Signal strength is how much recent evidence there is for an account or person. It drives alerts and enrolment. It is not the qualification score. When it cannot be read it shows Unknown, never 0. Repeated weak evidence of one kind does not add up: within one signal kind, the contributions are capped at that kind's own weight.

The verification gate and the LinkedIn engagers source are in the dock's Settings.

## What "verified" means

A signal is verified when a person has reviewed it and set its status to supported. Only `signals.verify` does this, and only a person can call it. Agents and service principals are refused. A person can also dispute a signal, and a dispute needs a note.

The verification gate decides what an unverified signal does. It has three modes:

- **Off.** Every signal counts toward scores and reaches sellers as soon as it is recorded. This is how signals worked before the gate. An organization from before the gate that never set it runs Off.
- **Hide from sellers.** Unverified signals still count toward scores, but never reach a seller (lead queue, outreach drafts, routing and alerts, plays, agents) until someone verifies them.
- **Strict.** Only verified signals count toward scores and reach sellers. Unverified signals wait in the review queue. A new organization starts Strict.

Only an owner or admin who is a person can change the mode (`signals.settings.set`). Changing to or from Strict rescores every account.

Verifying a signal that the gate held releases it once: its routing, enrolment, alerts and plays run then, and the account is rescored. A bulk verify of up to 500 signals skips web signals marked low relevance unless you ask to include them. Verifying one signal on its own is always allowed.

## Record a signal

From 0.3.2. Use this when you know something about a company that the scan did not find.

1. **Open Signals and press "Record a signal".**

   Done when: a dialog titled "Record a signal" opens.

2. **Fill the form.**
   - Company: search and pick one.
   - What kind of signal: choose a kind from the list.
   - What happened: one plain sentence, for example "Raised a $20M Series B led by Example Capital".
   - Date it happened: a real date that is not in the future.
   - Source link (optional): a `https://` address.

   Each problem is shown next to its field. A refusal from the server keeps what you typed. Under the form, one line says whether this signal counts toward Hot or Warm before someone verifies it. Under Strict it does not.

   Done when: you press the save button and the dialog says "Recorded. It is unverified."

3. **Verify it.** Press "Open it in Review to verify it", read the evidence, then verify or dispute.

   Done when: the signal leaves the waiting list and shows as verified.

Recording the same signal twice adds nothing: the dialog says it was already recorded and points to the Evidence tab. It uses the same `signals.record` operation as the CLI and MCP.

A status on `signals.record` is a review. A person who records a signal with a status gets the same audited trail as `signals.verify`: review history, verifier and time stamped by the server, and the verification-changed event. `disputed` needs a `reviewNote`. `retracted` is refused, and the error points to `signals.retract_signals`. Agents and service principals can only record signals as unverified.

## The signal date rule

From 0.3.2, every way a signal can enter GTM OS (the Record dialog, the API, webforms, the daily scan, source syncs and inbound mail) uses one rule for `occurredAt` and `observedAt`. A date is refused when it:

- is not a real date,
- is before 1990-01-01, or
- is more than 24 hours in the future.

A booked call's start time is exempt from the future check. A webform timestamp that fails is dropped and the signal counts from the time it was received. A bad date cell in a source sync is one invalid row, not a failed sync. Signals already stored are not changed. Before 0.3.2, `signals.record` dropped an unreadable `occurredAt` without a word.

## Scan for signals

A daily job scans your accounts through web research and other sources, and records what it finds as unverified signals. Defaults:

- **10 accounts per run** (`maxAccounts`, 1 to 500).
- **$1 per-run spend cap** (`perRunCapUsd`, 0 to 1000).
- **7 days freshness** (`freshnessDays`, 0 to 365; 0 turns the window off). An account scanned inside the window is skipped and not paid for again.
- Only accounts marked prospect are targets by default.

From 0.3.2 the scan takes accounts that were never scanned first, then the least recently scanned, so successive runs walk your whole list. It reports "x of N accounts scanned". On 0.3.1 the same 10 accounts repeat when you scan again on the same day.

The settings live in the feature flag `signals.scan`. Set them with `flags.set` as an owner or admin, for example `maxAccounts` and `perRunCapUsd`. To scan now, an owner or admin calls `signals.scan_now` (`maxAccounts` 1 to 500 for that run; the spend cap still applies; naming `accountIds` scans exactly those accounts). Read the result with `signals.scan_status`. While Dry Mode is on, `signals.scan_now` queues nothing and answers with status `dry_mode`.

When the cap is reached the run stops, records it, and the owner gets a notice: "Raise signals.scan.perRunCapUsd or the org looot budget to scan the remaining accounts."

## Who can see unverified signals

From 0.3.2, `signals.feed` and `signals.review_queue` list unverified signals for every caller, agents included, marked as not counting in scores and not visible to sellers. On 0.3.1 an agent or MCP client sees an empty feed under Strict: use the console Review tab.

There is no CLI command to verify, and an MCP agent cannot verify. Verify in the console.

## If something goes wrong

- **The scan says "Web research is not connected, so nothing was scanned".** The scan has no looot key. From 0.3.2, saving the key on the "Looot (company data and enrichment)" card in Integrations > Other is enough and needs no restart. Settings > Connections is retired; the scan message still names it. On 0.3.1, also set `LOOOT_TOKEN` in the instance env file, then recreate the services with `docker compose up -d` so `api`, `worker` and `mcp` read it. A test button that says OK does not prove the scan can run on 0.3.1.
- **The scan ran and booked cost but the feed looks empty.** The new signals are unverified. Open Signals > Review. Under Strict they appear there and nowhere else until verified.
- **Signals are not counting in the score.** Check the gate mode in the dock's Settings. Under Strict only verified signals count.
- **A refusal "signal.occurredAt is in the future" or "is before 1990-01-01".** Give the date the event happened.
- **The same 10 accounts again (0.3.1).** Raise `maxAccounts` in `signals.scan`, or name accounts with `accountIds` in `signals.scan_now`. 0.3.2 fixes this by rotating.
- **A bulk verify skipped some signals.** They are flagged low relevance. Verify them one by one, or include them on purpose.
- **A script gets `VALIDATION_FAILED` "unknown key".** From 0.3.2 operations refuse input keys they do not know. Send the operation's fields directly as the body, with no `input` wrapper, and read the inputs with `gtm_describe`.
