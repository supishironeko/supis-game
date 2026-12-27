(function(){
  'use strict';
  const data={};
  for(const [id,base,light,line,glow] of [
    ['dasar','#de4819','#ffae43','#46172a','#ffd56a'],
    ['perak','#b81125','#ff7c13','#6b122c','#ff493a'],
    ['safir','#361a92','#15a3f4','#8cfaff','#ba87ff'],
    ['mahkota','#c87b12','#ffef85','#884517','#ffea62']
  ])data[id]={id,base,light,line,glow};
  function star(c,x,y,r){
    c.beginPath();c.moveTo(x,y-r);
    for(let i=1;i<8;i++){
      const a=i*Math.PI/4,v=i%2?r*.25:r;
      c.lineTo(x+Math.sin(a)*v,y-Math.cos(a)*v);
    }
    c.fill();
  }
  // Motif membungkus bola dan dipakai ulang di tampilan toko.
  function paint(c,w,h,s,t){
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,s.light);g.addColorStop(.53,s.base);g.addColorStop(1,s.light);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    if(s.id==='safir'||s.id==='mahkota'){
      c.fillStyle='#fffada';
      for(let i=0;i<85;i++)star(c,w*((.173*i+t*.061)%1),h*((.316*i)%1),(.012+.007*(i%4))*h);
    }
    for(let i=0;i<670;i++){
      c.fillStyle='#38181d35';c.fillRect(i*19%37*w/37,Math.floor(i/37)*h/18,1.5,1.5);
    }
    c.strokeStyle=s.line;c.lineWidth=h*.029;
    for(const n of [-1,0,1]){
      c.beginPath();
      for(let i=0;i<=128;i++){
        const k=i/128;
        c.lineTo(w*k,h*(.5+n*(.31+.16*Math.cos(k*4*Math.PI))));
      }
      c.stroke();
    }
    for(let j=0;j<2;j++){
      c.beginPath();c.moveTo(w*(.25+j*.5),0);c.lineTo(w*(.25+j*.5),h);c.stroke();
    }
  }
  for(const s of Object.values(data))s.paint=paint;
  Supis.skins.define('basket-bintang',data,(c,w,h,id,t)=>{
    const s=data[id],r=h*.32;
    c.save();
    c.fillStyle='#130f34';c.fillRect(0,0,w,h);
    c.fillStyle=s.glow;
    for(let i=0;i<24;i++){
      const x=w*((i*.315+t*.09)%1),y=h*((i*.617)%1);
      if(id==='perak'){
        c.beginPath();c.moveTo(x,y);c.lineTo(x+4,y-12);c.lineTo(x+6,y);c.fill();
      }else star(c,x,y,1+i%4);
    }
    c.translate(w*.5,h*.5);c.rotate(t*.65);
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
    c.translate(-r,-r);paint(c,2*r,2*r,s,t);
    const g=c.createRadialGradient(r*.66,r*.47,0,r,r,r);
    g.addColorStop(0,'#ffffffae');g.addColorStop(.45,'#ffffff00');g.addColorStop(1,'#1408209f');
    c.fillStyle=g;c.fillRect(0,0,r*2,r*2);c.restore();
  });
})();
