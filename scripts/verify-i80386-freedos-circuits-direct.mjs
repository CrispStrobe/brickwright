/** Materialize one exact-source FreeDOS browser probe with direct Circuit input. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname,join,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
// Frozen accepted parent: the current browser driver has a separate qualification history.
export const acceptedParentSource='test/fixtures/i80386-freedos/accepted-browser-2026-10-07.mjs';
export const candidateQualification='unqualified-current-ui-derivative';
const parentPath=join(root,acceptedParentSource);
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
export const parentSha256='0cb78e14ac17c882fa4bfe62d65320f5fe27d66891d76ccaa1cd01436d75fc92';
const circuitAnchor="        await page.getByRole('tab',{name:/Circuit/}).click();\n";
const reportAnchor='        interactions = {before,fullscreen,resized,circuitTargetPreserved:true,beforeTabs,afterTabs,tabText,guestMousePacket:';
const observedAnchor="        assert.match(tabText,/PS2 DONE/,'guest mouse-program output survives tab roundtrip');";
const returnToCodeAnchor="        assert.equal(await page.evaluate(() => window.__interactionTarget === window.__benchTarget),true,'same machine survives Circuit tab');\n        await page.getByRole('tab',{name:'Code',exact:true}).click();";

// Runs only in the browser around physical VDP keys. It observes the trusted
// DOM events and forwards the real target method with its original receiver;
// it never synthesizes input and preserves the guest pixel-response requirement.
export function observeDirectCircuitKeys(target,element){
 const dom=[],targetCalls=[];
 const eventRows=new WeakMap();
 const document=element.ownerDocument;
 const original=target?.keyIn;
 const available=typeof original==='function';
 const ownDescriptor=available?Object.getOwnPropertyDescriptor(target,'keyIn'):undefined;
 let truncated=false;
 const append=(list,row)=>{if(list.length<64)list.push(row);else truncated=true;};
 const captured=type=>event=>{
  const row={type,code:event.code,key:event.key,
   trusted:event.isTrusted===true,onFocusedElement:event.target===element};
  eventRows.set(event,row);
  append(dom,row);
 };
 const down=captured('keydown'),up=captured('keyup');
 const bubble=event=>{
  const row=eventRows.get(event);
  if(row){row.documentBubbled=true;row.defaultPreventedAfterBubble=event.defaultPrevented===true;}
 };
 const reactRoute=()=>{
  const key=Object.keys(element).find(name=>/^__react(?:InternalInstance|Fiber)\$/.test(name));
  const host=key?element[key]:null;
  let cursor=host,vdpProps=null,scancodePropType='unavailable',videoPropType='unavailable';
  let panelFound=false,panelRunnerKeyIn='unavailable',panelScancodeFnMatches=false,
   panelVideoFnMatches=false;
  for(let depth=0;cursor&&depth<16;depth++,cursor=cursor.return){
   const props=cursor.memoizedProps;
   if(props&&Object.hasOwn(props,'videoFn')){
    vdpProps=props;
    scancodePropType=typeof props.sendScancodeFn;
    videoPropType=typeof props.videoFn;
   }
   const panel=cursor.stateNode;
   if(panel&&typeof panel._scancodeFn==='function'&&panel.state){
    panelFound=true;
    panelRunnerKeyIn=typeof panel.state.runner?.keyIn;
    panelScancodeFnMatches=panel._scancodeFn===vdpProps?.sendScancodeFn;
    panelVideoFnMatches=panel._videoFn===vdpProps?.videoFn;
   }
  }
  return {fiberFound:!!host,hostKeyDown:typeof host?.memoizedProps?.onKeyDown,
   hostKeyUp:typeof host?.memoizedProps?.onKeyUp,scancodePropType,videoPropType,
   panelFound,panelRunnerKeyIn,panelScancodeFnMatches,panelVideoFnMatches};
 };
 element.addEventListener('keydown',down,true);
 element.addEventListener('keyup',up,true);
 document?.addEventListener('keydown',bubble,false);
 document?.addEventListener('keyup',bubble,false);
 let wrapped=null;
 if(available){
  wrapped=function(...args){
   const row={scancode:args[0],receiverIsTarget:this===target};
   try{
    const result=original.apply(this,args);
    row.returnType=typeof result;
    row.accepted=result===true;
    row.refused=result===false;
    append(targetCalls,row);
    return result;
   }catch(error){row.threw=true;append(targetCalls,row);throw error;}
  };
  Object.defineProperty(target,'keyIn',{value:wrapped,writable:true,configurable:true,
   enumerable:ownDescriptor?.enumerable??false});
 }
 return {
  snapshot:()=>({targetKeyInAvailable:available,reactRoute:reactRoute(),
   dom:[...dom],targetCalls:[...targetCalls],truncated}),
  restore:()=>{
   element.removeEventListener('keydown',down,true);
   element.removeEventListener('keyup',up,true);
   document?.removeEventListener('keydown',bubble,false);
   document?.removeEventListener('keyup',bubble,false);
   if(available&&target.keyIn===wrapped){
    if(ownDescriptor)Object.defineProperty(target,'keyIn',ownDescriptor);
    else delete target.keyIn;
   }
  }
 };
}

const circuitBlock=`        let circuitDirect=null;
        try {
        const debuggerView=page.getByRole('button',{name:'Debugger',exact:true});
        await debuggerView.click();
        assert.equal(await debuggerView.getAttribute('aria-pressed'),'true','physical Debugger view button is selected');
        await page.getByTitle('Move debugger back to instruments',{exact:true}).click();
        assert.equal(await page.getByRole('tab',{name:/Circuit/}).getAttribute('aria-selected'),'true','Circuit tab stays selected for direct input');
        const vdp=page.locator('[data-vdp-screen]:visible').first();
        await vdp.waitFor({state:'visible',timeout:30000});
        const vdpCanvas=vdp.locator('canvas');
        await vdpCanvas.click();
        assert.equal(await vdp.evaluate(el=>document.activeElement===el),true,'physical VDP canvas click focuses actual Circuit keyboard target');
        const circuitTextObserver=Function('canvas','return ('+decodeTextPixels.toString()+')({mode:3,width:canvas.width,height:canvas.height,rgba:canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data},'+JSON.stringify(fixedTextGlyphs())+')');
        const circuitText=()=>vdpCanvas.evaluate(circuitTextObserver);
        const circuitShot=async label=>{const file=join(output,label+'.png');const bytes=await vdpCanvas.screenshot({path:file});return {file,sha256:sha256(bytes)};};
        let circuitBeforeText='',circuitBeforeError='';const circuitReadyDeadline=Date.now()+30000;
        while(Date.now()<circuitReadyDeadline){
            try {circuitBeforeText=await circuitText();if(/PS2 DONE/.test(circuitBeforeText))break;}
            catch(error) {circuitBeforeError=String(error);}
            await waitForGuestTime(100_000_000);
        }
        assert.match(circuitBeforeText,/PS2 DONE/,'actual Circuit VDP pixels retain prior guest output: '+circuitBeforeError);
        const circuitBefore={timeNs:Number(await page.evaluate(()=>window.__benchTarget.timeNs())),screen:await circuitShot('circuit-before'),text:circuitBeforeText};
        const installKeyObserver=Function('element','window.__circuitKeyObserver=('+${JSON.stringify(observeDirectCircuitKeys.toString())}+')(window.__benchTarget,element);return window.__circuitKeyObserver.snapshot()');
        const keyObserverStart=await vdp.evaluate(installKeyObserver);
        let circuitAfterText='',keyboardDiagnostics=null;
        try {
            for(const key of ['e','c','h','o','Space','c','i','r','c','u','i','t','o','k','Enter']){
                await page.keyboard.press(key);
                await waitForGuestTime(100_000_000);
            }
            const circuitDeadline=Date.now()+30000;
            while(Date.now()<circuitDeadline){
                circuitAfterText=await circuitText();
                if(/^circuitok\\s*$/m.test(circuitAfterText))break;
                await waitForGuestTime(100_000_000);
            }
        } finally {
            keyboardDiagnostics=await page.evaluate(()=>{
                const observer=window.__circuitKeyObserver;
                if(!observer)return {observerMissing:true};
                let record;
                try {record=observer.snapshot();} catch(error) {record={observerError:String(error)};}
                try {observer.restore();} catch(error) {record.restoreError=String(error);}
                delete window.__circuitKeyObserver;
                return record;
            }).catch(error=>({observerError:String(error)}));
            await writeFile(join(output,'circuit-keyboard-diagnostic.json'),
                JSON.stringify({keyObserverStart,keyboardDiagnostics},null,2)+'\\n').catch(()=>{});
        }
        circuitDirect={before:circuitBefore,after:{timeNs:Number(await page.evaluate(()=>window.__benchTarget.timeNs())),
            screen:await circuitShot('circuit-after'),text:circuitAfterText},focused:await vdp.evaluate(el=>document.activeElement===el),
            tabSelected:await page.getByRole('tab',{name:/Circuit/}).getAttribute('aria-selected'),keys:'echo circuitok,Enter',
            keyObserverStart,keyboardDiagnostics};
        await writeFile(join(output,'circuit-direct.json'),JSON.stringify(circuitDirect,null,2)+'\\n');
        assert.equal(circuitDirect.tabSelected,'true','guest response observed while Circuit tab is selected');
        assert.equal(circuitDirect.focused,true,'Circuit VDP remains focused after physical keys');
        assert.match(circuitAfterText,/^circuitok\\s*$/m,'actual Circuit VDP pixels show guest shell response');
        assert.ok(keyboardDiagnostics&&!keyboardDiagnostics.observerMissing&&
            !keyboardDiagnostics.observerError&&!keyboardDiagnostics.restoreError,
            'Circuit keyboard observer and cleanup completed');
        const expectedCircuitScans=[18,146,46,174,35,163,24,152,57,185,
            46,174,23,151,19,147,46,174,22,150,23,151,20,148,24,152,37,165,28,156];
        assert.deepEqual(keyboardDiagnostics?.targetCalls?.map(event=>event.scancode),expectedCircuitScans,
            'actual Circuit VDP path forwards the exact make/break sequence');
        assert.equal(keyboardDiagnostics?.dom?.length,expectedCircuitScans.length,
            'physical VDP receives one keydown/up per requested key');
        assert.ok(keyboardDiagnostics.dom.every(event=>event.trusted&&event.onFocusedElement),
            'trusted physical events target the focused Circuit VDP');
        assert.ok(keyboardDiagnostics.targetCalls.every(event=>event.receiverIsTarget&&!event.threw),
            'target keyIn is called with its original receiver');
        assert.ok(circuitDirect.after.timeNs>=circuitBefore.timeNs,'guest clock continues through Circuit input');
        } catch(error) {
            const failure={error:String(error),phase:'Circuit direct input',partial:circuitDirect,
                timeNs:await page.evaluate(()=>String(window.__benchTarget?.timeNs?.())).catch(e=>String(e)),
                guestText:await guestText().catch(e=>String(e)),
                visibleVdp:await page.locator('[data-vdp-screen]:visible').count().catch(()=>-1)};
            try {const file=join(output,'circuit-failure.png');const bytes=await page.screenshot({path:file});failure.screen={file,sha256:sha256(bytes)};} catch(screenError) {failure.screenError=String(screenError);}
            await writeFile(join(output,'circuit-direct-failure.json'),JSON.stringify(failure,null,2)+'\\n');
            throw error;
        }
`;

function replaceOnce(source,old,next,label,edits){
 assert.equal(source.split(old).length,2,'one '+label+' seam');
 edits.push({old,next,label});
 return source.replace(old,next);
}
export function deriveCircuitsProbe({parent=readFileSync(parentPath,'utf8')}={}){
 assert.equal(sha256(parent),parentSha256,'exact accepted FreeDOS interaction probe');
 const edits=[];
 let generated=replaceOnce(parent,circuitAnchor,circuitAnchor+circuitBlock,'Circuit tab',edits);
 // Only public control adaptations belong here. The accepted pixel hashes,
 // guest commands and non-injection assertions remain the frozen parent's.
 generated=replaceOnce(generated,
  "    await page.getByTestId('bw-mm-free386-floppy').setInputFiles(",
  "    await page.getByRole('combobox',{name:'Machine type'}).selectOption('i80386');\n    await page.getByTestId('bw-mm-free386-floppy').setInputFiles(",
  'explicit machine selection',edits);
 generated=replaceOnce(generated,
  "        await page.waitForFunction(() => document.fullscreenElement !== null);",
  // gate-shapes-allow: generated control checks cover both opposite fullscreen labels; frozen guest/pixel assertions remain unchanged, and generation claims no browser pass.
  "        await page.getByTestId('bw-machine-fullscreen').getByText('Exit full screen',{exact:true}).waitFor();",
  'entered public full screen control',edits);
 generated=replaceOnce(generated,
  "        await page.waitForFunction(() => document.fullscreenElement === null);",
  "        await page.getByTestId('bw-machine-fullscreen').getByText('Full screen',{exact:true}).waitFor();",
  'exited public full screen control',edits);
 generated=replaceOnce(generated,returnToCodeAnchor,returnToCodeAnchor+"\n"+
  "        const controllerView=page.getByRole('button',{name:'Controller',exact:true});\n"+
  "        await controllerView.click();\n"+
  "        assert.equal(await controllerView.getAttribute('aria-pressed'),'true','physical Controller view is selected for Code keyboard');\n"+
  "        assert.equal(await page.getByRole('tab',{name:'Code',exact:true}).getAttribute('aria-selected'),'true','Code tab stays selected after view switch');",'Code controller view',edits);
 generated=replaceOnce(generated,observedAnchor,observedAnchor+"\n        assert.match(tabText,/^circuitok\\s*$/m,'Circuit guest output survives Code return');",'Code continuity',edits);
 generated=replaceOnce(generated,reportAnchor,reportAnchor.replace('guestMousePacket:','circuitDirect,guestMousePacket:'),'interaction receipt',edits);
 generated=replaceOnce(generated,"schema:'brickwright-lite.i80386-freedos-real-browser.v1'", "schema:'brickwright-lite.i80386-freedos-circuits-direct.v2'",'success schema',edits);
 generated=replaceOnce(generated,"schema:'brickwright-lite.i80386-freedos-real-browser-failure.v1'", "schema:'brickwright-lite.i80386-freedos-circuits-direct-failure.v2'",'failure schema',edits);
 generated=replaceOnce(generated,"const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');",'const root = resolve(process.env.FREEDOS_PROBE_REPO_ROOT || process.cwd());','separate generated module root',edits);
 for(const specifier of ['playwright','./lib/i80386-freedos-interaction.mjs','./lib/i80386-vga-text.mjs']){
  const absolute=specifier==='playwright'?new URL('../node_modules/playwright/index.mjs',import.meta.url):new URL(specifier,import.meta.url);
  generated=replaceOnce(generated,`from '${specifier}';`,`from '${absolute.href}';`,'materialized import '+specifier,edits);
 }
 assert.ok(!generated.includes('window.__benchTarget.keyIn('),'input must use the Circuit VDP browser path');
 let inverse=generated;
 for(const edit of [...edits].reverse())inverse=replaceOnce(inverse,edit.next,edit.old,'inverse '+edit.label,[]);
 assert.equal(inverse,parent,'exact probe inverse');
 return {acceptedParentSource,parentSha256,candidateQualification,generatedSha256:sha256(generated),generated};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 assert.equal(process.argv.length,3,'usage: node verify-i80386-freedos-circuits-direct.mjs OUTPUT_MJS');
 const output=process.argv[2];assert.ok(isAbsolute(output)&&resolve(output)===output,'canonical absolute output path');
 const expected=process.env.BW_EXPECTED_HEAD;
 assert.match(expected??'',/^[a-f0-9]{40}$/,'reviewed exact Lite head');
 const result=deriveCircuitsProbe();
 writeFileSync(output,result.generated,{flag:'wx'});
 writeFileSync(output+'.source.json',JSON.stringify({schema:'brickwright-lite.i80386-freedos-circuits-source.v1',
  probeHead:expected,acceptedParentSource:result.acceptedParentSource,
  parentSha256:result.parentSha256,candidateQualification:result.candidateQualification,
  generatedSha256:result.generatedSha256},null,2)+'\n',{flag:'wx'});
 process.stdout.write(JSON.stringify({probeHead:expected,parentSha256:result.parentSha256,generatedSha256:result.generatedSha256})+'\n');
}
