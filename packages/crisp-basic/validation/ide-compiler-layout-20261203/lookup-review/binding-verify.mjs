import {bindingCases} from './binding-cases.mjs';
import {createNativeSession} from '/home/agent/crispbasic-ide-20261203/src/native-session.mjs';
import {createWasmSession} from '/home/agent/crispbasic-ide-20261203/src/wasm-session.mjs';
import {compileSource,CompileError} from '/home/agent/crispbasic-ide-20261203/src/compiler/index.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const root='/home/agent/crispbasic-ide-20261203';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sourceInputs=['src/compiler/index.mjs','src/compiler/runtime.mjs','src/source.mjs'].map(path=>({path,sha256:hash(readFileSync(root+'/'+path))}));
const saved='/home/agent/ide-numeric-error-review/binding-reference-results.json';
const references=existsSync(saved)?JSON.parse(readFileSync(saved)):[];
const results=[];
for(const fixture of bindingCases) {
 let refs=references.find(x=>x.name===fixture.name)?.refs;
 if(!fixture.refusal&&!refs) {
  refs={};
  for(const [name,createSession] of [['native',()=>createNativeSession({executable:'/workspace/scratch/5c4d9f5f7de0/crispbasic/.build/crispbasic-native',timeoutMs:1000})],['wasm',()=>createWasmSession()]]) {
   const session=createSession();try {const r=await session.run(fixture.source,{filename:fixture.name+'.bas'});refs[name]={status:r.status,text:r.text,error:r.error,exitCode:r.exitCode};} finally{await session.dispose();}
  }
  references.push({...fixture,refs});writeFileSync(saved,JSON.stringify(references,null,2)+'\n');
 }
 if(process.argv.includes('--references-only')) {if(refs)console.log(JSON.stringify({name:fixture.name,refs}));continue;}
 for(const profile of ['native-bbcsdl','binary64']) {
  let emitted;
  try{emitted=compileSource(fixture.source,{numericProfile:profile,filename:fixture.name+'.bas'});}
  catch(e){if(!(e instanceof CompileError))throw e;results.push({name:fixture.name,profile,compileRefused:true,code:e.code,line:e.line,basicLine:e.basicLine,column:e.column,message:e.message});continue;}
  const dir=mkdtempSync('/home/agent/ide-numeric-error-review/tmp/binding-');
  try {
   const c=join(dir,'fixture.c'),bin=join(dir,'fixture');writeFileSync(c,emitted.c);
   const sanitized=['nested-local-restores-data-without-error-handlers','private-retains-values-and-restores-caller','parameter-and-local-aliases-restore-without-error-handlers'].includes(fixture.name);
   const build=spawnSync('gcc',['-std=c99','-pedantic-errors','-O1',...(sanitized?['-g','-fsanitize=address,undefined','-fno-sanitize-recover=all']:[]),c,'-lm','-o',bin],{encoding:'utf8',timeout:30000});
   if(build.status!==0)throw new Error(build.stderr||String(build.error));
   const run=spawnSync(bin,[],{encoding:'latin1',timeout:2000,env:{...process.env,...(sanitized?{ASAN_OPTIONS:'detect_leaks=0'}:{})}});
   const ref=refs?.[profile==='native-bbcsdl'?'native':'wasm'];
   const matched=fixture.refusal?run.status===1&&run.stdout===fixture.output&&/^BASIC line [0-9]+: unsupported-structure-binding: undimensioned LOCAL structure; DIM it before use\n$/.test(run.stderr):ref.status==='completed'&&run.status===0&&run.stdout===ref.text&&run.stderr==='';
   results.push({name:fixture.name,profile,cSha256:hash(emitted.c),sanitized,expectedRuntimeRefusal:!!fixture.refusal,matched,reference:ref,compiled:{status:run.status,stdout:run.stdout,stderr:run.stderr}});
  }finally{rmSync(dir,{recursive:true,force:true});}
  writeFileSync('/home/agent/ide-numeric-error-review/binding-results.json',JSON.stringify({sourceInputs,results},null,2)+'\n');
 }
}
if(!process.argv.includes('--references-only')) {
 writeFileSync('/home/agent/ide-numeric-error-review/binding-results.json',JSON.stringify({sourceInputs,results},null,2)+'\n');
 console.log(JSON.stringify({sources:bindingCases.length,results:results.length,executions:results.filter(x=>!x.compileRefused).length,matched:results.filter(x=>x.matched).length,runtimeRefusals:results.filter(x=>x.expectedRuntimeRefusal&&x.matched).length,sanitized:results.filter(x=>x.sanitized).length,mismatches:results.filter(x=>!x.matched)},null,2));
}
