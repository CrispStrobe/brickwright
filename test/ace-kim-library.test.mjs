// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ControllerPanel} from 'bw-board';
import {aceKimLicenses, aceKimMedia, createLibraryAceKim, readAceKimFirmware} from '../overlay/scratch-gui/src/lib/bw-machines/ace-kim-library.js';
import {addAceKimFace, isAceKimFace, isAceKimFaceVisible} from '../overlay/scratch-gui/src/lib/controller-machine-faces.js';

test('ACE KIM exposes both MIT licenses and rejects an altered firmware download', async context => {
    assert.equal(aceKimMedia.machine, 'kim1');
    assert.deepEqual(aceKimLicenses.map(item => item.label), ['BIOS 1.8', 'KC Monitor 1.1']);
    const fetcher = context.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(8192)));
    await assert.rejects(readAceKimFirmware(), /sha256 mismatch/);
    const urls = fetcher.mock.calls.map(call => call.arguments[0]);
    assert.deepEqual(urls, aceKimLicenses.map(({url}, index) => new URL(index ? 'kc-monitor.rom' : 'bios.rom', url).href));
});

test('ACE KIM leaves firmware downloads untouched when the launch was cancelled', async context => {
    const fetcher = context.mock.method(globalThis, 'fetch', async () => {
        throw new Error('unexpected firmware download');
    });
    const signal = AbortSignal.abort();
    await assert.rejects(createLibraryAceKim('en', {signal}), {name: 'AbortError'});
    assert.equal(fetcher.mock.callCount(), 0);
});

test('ACE KIM uses the removable and serializable machine widget model', () => {
    const panel = new ControllerPanel();
    const widget = addAceKimFace(panel);
    assert.equal(isAceKimFace(widget), true);
    assert.equal(addAceKimFace(panel), undefined);
    assert.equal(isAceKimFace(ControllerPanel.fromJSON(panel.toJSON()).getWidget(widget.name)), true);
    panel.removeWidget(widget.name);
    assert.ok(addAceKimFace(panel));
});

test('a stopped ACE KIM face is hidden in play mode and remains editable', () => {
    const panel = new ControllerPanel();
    const face = addAceKimFace(panel);
    const button = panel.addWidget('button', 'button', {}, {x: 24, y: 24});
    const saved = structuredClone(panel.toJSON());
    const visible = (mode, session) => panel.getWidgets().filter(widget => isAceKimFaceVisible(widget, mode, session));
    assert.deepEqual(visible('play', {active: true}), [face, button]);
    assert.deepEqual(visible('play', null), [button]);
    assert.deepEqual(visible('edit', null), [face, button]);
    assert.deepEqual(panel.toJSON(), saved);
    assert.deepEqual(visible('play', {active: true}), [face, button]);
});

// Run the published-media check separately so the default test run stays offline.
// BW_ACE_KIM_LIVE=1 node --test test/ace-kim-library.test.mjs
test('ACE KIM boots the published ROMs and retains a keypad edit after reset', {
    skip: process.env.BW_ACE_KIM_LIVE !== '1' && 'requires the pinned Media Lab ROM downloads'
}, async () => {
    const machine = await createLibraryAceKim('en', {signal: AbortSignal.timeout(30_000)});
    const boot = () => {
        machine.run(1_300_000);
        assert.match(machine.lcd.text.join(' '), /ESC TO START/);
    };
    const press = code => {
        machine.pressKey(code);
        machine.run(100_000);
    };
    const assertDisplay = expected => assert.ok(
        machine.lcd.text.join(' ').includes(expected),
        `Expected LCD to show ${expected}. Got: ${machine.lcd.text.join(' ')}`
    );

    // Physical 74C922 key codes for ESC, INS, 5 and A.
    boot();
    press(0x10);
    assertDisplay('$0800: $00');
    press(0x11);
    press(0x05);
    press(0x13);
    assertDisplay('$0800: $5A');
    assert.equal(machine.ram[0x0800], 0x5a);

    machine.reset();
    boot();
    press(0x10);
    assertDisplay('$0800: $5A');
});
