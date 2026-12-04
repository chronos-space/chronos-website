import * as THREE from './assets/vendor/three/three.module.min.js';

// Potential fields of expertise, not a list of currently available courses.
// Four foreground instruments, four middle-ground disciplines, two distant hubs.
export const DISCIPLINES=[
 {id:'cs',name:'Computer science',cluster:'computing',tier:'front',p:[-1.30,1.05,.95],mobile:[-.85,1.50,.8],label:[-26,-42],phone:true},
 {id:'software',name:'Software engineering',cluster:'computing',tier:'middle',p:[-.65,1.65,-.55],mobile:[-.4,1.95,-.8]},
 {id:'security',name:'Cybersecurity',cluster:'computing',tier:'back',p:[-1.75,.36,-1.15],mobile:[-1,.65,-1.1],label:[48,-26],labelPhase:'computing'},
 {id:'networks',name:'Networks',cluster:'computing',tier:'back',p:[-1.32,-.18,-1.4],mobile:[-.9,-.05,-1.3]},
 {id:'ai',name:'AI / Data',cluster:'computing',tier:'middle',p:[.08,.74,-.05],mobile:[.62,.9,-.1],label:[24,-34],phone:true},
 {id:'electronics',name:'Electronics',cluster:'engineering',tier:'front',p:[-1.03,-.74,1.05],mobile:[-.82,-.58,.95],label:[-28,36],phone:true},
 {id:'mechanics',name:'Mechanical design',cluster:'engineering',tier:'front',p:[1.22,.10,.72],mobile:[.95,-.12,.6],label:[22,-42]},
 {id:'architecture',name:'Architecture / Design',cluster:'engineering',tier:'middle',p:[1.65,1.02,-.9],mobile:[1.05,1.65,-1]},
 {id:'robotics',name:'Robotics',cluster:'engineering',tier:'middle',p:[.15,-.62,-.48],mobile:[.05,-1.08,-.5],label:[-24,32],labelPhase:'application'},
 {id:'product',name:'Product development',cluster:'application',tier:'front',p:[1.10,-1.32,1.20],mobile:[.65,-1.75,.85],label:[18,40],phone:true}
];
export const SUPPORTS=[
 {id:'algorithms',name:'Algorithms',p:[-1.6,1.65,-1.3],mobile:[-.9,2,-1.2],links:['cs','software']},
 {id:'data',name:'Data engineering',p:[.22,1.40,-1.25],mobile:[.28,1.65,-1.2],links:['software','ai']},
 {id:'simulation',name:'Simulation',p:[1.78,-.75,-1.1],mobile:[1,-.9,-1],links:['mechanics','architecture']},
 {id:'control',name:'Control systems',p:[-.64,-1.52,-.65],mobile:[-.72,-1.7,-.7],links:['electronics','robotics']}
];
export const RELATIONSHIPS=[
 ['cs','software'],['cs','security'],['security','networks'],['networks','ai'],['software','ai'],
 ['cs','ai','knowledge'],['ai','robotics','specialization'],
 ['electronics','robotics'],['mechanics','robotics'],['architecture','mechanics'],
 ['mechanics','product'],['robotics','product','application'],['software','product']
];

