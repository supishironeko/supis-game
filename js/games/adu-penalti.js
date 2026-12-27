(function(){
  'use strict';
  const id='adu-penalti';
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const venues=['Lapangan Kampung','Taman Pesisir','Arena Kota','Kubah Cahaya','Stadion Agung'];
  const teams=['Kancil','Bara','Ombak','Elang','Belut','Badai','Rimba','Rajawali','Komet','Raksasa'];
  const campaign=Array.from({length:50},(_,i)=>{
    const chapter=Math.floor(i/10),boss=i%10===9;
    const name=teams[i%10]+' '+['Bukit','Karang','Menara','Senja','Bintang'][chapter];
    const side=i%2?-1:1;
    return {level:i+1,chapter,boss,name,side,keeper:i%3-1,
      goal:venues[chapter]+'. '+(boss?'Final lima':'Tiga')+' pasang tendangan. Lawan suka ke '+(side<0?'kiri':'kanan')+'.'};
  });
  function match(level){
    const team=campaign[level-1];
    return {team,limit:team.boss?5:3,us:0,them:0,round:1,kick:true,score:0,saves:0,phase:'aim',time:0,choice:null,stars:null};
  }
  const regulation=5;
  function shootout({seed,skill},net){
    const ai={
      easy:{run:2.3,power:.56,read:.08,bias:.77},
      medium:{run:1.85,power:.76,read:.26,bias:.63},
      hard:{run:1.36,power:.96,read:.55,bias:.51}
    }[skill];
    const team={chapter:4,name:net.active?'Teman':'AI',side:seed%2?1:-1,keeper:net.active?0:seed%3-1,ai};
    return {team,duel:true,online:net.active,seed,index:0,limit:regulation,us:0,them:0,round:1,kick:!net.active||net.first,
      saves:0,phase:'aim',time:0,choice:null,locked:false};
  }
  const runTime=g=>g.duel?g.team.ai.run:2.34-g.team.level*.018;
  function opponent(g,rand){
    const t=g.team;
    const side=rand()<(t.ai?t.ai.bias:t.boss?.54:.69)?t.side:rand()<.79?-t.side:0;
    g.shot={x:side*(2.1+rand()*1.1),y:.48+rand()*1.59,power:t.ai?t.ai.power:.55+t.level*.008,
      curve:(t.ai?t.ai.power>.6:t.level>12)?rand()*2-1:0};
    g.phase='run';g.time=0;g.choice=null;
  }
  function shoot(g,shot,rand){
    if(g.phase!=='aim')return;
    const t=g.team;
    g.shot=shot;
    const read=rand()<(t.ai?t.ai.read:.08+t.level*.006+(t.boss?.14:0))*(1-.55*Math.abs(shot.curve));
    g.choice=read?(t.ai&&Math.abs(shot.x)<1.2?0:Math.sign(shot.x)):rand()<.65?t.keeper:Math.floor(rand()*3)-1;
    g.phase='flight';g.time=0;
  }
  function dive(g,side){
    if(!g.online&&!g.kick && (g.phase==='run'||g.phase==='flight'&&g.time<.17))g.choice=side;
  }
  const direction=side=>[-1,0,1].includes(side);
  function validShot(s){
    return s&&[s.x,s.y,s.power,s.curve].every(Number.isFinite)&&Math.abs(s.x)<=4.4&&
      s.y>=.22&&s.y<=2.8&&s.power>=.18&&s.power<=1&&Math.abs(s.curve)<=1;
  }
  // Penendang mengunci bidikan sebelum kiper mengirim pilihannya. Arah dan
  // garam baru dibuka sesudahnya. HTTP lokal tanpa Web Crypto hanya menandai siap.
  const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  async function seal(g,s,salt){
    if(!globalThis.crypto?.subtle)return 'siap';
    const bytes=new TextEncoder().encode(JSON.stringify([g.seed,g.index,s.x,s.y,s.power,s.curve,salt]));
    return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
  }
  function reply(g,publish){
    // Kiri di mata kiper adalah kanan di mata penendang.
    publish({seed:g.seed,n:g.index,side:-g.choice,lock:g.lock});
  }
  async function choose(g,move,publish){
    if(!g.online||g.phase!=='aim'||g.locked||!(g.kick?validShot(move):direction(move)))return;
    g.locked=true;
    if(g.kick){
      g.shot={...move};
      g.salt=globalThis.crypto?.subtle?hex(crypto.getRandomValues(new Uint8Array(16))):'';
      g.lock=await seal(g,g.shot,g.salt);
      publish({seed:g.seed,n:g.index,lock:g.lock});
    }else{
      g.choice=move;
      if(g.lock)reply(g,publish);
    }
  }
  async function receive(g,data,publish){
    if(!g.online||!data||data.seed!==g.seed||g.phase==='end')return;
    const {n,lock,side,shot,salt}=data;
    const ready=typeof lock==='string'&&(globalThis.crypto?.subtle?/^[0-9a-f]{64}$/.test(lock):lock==='siap');
    // Kiper berikutnya mungkin masih menonton animasi tendangan yang lalu.
    if(n===g.index+1&&g.kick&&g.phase!=='aim'&&ready&&side===undefined){
      g.nextLock??=lock;return;
    }
    if(n!==g.index||g.phase!=='aim')return;
    if(g.kick){
      if(!g.lock||lock!==g.lock||!direction(side))return;
      g.choice=side;g.phase='flight';g.time=0;
      publish({seed:g.seed,n,shot:g.shot,salt:g.salt});
    }else if(ready&&side===undefined&&!g.lock){
      g.lock=lock;
      if(g.locked)reply(g,publish);
    }else if(g.lock&&g.locked&&validShot(shot)&&typeof salt==='string'&&salt.length<=32){
      if(await seal(g,shot,salt)!==g.lock||g.phase!=='aim'||n!==g.index)return;
      g.shot={...shot,x:-shot.x,curve:-shot.curve};g.phase='flight';g.time=0;
    }
  }
  function position(shot,t){
    return {x:shot.x*t+shot.curve*3.8*t*(1-t),y:.16+(shot.y-.16)*t+(2.4-shot.power)*t*(1-t)};
  }
  function result(g){
    const s=g.shot;
    const wide=Math.abs(s.x)>3.53||s.y>2.32;
    const reach=g.duel?1.62-.37*s.power:g.kick?1.56-.48*s.power+g.team.chapter*.075:1.62;
    const saved=!wide&&g.choice!==null&&Math.abs(s.x-g.choice*2.4)<reach;
    const goal=!wide&&!saved;
    if(g.kick&&goal){g.us++;if(!g.duel)g.score+=60;}
    if(!g.kick&&goal)g.them++;
    if(!g.kick&&saved){g.saves++;if(!g.duel)g.score+=60;}
    g.outcome=wide?'Melenceng!':saved?'Ditepis!':'Gol!';
    g.good=g.kick?goal:!goal;
    g.phase='result';g.time=0;
  }
  function next(g,rand){
    if(g.duel){
      // Lima tendangan per sisi, lalu satu pasang setiap kali masih imbang.
      const left=Math.max(0,regulation-g.round),replyDue=g.index%2===0;
      if(g.us>g.them+left+Number(replyDue&&g.kick)||g.them>g.us+left+Number(replyDue&&!g.kick)){
        g.phase='end';return;
      }
      g.index++;g.round=1+Math.floor(g.index/2);g.kick=!g.kick;
      g.locked=false;g.lock=g.nextLock;g.nextLock=null;g.shot=null;g.choice=null;
      g.phase='aim';g.time=0;
      if(!g.online&&!g.kick)opponent(g,rand);
      return;
    }
    if(g.kick){
      g.kick=false;opponent(g,rand);return;
    }
    if(g.round>=g.limit&&(g.us!==g.them||g.round>=g.limit+2)){
      g.stars=g.us>g.them?Math.min(3,g.us-g.them):0;
      g.phase='end';return;
    }
    g.round++;g.kick=true;g.time=0;g.phase='aim';g.choice=null;
  }
  function tick(g,dt,rand){
    g.time+=dt;
    if(g.phase==='run'&&g.time>=runTime(g)){
      g.phase='flight';g.time=0;
    }else if(g.phase==='flight'&&g.time>=.88-.4*g.shot.power)result(g);
    else if(g.phase==='result'&&g.time>=1.04)next(g,rand);
  }
  if(typeof window==='undefined'){
    module.exports={campaign,match,shoot,dive,tick,position,shootout,choose,receive};return;
  }
  const T=window.THREE,S=window.Supis;
  let g,aim,charging,drag,clock,skin,botWait;
  function reset(level,duel){
    g=duel?.active?shootout(duel,shell.net):match(level);clock=0;
    prepare();refresh();hud();
  }
  function prepare(){
    aim={x:0,y:1.22,power:.45,curve:0};
    drag=charging=null;botWait=0;
  }
  function hud(){
    if(g.duel)return;
    shell.setHud('level',g.team.level);
    shell.setHud('goals',g.us+' : '+g.them);
    shell.setHud('score',g.score);
  }
  const shell=S.mount({id,campaign,pausable:true,
    hud:[{id:'level',label:'Laga',value:1},{id:'goals',label:'Gol',value:'0 : 0'},{id:'score',label:'Skor',value:0}],
    intro:{title:'Adu Penalti',text:'Usap untuk menendang. Saat menjaga, ketuk arah badan lawan.'},
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level,shell.duel),
    onPause(){drag=charging=null;}
  });
  const publish=data=>{if(g.online&&data.seed===g.seed&&shell.state==='playing')shell.net.publish(data);};
  shell.net.listen(async data=>{
    if(!g?.online||shell.state!=='playing')return;
    const current=g,phase=g.phase;
    await receive(g,data,publish);
    if(g===current&&phase==='aim'&&g.phase==='flight')S.sound.play('fishHit');
  });
  let renderer;
  try{renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:devicePixelRatio<2});}
  catch{shell.stage.textContent='WebGL tidak tersedia. Aktifkan akselerasi grafis.';return;}
  const canvas=renderer.domElement;
  canvas.className='stage-canvas';
  canvas.style.cssText='--w:16; --h:10';
  canvas.setAttribute('aria-label','Lapangan adu penalti');
  const tip=document.createElement('div'),board=document.createElement('div');
  tip.className='pen-tip';board.className='pen-board';
  shell.stage.append(canvas,tip,board);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.04,100);
  const box=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,20,14);
  const lit=color=>new T.MeshPhongMaterial({color});
  const flat=color=>new T.MeshBasicMaterial({color});
  function mesh(geo,mat,x,y,z,w=1,h=1,d=1,parent=scene){
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  function group(parent,x=0,y=0,z=0){
    const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
  }
  const white=flat(0xfffef2),dark=lit(0x101a38),sock=lit(0xf3ffef),face=lit(0xab5b36);
  const home=lit(0x00d6bd),away=lit(0xff354d),glove=lit(0xffd831);
  const light=new T.DirectionalLight(0xffefd8,2.25);
  light.position.set(-5,10,6);
  scene.add(light,new T.HemisphereLight(0xffffff,0x90d1bb,1.75));
  function surface(w,h){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;
    return {map,c:el.getContext('2d')};
  }
  const sky=surface(1280,720),grass=surface(1024,1024);
  scene.background=sky.map;
  const pitch=mesh(new T.PlaneGeometry(44,44),new T.MeshBasicMaterial({map:grass.map}),0,0,6);
  pitch.rotation.x=-Math.PI/2;
  // Ukuran gawang dan jaring dalam meter.
  const goal=group(scene);
  const post=flat(0xffffff);
  for(const x of [-3.66,3.66]){
    mesh(box,post,x,1.22,0,.104,2.48,.104,goal);
    mesh(box,post,x,.05,-.75,.08,.08,1.5,goal);
    mesh(box,post,x,1.22,-1.45,.05,2.44,.05,goal);
    mesh(box,post,x,2.44,-.73,.05,.05,1.46,goal);
  }
  mesh(box,post,0,2.44,0,7.43,.11,.11,goal);
  const strands=[];
  function line(x,y,z,u,v,w){strands.push(x,y,z,u,v,w);}
  for(let i=0;i<=36;i++){
    const x=-3.66+i*7.32/36;
    for(let j=0;j<12;j++)line(x,j*.203,-1.45,x,(j+1)*.203,-1.45);
    line(x,2.44,0,x,2.44,-1.45);
  }
  for(let i=0;i<=12;i++){
    const y=i*.203;
    for(let j=0;j<36;j++)line(j*.20333-3.66,y,-1.45,(j+1)*.20333-3.66,y,-1.45);
    for(const x of [-3.66,3.66])line(x,y,0,x,y,-1.45);
  }
  const geo=new T.BufferGeometry();
  const attr=new T.Float32BufferAttribute(strands,3);
  geo.setAttribute('position',attr);
  const net=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.51}));
  goal.add(net);
  const shadowMat=new T.MeshBasicMaterial({color:0x032c29,transparent:true,opacity:.5});
  function shadow(r){
    const m=mesh(new T.CircleGeometry(r,20),shadowMat,0,.008,0);
    m.rotation.x=-Math.PI/2;m.scale.y=.63;return m;
  }
  function player(keeper){
    const root=group(scene),body=group(root,0,.94),shirt=keeper?away:home;
    mesh(box,shirt,0,.31,0,.51,.63,.31,body);
    mesh(box,sock,0,.44,.16,.49,.068,.012,body);
    mesh(box,dark,0,-.02,0,.48,.21,.32,body);
    mesh(sphere,face,0,.82,0,.18,.225,.186,body);
    mesh(sphere,dark,0,.94,-.03,.19,.145,.19,body);
    mesh(box,face,0,.65,0,.155,.16,.15,body);
    const arms=[],legs=[];
    for(const s of [-1,1]){
      mesh(box,dark,s*.075,.84,.17,.045,.03,.026,body);
      const arm=group(body,s*.293,.55);
      mesh(box,shirt,0,-.13,0,.16,.32,.19,arm);
      mesh(box,face,0,-.39,0,.124,.32,.14,arm);
      mesh(sphere,keeper?glove:face,0,-.59,.035,.105,.14,.105,arm);
      arms.push(arm);
      const leg=group(body,s*.138,-.07);
      mesh(box,dark,0,-.14,0,.205,.29,.255,leg);
      mesh(box,face,0,-.38,0,.155,.22,.17,leg);
      mesh(box,sock,0,-.615,0,.16,.31,.17,leg);
      mesh(box,dark,0,-.8,.066,.19,.135,.32,leg);
      legs.push(leg);
    }
    return {root,body,arms,legs,shade:shadow(.49)};
  }
  const keeper=player(true),striker=player(false);
  striker.root.rotation.y=Math.PI;
  const leather=lit(0xffffff),patch=lit(0x1b2636);
  const ball=mesh(sphere,leather,0,.16,11,.16,.16,.16);
  const polygon=new T.CircleGeometry(.38,5);
  for(let i=0;i<12;i++){
    const y=(i+.5)/6-1,r=Math.sqrt(1-y*y);
    const p=mesh(polygon,patch,r*Math.sin(i*2.4),y,r*Math.cos(i*2.4),1,1,1,ball);
    p.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),p.position.clone().normalize());
    p.position.multiplyScalar(1.003);
  }
  const ballShadow=shadow(.177);
  const target=mesh(new T.TorusGeometry(.21,.037,8,28),flat(0xffed58),0,1,.25);
  const dummy=new T.Object3D();
  function batch(geometry,material,count){
    const m=new T.InstancedMesh(geometry,material,count);m.frustumCulled=false;scene.add(m);return m;
  }
  const dots=batch(new T.SphereGeometry(.032,6,4),flat(0xfffc9a),19);
  const fx=batch(box,flat(0xffab12),60);
  const crowd=batch(box,flat(0xffffff),520);
  const heads=batch(new T.SphereGeometry(.131,6,4),flat(0xffffff),520);
  const flags=batch(box,flat(0xffffff),20);
  const color=new T.Color();
  function put(m,i,x,y,z,w=1,h=1,d=1,angle=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,0,angle);
    dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
  }
  function refresh(){
    skin=S.skins.data(id);
    leather.color.set(skin.base);patch.color.set(skin.patch);
    fx.material.color.set(skin.fire?0xff6511:skin.ice?0x9fffff:0xffcf35);
    post.color.set(skin.ice?0x9fffff:0xffffff);
    const n=g.team.chapter;
    const c=sky.c,gradient=c.createLinearGradient(0,0,0,330);
    gradient.addColorStop(0,['#1587dd','#0d9ed2','#582578','#1b1c68','#070e32'][n]);
    gradient.addColorStop(1,['#d3ffeb','#ffe9a6','#ff8870','#ab6cfd','#1e66cb'][n]);
    c.fillStyle=gradient;c.fillRect(0,0,1280,720);
    for(let i=0;i<120;i++){
      c.fillStyle='#ffffff77';
      if(n<3){
        c.beginPath();c.ellipse(i*379%1280,142+Math.sin(i*.5)*73,38,9,0,0,7);c.fill();
      }else c.fillRect(i*379%1280,i*i%265,3,3);
    }
    if(n<2){
      for(let i=0;i<38;i++){
        const x=i*36,y=240+Math.sin(i*33)*34;
        c.fillStyle=n?'#126c83':'#277770';
        c.beginPath();c.arc(x,y,44,0,7);c.fill();
        c.fillStyle='#ffe3aa';c.fillRect(x,y+31,70,66);
        c.fillStyle=n?'#d5864e':'#bb4840';
        c.beginPath();c.moveTo(x-10,y+34);c.lineTo(x+35,y+6);c.lineTo(x+80,y+34);c.fill();
      }
    }else{
      c.fillStyle='#142c54';c.fillRect(0,172,1280,220);
      for(let i=0;i<6;i++){
        c.fillStyle=i%2?'#234e86':'#508ee2';c.fillRect(0,185+i*28,1280,5);
      }
    }
    for(const x of [150,390,890,1130]){
      c.fillStyle='#294164';c.fillRect(x-6,108,12,227);
      c.fillRect(x-54,74,108,53);
      c.save();c.shadowBlur=16;c.shadowColor='white';c.fillStyle='#ffffe5';
      for(let i=0;i<21;i++)c.fillRect(x-49+i%7*14,80+Math.floor(i/7)*14,12,11);
      c.restore();
    }
    sky.map.needsUpdate=true;
    const d=grass.c;
    for(let i=0;i<32;i++){
      d.fillStyle=i%2?'#129961':'#0d8c57';d.fillRect(0,i*32,1024,32);
    }
    for(let i=0;i<26000;i++){
      d.fillStyle=i%2?'#004f3e29':'#cfffad27';d.fillRect(i*317%1024,i*i*37.47%1024,1,2);
    }
    d.save();d.translate(512,1024*16/44);d.scale(1024/44,1024/44);
    d.strokeStyle='#edfff4';d.lineWidth=.12;
    d.strokeRect(-9.16,0,18.32,5.5);d.strokeRect(-17,0,34,16.5);
    d.beginPath();d.arc(0,11,9.15,.65,Math.PI-.65);d.stroke();
    d.fillStyle='#fff';d.beginPath();d.arc(0,11,.24,0,7);d.fill();
    d.restore();grass.map.needsUpdate=true;
    crowd.count=heads.count=104*(n+1);
    for(let i=0;i<520;i++)heads.setColorAt(i,color.set([0x613727,0x864630,0xd58d60,0xffc487][i*i%7%4]));
    heads.instanceColor.needsUpdate=true;
    for(let i=0;i<520;i++)crowd.setColorAt(i,color.set([0xb28c31,0x14234c,0x9a283c,0x8496a2,0x146282][(i*17+Math.floor(i/9))%5]));
    for(let i=0;i<20;i++)flags.setColorAt(i,color.set(i%2?0xff3157:0x00ffdd));
    crowd.instanceColor.needsUpdate=flags.instanceColor.needsUpdate=true;
  }
  document.addEventListener('supis:skin',refresh);
  function audience(){
    const t=S.reducedMotion?0:clock,dir=g.kick?-1:1;
    const base=g.kick?-6:20;
    for(let i=0;i<crowd.count;i++){
      const row=Math.floor(i/104);
      const bounce=Math.sin(t*6+i*27)*((g.phase==='result'&&g.good)?.26:.072);
      const x=(i%104-52)*.47,z=base+dir*row*.64;
      put(crowd,i,x,.49+row*.56+bounce,z,.33,.87,.29,bounce*.5);
      put(heads,i,x,1.04+row*.56+bounce,z);
    }
    for(let i=0;i<20;i++)put(flags,i,(i-9.5)*2.3,1.57+.56*g.team.chapter+.19*Math.sin(t*5+i),
      base+dir*g.team.chapter*.64,.87,.55,.09,.25*Math.sin(i+t*4));
    heads.instanceMatrix.needsUpdate=crowd.instanceMatrix.needsUpdate=flags.instanceMatrix.needsUpdate=true;
  }
  function pose(t){
    const run=g.phase==='run',idle=g.phase==='aim';
    const k=keeper,s=striker;
    const side=g.choice||0,amount=Math.min(1,t*1.38);
    const lean=idle?g.team.keeper*.41:0;
    k.root.position.set(lean+(g.kick?1:-1)*side*2.15*amount,0,.24);
    k.body.rotation.z=idle?-.09*g.team.keeper:-side*(g.kick?1:-1)*amount*1.24;
    k.body.position.y=.94+Math.abs(side)*(.48*Math.sin(Math.PI*amount)-.51*amount);
    k.shade.position.x=k.root.position.x;
    for(let i=0;i<2;i++){
      k.arms[i].rotation.z=(i?1:-1)*(1.14+amount*1.36+.095*Math.sin(clock*5));
      k.legs[i].rotation.z=(i?1:-1)*.35;
    }
    s.root.visible=s.shade.visible=!g.kick;
    if(!g.kick){
      const u=run?g.time/runTime(g):idle?0:1;
      const sign=idle?0:Math.sign(g.shot.x);
      s.root.position.set(-sign*(1-u)*1.32+.18,0,11.54+(1-u)*2.65);
      s.shade.position.set(s.root.position.x,.008,s.root.position.z);
      s.body.rotation.z=sign*(.08+.29*u);
      for(let i=0;i<2;i++){
        s.legs[i].rotation.x=run?(i?1:-1)*Math.sin(u*16)*.62:idle?0:i?-.95:0;
        s.arms[i].rotation.z=(i?1:-1)*.73+sign*.49;
      }
    }
  }
  let ratio=Math.min(1.75,devicePixelRatio),last=0,slow=0;
  function render(){
    if(!g||!canvas.clientWidth)return;
    const w=canvas.clientWidth,height=canvas.clientHeight,now=performance.now();
    if(now-last>42&&++slow>9&&ratio>.8){ratio=Math.max(.8,ratio*.75);slow=0;}
    last=now;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(height*ratio))
      renderer.setSize(Math.round(w*ratio),Math.round(height*ratio),false);
    const idle=g.phase==='aim',run=g.phase==='run',ended=g.phase==='result'||g.phase==='end';
    const shot=idle?aim:g.shot,dir=g.kick?1:-1;
    const t=idle||run?0:ended?1:clamp(g.time/(.88-.4*shot.power),0,1);
    camera.aspect=w/height;
    camera.fov=g.kick?(camera.aspect<1?44:38):47;
    const saveView=g.kick?0:S.reducedMotion?1:t;
    camera.position.set(0,g.kick?(camera.aspect<1?.95:.78):3.7+saveView,g.kick?14.35:-4.5-4.8*saveView);
    camera.lookAt(0,g.kick?(camera.aspect<1?1.33:1.03):.45,g.kick?0:5.9);
    camera.updateProjectionMatrix();
    sky.map.repeat.x=Math.min(1,camera.aspect/1.77);
    sky.map.offset.x=(1-sky.map.repeat.x)/2;
    goal.visible=g.kick;
    audience();pose(t);
    const p=position(shot,t),goalIn=ended&&g.outcome==='Gol!';
    const rebound=ended?Math.min(1,g.time*3):0;
    ball.position.set(dir*p.x,Math.max(.16,p.y-rebound*rebound*1.2),11*(1-t)+rebound*(goalIn?-1.54:2.8));
    ball.rotation.set(-t*22,shot.curve*t*12,0);
    ballShadow.position.set(ball.position.x,.01,ball.position.z);
    target.visible=dots.visible=idle&&g.kick;
    if(target.visible){
      target.position.set(aim.x,aim.y,.18);
      for(let i=0;i<19;i++){
        const u=(i+1)/20,q=position(aim,u);
        put(dots,i,q.x,q.y,11*(1-u));
      }
      dots.instanceMatrix.needsUpdate=true;
    }
    if(g.kick){
      const wave=goalIn&&!S.reducedMotion?Math.sin(rebound*Math.PI)*1.22:0;
      for(let i=2;i<strands.length;i+=3)attr.array[i]=strands[i]-wave*Math.exp(-((strands[i-2]-p.x)**2+(strands[i-1]-p.y)**2));
      attr.needsUpdate=true;
    }
    fx.visible=!S.reducedMotion&&((skin.fire||skin.ice)&&t>0&&!ended||goalIn&&skin.gold);
    if(fx.visible){
      for(let i=0;i<60;i++){
        const u=i/60,spread=skin.gold?3*rebound:.19;
        put(fx,i,ball.position.x+Math.sin(i*52)*spread,ball.position.y+Math.cos(i*33)*spread,
          ball.position.z+u*1.7,.055,.1,.05,clock*7+i);
      }
      fx.instanceMatrix.needsUpdate=true;
    }
    const small=w<230;
    const title=(g.duel?'Kamu '+g.us+' : '+g.them+' '+g.team.name+'  ·  ':small?'':g.team.name+'  ·  ')+
      (g.round>g.limit?'Tambahan '+(g.round-g.limit):'Babak '+g.round+'/'+g.limit);
    if(board.textContent!==title)board.textContent=title;
    const msg=ended?g.outcome:idle&&g.locked?(g.kick?'Menunggu kiper...':'Menunggu tendangan...'):
      idle&&!g.kick?'Kiper · Pilih kiri, tengah, atau kanan':
      idle?(drag||charging?'Tenaga '+Math.round(aim.power*100)+'%':small?'Usap ke atas':w<480?'Usap ke atas untuk menendang':'Usap ke atas atau tahan Spasi'):
      run?(g.choice===null?(small?'Ketuk arah':'Baca bahu · Ketuk arah tepis'):['Kiri','Tengah','Kanan'][g.choice+1]):g.kick?'Tendang!':'Tepis!';
    if(tip.textContent!==msg)tip.textContent=msg;
    renderer.render(scene,camera);
  }
  function fire(){
    if(shell.state!=='playing'||g.phase!=='aim'||!g.kick||g.locked)return;
    drag=charging=null;
    if(g.online){choose(g,aim,publish);S.sound.play('click');}
    else{shoot(g,{...aim},Math.random);S.sound.play('fishHit');}
  }
  function guard(side){
    if(!g.online)return dive(g,side);
    if(g.phase!=='aim'||g.locked)return;
    choose(g,side,publish);S.sound.play('click');
  }
  function swipe(e){
    const dx=(e.clientX-drag.x)/canvas.clientWidth,dy=(drag.y-e.clientY)/canvas.clientHeight;
    const speed=Math.hypot(dx,dy)*820/Math.max(100,performance.now()-drag.start);
    if(dy>.12&&drag.mid===null)drag.mid=dx;
    aim.power=clamp(speed,.18,1);
    aim.x=clamp(dx*12,-4.4,4.4);
    aim.y=clamp(dy*3.3+.35*aim.power,.23,2.8);
    aim.curve=drag.mid===null?0:clamp((drag.mid-dx*.12/Math.max(.12,dy))*9,-1,1);
  }
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing'||drag||g.locked)return;
    if(!g.kick){
      guard(clamp(Math.floor(3*(e.clientX-canvas.getBoundingClientRect().left)/canvas.clientWidth)-1,-1,1));
    }else if(g.phase==='aim'){
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,start:performance.now(),mid:null,id:e.pointerId};
    }
  };
  canvas.onpointermove=e=>{if(drag&&drag.id===e.pointerId)swipe(e);};
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(drag.y-e.clientY>15){swipe(e);fire();}
    drag=null;
  };
  canvas.onpointercancel=()=>{drag=null;};
  shell.onKey((code,info)=>{
    if(!g.kick){
      const side=['ArrowLeft','ArrowDown','ArrowRight'].indexOf(code);
      if(side>=0&&!info.repeat)guard(side-1);
    }else if(code==='Space'&&g.phase==='aim'&&!g.locked&&!charging&&!info.repeat){charging=true;aim.power=.18;}
    return ['ArrowUp','ArrowLeft','ArrowRight','ArrowDown','KeyA','KeyD','Space'].includes(code);
  });
  function update(dt){
    clock+=dt;
    if(g.phase==='aim'&&g.kick&&!g.locked&&!S.bot){
      const key=k=>Number(shell.keys.has(k));
      aim.x=clamp(aim.x+(key('ArrowRight')-key('ArrowLeft'))*4*dt,-4.3,4.3);
      aim.y=clamp(aim.y+(key('ArrowUp')-key('ArrowDown'))*2*dt,.22,2.73);
      aim.curve=clamp(aim.curve+(key('KeyD')-key('KeyA'))*2*dt,-1,1);
      if(charging){
        aim.power=Math.min(1,aim.power+dt);
        if(!key('Space'))fire();
      }
    }
    const prev=g.phase;
    const slowMotion=!S.reducedMotion&&g.round>=g.limit&&prev==='flight'&&g.time>.26;
    tick(g,dt*(slowMotion?.57:1),Math.random);
    if(prev===g.phase)return;
    botWait=0;
    if(g.phase==='result'){
      S.sound.play(g.good?'streak':'error');hud();
    }else if(g.phase==='aim')prepare();
    else if(g.phase==='flight')S.sound.play('fishHit');
    else if(g.phase==='run')S.sound.play('click');
    else if(g.phase==='end'&&g.duel)shell.finish({result:g.us>g.them?'win':'lose',
      title:g.us>g.them?'Menang!':'Kalah',message:g.us+' : '+g.them+' · '+g.saves+' penyelamatan'});
    else if(g.phase==='end')shell.finish({score:g.score,stars:g.stars,result:g.stars?'win':'lose',
      title:g.stars?(g.team.boss?'Piala diraih!':'Menang!'):g.us===g.them?'Seri!':'Coba lagi!',
      message:g.us+' : '+g.them+' · '+g.saves+' penyelamatan · '+g.score+' poin'});
  }
  shell.loop(update,render);
  shell.bot((dt,ai)=>{
    if(g.duel)return;
    botWait+=dt;
    if(g.phase==='aim'&&botWait>.75){
      const side=g.team.keeper?-g.team.keeper:ai.rand()<.5?-1:1;
      aim.x=side*(2.75+(ai.rand()-.5)*(1-ai.skill)*4);
      // Pemula kerap mengulang sisi favorit kiper dan terlambat membaca bahu.
      if(ai.level==='easy'&&g.round%2===0)aim.x=2.4*g.team.keeper;
      aim.y=.62+ai.rand()*1.56;
      aim.curve=side*ai.skill;aim.power=ai.skill;
      fire();
    }else if(g.phase==='run'&&botWait>.92&&g.choice===null){
      const read=ai.rand()<ai.skill?Math.sign(g.shot.x):Math.floor(ai.rand()*3)-1;
      dive(g,ai.level==='easy'&&g.round%2===1?-g.team.side:read);
    }
  });
  shell.ready();
})();
