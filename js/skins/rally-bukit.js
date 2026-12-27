(function(){
  'use strict';
  const data={};
  const colors=[
    ['#69d751','#14683e','#cbff75','#fff4bd'],
    ['#e89131','#99402b','#ffd26a','#ffea73'],
    ['#d7f9ff','#4282ce','#fff','#56ebff'],
    ['#ffb323','#a23a28','#fff49d','#ffe493']
  ];
  function panel(c,x,y,w,h,r,col){
    c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function circle(c,x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();
  }
  function wheel(c,x,y,t){
    c.save();c.translate(x,y);c.rotate(t);
    for(let j=0;j<12;j++){c.rotate(Math.PI/6);panel(c,-3.4,-18,6.8,6,1,'#131d2d');}
    circle(c,0,0,16,'#111729');circle(c,0,0,13,'#37405c');circle(c,0,0,10,'#afbad2');
    for(let j=0;j<5;j++){c.rotate(Math.PI*.4);circle(c,0,-6,2.25,'#212239');}
    circle(c,0,0,3,'#ffe0a3');c.restore();
  }
  function body(c,s,t){
    const {base,dark,trim}=s;
    if(s.id==='mahkota'){
      panel(c,-49,-66,3,62,1,'#ffe787');
      c.fillStyle='#ff3f5b';c.beginPath();c.moveTo(-46,-65);
      c.lineTo(-87,-62+Math.sin(t*9)*6);c.lineTo(-77,-53);c.lineTo(-86,-44+Math.sin(t*9)*6);
      c.lineTo(-46,-45);c.fill();circle(c,-61,-54,5,'#ffe047');
    }
    panel(c,-63,-18,17,37,5,'#182137');
    for(let j=0;j<5;j++)panel(c,-62,-16+j*7,15,4,2,'#3b4155');
    panel(c,-53,-16,109,33,6,'#19233b');panel(c,-49,-13,102,24,4,dark);
    panel(c,-49,-13,102,18,4,base);panel(c,-47,-13,99,4,2,trim);
    panel(c,-36,-40,61,34,5,'#1a273e');panel(c,-32,-36,52,25,2,'#9ee8f7');
    panel(c,-32,-32,52,21,2,'#4eb5c6');panel(c,-9,-36,4,25,1,'#213754');
    panel(c,-37,-42,63,7,3,dark);panel(c,-37,-42,63,3,2,trim);
    panel(c,-27,-45,15,5,2,'#292b46');panel(c,5,-45,15,5,2,'#292b46');
    panel(c,22,-35,4,23,1,'#1f3140');panel(c,-33,-9,56,20,3,dark);
    panel(c,-31,-8,53,17,2,base);panel(c,-26,-5,9,3,1,'#1b2835');
    circle(c,3,-24,10,'#512b30');circle(c,6,-23,8,'#ffba7a');
    panel(c,7,-27,9,4,2,'#1f1f35');panel(c,-5,-34,17,7,3,'#f95342');panel(c,-5,-30,22,3,1,'#ffc43b');
    panel(c,11,-20,11,7,3,'#252f42');
    for(const side of [-1,1]){
      const x=side*38;
      panel(c,x-20,1,40,9,4,'#1c2037');panel(c,x-19,0,38,4,2,trim);
    }
    panel(c,45,-9,12,10,3,'#402847');panel(c,49,-8,8,7,2,s.lamp);
    panel(c,-54,-9,8,8,2,'#ff4a3a');panel(c,53,7,9,7,2,'#b8c4d2');
    if(s.id==='safir'){
      const g=c.createLinearGradient(54,0,134,0);g.addColorStop(0,'#7bf8ffbc');g.addColorStop(1,'#66d4ff00');
      c.fillStyle=g;c.beginPath();c.moveTo(55,-8);c.lineTo(134,-25);c.lineTo(134,17);c.lineTo(55,-1);c.fill();
    }
    if(s.id==='mahkota'){
      c.fillStyle='#ffe378';c.beginPath();c.moveTo(-13,-45);c.lineTo(-16,-59);
      c.lineTo(-6,-53);c.lineTo(0,-64);c.lineTo(7,-53);c.lineTo(16,-59);c.lineTo(13,-45);c.fill();circle(c,0,-52,3,'#f43e60');
    }
  }
  ['dasar','perak','safir','mahkota'].forEach((id,i)=>{
    const [base,dark,trim,lamp]=colors[i];
    data[id]={id,base,dark,trim,lamp,wheel,body};
  });
  Supis.skins.define('rally-bukit',data,(c,w,h,id,t)=>{
    const s=data[id];
    c.save();c.fillStyle='#153054';c.fillRect(0,0,w,h);
    c.translate(w*.52,h*.58);c.scale(w/191,w/191);c.rotate(-.11);
    panel(c,-121,32,242,70,0,'#27213b');panel(c,-121,32,242,7,0,'#edaa52');
    if(id==='perak'||id==='safir')for(let i=0;i<18;i++){
      const p=(t*1.7+i*.618)%1;
      circle(c,-42-55*p,28-p*(i%5)*8,2+p*3,id==='safir'?'#d3ffff':'#fed669');
    }
    const y=Math.sin(t*6)*2;
    c.translate(0,y);body(c,s,t);c.translate(0,-y);
    wheel(c,-38,19,t*4);wheel(c,38,19,t*4);c.restore();
  });
})();
