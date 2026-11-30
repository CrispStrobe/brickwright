const oscillators = {
    'pc27-timer-pulse': {timer: 'u1', frequency: 4.8},
    'pc58-555-audio-pulse': {timer: 'timer', frequency: 4.8},
    'pc68-555-sirene': {timer: 'timer_555_3', sweeps: [['potentiometer_5', 20 / 47, 351], ['potentiometer_5', 1, 152]]},
    'pc65-555-metronom': {timer: 'timer_555_3', sweeps: [['potentiometer_5', 0.5, 1.43], ['potentiometer_5', 1, 0.72]]},
    'pc67-555-tongenerator': {timer: 'timer_555_3', frequency: 686},
    'pc74-ldr-555-blinker': {timer: 'timer_555_3', sweeps: [['ldr_5', 1, 48], ['ldr_5', 0, 0.72]]},
    'pc75-alarmgeber': {timer: 'timer_555_3', trigger: 'button_4', frequency: 686},
    'pc87-stroboskop': {timer: 'timer_555_3', frequency: 7.16},
    'pc100-555-clock': {timer: 'u1', frequency: 1}
};

const outputNet = (board, id, terminal = 'output') => {
    const found = board.nets.find(net => net.terminals.some(end => end.part === id && end.terminal === terminal));
    if (!found) throw new Error(`Missing circuit net for ${id}.${terminal}`);
    return found.id;
};

const advanceMs = (board, ms) => board.advanceTo(board.getTime() + BigInt(Math.round(ms * 1e6)));
const current = (board, id) => Math.abs(board.branchCurrent(id, 'anode')) * 1000;

function frequencyCheck (board, part, expected, input, terminal = 'output', threshold = 2.5, resolution = 48) {
    const net = outputNet(board, part, terminal);
    // Observe at least three rising edges after the initial charge.
    const interval = 1000 / (resolution * expected);
    const rising = [];
    let previous = board.nodeVoltage(net) > threshold;
    for (let sample = 1; sample <= 5 * resolution; sample++) {
        advanceMs(board, interval);
        const high = board.nodeVoltage(net) > threshold;
        if (high && !previous) rising.push(sample * interval);
        previous = high;
        if (rising.length === 4) break;
    }
    const observed = rising.length < 3 ? null : 1000 * (rising.length - 1) / (rising.at(-1) - rising[0]);
    return {check: 'oscillator output frequency (Hz)', input, expected, observed,
        ok: observed !== null && Math.abs(observed - expected) <= 0.22 * expected};
}

