'use strict';
const assert=require('node:assert/strict');
const H=require('../js/games/hoki-neon');
const {campaign,match,step,think,W,L,PR,MR,TIME}=H;
assert.equal(campaign.length,50);
assert.equal(new Set(campaign.map(d=>d.name)).size,50);
assert.deepEqual(campaign.filter(d=>d.boss).map(d=>d.level),[10,20,30,40,50]);
const random=seed=>()=>((seed=seed*16807%2147483647)/2147483647);
let gap=0;
function check(g){
  for(const p of g.pucks){
    for(const k of ['x','z','vx','vz'])assert.ok(Number.isFinite(p[k]),k);
    if(p.out>0)continue;
    assert.ok(Math.abs(p.x)<=W-PR+1e-6,'keping menembus sisi');
    assert.ok(Math.abs(p.z)<=L+PR,'keping menembus ujung');
    for(const m of [g.mallets.us,g.mallets.them])gap=Math.max(gap,PR+MR-Math.hypot(p.x-m.x,p.z-m.z));
  }
  assert.ok(g.mallets.us.z>0&&g.mallets.them.z<0,'pemukul tetap di sisinya');
}
// Pemain dengan kecepatan dan kesalahan wajar.
const player={move:1.5,react:.11,err:.06,attack:.92,bank:.25,home:.74};
function play(level,seed,q){
  const g=match(level),rand=random(seed*7919+level*313),st={t:0,x:0,z:.7,v:1,strike:0,miss:0},calls=[];
  let frames=0,goals=0;
  for(let i=0;i<9;i++)rand();
  while(g.phase!=='end'){
    assert.ok(frames++<60*500,'laga harus selesai');
    for(let i=0;i<5;i++){if(q)think(g,'us',q,st,1/300,rand);step(g,1/300,q?st:{x:.5,z:.9,v:1},rand);}
    check(g);
    for(const e of g.events){if(e.type==='goal')goals++;if(e.type==='call'||e.type==='cast')calls.push(e);}
    g.events.length=0;
  }
  assert.equal(goals,g.us+g.them,'tiap gol dihitung satu kali');
  assert.equal(g.stars>0,g.us>g.them);
  calls.forEach((e,i)=>{if(e.type==='cast')assert.ok(calls[i-1].type==='call'&&calls[i-1].move===e.move,'jurus diumumkan dulu');});
  return {g,time:frames/60};
}
let low=1e9,high=0,short=999,long=0;
for(const d of campaign){
  let win=null;
  for(let seed=1;seed<=9&&!win;seed++){const r=play(d.level,seed,player);if(r.g.stars)win=r;}
  assert.ok(win,d.level+' '+d.name+' harus bisa dikalahkan');
  low=Math.min(low,win.g.score);high=Math.max(high,win.g.score);short=Math.min(short,win.time);long=Math.max(long,win.time);
}
for(const l of [1,12,25,38,50])assert.equal(play(l,3,null).g.stars,0,'diam saja harus kalah');
console.log('50 jagoan bisa dikalahkan, laga '+Math.round(short)+' sampai '+Math.round(long)+' detik, skor '+low+' sampai '+high+'.');
// Pemukul digerakkan liar dan keping dihantam sekeras mungkin di semua jenis arena.
for(const l of [1,7,17,20,25,30,35,40,45,49,50]){
  const g=match(l),rand=random(l*77+5);
  let want={x:0,z:.5,v:3.4};
  for(let f=0;f<60*50&&g.phase==='main';f++){
    if(f%4===0){const p=g.pucks[Math.floor(rand()*g.pucks.length)];want=rand()<.6?{x:p.x,z:p.z,v:3.4}:{x:(rand()*2-1)*W,z:rand()*L,v:3.4};}
    for(let i=0;i<8;i++)step(g,1/480,want,rand);
    check(g);g.events.length=0;
  }
}
assert.ok(gap<.006,'keping masuk ke pemukul '+gap);
// Keping diam di sudut tidak pernah macet.
{
  const g=match(1),rand=random(9);let moved=false;
  Object.assign(g.pucks[0],{x:W-PR,z:L-PR,vx:0,vz:0,side:1});
  for(let i=0;i<300*9;i++){step(g,1/300,{x:-.4,z:.2,v:1},rand);if(Math.hypot(g.pucks[0].vx,g.pucks[0].vz)>.3)moved=true;}
  assert.ok(moved);
}
// Batas waktu: unggul menang, seri menjadi gol emas.
{
  const g=match(1);g.us=2;g.them=1;g.play=TIME;step(g,1/300,{x:0,z:.8},()=>.5);assert.equal(g.phase,'gol');assert.ok(g.stars>0);
  const h=match(1);h.play=TIME;step(h,1/300,{x:0,z:.8},()=>.5);assert.ok(h.gold&&h.phase==='main'&&H.deciding(h));
}
console.log('Fisika, sudut, jurus bos, batas waktu, dan gol emas lulus. Celah terbesar '+(gap*1000).toFixed(1)+' mm.');
const fs=require('node:fs'),vm=require('node:vm');
vm.runInNewContext(fs.readFileSync(require.resolve('../js/skins/hoki-neon'),'utf8'),{Supis:{skins:{define(id,data,preview){
  assert.equal(id,'hoki-neon');assert.deepEqual(Object.keys(data),['dasar','perak','safir','mahkota']);
  const c=new Proxy({},{get:(o,k)=>k in o?o[k]:/Gradient/.test(String(k))?()=>({addColorStop(){}}):()=>{}});
  for(const key of Object.keys(data))preview(c,160,120,key,1);
}}}});
console.log('Empat pratinjau toko lulus.');
