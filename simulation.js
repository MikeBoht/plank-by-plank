'use strict';
// Each grid segment is a planar frame member with two translations and
// one rotation at each end. Units and strengths are tuned for gameplay.
const N = 8, node = (x,y=0) => (y+3)*(N+1)+x, X = id => id%(N+1), Y = id => Math.floor(id/(N+1))-3;
const left = node(0), right = node(N), clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const key = (a,b) => Math.min(a,b)*100+Math.max(a,b);
const materials = [
  {name:'2×1', title:'2×1 Pine', price:5, ea:950, ei:11, moment:1.13, force:5.8, width:.105, colors:['#ffe5a1','#ecad5c','#b96d32','#894628']},
  {name:'2×4', title:'2×4 Oak', price:12, ea:2000, ei:39, moment:2.35, force:12, width:.165, colors:['#ffcf76','#cd7a38','#934527','#673423']},
  {name:'Steel', title:'Steel beam',price:30, ea:5400, ei:110, moment:5.3, force:31, width:.19, colors:['#d4ecf8','#8aa8c2','#506c8d','#2b4968']},
  null, null,
  {name:'Titanium',title:'Titanium beam',price:150,ea:10800,ei:220,moment:10.6,force:62,width:.19,colors:['#e6e1ff','#a49bd0','#65588f','#40365f']}
];
const traffic = [
  {name:'Cars',one:'Car',load:1,pay:25,half:.78, axles:[-.49,.49],color:'#fa5440'},
  {name:'Pickups',one:'Pickup',load:1.8,pay:40,half:.94,axles:[-.62,.61],color:'#2686e3'},
  {name:'Trucks',one:'Truck',load:3.5,pay:65,half:1.11,axles:[-.81,-.35,.77],color:'#ffab19'},
  {name:'Tankers',one:'Tanker',load:6,pay:90,half:1.36,axles:[-1.07,-.67,.42,1.06],color:'#f45a33'},
  {name:'Heavy haulers',one:'Hauler',load:10,pay:125,half:1.4,axles:[-1.1,-.64,-.2,.51,1.08],color:'#9e6be3'}
];
function vehicle(round){
  const extra=Math.max(0,round-traffic.length), type=Math.min(round,traffic.length)-1, v=traffic[type];
  return {...v,type,round,load:v.load+extra*2,pay:v.pay+extra*20};
}
function roadComplete(parts){
  const set=new Set(parts.map(e=>key(e.a,e.b)));
  for(let i=left;i<right;i++) if(!set.has(key(i,i+1)))return false;
  return true;
}
function modelFor(parts,braces=[]) {
  // Ignore detached decoration so that free-floating pieces cannot carry load.
  const seen=new Set([left]);
  let prev=0;
  while(prev!==seen.size){
    prev=seen.size;
    for(const {a,b} of parts) if(seen.has(a)||seen.has(b)){seen.add(a);seen.add(b)}
  }
  const ids=Array.from(seen), size=ids.length*3;
  const index=id=>ids.indexOf(id)*3;
  const zero=()=>new Float64Array(size), K=Array.from({length:size},zero);
  const beams=parts.map(({a,b,t})=>{
    if(!seen.has(a))return null;
    const dx=X(b)-X(a),dy=Y(b)-Y(a),L=Math.hypot(dx,dy),c=dx/L,s=dy/L;
    const m=materials[t],A=m.ea/L,B=12*m.ei/L**3,C=6*m.ei/L**2,D=4*m.ei/L,E=D/2;
    const k=[[A,0,0,-A,0,0],[0,B,C,0,-B,C],[0,C,D,0,-C,E],
             [-A,0,0,A,0,0],[0,-B,-C,0,B,-C],[0,C,E,0,-C,D]];
    const R=[[c,s,0,0,0,0],[-s,c,0,0,0,0],[0,0,1,0,0,0],
             [0,0,0,c,s,0],[0,0,0,-s,c,0],[0,0,0,0,0,1]];
    const I=[index(a),index(a)+1,index(a)+2,index(b),index(b)+1,index(b)+2];
    const local=k.map(row=>row.map((_,j)=>row.reduce((v,n,h)=>v+n*R[h][j],0)));
    for(let i=0;i<6;i++)for(let j=0;j<6;j++)for(let h=0;h<6;h++)
      K[I[i]][I[j]]+=R[h][i]*local[h][j];
    return {m,I,local,boost:braces.includes(a)||braces.includes(b)?2:1};
  });
  for(let i of [index(left),index(right)])for(let j of [i,i+1]){
    for(let row of K)row[j]=0;
    K[j].fill(0);K[j][j]=1;
  }
  // Factor once. The wheel positions only change the right hand side.
  for(let i=0;i<size;i++)for(let j=0;j<=i;j++){
    let v=K[i][j];
    for(let k=0;k<j;k++) v-=K[i][k]*K[j][k];
    K[i][j]=i===j?Math.sqrt(Math.max(1e-9,v)):v/K[j][j];
  }
  const influence=Array.from({length:N+1},(_,x)=>{
    const d=zero();
    if(x===0||x===N)return d;
    d[index(node(x))+1]=-1;
    for(let i=0;i<size;i++){
      for(let j=0;j<i;j++)d[i]-=K[i][j]*d[j];
      d[i]/=K[i][i];
    }
    for(let i=size-1;i>=0;i--){
      for(let j=i+1;j<size;j++)d[i]-=K[j][i]*d[j];
      d[i]/=K[i][i];
    }
    return d;
  });
  return function solve(wheels){
    const d=zero();
    for(const [x,weight] of wheels){
      if(x<=0||x>=N)continue;
      const j=Math.floor(x),p=x-j;
      for(let i=0;i<size;i++) d[i]+=weight*((1-p)*influence[j][i]+p*influence[j+1][i]);
    }
    const stress=beams.map(beam=>{
      if(!beam)return 0;
      const {I,local,m}=beam;
      const f=i=>Math.abs(local[i].reduce((v,n,h)=>v+n*d[I[h]],0));
      return (f(0)/m.force+Math.max(f(2),f(5))/m.moment)/beam.boost;
    });
    const shift={};
    ids.forEach((id,k)=>{shift[id]=[clamp(d[3*k]*1.8,-.28,.28),clamp(d[3*k+1]*1.8,-.66,.66)]});
    const max=Math.max(...stress);
    return {stress,shift,max,weak:stress.indexOf(max)};
  };
}
