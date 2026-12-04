/**
 * Everything we SHIP is named in the notices, and the ones inside the binary
 * are named in the app itself.
 *
 * THE DEFECT THIS GATES
 * ---------------------
 * Two dependencies were vendored into this repo and shipped in the iOS binary —
 * the Scratch Foundation's scratch-link (BSD-3) and labwired-core (MIT) — and
 * neither reached THIRD-PARTY-NOTICES.md. rp2040js, which runs every Pico and
 * the light STM32 tier, had never been listed at all.
 *
 * The Rust list is generated from `cargo metadata` and the npm packages come
 * from a lockfile, so both are self-maintaining. The gap is exactly the things
 * NO package manager tracks: a vendored source tree, a fetched wasm blob. Those
 * are the ones a person has to remember, which is why they are the ones that
 * get forgotten.
 *
 * BSD-3 clause 2 is not a formality here: distributing a binary requires
 * reproducing the copyright notice in the materials that go with it. A link to
 * GitHub needs a network and a browser; the About dialog does not.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = rel => readFileSync(path.join(ROOT, rel), 'utf8');

const NOTICES = read('THIRD-PARTY-NOTICES.md');
const ABOUT = read('overlay/scratch-gui/src/components/menu-bar/bw-about.jsx');

test('package acknowledgements link to complete shipped notices, not deleted source copies', async () => {
    const {default: groups} = await import('../overlay/scratch-gui/src/components/menu-bar/about-data.js');
    const entries = groups.flatMap(group => group.entries);
    for (const [name, license] of [['bw-board', 'MIT'], ['bw-circuit-ui', 'MPL-2.0']]) {
        const entry = entries.find(item => item.name.startsWith(`${name} (`));
        assert.ok(entry, `missing ${name} acknowledgement`);
        assert.equal(entry.license, license);
        assert.equal(entry.licenseUrl, `static/licenses/${name}.${license}.txt`);
        assert.equal(read(`overlay/scratch-gui/${entry.licenseUrl}`), read(`node_modules/${name}/LICENSE`));
    }
    assert.equal(read('packages/scratch-gui/src/components/menu-bar/about-data.js'),
        read('overlay/scratch-gui/src/components/menu-bar/about-data.js'));
});

/**
 * Things that ship and that no lockfile knows about. Each names the evidence
 * that it really is shipped, so a future reader can check rather than trust.
 */
