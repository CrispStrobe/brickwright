/**
 * Every fetch that decides what ships names an IMMUTABLE object.
 *
 * THE DEFECT, IN ONE SENTENCE
 * ---------------------------
 * A fetch by mutable name quotes a freshness it does not have.
 *
 * It is not hypothetical here. On 2026-08-23 `sync-bw-board.mjs` fetched
 * `<repo>/master/<file>` from the raw CDN, the CDN served a cached copy of the
 * PREVIOUS commit, the run printed "synced from bw-board@master", and
 * vendor-pins.json was never touched. Every word of that was well-formed. The
 * content was wrong and nothing in the tree recorded which commit had actually
 * arrived. The same shape, four more times, is what this branch closed:
 * `SB3CREATOR_REF='main'` in two sync scripts, a clone with no ref at all, a
 * SEVEN-CHARACTER sha treated as a pin, and 48 `uses:` on publisher-movable
 * tags.
 *
 * WHY THIS IS A CENSUS AND NOT A PATTERN MATCHER
 * ----------------------------------------------
 * A pattern matcher answers "is anything I thought of wrong?". The failure
 * this repo keeps meeting is the fetch site nobody thought of — so the gate
 * asserts the SET of fetch sites equals a declared table, and a site that is
 * new, moved, or reworded is red until somebody writes down which class it is
 * in. Declaring a site is cheap; the point is that it cannot happen silently.
 *
 * THE INSTRUMENT IS CHECKED BEFORE THE SUBJECT
 * ---------------------------------------------
 * Three ways this gate could report a clean sweep over nothing, each closed by
 * a test below:
 *
 *   - the detectors stop matching (a regex edit, a rename): `the detectors
 *     still fire` runs them over a synthetic offender built here in the file.
 *   - the scan walks no files: asserted non-empty, with a floor.
 *   - THE SCAN WALKS THIS FILE. This is not a hypothetical either — the best
 *     finding of the provenance campaign was a gate that walked a tree
 *     containing the prover, so every string-literal target matched itself and
 *     the gate could never fail. This file necessarily contains examples of
 *     exactly what it forbids. It is excluded BY EXACT PATH, that exclusion is
 *     a single named constant, and a test asserts the exclusion list is that
 *     one path and nothing else — so widening it to hide a real offender is a
 *     visible diff and not a quiet one.
 *
 * SCOPE, STATED BECAUSE IT IS NARROWER THAN "every fetch in lite"
 * ---------------------------------------------------------------
 *   - VENDORED trees are excluded (packages/, the vendored lib/ subtrees, the
 *     examples gallery). Their provenance is vendor-pins.json's job; scanning
 *     them would make every vendor bump churn this table for content lite does
 *     not author.
 *   - `.md` is excluded. A clone command in a document is an instruction to a
 *     human, not a fetch the build performs. Those instances are listed in
 *     docs/FETCH-PINNING.md instead of gated here.
 *   - COMMENT LINES are stripped before matching. A URL inside a comment is
 *     prose about a fetch, not a fetch — and without this, the explanation of
 *     a defect trips the gate that forbids it.
 *   - It gates NAMES, not delivery. `sha256`-verified content (the emu8051
 *     WASM) is strictly stronger and is noted where it applies; nothing here
 *     asserts a server sent what it promised.
 */
