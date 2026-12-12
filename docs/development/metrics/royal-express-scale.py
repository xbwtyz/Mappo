"""Replay Scout schedules locally. Uses the RE-07 model and a sixth qualification."""
import csv
import json
import runpy
import sys
from pathlib import Path
from statistics import mean

root = Path(__file__).resolve().parent
model = runpy.run_path(str(root / 'royal-express-re07.py'))
browser, node, home, duration, jobs, batches, runs, stamp = (
    model[k] for k in 'browser node home duration jobs batches runs timestamp'.split())
trial = model['limited'](4)
pairs = model['pack_node'](8)
assert pairs == [[f'shard {a}', f'shard {b}'] for a, b in
                 [(1, 9), (14, 5), (11, 13), (6, 16), (8, 10), (2, 12), (3, 4), (15, 7)]]


def add_check():
    data = json.loads((root / 'royal-express-scale-re07.json').read_text())
    j = data.pop('jobs')
    assert data['run'] == 48911113734 and data['attempt'] == 1
    assert data['source'] == '258151f5430f8b080091c73b76d2e606675c1460'
    assert data['html'] == runs['RE-02']['html']
    assert set(j) == set(jobs[0]) and len({row['job'] for row in j.values()}) == 41
    for row in j.values():
        assert stamp(row['finish']) - stamp(row['start']) == row['elapsedS']
    observed = [(b, e, g, t) for b in browser for e, g, t in j[b]['groups']]
    times = {(b, e, g): t / 1000 for b, e, g, t in observed}
    assert len(observed) == len(times) == len(home) == 177
    for k, lane in home.items():
        sec = times.pop((lane, k[1], k[2]))
        assert 0 <= sec < 1800
        duration[k].append(sec)
    for b in browser:
        assert -1.1 <= j[b]['testS'] - sum(t / 1000 for _, _, t in j[b]['groups']) <= 4
    end = stamp(j['aggregate']['finish'])
    data.update(runnerS=sum(r['elapsedS'] for r in j.values()),
                turnaroundS=end - stamp(data['created']),
                tailS=end - max(stamp(j[b]['finish']) for b in browser + node))
    jobs.append(j)
    batches.append('RE-07')
    runs['RE-07'] = data


add_check()
fit = range(5)
# Keep mixed input with API, both Scout sessions together and each scene intact.
# Allow the six additional API checks per engine to move as complete journeys.
movable = model['extended'] | {k for k in home if k[0].startswith('current-api-')
                               and k[2] not in ('currentMixedInput', 'qualifyCurrentApi')}
assert len(movable) == 100
fixed = home.keys() - movable
assert set(home[k] for k in fixed) == set(browser)
weights = {k: mean(duration[k][:5]) for k in home}
engines = {b: jobs[0][b]['engine'] for b in browser}


def place(width):
    # Fill the shortest compatible lane first. A new lane takes its first group's engine.
    assignment = {k: home[k] for k in sorted(fixed)}
    active = engines.copy()
    load = {b: mean(model['finish'](i, b) - sum(duration[k][i] for k in sorted(movable)
                    if home[k] == b) for i in fit) for b in browser}
    for n in range(width - len(browser)):
        load[f'extra-{n+1:03}'] = mean(model['new_finish'](i, 5) for i in fit)
    for k in sorted(movable, key=lambda k: (-weights[k], k)):
        b = min((b for b in load if active.get(b, k[1]) == k[1]),
                key=lambda b: (load[b], b != trial[k], b))
        active[b] = k[1]
        assignment[k] = b
        load[b] += weights[k]
    assert all(active[assignment[k]] == k[1] for k in movable)
    assert set(assignment.values()) == set(load)
    return assignment


def compact(width, reserve=0):
    # Use the finish of the slowest fixed lane in each fit run as a packing target.
    # Keep previous placements where possible, including intentional cross-engine imagery.
    schedule = {k: home[k] for k in sorted(fixed)}
    active = engines.copy()
    load = {b: [model['finish'](i, b) - sum(duration[k][i] for k in sorted(movable)
                if home[k] == b) for i in fit] for b in browser}
    target = [max(v[i] for v in load.values()) - reserve for i in fit]
    for n in range(width - len(browser)):
        load[f'extra-{n+1:03}'] = [model['new_finish'](i, 5) for i in fit]
    for k in sorted(movable, key=lambda k: (-weights[k], k)):
        def rank(b):
            gaps = [load[b][i] + duration[k][i] - target[i] for i in fit]
            return (max(0, max(gaps)), b != trial[k], max(gaps), b)
        b = min((b for b in load if active.get(b, k[1]) == k[1] or b == trial[k]), key=rank)
        active.setdefault(b, k[1])
        schedule[k] = b
        for i in fit:
            load[b][i] += duration[k][i]
    assert set(schedule.values()) == set(load)
    return schedule


def ceiling():
    # Sensitivity only. Even individual Law checks get their own jobs here.
    assignment = {}
    for k, b in home.items():
        pinned = (b == 'scout' or k[2] in ('currentMixedInput', 'qualifyCurrentApi',
                  'runPlayabilityScenes', 'qualifyCurrentBlockers', 'qualifyRoyalLawBrowser',
                  'qualifyRp10Primary', 'qualifyRp10Supplement'))
        assignment[k] = b if pinned else 'isolated-' + str(len(assignment))
    assert set(browser) <= set(assignment.values()) and len(set(assignment.values())) == 173
    return assignment


def options():
    yield 'observed', home
    yield 'paired', trial
    for width in [*range(23, 45), 48, 56, 64, 80, 96, 112]:
        yield 'balance', place(width)
        if width <= 40:
            yield 'compact', compact(width)
            yield 'reserve', compact(width, 40)
    yield 'isolate', ceiling()


def main(out):
    out.mkdir(parents=True, exist_ok=True)
    proposed = compact(33, 40)
    assert sum(proposed[k] != trial[k] for k in proposed) == 79
    with (out / 'royal-express-scale-map.csv').open('w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow('original engine group receipt paired proposed'.split())
        for k in sorted(home):
            w.writerow([*k, model['ledger'][k]['scheduledReceipt'], trial[k], proposed[k]])
    with (out / 'royal-express-scale.csv').open('w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow('scenario node browser batch wallS runnerS last nodeFinishS stressWallS stressRunnerS'.split())
        for name, schedule in options():
            width = len(set(schedule.values()))
            assert schedule.keys() == home.keys() and width + 16 <= 200
            for n in ([16] if name == 'observed' else [8, 16]):
                bins = pairs if n == 8 else model['pack_node'](16)
                for i, tag in enumerate(batches):
                    wall, cost, last, nf = model['replay'](i, bins, schedule)
                    sw, sc, *_ = model['replay'](i, bins, schedule, True)
                    assert sw >= wall and sc >= cost
                    w.writerow([name, n, width, tag, round(wall, 3), cost, last,
                                nf, round(sw, 3), round(sc, 3)])


if __name__ == '__main__':
    main(Path(sys.argv[1]))
