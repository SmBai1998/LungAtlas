'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)), el=(tag,cls,parent)=>{const a=document.createElement(tag);a.className=cls||'';if(parent)parent.append(a);return a};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const paths={
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .6-1 2M12 17v.2',
 film:'M3 4h18v16H3zM3 9h18M9 4 6 9m9-5-3 5m8-5-3 5m-7 3 5 2.5-5 2.5z',
 file:'M14 2H5v20h14V7l-5-5v5h5M8 12h8m-8 4h6',
 stack:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
 anatomy:'M5 8a9 9 0 1 0 14 0C18 6 12 2 12 2S6 6 5 8ZM8 12q-1 4 4 5',
 stars:'m10 3 2 7 6 2-6 2-2 7-2-7-6-2 6-2zM19 2v6m-3-3h6m-2 11v4m-2-2h4',
 rotate:'M4 13a9 5 0 1 1 5 4l-3-1m0 0 3-3m-3 3 1 4M12 3v18',
 reset:'M4 6v5h5M4 11a8 8 0 1 1 1.5 6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 play:'M6 4v16l14-8z',pause:'M7 5v14m9-14v14',
 cut:'M5 8V5l7-3 7 3v3M5 16v3l7 3 7-3v-3M2 12l10-4 10 4-10 4z',
 split:'M9 4 3 7v10l6 3V4zm6 0 6 3v10l-6 3V4z',
 pin:'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0zM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4',
 cross:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6',
 left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',x:'M5 5l14 14m0-14L5 19',
 eye:'M2 12Q12-4 22 12 12 28 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 hide:'M3 3l18 18M9 5q7-2 13 7l-3 4M5 8l-3 4q6 9 14 6'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
