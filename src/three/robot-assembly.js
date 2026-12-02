// The renderer, lights, environment and floor that the rover story uses
// (src/three/rover-experience.js). The old scroll-assembled ground robot that
// used to live here was never shown and has been removed.
import * as THREE from "three";

export function setupAssemblyRenderer(viewer) {
  viewer.scene = new THREE.Scene();
  viewer.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
  viewer.renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  viewer.renderer.setPixelRatio(
    Math.min(devicePixelRatio, viewer.compact.matches ? 1.5 : 1.75),
  );
  viewer.renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewer.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  viewer.renderer.toneMappingExposure = 1.08;
  viewer.renderer.shadowMap.enabled = true;
  viewer.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = viewer.renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Four-wheeled ground robot. Scroll to assemble. Once complete, drag horizontally or use arrow keys to rotate. Use the zoom buttons or plus and minus keys to zoom.",
  );
  viewer.holder.prepend(canvas);
  viewer.scene.add(new THREE.HemisphereLight(0xf4f8f8, 0x62747a, 2.3));
  const key = new THREE.DirectionalLight(0xfff6e8, 3.5);
  key.position.set(-5, 12, -8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    near: 1,
    far: 36,
  });
  key.shadow.normalBias = 0.028;
  key.shadow.bias = -0.0005;
  viewer.scene.add(key);
  const fill = new THREE.DirectionalLight(0xb5d6ea, 1.5);
  fill.position.set(7, 6, 4);
  viewer.scene.add(fill);
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x83949b);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  });
  for (const [x, y, z, w, h] of [
    [-5, 5, -2, 4, 9],
    [6, 3, 2, 4, 7],
    [0, 9, 0, 9, 5],
  ]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  }
  const generator = new THREE.PMREMGenerator(viewer.renderer);
  viewer.environment = generator.fromScene(studio, 0.09);
  viewer.scene.environment = viewer.environment.texture;
  generator.dispose();
  studio.traverse((o) => o.geometry?.dispose());
  material.dispose();
  viewer.floor = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.ShadowMaterial({ color: 0x243b49, opacity: 0.19 }),
  );
  viewer.floor.rotation.x = -Math.PI / 2;
  viewer.floor.position.y = 0.01;
  viewer.floor.receiveShadow = true;
  viewer.scene.add(viewer.floor);
  const grid = new THREE.GridHelper(24, 24, 0xa5bac3, 0xbacbd1);
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  grid.position.y = 0.005;
  viewer.scene.add(grid);
  viewer.grid = grid;
}
