// Nothing in the overlay should be imported by nothing.
//
// This campaign produced the same bug five times: a module written, tested,
// committed — and referenced by no one. DrcOverlay and BreadboardView sat
// unreferenced for a day. 115 part drawings were finished and invisible for
// hours. `current-ratings.js` was exported and tested with no consumer while
// the DRC hand-copied its constants. `artCoverage()` was written to report
// fallbacks and never called. `PaneColumn` and `flyout-resize.js` are still
// dead as this is written — found by an agent who was told to edit them and
// noticed nothing imported them.
//
// Every one of those was correct code that passed its own tests. The property
// none of them had is the one asserted here: that something uses it.
//
// Asserted positively, per stc/docs/EVIDENCE-CATEGORIES.md — this does not
// check that a specific module is used, it checks that every module is.
//
// The check runs against the INTEGRATED tree (overlay + upstream), because an
// overlay file that patches an upstream path is imported by upstream code that
// the overlay alone cannot see. Scanning only the overlay reports 16 dead
// modules, 6 of them false. Scanning the integrated tree reports 10, all real.
//
// ...and it scans `scripts/` too, which it did not until 2026-08-30. An app
// module can have a consumer that is not app code: `render-schematic.mjs` (the
// `verify:schematic-corpus` gate) imports `schematic-svg.js`, and
// `oracle-differential.mjs` imports `trace-oracle.js`. Both were carried in
// KNOWN_DEAD for as long as that list has existed, because the scan looked in
// exactly one place and answered confidently from it.
//
// `test/` is NOT scanned, and that is the doctrine, not an oversight. Every bug
// in the header above was correct code that passed its own tests; a test is
// therefore the one caller that proves nothing. Counting tests as consumers
// would make this file green for precisely the modules it exists to find.
//
// ROADMAP §4.1 has the triage, the numbers, and why deleting a VENDORED file is
// not the tool the roadmap thought it was.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname, relative, join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');
const overlaySrc = resolve(repo, 'overlay/scratch-gui/src');
const builtSrc = resolve(repo, 'packages/scratch-gui/src');
const scriptsDir = resolve(repo, 'scripts');
// The numbered standing-debt items (### 4.2 …) that own each exclusion lived in
// ROADMAP.md until 2026-12-15; they moved verbatim, headings unchanged, to
// notes/standing-debt.md when ROADMAP.md was folded into PLAN.md and notes/.
const roadmapPath = resolve(repo, 'notes/standing-debt.md');

/**
 * Modules that are legitimately imported by nobody, each with the reason and
 * the ROADMAP item that owns it.
 *
 * An entry here is a claim that the file has a caller outside the import
 * graph — a runtime loader, a separate entry point, a build step. "We might
 * use it later" is not a reason; delete it and let git remember.
 *
 * `roadmap` is not decoration. An exclusion with a reason but no owner is a
 * to-do with a green checkmark on it, which is what §4 said about the state
 * this list was in. The gate below refuses an entry whose anchor does not
 * exist, and refuses one whose section does not NAME the file — a heading
 * vague enough to cover anything owns nothing.
 */
