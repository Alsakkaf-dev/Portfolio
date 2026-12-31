const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let ink=null;

// Case notes open in a side sheet.
for(const d of $$('dialog')){
  const b=document.createElement('button');
  b.className='close';b.setAttribute('aria-label','Close');b.innerHTML='<svg><use href="#i-x"/></svg>';
  b.onclick=()=>d.close();d.append(b);
  d.addEventListener('click',e=>{if(e.target===d&&e.clientX<d.getBoundingClientRect().left)d.close()});
}
for(const b of $$('[data-open]'))b.onclick=()=>document.getElementById(b.dataset.open).showModal();

// Each part of the page has its own liquid. It pours in when that part reaches the middle of the screen.
let here=null;
function enter(s,sec){if(s===here||!ink)return;here=s;ink.mood(s.dataset.ink.split(','),+(s.dataset.thick||.16),sec);if(s.id==='oils')find();if(s.id!=='flood')dry()}
const parts=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)enter(e.target)},{rootMargin:'-50% 0px -49.9% 0px'});
document.fonts.ready.then(async()=>{
  try{
    const {mountInk}=await import('./assets/js/ink.js');
    ink=mountInk($('#ink'));window.ink=ink;
    if(calm){document.documentElement.classList.add('calm');ink.mood($('.hero').dataset.ink.split(','));ink.advance(3);return}
    ink.start();$$('[data-ink]').forEach(s=>parts.observe(s));
    addEventListener('click',e=>{if(!e.target.closest('dialog'))ink.burst(e.clientX,e.clientY)});
  }catch(err){$('#ink').remove();console.warn('The liquid is not available here.',err)}
});

// How thick the liquid runs for each grade: the second number is the viscosity when the engine is hot.
const THICK=Object.fromEntries(['0W-16','0W-20','5W-20','5W-30','10W-30','5W-40','10W-40','15W-40','20W-50'].map(g=>[g,((+g.split('-')[1])-14)/40]));let ready=false;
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
  if(ready)ink?.thick(THICK[grade]??.3);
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

ready=true;

// Flood alarm. Longest response in 500 cycles, measured on QNX, replayed 100 times slower.
const RUNS=[{ms:51.244,late:165},{ms:51.291,late:165},{ms:3.15,late:0}],alarm=$('#alarm'),num=$('output',alarm),say=$('.verdict',alarm);
let run=0,timer=0;
function dry(){run++;clearTimeout(timer);if(!calm)ink?.water(0)}
alarm.addEventListener('submit',e=>{
  e.preventDefault();dry();const me=run,r=RUNS[alarm.mode.value],t0=performance.now();alarm.classList.remove('late');say.textContent='The water is rising. The alarm is waiting for its turn.';
  (function tick(){
    if(me!==run)return;const ms=Math.min(r.ms,(performance.now()-t0)/100);num.textContent=ms.toFixed(1)+' ms';
    if(!calm)ink?.water(.06+ms/51.3*.8);
    if(ms<r.ms)return void requestAnimationFrame(tick);
    num.textContent=(r.ms>10?r.ms.toFixed(1):r.ms.toFixed(2))+' ms';alarm.classList.toggle('late',!!r.late);
    say.textContent=r.late?`Too late. The limit is 20 ms. ${r.late} of 500 alarms missed it.`:'On time. The limit is 20 ms. None of the 500 alarms missed it.';
    timer=setTimeout(()=>{if(me===run)dry()},5200);
  })();
});
alarm.addEventListener('change',()=>{dry();alarm.classList.remove('late');num.textContent='0.0 ms';say.textContent='Now raise the water.'});

// Smaller projects: one name open at a time.
const names=$$('.names button');
function pick(b){for(const x of names){const on=x===b;x.setAttribute('aria-expanded',on);x.nextElementSibling.classList.toggle('on',on)}}
for(const b of names)b.onclick=()=>pick(b);
pick(names[0]);

// The real print file of the stand, loaded when it is about to be seen.
new IntersectionObserver(async([e],io)=>{
  if(!e.isIntersecting)return;io.disconnect();
  try{
    const {mountStand}=await import('./assets/js/stand.js?v=ink1');
    const s=await mountStand($('#stand'),{onReady:()=>$('.viewer').classList.add('ready')});
    $('#open').oninput=ev=>s.open(ev.target.value/100);s.open($('#open').value/100);
  }catch(err){console.warn('3D view is not available, showing the picture.',err)}
},{rootMargin:'600px'}).observe($('.viewer'));
