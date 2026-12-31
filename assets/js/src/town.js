import {Scene,PerspectiveCamera,WebGLRenderer,BufferGeometry,BufferAttribute,Mesh,ShaderMaterial,GLSL3,Color,Vector2,Vector3,Texture,ImageBitmapLoader,LinearFilter,LinearMipmapLinearFilter,NoColorSpace,SRGBColorSpace,DoubleSide,BackSide,PlaneGeometry,SphereGeometry,IcosahedronGeometry,CylinderGeometry,MeshLambertMaterial,MeshBasicMaterial,HemisphereLight,DirectionalLight,Group,Raycaster,Box3,CatmullRomCurve3,MathUtils} from 'three';

const V=(x,y,z)=>new Vector3(x,z,-y);            // the model is built with Z up
const LIGHT=1.7;                                 // brightest value stored in the light picture

async function unpack(url,onBytes){
  const r=await fetch(url);if(!r.ok)throw Error('town '+r.status);
  const total=+r.headers.get('content-length')||1;let got=0;
  const count=new TransformStream({transform(c,k){got+=c.length;onBytes?.(Math.min(1,got/total));k.enqueue(c)}});
  const b=await new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const hl=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl)));
  const n=h.n;let o=4+hl;const col=k=>{const a=new Uint16Array(b.slice(o,o+n*2));o+=n*2;for(let i=1;i<n;i++)a[i]+=a[i-1];return a};
  const X=col(),Y=col(),Z=col(),A=col(),B=col();
  const idx=new Uint32Array(b.slice(o,o+h.i*4));o+=h.i*4;for(let i=1;i<h.i;i++)idx[i]+=idx[i-1];
  const K=new Uint8Array(b,o,n),G=new Uint8Array(b,o+n,n),p=new Uint16Array(n*4),uv=new Uint16Array(n*2);
  for(let i=0;i<n;i++){p[i*4]=X[i];p[i*4+1]=Y[i];p[i*4+2]=Z[i];p[i*4+3]=K[i]*8+G[i];uv[i*2]=A[i];uv[i*2+1]=B[i]}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(p,4));g.setAttribute('lm',new BufferAttribute(uv,2,true));g.setIndex(new BufferAttribute(idx,1));
  return {g,h};
}
const vert=`in vec2 lm;uniform vec3 mn,mx;uniform vec3 pal[64];out vec3 wp;out vec2 luv;flat out vec3 tint;flat out int kind;
void main(){float w=position4.w;int k=int(w+.5);kind=k%8;tint=pal[k/8];vec3 p=mix(mn,mx,position4.xyz/65535.);if(kind==6)p=(p-vec3(0.,130.,40.))*4.+vec3(0.,130.,40.);
wp=vec3(p.x,p.z,-p.y);luv=lm;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
const frag=`precision highp float;uniform sampler2D light;uniform vec3 fogc,eye;uniform float t;in vec3 wp;in vec2 luv;flat in vec3 tint;flat in int kind;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 bond(vec2 q,vec2 s,float gap){float r=floor(q.y/s.y);q.x+=mod(r,2.)*s.x*.5+h2(vec2(r,3.))*s.x*.2;vec2 c=floor(q/s),f=fract(q/s)*s;vec2 e=min(f,s-f);vec2 w=fwidth(q)+1e-4;
 float line=1.-smoothstep(gap-w.y,gap+w.y,min(e.x,e.y));float far=smoothstep(.25,.9,max(w.x/s.x,w.y/s.y)*1.6);return vec2(mix(line,.16,far),mix(h2(c+7.),.5,far));}
