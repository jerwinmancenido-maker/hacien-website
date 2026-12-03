# HACIEN Website — Releases

One entry per live deploy, newest first. Every deploy ships under a version with a note (Jerwin's rule, 2026-12-01).

## v9.3 — 2026-12-03
- PR: #120 "fix: bump minimatch to 11.0.8 in lockfile (GHSA-cf2h-pxjq-68xw)" (PR head 20eae45bdce18e461dd6f7da89eebf28821c82c0; merged as 9d790b4e85dec235e82103ecf76edbe05b1b30a9)
- Head (main): 9d790b4e85dec235e82103ecf76edbe05b1b30a9
- Deployed: commit first became the Current deployment on 2026-12-02 14:02 PHT (per hPanel's record); confirmed redeploy on Jerwin's go on 2026-12-03 — Hostinger deployment 01a23c81-37c1-730c-931b-e6e82e8ad473, started 23:23:51 PHT, completed 23:25 PHT, Completed + Current, build log clean (manual hPanel Git deploy — auto-deployment is OFF)
- Added: none
- Changed: none
- Fixed: minimatch 11.0.5 → 11.0.8 in package-lock.json (GHSA-cf2h-pxjq-68xw, GHSA-c859-jr93-m5j4, GHSA-hqmv-qgp3-jx75; dev-only dependency — the deploy's build log shows the live-installed tree down to 3 high, the parked prisma → @prisma/config → effect chain only, so the minimatch advisories are cleared live; production audit 0 vulnerabilities before and after). Site code unchanged.
- Removed: none
- Review Board: run 114 — finding dep-minimatch-11.0.5 (board id 1569) closed FIXED
- Tag: v9.3 (on the merge commit 9d790b4e85dec235e82103ecf76edbe05b1b30a9)
- Rollback target: v9.2 (857b1f505cd0bf029b6a1a9dfb9f8d48bd1ddfb6)

## v9.2 — 2026-12-02
- PR: #118 "fix: bump cross-spawn to 7.1.2 in lockfile (GHSA-ghv9-86vm-4v8m)" (PR head affba4646eaf789b63b5d0cb4730f7181bf03025; squash-merged as 857b1f505cd0bf029b6a1a9dfb9f8d48bd1ddfb6)
- Head (main): 857b1f505cd0bf029b6a1a9dfb9f8d48bd1ddfb6
- Deployed: 2026-12-02 13:01 PHT (Hostinger deployment 01a2351e-c75f-7386-ad43-7f7f5d35f532; manual hPanel Git deploy — auto-deployment is OFF)
- Added: none
- Changed: none
- Fixed: cross-spawn 7.0.6 → 7.1.2 in package-lock.json (GHSA-ghv9-86vm-4v8m, Windows batch-file command injection; dev-only dependency — production audit 0 vulnerabilities before and after)
- Removed: none
- Review Board: run 114 — DELTA-COMPLETE, panel 9.6
- Tag: v9.2 (on the merge commit 857b1f505cd0bf029b6a1a9dfb9f8d48bd1ddfb6)
- Rollback target: v9.1 (584409715c0c9ab212c3b1bb51b418fa05bde981)

## v9.1 — 2026-12-01
- PR: #116 "Add sales@ alongside info@ on /contact and footer"
- Head (main): 584409715c0c9ab212c3b1bb51b418fa05bde981
- Deployed: 2026-12-01 01:34 PHT (Hostinger deployment 01a22d80-3923-72c6-86df-b20b06082863; Git auto-deploy triggered by the merge to main)
- Added: sales@haciensolutions.com shown alongside info@haciensolutions.com on the /contact page and in the site footer.
- Changed: none
- Fixed: none
- Removed: none
- Rollback target: v9.0 (4b6e0ad224a407daf989387eaccdac89432c3034)

## v9.0 — 2026-11-30
- PRs: #106–#115 (the 9.0 cycle: brands catalogue, full-dark restyle, legal updates, workspace posture, form + print fixes, counter hardening)
- Head (main): 4b6e0ad224a407daf989387eaccdac89432c3034
- Deployed: 2026-11-30 ~12:04 PHT (CTO via hPanel)
- Recorded retroactively on 2026-12-01 when the versioning rule was adopted; this entry summarises the cycle from the deploy record.
- Rollback target: 300aaba9b07b5a1eb311b3f42cdc71ecc02d39a6 (the Nov 12 build)
