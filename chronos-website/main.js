import { ChronosJourney } from './chronos-journey.js?v=20261203-realism';
import { Scene3D } from './scenes.js';
import { ChronosRoverExperience, roverPage } from './rover-experience.js?v=20261119-cta';
import * as pages from './site-pages.js?v=20261203-realism';
import { initSiteInteractions } from './site-interactions.js?v=20261121-workspace';

history.scrollRestoration='manual';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
let scenes=[],cleanup=()=>{};
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),3300);}
function route(){
 cleanup();scenes.forEach(scene=>scene.dispose());scenes=[];
 let path;try{path=decodeURIComponent(location.hash.replace(/^#/,'')||'home');}catch{path='home';}
 // Number 04 now means consulting. Its old product-development meaning is
 // explained on that page; ambiguous numeric links cannot be auto-detected.
 const aliases={'programs/05':'programs/04','programs/product-development':'programs/03','programs/product-development-and-enterprise-support':'programs/03'};
 if(Object.hasOwn(aliases,path)){path=aliases[path];history.replaceState(history.state,'','#'+path);}
 const [page,sub]=path.split('/'),isRover=page==='programs'&&sub==='01';
 document.body.classList.add('lab-chrome');
 document.body.classList.toggle('lab-site',!isRover);
 const contactNav=$('#site-contact-nav');
 if(!contactNav){const item=document.createElement('a');item.id='site-contact-nav';item.href='#contact';item.dataset.route='contact';item.textContent='Contact';$('#nav').append(item);}
 let markup;
 switch(page){
  case 'home':markup=pages.home();break;
  case 'programs':markup=sub?(isRover?roverPage():pages.programDetail(sub)):pages.programsPage();break;
  case 'projects':markup=pages.projectsPage(sub==='sign-language');break;
  case 'space':markup=pages.spacePage();break;
  case 'services':markup=pages.servicesPage();break;
  case 'about':markup=pages.aboutPage();break;
  case 'contact':markup=pages.contactPage();break;
  default:markup=pages.home();
 }
 $('#app').innerHTML=markup;
 document.documentElement.dir='ltr';
 $$('.nav a').forEach(a=>{const active=a.dataset.route===page;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 $('#nav').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');window.scrollTo({top:0,behavior:'instant'});
 cleanup=isRover?()=>{}:initSiteInteractions($('#app'),toast,()=>scenes);
 if($('.chronos-journey'))scenes.push(new ChronosJourney($('.chronos-journey')));
 if(isRover)scenes.push(new ChronosRoverExperience($('.rover-narrative')));
 for(const [element,kind] of [[$('#space-visual'),'circuit'],...$$('[data-scene]').map(el=>[el,el.dataset.scene])]){
  if(!element)continue;try{scenes.push(new Scene3D(element,kind));}catch(error){console.error('Unable to initialize '+kind+' scene:',error);const message=document.createElement('p');message.className='webgl-message';message.textContent='The interactive exhibit needs WebGL. Please enable hardware acceleration in your browser.';element.append(message);}
 }
}
window.addEventListener('hashchange',route);
$('#menu-toggle').addEventListener('click',()=>{const open=$('#nav').classList.toggle('open');$('#menu-toggle').setAttribute('aria-expanded',String(open));});
$('#nav').addEventListener('click',event=>{if(event.target.closest('a')){$('#nav').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){$('#nav').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');}});
$('#lang-switch').addEventListener('click',()=>toast('Full Arabic translation is planned. Original program content is available in the lab definition document.'));
$('#year').textContent=new Date().getFullYear();
window.addEventListener('scroll',()=>{const max=document.documentElement.scrollHeight-innerHeight;$('#progress').style.width=(max>0?100*scrollY/max:0)+'%';},{passive:true});
route();
