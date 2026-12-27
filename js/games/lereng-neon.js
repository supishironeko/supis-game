(function () {
  'use strict';
  const ID = 'lereng-neon', lanes = [-3, 0, 3];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const kinds = ['block','hole','ring','wall','ramp','tunnel'];
  function start(random = Math.random) {
    const s = { d:0, x:0, speed:16, charge:0, turbo:0, bonus:0, gems:0, rows:[], dead:false, random };
    fill(s);
    return s;
  }
  function fill(s) {
    while (s.rows.length && s.rows[0].z < s.d - 20) s.rows.shift();
    while (!s.rows.length || s.rows.at(-1).z < s.d + 130) {
      const z = s.rows.length ? s.rows.at(-1).z + 35 : 35;
      const kind = z <= 210 ? ['block','ring','hole','ramp','tunnel','wall'][z/35-1] : kinds[Math.floor(s.random()*6)];
      const lane = z === 35 ? 0 : lanes[Math.floor(s.random()*3)];
      const safe = kind === 'block' || kind === 'hole' ? (lane === 0 ? (s.random()<.5 ? -3 : 3) : 0) : lane;
      s.rows.push({z,kind,lane,safe});
    }
  }
  function height(s) {
    const ramp = s.rows.find(r => r.kind === 'ramp' && s.d >= r.z-5 && s.d <= r.z+15);
    if (!ramp) return 0;
    const t = s.d-ramp.z;
    return t < 0 ? 1+t/5 : (1-t/15)*(1+t*.55);
  }
  function step(s, dir, dt, sound = () => {}) {
    if (s.dead) return;
    s.turbo = Math.max(0,s.turbo-dt);
    s.speed = 16 + Math.min(10,s.d/240) + (s.turbo ? 6 : 0);
    s.d += s.speed*dt;
    s.x = clamp(s.x+dir*dt*12,-3.85,3.85);
    fill(s);
    for (const r of s.rows) {
      const t = s.d-r.z, dx = Math.abs(s.x-r.lane);
      if (!r.gem && Math.abs(t+7)<.8 && Math.abs(s.x-r.safe)<1.05) {
        r.gem = true; s.gems++; s.bonus+=7; sound('coin');
      }
      if (r.done) continue;
      const danger = ['block','wall','hole'].includes(r.kind);
      const margin = r.kind === 'wall' ? 1.28-dx : dx-(r.kind === 'hole' ? 1.42 : 1.72);
      const size = r.kind === 'hole' ? (r.z%2 ? 3 : 2) : 1.25;
      if (danger && Math.abs(t)<size && margin<0) {
        // Turbo yang habis di tengah rintangan tidak membunuh: rintangan ini sudah ditembus.
        if (s.turbo) { r.done = true; continue; }
        s.dead = true; sound('hit'); return;
      }
      if (t>=0 && r.kind === 'ring' && dx<1.4) {
        r.done = true; s.turbo=2.6; sound('powerup');
      } else if (t>=size) {
        r.done=true;
        if (danger && margin>=0 && margin<.58 && !s.turbo) {
          s.bonus+=16;
          if (++s.charge===2) { s.charge=0; s.turbo=3; sound('powerup'); }
          else sound('coin');
        }
        if (r.kind==='ramp') sound('orbit-power');
      }
    }
  }
  const score = s => Math.floor(s.d*.61)+s.bonus;
  function steer(s,ai) {
    const r=s.rows.find(row => row.z>s.d-3.2);
    if (!r.plan && r.z-s.d<26) {
      const miss=ai.rand()<({easy:.58,medium:.14,hard:.025})[ai.level];
      r.plan={x:miss ? (r.kind==='wall' ? (r.lane ? 0 : 3) : r.lane) : r.safe};
    }
    return r.plan ? clamp((r.plan.x-s.x)*5,-1,1) : 0;
  }
  if (typeof window==='undefined') {
    module.exports={start,step,height,score,steer};
    return;
  }
  const T=window.THREE, still=Supis.reducedMotion;
  let s, skin, dir=0, pointer=null, anchor, origin, drag, burst=0, dirty=true;
  const fingers=new Map();
  function wear() { skin=Supis.skins.data(ID); dirty=true; }
  function reset() {
    wear(); s=start(); dir=burst=0; pointer=null; fingers.clear(); hud();
  }
  const shell=Supis.mount({id:ID,pausable:true,onReady:reset,onStart:reset,
    hud:[{id:'score',label:'Skor',value:0},{id:'gems',label:'Kristal',value:0},{id:'power',label:'Turbo',value:'0/2'}]});
  function hud() {
    shell.setHud('score',score(s)); shell.setHud('gems',s.gems);
    shell.setHud('power',s.turbo ? Math.ceil(s.turbo)+' dtk' : s.charge+'/2');
  }
  const canvas=document.createElement('canvas');
  canvas.className='stage-canvas neon-run';
  canvas.setAttribute('aria-label','Lereng Neon, tahan kiri atau kanan untuk menghindar');
  shell.stage.append(canvas);
  let renderer;
  try {
    renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:devicePixelRatio<2});
  } catch {
    canvas.replaceWith('WebGL tidak tersedia. Aktifkan akselerasi grafis di peramban.');
    shell.ready(); return;
  }
  document.addEventListener('supis:skin',wear);
  function layout() {
    const narrow=innerWidth<600;
    canvas.style.setProperty('--w',narrow? 3:16);
    canvas.style.setProperty('--h',narrow? 5:10);
    dirty=true;
  }
  layout(); window.addEventListener('resize',layout);
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing') return;
    fingers.set(e.pointerId,e.clientX); canvas.setPointerCapture(e.pointerId);
    take(e.pointerId,e.clientX);
  };
  function take(id,x) {
    pointer=id; anchor=x; origin=s.x; drag=false;
    dir=anchor<canvas.getBoundingClientRect().left+canvas.clientWidth/2 ? -1:1;
  }
  canvas.onpointermove=e=>{
    if(fingers.has(e.pointerId)) fingers.set(e.pointerId,e.clientX);
    if(pointer!==e.pointerId) return;
    if(Math.abs(e.clientX-anchor)>6) drag=true;
    if(drag) dir=origin+(e.clientX-anchor)*12/canvas.clientWidth;
  };
  // Kendali kembali ke jari yang masih menahan, jadi main dua jempol tetap lancar.
  canvas.onlostpointercapture=e=>{
    fingers.delete(e.pointerId);
    if(pointer!==e.pointerId) return;
    const last=[...fingers].pop();
    if(last) take(...last); else { pointer=null; dir=0; }
  };
  const keys=['ArrowLeft','ArrowRight','KeyA','KeyD'];
  shell.onKey(code=>keys.includes(code));
  function update(dt) {
    let move=dir;
    if(!Supis.bot) {
      const held=i=>shell.keys.has(keys[i])||shell.keys.has(keys[i+2]);
      move=pointer===null ? Number(held(1))-Number(held(0)) : drag ? clamp((dir-s.x)*5,-1,1) : dir;
    }
    burst=Math.max(0,burst-dt);
    step(s,move,dt,name=>{ burst=.4; Supis.sound.play(name); });
    hud();
    if(s.dead) dirty=true;
    if(s.dead) shell.finish({result:'over',title:'Laju terhenti',score:score(s),
      message:Math.floor(s.d)+' m • '+s.gems+' kristal. Dua kali nyaris kena untuk turbo!'});
  }
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.1,145);
  scene.fog=new T.FogExp2(0x622489,.019);
  const palettes=[
    ['#100731','#7025ac','#ff5385','#28fff1','#fc44cc'],
    ['#031231','#134997','#42ecdf','#ffdc65','#38edff'],
    ['#290d42','#cc396d','#ffa248','#65ffff','#ffad31']
  ];
  const sky=document.createElement('canvas'), c=sky.getContext('2d');
  sky.width=1200; sky.height=800;
  const texture=new T.CanvasTexture(sky);
  texture.colorSpace=T.SRGBColorSpace; scene.background=texture;
  let theme=-1;
  function skyPaint(p,aspect) {
    const g=c.createLinearGradient(0,0,0,800);
    [0,.26,.41,.58,1].forEach((v,i)=>g.addColorStop(v,p[[0,1,2,1,0][i]]));
    c.fillStyle=g; c.fillRect(0,0,1200,800);
    c.save(); c.translate(600,222); c.scale(1.5/aspect,1);
    for(let i=0;i<420;i++){
      c.fillStyle='rgba(255,255,255,.72)';
      c.fillRect(Math.sin(i*427)*830,Math.cos(i*341)*250,i%3+1,1.6);
    }
    const halo=c.createRadialGradient(0,0,75,0,0,230);
    halo.addColorStop(0,p[2]); halo.addColorStop(1,p[2]+'00');
    c.fillStyle=halo; c.fillRect(-230,-230,460,460);
    c.beginPath(); c.arc(0,0,94,0,Math.PI*2); c.clip();
    const sun=c.createLinearGradient(0,-94,0,94);
    sun.addColorStop(0,'#fff8b2');sun.addColorStop(.5,'#ff984e');sun.addColorStop(1,p[4]);
    c.fillStyle=sun; c.fillRect(-100,-95,200,94);
    for(let i=0;i<9;i++) c.fillRect(-100,i*11,200,10-i);
    c.restore();
    for(let layer=0;layer<3;layer++){
      for(let i=0;i<60;i++){
        const x=i*21, y=320+layer*54-Math.abs(600-x)*(.28+.15*Math.sin(372*i+layer));
        c.fillStyle=['#462569','#241346','#100c31'][layer]; c.fillRect(x,y,22,800);
        c.fillStyle=p[4]+'77'; c.fillRect(x,y,2,125);
        for(let k=0;k<15;k++) if((k+i)%3) c.fillRect(x+6,y+8*k+6,9,2);
      }
    }
    texture.needsUpdate=true;
    scene.fog.color.set(p[1]);
  }
  const matrix=new T.Matrix4(), color=new T.Color();
  function pool(geometry,n,lit=false) {
    const mesh=new T.InstancedMesh(geometry,lit ? new T.MeshStandardMaterial({roughness:.32}) : new T.MeshBasicMaterial(),n);
    mesh.frustumCulled=false; scene.add(mesh); return mesh;
  }
  const boxes=pool(new T.BoxGeometry(),1024), gems=pool(new T.OctahedronGeometry(),10,true);
  const hoops=pool(new T.TorusGeometry(1,.065,6,36),42);
  const pools=[boxes,gems,hoops];
  function put(mesh,x,y,z,w,h,d,tint,skew=0,rise=0) {
    matrix.set(w,0,-skew,x, 0,h,-rise,y, 0,0,d,z, 0,0,0,1);
    mesh.setMatrixAt(mesh.count,matrix); mesh.setColorAt(mesh.count++,color.set(tint));
  }
  const box=(...args)=>put(boxes,...args);
  const ball=new T.Mesh(new T.SphereGeometry(.68,36,24),new T.MeshStandardMaterial({roughness:.21,metalness:.27}));
  scene.add(ball,new T.HemisphereLight(0xfffaff,0x8653cd,2.1));
  const key=new T.DirectionalLight(0xffffff,3.6); key.position.set(-4,7,3); scene.add(key);
  const rim=new T.DirectionalLight(0x33ffff,4);rim.position.set(4,1,-3);scene.add(rim);
  const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x08021b,transparent:true,opacity:.65}));
  shadow.rotation.x=-Math.PI/2; scene.add(shadow);
  const paint=document.createElement('canvas');paint.width=512;paint.height=256;
  const map=new T.CanvasTexture(paint);map.colorSpace=T.SRGBColorSpace;ball.material.map=map;
  let worn;
  const bend=z=>Math.sin(z*.043)*5+Math.sin(z*.021)*9;
  let width,heightPx,ratio=Math.min(devicePixelRatio,Supis.bot?1:1.75),last=0,slow=0,lastPaint=0;
  function draw() {
    if (!s) return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return;
    const now=performance.now();
    if(shell.state==='playing' && now-last>40 && ++slow>18 && ratio>.62) {
      ratio*=.8; slow=0; dirty=true;
    }
    last=now;
    if(dirty||w!==width||h!==heightPx){
      renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      camera.aspect=w/h; width=w; heightPx=h; theme=-1; dirty=false;
    } else if(shell.state!=='playing' && now-lastPaint<400) return;
    if(worn!==skin){ skin.paint(paint.getContext('2d')); map.needsUpdate=true; worn=skin; }
    const zone=Math.floor(s.d/450)%3,p=palettes[zone];
    if(theme!==zone){ theme=zone; skyPaint(p,camera.aspect); }
    const y=height(s), base=bend(s.d), center=z=>bend(z)-base;
    camera.fov=(w<h?75:58)+(still?0:(s.speed-16)*.63);
    camera.updateProjectionMatrix();
    camera.position.set(s.x*.66,4.6+y*.4,w<h?8:7);
    camera.lookAt(s.x*.4+center(s.d+12)*.5,1+y*.3,-8);
    ball.position.set(s.x,.7+y,0); ball.rotation.x=-s.d/.68;
    shadow.position.set(s.x,.026,0); shadow.scale.set(.86,1.05,1);
    pools.forEach(m=>m.count=0);
    for(let z=Math.floor(s.d/2)*2-6;z<s.d+122;z+=2){
      const x=(center(z)+center(z+2))/2, dz=s.d-z-1, slope=center(z+2)-center(z);
      const hole=s.rows.find(r=>r.kind==='hole'&&Math.abs(z+1-r.z)<=2.99);
      for(const lane of lanes){
        if(hole && hole.lane===lane) {
          for(const side of [-1,1]) box(x+lane+side*1.47,.04,dz,.09,.08,2.02,'#ff365a',slope);
          if(z+1<hole.z-0.5) box(x+lane,.03,dz+.98,3,.05,.12,'#ff365a');
          continue;
        }
        box(x+lane,-.21,dz,3,.42,2.01,(z%4 ? '#271951':'#201342'),slope);
        box(x+lane,.009,dz+.98,3,.015,.045,'#68469f');
      }
      for(const side of [-1,1]){
        box(x+side*1.5,.01,dz,.045,.02,2.01,'#8859ce',slope);
        box(x+side*4.52,.04,dz,.14,.16,2.02,p[3],slope);
        box(x+side*4.76,-.28,dz,.15,.16,2.02,p[4],slope);
        if(z%8===0) box(x+side*5,-1,dz,.23,4,.23,p[4]);
      }
    }
    for(const r of s.rows){
      const x=center(r.z),z=s.d-r.z;
      if(!r.gem) put(gems,center(r.z-7)+r.safe,1+Math.sin(s.d*.29)*.13,z+7,.47,.76,.47,'#64ffed');
      if(r.kind==='block'||r.kind==='wall'){
        for(const lane of lanes) if((r.kind==='block')===(lane===r.lane)){
          box(x+lane,1,z,2.62,2,1.6,'#d7114e');
          for(const a of [-1,1]) {
            box(x+lane+a*1.22,1,z+.82,.12,2,.05,'#ff9171');
            box(x+lane,1+a*.93,z+.82,2.54,.12,.05,'#ffdb88');
          }
          for(let i=-2;i<=2;i++) box(x+lane+i*.38,1,z+.83,.18,.84,.04,'#640e43',0,0);
        }
      } else if(r.kind==='ring'&&!r.done){
        put(hoops,x+r.lane,1.3,z,1.59,1.59,1.59,'#ffcb29');
        put(hoops,x+r.lane,1.3,z+.15,1.42,1.42,1.42,'#ffffaf');
      } else if(r.kind==='tunnel'){
        for(let j=-6;j<=6;j+=2) put(hoops,center(r.z+j),0,z-j,5.4,5.4,3,j%4?p[3]:p[4]);
      } else if(r.kind==='ramp'){
        const a=center(r.z-5);
        box((a+x)/2,.45,z+2.5,9,.1,5,'#295fa0',x-a,1);
        for(let j=0;j<5;j++) box(center(r.z-j),1.02-j/5,z+j,8.8,.04,.14,p[3]);
      }
    }
    if(!still) for(let i=0;i<32;i++){
      const t=(i*.618+s.d*.09)%1,side=i%2?1:-1;
      if(i<20||s.turbo) box(side*(4.8+i%4),i%5+.4,4-t*15,.035,.035,s.turbo?5:1.8,p[i%2+3]);
      if(i<skin.count || burst>0 || s.turbo){
        const size=.075*(1-t), spread=burst>0?3:1;
        box(s.x+Math.sin(i*73)*t*spread,y+.28+t*(i%4)*.45,t*4,size,size,size*3,skin.colors[i%2]);
      }
    }
    if(skin.ribbon) for(let i=0;i<3;i++) box(s.x+(i-1)*.24,y+.2,2,.18,.05,4,skin.colors[i%2],0,.24);
    pools.forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;});
    lastPaint=now;
    renderer.render(scene,camera);
  }
  shell.loop(update,draw);
  shell.bot((dt,ai)=>{dir=steer(s,ai);});
  shell.ready();
})();

