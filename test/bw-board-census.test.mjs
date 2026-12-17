/**
 * docs/generated/bw-board-census.json is the snapshot of bw-board's oracle
 * census at the sha lite pins, written by scripts/gen-bw-board-census.mjs
 * (plan task T6). The matrix's `needs` lists name oracles BY CENSUS ROW ID, so
 * every tier in lib/bw-matrix/capabilities.js rests on a row that says whether
 * the oracle is present, whether CI runs it, and which gates read it.
 *
 * Freshness against a bw-board checkout is checked WHEN BW_BOARD_DIR names one
 * (at the pinned sha); when it is unset -- as in CI -- the test says so rather
 * than quietly passing. There is deliberately no default path (gate-shapes
 * AMBIENT-BINDING): a unit test that reads whatever is checked out beside the
 * repo has a verdict that depends on the box.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, mkdtempSync, writeFileSync, mkdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import {checkAgainst, output, STABLE_FIELDS, publicSnapshot, requireSnapshotFlag, renderModule, moduleOutput, moduleMirror, runClean} from '../scripts/gen-bw-board-census.mjs';
import {execFileSync} from 'node:child_process';
import {CENSUS_ROWS, CENSUS_SHA} from '../overlay/scratch-gui/src/lib/bw-matrix/census-snapshot.js';
import {explain, oracleStatus} from '../overlay/scratch-gui/src/lib/bw-matrix/capabilities.js';
import {DEVICES, CELLS} from '../overlay/scratch-gui/src/lib/bw-matrix/capabilities.js';

const doc = JSON.parse(readFileSync(output, 'utf8'));
const pin = JSON.parse(readFileSync(new URL('../vendor-pins.json', import.meta.url), 'utf8'))['bw-board'];
const rowById = new Map(doc.rows.map(r => [r.id, r]));

/** Every fact in the table that carries a `needs` list, labelled for messages. */
const factsWithNeeds = () => {
    const out = [];
    for (const d of DEVICES) {
        for (const e of d.sim) out.push([`${d.id}/sim/${e.engine}`, e]);
        for (const t of d.silicon) out.push([`${d.id}/silicon/${t.transport}`, t]);
    }
    for (const [fam, langs] of Object.entries(CELLS)) {
        for (const [lang, c] of Object.entries(langs)) {
            if (c.native && Array.isArray(c.native.needs)) out.push([`${fam}/${lang}/native`, c.native]);
            for (const l of c.lowered || []) if (Array.isArray(l.needs)) out.push([`${fam}/${lang}/lowered via ${l.via}`, l]);
        }
    }
    return out;
};

test('the snapshot is bw-board\'s census, schema 1, at the sha lite pins', () => {
    assert.equal(doc.schema, 1, 'census schema version');
    assert.equal(doc.source.sha, pin, `the snapshot describes bw-board ${String(doc.source.sha).slice(0, 9)} but vendor-pins.json pins ${pin.slice(0, 9)} -- regenerate: npm run gen:census -- --dir <bw-board at the pin>`);
    assert.ok(doc.rows.length >= 10, `only ${doc.rows.length} census rows parsed; the snapshot is not one to reason over`);
    for (const r of doc.rows) {
        assert.match(r.id, /^[a-z0-9][a-z0-9-]*$/, `row id "${r.id}" is not a plain id`);
        assert.ok(['oracle', 'fixture', 'service'].includes(r.kind), `${r.id}: kind "${r.kind}" is not oracle|fixture|service`);
        assert.equal(typeof r.present, 'boolean', `${r.id}: present is not a boolean`);
        assert.equal(typeof r.ciAvailable, 'boolean', `${r.id}: ciAvailable is not a boolean`);
        assert.ok(Array.isArray(r.gates), `${r.id}: gates is not a list`);
    }
    assert.deepEqual(doc.lite.stable, [...STABLE_FIELDS], 'the snapshot records which fields --check compares');
});

test('a service row is reachability, never probed: present is false by design', () => {
    const services = doc.rows.filter(r => r.kind === 'service');
    assert.ok(services.length >= 1, 'the census has at least one service row (avr-compile-service)');
    for (const s of services) assert.equal(s.present, false, `${s.id}: a service row must not claim presence -- the census refuses to probe the network`);
});

