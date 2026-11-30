#!/usr/bin/env python3
"""Verify the extracted public evidence with Python's standard library only."""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import sys

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(name):
    return json.loads((ROOT / name).read_text())


manifest = ROOT / 'SHA256SUMS'
if manifest.exists():
    for line in manifest.read_text().splitlines():
        digest, relative = line.split('  ', 1)
        assert sha(ROOT / relative) == digest, relative

for script in ['verify-evidence.py', 'cpu-sdl/verify-evidence.py']:
    result = subprocess.run([sys.executable, str(ROOT / script)], text=True, capture_output=True)
    assert result.returncode == 0, script + '\n' + result.stderr

boards = read('boards-summary.json')
cpu = read('cpu-sdl/summary.json')
local = read('local/summary.json')
assert boards['status'] == cpu['status'] == 'verified'
head = boards['headCommit']
assert head == cpu['sourceHead'] == local['codeCommit']
assert boards['testedMergeCommit'] == cpu['testedMerge']
assert local['trackedCleanAtReceipt'] is True
assert read('local/source-inputs.json') == read('final-code-inputs.json')
for run in local['runs']:
    log = ROOT / 'local' / run['log']
    assert log.stat().st_size == run['logBytes'] and sha(log) == run['logSha256']
    observed = {name: int(value) for name, value in re.findall(
        r'^[#ℹ]\s*(tests|pass|fail|cancelled|skipped|todo)\s+(\d+)\s*$',
        log.read_text(), re.M)}
    assert all(observed[name] == count for name, count in run['counts'].items())
    assert observed['tests'] == observed['pass']
    assert all(observed.get(name, 0) == 0 for name in ['fail', 'skipped', 'cancelled', 'todo'])
vendor_text = (ROOT / 'local/vendor-export.log').read_text()
vendor = json.loads(re.search(r'Vendor export receipt: (\{.*\})', vendor_text).group(1))
assert vendor['sourceTree'] == local['vendorExport']['sourceTree']
assert vendor['verifiedFiles'] == local['vendorExport']['verifiedFiles'] == 411
assert vendor['exitCode'] == 0
assert local['compilerTestCount'] == sum(run['counts']['tests'] for run in local['runs']
                                        if run['name'] != 'vendor-export') == 672
cpu_artifacts = read('cpu-sdl/cpu-artifact-verification.json')
artifact_records = [
    {'id': item['id'], 'name': item['name'], 'bytes': item['bytes'], 'sha256': item['sha256']}
    for item in boards['artifacts']
] + [
    {'id': item['artifactId'], 'name': item['name'], 'bytes': item['size'], 'sha256': item['sha256']}
    for item in cpu_artifacts
]
summary = {
    'schemaVersion': 1, 'status': 'verified',
    'scope': 'Public CrispBASIC compiler project only; no private corpus data',
    'repository': boards['repository'], 'pullRequest': 14,
    'sourceHead': head, 'sourceHeadTree': local['vendorExport']['sourceTree'],
    'testedMerge': boards['testedMergeCommit'],
    'testedMergeParents': boards['testedMergeParents'],
    'mergeDiffersFromHeadOnlyIn': ['README.md'],
    'workflowRuns': {
        name: {'id': run['id'], 'url': run['url'], 'conclusion': run['conclusion'],
               'passedValidationJobs': run['passedJobs']}
        for name, run in cpu['runs'].items()
    },
    'local': {'compilerTestsPassed': 672, 'vendorExportTestsPassed': 230,
              'vendorExportFilesVerified': 411, 'failed': 0, 'skipped': 0,
              'receipt': 'local/summary.json'},
    'cpuCompiler': [{'target': item['target'], 'cpu': item['cpu'], 'testsPassed': item['counts']['pass'],
                    'failed': item['counts']['fail'], 'skipped': item['counts']['skipped'],
                    'generatedElfPrograms': item['compiledElfCount']}
                   for item in cpu['cpuReceipts']],
    'boards': {'targets': ['arduino-uno', 'pico'], 'programsPerTarget': 6,
               'coldBootsPerProgram': 2, **boards['totals'],
               'fixtures': ['pins', 'console', 'decimal', 'overflow', 'formatted-data', 'input'],
               'ordinaryUartComparison': 'exact-bytes',
               'overflowUartComparison': 'exact-prefix-and-runtime-error',
               'receipt': 'boards-summary.json'},
    'repositoryCorpus': boards['repositoryCorpus'],
    'sdl': {'passedJobs': 4,
            'routes': ['Linux x64', 'Linux ARM64', 'Linux ARMv7 CPU emulation', 'offline HTML in Chromium'],
            'retainedEvidence': 'Successful run/job metadata; SDL binary archives were not downloaded or rehashed'},
    'verifiedArtifactArchives': artifact_records,
    'artifactArchiveCount': len(artifact_records),
    'sourceSnapshotFiles': len(read('source-inputs.json')['inputs']),
    'hardware': 'not-run',
    'limits': [
        'The repository corpus retains 16 unavailable native pin references as explicit limitations.',
        'Pico/Uno C emission in the repository corpus is separate from actual execution of six firmware fixtures per board.',
        'The overflow fixture compares its exact output prefix and mapped runtime error, rather than ordinary exact UART output.',
        'MCU output/edge observations are bounded; they do not establish CPU termination.',
        'Static Uno memory gates do not establish arbitrary dynamic allocation or recursion bounds.',
        'CPU emulation and MCU emulation do not qualify physical hardware.',
        'ARM generated ELF hashes and architecture ledgers are retained; individual generated ELF binaries are not retained.',
        'SDL success and artifact identities are preserved as metadata; SDL binary archives were not independently rehashed.'
    ]
}
(ROOT / 'summary.json').write_text(json.dumps(summary, indent=2) + '\n')
print(json.dumps({'status': 'verified', 'artifactArchives': len(artifact_records),
                  'boardColdBoots': boards['totals']['boardColdBoots'],
                  'firmwareHashes': boards['totals']['firmwareArtifactHashesVerified'],
                  'localCompilerTests': 672, 'cpuCompilerTests': 628, 'vendorExportTests': 230}))
