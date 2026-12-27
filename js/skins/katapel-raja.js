(function(){
  'use strict';
  const data={};
  const colors=[
    ['#2e2546','#8c95ad','#ecf6ff','#bde9fc'],
    ['#58102e','#ed341e','#ffe473','#ff7b23'],
    ['#174e8e','#4acefa','#eeffff','#70f5ff'],
    ['#953912','#ffaf18','#fff9a8','#ffe85f']
  ];
  function paint(c,s,x,y,r,time){
    c.save();c.translate(x,y);c.rotate(time);
    const g=c.createRadialGradient(-.38*r,-.44*r,0,0,0,r);
    g.addColorStop(0,s.high);g.addColorStop(.55,s.mid);g.addColorStop(1,s.deep);
    c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,7);c.fill();
    c.lineWidth=Math.max(1,r*.12);c.strokeStyle=s.high;c.stroke();
    c.fillStyle=s.high;
    if(s.kind===3){
      c.beginPath();c.moveTo(0,-.8*r);c.lineTo(-.5*r,.12*r);c.lineTo(0,.12*r);
      c.lineTo(-.12*r,.79*r);c.lineTo(.52*r,-.24*r);c.lineTo(.14*r,-.24*r);c.fill();
    }else if(s.kind){
      for(let i=0;i<6;i++){
        c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(r*.18,-r*.48);
        c.lineTo(0,-r*.92);c.stroke();
      }
    }else{
      c.fillStyle='#ffffff90';c.beginPath();c.ellipse(-r*.33,-r*.44,r*.31,r*.15,-.53,0,7);c.fill();
    }
    c.restore();
  }
  ['dasar','perak','safir','mahkota'].forEach((id,kind)=>{
    const [deep,mid,high,glow]=colors[kind];
    data[id]={kind,deep,mid,high,glow,paint};
  });
  Supis.skins.define('katapel-raja',data,(c,w,h,id,t)=>{
    const s=data[id],r=h*.23;
    c.save();c.fillStyle='#181937';c.fillRect(0,0,w,h);
    c.translate(w*.55,h*.48);
    for(let i=0;i<20;i++){
      const p=(i*.617+t*.78)%1,x=-r*(.5+p*2.6),y=r*(Math.sin(i*37)*.74+p*.5);
      c.fillStyle=i%3?s.glow:s.high;c.globalAlpha=1-p;
      if(s.kind===3){
        c.strokeStyle=s.glow;c.beginPath();c.moveTo(x,y);c.lineTo(x-7,y+7);c.lineTo(x,y+4);c.lineTo(x-4,y+12);c.stroke();
      }else if(s.kind===2){c.beginPath();c.moveTo(x,y-r*.26);c.lineTo(x+4,y+5);c.lineTo(x-4,y+2);c.fill();}
      else{c.beginPath();c.arc(x,y,s.kind===1?1+r*.28*(1-p):2,0,7);c.fill();}
    }
    c.globalAlpha=1;paint(c,s,0,0,r,t*2);c.restore();
  });
})();
