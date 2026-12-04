const {chromium}=require('../../.qa/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const out='.qa/results/workspace';
async function inspect(page,elapsed){
 return page.locator('.pe-workspace').evaluate((holder,time)=>{
  const e=holder.workspaceExhibit;e.elapsed=time;e.draw();
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,count=0;
  const point=e.center.clone();e.model.root.traverse(mesh=>{if(!mesh.geometry)return;count++;const a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++){
   point.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).project(e.camera);
   minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y);
  }});
  const r=holder.getBoundingClientRect(),bounds={left:r.left+(minX+1)*r.width/2,right:r.left+(maxX+1)*r.width/2,top:r.top+(1-maxY)*r.height/2,bottom:r.top+(1-minY)*r.height/2};
  const walker=document.createTreeWalker(holder.closest('.pe-scene').querySelector('.pe-copy'),NodeFilter.SHOW_TEXT);let node,overlap=false;
  while(node=walker.nextNode()){const range=document.createRange();range.selectNodeContents(node);for(const t of range.getClientRects())if(t.left<bounds.right&&t.right>bounds.left&&t.top<bounds.bottom&&t.bottom>bounds.top)overlap=true;}
  return {minX,maxX,minY,maxY,bounds,overlap,count,triangles:e.renderer.info.render.triangles,calls:e.renderer.info.render.calls,x:e.model.carriage.position.x,angle:e.model.rotor.rotation.x,summary:e.model.screen.summary,screenTexture:e.model.screenMesh.material.map.isCanvasTexture,alpha:e.renderer.getContext().getContextAttributes().alpha};
 },elapsed);
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true});const errors=[],results=[];
 try{
  for(const [width,height,motion] of [[1920,1080,'no-preference'],[1440,900,'no-preference'],[1024,600,'no-preference'],[768,1024,'no-preference'],[390,844,'no-preference'],[320,568,'no-preference'],[1440,900,'reduce']]){
   console.log('Checking',width,height,motion);const page=await browser.newPage({viewport:{width,height},reducedMotion:motion});page.on('pageerror',e=>(errors.push(e.message),console.error(e.message)));page.on('console',m=>{if(m.type()==='error')(errors.push(m.text()),console.error(m.text()));});
   await page.goto('http://localhost:8001/#programs');await page.waitForSelector('.pe-workspace',{state:'attached'});
   assert.equal(await page.locator('.pe-workspace canvas').count(),0,'Workspace should initialize lazily');
   await page.locator('[data-program-go="04"]').click();await page.locator('.pe-workspace').scrollIntoViewIfNeeded();await page.waitForSelector('[data-workspace-ready="true"]');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1000);
   assert.equal(await page.locator('.pe-visual svg').count(),0);
   const poses=[];for(const time of [0,6,18]){
    const info=await inspect(page,time);assert(info.minX> -1&&info.maxX<1&&info.minY> -1&&info.maxY<1,JSON.stringify({width,info}));assert(!info.overlap,'Workspace overlaps text');assert(info.bounds.left>0&&info.bounds.right<width);assert(info.screenTexture&&info.alpha);assert.deepEqual(info.summary,{open:2,hours:9.5});assert(info.triangles<50000);assert(Math.abs(info.angle+info.x/.004*Math.PI*2)<1e-7);poses.push(info);
   }
   if(motion==='reduce'){assert.equal(poses[1].x,0);const frames=await page.locator('.pe-workspace').evaluate(h=>h.workspaceExhibit.frames);await page.waitForTimeout(300);assert.equal(await page.locator('.pe-workspace').evaluate(h=>h.workspaceExhibit.frames),frames);}else{assert(Math.abs(poses[1].x-.035)<1e-8);assert(Math.abs(poses[2].x+.035)<1e-8);}
   await page.screenshot({path:`${out}/${width}-${motion}.png`,fullPage:width<=900});
   await page.locator('[data-program-go="03"]').click();await page.waitForTimeout(1100);const stopped=await page.locator('.pe-workspace').evaluate(h=>h.workspaceExhibit.frames);await page.waitForTimeout(300);assert.equal(await page.locator('.pe-workspace').evaluate(h=>h.workspaceExhibit.frames),stopped,'Inactive workspace rendered');
   await page.locator('[data-program-go="04"]').click();await page.locator('.pe-workspace').scrollIntoViewIfNeeded();await page.waitForTimeout(1000);assert.equal(await page.locator('[data-program-go="04"]').getAttribute('aria-current'),'step');
   await page.locator('.pe-workspace').evaluate(h=>window.retiredWorkspace=h.workspaceExhibit);await page.locator('#program-scene-04 .pe-action').click();await page.waitForSelector('.lab-program-detail');assert(await page.evaluate(()=>!retiredWorkspace.alive&&retiredWorkspace.renderer===null&&retiredWorkspace.model===null&&retiredWorkspace.frame===0));
   await page.goBack();await page.waitForSelector('.pe-workspace',{state:'attached'});results.push({width,height,motion,poses});await page.close();
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(`${out}/results.json`,JSON.stringify({results,errors},null,2));console.log(JSON.stringify({passed:true,configurations:results.length,errors}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
