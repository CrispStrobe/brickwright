#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Reproducible source inputs, complete static dependency closure and native ABI
// verification. Actual execution remains a separate hosted qualification gate.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {patchSDLSource} from '../sdl/patch-upstream.mjs';
import {hostSDLTarget, sdlNativeTarget, verifySDLNativeBinary} from './sdl-native-targets.mjs';
import {desktopWindowsTools, patchWindowsArm64SDLSource} from './sdl-desktop-tools.mjs';
import {macOSSigningConfiguration, macOSSigningArguments, verifyMacOSDeveloperID} from '../src/sdl-macos-signing.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const target=sdlNativeTarget(process.env.CRISP_BASIC_TARGET || hostSDLTarget());
const macSigning=target.platform==='darwin'?macOSSigningConfiguration():null;
const cross = target.name !== hostSDLTarget();
if (cross && !(target.platform === 'win32' && process.platform === 'linux' && process.env.CC))
    throw new Error('Desktop SDL builds need the matching host, or Linux with an explicit Windows cross compiler');
if (target.architecture==='arm') throw new Error('Use build-sdl-native.mjs for the established Linux ARMv7 pack');
const work=join(root,'.build/sdl/native',target.name), output=join(work,'runtime'), sources=join(work,'upstream');
const dependencies=join(work,'dependencies'), checkout=resolve(process.env.CRISP_BASIC_UPSTREAM || join(root,'.build/BBCSDL'));
const lock=JSON.parse(readFileSync(join(root,'sdl/upstream.lock.json'),'utf8')).bbcSDL;
const dependencyLock=JSON.parse(readFileSync(join(root,'sdl/desktop-dependencies.lock.json'),'utf8'));
const commands=[], digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const run=(command,args,options={})=>{
    commands.push({command,args});
    return execFileSync(command,args,{cwd:work,env:{...process.env,TMPDIR:join(root,'.build/tmp')},stdio:'inherit',maxBuffer:96<<20,...options});
};
for(const p of [work,output,sources,dependencies,join(root,'.build/tmp')])mkdirSync(p,{recursive:true});
const git=(repo,args)=>run('git',['-C',repo,...args],{stdio:'pipe'});
function acquire(repository, commit, destination, {completeSnapshot = false} = {}) {
    mkdirSync(dirname(destination), {recursive: true});
    if (!existsSync(join(destination, '.git'))) {
        if (completeSnapshot) {
            run('git', ['init', destination]);
            run('git', ['-C', destination, 'remote', 'add', 'origin', repository]);
        } else {
            run('git', ['clone', '--filter=blob:none', '--no-checkout', repository, destination]);
        }
    }
    try { git(destination, ['cat-file', '-e', commit + '^{commit}']); }
    catch {
        run('git', ['-C', destination, 'fetch', ...(completeSnapshot ? ['--depth=1'] : []), 'origin', commit]);
    }
    if (git(destination, ['rev-parse', commit + '^{commit}']).toString().trim() !== commit)
        throw new Error('Unexpected upstream commit');
}

// IDE and font staging read the BBCSDL checkout again during packaging.
// Fetch the complete pinned tree up front so fresh builds can stage offline.
acquire(lock.repository, lock.commit, checkout, {completeSnapshot: true});
for(const file of lock.files){
    const bytes=git(checkout,['show',lock.commit+':'+file.path]);
    if(digest(bytes)!==file.sha256)throw new Error('SDL source hash mismatch: '+file.path);
    const filePath=join(sources,file.path);mkdirSync(dirname(filePath),{recursive:true});
    let source=patchSDLSource(file.path,bytes.toString('utf8'),{platform:target.platform});
    if(target.name==='windows-arm64')source=patchWindowsArm64SDLSource(file.path,source);
    if(file.path==='src/bbcsdl.c'){
        const anchor='int main(int argc, char* argv[])\n{';
        if(source.split(anchor).length!==2)throw new Error('SDL main entry changed');
        source=source.replace(anchor,anchor+'\nSDL_SetMainReady();\n#ifdef _WIN32\n_setmode(_fileno(stdout), _O_BINARY);\n_setmode(_fileno(stderr), _O_BINARY);\n#endif');
        if(target.platform==='win32'){
            source=source.replace('SDL_setenv ("SDL_AUDIODRIVER", "directsound", 1)', 'SDL_setenv ("SDL_AUDIODRIVER", "directsound", 0)');
            source=source.replace('#include "source-loader.h"','#include "source-loader.h"\n#include <io.h>\n#include <fcntl.h>');
        }
    }
    writeFileSync(filePath,source);
}
copyFileSync(join(root,'sdl/source-loader.h'),join(sources,'include/source-loader.h'));
const noticeRecords=[];
for(const dep of dependencyLock.dependencies){
    const repo=join(root,'.build/sdl/dependency-git',dep.name);
    acquire(dep.repository,dep.commit,repo);
    const destination=join(dependencies,dep.path);mkdirSync(destination,{recursive:true});
    // Export Git's exact immutable tree. Existing checkout edits are never read.
    const archive=git(repo,['archive','--format=tar',dep.commit]);
    run('tar',['-xf','-','-C',destination],{input:archive,stdio:['pipe','inherit','inherit']});
    const notices=dep.notices.map(path=>{
        const bytes=git(repo,['show',dep.commit+':'+path]);
        const saved='notices/'+dep.name+'/'+path;mkdirSync(dirname(join(output,saved)),{recursive:true});writeFileSync(join(output,saved),bytes);
        return {path:saved,sha256:digest(bytes),bytes:bytes.length};
    });
    noticeRecords.push({...dep,notices});
}
const cc=process.env.CC || (target.platform==='darwin'?'clang':'gcc');
const windowsTools=target.platform==='win32'?desktopWindowsTools(cc):{};
const data=join(work,'bbdata.o');
if(target.nasm)run(process.env.NASM || 'nasm',[
    ...(target.platform==='darwin'?['--prefix','_']:[]),'-f',target.platform==='darwin'?'macho64':target.platform==='win32'?'win64':'elf64',
    join(sources,'src',target.dataSource),'-o',data]);
