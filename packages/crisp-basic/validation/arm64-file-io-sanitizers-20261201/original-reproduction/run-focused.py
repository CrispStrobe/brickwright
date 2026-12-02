#!/usr/bin/env python3
import pathlib,json,subprocess,os,re,hashlib,time
root=pathlib.Path(__file__).resolve().parent
repo=root.parent/'crispbasic'
oracle=root/'native-oracle-build/.build/targets/linux-arm64/crispbasic-native'
qemu=root/'root/usr/bin/qemu-aarch64'
sysroot=root/'root/usr/aarch64-linux-gnu'
runner={'executable':str(qemu),'args':['-cpu','cortex-a53','-L',str(sysroot)]}
env={**os.environ,'CRISP_BASIC_C99_CC':str(root/'gcc-through-qemu'),'CRISP_BASIC_TEST_NATIVE_TARGET':'linux-arm64','CRISP_BASIC_TEST_NATIVE_EXECUTABLE':str(oracle),'CRISP_BASIC_TEST_NATIVE_RUNNER':json.dumps(runner)}
command=['node','--test','tests/compiler-file-io-native.test.mjs']
started=time.monotonic()
with (root/'file-io-arm64-tests.log').open('w') as log:
 result=subprocess.run(command,cwd=repo,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=180)
text=(root/'file-io-arm64-tests.log').read_text();counts={k:int(v) for k,v in re.findall(r'(?:#|ℹ) (tests|pass|fail|skipped|cancelled|todo) (\d+)',text)}
report={'command':command,'cwd':str(repo),'environment':{k:v for k,v in env.items() if k.startswith('CRISP_BASIC_')},'status':result.returncode,'counts':counts,'elapsedSeconds':time.monotonic()-started,'sourceCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip(),'oracleReceipt':json.loads((oracle.parent/'native-build.json').read_text()),'compiledElfCount':len((root/'file-io-compiled-elfs.jsonl').read_text().splitlines())}
report['logSha256']=hashlib.sha256((root/'file-io-arm64-tests.log').read_bytes()).hexdigest()
(root/'file-io-arm64-receipt.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
raise SystemExit(result.returncode)
