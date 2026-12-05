/**
 * The focused lanes are useful only when every copy of their governed inputs
 * can summon them. In particular, packages/ is committed and reviewable even
 * though integrate.mjs later overwrites it from overlay/: a packages-only
 * change must not evade the same native/security/debugger verdicts.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

const eventPaths = (workflow, event) => {
    const text = readFileSync(path.join(ROOT, '.github', 'workflows', workflow), 'utf8');
    const lines = text.split('\n');
    const eventLine = lines.findIndex(line => new RegExp(`^  ${event}:`).test(line));
    assert.notEqual(eventLine, -1, `${workflow} has no ${event} trigger`);
    const pathsLine = lines.findIndex((line, i) => i > eventLine && /^    paths:$/.test(line));
    assert.notEqual(pathsLine, -1, `${workflow} ${event} has no paths list`);
    const entries = [];
    for (let i = pathsLine + 1; i < lines.length; i++) {
        const match = /^      - ['"](.+)['"]$/.exec(lines[i]);
        if (match) entries.push(match[1]);
        else if (/^  \S/.test(lines[i]) || /^    \S/.test(lines[i])) break;
    }
    return entries;
};

const assertLane = (workflow, required) => {
    const push = eventPaths(workflow, 'push');
    const pullRequest = eventPaths(workflow, 'pull_request');
    assert.deepEqual(push, pullRequest,
        `${workflow}: push and pull_request govern different inputs`);
    for (const input of required) {
        assert.ok(push.includes(input), `${workflow}: ${input} can change without running this lane`);
    }
};

test('native packaging, policy, security, and both committed source copies trigger Tauri', () => {
    assertLane('tauri.yml', [
        'apps/tauri/**',
        'overlay/scratch-vm/src/extension-support/native-broker-*.js',
        'packages/scratch-vm/src/extension-support/native-broker-*.js',
        'overlay/scratch-gui/static/native-broker/**',
        'packages/scratch-gui/static/native-broker/**',
        'overlay/scratch-gui/src/lib/distribution-policy.js',
        'packages/scratch-gui/src/lib/distribution-policy.js',
        'scripts/package-native-broker-*.mjs',
        'scripts/prepare-spike-micropython-pins.mjs',
        'scripts/verify-native-downloads-e2e.mjs',
        'scripts/verify-native-confirm-e2e.mjs',
        'overlay/scratch-gui/src/lib/native-dialog.js',
        'packages/scratch-gui/src/lib/native-dialog.js',
        'overlay/scratch-gui/src/containers/menu-bar-hoc.jsx',
        'packages/scratch-gui/src/containers/menu-bar-hoc.jsx',
        'scripts/verify-native-prompt-e2e.mjs',
        'overlay/scratch-gui/src/lib/prompt-modal.jsx',
        'packages/scratch-gui/src/lib/prompt-modal.jsx',
        'overlay/scratch-gui/src/containers/extension-library.jsx',
        'packages/scratch-gui/src/containers/extension-library.jsx',
        'scripts/verify-build-policy.mjs',
        'test/native-*.test.mjs',
        'test/*build-policy*.test.mjs',
        'test/gpl-toolchain-not-bundled.test.mjs',
        'test/ble-startup.test.mjs',
        'test/workflow-trigger-coverage.test.mjs'
    ]);
});

test('either committed debugger UI copy triggers the focused debugger lane', () => {
    assertLane('debugger.yml', [
        'overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx',
        'packages/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx',
        'overlay/scratch-gui/src/components/tw-pseudocode/debug-*.jsx',
        'packages/scratch-gui/src/components/tw-pseudocode/debug-*.jsx',
        'overlay/scratch-gui/src/lib/bw-debug/**',
        'packages/scratch-gui/src/lib/bw-debug/**',
        ...['overlay', 'packages'].flatMap(tree => [
            `${tree}/scratch-gui/src/lib/code-ide-*.js`,
            `${tree}/scratch-gui/src/lib/code-editor-state.js`,
            `${tree}/scratch-gui/src/lib/codemirror-editor.jsx`,
            `${tree}/scratch-gui/src/components/tw-pseudocode/code-ide-toolbar.jsx`,
            `${tree}/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx`,
            `${tree}/scratch-gui/src/components/tw-pseudocode/microbit-sim-pane.jsx`
        ]),
        'test/code-ide-*.test.mjs', 'test/code-editor-state.test.mjs',
        'test/codemirror-*.test.mjs', 'test/microbit-code-ide.test.mjs',
        'test/workflow-trigger-coverage.test.mjs'
    ]);
});

test('CP1 qualification runs for both committed UI copies, runner, persistence, fixtures and supplier pins', () => {
    assertLane('cp1-qualification.yml', [
        '.github/workflows/cp1-qualification.yml',
        'vendor-pins.json', 'package.json', 'package-lock.json',
        'packages/scratch-gui/package*.json',
        'overlay/scratch-gui/examples/cp1-*/**',
        'packages/scratch-gui/examples/cp1-*/**',
        'overlay/scratch-gui/src/components/tw-pseudocode/cp1-*',
        'packages/scratch-gui/src/components/tw-pseudocode/cp1-*',
        'overlay/scratch-gui/src/lib/cp1-*',
        'packages/scratch-gui/src/lib/cp1-*',
        'overlay/scratch-gui/src/lib/bw-debug/**',
        'packages/scratch-gui/src/lib/bw-debug/**',
        'overlay/scratch-gui/src/lib/bw-project-bundle.js',
        'packages/scratch-gui/src/lib/bw-project-bundle.js',
        'overlay/scratch-gui/src/lib/bw-project-load.js',
        'packages/scratch-gui/src/lib/bw-project-load.js',
        'overlay/scratch-gui/src/lib/bw-project-operation.js',
        'packages/scratch-gui/src/lib/bw-project-operation.js',
        'overlay/scratch-gui/src/components/gui/guided-lessons.*',
        'packages/scratch-gui/src/components/gui/guided-lessons.*',
        'overlay/scratch-gui/src/components/gui/lesson-waves/*.json',
        'packages/scratch-gui/src/components/gui/lesson-waves/*.json',
        'scripts/detect-lesson-defects.mjs',
        'scripts/verify-cp1-*.mjs', 'scripts/lib/cp1-*.mjs', 'test/fixtures/cp1-panel/**',
        'test/cp1-*.test.mjs', 'test/workflow-trigger-coverage.test.mjs'
    ]);
    const workflow = readFileSync(path.join(ROOT, '.github/workflows/cp1-qualification.yml'), 'utf8');
    assert.match(workflow, /branches: \[main, 'feat\/kosmos-cp1-20261124'\]/);
    assert.match(workflow, /permissions:\n  contents: read/);
    assert.match(workflow, /npm run verify:cp1:browser/);
    assert.match(workflow, /node scripts\/verify-cp1-panel-browser\.mjs/);
    assert.match(workflow, /node scripts\/verify-cp1-runner-browser\.mjs/);
    assert.match(workflow, /node scripts\/verify-cp1-cp5-browser\.mjs/);
    assert.match(workflow, /--example overlay\/scratch-gui\/examples\/cp1-cp5-binary\/circuit\.json/);
    assert.match(workflow, /--deps packages\/scratch-gui\/node_modules --compiler-deps/);
    assert.match(workflow, /connectorEngine:.*connectorRevision/);
    assert.match(workflow, /sharedRunnerEngine:.*inputs\.suppliers\['bw-board'\]/);
    for (const sourceGate of ['cp1-debug-view', 'cp1-lesson-observation', 'cp1-lessons', 'cp1-lesson-defects']) {
        assert.ok(workflow.includes(`test/${sourceGate}.test.mjs`), `${sourceGate} is not qualified`);
    }
    assert.doesNotMatch(workflow, /--compile-only/);
    assert.match(workflow, /if: always\(\)/);
    assert.doesNotMatch(workflow, /continue-on-error|pull_request_target|\$\{\{\s*secrets\./);
});

