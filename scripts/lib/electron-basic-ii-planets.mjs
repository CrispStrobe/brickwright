// SPDX-License-Identifier: BSD-3-Clause
// Keep the numerical orbit and occultation models. Draw the wire globes
// with polygon strips and projected meridians instead of evaluating over
// a thousand trigonometric samples per frame on a 6502.
function globe (radius) {
    const path = [];
    for (let i = 0; i <= 12; i++) {
        const x = Math.round(radius * Math.sin(i * Math.PI / 12));
        const y = Math.round(radius * Math.cos(i * Math.PI / 12));
        path.push([x, y]);
    }
    const commands = ['DEF PROCball' + radius, 'GCOL 0,0'];
    // Obscure the objects that lie behind this sphere.
    commands.push('MOVE 0,' + radius);
    for (let i = 1; i <= 12; i++) {
        const [x, y] = path[i];
        commands.push((i === 1 ? 'MOVE ' : 'PLOT 85,') + x + ',' + y);
        if (x) commands.push('PLOT 85,' + -x + ',' + y);
    }
    commands.push('GCOL 0,1', 'MOVE 0,' + radius);
    for (const [x, y] of path.slice(1)) commands.push('DRAW ' + x + ',' + y);
    for (const [x, y] of path.reverse().slice(1)) commands.push('DRAW ' + -x + ',' + y);
    commands.push('ENDPROC');
    return commands.join('\n');
}

const spheres = [
    'DEF PROCbc(cx,cy,k,l,t%)',
    'LOCAL rr%,ct%,st%,dx%,dy%,ex%,ey%,i%',
    'VDU 29,cx;cy;',
    'IF k=220 PROCball220',
    'IF k=148 PROCball148',
    'IF k=72 PROCball72',
    'rr%=k*0.866:ct%=k*bo:st%=k*bb',
    'MOVE -k,0:DRAW -rr%,-st% DIV 2:DRAW 0,-st%:DRAW rr%,-st% DIV 2:DRAW k,0',
    'MOVE -rr%,ct% DIV 2:DRAW 0,ct% DIV 2-st%*7 DIV 8:DRAW rr%,ct% DIV 2',
    'MOVE -rr%,-ct% DIV 2:DRAW 0,-ct% DIV 2-st%*7 DIV 8:DRAW rr%,-ct% DIV 2',
    'FOR i%=0 TO 2',
    'dx%=k*SIN(l):dy%=-st%*COS(l)',
    'IF COS(l)<0 dx%=-dx%:dy%=-dy%',
    'ex%=dx%*7 DIV 10:ey%=dy%*7 DIV 10',
    'MOVE 0,ct%:DRAW ex%,ey%+ct%*7 DIV 10:DRAW dx%,dy%:DRAW ex%,ey%-ct%*7 DIV 10:DRAW 0,-ct%',
    'l=l+PI/3',
    'NEXT',
    'VDU 29,0;0;',
    'ENDPROC',
    ...[72, 148, 220].map(globe)
].join('\n');

// Four changes of class per half-orbit at most. Solve at build time on
// the same centisecond grid as J, including high tilts with no full cover.
function contacts () {
    const jumps = [];
    for (let tilt = 0; tilt <= 40; tilt += 5) {
        const phase = h => {
            const cosine = Math.cos(h * Math.PI / 600) * Math.cos(tilt * Math.PI / 180);
            const gap = 344 * Math.sqrt(1 - cosine * cosine);
            return gap >= 292 ? 0 : gap <= 148 ? 2 : 1;
        };
        const changes = [];
        for (let i = 1; i <= 600; i++) if (phase(i) !== phase(i - 1)) changes.push(i);
        for (const change of [...changes, 600 + changes[0]]) {
            jumps.push('IF aa%=' + tilt + ' AND cd%<' + change + ' h%=(h%-cd%+' + change + ') MOD 4800:ENDPROC');
        }
    }
    return ['DEF PROCay', 'LOCAL cd%', 'cd%=h% MOD 600:m%=TRUE', ...jumps, 'ENDPROC'].join('\n');
}

// The eight equal-time marks are invariant under a quarter-period
// starting offset. Tabulate half the orbit and mirror its interior points.
// Use the same five Newton steps as BASIC uses for the moving bodies.
function timeMarks () {
    return Array.from({length: 6}, (_, level) => {
        const e = level / 10;
        const marks = [];
        for (let i = 0; i <= 4; i++) {
            const mean = i * Math.PI / 4;
            let u = mean;
            for (let step = 0; step < 5; step++) u -= (u - e * Math.sin(u) - mean) / (1 - e * Math.cos(u));
            marks.push(Math.round(1000 * Math.sin(u) * Math.sqrt(1 - e * e)), Math.round(1000 * (Math.cos(u) - e)));
        }
        return 'DATA ' + marks.join(',');
    });
}

