'use strict';
const assert=require('node:assert/strict');
const G=require('../js/games/tenis-meja');
const {campaign,match,swing,advance,won,serverOf,matchPoint,predict,untilIdeal,pace}=G;
assert.equal(campaign.length,50);
assert.equal(new Set(campaign.map(d=>d.name)).size,50);
assert.equal(campaign.filter(d=>d.boss).length,5);

// Aturan poin: selisih dua, batas dua poin tambahan, servis berganti tiap dua poin lalu tiap poin.
assert.equal(won(7,5,7),true);assert.equal(won(7,6,7),false);assert.equal(won(8,6,7),true);
assert.equal(won(8,7,7),false);assert.equal(won(9,8,7),true);assert.equal(won(6,0,7),false);
assert.deepEqual([0,1,2,3,4,5].map(n=>serverOf(n,0,7)),['us','us','them','them','us','us']);
assert.deepEqual([[6,6],[7,6],[7,7]].map(([a,b])=>serverOf(a,b,7)),['us','them','us']);

const random=seed=>()=>((seed=seed*16807%2147483647)/2147483647);
function play(level,seed,model){
  const g=match(level),rand=random(seed*7919+level*313);
  let real=0,plan=null,points=0;
  for(let i=0;i<9;i++)rand();
  while(g.phase!=='end'&&real<900){
    const dt=pace(g)/60;
    if(g.phase==='serve'&&g.time>.6)swing(g,model(g,rand),rand);
    if(g.phase==='rally'&&g.ball.by==='them'&&!g.ball.next){
      plan=plan||model(g,rand);
      if(!plan.used&&g.contact&&untilIdeal(g)<=plan.wait){swing(g,plan,rand);plan.used=true;}
    }else plan=null;
    for(let i=0;i<4;i++)advance(g,dt/4,rand);
    for(const e of g.events)if(e.type==='point')points++;
    for(const k of ['x','y','z','vx','vy','vz'])assert.ok(Number.isFinite(g.ball[k]),k);
    g.events.length=0;real+=1/60;
  }
  assert.equal(g.phase,'end','laga selesai');
  assert.equal(points,g.us+g.them,'tiap poin dihitung satu kali');
  assert.ok(won(Math.max(g.us,g.them),Math.min(g.us,g.them),g.def.limit));
  assert.equal(g.stars>0,g.us>g.them);
  return {g,real};
}
// Pemain biasa: arah acak, waktu meleset sampai 0,1 detik.
const normal=(g,r)=>({x:r()*2-1,power:.3+r()*.5,top:g.ball.top<-.1?-.4:.45,side:0,wait:(r()-.5)*.2});
const idle=()=>({x:0,power:.3,top:0,side:0,wait:-99});
let shortest=999,longest=0,low=1e9,high=0;
for(const d of campaign){
  let wins=0;
  for(let seed=1;seed<=4;seed++){
    const {g,real}=play(d.level,seed,normal);
    if(!g.stars)continue;
    wins++;shortest=Math.min(shortest,real);longest=Math.max(longest,real);
    low=Math.min(low,g.score);high=Math.max(high,g.score);
  }
  assert.ok(wins>0,d.level+' '+d.name+' harus bisa dikalahkan');
  assert.equal(play(d.level,5,idle).g.stars,0,'diam saja harus kalah');
}
assert.ok(longest<200);

// Satu poin untuk tiap akhir reli.
function rally(ball,by){
  const g=match(1);
  g.phase='rally';Object.assign(g.ball,{by,bounced:false,next:null,...ball});
  for(let i=0;i<2400&&g.phase==='rally';i++){g.foe.x=9;advance(g,1/240,()=>.5);}
  return g;
}
let g=rally({x:0,y:.3,z:1.6,vx:0,vy:1,vz:-1.6},'us');
assert.equal(g.them,1,'bola sendiri yang kena net memberi poin lawan');
g=rally({x:0,y:.3,z:1.6,vx:0,vy:3,vz:-9},'us');
assert.deepEqual([g.them,g.outcome.reason],[1,'Keluar meja']);
g=rally({x:0,y:.3,z:1.6,vx:0,vy:2.5,vz:-4},'us');
assert.deepEqual([g.us,g.outcome.reason],[1,'Tak terjangkau']);
g=rally({x:0,y:.3,z:-1.6,vx:0,vy:2.5,vz:4},'them');
assert.deepEqual([g.them,g.outcome.reason],[1,'Bola lolos']);

// Putaran atas menukik, putaran samping membelok, dan sasaran tetap tepat.
for(const [top,side] of [[0,0],[1,0],[-1,0],[0,1]]){
  const b={x:0,y:.3,z:-1.6,ax:0,g:9.8,bounced:false,since:0,by:'them',next:null};
  G.solve(b,.3,.9,.6,top,side);
  if(top)assert.equal(b.g>9.8,top>0);
  if(side)assert.ok(b.ax>0);
  assert.ok(predict(b),'bola sah harus bisa dipukul');
}
// Memukul saat bola masih jauh diabaikan, pukulan sedikit dini tetap kena.
g=match(1);
Object.assign(g.ball,{x:0,y:.3,z:-1.6,by:'them',bounced:false,since:0});
g.phase='rally';G.solve(g.ball,0,.9,.6,0,0);g.contact=predict(g.ball);
assert.equal(swing(g,{x:0,power:.4,top:.3,side:0},()=>.9),'cepat');
while(untilIdeal(g)>.3)advance(g,1/240,()=>.9);
assert.equal(swing(g,{x:0,power:.4,top:.3,side:0},()=>.9),'cepat-kena');
for(let i=0;i<60&&g.ball.by==='them';i++)advance(g,1/240,()=>.9);
assert.equal(g.ball.by,'us');
g=match(1);g.us=6;assert.ok(matchPoint(g));g.us=5;assert.ok(!matchPoint(g));
console.log('50 lawan bisa dikalahkan, laga '+Math.round(shortest)+' sampai '+Math.round(longest)+' detik, skor '+low+' sampai '+high+'.');
console.log('Servis, net, keluar, bola lolos, selisih dua, dan putaran lulus.');

const fs=require('node:fs'),vm=require('node:vm');
vm.runInNewContext(fs.readFileSync(require.resolve('../js/skins/tenis-meja'),'utf8'),{Supis:{skins:{define(id,data,preview){
  assert.equal(id,'tenis-meja');
  assert.deepEqual(Object.keys(data),['dasar','perak','safir','mahkota']);
  const c=new Proxy({},{get:(o,k)=>k in o?o[k]:/Gradient/.test(String(k))?()=>({addColorStop(){}}):()=>{}});
  for(const key of Object.keys(data))preview(c,160,120,key,1);
}}}});
console.log('Empat pratinjau toko lulus.');