const VENDORED = [
    {
        name: 'scratch-link',
        licence: 'BSD-3-Clause',
        holder: 'Scratch Foundation',
        evidence: 'apps/tauri/src-tauri/vendor/scratch-link-swift/LICENSE',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/scratch-link.BSD-3-Clause.txt',
    },
    {
        name: 'Scrub',
        licence: 'BSD-3-Clause',
        holder: 'Shinichiro Oba',
        evidence: 'apps/tauri/src-tauri/plugins/scratchlink-original/ios/Sources/PerfectWebSockets/Shim.swift',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/scrub.BSD-3-Clause.txt',
    },
    {
        name: 'labwired',
        // The first version of this file said `holder: null` here, which is
        // precisely the hole: MIT requires the copyright AND permission notice
        // to accompany substantial portions, so an SPDX id alone satisfies
        // nothing. A blocking review caught it. There is no null case now.
        licence: 'MIT',
        holder: 'Andrii Shylenko',
        evidence: 'scripts/sync-labwired-wasm.mjs',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/labwired-core.MIT.txt',
    },
    {
        // Not a library: six source FILES from someone else's repository,
        // compiled into the bundle as strings. A lockfile cannot see them and
        // neither can a dependency audit, which is exactly the category this
        // list exists for.
        name: '8086 example programs',
        licence: 'MIT',
        holder: 'Amey Thakur and Mega Satish',
        evidence: 'overlay/scratch-gui/src/lib/bw-asm/examples-i8086.js',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/amey-thakur-8086.MIT.txt',
    },
    {
        // Three MakeCode extensions, carried as SOURCE and compiled into the
        // bundle (scripts/sync-makecode-extensions.mjs, pinned by commit): the
        // same category as the 8086 programs above — no lockfile sees them.
        name: 'pxt-microturtle',
        licence: 'MIT',
        holder: 'Microsoft Corporation',
        evidence: 'overlay/scratch-gui/src/lib/bw-makecode/extensions-vendored.js',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/makecode-extensions.MIT.txt',
    },
    {
        name: 'pxt-radio-blockchain',
        licence: 'MIT',
        holder: 'Microsoft Corporation',
        evidence: 'overlay/scratch-gui/src/lib/bw-makecode/extensions-vendored.js',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/makecode-extensions.MIT.txt',
    },
    {
        // The Arcade background scroller, vendored and also transpiled into
        // the native runtime (scripts/generate-arcade-scroller.mjs).
        name: 'arcade-background-scroll',
        licence: 'MIT',
        holder: 'Microsoft Corporation',
        evidence: 'overlay/scratch-vm/src/extensions/crispstrobe/arcade/scroller-pxt.js',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/makecode-extensions.MIT.txt',
    },
    {
        // Rule-driven sprite animation, vendored and also transpiled into the
        // native runtime (scripts/generate-arcade-character-animations.mjs).
        name: 'arcade-character-animations',
        licence: 'MIT',
        holder: 'Microsoft Corporation',
        evidence: 'overlay/scratch-vm/src/extensions/crispstrobe/arcade/character-animations-pxt.js',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/makecode-extensions.MIT.txt',
    },
    {
        name: 'pxt-kitronik-motor-driver',
        licence: 'MIT',
        holder: 'Kitronik Ltd',
        evidence: 'overlay/scratch-gui/src/lib/bw-makecode/extensions-vendored.js',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/makecode-extensions.MIT.txt',
    },
    {
        // Task E1: the Arcade import runtime compiles MakeCode's own code and
        // data into the bundle — pxt-common-packages' simulator image
        // algorithms and speech/text rendering, generated from the pinned
        // pxt-arcade bundle (scripts/generate-arcade-{image-operations,speech,particles,text,music,helpers,gameover,hud}.mjs).
        name: 'pxt-common-packages',
        licence: 'MIT',
        holder: 'Microsoft Corporation',
        evidence: 'overlay/scratch-vm/src/extensions/crispstrobe/arcade/speech-pxt.js',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/pxt-common-packages.MIT.txt',
    },
    {
        // ... and pxt-arcade's built-in image table (device/*.jres) and its
        // seven segment, darts and corgio extensions, generated from the same
        // pinned bundle (scripts/generate-arcade-{builtin-images,sevenseg,sprite-extensions}.mjs).
        name: 'pxt-arcade',
        licence: 'MIT',
        holder: 'Microsoft Corporation',
        evidence: 'overlay/scratch-gui/src/lib/bw-makecode/arcade-builtin-images.js',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/pxt-common-packages.MIT.txt',
    },
    {
        // font12 of pxt-common-packages, a pixel font based on Adobe's Source
        // Han Sans v2.001R, carried in speech-fonts.json for speech bubbles.
        name: 'Source Han Sans',
        licence: 'OFL-1.1',
        holder: 'Adobe',
        evidence: 'overlay/scratch-vm/src/extensions/crispstrobe/arcade/speech-fonts.json',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/pxt-speech-font12.OFL.txt',
    },
    {
        // The core compiler, shipped as WASM. BSD-2 clause 2 attaches to
        // BINARY redistribution specifically, which is exactly what a .wasm
        // in the bundle is.
        name: 'SmallerC',
        licence: 'BSD-2-Clause',
        holder: 'Alexey Frunze',
        evidence: 'overlay/scratch-gui/src/lib/smallerc-wasm/dist/smlrc.wasm',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/smallerc.BSD-2-Clause.txt',
    },
    {
        // SEPARATE WORK, SEPARATE COPYRIGHT. smlrpp is ucpp, which merely
        // lives inside SmallerC's source tree; attributing Frunze alone would
        // leave Pornin's notice undischarged. Its licence is NOT BSD-2 and it
        // is not quite BSD-3-Clause either -- upstream numbers its three
        // conditions 1, 2 and 4, and the no-endorsement wording is its own, so
        // the SPDX id is deliberately not 'BSD-3-Clause': that would send this
        // entry down the /Neither the name/ branch below and demand wording
        // upstream never used. Both notices live in the one file.
        name: 'ucpp',
        licence: 'BSD-3-Clause-ucpp',
        holder: 'Thomas Pornin',
        evidence: 'overlay/scratch-gui/src/lib/smallerc-wasm/dist/smlrpp.wasm',
        inBinary: true,
        text: 'overlay/scratch-gui/static/licenses/smallerc.BSD-2-Clause.txt',
    },
    {
        // The Logo interpreter, shipped as WASM in the hash-pinned supplier
        // package. Its notices stay inside that package (editing them would
        // break the lock), so the About dialog links them there.
        name: 'Pico Logo',
        licence: 'MIT',
        holder: 'Blair Leduc',
        evidence: 'overlay/scratch-gui/static/pico-logo/runtime/pico-logo.wasm',
        inBinary: true,
        text: 'overlay/scratch-gui/static/pico-logo/licenses/pico-logo-MIT.txt',
    },
    {
        name: 'rp2040js',
        licence: 'MIT',
        holder: 'Uri Shaked',
        evidence: 'packages/scratch-gui/node_modules/bw-board/src/rp2040js-debug.js',
        inBinary: false,
        text: null,
    },
];

