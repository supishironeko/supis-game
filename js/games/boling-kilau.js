(function () {
  'use strict';
  const id = 'boling-kilau';
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const worlds = ['Aula Neon', 'Teluk Kristal', 'Kota Senja', 'Kuil Aurora', 'Stasiun Bintang'];
  const campaign = Array.from({length:50}, (_, i) => ({
    level:i+1, chapter: Math.floor(i/10), boss:i%10===9,
    name: worlds[Math.floor(i/10)] + ' · ' + (i%10===9 ? 'Raja Emas' : i%10+1),
    goal: 'Jatuhkan semua pin dalam ' + (i%10===9 ? 4 : 3) + ' lemparan.' +
      (i%10===9 ? ' Hantam raja emas dengan tenaga penuh!' : i>=5 ? ' Hindari pilar merah.' : '')
  }));

  // Sumbu s mengarah ke ujung lintasan. Putaran membelokkan bola di tengah jalur.
  function path(a, hook, s) {
    const t = s/14;
    return a*t + hook*4*t*(1-t);
  }
  function rack(level) {
    const def = campaign[level-1], pins=[], blocks=[];
    const type = (level-1)%5, gap = 1 + def.chapter*.055;
    for(let row=0; row<4; row++) for(let j=0;j<=row;j++) {
      let x=(j-row/2)*gap, s=14+row*.98;
      if(type===1) x+=.48*Math.sin(level);
      if(type===2) s+=Math.abs(x)*.55;
      if(type===3) x+=Math.sign(x)*.43;
      if(type===4 && row===0) s-=.55;
      const king=def.boss && row===0;
      pins.push({x,s,king,vx:0,vs:0,fall:0,down:false});
    }
    if(level>=6) blocks.push({x:1.35*Math.sin(level*1.7),s:7+level%3});
    if(level>=25) blocks.push({x:level%2?1.65:-1.65,s:11});
    return {pins,blocks,level,shots:def.boss?4:3,used:0,score:0,ball:null};
  }
  function launch(g,a,h,power) {
    g.used++;
    g.ball={a,h,power,x:0,s:0,time:0,blocked:false};
  }
  function hit(g,p,vx,vs) {
    if(p.down || Math.hypot(vx,vs)<(p.king?11:1.6)) return;
    Object.assign(p,{down:true,vx,vs,angle:Math.atan2(vx,vs)});
    g.score+=p.king?36:12;
    if(g.pins.every(q=>q.down) && g.used===1) g.score+=60;
  }
  function step(g,dt) {
    const b=g.ball;
    b.time+=dt;
    const speed=9+10*b.power;
    if(!b.blocked) {
      b.s+=speed*dt;
      b.x=path(b.a,b.h,b.s);
      b.blocked=Math.abs(b.x)>2.95 || g.blocks.some(o=>Math.hypot(b.x-o.x,b.s-o.s)<.83);
    }
    for(const p of g.pins) {
      if(!p.down && !b.blocked && Math.hypot(p.x-b.x,p.s-b.s)<(p.king?.94:.79))
        hit(g,p,(p.x-b.x)*speed*.85,speed*.73);
      if(!p.down) continue;
      p.fall=Math.min(Math.PI/2,p.fall+dt*8);
      p.x+=p.vx*dt;
      p.s+=p.vs*dt;
      const drag=Math.exp(-3.5*dt);
      p.vx*=drag;
      p.vs*=drag;
      for(const q of g.pins) {
        if(q.down || Math.hypot(q.x-p.x,q.s-p.s)>.77+p.fall*.15) continue;
        const dx=q.x-p.x, ds=q.s-p.s;
        const impulse=(dx*p.vx+ds*p.vs)*.84;
        if(impulse>0) hit(g,q,dx*impulse+p.vx*.25,ds*impulse+p.vs*.25);
      }
    }
    return b.time>(b.blocked?1.05:18/speed+.78);
  }
  function settle(g) {
    g.ball=null;
    g.pins=g.pins.filter(p=>!p.down);
    return !g.pins.length ? Math.max(1,4-g.used) : g.used>=g.shots ? 0 : -1;
  }
  // Cari lintasan bebas menuju pin terdepan.
  function plan(g) {
    let best=-Infinity, choice;
    for(let j=-15;j<=15;j++) for(let k=-4;k<=4;k++) {
      const a=j*.2,h=k*.45;
      if(g.blocks.some(o=>Math.abs(path(a,h,o.s)-o.x)<.9)) continue;
      let value=0;
      for(const p of g.pins) {
        const d=Math.abs(path(a,h,p.s)-p.x);
        if(d<.76) value+=(1-d)*(p.king?30:18-p.s);
      }
      value-=Math.abs(h)*.12;
      if(value>best) { best=value; choice=[a,h]; }
    }
    return choice || [0,0];
  }
  if(typeof window==='undefined') {
    module.exports={campaign,rack,launch,step,settle,plan,path};
    return;
  }
  const S=window.Supis,T=window.THREE;
  let g,a,h,power,drag,charging,clock,botWait,skin;
  function reset(level) {
    g=rack(level);
    a=h=power=clock=botWait=0;
    drag=charging=null;
    refresh();
    hud();
  }
  function hud(){
    shell.setHud('level',g.level+'/50');
    shell.setHud('score',g.score);
    shell.setHud('balls',g.shots-g.used);
  }
  const shell=S.mount({id,campaign,pausable:true,
    hud:[{id:'level',label:'Level',value:1},{id:'score',label:'Skor',value:0},{id:'balls',label:'Bola',value:3}],
    intro:{title:'Boling Kilau',text:'Geser untuk membidik. Tahan, lalu lepas!'},
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level),
    onPause(){drag=charging=null;power=0;}
  });
  let renderer;
  try {
    renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:devicePixelRatio<2});
  } catch {
    shell.stage.textContent='WebGL tidak tersedia. Aktifkan akselerasi grafis di peramban.';
    return;
  }
  const canvas=renderer.domElement;
  canvas.className='stage-canvas';
  canvas.style.cssText='--w: 16; --h: 10';
  canvas.setAttribute('aria-label','Lintasan boling');
  const tip=document.createElement('div');
  tip.className='boling-tip';
  shell.stage.append(canvas,tip);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.1,90);
  function surface(w,height) {
    const el=document.createElement('canvas');
    el.width=w;el.height=height;
    const map=new T.CanvasTexture(el);
    map.colorSpace=T.SRGBColorSpace;
    return {c:el.getContext('2d'),map};
  }
  const sky=surface(1024,640),wood=surface(512,1024),marble=surface(256,128);
  scene.background=sky.map;
  const flat=color=>new T.MeshBasicMaterial({color});
  function mesh(geo,mat,x=0,y=0,z=0,parent=scene) {
    const m=new T.Mesh(geo,mat);
    parent.add(m);m.position.set(x,y,z);
    return m;
  }
  const box=new T.BoxGeometry(), neon=flat(0xffffff),pink=flat(0xff418b),ink=flat(0x100f31);
  function slab(x,y,z,w,height,d,mat){
    const m=mesh(box,mat,x,y,z);m.scale.set(w,height,d);return m;
  }
  const sun=new T.DirectionalLight(0xfff5f5,2.6);
  sun.position.set(-4,9,5);
  scene.add(sun,new T.HemisphereLight(0xeaffff,0xb276ff,1.75));
  const lane=mesh(new T.PlaneGeometry(6.6,26),new T.MeshPhongMaterial({map:wood.map,shininess:28,specular:0x565981}),0,0,-7);
  lane.rotation.x=-Math.PI/2;
  for(const sign of [-1,1]){
    slab(sign*3.62,-.12,-7,.68,.2,26,ink);
    slab(sign*3.31,.01,-7,.06,.05,26,neon);
    slab(sign*3.96,.06,-7,.16,.24,26,pink);
    slab(sign*4.32,.05,-7,.05,.06,26,neon);
  }
  const pillar=new T.CylinderGeometry(.37,.37,1.15,20);
  const blocks=[0,1].map(()=>mesh(pillar,pink,0,.575));
  const skinMat=new T.MeshPhongMaterial({map:marble.map,shininess:50,specular:0xffffff});
  const ball=mesh(new T.SphereGeometry(.48,32,24),skinMat,0,.48);
  for(const [x,y] of [[-.09,.24],[.09,.24],[0,.08]])
    mesh(new T.SphereGeometry(.06,10,8),ink,x,y,Math.sqrt(.23-x*x-y*y)-.025,ball);
  const pinGeo=new T.LatheGeometry([[0,0],[.19,0],[.27,.08],[.32,.32],[.29,.55],[.17,.8],[.125,1],[.14,1.13],[.205,1.31],[.19,1.43],[.12,1.51],[0,1.55]].map(p=>new T.Vector2(...p)),20);
  const ivory=new T.MeshPhongMaterial({color:0xfffaf6}),gold=new T.MeshPhongMaterial({color:0xffaa19});
  const stripe=new T.CylinderGeometry(.145,.153,.14,16),red=flat(0xf02152);
  const shade=new T.CircleGeometry(.39,16),shadowMat=new T.MeshBasicMaterial({color:0x170628,transparent:true,opacity:.55});
  function shadow(){
    const m=mesh(shade,shadowMat);m.rotation.x=-Math.PI/2;m.scale.y=1.45;return m;
  }
  const ballShadow=shadow();
  const pins=Array.from({length:10},()=>{
    const m=mesh(pinGeo,ivory);
    mesh(stripe,red,0,.97,0,m);
    return {m,shade:shadow()};
  });
  const dots=new T.InstancedMesh(new T.SphereGeometry(.057,8,6),flat(0xffffab),24);
  const star=new T.Shape();
  for(let i=0;i<10;i++){
    const r=i%2?.45:1,theta=i*Math.PI/5;
    star[i?'lineTo':'moveTo'](Math.sin(theta)*r,Math.cos(theta)*r);
  }
  const starGeo=new T.ShapeGeometry(star);
  const sparks=new T.InstancedMesh(box,flat(0xffc144),66);
  sparks.material.side=T.DoubleSide;
  dots.frustumCulled=sparks.frustumCulled=false;
  scene.add(dots,sparks);
  const dummy=new T.Object3D();
  function paintBall(){
    skin.paint(marble.c,256,128,clock*1.6,skin);
    marble.map.needsUpdate=true;
  }
  function refresh(){
    skin=S.skins.data(id);
    paintBall();
    sparks.geometry=skin.stars?starGeo:box;
    skinMat.shininess=skin.water?105:50;
    sparks.material.color.set(skin.stars?0xff9afe:skin.mid==='#ee1735'?0xff4656:0xffdf5a);
    const theme=campaign[g.level-1].chapter;
    const [accent,haze]=[['#53ffff','#ca39fa'],['#59ffd0','#178deb'],['#ffdb71','#f73474'],['#aaff82','#0eab91'],['#c6aaff','#465bfb']][theme];
    neon.color.set(accent);
    const c=sky.c,grad=c.createLinearGradient(0,0,0,320);
    grad.addColorStop(0,'#070825');grad.addColorStop(.76,haze);grad.addColorStop(1,'#08092b');
    c.fillStyle=grad;c.fillRect(0,0,1024,640);
    for(let i=0;i<290;i++){
      c.fillStyle='#ffffff99';c.fillRect(i*163%1024,i*i*51%242,i%3+1,1.5);
    }
    const disk=c.createLinearGradient(0,23,0,220);
    disk.addColorStop(0,'#fff7b0');disk.addColorStop(1,theme===4?'#815aff':'#ff457d');
    c.save();c.beginPath();c.arc(512,140,106,0,7);c.clip();c.fillStyle=disk;
    for(let y=30;y<250;y+=14)c.fillRect(390,y,240,Math.min(14,18-y/19));
    c.restore();
    for(let i=0;i<54;i++){
      const x=i*20,y=250-(40+i*i*37%128)*Math.min(1,Math.abs(x-512)/250);
      c.fillStyle='#101139';c.fillRect(x,y,21,310-y);
      c.fillStyle=accent;
      for(let j=0;j<7;j++) c.fillRect(x+3,y+6+j*8,j%2?4:11,1);
    }
    c.fillStyle='#090a27';c.fillRect(0,303,1024,337);
    c.strokeStyle=haze;c.lineWidth=1.2;
    for(let i=-20;i<=20;i++){
      c.beginPath();c.moveTo(512+i*20,303);c.lineTo(512+i*140,640);c.stroke();
      if(i>=0)c.fillRect(0,304+i*i,1024,1);
    }
    if(theme===0){
      // Kubah aula dengan panel lampu dan papan nama di atas pin.
      const dome=c.createRadialGradient(512,196,12,512,196,440);
      dome.addColorStop(0,'#612792');dome.addColorStop(.55,'#191043');dome.addColorStop(1,'#060b23');
      c.fillStyle=dome;c.fillRect(0,0,1024,304);
      for(let j=0;j<10;j++){
        const x=182+j*46,y=101-j*22;
        c.strokeStyle=j%2?'#7635b5':'#2953a5';c.lineWidth=3;
        c.beginPath();c.moveTo(512-x,304);c.lineTo(512-x,y+63);
        c.lineTo(512-x+86,y);c.lineTo(512+x-86,y);c.lineTo(512+x,y+63);
        c.lineTo(512+x,304);c.stroke();
      }
      c.save();
      c.shadowBlur=18;
      for(const side of [-1,1]) for(let j=0;j<7;j++){
        c.shadowColor=c.fillStyle=j%2?accent:'#ff56ba';
        c.fillRect(512+side*(152+j*47),159-j*12,6,129+j*12);
        c.fillRect(512+side*(162+j*47),180-j*12,2,110+j*12);
      }
      c.textAlign='center';c.font='italic 900 53px Arial';
      c.shadowColor='#ff4bc4';c.fillStyle='#ff72dc';c.fillText('BOLING',512,126);
      c.font='900 25px Arial';c.shadowColor=accent;c.fillStyle=accent;
      c.fillText('★   K I L A U   ★',512,163);
      c.restore();
    }
    if(theme===1 || theme===3) {
      // Menara kristal dan atap kuil di kedua tepi langit.
      for(const side of [-1,1]) for(let j=0;j<12;j++) {
        const x=512+side*(110+j*43),y=99+(j*87)%115;
        c.fillStyle='#13133d';c.strokeStyle=accent;
        c.beginPath();c.moveTo(x-31,290);c.lineTo(x-21,y+63);
        c.lineTo(x,y);c.lineTo(x+21,y+63);c.lineTo(x+31,290);
        c.fill();c.stroke();
        if(theme===3) for(let t=0;t<3;t++) {
          c.beginPath();c.moveTo(x-37,y+37+t*35);c.lineTo(x,y+11+t*35);
          c.lineTo(x+37,y+37+t*35);c.closePath();c.fill();c.stroke();
        }
      }
    }
    if(theme===4 || theme===2){
      c.strokeStyle=accent;
      c.lineWidth=5;
      for(let j=0;j<3;j++){
        c.beginPath();
        c.ellipse(512,156,160+j*49,theme===4?26+j*6:151+j*46,-.22,0,7);
        c.stroke();
      }
    }
    sky.map.needsUpdate=true;
    const d=wood.c;
    d.fillStyle='#251541';d.fillRect(0,0,512,1024);
    for(let i=0;i<32;i++){
      d.fillStyle='hsla('+(205+theme*28)+',65%,'+(25+i*37%12)+'%,1)';
      d.fillRect(i*16,0,15.6,1024);
      for(let j=0;j<32;j++){
        d.fillStyle='#ffffff0b';d.fillRect(i*16+j*7%16,j*71%1024,1,130);
      }
    }
    const shine=d.createLinearGradient(0,0,512,0);
    shine.addColorStop(0,accent+'94');shine.addColorStop(.12,'#ffffff00');
    shine.addColorStop(.5,haze+'66');shine.addColorStop(.88,'#ffffff00');shine.addColorStop(1,accent+'94');
    d.fillStyle=shine;d.fillRect(0,0,512,1024);
    d.fillStyle=accent;
    for(let i=-3;i<=3;i++){
      const x=256+i*58,y=515+Math.abs(i)*17;
      d.beginPath();d.moveTo(x,y);d.lineTo(x+9,y+21);d.lineTo(x-9,y+21);d.fill();
    }
    wood.map.needsUpdate=true;
  }
  document.addEventListener('supis:skin',refresh);
  let ratio=Math.min(1.75,devicePixelRatio),last=0,slow=0;
  function render(){
    if(!g || !canvas.clientWidth) return;
    const now=performance.now(),w=canvas.clientWidth,height=canvas.clientHeight;
    if(now-last>42 && ++slow>8 && ratio>.8){ratio=Math.max(.8,ratio*.75);slow=0;}
    last=now;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(height*ratio)){
      renderer.setSize(Math.round(w*ratio),Math.round(height*ratio),false);
      camera.aspect=w/height;camera.updateProjectionMatrix();
      sky.map.repeat.x=Math.min(1,camera.aspect/1.6);
      sky.map.offset.x=(1-sky.map.repeat.x)/2;
    }
    const b=g.ball, strike=b && g.used===1 && g.pins.every(p=>p.down);
    const travel=b && !S.reducedMotion?Math.min(11,b.s*.65):0;
    camera.position.set(0,4.1,6.4-travel);
    camera.lookAt(0,0,-6-travel);
    ball.position.set(b?b.x:0,.48,b?-b.s:0);
    ball.rotation.set(b?-b.s*2:0,b?b.h*b.s*.2:0,0);
    ballShadow.position.set(ball.position.x,.012,ball.position.z);
    if((skin.water||skin.stars)&&!S.reducedMotion && Math.floor(clock*60)%3===0)paintBall();
    pins.forEach(({m,shade},i)=>{
      const p=g.pins[i];
      m.visible=shade.visible=!!p;
      if(!p)return;
      m.material=p.king?gold:ivory;m.scale.setScalar(p.king?1.38:1);
      m.position.set(p.x,.28*Math.sin(p.fall),-p.s);
      m.rotation.set(-p.fall,-(p.angle||0),0,'YXZ');
      shade.position.set(p.x,.013,-p.s);
    });
    blocks.forEach((m,i)=>{
      const o=g.blocks[i];m.visible=!!o;
      if(o)m.position.set(o.x,.575,-o.s);
    });
    dots.visible=!b;
    if(!b){
      dummy.scale.setScalar(1);
      dots.count=0;
      for(let i=0;i<24;i++){
        const s=1+i*.55,x=path(a,h,s);
        if(g.blocks.some(o=>Math.hypot(o.x-x,o.s-s)<.83))break;
        dummy.position.set(x,.08,-s);dummy.updateMatrix();dots.setMatrixAt(dots.count++,dummy.matrix);
      }
      dots.instanceMatrix.needsUpdate=true;
    }
    sparks.visible=!!strike&&!S.reducedMotion;
    if(sparks.visible){
      for(let i=0;i<66;i++){
        const t=(clock*1.5+i*.371)%1;
        if(skin.stars)dummy.scale.setScalar(.08+i%4*.02);
        else dummy.scale.set(.05,.06+i%4*.04,.05);
        dummy.rotation.z=i+clock*4;
        dummy.position.set(Math.sin(i*68)*t*5,t*(7+i%5)-8*t*t,-14+Math.cos(i)*3);
        dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
    const msg=strike?'STRIKE! +60':b?(b.blocked?'Terhalang!':g.pins.filter(p=>p.down).length+' pin jatuh'):
      charging?'Tenaga '+Math.round(power*100)+'% · Putaran '+Math.round(h*50):
      h?'Putaran '+Math.round(h*50)+' · Tahan lalu lepas':'Geser bidikan · Tahan lalu lepas';
    const label=w<220&&!b?(charging?'Tenaga '+Math.round(power*100)+'%':'Tahan lalu lepas'):msg;
    if(tip.textContent!==label)tip.textContent=label;
    renderer.render(scene,camera);
  }
  function fire(){
    if(shell.state!=='playing'||g.ball)return;
    launch(g,a,h,power);
    charging=drag=null;
    power=0;
    S.sound.play('click');hud();
  }
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing'||g.ball||drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a};
    charging='pointer';power=.18;
  };
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=(e.clientX-drag.x)/canvas.clientWidth*9;
    if(e.clientY-drag.y>30){
      h=clamp(dx+drag.a-a,-1.8,1.8);
      power=Math.max(power,Math.min(1,(e.clientY-drag.y)/120));
    }else a=clamp(drag.a+dx,-3,3);
  };
  canvas.onpointerup=e=>{if(drag&&drag.id===e.pointerId)fire();};
  canvas.onpointercancel=()=>{drag=charging=null;power=0;};
  shell.onKey(code=>{
    if(code==='Space'&&!g.ball&&!charging)charging='space';
    return ['ArrowLeft','ArrowRight','Space','KeyA','KeyD'].includes(code);
  });
  function update(dt){
    clock+=dt;
    if(!g.ball){
      const key=k=>Number(shell.keys.has(k));
      a=clamp(a+dt*3*(key('ArrowRight')-key('ArrowLeft')),-3,3);
      h=clamp(h+dt*2*(key('KeyD')-key('KeyA')),-1.8,1.8);
      if(charging)power=Math.min(1,power+dt*1.15);
      if(charging==='space'&&!key('Space'))fire();
      return;
    }
    const old=g.score,blocked=g.ball.blocked;
    const strike=g.used===1&&g.pins.every(p=>p.down);
    const delta=dt*(strike&&!S.reducedMotion?.47:1)/2;
    const done=step(g,delta)||step(g,delta);
    if(!blocked&&g.ball.blocked)S.sound.play('error');
    if(g.score!==old){
      hud();S.sound.play(g.score-old>=60?'streak':'fishHit',1+g.score/300);
    }
    if(done){
      const stars=settle(g);
      a=h=botWait=0;
      if(stars>=0)shell.finish({result:stars?'win':'lose',stars,score:g.score,
        title:stars===3?'Strike!':stars?'Semua tumbang!':'Bola habis',
        message:stars?g.used+' lemparan · '+g.score+' poin':g.pins.length+' pin tersisa. Coba arah baru!'});
    }
  }
  shell.loop(update,render);
  shell.bot((dt,ai)=>{
    if(g.ball)return;
    botWait+=dt;
    if(botWait<.5)return;
    if(!charging){
      [a,h]=plan(g);
      a=clamp(a+(ai.rand()-.5)*({easy:4.6,medium:1.4,hard:.16}[ai.level]),-3,3);
      charging='bot';
    }
    if(power>=({easy:.42,medium:.86,hard:1}[ai.level]))fire();
  });
  shell.ready();
})();
