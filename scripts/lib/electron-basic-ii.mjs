// SPDX-License-Identifier: BSD-3-Clause
import {closeInputLoops} from './electron-basic-ii-input.mjs';
import {piano} from './electron-basic-ii-piano.mjs';
import {patterns} from './electron-basic-ii-patterns.mjs';
import {planets} from './electron-basic-ii-planets.mjs';
import {island} from './electron-basic-ii-island.mjs';
import {gomoku} from './electron-basic-ii-gomoku.mjs';
import {greeter, rivergame} from './electron-basic-ii-lessons.mjs';
import {compact, tightenKeywords} from './electron-basic-ii-compact.mjs';
import {marslander, bugzap} from './electron-basic-ii-motion.mjs';

import {sketch, turtle} from './electron-basic-ii-drawing.mjs';
import {keyboard} from './electron-basic-ii-keyboard.mjs';
import {dodgems} from './electron-basic-ii-dodgems.mjs';
import {solver} from './electron-basic-ii-solver.mjs';

const packed = {sketch, turtle, keyboard, dodgems, solver, greeter, rivergame, marslander, bugzap};
const extended = {piano, patterns, planets, island, gomoku, ...packed};

// Branch destinations refer to emitted lines, never to positions in the input.
const box = [
    'DEF PROCbox(x%,y%,w%,h%,fill%)',
    'MOVE x%,y%',
    'IF fill% MOVE x%+w%,y%:PLOT 85,x%,y%+h%:PLOT 85,x%+w%,y%+h%:ENDPROC',
    'DRAW x%+w%,y%:DRAW x%+w%,y%+h%:DRAW x%,y%+h%:DRAW x%,y%',
    'ENDPROC'
];
const disc = [
    'DEF PROCdisc(x%,y%,r%)',
    'LOCAL i%,d%',
    'FOR i%=-r% TO r% STEP 4',
    'd%=SQR(r%*r%-i%*i%)',
    'MOVE x%-d%,y%+i%:DRAW x%+d%,y%+i%',
    'NEXT',
    'ENDPROC'
];
// The Electron spends most of a naive live-clock refresh evaluating SIN
// and COS. Emit the fixed dial once per view. Each quarter uses the same
// fifteen ticks. Move the second hand by XOR, restoring the numbers below it.
function clockFace (source) {
    const data = [];
    for (let i = 0; i < 15; i++) {
        const angle = Math.PI * i / 30;
        for (const radius of [i % 5 ? 308 : 292, 318]) {
            data.push(Math.round(radius * Math.sin(angle)), Math.round(radius * Math.cos(angle)));
        }
    }
    const labels = [];
    for (let i = 1; i <= 12; i++) {
        const angle = Math.PI * i / 6;
        labels.push(Math.round(640 + 258 * Math.sin(angle) - 16 * String(i).length),
            Math.round(496 + 258 * Math.cos(angle)));
    }
    const ticks = [
        'RESTORE',
        'FOR i%=1 TO 15',
        'READ x%,y%,u1%,v1%',
        'MOVE 640+x%,480+y%:DRAW 640+u1%,480+v1%',
        'MOVE 640-x%,480-y%:DRAW 640-u1%,480-v1%',
        'MOVE 640+y%,480-x%:DRAW 640+v1%,480-u1%',
        'MOVE 640-y%,480+x%:DRAW 640-v1%,480+u1%',
        'NEXT',
        'GCOL 0,1:VDU 5',
        'FOR i%=1 TO 12',
        'READ x%,y%:MOVE x%,y%:PRINT STR$(i%);',
        'NEXT',
        'VDU 4',
        'PROChands(c%,bs%)',
        'ENDPROC',
        'DEF PROChands(c%,bs%)',
        'LOCAL aq,ab,bb'
    ];
    const refresh = [
        'DEF PROCrefresh',
        'IF aa%=3 COLOUR 2:PRINT TAB(16,4);FNaz$',
        'GCOL 3,3:MOVE 640,480:DRAW sx%,sy%',
        'IF z% DIV 60=g% DIV 60 PROCsec(g% MOD 60):ENDPROC',
        'GCOL 0,0:MOVE 640,480:DRAW hx%,hy%:MOVE 640,480:DRAW mx%,my%',
        'PROChands(g%,TRUE)',
        'ENDPROC',
        'DEF PROCsec(t1%)',
        'sx%=640+284*SIN(t1%*PI/30):sy%=480+284*COS(t1%*PI/30)',
        'GCOL 3,3:MOVE 640,480:DRAW sx%,sy%',
        'ENDPROC'
    ];
    const table = [
        'DATA ' + data.slice(0, 32).join(','),
        'DATA ' + data.slice(32).join(','),
        'DATA ' + labels.join(',')
    ];
    // ElkJS can return alternating full and truncated TIME readings
    // after cassette I/O. Sample across several ticks, keep the newest,
    // and reject short backwards steps. Preserve signed counter rollover.
    const clock = [
        'DEF FNtick',
        'LOCAL i%,a%,b%:a%=TIME',
        'FOR i%=1 TO 5:b%=TIME:IF b%>a% a%=b%',
        'NEXT',
        '=a%'
    ];
    return source.replaceAll(/\bTIME\b/g, 'FNtick')
        .replace('IF ad<0 ad=ad+4294967296', 'IF ad<0 AND ad>-2147483648 ENDPROC\nIF ad<0 ad=ad+4294967296')
        .replace('DEF PROCbk\nCLS', 'DEF PROCbk\nIF z%>=0 AND aa%<>2 PROCrefresh:ENDPROC\nCLS')
        .replace('Leer Ansicht  L Uebung  R stellen  Q aus', 'Leer Ansicht  L Uebung  R Zeit  Q aus')
        .replace('LOCAL i%,r%,f,bb,ab,aq,x%,y%,o$', 'LOCAL i%,x%,y%,u1%,v1%')
        .replace(/CIRCLE 640,480,332\n[^]*?\nVDU 4/, ticks.join('\n'))
        .replace('IF bs% PROCar(aq*PI/30,284,3)\nGCOL 0,1:CIRCLE FILL 640,480,11',
            'GCOL 0,1:CIRCLE FILL 640,480,11\nIF bs% PROCsec(aq)')
        .replace('DRAW 640+bd%*SIN(f),480+bd%*COS(f)', [
            'IF bu%=1 hx%=640+bd%*SIN(f):hy%=480+bd%*COS(f):DRAW hx%,hy%:ENDPROC',
            'mx%=640+bd%*SIN(f):my%=480+bd%*COS(f):DRAW mx%,my%'
        ].join('\n')) + '\n' + refresh.concat(clock, table).join('\n');
}

