import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compileSource} from '../crispbasic/src/compiler/index.mjs';
import {createNativeSession} from '../crispbasic/src/native-session.mjs';
import {completedFileIOFixture} from '../crispbasic/tests/fixtures/compiler-file-io.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const dir=join(root,'completed-fixture');await mkdir(dir,{recursive:true});
const fixture=completedFileIOFixture(dir);await writeFile(join(dir,'program.bas'),fixture.source);
const qemu=join(root,'root/usr/bin/qemu-aarch64'),sysroot=join(root,'root/usr/aarch64-linux-gnu');
const session=createNativeSession({executable:join(root,'native-oracle-build/.build/targets/linux-arm64/crispbasic-native'),runner:{executable:qemu,args:['-cpu','cortex-a53','-L',sysroot]}});
const digest=b=>createHash('sha256').update(b).digest('hex');
const receipt={sourceSha256:digest(fixture.source),expectedOutput:fixture.output,expectedFileHex:fixture.bytes.toString('hex'),runs:[]};
try {
 const reference=await session.run(fixture.source,{filename:'fio.bas'});
 assert.equal(reference.status,'completed',JSON.stringify(reference));assert.equal(reference.text,fixture.output);assert.deepEqual(await readFile(fixture.path),fixture.bytes);
 receipt.reference={status:reference.status,output:reference.text,outputSha256:digest(Buffer.from(reference.output)),fileSha256:digest(await readFile(fixture.path))};
 for(const numericProfile of ['native-bbcsdl','binary64']) {
  await rm(fixture.path);const input=join(dir,numericProfile+'.c'),binary=join(dir,numericProfile+'.elf');
  await writeFile(input,compileSource(fixture.source,{numericProfile,allowFileIO:true}).c);
  const compileCommand=[join(root,'cross-cc.py'),'-std=c99','-pedantic-errors','-O2',input,'-lm','-o',binary];
  const built=spawnSync(compileCommand[0],compileCommand.slice(1),{encoding:'utf8',timeout:30000});assert.ifError(built.error);assert.equal(built.status,0,built.stderr);
  const elf=await readFile(binary);assert.equal(elf[4],2);assert.equal(elf.readUInt16LE(18),183);
  const runCommand=[qemu,'-cpu','cortex-a53','-L',sysroot,binary];const run=spawnSync(qemu,runCommand.slice(1),{encoding:'buffer',timeout:10000});assert.ifError(run.error);assert.equal(run.status,0,run.stderr.toString());assert.deepEqual(run.stdout,Buffer.from(reference.output));assert.equal(run.stderr.length,0);assert.deepEqual(await readFile(fixture.path),fixture.bytes);
  receipt.runs.push({numericProfile,compileCommand,runCommand,exitCode:run.status,stdout:run.stdout.toString(),stderr:run.stderr.toString(),elf:{class:elf[4],machine:elf.readUInt16LE(18),bytes:elf.length,sha256:digest(elf)},generatedCsha256:digest(await readFile(input)),outputSha256:digest(run.stdout),fileSha256:digest(await readFile(fixture.path))});
 }
} finally {await session.dispose();}
await writeFile(join(root,'completed-fixture-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
