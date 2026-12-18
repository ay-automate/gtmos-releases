# Known limits in 0.3.3

> What GTM OS 0.3.3 does not do yet and what to do about it, plus the 0.3.2 problems that 0.3.3 fixes and their workarounds until you upgrade.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/help/known-limits.html

This page lists what 0.3.3 does not do yet, and what to do about it. Last checked: 18 December 2026, against the 0.3.3 build. 0.3.3 is not released yet, so some items are limits of the build. The second half lists problems of 0.3.2 that 0.3.3 fixes, with the workaround for 0.3.2 until you upgrade. Items are removed when they are fixed.

## Limits that remain in 0.3.3

### Data, sends and spend

1. **Long operations beyond enrichment runs still run inside one 30 second transaction.**
   Enrichment runs over more than two records are background jobs from 0.3.2. From 0.3.3, `enrichment.refresh_stale`, `enrichment.run_steps` and the `job_change_detect` step of `enrich_contacts` over more than 2 records can also run as background jobs, when a worker runs that job kind and the kind is switched on in Settings > Worker ("Enrichment refresh runs", "Enrichment step runs"). Otherwise they run inside the call as before, and agents always run them inside the call. Other operations still do their work inside one call, for example `identity_dq.scan_duplicates`, `identity_dq.quality_report`, `classification.sweep`, `canon.import`, `sync.completeness.run` and `onboarding.launch` (a person's launch step). A large run can hit the limit and fail. The limit is `GTMOS_OPERATION_TX_TIMEOUT_MS`, 30000 by default.
   What to do: run these on small sets, read the result in the run log, and raise the limit only if you run your own instance and understand the load.

2. **Background enrichment refresh and step runs start switched off.**
   They are off for every organization with a stored job policy until an owner or admin switches them on in Settings > Worker. That is every organization created since 0.3.2. Until then those runs work inside the call as before.

3. **Stopping a sequence on a reply needs a reply GTM OS captured.**
   Stopping on a reply applies only to a reply GTM OS captured and matched to the contact. Such a reply stops every sequence the contact is in, on email and LinkedIn alike; a sequence the contact joined after the reply is not stopped. A reply GTM OS does not capture, or cannot match to a contact, stops nothing.

4. **Skipped enrollments are counted, not named.**
   When enrolling people in a sequence skips some of them (for example for no lawful basis on record), the reason shows only in a short notice that disappears, and skipped people are counted by reason, not named.

5. **The merge-field picker lists your own custom fields only.**
   It lists your contact and company custom fields. Fields added by an installed package are not offered there.

6. **An agent's record edits count even when they fail.**
   An agent's record edit under a "Let an agent edit records" permission counts against its record limit even when the edit fails or is still waiting.

7. **Research status is a label.**
   An agent can be allowed to change an account's research status. Nothing in GTM OS reads it to allow or block an action.

8. **The cleanup windows for paid lookup data are fixed.**
   The stored answer of a paid lookup is cleared after 30 days, and cached enrichment fields are deleted 7 days after they expire. Your organization's retention policy, including unlimited, does not change these windows.

9. **A timed-out async lookup can be submitted twice.**
   An async lookup whose submit timed out after the provider had already accepted it can be submitted again under the same key.

10. **Keyword refreshes that differ only in letter case conflict.**
    Refreshing keyword data again on the same day with the same keywords that differ only in letter case (for example after re-casing a tracked keyword) is refused with a conflict instead of reusing the earlier answer. Nothing is charged, the earlier data stays, and it works again the next day (UTC).

11. **Pausing the daily scan: the last write wins.**
    If two people pause or edit the daily scan setting at the same moment, the last write wins.

12. **Touches due today for "me" leave out records nobody owns.**
    The count of touches due today for "me" does not count accounts and contacts nobody owns.

13. **Schema isolation tier: upgrade with `gtm upgrade`.**
    If an organization is on the schema isolation tier, its own database schema gets the new columns from the step that `gtm upgrade` runs after the migrations.
    What to do: upgrade with `gtm upgrade`, not by pulling images and running `gtm up`.

14. **A technology stack refresh does not refill.**
    Refreshing a stale technology stack value looks it up again but does not refill it. The provider answers with technology categories, which GTM OS does not store as technologies since 0.3.2. The old value stays and the refresh notes the attempt; the scheduled refresh then waits before it tries again. The provider may charge for each lookup.

15. **Older stored company answers are not read.**
    A company answer that an earlier paid lookup stored in the provider's older format is not read. A later run that finds it fills nothing from it, and does not look the company up again while that answer stays stored and the provider binding is unchanged. Nothing wrong is filled. Separately, when a stored answer in the current format is refused as a broken record, the reason says the lookup was still paid, also when the run itself paid nothing.

### Connections, security and setup

16. **Unipile v2 is not verified against a live key.**
    The Unipile v1 to v2 mapping has been tested against recorded Unipile answers, not yet against a live v2 key.
    What to do: review the proposed seat changes before you approve them.

17. **LinkedIn post reads do not work through Unipile v2 yet.**

18. **Some 0.3.3 paths are tested, not live.**
    The Attio deal amount from a custom currency field, the "Accept the LinkedIn risk" control on the Messaging add-on card and on Outreach sending lanes, and a mixed email and LinkedIn sequence are covered by tests and fixtures, not live with a real Attio or Unipile account. The "Accept the LinkedIn risk" control is one shared control. Tests render it in Settings > Safety and on the Messaging add-on card. No test renders the Outreach > Sending lanes panel with it, and the release check had no LinkedIn lane to check it live there.

19. **An owner can confirm their own passkey.**
    An owner can confirm their own passkey from a second session. That is a second look, not an assurance.
    What to do: when the workspace has another owner, let that owner confirm it.

20. **The session token of `gtm login --instance` acts as you.**
    The session token that `gtm login --instance` prints is still equivalent to the person.
    What to do: give agents an agent key, not this token.

21. **Settings > Updates still has "Update now".**
    It asks the updater to install a version. The new banner has no upgrade button, but this page and its install flow are unchanged.
    What to do: upgrade from the command line, CLI first, as in [Upgrade and roll back](https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html).

22. **The Setup list does not show the LinkedIn risk yet.**
    It lists the LinkedIn sender as an optional part; the risk state shows on the Unipile card and the Outreach lanes. Email drafts never need it.

23. **The scoring card on Setup can be locked.**
    It is locked, with the reason, for a model with more than 60 signals when an alternative group has signals both in the first 60 and after them.

### Wording and layout

24. **Two descriptions agents read are behind the product.**
    The description agents read for `onboarding.first_win` says the path starts at a connected data source. The first milestones are a connected and tested AI model and a ready instance; the milestone list itself is right. Asking to re-draft a card that is waiting for approval says to edit the card, but a waiting card cannot be edited: decide it in Approvals first.

25. **Who accepts the LinkedIn risk.**
    The description agents read for the LinkedIn seats operation, the bundled messaging add-on skill and the bundled LinkedIn outreach skill say that an owner accepts the LinkedIn risk; an owner or an admin can accept it.

26. **Some names still show.**
    The detail of an action on the Actions page still shows its technical operation name (for example `outreach.draft_message`) in the Operation row and the audit line. The Members page calls the workspace name field "Organization name", where the rest of the console says workspace.

27. **Layout on narrow or wide screens.**
    On a 1280 px wide screen the Agents table scrolls sideways. Below 1280 px, the engine side panel opened as a sheet can show two scroll areas, one inside the other, when its LinkedIn section is open. On tablet and phone screens, some buttons and checkboxes on the Signal scan card are smaller than the recommended touch target. On a wide screen with the engine side panel open, the Plays table gives the Steps column more room than the play names.

28. **The Setup page has no main landmark.**
    On the Setup page, "Skip to main content" has no target yet. Engine pages and pages built on the page shell have one.

### Carried over from 0.3.2

29. **MCP reconnect after a restart is verified on Claude Code only.**
    When the stack is recreated, the MCP server keeps no session, so the same key works again once the stack is healthy. In Claude Code, type `/mcp`, pick gtmos and reconnect. In other clients this has not been checked.
    What to do: wait for the stack to be healthy, then reconnect. If the tools do not return, restart the coding agent. A 401 after a restart means the key was rotated or revoked.

30. **arm64 on real hardware is not confirmed.**
    The images are built for linux/amd64 and linux/arm64. The emulation proof was done on the mcp image. See [Images and architectures](https://ay-automate.github.io/gtmos-releases/operate/images-and-architectures.html).
    What to do: on an arm64 host, run the checks on that page and report what you see.

31. **Draft quality is a best-effort check.**
    It misses rephrasings, other languages and facts that are simply wrong. Each send still waits for approval under your approval policy.

32. **A long draft body blocks the send.**
    A first message body over 200 words is refused when its send is proposed. A body of 121 to 200 words only gets a warning. See [Outreach draft quality](https://ay-automate.github.io/gtmos-releases/engines/outreach-draft-quality.html).
    What to do: keep a first message to 120 words or fewer.

33. **Bulk verify skips low-relevance signals without saying so.**
    Verifying several signals at once in Signals > Review skips web signals flagged low relevance, and the result does not count them as skipped for that reason.
    What to do: verify low-relevance signals one at a time.

34. **The first-sync preview has no console page.**
    `crm.sync_preview`, which shows what the first CRM sync will do, is available over MCP and the REST API only.
    What to do: ask your coding agent to run it before the first sync.

35. **Companies created from mailbox correspondents are prospects.**
    A company created from the people you email is marked prospect, so Qualification scores it until a person marks it other.
    What to do: review new companies from your mailbox and mark the ones you do not sell to as other.

36. **Some text still says "Score engine".**
    The console and the guides say Qualification. A few operation descriptions (for example `score.kpis`) and the Score app label still say Score. The engine key and the `score.*` names do not change.

37. **The console worker buttons need the supervisor.**
    The Start and Stop buttons in Settings > Worker work only when the install runs the worker supervisor (`GTMOS_WORKER_SUPERVISOR=1`). On a usual Docker install the page says the console cannot start or stop the worker.
    What to do: run `gtm worker start`, or the worker service of your install (`gtm up` starts it).

38. **The subscription runner has honest limits.**
    One computer's CLI login, the vendor's rate limits and terms, text only, refused under a residency or zero-retention rule. See [Subscription runner](https://ay-automate.github.io/gtmos-releases/operate/subscription-runner.html).

39. **A model step timeout does not cancel the HTTP request.**
    When a model step times out, the late call is refused at the model so it cannot spend, but the HTTP request to the provider runs until its own deadline.

## Problems of 0.3.2 that 0.3.3 fixes

If you run 0.3.2, these still apply to you until you upgrade.

1. **Restoring the backup that `gtm upgrade` took is refused with `--yes`.**
   On 0.3.2 the backup that `gtm upgrade` takes before it starts (`backups/gtmos-pre-upgrade-<stamp>.dump`) is written without the master key details in its `.meta.json`. `gtm restore <file> --yes` reads that as a key mismatch and stops with exit code 3. The refusal changes nothing, and backups you take yourself with `gtm backup` are not affected. From 0.3.3 `gtm upgrade` records which master key its pre-upgrade backup needs, and restoring that backup with the right key is no longer refused.
   Workaround on 0.3.2: restore that file without `--yes`. Run `gtm restore backups/gtmos-pre-upgrade-<stamp>.dump` and type the database name when asked. Before the prompt you see a warning that the backup was sealed with KEK provider "undefined": it comes from this limit. Keep the original `GTMOS_MASTER_KEY` in `.env`, as for any restore.

2. **A restore with no readable `.meta.json` keeps the restored data after a failed key check.**
   On 0.3.2, when the `.meta.json` next to a backup is missing or cannot be read, `gtm restore` warns and goes on, also with `--yes`. If the master key in `.env` then does not open the restored data, it exits with code 3 and the restored data stays in place: your previous database is kept as `gtmos_before_restore_<stamp>`, but it is not put back for you. From 0.3.3 a restore whose key check fails is not kept: your previous database is put back and the apps start again. See [KEY CHECK FAILED after a restore](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#restore-key-check-failed).
   Workaround on 0.3.2: restore such a backup without `--yes`, and confirm only when you are sure `GTMOS_MASTER_KEY` in `.env` is the key the backed-up instance used. Keep each backup's `.meta.json` with it when you copy it.

3. **Rolling back while an enrichment run is unfinished breaks the run list on the older release.**
   0.3.2 stores an enrichment run that is queued or running without a finish time. 0.3.1 and 0.3.0 cannot read such a run, so after a rollback to one of them their enrichment run listing fails, and on 0.3.2 the rollback check does not warn. From 0.3.3, `gtm upgrade --rollback-check` and `--rollback` refuse to go back to 0.2.5 to 0.3.1 while an enrichment run is queued or running, and print how to close a run whose worker stopped. See [Rollback refused](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#rollback-refused-enrichment-run).
   Workaround on 0.3.2: before you roll back, read the runs with `enrichment.list_runs` and wait until no run is `queued` or `running`. A run whose worker stopped can stay `queued` or `running` until the next run of that record type starts, which first marks it failed. So if a run's `updatedAt` is more than 20 minutes old, start a new run of that record type with the worker running, wait for it to finish, read the list again, then roll back.

4. **The owner password is kept in `.env`.**
   On 0.3.2, `gtm setup` writes the owner password (and a team's approver password) into the instance `.env` as `GTMOS_OWNER_PASSWORD` (and `GTMOS_APPROVER_PASSWORD`). From CLI 0.3.3 `gtm setup` keeps it in the OS keychain, or in a sealed private file where there is none, and `gtm up`, `gtm upgrade` and `gtm doctor` move an installed instance's password out of `.env`. To sign in to the console, run `gtm login --instance <dir> --as owner --reveal` at a terminal.
   Workaround on 0.3.2: keep `.env` private and out of git.

5. **A re-index can spend while Dry Mode is on.**
   On 0.3.2, embeddings and search indexing are outside the Dry Mode hold. From 0.3.3 Dry Mode also holds search reindexing, so no embedding spend happens while it is on. Settings > Search index shows what is held. After you turn Dry Mode off, run the reindex yourself ("Reindex now") to do the held work. Definition changes in dev or staging no longer queue organization-wide reindex jobs.

6. **A workspace set up before 0.3.2 keeps its old headcount binding.**
   An organization that applied the blueprint before 0.3.2 keeps the older headcount lookup. From 0.3.3, `gtm blueprint refresh-check` says whether the lookup is current, an older shipped version, customized or absent, and `gtm blueprint refresh-propose` proposes the shipped version for a person to approve, sign and promote. Settings > Definitions shows "Older shipped version" with a "Propose update" button. A lookup that was changed by hand is never overwritten.
   Workaround on 0.3.2: re-apply the blueprint.

7. **Nothing in the console says to update the CLI first.**
   From 0.3.3, when a newer release exists, owners and admins see one console banner that names the version and the commands in order (`npm i -g @gtmos/cli@latest`, `gtm backup`, `gtm upgrade --to <version>`), and a restart checklist shows once after an upgrade.
   Workaround on 0.3.2: update the CLI first on your own, as in [Upgrade and roll back](https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html).

8. **The unknown-key error does not mention the flat body.**
   On 0.3.2, when you call the REST API with the fields wrapped in `{"input": ...}`, the error names the key `input` and does not say that the body must be flat. From 0.3.3 it says that REST bodies are flat.
   Workaround on 0.3.2: send the operation's fields directly as the JSON body, with no `input` wrapper.

9. **Some messages still name the old Connections page.**
   On 0.3.2 a few product messages still say "Settings > Connections" or "Integrations > Connections", for example when the signal scan has no data provider. From 0.3.3 they point to Integrations.
   Workaround on 0.3.2: read those messages as Integrations: AI models are on the Agents tab, and the data provider key and MCP servers are on the Other tab.

## If something goes wrong

- **Your problem is not listed.** Check Known limits on the [0.3.3 release page](https://ay-automate.github.io/gtmos-releases/release-0.3.3.html), then open an issue at https://github.com/ay-automate/gtmos-releases/issues with the message you saw and the version from `gtm upgrade --check`.
- **A call returns `VALIDATION_FAILED` "unknown key".** Your script sends a key the operation does not have. Drop it. Send the fields directly as the JSON body, with no `input` wrapper.
- **A long operation fails with a timeout.** See item 1 above. Run it on a smaller set.
