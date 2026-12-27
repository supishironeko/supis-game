(function () {
  'use strict';

  const ID = 'kereta-kota';
  const districts = ['Teluk', 'Bukit', 'Danau', 'Kota', 'Pulau'];
  const names = ['Cemara','Tiram','Kapur','Seroja','Kirana','Sagu','Teratai','Zamrud','Kencana','Raya'];
  const campaign = Array.from({length:50}, (_,i) => {
    const level=i+1,chapter=Math.floor(i/10),boss=level%10===0;
    return {level,chapter,boss,name:districts[chapter]+' '+names[i%10]+(boss?' · Jam sibuk':''),
      goal:(level<5?'Ketuk petak kuning untuk memutar rel.':level<8?'Ketuk wesel untuk mengubah cabang.':'Ketuk kereta untuk menunda keberangkatan. ')+
        (boss?'Antar semua kereta tanpa tabrakan.':' Cocokkan warna kereta dan stasiun.')};
  });
  // Titik belok x,y. Persilangan selalu berupa dua jalur lurus sebidang.
  const routes = [
    ['04 24 21 51'], ['01 11 14 34 32 52'], ['05 15 11 41 43 23 25'], ['00 30 32 12 14 54'],
    ['00 20 22 52','05 35 33 53'], ['02 12 10 40 42 52','03 23 25 55'],
    ['00 10 12 32 30 50','05 15 13 43 45 55'],
    ['02 52','20 25'], ['01 41 44 54','20 25'],
    ['02 52','20 25','40 45'],
    ['02 12 14 54','30 35'], ['01 31 34 54','20 25'],
    ['03 13 11 51','20 24 44 45'], ['02 52','10 14 34 35'],
    ['04 44 41 51','20 25','03 33 30'],
    ['01 51','04 54','20 25'], ['02 52','10 15','40 45'],
    ['01 51','04 54','20 22 32 35'], ['03 53','10 15','40 42 32 35'],
    ['01 51','04 54','10 15','40 45'],
    ['02 52','04 54','10 15','30 35'], ['01 51','03 53','20 25','40 45'],
    ['01 51','04 54','10 12 22 25','40 45'], ['02 52','04 54','10 15','40 43 33 35'],
    ['01 51','04 54','10 12 22 25','40 43 33 35'], ['02 52','05 15 11 31 30','40 45'],
    ['01 21 23 53','04 54','10 15','40 45'], ['03 53','10 15','40 42 32 35','01 21 20 30 31 51'],
    ['01 51','04 54','10 12 32 35','40 45'], ['02 52','04 54','00 10 15','50 40 45']
  ];
  const delta=[-6,1,6,-1];
  const bit=(a,b)=>1<<delta.indexOf(b-a);
  const loc=(n)=>[n%6,Math.floor(n/6)];
  function next(n,d) {
    if(d<0 || (d===1 && n%6===5) || (d===3 && n%6===0))return -1;
    return n+delta[d];
  }
  function layout(def) {
    const {level,chapter,boss}=def;
    const pattern=chapter===0?level-1:boss?[9,16,18,19,23][chapter]:
      chapter===1?8+(level*3)%7:chapter===2?10+(level*7)%9:
      chapter===3?14+(level*7)%9:[24,22,25,23,26,28,21,27,29,20][level%10];
    return routes[pattern].map((description,k)=>{
      const path=[];
      for(const xy of description.split(' ')){
        let [x,y]=xy.split('').map(Number);
        if(chapter>0){
          if(level%2)x=5-x;
          if(level%3===0)y=5-y;
          if(level%4<2)[x,y]=[y,x];
        }
        const n=x+6*y;
        if(path.length){
          const distance=n-path.at(-1);
          const inc=Math.sign(distance)*(Math.abs(distance)>5?6:1);
          for(let a=path.at(-1)+inc;a!==n;a+=inc)path.push(a);
        }
        path.push(n);
      }
      if(chapter>0&&(k+level)%3===0)path.reverse();
      return path;
    });
  }
  function board(level) {
    const def=campaign[level-1], cells=Array(36).fill(null),starts=[],ends=[];
    for(const [k,path] of layout(def).entries()){
      starts.push(path[0]);ends.push(path.at(-1));
      path.forEach((n,j)=>{
        const back=j?bit(n,path[j-1]):0,front=j+1<path.length?bit(n,path[j+1]):0;
        if(cells[n]){
          cells[n]={kind:'cross',masks:[15],state:0};
        }else{
          const kind=!back?'start':!front?'end':'rail';
          cells[n]={kind,k,masks:[back|front],state:0,back,front};
        }
      });
    }
    const candidates=[];
    cells.forEach((c,n)=>{if(c?.kind==='rail')candidates.push(n);});
    candidates.sort((a,b)=>Math.sin(17*a+level*81)-Math.sin(17*b+level*81));
    const count=Math.min(candidates.length,level<5?level:3+def.chapter+(level%3)+(def.boss?2:0));
    const switches=level<5?0:1+Math.floor(def.chapter/2);
    for(let j=0;j<count;j++){
      const n=candidates[j],c=cells[n],mask=c.masks[0];
      if(j<switches){
        c.kind='switch';
        const branches=[1,2,4,8].filter(b=>!(b&mask));
        c.masks=[mask,c.back|branches[(n+level)%2]];
      }else{
        c.masks=mask===5||mask===10?[5,10]:[3,6,12,9];
      }
      const size=c.masks.length;
      c.state=(c.masks.indexOf(mask)+size-1-(level>2?(j+level)%(size-1):0))%size;
    }
    const signal=cells.some(c=>c?.kind==='cross');
    if(signal){
      for(const n of starts)cells[n].delays=Math.max(3,starts.length);
      // Bentuk konflik jadwal pada perlintasan. Pemain bebas menunda salah satu jalur.
      if(def.boss || level%3!==0){
        const paths=layout(def);
        for(let k=1;k<paths.length;k++){
          const p=paths[k],q=paths[0],cross=p.find(n=>q.includes(n));
          if(cross===undefined)continue;
          const diff=q.indexOf(cross)-p.indexOf(cross);
          if(Math.abs(diff)>=cells[starts[k]].delays)continue;
          cells[starts[k]].state=Math.max(0,diff);
          cells[starts[0]].state=Math.max(0,-diff);
          break;
        }
      }
    }
    return {def,cells,starts,ends,signal};
  }
  const choices=c=>c?.delays||c?.masks.length||1;
  const rotate=(c,d=1)=>{c.state=(c.state+d)%choices(c);};
  const mask=c=>c?.masks[c.delays?0:c.state]||0;
  function trace(city,k) {
    const path=[city.starts[k]];
    let out=mask(city.cells[path[0]]);
    while(path.length<=36){
      const n=next(path.at(-1),Math.log2(out));
      const tile=city.cells[n],incoming=bit(n,path.at(-1));
      if(!tile || !(mask(tile)&incoming) || tile.kind==='start' || path.includes(n)){
        return {path,error:'Rel terputus',at:tile?n:path.at(-1)};
      }
      path.push(n);
      if(tile.kind==='end')return {path,error:tile.k===k?'':'Salah stasiun',at:n};
      out=tile.kind==='cross'?((incoming<<2|incoming>>2)&15):mask(tile)^incoming;
    }
    return {path,error:'Rel berputar',at:path.at(-1)};
  }
  // Satu detak per petak. Kereta lenyap dari rel setelah masuk stasiun.
  function schedule(city,traces=city.starts.map((_,k)=>trace(city,k))) {
    const trips=traces.map((tr,k)=>({...tr,delay:city.cells[city.starts[k]].state}));
    let duration=0,error='',at=-1,stop=Infinity;
    const occupancy=new Map();
    for(const tr of trips){
      const end=tr.path.length-1+tr.delay;
      duration=Math.max(duration,end);
      if(tr.error&&end+.45<stop){stop=end+.45;error=tr.error;at=tr.at;}
      for(let j=0;j<tr.path.length;j++){
        const n=tr.path[j],t=tr.delay+j,key=t*36+n;
        if(occupancy.has(key)&&t<stop){stop=t;error='Tabrakan';at=n;}
        if(j&&occupancy.get(key-36)===tr.path[j-1]&&t-.5<stop){
          stop=t-.5;error='Tabrakan';at=n;
        }
        occupancy.set(key,tr.path[j+1]);
      }
    }
    return {trips,error,at,duration:error?stop:duration};
  }
  // Cabangkan hanya pilihan yang dilewati kereta. Putaran dihitung searah jarum jam.
  function solve(city) {
    const moves=[],seen=new Set();
    let best=null;
    function search(k,n,incoming){
      if(best&&moves.length>=best.length)return;
      if(k===city.starts.length){
        if(!schedule(city).error)best=moves.slice();
        return;
      }
      const c=city.cells[n],key=k*36+n;
      if(!c||seen.has(key))return;
      if(c.kind==='end'){
        if(c.k===k && mask(c)===incoming)search(k+1,city.starts[k+1],0);
        return;
      }
      if(c.kind==='start'&&incoming)return;
      seen.add(key);
      const count=choices(c),base=moves.length;
      for(let j=0;j<count;j++){
        if(!incoming || (mask(c)&incoming)){
          const out=c.kind==='cross'?((incoming<<2|incoming>>2)&15):mask(c)^incoming;
          const d=Math.log2(out),to=next(n,d);
          if(to>=0)search(k,to,1<<((d+2)%4));
        }
        rotate(c);moves.push(n);
      }
      moves.length=base;
      seen.delete(key);
    }
    search(0,city.starts[0],0);
    return best;
  }
  function start(level){
    const city=board(level);
    return {city,par:solve(city).length,moves:0,mistakes:0,phase:'edit',time:0,score:0,stars:0,arrivals:0};
  }
  function tap(g,n){
    const c=g.city.cells[n];
    if(g.phase!=='edit'||choices(c)===1)return false;
    rotate(c);g.moves++;return true;
  }
  function dispatch(g){
    if(g.phase!=='edit')return;
    g.plan=schedule(g.city);g.phase='run';g.time=0;g.arrivals=0;g.score=0;
  }
  const rating=(moves,par)=>moves<=par?3:moves<=par+3?2:1;
  function step(g,dt){
    if(g.phase==='run'){
      g.time=Math.min(g.time+dt*2.65,g.plan.duration);
      g.arrivals=g.plan.trips.filter(t=>!t.error&&g.time>=t.delay+t.path.length-1).length;
      g.score=g.arrivals*110;
      if(g.time>=g.plan.duration){
        if(g.plan.error){g.mistakes++;g.moves+=2;g.phase='fault';}
        else {
          g.stars=rating(g.moves,g.par);
          g.score+=g.stars*75+g.par*30+(g.city.def.boss?180:0);
          g.phase='party';
        }
        g.wait=1.25;
      }
    }else if(g.phase==='party'||g.phase==='fault'){
      if((g.wait-=dt)<=0){
        g.phase=g.stars||g.mistakes>=3?'end':'edit';
        if(g.phase==='edit'){g.arrivals=g.score=g.time=0;}
      }
    }
  }
  if(typeof window==='undefined'){
    module.exports={campaign,layout,board,choices,mask,trace,schedule,solve,start,tap,dispatch,step,rating};
    return;
  }
  const S=window.Supis;
  const reduced=S.reducedMotion;
  const W=608,H=808,L=96,X=16,Y=102;
  const colors=['#ff3947','#2284fb','#a74ad8','#f58514'];
  const shades=['#9e1d47','#18418f','#58256d','#b94712'];
  const themes=[
    ['#59d7ed','#fff6cd','#87d574','#60b774','#258f65','#e25e45','#3e9db0'],
    ['#ff9566','#ffeba4','#e4bf53','#c8a449','#658a4b','#dd4d34','#398d91'],
    ['#4664b6','#fbb2be','#7ec6b4','#53ae9d','#276271','#6451ac','#29788d'],
    ['#181948','#f8879b','#387d89','#286778','#184358','#ca4068','#215580'],
    ['#391650','#ec8fe4','#397b98','#2c557f','#173956','#824bc6','#252c71']
  ];
  let g,skin,clock=0,focus=-1,guide=-1,flash=-1,glint=0,tip='',nextBot=0,botErrors=0;
  const shell=S.mount({id:ID,campaign,pausable:true,
    hud:[{id:'score',label:'Skor',value:0},{id:'steps',label:'Langkah',value:0},{id:'life',label:'Peluang',value:3}],
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level)});
  const view=S.canvas(shell.stage,W,H,'Kereta Kota, putar petak kuning lalu tekan Jalan');
  const {canvas,ctx:c}=view;
  const miniature=()=>S.bot && canvas.clientWidth<280;
  let small=false;
  const bg=document.createElement('canvas');bg.width=W*1.5;bg.height=H*1.5;
  const b=bg.getContext('2d');b.scale(1.5,1.5);
  const center=n=>[X+(n%6+.5)*L,Y+(Math.floor(n/6)+.5)*L];
  function rect(ctx,x,y,w,h,r,fill,stroke='',width=1){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function dot(ctx,x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function poly(ctx,color,...p){
    ctx.beginPath();ctx.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);
    ctx.fillStyle=color;ctx.closePath();ctx.fill();
  }
  function line(ctx,color,width,...p){
    ctx.beginPath();ctx.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function label(ctx,text,x,y,size,color='#fff',align='center'){
    ctx.textAlign=align;ctx.textBaseline='middle';
    ctx.font='900 '+size+'px system-ui,sans-serif';ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  function halo(ctx,x,y,r,color){
    const grad=ctx.createRadialGradient(x,y,1,x,y,r);
    grad.addColorStop(0,color+'aa');grad.addColorStop(1,color+'00');dot(ctx,x,y,r,grad);
  }
  function tree(x,y,r,p,night){
    dot(b,x+4,y+5,r*.83,'#15355242');
    rect(b,x-r*.18,y-r*.45,r*.36,r*.95,2,'#7a4c32');
    dot(b,x,y-r*.68,r,p[4]);dot(b,x-2,y-r*.94,r*.89,night?'#2da093':'#44b66d');
    dot(b,x-r*.3,y-r*1.2,r*.58,night?'#79d6ad':'#b3e855');
    if(r>15)dot(b,x+r*.3,y-r*.54,2.6,'#ffdb6d');
  }
  function house(x,y,h,p,night,roof){
    rect(b,x-24,y-19,63,47,6,'#14324a42');
    rect(b,x-27,y-h,54,h+17,3,night?'#426181':'#fff2c9');
    rect(b,x+13,y-h,14,h+17,2,night?'#324263':'#d4b08d');
    rect(b,x-12,y-2,13,19,3,'#673849');
    for(let j=0;j<Math.floor((h+6)/17);j++)for(let k=0;k<3;k++){
      rect(b,x-21+k*14,y-h+6+j*16,9,10,2,night?'#ffdc72':'#367f9a');
      rect(b,x-21+k*14,y-h+6+j*16,9,3,1,night?'#fff8ae':'#7ddae0');
    }
    if(h>35){
      rect(b,x-29,y-h-10,58,16,4,p[4]);rect(b,x-29,y-h-16,58,17,4,roof);
      rect(b,x-20,y-h-13,17,10,2,'#fcf5d5');rect(b,x+7,y-h-27,6,18,2,'#355371');
      dot(b,x+10,y-h-27,3,'#ff4959');
    }else{
      rect(b,x-31,y-h-3,62,10,3,'#602d40');
      poly(b,roof,x-31,y-h+2,x-18,y-h-17,x+16,y-h-17,x+31,y-h+2);
      line(b,'#ffdaa0',4,x-17,y-h-17,x+14,y-h-17);
      rect(b,x+8,y-h-23,9,10,1,'#75474e');
    }
  }
  function background(){
    const {level,chapter,boss,name}=g.city.def,p=themes[chapter],night=chapter>=3||boss;
    b.fillStyle='#112941';b.fillRect(0,0,W,H);
    const sky=b.createLinearGradient(0,0,0,105);
    sky.addColorStop(0,night?'#102252':p[0]);sky.addColorStop(1,p[1]);
    b.fillStyle=sky;b.fillRect(0,0,W,108);
    halo(b,428,43,68,'#ffff8a');dot(b,428,43,27,'#fff3ae');
    if(night){
      dot(b,437,34,22,'#44346b');
      for(let j=0;j<39;j++)dot(b,j*127%W,j*93%61,1+j%2,'#fff7b5');
    }else for(const x of [63,240,502]){
      for(let j=0;j<4;j++)dot(b,x+j*17,20+Math.sin(j*2)*6,11+j,'#ffffffe0');
    }
    for(let j=0;j<11;j++){
      const x=j*72-42,h=20+Math.sin(j*138+level)*18;
      poly(b,p[6],x-64,84,x,h,x+84,84);
      poly(b,'#ffffff65',x,h,x+84,84,x+32,84);
    }
    for(let i=0;i<25;i++){
      const x=i*26,y=75-(i*i*11+level*13)%42;
      rect(b,x,y,24,80-y,2,night?'#172644':p[4]);
      for(let j=0;j<3;j++)for(let k=0;k<2;k++)
        rect(b,x+4+k*10,y+j*10+4,5,5,1,night?'#ffe499':'#b8ecbe');
    }
    rect(b,0,76,W,27,0,'#415468');rect(b,0,78,W,3,0,'#98a8a7');
    for(let i=0;i<22;i++)rect(b,i*31,88,14,2,0,'#ffefba');
    rect(b,0,Y,W,583,0,p[4]);rect(b,X,Y,576,576,0,p[2]);
    for(let n=0;n<36;n++){
      const [x,y]=center(n),tile=g.city.cells[n],v=n*127+level*43;
      rect(b,x-48,y-48,L,L,0,(n+Math.floor(n/6))%2?p[2]:p[3]);
      for(let j=0;j<7;j++)dot(b,x-41+(v+13*j)%81,y-40+(v+37*j)%81,1.7,'#eee99d6b');
      if(tile)continue;
      if(v%9===1){
        rect(b,x-41,y-31,82,69,27,'#cee58d');
        rect(b,x-38,y-29,76,64,25,night?'#2458a7':'#32bade');
        for(let j=0;j<3;j++)rect(b,x-26+j*15,y-8+j*13,21,4,2,'#b4ffff');
        tree(x+23,y-14,13,p,night);
      }else if(v%5<3){
        house(x-4,y+13,v%3===1?38:24,p,night,[p[5],'#337cb5','#e44753','#ef9937'][v%4]);
        tree(x+27,y+30,14,p,night);
      }else{
        tree(x-14,y+12,23,p,night);tree(x+21,y+26,17,p,night);
        if(v%3)tree(x+14,y-15,14,p,night);
        for(let j=0;j<4;j++)dot(b,x-30+9*j,y+31+Math.sin(j*2)*6,3,j%2?'#fff496':'#ff8381');
      }
      if(v%4===0){
        line(b,'#233c45',4,x-34,y+31,x-34,y+4,x-26,y+4);
        if(night)halo(b,x-26,y+8,25,'#ffcb32');
        dot(b,x-26,y+8,5,'#fff396');
      }
    }
    rect(b,0,681,W,127,0,'#102a42');
    line(b,'#7fc8bc',3,0,681,W,681);
    if(small){
      rect(b,13,9,296,58,16,'#092c45ed');
      label(b,'Kota '+level,161,38,42,'#fff6db');
      return;
    }
    rect(b,13,13,Math.min(359,32+(boss?12:name.length)*17),52,16,'#092c45ed');
    label(b,boss?'Jam sibuk '+level:name,28,39,25,'#fff6db','left');
    rect(b,476,13,119,52,16,'#0a2744ed');
    label(b,'3★  '+g.par,535,39,26,'#ffd94d');
  }
  function cars(){
    for(let i=0;i<3;i++){
      const dir=i===1?-1:1,x=(clock*(38+10*i)+217*i)%674-35;
      c.save();c.translate(dir===1?x:W-x,i===1?94:85);c.scale(dir,1);
      rect(c,-14,-6,28,12,4,['#f46c43','#fabe2e','#43d2e9'][i]);
      rect(c,-8,-6,13,10,3,'#253d50');rect(c,10,-5,3,8,1,'#fffbab');c.restore();
    }
  }
  const vectors=[[0,-1],[1,0],[0,1],[-1,0]];
  function segment(a,d,t){
    const u=vectors[a]||[0,0],v=vectors[d]||[0,0];
    const x=48*((1-t)*(1-t)*u[0]+t*t*v[0]);
    const y=48*((1-t)*(1-t)*u[1]+t*t*v[1]);
    return [x,y,Math.atan2(t*v[1]-(1-t)*u[1],t*v[0]-(1-t)*u[0])];
  }
  function rail(ctx,m,faint=false){
    const dirs=[0,1,2,3].filter(d=>m&(1<<d));
    const [a,d]=dirs,u=vectors[a],v=vectors[d]||[0,0];
    const ties=d===undefined?4:8;
    ctx.save();ctx.lineCap='butt';
    if(faint)ctx.globalAlpha=.47;
    function curve(width,color){
      ctx.beginPath();ctx.moveTo(u[0]*48,u[1]*48);ctx.quadraticCurveTo(0,0,v[0]*48,v[1]*48);
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    curve(44,skin.night?'#4cf5f2':'#674b36');
    curve(38,skin.palace?'#b93544':'#ab7956');
    for(let i=0;i<ties;i++){
      const [x,y,angle]=segment(a,d,(i+.5)/ties);
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      rect(ctx,-3,-19,7,38,1,'#694934');rect(ctx,-3,-19,2,38,1,'#deb373');ctx.restore();
    }
    curve(29,'#202b40');curve(24,skin.night?'#9effff':'#f1e7cf');
    curve(16,'#273049');curve(11,'#77553e');
    ctx.restore();
  }
  function badge(ctx,k,x,y){
    if(small){
      dot(ctx,x,y,28,'#fff5cf');dot(ctx,x,y,25,shades[k]);
      label(ctx,String(k+1),x,y,41);
      return;
    }
    dot(ctx,x,y+2,20,'#17304a');dot(ctx,x,y,19,'#fff5cf');dot(ctx,x,y,16,shades[k]);
    label(ctx,String(k+1),x,y-1,23);
  }
  function station(ctx,k){
    rect(ctx,-37,-21,74,56,8,'#16243860');
    rect(ctx,-33,-20,66,50,5,'#fff4ca');
    rect(ctx,-28,-2,56,31,2,'#13384a');
    for(let j=0;j<5;j++)rect(ctx,-28+j*14,2,3,26,0,'#b1ddd5');
    rect(ctx,-38,-33,76,30,6,shades[k]);
    rect(ctx,-38,-37,76,27,5,colors[k]);
    for(let x=-32;x<34;x+=12)rect(ctx,x,-35,4,22,2,'#ffffff65');
    rect(ctx,-34,25,68,6,3,colors[k]);badge(ctx,k,0,-19);
  }
  function tracks(){
    for(let n=0;n<36;n++){
      const tile=g.city.cells[n];
      if(!tile)continue;
      const [x,y]=center(n);
      b.save();b.translate(x,y);
      if(tile.masks.length>1){
        rect(b,-44,-41,88,88,14,'#804330');
        rect(b,-44,-45,88,87,14,'#ffba38','#fff99f',4);
        for(const i of [-33,33])for(const j of [-34,31])dot(b,i,j,3,'#aa672e');
      }
      if(tile.kind==='switch')rail(b,tile.masks[1-tile.state],true);
      if(tile.kind==='cross'){
        rail(b,5);rail(b,10);
        for(const i of [-30,30])for(const j of [-30,30]){
          dot(b,i,j,7,'#20304b');dot(b,i,j,4,'#fff193');
        }
      }else rail(b,mask(tile));
      if(tile.kind==='switch'){
        dot(b,0,0,14,'#233148');dot(b,0,0,9,'#ff6438');
        const arm=vectors[Math.log2(mask(tile)^tile.back)];
        line(b,'#fffbc7',5,0,0,arm[0]*22,arm[1]*22);
      }
      if(tile.kind==='end')station(b,tile.k);
      if(tile.kind==='start'){
        rect(b,-44,-44,88,88,16,'#10354866','#faffdd',3);
      }
      b.restore();
    }
  }
  function position(tr,k){
    const t=Math.max(0,Math.min(k,tr.path.length-1)),j=Math.round(t),n=tr.path[j];
    const [x,y]=center(n);
    const a=delta.indexOf(tr.path[j-1]-n),d=delta.indexOf(tr.path[j+1]-n);
    if(j===0||j===tr.path.length-1){
      const dir=d<0?(a+2)%4:d,v=vectors[dir];
      return [x+(t-j)*L*v[0],y+(t-j)*L*v[1],Math.atan2(v[1],v[0])];
    }
    const [dx,dy,angle]=segment(a,d,t-j+.5);
    return [x+dx,y+dy,angle];
  }
  function trains(){
    g.city.starts.forEach((n,k)=>{
      const tr=g.phase==='edit'?null:g.plan?.trips[k];
      const elapsed=tr?g.time-tr.delay:0;
      if(tr&&!tr.error&&elapsed>=tr.path.length-1){
        const [x,y]=center(g.city.ends[k]);
        dot(c,x+23,y+21,18,'#154233');line(c,'#87ff97',6,x+14,y+20,x+21,y+28,x+32,y+14);
        return;
      }
      const [sx,sy]=center(n),tile=g.city.cells[n];
      const [x,y,angle]=tr&&elapsed>0?position(tr,elapsed):[sx,sy,Math.log2(mask(tile))*Math.PI/2-Math.PI/2];
      c.save();c.translate(x,y);c.rotate(angle);
      if(!reduced&&elapsed>0){
        for(let i=0;i<4;i++)dot(c,-40-(i+clock*6)%4*6,Math.sin(i*1.5)*6,2+i*.65,'#fff4bfaa');
      }
      skin.engine(c,skin,colors[k],clock);c.restore();
      badge(c,k,x-25,y-24);
      if(g.city.signal&&elapsed<=0){
        const waiting=tr?elapsed<0:tile.state>0;
        if(small){dot(c,sx+25,sy+25,10,waiting?'#ff6748':'#7afa75');return;}
        rect(c,sx+4,sy+13,42,34,11,'#13273c','#f6eac0',2);
        dot(c,sx+15,sy+29,6,waiting?'#ff6748':'#7afa75');
        label(c,Math.max(0,tile.state-Math.floor(g.time)),sx+32,sy+30,22);
      }
    });
  }
  function footer(){
    const editing=g.phase==='edit';
    if(small){
      const status=editing?'Atur rel':g.phase==='fault'?g.plan.error:g.stars?'Semua tiba!':g.arrivals+' / '+g.city.starts.length+' tiba';
      label(c,status,304,744,43,'#ffdc63');
      return;
    }
    let text=tip||(!g.city.signal?'Ketuk rel kuning untuk memutar':'Ketuk kereta untuk atur jeda');
    if(!editing)text=g.phase==='fault'?g.plan.error+'!  +2 langkah':g.phase==='party'||g.stars?'Semua kereta tiba!':'Dalam perjalanan';
    label(c,text,304,701,23,g.phase==='fault'?'#ffad87':'#e8f8ff');
    if(editing){
      rect(c,14,723,193,79,18,'#091e31');rect(c,14,717,193,82,18,'#235877','#5a9abc',3);
      label(c,'Petunjuk +2',110,757,24);
      rect(c,220,723,374,79,18,'#ae5712');rect(c,220,717,374,82,18,'#ffcb3c','#fff495',3);
      poly(c,'#143446',314,739,314,775,342,757);label(c,'JALAN',423,757,33,'#102d41');
    }else{
      rect(c,14,721,580,76,18,'#0a1b30');
      if(g.phase==='fault')label(c,'Periksa petak merah',304,758,29,'#ffad87');
      else label(c,g.stars?'★'.repeat(g.stars):g.arrivals+' / '+g.city.starts.length+' tiba',304,758,33,'#ffde5b');
    }
  }
  function render(){
    if(!g)return;
    if(small!==Boolean(miniature()))refresh();
    c.drawImage(bg,0,0,W,H);
    cars();
    if(g.phase==='edit'){
      for(const n of [focus,guide,glint>0?flash:-1]){
        if(n<0)continue;
        const [x,y]=center(n),r=n===guide?43+Math.sin(clock*6)*3:44;
        rect(c,x-r,y-r,r*2,r*2,15,'#ffffff14',n===guide?'#ffffff':'#15365a',6);
        if(n===guide){
          poly(c,'#15365a',x-16,y-50,x+16,y-50,x,y-27);
          poly(c,'#fff',x-12,y-49,x+12,y-49,x,y-32);
        }
      }
    }
    trains();
    if(g.phase==='fault'){
      const [x,y]=center(g.plan.at);
      rect(c,x-45,y-45,90,90,14,'#fa2d4366','#ff334a',7);
      dot(c,x,y,25,'#9f1730');label(c,'!',x,y,38);
    }
    if(!reduced&&g.phase==='party'){
      for(let j=0;j<58;j++){
        const t=1.25-g.wait,x=(j*217)%W,y=672-t*(830+j%7*72)+620*t*t;
        rect(c,x,y,9,15,2,['#ffe953','#55ffec','#f7558b'][j%3]);
      }
    }
    footer();
  }
  function hud(){
    shell.setHud('score',g.score);shell.setHud('steps',g.moves);shell.setHud('life',3-g.mistakes);
  }
  function refresh(){
    small=Boolean(miniature());skin=S.skins.data(ID);background();tracks();
  }
  function reset(level){
    g=start(level);clock=glint=nextBot=botErrors=0;
    nextBot=.82;
    focus=flash=-1;guide=level===1?solve(g.city)[0]:-1;tip='';
    refresh();hud();
  }
  document.addEventListener('supis:skin',refresh);
  function click(n){
    if(!tap(g,n))return;
    guide=-1;flash=n;glint=.18;
    const tile=g.city.cells[n];
    tip=tile.delays?'Jeda '+tile.state+' detak':tile.kind==='switch'?'Cabang diganti':'';
    if(g.city.def.level<5&&!schedule(g.city).error)tip='Rel tersambung! Tekan Jalan';
    S.sound.play('click',1+tile.state*.12);
    background();tracks();hud();
  }
  function help(){
    if(g.phase!=='edit')return;
    const plan=solve(g.city);
    if(!plan.length){tip='Siap! Tekan Jalan';return;}
    guide=plan[0];g.moves+=2;tip='Ketuk petak bertanda panah';hud();S.sound.play('coin');
  }
  function go(){
    if(g.phase!=='edit')return;
    guide=focus=-1;tip='';dispatch(g);S.sound.play('orbit-shot');
  }
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing'||g.phase!=='edit')return;
    const {x,y}=view.toLogical(e);
    if(y>=715){if(x<213)help();else go();return;}
    if(x<X||x>=X+6*L||y<Y||y>=Y+6*L)return;
    focus=-1;click(Math.floor((x-X)/L)+6*Math.floor((y-Y)/L));
  };
  shell.onKey((code,info)=>{
    const dir=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(code);
    if(dir!==-1){
      if(focus===-1)focus=g.city.cells.findIndex(cell=>cell?.masks.length>1);
      else {
        const n=next(focus,dir);
        if(n>=0&&n<36)focus=n;
      }
    }else if(code==='Enter'){if(!info.repeat)go();}
    else if(code==='Space'){
      if(focus===-1)focus=g.city.cells.findIndex(cell=>cell?.masks.length>1);
      if(!info.repeat)click(focus);
    }else if(code==='KeyH'){if(!info.repeat)help();}
    else return false;
    return true;
  });
  function update(dt){
    if(!reduced)clock+=dt;
    glint=Math.max(0,glint-dt);
    const phase=g.phase,arrivals=g.arrivals;
    step(g,dt);
    if(g.arrivals>arrivals)S.sound.play('coin',1+g.arrivals*.14);
    if(g.phase!==phase){
      if(g.phase==='fault')S.sound.play('error');
      if(g.phase==='party')S.sound.play('streak');
      if(g.phase==='edit'){
        guide=g.plan.at;tip=g.plan.error==='Tabrakan'?'Ubah jeda di kereta':'Cek sambungan rel';
      }
      if(g.phase==='end'){
        shell.finish({result:g.stars?'win':'lose',stars:g.stars,score:g.score,
          title:g.stars?g.city.def.boss?'Jam sibuk teratasi!':'Semua tiba!':'Peluang habis',
          message:g.moves+' langkah · Terbaik '+g.par+' · '+g.score+' poin'});
      }
    }
    if(g.phase!==phase||g.arrivals!==arrivals)hud();
  }
  shell.loop(update,render);
  shell.bot((dt,ai)=>{
    if(g.phase!=='edit'||(nextBot-=dt)>0)return;
    nextBot=.34+(1-ai.skill)*1.8+ai.rand()*.45;
    const plan=solve(g.city);
    if(ai.level==='easy'&&!botErrors){help();botErrors++;return;}
    const threshold=g.city.def.level===1?0:ai.level==='easy'?.42:ai.level==='medium'?.14:.018;
    if(botErrors<2&&ai.rand()<threshold){
      botErrors++;
      const list=g.city.cells.map((cell,n)=>choices(cell)>1?n:-1).filter(n=>n>=0);
      click(list[Math.floor(ai.rand()*list.length)]);
      if(!plan.length||ai.level==='easy')go();
    }else if(plan.length)click(plan[0]);
    else go();
  });
  shell.ready();
})();
