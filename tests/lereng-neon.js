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

// Turbo yang habis tepat di dalam rintangan tidak boleh membunuh pemain.
let ditembus=0;
for(let i=0;i<40;i++){
  const s=start(random), r=s.rows.find(row=>row.kind==='block');
  if(!r) continue;
  while(s.d<r.z-.6){ s.turbo=1; s.x=r.lane; step(s,0,dt); }
  assert(!s.dead);
  s.turbo=.001;
  while(s.d<r.z+1.3){ step(s,0,dt); assert(!s.dead,'Mati di dalam rintangan yang sudah ditembus turbo'); }
  ditembus++;
}
assert(ditembus>5);

// Dua jempol: jari yang dilepas tidak boleh membatalkan jari yang masih menahan.
const kode=require('node:fs').readFileSync(require.resolve('../js/games/lereng-neon'),'utf8').replace(/\r/g,'');
const awal=kode.indexOf('  canvas.onpointerdown='),akhir=kode.indexOf('  const keys=',awal);
assert(awal>0&&akhir>awal);
const sentuh=new Function('shell','canvas','s',
  'let pointer=null,dir=0,drag=false,anchor,origin;const fingers=new Map();'+kode.slice(awal,akhir)+'return ()=>[pointer,dir];');
const kanvas={clientWidth:400,setPointerCapture(){},getBoundingClientRect:()=>({left:0})};
const baca=sentuh({state:'playing'},kanvas,{x:0});
kanvas.onpointerdown({pointerId:1,clientX:50});
kanvas.onpointerdown({pointerId:2,clientX:350});
assert.deepEqual(baca(),[2,1]);
kanvas.onlostpointercapture({pointerId:1});
assert.deepEqual(baca(),[2,1]);
kanvas.onpointerdown({pointerId:3,clientX:50});
kanvas.onlostpointercapture({pointerId:3});
assert.deepEqual(baca(),[2,1],'Kendali kembali ke jari yang masih menahan');
kanvas.onlostpointercapture({pointerId:2});
assert.deepEqual(baca(),[null,0]);
console.log('Turbo habis di dalam rintangan dan kendali dua jempol lulus.');
