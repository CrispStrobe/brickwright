// SPDX-License-Identifier: BSD-3-Clause
import stage from './code-example-stage.js';
import {codeLanguageRoutes, codeProfileMachines} from './bw-matrix/code-languages.js';

const lessons = [
    {
        id: 'even-numbers', title: {en: 'Print the even numbers up to ten', de: 'Gerade Zahlen bis zehn ausgeben'},
        python: 'for number in range(1, 11):\n    if number % 2 == 0:\n        print(number)',
        javascript: 'for (let number = 1; number <= 10; number++) {\n    if (number % 2 === 0) console.log(number);\n}',
        dos: 'set number to 2\nREPEAT 5:\n  print number\n  change number by 2'
    },
    {
        id: 'running-total', title: {en: 'Show a running total', de: 'Eine laufende Summe anzeigen'},
        python: 'total = 0\nfor number in range(1, 6):\n    total += number\n    print(total)',
        javascript: 'let total = 0;\nfor (let number = 1; number <= 5; number++) {\n    total += number;\n    console.log(total);\n}',
        dos: 'set total to 0\nset number to 1\nREPEAT 5:\n  change total by number\n  print total\n  change number by 1'
    }
];

const consoleExamples = lessons.flatMap(({id, title, python, javascript}) =>
    Object.entries({python, javascript}).map(([language, source]) => ({
        id: `${language}-stage-${id}`, title, source: source + '\n', language, kind: 'stage'
    })));

// These machine selections expose the same host console as the in-app
// selection. The examples exercise portable console code and use no GPIO.
const machineConsoles = ['python', 'javascript'].flatMap(language => {
    const machines = codeProfileMachines.map(({id}) => id).filter(id => id &&
        codeLanguageRoutes(language, id).some(route => route.kind === 'browser' && route.available !== false));
    if (!machines.length) return [];
    return [...stage, ...consoleExamples].filter(example => example.kind === 'stage' && example.language === language)
        .map(example => ({...example, id: `${example.id}-host`, machines}));
});

const dosExamples = lessons.map(({id, title, dos}) => ({
    id: `pseudocode-i8086-${id}`,
    title,
    source: 'DEVICE I8086\n\nWHEN flag clicked:\n' + dos.split('\n').map(line => '  ' + line).join('\n') + '\n',
    language: 'pseudocode',
    machine: 'i8086',
    kind: 'simulator'
}));

export default [...consoleExamples, ...machineConsoles, ...dosExamples];