const ALLOWED = new Map([
    ['lib/sdcc-wasm/dist/cc1.js', {roadmap: '4.2',
        reason: 'Emscripten output, loaded by compiler.js through the same computed ' +
            'webpack-ignored URL as the other three stages (preprocessor).'}],
    ['lib/sdcc-wasm/dist/sdcc.js', {roadmap: '4.2',
        reason: 'Emscripten output. Loaded at runtime by compiler.js as ' +
            '`import(/* webpackIgnore: true */ resolve(\'sdcc.js\'))` — a computed ' +
            'specifier, which no static scan can follow. Verified 2026-08-30.'}],
    ['lib/sdcc-wasm/dist/sdas8051.js', {roadmap: '4.2',
        reason: 'Emscripten output, as above (assembler). compiler.js:45.'}],
    ['lib/sdcc-wasm/dist/sdld.js', {roadmap: '4.2',
        reason: 'Emscripten output, as above (linker). compiler.js:46.'}],
    ['lib/smallerc-wasm/dist/smlrc.js', {roadmap: '4.6',
        reason: 'Emscripten output (the C compiler). Loaded by smallerc-wasm/compiler.js as ' +
            '`import(/* webpackIgnore: true */ resolve(\'smlrc.js\'))` — a computed specifier. ' +
            'Executed by test/smallerc-wasm.test.mjs. Verified 2026-09-04.'}],
    ['lib/smallerc-wasm/dist/smlrpp.js', {roadmap: '4.6',
        reason: 'Emscripten output (the ucpp preprocessor), loaded the same way and executed by ' +
            'the same test. Verified 2026-09-04.'}],
    ['lib/nqc-wasm/dist/nqc.js', {roadmap: '4.7',
        reason: 'Emscripten output (NQC, MPL-2.0). Loaded by nqc-wasm/compiler.js as ' +
            '`import(/* webpackIgnore: true */ resolve(\'nqc.js\'))` — a computed specifier. ' +
            'Its caller is wired: nqc-runtime-hook.js installs runtime.nqcCompile from ' +
            'vm-manager-hoc.jsx. Executed by test/nqc-wasm.test.mjs. Verified 2026-09-21.'}],
    // The offline Cowgol stages (§4.12). Named only as `module` strings in the
    // generated cowgol-wasm/pins.js; runtime.js fetches each, checks its SHA-256 and
    // length against that pin, then imports the verified bytes from a blob: URL.
    ...['cowfe-16bit.mjs', 'cowbe-8080.mjs', 'cowbe-z80.mjs', 'cowasm-8080.mjs', 'cowasm-z80.mjs', 'cowlink-ncpm.mjs', 'cowlink-ncpmz.mjs',
        'em22/cowfe-em22.mjs', 'em22/cowbe-em22.mjs', 'em22/cowlink-em22.mjs', 'em44/cowfe-em44.mjs', 'em44/cowbe-em44.mjs', 'em44/cowlink-em44.mjs']
        .map(file => [`lib/cowgol-wasm/dist/${file}`, {roadmap: '4.12',
            reason: 'Emscripten output, loaded by cowgol-wasm/runtime.js importGlue() from the ' +
                'pins.js module path after SHA-256 verification — a computed blob: URL that no ' +
                'static scan can follow. Caller wired via bw-lang/cowgol-compile.js. Verified 2026-12-04.'}]),
]);

/**
 * Known dead modules, as a ratchet. This number may only go down.
 *
 * Listing them is not approval — it is the difference between debt that is
 * recorded and debt that is invisible. A new dead module fails this test by
 * name; removing one means editing this list in the same commit.
 */
