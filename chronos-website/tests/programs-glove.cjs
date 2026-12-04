const {chromium}=require('../../.qa/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const out='.qa/results/programs-glove';

async function pose(page,elapsed){
 return page.locator('.pe-glove').evaluate((el,elapsed)=>{
  const e=el.gloveExhibit;e.elapsed=elapsed;e.draw();
  const r=el.getBoundingClientRect(),point=e.center.clone();let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const mesh of e.meshes)for(let i=0;i<mesh.geometry.attributes.position.count;i++){
   mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).project(e.camera);
   minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y);
  }
  const geometry={left:r.left+(minX+1)*r.width/2,right:r.left+(maxX+1)*r.width/2,top:r.top+(1-maxY)*r.height/2,bottom:r.top+(1-minY)*r.height/2};
  const caption=el.querySelector('figcaption').getBoundingClientRect();
  const text=[];const walker=document.createTreeWalker(el.closest('.pe-scene').querySelector('.pe-copy'),NodeFilter.SHOW_TEXT);let node;
  while(node=walker.nextNode()){const range=document.createRange();range.selectNodeContents(node);text.push(...[...range.getClientRects()].map(r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom})));}
  return {minX,maxX,minY,maxY,geometry,captionTop:caption.top,overlap:text.some(t=>t.left<geometry.right&&t.right>geometry.left&&t.top<geometry.bottom&&t.bottom>geometry.top),poseTime:e.poseTime,
   finger:e.model.getObjectByName('Middle_03').getWorldPosition(e.center.clone()).toArray(),triangles:e.renderer.info.render.triangles};
 },elapsed);
}
function frameCheck(info,width,height,cinematic){
 assert(info.minX> -1&&info.maxX<1&&info.minY> -1&&info.maxY<1,JSON.stringify({width,info}));
 assert(!info.overlap,`Glove overlaps program text at ${width}`);
 assert(info.geometry.left>10&&info.geometry.right<width-10);
 assert(info.geometry.bottom<info.captionTop-3,'Glove collides with concept caption');
 if(cinematic)assert(info.geometry.top>90&&info.geometry.bottom<height-70);
 assert.equal(info.triangles,94518);
}

(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const source=fs.readFileSync('glove-blender/chronos_sign_glove.glb'),publicAsset=fs.readFileSync('chronos-website/assets/models/chronos/chronos_sign_glove.glb');
 assert(source.equals(publicAsset),'Public GLB differs from the approved source export');
 const sourceReport=JSON.parse(fs.readFileSync('glove-blender/verification_report.json','utf8'));assert(sourceReport.passed);
 const browser=await chromium.launch({channel:'chrome',headless:true});const results=[],errors=[];
 for(const [width,height,motion] of [[1440,900,'no-preference'],[1920,1080,'no-preference'],[1280,720,'no-preference'],[1024,600,'no-preference'],[768,1024,'no-preference'],[390,844,'no-preference'],[320,568,'no-preference'],[1440,900,'reduce']]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:motion});let requests=0;
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',request=>{if(request.url().includes('/chronos_sign_glove.glb'))requests++;});
  await page.goto('http://localhost:8001/#programs');
  await page.waitForSelector('[data-glove-loaded=true]',{state:'attached'});
  assert.equal(await page.locator('.pe-glove canvas').count(),0,'Inactive glove allocated a renderer');
  await page.locator('[data-program-go]').nth(2).click();await page.locator('.pe-glove').scrollIntoViewIfNeeded();await page.waitForSelector('[data-glove-ready=true]');
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(950);await page.locator('.pe-glove').scrollIntoViewIfNeeded();
  const model=await page.locator('.pe-glove').evaluate(el=>{
   const e=el.gloveExhibit,body=e.meshes.find(m=>m.name==='Glove_Continuous_Anatomical_Surface');
   const strips=e.meshes.filter(m=>m.name.startsWith('FlexSensor_')&&m.name.endsWith('_laminated_strip'));
   return {meshes:e.meshes.length,bones:body.skeleton.bones.length,strips:strips.length,clip:e.clip.name,roughness:body.material.roughness,color:body.material.color.getHex(),normalMap:!!body.material.normalMap,alpha:e.renderer.getContext().getContextAttributes().alpha,sameBones:strips.every(s=>s.skeleton.bones.every((bone,i)=>bone===body.skeleton.bones[i]))};
  });
  assert.equal(model.meshes,128);assert.equal(model.bones,17);assert.equal(model.strips,5);assert.equal(model.clip,'PartialClosure');assert(model.sameBones&&model.normalMap&&model.alpha);assert(Math.abs(model.roughness-.88)<1e-6);assert.equal(model.color,0x20282c);
  assert.equal(await page.locator('[data-program-media="03"] svg').count(),0);
  const cinematic=width>900&&motion!=='reduce';
  const open=await pose(page,0);frameCheck(open,width,height,cinematic);await page.screenshot({path:`${out}/${width}-${motion}-open.png`});
  const flex=await pose(page,5.5);frameCheck(flex,width,height,cinematic);await page.screenshot({path:`${out}/${width}-${motion}-flex.png`});
  if(motion==='reduce'){
   assert.equal(flex.poseTime,0);const count=await page.locator('.pe-glove').evaluate(el=>el.gloveExhibit.frames);await page.waitForTimeout(220);assert.equal(await page.locator('.pe-glove').evaluate(el=>el.gloveExhibit.frames),count);
  }else{
   assert(flex.poseTime>1);assert(Math.hypot(...flex.finger.map((n,i)=>n-open.finger[i]))>.02,'Finger bones did not flex');
  }
  await page.locator('[data-program-go]').nth(3).click();await page.waitForTimeout(950);
  const count=await page.locator('.pe-glove').evaluate(el=>el.gloveExhibit.frames);await page.waitForTimeout(220);assert.equal(await page.locator('.pe-glove').evaluate(el=>el.gloveExhibit.frames),count);
  await page.locator('[data-program-go]').nth(2).click();await page.waitForTimeout(950);assert.equal(await page.locator('[data-program-go]').nth(2).getAttribute('aria-current'),'step');
  await page.locator('.pe-glove').evaluate(el=>{window.retiredGlove=el.gloveExhibit;});await page.locator('.pe-scene').nth(2).locator('.pe-action').click();await page.waitForSelector('.lab-program-detail');
  assert(await page.evaluate(()=>!retiredGlove.alive&&retiredGlove.renderer===null&&retiredGlove.model===null&&retiredGlove.frame===0));
  await page.goBack();await page.waitForSelector('.pe-glove',{state:'attached'});await page.locator('.pe-glove').scrollIntoViewIfNeeded();await page.waitForSelector('[data-glove-ready=true]');assert.equal(requests,1,'Glove downloaded again after returning from detail');
  results.push({width,height,motion,model,open,flex});await page.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(`${out}/results.json`,JSON.stringify({passed:true,assetSha256:crypto.createHash('sha256').update(source).digest('hex'),sourceAttachmentCheck:sourceReport.passed,results,errors},null,2));
 console.log(JSON.stringify({passed:true,viewports:results.map(r=>[r.width,r.height,r.motion]),errors}));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
