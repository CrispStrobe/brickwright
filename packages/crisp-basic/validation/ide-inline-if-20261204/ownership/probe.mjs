// Original continued inline-IF ownership probes. Interpreter anchors precede C.
import {createNativeSession,createWasmSession} from '../crispbasic/index.mjs';
import {compileSource} from '../crispbasic/src/compiler/index.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {spawnSync,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url)), repo=fileURLToPath(new URL('../crispbasic/',import.meta.url));
const slash='\\', source=(...lines)=>lines.join('\n')+'\n';
const cases=[];
for(const iterations of [1,25])for(const kind of ['success','outer-skip','truth-error','body-error']){
 const lines=['calls%=0:caught%=0',`FOR i%=1 TO ${iterations}:PROCp:NEXT`,'PRINT "done:";calls%;":";caught%','END','DEF PROCp','LOCAL s$','s$=STRING$(8,"a")'];
 if(kind.endsWith('error'))lines.push('ON ERROR LOCAL caught%+=1:PRINT ;ERR;":";REPORT$;":";s$:ENDPROC');
 if(kind==='outer-skip')lines.push('IF 0 THEN');
 lines.push('IF FNchange$(s$,'+slash);
 if(kind==='truth-error')lines.push(slash+'"b") PRINT "wrong"');
 else if(kind==='body-error')lines.push(slash+'"b")=STRING$(8,"a")+"b" PRINT s$+STRING$(8,"c")+missing$');
 else lines.push(slash+'"b")=STRING$(8,"a")+"b" PRINT s$ ELSE PRINT "wrong"');
 if(kind==='outer-skip')lines.push('ENDIF');
 lines.push('ENDPROC','DEF FNchange$(RETURN target$,tail$)','calls%+=1','target$+=tail$','=target$');
 cases.push({id:`${kind}-${iterations}`,kind,iterations,source:source(...lines)});
}
const report={schemaVersion:1,scope:'Local independent interpreter anchors and generated-C ownership under ASan+UBSan',head:execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),compilerInputs:['src/compiler/index.mjs','src/compiler/compact.mjs','src/compiler/runtime.mjs'].map(path=>({path,sha256:createHash('sha256').update(readFileSync(join(repo,path))).digest('hex')})),sanitizers:{flags:['-fsanitize=address,undefined','-fno-sanitize-recover=all'],environment:{ASAN_OPTIONS:'detect_leaks=0'},leakCheckerLimitation:'Default leak checker fails on a leak-free malloc/free control under this sandbox: preserved lsan-host-probe.stderr. Independent malloc/realloc/free counters compare 1 versus25 iterations.'},programs:[],allocationComparisons:[]};
// Lock independent observations before compiling any candidate source.
for(const c of cases){const entry={...c,references:[]};for(const [backend,create]of[['native',createNativeSession],['wasm',createWasmSession]]){const session=create();const r=await session.run(c.source,{filename:`inline-ownership-${c.id}.bas`});await session.dispose();entry.references.push({backend,status:r.status,output:Buffer.from(r.output).toString('latin1'),error:r.error});assert.equal(r.status,'completed',JSON.stringify(r));}assert.equal(entry.references[0].output,entry.references[1].output);report.programs.push(entry);writeFileSync(join(root,'reference-anchors.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({reference:c.id,output:entry.references[0].output}));}
const preamble='#include <stdlib.h>\nstatic void *tracked_malloc(size_t); static void *tracked_realloc(void *,size_t); static void tracked_free(void *);\n#define malloc tracked_malloc\n#define realloc tracked_realloc\n#define free tracked_free\n#define main cb_example_main\n';
const harness=`
#undef malloc
#undef realloc
#undef free
#undef main
static size_t live_allocations;
static void *tracked_malloc(size_t n) { void *p=malloc(n); if(p)++live_allocations; return p; }
static void *tracked_realloc(void *old,size_t n) {
 int had_old=old!=NULL; void *p=realloc(old,n);
 if(p&&!had_old)++live_allocations;
 else if(!p&&!n&&had_old)--live_allocations;
 return p;
}
static void tracked_free(void *p) { if(p)--live_allocations; free(p); }
static void report_allocations(void) { fprintf(stderr,"live_allocations=%zu\\n",live_allocations); }
int main(void) { atexit(report_allocations); return cb_example_main(); }
`;
for(const entry of report.programs){entry.executions=[];for(const numericProfile of ['native-bbcsdl','binary64']){
 const dir=join(root,entry.id+'-'+numericProfile);mkdirSync(dir,{recursive:true});const cPath=join(dir,'program.c'),binary=join(dir,'program');
 const generated=compileSource(entry.source,{numericProfile,filename:`inline-ownership-${entry.id}.bas`});writeFileSync(cPath,preamble+generated.c+harness);
 const args=['-std=c99','-pedantic-errors','-Werror=implicit-function-declaration','-O1','-g','-fsanitize=address,undefined','-fno-sanitize-recover=all',cPath,'-lm','-o',binary];
 const built=spawnSync('gcc',args,{encoding:'utf8',timeout:30000});writeFileSync(join(dir,'build.stderr'),built.stderr??'');assert.ifError(built.error);assert.equal(built.status,0,built.stderr);
 const run=spawnSync(binary,[],{timeout:5000,env:{...process.env,ASAN_OPTIONS:'detect_leaks=0'}});
 writeFileSync(join(dir,'stdout'),run.stdout);writeFileSync(join(dir,'stderr'),run.stderr);
 const observed={numericProfile,compilerArguments:args,status:run.status,signal:run.signal,stdout:run.stdout.toString('latin1'),stderr:run.stderr.toString('latin1'),cSha256:createHash('sha256').update(readFileSync(cPath)).digest('hex'),binarySha256:createHash('sha256').update(readFileSync(binary)).digest('hex')};entry.executions.push(observed);writeFileSync(join(root,'results.json'),JSON.stringify(report,null,2)+'\n');
 assert.ifError(run.error);assert.equal(run.signal,null,observed.stderr);assert.equal(run.status,0,observed.stderr);assert.equal(observed.stdout,entry.references[0].output);assert.match(observed.stderr,/^live_allocations=\d+\n$/);observed.liveAllocations=Number(observed.stderr.match(/\d+/)[0]);console.log(JSON.stringify({id:entry.id,profile:numericProfile,liveAllocations:observed.liveAllocations}));
}}
for(const kind of ['success','outer-skip','truth-error','body-error'])for(const numericProfile of ['native-bbcsdl','binary64']){const values=[1,25].map(iterations=>report.programs.find(p=>p.kind===kind&&p.iterations===iterations).executions.find(e=>e.numericProfile===numericProfile).liveAllocations);report.allocationComparisons.push({kind,numericProfile,iterations:[1,25],liveAllocations:values,stable:values[0]===values[1]});assert.equal(values[0],values[1],`${kind}/${numericProfile} retains abandoned allocations`);}
report.summary={referenceExecutions:16,sanitizedCompiledExecutions:16,allocationComparisons:8,allStable:report.allocationComparisons.every(x=>x.stable)};writeFileSync(join(root,'results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report.summary));
