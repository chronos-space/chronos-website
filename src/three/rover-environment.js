import * as THREE from "three";

// Studio lighting in metres, sized for the educational rover rather than Mars.
export function configureRoverEnvironment(viewer) {
  viewer.renderer.setPixelRatio(
    Math.min(devicePixelRatio, viewer.compact.matches ? 1.25 : 1.5),
  );
  viewer.renderer.toneMappingExposure = 0.96;
  viewer.camera.near = 0.001;
  viewer.camera.far = 20;
  viewer.camera.updateProjectionMatrix();
  viewer.scene.environmentIntensity = 0.82;
  viewer.scene.environmentRotation.y = 0.45;
  for (const light of viewer.scene.children) {
    if (light.isHemisphereLight) {
      light.color.set(0xe3ecef);
      light.groundColor.set(0x243b49);
      light.intensity = 0.85;
    }
    if (light.isDirectionalLight && light.castShadow) {
      light.position.set(-0.18, 0.52, 0.36);
      light.intensity = 3.6;
      light.color.set(0xfff3e3);
      Object.assign(light.shadow.camera, {
        left: -0.38,
        right: 0.38,
        top: 0.38,
        bottom: -0.38,
        near: 0.01,
        far: 2,
      });
      light.shadow.camera.updateProjectionMatrix();
      light.shadow.normalBias = 0.00012;
      light.shadow.bias = -0.00002;
      // Soft PCF shadows (three r182+) use the radius; 2 is closest to the
      // fixed PCFSoftShadowMap filter the rover was approved with.
      light.shadow.radius = 2;
    } else if (light.isDirectionalLight) {
      light.color.set(0xa8c8d9);
      light.position.set(0.4, 0.28, 0.15);
      light.intensity = 1.15;
    }
  }
  const rim = new THREE.DirectionalLight(0xe3ecef, 2.4);
  rim.position.set(0.05, 0.3, -0.45);
  viewer.scene.add(rim);
  viewer.floor.material.color.set(0x02080d);
  viewer.floor.material.opacity = 0.55;
  viewer.floor.scale.setScalar(0.02);
  // A quiet engineering grid, not a separate model-viewer backdrop.
  viewer.grid.scale.setScalar(0.035);
  viewer.grid.material.color.set(0x3c82a2);
  viewer.grid.material.opacity = 0.055;
}
