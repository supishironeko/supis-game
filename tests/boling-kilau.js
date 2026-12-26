'use strict';
const assert=require('node:assert/strict');
const {rack,launch,step,settle,plan,campaign,path}=require('../js/games/boling-kilau');
assert.equal(campaign.length,50);
assert.equal(path(0,1,7),1);
let failed=[], strikes=0;
for(const def of campaign) {
  const g=rack(def.level);
  assert.equal(def.boss,def.level%10===0);
  let stars=-1;
  while(stars<0) {
    launch(g,...plan(g),1);
    for(let t=0;t<360;t++) if(step(g,1/120)) break;
    stars=settle(g);
  }
  if(!stars) failed.push([def.level,g.pins.map(p=>p.x)]);
  if(stars===3) strikes++;
}
console.log('Strike',strikes);
assert.deepEqual(failed,[]);
const miss=rack(1);
for(let i=0;i<3;i++){
  launch(miss,3,1.8,0);
  while(!step(miss,1/120)) {}
  assert.equal(settle(miss),i===2?0:-1);
}
console.log('50 level tuntas, kalah teruji.');

const fs=require('node:fs');
const vm=require('node:vm');
const context={
  Supis:{skins:{define(id,data,preview){
    assert.equal(id,'boling-kilau');
    assert.deepEqual(Object.keys(data),['dasar','perak','safir','mahkota']);
    const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{
      get:(o,k)=>o[k]||(()=>{})
    });
    for(const key of Object.keys(data)) preview(ctx,160,120,key,1);
  }}}
};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/skins/boling-kilau'),'utf8'),context);
console.log('Empat pratinjau toko tanpa WebGL lulus.');
