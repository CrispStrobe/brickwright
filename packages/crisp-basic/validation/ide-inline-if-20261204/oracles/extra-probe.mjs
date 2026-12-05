// Independent interpreter-only probes for continued inline IF boundary cases.
import {createWasmSession,createNativeSession} from '../crispbasic/index.mjs';
import {writeFileSync} from 'node:fs';
const slash='\\', source=(...lines)=>lines.join('\n')+'\n', cases=[];
const add=(id,...lines)=>cases.push({id,source:source(...lines)});
for(const outer of [0,1]) add(`skip-call-${outer}`,
 'calls%=0',`IF ${outer} THEN`,`IF FNarg(1)+${slash}`,`${slash}FNarg(2)=3 PRINT "yes" ELSE PRINT "no"`,
 'PRINT "body"','ELSE','PRINT "outer no"','ENDIF','PRINT ;calls%','END','DEF FNarg(n%)','calls%+=1','PRINT "arg:";n%','=n%');
for(const outer of [0,1]) add(`continued-outer-${outer}`,
 `IF ${outer}+${slash}`,`${slash}0 THEN`,`IF 0+${slash}`,`${slash}0 PRINT "wrong" ELSE PRINT "inner no"`,
 'PRINT "outer body"','ELSE','PRINT "outer no"','ENDIF','PRINT "tail"','END');
add('string-expression','s$="a"',`IF (s$+${slash}`,`${slash}"b")="ab" s$+="c":PRINT s$ ELSE PRINT "wrong"`,'END');
add('fractional','IF 0.5+'+slash,slash+'0 PRINT "wrong" ELSE PRINT "zero"','IF -1.5+'+slash,slash+'0 PRINT "nonzero" ELSE PRINT "wrong"','END');
add('loop','total%=0','FOR i%=0 TO 3',`IF i%+${slash}`,`${slash}0 total%+=i% ELSE total%+=10`,'NEXT','PRINT ;total%','END');
add('proc-body',`IF 1+${slash}`,`${slash}0 PROCbody("a"):PROCbody("b") ELSE PRINT "wrong"`,'END','DEF PROCbody(s$)','PRINT s$','ENDPROC');
add('dim-body','n%=2',`IF 1+${slash}`,`${slash}0 THEN DIM a%(n%):a%(2)=7 ELSE PRINT "wrong"`,'PRINT ;a%(2)','END');
add('return-error','10 result%=1','20 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";result%:END',`30 IF FNchange(result%,${slash}`,`80 ${slash}2) PRINT ;missing%`,'90 END','200 DEF FNchange(RETURN value%,n%)','210 value%+=n%','220 =1');
add('callee-error','10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`20 IF FNbad(1,${slash}`,`70 ${slash}2) PRINT "wrong"`,'80 END','200 DEF FNbad(a%,b%)','210 =1 DIV 0');
add('callee-return-caller-error','10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`20 IF FNok(1,${slash}`,`70 ${slash}2) DIV 0 PRINT "wrong"`,'80 END','200 DEF FNok(a%,b%)=a%+b%');
add('early-missing-with-call','10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`20 IF missing%+${slash}`,`70 ${slash}FNside PRINT "wrong"`,'80 END','200 DEF FNside','210 PRINT "wrong side"','220 =1');
add('marker-only','10 IF 1+'+slash,'20 '+slash+slash,'30 '+slash+slash,'90 '+slash+'0 PRINT "yes" ELSE PRINT "no"','100 PRINT "tail"','200 END');
add('computed-entry-first','10 n%=50:GOTO n%','20 PRINT "wrong"','30 END','50 IF 0+'+slash,'70 '+slash+'0 PRINT "wrong" ELSE PRINT "no"','90 PRINT "tail"','100 END');
add('literal-entry-first','10 GOTO 50','20 PRINT "wrong"','30 END','50 IF 1+'+slash,'70 '+slash+'0 PRINT "yes" ELSE PRINT "wrong"','90 PRINT "tail"','100 END');
add('jump-body','10 IF 1+'+slash,'70 '+slash+'0 THEN GOTO 150 ELSE PRINT "wrong"','90 PRINT "wrong"','100 END','150 PRINT "jumped"','200 END');
add('gosub-body','10 IF 1+'+slash,'70 '+slash+'0 GOSUB 150 ELSE PRINT "wrong"','90 PRINT "tail"','100 END','150 PRINT "sub"','160 RETURN');
add('return-body','10 GOSUB 100','20 PRINT "tail"','30 END','100 IF 1+'+slash,'150 '+slash+'0 PRINT "sub":RETURN ELSE PRINT "wrong"','200 END');
add('on-body','n%=1',`IF 1+${slash}`,`${slash}0 ON n% PROCbody ELSE PRINT "wrong"`,'PRINT "tail"','END','DEF PROCbody','PRINT "proc"','ENDPROC');
add('literal-number-then','10 IF 1+'+slash,'70 '+slash+'0 THEN 150 ELSE PRINT "wrong"','90 PRINT "wrong"','100 END','150 PRINT "jumped"','200 END');
for(const value of [0,1]) add(`then-before-join-${value}`,`IF ${value} THEN ${slash}`,`${slash}PRINT "yes" ELSE PRINT "no"`,'PRINT "tail"','END');
for(const value of [0,1]) add(`condition-end-before-join-${value}`,`IF ${value}${slash}`,`${slash}PRINT "yes" ELSE PRINT "no"`,'PRINT "tail"','END');
for(const value of [0,1]) add(`colon-after-condition-${value}`,`IF ${value}+${slash}`,`${slash}0:PRINT "yes" ELSE PRINT "no"`,'PRINT "tail"','END');
for(const value of [0,1]) add(`body-nested-block-${value}`,`IF ${value}+${slash}`,`${slash}0 THEN IF 0 THEN`,'PRINT "wrong"','ELSE','PRINT "inner no"','ENDIF','PRINT "tail"','END');
const backend=process.argv[2]||'wasm', output=[];
for(const c of cases){const session=backend==='native'?createNativeSession({timeoutMs:1000}):createWasmSession({timeoutMs:1000});let r;try{r=await session.run(c.source,{filename:`inline-extra-${c.id}.bas`});}catch(e){r={error:{message:String(e)}};}finally{await session.dispose();}output.push({...c,result:{status:r.status,output:Buffer.from(r.output||[]).toString('latin1'),error:r.error}});console.log(JSON.stringify({id:c.id,...output.at(-1).result}));writeFileSync(new URL(`./${backend}-extra-probes.json`,import.meta.url),JSON.stringify(output,null,2)+'\n');}
