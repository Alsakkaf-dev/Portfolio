import * as hb from 'harfbuzzjs';import fs from 'fs';import {createRequire} from 'module';
const q=createRequire(import.meta.url),wo=q('wawoff2'),qr=q('qrcode-generator');
const ttf=await wo.decompress(fs.readFileSync('node_modules/@fontsource/reem-kufi/files/reem-kufi-arabic-700-normal.woff2'));
const font=new hb.Font(new hb.Face(new hb.Blob(Uint8Array.from(ttf).buffer)));
function shape(t){const b=new hb.Buffer();b.addText(t);b.guessSegmentProperties();hb.shape(font,b);let x=0;const out=[];const I=b.getGlyphInfos(),P=b.getGlyphPositions();
 I.forEach((g,i)=>{const d=font.glyphToPath(g.codepoint),p=P[i];const ox=x+(p.xOffset||0),oy=p.yOffset||0;let c=[],cur=[0,0];
  const tk=d.match(/[MLQCZ]|-?[\d.]+/g)||[];let k=0,cmd='';const n=()=>parseFloat(tk[k++]);const add=(a,b)=>{c.push([a+ox,b+oy]);cur=[a,b]};
  while(k<tk.length){if(/[MLQCZ]/.test(tk[k]))cmd=tk[k++];if(cmd=='M'){c=[];add(n(),n());cmd='L'}else if(cmd=='L')add(n(),n());else if(cmd=='Q'){const[a,b,e,f]=[n(),n(),n(),n()],[s,t]=cur;for(let j=1;j<=6;j++){const u=j/6,v=1-u;add(v*v*s+2*v*u*a+u*u*e,v*v*t+2*v*u*b+u*u*f)}}
   else if(cmd=='C'){const[a,b,e,f,g2,h]=[n(),n(),n(),n(),n(),n()],[s,t]=cur;for(let j=1;j<=7;j++){const u=j/7,v=1-u;add(v**3*s+3*v*v*u*a+3*v*u*u*e+u**3*g2,v**3*t+3*v*v*u*b+3*v*u*u*f+u**3*h)}}
   else if(cmd=='Z'){if(c.length>2)out.push(c);c=[]}}x+=p.xAdvance});return{w:x,loops:out}}
const code=t=>{const m=qr(0,'M');m.addData(t);m.make();const n=m.getModuleCount();return [...Array(n)].map((_,r)=>[...Array(n)].map((_,c)=>+m.isDark(r,c)))};
fs.writeFileSync('letters.json',JSON.stringify({name:shape('محمد السقاف'),qr:code('https://utm-borrow.vercel.app')}));
const L=JSON.parse(fs.readFileSync('letters.json'));console.log(L.name.w,L.name.loops.length,L.qr.length);
fs.writeFileSync('letters.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -900 ${L.name.w+100} 1300"><path fill-rule="nonzero" d="${L.name.loops.map(l=>'M'+l.map(p=>p[0]+' '+-p[1]).join('L')+'Z').join('')}"/></svg>`);
