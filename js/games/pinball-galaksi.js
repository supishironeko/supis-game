(function(){
  'use strict';
  const id='pinball-galaksi',tau=Math.PI*2;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const planets=['MARS','VENUS','URANUS'];
  const missions=['3 BUMPER','2 TARGET','1 RAMPA'];
  const posts=[[144,189],[296,189],[220,292]];
  const targets=[[46,312],[46,361],[394,312],[394,361]];
  const rails=[[16,115,102,29],[102,29,338,29],[338,29,424,115],
    [16,115,16,604],[424,115,424,604],[16,604,105,688],[424,604,335,688],
    [73,556,123,603],[367,556,317,603],[76,556,80,598],[364,556,360,598],
    [76,598,123,603],[364,598,317,603],[90,435,127,397],[350,435,313,397]];
  function ball(x=388,y=530,vx=-60,vy=-1040){
    return {x,y,vx,vy,cool:0,anchorX:x,anchorY:y,stuck:0,trail:[]};
  }
  function start(){
    return {balls:[ball()],lives:3,score:0,save:8,time:0,tilt:0,heat:0,shake:0,
      flash:[],down:[],planet:0,hits:0,spin:0,f:[0,0],msg:'',label:0,done:false};
  }
  function nudge(s,dir){
    if(s.tilt||s.shake)return;
    s.shake=.21;s.heat+=1;
    if(s.heat>2.45){s.tilt=3;s.heat=0;s.msg='TILT';s.label=3;return;}
    for(const b of s.balls){b.vx+=dir*168;b.vy-=125;}
  }
  function paddle(i,f){
    const sign=i?-1:1,x=i?335:105,a=.46-f*.96;
    return [x,688,x+sign*Math.cos(a)*92,688+Math.sin(a)*92];
  }
  function contact(b,x,y,u,v,r,rebound,kick=0){
    const dx=u-x,dy=v-y;
    const t=clamp(((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
    const px=b.x-x-t*dx,py=b.y-y-t*dy,d=Math.sqrt(px*px+py*py);
    if(d>=r)return false;
    const nx=d?px/d:0,ny=d?py/d:-1;
    b.x+=nx*(r-d+.01);b.y+=ny*(r-d+.01);
    const speed=b.vx*nx+b.vy*ny;
    if(speed>=0&&!kick)return false;
    const impulse=Math.max(kick,-rebound*speed)-speed;
    b.vx+=nx*impulse;b.vy+=ny*impulse;
    return true;
  }
  function step(s,dt,left,right,sound=()=>{}){
    if(s.done)return;
    s.time+=dt;
    for(const k of ['tilt','save','shake','label'])s[k]=Math.max(0,s[k]-dt);
    s.heat=Math.max(0,s.heat-dt*.4);s.spin*=.97;
    const h=dt/6;
    function award(type,value){
      if(s.tilt)return;
      if(s.planet===type){
        value*=2;
        if(type===0)value+=s.hits*8;
        if(type===1)s.heat=0;
        if(type===2)s.save=Math.max(s.save,5);
      }
      s.score+=value;s.msg='+'+value;s.label=.58;sound('coin');
      if(type===s.planet && ++s.hits>=[3,2,1][type]){
        s.hits=0;s.planet=(type+1)%3;s.down=[];s.score+=180;
        s.msg='MULTIBALL';s.label=1.3;sound('powerup');
        if(s.balls.length<3)s.balls.push(ball(52,480,100,-990));
        s.save=Math.max(s.save,3);
      }
    }
    for(let j=0;j<6;j++){
      const up=[left&&!s.tilt,right&&!s.tilt];
      for(let i=0;i<2;i++)s.f[i]=clamp(s.f[i]+h*(up[i]?15:-9),0,1);
      const flaps=s.f.map((f,i)=>paddle(i,f));
      for(const b of s.balls){
        b.cool=Math.max(0,b.cool-h);
        const dx=220-b.x,dy=459-b.y,r=dx*dx+dy*dy;
        if(r<10000){b.vx+=dx*9*h;b.vy+=dy*9*h;}
        b.vy+=940*h;
        const scale=Math.min(1,1110/(Math.sqrt(b.vx*b.vx+b.vy*b.vy)||1));
        b.vx*=scale;b.vy*=scale;
        const prev=b.y;
        b.x+=b.vx*h;b.y+=b.vy*h;
        if(r<400&&!b.cool){
          const multi=s.balls.length>1;
          b.vy=-925;b.vx=b.x<220?252:-252;b.cool=.6;
          award(-1,multi?475:40);
          if(multi&&!s.tilt){s.msg='JACKPOT';s.label=1.2;}
        }
        if(prev>=245&&b.y<245&&(b.x<94||b.x>346)&&!b.cool){
          b.vy=-820;b.cool=.28;award(2,48);s.ramp=s.time;
        }
        if((prev-363)*(b.y-363)<0&&Math.abs(dx)<45&&!b.cool){
          s.spin=15;award(-1,16);b.cool=.16;
        }
        for(const a of rails)contact(b,...a,17,.84);
        for(let i=0;i<3;i++){
          const [x,y]=posts[i];
          if(contact(b,x,y,x,y,47,.95,640)){
            s.flash[i]=s.time;award(0,22);
          }
        }
        for(let i=0;i<4;i++){
          const [x,y]=targets[i];
          if(!s.down[i]&&contact(b,x,y-13,x,y+13,21,.91,360)){
            s.down[i]=true;award(1,34);
            if(s.down.filter(Boolean).length===4)s.down=[];
          }
        }
        for(let i=0;i<2;i++){
          const a=flaps[i],hot=up[i]&&s.f[i]<1&&b.y<Math.max(688,a[3])+4;
          if(contact(b,...a,23,.61,hot?845:0)&&hot){
            b.vy=-Math.max(795,Math.abs(b.vy));b.vx+=i?-88:88;sound('hit');
          }
        }
        b.x=clamp(b.x,33,407);b.y=Math.max(46,b.y);
        if(Math.abs(b.x-b.anchorX)+Math.abs(b.y-b.anchorY)>62){
          b.anchorX=b.x;b.anchorY=b.y;b.stuck=0;
        }else if((b.stuck+=h)>1.65){
          Object.assign(b,ball(b.x<220?388:52,521,b.x<220?-105:105,-1050));
        }
      }
      for(let i=0;i<s.balls.length;i++)for(let k=0;k<i;k++){
        const p=s.balls[i],q=s.balls[k],x=p.x-q.x,y=p.y-q.y,d=x*x+y*y;
        if(d>0&&d<484){
          const v=((q.vx-p.vx)*x+(q.vy-p.vy)*y)/d;
          if(v>0){p.vx+=v*x;p.vy+=v*y;q.vx-=v*x;q.vy-=v*y;}
        }
      }
      s.balls=s.balls.filter(b=>b.y<795);
      if(!s.balls.length){
        if(!s.save&&!--s.lives){s.done=true;return;}
        s.msg=s.save?'BOLA AMAN':'BOLA BARU';s.label=1.1;
        if(!s.save)s.save=7;
        s.balls.push(ball(54,510,105+Math.sin(s.time)*52,-1030));sound('orbit-power');
      }
    }
  }
  function robot(s,ai){
    return [0,1].map(i=>s.balls.some(b=>b.vy>0&&b.y>645+(1-ai.skill)*60&&b.y<751&&
      Math.abs(b.x-(i?277:163))<75&&ai.rand()<ai.skill**3*.46));
  }
  if(typeof window==='undefined'){module.exports={step,start,nudge,robot,ball,paddle,contact,rails};return;}
  const S=window.Supis;
  let s,skin,action=[false,false],offset=0,paint=true;
  const touches=new Map();
  function reset(){
    s=start();touches.clear();action=[false,false];offset=0;wear();hud();
  }
  function wear(){skin=S.skins.data(id);paint=true;}
  const shell=S.mount({id,pausable:true,hud:[{id:'score',label:'Skor',value:0},{id:'lives',label:'Bola',value:3},{id:'zone',label:'Planet',value:'MARS'}],
    onReady:reset,onStart:reset,onPause:()=>touches.clear()});
  const short=()=>innerHeight<650&&innerWidth>550;
  const view=S.canvas(shell.stage,440,short()?610:800,'Meja pinball. Tekan sisi kiri atau kanan.');
  const {canvas,ctx:c}=view;
  document.addEventListener('supis:skin',wear);
  window.addEventListener('resize',()=>{view.setSize(440,short()?610:800);offset=0;});
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing')return;
    canvas.setPointerCapture(e.pointerId);
    const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width;
    touches.set(e.pointerId,{i:x<.5?0:1,x:e.clientX});S.sound.play('click');
  };
  canvas.onpointermove=e=>{
    const t=touches.get(e.pointerId);
    if(t&&Math.abs(t.x-e.clientX)>36){nudge(s,Math.sign(e.clientX-t.x));t.x=e.clientX;}
  };
  canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
  shell.onKey((code,info)=>{
    if(!info.repeat&&code==='Space')nudge(s,s.balls[0].x<220?1:-1);
    return ['ArrowLeft','ArrowRight','KeyA','KeyD','Space'].includes(code);
  });
  function hud(){
    shell.setHud('score',s.score);shell.setHud('lives',s.lives);shell.setHud('zone',planets[s.planet]);
  }
  function update(dt){
    if(!S.bot){
      action=[shell.keys.has('ArrowLeft')||shell.keys.has('KeyA'),shell.keys.has('ArrowRight')||shell.keys.has('KeyD')];
      for(const t of touches.values())action[t.i]=true;
    }
    step(s,dt,...action,n=>S.sound.play(n));hud();
    for(const b of s.balls){b.trail.push([b.x,b.y]);if(b.trail.length>8)b.trail.shift();}
    const target=clamp(Math.max(0,...s.balls.map(b=>b.y))-300,0,800-view.h);
    offset+=(target-offset)*(S.reducedMotion?1:.13);
    if(s.done)shell.finish({result:'over',score:s.score,title:'Orbit berakhir',message:S.formatNumber(s.score)+' poin. Kejar jackpot saat multiball!'});
  }

  const bg=document.createElement('canvas');bg.width=880;bg.height=1600;
  const pen=bg.getContext('2d');pen.scale(2,2);
  function disk(g,x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  }
  function line(g,[x,y,u,v],w,color){
    g.lineCap='round';g.lineWidth=w;g.strokeStyle=color;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function ring(g,x,y,r,w,color){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,tau);g.stroke();
  }
  function text(g,msg,x,y,size,color){
    g.font='900 '+size+'px system-ui';g.textAlign='center';g.fillStyle=color;g.fillText(msg,x,y);
  }
  function background(){
    const g=pen,{a,b,dark}=skin;
    const grad=g.createRadialGradient(220,249,2,220,316,465);
    grad.addColorStop(0,dark);grad.addColorStop(.78,'#100e34');grad.addColorStop(1,'#04081d');
    g.fillStyle=grad;g.fillRect(0,0,440,800);
    for(let i=0;i<490;i++)disk(g,(i*139.72)%440,(i*i*91.74)%800,i%4*.47,i%3?'#ffffff77':a);
    for(let i=0;i<9;i++)ring(g,220,459,65+i*22,1,a+'40');
    for(let i=0;i<2;i++){
      g.save();if(i){g.translate(440,0);g.scale(-1,1);}
      line(g,[66,265,66,150],47,'#01091e');
      line(g,[66,265,66,150],40,dark);
      for(let j=0;j<4;j++){
        const y=157+j*28;
        line(g,[52,y+10,66,y],5,a);line(g,[66,y,80,y+10],5,a);
      }
      for(let j=0;j<7;j++){
        const x=67+j*18,y=636+j*16;
        disk(g,x,y,6,'#060c24');disk(g,x,y,3,'#ffffbc');
      }
      g.restore();
    }
    for(const a1 of rails){
      line(g,a1,24,'#07091c');line(g,a1,16,b);line(g,a1,10,dark);line(g,a1,3,'#fff5f1');
    }
    const sun=g.createLinearGradient(0,50,0,210);sun.addColorStop(0,'#ffef81');sun.addColorStop(1,b);
    disk(g,220,151,94,sun);
    g.save();g.beginPath();g.arc(220,151,94,0,tau);g.clip();
    for(let i=0;i<9;i++)line(g,[122,147+11*i,320,147+11*i],2+i*.75,dark);
    g.restore();
    g.save();g.translate(220,148);g.rotate(-.25);
    g.beginPath();g.ellipse(0,0,146,31,0,0,Math.PI);g.strokeStyle='#fff3af';g.lineWidth=7;g.stroke();g.restore();
    line(g,[144,100,296,100],42,'#090c29');
    text(g,'GALAKSI',220,111,33,'#fffbe2');
    for(const [x,y] of posts){
      disk(g,x,y+7,43,'#060920');ring(g,x,y,40,4,a);ring(g,x,y,34,4,'#fff');
      disk(g,x,y,31,dark);ring(g,x,y,24,3,b);
    }
    for(let i=0;i<14;i++)ring(g,220,459,23+i*2.5,3,i%2?a+'55':b+'66');
    disk(g,220,459,26,'#030218');ring(g,220,459,25,3,'#fff2c3');
    if(!S.bot)text(g,'JACKPOT',220,535,22,'#ffdc60');
    for(const x of [81,359]){
      disk(g,x,494,29,dark);ring(g,x,494,28,3,b);
      text(g,'✦',x,505,32,'#fffab9');
    }
    paint=false;
  }
  function draw(){
    if(!s)return;
    if(paint)background();
    const {a,b,dark}=skin,light=[a,b,'#ffed71'][s.planet];
    c.save();c.translate(0,-offset);
    c.drawImage(bg,0,0,440,800);
    const t=S.reducedMotion?0:s.time;
    for(let i=0;i<3;i++){
      const [x,y]=posts[i],active=!S.reducedMotion&&s.time-s.flash[i]<.2;
      disk(c,x,y,20,active?'white':light);
      text(c,'✦',x,y+10,29,dark);
      for(let j=0;j<8;j++)disk(c,x+Math.sin(t+j*tau/8)*37,y+Math.cos(t+j*tau/8)*37,3,'#ffffff');
    }
    targets.forEach(([x,y],i)=>{
      line(c,[x,y-13,x,y+13],18,s.down[i]?'#323858':s.planet===1?'#ffdf5e':b);
      if(!s.down[i])line(c,[x,y-9,x,y+9],4,'white');
    });
    for(let i=0;i<12;i++){
      const r=31+i*2;
      disk(c,220+Math.cos(t*3+i*.55)*r,459+Math.sin(t*3+i*.55)*r,3+i*.16,light);
    }
    const len=37*(S.reducedMotion?1:Math.cos(s.spin));
    line(c,[220-len,363,220+len,363],12,'#ffbc42');disk(c,220,363,9,'white');
    line(c,[143,573,297,573],41,'#080a24');
    const compact=canvas.clientWidth<310;
    if(!S.bot)text(c,compact?missions[s.planet]:planets[s.planet]+' · '+missions[s.planet],220,580,compact?22:16,light);
    for(let i=0;i<[3,2,1][s.planet];i++)disk(c,208+i*12,602,4,i<s.hits?'#ffde64':'#655d97');
    for(let i=0;i<2;i++){
      const p=paddle(i,s.f[i]);
      line(c,p,31,'#05051b');line(c,p,24,light);line(c,p,12,'#fff8ed');disk(c,p[0],p[1],7,dark);
    }
    if(!S.bot)text(c,s.tilt?'TILT':s.label?s.msg:s.save?'AMAN '+Math.ceil(s.save)+' dtk':'◀    TEKAN    ▶',220,656,22,'#ffe773');
    if(!S.reducedMotion&&s.msg==='JACKPOT'&&s.label&&skin.nova){
      for(let i=0;i<48;i++)disk(c,220+Math.sin(i*6.7)*(1.2-s.label)*190,459+Math.cos(i*6.7)*(1.2-s.label)*190,4,i%2?b:a);
    }
    for(const ball of s.balls){
      if(!S.reducedMotion)ball.trail.forEach(([x,y],i)=>disk(c,x,y,i+1,(skin.fire?'#ff7940':light)+'88'));
      const {x,y}=ball;
      const metal=c.createRadialGradient(x-4,y-5,0,x,y,12);
      metal.addColorStop(0,'white');metal.addColorStop(.48,'#e7fcff');metal.addColorStop(.76,'#596696');metal.addColorStop(1,'#d4fcff');
      disk(c,x,y+4,13,'#04051e');disk(c,x,y,12,metal);
    }
    c.restore();
  }
  shell.loop(update,draw);
  shell.bot((dt,ai)=>{action=robot(s,ai);});
  shell.ready();
})();
