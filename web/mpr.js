'use strict';
// CT is stored from feet to head. Screen right = patient left (axial/coronal).
const D=[0,1,2], stride=[1,512,512*512], idx=([x,y,z])=>x+512*y+262144*z;
const planes=[[0,1,2,'横断面','R','L','A','P'],[0,2,1,'冠状面','R','L','S','I'],[1,2,0,'矢状面','A','P','S','I']];
const WL=[[1500,-600],[360,50],[1800,450]], bar=$('#position');
const voxels=new Set(ns.flatMap(n=>n.mask)), rasters=[], panels=[];
let zoomCT=false;
function ml(p){return p===0?dim[2]-S.pos[2]:S.pos[planes[p][2]]+1}
function moveLayer(num,p=S.plane){
 const axis=planes[p][2];S.pos[axis]=clamp(p===0?dim[2]-num:num-1,0,dim[axis]-1);moved()
}
function moved(){
 if(S.tool&&S.tool!=='slice')setTool('');
 S.free=true;updateMPR()
}
function drawSlice(p){
 const [x,y,z]=planes[p], W=dim[x],H=dim[y], raster=rasters[p], [w,l]=WL[$('#window').selectedIndex];
 const key=[S.pos[z],w].join('-');
 if(key===raster.key)return;
 const ctx=raster.getContext('2d'),im=ctx.createImageData(W,H),pix=im.data;
 let k=0;
 for(let j=0;j<H;j++){
  let ptr=S.pos[z]*stride[z]+(y===2?H-1-j:j)*stride[y];
  for(let i=0;i<W;i++,ptr+=stride[x]){
   const c=(ct[ptr]-l)/w*255+127.5;
   pix[k++]=c;pix[k++]=c;pix[k++]=c;pix[k++]=255
  }
 }
 ctx.putImageData(im,0,0);raster.key=key
}
function paint(p){
 const panel=panels[p],can=panel.querySelector('canvas'),ctx=can.getContext('2d'),[x,y,z,title,L,R,A,P]=planes[p];
 const d=Math.min(2,Math.max(1.5,devicePixelRatio)),w=can.clientWidth,h=can.clientHeight;
 can.width=Math.round(w*d);can.height=Math.round(h*d);ctx.scale(d,d);
 const W=dim[x],H=dim[y],r=rasters[p],cx=S.pos[x]+.5,cy=(y===2?H-1-S.pos[y]:S.pos[y])+.5;
 const zoom=zoomCT&&p===S.plane, factor=Math.min(w/(W*sp[x]),h/(H*sp[y]))*(zoom?2.45:1);
 const sx=sp[x]*factor,sy=sp[y]*factor;
 const ox=zoom?clamp(w/2-cx*sx,w-W*sx,0):(w-W*sx)/2,oy=zoom?clamp(h/2-cy*sy,h-H*sy,0):(h-H*sy)/2;
 panel.map=[ox,oy,sx,sy];ctx.drawImage(r,ox,oy,W*sx,H*sy);
 panel.querySelector('.number').textContent=ml(p)+(S.plane===p?' / '+dim[z]:'');
 if(S.overlay){
  const px=ox+cx*sx,py=oy+cy*sy;
  ctx.lineWidth=.85;ctx.strokeStyle='#62e5d7ca';ctx.beginPath();
  const gap=S.plane===p?13:7;
  ctx.moveTo(0,py);ctx.lineTo(px-gap,py);ctx.moveTo(px+gap,py);ctx.lineTo(w,py);
  ctx.moveTo(px,0);ctx.lineTo(px,py-gap);ctx.moveTo(px,py+gap);ctx.lineTo(px,h);ctx.stroke();
  ctx.beginPath();
  for(const n of ns){
   for(const a of n.mask){
    const xyz=[a%512,Math.floor(a/512)%512,Math.floor(a/262144)];
    if(xyz[z]!==S.pos[z])continue;
    const u=ox+xyz[x]*sx,v=oy+(y===2?H-1-xyz[y]:xyz[y])*sy,hd=y===2?-stride[y]:stride[y];
    if(!voxels.has(a-stride[x])){ctx.moveTo(u,v);ctx.lineTo(u,v+sy)}
    if(!voxels.has(a+stride[x])){ctx.moveTo(u+sx,v);ctx.lineTo(u+sx,v+sy)}
    if(!voxels.has(a-hd)){ctx.moveTo(u,v);ctx.lineTo(u+sx,v)}
    if(!voxels.has(a+hd)){ctx.moveTo(u,v+sy);ctx.lineTo(u+sx,v+sy)}
   }
  }
  ctx.strokeStyle='#ffae57';ctx.lineWidth=1.35;ctx.stroke();
  if(!S.free&&S.plane===p){
   ctx.strokeStyle='#ffbf79';ctx.lineWidth=1.2;ctx.beginPath();
   ctx.arc(px,py,Math.max(10,ns[S.sel].diameter*factor*.65+4),0,2*Math.PI);ctx.stroke()
  }
 }
 ctx.fillStyle='#b9ccdb';ctx.font='11px Consolas';ctx.textAlign='center';ctx.shadowColor='#000';ctx.shadowBlur=3;
 ctx.fillText(L,10,h/2+4);ctx.fillText(R,w-10,h/2+4);
 if(p===S.plane){
  ctx.fillText(A,w/2,15);ctx.fillText(P,w/2,h-7);
  const mm=zoom?20:50,xx=mm*factor;ctx.beginPath();ctx.moveTo(12,h-14);ctx.lineTo(12,h-10);ctx.lineTo(12+xx,h-10);ctx.lineTo(12+xx,h-14);
  ctx.lineWidth=1;ctx.strokeStyle='#d2dfeb';ctx.stroke();ctx.fillText(mm+' mm',12+xx/2,h-18)
 }
}
function crop(){
 const n=ns[S.sel],[x,y,z]=n.voxel;
 const c=$('#crop'),g=c.getContext('2d'),im=g.createImageData(52,52);
 for(let j=0;j<52;j++)for(let i=0;i<52;i++){
  const t=(i+52*j)*4,v=(ct[idx([x-26+i,y-26+j,z])]+1350)*.17;
  im.data[t]=im.data[t+1]=im.data[t+2]=v;im.data[t+3]=255
 }
 const tmp=el('canvas');tmp.width=tmp.height=52;tmp.getContext('2d').putImageData(im,0,0);
 g.drawImage(tmp,0,0,220,220);g.lineWidth=3;g.strokeStyle='#ffbb6d';
 const rad=n.diameter*110/(52*sp[0])+14;
 for(let k=0;k<4;k++){g.beginPath();g.arc(112,112,rad,k*Math.PI/2+.34,k*Math.PI/2+1.23);g.stroke()}
 $('#description').innerHTML='<b><em>'+n.id+'</em>'+n.lobe+'</b><br>等效直径<strong>'+n.diameter.toFixed(1)+' mm</strong><br>标注体积<strong>'+n.volume.toFixed(1)+' mm³</strong>'
}
function updateMPR(){
 panels.forEach((v,p)=>{v.classList.toggle('primaryView',p===S.plane);v.style.order=p===S.plane?-1:p;drawSlice(p)});
 panels.forEach((v,p)=>paint(p));
 const [w,l]=WL[$('#window').selectedIndex];
 $('#wl').textContent='W '+w+'  /  L '+l;
 const hu=ct[idx(S.pos)];$('#hu').textContent=hu<-2000?'视野外':hu+' HU';
 const mx=dim[planes[S.plane][2]],num=ml(S.plane);
 bar.max=mx;bar.value=num;percent(bar);$('#prev').disabled=num===1;$('#next').disabled=num===mx;
 if(S.tool==='slice'){
  const c=$('#context').children;
  c[0].textContent=planes[S.plane][3];c[1].min=1;c[1].max=mx;c[1].value=num;percent(c[1]);c[2].textContent=num+' / '+mx
 }
 crop();change()
}
planes.forEach(([x,y,z,title],p)=>{
 const r=el('canvas');r.width=dim[x];r.height=dim[y];rasters.push(r);
 const v=el('div','plane',$('#planes'));panels.push(v);
 v.innerHTML='<canvas></canvas><span class="tag">'+title+'</span><span class="number"></span>';
 v.title='单击定位 · 滚轮换层 · 点击小图切换主视图 · 双击主图放大';
 let drag=false;
 const point=e=>{
  const bounds=v.firstChild.getBoundingClientRect(),[ox,oy,sx,sy]=v.map;
  const i=Math.floor((e.clientX-bounds.left-ox)/sx),j=Math.floor((e.clientY-bounds.top-oy)/sy);
  if(i>=0&&i<dim[x]&&j>=0&&j<dim[y]){
   S.pos[x]=i;S.pos[y]=y===2?dim[y]-1-j:j;moved()
  }
 };
 v.onpointerdown=e=>{
  if(S.plane!==p){S.plane=p;S.clip=false;zoomCT=false;if(S.tool==='slice')faceSlice();updateMPR();return}
  v.setPointerCapture(e.pointerId);drag=true;point(e)
 };
 v.onpointermove=e=>{if(drag)point(e)};
 v.onlostpointercapture=()=>drag=false;
 v.ondblclick=()=>{zoomCT=!zoomCT;updateMPR()};
 v.onwheel=e=>{e.preventDefault();moveLayer(ml(p)+Math.sign(e.deltaY),p)}
});
$('#overlay').onclick=()=>{$('#overlay').classList.toggle('on',S.overlay=!S.overlay);updateMPR()};
$('#window').onchange=updateMPR;bar.oninput=()=>moveLayer(+bar.value);
$('#crop').onclick=()=>select(S.sel);
$('#prev').onclick=()=>moveLayer(ml(S.plane)-1);$('#next').onclick=()=>moveLayer(ml(S.plane)+1);

