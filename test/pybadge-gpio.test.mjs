import test from 'node:test';
import assert from 'node:assert/strict';
import {createPybadgeGpio} from '../overlay/scratch-gui/src/lib/bw-debug/pybadge-gpio.js';

const D5 = 1 << 16;
const D13 = 1 << 23;
function simulator() {
    return {
        direction: D13,
        output: D5,
        external: [],
        read_memory(address, size) {
            assert.equal(size, 4);
            const bytes = new Uint8Array(4);
            assert.ok([0x41008000, 0x41008010].includes(address));
            new DataView(bytes.buffer).setUint32(0, address === 0x41008000 ? this.direction : this.output, true);
            return bytes;
        },
        set_gpio_external(port, pin, level) {
            assert.equal(port, 'porta');
            assert.equal(pin, 16);
            this.external.push(level);
        }
    };
}

test('the D5 pull-up is input, and only output pins display their latch', () => {
    const sim = simulator();
    const gpio = createPybadgeGpio(() => sim);
    assert.deepEqual(gpio.snapshot(true), {canPress: true, pressed: false, d5: null, d13: false});
    sim.direction |= D5;
    sim.output |= D13;
    gpio.setPressed(true);
    assert.deepEqual(gpio.snapshot(true), {canPress: false, pressed: false, d5: true, d13: true});
    assert.deepEqual(sim.external, []);
});

test('a held button releases when inactive or switched to output', () => {
    const sim = simulator();
    const gpio = createPybadgeGpio(() => sim);
    gpio.setPressed(true);
    gpio.setPressed(true);
    assert.equal(gpio.snapshot(true).pressed, true);
    assert.equal(gpio.snapshot(false).pressed, false);
    gpio.setPressed(true);
    sim.direction |= D5;
    assert.equal(gpio.snapshot(true).pressed, false);
    gpio.release();
    assert.deepEqual(sim.external, [false, null, false, null]);
});

test('release affects the simulator that owns the press', () => {
    const original = simulator();
    let current = original;
    const gpio = createPybadgeGpio(() => current);
    gpio.setPressed(true);
    current = simulator();
    gpio.release();
    gpio.setPressed(true);
    assert.deepEqual(original.external, [false, null]);
    assert.deepEqual(current.external, [false]);
});