export function buildInstruments(group){
 const core=new THREE.IcosahedronGeometry(.095,1);
 const ring=new THREE.TorusGeometry(.175,.012,6,48);
 const arc=new THREE.TorusGeometry(.235,.008,5,40,Math.PI*1.35);
 const collar=new THREE.CylinderGeometry(.115,.115,.038,24);
 const tick=new THREE.BoxGeometry(.025,.052,.025);
 const bead=new THREE.SphereGeometry(.027,12,8);
 const metal=new THREE.MeshStandardMaterial({color:0xe3ecef,metalness:.72,roughness:.34});
 const dark=new THREE.MeshStandardMaterial({color:0x243b49,metalness:.7,roughness:.46});
 const backMetal=new THREE.MeshStandardMaterial({color:0x71787d,metalness:.5,roughness:.52});
 const blue=new THREE.MeshStandardMaterial({color:0x3c82a2,metalness:.45,roughness:.34,emissive:0x243b49,emissiveIntensity:.09});
 const midBlue=blue.clone();midBlue.roughness=.39;midBlue.emissiveIntensity=.05;
 const backBlue=blue.clone();backBlue.roughness=.46;backBlue.emissiveIntensity=.015;
 const red=new THREE.MeshStandardMaterial({color:0x9c3231,metalness:.5,roughness:.37,emissive:0x9c3231,emissiveIntensity:.04});
 const nodes=DISCIPLINES.map((data,i)=>{
  const node=new THREE.Group();node.name=data.name;node.userData=data;node.position.fromArray(data.p);
  const front=data.tier==='front',back=data.tier==='back',size=(front ? 1.25 : back ? .62 : .86)*1.18;
  node.scale.setScalar(size);node.userData.size=size;node.userData.radius=.25*size;
  const instrument=new THREE.Group();instrument.rotation.set(.20+(i%3)*.16,(i%2?1:-1)*.28,i*.23);node.add(instrument);
  const body=new THREE.Mesh(collar,dark);body.rotation.x=Math.PI/2;instrument.add(body);
  const center=new THREE.Mesh(core,data.id==='product'?red:front?blue:back?backBlue:midBlue);instrument.add(center);node.userData.core=center;
  const rim=new THREE.Mesh(ring,back?backMetal:metal);instrument.add(rim);
  if(!back){
   const orbit=new THREE.Mesh(arc,front?metal:backMetal);orbit.rotation.set(.75,.38,i*.4);instrument.add(orbit);
   for(const a of [0,Math.PI*.7,Math.PI*1.4]){const mark=new THREE.Mesh(tick,metal);mark.position.set(Math.sin(a)*.18,Math.cos(a)*.18,0);mark.rotation.z=-a;instrument.add(mark);}
  }
  group.add(node);return node;
 });
 const secondary=SUPPORTS.map(data=>{const node=new THREE.Mesh(bead,backMetal);node.name=data.name;node.userData=data;node.position.fromArray(data.p);node.scale.setScalar(1.12);node.userData.radius=.035*1.12;group.add(node);return node;});
 return {nodes,secondary,bead,red};
}

export function buildConnections(group,nodes,secondary){
 const lookup=new Map([...nodes,...secondary].map(node=>[node.userData.id,node]));
 const main=new THREE.LineBasicMaterial({color:0xabc4d0,transparent:true,opacity:.50});
 const faint=new THREE.LineBasicMaterial({color:0x3c82a2,transparent:true,opacity:.26});
 const support=new THREE.LineBasicMaterial({color:0x71787d,transparent:true,opacity:.20});
 const specs=[...RELATIONSHIPS,...SUPPORTS.flatMap(data=>data.links.map(id=>[data.id,id,'support']))];
 const connections=specs.map(([a,b,phase],i)=>{
  const primary=phase&&phase!=='support';
  const material=primary?new THREE.LineBasicMaterial({color:0xb7655f,transparent:true,opacity:.44}):phase==='support'?support:(i%3===0?faint:main);
  const path=new THREE.CubicBezierCurve3(new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3());
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(33*3),3));
  const line=new THREE.Line(geometry,material);line.name=`${a} to ${b}`;group.add(line);
  return {a:lookup.get(a),b:lookup.get(b),phase,path,line,bend:(i%2?1:-1)*(.24+i%3*.09)};
 });
 return connections;
}

export function recomposeGraph(nodes,secondary,connections,compact){
 for(const node of [...nodes,...secondary]){node.position.fromArray(node.userData[compact?'mobile':'p']);if(!compact){node.position.x*=1.4;node.position.y*=.94;}}
 for(const edge of connections){
  edge.path.v0.copy(edge.a.position);edge.path.v3.copy(edge.b.position);
  const direction=edge.path.v3.clone().sub(edge.path.v0);
  // Leave the precision instruments at their perimeter, rather than crossing cores.
  const radius=node=>node.userData.radius||.035;
  edge.path.v0.addScaledVector(direction.clone().normalize(),radius(edge.a));
  edge.path.v3.addScaledVector(direction.clone().normalize(),-radius(edge.b));
  edge.path.v1.copy(edge.path.v0).lerp(edge.path.v3,.33);edge.path.v1.z+=edge.bend;
  edge.path.v2.copy(edge.path.v0).lerp(edge.path.v3,.70);edge.path.v2.z-=edge.bend*.6;
  const points=edge.path.getPoints(32),position=edge.line.geometry.attributes.position;
  points.forEach((point,i)=>position.setXYZ(i,point.x,point.y,point.z));position.needsUpdate=true;edge.line.geometry.computeBoundingSphere();
 }
}
