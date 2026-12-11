// The Python that embedded test controls run on. They need 3.11+
// (unittest enterContext) and os.waitid, which macOS Python has only from
// 3.13 (the iOS jobs pin 3.13); macOS /usr/bin/python3 is 3.9.
// Prefer the PATH python (miniconda locally, setup-python in CI);
// BW_TEST_PYTHON overrides.
import {spawnSync} from 'node:child_process';

function pick() {
    if (process.env.BW_TEST_PYTHON) return process.env.BW_TEST_PYTHON;
    for (const candidate of ['python', 'python3', 'python3.13', '/usr/bin/python3']) {
        const probe = spawnSync(candidate, ['-c', 'import os,sys;print(sys.version_info >= (3, 11) and hasattr(os, "waitid"))'], {encoding: 'utf8'});
        if (probe.status === 0 && probe.stdout.trim() === 'True') return candidate;
    }
    return '/usr/bin/python3';
}

export const PYTHON = pick();