$$('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i)));
const dim=META.dims, sp=META.spacing, ns=META.nodules, half=dim.map(d=>(d-1)/2);
const groups=[
 ['肺叶','#75c9ee',{lung_RU:'右肺上叶',lung_RM:'右肺中叶',lung_RL:'右肺下叶',lung_LU:'左肺上叶',lung_LL:'左肺下叶'}],
 ['肺血管','#50dacb',{artery:'肺动脉',vein:'肺静脉'}],
 ['气道','#e5ecee',{airway:'气管与支气管'}],
 ['心脏血管','#ee929a',{heart:'心脏',aorta:'主动脉',branches:'弓上分支',svc:'上腔静脉',ivc:'下腔静脉',veins:'头臂静脉'}],
 ['骨骼','#aec1d6',{ribs:'肋骨',cartilage:'肋软骨',sternum:'胸骨',spine:'脊柱',clavicle:'锁骨',scapula:'肩胛骨',humerus:'肱骨'}],
 ['其他器官','#ceabe6',{thyroid:'甲状腺',esophagus:'食管',liver:'肝脏',spleen:'脾脏',stomach:'胃',kidney_L:'左肾',kidney_R:'右肾',pancreas:'胰腺'}],
 ['结节','#ffb373',Object.fromEntries(ns.map(n=>[n.id.toLowerCase(),n.id+' '+n.lobe]))]
];
const parts={}, controls=[], ct=new Int16Array(dim[0]*dim[1]*dim[2]);
const S={mode:0,sel:0,pos:[...ns[0].voxel],plane:0,spin:false,labels:true,overlay:true,tool:'',solo:null,split:.55,clip:false,dirty:true,free:false};
const change=()=>S.dirty=true;
function percent(i){i.style.setProperty('--pct',(i.value-i.min)/(i.max-i.min)*100+'%')}
function sync(){
 for(const {row,ids,input,key,toggle} of controls){
  const value=Math.round(ids.reduce((v,id)=>v+parts[id].opacity,0)/ids.length);
  input.value=value;input.title=value+'%';percent(input);
  row.firstChild.classList.toggle('on',S.solo===key);
  toggle.innerHTML=icon(value?'eye':'hide');toggle.title=value?'隐藏':'显示';
  toggle.style.opacity=value?1:.5;
 }
 $('#clearSolo').disabled=!S.solo;change()
}
function solo(key){
 S.solo=S.solo===key?null:key;setTool('');sync();home()
}
function control(parent,key,name,color,ids){
 const row=el('div','grow',parent);
 row.style.setProperty('--c',color);
 row.innerHTML='<button class="name" title="单独查看"><i class="swatch"></i>'+name+'</button><input type="range" min="0" max="100" aria-label="'+name+'不透明度"><button></button>';
 const [b,input,toggle]=row.children;
 b.onclick=()=>solo(key);
 input.oninput=()=>{S.solo=null;ids.forEach(id=>parts[id].opacity=+input.value);sync()};
 toggle.onclick=()=>{const v=+input.value;S.solo=null;ids.forEach(id=>{const p=parts[id];if(v){p.saved=p.opacity;p.opacity=0}else p.opacity=p.saved||85});sync()};
 controls.push({row,ids,input,key,toggle})
}
groups.forEach(([name,color,names],g)=>{
 const ids=Object.keys(names);el('h3','',$('#parts')).textContent=name+(g===5?' · 仅扫描范围':'');
 for(const id of ids){parts[id]={id,g,name:names[id],opacity:0};control($('#parts'),id,names[id],color,[id])}
 control($('#groups'),g+1,name,color,ids)
});
function setMode(m){
 S.mode=m;S.solo=null;
 const vals=[[28,96,98,31,8,0,100],[95,100,100,97,0,0,100],[49,77,73,14,0,0,100]][m];
 for(const p of Object.values(parts))p.opacity=vals[p.g];
 $$('#modes button').forEach((b,i)=>b.classList.toggle('on',i===m));sync()
}
$$('#modes button').forEach((b,i)=>b.onclick=()=>setMode(i));
ns.forEach((n,i)=>{
 const b=el('button','node',$('#nodules'));
 b.innerHTML='<i>'+n.id+'</i>'+n.lobe+'<strong class="right">'+n.diameter.toFixed(1)+'</strong><small>mm</small>';b.title='定位到第 '+n.instance+' 层 · 肺叶为自动估计'+(i===1?'，此处位于分割边缘，需复核':'');
 const pin=el('button','',$('#pins'));
 pin.title=n.lobe+' · '+n.diameter+' mm';pin.textContent=n.id;
 pin.onclick=b.onclick=()=>select(i)
});
function select(i){
 S.free=false;S.sel=i;S.pos=[...ns[i].voxel];S.solo=null;parts[ns[i].id.toLowerCase()].opacity=100;
 if(S.tool!=='slice')setTool('');
 $('#details').hidden=true;
 $$('.node').forEach((b,j)=>b.classList.toggle('active',i===j));
 $$('#pins button').forEach((b,j)=>{b.classList.toggle('active',i===j);b.textContent=ns[j].id+(i===j?'   '+ns[j].diameter+' mm':'')});
 sync();updateMPR();change()
}
$('#more').onclick=()=>$('#details').hidden=false;
$('#clearSolo').onclick=()=>solo(null);
$('#closeDetails').onclick=()=>$('#details').hidden=true;
$('#showAll').onclick=$('#all').onclick=()=>{
 if(!S.solo&&Object.values(parts).every(p=>p.opacity>0)){setMode(S.mode);return}
 S.solo=null;for(const p of Object.values(parts))p.opacity=[34,100,100,74,25,77,100][p.g];sync();home()
};
function setTool(t){
 S.tool=t;S.clip=false;
 const c=$('#context');c.hidden=!t;c.innerHTML='';
 for(const k of ['breath','slice','explode'])$('#'+k).classList.toggle('on',t===k);
 $('#breath').innerHTML=icon(t==='breath'?'pause':'play')+(t==='breath'?'停止呼吸':'呼吸演示');
 if(t==='slice'){
  faceSlice();
  c.innerHTML='<span>切面</span><input type="range" aria-label="移动三维切面"><span></span><button>剖开</button>';
  c.children[1].oninput=e=>moveLayer(+e.target.value);
  c.lastChild.onclick=()=>{S.clip=!S.clip;c.lastChild.classList.toggle('on',S.clip);change()};
  updateMPR()
 }
 if(t==='explode'){
  c.innerHTML='拆解距离<input type="range" min="0" max="100" aria-label="拆解距离"><span>示意位置</span>';
  let input=c.querySelector('input');input.value=S.split*100;percent(input);
  input.oninput=()=>{S.split=input.value/100;percent(input);change()}
 }
 if(t==='breath')c.textContent='呼吸形变示意 · CT 为静态采集';
 change()
}
for(const t of ['breath','slice','explode'])$('#'+t).onclick=()=>{if(S.tool!==t&&t==='explode'){S.solo=null;sync()}setTool(S.tool===t?'':t)};
$('#spin').onclick=()=>{$('#spin').classList.toggle('on',S.spin=!S.spin);change()};
$('#home').onclick=()=>{setTool('');S.solo=null;setMode(S.mode);home();select(S.sel)};
$('#full').onclick=()=>{$('#stage').classList.toggle('big');change()};
$('#labels').onclick=()=>{$('#labels').classList.toggle('on',S.labels=!S.labels);change()};
const dialog=$('#modal');
function info(title,html,video=false){
 dialog.classList.toggle('video',video);dialog.querySelector('h2').textContent=title;dialog.querySelector('article').innerHTML=html;dialog.showModal()
}
$('#close').onclick=()=>dialog.close();dialog.onclose=()=>dialog.querySelector('article').innerHTML='';
$('#guide').onclick=()=>info('操作指南','<h3>从一处结节开始</h3><p>选中左侧条目或三维编号，右侧三幅 CT 会同步定位。橙色细线是投票轮廓，圆环仅引导视线。右下角始终显示所选结节的中心切面，点击可返回。</p><h3>查看断面</h3><p>在任一 CT 中单击或拖动十字线，滚轮逐层浏览。点击小图可将其移到主图。双击主图可在局部放大与全图间切换。三维视图中单击可定位到可见结构表面。</p><p>打开“切面联动”后，拖动三维切面边缘的亮点或滑杆。用“剖开”隐藏切面一侧。切片取自静态 CT，浏览切片会退出呼吸或拆解演示。</p><h3>观察结构</h3><p>拖动三维模型可旋转，滚轮缩放，右键平移。点击图层名可单独显示。用“分部查看”调节每个结构，切换材质可恢复该预设。Esc 可退出演示。</p>');
$('#about').onclick=()=>info('数据与测量说明','<h3>这五处如何选出</h3><p>本例展示四位阅片者均有轮廓标注的五组结节。逐层取至少三位共同圈入的体素，排除勾画边界像素。其他少数阅片者标记未列出，不能据此排除其他异常。</p><p>体积 = 体素数 × 0.683594² × 1.25 mm³。等效直径 = ∛(6V/π)，指与标注体积相同的球的直径，并非轴位长径。肺叶按邻近分割区估计。标注不说明良恶性。</p><h3>三维与切片</h3><p>原始 CT 按 DICOM 位置重排，横断面使用原图序号，自头向足递增。冠状面自前至后，矢状面自右至左。HU 为十字中心的原始换算值。切面亮线、颜色和亮度不代表病灶活性。三维定位取静态模型，网格有平滑误差。</p><p>使用 TotalSegmentator 权重在本机自动分割，器官边缘可能有误，部分器官仅在扫描范围内可见。呼吸与拆解仅供演示。</p><h3>公开来源</h3><p>Armato III et al. (2015). <a href="https://doi.org/10.7937/K9/TCIA.2015.LO9QL9SX" target="_blank">Data From LIDC-IDRI</a> · TCIA · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank">CC BY 3.0</a>。本作品进行了分割、测量、重建与着色。<a href="../SOURCES.md" target="_blank">完整署名</a></p>');
$('#movie').onclick=()=>info('胸部 CT · 双肺多发结节','<video controls autoplay muted playsinline src="../studio/LungAtlas.mp4"></video><p>Blender 渲染 · 呼吸为静态 CT 的形变示意</p>',true);
$('#report').onclick=()=>window.open('../report/report.pdf','_blank');
document.addEventListener('keydown',e=>{
 if(dialog.open)return;
 if(e.key==='Escape'){
  if(!$('#details').hidden)$('#details').hidden=true;
  else if(S.tool)setTool('');
  else $('#stage').classList.remove('big')
 }
 if(e.target.tagName!=='INPUT'&&e.target.tagName!=='SELECT'){
  if(e.key==='ArrowRight')$('#next').click();
  if(e.key==='ArrowLeft')$('#prev').click()
 }
});

