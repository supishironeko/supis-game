'use strict';
const assert=require('node:assert/strict');
const {campaign,start,step,road,driver,score}=require('../js/games/rally-bukit');
assert.equal(campaign.length,50);
const dt=1/60;
let min=Infinity,max=0,minScore=Infinity,maxScore=0,air=0;
for(const d of campaign){
  const s=start(d.level);
  assert.equal(d.boss,d.level%10===0);
  const events=new Set();
  const observe=e=>events.add(e);
  assert.equal(score(s),0);
  step(s,dt,{gas:false,brake:false});
  assert.equal(s.time,0);
  let cmd;
  for(let i=0;i<7200&&!s.done;i++){
    if(i%5===0)cmd=driver(s);
    step(s,dt,cmd,observe);
    assert(s.wheels.every(p=>p.length>=12&&p.length<=36));
    assert(Number.isFinite(s.y+s.x+s.a+s.w)&&s.gas>=0&&s.gas<=100);
    air=Math.max(air,s.air);
  }
  assert.equal(s.stars,3,'Lomba '+d.level+': '+s.reason);
  assert(s.won&&s.x>=d.end);
  assert(events.has('upgrade')&&events.has('fuel')&&events.has('coin'));
  assert.equal(s.boost,3);
  min=Math.min(s.time,min);max=Math.max(s.time,max);
  minScore=Math.min(score(s),minScore);maxScore=Math.max(score(s),maxScore);
  assert(score(s)>=2250&&score(s)<4650);
}
assert(air>.7);
console.log('50/50 bukit, 150 bintang, durasi',min.toFixed(1),max.toFixed(1),'detik, skor',minScore,maxScore);
function drive(level,gas,brake){
  const s=start(level);
  step(s,dt,{gas:true});
  for(let i=0;i<6600&&!s.done;i++)step(s,dt,{gas,brake});
  return s;
}
assert.equal(drive(1,false,true).reason,'Bensin habis');
assert.equal(drive(50,false,true).reason,'Tersapu longsor');
assert.equal(drive(10,true,false).reason,'Jip terbalik');
const flip=drive(44,true,false);
assert(flip.won&&flip.flips>=1);
const course=start(20);
const bridge=course.features.find(f=>f.bridge);
const initial=road(course,bridge.ox+1052);
course.time=1;
assert.notEqual(road(course,bridge.ox+1052),initial);
assert(course.features.some(f=>f.rock));
console.log('Suspensi, salto, jembatan, batu, bensin, longsor, putaran dan peningkatan mesin lulus.');
