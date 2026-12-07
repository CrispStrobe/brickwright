import {createNativeSession} from '/home/agent/crispbasic-ide-20261203/src/native-session.mjs';
import {createWasmSession} from '/home/agent/crispbasic-ide-20261203/src/wasm-session.mjs';
import {writeFileSync} from 'node:fs';
const cases=[
['scalar-space-dot','a=2\nPRINT ;a .5\n'],['scalar-adjacent-dot','a=2\nPRINT ;a.5\n'],
['fn-bare-adjacent-dot','PRINT ;FNv.5\nEND\nDEF FNv=2\n'],['fn-call-adjacent-dot','PRINT ;FNv().5\nEND\nDEF FNv()=2\n'],
['parenthesis-adjacent-dot','a=2\nPRINT ;(a).5\n'],
['member-space-before-dot','DIM a{5}\na.5=7\nPRINT ;a .5\n'],['member-space-after-dot','DIM a{5}\na.5=7\nPRINT ;a. 5\n'],
['member-zero-space-after-dot','DIM a{0%}\na.0%=7\nPRINT ;a. 0%\n'],
['member-close-braces','DIM a{0%}\na.0%=7\nPRINT ;a{}.0%\n'],
['member-close-braces-spaced','DIM a{0%}\na.0%=7\nPRINT ;a{} .0%\n'],
['member-close-braces-nested','DIM a{0{1%}}\na.0.1%=7\nPRINT ;a.0{}.1%\n'],
['member-scalar-mixed-print','DIM a{5}\na.5=7:a=2\nPRINT ;a.5;":";a .5\n'],
['member-double-index','DIM a{(1) 0%}\na{(1)}.0%=7\nPRINT ;a{(1)}.0%\n']
];
const results=[];
for(const [name,source] of cases) {
 const refs={};
 for(const [name,createSession] of [['native',()=>createNativeSession({executable:'/workspace/scratch/5c4d9f5f7de0/crispbasic/.build/crispbasic-native',timeoutMs:1000})],['wasm',()=>createWasmSession()]]) {
  const session=createSession();try {const r=await session.run(source,{filename:'dots.bas'});refs[name]={status:r.status,text:r.text,error:r.error,exitCode:r.exitCode};} finally{await session.dispose();}
 }
 const result={name,source,refs};results.push(result);writeFileSync('/home/agent/ide-numeric-error-review/dot-results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(result));
}
