'use strict';
const $=id=>document.getElementById(id), icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const storageKey='plank-by-plank-v1';
let save={parts:[],stock:[18,10,0,1,1,0],braces:[],coins:100,round:1,count:0};
try{
  const old=JSON.parse(localStorage.getItem(storageKey));
  if(old&&Array.isArray(old.parts)&&[5,6].includes(old.stock?.length)){save=old;if(save.stock.length===5)save.stock.push(0);}
}catch{}
const state={tool:1,drag:null,start:null,test:null,undo:[],scan:null,broken:-1,winAt:0};
const goods=[
  ...materials.slice(0,3).map((m,i)=>({...m,info:['Light wood for triangle supports.','Thick wood for a sturdy road.','Our strongest beam for heavy loads.'][i]})),
  {name:'Brace',title:'Steel Brace',price:10,info:'Doubles the strength of planks at one joint for one vehicle.'},
  {name:'X-Ray',title:'X-Ray Goggles',price:8,info:'Shows the most stressed planks for 8 seconds before a test.'},
  {...materials[5],info:'Twice the strength of steel for the heaviest loads.'}
];
function art(i){
  if(i===3||i===4)return icon(i===3?'braceIcon':'goggleIcon');
  const [hi,mid,lo,stroke]=materials[i].colors,b=i===0?5:10;
  return '<svg viewBox="0 0 64 38" aria-hidden="true"><g transform="translate(1 3) rotate(-12 32 17)" stroke="'+stroke+'" stroke-linejoin="round" stroke-width="1.65"><path fill="'+hi+'" d="M3 15 13 7H58L49 15Z"/><path fill="'+mid+'" d="M3 15h46v'+b+'H3Z"/><path fill="'+lo+'" d="M49 15l9-8v'+b+'l-9 8Z"/><path d="M11 18h10m4 0h5M20 11h15m3 0h5" opacity=".5"/>'+((i===2||i===5)?'<path d="M3 21h46l9-8" fill="none" stroke-width="3"/>':'')+'</g></svg>';
}
function stock(i){return save.stock[i]-(i===3?save.braces.length:save.parts.filter(p=>p.t===i).length)}
function storeSave(){
  // The third payout completes the round even if the page is closed mid-celebration.
  const data=save.count===3?{...save,round:save.round+1,count:0}:save;
  try{localStorage.setItem(storageKey,JSON.stringify(data))}catch{}
}
let selectedRound=save.round;
const roundNav=document.createElement('div');
roundNav.style.cssText='display:flex;align-items:center;justify-content:center;gap:8px';
roundNav.innerHTML='<button id="prevRound" aria-label="Previous round">‹</button><button id="liveRound">Latest</button><button id="nextRound" aria-label="Next round">›</button>';
$('mission').append(roundNav);
function chooseRound(n){if(state.test)return;selectedRound=Math.max(1,Math.min(save.round,n));resetTool();refresh()}
$('prevRound').onclick=()=>chooseRound(selectedRound-1);
$('nextRound').onclick=()=>chooseRound(selectedRound+1);
$('liveRound').onclick=()=>chooseRound(save.round);
let feedback=0;
function hint(msg,ms=0){
  clearTimeout(feedback);$('hint').innerHTML=msg;
  if(ms)feedback=setTimeout(tip,ms);
}
function tip(){
  if(state.test){hint('');return}
  if(state.tool===-1)hint('Tap or drag over planks to return them to your tray');
  else if(state.tool===3)hint('Tap a joint to attach or remove a Steel Brace');
  else if(state.scan)hint(icon('goggleIcon')+'Peak stress '+Math.round(state.scan.peak*100)+'% · Red shows the weakest spots');
  else if(state.start!==null)hint('Tap another dot to connect them');
  else if(state.broken>=0)hint('Reinforce the red plank with triangles or stronger beams');
  else if(!save.parts.length)hint(icon('handIcon')+'Drag between the gold bolts to build the road');
  else if(!roadComplete(save.parts))hint('Fill the gaps along the dashed line');
  else if(save.round===1)hint('Road connected! Tap Test Bridge');
  else hint('Build triangles under the road to carry more weight');
}
function refresh(){
  const v=state.test?.vehicle||vehicle(selectedRound),practice=state.test?.practice, replay=state.test?.replay||(!state.test&&selectedRound<save.round);
  roundNav.hidden=!!state.test;roundNav.style.display=state.test?'none':'flex';$('prevRound').disabled=selectedRound<=1;$('nextRound').disabled=$('liveRound').disabled=selectedRound>=save.round;
  $('stage').textContent=replay?'Practice · Round '+selectedRound:practice?'Bonus run':'Round '+save.round;
  $('target').textContent=(practice?'Car':v.name)+' · '+v.load+' t';
  $('cash').textContent=save.coins;
  $('progress').innerHTML=Array.from({length:practice||replay?1:3},(_,i)=>!practice&&!replay&&i<save.count?'<i class="filled"></i>':'<i></i>').join('');
  $('progress').setAttribute('aria-label',save.count+' of 3 vehicles across');
  for(let i=0;i<goods.length;i++){
    const b=$('tool'+i),qty=b.querySelector('.qty');
    b.classList.toggle('selected',state.tool===i);
    b.setAttribute('aria-pressed',state.tool===i);
    qty.textContent=stock(i);qty.classList.toggle('empty',!stock(i));
  }
  $('erase').classList.toggle('selected',state.tool===-1);
  $('clear').disabled=$('erase').disabled=!save.parts.length;
  $('undo').disabled=!state.undo.length;
  $('builder').hidden=!!state.test;$('runner').hidden=!state.test;
  $('shop').disabled=!!state.test;$('help').disabled=!!state.test;
  tip();storeSave();
}
function remember(){
  state.undo.push({parts:[...save.parts],braces:[...save.braces]});
  if(state.undo.length>60)state.undo.shift();
}
function resetTool(){
  state.start=null;state.drag=null;state.scan=null;state.broken=-1;
}
function cleanup(){
  const joints=new Set(save.parts.flatMap(e=>[e.a,e.b]));
  save.braces=save.braces.filter(id=>joints.has(id));
  if(!save.parts.length)state.tool=1;
  resetTool();refresh();
}
function dialog(title,content,coins=false){
  state.start=null;state.drag=null;tip();
  $('modal').innerHTML='<header><h2>'+title+'</h2>'+(coins?'<span class="wallet">'+icon('coin')+save.coins+'</span>':'')+'<button aria-label="Close" class="close" id="close">×</button></header>'+content;
  $('close').onclick=()=>$('dialog').close();
  if(!$('dialog').open)$('dialog').showModal();
}
$('dialog').onclick=e=>{if(e.target===$('dialog')&&!$('modal').contains(e.target))$('dialog').close()};
function refund(i){return Math.floor(goods[i].price/2)}
function shop(){
  const rows=goods.map((g,i)=>'<div class="row">'+art(i)+'<div><h3>'+g.title+' · '+stock(i)+' left</h3><p>'+g.info+'</p></div><button class="yellow panel buy" aria-label="Buy '+g.title+' for '+g.price+' coins" data-buy="'+i+'" '+(save.coins<g.price?'disabled':'')+'>'+icon('coin')+g.price+'</button><button class="soft sell" style="padding:.35rem;min-width:3.5rem" aria-label="Sell '+g.title+' for '+refund(i)+' coins" data-sell="'+i+'" '+(stock(i)<=0?'disabled':'')+'>Sell '+refund(i)+'</button></div>').join('');
  dialog('Plank Shop','<p>Sell unused items for half their purchase price (rounded down).</p>'+rows+'<div class="actions">'+(save.round>1&&selectedRound===save.round?'<button class="soft" id="bonus">Run a car · +15</button>':'')+'<button id="done" class="green panel">Done</button></div>',true);
  document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.buy;
    if(save.coins<goods[i].price)return;
    save.coins-=goods[i].price;save.stock[i]++;if(i<=2||i===5)state.tool=i;
    refresh();shop();
    const row=document.querySelector('[data-buy="'+i+'"]').closest('.row');
    row.animate([{background:'#aceaba'},{background:'transparent'}],450);
  });
  document.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.sell;
    if(stock(i)<=0)return;
    save.stock[i]--;save.coins+=refund(i);
    state.undo=[]; // Sold inventory must not be restored by an earlier bridge edit.
    if(state.tool===i&&stock(i)===0)state.tool=1;
    refresh();shop();
  });
  $('done').onclick=()=>$('dialog').close();
  if($('bonus'))$('bonus').onclick=()=>{$('dialog').close();startTest(true)};
}
$('shop').onclick=shop;
$('help').onclick=()=>{
  dialog('How to play','<p><strong>1. Build a road.</strong> Choose 2×4 oak and drag from one gold bolt to the other. You can also tap two dots, or drag one plank from the tray.</p><svg class="helpArt" viewBox="0 0 300 70"><path d="M18 13H282M18 13 51 52 84 13 117 52 150 13 183 52 216 13 249 52 282 13M51 52H249" fill="none" stroke="#8d542e" stroke-linejoin="round" stroke-width="6"/><path d="M18 13H282M18 13 51 52 84 13 117 52 150 13 183 52 216 13 249 52 282 13M51 52H249" stroke-width="3" fill="none" stroke="#ffc56e"/><g fill="#ffc431" stroke="#82522b" stroke-width="3"><circle cx="18" cy="13" r="8"/><circle cx="282" cy="13" r="8"/></g></svg><p><strong>2. Add support.</strong> Connect a zigzag of triangles below the road and join their bottom points. Drag stronger planks over weaker ones to swap them.</p><p><strong>3. Test the bridge.</strong> Get three vehicles across to unlock a heavier load. Keep every payout. Erase returns your materials.</p><p><strong>Power-ups.</strong> Attach a Brace to a joint for one crossing. X-Ray shows weak spots before you test. Buy more in the shop.</p><div class="actions"><button class="green panel" id="gotIt">Let’s build!</button></div>');
  $('gotIt').onclick=()=>$('dialog').close();
};
$('clear').onclick=()=>{
  dialog('Clear the bridge?','<p>All planks and unused braces go back in your tray. You keep your coins and progress.</p><div class="actions"><button id="cancel" class="soft">Cancel</button><button id="confirm" class="panel yellow">Clear bridge</button></div>');
  $('cancel').onclick=()=>$('dialog').close();
  $('confirm').onclick=()=>{remember();save.parts=[];cleanup();$('dialog').close()};
};
$('undo').onclick=()=>{if(state.undo.length){Object.assign(save,state.undo.pop());cleanup()}};
$('erase').onclick=()=>{resetTool();state.tool=state.tool===-1?1:-1;refresh()};
function attach(id){
  if(!save.parts.some(e=>e.a===id||e.b===id)){hint('Choose a bolt on a plank',1700);return}
  if(!save.braces.includes(id)&&!stock(3)){shop();return}
  remember();
  if(save.braces.includes(id))save.braces=save.braces.filter(k=>k!==id);
  else save.braces.push(id);
  state.tool=1;cleanup();hint(save.braces.length?'Steel Brace ready for one vehicle':'Steel Brace returned',1400);
}
function demand(v,x){
  return v.axles.map(dx=>[x+dx,v.load/v.axles.length]);
}
function scan(){
  if(!roadComplete(save.parts)){hint('Connect the road before using X-Ray',1800);return}
  if(state.scan)return;
  if(!stock(4)){shop();return}
  const solve=modelFor(save.parts,save.braces),peakPer=save.parts.map(()=>0);
  for(let i=-16;i<=96;i++){
    const result=solve(demand(vehicle(selectedRound),i/10));
    result.stress.forEach((n,j)=>peakPer[j]=Math.max(n,peakPer[j]));
  }
  const peak=Math.max(...peakPer);
  if(selectedRound===save.round)save.stock[4]--;state.tool=1;state.broken=-1;state.start=null;
  state.scan={peak,levels:peakPer.map(n=>n/peak),until:performance.now()+8000};
  refresh();
}
function point(e){
  const x=(e.clientX-cx)/unit+4,y=(cy-e.clientY)/unit;
  if(x<-.52||x>N+.52||y<-3.52||y>2.52)return null;
  return node(clamp(Math.round(x),0,N),clamp(Math.round(y),-3,2));
}
function plan(a,b,t){
  const dx=X(b)-X(a),dy=Y(b)-Y(a),length=Math.max(Math.abs(dx),Math.abs(dy));
  const path=[];
  if(!length)return path;
  let last=a;
  for(let i=1;i<=length;i++){
    const id=node(X(a)+Math.round(i*dx/length),Y(a)+Math.round(i*dy/length));
    if(!save.parts.some(e=>key(e.a,e.b)===key(last,id)&&e.t===t))path.push({a:last,b:id,t});
    last=id;
  }
  return path;
}
function place(path){
  resetTool();
  if(!path.length){tip();return}
  const t=path[0].t;
  if(stock(t)<path.length){hint('Need '+path.length+' '+goods[t].name+' pieces. Visit the shop or try a shorter drag.',2500);return}
  remember();
  for(let p of path){
    const i=save.parts.findIndex(e=>key(e.a,e.b)===key(p.a,p.b));
    if(i===-1)save.parts.push(p);else save.parts[i]=p;
  }
  cleanup();
}
function eraseAt(e){
  const x=(e.clientX-cx)/unit+4,y=(cy-e.clientY)/unit;
  let distance=.32,best=-1;
  save.parts.forEach(({a,b},i)=>{
    const dx=X(b)-X(a),dy=Y(b)-Y(a);
    const t=clamp(((x-X(a))*dx+(y-Y(a))*dy)/(dx*dx+dy*dy),0,1);
    const d=Math.hypot(x-X(a)-dx*t,y-Y(a)-dy*t);
    if(d<distance){distance=d;best=i}
  });
  if(best>=0){
    if(!state.drag.remembered){remember();state.drag.remembered=true}
    save.parts.splice(best,1);state.broken=-1;refresh();
  }
}
function fromTray(e,i){
  if(state.test||state.drag||!e.isPrimary)return;
  if(i===4){scan();return}
  resetTool();
  if(!stock(i)&&!(i===3&&save.braces.length)){shop();return}
  state.tool=i;refresh();
  state.drag={pointer:e.pointerId,tray:true,path:[],x:e.clientX,y:e.clientY};
  e.currentTarget.setPointerCapture(e.pointerId);
}
goods.forEach((g,i)=>{
  const b=document.createElement('button');b.className='tool';b.id='tool'+i;b.title=g.title;
  b.innerHTML=art(i)+g.name+'<span class="qty"></span>';
  b.onpointerdown=e=>fromTray(e,i);
  b.onclick=e=>{if(e.detail===0&&!e.pointerType){if(i===4)scan();else if(stock(i)||i===3&&save.braces.length){resetTool();state.tool=i;refresh()}else shop()}};
  $(i<3||i===5?'materials':'powers').append(b);
});
canvas.onpointerdown=e=>{
  if(!e.isPrimary||state.test||state.drag||e.button!==0)return;
  const id=point(e);
  if(id===null){state.start=null;tip();return}
  if(state.tool===3){attach(id);return}
  canvas.setPointerCapture(e.pointerId);
  const old=state.start;
  state.drag={pointer:e.pointerId,old,first:id,path:[],x:e.clientX,y:e.clientY};
  if(state.tool===-1){eraseAt(e);return}
  state.start=old??id;
};
function pointerMove(e){
  const d=state.drag;
  if(!d||d.pointer!==e.pointerId)return;
  if(state.tool===-1){eraseAt(e);return}
  const id=point(e);d.path=[];
  if(id===null)return;
  if(d.tray){
    if(state.tool===3)return;
    const x=clamp(Math.floor((e.clientX-cx)/unit+4),0,7);
    const a=node(x,Y(id));d.path=plan(a,a+1,state.tool);
  }else d.path=plan(state.start,id,state.tool);
  d.bad=d.path.length>stock(state.tool);
}
window.addEventListener('pointermove',pointerMove);
window.addEventListener('pointerup',e=>{
  const d=state.drag;if(!d||d.pointer!==e.pointerId)return;
  pointerMove(e);state.drag=null;
  if(state.tool===-1){cleanup();return}
  const id=point(e);
  if(id===null){state.start=null;tip();return}
  if(d.tray&&state.tool===3){attach(id);return}
  if(!d.tray&&id===d.first&&d.old===null){state.start=id;tip();return}
  place(d.path);
});
window.addEventListener('pointercancel',()=>{if(state.drag)cleanup()});
window.addEventListener('blur',()=>{if(state.drag)cleanup()});
window.addEventListener('keydown',e=>{
  if($('dialog').open)return;
  if(e.code==='Escape'&&!state.test?.won){if(state.test)returnToBuild();else{resetTool();state.tool=1;refresh()}}
  if(e.code==='KeyZ'&&(e.ctrlKey||e.metaKey)&&!state.test){e.preventDefault();$('undo').click()}
});
function startTest(practice=false){
  if(!roadComplete(save.parts)){hint('Build the full road between the gold bolts first',2500);return}
  resetTool();state.tool=1;
  const replay=!practice&&selectedRound<save.round;
  const v=vehicle(practice?1:selectedRound);
  state.test={vehicle:v,practice,replay,time:0,x:-v.half-.36,solve:modelFor(save.parts,save.braces),paused:false,speed:1,fall:0,snap:-1,peak:0};
  $('speed').textContent='1×';$('pause').textContent='II';$('pause').setAttribute('aria-label','Pause');
  $('pause').disabled=$('speed').disabled=false;refresh();
}
function returnToBuild(){
  state.test=null;$('return').disabled=false;resetTool();refresh();
}
$('test').onclick=()=>startTest();
$('return').onclick=returnToBuild;
$('pause').onclick=()=>{
  const run=state.test;run.paused=!run.paused;
  $('pause').innerHTML=run.paused?icon('playIcon'):'II';$('pause').setAttribute('aria-label',run.paused?'Resume':'Pause');
};
$('speed').onclick=()=>{const r=state.test;r.speed=r.speed===1?2:r.speed===2?.25:1;$('speed').textContent=r.speed+'×'};
function pay(amount){
  save.coins+=amount;
  const label=$('payout');label.textContent='+'+amount;
  label.animate([{opacity:0,transform:'translate(-50%,10px)'},{offset:.2,opacity:1},{opacity:1,offset:.65},{opacity:0,transform:'translate(-50%,-55px)'}],{duration:1250,fill:'forwards'});
}
function finish(run){
  const old=save.round;
  if(!run.practice&&!run.replay){save.round++;save.count=0;selectedRound=save.round}
  returnToBuild();state.winAt=performance.now();
  if(run.replay){hint('Practice crossing complete! No coins or materials lost.',2400);return}
  if(run.practice){hint('Bonus crossing! You earned 15 coins.',2400);return}
  const next=vehicle(save.round);
  dialog('Round '+old+' complete!','<p>All three vehicles crossed. <strong>+'+(run.vehicle.pay*3)+' coins</strong> earned this round.</p><p>Up next · '+next.name+' weighing '+next.load+' tonnes each. Add triangle supports or upgrade your planks.</p><div class="actions"><button class="soft" id="upgrades">Shop</button><button id="next" class="green panel">Keep building</button></div>');
  $('upgrades').onclick=shop;$('next').onclick=()=>$('dialog').close();
}
function tick(dt){
  const r=state.test;
  if(!r||r.paused)return;
  const v=r.vehicle;
  if(r.speed===.25)dt*=.25;
  r.time+=dt;
  if(r.fall){
    r.fall+=dt;
    if(r.fall>1.38){returnToBuild();state.broken=r.snap;tip()}
    return;
  }
  if(r.won){if(r.time-r.won>.79)finish(r);return}
  if(r.time>.88)r.x+=dt*(r.speed===2?2:1)*2.82;
  if(!r.paid&&r.x-v.half>=N){
    r.paid=true;if(!r.replay){pay(r.practice?15:v.pay);if(!r.practice)save.count++;
    save.stock[3]-=save.braces.length;save.braces=[];state.undo=[];}
    if(r.practice||r.replay||save.count>=3){
      r.won=r.time;
      refresh();
      $('speed').disabled=$('pause').disabled=$('return').disabled=true;
      return;
    }
    refresh();
  }
  if(r.paid&&r.x>N+2.3+v.half){
    r.x=-v.half-1.32;r.paid=false;r.solve=modelFor(save.parts,save.braces);
  }
  r.res=r.solve(demand(v,r.x));
  const f=r.res.max;
  r.peak=Math.max(r.peak,f);
  $('percent').textContent=Math.round(f*100)+'%';
  $('bar').style.width=Math.min(100,f*100)+'%';
  $('bar').style.background=f>.9?'#ed523d':f>.7?'#f9b921':'#16ba76';
  if(f>1){
    r.snap=r.res.weak;r.fall=.001;if(!r.replay){save.stock[3]-=save.braces.length;save.braces=[];state.undo=[];storeSave();}
    $('pause').disabled=$('speed').disabled=true;
    hint(r.replay?'Practice crash! Your materials are safe.':'A plank snapped! Your earnings are safe.');
  }
}
let last=0;
function loop(now){
  const dt=Math.min(.06,(now-last)/1000);
  if(state.test||state.drag||now-state.winAt<2000||now-last>=33){
    if(state.scan&&now>state.scan.until){state.scan=null;tip()}
    tick(dt);frame(now);last=now;
  }
  requestAnimationFrame(loop);
}
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.test&&!state.test.paused&&!state.test.won&&!state.test.fall)$('pause').click()});
resize();refresh();requestAnimationFrame(loop);
