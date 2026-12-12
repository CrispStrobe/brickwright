// SPDX-License-Identifier: BSD-3-Clause
// Explicit project downloads only. The score book never receives replies.
// 210 and 212 delimit these saves. Neither delimiter nor progress prefix
// 211 occurs in the text alphabet or any of the small numeric fields.
export const isLesson = id => id==='greeter' || id==='rivergame';

function requireField(ok) {
    if (!ok) throw Error('Invalid workshop file');
}
const bounded = (n,max) => Number.isInteger(n) && n >= 0 && n <= max;
const words = s => typeof s==='string' && s.length<=34 && s===s.trim() &&
    /^[ -~ÄÖÜßäöü]*$/u.test(s) && !/[\r\n]/.test(s) && !['-','q','Q'].includes(s);

export function checkLesson(data) {
    const rows = data.items;
    if (data.activity==='rivergame') {
        requireField(rows.length===1 && Array.isArray(rows[0]) && rows[0].length===3);
        const [start,goal,mask] = rows[0];
        // Unsolvable drafts are useful exercises. BASIC checks them on open.
        requireField(bounded(start,15) && bounded(goal,15) && bounded(mask,7));
    } else {
        requireField(rows.length===3 && bounded(data.voice,3) && data.voice!==0);
        requireField(Array.isArray(data.moods) && data.moods.length===4);
        for (const item of data.moods) {
            requireField(Array.isArray(item) && item.length===2);
            const [action,text] = item;
            requireField(bounded(action,4) && words(text) && (action===4)===!!text);
        }
        for (const item of rows) {
            requireField(Array.isArray(item) && item.length===4);
            const [mood,visit,voice,text] = item;
            requireField(bounded(mood,4) && bounded(visit,3) && bounded(voice,3) && words(text));
            requireField(text || (mood===4 && !visit && !voice));
        }
    }
    return data;
}

export function captureLesson(id,format) {
    let buffer;
    return byte => {
        if (byte===210) { buffer=[]; return; }
        if (!buffer) return;
        if (byte!==212) {
            requireField(buffer.length<270);
            buffer.push(byte);
            return;
        }
        if (!buffer.length) return {unavailable:true};
        const data={format,activity:id,items:[]};
        if (id==='rivergame') data.items.push(buffer);
        else {
            const read = () => {
                const n=buffer.indexOf(0);
                requireField(n>=0 && n<=34);
                const text=String.fromCharCode(...buffer.splice(0,n));
                buffer.shift();
                return text;
            };
            data.voice=buffer.shift();
            data.moods=Array.from({length:4},()=>[buffer.shift(),read()]);
            data.items=Array.from({length:3},()=>[buffer.shift(),buffer.shift(),buffer.shift(),read()]);
            requireField(!buffer.length);
        }
        return checkLesson(data);
    };
}

const writers={
    rivergame:`IF riverPage%=7 THEN VDU 1,212:ENDPROC
IF riverPage%=6 THEN
  VDU 1,draftStart%,1,draftGoal%,1,draftRules%
ELSE
  VDU 1,riverStart%,1,riverGoal%,1,riverRules%
ENDIF`,
    greeter:`LOCAL row%
IF greeterSlot%<0 THEN VDU 1,212:ENDPROC
VDU 1,style%(greeterSlot%)
FOR row%=greeterSlot%*4 TO greeterSlot%*4+3
  VDU 1,reply%(row%)
  PROCsendReply(custom$(row%))
NEXT
FOR row%=greeterSlot%*3 TO greeterSlot%*3+2
  VDU 1,ifMood%(row%),1,ifVisit%(row%),1,ifVoice%(row%)
  PROCsendReply(say$(row%))
NEXT`
};
const greeting=`
DEF PROCsendReply(reply$)
LOCAL j%
IF LEN(reply$)>0 THEN
  FOR j%=1 TO LEN(reply$)
    VDU 1,ASC(MID$(reply$,j%,1))
  NEXT
ENDIF
VDU 1,0
ENDPROC
`;

// Never interpolate user text into the listing. Short CHR$ groups keep
// quotes, colons, commas and even BASIC keywords literal at every length.
function append(line,target,text) {
    for (let i=0;i<text.length;i+=10) {
        line.push(target+'+='+[...text.slice(i,i+10)].map(c=>'CHR$('+c.charCodeAt(0)+')').join('+'));
    }
}
function restore(data) {
    if (data.activity==='rivergame') {
        const [start,goal,mask]=data.items[0];
        return `PROCriverDesign
draftStart%=${start}:draftGoal%=${goal}:draftRules%=${mask}
PROCriverCheck`;
    }
    // Bind to the first chosen visitor once. No name, visits, separate
    // greeting, points or current puzzle answer travels with a download.
    const line=['PRIVATE loaded%','IF loaded% ENDPROC','loaded%=TRUE','style%(greeterSlot%)='+data.voice];
    data.moods.forEach(([action,text],i)=>{
        line.push('reply%(greeterSlot%*4+'+i+')='+action);
        append(line,'custom$(greeterSlot%*4+'+i+')',text);
    });
    data.items.forEach(([mood,visit,voice,text],i)=>{
        const index='(greeterSlot%*3+'+i+')';
        line.push('ifMood%'+index+'='+mood,'ifVisit%'+index+'='+visit,'ifVoice%'+index+'='+voice);
        append(line,'say$'+index,text);
    });
    return line.join('\n');
}

export function lessonSource(source,id,data) {
    requireField(source.includes('REM WORK LOAD') && source.match(/REM WORK SAVE/g)?.length===(id==='greeter'?2:1));
    source=source.replaceAll('REM WORK SAVE','IF key$=CHR$(31) THEN PROCsaveWork:key$=""');
    if (data) source=source.replace('REM WORK LOAD','PROCopenWork')+'\nDEF PROCopenWork\n'+restore(data)+'\nENDPROC\n';
    return source+'\nDEF PROCsaveWork\nVDU 1,210\n'+writers[id]+'\nVDU 1,212\nENDPROC\n'+(id==='greeter'?greeting:'');
}
