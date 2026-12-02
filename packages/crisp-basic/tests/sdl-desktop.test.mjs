// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {bundleSDL, validateSDLAssetPath} from '../src/bundle-sdl.mjs';
import {createMacAppZip} from '../src/sdl-app-zip.mjs';
import {hostSDLTarget, sdlNativeTarget, verifySDLNativeBinary} from '../scripts/sdl-native-targets.mjs';
import {desktopWindowsTools, patchWindowsArm64SDLSource} from '../scripts/sdl-desktop-tools.mjs';
import {macOSSigningConfiguration, macOSSigningArguments, macOSNotaryArguments} from '../src/sdl-macos-signing.mjs';
import {nativePeFixture} from './fixtures/native-pe.mjs';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function macho(architecture){
    const b=Buffer.alloc(1024);b.writeUInt32LE(0xfeedfacf);b.writeUInt32LE(architecture==='x64'?0x01000007:0x0100000c,4);
    b.writeUInt32LE(2,12);b.writeUInt32LE(2,16);b.writeUInt32LE(96,20);b.writeUInt32LE(0x19,32);b.writeUInt32LE(72,36);
    b.writeBigUInt64LE(0x100000000n,56);b.writeBigUInt64LE(4096n,64);b.writeBigUInt64LE(1024n,80);b.writeUInt32LE(7,88);b.writeUInt32LE(5,92);
    b.writeUInt32LE(0x80000028,104);b.writeUInt32LE(24,108);b.writeBigUInt64LE(512n,112);return b;
}
async function fixture(t,target,{realMac=false}={}){
    const directory=await mkdtemp(join(tmpdir(),'crisp-sdl-pack-'));t.after(()=>rm(directory,{recursive:true,force:true}));
    const pack=join(directory,'runtime');await mkdir(join(pack,'notices'),{recursive:true});
    const config=sdlNativeTarget(target);let binary=config.platform==='win32'?nativePeFixture({architecture:config.architecture}):macho(config.architecture);
    if(realMac && process.platform==='darwin' && config.platform==='darwin'){
        const source=join(directory,'fixture.c'), executable=join(directory,'fixture');
        await writeFile(source,'int main(void) { return 0; }\n');
        const cc=spawnSync('/usr/bin/clang',['-arch',config.architecture==='arm64'?'arm64':'x86_64',source,'-o',executable],{encoding:'utf8'});
        assert.ifError(cc.error);assert.equal(cc.status,0,cc.stderr);
        const sign=spawnSync('/usr/bin/codesign',['--force','--sign','-',executable],{encoding:'utf8'});
        assert.ifError(sign.error);assert.equal(sign.status,0,sign.stderr);binary=await readFile(executable);
    }
    const files=[{path:config.runtime,bytes:binary,executable:true},{path:'notices/BBCSDL-LICENSE.txt',bytes:Buffer.from('test notice')},
        {path:'notices/dependencies.json',bytes:Buffer.from('{"linkage":"static"}\n')}];
    for(const f of files)await writeFile(join(pack,f.path),f.bytes);
    await writeFile(join(pack,config.launcher),binary);
    const receipt={schemaVersion:1,format:'crispbasic-sdl-runtime',profile:'bbcsdl-full-native',target,linkage:'static',
        launcher:{path:config.launcher,sha256:digest(binary)},files:files.map(f=>({...f,sha256:digest(f.bytes),bytes:f.bytes.length}))};
    await writeFile(join(pack,'runtime.json'),JSON.stringify(receipt));return {directory,pack,config,binary,receipt};
}
test('full SDL targets distinguish native packages from the headless interpreter catalog',()=>{
    assert.equal(hostSDLTarget('darwin','arm64'),'macos-arm64');assert.equal(hostSDLTarget('win32','x64'),'windows-x64');
    assert.equal(sdlNativeTarget('macos-arm64').packageFormat,'macos-app-zip');
    assert.equal(hostSDLTarget('win32','arm64'),'windows-arm64');
    const windowsArm=sdlNativeTarget('windows-arm64');
    assert.equal(windowsArm.platform,'win32');assert.equal(windowsArm.architecture,'arm64');
    assert.equal(windowsArm.packageFormat,'self-extracting');assert.equal(windowsArm.nasm,false);
    assert.equal(windowsArm.assemblerSource,'bbasmb_arm_64');assert.equal(windowsArm.dataSource,'bbdata_arm_64.s');
    assert.equal(verifySDLNativeBinary(nativePeFixture({architecture:'arm64'}),windowsArm).architecture,'arm64');
    assert.throws(()=>verifySDLNativeBinary(nativePeFixture(),windowsArm),/PE executable/);
    assert.throws(()=>verifySDLNativeBinary(macho('arm64'),sdlNativeTarget('macos-x64')),/Mach-O/);
    assert.throws(()=>verifySDLNativeBinary(nativePeFixture({architecture:'arm64'}),sdlNativeTarget('windows-x64')),/PE executable/);
});
test('Windows resources reject device aliases, streams and normalization collisions',()=>{
    for(const name of ['CON','nul.txt','dir/COM1.bin','lpt9','a:b','a.','a ','bad?name','a/../b'])
        assert.throws(()=>validateSDLAssetPath(name,{windows:true}));
    assert.equal(validateSDLAssetPath('data/COM10.bin',{windows:true}),'data/COM10.bin');
    assert.equal(validateSDLAssetPath('data/my file.bin',{windows:true}),'data/my file.bin');
});
test('Windows desktop tools follow LLVM-MinGW and GNU compiler paths without a shell',()=>{
    assert.deepEqual(desktopWindowsTools('C:\\build tools\\aarch64-w64-mingw32-clang.exe',{}),{
        objdump:'C:\\build tools\\llvm-objdump.exe',resourceCompiler:'C:\\build tools\\aarch64-w64-mingw32-windres.exe',
        ar:'C:\\build tools\\llvm-ar.exe',ranlib:'C:\\build tools\\llvm-ranlib.exe'});
    assert.equal(desktopWindowsTools('/opt/cross/x86_64-w64-mingw32-gcc',{}).objdump,'/opt/cross/x86_64-w64-mingw32-objdump');
    assert.equal(desktopWindowsTools('gcc',{}).objdump,'objdump');
    assert.equal(desktopWindowsTools('clang',{OBJDUMP:'my inspector',WINDRES:'my resource'}).objdump,'my inspector');
    assert.equal(desktopWindowsTools('clang',{WINDRES:'my resource'}).resourceCompiler,'my resource');
});
test('Windows ARM64 host patch refuses upstream drift and isolates the SYS register-bank change',()=>{
    const source='#ifdef _WIN32\none\n#endif\n#ifdef _WIN32\ntwo\n#endif\n#ifdef _WIN32\nthree\n#endif\n';
    const patched=patchWindowsArm64SDLSource('src/bbexec.c',source);
    assert.equal((patched.match(/!defined\(__aarch64__\)/g)||[]).length,3);
    assert.throws(()=>patchWindowsArm64SDLSource('src/bbexec.c',source+'#ifdef _WIN32\n'),/anchor changed/);
    assert.equal(patchWindowsArm64SDLSource('src/bbeval.c',source),source);
    const data='.global stavar\n.global pfont\n.global savesp\n.global vduptr\n.data\nstavar: .quad 0\n';
    const patchedData=patchWindowsArm64SDLSource('src/bbdata_arm_64.s',data);
    assert.match(patchedData,/\.global stavar\n\.data\nstavar: \.quad 0\n$/);
    assert.doesNotMatch(patchedData,/\.global (?:pfont|savesp|vduptr)\b/);
    assert.throws(()=>patchWindowsArm64SDLSource('src/bbdata_arm_64.s',data+'.global savesp\n'),/anchor changed/);
});
test('macOS signing defaults to deterministic ad-hoc and requires an explicit Developer ID for notarization',()=>{
    const defaultConfig=macOSSigningConfiguration(undefined,{});
    assert.equal(defaultConfig.mode,'ad-hoc');assert.equal(defaultConfig.notarizationProfile,undefined);
    assert.deepEqual(macOSSigningArguments('/app',defaultConfig),['--force','--sign','-','--timestamp=none','/app']);
    for(const options of [{notarizationProfile:'profile'},{keychain:'/keychain'},
        {identity:'Apple Development: Test'},{identity:'Developer ID Application: Test',password:'secret'},
        {identity:'Developer ID Application: Test',notarizationKeychain:'/keychain'},
        {identity:'Developer ID Application: Test',notarizationProfile:'bad\nprofile'}])
        assert.throws(()=>macOSSigningConfiguration(options));
    assert.throws(()=>macOSNotaryArguments('submit','app.zip',defaultConfig),/requires Developer ID/);
    const configured=macOSSigningConfiguration(undefined,{
        CRISP_BASIC_MACOS_SIGN_IDENTITY:'Developer ID Application: Test (1234567890)',
        CRISP_BASIC_MACOS_SIGN_KEYCHAIN:'/tmp/signing keychain',
        CRISP_BASIC_MACOS_NOTARIZE_PROFILE:'release',CRISP_BASIC_MACOS_NOTARIZE_KEYCHAIN:'/tmp/notary keychain'});
    assert.equal(configured.mode,'developer-id');assert.ok(Object.isFrozen(configured));
    assert.deepEqual(macOSSigningArguments('/my app',configured,{entitlements:'/runtime entitlements'}),[
        '--force','--sign','Developer ID Application: Test (1234567890)','--timestamp','--options','runtime',
        '--keychain','/tmp/signing keychain','--entitlements','/runtime entitlements','/my app']);
    assert.deepEqual(macOSNotaryArguments('submit','app.zip',configured),[
        'notarytool','submit','app.zip','--keychain-profile','release','--keychain','/tmp/notary keychain',
        '--wait','--timeout','20m','--output-format','json']);
    assert.throws(()=>macOSNotaryArguments('delete','app.zip',configured),/Unsupported/);
});
test('macOS signing requests fail before writing on unsupported hosts or incompatible packs',async t=>{
    const {directory,pack}=await fixture(t,'macos-x64');
    const output=join(directory,'existing.zip');await writeFile(output,'keep');
    await assert.rejects(bundleSDL('END',{filename:join(directory,'program.bas'),output,overwrite:true,
        target:'macos-x64',runtimePack:pack,macosSigning:{identity:'Developer ID Application: Test'}}),
    process.platform==='darwin'?/requires a runtime pack built with the same Developer ID/:/require macOS/);
    assert.equal(await readFile(output,'utf8'),'keep');
    await assert.rejects(bundleSDL('END',{target:'windows-arm64',macosSigning:{}}),/requires a macOS SDL target/);
});
test('stored app ZIP has independent CRC anchor and executable POSIX mode',()=>{
    const zip=createMacAppZip([{path:'App.app/Contents/MacOS/run',bytes:Buffer.from('123456789'),executable:true}]);
    assert.equal(zip.readUInt32LE(14),0xcbf43926);
    const central=zip.indexOf(Buffer.from([0x50,0x4b,0x01,0x02]));
    assert.equal(zip.readUInt32LE(central+38)>>>16,0o100755);
    assert.throws(()=>createMacAppZip([{path:'../bad',bytes:Buffer.alloc(0)}]),/Invalid app archive path/);
});
for(const target of ['macos-x64','macos-arm64'])test(target+' packages a relocatable app and seals its resources on macOS',async t=>{
    const {directory,pack,binary}=await fixture(t,target,{realMac:true});
    const asset=join(directory,'data.bin');await writeFile(asset,Buffer.from([0,13,10,255]));
    const result=await bundleSDL('PRINT "ok"\nEND',{filename:join(directory,'source.bas'),target,runtimePack:pack,
        assets:[{source:asset,path:'data.bin'}],title:'A<&>"'});
    assert.ok(result.path.endsWith('.app.zip'));assert.equal(result.metadata.packageFormat,'macos-app-zip');
    const parsed=spawnSync(process.platform==='win32'?'python':'python3',['-c',
        'import zipfile,json,hashlib,sys\nz=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None\nprint(json.dumps({i.filename:{"sha":hashlib.sha256(z.read(i)).hexdigest(),"mode":i.external_attr>>16} for i in z.infolist()}))',result.path],{encoding:'utf8'});
    assert.ifError(parsed.error);assert.equal(parsed.status,0,parsed.stderr);const files=JSON.parse(parsed.stdout);
    assert.deepEqual(files['CrispBASIC.app/Contents/MacOS/bbcsdl'],{sha:digest(binary),mode:0o100755});
    const launcher=files['CrispBASIC.app/Contents/MacOS/launcher'];assert.equal(launcher.mode,0o100755);
    if(process.platform==='darwin'){
        assert.equal(result.metadata.macAppSigning,'ad-hoc-resource-sealed');
        assert.deepEqual(result.distribution,{signing:{mode:'ad-hoc',hardenedRuntime:false,secureTimestamp:false},notarization:null,
            archiveVerification:{signatureVerified:true,payloadBytesVerified:true,stapledTicketVerified:false}});
        assert.notEqual(launcher.sha,digest(binary));
        assert.ok(files['CrispBASIC.app/Contents/_CodeSignature/CodeResources']);
        const unpacked=join(directory,'unpacked');await mkdir(unpacked);
        const extract=spawnSync('/usr/bin/ditto',['-x','-k',result.path,unpacked],{encoding:'utf8'});
        assert.ifError(extract.error);assert.equal(extract.status,0,extract.stderr);
        const app=join(unpacked,'CrispBASIC.app');
        const verify=()=>spawnSync('/usr/bin/codesign',['--verify','--strict','--deep',app],{encoding:'utf8'});
        const valid=verify();assert.ifError(valid.error);assert.equal(valid.status,0,valid.stderr);
        await writeFile(join(app,'Contents/Resources/program/data.bin'),Buffer.from([1,13,10,255]));
        const tampered=verify();assert.ifError(tampered.error);assert.notEqual(tampered.status,0,'resource tampering must invalidate the app seal');
    }else{
        assert.equal(result.metadata.macAppSigning,'unsealed-cross-host');
        assert.equal(launcher.sha,digest(binary));
        assert.equal(files['CrispBASIC.app/Contents/_CodeSignature/CodeResources'],undefined);
    }
    assert.equal(files['CrispBASIC.app/Contents/Resources/program/data.bin'].sha,digest(Buffer.from([0,13,10,255])));
    assert.equal(result.sha256,digest(await readFile(result.path)));
});
for(const target of ['windows-x64','windows-arm64'])test(target+' package preserves complete PE launcher and its exact binary resources',async t=>{
    const {directory,pack,binary}=await fixture(t,target);
    const result=await bundleSDL('END',{filename:join(directory,'program.bas'),target,runtimePack:pack});
    assert.ok(result.path.endsWith('.exe'));const bytes=await readFile(result.path);assert.deepEqual(bytes.subarray(0,binary.length),binary);
    assert.equal(bytes.subarray(-32,-19).toString(),'CRISPSDLBNDL1');assert.equal(result.sha256,digest(bytes));
});
test('desktop packs refuse altered launchers and incomplete static dependencies before output',async t=>{
    const {directory,pack,receipt}=await fixture(t,'macos-x64');
    receipt.files=receipt.files.filter(f=>f.path!=='notices/dependencies.json');await writeFile(join(pack,'runtime.json'),JSON.stringify(receipt));
    const options={filename:join(directory,'program.bas'),target:'macos-x64',runtimePack:pack};
    await assert.rejects(bundleSDL('END',options),/Incomplete SDL runtime pack/);
    await writeFile(join(pack,'launcher'),Buffer.from('bad'));await assert.rejects(bundleSDL('END',options),/SHA-256 mismatch/);
});


test('desktop pack rejects case-folding resource aliases before writing a package',async t=>{
    const {directory,pack}=await fixture(t,'windows-x64');const asset=join(directory,'asset');await writeFile(asset,'a');
    await assert.rejects(bundleSDL('END',{filename:join(directory,'program.bas'),target:'windows-x64',runtimePack:pack,
        assets:[{source:asset,path:'Data/a.bin'},{source:asset,path:'data/A.BIN'}]}),/Duplicate SDL archive path/);
});

test('macOS enables Objective-C before configuring static SDL dependencies',async()=>{
    const cmake=await readFile(new URL('../sdl/desktop/CMakeLists.txt',import.meta.url),'utf8');
    const enable=/if\(APPLE\)\s+enable_language\(OBJC\)\s+endif\(\)/.exec(cmake);
    assert.ok(enable,'Objective-C must be enabled in the Apple-only parent scope');
    const firstDependency=cmake.indexOf('add_subdirectory(');
    assert.ok(firstDependency>0 && enable.index<firstDependency,
        'Dependency directories must inherit the Objective-C compiler rules');
    assert.equal([...cmake.matchAll(/enable_language\(OBJC\)/g)].length,1);
});