export function checkWaveformLesson (bench, circuit) {
    if (bench.id === 'lab-meissner-squegg') return checkMeissnerSquegg(circuit);
    if (bench.id === 'lab-meissner-comparator-quench') return checkMeissnerComparatorQuench(circuit);
    if (bench.id === 'lab-meissner-am') return checkMeissnerAm(circuit);
    if (bench.id === 'lab-lc-oscillator') return checkLcOscillator(circuit);
    if (bench.id === 'lab-rf-remote') return checkRfRemote(circuit);
    if (bench.id === 'lab-dawn-radio') return checkDawnRadio(circuit);
    if (bench.id === 'lab-cb-button') return checkCommonBase(circuit);
    if (bench.id === 'lab-hum-counter') return checkHumCounter(circuit);
    if (bench.id === 'lab-beats') return checkBeats(circuit);
    if (bench.id === 'lab-charge-pump') return checkChargePump(circuit);
    if (bench.id === 'lab-hartley-oscillator') return checkHartley(circuit);
    if (bench.id === 'lab-am-detector') return checkAmDetector(circuit);
    if (bench.id === 'lab-555-morse-touch') return checkMorseTouch(circuit);
    if (bench.id === 'lab-nand-pips') return checkNandPips(circuit);
    const {board} = circuit;
    const spec = oscillators[bench.id];
    let checks;
    if (spec) {
        checks = [];
        if (spec.sweeps) {
            for (const [id, position, frequency] of spec.sweeps) {
                circuit.setControl(id, position);
                // Allow for the previous setting's capacitor charge.
                advanceMs(board, 2 * 1000 / frequency);
                checks.push(frequencyCheck(board, spec.timer, frequency, position));
            }
        } else {
            if (spec.trigger) circuit.setControl(spec.trigger, 1);
            checks.push(frequencyCheck(board, spec.timer, spec.frequency));
        }
    } else if (chases[bench.id]) {
        checks = checkChase(board, circuit, chases[bench.id]);
    } else if (bench.id === 'pc88-lichtorgel') {
        const leds = [7, 9, 27, 29, 45, 47];
        checks = [[0, 0], [0.9, 6]].map(([level, expected]) => {
            circuit.setPartParam('sound_module_3', 'level', level);
            advanceMs(board, 30);
            const observed = leds.filter(id => current(board, 'led_' + id) > 1).length;
            return {check: 'sound input controls the illuminated bands', input: level,
                expected, observed, ok: observed === expected};
        });
    } else if (bench.id === 'pc63-555-bistabil') {
        checks = [[1, 0, true], [0, 0, true], [0, 1, false], [0, 0, false]].map(([set, reset, expected]) => {
            circuit.setControl('button_6', set);
            circuit.setControl('button_7', reset);
            advanceMs(board, 30);
            const observed = current(board, 'led_9') > 1;
            return {check: 'the 555 holds its last state until the reset button', input: [set, reset],
                expected, observed, ok: observed === expected};
        });
    } else if (bench.id === 'pc64-555-retrigger' || bench.id === 'pc66-555-langzeit') {
        const retrigger = bench.id === 'pc64-555-retrigger';
        const timingNet = retrigger && outputNet(board, 'timer_555_3', 'threshold');
        let discharge;
        const pulse = () => {
            circuit.setControl('button_5', 1);
            advanceMs(board, 10);
            circuit.setControl('button_5', 0);
        };
        pulse();
        const times = retrigger ? [300, 1300, 1600] : [1000, 100000, 130000];
        const plan = [true, true, false];
        let time = 10;
        checks = times.map((at, index) => {
            advanceMs(board, at - time);
            time = at;
            const observed = current(board, 'led_9') > 1;
            if (retrigger && index === 0) {
                const before = board.nodeVoltage(timingNet);
                pulse();
                time += 10;
                discharge = {before, after: board.nodeVoltage(timingNet)};
            }
            return {check: retrigger ? 'the second trigger extends the lit phase' : 'long timer stays lit until about 110 s',
                input: at, expected: plan[index], observed, ok: observed === plan[index]};
        });
        if (retrigger) {
            checks.push({check: 'the retrigger diode discharges the timing capacitor',
                expected: 'fall by at least 0.5 V', observed: discharge, ok: discharge.before - discharge.after >= 0.5});
        }
    } else if (bench.id === 'pc47-555-monostable') {
        const lit = () => current(board, 'led') > 1;
        const idle = lit();
        circuit.setControl('button', 1);
        advanceMs(board, 10);
        circuit.setControl('button', 0);
        const samples = [];
        for (let ms = 10; ms <= 1500; ms += 10) {
            if (lit()) samples.push(ms);
            advanceMs(board, 10);
        }
        const pulse = samples.length * 10;
        checks = [
            {check: 'indicator waits unlit for a trigger', observed: idle, ok: !idle},
            {check: 'trigger lights the LED for about 1.1 s', observed: pulse, ok: pulse >= 935 && pulse <= 1265},
            {check: 'LED goes dark when the pulse ends', observed: lit(), ok: !lit()}
        ];
    } else if (bench.id === 'pc84-led-herz' || bench.id === 'pc85-led-lampe-puls') {
        const leds = circuit.parts.filter(part => part.kind === 'led').map(part => part.id);
        const [triangleNet, comparatorNet] = ['1_out', '2_out'].map(terminal => outputNet(board, 'lm358_3', terminal));
        const samples = Array.from({length: 140}, () => {
            advanceMs(board, 30);
            return {currents: leds.map(id => current(board, id)), triangle: board.nodeVoltage(triangleNet),
                comparator: board.nodeVoltage(comparatorNet)};
        });
        const waveform = samples.map(sample => sample.currents[0]);
        const low = Math.min(...waveform);
        const high = Math.max(...waveform);
        const rises = waveform.filter((sample, i) => sample > 1 && i > 0 && waveform[i - 1] <= 1).length;
        const limits = field => [Math.min(...samples.map(sample => sample[field])), Math.max(...samples.map(sample => sample[field]))];
        const triangle = limits('triangle');
        const comparator = limits('comparator');
        const intermediate = samples.filter(sample => sample.triangle > triangle[0] + 0.3 &&
            sample.triangle < triangle[1] - 0.3).length;
        checks = [
            {check: 'LED current repeatedly rises and falls (mA)', observed: {low, high, rises},
                ok: low < 0.2 && high > 2 && rises >= 2},
            {check: 'integrator ramps between comparator transitions', observed: {triangle, comparator, intermediate},
                ok: triangle[1] - triangle[0] > 1 && comparator[0] < 0.1 && comparator[1] > 3 && intermediate > 12},
            {check: 'all LEDs follow the same waveform', observed: leds.length,
                ok: samples.every(({currents}) => currents.every(value => Math.abs(value - currents[0]) < 0.01))}
        ];
    } else {
        checks = checkAudio(bench, circuit);
        if (!checks) return null;
    }
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

const chases = {
    'pc81-led-lauflicht': {period: 660, nodes: [22, 27, 32, 37, 42, 47, 52, 57, 62, 67]},
    'pc82-mini-roulette': {period: 145, nodes: [32, 37, 42, 47, 52, 57, 62, 67, 72, 77], input: 'button_9'},
    'pc83-gluecksrad': {period: 145, nodes: [32, 37, 42, 47, 52, 57], tilt: 'tilt_sensor_9'},
    'pc86-led-sanduhr': {period: 1000, nodes: [26, 31, 36, 41, 46, 51], tilt: 'tilt_sensor_21', filling: true}
};

function checkChase (board, circuit, spec) {
    if (spec.input) circuit.setControl(spec.input, 1);
    if (spec.tilt) circuit.setPartParam(spec.tilt, 'tilted', 1);
    const maskNow = () => spec.nodes.reduce((bits, id, bit) =>
        current(board, 'led_' + id) > 1 ? bits | (1 << bit) : bits, 0);
    const sequence = [maskNow()];
    for (let sample = 0; sample < (spec.nodes.length + 3) * 12; sample++) {
        advanceMs(board, spec.period / 12);
        const mask = maskNow();
        if (sequence.at(-1) !== mask) sequence.push(mask);
    }
    const count = spec.nodes.length;
    const chasing = Array.from({length: count}, (_, index) => 1 << index);
    if (spec.filling) {
        const fill = [0, ...chasing.map(bit => (bit << 1) - 1), 0];
        circuit.setPartParam(spec.tilt, 'tilted', 0);
        advanceMs(board, 2 * spec.period);
        const reset = maskNow();
        circuit.setPartParam(spec.tilt, 'tilted', 1);
        const afterReset = [];
        for (let sample = 0; sample < 30; sample++) {
            advanceMs(board, spec.period / 12);
            const mask = maskNow();
            if (afterReset.at(-1) !== mask) afterReset.push(mask);
        }
        return [
            {check: 'hourglass fills in order and wraps', expected: fill, observed: sequence,
                ok: fill.every((mask, index) => sequence[index] === mask)},
            {check: 'returning the hourglass to reset clears it', expected: 0, observed: reset, ok: reset === 0},
            {check: 'the next tilt restarts filling from the first LED', expected: [0, 1], observed: afterReset,
                ok: afterReset[0] === 0 && afterReset[1] === 1}
        ];
    }
    const active = sequence.filter(Boolean);
    const checks = [{check: 'chaser lights each position in turn', observed: active,
        ok: chasing.every(mask => active.includes(mask)) && active.every(mask => (mask & (mask - 1)) === 0)}];
    if (spec.tilt) {
        checks.push({check: 'wheel advances through all six positions in order and wraps', observed: active,
            ok: active.length > count && active.every((mask, index) =>
                mask === chasing[(chasing.indexOf(active[0]) + index) % count])});
        circuit.setPartParam(spec.tilt, 'tilted', 0);
        advanceMs(board, 250);
        const resting = maskNow();
        const stopped = Array.from({length: 5}, () => {
            advanceMs(board, spec.period);
            return maskNow();
        });
        checks.push({check: 'the level sensor stops the wheel and holds the last LED', observed: stopped,
            ok: resting !== 0 && stopped.every(mask => mask === resting)});
    }
    return checks;
}

function span (board, id, a, b, count = 80, interval = 0.05) {
    const plus = outputNet(board, id, a);
    const minus = b && outputNet(board, id, b);
    const values = Array.from({length: count}, () => {
        advanceMs(board, interval);
        return board.nodeVoltage(plus) - (minus ? board.nodeVoltage(minus) : 0);
    });
    return Math.max(...values) - Math.min(...values);
}

function checkAudio (bench, circuit) {
    const {board} = circuit;
    switch (bench.id) {
    case 'lab-tone-keys':
        return [[0, 0, 402], [0, 1, 676], [1, 0, 1058], [1, 1, 1333]].map(([left, right, expected]) => {
            circuit.setControl('key1', left);
            circuit.setControl('key2', right);
            return frequencyCheck(board, 'timer', expected, [left, right]);
        });
    case 'lab-light-link':
        return [[0, 0, true], [1, 0, false], [0, 1, false]].map(([steady, blocked, audio]) => {
            circuit.setControl('steady_btn', steady);
            circuit.setControl('block_btn', blocked);
            advanceMs(board, 70);
            const observed = span(board, 'speaker', 'a', 'b');
            return {check: 'only modulated light produces an audible electrical signal', input: [steady, blocked],
                expected: audio ? 'above 3 V peak-to-peak' : 'below 0.15 V peak-to-peak', observed,
                ok: audio ? observed > 3 : observed < 0.15};
        });
    case 'lab-listening-amp':
        advanceMs(board, 800);
        return [[0.5, 1], [1, 2]].map(([level, expected]) => {
            circuit.setControl('pot', level);
            advanceMs(board, 600);
            const observed = span(board, 'u1', '1_out', null);
            return {check: 'gain and sensitivity at the amplifier output', input: level, expected, observed,
                ok: Math.abs(observed - expected) < expected * 0.3};
        });
    case 'lab-phase-shift': {
        advanceMs(board, 150);
        const running = span(board, 'amp', 'out', null);
        const quiet = circuit.constructor.fromJSON(circuit.toJSON());
        quiet.setPower(true);
        quiet.setControl('gain', 0.1);
        advanceMs(quiet.board, 150);
        const damped = span(quiet.board, 'amp', 'out', null);
        return [{check: 'oscillation sustains at mid gain and dies at low gain',
            observed: {running, damped}, ok: running > 8 && damped < 0.08}];
    }
    case 'school-miniorgan-107056': {
        const speaker = outputNet(board, 'resistor_9', 'a');
        const note = (ms, threshold) => {
            const scope = board.addScopeChannel({type: 'digital', netId: speaker, threshold});
            try {
                advanceMs(board, ms);
                const {transitions, count} = board.getScopeData(scope);
                const rising = [];
                for (let sample = 0; sample < count; sample++) {
                    if (transitions[sample * 2 + 1] === 1) rising.push(transitions[sample * 2]);
                }
                return rising;
            } finally {
                board.removeScopeChannel(scope);
            }
        };
        const keys = [28, 35, 41, 47, 53, 59, 65, 71];
        const pitches = [261.3, 293.82, 329.93, 349.36, 391.82, 440.8, 493.98, 523];
        const checks = keys.map((key, index) => {
            circuit.setControl('button_' + key, 1);
            advanceMs(board, 6);
            // Narrow speaker pulses can fall between fixed display samples.
            // The digital scope timestamps real threshold crossings at solver steps.
            const rising = note(15, 1);
            circuit.setControl('button_' + key, 0);
            advanceMs(board, 6);
            const expected = pitches[index];
            const observed = rising.length < 3 ? null : 1e9 * (rising.length - 1) / (rising.at(-1) - rising[0]);
            return {check: 'speaker pulse frequency (Hz)', input: key, expected, observed,
                ok: observed !== null && Math.abs(observed - expected) <= 0.01 * expected};
        });
        const quiet = note(15, 1).length;
        checks.push({check: 'all keys released stops sustained speaker pulses', expected: 0, observed: quiet, ok: quiet === 0});
        return checks;
    }
    case 'school-intercom-101455': {
        advanceMs(board, 1000);
        const receiving = span(board, 'resistor_93', 'a', 'b');
        circuit.setPartParam('vsource_84', 'amplitude', 0);
        advanceMs(board, 200);
        const silent = span(board, 'resistor_93', 'a', 'b');
        return [{check: 'an electrical tone at station A reaches the speaker at station B',
            observed: {receiving, silent}, ok: receiving > 0.01 && silent < receiving * 0.2}];
    }
    default:
        return null;
    }
}

function sampleCollector (board, transistor, sampleRate, samples) {
    const collector = outputNet(board, transistor, 'collector');
    let previous = board.nodeVoltage(collector);
    let low = previous;
    let high = previous;
    const rising = [];

    for (let sample = 1; sample <= samples; sample++) {
        advanceMs(board, 1000 / sampleRate);
        const present = board.nodeVoltage(collector);
        if (previous < 9 && present >= 9) {
            rising.push(sample - 1 + (9 - previous) / (present - previous));
        }
        previous = present;
        low = Math.min(low, present);
        high = Math.max(high, present);
    }

    const hz = rising.length < 3 ? null : sampleRate * (rising.length - 1) / (rising.at(-1) - rising[0]);
    return {hz, swing: high - low};
}

function checkMeissnerAm ({board}) {
    // After the startup check, 1 ms at 100 kHz covers ten carrier cycles.
    const observed = sampleCollector(board, 'npn_9', 100000, 100);
    const {hz, swing} = observed;
    const ok = hz !== null && Math.abs(hz - 10660) <= 300 && swing > 12;
    return {status: ok ? 'pass' : 'fail', checks: [{
        check: 'the collector generates the tank carrier',
        expected: '10.66 ± 0.30 kHz, above 12 V peak to peak', observed, ok
    }]};
}

function checkLcOscillator ({board}) {
    const early = sampleCollector(board, 'npn_6', 20000, 80);
    const late = sampleCollector(board, 'npn_6', 20000, 80);
    const checks = [
        {check: 'the collector oscillates at the tank frequency',
            expected: '1674 ± 25 Hz', observed: late.hz, ok: late.hz !== null && Math.abs(late.hz - 1674) <= 25},
        {check: 'the transistor sustains the LC oscillation',
            expected: 'above 16 V peak to peak in both windows, with less than 10% change',
            observed: {early: early.swing, late: late.swing},
            ok: early.swing > 16 && late.swing > 16 && Math.abs(late.swing - early.swing) < 0.1 * early.swing}
    ];
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

function checkRfRemote (circuit) {
    const {board} = circuit;
    const read = () => current(board, 'led_26');
    // The smoke check has already advanced to 1 ms. Check the same board
    // before, during, and after the physical transmitter key is pressed.
    advanceMs(board, 9);
    const idle = read();
    circuit.setControl('button_4', 1);
    advanceMs(board, 5);
    const held = read();
    circuit.setControl('button_4', 0);
    advanceMs(board, 8);
    const released = read();
    const ok = idle < 0.2 && held > 1.5 && released < 0.2;
    return {status: ok ? 'pass' : 'fail', checks: [{
        check: 'the receiver LED lights only while the transmitter key is held',
        expected: 'under 0.2 mA idle and released, above 1.5 mA held',
        observed: {idle, held, released}, ok
    }]};
}

function checkDawnRadio (circuit) {
    const {board} = circuit;
    circuit.setControl('ldr_13', 0);
    advanceMs(board, 19);
    const dark = {tone: board.buzzerTone('earphone_11'),
        collectorAmps: Math.abs(board.branchCurrent('npn_10', 'collector'))};
    circuit.setControl('ldr_13', 1);
    advanceMs(board, 25);
    const lit = board.buzzerTone('earphone_11');
    circuit.setControl('ldr_13', 0);
    advanceMs(board, 25);
    const after = board.buzzerTone('earphone_11');
    advanceMs(board, 5);
    circuit.setControl('ldr_13', 1);
    const restarted = Array.from({length: 30}, () => {
        advanceLiveMs(circuit, 1);
        return board.buzzerTone('earphone_11');
    });
    const audible = restarted.filter(tone => tone.on);
    const checks = [
        {check: 'the radio is silent in the dark and draws less than 1 µA at the receiver transistor',
            observed: dark, ok: !dark.tone.on && dark.collectorAmps < 1e-6},
        {check: 'light starts the audible 400 Hz station tone',
            observed: lit, ok: lit.on && !lit.noise && Math.abs(lit.hz - 400) <= 8 && lit.amps > 0.0002},
        {check: 'removing the light silences the earphone within 25 ms',
            observed: after, ok: !after.on && after.level === 0},
        {check: 'restoring the light brings back the station without the stale low-frequency reading',
            expected: 'audible startup stays between 250 and 460 Hz without noise and settles within 8 Hz by 30 ms',
            observed: audible.map(({hz, noise}) => ({hz, noise})),
            ok: audible.every(tone => !tone.noise && tone.hz >= 250 && tone.hz <= 460) &&
                restarted.at(-1).on && Math.abs(restarted.at(-1).hz - 400) <= 8}
    ];
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

function checkCommonBase (circuit) {
    const {board} = circuit;
    const emitter = outputNet(board, 'npn_6', 'emitter');
    const collector = outputNet(board, 'npn_6', 'collector');
    const generator = outputNet(board, 'function_gen_13', 'out');
    const read = () => ({
        emitter: board.nodeVoltage(emitter),
        collector: board.nodeVoltage(collector),
        ledMa: current(board, 'led_12')
    });
    // The startup check accounted for the first millisecond.
    advanceMs(board, 399);
    const idle = read();
    let outputCos = 0;
    let outputSin = 0;
    let inputCos = 0;
    let inputSin = 0;
    // Twenty samples per period over five periods isolate the 1 kHz signal.
    for (let sample = 1; sample <= 100; sample++) {
        advanceMs(board, 0.05);
        const angle = 2 * Math.PI * sample / 20;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        outputCos += board.nodeVoltage(collector) * cos;
        outputSin += board.nodeVoltage(collector) * sin;
        inputCos += board.nodeVoltage(generator) * cos;
        inputSin += board.nodeVoltage(generator) * sin;
    }
    const gain = Math.hypot(outputCos, outputSin) / Math.hypot(inputCos, inputSin);
    const phase = Math.atan2(outputSin * inputCos - outputCos * inputSin,
        outputCos * inputCos + outputSin * inputSin) * 180 / Math.PI;
    circuit.setControl('button_8', 1);
    advanceMs(board, 100);
    const held = read();
    const checks = [
        {check: 'the common-base stage amplifies the 1 kHz signal without inversion',
            expected: '8.9 ± 1 gain, within 15 degrees', observed: {gain, phase},
            ok: Math.abs(gain - 8.9) <= 1 && Math.abs(phase) <= 15},
        {check: 'pressing the input button drops both voltages and brightens the LED',
            observed: {idle, held}, ok: idle.emitter - held.emitter > 0.05 &&
                idle.collector - held.collector > 0.4 && held.ledMa > 0.5 && held.ledMa > 3 * idle.ledMa}
    ];
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

function checkHumCounter (circuit) {
    const {board} = circuit;
    const count = () => board.getDeviceState('74hc93_5').count;
    advanceMs(board, 9);
    const initial = count();
    advanceMs(board, 200);
    const ticks = (count() - initial + 16) % 16;
    circuit.setControl('button_6', 1);
    advanceMs(board, 5);
    const reset = count();
    circuit.setControl('button_6', 0);
    circuit.setControl('field_probe_3', 0);
    advanceMs(board, 300);
    const far = count();
    advanceMs(board, 100);
    const farTicks = (count() - far + 16) % 16;
    const checks = [
        {check: 'the nearby mains field clocks the counter at 50 Hz',
            expected: '10 ± 1 ticks in 200 ms', observed: ticks, ok: Math.abs(ticks - 10) <= 1},
        {check: 'the reset button clears the counter', expected: 0, observed: reset, ok: reset === 0},
        {check: 'moving the probe away stops the counter', expected: 0, observed: farTicks, ok: farTicks === 0}
    ];
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

function checkBeats ({board}) {
    const outputA = outputNet(board, 'oscA');
    const outputB = outputNet(board, 'oscB');
    const risesA = [];
    const risesB = [];
    let previousA = board.nodeVoltage(outputA) > 4.5;
    let previousB = board.nodeVoltage(outputB) > 4.5;
    const overlaps = [];
    let mismatches = 0;

    // Follow the two visible blink rates and the yellow LED for 1.2 seconds.
    // Each overlap window is close to one period of oscillator A.
    for (let window = 0; window < 6; window++) {
        let litSamples = 0;
        for (let sample = 1; sample <= 20; sample++) {
            advanceMs(board, 10);
            const a = board.nodeVoltage(outputA) > 4.5;
            const b = board.nodeVoltage(outputB) > 4.5;
            const lit = current(board, 'beat') > 0.25;
            const at = window * 20 + sample;
            if (a && !previousA) risesA.push(at);
            if (b && !previousB) risesB.push(at);
            if (lit) litSamples++;
            if (lit !== (a && b)) mismatches++;
            previousA = a;
            previousB = b;
        }
        overlaps.push(litSamples / 20);
    }

    const rate = rises => rises.length >= 3 ? 100 * (rises.length - 1) / (rises.at(-1) - rises[0]) : null;
    const aHz = rate(risesA);
    const bHz = rate(risesB);
    const shortest = Math.min(...overlaps);
    const longest = Math.max(...overlaps);
    const checks = [
        {check: 'red and green blink at the two oscillator frequencies',
            expected: '5.0 ± 0.1 Hz and 5.5 ± 0.1 Hz', observed: {aHz, bHz},
            ok: aHz !== null && bHz !== null && Math.abs(aHz - 5) <= 0.1 && Math.abs(bHz - 5.5) <= 0.1},
        {check: 'the yellow LED lights when both oscillators are high, with longer and shorter flashes',
            observed: {mismatches, shortest, longest}, ok: mismatches === 0 && shortest < 0.25 && longest > 0.4}
    ];
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

function checkChargePump (circuit) {
    const {board} = circuit;
    const reservoir = outputNet(board, 'cres', 'pos');
    advanceMs(board, 799);
    const idle = {volts: board.nodeVoltage(reservoir), ledMa: current(board, 'led')};
    circuit.setControl('heavy', 1);
    let lowest = idle.volts;
    for (let sample = 0; sample < 80; sample++) {
        advanceMs(board, 5);
        lowest = Math.min(lowest, board.nodeVoltage(reservoir));
    }
    const checks = [
        {check: 'the pump raises the reservoir above its 9 V supply under the LED load',
            expected: '14.4 ± 0.6 V and 2.44 ± 0.25 mA', observed: idle,
            ok: Math.abs(idle.volts - 14.4) <= 0.6 && Math.abs(idle.ledMa - 2.44) <= 0.25},
        {check: 'the heavy-load button brings the reservoir down near the supply voltage',
            expected: '7–9.5 V minimum', observed: lowest, ok: lowest > 7 && lowest < 9.5}
    ];
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

function checkHartley ({board}) {
    advanceMs(board, 9);
    const observed = sampleCollector(board, 'npn_5', 100000, 200);
    const ok = observed.hz !== null && Math.abs(observed.hz - 3896) <= 150 && observed.swing > 16;
    return {status: ok ? 'pass' : 'fail', checks: [{
        check: 'the tapped-coil oscillator sustains a full collector swing',
        expected: '3896 ± 150 Hz and above 16 V peak to peak', observed, ok
    }]};
}

function checkAmDetector (circuit) {
    const {board} = circuit;
    // The smoke phase already advanced 1 ms. Keep the same live clock
    // through the remaining capture, since tiny manual steps hide aliasing.
    const receipt = circuit.advanceToLive(board.getTime() + 11_000_000n, {maxSteps: 128});
    const tone = board.buzzerTone('spk');
    const ok = receipt.completed && tone.on && Math.abs(tone.hz - 500) <= 10;
    return {status: ok ? 'pass' : 'fail', checks: [{
        check: 'the detector plays the recovered 500 Hz tone on the live clock',
        expected: '500 ± 10 Hz after 12 ms',
        observed: {tone, processedTimeNs: receipt.processedTimeNs}, ok
    }]};
}

function checkMorseTouch (circuit) {
    const {board} = circuit;
    const reset = outputNet(board, 'timer_555_3', 'reset');
    const atPitch = tone => tone.on && Math.abs(tone.hz - 679) <= 15;
    const read = (check, sounding, ms) => {
        advanceLiveMs(circuit, ms);
        const observed = {resetVolts: board.nodeVoltage(reset), tone: board.buzzerTone('piezo_8')};
        const {resetVolts, tone} = observed;
        const ok = sounding ? resetVolts > 8 && atPitch(tone) :
            resetVolts < 0.1 && !tone.on;
        return {check, expected: sounding ? 'reset above 8 V and a 679 Hz tone' : 'reset below 0.1 V and silence',
            observed, ok};
    };
    const checks = [read('the 555 is silent before input', false, 1)];
    circuit.setControl('button_10', 1);
    checks.push(read('holding KEY plays the tone', true, 12));
    circuit.setControl('button_10', 0);
    checks.push(read('releasing KEY silences the piezo within 8 ms', false, 8));
    advanceLiveMs(circuit, 22);
    circuit.setControl('button_10', 1);
    const restarted = Array.from({length: 4}, () => {
        advanceLiveMs(circuit, 1);
        return board.buzzerTone('piezo_8');
    });
    checks.push({
        check: 'KEY resumes at the correct pitch after a pause',
        expected: '679 Hz within 4 ms, with every audible sample within 15 Hz',
        observed: restarted,
        ok: restarted.every(tone => !tone.on || atPitch(tone)) && atPitch(restarted.at(-1))
    });
    circuit.setControl('button_10', 0);
    advanceLiveMs(circuit, 8);
    circuit.setControl('button_11', 1);
    checks.push(read('moist touch enables the tone', true, 12));
    circuit.setControl('slide_switch_12', 1);
    checks.push(read('dry touch silences the piezo within 8 ms', false, 8));
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

function advanceLiveMs (circuit, ms) {
    const target = circuit.board.getTime() + BigInt(ms) * 1_000_000n;
    if (!circuit.advanceToLive(target, {maxSteps: 128}).completed) {
        throw new Error(`The ${ms} ms live advance did not complete`);
    }
}

function checkNandPips (circuit) {
    const {board} = circuit;
    const gate = outputNet(board, '74hc132_3', '1y');
    const read = () => ({gateVolts: board.nodeVoltage(gate), tone: board.buzzerTone('piezo_12')});
    const audible = ({tone}) => tone.on && Math.abs(tone.hz - 567) <= 15;
    advanceLiveMs(circuit, 19);
    const pip = read();
    for (let i = 0; i < 100 && board.nodeVoltage(gate) > 2.5; i++) advanceLiveMs(circuit, 8);
    advanceLiveMs(circuit, 8);
    const gap = read();
    circuit.setControl('slide_switch_8', 1);
    advanceLiveMs(circuit, 50);
    const continuous = read();
    const checks = [
        {check: 'the enabled NAND oscillator plays a pip', observed: pip, ok: pip.gateVolts > 4 && audible(pip)},
        {check: 'the pip falls silent within 8 ms of observing the gate low', observed: gap,
            ok: gap.gateVolts < 0.1 && !gap.tone.on},
        {check: 'the continuous setting plays while the slow gate is low', observed: continuous,
            ok: continuous.gateVolts < 0.1 && audible(continuous)}
    ];
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

function checkMeissnerComparatorQuench (circuit) {
    const {board} = circuit;
    const tank = outputNet(board, 'tuning_cap_5', 'b');
    const comparator = outputNet(board, 'lm393_20', '1_out');
    const quantum = 100_000n;
    const advance = () => {
        const receipt = circuit.advanceToLive(board.getTime() + quantum, {maxSteps: 1});
        const failure = board.radioFailure();
        if (failure) throw new Error(failure);
        if (!receipt.completed) throw new Error('The comparator-quench live quantum did not complete');
    };
    const capture = (settle, count) => {
        for (let i = 0; i < settle; i++) advance();
        const tankSamples = [];
        const comparatorSamples = [];
        for (let i = 0; i < count; i++) {
            advance();
            tankSamples.push(Math.max(0, ...board._radio.bandAmplitudes(tank).map(band => band.volts)));
            comparatorSamples.push(board.nodeVoltage(comparator));
        }
        const range = samples => [Math.min(...samples), Math.max(...samples)];
        return {tank: range(tankSamples), comparator: range(comparatorSamples),
            tone: board.buzzerTone('earphone_19')};
    };
    // Startup already advanced 1 ms. The other controls change on the live circuit.
    const bursts = capture(40, 50);
    circuit.setControl('potentiometer_7', 0.3);
    const steady = capture(60, 20);
    circuit.setControl('potentiometer_7', 0.05);
    circuit.setControl('slide_switch_12', 1);
    circuit.setControl('slide_switch_13', 1);
    const reversed = capture(320, 20);
    const checks = [
        {check: 'the comparator interrupts and restarts the carrier', observed: bursts,
            expected: 'quiet gaps, tank above 5 V, a comparator swing below 1 V and above 8 V, and a 1 kHz tone',
            ok: bursts.tank[0] < 0.01 && bursts.tank[1] > 5 && bursts.comparator[0] < 1 &&
                bursts.comparator[1] > 8 && bursts.tone.on && !bursts.tone.noise &&
                Math.abs(bursts.tone.hz - 1000) < 180},
        {check: 'raising the threshold leaves a steady carrier and a quiet earphone', observed: steady,
            expected: 'tank near 8.8 V and comparator above 8 V',
            ok: Math.abs(steady.tank[0] - 8.8) < 0.3 && steady.tank[1] - steady.tank[0] < 0.05 &&
                steady.comparator[0] > 8 && !steady.tone.on},
        {check: 'reversing both feedback switches prevents oscillation', observed: reversed,
            expected: 'tank below 1 mV and earphone silent',
            ok: reversed.tank[1] < 0.001 && !reversed.tone.on}
    ];
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}

function checkMeissnerSquegg (circuit) {
    const capture = (controls, settleMs) => {
        const fresh = circuit.constructor.fromJSON(circuit.toJSON());
        for (const [id, position] of controls) fresh.setControl(id, position);
        fresh.setPower(true);
        const {board} = fresh;
        const tank = outputNet(board, 'tuning_cap_5', 'b');
        const detector = outputNet(board, 'diode_16', 'cathode');
        let failure = null;
        const advance = ns => {
            try {
                const receipt = fresh.advanceToLive(board.getTime() + ns, {maxSteps: 128});
                if (!receipt.completed) throw new Error('The Meissner live advance did not complete');
            } catch (error) {
                if (error.code !== 'SOLVE_FAILED_MEASUREMENT') throw error;
                failure = board.radioFailure() ?? error.message;
            }
            failure ??= board.radioFailure();
        };
        const samples = [];
        for (let i = 0; i < settleMs * 10 && !failure; i++) advance(100_000n);
        for (let i = 0; i < 150 && !failure; i++) {
            advance(20_000n);
            if (failure) break;
            const bands = board._radio?.bandAmplitudes(tank) ?? [];
            samples.push({rf: Math.max(0, ...bands.map(band => band.volts)), detector: board.nodeVoltage(detector)});
        }
        const range = key => samples.length ? [
            Math.min(...samples.map(sample => sample[key])), Math.max(...samples.map(sample => sample[key]))
        ] : null;
        return {rf: range('rf'), detector: range('detector'),
            tone: failure ? null : board.buzzerTone('earphone_19'), failure};
    };

    const steady = capture([], 22);
    const reversed = capture([['slide_switch_12', 1], ['slide_switch_13', 1]], 5);
    const bursts = capture([['slide_switch_20', 0]], 6);
    const checks = [
        {check: 'the small emitter bypass sustains a steady carrier',
            expected: '8.54 ± 0.1 V tank, less than 0.01 V tank variation and 0.05 V detector variation',
            observed: steady, ok: !steady.failure && Math.abs(steady.rf[0] - 8.54) <= 0.1 &&
                steady.rf[1] - steady.rf[0] < 0.01 && steady.detector[1] - steady.detector[0] < 0.05},
        {check: 'reversing the feedback winding prevents oscillation',
            expected: 'less than 1 mV at the tank and a silent earphone', observed: reversed,
            ok: !reversed.failure && reversed.rf[1] < 0.001 && !reversed.tone.on}
    ];
    if (bursts.failure) {
        return {status: checks.every(check => check.ok) ? 'incomplete' : 'fail', checks,
            reason: `The RF solver could not complete the large-bypass mode (${bursts.failure}).`};
    }
    checks.push({check: 'the large emitter bypass creates audible bursts',
        expected: 'tank swing below 0.01 V and above 5 V, detector swing above 0.5 V, tone near 1057 Hz',
        observed: bursts, ok: bursts.rf[0] < 0.01 && bursts.rf[1] > 5 &&
            bursts.detector[1] - bursts.detector[0] > 0.5 && bursts.tone.on &&
            Math.abs(bursts.tone.hz - 1057) <= 106});
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}