else run(cc,['-c',join(sources,'src',target.dataSource),'-o',data]);
const cmake=process.env.CMAKE || 'cmake';
const cmakePath=value=>value.replace(/\\/g,'/');
run(cmake,['-S',join(root,'sdl/desktop'),'-B',join(work,'cmake'),'-G','Ninja','-DCMAKE_BUILD_TYPE=Release',
    '-DCMAKE_C_COMPILER='+cmakePath(cc),'-DCRISP_ROOT='+cmakePath(root),'-DCRISP_OUTPUT='+cmakePath(output),'-DCRISP_UPSTREAM='+cmakePath(sources),
    '-DCRISP_DEPENDENCIES='+cmakePath(dependencies),'-DCRISP_DATA_OBJECT='+cmakePath(data),'-DCRISP_ARCH='+target.architecture,
    ...(cross ? ['-DCMAKE_SYSTEM_NAME=Windows'] : []),
    ...(windowsTools.resourceCompiler?['-DCMAKE_RC_COMPILER='+cmakePath(windowsTools.resourceCompiler)]:[]),
    ...(windowsTools.ar?['-DCMAKE_AR='+cmakePath(windowsTools.ar)]:[]),
    ...(windowsTools.ranlib?['-DCMAKE_RANLIB='+cmakePath(windowsTools.ranlib)]:[])]);
run(cmake,['--build',join(work,'cmake'),'--target','bbcsdl','launcher','--parallel','4']);
let macOSSigning;
if(target.platform==='darwin'){
    const entitlements=resolve(macSigning.entitlements || join(root,'sdl/macos-runtime-entitlements.plist'));
    const entitlementsBytes=macSigning.mode==='developer-id'?readFileSync(entitlements):null;
    for(const name of [target.runtime,target.launcher]){
        const path=join(output,name);
        run('/usr/bin/codesign',macOSSigningArguments(path,macSigning,{entitlements:name===target.runtime?entitlements:undefined}));
        run('/usr/bin/codesign',['--verify','--strict',path]);
        if(macSigning.mode==='developer-id')verifyMacOSDeveloperID(path);
    }
    macOSSigning={mode:macSigning.mode,identity:macSigning.identity,hardenedRuntime:macSigning.mode==='developer-id',
        secureTimestamp:macSigning.mode==='developer-id',runtimeEntitlementsSha256:entitlementsBytes?digest(entitlementsBytes):null};
}
for(const name of [target.runtime,target.launcher])verifySDLNativeBinary(readFileSync(join(output,name)),target);
const nativeDependencies={};
for(const name of [target.runtime,target.launcher]){
    if(target.platform==='darwin'){
        const listing=run('otool',['-L',join(output,name)],{stdio:'pipe'}).toString();
        const libraries=listing.split('\n').slice(1).map(line=>line.trim().split(' (')[0]).filter(Boolean);
        if(!libraries.length || libraries.some(path=>!path.startsWith('/System/Library/') && !path.startsWith('/usr/lib/')))
            throw new Error('macOS SDL artifact retains a non-system dynamic dependency: '+name);
        nativeDependencies[name]=libraries;
    }else if(target.platform==='win32'){
        const objdump=windowsTools.objdump;
        const listing=run(objdump,['-p',join(output,name)],{stdio:'pipe'}).toString();
        const libraries=[...listing.matchAll(/DLL Name:\s*(\S+)/g)].map(match=>match[1]);
        const system=/^(?:KERNEL32|msvcrt|USER32|GDI32|ADVAPI32|SHELL32|WINMM|IMM32|VERSION|OLE32|OLEAUT32|SETUPAPI|HID|WS2_32|IPHLPAPI|DINPUT8|DWMAPI|SHCORE|ucrtbase|bcrypt|ntdll|cfgmgr32|psapi|d3d9|d3d11|dxgi|d3dcompiler_47)\.dll$/i;
        if(!libraries.length || libraries.some(path=>!system.test(path) && !/^api-ms-win-crt-[a-z0-9-]+\.dll$/i.test(path)))
            throw new Error('Windows SDL artifact retains a non-system DLL dependency: '+JSON.stringify(libraries));
        nativeDependencies[name]=libraries;
    }
}

