---
title: Run built-in agents on your model subscription
description: Run the built-in GTM OS agents on a Claude or Codex subscription with gtm runner instead of an API key: setup, caps, cost and honest limits.
section: operate
order: 40
nav: Subscription runner
schema: howto
since: 0.3.2
updated: 2026-11-30
---
From 0.3.2, the built-in agents of GTM OS (insights, the setup assistant, chat and the agent loop) can run on a Claude or Codex subscription you already pay for, with no API key. A small program, `gtm runner`, runs on your own computer, takes each model request from GTM OS, passes it to the vendor CLI as text and sends the answer back. Without this, those agents need an API key for a model provider.

<!-- release-status:start -->0.3.2 is not released yet. <!-- release-status:end -->The steps below describe what 0.3.2 does. On 0.3.1 and older there is no `gtm runner`: use an API key.

## What stays where

- GTM OS keeps approvals, tools, your records, grounding and the agent loop.
- The vendor CLI gets the text of one request. It gets no GTM OS key, no tool and no MCP server. It runs in an empty temporary folder, with no shell, a scrubbed environment, and its own tools, hooks, MCP servers, slash commands and session files turned off.
- The runner signs in with a key that holds one scope, `model.runner`. That key can pass model requests and nothing else. Only a signed-in owner or admin can create it. An agent never can.
- An API key for a kind of work still wins, unless the owner picks "Subscription first".

## Set it up

1. **Sign in to the vendor CLI on the computer that will run the runner.**
   - Claude Code: run `claude`, then `/login`.
   - Codex: run `codex login`.

   Done when: the CLI answers a prompt without asking you to sign in.

2. **Turn it on in the console.** An owner or admin opens Integrations > Agents > "Use a subscription (no API key)", picks the CLI, reads the notice, ticks the box and presses "Turn on". Then press "Create a runner key" and copy the key. It is shown once.

   Done when: the card shows the subscription as on and you have the key saved in your password manager.

3. **Log the runner in.** On the computer with the CLI:

   ```bash
   gtm runner login --api-url <your API address> --org <organization id> --vendor claude
   ```

   Use `--vendor codex` for Codex. Paste the key when asked. You can also pipe it on stdin, or set `GTMOS_RUNNER_KEY` for that one command. The key is saved in `~/.gtmos/runner.json` (or `<folder>/runner.json` with `--dir <folder>`) and is never printed again. On macOS and Linux the file is readable by you only. On Windows the file mode does not apply: protection comes from your user profile, so keep `--dir` inside your own profile.

   Done when: the command ends without an error.

4. **Check the setup.**

   ```bash
   gtm runner doctor
   ```

   It checks that the CLI is installed and signed in, and that the instance accepts the runner key. It also prints how to keep the runner running as a service on your system.

   Done when: every line it prints is a pass.

5. **Start the runner.**

   ```bash
   gtm runner run
   ```

   Press Ctrl+C to stop. Other options: `--once` takes at most one task and exits, `--concurrency 2` runs two at a time (1 to 8), `--cli-path <path>` points at the CLI program.

   Done when: the console card shows "Runner online" within a few seconds.

6. **Check that it really answers.** On the card press "Check it now". It sends one small test request through the runner, uses one request of your subscription and waits at most 45 seconds. Only after it passes do Setup and the status read as verified. A pass counts for 6 hours and only while a runner is online.

   Done when: the card says the check passed.

## Caps and cost

- Calls on the runner are booked at $0 with the cost source "subscription". GTM OS has no per-token cost for them. Your plan bills you.
- The caps are tasks per 24 hours (default 200, at most 5000) and tasks at once (default 2, at most 8).
- A runner counts as online for 60 seconds after its last heartbeat.

## Keep it running

Run it as your own user, never as root or SYSTEM, because the CLI's sign-in belongs to your user. `gtm runner doctor` prints the exact lines for your system: a scheduled task on Windows, a launchd agent on macOS, a systemd user unit on Linux.

## Honest limits

- It uses one computer's CLI login. If that computer is off, asleep or signed out, calls fail with "no runner seen".
- The vendor's rate limits and terms on automated use apply to you. Read them before you turn it on.
- Prompts leave your instance for the vendor, as they do with an API key.
- It handles text only. A call with images needs an API key.
- It is refused under a residency or zero-data-retention rule.
- Answers are slower than an API call, because the CLI starts for each task.
- One CLI vendor at a time per organization.
- Not live-verified: the runner against a real vendor CLI has been tested with fakes only.

## If something goes wrong

- **"no runner has been seen in the last 60 seconds".** Start `gtm runner run`, or check the service.
- **"the CLI is not signed in".** Sign in again (`claude` then `/login`, or `codex login`).
- **"The runner could not complete the test request".** The CLI may be signed out or out of quota. Fix that on the computer, then press "Check it now" again.
- **"only a .cmd script was found" (Windows).** Install the native `.exe` of the CLI, or pass `--cli-path <path to the .exe>`.
- **"daily task cap".** Raise the cap on the card, add an API key, or wait.
- **A refused-key line on every attempt.** The key was revoked or replaced. The runner reads its key once when it starts: run `gtm runner login` with the new key, then start `gtm runner run` again.
- **"the server is not answering properly".** The API is down, restarting, or behind a proxy that answers with a web page. The runner keeps retrying, waiting longer after each failure, and says when the server answers again.
- **The runner says it is off.** An owner or admin turns it on, for the same CLI, on the card.
