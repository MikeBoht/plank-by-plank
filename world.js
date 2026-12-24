'use strict';
// Three.js projects the model into screen space. Static scenery is cached so
// tablets only have to paint moving objects after the camera settles.
const canvas=document.querySelector('#world'),screenCtx=canvas.getContext('2d',{alpha:false});
const scenery=document.createElement('canvas'),back=scenery.getContext('2d',{alpha:false});
const cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,130);
const proj=new THREE.Matrix4(),v3=new THREE.Vector3();
let ctx=screenCtx,W,H,unit,cx,cy,dpr,angle=-1,waterline,topGap,botGap;
const PI=Math.PI, tau=PI*2, sin=Math.sin, cos=Math.cos, mix=(a,b,t)=>a+(b-a)*t;
function resize(){
  W=innerWidth;H=innerHeight;cx=W*.5;dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3800000/(W*H)));
  for(const c of [canvas,scenery]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
  topGap=H<=520?70:W<=660?158:Math.max(132,H*.165);
  botGap=H<=520?75:W<=660?157:Math.max(112,H*.155);
  unit=Math.min(W/12.6,Math.max(23,(H-topGap-botGap)/5.5));
  cy=topGap+(H-topGap-botGap)*.5-.43*unit;
  const hint=document.querySelector('#hint');
  hint.style.top=Math.round(Math.max(H<=520?53:W<=660?125:88,cy-2*unit-(H<=520?33:69)))+'px';
  angle=-1;
}
function project(x,y,z=0){
  v3.set(x,y,z).applyMatrix4(proj);
  return [cx+v3.x*W*.5,cy-v3.y*H*.5];
}
function camera(t){
  if(t===angle)return;
  angle=t;
  const u=unit*(1+.018*t), yaw=-.44*t, pitch=.39*t;
  cam.left=-W*.5/u;cam.right=-cam.left;cam.top=H*.5/u;cam.bottom=-cam.top;
  cam.position.set(4+25*sin(yaw)*cos(pitch),25*sin(pitch),25*cos(yaw)*cos(pitch));
  cam.lookAt(4,0,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();
  proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  ctx=back;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineJoin='round';ctx.lineCap='round';
  landscape(t);bank(-1);bank(1);ctx=screenCtx;
}
function poly(pts,fill,edge,width=1){
  ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
}
function line(a,b,color,width=1){
  ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function oval(x,y,rx,ry,fill,edge,width=1){
  ctx.beginPath();ctx.ellipse(x,y,Math.abs(rx),Math.abs(ry),0,0,tau);
  ctx.fillStyle=fill;ctx.fill();
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
}
function gradient(y,h,...colors){
  const g=ctx.createLinearGradient(0,y,0,h);
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
}
function rand(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
function fir(x,y,h,shade=0){
  const colors=[['#184d47','#217158','#309161','#70ba55'],['#175562','#18736a','#259178','#55b66a'],['#385831','#54883a','#72a940','#a1cc4f']][shade];
  line([x,y],[x,y-.32*h],'#764835',h*.063);
  for(let i=0;i<3;i++){
    const bottom=y-h*(.12+i*.222),a=h*(.25-.043*i),b=h*(.49-.028*i);
    poly([[x,bottom-b],[x-a,bottom-.02*h],[x-.32*a,bottom+.02*h],[x+.16*a,bottom+.037*h],[x+a,bottom-.016*h]],colors[i]);
    poly([[x,bottom-b],[x-a,bottom-.02*h],[x-.25*a,bottom-.047*h],[x+.03*a,bottom-.18*h],[x+.24*a,bottom-.12*h]],colors[i+1]);
    poly([[x,bottom-b],[x-a,bottom-.02*h],[x-.36*a,bottom-.16*h]],'#fff69e30');
  }
}
function landscape(t){
  const u=unit,r=rand(713),mid=cy+u*(.36-.4*t),s=Math.max(u,H/10);
  ctx.fillStyle=gradient(0,mid,'#51c4f3','#9fe3fc','#f8f6d9');ctx.fillRect(0,0,W,H);
  const sx=W*.76,sy=mid-2.52*s;
  const glow=ctx.createRadialGradient(sx,sy,s*.16,sx,sy,s*1.7);glow.addColorStop(0,'#fffbce99');glow.addColorStop(1,'#fffbd100');
  oval(sx,sy,s*1.7,s*1.7,glow);oval(sx,sy,s*.48,s*.48,'#fff9c2');
  for(const [x,y,k] of [[.02,.25,1.35],[.19,.115,.76],[.31,.27,.76],[.58,.16,.7],[.84,.26,1.05],[.97,.115,1.24]]){
    const px=x*W-t*15,py=y*H,scale=k*s;
    ctx.save();ctx.globalAlpha=.81;ctx.beginPath();
    for(const [a,b,c] of [[-.63,0,.24],[-.28,-.13,.39],[.12,-.24,.48],[.54,-.08,.31],[.81,.035,.16]]){
      ctx.moveTo(px+(a+c)*scale,py+b*scale);ctx.arc(px+a*scale,py+b*scale,c*scale,0,tau);
    }
    ctx.fillStyle=gradient(py-scale*.7,py+scale*.2,'#fffdf2','#ffffff','#e3f7ff');ctx.fill();ctx.restore();
  }
  function peak(px,peakY,w,bright,dark,snow){
    let x=px*W-t*u*.48,y=mid-peakY*s,h=peakY*s+u*.6;
    const p=(a,b)=>[x+a*w*s,y+b*h];
    poly([p(-1,1),p(-.61,.54),p(-.48,.5),p(-.1,.07),p(0,0),p(.29,.29),p(.39,.33),p(1,1)],bright);
    poly([p(0,0),p(.29,.29),p(.39,.33),p(1,1),p(.04,1),p(-.11,.67),p(.045,.38),p(-.036,.26)],dark);
    poly([p(-.99,1),p(-.08,.12),p(-.34,.6)],'#c8ecf284');
    if(snow){
      poly([p(-.39,.402),p(-.1,.07),p(0,0),p(.29,.29),p(.39,.33),p(.52,.47),p(.17,.29),p(.115,.33),p(-.015,.18),p(-.08,.32),p(-.15,.27)],'#f8fcfa');
      poly([p(0,0),p(.29,.29),p(.39,.33),p(.52,.47),p(.17,.29),p(.115,.33),p(-.015,.18)],'#d0ebf5');
    }
  }
  peak(.04,1.9,3.7,'#9dd1df','#80bbd6');peak(.42,1.34,3,'#b7e3e9','#9bcfe3');peak(.61,1.85,2.6,'#a9ddeb','#8cc4dd',true);
  peak(.215,2.47,3.33,'#91c9de','#70adcf',true);peak(.86,2.18,3.3,'#8ac5df','#65adcb',true);
  waterline=cy+u*(1.33-.98*t);
  for(let layer=0;layer<3;layer++){
    const color=['#82c4be','#4da6a2','#258b85'][layer],dark=['#71b7b6','#479e9e','#218480'][layer];
    const pts=[[0,H]];
    for(let x=-10;x<W+16;x+=Math.max(5,s*.09)){
      const n=x/W;
      const y=waterline-u*(.86-.28*layer)-s*(Math.pow(Math.abs(n-.51)*2,1.5)*(.9+layer*.18)+.19*sin(n*14+layer*2)+.09*cos(n*28));
      pts.push([x,y]);
      const h=(.11+.35*r())*s*(.62+layer*.24);
      poly([[x-h*.26,y+5],[x,y-h],[x+h*.26,y+5]],r()>.5?color:dark);
    }
    pts.push([W,H]);poly(pts,color);
  }
  ctx.fillStyle=gradient(waterline,H,'#a1e9e1','#47c9d9','#1a9bcd','#2176b3');ctx.fillRect(0,waterline,W,H-waterline);
  for(let j=0;j<170;j++){
    const x=W*r(),y=mix(waterline,H,r()),w=(.08+r()*.74)*s;
    poly([[x,y],[x+w,y],[x+.7*w,y+s*.05],[x-.09*w,y+s*.05]],j%3?'#ddfdff38':'#187ca22b');
  }
  for(let side of [-1,1]){
    const a=side===1?W:0,dir=-side,off=side<0?0:.52;
    for(let i=0;i<17;i++){
      const x=a+dir*(.27*W-i*.31*u),y=waterline+u*(.4+off+.02*i),h=u*(.51+r()*1.4);
      oval(x,y+h*.27,u*.32,h*.23,'#1484934d');
      oval(x,y,u*.54,u*.33,'#53a778');
      fir(x,y,h,1);
    }
  }
  for(let i=0;i<5;i++){
    const x=W*(.315+i*.026),y=cy-u*(2.72+sin(i*1.6)*.1),b=s*(.045+.015*r());
    if(y>30&&Math.abs(x-cx)>u*2.1){line([x-b,y-b*.4],[x,y],'#417a94',1.9);line([x,y],[x+b,y-b*.45],'#417a94',1.9)}
  }
}
function bank(sign){
  const edge=sign<0?0:N,u=unit,r=rand(sign<0?341:99);
  const p=(a,b,z=1.05)=>project(edge+sign*a,b,z);
  // A solid abutment, then split rock faces, sod, verge and a paved approach.
  poly([p(0,0,-1.35),p(0,-12,-1.35),p(0,-12),p(0,0)],'#715b57');
  poly([p(0,0),p(.22,-12),p(36,-12),p(36,0)],'#ad7959');
  const rocks=['#c18a62','#c78f66','#b77e5c','#ab745c','#d29a6d','#c18e6c'];
  for(let row=0;row<Math.max(10,H/u*1.55);row++){
    let x=.035+row*.025;
    for(let col=0;col<13;col++){
      let w=.52+r()*.67,b=-.24-.68*row,off=r()*.2;
      const a=p(x,b),q=p(x+w,b),d=p(x+w+.05,b-.68),f=p(x+.02,b-.69),mid=p(x+w*(.37+off),b-.29);
      poly([a,q,d,f],rocks[Math.floor(r()*rocks.length)]);
      poly([q,d,mid],r()>.3?'#51364326':'#ffe18124');poly([d,f,mid],'#5f45431c');
      if(!col)poly([a,p(x-.09,b-.37),f,mid],'#886257');
      if(r()>.5)line(p(x+.16,b-.18),p(x+.29,b-.24),'#704e4538',.044*u);
      x+=w;
    }
  }
  for(let i=0;i<28;i++){
    const a=.65+r()*9,h=.8+r()*2.2;
    fir(...p(a,.055,-1.12-r()*.28),h*u,i%3);
  }
  if(sign>0&&angle>0){
    for(let i=0;i<10;i++){
      const a=-i*.8;
      poly([p(0,a,-1.35),p(0,a-.8,-1.35),p(0,a-.55,-.25),p(0,a+.02,.45)],i%2?'#815d50':'#936651');
      poly([p(0,a-.55,-.25),p(0,a-.84,1.05),p(0,a+.02,.45)],i%2?'#936651':'#855f52');
    }
  }
  poly([p(0,-.08),p(16,-.08),p(16,-.4),p(.47,-.4),p(.05,-.31)],'#825634');
  for(let i=0;i<68;i++){
    const x=i*.13+.12,h=.06+r()*.15;
    oval(...p(x,-.25),u*.16,u*h,'#4a902f');
    oval(...p(x,-.18),u*.15,u*h,'#86be32');
  }
  poly([p(0,0,-1.32),p(25,0,-1.32),p(25,0),p(0,0)],'#9dd645');
  for(let j=0;j<2;j++)line(p(.36,.24+j*.26,-.85),p(15,.24+j*.26,-.85),'#a86733',u*.095);
  for(let a=.36;a<12;a+=.8){
    line(p(a,0,-.85),p(a,.63,-.85),'#895128',u*.13);
    line(p(a-.025,.03,-.85),p(a-.025,.64,-.85),'#edac58',u*.071);
    line(p(a-.056,.66,-.85),p(a+.05,.66,-.85),'#ffdd8c',u*.05);
  }
  poly([p(0,.035,-.72),p(25,.035,-.72),p(25,.035,.72),p(0,.035,.72)],'#536070');
  poly([p(0,.035,.72),p(25,.035,.72),p(25,-.095,.72),p(0,-.095,.72)],'#394657');
  for(let a=.05;a<20;a+=.92)line(p(a,.046,0),p(a+.48,.046,0),'#fff2b8',.043*u);
  for(let a=.5;a<11;a+=.14){
    const h=r()*.1;
    line(p(a,-.12),p(a-.048,-.14+h),'#b8e14b',.043*u);
    if(r()<.28)oval(...p(a,-.133+h),u*.032,u*.036,r()<.5?'#fff4d8':'#ffe024');
  }
  poly([p(0,.04,.78),p(.46,.04,.78),p(.46,-.38,.78),p(.33,-.56,.78),p(0,-.56,.78)],'#6f7b84','#34485a',2);
  line(p(.025,0,.78),p(.42,0,.78),'#dad6b7',.072*u);
  for(let a=0;a<3;a++)line(p(.05+a*.132,-.37,.78),p(.13+a*.132,-.25,.78),'#ffc02d',.059*u);
  if(sign>0){
    line(p(.36,0,-.68),p(.36,1.52,-.68),'#364856',.054*u);
    oval(...p(.36,1.55,-.68),u*.066,u*.066,'#ffb320','#554334',1.5);
    const flag=(x,y)=>p(.37+x*.135,1.48-y*.133+sin(x*1.2)*.04,-.68);
    for(let i=0;i<5;i++)for(let j=0;j<4;j++)poly([flag(i,j),flag(i+1,j),flag(i+1,j+1),flag(i,j+1)],(i+j)%2?'#fffbee':'#22374b');
  }
}
function tint(col,f){
  const n=parseInt(col.slice(1),16);
  return 'rgb('+[n>>16,n>>8&255,n&255].map(x=>Math.round(f>0?x+(255-x)*f:x*(1+f))).join(',')+')';
}
function drawVehicle(v,x,y=0,rot=0,spin=0,paint=v.color){
  const s=sin(rot), c=cos(rot),u=unit;
  const p=(a,b,z=0)=>project(x+a*c-b*s,y+b*c+a*s,z);
  const outline='#233844';
  function extrusion(coords,d,col){
    const path=z=>coords.map(([a,b])=>p(a,b,z));
    const rear=path(-d),front=path(d);
    poly(rear,tint(col,-.33),outline,1);
    for(let i=0;i<coords.length;i++){
      const j=(i+1)%coords.length;
      poly([rear[i],rear[j],front[j],front[i]],tint(col,coords[j][0]>coords[i][0]?.23:-.24));
    }
    poly(front,col,outline,Math.max(1,u*.017));
  }
  const box=(a,b,w,h,d,col)=>extrusion([[a,b],[a,b+h],[a+w,b+h],[a+w,b]],d,col);
  // Stable cargo geometry: each heavier round adds visible rocks and changes paint.
  const cargo=(a,b,width,depth,count,tier=0)=>{
    const cols=Math.max(2,Math.floor(width/.25)), rows=Math.ceil(count/cols);
    const size=Math.min(.24+(tier%4)*.025,width/cols*.96);
    for(let j=0;j<count;j++){
      const col=j%cols, row=Math.floor(j/cols);
      const px=a+(col+.5)*width/cols, py=b+row*size*.72;
      const r=size*(.85+.12*sin(j*13.7));
      const z=(j%2?1:-1)*depth*.34;
      const pts=Array.from({length:7},(_,k)=>{
        const t=k*tau/7, rr=r*(.82+.18*sin(j*9+k*7));
        return p(px+cos(t)*rr*.55,py+r*.55+sin(t)*rr*.55,z);
      });
      poly(pts,[['#9a8d80','#b8aa94','#777e86','#d1b99a'],['#777b83','#a1a9b4','#4c5867','#c2c8d1'],['#b68b57','#e2b66e','#88613d','#f0d19a'],['#576b63','#81988a','#354d46','#b1bdb0']][tier%4][j%4],outline,1);
    }
  };
  const windows=(a,b,w,h,d)=>{
    poly([p(a,b,d),p(a+.09,b+h,d),p(a+w-.12,b+h,d),p(a+w,b,d)],'#337394',outline,.016*u);
    poly([p(a+.05,b+.04,d),p(a+.12,b+h-.03,d),p(a+w-.15,b+h-.03,d),p(a+w-.18,b+h-.14,d)],'#a4e4f7');
  };
  const wheel=(a,z)=>{
    const r=v.type===0?.176:.205;
    const ring=(radius,fill,edge)=>{
      const pts=Array.from({length:20},(_,i)=>p(a+cos(i*PI/10)*radius,r+.03+sin(i*PI/10)*radius,z));
      poly(pts,fill,edge,u*.016);
    };
    ring(r,'#25313e','#172535');ring(.62*r,'#c6d9dd','#0d202f');ring(.31*r,'#4f6578');
    for(let j=0;j<3;j++){
      const a0=-spin/r+j*tau/3;
      oval(...p(a+cos(a0)*r*.45,r+.03+sin(a0)*r*.45,z),r*u*.075,r*u*.075,'#617583');
    }
  };
  oval(...p(0,.02,0),u*v.half*.96,u*(.047+angle*.119),'#12273550');
  for(const a of v.axles)wheel(a,-.4);
  if(v.type<=1){
    const l=v.half;
    extrusion([[-l,.22],[-l,.45],[-l+.08,.535],[.44,.535],[l-.04,.46],[l,.34],[l,.22]],.43,paint);
    if(!v.type){
      extrusion([[-.61,.52],[-.48,.79],[-.35,.87],[.11,.87],[.39,.53],[.46,.51]],.365,paint);
      poly([p(-.589,.56,.312),p(-.497,.766,.31),p(-.497,.766,-.31),p(-.589,.56,-.31)],'#4585a2',outline,.014*u);
      windows(-.505,.54,.37,.255,.373);windows(-.1,.54,.41,.255,.373);
    }else{
      extrusion([[-.12,.53],[-.12,1.02],[.26,1.02],[.56,.52]],.36,paint);
      windows(-.115,.6,.547,.34,.37);
      box(-.94,.46,.78,.12,.43,paint);
      cargo(-.91,.58,.72,.43,3);
    }
    line(p(-l+.09,.45,.44),p(l-.24,.45,.44),tint(paint,.5),.043*u);
    line(p(-l+.08,.25,.44),p(l-.1,.25,.44),tint(paint,-.3),.057*u);
    line(p(.02,.43,.44),p(.12,.43,.44),outline,.032*u);
    line(p(l-.086,.39,.45),p(l-.014,.39,.45),'#fff9ae',.075*u);line(p(-l+.012,.37,.45),p(-l+.065,.37,.45),'#ffbd56',.091*u);
    line(p(l-.103,.23,.45),p(l+.02,.23,.45),'#d9ded6',.058*u);box(-l-.026,.21,.12,.058,.446,'#d9ded6');
  }else{
    const l=v.half;
    box(-l,.22,l*2,.16,.46,'#485260');
    extrusion([[l-.65,.31],[l-.65,1.17],[l-.22,1.17],[l,.75],[l,.31]],.448,paint);
    windows(l-.63,.75,.56,.33,.45);
    box(l-.14,.43,.14,.105,.46,'#fff0a7');
    if(v.type===3){
      const mid=-.35,half=l-.38;
      for(let i=0;i<18;i++){
        const a=i*tau/18,b=a+tau/18,pt=(t,sg)=>p(mid+half*sg,.84+cos(t)*.46,sin(t)*.46);
        poly([pt(a,-1),pt(a,1),pt(b,1),pt(b,-1)],tint('#c5dae4',cos(a)*.28));
        for(const j of [-.63,.52])poly([pt(a,j),pt(a,j+.1),pt(b,j+.1),pt(b,j)],'#ee772c');
      }
      poly(Array.from({length:18},(_,i)=>p(mid-half,.84+cos(i*tau/18)*.46,sin(i*tau/18)*.46)),'#8fabbd',outline,1.3);
      box(-.55,1.29,.32,.06,.12,'#677a8a');
    }else{
      const width=2*l-.7, extra=Math.max(0,(v.round||5)-5);
      const tier=Math.floor(extra/8), phase=extra%8;
      const count=v.type===2?7:12+phase*2;
      const bed=v.type===2?.38:.38+(tier%5)*.055;
      box(-l,.4,width,bed,.48,paint);
      cargo(-l+.04,.4+bed,width-.08,.48,count,tier);
      if(v.type===4){
        for(let j=0;j<1+tier%5;j++){
          const a=-l+.08+(j+.5)*(width-.16)/(1+tier%5);
          line(p(a,.43,.51),p(a,.4+bed,.51),'#c7d2da',.045*u);
        }
        line(p(-l+.04,.4+bed,.51),p(-l+width-.04,.4+bed,.51),'#283b49',.035*u);
      }
      for(let a=-l+.1;a<l-.72;a+=.22)line(p(a,.45,.49),p(a,.4+bed-.04,.49),'#43576955',.037*u);
      line(p(-l+.06,.47,.49),p(l-.77,.47,.49),tint(paint,.4),.06*u);
      if(v.type===4){
        const label=p(-l+width*.5,.4+bed*.5,.5);
        ctx.save();ctx.fillStyle='#fff';ctx.font='bold '+Math.max(9,u*.15)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(v.load+' t · Mk '+(tier+1),...label);ctx.restore();
      }
    }
  }
  for(const a of v.axles)wheel(a,.48);
}
function beam(a,b,t,stress=0,ghost=false){
  const m=materials[t],w=Math.max(5,m.width*unit),L=Math.hypot(a[0]-b[0],a[1]-b[1]);
  let colors=m.colors;
  if(stress>.69)colors=stress>.9?['#ffb790','#ff5341','#d01d26','#8b201b']:['#ffeb9f','#ffad20','#ec6722','#9c4420'];
  ctx.save();ctx.translate(...a);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
  if(ghost)ctx.globalAlpha=.65;
  if(stress>.94){ctx.shadowColor='#ff312b';ctx.shadowBlur=15}
  const rect=(y,h,c)=>{ctx.fillStyle=c;ctx.fillRect(0,w*y,L,h*w)};
  rect(-.54,1.18,colors[3]);ctx.shadowBlur=0;rect(-.43,.88,colors[1]);rect(-.43,.19,colors[0]);rect(.29,.17,colors[2]);
  if(t<2){
    for(let i=0;i<3;i++){
      const x=(.08+.26*i)*L,y=(-.07+.08*(i%2))*w;
      line([x,y],[x+L*.19,y+w*.023],i===1?colors[0]:colors[2],w*.066);
    }
    oval(L*.68,w*.09,w*.19,w*.076,colors[2]);
  }else rect(-.13,.26,colors[2]);
  ctx.restore();
}
function bolt(pos,anchor,brace,selected,now){
  const [x,y]=pos,r=anchor?clamp(unit*.182,9,19):clamp(unit*(brace?.15:.092),4.5,13);
  if(anchor||selected){
    const pulse=(sin(now*.005)+1)*.5;
    oval(x,y,r*(1.38+.28*pulse),r*(1.38+.28*pulse),'#ffed8054','#fff8b5c9',1.6);
  }
  if(brace){
    const hex=Array.from({length:6},(_,i)=>[x+cos(i*PI/3)*r*1.44,y+sin(i*PI/3)*r*1.44]);
    poly(hex,'#68ecff','#133e59',2);
  }
  oval(x,y+r*.13,r,r,'#233840','#243c50',1.3);
  oval(x,y,r*.92,r*.92,anchor||selected?'#ffbf29':'#b6d4df',anchor?'#fff0a5':'#3c5261',1.6);
  oval(x,y,r*.52,r*.52,anchor?'#854920':'#526c7d');
  oval(x,y-r*.11,r*.4,r*.4,anchor?'#ffe390':'#f6f4d9');
}
function grid(now){
  const u=unit;
  ctx.lineCap='butt';
  const a=project(0,2),b=project(N,-3);
  ctx.fillStyle='#edfbff25';ctx.fillRect(...a,b[0]-a[0],b[1]-a[1]);
  for(let x=0;x<=N;x++)line(project(x,2),project(x,-3),'#ffffff60',1.25);
  for(let y=-3;y<=2;y++)line(project(0,y),project(N,y),'#ffffff65',1.25);
  ctx.setLineDash([u*.155,u*.105]);ctx.lineDashOffset=-now*.018;
  line(project(0,0),project(N,0),'#fff8d9',Math.max(3,u*.057));ctx.setLineDash([]);ctx.lineDashOffset=0;ctx.lineCap='round';
  for(let x=0;x<=N;x++)for(let y=-3;y<=2;y++){
    const [px,py]=project(x,y);
    const r=clamp(u*(y===0?.063:.045),2.5,5.6);
    oval(px,py,r,r,y===0?'#fff5c9':'#fff','#296679a6',1.6);
  }
}
function frame(now){
  const run=state.test, v=run?.vehicle||vehicle(save.round), age=run?.fall||0;
  const t=run?clamp(run.time/.83,0,1):0;
  camera(t*t*(3-2*t));
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(scenery,0,0);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineCap='round';ctx.lineJoin='round';
  for(let i=0;i<23;i++){
    let x=cx+unit*(sin(i*171)*2.8+.15*sin(now*.001+i*5)),y=waterline+(H-waterline)*((i*.718)%1);
    line([x,y],[x+unit*(.18+.13*sin(i+now*.002)),y],'#effffec4',1.9);
  }
  if(!run)grid(now);
  const pos=(id,z=0)=>{
    const d=run?.res?.shift?.[id]||[0,0];
    return project(X(id)+d[0],Y(id)+d[1],z);
  };
  const jointIds=new Set([left,right]), parts=save.parts;
  const stress=i=>state.scan?.levels[i]??run?.res?.stress[i]??(state.broken===i?1:0);
  const front=.72*angle, rear=-front;
  if(run)parts.forEach(({a,b,t},i)=>{
    if(i===run.snap)return;
    if(Y(a)||Y(b))beam(pos(a,rear),pos(b,rear),t,stress(i));
    else{
      const col=materials[t].colors;
      poly([pos(a,front),pos(b,front),pos(b,rear),pos(a,rear)],stress(i)>.9?'#ff6b40':col[1],col[3],1.2);
      for(let j=1;j<6;j++){
        const l=j/6;
        const across=z=>pos(a,z).map((x,k)=>mix(x,pos(b,z)[k],l));
        line(across(front),across(rear),j%2?col[2]:col[0],1.1);
      }
    }
  });
  const carX=run?run.x:-v.half-.36;
  const sag=x=>{
    if(!run?.res||x<=0||x>=N)return 0;
    const j=Math.floor(x);
    return mix(run.res.shift[node(j)][1],run.res.shift[node(j+1)][1],x-j);
  };
  const wheelBase=v.axles.at(-1)-v.axles[0],y1=sag(carX+v.axles[0]),y2=sag(carX+v.axles.at(-1));
  const paint=v.type===0?['#f64d37','#308bf5','#ffad20'][save.count%3]:v.type===4?['#9e6be3','#258b9c','#d06b36','#4e9961','#b84e75'][(v.round-5)%5]:v.color;
  if(age<.69)drawVehicle(v,carX+age*.46,(y1+y2)*.5+.035-age*age*8,Math.atan2(y2-y1,wheelBase)-age*1.84,carX,paint);
  parts.forEach(({a,b,t},i)=>{
    jointIds.add(a);jointIds.add(b);
    if(i===run?.snap){
      const drop=age*age*9;
      if(drop<5){
        const mid=project((X(a)+X(b))/2,(Y(a)+Y(b))/2-drop,front);
        beam(pos(a,front),mid,t,1);beam(mid,pos(b,front),t,1);
      }
      return;
    }
    const above=run&&(Y(a)>0||Y(b)>0);
    if(above)ctx.globalAlpha=.38;
    beam(pos(a,front),pos(b,front),t,stress(i));ctx.globalAlpha=1;
  });
  if(!run){
    const preview=state.drag?.path||[];
    for(const e of preview)beam(pos(e.a),pos(e.b),e.t,state.drag.bad?1:0,true);
    if(state.start!==null)jointIds.add(state.start);
    if(preview.length)jointIds.add(preview.at(-1).b);
  }
  for(const id of jointIds)bolt(pos(id,front),!run&&(id===left||id===right),save.braces.includes(id),state.start===id,now);
  if(run?.fall>.4){
    const a=run.fall-.4,origin=project(carX,-1.68);
    for(let i=0;i<18;i++){
      const px=origin[0]+unit*(sin(14*i)*a*1.55),py=origin[1]+unit*(a*a*6-a*(2.5+sin(43*i)*1.9));
      oval(px,py,unit*.05,unit*.09,i%2?'#e4fcff':'#9ae6f4');
    }
  }
  if(state.winAt&&now-state.winAt<1900){
    const a=(now-state.winAt)/1000;
    for(let i=0;i<76;i++){
      const x=W*((i*.371)%1)+50*sin(5*a+i),y=H*(a*a*.49-(i*.31)%1);
      ctx.save();ctx.translate(x,y);ctx.rotate(i+6*a);ctx.fillStyle=['#ffc83a','#0dd9b9','#ff6751','#fff7cd'][i%4];ctx.fillRect(-5,-7,10,14);ctx.restore();
    }
  }
}
