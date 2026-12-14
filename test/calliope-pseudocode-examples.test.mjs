// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {calliopePseudocodeExamples, microbitPseudocodeExamples} from '../overlay/scratch-gui/src/lib/code-example-calliope-pseudocode.js';
import {examplesForCode, groupCodeExamples, matchesCodeExampleScope}
    from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {usesMicrobitSensors} from '../overlay/scratch-gui/src/lib/microbit-sensor-use.js';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';

const expectedPython = {
    greeting: [/display\.scroll\('Hello, Calliope!'\)/, /print\("Calliope greeting complete"/],
    'compass-arrow': [/display\.show\(Image\('00900:09990:90909:00900:00900'\)\)/],
    diagonal: [/range\(.*5/, /display\.set_pixel\(int\(pixel\), int\(pixel\), 9\)/, /pixel = pixel \+ 1/],
    countdown: [/remaining = 3/, /yield from _bw_show_number\(remaining,/, /remaining = remaining \+ -1/, /display\.clear\(\)/],
    'button-choice': [/button_a\.is_pressed\(\)/, /button_b\.is_pressed\(\)/, /display\.show\(Image/],
    'traffic-light': [0, 2, 4].map(y => new RegExp(`display\\.set_pixel\\(int\\(2\\), int\\(${y}\\), 9\\)`)),
    'light-meter': [/_bw_bar_graph\(display\.read_light_level\(\), 255\)/],
    temperature: [/button_a\.is_pressed\(\)/, /print\(temperature\(\), end=''/],
    tilt: [/accelerometer\.get_x\(\) > 250/, /accelerometer\.get_x\(\) < -250/],
    'pin-pulse': [/range\(.*3/, /pin0\.write_digital\(1\)/, /pin0\.write_digital\(0\)/],
    'pin-monitor': [/pin0\.is_touched\(\)/, /display\.set_pixel\(int\(2\), int\(2\), 9\)/],
    'serial-total': [/total = total \+ number/, /number = number \+ 1/, /print\(total, end=''/]
};

test('Calliope starter catalog has twelve distinct Pseudocode examples', () => {
    assert.deepEqual(calliopePseudocodeExamples.map(example => example.id),
        Object.keys(expectedPython).map(id => `calliopemini-pseudocode-${id}`));
    const exampleGroups = groupCodeExamples(examplesForCode.filter(example => matchesCodeExampleScope(example, {
        machine: 'calliopemini', language: 'pseudocode', runProfile: 'microbit-pseudocode'
    })), example => typeof example.title === 'string' ? example.title : example.title.en);
    for (const example of calliopePseudocodeExamples) {
        const group = exampleGroups.find(item => item.title === example.title);
        assert.deepEqual(group?.variants.map(item => item.id), [example.id]);
        assert.equal(matchesCodeExampleScope(example, {machine: 'calliopemini', language: 'python'}), false);
        assert.equal(matchesCodeExampleScope(example, {machine: 'microbit', language: 'pseudocode'}), false);
    }
});

for (const example of [...calliopePseudocodeExamples, ...microbitPseudocodeExamples]) {
    const {machine, title} = example;
    test(`${machine} MicroPython lowering produces the operations for ${title}`, () => {
        assert.equal(example.language, 'pseudocode');
        assert.deepEqual(example.routes, ['microbit-pseudocode']);

        const creator = new SB3Creator();
        const project = creator.parse(example.source);
        assert.equal(project.stc.device, machine);
        assert.deepEqual(creator.warnings, []);
        const generated = creator.generateMicroPython(project);
        assert.ok(generated.ok, generated.reasons.join('\n'));
        assert.deepEqual(generated.warnings, []);
        assert.match(generated.py, /^from microbit import \*/m);
        const id = example.id.replace(`${machine}-pseudocode-`, '');
        assert.equal(usesMicrobitSensors(generated.py), ['light-meter', 'temperature', 'tilt', 'pin-monitor'].includes(id));
        const outputs = expectedPython[id].map(pattern => machine === 'microbit' ?
            new RegExp(pattern.source.replaceAll('Calliope', 'micro:bit'), pattern.flags) : pattern);
        for (const expected of outputs) {
            assert.match(generated.py, expected);
        }
    });
}
