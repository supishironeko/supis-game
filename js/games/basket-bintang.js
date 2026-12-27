(function(){
  'use strict';
  const ID='basket-bintang', R=.54, B=.205, H=3.12, G=9.81, launchY=1.96;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const places=['Gang Pelangi','Pantai Senja','Atap Kota','Menara Aurora','Stasiun Bintang'];
  const campaign=Array.from({length:50},(_,i)=>{
    const level=i+1,chapter=Math.floor(i/10),boss=level%10===0;
    const target=(boss?6:3)+Math.floor(chapter/2)+(i%3===2?1:0);
    const moving=level>=5;
    return {level,chapter,boss,target,moving,limit:target+(boss?1:2),
      name:places[chapter]+' · '+(boss?'Final':i%10+1),
      goal:'Masukkan '+target+' bola. '+(boss?'Ring bergerak naik turun.':level>=14?'Baca angin dan gerak papan.':moving?'Antisipasi ring bergeser.':'Usap ke atas menuju ring.')};
  });
  function start(level){
    const def=campaign[level-1];
    return {def,t:0,used:0,left:def.limit,made:0,score:0,combo:0,ball:null,done:false,stars:0,net:0,bonus:false};
  }
  function hoop(g,t=g.t){
    const d=g.def,w=.61+d.level*.018+(d.boss?.29:0);
    const a=t*w+d.level*1.73;
    return {
      x:d.moving?Math.sin(a)*(.6+d.chapter*.11):d.level===1?0:.52*Math.sin(d.level),
      y:H+(d.boss?.33*Math.sin(a*1.34):0),
      z:d.level>=21?.45*Math.sin(a*.83):0
    };
  }
  const wind=g=>g.def.level<14?0:(.44+g.def.level*.019)*Math.sin(g.used*4.1+g.def.level);
  const travel=g=>1.09+g.def.chapter*.042;
  function velocity(g,aim,power){
    const t=travel(g);
    return {x:aim/t,y:(H-launchY)/t+.5*G*t,z:-(5+power)/t};
  }
  function shoot(g,aim,power){
    if(g.ball||g.done)return;
    const v=velocity(g,clamp(aim,-2.1,2.1),clamp(power,-1.35,1.35));
    g.ball={x:0,y:launchY,z:5,vx:v.x,vy:v.y,vz:v.z,wind:wind(g),age:0,rim:false,board:false,hit:false};
    g.bonus=(g.used+1)%3===0;
    g.left--;g.used++;
  }
  // Perkirakan waktu bola memotong ketinggian ring pada lintasan turun.
  function plan(g){
    const t=travel(g),v=velocity(g,0,0);
    let dt=t;
    for(let i=0;i<5;i++){
      const y=hoop(g,g.t+dt).y;
      dt=(v.y+Math.sqrt(v.y*v.y-2*G*(y-launchY)))/G;
    }
    const h=hoop(g,g.t+dt);
    return [(h.x-wind(g)*dt*dt*.5)*t/dt,(5-h.z)*t/dt-5];
  }
  function step(g,dt,sound=()=>{}){
    if(g.done)return;
    const prev=hoop(g);
    g.t+=dt;g.net=Math.max(0,g.net-dt);
    const b=g.ball;
    if(!b)return;
    const q=hoop(g),old=b.y;
    b.age+=dt;
    b.x+=b.vx*dt+.5*b.wind*dt*dt;b.vx+=b.wind*dt;
    b.y+=b.vy*dt-.5*G*dt*dt;b.vy-=G*dt;b.z+=b.vz*dt;
    const x=b.x-q.x,y=b.y-q.y,z=b.z-q.z,d=Math.hypot(x,z);
    if(!b.hit){
      const ux=(q.x-prev.x)/dt,uy=(q.y-prev.y)/dt,uz=(q.z-prev.z)/dt;
      if(z<-.74+B&&z>-.99&&Math.abs(x)<1.31&&y>-.22&&y<1.37&&b.vz<uz){
        b.z=q.z-.74+B;b.vz=uz-(b.vz-uz)*.68;b.vy*=.91;b.board=true;sound('hit',.75);
      }
      // Normale dari titik terdekat pada lingkaran besi. Termasuk kecepatan papan.
      const len=Math.hypot(d-R,y);
      if(len<B+.032&&len>0&&d>0){
        const nx=x/d*(d-R)/len,ny=y/len,nz=z/d*(d-R)/len;
        const vn=(b.vx-ux)*nx+(b.vy-uy)*ny+(b.vz-uz)*nz;
        const pen=B+.033-len;
        b.x+=nx*pen;b.y+=ny*pen;b.z+=nz*pen;
        if(vn<0){
          b.vx-=nx*vn*1.62;b.vy-=ny*vn*1.62;b.vz-=nz*vn*1.62;
          if(!b.rim)sound('hit',1.55);
          b.rim=true;
        }
      }
      if(old>=prev.y&&b.y<q.y&&d<R-.15&&b.vy<0){
        b.hit=true;b.at=b.age;g.made++;g.net=.62;
        g.combo=b.board||b.rim?0:g.combo+1;
        g.score+=100+Math.min(4,g.combo)*30+(g.bonus?100:0);
        if(g.combo===3){g.left++;b.extra=true;}
        sound(g.combo?'streak':'coin',1+g.combo*.07);
      }
    }else if(y>-.77){
      b.vx+=(q.x-b.x)*dt*49;b.vz+=(q.z-b.z)*dt*49;
      b.vx*=Math.exp(-8*dt);b.vz*=Math.exp(-8*dt);
    }
    if(b.y<B&&b.vy<0){b.y=B;b.vy*=-.55;b.bounced=true;sound('hit',.62);}
    if(b.hit?b.age-b.at>.68:b.age>2.36||b.bounced&&b.vy<0){
      if(!b.hit){g.combo=0;sound('error');}
      g.ball=null;g.bonus=false;
      if(g.made>=g.def.target||!g.left){
        g.done=true;
        g.stars=g.made<g.def.target?0:Math.max(1,3-(g.used-g.made));
        if(g.stars)g.score+=g.left*45;
      }
    }
  }
  if(typeof window==='undefined'){
    module.exports={campaign,start,hoop,shoot,plan,step,wind,travel};return;
  }
  const S=window.Supis,T=window.THREE;
  let g,aim,power,drag,skin,botWait,clock,notice,timer,skyKey;
  const shell=S.mount({id:ID,campaign,pausable:true,
    hud:[{id:'score',label:'Skor',value:0},{id:'target',label:'Masuk',value:'0/3'},{id:'left',label:'Bola',value:5}],
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level),onPause(){drag=null;}
  });
  let renderer;
  try{renderer=new T.WebGLRenderer({antialias:devicePixelRatio<2,powerPreference:'high-performance'});}
  catch{shell.stage.textContent='WebGL tidak tersedia. Aktifkan akselerasi grafis di peramban.';return;}
  const canvas=renderer.domElement,status=document.createElement('div'),tip=document.createElement('div');
  canvas.className='stage-canvas';canvas.style.cssText='--w:16;--h:10';
  canvas.setAttribute('aria-label','Usap ke atas untuk melempar bola basket.');
  status.className='bb-status';tip.className='bb-tip';
  shell.stage.append(canvas,status,tip);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.05,60);
  cam.position.set(0,2.54,7.5);
  cam.lookAt(0,2.32,0);
  function texture(w,h){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;
    const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;
    return {map,c:el.getContext('2d')};
  }
  const sky=texture(1536,960),court=texture(1024,1024),leather=texture(256,128);
  scene.background=sky.map;
  const moods=[
    ['#224191','#f0678c','#ffb564','#4f2455','#251b44','#15797c','#fd9b46'],
    ['#4a2584','#ff6886','#ffcd79','#663070','#36184f','#0f829b','#fff375'],
    ['#0d1854','#553499','#fd6aac','#24186b','#111333','#24316a','#40f9ff'],
    ['#060d35','#164a91','#47fabc','#1b3267','#121237','#154b68','#91ff93'],
    ['#050928','#42218b','#f758c3','#331155','#160e3e','#2f1d6d','#ffce53']
  ];
  function paintSky(){
    const [top,mid,bottom,far,near,paint,accent]=moods[g.def.chapter];
    const c=sky.c,n=g.def.chapter;
    const gradient=c.createLinearGradient(0,0,0,555);
    gradient.addColorStop(0,top);gradient.addColorStop(.62,mid);gradient.addColorStop(1,bottom);
    c.fillStyle=gradient;c.fillRect(0,0,1536,960);
    for(let i=0;i<280;i++){
      c.fillStyle=i%4?'#ffffff74':'#fff6ce';c.fillRect(i*631%1536,i*i*193%410,i%3+1,i%3+1);
    }
    if(n===3){
      for(let k=0;k<3;k++)for(let i=0;i<256;i++){
        const y=90+k*74+Math.sin(i*.034+k*2)*52,high=170+Math.sin(i*.31+k)*34;
        const glow=c.createLinearGradient(0,y-high,0,y+22);
        glow.addColorStop(0,'#b07dff00');glow.addColorStop(.72,k===1?'#9a7dff30':'#4dffb83a');glow.addColorStop(1,'#7dffd200');
        c.fillStyle=glow;c.fillRect(i*6,y-high,6.5,high+22);
      }
    }
    const sunX=cam.aspect<1?529:354,sunY=n===4?212:297;
    const halo=c.createRadialGradient(sunX,sunY,72,sunX,sunY,230);
    halo.addColorStop(0,'#ffe2a770');halo.addColorStop(1,'#ffe2a700');
    c.fillStyle=halo;c.fillRect(sunX-230,sunY-230,460,460);
    const moon=document.createElement('canvas');moon.width=moon.height=190;
    const m=moon.getContext('2d'),disc=m.createLinearGradient(0,0,0,190);
    disc.addColorStop(0,'#fffbe2');disc.addColorStop(1,n<2?'#ffd98c':'#ffeec0');
    m.fillStyle=disc;m.beginPath();m.arc(95,95,94,0,Math.PI*2);m.fill();
    if(n===2||n===3){m.globalCompositeOperation='destination-out';m.beginPath();m.arc(131,70,86,0,Math.PI*2);m.fill();}
    c.drawImage(moon,sunX-95,sunY-95);
    if(n===4){
      c.strokeStyle='#ffd7ed';c.lineWidth=13;
      c.beginPath();c.ellipse(sunX,sunY,179,31,-.4,0,Math.PI*2);c.stroke();
    }
    for(let j=0;j<2;j++){
      for(let i=0;i<42;i++){
        const x=i*41+j*10,h=44+(i*i*53+j*77)%((n===2||n===4)?245:127);
        const y=517-h+j*27;
        c.fillStyle=j?near:far;
        c.fillRect(x,y,43,600-y);
        if(n===0){
          c.beginPath();c.moveTo(x-4,y);c.lineTo(x+19,y-26);c.lineTo(x+47,y);
          c.fill();
          c.fillStyle='#ff9875';c.fillRect(x-2,y,43,4);
        }else if(n>=2)c.fillRect(x+18,y-24,3,28);
        for(let k=0;k<9;k++)for(let m=0;m<3;m++){
          c.fillStyle=(k*11+m*5+i*7)%4===0?accent:'#ffffff21';
          c.fillRect(x+4+m*11,y+9+k*17,6,8);
        }
      }
    }
    if(n===0||n===1){
      for(const side of [1,-1]){
        c.save();c.translate(side===1?0:1536,0);c.scale(side,1);
        c.strokeStyle=near;c.lineWidth=5;
        c.beginPath();c.moveTo(0,12);c.quadraticCurveTo(320,200,768,72);c.stroke();
        for(let k=0;k<15;k++){
          const t=(k+.4)/15,x=640*t*(1-t)+768*t*t,y=12*(1-t)**2+400*t*(1-t)+72*t*t;
          c.fillStyle=['#ff5261','#ffcc46','#43e7d5'][k%3];
          c.beginPath();c.moveTo(x-15,y);c.lineTo(x+16,y);c.lineTo(x+3,y+36);c.fill();
        }
        if(n===1){
          c.strokeStyle=near;c.lineWidth=14;c.beginPath();c.moveTo(291,550);c.quadraticCurveTo(310,369,235,247);c.stroke();
          for(let i=0;i<9;i++){
            c.beginPath();c.moveTo(235,247);c.quadraticCurveTo(235+Math.sin(i*38)*98,135,235+Math.sin(i*38)*157,265+Math.cos(i*9)*81);c.stroke();
          }
        }
        c.restore();
      }
    }
    c.fillStyle=near;c.fillRect(0,542,1536,420);
    c.fillStyle=accent;c.fillRect(0,547,1536,6);
    sky.map.repeat.x=Math.min(1,cam.aspect/1.6);sky.map.offset.x=(1-sky.map.repeat.x)/2;
    sky.map.needsUpdate=true;
    const a=court.c;
    a.fillStyle=paint;a.fillRect(0,0,1024,1024);
    a.fillStyle=far;a.fillRect(352,0,320,627);
    for(let i=0;i<90;i++){
      a.fillStyle=['#ffffff0d','#06082a16','#0000000f','#ffffff04'][i%4];a.fillRect(i*12,0,11,1024);
    }
    // Pantulan cahaya langit di lantai supaya lapangan terasa mengilap.
    const gloss=a.createLinearGradient(0,0,0,760);
    gloss.addColorStop(0,bottom+'8c');gloss.addColorStop(.35,mid+'38');gloss.addColorStop(1,mid+'00');
    a.fillStyle=gloss;a.fillRect(0,0,1024,760);
    for(const x of [170,854]){
      const pool=a.createRadialGradient(x,430,0,x,430,250);
      pool.addColorStop(0,accent+'4a');pool.addColorStop(1,accent+'00');
      a.fillStyle=pool;a.fillRect(x-250,180,500,500);
    }
    a.lineWidth=5;a.strokeStyle='#f8edef';
    a.strokeRect(352,0,320,627);
    a.beginPath();a.arc(512,627,147,0,Math.PI*2);a.stroke();
    a.beginPath();a.arc(512,417,372,0,Math.PI);a.stroke();
    a.fillStyle=accent;
    for(let i=-4;i<=4;i++)a.fillRect(512+i*103-35,308,70,6);
    court.map.needsUpdate=true;
    skyKey=n;
  }
  const flat=color=>new T.MeshBasicMaterial({color});
  const cube=new T.BoxGeometry(),black=flat(0x181333),white=flat(0xfff6dc),bright=flat(0xff461c),gold=flat(0xffdc4f);
  function mesh(shape,mat,x=0,y=0,z=0,parent=scene){
    const m=new T.Mesh(shape,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  function beam(parent,mat,x,y,z,w,h,d){
    const m=mesh(cube,mat,x,y,z,parent);m.scale.set(w,h,d);return m;
  }
  const floor=mesh(new T.PlaneGeometry(20,20),new T.MeshBasicMaterial({map:court.map}),0,0,-2);
  floor.rotation.x=-Math.PI/2;
  // Penonton di balik garis, pagar, dan lampu sorot. Satu gambar per jenis benda.
  const fans=new T.InstancedMesh(new T.CapsuleGeometry(.2,.42,3,8),flat(0xffffff),66);
  const faces=new T.InstancedMesh(new T.SphereGeometry(.15,10,8),flat(0xffffff),66);
  const tint=new T.Color();
  for(let i=0;i<66;i++){
    fans.setColorAt(i,tint.set(['#e8475d','#f4b544','#35c3b4','#5a7be0','#e9e4f2','#a45bd0'][(i*7+i%5)%6]).multiplyScalar(i<33?.62:.86));
    faces.setColorAt(i,tint.set(['#8a5236','#c98a5e','#efb98a','#6b3d2b'][(i*5+1)%4]).multiplyScalar(i<33?.66:.92));
  }
  fans.frustumCulled=faces.frustumCulled=false;scene.add(fans,faces);
  beam(scene,flat(0x1a1738),0,.36,-5.9,34,.74,.08);
  const trim=beam(scene,flat(0xffffff),0,.74,-5.88,34,.05,.1);
  const rays=new T.Group();scene.add(rays);
  {
    const el=texture(4,64),c=el.c,g=c.createLinearGradient(0,0,0,64);
    g.addColorStop(0,'#ffffff');g.addColorStop(1,'#000000');c.fillStyle=g;c.fillRect(0,0,4,64);el.map.needsUpdate=true;
    const mat=new T.MeshBasicMaterial({map:el.map,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
    for(const s of [-1,1]){
      const m=mesh(new T.ConeGeometry(1.5,7.4,24,1,true),mat,s*3.95,3.12,-5.25,rays);
      m.rotation.z=s*-.42;
      beam(scene,black,s*5.6,3.2,-5.4,.12,7,.12);
      beam(scene,flat(0xfff4cf),s*5.45,6.55,-5.3,.95,.42,.1);
    }
  }
  function cheer(t){
    const jump=g.net>0?.3:.035;
    for(let i=0;i<66;i++){
      const back=i<33,x=(i%33-16)*.74+(back?.37:0),y=(back?.98:.66)+Math.abs(Math.sin(t*(g.net>0?11:2.4)+i*1.9))*jump,z=back?-6.9:-6.3;
      dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);
      dummy.position.set(x,y,z);dummy.updateMatrix();fans.setMatrixAt(i,dummy.matrix);
      dummy.position.y=y+.52;dummy.updateMatrix();faces.setMatrixAt(i,dummy.matrix);
    }
    fans.instanceMatrix.needsUpdate=faces.instanceMatrix.needsUpdate=true;
  }
  const hoopGroup=new T.Group();scene.add(hoopGroup);
  beam(hoopGroup,black,0,-1.42,-1.68,.19,4.5,.2);
  beam(hoopGroup,black,0,.44,-1.22,.18,.22,1.02);
  beam(hoopGroup,bright,0,-1.93,-1.55,.29,3,.21);
  const glass=new T.MeshBasicMaterial({color:0x1d2051,transparent:true,opacity:.67});
  beam(hoopGroup,glass,0,.57,-.78,2.5,1.47,.07);
  for(const sign of [-1,1]){
    beam(hoopGroup,white,sign*1.25,.57,-.74,.055,1.52,.06);
    beam(hoopGroup,white,0,.57+sign*.74,-.74,2.5,.05,.06);
    beam(hoopGroup,white,sign*.53,.39,-.69,.046,.69,.04);
    beam(hoopGroup,white,0,.39+sign*.345,-.69,1.09,.046,.04);
    beam(hoopGroup,bright,sign*.93,1.31,-.695,.69,.065,.04);
  }
  beam(hoopGroup,bright,0,-.03,-.62,.39,.11,.21);
  const ring=mesh(new T.TorusGeometry(R,.036,10,56),flat(0xfa4116),0,0,0,hoopGroup);
  ring.rotation.x=Math.PI/2;
  const net=new T.Group();hoopGroup.add(net);
  const cords=[];
  function knot(i,j){
    const a=(i+j*.5)*Math.PI/6,r=R-.053*j;
    return [Math.sin(a)*r,-j*.158-.02,Math.cos(a)*r];
  }
  for(let j=0;j<5;j++)for(let i=0;i<12;i++){
    cords.push(...knot(i,j),...knot(i-1,j+1),...knot(i,j),...knot(i,j+1));
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(cords,3));
  net.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xfffafa})));
  const ball=mesh(new T.SphereGeometry(B,32,24),new T.MeshPhongMaterial({map:leather.map,shininess:16}));
  const shade=mesh(new T.CircleGeometry(.28,20),new T.MeshBasicMaterial({color:0x081036,transparent:true,opacity:.42}));
  shade.rotation.x=-Math.PI/2;
  const sun=new T.DirectionalLight(0xfff1de,2.5);sun.position.set(-5,7,4);
  scene.add(sun,new T.HemisphereLight(0xfff5ff,0xf28bb3,1.9));
  const marker=mesh(new T.TorusGeometry(.16,.016,6,28),flat(0xffffff));
  marker.rotation.x=Math.PI/2;
  const dots=new T.InstancedMesh(new T.SphereGeometry(.026,7,5),gold,20);
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.05),flat(0xffc844),55);
  const dummy=new T.Object3D();
  dots.frustumCulled=sparks.frustumCulled=false;scene.add(dots,sparks);
  function instance(batch,x,y,z,w,h,d){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
    batch.setMatrixAt(batch.count++,dummy.matrix);
  }
  function paintBall(){
    skin.paint(leather.c,256,128,skin,clock);
    leather.map.needsUpdate=true;
  }
  function wear(){skin=S.skins.data(ID);paintBall();}
  document.addEventListener('supis:skin',wear);
  function hud(){
    shell.setHud('score',g.score);shell.setHud('target',g.made+'/'+g.def.target);shell.setHud('left',g.left);
  }
  function reset(level){
    g=start(level);aim=power=botWait=clock=timer=0;drag=null;notice='';skyKey=-1;
    wear();hud();
  }
  let width,height,last=0,slow=0,ratio=Math.min(devicePixelRatio,S.bot?1:1.75),lastPaint=-1;
  function label(el,value){if(el.textContent!==value)el.textContent=value;}
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!g||!w||!h)return;
    const now=performance.now();
    if(shell.state==='playing'&&now-last>40&&ratio>.72&&++slow>15){ratio=Math.max(.7,ratio*.8);width=0;slow=0;}
    last=now;
    if(w!==width||h!==height){
      width=w;height=h;renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      cam.aspect=w/h;cam.updateProjectionMatrix();skyKey=-1;
    }
    if(skyKey!==g.def.chapter)paintSky();
    const b=g.ball,q=hoop(g),fire=g.combo>=2,small=w<240;
    const still=S.reducedMotion;
    cheer(still?0:clock);trim.material.color.set(moods[g.def.chapter][6]);
    hoopGroup.position.set(q.x,q.y,q.z);
    const sway=still?0:g.net*Math.sin(g.net*23);
    net.scale.y=1+g.net*.73;net.rotation.x=sway*.64;net.rotation.z=sway*.29;
    ring.material.color.set(g.net?0xffbe20:0xfa4116);
    ball.position.set(b?b.x:0,b?b.y:launchY,b?b.z:5);
    ball.rotation.set(b?b.age*6:-.23,b?b.age*.45:.57,.41);
    ball.material.emissive.set(fire?0x802310:0x000000);
    if(skin.id==='safir'&&!still&&Math.floor(clock*12)!==lastPaint){lastPaint=Math.floor(clock*12);paintBall();}
    shade.position.set(ball.position.x,.01,ball.position.z);
    dots.count=sparks.count=0;
    marker.visible=!b;
    if(!b){
      const v=velocity(g,aim,power),t=travel(g),a=wind(g);
      for(let j=3;j<20;j++){
        const k=j*t/20;
        instance(dots,v.x*k+a*k*k*.5,launchY+v.y*k-G*k*k*.5,5+v.z*k,1,1,1);
      }
      marker.position.set(aim+a*t*t*.5,H,-power);
      const p=plan(g);
      marker.material.color.set(Math.hypot(aim-p[0],power-p[1])<.21?0x52ffb1:0xffffff);
    }
    if(!still){
      const stars=skin.id==='mahkota';
      sparks.material.color.set(fire&&skin.id==='perak'?0xff531a:stars?0xffdc45:0xffbd39);
      if(g.net>0)for(let i=0;i<32;i++){
        const t=.62-g.net;
        instance(sparks,q.x+Math.sin(i*4)*t*2.3,q.y+t*(i%6*.85)-t*t*6,q.z+Math.cos(i*4)*t*2.3,.66,g.net*2.4,.66);
      }
      if(fire||stars)for(let i=0;i<22;i++){
        const t=(i*.73+clock*1.75)%1;
        const x=ball.position.x+Math.sin(i*3.5)*.19,y=ball.position.y+Math.cos(i*3.5)*.19;
        instance(sparks,x,y+(b?-b.vy*.08*t:t*.27),ball.position.z+(b?t*.49:0),.8-t*.6,stars?.74:2.2-t,.6);
      }
    }
    dots.instanceMatrix.needsUpdate=sparks.instanceMatrix.needsUpdate=true;
    const air=b?b.wind:wind(g),arrow=Math.abs(air)<.05?'':(air<0?' ← ':' → ')+Math.abs(air).toFixed(1);
    const extra=b?g.bonus:(g.used+1)%3===0;
    label(status,(small?'Lv '+g.def.level:g.def.name)+(arrow?(small?'':' · Angin')+arrow:'')+(extra?' · +100':''));
    label(tip,timer?notice:b?'Melaju!':drag?'Lepas untuk melempar':fire?'Menyala ×'+g.combo:small?'Usap ke atas':'Usap ke atas ke arah ring');
    renderer.render(scene,cam);
  }
  function toss(){
    if(shell.state!=='playing'||g.ball)return;
    shoot(g,aim,power);S.sound.play('orbit-shot');drag=null;timer=0;hud();
  }
  function adjust(e){
    const dx=(e.clientX-drag.x)/canvas.clientWidth,dy=(drag.y-e.clientY)/canvas.clientHeight;
    aim=clamp(dx*7,-2.1,2.1);
    const raw=dy*4-1.55;
    power=clamp(Math.abs(raw)<.24?0:raw-Math.sign(raw)*.24,-1.35,1.35);
    return dy>.085;
  }
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing'||drag||g.ball)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{if(drag&&e.pointerId===drag.id)adjust(e);};
  canvas.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(adjust(e))toss();else{aim=power=0;drag=null;}
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  shell.onKey((code,info)=>{
    if(code==='Space'||code==='Enter'){if(!info.repeat)toss();return true;}
    return ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code);
  });
  function update(dt){
    clock+=dt;timer=Math.max(0,timer-dt);
    if(!g.ball&&!drag&&!S.bot){
      const held=k=>Number(shell.keys.has(k));
      aim=clamp(aim+(held('ArrowRight')-held('ArrowLeft'))*dt*1.74,-2.1,2.1);
      power=clamp(power+(held('ArrowUp')-held('ArrowDown'))*dt*1.46,-1.35,1.35);
    }
    const before=g.made,b=g.ball;
    for(let j=0;j<3;j++)step(g,dt/3,(n,p)=>S.sound.play(n,p));
    if(g.made!==before){
      notice=b.extra?'Bola ekstra!':b.board?'Pantulan papan!':b.rim?'Masuk!':g.combo>1?'Bersih ×'+g.combo:'Bersih!';
      timer=1.08;hud();
    }
    if(b&&!g.ball){
      if(!b.hit){notice='Meleset';timer=.59;}
      aim=power=botWait=0;
    }
    if(g.done)shell.finish({score:g.score,stars:g.stars,result:g.stars?'win':'lose',
      title:g.stars===3?'Sempurna!':g.stars?'Target tercapai!':'Bola habis',
      message:g.made+' masuk dari '+g.used+' lemparan · '+g.score+' poin'});
  }
  shell.loop(update,draw);
  shell.bot((dt,ai)=>{
    if(g.ball)return;
    botWait+=dt;
    const p=plan(g);
    aim=p[0];power=p[1];
    if(botWait<1.55-ai.skill)return;
    const spread={easy:g.used?1.32:.32,medium:.57,hard:.24}[ai.level];
    aim+=(ai.rand()-.5)*spread;power+=(ai.rand()-.5)*spread;toss();
  });
  shell.ready();
})();
