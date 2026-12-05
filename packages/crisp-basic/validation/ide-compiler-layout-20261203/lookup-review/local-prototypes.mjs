import {createNativeSession} from '/home/agent/crispbasic-ide-20261203/src/native-session.mjs';
import {createWasmSession} from '/home/agent/crispbasic-ide-20261203/src/wasm-session.mjs';
import {writeFileSync} from 'node:fs';
const cases=[];
for(const statement of ['DIM a{}=p{}','DIM a{(1)}=p{}','DIM a{0{}=p{}}','DIM a{}=p.0{}','DIM a{(1)}=p.0{}','DIM a{0{}=p.0{}}'])
cases.push({name:statement,source:['10 PROCtest','20 END','30 DEF PROCtest','40 LOCAL p{}','50 ON ERROR LOCAL PRINT ;ERR;":";ERL;":";REPORT$:ENDPROC','90 '+statement,'100 ENDPROC'].join('\n')+'\n'});
const results=[];
for(const fixture of cases) {
 const refs={};
 for(const [name,createSession] of [['native',()=>createNativeSession({executable:'/workspace/scratch/5c4d9f5f7de0/crispbasic/.build/crispbasic-native',timeoutMs:1000})],['wasm',()=>createWasmSession()]]) {
  const session=createSession();try {const r=await session.run(fixture.source,{filename:'local-prototypes.bas'});refs[name]={status:r.status,text:r.text,error:r.error,exitCode:r.exitCode};} finally{await session.dispose();}
 }
 const result={...fixture,refs};results.push(result);writeFileSync('/home/agent/ide-numeric-error-review/local-prototype-results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(result));
}
