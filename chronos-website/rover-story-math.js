// Scroll is the only clock: camera, materials, and assembly are reversible.
export const clamp01=value=>Math.max(0,Math.min(1,value));
export const smoother=value=>{const t=clamp01(value);return t*t*t*(t*(t*6-15)+10);};
export const STORY_KEYS=[
 {at:0,assembly:1,blueprint:1,materialReveal:0,yaw:.72,elevation:.42,framing:1.035,x:.655,mechanics:0,electronics:0,fov:32},
 {at:.05,assembly:1,blueprint:.96,materialReveal:0,yaw:.67,elevation:.43,framing:1.03,x:.655,mechanics:0,electronics:0,fov:32},
 {at:.16,assembly:0,blueprint:.90,materialReveal:0,yaw:.72,elevation:.46,framing:1.03,x:.655,mechanics:0,electronics:0,fov:33},
 {at:.20,assembly:0,blueprint:.90,materialReveal:.5,yaw:.74,elevation:.46,framing:1.03,x:.655,mechanics:.3,electronics:0,fov:33},
 {at:.34,assembly:.27,blueprint:.85,materialReveal:1,yaw:.87,elevation:.37,framing:1.025,x:.655,mechanics:1,electronics:0,fov:32},
 {at:.47,assembly:.50,blueprint:.82,materialReveal:1,yaw:1.02,elevation:.28,framing:1.025,x:.655,mechanics:1,electronics:0,fov:30},
 {at:.64,assembly:.71,blueprint:.80,materialReveal:1,yaw:.62,elevation:.36,framing:1.025,x:.655,mechanics:1,electronics:0,fov:32},
 {at:.73,assembly:.85,blueprint:.65,materialReveal:1,yaw:.76,elevation:.63,framing:1.025,x:.655,mechanics:.1,electronics:1,fov:34},
 {at:.86,assembly:1,blueprint:0,materialReveal:1,yaw:.67,elevation:.52,framing:1.035,x:.655,mechanics:0,electronics:.5,fov:33},
 {at:.93,assembly:1,blueprint:0,materialReveal:1,yaw:.62,elevation:.43,framing:1.085,x:.655,mechanics:0,electronics:0,fov:32},
 {at:1,assembly:1,blueprint:0,materialReveal:1,yaw:.60,elevation:.43,framing:1.085,x:.655,mechanics:0,electronics:0,fov:32}
];
export const CHAPTERS=[
 {start:0,end:.20,name:'Imagine it'},
 {start:.20,end:.35,name:'Build it'},
 {start:.35,end:.65,name:'Make it move'},
 {start:.65,end:.86,name:'Give it intelligence'},
 {start:.86,end:1,name:'One complete project'}
];
export function storyState(progress){
 const p=clamp01(progress);let i=0;while(i<STORY_KEYS.length-2&&p>STORY_KEYS[i+1].at)i++;
 const a=STORY_KEYS[i],b=STORY_KEYS[i+1],t=smoother((p-a.at)/(b.at-a.at)),state={progress:p};
 for(const key of ['assembly','blueprint','materialReveal','yaw','elevation','framing','x','mechanics','electronics','fov'])state[key]=a[key]+(b[key]-a[key])*t;
 state.chapter=CHAPTERS.findIndex(c=>p<c.end);if(state.chapter<0)state.chapter=CHAPTERS.length-1;return state;
}
export function captionOpacity(progress,index){
 const {start,end}=CHAPTERS[index],p=clamp01(progress),fade=.014;
 return Math.min(index===0?1:smoother((p-start)/fade),index===CHAPTERS.length-1?1:1-smoother((p-(end-fade))/fade));
}