test('every vendored dependency is still actually shipped', () => {
    // If one stops shipping, its notice should go too — an over-broad notice
    // claiming we carry code we do not is its own kind of wrong.
    for (const v of VENDORED) {
        assert.ok(existsSync(path.join(ROOT, v.evidence)),
            `${v.name}: ${v.evidence} is gone — is it still shipped? Update this list.`);
    }
});

test('each is named in THIRD-PARTY-NOTICES.md with its licence', () => {
    for (const v of VENDORED) {
        assert.match(NOTICES, new RegExp(v.name, 'i'), `${v.name} is not in the notices`);
        assert.match(NOTICES, new RegExp(v.licence.replace('-', '.?')),
            `${v.name}'s licence (${v.licence}) is not stated`);
        assert.match(NOTICES, new RegExp(v.holder),
            `${v.name}: the copyright holder must be named — BSD-3 clause 2 and MIT both ` +
            'ask for the notice, not the SPDX id. There is deliberately no opt-out here.');
    }
});

test('what ships INSIDE the binary is named in the app, not only behind a link', () => {
    // The notices link goes to GitHub. On a phone with no network, in an app
    // review, or for anyone who simply does not tap it, that is not a notice.
    for (const v of VENDORED.filter(x => x.inBinary)) {
        assert.match(ABOUT, new RegExp(v.name.replace('-', '.?'), 'i'),
            `${v.name} ships in the binary and is not named in the About dialog`);
    }
    assert.match(ABOUT, /Scratch Foundation/,
        'the BSD-3 copyright holder must appear in the app itself');
});

test('the acknowledgement exists in both languages', () => {
    // A German user gets the German dialog; an untranslated key renders as the
    // English fallback at best and an empty paragraph at worst.
    const keys = (ABOUT.match(/thanksText:/g) || []).length;
    assert.equal(keys, 2, `thanksText is defined ${keys} time(s); expected en + de`);
    assert.match(ABOUT, /\{t\('thanksText'\)\}/, 'and it must actually be rendered');
});

test('the full licence text SHIPS for anything inside the binary', () => {
    // The heart of the blocking review that produced this test's second draft:
    // BSD-3 clause 2 and MIT both require the notice, the conditions and the
    // disclaimer to accompany the distribution. A summary paragraph plus a
    // GitHub hyperlink accompanies nothing — it needs a network, a browser and
    // a tap. These files are served from static/, so they are in the web build
    // and inside the IPA, and they open with the device in flight mode.
    for (const v of VENDORED.filter(x => x.inBinary)) {
        assert.ok(existsSync(path.join(ROOT, v.text)),
            `${v.name} ships in the binary but its licence text does not: ${v.text}`);
        const text = read(v.text);
        assert.match(text, new RegExp(v.holder), `${v.text} must carry the copyright line`);
        // The disclaimer is the part people drop when retyping a licence.
        assert.match(text, /WARRANT/i, `${v.text} must carry the warranty disclaimer`);
        if (v.licence === 'BSD-3-Clause') {
            assert.match(text, /Neither the name/,
                `${v.text}: all THREE BSD conditions must be present, not two`);
        }
        if (v.licence === 'MIT') {
            assert.match(text, /without restriction/,
                `${v.text}: the MIT permission notice itself must be present`);
        }
        assert.match(ABOUT, new RegExp(v.text.replace('overlay/scratch-gui/', '').replace(/\./g, '\\.')),
            `${v.name}: the bundled text must be reachable from the About dialog`);
    }
});

test('every notice in the pinned Pico Logo package is named in the notices and linked from the app', () => {
    // The package ships eight notices (Pico Logo plus the Emscripten, LLVM
    // compiler-rt and musl code linked into its WASM). Attributing only the
    // interpreter would leave the bundled runtime components undischarged.
    const lock = JSON.parse(read('pico-logo-browser.lock.json'));
    const notices = Object.keys(lock.files).filter(name => name.startsWith('licenses/'));
    assert.equal(notices.length, 8);
    for (const name of notices) {
        const file = name.slice('licenses/'.length);
        assert.ok(NOTICES.includes(file), `THIRD-PARTY-NOTICES.md does not point to ${file}`);
        assert.ok(ABOUT.includes(`'static/pico-logo/${name}'`), `the About dialog does not link ${name}`);
    }
    const copyright = read('overlay/scratch-gui/static/pico-logo/licenses/pico-logo-MIT.txt')
        .split('\n').find(line => line.startsWith('Copyright'));
    assert.equal(copyright, 'Copyright (c) 2025-2026 Blair Leduc');
    assert.ok(NOTICES.includes(copyright), 'the notices must carry the exact Pico Logo copyright line');
    assert.ok(NOTICES.includes(lock.source.revision), 'the notices must name the pinned Pico Logo revision');
    for (const url of ['https://github.com/BlairLeduc/pico-logo', lock.source.repository]) {
        assert.ok(NOTICES.includes(url), `the notices must name ${url}`);
    }
});
