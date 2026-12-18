# Back up and restore

> Take a verified backup with gtm backup, keep the master key apart, and restore with gtm restore without ever writing over the live database.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/operate/backup-and-restore.html

`gtm backup` takes a verified copy of the whole GTM OS database, every organization included, into the `backups` folder of your instance. `gtm restore <file>` puts a backup back without ever writing over the live database. Both commands are in the CLI from 0.3.2 and need an installed instance (a folder created by `gtm setup` or `gtm up`). There is no restore for a single organization.

Run them from the instance folder, or add `--dir <path>`.

From 0.3.2. The CLI 0.3.1 and older have no `gtm backup` or `gtm restore`. On those versions the only backup is the one `gtm upgrade` takes before an update, and `gtm upgrade --help` prints the manual restore steps.

## What a backup is

- A `pg_dump` in custom format of the whole `gtmos` database: every organization, every table, the schema, the grants and the row-level security policies.
- It is read back with `pg_restore --list` before it counts. An unreadable file is renamed with the ending `.unverified`, and the command fails.
- A file named `<backup>.meta.json` sits beside it. It records when the backup was taken, the version, and a fingerprint of the master key that sealed your stored credentials. It never holds the key.
- It never holds your master key (`GTMOS_MASTER_KEY`), the role passwords or the Postgres password. Your stored connection credentials are in it, sealed with the master key. Keep the key apart from the backup: without it a restore brings your data back but not your connections.
- It is not encrypted and it holds personal data. Keep the `backups` folder private (files are written readable by you only on Linux and macOS) and move copies off the machine.
- It is taken while the apps run, so it is consistent as of one moment. It is not point-in-time recovery. Schedule `gtm backup` yourself (cron or Task Scheduler) and copy the files off the host.
- `gtm upgrade` also takes its own `gtmos-pre-upgrade-<stamp>.dump` before every update and keeps the newest five. From 0.3.3 its `.meta.json` records which master key it needs, like a `gtm backup` file, so you restore it the same way, also with `--yes`. A pre-upgrade backup taken by `gtm upgrade` 0.3.2 or earlier records no key: `gtm restore` warns and goes on, and if the key check after the restore fails, your previous database is put back.

Keep `GTMOS_MASTER_KEY` apart from the backups, in your own password manager. Without it a restore brings back all your data, but every stored credential (connections, OAuth tokens, single sign-on) is unreadable.

## Take a backup

1. **Run the command.**

   ```bash
   gtm backup
   ```

   To choose the file yourself:

   ```bash
   gtm backup --out /safe/place/before-change.dump
   ```

   Done when: it prints the path of the file (by default `backups/gtmos-backup-<stamp>.dump`) and exits with code 0. A backup never overwrites another file: if the path exists, it stops.

2. **Check the key.** If the master key in your `.env` does not open the data keys in the database, the backup is still kept, but the command exits with code 3 and says so.

   Done when: the exit code is 0.

3. **Copy the file and its `.meta.json` off the machine.**

   Done when: you can open the copy's folder from another machine.

## Restore a backup

1. **Make sure the roles exist.** On a brand-new empty instance, run `gtm up` once so the migrations create the three runtime roles (`gtmos_app`, `gtmos_authsvc`, `gtmos_scheduler`). Put the original `GTMOS_MASTER_KEY` in `.env`.

   Done when: `gtm up` finished without an error.

2. **Run the restore.**

   ```bash
   gtm restore backups/gtmos-backup-<stamp>.dump
   ```

   It asks you to type the database name to confirm. For an unattended run add `--yes`:

   ```bash
   gtm restore <file> --yes
   ```

   On 0.3.2, restore a `gtmos-pre-upgrade-<stamp>.dump` without `--yes`: with `--yes` it is refused (exit code 3) and nothing changes. You see a warning that the backup was sealed with KEK provider "undefined" before the prompt. From 0.3.3 this is fixed.

   Only add `--force-key-mismatch` if you accept losing every stored credential:

   ```bash
   gtm restore <file> --yes --force-key-mismatch
   ```

   What it does, in order:

   - Before it touches anything it checks that the file is readable and that the roles exist. If the master key in `.env` differs from the one recorded in the `.meta.json`, an unattended `--yes` restore is refused with exit code 3. Interactively you see a warning first.
   - If nothing recorded the key (no readable `.meta.json` next to the file, or a pre-upgrade backup of `gtm upgrade` 0.3.2 or earlier), there is nothing to compare: it warns and goes on, also with `--yes`, and checks the key after the restore (see the last step below).
   - It stops `api`, `worker`, `mcp` and `console`.
   - It never restores over the live database. The live `gtmos` is renamed to `gtmos_before_restore_<stamp>` and kept. A new empty `gtmos` is created and the backup is restored into it by section.
   - If any step fails, the new database is dropped, the old one is renamed back and the apps are started again. Your data is as it was.
   - When the data is restored it checks that the master key opens the restored data keys. If it does not (`KEY CHECK FAILED`) and nothing recorded the key, the restore is not kept: the new database is dropped, your previous database is back, the apps start again, and it exits with code 3 ("The backup could not be read with this instance's master key"). When the `.meta.json` recorded the key, or you passed `--force-key-mismatch`, the restored data stays, your previous database is kept as `gtmos_before_restore_<stamp>`, and it exits with code 3.

   Done when: it prints how to start the apps again and exits with code 0.

3. **Start the apps.**

   ```bash
   docker compose --env-file .env -f docker-compose.yml up -d
   ```

   Done when: `docker compose ps` shows the services healthy and you can sign in to the console.

4. **Drop the old database yourself** when you are satisfied. It is named `gtmos_before_restore_<stamp>`. GTM OS never drops it for you.

   Done when: you have checked your data and removed it on purpose.

## What is not covered

- No organization-scoped restore. `gtm org export` writes one organization's data and config, but nothing loads that bundle back. To recover one organization, restore a backup into a scratch instance and copy what you need.
- No point-in-time recovery and no encryption by GTM OS. Use an encrypted disk, or encrypt the copies you ship off the host.

> [!CHANGED] From 0.3.3
> A restore whose key could not be checked first is put back when the key check after it fails, and the pre-upgrade backup of `gtm upgrade` records its key. On 0.3.2 the restored data stays in place after a failed key check, and `gtm restore --yes` refuses the pre-upgrade backup: restore such files without `--yes`, and confirm only when you are sure of the key.

## If something goes wrong

- **"already exists; a backup never overwrites another one".** Pick a new `--out` path or remove the old file on purpose.
- **"pg_dump failed ... Is the postgres service running".** Start it with `docker compose up -d postgres`, then run the backup again. The partial file was removed.
- **"the backup is not readable".** The file was kept as `<file>.unverified` and is not a backup. Take a new one.
- **"KEY CHECK FAILED".** The master key in `.env` cannot open the restored data. See [KEY CHECK FAILED after a restore](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html#restore-key-check-failed).
- **"refusing an unattended (--yes) restore with a mismatched master key".** Nothing was changed. Put the `GTMOS_MASTER_KEY` the backup was made with into `.env`, or add `--force-key-mismatch` if you accept losing stored credentials.
- **"could not rename ... something still holds it open".** Nothing was changed. Stop whatever is connected to the database and try again.
- **A step failed part way.** The command puts the previous database back and starts the apps again. Read its message, then run `gtm doctor`.
- **A missing or malformed `GTMOS_MASTER_KEY`.** The commands now say "not configured" and what to do.
