const {chromium}=require('../../.qa/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('fs'),crypto=require('crypto');
const out='.qa/results/journey';
async function pose(page,p){return page.locator('.chronos-journey').evaluate((h,p)=>{
 const e=h.journeyExperience;e.current=e.target=p;e.elapsed=2;e.pointer.set(0,0);e.parallax.set(0,0);e.draw();
 const r=e.stage.getBoundingClientRect(),active=[...h.querySelectorAll('.journey-chapter[data-active=true]')],nav=h.querySelector('.journey-nav').getBoundingClientRect();
 const text=active.flatMap(el=>{const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),rects=[];let node;while(node=walker.nextNode()){if(!node.textContent.trim()||getComputedStyle(node.parentElement).display==='none')continue;const range=document.createRange();range.selectNodeContents(node);for(const x of range.getClientRects())if(x.width&&x.height)rects.push({left:x.left,right:x.right,top:x.top,bottom:x.bottom});}return rects;});
 const buildings=[...e.parts.values()].filter(o=>o.name==='Institution_Framework'||o.name.startsWith('Future_Enterprise_')&&/^Future_Enterprise_\d$/.test(o.name)).map(o=>({name:o.name,visible:o.visible,position:o.position.toArray()}));
 return {camera:e.camera.matrixWorld.toArray(),projection:e.camera.projectionMatrix.toArray(),state:e.worldState,production:e.production?.production,active:active.map(el=>Number(el.dataset.chapter)),text,navTop:nav.top,stage:{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height},buildings,unfinished:e.parts.get('Unfinished_Project').matrixWorld.toArray(),human:e.humanStory.state,skins:e.humanStory.hero.meshes.filter(m=>m.isSkinnedMesh).length,clips:[...e.humanStory.hero.actions.keys()],oldFigures:[...e.parts.values()].filter(o=>/^(Departing_Expertise_|Institution_Team_)\d$/.test(o.name)).map(o=>o.visible),triangles:e.renderer.info.render.triangles,calls:e.renderer.info.render.calls,canvases:h.querySelectorAll('canvas').length,overflow:document.documentElement.scrollWidth>innerWidth};
},p);}
function layout(info,width,height,simple=false){assert(!info.overflow);assert.equal(info.canvases,1);assert(info.stage.left===0&&Math.abs(info.stage.right-width)<1);if(simple)return;assert.equal(info.active.length,1);for(const r of info.text){assert(r.left>=0&&r.right<=width+1,JSON.stringify({width,info}));assert(r.top>=info.stage.top-1&&r.bottom<info.navTop+1,JSON.stringify({width,height,info}));}}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true});const errors=[],results=[];
 try{
 const asset=fs.readFileSync('chronos-website/assets/models/chronos/realism-v2/chronos_journey.glb');assert(asset.length<10_000_000);assert.deepEqual(asset,fs.readFileSync('chronos-journey-blender/realism-v2/chronos_journey.glb'));
 for(const [width,height,motion] of [[1440,900,'no-preference'],[1920,1080,'no-preference'],[1024,600,'no-preference'],[768,1024,'no-preference'],[390,844,'no-preference'],[320,568,'no-preference'],[320,844,'no-preference'],[1440,900,'reduce']]){
  console.log('Checking',width,height,motion);const page=await browser.newPage({viewport:{width,height},reducedMotion:motion});let details=0;
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')console.log('Request failed:',r.url(),r.failure()?.errorText)});page.on('request',r=>{if(r.url().includes('chronos_productive_system.glb'))details++});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto('http://localhost:8001/#home');await page.waitForSelector('[data-journey-ready=true]');await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('#productive-system,#chronos-core,#hero-canvas').count(),0);assert.equal(await page.locator('.journey-chapter').count(),5);assert.equal(await page.locator('audio,video').count(),0);
  if(motion!=='reduce')assert.equal(details,0,'Detailed cell loaded before approaching its chapter');
  else await page.waitForSelector('[data-detail-state=ready]');
  const phases=[];for(const n of [0,1,2,3,4]){
   if(n===2){await pose(page,2);await page.waitForSelector('[data-detail-state=ready]');await page.waitForSelector('[data-characters-ready=true]');}
   const info=await pose(page,n);layout(info,width,height,motion==='reduce');phases.push(info);await page.screenshot({path:`${out}/${width}-${motion}-stage-${n}.png`});
  }
  assert.equal(details,1);assert(phases.every(v=>v.skins>0&&v.clips.length===7&&v.oldFigures.every(x=>!x)));assert(phases.every(v=>v.human.recurringCharacter===phases[0].human.recurringCharacter));assert.equal(phases[4].human.finishedBatch,3);assert(phases[4].human.visibleActors.some(a=>a.name==='Supplier'&&a.clip==='PushCart'));assert(phases.at(-1).triangles<450000);assert(phases.at(-1).calls<450);
  if(motion==='reduce'){
   assert.deepEqual(phases[0].camera,phases[4].camera);assert.deepEqual(phases[0].state,phases[4].state);assert(phases[0].production.finished);const count=await page.locator('.chronos-journey').evaluate(h=>h.journeyExperience.frames);await page.waitForTimeout(250);assert.equal(await page.locator('.chronos-journey').evaluate(h=>h.journeyExperience.frames),count);
  }else{
   assert.notDeepEqual(phases[0].camera,phases[1].camera);assert(phases[2].state.organization>0&&phases[2].state.organization<1);assert(phases[4].state.enterprises.every(n=>n===1));assert(phases[4].buildings.every(b=>b.visible));assert(phases[4].production.finished);assert.deepEqual(phases[0].unfinished,phases[4].unfinished);
   assert.equal((await pose(page,2.65)).production.fold,0);assert.equal((await pose(page,2.82)).production.fold,1);
   const earlier=await pose(page,2.1);await pose(page,3.8);const reversed=await pose(page,2.1);assert.deepEqual(earlier.camera,reversed.camera);assert.deepEqual(earlier.state,reversed.state);assert.deepEqual(earlier.production,reversed.production);assert.deepEqual(earlier.human,reversed.human);
   for(const n of [.49,.5,.51,1.5,2.5,3.5])assert.equal((await pose(page,n)).active.length,1,'Overlapping narrative headlines');
   // Exercise actual numbered native scrolling and reverse progression.
   await page.locator('.journey-nav [data-journey-go="3"]').click();await page.waitForFunction(()=>Math.abs(document.querySelector('.chronos-journey').journeyExperience.current-3)<.01);assert.equal(await page.locator('.journey-nav [aria-current=step]').getAttribute('data-journey-go'),'3');
   await page.locator('.journey-nav [data-journey-go="1"]').click();await page.waitForFunction(()=>Math.abs(document.querySelector('.chronos-journey').journeyExperience.current-1)<.01);
   if(width===1440){const previous=await page.locator('.chronos-journey').evaluate(h=>h.journeyExperience.camera.position.toArray());await page.mouse.move(1300,580);await page.waitForTimeout(300);assert.notDeepEqual(await page.locator('.chronos-journey').evaluate(h=>h.journeyExperience.camera.position.toArray()),previous);}
  }
  await page.locator('[data-journey-skip]').click();await page.waitForFunction(()=>document.activeElement?.id==='home-content');await page.waitForFunction(()=>!document.querySelector('.chronos-journey').journeyExperience.visible);const count=await page.locator('.chronos-journey').evaluate(h=>h.journeyExperience.frames);await page.waitForTimeout(250);assert.equal(await page.locator('.chronos-journey').evaluate(h=>h.journeyExperience.frames),count,'Offscreen journey kept rendering');
  await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(600);await page.locator('.chronos-journey').evaluate(h=>window.retiredJourney=h.journeyExperience);if(!await page.locator('#nav a[href="#programs"]').isVisible())await page.locator('#menu-toggle').click();await page.locator('#nav a[href="#programs"]').click();await page.waitForSelector('.pe-sequence');assert(await page.evaluate(()=>!retiredJourney.alive&&retiredJourney.renderer===null&&retiredJourney.model===null&&retiredJourney.production===null&&retiredJourney.parts===null&&retiredJourney.humanStory===null&&retiredJourney.frame===0));
  await page.goBack();await page.waitForSelector('[data-journey-ready=true]');await page.reload();await page.waitForSelector('[data-journey-ready=true]');assert.equal(await page.evaluate(()=>scrollY),0);
  results.push({width,height,motion,phases});await page.close();
 }
 for(const failure of ['no-webgl','bad-world']){
  const page=await browser.newPage();if(failure==='no-webgl')await page.addInitScript(()=>window.WebGL2RenderingContext=undefined);else await page.route('**/chronos_journey.glb',r=>r.fulfill({status:200,body:'invalid glb'}));await page.goto('http://localhost:8001/#home');await page.waitForSelector('[data-journey-ready=fallback]');assert.equal(await page.locator('.journey-chapter[aria-hidden=false]').count(),5);assert(await page.locator('h1').isVisible());await page.locator('.journey-chapter a[href="#programs"]').click();await page.waitForSelector('.pe-sequence');await page.close();
 }
 const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await touch.goto('http://localhost:8001/#home');await touch.waitForSelector('[data-journey-ready=true]');const cdp=await touch.context().newCDPSession(touch);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:660}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:190,y:660-i*45}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.waitForTimeout(300);assert(await touch.evaluate(()=>scrollY)>100);await touch.close();
 assert.deepEqual(errors,[]);fs.writeFileSync(`${out}/results.json`,JSON.stringify({passed:true,assetSha256:crypto.createHash('sha256').update(asset).digest('hex'),results,errors,progressiveLoading:true,nativeTouch:true,fallback:true},null,2));console.log(JSON.stringify({passed:true,configurations:results.length,errors,progressiveLoading:true,nativeTouch:true,fallback:true}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