const orbit = [
    'DEF PROCci',
    'LOCAL i%,j%,a,b,e,x%,y%,xa%,xb%,xc%,ya%,yb%,yc%,pen%',
    'FOR i%=1 TO 4',
    'a=ao(i%):e=af%(i%)/10:x%=a*SQR(1-e*e):y%=a*ag%/10',
    'pen%=21:IF i%=n% pen%=5',
    'VDU 29,640;492+y%*e;',
    'xa%=x%*383 DIV 1000:xb%=x%*707 DIV 1000:xc%=x%*924 DIV 1000',
    'ya%=y%*383 DIV 1000:yb%=y%*707 DIV 1000:yc%=y%*924 DIV 1000',
    'MOVE 0,-y%:PLOT pen%,xa%,-yc%:PLOT pen%,xb%,-yb%:PLOT pen%,xc%,-ya%:PLOT pen%,x%,0',
    'PLOT pen%,xc%,ya%:PLOT pen%,xb%,yb%:PLOT pen%,xa%,yc%:PLOT pen%,0,y%',
    'PLOT pen%,-xa%,yc%:PLOT pen%,-xb%,yb%:PLOT pen%,-xc%,ya%:PLOT pen%,-x%,0',
    'PLOT pen%,-xc%,-ya%:PLOT pen%,-xb%,-yb%:PLOT pen%,-xa%,-yc%:PLOT pen%,0,-y%',
    'NEXT',
    'VDU 29,0;0;',
    'IF NOT al% ENDPROC',
    'i%=af%(n%):a=ao(n%)/1000:b=a*ag%/10',
    'FOR j%=0 TO 4',
    'x%=a*tx%(i%,j%):y%=492-b*ty%(i%,j%)',
    'MOVE 634+x%,y%:DRAW 646+x%,y%:MOVE 640+x%,y%-6:DRAW 640+x%,y%+6',
    'IF x%>0 MOVE 634-x%,y%:DRAW 646-x%,y%:MOVE 640-x%,y%-6:DRAW 640-x%,y%+6',
    'NEXT',
    'ENDPROC',
    'DEF PROCdg(f%)',
    'LOCAL r%,x%,y%',
    'r%=ax%(f%):x%=ae(f%):y%=o(f%)',
    'MOVE x%-r%,y%:MOVE x%,y%+r%:PLOT 85,x%,y%-r%:PLOT 85,x%+r%,y%',
    'IF f%=0 GCOL 0,0:MOVE 620,492:DRAW 660,492:MOVE 640,472:DRAW 640,512:GCOL 0,1',
    'ENDPROC'
].join('\n');

export function planets (slim) {
    const samples = Array.from({length: 21}, (_, i) => Math.round(1000 * Math.sin(i * Math.PI / 8)));
    const stars = Array.from({length: 34}, (_, i) =>
        'PLOT 69,' + (24 + i * 557 % 1232) + ',' + (196 + i * 277 % 624));
    if (!slim.includes('DEF PROCbc(cx,cy,k,l,t%)') || !slim.includes('DEF PROCci(ck%)')) {
        throw Error('Review PLANETS drawing routines');
    }
    return slim.replace(/MODE 9\n[^]*?\nOFF/, 'MODE 4\n@%=&500:COLOUR 1\nOFF')
        .replace('DIM ao(4)', 'DIM tx%(5,4),ty%(5,4),sn%(20)\nFOR i%=0 TO 20:READ sn%(i%):NEXT\nDATA ' + samples.join(',') + '\nDIM ao(4)')
        .replace('al%=TRUE', 'al%=TRUE' + '\nFOR i%=0 TO 5:FOR j%=0 TO 4:READ tx%(i%,j%),ty%(i%,j%):NEXT:NEXT\n' + timeMarks().join('\n'))
        .replace('DEF PROCco(ab%)\nLOCAL i%', 'DEF PROCco(ab%)\nLOCAL i%\nIF ak%=1 PROCda(ab%):ENDPROC')
        .replace('PROCp\nPROCda(ab%)', 'PROCp')
        .replace(/DEF FNay\(ab%\)[^]*?DEF FNah/, contacts() + '\nDEF FNah')
        .replace(/DEF PROCdc\n[^]*?DEF PROCde/, [
            'DEF PROCdc', ...stars, 'ENDPROC', 'DEF PROCch(dd%)', 'LOCAL i%,x%,y%',
            'FOR i%=-4 TO 4', 'x%=sn%(i%+16)*344 DIV 1000:y%=sn%(i%+4)*stilt% DIV 1000',
            'IF dd% y%=-y%', 'PLOT 69,640+x%,492+y%', 'NEXT', 'ENDPROC', 'DEF PROCde'
        ].join('\n'))
        .replace('PROCbc(898', 'stilt%=344*bb\nPROCbc(898')
        .replace('RECTANGLE FILL 0,172,1279,660', 'VDU 24,0;172;1279;831;\nCLG\nVDU 26')
        .replace('PROCci(FALSE)', 'PROCci')
        .replace('IF f%=0 PROCci(TRUE)\n', '')
        .replace(/DEF PROCdh\([^]*?DEF FNbx/, spheres + '\n' + orbit + '\nDEF FNbx')
        .replace(/COLOUR [1-9]/g, 'COLOUR 1')
        .replace(/GCOL 0,[1-9]/g, 'GCOL 0,1')
        .replace(/GCOL 0,1\n(RECTANGLE FILL (?:512,108,704|0,244,512))/g, 'GCOL 0,0\n$1')
        .replace('GCOL 0,0\nVDU 24', 'GCOL 0,1\nVDU 24')
        .replace('az=z*SQR(1-(ag%/10)^2)', 'az=z');
}
