const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// Case notes open in a side sheet.
for(const d of $$('dialog')){
  const b=document.createElement('button');
  b.className='btn round close';b.setAttribute('aria-label','Close');b.innerHTML='<svg><use href="#i-x"/></svg>';
  b.onclick=()=>d.close();d.append(b);
  d.addEventListener('click',e=>{if(e.target===d&&e.clientX<d.getBoundingClientRect().left)d.close()});
}
for(const b of $$('[data-open]'))b.onclick=()=>document.getElementById(b.dataset.open).showModal();

for(const a of $$('#menu a'))a.onclick=()=>$('#menu').hidePopover();

// The rules of the VOLIN oil finder: exact viscosity, and an API category that is the same or newer.
const LEVELS={petrol:['SJ','SL','SM','SN','SN PLUS','SP'],diesel:['CF-4','CG-4','CH-4','CI-4','CJ-4','CK-4','FA-4']};
const GRADES={petrol:['0W-16','0W-20','5W-20','5W-30','5W-40','10W-30','10W-40','15W-40','20W-50'],diesel:['5W-30','5W-40','10W-30','10W-40','15W-40','20W-50']};
const OILS=[{fuel:'petrol',grade:'5W-30',api:'SN',id:'5W-30'},{fuel:'petrol',grade:'10W-30',api:'SL',id:'10W-30'},{fuel:'petrol',grade:'20W-50',api:'SL',id:'20W-50'},{fuel:'diesel',grade:'20W-50',api:'CH-4',id:'D20W-50'}];
const covers=(fuel,have,want)=>want==='FA-4'?have==='FA-4':LEVELS[fuel].indexOf(have)>=LEVELS[fuel].indexOf(want);
const form=$('#finder'),shelf=$('.bottles'),out=$('.out');
const fill=(sel,list,first)=>sel.replaceChildren(new Option(first,''),...list.map(v=>new Option(v,v)));
function find(){
  const fuel=form.fuel.value,grade=form.grade.value,api=form.api.value;
  const oil=OILS.find(o=>o.fuel===fuel&&o.grade===grade);
  shelf.classList.toggle('on',!!oil);
  for(const i of $$('img',shelf))i.classList.toggle('hit',i.dataset.id===oil?.id);
  out.textContent=!grade?'Choose the viscosity to see the bottle.'
    :!oil?`VOLIN has no ${grade} for ${fuel}. The finder says so instead of offering something close.`
    :!api?`VOLIN ${grade} has the right viscosity. It is API ${oil.api}, so check the category in the manual too.`
    :covers(fuel,oil.api,api)?`VOLIN ${grade}, API ${oil.api}, meets what the manual asks for.`
    :api==='FA-4'?`FA-4 is a separate category, so API ${oil.api} cannot replace it. This one is not a match.`
    :`The manual asks for ${api}, which is newer than API ${oil.api}. This one is not a match.`;
}
function lists(){const f=form.fuel.value;fill(form.grade,GRADES[f],'Choose a grade');fill(form.api,LEVELS[f],"I don't know");find()}
form.addEventListener('change',e=>e.target.name==='fuel'?lists():find());
form.addEventListener('submit',e=>e.preventDefault());
form.reset();lists();

// Packaging strip.
const strip=$('.strip'),step=d=>strip.scrollBy({left:d*innerWidth*.7,behavior:calm?'auto':'smooth'});
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);

// The 3D stand loads only when it is close to the screen.
new IntersectionObserver(async([e],o)=>{
  if(!e.isIntersecting)return;o.disconnect();
  try{
    const {mountStand}=await import('./assets/js/stand.js');
    const s=await mountStand($('#stand'),{onReady:()=>$('.viewer').classList.add('ready')});
    $('#open').oninput=ev=>s.open(ev.target.value/100);
    s.open($('#open').value/100);
  }catch(err){console.warn('3D view is not available, showing the picture.',err)}
},{rootMargin:'600px'}).observe($('.viewer'));

if(!calm)import('./assets/js/motion.js').then(({gsap,ScrollTrigger})=>{
  gsap.registerPlugin(ScrollTrigger);
  const items=$$('.it').filter(i=>i.offsetWidth);
  // Things land on the headline, then the headline rises into place.
  if(scrollY<innerHeight*.5){
    gsap.from('.ln>span',{yPercent:112,duration:1.1,stagger:.09,ease:'power4.out'});
    gsap.from($$('.it img').filter(i=>i.offsetWidth),{y:()=>-innerHeight*.9,rotation:()=>gsap.utils.random(-14,14),duration:1.25,delay:.25,stagger:.08,ease:'bounce.out',transformOrigin:'50% 100%'});
  }
  // They make room for the pointer and settle back.
  if(matchMedia('(hover:hover) and (pointer:fine)').matches){
    const hero=$('.hero'),mv=items.map(el=>({el,x:gsap.quickTo(el,'x',{duration:.9,ease:'elastic.out(1,.55)'}),r:gsap.quickTo(el,'rotation',{duration:.9,ease:'elastic.out(1,.5)'})}));
    let mid=[];
    const measure=()=>mid=items.map(el=>{const b=el.getBoundingClientRect();return b.left+b.width/2-gsap.getProperty(el,'x')});
    hero.addEventListener('pointerenter',measure);
    hero.addEventListener('pointermove',e=>{
      if(!mid.length)measure();
      const top=$('.shelf').getBoundingClientRect(),near=e.clientY<top.bottom+40,R=innerWidth*.2;
      mv.forEach((m,i)=>{
        const d=mid[i]-e.clientX,f=near?Math.max(0,1-Math.abs(d)/R):0;
        const over=Math.abs(d)<m.el.offsetWidth*.42;          // the one under the pointer stays reachable
        m.x(over?0:Math.sign(d)*f*56);m.r(over?0:Math.sign(d)*f*9);
      });
    });
    hero.addEventListener('pointerleave',()=>mv.forEach(m=>{m.x(0);m.r(0)}));
  }
  const up=(t,v,o={})=>gsap.from(t,{...v,ease:'power3.out',duration:1,scrollTrigger:{trigger:o.trigger||t,start:o.start||'top 86%',once:true}});
  $$('.rise').forEach(h=>up(h,{y:46,opacity:0}));
  // Kazmo's windows start stacked and slide out to show what each one does.
  const w={trigger:'.windows',start:'top 88%',end:'top 22%',scrub:.6};
  gsap.from('.w-build',{xPercent:52,yPercent:-22,scale:.82,ease:'none',scrollTrigger:w});
  gsap.from('.w-call',{xPercent:-62,yPercent:-34,scale:.82,ease:'none',scrollTrigger:w});
  // The side phones come out from behind the first one.
  const p={trigger:'.phones',start:'top 78%',end:'top 18%',scrub:.6};
  gsap.from('.phones img:nth-child(1)',{xPercent:78,rotation:-9,ease:'none',scrollTrigger:p});
  gsap.from('.phones img:nth-child(3)',{xPercent:-78,rotation:9,ease:'none',scrollTrigger:p});
  // Bars grow to their measured time.
  gsap.from('.bar i',{scaleY:0,duration:1.1,stagger:.18,ease:'power2.out',scrollTrigger:{trigger:'.plot',start:'top 70%',once:true}});
  $$('.c').forEach((c,i)=>up(c,{y:70},{start:'top 95%'}));
  up('.parts',{x:90,opacity:0});
  up('.face img',{yPercent:16},{trigger:'.face',start:'top 75%'});
  addEventListener('load',()=>ScrollTrigger.refresh());
});
