from pathlib import Path
import datetime
import hashlib
import io
import json
import os
import shutil
import subprocess
import tarfile

ROOT = Path('/workspace/scratch/3cdb117b9e13')
REPO = ROOT / 'crispbasic-main-audit'
INPUT = ROOT / 'compiler-validation/main-extension-boards'
STAGE = ROOT / 'compiler-validation/main-extension-archive'
OUTPUT = ROOT / 'compiler-validation/compiler-main-boards-20261128.tar.xz'
SDK = ROOT / 'toolchains/pico-sdk'
BOARD = ROOT / 'brickwright/.build/deps/bw-board'
USR = ROOT / 'toolchains/root/usr'
SOURCE = '2934a742097b2719d7b05ae13be62f26716db717'
SOURCE_TREE = '6fd1d270278e395e82d42b2365ad83f7dbd19168'
PARENT = 'c5a21f11cb11e426a37bbb109c5af5cfe2555181'

def sha(data):
    return hashlib.sha256(data).hexdigest()

def digest(path):
    data = path.read_bytes()
    return {'bytes': len(data), 'sha256': sha(data)}

def git(path, *args):
    return subprocess.check_output(['git', *args], cwd=path, text=True).strip()

def put(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')

def copy(source, dest):
    target = STAGE / dest
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, target)

assert git(REPO, 'rev-parse', 'HEAD') == PARENT
assert not git(REPO, 'status', '--porcelain')
assert git(REPO, 'rev-parse', SOURCE + '^{tree}') == SOURCE_TREE
matrix = json.loads((REPO / 'validation/compiler-main-correction-20261128.json').read_text())
assert matrix['sourceCommit'] == SOURCE and matrix['totalExecutions'] == 673
for name, expected in matrix['sourceFingerprints'].items():
    assert sha((REPO / name).read_bytes()) == expected, name
    assert subprocess.check_output(['git', 'show', SOURCE + ':' + name], cwd=REPO) == (REPO / name).read_bytes(), name

env = os.environ.copy()
env['LD_LIBRARY_PATH'] = str(USR / 'lib/x86_64-linux-gnu')
tools = []
for name in ['avr-gcc', 'avr-size', 'avr-objcopy', 'arm-none-eabi-gcc', 'arm-none-eabi-size', 'arm-none-eabi-objcopy', 'cmake']:
    p = USR / 'bin' / name
    output = subprocess.check_output([str(p), '--version'], env=env, text=True)
    tools.append({'name': name, 'path': str(p), 'resolvedPath': str(p.resolve()), 'version': output.splitlines()[0], **digest(p)})
node = Path(shutil.which('node'))
tools.append({'name': 'node', 'path': str(node), 'version': subprocess.check_output([str(node), '--version'], text=True).strip(), **digest(node)})

libraries = []
for name, args, names in [
    ('avr-gcc', ['-mmcu=atmega328p', '-mdouble=64', '-mlong-double=64'], ['libgcc.a', 'libc.a', 'libm.a', 'libprintf_flt.a']),
    ('arm-none-eabi-gcc', ['-mcpu=cortex-m0plus', '-mthumb'], ['libgcc.a', 'libc.a', 'libm.a']),
]:
    for lib in names:
        p = Path(subprocess.check_output([str(USR / 'bin' / name), *args, '-print-file-name=' + lib], env=env, text=True).strip()).resolve()
        assert p.is_file(), p
        libraries.append({'compiler': name, 'flags': args, 'library': lib, 'resolvedPath': str(p), **digest(p)})

assert not git(SDK, 'status', '--porcelain')
assert not git(BOARD, 'status', '--porcelain')
lock = json.loads((BOARD / 'package-lock.json').read_text())
packages = {}
for name in ['avr8js', 'rp2040js']:
    base = BOARD / 'node_modules' / name
    files = {str(p.relative_to(base)): sha(p.read_bytes()) for p in sorted(base.rglob('*')) if p.is_file()}
    packages[name] = {'lockEntry': lock['packages']['node_modules/' + name],
                      'packageJson': digest(base / 'package.json'),
                      'installedFileCount': len(files),
                      'installedFilesManifestSha256': sha(json.dumps(files, sort_keys=True, separators=(',', ':')).encode())}
    put(STAGE / 'metadata' / (name + '-installed-files.json'), files)

