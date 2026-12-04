# Operation Exodus — independent repository proposal (superseded)

> Owner superseded this transfer on 2026-12-02 Pacific; continue in the existing Mappo repository under [Operation Housekeeping](operation-housekeeping.md). MappoStudio is the application name. No transfer completion is claimed. The original proposal below is retained as historical context.

Owner authorized 2026-12-02 Pacific. Source: xbwtyz/Mappo, feature/new-world-native-foundation, draft PR #165. Destination: xbwtyz/Mappo-New-World. Preserve the qualified branch's entire ancestral Git history, exact committed tree and permanent IDs; no migration of Schema 11 or older saves, no release of Mappo 0.4.0 until all New World work completes. Repository separation is not a release, and does not authorize changes to legacy main.

## Ordered gates

| Gate | Work | Proof |
| --- | --- | --- |
| EX-01 | Qualified departure checkpoint | Exact-head Scout, Native Preview, draft CI green; immutable departure SHA, artifact and branch recorded |
| EX-02 | Independent repository | Empty destination, preserve history, push departure to a baseline branch/main and existing development branch; compare head and tree SHAs; source refs unchanged |
| EX-03 | CI and governance | Review repo-specific URLs, branch filters, exact-head admission, permissions, cache and artifact paths, secrets/settings; no Pages deployment, tags or release; use draft qualification branch |
| EX-04 | Legacy dependency inventory | Audit imports, build dependencies, tests and research; identify necessary historical material vs removable runtime; no bulk deletion until qualified dependency proof |
| EX-05 | Structure and documentation | Separate legacy/historical vs active native docs, preserve history and citations, update AGENTS and development guides and canonical repo links; bounded batches |
| EX-06 | Independent baseline qualification | Existing Scout and Native Preview, draft PR, exact-head verified and playable artifact from destination; retain strict defaults and current treasury |
| EX-07 | Resume New World | Reconcile outstanding campaign plan, U-09B onward; retain full New World release gate |

## Initial transfer constraints

Use an independent empty repository, not a fork. Existing Git history is preserved by normal clone/push (not a ZIP snapshot). Do not use mirror push, force push or delete the source branch. Only the ancestral commits reachable from the qualified departure branch are required, not all source branches or tags. Source repository is public; destination visibility is owner-controlled. Use matching branch name initially to preserve routing until EX-03. GitHub repository settings, secrets, PRs, issues, workflow run records and expiring uploaded artifacts are not transferred by Git; retain evidence links to the old repository. No secret material should be copied into tracked files. No automatic legacy archive/rename. Inspect existing workflows before enabling destination Actions to prevent accidental release/deployment.

Initial connector supports existing-repository reads and Git object/ref writes, but not independent repository creation or cross-repository Git pack transfer. Owner may create the empty destination and perform ordinary Git push using their authenticated Git client. Reconnect/authorize destination for subsequent development. Do not claim migration until refs and content are verified.

EX-01 pending corrective Scout. EX-02–EX-07 pending. Continue only after exact departure qualification.

EX-01 ultimately qualified at `032ee6956bf0c66f281f71fbdd90d885a1301c68` (Scout 18/18, Native Preview and draft CI passed). EX-02 onward superseded, not completed.
