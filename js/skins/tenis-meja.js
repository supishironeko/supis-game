(function(){
  'use strict';
  const data={
    dasar:{id:'dasar',rubber:'#e0242f',deep:'#8d0d21',edge:'#1c1420',wood:'#d99a55',grip:'#7d3b22',glow:'#ffd27a',shine:20},
    perak:{id:'perak',rubber:'#262c3a',deep:'#0a0d15',edge:'#39e6ff',wood:'#59657a',grip:'#161b27',glow:'#5af2ff',shine:70},
    safir:{id:'safir',rubber:'#1470e8',deep:'#06286f',edge:'#a8f4ff',wood:'#8fc9e8',grip:'#0f3f86',glow:'#6fe3ff',shine:55},
    mahkota:{id:'mahkota',rubber:'#ffbf2e',deep:'#a85806',edge:'#fff3b0',wood:'#7c2140',grip:'#56122d',glow:'#ffe06a',shine:90}
  };
  // Gambar karet bet. Dipakai toko dan tekstur di dalam game.
  function face(c,r,s){
    const g=c.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r*1.15);
    g.addColorStop(0,s.rubber);g.addColorStop(.55,s.rubber);g.addColorStop(1,s.deep);
    c.fillStyle=g;c.fillRect(-r*1.1,-r*1.1,r*2.2,r*2.2);
    if(s.id==='perak'){
      for(let y=-11;y<11;y++)for(let x=-11;x<11;x++){
        c.fillStyle=(x+y)%2?'#ffffff12':'#00000038';c.fillRect(x*r*.1,y*r*.1,r*.1,r*.1);
      }
      c.strokeStyle=s.glow;c.lineWidth=r*.055;
      for(const k of [-.32,0,.32]){c.beginPath();c.moveTo(-r,k*r+r*.5);c.lineTo(-r*.1,k*r);c.lineTo(r,k*r-r*.5);c.stroke();}
    }else if(s.id==='safir'){
      for(let i=0;i<6;i++){
        c.strokeStyle=i%2?'#c9fbffb0':'#49b8ff99';c.lineWidth=r*(.09-i*.008);c.beginPath();
        for(let x=-10;x<=10;x++)c.lineTo(x*r*.1,(i-2.5)*r*.33+Math.sin(x*.62+i*.8)*r*.1);
        c.stroke();
      }
    }else if(s.id==='mahkota'){
      c.fillStyle='#fff6c4';c.beginPath();
      for(const [x,y] of [[-.46,.26],[-.54,-.24],[-.24,.02],[0,-.42],[.24,.02],[.54,-.24],[.46,.26]])c.lineTo(x*r,y*r);
      c.closePath();c.fill();c.fillRect(-r*.46,r*.33,r*.92,r*.1);
      c.fillStyle='#e0243f';for(const x of [-.26,0,.26]){c.beginPath();c.arc(x*r,r*.17,r*.06,0,7);c.fill();}
    }else{
      c.strokeStyle='#ffffff30';c.lineWidth=r*.05;c.beginPath();c.arc(0,0,r*.62,0,7);c.stroke();
    }
    c.fillStyle='#ffffff20';
    c.beginPath();c.ellipse(-r*.34,-r*.44,r*.44,r*.2,-.6,0,7);c.fill();
  }
  for(const s of Object.values(data))s.face=face;
  Supis.skins.define('tenis-meja',data,(c,w,h,id,t)=>{
    const s=data[id],r=h*.27;
    c.save();
    const bg=c.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#0c2a4a');bg.addColorStop(1,'#0a5b78');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.fillStyle='#1277a5';c.beginPath();c.moveTo(w*.1,h);c.lineTo(w*.27,h*.66);c.lineTo(w*.73,h*.66);c.lineTo(w*.9,h);c.fill();
    c.strokeStyle='#eaffff';c.lineWidth=Math.max(1,h*.014);
    c.beginPath();c.moveTo(w*.1,h);c.lineTo(w*.27,h*.66);c.lineTo(w*.73,h*.66);c.lineTo(w*.9,h);c.moveTo(w*.5,h*.66);c.lineTo(w*.5,h);c.stroke();
    const bx=w*(.73+.04*Math.sin(t*2)),by=h*(.3+.05*Math.sin(t*4));
    if(id==='perak')for(let i=0;i<6;i++){
      c.strokeStyle=i%2?'#5af2ff66':'#ffffff55';c.lineWidth=h*.012;
      c.beginPath();c.moveTo(bx,by+(i-2.5)*h*.018);c.lineTo(w*.06,h*(.62+i*.035));c.stroke();
    }
    if(id==='safir')for(let i=0;i<3;i++){
      const k=(t*.6+i/3)%1;
      c.globalAlpha=1-k;c.strokeStyle='#a8f4ff';c.lineWidth=h*.014;
      c.beginPath();c.ellipse(w*.72,h*.82,w*.16*k+2,h*.07*k+1,0,0,7);c.stroke();
    }
    c.globalAlpha=1;
    if(id==='mahkota')for(let i=0;i<22;i++){
      const a=i*2.4+t*.7,d=r*(1.25+.5*Math.sin(i*5+t*2));
      c.fillStyle=i%3?'#ffe06a':'#fff8d6';
      c.fillRect(w*.42+Math.cos(a)*d,h*.45+Math.sin(a)*d,h*.022,h*.022);
    }
    c.translate(w*.42,h*.45);c.rotate(-.42+.05*Math.sin(t*2));
    c.fillStyle=s.grip;c.beginPath();c.roundRect(-r*.17,r*.8,r*.34,r*1.06,r*.12);c.fill();
    c.fillStyle=s.wood;c.beginPath();c.moveTo(-r*.5,r*.78);c.lineTo(r*.5,r*.78);c.lineTo(r*.17,r*1.2);c.lineTo(-r*.17,r*1.2);c.fill();
    c.fillStyle=s.edge;c.beginPath();c.arc(0,0,r*1.05,0,7);c.fill();
    c.save();c.beginPath();c.arc(0,0,r*.97,0,7);c.clip();face(c,r,s);c.restore();
    c.restore();
    const ball=c.createRadialGradient(bx-h*.02,by-h*.025,0,bx,by,h*.075);
    ball.addColorStop(0,'#ffffff');ball.addColorStop(.6,'#fff1d2');ball.addColorStop(1,'#e8a24a');
    c.fillStyle=ball;c.beginPath();c.arc(bx,by,h*.07,0,7);c.fill();
  });
})();
