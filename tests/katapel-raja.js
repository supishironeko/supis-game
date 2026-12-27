'use strict';
const assert=require('node:assert/strict');
const {campaign,start,shot,step,magic,aimAt,ability}=require('../js/games/katapel-raja');
const dt=1/60;
function settle(g){
  for(let i=0;i<300&&g.phase==='flight';i++)step(g,dt);
  assert.notEqual(g.phase,'flight');
  for(const b of g.bodies)for(const k of ['x','y','a','vx','vy','spin'])assert(Number.isFinite(b[k]));
}
assert.equal(campaign.length,50);
const seen=new Set();
let stars=0;
for(const d of campaign){
  const g=start(d.level);
  assert.equal(d.boss,d.level%10===0);
  assert.equal(g.flags,g.bodies.filter(b=>b.type==='flag').length);
  const initial=JSON.stringify(g.bodies);
  for(let i=0;i<600;i++)step(g,dt);
  assert.equal(initial,JSON.stringify(g.bodies));
  for(const b of g.bodies){
    seen.add(b.type);
    assert.ok(b.y+b.h<=493);
    for(const a of g.bodies)if(a!==b)assert(Math.abs(a.x-b.x)>=a.w+b.w-.01||Math.abs(a.y-b.y)>=a.h+b.h-.01,'Balok bertumpuk '+d.level);
  }
  while(g.phase!=='end'){
    assert(shot(g,...aimAt(g)));
    assert(!shot(g,300,-500));
    settle(g);
  }
  assert.equal(g.flags,0,'Benteng '+d.level);
  assert.equal(g.stars,3,'Benteng '+d.level+' harus dapat tiga bintang');
  assert(g.score>=240);
  stars+=g.stars;
}
assert.equal(seen.size,5);
console.log('50 benteng stabil dan tuntas, '+stars+'/150 bintang, 5 benteng raksasa.');
for(const [level,skill] of [[1,0],[11,1],[21,2]]){
  const g=start(level);
  assert.equal(ability(g),skill);
  shot(g,220,-350);
  for(let i=0;i<9;i++)step(g,dt);
  magic(g);magic(g);
  assert.equal(g.charged,false);
  assert.equal(g.balls.length,[0,3,1][skill]);
  if(skill===2)assert(g.balls[0].vy>700);
  settle(g);
}
const miss=start(50);
assert(miss.ropes.length>0);
while(miss.phase!=='end'){shot(miss,120,-50);settle(miss);}
assert.equal(miss.stars,0);assert.equal(miss.score,0);
const barrel=start(10),target=barrel.bodies.find(b=>b.type==='powder');
shot(barrel,300,-450);
Object.assign(barrel.balls[0],{x:target.x,y:target.y});
step(barrel,dt);
assert(target.dead&&barrel.chain>1);
console.log('Tiga jurus, ledakan berantai, batas tembakan dan kekalahan lulus.');
