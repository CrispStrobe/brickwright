import {machinePseudocodeProfileFor} from './machine-pseudocode.js';

const z80 = [
    ['first-led', 'Light the first LED', ['turn on led0']],
    ['two-leds', 'Light two neighboring LEDs', ['turn on led0', 'turn on led1']],
    ['separate-leds', 'Light two separated LEDs', ['turn on led0', 'turn on led3']],
    ['all-off', 'Turn two LEDs off in order', [
        'turn on led0', 'turn on led1', 'wait 0.02 seconds', 'turn off led1', 'wait 0.02 seconds', 'turn off led0'
    ]],
    ['pulse', 'Send a single LED pulse', ['turn on led2', 'wait 0.05 seconds', 'turn off led2']],
    ['blink-three', 'Blink three times', [
        'REPEAT 3:', '  turn on led0', '  wait 0.02 seconds', '  turn off led0', '  wait 0.02 seconds'
    ]],
    ['alternate', 'Alternate two LEDs', [
        'REPEAT 2:', '  turn on led1', '  wait 0.02 seconds', '  turn off led1',
        '  turn on led2', '  wait 0.02 seconds', '  turn off led2'
    ]],
    ['walk', 'Walk a light across four LEDs', [
        'turn on led0', 'wait 0.02 seconds', 'turn off led0', 'turn on led1',
        'wait 0.02 seconds', 'turn off led1', 'turn on led2', 'wait 0.02 seconds', 'turn off led2', 'turn on led3'
    ]],
    ['threshold', 'Select an LED by threshold', [
        'set level to 3', 'IF level > 2 THEN:', '  turn on led2', 'ELSE:', '  turn on led0'
    ]],
    ['until-zero', 'Signal when a countdown reaches zero', [
        'set count to 3', 'REPEAT UNTIL count = 0:', '  change count by -1', 'turn on led3'
    ]],
    ['toggle', 'Toggle a latch bit twice', [
        'toggle led1', 'wait 0.02 seconds', 'toggle led1'
    ]],
    ['nested', 'Run a nested LED sequence', [
        'REPEAT 2:', '  REPEAT 2:', '    turn on led0', '    wait 0.02 seconds',
        '    turn off led0', '    wait 0.02 seconds', '  turn on led3', '  wait 0.02 seconds', '  turn off led3'
    ]]
];

const riscv = [
    ['greeting', 'Say hello on RISC-V', ['print "Hello from RISC-V!"']],
    ['multiple', 'Print two separate messages', ['print "First line"', 'print "Second line"']],
    ['variable', 'Print a value from a variable', ['set score to 7', 'print score']],
    ['change', 'Update a running total', ['set total to 12', 'change total by -5', 'print total']],
    ['sum', 'Add two values', ['set left to 15', 'set right to 27', 'print (left + right)']],
    ['multiply', 'Calculate a rectangle area', ['set width to 6', 'set height to 7', 'print (width * height)']],
    ['choice', 'Print the result of a comparison', [
        'set level to 2', 'IF level < 3 THEN:', '  print "Low"', 'ELSE:', '  print "High"'
    ]],
    ['repeat', 'Print a message three times', ['REPEAT 3:', '  print "Again"']],
    ['until', 'Count down to zero', [
        'set count to 3', 'REPEAT UNTIL count = 0:', '  print count', '  change count by -1', 'print "Go!"'
    ]],
    ['nested', 'Count pairs in nested loops', [
        'set total to 0', 'REPEAT 2:', '  REPEAT 3:', '    change total by 1', 'print total'
    ]],
    ['signed', 'Print a negative difference', ['set difference to (2 - 5)', 'print difference']],
    ['stop', 'Stop a program after a message', ['print "Done"', 'stop all', 'print "Unreachable"']]
];

const createExamples = (machine, lessons, circuitId) => {
    const profile = machinePseudocodeProfileFor(machine);
    return lessons.map(([id, title, lines]) => {
        const usedLeds = new Set(lines.join('\n').match(/\bled[0-3]\b/g));
        const declarations = [...usedLeds].sort().map(name => 'PIN ' + name + ' = OUT' + name.at(-1) + ' OUTPUT');
        const prefix = machine === 'z80' ? ['DEVICE Z80', 'CLOCK 7372800', ...declarations] : ['DEVICE RISCV32'];
        return {
            id: 'pseudocode-' + machine + '-' + id,
            title, machine, language: 'pseudocode', kind: circuitId ? 'circuit' : 'simulator',
            routes: [profile.id], runProfile: profile.id, ...(circuitId && {circuitId}),
            source: [...prefix, '', 'WHEN flag clicked:', ...lines.map(line => '  ' + line), ''].join('\n')
        };
    });
};

export default [...createExamples('z80', z80, 'z80-pd-bench'), ...createExamples('riscv32', riscv)];
