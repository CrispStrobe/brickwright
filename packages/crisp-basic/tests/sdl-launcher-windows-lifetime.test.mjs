// SPDX-License-Identifier: BSD-3-Clause
// Execute the actual Windows self-extractor with a small native process tree.
// This qualifies launcher ownership, not the BASIC interpreter or GUI.
import assert from 'node:assert/strict';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {access, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import test from 'node:test';

const windows = process.platform === 'win32';
const compiler = process.env.CC || 'gcc';
const compilerMissing = windows && spawnSync(compiler, ['--version'], {timeout: 5000}).error?.code === 'ENOENT';
const required = process.env.CRISPBASIC_REQUIRE_SDL_LAUNCHER_CC === '1';
const launcher = fileURLToPath(new URL('../sdl/launcher-windows.c', import.meta.url));
const runtimeSource = String.raw`
#define UNICODE
#define _UNICODE
#define _WIN32_WINNT 0x0601
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>
static wchar_t output[32768],self[32768],source[32768],event_name[256];
static int env(const wchar_t *name,wchar_t *value,DWORD size) {
    DWORD length=GetEnvironmentVariableW(name,value,size);return length>0&&length<size;
}
static int put(const wchar_t *name,const char *text) {
    wchar_t path[32768];if(swprintf(path,32768,L"%ls/%ls",output,name)<0)return 0;
    FILE *f=_wfopen(path,L"wb");if(!f)return 0;
    int ok=fwrite(text,1,strlen(text),f)==strlen(text);return fclose(f)==0&&ok;
}
static int exists(const wchar_t *name) {
    wchar_t path[32768];if(swprintf(path,32768,L"%ls/%ls",output,name)<0)return 0;
    return GetFileAttributesW(path)!=INVALID_FILE_ATTRIBUTES;
}
static int child(const wchar_t *kind) {
    wchar_t command[32768];if(swprintf(command,32768,L"\"%ls\" %ls",self,kind)<0)return 0;
    STARTUPINFOW startup={0};PROCESS_INFORMATION process={0};startup.cb=sizeof(startup);
    if(!CreateProcessW(self,command,NULL,NULL,FALSE,0,NULL,NULL,&startup,&process))return 0;
    CloseHandle(process.hThread);CloseHandle(process.hProcess);return 1;
}
int wmain(int argc,wchar_t **argv) {
    if(!env(L"CRISP_TEST_OUT",output,32768)||!env(L"CRISP_TEST_EVENT",event_name,256)||
        !GetModuleFileNameW(NULL,self,32768))return 80;
    if(argc==2&&!wcscmp(argv[1],L"--middle"))return child(L"--leaf")?41:81;
    if(argc==2&&!wcscmp(argv[1],L"--leaf")) {
        wchar_t pid[32];if(!env(L"CRISP_TEST_PARENT",pid,32)||!env(L"CRISP_TEST_SOURCE",source,32768))return 82;
        HANDLE parent=OpenProcess(SYNCHRONIZE,FALSE,(DWORD)wcstoul(pid,NULL,10));
        HANDLE ready=OpenEventW(EVENT_MODIFY_STATE,FALSE,event_name);
        if(!parent||!ready||!SetEvent(ready))return 83;
        CloseHandle(ready);
        DWORD exited=WaitForSingleObject(parent,5000);CloseHandle(parent);
        if(exited!=WAIT_OBJECT_0||!put(L"leaf-running","parent-exited\n"))return 84;
        // The test releases us only after independently observing whether the
        // outer launcher still owns the job and private extraction directory.
        ULONGLONG deadline=GetTickCount64()+8000;
        while(!exists(L"release")&&GetTickCount64()<deadline)Sleep(10);
        if(!exists(L"release"))return 85;
        wchar_t resource[32768];wcscpy(resource,self);
        wchar_t *slash=wcsrchr(resource,L'\\');if(!slash)slash=wcsrchr(resource,L'/');if(!slash)return 86;
        wcscpy(slash+1,L"lib/marker.txt");
        FILE *program=_wfopen(source,L"rb"),*data=_wfopen(resource,L"rb");
        if(!program||!data)return 87;
        char bytes[16]={0};size_t count=fread(bytes,1,sizeof(bytes),data);
        int first=fgetc(program);fclose(program);fclose(data);
        if(first!='E'||count!=10||memcmp(bytes,"resource!\n",10))return 88;
        return put(L"leaf-complete","resources-preserved\n")?0:89;
    }
    if(argc<2)return 90;
    wchar_t pid[32],status[32];swprintf(pid,32,L"%lu",GetCurrentProcessId());
    if(!SetEnvironmentVariableW(L"CRISP_TEST_PARENT",pid)||!SetEnvironmentVariableW(L"CRISP_TEST_SOURCE",argv[1])||
        !env(L"CRISP_TEST_STATUS",status,32))return 91;
    HANDLE ready=CreateEventW(NULL,TRUE,FALSE,event_name);if(!ready||!child(L"--middle"))return 92;
    DWORD started=WaitForSingleObject(ready,5000);CloseHandle(ready);
    return started==WAIT_OBJECT_0?_wtoi(status):93;
}
`;

function trailer(files) {
    const count = Buffer.alloc(4); count.writeUInt32LE(files.length);
    const payload = Buffer.concat([count, ...files.flatMap(([path, mode, bytes]) => {
        const name = Buffer.from(path), data = Buffer.from(bytes), header = Buffer.alloc(16);
        header.writeUInt32LE(name.length); header.writeUInt32LE(mode, 4); header.writeBigUInt64LE(BigInt(data.length), 8);
        return [header, name, data];
    })]);
    const footer = Buffer.alloc(32); footer.write('CRISPSDLBNDL1'); footer.writeBigUInt64LE(BigInt(payload.length), 16);
    return Buffer.concat([payload, footer]);
}
async function exists(path) { try { await access(path); return true; } catch (error) { if (error.code === 'ENOENT') return false; throw error; } }
async function until(predicate, description) {
    const deadline = Date.now() + 7000;
    while (Date.now() < deadline) { if (await predicate()) return; await delay(10); }
    assert.fail('Timed out: ' + description);
}

test('Windows IDE packages retain descendants and resources after editor exit while text package lifetime is unchanged', {
    skip: !windows ? 'native Windows process/job execution required' : compilerMissing && !required && 'native Windows C compiler unavailable',
    timeout: 35000
}, async t => {
    assert.ok(!compilerMissing, 'CRISPBASIC_REQUIRE_SDL_LAUNCHER_CC requires the native Windows C compiler');
    const directory = await mkdtemp(join(tmpdir(), 'crisp-winlife-'));
    t.after(() => rm(directory, {recursive: true, force: true, maxRetries: 20, retryDelay: 50}));
    const stub = join(directory, 'launcher.exe'), runtime = join(directory, 'runtime.exe'), source = join(directory, 'runtime.c');
    await writeFile(source, runtimeSource);
    execFileSync(compiler, ['-std=c11', '-municode', launcher, '-o', stub, '-ladvapi32', '-lbcrypt']);
    execFileSync(compiler, ['-std=c11', '-municode', source, '-o', runtime]);
    const launcherBytes = await readFile(stub), runtimeBytes = await readFile(runtime);
    for (const [name, binary, status] of [['ide-zero', true, 0], ['ide-nonzero', true, 37], ['text', false, 37]]) {
        await t.test(name, async t => {
            const output = join(directory, name + ' output'), extraction = join(directory, name + ' tmp');
            await mkdir(output); await mkdir(extraction);
            const files = [['runtime/bbcsdl.exe', 0o700, runtimeBytes], ['runtime/lib/marker.txt', 0o600, 'resource!\n']];
            if (binary) files.push(['runtime/examples/tools/SDLIDE.bbc', 0o600, 'END\n'],
                ['crispbasic/entrypoint', 0o600, 'CRISPBASIC-SDL-ENTRY-1\nbinary\nruntime/examples/tools/SDLIDE.bbc\n']);
            else files.push(['program/main.bas', 0o600, 'END\n']);
            const application = join(directory, name + '.exe');
            await writeFile(application, Buffer.concat([launcherBytes, trailer(files)]));
            const child = spawn(application, [], {stdio: 'ignore', env: {...process.env, TMPDIR: extraction,
                CRISP_TEST_OUT: output, CRISP_TEST_STATUS: String(status),
                CRISP_TEST_EVENT: 'Local\\CrispSdlLife-' + process.pid + '-' + name + '-' + Date.now()}});
            let exit, failure;
            child.once('error', error => { failure = error; });
            child.once('exit', (code, signal) => { exit = {code, signal}; });
            t.after(() => { if (!exit) child.kill(); });
            if (binary) {
                await until(async () => {
                    if (failure || exit) return true;
                    try { return await readFile(join(output, 'leaf-running'), 'utf8') === 'parent-exited\n'; }
                    catch (error) { if (error.code === 'ENOENT') return false; throw error; }
                }, 'leaf observes editor exit');
                assert.ifError(failure); assert.equal(exit, undefined, 'launcher must outlive the editor while its grandchild is active');
                assert.equal(await readFile(join(output, 'leaf-running'), 'utf8'), 'parent-exited\n');
                assert.equal((await readdir(extraction)).length, 1, 'private resources must remain until descendants exit');
                await writeFile(join(output, 'release'), 'go');
                await until(() => failure || exit, 'launcher exits after its descendants');
                assert.ifError(failure); assert.deepEqual(exit, {code: status, signal: null});
                assert.equal(await readFile(join(output, 'leaf-complete'), 'utf8'), 'resources-preserved\n');
                assert.deepEqual(await readdir(extraction), [], 'private extraction must be removed after the process tree finishes');
            } else {
                await until(() => failure || exit, 'text launcher retains its parent-exit lifetime');
                assert.ifError(failure); assert.deepEqual(exit, {code: status, signal: null});
                await writeFile(join(output, 'release'), 'go');
                await delay(100);
                assert.equal(await exists(join(output, 'leaf-complete')), false, 'text descendants must still be terminated with their job');
            }
        });
    }
});