import {test, describe} from 'node:test';
import {nativeBenchmarkFetchPin} from '../scripts/lib/native-benchmark-fetch-pin.mjs';
import {cadSdkFetchPins} from '../scripts/lib/cad-sdk-fetch-pins.mjs';
import {currentJoltFetchPin} from '../scripts/lib/sim-engine-admission.mjs';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, rmSync, lstatSync} from 'node:fs';
import {execFileSync, execSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {resolveRef, recordPin, FULL_SHA as LIB_FULL_SHA} from '../scripts/lib-pin.mjs';

const ROOT = path.join(import.meta.dirname, '..');

// THE self-exclusion. One path, named once, asserted below to be the whole of
// the exclusion. See the header.
const THIS_GATE = 'test/fetch-pinning.test.mjs';

const VENDORED = [
    /^packages\//,
    /^node_modules\//,
    /^overlay\/scratch-gui\/src\/lib\/(emu8051|libraries|parts-data)\//,
    /^overlay\/scratch-gui\/src\/lib\/sb3-creator/,
    /^overlay\/scratch-gui\/(examples|static\/microbit-sim)\//,
    /(^|\/)package-lock\.json$/,
    /(^|\/)Cargo\.lock$/
];

const FULL_SHA = /^[0-9a-f]{40}$/;

// A fetch site is a place that resolves an external NAME to CONTENT. These are
// the shapes lite has; a new shape is a reason to add a detector, and adding
// one shows up as new census rows rather than as silence.
const DETECTORS = [
    ['raw', /raw\.githubusercontent\.com\/[^\s'"`)\\]+/g],
    ['codeload', /codeload\.github\.com\/[^\s'"`)\\]+/g],
    ['release', /github\.com\/[^\s'"`)\\]+\/releases\/download\/[^\s'"`)\\]+/g],
    ['archive', /github\.com\/[^\s'"`)\\]+\/archive\/[^\s'"`)\\]+/g],
    // Firmware is not on a GitHub CDN. The Pico ▶ Run path (N3c) fetches the
    // MicroPython UF2 from micropython.org, so the GitHub-only detectors above
    // would sweep clean over it — the exact "fetch site nobody thought of" this
    // census exists to catch. Detected here so it must be classed, not silent.
    ['micropython', /micropython\.org\/[^\s'"`)\\]+/g],
    // The ARM GNU toolchain (N11a) is fetched from developer.arm.com, not a
    // GitHub CDN, so — like the micropython.org row above — the GitHub detectors
    // would sweep clean over a 171 MB download. Detected here so it must be
    // classed, not silent.
    ['arm', /developer\.arm\.com\/[^\s'"`)\\]+/g],
    ['ifarchive', /www\.ifarchive\.org\/[^\s'"`)\\]+/g],
    ['git', /git\s+(?:clone|ls-remote)\s[^\n]*/g],
    // `uses:` is a GitHub Actions keyword, so it is matched ONLY in workflow
    // files and only at a `uses:` key (job or step). An unanchored `/uses:/` reads
    // `refuses: ${…}` in a script and `'…board uses:'` in a component as
    // action references — three false offenders out of a first run, which is
    // its own small lesson about detectors that match on a suffix.
    ['uses', /^[ \t]*-?[ \t]*uses:[ \t]*(\S+)/gm, /^\.github\/workflows\/.*\.ya?ml$/]
];

/**
 * Drop comment LINES only — never mid-line, which would eat `https://`.
 */
const stripComments = (text, file) => {
    const ext = path.extname(file);
    const isCode = ['.mjs', '.js', '.jsx', '.cjs', '.ts', '.rs'].includes(ext);
    const isHash = ['.yml', '.yaml', '.sh', '.toml'].includes(ext);
    if (!isCode && !isHash) return text;
    return text.split('\n').map((line) => {
        const t = line.trim();
        if (isHash && t.startsWith('#')) return '';
        if (isCode && (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*'))) return '';
        return line;
    }).join('\n');
};

const trackedFiles = () => execSync('git ls-files -z', {cwd: ROOT, maxBuffer: 1 << 28})
    .toString().split('\0').filter(Boolean);
const scanFiles = () => trackedFiles()
    .filter((f) => f !== THIS_GATE)
    .filter((f) => path.extname(f) !== '.md')
    .filter((f) => !VENDORED.some((r) => r.test(f)));

/**
 * Extensions whose contents this walk is MEANT to scan. Used only to decide
 * which skips are worth reporting -- the walk itself still reads everything,
 * because a fetch site could appear in a file type nobody anticipated.
 */
const TEXT_EXT = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.json',
    '.yml', '.yaml', '.sh', '.css', '.html', '.svg']);

/**
 * [{file, kind, text}] over the scanned tree, comments stripped.
 *
 * REPORTS WHAT IT SKIPPED, because a scanner's silence is not evidence. Two
 * guards below drop files: one for anything unreadable, one for anything
 * holding a NUL. Until 2026-09-07 both were bare `continue`s, and that is not
 * a small thing: test/pin-move-chain.test.mjs has the same NUL guard and it
 * silently skipped test/fetch-pinning.test.mjs -- THIS FILE -- for as long as
 * this file held a NUL, hiding a stale pin sha inside a file that gate exists
 * to scan. It reported clean the whole time. A file the tooling calls binary
 * is a file your gates do not read, and nothing in the run says so.
 *
 * SURPRISING SKIPS ONLY. The naive remedy -- name every skipped file -- prints
 * about ninety PNG and .bin names here on every run, because `scanFiles`
 * filters .md and the vendored trees but not by extension. A count over the
 * wrong set is a different question, not a smaller answer. So: name the
 * skipped files this walk was MEANT to read, and count the rest.
 *
 * FOR THIS WALK THAT NAMED SET IS CURRENTLY EMPTY, and the reason is worth
 * recording rather than discovering later: the three NUL-bearing source files
 * in this repo all live under `node_modules/bw-board/src/` and
 * `.../bw-circuit-ui/`, which VENDORED already excludes before the NUL guard
 * is reached. So this walk skips 93 binaries and no source. If a NUL ever
 * appears in a file this walk was meant to read, the line names it.
 */
const scanHits = (files, onSkip) => {
    const hits = [];
    const skipped = {unreadable: [], nul: []};
    for (const f of files) {
        let text;
        try { text = readFileSync(path.join(ROOT, f), 'utf8'); }
        catch { skipped.unreadable.push(f); continue; }
        if (text.indexOf('\0') !== -1) { skipped.nul.push(f); continue; }
        const body = stripComments(text, f);
        for (const [kind, re, only] of DETECTORS) {
            if (only && !only.test(f)) continue;
            for (const m of body.matchAll(re)) {
                hits.push({file: f, kind, text: (m[1] ?? m[0]).trim().replace(/\s+/g, ' ')});
            }
        }
    }
    if (onSkip) onSkip(skipped);
    return hits;
};

/** One line per skip class, naming only the files the walk meant to read. */
const describeSkips = ({unreadable, nul}) => {
    const lines = [];
    for (const [what, list] of [['unreadable', unreadable], ['holding a NUL', nul]]) {
        if (!list.length) continue;
        const surprising = list.filter((f) => TEXT_EXT.has(path.extname(f)));
        const rest = list.length - surprising.length;
        lines.push(surprising.length
            ? `skipped ${surprising.length} source file(s) ${what}: ${surprising.join(', ')}`
              + (rest ? ` (and ${rest} non-source file(s))` : '')
            : `skipped ${rest} non-source file(s) ${what}`);
    }
    return lines;
};

// Local reusable workflows execute the caller's commit, without an @ref. This
// is deliberately a narrow recognizer for block mappings, not a YAML parser:
// unsupported/ambiguous structure cannot qualify a local call. Scalar and
// sequence bodies never acquire mapping ancestry just because their text
// contains `jobs:`, `uses:` or `workflow_call:`.
const workflowMappings = (source, file) => {
    const root = {indent: -1, mapping: true, structured: true, children: []};
    const stack = [root];
    const lines = new Map();
    stripComments(source, file).split('\n').forEach((line, number) => {
        if (!line.trim()) return;
        const indent = line.match(/^ */)[0].length;
        while (stack.at(-1).indent >= indent) stack.pop();
        const parent = stack.at(-1);
        const match = line.match(/^ *(?:([A-Za-z_][\w-]*)|'([A-Za-z_][\w-]*)'|"([A-Za-z_][\w-]*)"):(?:[ \t]+(.*)|[ \t]*)$/);
        const value = (match?.[4] || '').replace(/(?:^|[ \t]+)#.*$/, '').trim();
        const node = {parent, indent, key: match?.[1] || match?.[2] || match?.[3], value,
            mapping: Boolean(match) && value === '',
            structured: parent.structured && parent.mapping && Boolean(match), children: []};
        parent.children.push(node);
        lines.set(number, node);
        stack.push(node);
    });
    return {root, lines};
};
const unambiguousMapping = (node) => Boolean(node?.structured && node.mapping
    && node.children.every((child) => child.structured && child.indent === node.children[0].indent)
    && new Set(node.children.map((child) => child.key)).size === node.children.length);
const childNamed = (node, key) => node?.children.find((child) => child.key === key);
const isLocalUse = (ref) => ref.startsWith('.') || ref.startsWith('/');
const readWorkflow = (file) => {
    const absolute = path.join(ROOT, file);
    assert.ok(lstatSync(absolute).isFile(), `${file} is not a regular workflow file`);
    const source = readFileSync(absolute, 'utf8');
    assert.ok(!source.includes('\0'), `${file} is not workflow text`);
    return source;
};
const localWorkflowProblems = (file, source, tracked, read = readWorkflow) => {
    const body = stripComments(source, file);
    const {root, lines} = workflowMappings(source, file);
    const usesDetector = DETECTORS.find(([kind]) => kind === 'uses')[1];
    const problems = [];
    let count = 0;
    for (const match of body.matchAll(usesDetector)) {
        const ref = match[1];
        if (!isLocalUse(ref)) continue;
        count++;
        const line = body.slice(0, match.index).split('\n').length - 1;
        const reject = (reason) => problems.push(`${file}:${line + 1} ${ref}: ${reason}`);
        if (!/^\.\/\.github\/workflows\/[A-Za-z0-9_][A-Za-z0-9_.-]*\.ya?ml$/.test(ref)) {
            reject('expected ./.github/workflows/<filename>.yml or .yaml without a ref or subdirectory');
            continue;
        }
        const use = lines.get(line);
        const job = use?.parent;
        const jobs = job?.parent;
        if (!/^\.github\/workflows\/[A-Za-z0-9_][A-Za-z0-9_.-]*\.ya?ml$/.test(file)
            || !unambiguousMapping(root) || !unambiguousMapping(jobs) || !unambiguousMapping(job)
            || jobs !== childNamed(root, 'jobs') || use?.key !== 'uses' || use.value !== ref) {
            reject('local reusable workflow calls must be an unambiguous jobs.<id>.uses value');
            continue;
        }
        const target = ref.slice(2);
        if (!tracked.has(target)) {
            reject('callee is not tracked by git');
            continue;
        }
        let callee;
        try { callee = workflowMappings(read(target), target).root; }
        catch (error) { reject(`callee cannot be read as workflow text: ${error.message}`); continue; }
        const events = childNamed(callee, 'on');
        const callable = childNamed(events, 'workflow_call');
        if (!unambiguousMapping(callee) || !unambiguousMapping(events) || !unambiguousMapping(callable)) {
            reject('callee must declare an unambiguous on.workflow_call mapping');
        }
    }
    return {count, problems};
};

// ─── the declared census ──────────────────────────────────────────────────────
//
// Every non-`uses:` fetch site in the tree, with the class that makes it
// immutable — or, for the two that are not, the reason stated instead of
// hidden. External `uses:` is not enumerated row-by-row: every one requires
// 40-hex, with a separate structural check for same-commit local workflows.
//
// CLASSES
//   sha-const     the ref is a constant in the SAME file, asserted 40-hex below
//   resolved-var  the ref is an interpolation of a variable this file resolved
//                 through the commits API before fetching anything (lib-pin.mjs)
//   validated-input  the ref comes from a manifest and is required to be a full
//                 40-hex SHA before any fetch (recovery CLI controls exercise it)
//   shell-pin     the ref is a shell variable read from vendor-pins.json, and
//                 the step itself refuses a value that is not 40-hex
//   resolver      not a content fetch: it reads a NAME to PRODUCE a sha. This
//                 is the fix, not the defect.
//   source-link   not a build fetch: a source-availability link emitted for
//                 users, or its exact fixture assertion; validated by notices tests.
//   content-hash  the NAME is mutable (a release tag) but the CONTENT is
//                 sha256-verified against a constant in the same file BEFORE
//                 anything is written. Strictly stronger than sha-addressing,
//                 which authenticates a name and then trusts whatever bytes
//                 arrive: a moved tag, a replaced asset and a compromised CDN
//                 all fail closed here. Not `waived` — nothing is being
//                 excused — and not `sha-const`, because the URL carries a tag.
//   admission-policy  not a fetch: an exact versioned admission record or URL
//                 validation template. Pending records authorize no download;
//                 only the separately declared current producer is content-bound.
//   waived        genuinely cannot be sha-addressed; reason required
// Check detector liveness before building census rows that use these detectors.
const assertDetectorLiveness = () => {
        // If a regex is edited into uselessness, every assertion below reports a
        // clean sweep over an empty list. This runs the SAME detectors over a
        // synthetic offender assembled here, so their liveness does not depend
        // on the tree containing an offender — which, after this branch, it
        // does not. The strings are split so this file is not itself an
        // offender under its own patterns.
        const H = 'https://';
        const offender = [
            `const R = "${H}raw.` + 'githubusercontent.com/o/r/main/f.js";',
            `curl ${H}codeload.` + 'github.com/o/r/tar.gz/main',
            `${H}git` + 'hub.com/o/r/releases/download/v1/a.zip',
            `${H}git` + 'hub.com/o/r/archive/main.tar.gz',
            `git clone ${H}git` + 'hub.com/o/r /tmp/r',
            `${H}micropython.` + 'org/resources/firmware/RPI_PICO.uf2',
            `${H}developer.` + 'arm.com/-/media/Files/downloads/gnu/x/binrel/arm-gnu-toolchain.tar.xz',
            `${H}www.ifarchive.` + 'org/if-archive/interpreter.zip',
            'uses: actions/checkout@' + 'v4'
        ].join('\n');
        const fired = new Set();
        for (const [kind, re] of DETECTORS) {
            if (new RegExp(re.source, re.flags).test(offender)) fired.add(kind);
        }
        assert.deepEqual([...fired].sort(), DETECTORS.map(([k]) => k).sort(),
            'a detector matched nothing in a string built to contain one of each. '
            + 'Every result below is therefore meaningless. Fix the pattern first.');
};
assertDetectorLiveness();

const CENSUS = [
    nativeBenchmarkFetchPin(ROOT, new Set(trackedFiles()), DETECTORS),
    ...cadSdkFetchPins(ROOT, new Set(trackedFiles()), DETECTORS),
    {
        file: 'scripts/package-portable-cpu.mjs', kind: 'raw',
        text: readFileSync(path.join(ROOT, 'scripts/package-portable-cpu.mjs'), 'utf8')
            .match(/^const source = 'https:\/\/(raw\.githubusercontent\.com\/CrispStrobe\/cw-board\/[0-9a-f]{40}\/)';$/m)[1],
        class: 'sha-const',
        why: 'The independently released CPU cores use an immutable bw-board revision and verify every file against its pinned SHA-256 before staging.'
    },
    {
        file: 'scripts/package-portable-players.mjs', kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/cw-board/${pc.commit}/${path}',
        class: 'validated-input',
        why: 'The 386 player manifest supplies a full Git revision checked before the shared staging function fetches and verifies each file against the manifest SHA-256.'
    },
    {
        file: 'scripts/build-cowgol-cpm-wasm.sh', kind: 'raw',
        text: 'raw.githubusercontent.com/emscripten-core/emscripten/${emscripten_commit}/$notice', class: 'sha-const',
        why: 'Fallback for LICENSE and AUTHORS when the installed Emscripten SDK omits them. The full commit names the same 6.0.2 release required by the build.'
    },
    {
        file: 'scripts/i80386-native-font-selection/run.py', kind: 'raw',
        text: 'raw.githubusercontent.com/google/fonts/', class: 'sha-const',
        why: 'The selected Roboto Mono font and Apache notice URLs contain the fixed full 40-hex Google Fonts commit in this file. The URL guard rejects movable and unsafe paths before the bounded input GET; the separately pinned byte lengths and SHA-256 values must match before staging.'
    },
    {
        file: 'scripts/i80386-native-font-selection/reader.py', kind: 'raw',
        text: 'raw.githubusercontent.com/google/fonts/', class: 'sha-const',
        why: 'Independent original-byte reader for the same fixed full-commit font and notice constants. It rechecks URL shape and selected bytes without performing a fetch; the producer is the only native-font GET site.'
    },
    {
        file: 'scripts/i80386-native-font-selection/controls.py', kind: 'raw',
        text: 'raw.githubusercontent.com/google/fonts/', class: 'source-link',
        why: 'Pure mocked positive and hostile-URL controls construct a full-commit Google Fonts source string. They do not request content or stage a font.'
    },
    {
        file: 'scripts/run-i80386-hdd-gui-actual.py', kind: 'raw',
        text: 'raw.githubusercontent.com/google/fonts/', class: 'validated-input',
        why: 'The separately admitted native-font reference supplies a URL. Before curl, the GUI producer requires the exact Google Fonts origin, a lowercase full 40-hex commit and a safe nonempty path; exact admitted byte length and SHA-256 are checked before staging.'
    },
    {
        file: 'scripts/read-i80386-hdd-gui-originals.py', kind: 'raw',
        text: 'raw.githubusercontent.com/google/fonts/', class: 'validated-input',
        why: 'Standalone original reader validates the same full-commit URL and source/content joins. It reads retained originals and does not fetch any content.'
    },
    {
        file: 'test/i80386-hdd-gui-actual.test.mjs', kind: 'raw',
        text: 'raw.githubusercontent.com/google/fonts/', class: 'source-link',
        why: 'An inert full-commit font and notice fixture used by the mocked current GUI controls. The synthetic URLs are never requested from the network.'
    },
    {
        file: 'test/fixtures/model-files/axis-plotter-source/README.txt', kind: 'git',
        text: 'git clone https://github.com/CrispStrobe/brickwright-lite.git brickwright-lite',
        class: 'shell-pin',
        why: 'Historical source-package reproduction instructions, never executed by the app or its build. The next command checks out the full reference commit df32b7ff33595406ce7356d249ec61baec1fecf6 before using any sources; SHA_CONSTANTS checks that checkout remains a full SHA.'
    },
    {
        file: '.github/workflows/crispbasic.yml', kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/d6f09f79a6c73a2fcdf7f53b75624aa01f096baf/projects/picobb-rp2040/bbcbasic_console_pico_filesystem.uf2',
        class: 'content-hash',
        why: 'The PicoBB qualification workflow fetches this UF2 from a full Media Lab commit and verifies the SHA-256 pinned in picobb.lock.json before using it.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-lang/opense-tokenizer.js', kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/47a3c1b39dc62170c144922eebc092089930fdf4/zmakebas-1.8.6/',
        class: 'content-hash',
        why: 'The zmakebas WebAssembly tokenizer is fetched on demand from a full Media Lab commit and its SHA-256 is checked before it is instantiated.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js', kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${revision}/projects/kim1-cpm65/${name}.zip',
        class: 'content-hash',
        why: 'revision is one of the full Media Lab commits named in this module, and every archive carries a pinned SHA-256 that activation checks.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/library-media.js', kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/d748cf144b6c19a9817094d688b3c0f20e50f431/opense-basic/opense.rom',
        class: 'content-hash',
        why: 'The OpenSE BASIC ROM comes from a full Media Lab commit and its catalog entry pins the SHA-256 that activation checks.'
    },
    {
        file: 'test/machine-console-window-blur.test.mjs', kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/d748cf144b6c19a9817094d688b3c0f20e50f431/opense-basic/opense.rom',
        class: 'content-hash',
        why: 'Opt-in live test (BW_TEST_OPENSE_KEYBOARD): fetches the ROM from a full Media Lab commit and asserts its SHA-256 before booting it.'
    },
    {
        file: 'test/steamboat-catalog.test.mjs', kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${entries[0].revision}/projects/steamboat-willie/media/',
        class: 'source-link',
        why: 'Expected-URL assertion: the test asserts entries[0].revision is a full 40-hex SHA and requests nothing from the network.'
    },
    {
        file: 'test/sync-examples-remote.test.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/${REPO}/${AFTER}/',
        class: 'source-link',
        why: 'Offline expected-URL fixture: AFTER is a synthetic full 40-hex SHA. The production CLI '
           + 'runs with an injected fetch recorder that returns local fixture bytes and rejects unexpected '
           + 'URLs; no network request occurs. The production sync-examples fetch is declared separately.'
    },
    {
        file: 'test/vendor-bundles-targeted.test.mjs', kind: 'raw',
        text: 'raw.githubusercontent.com/${UPSTREAM_REPO}/${candidate}/extensions/CrispStrobe/arrays.js',
        class: 'source-link',
        why: 'Offline expected-URL assertion, not a real fetch: candidate is a synthetic 40-hex SHA and the subprocess fetch is replaced by an injected recorder returning synthetic source. The production rawURL site and immutable bundle receipts are judged separately.'
    },
    {
        file: 'docs/receipts/2026-11-28-lp1-sdcc-historical-build.json', kind: 'archive',
        text: 'github.com/madler/zlib/archive/refs/tags/v1.2.13.tar.gz',
        class: 'source-link',
        why: 'Metadata receipt for the optional SDCC package\'s historical build, never fetched by the app, '
           + 'its build or any test. It quotes the Emscripten zlib port\'s own upstream archive URL, which names '
           + 'a movable tag; the receipt does not trust the tag but records the archive\'s sha512, the full '
           + 'source commit 04f42ceca40f73e2978b50e93806c2a18c1281fc and the notice blob beside it.'
    },
    {
        file: 'test/makecode-context-recovery-cli.test.mjs', kind: 'raw',
        text: 'raw.githubusercontent.com/microsoft/pxt-arcade/${sha}/docs/control.md',
        class: 'source-link',
        why: 'Expected URL assertion for the immutable manifest SHA in an offline CLI control. The injected fetch records URLs and returns synthetic tutorial text; no real content is downloaded.'
    },
    {
        file: 'scripts/recover-makecode-context.mjs', kind: 'raw',
        text: 'raw.githubusercontent.com/microsoft/pxt-arcade/${revision}/${document}',
        class: 'validated-input',
        why: 'The manifest source URL must match the full 40-hex commit regex before selected inputs are fetched. '
            + 'Mutable tags, branches and abbreviated SHAs are refused before any network call; recovery CLI controls exercise these refusals.'
    },
    {
        file: 'docs/receipts/2026-10-08-tutorial-project-inputs.json', kind: 'raw',
        text: 'raw.githubusercontent.com/microsoft/pxt-arcade/8ae4f42df2b2f4a0472b0da04c3cdcd3438dbb02/LICENSE',
        class: 'source-link',
        why: 'License provenance URL at the immutable tutorial source commit; receipt only, not an executable fetch.'
    },
    ...['bw-board', 'bw-circuit-ui'].map(name => {
        const repo = name === 'bw-board' ? 'cw-board' : 'cw-circuit-ui';
        return {
            file: 'overlay/scratch-gui/static/licenses/bw-packages.sources.json',
            kind: 'archive',
            text: `github.com/CrispStrobe/${repo}/archive/${JSON.parse(readFileSync(path.join(ROOT, 'vendor-pins.json'), 'utf8'))[name]}.tar.gz`,
            class: 'source-link',
            why: 'Public source-availability link, not executed by the build. Notices check asserts the exact full pinned SHA and mirrored manifest bytes.'
        };
    }),
    {
        file: 'scripts/package-upstream-notices.mjs', kind: 'archive',
        text: 'github.com/CrispStrobe/${repo}/archive/${sha}.tar.gz', class: 'source-link',
        why: 'Emits links only; package allowlist and full commit SHA are validated before writing the source manifest.'
    },
    {
        file: 'test/package-upstream-notices.test.mjs', kind: 'archive',
        text: 'github.com/CrispStrobe/cw-circuit-ui/archive/${pins[', class: 'source-link',
        why: 'Fixture assertion for generated source-availability links; no network request is made.'
    },
    {
        file: '.github/workflows/build.yml', kind: 'git',
        text: 'git clone --filter=blob:none --no-checkout https://github.com/CrispStrobe/cw-circuit-ui.git /tmp/bw-circuit-ui',
        class: 'shell-pin',
        why: 'Provenance source is checked out to the validated 40-hex UI_PIN, HEAD equality is asserted, then installed package bytes are compared against the pinned Git archive.'
    },
    {
        file: '.github/workflows/build.yml', kind: 'git',
        text: 'git clone --filter=blob:none --no-checkout "https://github.com/CrispStrobe/$REPO.git" "/tmp/$PACKAGE"',
        class: 'shell-pin',
        why: 'Browser build loops over the two fixed package names, validates full PACKAGE_PIN, checks out that commit and asserts HEAD before verifying installed bytes.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/chip8.js', kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${release}/projects/chip8-octo/',
        class: 'sha-const',
        why: 'Names a full Media Lab commit. The guest downloader also verifies the size and SHA-256 of both the WASM runtime and the ROM before loading them.'
    },
    {
        file: 'test/machine-library-launch.test.mjs', kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/chip8-octo/pulse-panel.html',
        class: 'source-link',
        why: 'Expected URL for an offline fixture. The test substitutes a fetch returning local fixture bytes.'
    },
    {
        file: '.github/workflows/cowgol-em.yml', kind: 'codeload',
        text: 'codeload.github.com/CrispStrobe/cw-board/tar.gz/$pin',
        class: 'shell-pin',
        why: 'Stages the 8086 bench from the bw-board revision in vendor-pins.json; the same step exits before any fetch unless that pin is a full 40-hex SHA, and the archive is unpacked only from the bw-board-$pin root.'
    },
    {
        file: 'services/pascal-ack-compiler/build-ack.sh', kind: 'git',
        text: 'git clone --filter=blob:none --no-checkout "$ACK_REPO" "$work/ack"',
        class: 'shell-pin',
        why: 'Shared host/Docker/CI ACK build: fetches CrispStrobe/ack at the fixed 40-hex ACK_COMMIT, asserts HEAD equality, and builds msdos86+cpm through a generated Makefile without changing tracked compiler source.'
    },
    {
        file: 'test/helpers/reviewed-ack-service-workflows.mjs', kind: 'git',
        text: "git clone --filter=blob:none https://github.com/davidgiven/ack.git \\\"$RUNNER_TEMP/ack\\\"\\n\",",
        class: 'source-link',
        why: 'Inert exact predecessor text for the reviewed ACK workflow projection. It preserves the historical upstream clone command under the unchanged HDD/tag-isolation digest; the helper never executes this string.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/smallerc-wasm/build.sh',
        kind: 'git',
        text: 'git clone --quiet "$SMALLERC_REPO" "$SRC"',
        class: 'sha-const',
        pin: 'SMALLERC_COMMIT',
        why: 'the clone is immediately checked out to SMALLERC_COMMIT and the script refuses '
           + 'to build unless HEAD equals that full commit SHA.'
    },
    {
        file: 'tools/jim-dos/build.sh',
        kind: 'git',
        text: 'git clone -q --filter=blob:none --no-checkout https://github.com/msteveb/jimtcl.git "$tmp/jimtcl"',
        class: 'sha-const',
        pin: 'JIMTCL_COMMIT',
        why: 'dev-only rebuild of static/roms/jim.exe (the Tcl tab\'s interpreter): the clone '
           + 'has no checkout; the three source files are checked out at the 40-hex '
           + 'JIMTCL_COMMIT, and jimsh0.c must match the sha256 recorded in '
           + 'jim.provenance.json or the script exits 1. The binary it builds is committed '
           + 'with its provenance; the browser build never runs this.'
    },
    {
        file: 'scripts/build-bbcsdl-reference.sh',
        kind: 'git',
        text: 'git clone --filter=blob:none "$BBCSDL_REPO" "$WORK/BBCSDL"',
        class: 'sha-const',
        pin: 'BBCSDL_COMMIT',
        why: 'CI/dev-only build of the BASIC twin-run oracle\'s REFERENCE engine (BBCSDL, '
           + 'R.T. Russell, zlib) as a host console bbcbasic — NOT the browser bundle, NOT a '
           + 'deployable, the same shape as the ACK z80/cpm CI build. The clone is checked out '
           + 'to the 40-hex BBCSDL_COMMIT and the script exits 1 unless HEAD equals it; nothing '
           + 'fetched is written into the tree (the binary lands in gitignored tools/). The SHA '
           + 'checkout is the immutable reference.'
    },
    {
        file: 'scripts/build-brandy-reference.sh',
        kind: 'git',
        text: 'git clone --filter=blob:none "$BRANDY_REPO" "$WORK/MatrixBrandy"',
        class: 'sha-const',
        pin: 'BRANDY_COMMIT',
        why: 'CI/dev-only build of the BASIC twin-run oracle\'s SECOND, cross-author reference '
           + '(Matrix Brandy, GPL-2) as a host console tbrandy — NOT the browser bundle, NOT a '
           + 'deployable; GPL oracle-only, the same regime as the ngspice circuit oracle. The '
           + 'clone is checked out to the 40-hex BRANDY_COMMIT and the script exits 1 unless HEAD '
           + 'equals it; nothing fetched is written into the tree (the binary lands in gitignored '
           + 'tools/). The SHA checkout is the immutable reference.'
    },
    {
        file: '.github/workflows/build.yml',
        kind: 'git',
        text: 'git clone --filter=blob:none --no-checkout \\',
        class: 'shell-pin',
        why: 'CONTENT, and sha-addressed. The four pin-reader tests -- bw-board-census, '
           + 'vendor-identity and both i8086-bios provenance gates -- read FILES from this '
           + 'tree, so unlike the emu8051 row below it is not an ancestry question. It is '
           + 'pinned the same way the raw-CDN row above is: $PIN comes from vendor-pins.json '
           + 'and the step exits 1 unless it is 40 hex characters. It then checks out that '
           + 'exact sha and RE-READS HEAD, refusing if the tree did not land on it -- a '
           + 'checkout that silently went elsewhere would make all four readers assert '
           + 'against the wrong content and still look green, which is the failure the step '
           + 'exists to end. Added 2026-09-07 with the step itself; before it, those four '
           + 'gates had never run in CI at all and a stale inventory shipped behind their '
           + 'named skips.'
    },
    {
        file: '.github/workflows/build.yml',
        kind: 'git',
        text: 'git clone --bare --filter=blob:none https://github.com/CrispStrobe/emu8051-stc.git /tmp/emu8051-stc.git 2>/dev/null',
        class: 'waived',
        why: 'ANCESTRY, not content. The step asks whether the WASM PIN is a '
           + 'descendant of the crash-fix floor; both endpoints are 40-hex shas '
           + 'and the clone exists only to hold the graph that relates them. '
           + 'There is no ref here to pin — the commits are the argument.'
    },
    {
        file: '.github/workflows/build.yml',
        kind: 'git',
        text: 'git clone --quiet --bare --filter=blob:none "https://github.com/CrispStrobe/$gh_repo.git" "$RUNNER_TEMP/vendor-history/$repo.git"',
        class: 'waived',
        why: 'GRAPH, not content — the same class as the emu8051-stc clone above. '
           + 'test/pin-move-chain.test.mjs (plan T9) asks whether a 40-hex string in '
           + 'the tree is a commit of bw-board, sb3-creator or bw-circuit-ui other '
           + 'than the current pin; the three bare blobless clones exist only to '
           + 'hold the commit graphs that answer it. Nothing fetched here is written '
           + 'into the tree or the build: a stale clone can only make the gate know '
           + 'LESS (a brand-new upstream commit not yet seen), never change what '
           + 'ships. There is no ref to pin — the whole history is the argument.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/offline-assets.js',
        kind: 'release',
        text: 'github.com/CrispStrobe/brickwright-lite/releases/download/library-pack-v1/brickwright-library.zip',
        class: 'waived',
        why: 'OPEN, and listed rather than fixed. A release TAG is movable and a '
           + 'release ASSET can be deleted and re-uploaded under the same name, so '
           + 'this ~40 MB zip is fetched by mutable name and extracted onto the '
           + "user's device with no integrity check (downloads.rs::download_pack_zip "
           + 'hashes nothing). The asset GitHub currently serves is sha256 '
           + 'ca484cfe2161be602b54947217ecc855b7304667fdec833b58b0747314bba436, '
           + '42,054,931 bytes, uploaded 2026-07-08. The fix is to thread that '
           + 'digest through `download_pack_zip` and verify before extracting; it '
           + 'is a Rust change this branch could not build and therefore did not '
           + 'make. See docs/FETCH-PINNING.md section 4.'
    },
    {
        file: 'scripts/sync-flasher.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/${REPO}/${sha}/${REL}',
        class: 'resolved-var',
        why: 'sha comes from resolveRef() before the content read; flash.js from stc-compiler.'
    },
    {
        file: 'scripts/spike/bundled-upstream.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/${repo}/${commit}/${path}',
        class: 'sha-const',
        why: 'Both arguments are recorded 40-hex shas, never a branch. Most bundles take ' +
            'UPSTREAM_COMMIT, a literal in the same module; `controller` comes from the ' +
            'bw-board package and takes vendor-pins.json["bw-board"], which pinned-packages ' +
            'already gates. test/bundled-extensions-match-upstream.test.mjs checks both, and ' +
            'requires a non-default repo to name its own full sha. Moving either is an edit ' +
            'someone makes and reviews.'
    },
    {
        file: 'scripts/sync-makecode-extensions.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/${repo}/${commit}/${file}',
        class: 'sha-const',
        why: '`commit` is a 40-hex literal in the EXTENSIONS pin table of the same file (the ' +
            'script refuses one that is not), never the tag it records; every file is also ' +
            'checked against the git blob sha in that commit\'s tree before anything is written. ' +
            'test/makecode-extensions.test.mjs re-derives the committed blob shas offline.'
    },
    {
        file: 'scripts/sync-gallery-pins.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/${REPO}/${commit}/build-snippets/${name}.js',
        class: 'resolved-var',
        why: 'commit comes from resolveRef() before any extension or builder-snippet content is read. '
           + 'The snippets are used to verify the exact generated suffix served by the gallery.'
    },
    {
        file: 'scripts/sync-gallery-pins.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/${REPO}/${commit}/${repoPath(slug',
        class: 'resolved-var',
        why: 'commit comes from resolveRef() before the 120-extension content sweep. The resulting '
           + 'served-byte hashes are recorded for runtime verification before evaluation.'
    },
    {
        file: 'scripts/sync-examples.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/${REPO}/${remoteSha}',
        class: 'resolved-var',
        why: 'remoteSha comes from resolveRef() before the first content read. '
           + 'This one matters most: the run fetches ~1500 files over many '
           + 'minutes, so a branch-addressed sweep could straddle a push and '
           + 'vendor two different commits into one tree.'
    },
    {
        file: 'scripts/sync-sb3creator.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/${REPO}/${remoteSha}',
        class: 'resolved-var',
        why: 'remoteSha comes from resolveRef() before the first content read.'
    },
    {
        file: 'scripts/sync-emu8051-wasm.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/emu8051-stc/${ref}/build/${name}',
        class: 'resolved-var',
        why: 'ref is resolveRef(PIN or --ref). Stronger than sha-addressing on top: '
           + 'EXPECT holds the sha256 of each file and the script refuses to write '
           + 'a binary that does not match.'
    },
    {
        file: 'scripts/fetch-spike-runtime.mjs',
        kind: 'release',
        text: 'github.com/${repo}/releases/download/${tag}/${name}',
        class: 'waived',
        why: 'The SPIKE release tag keys the pinned build inputs and recipe, while the publisher '
           + 'provides the archive digests. The downloader checks the manifest and SHA256SUMS '
           + 'before unpacking, but the release itself supplies both records.'
    },
    {
        file: 'scripts/sync-labwired-wasm.mjs',
        kind: 'release',
        text: 'github.com/${REPO}/releases/download/${TAG}/${name}',
        class: 'content-hash',
        why: 'The 20 MB labwired-wasm engine, published once as a release asset on bw-board '
           + 'because it is 200x emu8051\'s committed 92 KB and lite has just dropped '
           + '70k tracked files. The tag is movable, so the tag is not what is trusted: '
           + 'EXPECT in that file holds a sha256 per asset and nothing is written unless it '
           + 'matches. PIN records the SOURCE commit the artifact was built from, so the '
           + 'bytes can be re-derived with bw-board\'s scripts/build-labwired-wasm.mjs. It '
           + 'is deliberately NOT in REMOTE_SYNCS below: resolveRef exists to stop a raw-CDN '
           + 'BRANCH url serving a stale commit, and there is no branch here to resolve.'
    },
    {
        file: 'scripts/sync-makecode-runtime.mjs',
        kind: 'release',
        text: 'github.com/CrispStrobe/brickwright-lite/releases/download/makecode-emu-bases-1/',
        class: 'content-hash',
        why: 'The micro:bit V2 EMULATOR bases (Bluetooth-free CODAL builds, task A8), published as '
           + 'release assets by the build workflow\'s own bytes. The tag is movable, so it is not what '
           + 'is trusted: MICROBIT_EMU_BASES holds each base\'s sha256 and emuBases() serves and caches '
           + 'nothing else (test/makecode-emu-bases-fetch.test.mjs). The bytes are re-derived by '
           + 'scripts/build-makecode-emu-bases.mjs, whose workflow syncs with --no-emu-fetch.'
    },
    currentJoltFetchPin(),
    {
        file: 'scripts/vendor-forward.mjs',
        kind: 'git',
        text: 'git ls-remote ${url} HEAD`);',
        class: 'resolver',
        why: 'reads the default branch tip to PRODUCE a 40-hex sha, which is then '
           + 'fetched explicitly and asserted to equal what was resolved. Replaces '
           + '`git clone` with no ref at all.'
    },
    {
        file: 'scripts/vendor.mjs',
        kind: 'codeload',
        text: 'codeload.github.com/scratchfoundation/scratch-gui/tar.gz/${GUI_COMMIT}',
        class: 'sha-const',
        why: 'GUI_COMMIT is a 40-hex literal in this file — the last BSD-3 commit '
           + 'of scratch-gui. Asserted below.'
    },
    {
        file: 'scripts/probe-pico-micropython.mjs',
        kind: 'micropython',
        text: 'micropython.org/resources/firmware/RPI_PICO-20240222-v1.22.2.uf2',
        class: 'content-hash',
        why: 'The MicroPython v1.22.2 RPI_PICO UF2 the Pico ▶ Run path (N3c) boots. MIT, but a '
           + '650 KB binary in git to serve one target is a bad trade, so it is fetched by exact '
           + 'versioned URL and NEVER committed (it lands in gitignored artifacts/). The URL path '
           + 'names a version+date, effectively immutable by micropython.org convention — but the '
           + 'sha256 pin, NOT the URL, is what decides what ships: ensureFirmware() verifies every '
           + 'byte against FIRMWARE.sha256 in that same file BEFORE writing the cache, and '
           + 're-hashes on every read, so a moved, replaced, or corrupted artefact fails closed. '
           + 'Same discipline as sync-labwired-wasm and sync-emu8051-wasm. Deliberately NOT in '
           + 'REMOTE_SYNCS below: resolveRef resolves a git BRANCH to a sha, and there is no '
           + 'branch here — the version literal IS the immutable name.'
    },
    {
        file: 'scripts/probe-pico-kaluma.mjs',
        kind: 'release',
        text: 'github.com/kaluma-project/kaluma/releases/download/1.2.1/kaluma-rp2-pico-1.2.1.uf2',
        class: 'content-hash',
        why: 'The Kaluma 1.2.1 RP2040 UF2 the N5 investigation boots to answer whether JavaScript '
           + 'runs on the emulated Pico (docs/PICO-KALUMA-BOOT.md). Apache-2.0, but a ~1 MB binary '
           + 'in git to serve one diagnostic is a bad trade, so it is fetched by exact release URL '
           + 'and NEVER committed (it lands in gitignored artifacts/). Unlike the micropython.org '
           + 'row this IS on a GitHub CDN, so the release detector sees it — and a release TAG is '
           + 'movable and an asset can be re-uploaded under the same name, so the URL is not what '
           + 'decides: the sha256 is. ensureFirmware() verifies every byte against FIRMWARE.sha256 '
           + 'in this same file BEFORE writing the cache, and re-hashes on every read, so a moved '
           + 'tag, replaced asset or compromised CDN fails closed. Same discipline as the '
           + 'probe-pico-micropython row and sync-labwired-wasm. Deliberately NOT in REMOTE_SYNCS '
           + 'below: resolveRef resolves a git BRANCH to a sha and there is no branch here — the '
           + 'version tag IS the name, and the hash is the gate.'
    },
    {
        file: '.github/workflows/toolchain-gated-tests.yml',
        kind: 'release',
        text: 'github.com/ZakKemble/avr-gcc-build/releases/download/v14.1.0-1/avr-gcc-14.1.0-x64-linux.tar.bz2',
        class: 'content-hash',
        why: 'avr-gcc 14.1.0 (64-bit double), CI-only, for test/avr-basic-source-debug.test.mjs; Ubuntu\'s '
           + 'gcc-avr 7.3 is too old. The tag is movable, so the job-level AVR_GCC_SHA256 in the same '
           + 'workflow is what decides: `sha256sum -c` runs BEFORE tar extracts, and --version is asserted '
           + 'after. Nothing fetched enters the tree or the bundle.'
    },
    {
        file: '.github/workflows/toolchain-gated-tests.yml',
        kind: 'release',
        text: 'github.com/earlephilhower/esp-quick-toolchain/releases/download/3.1.0-gcc10.3/x86_64-linux-gnu.xtensa-lx106-elf-e5f9fec.220621.tar.gz',
        class: 'content-hash',
        why: 'Xtensa LX106 GCC 10.3.0 (the build PlatformIO ships as toolchain-xtensa 2.100300.220621), '
           + 'CI-only, for test/esp8266-basic-gallery.test.mjs. The tag is movable, so the job-level '
           + 'XTENSA_GCC_SHA256 in the same workflow is what decides: `sha256sum -c` runs BEFORE tar '
           + 'extracts, and --version is asserted after. Nothing fetched enters the tree or the bundle.'
    },
    {
        file: 'scripts/sync-arm-toolchain.mjs',
        kind: 'arm',
        text: 'developer.arm.com/-/media/Files/downloads/gnu/13.2.rel1/binrel/arm-gnu-toolchain-13.2.rel1-x86_64-arm-none-eabi.tar.xz',
        class: 'content-hash',
        why: 'The ARM GNU embedded toolchain (arm-none-eabi-gcc 13.2.rel1) that compiles generateC\'s '
           + 'Pico output for the EXECUTED C side of the P3 differential (plan N11a). 171 MB, so it is '
           + 'fetched by exact versioned URL and NEVER committed (it lands in gitignored artifacts/). '
           + 'ARM\'s /downloads/gnu/13.2.rel1/ path names a version, effectively immutable by ARM\'s '
           + 'convention — but the sha256, NOT the URL, is what decides: ensureArmToolchain() verifies '
           + 'the download byte-for-byte against ARM_TOOLCHAIN.sha256 BEFORE it extracts, and refuses to '
           + 'unpack on a mismatch, so a moved or replaced artefact fails closed. The pinned version '
           + 'matches the box\'s own arm-none-eabi-gcc, and after extraction the toolchain\'s --version is '
           + 'asserted to contain the pinned string. Same discipline as the probe-pico-micropython UF2 '
           + 'and sync-labwired-wasm. Deliberately NOT in REMOTE_SYNCS below: there is no git branch to '
           + 'resolve — the version literal IS the immutable name, the hash is the gate. Only CI fetches '
           + 'it; locally the box gcc is used and the executed-C leg skips by name when neither is present.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/runtime-package-inventory.json',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/sdcc-wasm/64ea6915733cf6d6563dfe9424c8cc71b4731e06/static/sdcc-wasm/',
        class: 'source-link',
        why: 'Immutable source provenance for the optional SDCC package, recorded alongside its separate '
           + 'managed download origin and per-member byte lengths and SHA-256 values. SHA_CONSTANTS below '
           + 'rejects abbreviated or movable refs in this source URL.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/runtime-package-inventory.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/sdcc-wasm/64ea6915733cf6d6563dfe9424c8cc71b4731e06/static/sdcc-wasm/',
        class: 'source-link',
        why: 'Generated ESM copy of the canonical optional SDCC provenance record, with no fetch or '
           + 'runtime I/O. The inventory generator check requires exact canonical JSON and mirror '
           + 'equality; SHA_CONSTANTS also checks the full immutable ref in this generated entry.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/d8b9d8c97f9bb69ef52cdde4b29f76cd256a4dbb/projects/pdp11-unix-v7/uv7swre.zip',
        class: 'content-hash',
        why: 'The UNIX V7 kit is downloaded from an immutable Media Lab commit and the ZIP and extracted disk both have pinned SHA-256 digests.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/lessons.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${LINUX_MEDIA_COMMIT}/riscv32-linux',
        class: 'sha-const',
        why: 'The Linux-on-RISC-V lesson media (kernel Image + BusyBox initramfs, GPL-2.0/LGPL-2.1), '
           + 'fetched at RUN TIME in the learner\'s browser from brickwright-media-lab and never part of '
           + 'this build (verify-no-gpl-in-build). LINUX_MEDIA_COMMIT is a 40-hex constant in the same '
           + 'file (SHA_CONSTANTS below), so the URL names an immutable commit of the media branch; the '
           + 'raw CDN, not the release download, because only it serves CORS. The bytes are ALSO '
           + 'sha256-checked against the per-slot pins before anything boots (activate.js '
           + 'defaultImageFetcher; a mismatch is refused by slot name, test/linux-riscv-lesson.test.mjs).'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/lessons.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${ELKS_MEDIA_COMMIT}/projects/elks',
        class: 'sha-const',
        why: 'The ELKS-on-8086 lesson media (the GPL-2.0 v0.9.2 floppy), fetched at RUN TIME in the '
           + 'learner\'s browser from brickwright-media-lab and never part of this build '
           + '(verify-no-gpl-in-build). ELKS_MEDIA_COMMIT is a 40-hex constant in the same file '
           + '(SHA_CONSTANTS below), so the URL names an immutable commit of the media branch; the raw '
           + 'CDN, not the release download, because only it serves CORS. The floppy is ALSO '
           + 'sha256-checked against its per-slot pin before it boots (activate.js defaultImageFetcher; '
           + 'a mismatch is refused by slot name, test/elks-lesson.test.mjs).'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/library-media.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision',
        class: 'sha-const',
        why: 'The built-in list selects the default immutable media-lab commit or a per-entry full commit. '
           + 'The catalog test checks every override. Manifest and source reads refuse redirects.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/library-media.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/icebreaker/floppybird/${floppyBirdRevision}/build/iso/floppybird.img',
        class: 'sha-const',
        why: 'Boots the original publisher floppy from a full commit and verifies its SHA-256 and exact geometry.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${mediaRevision}/projects/dos-guest-media/',
        class: 'sha-const',
        why: 'Reviewed guest media comes from a single full Media Lab commit. The bytes must also match each artifact SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${dojsRevision}/projects/dojs-dos/dojs-vga.zip',
        class: 'sha-const',
        why: 'Reduced VGA-only DOjS with corresponding source and component notices at the same pinned commit. The loader checks the SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
        kind: 'release',
        text: 'github.com/SvarDOS/edrdos/releases/download/v20260309/edrdos_20260309_image.zip',
        class: 'content-hash',
        why: 'The desktop allowlist verifies the exact publisher ZIP before the floppy loader verifies the extracted image.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
        kind: 'release',
        text: 'github.com/davidgiven/minix2/releases/download/v1/hd-64MB.img.gz',
        class: 'content-hash',
        why: 'The desktop downloader verifies the publisher gzip by size and SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/minix-native-cc.js',
        kind: 'release',
        text: 'github.com/davidgiven/minix2/releases/download/v1/hd-64MB.img.gz',
        class: 'source-link',
        why: 'Manual publisher link. The local loader verifies the archive and prepared disk before boot.'
    },
    ...['fd1440-fat.img', 'hd32-fat.img'].flatMap(name => [
        {
            file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
            kind: 'release',
            text: `github.com/ghaerr/elks/releases/download/v0.9.2/${name}`,
            class: 'content-hash',
            why: 'The desktop downloader verifies each original ELKS image by byte count and SHA-256.'
        },
        {
            file: 'overlay/scratch-gui/src/lib/bw-machines/elks-desmet-c.js',
            kind: 'release',
            text: `github.com/ghaerr/elks/releases/download/v0.9.2/${name}`,
            class: 'source-link',
            why: 'Manual publisher link. The local builder hashes each image before assembling the work disk.'
        }
    ]),
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
        kind: 'release',
        text: 'github.com/jhhoward/MicroWeb/releases/download/v2.1/MicroWeb.zip',
        class: 'content-hash',
        why: 'The desktop fetches the original release directly and verifies its size and SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
        kind: 'release',
        text: 'github.com/SuperIlu/DOjS/releases/download/v1.140/dojs-1.14.0.zip',
        class: 'content-hash',
        why: 'The desktop downloads the release only after a Machines Run action and checks its size and SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
        kind: 'release',
        text: 'github.com/SuperIlu/TPASM/releases/download/V1.12/tpasm-1.12-dos.zip',
        class: 'content-hash',
        why: 'The desktop downloads the release only after a Machines Run action and checks its size and SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
        kind: 'raw',
        text: 'raw.githubusercontent.com/deverac/grafx2-dos/4258bdd7dd527b33cb0f4a7486642587af122d59/dist/grafx2.zip',
        class: 'content-hash',
        why: 'The desktop checks both the size and SHA-256 of this commit-addressed archive.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${toolsRevision}/projects/dos-guest-media/tools/',
        class: 'sha-const',
        why: 'Tool downloads use commit-addressed Media Lab archives with per-file SHA-256 checks.'
    },
    ...[720, 1200].map(size => ({
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${freedosBootRevision}/projects/dos-guest-media/freedos-' + size + '.img',
        class: 'sha-const',
        why: 'FreeDOS boot floppies use one reviewed immutable revision and exact checksums.'
    })),
    ...['js', 'json'].map(extension => ({
        file: `overlay/scratch-gui/src/lib/bw-machines/guest-downloads.${extension}`,
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/bc9ae6b01598cce3eef4472a316cce98f7262e01/projects/imgedit-dos/imgedit.zip',
        class: 'content-hash',
        why: 'Browser and desktop verify the pinned byte count and SHA-256 of the original FreeDOS archive.'
    })),
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/23e7838ab732a5f0a1a2c15ebfe468e1bfe31403/projects/dos-guest-media/freedos-720.img',
        class: 'content-hash',
        why: 'The desktop allowlist pins the same XT boot image as the browser and verifies its size and SHA-256.'
    },
    ...['js', 'json'].map(extension => ({
        file: `overlay/scratch-gui/src/lib/bw-machines/guest-downloads.${extension}`,
        kind: 'ifarchive',
        text: 'www.ifarchive.org/if-archive/infocom/interpreters/frotz/frotz255.zip',
        class: 'content-hash',
        why: 'Run downloads the original archive directly and checks the exact size and SHA-256 before building a guest disk.'
    })),
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/23e7838ab732a5f0a1a2c15ebfe468e1bfe31403/projects/dos-guest-media/freedos-1200.img',
        class: 'content-hash',
        why: 'Use the same pinned 1.2 MiB boot floppy in the desktop downloader and the browser.'
    },
    ...['js', 'json'].map(extension => ({
        file: `overlay/scratch-gui/src/lib/bw-machines/guest-downloads.${extension}`,
        kind: 'raw',
        text: 'raw.githubusercontent.com/fragglet/sdl-sopwith/5f39d553386a1fefa1d5f2fd75c9591826e74fe3/original-files/swauth.zip',
        class: 'content-hash',
        why: 'Use the author release from the pinned upstream tree and verify its size and SHA-256 before building the guest disk.'
    })),
    ...['wde', 'ldebug', 'gifsicle'].map(tool => ({
        file: 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json',
        kind: 'raw',
        text: `raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/d45e9f7669735afdebf9cdb1f06ea699d57d9304/projects/dos-guest-media/tools/${tool}-dos.zip`,
        class: 'content-hash',
        why: 'The desktop checks the size and SHA-256 before returning the reviewed ZIP.'
    })),
    {
        file: 'services/pascal-variants/p5/stage.py',
        kind: 'raw',
        text: 'raw.githubusercontent.com/samiam95124/Pascal-P5/{P5_REVISION}/source/{name}',
        class: 'content-hash',
        why: 'P5_REVISION is a fixed commit and obtain() checks each source file against SOURCE_HASHES before it is moved into place.'
    },
    {
        file: 'services/pascal-variants/p5/stage.py',
        kind: 'release',
        text: 'github.com/CrispStrobe/ack/releases/download/brickwright-wasm-{revision}/ack-wasm.zip',
        class: 'content-hash',
        why: 'The release asset is fetched by name, but obtain() checks the archive against its reviewed SHA-256 (BOOTSTRAP_ZIP) before use, and its manifest against HOST_LOCK.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/alice-pascal.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/DosWorld/alicepascal/f71afb62f4f41725c157efb8e6c4f1dab8bbbee5/',
        class: 'content-hash',
        why: 'Each file read from this pinned commit has a SHA-256 checked before use.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/dojs-dos.js',
        kind: 'release',
        text: 'github.com/SuperIlu/DOjS/releases/download/v1.140/dojs-1.14.0.zip',
        class: 'source-link',
        why: 'Publisher link for manual import. The guest checks the imported archive against a pinned SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/tpasm-dos.js',
        kind: 'release',
        text: 'github.com/SuperIlu/TPASM/releases/download/V1.12/tpasm-1.12-dos.zip',
        class: 'source-link',
        why: 'Publisher link for manual import. The guest checks the imported archive against a pinned SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/grafx2-dos.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/deverac/grafx2-dos/${revision}/dist/grafx2.zip',
        class: 'source-link',
        why: 'Publisher link for manual import. The guest checks the imported archive against a pinned SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/microweb-dos.js',
        kind: 'release',
        text: 'github.com/jhhoward/MicroWeb/releases/download/v2.1/MicroWeb.zip',
        class: 'source-link',
        why: 'Publisher link for the original ZIP. Guest preparation checks the manually selected archive SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/opengem.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/shanecoughlan/OpenGEM/ac06b1a3fec3f3e8defcaaf7ea0338c38c3cef46/binary/OPENGEM7-RC3.zip',
        class: 'content-hash',
        why: 'The upstream release archive is fetched at this immutable commit and verified against its SHA-256.'
    },
    {
        file: 'test/machine-library-launch.test.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/pdos86/flop360.img',
        class: 'source-link',
        why: 'The test asserts the actual pinned URL and returns synthetic bytes from its fetch mock.'
    },
    {
        file: 'test/machine-library-launch.test.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${entry.revision}/projects/mikeos-at/mikeos-4.7-minimal.flp',
        class: 'source-link',
        why: 'The test asserts the pinned download URL through a fetch mock.'
    },
    {
        file: 'test/machine-library-launch.test.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/cpm-software/',
        class: 'source-link',
        why: 'The test checks the pinned CP/M Workbench URLs and replies with mock manifest and disk contents.'
    },
    {
        file: 'test/xv6-machine.test.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/xv6-x86/brickwright-media.json',
        class: 'source-link',
        why: 'The test checks the pinned xv6 manifest URL and supplies the manifest through a fetch mock.'
    },
    {
        file: 'scripts/verify-machine-video-boot.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/*/projects/elks/fd1440-fat.img',
        class: 'source-link',
        why: 'Playwright interception pattern. The handler fulfills intercepted requests with a local test image.'
    },
    {
        file: 'test/machine-manager-native-blocks-ui.test.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/example/media/0123456789/brickwright-media.json',
        class: 'source-link',
        why: 'Synthetic manifest URL answered by the test fetch mock. It exercises relative path resolution without a network request.'
    },
    {
        file: 'scripts/verify-native-downloads-e2e.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/',
        class: 'sha-const',
        why: 'The native-downloads end-to-end proof downloads the Linux-on-RISC-V kernel Image the way '
           + 'the lesson does, to show the packaged app may fetch machine images. Not part of any build: '
           + 'a verification script. The URL is split over two literals, and the second names commit '
           + '07132874… in full — the same commit as lessons.js LINUX_MEDIA_COMMIT; SHA_CONSTANTS below '
           + 'asserts it is 40-hex. The proof also compares the downloaded bytes with a sha256 constant '
           + '(kernelSha256) and fails on a mismatch.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/alice-pascal.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/DosWorld/alicepascal/f71afb62f4f41725c157efb8e6c4f1dab8bbbee5/',
        class: 'sha-const',
        why: 'The URL pins the ALICE DOS source tree. Each fetched member also has a reviewed SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/dojs-dos.js',
        kind: 'release',
        text: 'github.com/SuperIlu/DOjS/releases/download/v1.140/dojs-1.14.0.zip',
        class: 'content-hash',
        why: 'The archived DOS release is accepted only after readFreedosGuestPackage checks the reviewed size and SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/grafx2-dos.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/deverac/grafx2-dos/${revision}/dist/grafx2.zip',
        class: 'sha-const',
        why: 'The revision constant pins the GrafX2 DOS mirror. Guest creation also checks the reviewed archive size and SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/microweb-dos.js',
        kind: 'release',
        text: 'github.com/jhhoward/MicroWeb/releases/download/v2.1/MicroWeb.zip',
        class: 'content-hash',
        why: 'MicroWeb guest creation checks the reviewed archive size and SHA-256 before extracting the program.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/opengem.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/shanecoughlan/OpenGEM/ac06b1a3fec3f3e8defcaaf7ea0338c38c3cef46/binary/OPENGEM7-RC3.zip',
        class: 'sha-const',
        why: 'The OpenGEM archive has a fixed repository commit and a reviewed SHA-256 checked before guest setup.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/tpasm-dos.js',
        kind: 'release',
        text: 'github.com/SuperIlu/TPASM/releases/download/V1.12/tpasm-1.12-dos.zip',
        class: 'content-hash',
        why: 'TPASM guest creation checks the supplied release archive against its reviewed size and SHA-256.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/ace-kim-library.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/5e54caab98d7ca6f641d7cc3e21f2ebdab937400/projects/ace-kim/',
        class: 'sha-const',
        why: 'The ACE KIM firmware slots load from the media-lab repository at a 40-hex commit constant '
           + 'in this file, and every slot also carries a sha256 that defaultImageFetcher checks before '
           + 'the bytes are used.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js',
        kind: 'release',
        text: 'github.com/davidgiven/cpm65/releases/download/dev/',
        class: 'content-hash',
        why: 'CP/M-65 for the KIM-1 is published only under the movable upstream "dev" release tag, so the '
           + 'NAME is mutable. Every profile carries a reviewed sha256 constant in this file, and the ZIP '
           + 'is refused ("checksum differs from the reviewed upstream release") before anything is '
           + 'unpacked or mounted. A moved tag or replaced asset fails closed.'
    },
    {
        file: 'test/minix17-machines.test.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/minix-1.7/',
        class: 'sha-const',
        why: 'The test asserts the exact pinned MINIX download URL without fetching it.'
    },
    {
        file: 'overlay/scratch-gui/src/lib/bw-machines/relay-room.js',
        kind: 'raw',
        text: 'raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${relayRoomRevision}/projects/punyinform-zmachine/relay-room.zip',
        class: 'sha-const',
        why: 'Relay Room downloads the pinned lesson ZIP with a checked size and SHA-256. Restricted builds use a local ZIP.'
    },
    {
        file: 'test/dos-forth-library.test.mjs',
        kind: 'raw',
        text: 'raw.githubusercontent.com/forth/test/8482c3a6fdfb273851c177e46f1f568b65e223a7/',
        class: 'sha-const',
        why: 'The Forth test-suite sources the DOS Forth library test loads, at a 40-hex commit constant '
           + 'in this file, with a sha256 checked by the library (the test asserts the mismatch refusal).'
    },
    {
        file: 'test/kim1-cpm65.test.mjs',
        kind: 'release',
        text: 'github.com/davidgiven/cpm65/releases/download/dev/kim-1-',
        class: 'content-hash',
        why: 'Not a fetch: the exact assertion of kim1-cpm65.js\'s release URL, beside its check that every '
           + 'profile carries a 64-hex sha256. The content-hash binding is the producer row above.'
    }
];

// Constants that must be full shas, and where they live. An abbreviation here
// is the defect that cost seven blind CI commits: `git` will resolve a short
// sha inside one repo at one moment and nothing else will.
const SHA_CONSTANTS = [
    ['overlay/scratch-gui/src/lib/bw-machines/chip8.js', /const\s+release\s*=\s*'([^']+)'/],
    ['test/fixtures/model-files/axis-plotter-source/README.txt', /git -C brickwright-lite checkout ([0-9a-zA-Z]+)/],
    ['scripts/build-cowgol-cpm-wasm.sh', /^emscripten_commit=(\S+)/m],
    ['scripts/vendor.mjs', /const GUI_COMMIT = '([0-9a-zA-Z]+)'/],
    ['scripts/sync-emu8051-wasm.mjs', /const PIN = '([0-9a-zA-Z]+)'/],
    ['scripts/sync-labwired-wasm.mjs', /const PIN = '([0-9a-zA-Z]+)'/],
    ['overlay/scratch-gui/src/lib/runtime-package-inventory.json',
        /"sourceBaseUrl"\s*:\s*"https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/sdcc-wasm\/([^/]+)\//],
    ['overlay/scratch-gui/src/lib/runtime-package-inventory.mjs',
        /\\"sourceBaseUrl\\"\s*:\s*\\"https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/sdcc-wasm\/([^/]+)\//],
    ['.github/workflows/build.yml', /^\s*FLOOR=(\S+)/m],
    // The unit job now decodes the registered local carrier instead of fetching
    // the supplier. Its admission constant must still name a complete commit.
    ['scripts/admit-arrays-number-value-test-source.mjs', /commit: '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/lessons.js', /const LINUX_MEDIA_COMMIT = '([0-9a-zA-Z]+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/lessons.js', /const ELKS_MEDIA_COMMIT = '([0-9a-zA-Z]+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/library-media.js', /const MEDIA_REVISION = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/library-media.js', /const kim1TinyBasicRevision = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/grafx2-dos.js', /const revision = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js', /const mediaRevision = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/library-media.js', /const floppyBirdRevision = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js', /const dojsRevision = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js', /const toolsRevision = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js', /const freedosBootRevision = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js', /const developmentRevision = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js', /const corshamDevelopmentRevision = '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/library-media.js', /const glabiosFirmware = .*revision: '([^']+)'/],
    ['overlay/scratch-gui/src/lib/bw-machines/relay-room.js', /const relayRoomRevision = '([^']+)'/],
    ['scripts/verify-native-downloads-e2e.mjs', /'([0-9a-zA-Z]+)\/riscv32-linux\/Image'/],
    ['scripts/build-bbcsdl-reference.sh', /^BBCSDL_COMMIT=([0-9a-zA-Z]+)/m]
];

const key = (h) => `${h.file} ${h.kind} ${h.text}`;
const show = (h) => `${h.file}  [${h.kind}]  ${h.text}`;

describe('fetch pinning: every fetch that decides what ships names an immutable object', () => {
    const files = scanFiles();
    let skipNotes = [];
    const hits = scanHits(files, (s) => { skipNotes = describeSkips(s); });

    test('the walk says what it did not scan', (t) => {
        // A scanner that reports only what it FOUND is a scanner whose silence
        // you cannot read. These notes make the skipped set visible on every
        // run, so nobody has to discover it the way it was discovered here --
        // by a NUL byte hiding a stale pin from pin-move-chain's identical
        // guard, in this very file, while both gates reported clean.
        //
        // NOT AN ASSERTION ON THE COUNT. Binaries are legitimately skipped and
        // their number changes with every icon anyone adds; pinning it would be
        // a gate that fails for being right. What is asserted is that the walk
        // ANSWERS the question at all.
        for (const line of skipNotes) t.diagnostic(line);
        assert.ok(Array.isArray(skipNotes),
            'the walk no longer reports its skips -- the instrument went quiet');
        // `/source file/` also matches "non-source file(s)" -- a predicate that
        // matched more than it meant, in the commit adding a report about
        // predicates that skip more than they say. Anchored on the count now.
        const sourceSkips = skipNotes.filter((l) => /skipped \d+ source file/.test(l));
        for (const l of sourceSkips) t.diagnostic(`OPEN DEFECT: ${l}`);
    });

    test('the detectors still fire (instrument before subject)', assertDetectorLiveness);

    test('comment stripping removes prose about fetches and nothing else', () => {
        // The other half of the instrument. If stripComments over-reaches, real
        // fetch sites vanish from the census and it goes quietly green.
        const SHA40 = '0123456789012345678901234567890123456789';
        const js = [
            '// git clone https://x/y',
            ' * https://raw.githubusercontent.com/a/b/main/c',
            `const u = "https://raw.githubusercontent.com/a/b/${SHA40}/c";`
        ].join('\n');
        const out = stripComments(js, 'x.mjs');
        assert.equal(out.split('\n').filter((l) => l.trim()).length, 1,
            'stripComments kept or dropped the wrong number of lines');
        assert.ok(out.includes(SHA40),
            'stripComments ate a real fetch site, not a comment');
        const yml = [
            '# uses: actions/checkout@v4',
            `      - uses: actions/checkout@${SHA40}`
        ].join('\n');
        assert.ok(!stripComments(yml, 'x.yml').includes('@v4'),
            'a yaml comment survived stripping');
        assert.ok(stripComments(yml, 'x.yml').includes(`checkout@${SHA40}`),
            'a real yaml step was stripped as if it were a comment');
    });

    test('the scan walks a real tree, and excludes exactly one file: itself', () => {
        assert.ok(files.length >= 400,
            `the scan found only ${files.length} files. Every comparison below is over `
            + 'a set that may be empty for a reason having nothing to do with pinning.');
        assert.ok(!files.includes(THIS_GATE),
            'this gate is scanning ITSELF. It necessarily contains examples of what it '
            + 'forbids, so it would either fail forever or (worse) be silenced by an '
            + 'exclusion broad enough to hide real offenders.');
        // The exclusion is ONE path. Widening it must be a visible diff, not a
        // quiet edit to a pattern.
        const all = execSync('git ls-files', {cwd: ROOT, maxBuffer: 1 << 28})
            .toString().split('\n').filter(Boolean);
        // An UNTRACKED gate is excluded from the walk for the wrong reason: not
        // because the exclusion works, but because git never mentioned it. The
        // assertion below would then compare two empty lists and pass over a
        // gate that is not in the tree it claims to guard.
        assert.ok(all.includes(THIS_GATE),
            `${THIS_GATE} is not tracked by git. Commit it: an untracked gate is not part of `
            + 'the repository it gates, and the self-exclusion check below is vacuous without it.');
        const kept = new Set(files);
        const droppedForSelf = all.filter((f) => !kept.has(f))
            .filter((f) => path.extname(f) !== '.md' && !VENDORED.some((r) => r.test(f)));
        assert.deepEqual(droppedForSelf, [THIS_GATE],
            'the self-exclusion is meant to be exactly one path. These non-vendored, '
            + 'non-markdown files are also being skipped:\n  ' + droppedForSelf.join('\n  '));
    });

    test('every external `uses:` names a 40-hex action sha and local workflow calls are same-commit', () => {
        // `@v4` is a tag its publisher REPOINTS. Two green runs can have executed
        // different code with nothing in this repo recording which — and the
        // green line reads the same either way. It is also the supply-chain hole
        // GitHub's own hardening guide names: whoever can move `v4` runs code in
        // jobs that hold this repo's `pages: write`, `id-token: write` and the
        // App Store signing secrets.
        const uses = hits.filter((h) => h.kind === 'uses');
        const external = uses.filter((h) => !isLocalUse(h.text));
        assert.ok(external.length >= 48,
            `only ${external.length} external \`uses:\` lines found across the workflows, expected at least 48 — `
            + 'the scan stopped matching and the assertion below would report a clean sweep over nothing.');
        const unpinned = external.map((h) => h.text).filter((u) => !/@[0-9a-f]{40}$/.test(u));
        assert.deepEqual(unpinned, [],
            'these workflow steps use a MOVABLE ref:\n  ' + unpinned.join('\n  ')
            + '\nPin the full 40-character commit sha and put the version in a trailing '
            + 'comment:\n  gh api repos/<owner>/<repo>/commits/<tag> --jq .sha');
        const local = uses.filter((h) => isLocalUse(h.text));
        const checked = [...new Set(local.map((h) => h.file))]
            .map((file) => localWorkflowProblems(file, readWorkflow(file), new Set(files)));
        assert.equal(checked.reduce((total, result) => total + result.count, 0), local.length,
            'local-call validation must inspect every scanner occurrence, including duplicate references');
        assert.deepEqual(checked.flatMap((result) => result.problems), [],
            'INVALID LOCAL WORKFLOW CALL: only tracked reusable workflows at jobs.<id>.uses execute the caller commit');
    });

    test('local-call structure refuses malformed paths and misplaced or duplicated actual caller source', () => {
        const caller = '.github/workflows/compiler-qualification.yml';
        const source = readWorkflow(caller);
        const ref = './.github/workflows/crispbasic.yml';
        const line = `    uses: ${ref}`;
        const tracked = new Set(files);
        assert.deepEqual(localWorkflowProblems(caller, source, tracked).problems, []);
        assert.ok(localWorkflowProblems('.github/workflows/nested/caller.yml', source, tracked).problems.length,
            'a caller outside the workflow root was accepted');
        const mutations = [
            ['local action', source.replace(ref, './action')],
            ['movable local ref', source.replace(ref, `${ref}@main`)],
            ['full SHA on a local ref', source.replace(ref, `${ref}@${'0'.repeat(40)}`)],
            ['path traversal', source.replace(ref, './.github/workflows/../crispbasic.yml')],
            ['nested workflow directory', source.replace(ref, './.github/workflows/nested/crispbasic.yml')],
            ['extra scalar token', source.replace(line, `${line} extra`)],
            ['step call', source.replace(line, `    steps:\n      - uses: ${ref}`)],
            ['nested mapping', source.replace(line, `    env:\n      uses: ${ref}`)],
            ['scalar body', source.replace(line, `    env:\n      NOTE: |\n        uses: ${ref}`)],
            ['valid reference repeated in a step', source.replace(line, `${line}\n    steps:\n      - uses: ${ref}`)],
            ['duplicate uses key', source.replace(line, `${line}\n${line}`)],
            ['duplicate jobs key', `${source}\njobs:\n  another:\n    runs-on: ubuntu-latest\n`]
        ];
        for (const [name, changed] of mutations) {
            assert.notEqual(changed, source, `${name}: mutation did not change the caller`);
            assert.ok(localWorkflowProblems(caller, changed, tracked).problems.length, `${name}: was accepted`);
        }
    });

    test('local callees must be tracked, readable and declare the actual workflow_call event', () => {
        const caller = '.github/workflows/compiler-qualification.yml';
        const target = '.github/workflows/crispbasic.yml';
        const source = readWorkflow(caller);
        const callee = readWorkflow(target);
        const tracked = new Set(files);
        const withoutEvent = callee.replace('  workflow_call:\n', '');
        assert.notEqual(withoutEvent, callee, 'callee mutation did not remove workflow_call');
        const untracked = new Set(tracked);
        untracked.delete(target);
        assert.ok(localWorkflowProblems(caller, source, untracked).problems.some((p) => p.includes('not tracked')));
        assert.ok(localWorkflowProblems(caller, source, tracked, (file) => {
            if (file === target) throw new Error('ENOENT: tracked callee is missing');
            return readWorkflow(file);
        }).problems.some((p) => p.includes('cannot be read')));
        const mutations = [
            ['event removed', withoutEvent],
            ['event only in a comment', withoutEvent.replace('on:\n', 'on:\n  # workflow_call:\n')],
            ['event only nested elsewhere', `${withoutEvent}\nenv:\n  workflow_call:\n`],
            ['event only in a scalar', `${withoutEvent}\nenv:\n  NOTE: |\n    workflow_call:\n`],
            ['scalar event value', callee.replace('  workflow_call:\n', '  workflow_call: false\n')],
            ['duplicate event mapping', callee.replace('  workflow_call:\n', '  workflow_call:\n  workflow_call:\n')],
            ['duplicate on mapping', `${callee}\non:\n  workflow_dispatch:\n`]
        ];
        for (const [name, changed] of mutations) {
            assert.notEqual(changed, callee, `${name}: mutation did not change the callee`);
            const result = localWorkflowProblems(caller, source, tracked,
                (file) => file === target ? changed : readWorkflow(file));
            assert.ok(result.problems.some((p) => p.includes('on.workflow_call')), `${name}: was accepted`);
        }
    });

    test('every content-fetch site is in the declared census, and every census row is in the tree', () => {
        // THE GATE THAT CATCHES A NEW MUTABLE FETCH. Not "does it look wrong" —
        // "is it written down". A site nobody classified is red by construction.
        const found = hits.filter((h) => h.kind !== 'uses');
        const declared = new Map(CENSUS.map((r) => [key(r), r]));
        const foundKeys = new Set(found.map(key));

        const undeclared = found.filter((h) => !declared.has(key(h)));
        assert.deepEqual(undeclared.map(show), [],
            'UNDECLARED FETCH SITE(S). Each of these resolves an external name to content '
            + 'and nothing in the tree says whether that name is immutable. Add a row to '
            + 'CENSUS in this file with its class and, if it is `waived`, the reason it '
            + 'cannot be sha-addressed:\n  ' + undeclared.map(show).join('\n  '));

        const vanished = CENSUS.filter((r) => !foundKeys.has(key(r)));
        assert.deepEqual(vanished.map(show), [],
            'these census rows match nothing in the tree. A row that matches nothing is a '
            + 'claim about a fetch site that is not there — the census is then smaller than '
            + 'it reads, and a detector may have stopped matching a site that IS there. '
            + 'Delete the row, or fix what moved:\n  ' + vanished.map(show).join('\n  '));
    });

    test('the current engine fetch remains content-bound by producer and lockfile SHA512', () => {
        const producer = CENSUS.filter(row => row.file === 'scripts/integrate.mjs' && row.kind === 'release');
        assert.equal(producer.length, 1);
        assert.equal(producer[0].class, 'content-hash');
        assert.deepEqual(producer[0], currentJoltFetchPin());
    });

    test('every waived row states a reason, and the waived set is explicit', () => {
        const waived = CENSUS.filter((r) => r.class === 'waived');
        for (const r of waived) {
            assert.ok((r.why || '').length > 80,
                `${r.file}: a waived fetch site needs a stated reason, not a class name.`);
        }
        assert.deepEqual(waived.map((r) => `${r.file} :: ${r.text.slice(0, 60)}`).sort(), [
            '.github/workflows/build.yml :: git clone --bare --filter=blob:none https://github.com/Crisp',
            '.github/workflows/build.yml :: git clone --quiet --bare --filter=blob:none "https://github.',
            'overlay/scratch-gui/src/lib/offline-assets.js :: github.com/CrispStrobe/brickwright-lite/releases/download/li',
            'scripts/fetch-spike-runtime.mjs :: github.com/${repo}/releases/download/${tag}/${name}'
        ], 'the set of fetch sites that cannot be sha-addressed changed. That is either a '
         + 'new hole or a closed one — say which in docs/FETCH-PINNING.md.');
    });

    test('every pin CONSTANT is a full 40-hex sha, never an abbreviation', () => {
        // An abbreviated sha is not an immutable name. Git's abbreviation is
        // unique within ONE repository at ONE moment, it lengthens as the repo
        // grows, and a consumer that cannot resolve it fails in ways that read
        // as something else entirely. `const PIN = '2f1855a'` was the live
        // instance; `FLOOR=85ed23d` sat next to it in CI.
        for (const [file, re] of SHA_CONSTANTS) {
            const src = readFileSync(path.join(ROOT, file), 'utf8');
            const m = src.match(re);
            assert.ok(m, `${file}: the pin constant this gate watches (${re}) is gone. Either it `
                + 'was renamed — update SHA_CONSTANTS — or the pin it protected was deleted.');
            assert.match(m[1], FULL_SHA,
                `${file} pins "${m[1]}", which is not a 40-hex sha. Resolve it with:\n`
                + `  gh api repos/<owner>/<repo>/commits/${m[1]} --jq .sha`);
        }
    });

    test('built-in machine media overrides name full commit shas', async () => {
        const {libraryMedia} = await import('../overlay/scratch-gui/src/lib/bw-machines/library-media.js');
        for (const item of libraryMedia) {
            if (item.revision !== undefined) assert.match(item.revision, FULL_SHA, item.id);
        }
    });

    test('vendor-pins.json records full shas for every vendored upstream', () => {
        // The pin is the ANSWER to "what did we take". Half an answer is the
        // same defect one level down.
        const pins = JSON.parse(readFileSync(path.join(ROOT, 'vendor-pins.json'), 'utf8'));
        const names = Object.keys(pins);
        assert.ok(names.length >= 3,
            `vendor-pins.json names only ${names.length} upstreams; expected at least 3 `
            + '(bw-circuit-ui, bw-board, sb3-creator).');
        // The offline unit input is still tied to the canonical vendor pin and
        // receipt. Removing its old network fetch must not leave a second,
        // independently drifting supplier identity in the shipped admission CLI.
        const admission = readFileSync(path.join(ROOT, 'scripts/admit-arrays-number-value-test-source.mjs'), 'utf8');
        const supplier = admission.match(/commit: '([^']+)'/);
        assert.ok(supplier, 'the local Arrays admission supplier commit is missing');
        assert.equal(supplier[1], pins['arrays-values'],
            'the local Arrays admission supplier differs from vendor-pins.json');
        const receipt = JSON.parse(readFileSync(path.join(ROOT,
            'overlay/scratch-vm/src/extension-support/bundled-upstream-pins.json'), 'utf8'));
        assert.equal(receipt.files?.arrays?.commit, pins['arrays-values'],
            'the bundled Arrays receipt differs from vendor-pins.json');
        const bad = names.filter((n) => !FULL_SHA.test(String(pins[n])));
        assert.deepEqual(bad, [],
            'these pins are not 40-hex shas: ' + bad.map((n) => `${n}=${pins[n]}`).join(', '));
    });

    test('every sync script that can fetch remotely resolves the ref before reading content', () => {
        // The structural claim behind `resolved-var`. Without it, a future edit
        // could reintroduce `const RAW = .../${REF}` and the census row would
        // still match on the variable NAME while meaning nothing.
        const REMOTE_SYNCS = ['sync-examples.mjs', 'sync-sb3creator.mjs', 'sync-emu8051-wasm.mjs', 'sync-flasher.mjs'];
        for (const f of REMOTE_SYNCS) {
            const src = readFileSync(path.join(ROOT, 'scripts', f), 'utf8');
            assert.match(src, /resolveRef\s*\(/,
                `scripts/${f} fetches from the raw CDN but never calls resolveRef(). A CDN `
                + 'branch URL is cached and can serve an older commit than the name implies.');
            // The `?? REF` shape: a fallback to the mutable name is the whole
            // defect wearing a different hat.
            assert.doesNotMatch(stripComments(src, f), /\?\?\s*REF\b/,
                `scripts/${f} falls back to the mutable REF when resolution fails. One failed `
                + 'API call and every file is served from a cached branch URL again, silently.');
        }
    });
});

test('x86 Google Fonts selectors require a full immutable commit and safe path before fetch', () => {
    // Exercise the actual Python guards with no network, browser or native tool.
    // These are the boundaries that justify the census rows above.
    const probe = String.raw`
import importlib.util, json, pathlib, sys, urllib.request
root = pathlib.Path(sys.argv[1])
paths = {
    'nativeProducer': 'scripts/i80386-native-font-selection/run.py',
    'nativeReader': 'scripts/i80386-native-font-selection/reader.py',
    'guiProducer': 'scripts/run-i80386-hdd-gui-actual.py',
    'guiReader': 'scripts/read-i80386-hdd-gui-originals.py',
}
modules = {}
for name, relative in paths.items():
    spec = importlib.util.spec_from_file_location(name, root / relative)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    modules[name] = module
selected = [modules['nativeProducer'].FONT_URL, modules['nativeProducer'].LICENSE_URL,
            'https://raw.githubusercontent.com/google/fonts/' + '9'*40 + '/apache/robotomono/RobotoMono%5Bwght%5D.ttf']
prefix = 'https://raw.githubusercontent.com/google/fonts/'
bad = [prefix + 'main/apache/font.ttf', prefix + '9'*7 + '/font.ttf',
       prefix + 'A'*40 + '/font.ttf', prefix + '9'*40 + '/',
       prefix + '9'*40 + '/../font.ttf', prefix + '9'*40 + '/%2e%2e/font.ttf',
       prefix + '9'*40 + '/font.ttf?ref=main', prefix + '9'*40 + '/font.ttf#part',
       'https://example.invalid/google/fonts/' + '9'*40 + '/font.ttf']
def accepted(module, url):
    try: module.google_fonts_raw_url(url); return True
    except ValueError: return False
observed = {name: {'selected': [accepted(module, url) for url in selected],
                   'refused': [not accepted(module, url) for url in bad]}
            for name, module in modules.items()}
for name in ('guiProducer', 'guiReader'):
    module = modules[name]
    observed[name]['argvSelected'] = module.native_font_fetch_argv(selected[0],30,184768)[-1] == selected[0]
    observed[name]['argvRefused'] = []
    for url in bad:
        try: module.native_font_fetch_argv(url,30,184768); observed[name]['argvRefused'].append(False)
        except ValueError: observed[name]['argvRefused'].append(True)
calls = []
urllib.request.build_opener = lambda *args: calls.append(args)
native = modules['nativeProducer'].LiveOps({})
for url in bad:
    try: native.input(url,1)
    except ValueError: pass
observed['nativeGetCallsForRefusedUrls'] = len(calls)
print(json.dumps(observed,sort_keys=True))
`;
    // Four modules are imported and nine URLs go through each guard: 32 s on a
    // loaded runner, so a 30 s cap made this a build-gate flake. The probe
    // touches no network; it is only CPU-bound.
    const observed = JSON.parse(execFileSync('/usr/bin/python3', ['-I', '-B', '-c', probe, ROOT],
        {encoding: 'utf8', timeout: 180_000, maxBuffer: 65_536}));
    for (const role of ['nativeProducer', 'nativeReader', 'guiProducer', 'guiReader']) {
        assert.deepEqual(observed[role].selected, [true, true, true], `${role}: selected full-commit URLs`);
        assert.deepEqual(observed[role].refused, Array(9).fill(true), `${role}: mutable or unsafe URL`);
    }
    for (const role of ['guiProducer', 'guiReader']) {
        assert.equal(observed[role].argvSelected, true, `${role}: guarded selected curl argument`);
        assert.deepEqual(observed[role].argvRefused, Array(9).fill(true), `${role}: refusal before curl argument`);
    }
    assert.equal(observed.nativeGetCallsForRefusedUrls, 0, 'native source refuses before opener');
});

describe('lib-pin: the mechanism the `resolved-var` class depends on', () => {
    // The census classifies four fetch sites as safe BECAUSE resolveRef ran
    // first. That is a claim about this module, so it is tested here rather
    // than assumed by the row that leans on it. Both tests are offline.

    test('a full sha is passed through untouched and costs no request', async () => {
        const sha = '0123456789abcdef0123456789abcdef01234567';
        // If this reached the network it would fail: the repo does not exist.
        const got = await resolveRef('no-such-owner/no-such-repo', sha);
        assert.deepEqual(got, {sha, resolved: false});
    });

    test('recordPin refuses anything that is not a 40-hex sha', async () => {
        // The pin is the ANSWER to "what did we take". A short sha there is the
        // same defect one level down, and it is exactly what the old inline
        // pin-writers would have accepted — they wrote whatever `rev-parse`
        // handed back, with no check at all.
        const dir = mkdtempSync(path.join(tmpdir(), 'pin-test-'));
        const file = path.join(dir, 'vendor-pins.json');
        try {
            writeFileSync(file, '{}\n');
            const quiet = () => {};
            await assert.rejects(
                () => recordPin('bw-board', 'a301937', {pinsFile: file, log: quiet}),
                /not a 40-hex sha/);
            assert.equal(readFileSync(file, 'utf8'), '{}\n',
                'recordPin rejected the value and then wrote it anyway');
            // SYNTHETIC, NOT A REAL SHA. This was 'a301937d99...', which happens
            // to be the bw-board pin lite carried until 49ae080a8 -- so T9's
            // pin-move gate reads it as a stale pin in a file that must carry the
            // current one. A fixture that only needs to be 40 hex characters must
            // not be a value that means something elsewhere.
            const good = 'deadbeef'.repeat(5);
            await recordPin('bw-board', good, {pinsFile: file, log: quiet});
            assert.equal(JSON.parse(readFileSync(file, 'utf8'))['bw-board'], good);
        } finally {
            rmSync(dir, {recursive: true, force: true});
        }
    });

    test('the gate and the library agree on what a sha looks like', () => {
        // Two definitions of the same thing drift. If they ever disagree, the
        // gate could pass a value the writer refuses, or the reverse.
        assert.equal(LIB_FULL_SHA.source, FULL_SHA.source);
    });
});