test('every `needs` in the matrix names a census row id, so a tier rests on something measured', () => {
    const unknown = [];
    let named = 0;
    for (const [label, f] of factsWithNeeds()) {
        for (const id of f.needs) {
            named++;
            if (!rowById.has(id)) unknown.push(`${label}: needs '${id}'`);
        }
    }
    assert.ok(named >= 5, `only ${named} needs names found in the table; the walk is wrong before anything is concluded`);
    assert.deepEqual(unknown, [], `needs names with no census row (rename to a row id in docs/generated/bw-board-census.json, or add the oracle to bw-board's census):\n  ${unknown.join('\n  ')}`);
});

test('a 2a tier whose oracle CI does not run is recorded or absent, not standing -- and the doc says which', () => {
    // This is the distinction the join exists to make visible. Not a failure:
    // a recorded 2a is honest evidence that was measured once; the generated
    // matrix marks it so a reader can tell it from a standing one.
    const recorded = [];
    for (const [label, f] of factsWithNeeds()) {
        if (String(f.tier) !== '2a') continue;
        for (const id of f.needs) {
            const r = rowById.get(id);
            if (r && !r.ciAvailable) recorded.push(`${label} <- ${id}`);
        }
    }
    const md = readFileSync(join(process.cwd(), 'docs/generated/LANGUAGE-DEVICE-MATRIX.md'), 'utf8');
    for (const entry of recorded) {
        const id = entry.split(' <- ')[1];
        // 'recorded' = shipped in the pinned tree, 'absent' = an optional input outside it; both are non-standing.
        assert.ok(md.includes(`${id} (recorded)`) || md.includes(`${id} (absent)`), `${entry}: the census says CI does not run this oracle, but the generated matrix marks it neither recorded nor absent`);
    }
});

test('the snapshot is current against the bw-board checkout, when BW_BOARD_DIR names one', t => {
    const dir = process.env.BW_BOARD_DIR || '';
    if (!dir) {
        t.diagnostic('BW_BOARD_DIR unset -- freshness NOT verified (point it at a bw-board checkout at the pinned sha to check)');
        return;
    }
    assert.ok(existsSync(join(dir, 'scripts/oracle-census.mjs')), `BW_BOARD_DIR=${dir} has no scripts/oracle-census.mjs -- not a bw-board checkout`);
    assert.doesNotThrow(() => checkAgainst(dir), 'bw-board-census.json is stale against the checkout -- run: npm run gen:census -- --dir <bw-board>');
});

test('a census script without --snapshot is refused BY NAME, not run into an empty file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bwb-old-'));
    mkdirSync(join(dir, 'scripts'));
    assert.throws(() => requireSnapshotFlag(join(dir, 'scripts/oracle-census.mjs')), /no scripts\/oracle-census\.mjs/, 'a tree with no census at all');
    writeFileSync(join(dir, 'scripts/oracle-census.mjs'), '// an older census: prints a table, cannot write a snapshot\n');
    assert.throws(() => requireSnapshotFlag(join(dir, 'scripts/oracle-census.mjs')), /no --snapshot flag.*a9fea52/, 'a pre-a9fea52 census');
});

test('the GUI snapshot module is exactly what the generator renders from the JSON, in overlay and tracked mirror (T8)', () => {
    const want = renderModule(doc);
    assert.equal(readFileSync(moduleOutput, 'utf8'), want, 'census-snapshot.js is stale against bw-board-census.json — run: npm run gen:census -- --dir <bw-board>');
    assert.equal(readFileSync(moduleMirror, 'utf8'), want, 'the tracked packages/ mirror of census-snapshot.js differs from the overlay');
    assert.equal(CENSUS_SHA, doc.source.sha, 'the module names the same bw-board sha as the snapshot');
    assert.equal(CENSUS_ROWS.length, doc.rows.length, 'the module carries one row per census row');
    for (const r of CENSUS_ROWS) assert.ok(!('via' in r), `${r.id}: the GUI module must not carry the reading box's paths`);
});

