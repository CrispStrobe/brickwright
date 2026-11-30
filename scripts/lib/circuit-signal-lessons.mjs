function netOf (board, part, terminal) {
    const net = board.getNets().find(item =>
        item.terminals.some(end => end.part === part && end.terminal === terminal));
    if (!net) throw new Error(`Missing net for ${part}.${terminal}`);
    return net.id;
}

const voltage = (board, part, terminal) => board.nodeVoltage(netOf(board, part, terminal));
const voltsAcross = (board, part) => voltage(board, part, 'a') - voltage(board, part, 'b');
function advance (board, ms) {
    board.advanceTo(board.getTime() + BigInt(Math.round(ms * 1e6)));
    const {failure} = board.transientAnalysisStatus();
    if (failure) throw new Error(`Transient analysis failed: ${failure.reason}`);
}
const near = (check, expected, observed, tolerance) => ({
    check, expected, observed, tolerance,
    ok: Number.isFinite(observed) && Math.abs(observed - expected) <= tolerance
});

const sample = (board, count, ms, read) => Array.from({length: count}, () => {
    advance(board, ms);
    return read();
});
const amplitude = (samples, cycles = 1) => {
    let cosine = 0;
    let sine = 0;
    for (const [index, value] of samples.entries()) {
        const phase = 2 * Math.PI * cycles * index / samples.length;
        cosine += value * Math.cos(phase);
        sine += value * Math.sin(phase);
    }
    return 2 * Math.hypot(cosine, sine) / samples.length;
};

const lessons = {
    '43-rc-timing': (circuit, board) => {
        // Time is already 1 ms after the startup check.
        advance(board, 999);
        const charged = voltsAcross(board, 'c1');
        circuit.setControl('sw_discharge', 1);
        advance(board, 400);
        const discharged = voltsAcross(board, 'c1');
        circuit.setControl('sw_discharge', 0);
        advance(board, 1000);
        return [
            near('capacitor reaches 63% of the supply after one time constant', 3.16, charged, 0.06),
            near('the discharge switch drains the capacitor', 0.49, discharged, 0.12),
            near('opening the discharge switch charges it again', 3.34, voltsAcross(board, 'c1'), 0.12)
        ];
    },
    '49-function-generator-sine': (circuit, board) => {
        const read = () => voltsAcross(board, 'r1');
        const [peak, midpoint, valley, nextMidpoint, nextPeak] = sample(board, 5, 0.25, read);
        return [
            near('positive peak at one quarter of the 1 kHz period', 5, peak, 0.04),
            near('falling midpoint has the 2.5 V offset', 2.5, midpoint, 0.04),
            near('negative peak at three quarters of the period', 0, valley, 0.04),
            near('rising midpoint has the 2.5 V offset', 2.5, nextMidpoint, 0.04),
            near('positive peak repeats one period later', 5, nextPeak, 0.04)
        ];
    },
    '50-rc-scope': (circuit, board) => {
        advance(board, 80);
        const trace = sample(board, 80, 0.125, () => [
            voltage(board, 'fg1', 'pos'), voltsAcross(board, 'c1')
        ]);
        const [input, output] = [0, 1].map(channel => amplitude(trace.map(row => row[channel])));
        const edited = circuit.toJSON();
        Object.assign(edited.parts.find(part => part.id === 'fg1').params, {wave: 'triangle', freq: 20000, amplitude: 3, offset: 0});
        edited.parts.find(part => part.id === 'r1').params.ohms = 1000;
        edited.parts.find(part => part.id === 'c1').params.farads = 1e-9;
        const triangle = circuit.constructor.fromJSON(edited);
        triangle.setPower(true);
        triangle.board.initializeTransientFromOperatingPoint();
        // The 1 µs filter lags the 0.24 V/µs falling ramp at each −3 V valley.
        const receipt = triangle.advanceToLive(100_000n, {maxSteps: 1});
        if (!receipt.completed) throw new Error('Fast triangle did not complete its live quantum');
        return [
            near('100 Hz sine at the filter input, peak to peak', 5, 2 * input, 0.05),
            near('the RC low-pass attenuates 100 Hz', 0.157, output / input, 0.012),
            near('the RC filter retains the 20 kHz triangle ramp at the valley (V)',
                -2.76, voltsAcross(triangle.board, 'c1'), 0.01)
        ];
    },
    'pc26-motor-clamp': (circuit, board) => {
        circuit.setControl('sw1', 1);
        advance(board, 10);
        const driven = voltage(board, 'sw1', 'b');
        circuit.setControl('sw1', 0);
        advance(board, 0.001);
        const clamped = voltage(board, 'sw1', 'b');
        const flyback = Math.abs(board.branchCurrent('d1', 'anode'));
        const winding = Math.abs(board.branchCurrent('l1', 'a'));
        advance(board, 3);
        return [
            near('closed switch supplies the motor winding', 9, driven, 0.05),
            near('flyback diode clamps the switched node (V)', -1.37, clamped, 0.2),
            near('winding current continues through the flyback diode (A)', winding, flyback, 0.01),
            near('winding current decays after switch-off (A)', 0, Math.abs(board.branchCurrent('l1', 'a')), 0.04)
        ];
    },
    'pc29-capacitor-discharge': (circuit, board) => {
        circuit.setControl('charge', 1);
        advance(board, 2900);
        const charged = voltsAcross(board, 'cap');
        circuit.setControl('charge', 0);
        circuit.setControl('discharge', 1);
        advance(board, 100);
        const lit = Math.abs(board.branchCurrent('led', 'anode')) * 1000;
        advance(board, 4000);
        return [
            near('the charge switch fills the capacitor', 4.72, charged, 0.1),
            near('stored charge powers the LED with the supply disconnected', 2.71, lit, 0.2),
            near('the capacitor discharge gradually dims the LED', 0.09,
                Math.abs(board.branchCurrent('led', 'anode')) * 1000, 0.04)
        ];
    },
    'pc50-two-stage-rc': (circuit, board) => {
        const output = netOf(board, 'load', 'a');
        const points = board.runAc({
            sourceId: 'src',
            analysisProfile: 'source-analysis-v1',
            frequencies: [15.9155, 159.155, 1591.55],
            probes: [output]
        });
        // H(s) = 1 / (1.02 + 3.01 sτ + (sτ)²) for two equal RC stages
        // and a load resistance equal to 100 times the stage resistance.
        return points.flatMap(({hz, results}) => {
            const omegaTau = 2 * Math.PI * hz * 0.001;
            const real = 1.02 - omegaTau ** 2;
            const imag = 3.01 * omegaTau;
            const expectedDb = -20 * Math.log10(Math.hypot(real, imag));
            const expectedPhase = -Math.atan2(imag, real) * 180 / Math.PI;
            const {mag, phaseDeg} = results.get(output);
            return [
                near(`two-stage attenuation at ${hz} Hz (dB)`, expectedDb,
                    20 * Math.log10(mag), 0.3),
                near(`two-stage lag at ${hz} Hz (degrees)`, expectedPhase, phaseDeg, 2)
            ];
        });
    },
    'pc52-inductor-filter': (circuit, board) => {
        circuit.setPartParam('src', 'volts', 0);
        advance(board, 1500);
        circuit.setPartParam('src', 'volts', 5);
        advance(board, 0.05);
        const early = voltsAcross(board, 'load');
        advance(board, 1500);
        return [
            near('the inductor prevents an immediate rise at the filter output', 0, early, 0.08),
            near('the load reaches its DC divider voltage', 4.55, voltsAcross(board, 'load'), 0.1)
        ];
    },
    'pc89-rl-step': (circuit, board) => {
        circuit.setPartParam('src', 'volts', 0);
        advance(board, 1);
        circuit.setPartParam('src', 'volts', 5);
        return [0.025, 0.025, 0.05, 0.4].map((delta, i) => {
            const t = [25, 50, 100, 500][i];
            advance(board, delta);
            return near(`RL step current at ${t} µs (mA)`, 50 * (1 - Math.exp(-t / 100)),
                Math.abs(board.branchCurrent('r', 'a')) * 1000, 0.6);
        });
    }
};

