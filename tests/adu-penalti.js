'use strict';
const assert=require('node:assert/strict');
const {campaign,match,shoot,dive,tick,position}=require('../js/games/adu-penalti');
assert.equal(campaign.length,50);
assert.equal(new Set(campaign.map(d=>d.name)).size,50);
function play(level,win){
  const g=match(level);
  let seed=level*313;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  let n=0;
  while(g.phase!=='end'&&n++<9000){
    if(g.phase==='aim')shoot(g,{x:win?(-g.team.keeper||1)*3:4,y:1.9,curve:1,power:1},rand);
    if(g.phase==='run'&&g.time>1&&win)dive(g,Math.sign(g.shot.x));
    tick(g,1/60,rand);
  }
  assert.equal(g.phase,'end');
  assert.equal(g.team.boss,level%10===0);
  return g;
}
for(const d of campaign){
  const g=play(d.level,true);
  assert.ok(g.stars>0&&g.stars<=3,d.name);
  assert.equal(g.saves,g.round);
  assert.equal(g.score,(g.saves+g.us)*60);
  assert.equal(play(d.level,false).stars,0);
}
assert.equal(position({x:2,y:1,power:1,curve:1},.5).x,1.95);
console.log('50 laga menang dan kalah, 5 final, lengkungan dan skor lulus.');

const fs=require('node:fs');
const vm=require('node:vm');
const context={Supis:{skins:{define(id,data,preview){
  assert.equal(id,'adu-penalti');
  assert.deepEqual(Object.keys(data),['dasar','perak','safir','mahkota']);
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{
    get:(o,k)=>o[k]||(()=>{})
  });
  for(const key of Object.keys(data))preview(ctx,160,120,key,1);
}}}};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/skins/adu-penalti'),'utf8'),context);
console.log('Empat pratinjau toko lulus.');
