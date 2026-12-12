"""Offline RE-07 replay. Python 3.11+, standard library. No CI or network calls."""
import csv
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path
from statistics import mean, median

if not __debug__:
    raise RuntimeError('Model requires input checks. Run without -O.')

root = Path(__file__).resolve().parent
batches = [f'RE-0{i}' for i in range(2, 7)]
fit = range(4)  # Reserve the last run for a chronological check.


def read(name):
    with (root / f'royal-express-{name}.csv').open() as f:
        return list(csv.DictReader(f))


def keyed(rows, key):
    result = {key(x): x for x in rows}
    assert len(rows) == len(result)
    return result


def timestamp(t):
    return datetime.fromisoformat(t).timestamp()


runs = keyed([x for x in read('re06-runs') if x['batch'] in batches], lambda x: x['batch'])
assert list(runs) == batches and len({x['html'] for x in runs.values()}) == 1
all_jobs = read('re06-jobs')
jobs = []
for tag, r in runs.items():
    assert (r['result'], r['tier'], r['attempt']) == ('success', 'scout', '1')
    lane = keyed([j for j in all_jobs if j['batch'] == tag], lambda j: j['lane'])
    assert len(lane) == 41 and len({j['job'] for j in lane.values()}) == 41
    for j in lane.values():
        assert all(r[k] == j[k] for k in ('source', 'attempt', 'run', 'tier', 'result'))
        assert timestamp(j['finish']) - timestamp(j['start']) == int(j['elapsedS'])
    assert sum(int(j['elapsedS']) for j in lane.values()) == int(r['runnerS'])
    jobs.append(lane)

node = [f'shard {i}' for i in range(1, 17)]
browser = sorted(k for k, v in jobs[0].items() if v['engine'])
assert len(browser) == 23
assert all(set(j) == set(node + browser + ['plan', 'aggregate']) for j in jobs)
ledger = keyed(read('re02'), lambda x: (x['originalWorker'], x['engine'], x['group']))
groups = keyed(read('re06-groups'), lambda x: (x['original'], x['engine'], x['group']))
assert len(groups) == 177 and groups.keys() == ledger.keys()
home = {k: row['scheduled'] for k, row in groups.items()}
assert all(home[k] == ledger[k]['proposedWorker'] for k in groups)
managed = {k for k in groups if ledger[k]['scheduledReceipt']}
assert len(managed) == len({ledger[k]['scheduledReceipt'] for k in managed}) == 80
extended = managed | {k for k in groups if k[2] in ('qualifyFunctional2kBrowser', 'qualifyHandsOnBrowser')}
assert len(extended) == 88
duration = {k: [float(row[b + 'ms']) / 1000 for b in batches] for k, row in groups.items()}
assert all(0 <= x < 1800 for v in duration.values() for x in v)
for i, j in enumerate(jobs):
    assert Counter(home.values()) == {b: int(j[b]['groups']) for b in browser}
    for b in browser:
        residual = int(j[b]['testS']) - sum(duration[k][i] for k in groups if home[k] == b)
        assert -1.1 <= residual <= 4

# Preserve each old Node test step as one unit. Only the outer job count changes.
def pack_node(n):
    if n == 16:
        return [[k] for k in node]
    weight = {k: mean(int(jobs[i][k]['testS']) for i in fit) for k in node}
    bins = [[] for _ in range(n)]
    for k in sorted(node, key=lambda x: -weight[x]):
        min(bins, key=lambda b: sum(weight[x] for x in b)).append(k)
    assert sorted(sum(bins, [])) == sorted(node) and all(bins)
    return bins


def extra_cost(j, pool):
    return median(int(j[k]['elapsedS']) - int(j[k]['testS']) for k in pool)


def finish(i, lane):
    return timestamp(jobs[i][lane]['finish']) - timestamp(runs[batches[i]]['created'])


def new_finish(i, buffer):
    j = jobs[i]
    starts = [timestamp(j[b]['start']) for b in browser]
    return median(starts) - timestamp(runs[batches[i]]['created']) + extra_cost(j, browser) + buffer


