'use strict';
const assert=require('node:assert/strict');
const {start,step,nudge,robot,ball,contact,rails}=require('../js/games/pinball-galaksi');
const dt=1/60;
let seed=21;
const ai={skill:.92,rand:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)};
const s=start(),zones=new Set();
let multi=false,jackpot=false;
for(let i=0;i<10800;i++){
  step(s,dt,...robot(s,ai));
  zones.add(s.planet);multi ||= s.balls.length>1;jackpot ||= s.msg==='JACKPOT';
  assert(s.balls.length<=3);
  for(const b of s.balls){
    assert(b.x>=33&&b.x<=407&&b.y>=46&&b.y<795);
    assert(b.stuck<=1.65);
    assert(b.y>=115||b.x+b.y>=149&&440-b.x+b.y>=149);
  }
}
console.log('180 detik',s.score,'poin',Math.floor(s.score/2500),'gold');
assert(s.time>=179.99,'Simulasi utama harus berjalan tiga menit penuh');
assert.equal(zones.size,3);assert(multi&&jackpot);
const idle=start();
for(let i=0;i<7200&&!idle.done;i++)step(idle,dt,false,false);
assert(idle.done);
const tilt=start();
for(let i=0;i<3;i++){
  nudge(tilt,1);for(let j=0;j<14;j++)step(tilt,dt,true,true);
}
assert(tilt.tilt>0);
for(const [x,y,u,v] of rails){
  const a=ball((x+u)/2,(y+v)/2,0,20);
  contact(a,x,y,u,v,17,.9);
  assert(Math.hypot(a.x-(x+u)/2,a.y-(y+v)/2)>=17);
}
console.log('Lulus dinding, multiball, misi, jackpot, tilt dan akhir ronde.');
assert(Math.floor(s.score/2500)>=15&&Math.floor(s.score/2500)<=30);
for(const n of [3,91,1231,61235]){
  seed=n;
  const g=start();
  for(let frame=0;frame<3600&&!g.done;frame++){
    step(g,dt,...robot(g,ai));
    for(const b of g.balls){
      assert(b.x>=33&&b.x<=407&&b.y>=46&&b.y<795);
      assert(b.stuck<=1.65);
      assert(b.y>=115||b.x+b.y>=149&&440-b.x+b.y>=149);
    }
  }
  assert(g.score>0);
}
console.log('Empat benih tambahan lulus.');
