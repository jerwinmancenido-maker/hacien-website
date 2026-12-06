# HACIEN Website — Releases

One entry per live deploy, newest first. Every deploy ships under a version with a note (Jerwin's rule, 2026-12-01).

## v9.5 — 2026-12-06
- PRs: #126 "fix(chat): CHATFIX-002 — need-field itemisation, no-re-ask, replace-once + fallback wording" (PR head 87df81aa19c32ed8d74ee8949e4ef2d674e2af49; squash-merged as dfee805819169035104a29222b1ab42741d90db2)
- Head (main): dfee805819169035104a29222b1ab42741d90db2
- Deployed: 2026-12-06 — Hostinger deployment 01a24add-3041-7087-9410-5ebff3adc78f, started 18:18:59 PHT, completed 18:21 PHT, Completed + Current (manual hPanel Git deploy on Jerwin's go — auto-deployment confirmed OFF before redeploying)
- Added: none
- Changed: the AI chat's unavailable-fallback message (components/AiChat.tsx) — now "Chat is briefly unavailable — please email sales@haciensolutions.com and we will reply within 1 business day."
- Fixed: CHATFIX-002 — how the AI chat maintains the visitor's item list (the need field): every named item is kept as its own line with its quantity and key specs (no folding several items into one group clause, no silent drops); before the summary, the assistant checks the visitor's messages against the list line by line, and a genuinely unclear item is asked about in one short question first with the summary held back; a quantity or detail already given is never asked again; when the visitor changes a value, the list is rewritten so the new value appears exactly once and the old value is gone. Also: the review card can no longer open on the same turn the assistant asks a clarifying question — runTurn's readiness now carries the same replyAsksVisitor conjunct the parse layer already applied (app/actions/ai-chat.ts). Prompt rules in lib/ai/knowledge.ts; regression walks pinned in tests/web/ai-chat.spec.ts + tests/web/ai-chat-eval.spec.ts (PR diff: 5 files, +220/−3)
- Removed: none
- Release gate: full gate at the exact shipping head (lint 0 · tsc 0 · build 0 · tests 669/669, 66 files); the tree at the shipping head is identical to PR head 87df81aa; live smoke PASS (/, /brands, /products, /contact, /track, /c/2611001 all render; footer sales@ present; BIR RSN line exact); live chat walk PASS on conversation behaviour (two items handled separately, no re-ask, quantities kept — the review card shows the need field as one paragraph with items separated by "; ", the field's stored format; display nuance only, not a send failure)
- Known issue (not part of this release): the chat send path is still down (submissions fail — the lead chain's API address no longer resolves); the repair is connect-direct, the website repointed at the ERP's own API, in build on the ERP lane
- Tag: v9.5 (on the merge commit dfee805819169035104a29222b1ab42741d90db2)
- Rollback target: v9.4 (92af72541e6944a5af5ca8164a97d7f082d12077)

## v9.4 — 2026-12-06
- PRs: #122 "fix(deps): bump minimatch 11.0.8 to 11.0.10 (GHSA-3924-r96c-gp9w)" (PR head 3225cbd02435cdb17523f02f3ef7243a72874fb9; squash-merged as 136791e94c937daace857a45595155c1290790b5) · #123 "fix(security): classify IPv4-mapped/compatible IPv6 and CGNAT as private in SSRF guard (#1671)" (PR head cd208bc892ecdedbd2b59e5300eda6848a35291c; squash-merged as 194401ed4314a35013b90f759acbd9ee945a94fd) · #124 "fix(security): track limiter evicts only expired entries, fails closed at cap (#1672)" (PR head 0a8769976e4eea0997310a6b5c8c66aa6db257e1; squash-merged as 92af72541e6944a5af5ca8164a97d7f082d12077)
- Head (main): 92af72541e6944a5af5ca8164a97d7f082d12077
- Deployed: the commit first became the Current deployment on 2026-12-06 02:41 PHT via Git auto-deployment (Hostinger deployment 01a24780-a670-702a-ab66-221a6345ad26, started 02:39:03 PHT); confirmed redeploy on Jerwin's go later the same day — Hostinger deployment 01a24a71-508c-7288-8dd9-c94c71d6b993, started 16:21:09 PHT, completed 16:23 PHT, Completed + Current, build log clean (manual hPanel Git deploy)
- Auto-deployment note: hPanel showed "Auto-deployment is on" during this deploy, contrary to the OFF state set on 2026-12-01 and verified at the v9.2 and v9.3 deploys. When it was switched back on is unknown; the toggle was left exactly as found and the state reported to Jerwin with this release.
- Added: none
- Changed: none (no visible site changes — all three fixes are internal security hardening)
- Fixed: (1) SSRF — the company-lookup address check now unwraps IPv4-mapped and IPv4-compatible IPv6 spellings and covers CGNAT 100.64.0.0/10, via a new address value object (lib/security/ip-address.ts); (2) track rate limiter — eviction now removes only expired entries, so a flood of fresh keys can no longer reset an exhausted allowance; at cap the new key is refused instead; (3) minimatch 11.0.8 → 11.0.10 in package-lock.json (GHSA-3924-r96c-gp9w; dev-only dependency — production audit 0 vulnerabilities before and after)
- Removed: none
- Review Board: run 126 — findings #1671 (SSRF), #1672 (track limiter), #1673 (minimatch) all closed FIXED
- Release gate: full gate at the exact shipping head (lint 0 · tsc 0 · build 0 · tests 664/664, 66 files); live smoke PASS (key pages 200, footer sales@ + BIR RSN markers, calling card + vCard, chat gate rendered with the exact agreement line)
- Tag: v9.4 (on the merge commit 92af72541e6944a5af5ca8164a97d7f082d12077)
- Rollback target: v9.3 (9d790b4e85dec235e82103ecf76edbe05b1b30a9)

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
