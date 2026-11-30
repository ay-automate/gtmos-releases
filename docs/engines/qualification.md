# Qualification

> The Qualification engine scores accounts from ICP fit and signals, shows why in Why this score, and scores only prospects and customers.
> Written for GTM OS 0.3.2. Updated 2026-11-30. Web page: https://ay-automate.github.io/gtmos-releases/engines/qualification.html

Qualification is the engine that scores your accounts. It combines how well an account fits your ideal customer profile (ICP) with the signals about it, gives a score from 0 to 100, places the account in a band (Hot, Warm or Cold) and shows the reasons. In 0.3.2 the console shows this engine as Qualification. It used to be shown as Score.

0.3.2 is not released yet. Items marked "From 0.3.2" do not exist on 0.3.1.

## The name

From 0.3.2, Qualification is a display name only. These do not change:

- the engine key `score`,
- the `score.*` operations,
- the routes (`/org/<id>/a/score`, `/org/<id>/score`),
- definition kinds and keys (for example `definition.scoring_model`),
- settings keys, event types, and the API, MCP and SDK names.

A layout you saved keeps working. Scripts and agents that call `score.*` keep working. A few operation descriptions and the Score app label still say "Score engine"; they change with a later skills release.

## The page

Qualification has two tabs.

- **Today.** Four numbers (hot accounts, worked today, untouched for 30 days, and whether a top score wins), one next-step banner, the ranked accounts beside the "Why this score" panel, and filters. The tile reads "Hot and warm". When no account is hot or warm, the Hot tab says "No hot or warm accounts right now". On segment cards the hot count is the top band only.
- **Model and results.** Four sub-tabs: Numbers, Learning, Approvals and actions, and Plays. The open sub-tab is in the address, so it can be shared.

## Why this score

Select an account in the ranked list to open "Why this score". It shows the whole calculation:

- every criterion with the account's value, its sub-score, its weight and the points it earned,
- the sum, and what moved it before the final score,
- the band thresholds,
- the model that signed it.

A criterion with no data says "No data" and what is missing. It is never a silent 0. A score with no matching signals says why, and only what is true. The company page does not score the account when you open it. It shows the stored qualification. Run a rescore to refresh it.

## Only prospects and customers are scored

From 0.3.2, Qualification only considers accounts whose relationship is `prospect` or `customer`. An account marked `other`, `partner` or `former_customer` stays in the CRM, but it leaves:

- the rescan, tiers, the ranked and hot lists, and the KPIs,
- the funnel's Qualified stage and the qualified hand-off.

On the Companies list such an account shows "Not scored" and its relationship in plain words, not an old score. Its stored scores are kept. Mark it prospect or customer again and it is scored again with that score. A contact follows its companies: a contact only at accounts that are not scored is left out of the same lists. A note above the ranked list says how many accounts are left out, for example "N accounts are marked other and not scored", and links to them. Open Qualified tasks that point at those accounts are counted, never cancelled. The operations `score.account_tiers`, `score.kpis` and `score.list_ranked` return how many accounts are left out, and scoring one of them refuses with a plain message.

If you expected an account in the ranking, open it and check its relationship.

## The Setup scoring card

From 0.3.2, the card "How we rank accounts" on the Setup page edits your scoring in place. It only proposes a change: a person signs the new version before anything is ranked differently. In a one-person organization, turn on "I can approve my own changes" (see [Dry Mode and approvals](https://ay-automate.github.io/gtmos-releases/governance/dry-mode-and-approvals.html)).

1. **Open Setup and find "How we rank accounts".**

   Done when: you see the Hot and Warm start scores and the list "What each signal is worth".

2. **Set where Hot and Warm start.** If no account can reach the Hot start with your current rules, the card says so and tells you to start Hot at the most an account can score, or lower.

   Done when: the Hot start is at or below the best score an account can reach.

3. **Edit "What each signal is worth".** Each signal has points from -500 to 500. A minus sign means the signal takes points away. Each signal also takes an optional group name (see exclusive groups below).

   Done when: no issue is listed under the list.

4. **Edit "How fast each kind of signal fades".** For each kind, set the days it takes to lose half its weight, from 1 to 730. Choosing a freshness above sets them all again.

   Done when: each kind shows the days you meant.

5. **Approve.** This proposes a new version of how accounts are ranked.

   Done when: the proposal appears in Approvals and, after a person signs it, the new model is in force.

Anything the card cannot show stays visible as "kept as is" and is never changed silently: more rules than it lists, or a model with its own half-lives or groups it cannot read back. If the card lists more than 25 rules, it is read only and says "and N more". Then change the points on the scoring page.

### Exclusive groups

When several rules share a group name, they are alternatives: only the highest one counts (a tie goes to the first in the list). The group also adds only its highest weight to the most an account can earn. This fixes a perfect-fit account that could never reach Hot because tiers that cannot all be true at once (industry 40, 25 and 15; size 30 and 15) were all added up as if they could. Such an account scored 57.14 out of 100.

The card refuses, in plain words:

- a group of one signal (a group needs at least two alternatives),
- a group that holds a signal that takes points away (those always count on their own),
- a group on a signal-strength model, where it would be ignored.

Models without a group score exactly as before. Nothing is migrated: a group is a field of the scoring definition.

On 0.3.1 there is no group field. Tiers of one trait add up. If no account can reach Hot, start Hot lower on the scoring page.

### ICP alternatives

From 0.3.2, each trait on the ICP card has an optional "Alternatives group" name. Traits that cannot all be true at once share a name, and only the highest counts. The card shows "Weights total N; with alternatives counted once, the most a fit can earn is M". For example, with three industries worth 40, 25 and 15 in one group and a country worth 30, the weights total 110, but the most a fit can earn is 70 (40 plus 30). A perfect fit is judged against 70, not 110.

### Segmented models stay locked

A model with segments of its own (bands per segment), a fit model other than `icp_fit`, a tier count other than three, or settings the card cannot show faithfully is locked on the card. The card says why, for example "Your scoring model uses segments with their own bands. Edit it on the full scoring page: setup would flatten it." The locked model is unchanged.

## Signal age and rescoring

From 0.3.2, signals age from the day the event happened, not the day it was recorded. This applies to disqualifier windows (`withinDays`), the qualified hand-off's negative window, and the segmented features `signal_count` and `days_since_signal`. A rescan notices a changed scoring reader and re-scores the affected accounts. The first rescan after the update re-scores every scored account once. Accounts with old events that were recorded recently may drop.

## If something goes wrong

- **An account has no score and shows "Not scored".** Its relationship is not prospect or customer. Change it, then rescan.
- **No account can reach Hot.** Check the most an account can score (the card states it) and lower where Hot starts, or group the alternative tiers.
- **The card is greyed out and shows a reason.** The model is locked. Edit it on the full scoring page.
- **A group is refused.** Read the message: a group needs two or more signals that add points.
- **Scores moved after the update.** Signals now age from the event date and the first rescan re-scores everything. Account scores can move once.
- **A score looks stale on a company page.** The page shows the stored qualification. Run a rescore.