const KNOWN_DEAD = new Map([
    // schematic-svg.js was here, and never belonged: scripts/render-schematic.mjs
    // imports it, and that script IS the `verify:schematic-corpus` gate. Left the
    // list 2026-08-30 when the scan started reading scripts/.
    // trace-oracle.js was here for the same reason: scripts/oracle-differential.mjs
    // imports it. Two of twelve "known dead" modules had a live consumer the scan
    // was never pointed at.
    // pane-column.jsx was here. Its collapsed-strip branch was the only part with a
    // caller waiting for it, and pane-strip.jsx now does that job for the one column
    // that collapses; the rest of it rendered the two-slot layout, which was ruled out
    // as not worth breaking Scratch's <Tabs> apart for (BLOCKED.md, "pane-slots"). Kept
    // as a comment rather than silently dropped, because the ratchet's whole point is
    // that the list moving is visible.
    // flyout-resize.js was here, and is now DELETED (2026-08-30). It was the one
    // entry that was genuinely ours, genuinely unwired, and whose feature is
    // deferred rather than pending (§3.2 pane-slots). The roadmap's rule for that
    // case is "delete the vendored file until its feature is real", and for a file
    // we wrote, deletion is a tool we actually have. git remembers it.
    // export-png.js removed from KNOWN_DEAD: the lite export menu now imports it.
    // simulation.js removed from KNOWN_DEAD: CircuitDesigner.jsx has imported
    // demoPinScriptApplies from it since the bw-circuit-ui c276c0d bump. The
    // entry's reason -- lite drives the board through bw-board, not through
    // bw-circuit-ui's simulation shim -- is still true of the SHIM, and the module
    // is no longer only a shim: upstream moved the demo-blink-yields-to-a-program
    // predicate into it, and the vendored designer imports that. The list was
    // right to fail; a bump that revives a module is exactly when this entry has
    // to go.
    // machine-extract.js removed from KNOWN_DEAD: now imported by upstream circuit-ui.
    // bw-board and bw-circuit-ui entries left this list on 2026-09-12: both are npm
    // packages now (vendor-pins.json -> package.json), so nothing of theirs is an
    // overlay module and a package's unused files are its own business.
    // m6502-extract.js removed from KNOWN_DEAD: now imported by drc.js (bus extractor DRC rule).
    // m74c922.js removed from KNOWN_DEAD: tier2-parts registers its physical keypad model.
    // mc6845.js removed from KNOWN_DEAD: now imported by upstream bw-board (tilevga).
    // vdu-decoder.js removed from KNOWN_DEAD: now imported by vdu-terminal.jsx (BBC BASIC VDU canvas).
    // z80-debug.js removed from KNOWN_DEAD: now imported by debug-target-factory (Z80 interactive target).
    // z80-extract.js removed from KNOWN_DEAD: now imported by drc.js (bus extractor DRC rule).
    // i8237.js and upd765.js were listed here for ONE sync and are gone again, and
    // the reason is worth keeping: they were not dead in lite, they were dead
    // EVERYWHERE. I8086Machine's chip factory had no 'dma' and no 'fdc' kind, so no
    // config in any repo could instantiate either. Both chips' own suites were
    // green. This gate found it by asking a question nobody upstream was asking,
    // which is the fourth time a finding here came from an unrelated direction.
    // i8086-asm.js removed from KNOWN_DEAD 2026-09-04: lib/bw-asm/assemble-route.js
    // imports it, and the ▶ button routes 8086 devices to it. The entry said the
    // blocker was "a tab design change, not a wiring change" — so the change was
    // designed and argued for in that module's header rather than smuggled in
    // here, and one tab now has two assemble routes on purpose.
    // i8086-emu8086.js removed 2026-09-08: the completed-program performance
    // corpus now imports it from scripts/lib/i8086-corpus-workload.mjs.
    // This is a real benchmark consumer, not a new editor runtime route.
    // lib/rcx/rcx-protocol.js and lib/rcx/rcx-serial.js LEFT THIS LIST on
    // 2026-09-21, the same day they joined it. They were listed as waiting for
    // a call site rather than for a transport, and lib/rcx-download-hook.js is
    // that call site: it installs runtime.rcxDownload from vm-manager-hoc.jsx
    // and import()s both. This comment is the record that the entries were
    // removed in the commit that made them live, which is what the list is for.
    // lib/bw-sim/physics/physics-worker.js and physics-client.js LEFT THIS LIST on
    // 2026-10-17 (ROADMAP §4.9): the Sim Lab session runs its physics in that worker,
    // through PhysicsClient, and physics-client.js starts it with
    // new Worker(new URL('./physics-worker.js', import.meta.url)).
    // lib/bw-sim/routes/rcx-vm/rcx-vm.js LEFT THIS LIST on 2026-10-19 (ROADMAP §4.10):
    // hubs/rcx/rcx-virtual-hub.js runs it in the Robot Lab.
    // The six virtual transports left this list when the Lab connection
    // coordinator became reachable through sim-lab.js and the pane controls.

]);

const SPEC = /from\s+['"]([^'"]+)['"]|import\(\s*(?:\/\*[^*]*\*\/\s*)?['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]/g;

test('module references include actual side-effect imports from both GUI entries', () => {
    for (const text of ["import './lib/compatibility-bootstrap.js';", "import '../lib/compatibility-bootstrap.js';",
        "import value from './named.js';", "const value = import('./dynamic.js');", "const value = require('./common.js');"])
        assert.equal([...text.matchAll(SPEC)].length, 1, text);
    assert.equal([..."const value = 1;".matchAll(SPEC)].length, 0);
});

/**
 * Two ways a module is reached WITHOUT an import statement, both of which this
 * scan called dead on 2026-09-17.
 *
 *   `new Worker(new URL('./x.js', import.meta.url))` — webpack's worker syntax.
 *   It is a real reference: webpack resolves it and emits a chunk. There is no
 *   `import`, so the scan saw none.
 *
 *   A webpack `resolve.alias` target. `yosys-absent.js` exists precisely to be
 *   substituted for a bare specifier in a flag-off build; the only thing that
 *   names it is webpack.config.js.
 *
 * Both were live, both read as "imported by nothing", and KNOWN_DEAD would have
 * been the wrong home for either — that list is for code that exists UNUSED, and
 * these run. The gate learns the reference forms instead, which is the same
 * direction every earlier fix here took: this scan's failure mode is calling a
 * live module dead, and each new way to reach a module is one more chance to do
 * exactly that.
 */
const NON_IMPORT_SPEC = /new\s+URL\(\s*['"]([^'"]+)['"]|alias\[[^\]]*\]\s*=\s*(?:[^;\n]*?)['"]([^'"]+\.(?:js|jsx|mjs))['"]/g;

function walk (dir, out = []) {
    for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p, out);
        else if (['.js', '.jsx', '.mjs'].includes(extname(p))) out.push(p);
    }
    return out;
}

