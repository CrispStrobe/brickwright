// SPDX-License-Identifier: BSD-3-Clause
// Physical source lines are resolved in the current draft, never in a
// saved copy. Each tour starts the same program as Play live.
export const comparisons = {
    dodgems: {
        notes: 'Driver', title: 'Trace steering', input: 'CW', call: 'CALL driver%', result: 'IF driveDiff%=0 THEN',
        ready: 'Choose Play live and press C to record a route, or Trace steering to follow the first turn.',
        basic: 'driveCell%', tick: 'driveTick%', active: 'driveActive%', address: 0x74,
        edit: 'EOR #&00', label: ['Driver · Tick', 'Fahrt · Takt'],
        format: n => n + ' · (' + (n % 19) + ', ' + Math.floor(n / 19) + ')'
    },
    biorhythms: {
        notes: 'Wave', title: 'Trace plot', input: '\nFN', call: 'CALL wavePlot%', result: 'waveError%=ABS(waveBasic%-waveCpu%)',
        ready: 'Choose Play live, press Return and F for the plot, or Trace plot to inspect the first point.',
        basic: 'waveBasic%', tick: 'wavePoint%', active: 'waveActive%', address: 0x74,
        edit: 'ADC #128', label: ['Plot · Point', 'Kurve · Punkt'],
        format: n => n + ' px'
    },
    marslander: {
        notes: 'Flight', title: 'Trace descent', input: 'FN', call: 'CALL flight%', result: 'IF labDiff%=0 THEN',
        ready: 'Choose Play live, press F, then 1 or 2. Or use Trace descent to stop at the first CALL.',
        basic: 'labDown%', tick: 'labTick%', active: 'labActive%', address: 0x74, word: true,
        edit: 'ADC #12', label: ['Descent · Tick', 'Anflug · Takt'], format: speed
    },
    terrain: {
        notes: 'Flight', title: 'Trace terrain', input: 'FTAAB', call: 'CALL terrain%', result: 'IF slopeDiff%=0 THEN',
        basic: 'slopeVx%', tick: 'slopeTick%', active: 'slopeActive%', address: 0x80, word: true,
        edit: 'ADC #&00', label: ['Drift · Tick', 'Drift · Takt'], format: speed
    }
};

function speed(n, de) {
    return n + ' · ' + (n / 25).toFixed(2).replace('.', de ? ',' : '.') + ' m/s';
}
