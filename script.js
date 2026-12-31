const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,phone=matchMedia('(max-width:699px)');

// Case notes open in a side sheet.
for(const d of $$('dialog')){
  const b=document.createElement('button');
  b.className='btn round close';b.setAttribute('aria-label','Close');b.innerHTML='<svg><use href="#i-x"/></svg>';
  b.onclick=()=>d.close();d.append(b);
  d.addEventListener('click',e=>{if(e.target===d&&e.clientX<d.getBoundingClientRect().left)d.close()});
}
for(const b of $$('[data-open]'))b.onclick=()=>document.getElementById(b.dataset.open).showModal();

// Choosing a place in the list closes it and walks there.
for(const a of $$('.all a'))a.onclick=()=>$('#d-all').close();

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
function lists(){const f=form.fuel.value;fill(form.grade,GRADES[f],'Choose a grade');fill(form.api,LEVELS[f],"I don't know");form.grade.value=f==='petrol'?'5W-30':'20W-50';find()}
form.addEventListener('change',e=>e.target.name==='fuel'?lists():find());
form.addEventListener('submit',e=>e.preventDefault());
form.reset();lists();

// The walk: every section is a stop in the town.
const stops=$$('[data-stop]'),links=$$('.street a'),ids=stops.map(s=>s.id);
const HOUSE={kazmo:'Kazmo',oils:'Oil shop',fahman:'Fahman Orders',borrow:'UTM Borrow',flood:'Flood alarm',maysara:'Maysara',workshop:'Workshop',school:'School',home:'Home'};
let marks=[],town=null,here=-1;
function measure(){
  const vh=innerHeight,max=document.documentElement.scrollHeight-vh;
  // For each stop: the scroll range in which the camera stands still.
  marks=stops.map((s,i)=>{
    const b=s.getBoundingClientRect(),t=b.top+scrollY,e=t+b.height;
    if(i===0)return[0,phone.matches?vh*.12:vh*.2];
    if(phone.matches){const c=$('.card',s).getBoundingClientRect(),ct=c.top+scrollY;return[Math.min(ct-vh*.8,max),Math.min(ct+c.height-vh*.45,max)]}
    return[Math.min(t-vh*.12,max-2),Math.min(e-vh*.9,max)];
  });
}
function where(y){
  let i=0;while(i<marks.length-1&&y>=marks[i+1][0])i++;
  if(i===marks.length-1||y<=marks[i][1])return i;
  return i+(y-marks[i][1])/Math.max(1,marks[i+1][0]-marks[i][1]);
}
// The part of the screen that no card covers. The house is framed inside it.
function room(i){
  if(phone.matches)return i===0?[0,.36,1,1]:[.02,.09,.98,.66];
  if(i===0)return[0,.33,1,.965];
  const w=innerWidth,c=(Math.min(470,w*.5)+Math.max(14,Math.min(52,w*.034))+12)/w,r=stops[i].classList.contains('r');
  return r?[0,.07,1-c,.95]:[c,.07,1,.95];
}
function walk(y,jump){
  const v=where(y),n=Math.round(v);
  if(n!==here){here=n;links.forEach(a=>{const on=a.hash==='#'+ids[n];on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')});town?.free(room(n),jump)}
  town?.go(calm?n:v,jump);
}
// Links land where the card is fully in view.
function visit(id,smooth=true){
  const i=ids.indexOf(id);if(i<0)return;measure();
  scrollTo({top:i===0?0:phone.matches?marks[i][0]+innerHeight*.12:marks[i][0]+innerHeight*.13,behavior:smooth&&!calm?'smooth':'instant'});
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.hash.slice(1);
  if(id==='contact'){e.preventDefault();const max=document.documentElement.scrollHeight;scrollTo({top:max,behavior:calm?'instant':'smooth'});const c=$('#home .card');c.scrollTo({top:c.scrollHeight});history.replaceState(null,'','#contact');return}
  if(ids.includes(id)){e.preventDefault();visit(id);history.replaceState(null,'',a.hash);if(a.classList.contains('skip')){const h=$('h2',document.getElementById(id));h.tabIndex=-1;h.focus({preventScroll:true})}}
});

import('./assets/js/motion.js').then(({gsap,ScrollTrigger})=>{
  gsap.registerPlugin(ScrollTrigger);measure();
  ScrollTrigger.create({start:0,end:'max',onUpdate:s=>walk(s.scroll()),onRefresh:s=>{measure();here=-1;walk(s.scroll())}});
  addEventListener('load',()=>ScrollTrigger.refresh());
  if(location.hash&&ids.includes(location.hash.slice(1)))visit(location.hash.slice(1),false);
  if(!calm&&scrollY<40)gsap.from('.intro>*',{y:34,opacity:0,duration:1.1,stagger:.1,ease:'power3.out',clearProps:'all'});
  document.fonts?.ready.then(()=>ScrollTrigger.refresh());
});

// The 3D town. Until it is ready, or if it cannot run, the picture of the gate stays.
const canvas=$('#scene');
(async()=>{
  try{
    const {mountTown}=await import('./assets/js/town.js');
    town=await mountTown(canvas,{still:calm});
    measure();here=-1;walk(scrollY,true);$('.world').classList.add('on');window.town=town;
    for(const i of $$('.card img'))i.loading='eager';
  }catch(err){console.warn('The 3D town is not available, showing the picture.',err);return}
  addEventListener('resize',()=>town.free(room(Math.max(0,here)),true));
  const sign=$('.sign'),fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
  const over=e=>!e.target.closest?.('.card,.top,.street,dialog,.btn');
  if(fine&&!calm){
    addEventListener('pointermove',e=>{
      town.point(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1);
      const h=here>0&&over(e)&&town.hit(e.clientX,e.clientY),on=!!h&&HOUSE[h.name]&&ids[here]!==h.name;
      sign.classList.toggle('on',on);document.documentElement.style.cursor=on?'pointer':'';
      if(on){sign.textContent=HOUSE[h.name];const w=sign.offsetWidth;sign.style.transform=`translate(${Math.max(8,Math.min(innerWidth-w-8,e.clientX-w/2))}px,${Math.max(76,e.clientY-58)}px)`}
    });
  }
  addEventListener('click',e=>{
    if(!over(e)||here<1||$('dialog[open]')||e.target.closest('a,button'))return;
    const h=town.hit(e.clientX,e.clientY);
    if(h&&HOUSE[h.name]&&ids[here]!==h.name){sign.classList.remove('on');visit(h.name)}
    else if(ids[here]==='pitch')town.kick();
  });
})();
$('#kick').onclick=()=>town?.kick();

// Flood alarm. Longest response in 500 cycles, measured on QNX, replayed 100 times slower.
const RUNS=[{ms:51.244,late:165},{ms:51.291,late:165},{ms:3.15,late:0}],alarm=$('#alarm'),num=$('output',alarm),say=$('.meter p',alarm);
let run=0,timers=[];
function dry(){run++;timers.forEach(clearTimeout);timers=[];town?.alarm(false);town?.flood(false)}
alarm.addEventListener('submit',e=>{
  e.preventDefault();dry();const me=run,r=RUNS[alarm.mode.value],t0=performance.now();town?.flood(true);say.textContent='The water is rising. The alarm is waiting for its turn.';
  (function tick(){
    if(me!==run)return;const ms=Math.min(r.ms,(performance.now()-t0)/100);num.textContent=ms.toFixed(1)+' ms';
    if(ms<r.ms)return void requestAnimationFrame(tick);
    num.textContent=(r.ms>10?r.ms.toFixed(1):r.ms.toFixed(2))+' ms';town?.alarm(true);
    say.textContent=r.late?`Too late. The limit is 20 ms. ${r.late} of 500 alarms missed it.`:'On time. The limit is 20 ms. None of the 500 alarms missed it.';
    timers=[setTimeout(()=>{if(me===run){town?.alarm(false);town?.flood(false)}},5200)];
  })();
});
alarm.addEventListener('change',()=>{dry();num.textContent='0.0 ms';say.textContent='Now raise the water.'});

// The real print file of the stand opens inside its sheet.
let stand;
$('[data-open="d-stand"]').addEventListener('click',async()=>{
  if(stand)return;stand=true;
  try{
    const {mountStand}=await import('./assets/js/stand.js');
    const s=await mountStand($('#stand'),{onReady:()=>$('.viewer').classList.add('ready')});
    $('#open').oninput=ev=>s.open(ev.target.value/100);s.open($('#open').value/100);
  }catch(err){stand=false;console.warn('3D view is not available, showing the picture.',err)}
});
