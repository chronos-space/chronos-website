import * as THREE from './assets/vendor/three/three.module.min.js';

// All exhibits are modeled from real mesh geometry and rendered live in WebGL.
export class Scene3D {
  constructor(element, kind) {
    this.element = element;
    this.kind = kind;
    this.alive = true;
    this.pose = 'build';
    this.angle = {x: .06, y: -.55};
    this.zoom = 1;
    this.explode = 0;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
    this.renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = this.renderer.domElement;
    canvas.setAttribute('aria-label', kind === 'robot' ? 'Interactive articulated industrial robot. Drag to rotate, use arrow keys to turn, plus or minus to zoom.' : 'Interactive engineering concept. Drag to rotate, use arrow keys to turn, plus or minus to zoom.');
    canvas.tabIndex = 0;
    element.prepend(canvas);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.lights();
    this.materials = {
      red:this.mat(0x9c3231,.42,.3), alloy:this.mat(0xd5d7d3,.78,.24),
      dark:this.mat(0x252c2e,.65,.3), black:this.mat(0x151b1e,.15,.5),
      brass:this.mat(0xbfa479,.8,.27), board:this.mat(0x284c49,.35,.48),
      light:this.mat(0xe8e7df,.24,.34), led:new THREE.MeshStandardMaterial({color:0xb2e4c1,emissive:0x6caf89,emissiveIntensity:2})
    };
    if (kind === 'robot') this.makeRobot();
    else if (kind === 'drive') this.makeDrive();
    else if (kind === 'hand') this.makeHand();
    else this.makeCircuit();
    this.addStage();
    this.bindInput();
    this.resizeObserver = new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(element);
    this.onScreen = true;
    this.visibilityObserver = new IntersectionObserver(entries=>{this.onScreen=entries[0].isIntersecting;});
    this.visibilityObserver.observe(element);
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.clock = new THREE.Clock();
    this.resize();
    this.animate();
  }
  mat(color,metalness=.4,roughness=.4) {return new THREE.MeshStandardMaterial({color,metalness,roughness});}
  mesh(geometry,material,parent=this.root,position=[0,0,0]) {
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(...position); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  box(w,h,d,mat,parent=this.root,pos=[0,0,0]) {return this.mesh(new THREE.BoxGeometry(w,h,d),mat,parent,pos);}
  cylinder(top,bottom,h,mat,parent=this.root,pos=[0,0,0],segments=48) {return this.mesh(new THREE.CylinderGeometry(top,bottom,h,segments),mat,parent,pos);}
  tube(points,radius,mat,parent=this.root) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return this.mesh(new THREE.TubeGeometry(curve,32,radius,8,false),mat,parent);
  }
  ring(radius,tube,mat,parent,pos) {const m=this.mesh(new THREE.TorusGeometry(radius,tube,10,64),mat,parent,pos);return m;}
  lights() {
    this.scene.add(new THREE.HemisphereLight(0xf8f6ef,0x777c79,2));
    const key=new THREE.DirectionalLight(0xfff4df,4.5);
    key.position.set(-4,9,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.5,far:30});
    key.shadow.bias=-.001;key.shadow.normalBias=.035;this.scene.add(key);
    const fill=new THREE.DirectionalLight(0xc5d8e3,2);fill.position.set(5,4,-4);this.scene.add(fill);
    // A small studio environment gives metal actual reflected light sources.
    const studio=new THREE.Scene();studio.background=new THREE.Color(0x969c9d);
    const panelMat=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});
    const panels=[];
    for(const [x,y,z,sx,sy] of [[-4,3,0,3,8],[4,4,1,2,7],[0,7,0,8,4]]) {
      const panel=new THREE.Mesh(new THREE.PlaneGeometry(sx,sy),panelMat);panel.position.set(x,y,z);panel.lookAt(0,0,0);studio.add(panel);panels.push(panel);
    }
    const pmrem=new THREE.PMREMGenerator(this.renderer);
    this.environment=pmrem.fromScene(studio,.08);this.scene.environment=this.environment.texture;
    pmrem.dispose();panels.forEach(p=>p.geometry.dispose());panelMat.dispose();
  }
  bearing(parent,pos,r=.38) {
    const m=this.materials;
    for(const side of [-1,1]) {
      const hub=this.cylinder(r,r,.15,m.dark,parent,[pos[0],pos[1],pos[2]+side*.36]);hub.rotation.x=Math.PI/2;
      const cap=this.cylinder(r*.76,r*.76,.055,m.alloy,parent,[pos[0],pos[1],pos[2]+side*.46]);cap.rotation.x=Math.PI/2;
      const center=this.cylinder(r*.32,r*.32,.07,m.red,parent,[pos[0],pos[1],pos[2]+side*.5]);center.rotation.x=Math.PI/2;
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        const bolt=this.cylinder(.033,.033,.035,m.dark,parent,[pos[0]+Math.cos(a)*r*.57,pos[1]+Math.sin(a)*r*.57,pos[2]+side*.5],6);bolt.rotation.x=Math.PI/2;
      }
    }
  }
  housing(length,width,parent) {
    const m=this.materials;
    const shape=new THREE.Shape();shape.moveTo(-width*.46,.2);shape.lineTo(-width*.34,length-.18);shape.quadraticCurveTo(0,length+.04,width*.34,length-.18);shape.lineTo(width*.46,.2);shape.quadraticCurveTo(0,-.08,-width*.46,.2);
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.48,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.075,bevelThickness:.075});geo.translate(0,0,-.24);
    this.mesh(geo,m.red,parent);
    this.box(width*.5,length*.58,.035,m.dark,parent,[0,length*.51,.33]);
    for(let i=0;i<5;i++)this.box(width*.43,.035,.02,m.alloy,parent,[0,length*.4+i*.12,.355]);
    for(const z of [-.31,.31]){
      this.tube([[-width*.28,.25,z],[-width*.21,length*.55,z],[-width*.18,length-.2,z]],.045,m.alloy,parent);
    }
  }
  makeRobot() {
    const m=this.materials;this.robot=new THREE.Group();this.root.add(this.robot);this.robot.position.set(-.65,-1.65,0);
    this.cylinder(1.02,1.15,.18,m.dark,this.robot,[0,.1,0]);
    this.cylinder(.85,.95,.23,m.alloy,this.robot,[0,.29,0]);
    this.cylinder(.68,.75,.52,m.red,this.robot,[0,.66,0]);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;this.cylinder(.055,.055,.05,m.alloy,this.robot,[Math.cos(a)*.91,.215,Math.sin(a)*.91],6);}
    this.cylinder(.66,.66,.1,m.dark,this.robot,[0,.98,0]);
    this.lowerPivot=new THREE.Group();this.lowerPivot.position.y=1.1;this.robot.add(this.lowerPivot);
    this.bearing(this.lowerPivot,[0,0,0],.47);this.housing(2.25,.8,this.lowerPivot);
    this.upperPivot=new THREE.Group();this.upperPivot.position.y=2.25;this.lowerPivot.add(this.upperPivot);
    this.bearing(this.upperPivot,[0,0,0],.4);this.housing(1.85,.58,this.upperPivot);
    this.wrist=new THREE.Group();this.wrist.position.y=1.85;this.upperPivot.add(this.wrist);
    this.bearing(this.wrist,[0,0,0],.29);
    this.cylinder(.27,.27,.4,m.alloy,this.wrist,[0,.26,0]);
    this.cylinder(.29,.29,.12,m.dark,this.wrist,[0,.5,0]);
    this.box(.85,.23,.42,m.alloy,this.wrist,[0,.67,0]);
    this.box(.61,.07,.44,m.dark,this.wrist,[0,.81,0]);
    this.fingerL=new THREE.Group();this.fingerR=new THREE.Group();this.wrist.add(this.fingerL,this.fingerR);
    for(const [finger,side] of [[this.fingerL,-1],[this.fingerR,1]]){
      finger.position.set(side*.28,.82,0);
      this.box(.15,.52,.25,m.dark,finger,[0,.25,0]);
      this.box(.22,.12,.25,m.alloy,finger,[-side*.04,.53,0]);
      for(let i=0;i<4;i++)this.box(.015,.025,.26,m.black,finger,[-side*.07,.3+i*.045,0]);
    }
    this.tube([[-.3,.08,-.4],[-.55,.5,-.48],[-.5,1.65,-.42],[0,2.25,-.4]],.072,m.black,this.lowerPivot);
    this.tube([[0,.05,-.4],[.38,.3,-.4],[.37,1.5,-.4],[0,1.8,-.4]],.055,m.black,this.upperPivot);
    this.box(.22,.07,.07,m.led,this.robot,[.24,.8,.69]);
    this.addLabel('CHRONOS',this.robot,[0,.65,.755],.74,.16);
    this.lowerPivot.rotation.z=-.32;this.upperPivot.rotation.z=-1.6;this.wrist.rotation.z=-.75;
  }
  addLabel(text,parent,pos,w,h) {
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#e9e9e1';ctx.font='600 64px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
    return this.mesh(new THREE.PlaneGeometry(w,h),material,parent,pos);
  }
  makeCircuit() {
    const m=this.materials;this.board=new THREE.Group();this.root.add(this.board);this.board.rotation.set(.12,0,.08);
    this.box(5.6,.13,3.8,m.board,this.board,[0,-.15,0]);
    this.box(5.65,.06,3.85,m.dark,this.board,[0,-.25,0]);
    for(let i=0;i<24;i++){
      const x=-2.5+i*.215;const z=-1.45+(i%7)*.43;
      this.tube([[x,-.075,-1.8],[x,-.075,z],[x+(i%2?.18:-.18),-.075,z]],.013,m.brass,this.board);
      const via=this.cylinder(.035,.035,.015,m.brass,this.board,[x,-.065,z],12);
    }
    this.box(1.65,.09,1.65,m.alloy,this.board,[0,0,0]);
    this.processor=new THREE.Group();this.processor.position.y=.12;this.board.add(this.processor);
    this.box(1.45,.18,1.45,m.dark,this.processor);
    for(let i=0;i<11;i++)this.box(.045,.32,1.34,m.alloy,this.processor,[-.6+i*.12,.23,0]);
    for(let side of [-1,1])for(let i=0;i<14;i++)this.box(.2,.035,.045,m.brass,this.board,[side*.91,-.01,-.67+i*.1]);
    this.addLabel('CH / 01',this.board,[-1.7,.1,.4],1,.24).rotation.x=-Math.PI/2;
    for(let i=0;i<6;i++){
      const x=-2.2+i*.8;
      this.cylinder(.15,.15,.43,m.dark,this.board,[x,.15,1.3]);this.cylinder(.13,.13,.025,m.alloy,this.board,[x,.38,1.3]);
      this.box(.42,.19,.32,m.black,this.board,[x,.04,-1.3]);
      for(let j=0;j<4;j++)this.box(.035,.025,.43,m.brass,this.board,[x-.13+j*.09,0,-1.3]);
    }
    for(let i=0;i<3;i++){
      this.box(.65,.33,.45,m.alloy,this.board,[-2.5,.1,-.8+i*.6]);
      this.box(.035,.12,.28,m.led,this.board,[2.5,.04,-.5+i*.35]);
    }
    for(const x of [-2.5,2.5])for(const z of [-1.6,1.6]){
      this.cylinder(.14,.14,.04,m.brass,this.board,[x,-.05,z]);
      this.cylinder(.06,.06,.07,m.black,this.board,[x,-.02,z]);
      this.cylinder(.09,.09,.5,m.alloy,this.board,[x,-.47,z]);
    }
  }
  makeDrive() {
    const m=this.materials;this.drive=new THREE.Group();this.root.add(this.drive);this.drive.rotation.x=Math.PI/2;
    this.parts=[];
    const rotor=this.cylinder(1.08,1.08,1.2,m.dark,this.drive);this.parts.push(rotor);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      this.box(.045,1.14,.16,m.alloy,this.drive,[Math.cos(a)*1.06,0,Math.sin(a)*1.06]).rotation.y=-a;
    }
    for(const side of [-1,1]){
      const part=new THREE.Group();part.position.y=side*.8;this.drive.add(part);this.parts.push(part);
      this.cylinder(1.22,1.22,.16,m.red,part);
      this.cylinder(.86,.86,.21,m.alloy,part,[0,side*.12,0]);
      const ring=this.ring(.63,.075,m.brass,part,[0,side*.27,0]);ring.rotation.x=Math.PI/2;
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        this.cylinder(.055,.055,.09,m.dark,part,[Math.cos(a)*1.05,side*.12,Math.sin(a)*1.05],6);
      }
    }
    this.cylinder(.22,.22,3.5,m.alloy,this.drive);
    this.addLabel('CHRONOS / DRIVE',this.root,[0,-1.5,1.35],2,.17);
  }
  makeHand() {
    const m=this.materials;this.hand=new THREE.Group();this.root.add(this.hand);
    this.box(1.48,1.4,.36,m.dark,this.hand,[0,-.35,0]);
    this.box(1.3,1.2,.08,m.alloy,this.hand,[0,-.35,.23]);
    this.box(.88,.65,.05,m.red,this.hand,[0,-.3,.3]);
    this.cylinder(.38,.38,.55,m.alloy,this.hand,[0,-1.3,0]);
    this.cylinder(.46,.46,.12,m.dark,this.hand,[0,-1.6,0]);
    this.fingers=[];
    for(let i=0;i<4;i++){
      const finger=new THREE.Group();finger.position.set(-.53+i*.35,.4,0);this.hand.add(finger);this.fingers.push(finger);
      const length=[.58,.73,.66,.5][i];let parent=finger;
      for(let j=0;j<3;j++){
        const joint=new THREE.Group();if(j)joint.position.y=length;parent.add(joint);
        const bearing=this.cylinder(.13,.13,.29,m.alloy,joint,[0,0,0]);bearing.rotation.x=Math.PI/2;
        this.box(.24,length*.8,.24,j===2?m.dark:m.red,joint,[0,length*.5,0]);
        this.box(.12,length*.6,.025,m.alloy,joint,[0,length*.5,.14]);
        joint.rotation.x=j===0?-.08:(i===0?.25:.1);parent=joint;
      }
    }
    const thumb=new THREE.Group();thumb.position.set(-.7,-.5,0);thumb.rotation.z=.85;this.hand.add(thumb);
    this.box(.3,.65,.28,m.red,thumb,[0,.32,0]);
    this.box(.26,.55,.25,m.dark,thumb,[0,.87,.08]);
    for(const x of [-.51,-.17,.17,.51])this.tube([[x,-.8,.29],[x,-.35,.36],[x,.3,.24]],.025,m.brass,this.hand);
    this.hand.rotation.set(-.1,0,-.12);
  }
  addStage() {
    const y=this.kind==='robot'?-1.72:-1.65;
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({color:0x323735,opacity:.16}));
    floor.rotation.x=-Math.PI/2;floor.position.y=y;floor.receiveShadow=true;this.scene.add(floor);
    if(this.kind==='robot'){
      const ring=new THREE.Mesh(new THREE.RingGeometry(2.9,2.91,96),new THREE.MeshBasicMaterial({color:0xb5b5ac,transparent:true,opacity:.55,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=y+.01;this.scene.add(ring);
      for(let i=0;i<60;i++){
        const a=i*Math.PI/30;
        const tick=this.box(.012,.008,i%5===0?.19:.08,this.materials.alloy,this.scene,[Math.cos(a)*3,y+.015,Math.sin(a)*3]);tick.rotation.y=-a+Math.PI/2;
      }
    }
  }
  bindInput() {
    const canvas=this.renderer.domElement;
    this.down=e=>{this.dragging=true;this.pointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);};
    this.move=e=>{if(!this.dragging)return;this.angle.y+=(e.clientX-this.pointer.x)*.008;this.angle.x=THREE.MathUtils.clamp(this.angle.x+(e.clientY-this.pointer.y)*.005,-.5,.7);this.pointer={x:e.clientX,y:e.clientY};};
    this.up=()=>{this.dragging=false;};
    this.wheel=e=>{if(!canvas.matches(':focus'))return;e.preventDefault();this.zoom=THREE.MathUtils.clamp(this.zoom-e.deltaY*.0006,.7,1.35);};
    this.key=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft')this.angle.y-=.15;if(e.key==='ArrowRight')this.angle.y+=.15;if(e.key==='ArrowUp')this.angle.x-=.1;if(e.key==='ArrowDown')this.angle.x+=.1;if(e.key==='+'||e.key==='=')this.zoom=Math.min(1.35,this.zoom+.05);if(e.key==='-')this.zoom=Math.max(.7,this.zoom-.05);};
    canvas.addEventListener('pointerdown',this.down);canvas.addEventListener('pointermove',this.move);canvas.addEventListener('pointerup',this.up);canvas.addEventListener('pointercancel',this.up);canvas.addEventListener('wheel',this.wheel,{passive:false});canvas.addEventListener('keydown',this.key);
  }
  resize() {
    const w=this.element.clientWidth,h=this.element.clientHeight;if(!w||!h)return;
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);
    const fit=Math.max(1,.95/this.camera.aspect);
    if(this.kind==='robot'){this.camera.position.set(4.8*fit,3.2*fit,8.2*fit);this.camera.lookAt(.4,.35,0);}
    else if(this.kind==='drive'){this.camera.position.set(5*fit,3.6*fit,7*fit);this.camera.lookAt(0,0,0);}
    else if(this.kind==='hand'){this.camera.position.set(3*fit,2*fit,8*fit);this.camera.lookAt(0,.25,0);}
    else {this.camera.position.set(5*fit,7*fit,7*fit);this.camera.lookAt(0,0,0);}
  }
  animate() {
    if(!this.alive)return;this.frame=requestAnimationFrame(()=>this.animate());
    const t=this.clock.getElapsedTime();if(!this.onScreen||document.hidden)return;
    const motion=this.reducedMotion.matches?0:1;
    this.root.rotation.y+=(this.angle.y+Math.sin(t*.22)*.035*motion-this.root.rotation.y)*.065;
    this.root.rotation.x+=(this.angle.x-this.root.rotation.x)*.065;this.root.scale.setScalar(this.zoom);
    if(this.kind==='robot'){
      const poses={build:[-.32,-1.6,-.75],reach:[-.85,-.8,-.5],inspect:[.1,-2.1,-.5]};
      const p=poses[this.pose]||poses.build;
      this.lowerPivot.rotation.z+=(p[0]+Math.sin(t*.55)*.055*motion-this.lowerPivot.rotation.z)*.035;
      this.upperPivot.rotation.z+=(p[1]+Math.sin(t*.7)*.07*motion-this.upperPivot.rotation.z)*.035;
      this.wrist.rotation.z+=(p[2]-this.wrist.rotation.z)*.04;this.wrist.rotation.y=Math.sin(t*.4)*.3*motion;
      this.fingerL.position.x=-.26-Math.sin(t)*.035*motion;this.fingerR.position.x=.26+Math.sin(t)*.035*motion;
    } else if(this.kind==='drive'){
      this.drive.rotation.y=t*.15*motion;
      const target=this.pose==='explode'?1:0;this.explode+=(target-this.explode)*.055;
      this.parts[1].position.y=-.8-this.explode*.7;this.parts[2].position.y=.8+this.explode*.7;
    } else if(this.kind==='hand')this.fingers.forEach((finger,i)=>{finger.rotation.x=Math.sin(t*.55+i*.25)*.12*motion;});
    else this.processor.position.y=.12+Math.sin(t*.5)*.035*motion;
    this.renderer.render(this.scene,this.camera);
  }
  dispose() {
    this.alive=false;cancelAnimationFrame(this.frame);this.resizeObserver.disconnect();this.visibilityObserver.disconnect();
    const canvas=this.renderer.domElement;
    for(const [name,fn] of [['pointerdown',this.down],['pointermove',this.move],['pointerup',this.up],['pointercancel',this.up],['wheel',this.wheel],['keydown',this.key]])canvas.removeEventListener(name,fn);
    const geometries=new Set(),materials=new Set();this.scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.dispose();});this.environment.dispose();this.renderer.dispose();canvas.remove();
  }
}
