import * as THREE from './assets/vendor/three/three.module.min.js';
import {GLTFLoader} from './assets/vendor/three/GLTFLoader.js';
import {ChronosCore} from './chronos-core.js?v=20261203-core';

// Reuse the previous hero's visibility, lifecycle, loading and rendering shell.
// Its sculpture/pose methods are overridden; the Core GLB is never requested.
const ASSET=new URL('./assets/models/chronos/chronos_productive_system.glb',import.meta.url);
const clamp=THREE.MathUtils.clamp;
const s=(a,b,t)=>{const q=clamp((t-a)/(b-a),0,1);return q*q*(3-2*q);};
const lerp=THREE.MathUtils.lerp;

export class ProductiveSystem extends ChronosCore {
 constructor(holder){super(holder);holder.productiveExperience=this;this.kind='productive-system';}
 async load(){
  let model;
  try{
   const response=await fetch(ASSET,{signal:this.abort.signal});if(!response.ok)throw new Error('Productive-system asset unavailable');
   const bytes=await response.arrayBuffer();if(!this.alive)return;
   model=(await new GLTFLoader().parseAsync(bytes,new URL('.',ASSET).href)).scene;
   if(!this.alive){this.disposeRoot(model);return;}
   this.model=model;this.parts=new Map();this.nodes=[];this.meshes=[];this.stages=[];this.rollers=[];this.folds=[];
   model.traverse(o=>{
    if(o.userData.moving_assembly){this.parts.set(o.name,o);this.nodes.push(o);}
    if(o.isMesh){o.geometry.computeBoundingBox();this.meshes.push(o);o.castShadow=true;o.receiveShadow=true;}
    if(o.userData.build_start!==undefined)this.stages.push(o);
    if(o.name.startsWith('Transfer_Roller_'))this.rollers.push(o);
    if(o.userData.fold_axis_three)this.folds.push(o);
   });
   for(const name of ['Forming_Ram','Assembly_Ram','Work_Carrier','Workpiece_Tray','Cover_Shuttle','Input_Feed_Blank'])if(!this.parts.has(name))throw new Error('Production hierarchy missing '+name);
   this.rest=new Map(this.nodes.map(o=>[o.uuid,{p:o.position.clone(),q:o.quaternion.clone()}]));
   for(const stage of this.stages){
    const materials=new Map();stage.traverse(o=>{if(!o.material)return;const copy=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m);};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);});
    stage.userData.fadeMaterials=[...materials.values()];
   }
   this.prepareEnvelope();this.loaded=true;this.holder.dataset.coreState='loaded';this.schedule();
  }catch(error){if(!this.alive)return;if(model&&!this.model)this.disposeRoot(model);this.fail();}
 }
 setup(){
  super.setup();if(!this.renderer)return;
  this.renderer.toneMappingExposure=1.08;this.renderer.shadowMap.enabled=true;
  for(const light of this.scene.children){
   if(light.isHemisphereLight)light.intensity=1.45;
   if(light.isDirectionalLight&&light.castShadow){
    light.position.set(-3,6,4);light.intensity=3.4;light.shadow.mapSize.set(this.compact.matches?512:1024,this.compact.matches?512:1024);
    Object.assign(light.shadow.camera,{left:-3.6,right:3.6,top:3.6,bottom:-3.6,near:.1,far:20});light.shadow.normalBias=.008;light.shadow.bias=-.00015;light.shadow.camera.updateProjectionMatrix();
   }
  }
  this.draw();
 }
 pose(seconds,scroll=0,still=false){
  if(!this.parts)return;const time=still?14:seconds;
  for(const node of this.nodes){const rest=this.rest.get(node.uuid);node.position.copy(rest.p);node.quaternion.copy(rest.q);}
  for(const stage of this.stages){
   const progress=still?1:s(stage.userData.build_start,stage.userData.build_end,time),offset=stage.userData.build_offset_m;
   stage.visible=progress>0;stage.position.add(new THREE.Vector3(offset[0],offset[2],-offset[1]).multiplyScalar(1-progress));
   for(const mat of stage.userData.fadeMaterials){const transparent=progress<1;if(mat.transparent!==transparent){mat.transparent=transparent;mat.depthWrite=!transparent;mat.needsUpdate=true;}mat.opacity=progress;}
  }
  const t=Math.max(0,time-3.8),moving=time>=3.6;
  const p=name=>this.parts.get(name),carrier=p('Work_Carrier'),tray=p('Workpiece_Tray'),lid=p('Cover_Shuttle');
  carrier.visible=tray.visible=lid.visible=moving;
  carrier.position.x=lerp(-1.72,-.65,s(0,1,t))+1.30*s(2.5,3.6,t)+1.07*s(5.7,6.7,t);
  const pressDown=s(1,1.7,t)*(1-s(2,2.5,t));
  const fold=t>=1.7?1:clamp((pressDown*.32-.2688)/.05,0,1);
  p('Forming_Ram').position.y-=pressDown*.32;
  const outputLift=.007*s(5.7,5.95,t),sideTransfer=.54*s(6.9,7.8,t);
  tray.position.y=.052-fold*.05+outputLift;tray.position.z=-sideTransfer;
  for(const wall of this.folds){
   const axis=wall.userData.fold_axis_three==='Z'?new THREE.Vector3(0,0,1):new THREE.Vector3(1,0,0);
   wall.rotateOnAxis(axis,wall.userData.fold_sign*(fold-1)*Math.PI/2);
  }
  const approach=.027*s(4.15,4.3,t),seating=.229*s(4.55,5.05,t),release=1-s(5.25,5.7,t);
  p('Assembly_Ram').position.y-=(approach+seating)*release;
  lid.position.set(t>=5.7?carrier.position.x:.65,.945-seating,-.59*(1-s(3.6,4.15,t)));
  if(t>=5.05){lid.position.y=.716+outputLift;lid.position.z=-sideTransfer;}
  // Only the staged working cycle carries the product. After arrival the next
  // stock blank indexes quietly and the unloaded mechanisms breathe gently.
  const idle=Math.max(0,t-7.0);
  if(idle>0&&!still){
   p('Forming_Ram').position.y-=.012*(1-Math.cos(idle*.65));
   p('Assembly_Ram').position.y-=.004*(1-Math.cos(idle*.55));
  }
  const feed=p('Input_Feed_Blank');feed.visible=time>4.8||still;
  feed.position.z=-.28+(still?0:.04*Math.sin(idle*.32));
  for(const roller of this.rollers)roller.rotateZ(still?0:-Math.min(t,6.7)*1.8-(idle>0?idle*.12:0));
  const fork=p('Cover_Feed_Fork');if(fork){fork.position.z=-.59*(1-s(3.6,4.15,t)+s(4.3,4.55,t));fork.visible=moving;}
  const stroke=sideTransfer*(1-s(8.1,8.6,t)),rod=p('Output_Pusher_Rod'),blade=p('Output_Pusher_Blade');
  if(rod){rod.position.z=-(.18+stroke)/2;rod.scale.z=(.18+stroke)/.18;blade.position.z=-(.18+stroke);}
  this.assembly=still?1:s(0,3.6,time);this.phase=time<3.6?'building':t<1?'feeding':t<2.5?'forming':t<3.6?'transferring':t<5.7?'assembling':t<6.7?'output':'operating';
  this.production={carrierX:carrier.position.x,fold,pressDown,coverY:lid.position.y,finished:t>=6.7};
  this.model.updateMatrixWorld(true);
 }
 prepareEnvelope(){
  const points=[],point=new THREE.Vector3();
  for(const time of [0,1.4,2.6,3.8,4.8,5.4,6.5,7.8,8.5,10.8,16,30]){
   this.pose(time,0,false);
   for(const mesh of this.meshes){const b=mesh.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])points.push(point.set(x,y,z).applyMatrix4(mesh.matrixWorld).clone());}
  }
  this.center=new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());const indices=new Set();
  for(const x of [-1,-.5,0,.5,1])for(const y of [-1,-.5,0,.5,1])for(const z of [-1,-.5,0,.5,1]){if(!x&&!y&&!z)continue;let index=0,best=-Infinity;for(let i=0;i<points.length;i++){const p=points[i],v=p.x*x+p.y*y+p.z*z;if(v>best){index=i;best=v;}}indices.add(index);}
  this.hull=[...indices].map(i=>points[i]);this.pose(0);
 }
 fitCamera(){
  const still=this.motion.matches,scroll=still?0:this.scroll;this.parallax.lerp(this.pointer,.065);
  const direction=new THREE.Vector3((this.compact.matches?.68:.80)+scroll*.12+(still?0:this.parallax.x*.08),.96+(still?0:this.parallax.y*.05),1.2).normalize();
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize(),up=new THREE.Vector3().crossVectors(direction,right).normalize();
  const tanV=Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2)),tanH=tanV*this.camera.aspect;
  const points=this.hull.map(p=>{const v=p.clone().sub(this.center);return {x:v.dot(right)/tanH,y:v.dot(up)/tanV,z:v.dot(direction)};});
  const limitX=1-20/this.width,limitY=1-20/this.height;let low=Math.max(...points.map(p=>p.z))+.01,high=low+30;
  const bounds=d=>{let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const p of points){const x=p.x/(d-p.z),y=p.y/(d-p.z);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}return {minX,maxX,minY,maxY};};
  for(let i=0;i<17;i++){const mid=(low+high)/2,b=bounds(mid);if(b.maxX-b.minX>2*limitX||b.maxY-b.minY>2*limitY)low=mid;else high=mid;}
  const distance=high*(1.025-scroll*.012),b=bounds(distance);this.camera.position.copy(this.center).addScaledVector(direction,distance);this.camera.lookAt(this.center);
  this.camera.projectionMatrix.elements[8]=(b.minX+b.maxX)/2;this.camera.projectionMatrix.elements[9]=(b.minY+b.maxY)/2;this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();this.camera.updateMatrixWorld(true);
 }
 fail(){this.failed=true;this.loaded=false;this.release();this.holder.dataset.coreState='fallback';const el=this.holder.querySelector('.core-status');if(el)el.textContent='A productive system brings materials, forming, assembly, and finished output together. The 3D concept is unavailable in this browser.';}
 release(){super.release();this.parts=null;this.stages=[];this.rollers=[];this.folds=[];}
 dispose(){super.dispose();delete this.holder.productiveExperience;}
}
