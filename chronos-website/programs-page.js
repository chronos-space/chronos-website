import {ProgramsWorkspace} from './programs-workspace.js?v=20261121-workspace';
import {ProgramsGlove} from './programs-glove.js?v=20261121-glove';
import {ProgramsNetwork} from './programs-network.js?v=20261121-network-polish';
import {ProgramsRover} from './programs-rover.js?v=20261121-rover-large';
import {programs} from './site-content.js?v=20261121-four-programs';

const scenes=[
 ['EXPLORE','EXPLORE YOUR|FUTURE.','Discover engineering through a hands-on project combining programming, design, electronics, and robotics.','Grades 11–12 / Two months',['CODE','DESIGN','ELECTRONICS','ROBOTICS']],
 ['SPECIALIZE','BUILD YOUR|EXPERTISE.','Develop practical, specialized skills that connect technical knowledge to real productive work.','University students and recent graduates',['THEORY','PRACTICE','CONTEXT','APPLICATION']],
 ['DEVELOP','FROM IDEAS|TO PRODUCTION.','We develop university projects into viable products and initiate our own product-development projects to establish new productive enterprises in Lebanon.','UNIVERSITY PROJECTS / NEW PRODUCTIVE ENTERPRISES',['RESEARCH','PROTOTYPE','FEASIBILITY','PRODUCT']],
 ['COLLABORATE','SOLVE REAL|PROBLEMS.','Provide software, mechanical, electronic, robotic, and customized engineering solutions.','Businesses in Lebanon and abroad',['BRIEF','DESIGN','ENGINEERING','SOLUTION']]
];
export function renderProgramsPage(){
 return `<div class="page lab-page lab-programs"><section class="pe-sequence" aria-label="The four Chronos programs"><div class="pe-stage"><div class="pe-heading"><span>CHRONOS / PROGRAMS</span><span>KNOWLEDGE INTO PRACTICE</span></div><div class="pe-scenes">${programs.map((p,i)=>`<article class="pe-scene" id="program-scene-${p.n}" aria-labelledby="program-heading-${p.n}"><div class="pe-copy"><span class="pe-label">PROGRAM ${p.n} / ${scenes[i][0]}</span><h${i?'2':'1'} id="program-heading-${p.n}">${scenes[i][1].split('|').map((s,n)=>`<span${n?' class="pe-accent"':''}>${s}</span>`).join('')}</h${i?'2':'1'}><h3>${p.title}</h3><p>${scenes[i][2]}</p><span class="pe-meta">${scenes[i][3]}</span><a class="pe-action" href="#programs/${p.n}">Explore Program <span aria-hidden="true">↗</span></a></div>${i===0?`<figure class="pe-visual pe-rover" data-program-media="01" aria-label="Chronos educational rover"></figure>`:i===1?`<figure class="pe-visual pe-network" data-program-media="02" aria-label="Illustrative map of potential fields of expertise, not current course availability: computer science, cybersecurity, networks, software engineering, AI and data, electronics, mechanical design, architecture, robotics, and product development."></figure>`:i===2?`<figure class="pe-visual pe-glove" data-program-media="03" aria-label="Conceptual sensor-equipped glove with five articulated fingers, flex sensors, routed wiring, and wrist electronics. This is a concept visualization, not the exact current Chronos hardware or a demonstrated sign-language recognition system."><figcaption>SIGN-LANGUAGE GLOVE / CONCEPT VISUALIZATION</figcaption></figure>`:`<figure class="pe-visual pe-workspace" data-program-media="04" aria-label="Digital engineering concept: a physical display showing independent business software development beside a working twin-rail lead-screw positioning assembly."></figure>`}</article>`).join('')}</div><nav class="pe-navigation" aria-label="Choose a program">${programs.map(p=>`<button type="button" data-program-go="${p.n}" aria-controls="program-scene-${p.n}" aria-label="Program ${p.n}: ${p.title}">${p.n}</button>`).join('')}<span class="pe-scroll-hint">SCROLL TO EXPLORE ↓</span><span class="pe-progress" aria-hidden="true"><i></i></span></nav></div></section><section class="pe-outro"><span class="pe-label">FOUR PROGRAMS. ONE DIRECTION.</span><h2>Build expertise.<br><em>Build here.</em></h2><p>Programs launch gradually as the lab’s people, equipment, and expertise grow. Ask the team about current availability.</p><a class="pe-action" href="#contact">Talk to Chronos <span aria-hidden="true">↗</span></a></section></div>`;
}

