(function(){
  'use strict';
  const ID='balap-langit', tau=Math.PI*2;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const wrap=(x,n)=>((x%n)+n)%n;
  const chapters=['Teluk Awan','Senja Jingga','Puncak Es','Aurora','Orbit Emas'];
  const turns=['Gerbang','Sayap','Pusaran','Pelangi','Arus','Spiral','Siluet','Sambaran','Pijar','Mahkota'];
  const campaign=Array.from({length:50},(_,i)=>{
    const level=i+1,chapter=Math.floor(i/10),boss=level%10===0;
    const laps=chapter<2?2:3;
    return {level,chapter,boss,laps,length:(2960+chapter*110+(i%10)*28)/laps,
      name:(boss?'Bos • ':'')+turns[i%10]+' '+chapters[chapter],
      goal:(boss?'Kalahkan sang juara':'Masuk tiga besar')+' dalam '+laps+' putaran. Juara pertama mendapat 3 bintang.'};
  });

  // Ambil sampel berjarak sama agar kecepatan tetap konsisten di tikungan.
  function circuit(def) {
    const raw=[], {length,level,chapter}=def;
    let total=0;
    for(let i=0;i<=1024;i++){
      const a=tau*i/1024;
      const r=1+.108*Math.sin(a*(3+level%3)+level*.7)+(.045+chapter*.009)*Math.cos(a*6+level);
      const x=r*Math.cos(a),z=-r*Math.sin(a)*(.82+.12*Math.cos(level));
      if(i) total+=Math.hypot(x-raw[i-1].x,z-raw[i-1].z);
      raw.push({x,z,total});
    }
    const nodes=[];
    let index=1;
    for(let i=0;i<512;i++){
      const t=total*i/512;
      while(raw[index].total<t) index++;
      const a=raw[index-1],b=raw[index],f=(t-a.total)/(b.total-a.total);
      nodes.push({x:(a.x+(b.x-a.x)*f)*length/total,z:(a.z+(b.z-a.z)*f)*length/total,
        y:(6+chapter*1.5)*Math.sin(i*tau*3/512)+3*Math.sin(i*tau*5/512)});
    }
    nodes.forEach((n,i)=>{
      const a=nodes[(i+510)%512],b=nodes[(i+2)%512];
      n.yaw=Math.atan2(a.x-b.x,a.z-b.z);
    });
    nodes.forEach((n,i)=>{
      const a=nodes[(i+506)%512],b=nodes[(i+6)%512];
      n.curve=clamp((wrap(b.yaw-a.yaw+Math.PI,tau)-Math.PI)*512/length*4,-1,1);
      n.bank=n.curve*(.14+chapter*.026);
    });
    return nodes;
  }
  function point(s,d){
    const u=wrap(d/s.def.length*512,512),i=Math.floor(u),f=u-i;
    const a=s.nodes[i],b=s.nodes[(i+1)%512];
    return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f,
      yaw:a.yaw+(wrap(b.yaw-a.yaw+Math.PI,tau)-Math.PI)*f,bank:a.bank+(b.bank-a.bank)*f,curve:a.curve+(b.curve-a.curve)*f};
  }
  function start(level){
    const def=campaign[level-1];
    const rivals=Array.from({length:5},(_,i)=>({i,d:8+Math.floor(i/2)*8,x:(i%2?1:-1)*3,v:0}));
    const pads=Array.from({length:5+def.chapter},(_,i)=>({d:(i+.6)*def.length/(5+def.chapter),
      x:Math.sin(level+3*i)*4.7,jump:i%3===1,gate:def.chapter>0 && i%3===2}));
    return {def,nodes:circuit(def),rivals,pads,total:def.length*def.laps,d:0,clean:0,x:0,v:0,vx:0,
      time:0,turbo:0,charge:0,air:0,bumps:0,impact:0,drifting:false,boosts:0,done:false,trace:[]};
  }
  function rank(s){return 1+s.rivals.filter(r=>r.d>s.d).length;}
  function stars(s){return s.done && !s.timeout && (!s.def.boss||rank(s)===1)?Math.max(0,4-rank(s)):0;}
  // Jarak sambil menabrak tidak dihitung, supaya balapan yang ditinggal tidak menghasilkan gold.
  const score=s=>Math.floor(s.clean*.78)+s.boosts*18+stars(s)*130;
  function step(s,dt,steer,hold,sound=()=>{}){
    if(s.done) return;
    const {def}=s, lane=point(s,s.d);
    s.time+=dt;
    s.turbo=Math.max(0,s.turbo-dt);s.air=Math.max(0,s.air-dt);s.impact=Math.max(0,s.impact-dt);
    s.drifting=hold && !s.air && Math.abs(lane.curve)>.18 && steer*lane.curve<-.045;
    function boost(t){
      s.turbo=Math.max(t,s.turbo);s.boosts++;sound('powerup');
    }
    if(s.drifting && !s.turbo){
      s.charge+=dt*(.45+Math.abs(lane.curve)*.51);
      if(s.charge>=1){s.charge=0;boost(2.25);}
    }
    const target=34+(s.turbo?13:0)-(s.impact?10:0);
    s.v+=clamp(target-s.v,-19*dt,15*dt);
    s.vx+=(steer*14+lane.curve*s.v*.29-s.vx)*dt*(s.drifting?5:8);
    s.x+=s.vx*dt;
    if(Math.abs(s.x)>7.05){
      s.x=clamp(s.x,-7.05,7.05);s.vx=0;
      if(!s.impact){s.v*=.76;s.bumps++;s.impact=.64;s.turbo=0;sound('hit');}
    }
    const at=wrap(s.d,def.length);
    for(const pad of s.pads){
      if(pad.d<at||pad.d>=at+s.v*dt)continue;
      const offset=Math.abs(s.x-pad.x);
      if(pad.jump && offset<2.8){s.air=1.12;boost(1.35);}
      else if(pad.gate && offset>3.6){s.impact=.7;s.v*=.71;s.bumps++;sound('hit');}
      else if(offset<2.45)boost(1.18);
    }
    const lap=Math.floor(s.d/def.length);
    s.d+=s.v*dt;
    if(!s.impact)s.clean+=s.v*dt;
    if(Math.floor(s.d/def.length)>lap)sound('coin');
    for(const r of s.rivals){
      const bend=point(s,r.d).curve;
      // Pemimpin, pelari lurus, ahli tikungan, pemburu dan pelari akhir.
      const style=[0,1.8-4*Math.abs(bend),3*Math.abs(bend)-1.8,
        r.d<s.d?1.4:-.8,r.d>s.total*.7?2.2:-1][r.i];
      const pace=29+def.level*.118+style-r.i*.41+(def.boss&&r.i===0?2.45:0);
      r.v=Math.min(pace,r.v+dt*(12+r.i));
      let aim=clamp(Math.sin(r.d*.018+r.i*1.9)*3.6-bend*(r.i===2?4:2),-6,6);
      for(const other of [s,...s.rivals]){
        if(other===r || Math.abs(other.d-r.d)>8 || Math.abs(other.x-aim)>2.6)continue;
        const offset=other.x>3?-3:other.x<-3?3:r.x<other.x?-3:3;
        aim=other.x+offset;
      }
      r.x+=clamp(aim-r.x,-dt*5,dt*5);
      r.d+=r.v*dt;
    }
    // Geser ke ruang kosong terdekat. Jika terkepung, rem di belakang rombongan.
    const occupied=[s];
    for(const r of s.rivals){
      const fits=x=>Math.abs(x)<=6.9 && occupied.every(o=>Math.abs(o.d-r.d)>=4.4||Math.abs(o.x-x)>=2.52);
      if(!fits(r.x)){
        const options=occupied.flatMap(o=>[o.x-2.56,o.x+2.56]).filter(fits);
        if(options.length)r.x=options.sort((a,b)=>Math.abs(a-r.x)-Math.abs(b-r.x))[0];
        else {
          r.d=Math.min(...occupied.filter(o=>Math.abs(o.d-r.d)<4.4).map(o=>o.d))-4.5;
          r.v*=.93;
        }
      }
      occupied.push(r);
    }
    if(s.trace.length<=s.time*5)s.trace.push([Math.round(s.d*10),Math.round(s.x*100),Math.round(s.air*100)]);
    s.timeout=!s.duel && s.time>=120-1e-7 && s.d<s.total;
    s.done=s.d>=s.total || s.timeout;
  }
  function driver(s,skill=1){
    const bend=point(s,s.d+5).curve;
    const at=wrap(s.d,s.def.length);
    const pad=s.pads.find(p=>p.d>=at&&p.d-at<52);
    const aim=pad && skill>.45 ? pad.x : -bend*2.5;
    const sway=(1-skill)*Math.sin(s.time*2.3)*1.28;
    const steer=clamp((aim-s.x)*.32-bend*s.v*.021+sway,-1,1);
    if(skill<.45 && s.time%7<3.4)return [0,false];
    return [steer,skill>.45 && Math.sin(s.time*1.23)<skill];
  }
  // Dua mobil memakai fisika dan lintasan yang sama. Satu simulasi menentukan
  // tabrakan dan waktu finis, termasuk saat kedua mobil melewati garis pada tick yang sama.
  function race(seed){
    const course=1+(seed%50);
    return [-2.4,2.4].map(x=>{
      const car=start(course);
      car.duel=true;car.x=x;car.rivals=[];car.total=car.def.length;
      return car;
    });
  }
  function advance(pair,dt,controls,sound){
    const before=pair.map(r=>r.d);
    for(let i=0;i<2;i++)step(pair[i],dt,...controls[i],i===0?sound:undefined);
    const [a,b]=pair;
    if(a.done||b.done){
      const fraction=pair.map((r,i)=>r.done?(r.total-before[i])/(r.d-before[i]):Infinity);
      return Math.sign(fraction[1]-fraction[0]);
    }
    if(Math.abs(a.d-b.d)<4.15&&Math.abs(a.x-b.x)<2.55&&Math.abs(a.air-b.air)<.2){
      if(Math.abs(a.d-b.d)>3.5){
        const rear=a.d>b.d?b:a;
        rear.d=Math.max(a.d,b.d)-4.16;
        rear.v=Math.max(0,Math.min(a.v,b.v)-1);
      }else{
        const left=a.x<b.x?a:b,right=left===a?b:a;
        const middle=clamp((left.x+right.x)/2,-5.77,5.77);
        left.x=middle-1.28;right.x=middle+1.28;
        left.vx=Math.min(0,left.vx);right.vx=Math.max(0,right.vx);
      }
    }
    return null;
  }
  const fields=['d','x','v','vx','time','turbo','charge','air','impact','drifting'];
  const frameOf=pair=>pair.map(r=>fields.map(key=>r[key]));
  function readFrame(pair,frame){
    if(!Array.isArray(frame)||frame.length!==2||frame.some(row=>!Array.isArray(row)||row.length!==fields.length||
      row.some((v,i)=>fields[i]==='drifting'?typeof v!=='boolean':!Number.isFinite(v)||Math.abs(v)>1e5)))return false;
    frame.forEach((row,i)=>fields.forEach((key,k)=>{pair[i][key]=row[k];}));
    return true;
  }
  if(typeof window==='undefined'){
    module.exports={campaign,start,step,driver,stars,score,rank,race,advance,frameOf,readFrame};return;
  }
  const T=window.THREE, still=Supis.reducedMotion;
  let s,skin,record,key,pointer=null,anchor,origin,aim,pressed,control=[0,false];
  const fingers=new Map();
  let pair,other,guest,remote,sendIn,elapsed,lastFrame;
  const shell=Supis.mount({id:ID,campaign,pausable:true,
    hud:[{id:'score',label:'Skor',value:0},{id:'rank',label:'Posisi',value:'6/6'},{id:'lap',label:'Putaran',value:'1/2'}],
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level,shell.duel.active),onPause:()=>{pointer=null;fingers.clear();}});
  function reset(level,duel){
    pair=duel?race(shell.duel.seed):null;
    guest=duel&&shell.net.active&&!shell.net.first;
    s=duel?pair[guest?1:0]:start(level);
    other=duel?pair[guest?0:1]:null;
    if(other)other.i=1;
    pointer=null;fingers.clear();control=[0,false];
    remote=null;sendIn=0;elapsed=0;lastFrame=null;
    key='langit:'+Supis.account.profile+':'+level;
    record=duel||Supis.bot?null:Supis.store.get(key,null);
    skin=Supis.skins.data(ID);skyPaint();hud();
  }
  function hud(){
    if(pair)return;
    shell.setHud('score',score(s));shell.setHud('rank',rank(s)+'/6');
    shell.setHud('lap',Math.min(s.def.laps,1+Math.floor(s.d/s.def.length))+'/'+s.def.laps);
  }
  document.addEventListener('supis:skin',()=>{skin=Supis.skins.data(ID);});
  const canvas=document.createElement('canvas');
  canvas.className='stage-canvas sky-race';
  canvas.setAttribute('aria-label','Geser untuk belok, tahan saat menikung untuk drift');
  shell.stage.append(canvas);
  let renderer;
  try{
    renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:devicePixelRatio<2});
  }catch{
    canvas.replaceWith('WebGL tidak tersedia. Aktifkan akselerasi grafis di peramban.');
    shell.stage.setAttribute('role','alert');
    return;
  }
  function layout(){
    canvas.style.setProperty('--w',innerWidth<600?3:16);
    canvas.style.setProperty('--h',innerWidth<600?5:10);
  }
  layout();window.addEventListener('resize',layout);
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing')return;
    fingers.set(e.pointerId,e.clientX);canvas.setPointerCapture(e.pointerId);
    take(e.pointerId,e.clientX);
  };
  function take(id,x){pointer=id;anchor=x;origin=aim=s.x;pressed=s.time;}
  canvas.onpointermove=e=>{
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,e.clientX);
    if(e.pointerId===pointer)aim=clamp(origin+24*(e.clientX-anchor)/canvas.clientWidth,-6.8,6.8);
  };
  // Kendali kembali ke jari yang masih menahan.
  canvas.onlostpointercapture=e=>{
    fingers.delete(e.pointerId);
    if(pointer!==e.pointerId)return;
    const last=[...fingers].pop();
    if(last)take(...last);else pointer=null;
  };
  const keys=['ArrowLeft','ArrowRight','KeyA','KeyD','Space','ShiftLeft','ShiftRight'];
  shell.onKey(code=>keys.includes(code));
  const timeText=t=>Math.floor(Math.round(t*10)/600)+':'+((Math.round(t*10)%600)/10).toFixed(1).padStart(4,'0');
  function finishRace(lead){
    shell.finish({result:lead===0?'draw':lead>0?'win':'lose',message:'Garis finis tercapai dalam '+timeText(s.time)+'.'});
  }
  shell.net.onData(data=>{
    if(!pair||!data||data.seed!==shell.duel.seed)return;
    if(guest){
      if(readFrame(pair,data.frame))lastFrame=data.frame;
    }else if(Number.isFinite(data.steer)&&Math.abs(data.steer)<=1&&typeof data.hold==='boolean'){
      remote=[data.steer,data.hold];elapsed=0;
    }
  });
  shell.net.listen(data=>{
    if(guest&&data&&data.seed===shell.duel.seed&&[-1,0,1].includes(data.lead)&&readFrame(pair,data.frame))finishRace(-data.lead);
  });
  function raceTick(dt){
    const seed=shell.duel.seed;
    sendIn-=dt;
    if(guest){
      if(sendIn<=0){
        shell.net.send({seed,steer:control[0],hold:control[1]});
        sendIn=1/30;
      }
      // Perhalus posisi di antara dua paket. Hasil tetap ditentukan simulasi utama.
      if(lastFrame&&s.time-lastFrame[1][4]<.05)for(const r of pair){
        r.d+=dt*r.v;r.x=clamp(r.x+dt*r.vx,-7.05,7.05);r.time+=dt;
      }
      return;
    }
    elapsed+=dt;
    if(shell.net.active&&(!remote||elapsed>.75))return;
    const input=shell.net.active?remote:driver(other,{easy:.32,medium:.66,hard:.98}[shell.duel.skill]);
    const lead=advance(pair,dt,[control,input],name=>Supis.sound.play(name));
    if(lead!==null){
      if(shell.net.active)shell.net.publish({seed,frame:frameOf(pair),lead});
      finishRace(lead);
    }else if(shell.net.active&&sendIn<=0){
      shell.net.send({seed,frame:frameOf(pair)});
      sendIn=1/30;
    }
  }
  function update(dt){
    const down=i=>shell.keys.has(keys[i]);
    if(!Supis.bot){
      control=pointer===null ?
        [Number(down(1)||down(3))-Number(down(0)||down(2)),down(4)||down(5)||down(6)] :
        [clamp((aim-s.x)*.41,-1,1),s.time-pressed>.18];
    }
    if(pair)return raceTick(dt);
    step(s,dt,...control,name=>Supis.sound.play(name));
    hud();
    if(!s.done)return;
    const best=!s.timeout && (!record||s.time<record.time);
    if(best&&!Supis.bot)Supis.store.set(key,{time:s.time,trace:s.trace});
    const count=stars(s);
    shell.finish({result:count?'win':'lose',score:score(s),stars:count,
      title:s.timeout?'Waktu habis':count===3?'Juara langit!':count?'Podium!':'Coba lagi',
      message:s.timeout?'Batas lomba 2 menit. Gunakan drift dan turbo agar lebih cepat.':'Posisi '+rank(s)+' • '+timeText(s.time)+' • '+s.boosts+' turbo'+(best?' • Rekor baru!':'')});
  }

  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.1,400);
  const palettes=[
    ['#2166d9','#74deff','#fffae5','#2becff','#ff583d'],
    ['#64289a','#ff796b','#fff1b4','#ffc842','#ff3878'],
    ['#184a95','#68c6ec','#eafffa','#42ffd6','#008bf2'],
    ['#110c4c','#5d33aa','#4bfdd8','#76ffe1','#fc449e'],
    ['#180f56','#a4478c','#ffcb87','#ffbb36','#ff445d']
  ];
  let palette;
  const bg=document.createElement('canvas');bg.width=64;bg.height=512;
  const sky=new T.CanvasTexture(bg);sky.colorSpace=T.SRGBColorSpace;scene.background=sky;
  scene.fog=new T.Fog(0xffffff,72,230);
  function skyPaint(){
    palette=palettes[s.def.chapter];
    const c=bg.getContext('2d'),g=c.createLinearGradient(0,0,0,512);
    [0,.3,.48,.9].forEach((u,i)=>g.addColorStop(u,palette[[0,1,2,1][i]]));
    c.fillStyle=g;c.fillRect(0,0,64,512);
    sky.needsUpdate=true;scene.fog.color.set(palette[2]);
  }
  scene.add(new T.HemisphereLight(0xffffff,0x889bcc,2.1));
  const sun=new T.DirectionalLight(0xffefda,2.6);sun.position.set(-5,9,4);scene.add(sun);
  const matrix=new T.Matrix4(),tint=new T.Color(),obj=new T.Object3D(),local=new T.Object3D();
  const pools=[];
  function pool(geo,size,lit=false,ghost=false){
    const mat=lit?new T.MeshStandardMaterial({roughness:.37,metalness:.18}):new T.MeshBasicMaterial({transparent:ghost,opacity:ghost ? .36 : 1,depthWrite:!ghost});
    const mesh=new T.InstancedMesh(geo,mat,size);
    mesh.frustumCulled=false;scene.add(mesh);pools.push(mesh);return mesh;
  }
  const cube=new T.BoxGeometry(),boxes=pool(cube,700),bodies=pool(cube,180,true),ghosts=pool(cube,30,false,true);
  const clouds=pool(new T.SphereGeometry(1,12,8),155,true);
  const rings=pool(new T.TorusGeometry(9,.19,6,42),14);
  const wheels=pool(new T.CylinderGeometry(.44,.44,.41,14),28,true);
  function place(n,x=0,y=0,yaw=0){
    obj.position.set(n.x+Math.cos(n.yaw)*x,n.y+n.bank*x+y,n.z-Math.sin(n.yaw)*x);
    obj.rotation.set(0,n.yaw+yaw,n.bank,'YXZ');obj.updateMatrix();
  }
  function put(mesh,x,y,z,w,h,d,color,rx=0,rz=0){
    local.position.set(x,y,z);local.scale.set(w,h,d);local.rotation.set(rx,0,rz);
    local.updateMatrix();matrix.multiplyMatrices(obj.matrix,local.matrix);
    mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,tint.set(color));
  }
  const box=(...a)=>put(boxes,...a);
  const rivalColors=['#ff384f','#18bcd8','#8b52ff','#ff8b23','#62ee68'];
  function car(r,player=false,ghost=false){
    const n=point(s,r.d);
    const ramp=s.pads.find(p=>p.jump && Math.abs(p.x-r.x)<2.8 && p.d>=wrap(r.d,s.def.length) && p.d-wrap(r.d,s.def.length)<6);
    const rise=r.air?3.8*Math.sin(Math.PI*r.air/1.12)+r.air*.76:ramp ? .14*(6-ramp.d+wrap(r.d,s.def.length)):0;
    const paint=ghost?'#81faff':player?skin.body:s.def.boss&&r.i===0?'#ffb71d':rivalColors[r.i];
    const accent=player?skin.trim:'#f2faff',mesh=ghost?ghosts:bodies;
    const incline=Math.atan2(point(s,r.d+2).y-point(s,r.d-2).y,4);
    place(n,r.x);
    obj.rotation.x=incline;obj.updateMatrix();
    if(!ghost)box(0,.065,0,2.53,.035,4.1,'#222b4b');
    place(n,r.x,rise,player?-s.vx*(s.drifting ? .034 : .014):0);
    obj.rotation.x=incline;obj.updateMatrix();const part=(...args)=>put(mesh,...args);
    part(0,.58,0,2.28,.61,4.06,paint);
    part(0,.95,-.16,1.82,.63,2.28,'#102444');
    part(0,1.32,-.17,1.75,.14,1.78,paint);
    part(0,.48,2.04,2.2,.34,.14,'#121c34');
    part(0,.89,1.46,2.25,.16,1.1,paint);
    part(0,1.32,1.87,2.68,.11,.44,accent);
    for(const side of [-1,1]){
      part(side*.85,.69,2.06,.56,.17,.12,'#ff2141');
      part(side*.8,1.11,1.85,.1,.42,.12,'#182442');
      part(side*.29,1.402,-.18,.16,.025,1.79,accent);
      part(side*.56,.34,2.16,.38,.24,.22,'#06102b');
      if(!ghost)for(const z of [-1.29,1.29])put(wheels,side*1.08,.47,z,1,1,1,'#121327',0,Math.PI/2);
      if(player && skin.wings)box(side*1.62,1.47,1.9,1.3,.11,.58,'#fff298',0,side*.26);
      if(player && !still){
        const trail=s.turbo?3.4:skin.trail?1.5:.38;
        box(side*.56,.36,2.27+trail/2,.25,.13,trail,s.turbo?'#67faff':skin.trim);
        if(s.drifting||skin.trail) for(let k=0;k<10;k++){
          const u=wrap(k*.33+s.time*2,1);
          box(side*(1.08+u*.72),.22+u*Math.sin(k*17)*.25,1.5+u*4,.075,.08,.38,skin.trim);
        }
      }
    }
  }
  function track(){
    const len=s.def.length,unit=len/Math.round(len/4);
    const base=Math.floor(s.d/unit);
    for(let j=-5;j<51;j++){
      const d=(base+j)*unit,n=point(s,d),a=point(s,d-unit/2),b=point(s,d+unit/2);
      const pitch=Math.atan2(b.y-a.y,unit),depth=Math.hypot(unit,b.y-a.y);
      place(n);
      obj.rotation.x=pitch;obj.updateMatrix();
      box(0,-.24,0,16,.46,depth+.45,'#334566');
      for(const side of [-1,1]){
        box(side*7.3,.025,0,.89,.06,depth+.18,(base+j)%2?'#f8f7ff':palette[4]);
        box(side*8,.32,0,.21,.6,depth+.37,palette[3]);
        box(side*5.68,.025,0,.1,.03,depth+.12,'#b5deef');
      }
      if((base+j)%3===0)box(0,.025,0,.18,.04,2.5,'#dde4f9');
      if((base+j)%8===0){
        const side=n.curve>0?1:-1;
        box(side*8.1,1.48,0,.22,2.85,.23,'#f9ffff');
        box(side*8.1,2.6,0,1.55,1.58,.2,palette[4]);
        for(const k of [-1,1])box(side*8.1,2.6+.28*k,.14,.9,.24,.1,'#ffffff',0,side*k*.68);
      }
      if((base+j)%5===0){
        for(const side of [-1,1]){
          const phase=(base+j)*73+side;
          const x=side*(29+13*Math.sin(phase));
          for(let k=0;k<4;k++)put(clouds,x+4*k,-7+Math.sin(phase*22+k)*3,k*2,8,5,9,'#effaff');
        }
      }
      if((base+j)%22===0){
        const side=(base+j)%44?1:-1;
        const y=16+Math.cos(d)*5;
        put(clouds,side*26,y,0,5,6.3,5,palette[4]);
        put(clouds,side*26,y,0,5.15,3,5.15,'#fff1c9');
        box(side*26,y-7,0,2,1.6,2,'#8e4329');
      }
      if(d>=s.d-2 && Math.abs(wrap(d+len/2,len)-len/2)<unit*.45){
        for(let k=0;k<16;k++){
          box(k-7.5,.08,0,1,.06,1,k%2?'#fffaff':'#122444');
          box(k-7.5,7,0,1,1.2,.68,k%2?'#122444':'#fffaff');
        }
        for(const side of [-1,1])box(side*7.8,3.5,0,.42,7,.42,palette[4]);
      }
    }
    for(const pad of s.pads){
      if(wrap(pad.d-s.d+2,len)>202)continue;
      place(point(s,pad.d),pad.x);
      if(pad.jump && pad.d-wrap(s.d,len)>-1){
        box(0,.39,3,5.6,.21,6,'#ff9f12',.14);
        put(rings,0,4.5,-8,.49,.49,.9,'#ffd812');
      }else if(pad.gate){
        for(const side of [-1,1])box(side*4.3,1.7,0,.57,3.4,.61,'#ff285d');
        box(0,3.45,0,9,.28,.54,'#ff285d');
      }
      for(let i=0;i<3;i++)for(const side of [-1,1]){
        box(side*1.1,pad.jump ? .98-i*.21 : .1,i*1.5,2.45,.09,.56,pad.jump?'#fff4ae':'#36ffe2',0,0);
      }
    }
  }
  // Satu tekstur untuk semua instrumen agar ikut terekam di battle.
  const board=document.createElement('canvas'),ctx=board.getContext('2d');
  const texture=new T.CanvasTexture(board);texture.colorSpace=T.SRGBColorSpace;
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  const overlay=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:texture,transparent:true,depthTest:false}));
  plane.position.z=-1;overlay.add(plane);renderer.autoClear=false;
  let width,height,last=0,slow=0,ratio=Math.min(Supis.bot?1:1.75,devicePixelRatio);
  function instruments(){
    const c=ctx,w=width,h=height;
    c.clearRect(0,0,w,h);
    const mini=Math.min(104,w*.28,h*.28),q=mini/2+9;
    function dot(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    }
    dot(q,q,mini/2,'rgba(5,18,54,.76)');
    const scale=mini*2.08/s.def.length;
    const mx=n=>q+n.x*scale,mz=n=>q+n.z*scale;
    c.beginPath();
    for(const n of s.nodes)c.lineTo(mx(n),mz(n));
    c.closePath();c.lineWidth=3;c.strokeStyle='#bbdafe';c.stroke();
    for(const r of pair?[other]:s.rivals){
      const n=point(s,r.d);dot(mx(n),mz(n),pair?4:2.6,rivalColors[r.i]);
    }
    const here=point(s,s.d);dot(mx(here),mz(here),4,'#ffff54');
    if(w>205){
      const size=clamp(w*.032,12,17);
      c.font='bold '+size+'px system-ui';c.textAlign='right';
      const x=w-10;
      c.fillStyle='rgba(5,18,54,.8)';c.beginPath();
      c.roundRect(x-119,10,119,record||pair?82:61,12);c.fill();
      c.fillStyle=s.time>105?'#ff947a':'white';c.fillText(timeText(s.time),x-10,31);
      c.fillStyle='#8afaff';c.fillText(Math.round(s.v*3.6)+' km/j',x-10,55);
      if(record){c.font='bold 12px system-ui';c.fillText('Rekor '+timeText(record.time),x-10,80);}
      if(pair){
        const gap=Math.round(s.d-other.d);
        c.font='bold 12px system-ui';c.fillStyle=gap<0?'#ff9ba8':'#fff462';
        c.fillText(gap===0?'Sejajar':(gap>0?'Unggul ':'Tertinggal ')+Math.abs(gap)+' m',x-10,80);
      }
      const bar=Math.min(216,w*.61),left=(w-bar)/2;
      c.fillStyle='rgba(5,18,54,.8)';c.beginPath();c.roundRect(left,h-44,bar,34,12);c.fill();
      c.fillStyle=s.turbo?'#fff462':'#34f8ff';c.textAlign='center';
      c.font='bold 12px system-ui';
      c.fillText(s.impact?'Jaga jarak!':s.turbo?'TURBO':s.drifting?'DRIFT':s.time<5?'Tahan saat menikung':'DRIFT '+Math.floor(s.charge*100)+'%',w/2,h-27);
      c.fillRect(left+10,h-22,(bar-20)*(s.turbo?Math.min(1,s.turbo/2.25):s.charge),4);
    }
    texture.needsUpdate=true;
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight,now=performance.now();
    if(!s||!w||!h)return;
    if(shell.state!=='playing'&&now-last<350&&width===w&&height===h)return;
    if(shell.state==='playing'&&now-last>42&&ratio>.65&&++slow>16){
      ratio*=.8;slow=0;width=0;
    }
    last=now;
    if(width!==w||height!==h){
      width=w;height=h;
      renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      texture.dispose();board.width=w*1.5;board.height=h*1.5;ctx.setTransform(board.width/w,0,0,board.height/h,0,0);
      camera.aspect=w/h;
    }
    pools.forEach(m=>m.count=0);
    track();car(s,true);
    for(const r of pair?[other]:s.rivals)if(r.d>s.d-6 && r.d<s.d+200)car(r);
    if(record){
      const f=s.time*5,i=Math.floor(f),a=record.trace[i],b=record.trace[i+1];
      if(a&&b && a[0]/10>s.d-5 && a[0]/10<s.d+200){
        const v=k=>a[k]+(b[k]-a[k])*(f-i);
        car({d:v(0)/10,x:v(1)/100,air:v(2)/100},false,true);
      }
    }
    pools.forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;});
    const n=point(s,s.d),look=point(s,s.d+13);
    // Dekat garis start dan ketika berdampingan, beri ruang bagi kedua mobil di HP.
    const near=pair&&w<h?clamp((12-Math.abs(other.d-s.d))/9,0,1):0;
    const x=s.x*.85+(pair?(other.x-s.x)*.42*near:0);
    const dist=w<h?12+near*3:12.6;
    camera.position.set(n.x+Math.cos(n.yaw)*x+Math.sin(n.yaw)*dist,
      n.y+5.65+n.bank*x+Math.sin(Math.PI*s.air/1.12)*2.4,n.z-Math.sin(n.yaw)*x+Math.cos(n.yaw)*dist);
    camera.lookAt(look.x+Math.cos(look.yaw)*x*.68,n.y-.52+(look.y-n.y)*.4,look.z-Math.sin(look.yaw)*x*.68);
    if(!still)camera.rotateZ(n.bank*.48);
    camera.fov=(w<h?71:56)+(still?0:Math.max(0,s.v-34)*.66);camera.updateProjectionMatrix();
    instruments();renderer.clear();renderer.render(scene,camera);renderer.render(overlay,flat);
  }
  shell.loop(update,draw);
  shell.bot((dt,ai)=>{control=driver(s,ai.skill);});
  shell.ready();
})();
