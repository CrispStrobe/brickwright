// SPDX-License-Identifier: BSD-3-Clause
import {RETRO_PROFILES} from './retro-chips.js';

export const retroBasicLessons = [
    ['first-message', 'Write a first message', 'Eine erste Nachricht ausgeben', ['PRINT "OUT=HELLO"'], ['HELLO']],
    ['rectangle', 'Calculate a rectangle area', 'Rechteckfläche berechnen',
        ['W=6', 'H=7', 'PRINT "OUT=";W*H'], ['42']],
    ['count', 'Count from one to five', 'Von eins bis fünf zählen',
        ['FOR I=1 TO 5', 'PRINT "OUT=";I', 'NEXT I'], ['1', '2', '3', '4', '5']],
    ['countdown', 'Count down in steps of two', 'In Zweierschritten herunterzählen',
        ['FOR I=6 TO 0 STEP -2', 'PRINT "OUT=";I', 'NEXT I'], ['6', '4', '2', '0']],
    ['sum', 'Sum five readings', 'Fünf Messwerte addieren',
        ['S=0', 'FOR I=1 TO 5', 'S=S+I', 'NEXT I', 'PRINT "OUT=";S'], ['15']],
    ['squares', 'Print three squares', 'Drei Quadratzahlen ausgeben',
        ['FOR I=1 TO 3', 'PRINT "OUT=";I*I', 'NEXT I'], ['1', '4', '9']],
    ['doubling', 'Double a value three times', 'Einen Wert dreimal verdoppeln',
        ['V=3', 'FOR I=1 TO 3', 'V=2*V', 'NEXT I', 'PRINT "OUT=";V'], ['24']],
    ['average', 'Average four readings', 'Vier Messwerte mitteln',
        ['S=16+20+24+28', 'PRINT "OUT=";S/4'], ['22']],
    ['exchange', 'Swap two variables', 'Zwei Variablen vertauschen',
        ['A=12', 'B=27', 'T=A', 'A=B', 'B=T', 'PRINT "OUT=";A', 'PRINT "OUT=";B'], ['27', '12']],
    ['conversion', 'Convert two minutes to seconds', 'Zwei Minuten in Sekunden umrechnen',
        ['M=2', 'PRINT "OUT=";M*60'], ['120']],
    ['difference', 'Compare two temperatures', 'Zwei Temperaturen vergleichen',
        ['A=18', 'B=25', 'PRINT "OUT=";B-A'], ['7']],
    ['cube', 'Find the volume of a cube', 'Würfelvolumen berechnen',
        ['S=4', 'PRINT "OUT=";S*S*S'], ['64']]
].map(([id, en, de, lines, expected]) => ({
    id, title: {en, de}, source: lines.map((line, index) => `${(index + 1) * 10} ${line}`).join('\n') + '\n',
    expected
}));

export default Object.entries(RETRO_PROFILES).flatMap(([profile, {machine}]) =>
    retroBasicLessons.map(({id, title, source}) => ({
        id: `basic-${profile}-${id}`, title, source, machine, language: 'basic', profile,
        kind: 'simulator', routes: [profile]
    })));