# Fit a fixed schedule to four runs. Penalize long lanes more heavily than short ones.
def pack_browser(extra, movable):
    schedule = home.copy()
    engines = {b: jobs[0][b]['engine'] for b in browser}
    load = {b: [finish(i, b) for i in fit] for b in browser}
    arrivals = set()
    # Seed new jobs before filling spare time on existing jobs. Move each group once.
    for step in range(1 if extra else 0, extra + 1):
        new = f'extra-{step}'
        if step:
            load[new] = [new_finish(i, 5) for i in fit]
        while True:
            empty = step > 0 and new not in engines
            best = None
            for k in sorted(movable - arrivals):
                src, engine = home[k], k[1]
                for dest in ([new] if empty else sorted(engines)):
                    if dest == src or engines.get(dest, engine) != engine:
                        continue
                    delta = sum(((load[src][i] - duration[k][i]) ** 6 +
                                 (load[dest][i] + duration[k][i]) ** 6 -
                                 load[src][i] ** 6 - load[dest][i] ** 6)
                                for i in fit)
                    choice = (delta, k, dest)
                    if best is None or choice < best:
                        best = choice
            if best is None or (not empty and best[0] >= 0):
                break
            _, k, dest = best
            engines[dest] = k[1]
            arrivals.add(k)
            schedule[k] = dest
            for i in fit:
                load[home[k]][i] -= duration[k][i]
                load[dest][i] += duration[k][i]
            if step < extra:
                break
    assert set(schedule.values()) == set(engines) and len(engines) == 23 + extra
    assert all(engines[schedule[k]] == k[1] for k in arrivals)
    return schedule


def replay(i, bins, schedule, stress=False):
    j, r = jobs[i], runs[batches[i]]
    ends = {b: finish(i, b) for b in browser}
    extra = set(schedule.values()) - set(browser)
    buffer = 25 if stress else 5
    for b in extra:
        ends[b] = new_finish(i, buffer)
    runner = int(r['runnerS']) + len(extra) * (extra_cost(j, browser) + buffer)
    for k, dest in schedule.items():
        if dest != home[k]:
            t = duration[k][i]
            penalty = 0.1 * t if stress else 0
            ends[home[k]] -= t
            ends[dest] += t + penalty
            runner += penalty
    for lane in node[len(bins):]:
        runner -= int(j[lane]['elapsedS']) - int(j[lane]['testS'])
    for lane, items in zip(node, bins):
        t = sum(int(j[k]['testS']) for k in items)
        # Preserve each extra shard's measured report upload and allow one
        # second for starting a fresh invocation on the shared runner.
        penalty = sum(1 + int(j[k]['uploadS']) for k in items[1:])
        if stress and len(items) > 1:
            penalty += 0.1 * t
        runner += penalty
        ends[lane] = finish(i, lane) - int(j[lane]['testS']) + t + penalty
    last = max(ends, key=ends.get)
    wall = ends[last] + int(r['tailS'])
    if len(bins) == 16 and schedule == home:
        assert wall == int(r['turnaroundS']) and runner == int(r['runnerS'])
    return wall, runner, last, max(ends[k] for k in node[:len(bins)])


def limited(count):
    # RE-06 supplement proposal, plus one optional Chromium supplement move.
    moves = [('firefox', '08d', 'supplement'), ('firefox', '08e', 'sparse'),
             ('firefox', '09b2', 'sparse'), ('chromium', '09b2', 'sparse')]
    schedule = home.copy()
    for engine, suffix, dest in moves[:count]:
        prefix = 'palette-rp10-' + engine + '-'
        k = (prefix + 'supplement', engine, 'qualifyRcv' + suffix)
        assert k in managed and prefix + dest in browser
        schedule[k] = prefix + dest
    return schedule


def candidates():
    yield 'observed', 16, home
    for n in range(16, 5, -1):
        yield 'node-only', n, home
        yield 'three', n, limited(3)
        yield 'four', n, limited(4)
    for model, movable in [('managed', managed), ('expanded', extended)]:
        for extra in range(11):
            schedule = pack_browser(extra, movable)
            for n in range(16 - extra, 5, -1):
                yield model, n, schedule


def main(out):
    out.mkdir(parents=True, exist_ok=True)
    with (out / 'royal-express-re07.csv').open('w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow('model node browser moved batch wallS runnerS last nodeFinishS stressWallS stressRunnerS'.split())
        for model, n, schedule in candidates():
            b = len(set(schedule.values()))
            assert n + b <= 39 and schedule.keys() == home.keys()
            moved = sum(home[k] != dest for k, dest in schedule.items())
            bins = pack_node(n)
            for i, tag in enumerate(batches):
                wall, runner, last, nf = replay(i, bins, schedule)
                sw, sr, *_ = replay(i, bins, schedule, True)
                assert sw >= wall and sr >= runner
                w.writerow([model, n, b, moved, tag, round(wall, 3), runner,
                            last, nf, round(sw, 3), round(sr, 3)])


if __name__ == '__main__':
    main(Path(sys.argv[1]))
