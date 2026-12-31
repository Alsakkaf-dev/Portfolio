// Overlapping letters shade each other in the bake: join them into one true outline.
import fs from 'fs';import pc from 'polygon-clipping';const f='letters.json',J=JSON.parse(fs.readFileSync(f));
const area=l=>l.reduce((s,p,i)=>{const q=l[(i+1)%l.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2;
if(J.name.joined){console.log('already joined');process.exit()}
const polys=[];for(const l of J.name.loops)area(l)<0?polys.push([l]):polys.at(-1).push(l);
const u=pc.union(...polys.map(p=>[p]));const tot=u.reduce((s,p)=>s+Math.abs(area(p[0]))-p.slice(1).reduce((a,h)=>a+Math.abs(area(h)),0),0);
J.name.loops=u.flatMap(p=>p.map((r,i)=>{const l=r.slice(0,-1);return(area(l)<0)===(i===0)?l:l.reverse()}));J.name.joined=true;fs.writeFileSync(f,JSON.stringify(J));
console.log('pieces',u.length,'holes',u.reduce((s,p)=>s+p.length-1,0),'area',Math.round(tot));
