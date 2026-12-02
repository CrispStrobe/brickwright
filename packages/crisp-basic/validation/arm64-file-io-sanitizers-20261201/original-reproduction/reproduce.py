#!/usr/bin/env python3
import os,subprocess,pathlib,json,hashlib,time,sys
root=pathlib.Path(__file__).resolve().parent
prefix=root/'root'
cc=prefix/'usr/bin/aarch64-linux-gnu-gcc-13'
variant=sys.argv[1] if len(sys.argv)>1 else 'static'
qemu=prefix/('usr/bin/qemu-aarch64-static' if variant=='static' else 'usr/bin/qemu-aarch64')
sysroot=prefix/'usr/aarch64-linux-gnu'
env=dict(os.environ)
env['PATH']=str(prefix/'usr/bin')+':'+env.get('PATH','')
env['LD_LIBRARY_PATH']=str(prefix/'usr/lib/x86_64-linux-gnu')
env['ASAN_OPTIONS']='detect_leaks=0'
source=root/'minimal.c'
source.write_text('#include <unistd.h>\nint main(void) { return write(1, "entered main\\n", 13) != 13; }\n')
report={'source':source.read_text(),'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'tests':[]}
for label,flags in [('ordinary',[]),('ubsan',['-fsanitize=undefined','-fno-sanitize-recover=all']),('asan',['-fsanitize=address']),('asan-ubsan',['-fsanitize=address,undefined','-fno-sanitize-recover=all'])]:
 binary=root/label
 command=[str(cc),'-B'+str(prefix/'usr/bin')+'/', '--sysroot='+str(prefix),'-std=c99','-pedantic-errors','-O1','-g',*flags,str(source),'-o',str(binary)]
 built=subprocess.run(command,capture_output=True,text=True,env=env,timeout=30)
 result={'label':label,'compileCommand':command,'compileStatus':built.returncode,'compileStdout':built.stdout,'compileStderr':built.stderr}
 if built.returncode==0:
  result['elfSha256']=hashlib.sha256(binary.read_bytes()).hexdigest()
  command=[str(qemu),'-cpu','cortex-a53','-L',str(sysroot),str(binary)]
  result['runCommand']=command
  t=time.monotonic()
  try:
   run=subprocess.run(command,capture_output=True,text=True,env=env,timeout=10)
   result.update(status=run.returncode,stdout=run.stdout,stderr=run.stderr)
  except subprocess.TimeoutExpired as e:
   result.update(status='timeout',stdout=(e.stdout or b'').decode() if isinstance(e.stdout,bytes) else e.stdout,stderr=(e.stderr or b'').decode() if isinstance(e.stderr,bytes) else e.stderr)
  result['elapsedSeconds']=time.monotonic()-t
 report['tests'].append(result)
 print(json.dumps(result),flush=True)
for name,cmd in [('compiler',cc),('qemu',qemu)]:
 r=subprocess.run([str(cmd),'--version'],capture_output=True,text=True,env=env)
 report[name]={'version':r.stdout,'stderr':r.stderr,'status':r.returncode,'sha256':hashlib.sha256(cmd.read_bytes()).hexdigest()}
(root/('minimal-report-'+variant+'.json')).write_text(json.dumps(report,indent=2)+'\n')
