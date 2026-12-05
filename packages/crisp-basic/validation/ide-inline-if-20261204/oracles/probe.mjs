// Original behavioral probes, evaluated only in the locked interpreter.
import {createWasmSession, createNativeSession} from '../crispbasic/index.mjs';
import {writeFileSync} from 'node:fs';
const slash='\\';
const src=(...lines)=>lines.join('\n')+'\n';
export const cases=[];
const add=(id,lines)=>cases.push({id,source:src(...lines)});
for(const then of ['', 'THEN ']) for(const value of [0,1]) for(const withElse of [false,true]) {
 add(`simple-${then?'then':'bare'}-${value}-${withElse?'else':'noelse'}`,[
   'x%=1',`IF ${value}+${slash}`,`${slash}0 ${then}x%=2${withElse?' ELSE x%=3':''}`,'PRINT ;x%','PRINT "tail"','END']);
 for(const outer of [0,1]) add(`outer-${outer}-${then?'then':'bare'}-${value}-${withElse?'else':'noelse'}`,[
  'x%=1',`IF ${outer} THEN`,`IF ${value}+${slash}`,`${slash}0 ${then}x%=2${withElse?' ELSE x%=3':''}`,
  'PRINT "outer body"','ELSE','PRINT "outer no"','ENDIF','PRINT ;x%','PRINT "tail"','END']);
}
for(const value of [0,1]) add(`many-body-${value}`,[
 'x%=1',`IF ${value}+${slash}`,`${slash}0 THEN x%=2:PRINT "body":x%+=3 ELSE x%=9:PRINT "else"`,'PRINT ;x%','END']);
for(const value of [0,1]) add(`numeric-member-${value}`,[
 'DIM pal{0%(2)}','pal.0%(1)=7',`IF ${value}+${slash}`,`${slash}pal.0%(1)=8 pal.0%(2)=9`,'PRINT ;pal.0%(1);":";pal.0%(2)','END']);
for(const value of [0,1]) add(`nested-inline-${value}`,[
 `IF ${value}+${slash}`,`${slash}0 THEN IF 0 THEN PRINT "bad" ELSE PRINT "nested no" ELSE PRINT "last"`,'PRINT "tail"','END']);
for(const value of [0,1]) add(`bare-empty-${value}`,[`IF ${value}+${slash}`,`${slash}0`,'PRINT "tail"','END']);
for(const [id,parts] of [
 ['div-before',['1 DIV 0','+1']],['div-after',['1 DIV','0']],['missing-before',['missing%','+1']],
 ['missing-after',['1+','missing%']],['string-truth',['"a"+','"b"']],['body-error',['1+','0 THEN PRINT ;missing%']],
 ['body-skipped-error',['0+','0 THEN PRINT ;missing%']]]) {
 add(`error-${id}`,['10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`20 IF ${parts[0]}${slash}`,`70 ${slash}${parts[1]}${id.startsWith('body-')?'':' THEN PRINT "wrong"'}`,'90 PRINT "tail"','100 END']);
}
add('arguments-order',[
 'calls%=0',`IF FNjoin(FNarg(1),${slash}`,`${slash}FNarg(2),${slash}`,`${slash}FNarg(3))=123 PRINT "yes":PRINT ;calls% ELSE PRINT "no"`,
 'PRINT "tail"','END','DEF FNarg(n%)','calls%+=1','PRINT "arg:";n%','=n%','DEF FNjoin(a%,b%,c%)=a%*100+b%*10+c%']);
for(const needle of [7,8]) add(`return-search-${needle}`,[
 'DIM values%(2)','values%()=4,7,9:found%=-1:flags%=&30007',`IF NOT FNsearch(values%(),${slash}`,`${slash}${needle},found%) flags% AND= &30000`,
 'PRINT ;found%;":";flags%;":";values%(1)','END','DEF FNsearch(a%(),needle%,RETURN index%)','LOCAL i%','index%=-1','FOR i%=0 TO DIM(a%(),1)',
 'IF a%(i%)=needle% THEN index%=i%','NEXT','=index%>=0']);
add('return-before-truth',[
 '10 result$="a"','20 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";result$:END',`30 IF FNchange$(result$,${slash}`,`80 ${slash}"b") PRINT "wrong"`,
 '90 END','200 DEF FNchange$(RETURN value$,suffix$)','210 value$+=suffix$','220 =value$']);
add('recursive',[
 'PRINT ;FNsum(4)','END','DEF FNsum(n%)',`IF n%>${slash}`,`${slash}0 THEN =n%+FNsum(n%-1) ELSE =0`]);
add('blank-record',['10 IF 1+'+slash,'','70 '+slash+'2=3 PRINT "yes"','100 PRINT "tail"','300 END']);
for(const value of [0,1])add(`marker-only-${value}`,[`10 IF ${value}+${slash}`,`20 ${slash}${slash}`,`70 ${slash}0 PRINT "yes" ELSE PRINT "no"`,'100 PRINT "tail"','200 END']);
for(const value of [0,1]) add(`body-continuation-${value}`,[`IF ${value}+${slash}`,`${slash}0 THEN PRINT "yes";${slash}`,`${slash}"end" ELSE PRINT "no"`,'PRINT "tail"','END']);
for(const value of [0,1]) add(`prefix-${value}`,[`x%=1:IF ${value}+${slash}`,`${slash}0 x%=2 ELSE x%=3`,'PRINT ;x%','END']);
for(const value of [0,1]) add(`nested-prefix-${value}`,[`IF ${value} THEN IF 0+${slash}`,`${slash}0 PRINT "yes" ELSE PRINT "no"`,'PRINT "tail"','END']);
for(const line of [50,90]) add(`jump-${line}`,['10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`20 GOTO ${line}`,`30 IF 0+${slash}`,`50 ${slash}0+${slash}`,`90 ${slash}0 PRINT "yes" ELSE PRINT "no"`,'100 PRINT "tail"','200 END']);
const backend=process.argv[2]||'wasm';
const output=[];
for(const c of cases){
 const session=backend==='native'?createNativeSession({timeoutMs:1000}):createWasmSession({timeoutMs:1000});
 let r;
 try{r=await session.run(c.source,{filename:`inline-${c.id}.bas`});}catch(e){r={error:{message:String(e)}};}finally{await session.dispose();}
 output.push({...c,result:{status:r.status,output:Buffer.from(r.output||[]).toString('latin1'),error:r.error}});
 console.log(JSON.stringify({id:c.id,...output.at(-1).result}));
 writeFileSync(new URL(`./${backend}-probes.json`,import.meta.url),JSON.stringify(output,null,2)+'\n');
}
