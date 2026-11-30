Through-line: decide who works beside you and what each person can touch, alone or for many clients.

# Clip 38: Teams, roles and seats

## Transcript

### The hook

Last clip you went live. Now decide who works beside you, and what each person can touch. You might be one person, or an agency with many clients. This clip covers both paths.

### The promise

By the end you'll know the roles, how to add a person, who approves, and what changes for an agency.

### Why it matters

Sophia works alone, and her own change waits for a second approver who does not exist. Mia runs an agency, and must keep each client apart. A few settings fix both.

### Roles

Everyone in an organization has a role. Owners and admins approve changes and configure engines. A member works with records. Members never approve actions or configure engines, but may sign a definition someone else proposed. Builders serve agencies: they build and connect, but never approve. Or ask your agent: "Who is on the team, and does a second person have to approve".

### Adding people

To add someone, open Settings, Members, and Invite a member. Enter an email, and pick member, admin or owner. One catch. A fresh instance has no email transport, so no invitation email goes out, and the page tells you so.

### Adding a person from the terminal

Then add them yourself, in the terminal. G T M member add creates the person at once, with a password you choose, so ask them to change it. The role can be admin or member. The default is admin, so name the role.

### Who approves

Who may approve is one setting. Open Settings, Safety, Who can approve changes. Until someone chooses, a second person must approve. If you work alone, choose I can approve my own changes, then Save. Setup asks Just me or A team, while nobody has chosen.

### Setup from the terminal

From the terminal, a plain G T M setup with no approver already records just you. Add an approver email, and it sets up a team instead.

### What never approves

Some things never approve. On their own, agents never approve. When you approve your own changes, an A P I key, a flow step or a job still needs a different person. Agent keys come from Settings, Developer. They show once, and expire in ninety days by default.

### The solo agent right

One narrow exception exists, for a team of one. The sole owner can give one named agent a time limited right to approve small internal changes. It is off until granted. By default it lasts twenty four hours, stops at tier two, and allows no spend. Wider options exist, and only the owner turns them on. There is no console button for it yet. Adding a second owner or admin makes it stop working at once.

### Seats

A seat narrows a role. In Settings, Members, role profiles, you get Operator, Ops lead, Exec and Engineer. Exec is an admin who never sends or authors definitions. A profile only narrows, never widens. Each seat opens on its own dashboard, and the person's agents inherit the same limits. A seat from setup never narrows the owner.

### Sign-in rules

Settings, Security holds who may sign in. The sign in allow list takes email domains and addresses. Leave both empty, and sign up is by invitation only. Single sign on sends one email domain to your identity provider. Owners and admins set both, and only a person can, never an agent.

### Environments and promotion

Every organization has dev, staging and prod. You build in dev. A person signs the definitions, then promotes them with one approval. By default, the person who proposed a change does not approve it. Open Environments, Go live. Alone, you sign and promote your own. The Dry Mode clip and the going live clip cover the rest.

### One organization per client

Now the agency path. Create one organization per client, with Create organization. Each has its own data, keys, approval setting and Dry Mode, and a new one starts with Dry Mode on. One client's change never reaches another.

### Delegations

Under the default setting, give each client two owners or admins, so a second person approves. To work inside an organization a client owns, the client opens Settings, Delegations, presses Grant access with your organization id, and approves it. Your role there is builder by default. You build, and the client approves. Each client also needs its own sending domain and lanes.

### The last steward guard

One guard sits under all of it. An organization always keeps someone who can run the setup. Removing or narrowing the last such owner or admin is refused. Make another owner or admin first.

### The audit log

Check your work in Settings, Audit log. Seat changes, delegations and agent grants all land there, so you can see who did what.

### Recap and close

Run it back. Alone, choose I can approve my own changes. In a team, keep two approvers. As an agency, use one organization per client, and a builder delegation. Next, Tutorial: your first month, where you read the results and tune from them.

## Ask your agent

- "Who is on the team, and does a second person have to approve?"

Next clip: Tutorial: your first month.
