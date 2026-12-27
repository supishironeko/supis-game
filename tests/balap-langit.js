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

// Balapan yang ditinggal, atau terus menempel di pinggir, hampir tidak menghasilkan gold (150 skor = 1 gold).
{
  const {start,step,score,driver}=require('../js/games/balap-langit');
  for(const level of [1,11,25,40,50]){
    const main=(kendali)=>{const s=start(level);while(!s.done)step(s,1/60,...kendali(s));return score(s);};
    const diam=main(()=>[0,false]),kanan=main(()=>[1,false]),jago=main(s=>driver(s,1));
    assert(diam<jago*.5,'Diam mendapat '+diam+' dari '+jago);
    assert(kanan<150,'Menempel di pinggir mendapat '+kanan);
  }
}
// Dua jari: yang dilepas tidak boleh membatalkan jari yang masih mengemudi.
{
  const kode=require('node:fs').readFileSync(require.resolve('../js/games/balap-langit'),'utf8').replace(/\r/g,'');
  const awal=kode.indexOf('  canvas.onpointerdown='),akhir=kode.indexOf('  const keys=',awal);
  assert(awal>0&&akhir>awal);
  const sentuh=new Function('shell','canvas','s','clamp',
    'let pointer=null,anchor,origin,aim,pressed;const fingers=new Map();'+kode.slice(awal,akhir)+'return ()=>pointer;');
  const kanvas={clientWidth:400,setPointerCapture(){}};
  const baca=sentuh({state:'playing'},kanvas,{x:0,time:0},(x,a,b)=>Math.max(a,Math.min(b,x)));
  kanvas.onpointerdown({pointerId:1,clientX:50});
  kanvas.onpointerdown({pointerId:2,clientX:350});
  kanvas.onlostpointercapture({pointerId:1});
  assert.equal(baca(),2);
  kanvas.onpointerdown({pointerId:3,clientX:350});
  kanvas.onlostpointercapture({pointerId:3});
  assert.equal(baca(),2);
  kanvas.onlostpointercapture({pointerId:2});
  assert.equal(baca(),null);
}
console.log('Gold saat ditinggal dan kendali dua jari lulus.');

// Satu simulasi dengan dua masukan. Kondisi finis harus sama di dua perangkat.
{
  const {race,advance,frameOf,readFrame}=require('../js/games/balap-langit');
  const leads=new Set();
  for(const seed of [0,8,21,38,45,49]){
    for(const skills of [[.32,.98],[.98,.32],[.66,.66]]){
      const host=race(seed),guest=race(seed);
      assert(host.every(r=>r.rivals.length===0&&r.total===r.def.length));
      let lead=null;
      for(let tick=0;tick<9000&&lead===null;tick++){
        lead=advance(host,1/60,host.map((s,i)=>driver(s,skills[i])));
        if(tick%30===0||lead!==null)assert(readFrame(guest,JSON.parse(JSON.stringify(frameOf(host)))));
      }
      assert.notEqual(lead,null);
      assert.deepEqual(frameOf(guest),frameOf(host));
      assert.equal(guest[lead<0?1:0].d>=host[0].total,true);
      assert(!readFrame(guest,[[NaN],[]]));
      leads.add(lead);
    }
  }
  assert(leads.has(1)&&leads.has(-1));
  const pair=race(3);
  for(const r of pair){r.d=r.total-.05;r.v=24;}
  assert.equal(advance(pair,1/60,[[0,false],[0,false]]),0);
  console.log('Duel Balap Langit lulus untuk kedua posisi, data tamu dan finis seri.');
}
