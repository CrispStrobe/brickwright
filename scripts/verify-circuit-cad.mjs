// SPDX-License-Identifier: BSD-3-Clause
// Runs against the complete shipping GUI, real Scratch VM, Board, worker and Jolt.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const url=process.env.PROOF_URL || 'http://127.0.0.1:8134/';
const engine=process.argv.includes('--webkit')?webkit:chromium;
const browser=await engine.launch({headless:true,args:engine===chromium?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],...(engine===chromium&&process.env.BW_BROWSER_EXECUTABLE?{executablePath:process.env.BW_BROWSER_EXECUTABLE}:{})});
const page=await browser.newPage({viewport:process.argv.includes('--ipad')?{width:1024,height:768}:{width:1366,height:1024},hasTouch:engine===webkit||process.argv.includes('--ipad'),serviceWorkers:'block'}),errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message);});
page.on('dialog',d=>d.accept());page.setDefaultTimeout(180000);
const wait=predicate=>page.waitForFunction(predicate,null,{polling:100,timeout:180000});
await page.addInitScript(()=>{localStorage.setItem('bw-starter-v1-complete','1');localStorage.setItem('bw-cad-enabled','1');});
const flavor=`${engine===webkit?'webkit':'chromium'}-${process.argv.includes('--firmware')?'firmware':'blocks'}`;
const out='artifacts/circuit-cad';await mkdir(out,{recursive:true});
const pulse=setInterval(()=>page.evaluate(()=>window.__brickwrightStore?.getState()?.scratchGui?.vm?.runtime?.cadCircuitSimulation?.state()).then(s=>console.log('progress',s?.phase,s?.time,s?.error)).catch(()=>{}),10000);
try{
 await page.goto(url,{waitUntil:'commit'});
 // The CAD bridges (runtime.cadCircuitSimulation) install from a lazy chunk after first paint (lib/bw-cad-host.js).
 await wait(()=>window.__brickwrightStore?.getState()?.scratchGui?.vm?.runtime?.cadCircuitSimulation);
 console.log('GUI ready');
 await page.getByRole('tab',{name:'CAD',exact:true}).click();await wait(()=>window.__bwCad?.editor);
 if(process.argv.includes('--presets')){
  const cad=page.getByTestId('bw-cad-tab');await cad.getByRole('button',{name:'Shapes',exact:true}).click();
  const shapes=cad.getByRole('dialog',{name:'Shape library',exact:true});
  for(const name of ['Mantis 3-servo walker','Cyclone 2-axis gantry sorter','Helios turret catapult']){
   await shapes.getByLabel('Search shapes',{exact:true}).fill(name);
   assert.ok(await shapes.getByRole('button',{name:`Add ${name}`,exact:true}).isVisible(),name);
  }
  await shapes.getByRole('button',{name:'Close shape library',exact:true}).click();
  console.log('PASS Mantis, Cyclone and Helios are available in the shipping shape picker');
 }
 if(process.argv.includes('--dark')){
  if(!await page.getByTestId('bw-settings-menu-trigger').isVisible())await page.getByTestId('bw-chrome-toggle').click();
  await page.getByTestId('bw-settings-menu-trigger').click();const preference=page.getByLabel(/Color mode/i);
  if(!await preference.isVisible())await page.getByText('Preferences',{exact:true}).click();await preference.selectOption('dark');await page.keyboard.press('Escape');
  await wait(()=>window.__bwCad?.editor.colorMode==='dark');
  if(!await page.evaluate(()=>document.body.classList.contains('bw-compact-chrome')))await page.getByTestId('bw-chrome-toggle').click();
 }
 if(process.argv.includes('--library')){
  const cad=page.getByTestId('bw-cad-tab');await cad.getByRole('button',{name:'Model library',exact:true}).click();
  const models=cad.getByRole('dialog',{name:'Model library',exact:true}),filter=models.getByLabel('Model type',{exact:true});
  const cards=models.locator('.model-library-card:has(.model-card-meta)');
  const list=models.locator('.model-library-list');
  const allCards=models.locator('.model-library-card');
  await filter.selectOption('source');await wait(()=>Number(document.querySelector('[data-testid="bw-cad-tab"] [data-state]')?.shadowRoot?.querySelector('.model-library-list')?.getAttribute('data-model-count'))>=154);
  const sources=Number(await list.getAttribute('data-model-count'));assert.ok(sources>=154,'editable sources must remain available');
  await filter.selectOption('');
  const adafruit=models.locator('.model-library-card[data-archive-folder]');
  let thumbnailCount=0,archiveImageCount=0;
  const checkPreview=async(image,width,height)=>{
   await image.scrollIntoViewIfNeeded();
   await page.waitForFunction(node=>node.complete&&node.naturalWidth>0,await image.elementHandle());
   if(width)assert.deepEqual(await image.evaluate(node=>[node.naturalWidth,node.naturalHeight]),[width,height]);
  };
  let visited=0;
  for(;;){
   const loaded=await allCards.count();
   for(let index=visited;index<loaded;index++){
    const card=allCards.nth(index);
    if(await card.locator('.model-card-meta').count()&&!await card.getAttribute('data-kcad-model')){
     await checkPreview(card.locator('img'));thumbnailCount++;
    }else if(await card.locator('img[data-adafruit-preview]').count()){
     await checkPreview(card.locator('img[data-adafruit-preview]'),256,192);archiveImageCount++;
    }
   }
   visited=loaded;
   if(loaded>=Number(await list.getAttribute('data-model-count')))break;
   await list.evaluate(element=>{element.scrollTop=element.scrollHeight;});
   await allCards.nth(loaded).waitFor({state:'attached'});
  }
  assert.ok(thumbnailCount>=302,'every curated thumbnail must decode');assert.equal(archiveImageCount,482);
  const thumbnails={models:thumbnailCount,failures:[]},archiveImages={models:archiveImageCount,failures:[]};
  await models.getByLabel('Search models').fill('Adafruit');await adafruit.first().click();await page.screenshot({path:`${out}/${flavor}-adafruit.png`,animations:'disabled',timeout:10000});
  await models.getByLabel('Search models').fill('1602 CAP1188');await adafruit.first().click();assert.ok(await models.locator('.model-library-preview img[data-adafruit-preview]').isVisible());await models.getByLabel('Search models').fill('');
  let downloads=0;const downloaded=()=>downloads++;page.on('download',downloaded);
  await page.evaluate(()=>{window.__libraryInitialRoots=window.__bwCad.editor.session.state.document.roots.length;});
  await filter.selectOption('source');await cards.first().click();assert.ok(await models.locator('.model-library-preview img').isVisible());
  await models.getByRole('button',{name:'Insert editable source',exact:true}).click();
  await wait(()=>window.__bwCad.editor.session.state.document.roots.length>window.__libraryInitialRoots);
  const source=await page.evaluate(()=>{const s=window.__bwCad.editor.session.state,n=s.document.nodes[s.selection[0]];return{kind:n.kind,source:n.program?.source,provenance:n.provenance?.length};});
  assert.equal(source.kind,'code');assert.ok(source.source?.length);assert.ok(source.provenance);
  await page.evaluate(()=>window.__bwCad.editor.whenIdle());await filter.selectOption('mesh');
  let meshes=0;await visitPages(async()=>{meshes+=await cards.count();});assert.ok(meshes>=148);
  await filter.selectOption('source');await filter.selectOption('mesh');
  await cards.first().click();await models.getByRole('button',{name:'Insert selected STL',exact:true}).click();
  await wait(()=>window.__bwCad.editor.session.state.document.roots.length>=window.__libraryInitialRoots+2);
  const mesh=await page.evaluate(()=>{const s=window.__bwCad.editor.session.state,n=s.document.nodes[s.selection[0]];return{kind:n.kind,provenance:n.provenance?.length};});assert.equal(mesh.kind,'mesh');assert.ok(mesh.provenance);assert.equal(downloads,0,'insertion must not become a browser download');page.off('download',downloaded);
  await writeFile(`${out}/library-verification.json`,JSON.stringify({sources,meshes,thumbnails,archiveImages,sourceInserted:source.kind,meshInserted:mesh.kind,downloads},null,2));
  await models.getByRole('button',{name:'Close model library'}).click();console.log(`PASS ${thumbnails.models} curated previews, ${sources} editable sources, ${meshes} meshes, ${archiveImages.models} Adafruit previews, and direct source/STL insertion`);
 }
 const controls=page.getByTestId('bw-cad-program-toolbar'),settings=page.getByTestId('bw-cad-program-settings');
 const layout=()=>page.evaluate(()=>{const host=document.querySelector('[data-testid="bw-cad-tab"] [data-state]'),root=host.shadowRoot,b=root.querySelector('.viewport').getBoundingClientRect(),h=host.getBoundingClientRect(),bar=document.querySelector('[data-testid="bw-cad-program-toolbar"]').getBoundingClientRect();return{viewportTop:b.top,viewportHeight:b.height,header:b.top-h.top,controlsTop:bar.top,compact:document.body.classList.contains('bw-compact-chrome'),fileMenuVisible:[...root.querySelectorAll('summary')].some(s=>s.getAttribute('aria-label')==='File menu'&&s.getBoundingClientRect().height>0)};});
 const beforeSetup=await layout();assert.ok(beforeSetup.header<=64,JSON.stringify(beforeSetup));assert.equal(beforeSetup.compact,false,'opening CAD keeps the chosen chrome; since d9aa15eef it no longer forces the compact strip');assert.equal(beforeSetup.fileMenuVisible,false);
 await settings.click();const panel=page.getByTestId('bw-cad-circuit-panel');await panel.waitFor({state:'visible'});const afterSetup=await layout();assert.equal(afterSetup.viewportTop,beforeSetup.viewportTop);assert.equal(afterSetup.viewportHeight,beforeSetup.viewportHeight,'setup drawer must not consume a workspace row');
 await page.screenshot({path:`${out}/${flavor}-setup.png`,animations:'disabled',timeout:10000});
 await panel.getByRole('button',{name:'Close program settings'}).click();await panel.waitFor({state:'hidden'});
 await settings.click();await panel.waitFor({state:'visible'});
 await panel.getByRole('button',{name:'Open Scout example…',exact:true}).click();
 await wait(()=>window.__bwCad?.editor.session.state.document.id==='robot-tt-rover');
 console.log('Demo CAD loaded');
 await page.getByRole('tab',{name:'Circuit',exact:true}).click();
 await wait(()=>window.__brickwrightStore.getState().scratchGui.vm.runtime.circuitBoard?.parts.some(p=>p.id==='left'));
 await page.getByRole('tab',{name:'CAD',exact:true}).click();await page.evaluate(()=>window.__bwCad.editor.whenIdle());
 await page.evaluate(()=>{window.__coupledMaxEncoder=0;window.addEventListener('bw-cad-circuit-status',()=>{const r=window.__brickwrightStore.getState().scratchGui.vm.runtime,b=r.circuitBoard,count=b?.getDeviceState('left')?.count;if(Number.isFinite(count))window.__coupledMaxEncoder=Math.max(window.__coupledMaxEncoder,count);});});
 const before=await page.evaluate(()=>window.__bwCad.editor.session.serialize());
 if(process.argv.includes('--firmware')){await settings.click();await panel.getByLabel('Program runner').selectOption('firmware');await panel.getByRole('button',{name:'Close program settings'}).click();}
 await page.getByTestId('bw-cad-run').click();
 await wait(()=>['running','error'].includes(window.__brickwrightStore.getState().scratchGui.vm.runtime.cadCircuitSimulation.state().phase));
 let state=await page.evaluate(()=>window.__brickwrightStore.getState().scratchGui.vm.runtime.cadCircuitSimulation.state());
 assert.equal(state.phase,'running',state.error);console.log('Shared simulation running');
 await wait(()=>window.__brickwrightStore.getState().scratchGui.vm.runtime.cadCircuitSimulation.state().time>.2);
 console.log('Electrical and mechanical feedback active');
 await page.getByRole('tab',{name:'Code',exact:true}).click();
 // The Scout's encoders give 2 pulses per motor revolution: allow up to 6 s of simulated time for 8 edges.
 await wait(()=>{const r=window.__brickwrightStore.getState().scratchGui.vm.runtime,s=r.cadCircuitSimulation.state();return (s.time>2.5&&(r.circuitBoard?.getDeviceState('left')?.count||0)>=8) || s.time>6 || s.phase!=='running';});
 const result=await page.evaluate(()=>{
  const runtime=window.__brickwrightStore.getState().scratchGui.vm.runtime,b=runtime.circuitBoard,s=runtime.cadCircuitSimulation.state(),f=window.__bwCad.editor.simulation.snapshot();
  return {state:s,frame:f,encoder:b.getDeviceState('left').count,peakEncoder:window.__coupledMaxEncoder,source:window.__bwCad.editor.session.serialize(),pins:b.getPinStates(),stc:runtime.stc,parts:b.parts.map(p=>({id:p.id,kind:p.kind,params:p.params})),voltages:[...b.nodeVoltages]};
 });
 await writeFile(`${out}/latest-debug.json`,JSON.stringify(result,null,2));
 assert.equal(result.state.phase,'running',result.state.error);assert.equal(result.source,before,'preview never changes document or histories');
 const chassis=result.frame.poses.find(p=>p.id==='chassis');assert.ok(Math.hypot(...chassis.positionMm)>10,JSON.stringify(chassis));assert.ok(Math.max(result.peakEncoder,result.encoder)>=8,`program received actual encoder edges: ${JSON.stringify({peak:result.peakEncoder,count:result.encoder,time:result.state.time})}`);
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('bw-open-cad')));
 await controls.waitFor({state:'visible'});
 await controls.getByRole('button',{name:'Stop program',exact:true}).click({force:true});
 const stopped=await page.evaluate(()=>{const r=window.__brickwrightStore.getState().scratchGui.vm.runtime;return {powered:r.circuitBoard.powered,t:String(r.circuitBoard.timeNs),clock:!!r.bwProgramClock};});
 assert.equal(stopped.powered,false);assert.equal(stopped.clock,false);
 await new Promise(r=>setTimeout(r,100));assert.equal(await page.evaluate(()=>String(window.__brickwrightStore.getState().scratchGui.vm.runtime.circuitBoard.timeNs)),stopped.t);
 await page.evaluate(()=>window.__bwCad.editor.frame());
 await page.screenshot({path:`${out}/${flavor}-coupled.png`,animations:'disabled',timeout:10000});
 await controls.getByRole('button',{name:'Reset simulation',exact:true}).click({force:true});assert.equal(await page.evaluate(()=>window.__bwCad.editor.simulation.snapshot().time),0);
 delete result.source;await writeFile(`${out}/${flavor}-result.json`,JSON.stringify({...result,stopped,errors},null,2));
 assert.deepEqual(errors,[]);console.log('PASS physical chassis, encoder feedback, immutable source, stop and reset');
} catch(e){console.error(await page.evaluate(()=>({status:window.__brickwrightStore?.getState()?.scratchGui?.vm?.runtime?.cadCircuitSimulation?.state(),clock:(()=>{const c=window.__brickwrightStore?.getState()?.scratchGui?.vm?.runtime?.bwProgramClock;return c?{owedMs:c.owedMs,programMs:c.programMs,simulatedMs:c.simulatedMs,stats:c.stats,pace:c._pace,timers:[...c._timers.values()].map(t=>({due:t.due,every:t.every}))}:null;})(),alerts:[...document.querySelectorAll('[role="alert"]')].map(e=>e.textContent)})).catch(()=>null));await page.screenshot({path:`${out}/failure.png`,timeout:10000}).catch(()=>{});throw e;}finally{clearInterval(pulse);await browser.close();}
