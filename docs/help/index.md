# Help

> How to find the fix for a message you see in GTM OS: search by the words on screen, read the cause, and fix it in the console, by agent or by operation.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/help/

Help is organised by what you see on screen. Start with the exact words of the message.

## Where to look {#where-to-look}

| You have | Go to |
|---|---|
| A message or an error on screen | [Troubleshooting by message](https://ay-automate.github.io/gtmos-releases/help/troubleshooting.html) |
| A question that starts with "why", "can" or "how" | [Frequently asked questions](https://ay-automate.github.io/gtmos-releases/help/faq.html) |
| Something GTM OS does not do yet | [Known limits](https://ay-automate.github.io/gtmos-releases/help/known-limits.html) |

## How to search {#how-to-search}

- Type a few exact words from the message, for example `held by organization-wide` or `not fit to send`. A short phrase finds more than the whole line.
- Leave out your own values: names, ids, numbers and dates. In the pages they are written in angle brackets, such as `<engine>` or `<n>`.
- Search for the error code (`VALIDATION_FAILED`, `FORBIDDEN`, `NOT_CONFIGURED`, `POLICY_DENIED`) or an operation name (`policy.set_dry_mode`, `signals.verify`) when you have one.
- An error from an operation carries a `remediation` line. Read it first: it often names the exact fix.

## How each entry reads {#how-each-entry-reads}

Every troubleshooting entry has the same parts:

1. **Message**: the exact words, as GTM OS shows them.
2. **Why**: what causes it.
3. **Fix it**: up to three ways. In the console (the page and the labels to click). By asking your coding agent in Claude Code or Codex (what to ask). With an operation over MCP or the `gtm` CLI.
4. **Who can do it**: the role, and whether only a person may do it.
5. A "From 0.3.3" box when the behaviour changed since 0.3.2, with what 0.3.2 does instead (and a "From 0.3.2" box for a change since 0.3.1).

> [!NOTE]
> Your coding agent can read, explain and propose. Approving, signing, executing, and loosening Dry Mode, an engine's mode or the AI hold are a person's steps. When an entry says "a person", the agent stops and asks you.

## Check your version {#check-your-version}

Run `gtm --version` for the CLI and `gtm upgrade --check` for the instance. The CLI and the instance can be on different versions. Entries marked "From 0.3.3" describe 0.3.3 behaviour, and entries marked "From 0.3.2" describe behaviour since 0.3.2.

## Still stuck {#still-stuck}

1. Run `gtm doctor`. Each line that is not live is followed by the fix.
2. For a background job, read `runs.list` and `runs.get`, or run `gtm logs` and `gtm trace <runId>`.
3. For anything that went through an approval, read `runtime.get_approval`: `execution.reason` says why it did not run.
4. Ask your coding agent to report the exact code, message and remediation. It should not guess a workaround.
