# Releasing a GTM OS version on this site

The site moves in two steps for every version: **staged** (the release is on the beta channel and rolling out)
and **published** (the stable channel points at it). Nothing is pushed until the release owner confirms the
operator approved it.

The signed release list `docs/releases.json` and its signature `docs/releases.json.sig` are generated and signed
by the release owner. This repo only places them. Never edit, reformat or re-sign them: copy the two files
exactly as handed over and compare their sha-256 with the values the release owner sends.

## 1. Stage (beta)

When the tag, the images and the npm package exist and the release owner hands over the beta release list:

1. Copy the signed `releases.json` and `releases.json.sig` into `docs/` and compare their sha-256.
2. Set `docs/assets/release-status.js` to `{ version: "<version>", published: false }`. The rollout banner and every
   `data-rollout` hint appear, and the home page shows the version as rolling out.
3. Check `releases/<version>.md`: the CLI and images line, the release date, and its status notice inside
   `<!-- release-status:start -->` and `<!-- release-status:end -->`.
4. In `docs-src/site.json`, set `version` and recount the `facts` from the CLI reference at the cut: operations
   from line 6 of `operations.md`, definition kinds from line 7 of `definition-kinds.md`, blueprints from
   `blueprints.md`.
5. In `README.md`, add a rollout line under "Latest release" inside the release-status markers.
6. Build and check:

   ```bash
   node tools/render-release.mjs <version>
   node tools/build-docs.mjs
   node tools/build-docs.mjs --check --names-file <private names list outside this repo>
   ```

7. Commit: `docs(release): GTM OS <version> release page, notes and staged release list (beta)`.

## 2. Publish (stable)

When the release owner confirms the stable channel moved and hands over the stable release list:

1. Copy the new signed `releases.json` and `releases.json.sig` into `docs/` and compare their sha-256.
2. Run `node tools/set-release-published.mjs`. It sets `published: true` and removes every release-status block
   from `README.md`, `releases/<version>.md` and the `docs-src` pages (the "not released yet" sentences).
3. Update "Latest release" in `README.md` to the new version.
4. Build, check and commit as in step 1.6, with the message
   `site: release <version> is published (stable channel -> <version>)`.

## Writing "not released yet"

A sentence in a docs page that is only true before a release goes inside the markers, inline, so the publish
step removes exactly that text:

```markdown
This page covers 0.3.2. <!-- release-status:start -->0.3.2 is not released yet. <!-- release-status:end -->Items marked ...
```
