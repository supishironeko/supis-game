(function(){
  'use strict';
  const data={};
  function box(c,x,y,w,h,r,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function dot(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  // Arah lokomotif selalu ke kanan dalam koordinat lokal.
  function engine(c,s,color,t){
    c.save();
    if(s.palace)box(c,-55,-18,75,36,8,'#a6223e');
    if(s.night){
      const gl=c.createRadialGradient(21,0,0,21,0,46);
      gl.addColorStop(0,'#93ffffd0');gl.addColorStop(1,'#a2ffff00');
      dot(c,21,0,46,gl);
    }
    box(c,-39,-14,80,35,10,'#11253d65');
    for(const x of [-30,-13,10,25])box(c,x,-18,8,38,3,'#1a2537');
    box(c,-37,-17,74,34,9,'#152136');
    box(c,-34,-16,68,31,8,s.palace?'#e89813':color);
    box(c,-32,-15,60,4,3,'#ffffff8c');
    box(c,-32,9,63,5,2,'#670f304a');
    box(c,-36,-11,38,23,5,s.edge);
    box(c,-34,-9,34,18,5,s.roof);
    for(let x=-30;x<-4;x+=10){
      box(c,x,-7,6,14,2,s.night?'#fff3a0':'#1b425c');
      box(c,x,-6,5,4,1,'#c6f7ff9c');
    }
    if(s.steam){
      box(c,4,-12,25,24,7,'#313550');
      dot(c,19,0,9,'#101b30');dot(c,19,0,5,'#f8852f');dot(c,19,0,3,'#ffef75');
      for(let i=0;i<4;i++){
        const a=(t*.83+i*.25)%1;
        c.globalAlpha=(1-a)*.8;
        dot(c,16-58*a,-9-19*a+Math.sin(a*10)*4,4+a*7,'#fffdf1');
      }
      c.globalAlpha=1;
    }else{
      box(c,6,-11,17,22,6,s.edge);
      box(c,12,-10,9,20,5,s.night?'#71fff8':'#123c51');
      box(c,12,-9,4,14,3,'#ffffff80');
    }
    for(const y of [-9,9])dot(c,31,y,3,'#fffaa0');
    if(s.palace){
      c.fillStyle='#ffd946';c.beginPath();c.moveTo(-17,-16);c.lineTo(-29,-29);c.lineTo(-19,-25);
      c.lineTo(-16,-34);c.lineTo(-11,-25);c.lineTo(-2,-29);c.lineTo(-7,-16);c.fill();
      dot(c,-16,-23,3,'#ee4067');
    }
    c.restore();
  }
  data.dasar={engine,edge:'#fff2ce',roof:'#f4edc7'};
  data.perak={engine,edge:'#ffca75',roof:'#71331c',steam:true};
  data.safir={engine,edge:'#6ce6ff',roof:'#184993',night:true};
  data.mahkota={engine,edge:'#fff3a0',roof:'#ffce3b',palace:true};
  Supis.skins.define('kereta-kota',data,(c,w,h,id,time)=>{
    const s=data[id],t=Supis.reducedMotion?0:time;
    c.save();c.scale(w/240,h/180);
    box(c,0,0,240,180,0,s.night?'#082447':'#75ba8c');
    c.translate(120,90);c.rotate(-.3);
    const offset=t*45%26;
    for(let j=0;j<15;j++){
      const x=j*26-180-offset;
      for(const y of [-72,75]){
        dot(c,x,y,14,'#116754');dot(c,x,y-6,11,s.night?'#145e69':'#4b9e57');
        dot(c,x-3,y-11,6,s.night?'#179788':'#bcdd5e');
      }
      box(c,x,-37,11,74,2,'#60392b');
    }
    for(const y of [-23,23]){
      box(c,-180,y-5,360,10,1,'#20344d');
      box(c,-180,y-3,360,5,1,s.night?'#62ffff':'#ddd8b4');
    }
    c.scale(1.96,1.96);engine(c,s,'#ff4050',t);c.restore();
  });
})();
