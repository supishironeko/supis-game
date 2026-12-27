'use strict';
const assert=require('node:assert/strict');
const {campaign,board,layout,choices,trace,schedule,solve,start,tap,dispatch,step,rating}=require('../js/games/kereta-kota');
assert.equal(campaign.length,50);
assert.equal(new Set(campaign.map(d=>JSON.stringify(layout(d)))).size,50);
assert.equal(new Set(campaign.map(d=>d.name)).size,50);

// Pembanding terpisah: enumerasi seluruh orientasi, lalu semua waktu keberangkatan.
// Tidak memakai solve, schedule, atau trace milik permainan.
function exhaustive(city){
  const {cells,starts,ends}=city;
  const rails=cells.filter(c=>c?.masks.length>1),dirs=[-6,1,6,-1];
  let minimum=Infinity;
  function enumerate(list,index,cost,done){
    if(cost>=minimum)return;
    if(index===list.length){done(cost);return;}
    const tile=list[index],old=tile.state,n=choices(tile);
    for(let j=0;j<n;j++){
      tile.state=(old+j)%n;
      enumerate(list,index+1,cost+j,done);
    }
    tile.state=old;
  }
  enumerate(rails,0,0,cost=>{
    const paths=[];
    for(let k=0;k<starts.length;k++){
      const path=[starts[k]];
      let d=Math.log2(cells[starts[k]].masks[0]);
      while(path.length<37){
        const from=path.at(-1),n=from+dirs[d],tile=cells[n];
        if(!tile || path.includes(n)||tile.kind==='start'||Math.abs(from%6-n%6)>1)return;
        const enter=1<<((d+2)%4),bits=tile.masks[tile.state];
        if(!(bits&enter))return;
        path.push(n);
        if(tile.kind==='end')break;
        if(bits!==15)d=Math.log2(bits^enter);
      }
      if(path.at(-1)!==ends[k])return;
      paths.push(path);
    }
    enumerate(starts.map(n=>cells[n]),0,cost,total=>{
      const occupied=new Set();
      for(let k=0;k<paths.length;k++){
        for(const [j,n] of paths[k].entries()){
          const tick=j+cells[starts[k]].state,key=tick*36+n;
          if(occupied.has(key))return;
          occupied.add(key);
        }
      }
      minimum=Math.min(minimum,total);
    });
  });
  return minimum;
}
function run(g){
  dispatch(g);
  for(let i=0;i<1800&&g.phase!=='end'&&g.phase!=='edit';i++)step(g,1/60);
}
let min=Infinity,max=0,signals=0;
for(const def of campaign){
  const city=board(def.level),initial=JSON.stringify(city),plan=solve(city);
  assert.equal(JSON.stringify(city),initial);
  for(const path of layout(def)){
    assert.equal(path.length,new Set(path).size);
    for(const [j,n] of path.entries()){
      assert(n>=0&&n<36);
      if(city.cells[n].kind==='cross'){
        assert.equal(path[j-1]+path[j+1],2*n,'Perlintasan harus lurus');
      }
    }
  }
  assert.equal(def.boss,def.level%10===0);
  assert(plan.length>0);
  assert.equal(exhaustive(city),plan.length,'Langkah minimum di '+def.level);
  min=Math.min(min,plan.length);max=Math.max(max,plan.length);
  const g=start(def.level);
  for(const n of plan)assert(tap(g,n));
  assert.equal(schedule(g.city).error,'');
  assert.equal(solve(g.city).length,0);
  run(g);assert.equal(g.phase,'end');assert.equal(g.stars,3);
  assert.equal(g.arrivals,g.city.starts.length);assert(g.score>=360&&g.score<2400);
  if(plan.some(n=>city.starts.includes(n))){
    signals++;
    const bad=start(def.level);
    for(const n of plan)if(!city.starts.includes(n))tap(bad,n);
    assert.equal(schedule(bad.city).error,'Tabrakan');
    run(bad);assert.equal(bad.mistakes,1);
    assert.equal(bad.phase,'edit');assert.equal(bad.time,0);
    for(const n of solve(bad.city))tap(bad,n);
    run(bad);assert.equal(bad.stars,2);
  }else assert(!def.boss);
  if(def.boss)assert(city.starts.length>=3);
  for(let k=0;k<city.starts.length;k++)assert.equal(trace(g.city,k).path.at(-1),city.ends[k]);
}
assert(signals>=20);
const fail=start(1);
for(let i=0;i<3;i++)run(fail);
assert.equal(fail.phase,'end');assert.equal(fail.stars,0);
assert.equal(rating(10,6),1);
assert.equal(rating(6,6),3);
assert.equal(rating(9,6),2);
console.log('50 kota tuntas optimal, '+min+' sampai '+max+' langkah, '+signals+' konflik sinyal, 5 jam sibuk.');
