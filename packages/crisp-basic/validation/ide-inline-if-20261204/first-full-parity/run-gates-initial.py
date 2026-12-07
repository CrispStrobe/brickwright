import datetime
import hashlib
import json
import os
import pathlib
import re
import shlex
import subprocess
import time

ROOT = pathlib.Path('/workspace/scratch/a18abdc991a2/crispbasic')
OUT = pathlib.Path('/workspace/scratch/a18abdc991a2/candidate-parity')
EXPECTED = 'a14ee6880e332ab426ef3a2a0141031d4fd13a35'

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def command(args):
    return subprocess.check_output(args, cwd=ROOT, text=True).strip()

def write(name, value):
    path = OUT / name
    temp = path.with_suffix(path.suffix + '.tmp')
    temp.write_text(json.dumps(value, indent=2) + '\n')
    temp.replace(path)

def digest(path):
    data = path.read_bytes()
    return {'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}

def snapshot(label):
    files = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0')
    sources = {}
    for name in sorted(filter(None, files)):
        path = ROOT / name
        if path.is_file():
            sources[name] = digest(path)
    runtimes = {name: digest(ROOT / name) for name in [
        '.build/crispbasic-native', '.build/native-build.json',
        '.build/wasm/crispbasic.mjs', '.build/wasm/crispbasic.wasm', '.build/wasm/build.json']}
    record = {'capturedAt': now(), 'expectedHead': EXPECTED, 'head': command(['git', 'rev-parse', 'HEAD']),
              'tree': command(['git', 'rev-parse', 'HEAD^{tree}']),
              'status': command(['git', 'status', '--porcelain=v1']),
              'trackedFiles': sources, 'runtimes': runtimes,
              'tools': {'node': command(['node', '--version']), 'cc': command(['gcc', '--version'])},
              'environment': {key: os.environ[key] for key in [
                  'CC', 'CRISP_BASIC_C99_CC', 'ASAN_OPTIONS', 'UBSAN_OPTIONS',
                  'CRISP_BASIC_TEST_NATIVE_EXECUTABLE', 'CRISP_BASIC_TEST_NATIVE_TARGET',
                  'CRISP_BASIC_TEST_NATIVE_RUNNER'] if key in os.environ}}
    write(label + '-inputs.json', record)
    return record

def stable_inputs(before, after):
    names = set(before['trackedFiles']) | set(after['trackedFiles'])
    return {'headUnchanged': before['head'] == after['head'],
            'changedTrackedFiles': sorted(name for name in names
                if before['trackedFiles'].get(name) != after['trackedFiles'].get(name)),
            'runtimeHashesUnchanged': before['runtimes'] == after['runtimes']}

package = json.loads((ROOT / 'package.json').read_text())
scripts = package['scripts']
outer = shlex.split(scripts['test:compiler:parity'])
assert outer[:3] == ['npm', 'run', 'test:compiler:parity:guest'] and outer[3] == '--'
native = shlex.split(scripts[outer[2]]) + outer[4:]
wasm = shlex.split(scripts['test:compiler:wasm-parity'])
for arguments in [native, wasm]:
    assert arguments[:2] == ['node', '--test']
    arguments[2:2] = ['--test-concurrency=2', '--test-reporter=tap']
corpus = shlex.split(scripts['audit:corpus']) + [
    '--output', str(OUT / 'corpus-audit.json'), '--work-dir', str(OUT / 'corpus-builds')]
assert command(['git', 'rev-parse', 'HEAD']) == EXPECTED
write('commands.json', {'expectedHead': EXPECTED,
    'packageScripts': {name: scripts[name] for name in [
        'test:compiler:parity', 'test:compiler:parity:guest', 'test:compiler:wasm-parity', 'audit:corpus']},
    'native': native, 'wasm': wasm, 'corpus': corpus})

receipts = []
for name, arguments in [('native', native), ('wasm', wasm), ('corpus', corpus)]:
    before = snapshot(name + '-before')
    assert before['head'] == EXPECTED, 'Candidate head moved before ' + name
    started = time.monotonic()
    receipt = {'name': name, 'command': arguments, 'cwd': str(ROOT), 'startedAt': now(),
               'head': before['head'], 'status': 'running'}
    write(name + '-receipt.json', receipt)
    print(json.dumps({'phase': name, 'status': 'running', 'head': before['head'], 'startedAt': receipt['startedAt']}), flush=True)
    log_path = OUT / (name + '.log')
    with log_path.open('wb') as log:
        result = subprocess.run(arguments, cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
    after = snapshot(name + '-after')
    content = log_path.read_text(errors='replace')
    counts = {}
    for key in ['tests', 'suites', 'pass', 'fail', 'cancelled', 'skipped', 'todo', 'duration_ms']:
        found = re.findall(r'^# ' + key + r' (\d+(?:\.\d+)?)\s*$', content, re.MULTILINE)
        if found:
            counts[key] = float(found[-1]) if '.' in found[-1] else int(found[-1])
    receipt.update({'status': 'passed' if result.returncode == 0 else 'failed',
                    'exitCode': result.returncode, 'finishedAt': now(),
                    'durationSeconds': round(time.monotonic() - started, 3), 'counts': counts,
                    'log': {'path': log_path.name, **digest(log_path)},
                    'inputStability': stable_inputs(before, after)})
    write(name + '-receipt.json', receipt)
    receipts.append(receipt)
    write('receipts.json', receipts)
    print(json.dumps(receipt), flush=True)

raise SystemExit(0 if all(row['exitCode'] == 0 for row in receipts) else 1)
