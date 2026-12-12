# RE-05 · The King's Discipline

Use this guide on draft PR #165. Aim for 1–3 minutes of focused local work. The clock is a planning target. Finish the necessary reproduction even if it takes longer. GitHub runs the complete suite for every finished batch.

## Pick the checks before editing

Read the diff against the actual previous branch tip. Name the user action or invariant that could break and identify its callers, including browser journeys. For a bug, reproduce the original failure first when possible. Keep the input and rejection reason. Combine the relevant rows for a mixed change.

| Change | Local checks | When to expand |
|---|---|---|
| Prose or links | Check changed links, commands, claims and whitespace. Inspect the diff for unexpected files. | API docs, AGENTS.md and completion markers trigger full hosted qualification. Verify executable examples against current code. |
| Tests or fixtures | Run each new or edited case. For a new assertion, confirm it catches the bad result. Check registration against the [additive rules](../checkpoints/routine-test-routing.md). | For shared helpers, trace all consumers and replay the affected branches. For inventory or scheduling edits also use the planner below. |
| UI, controls or rendering | Build and verify the offline HTML. Exercise the changed gesture and cancellation or rejection in a mounted browser. Check visible output and underlying state. | Repeat in both Chromium and Firefox for shared dialogs, file handling or engine differences. Include dependent journeys even when their files did not change. |
| Saves, recovery or history | Round-trip a Schema 12 city. Compare accepted state after Undo and Redo. Try invalid input and cancellation and check the original city and history survive. | Reproduce the actual scale and sequence for capacity, recovery or replay defects. Check both recovery generations if affected. Keep older schemas rejected. |
| Geometry, access or engine | Test one accepted edit and the nearest refused boundary. Check exact geometry, access and unchanged state after refusal. | For scale, budget, indexing or performance changes use the affected real layout and workload, including 2K where relevant. Record timing separately from correctness. |
| CI, routing or evidence | Run focused routing tests, then the exact planner below. Check expected assignments and exercise a failure such as a missing receipt or wrong attempt. | For aggregator changes replay relevant retained artifacts with their original identity and compare outputs. For changes to workflow execution inspect the hosted result. |

For example, a dirty-city confirmation can interrupt an otherwise valid Restore. Start with a dirty city, cancel and compare state, then explicitly discard and verify the intended city opened. Follow the retained Canvas recovery callers U08, AU09, TB09, SP09, BT09 and CT09 for a shared Restore change. Keep latest and previous comparisons in both engines. For a 2K reopen failure, reopen that actual save. A small generated city cannot establish the fix.

## Run the smallest useful selection

From the repository root using Node 22 or newer, choose the relevant example. Match the workflow's pinned toolchain when investigating environment differences.

```sh
# Routing and completion
node --test --test-name-pattern='^(Push routing|Ordinary push routing|Completed batches|Completed campaigns|Swift Messenger scopes)' tests/native-browser-tiers.test.js

# Road width and near misses
node --test --test-name-pattern='^road occupancy' tests/native-world-geometry.test.js

# Sparse functional building regression at scale
node --test --test-name-pattern='^RFS-03 admitted 2K sparse' tests/native-functional-assets-2k.test.js

# Offline build when product or build inputs change
npm run build && npm run verify
```

Check that the intended titles actually ran and passed. A zero-match filter can exit successfully. If the behavior crosses suites, add the relevant cases. Avoid repeating an unchanged passing selection or running npm run check by default. Rerun affected checks after a fix. If the surface is unclear, widen the selection and describe the gap.

## Check a pending push locally

Use a clean tracked checkout of the proposed commit. Set BEFORE to the verified pre-push PR head, including for a multi-commit push. This Bash example models an ordinary or completed Scout push. Run it for CI changes and when routing is uncertain. Local IDs are placeholders and confer no hosted credit.

```bash
(
  set -eu
  : "${BEFORE:?Set BEFORE to the full previous branch SHA}"
  git diff --exit-code HEAD --
  git merge-base --is-ancestor "$BEFORE" HEAD
  export GITHUB_REF_NAME=feature/new-world-native-foundation
  test "$(git branch --show-current)" = "$GITHUB_REF_NAME"
  work=$(mktemp -d)
  trap 'rm -rf "$work"' EXIT
  unset GITHUB_OUTPUT
  export BEFORE GITHUB_EVENT_NAME=push GITHUB_RUN_ID=1 GITHUB_RUN_ATTEMPT=1
  export GITHUB_EVENT_PATH="$work/event.json" MAPPO_SUCCESSOR_TIER=scout
  export GITHUB_SHA=$(git rev-parse HEAD)
  node --input-type=module <<'JS'
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
const {BEFORE:before,GITHUB_SHA:id,GITHUB_REF_NAME:branch,GITHUB_EVENT_PATH:path}=process.env
const message=execFileSync('git',['show','-s','--format=%B',id],{encoding:'utf8'})
writeFileSync(path,JSON.stringify({before,after:id,ref:'refs/heads/'+branch,head_commit:{id,message}}))
JS
  node scripts/development/native-fast.mjs plan "$work/route.json"
  case "$(node -p 'require(process.argv[1]).mode' "$work/route.json")" in
    complete) node scripts/development/native-successor-regression.mjs plan "$work/full.json" ;;
    fast) echo "Fast route confirmed. Full planner does not apply." ;;
    *) exit 1 ;;
  esac
)
```

Inspect the route reason, paths, selected tests and browser scope. The full planner checks inventory only on the complete route. It rejects fast pushes by design. Investigate unexpected omissions or escalation. Never trim the comparison range to get a faster result.

## Hand off to GitHub

Ordinary pushes use [change-relevant checks](royal-express-re03.md) and Security Sentinel. Preserve automatic escalation for sensitive and unknown changes. Saves, history and geometry require full qualification before acceptance. Mark a completed batch with `[native-batch]`. Keep 16 Node shards, 23 browser workers and the independent combined result on the same source, run and attempt. Check Fast Checks and Security Sentinel separately. Leave Grand, activation, release and merge to their own approvals.

Report the commit, risk, commands or journeys, matched counts, fixtures, engines, elapsed time and any untested behavior. Link the hosted run and distinguish pending from passed. On failure retain the failing case and artifacts, reproduce the smallest faithful sequence and rerun it after correction. Never relax a deadline, discard an assertion or substitute a previous green run.

## Entry measurement

[RE-04](https://github.com/xbwtyz/Mappo/actions/runs/48904690958) passed 41/41 jobs at `4c754c6`. On December 12 UTC the plan upload ended at 00:18:10 and the combined job finished at 00:28:37 (10m 27s). Independent verification took 28s versus 67s in the [RE-02 baseline](royal-express-re04.md). This single comparison leaves repeatability and runner cost open for RE-06.