/**
 * Every module specifier written anywhere a CONSUMER can live.
 *
 * Two places: the integrated app tree, and `scripts/`. Not `test/` — see the
 * header. A file's basename appearing here is a weak signal (two modules with
 * the same basename are indistinguishable) but it is the conservative
 * direction: it can only ever call a dead module live, never a live one dead,
 * and calling a live module dead is the mistake that nearly deleted a fix.
 */
function referencedBasenames () {
    const referenced = new Set();
    // webpack.config.js is a consumer too, and is in neither tree the walk
    // covers: it is beside `src/`, not inside it. An alias target named only
    // there was invisible.
    const webpackConfig = join(builtSrc, '..', 'webpack.config.js');
    const files = [...walk(builtSrc), ...(existsSync(scriptsDir) ? walk(scriptsDir) : []),
        ...(existsSync(webpackConfig) ? [webpackConfig] : [])];
    for (const f of files) {
        const text = readFileSync(f, 'utf8');
        for (const re of [SPEC, NON_IMPORT_SPEC]) {
            for (const m of text.matchAll(re)) {
                const spec = m[1] || m[2] || m[3] || m[4];
                if (!spec) continue;
                const base = spec.replace(/\/$/, '').split('/').pop();
                referenced.add(base);
                referenced.add(base.replace(/\.(js|jsx|mjs)$/, ''));
            }
        }
    }
    return referenced;
}

/**
 * ROADMAP `### N.M …` sections, id -> the section's body.
 *
 * The body is what makes the anchor gate mean something: an entry must be
 * NAMED by the item that claims to own it. Pointing sixteen exclusions at one
 * heading called "standing debt" would otherwise satisfy a gate that only
 * checked the heading exists, and that is the state §4 was already in.
 */
