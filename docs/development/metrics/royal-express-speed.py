"""Offline Scout capacity search. No hosted jobs or changes to workflow configuration."""
import csv
import runpy
import sys
from pathlib import Path
from statistics import mean, median

root = Path(__file__).resolve().parent
scale = runpy.run_path(str(root / 'royal-express-scale.py'))
model, jobs, batches, runs, node, browser, home, times = (
    scale[key] for key in 'model jobs batches runs node browser home duration'.split())
fit = range(5)
# All measured groups retain their identities. The two API journeys each
# become two ordered 15-case slices. The first retains the mixed controls.
work = dict(times)
base = home.copy()
for engine in ('firefox', 'chromium'):
    lane = 'current-api-' + engine
    key = (lane, engine, 'qualifyCurrentApi')
    del base[key], work[key]
    for part, fraction in [('01-15+mixed', .6), ('16-30', .4)]:
        k = (lane, engine, 'qualifyCurrentApi/' + part)
        work[k] = [t * fraction for t in times[key]]
        base[k] = lane
assert len(work) == 179
for i in range(6):
    assert abs(sum(t[i] for t in times.values()) - sum(t[i] for t in work.values())) < 1e-6

flex = scale['movable'] | {k for k in work if k[2] == 'qualifyBridgeMatrixBrowser'}
pinned = {k: b for k, b in base.items() if k not in flex}
for k in pinned:
    if k[2].endswith('/16-30'):
        pinned[k] = 'api-second-' + k[1]
    if k[2] == 'scoutSession' and k[1] == 'chromium':
        pinned[k] = 'scout-chromium'
assert len(set(pinned.values())) == 26 and set(browser) <= set(pinned.values())
weights = {k: mean(work[k][:5]) for k in work}
overhead = [model['extra_cost'](j, browser) for j in jobs]


def place(width):
    # Retain setup and the unmeasured time from each original worker.
    destinations = dict(pinned)
    engines = {**scale['engines'], 'scout-chromium': 'both',
               'api-second-firefox': 'both', 'api-second-chromium': 'both'}
    load = {b: mean(model['finish'](i, b) - sum(work[k][i] for k in work if base[k] == b)
                    for i in fit) for b in browser}
    for b in sorted(set(pinned.values()) - set(browser)):
        load[b] = mean(model['new_finish'](i, 5) for i in fit) + (10 if b.startswith('api-') else 0)
    for k, b in pinned.items():
        load[b] += weights[k]
    for index in range(width - 26):
        load[f'worker-{index+1:03}'] = mean(model['new_finish'](i, 5) for i in fit)
    for k in sorted(flex, key=lambda k: (-weights[k], k)):
        b = min((b for b in load if engines.get(b, k[1]) == k[1]), key=lambda b: (load[b], b))
        engines[b] = k[1]
        destinations[k] = b
        load[b] += weights[k]
    assert all(engines[destinations[k]] == k[1] for k in flex)
    assert set(load) == set(destinations.values()) and destinations.keys() == work.keys()
    return destinations


def replay(i, assignment, n, stress=False):
    # Preserve paired Node costs and each run's observed final verification.
    bins = scale['pairs'] if n == 8 else model['pack_node'](16)
    _, cost, _, node_finish = model['replay'](i, bins, home, stress)
    ends = {b: model['finish'](i, b) for b in browser}
    for b in sorted(set(assignment.values()) - set(browser)):
        cushion = (25 if stress else 5) + ((25 if stress else 10) if b.startswith('api-') else 0)
        ends[b] = model['new_finish'](i, cushion)
        cost += overhead[i] + cushion
    for k, b in assignment.items():
        t = work[k][i]
        if stress and k[2].startswith('qualifyCurrentApi/'):
            # Sensitivity to more work remaining with the mixed controls.
            diff = times[k[0], k[1], 'qualifyCurrentApi'][i] * .15
            t += diff if k[2].endswith('mixed') else -diff
        if b != base[k]:
            ends[base[k]] -= t
            ends[b] += t * (1.1 if stress else 1)
            cost += .1 * t if stress else 0
    ends['node'] = node_finish
    last = max(ends, key=ends.get)
    return round(ends[last] + int(runs[batches[i]]['tailS']), 3), round(cost / 60, 3), last


def main(out):
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    for width in range(26, 129):
        dest = place(width)
        for n in (8, 16):
            assert n + width <= 200
            for i, tag in enumerate(batches):
                wall, cost, last = replay(i, dest, n)
                slower, more, _ = replay(i, dest, n, True)
                rows.append([n+width, n, width, tag, wall, cost, last, slower, more])
    # Compare the base and stressed finish for every observed run.
    # Among tied schedules prefer fewer physical workers.
    def score(n, width):
        g = [r for r in rows if r[1:3] == [n, width]]
        assert len(g) == 6
        return (max(r[4] for r in g), sum(r[4] for r in g),
                max(r[7] for r in g), sum(r[7] for r in g), n + width)

    n, width = min(((n, w) for n in (8, 16) for w in range(26, 129)),
                   key=lambda pair: score(*pair))
    selected = place(width)
    print('Selected Node and browser counts', n, width)
    # A whole playability scene is a lower bound when its job can shed all companions.
    for i in range(6):
        floor = max(model['finish'](i, b) - sum(times[k][i] for k in home
                    if home[k] == b and k[2] != 'runPlayabilityScenes')
                    for b in browser if b.startswith('current-playability-'))
        assert replay(i, selected, n)[0] == round(floor + int(runs[batches[i]]['tailS']), 3)
    with (out / 'royal-express-speed-map.csv').open('w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow('original engine group part paired proposed receipt'.split())
        for k in sorted(selected):
            title, _, part = k[2].partition('/')
            old = (k[0], k[1], title)
            w.writerow([*old, part or 'whole', scale['trial'][old], selected[k],
                        model['ledger'][old]['scheduledReceipt']])
    with (out / 'royal-express-speed.csv').open('w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow('workers node browser batch wallS runnerMin last stressS stressRunnerMin'.split())
        w.writerows(rows)
    for n in (8, 16):
        for width in range(26, 129):
            group = [r for r in rows if r[1:3] == [n, width]]
            if n + width in [41, 46, 48, 56, 64, 80, 96, 128, 136] or width == 128:
                print(n+width, n, width, median(r[4] for r in group[:5]), group[-1][4],
                      median(r[5] for r in group[:5]), max(r[7] for r in group))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
