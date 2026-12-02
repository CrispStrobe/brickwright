// SPDX-License-Identifier: BSD-3-Clause

const lessons = [
    {
        id: 'even-numbers', title: {en: 'Print the even numbers up to ten', de: 'Gerade Zahlen bis zehn ausgeben'},
        python: 'for number in range(1, 11):\n    if number % 2 == 0:\n        print(number)',
        javascript: 'for (let number = 1; number <= 10; number++) {\n    if (number % 2 === 0) console.log(number);\n}'
    },
    {
        id: 'running-total', title: {en: 'Show a running total', de: 'Eine laufende Summe anzeigen'},
        python: 'total = 0\nfor number in range(1, 6):\n    total += number\n    print(total)',
        javascript: 'let total = 0;\nfor (let number = 1; number <= 5; number++) {\n    total += number;\n    console.log(total);\n}'
    }
];

export default lessons.flatMap(({id, title, ...text}) => Object.entries(text).map(([language, source]) => ({
    id: `${language}-stage-${id}`, title, source: source + '\n', language, kind: 'stage'
})));
