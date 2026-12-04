const {chromium}=require('../../.qa/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const output='.qa/results/constellation';

async function inspect(page){
 return page.locator('.pe-network').evaluate(el=>{
  const e=el.knowledgeNetwork,r=el.getBoundingClientRect();
  const labels=[...el.querySelectorAll('.pe-network-label:not([hidden])')].map(label=>{
   const b=label.getBoundingClientRect();return {text:label.textContent,left:b.left,right:b.right,top:b.top,bottom:b.bottom};
  });
  const discs=e.nodes.map(node=>{
   const world=node.getWorldPosition(node.position.clone()),point=world.clone().project(e.camera);
   const up=node.position.clone().set(0,1,0).applyQuaternion(e.camera.quaternion);
   const edge=world.clone().addScaledVector(up,node.userData.radius*e.group.scale.x).project(e.camera);
   return {x:r.left+(point.x+1)*r.width/2,y:r.top+(1-point.y)*r.height/2,radius:Math.abs(edge.y-point.y)*r.height/2};
  });
  const nodeLabelCollision=labels.some(label=>discs.some(d=>Math.hypot(d.x-Math.max(label.left,Math.min(label.right,d.x)),d.y-Math.max(label.top,Math.min(label.bottom,d.y)))<d.radius+2));
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  const include=point=>{point.project(e.camera);minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y);};
  e.group.traverse(object=>{
   if(!object.visible||!object.geometry)return;
   if(object.isMesh){
    object.geometry.computeBoundingBox();const b=object.geometry.boundingBox;
    const p=object.position.clone();
    for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])include(p.set(x,y,z).applyMatrix4(object.matrixWorld));
   }else if(object.isLine){
    const a=object.geometry.attributes.position,p=object.position.clone();
    for(let i=0;i<a.count;i++)include(p.fromBufferAttribute(a,i).applyMatrix4(object.matrixWorld));
   }
  });
  const text=[...el.closest('.pe-scene').querySelectorAll('.pe-copy')].flatMap(copy=>{
   const walker=document.createTreeWalker(copy,NodeFilter.SHOW_TEXT),rects=[];let node;
   while(node=walker.nextNode()){const range=document.createRange();range.selectNodeContents(node);rects.push(...[...range.getClientRects()].map(b=>({left:b.left,right:b.right,top:b.top,bottom:b.bottom})));}return rects;
  });
  const geometry={left:r.left+(minX+1)*r.width/2,right:r.left+(maxX+1)*r.width/2,top:r.top+(1-maxY)*r.height/2,bottom:r.top+(1-minY)*r.height/2};
  const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  return {primary:e.nodes.length,secondary:e.secondary.length,front:e.nodes.filter(n=>n.userData.tier==='front').length,
   depthRange:Math.max(...e.nodes.map(n=>n.position.z))-Math.min(...e.nodes.map(n=>n.position.z)),
   triangles:e.renderer.info.render.triangles,calls:e.renderer.info.render.calls,rotation:e.group.rotation.toArray().slice(0,3),
   labels,nodeLabelCollision,minX,maxX,minY,maxY,geometry,textCollision:[geometry,...labels].some(box=>text.some(t=>overlaps(box,t))),
   rect:{left:r.left,right:r.right,top:r.top,bottom:r.bottom}};
 });
}
function verify(info,width){
 assert.equal(info.primary,10);assert.equal(info.secondary,4);assert.equal(info.front,4);assert(info.depthRange>2);
 assert(info.triangles<20000);assert(info.calls<100);
 assert(info.minX> -1&&info.maxX<1&&info.minY> -1&&info.maxY<1,JSON.stringify({width,info}));
 assert(!info.textCollision,`Page text collision at ${width}`);assert(!info.nodeLabelCollision,`Node/label collision at ${width}`);
 assert.equal(info.labels.length,width<=600?4:6);
 for(const label of info.labels){
  assert(label.left>=info.rect.left&&label.right<=info.rect.right&&label.top>=info.rect.top&&label.bottom<=info.rect.bottom,JSON.stringify({width,label,rect:info.rect}));
  for(const other of info.labels)if(label!==other)assert(!(label.left<other.right&&label.right>other.left&&label.top<other.bottom&&label.bottom>other.top),`Label overlap at ${width}`);
 }
}

