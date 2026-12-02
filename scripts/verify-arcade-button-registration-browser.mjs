#!/usr/bin/env node
import assert from 'node:assert/strict';
import {waitForArcadeImport, waitForBlocksLoaded} from './lib-code-actions.mjs';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {makeCodeProjectFile} from '../overlay/scratch-gui/src/lib/bw-makecode/project-file.js';
import {arcadeToPseudocode} from '../overlay/scratch-gui/src/lib/bw-makecode/arcade-translate.js';
import {BUTTON_REGISTRATION_SOURCE} from '../test/fixtures/arcade-button-registration.mjs';
const imported=arcadeToPseudocode(BUTTON_REGISTRATION_SOURCE);assert.deepEqual(imported.unsupported,[]);
const out=process.env.BW_BUTTON_REGISTRATION_REPORT || 'test-results/arcade-button-registration-browser.json';
const browser=await chromium.launch();const report={errors:[],samples:[]};let page;
try{
 page=await browser.newPage({viewport:{width:1600,height:1000}});
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('bw-starter-v1-complete','1');localStorage.setItem('bw-right-pane-hidden','0');localStorage.setItem('bw-debug-dock','arcade');});
 await page.goto(process.env.BW_BASE_URL || 'http://127.0.0.1:8620/',{waitUntil:'domcontentloaded',timeout:90000});
 report.pageScripts=await page.locator('script[src]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('src')));
 if(process.env.BW_EXPECT_GUI_BUNDLE)assert.ok(report.pageScripts.some(s=>s.endsWith(process.env.BW_EXPECT_GUI_BUNDLE)));
 await page.waitForFunction(()=>Boolean(window.__brickwrightStore?.getState()?.scratchGui?.vm),null,{timeout:60000});
 await page.evaluate(()=>{const r=window.__brickwrightStore.getState().scratchGui.vm.runtime;window.__bwCallbackErrors=[];r.on('BLOCKS_ERROR',e=>window.__bwCallbackErrors.push(String(e)));});
 await page.getByRole('tab',{name:'Code',exact:true}).click();
 const editor=page.locator('[data-testid="bw-code-editor"] .cm-content');await editor.waitFor({state:'visible'});
 await page.getByTestId('bw-device-select').selectOption('arcade');
 await page.waitForFunction(()=>window.__brickwrightStore.getState().scratchGui.vm.runtime.bwDeviceId==='arcade');
 const project=makeCodeProjectFile({'main.ts':BUTTON_REGISTRATION_SOURCE,'pxt.json':JSON.stringify({name:'Button registration',dependencies:{device:'*','color-coded-tilemap':'*'},files:['main.ts']})},{target:'arcade',name:'Button registration'});
 await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({name:'button-registration.mkcd',mimeType:'application/json',buffer:Buffer.from(project)});
 await waitForArcadeImport(page, /Imported the Arcade game.*button-registration/);
 await page.getByRole('button',{name:'⇦ To blocks',exact:true}).click();
 await waitForBlocksLoaded(page, {timeout: 30000});
 await page.waitForFunction(()=>window.__brickwrightStore.getState().scratchGui.vm.extensionManager.isExtensionLoaded('arcade'));
 await page.getByRole('tab',{name:'Blocks',exact:true}).click();await editor.waitFor({state:'hidden'});
 await page.getByTitle('Game Console',{exact:true}).click();
 await page.locator('[class*="green-flag_green-flag"]').first().click();
 const waitValue=async(name,value)=>page.waitForFunction(({name,value})=>window.__brickwrightStore.getState().scratchGui.vm.runtime.targets.flatMap(t=>Object.values(t.variables)).some(v=>v.name.replace(/^Game_/,'')===name && v.value===value),{name,value},{timeout:30000});
 await waitValue('ready',true);
 await page.getByTestId('bw-arcade-a').click();await waitValue('releases',1);
 const snapshot=async()=>page.evaluate(()=>Object.fromEntries(window.__brickwrightStore.getState().scratchGui.vm.runtime.targets.flatMap(t=>Object.values(t.variables)).map(v=>[v.name.replace(/^Game_/,''),v.value])));
 let state=await snapshot();report.samples.push(state);assert.equal(state.trace,'P7R8');assert.equal(state.presses,1);
 await page.getByTestId('bw-arcade-b').click();await waitValue('installs',3);
 await page.getByTestId('bw-arcade-a').click();await waitValue('releases',2);
 state=await snapshot();report.samples.push(state);assert.equal(state.trace,'P7R8P10R11');assert.equal(state.presses,2);
 await page.getByTestId('bw-arcade-right').hover();await page.mouse.down();await waitValue('repeated',true);await page.mouse.up();
 state=await snapshot();report.samples.push(state);assert.equal(state.repeated,true);assert.equal(state.releases,2);
 report.blockErrors=await page.evaluate(()=>window.__bwCallbackErrors);assert.deepEqual(report.blockErrors,[]);assert.deepEqual(report.errors,[]);
 await page.screenshot({path:out.replace(/\.json$/,'.png')});report.status='passed';
}catch(e){report.status='failed';report.failure=e.stack;throw e;}
finally{await fs.writeFile(out,JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify({status:report.status,samples:report.samples}));}
