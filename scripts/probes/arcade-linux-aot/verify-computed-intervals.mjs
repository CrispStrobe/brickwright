// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-computed-intervals.mjs');
const computed = await replay('computed-intervals', [
    'let marker = sprites.create(img`77`, SpriteKind.Player)',
    'marker.setPosition(20, 40)',
    'let base = 40',
    'let calls = 0',
    'function period(delay: number): number {',
    '    calls += 1',
    '    return delay',
    '}',
    'function advance() { marker.x += 2 }',
    'function install(delay: number) { game.onUpdateInterval(period(delay), advance) }',
    'install(base)',
    'base += 40',
    'install(base)',
    'base = 2000',
    'game.onUpdate(() => { marker.y = 40 + calls })'
].join('\n'), 16);

const boundaries = await replay('interval-boundaries', [
    'let marker = sprites.create(img`77`, SpriteKind.Player)',
    'marker.setPosition(20, 40)',
    'let started = false',
    'game.onUpdateInterval(-1, () => { marker.y = 90 })',
    'game.onUpdateInterval(0, () => { marker.y += 1 })',
    'game.onUpdateInterval(120, () => {',
    '    if (!started) {',
    '        started = true',
    '        game.onUpdateInterval(81 / 2, () => { marker.x += 3 })',
    '    }',
    '})',
    'game.onUpdateInterval(70000, () => { marker.x += 5 })'
].join('\n'), 18);

const authored = {
    'pxt.json': JSON.stringify({name: 'python-interval', dependencies: {device: '*'},
        files: ['main.py', 'main.ts'], preferredEditor: 'pyprj'}),
    'main.ts': 'scene.setBackgroundColor(8)',
    'main.py': [
        'def advance():',
        '    marker.x += 2',
        '',
        'marker = sprites.create(img("""77"""), SpriteKind.player)',
        'marker.set_position(20, 40)',
        'delay = 40',
        'game.on_update_interval(delay, advance)',
        'delay = 2000'
    ].join('\n')
};
const generated = await readArcadeProbeProject('pxt.json', path => authored[path]);
const python = await replay('python-interval', generated['main.ts'], 16, {}, null, generated, authored);

await writeFile(join(output, 'receipt.json'), JSON.stringify({computed, boundaries, python}, null, 2) + '\n');