let rememberedProgram=0;
export function initProgramsExplorer(root){
 const sequence=root.querySelector('.pe-sequence');if(!sequence)return ()=>{};
 const stage=sequence.querySelector('.pe-stage'),panels=[...sequence.querySelectorAll('.pe-scene')],buttons=[...sequence.querySelectorAll('[data-program-go]')];
 const last=panels.length-1;rememberedProgram=Math.min(last,rememberedProgram);
 sequence.style.setProperty('--pe-travel',String(1+last*.85));
 const desktop=matchMedia('(min-width: 901px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');
 const rover=new ProgramsRover(sequence.querySelector('.pe-rover'));
 const network=new ProgramsNetwork(sequence.querySelector('.pe-network'));
 const glove=new ProgramsGlove(sequence.querySelector('.pe-glove'));
 const workspace=new ProgramsWorkspace(sequence.querySelector('.pe-workspace'));
 let frame=0,active=0,disposed=false;
 const header=()=>document.querySelector('.header').getBoundingClientRect().height;
 const step=()=>Math.max(1,(innerHeight-header())*.85);
 const top=()=>scrollY+sequence.getBoundingClientRect().top-header();
 function update(){
  frame=0;if(disposed)return;
  const cinematic=desktop.matches;
  const progress=cinematic?Math.max(0,Math.min(last,(scrollY-top())/step())):Math.max(0,panels.findLastIndex(p=>p.getBoundingClientRect().top<=header()+innerHeight*.4));
  active=Math.round(progress);
  rover.setProgress(cinematic?progress:0);
  network.setProgress(cinematic?1-progress:0);
  glove.setProgress(cinematic?2-progress:0);
  workspace.setProgress(cinematic?3-progress:0);
  panels.forEach((panel,i)=>{
   const distance=i-progress,visible=!cinematic||Math.abs(distance)<1;
   panel.inert=cinematic&&i!==active;
   panel.setAttribute('aria-hidden',String(cinematic&&i!==active));
   panel.style.setProperty('--pe-x',`${distance*8}%`);
   panel.style.setProperty('--pe-y',`${Math.abs(distance)*5}%`);
   panel.style.setProperty('--pe-scale',String(1-Math.min(1,Math.abs(distance))*.08));
   panel.style.setProperty('--pe-copy-y',cinematic?`${distance*48}px`:'0px');
   panel.style.setProperty('--pe-copy-opacity',cinematic?String(Math.max(0,1-Math.abs(distance)*2)):'1');
   panel.style.opacity=cinematic?String(Math.max(0,1-Math.abs(distance))):'1';
   panel.style.visibility=visible?'visible':'hidden';
  });
  buttons.forEach((button,i)=>{if(i===active)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
  stage.style.setProperty('--pe-progress',String(progress/Math.max(1,last)));
 }
 const request=()=>{if(!frame)frame=requestAnimationFrame(update);};
 function go(index){
  const y=desktop.matches?top()+index*step():scrollY+panels[index].getBoundingClientRect().top-header()-sequence.querySelector('.pe-navigation').offsetHeight-24;
  window.scrollTo({top:y,behavior:desktop.matches?'smooth':'instant'});
 }
 const click=e=>{const button=e.target.closest('[data-program-go]');if(button)go(buttons.indexOf(button));};
 const key=e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;const index=buttons.indexOf(e.target);if(index<0)return;let next=index;if(e.key==='ArrowRight'||e.key==='ArrowDown')next=Math.min(last,index+1);else if(e.key==='ArrowLeft'||e.key==='ArrowUp')next=Math.max(0,index-1);else if(e.key==='Home')next=0;else if(e.key==='End')next=last;else return;e.preventDefault();buttons[next].focus({preventScroll:true});go(next);};
 const configure=()=>{sequence.classList.toggle('pe-cinematic',desktop.matches);update();};
 sequence.addEventListener('click',click);sequence.addEventListener('keydown',key);window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',configure);desktop.addEventListener('change',configure);configure();
 // Restore the selected composition when returning from its detail route.
 if(rememberedProgram){window.scrollTo({top:desktop.matches?top()+rememberedProgram*step():scrollY+panels[rememberedProgram].getBoundingClientRect().top-header()-sequence.querySelector('.pe-navigation').offsetHeight-24,behavior:'instant'});update();}
 return ()=>{rememberedProgram=active;disposed=true;rover.dispose();network.dispose();glove.dispose();workspace.dispose();cancelAnimationFrame(frame);sequence.removeEventListener('click',click);sequence.removeEventListener('keydown',key);window.removeEventListener('scroll',request);window.removeEventListener('resize',configure);desktop.removeEventListener('change',configure);};
}
