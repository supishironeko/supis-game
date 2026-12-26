(function(){
  'use strict';
  const data={};
  // Corak marmer yang sama untuk bola 3D dan etalase.
  function paint(c,w,h,t,skin) {
    c.fillStyle=skin.dark;
    c.fillRect(0,0,w,h);
    for(let i=0;i<22;i++) {
      c.beginPath();
      for(let x=0;x<=w;x+=2) {
        const a=x/w*Math.PI*2;
        c.lineTo(x,h*(i/18+.16*Math.sin(a+i*.24+t)+.07*Math.sin(3*a+i*.1-t)));
      }
      c.strokeStyle=i%3?skin.mid:skin.light;
      c.lineWidth=h*(i%3?.032:.01);
      c.stroke();
    }
    if(skin.stars) for(let i=0;i<160;i++) {
      c.fillStyle='#fff';
      c.fillRect((i*137.15)%w,(i*83.87)%h,2,2);
    }
  }
  ['dasar','perak','safir','mahkota'].forEach((key,i)=>{
    const [dark,mid,light]=[
      ['#22085b','#8734fa','#fba8ff'],['#69051f','#ee1735','#ffb680'],
      ['#023a84','#00a6ce','#abffff'],['#100b57','#7520b7','#ff83ea']
    ][i];
    data[key]={dark,mid,light,stars:i===3,water:i===2,paint};
  });
  Supis.skins.define('boling-kilau',data,(c,w,h,key,t)=>{
    const skin=data[key],r=h*.34;
    c.save();
    c.fillStyle='#090e32';c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);
    for(let i=-5;i<=5;i++){
      c.strokeStyle=skin.mid;c.beginPath();c.moveTo(i*w*.05,0);c.lineTo(i*w*.25,h/2);c.stroke();
    }
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
    c.translate(-r,-r);paint(c,2*r,2*r,t,skin);
    const glow=c.createRadialGradient(.6*r,.5*r,0,r,r,r);
    glow.addColorStop(0,'white');glow.addColorStop(.34,'#ffffff00');glow.addColorStop(1,'#030016cc');
    c.fillStyle=glow;c.fillRect(0,0,2*r,2*r);
    c.fillStyle='#100628';
    for(const [x,y] of [[1,.6],[1.3,.7],[1,.97]]){
      c.beginPath();c.arc(x*r,y*r,.105*r,0,7);c.fill();
    }
    c.restore();
  });
})();
