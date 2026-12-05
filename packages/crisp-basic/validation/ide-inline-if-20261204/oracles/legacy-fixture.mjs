import {createNativeSession,createWasmSession} from '../crispbasic/index.mjs';
import {writeFileSync} from 'node:fs';
const source='10 IF 1+\\\n70 \\0 THEN PRINT "wrong"\n150 END\n';
const results=[];
for(const [backend,create] of [['native',createNativeSession],['wasm',createWasmSession]]) {
 const session=create();const r=await session.run(source,{filename:'legacy-inline.bas'});await session.dispose();
 results.push({backend,status:r.status,output:Buffer.from(r.output).toString('latin1'),error:r.error});
}
const result={source,results};writeFileSync(new URL('./legacy-fixture.json',import.meta.url),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
