import {createNativeSession} from '/home/agent/crispbasic-ide-20261203/src/native-session.mjs';
import {createWasmSession} from '/home/agent/crispbasic-ide-20261203/src/wasm-session.mjs';
import {writeFileSync} from 'node:fs';
const source=(...lines)=>lines.join('\n')+'\n';
const cases=[];
for (const n of ['x','0']) {
 for(const reverse of [false,true]) {
  cases.push({name:`${n}-scalar-array-order-${reverse}`,source:source(`DIM a{${reverse?`${n}%(1),${n}%`:`${n}%,${n}%(1)`}}`,'ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`a.${n}%=5:a.${n}%(1)=9`,`PRINT ;a.${n}%;":";a.${n}%(0);":";a.${n}%(1)`)});
  cases.push({name:`${n}-scalar-substruct-order-${reverse}`,source:source(`DIM a{${reverse?`${n}{field%},${n}`:`${n},${n}{field%}`}}`,'ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`a.${n}=5:a.${n}.field%=9`,`PRINT ;a.${n};":";a.${n}.field%`)});
  cases.push({name:`${n}-scalar-stringarray-order-${reverse}`,source:source(`DIM a{${reverse?`${n}$(1),${n}$`:`${n}$,${n}$(1)`}}`,'ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`a.${n}$="v":a.${n}$(1)="w"`,`PRINT ;a.${n}$;":";a.${n}$(0);":";a.${n}$(1)`)});
 }
 cases.push({name:`${n}-both-scalar-shapes`,source:source(`DIM a{${n},${n}%,${n}$}`,'ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`a.${n}=5:a.${n}%=9:a.${n}$="v"`,`PRINT ;a.${n};":";a.${n}%;":";a.${n}$`)});
}
const results=[];
for(const fixture of cases) {
 const refs={};
 for(const [name,createSession] of [['native',()=>createNativeSession({executable:'/workspace/scratch/5c4d9f5f7de0/crispbasic/.build/crispbasic-native',timeoutMs:1000})],['wasm',()=>createWasmSession()]]) {
  const session=createSession();try {const r=await session.run(fixture.source,{filename:fixture.name+'.bas'});refs[name]={status:r.status,text:r.text,error:r.error,exitCode:r.exitCode};} finally{await session.dispose();}
 }
 const result={...fixture,refs};results.push(result);writeFileSync('/home/agent/ide-numeric-error-review/shape-results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(result));
}
