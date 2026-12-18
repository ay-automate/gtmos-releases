# Outreach draft quality

> How every outreach draft is checked against the send-ready rubric, what blocks a send, what is only advice, and what the check cannot catch.
> Written for GTM OS 0.3.3. Updated 2026-12-18. Web page: https://ay-automate.github.io/gtmos-releases/engines/outreach-draft-quality.html

From 0.3.2, every outreach draft is checked against a send-ready rubric when it is written and again when its send is proposed. Text that is misleading, fake or embarrassing blocks the send with a named reason until a person edits it. Everything else is advice that is shown and never blocks. The check never sends anything and never calls an AI model.

The check is a best-effort text lint, not a legal review and not a guarantee that a draft is true. Every send still follows your approval policy, Dry Mode still holds sends, and the lane gate and brand safety still run at send time.

## Where the check runs

- **When the draft is written.** The result is stamped on the draft.
- **When a send is proposed.** A blocking issue refuses the proposal. The refusal is `blocked_draft_hygiene` and lists the issue codes.
- **In `outreach.lint_drafts`.** A read-only operation that judges every open draft as it is stored now, so a draft made before 0.3.2 or edited since is judged too.
- **In the drafting prompt.** The prompt asks the model for what a send-ready message is: at most 90 words, one low-friction ask, one verified fact as the opener (or none), no outcome promise, a short subject and one language. It shows each signal with its age, and a signal older than 120 days is marked STALE. With no verified fact, the prompt forbids a personal opener: the message starts from the problem the offer solves for that kind of buyer.

## The rubric

"Block" means the send is refused until the draft is edited. "Warn" means advice only.

| Rule | Limit | Code | Severity |
|---|---|---|---|
| The personal hook comes from a verified signal, with what happened and when. No flattery, no "recent news", no "hope you are well". | no generic opener | `fake_personalization` | block |
| "Recent", "just" or "congrats" only while the signal behind it is fresh. | signal at most 120 days old | `stale_recency_claim` | warn |
| Nothing about the recipient that is not stored. A claim about their Google position needs a finding on the draft. | evidence on the draft | `unbacked_recipient_claim` | block |
| No outcome promise or guarantee. Describe a process, never a result. | none | `outcome_promise` | block |
| The greeting names the recipient, not the company or someone else. | recipient name | `greeting_mismatch` | block |
| Every sentence is readable: no placeholder, no merge token, no broken punctuation, no lowercase company name at a sentence start. | none | `broken_sentence`, `placeholder_marker`, `unfilled_token`, `doubled_punctuation`, `lowercase_company` | block |
| Body length | 120 words or fewer is fine, over 120 warns, over 200 blocks | `too_long` | warn or block |
| Subject | at most 8 words and 60 characters, no "!", no all-capitals word, no fake "Re:", not the recipient's name, present on an email | `subject_quality` | warn |
| One clear, low-friction ask | exactly one question or ask; none is `no_ask` | `multiple_asks`, `no_ask` | warn |
| No heavy first ask | no 20 minute or longer call, no demo or walkthrough | `heavy_ask` | warn |
| Links | at most one | `too_many_links` | warn |
| Wording that weakens or presumes ("just following up") | none | `weak_phrasing` | warn |
| Spam-filter wording ("click here", "act now", "!!") | short list | `spam_trigger` | warn |
| One language, as asked | the draft's language | `language_mismatch` | warn |
| One spelling per name, for example "ExampleCo" and "Example Co" in one draft | one | `brand_spelling` | warn |

### Outcome promises

`outcome_promise` blocks wording that promises a result, in English, French and Dutch ("we guarantee", "garantissons", "garanderen", "we will make you #1", "will double your pipeline", "page one in 30 days"). A promise word that is honestly negated passes, for example "No guarantee this fits" or "I can't guarantee anything". The negation rule is strict: it counts only when the negation directly governs the word. "Not only X but we guarantee Y" and "We guarantee nothing but results" still block.

From 0.3.3 the check also blocks the promise forms "Il promet la premiere page" and "Wij beloven de eerste plaats", and passes the honest sentences "Nothing is guaranteed", "Nous ne pouvons pas garantir de resultats" and "Wij garanderen niet dat het werkt".

> [!CHANGED] From 0.3.3
> On 0.3.2 those two French and Dutch promise forms pass, and those three honest sentences are blocked as `outcome_promise`: edit the sentence before you approve.

