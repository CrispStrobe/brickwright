// Independent static compiler contract review; no interpreter code is imported.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync,readdirSync,chmodSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const repo=fileURLToPath(new URL('../crispbasic/',import.meta.url));
const baselineRef='9a610dc', candidateRef='8ac3d253bec758acbea317a55887e397bb0b6fc5';
const git=(...args)=>execFileSync('git',['-C',repo,...args],{maxBuffer:32<<20});
const sha256=x=>createHash('sha256').update(x).digest('hex');
const baseline=git('rev-parse',baselineRef+'^{commit}').toString().trim();
const head=git('rev-parse','HEAD').toString().trim();assert.equal(head,candidateRef);
const exports=['src/compiler','src/source.mjs','src/compiler-target-catalog.mjs','tests/compiler-block-if-continuation-cases.mjs','tests/compiler-regression-helpers.mjs'];
const baselineDirectory=join(root,'baseline-'+baseline.slice(0,8));
if(!existsSync(baselineDirectory)) {
 mkdirSync(baselineDirectory,{recursive:true});
 const archive=git('archive',baseline,...exports);execFileSync('tar',['-x','-C',baselineDirectory],{input:archive});
 const makeReadOnly=directory=>{for(const entry of readdirSync(directory,{withFileTypes:true})){const path=join(directory,entry.name);if(entry.isDirectory())makeReadOnly(path);else chmodSync(path,0o444);}chmodSync(directory,0o555);};makeReadOnly(baselineDirectory);
}
const exportedPaths=git('ls-tree','-r','--name-only',baseline,...exports).toString().trim().split('\n');
const exportIdentity=exportedPaths.map(path=>{const bytes=readFileSync(join(baselineDirectory,path)), original=git('show',baseline+':'+path);assert.deepEqual(bytes,original);return {path,sha256:sha256(bytes)};});
const {compileSource,CompileError}=await import(pathToFileURL(join(repo,'src/compiler/index.mjs')));
const {compileSource:compileBaseline,CompileError:BaselineCompileError}=await import(pathToFileURL(join(baselineDirectory,'src/compiler/index.mjs')));
const {listCompilerTargets}=await import(pathToFileURL(join(repo,'src/compiler-target-catalog.mjs')));
const {inlineIfContinuationCases}=await import(pathToFileURL(join(repo,'tests/compiler-inline-if-continuation-cases.mjs')));
const {blockIfContinuationCases}=await import(pathToFileURL(join(baselineDirectory,'tests/compiler-block-if-continuation-cases.mjs')));
const {listCompilerTargets:listBaselineTargets}=await import(pathToFileURL(join(baselineDirectory,'src/compiler-target-catalog.mjs')));
const targets=listCompilerTargets();assert.equal(targets.length,36);assert.deepEqual(targets,listBaselineTargets());
const routes=targets.map(target=>({target:target.id,numericProfile:target.numericProfile}));routes.push({target:'native',numericProfile:'binary64'});
assert.equal(routes.filter(x=>x.numericProfile==='portable-integer').length,15);
assert.equal(inlineIfContinuationCases.length,63);assert.equal(inlineIfContinuationCases.filter(x=>x.compact).length,39);assert.equal(blockIfContinuationCases.length,38);
const compilerPaths=git('ls-files','src/compiler','src/source.mjs','src/compiler-target-catalog.mjs').toString().trim().split('\n');
const candidateInputs=compilerPaths.map(path=>{const bytes=readFileSync(join(repo,path));assert.deepEqual(bytes,git('show',head+':'+path));return {path,sha256:sha256(bytes)};});
const diagnostic=error=>({name:error.name,code:error.code,message:error.message,filename:error.filename,line:error.line,column:error.column,basicLine:error.basicLine,diagnostics:error.diagnostics});
function result(compiler,ErrorType,source,options){try{const emitted=compiler(source,options);return {status:'emitted-c',c:emitted.c,cBytes:Buffer.byteLength(emitted.c),cSha256:sha256(emitted.c),metadata:emitted.metadata};}catch(error){if(!(error instanceof ErrorType))throw error;return {status:'refused',diagnostic:diagnostic(error)};}}
const inline=[];
for(const fixture of inlineIfContinuationCases)for(const route of routes){const expected=route.numericProfile==='portable-integer'&&!fixture.compact?'refused':'emitted-c';const observed=result(compileSource,CompileError,fixture.source,{...route,filename:`inline-static-${fixture.id}.bas`});assert.equal(observed.status,expected,`${fixture.id}/${route.target}`);if(expected==='refused'){assert.ok(['target-profile','target-precision'].includes(observed.diagnostic.code),JSON.stringify(observed));assert.ok(observed.diagnostic.line>0&&observed.diagnostic.column>0&&observed.diagnostic.basicLine>0);}const {c,...preserved}=observed;inline.push({id:fixture.id,sourceSha256:sha256(fixture.source),...route,expected,...preserved});}
writeFileSync(join(root,'inline-matrix.json'),JSON.stringify(inline,null,2)+'\n');
const source=(...lines)=>lines.join('\n')+'\n';
const ordinary=[
 {id:'block-false',source:source('IF 0 THEN','PRINT "wrong"','ELSE','PRINT "no"','ENDIF','END')},
 {id:'block-true',source:source('IF 1 THEN','PRINT "yes"','ELSE','PRINT "wrong"','ENDIF','END')},
 {id:'inline-then',source:source('IF 1 THEN PRINT "yes" ELSE PRINT "wrong"','END')},
 {id:'inline-no-then',source:source('IF 0 PRINT "wrong" ELSE PRINT "no"','END')},
 {id:'bare-if',source:source('IF 0','PRINT "next"','END')},
 {id:'then-space',source:source('IF 0 THEN ','PRINT "physical body"','ELSE','PRINT "wrong"','ENDIF','END')},
 {id:'nested-inline',source:source('IF 1 THEN IF 0 THEN PRINT "wrong" ELSE PRINT "first" ELSE PRINT "second"','END')},
 {id:'prefixed-inline',source:source('n%=0:IF 1 THEN n%=2:PRINT ;n% ELSE PRINT "wrong"','END')},
 {id:'owned-fn-condition',source:source('IF FNtext$("a")="ab" PRINT "yes" ELSE PRINT "wrong"','END','DEF FNtext$(s$)=s$+"b"')},
 {id:'malformed-condition',source:source('IF THEN PRINT "wrong"','END')}
];
const controls=[];
for(const [family,fixtures]of[['ordinary',ordinary],['block',blockIfContinuationCases]])for(const fixture of fixtures)for(const route of routes){const options={...route,filename:`${family}-control-${fixture.id}.bas`};const before=result(compileBaseline,BaselineCompileError,fixture.source,options),after=result(compileSource,CompileError,fixture.source,options);assert.equal(after.status,before.status,`${family}/${fixture.id}/${route.target}: admission changed`);if(before.status==='emitted-c')assert.equal(after.c,before.c,`${family}/${fixture.id}/${route.target}: generated bytes changed`);else assert.deepEqual(after.diagnostic,before.diagnostic,`${family}/${fixture.id}/${route.target}: refusal changed`);const {c,...preserved}=after;controls.push({family,id:fixture.id,sourceSha256:sha256(fixture.source),...route,byteIdentical:true,...preserved});}
writeFileSync(join(root,'baseline-controls.json'),JSON.stringify({ordinarySources:ordinary,baselineBlockSources:blockIfContinuationCases.map(({id,source})=>({id,source})),comparisons:controls},null,2)+'\n');
for(const item of candidateInputs)assert.equal(sha256(readFileSync(join(repo,item.path))),item.sha256,'source changed during static review');
const report={schemaVersion:1,scope:'JavaScript compiler admission, emission and refusal only; no native, generated-WASM or browser execution claimed',candidate:{head,sourceInputs:candidateInputs},baseline:{head:baseline,readOnlyExport:relative(root,baselineDirectory),exportIdentity},routes,summary:{inline:{programs:inlineIfContinuationCases.length,compactAdmitted:39,attempts:inline.length,emitted:inline.filter(x=>x.status==='emitted-c').length,expectedCompactRefusals:inline.filter(x=>x.status==='refused').length,unexpected:0},baseline:{ordinaryPrograms:ordinary.length,blockPrograms:blockIfContinuationCases.length,comparisons:controls.length,byteIdenticalEmissions:controls.filter(x=>x.status==='emitted-c').length,identicalRefusals:controls.filter(x=>x.status==='refused').length,mismatches:0}},files:['review.mjs','inline-matrix.json','baseline-controls.json'].map(path=>({path,sha256:sha256(readFileSync(join(root,path)))}))};
writeFileSync(join(root,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report.summary,null,2));
