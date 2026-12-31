import {Scene,PerspectiveCamera,WebGLRenderer,BufferGeometry,BufferAttribute,BoxGeometry,Mesh,MeshStandardMaterial,HemisphereLight,DirectionalLight,Group,SRGBColorSpace,PlaneGeometry,ShadowMaterial,PCFShadowMap,CanvasTexture} from 'three';
// The real printable stand, converted from its STL, with the paper and the NFC card that slide into it.
// Millimetres. In the file X is width, Y is depth and Z is up. The face leans 18 degrees.
const C=[50,28.5,71.33],LEAN=Math.PI/10;
function face(){
  const c=document.createElement('canvas');c.width=752;c.height=1144;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,752,1144);x.fillStyle='#17203d';x.font='700 106px "Red Hat Display",sans-serif';
  x.fillText('Tap your',84,250);x.fillText('phone here',84,374);
  x.strokeStyle='#ff6a2b';x.lineWidth=26;x.lineCap='round';
  for(let i=0;i<4;i++){x.beginPath();x.arc(150,740,70+i*74,-.85,.85);x.stroke()}
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t;
}
export async function mountStand(canvas,{still=false,onReady}={}){
  const buf=await (await fetch('assets/models/nfc-stand.bin')).arrayBuffer();
  const [nv,ni]=new Uint32Array(buf,0,2),q=new Int16Array(buf,8,nv*3),pos=new Float32Array(nv*3);
  for(let i=0;i<q.length;i++)pos[i]=q[i]/200;
  let off=8+nv*6;off+=off%4;
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(pos,3));g.setIndex(new BufferAttribute(new Uint32Array(buf,off,ni),1));
  const flat=g.toNonIndexed();flat.computeVertexNormals();g.dispose();
  await document.fonts?.load('700 40px "Red Hat Display"').catch(()=>{});
  const r=new WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:still});
  r.outputColorSpace=SRGBColorSpace;r.shadowMap.enabled=true;r.shadowMap.type=PCFShadowMap;
  const s=new Scene(),cam=new PerspectiveCamera(28,1,10,3000);
  s.add(new HemisphereLight(0xffffff,0xb9c4dc,1.7));
  const sun=new DirectionalLight(0xffffff,2.7);sun.position.set(-150,260,190);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-190,right:190,top:230,bottom:-150,near:20,far:800});sun.shadow.radius=5;sun.shadow.bias=-.001;sun.shadow.normalBias=.8;s.add(sun);
  const spin=new Group(),up=new Group();up.rotation.x=-Math.PI/2;spin.add(up);s.add(spin);
  const add=(geo,mat)=>{const m=new Mesh(geo,mat);m.castShadow=m.receiveShadow=true;up.add(m);return m};
  add(flat,new MeshStandardMaterial({color:0xff6a2b,roughness:.6}));
  const white=new MeshStandardMaterial({color:0xffffff,roughness:.8}),ink=new MeshStandardMaterial({map:face(),roughness:.8});
  const paper=add(new BoxGeometry(94,143,.4),[white,white,white,white,ink,white]);
  const card=add(new BoxGeometry(85.6,54,.8),new MeshStandardMaterial({color:0x2f4fd8,roughness:.4}));
  for(const m of [paper,card])m.rotation.x=Math.PI/2-LEAN;
  // u runs up the face, n runs from the face to the back
  const put=(m,u,n)=>m.position.set(0,u*Math.sin(LEAN)+n*Math.cos(LEAN)-C[1],u*Math.cos(LEAN)-n*Math.sin(LEAN)-C[2]);
  if(!still){const f=new Mesh(new PlaneGeometry(1200,1200),new ShadowMaterial({color:0x17203d,opacity:.15}));f.rotation.x=-Math.PI/2;f.position.y=-C[2];f.receiveShadow=true;s.add(f)}
  let yaw=still?.5:.62,target=yaw,t=0,tt=0,raf=0,drag=null,vis=true,w=0,h=0;
  const kick=()=>{if(!raf)raf=requestAnimationFrame(draw)};
  function draw(){
    raf=0;yaw+=(target-yaw)*.12;t+=(tt-t)*.14;
    put(paper,77.5+46*t,1.7);put(card,77+152*t,3.5);
    const z=(400+250*t)*Math.max(1,.95/(w/h||1));cam.position.set(0,70+50*t,z);cam.lookAt(0,44*t,0);
    spin.rotation.y=yaw;r.render(s,cam);
    if(vis&&(Math.abs(target-yaw)>.001||Math.abs(tt-t)>.001))kick();
  }
  const size=()=>{w=canvas.clientWidth;h=canvas.clientHeight;if(!w)return;r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();kick()};
  new ResizeObserver(size).observe(canvas);size();
  canvas.addEventListener('pointerdown',e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(drag===null)return;target+=(e.clientX-drag)*.011;drag=e.clientX;kick()});
  for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,()=>drag=null);
  canvas.addEventListener('keydown',e=>{const d={ArrowLeft:-.35,ArrowRight:.35}[e.key];if(d){target+=d;kick();e.preventDefault()}});
  new IntersectionObserver(([e])=>{vis=e.isIntersecting;if(vis)kick()}).observe(canvas);
  onReady?.();
  return {open(v){tt=v;kick()}};
}
