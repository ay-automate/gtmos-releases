Through-line: update the CLI, back up, name your target, and know how to go back. An upgrade is additive by design; your own backup is the one you know about.

# Clip 42: Upgrading

## Transcript

### The hook

Last clip your instance went behind its own proxy. Now you keep it current, in the right order, with an upgrade that is built never to remove what you stored.

### The promise

By the end you'll check your version, back up, upgrade, and know how to go back.

### Why the order matters

Leo upgrades late one evening, with no backup of his own and no idea how to go back. These steps give you both.

### When to upgrade

First, when. Run G T M version. It shows your C L I, your instance, and what's available, and those are separate things. Then read the release notes. This release refuses input keys that operations don't know, so check your scripts.

### Update the CLI first

Update the C L I first. Install it globally at latest. It writes the compose file your instance runs on, so it must be at least as new as the release you're moving to. If it's too old, G T M upgrade stops before changing anything, and prints the exact install line.

### Back up

Then back up. G T M backup takes a checked copy of your whole database, every organization included, and changes nothing. The file never holds your master key, and your stored credentials are sealed with it. Keep the key apart, in your own password manager, because without it a restore brings your data back but not your connections. The file is not encrypted and holds personal data, so keep it private.

### Check and dry run

G T M upgrade with check changes nothing. Then run the dry run from your instance folder: G T M upgrade, to zero point three point two, dry run. It prints the path and the commands of the first step.

### The real run

Now the real run. G T M upgrade, to zero point three point two, yes. Channel stable picks the latest stable for you. Yes is required, because the upgrade migrates your live database. From zero point three point zero, the path goes through zero point three point one first. That route hasn't been tested. Upgrades are guarded and rehearsed, but take your own backup first.

### The pinned trap

One trap. If your env file names an exact version, a plain G T M upgrade only re checks it, with a restart. It ends with re verified, not upgraded. So name the target every time.

### What it does, in order

It checks the signed release list, then pulls the images and checks each one against its signed digest. It reads every pending database change, and refuses anything that drops, renames, retypes, deletes or overwrites. Then it stops the services, takes its own backup, and reads it back. It rehearses the migration on a copy and compares it with your live data. Only then does it migrate, start, and check health.

### What is kept

What's kept? All your data. Every migration in this release passes the updater's additive rules: it adds tables, columns, indexes, checks and access rules, and at most loosens a rule. The updater refuses any release whose migrations would drop, rename, retype, delete or overwrite data. The images are built for both A M D sixty four and A R M sixty four.

### When it fails

If an upgrade fails part way, it swaps the images back by itself, and the services restart on them. The database is never restored, dropped or recreated. It is built that way: nothing was removed, so the old images start again on the same database.

### Check it worked

Check it worked. G T M upgrade with check shows the release you run, and G T M doctor shows which of your sources are live. Make sure the worker runs the new version, because bigger enrichment runs are background jobs. Ask your agent for the rescan preview before the first rescan, because scores can move once. Then reconnect your coding agent with slash M C P, and run G T M init with refresh in each project.

### Going back

Going back after a good upgrade. First, G T M upgrade, rollback check, zero point three point one. It's read only, and tells you if anything blocks going back. Then G T M upgrade, rollback, zero point three point one, yes. It swaps the images back and waits for the A P I.

### What going back guarantees

What is guaranteed? Going back changes no row in your database. What is not? The old images must still be there. Edits you made to the env file since are lost from it, though your current file is kept under a new name.

### Restoring a backup

Restoring a backup is a different job, the last resort for damaged data. G T M restore, then the file. It never restores over the live database. It renames yours and keeps it, restores into a new one, and puts yours back if anything fails.

### When it refuses

When it refuses, read the message. It names the check that failed, and nothing was changed. Too old a C L I: run the install line. Left off yes: add it. Ended with re verified, not upgraded: you were pinned, so name the target.

### Recap and close

Run it back. Update the C L I. Back up. Check, dry run, then upgrade with to and yes. A failure swaps the images back. Take a backup first, and keep your master key somewhere separate. Next, Tutorial: when something looks wrong, where the cheapest check comes first.

## Ask your agent

- "Show me which sources are live and which are not configured."
- Ask your agent for the rescan preview before the first rescan.

GTM OS gives agents no update operation. Run the upgrade yourself, at the terminal, with the yes flag.

Next clip: Tutorial: when something looks wrong.
