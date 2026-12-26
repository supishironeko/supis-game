(function(){
  'use strict';
  const data={};
  function make(id,base,a,b,count,ribbon=false){
    data[id]={base,colors:[a,b],count,ribbon,paint(c){
      c.fillStyle=base;c.fillRect(0,0,512,256);
      c.fillStyle=a;
      if(id==='perak'){
        for(let i=0;i<26;i++){
          c.beginPath(); c.moveTo(i*21,0);
          for(let j=0;j<10;j++) c.lineTo(i*21+Math.sin(i+j*74)*24,j*30);
          c.lineWidth=i%3+3;c.strokeStyle=i%2?a:b;c.stroke();
        }
      } else {
        for(let y of [62,172]){
          c.fillRect(0,y,512,15);
          c.fillStyle=b; c.fillRect(0,y+19,512,5);
        }
        for(let x=0;x<512;x+=64){
          c.beginPath();c.moveTo(x,128);c.lineTo(x+12,103);c.lineTo(x+24,128);c.lineTo(x+12,153);c.fill();
        }
      }
    }};
  }
  make('dasar','#e0edff','#566e9e','#94b7de',0);
  make('perak','#420e21','#ff4819','#ffbf41',24);
  make('safir','#5647d3','#37ffe1','#f494ff',16,true);
  make('mahkota','#ffbc28','#fff08e','#fffde9',32);
  Supis.skins.define('lereng-neon',data,(c,w,h,id,time)=>{
    const skin=data[id],r=h*.265;
    c.save();c.fillStyle='#190e39';c.fillRect(0,0,w,h);
    c.translate(w*.56,h*.5);c.rotate(-.3);
    for(let i=0;i<skin.count;i++){
      c.fillStyle=skin.colors[i%2];
      c.fillRect(-r*(1+(i*.61+time)%1*2),r*Math.sin(i*31)*.8,skin.ribbon?r:3,3);
    }
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
    c.save();c.rotate(time*1.6);c.scale(r/128,r/128);c.translate(-256,-128);skin.paint(c);c.restore();
    const g=c.createRadialGradient(-r*.4,-r*.48,0,0,0,r);
    g.addColorStop(0,'white');g.addColorStop(.37,'#ffffff00');g.addColorStop(.9,'#18022b99');g.addColorStop(1,'#9ffaff');
    c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
  });
})();
