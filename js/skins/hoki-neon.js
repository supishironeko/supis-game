(function(){
  'use strict';
  const data={
    dasar:{id:'dasar',body:'#0b3f7a',top:'#18d9ff',dark:'#07203f',glow:'#2ff0ff',spark:['#2ff0ff','#ffffff']},
    perak:{id:'perak',body:'#571009',top:'#ff5a14',dark:'#260503',glow:'#ff6a1a',spark:['#ff7a1a','#ffd24a','#ff3510']},
    safir:{id:'safir',body:'#3f8fd8',top:'#c9f6ff',dark:'#114a8c',glow:'#9fe9ff',spark:['#ffffff','#a8ecff']},
    mahkota:{id:'mahkota',body:'#9a5a06',top:'#ffd23f',dark:'#4a1030',glow:'#ffd34a',spark:['#ffe58a','#ffffff','#ffb01f']}
  };
  // Lambang di atas pemukul, dilukis di lingkaran berjari-jari r. Dipakai juga sebagai tekstur di game.
  function emblem(c,r,s){
    const g=c.createRadialGradient(-r*.3,-r*.35,r*.05,0,0,r);
    g.addColorStop(0,'#ffffff');g.addColorStop(.22,s.top);g.addColorStop(1,s.body);
    c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);
    if(s.id==='perak'){
      c.strokeStyle='#ffe27a';c.lineWidth=r*.07;c.lineJoin='round';
      for(let i=0;i<7;i++){const a=i*.9;c.beginPath();c.moveTo(0,0);for(let k=1;k<5;k++)c.lineTo(Math.cos(a+Math.sin(i*3+k*2)*.3)*r*k*.26,Math.sin(a+Math.sin(i*3+k*2)*.3)*r*k*.26);c.stroke();}
      c.fillStyle='#3a0a05b0';for(let i=0;i<9;i++){c.beginPath();c.arc(Math.cos(i*2.4)*r*.66,Math.sin(i*2.4)*r*.66,r*.15,0,7);c.fill();}
    }else if(s.id==='safir'){
      c.strokeStyle='#ffffff';c.lineWidth=r*.075;c.lineCap='round';
      for(let i=0;i<6;i++){
        c.save();c.rotate(i*Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-r*.8);
        for(const y of [.36,.58]){c.moveTo(-r*.18,-r*(y+.15));c.lineTo(0,-r*y);c.lineTo(r*.18,-r*(y+.15));}
        c.stroke();c.restore();
      }
    }else if(s.id==='mahkota'){
      c.fillStyle='#6a1238';c.beginPath();c.arc(0,0,r*.74,0,7);c.fill();
      c.fillStyle='#ffe58a';c.beginPath();
      for(const [x,y] of [[-.45,.28],[-.54,-.24],[-.23,.04],[0,-.42],[.23,.04],[.54,-.24],[.45,.28]])c.lineTo(x*r,y*r);
      c.closePath();c.fill();c.fillStyle='#ff4a78';c.beginPath();c.arc(0,r*.12,r*.08,0,7);c.fill();
    }else{
      c.strokeStyle='#e9ffff';c.lineWidth=r*.09;
      for(const k of [.38,.68]){c.beginPath();c.arc(0,0,r*k,0,7);c.stroke();}
      c.fillStyle='#fff';c.beginPath();c.arc(0,0,r*.13,0,7);c.fill();
    }
  }
  for(const s of Object.values(data))s.emblem=emblem;
  Supis.skins.define('hoki-neon',data,(c,w,h,id,t)=>{
    const s=data[id],r=h*.25,cx=w*.44,cy=h*.56;
    c.save();
    const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#0a0b2a');bg.addColorStop(1,'#141a52');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.strokeStyle='#3a56ff55';c.lineWidth=1;
    for(let i=0;i<9;i++){c.beginPath();c.moveTo(w*i/8,0);c.lineTo(w*(i*1.5-2)/8,h);c.stroke();c.beginPath();c.moveTo(0,h*i/8);c.lineTo(w,h*i/8);c.stroke();}
    c.strokeStyle='#ff3fa4';c.lineWidth=h*.022;c.beginPath();c.moveTo(0,h*.12);c.lineTo(w,h*.12);c.stroke();
    const u=(t*.45)%1,px=w*(.72+.16*Math.sin(t*2)),py=h*(.3+.05*Math.cos(t*3));
    for(let i=0;i<9;i++){
      const k=i/9;c.globalAlpha=(1-k)*.6;c.fillStyle=s.spark[i%s.spark.length];
      const x=px+(cx-px)*k,y=py+(cy-py)*k,z=h*.045*(1-k*.6);
      if(id==='safir'){c.save();c.translate(x,y);c.rotate(k*3+t);c.fillRect(-z*.7,-z*.7,z*1.4,z*1.4);c.restore();}
      else{c.beginPath();c.arc(x,y,z,0,7);c.fill();}
    }
    c.globalAlpha=1;
    const halo=c.createRadialGradient(cx,cy,r*.6,cx,cy,r*2);halo.addColorStop(0,s.glow+'a0');halo.addColorStop(1,s.glow+'00');
    c.fillStyle=halo;c.fillRect(0,0,w,h);
    c.fillStyle=s.dark;c.beginPath();c.ellipse(cx,cy+r*.34,r*1.16,r*1.02,0,0,7);c.fill();
    c.fillStyle=s.body;c.beginPath();c.ellipse(cx,cy+r*.12,r*1.16,r*1.02,0,0,7);c.fill();
    c.strokeStyle=s.glow;c.lineWidth=h*.022;c.beginPath();c.ellipse(cx,cy+r*.08,r*1.06,r*.92,0,0,7);c.stroke();
    c.save();c.translate(cx,cy-r*.12);c.scale(1,.9);c.beginPath();c.arc(0,0,r*.72,0,7);c.clip();emblem(c,r*.72,s);c.restore();
    if(id==='perak'||id==='mahkota')for(let i=0;i<16;i++){
      const k=(u+i/16)%1,a=i*2.4;c.globalAlpha=1-k;c.fillStyle=s.spark[i%3];
      c.beginPath();c.arc(cx+Math.cos(a)*r*(1+k),cy+Math.sin(a)*r*(1+k)-k*h*.1,h*.014,0,7);c.fill();
    }
    c.globalAlpha=1;
    c.fillStyle='#ffffff';c.beginPath();c.ellipse(px,py,h*.085,h*.07,0,0,7);c.fill();
    c.strokeStyle='#ffe14a';c.lineWidth=h*.02;c.stroke();
    c.restore();
  });
})();
