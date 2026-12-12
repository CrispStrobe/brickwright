// SPDX-License-Identifier: BSD-3-Clause
// Persist the editable work. Rebuild view windows and translated prompts in
// the new lesson. Playback timers, sounding notes and pending keys are local.
const flag = [-1, 0];
const score = {shape: [96], type: [0, 1154]};
const duration = n => n === 1 || n === 2 || n === 4;
const validScore = (slots, total, cursor, mark) =>
    cursor <= total && mark < total && slots.every((value, index) => {
        if (index >= total) return value === 0;
        // Low nibble 0 is a rest, 1..13 a note. The extended keyboard
        // reaches one semitone above the last high C.
        const note = value & 15, octave = (value >> 4) & 15;
        return duration(value >> 8) && note <= 13 &&
            ((octave >= 3 && octave <= 7) || (octave === 8 && note === 2));
    });

// Set the tour default before restoring the learner's chosen keyboard.
// Using an assignment keeps a same-line restore outside any conditional.
const layout = 'pianoWide%=(Z%=&454C53 AND T%=3)';
const piano = {
    after: layout,
    // BBC BASIC reports an unknown variable when the learner has never
    // edited a score or entered the ear exercise.
    adapt: text => text.replace('IF Z%=&454C53 AND T%=3 pianoWide%=TRUE', layout)
        .replace('pianoSaved%=FALSE', 'pianoSaved%=FALSE:pianoOldTotal%=0:pianoOldCursor%=0:' +
            'pianoOldMark%=-1:pianoTry%=0:pianoMiss%=0:pianoHints%=0'),
    fields: {
        'pianoScore%': score, 'pianoTotal%': [0, 96], 'pianoCursor%': [0, 96], 'pianoMark%': [-1, 95],
        'pianoDropped%': [0, 95], 'pianoSaved%': flag, 'pianoBackup%': score, 'pianoOldTotal%': [0, 96],
        'pianoOldCursor%': [0, 96], 'pianoOldMark%': [-1, 95],
        'pianoLength%': [1, 4], 'pianoTempo%': [40, 240], 'pianoOctave%': [3, 7],
        'pianoInsert%': flag, 'pianoWide%': flag, 'pianoPrint%': flag, 'pianoBlind%': flag,
        'pianoTry%': [0, 96], 'pianoMiss%': [0, 0x7fffffff], 'pianoHints%': [0, 0x7fffffff]
    },
    clean (data) {
        // Clear stale slots after a deletion. The backup is still needed
        // for the 5 key, even when the current score has been erased.
        data['pianoScore%'].fill(0, data['pianoTotal%']);
        data['pianoBackup%'].fill(0, data['pianoOldTotal%']);
        if (!data['pianoBlind%']) {
            data['pianoTry%'] = 0;
            data['pianoMiss%'] = 0;
            data['pianoHints%'] = 0;
        }
    },
    valid (data) {
        const total = data['pianoTotal%'], cursor = data['pianoCursor%'], mark = data['pianoMark%'];
        if (!validScore(data['pianoScore%'], total, cursor, mark) ||
            !validScore(data['pianoBackup%'], data['pianoOldTotal%'], data['pianoOldCursor%'], data['pianoOldMark%']) ||
            data['pianoDropped%'] >= Math.max(1, total) || (!data['pianoSaved%'] && data['pianoOldTotal%']) ||
            !duration(data['pianoLength%']) || data['pianoTempo%'] % 10 ||
            (data['pianoWide%'] && data['pianoOctave%'] < 4)) return false;
        if (!data['pianoBlind%']) return !data['pianoTry%'] && !data['pianoMiss%'] && !data['pianoHints%'];
        // PROCpianoRange can run backwards from a mark to the cursor.
        const a = mark >= 0 ? mark : (cursor === total ? 0 : cursor);
        const b = mark < 0 || cursor === total ? total - 1 : cursor;
        return data['pianoTry%'] >= Math.min(a, b) && data['pianoTry%'] <= Math.max(a, b) + 1 &&
            data['pianoTry%'] <= total;
    },
    restored: 'PROCpianoWindow(pianoCursor%):PROCpianoRange:pianoReply$=FNtr$("Play the phrase back.","Spiele die Melodie nach.")'
};