void main(){vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));vec3 c=tint;vec3 L=texture(light,luv).rgb;L=L*L*${LIGHT.toFixed(2)};
 vec2 q=abs(n.y)>.6?wp.xz:vec2(dot(wp.xz,normalize(vec2(-n.z,n.x)+1e-5)),wp.y);
 if(kind==1){vec2 b=bond(q,vec2(.62,.2),.018);c*=.9+.24*b.y;c=mix(c,c*vec3(.72,.66,.62),b.x*.55);}
 else if(kind==2){vec2 b=bond(q,vec2(1.05,.52),.026);c*=.84+.3*b.y;c=mix(c,c*.6,b.x*.6);}
 else if(kind==5){vec2 b=bond(wp.xz,vec2(1.5,.95),.03);c*=.92+.14*b.y;c=mix(c,c*vec3(.74,.66,.58),b.x*.55);}
 vec3 col=c*L;vec3 v=normalize(eye-wp);
 if(kind==3){float fr=pow(1.-abs(dot(n,v)),3.);col=c*(L*.72+.34)+vec3(.75,.88,1.)*(.05+.5*fr)*.6;}
 float d=distance(eye,wp);float f=1.-exp(-pow(d*.0042,1.7));if(kind==6)f=clamp(.36+d*.0009,0.,.86);
 col=mix(col,fogc,f);col=col/(1.+max(max(col.r,col.g),col.b)*.12)*1.1;
 o=vec4(mix(col*12.92,1.055*pow(max(col,vec3(.0031)),vec3(1./2.4))-.055,step(vec3(.0031),col)),1.);}`;

export async function mountTown(canvas,{still=false,onBytes}={}){
  const small=Math.min(innerWidth,innerHeight)<600;
  const [{g,h},bmp]=await Promise.all([unpack('assets/town/town.bin',onBytes),
    fetch('assets/town/light.webp').then(r=>{if(!r.ok)throw Error('light');return r.blob()}).then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}))]);
  const r=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:still});
  r.outputColorSpace=SRGBColorSpace;const gl=r.getContext();
  const s=new Scene(),cam=new PerspectiveCamera(42,1,.6,1400);
  const tex=new Texture(bmp);tex.flipY=false;tex.colorSpace=NoColorSpace;tex.minFilter=LinearFilter;tex.magFilter=LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
  const fog=new Color('#dcecf2'),pal=Array.from({length:64},(_,i)=>new Color(h.pal[i]||'#ffffff'));
  g.boundingSphere=null;
  const mat=new ShaderMaterial({glslVersion:GLSL3,side:DoubleSide,uniforms:{light:{value:tex},mn:{value:new Vector3(...h.min)},mx:{value:new Vector3(...h.max)},pal:{value:pal},fogc:{value:fog},eye:{value:cam.position},t:{value:0}},
    vertexShader:vert.replace('in vec2 lm;','in vec4 position4;in vec2 lm;'),fragmentShader:frag});
  g.setAttribute('position4',g.getAttribute('position'));g.deleteAttribute('position');g.setAttribute('position',new BufferAttribute(new Float32Array(3),3));g.setDrawRange(0,h.i);
  const town=new Mesh(g,mat);town.frustumCulled=false;s.add(town);

  // sky
  const sky=new Mesh(new SphereGeometry(1000,24,16),new ShaderMaterial({side:BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader:`varying vec3 d;void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);vec3 c=mix(vec3(.985,.94,.86),vec3(.80,.915,.965),smoothstep(0.,.16,h));c=mix(c,vec3(.44,.74,.93),smoothstep(.1,.75,h));gl_FragColor=vec4(c,1.);}`}));
  sky.renderOrder=-1;sky.frustumCulled=false;s.add(sky);

  s.add(new HemisphereLight(0xe8f4ff,0xe0b890,2.3));const sun=new DirectionalLight(0xfff0d8,2.6);sun.position.set(34,92,86);s.add(sun);
  const lam=(c,o={})=>new MeshLambertMaterial({color:c,side:DoubleSide,...o});
  const H=Object.fromEntries(h.info.houses.map(q=>[q.name,q])),an=h.info.anchors;
  const live=[];                                  // things that move: f(time, delta)

  // pages circle the Kazmo tower
  {const k=H.kazmo,c=V(k.x,k.y,0),pg=new PlaneGeometry(.95,1.25,1,1),cs=['#ffffff','#fff3dc','#ffffff','#f8b62d','#ffffff','#2745a8'];const N=22;
   const P=Array.from({length:N},(_,i)=>{const m=new Mesh(pg,lam(cs[i%6]));s.add(m);return m});
   live.push(t=>P.forEach((m,i)=>{const a=i/N*6.283+t*.16,y=k.h-2.5+Math.sin(a*2+i)*1.5+ (i%3)*1.1;m.position.set(c.x+Math.cos(a)*(8.6+i%2),y,c.z+Math.sin(a)*(8.6+i%2));m.rotation.set(Math.sin(t*1.1+i)*.5,-a+1.57,Math.cos(t*.8+i*2)*.45)}))}
  // water
  const [c0,c1]=an.canal,water=new Mesh(new PlaneGeometry(140,c1-c0,140,10),new ShaderMaterial({transparent:false,uniforms:{t:{value:0},fogc:{value:fog}},
    vertexShader:'uniform float t;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=sin(p.x*.9+t*1.3)*.06+sin(p.z*1.4-t+p.x*.4)*.05;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform float t;uniform vec3 fogc;varying vec3 w;void main(){float a=sin(w.x*1.1+t*1.2+sin(w.z*1.7+t*.7)*1.3)*sin(w.z*2.3-t*.9+sin(w.x*.8)*1.1);vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(v.y,0.),3.);
     vec3 c=mix(vec3(.07,.47,.55),vec3(.34,.76,.80),.45+.4*a);c=mix(c,vec3(.82,.93,.97),f*.6);c+=smoothstep(.82,.97,a)*.35;float d=distance(cameraPosition,w);gl_FragColor=vec4(mix(c,vec3(.93,.95,.95),1.-exp(-pow(d*.0042,1.7))),1.);}`}));
  water.rotation.x=-Math.PI/2;const LOW=-2.35,HIGH=-.35;let level=LOW,want=LOW;water.position.set(0,LOW,-(c0+c1)/2);s.add(water);
  live.push((t,d)=>{water.material.uniforms.t.value=t;level+=(want-level)*Math.min(1,d*.9);water.position.y=level});
  // siren
  const sp=V(...an.siren),bulb=new Mesh(new SphereGeometry(.34,16,10),new MeshBasicMaterial({color:'#c9473b'})),beam=new Mesh(new CylinderGeometry(.12,2.2,9,20,1,true),new MeshBasicMaterial({color:'#ff4a36',transparent:true,opacity:0,depthWrite:false,side:DoubleSide}));
  bulb.position.copy(sp).y+=.3;const bg=new Group();bg.position.copy(bulb.position);beam.rotation.z=Math.PI/2;beam.position.x=4.5;const b2=beam.clone();b2.position.x=-4.5;b2.rotation.z=-Math.PI/2;bg.add(beam,b2);s.add(bulb,bg);let alarm=0;
  live.push((t,d)=>{bg.rotation.y+=d*5*alarm;beam.material.opacity=alarm*.42;bulb.material.color.set(alarm?(t*4%1<.5?'#ff3b2a':'#ffb0a0'):'#c9473b');bulb.scale.setScalar(alarm?1.25:1)});
  // birds
  {const bgeo=new BufferGeometry();bgeo.setAttribute('position',new BufferAttribute(new Float32Array([0,0,-.22,0,0,.3,1.1,.0,-.05]),3));bgeo.computeVertexNormals();const wm=lam('#ffffff',{emissive:'#8fa2ad',emissiveIntensity:.5});
   const B=Array.from({length:11},(_,i)=>{const o=new Group(),l=new Mesh(bgeo,wm),q=new Mesh(bgeo,wm);q.scale.x=-1;o.add(l,q);o.scale.setScalar(1.15);s.add(o);return{o,l,q,i}});
   live.push(t=>B.forEach(({o,l,q,i})=>{const u=t*.055+(i%6)*.035+(i>5?.5:0),a=u*6.283,R=i>5?58:44;o.position.set(Math.cos(a)*R*.7+Math.sin(i*3)*3,24+Math.sin(a*2+i)*3+i%4,-(i>5?165:62)+Math.sin(a)*R);o.rotation.y=-a+3.14;const f=Math.sin(t*7+i*1.7)*.55;l.rotation.z=f;q.rotation.z=-f}))}
  // ball
  const ball=new Group(),bm=new Mesh(new IcosahedronGeometry(.42,3),lam('#ffffff'));ball.add(bm);for(const p of new IcosahedronGeometry(.4,0).getAttribute('position').array.reduce((a,v,i,q)=>(i%3||a.push([q[i],q[i+1],q[i+2]]),a),[])){const m=new Mesh(new SphereGeometry(.13,7,5),lam('#22283a'));m.position.set(...p).multiplyScalar(.86);ball.add(m)}
  const bp=V(...an.ball);ball.position.copy(bp);s.add(ball);let kick=0;
  live.push((t,d)=>{if(kick>0){kick=Math.max(0,kick-d*.55);const k=1-kick,z=Math.sin(k*Math.PI*3)*(1-k);ball.position.set(bp.x+Math.sin(k*6.283)*4.4,bp.y+Math.abs(z)*4,bp.z);ball.rotation.z-=d*9;ball.rotation.x+=d*4}});
  // steam from the shawarma
  {const f=H.fahman,c=Math.cos(f.rot),n=Math.sin(f.rot),q=V(f.x+c*4.3+n*6.7,f.y+n*4.3-c*6.7,4.8),G=new SphereGeometry(.3,10,7);const S=Array.from({length:7},()=>{const m=new Mesh(G,new MeshBasicMaterial({color:'#fff',transparent:true,depthWrite:false}));s.add(m);return m});
   live.push(t=>S.forEach((m,i)=>{const u=(t*.22+i/7)%1;m.position.set(q.x+Math.sin(u*5+i)*.35,q.y+u*3.6,q.z+Math.cos(u*4+i)*.25);m.scale.setScalar(.5+u*1.9);m.material.opacity=Math.sin(u*3.14)*.34}))}

  // ---- the walk. Each stop: camera, what it looks at, how wide the view must be.
  const st=n=>{const q=H[n],nx=Math.sin(q.rot),ny=-Math.cos(q.rot);return{q,nx,ny}};
  const see=(n,o={})=>{const {q,nx,ny}=st(n),{dist=27,up=6.6,aim=7.6,turn=0,near=0,span=20,tall=19}=o,c=Math.cos(turn),z=Math.sin(turn),dx=nx*c-ny*z,dy=nx*z+ny*c;
    return{p:V(q.x+dx*dist,q.y+dy*dist,up),l:V(q.x+nx*near,q.y+ny*near,aim),span,tall}};
  const E=an.end,stops=[
    {p:V(0,-41,6.2),l:V(0,0,8.3),span:27,tall:22},
    see('kazmo',{dist:29,up:8.5,aim:9.6,tall:24,span:21,near:2}),
    see('oils',{near:4,aim:5.6,up:5.2,dist:27,tall:17}),
    see('fahman',{near:4.5,aim:5.2,up:4.6,dist:25,tall:16}),
    see('borrow',{near:2.5,aim:6.2,up:5.4,dist:26,tall:17,turn:.1}),
    {p:V(4.2,c0-6.5,7.4),l:V(-9.5,c1+3,4.2),span:21,tall:17},
    see('maysara',{near:3,aim:7.6,up:6.4,dist:27.5,tall:20}),
    see('workshop',{near:5,aim:5,up:5,dist:26,tall:16}),
    see('school',{near:4,aim:5.6,up:5.4,dist:26,tall:16}),
    {p:V(6.5,E-23,8.6),l:V(0,E-2,2.6),span:19,tall:13},
    {p:V(-1,E-9,6.2),l:V(0,E+20,7.8),span:22,tall:18}];
  // way points between stops keep the camera on the street and out of the walls
  const pts=[],at=[];stops.forEach((q,i)=>{at.push(pts.length);pts.push(q);const n=stops[i+1];if(!n)return;
    const m=q.p.clone().lerp(n.p,.5);m.x*=.35;m.y=i===0?3.6:Math.max(4.2,m.y*.86);if(i===4)m.y=5.4;pts.push({p:m,l:q.l.clone().lerp(n.l,.5).lerp(new Vector3(0,6,m.z-34),.72)})});
  const cp=new CatmullRomCurve3(pts.map(q=>q.p),false,'centripetal'),N1=pts.length-1;
  const cr=(a,b,c,d,t)=>a.clone().multiplyScalar(-.5*t**3+t*t-.5*t).addScaledVector(b,1.5*t**3-2.5*t*t+1).addScaledVector(c,-1.5*t**3+2*t*t+.5*t).addScaledVector(d,.5*t**3-.5*t*t);
  const pick=(k,u)=>{const i=Math.min(N1-1,Math.floor(u)),f=u-i,q=j=>pts[MathUtils.clamp(j,0,N1)][k];return cr(q(i-1),q(i),q(i+1),q(i+2),f)};
  let w=1,hh=1,cur=0,goal=0,mx=0,my=0,px=0,py=0,side=0,sideT=0,free=[0,0,1,1],freeT=[0,0,1,1];
  const look=new Vector3();
  function place(v){
    const u=v*2,i=Math.min(stops.length-1,Math.floor(v)),j=Math.min(stops.length-1,i+1),f=v-i,e=f*f*(3-2*f);
    const p=pick('p',u),l=pick('l',u);look.copy(l);
    // free = the part of the screen no text covers. Fit the house in it.
    const fw=free[2]-free[0],fh=free[3]-free[1],span=MathUtils.lerp(stops[i].span,stops[j].span,e),tall=MathUtils.lerp(stops[i].tall,stops[j].tall,e),d=p.distanceTo(l);
    const need=Math.max(tall/fh,span/fw*(hh/w)),fov=MathUtils.clamp(2*Math.atan(need/2/d)*57.3,24,74),mid=Math.min(1,Math.sin(Math.min(1,f)*Math.PI)*1.1);
    cam.fov=MathUtils.lerp(fov,Math.max(48,Math.min(fov,62)),mid*.7);
    cam.position.copy(p);const right=new Vector3().subVectors(l,p).cross(new Vector3(0,1,0)).normalize();
    cam.position.addScaledVector(right,px*1.5).y+=-py*.8;cam.lookAt(l);
    const k=1-mid*.8,ox=-((free[0]+free[2])/2-.5)*w*k,oy=-((free[1]+free[3])/2-.5)*hh*k;cam.setViewOffset(w,hh,ox,oy,w,hh);cam.updateMatrixWorld();
  }
  let raf=0,last=0,time=0,on=true;
  function frame(now){
    raf=0;const d=Math.min(.05,(now-last)/1000||.016);last=now;time+=d;
    cur+=(goal-cur)*(1-Math.exp(-d*5.5));if(Math.abs(goal-cur)<1e-4)cur=goal;px+=(mx-px)*Math.min(1,d*3);py+=(my-py)*Math.min(1,d*3);
    for(let i=0;i<4;i++)free[i]+=(freeT[i]-free[i])*Math.min(1,d*4);
    draw(d);if(on&&!still)raf=requestAnimationFrame(frame);
  }
  function draw(d=0){place(cur);for(const f of live)f(time,d);r.render(s,cam);api.onframe?.()}
  const size=()=>{w=canvas.clientWidth||innerWidth;hh=canvas.clientHeight||innerHeight;r.setPixelRatio(Math.min(devicePixelRatio,small?1.75:1.5));r.setSize(w,hh,false);cam.aspect=w/hh;cam.updateProjectionMatrix();if(still||!raf)draw()};
  const boxes=h.info.houses.filter(q=>!/^n\d/.test(q.name)).map(q=>{const m=Math.max(q.w,q.d)/2;return{name:q.name,b:new Box3(V(q.x-m,q.y+m,0),V(q.x+m,q.y-m,q.h)),top:V(q.x,q.y,q.h+1.2)}});
  const ray=new Raycaster(),pt=new Vector2();
  const api={
    stops:stops.length,
    go(v,jump){goal=MathUtils.clamp(v,0,stops.length-1);if(jump||still){cur=goal;if(still)draw()}},
    free(a,jump){freeT=a;if(jump||still){free=[...a];if(still)draw()}},
    point(x,y){mx=x;my=y},
    hit(x,y){pt.set(x/w*2-1,1-y/hh*2);ray.setFromCamera(pt,cam);let best=null,bd=1e9;const q=new Vector3();for(const b of boxes)if(ray.ray.intersectBox(b.b,q)){const d=q.distanceTo(cam.position);if(d<bd&&d<150){bd=d;best=b}}return best&&{name:best.name,...api.screen(best.top)}},
    screen(v){const q=v.clone().project(cam);return{x:(q.x+1)/2*w,y:(1-q.y)/2*hh}},
    flood(up){want=up?HIGH:LOW;if(still){level=want;draw()}},level:()=>(level-LOW)/(HIGH-LOW),
    alarm(v){alarm=v?1:0;if(still)draw()},kick(){kick=1},
    run(v){on=v;last=performance.now();if(on&&!raf&&!still)raf=requestAnimationFrame(frame)},
    draw,get cur(){return cur},info:{tris:h.i/3,verts:h.n},cam,time(v){time=v}};
  new ResizeObserver(size).observe(canvas);size();
  document.addEventListener('visibilitychange',()=>api.run(!document.hidden));
  api.run(true);return api;
}
