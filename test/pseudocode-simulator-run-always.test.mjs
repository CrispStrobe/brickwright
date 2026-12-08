import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');

// Regression (22d1686b0): the simulator run was added only when no other run
// action existed, so a Pico program offered "Deploy to Pico" and nothing else.
test('pseudocode keeps its circuit-simulator run beside hardware actions', () => {
    assert.doesNotMatch(source, /else if \(!primary\.run\.length && codeLanguageRoutes\('pseudocode'/,
        'the simulator must not be a fallback for an empty run list');
    assert.match(source, /else if \(!simulated && codeLanguageRoutes\('pseudocode', codeDevice, profileEnvironment\)/);
    assert.match(source, /primary\.run\.unshift\(\{\.\.\.stage, label: primary\.run\.length \?/,
        'the simulator is listed first, so it is the default run');
});

test('the chips with hardware run actions all have the simulator route', () => {
    for (const device of ['pico', 'arduino-uno', 'stm32f030', 'stc12c5a60s2', 'attiny85']) {
        assert.ok(codeLanguageRoutes('pseudocode', device, {}).some(route => route.id === 'blocks-circuit'), device);
    }
});
