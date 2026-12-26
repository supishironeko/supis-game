'use strict';
const assert=require('node:assert/strict');
const {start,step,height,score,steer}=require('../js/games/lereng-neon');
let seed=21;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const dt=1/60;
const crash=start(random);
while(crash.d<40&&!crash.dead)step(crash,0,dt);
assert(crash.dead);
const close=start(random);
close.x=2;
while(close.d<37)step(close,0,dt);
assert.equal(close.charge,1);
assert.equal(close.bonus,16);
const perfect={level:'hard',rand:()=>1};
const kinds=new Set();
for(let i=0;i<30;i++){
  const s=start(random);
  let air=0,turbo=false;
  for(let j=0;j<10800;j++){
    step(s,steer(s,perfect),dt);
    assert(!s.dead);
    air=Math.max(air,height(s));
    turbo ||= s.turbo>0;
    kinds.add(s.rows[0].kind);
    if(j===7199 || j===10799) assert(Math.floor(score(s)/120)>=15 && Math.floor(score(s)/120)<=30);
  }
  assert(turbo && air>2 && s.gems>100);
}
assert.equal(kinds.size,6);
console.log('Lulus 30 lintasan 180 detik, 6 jenis, turbo, lompatan, tabrakan dan gold.');
