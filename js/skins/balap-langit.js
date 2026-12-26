(function(){
  'use strict';
  const skins={
    dasar:{body:'#ff3828',trim:'#fff5bd'},
    perak:{body:'#1474f7',trim:'#70fbff',trail:true},
    safir:{body:'#4923a7',trim:'#ef82ff',trail:true},
    mahkota:{body:'#ffad17',trim:'#fff9a2',wings:true,trail:true}
  };
  Supis.skins.define('balap-langit',skins,(c,w,h,id,t)=>{
    const skin=skins[id];
    c.save();c.scale(w/200,h/150);
    c.fillStyle='#428bde';c.fillRect(0,0,200,150);
    c.fillStyle='#283952';c.beginPath();c.moveTo(48,0);c.lineTo(152,0);c.lineTo(210,150);c.lineTo(-10,150);c.fill();
    for(let i=0;i<6;i++){
      const y=(t*110+i*30)%160;
      c.fillStyle='#74faff';c.fillRect(46-y*.31,y,5,18);c.fillRect(150+y*.31,y,5,18);
    }
    c.translate(100+Math.sin(t*2)*9,75);c.rotate(.08*Math.cos(t*2));
    function rect(x,y,a,b,color,r=4){
      c.fillStyle=color;c.beginPath();c.roundRect(x,y,a,b,r);c.fill();
    }
    for(const side of [-1,1]){
      for(const y of [-32,18])rect(side*25-6,y,12,22,'#080f24');
      if(skin.trail)rect(side*13-4,40,8,35+Math.sin(t*14)*6,skin.trim);
    }
    rect(-25,-46,50,96,skin.body,11);
    rect(-19,-27,38,52,'#142648',9);
    rect(-18,-13,36,27,skin.body);
    for(const side of [-1,1]){
      rect(side*6-2,-46,4,19,skin.trim);
      rect(side*6-2,-13,4,27,skin.trim);
      rect(side*16-6,-43,12,6,'#fff9c1');
    }
    const a=skin.wings?47:31;
    rect(-a,32,a*2,9,skin.trim);
    c.restore();
  });
})();