// A strip of six solid triangles gives an octagon without a scan-line loop.
const octagon = [
    'DEF PROCdisc(x%,y%,r%)',
    'LOCAL d%',
    'd%=r%*41 DIV 100',
    'MOVE x%-r%,y%-d%:MOVE x%-r%,y%+d%',
    'PLOT 85,x%-d%,y%-r%:PLOT 85,x%-d%,y%+r%',
    'PLOT 85,x%+d%,y%-r%:PLOT 85,x%+d%,y%+r%',
    'PLOT 85,x%+r%,y%-d%:PLOT 85,x%+r%,y%+d%',
    'ENDPROC'
];

// A fixed pixel sample for each day of each cycle. Keep FNaw for
// the numerical phase readout, which needs the full-precision sine.
function curves (source) {
    const series = [23, 28, 33].map((days, index) => {
        const samples = Array.from({length: days}, (_, i) =>
            624 + Math.floor(192 * Math.sin(2 * Math.PI * i / days) + 1e-9));
        return 'IF aa%=' + (index + 1) + ' wave$="' + samples.join('') + '"';
    });
    return source.replaceAll(':INPUT LINE "" ', ':INPUT LINE ').replace('FOR ao%=ab% TO ae%', series.join('\n') + '\nFOR ao%=ab% TO ae%')
        .replace('624+INT(192*FNaw(j%+ao%,e%))', 'VAL(MID$(wave$,1+3*((j%+ao%) MOD e%),3))');
}

