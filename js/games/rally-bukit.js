(function(){
  'use strict';
  const ID='rally-bukit',TAU=2*Math.PI;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const angle=a=>a-TAU*Math.round(a/TAU);
  const lands=['Bukit Madu','Gurun Merah','Hutan Kabut','Punggung Es','Puncak Aurora'];
  const routes=['Jalur','Lereng','Tikungan','Gerbang','Lembah','Jembatan','Punggung','Ngarai','Tanjakan','Longsor'];
  const campaign=Array.from({length:50},(_,i)=>{
    const level=i+1,chapter=Math.floor(i/10),boss=level%10===0;
    return {level,chapter,boss,end:12100+chapter*1230+(i%10)*261+(boss?1900:0),
      name:routes[i%10]+' '+lands[chapter],
      goal:(boss?'Lolos dari longsor! ':'')+'Capai finis. Ambil 60% koin dan sisakan 20% bensin untuk tiga bintang.'};
  });
  // Tiap ruang lintasan memiliki profil tetap, dengan satu jembatan atau rintangan.
  const segment=1650;
  function start(level){
    const def=campaign[level-1],features=[],items=[];
    for(let i=0;i<=Math.ceil(def.end/segment);i++){
      const ox=i*segment;
      const bridge=level>=2&&(i+level)%3===0,rock=level>=3&&!bridge&&(i+level)%3===1;
      const f={ox,bridge,rock,high:level>=4&&(i%3===1||def.boss),crest:450+85*Math.sin(i*5+level),
        ridge:90+def.chapter*7+16*Math.sin(level*2+i),phase:i*1.47+level};
      features.push(f);
      for(let j=0;j<5;j++){
        const x=ox+258+j*88;
        if(x<def.end)items.push({x,kind:'coin',lift:66+Math.sin(j*.78)*24});
      }
      if(i%2===1&&ox+1400<def.end)items.push({x:ox+1400,kind:'fuel',lift:60});
    }
    const s={def,features,items,coins:0,boost:0,flips:0,gas:100,coinsMax:items.filter(p=>p.kind==='coin').length,
      x:0,y:0,vx:0,vy:0,far:0,a:0,w:0,time:0,air:0,turn:0,contact:2,started:false,
      wheels:[{arm:-38,length:27},{arm:38,length:27}],storm:-1050,done:false,won:false,stars:0,reason:'',bumps:0};
    s.y=road(s,0)-44;
    return s;
  }
  function road(s,x){
    if(x<=0)return 0;
    const {chapter,level}=s.def;
    const f=s.features[Math.floor(x/segment)];
    const h=-(x*(.028+.006*chapter))+
      Math.min(1,x/480)*((31+chapter*6)*Math.sin(x*.008+level)+(13+chapter*3)*Math.sin(x*.0151+level*.43));
    if(!f)return h;
    const u=x-f.ox;
    let y=h;
    const q=(u-f.crest)/(f.high?220:320);
    if(Math.abs(q)<1)y-=(f.high?f.ridge:f.ridge*.44)*(.5+.5*Math.cos(Math.PI*q));
    if(f.bridge&&u>=822&&u<1282){
      const t=(u-822)/460;
      y+=Math.sin(t*Math.PI)*(25+12*Math.sin(s.time*4.8+f.phase));
    }
    if(f.rock&&Math.abs(u-1090)<54)y-=(14+chapter*2)*(.5+.5*Math.cos((u-1090)*Math.PI/54));
    return y;
  }
  const score=s=>Math.floor(s.far*.132)+s.coins*19+s.flips*180+(s.won?295:0);
  function finish(s,won,reason){
    s.done=true;s.won=won;s.reason=reason;
    s.stars=won?1+Number(s.coins>=s.coinsMax*.6)+Number(s.gas>=20):0;
  }
  // Dua pegas teredam mengangkat sasis dan memberi momen gaya pada titik poros.
  function integrate(s,h,gas,brake,sound){
    const sin=Math.sin(s.a),cos=Math.cos(s.a),old=s.contact;
    let ay=990,moment=0,slope=0;
    s.contact=0;
    for(const p of s.wheels){
      const xx=s.x+cos*p.arm,yy=s.y+sin*p.arm;
      const d=road(s,xx)-yy-17;
      const gradient=(road(s,xx+6)-road(s,xx-6))/12;
      p.length=clamp(d,12,36);
      if(d>36||cos<-.1)continue;
      const rel=s.vy+s.w*p.arm*cos-gradient*s.vx;
      const push=clamp((36-d)*59+rel*6.2,0,5700);
      if(!push)continue;
      ay-=push;moment-=push*p.arm*cos/1730;slope+=gradient;s.contact++;
    }
    if(s.contact){
      slope/=s.contact;
      if(!old){
        if(s.air>.22)sound('land');
        if(Math.abs(s.turn)>TAU-.68&&Math.abs(angle(s.a))<1.05){s.flips++;sound('flip');}
        if(Math.abs(angle(s.a)-Math.atan(slope))>1.21&&s.air>.16)s.bumps++;
      }
      s.turn=s.air=0;
      const target=319+s.boost*19;
      const accel=gas?clamp((target-s.vx)*3,0,411+s.boost*34):0;
      const drive=accel+clamp(slope*375,-340,340)-s.vx*.24-(brake?630:0);
      s.vx=clamp(s.vx+drive*h,0,target+65);
      moment+=(-s.w*3.4)+(gas?-1.5:brake?2:0);
    }else{
      s.air+=h;
      moment=(brake?20:gas?-18:0)-s.w*.6;
    }
    s.w=clamp(s.w+h*moment,-10,10);
    s.a=angle(s.a+h*s.w);
    if(!s.contact)s.turn+=s.w*h;
    s.vy=clamp(s.vy+h*ay,-610,810);
    s.x+=s.vx*h;s.y+=s.vy*h;
    if(Math.abs(s.a)>1.25){
      for(const arm of [-25,18]){
        const roofX=s.x+arm*cos+34*sin,roofY=s.y+arm*sin-34*cos;
        if(roofY>=road(s,roofX)-3){finish(s,false,'Jip terbalik');return;}
      }
    }
    if(s.y>road(s,s.x)+64)finish(s,false,'Jip terbalik');
  }
  function step(s,dt,input,sound=()=>{}){
    if(s.done)return;
    if(input.gas)s.started=true;
    if(!s.started)return;
    s.time+=dt;
    for(let n=0;n<3&&!s.done;n++)integrate(s,dt/3,input.gas,input.brake,sound);
    if(s.done)return;
    const launch=s.features[Math.floor(s.x/segment)];
    if(launch&&launch.high&&!launch.hit&&s.x>=launch.ox+launch.crest-48&&s.x<launch.ox+launch.crest+16){
      launch.hit=true;
      if(s.vx>224&&s.contact){
        s.vy=Math.min(s.vy,-295-s.def.chapter*12);
        s.w-=.48;sound('jump');
      }
    }
    s.far=Math.max(s.far,Math.min(s.x,s.def.end));
    s.gas=Math.max(0,s.gas-dt*(1.1+(input.gas?2.22:0)+s.def.chapter*.055));
    for(const p of s.items){
      if(p.taken||Math.abs(s.x-p.x)>49||Math.abs(s.y-road(s,p.x)+p.lift)>(p.kind==='fuel'?109:83))continue;
      p.taken=true;
      if(p.kind==='fuel'){s.gas=Math.min(100,s.gas+33);sound('fuel');}
      else{
        s.coins++;
        const next=Math.min(3,Math.floor(s.coins/8));
        if(next>s.boost){s.boost=next;sound('upgrade');}
        else sound('coin');
      }
    }
    if(s.def.boss){
      s.storm+=(197+s.def.chapter*7)*dt;
      if(s.storm>s.x-36){finish(s,false,'Tersapu longsor');return;}
    }
    if(s.x>=s.def.end)finish(s,true,'Finis!');
    else if(!s.gas)finish(s,false,'Bensin habis');
  }
  // Jaga arah roda sejajar dengan kemiringan yang terlihat di depan mobil.
  function driver(s,skill=1){
    if(!s.contact){
      const x=s.x+s.vx*.14;
      const target=Math.atan((road(s,x+38)-road(s,x-38))/76);
      const err=angle(s.a-target)+s.w*.19;
      return {gas:err>.1,brake:err<-.1};
    }
    const limit=154+skill*210;
    return {gas:s.vx<limit,brake:s.vx>limit+37};
  }
  if(typeof window==='undefined'){
    module.exports={campaign,start,step,road,driver,score};return;
  }
  const S=window.Supis,still=S.reducedMotion;
  let s,skin,camY,theme,notice,noticeTime,clock,dust,control,think;
  const pointers=new Map();
  const shell=S.mount({id:ID,pausable:true,campaign,
    hud:[{id:'score',label:'Skor',value:0},{id:'coins',label:'Koin',value:0},{id:'level',label:'Bukit',value:1}],
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level),onPause:()=>pointers.clear()
  });
  const view=S.canvas(shell.stage,880,540,'Rem di kiri, gas di kanan. Lepas gas di puncak bukit.');
  const {canvas,ctx:c}=view;
  const layers=Array.from({length:3},()=>document.createElement('canvas'));
  const palette=[
    ['#1677c9','#61d5f7','#fff1b8','#669bb0','#357f75','#266044','#b6f548','#429944','#b5733a','#602e38'],
    ['#65429c','#ff805e','#ffdb78','#d86849','#954645','#642744','#ffe294','#e28c45','#ba4c2e','#52243a'],
    ['#146798','#59bdbe','#f7ec93','#5a9c8f','#166c67','#0f414d','#a6ee6a','#388359','#75523e','#292539'],
    ['#3d67b9','#8bd5ff','#e0fbff','#6f9dcd','#4276af','#2c4882','#fcffff','#76c9e6','#4877ac','#213260'],
    ['#0c113f','#3c3e99','#f49bca','#684e9c','#332e6c','#161d45','#93fff0','#4976ac','#534b85','#1a163c']
  ];
  function hud(){
    shell.setHud('score',score(s));shell.setHud('coins',s.coins);shell.setHud('level',s.def.level+'/50');
  }
  function wear(){skin=S.skins.data(ID);}
  document.addEventListener('supis:skin',wear);
  function reset(level){
    s=start(level);pointers.clear();wear();dust=[];notice='';noticeTime=clock=think=0;
    control={gas:false,brake:false};camY=s.y;theme=palette[s.def.chapter];paint();hud();
  }
  function resize(){
    const tall=innerWidth<600&&innerHeight>innerWidth;
    view.setSize(tall?606:880,tall?704:540);
    if(s)paint();
  }
  resize();window.addEventListener('resize',resize);
  function rect(ctx,x,y,w,h,r,fill){
    ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
  }
  function line(ctx,x,y,u,v,width,color){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function dot(ctx,x,y,r,fill){
    ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
  }
  function poly(ctx,fill,...pts){
    ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
    ctx.closePath();ctx.fill();
  }
  function text(msg,x,y,size,color='#fff9e8'){
    c.font='900 '+size+'px system-ui';c.textAlign='center';c.fillStyle=color;c.fillText(msg,x,y);
  }
  function fir(b,x,y,h,color,snow){
    b.fillStyle=color;b.fillRect(x-h*.045,y-h*.58,h*.09,h*.6);
    for(let j=0;j<3;j++){
      const r=h*(.17+j*.05),cy=y-h+j*h*.21;
      poly(b,color,x,cy,x-r,cy+h*.45,x+r,cy+h*.45);
      if(snow)poly(b,'#d5f8ff',x,cy,x-r*.66,cy+h*.29,x,cy+h*.23,x+r*.66,cy+h*.29);
    }
  }
  function paint(){
    const h=view.h,w=view.w,ch=s.def.chapter;
    const [sky,mist,light,peak,pine,near]=theme;
    for(let i=0;i<3;i++){
      const layer=layers[i];
      layer.width=1320;layer.height=h;
      const b=layer.getContext('2d');
      if(i===0){
        const g=b.createLinearGradient(0,0,0,h*.71);
        g.addColorStop(0,sky);g.addColorStop(.49,mist);g.addColorStop(.87,light);
        b.fillStyle=g;b.fillRect(0,0,1320,h);
        const x=w*.73,y=h*.245;
        if(ch===4){
          for(let k=0;k<240;k++)dot(b,k*157%w,12+k*k*13%(h*.54),.5+k%4*.37,'#e6ffffcf');
          for(let k=0;k<110;k++){
            const u=k*8,v=95+Math.sin(k*.078)*35;
            const glow=b.createLinearGradient(u,v,u,v+111);
            glow.addColorStop(0,'#51ffd700');glow.addColorStop(.7,'#56ffd658');glow.addColorStop(1,'#84ffca00');
            b.fillStyle=glow;b.fillRect(u,v,9,111);
          }
        }
        const halo=b.createRadialGradient(x,y,30,x,y,136);
        halo.addColorStop(0,'#fff4b994');halo.addColorStop(1,'#ffecb600');
        dot(b,x,y,136,halo);
        if(ch===4){ // Sabit dipotong di canvas sendiri supaya langit di baliknya tetap utuh.
          const moon=document.createElement('canvas');moon.width=moon.height=90;
          const m=moon.getContext('2d');
          dot(m,45,45,44,'#fffbe0');m.globalCompositeOperation='destination-out';dot(m,62,34,39,'#000');
          b.drawImage(moon,x-45,y-45);
        }else dot(b,x,y,44,'#fffbe0');
      }else{
        const base=h*(i===1?.49:.65);
        for(let n=-1;n<12;n++){
          const x=n*132,y=base-(i===1?58:46)-Math.cos((n+10)%10*.63*3)*51;
          if(i===1){
            const height=h*.45;
            poly(b,peak,x-176,y+height,x-76,y+71,x-43,y+59,x,y,x+47,y+62,x+92,y+76,x+165,y+height);
            poly(b,'#16326548',x,y,x+47,y+62,x+92,y+76,x+165,y+height,x+22,y+height,x+39,y+144,x-10,y+82);
            if(ch!==1)poly(b,ch===4?'#cdafff':'#f1fcff',x-42,y+58,x,y,x+43,y+57,x+12,y+41,x+4,y+57,x-12,y+36);
          }else{
            dot(b,x,y+186,191,pine);
            for(let j=0;j<13;j++)fir(b,x-81+j*14,y+36+Math.sin(j)*7,28+(j*43+n*2)%27,pine,false);
          }
        }
        if(i===2){
          for(let j=0;j<10;j++){
            const x=j*132,y=base+25*Math.cos(j*.628*3);
            if(ch===1){
              rect(b,x+20,y-90,54,166,11,near);rect(b,x,y-75,44,150,7,near);
              rect(b,x+9,y-79,3,98,1,'#ffc37973');
            }else for(let k=0;k<6;k++)fir(b,x+k*24,y+63,87+34*Math.sin(k*7+j),near,ch===3);
          }
          // Kaki hutan dan kabut lembah, terlihat di bawah jembatan.
          if(ch!==1){
            const valley=b.createLinearGradient(0,base+30,0,h);
            valley.addColorStop(0,near);valley.addColorStop(.5,pine);valley.addColorStop(1,peak);
            b.fillStyle=valley;b.beginPath();b.moveTo(0,h);
            for(let x=0;x<=1320;x+=22)b.lineTo(x,base+40+25*Math.cos(x/1320*TAU*3));
            b.lineTo(1320,h);b.fill();
            for(let k=0;k<9;k++){
              const mx=(k*151+60)%1320,my=base+105+k%3*34;
              const fog=b.createRadialGradient(0,0,0,0,0,1);
              fog.addColorStop(0,'#ffffff3a');fog.addColorStop(1,'#ffffff00');
              for(const off of [-1320,0,1320]){b.save();b.translate(mx+off,my);b.scale(170,24);dot(b,0,0,1,fog);b.restore();}
            }
          }
        }
      }
    }
  }
  function scenery(){
    const {w,h}=view,t=still?0:clock;
    c.drawImage(layers[0],0,0);
    for(let j=0;j<7;j++){
      const x=((j*227+110-s.x*.07-t*5)%1340+1340)%1340-140,y=h*(.19+.035*(j%4));
      const color=s.def.chapter===4?'#a58dea55':'#ffffffac';
      rect(c,x,y,147,12,7,color);rect(c,x+32,y-10,95,19,10,color);
      rect(c,x+51,y-23,48,25,14,color);rect(c,x+149,y+5,29,5,3,color);
    }
    for(let i=1;i<=2;i++){
      const u=(s.x*(i===1?.14:.34))%1320;
      c.drawImage(layers[i],-u,0);if(1320-u<w)c.drawImage(layers[i],1320-u,0);
    }
    if(s.def.chapter===3||s.def.chapter===4)for(let i=0;i<80;i++){
      const x=((i*153-s.x*.51-t*41)%w+w)%w,y=(i*i*39+t*(28+i%7))%h;
      dot(c,x,y,1+i%3*.5,'#edffffa8');
    }
  }
  function mill(x,y){
    poly(c,'#fad9a7',x-20,y,x-10,y-83,x+10,y-83,x+20,y);
    poly(c,'#d59b76',x+2,y,x+3,y-83,x+10,y-83,x+20,y);
    rect(c,x-5,y-28,11,25,4,'#5c3847');
    poly(c,'#be3945',x-18,y-75,x,y-101,x+18,y-75);
    c.save();c.translate(x,y-79);c.rotate(still?.54:clock*.72);
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);
      line(c,0,0,0,-57,3,'#662e35');poly(c,'#fff6ce',1,-16,13,-18,13,-54,1,-57);
      line(c,1,-44,12,-42,5,'#ed5442');
    }
    dot(c,0,0,6,'#eea33c');c.restore();
  }
  function terrain(left,right){
    const [, , , , ,near,grass,side,earth,deep]=theme;
    const bottom=camY+view.h+370;
    const begin=Math.floor(left/11)*11;
    let prevY=road(s,begin);
    for(let i=Math.max(0,Math.floor(left/segment));i<=Math.floor(right/segment);i++){
      const f=s.features[i];if(!f)continue;
      const x=f.ox+653;
      if(s.def.chapter===0||s.def.chapter===2)mill(x,road(s,x)+7);
      else fir(c,x,road(s,x)+6,136,near,s.def.chapter===3);
      for(const dx of [129,189,1380,1444,1506]){
        const xx=f.ox+dx,y=road(s,xx)+16;
        if(s.def.chapter===1){
          rect(c,xx-7,y-67,14,68,7,'#297957');rect(c,xx-19,y-46,30,12,6,'#297957');
          rect(c,xx-21,y-56,9,18,4,'#297957');
        }else fir(c,xx,y,66+dx%59,near,s.def.chapter===3);
      }
      if(f.high){
        const u=f.ox+f.crest-76,v=road(s,u);
        line(c,u,v,u,v-67,5,'#342039');
        poly(c,'#ffd44d',u-21,v-67,u,v-88,u+21,v-67,u,v-46);
        poly(c,'#302845',u-13,v-60,u+10,v-75,u+10,v-60);
      }
    }
    for(let x=begin;x<right+11;x+=11){
      const f=s.features[Math.floor(x/segment)],u=f?x-f.ox:0,gy=road(s,x+11);
      if(f&&f.bridge&&u>=822&&u<1282){
        line(c,x-1,prevY+8,x+12,gy+8,13,'#522839');
        line(c,x,prevY+3,x+10,gy+3,8,'#d07738');
        line(c,x,prevY,x+9,gy,2,'#ffdf85');
        if(x%55===0){line(c,x,prevY,x,prevY-46,6,'#62343c');dot(c,x,prevY-46,4,'#ffcd68');}
        line(c,x-1,prevY-44,x+11,gy-44,3,'#8c5734');
      }else{
        poly(c,deep,x-1,prevY,x+12,gy,x+12,bottom,x-1,bottom);
        const d=53+Math.sin(x*1.3)*17;
        poly(c,earth,x-1,prevY,x+12,gy,x+12,gy+d,x-1,prevY+41);
        line(c,x-1,prevY+11,x+11,gy+11,16,side);
        line(c,x-1,prevY+3,x+11,gy+3,9,grass);
        if(x%33===0){
          const offset=75+Math.abs(Math.sin(x*7))*115;
          poly(c,earth+'7a',x-6,prevY+offset,x+3,prevY+offset-12,x+16,prevY+offset-1,x+2,prevY+offset+6);
          dot(c,x,prevY+29,3,deep+'99');
        }
      }
      prevY=gy;
    }
    for(const f of s.features){
      const x=f.ox+1090;
      if(!f.rock||x<left-60||x>right+60)continue;
      const y=road(s,x);
      poly(c,'#33354a',x-46,y+22,x-19,y+5,x+4,y-3,x+23,y+6,x+40,y+24);
      poly(c,'#939eb3',x-46,y+22,x-19,y+5,x+4,y-3,x+12,y+8);
      poly(c,'#65718b',x+4,y-3,x+23,y+6,x+31,y+19,x+12,y+8);
    }
  }
  function collectables(left,right){
    const t=still?0:clock;
    for(const p of s.items){
      if(p.taken||p.x<left-20||p.x>right+20)continue;
      const x=p.x,y=road(s,x)-p.lift+4*Math.sin(t*3+x);
      if(p.kind==='coin'){
        c.save();c.translate(x,y);c.scale(.72+.28*Math.cos(t*5+x*.031),1);
        dot(c,0,0,16,'#b76014');dot(c,0,-2,15,'#fff19d');dot(c,0,-2,12,'#ffc022');dot(c,0,-2,9,'#e78b10');
        poly(c,'#fff581',0,-10,6,-2,0,6,-6,-2);c.restore();
      }else{
        rect(c,x-18,y-18,36,39,5,'#6f2435');rect(c,x-15,y-16,30,33,4,'#ff4348');
        rect(c,x-13,y-23,12,6,1,'#22233a');rect(c,x+2,y-22,12,9,2,'#aa2835');
        rect(c,x-10,y-3,20,6,1,'#fff6bb');rect(c,x-3,y-10,6,20,1,'#fff6bb');
        poly(c,'#fffef5',x-10,y-42,x+10,y-42,x,y-29);
      }
    }
    if(s.def.end<right+52){
      const x=s.def.end,y=road(s,x);
      line(c,x,y,x,y-162,8,'#302542');
      for(let j=0;j<5;j++)for(let k=0;k<8;k++)rect(c,x+k*11,y-162+j*11,11,11,0,(j+k)%2?'#192636':'#fffbe8');
      dot(c,x,y-165,7,'#ffc738');
    }
  }
  function jeep(){
    for(const p of dust){
      c.globalAlpha=p.life/.5;
      dot(c,p.x,p.y,p.size*(1.25-p.life),p.color);
    }
    c.globalAlpha=1;
    c.save();c.translate(s.x,road(s,s.x));c.rotate(Math.atan((road(s,s.x+25)-road(s,s.x-25))/50));
    c.scale(1,.16);dot(c,0,0,57,'#20172d74');c.restore();
    for(const p of s.wheels){
      const x=s.x+Math.cos(s.a)*p.arm,y=s.y+Math.sin(s.a)*p.arm;
      const lean=s.a*clamp(s.air*9,0,1);
      p.wx=x-Math.sin(lean)*p.length;p.wy=y+Math.cos(lean)*p.length;
      c.save();c.translate(x,y);c.rotate(lean);
      line(c,0,0,0,p.length,8,'#2c2037');
      for(let i=0;i<4;i++)line(c,-5,i*4,5,i*4+4,3,'#ffd844');
      c.restore();
    }
    c.save();c.translate(s.x,s.y);c.rotate(s.a);skin.body(c,skin,still?0:clock);c.restore();
    for(const p of s.wheels)skin.wheel(c,p.wx,p.wy,s.x/17);
  }
  function pedal(x,w,h,color,pressed,label){
    const y=h-97+(pressed?6:0);
    rect(c,x,y,w,82,19,'#0c132dc7');
    rect(c,x+4,y+3,w-8,pressed?69:73,16,color);
    rect(c,x+10,y+7,w-20,4,2,'#ffffff6b');
    for(let i=0;i<3;i++)for(const a of [x+15,x+w-25])rect(c,a,y+24+i*11,10,5,2,'#00052955');
    text(label,x+w/2,y+51,27,'#121d34');
  }
  function ui(){
    const {w,h}=view,small=canvas.clientWidth<500;
    const size=small?24:20;
    const width=small?222:236;
    rect(c,15,15,width,53,14,'#0e183adb');
    rect(c,31,53,width-32,9,4,'#10152d');
    rect(c,31,53,Math.max(1,(width-32)*s.gas/100),9,4,s.gas<25?'#ff4057':'#72ed7e');
    text('BENSIN '+Math.ceil(s.gas)+'%',15+width/2,44,size,'#fff');
    const route=s.def.boss?'Longsor '+Math.max(0,Math.floor((s.x-s.storm)/10))+' m':lands[s.def.chapter];
    rect(c,w-254,15,239,53,14,s.def.boss?'#811c36e8':'#0e183adb');text(route,w-134,49,size);
    rect(c,20,79,w-40,11,5,'#19244480');rect(c,20,79,Math.max(10,(w-40)*s.far/s.def.end),11,5,'#ffd24d');
    dot(c,20+(w-40)*s.far/s.def.end,84,8,'#fff5b6');
    if(S.bot)return;
    const pw=small?154:181;
    pedal(16,pw,h,'#ff6464',control.brake,'REM');
    pedal(w-pw-16,pw,h,'#83e95e',control.gas,'GAS');
    const d=Math.floor(s.far/10)+' / '+Math.floor(s.def.end/10)+' m';
    text(d,w/2,h-60,size);
    text('MESIN '+(s.boost+1)+'  ·  '+Math.round(s.vx*.36)+' km/j',w/2,h-29,small?20:18,'#ffe29b');
    const tip=!s.started?'Tahan gas untuk mulai':noticeTime>0?notice:s.air>.18?'Rem untuk menunduk':s.gas<25?'Cari jeriken!':'';
    if(tip){
      rect(c,w/2-166,h-161,332,46,18,'#101832dc');
      text(tip,w/2,h-130,size);
    }
  }
  function render(){
    if(!s)return;
    const {w,h}=view,left=s.x-w*.29,right=left+w;
    scenery();c.save();c.translate(-left,h*.515-camY);
    terrain(left,right);collectables(left,right);
    if(s.def.boss&&s.storm>left-180){
      for(let i=0;i<28;i++){
        const y=camY+200-i*22,x=s.storm-65+36*Math.sin(i*27+(still?0:clock*5));
        dot(c,x,y,62+i%3*9,i%2?'#895956':'#d99974');
        dot(c,x+56,y+21,9+i%5,'#613734');
      }
    }
    jeep();c.restore();ui();
  }
  function effect(name){
    const sounds={coin:'coin',fuel:'powerup',flip:'streak',upgrade:'orbit-power',jump:'shoot',land:'fishHit'};
    S.sound.play(sounds[name],name==='coin'?1+s.coins%5*.07:1);
    const msg={fuel:'Bensin +33%',upgrade:'Mesin tingkat '+(s.boost+1),flip:'Salto +180'};
    if(msg[name]){notice=msg[name];noticeTime=name==='flip'?1.5:1.05;}
  }
  function update(dt){
    if(!S.bot){
      const down=(a,b)=>shell.keys.has(a)||shell.keys.has(b);
      let gas=down('ArrowRight','KeyD'),brake=down('ArrowLeft','KeyA');
      for(const v of pointers.values())if(v)gas=true;else brake=true;
      control={gas:gas&&!brake,brake};
    }
    clock+=dt;noticeTime=Math.max(0,noticeTime-dt);
    step(s,dt,control,effect);hud();
    camY+=(s.y-camY)*.13;
    if(!still){
      for(const p of dust){p.life-=dt;p.x-=dt*24;p.y-=dt*27;}
      dust=dust.filter(p=>p.life>0);
      if(s.contact&&s.vx>50&&dust.length<25&&Math.floor(clock*60)%2===0){
        const x=s.x-45;
        dust.push({x,y:road(s,x)-8,life:.5,size:5+4*Math.sin(clock*135),
          color:skin.id==='safir'?'#efffff':skin.id==='perak'?'#ffe179':'#fee1a9a6'});
      }
    }
    if(s.done)shell.finish({result:s.won?'win':'lose',stars:s.stars,score:score(s),title:s.reason,
      message:Math.floor(s.far/10)+' m · '+s.coins+' koin · '+s.flips+' salto. '+(s.won?'Waktu '+s.time.toFixed(1)+' detik.':'Turunkan hidung jip dengan rem saat melompat.')});
  }
  function point(e){
    pointers.set(e.pointerId,view.toLogical(e).x>=view.w/2);
  }
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing')return;
    canvas.setPointerCapture(e.pointerId);point(e);S.sound.play('click');
  };
  canvas.onpointermove=e=>{if(pointers.has(e.pointerId))point(e);};
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);

  shell.onKey(code=>['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(code));
  shell.loop(update,render);
  shell.bot((dt,ai)=>{
    think-=dt;
    if(think<=0){
      think=.21-ai.skill*.15;
      control=driver(s,ai.skill);
      if(ai.level==='easy'&&ai.rand()<.16)control={gas:false,brake:true};
    }
  });
  shell.ready();
})();
