import pathlib,subprocess,hashlib,json,os
root=pathlib.Path.cwd();out=root/'.build/ci-audit/unit12-mutations';out.mkdir(exist_ok=True)
def sha(data):return hashlib.sha256(data).hexdigest()
panel='overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx'
controls='overlay/scratch-gui/src/containers/controls.jsx'
tab='overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx'
exporter='overlay/scratch-gui/src/lib/bw-makecode/export-arcade.js'
warning="            this.warn('Scratch variable monitors use compact labels on the Arcade screen');"
green="""            window.dispatchEvent(new CustomEvent('bw-green-flag', {
                detail: {runMachine: !intent.editor}
            }));
            this.props.vm.greenFlag();"""
cases=[
 {'name':'placed-s040-mirror-guard','files':[panel,panel.replace('overlay/','packages/')], 'old':'        if (runner?.esp32S040PartId) return;', 'new':'        // Negative control: let the generic mirror read a placed S040.', 'test':'test/s040-display-owner.test.mjs','pattern':'placed S040','expected':'the placed part owns the display'},
 {'name':'cad-solo-pane-takeover','files':[tab], 'old':'this._stagePortalOn() && !this.state.cadCircuitRequested', 'new':'this._stagePortalOn()', 'test':'test/circuit-designer-ux-contract.test.mjs','pattern':'debugger-only pane:', 'expected':'solo, portal=true, CAD=true'},
 {'name':'green-flag-clear-after-vm','files':[controls], 'old':green, 'new':"            this.props.vm.greenFlag();\n"+green.rsplit('\n',1)[0], 'test':'test/circuit-designer-ux-contract.test.mjs','pattern':'Green Flag and Red Flag reach', 'expected':'bw-green-flag'},
 {'name':'sim-omits-vm-run','files':[tab], 'old':'        vm.greenFlag();', 'new':'        void vm; // Negative control: simulation does not run the VM.', 'test':'test/circuit-designer-ux-contract.test.mjs','pattern':'SIM starts the same MCU program', 'expected':'vm-green-flag'},
 {'name':'monitor-warning-removed','files':[exporter], 'old':warning,'new':'            // Negative control: omit the rendering warning.', 'test':'test/makecode-array-occurrence-authority.test.mjs','pattern':'read-only monitor UI metadata', 'expected':'warnings'},
 {'name':'monitor-extra-warning','files':[exporter], 'old':warning,'new':warning+"\n            this.warn('unreviewed extra diagnostic');", 'test':'test/makecode-array-occurrence-authority.test.mjs','pattern':'read-only monitor UI metadata', 'expected':'unreviewed extra diagnostic'}
]
results=[]
for case in cases:
 originals={p:(root/p).read_bytes() for p in case['files']}
 changes=[]
 try:
  for p,data in originals.items():
   text=data.decode();assert text.count(case['old'])==1,(case['name'],p,'mutation must address one statement')
   altered=text.replace(case['old'],case['new']).encode();(root/p).write_bytes(altered)
   changes.append({'path':p,'beforeSha256':sha(data),'mutantSha256':sha(altered)})
  command=['node','--test','--test-reporter=tap','--import','./scripts/lib/register-gui-scope.mjs','--test-name-pattern',case['pattern'],case['test']]
  run=subprocess.run(command,cwd=root,env={**os.environ,'TMPDIR':str(root/'.build/tmp')},capture_output=True,text=True,timeout=45)
  log=out/(case['name']+'.tap');log.write_text(run.stdout+run.stderr)
  assert run.returncode==1,(case['name'],'mutation unexpectedly passed',run.returncode)
  assert '# tests 1\n' in run.stdout and '# fail 1\n' in run.stdout and '# skipped 0\n' in run.stdout,case['name']
  assert "code: 'ERR_ASSERTION'" in run.stdout and case['expected'] in run.stdout,case['name']
  results.append({**case,'changes':changes,'command':command,'exitCode':run.returncode,'rejected':True,'log':str(log.relative_to(root)),'logSha256':sha(log.read_bytes())})
 finally:
  for p,data in originals.items():
   (root/p).write_bytes(data)
   assert (root/p).read_bytes()==data
result={'sourceCommit':subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),'sourceRestoredByteIdentically':True,'mutations':results}
(out/'results.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'sourceCommit':result['sourceCommit'],'rejected':len(results),'restored':True}))
