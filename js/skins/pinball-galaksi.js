(function(){
  'use strict';
  const data={
    dasar:{a:'#47faff',b:'#ff4aa2',dark:'#39247a'},
    perak:{a:'#ffba43',b:'#ff4242',dark:'#872040',fire:true},
    safir:{a:'#68ffcb',b:'#59a8ff',dark:'#20528e'},
    mahkota:{a:'#ffda65',b:'#ef69ff',dark:'#61258f',nova:true}
  };
  Supis.skins.define('pinball-galaksi',data,(c,w,h,id,time)=>{
    const {a,b,dark}=data[id];
    c.save();c.fillStyle=dark;c.fillRect(0,0,w,h);c.scale(w/160,h/120);
    function disk(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
    for(let i=0;i<60;i++)disk(i*49%160,i*i*19%120,1,'white');
    for(const [x,y] of [[46,34],[114,34],[80,77]]){
      [a,'#09072b','white',dark,b].forEach((col,i)=>disk(x,y,26-i*4,col));
      for(let i=0;i<6;i++)disk(x+Math.sin(time+i*1.047)*20,y+Math.cos(time+i*1.047)*20,2,a);
    }
    disk(80+Math.sin(time)*48,98,9,'white');c.restore();
  });
})();
