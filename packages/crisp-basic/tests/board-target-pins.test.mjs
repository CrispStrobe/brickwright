// CrispBASIC's own supplier pin for the generated board-target catalog.
// The full regeneration check needs the bw-board source and runs in CI's
// board-targets job (scripts/sync-board-targets.mjs --check --bw-board-dir).
// This suite holds what is checkable without it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import catalog from '../src/board-target-catalog.mjs';
import {readBoardPin, renderBoardTargetCatalog} from '../scripts/sync-board-targets.mjs';

const script = fileURLToPath(new URL('../scripts/sync-board-targets.mjs', import.meta.url));

test('pins.json names the bw-board commit the catalog was generated from', () => {
    const pin = readBoardPin();
    assert.match(pin, /^[0-9a-f]{40}$/);
    assert.equal(catalog.provenance.repository, 'CrispStrobe/bw-board');
    assert.equal(catalog.provenance.commit, pin);
    assert.equal(catalog.provenance.path, 'src/portable-gpio.js');
    assert.match(catalog.provenance.blobSha, /^[0-9a-f]{40}$/);
});

test('the sync reads no pin or lockfile outside this repository', () => {
    const source = readFileSync(script, 'utf8');
    assert.doesNotMatch(source, /\.\.\/\.\.\/\.\.\//, 'a path climbs out of the package root');
    assert.doesNotMatch(source, /vendor-pins\.json|package-lock\.json/);
});

test('the sync refuses to judge the catalog without the supplier source', () => {
    for (const args of [['--check'], []]) {
        const run = spawnSync(process.execPath, [script, ...args], {encoding: 'utf8'});
        assert.equal(run.status, 1, args.join(' '));
        assert.match(run.stderr, /Missing --bw-board-dir/);
    }
});

test('rendering refuses an inexact pin or empty profiles', () => {
    assert.throws(() => renderBoardTargetCatalog({profiles: [], pin: 'a'.repeat(40), source: ''}), /Missing upstream GPIO profiles/);
    assert.throws(() => renderBoardTargetCatalog({profiles: [{}], pin: 'main', source: ''}), /exact commit pin/);
});
