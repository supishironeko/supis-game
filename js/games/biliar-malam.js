(function(){
  'use strict';
  const id='biliar-malam',W=720,H=360,R=13,margin=46;
  const holes=[[0,0],[W/2,0],[W,0],[0,H],[W/2,H],[W,H]];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const rooms=['Ruang Zamrud','Salon Senja','Teras Bulan','Kubah Ungu','Istana Malam'];
  const rivals=['Si Rubah','Si Badak','Si Kobra','Si Macan','Si Naga'];
  const campaign=Array.from({length:50},(_,i)=>{
    const chapter=Math.floor(i/10),level=i+1,j=level%10,boss=!j;
    const duel=boss?(chapter%2?8:9):j===4?8:j===8?9:0;
    const count=duel?(boss?5:3):Math.min(6,2+Math.floor(i/13)+(j===3||j===7?1:0));
    const limit=count+(boss?3:duel?5:j===5||j===9?1:3);
    const rival=rivals[chapter];
    return {level,chapter,boss,duel,count,limit,rival,
      name:rooms[chapter]+' · '+(boss?'Bos '+rival:j),
      goal:(duel===8?'Lawan '+rival+'. Habiskan bola polos lalu 8. Lawan memainkan bola belang.':
        duel===9?'Lawan '+rival+'. Sentuh nomor terkecil lebih dulu. Rebut bola 9.':
        'Masukkan '+count+' bola warna.')+' Batas '+limit+' pukulan.'};
  });
  function ball(n,x,y){return {n,x,y,vx:0,vy:0,out:false,angle:0};}
  // Satu rak bola 9. Kursi 0 selalu membuka, terlepas dari perangkat yang dipakai.
  function nineBall({seed,skill},net){
    const balls=[ball(0,180,180)],numbers=[2,3,4,5,6,7,8];
    let order=seed;
    for(const [row,count] of [1,2,3,2,1].entries())for(let i=0;i<count;i++){
      const n=row===0?1:row===2&&i===1?9:numbers.splice(order%numbers.length,1)[0];
      if(n!==1&&n!==9)order=Math.floor(order/(numbers.length+1));
      balls.push(ball(n,500+row*22.6,180+(i-(count-1)/2)*26.1));
    }
    return {def:{duel:9,chapter:4,rival:net.active?'Teman':'AI'},balls,duel:true,skill,seed,
      online:net.active,me:net.active&&!net.first?1:0,turn:0,phase:'aim',winner:null,
      shots:0,waiting:false,pending:null,inHand:false};
  }
  function rack(level){
    const def=campaign[level-1],balls=[ball(0,252+Math.sin(level)*65,180+Math.cos(level)*43)];
    const numbers=def.duel===8?(def.boss?[1,9,2,10,8]:[1,9,8]):
      def.duel===9?(def.boss?[1,2,3,4,9]:[1,2,9]):[1,3,2,5,6,7];
    const order=[[2,3,4,0,5,1],[5,0,1,3,2,4],[1,5,3,2,0,4],[4,2,0,5,1,3],[3,2,5,1,0,4]][level%5];
    for(let i=0;i<def.count;i++){
      const [x,y]=holes[order[i]],c=balls[0];
      const f=.15+.105*(1+Math.sin(level*5+i*13))+(def.chapter*.009);
      balls.push(ball(numbers[i],x+(c.x-x)*f,y+(c.y-y)*f));
    }
    return {def,balls,turn:0,used:0,score:0,phase:'aim',stars:null,combo:0,delay:0};
  }
  function targets(g){
    const left=g.balls.filter(b=>!b.out&&b.n);
    if(g.def.duel===9)return left.sort((a,b)=>a.n-b.n).slice(0,1);
    if(g.def.duel===8){
      const group=left.filter(b=>g.turn?b.n>8:b.n<8);
      return group.length?group:left.filter(b=>b.n===8);
    }
    return left;
  }
  // Kedudukan titik sentuh di belakang bola sasaran untuk tiap lubang.
  function options(g){
    const cue=g.balls[0],list=[];
    function clear(a,b,skip){
      const x=b.x-a.x,y=b.y-a.y;
      return !g.balls.some(p=>{
        if(!p.n||p.out||p===skip)return false;
        const t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y),0,1);
        return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)<2*R;
      });
    }
    for(const p of targets(g))for(const [x,y] of holes){
      const d=dist(p,{x,y}),ux=(x-p.x)/d,uy=(y-p.y)/d;
      const ghost={x:p.x-2*R*ux,y:p.y-2*R*uy};
      const l=dist(ghost,cue);
      const cos=((ghost.x-cue.x)*ux+(ghost.y-cue.y)*uy)/l;
      if(cos<.35||!clear(cue,ghost,p)||!clear(p,{x,y},p))continue;
      list.push({a:Math.atan2(ghost.y-cue.y,ghost.x-cue.x),p,
        power:clamp((Math.sqrt(420*(l+d/(cos*cos)+40))+45)/880,.32,1),
        cost:l+d*1.7+(1-cos)*530});
    }
    return list.sort((a,b)=>a.cost-b.cost);
  }
  function plan(g){
    const p=targets(g)[0],cue=g.balls[0];
    if(g.duel&&!g.shots)return {a:0,power:1,p};
    return options(g)[0]||{a:Math.atan2(p.y-cue.y,p.x-cue.x),power:.56,p};
  }
  function rivalShot(g,rand){
    const p=plan(g);
    const error=g.duel?{easy:.18,medium:.065,hard:.012}[g.skill]:g.def.boss?.021:.094;
    return {a:p.a+(rand()-.5)*error,power:p.power};
  }
  function strike(g,a,power,follow=0,side=0){
    if(g.phase!=='aim')return;
    g.valid=targets(g).map(b=>b.n);g.first=0;g.pots=[];g.phase='roll';g.follow=follow;g.side=side;
    if(g.duel){g.shots++;g.rail=false;g.inHand=false;}
    else if(!g.turn)g.used++;
    const c=g.balls[0],v=880*clamp(power,.1,1);
    c.vx=Math.cos(a)*v;c.vy=Math.sin(a)*v;
    // Pembulatan awal mencegah selisih fungsi trigonometri antarperamban.
    if(g.duel){c.vx=Math.round(c.vx*1e6)/1e6;c.vy=Math.round(c.vy*1e6)/1e6;}
  }
  function freeSpot(g,p){
    return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=R&&p.x<=W-R&&p.y>=R&&p.y<=H-R&&
      holes.every(([x,y])=>dist(p,{x,y})>=24)&&g.balls.every(b=>!b.n||b.out||dist(b,p)>=2*R);
  }
  function validShot(p){
    return p&&Number.isFinite(p.a)&&Math.abs(p.a)<=Math.PI&&Number.isFinite(p.power)&&
      p.power>=.1&&p.power<=1&&[-1,0,1].includes(p.follow)&&[-1,0,1].includes(p.side);
  }
  // Slot terakhir saja yang tersimpan. Penembak beruntun baru boleh memukul lagi
  // setelah pukulan sebelumnya diterima. Pukulan balik juga menandakan penerimaan.
  function receive(g,data){
    if(!g.online||!data||data.seed!==g.seed||data.seat!==1-g.me||g.winner!==null)return;
    if(data.ack===g.shots){g.waiting=false;return;}
    if(data.n!==g.shots+1||g.pending||!validShot(data.shot))return;
    if(g.phase==='roll'||g.turn!==g.me)g.pending=data.shot;
  }
  function playShot(g,seat,p,publish){
    if(g.phase!=='aim'||g.turn!==seat||!validShot(p)||seat===g.me&&g.waiting)return false;
    if(g.inHand){
      if(!freeSpot(g,p.cue))return false;
      g.balls[0].x=p.cue.x;g.balls[0].y=p.cue.y;
    }else if(p.cue!==undefined)return false;
    strike(g,p.a,p.power,p.follow,p.side);
    if(g.online){
      g.waiting=seat===g.me;
      const packet=g.waiting?{n:g.shots,shot:p}:{ack:g.shots};
      publish({seed:g.seed,seat:g.me,...packet});
    }
    return true;
  }
  function respot(g,b){
    for(let i=0;i<100;i++){
      if(g.duel){
        b.x=(b.n?500:180)+(i%6)*(b.n?32:-32);b.y=180+((Math.floor(i/6)+5)%11-5)*32;
      }else{
        b.x=180+(i%10)*32;b.y=180+(Math.floor(i/10)-4)*32;
      }
      if(g.balls.every(o=>o===b||o.out||dist(o,b)>R*2))break;
    }
    b.vx=b.vy=0;b.out=false;
  }
  function resolve(g){
    const cue=g.balls[0],d=g.def.duel;
    const foul=cue.out||!g.valid.includes(g.first)||g.duel&&!g.rail&&!g.pots.length;
    // Bola 9 yang masuk saat pelanggaran dikembalikan ke meja, permainan tetap lanjut.
    if(foul&&d===9)for(const b of g.balls)if(b.n===9&&b.out)respot(g,b);
    const final=g.pots.includes(d)&&d!==0&&!(foul&&d===9);
    const legal=g.pots.filter(n=>n&&(d!==8||g.valid.includes(n)));
    const good=!foul&&legal.length>0;
    if(cue.out||g.duel&&foul)respot(g,cue);
    if(g.duel){
      g.note=foul?'Pelanggaran':final?'Bola 9 masuk!':good?'Masuk!':'Ganti giliran';
      if(final)g.winner=g.turn;
      else if(!good)g.turn=1-g.turn;
      if(g.turn===g.me)g.pending=null;
      g.inHand=foul;
      g.phase='wait';g.delay=.63;
      return;
    }
    if(!g.turn){
      g.combo=good?g.combo+1:0;
      if(good)g.score+=legal.length*75+Math.min(3,g.combo-1)*15;
    }
    if(foul&&!d)for(const b of g.balls)if(b.n&&g.pots.includes(b.n))respot(g,b);
    g.note=foul?'Pelanggaran':good?(g.turn?g.def.rival+' masuk!':g.combo>1?'Beruntun ×'+g.combo:'Masuk!'):'Belum masuk';
    if(final||!d&&g.balls.slice(1).every(b=>b.out)){
      const won=d?Boolean(!g.turn)===(good&&(d!==8||g.valid.includes(8))):true;
      g.stars=won?clamp(3-Math.max(0,g.used-g.def.count),1,3):0;
      if(won)g.score+=75;
    }else if(g.used>=g.def.limit)g.stars=0;
    else if(d&&!good)g.turn=1-g.turn;
    g.phase='wait';g.delay=.63;
  }
  function physics(g,dt){
    const balls=g.balls;
    let moving=false;
    for(const b of balls){
      if(b.out)continue;
      const speed=g.duel?Math.sqrt(b.vx*b.vx+b.vy*b.vy):Math.hypot(b.vx,b.vy);
      if(!speed)continue;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=speed*dt/R;
      if(holes.some(([x,y])=>(x-b.x)**2+(y-b.y)**2<24*24)){
        b.out=true;b.vx=b.vy=0;g.pots.push(b.n);continue;
      }
      if((b.x<R||b.x>W-R)&&(b.y>29&&b.y<H-29||b.x<=0||b.x>=W)){
        if(g.duel&&g.first)g.rail=true;
        b.x=clamp(b.x,R,W-R);b.vx*=-.86;
        if(!b.n){b.vy+=g.side*b.vx*.32;g.side*=.55;}
        g.sound='rail';
      }
      if((b.y<R||b.y>H-R)&&(b.x>29&&b.x<W-29||b.y<=0||b.y>=H)){
        if(g.duel&&g.first)g.rail=true;
        b.y=clamp(b.y,R,H-R);b.vy*=-.86;
        if(!b.n){b.vx-=g.side*b.vy*.32;g.side*=.55;}
        g.sound='rail';
      }
      const drag=Math.max(0,1-210*dt/speed);
      b.vx*=drag;b.vy*=drag;moving=true;
    }
    for(let i=0;i<balls.length;i++){
      const a=balls[i];if(a.out)continue;
      for(let j=i+1;j<balls.length;j++){
        const b=balls[j];if(b.out)continue;
        const d=g.duel?Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2):dist(a,b);
        if(d>=2*R||!d)continue;
        const x=(b.x-a.x)/d,y=(b.y-a.y)/d,shift=(2*R-d)/2;
        a.x-=shift*x;a.y-=shift*y;b.x+=shift*x;b.y+=shift*y;
        const impact=((a.vx-b.vx)*x+(a.vy-b.vy)*y)*.985;
        if(impact<=0)continue;
        b.vx+=impact*x;b.vy+=impact*y;a.vx-=impact*x;a.vy-=impact*y;
        if(!i&&!g.first){
          g.first=b.n;
          a.vx+=impact*(x*g.follow*.43-y*g.side*.15);
          a.vy+=impact*(y*g.follow*.43+x*g.side*.15);
        }
        g.sound='hit';moving=true;
      }
    }
    if(!moving)resolve(g);
  }
  function tick(g,dt){
    if(g.phase==='wait'){
      if((g.delay-=dt)<=0)g.phase=(g.duel?g.winner:g.stars)===null?'aim':'end';
    }else if(g.phase==='roll'){
      for(let i=0;i<4&&g.phase==='roll';i++)physics(g,g.duel?1/240:dt/4);
    }
  }
  if(typeof window==='undefined'){
    module.exports={campaign,rack,targets,options,plan,rivalShot,strike,tick,nineBall,receive,playShot};return;
  }
  const S=window.Supis;
  let g,skin,angle,power,follow,side,drag,charging,botTime,time,portrait;
  const shell=S.mount({id,campaign,pausable:true,
    hud:[{id:'level',label:'Meja',value:1},{id:'score',label:'Skor',value:0},{id:'shots',label:'Sisa',value:0}],
    intro:{title:'Biliar Malam',text:'Ketuk bola warna untuk membidik. Tarik dan lepas untuk memukul.'},
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level,shell.duel?.active),
    onPause(){drag=charging=null;power=0;}
  });
  const view=S.canvas(shell.stage,W+2*margin,H+2*margin,'Meja biliar');
  const {canvas,ctx:c}=view;
  const strip=document.createElement('div'),tip=document.createElement('span');
  strip.className='biliar-strip';
  const spinButton=document.createElement('button'),sideButton=document.createElement('button');
  strip.onmousedown=e=>e.preventDefault(); // fokus tetap di meja, jadi Spasi memukul bola dan bukan menekan tombol putaran
  strip.append(tip,spinButton,sideButton);shell.stage.append(strip);
  const bg=document.createElement('canvas');
  const cw=W+margin*2,ch=H+margin*2;
  bg.width=cw*2;bg.height=ch*2;
  const b=bg.getContext('2d');
  b.scale(2,2);b.translate(margin,margin);
  function rect(x,y,w,h,r,fill,stroke,width=1){
    b.beginPath();b.roundRect(x,y,w,h,r);
    b.fillStyle=fill;b.fill();
    if(stroke){b.lineWidth=width;b.strokeStyle=stroke;b.stroke();}
  }
  function disk(x,y,r,fill){
    b.fillStyle=fill;b.beginPath();b.arc(x,y,r,0,7);b.fill();
  }
  function table(){
    skin=S.skins.data(id);
    const n=g.def.chapter;
    const frame=['#321210','#391121','#0b263b','#261141','#322105'][n];
    rect(-margin,-margin,cw,ch,0,'#06121e');
    rect(-44,-44,W+88,H+88,37,frame,skin.metal,2);
    const varnish=b.createLinearGradient(0,-42,0,H+42);
    for(const [pos,color] of [[0,'#fae3a2'],[.018,skin.rail],[.15,frame],[.65,skin.rail],[.96,frame],[1,skin.rail]])
      varnish.addColorStop(pos,color);
    rect(-40,-40,W+80,H+80,32,varnish,skin.metal,1.5);
    for(let i=0;i<110;i++){
      b.strokeStyle='#ffe5b812';b.lineWidth=.74;
      b.beginPath();b.moveTo(-8,-37+i%25);
      b.bezierCurveTo(198,-39+i%20,400,-34+i%25,W,-39+i%19);b.stroke();
    }
    rect(-18,-18,W+36,H+36,14,skin.dark,skin.metal,1.6);
    const felt=b.createRadialGradient(W*.46,155,12,W*.5,180,440);
    felt.addColorStop(0,skin.mid);felt.addColorStop(1,skin.dark);
    rect(0,0,W,H,5,felt,'#010d2099',3);
    for(let i=0;i<34000;i++){
      b.fillStyle=i%2?'#ffffff0d':'#06152215';
      b.fillRect((i*113.613)%W,(i*i*.7381)%H,1.1,.85);
    }
    for(const x of [165,555]){
      const light=b.createRadialGradient(x,145,0,x,145,215);
      light.addColorStop(0,skin.lamp+'26');light.addColorStop(1,skin.lamp+'00');
      disk(x,145,215,light);
      b.strokeStyle='#ffffff26';b.lineWidth=1.5;
      b.beginPath();b.arc(x,180,71,0,7);b.stroke();
      disk(x,180,3,'#ffffff50');
    }
    b.save();b.translate(360,180);
    b.strokeStyle='#ffffff2e';b.fillStyle='#ffffff22';b.lineWidth=2;
    for(let i=0;i<4+n;i++){
      b.rotate(Math.PI*2/(4+n));
      b.beginPath();b.moveTo(0,-88);b.lineTo(27,-32);b.lineTo(0,-47);b.lineTo(-27,-32);b.closePath();b.stroke();
    }
    if(portrait)b.rotate(-Math.PI/2);
    b.textAlign='center';b.textBaseline='middle';b.font='bold 44px Georgia';b.fillText(g.duel?'IX':'VIII',0,0);
    b.restore();
    for(let i=1;i<8;i++){
      if(i!==4)for(const y of [-28,H+28]){
        b.save();b.translate(i*90,y);b.rotate(Math.PI/4);
        rect(-3.5,-3.5,7,7,1,skin.metal);b.restore();
      }
      if(i<4)for(const x of [-28,W+28])disk(x,i*90,3,skin.metal);
    }
    for(const [x,y] of holes){
      const rim=b.createLinearGradient(x-21,y-25,x+16,y+26);
      rim.addColorStop(0,'#69461e');rim.addColorStop(.47,'#fff4ce');rim.addColorStop(.64,skin.metal);rim.addColorStop(1,'#553321');
      disk(x,y,32,rim);disk(x,y,28,'#1a0f1e');disk(x,y,24,'#03050f');
      b.strokeStyle='#ffffff30';b.lineWidth=3;b.beginPath();b.arc(x,y,24,.13,2.9);b.stroke();
    }
    for(const x of [145,575]){
      const light=b.createRadialGradient(x,-28,0,x,-28,68);
      light.addColorStop(0,skin.lamp+'b0');light.addColorStop(1,skin.lamp+'00');
      disk(x,-28,68,light);
      rect(x-27,-32,54,7,3,skin.lamp);
      rect(x-24,-27,48,2,1,'white');
      if(skin.ruby){
        rect(x-2,-46,4,17,1,'#ffd886');
        b.fillStyle='#fc8831';b.beginPath();b.moveTo(x-10,-38);b.lineTo(x+10,-38);
        b.lineTo(x+28,-27);b.lineTo(x-28,-27);b.fill();
      }
    }
  }
  function layout(){
    const prev=portrait;
    portrait=matchMedia('(max-width:599px)').matches;
    if(g&&prev!==portrait)table();
    view.setSize(portrait?ch:cw,portrait?cw:ch);
  }
  layout();window.addEventListener('resize',layout);
  document.addEventListener('supis:skin',table);
  shell.net.listen(data=>{if(g)receive(g,data);});
  function reset(level,duel){
    g=duel?nineBall(shell.duel,shell.net):rack(level);time=0;
    table();prepare();hud();
  }
  function prepare(){
    angle=g.online&&g.turn!==g.me?0:plan(g).a;power=follow=side=botTime=0;drag=charging=null;
  }
  function hud(){
    if(g.duel)return;
    shell.setHud('score',g.score);shell.setHud('level',g.def.level);
    shell.setHud('shots',g.def.limit-g.used);
  }
  function myTurn(){return g.duel?g.turn===g.me&&!g.waiting:!g.turn;}
  function player(){return shell.state==='playing'&&g.phase==='aim'&&myTurn();}
  function fire(remote){
    if(g.phase!=='aim')return;
    if(g.duel){
      const p=remote||{a:Math.atan2(Math.sin(angle),Math.cos(angle)),power:clamp(power,.1,1),follow,side};
      if(!remote&&g.inHand)p.cue={x:g.balls[0].x,y:g.balls[0].y};
      if(!playShot(g,remote?1-g.me:g.online?g.me:g.turn,p,data=>shell.net.publish(data)))return;
      power=p.power;follow=p.follow;side=p.side;
    }else strike(g,angle,power,follow,side);
    S.sound.play('fishHit',.74+power*.4);hud();
    power=0;drag=charging=null;
  }
  function world(e){
    const p=view.toLogical(e);
    return portrait?{x:p.y-margin,y:ch-p.x-margin}:{x:p.x-margin,y:p.y-margin};
  }
  function choose(p){
    if(g.inHand&&freeSpot(g,p)){
      g.balls[0].x=p.x;g.balls[0].y=p.y;
      angle=plan(g).a;S.sound.play('click');return;
    }
    const cue=g.balls[0],choices=options(g);
    const near=choices.find(o=>dist(o.p,p)<37);
    angle=near?near.a:Math.atan2(p.y-cue.y,p.x-cue.x);
    S.sound.play('click');
  }
  canvas.onpointerdown=e=>{
    if(!player()||drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={start:world(e),id:e.pointerId,angle};
  };
  function pull(e){
    const p=world(e),x=drag.start.x-p.x,y=drag.start.y-p.y,d=Math.hypot(x,y);
    power=clamp(d/168,0,1);
    if(d>8){
      const a=Math.atan2(y,x);
      angle=Math.cos(a-drag.angle)>.956?drag.angle:a;
    }
  }
  canvas.onpointermove=e=>{if(drag&&e.pointerId===drag.id)pull(e);};
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId||!player())return;
    pull(e);
    if(power<.1){choose(world(e));power=0;drag=null;}
    else fire();
  };
  canvas.onpointercancel=()=>{drag=null;power=0;};
  const cycle=n=>n===0?1:n===1?-1:0;
  spinButton.onclick=()=>{if(player()){follow=cycle(follow);S.sound.play('click');}};
  sideButton.onclick=()=>{if(player()){side=cycle(side);S.sound.play('click');}};
  shell.onKey((code,info)=>{
    if(!player())return false;
    if(!info.repeat){
      if(code==='Space')charging=true;
      if(code==='KeyW')follow=follow===1?0:1;
      if(code==='KeyS')follow=follow===-1?0:-1;
      if(code==='KeyA')side=side===-1?0:-1;
      if(code==='KeyD')side=side===1?0:1;
      if(code==='Tab'){
        const list=options(g);
        if(list.length)angle=list[(list.findIndex(o=>o.a===angle)+1)%list.length].a;
      }
    }
    return ['Tab','Space','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD'].includes(code);
  });
  function segment(x,y,u,v,color,width=2){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function guide(){
    const cue=g.balls[0],x=cue.x,y=cue.y,dx=Math.cos(angle),dy=Math.sin(angle);
    let len=Math.min(dx?((dx>0?W-R:R)-x)/dx:Infinity,dy?((dy>0?H-R:R)-y)/dy:Infinity);
    let hit;
    for(const p of g.balls){
      if(!p.n||p.out)continue;
      const u=p.x-x,v=p.y-y,dot=u*dx+v*dy;
      const delta=4*R*R-(u*dy-v*dx)**2;
      if(delta>=0&&dot>0&&dot-Math.sqrt(delta)<len){
        len=dot-Math.sqrt(delta);hit=p;
      }
    }
    const gx=x+dx*len,gy=y+dy*len;
    c.save();
    c.setLineDash([8,7]);c.lineDashOffset=S.reducedMotion?0:-time*19;
    segment(x,y,gx,gy,skin.neon?'#4ffcff':'#ffffefe0',2.6);
    c.setLineDash([]);
    c.strokeStyle='#fff';c.lineWidth=1.8;c.beginPath();c.arc(gx,gy,R,0,7);c.stroke();
    if(hit){
      const u=(hit.x-gx)/(R*2),v=(hit.y-gy)/(R*2);
      const length=Math.min(185,Math.abs(((u>0?W:0)-hit.x)/(u||1e-9)),Math.abs(((v>0?H:0)-hit.y)/(v||1e-9)));
      segment(hit.x,hit.y,hit.x+length*u,hit.y+length*v,targets(g).includes(hit)?'#ffe878':'#ff6379',3);
    }else{
      const flip=Math.min(gx,W-gx)<R+1;
      segment(gx,gy,gx+dx*(flip?-92:92),gy+dy*(flip?92:-92),'#8efcff',2);
    }
    c.translate(x,y);c.rotate(angle);c.translate(-22-power*74,0);
    segment(-310,5,0,5,'#081a2266',11);
    segment(-300,0,-1,0,'#36170c',10);
    segment(-295,-1,-5,-1,'#f6cc81',6);
    segment(-299,0,-139,0,'#3a1d23',8);
    segment(-146,0,-136,0,'#ffe18b',9);
    segment(-5,0,0,0,'#8ce9ff',8);
    c.restore();
  }
  function label(el,text){if(el.textContent!==text)el.textContent=text;}
  function render(){
    if(!g)return;
    c.save();
    if(portrait){c.translate(ch,0);c.rotate(Math.PI/2);}
    c.drawImage(bg,0,0,cw,ch);c.translate(margin,margin);
    if(g.phase==='aim'&&(!g.duel||myTurn()))guide();
    for(const p of g.balls){
      if(p.out)continue;
      skin.paint(c,p.x,p.y,R,p.n,skin,p.angle,portrait?-Math.PI/2:0);
    }
    if(g.phase==='wait'&&!S.reducedMotion){
      const t=1-g.delay/.63;
      for(const n of g.pots){
        const p=g.balls.find(o=>o.n===n);
        if(!p.out)continue;
        c.globalAlpha=1-t;
        for(let i=0;i<18;i++){
          c.fillStyle=i%2?'#fff2a6':'white';
          c.fillRect(p.x+Math.cos(i*2.4)*t*58,p.y+Math.sin(i*2.4)*t*58,4,4);
        }
      }
    }
    c.restore();
    const target=targets(g).map(p=>p.n);
    const goal=g.def.duel===9?'Sentuh '+target[0]:g.def.duel===8?target[0]===8?'Bola 8':g.turn?'Belang':'Polos':'Sisa '+target.length+' bola';
    if(g.duel){
      const who=g.turn===g.me?'Giliranmu':'Giliran '+g.def.rival;
      const action=!g.shots?'Pecah rak':g.inHand&&myTurn()?'Letakkan putih · '+goal:goal;
      label(tip,g.phase==='wait'||g.phase==='end'?g.note:g.phase==='roll'?who:
        g.waiting&&g.turn===g.me?'Menunggu teman':power?'Tenaga '+Math.round(100*power)+'%':who+' · '+action);
    }else label(tip,g.phase==='wait'||g.phase==='end'?g.note:g.turn?g.def.rival:power?'Tenaga '+Math.round(100*power)+'%':goal+' · '+(g.phase==='aim'?'Tarik':'Melaju'));
    spinButton.disabled=sideButton.disabled=!!g.duel&&(g.phase!=='aim'||!myTurn());
    label(spinButton,'Putar · '+['Mundur','Netral','Maju'][follow+1]);
    label(sideButton,'Sisi · '+['Kiri','Netral','Kanan'][side+1]);
  }
  function update(dt){
    time+=dt;
    if(g.phase==='aim'){
      if(g.online&&g.turn!==g.me){
        const shot=g.pending;g.pending=null;
        if(shot)fire(shot);
      }else if(!g.online&&g.turn){
        botTime+=dt;
        if(botTime>1.08){
          const p=rivalShot(g,Math.random);
          angle=p.a;
          power=p.power;fire();
        }
      }else if(myTurn()&&!S.bot){
        const key=k=>Number(shell.keys.has(k));
        angle+=(key('ArrowRight')-key('ArrowLeft'))*dt*(key('ShiftLeft')?.19:1.55);
        if(charging){
          power=Math.min(1,power+dt*.86);
          if(!key('Space'))fire();
        }
      }
      return;
    }
    const prev=g.phase,old=g.pots.length;
    tick(g,dt);
    if(g.pots.length>old)S.sound.play(g.pots.at(-1)?'streak':'error');
    else if(g.sound)S.sound.play('fishHit',g.sound==='hit'?1.4:.82);
    g.sound=null;
    if(g.phase!==prev){
      hud();
      if(g.phase==='aim')prepare();
      if(g.phase==='end'&&g.duel){
        const won=g.winner===g.me;
        shell.finish({result:won?'win':'lose',title:won?'Meja dikuasai!':'Lawan menang',
          message:(won?'Kamu':g.def.rival)+' memasukkan bola 9.'});
        return;
      }
      if(g.phase==='end')shell.finish({score:g.score,stars:g.stars,result:g.stars?'win':'lose',
        title:g.stars?'Meja dikuasai!':g.used>=g.def.limit?'Pukulan habis':'Duel berakhir',
        message:g.used+' pukulan · '+g.score+' poin'});
    }
  }
  shell.loop(update,render);
  shell.bot((dt,ai)=>{
    if(g.duel||g.turn||g.phase!=='aim')return;
    botTime+=dt;
    if(botTime>.68){
      const p=plan(g);
      angle=p.a+(ai.rand()-.5)*({easy:g.used?.135:.024,medium:.016,hard:.002}[ai.level]);
      power=p.power;fire();
    }
  });
  shell.ready();
})();
