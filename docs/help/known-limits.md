# Known limits in 0.3.2

> What GTM OS 0.3.2 does not do yet and what to do about it, plus the 0.3.1 problems that 0.3.2 fixes and their workarounds until you upgrade.
> Written for GTM OS 0.3.2. Updated 2026-11-30. Web page: https://ay-automate.github.io/gtmos-releases/help/known-limits.html

This page lists what 0.3.2 does not do yet, and what to do about it. Last checked: 30 November 2026, against the current build. The second half lists problems of 0.3.1 that 0.3.2 fixes, with the workaround for 0.3.1 until you upgrade. Items are removed when they are fixed.

## Limits that remain in 0.3.2

1. **Long operations beyond enrichment still run inside one 30 second transaction.**
   Enrichment runs over more than two records are background jobs from 0.3.2. Other operations that do their work inside one call are not. Examples: `enrichment.refresh_stale`, `enrichment.run_steps`, the `job_change_detect` step of `enrich_contacts`, `identity_dq.scan_duplicates`, `identity_dq.quality_report`, `classification.sweep`, `canon.import`, `sync.completeness.run`, and `onboarding.launch` (a person's launch step). A large run can hit the limit and fail. The limit is `GTMOS_OPERATION_TX_TIMEOUT_MS`, 30000 by default.
   What to do: run these on small sets, read the result in the run log, and raise the limit only if you run your own instance and understand the load.

2. **MCP reconnect after a restart is verified on Claude Code only.**
   When the stack is recreated, the MCP server keeps no session, so the same key works again once the stack is healthy. In Claude Code, type `/mcp`, pick gtmos and reconnect. In other clients this has not been checked.
   What to do: wait for the stack to be healthy, then reconnect. If the tools do not return, restart the coding agent. A 401 after a restart means the key was rotated or revoked.

3. **arm64 on real hardware is not confirmed.**
   The images are built for linux/amd64 and linux/arm64. The emulation proof was done on the mcp image. See [Images and architectures](https://ay-automate.github.io/gtmos-releases/operate/images-and-architectures.html).
   What to do: on an arm64 host, run the checks on that page and report what you see.

4. **Existing organizations keep their old headcount binding.**
   The new rule that skips an account without a LinkedIn company URL is part of the blueprint. An organization that applied the blueprint earlier keeps the old binding.
   What to do: re-apply the blueprint.

5. **Signal strength can move.**
   Repeated evidence of one kind is capped. An account that sat near the enrol (50) or alert (60) threshold on repeated evidence may no longer cross it.

6. **Scores move once after the update.**
   Signals age from the event date and the first rescan re-scores every scored account. Accounts with old events recorded recently may drop.

7. **Draft quality is a best-effort check.**
   It misses rephrasings, other languages and facts that are simply wrong. Every send still needs a person.

8. **The subscription runner has honest limits.**
   One computer's CLI login, the vendor's rate limits and terms, text only, refused under a residency or zero-retention rule. See [Subscription runner](https://ay-automate.github.io/gtmos-releases/operate/subscription-runner.html).

9. **Some text still says "Score engine".**
    The console and the guides say Qualification. A few operation descriptions and the Score app label still say Score. The engine key and the `score.*` names do not change.

10. **Not in 0.3.2.**
    The owner password out of `.env`, the re-index spend under Dry Mode, other messaging channels, and a console banner that says to update the CLI first. Upgrade the CLI first on your own, as in [Upgrade and rollback](https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html).

11. **Not live-verified.**
    Everything was tested against fake providers and automated tests. Not checked against real accounts or in a browser: visual checks of the new console pages, browser walks of the new pages, live Search Console and a live page crawl, the subscription runner against a real vendor CLI, a live Slack post from an agent, and a 24 hour soak.

12. **A long draft body blocks the send.**
    A first message body over 200 words is refused when its send is proposed. A body of 121 to 200 words only gets a warning. See [Outreach draft quality](https://ay-automate.github.io/gtmos-releases/engines/outreach-draft-quality.html).
    What to do: keep a first message to 120 words or fewer.

13. **Bulk verify skips low-relevance signals without saying so.**
    Verifying several signals at once in Signals > Review skips web signals flagged low relevance, and the result does not count them as skipped for that reason.
    What to do: verify low-relevance signals one at a time.

14. **The first-sync preview has no console page.**
    `crm.sync_preview`, which shows what the first CRM sync will do, is available over MCP and the REST API only.
    What to do: ask your coding agent to run it before the first sync.

15. **Companies created from mailbox correspondents are prospects.**
    A company created from the people you email is marked prospect, so Qualification scores it until a person marks it other.
    What to do: review new companies from your mailbox and mark the ones you do not sell to as other.

16. **The unknown-key error does not mention the flat body.**
    In 0.3.2 an operation refuses an input key it does not know, with `VALIDATION_FAILED` and "Nothing ran". When you call the REST API with the fields wrapped in `{"input": ...}`, the error names the key `input` and does not say that the body must be flat.
    What to do: send the operation's fields directly as the JSON body, with no `input` wrapper.

17. **Some messages still name the old Connections page.**
    In 0.3.2 a few product messages still say "Settings > Connections" or "Integrations > Connections", for example when the signal scan has no data provider. That page is now Integrations: AI models are on the Agents tab, and the data provider key and MCP servers are on the Other tab.
    What to do: read those messages as Integrations.

18. **A model step that times out is not cancelled on the network.**
    In 0.3.2, when a model step times out, a late answer is refused so it cannot spend, but the HTTP request to the provider is not cancelled.
    What to do: nothing. The late answer cannot spend.

19. **The console worker buttons need the supervisor.**
    In 0.3.2 the Start and Stop buttons in Settings > Worker work only when the install runs the worker supervisor (`GTMOS_WORKER_SUPERVISOR=1`). On a usual Docker install the page says the console cannot start or stop the worker.
    What to do: run `gtm worker start`, or the worker service of your install (`gtm up` starts it).

20. **Restoring the backup that `gtm upgrade` took is refused with `--yes`.**
    In 0.3.2 the backup that `gtm upgrade` takes before it starts (`backups/gtmos-pre-upgrade-<stamp>.dump`) is written without the master key details in its `.meta.json`. `gtm restore <file> --yes` reads that as a key mismatch and stops with exit code 3, on every 0.3.2 instance. The refusal changes nothing: your live database is as it was. Backups you take yourself with `gtm backup` are not affected. From 0.3.3 this is fixed.
    What to do: restore that file without `--yes`. Run `gtm restore backups/gtmos-pre-upgrade-<stamp>.dump` and type the database name when asked. Before the prompt you see a warning that the backup was sealed with KEK provider "undefined": it comes from this limit. Keep the original `GTMOS_MASTER_KEY` in `.env`, as for any restore.

21. **Rolling back while an enrichment run is unfinished breaks the run list on the older release.**
    In 0.3.2 an enrichment run that is queued or running is stored without a finish time. 0.3.1 and 0.3.0 cannot read such a run, so after `gtm upgrade --rollback 0.3.1` (or `0.3.0`) their enrichment run listing fails. `gtm upgrade --rollback-check` does not warn about this on 0.3.2. From 0.3.3 this is fixed.
    What to do: before you roll back, read the runs with `enrichment.list_runs` and wait until no run is `queued` or `running`. A run whose worker stopped can stay `queued` or `running` until the next run of that record type starts, which first marks it failed. So if a run's `updatedAt` is more than 20 minutes old, start a new run of that record type with the worker running, wait for it to finish, read the list again, then roll back. If you already rolled back and the enrichment run listing fails, open an issue at https://github.com/ay-automate/gtmos-releases/issues with the message you see and the output of `gtm upgrade --check`.

22. **`gtm restore --yes` does not stop for a backup without a readable `.meta.json`.**
    In 0.3.2, when the `.meta.json` file next to a backup is missing or cannot be read, `gtm restore` cannot compare master keys. It shows a warning and goes on, also with `--yes`. If the master key in `.env` then does not open the restored data, it exits with code 3 and the restored data stays in place: your previous database is kept as `gtmos_before_restore_<stamp>`, but it is not put back for you. From 0.3.3, `gtm restore` puts your previous database back in that case.
    What to do: restore such a backup without `--yes`. Read the warning, and confirm only when you are sure `GTMOS_MASTER_KEY` in `.env` is the key the backed-up instance used. Keep each backup's `.meta.json` with it when you copy it. If the key check fails after such a restore, open an issue at https://github.com/ay-automate/gtmos-releases/issues with the message you see and the output of `gtm upgrade --check`.

## Problems of 0.3.1 that 0.3.2 fixes

If you run 0.3.1, these still apply to you until you upgrade.

1. **A key saved in the console is not used by the signal scan or the capability broker.**
   The test button said OK, while a quote or a scan said not connected. Workaround on 0.3.1: put `LOOOT_TOKEN` in the instance env file as well as saving the console connection, then recreate the services (`docker compose up -d`) so `api`, `worker` and `mcp` read it. From 0.3.2 a console key alone is enough and needs no restart. The connection test says which key a real call uses, and the instance readiness check lists where each credential comes from.

2. **Dry Mode messages named the wrong switch.**
   On 0.3.1 many console and approval messages say "Dry Mode is on" even when only the engine's own mode holds the action. Organization Dry Mode off does not make engines live. Check Settings > Safety > Engines. See [Dry Mode and approvals](https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html).

3. **An agent key could not read tools it was granted.**
   For example the HubSpot pipeline stages were refused with `agent_denied_tool` and the text `its app is in the category "<category>"`. Workaround on 0.3.1: an owner or admin, signed in as a person, calls `integrations.tool_policy.set` for that tool with `allowAgents: true`, which a different person approves. The console cannot do this: its tool editor sets only the effect class and on or off. From 0.3.2 a key that holds an app's grant can read that app's read-only tools. Egress, search, scrape, model, enrichment and people-data categories stay denied.

4. **Scanned signals did not show in the feed.**
   A scan creates unverified signals. Under Strict they are held until a person verifies them on Signals > Review. On 0.3.1 an agent or MCP client sees an empty feed, so use the console. From 0.3.2 the feed and review queue list them for every caller.

5. **The scan repeated the same 10 accounts.**
   On 0.3.1 the same 10 repeat when you scan again on the same day. Workaround: name accounts with `accountIds` in `signals.scan_now`, or raise `maxAccounts` in the `signals.scan` flag. From 0.3.2 the scan rotates through your whole list.

6. **Bulk enrichment timed out and lost the run.**
   On 0.3.1 the whole run happens inside one 30 second transaction, `limit` was ignored, and a timeout could book cost without recording the run. An unknown input key was silently ignored, so a typo ran a paid call. Workaround on 0.3.1: enrich a handful, check the run log, never probe an operation with guessed keys, and read inputs with `gtm_describe`. From 0.3.2 runs over more than two records are background jobs, `limit` works, and unknown keys are refused with `VALIDATION_FAILED` and nothing runs.

7. **The first-win checklist stayed unticked.**
   On 0.3.1 an item completed through Integrations, or before the checklist existed, could stay unticked. From 0.3.2 the data-source item and most others tick from the current state.

8. **"No data source has been connected yet" while a CRM is live.**
   On 0.3.1 this appeared when the CRM was connected through Integrations > Apps. Check Integrations > Apps and run Sync now. From 0.3.2 these count as connected.

9. **A signal with an unreadable date lost its date.**
   On 0.3.1 `signals.record` dropped an `occurredAt` it could not read, without a word, and the signal aged from its observed time instead of the event date. Workaround on 0.3.1: always send a real ISO date. From 0.3.2 an unreadable date, a date before 1990-01-01 or a date more than 24 hours ahead is refused with `VALIDATION_FAILED`.

## If something goes wrong

- **Your problem is not listed.** Check Known limits on the [0.3.2 release page](https://ay-automate.github.io/gtmos-releases/release-0.3.2.html), then open an issue at https://github.com/ay-automate/gtmos-releases/issues with the message you saw and the version from `gtm upgrade --check`.
- **A call returns `VALIDATION_FAILED` "unknown key" after the upgrade.** Your script sends a key the operation does not have. Drop it. Send the fields directly as the JSON body, with no `input` wrapper.
- **A long operation fails with a timeout.** See item 1 above. Run it on a smaller set.