// The six holes in each reel only visit eighteen distinct positions.
function reels (source) {
    const offsets = Array.from({length: 18}, (_, i) => String.fromCharCode(80 + Math.round(26 * Math.cos(i * Math.PI / 9))));
    const vertical = Array.from({length: 18}, (_, i) => String.fromCharCode(80 + Math.round(26 * Math.sin(i * Math.PI / 9))));
    return source.replace('n=a%*PI/9', 'n=a%')
        .replace('CIRCLE FILL x%+26*COS(m*PI/3+n),686+26*SIN(m*PI/3+n),8', [
            'rot%=1+(m*3+n) MOD 18',
            'PROCdisc(x%+ASC(MID$("' + offsets.join('') + '",rot%,1))-80,606+ASC(MID$("' + vertical.join('') + '",rot%,1)),8)'
        ].join('\n'));
}

function statements (line) {
    // Keep the arguments of PRINT, including case and punctuation, intact.
    return line.split(/("[^"]*")/).map((part, i) => i % 2 ? part :
        part.replace(/\bOFF\b/g, 'VDU 23,1,0;0;0;0;')
            .replace(/\bON\b/g, 'VDU 23,1,1;0;0;0;')
            .replace(/\bWAIT 1\b/g, 'A%=19:CALL &FFF4')
            .replace(/SWAP ([a-z]+([%$]?)),([a-z]+[%$]?)/g, 'swaptmp$2=$1:$1=$3:$3=swaptmp$2')
            .replace(/([a-z]+[%$]?(?:\([a-z]+%\))?)([-+*\/])=/g, '$1=$1$2')
            .replace(/\bLINE (?!INPUT |\$)([^:,]+),([^:,]+),([^:]+)/g, 'MOVE $1,$2:DRAW $3')
            .replace(/FN([a-z]+)\$/g, 'FN$1')
            .replace(/1 << ([a-z]+%)/g, '2^$1')
            .replace(/RECTANGLE (FILL )?([^:]+)/g, (_, fill, args) => 'PROCbox(' + args + ',' + (fill ? 1 : 0) + ')')
            .replace(/CIRCLE FILL ([^:]+)/g, 'PROCdisc($1)')
    ).join('');
}

