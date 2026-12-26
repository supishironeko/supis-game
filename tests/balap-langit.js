'use strict';
const assert=require('node:assert/strict');
const {campaign,start,step,driver,stars,score,rank}=require('../js/games/balap-langit');
assert.equal(campaign.length,50);
let min=Infinity,max=0;
for(const def of campaign){
  const s=start(def.level);
  let steer=0,hold=false,jumped=false;
  for(let i=0;!s.done&&i<8000;i++){
    if(i%6===0)[steer,hold]=driver(s,.96);
    step(s,1/60,steer,hold);
    jumped ||= !!s.air;
    for(const r of s.rivals)assert(Math.abs(r.d-s.d)>=4.39 || Math.abs(r.x-s.x)>=2.51);
  }
  min=Math.min(min,s.time);max=Math.max(max,s.time);
  assert.equal(stars(s),3,'Lomba '+def.level+' posisi '+rank(s)+' waktu '+s.time);
  assert(s.bumps<5 && s.boosts>5 && jumped);
  assert(s.time>=60&&s.time<=120);
  assert(score(s)>=2250&&score(s)<4650);
}
console.log('50 lomba bintang tiga, waktu',min.toFixed(1),max.toFixed(1));
for(const dir of [0,1]){
  const s=start(50);
  while(!s.done&&s.time<121)step(s,1/60,dir,false);
  assert(s.timeout && stars(s)===0 && Math.abs(s.time-120)<.001);
}
console.log('Batas dua menit berlaku saat diam dan terus ke kanan.');
