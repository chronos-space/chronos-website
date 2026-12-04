const {chromium}=require('../../.qa/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const out='.qa/results/core';
async function inspect(page,time,scroll=0){
 return page.locator('#chronos-core').evaluate((h,{time,scroll})=>{
  const e=h.coreExperience;e.elapsed=time;e.scroll=scroll;e.draw();
  const p=e.center.clone();let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const mesh of e.meshes){const a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).project(e.camera);minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
  }}
  const r=h.getBoundingClientRect(),bounds={left:r.left+(minX+1)*r.width/2,right:r.left+(maxX+1)*r.width/2,top:r.top+(1-maxY)*r.height/2,bottom:r.top+(1-minY)*r.height/2};
  const walker=document.createTreeWalker(document.querySelector('.lab-home-copy'),NodeFilter.SHOW_TEXT);let n,overlap=false;
  while(n=walker.nextNode()){const range=document.createRange();range.selectNodeContents(n);for(const t of range.getClientRects())if(t.left<bounds.right&&t.right>bounds.left&&t.top<bounds.bottom&&t.bottom>bounds.top)overlap=true;}
  const joint=(shaft,bearing)=>{
   const a=e.model.getObjectByName(shaft),b=e.model.getObjectByName(bearing);return a.getWorldPosition(p).distanceTo(b.getWorldPosition(p.clone()));
  };
  return {minX,maxX,minY,maxY,bounds,overlap,assembly:e.assembly,meshes:e.meshes.length,triangles:e.renderer.info.render.triangles,calls:e.renderer.info.render.calls,
   matrices:e.nodes.map(n=>n.matrixWorld.toArray()),joints:[joint('Outer_trunnion_shaft','Fixed_trunnion_housing'),joint('Inner_Z_trunnion','Z_bearing_housing'),joint('Cassette_Y_axle','Cassette_Y_bearing')],overflow:document.documentElement.scrollWidth>innerWidth};
 },{time,scroll});
}
function framing(info,width){assert(info.minX> -1&&info.maxX<1&&info.minY> -1&&info.maxY<1,JSON.stringify({width,info}));assert(!info.overlap,'Core overlaps hero text');assert(!info.overflow);assert(info.bounds.left>0&&info.bounds.right<width);}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true});const errors=[],results=[];
 try{
  const asset=fs.readFileSync('chronos-website/assets/models/chronos/chronos_core.glb');assert(asset.length<10_000_000);assert.deepEqual(asset,fs.readFileSync('chronos-core-blender/chronos_core.glb'));
  for(const [width,height,motion] of [[1920,1080,'no-preference'],[1440,900,'no-preference'],[1024,600,'no-preference'],[768,1024,'no-preference'],[390,844,'no-preference'],[320,568,'no-preference'],[1440,900,'reduce']]){
   console.log('Checking',width,height,motion);
   const page=await browser.newPage({viewport:{width,height},reducedMotion:motion});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   await page.goto('http://localhost:8001/#home');await page.waitForSelector('[data-core-state=ready]');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(900);
   assert.match(await page.locator('h1').innerText(),/BUILDING\s+THE CAPACITY\s+TO PRODUCE/);assert.equal(await page.locator('#hero-canvas').count(),0);
   const poses=[];for(const t of [0,1.7,8,30,80,110]){const info=await inspect(page,t);framing(info,width);poses.push(info);}
   assert.equal(poses[0].meshes,184);assert(poses[0].triangles<100000);assert(poses[0].calls<200);
   if(motion==='reduce'){
    assert.equal(poses[0].assembly,1);assert.deepEqual(poses[0].matrices,poses[3].matrices);
    const frames=await page.locator('#chronos-core').evaluate(h=>h.coreExperience.frames);await page.waitForTimeout(250);assert.equal(await page.locator('#chronos-core').evaluate(h=>h.coreExperience.frames),frames);
   }else{
    assert.equal(poses[0].assembly,0);assert.equal(poses[2].assembly,1);assert.notDeepEqual(poses[2].matrices,poses[3].matrices);
    for(let j=0;j<3;j++)assert(Math.abs(poses[2].joints[j]-poses[3].joints[j])<1e-6,'Kinetic pivot lost its bearing alignment');
   }
   await inspect(page,0);await page.screenshot({path:`${out}/${width}-${motion}-initial.png`});await inspect(page,8);await page.screenshot({path:`${out}/${width}-${motion}-complete.png`});
   if(width<=760){await page.locator('.lab-core-exhibit').scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/${width}-${motion}-sculpture.png`});}
   const before=await inspect(page,8,0);const during=await inspect(page,8,.55);framing(during,width);const after=await inspect(page,8,0);assert.deepEqual(before.matrices,after.matrices,'Reverse scroll changed the settled pose');
   if(width===1440&&motion==='no-preference'){
    await page.evaluate(()=>window.scrollTo(0,240));await page.waitForTimeout(300);await page.screenshot({path:`${out}/partial-scroll.png`});
    await page.locator('.lab-home-hero + .lab-discipline-band').scrollIntoViewIfNeeded();await page.evaluate(()=>window.scrollBy(0,650));await page.waitForTimeout(350);
    const f=await page.locator('#chronos-core').evaluate(h=>h.coreExperience.frames);await page.waitForTimeout(300);assert.equal(await page.locator('#chronos-core').evaluate(h=>h.coreExperience.frames),f,'Offscreen Core still renders');
    await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(400);assert(await page.locator('#chronos-core').evaluate(h=>h.coreExperience.frames)>f);
   }
   await page.locator('#chronos-core').evaluate(h=>window.retiredCore=h.coreExperience);await page.locator('.lab-home-copy a[href="#programs"]').click();await page.waitForSelector('.pe-sequence');assert(await page.evaluate(()=>!retiredCore.alive&&retiredCore.renderer===null&&retiredCore.model===null&&retiredCore.frame===0));
   await page.goBack();await page.waitForSelector('[data-core-state=ready]');await page.reload();await page.waitForSelector('[data-core-state=ready]');assert.equal(await page.evaluate(()=>scrollY),0);
   results.push({width,height,motion,poses});await page.close();
  }
  // The page and links stay usable without WebGL or a usable GLB response.
  for(const mode of ['no-webgl','bad-model']){
   const page=await browser.newPage();if(mode==='no-webgl')await page.addInitScript(()=>{window.WebGL2RenderingContext=undefined;});
   else await page.route('**/chronos_core.glb',route=>route.fulfill({status:200,body:'invalid glb'}));
   await page.goto('http://localhost:8001/#home');await page.waitForSelector('[data-core-state=fallback]');assert(await page.locator('h1').isVisible());assert(await page.locator('.core-status').isVisible());await page.locator('.lab-home-copy a[href="#about"]').click();await page.waitForSelector('.lab-about');await page.close();
  }
  // Native touch scrolling must pass through the visual without a drag handler.
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await touch.goto('http://localhost:8001/#home');await touch.waitForSelector('[data-core-state=ready]');const client=await touch.context().newCDPSession(touch);
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:700}]});for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:190,y:700-i*45}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.waitForTimeout(300);assert(await touch.evaluate(()=>scrollY)>100);await touch.close();
  assert.deepEqual(errors,[]);fs.writeFileSync(`${out}/results.json`,JSON.stringify({passed:true,assetSha256:crypto.createHash('sha256').update(asset).digest('hex'),results,errors,fallback:true,touch:true},null,2));console.log(JSON.stringify({passed:true,configurations:results.length,errors,fallback:true,touch:true}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
