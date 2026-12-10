// SPDX-License-Identifier: BSD-3-Clause
// Layouts shared by the packager and the live interpreter. A scalar takes
// one CALL parameter, a fixed array takes its first and last element.
// BBCZ80 accepts up to fourteen parameters. Groups form one checkpoint.
export const RECORD_SERVICE = 245;
export const learns = Object.freeze({keyboard: 582, greeter: 8, rivergame: 8});

function page (stem) {
    return ['Lines%', 'HistoryCount%', 'X', 'Y', 'Angle', 'Pen%', 'Colour%', 'Mark%',
        'From%(511)', 'To%(511)', 'History(31,3)'].map(name => stem + name);
}

const layouts = {
    sketch: [['sketchCount%', 'sketchStored%', 'sketchCleared%', 'sketchX%', 'sketchY%', 'sketchPen%',
        'sketchColour%', 'sketchMirror%', 'sketchBrush%', 'sketchStep%', 'sketchLines%(511,7)']],
    piano: [['pianoTotal%', 'pianoTempo%', 'pianoWide%', 'pianoOctave%', 'pianoLength%', 'pianoScore%(95)']],
    gomoku: [['completed%', 'results%(3)', 'solved%(6)']],
    turtle: [page('turtle'), page('other'), ['turtleGrid%', 'turtleTarget%']],
    greeter: [
        ['greeterCount%', 'style%(7)', 'visits%(7)', 'reply%(31)', 'ifMood%(23)', 'ifVisit%(23)', 'ifVoice%(23)'],
        ['visitor$(7)', 'phrase$(7)', 'custom$(31)', 'say$(23)']
    ]
};

export function field (name) {
    const key = name.split('(')[0];
    const type = key.endsWith('%') ? 4 : key.endsWith('$') ? 129 : 5;
    const args = key === name ? [name] : [name.replace(/\d+/g, '0'), name];
    const length = (name.match(/\d+/g) || []).reduce((n, bound) => n * (Number(bound) + 1), 1);
    return {key, type, args, length};
}

export const projects = Object.fromEntries(Object.entries(layouts).map(([id, groups]) =>
    [id, groups.map(group => group.map(field))]));
export const recordsActivity = id => id === 'intro' || Object.hasOwn(learns, id) || Object.hasOwn(projects, id);
