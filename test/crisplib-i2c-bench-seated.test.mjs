import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';

const {Circuit} = await loadCircuitModel(fileURLToPath(new URL('..', import.meta.url)));
const bench = name => JSON.parse(readFileSync(new URL(`../overlay/scratch-gui/static/code-examples/${name}.json`,
    import.meta.url), 'utf8'));

/** The net holding `part.terminal`, as a set of `part.terminal`. */
const netOf = (circuit, end) => new Set(circuit.board.getNets()
    .find(net => net.terminals.some(t => `${t.part}.${t.terminal}` === end))
    ?.terminals.map(t => `${t.part}.${t.terminal}`) || []);

for (const name of ['crisplib-i2c-bench', 'crisplib-i2c-held-bench']) {
    test(`${name} sits on breadboard rails instead of a power fan`, () => {
        const data = bench(name);
        const circuit = Circuit.fromJSON(data);
        assert.equal(circuit.netlistError, null);
        assert.equal(data.generated, 'seat-crisplib-i2c-bench', 'regenerate with scripts/seat-crisplib-i2c-bench.mjs');
        // The authored bench drew 20 wires from GND and 11 from VCC across the Uno header.
        const ends = new Map();
        for (const wire of data.wires) {
            for (const end of [wire.from, wire.to]) {
                if (end.part) ends.set(`${end.part}.${end.terminal}`, (ends.get(`${end.part}.${end.terminal}`) || 0) + 1);
            }
        }
        for (const [end, count] of ends) assert.ok(count <= 2, `${end} carries ${count} drawn wires`);
        for (const part of data.parts.filter(part => !['VCC', 'GND', 'uno'].includes(part.id) && part.kind !== 'breadboard')) {
            assert.equal(part.seat?.boardId, 'bb1', `${part.id} is seated on the breadboard`);
        }

        const gnd = netOf(circuit, 'GND.gnd');
        const vcc = netOf(circuit, 'VCC.vcc');
        assert.ok(vcc.has('uno.5v') && gnd.has('uno.gnd2'), 'the Uno is powered from the rails');
        for (const terminal of ['vss', 'v0', 'k', 'd0', 'd3']) assert.ok(gnd.has(`lcd.${terminal}`), `lcd.${terminal} on GND`);
        assert.ok(vcc.has('lcd.vdd') && vcc.has('lcdLedR.a'), 'the LCD and its backlight resistor are supplied');
        // The two expanders keep different addresses: the backpack's A0-A2 high, the expander's low.
        for (const pin of ['a0', 'a1', 'a2']) {
            assert.ok(vcc.has(`backpack.${pin}`), `backpack.${pin} high`);
            if (data.parts.some(part => part.id === 'expander')) assert.ok(gnd.has(`expander.${pin}`), `expander.${pin} low`);
        }
        const sda = netOf(circuit, 'uno.a4');
        const scl = netOf(circuit, 'uno.a5');
        for (const part of data.parts.filter(part => part.kind === 'pcf8574')) {
            assert.ok(sda.has(`${part.id}.sda`) && scl.has(`${part.id}.scl`), `${part.id} on the bus`);
        }
        assert.ok(!sda.has('uno.a5') && !gnd.has('uno.a4') && !vcc.has('uno.a4'), 'SDA, SCL and the rails stay apart');
    });
}