### Merge fields

A step can merge the built-in fields firstName, lastName, fullName, company and title, each in double braces, and, from 0.3.3, your own custom fields: `{{custom.<field>}}` for a contact field and `{{account.custom.<field>}}` for the contact's company. Give a default after a bar, for example `{{firstName|there}}`. The Steps editor lists the fields you can insert, and its Preview shows the rendered text.

- A field the workspace has not defined is refused before the step is saved: "there is no custom field ... create it first (Settings > Fields), or use a field that exists".
- A contact with no value and no default is held with a plain reason ("the contact has no value for the custom field ..."), never sent with a gap or a raw token.
- Merge values are flattened and cut by characters, so an emoji is never cut in half.

> [!CHANGED] From 0.3.3
> On 0.3.2 custom fields are not merge fields: write the value into the step yourself.

### Other limits that block

Two more things block a send. A second open draft for the same person, sequence and channel is refused with `duplicate_draft`, and the refusal names the first draft. Two drafts made at the same time cannot both pass. Resolving an uncertain send as "resend" runs the same check. A brand voice can also require lines, such as a sender identity line or an unsubscribe line, per channel. A draft without them is blocked at send, and the check runs at edit and at execute.

With no AI model connected, a personalised draft is refused. It is never built from the play's goal text.

### Language

A market with several languages no longer defaults to its first language. The company's website language decides. With no website-language signal, the draft carries no language and is flagged.

## Needs a fix

The held drafts list in Outreach shows a "Needs a fix" badge on a draft that has a blocking issue, with the reasons. The list comes from `outreach.lint_drafts`.

`outreach.lint_drafts` takes `onlyFlagged`, `limit` (default 200, at most 500) and `quality`. It is read only: it discards, edits, proposes and stamps nothing. It needs the operate scope.

- It always re-runs the text checks: placeholder text, unfilled merge tokens, doubled punctuation, a lowercase company name, and an unbacked claim about the recipient.
- It always adds three checks that need the whole queue or the recipient: another open draft for the same person (or another contact with the same name), a body that is nothing or only a greeting, and a recipient that is archived, missing, or an email draft with no address.
- With `quality: true` it also runs the rubric above. Warn issues are listed but never mark a draft as needing a fix. The default is false, and the console list uses false, so the badge shows the text checks and the queue checks. The full rubric always runs when a draft is written and when its send is proposed.

Reading a flagged draft: the Approve lane groups flagged drafts by problem, says what is wrong and what to do next, and lets you read a draft in place. Held drafts can be read in full and edited. Saving an edit keeps the draft held. Owners and admins can select drafts, or "Select extra copies", and discard them together after a confirmation that names the count and asks for a reason of up to 500 characters. Each discard goes through the existing undo, so it is audited and nothing is sent. Members see the groups read only.

1. **Open Outreach and read the held drafts.**

   Done when: every draft with a "Needs a fix" badge has been opened.

2. **Edit each flagged draft, or discard the extra copies.**

   Done when: the badge is gone, or the draft is discarded.

3. **Approve the batch.**

   Done when: no draft you approve shows a badge. A person still approves each send.

## What the check cannot catch

Text rules cannot see a fact that is simply wrong (a person or funding round that does not exist), a wrong persona, a duplicate sent by a colleague, or the language a market should get. The queue checks in `outreach.lint_drafts` cover duplicates and a missing recipient; the rest stays with people and your data. Known misses include other languages (Spanish, German, Italian), promises worded without a promise verb ("results are certain"), implied promises ("our clients always reach page one"), hooks that are generic but not on the phrase list, and a wrong first name in the body (only the greeting is checked). Known false positive: the bare noun in "guarantee page" blocks.

## If something goes wrong

- **A send was refused with `blocked_draft_hygiene`.** Read the issue codes in the refusal. Edit the draft to fix each one, then propose the send again.
- **A send was refused with `duplicate_draft`.** Another open draft exists for that person, sequence and channel. Cancel or discard one of them.
- **A draft you think is fine is flagged.** The lint is best effort and can be wrong. Edit the wording. There is no override that sends it as it is.
- **"The Needs a fix check could not run right now".** The drafts still list, but none is flagged. Try again in a moment.
- **A personalised draft was refused with no model.** Connect an AI model under Integrations, or give the agent a subscription runner. See [Subscription runner](https://ay-automate.github.io/gtmos-releases/operate/subscription-runner.html).
