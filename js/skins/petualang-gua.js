(function(){
  'use strict';
  const skins={
    dasar:{coat:'#f05232',hat:'#ffbc35',edge:'#ffe797'},
    perak:{coat:'#353257',hat:'#272543',edge:'#a394ff',shade:true},
    safir:{coat:'#437ca6',hat:'#8fbae3',edge:'#52fff1',robot:true},
    mahkota:{coat:'#ffb01b',hat:'#f54824',edge:'#fff58c',wings:true}
  };
  function draw(c,skin,x,y,face,t,run,air){
    c.save();c.translate(x,y);c.scale(face,1);
    c.lineJoin='round';c.strokeStyle='#150f2c';c.lineWidth=2;
    function shape(color,...a){
      c.fillStyle=color;c.beginPath();c.moveTo(a[0],a[1]);
      for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
      c.closePath();c.stroke();c.fill();
    }
    function box(x,y,w,h,r,fill){
      c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.stroke();c.fill();
    }
    const flap=Math.sin(t*13)*4;
    if(skin.wings){
      shape('#fc441f',-8,-16,-31,-19,-23,-23,-36,-34+flap,-17,-32,-26,-43+flap,-6,-34);
      shape('#ffce31',-7,-19,-23,-25,-15,-26,-24,-34,-9,-30);
    }
    shape(skin.coat,-5,-26,-25,-27+flap,-20,-21+flap,-28,-15+flap,-7,-18);
    const leg=air?5:run?Math.sin(t*19)*6:0;
    for(const k of [-1,1])box(-4+k*(6+leg),-10+(k===1&&air?-4:0),10,10,3,'#291c38');
    box(-10,-26,21,19,5,skin.coat);
    box(-14,-26,7,14,3,'#8e4f2e');
    box(-9,-17,19,4,1,'#442437');
    box(-2,-18,6,6,1,'#ffcf62');
    box(-13,-43,29,22,8,skin.shade||skin.robot?'#172238':'#ffbd7d');
    box(-5,-36,21,9,4,'#2c192c');
    for(const i of [-1,1])box(4+i*5,-34,3,5,1,skin.robot?skin.edge:'#fff7ce');
    box(-15,-49,30,14,6,skin.hat);
    box(-17,-41,36,5,2,skin.edge);
    box(2,-49,11,11,4,'#69402e');box(4,-47,7,7,3,'#fffeaf');
    if(skin.wings)shape('#ffd345',-9,-47,-12,-59,-3,-52,2,-62,7,-51,16,-58,13,-46);
    box(11,-23,10,7,3,skin.coat);
    box(17,-21,4,7,1,'#563a37');
    box(14,-17,10,13,3,'#ee8129');box(16,-15,6,8,2,'#ffffb5');
    c.restore();
  }
  for(const skin of Object.values(skins))skin.draw=draw;
  Supis.skins.define('petualang-gua',skins,(c,w,h,id,t)=>{
    const skin=skins[id];
    c.save();c.scale(w/200,h/150);
    const bg=c.createRadialGradient(110,72,4,110,72,125);
    bg.addColorStop(0,'#367886');bg.addColorStop(1,'#100e2c');
    c.fillStyle=bg;c.fillRect(0,0,200,150);
    for(let i=0;i<18;i++){
      c.fillStyle=i%2?'#51d5c9':'#2a6f8a';
      c.fillRect(i*14,125+Math.sin(i)*7,14,26);
    }
    c.translate(103,115);c.scale(1.6,1.6);
    if(skin.shade){c.globalAlpha=.3;draw(c,skin,-18,-5,1,t,true,true);c.globalAlpha=1;}
    if(skin.robot){c.strokeStyle=skin.edge;c.lineWidth=2;c.beginPath();c.moveTo(-50,-24);c.lineTo(-39,-14);c.lineTo(-36,-23);c.lineTo(-10,-13);c.stroke();}
    draw(c,skin,0,Math.sin(t*4)*3,1,t,true,false);c.restore();
  });
})();
