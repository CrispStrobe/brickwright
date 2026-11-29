import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createNativeSession, createWasmSession} from '../../src/index.mjs';
const root=fileURLToPath(new URL('.',import.meta.url));
const referenceRoot=fileURLToPath(new URL('../../',import.meta.url));
const compilerRoot='/workspace/scratch/7a1e03658cc1/brickwright-race/fn-result-fix/repo/';
const cases=JSON.parse(readFileSync(root+'cases.json','utf8'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
process.env.TMPDIR=root+'tmp';mkdirSync(root+'tmp',{recursive:true});mkdirSync(root+'generated',{recursive:true});
if(process.argv.includes('--reference-only')){
 const results=[];
 for(const entry of cases){
  const row={...entry,backends:[]};
  for(const backend of ['native','wasm']){
   const session=backend==='native'?createNativeSession({executable:referenceRoot+'.build/crispbasic-native',timeoutMs:3000}):createWasmSession({moduleURL:pathToFileURL(referenceRoot+'.build/wasm/crispbasic.mjs'),timeoutMs:3000});
   try{const r=await session.run(entry.source,{filename:entry.name+'.bas'});row.backends.push({backend,reference:{status:r.status,text:r.text,error:r.error}});}
   finally{await session.dispose();}
  }
  results.push(row);console.log(JSON.stringify(row));writeFileSync(root+'references.json',JSON.stringify({upstreamInterpreterCommit:'6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f',casesSha256:digest(readFileSync(root+'cases.json')),cases:results},null,2)+'\n');
 }
}else{
 const startHash=digest(readFileSync(compilerRoot+'src/compiler/index.mjs'));
 const {compileSource}=await import(pathToFileURL(compilerRoot+'src/compiler/index.mjs'));
 const references=JSON.parse(readFileSync(root+'references.json','utf8'));
 assert.equal(references.casesSha256,digest(readFileSync(root+'cases.json')));
 const results=[];
 for(const entry of references.cases){
  const row={name:entry.name,source:entry.source,expected:entry.expected,backends:[]};
  for(const prior of entry.backends){
   const backend=prior.backend;let compiled;
   try{
    const generated=compileSource(entry.source,{filename:entry.name+'.bas',numericProfile:backend==='native'?'native-bbcsdl':'binary64'});
    const path=root+'generated/'+entry.name+'-'+backend;writeFileSync(path+'.c',generated.c);
    const build=spawnSync('gcc',['-std=c99','-pedantic-errors','-O1',path+'.c','-lm','-o',path],{encoding:'utf8',timeout:30000});
    assert.equal(build.status,0,build.stderr);
    const run=spawnSync(path,[],{encoding:'latin1',timeout:3000});
    compiled={status:run.status,text:run.stdout,stderr:run.stderr,error:run.error?.message,cSha256:digest(generated.c)};
   }catch(e){
    if(e.name!=='CompileError')throw e;
    compiled={status:'refused',code:e.code,line:e.line,basicLine:e.basicLine,error:e.message};
   }
   let verified=false;
   if(entry.expected==='refusal'){assert.equal(compiled.status,'refused');verified=true;}
   else if(entry.expected==='safe-refusal-or-parity'&&compiled.status==='refused'){verified=true;}
   else{
    assert.notEqual(compiled.status,'refused',JSON.stringify({name:entry.name,backend,compiled}));
    assert.equal(compiled.text,prior.reference.text,JSON.stringify({name:entry.name,backend,reference:prior.reference,compiled}));
    if(prior.reference.status==='completed'){assert.equal(compiled.status,0);assert.equal(compiled.stderr,'');}
    else{assert.equal(prior.reference.status,'error');assert.equal(compiled.status,1);assert.match(compiled.stderr,new RegExp('^BASIC line '+prior.reference.error.line+':'));}
    verified=true;
   }
   row.backends.push({...prior,compiled,verified});
  }
  results.push(row);console.log(JSON.stringify(row));writeFileSync(root+'results.json',JSON.stringify({compilerSha256:startHash,referenceReceiptSha256:digest(readFileSync(root+'references.json')),cases:results},null,2)+'\n');
 }
 assert.equal(digest(readFileSync(compilerRoot+'src/compiler/index.mjs')),startHash,'compiler source changed during review');
 console.log(JSON.stringify({cases:results.length,backendComparisons:results.length*2,verified:true,compilerSha256:startHash}));
}
