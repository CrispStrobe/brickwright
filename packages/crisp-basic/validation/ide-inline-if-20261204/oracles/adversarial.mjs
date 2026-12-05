// Independent review: new source shapes versus both interpreters and C executions.
import {createNativeSession,createWasmSession} from '../crispbasic/index.mjs';
import {compileSource} from '../crispbasic/src/compiler/index.mjs';
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const slash='\\', source=(...lines)=>lines.join('\n')+'\n', cases=[];
const add=(id,...lines)=>cases.push({id,source:source(...lines)});
for(const v of [0,1]) for(const then of ['', 'THEN ']) {
 add(`multiple-else-${v}-${then.length}`,`IF ${v}+${slash}`,`${slash}0 ${then}PRINT "yes" ELSE PRINT "first" ELSE PRINT "second"`,'PRINT "tail"','END');
 add(`empty-else-${v}-${then.length}`,`IF ${v}+${slash}`,`${slash}0 ${then}PRINT "yes" ELSE`,'PRINT "tail"','END');
 add(`padded-colons-${v}-${then.length}`,`IF ${v}+${slash}`,`${slash}0 ${then} : : PRINT "yes" : : ELSE : PRINT "no" : : `,'PRINT "tail"','END');
 add(`no-space-${v}-${then.length}`,`IF ${v}+${slash}`,`${slash}0${then}PRINT "yes" ELSE PRINT "no"`,'PRINT "tail"','END');
}
for(const outer of [0,1]) for(const inner of [0,1]) {
 add(`in-outer-else-${outer}-${inner}`,`IF ${outer} THEN`,'PRINT "outer yes"','ELSE',`IF ${inner}+${slash}`,`${slash}0 PRINT "inner yes" ELSE PRINT "inner no"`,'PRINT "else tail"','ENDIF','PRINT "tail"','END');
 add(`nested-depth-${outer}-${inner}`,`IF ${outer} THEN`,'IF 1 THEN',`IF ${inner}+${slash}`,`${slash}0 PRINT "inner yes" ELSE PRINT "inner no"`,'ELSE','PRINT "wrong"','ENDIF','ELSE','PRINT "outer no"','ENDIF','PRINT "tail"','END');
}
add('not-split',`IF NOT${slash}`,`${slash}0 PRINT "yes" ELSE PRINT "no"`,'END');
add('unary-split',`IF -${slash}`,`${slash}1 PRINT "yes" ELSE PRINT "no"`,'END');
add('closing-paren-split',`IF (1+2${slash}`,`${slash})=3 PRINT "yes" ELSE PRINT "no"`,'END');
add('comparison-split',`IF 1+2=${slash}`,`${slash}3 PRINT "yes" ELSE PRINT "no"`,'END');
add('many-marker-joins',`10 IF 1${slash}`,`20 ${slash}${slash}`,`50 ${slash}${slash}`,`70 ${slash} PRINT "yes" ELSE PRINT "no"`,'100 END');
add('skipped-two-errors','IF 0 THEN',`IF missing%+${slash}`,`${slash}other% PRINT "wrong" ELSE PRINT "wrong"`,'ELSE','PRINT "outer no"','ENDIF','END');
add('record-error-after-op','10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`20 IF (1 DIV 0)${slash}`,`70 ${slash} PRINT "wrong"`,'90 END');
add('record-error-before-div','10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`20 IF (1 DIV${slash}`,`70 ${slash}0) PRINT "wrong"`,'90 END');
add('string-body-error','10 s$="a"','20 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";s$:END',`30 IF 1+${slash}`,`80 ${slash}0 THEN s$+="b":s$+=missing$`,'90 END');
add('else-body-error','10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`20 IF 0+${slash}`,`70 ${slash}0 PRINT "wrong" ELSE PRINT ;missing%`,'90 END');
add('else-function-error','10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',`20 IF 0+${slash}`,`70 ${slash}0 PRINT "wrong" ELSE PRINT ;FNbad`,'90 END','100 DEF FNbad','120 =1 DIV 0');
add('data-keyword-member','DIM r{THEN%,ELSE%}:r.THEN%=1:r.ELSE%=2',`IF r.THEN%+${slash}`,`${slash}r.ELSE%=3 r.ELSE%+=4 ELSE r.THEN%=7`,'PRINT ;r.THEN%;":";r.ELSE%','END');
// These must retain explicit refusals despite successful behavior in the references.
add('continued-body-assignment',`IF 0+${slash}`,`${slash}0 THEN n%=1+${slash}`,`${slash}2 ELSE PRINT "no"`,'PRINT "tail"','END');
add('continued-body-colon-before-last',`IF 0:${slash}`,`${slash}PRINT "yes" ELSE PRINT "no"`,'PRINT "tail"','END');
add('empty-true-else',`IF 0+${slash}`,`${slash}0 THEN ELSE PRINT "no"`,'PRINT "tail"','END');
add('no-body-only-colon',`IF 1+${slash}`,`${slash}0 THEN :`,'PRINT "tail"','END');
const folder=mkdtempSync(join(tmpdir(),'inline-adversary-')),results=[];
for(const c of cases){
 const entry={...c};
 for(const [backend,create,numericProfile] of [['native',createNativeSession,'native-bbcsdl'],['wasm',createWasmSession,'binary64']]) {
  const session=create({timeoutMs:1000});const r=await session.run(c.source,{filename:`adversarial-${c.id}.bas`});await session.dispose();
  const ref={status:r.status,output:Buffer.from(r.output).toString('latin1'),error:r.error};let compiled;
  try {const generated=compileSource(c.source,{numericProfile,filename:`adversarial-${c.id}.bas`});
   const path=join(folder,'program.c'),bin=join(folder,'program');writeFileSync(path,generated.c);
   const b=spawnSync('gcc',['-std=c99','-pedantic-errors','-O1','-fsanitize=undefined','-fno-sanitize-recover=all',path,'-lm','-o',bin],{timeout:30000,encoding:'utf8'});
   if(b.status!==0) throw new Error('C build failed:'+b.stderr);
   const run=spawnSync(bin,[],{timeout:1000});compiled={status:run.status,signal:run.signal,output:run.stdout.toString('latin1'),stderr:run.stderr.toString('latin1'),error:run.error};
  }catch(e){if(!e.code) throw e;compiled={refused:e.code,line:e.line,column:e.column,message:e.message};}
  entry[backend]={reference:ref,compiled};
 }
 const comparisons=['native','wasm'].map(b=>{const e=entry[b];return {backend:b,refused:e.compiled.refused??null,agreement:e.compiled.refused?null:e.reference.status==='completed'&&e.compiled.status===0&&e.reference.output===e.compiled.output&&e.compiled.stderr===''};});
 results.push(entry);writeFileSync(new URL('./adversarial-results.json',import.meta.url),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify({id:c.id,comparisons}));
}
rmSync(folder,{recursive:true,force:true});