export async function checkSignalLesson (bench, circuit, examples, startProgram) {
    const {board} = circuit;
    let checks;
    if (bench.id === '06-active-low-high') {
        let vm;
        try {
            const runtime = await startProgram(bench, circuit, examples, value => { vm = value; });
            let elapsed = 0;
            vm.runtime.updateCurrentMSecs = () => { vm.runtime.currentMSecs = elapsed; };
            vm.runtime.updateCurrentMSecs();
            vm.runtime.ioDevices.clock.resetProjectTimer();
            const observed = [];
            for (const until of [200, 700, 1200]) {
                while (elapsed < until) {
                    elapsed += 20;
                    await runtime.stepFrames(vm, 1, 20);
                    advance(board, 20);
                }
                observed.push({
                    leds: ['led_low', 'led_high'].map(id => board.ledBrightness(id) > 0.002),
                    pins: ['P1.0', 'P1.1'].map(pin => voltage(board, 'mcu1', pin) > 1)
                });
            }
            const on = {leds: [true, true], pins: [false, true]};
            const off = {leds: [false, false], pins: [true, false]};
            const expected = [on, off, on];
            checks = [{check: 'both physical LEDs blink together despite opposite polarity',
                expected, observed, ok: JSON.stringify(expected) === JSON.stringify(observed)}];
        } finally {
            vm?.quit();
        }
    } else {
        const lesson = lessons[bench.id];
        if (!lesson) return null;
        checks = lesson(circuit, board);
    }
    return {status: checks.every(check => check.ok) ? 'pass' : 'fail', checks};
}
