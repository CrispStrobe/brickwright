// SPDX-License-Identifier: BSD-3-Clause
import {monochrome} from './electron-basic-ii-compact.mjs';

// Both simulations run in 20 ms steps. Keep the ten-step catch-up bound.
// A backwards timer sample at tape motor shutdown must not stall a lesson.
function motion (source, key) {
    const upper = ':IF ASC(' + key + '$)>=97 AND ASC(' + key + '$)<=122 ' + key + '$=CHR$(ASC(' + key + '$)-32)';
    return monochrome(source)
        .replaceAll(key + '$=INKEY$(1)', key + '$=INKEY$(1)' + upper)
        .replaceAll(key + '$=GET$', key + '$=GET$' + upper)
        .replace(/([ab])\$="[a-z]" OR \1\$="([A-Z])"/g, '$1$="$2"')
        .replace(/^(?:IF c<330 THEN |IF j<20 |IF FNbo\(i%\) )?GCOL 0,1\n/gm, '')
        .replace(/IF (g|ac)%>20 \1%=20/g, 'IF $1%>20 OR $1%<0 $1%=20')
        .replace(/FOR i%=0 TO 35\n.*\nPLOT 69,.*\nNEXT\n/g, '')
        .replace('SOUND 18,-10,112,3', 'SOUND 17,-10,112,3');
}