simulator = {'repository': 'https://github.com/CrispStrobe/bw-board', 'commit': git(BOARD, 'rev-parse', 'HEAD'),
             'cleanTrackedSource': True, 'packageLock': digest(BOARD / 'package-lock.json'), 'dependencies': packages}
sdk = {'repository': 'https://github.com/raspberrypi/pico-sdk', 'commit': git(SDK, 'rev-parse', 'HEAD'),
       'version': git(SDK, 'describe', '--tags', '--always'), 'cleanTrackedSource': True}

wasm = REPO / '.build/wasm'
manifest = json.loads((wasm / 'build.json').read_text())
wasm_files = {name: digest(wasm / name) for name in ['crispbasic.mjs', 'crispbasic.wasm', 'build.json']}
assert wasm_files['crispbasic.mjs']['sha256'] == manifest['moduleSha256']
assert wasm_files['crispbasic.wasm']['sha256'] == manifest['wasmSha256']
put(STAGE / 'metadata/bbcsdl-wasm-build.json', manifest)

reports = []
fixtures = []
firmware_count = 0
boot_count = 0
for target, logname in [('arduino-uno', 'uno.log'), ('pico', 'pico.log')]:
    report_path = INPUT / (target + '.json')
    report = json.loads(report_path.read_text())
    v = report['validation']
    assert v['status'] == 'simulator-pin-trace-passed' and v['fixtures'] == 5 and v['coldBootsPerFixture'] == 2
    assert v['hardware'] == 'not-run' and v['circuitPhysics'] is False
    assert json.loads((INPUT / logname).read_text()) == v
    reports.append({'target': target, 'report': target + '.json', **digest(report_path), 'validation': v,
                    'log': {'path': logname, **digest(INPUT / logname)}, 'processExitStatus': 0})
    for f in report['fixtures']:
        base = Path(f['fixture']).stem
        stem = target + '-' + base
        source = REPO / f['fixture']
        c = INPUT / (stem + '.c')
        assert sha(source.read_bytes()) == f['sourceSha256']
        assert sha(c.read_bytes()) == f['generatedCSha256']
        assert json.loads((INPUT / (stem + '.json')).read_text()) == f
        assert f['validation']['status'] == 'simulator-pin-trace-passed' and len(f['coldBoots']) == 2
        for name, expected in f['simulatorSourceHashes'].items():
            assert sha((BOARD / 'src' / name).read_bytes()) == expected, name
        artifacts = []
        for a in f['build']['artifacts']:
            p = Path(a['path'])
            assert p.parent == INPUT
            assert digest(p) == {k: a[k] for k in ['bytes', 'sha256']}, p
            artifacts.append({'path': 'artifacts/' + p.name, 'format': a['format'], **digest(p)})
            firmware_count += 1
        expected_edges = [t['value'] for t in f['reference']['trace'] if t['type'] in ['digital-write', 'digital-toggle']]
        for b in f['coldBoots']:
            assert [e['value'] for e in b['authoredEdges']] == expected_edges
            assert all(i['errorMs'] <= 1 for i in b['intervals'])
            if f['reference']['status'] == 'error':
                assert f['reference']['error']['code'] == 20 and f['reference']['error']['line'] == 3
                assert b['programOutput'] == f['reference']['output']
                assert b['output'] == b['programOutput'] + b['runtimeDiagnostic']
                assert 'BASIC line 3:' in b['runtimeDiagnostic']
            else:
                assert f['reference']['status'] == 'completed'
                assert b['output'] == f['reference']['output']
            boot_count += 1
        fixtures.append({'target': target, 'fixture': f['fixture'], 'sourceSha256': f['sourceSha256'],
                         'generatedC': {'path': 'artifacts/' + c.name, **digest(c)}, 'firmware': artifacts,
                         'resources': f['build'].get('resources'), 'referenceOutputBytes': len(f['reference']['output'].encode('latin1')),
                         'referenceOutputSha256': sha(f['reference']['output'].encode('latin1')),
                         'referenceStatus': f['reference']['status'], 'validation': f['validation'],
                         'simulatorSourceHashes': f['simulatorSourceHashes'],
                         'maxTimingErrorMs': max([i['errorMs'] for b in f['coldBoots'] for i in b['intervals']] or [0])})
        copy(source, f['fixture'])
assert firmware_count == 25 and boot_count == 20 and len(fixtures) == 10
for p in sorted(INPUT.iterdir()):
    assert p.is_file()
    copy(p, 'artifacts/' + p.name)