(async()=>{
 fs.mkdirSync(output,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true});
 const results=[],errors=[];
 for(const [width,height,motion] of [[1440,900,'no-preference'],[1920,1080,'no-preference'],[1280,720,'no-preference'],[1024,600,'no-preference'],[768,1024,'no-preference'],[600,800,'no-preference'],[390,844,'no-preference'],[320,568,'no-preference'],[1440,900,'reduce']]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:motion});
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://localhost:8001/#programs');await page.locator('[data-program-go]').nth(1).click();
  await page.waitForSelector('[data-network-ready=true]');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(950);
  await page.locator('.pe-network').scrollIntoViewIfNeeded();await page.waitForTimeout(100);
  assert.equal(await page.locator('[data-program-media="02"] svg').count(),0);
  const info=await inspect(page);verify(info,width);
  await page.screenshot({path:`${output}/${width}-${motion}.png`});
  if(width===1440&&motion==='no-preference'){
   const box=await page.locator('.pe-network').boundingBox();await page.mouse.move(box.x+box.width*.91,box.y+box.height*.18);await page.waitForTimeout(850);
   const alternate=await inspect(page);verify(alternate,width);
   const change=alternate.rotation.map((x,i)=>Math.abs(x-info.rotation[i]));assert(change.some(d=>d>.015)&&change.every(d=>d<.2));
   await page.screenshot({path:`${output}/alternate.png`});
   // Scrub an identical intermediate state twice with idle motion held still.
   const states=await page.locator('.pe-network').evaluate(el=>{
    const e=el.knowledgeNetwork,pointer={...e.pointer};
    const pose=distance=>{e.pointer={x:0,y:0};e.smoothedPointer={x:0,y:0};e.distance=distance;e.draw(1000);return {rotation:e.group.rotation.toArray(),scale:e.group.scale.toArray(),camera:e.camera.position.toArray()};};
    const first=pose(.37),other=pose(-.55),second=pose(.37);e.distance=0;e.pointer=pointer;e.draw(performance.now());return {first,other,second};
   });assert.deepEqual(states.first,states.second);assert.notDeepEqual(states.first,states.other);
  }
  if(motion==='reduce'){
   const frames=await page.locator('.pe-network').evaluate(el=>el.knowledgeNetwork.frames);await page.waitForTimeout(250);
   assert.equal(await page.locator('.pe-network').evaluate(el=>el.knowledgeNetwork.frames),frames);
   await page.screenshot({path:`${output}/after.png`});
   // A local pre-change capture enables exact unrelated-page comparisons.
   if(fs.existsSync(`${output}/baseline.json`)){
   const baseline=JSON.parse(fs.readFileSync(`${output}/baseline.json`,'utf8'));
   const current=await page.evaluate(()=>({svg:[...document.querySelectorAll('[data-program-media] svg')].map(el=>el.outerHTML),text:[...document.querySelectorAll('.pe-copy')].map(el=>({html:el.innerHTML,font:getComputedStyle(el.querySelector('h1,h2')).font})),chrome:[document.querySelector('.header').outerHTML,document.querySelector('.footer').outerHTML],roverRules:[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].filter(r=>r.cssText.includes('.pe-rover')).map(r=>r.cssText)}catch{return []}})}));
   // Program 03 copy and the old 04 slide changed intentionally in the merge.
   assert.deepEqual(current.svg,[]);
   assert.deepEqual(current.text.slice(0,2),baseline.text.slice(0,2));
   for(const key of ['chrome','roverRules'])assert.deepEqual(current[key],baseline[key],`Unrelated content changed: ${key}`);
   for(const [name,hash] of Object.entries(baseline.hashes))assert.equal(crypto.createHash('sha256').update(fs.readFileSync('chronos-website/'+name)).digest('hex'),hash);
   }
  }
  await page.locator('[data-program-go]').nth(2).click();await page.waitForTimeout(950);
  const frames=await page.locator('.pe-network').evaluate(el=>el.knowledgeNetwork.frames);await page.waitForTimeout(200);
  assert.equal(await page.locator('.pe-network').evaluate(el=>el.knowledgeNetwork.frames),frames,'Hidden scene still renders');
  await page.locator('[data-program-go]').nth(1).click();await page.waitForTimeout(950);
  assert.equal(await page.locator('[data-program-go]').nth(1).getAttribute('aria-current'),'step');
  await page.locator('.pe-network').evaluate(el=>{window.retiredNetwork=el.knowledgeNetwork;});
  await page.locator('.pe-scene').nth(1).locator('.pe-action').click();await page.waitForSelector('.lab-program-detail');
  assert(await page.evaluate(()=>!retiredNetwork.alive&&retiredNetwork.renderer===null&&retiredNetwork.frame===0));
  await page.goBack();await page.waitForSelector('[data-network-ready=true]');
  results.push({width,height,motion,...info});await page.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(`${output}/results.json`,JSON.stringify({passed:true,results,errors},null,2));
 console.log(JSON.stringify({passed:true,viewports:results.map(r=>[r.width,r.height,r.motion]),triangles:results[0].triangles,calls:results[0].calls,errors}));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