test('CrispBASIC production qualification follows the editor and compiled Controller inputs', () => {
    assertLane('crispbasic.yml', [
        'overlay/scratch-gui/src/lib/bw-project-load.js',
        'packages/scratch-gui/src/lib/bw-project-load.js',
        'overlay/scratch-gui/src/lib/bw-project-operation.js',
        'packages/scratch-gui/src/lib/bw-project-operation.js',
        'overlay/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx',
        'packages/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx',
        'overlay/scratch-gui/src/lib/compiled-wasi-display.js',
        'overlay/scratch-gui/static/crispbasic-sdl/**',
        'scripts/verify-code-compiled-wasm.mjs',
        'scripts/verify-code-spectrum-basic.mjs',
        'test/compiled-wasi-display.test.mjs',
        'test/fixtures/cowgol-wasi/**',
        'test/fixtures/cowgol-brickwright/**',
        'overlay/scratch-gui/static/cowgol-application/**',
        'overlay/scratch-gui/src/lib/cowgol-controller-canvas.js',
        'test/workflow-trigger-coverage.test.mjs'
    ]);
});

test('KIM-1 full app acceptance follows the editor, compiler service and lessons', () => {
    assertLane('kim1-app.yml', [
        'packages/crisp-basic/**',
        'services/basic-firmware-server.mjs',
        'services/basic-firmware-compiler-worker.mjs',
        'services/kim1-crispbasic/**',
        'scripts/verify-code-kim1-basic.mjs',
        'test/kim1-crispbasic.test.mjs',
        ...['overlay', 'packages'].flatMap(root => [
            `${root}/scratch-gui/src/lib/bw-machines/kim1-basic.js`,
            `${root}/scratch-gui/src/lib/code-example-kim1-basic.js`,
            `${root}/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx`
        ])
    ]);
    const workflow = readFileSync(path.join(ROOT, '.github/workflows/kim1-app.yml'), 'utf8');
    assert.match(workflow, /node --test test\/kim1-crispbasic\.test\.mjs/);
    assert.match(workflow, /node scripts\/verify-code-kim1-basic\.mjs "\$BW_KIM1_EDITOR_ORIGINS\/" "\$BW_CRISPBASIC_KIM1_ENDPOINT"/);
});