notices = {
    'crispbasic-LICENSE.txt': REPO / 'LICENSE',
    'crispbasic-THIRD-PARTY-NOTICES.md': REPO / 'THIRD-PARTY-NOTICES.md',
    'BBCSDL-LICENSE.txt': REPO / 'native/BBCSDL-LICENSE.txt',
    'pico-sdk-LICENSE.txt': SDK / 'LICENSE.TXT',
    'pico-sdk-printf-LICENSE.txt': SDK / 'src/rp2_common/pico_printf/LICENSE',
    'pico-sdk-CMSIS-LICENSE.txt': SDK / 'src/rp2_common/cmsis/stub/CMSIS/LICENSE.txt',
    'gcc-14-copyright-and-runtime-exception.txt': USR / 'share/doc/gcc-14-base/copyright',
    'gcc-avr-package-copyright.txt': USR / 'share/doc/gcc-avr/copyright',
    'gcc-arm-none-eabi-package-copyright.txt': USR / 'share/doc/gcc-arm-none-eabi/copyright',
    'avr-libc-copyright.txt': USR / 'share/doc/avr-libc/copyright',
    'newlib-copyright.txt': USR / 'share/doc/libnewlib-arm-none-eabi/copyright',
    'GPL-3.txt': Path('/usr/share/common-licenses/GPL-3'),
    'GPL-2.txt': Path('/usr/share/common-licenses/GPL-2'),
    'LGPL-2.1.txt': Path('/usr/share/common-licenses/LGPL-2.1'),
    'avr8js-LICENSE.txt': BOARD / 'node_modules/avr8js/LICENSE',
    'rp2040js-LICENSE.txt': BOARD / 'node_modules/rp2040js/LICENSE',
}
assert 'GCC RUNTIME LIBRARY EXCEPTION' in notices['gcc-14-copyright-and-runtime-exception.txt'].read_text()
for name, p in notices.items():
    copy(p, 'notices/' + name)

commands = []
for target, log in [('arduino-uno', 'uno.log'), ('pico', 'pico.log')]:
    commands.append({'cwd': str(REPO), 'executable': str(node), 'args': ['scripts/verify-compiler-boards.mjs', '--target', target,
                    '--board-root', str(BOARD), '--output-directory', str(INPUT), '--pico-sdk', str(SDK)],
                    'environment': {'TMPDIR': str(ROOT / 'tmp'), 'LD_LIBRARY_PATH': env['LD_LIBRARY_PATH'],
                                    'PATHPrefix': str(USR / 'bin')},
                    'toolOverrides': None, 'log': 'artifacts/' + log, 'exitStatus': 0})

proof = {'schemaVersion': 1, 'createdUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
         'sourceCommit': SOURCE, 'sourceTree': SOURCE_TREE, 'evidenceBaseCommit': PARENT,
         'scope': 'Fresh final-source MCU simulator execution after the compiler main corrections. This is separate from the 673-test compiler matrix.',
         'result': {'fixtureCountPerTarget': 5, 'targetCount': 2, 'coldBootsPerFixture': 2, 'simulatorExecutions': 20,
                    'passed': 20, 'failed': 0, 'buildOnly': 0, 'hardware': 'not-run', 'circuitPhysics': False},
         'integrity': {'firmwareFilesVerifiedAgainstReports': firmware_count, 'generatedCFilesVerifiedAgainstReports': 10,
                       'basicFixtureSourcesVerifiedAgainstReports': 5, 'allSourceInputsMatchFrozenCommit': True,
                       'compilerMatrixReceipt': 'validation/compiler-main-correction-20261128.json',
                       'compilerMatrixReceiptSha256': sha((REPO / 'validation/compiler-main-correction-20261128.json').read_bytes())},
         'sourceFingerprints': matrix['sourceFingerprints'], 'commands': commands, 'tools': tools,
         'selectedLibrarySearch': {'method': 'The frozen compiler flags with GCC -print-file-name after the runs; full linker maps were not retained.', 'libraries': libraries},
         'avrLibc': {'version': '2.2.1', 'versionHeader': digest(USR / 'lib/avr/include/avr/version.h')},
         'picoSdk': sdk, 'simulator': simulator,
         'oracle': {'backend': 'BBCSDL-WASM', 'upstreamCommit': manifest['upstreamCommit'], 'artifacts': wasm_files,
                    'buildManifest': 'metadata/bbcsdl-wasm-build.json',
                    'reuse': 'Authentic prior WASM build reused after verifying its builder, host and upstream inputs were unchanged; the 673-test receipt includes its complete build manifest.'},
         'reports': reports, 'fixtures': fixtures,
         'limitations': [
            'These are actual AVR/RP2040 firmware executions in Brickwright simulators; no physical hardware was exercised.',
            'The pin trace observes GPIO levels and timing, not electrical circuit physics.',
            'Successful UART output is compared byte-for-byte. The overflow fixture compares the output prefix and source line separately from implementation-specific diagnostic wording.',
            'The five fixtures do not cover every language-feature combination, UART input, arbitrary recursion, or worst-case dynamic memory.',
            'Uno static SRAM excludes stack and heap allocations. Its capacity gate reserves 512 bytes, but does not prove a general memory bound.',
            'Pico BIN payload and UF2 container sizes are reported separately; neither is a full runtime RAM measurement.',
            'Temporary CMake directories and linker maps were removed by the existing builder. Actual published firmware, generated C, source fixtures, reports and process logs are retained.',
         ]}
