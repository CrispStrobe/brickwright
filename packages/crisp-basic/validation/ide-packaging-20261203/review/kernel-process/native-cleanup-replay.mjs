import {execFileSync,spawn} from 'node:child_process';
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {observeProcess,stopOwnedProcess,waitForProcessClose} from '/workspace/scratch/8c57e779053b/ide-bundle-integrity/scripts/ide-process-lifecycle.mjs';
const root='/dev/shm/crispbasic-idepack-8c57-temp/cleanup-probe';await mkdir(root,{recursive:true});
await writeFile(root+'/runtime.c',`#define _DEFAULT_SOURCE\n#include <signal.h>\n#include <stdio.h>\n#include <unistd.h>\nint main(void){pid_t c=fork();if(c<0)return 5;if(c)return 23;signal(SIGTERM,SIG_IGN);alarm(5);usleep(150000);printf("DESC:%ld GROUP:%ld\\n",(long)getpid(),(long)getpgrp());fflush(stdout);for(;;)pause();}\n`);
execFileSync('cc',['-std=c99','-Wall','-Wextra','-Werror','/tmp/crispbasic-idepack-8c57e779053b/sdl/launcher.c','-o',root+'/launcher']);
execFileSync('cc',[root+'/runtime.c','-o',root+'/runtime']);
const files=[['runtime/bbcsdl',0o700,await readFile(root+'/runtime')],['runtime/SDLIDE.bbc',0o600,Buffer.from('x')],['crispbasic/entrypoint',0o600,Buffer.from('CRISPBASIC-SDL-ENTRY-1\nbinary\nruntime/SDLIDE.bbc\n')]];
const count=Buffer.alloc(4);count.writeUInt32LE(files.length);const payload=Buffer.concat([count,...files.flatMap(([p,m,b])=>{const n=Buffer.from(p),h=Buffer.alloc(16);h.writeUInt32LE(n.length);h.writeUInt32LE(m,4);h.writeBigUInt64LE(BigInt(b.length),8);return [h,n,b]})]);const foot=Buffer.alloc(32);foot.write('CRISPSDLBNDL1');foot.writeBigUInt64LE(BigInt(payload.length),16);await writeFile(root+'/app',Buffer.concat([await readFile(root+'/launcher'),payload,foot]),{mode:0o700});
const child=spawn(root+'/app',[],{detached:true,env:{...process.env,TMPDIR:root}}),observed=observeProcess(child);let text='',group,pid;const report={};
try {
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('ready timeout')),2000);child.stdout.on('data',b=>{text+=b;const m=/DESC:(\d+) GROUP:(\d+)/.exec(text);if(m){pid=Number(m[1]);group=Number(m[2]);clearTimeout(timer);resolve()}});child.once('error',reject)});
 report.topology={launcher:child.pid,descendant:pid,runtimeGroup:group};
 try {report.cleanup=await stopOwnedProcess(observed,{grace:100,closeTimeout:100});}catch(e){report.cleanupError=e.message;}
 try{process.kill(pid,0);report.descendantStillAlive=true;report.descendantState=(await readFile('/proc/'+pid+'/stat','utf8')).split(') ')[1].split(' ')[0]}catch{report.descendantStillAlive=false}
}finally{
 if(group)try{process.kill(-group,'SIGKILL')}catch{}
 try{report.finalExit=await waitForProcessClose(observed,2000)}catch(e){report.finalError=e.message}
 await writeFile('/tmp/idepack-review-8c57/kernel-process/native-cleanup-report.json',JSON.stringify(report,null,2)+'\n');
 await rm(root,{recursive:true,force:true});
}
console.log(JSON.stringify(report,null,2));
