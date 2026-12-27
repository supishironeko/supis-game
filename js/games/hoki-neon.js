(function(){
  'use strict';
  /* Meja dilihat dari atas: x ke kanan, z ke arah pemain. Gawang pemain di z = +L. */
  const ID='hoki-neon',W=.6,L=1,PR=.052,MR=.082,GOAL=.25,TAU=Math.PI*2;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const places=['Lorong Arkade','Taman Bumper','Dok Kembar','Gerbang Kristal','Pusar Galaksi'];
  const names=[
    'Baut Kecil','Roda Gigi','Kabel Kusut','Tombol Merah','Lampu Kedip','Stik Tua','Koin Perak','Piksel','Joystik','Raja Sirkuit',
    'Pegas','Bola Karet','Trampolin','Per Mental','Kelereng','Jeli Neon','Gasing Baja','Katak Robot','Letup','Ratu Bumper',
    'Awak Satu','Awak Dua','Jangkar Orbit','Palka','Derek Bulan','Satelit','Mekanik','Pilot Senyap','Radar','Nova Kembar',
    'Prisma','Kaca Patri','Kuarsa','Penjaga Pintu','Cermin','Serpih','Zamrud','Engsel Es','Kunci Cahaya','Tuan Gerbang',
    'Debu Bintang','Asteroid','Komet Hijau','Nebula','Magnet Tua','Dua Kutub','Ekor Komet','Gravitas','Senyap Hitam','Kaisar Pusaran'
  ];
  const styles={
    jaga:{label:'Penjaga tenang',move:0,attack:.45,bank:.1,home:.8,err:0,weak:'Lemah pada bola pantul'},
    serbu:{label:'Penyerbu nekat',move:.14,attack:1,bank:.1,home:.52,err:.02,weak:'Gawangnya sering kosong'},
    pantul:{label:'Tukang pantul',move:0,attack:.75,bank:.75,home:.74,err:.01,weak:'Lambat mengejar bola lurus'},
    kilat:{label:'Si gesit',move:.32,attack:.85,bank:.25,home:.7,err:.05,weak:'Sering salah menebak arah'},
    sabar:{label:'Penunggu celah',move:-.05,attack:.6,bank:.35,home:.78,err:-.01,weak:'Lambat ke kiri'}
  };
  const order=['jaga','sabar','serbu','pantul','kilat'];
  const moves=['Pukulan Meteor','Bumper Menggila','Keping Ketiga','Gerbang Sempit','Lubang Hitam'];
  const campaign=Array.from({length:50},(_,i)=>{
    const level=i+1,chapter=Math.floor(i/10),n=i%10,boss=n===9,kind=boss?'serbu':order[(i+chapter)%5],s=styles[kind];
    const d={level,chapter,boss,name:names[i],kind,style:s,limit:boss?7:5,
      cap:2.15+level*.021+(boss?.1:0),move:.62+level*.0125+s.move*.7+(boss?.06:0),
      react:Math.max(.08,.28-level*.0036),err:Math.max(.05,.21-level*.0028+s.err),
      bumpers:[],boost:false,pucks:1,slide:0,vortex:0,magnets:[]};
    if(chapter===0)d.boost=n>=4;
    if(chapter===1||level===49||level===50){
      const spread=[.3,.34,.26,.38][n%4];
      d.bumpers=n%3===0?[[-spread,0],[spread,0]]:n%3===1?[[0,0],[-.38,-.3],[.38,.3]]:[[-.3,-.24],[.3,-.24],[-.3,.24],[.3,.24]];
      if(level>=49)d.bumpers=[[-.38,0],[.38,0]];
      d.sway=n>=5?.1:0;
    }
    if(chapter===2){d.pucks=2;d.boost=n>=5;}
    if(chapter===3){d.slide=.12+n*.014;d.boost=n===4||n===7;if(n>=6&&!boss)d.bumpers=[[0,0]];}
    if(chapter===4){d.vortex=n===4||n===5?0:.8+n*.05;if(n>=4&&n<=7)d.magnets=[[-.34,0],[.34,0]];if(boss)d.slide=.12;}
    d.goal=places[chapter]+'. '+(boss?'Bos! Jurus: '+(chapter===4?'semuanya':moves[chapter]):s.label+'. '+s.weak)+'.';
    return d;
  });
  const TIME=130;
  const minds={easy:{move:.85,react:.24,err:.15,attack:.75,bank:.1,home:.72},medium:{move:1.35,react:.13,err:.08,attack:.9,bank:.2,home:.74},hard:{move:2,react:.07,err:.03,attack:.95,bank:.3,home:.74}};
  const match=level=>createMatch(campaign[level-1]);
  function duelMatch({skill,seed},net){
    const g=createMatch({duel:true,boss:false,chapter:0,limit:5,cap:2.8,pucks:1,slide:0,boost:false,bumpers:[],magnets:[],
      name:net.active?'Teman':'AI',mind:net.active?null:minds[skill]||minds.medium});
    if(net.active){
      g.peer={seed,guest:!net.first,frame:0,lastSend:-Infinity,events:[],target:{x:0,z:-.7,v:1}};
      if(!net.first)g.pucks[0].z*=-1;
    }
    return g;
  }
  function createMatch(def){
    const g={def,us:0,them:0,phase:'main',time:0,play:0,score:0,saves:0,bank:0,stars:0,gold:false,outcome:null,events:[],
      cast:{wait:9,move:-1,on:0,count:0},pucks:[],
      mallets:{us:{x:0,z:.7,vx:0,vz:0,charge:0,side:1},them:{x:0,z:-.7,vx:0,vz:0,charge:0,side:-1}},
      foe:{t:0,x:0,z:-.7,v:1,strike:0,miss:0}};
    for(let i=0;i<def.pucks;i++)g.pucks.push(newPuck(def.pucks>1?(i?-.2:.2):0,i?-.2:.22));
    return g;
  }
  const newPuck=(x,z)=>({x,z,vx:0,vz:0,by:null,rails:0,super:false,out:0,side:1,stay:0,extra:0,spin:0,hot:0});
  const goalX=(g,side)=>g.def.slide?g.def.slide*Math.sin(g.time*(.8+g.def.level*.008)+(side>0?0:2.2)):0;
  function goalW(g,side){
    if(g.cast.on>0&&g.cast.move===3)return side<0?GOAL*.62:GOAL*1.22;
    return g.def.chapter>2?GOAL*1.12:GOAL;
  }
  function bumperAt(g,i){
    const [x,z]=g.def.bumpers[i],d=g.def.sway||0;
    return {x:x+d*Math.sin(g.time*1.1+i*2),z:z+d*.5*Math.cos(g.time*.9+i),r:.075+(g.cast.move===1?.04*clamp(Math.min(g.cast.on,4.5-g.cast.on)*3,0,1):0)};
  }
  const cap=(p,g)=>g.def.cap*(p.super?1.42:1);
  function limit(p,g){
    const v=Math.hypot(p.vx,p.vz),m=cap(p,g);
    if(v>m){p.vx*=m/v;p.vz*=m/v;}
  }
  // Pantul dari lingkaran diam. Mengembalikan true bila bersentuhan.
  function kick(p,x,z,r,e,min){
    const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)||1e-6;
    if(d>=r)return false;
    const nx=dx/d,nz=dz/d,v=p.vx*nx+p.vz*nz;
    p.x=x+nx*r;p.z=z+nz*r;
    if(v<0){p.vx-=(1+e)*v*nx;p.vz-=(1+e)*v*nz;}
    const out=p.vx*nx+p.vz*nz;
    if(out<min){p.vx+=nx*(min-out);p.vz+=nz*(min-out);}
    return true;
  }
  function walls(g,p,sound){
    const s=p.z>0?1:-1,gx=goalX(g,s),w=goalW(g,s),edge=L-PR;
    if(Math.abs(p.z)>L-.001){ // sudah di mulut gawang
      const lo=gx-w+PR*.9,hi=gx+w-PR*.9;
      if(p.x<lo){p.x=lo;p.vx=Math.abs(p.vx)*.5;}
      if(p.x>hi){p.x=hi;p.vx=-Math.abs(p.vx)*.5;}
      if(p.vz*s<.5)p.vz=s*.5;
      return;
    }
    let hit=false;
    if(Math.abs(p.x)>W-PR){const k=Math.sign(p.x);p.x=k*(W-PR);if(p.vx*k>0){hit=Math.abs(p.vx)>.12;p.vx*=-.93;}if(hit)p.rails++;}
    if(Math.abs(p.z)>edge){
      if(Math.abs(p.x-gx)>w-PR*.35){
        // Tiang gawang adalah titik bulat, bagian lain dinding lurus.
        const post=gx+Math.sign(p.x-gx)*w;
        if(Math.abs(p.x-gx)<w){if(kick(p,post,s*L,PR,.8,0))hit=true;}
        else{p.z=s*edge;if(p.vz*s>0){hit=hit||Math.abs(p.vz)>.12;p.vz*=-.93;}}
      }
    }
    if(hit&&sound)g.events.push({type:'rail',x:p.x,z:p.z,v:Math.hypot(p.vx,p.vz)});
  }
  function strike(g,p,m,name){
    const dx=p.x-m.x,dz=p.z-m.z,d=Math.hypot(dx,dz),r=PR+MR;
    if(d>=r)return;
    const nx=d>1e-6?dx/d:0,nz=d>1e-6?dz/d:-m.side;
    p.x=m.x+nx*r;p.z=m.z+nz*r;
    const vn=(p.vx-m.vx)*nx+(p.vz-m.vz)*nz;
    if(vn<0){
      const incoming=p.vz*m.side,push=m.vx*nx+m.vz*nz,fast=Math.hypot(p.vx,p.vz);
      p.vx-=1.78*vn*nx;p.vz-=1.78*vn*nz;
      if(-vn>.12){
        if(!g.def.duel&&name==='us'&&incoming>.75&&p.z>.35){g.saves++;g.score+=12;}
        p.by=name;p.rails=0;p.super=false;
        const meteor=name==='them'&&g.cast.move===0&&g.cast.on>0;
        if((m.charge>=1&&push>.7||meteor)&&p.vz*m.side<0){
          const v=Math.hypot(p.vx,p.vz)||1;
          p.super=true;p.vx*=cap(p,g)/v;p.vz*=cap(p,g)/v;
          if(meteor)g.cast.on=0;else m.charge=0;
          g.events.push({type:'super',by:name,x:p.x,z:p.z});
        }else m.charge=Math.min(1,m.charge+(push>.45?.12:.04));
        g.events.push({type:'hit',by:name,x:p.x-nx*PR,z:p.z-nz*PR,v:-vn,fast});
      }
    }
    limit(p,g);
  }
  function moveMallet(g,m,tx,tz,speed,h){
    const ox=m.x,oz=m.z;
    let vx=(tx-m.x)*26,vz=(tz-m.z)*26;
    const v=Math.hypot(vx,vz);
    if(v>speed){vx*=speed/v;vz*=speed/v;}
    m.x=clamp(m.x+vx*h,-W+MR,W-MR);
    m.z=m.side>0?clamp(m.z+vz*h,MR*.55,L-MR):clamp(m.z+vz*h,-L+MR,-MR*.55);
    m.vx=(m.x-ox)/h;m.vz=(m.z-oz)/h;
  }
  function forces(g,p,h){
    const d=g.def;
    if(d.boost&&Math.abs(Math.abs(p.x)-.45)<.09&&Math.abs(p.z)<.2&&Math.abs(p.vz)>.08){
      if(!p.zoom){p.zoom=true;g.events.push({type:'boost',x:p.x,z:p.z});}
      p.vz+=Math.sign(p.vz)*3.4*h;
    }else p.zoom=false;
    const hole=g.cast.on>0&&g.cast.move===4,power=hole?2.4:d.vortex;
    if(power){
      const r=Math.hypot(p.x,p.z),R=hole?.85:.5;
      if(r<R&&r>.001){
        const k=power*(1-r/R)*2.1,x=p.x/r,z=p.z/r,pull=r<.12?-1.2:.62;
        p.vx+=(-z*k-x*k*pull)*h;p.vz+=(x*k-z*k*pull)*h;
      }
    }
    for(const [x,z] of d.magnets){
      const dx=x-p.x,dz=z-p.z,r=Math.hypot(dx,dz);
      if(r<.36&&r>.05){const k=1.5*(1-r/.36);p.vx+=dx/r*k*h;p.vz+=dz/r*k*h;}
      else if(r<=.05&&Math.hypot(p.vx,p.vz)<.4){p.vz+=(p.z>=0?1:-1)*1.6*h*2;}
    }
    const drag=Math.exp(-.2*h);p.vx*=drag;p.vz*=drag;
  }
  function goal(g,p){
    const mine=p.z<0,side=mine?'us':'them';
    p.out=.95;p.serve=mine?-1:1;
    if(g.phase!=='main')return;
    g[side]++;
    const bank=p.rails>0&&p.by===side,own=p.by&&p.by!==side;
    if(mine&&!g.def.duel){g.score+=260+(bank?70:0)+(p.super?60:0);if(bank)g.bank++;}
    const last=g[side]>=g.def.limit||g.gold;
    g.events.push({type:'goal',side,x:p.x,bank,super:p.super,own,last});
    if(last)finish(g,side);
    if(p.extra>0)p.gone=true;
  }
  function finish(g,side){
    g.phase='gol';g.wait=1.7;
    if(g.def.duel)return;
    const lost=g.them/g.def.limit;
    g.stars=side==='us'?lost<=.3?3:lost<=.6?2:1:0;
    if(g.stars)g.score+=g.stars*130;
  }
  /* Satu langkah kecil. Dipanggil berkali-kali per frame supaya keping tidak bisa menembus apa pun. */
  function step(g,h,want,rand){
    const {us,them}=g.mallets,d=g.def,f=g.foe;
    g.time+=h;
    if(g.phase==='gol'){g.wait-=h;if(g.wait<=0)g.phase='end';}
    if(g.phase==='end')return;
    if(g.phase==='main'){
      g.play+=h;
      if(!d.duel&&g.play>=TIME&&!g.gold){
        if(g.us!==g.them){g.events.push({type:'time'});finish(g,g.us>g.them?'us':'them');}
        else{g.gold=true;g.events.push({type:'gold'});}
      }
      if(d.boss)casting(g,h,rand);
    }
    const opponent=g.peer?g.peer.target:f;
    if(!g.peer)think(g,'them',d.mind||{move:d.move,react:d.react,err:d.err,attack:d.style.attack,bank:d.style.bank,home:d.style.home,weak:d.kind},f,h,rand);
    moveMallet(g,us,want.x,want.z,want.v||3.4,h);
    moveMallet(g,them,opponent.x,opponent.z,opponent.v,h);
    for(let i=g.pucks.length-1;i>=0;i--){
      const p=g.pucks[i];
      if(p.extra>0&&(p.extra-=h)<=0)p.gone=true;
      if(p.gone){g.pucks.splice(i,1);continue;}
      if(p.out>0){
        p.out-=h;p.z+=Math.sign(p.z)*Math.abs(p.vz)*h*.3;
        if(p.out<=0)Object.assign(p,newPuck((g.pucks.length>1?.18:0)*(i?-1:1),p.serve*.24),{side:p.serve});
        continue;
      }
      forces(g,p,h);limit(p,g);
      p.x+=p.vx*h;p.z+=p.vz*h;
      walls(g,p,true);
      if(Math.abs(p.z)<L-.001){
        for(let k=0;k<d.bumpers.length;k++){
          const b=bumperAt(g,k);
          if(kick(p,b.x,b.z,b.r+PR,.95,g.cast.on>0&&g.cast.move===1?1.5:.62)){p.rails++;g.events.push({type:'bumper',i:k,x:b.x,z:b.z});limit(p,g);}
        }
        strike(g,p,us,'us');strike(g,p,them,'them');
        walls(g,p,false);
        // Keping terjepit di dinding: pemukul yang mengalah, lalu keping meluncur ke samping.
        for(const m of [us,them]){
          const dx=p.x-m.x,dz=p.z-m.z,r=Math.hypot(dx,dz)||1e-6,min=PR+MR;
          if(r>=min-1e-5)continue;
          const nx=dx/r,nz=dz/r;
          m.x=clamp(p.x-nx*min,-W+MR,W-MR);
          m.z=m.side>0?clamp(p.z-nz*min,MR*.55,L-MR):clamp(p.z-nz*min,-L+MR,-MR*.55);
          const t=p.vx*-nz+p.vz*nx>=0?1:-1,v=Math.max(.7,Math.hypot(p.vx,p.vz)*.8);
          p.vx=-nz*t*v;p.vz=nx*t*v;
          if(Math.hypot(p.x-m.x,p.z-m.z)<min){ // sudut sempit: geser keping menyusuri dinding
            const c=Math.abs(p.x)>W-PR-.002;
            if(c){const gap=Math.sqrt(Math.max(0,min*min-(p.x-m.x)**2));p.z=clamp(m.z+(p.z>=m.z?1:-1)*gap,-L+PR,L-PR);}
            else{const gap=Math.sqrt(Math.max(0,min*min-(p.z-m.z)**2));p.x=clamp(m.x+(p.x>=m.x?1:-1)*gap,-W+PR,W-PR);}
          }
        }
      }
      p.spin+=(p.vx-p.vz)*h*9;
      if(Math.abs(p.z)>L+PR*.6){goal(g,p);continue;}
      const side=p.z>0?1:-1;
      if(side!==p.side){p.side=side;p.stay=0;}else p.stay+=h;
      if(p.stay>7){ // paling lama tujuh detik di satu sisi
        p.stay=0;p.vz=-side*(.8+.25*rand());p.vx=(rand()-.5)*.7;
        if(Math.abs(p.x)>W-PR-.02)p.x*=.9;
        g.events.push({type:'push',x:p.x,z:p.z});
      }
    }
    for(let i=0;i<g.pucks.length;i++)for(let j=i+1;j<g.pucks.length;j++){
      const a=g.pucks[i],b=g.pucks[j];
      if(a.out>0||b.out>0)continue;
      const dx=b.x-a.x,dz=b.z-a.z,r=Math.hypot(dx,dz)||1e-6;
      if(r>=PR*2)continue;
      const nx=dx/r,nz=dz/r,push=(PR*2-r)/2,v=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;
      a.x-=nx*push;a.z-=nz*push;b.x+=nx*push;b.z+=nz*push;
      if(v<0){a.vx+=v*nx;a.vz+=v*nz;b.vx-=v*nx;b.vz-=v*nz;g.events.push({type:'clash',x:(a.x+b.x)/2,z:(a.z+b.z)/2});}
      for(const p of [a,b])if(Math.abs(p.z)<L-.001)walls(g,p,false);
    }
    for(const p of g.pucks)if(!(p.out>0)&&Math.abs(p.z)<L-.001)settle(g,p);
  }
  // Pemisahan terakhir: tidak ada keping yang tertinggal di dalam pemukul, bumper, atau dinding.
  function settle(g,p){
    const {us,them}=g.mallets,min=PR+MR;
    for(let n=0;n<4;n++){
      let clean=true;
      for(let k=0;k<g.def.bumpers.length;k++){const b=bumperAt(g,k);if(kick(p,b.x,b.z,b.r+PR,.9,.5))clean=false;}
      for(const m of [us,them]){
        const dx=p.x-m.x,dz=p.z-m.z,r=Math.hypot(dx,dz)||1e-6;
        if(r>=min-1e-6)continue;
        clean=false;
        const nx=dx/r,nz=dz/r;
        m.x=clamp(p.x-nx*min,-W+MR,W-MR);
        m.z=m.side>0?clamp(p.z-nz*min,MR*.55,L-MR):clamp(p.z-nz*min,-L+MR,-MR*.55);
        const ex=p.x-m.x,ez=p.z-m.z,q=Math.hypot(ex,ez)||1e-6;
        if(q<min){p.x=m.x+ex/q*min;p.z=m.z+ez/q*min;}
      }
      walls(g,p,false);
      if(clean)break;
    }
  }
  function casting(g,h,rand){
    const c=g.cast;
    c.wait-=h;
    if(c.on>0)c.on-=h;
    if(c.wait<=0&&c.call===undefined){
      c.call=g.def.chapter===4?c.count%5:g.def.chapter;
      if(c.call===1&&!g.def.bumpers.length)c.call=4;
      c.wait=1.5;g.events.push({type:'call',move:c.call});
    }else if(c.wait<=0){
      c.move=c.call;c.call=undefined;c.count++;c.on=[5,4.5,.01,4.5,3.6][c.move];c.wait=8.5;
      if(c.move===2){
        const p=newPuck(rand()<.5?-.35:.35,-.02);
        p.vz=.7;p.vx=(rand()-.5)*.8;p.extra=9;g.pucks.push(p);
      }
      g.events.push({type:'cast',move:c.move});
    }
  }
  // Lipat posisi x yang memantul di dinding samping.
  function fold(x){
    const w=W-PR,p=w*4;
    x=((x+w)%p+p)%p;
    return x<w*2?x-w:w*3-x;
  }
  /* Otak pemukul, dipakai lawan, bot, dan uji. Dihitung dalam sudut pandang pemilik: gawang sendiri di z = +L. */
  function think(g,name,q,st,h,rand){
    st.t-=h;st.strike-=h;
    if(st.t>0)return;
    st.t=q.react;
    const m=g.mallets[name],s=m.side,mx=m.x*s,mz=m.z*s;
    let best=null,danger=-9;
    for(const p of g.pucks){
      if(p.out>0)continue;
      const z=p.z*s,vz=p.vz*s,k=z+vz*.4;
      if(k>danger){danger=k;best={x:p.x*s,z,vx:p.vx*s,vz};}
    }
    const gx=goalX(g,s)*s;
    let tx=gx*.6,tz=q.home,v=q.move*.7;
    if(best){
      const p=best,fast=Math.hypot(p.vx,p.vz);
      if(p.vz>.35&&st.last!==1)st.see=q.react*1.3;
      st.see=(st.see||0)-q.react;
      if(p.vz>.35&&p.z<mz-.06&&st.see>0){st.last=Math.sign(p.vz);return;}
      if(p.vz>.35&&p.z<mz-.06){ // bola datang: jaga jalurnya
        const t=(mz-p.z)/p.vz,x=fold(p.x+p.vx*t);
        if(!st.guess){st.guess=true;st.miss=(rand()+rand()-1)*q.err*(q.weak==='jaga'&&Math.abs(p.x+p.vx*t)>W?3:q.weak==='pantul'&&Math.abs(p.vx)<.3?2.6:1.3);}
        tx=x+(st.miss||0);tz=Math.max(q.home,p.z>q.home-.2?mz:q.home);v=q.move;
      }else if(p.z>-.03&&(p.z>.1||q.attack>rand()*.8)){
        if(p.z>mz-.03&&fast<.9||p.z>mz+.02){ // bola di belakang: memutar dulu
          tz=Math.min(L-MR,p.z+.17);tx=p.x+(mx>p.x?1:-1)*(tz-p.z<.14?.2:.13);v=q.move;
          if(mz>p.z+.1)tx=p.x;
        }else{
          if(!(st.plan>0)||Math.abs(st.px-p.x)>.3){st.plan=8;st.px=p.x;st.bank=rand()<q.bank?(rand()<.5?-1:1):0;st.aim=(rand()+rand()-1)*(.12+q.err*1.6);}
          st.plan--;
          const ax=st.bank?st.bank*(W-PR)*2:goalX(g,-s)*s+st.aim,az=-L;
          let dx=ax-p.x,dz=az-p.z;const n=Math.hypot(dx,dz);dx/=n;dz/=n;
          const gap=PR+MR+.05,bx=p.x+p.vx*.08-dx*gap,bz=p.z+p.vz*.08-dz*gap;
          if(st.strike>0||Math.hypot(mx-bx,mz-bz)<.075){
            if(st.strike<=0)st.strike=.22;
            tx=p.x+dx*.12;tz=p.z+dz*.12;v=q.move*1.55;
          }else{tx=bx;tz=bz;v=q.move*1.15;}
        }
      }else{tx=clamp(p.x*.35+gx*.6,-.3,.3);}
      st.last=Math.sign(p.vz);
      if(p.vz<.2)st.guess=false;
    }
    if(q.weak==='sabar'&&tx*s<m.x-.02)v*=.72;
    st.x=clamp(tx,-W+MR,W-MR)*s;st.z=clamp(tz,.05,L-MR)*s;st.v=Math.max(.2,v);
  }
  const deciding=g=>g.phase==='main'&&(g.gold||g.us===g.def.limit-1||g.them===g.def.limit-1);
  // Kursi pertama menjalankan fisika. Kursi kedua hanya mengirim sasaran
  // pemukul dan melihat meja yang diputar 180 derajat, termasuk efek gol.
  const opposite=side=>side==='us'?'them':side==='them'?'us':null;
  function snapshot(g){
    const {us,them,phase,play,mallets,peer}=g,p=g.pucks[0];
    return {seed:peer.seed,frame:++peer.frame,us,them,phase,play,mallets,
      puck:{x:p.x,z:p.z,vx:p.vx,vz:p.vz,spin:p.spin,by:p.by,out:p.out,super:p.super},
      events:peer.events.splice(0)};
  }
  function receive(g,data,final=false){
    const peer=g?.peer;
    if(!peer||!data||data.seed!==peer.seed||g.phase==='end')return;
    if(!peer.guest){
      const m=data.input;
      if(final||!m||![m.x,m.z,m.v].every(Number.isFinite))return;
      const current=g.mallets.them;
      peer.target=m.idle?{x:current.x,z:current.z,v:1}:{x:clamp(-m.x,-W,W),z:clamp(-m.z,-L,0),v:clamp(m.v,1,3.4)};
      peer.ready=true;
      return;
    }
    const {frame,us,them,phase,play,mallets,puck,events}=data;
    const valid=m=>m&&[m.x,m.z,m.vx,m.vz].every(Number.isFinite);
    if(!Number.isSafeInteger(frame)||frame<=peer.frame||!Number.isFinite(play)||
      ![us,them].every(n=>Number.isInteger(n)&&n>=0&&n<=g.def.limit)||
      !(final?phase==='end':phase==='main'||phase==='gol')||
      (phase!=='main')!==(Math.max(us,them)===g.def.limit&&us!==them)||
      ![mallets?.us,mallets?.them].every(m=>valid(m)&&Number.isFinite(m.charge)&&m.charge>=0&&m.charge<=1)||
      !valid(puck)||!Number.isFinite(puck.spin)||!Number.isFinite(puck.out)||!Array.isArray(events))return;
    peer.frame=frame;peer.ready=true;
    g.us=them;g.them=us;g.play=play;g.phase=phase;
    const turn=m=>({x:-m.x,z:-m.z,vx:-m.vx,vz:-m.vz});
    Object.assign(g.mallets.us,turn(mallets.them),{charge:mallets.them.charge});
    Object.assign(g.mallets.them,turn(mallets.us),{charge:mallets.us.charge});
    Object.assign(g.pucks[0],turn(puck),{spin:puck.spin,by:opposite(puck.by),out:puck.out,super:puck.super});
    for(const e of events){
      if(!e||!['rail','hit','super','push','goal'].includes(e.type)||!Number.isFinite(e.x))continue;
      if(e.type==='goal'?!opposite(e.side):!Number.isFinite(e.z))continue;
      if((e.type==='rail'||e.type==='hit')&&(!Number.isFinite(e.v)||e.v<0||e.v>10))continue;
      g.events.push({...e,x:-e.x,z:-e.z,by:opposite(e.by),side:opposite(e.side)});
    }
  }
  if(typeof window==='undefined'){
    module.exports={campaign,match,duelMatch,step,think,goalX,goalW,bumperAt,deciding,newPuck,snapshot,receive,W,L,PR,MR,TIME};return;
  }
  /* ---------- Halaman ---------- */
  const S=window.Supis,T=window.THREE;
  let g,skin,clock,want,point,dash,callTime,shake,boom,boomColor,slow,zoom,mood,venueKey=-1,brain,glare;
  const shell=S.mount({id:ID,campaign,pausable:true,
    hud:[{id:'level',label:'Lawan',value:'1/50'},{id:'goals',label:'Gol',value:'0 : 0'},{id:'score',label:'Skor',value:0}],
    intro:{title:'Hoki Neon',text:'Geser pemukul, dorong keping ke gawang lawan.'},
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level,shell.duel),onPause(){
      point=null;held=null;
      if(g.peer&&!g.peer.guest)g.peer.ready=false;
    }
  });
  shell.net?.onData?.(data=>receive(g,data));
  shell.net?.listen(data=>receive(g,data,true));
  let renderer;
  try{renderer=new T.WebGLRenderer({antialias:devicePixelRatio<2,powerPreference:'high-performance'});}
  catch{shell.stage.textContent='WebGL tidak tersedia. Aktifkan akselerasi grafis di peramban.';return;}
  const still=()=>S.reducedMotion;
  const canvas=renderer.domElement;
  canvas.className='stage-canvas';canvas.style.cssText='--w:16;--h:10';
  canvas.setAttribute('aria-label','Meja hoki neon. Geser pemukul di setengah meja bagian bawah.');
  const make=(name,parent)=>{const n=document.createElement('div');n.className=name;(parent||shell.stage).append(n);return n;};
  shell.stage.append(canvas);
  const glareEl=make('hk-glare'),board=make('hk-board'),callout=make('hk-call'),tip=make('hk-tip');
  const meName=make('hk-name',board),mePoint=make('hk-point',board),foePoint=make('hk-point',board),foeName=make('hk-name',board);
  const meter=make('hk-meter'),bar=make('hk-bar',meter);
  meName.textContent='Kamu';
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.05,30);
  const flat=(color,more)=>new T.MeshBasicMaterial({color,...more});
  const lit=(color,shininess=50,more)=>new T.MeshPhongMaterial({color,shininess,specular:0x556688,...more});
  const add=(color,opacity=1,map=null)=>new T.MeshBasicMaterial({color,map,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const box=new T.BoxGeometry(),plane=new T.PlaneGeometry(1,1),disc=new T.CylinderGeometry(1,1,1,48),orb=new T.SphereGeometry(1,24,18);
  function mesh(geo,mat,x=0,y=0,z=0,w=1,h=1,d=1,parent=scene){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  function decal(mat,x,y,z,w,h,parent=scene,order=1){ // bidang rebah di atas meja
    const m=mesh(plane,mat,x,y,z,w,h,1,parent);m.rotation.x=-Math.PI/2;m.renderOrder=order;return m;
  }
  function texture(w,h){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    return {map,c:el.getContext('2d'),w,h};
  }
  const soft=texture(128,128);
  {
    const a=soft.c.createRadialGradient(64,64,0,64,64,64);
    a.addColorStop(0,'#ffffff');a.addColorStop(.25,'#ffffff90');a.addColorStop(.55,'#ffffff2c');a.addColorStop(1,'#ffffff00');
    soft.c.fillStyle=a;soft.c.fillRect(0,0,128,128);soft.map.needsUpdate=true;
  }
  const sun=new T.DirectionalLight(0xffffff,1.5),fill=new T.HemisphereLight(0xbfd0ff,0x30206a,1.25),near=new T.PointLight(0x2ff0ff,1.5,3.4,1.4),far=new T.PointLight(0xff3fa4,1.8,3.4,1.4);
  sun.position.set(-1,3,1.6);near.position.set(0,.6,1.1);far.position.set(0,.65,-.9);
  scene.add(sun,fill,near,far);

  /* ---------- Suasana lima arena ---------- */
  const moods=[
    {me:'#22e6ff',foe:'#ff2f9a',line:'#8f7bff',deep:'#0a0a2e',glass:'#141452',floor:'#0b0a26',bg:['#0a0626','#3a1670'],cloth:['#ff3fa4','#2ff0ff','#ffe14a','#8f6bff']},
    {me:'#3dffb0',foe:'#ffa51f',line:'#ff5fd0',deep:'#2a0a34',glass:'#4a1258',floor:'#1c0826',bg:['#240838','#b0307a'],cloth:['#ffb52e','#3dffb0','#ff5fd0','#ffffff']},
    {me:'#5fb8ff',foe:'#ff5a3c',line:'#ffd35a',deep:'#061c33',glass:'#0c3358',floor:'#061524',bg:['#020a18','#12507e'],cloth:['#ff7a3c','#5fb8ff','#ffd35a','#cfe6ff']},
    {me:'#6dfff0',foe:'#c86bff',line:'#ffffff',deep:'#10123e',glass:'#22337e',floor:'#0d1034',bg:['#0c0f3a','#4a6be0'],cloth:['#c86bff','#6dfff0','#ffffff','#7a9bff']},
    {me:'#ffd84a',foe:'#ff3f5e',line:'#a56bff',deep:'#0c0418',glass:'#260a4a',floor:'#0a0314',bg:['#05010e','#4a1290'],cloth:['#ffd84a','#ff3f5e','#a56bff','#5fe6ff']}
  ];
  const wall=texture(2048,512),floorTex=texture(1024,1024),top=texture(900,1500),spiral=texture(512,512),arrow=texture(128,256);
  const backdrop=mesh(plane,flat(0xffffff,{map:wall.map}),0,.12,-2.7,8,2,1);
  const ground=mesh(plane,flat(0xffffff,{map:floorTex.map}),0,-.55,-.2,7.4,7.4,1);ground.rotation.x=-Math.PI/2;
  function glowLine(c,color,width,blur,draw){
    c.save();c.strokeStyle=color;c.shadowColor=color;c.lineWidth=width;
    for(const b of [blur*2.4,blur]){c.shadowBlur=b;c.beginPath();draw();c.stroke();}
    c.shadowBlur=0;c.strokeStyle='#ffffffd0';c.lineWidth=width*.36;c.beginPath();draw();c.stroke();c.restore();
  }
  function paintWall(n){
    const c=wall.c,m=moods[n],w=2048,h=512,a=c.createLinearGradient(0,0,0,h);
    a.addColorStop(0,m.bg[0]);a.addColorStop(.7,m.bg[1]);a.addColorStop(1,m.floor);
    c.fillStyle=a;c.fillRect(0,0,w,h);
    if(n===0){
      for(let i=0;i<34;i++){ // mesin arkade dan papan neon
        const x=i*62,y=150+i*37%70,col=m.cloth[i%4];
        c.fillStyle='#0c0828';c.fillRect(x,y,52,h);c.fillStyle='#1c1450';c.fillRect(x+3,y+4,46,h);
        const s=c.createLinearGradient(0,y+34,0,y+80);s.addColorStop(0,col);s.addColorStop(1,'#1a1048');c.fillStyle=s;c.fillRect(x+7,y+34,38,44);
        c.fillStyle='#ffffffcc';for(let k=0;k<6;k++)c.fillRect(x+10+(k*13+i*7)%30,y+38+(k*11+i*5)%34,4,4);
        c.fillStyle=col;c.fillRect(x+5,y+8,42,16);
      }
      for(let i=0;i<11;i++)glowLine(c,m.cloth[(i+1)%4],6,14,()=>{const x=80+i*190,y=76;if(i%3===0)c.rect(x,y-36,110,50);else if(i%3===1)c.arc(x+50,y-8,32,0,7);else{c.moveTo(x,y+20);c.lineTo(x+46,y-46);c.lineTo(x+92,y+20);c.closePath();}});
    }else if(n===1){
      for(let i=0;i<30;i++){const x=(i*271)%w,y=60+(i*97)%330,r=26+i%4*20;glowLine(c,m.cloth[i%4],7,16,()=>c.arc(x,y,r,0,7));c.fillStyle=m.cloth[i%4]+'40';c.beginPath();c.arc(x,y,r*.6,0,7);c.fill();}
      for(let i=0;i<64;i++){c.fillStyle=i%2?'#ffe58a':'#ff8fe0';c.beginPath();c.arc(i*33,398+Math.sin(i*.5)*18,7,0,7);c.fill();}
    }else if(n===2){
      for(let i=0;i<300;i++){c.fillStyle=i%4?'#ffffff90':'#a8dcff';const r=1+i%3;c.fillRect(i*613%w,i*i*17%360,r,r);}
      const p=c.createRadialGradient(1260,150,10,1300,190,150);p.addColorStop(0,'#ffd9a0');p.addColorStop(.6,'#d8683a');p.addColorStop(1,'#5a1c2c');c.fillStyle=p;c.beginPath();c.arc(1300,190,128,0,7);c.fill();
      c.strokeStyle='#ffe3b8b0';c.lineWidth=12;c.beginPath();c.ellipse(1300,190,220,36,-.24,0,7);c.stroke();
      for(let i=0;i<9;i++){const x=i*256;c.fillStyle='#0a1a30';c.beginPath();c.moveTo(x-34,0);c.lineTo(x+34,0);c.lineTo(x+18,h);c.lineTo(x-18,h);c.fill();glowLine(c,i%2?'#5fb8ff':'#ffd35a',5,12,()=>{c.moveTo(x,30);c.lineTo(x,h);});}
      for(const x of [560,1700]){c.fillStyle='#cfe0f2';c.beginPath();c.ellipse(x,260,110,30,0,0,7);c.fill();c.fillStyle='#4f86b8';c.beginPath();c.ellipse(x+30,240,44,24,0,0,7);c.fill();c.fillStyle='#ff7a3c';c.beginPath();c.moveTo(x-100,250);c.lineTo(x-170,220);c.lineTo(x-170,300);c.lineTo(x-100,272);c.fill();}
    }else if(n===3){
      for(let k=0;k<2;k++)for(let i=0;i<30;i++){
        const x=i*72+k*30,hh=130+(i*i*37+k*90)%230,l=20+i%3*12,y=h-hh+k*50,tone=k?['#8ea6ff','#4a5fd0','#cfe0ff']:['#4a5cc0','#2c3890','#7f97f0'];
        c.fillStyle=tone[0];c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+50);c.lineTo(x+l,h);c.lineTo(x,h);c.fill();
        c.fillStyle=tone[1];c.beginPath();c.moveTo(x,y);c.lineTo(x-l,y+66);c.lineTo(x-l,h);c.lineTo(x,h);c.fill();
        c.fillStyle=tone[2]+'90';c.beginPath();c.moveTo(x,y);c.lineTo(x+l*.34,y+60);c.lineTo(x+l*.2,h);c.lineTo(x,h);c.fill();
      }
      for(const [r,q] of [[190,10],[150,6]])glowLine(c,'#a8f4ff',q,26,()=>c.arc(1024,300,r,Math.PI,0));
      const p=c.createRadialGradient(1024,300,10,1024,300,160);p.addColorStop(0,'#ffffffc0');p.addColorStop(.5,'#c86bff80');p.addColorStop(1,'#c86bff00');c.fillStyle=p;c.fillRect(860,140,328,330);
    }else{
      for(let i=0;i<520;i++){c.fillStyle=['#ffffffa0','#ffd84a90','#c9a0ff90'][i%3];const r=1+i%3;c.fillRect(i*613%w,i*i*19%h,r,r);}
      for(const [cx,cy,s,col] of [[1024,210,1.5,'#ffd6ff'],[300,150,.7,'#a8e8ff'],[1760,170,.8,'#ffd84a']])for(let k=0;k<260;k++){
        const t=k/260,a=t*9+(k%2)*Math.PI,r=t*230*s;
        c.fillStyle=k%5===0?'#ffffff':col+(t<.5?'70':'38');c.beginPath();c.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.42,(1-t)*17*s+2,0,7);c.fill();
      }
    }
    const f=c.createLinearGradient(0,330,0,h);f.addColorStop(0,m.floor+'00');f.addColorStop(1,m.floor);c.fillStyle=f;c.fillRect(0,330,w,h);
    wall.map.needsUpdate=true;
  }
  function paintFloor(n){
    const c=floorTex.c,m=moods[n],k=1024;
    c.fillStyle=m.floor;c.fillRect(0,0,k,k);
    c.lineWidth=2;
    for(let i=0;i<=32;i++){c.strokeStyle=i%4?m.line+'2c':m.line+'70';c.beginPath();c.moveTo(i*32,0);c.lineTo(i*32,k);c.moveTo(0,i*32);c.lineTo(k,i*32);c.stroke();}
    for(const [y,col] of [[620,m.me],[410,m.foe]]){const a=c.createRadialGradient(512,y,40,512,y,330);a.addColorStop(0,col+'c0');a.addColorStop(.5,col+'3c');a.addColorStop(1,col+'00');c.fillStyle=a;c.fillRect(0,0,k,k);}
    const v=c.createRadialGradient(512,520,260,512,520,540);v.addColorStop(0,m.floor+'00');v.addColorStop(1,m.floor);c.fillStyle=v;c.fillRect(0,0,k,k);
    floorTex.map.needsUpdate=true;
  }
  function paintTable(n){
    const c=top.c,m=moods[n],w=900,h=1500,px=w/(W*2),pz=h/(L*2),X=x=>w/2+x*px,Z=z=>h/2+z*pz;
    const a=c.createLinearGradient(0,0,0,h);a.addColorStop(0,m.glass);a.addColorStop(.5,m.deep);a.addColorStop(1,m.glass);
    c.fillStyle=a;c.fillRect(0,0,w,h);
    for(const [z,col] of [[1,m.me],[-1,m.foe]]){const b=c.createRadialGradient(X(0),Z(z),20,X(0),Z(z),700);b.addColorStop(0,col+'86');b.addColorStop(.5,col+'2a');b.addColorStop(1,col+'00');c.fillStyle=b;c.fillRect(0,0,w,h);}
    c.fillStyle='#ffffff26';for(let y=0;y<=50;y++)for(let x=0;x<=30;x++){c.beginPath();c.arc(x*30,y*30,2.1,0,7);c.fill();} // lubang udara
    if(n===3){c.strokeStyle='#ffffff16';c.lineWidth=3;for(let i=0;i<26;i++){c.beginPath();c.moveTo(i*173%w,0);c.lineTo(i*311%w,h);c.stroke();}}
    if(n===4)for(let i=0;i<240;i++){c.fillStyle=i%3?'#ffffff60':'#ffd84a70';c.fillRect(i*337%w,i*i*23%h,1+i%4,1+i%4);}
    if(n===2)for(const s of [1,-1]){c.strokeStyle=(s>0?m.me:m.foe)+'50';c.lineWidth=5;for(let i=0;i<5;i++){c.beginPath();c.moveTo(X(-.5),Z(s*(.45+i*.1)));c.lineTo(X(-.38),Z(s*(.39+i*.1)));c.moveTo(X(.5),Z(s*(.45+i*.1)));c.lineTo(X(.38),Z(s*(.39+i*.1)));c.stroke();}}
    glowLine(c,m.line,9,20,()=>{c.moveTo(0,h/2);c.lineTo(w,h/2);});
    glowLine(c,m.line,9,20,()=>c.arc(w/2,h/2,.19*px,0,7));
    c.fillStyle=m.line;c.beginPath();c.arc(w/2,h/2,13,0,7);c.fill();
    glowLine(c,m.me,8,20,()=>c.arc(w/2,h,.33*px,Math.PI,0));glowLine(c,m.foe,8,20,()=>c.arc(w/2,0,.33*px,0,Math.PI));
    for(const s of [1,-1])for(const x of [-.36,.36])glowLine(c,(s>0?m.me:m.foe)+'c0',5,12,()=>c.arc(X(x),Z(s*.5),.075*px,0,7));
    const g2=c.createLinearGradient(0,0,w,h);g2.addColorStop(.28,'#ffffff00');g2.addColorStop(.36,'#ffffff14');g2.addColorStop(.42,'#ffffff05');g2.addColorStop(.5,'#ffffff12');g2.addColorStop(.56,'#ffffff00');
    c.fillStyle=g2;c.fillRect(0,0,w,h);
    top.map.needsUpdate=true;
  }
  {
    const c=spiral.c;c.translate(256,256);
    for(let k=0;k<4;k++){c.rotate(Math.PI/2);c.beginPath();for(let i=0;i<=60;i++){const t=i/60,a=t*4.4,r=t*250;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}for(let i=60;i>=0;i--){const t=i/60,a=t*4.4+.62*(1-t*.55),r=t*250;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
      const q=c.createRadialGradient(0,0,10,0,0,250);q.addColorStop(0,'#ffffff');q.addColorStop(.45,'#ffffff90');q.addColorStop(1,'#ffffff00');c.fillStyle=q;c.fill();}
    spiral.map.needsUpdate=true;
    const d=arrow.c;d.strokeStyle='#fff';d.lineWidth=17;d.lineJoin='round';d.lineCap='round';
    for(let i=0;i<4;i++){d.globalAlpha=.35+i*.2;d.beginPath();d.moveTo(26,60+i*56);d.lineTo(64,22+i*56);d.lineTo(102,60+i*56);d.stroke();}
    arrow.map.needsUpdate=true;
  }

  /* ---------- Meja ---------- */
  const surface=mesh(plane,flat(0xffffff,{map:top.map}),0,0,0,W*2,L*2,1);surface.rotation.x=-Math.PI/2;
  const hull=lit(0x161a3c,70),rim=lit(0x2a3268,90);
  mesh(box,hull,0,-.14,0,W*2+.2,.22,L*2+.2);mesh(box,hull,0,-.38,0,.7,.34,1.3);
  const RAIL=.055,SEG=11,sideSeg=[];
  for(const x of [-1,1])mesh(box,rim,x*(W+RAIL/2+.006),.006,0,RAIL,.07,L*2+.12);
  const strip=new T.InstancedMesh(box,flat(0xffffff),SEG*2+4);strip.frustumCulled=false;scene.add(strip);
  const halo=new T.InstancedMesh(plane,add(0xffffff,.62,soft.map),SEG*2);halo.frustumCulled=false;halo.renderOrder=2;scene.add(halo);
  const dummy=new T.Object3D(),tint=new T.Color(),tint2=new T.Color();
  for(let i=0;i<SEG*2;i++)sideSeg.push({x:i%2?1:-1,z:((i>>1)-(SEG-1)/2)*(L*2/SEG),lit:0});
  const ends=[1,-1].map(s=>({s,bars:[mesh(box,rim),mesh(box,rim)],posts:[mesh(orb,flat(0xffffff)),mesh(orb,flat(0xffffff))],
    slot:mesh(box,flat(0x05030f)),gate:mesh(plane,add(0xffffff,.9,soft.map)),carpet:decal(add(0xffffff,.55,soft.map),0,.003,s*.96,.6,.34),flash:0}));
  // Bumper, jalur kilat, pusaran, magnet.
  const bumpers=Array.from({length:4},()=>{
    const o=new T.Group();scene.add(o);
    mesh(disc,lit(0x1a1440,90),0,.02,0,1,.045,1,o);
    const ring=mesh(new T.TorusGeometry(.9,.12,10,40),flat(0xffffff),0,.045,0,1,1,.022/.12,o);ring.rotation.x=Math.PI/2;ring.scale.set(1,1,.2);
    const cap2=mesh(disc,lit(0xffffff,90),0,.05,0,.62,.02,.62,o),glow=decal(add(0xffffff,.8,soft.map),0,.004,0,4.6,4.6,o,2);
    return {o,ring,cap2,glow,flash:0};
  });
  const pads=[-1,1].map(x=>decal(add(0xffffff,.8,arrow.map),x*.45,.003,0,.15,.4));
  const swirl=decal(add(0xffffff,.8,spiral.map),0,.004,0,1,1),pit=decal(flat(0x02000a,{map:soft.map,transparent:true,depthWrite:false}),0,.005,0,.4,.4,scene,3);
  const magnets=Array.from({length:2},()=>[0,1,2].map(()=>{const m=mesh(new T.RingGeometry(.9,1,48),add(0xffffff));m.rotation.x=-Math.PI/2;m.renderOrder=2;return m;}));

  /* ---------- Penonton dan lampu ---------- */
  const FANS=S.bot?0:84,crowd=new T.InstancedMesh(new T.CapsuleGeometry(.085,.16,3,8),lit(0xffffff,12),Math.max(1,FANS)),faces=new T.InstancedMesh(new T.SphereGeometry(.07,10,8),lit(0xffffff,12),Math.max(1,FANS)),sticks=new T.InstancedMesh(box,flat(0xffffff),Math.max(1,FANS));
  for(const m of [crowd,faces,sticks]){m.frustumCulled=false;m.visible=FANS>0;scene.add(m);}
  const seats=Array.from({length:FANS},(_,i)=>{const s=i%2?1:-1,row=Math.floor(i/2)%3,k=Math.floor(i/6);return [s*(1.02+row*.2+k*.012),row,-1.75+k*.15+(row%2)*.07];});
  const cone=texture(4,64);{const a=cone.c.createLinearGradient(0,0,0,64);a.addColorStop(0,'#ffffff');a.addColorStop(1,'#000000');cone.c.fillStyle=a;cone.c.fillRect(0,0,4,64);cone.map.needsUpdate=true;}
  const beams=[-1,1,-.45,.45].map((x,i)=>{const m=mesh(new T.ConeGeometry(.34,1.9,24,1,true),add(0xffffff,.16,cone.map),x*1.5,.45,-2);m.userData.x=x;m.userData.i=i;return m;});
  const motes=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({map:soft.map,size:.035,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.8}));
  motes.geometry.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:240},(_,i)=>{const k=Math.floor(i/3);return i%3===0?Math.sin(k*12.9)*1.9:i%3===1?Math.abs(Math.sin(k*7.7))*.8:Math.sin(k*4.1)*1.7-.3;}),3));
  scene.add(motes);

  /* ---------- Pemukul dan keping ---------- */
  const profile=(...p)=>new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x*MR,y*MR)),44);
  const bodyGeo=profile([0,.02],[.98,.02],[1,.1],[1,.34],[.93,.46],[.72,.5],[.5,.44],[.42,.5],[.4,.9],[.46,1.12],[.42,1.28],[.28,1.36],[0,1.38]);
  function pusher(){
    const o=new T.Group(),mat=lit(0xffffff,110),ringMat=flat(0xffffff),art=texture(192,192),face=flat(0xffffff,{map:art.map});
    scene.add(o);mesh(bodyGeo,mat,0,0,0,1,1,1,o);
    const ring=mesh(new T.TorusGeometry(MR*.86,MR*.07,10,48),ringMat,0,MR*.49,0,1,1,1,o);ring.rotation.x=Math.PI/2;
    const cap2=mesh(new T.CircleGeometry(MR*.4,32),face,0,MR*1.385,0,1,1,1,o);cap2.rotation.x=-Math.PI/2;
    const glow=decal(add(0xffffff,.85,soft.map),0,.004,0,MR*6,MR*6,o,2),charge=mesh(new T.RingGeometry(MR*1.2,MR*1.34,48),add(0xffffff,.9),0,.006,0,1,1,1,o);charge.rotation.x=-Math.PI/2;charge.renderOrder=3;
    o.wear=s=>{mat.color.set(s.body);mat.emissive.set(s.body).multiplyScalar(.35);ringMat.color.set(s.glow);glow.material.color.set(s.glow);charge.material.color.set(s.glow);
      const c=art.c;c.save();c.setTransform(1,0,0,1,96,96);s.emblem(c,96,s);c.restore();art.map.needsUpdate=true;};
    o.glow=glow;o.charge=charge;return o;
  }
  const myMallet=pusher(),foeMallet=pusher();
  const SLOTS=3,TRAIL=26;
  const discs=Array.from({length:SLOTS},(_,k)=>{
    const o=new T.Group();scene.add(o);
    const col=['#ffe14a','#6dffb0','#ff8fe8'][k];
    mesh(disc,lit(0xffffff,100,{emissive:0x777777}),0,.014,0,PR,.024,PR,o);
    const ring=mesh(new T.TorusGeometry(PR*.8,PR*.13,8,40),flat(col),0,.027,0,1,1,1,o);ring.rotation.x=Math.PI/2;
    const star=mesh(new T.CircleGeometry(PR*.36,5),flat(col),0,.0275,0,1,1,1,o);star.rotation.x=-Math.PI/2;
    const glow=decal(add(col,.95,soft.map),0,.004,0,PR*8,PR*8,o,3);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(TRAIL*6),3));geo.setAttribute('color',new T.BufferAttribute(new Float32Array(TRAIL*6),3));
    geo.setIndex(Array.from({length:(TRAIL-1)*6},(_,i)=>Math.floor(i/6)*2+[0,1,2,1,3,2][i%6]));
    const ribbon=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
    ribbon.frustumCulled=false;ribbon.renderOrder=3;scene.add(ribbon);
    return {o,ring,star,glow,geo,ribbon,col,path:[],ref:null};
  });

  /* ---------- Lawan robot ---------- */
  const bot=new T.Group();scene.add(bot);
  const shellMat=lit(0x3a4478,90),jointMat=lit(0x14183a,60),lampMat=flat(0xff2f9a),visor=texture(256,128);
  const cap3=new T.CapsuleGeometry(1,1,6,20);
  const chest=mesh(cap3,shellMat,0,-.08,0,.17,.13,.12,bot),core=mesh(orb,lampMat,0,-.05,.115,.045,.045,.02,bot);
  const collar=mesh(new T.TorusGeometry(.1,.022,10,32),lampMat,0,.115,0,1,1,1,bot);collar.rotation.x=Math.PI/2;
  const head=new T.Group();head.position.set(0,.25,.02);bot.add(head);
  mesh(orb,shellMat,0,0,0,.145,.125,.13,head);
  const glass=mesh(new T.SphereGeometry(1,28,18,Math.PI*.2,Math.PI*.6,Math.PI*.3,Math.PI*.4),flat(0xffffff,{map:visor.map}),0,0,.006,.15,.128,.135,head);
  const ears=[-1,1].map(s=>{const m=mesh(disc,lampMat,s*.146,0,0,.042,.022,.042,head);m.rotation.z=Math.PI/2;return m;});
  const crests=[
    [mesh(box,jointMat,0,.15,0,.012,.09,.012,head),mesh(orb,lampMat,0,.205,0,.024,.024,.024,head)],
    [-1,1].map(s=>{const m=mesh(new T.ConeGeometry(.032,.13,10),lampMat,s*.085,.14,0,1,1,1,head);m.rotation.z=-s*.4;return m;}),
    [mesh(box,lampMat,0,.12,-.02,.026,.06,.2,head)],
    [mesh(disc,jointMat,0,.095,0,.15,.02,.15,head),mesh(disc,jointMat,0,.14,0,.09,.09,.09,head)],
    [-1,0,1].map(s=>{const m=mesh(new T.ConeGeometry(.02,.1+.03*(s===0),6),jointMat,s*.05,.15,0,1,1,1,head);m.rotation.z=-s*.35;return m;})
  ];
  const crown=new T.Group();head.add(crown);
  {
    const gold=lit(0xffc62e,120,{emissive:0x6a4300,side:T.DoubleSide});
    mesh(new T.CylinderGeometry(.115,.1,.05,20,1,true),gold,0,.115,0,1,1,1,crown);
    for(let i=0;i<7;i++){const a=i*TAU/7;mesh(new T.ConeGeometry(.024,.08,5),gold,Math.sin(a)*.108,.17,Math.cos(a)*.108,1,1,1,crown);}
  }
  const arms=[0,1,2,3].map(i=>mesh(disc,i%2?shellMat:jointMat)),elbows=[0,1].map(()=>mesh(orb,lampMat,0,0,0,.034,.034,.034)),shoulders=[0,1].map(()=>mesh(orb,shellMat,0,0,0,.066,.066,.066)),hand=mesh(orb,shellMat,0,0,0,.042,.036,.042);
  const up=new T.Vector3(0,1,0),va=new T.Vector3(),vb=new T.Vector3(),vm=new T.Vector3(),vd=new T.Vector3();
  function bone(m,a,b,r){vd.subVectors(b,a);const n=vd.length()||.001;m.position.addVectors(a,b).multiplyScalar(.5);m.scale.set(r,n,r);m.quaternion.setFromUnitVectors(up,vd.divideScalar(n));}
  let faceKey='';
  function paintFace(look,lookX,blink){
    const key=look+Math.round(lookX*8)+blink+(g.def.level||0);
    if(key===faceKey)return;
    faceKey=key;
    const c=visor.c,col=g.def.boss?'#ffe14a':moods[g.def.chapter].foe;
    c.fillStyle='#05040f';c.fillRect(0,0,256,128);c.fillStyle=col+'24';for(let y=0;y<128;y+=6)c.fillRect(0,y,256,2);
    c.strokeStyle=c.fillStyle=col;c.lineWidth=11;c.lineCap='round';c.lineJoin='round';c.shadowColor=col;c.shadowBlur=12;
    for(const s of [-1,1]){
      const x=128+s*40+lookX*16,y=62;c.beginPath();
      if(blink){c.moveTo(x-15,y);c.lineTo(x+15,y);c.stroke();}
      else if(look==='senang'){c.moveTo(x-16,y+8);c.lineTo(x,y-10);c.lineTo(x+16,y+8);c.stroke();}
      else if(look==='sedih'){c.moveTo(x-13,y-9);c.lineTo(x+13,y+11);c.moveTo(x+13,y-9);c.lineTo(x-13,y+11);c.stroke();}
      else if(look==='marah'){c.moveTo(x-18,y-14+s*8);c.lineTo(x+18,y-14-s*8);c.stroke();c.beginPath();c.arc(x,y+7,10,0,7);c.fill();}
      else{c.roundRect(x-10,y-17,20,34,10);c.fill();}
    }
    c.shadowBlur=0;visor.map.needsUpdate=true;
  }

  /* ---------- Percikan dan gelombang ---------- */
  const BITS=150,sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),flat(0xffffff),BITS);sparks.frustumCulled=false;scene.add(sparks);
  const bits=Array.from({length:BITS},()=>({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,flat:0}));
  let bitAt=0,noise=1;
  const wild=()=>(noise=noise*16807%2147483647)/2147483647; // acak hiasan, terpisah dari acak permainan
  function burst(x,z,count,speed,colors,size=.007,life=.5,lift=1){
    if(still())count=Math.ceil(count/6);
    for(let i=0;i<count;i++){
      const k=bitAt++%BITS,a=wild()*TAU,v=speed*(.25+wild()*.75);
      Object.assign(bits[k],{x,y:.02,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:lift*wild()*speed*.8,life:life*(.5+wild()*.7),size:size*(.6+wild())});
      sparks.setColorAt(k,tint.set(colors[i%colors.length]));
    }
    sparks.instanceColor.needsUpdate=true;
  }
  for(let i=0;i<BITS;i++)sparks.setColorAt(i,tint.set('#ffffff'));
  const waves=Array.from({length:8},()=>{const m=mesh(new T.RingGeometry(.86,1,56),add(0xffffff));m.rotation.x=-Math.PI/2;m.renderOrder=4;m.visible=false;m.life=0;return m;});
  let waveAt=0;
  function wave(x,z,color,size,speed=2.4){const m=waves[waveAt++%8];m.life=1;m.size=size;m.speed=speed;m.position.set(x,.008,z);m.material.color.set(color);}

  /* ---------- Berganti arena ---------- */
  function venue(n){
    if(venueKey===n)return;
    venueKey=n;const m=moods[n];
    paintWall(n);paintFloor(n);paintTable(n);
    near.color.set(m.me);far.color.set(m.foe);rim.color.set(m.glass).multiplyScalar(1.5);hull.color.set(m.deep).multiplyScalar(1.8);
    lampMat.color.set(m.foe);swirl.material.color.set(m.line);
    beams.forEach((b,i)=>b.material.color.set(m.cloth[i%4]));motes.material.color.set(m.line);
    for(let i=0;i<FANS;i++){
      crowd.setColorAt(i,tint.set(m.cloth[(i*5+(i>>3))%4]).lerp(tint2.set(m.deep),.72));
      faces.setColorAt(i,tint.set(['#8a5236','#c98a5e','#efb98a','#a3653f'][(i*3+(i>>2))%4]).lerp(tint2.set(m.deep),.5));
      sticks.setColorAt(i,tint.set(m.cloth[(i*7+(i>>2))%4]));
    }
    if(FANS)for(const x of [crowd,faces,sticks])x.instanceColor.needsUpdate=true;
  }
  const foeSkin={emblem(c,r,s){
    const a=c.createRadialGradient(0,0,r*.1,0,0,r);a.addColorStop(0,'#ffffff');a.addColorStop(.3,s.glow);a.addColorStop(1,s.body);c.fillStyle=a;c.fillRect(-r,-r,r*2,r*2);
    c.strokeStyle='#ffffffd0';c.lineWidth=r*.1;c.beginPath();
    const n=g.def.boss?8:3+(g.def.level||1)%4;for(let i=0;i<=n;i++)c.lineTo(Math.cos(i*TAU/n)*r*.6,Math.sin(i*TAU/n)*r*.6);c.stroke();}};
  function wear(){skin=S.skins.data(ID);myMallet.wear(skin);}
  document.addEventListener('supis:skin',()=>{if(g)wear();});
  function dress(){
    const d=g.def,m=moods[d.chapter],i=(d.level||1)-1;
    for(const part of [bot,...arms,...elbows,...shoulders,hand])part.visible=!g.peer;
    foeMallet.wear({...foeSkin,body:'#'+tint.set(m.foe).multiplyScalar(.42).getHexString(),glow:d.boss?'#ffd84a':m.foe});
    shellMat.color.set(['#4a5590','#8a93b8','#2c3568','#7a4a86','#3f7a86','#a8703c'][(i*5+d.chapter)%6]);
    if(d.boss)shellMat.color.set(['#a01e62','#c25a12','#a83018','#6a2ab8','#8a1230'][d.chapter]);
    crests.forEach((l,k)=>l.forEach(x=>{x.visible=!d.boss&&k===i%5;}));crown.visible=d.boss;
    bot.scale.setScalar(d.boss?1.1:1);faceKey='';
  }
  function hud(){
    if(!g.def.duel){shell.setHud('level',g.def.level+'/50');shell.setHud('goals',g.us+' : '+g.them);shell.setHud('score',g.score);}
    mePoint.textContent=g.us;foePoint.textContent=g.them;foeName.textContent=g.def.name;board.dataset.final=deciding(g)?'ya':'';
  }
  function reset(level,duel){
    g=duel?.active?duelMatch(duel,shell.net):match(level);
    clock=callTime=shake=boom=slow=zoom=dash=glare=0;boomColor='#fff';mood={look:'',time:0};point=held=null;want={x:0,z:.7,v:2};
    brain={t:0,x:0,z:.7,v:1,strike:0,miss:0};
    for(const b of bits)b.life=0;for(const w of waves)w.life=0;for(const s of sideSeg)s.lit=0;for(const e of ends)e.flash=0;for(const b of bumpers)b.flash=0;for(const d of discs){d.ref=null;d.path=[];}
    const m=moods[g.def.chapter];board.style.setProperty('--me',m.me);board.style.setProperty('--foe',m.foe);meter.style.setProperty('--me',m.me);
    venue(g.def.chapter);dress();wear();hud();say('');
  }
  function say(text,tone='',time=1){
    callout.textContent=text;callout.dataset.tone=tone;callTime=text?time:0;
    callout.classList.remove('is-on');if(text){void callout.offsetWidth;callout.classList.add('is-on');}
  }

  /* ---------- Menggambar ---------- */
  function put(m,i,x,y,z,w,h,d,rx=0,ry=0,rz=0){dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}
  function drawTable(dt){
    const m=moods[g.def.chapter],t=still()?0:clock,party=boom>0&&!still();
    sideSeg.forEach((s,i)=>{
      s.lit=Math.max(0,s.lit-dt*3);
      const base=s.z>0?m.me:m.foe,run=party?.5+.5*Math.sin(clock*22-s.z*7):0;
      tint.set(base).lerp(tint2.set('#ffffff'),Math.min(1,s.lit*.9+run*.4));
      put(strip,i,s.x*(W+.004),.028,s.z,.014,.02,L*2/SEG+.001);strip.setColorAt(i,tint);
      halo.setColorAt(i,tint2.copy(tint).multiplyScalar(.34+s.lit*.8+run*.4));
      put(halo,i,s.x*(W-.012),.005,s.z,.17+s.lit*.16,.34,1,-Math.PI/2);
    });
    ends.forEach((e,k)=>{
      const s=e.s,gx=goalX(g,s),w=goalW(g,s),col=s>0?m.me:m.foe;
      e.flash=Math.max(0,e.flash-dt*1.1);
      [[-W-RAIL,gx-w],[gx+w,W+RAIL]].forEach(([a,b],i)=>{
        const c=(a+b)/2,len=Math.max(.001,b-a);
        e.bars[i].position.set(c,.006,s*(L+RAIL/2+.006));e.bars[i].scale.set(len,.07,RAIL);
        const j=SEG*2+k*2+i,p=i?gx+w:gx-w,q=i?W:-W;
        put(strip,j,(p+q)/2,.028,s*(L+.004),Math.abs(q-p),.02,.014);strip.setColorAt(j,tint.set(col));
        e.posts[i].position.set(p,.03,s*(L+.012));e.posts[i].scale.setScalar(.021);e.posts[i].material.color.set('#ffffff');
      });
      e.slot.position.set(gx,-.004,s*(L+.05));e.slot.scale.set(w*2,.02,.1);
      e.gate.position.set(gx,.04,s*(L+.03));e.gate.scale.set(w*2.5,.2+e.flash*.8,1);e.gate.material.color.set(col);e.gate.material.opacity=.7+.2*Math.sin(t*3+k*2)+e.flash;
      e.carpet.position.x=gx;e.carpet.scale.set(w*3,.36+e.flash*.8,1);e.carpet.material.color.set(col);e.carpet.material.opacity=.42+.12*Math.sin(t*3+k*2)+e.flash*.6;
    });
    strip.instanceMatrix.needsUpdate=halo.instanceMatrix.needsUpdate=strip.instanceColor.needsUpdate=halo.instanceColor.needsUpdate=true;
    bumpers.forEach((b,i)=>{
      b.o.visible=i<g.def.bumpers.length;if(!b.o.visible)return;
      const q=bumperAt(g,i),wildOn=g.cast.on>0&&g.cast.move===1,col=wildOn?'#ff4a3c':m.cloth[i%4];
      b.flash=Math.max(0,b.flash-dt*3.4);const r=q.r*(1+b.flash*.12);
      b.o.position.set(q.x,0,q.z);b.o.scale.set(r,1+b.flash*.5,r);
      tint.set(col).lerp(tint2.set('#ffffff'),b.flash);b.ring.material.color.copy(tint);b.cap2.material.color.copy(tint);b.cap2.material.emissive.copy(tint).multiplyScalar(.45+b.flash*.5);
      b.glow.material.color.set(col);b.glow.material.opacity=.55+b.flash*.45+.1*Math.sin(t*4+i);
    });
    pads.forEach((p,i)=>{p.visible=g.def.boost;p.material.color.set(m.cloth[2]);p.material.opacity=.5+.35*Math.sin(t*6);p.scale.y=(i?1:-1)*.4;});
    const hole=g.cast.on>0&&g.cast.move===4,pull=hole||g.def.vortex>0;
    swirl.visible=pull;pit.visible=pull;
    if(pull){const r=hole?1.12:.74;swirl.scale.set(r,r,1);swirl.rotation.z=-clock*(hole?5:1.5);swirl.material.opacity=hole?1:.62;swirl.material.color.set(hole?'#ff5f8a':m.line);pit.scale.setScalar(hole?.42:.2);}
    magnets.forEach((list,i)=>list.forEach((r,k)=>{
      const q=g.def.magnets[i];r.visible=Boolean(q);if(!q)return;
      const u=1-((t*.7+k/3)%1);r.position.set(q[0],.005,q[1]);r.scale.setScalar(.04+u*.3);r.material.opacity=(1-u)*.9;r.material.color.set(i?m.me:m.foe);
    }));
  }
  function drawPucks(dt){
    for(const d of discs)if(d.ref&&!g.pucks.includes(d.ref)){d.ref=null;d.path=[];}
    for(const p of g.pucks)if(!discs.some(d=>d.ref===p)){const d=discs.find(q=>!q.ref);if(d){d.ref=p;d.path=[];}}
    const ice=skin.id==='safir',active=shell.state==='playing';
    for(const d of discs){
      const p=d.ref,show=Boolean(p&&!(p.out>0));
      d.o.visible=show;
      if(!show)d.path=[];
      if(show){
        const v=Math.hypot(p.vx,p.vz),color=p.super?'#ff5a1f':p.by==='us'?skin.glow:p.by==='them'?moods[g.def.chapter].foe:d.col;
        d.o.position.set(p.x,Math.abs(p.z)>L?-.01:.003,p.z);d.star.rotation.z=p.spin;
        d.glow.material.color.set(color);d.glow.scale.setScalar(PR*(6.5+Math.min(3,v)*1.8+(p.super?4:0)));
        d.ring.material.color.set(p.super?'#ffb02e':d.col);
        if(active||!d.path.length){d.path.unshift([p.x,p.z,color]);if(d.path.length>TRAIL)d.path.pop();}
        if(active&&!still()&&(p.super&&wild()<.6||ice&&p.by==='us'&&v>.7&&wild()<.36))burst(p.x,p.z,1,.18,p.super?['#ff7a1a','#ffd24a']:['#ffffff','#a8ecff'],ice&&!p.super?.012:.009,.75,.5);
      }
      const pos=d.geo.attributes.position.array,col=d.geo.attributes.color.array;
      for(let i=0;i<TRAIL;i++){
        const n=d.path.length,q=n?d.path[Math.min(i,n-1)]:[0,0,'#000000'],r=n?d.path[Math.min(i+1,n-1)]:q,u=1-i/(TRAIL-1);
        const dx=r[0]-q[0],dz=r[1]-q[1],len=Math.hypot(dx,dz)||1,w=PR*.92*u,nx=-dz/len*w,nz=dx/len*w,k=n&&len<1?u*u*.75:0;
        pos.set([q[0]+nx,.009,q[1]+nz,q[0]-nx,.009,q[1]-nz],i*6);
        tint.set(q[2]);col.set([tint.r*k,tint.g*k,tint.b*k,tint.r*k,tint.g*k,tint.b*k],i*6);
      }
      d.geo.attributes.position.needsUpdate=d.geo.attributes.color.needsUpdate=true;
    }
  }
  function drawFoe(dt){
    const m=g.mallets.them,t=still()?0:clock;
    let nearest=g.pucks.find(p=>!(p.out>0))||{x:0,z:0,vz:0};for(const p of g.pucks)if(!(p.out>0)&&p.z<nearest.z)nearest=p;
    mood.time=Math.max(0,mood.time-dt);
    const look=mood.time>0?mood.look:g.cast.call!==undefined||g.cast.on>0?'marah':'';
    const happy=look==='senang',sad=look==='sedih';
    bot.position.x+=(m.x*.45-bot.position.x)*(1-Math.exp(-dt*7));
    bot.position.y=(g.def.boss?-.02:.01)+Math.sin(t*2)*.008+(happy?Math.abs(Math.sin(t*10))*.06:0)-(sad?.035:0);bot.position.z=-L-.31;
    chest.rotation.z=(m.x-bot.position.x)*-.35;
    head.rotation.set(sad?.42:.16,clamp((nearest.x-bot.position.x)*.9,-.7,.7),happy?Math.sin(t*10)*.2:0);
    paintFace(look,clamp((nearest.x-bot.position.x)*1.4,-1,1),!look&&!still()&&clock%3.7<.12);
    foeMallet.position.set(m.x,0,m.z);myMallet.position.set(g.mallets.us.x,0,g.mallets.us.z);
    const k=bot.scale.x;
    for(const i of [0,1]){
      const s=i?1:-1;
      va.set(bot.position.x+s*.185*k,bot.position.y+.03*k,bot.position.z+.01);
      if(i===0)vb.set(m.x-.012,MR*1.34,m.z-.02);
      else vb.set(bot.position.x+(.3+(happy?.05:0))*k,happy?bot.position.y+.34:.055,happy?bot.position.z:-L-.07);
      const d=va.distanceTo(vb),reach=Math.max(.24*k,d*.53);
      vm.addVectors(va,vb).multiplyScalar(.5);const bend=Math.sqrt(Math.max(.0004,reach*reach-d*d/4));vm.x+=s*bend*.55;vm.y+=bend*.8;
      bone(arms[i*2],va,vm,.03*k);bone(arms[i*2+1],vm,vb,.024*k);elbows[i].position.copy(vm);shoulders[i].position.copy(va);if(i===0)hand.position.copy(vb);
    }
    for(const [o,q] of [[myMallet,g.mallets.us],[foeMallet,m]]){
      const full=q.charge>=1;o.charge.visible=full;if(full)o.charge.scale.setScalar(1+.1*Math.sin(t*9));
      o.glow.material.opacity=.6+q.charge*.35;o.rotation.z=clamp(q.vx*-.03,-.09,.09);
    }
    if(g.cast.on>0&&g.cast.move===0){foeMallet.charge.visible=true;foeMallet.charge.scale.setScalar(1.15+.14*Math.sin(clock*14));}
    bar.style.transform='scaleX('+g.mallets.us.charge.toFixed(2)+')';meter.dataset.full=g.mallets.us.charge>=1?'ya':'';
  }
  function drawRoom(dt){
    const t=still()?0:clock,loud=boom>0?1:.25;
    for(let i=0;i<FANS;i++){
      const [x,row,z]=seats[i],y=-.32+row*.14+Math.abs(Math.sin(t*(3+loud*7)+i*1.9))*(.015+loud*.05),a=Math.sin(t*(2.6+loud*4)+i*.6)*.5;
      put(crowd,i,x,y,z,.8,.8,.8);put(faces,i,x,y+.165,z,.8,.8,.8);put(sticks,i,x+Math.sin(-a)*.08-Math.sign(x)*.06,y+.2+Math.cos(a)*.04,z+.05,.012,.14,.012,0,0,a);
    }
    if(FANS)crowd.instanceMatrix.needsUpdate=faces.instanceMatrix.needsUpdate=sticks.instanceMatrix.needsUpdate=true;
    for(const b of beams){b.rotation.z=Math.sin(t*.7+b.userData.i*1.7)*.34;b.material.opacity=.13+loud*.09;}
    motes.position.y=Math.sin(t*.3)*.06;motes.rotation.y=t*.02;
    for(const w of waves){w.life-=dt*w.speed;w.visible=w.life>0;if(w.visible){w.scale.setScalar(.02+w.size*Math.sqrt(1-w.life));w.material.opacity=w.life;}}
    for(let i=0;i<BITS;i++){
      const b=bits[i];
      if(b.life>0){b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vy-=2.6*dt;b.vx*=1-dt*1.6;b.vz*=1-dt*1.6;if(b.y<.008&&Math.abs(b.x)<W&&Math.abs(b.z)<L){b.y=.008;b.vy*=-.4;}}
      const s=b.life>0?b.size*Math.min(1,b.life*4):0;put(sparks,i,b.x,b.y,b.z,s,s,s,clock*5+i,i,0);
    }
    sparks.instanceMatrix.needsUpdate=true;
    near.intensity=1.5+(boom>0&&boomColor===moods[g.def.chapter].me?boom*3:0);far.intensity=1.8+(boom>0&&boomColor!==moods[g.def.chapter].me?boom*3:0);
  }
  let width=0,height=0,ratio=Math.min(S.bot?1:1.75,devicePixelRatio),last=0,lag=0;
  function render(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!g||!w||!h)return;
    const now=performance.now(),dt=Math.min(.05,(now-last)/1000);
    if(shell.state==='playing'&&now-last>38&&++lag>14&&ratio>.75){lag=0;ratio=Math.max(.75,ratio*.82);width=0;}
    last=now;
    if(w!==width||h!==height){width=w;height=h;renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);cam.aspect=w/h;}
    const tall=cam.aspect<1.05,calm=still(),jolt=calm?0:shake*.012,step=shell.state==='playing'?dt:0;
    zoom+=((slow>0&&!calm?1:0)-zoom)*(1-Math.exp(-dt*7));
    const sway=calm?0:g.mallets.us.x*.05;
    cam.fov=(tall?50:46)-zoom*3;
    if(tall)cam.position.set(sway+Math.sin(now*.09)*jolt,2.36+Math.cos(now*.11)*jolt,1.52);else cam.position.set(sway+Math.sin(now*.09)*jolt,1.62+Math.cos(now*.11)*jolt,1.95);
    cam.lookAt(sway*.4,0,tall?-.09:-.01);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    drawTable(step);drawPucks(step);drawFoe(step);drawRoom(step);
    const small=w<240;board.classList.toggle('is-small',small);board.classList.toggle('is-wide',!tall);meter.hidden=Boolean(S.bot);
    glareEl.style.opacity=calm?0:Math.max(0,glare).toFixed(2);
    const start=g.play<4&&!g.us&&!g.them,left=TIME-g.play;
    const text=g.phase!=='main'?'':g.peer&&!g.peer.ready?'Menunggu teman…':start?(small?'Geser pemukul':g.def.duel?'Geser pemukul · Cetak 5 gol untuk menang':'Geser pemukul, dorong keping ke gawang atas'):g.gold?'Gol emas':g.mallets.us.charge>=1?(small?'Super siap':'Pukulan super siap'):!g.def.duel&&left<16?'Sisa '+Math.max(0,Math.ceil(left))+' detik':'';
    if(tip.textContent!==text)tip.textContent=text;tip.hidden=!text;
    renderer.render(scene,cam);
  }

  /* ---------- Masukan ---------- */
  const ray=new T.Raycaster(),ndc=new T.Vector2(),table=new T.Plane(new T.Vector3(0,1,0),0),spot=new T.Vector3();
  function aimAt(e){
    const r=canvas.getBoundingClientRect();
    ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    ray.setFromCamera(ndc,cam);
    if(!ray.ray.intersectPlane(table,spot))return;
    point={x:clamp(spot.x,-W,W),z:clamp(spot.z-(e.pointerType==='touch'?.1:0),0,L)}; // jari tidak menutupi pemukul
  }
  let held=null;
  canvas.onpointerdown=e=>{if(shell.state!=='playing'||held!==null)return;held=e.pointerId;canvas.setPointerCapture(e.pointerId);aimAt(e);};
  canvas.onpointermove=e=>{if(shell.state==='playing'&&(held===e.pointerId||e.pointerType==='mouse'&&held===null))aimAt(e);};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(held===e.pointerId)held=null;};
  const KEYS=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space'];
  shell.onKey((code,info)=>{
    if(code==='Space'&&!(info&&info.repeat)&&shell.state==='playing'&&dash<=-.18)dash=.17;
    return KEYS.includes(code);
  });
  function control(dt){
    dash=Math.max(-1,dash-dt);
    const key=(...a)=>Number(a.some(k=>shell.keys.has(k))),m=g.mallets.us;
    const dx=key('ArrowRight','KeyD')-key('ArrowLeft','KeyA'),dz=key('ArrowDown','KeyS')-key('ArrowUp','KeyW');
    if(dash>0){ // sentakan ke keping terdekat di sisi sendiri
      let near2=null;for(const p of g.pucks)if(!(p.out>0)&&p.z>-.05&&(!near2||Math.hypot(p.x-m.x,p.z-m.z)<Math.hypot(near2.x-m.x,near2.z-m.z)))near2=p;
      if(near2&&near2.z<m.z+.05)want={x:near2.x+(near2.x-m.x)*.2,z:near2.z-.08,v:2.6};else want={x:m.x+dx*.3,z:m.z-.3,v:2.4};
      point=null;
    }else if(dx||dz){const n=Math.hypot(dx,dz);want={x:m.x+dx/n*.4,z:m.z+dz/n*.4,v:1.75};point=null;}
    else if(point)want={x:point.x,z:point.z,v:3.4};
    else want={x:m.x,z:m.z,v:1,idle:true};
  }
  function react(e){
    const m=moods[g.def.chapter];
    const near2=(x,z)=>{for(const s of sideSeg)if(Math.sign(s.x)===Math.sign(x)&&Math.abs(s.z-z)<.16)s.lit=1;};
    if(e.type==='hit'){
      const col=e.by==='us'?skin.spark:[m.foe,'#ffffff'];
      S.sound.play('tap',1.1+Math.min(1.1,e.v*.35));
      burst(e.x,e.z,Math.round(4+e.v*5+(e.by==='us'&&skin.id==='perak'?9:0)),.35+e.v*.3,col,.007,.45);
      if(e.v>1)wave(e.x,e.z,col[0],.13+e.v*.035,4);
    }else if(e.type==='rail'){if(e.v>.3)S.sound.play('tap',.75);if(Math.abs(e.x)>W-.08)near2(e.x,e.z);if(e.v>1)burst(e.x,e.z,4,.4,['#ffffff',m.line],.006,.3);}
    else if(e.type==='bumper'){bumpers[e.i].flash=1;S.sound.play('orbit-pop',1+e.i*.12);wave(e.x,e.z,m.cloth[e.i%4],.2,3.4);burst(e.x,e.z,8,.7,[m.cloth[e.i%4],'#ffffff'],.007,.4);}
    else if(e.type==='clash')S.sound.play('tap',1.6);
    else if(e.type==='boost')S.sound.play('shoot',1.4);
    else if(e.type==='super'){shake=still()?0:1;S.sound.play('hit',1.2);wave(e.x,e.z,'#ff7a1a',.42,2.6);burst(e.x,e.z,22,1.1,['#ff7a1a','#ffd24a','#ffffff'],.01,.6);say(e.by==='us'?'SUPER!':'METEOR!',e.by==='us'?'super':'jurus',.65);}
    else if(e.type==='push'){S.sound.play('flap');wave(e.x,e.z,'#ffffff',.2);}
    else if(e.type==='call'){S.sound.play('orbit-power');say('Awas: '+moves[e.move],'jurus',1.4);}
    else if(e.type==='cast'){S.sound.play('orbit-chain');if(e.move!==0)say(moves[e.move]+'!','jurus',.9);}
    else if(e.type==='gold'){S.sound.play('streak');say('Gol emas: gol berikutnya menang','jurus',1.8);hud();}
    else if(e.type==='time')say('Waktu habis','redup',1.4);
    else if(e.type==='goal'){
      const us=e.side==='us',col=us?m.me:m.foe,gold=us&&skin.id==='mahkota';
      boom=1.4;boomColor=col;glare=still()?0:gold?.85:.6;glareEl.style.setProperty('--c',gold?'#ffd34a':col);shake=still()?0:1.3;
      ends[us?1:0].flash=1;for(const s of sideSeg)s.lit=1;
      const z=us?-L+.05:L-.05;
      burst(e.x,z,gold?90:60,gold?1.9:1.5,gold?skin.spark:us?[...m.cloth,'#ffffff']:[m.foe,'#ffffff'],gold?.014:.011,1.2,1.7);
      for(const [r,v] of [[.5,1.8],[.85,1.2],[1.2,.9]])wave(e.x,z,gold?'#ffd34a':col,r,v);
      mood={look:us?'sedih':'senang',time:1.3};
      S.sound.play(e.last?'click':us?'streak':'error');
      say(e.last?(us?'MENANG!':'Laga usai'):us?(e.super?'GOL SUPER!':e.bank?'GOL PANTUL!':'GOL!'):e.own?'Gol bunuh diri':'Lawan mencetak gol',us?'gol':'redup',1.3);
      hud();
    }
  }
  // Benar bila ada keping yang sebentar lagi masuk gawang.
  function doomed(){
    return g.pucks.some(p=>{
      if(p.out>0||Math.abs(p.vz)<.6)return false;
      const s=Math.sign(p.vz),t=(L-Math.abs(p.z)*Math.sign(p.z*s||1))/Math.abs(p.vz);
      return t<.3&&Math.abs(fold(p.x+p.vx*t)-goalX(g,s))<goalW(g,s)-PR*.4;
    });
  }
  function update(dt){
    clock+=dt;shake=Math.max(0,shake-dt*3.4);boom=Math.max(0,boom-dt);glare=Math.max(0,glare-dt*1.5);
    if(callTime>0&&(callTime-=dt)<=0)callout.classList.remove('is-on');
    if(!S.bot)control(dt);
    const peer=g.peer,now=g.score;
    if(!peer||!peer.guest&&peer.ready){
      const final=!peer&&deciding(g)&&doomed();
      slow=final?.14:Math.max(0,slow-dt);
      const h=dt*(slow>0&&!still()?.36:1)/8;
      for(let i=0;i<8;i++)step(g,h,want,Math.random);
    }
    const list=g.events;g.events=[];
    if(peer&&g.phase!=='end'){
      if(!peer.guest)peer.events.push(...list);
      const time=performance.now();
      if((peer.guest||peer.ready)&&time-peer.lastSend>=1000/30){
        peer.lastSend=time;
        shell.net.send(peer.guest?{seed:peer.seed,input:want}:snapshot(g));
      }
    }
    for(const e of list)react(e);
    if(!g.def.duel&&now!==g.score)hud();
    if(g.phase==='end'){
      hud();
      if(g.def.duel){
        if(peer&&!peer.guest)shell.net.publish(snapshot(g));
        const win=g.us>g.them;
        shell.finish({result:win?'win':'lose',title:win?'Menang!':'Kalah',message:g.us+' : '+g.them+' gol melawan '+g.def.name});
        return;
      }
      shell.finish({score:g.score,stars:g.stars,result:g.stars?'win':'lose',
        title:g.stars?(g.def.boss?'Bos tumbang!':g.stars===3?'Menang telak!':'Menang!'):'Coba lagi!',
        message:g.us+' : '+g.them+' lawan '+g.def.name+' · '+g.saves+' tepisan · '+g.bank+' gol pantul'});
    }
  }
  shell.loop(update,render);
  /* ---------- AI ---------- */
  shell.bot((dt,ai)=>{if(g.def.duel)return;think(g,'us',minds[ai.level],brain,dt,()=>ai.rand());want={x:brain.x,z:brain.z,v:brain.v};});
  shell.ready();
})();
