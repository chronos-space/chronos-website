const {chromium}=require('../../.qa/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('fs'),crypto=require('crypto');
const out='.qa/results/productive-system';
async function inspect(page,time,scroll=0){return page.locator('#productive-system').evaluate((h,{time,scroll})=>{
 const e=h.productiveExperience;e.elapsed=time;e.scroll=scroll;e.draw();const p=e.center.clone();let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const mesh of e.meshes){let visible=true;for(let o=mesh;o;o=o.parent)if(!o.visible)visible=false;if(!visible)continue;const a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).project(e.camera);minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);}}
 const r=h.getBoundingClientRect(),bounds={left:r.left+(minX+1)*r.width/2,right:r.left+(maxX+1)*r.width/2,top:r.top+(1-maxY)*r.height/2,bottom:r.top+(1-minY)*r.height/2};
 const walk=document.createTreeWalker(document.querySelector('.lab-home-copy'),NodeFilter.SHOW_TEXT);let n,overlap=false;while(n=walk.nextNode()){const range=document.createRange();range.selectNodeContents(n);for(const t of range.getClientRects())if(t.left<bounds.right&&t.right>bounds.left&&t.top<bounds.bottom&&t.bottom>bounds.top)overlap=true;}
 const world=name=>e.parts.get(name).getWorldPosition(p).toArray();
 return {minX,maxX,minY,maxY,bounds,overlap,overflow:document.documentElement.scrollWidth>innerWidth,phase:e.phase,production:e.production,assembly:e.assembly,meshCount:e.meshes.length,triangles:e.renderer.info.render.triangles,calls:e.renderer.info.render.calls,matrices:e.nodes.map(o=>o.matrixWorld.toArray()),ram:world('Forming_Ram'),tray:world('Workpiece_Tray'),lid:world('Cover_Shuttle'),folds:e.folds.length};
},{time,scroll});}
function frame(info,width){assert(info.minX> -1&&info.maxX<1&&info.minY> -1&&info.maxY<1,JSON.stringify({width,info}));assert(!info.overlap,'Production scene overlaps text');assert(!info.overflow);assert(info.bounds.left>0&&info.bounds.right<width);}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true}),errors=[],results=[];
 try{
  const asset=fs.readFileSync('chronos-website/assets/models/chronos/chronos_productive_system.glb');assert(asset.length<10_000_000);assert.deepEqual(asset,fs.readFileSync('productive-system-blender/chronos_productive_system.glb'));
  for(const [width,height,motion] of [[1920,1080,'no-preference'],[1440,900,'no-preference'],[1024,600,'no-preference'],[768,1024,'no-preference'],[390,844,'no-preference'],[320,568,'no-preference'],[1440,900,'reduce']]){
   console.log('Checking',width,height,motion);const page=await browser.newPage({viewport:{width,height},reducedMotion:motion});let coreRequests=0;
   page.on('request',r=>{if(r.url().includes('/chronos_core.glb'))coreRequests++});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await page.goto('http://localhost:8001/#home');await page.waitForSelector('#productive-system[data-core-state=ready]');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(850);
   assert.equal(coreRequests,0);assert.equal(await page.locator('#chronos-core').count(),0);assert.match(await page.locator('h1').innerText(),/BUILDING\s+THE CAPACITY\s+TO PRODUCE/);
   const poses=[];for(const t of [.7,1.6,3.7,4.1,5.5,6.4,8.3,8.8,9.8,10.7,11.7,15,27]){const info=await inspect(page,t);frame(info,width);poses.push(info);}
   assert.equal(poses.at(-1).folds,4);assert.equal(poses.at(-1).meshCount,135);assert(poses.at(-1).triangles<70000&&poses.at(-1).calls<160);
   if(motion==='reduce'){
    assert(poses[0].production.finished&&poses[0].assembly===1);assert.deepEqual(poses[0].matrices,poses.at(-1).matrices);const count=await page.locator('#productive-system').evaluate(h=>h.productiveExperience.frames);await page.waitForTimeout(220);assert.equal(await page.locator('#productive-system').evaluate(h=>h.productiveExperience.frames),count);
   }else{
    const raw=poses[3],formed=poses[4],finished=poses.at(-1);assert.equal(raw.production.fold,0);assert.equal(formed.production.fold,1);assert(Math.abs(formed.ram[1]-.05-(formed.tray[1]+.003))<1e-6,'Punch and sheet contact do not align');assert(finished.production.finished);assert(Math.abs(finished.tray[2]+.54)<1e-6);assert(Math.abs(finished.lid[1]-.723)<1e-6);assert.notDeepEqual(poses.at(-2).matrices,finished.matrices,'Idle motion missing');
   }
   for(const [label,t] of [['beginning',1.4],['assembled',3.7],['operating',15]]){await inspect(page,t);await page.screenshot({path:`${out}/${width}-${motion}-${label}.png`});}
   if(width<=760){await page.locator('.lab-production-exhibit').scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/${width}-${motion}-detail.png`});}
   const before=await inspect(page,15,0);frame(await inspect(page,15,.6),width);const after=await inspect(page,15,0);assert.deepEqual(before.matrices,after.matrices,'Reverse scroll changed model state');
   if(width===1440&&motion==='no-preference'){
    await page.evaluate(()=>scrollTo(0,220));await page.waitForTimeout(250);await page.screenshot({path:`${out}/partial-scroll.png`});await page.evaluate(()=>scrollTo(0,1600));await page.waitForTimeout(300);const n=await page.locator('#productive-system').evaluate(h=>h.productiveExperience.frames);await page.waitForTimeout(250);assert.equal(await page.locator('#productive-system').evaluate(h=>h.productiveExperience.frames),n);await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(250);assert(await page.locator('#productive-system').evaluate(h=>h.productiveExperience.frames)>n);
   }
   await page.locator('#productive-system').evaluate(h=>window.oldSystem=h.productiveExperience);await page.locator('.lab-home-copy a[href="#programs"]').click();await page.waitForSelector('.pe-sequence');assert(await page.evaluate(()=>!oldSystem.alive&&oldSystem.renderer===null&&oldSystem.model===null&&oldSystem.parts===null&&oldSystem.frame===0));await page.goBack();await page.waitForSelector('#productive-system[data-core-state=ready]');await page.reload();await page.waitForSelector('#productive-system[data-core-state=ready]');assert.equal(await page.evaluate(()=>scrollY),0);
   results.push({width,height,motion,poses});await page.close();
  }
  for(const mode of ['no-webgl','bad-model']){
   const page=await browser.newPage();if(mode==='no-webgl')await page.addInitScript(()=>window.WebGL2RenderingContext=undefined);else await page.route('**/chronos_productive_system.glb',r=>r.fulfill({status:200,body:'invalid glb'}));
   await page.goto('http://localhost:8001/#home');await page.waitForSelector('#productive-system[data-core-state=fallback]');assert(await page.locator('h1').isVisible());assert(await page.locator('.core-status').isVisible());await page.locator('.lab-home-copy a[href="#about"]').click();await page.waitForSelector('.lab-about');await page.close();
  }
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await touch.goto('http://localhost:8001/#home');await touch.waitForSelector('#productive-system[data-core-state=ready]');const client=await touch.context().newCDPSession(touch);await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:700}]});for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:190,y:700-i*45}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.waitForTimeout(250);assert(await touch.evaluate(()=>scrollY)>100);await touch.close();
  assert.deepEqual(errors,[]);fs.writeFileSync(`${out}/results.json`,JSON.stringify({passed:true,assetSha256:crypto.createHash('sha256').update(asset).digest('hex'),results,errors,fallback:true,touch:true},null,2));console.log(JSON.stringify({passed:true,configurations:results.length,errors,fallback:true,touch:true}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