// The two digits alone are insufficient. Each press also randomises the
// phase, size and colours. Repaint the restored recipe at its saved step.
// A single fixed-point word moves some of the preset's endpoints across
// integer pixel boundaries. Split the phase into a rounded high word and a
// signed binary remainder so a redraw uses the same angle as the original.
const phaseScale = 2 ** 28, fineScale = 2 ** 30;
const splitPhase = name => name + 'Tail%=INT((' + name + '*' + phaseScale + '-INT(' +
    name + '*' + phaseScale + '+0.5))*' + fineScale + '+0.5)';
const joinPhase = name => name + '+=' + name + 'Tail%/' + fineScale + '/' + phaseScale;
const recipe = prefix => ({
    [prefix + 'Family%']: [0, 8], [prefix + 'Turn%']: [0, 268], [prefix + 'Ripple%']: [0, 30],
    [prefix + 'Palette%']: [0, 4], [prefix + 'Mirror%']: flag, [prefix + 'Pair$']: 2,
    [prefix + 'Groups%']: [0, 160], [prefix + 'Phase']: [0, 2 * Math.PI, phaseScale],
    [prefix + 'PhaseTail%']: [-fineScale / 2, fineScale / 2], [prefix + 'Outer']: [0, 336]
});

const validRecipe = (data, prefix) => {
    const phase = data[prefix + 'Phase'] + data[prefix + 'PhaseTail%'] / fineScale / phaseScale;
    return phase >= 0 && phase <= 2 * Math.PI && data[prefix + 'Family%'] > 0 && data[prefix + 'Turn%'] > 0 &&
        data[prefix + 'Ripple%'] > 0 && data[prefix + 'Palette%'] > 0 && data[prefix + 'Outer'] >= 281 &&
        (data[prefix + 'Pair$'] === '' || (data[prefix + 'Family%'] === 4 && /^\d{2}$/.test(data[prefix + 'Pair$'])));
};

const patterns = {
    after: 'PROCpatternInit',
    adapt: text => text.replace('patternSaved%=FALSE', 'patternSaved%=FALSE:' +
        Object.keys(recipe('saved')).map(key => key + (key.endsWith('$') ? '=""' : '=0')).join(':'))
        .replace('\nON\nENDPROC', '\nON:' + splitPhase('patternPhase') + ':' + splitPhase('savedPhase') + '\nENDPROC'),
    fields: {
        ...recipe('pattern'), ...recipe('saved'), 'patternSaved%': flag, 'patternPaused%': flag,
        'patternGuide%': flag, 'patternFull%': flag, 'patternDigit$': 1
    },
    valid: data => validRecipe(data, 'pattern') && /^\d?$/.test(data['patternDigit$']) &&
        (data['patternSaved%'] ? validRecipe(data, 'saved') : Object.keys(recipe('saved')).every(k => !data[k])),
    restored: joinPhase('patternPhase') + ':' + joinPhase('savedPhase') + ':patternBatches%=(patternGroups%+15) DIV 16'
};

// The practice book has its own reset command. Keep the layout and plan
// across that reset. Do not retain a custom drill line or a draft plan.
const keyboard = {
    after: 'stage%=1:exercise%=0:quit%=FALSE:menu%=TRUE:retry%=FALSE',
    fields: {'learn%': {shape: [582], type: [0, 99999999]}},
    valid (data) {
        const book = data['learn%'];
        if (book[6] > 9 || book[7] > 2 || book[435] > 1) return false;
        for (let j = 8; j <= 324; j += 4) {
            if (book[j + 2] > 6000 || book[j + 3] > 12) return false;
        }
        // This edition uses practice day one. There are no calendar due
        // dates or earlier days. Never let a project advance its clock.
        if (book.slice(328, 408).some(Boolean) || book.slice(440, 575).some(Boolean)) return false;
        for (let i = 575; i <= 580; i++) {
            if (book[i] < 1 || book[i] > 60 || (i > 575 && book[i] < book[i - 1])) return false;
        }
        return book[581] >= 1 && book[581] <= 20;
    }
};

export default {piano, patterns, keyboard};
