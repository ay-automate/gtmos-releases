# Upgrade and roll back

> Move an instance to a new GTM OS version: update the CLI first, rehearse, upgrade with --yes, and roll back by swapping images if it fails.
> Written for GTM OS 0.3.2. Updated 2026-11-30. Web page: https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html

To move a GTM OS instance to 0.3.2, update the CLI first, then run `gtm upgrade`. The updater takes and checks a database backup before it changes anything, and a failed upgrade goes back by swapping the images. This page covers moving from 0.3.1 to 0.3.2 (from 0.3.0 the updater goes through 0.3.1 first).

An upgrade never removes or rewrites your data. Every migration in 0.3.2 is additive: new tables and columns, with their indexes and checks. The updater refuses any release whose migrations would drop, rename, retype, delete or overwrite data, and there is no override.

## Before you start

- Run every command from your instance folder (the one `gtm setup` or `gtm up` created), or add `--dir <path>`.
- The automatic backup is a database dump only. It does not copy your Docker volume and it does not copy your env file. If you want a volume copy, take it yourself.
- Keep the env file (`.env`) out of git. It holds `GTMOS_MASTER_KEY` and other secrets. A backup does not contain the master key, so store the key in your own password manager, apart from the backups.
- Read "Before you upgrade" on the [0.3.2 release page](https://ay-automate.github.io/gtmos-releases/release-0.3.2.html). Two changes can break scripts: operations now refuse input keys they do not know, and enrichment runs over more than two records are background jobs that need a worker on 0.3.2.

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
   gtm upgrade --to 0.3.2 --dry-run
   ```

   Done when: it prints a plan with no refusal.

5. **Upgrade.** `--yes` is required, because the upgrade migrates your live database.

   ```bash
   gtm upgrade --to 0.3.2 --yes
   ```

   Done when: the last line says the upgrade is OK and `gtm upgrade --check` shows 0.3.2.

6. **Run the worker on 0.3.2.** The worker runs from the same images, so a normal upgrade already does this. Check that `docker compose ps` shows the worker running.

   Done when: the worker is up and a bulk enrichment run returns a run id.

What the updater does, in order: it reads the signed release list and checks its signature, plans the path, checks free disk (twice the database size plus 2 GB), pulls the images and checks each digest against the signed digest, refuses any migration that is not additive, stops the app services, takes a `pg_dump` backup and reads it back, restores that backup into a scratch database and compares it with your live data, writes the new version into `.env`, migrates, starts, and checks health. It keeps the newest five backups.

From 0.3.0, the updater goes through 0.3.1 first and takes a backup at each hop. 0.3.1 to 0.3.2 is the path this release is made for; the route from 0.3.0 through 0.3.1 was not tested.

## If your instance is pinned

If `.env` names an exact release, a plain `gtm upgrade` only re-pulls and re-checks that release. It ends with `RE-VERIFIED <version>, NOT UPGRADED`. Name the target with `--to 0.3.2`, or use `--channel stable` once the stable channel points at 0.3.2.

## Roll back

A rollback is an image swap. It never restores the database. The database keeps the new columns and tables, and the older release simply does not use them.

### When an upgrade fails

You do nothing. The updater restores the previous `.env` and compose file, puts the previous images back and starts them. Your backup is kept in the `backups` folder.

Done when: `gtm upgrade --check` shows the version you had before, and `docker compose ps` shows the services healthy.

### When an upgrade worked but you want the old release back

1. **Let enrichment runs finish.** In 0.3.2 an enrichment run that is queued or running is stored without a finish time, and 0.3.1 or 0.3.0 cannot read it: after the rollback its enrichment run listing fails. Read the runs with `enrichment.list_runs` and wait until no run is `queued` or `running`. The check in the next step does not warn about this on 0.3.2. A run whose worker stopped can stay `queued` or `running` until the next run of that record type starts, which first marks it failed. So if a run's `updatedAt` is more than 20 minutes old, start a new run of that record type with the worker running, wait for it to finish, read the list again, then roll back. From 0.3.3 this is fixed.

   Done when: no enrichment run is `queued` or `running`.

   If you already rolled back and the enrichment run listing fails, open an issue at https://github.com/ay-automate/gtmos-releases/issues with the message you see and the output of `gtm upgrade --check`.

2. **Check that you may go back.** This is read only.

   ```bash
   gtm upgrade --rollback-check 0.3.1
   ```

   For 0.3.1 or 0.3.0 it answers that nothing blocks the rollback, because both know every connection type and approval event that 0.3.2 can hold. It does not check enrichment runs (step 1). If it refuses, it prints the exact fix. Nothing changes.

   Done when: it exits with code 0.

3. **Swap the images back.**

   ```bash
   gtm upgrade --rollback 0.3.1 --yes
   ```

   It runs the check again, stops the app services, restores the `.env` and compose copies that the upgrade kept, starts the old images and waits for the API to answer. It lists, by name only, any `.env` key whose value changed since the upgrade. If a secret key is among them it refuses unless you add `--force`.

   Done when: it says "rolled back" and `gtm upgrade --check` shows 0.3.1 (or 0.3.0).

Restoring a backup with `gtm restore <file>` is the last resort for damaged data, not part of a rollback. See [Backup and restore](https://ay-automate.github.io/gtmos-releases/operate/backup-and-restore.html). On 0.3.2, restore the backup the upgrade took (`gtmos-pre-upgrade-<stamp>.dump`) without `--yes`: with `--yes` it is refused with exit code 3 and nothing changes. From 0.3.3 this is fixed.

## If something goes wrong

- **"needs gtm CLI ... or newer".** Run the `npm i -g` line it prints, then run the upgrade again.
- **The upgrade refused before changing anything.** Read the message. It names the failed check: signature, path rule, CLI too old, disk space, or a migration that is not additive.
- **"re-run with --yes".** You ran the real upgrade without `--yes`. Run `--dry-run` first, then add `--yes`.
- **The rollback check refuses.** Follow the fix it prints. Do not skip the check.
- **The old images are gone.** A rollback pulls the previous images again and checks their signed digests. If you removed them and the registry no longer serves them, it cannot work. Do not remove old images until you are sure.
- **You need data back from before the upgrade.** Use `gtm restore` with a backup file. It renames the live database and keeps it. It never overwrites it.
