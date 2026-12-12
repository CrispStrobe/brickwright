// SPDX-License-Identifier: BSD-3-Clause
import {cpcLearners} from '../../overlay/scratch-gui/src/lib/bw-basic/electron-cpc-work.js';

// Bind to the reviewed CPC aliases after packing. CALL &AF60 reads A% and
// the same typed addresses as BBCZ80. Expansion arrays have fixed locations
// instead of BASIC descriptors. The offline and edited BOOTs return at once.
export function cpcWorkListing (lines, id) {
    if (!cpcLearners.includes(id)) return lines;
    let text = '\n' + lines.join('\n') + '\n';
    if (/\bA%|\bz[oqrv]%|PROCz[oq]/.test(text)) throw Error('Review CPC work names for ' + id);
    const edit = (from, to) => {
        if (text.split(from).length !== 2) throw Error('Review CPC ' + id + ' checkpoint at ' + from);
        text = text.replace(from, () => to);
    };
    const routine = (...groups) => {
        text += 'DEF PROCzo(zo%)\n' + groups.map((fields, i) =>
            'A%=zo%+' + i * 2 + ':CALL &AF60,' + fields).join('\n') + '\nENDPROC\n';
    };
    edit('\nEND\nDEF PROCmain', '\nA%=0:CALL &AF60:END\nDEF PROCmain');
    switch (id) {
    case 'keyboard':
        edit(':o%=1:aw$=', ':o%=1:A%=1:CALL &AF60,b%(0),b%(581),o%\nIF o%<b%(435) o%=b%(435)\naw$=');
        edit('\nDEF PROCce\nENDPROC', '\nDEF PROCce\nA%=2:CALL &AF60,b%(0),b%(581)\nENDPROC');
        break;
    case 'piano':
        edit('\nPROCcu\nIF Z%', '\nPROCcu\nPROCzo(3):d%=c%:PROCba(d%)\nIF Z%');
        edit('\nPROCcv(a$)\n', '\nPROCcv(a$)\nIF a$<>"" AND k% PROCzo(4)\n');
        routine('c%,q%,u%,h%,an%,p%(0),p%(95)');
        break;
    case 'sketch':
        edit('\nPROCbt\nPROCbi', '\nPROCbt\nPROCzo(3):ak%=b%:al%=c%\nPROCbi');
        edit('AND a$<>"Q" PROCbu(a$)', 'AND a$<>"Q" PROCbu(a$):PROCzo(4)');
        routine('f%,au%,ac%,b%,c%,ab%,l%,o%,aj%,j%');
        break;
    case 'dodgems':
        edit('\nPROCek\nPROCbp', '\nPROCek\nPROCzo(3)\nPROCbp');
        edit('\nPROCel(a$)\n', '\nPROCel(a$)\nIF dk%<>k% OR a$="t" OR a$="T" PROCzo(4)\n');
        edit('IF NOT bt% AND bj%>bq% bq%=bj%', 'IF NOT bt% AND bj%>bq% THEN bq%=bj%:PROCzo(4)');
        routine('z%,bq%,dp%,k%');
        break;
    case 'patterns':
        edit('\nPROCcc\nPROCbq', [
            '', 'PROCcc', 'PROCzo(3)', 'IF bp% THEN', 'p%=TRUE:ac%=(c%+15) DIV 16:cj$=""',
            'IF zq% v$=RIGHT$("0"+STR$(zq%-1),2)', 'IF zr% cj$=RIGHT$("0"+STR$(zr%-1),2)', 'ENDIF', 'PROCbq'
        ].join('\n'));
        edit('\na$=FNbd$(FNzk$(INKEY$(3)))', '\nzv%=c%\na$=FNbd$(FNzk$(INKEY$(3)))');
        edit('\nUNTIL a$="Q"\n', [
            '', 'IF bp% AND (a$<>"" OR c%<>zv%) THEN', 'zq%=0:zr%=0',
            'IF v$<>"" zq%=1+VAL(v$)', 'IF cj$<>"" zr%=1+VAL(cj$)', 'PROCzo(4)', 'ENDIF', 'UNTIL a$="Q"', ''
        ].join('\n'));
        routine('b%,f%,h%,r%,m%,c%,z,k,zq%,bp%', 'ce%,cf%,cg%,ch%,ci%,ck%,cl,cm,zr%');
        break;
    case 'turtle':
        edit('\nPROCev\nIF Z%', '\nPROCev\nPROCzo(3):PROCbo(bo%):bx=m:by=n\nIF Z%');
        edit('\nPROCex(g$)\n', '\nPROCex(g$)\nIF NOT cj% PROCzo(4)\n');
        routine('ak%,ad%,m,n,q,ap%,bf%,at%,ah(0,0),ah(31,3)',
            'fj%,fk%,fd,fe,ff,fg%,fh%,fi%,fb(0,0),fb(31,3)', 'p%,bo%');
        edit('DEF PROCzo(zo%)', 'DEF PROCzo(zo%)\n!&AFE4=zx%');
        break;
    case 'solver': {
        // Reuse the dimensions calculation without clearing restored walls.
        const dimensions = text.match(/IF ez% THEN\nan%=30:[\s\S]*?ag%=s% DIV 32\n/)?.[0];
        if (!dimensions) throw Error('Review CPC board dimensions');
        edit(dimensions, 'PROCzq(ez%)\n');
        text += 'DEF PROCzq(ez%)\n' + dimensions + 'ENDPROC\n';
        edit('\nPROCer\nbs%=0', '\nPROCer\nPROCzo(3):PROCzq(dz%):h$="":at$=""\nbs%=0');
        edit('IF NOT bs% PROCfp', 'IF NOT bs% PROCfp:PROCzo(4)');
        routine('dz%,ah%,av%,ao%,af%,v%,aa%,ab%,cn%(0),cn%(31),bn%,ak%,cj%,cf$',
            'm%,o%,al%,ay%,bg%,by%,cu%,ca%,bz%,dm%');
        break;
    }
    default: throw Error('Unknown CPC project');
    }
    return text.trim().split('\n');
}
