// Serve chronos-website on 8001; this supplements the responsive journey suite.
const {chromium}=require('../../.qa/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const out='.qa/results/realism';
async function pose(page,n){return page.locator('.chronos-journey').evaluate((h,n)=>{const e=h.journeyExperience;e.current=e.target=n;e.elapsed=2;e.pointer.set(0,0);e.parallax.set(0,0);e.draw();return {camera:e.camera.matrixWorld.toArray(),bones:e.humanStory.hero.meshes[0].skeleton.bones.map(b=>b.matrixWorld.toArray()),state:e.humanStory.state};},n);}
(async()=>{fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true});const errors=[];try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});await page.addInitScript(()=>Object.defineProperty(navigator,'hardwareConcurrency',{value:8}));
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await page.goto('http://localhost:8001/#home');await page.waitForSelector('[data-journey-ready=true]');await pose(page,2);await page.waitForSelector('[data-detail-state=ready]');await page.waitForSelector('[data-characters-ready=true]');
 const quality=await page.locator('.chronos-journey').evaluate(h=>{const e=h.journeyExperience,roots=[e.model,e.production.model,e.humanStory.root];let mapped=0,normals=0,roughness=0;roots.forEach(r=>r.traverse(o=>{if(o.isMesh){mapped+=!!o.material?.map;normals+=!!o.material?.normalMap;roughness+=!!o.material?.roughnessMap}}));return {shadow:e.renderer.shadowMap.enabled,shadowSize:e.key.shadow.mapSize.x,canvases:h.querySelectorAll('canvas').length,mapped,normals,roughness,workerLimit:e.draco.workerLimit};});
 assert(quality.shadow&&quality.shadowSize===2048);assert.equal(quality.canvases,1);assert(quality.mapped>100&&quality.normals>100&&quality.roughness>100);assert.equal(quality.workerLimit,2);
 for(const n of [.29,1.95,2.82,3.48,3.93]){const first=await pose(page,n);await pose(page,4);const second=await pose(page,n);assert.deepEqual(second,first,'History-dependent skeletal crossfade at '+n)}
 await pose(page,4);const render=await page.locator('.chronos-journey').evaluate(h=>({...h.journeyExperience.renderer.info.render}));assert(render.triangles<900000&&render.calls<800);
 // Existing approved models remain byte-identical to the pre-upgrade copies.
 const baseline=JSON.parse(fs.readFileSync('chronos-journey-blender/realism-v2/previous-assets.sha256.json','utf8'));
 for(const [file,hash] of Object.entries(baseline))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash,file);
 await page.evaluate(()=>{window.retiredRealism=document.querySelector('.chronos-journey').journeyExperience;location.hash='contact'});await page.waitForFunction(()=>!window.retiredRealism.alive&&window.retiredRealism.renderer===null&&window.retiredRealism.humanStory===null&&window.retiredRealism.draco.workerPool.length===0);
 assert.deepEqual(errors,[]);fs.writeFileSync(out+'/realism-tests.json',JSON.stringify({passed:true,quality,fullQualityRender:render,deterministicSkeletalCrossfades:true,previousAssetsPreserved:true,errors},null,2));console.log(JSON.stringify({passed:true,quality,render,errors}));
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
