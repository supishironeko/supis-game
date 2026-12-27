'use strict';
const assert=require('node:assert/strict');
const {campaign,start,hoop,shoot,plan,step,wind}=require('../js/games/basket-bintang');
const dt=1/180;
function flight(g,a,p){
  shoot(g,a,p);
  const ball=g.ball;
  shoot(g,0,0);assert.equal(g.ball,ball);
  for(let i=0;i<500&&g.ball;i++)step(g,dt);
  assert(!g.ball);return ball;
}
assert.equal(campaign.length,50);
let total=0,min=Infinity,max=0;
for(const d of campaign){
  const g=start(d.level);
  assert.equal(d.boss,d.level%10===0);
  const first=hoop(g);
  for(let n=0;!g.done&&n<15;n++){
    for(let i=0;i<137;i++)step(g,dt);
    const [aim,power]=plan(g);
    assert.ok(Math.abs(aim)<=2.1&&Math.abs(power)<=1.35,'Jangkauan '+d.level);
    const b=flight(g,aim,power);
    assert(b.hit,'Laga '+d.level+' lemparan '+n);
    if(n===2)assert(b.extra);
  }
  if(d.boss)assert.notEqual(first.y,hoop(g).y);
  if(d.level>=14)assert.notEqual(wind(g),0);
  assert.equal(g.stars,3);
  assert(g.made===d.target&&g.combo===d.target);
  min=Math.min(g.score,min);max=Math.max(g.score,max);
  total+=g.stars;
}
console.log('50 lapangan, 5 final, '+total+' bintang, skor '+min+' sampai '+max);
const miss=start(1);
while(!miss.done)flight(miss,2.1,-1.35);
assert.equal(miss.stars,0);
assert.equal(miss.left,0);
let rim=false,board=false;
for(let i=-12;i<=12;i++){
  const b=flight(start(1),0,i/10);
  rim ||= b.rim;board ||= b.board;
}
assert(rim&&board);
console.log('Ring, papan, angin, kombo, bonus dan kekalahan lulus.');
for(const mistakes of [1,2]){
  const g=start(1);
  for(let i=0;i<mistakes;i++)flight(g,2.1,-1.35);
  while(!g.done)flight(g,...plan(g));
  assert.equal(g.stars,3-mistakes);
}
const bank=start(1);
assert(flight(bank,0,1).board&&bank.made===1);
assert.equal(bank.combo,0);
assert(flight(bank,0,.35).rim&&bank.made===2);
assert.equal(bank.combo,0);
assert.equal(bank.score,200);
for(const d of campaign){
  for(let i=0;i<16;i++){
    const g=start(d.level);
    g.t=i*.33;g.used=i%8;
    assert(flight(g,...plan(g)).hit,'Bidikan bergerak gagal di '+d.level);
  }
}
console.log('Pantulan masuk, nilai bintang dan 800 fase gerak lulus.');
