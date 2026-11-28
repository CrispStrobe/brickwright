/**
 * Is an example a self-contained board or machine rather than one missing a circuit?
 *
 * Some examples legitimately ship no circuit file: a micro:bit or a SPIKE hub
 * IS the board, so there is nothing to place beside it. `test/declared-pins-
 * wired.test.mjs` has always known this — it asserts the equivalence "no
 * circuit if and only if device-only" and computes device-ness from three
 * fields. CARDIAC programs without an external adapter circuit likewise run
 * on their own machine, using its input and output strips.
 *
 * The Circuit tab did not know it. `circuit-tab.jsx`'s loadExample tested only
 * `ex.files.circuit` and, finding none, told the learner:
 *
 *     "mb05-lesson" lists no circuit file, so there is nothing to place on the
 *     board.
 *
 * That reads as a fault report for a state that is correct by design, and a
 * lesson sends learners straight into it. The two sides did not disagree about
 * the definition — the surface had no definition at all, which is why the flag
 * on the entry was never the fix.
 *
 * One predicate, imported by both, so they cannot drift apart. Note that
 * `mb05-lesson` carries no `deviceOnly` field of its own and qualifies through
 * `authored`; setting the flag explicitly would change nothing here and would
 * only help a human reading the index.
 */

import {makeT} from './bw-i18n.js';

const TEXT = {
    en: {
        unnamed: 'that example',
        spike: 'SPIKE hub',
        cardiac: '"{id}" runs on the CARDIAC machine with its input and output strips, ' +
            'so there is no external circuit to place. Open the CARDIAC workspace to run it.',
        device: '"{id}" runs on the {device} itself — the device is the whole board, ' +
            'so there is no circuit to place. Open it from the Code tab and run it there.',
        missing: '"{id}" lists no circuit file, so there is nothing to place on the board.'
    },
    de: {
        unnamed: 'dieses Beispiel',
        spike: 'SPIKE Hub',
        cardiac: '"{id}" läuft auf der CARDIAC-Maschine mit Eingabe- und Ausgabestreifen. ' +
            'Daher gibt es keine externe Schaltung zu platzieren. Öffne den CARDIAC-Arbeitsbereich, um das Programm auszuführen.',
        device: '"{id}" läuft direkt auf dem {device}; das Gerät ist die ganze Platine. ' +
            'Daher gibt es keine Schaltung zu platzieren. Öffne das Beispiel im Code-Tab und führe es dort aus.',
        missing: '"{id}" enthält keine Schaltungsdatei. Daher gibt es nichts auf der Platine zu platzieren.'
    }
};
const message = makeT(TEXT);

/**
 * @param {object} example an entry from examples/index.json
 * @returns {boolean} true when the example needs no external circuit
 */
export const isDeviceOnlyExample = example =>
    Boolean(example) && (
        example.deviceOnly === true ||
        example.authored === 'microbit' ||
        example.authored === 'spike' ||
        (example.target === 'cardiac' && typeof example.files?.cardiac === 'string' &&
            example.files.cardiac.length > 0 && !example.files.circuit)
    );

/**
 * What to tell someone who opened an example that ships no circuit.
 * @param {object} example an entry from examples/index.json
 * @param {string} locale the editor locale, including regional tags
 * @returns {{deviceOnly: boolean, message: string}} the explanation, or the fault
 */
export const noCircuitMessage = (example, locale = 'en') => {
    const id = (example && example.id) || message(locale, 'unnamed');
    if (isDeviceOnlyExample(example)) {
        if (example.target === 'cardiac') return {
            deviceOnly: true,
            message: message(locale, 'cardiac', {id})
        };
        const device = example.authored === 'spike' ? message(locale, 'spike') : 'micro:bit';
        return {
            deviceOnly: true,
            message: message(locale, 'device', {id, device})
        };
    }
    return {
        deviceOnly: false,
        message: message(locale, 'missing', {id})
    };
};
