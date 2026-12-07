import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {sdlNativeTarget} from '../../scripts/sdl-native-targets.mjs';

export function sdlBundleExecutable({path, target}) {
    if (sdlNativeTarget(target).platform !== 'darwin') return path;
    const directory = path + '.unpacked';
    const result = spawnSync('/usr/bin/ditto', ['-x', '-k', path, directory], {
        encoding: 'utf8', timeout: 30000
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    return join(directory, 'CrispBASIC.app/Contents/MacOS/launcher');
}