const entries=[];
const add=(path,bytes,executable=false)=>{
    const saved=join(output,path);mkdirSync(dirname(saved),{recursive:true});writeFileSync(saved,bytes);
    entries.push({path,sha256:digest(bytes),bytes:bytes.length,executable});
};
add(target.runtime,readFileSync(join(output,target.runtime)),true);
add('notices/dependencies.json',Buffer.from(JSON.stringify({schemaVersion:1,linkage:'static',dependencies:noticeRecords,
    freetypeLicenseChoice:'FreeType License (FTL), not the alternative GPL; this software uses the FreeType Project (www.freetype.org).',
    optionalLibraries:{harfbuzz:false,brotli:false,bzip2:false,png:false}},null,2)+'\n'));
for(const dep of noticeRecords)for(const notice of dep.notices)add(notice.path,readFileSync(join(output,notice.path)));
add('notices/BBCSDL-LICENSE.txt',git(checkout,['show',lock.commit+':licence.txt']));
add('notices/CrispBASIC-LICENSE.txt',readFileSync(join(root,'LICENSE')));
for(const path of ['include/SDL2_gfxPrimitives_font.h','include/stb_image.h','include/dr_mp3.h','include/SDL_stbimage.h',
    'src/SDL2_gfxPrimitives.c','src/SDL2_rotozoom.c','src/flood.c'])add('notices/upstream/'+path,git(checkout,['show',lock.commit+':'+path]));
const runtime=readFileSync(join(output,target.runtime)),launcher=readFileSync(join(output,target.launcher));
const receipt={schemaVersion:1,format:'crispbasic-sdl-runtime',target:target.name,architecture:target.architecture,linkage:'static',
    profile:'bbcsdl-full-native',upstreamCommit:lock.commit,cpuRequirement:target.architecture,
    compiler:run(cc,['--version'],{stdio:'pipe'}).toString().split('\n')[0],crossCompiled:cross,
    launcher:{path:target.launcher,sha256:digest(launcher),programEntry:'crispbasic-sdl-entry-v1'},files:entries,
    systemDependencies:target.platform==='win32'?[`Windows ${target.architecture} system DLLs and its selected MinGW C runtime; no SDL or FreeType installation required`]:
        target.platform==='darwin'?['macOS system libraries and frameworks; no Homebrew or SDL installation required']:
            ['Linux loader and C library, display/audio drivers selected by SDL'],
    excludedOptionalLibraries:['HarfBuzz text shaping','Optional Box2D and application-selected native libraries'],
    abi:verifySDLNativeBinary(runtime,target) || null,nativeDependencies,macOSSigning,
    commands:commands.map(({command,args})=>({command,args:args.map((value,index)=>args[index-1]==='--keychain'?'<signing-keychain>':value)})),
    localInputs:Object.fromEntries(['scripts/build-sdl-desktop.mjs','scripts/sdl-native-targets.mjs','scripts/sdl-desktop-tools.mjs','sdl/desktop/CMakeLists.txt',
        'sdl/desktop-dependencies.lock.json','sdl/upstream.lock.json','sdl/patch-upstream.mjs','sdl/source-loader.h',
        'sdl/launcher.c','sdl/launcher-macos.c','sdl/launcher-windows.c','sdl/launch-entry.h','src/sdl-macos-signing.mjs',
        'sdl/macos-runtime-entitlements.plist'].map(path=>[path,digest(readFileSync(join(root,path)))]))};
writeFileSync(join(output,'runtime.json'),JSON.stringify(receipt,null,2)+'\n');
console.log('Built statically linked full SDL runtime pack '+output);
