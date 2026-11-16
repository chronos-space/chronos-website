import * as THREE from './assets/vendor/three/three.module.min.js';

const clamp = THREE.MathUtils.clamp;
export const easeAssembly = (progress, start, end) => {
  const t = clamp((progress - start) / (end - start), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

// Dimensions use a consistent model unit (~40 mm). The chassis, motor shafts,
// wheel hubs, board standoffs and connectors share these same mount coordinates.
export const MOUNTS = Object.freeze({
  chassisY: 1.23, axleY: .88, motorX: 1.62, wheelX: 2.65, axleZ: 1.85,
  controller: [-1.06, 1.65, -1.26], driver: [1.08, 1.65, -.87],
  battery: [0, 1.46, 1.02], sensor: [0, 1.96, -2.94]
});

export class GroundRobot {
  constructor() {
    this.root = new THREE.Group();
    this.parts = [];
    this.geometries = new Map();
    this.materials = {
      alloy: this.material(0xc1c8cd, .82, .3), edge: this.material(0x667782, .72, .36),
      rubber: this.material(0x191d20, 0, .91), rim: this.material(0xc8cfd1, .78, .24),
      dark: this.material(0x26323a, .42, .5), black: this.material(0x151b20, .1, .54),
      motor: this.material(0xb9b7ab, .84, .31), brass: this.material(0xbd9e60, .8, .32),
      board: this.material(0x205b4c, .12, .64), blue: this.material(0x285e88, .15, .55),
      red: this.material(0x9c3231, .2, .45), terminal: this.material(0x2e7956, .08, .64),
      redWire: this.material(0xb74638, .02, .7), blackWire: this.material(0x232a2c, 0, .78),
      yellowWire: this.material(0xcda948, 0, .65), blueWire: this.material(0x3c82a2, 0, .7),
      led: new THREE.MeshStandardMaterial({color:0x93c8a0, emissive:0x39734b, emissiveIntensity:.8, roughness:.45})
    };
    this.buildChassis();
    for (const side of [-1, 1]) for (const z of [-MOUNTS.axleZ, MOUNTS.axleZ]) {
      this.buildBracket(side, z); this.buildMotor(side, z); this.buildWheel(side, z);
    }
    this.buildBattery(); this.buildController(); this.buildDriver(); this.buildSensor();
    this.buildHarness();
    for (const part of this.parts) {
      // Bounds are computed once per assembly group, not per mesh every frame.
      part.group.updateMatrixWorld(true);
      part.localBounds = new THREE.Box3().setFromObject(part.group);
    }
    this.batchPartMeshes();
    this.apply(0);
  }
  material(color, metalness, roughness) { return new THREE.MeshStandardMaterial({color, metalness, roughness}); }
  geometry(key, create) {
    if (!this.geometries.has(key)) this.geometries.set(key, create());
    return this.geometries.get(key);
  }
  mesh(geo, material, parent, pos = [0,0,0]) {
    const mesh = new THREE.Mesh(geo, material); mesh.position.set(...pos);
    mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  box(w, h, d, material, parent, pos) {
    return this.mesh(this.geometry(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w,h,d)), material, parent, pos);
  }
  cylinder(radius, height, material, parent, pos, segments = 24) {
    return this.mesh(this.geometry(`cylinder:${radius}:${height}:${segments}`, () => new THREE.CylinderGeometry(radius,radius,height,segments)), material, parent, pos);
  }
  ring(radius, tube, material, parent, pos) {
    return this.mesh(this.geometry(`ring:${radius}:${tube}`, () => new THREE.TorusGeometry(radius,tube,8,40)), material, parent, pos);
  }
  screw(parent, pos, axis = 'y', radius = .055) {
    const head=this.cylinder(radius,.045,this.materials.dark,parent,pos,6);
    if(axis==='x')head.rotation.z=Math.PI/2;
    if(axis==='z')head.rotation.x=Math.PI/2;
    return head;
  }
  part(key, name, description, position, offset, interval, rotation = [0,0,0]) {
    const group=new THREE.Group();this.root.add(group);
    const part={key,name,description,group,start:interval[0],end:interval[1],
      position:new THREE.Vector3(...position), exploded:new THREE.Vector3(...position).add(new THREE.Vector3(...offset)),
      orientation:new THREE.Quaternion(), explodedOrientation:new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation))};
    group.userData.part=part;this.parts.push(part);return part;
  }
  plate(w, d, thickness, parent, material, holes = []) {
    const shape=new THREE.Shape(), r=.2;
    shape.moveTo(-w/2+r,-d/2);shape.lineTo(w/2-r,-d/2);shape.lineTo(w/2,-d/2+r);
    shape.lineTo(w/2,d/2-r);shape.lineTo(w/2-r,d/2);shape.lineTo(-w/2+r,d/2);
    shape.lineTo(-w/2,d/2-r);shape.lineTo(-w/2,-d/2+r);shape.closePath();
    for(const [x,z,radius] of holes){const hole=new THREE.Path();hole.absarc(x,-z,radius,0,Math.PI*2,true);shape.holes.push(hole);}
    const geo=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:true,bevelSegments:1,bevelSize:.018,bevelThickness:.012,curveSegments:12});
    geo.translate(0,0,-thickness/2);geo.rotateX(-Math.PI/2);
    this.mesh(geo,material,parent);
  }
  buildChassis() {
    const m=this.materials;
    const p=this.part('chassis','Aluminium chassis','The rigid frame carries the drivetrain and provides mounting points for the electronics.',[0,MOUNTS.chassisY,0],[0,.48,0],[0,.15],[.06,0,-.04]);
    const holes=[];
    for(const x of [-1.95,1.95])for(const z of [-2.35,-1.85,0,1.85,2.35])holes.push([x,z,.065]);
    for(const x of [-.75,.75])for(const z of [-1.9,-.6,.65,1.8])holes.push([x,z,.09]);
    this.plate(4.4,5.6,.14,p.group,m.alloy,holes);
    for(const x of [-2.13,2.13])this.box(.1,.23,4.9,m.edge,p.group,[x,-.07,0]);
    for(const z of [-2.45,2.45])this.box(3.9,.15,.09,m.edge,p.group,[0,-.1,z]);
    // Small bumpers protect the PCB and front sensor without hiding the mechanics.
    this.box(2.7,.17,.19,m.dark,p.group,[0,.05,2.78]);
    for(const x of [-1.75,1.75])this.screw(p.group,[x,.11,2.4]);
  }
  buildBracket(side,z) {
    const m=this.materials;
    const p=this.part(`bracket-${side}-${z}`,'Motor mounting bracket','An L-shaped metal bracket bolts the gearmotor to the chassis and keeps the wheel axle aligned.',[side*MOUNTS.motorX,1.0,z],[side*1.65,.7,Math.sign(z)*.5],[.01,.15],[.08,0,side*.25]);
    this.box(.85,.09,.88,m.alloy,p.group,[0,.115,0]);
    const bracket=this.geometry('bored-motor-bracket',()=>{
      const shape=new THREE.Shape();shape.moveTo(-.44,-.28);shape.lineTo(.44,-.28);shape.lineTo(.44,.28);shape.lineTo(-.44,.28);shape.closePath();
      const bore=new THREE.Path();bore.absarc(0,0,.252,0,Math.PI*2,true);shape.holes.push(bore);
      const geometry=new THREE.ExtrudeGeometry(shape,{depth:.085,bevelEnabled:false,curveSegments:24});
      geometry.translate(0,0,-.0425);geometry.rotateY(Math.PI/2);return geometry;
    });
    this.mesh(bracket,m.alloy,p.group,[-side*.36,-.12,0]);
    for(const dz of [-.28,.28]){
      this.cylinder(.033,.18,m.dark,p.group,[side*.1,.23,dz],12);
      this.screw(p.group,[side*.1,.33,dz]);
      this.screw(p.group,[-side*.42,-.15,dz],'x');
    }
  }
  buildMotor(side,z) {
    const m=this.materials;
    const p=this.part(`motor-${side}-${z}`,'DC gearmotor','A small brushed DC motor and reduction gearbox deliver torque to one wheel. Four motors drive the platform.',[side*MOUNTS.motorX,MOUNTS.axleY,z],[side*2.35,.45,Math.sign(z)*.85],[.15,.35],[side*.1,.15,side*-.3]);
    const can=this.cylinder(.245,.74,m.motor,p.group,[-side*.22,0,0]);can.rotation.z=Math.PI/2;
    this.box(.42,.53,.58,m.edge,p.group,[side*.3,0,0]);
    const cap=this.cylinder(.24,.08,m.black,p.group,[-side*.62,0,0]);cap.rotation.z=Math.PI/2;
    const collar=this.cylinder(.18,.07,m.alloy,p.group,[side*.53,0,0]);collar.rotation.z=Math.PI/2;
    const shaft=this.cylinder(.075,.56,m.brass,p.group,[side*.8,0,0]);shaft.rotation.z=Math.PI/2;
    for(const dz of [-.13,.13])this.box(.04,.08,.035,m.brass,p.group,[-side*.66,.08,dz]);
    for(const yy of [-.17,.17])for(const zz of [-.18,.18])this.screw(p.group,[side*.54,yy,zz],'x',.036);
    for(const zz of [-.13,0,.13])this.box(.3,.012,.028,m.dark,p.group,[-side*.22,.247,zz]);
  }
  buildWheel(side,z) {
    const m=this.materials;
    const p=this.part(`wheel-${side}-${z}`,'Rubber wheel','A treaded rubber tire grips the floor. Its machined hub fits directly onto the gearmotor shaft.',[side*MOUNTS.wheelX,MOUNTS.axleY,z],[side*2.75,.05,Math.sign(z)*1.05],[.35,.55],[side*.3,0,side*.2]);
    // The wheel axis is X. The continuous torus has an actual open centre;
    // tread blocks, spokes and axle hub are individual 3D geometry.
    const tire=this.ring(.625,.195,m.rubber,p.group,[0,0,0]);tire.rotation.y=Math.PI/2;
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18;
      for(const lane of [-1,1]){
        const tread=this.box(.23,.075,.11,m.rubber,p.group,[lane*.13,Math.sin(a)*.803,Math.cos(a)*.803]);
        tread.rotation.x=-a;tread.rotation.y=lane*.12;
      }
    }
    for(const face of [-1,1]){
      const rim=this.ring(.45,.044,m.rim,p.group,[face*.16,0,0]);rim.rotation.y=Math.PI/2;
      const hub=this.cylinder(.155,.09,m.dark,p.group,[face*.2,0,0]);hub.rotation.z=Math.PI/2;
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        const spoke=this.box(.065,.1,.38,m.rim,p.group,[face*.16,Math.sin(a)*.29,Math.cos(a)*.29]);spoke.rotation.x=-a;
        this.screw(p.group,[face*.23,Math.sin(a)*.11,Math.cos(a)*.11],'x',.023);
      }
    }
    const axleHub=this.cylinder(.13,.4,m.brass,p.group);axleHub.rotation.z=Math.PI/2;
    this.screw(p.group,[side*.26,0,0],'x',.07);
  }
  board(parent,w,d,material) {
    this.box(w,.065,d,material,parent);
    for(const x of [-w/2+.12,w/2-.12])for(const z of [-d/2+.12,d/2-.12]){
      this.cylinder(.055,.32,this.materials.brass,parent,[x,-.19,z],12);
      this.screw(parent,[x,.055,z],'y',.044);
    }
  }
  buildBattery() {
    const m=this.materials;
    const p=this.part('battery','Battery pack','Two cylindrical cells sit in an insulated holder. The pack supplies electrical power to the driver and controller.',MOUNTS.battery,[0,3.9,1.0],[.55,.72],[.1,0,-.09]);
    this.box(1.94,.14,2.48,m.black,p.group);
    for(const x of [-.43,.43]){
      const cell=this.cylinder(.39,2.12,m.dark,p.group,[x,.47,0],32);cell.rotation.x=Math.PI/2;
      for(const z of [-1.09,1.09]){const cap=this.cylinder(.3,.035,m.alloy,p.group,[x,.47,z]);cap.rotation.x=Math.PI/2;}
    }
    for(const z of [-1.2,1.2])this.box(1.94,.74,.12,m.black,p.group,[0,.36,z]);
    for(const x of [-.94,.94])this.box(.08,.4,2.4,m.black,p.group,[x,.2,0]);
    this.box(1.9,.045,.3,m.rubber,p.group,[0,.88,0]);
    this.box(.33,.19,.21,m.red,p.group,[.79,.45,1.26]);
    this.box(.65,.015,.26,m.alloy,p.group,[0,.912,0]);
    for(const x of [-.82,.82])this.screw(p.group,[x,.1,1.0]);
    for(const x of [-.82,.82])for(const z of [-1.0,1.0])this.cylinder(.08,.09,m.dark,p.group,[x,-.115,z],12);
  }
  buildController() {
    const m=this.materials;
    const p=this.part('controller','ESP32-style microcontroller','Runs the student-written program, reads the distance sensor and sends commands to the motor driver.',MOUNTS.controller,[-1.25,3.35,-.5],[.59,.75],[-.12,-.12,-.12]);
    this.board(p.group,1.3,1.85,m.board);
    this.box(.77,.16,.8,m.alloy,p.group,[0,.12,-.21]);
    this.box(.6,.055,.33,m.black,p.group,[0,.08,.61]);
    for(let i=0;i<5;i++)this.box(.38-i*.055,.014,.024,m.brass,p.group,[0,.115,.49+i*.05]);
    for(const x of [-.53,.53]){
      this.box(.15,.14,1.48,m.black,p.group,[x,.11,0]);
      for(let i=0;i<9;i++)this.box(.036,.09,.036,m.brass,p.group,[x,.22,-.64+i*.16]);
    }
    this.box(.31,.16,.2,m.alloy,p.group,[0,.115,-.96]);
    this.box(.23,.08,.012,m.black,p.group,[0,.115,-1.066]);
    this.box(.055,.04,.075,m.led,p.group,[.35,.07,-.65]);
    for(const x of [-.25,.25])for(const z of [.26,.37])this.box(.07,.035,.045,m.dark,p.group,[x,.06,z]);
  }
  buildDriver() {
    const m=this.materials;
    const p=this.part('driver','Motor driver','Switches battery power to the four motors, controlling their speed and direction from microcontroller signals.',MOUNTS.driver,[1.4,2.9,-.35],[.62,.75],[.12,.13,.15]);
    this.board(p.group,1.35,1.68,m.red);
    this.box(.68,.18,.7,m.black,p.group,[0,.12,0]);
    for(let i=0;i<6;i++)this.box(.06,.3,.64,m.dark,p.group,[-.29+i*.115,.35,0]);
    for(const z of [-.67,.67]){
      this.box(1.03,.26,.27,m.terminal,p.group,[0,.16,z]);
      for(let i=0;i<4;i++){
        this.cylinder(.054,.02,m.alloy,p.group,[-.37+i*.245,.305,z],12);
        this.box(.09,.1,.015,m.black,p.group,[-.37+i*.245,.14,z+Math.sign(z)*.14]);
      }
    }
    this.cylinder(.12,.28,m.black,p.group,[.49,.16,0]);this.cylinder(.1,.016,m.alloy,p.group,[.49,.31,0]);
  }
  buildSensor() {
    const m=this.materials;
    const p=this.part('sensor','Ultrasonic distance sensor','Two ultrasonic transducers send and receive sound pulses to measure distance and detect obstacles ahead.',MOUNTS.sensor,[0,1.55,-1.8],[.75,.87],[.2,0,.08]);
    this.box(1.88,.72,.07,m.blue,p.group);
    for(const x of [-.48,.48]){
      const barrel=this.cylinder(.255,.36,m.alloy,p.group,[x,.025,-.18],32);barrel.rotation.x=Math.PI/2;
      const grille=this.cylinder(.208,.016,m.dark,p.group,[x,.025,-.37],32);grille.rotation.x=Math.PI/2;
      this.ring(.22,.018,m.rim,p.group,[x,.025,-.385]);
      for(let i=-3;i<=3;i++)this.box(.33,.008,.008,m.edge,p.group,[x,.025+i*.042,-.385]);
    }
    this.box(.55,.09,.55,m.alloy,p.group,[0,-.64,.26]);
    this.box(.55,.65,.08,m.alloy,p.group,[0,-.3,.5]);
    this.box(.55,.08,.5,m.alloy,p.group,[0,-.15,.25]);
    for(const x of [-.76,.76])this.screw(p.group,[x,.25,-.065],'z',.04);
    for(const x of [-.16,.16])this.screw(p.group,[x,-.58,.27]);
    this.box(.48,.1,.16,m.black,p.group,[0,-.22,.13]);
    for(let i=0;i<4;i++)this.box(.035,.06,.28,m.brass,p.group,[-.15+i*.1,-.22,.25]);
  }
  buildHarness() {
    const m=this.materials;
    const p=this.part('wiring','Wiring & connectors','Insulated motor leads, a battery harness and signal jumpers connect the boards and sensors. Connectors seat as the loom settles into its routed position.',[0,0,0],[0,2.7,.8],[.77,.9],[0,0,0]);
    this.cables=[];
    const wire=(points,material)=>{
      const curve=new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v)));
      const geometry=new THREE.TubeGeometry(curve,20,.025,6,false);
      this.mesh(geometry,material,p.group);
      for(const position of [points[0],points.at(-1)])this.box(.085,.09,.13,m.black,p.group,position);
      this.cables.push({geometry,points:points.map(v=>new THREE.Vector3(...v))});
    };
    for(const side of [-1,1])for(const z of [-MOUNTS.axleZ,MOUNTS.axleZ])for(const lane of [-1,1]){
      const terminalX=1.08+side*.24+lane*.05;
      wire([[side*.96,.96,z+lane*.1],[side*.9,1.4,z+lane*.1],[side*1.75,1.45,z*.65],[1.75,1.5,-.6],[terminalX,1.79,-.87+Math.sign(z)*.81]],lane===1?m.redWire:m.blackWire);
    }
    for(const lane of [-1,1])wire([[.79+lane*.07,1.91,2.28],[1.5,1.65,2.2],[1.85,1.46,1.1],[1.7,1.6,-.15],[1.08+lane*.12,1.79,-.06]],lane===1?m.redWire:m.blackWire);
    for(let i=0;i<3;i++)wire([[-.53,1.87,-1.65+i*.16],[-.15,1.62,-1.6+i*.16],[.2,1.58,-1.4+i*.16],[.55,1.89,-1.1+i*.12]],i===0?m.yellowWire:i===1?m.blueWire:m.blackWire);
    for(let i=0;i<4;i++)wire([[-.15+i*.1,1.74,-2.55],[-.15+i*.1,1.6,-2.35],[-.7,1.52,-2.15],[-1.59,1.87,-1.7+i*.16]],i%2?m.blueWire:m.yellowWire);
    // Cable clips sit on the final route and move with the harness, not the floor.
    for(const z of [-.2,1.0])this.box(.18,.1,.2,m.dark,p.group,[1.77,1.48,z]);
  }
  batchPartMeshes() {
    // Preserve one movable/pickable group per component, but submit one draw
    // per material instead of a draw for every tread block, pin or fastener.
    const originals=new Set();
    for(const part of this.parts){
      const groups=new Map();
      for(const mesh of [...part.group.children]){
        if(!mesh.isMesh)continue;
        originals.add(mesh.geometry);
        if(!groups.has(mesh.material))groups.set(mesh.material,[]);
        groups.get(mesh.material).push(mesh);
      }
      for(const [material,meshes] of groups){
        if(meshes.length<2)continue;
        const sources=meshes.map(mesh=>{
          mesh.updateMatrix();
          const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
          geometry.applyMatrix4(mesh.matrix);return geometry;
        });
        const merged=new THREE.BufferGeometry();
        for(const attribute of ['position','normal','uv']){
          const size=attribute==='uv'?2:3;
          const array=new Float32Array(sources.reduce((sum,geo)=>sum+geo.getAttribute(attribute).array.length,0));
          let offset=0;
          for(const geometry of sources){const values=geometry.getAttribute(attribute).array;array.set(values,offset);offset+=values.length;}
          merged.setAttribute(attribute,new THREE.BufferAttribute(array,size));
        }
        meshes.forEach(mesh=>part.group.remove(mesh));sources.forEach(geometry=>geometry.dispose());
        merged.computeBoundingSphere();this.mesh(merged,material,part.group);
      }
    }
    const retained=new Set();this.root.traverse(o=>{if(o.geometry)retained.add(o.geometry);});
    originals.forEach(geometry=>{if(!retained.has(geometry))geometry.dispose();});
    this.geometries.clear();
  }
  apply(progress) {
    this.progress=clamp(progress,0,1);
    for(const part of this.parts){
      const t=easeAssembly(this.progress,part.start,part.end);
      part.group.position.lerpVectors(part.exploded,part.position,t);
      part.group.quaternion.slerpQuaternions(part.explodedOrientation,part.orientation,t);
      if(part.key.startsWith('wheel-')){
        const spin=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),(1-t)*.7*Math.sign(part.position.x));
        part.group.quaternion.multiply(spin);
      }
    }
    this.root.updateMatrixWorld(true);
  }
  bounds() {
    const bounds=new THREE.Box3();
    for(const p of this.parts)bounds.union(p.localBounds.clone().applyMatrix4(p.group.matrixWorld));
    return bounds;
  }
  partFromObject(object) {
    for(let current=object;current;current=current.parent)if(current.userData.part)return current.userData.part;
    return null;
  }
  dispose() {
    const geometries=new Set(),materials=new Set();
    this.root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
  }
}
