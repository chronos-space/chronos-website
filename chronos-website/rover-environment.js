import * as THREE from './assets/vendor/three/three.module.min.js';

// Studio lighting in metres, sized for the educational rover rather than Mars.
export function configureRoverEnvironment(viewer){
 viewer.renderer.setPixelRatio(Math.min(devicePixelRatio,viewer.compact.matches?1.25:1.5));
 viewer.renderer.toneMappingExposure=.96;viewer.camera.near=.001;viewer.camera.far=20;viewer.camera.updateProjectionMatrix();
 viewer.scene.environmentIntensity=.82;viewer.scene.environmentRotation.y=.45;
 for(const light of viewer.scene.children){
  if(light.isHemisphereLight){light.color.set(0xe3ecef);light.groundColor.set(0x243b49);light.intensity=.85;}
  if(light.isDirectionalLight&&light.castShadow){
   light.position.set(-.18,.52,.36);light.intensity=3.6;light.color.set(0xfff3e3);
   Object.assign(light.shadow.camera,{left:-.38,right:.38,top:.38,bottom:-.38,near:.01,far:2});
   light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.00012;light.shadow.bias=-.00002;light.shadow.radius=3;
  }else if(light.isDirectionalLight){light.color.set(0xa8c8d9);light.position.set(.4,.28,.15);light.intensity=1.15;}
 }
 const rim=new THREE.DirectionalLight(0xe3ecef,2.4);rim.position.set(.05,.3,-.45);viewer.scene.add(rim);
 viewer.floor.material.color.set(0x02080d);viewer.floor.material.opacity=.55;
 viewer.floor.scale.setScalar(.02);
 // A quiet engineering grid, not a separate model-viewer backdrop.
 viewer.grid.scale.setScalar(.035);viewer.grid.material.color.set(0x3c82a2);viewer.grid.material.opacity=.055;
}