test('explain() shows the tier and each oracle\'s census status, so the GUI and the doc read the same truth (T8)', () => {
    const en = explain('c', 'stc12c5a60s2', 'en');
    assert.match(en, /tier 2a \(emu8051: standing in bw-board CI\)/, en);
    // Presence is a host observation, not a stable property of the source pin.
    // Exercise both explicit input states; never manufacture an installed oracle.
    const elks = CENSUS_ROWS.find(row => row.id === 'elks-image');
    assert.ok(elks);
    const originalPresence = elks.present;
    try {
        for (const [present, status, label] of [
            [false, 'absent', 'oracle absent'], [true, 'recorded', 'recorded once']
        ]) {
            elks.present = present;
            assert.equal(oracleStatus('elks-image'), status);
            const asm = explain('asm', 'i8086', 'en');
            assert.ok(asm.includes(`simulator: i8086 · tier 2a (8086-vectors: standing in bw-board CI, elks-image: ${label})`), asm);
        }
    } finally {
        elks.present = originalPresence;
    }
    assert.equal(oracleStatus('avr-compile-service'), 'reachability', 'a service row is reachability, never present');
    assert.equal(oracleStatus('no-such-oracle'), 'unknown');
    const de = explain('c', 'stc12c5a60s2', 'de');
    assert.match(de, /Stufe 2a \(emu8051: in der bw-board-CI laufend\)/, de);
});


test('public census omits local locations while preserving observations and stable facts', () => {
    const rows = [
        {id: 'posix', via: '/home/operator/private/vectors', present: true},
        {id: 'fallback', via: 'tried $VECTOR_ROOT, /opt/private/vectors', present: false},
        {id: 'windows', via: 'C:\\Users\\operator\\vectors', present: true},
        {id: 'network', via: '\\\\server\\private\\vectors', present: false},
        {id: 'relative', via: 'test/fixtures/vectors.json', present: true},
        {id: 'url', via: 'https://example.org/public/vectors', present: false}
    ].map(row => ({...row, kind: 'fixture', ciAvailable: false, ci: 'not in CI', gates: [], what: 'observation'}));
    const original = {source: {sha: 'a'.repeat(40)}, rows};
    const saved = JSON.stringify(original), result = publicSnapshot(original);
    assert.equal(JSON.stringify(original), saved, 'the original snapshot is preserved');
    assert.deepEqual(result.rows.map(row => row.via), [
        '[local path omitted]', 'tried $VECTOR_ROOT, [local path omitted]',
        '[local path omitted]', '[local path omitted]', 'test/fixtures/vectors.json',
        'https://example.org/public/vectors'
    ]);
    assert.deepEqual(publicSnapshot(result), result, 'public projection is idempotent');
    for (let i = 0; i < rows.length; i++) {
        for (const key of [...STABLE_FIELDS, 'present']) assert.deepEqual(result.rows[i][key], rows[i][key]);
    }
    assert.deepEqual(result.source, original.source);
});

// Independent leak detector: an absolute POSIX/Windows/UNC location anywhere in a
// value, including immediately after an assignment delimiter such as `X=/path`.
const LOCAL_LOCATION = /(?:^|[^A-Za-z0-9_.~/\\:-])(?:\/(?!\/)[A-Za-z0-9_.~-]|[A-Za-z]:[\\/]|\\\\[A-Za-z0-9_.-])/;
const leaks = doc => doc.rows.filter(row => typeof row.via === 'string' && LOCAL_LOCATION.test(row.via)).map(row => row.id);

test('assignment-prefixed discovery locations are omitted from the public census', () => {
    const rows = [
        {id: 'posix-assign', via: '$TOOL_DIR=/home/example/tool (set, but does not exist)'},
        {id: 'bare-assign', via: 'TOOL_DIR=/home/example/tool'},
        {id: 'windows-assign', via: 'TOOL_DIR=C:\\Users\\example\\tool'},
        {id: 'unc-assign', via: 'TOOL_DIR=\\\\server\\share\\tool'},
        {id: 'flag-assign', via: 'tried --root=/srv/example/vectors, then PATH'},
        {id: 'unset', via: '$TOOL_DIR unset'},
        {id: 'url-assign', via: 'MIRROR=https://example.org/public/tool'}
    ].map(row => ({...row, kind: 'fixture', present: false, ciAvailable: false, ci: 'not in CI', gates: [], what: 'observation'}));
    const original = {source: {sha: 'b'.repeat(40)}, rows};
    assert.deepEqual(leaks(original), ['posix-assign', 'bare-assign', 'windows-assign', 'unc-assign', 'flag-assign'],
        'the detector sees every planted location (non-vacuous)');
    const saved = JSON.stringify(original), result = publicSnapshot(original);
    assert.equal(JSON.stringify(original), saved, 'the original observation is preserved');
    assert.deepEqual(result.rows.map(row => row.via), [
        '$TOOL_DIR=[local path omitted] (set, but does not exist)', 'TOOL_DIR=[local path omitted]',
        'TOOL_DIR=[local path omitted]', 'TOOL_DIR=[local path omitted]',
        'tried --root=[local path omitted], then PATH', '$TOOL_DIR unset',
        'MIRROR=https://example.org/public/tool'
    ]);
    assert.deepEqual(leaks(result), [], 'no local location survives the public projection');
    assert.deepEqual(publicSnapshot(result), result, 'public projection is idempotent');
    for (let i = 0; i < rows.length; i++) {
        for (const key of [...STABLE_FIELDS, 'present']) assert.deepEqual(result.rows[i][key], rows[i][key]);
    }
});

