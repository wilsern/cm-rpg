# GitHub, PWA and release procedure

## Versions

- `BUILD.version` in `build-info.js` (and `package.json`) on every published build, for example `2.5.1`.
  Name pre-releases so they sort after the previous one.
- The service worker caches as `cm-rpg-<version>`; a new version means a new cache and the in-game update prompt.
- Two tablets must run the same protocol version; tell the parent to reload both.

## Release steps

1. All tests pass (`npm test`).
2. `node tools/make-precache.mjs` (the check fails the deploy if forgotten).
3. Update `CHANGELOG.md` (newest first; the 2.2.0–2.2.2 island releases are still missing).
4. Commit with a clear message. For major work use a branch (for example `release/<name>-<version>`) and open a
   pull request: `stable-release-check.yml` runs the World 2, pet and release tests on it. Small fixes the parent
   asked for may go on `main`. Pull before pushing: other sessions push too.
5. Push `main`: `.github/workflows/pages.yml` checks the precache list and deploys GitHub Pages
   (`https://wilsern.github.io/cm-rpg/`). Confirm the run with `gh run list --limit 1`. If GitHub's deploy step
   fails with an internal error, rerun it once.
6. Tell the parent the version to look for, and what to test on the tablets.

## Beta channel

- Risky features ship first as a beta from a separate repository's Pages site (`cm-rpg-beta`), never by changing
  `cm-rpg`'s Pages settings.
- Beta isolation: save key `cm-beta-rpg-save-v2`, cache prefix `cm-beta-rpg-`, PeerJS rooms `cmrpg-beta`, "Beta" in
  the title and home-screen name. Preview shortcuts (such as entering World 2 early) are beta build flags only.
- Never merge a beta release branch into `main`; port the feature and run the production tests.

## Rollback

- Every release is a commit; roll back with `git revert <commit>` and push (a new version number), never by
  force-pushing over history.
- Saves are forward-compatible by design; if a release changed save data, the revert must keep reading the new
  fields (or migrate back) — check before reverting.

## Notes

- The whole repository is published by Pages (`path: .`), including `docs/` and this skill folder; never commit
  secrets.
- Hosting on a Synology NAS is possible later (static files plus optional PeerServer) but is not set up; plan it
  with the parent first.
