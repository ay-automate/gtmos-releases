# Run GTM OS for several clients

> The agency track: one organization per client, members and roles, a second approver, delegations, promotion per client, and a sending domain per client.
> Written for GTM OS 0.3.2. Updated 2026-11-30. Web page: https://ay-automate.github.io/gtmos-releases/setup/agency.html

You run GTM OS for several clients. Follow [Set up GTM OS in order](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html) once per client, and apply these rules.

## One organization per client {#one-organization-per-client}

Create each client as its own organization: the organization switcher's "Create organization", or "New organization" on the dashboard. Each organization keeps its own data under row-level security, its own keys and connections, its own lanes, its own approval policy and its own agent key. An agent key is bound to the organization it was created in, so create one per client (Settings > Developer in that organization).

## Members, roles and a second approver {#members-and-a-second-approver}

Add people in Settings > Members with "Invite a member" (email and role). The invite offers member, admin and owner. GTM OS also has a builder role. Only owners and admins approve. A builder can build and connect, but cannot approve.

Keep "A second person must approve" in Settings > Safety > "Who can approve changes". It is the default until someone chooses. The person who proposed a change, or whose agent proposed it, then does not approve, sign or run it. Give each client at least two owners or admins. From the CLI:

```bash
gtm member add --email approver@example.com --password <password> --role admin --org <orgId>
```

`gtm setup` with `--team --approver-email approver@example.com` creates the second approver when it creates the organization.

## Work inside a client's organization {#work-inside-a-clients-organization}

A client can let your agency's organization work inside theirs. In the client's Settings > Delegations, an owner or admin of the client presses "Grant access" with your agency's GTM OS organization id, and a client owner or admin then approves it. The delegated role is builder by default, never owner, so you can build there but not approve: the client's own owners and admins approve. Agent keys cannot grant or approve a delegation.

## Promote per client {#promote-per-client}

Every organization has `dev`, `staging` and `prod`. Build a client's definitions in `dev`, sign them, and promote them to `prod` in that organization ([step 13](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-13-sign-and-promote)). A promotion moves definitions between the environments of one organization only.

## Lanes and sending domains per client {#lanes-and-sending-domains}

Give each client its own email lanes, with its own:

- **mailbox**, connected in that organization's Settings > Connected accounts;
- **sender postal address**, on that organization's "Consent and GDPR" card in Setup > Rules and people;
- **sending domain** with SPF, DKIM and DMARC published at the client's DNS host. In `prod`, a lane activates only when all three pass;
- **caps**, set in that organization.

Activate each lane in its own organization (`gtm lane activate <laneKey> --env <envId>`), and have that client's approver approve it. See [step 12](https://ay-automate.github.io/gtmos-releases/setup/setup-in-order.html#step-12-outreach-prerequisites).

If you promise a client exclusivity, set it in Settings > Exclusivity: the organization then does not prospect, enrol, email or open a deal with a company that competes with a protected client in its market.
