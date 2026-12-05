/* SPDX-License-Identifier: BSD-3-Clause
 * Private extraction and shell-free Windows process launch. */
#define UNICODE
#define _UNICODE
#define _WIN32_WINNT 0x0601
#include <windows.h>
#include <sddl.h>
#include <bcrypt.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>
#include <io.h>
#include <fcntl.h>
#include <errno.h>
#include "launch-entry.h"
static const unsigned char marker[16] = "CRISPSDLBNDL1";
static uint32_t u32(const unsigned char *p) { return p[0] | (uint32_t)p[1]<<8 | (uint32_t)p[2]<<16 | (uint32_t)p[3]<<24; }
static uint64_t u64(const unsigned char *p) { return u32(p) | (uint64_t)u32(p+4)<<32; }
static int read_all(FILE *f, void *p, size_t n) { return fread(p,1,n,f)==n; }
static int path_join(wchar_t *out, const wchar_t *base, const wchar_t *name) {
    return swprintf(out, 32768, L"%ls/%ls", base, name) > 0;
}
static wchar_t *utf8(const char *text) {
    int n = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, text, -1, NULL, 0);
    if (!n) return NULL;
    wchar_t *out = calloc((size_t)n, sizeof(wchar_t));
    if (!out || !MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, text, -1, out, n)) { free(out); return NULL; }
    return out;
}
static int safe_path(char *path) {
    for (char *part = path, *p = path;; p++) {
        unsigned char c = (unsigned char)*p;
        if (c && (c < 32 || c == 127 || strchr("\\<>:\"|?*",c))) return 0;
        if (!c || c == '/') {
            size_t n=(size_t)(p-part);
            if (!n || part[n-1]=='.' || part[n-1]==' ') return 0;
            char base[5]={0}; size_t b=0; while(b<n && b<4 && part[b]!='.') { base[b]=part[b]; b++; }
            if ((b==3 && (!_stricmp(base,"CON") || !_stricmp(base,"PRN") || !_stricmp(base,"AUX") || !_stricmp(base,"NUL"))) ||
                (b==4 && (n==4 || part[4]=='.') && (!_strnicmp(base,"COM",3) || !_strnicmp(base,"LPT",3)) && base[3]>='1' && base[3]<='9')) return 0;
            if (!c) return 1;
            part=p+1;
        }
    }
}
static void remove_tree(const wchar_t *path) {
    DWORD attr=GetFileAttributesW(path);
    if (attr==INVALID_FILE_ATTRIBUTES) return;
    if (!(attr&FILE_ATTRIBUTE_DIRECTORY)) { DeleteFileW(path); return; }
    // Never follow directory junctions or symlinks created by an application.
    if (attr&FILE_ATTRIBUTE_REPARSE_POINT) { RemoveDirectoryW(path); return; }
    wchar_t *pattern=calloc(32768,sizeof(wchar_t)),*next=calloc(32768,sizeof(wchar_t));
    if (!pattern || !next) { free(pattern); free(next); return; }
    if (path_join(pattern,path,L"*")) {
        WIN32_FIND_DATAW entry; HANDLE find=FindFirstFileW(pattern,&entry);
        if (find!=INVALID_HANDLE_VALUE) {
            do {
                if (!wcscmp(entry.cFileName,L".") || !wcscmp(entry.cFileName,L"..")) continue;
                if (path_join(next,path,entry.cFileName)) remove_tree(next);
            } while(FindNextFileW(find,&entry));
            FindClose(find);
        }
    }
    free(pattern);free(next);RemoveDirectoryW(path);
}
static int private_directory(wchar_t *directory) {
    HANDLE token=NULL; DWORD length=0; PTOKEN_USER user=NULL; LPWSTR sid=NULL; PSECURITY_DESCRIPTOR descriptor=NULL;
    wchar_t parent[32768],sddl[512]; int ok=0;
    DWORD n=GetEnvironmentVariableW(L"TMPDIR",parent,32768);
    if (!n) n=GetTempPathW(32768,parent);
    if (!n || n>=32768) return 0;
    if (!OpenProcessToken(GetCurrentProcess(),TOKEN_QUERY,&token)) return 0;
    GetTokenInformation(token,TokenUser,NULL,0,&length);
    user=malloc(length);
    if (!user || !GetTokenInformation(token,TokenUser,user,length,&length) || !ConvertSidToStringSidW(user->User.Sid,&sid)) goto done;
    if (swprintf(sddl,512,L"D:P(A;OICI;FA;;;SY)(A;OICI;FA;;;%ls)",sid)<0 ||
        !ConvertStringSecurityDescriptorToSecurityDescriptorW(sddl,SDDL_REVISION_1,&descriptor,NULL)) goto done;
    SECURITY_ATTRIBUTES security={sizeof(security),descriptor,FALSE};
    for (int attempt=0;attempt<32;attempt++) {
        unsigned char random[16]; wchar_t name[64];
        if (BCryptGenRandom(NULL,random,sizeof(random),BCRYPT_USE_SYSTEM_PREFERRED_RNG)<0) goto done;
        wcscpy(name,L"crispbasic-sdl-");
        for(int i=0;i<16;i++) swprintf(name+14+2*i,3,L"%02x",random[i]);
        if (!path_join(directory,parent,name)) goto done;
        if (CreateDirectoryW(directory,&security)) { ok=1;break; }
        if(GetLastError()!=ERROR_ALREADY_EXISTS) goto done;
    }
done:
    if(descriptor)LocalFree(descriptor);if(sid)LocalFree(sid);free(user);if(token)CloseHandle(token);return ok;
}
static int extract(FILE *file,uint64_t bytes,const wchar_t *root) {
    unsigned char header[16],buffer[65536];
    if(bytes<4 || !read_all(file,header,4))return 0;
    uint32_t count=u32(header);bytes-=4;if(count>10000)return 0;
    for(uint32_t i=0;i<count;i++) {
        if(bytes<16 || !read_all(file,header,16))return 0;
        bytes-=16;uint32_t pathlen=u32(header),mode=u32(header+4);uint64_t size=u64(header+8);
        char name[1025];
        if(!pathlen || pathlen>1024 || size>bytes || pathlen>bytes-size || !read_all(file,name,pathlen))return 0;
        name[pathlen]=0;if(strlen(name)!=pathlen || !safe_path(name) || (mode!=0600 && mode!=0700))return 0;
        bytes-=pathlen+size;wchar_t *relative=utf8(name),*path=calloc(32768,sizeof(wchar_t));
        if(!relative || !path || !path_join(path,root,relative)) {free(relative);free(path);return 0;}
        free(relative);
        for(wchar_t *p=path+wcslen(root)+1;*p;p++)if(*p==L'/') {
            *p=0;int made=CreateDirectoryW(path,NULL);DWORD error=GetLastError(),attr=GetFileAttributesW(path);*p=L'/';
            if(!made && (error!=ERROR_ALREADY_EXISTS || !(attr&FILE_ATTRIBUTE_DIRECTORY) || (attr&FILE_ATTRIBUTE_REPARSE_POINT))) {free(path);return 0;}
        }
        HANDLE output=CreateFileW(path,GENERIC_WRITE,0,NULL,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,NULL);free(path);
        if(output==INVALID_HANDLE_VALUE)return 0;
        while(size) {
            DWORD amount=size<sizeof(buffer)?(DWORD)size:sizeof(buffer),written=0;
            if(!read_all(file,buffer,amount) || !WriteFile(output,buffer,amount,&written,NULL) || written!=amount) {CloseHandle(output);return 0;}
            size-=amount;
        }
        if(!CloseHandle(output))return 0;
    }
    return bytes==0;
}
// Quote one CRT argument, doubling backslashes before quotes and the terminator.
static int argument(wchar_t *command,size_t *used,const wchar_t *value) {
    size_t n=*used;if(n && n<32766)command[n++]=L' ';if(n>=32766)return 0;command[n++]=L'"';
    const wchar_t *p=value;
    for(;;) {
        size_t slashes=0;while(*p==L'\\'){slashes++;p++;}
        size_t copies=slashes*((*p==L'"'||!*p)?2:1);
        if(n+copies+3>=32768)return 0;
        while(copies--)command[n++]=L'\\';
        if(!*p)break;
        if(*p==L'"')command[n++]=L'\\';command[n++]=*p++;
    }
    command[n++]=L'"';command[n]=0;*used=n;return 1;
}
static int wait_for_ide_descendants(HANDLE job) {
    // SDLIDE may quit while a program it launched still uses this extraction.
    // Ordinary job completion-port notifications are not guaranteed, so query
    // the job's actual active count instead of waiting indefinitely for a
    // possibly lost ACTIVE_PROCESS_ZERO packet. The job remains kill-on-close
    // if this launcher is aborted or querying its owned job fails.
    for (;;) {
        JOBOBJECT_BASIC_ACCOUNTING_INFORMATION accounting={0};
        if(!QueryInformationJobObject(job,JobObjectBasicAccountingInformation,
            &accounting,sizeof(accounting),NULL))return 0;
        if(!accounting.ActiveProcesses)return 1;
        Sleep(25);
    }
}
int wmain(int argc,wchar_t **argv) {
    wchar_t executable[32768],directory[32768]={0},runtime[32768],source[32768],cwd[32768],command[32768],descriptor[32768];
    char entry[CRISP_SDL_ENTRY_CAPACITY]="program/main.bas";
    FILE *file=NULL;unsigned char footer[32];int result=125,created=0,binary=0;
    _setmode(_fileno(stdout),_O_BINARY);_setmode(_fileno(stderr),_O_BINARY);
    DWORD length=GetModuleFileNameW(NULL,executable,32768);if(!length || length>=32768)goto fail;
    file=_wfopen(executable,L"rb");if(!file || _fseeki64(file,0,SEEK_END))goto fail;
    int64_t total=_ftelli64(file);
    if(total<32 || _fseeki64(file,total-32,SEEK_SET) || !read_all(file,footer,32) || memcmp(footer,marker,16))goto fail;
    uint64_t payload=u64(footer+16),metadata=u64(footer+24);
    if(payload>(512u<<20) || metadata>(8u<<20) || payload+metadata>(uint64_t)total-32)goto fail;
    if(argc==2 && !wcscmp(argv[1],L"--bundle-info")) {
        if(_fseeki64(file,total-32-(int64_t)metadata,SEEK_SET))goto fail;
        while(metadata--){int c=fgetc(file);if(c==EOF)goto fail;putchar(c);}putchar('\n');fclose(file);return 0;
    }
    if(!private_directory(directory))goto fail;created=1;
    if(_fseeki64(file,total-32-(int64_t)metadata-(int64_t)payload,SEEK_SET) || !extract(file,payload,directory))goto fail;
    fclose(file);file=NULL;
    if(!path_join(descriptor,directory,L"crispbasic/entrypoint"))goto fail;
    file=_wfopen(descriptor,L"rb");
    if(file) {
        if(!crisp_sdl_read_entry(file,entry,sizeof(entry)))goto fail;
        fclose(file);file=NULL;binary=1;
    } else if(errno!=ENOENT)goto fail;
    wchar_t *relative=utf8(entry);
    if(!relative)goto fail;
    int joined=path_join(runtime,directory,L"runtime/bbcsdl.exe") && path_join(source,directory,relative);
    free(relative);if(!joined)goto fail;
    if(WideCharToMultiByte(CP_UTF8,0,source,-1,NULL,0,NULL,NULL)>241) {fprintf(stderr,"CrispBASIC: temporary path is too long for the pinned SDL host\n");goto fail;}
    length=GetCurrentDirectoryW(32768,cwd);if(!length||length>=32768)goto fail;
    if(binary)SetEnvironmentVariableW(L"CRISP_BASIC_SOURCE",NULL);
    else if(!SetEnvironmentVariableW(L"CRISP_BASIC_SOURCE",source))goto fail;
    if(!SetEnvironmentVariableW(L"CRISP_BASIC_PROGRAM_PATH",source) ||
        !SetEnvironmentVariableW(L"CRISP_BASIC_CWD",cwd) || !SetEnvironmentVariableW(L"CRISP_BASIC_BATCH",L"1"))goto fail;
    size_t used=0;command[0]=0;if(!argument(command,&used,runtime)||!argument(command,&used,source))goto fail;
    for(int i=1;i<argc;i++)if(!argument(command,&used,argv[i]))goto fail;
    STARTUPINFOW startup={0};PROCESS_INFORMATION process={0};startup.cb=sizeof(startup);
    startup.dwFlags=STARTF_USESTDHANDLES;startup.hStdInput=GetStdHandle(STD_INPUT_HANDLE);startup.hStdOutput=GetStdHandle(STD_OUTPUT_HANDLE);startup.hStdError=GetStdHandle(STD_ERROR_HANDLE);
    HANDLE job=CreateJobObjectW(NULL,NULL);if(!job)goto fail;
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION limits={0};limits.BasicLimitInformation.LimitFlags=JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    if(!SetInformationJobObject(job,JobObjectExtendedLimitInformation,&limits,sizeof(limits))) {CloseHandle(job);goto fail;}
    if(!CreateProcessW(runtime,command,NULL,NULL,TRUE,CREATE_SUSPENDED,NULL,NULL,&startup,&process)) {CloseHandle(job);goto fail;}
    if(!AssignProcessToJobObject(job,process.hProcess) || ResumeThread(process.hThread)==(DWORD)-1) {
        TerminateProcess(process.hProcess,126);CloseHandle(process.hThread);CloseHandle(process.hProcess);CloseHandle(job);goto fail;
    }
    CloseHandle(process.hThread);DWORD status;
    int exited=WaitForSingleObject(process.hProcess,INFINITE)==WAIT_OBJECT_0 && GetExitCodeProcess(process.hProcess,&status);
    if(exited)result=(int)status;
    // Release our reference to the exited parent before querying active job
    // members. Preserve its status; a child's result must not replace it.
    CloseHandle(process.hProcess);
    if(binary && exited && !wait_for_ide_descendants(job)) {
        DWORD error=GetLastError();CloseHandle(job);SetLastError(error);result=125;goto fail;
    }
    CloseHandle(job);goto done;
fail:
    fprintf(stderr,"CrispBASIC: invalid full SDL bundle or failed extraction/launch (Windows %lu)\n",GetLastError());
done:
    if(file)fclose(file);if(created)remove_tree(directory);return result;
}
