(function () {
  'use strict';
  const ID='katapel-raja', W=880, floor=493, X=146, Y=405, gravity=682;
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const regions=['Bukit Fajar','Selat Embun','Lembah Bara','Puncak Salju','Istana Langit'];
  const names=['Pos','Gerbang','Menara','Benteng','Pagar','Mercu','Jembatan','Kubu','Tembok','Raja'];
  const powers=['Dentum','Pecah tiga','Tukik'];
  const campaign=Array.from({length:50},(_,i)=>{
    const level=i+1,boss=level%10===0,chapter=Math.floor(i/10);
    const towers=boss?3:level<4?1:chapter>=3&&i%2===0?3:2;
    const shots=towers+(level<15||boss?2:1);
    return {level,boss,chapter,towers,shots,name:names[i%10]+' '+regions[chapter],
      goal:(boss?'Benteng raksasa! ':'')+'Jatuhkan '+towers+' bendera dengan '+shots+' peluru.'};
  });
  const mass={wood:1,stone:2.1,glass:.65,powder:.8,flag:.72};
  function box(type,x,y,w,h,tower){
    const inv=950/(w*h*mass[type]);
    return {type,x,y,w:w/2,h:h/2,tower,inv,inertia:12*inv/(w*w+h*h),vx:0,vy:0,a:0,spin:0,
      c:1,s:0,rad:Math.hypot(w,h)/2,base:y,dead:false};
  }
  function start(level){
    const def=campaign[level-1],bodies=[];
    const g={def,bodies,balls:[],phase:'aim',used:0,flags:def.towers,score:0,stars:0,
      clock:0,elapsed:0,slow:0,chain:0,events:[],awake:new Set(),ropes:[],cool:0};
    const {towers,chapter,boss}=def;
    for(let i=0;i<towers;i++){
      const x=(towers===1?605:towers===2?523:426)+i*(towers===2?204:166)+Math.sin(level*4+i)*19;
      const tiers=boss?(i===1?4:3):1+((level+i*2)%Math.min(3,chapter+2));
      const width=boss?128:104+(level%3)*6;
      let y=floor;
      function add(kind,cx,cy,w,h){const b=box(kind,cx,cy,w,h,i);bodies.push(b);return b;}
      for(let j=0;j<tiers;j++){
        const h=boss?61:54+((level*7+j*11)%22);
        const type=(level>=4&&(j+i+level)%3===0)?'glass':(chapter&&j===0||boss&&j%2===0)?'stone':'wood';
        for(const dir of [-1,1])add(type,x+dir*(width*.5-17),y-h/2,22,h);
        if(level>=6&&j===0 || boss&&j===tiers-1){
          const hanging=level>=14&&((level+j+i)%2===0||boss);
          const keg=add('powder',x,y-(hanging?h-29:17),30,34);
          if(hanging)g.ropes.push({b:keg,x,y:y-h,length:29,cut:false});
        }
        add(j===tiers-1&&chapter>=2?'stone':'wood',x,y-h-10,width,20);
        y-=h+20;
      }
      add('flag',x,y-31,48,62);
    }
    return g;
  }
  const ability=g=>Math.min(g.def.level<3?0:g.def.level<7?1:2,(g.used+g.def.chapter)%3);
  function shot(g,vx,vy){
    if(g.phase!=='aim')return false;
    g.skill=ability(g);g.charged=true;g.used++;g.elapsed=g.chain=0;g.phase='flight';
    g.balls=[{x:X,y:Y,vx:clamp(vx,120,730),vy:clamp(vy,-705,-50),r:14,trail:[]}];
    return true;
  }
  function burst(g,b){
    if(b.dead)return;
    b.dead=true;g.chain++;
    const target=b.type==='flag';
    g.score+=target?240:24+Math.min(6,g.chain)*4;
    if(target){
      if(!--g.flags)g.slow=.37;
      // Pasak tiang ikut menarik ambang teratas saat bendera tumbang.
      const lintel=g.bodies.find(o=>!o.dead&&o.tower===b.tower&&o.w>40&&Math.abs(o.base-b.base-41)<.1);
      if(lintel){
        lintel.vy-=222;lintel.vx+=116;lintel.spin+=5;
      }
    }
    g.events.push({type:b.type,x:b.x,y:b.y});
    if(b.type==='powder')blast(g,b.x,b.y,149,555);
  }
  function blast(g,x,y,r,speed){
    g.events.push({type:'blast',x,y,r});
    for(const b of g.bodies){
      if(b.dead)continue;
      const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy),gap=Math.max(0,d-b.rad*.55);
      if(gap>r)continue;
      g.awake.add(b.tower);
      const force=speed*(1-gap/r);
      if(force>{glass:98,wood:275,powder:112,stone:500,flag:110}[b.type]){
        burst(g,b);continue;
      }
      const push=force/(mass[b.type]*(d+12));
      b.vx+=dx*push;b.vy+=dy*push-force*.56;
      b.spin+=clamp(dx*push*.045,-9,9);
    }
  }
  function magic(g){
    if(!g.charged||!g.balls.length||g.phase!=='flight')return;
    const b=g.balls[0];
    g.charged=false;
    if(!g.skill){blast(g,b.x,b.y,144,495);g.balls=[];}
    else if(g.skill===1){
      for(const side of [-1,1])g.balls.push({...b,r:11,vx:b.vx+side*90,vy:b.vy+side*160,trail:[]});
    }else{b.vx*=.2;b.vy=804;b.r=19;}
    g.events.push({type:'magic',x:b.x,y:b.y});
  }
  // SAT untuk dua balok berputar. Titik kontak di tengah sisi datar mencegah torsi palsu.
  function radius(b,x,y){return b.w*Math.abs(x*b.c+y*b.s)+b.h*Math.abs(y*b.c-x*b.s);}
  function support(b,x,y){
    const u=x*b.c+y*b.s,v=y*b.c-x*b.s;
    const a=Math.abs(u)<.035?0:Math.sign(u)*b.w,h=Math.abs(v)<.035?0:Math.sign(v)*b.h;
    return [a*b.c-h*b.s,a*b.s+h*b.c];
  }
  function collide(g,a,b){
    const dx=b.x-a.x,dy=b.y-a.y;
    if(dx*dx+dy*dy>(a.rad+b.rad)**2)return;
    let depth=Infinity,nx=0,ny=0;
    for(let i=0;i<4;i++){
      const body=i<2?a:b,x=i%2?-body.s:body.c,y=i%2?body.c:body.s;
      const delta=dx*x+dy*y,overlap=radius(a,x,y)+radius(b,x,y)-Math.abs(delta);
      if(overlap<=.03)return;
      if(overlap<depth){depth=overlap;nx=delta<0?-x:x;ny=delta<0?-y:y;}
    }
    g.awake.add(a.tower);g.awake.add(b.tower);
    const inv=a.inv+b.inv,correction=(depth-.02)*.7/inv;
    a.x-=correction*nx*a.inv;a.y-=correction*ny*a.inv;
    b.x+=correction*nx*b.inv;b.y+=correction*ny*b.inv;
    const [ax,ay]=support(a,nx,ny),[bx,by]=support(b,-nx,-ny);
    const ra=ax*ny-ay*nx,rb=bx*ny-by*nx;
    const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny+a.spin*ra-b.spin*rb;
    if(closing<=0)return;
    const impulse=closing*1.075/(inv+ra*ra*a.inertia+rb*rb*b.inertia);
    a.vx-=impulse*nx*a.inv;a.vy-=impulse*ny*a.inv;a.spin-=impulse*ra*a.inertia;
    b.vx+=impulse*nx*b.inv;b.vy+=impulse*ny*b.inv;b.spin+=impulse*rb*b.inertia;
    if(closing>120)for(const p of [a,b])if(closing>{wood:345,glass:125,stone:556,powder:190,flag:149}[p.type])burst(g,p);
  }
  function rigid(g,h){
    const bodies=g.bodies;
    for(const b of bodies){
      if(b.dead||!g.awake.has(b.tower))continue;
      b.vy+=gravity*h;b.x+=b.vx*h;b.y+=b.vy*h;b.a+=b.spin*h;
      b.c=Math.cos(b.a);b.s=Math.sin(b.a);
      if(b.x>W+70||b.x< -70||b.type==='flag'&&(Math.abs(b.a)>.52||b.y>b.base+24))burst(g,b);
    }
    for(const t of g.ropes){
      if(t.cut||t.b.dead||!g.awake.has(t.b.tower))continue;
      const b=t.b,dx=b.x-t.x,dy=b.y-t.y,d=Math.hypot(dx,dy);
      if(d>t.length+3||!bodies.some(o=>!o.dead&&o.tower===b.tower&&Math.abs(o.y-t.y+10)<5&&o.w>40)){t.cut=true;continue;}
      if(d>t.length){
        const speed=Math.max(0,(dx*b.vx+dy*b.vy)/d);
        b.x=t.x+dx*t.length/d;b.y=t.y+dy*t.length/d;b.vx-=speed*dx/d;b.vy-=speed*dy/d;
      }
    }
    for(let k=0;k<3;k++){
      for(let i=0;i<bodies.length;i++){
        const a=bodies[i];if(a.dead)continue;
        for(let j=i+1;j<bodies.length&&!a.dead;j++){
          const b=bodies[j];
          if(!b.dead&&(g.awake.has(a.tower)||g.awake.has(b.tower)))collide(g,a,b);
        }
        if(a.dead||!g.awake.has(a.tower))continue;
        const d=a.y+radius(a,0,1)-floor;
        if(d>=0){
          if(a.vy>(a.type==='glass'?130:a.type==='powder'?165:405))burst(g,a);
          a.y-=d;a.vy=Math.min(0,-a.vy*.1);a.vx*=.92;a.spin*=.84;
        }
      }
    }
  }
  function touches(p,b){
    const dx=p.x-b.x,dy=p.y-b.y;
    const u=Math.max(0,Math.abs(dx*b.c+dy*b.s)-b.w),v=Math.max(0,Math.abs(dy*b.c-dx*b.s)-b.h);
    const cloth=b.type==='flag'&&dx>=0&&dx<=52+p.r&&dy>=-26-p.r&&dy<=6+p.r;
    return cloth||u*u+v*v<=p.r*p.r;
  }
  function fly(g,p,h){
    const y0=p.y;
    p.x+=p.vx*h;p.y+=p.vy*h+gravity*h*h*.5;p.vy+=gravity*h;
    if(p.x>W+20)return false;
    for(const t of g.ropes)if(!t.cut&&!t.b.dead&&Math.abs(p.x-t.x)<p.r&&p.y>t.y&&p.y<t.b.y-15){
      t.cut=true;g.awake.add(t.b.tower);g.score+=15;
    }
    for(const b of g.bodies){
      if(b.dead)continue;
      if(!touches(p,b))continue;
      g.awake.add(b.tower);
      b.vx+=p.vx*.5/mass[b.type];b.vy+=p.vy*.35/mass[b.type];
      b.spin+=clamp(((y0-b.y)*p.vx-(p.x-b.x)*p.vy)*-.0005,-8,8);
      // Batu hanya pecah oleh tukikan atau hantaman berkecepatan tinggi.
      if(b.type!=='stone'||p.r>16||Math.hypot(p.vx,p.vy)>738)burst(g,b);
      blast(g,p.x,p.y,p.r>16?126:p.r<14?64:84,p.r>16?550:355);
      return false;
    }
    if(p.y>floor-p.r){blast(g,p.x,floor,74,240);return false;}
    return true;
  }
  function step(g,dt){
    g.events.length=0;
    if(g.phase!=='flight')return;
    g.clock+=dt;g.elapsed+=dt;g.slow=Math.max(0,g.slow-dt);
    for(let i=0;i<2;i++){
      if(g.balls.length)g.balls=g.balls.filter(b=>fly(g,b,dt/2));
      if(g.awake.size)rigid(g,dt/2);
    }
    if(g.balls.length)return;
    g.cool+=dt;
    if(g.cool<1.3)return;
    // Tunggu balok yang masih terbang sebelum menidurkan tumpukan.
    if(g.cool<2.75&&g.bodies.some(b=>!b.dead&&Math.abs(b.vy)>34))return;
    g.cool=0;g.awake.clear();
    for(const b of g.bodies)b.vx=b.vy=b.spin=0;
    if(!g.flags||g.used>=g.def.shots){
      g.phase='end';g.stars=g.flags?0:clamp(3-Math.max(0,g.used-g.def.towers),1,3);
      if(g.stars)g.score+=120*(g.def.shots-g.used+1);
    }else g.phase='aim';
  }
  function aimAt(g){
    const b=g.bodies.find(o=>!o.dead&&o.type==='flag');
    const t=1.12+(b.x-X)*.00062+(b.y>335&&b.x>700?.16:0);
    return [(b.x-X)/t,(b.y-Y)/t-gravity*t/2];
  }
  if(typeof window==='undefined'){
    module.exports={campaign,start,shot,step,magic,aimAt,ability};return;
  }
  const S=window.Supis;
  let g,skin,vx,vy,drag,time,particles,shake,notice,wait,botAim;
  const shell=S.mount({id:ID,campaign,pausable:true,
    hud:[{id:'score',label:'Skor',value:0},{id:'flags',label:'Bendera',value:1},{id:'ammo',label:'Peluru',value:3}],
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level),onPause(){drag=null;}
  });
  const view=S.canvas(shell.stage,W,590,'Tarik ke kiri bawah dan lepas untuk meruntuhkan benteng');
  const {canvas,ctx:c}=view;
  const bg=document.createElement('canvas');
  bg.width=W*2;bg.height=1800;
  const still=S.reducedMotion;
  function resize(){view.setSize(W,innerWidth<600&&innerHeight>innerWidth?860:590);}
  resize();window.addEventListener('resize',resize);
  function wear(){skin=S.skins.data(ID);}
  document.addEventListener('supis:skin',wear);
  function hud(){
    shell.setHud('score',g.score);shell.setHud('flags',g.flags);shell.setHud('ammo',g.def.shots-g.used);
  }
  function reset(level){
    g=start(level);vx=395;vy=-509;drag=botAim=null;particles=[];time=shake=wait=notice=0;
    wear();landscape();hud();
  }
  function rect(ctx,x,y,w,h,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
  }
  function disc(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
  function poly(ctx,color,...p){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();ctx.fill();
  }
  function line(ctx,x,y,u,v,w,color){
    ctx.lineCap='round';ctx.lineWidth=w;ctx.strokeStyle=color;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function label(msg,x,y,size,color='#fff8dd'){
    c.fillStyle=color;c.font='900 '+size+'px system-ui';c.textAlign='center';c.fillText(msg,x,y);
  }
  const palettes=[
    ['#493b97','#fa7973','#ffe496','#fcba58','#804162','#3f254c'],
    ['#244b99','#40cacd','#ffe5af','#95e77a','#227f93','#123654'],
    ['#321953','#d34150','#ffb148','#ff8650','#801e49','#321637'],
    ['#3e4cad','#85dafa','#ebffff','#dcfffa','#6873c1','#233065'],
    ['#130e41','#6939ad','#ef8ac3','#8afcf5','#482979','#23174b']
  ];
  function landscape(){
    const b=bg.getContext('2d'),[sky,haze,dawn,grass,rock,deep]=palettes[g.def.chapter];
    b.setTransform(2,0,0,2,0,360);
    const grad=b.createLinearGradient(0,-180,0,493);
    grad.addColorStop(0,sky);grad.addColorStop(.34,sky);grad.addColorStop(.62,haze);grad.addColorStop(.87,dawn);
    b.fillStyle=grad;b.fillRect(0,-180,W,900);
    for(let i=0;i<155;i++)disc(b,i*73%W,(i*i*19)%365-180,.45+i%4*.45,'#fff8cb8f');
    const cx=336,cy=237;
    for(let r=4;r>0;r--)disc(b,cx,cy,85+r*24,'#ffeba610');
    disc(b,cx,cy,89,'#fff7c2');
    if(g.def.chapter===4)disc(b,cx+31,cy-24,78,sky);
    for(let j=0;j<12;j++){
      const x=j*191%960-60,y=115+j*57%167;
      rect(b,x,y,68+j%4*23,7,4,'#fff6df64');rect(b,x+20,y-9,41,14,7,'#fff6df54');
    }
    for(let j=0;j<3;j++){
      const col=[rock+'59',rock+'90',deep+'af'][j];
      for(let i=0;i<13;i++){
        const x=i*85-35,y=223+j*70+Math.sin(i*83+j*4)*66;
        poly(b,col,x-170,517,x,y,x+147,517);
        if(g.def.chapter===3)poly(b,'#faffffd0',x-20,y+35,x,y,x+24,y+46,x+3,y+28,x-12,y+39);
      }
    }
    for(let i=0;i<23;i++){
      const x=i*43-25,y=394+Math.sin(i*.75+1)*29-(i%4===0?53:0);
      rect(b,x,y,44,530-y,1,deep+'75');
      if(i%4===0)poly(b,deep+'95',x-6,y,x+22,y-57,x+50,y);
      for(let j=0;j<3;j++)rect(b,x+9+j*11,y+10,4,11,2,'#fff5ad84');
    }
    for(let j=0;j<3;j++){
      const x=[-23,395,860][j];
      for(let i=0;i<5;i++){
        const u=x+i*13,y=430+Math.sin(i*17)*23;
        for(let k=0;k<3;k++)poly(b,deep,u-25,y+k*19,u,y-51+k*19,u+25,y+k*19);
        rect(b,u-4,y,8,60,0,deep);
      }
    }
    rect(b,0,floor,W,225,0,deep);
    for(let i=0;i<47;i++){
      const x=i*21-30;
      poly(b,rock+'99',x,floor+8,x+46,floor+8,x+21,floor+38+(i*37)%61);
      rect(b,x,floor,19,10+i*17%18,5,grass);
    }
    rect(b,0,floor-1,W,8,0,grass);rect(b,0,floor-2,W,3,0,dawn);
    for(let i=0;i<44;i++){
      const x=i*43%W,y=floor+36+i*i%163;
      poly(b,rock,x-4,y,x+5,y-9,x+13,y+6,x-1,y+6);
    }
  }
  function block(b,t){
    const {w,h,type}=b;
    c.save();c.translate(b.x,b.y);c.rotate(b.a);
    if(type==='flag'){
      line(c,0,23,0,-27,8,'#4a1d39');line(c,-1,19,-1,-29,4,'#fcd176');
      disc(c,0,-30,5,'#fff7aa');
      const wave=4*Math.sin(t*5+b.x);
      poly(c,'#811332',2,-23,57,-23+wave,46,-7+wave,57,8+wave,2,9);
      poly(c,'#ff224f',2,-26,55,-26+wave,43,-10+wave,55,5+wave,2,5);
      poly(c,'#fff4aa',22,-22,33,-10,22,1,11,-10);
      rect(c,-24,17,48,14,3,'#522039');rect(c,-22,18,44,9,2,'#ffb62e');
      rect(c,-18,14,8,8,1,'#ffdf69');rect(c,-4,14,8,8,1,'#ffdf69');rect(c,10,14,8,8,1,'#ffdf69');
    }else if(type==='powder'){
      rect(c,-w,-h,2*w,2*h,6,'#491a34');rect(c,2-w,2-h,2*w-4,2*h-4,4,'#ef383c');
      for(const j of [-1,1])rect(c,-w,j*11-2,w*2,4,1,'#ffe369');
      poly(c,'#fff3ae',1,-9,-7,1,0,1,-2,9,7,-2,1,-2);
    }else{
      const [edge,face,top,side]=type==='wood'?['#4a2435','#bd6037','#ffce74','#7c3833']:
        type==='stone'?['#222044','#706f90','#dad6f8','#464866']:['#205383','#3bd3e7c9','#ecffff','#156ea9'];
      rect(c,-w,-h,w*2,h*2,3,edge);
      rect(c,2-w,2-h,w*2-4,h*2-4,2,side);
      rect(c,2-w,2-h,w*2-7,h*2-7,2,face);
      rect(c,2-w,2-h,w*2-5,3,1,top);
      if(type==='glass'){
        poly(c,'#ffffffaa',3-w,5, w-5,-15,w-5,-5,3-w,15);
        poly(c,'#ffffff99',3-w,19,w-5,-2,w-5,2,3-w,23);
      }else{
        for(const dir of [-1,1]){
          const x=w>h?dir*(w-10):0,y=w>h?0:dir*(h-9);
          disc(c,x,y,3.3,edge);disc(c,x-.7,y-.7,1.65,top);
        }
        if(type==='wood'){
          line(c,6-w,5-h,w-9,h-7,1.6,'#ffca6555');
          line(c,9-w,6-h,w-6,h-6,1.3,'#68342a80');
        }else for(let i=1;i<Math.max(w,h)/11;i++){
          if(h>w)rect(c,2-w,-h+i*21,w*2-4,2,0,side);
          else rect(c,-w+i*21,2-h,2,h*2-4,0,side);
        }
      }
    }
    c.restore();
  }
  function fire(){
    if(shot(g,vx,vy)){S.sound.play('shoot');hud();wait=0;}
  }
  function use(){
    if(g.charged&&g.balls.length){magic(g);S.sound.play('powerup');}
  }
  function effects(){
    if(!g.events.length)return;
    const hit=g.events.some(e=>e.type==='flag');
    S.sound.play(hit?'streak':g.events.some(e=>e.type==='blast')?'orbit-power':'hit',1+Math.min(.7,g.chain*.065));
    if(hit)notice=.78;
    if(still)return;
    for(const e of g.events){
      const color={wood:'#ffb043',stone:'#cac9e4',glass:'#84ffff',powder:'#ff4f20',flag:'#ff3368',blast:skin.glow,magic:'#ffe979'}[e.type];
      if(e.type==='blast'){
        shake=.18;
        particles.push({ring:true,x:e.x,y:e.y,r:e.r,life:.32,color});
      }
      const n=e.type==='flag'?20:e.type==='blast'?14:8;
      for(let i=0;i<n&&particles.length<112;i++){
        const a=i*2.4+e.x,v=80+(i*57)%260;
        particles.push({x:e.x,y:e.y,vx:Math.sin(a)*v,vy:Math.cos(a)*v-97,life:.62,
          color:skin.kind===2&&i%2?skin.glow:color,lightning:skin.kind===3&&i%4===0});
      }
    }
  }
  function render(){
    if(!g)return;
    const t=still?0:time,top=(view.h-590)*.61;
    c.save();c.translate(shake*Math.sin(t*149)*23,top+shake*Math.cos(t*132)*19);
    c.drawImage(bg,0,-180,W,900);
    for(let i=0;i<6;i++){
      const x=(i*29+t*23)%1020-55,y=161+(i*43)%58+Math.sin(i+t*1.8)*3;
      line(c,x-8,y-3,x,y,2,'#542d50');line(c,x,y,x+7,y-4,2,'#542d50');
    }
    for(const a of g.ropes)if(!a.cut&&!a.b.dead)line(c,a.x,a.y,a.b.x,a.b.y-16,4,'#fff1ad');
    for(const b of g.bodies)if(!b.dead)block(b,t);
    c.save();c.translate(X,floor);c.scale(1,.16);disc(c,0,0,72,'#23133690');c.restore();
    const aiming=g.phase==='aim';
    const px=X-(aiming&&drag?vx/6:0),py=Y-(aiming&&drag?vy/8:0);
    for(const [x,y,u,v] of [[X,485,X,436],[X,440,X+33,380],[X,440,X-29,380]]){
      line(c,x,y,u,v,29,'#44223a');line(c,x,y,u,v,21,'#9d4229');line(c,x-4,y,u-4,v,7,'#ffad48');
    }
    for(const x of [X+33,X-29]){
      rect(c,x-14,376,28,16,4,'#402542');rect(c,x-12,378,24,8,3,'#ffc644');
      line(c,x,384,px,py,8,'#30192f');line(c,x,383,px,py,3,'#ffe287');
    }
    for(let i=0;i<3;i++)rect(c,X-16,442+i*7,32,5,2,'#f9c854');
    if(aiming){
      const probe={x:X,y:Y,r:14};
      for(let i=1;i<=183;i++){
        const sec=i*.013,x=X+vx*sec,y=Y+vy*sec+gravity*sec*sec/2;
        probe.x=x;probe.y=y;
        if(x>W)break;
        if(y>floor-14||g.bodies.some(b=>!b.dead&&touches(probe,b))){
          if(drag||shell.keys.size){
            c.beginPath();c.arc(x,y,14,0,7);c.lineWidth=3;c.strokeStyle='#fff6ac';c.stroke();
          }
          break;
        }
        if(i%4===0){
          disc(c,x,y,5,'#43224788');disc(c,x,y,3.4,i%16===0?'#ffeb58':'white');
        }
      }
      skin.paint(c,skin,px,py,18,t*.25);
    }
    for(const b of g.balls){
      for(let i=0;i<b.trail.length;i++){
        c.globalAlpha=(i+1)*.065;const p=b.trail[i];
        disc(c,p.x,p.y,2+i,skin.kind===1&&i%2?'#ff3629':skin.glow);
      }
      c.globalAlpha=1;skin.paint(c,skin,b.x,b.y,b.r,t*8);
    }
    for(const p of particles){
      c.globalAlpha=clamp(p.life*3,0,1);
      if(p.ring){
        c.strokeStyle=p.color;c.lineWidth=p.life*21;c.beginPath();c.arc(p.x,p.y,Math.max(0,p.r*(1-p.life/.32)),0,7);c.stroke();
      }else if(p.lightning)poly(c,'#ffed3f',p.x,p.y-42,p.x-13,p.y+3,p.x,p.y,p.x-3,p.y+41,p.x+16,p.y-8,p.x,p.y-4);
      else{c.save();c.translate(p.x,p.y);c.rotate(p.life*13+p.vx);rect(c,-5,-4,10,8,1,p.color);c.restore();}
    }
    c.globalAlpha=1;c.restore();
    if(canvas.clientWidth<200)return;
    const small=canvas.clientWidth<500,sz=small?34:22;
    const title=g.def.name;
    rect(c,20,20,small?530:380,sz+31,19,'#1c153cac');
    label(title,small?285:210,sz+28,sz);
    const power=aiming?ability(g):g.skill;
    rect(c,small?563:633,20,small?297:227,sz+31,19,'#311732e6');
    label(powers[power],small?711:746,sz+28,sz,'#ffdd73');
    const msg=notice?'Bendera jatuh!':aiming?(drag?'Lepas untuk menembak':'Tarik ke kiri bawah'):g.balls.length&&g.charged?'Ketuk untuk jurus':g.chain?'Runtuh ×'+g.chain:'Bersiap';
    rect(c,194,view.h-78,492,60,29,'#1c103ce0');
    label(msg,W/2,view.h-37,small?34:25,notice?'#ffdf6f':'#fff5d8');
  }
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing'||drag)return;
    if(g.phase==='flight'){use();effects();g.events=[];return;}
    const p=view.toLogical(e);drag={...p,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  };
  function pull(e){
    const p=view.toLogical(e),dx=drag.x-p.x,dy=drag.y-p.y;
    if(Math.hypot(dx,dy)<12)return;
    drag.pulled=true;
    const factor=canvas.clientWidth<500?2.65:4.1;
    vx=clamp(dx*factor,120,730);vy=clamp(dy*factor,-705,-50);
  }
  canvas.onpointermove=e=>{if(drag&&drag.id===e.pointerId)pull(e);};
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    pull(e);
    if(drag.pulled)fire();
    drag=null;
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  shell.onKey((code,info)=>{
    if(code==='Space'||code==='Enter'){
      if(!info.repeat){if(g.phase==='aim')fire();else{use();effects();g.events=[];}}
      return true;
    }
    return ['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(code);
  });
  function update(dt){
    time+=dt;
    if(g.phase==='aim'&&!drag&&!S.bot){
      const held=k=>Number(shell.keys.has(k));
      const rate=held('ShiftLeft')?50:196;
      const angle=Math.atan2(-vy,vx)+(held('ArrowUp')-held('ArrowDown'))*dt*rate*.004;
      const speed=Math.hypot(vx,vy)+(held('ArrowRight')-held('ArrowLeft'))*dt*rate;
      vx=clamp(Math.cos(angle)*speed,120,730);vy=clamp(-Math.sin(angle)*speed,-705,-50);
    }
    step(g,dt*(g.slow&&!still?.39:1));
    if(!still){
      for(const b of g.balls){b.trail.push({x:b.x,y:b.y});if(b.trail.length>11)b.trail.shift();}
      for(const p of particles){
        p.life-=dt;
        if(!p.ring){p.vy+=dt*630;p.x+=p.vx*dt;p.y+=p.vy*dt;}
      }
      particles=particles.filter(p=>p.life>0);
    }
    shake=Math.max(0,shake-dt);notice=Math.max(0,notice-dt);
    effects();hud();
    if(g.phase==='end')shell.finish({result:g.stars?'win':'lose',stars:g.stars,score:g.score,
      title:g.stars?'Benteng takluk!':'Peluru habis',message:g.used+' tembakan, '+g.score+' poin. '+(g.stars===3?'Tiga bintang sempurna!':g.stars?'Kejar tiga bintang!':'Bidik tiang bendera.')});
  }
  shell.loop(update,render);
  shell.bot((dt,ai)=>{
    if(g.phase==='aim'){
      wait+=dt;
      if(!botAim){
        const [x,y]=aimAt(g),spread={easy:g.used===1?95:480,medium:171,hard:14}[ai.level];
        botAim=[x+(ai.rand()-.5)*spread,y+(ai.rand()-.5)*spread];
      }
      vx+=.09*(botAim[0]-vx);vy+=.09*(botAim[1]-vy);
      if(wait>1.52-ai.skill*.79){fire();botAim=null;}
    }else if(g.skill===0&&g.charged&&g.balls.length){
      const b=g.balls[0];
      if(g.bodies.some(o=>!o.dead&&o.type==='flag'&&Math.hypot(o.x-b.x,o.y-b.y)<62*ai.skill)){
        use();effects();g.events=[];
      }
    }
  });
  shell.ready();
})();
