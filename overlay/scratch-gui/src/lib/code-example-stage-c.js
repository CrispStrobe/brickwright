// SPDX-License-Identifier: BSD-3-Clause

const lessons = [
    ['hello', 'Say hello from C', 'In C Hallo sagen', 'Hello, Scratch!', 'scratch_say(bw_str("Hello, Scratch!"));'],
    ['area', 'Calculate the area on stage', 'Die Fläche auf der Bühne berechnen', '42',
        'scratch_say(bw_num(7 * 6));'],
    ['perimeter', 'Calculate the perimeter on stage', 'Den Umfang auf der Bühne berechnen', '26',
        'scratch_say(bw_num(2 * (7 + 6)));'],
    ['remainder', 'Find the remainder on stage', 'Den Rest auf der Bühne berechnen', '2',
        'scratch_say(bw_mod(bw_num(17), bw_num(5)));'],
    ['power', 'Calculate a power on stage', 'Eine Potenz auf der Bühne berechnen', '81',
        'scratch_say(pow(bw_num(3), bw_num(4)));'],
    ['length', 'Count the letters on stage', 'Die Buchstaben auf der Bühne zählen', '11',
        'scratch_say(bw_length(bw_str("Brickwright")));'],
    ['join', 'Join two strings on stage', 'Zwei Texte auf der Bühne verbinden', 'ready to build',
        'scratch_say(bw_join(bw_str("ready"), bw_str(" to build")));'],
    ['letter', 'Read a letter on stage', 'Einen Buchstaben auf der Bühne lesen', 'i',
        'scratch_say(bw_letter(bw_str("Brickwright"), bw_num(3)));'],
    ['round', 'Round a decimal on stage', 'Eine Dezimalzahl auf der Bühne runden', '8',
        'scratch_say(round(bw_num(7.6)));'],
    ['maximum', 'Find the larger reading on stage', 'Den größeren Messwert auf der Bühne finden', '26',
        'scratch_say(fmax(bw_num(26), bw_num(19)));'],
    ['condition', 'Choose a message on stage', 'Eine Nachricht auf der Bühne wählen', 'below limit',
        'if (3 < 5) {\n        scratch_say(bw_str("below limit"));\n    } else {\n        scratch_say(bw_str("above limit"));\n    }'],
    ['repeat', 'Repeat a message on stage', 'Eine Nachricht auf der Bühne wiederholen', 'Done',
        'for (long count = (long)3; count-- > 0; ) {\n        scratch_say_for(bw_str("Counting"), bw_num(0.1));\n    }\n    scratch_say(bw_str("Done"));']
];

export const stageCExamples = lessons.map(([id, en, de, expected, body]) => ({
    id: 'c-stage-blocks-' + id, title: {en, de}, expected, language: 'c', kind: 'stage',
    routes: ['direct-c'], runProfile: 'bw-run-direct-c',
    source: `/* @bw-program */
static void bw_structure(void)
{
    scratch_sprite(bw_str("Main"));
}

static void s0_when_flag_clicked(void)
{
    ${body}
}
`
}));