export function bugzap (source) {
    if (!source.includes('DIM do%(23),cb%(23)')) throw Error('Review BUGZAP attempt log');
    return motion(source, 'a')
        // Bound the swept collision test using the lowest bug height and
        // maximum movement in one tick (255 * 1.25 * .02 < 7).
        .replace('IF FNfj(ef,eg,ee)', 'IF ac>=c-18 AND ee<=eg+dn+18 AND ABS(ao-ef)<=29 IF FNfj(ef,eg,ee)')
        .replace('FOR ec%=0 TO 1', 'ec%=0\nWHILE ec%<=1')
        .replace('NEXT\n=(t0', 'ec%+=1\nENDWHILE\n=(t0')
        .replace('GCOL 0,0\nRECTANGLE FILL 0,864,1280,160\nRECTANGLE FILL 0,0,1280,96', '')
        .replaceAll('CLS\nFOR i%=80', 'CLS:GCOL 0,1\nFOR i%=80')
        .replace('CIRCLE b,c,32', 'RECTANGLE b-32,c-32,64,64')
        .replace('CIRCLE FILL x,y,10', 'RECTANGLE FILL x-8,y-8,16,16')
        .replace('CIRCLE aq,202,18', 'RECTANGLE aq-18,184,36,36')
        .replace('CIRCLE FILL b-6,c+3,2\nCIRCLE FILL b+6,c+3,2', 'PLOT 69,b-6,c+3:PLOT 69,b+6,c+3')
        .replace(/CIRCLE dc,dd,bj\nFOR i%=0 TO 7[^]*?\nNEXT/, 'RECTANGLE dc-bj,dd-bj,2*bj,2*bj')
        .replace('CIRCLE fr,fs,25', 'RECTANGLE fr-25,fs-25,50,50')
        .replace('Beim Kreis feuern.', 'Beim Quadrat feuern.').replace('Ring zeigt', 'Box zeigt')
        .replace('at the circle', 'at the box').replace('Ring marks', 'Box marks')
        .replace('DIM do%(23),cb%(23),dp%(23),dq%(23),bm%(23)', 'DIM do%(23),cb% 23,dp% 23,dq%(23),bm%(23)')
        .replace('DIM cc%(23),cs%(23),ct%(23),cu%(23),cv%(23)', 'DIM cc% 23,cs% 23,ct% 23,cu% 23,cv%(23)')
        .replace(/\b(cb|dp|cc|cs|ct|cu)%\(/g, '$1%?(')
        .replace(/\n\n/g, '\n');
}

export function marslander (source) {
    if (!source.includes('DIM q(12),ty(12),bj%(4)')) throw Error('Review MARSLANDER terrain');
    const maps = [];
    const reasons = [];
    const program = motion(source, 'b')
        // Keep the complete twelve-entry log. A reason code indexes the
        // original line of text without copying a new string for each crash.
        // At @%=0 BASIC II prints 652/10 as 65.19999999. Limit
        // displayed precision for the flight measurements only.
        .replace('PROCds(10,"', '@%=&500:PROCds(10,"')
        .replace('INT(da(k%)*10+0.5)/10\n', 'INT(da(k%)*10+0.5)/10:@%=0\n')
        .replace('ei$(11)', 'ei%(11)')
        .replace('ei$(k%)=al$', 'ei%(k%)=al%')
        .replace('ei$(k%)', 'FNwhy(ei%(k%))')
        .replace(';al$', ';FNwhy(al%)')
        .replace(/al\$="([^"]*)"/g, (_, text) => 'al%=' + (text ? reasons.push(text) : 0))
        .replace(/\b(cz|cd|ce|db|ei|ej)%\(11\)/g, '$1% 11')
        .replace(/\b(cz|cd|ce|db|ei|ej)%\(k%\)/g, '$1%?k%')
        .replace('IF FNbo(i%) COLOUR 2\n', '')
        .replace('IF b$>="a" AND b$<="z" b$=CHR$(ASC(b$)-32)\n', '')
        .replace('FOR p%=1 TO bd%\na%=FNbn(p%)', 'p%=1\nWHILE p%<=bd%\na%=FNbn(p%)')
        .replace('THEN =p%\nNEXT\n=0', 'THEN =p%\np%+=1\nENDWHILE\n=0')
        .replaceAll('bj%()=0,0,0,0,0', 'FOR ix%=0 TO 4:bj%(ix%)=0:NEXT')
        .replace(',ez%,fa%', '')
        .replace(/\bSIN\(c\)/g, 'sn').replace(/\bCOS\(c\)/g, 'cs')
        .replaceAll('c=h*PI/180', 'c=h*PI/180:sn=SIN(c):cs=COS(c)')
        // Feet are at radius sqrt(356) < 19. The greatest terrain
        // gradient is below 2.1, so no step can collide when the centre
        // clears FNbm(x) by 19 * sqrt(1+2.1^2) + 2.1 * horizontal travel.
        // Keep interpolation for *all* possible contacts and boundaries.
        .replace('cm=-10*cs', 'IF FNnear(ck,cl) THEN\ncm=-10*cs')
        .replace('NEXT\nIF NOT r% x=FNbv(x)', 'NEXT\nENDIF\nIF NOT r% x=FNbv(x)')
        .replace('DEF PROCfj(dt)', `DEF FNnear(px,py)
LOCAL limit
IF y>940 OR x<20 OR px<20 OR x>1260 OR px>1260 THEN =TRUE
IF y>460 AND py>460 THEN =FALSE
limit=FNbm(x)+45+2.1*ABS(x-px)
=y<=limit OR py<=limit
DEF PROCfj(dt)`)
        .replace('i%=0\nWHILE w>q(i%+1)', 'i%=ix%\nIF i%>=dg% OR w<q(i%) i%=0\nWHILE w>q(i%+1)')
        .replace('f=(w-q(i%))', 'ix%=i%:f=(w-q(i%))')
        .replace(/^q\(\)=([0-9,]+)\nty\(\)=([0-9,]+)$/gm, (_, xs, ys) => {
            const heights = ys.split(',');
            const points = xs.split(',');
            if (points.length !== (maps.length ? 13 : 11) || heights.length !== points.length ||
                points.some((x, i) => Number(heights[i]) > 440 ||
                (i > 0 && Math.abs(heights[i] - heights[i - 1]) > 2.1 * (x - points[i - 1])))) {
                throw Error('Review MARSLANDER terrain bounds');
            }
            maps.push('DATA ' + points.flatMap((x, i) => [x, heights[i]]).join(','));
            return 'PROCmap(' + maps.length + ')';
        })
        .replace(/CLS\nFOR i%=0 TO dg%-1[^]*?NEXT\nFOR i%=1 TO bd%/, `CLS:GCOL 0,1
MOVE 0,ty(0)
FOR i%=1 TO dg%:DRAW q(i%),ty(i%):NEXT
FOR i%=1 TO bd%`)
        .replace('RECTANGLE FILL as%,ae%-6,bp%,6', 'IF FNbo(i%) RECTANGLE FILL as%,ae%-8,bp%,8')
        .replace('CIRCLE x,y,29\n', '')
        .replace('GCOL 0,0\nRECTANGLE FILL 0,0,1280,160\nRECTANGLE FILL 0,944,1280,80\n', '')
        .replace('Two feet on the yellow pad:', 'Both feet on the thick pad:')
        .replace('Yellow sites', 'Thick pads').replace('a yellow pad', 'a thick pad')
        .replace('gelbe Ziel', 'dicke Ziel').replace('Gelb:', 'Dick:').replace('gelben Ziel', 'dicken Ziel')
        .replace('DEF PROCfb', `DEF PROCmap(id%)
LOCAL i%,d%,ix%
RESTORE
FOR ix%=1 TO id%
d%=12:IF ix%=1 d%=10
FOR i%=0 TO d%:READ q(i%),ty(i%):NEXT
NEXT
ENDPROC
DEF PROCfb`)
        .trimEnd();
    if (maps.length !== 4 || reasons.length !== 7 || program.includes('al$')) throw Error('Review MARSLANDER log');
    const lookup = reasons.map((text, i) => 'IF id%=' + (i + 1) + ' ="' + text + '"');
    return [program, 'DEF FNwhy(id%)', ...lookup, '=""', ...maps].join('\n');
}
