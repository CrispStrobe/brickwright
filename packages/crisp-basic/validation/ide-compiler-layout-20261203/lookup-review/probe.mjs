import {createNativeSession} from '/home/agent/crispbasic-ide-20261203/src/native-session.mjs';
import {createWasmSession} from '/home/agent/crispbasic-ide-20261203/src/wasm-session.mjs';
import {compileSource,CompileError} from '/home/agent/crispbasic-ide-20261203/src/compiler/index.mjs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
const root='/home/agent/crispbasic-ide-20261203';
const native='/workspace/scratch/5c4d9f5f7de0/crispbasic/.build/crispbasic-native';
const source=(...lines)=>lines.join('\n')+'\n';
const trapped=(declaration,statement)=>source('10 '+declaration,'30 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END','90 '+statement,'100 END');
const cases=[];
for(const name of ['x','0']) {
 const other=name==='0'?'1':'y';
 for(const [suffix,op] of [['%','read'],['$','read'],['%','write'],['$','write'],['%','data'],['$','data']]) {
  const member='a.'+other+suffix;
  const statement=op==='read'?'PRINT '+member:op==='write'?member+'='+(suffix==='$'?'"v"':'7'):'READ '+member;
  cases.push({name:`missing-${name==='0'?'numeric':'named'}-${suffix}-${op}`,source:trapped(`DIM a{${name}%}`,statement)+(op==='data'?'110 DATA 7\n':'')});
 }
 cases.push({name:`missing-${name}-nested-leaf`,source:trapped(`DIM a{${name}{present%}}`,`PRINT a.${name}.missing%`)});
 cases.push({name:`missing-${name}-nested-root`,source:trapped(`DIM a{${name}{present%}}`,`PRINT a.${other}.missing%`)});
 cases.push({name:`missing-${name}-array`,source:trapped(`DIM a{${name}%(1)}`,`PRINT a.${other}%(0)`)});
 cases.push({name:`missing-${name}-array-with-side-effect`,source:trapped(`DIM a{${name}%(1)}`,`PRINT a.${other}%(FNside)`)+source('120 DEF FNside','130 PRINT "side"','140 =0')});
 cases.push({name:`missing-${name}-entire-struct`,source:trapped('REM no structure declaration',`PRINT a.${name}%`)});
 cases.push({name:`missing-${name}-after-local`,source:source('10 PROCtest','20 END','30 DEF PROCtest','40 LOCAL a{}','50 ON ERROR LOCAL PRINT ;ERR;":";ERL;":";REPORT$:ENDPROC',`90 PRINT a.${name}%`,'100 ENDPROC')});
 cases.push({name:`primitive-${name}-as-nested`,source:trapped(`DIM a{${name}%}`,`PRINT a.${name}%.x%`)});
 cases.push({name:`primitive-untyped-${name}-as-nested`,source:trapped(`DIM a{${name}}`,`PRINT a.${name}.x%`)});
 cases.push({name:`array-${name}-as-scalar`,source:trapped(`DIM a{${name}%(1)}`,`PRINT a.${name}%`)});
 cases.push({name:`scalar-${name}-as-array`,source:trapped(`DIM a{${name}%}`,`PRINT a.${name}%(0)`)});
}
const results=[];
for(const fixture of cases) {
 const refs={};
 for(const [name,createSession] of [['native',()=>createNativeSession({executable:native,timeoutMs:1000})],['wasm',()=>createWasmSession()]]) {
  const session=createSession();
  try {const r=await session.run(fixture.source,{filename:fixture.name+'.bas'});refs[name]={status:r.status,text:r.text,error:r.error,exitCode:r.exitCode};}
  finally {await session.dispose();}
 }
 const compiled={};
 for(const profile of ['native-bbcsdl','binary64']) {
  let emitted;
  try {emitted=compileSource(fixture.source,{numericProfile:profile,filename:fixture.name+'.bas'});}
  catch(e) {if(!(e instanceof CompileError))throw e;compiled[profile]={refused:true,code:e.code,line:e.line,basicLine:e.basicLine,column:e.column,message:e.message};continue;}
  const dir=mkdtempSync('/home/agent/ide-numeric-error-review/tmp/candidate-');
  try {
   const c=join(dir,'fixture.c'),bin=join(dir,'fixture');writeFileSync(c,emitted.c);
   const built=spawnSync('gcc',['-std=c99','-pedantic-errors','-O1',c,'-lm','-o',bin],{encoding:'utf8',timeout:30000});
   if(built.status!==0)throw new Error(built.stderr||String(built.error));
   const run=spawnSync(bin,[],{encoding:'latin1',timeout:1000});
   compiled[profile]={status:run.status,stdout:run.stdout,stderr:run.stderr,matched:run.status===0&&run.stdout===refs[profile==='native-bbcsdl'?'native':'wasm'].text};
  }finally{rmSync(dir,{recursive:true,force:true});}
 }
 const result={...fixture,refs,compiled};results.push(result);writeFileSync('/home/agent/ide-numeric-error-review/results.json',JSON.stringify(results,null,2)+'\n');
 console.log(JSON.stringify({name:fixture.name,refs,compiled}));
}
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
writeFileSync('/home/agent/ide-numeric-error-review/provenance.json',JSON.stringify({commit:spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout.trim(),native:{path:native,sha256:hash(native),receipt:JSON.parse(readFileSync(join(native,'..','native-build.json')))},wasm:{moduleSha256:hash(root+'/.build/wasm/crispbasic.mjs'),binarySha256:hash(root+'/.build/wasm/crispbasic.wasm'),receipt:JSON.parse(readFileSync(root+'/.build/wasm/build.json'))},sourceInputs:['src/compiler/index.mjs','src/compiler/runtime.mjs','src/source.mjs'].map(path=>({path,sha256:hash(root+'/'+path)}))},null,2)+'\n');