put(STAGE / 'metadata/qualification.json', proof)
readme = f'''# CrispBASIC final compiler MCU evidence, 2026-11-28

This archive preserves the actual images executed in 20 successful simulator
cold boots: five fixtures, two boots each, on Uno/ATmega328P and Pico/RP2040.
The tested compiler source is `{SOURCE}` (tree `{SOURCE_TREE}`).

`artifacts/` contains all 25 firmware files, 10 generated C files, 10 per-fixture
reports, both target summaries and both process logs from the observed runs.
`examples/compiler/` contains the five exact BASIC fixture sources.
`metadata/qualification.json` records source/tool/SDK/simulator identities,
commands, measured sizes, independent BBCSDL WASM oracle hashes and limits.
`MANIFEST.json` binds every other archive member by byte count and SHA-256.
Every firmware and generated-C digest was checked against the original reports
before archiving. Archive extraction does not execute the firmware.

The source compiler and generated support runtime are original BSD-3-Clause
code. No ABC, !BBC_C or other proprietary compiler was studied or copied.
Permitted BBCSDL zlib code supplies the independent interpreter reference.
Generated firmware also links target SDK/C/compiler runtimes; their supplied
copyright notices and license terms are retained under `notices/`, including
the GCC Runtime Library Exception. Simulator notices are retained for context;
simulator packages and compiler tool binaries themselves are not redistributed.

No physical board was flashed. UART output is exact for successful fixtures;
overflow diagnostics have separately checked prefix/source-line semantics.
Pin timing uses a 1 ms tolerance. This is qualification of the named fixtures,
not an unrestricted memory or electrical-circuit guarantee.
'''
(STAGE / 'README.md').write_text(readme)
members = {str(p.relative_to(STAGE)): digest(p) for p in sorted(STAGE.rglob('*')) if p.is_file() and p.name != 'MANIFEST.json'}
put(STAGE / 'MANIFEST.json', {'schemaVersion': 1, 'algorithm': 'sha256', 'members': members})
with tarfile.open(OUTPUT, 'w:xz', preset=6, format=tarfile.PAX_FORMAT) as tf:
    for p in sorted(STAGE.rglob('*')):
        if not p.is_file():
            continue
        data = p.read_bytes()
        ti = tarfile.TarInfo(str(p.relative_to(STAGE)))
        ti.size = len(data)
        ti.mode = 0o644
        ti.mtime = 0
        ti.uid = ti.gid = 0
        ti.uname = ti.gname = ''
        tf.addfile(ti, io.BytesIO(data))
with tarfile.open(OUTPUT, 'r:xz') as tf:
    actual = {m.name: {'bytes': m.size, 'sha256': sha(tf.extractfile(m).read())} for m in tf.getmembers()}
    assert actual == {str(p.relative_to(STAGE)): digest(p) for p in sorted(STAGE.rglob('*')) if p.is_file()}
archive_bytes = OUTPUT.read_bytes()
result = {'path': str(OUTPUT), **digest(OUTPUT), 'gitBlobSha1': hashlib.sha1(b'blob ' + str(len(archive_bytes)).encode() + b'\0' + archive_bytes).hexdigest(),
          'memberCount': len(actual), 'manifest': digest(STAGE / 'MANIFEST.json'), 'proof': digest(STAGE / 'metadata/qualification.json')}
put(ROOT / 'compiler-validation/main-extension-archive-result.json', result)
print(json.dumps(result))
