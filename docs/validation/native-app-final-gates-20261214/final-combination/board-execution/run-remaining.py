import json
import os
from pathlib import Path
import subprocess
import time

root = Path('/home/agent/bw-pico2-gpio-proof-17864')
current = Path('/home/agent/bw-pico2-current-proof-17864')
source = '/home/agent/bw-board-pico2-gpio-17864'
env = dict(os.environ, BW_BOARD_SOURCE=source,
           NODE_OPTIONS='--experimental-loader=' + str(root / 'board-loader.mjs'))
first = json.loads((root / 'new-matrix-results.json').read_text())
done = {(r['route'], r['language']): r for r in first if r['exit'] == 0}
results = []

def run(args, cwd, out, err, environment=env, timeout=240):
    start = time.monotonic()
    with out.open('wb') as stdout, err.open('wb') as stderr:
        try:
            code = subprocess.run(['node', *args], cwd=cwd, env=environment,
                                  stdout=stdout, stderr=stderr, timeout=timeout).returncode
        except subprocess.TimeoutExpired:
            code = 124
    return {'exit': code, 'seconds': round(time.monotonic() - start, 3),
            'command': ['node', *args], 'stdout': str(out), 'stderr': str(err)}

for lang in ['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal']:
    base = 'overlay/scratch-gui/native-examples/'
    routes = [
        ('pico-gpio-motor', 3, ['scripts/verify-crisplib-gpio-motor-firmware.mjs', base + 'crisplib-pico-gpio-motor/' + lang + '.uf2']),
        ('pico2-gpio-motor', 4, ['scripts/verify-crisplib-gpio-motor-firmware.mjs', base + 'crisplib-pico2-gpio-motor/' + lang + '.elf', 'pico2']),
        ('pico2-l293d', 3, ['scripts/verify-crisplib-l293d-firmware.mjs', base + 'crisplib-pico2-l293d/' + lang + '.elf', 'pico2']),
        ('pico2-gpio-peripherals', 5, ['scripts/verify-crisplib-gpio-peripherals.mjs', 'pico2', base + 'crisplib-pico2-gpio-peripherals/' + lang + '.elf'])
    ]
    for kind, cases, args in routes:
        if (kind, lang) in done:
            row = done[(kind, lang)]
        else:
            name = 'serial-' + kind + '-' + lang
            row = {'route': kind, 'language': lang, 'cases': cases,
                   **run(args, root, root / 'gpio-routes' / (name + '.json'), root / 'gpio-routes' / (name + '.log'))}
            print(json.dumps(row), flush=True)
        results.append(row)
        (root / 'new-matrix-final.json').write_text(json.dumps(results, indent=2) + '\n')
        if row['exit']:
            raise SystemExit(1)
print(json.dumps({'newRoutes': len(results), 'newScenarios': sum(r['cases'] for r in results), 'failures': 0}), flush=True)

row = run(['scripts/verify-crisplib-display-sensor-servo-matrix.mjs', 'pico2'], current,
          current / 'current-matrix.jsonl', current / 'current-matrix.log', timeout=900)
(current / 'current-matrix-exit.json').write_text(json.dumps(row, indent=2) + '\n')
print(json.dumps({'currentMatrix': row}), flush=True)
if row['exit']:
    raise SystemExit(1)
summary = json.loads((current / 'current-matrix.jsonl').read_text().splitlines()[-1])
assert summary == {'routes': 25, 'cases': 130, 'failures': 0}, summary
print(json.dumps(summary), flush=True)

negative = dict(env, BW_ADAPTER_CONTROL=str(root / 'old-labwired-adapter.js'))
row = run(['scripts/verify-crisplib-display-sensor-servo.mjs', 'pico2', 'bmp280',
           'overlay/scratch-gui/native-examples/crisplib-pico2-bmp280/ack-basic.elf'],
          current, current / 'old-adapter-bmp280.json', current / 'old-adapter-bmp280.log', negative)
(current / 'old-adapter-bmp280-exit.json').write_text(json.dumps(row, indent=2) + '\n')
print(json.dumps({'oldAdapterActualControl': row}), flush=True)
