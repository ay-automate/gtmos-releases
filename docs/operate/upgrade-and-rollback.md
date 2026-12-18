# Upgrade and roll back

> Move an instance to a new GTM OS version: update the CLI first, rehearse, upgrade with --yes, and roll back by swapping images if it fails.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html

To move a GTM OS instance to 0.3.3, update the CLI first, take a backup with `gtm backup`, then run `gtm upgrade`. The updater takes and checks a database backup of its own before it changes anything, and a failed upgrade goes back by swapping the images. This page covers moving from 0.3.2 to 0.3.3. 0.3.3 is not released yet: the commands below name it so you can rehearse, but do not run the real upgrade until the release date is announced. From an older release, `gtm upgrade --check` shows the path the signed release list plans, and every hop is a full guarded upgrade; read "Before you upgrade" on the release page of each release you skip.

An upgrade never removes or rewrites your data. 0.3.3 has 10 migrations, all additive: nullable or defaulted columns, one table for passkeys, one index, two widened checks that accept new values, and a trigger that writes the safety settings for new organizations. No existing row is changed or deleted, and nothing is backfilled. The updater refuses any release whose migrations would drop, rename, retype, delete or overwrite data, and there is no override.

## Before you start

- Run every command from your instance folder (the one `gtm setup` or `gtm up` created), or add `--dir <path>`.
- The automatic backup is a database dump only. It does not copy your Docker volume and it does not copy your env file. If you want a volume copy, take it yourself.
- Keep the env file (`.env`) out of git. It holds `GTMOS_MASTER_KEY` and other secrets. A backup does not contain the master key, so store the key in your own password manager, apart from the backups.
- Read the Upgrade part of the [0.3.3 release page](https://ay-automate.github.io/gtmos-releases/release-0.3.3.html). Plan the upgrade for a quiet time if you have a lot of paid lookup history: one new index, on stored paid lookup results, is built without CONCURRENTLY, so writes to that table wait while it builds.
- If an organization is on the schema isolation tier, upgrade with `gtm upgrade`, not by pulling images and running `gtm up`. Its own database schema gets the new columns, checks and index from a step that only `gtm upgrade` runs, after the migrations.
- From CLI 0.3.3 the owner password is no longer kept in `.env`. `gtm upgrade` (any run except `--dry-run`), `gtm up` and `gtm doctor` move it into the OS keychain, or a sealed private file where there is none. See [The owner password after the upgrade](#owner-password).

## Upgrade

1. **Update the CLI first.**

   ```bash
   npm i -g @gtmos/cli@latest
   ```

   The CLI writes the compose file your instance runs with, so it must be at least as new as the release you move to. If it is too old, `gtm upgrade` stops before it changes anything and prints the exact line, for example `first run: npm i -g @gtmos/cli@<version>`.

   Done when: `gtm --version` prints a version that is at least as new as the release you want.

2. **Check what is available.** This changes nothing.

   ```bash
   gtm upgrade --check
   ```

   Done when: it shows the version your instance runs and the releases the signed list offers.

3. **Take your own backup.** Optional, but cheap. See [Backup and restore](https://ay-automate.github.io/gtmos-releases/operate/backup-and-restore.html).

   ```bash
   gtm backup
   ```

   Done when: it prints the path of a `.dump` file in the `backups` folder of your instance and exits with code 0.

4. **Rehearse.** This prints every command the upgrade would run and changes nothing.

   ```bash
   gtm upgrade --to 0.3.3 --dry-run
   ```

   Done when: it prints a plan with no refusal.

5. **Upgrade.** `--yes` is required, because the upgrade migrates your live database.

   ```bash
   gtm upgrade --to 0.3.3 --yes
   ```

   Without `--yes` it prints the plan and stops: "Re-run with --yes, or --dry-run to preview."

   Done when: it prints `UPGRADE OK: 0.3.2 -> 0.3.3` with the path of the verified backup it kept, and `gtm upgrade --check` shows 0.3.3.

6. **Work through the restart checklist.** From 0.3.3 `gtm upgrade` ends with it, and the console shows it once ("GTM OS is now 0.3.3. Check each service:"):

   1. API: `gtm upgrade` restarted it; confirm `GET /health` reports the new version.
   2. Worker: confirm it runs the new version (`gtm worker status`); jobs resume by themselves.
   3. Console: reload the browser tab (hard refresh if the old page stays).
   4. MCP: reconnect the MCP server in your agent client; you do not need to restart the agent itself.
   5. Run `gtm doctor` and check that every line passes.

   Done when: every item passes.

7. **Refresh your projects.** In each project folder, run `gtm init --refresh` for the new skills and guides.

   Done when: it finishes without an error.

What the updater does, in order: it reads the signed release list and checks its signature, plans the path, checks free disk (twice the database size plus 2 GB), pulls the images and checks each digest against the signed digest, refuses any migration that is not additive, stops the app services, takes a `pg_dump` backup and reads it back, restores that backup into a scratch database and compares it with your live data, writes the new version into `.env`, migrates, brings the schema of each organization on the schema isolation tier to the same level, starts, and checks health. It keeps the newest five backups. From 0.3.3 the `.meta.json` next to its own backup records which master key the backup needs (never the key itself).

0.3.2 to 0.3.3 is the path this release is made for.

> [!CHANGED] From 0.3.3
> When the update check in Settings > Updates finds a newer release, owners and admins who manage the instance see one console banner. It names the version and the commands in order (`npm i -g @gtmos/cli@latest`, then `gtm backup`, then `gtm upgrade --to <version>`) and links the release notes. It has no button that upgrades from the browser. The restart checklist is new too. On 0.3.2 there is no banner: update the CLI first on your own.

## The owner password after the upgrade {#owner-password}

From CLI 0.3.3 the owner password, and a team's approver password, are no longer kept in `.env`. The first `gtm upgrade` (or `gtm up`, or `gtm doctor`) with CLI 0.3.3 moves them: it copies `.env` to a private backup, writes the password into the OS keychain (the macOS Keychain, the Linux keyring through `secret-tool`, or on Windows a file that only your Windows account can open), or into a sealed private file in the gtm config folder where there is none, reads it back, and only then removes the line from `.env`. It prints where the password went.

- To sign in to the console, see the password in your own terminal: `gtm login --instance <dir> --as owner --reveal`. It refuses when it does not run in a terminal or when an agent runs it.
- The private `.env` backup is deleted after your first sign-in with the stored password (`gtm login --instance <dir>`), or at once with `gtm doctor --purge-env-backups`.
- Stay on CLI 0.3.3 or newer. CLI 0.3.2 reads the password from `.env` only, so after the move its `gtm login --instance` cannot find it. A rollback to 0.3.2 does not bring the line back: the upgrade moves the password before it copies `.env`.

## If your instance is pinned

If `.env` names an exact release, a plain `gtm upgrade` only re-pulls and re-checks that release. It ends with `RE-VERIFIED <version>, NOT UPGRADED`. Name the target with `--to 0.3.3`, or use `--channel stable` once the stable channel points at 0.3.3.

## Roll back

A rollback is an image swap. It never restores the database. The database keeps the new columns and tables, and the older release simply does not use them.

### When an upgrade fails

You do nothing. The updater restores the previous `.env` and compose file, puts the previous images back and starts them. Your backup is kept in the `backups` folder.

Done when: `gtm upgrade --check` shows the version you had before, and `docker compose ps` shows the services healthy.

### When an upgrade worked but you want the old release back

1. **Check that you may go back.** This is read only.

   ```bash
   gtm upgrade --rollback-check 0.3.2
   ```

   For 0.3.2 it answers "0.3.2 knows every connection type, approval history event and enrichment run state in this release: nothing blocks a rollback." If it refuses, it prints the exact fix. Nothing changes.

   Done when: it exits with code 0.

2. **Swap the images back.**

   ```bash
   gtm upgrade --rollback 0.3.2 --yes
   ```

   It runs the check again, stops the app services, restores the `.env` and compose copies that the upgrade kept, starts the old images and waits for the API to answer. The newer files are kept as `.env.pre-rollback-<stamp>` and `docker-compose.yml.pre-rollback-<stamp>`. It lists, by name only, any `.env` key whose value changed since the upgrade. If a secret key is among them it refuses unless you add `--force`, which accepts only that.

   Done when: it says "rolled back to 0.3.2" and `gtm upgrade --check` shows 0.3.2.

3. **Keep CLI 0.3.3 for signing in.** The owner password stays where CLI 0.3.3 moved it, and CLI 0.3.2 looks for it in `.env` only. See [The owner password after the upgrade](#owner-password).

   Done when: `gtm login --instance <dir>` signs you in.

Going back further, to a release from 0.2.5 to 0.3.1: from 0.3.3, `--rollback-check` and `--rollback` refuse while an enrichment run is queued or running, because those releases cannot read a run that has not finished and their enrichment run list would fail. The refusal lists the runs, has no override, and prints the statement that closes a run whose worker stopped. See [Rollback refused: an enrichment run is still queued or running](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#rollback-refused-enrichment-run).

> [!CHANGED] From 0.3.3
> On 0.3.2 the rollback check does not look at enrichment runs. Before you roll back from 0.3.2 to 0.3.1 or 0.3.0, read the runs with `enrichment.list_runs` and wait until no run is `queued` or `running`. A run whose worker stopped can stay `queued` or `running` until the next run of that record type starts, which first marks it failed. So if a run's `updatedAt` is more than 20 minutes old, start a new run of that record type with the worker running, wait for it to finish, read the list again, then roll back. If you already rolled back and the enrichment run listing fails, open an issue at https://github.com/ay-automate/gtmos-releases/issues with the message you see and the output of `gtm upgrade --check`.

Restoring a backup with `gtm restore <file>` is the last resort for damaged data, not part of a rollback. See [Backup and restore](https://ay-automate.github.io/gtmos-releases/operate/backup-and-restore.html). From 0.3.3 the backup the upgrade took (`gtmos-pre-upgrade-<stamp>.dump`) restores with `--yes` when the master key matches. On 0.3.2, restore that file without `--yes`: with `--yes` it is refused with exit code 3 and nothing changes.

## If something goes wrong

- **"needs gtm CLI ... or newer".** Run the `npm i -g` line it prints, then run the upgrade again.
- **The upgrade refused before changing anything.** Read the message. It names the failed check: signature, path rule, CLI too old, disk space, or a migration that is not additive.
- **"re-run with --yes".** You ran the real upgrade without `--yes`. Run `--dry-run` first, then add `--yes`.
- **The rollback check refuses.** Follow the fix it prints. Do not skip the check. For an unfinished enrichment run, see [Rollback refused](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#rollback-refused-enrichment-run).
- **The old images are gone.** A rollback pulls the previous images again and checks their signed digests. If you removed them and the registry no longer serves them, it cannot work. Do not remove old images until you are sure.
- **You need data back from before the upgrade.** Use `gtm restore` with a backup file. It renames the live database and keeps it. It never overwrites it. A failed upgrade names the verified backup and the exact `gtm restore` command at its end.
- **`gtm login --instance` says the `.env` has no `GTMOS_OWNER_PASSWORD`.** That is CLI 0.3.2 after CLI 0.3.3 moved the password. Update the CLI (`npm i -g @gtmos/cli@latest`).