export function basicII ({id, slim, language = 'en'}) {
    const large = Object.hasOwn(extended, id);
    if (large) slim = extended[id](slim, language);
    const mode = large ? Number(slim.match(/^MODE ([56])$/m)?.[1] || 4) : 1;
    const colours = {
        message: [0, 2, 3, 7], bye: [0, 2, 3, 7],
        clock: [0, 7, 6, 1], biorhythms: [0, 7, 6, 3]
    };
    if (!large && !Object.hasOwn(colours, id)) throw Error('No BASIC II adapter for ' + id);
    slim = closeInputLoops(slim, id);
    // A clock sample during cassette motor shutdown can go backwards.
    // Keep the last valid tick instead of adding 2^32, which overflows
    // BASIC II's signed MOD operand. Frames are far under half a 16-bit
    // centisecond cycle. Masking the delta handles counter rollover too.
    if (id === 'island' || id === 'planets') {
        const pattern = /(r|ad)=1\.0\*([a-z]+%)-([a-z]+%):\3=\2\nIF \1<0 \1\+=4294967296/;
        if (!pattern.test(slim)) throw Error('Review display timer in ' + id);
        slim = slim.replace(pattern, '$1=($2-$3) AND &FFFF\nIF $1>=32768 THEN $1=0 ELSE $3=$2');
    }
    if (id === 'clock') slim = clockFace(slim.trimEnd());
    if (id === 'message') slim = reels(slim);
    if (id === 'biorhythms') slim = curves(slim);
    // OSBYTE 4 returns the old cursor-key mode in X. Wrap PROCmain
    // so early returns (including Q at a text prompt) restore it too.
    const usesArrows = id !== 'biorhythms';
    const enter = usesArrows ? 'A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:' : '';
    const leave = usesArrows ? 'A%=4:X%=arrows%:Y%=0:CALL &FFF4:' : '';
    const lines = [];
    const blocks = [];
    const emit = code => lines.push(code);
    const target = () => lines.length + 1;
    const open = (kind, condition) => {
        const block = {kind, start: target(), exits: []};
        blocks.push(block);
        if (condition) guard(block, condition);
    };
    const guard = (block, condition) => {
        emit('IF (' + condition + ')=0 THEN ');
        block.guard = lines.length - 1;
    };
    const finish = block => {
        if (block.guard !== undefined) lines[block.guard] += target();
        delete block.guard;
    };
    const branch = block => {
        if (block.guard === undefined) return;
        emit('GOTO ');
        block.exits.push(lines.length - 1);
        finish(block);
    };
    for (const line of slim.trimEnd().split('\n')) {
        const block = blocks.at(-1);
        let match;
        if (line === 'PROCmain') emit('MODE ' + mode + ':save%=@%:@%=0:' + enter + 'PROCmain:' + leave + '@%=save%');
        else if (/^MODE [14569]$/.test(line) || (large && /^PRIVATE /.test(line))) continue;
        else if (!large && (match = /^COLOUR ([0-3]),\d+,\d+,\d+$/.exec(line))) {
            emit('VDU 19,' + match[1] + ',' + colours[id][match[1]] + ',0,0,0');
        } else if ((match = /^IF (.+) THEN$/.exec(line))) open('IF', match[1]);
        else if (line === 'ELSE' && block?.kind === 'IF') branch(block);
        else if (line.startsWith('WHILE ')) open('WHILE', line.slice(6));
        else if ((match = /^CASE (.+) OF$/.exec(line))) {
            open('CASE');
            blocks.at(-1).variable = match[1];
        } else if ((match = /^(?:WHEN ([^:]+)|OTHERWISE)(?::(.*))?$/.exec(line)) && block?.kind === 'CASE') {
            branch(block);
            if (match[1]) guard(block, match[1].split(',').map(v => block.variable + '=' + v).join(' OR '));
            if (match[2]) emit(statements(match[2]));
        } else if (/^END(IF|CASE|WHILE)$/.test(line)) {
            if (line !== 'END' + block?.kind) throw Error('Unmatched ' + line);
            if (block.kind === 'WHILE') emit('GOTO ' + block.start);
            finish(block);
            for (const index of block.exits) lines[index] += target();
            blocks.pop();
        } else emit(statements(line));
    }
    if (blocks.length) throw Error('Unclosed BASIC block');
    for (const helper of [box, id === 'message' ? octagon : disc]) {
        if (lines.some(line => line.includes(helper[0].slice(4).split('(')[0] + '('))) lines.push(...helper);
    }
    // No padding after the line number. Each space costs a byte in RAM.
    const listing = Object.hasOwn(packed, id) ? compact(lines) : lines;
    return listing.map((line, i) => {
        // A single MARSLANDER run can keep both the landing lab and log
        // variables alive during the next automatic descent. Reclaim 312
        // bytes in MODE 4 without shortening text or changing any names.
        // Keep the numbered branches and DATA readable for the tape tools.
        if (id === 'marslander' && i >= 4) {
            line = line.split(/("[^"]*")/).map((part, j) => j % 2 ? part : tightenKeywords(part)).join('');
        }
        const numbered = (i + 1) + line;
        if (!line || numbered.length > 255 || /[^ -~]/.test(line)) throw Error('Invalid BASIC II line ' + numbered);
        return numbered;
    });
}
