'use strict';
const assert=require('node:assert/strict');
const {campaign,rack,targets,options,plan,rivalShot,strike,tick}=require('../js/games/biliar-malam');
assert.equal(campaign.length,50);
function finish(g){
  for(let i=0;i<500&&g.phase!=='aim'&&g.phase!=='end';i++)tick(g,1/60);
  assert.ok(['aim','end'].includes(g.phase));
}
const failed=[];
for(const d of campaign){
  let g;
  for(let attempt=0;attempt<32;attempt++){
  g=rack(d.level);
  let seed=313*d.level;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  assert.equal(d.boss,d.level%10===0);
  for(const a of g.balls)for(const b of g.balls)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=26);
  for(let i=0;i<24&&g.phase!=='end';i++){
    if(g.turn){
      const rival=rivalShot(g,rand);
      strike(g,rival.a,rival.power);finish(g);continue;
    }
    const opts=options(g);
    const p=opts[(i+attempt)%3===0&&attempt>0?1:0]||plan(g);assert.ok(targets(g).includes(p.p));
    strike(g,p.a,Math.min(1,p.power+(attempt%4)*.04),attempt===0?0:Math.sign(Math.sin(attempt*3+i)));
    finish(g);
  }
  if(g.stars)break;
  }
  if(!g.stars)failed.push(d.level);
  else assert.ok(g.score>=150&&g.stars<=3);
}
assert.deepEqual(failed,[]);
console.log('50 meja tuntas, termasuk 5 bos.');

const edge=rack(1);
edge.balls.splice(1);
Object.assign(edge.balls[0],{x:50,y:39});
strike(edge,-Math.PI/2,.25);
for(let i=0;i<15;i++)tick(edge,1/60);
assert.ok(!edge.balls[0].out&&edge.balls[0].vy>0,'Bola wajib memantul di luar mulut lubang');
function trace(follow,side){
  const g=rack(1);
  Object.assign(g.balls[0],{x:150,y:180});
  Object.assign(g.balls[1],{x:240,y:180});
  strike(g,0,.5,follow,side);
  for(let i=0;i<18;i++)tick(g,1/60);
  return g.balls[0];
}
assert.ok(trace(1,0).vx>0&&trace(-1,0).vx<0);
assert.ok(trace(0,1).vy>0&&trace(0,-1).vy<0);
const miss=rack(1);
while(miss.phase!=='end'){strike(miss,0,.1);finish(miss);}
assert.equal(miss.stars,0);
console.log('Bantalan, tiga putaran dan batas pukulan lulus.');

for(const level of [4,8,10,20,30,40,50]){
  const duel=rack(level);
  strike(duel,0,.1);finish(duel);
  assert.equal(duel.turn,1);
  const shot=rivalShot(duel,()=>.53);
  strike(duel,shot.a,shot.power);finish(duel);
  assert.equal(duel.used,1);
}
const fs=require('node:fs');
const vm=require('node:vm');
const context={Supis:{skins:{define(id,data,preview){
  assert.equal(id,'biliar-malam');
  assert.deepEqual(Object.keys(data),['dasar','perak','safir','mahkota']);
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{
    get:(o,k)=>o[k]||(()=>{})
  });
  for(const key of Object.keys(data))preview(ctx,160,120,key,1);
}}}};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/skins/biliar-malam'),'utf8'),context);
console.log('Giliran lawan duel dan empat pratinjau toko lulus.');
