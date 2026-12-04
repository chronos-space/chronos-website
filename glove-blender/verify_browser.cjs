// From repository root: node glove-blender/verify_browser.cjs
// Serve the repository root on 8002. Playwright is temporary tooling in .qa.
const {chromium}=require('../.qa/node_modules/playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('http://localhost:8002/glove-blender/preview.html');await page.waitForSelector('body[data-ready=true]');
 const results=await page.evaluate(()=>{
  const v=glovePreview,meshes=[];v.model.traverse(o=>{if(o.isMesh)meshes.push(o);});
  const body=meshes.find(o=>o.name==='Glove_Continuous_Anatomical_Surface');
  const strips=meshes.filter(o=>o.name.startsWith('FlexSensor_')&&o.name.endsWith('_laminated_strip'));
  const sample=mesh=>{
   mesh.skeleton.update();const points=[];
   for(let i=0;i<mesh.geometry.attributes.position.count;i+=Math.max(1,Math.floor(mesh.geometry.attributes.position.count/180)))points.push(mesh.getVertexPosition(i,new v.THREE.Vector3()).applyMatrix4(mesh.matrixWorld).toArray());
   return points;
  };
  v.selectClip('OpenHand');v.setTime(0);const rest=sample(body),sensorRest=strips.map(sample);
  const poses={};
  for(const clip of v.clips){
   v.selectClip(clip.name);v.setTime(clip.duration*.49);
   const points=sample(body);const motion=points.reduce((max,p,i)=>Math.max(max,new v.THREE.Vector3(...p).distanceTo(new v.THREE.Vector3(...rest[i]))),0);
   const sensors=strips.map((strip,i)=>{const moved=sample(strip);return moved.reduce((max,p,j)=>Math.max(max,new v.THREE.Vector3(...p).distanceTo(new v.THREE.Vector3(...sensorRest[i][j]))),0);});
   poses[clip.name]={duration:clip.duration,bodyMotion:motion,sensorMotion:sensors,finite:points.every(p=>p.every(Number.isFinite))};
  }
  v.selectClip('OpenHand');v.setTime(0);
  return {meshObjects:meshes.length,skinnedMeshes:meshes.filter(o=>o.isSkinnedMesh).length,bones:body.skeleton.bones.map(b=>b.name),strips:strips.length,normalTextures:meshes.filter(o=>o.material.normalMap).length,triangles:v.renderer.info.render.triangles,poses,
   noPresentation:!v.model.getObjectByName('Presentation_ground')&&!v.model.getObjectByName('Review_hero'),controller:!!v.model.getObjectByName('Generic_wearable_controller_PCB')||meshes.some(m=>m.name.includes('Generic_wearable_controller'))};
 });
 assert.equal(results.meshObjects,128);assert.equal(results.skinnedMeshes,128);assert.equal(results.bones.length,17);assert.equal(results.strips,5);assert(results.normalTextures>0);assert(results.noPresentation);
 for(const name of ['OpenHand','Relaxed','PartialClosure','IndividualFlex'])assert(results.poses[name]?.finite);
 assert(results.poses.PartialClosure.bodyMotion>.015);assert(results.poses.Relaxed.bodyMotion>.005);
 assert(results.poses.PartialClosure.sensorMotion.every(d=>d>.005));
 for(const [name,time] of [['OpenHand',0],['PartialClosure',1.20],['Relaxed',1.20],['IndividualFlex',.62]]){
  await page.evaluate(({name,time})=>{glovePreview.selectClip(name);glovePreview.setTime(time);},{name,time});
  await page.screenshot({path:`glove-blender/previews/threejs_${name}.png`});
 }
 await page.locator('#play').click();await page.waitForTimeout(500);assert(await page.evaluate(()=>glovePreview.playing&&glovePreview.mixer.time>0));await page.locator('#play').click();
 // Confirm five independent finger movements survive export, including the thumb.
 const independent=await page.evaluate(()=>{
  const v=glovePreview;v.selectClip('IndividualFlex');v.setTime(0);
  const names=['Index','Middle','Ring','Little','Thumb'];
  const rest=names.map(name=>v.model.getObjectByName(name+'_03').getWorldPosition(new v.THREE.Vector3()));
  return names.map((name,i)=>{v.setTime((15+i*30)/24);return {target:name,motion:names.map((n,j)=>v.model.getObjectByName(n+'_03').getWorldPosition(new v.THREE.Vector3()).distanceTo(rest[j]))};});
 });
 independent.forEach((state,i)=>{assert(state.motion[i]>.002);assert(state.motion.every((d,j)=>j===i||d<1e-5));});
 assert.deepEqual(errors,[]);
 fs.writeFileSync('glove-blender/browser_report.json',JSON.stringify({passed:true,...results,independent,consoleErrors:errors},null,2));
 console.log(JSON.stringify({passed:true,meshes:results.meshObjects,bones:results.bones.length,animations:Object.keys(results.poses),triangles:results.triangles,consoleErrors:errors}));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
