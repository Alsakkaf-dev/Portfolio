// Living ink: a small fluid solver in WebGL2. Everything marked data-s on the page is a solid the liquid has to go around.
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const H=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;uniform vec2 px;uniform float dt,asp;uniform sampler2D U,D,P,S;uniform vec2 sv;
float so(vec2 c){return texture(S,vec2(c.x,1.-c.y)).a;}
`;
const FS={
adv:H+`uniform sampler2D Q;uniform float fade;void main(){vec2 c=v-dt*texture(U,v).xy*vec2(1./asp,1);o=texture(Q,c)*fade;}`,
splat:H+`uniform sampler2D Q;uniform vec4 seg,val;uniform float r,cap;void main(){vec2 a=vec2(asp,1);vec2 p=(v-seg.xy)*a,d=(seg.zw-seg.xy)*a;float h=clamp(dot(p,d)/max(dot(d,d),1e-7),0.,1.);p-=d*h;vec4 q=texture(Q,v);float k=exp(-dot(p,p)/r);o=q+val*k;if(cap>0.){float m=cap/max(o.a,cap);o*=m;}}`,
water:H+`uniform sampler2D Q;uniform float lvl,t,k,dry;uniform vec4 val,va2;void main(){vec4 q=texture(Q,v);float s=lvl+.012*sin(v.x*asp*7.+t*2.1)+.008*sin(v.x*asp*13.-t*3.);float m=smoothstep(.008,-.008,v.y-s)*step(.001,lvl);vec4 w=mix(val,va2,smoothstep(0.,.5,s-v.y));q*=1.-dry*smoothstep(-.01,.03,v.y-s);o=mix(q,w,m*k);}`,
curl:H+`void main(){float l=texture(U,v-vec2(px.x,0)).y,r=texture(U,v+vec2(px.x,0)).y,b=texture(U,v-vec2(0,px.y)).x,t=texture(U,v+vec2(0,px.y)).x;o=vec4(.5*(r-l-t+b));}`,
vort:H+`uniform float c;void main(){float l=texture(P,v-vec2(px.x,0)).x,r=texture(P,v+vec2(px.x,0)).x,b=texture(P,v-vec2(0,px.y)).x,t=texture(P,v+vec2(0,px.y)).x,m=texture(P,v).x;vec2 f=vec2(abs(t)-abs(b),abs(l)-abs(r));f/=length(f)+1e-4;vec2 u=texture(U,v).xy+f*c*m*dt;o=vec4(clamp(u,-3.,3.),0,1);}`,
visc:H+`uniform float a;void main(){vec2 s=texture(U,v-vec2(px.x,0)).xy+texture(U,v+vec2(px.x,0)).xy+texture(U,v-vec2(0,px.y)).xy+texture(U,v+vec2(0,px.y)).xy;o=vec4((texture(U,v).xy+a*s)/(1.+4.*a),0,1);}`,
div:H+`vec2 u(vec2 c){vec2 w=texture(U,c).xy;if(c.x<0.||c.x>1.)w.x=-w.x;if(c.y<0.||c.y>1.)w.y=-w.y;return mix(w,sv,smoothstep(.3,.7,so(c)));}void main(){o=vec4(.5*(u(v+vec2(px.x,0)).x-u(v-vec2(px.x,0)).x+u(v+vec2(0,px.y)).y-u(v-vec2(0,px.y)).y));}`,
pres:H+`uniform float k;float g(vec2 c,float m){return mix(texture(P,c).x,m,step(.5,so(c)));}void main(){float m=texture(P,v).x;if(k<1.){o=vec4(m*k);return;}o=vec4((g(v-vec2(px.x,0),m)+g(v+vec2(px.x,0),m)+g(v-vec2(0,px.y),m)+g(v+vec2(0,px.y),m)-texture(D,v).x)*.25);}`,
grad:H+`float g(vec2 c,float m){return mix(texture(P,c).x,m,step(.5,so(c)));}void main(){float m=texture(P,v).x;vec2 u=texture(U,v).xy-.5*vec2(g(v+vec2(px.x,0),m)-g(v-vec2(px.x,0),m),g(v+vec2(0,px.y),m)-g(v-vec2(0,px.y),m));o=vec4(mix(u,sv,smoothstep(.3,.7,so(v))),0,1);}`,
show:H+`float h(vec2 c){return 1.-exp(-1.7*texture(D,c).a);}void main(){vec4 d=texture(D,v);float a=smoothstep(.05,.62,d.a);a*=1.-.12*exp(-d.a*2.);vec3 c=d.rgb/max(d.a,1e-4);c=mix(c,c/max(max(c.r,c.g),max(c.b,.35)),.8);
vec3 n=normalize(vec3(h(v-vec2(px.x,0))-h(v+vec2(px.x,0)),h(v-vec2(0,px.y))-h(v+vec2(0,px.y)),.11));float s=pow(max(dot(n,normalize(vec3(-.45,.7,.75))),0.),26.);
c=mix(c,vec3(1),s*.5);c*=1.-.16*max(0.,-dot(n,normalize(vec3(-.45,.7,0))));a*=1.-smoothstep(.12,.62,so(v));o=vec4(c*a,a);}`};
const lin=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
export function mountInk(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});
  if(!gl||!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw Error('no float targets');
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},vs=sh(gl.VERTEX_SHADER,VS),PR={};
  for(const k in FS){const p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS[k]));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}PR[k]={p,u}}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const tex=(w,h,i,f)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);if(i)gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,gl.HALF_FLOAT,null);return t};
  const fbo=(w,h,i,f)=>{const t=tex(w,h,i,f),b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('target');gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return{t,b,w,h}};
  const two=(...a)=>({a:fbo(...a),b:fbo(...a),swap(){[this.a,this.b]=[this.b,this.a]}}),kill=f=>{gl.deleteTexture(f.t);gl.deleteFramebuffer(f.b)};
  let W=0,Hh=0,asp=1,vel,dye,prs,dv,cu,q=1,iters=20,time=0;
  const m2=document.createElement('canvas'),c2=m2.getContext('2d'),mt=tex();gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||w===W&&h===Hh&&vel)return;W=w;Hh=h;asp=w/h;
    const r=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);m2.width=Math.round(w/2.5);m2.height=Math.round(h/2.5);
    const g=(n)=>{const s=Math.sqrt(n/(w*h));return[Math.max(8,Math.round(w*s)),Math.max(8,Math.round(h*s))]},[vw,vh]=g(26000*q),[dw,dh]=g(Math.min(w*h*r*r,900000)*q);
    const old=dye;if(vel){for(const x of [vel,prs])kill(x.a),kill(x.b);kill(dv);kill(cu)}
    vel=two(vw,vh,gl.RG16F,gl.RG);prs=two(vw,vh,gl.R16F,gl.RED);dv=fbo(vw,vh,gl.R16F,gl.RED);cu=fbo(vw,vh,gl.R16F,gl.RED);dye=two(dw,dh,gl.RGBA16F,gl.RGBA);
    if(old){pass('adv',dye.a,{U:vel.a,Q:old.a,fade:1,dt:0});kill(old.a);kill(old.b)}
  }
  function pass(k,to,u,ref){
    const {p,u:L}=PR[k];gl.useProgram(p);let n=0;ref=ref||to||dye.a;
    const all={px:[1/ref.w,1/ref.h],asp,dt:0,S:{t:mt},sv:[0,sol],...u};
    for(const x in all){const l=L[x],y=all[x];if(l===undefined)continue;if(y.t){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,y.t);gl.uniform1i(l,n++)}else if(y.length===4)gl.uniform4fv(l,y);else if(y.length===2)gl.uniform2fv(l,y);else gl.uniform1f(l,y)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.b:null);gl.viewport(0,0,to?to.w:canvas.width,to?to.h:canvas.height);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  // Solids: words, pictures (by their real outline) and blocks of text.
  const seen=new Set(),io=new IntersectionObserver(es=>{for(const e of es)e.isIntersecting?seen.add(e.target):seen.delete(e.target);wake(1)},{rootMargin:'80px'});
  document.querySelectorAll('[data-s]').forEach(e=>io.observe(e));
  function solids(){
    c2.setTransform(1,0,0,1,0,0);c2.clearRect(0,0,m2.width,m2.height);const k=m2.width/W;c2.setTransform(k,0,0,k,0,0);c2.fillStyle='#fff';
    for(const e of seen){
      const b=e.getBoundingClientRect(),t=e.dataset.s;if(b.bottom<-40||b.top>Hh+40||!b.width)continue;
      if(t==='img'){if(e.complete&&e.naturalWidth)c2.drawImage(e,b.left,b.top,b.width,b.height)}
      else if(t==='word'){const cs=getComputedStyle(e),f=parseFloat(cs.fontSize);c2.font=`800 ${f}px Archivo,sans-serif`;c2.textBaseline='alphabetic';const w=c2.measureText(e.textContent).width;c2.save();c2.translate(b.left,b.top+b.height/2+f*.35);c2.scale(b.width/w,1);c2.fillText(e.textContent,0,0);c2.restore()}
      else if(t==='round'){c2.beginPath();c2.ellipse(b.left+b.width/2,b.top+b.height/2,b.width*.36,b.height*.44,0,0,7);c2.fill()}
      else{const p=t?+t:22,r=Math.min(26,b.height/2+p);c2.save();c2.shadowColor='#fff';c2.shadowBlur=16*k;c2.beginPath();c2.roundRect(b.left-p,b.top-p*.7,b.width+p*2,b.height+p*1.4,r);c2.fill();c2.restore()}
    }
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mt);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m2);
  }
  let ft=0,wet=0,sol=0,lastY=scrollY,mood={c:[[0,0,1]],v:0},thick=null,pour=0,awake=0,raf=0,prev=0,slow=0,frames=0,pt=null,lvl=0,want=0,dead=false,ci=0;
  function splat(x0,y0,x1,y1,fx,fy,col,amt,rad){
    const seg=[x0,y0,x1,y1];
    if(fx||fy){pass('splat',vel.b,{Q:vel.a,seg,val:[fx,fy,0,0],r:rad*1.6,cap:0});vel.swap()}
    if(amt){pass('splat',dye.b,{Q:dye.a,seg,val:[col[0]*amt,col[1]*amt,col[2]*amt,amt],r:rad,cap:1.5});dye.swap()}
  }
  function step(dt){
    time+=dt;const y=scrollY,d=(y-lastY)/Hh;lastY=y;sol+=(Math.max(-1.6,Math.min(1.6,d/dt))-sol)*.5;if(Math.abs(sol)<.002)sol=0;solids();
    const V=thick??mood.v,pp={dt,U:vel.a};
    pass('curl',cu,{U:vel.a});pass('vort',vel.b,{U:vel.a,P:cu,c:5*(1-V),dt});vel.swap();
    if(V>0)for(let i=0;i<8;i++){pass('visc',vel.b,{U:vel.a,a:V*2.2});vel.swap()}
    // When a new part of the page arrives, its liquid is drawn in as one long brush stroke that runs through its colours.
    if(pour>0){pour-=dt;const g=Math.min(1,pour/.8),n=mood.c.length;for(let i=0;i<(n>3?2:1);i++){const f=s=>{const a=mood.k+i*3.14,z=(s-mood.t)*1.15;return[.5+.47*Math.sin(z*1.3+a),.52+.4*Math.sin(z*1.9+a*1.7+.8)]},a=f(time-dt),b=f(time),h=((time-mood.t)*1.1+i*2.5)%n,k=Math.floor(h),w=Math.min(1,Math.max(0,(h-k-.55)/.45)),c=mood.c[k].map((x,m)=>x*(1-w)+mood.c[(k+1)%n][m]*w);splat(...a,...b,(b[0]-a[0])*asp/dt*.3*g,(b[1]-a[1])/dt*.3*g,c,dt*11*g,.0028*(1+V*2.5))}}
    if(pt&&pt.n){const dx=(pt.x-pt.px)*asp,dy=pt.y-pt.py,l=Math.hypot(dx,dy);if(l>1e-4){const c=mood.c[Math.floor(ci)%mood.c.length];ci+=l*.9;const s=Math.min(1,2.2/(l/dt));splat(pt.px,pt.py,pt.x,pt.y,dx/dt*.5*s,dy/dt*.5*s,c,Math.min(.5,l*9),.0011+Math.min(.0016,l*.03))}pt.px=pt.x;pt.py=pt.y;pt.n=false}
    lvl+=(want-lvl)*Math.min(1,dt*(want>lvl?6:1.6));if(lvl>.004)wet=1.2;else wet-=dt;if(wet>0)pass('water',dye.b,{Q:dye.a,lvl,dry:want<lvl+.01?1-Math.exp(-dt*3.5):0,t:time,k:Math.min(1,dt*9),val:[.36*1.1,.74*1.1,.93*1.1,1.1],va2:[.05*1.3,.40*1.3,.80*1.3,1.3]}),dye.swap();
    pass('div',dv,{U:vel.a});pass('pres',prs.b,{P:prs.a,D:dv,k:.8});prs.swap();
    for(let i=0;i<iters;i++){pass('pres',prs.b,{P:prs.a,D:dv,k:1});prs.swap()}
    pass('grad',vel.b,{U:vel.a,P:prs.a});vel.swap();
    pass('adv',vel.b,{U:vel.a,Q:vel.a,dt,fade:Math.exp(-dt*(.75+V*2.6))});vel.swap();
    pass('adv',dye.b,{U:vel.a,Q:dye.a,dt,fade:Math.exp(-dt*fadeRate)},dye.b);dye.swap();
  }
  let fadeRate=.13;
  const show=()=>{pass('show',null,{D:dye.a},dye.a)};
  function loop(t){
    raf=0;if(dead)return;size();const ms=prev?t-prev:16.7;prev=t;step(Math.min(.033,Math.max(.008,ms/1000)));show();
    // A slow graphics chip gets a smaller liquid, not a slow page.
    if(ms<200){frames++;slow+=ms;if(frames===50){if(slow/50>23&&q>.2){q*=.5;iters=Math.max(10,iters-6);W=0}frames=slow=0}}
    awake-=ms/1000;if(scrollY!==lastY||wet>0||want)awake=Math.max(awake,1.5);
    if((awake>0||pour>0)&&!document.hidden)raf=requestAnimationFrame(loop);else prev=0;
  }
  function wake(s=5){awake=Math.max(awake,s);if(!raf&&!dead&&!still)raf=requestAnimationFrame(loop)}
  let still=true;size();
  canvas.addEventListener('webglcontextlost',()=>{dead=true;canvas.remove()});
  return{
    start(){still=false;wake(6);addEventListener('resize',()=>wake(1));document.addEventListener('visibilitychange',()=>wake(1));
      addEventListener('pointermove',e=>{const x=e.clientX/W,y=1-e.clientY/Hh;if(!pt||e.pointerType!=='mouse'&&!e.isPrimary)pt={px:x,py:y};pt.x=x;pt.y=y;pt.n=true;wake(5)},{passive:true});
      addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')pt=null},{passive:true});
      (function peek(){if(!raf&&scrollY!==lastY)wake(3);requestAnimationFrame(peek)})();
    },
    wake,mood(cols,v=.16,sec=3){mood={c:cols.map(lin),v,k:Math.random()*6,t:time};thick=null;pour=sec;fadeRate=1.3;clearTimeout(ft);ft=setTimeout(()=>fadeRate=.13,1100);wake(sec+4)},
    thick(v){thick=v;pour=Math.max(pour,1.6);wake(6)},water(l){want=l;wake(4)},
    burst(x,y,n=7){for(let i=0;i<n;i++){const a=i/n*6.28+.4,c=mood.c[i%mood.c.length],X=x/W,Y=1-y/Hh;splat(X,Y,X+Math.cos(a)*.02/asp,Y+Math.sin(a)*.02,Math.cos(a)*1.1,Math.sin(a)*1.1,c,.35,.0012)}wake(5)},
    advance(sec){size();for(let i=0;i<sec*60;i++)step(1/60);show()},get state(){return{q,awake,pour,lvl,on:!!raf}}
  };
}
