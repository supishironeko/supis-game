(function(){
  'use strict';
  const data={
    dasar:{base:'#fffef1',patch:'#112041'},
    perak:{base:'#ffbb18',patch:'#f32a08',fire:true},
    safir:{base:'#b6fcff',patch:'#168be8',ice:true},
    mahkota:{base:'#ffdf65',patch:'#9d5414',gold:true}
  };
  function polygon(c,x,y,r){
    c.beginPath();
    for(let i=0;i<5;i++)c.lineTo(x+Math.sin(i*1.257)*r,y-Math.cos(i*1.257)*r);
    c.closePath();c.fill();
  }
  Supis.skins.define('adu-penalti',data,(c,w,h,id,t)=>{
    const s=data[id],r=.31*h;
    c.save();
    c.fillStyle='#0a2740';c.fillRect(0,0,w,h);
    c.fillStyle='#0d9164';c.fillRect(0,h*.52,w,h*.48);
    c.translate(w*.5,h*.5);
    if(id!=='dasar')for(let i=0;i<29;i++){
      c.fillStyle=i%2?s.base:s.patch;
      polygon(c,s.fire?-((i*31+t*90)%w)*.5:Math.cos(i)*r*1.5,Math.sin(i+t)*r*1.4,2+i%4);
    }
    c.rotate(-t);
    c.fillStyle=s.base;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.clip();
    c.fillStyle=s.patch;polygon(c,0,0,r*.42);
    for(let i=0;i<5;i++){c.rotate(1.257);polygon(c,0,-r*.96,r*.34);}
    const grad=c.createRadialGradient(-r*.4,-r*.4,0,0,0,r);
    grad.addColorStop(0,'#ffffffa0');grad.addColorStop(.53,'#ffffff00');grad.addColorStop(1,'#001024aa');
    c.fillStyle=grad;c.fillRect(-r,-r,r*2,r*2);
    c.restore();
  });
})();
