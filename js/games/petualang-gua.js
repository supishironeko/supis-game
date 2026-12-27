(function(){
  'use strict';
  const ID='petualang-gua';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const chapters=['Lumut Biru','Tambang Bara','Istana Beku','Rimba Senyap','Kubah Bintang'];
  const rooms=['Pintu','Sungai','Parit','Lorong','Menara','Jantung','Pilar','Harta','Jurang','Penjaga'];
  const campaign=Array.from({length:50},(_,i)=>{
    const level=i+1,chapter=Math.floor(i/10),boss=level%10===0;
    return {level,chapter,boss,name:rooms[i%10]+' '+chapters[chapter],
      goal:(boss?'Kabur dari penjaga. ':'')+'Ambil tiga kunci lalu masuki gerbang dalam 90 detik.'};
  });
  function build(def){
    const {chapter,level,boss}=def;
    const count=24+chapter*2+level%4+(boss?2:0),blocks=[];
    let x=0,y=320;
    for(let i=0;i<count;i++){
      const pattern=(i*7+level*3)%13;
      const wall=level>=6 && i>2 && i<count-2 && pattern===2;
      const dash=level>=3 && i>1 && i<count-1 && !wall && (pattern===6 || (chapter>=2 && pattern===9));
      const trap=i>1 && i<count-1 && (pattern%4===0 || (chapter>=3 && pattern===3));
      const key=[Math.floor(count*.24),Math.floor(count*.55),count-3].includes(i);
      const w=trap?430:245+((i*19+level*11)%49);
      const gap=wall?82:dash?220:70+((level*7+i*11)%38);
      const b={i,x,y,w,end:x+w,gap,wall,dash,key,trap,
        saw:trap&&level>=12&&i%2===0,secret:i>0&&!trap&&!key&&pattern===1};
      blocks.push(b);
      x+=w+gap;
      y=wall?y-171:320+Math.round(36*Math.sin(level+i*2.1));
    }
    return blocks;
  }
  function start(level){
    const def=campaign[level-1],blocks=build(def);
    return {def,blocks,x:62,y:320,vx:0,vy:0,facing:1,wall:0,lock:0,ground:blocks[0],
      dash:0,ready:true,coyote:.11,buffer:0,time:0,keys:0,gems:0,secrets:0,
      end:blocks.at(-1).end-75,front:62,hearts:3,checkpoint:0,inv:0,
      beast:-480,done:false,won:false,reason:'',jumps:0,kicks:0,dashes:0};
  }
  const score=s=>Math.floor((s.front-62)*.145)+s.keys*150+s.gems*18+s.secrets*100+(s.won?360:0);
  const stars=s=>!s.won?0:s.hearts===3 && s.gems>=s.blocks.length*.65?3:s.hearts>=2?2:1;
  const sawOffset=(b,t)=>b.saw?Math.sin(t*3.4+b.i)*22:0;
  function hurt(s,reason,sound){
    sound('hit');s.hearts--;
    if(!s.hearts){s.reason=reason;s.done=true;return;}
    const b=s.blocks[s.checkpoint];
    s.x=b.x+43;s.y=b.y;s.vx=s.vy=s.wall=s.dash=s.buffer=s.lock=0;
    s.ground=b;s.ready=true;s.inv=1;s.beast=Math.min(s.beast,s.x-285);
  }
  function step(s,dt,input,sound=()=>{}){
    if(s.done)return;
    s.time+=dt;
    if(s.time>=90-1e-7){s.done=true;s.reason='Waktu habis';return;}
    if(s.def.boss){
      s.beast+=dt*(146+s.def.chapter*10);
      if(s.beast>s.x-25 && !s.inv){hurt(s,'Penjaga menangkapmu',sound);return;}
    }
    s.inv=Math.max(0,s.inv-dt);s.lock=Math.max(0,s.lock-dt);
    s.coyote=s.ground ? .115 : Math.max(0,s.coyote-dt);
    s.buffer=input.jump ? .14 : Math.max(0,s.buffer-dt);
    if(s.buffer && (s.coyote || s.wall)){
      if(s.wall&&!s.coyote){
        s.vx=-s.wall*204;s.lock=.107;s.kicks++;
      }
      s.vy=-610;s.buffer=s.coyote=s.dash=0;s.ground=null;s.jumps++;sound('click');
    }
    if(input.dir&&!s.lock)s.facing=input.dir;
    if(input.dash && s.ready){
      s.dash=.16;s.ready=false;s.dashes++;s.vy=0;s.ground=null;sound('fishDash');
    }
    if(s.dash){
      s.vx=s.facing*645;s.dash=Math.max(0,s.dash-dt);
      if(!s.dash)s.vx=s.facing*230;
    }else{
      if(!s.lock)s.vx+=clamp(input.dir*230-s.vx,-dt*2200,dt*2200);
      s.vy=Math.min(s.wall&&input.dir===s.wall?95:820,s.vy+1450*dt);
    }
    const prev=s.x,foot=s.y;
    s.x=Math.max(12,s.x+s.vx*dt);s.wall=0;s.ground=null;
    for(const b of s.blocks){
      if(b.x>s.x+15)break;
      if(b.end<s.x-15||foot<=b.y+.01)continue;
      if(prev+11<=b.x+.01&&s.x+11>=b.x){s.x=b.x-11;s.wall=1;}
      if(prev-11>=b.end-.01&&s.x-11<=b.end){s.x=b.end+11;s.wall=-1;}
      if(s.wall){s.vx=s.dash=0;break;}
    }
    s.y+=s.vy*dt;
    for(const b of s.blocks){
      if(b.x>s.x+10)break;
      if(s.x-10>=b.end)continue;
      if(foot<=b.y+.01&&s.y>=b.y&&s.vy>=0){
        s.ground=b;s.y=b.y;s.vy=0;s.ready=true;s.checkpoint=b.i;
      }
      if(b.trap && !s.inv && Math.abs(s.x-b.x-220-sawOffset(b,s.time))<30 && s.y>b.y-35){
        hurt(s,'Terkena jebakan',sound);return;
      }
      const item=b.x+b.w*.55;
      if(!b.taken && Math.abs(item-s.x)<25 && s.y<=b.y+4 && (b.key||s.y>b.y-145)){
        b.taken=true;s.gems++;if(b.key)s.keys++;sound(b.key?'powerup':'coin');
      }
      if(b.secret&&!b.found && Math.abs(s.x-b.x-110)<30 && Math.abs(s.y-b.y+111)<32){
        b.found=true;s.secrets++;sound('streak');
      }
    }
    s.front=Math.max(s.front,s.x);
    if(s.y>625){hurt(s,'Terjatuh ke jurang',sound);return;}
    if(s.x>=s.end){
      if(s.keys===3){s.won=s.done=true;}
      else s.x=s.end;
    }
  }
  // Keputusan hanya berupa arah dan ketukan, tanpa mengubah fisika.
  function navigate(s){
    const b=s.blocks[s.checkpoint],run=b.end-s.x;
    const spike=b.trap && Math.abs(s.x-b.x-152)<6;
    return {dir:1,jump:!!(s.wall===1 || (s.ground && (run<=27 || spike))),
      dash:!!(b.dash&&!s.ground&&s.ready&&run< -48 && s.vy<0)};
  }
  if(typeof window==='undefined'){
    module.exports={campaign,start,step,navigate,score,stars};return;
  }
  const still=Supis.reducedMotion;
  let s,skin,action={},pointer=0,cam=0,camY=0,particles=[],trail=[],hint='',notice=0;
  const fingers=new Map();
  const shell=Supis.mount({
    id:ID,campaign,pausable:true,
    hud:[{id:'score',label:'Skor',value:0},{id:'life',label:'Nyawa',value:3},{id:'key',label:'Kunci',value:'0/3'}],
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level),onPause:()=>{pointer=0;fingers.clear();action={};}
  });
  function hud(){
    shell.setHud('score',score(s));shell.setHud('life',s.hearts);shell.setHud('key',s.keys+'/3');
  }
  function reset(level){
    s=start(level);skin=Supis.skins.data(ID);
    cam=camY=pointer=notice=0;fingers.clear();particles=[];trail=[];action={};hint='';
    hud();paintBackdrop();
  }
  document.addEventListener('supis:skin',()=>{skin=Supis.skins.data(ID);});
  const view=Supis.canvas(shell.stage,820,480,'Gua, gerak ke kanan dan lompat di atas jurang');
  const {ctx:c,canvas}=view;
  function size(){
    if(innerWidth<600&&innerHeight>innerWidth)view.setSize(520,610);
    else view.setSize(820,480);
  }
  size();window.addEventListener('resize',size);
  const pad=shell.touchControls([
    {code:'ArrowLeft',icon:'left',label:'Kiri'},{code:'ArrowRight',icon:'right',label:'Kanan'},
    {code:'KeyX',icon:'right',label:'Melesat'},{code:'Space',icon:'gas',label:'Lompat'}
  ],'cave');
  pad.children[2].textContent='Dash';
  const jump=['Space','ArrowUp','KeyW'],dash=['KeyX','ShiftLeft','ShiftRight'];
  shell.onKey((code,info)=>{
    if(!info.repeat){
      if(jump.includes(code))action.jump=true;
      if(dash.includes(code))action.dash=true;
    }
    return jump.includes(code)||dash.includes(code)||['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(code);
  });
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing')return;
    canvas.setPointerCapture(e.pointerId);
    pointer=view.toLogical(e).x<s.x-cam?-1:1;
    fingers.set(e.pointerId,pointer);
    if(e.button===2)action.dash=true;
    else if(!s.ground&&!s.wall&&s.ready)action.dash=true;
    else action.jump=true;
  };
  // Arah kembali ke jari yang masih menahan, jadi ketukan lompat tidak menghentikan lari.
  canvas.onlostpointercapture=e=>{
    fingers.delete(e.pointerId);
    pointer=[...fingers.values()].pop()||0;
  };
  function effect(name){
    Supis.sound.play(name);
    if(name==='powerup'||name==='streak'||name==='hit'){
      hint=name==='hit'?'Awas!':name==='powerup'?'Kunci +1':'Peti rahasia +100';notice=1;
    }
    if(still)return;
    for(let i=0;i<9&&particles.length<52;i++){
      particles.push({x:s.x,y:s.y-20,vx:Math.cos(i*4)*84,vy:Math.sin(i*4)*90-42,life:.45,
        color:name==='hit'?'#ff685c':name==='fishDash'?'#63ffff':'#ffdf73'});
    }
  }
  function update(dt){
    if(!Supis.bot){
      const down=(a,b)=>shell.keys.has(a)||shell.keys.has(b);
      action.dir=pointer||Number(down('ArrowRight','KeyD'))-Number(down('ArrowLeft','KeyA'));
    }
    if(!still){
      trail.unshift({x:s.x,y:s.y});if(trail.length>9)trail.pop();
      for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*260;p.life-=dt;}
      particles=particles.filter(p=>p.life>0);
    }
    step(s,dt,action,effect);action={};notice=Math.max(0,notice-dt);
    const target=clamp(s.x-view.w*.29,0,s.end+86-view.w);
    cam+=clamp((target-cam)*.22,-15,15);
    camY+=(clamp(s.y-315,-126,68)-camY)*.075;
    hud();
    if(s.done)shell.finish({result:s.won?'win':'lose',stars:stars(s),score:score(s),
      title:s.won?'Gerbang terbuka!':s.reason,
      message:Math.floor(s.time)+' detik • '+s.gems+' permata • '+s.secrets+' peti rahasia'});
  }

  const palettes=[
    ['#090b28','#194570','#4dded3','#9bf982','#46ffe9'],
    ['#190e29','#74314a','#ff8845','#ffd869','#ffa338'],
    ['#0c1437','#365a9c','#70deff','#c0f8ff','#8dc6ff'],
    ['#071b28','#205d52','#79df93','#fff07c','#75ffae'],
    ['#130d34','#5e3396','#dc8ff8','#ffd773','#f0aaff']
  ];
  let palette;
  const back=document.createElement('canvas');back.width=1280;back.height=800;
  function path(ctx,fill,...xy){
    ctx.beginPath();ctx.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  function circle(ctx,x,y,r,color){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function rect(ctx,x,y,w,h,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
  }
  function crystal(ctx,x,y,h,color){
    const w=.29*h;
    path(ctx,color,x-w,y-h*.58,x+4,y-h,x+w,y-h*.62,x,y);
    path(ctx,'#ffffffa8',x-w,y-h*.58,x+4,y-h,x,y-h*.36);
    path(ctx,'#14235766',x,y-h*.36,x+w,y-h*.62,x,y);
  }
  function paintBackdrop(){
    palette=palettes[s.def.chapter];
    const g=back.getContext('2d');
    g.fillStyle=palette[0];g.fillRect(0,0,1280,800);
    for(let j=0;j<4;j++){
      const x=170+j*320;
      const grad=g.createRadialGradient(x,346,12,x,346,295);
      grad.addColorStop(0,palette[2]);grad.addColorStop(.55,palette[1]);grad.addColorStop(1,palette[0]+'00');
      g.fillStyle=grad;g.fillRect(x-295,0,590,800);
      for(let k=0;k<4;k++){
        const u=x+15*k;
        g.fillStyle=palette[4]+'38';g.fillRect(u,120,12,460);
        g.fillStyle='#e5ffff42';g.fillRect(u,100,3,460);
      }
      for(let k=0;k<13;k++)circle(g,x+Math.sin(k)*72,502+Math.cos(k*4)*17,18,palette[4]+'26');
    }
    for(let i=0;i<80;i++){
      const x=i*16,v=Math.abs(Math.sin(i*63.7));
      path(g,palette[1],x-28,620,x+8,340+v*198,x+48,620);
      path(g,palette[0]+'b0',x-24,0,x+7,110+v*142,x+46,0);
      if(i%9===0){
        path(g,palette[0]+'aa',x-46,0,x+34,0,x+8,308,x+43,620,x-26,620,x-6,308);
        for(let k=0;k<4;k++)crystal(g,x+9*k,430-15*k,55-k*6,palette[2]+'83');
      }
    }
    for(let i=0;i<40;i++){
      const x=i*32,h=146+Math.sin(i*173)*40;
      path(g,palette[0],x-28,0,x+54,0,x+13,h);
      g.fillStyle='#103442';g.fillRect(x,0,3,h+33);
      for(let k=0;k<4;k++)path(g,palette[3]+'99',x,h+k*8,x+10*(k%2?1:-1),h+k*8-7,x,h+k*8+5);
    }
  }
  function platform(b,t){
    const {x,y,w}=b;
    rect(c,x,y,w,675,10,'#100f2b');
    for(let k=0;k<w-5;k+=37){
      const u=x+k,wide=Math.min(36,w-k-2),depth=32+Math.sin(k*44+b.i)*16;
      path(c,'#263053',u,y+5,u+wide,y+6,u+wide,y+depth+10,u+10,y+depth+32,u,y+depth);
      path(c,'#1c2042',u,y+19,u+wide,y+depth,u+wide,y+depth+10,u+10,y+depth+32);
      if(k%2)crystal(c,u+8,y+122,19,palette[1]);
    }
    rect(c,x,y,w,11,5,palette[2]);rect(c,x+2,y,w-4,5,2,palette[3]);
    for(let i=6;i<w-8;i+=12){
      rect(c,x+i,y+5,8,6+Math.abs(Math.sin(i))*11,4,palette[2]);
      if(i%5===1)path(c,palette[3],x+i,y,x+i-5,y-9,x+i+6,y);
    }
    if(b.wall){
      const n=s.blocks[b.i+1];
      for(let i=0;i<3;i++)path(c,'#ffe083',n.x+8,n.y+62+i*24,n.x+21,n.y+49+i*24,n.x+34,n.y+62+i*24,n.x+21,n.y+56+i*24);
    }
    if(b.dash){
      for(let i=0;i<3;i++){
        const a=b.end+72+i*29;
        path(c,'#70fffd',a,y-112,a+19,y-98,a,y-84,a+7,y-98);
      }
    }
    if(b.trap){
      const u=x+220+sawOffset(b,s.time);
      if(b.saw){
        c.save();c.translate(u,y-14);c.rotate(t*5);
        for(let k=0;k<9;k++){c.rotate(Math.PI*2/9);path(c,'#ff7546',-10,-11,7,-30,11,-13);}
        circle(c,0,0,17,'#ce3654');circle(c,0,0,7,'#ffe3bf');c.restore();
      }else for(let k=-1;k<=1;k++){
        const a=u+k*20;
        path(c,'#ff4761',a-11,y,a,y-34,a+11,y);
        path(c,'#ffe1b4',a-6,y-15,a,y-34,a+3,y-15);
      }
    }
    if(!b.taken){
      const a=x+w*.55,v=y-(b.trap?91:55)+Math.sin(t*3+b.i)*5;
      circle(c,a,v,26,b.key?'#ffb93245':'#36ffd92b');
      if(b.key){
        c.save();c.translate(a,v);c.rotate(-.58);
        circle(c,-9,0,13,'#ffcc34');circle(c,-9,0,6,'#633c2a');
        rect(c,0,-4,24,8,2,'#ffda4e');rect(c,18,3,6,9,1,'#ffbd23');rect(c,9,3,5,6,1,'#fff08b');c.restore();
      }else crystal(c,a,v+19,39,'#54fafe');
    }
    if(b.secret&&!b.found&&Math.abs(s.x-x-110)<170){
      rect(c,x+90,y-135,41,27,6,'#ffb140');rect(c,x+90,y-125,41,4,1,'#8f361b');
      rect(c,x+106,y-128,9,11,2,'#fff176');
    }
  }
  function render(){
    if(!s)return;
    const {w,h}=view,t=still?0:s.time;
    const offset=(h-480)*.52-camY;
    c.fillStyle=palette[0];c.fillRect(0,0,w,h);
    c.save();c.translate(0,offset);
    const shift=cam*.21%1280;
    c.drawImage(back,-shift,-112);c.drawImage(back,1280-shift,-112);
    for(let i=0;i<42;i++){
      const x=((i*139.3-cam*.47)%w+w)%w,y=194+Math.cos(i*72+t*.8)*185;
      circle(c,x,y,i%3+1,palette[3]+'a0');
    }
    c.translate(-cam,0);
    for(const b of s.blocks)if(b.end>=cam-230&&b.x<cam+w+8)platform(b,t);
    if(s.end-cam<w+44){
      const x=s.end,y=s.blocks.at(-1).y;
      rect(c,x-44,y-114,88,114,[44,44,2,2],'#766080');
      rect(c,x-34,y-103,68,103,[34,34,1,1],s.keys===3?'#ffed90':'#160f2e');
      for(let k=0;k<3;k++)circle(c,x+18*(k-1),y-55,7,k<s.keys?'#ffc540':'#675585');
    }
    if(!still){
      if(skin.shade&&!s.ground)for(let i=3;i<trail.length;i+=4){
        c.globalAlpha=.4-i*.035;skin.draw(c,skin,trail[i].x,trail[i].y,s.facing,t,false,true);
      }
      c.globalAlpha=1;
      if(s.dash||skin.robot||skin.wings){
        c.strokeStyle=skin.edge;c.lineWidth=s.dash?8:3;c.beginPath();
        trail.forEach((p,i)=>c.lineTo(p.x-s.facing*i*3,p.y-21+(i%2?6:-5)));c.stroke();
      }
    }
    if(s.inv&&!still)c.globalAlpha=.65;
    skin.draw(c,skin,s.x,s.y,s.facing,t,Math.abs(s.vx)>1,!s.ground);c.globalAlpha=1;
    for(const p of particles)circle(c,p.x,p.y,4*p.life/.45,p.color);
    const lx=s.x+20*s.facing,ly=s.y-14;
    const light=c.createRadialGradient(lx,ly,4,lx,ly,310-s.def.chapter*18);
    light.addColorStop(0,'#ffe965ab');light.addColorStop(.22,'#ffce530e');
    light.addColorStop(.6,'#0a052219');light.addColorStop(1,s.def.chapter>=3?'#07031caf':'#07031c68');
    c.fillStyle=light;c.fillRect(cam,-offset,w,h);
    if(s.def.boss){
      const x=Math.max(cam-38,s.beast-24),y=s.y-40+Math.sin(t*3)*12;
      circle(c,x,y,66,'#100b20');circle(c,x,y,52,'#4a184b');
      for(const k of [-1,1]){
        path(c,'#ee5460',x+12*k,y-33,x+49*k,y-84,x+47*k,y-28);
        circle(c,x+20*k,y-6,10,'#ffe365');circle(c,x+20*k+4,y-6,5,'#bb1038');
      }
      for(let i=-1;i<=1;i++)path(c,'#ffebc0',x+i*19-8,y+13,x+i*19+8,y+13,x+i*19,y+34);
    }
    c.restore();
    const scale=Math.min(2,Math.max(1,w/(canvas.clientWidth||w)*.7));
    const label=(txt,x,y,fill)=>{
      c.fillStyle=fill;c.font='900 '+Math.round(18*scale)+'px system-ui';c.textAlign='center';c.fillText(txt,x,y);
    };
    if(canvas.clientWidth>200){
      rect(c,16,15,w-32,11,6,'#15112d');rect(c,16,15,Math.max(12,(w-32)*s.front/s.end),11,6,'#ffc143');
      rect(c,16,35,92*scale,35*scale,12,'#11122be0');
      label(Math.ceil(90-s.time)+' dtk',16+46*scale,35+24*scale,'#fff6c2');
      rect(c,w-16-92*scale,35,92*scale,35*scale,12,'#11122be0');
      label('DASH',w-16-46*scale,35+24*scale,s.ready?'#6cffed':'#757799');
      const b=s.blocks[s.checkpoint];
      const msg=notice?hint:s.wall?'Lompat lagi!':b.dash?'Lompat lalu Dash':b.wall?'Pantul di dinding':s.time<4?'Lari dan lompat ke kanan':'';
      if(msg){
        const wide=Math.min(w-26,292*scale);
        rect(c,(w-wide)/2,h-57*scale,wide,38*scale,14,'#0b0c26db');
        label(msg,w/2,h-32*scale,'#fff6d1');
      }
    }
  }
  shell.loop(update,render);
  shell.bot((dt,ai)=>{
    action=navigate(s);
    if(action.jump && !s.wall && ai.rand()<(ai.level==='easy'?.37:ai.level==='medium'?.12:.015)){
      s.missUntil=s.time+.26;
    }
    if(s.time<s.missUntil)action.jump=false;
    if(ai.level==='easy' && s.time%4<.58)action.dir=0;
  });
  shell.ready();
})();
