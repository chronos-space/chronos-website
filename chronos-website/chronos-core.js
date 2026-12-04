import * as THREE from './assets/vendor/three/three.module.min.js';
import {GLTFLoader} from './assets/vendor/three/GLTFLoader.js';
import {setupAssemblyRenderer} from './robot-assembly.js';

const URL_CORE=new URL('./assets/models/chronos/chronos_core.glb',import.meta.url);
const clamp=THREE.MathUtils.clamp;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

// Each mount owns its decoded materials and geometry; the HTTP cache owns bytes.
export class ChronosCore {
 constructor(holder){
  this.holder=holder;holder.coreExperience=this;this.alive=true;this.loaded=false;this.visible=false;
  this.elapsed=0;this.frames=0;this.frame=0;this.scroll=0;this.pointer=new THREE.Vector2();this.parallax=new THREE.Vector2();
  this.compact=matchMedia('(max-width:760px)');this.motion=matchMedia('(prefers-reduced-motion:reduce)');this.abort=new AbortController();
  this.tick=this.tick.bind(this);this.resize=this.resize.bind(this);
  this.scrolled=()=>{const r=holder.closest('.lab-home-hero').getBoundingClientRect();this.scroll=clamp(-r.top/Math.max(1,r.height*.8),0,1);if(this.motion.matches&&this.visible)this.draw();};
  this.move=e=>{if(e.pointerType==='touch'||this.motion.matches)return;const r=holder.getBoundingClientRect();this.pointer.set((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);};
  this.leave=()=>this.pointer.set(0,0);
  this.visibility=()=>this.schedule();
  this.preference=()=>{this.leave();this.lastTick=0;this.scrolled();this.schedule();};
  holder.addEventListener('pointermove',this.move);holder.addEventListener('pointerleave',this.leave);
  window.addEventListener('scroll',this.scrolled,{passive:true});document.addEventListener('visibilitychange',this.visibility);this.motion.addEventListener('change',this.preference);
  this.observer=new IntersectionObserver(entries=>{this.visible=entries[0].isIntersecting;this.schedule();},{rootMargin:'-72px 0px 0px 0px'});this.observer.observe(holder);
  this.resizeObserver=new ResizeObserver(this.resize);this.resizeObserver.observe(holder);
  this.ready=this.load();
 }
 async load(){
  let root;
  try{
   const response=await fetch(URL_CORE,{signal:this.abort.signal});if(!response.ok)throw new Error('Core asset unavailable');
   const bytes=await response.arrayBuffer();if(!this.alive)return;
   const gltf=await new GLTFLoader().parseAsync(bytes,new URL('.',URL_CORE).href);root=gltf.scene;
   if(!this.alive){this.disposeRoot(root);return;}
   this.model=root;this.nodes=['Stationary_Frame','Outer_Gimbal_X','Inner_Gimbal_Z','Productive_Cassette_Y'].map(name=>root.getObjectByName(name));
   if(this.nodes.some(n=>!n))throw new Error('Core assembly hierarchy missing');
   this.rest=this.nodes.map(n=>({position:n.position.clone(),quaternion:n.quaternion.clone()}));
   this.meshes=[];root.traverse(o=>{if(o.isMesh){this.meshes.push(o);o.geometry.computeBoundingBox();}});
   this.prepareEnvelope();this.loaded=true;holderStatus(this,'loaded');this.schedule();
  }catch(error){if(!this.alive)return;if(root&&!this.model)this.disposeRoot(root);this.fail();}
 }
 setup(){
  if(!window.WebGL2RenderingContext){this.fail();return;}
  try{
   setupAssemblyRenderer(this);this.floor.visible=false;this.grid.visible=false;this.renderer.shadowMap.enabled=false;
   this.renderer.toneMappingExposure=1.04;this.scene.environmentIntensity=.70;this.camera.near=.01;this.camera.far=80;
   for(const light of this.scene.children){
    if(light.isHemisphereLight){light.color.set(0xe3ecef);light.groundColor.set(0x243b49);light.intensity=1.4;}
    if(light.isDirectionalLight&&light.castShadow){light.position.set(-3,5,4);light.color.set(0xfff4e8);light.intensity=3.4;}
    else if(light.isDirectionalLight){light.position.set(4,2,-1);light.color.set(0xa8c7d8);light.intensity=1.4;}
   }
   const rim=new THREE.DirectionalLight(0xe3ecef,2.0);rim.position.set(0,2,-4);this.scene.add(rim);
   this.scene.add(this.model);this.renderer.domElement.removeAttribute('tabindex');this.renderer.domElement.setAttribute('aria-hidden','true');
   this.resize();holderStatus(this,'ready');
  }catch(error){this.fail();}
 }
 pose(time,scroll=0,still=false){
  if(!this.nodes)return;
  this.nodes.forEach((n,i)=>{n.position.copy(this.rest[i].position);n.quaternion.copy(this.rest[i].quaternion);});
  const completed=still?1:smooth(.15,3.5,time);
  const remaining=(a,b)=>still?0:1-smooth(a,b,time);
  // Export converts Blender +Z to Three +Y and Blender +Y to Three -Z.
  // Pivots retain their local, authored axes. Parent-child structure is intact.
  this.nodes[0].position.y-=remaining(.1,1.2)*.08;
  this.nodes[1].position.z+=remaining(.3,2.0)*.18;
  this.nodes[2].position.y+=remaining(.8,2.8)*.18;
  this.nodes[2].position.z-=remaining(.8,2.8)*.18;
  this.nodes[3].position.z+=remaining(1.4,3.5)*.30;
  const idle=still?0:Math.max(0,time-3.5),blend=still?0:smooth(3.2,5,time);
  this.nodes[1].rotateX((Math.sin(idle*.10)*.13+scroll*.12)*blend);
  this.nodes[2].rotateY((Math.sin(idle*.13)*.16+scroll*.20)*blend);
  this.nodes[3].rotateZ(idle*.055*blend);
  this.assembly=completed;this.model.updateMatrixWorld(true);
 }
 prepareEnvelope(){
  // Cache support points of the swept geometry, rather than fitting empty AABB
  // corners. The stable silhouette keeps framing prominent without zoom pumping.
  const points=[],point=new THREE.Vector3();
  for(const t of [0,1.5,3.5,8,17,30,50,80,110]){
   this.pose(t,1);
   for(const mesh of this.meshes){const b=mesh.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])points.push(point.set(x,y,z).applyMatrix4(mesh.matrixWorld).clone());}
  }
  this.center=new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
  const indices=new Set();for(const x of [-1,-.5,0,.5,1])for(const y of [-1,-.5,0,.5,1])for(const z of [-1,-.5,0,.5,1]){
   if(!x&&!y&&!z)continue;let index=0,score=-Infinity;for(let i=0;i<points.length;i++){const p=points[i],v=p.x*x+p.y*y+p.z*z;if(v>score){score=v;index=i;}}indices.add(index);
  }
  this.hull=[...indices].map(i=>points[i]);
  this.pose(0);
 }
 schedule(){
  const active=this.alive&&this.loaded&&this.visible&&!document.hidden;
  if(active&&!this.renderer&&!this.failed)this.setup();
  if(!active||!this.renderer||this.motion.matches){cancelAnimationFrame(this.frame);this.frame=0;this.lastTick=0;if(active&&this.renderer)this.draw();return;}
  if(!this.frame)this.frame=requestAnimationFrame(this.tick);
 }
 tick(time){
  this.frame=0;if(time-(this.lastRender||0)>=1000/30){if(this.lastTick)this.elapsed+=Math.min(.06,(time-this.lastTick)/1000);this.lastTick=time;this.lastRender=time;this.draw();}this.schedule();
 }
 resize(){
  if(!this.renderer)return;this.width=this.holder.clientWidth;this.height=this.holder.clientHeight;if(!this.width||!this.height)return;
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.compact.matches?1.25:1.5));this.renderer.setSize(this.width,this.height,false);
  this.camera.aspect=this.width/this.height;this.camera.fov=33;this.camera.updateProjectionMatrix();this.scrolled();this.draw();
 }
 fitCamera(){
  const still=this.motion.matches,scroll=still?0:this.scroll;
  this.parallax.lerp(this.pointer,.065);
  const direction=new THREE.Vector3(.46+scroll*.10+(still?0:this.parallax.x*.09),.22+(still?0:this.parallax.y*.05),1).normalize();
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize(),up=new THREE.Vector3().crossVectors(direction,right).normalize();
  const tanV=Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2)),tanH=tanV*this.camera.aspect;
  const points=this.hull.map(p=>{const v=p.clone().sub(this.center);return {x:v.dot(right)/tanH,y:v.dot(up)/tanV,z:v.dot(direction)};});
  const limitX=1-24/this.width,limitY=1-24/this.height;
  let low=Math.max(...points.map(p=>p.z))+.01,high=low+20;
  const bounds=d=>{let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const p of points){const x=p.x/(d-p.z),y=p.y/(d-p.z);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}return {minX,maxX,minY,maxY};};
  for(let i=0;i<17;i++){const mid=(low+high)/2,b=bounds(mid);if(b.maxX-b.minX>2*limitX||b.maxY-b.minY>2*limitY)low=mid;else high=mid;}
  const distance=high*(1.035-scroll*.018);this.camera.position.copy(this.center).addScaledVector(direction,distance);this.camera.lookAt(this.center);
  const b=bounds(distance);this.camera.projectionMatrix.elements[8]=(b.minX+b.maxX)/2;this.camera.projectionMatrix.elements[9]=(b.minY+b.maxY)/2;
  this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();this.camera.updateMatrixWorld(true);
 }
 draw(){if(!this.alive||!this.renderer||!this.width||!this.height||document.hidden)return;this.pose(this.elapsed,this.scroll,this.motion.matches);this.fitCamera();this.renderer.render(this.scene,this.camera);this.frames++;}
 fail(){this.failed=true;this.loaded=false;this.release();holderStatus(this,'fallback');const text=this.holder.querySelector('.core-status');if(text)text.textContent='The Chronos Core is a kinetic sculpture about expertise becoming productive capacity. Its 3D view is unavailable in this browser.';}
 disposeRoot(root){
  const geometries=new Set(),materials=new Set(),textures=new Set();root?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
 }
 release(){this.disposeRoot(this.model);this.model=null;this.nodes=null;this.meshes=[];this.rest=[];this.hull=[];this.environment?.dispose();this.floor?.geometry.dispose();this.floor?.material.dispose();this.grid?.geometry.dispose();this.grid?.material.dispose();this.scene?.traverse(o=>{if(o.isLight)o.dispose?.();});this.scene?.clear();this.renderer?.dispose();this.renderer?.domElement.remove();this.renderer=null;this.scene=null;this.camera=null;this.environment=null;this.floor=null;this.grid=null;}
 dispose(){this.alive=false;this.abort.abort();cancelAnimationFrame(this.frame);this.frame=0;this.observer.disconnect();this.resizeObserver.disconnect();window.removeEventListener('scroll',this.scrolled);document.removeEventListener('visibilitychange',this.visibility);this.motion.removeEventListener('change',this.preference);this.holder.removeEventListener('pointermove',this.move);this.holder.removeEventListener('pointerleave',this.leave);this.release();delete this.holder.coreExperience;}
}
function holderStatus(experience,state){experience.holder.dataset.coreState=state;}
