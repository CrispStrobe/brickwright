/**
 * The user's choice of Scratch Link carrier.
 *
 * Several carriers exist because each has failed somewhere, and the point of
 * keeping them all is that any one may be the only one that works on a machine
 * nobody has tested. So the tests here are mostly about a choice being HONEST:
 * a carrier that cannot run where you are must not be silently selected, and a
 * stored choice that stops being valid must not disable Bluetooth without
 * saying why.
 */
import {test, describe, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const LIB = resolve(dirname(fileURLToPath(import.meta.url)), '../overlay/scratch-gui/src/lib');
const store = new Map();
const define = (n, v) => Object.defineProperty(globalThis, n, {value: v, configurable: true, writable: true});

define('localStorage', {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
});
define('navigator', {userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'});
define('window', {__TAURI__: {}, addEventListener: () => {}});

const {TRANSPORTS, transportsFor, getTransport, setTransport, isApple, isNativeApp} =
    await import(`${LIB}/scratchlink-transport.js`);

beforeEach(() => store.clear());

describe('the carriers on offer', () => {
    test('lists all carriers, including the Swift reference option', () => {
        const ids = TRANSPORTS.map(t => t.id);
        assert.deepEqual(ids, ['auto', 'socket', 'native', 'original']);
    });

    test('every carrier explains itself', () => {
        // A list of names the user cannot tell apart is not a choice.
        for (const t of TRANSPORTS) {
            assert.ok(t.label && t.label.length > 3, `${t.id} has no label`);
            assert.ok(t.detail && t.detail.length > 20, `${t.id} does not say what it does`);
        }
    });

    test('the chooser speaks German too, labels and reasons alike', () => {
        // The panel builds its own DOM and has no locale prop, so it asks
        // browserLocale(). This asserts the table behind that actually carries
        // a second language rather than falling back to English silently.
        const de = transportsFor('de-DE');
        assert.deepEqual(de.map(t => t.id), TRANSPORTS.map(t => t.id));
        for (const [i, t] of de.entries()) {
            const en = TRANSPORTS[i];
            assert.ok(t.detail.length > 20, `${t.id} has no German detail`);
            assert.notEqual(t.detail, en.detail, `${t.id}'s detail is still English`);
            // 'Original Scratch Link (Apple)' is a name and stays put; the
            // other three labels are sentences and must move.
            if (t.id !== 'original') {
                assert.notEqual(t.label, en.label, `${t.id}'s label is still English`);
            }
            if (en.why) assert.notEqual(t.why, en.why, `${t.id}'s reason is still English`);
        }
    });

    test('the unavailable ones say why, so a greyed row is not a mystery', () => {
        for (const t of TRANSPORTS) {
            if (t.available()) continue;
            assert.ok(t.why, `${t.id} is unavailable and gives no reason`);
        }
    });
});

describe('choosing one', () => {
    test('auto is the default', () => {
        assert.equal(getTransport(), 'auto');
    });

    test('a valid choice is stored and returned', () => {
        assert.equal(setTransport('socket'), true);
        assert.equal(getTransport(), 'socket');
    });

    test('an unknown id is refused rather than stored', () => {
        assert.equal(setTransport('carrier-pigeon'), false);
        assert.equal(getTransport(), 'auto');
    });
});

describe('a choice that cannot run here', () => {
    test('the Swift reference option is disabled even on Apple in the app', () => {
        assert.ok(isNativeApp() && isApple());
        const original = TRANSPORTS.find(t => t.id === 'original');
        assert.equal(original.available(), false);
        assert.equal(original.why, 'App connection pending');
    });

    test('a saved Swift reference choice falls back to Automatic on Apple and Linux', t => {
        const apple = navigator;
        t.after(() => define('navigator', apple));
        store.set('bw-scratchlink-transport', 'original');
        assert.equal(getTransport(), 'auto');
        define('navigator', {userAgent: 'Mozilla/5.0 (X11; Linux x86_64)'});
        assert.equal(getTransport(), 'auto');
    });

    test('the native channel is not offered outside the app', () => {
        define('window', {addEventListener: () => {}});
        assert.equal(TRANSPORTS.find(t => t.id === 'native').available(), false,
            'a web browser has no native channel; offering it would be a dead choice');
        store.set('bw-scratchlink-transport', 'native');
        assert.equal(getTransport(), 'auto');
        define('window', {__TAURI__: {}, addEventListener: () => {}});
    });

    test('iPadOS reporting as Macintosh still counts as Apple', () => {
        // iPadOS sends a Macintosh UA. Treating that as "not Apple" would hide
        // the carrier on exactly the device it was added for.
        define('navigator', {userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'});
        assert.equal(isApple(), true);
        define('navigator', {userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'});
    });
});