test('committed public census carries no local location and refuses a planted one', () => {
    const committed = JSON.parse(readFileSync(output, 'utf8'));
    assert.deepEqual(leaks(committed), [], 'committed census leaks a local location');
    assert.deepEqual(publicSnapshot(committed), committed, 'committed census is already its public projection');
    const planted = structuredClone(committed);
    planted.rows[0].via = 'EXAMPLE_DIR=/home/example/leak';
    assert.deepEqual(leaks(planted), [planted.rows[0].id], 'leak control bites');
    assert.notDeepEqual(publicSnapshot(planted), planted, 'the committed-file guard would refuse the planted leak');
});

test('the census is a clean read: only files tracked in the checkout count, never the reading box (T7)', () => {
    // A stub census probing the shapes that made real reads drift between boxes:
    // a tracked fixture, a tracked directory, a gitignored corpus inside the tree,
    // a host file outside it (node itself, like /usr/bin/nasm), $HOME, and an input variable.
    const dir = mkdtempSync(join(tmpdir(), 'bwb-clean-'));
    try {
        mkdirSync(join(dir, 'scripts'));
        mkdirSync(join(dir, 'sub'));
        mkdirSync(join(dir, 'ignored'));
        writeFileSync(join(dir, 'scripts/oracle-census.mjs'), `import {existsSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
writeFileSync(process.argv[3], JSON.stringify({
    tracked: existsSync('tracked.txt'), trackedDir: existsSync('sub'), trackedAbs: existsSync(${JSON.stringify(join(dir, 'sub/x.txt'))}),
    ignored: existsSync('ignored/corpus.bin'), host: existsSync(process.execPath), home: existsSync(homedir()),
    env: process.env.I8086_VECTORS ?? null
}));
`);
        writeFileSync(join(dir, 'tracked.txt'), 'x');
        writeFileSync(join(dir, 'sub/x.txt'), 'x');
        writeFileSync(join(dir, '.gitignore'), 'ignored/\n');
        writeFileSync(join(dir, 'ignored/corpus.bin'), 'x');
        // gate-shapes-allow: builds this throwaway fixture repository; a missing or failing git throws, never yields a fixture.
        const git = args => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {stdio: 'ignore'});
        git(['init', '-q']);
        git(['add', '-A']);
        git(['commit', '-qm', 'stub']);
        const read = out => JSON.parse(readFileSync(out, 'utf8'));
        // Control: run directly, the stub sees the host (the drift this test exists for).
        const host = join(dir, 'host.json');
        execFileSync(process.execPath, [join(dir, 'scripts/oracle-census.mjs'), '--snapshot', host],
            {cwd: dir, env: {...process.env, I8086_VECTORS: '/somewhere'}});
        assert.deepEqual(read(host), {tracked: true, trackedDir: true, trackedAbs: true, ignored: true, host: true, home: true, env: '/somewhere'},
            'control: an unconstrained run reports host inputs as present');
        const clean = join(dir, 'clean.json');
        const saved = process.env.I8086_VECTORS;
        process.env.I8086_VECTORS = '/somewhere';
        try {
            runClean(dir, ['--snapshot', clean]);
        } finally {
            if (saved === undefined) delete process.env.I8086_VECTORS; else process.env.I8086_VECTORS = saved;
        }
        assert.deepEqual(read(clean), {tracked: true, trackedDir: true, trackedAbs: true, ignored: false, host: false, home: false, env: null},
            'a clean read counts tracked files only and passes no census input variable');
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
});
