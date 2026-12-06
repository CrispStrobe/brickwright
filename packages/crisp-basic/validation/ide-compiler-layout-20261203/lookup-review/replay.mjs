import {compileSource,CompileError} from '/home/agent/crispbasic-ide-20261203/src/compiler/index.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const root='/home/agent/crispbasic-ide-20261203';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sourceInputs=['src/compiler/index.mjs','src/compiler/runtime.mjs','src/source.mjs'].map(path=>({path,sha256:hash(readFileSync(root+'/'+path))}));
const base=JSON.parse(readFileSync('/home/agent/ide-numeric-error-review/results.json'));
const shapes=JSON.parse(readFileSync('/home/agent/ide-numeric-error-review/shape-results.json'));
const dots=JSON.parse(readFileSync('/home/agent/ide-numeric-error-review/dot-results.json')).filter(x=>x.refs.native.status==='completed'&&x.refs.wasm.status==='completed');
const cases=[...base,...shapes,...dots];
const results=[];
for(const fixture of cases) for(const profile of ['native-bbcsdl','binary64']) {
 let emitted;
 try{emitted=compileSource(fixture.source,{numericProfile:profile,filename:fixture.name+'.bas'});}
 catch(e){if(!(e instanceof CompileError))throw e;results.push({name:fixture.name,profile,refused:true,code:e.code,line:e.line,basicLine:e.basicLine,column:e.column,message:e.message});continue;}
 const dir=mkdtempSync('/home/agent/ide-numeric-error-review/tmp/replay-');
 try {
 const c=join(dir,'fixture.c'),bin=join(dir,'fixture');writeFileSync(c,emitted.c);
 const build=spawnSync('gcc',['-std=c99','-pedantic-errors','-O1',c,'-lm','-o',bin],{encoding:'utf8',timeout:30000});
 if(build.status!==0)throw new Error(build.stderr||String(build.error));
 const run=spawnSync(bin,[],{encoding:'latin1',timeout:2000});
 const ref=fixture.refs[profile==='native-bbcsdl'?'native':'wasm'];
 results.push({name:fixture.name,profile,cSha256:hash(emitted.c),matched:ref.status==='completed'&&run.status===0&&run.stdout===ref.text&&run.stderr==='',reference:ref,compiled:{status:run.status,stdout:run.stdout,stderr:run.stderr}});
 }finally{rmSync(dir,{recursive:true,force:true});}
 writeFileSync('/home/agent/ide-numeric-error-review/replay-results.json',JSON.stringify({sourceInputs,results},null,2)+'\n');
}
writeFileSync('/home/agent/ide-numeric-error-review/replay-results.json',JSON.stringify({sourceInputs,results},null,2)+'\n');
console.log(JSON.stringify({sources:cases.length,results:results.length,executions:results.filter(x=>!x.refused).length,matched:results.filter(x=>x.matched).length,refused:results.filter(x=>x.refused).length,mismatches:results.filter(x=>!x.refused&&!x.matched)},null,2));