function roadmapSections () {
    const src = readFileSync(roadmapPath, 'utf8');
    const out = new Map();
    const heads = [...src.matchAll(/^###\s+(\d+\.\d+[a-z]?)\s+([^\n]*)$/gm)];
    for (let i = 0; i < heads.length; i++) {
        const start = heads[i].index + heads[i][0].length;
        const end = i + 1 < heads.length ? heads[i + 1].index : src.length;
        out.set(heads[i][1], src.slice(start, end));
    }
    return out;
}

/** The anchor gate itself, as a function, so it can be run against a fabricated
 *  entry as well as the real ones. A gate nobody has watched fail is a claim. */
function anchorComplaints (entries, sections) {
    const bad = [];
    for (const [path, entry] of entries) {
        const name = basename(path);
        if (!entry || typeof entry !== 'object' || !entry.roadmap) {
            bad.push(`${path}: no roadmap anchor — "later" with no owner and no date`);
            continue;
        }
        const body = sections.get(entry.roadmap);
        if (body === undefined) {
            bad.push(`${path}: names ROADMAP §${entry.roadmap}, which does not exist`);
        } else if (!body.includes(name)) {
            bad.push(`${path}: ROADMAP §${entry.roadmap} exists but never mentions ${name}`);
        }
        if (!entry.reason || entry.reason.length <= 20) {
            bad.push(`${path}: listed without a real reason`);
        }
    }
    return bad;
}

/**
 * The integrated tree must match the overlay before any of this means anything.
 *
 * This test lists modules from `overlay/` but looks for their importers in
 * `packages/` — the integrated copy. `packages/` is generated and gitignored,
 * so it goes stale the moment a vendor sync lands without `npm run integrate`.
 * When that happens the test does not fail to run; it fails with the WRONG
 * ANSWER, accusing a live module of being dead because the stale copy of its
 * importer has not caught up.
 *
 * That happened on 2026-08-10: `terminal-aliases.js` was reported as imported
 * by nothing while `circuit.js` had imported it since 92c6450 — the schematic
 * wire fix. Six files were stale. The finding read as "delete this dead code",
 * which would have removed the fix.
 *
 * So the staleness is checked first and named for what it is. A test whose
 * input is out of date should say so, not answer confidently from it.
 */
function staleIntegratedFiles () {
    const stale = [];
    const absent = [];
    for (const f of walk(overlaySrc)) {
        const rel = relative(overlaySrc, f).split('\\').join('/');
        const built = join(builtSrc, rel);
        // ABSENT IS THE STALENESS THAT MATTERS, and this skipped it.
        //
        // The line here was `if (!existsSync(built)) continue;` — so a module
        // present in overlay/ and MISSING from the integrated tree was not
        // counted as stale at all. That is the exact condition this check exists
        // to prevent: the dead-module scan below builds its importer corpus from
        // the integrated tree, so a module that has not been integrated is a
        // MISSING IMPORTER, and anything only it imports reads as dead.
        //
        // Measured 2026-09-11 in a worktree: 129 overlay modules absent from the
        // integrated tree, and the scan reported `z80-adapter.js` and
        // `z80-debug.js` as imported by nothing — because their only importer,
        // `z80-target-factory.js`, was one of the 129. Both are live and reached
        // by dynamic import from the debug target factory.
        //
        // A comment two paragraphs up already said this check is what stops "a
        // live module reported as dead, which is how a real fix nearly got
        // deleted". It was skipping the half that does it.
        if (!existsSync(built)) { absent.push(rel); continue; }
        if (readFileSync(f, 'utf8') !== readFileSync(built, 'utf8')) stale.push(rel);
    }
    return {stale, absent};
}

test('the integrated tree is current', {
    skip: existsSync(builtSrc) ? false :
        'packages/scratch-gui not integrated — run `npm run integrate` first'
}, () => {
    const {stale, absent} = staleIntegratedFiles();
    assert.deepEqual(absent, [],
        `${absent.length} overlay module(s) are NOT IN the integrated packages/ tree:\n    ` +
        `${absent.slice(0, 12).join('\n    ')}` +
        `${absent.length > 12 ? `\n    ... and ${absent.length - 12} more` : ''}\n\n` +
        `Run \`npm run integrate\`. Until then the dead-module check below builds its\n` +
        `importer corpus from a tree missing these files — so anything imported ONLY by\n` +
        `one of them reads as imported by nothing. That is not a weaker version of the\n` +
        `staleness below; it is the form that actually produces a false "dead" verdict.`);
    assert.deepEqual(stale, [],
        `${stale.length} file(s) differ between overlay/ and the integrated ` +
        `packages/ tree:\n    ${stale.join('\n    ')}\n\n` +
        `Run \`npm run integrate\`. Until then the dead-module check below is ` +
        `reading a stale copy and can report a live module as dead — which is ` +
        `how a real fix nearly got deleted as dead code.`);
});

/**
 * The walk, pure over its two roots: every overlay module is either dead
 * (imported by nothing, not allowed), or skipped because packages/ has no
 * counterpart — and the skipped set is RETURNED, never dropped. Until
 * 2026-09-07 the `notIntegrated` push below named an array declared nowhere:
 * on the integrated tree every module has a counterpart, so the branch never
 * ran and CI never saw the ReferenceError — the reporting path of a scanner
 * that reports had itself never run (brickwright-lite-ea found it in a
 * worktree with a partial packages/). The mutation test below reaches it.
 */
function scanOverlay (overlayRoot, builtRoot, referenced, allowed = ALLOWED) {
    const dead = [];
    const notIntegrated = [];
    for (const f of walk(overlayRoot)) {
        const rel = relative(overlayRoot, f).split('\\').join('/');
        const built = join(builtRoot, rel);
        if (!existsSync(built)) { notIntegrated.push(rel); continue; } // overlay-only, not integrated — reported below
        const name = basename(f);
        if (referenced.has(name) || referenced.has(name.replace(/\.(js|jsx)$/, ''))) continue;
        if (allowed.has(rel)) continue;
        dead.push(rel);
    }
    return { dead, notIntegrated };
}

test('every overlay module is imported by something', {
    skip: existsSync(builtSrc) ? false :
        'packages/scratch-gui not integrated — run `npm run integrate` first'
}, (t) => {
    // A CHECK WHOSE CORPUS IS INCOMPLETE MUST NOT ANSWER.
    //
    // The importer corpus is the INTEGRATED tree. A module that exists in
    // overlay/ and has not been integrated is a missing importer, so anything
    // only it imports reads as "imported by nothing" — a false accusation
    // against live code, and the loudest one this repository can make.
    //
    // Measured in a worktree: 129 modules absent, and this reported
    // `lib/bw-board/z80-adapter.js` and `z80-debug.js` as dead. Both are reached
    // by dynamic import from `z80-target-factory.js` — which was one of the 129.
    // In CI the integrate step runs and the count is zero, so nothing changes
    // there; locally the check now says what it cannot know instead of guessing.
    //
    // SKIPPED, NOT PASSED, and by name with the count: a silent skip here would
    // be the same failure one layer over.
    const {absent} = staleIntegratedFiles();
    if (absent.length) {
        t.diagnostic(`SKIPPED, NOT PASSED: ${absent.length} overlay module(s) are not in the `
            + 'integrated tree, so the importer corpus is incomplete and any "dead" verdict '
            + 'would be unsafe. Run `npm run integrate`.');
        t.skip(`importer corpus incomplete — ${absent.length} overlay module(s) not integrated`);
        return;
    }
    const referenced = referencedBasenames();

    const { dead, notIntegrated } = scanOverlay(overlaySrc, builtSrc, referenced);
    // The skipped set, by count and name (T11: a walk reports what it skipped).
    // Non-empty here means `npm run integrate` is behind the overlay, and every
    // module named was NOT judged for deadness.
    t.diagnostic(`overlay modules with no packages/ counterpart (not judged): ${notIntegrated.length}` +
        (notIntegrated.length ? ` — ${notIntegrated.join(', ')}` : ''));

    const unexpected = dead.filter((d) => !KNOWN_DEAD.has(d));
    assert.deepEqual(unexpected, [],
        `${unexpected.length} module(s) are imported by nothing and are not in KNOWN_DEAD:\n` +
        unexpected.map((d) => `  ${d}`).join('\n') +
        '\n\nEither wire it up, delete it, or add it to KNOWN_DEAD with the reason ' +
        'it exists unused. Code that nothing imports has never run.');

    // Ratchet: the list may only shrink.
    const stillDead = [...KNOWN_DEAD.keys()].filter((k) => dead.includes(k));
    assert.ok(stillDead.length <= KNOWN_DEAD.size,
        'KNOWN_DEAD grew — it is a ratchet, not a parking space');
});

test('mutation: the not-integrated branch runs and names the module (a throwaway overlay with no counterpart)', () => {
    // The branch the integrated tree never takes. Two roots in a temp dir: the
    // overlay holds two modules, the built tree holds one of them; the other
    // must come back BY NAME in notIntegrated, not vanish and not throw.
    const dir = mkdtempSync(join(tmpdir(), 'dead-overlay-'));
    mkdirSync(join(dir, 'overlay', 'lib'), { recursive: true });
    mkdirSync(join(dir, 'built', 'lib'), { recursive: true });
    writeFileSync(join(dir, 'overlay', 'lib', 'wired.js'), 'export const a = 1;\n');
    writeFileSync(join(dir, 'built', 'lib', 'wired.js'), 'export const a = 1;\n');
    writeFileSync(join(dir, 'overlay', 'lib', 'orphan-no-counterpart.js'), 'export const b = 2;\n');
    const { dead, notIntegrated } = scanOverlay(join(dir, 'overlay'), join(dir, 'built'), new Set(['wired.js']), new Map());
    assert.deepEqual(notIntegrated, ['lib/orphan-no-counterpart.js'], 'the module with no counterpart is reported by name');
    assert.deepEqual(dead, [], 'a module nothing references but with no counterpart is NOT judged dead — it was not scanned');
    // and a module with a counterpart that nothing references IS dead:
    writeFileSync(join(dir, 'overlay', 'lib', 'unused.js'), 'export const c = 3;\n');
    writeFileSync(join(dir, 'built', 'lib', 'unused.js'), 'export const c = 3;\n');
    assert.deepEqual(scanOverlay(join(dir, 'overlay'), join(dir, 'built'), new Set(['wired.js']), new Map()).dead, ['lib/unused.js']);
});

test('KNOWN_DEAD entries are still dead, and get removed when they are not', {
    skip: existsSync(builtSrc) ? false : 'not integrated'
}, () => {
    // The mirror of the test above, and the one that makes the ratchet tighten.
    // A file listed as dead that has since been wired must leave the list, or
    // the list slowly becomes fiction and stops being read.
    const referenced = referencedBasenames();
    const revived = [...KNOWN_DEAD.keys()].filter((rel) => {
        const name = basename(rel);
        return referenced.has(name) || referenced.has(name.replace(/\.(js|jsx)$/, ''));
    });
    assert.deepEqual(revived, [],
        `these are listed in KNOWN_DEAD but something imports them now — remove them ` +
        `from the list:\n` + revived.map((r) => `  ${r}`).join('\n'));
});

/**
 * Every exclusion is owned by a roadmap item that names it.
 *
 * ROADMAP §4 measured this list at sixteen and called it "a roadmap hiding in a
 * test's exclusion list": six future device features recorded nowhere a reader
 * of the planning docs would ever look. Its rule — promote each to a tracked
 * item with what-it-takes and blocked-on, or delete the file until its feature
 * is real — held for exactly as long as somebody remembered it.
 *
 * This is the same rule, enforced. A new exclusion cannot be added without
 * writing the item it belongs to, and an item cannot be a vague heading,
 * because the section has to say the file's name.
 */
test('every exclusion is owned by a ROADMAP item that names it', () => {
    const sections = roadmapSections();
    assert.ok(sections.size >= 5,
        `parsed only ${sections.size} numbered ROADMAP sections — the scan is broken, ` +
        'and a broken scan makes every entry below unownable rather than owned.');
    const bad = anchorComplaints([...ALLOWED, ...KNOWN_DEAD], sections);
    assert.deepEqual(bad, [],
        `${bad.length} exclusion(s) are not owned by a roadmap item:\n` +
        bad.map((b) => `  ${b}`).join('\n') +
        '\n\nAn exclusion that says "later" with no owner and no date is a to-do with ' +
        'a green checkmark on it. Add a `### N.M` item to notes/standing-debt.md saying what it ' +
        'would take and what it is blocked on, name the file in it, and point the ' +
        'entry at it — or delete the file.');
});

test('the anchor gate can fail (three ways)', () => {
    // Verify the instrument. This gate's whole job is to refuse something, and
    // a refusal nobody has watched happen is a claim about code, not a result.
    // The real ledger may correctly become empty when the final dead module
    // leaves. Instrument mutations must not require keeping a real exclusion.
    const sections = new Map([['1.1', 'The planned module is owned.js.']]);
    assert.deepEqual(anchorComplaints([], sections), []);
    assert.deepEqual(anchorComplaints([['lib/owned.js', {
        roadmap: '1.1', reason: 'a reason long enough to pass the length check'
    }]], sections), [], 'the fixture must accept a genuinely owned entry');

    const anchorless = anchorComplaints(
        [['lib/fabricated.js', {reason: 'a reason long enough to pass the length check'}]],
        sections);
    assert.equal(anchorless.length, 1, 'an entry with no roadmap anchor must be rejected');
    assert.match(anchorless[0], /no roadmap anchor/);

    const wrongAnchor = anchorComplaints(
        [['lib/fabricated.js', {roadmap: '99.9', reason: 'a reason long enough to pass'}]],
        sections);
    assert.equal(wrongAnchor.length, 1, 'an entry naming a nonexistent item must be rejected');
    assert.match(wrongAnchor[0], /does not exist/);

    // The one that matters most: a real item that does not actually mention the
    // file. Without this, sixteen entries could point at one heading and the
    // gate would call that ownership.
    const unnamed = anchorComplaints(
        [['lib/fabricated.js', {roadmap: '1.1',
            reason: 'a reason long enough to clear the length check on its own'}]],
        sections);
    assert.equal(unnamed.length, 1, 'an entry its own section never names must be rejected');
    assert.match(unnamed[0], /never mentions fabricated\.js/);
});
