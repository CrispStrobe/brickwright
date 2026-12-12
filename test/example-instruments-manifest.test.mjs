import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {circuitGalleryExample} from '../overlay/scratch-gui/src/lib/example-bench.js';

const component = name => readFileSync(new URL(
    `../overlay/scratch-gui/src/components/tw-pseudocode/${name}`, import.meta.url
), 'utf8');

test('catalog normalization preserves an individual example’s Instruments preference', () => {
    const row = {id: 'scope', files: {circuit: 'scope/circuit.json'}};
    assert.equal(circuitGalleryExample({...row, openInstruments: true}).openInstruments, true);
    assert.equal(circuitGalleryExample(row).openInstruments, undefined);
});

test('the Circuit and Code entry points both supply a strictly boolean Instruments preference', () => {
    const circuit = component('circuit-tab.jsx');
    const code = component('pseudocode-importer-actions.jsx');
    assert.match(circuit, /circuitData = \{\.\.\.benchData, openInstruments: ex\.openInstruments === true\}/);
    assert.match(code, /galleryRequest: request\.galleryRequest, openInstruments: ex\.openInstruments === true/);
    assert.match(circuit, /catalogProgramDevice: normalizeDeviceId\(device\),\s*openInstruments: openInstruments === true/);
});
