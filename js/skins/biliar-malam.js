(function(){
  'use strict';
  const data={
    dasar:{mid:'#0f986e',dark:'#033b38',rail:'#753628',metal:'#efc179',lamp:'#fff8c5'},
    perak:{mid:'#c72f53',dark:'#540929',rail:'#912f20',metal:'#ffc687',lamp:'#ff9532',ruby:true},
    safir:{mid:'#154e96',dark:'#120e44',rail:'#283b71',metal:'#5dfbff',lamp:'#46dfff',neon:true},
    mahkota:{mid:'#6e3097',dark:'#240b44',rail:'#9b661d',metal:'#ffe585',lamp:'#ffda71',gold:true}
  };
  const colors=['#fffbea','#ffbd08','#1454ed','#ff3039','#7525b9','#ff6c08','#128956','#95243c','#121421','#ffb905','#1258f3'];
  function paint(c,x,y,r,n,s,angle,turn){
    c.save();c.translate(x,y);
    c.fillStyle='#020a1466';c.beginPath();c.ellipse(1,r*.38,r*1.08,r*.95,0,0,7);c.fill();
    if(s.neon){
      c.strokeStyle='#89ffff';c.lineWidth=1.5;c.beginPath();c.arc(0,0,r+2,0,7);c.stroke();
    }
    c.beginPath();c.arc(0,0,r,0,7);c.clip();
    c.fillStyle=n>8?'#fff':colors[n];c.fillRect(-r,-r,2*r,2*r);
    if(n>8){
      c.save();c.rotate(angle);c.fillStyle=colors[n];c.fillRect(-r,-r*.61,2*r,r*1.22);c.restore();
    }
    if(s.gold){
      c.strokeStyle='#fff6ac99';c.lineWidth=1.6;
      for(let i=-2;i<=2;i++){
        c.beginPath();c.moveTo(-r,i*r*.55);c.bezierCurveTo(-r*.3,r,0,-r,r,i*r*.5);c.stroke();
      }
    }
    const grad=c.createRadialGradient(-.31*r,-.42*r,0,0,0,r);
    grad.addColorStop(0,'#ffffff88');grad.addColorStop(.49,'#ffffff00');grad.addColorStop(1,'#030715a8');
    c.fillStyle=grad;c.fillRect(-r,-r,2*r,2*r);
    c.rotate(turn);
    if(n){
      c.fillStyle='#fffef3';c.beginPath();c.arc(0,0,r*.56,0,7);c.fill();
      c.fillStyle='#0a1022';c.textAlign='center';c.textBaseline='middle';c.font='900 '+r*.91+'px Arial';c.fillText(n,0,.08*r);
    }
    c.fillStyle='#ffffffdd';c.beginPath();c.ellipse(-.4*r,-.57*r,.3*r,.105*r,-.48,0,7);c.fill();
    c.restore();
  }
  for(const s of Object.values(data))s.paint=paint;
  Supis.skins.define('biliar-malam',data,(c,w,h,id,t)=>{
    const s=data[id];
    const grad=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.62);
    grad.addColorStop(0,s.mid);grad.addColorStop(1,s.dark);
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    c.strokeStyle=s.rail;c.lineWidth=22;c.strokeRect(0,0,w,h);
    c.strokeStyle=s.metal;c.lineWidth=2;c.strokeRect(5,5,w-10,h-10);
    for(let i=0;i<4;i++)paint(c,w*(.2+i*.2),h*(.45+.11*Math.sin(i+t)),w*.096,[0,3,8,9][i],s,t,0);
  });
})();
