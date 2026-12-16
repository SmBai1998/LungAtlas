'use strict';
const T=THREE,V=(...a)=>new T.Vector3(...a),XYZ=p=>V(...p.map((val,i)=>(val-half[i])*sp[i]));
const scene=new T.Scene(),camera=new T.OrthographicCamera(-200,200,200,-200,.1,3000),canvas=$('#gl');
let engine, w=0,h=0,scale=1,yaw=-.095,pitch=.035,zoom=1,pan=V(),target=V(0,-16,3),ready=false,seq=16482;
const rng=()=>((seq=(1664525*seq+1013904223)>>>0)/4294967296);
const uniforms={time:{value:0},style:{value:0},cut:{value:new T.Vector4()},pointSize:{value:2},breath:{value:0}};
const palette=[
 ['659fd7','c3eaff','b35b61'],['3d91c8','9eedff','c73347'],['bfdde9','f0ffff','eed6b4'],
 ['8c5775','ffbdc7','af344a'],['83a5bf','d5e7ff','dfcfb8'],['735d86','c7addf','ac6964'],['ff8929','ffdb8d','f78025']
];
function rgb(s){return V(...[0,2,4].map(i=>parseInt(s.substr(i,2),16)/255))}
const vs=`
uniform float breath, pulmonary, pointSize;
varying vec3 N, P, O;
varying float seed;
void main(){
 vec3 p=position;
 float a=breath*pulmonary;
 float q=clamp((155.-p.z)/270.,0.,1.);
 p+=a*vec3(p.x*.026,(p.y-5.)*.044,-q*q*13.);
 vec4 world=modelMatrix*vec4(p,1.);
 P=world.xyz; O=position;
 N=normalMatrix*normal;
 gl_Position=projectionMatrix*viewMatrix*world;
 seed=fract(sin(dot(position,vec3(.513,1.51,.713)))*1531.4);
 gl_PointSize=pointSize*(.56+.9*seed);
}`;
const fs=`
varying vec3 P,N,O;
varying float seed;
uniform vec3 base,rim,warm;
uniform vec4 cut;
uniform float time,style,part,alpha,solo;
float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
 vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),u.x),u.y),u.z);
}
void main(){
 if(dot(cut,vec4(P,1.))>.01)discard;
 vec3 n=normalize(N);
 float f=pow(1.-abs(n.z),2.3);
 vec3 key=normalize(vec3(-.6,.8,.58)),fill=normalize(vec3(.8,.3,.2));
 float lam=max(0.,dot(n,key)),side=max(0.,dot(n,fill)),s=pow(max(0.,dot(n,normalize(key+vec3(0,0,1)))),48.);
 float depth=clamp(.9+(P.z-P.y)*.001,.64,1.16);
 vec3 col=base*(.4+.74*lam+.26*side)+rim*(.12+f*.7+s*.46);
 float opacity=alpha;
 if(part==0.||part==4.){
  col=base*(.3+.54*lam+side*.32)+rim*(.07+f*.98+s*.24);
  opacity*=.41+1.85*f+.3*lam;
 }
 if(style==1.||solo==1.){
  if(style==1.){
   vec3 tint=warm;
   if(part==0.||part==3.||part==5.){
    float m=noise(O*.09)+.57*noise(O*.73)+.25*noise(O*2.7);
    tint*=.55+.33*m;
    tint+=vec3(.095,.06,.053)*smoothstep(.7,1.35,m);
    s*=.34+.87*noise(O*.91);
   }
   col=tint*(.51+.7*lam+.33*side)+vec3(.23,.105,.08)*pow(1.-lam,3.)+vec3(1,.87,.82)*(.36*f+.45*s);
  }
  opacity=alpha;
 }
 if(part==6.){col=vec3(1.,.43,.09)+vec3(.35,.47,.32)*(lam+.5*f+.5*s);depth=1.;}
 if(style==2.&&part!=6.){
  col=mix(base,vec3(.13,.74,.98),.5)+vec3(.51,1.,1.)*f;
  opacity=alpha*(.028+f*.49);
 }
 gl_FragColor=vec4(col*depth,clamp(opacity,0.,1.));
}`;
const particle=`
varying vec3 P,N;
varying float seed;
uniform float time,alpha,part;
uniform vec4 cut;
void main(){
 if(dot(cut,vec4(P,1.))>.01)discard;
 float d=length(gl_PointCoord-.5)*2.;
 if(d>1.) discard;
 float f=1.-abs(normalize(N).z);
 float dz=P.z-121.*sin(time*.63);
 float pass=exp(-dz*dz*.0038);
 float light=alpha*(part==0.?.61:.24)*(.12+.37*seed+.55*f+pass*.97)*(.89+.11*sin(4.*time+seed*37.));
 vec3 base=mix(vec3(.08,.47,.94),vec3(.12,.95,1.),seed);
 if(part==1.||part==2.)base=vec3(.23,.79,.98);
 if(part==4.)base*=.45;
 gl_FragColor=vec4(base+pass*.25,(1.-d*d)*light);
}`;
function geometry(raw){
 let off=0;
 for(const [id,[nv,nf]] of Object.entries(META.meshes)){
  const p=parts[id],g=new T.BufferGeometry(),v=Float32Array.from(new Int16Array(raw,off,3*nv),v=>v/128);
  off+=nv*6;
  const bytes=nv>65535?4:2;
  const f=new (bytes===4?Uint32Array:Uint16Array)(raw.slice(off,off+nf*3*bytes));off+=nf*3*bytes;
  g.setAttribute('position',new T.BufferAttribute(v,3));g.setIndex(new T.BufferAttribute(f,1));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  const colors=palette[p.g].slice();
  if(id==='vein'){colors[0]='379a9d';colors[1]='87f9ef';colors[2]='5c699c'}
  if(['svc','ivc','veins'].includes(id)){colors[0]='5b84b2';colors[2]='666897'}
  if(id==='liver')colors[2]='8e4745';
  if(id==='heart')colors[0]='a85865';
  p.u={...uniforms,base:{value:rgb(colors[0])},rim:{value:rgb(colors[1])},warm:{value:rgb(colors[2])},part:{value:p.g},alpha:{value:1},solo:{value:0},pulmonary:{value:[0,1,6].includes(p.g)?1:p.g===2?.8:0}};
  const mat=new T.ShaderMaterial({uniforms:p.u,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false});
  const mesh=p.mesh=new T.Mesh(g,mat);
  mesh.renderOrder=[4,1,2,3,5,0,7][p.g];scene.add(mesh);
  if(p.g!==6){
   let cloud=g;
   if(p.g===0){
    // Jittered barycentric surface samples keep the cloud attached to each lobe.
    let points=[],normals=[],n=g.attributes.normal.array;
    for(let i=0;i<f.length;i+=3){
     const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;
     const r=Math.sqrt(rng()),u=1-r,t=rng()*r,l=r-t;
     for(let j=0;j<3;j++){
      const norm=n[a+j]*u+n[b+j]*t+n[c+j]*l;
      points.push(v[a+j]*u+v[b+j]*t+v[c+j]*l+norm*(rng()-.5)*(i%12?.8:10));
      normals.push(norm)
     }
    }
    cloud=new T.BufferGeometry();
    cloud.setAttribute('position',new T.Float32BufferAttribute(points,3));
    cloud.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   }
   // A point cloud should emit once per vertex, rather than once per adjacent face.
   if(cloud===g){cloud=new T.BufferGeometry();cloud.setAttribute('position',g.attributes.position);cloud.setAttribute('normal',g.attributes.normal)}
   p.cloud=new T.Points(cloud,new T.ShaderMaterial({uniforms:p.u,vertexShader:vs,fragmentShader:particle,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
   p.cloud.renderOrder=6;scene.add(p.cloud)
  }
 }
 if(off!==raw.byteLength)throw Error('模型文件不完整');
}
function sprite(color,size){
 const c=el('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
 gr.addColorStop(0,'white');gr.addColorStop(.15,'#ffffffaa');gr.addColorStop(.42,'#ffffff38');gr.addColorStop(1,'#ffffff00');
 g.fillStyle=gr;g.fillRect(0,0,128,128);
 const obj=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),color,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}));
 obj.scale.set(size,size,1);obj.renderOrder=9;scene.add(obj);return obj
}
const glows=ns.map(n=>sprite(0xff7629,n.diameter*3.2));
const plane=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.64}));plane.renderOrder=8;scene.add(plane);
const textures=rasters.map(r=>{const tex=new T.CanvasTexture(r);tex.colorSpace=T.SRGBColorSpace;return tex});
const edges=new T.LineSegments(new T.EdgesGeometry(plane.geometry),new T.LineBasicMaterial({color:0x65fff2,transparent:true,opacity:.85,depthTest:false}));
edges.renderOrder=9;plane.add(edges);
const ring=new T.Mesh(new T.RingGeometry(3,3.8,48),new T.MeshBasicMaterial({color:0x55ffdb,depthTest:false,transparent:true,side:T.DoubleSide}));
ring.renderOrder=11;scene.add(ring);
const handle=el('button','knob',$('#viewport'));handle.hidden=true;handle.title='拖动切面';
const project=v=>{let a=v.clone().project(camera);return [(a.x+1)*w/2,(1-a.y)*h/2]};
function setSlice(){
 uniforms.cut.value.set(0,0,0,0);
 handle.hidden=!(plane.visible=S.tool==='slice');ring.visible=plane.visible||S.free&&S.tool==='';
 if(S.solo&&!plane.visible)ring.visible=false;
 ring.position.copy(XYZ(S.pos));ring.quaternion.copy(camera.quaternion);
 if(!plane.visible)return;
 const [x,y,z]=planes[S.plane],o=XYZ(S.pos),basis=D.map(k=>V().setComponent(k,1)),a=basis[x],b=basis[y].clone().multiplyScalar(y===2?1:-1);
 plane.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,V().crossVectors(a,b)));
 plane.position.copy(basis[z]).multiplyScalar(o.getComponent(z));
 plane.scale.set(dim[x]*sp[x],dim[y]*sp[y],1);
 plane.material.map=textures[S.plane];
 if(plane.material.map._key!==rasters[S.plane].key){
  plane.material.map.needsUpdate=true;plane.material.map._key=rasters[S.plane].key
 }
 plane.material.needsUpdate=true;
 if(S.clip){
  const k=camera.position.getComponent(z)>o.getComponent(z)?1:-1;
  uniforms.cut.value.setComponent(z,k);uniforms.cut.value.w=-k*o.getComponent(z)
 }
 plane.updateMatrixWorld();
 const spots=[[.5,0],[-.5,0],[0,.5],[0,-.5]].map(([i,j])=>project(plane.localToWorld(V(i,j,0))));
 const [X,Y]=spots.find(([i,j])=>i>20&&i<w-20&&j>70&&j<h-130)||spots[0];
 handle.style.left=clamp(X,16,w-16)+'px';handle.style.top=clamp(Y,67,h-128)+'px'
}
handle.onpointerdown=e=>{
 e.stopPropagation();handle.setPointerCapture(e.pointerId);
 const [x,y,z]=planes[S.plane],v=V().setComponent(z,1),[a,b]=project(v),[i,j]=project(V()),dx=a-i,dy=b-j,den=dx*dx+dy*dy,num=ml(S.plane);
 handle.onpointermove=t=>{
  const u=t.clientX-e.clientX,r=t.clientY-e.clientY;
  const delta=den<.16?r/2:((dx*u+dy*r)/den/sp[z])*(z===2?-1:1);
  moveLayer(num+Math.round(delta))
 };
 handle.onlostpointercapture=()=>handle.onpointermove=null
};
function visible(p){return S.solo?(S.solo===p.id||S.solo===p.g+1):p.opacity>0}
function home(){
 zoom=1;yaw=-.095;pitch=.035;pan.set(0,0,0);S.spin=false;$('#spin').classList.remove('on');change()
}
function faceSlice(){
 pitch=[.49,.14,.12][S.plane];yaw=[-.29,-.51,-.99][S.plane];
 pan.set(0,0,0);zoom=1;S.spin=false;$('#spin').classList.remove('on')
}
function offset(p){
 if(S.tool!=='explode')return V();
 let key=p.g===6?'lung_'+ns[+p.id.substring(1)-1].lung:p.id;
 const offsets={lung_LU:[79,-14,44],lung_LL:[80,30,-43],lung_RU:[-78,7,70],lung_RM:[-102,-70,-8],lung_RL:[-82,29,-67],heart:[5,-112,-38],airway:[0,4,73],aorta:[18,17,-20],artery:[0,-18,6],vein:[0,22,-9],sternum:[0,-170,0],cartilage:[0,-170,0]};
 return V(...(offsets[key]||(p.g===4?[0,126,0]:p.g===5?[0,0,-80]:[0,0,0]))).multiplyScalar(S.split)
}
function updateCamera(){
 let span=Math.max(372,405*h/w);
 target.set(0,-16,5);
 if(S.solo){
  const box=new T.Box3();
  for(const p of Object.values(parts))if(visible(p))box.union(p.mesh.geometry.boundingBox);
  box.getCenter(target);const size=box.getSize(V());span=Math.max(26,size.z*1.44,Math.max(size.x,size.y)*1.44*h/w)
 }
 if(S.tool==='explode')span*=1+.63*S.split;
 if(S.tool==='slice')span=Math.max(span,475,480*h/w);
 span/=zoom;scale=h/span;
 camera.left=-w/scale/2;camera.right=-camera.left;
 camera.top=span/2;camera.bottom=-camera.top;
 camera.up.set(0,0,1);
 target.add(pan);
 camera.position.set(Math.sin(yaw)*Math.cos(pitch),-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch)).multiplyScalar(900).add(target);
 camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 const mm=[.5,1,2,5,10,20,50,100].filter(i=>i*scale<96).pop()||.5;
 $('#scale div').style.width=(mm*scale)+'px';$('#scale').lastChild.textContent=mm+' mm';
 const dir=camera.position.clone().sub(target).normalize(),u=dir.toArray(),j=u.map(Math.abs).indexOf(Math.max(...u.map(Math.abs)));
 $('#direction').textContent=[['右侧','左侧'],['前','后'],['足侧','头侧']][j][+(u[j]>0)]+'视  ·  '+Math.round(zoom*100)+'%';
 const axis=$('#axes canvas'),ctx=axis.getContext('2d');ctx.clearRect(0,0,144,144);
 const points=[['L','#fa9878'],['P','#6bd7be'],['S','#82bdff']];
 ctx.font='600 19px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';
 points.forEach(([s,c],i)=>{
  let v=V().setComponent(i,1).applyQuaternion(camera.quaternion.clone().invert());
  if(Math.hypot(v.x,v.y)<.2&&i===1){v.x=-.44;v.y=-.44}
  ctx.beginPath();ctx.moveTo(72,72);ctx.lineTo(72+v.x*44,72-v.y*44);ctx.lineWidth=3;ctx.strokeStyle=c;ctx.stroke();ctx.fillStyle=c;ctx.fillText(s,72+v.x*60,72-v.y*60)
 })
}
function breathPos(v,amount){
 const q=clamp((155-v.z)/270,0,1);return V(v.x*(1+amount*.026),v.y+amount*(v.y-5)*.044,v.z-amount*q*q*13)
}
function mark(time,b){
 let svg='',placed=[[],[]];
 ns.forEach((n,j)=>{
  const p=parts[n.id.toLowerCase()],v=breathPos(V(...n.pos),b).add(p.mesh.position),[x,y]=project(v);
  const pin=$('#pins').children[j],hot=S.sel===j;
  const clipped=uniforms.cut.value.dot(new T.Vector4(v.x,v.y,v.z,1))>.01;
  const show=p.mesh.visible&&x>0&&y>0&&x<w&&y<h&&!clipped;
  glows[j].visible=show;glows[j].position.copy(v);glows[j].material.opacity=(hot?.82:.55)*(S.solo?0.25:1);
  pin.hidden=!S.labels||!show;
  if(pin.hidden)return;
  const right=x>w*.5, side=placed[+right],r=clamp(n.diameter*scale*.59+4,7,19),color=hot?'#ffbf74':'#ffb36b';
  let X=right?w-18-pin.offsetWidth:18,Y=clamp(y+(j%2?16:-19),84,h-117);
  for(let l=0;l<7&&side.some(t=>Math.abs(t-Y)<36);l++)Y=Y+38<h-95?Y+38:Y-76;
  side.push(Y);pin.style.left=X+'px';pin.style.top=Y+'px';
  const end=right?X:X+pin.offsetWidth,elbow=end+(right?-1:1)*Math.min(26,Math.abs(end-x)*.3),angle=Math.atan2(Y-y,elbow-x);
  svg+='<path d="M'+(x+Math.cos(angle)*r)+' '+(y+Math.sin(angle)*r)+' L'+elbow+' '+Y+' H'+end+'" fill="none" stroke="'+color+'" opacity="'+(hot?.92:.66)+'"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+color+'" stroke-width="'+(hot?1.6:1)+'" opacity=".92"/>';
  if(hot)svg+='<circle cx="'+x+'" cy="'+y+'" r="'+(r+4)+'" fill="none" stroke="#ffbc70" opacity=".4"/>'
 });
 $('#leaders').innerHTML=svg
}
let last=0;
function frame(ms){
 requestAnimationFrame(frame);
 const time=ms*.001,dt=Math.min(.05,time-last);last=time;
 if(!S.dirty&&!S.spin&&S.tool!=='breath'&&S.mode!==2)return;
 S.dirty=false;
 if(S.spin)yaw+=dt*.32;
 updateCamera();
 const b=S.tool==='breath'?.5-.5*Math.cos(time*1.42):0;
 uniforms.breath.value=b;uniforms.style.value=S.mode;uniforms.time.value=time;
 uniforms.pointSize.value=clamp(1.38*engine.getPixelRatio()*Math.sqrt(scale),1.3,6);
 for(const p of Object.values(parts)){
  const show=visible(p),a=S.solo?1:p.opacity/100;
  p.mesh.visible=show;p.mesh.position.copy(offset(p));p.u.alpha.value=a;p.u.solo.value=+!!S.solo;
  const mat=p.mesh.material;
  mat.depthWrite=(a>.89&&S.mode!==2&&(p.g!==0||S.mode===1))||p.g===6||!!S.solo&&S.mode!==2;
  mat.depthTest=p.g!==6;
  if(p.cloud){p.cloud.visible=S.mode===2&&show;p.cloud.position.copy(p.mesh.position)}
 }
 setSlice();mark(time,b);
 $('#all').textContent=(!S.solo&&Object.values(parts).every(p=>p.opacity>0))?'恢复默认图层':'显示全部结构';
 $('#notice').textContent=S.solo?'独显 · '+(typeof S.solo==='string'?parts[S.solo].name:groups[S.solo-1][0]):S.free&&S.tool===''?'已定位到自由选点':S.sel===1&&!S.free?'N02 邻近自动分割边缘，肺叶定位需复核':'';
 engine.render(scene,camera)
}
function resize(){
 if(!ready)return;
 w=canvas.clientWidth;h=canvas.clientHeight;
 engine.setPixelRatio(Math.min(2,devicePixelRatio));engine.setSize(w,h,false);
 updateMPR();change()
}
const ray=new T.Raycaster();
function pick(e){
 const bb=canvas.getBoundingClientRect(),x=e.clientX-bb.left,y=e.clientY-bb.top;
 if(S.tool==='explode'||S.tool==='breath'){setTool('');return}
 for(let i=0;i<ns.length;i++){
  const [u,v]=project(V(...ns[i].pos));
  if(glows[i].visible&&Math.hypot(x-u,y-v)<16){select(i);return}
 }
 ray.setFromCamera(new T.Vector2(x/w*2-1,1-y/h*2),camera);
 const candidates=Object.values(parts).filter(p=>p.mesh.visible&&(S.solo||p.opacity>=14)).map(p=>p.mesh);
 if(S.tool==='slice')candidates.unshift(plane);
 const hits=ray.intersectObjects(candidates,false).filter(({point:a})=>uniforms.cut.value.dot(new T.Vector4(a.x,a.y,a.z,1))<.1);
 const hit=hits.find(v=>v.object===plane)||hits[0];if(!hit)return;
 S.pos=hit.point.toArray().map((v,i)=>clamp(Math.round(v/sp[i]+half[i]),0,dim[i]-1));moved()
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);
 const a=yaw,b=pitch,o=pan.clone();let drag=false;
 canvas.onpointermove=t=>{
  const dx=t.clientX-e.clientX,dy=t.clientY-e.clientY;
  if(!drag&&Math.hypot(dx,dy)<3)return;drag=true;
  if(e.button===2||e.shiftKey)pan.copy(o).add(V(-dx/scale,dy/scale,0).applyQuaternion(camera.quaternion));
  else {yaw=a-dx*.008;pitch=clamp(b+dy*.008,-1.55,1.55)}
  change()
 };
 canvas.onpointerup=t=>{if(!drag&&e.button===0)pick(t)};
 canvas.onlostpointercapture=()=>{canvas.onpointermove=canvas.onpointerup=null}
};
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0011),.43,7);change()};
const queue=new Map();
function unpack(name,str){
 queue.get(name)(str)
}
async function read(name){
 const str=await new Promise((ok,fail)=>{
  queue.set(name,ok);const tag=el('script');tag.src='data/'+name+'.js';
  tag.onerror=()=>fail(Error('缺少文件 '+name+'.js'));tag.onload=()=>tag.remove();document.head.append(tag)
 });
 queue.delete(name);
 const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(str):Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function init(){
 try{
  engine=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  const data=await read('mesh');geometry(data);$('#load progress').value++;
  for(let k=0;k<9;k++){
   const raw=new Uint8Array(await read('ct'+k)),n=raw.length/2;
   let t=0;
   for(let j=0;j<n;j++){
    if((j&511)===0)t=0;t=(t+raw[j]+256*raw[n+j])&65535;ct[k*n+j]=t
   }
   $('#load progress').value++
  }
  ready=true;setMode(0);resize();select(0);
  new ResizeObserver(resize).observe($('#viewport'));new ResizeObserver(resize).observe($('#planes'));
  frame(0);$('#load').hidden=true
 }catch(e){console.error(e);$('#load h2').textContent='载入未完成';$('#load p').textContent='请使用支持 WebGL 2 的新版 Edge 或 Chrome，并保留 data 文件夹。'+e.message}
}
init();

