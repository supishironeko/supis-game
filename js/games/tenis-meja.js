(function(){
  'use strict';
  /* Satuan meter. y = 0 adalah permukaan meja, z positif adalah sisi pemain. */
  const ID='tenis-meja',L=1.37,W=.7625,NET=.1525,R=.03,FLOOR=-.76,G=9.8;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const places=['Balai Kampung','Dermaga Senja','Pasar Malam','Hutan Bambu','Istana Langit'];
  const names=[
    'Sandal Jepit','Kopi Tubruk','Layar Tancap','Becak Ngebut','Kerupuk Kaleng','Sapu Lidi','Gasing Bambu','Ayam Jago','Kentongan','Raja Ronda',
    'Udang Rebon','Kepiting Miring','Camar Gesit','Jangkar Karat','Perahu Oleng','Ombak Kecil','Pari Meluncur','Lampu Suar','Gurita Lentur','Naga Samudra',
    'Gulali Manis','Komidi Putar','Balon Lincah','Topeng Perak','Jagung Bakar','Kembang Api','Tong Setan','Kaca Seribu','Lampu Kilat','Ratu Neon',
    'Tupai Terbang','Kunang Malam','Akar Rambat','Burung Hantu','Rusa Kabut','Embun Dingin','Macan Dahan','Angin Rumpun','Bayang Bambu','Harimau Putih',
    'Awan Perak','Petir Muda','Pelangi Ganda','Bintang Jatuh','Bulan Sabit','Angin Utara','Fajar Emas','Komet Biru','Penjaga Gerbang','Kaisar Langit'
  ];
  // Bobot putaran: atas, bawah, samping. Sisanya bola datar.
  const styles={
    tahan:{label:'Penahan sabar',power:.12,spin:[.3,.2,.1],lob:.1,move:0,err:-.02},
    serang:{label:'Penyerang keras',power:.42,spin:[.7,0,.1],lob:.02,move:0,err:.05},
    potong:{label:'Pemotong licin',power:.1,spin:[.1,.75,.05],lob:.05,move:.05,err:0},
    putar:{label:'Pemutar bola',power:.22,spin:[.15,.1,.7],lob:.04,move:0,err:.01},
    lari:{label:'Pelari lincah',power:.24,spin:[.4,.2,.15],lob:.06,move:.35,err:.02},
    lambung:{label:'Pelambung tinggi',power:.1,spin:[.3,.2,.1],lob:.42,move:.1,err:0}
  };
  const order=['tahan','lambung','potong','serang','lari','putar','potong','serang','putar'];
  const moves=['Lob Bulan','Ombak Samping','Pukulan Kilat','Bola Kabut'];
  const campaign=Array.from({length:50},(_,i)=>{
    const level=i+1,chapter=Math.floor(i/10),boss=level%10===0,kind=boss?'serang':order[(i+chapter*2)%9];
    const weak=i%2?-1:1,special=!boss?-1:chapter;
    return {level,chapter,boss,name:names[i],kind,style:styles[kind],weak,special,limit:boss?9:7,
      pace:.72+level*.0068,move:1.28+level*.022+styles[kind].move,err:Math.max(.012,.112-level*.0019+styles[kind].err*.6-(boss?.035:0)),
      goal:places[chapter]+'. '+(boss?'Final sampai 9 poin. Jurus: '+(chapter===4?'semuanya':moves[chapter]):styles[kind].label+'. Lemah di '+(weak<0?'kiri':'kanan'))+'.'};
  });
  const won=(a,b,limit)=>a>=limit&&a-b>=2||a>=limit+2;
  const winner=(d,a,b)=>d.duel?a>=d.limit&&a-b>=2:won(a,b,d.limit);
  const serverOf=(us,them,limit)=>{
    const n=us+them;
    return (n<2*(limit-1)?Math.floor(n/2)%2:n%2)?'them':'us';
  };
  const match=level=>createMatch(campaign[level-1]);
  const opponents={
    easy:{style:styles.tahan,attack:5,move:1.35,err:.16,pace:.76},
    medium:{style:styles.lari,attack:23,move:1.98,err:.08,pace:.88},
    hard:{style:styles.serang,attack:44,move:2.36,err:.025,pace:1}
  };
  function duelMatch({skill,seed},net){
    const g=createMatch({duel:true,boss:false,chapter:0,limit:11,weak:1,name:net.active?'Teman':'AI',
      ...(net.active?{pace:.86,move:2.8}:opponents[skill]||opponents.medium)});
    if(net.active){
      g.peer={seed,guest:!net.first,frame:0,lastSend:-Infinity,events:[],history:[]};
      if(!net.first){g.phase='toss';g.server='them';g.ball.x*=-1;g.ball.z*=-1;}
    }
    return g;
  }
  function createMatch(def){
    const g={def,us:0,them:0,phase:'serve',server:'us',time:0,rally:0,best:0,heat:0,score:0,perfect:0,stars:0,outcome:null,
      ball:{x:.22,y:.26,z:1.6,vx:0,vy:0,vz:0,ax:0,g:G,top:0,side:0,by:null},
      foe:{x:0,goal:0,wait:0,shots:0,call:-1,swing:9,reached:true},habit:0,queue:null,events:[]};
    setup(g);
    return g;
  }
  function setup(g){
    g.server=serverOf(g.us,g.them,g.def.limit);
    g.phase=g.server==='us'?'serve':'toss';
    g.time=0;g.rally=0;g.heat=0;g.queue=null;g.outcome=null;g.contact=null;
    g.foe.goal=0;g.foe.wait=0;g.foe.call=-1;
    const s=g.server==='us'?1:-1;
    Object.assign(g.ball,{x:.22*s,y:.26,z:1.6*s,vx:0,vy:0,vz:0,ax:0,g:G,top:0,side:0,by:null,since:0,bounced:false,dead:false,net:false,next:null,fog:false,smash:false});
  }
  const matchPoint=g=>winner(g.def,g.us+1,g.them)||winner(g.def,g.them+1,g.us);
  // Kecepatan awal supaya bola jatuh tepat di sasaran. Waktu ditambah sampai bola melewati net.
  function solve(b,tx,tz,time,top,side,clear=true){
    const gy=G*(1+.36*top),ax=side*2.3;
    let t=time;
    for(let i=0;i<30;i++,t+=.025){
      b.vz=(tz-b.z)/t;b.vy=(R-b.y+.5*gy*t*t)/t;
      const n=-b.z/b.vz;
      if(!clear||n<=0||n>=t||b.y+b.vy*n-.5*gy*n*n>NET+R+.045)break;
    }
    b.vx=(tx-b.x-.5*ax*t*t)/t;b.ax=ax;b.g=gy;b.top=top;b.side=side;
    return t;
  }
  function drop(b){ // Bola gagal: tersangkut net.
    const n=-b.z/b.vz;
    b.vy=(NET*.5-b.y+.5*b.g*n*n)/n;
  }
  function bounce(b){
    b.y=R;b.vy=Math.abs(b.vy)*.85*(1-.1*b.top);
    b.vz*=b.top>0?1+.1*b.top:1+.26*b.top;
    b.vx+=b.side*.32;b.ax*=.4;b.top*=.6;b.side*=.6;b.g=G;
    b.bounced=true;b.since=0;
    const reach=(1.86-Math.abs(b.z))/Math.max(.5,Math.abs(b.vz));
    b.ideal=clamp(Math.min(b.vy/G*.82,Math.max(.13,reach)),.13,.52);
  }
  function fly(b,dt){
    b.x+=b.vx*dt+.5*b.ax*dt*dt;b.vx+=b.ax*dt;
    b.y+=b.vy*dt-.5*b.g*dt*dt;b.vy-=b.g*dt;b.z+=b.vz*dt;
    b.since+=dt;
  }
  const onTable=b=>Math.abs(b.x)<=W+.012&&Math.abs(b.z)<=L+.012;
  // Titik pukul berikutnya. Dipakai lawan untuk berlari dan gambar bet pemain.
  function predict(ball){
    const b={...ball};
    let t=0;
    if(b.next)return null;
    for(;t<2.4;t+=1/200){
      const z=b.z;
      fly(b,1/200);
      if(!b.bounced){
        if(z*b.z<0&&b.y<NET+R&&Math.abs(b.x)<W+.15)return null;
        if(b.y<=R&&b.vy<0){
          if(!onTable(b)||(b.by==='us')!==(b.z<0))return null;
          bounce(b);
        }
      }else if(b.since>=b.ideal)return {x:b.x,y:b.y,z:b.z,t,ideal:b.ideal};
      if(b.y<FLOOR)return null;
    }
    return null;
  }
  function award(g,side,reason){
    if(g.phase!=='rally')return;
    const us=side==='us';
    g[side]++;
    g.best=Math.max(g.best,g.rally);
    if(us&&!g.def.duel)g.score+=150+Math.min(16,g.rally)*12;
    g.outcome={side,reason,rally:g.rally,last:winner(g.def,g[side],g[us?'them':'us'])};
    g.phase='point';g.time=0;g.queue=null;
    g.events.push({type:'point',side,reason});
  }
  function release(g,by,target,time,top,side,fail){
    const b=g.ball,s=by==='us'?1:-1;
    b.by=by;b.bounced=false;b.net=false;b.since=0;b.fog=false;
    let {x,z}=target;
    if(fail==='panjang')z=-s*(L+.16);
    if(fail==='lebar')x=(Math.sign(x)||1)*(W+.17);
    const t=solve(b,x,z,time,top,side);
    if(fail==='net')drop(b);
    if(g.peer){
      g.contact=predict(b);
      g.foe.plan=by==='us'?g.contact:null;
      g.foe.goal=g.foe.plan?.x||0;
    }else if(by==='us'){
      g.contact=null;
      const p=predict(b);
      g.foe.goal=p?p.x:g.foe.x;g.foe.plan=p;
      g.foe.wait=.3-(g.def.attack||g.def.level)*.0034;
      g.habit=g.habit*.7+x*.3;
    }else g.contact=predict(b);
    return t;
  }
  function serve(g,by,shot){
    const b=g.ball,s=by==='us'?1:-1;
    b.next={x:shot.x,z:-s*(.55+.5*shot.power),time:.62-.12*shot.power,top:shot.top,side:shot.side};
    b.by=by;b.bounced=false;b.since=0;
    solve(b,b.x*.7+shot.x*.18,s*.86,.24,0,0,false);
    g.phase='rally';g.time=0;g.rally=1;
    g.events.push({type:'hit',by,x:b.x,y:b.y,z:b.z,q:1,serve:true,top:shot.top,side:shot.side,power:shot.power});
  }
  // Nilai waktu pukul 0 sampai 1.
  function timing(b,level=1,lag=0){
    const d=b.since-b.ideal-lag,half=(d<0?Math.max(.2,b.ideal):.25)*(1.06-level*.005);
    return clamp(1-Math.pow(Math.abs(d)/half,1.55),0,1);
  }
  function strike(g,shot,q,rand,by){
    const b=g.ball,smash=b.y>.5&&shot.power>.55&&shot.top>=0;
    const clash=b.top*shot.top<-.05?Math.min(1,Math.abs(b.top*shot.top)*2.4):0;
    const read=Math.abs(b.top)>.15&&b.top*shot.top>.02&&q>.5;
    const x=clamp(shot.x*.67+b.side*.3*(1-q*.75),-W-.1,W+.1);
    const risk=(1-q)*.62+Math.max(0,shot.power-.62)*.42+clash*(1.02-q)*.95+g.heat*.07+(g.def.level||0)*.0037-(smash?.2:0)-.27;
    const fail=rand()<risk?(clash&&b.top<0?'net':shot.power>.72?'panjang':rand()<.55?'net':'lebar'):null;
    const time=smash?.3:.66-.29*shot.power+(shot.top<0?.08:0)+(1-q)*.07;
    const deep=shot.top<0?.36+.5*shot.power:.62+.54*shot.power;
    g.rally++;g.heat=Math.min(1,g.rally/16);
    if(!g.def.duel){g.score+=q>.8?30:10;if(q>.8)g.perfect++;}
    const at={x:b.x,y:b.y,z:b.z};
    b.smash=smash;b.speed=clamp((.66-time)/.36,0,1);
    release(g,by,{x,z:by==='us'?-deep:deep},time,shot.top,shot.side,fail);
    g.events.push({type:'hit',by,...at,q,smash,read,clash:clash>.2&&q>.5&&!fail,late:shot.late,top:shot.top,side:shot.side,power:shot.power});
  }
  /* Masukan pemain. Pukulan yang terlalu dini disimpan sebentar supaya pemula tetap mengenai bola. */
  function swing(g,shot,rand,by='us',lag=0){
    const b=g.ball,s=by==='us'?1:-1;
    if(by==='them'&&!g.peer)return 'tunggu';
    shot={x:s*clamp(shot.x,-1,1),power:clamp(shot.power,0,1),top:clamp(shot.top,-1,1),side:s*clamp(shot.side,-1,1)};
    if(g.phase===(by==='us'?'serve':'toss')){serve(g,by,{...shot,x:shot.x*.6});return 'servis';}
    if(g.phase!=='rally'||b.by===by||g.queue)return 'tunggu';
    if(!b.bounced||b.z*s<0){
      const p=g.contact;
      if(!p||b.next)return 'cepat';
      const left=untilIdeal(g);
      if(left>p.ideal+.26)return 'cepat';
      g.queue={shot,q:.3,by};
      return 'cepat-kena';
    }
    const q=timing(b,g.def.level,lag);
    if(b.since-lag>b.ideal&&q<=.02)return 'telat';
    if(b.since<.06){g.queue={shot,q:.42,by};return 'cepat-kena';}
    shot.late=b.since-lag>b.ideal;
    strike(g,shot,q,rand,by);
    return 'kena';
  }
  function untilIdeal(g){
    if(!g.contact)return 9;
    return g.contact.t-g.ball.since-(g.ball.bounced?g.contact.t-g.contact.ideal:0);
  }
  function foeShot(g,rand,quality,serving){
    const d=g.def,s=d.style,f=g.foe;
    let kind=-1;
    f.shots++;
    if(f.call>=0){kind=f.call;f.call=-1;}
    let top=0,side=0;
    const attack=d.attack||d.level,r=rand(),spin=s.spin,strong=.45+attack*.011;
    const open=attack>=3;
    if(open&&r<spin[0])top=strong;
    else if(open&&r<spin[0]+spin[1])top=-strong;
    else if(attack>=6&&r<spin[0]+spin[1]+spin[2])side=(rand()<.5?-1:1)*strong;
    let power=clamp((s.power+attack*.0085)*(.65+.35*rand()),0,.95);
    let spread=.34+attack*.0055,time=.68-.27*power;
    const lob=kind===0||!serving&&(quality<.42||rand()<s.lob);
    if(lob){time=kind===0?1.12:.92;top=side=0;spread=.35;}
    if(kind===1){side=(rand()<.5?-1:1)*1.25;top=0;time=.6;}
    if(kind===2){time=.4;top=.7;side=0;}
    if(kind===3)time=Math.min(time,.58);
    const target={x:clamp((rand()*2-1)*spread*1.35,-.68,.68),z:lob?.72:.55+rand()*.55};
    return {target,time,top,side,power,lob,kind};
  }
  function foeStrike(g,rand){
    const b=g.ball,f=g.foe,d=g.def,far=Math.abs(b.x-f.x)/.34;
    f.swing=0;
    if(far>1){f.reached=false;g.events.push({type:'lunge'});b.dead=true;return;}
    f.reached=true;
    const hard=b.smash?1.25:b.speed||0;
    const p=clamp(d.err+Math.max(0,far-.35)*.3+hard*.13+(b.smash?.12:0)+(Math.abs(b.x)>.2&&Math.sign(b.x)===d.weak?.09:0)+(Math.abs(b.top)+Math.abs(b.side))*.045+g.heat*.05,.012,.8);
    const quality=1-far*.45-hard*.3;
    const at={x:b.x,y:b.y,z:b.z};
    let shot,fail=null;
    if(rand()<p){
      const r=rand();
      fail=r<.45?'net':r<.8?'panjang':'lebar';
    }
    shot=foeShot(g,rand,quality,false);
    g.rally++;g.heat=Math.min(1,g.rally/16);
    b.smash=false;b.speed=0;
    release(g,'them',shot.target,shot.time,shot.top,shot.side,fail);
    b.fog=shot.kind===3;
    g.events.push({type:'hit',by:'them',...at,q:1,lob:shot.lob,kind:shot.kind,top:shot.top,side:shot.side,power:shot.power});
    f.goal=clamp(g.habit*.09*(d.chapter+1),-.3,.3);f.wait=.05;
    // Jurus bos diumumkan satu pukulan sebelumnya.
    if(d.boss&&f.shots%3===2&&!fail){
      f.call=d.special===4?Math.floor(f.shots/3)%4:d.special;
      g.events.push({type:'call',move:f.call});
    }
  }
  // Laiknya bet sendiri, avatar lawan mengikuti titik pukul. Gerak ini
  // tidak pernah membalas bola milik teman.
  function moveFoe(g,dt){
    const b=g.ball,f=g.foe;
    f.swing+=dt;
    f.wait-=dt;
    if(f.wait<=0){
      const v=g.def.move*(b.by==='us'?1:.8)*dt;
      f.x+=clamp(f.goal-f.x,-v,v);
    }
  }
  function advance(g,dt,rand){
    const b=g.ball,f=g.foe;
    g.time+=dt;
    moveFoe(g,dt);
    if(g.phase==='toss'){
      if(!g.peer&&g.time>1.05){
        const s=foeShot(g,rand,1,true);
        serve(g,'them',{x:s.target.x*.8,power:s.power,top:s.top*.8,side:s.side*.8});
        f.swing=0;f.goal=0;
      }
      return;
    }
    if(g.phase==='point'&&g.time>1.5){
      if(g.outcome.last){
        if(!g.def.duel){
          const lost=g.them/g.def.limit;
          g.stars=g.us>g.them?lost<=.3?3:lost<=.6?2:1:0;
          g.score+=g.stars*120;
        }
        g.phase='end';
      }else setup(g);
      return;
    }
    if(g.phase!=='rally'&&g.phase!=='point')return;
    if(b.by===null)return;
    const oldZ=b.z;
    fly(b,dt);
    const own=b.by==='us'?1:-1,other=b.by==='us'?'them':'us';
    if(oldZ*b.z<=0&&oldZ!==0&&b.y<NET+R&&b.y>-.02&&Math.abs(b.x)<W+.15&&!b.net){
      b.net=true;b.z=Math.sign(oldZ)*.035;b.vz*=-.1;b.vx*=.3;b.vy=Math.min(0,b.vy*.2);b.ax=0;
      g.events.push({type:'net',x:b.x,y:b.y});
    }
    if(b.y<=R&&b.y>-.09&&b.vy<0&&onTable(b)){
      const first=!b.bounced,serving=b.next;
      bounce(b);
      g.events.push({type:'bounce',x:b.x,z:b.z,top:b.top,side:b.side,by:b.by});
      if(serving&&g.phase==='rally'){
        b.next=null;
        const t=serving;
        b.bounced=false;
        const by=b.by;
        release(g,by,{x:t.x,z:t.z},t.time,t.top,t.side,null);
        return;
      }
      if(g.phase==='rally'){
        if(first&&b.z*own>0)award(g,other,b.net?'Kena net':'Kena net');
        else if(!first)award(g,b.by,b.by==='us'?(b.dead?'Tak terjangkau':'Bola masuk'):'Bola lolos');
      }
    }
    if(b.y<FLOOR+R&&b.vy<0){
      b.y=FLOOR+R;b.vy*=-.62;b.vx*=.7;b.vz*=.7;b.ax=0;b.g=G;
      if(g.phase==='rally')award(g,b.bounced?b.by:other,b.bounced?(b.by==='us'?(b.dead?'Tak terjangkau':'Bola masuk'):'Bola lolos'):b.net?'Kena net':'Keluar meja');
    }
    if(g.phase!=='rally')return;
    if(!g.peer&&b.by==='us'&&b.bounced&&b.z<0&&!b.dead&&b.since>=b.ideal){foeStrike(g,rand);return;}
    if(g.queue&&g.queue.by===other&&b.bounced&&b.z*own<0&&b.since>=.07){
      const q=g.queue;g.queue=null;
      strike(g,q.shot,q.q,rand,q.by);
    }
  }
  const pace=g=>g.def.pace*(1+.2*g.heat);
  // Hanya kursi pertama mengubah bola dan memberikan poin. Pukulan teman
  // merujuk gambar yang ia lihat, bukan jam atau posisi buatan pengirim.
  const opposite=side=>side==='us'?'them':side==='them'?'us':null;
  function snapshot(g){
    const {peer,phase,us,them,time,rally,best,heat,server,outcome,contact,ball}=g;
    const frame=++peer.frame;
    peer.history.push({frame,phase,point:us+them,rally,time});
    if(peer.history.length>12)peer.history.shift();
    return {seed:peer.seed,frame,phase,us,them,time,rally,best,heat,server,outcome,contact,
      ball:{...ball,next:Boolean(ball.next)},queued:g.queue?.by==='them',events:peer.events.splice(0)};
  }
  function receive(g,data,final=false,rand=Math.random){
    const peer=g?.peer;
    if(!peer||!data||data.seed!==peer.seed||g.phase==='end')return;
    if(!peer.guest){
      const shot=data.input,seen=peer.history.find(s=>s.frame===data.frame);
      if(final||!shot||![shot.x,shot.power,shot.top,shot.side].every(Number.isFinite)||
        !seen||seen.phase!==g.phase||seen.point!==g.us+g.them||seen.rally!==g.rally)return;
      // Beri toleransi untuk latensi tanpa memundurkan bola atau poin.
      const result=swing(g,shot,rand,'them',clamp(g.time-seen.time,0,.12));
      if(result==='cepat'||result==='telat')peer.events.push({type:'miss',result});
      return;
    }
    const {frame,phase,us,them,time,rally,best,heat,server,outcome,contact,ball,queued,events}=data;
    if(!Number.isSafeInteger(frame)||frame<=peer.frame||![us,them,rally,best].every(n=>Number.isSafeInteger(n)&&n>=0)||
      !(final?phase==='end':['serve','toss','rally','point'].includes(phase))||!opposite(server)||
      (phase==='point'||final)&&!opposite(outcome?.side)||
      final&&(!winner(g.def,Math.max(us,them),Math.min(us,them))||outcome.side!==(us>them?'us':'them'))||
      !ball||![time,heat,ball.x,ball.y,ball.z,ball.vx,ball.vy,ball.vz,ball.since,ball.top,ball.side,ball.ax].every(Number.isFinite)||
      contact&&![contact.x,contact.y,contact.z,contact.t,contact.ideal].every(Number.isFinite)||!Array.isArray(events))return;
    peer.frame=frame;
    if(phase!=='toss'&&!(phase==='rally'&&ball.by==='us'&&!queued))peer.pending=null;
    g.us=them;g.them=us;g.phase=phase==='serve'?'toss':phase==='toss'?'serve':phase;
    g.time=time;g.rally=rally;g.best=best;g.heat=heat;g.server=opposite(server);
    g.queue=queued;g.outcome=outcome&&{...outcome,side:opposite(outcome.side),reason:mirrorReason(outcome.reason)};
    // Meja diputar 180 derajat. Putaran samping berbalik, putaran atas tetap.
    g.ball={...ball,x:-ball.x,z:-ball.z,vx:-ball.vx,vz:-ball.vz,ax:-ball.ax,side:-ball.side,by:opposite(ball.by)};
    g.contact=contact&&{...contact,x:-contact.x,z:-contact.z};
    g.foe.plan=g.ball.by==='us'?g.contact:null;
    g.foe.goal=g.foe.plan?.x||0;
    for(const e of events){
      if(!e||!['hit','bounce','net','point','miss'].includes(e.type))continue;
      if(e.type==='hit'&&![e.x,e.y,e.z,e.power,e.top,e.side].every(Number.isFinite))continue;
      if(e.type==='bounce'&&![e.x,e.z,e.top,e.side].every(Number.isFinite))continue;
      if(e.type==='net'&&!Number.isFinite(e.x))continue;
      if(e.type==='point'&&(!outcome||e.side!==outcome.side))continue;
      g.events.push({...e,x:-e.x,z:-e.z,by:opposite(e.by),side:e.type==='point'?opposite(e.side):-e.side});
    }
  }
  const mirrorReason=reason=>reason==='Bola lolos'?'Bola masuk':reason==='Bola masuk'?'Bola lolos':reason;
  if(typeof window==='undefined'){
    module.exports={campaign,match,duelMatch,setup,swing,advance,won,serverOf,matchPoint,predict,solve,untilIdeal,timing,pace,award,snapshot,receive,W,L,NET};
    return;
  }
  /* ---------- Halaman ---------- */
  const S=window.Supis,T=window.THREE;
  let g,skin,clock,aim,drag,botWait,plan,callTime,shake,look,batPos,batSwing,foeBat,trail,slow,flash,lead,venueKey=-1;
  const shell=S.mount({id:ID,campaign,pausable:true,
    hud:[{id:'level',label:'Lawan',value:'1/50'},{id:'points',label:'Poin',value:'0 : 0'},{id:'score',label:'Skor',value:0}],
    intro:{title:'Tenis Meja',text:'Usap saat dua lingkaran bertemu.'},
    onReady:()=>reset(shell.level),onStart:({level})=>reset(level,shell.duel),onPause(){
      drag=null;
      if(g.peer){g.peer.pending=null;g.peer.history.length=0;}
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
  canvas.setAttribute('aria-label','Meja tenis meja 3D. Usap ke atas untuk memukul, ke bawah untuk putaran bawah.');
  const make=(name,parent)=>{const n=document.createElement('div');n.className=name;(parent||shell.stage).append(n);return n;};
  shell.stage.append(canvas);
  const board=make('tm-board'),callout=make('tm-call'),tip=make('tm-tip'),veil=make('tm-veil');
  const meName=make('tm-name',board),mePoint=make('tm-point',board),foePoint=make('tm-point',board),foeName=make('tm-name',board);
  meName.textContent='Kamu';
  renderer.shadowMap.enabled=!S.bot;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.05,60);
  const lamp=new T.DirectionalLight(0xffffff,2.1),fill=new T.HemisphereLight(0xffffff,0x445577,1.5),rim=new T.PointLight(0xffffff,9,9,1.6);
  lamp.position.set(-1.7,5.2,1.6);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);
  Object.assign(lamp.shadow.camera,{left:-2.6,right:2.6,top:3,bottom:-3,near:1,far:9});lamp.shadow.bias=-.0012;lamp.shadow.radius=4;
  rim.position.set(1.8,2.1,-3.1);
  scene.add(lamp,lamp.target,fill,rim);
  const flat=(color,more)=>new T.MeshBasicMaterial({color,...more});
  const lit=(color,shininess=18,more)=>new T.MeshPhongMaterial({color,shininess,specular:0x333333,...more});
  const box=new T.BoxGeometry(),ballGeo=new T.SphereGeometry(1,24,18),tube=new T.CylinderGeometry(1,1,1,14),disc=new T.CylinderGeometry(1,1,1,48),capsule=new T.CapsuleGeometry(1,1.4,5,14);
  function mesh(geo,mat,x=0,y=0,z=0,w=1,h=1,d=1,parent=scene,shadow=false){
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=shadow;parent.add(m);return m;
  }
  function texture(w,h){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return {map,c:el.getContext('2d'),w,h};
  }
  const soft=texture(64,64);
  {
    const a=soft.c.createRadialGradient(32,32,0,32,32,32);
    a.addColorStop(0,'#ffffffff');a.addColorStop(.35,'#ffffff8a');a.addColorStop(1,'#ffffff00');
    soft.c.fillStyle=a;soft.c.fillRect(0,0,64,64);soft.map.needsUpdate=true;
  }
  const ray=texture(4,64);
  {
    const a=ray.c.createLinearGradient(0,0,0,64);
    a.addColorStop(0,'#ffffff');a.addColorStop(.5,'#5a5a5a');a.addColorStop(1,'#000000');
    ray.c.fillStyle=a;ray.c.fillRect(0,0,4,64);ray.map.needsUpdate=true;
  }

  /* ---------- Lima arena ---------- */
  const moods=[
    {sky:['#2f8fd8','#a9e4ee','#ffe9a8'],far:'#5d9f86',mid:'#2f7a5a',near:'#174a3a',floor:'#b9743c',floor2:'#a2602e',table:'#0d5fa8',edge:'#083b70',lamp:0xfff0cf,sky3:0xe8f6ff,ground:0x9a6a3e,rim:0xffc27a,accent:'#ffcf4a',cloth:['#e8475d','#f4b544','#35a7c3','#f2ead8','#5fae5a']},
    {sky:['#3b2a78','#e0587a','#ffb45c'],far:'#7c3d78',mid:'#4b2a66',near:'#271a45',floor:'#8a5a4a',floor2:'#744638',table:'#0b7a80',edge:'#06474f',lamp:0xffd9b0,sky3:0xffc9d2,ground:0x5a3a5c,rim:0xff7a5a,accent:'#ff9a5c',cloth:['#ff7f6b','#ffd27a','#5f7de0','#f6e6e0','#9a5bc0']},
    {sky:['#090a2c','#33186e','#c0368f'],far:'#2a1a66',mid:'#1b1248',near:'#0d0a2a',floor:'#2b2350',floor2:'#241d45',table:'#3b1f9a',edge:'#20105c',lamp:0xf3e4ff,sky3:0xc4b4ff,ground:0x3a1a55,rim:0xff3fb0,accent:'#38f2ff',cloth:['#ff4fa3','#38d9ff','#ffd84a','#8f6bff','#f4f0ff']},
    {sky:['#04201f','#0f5a55','#9adf9a'],far:'#17645a',mid:'#0d4540',near:'#06292a',floor:'#33584a',floor2:'#2b4c40',table:'#12623f',edge:'#093923',lamp:0xe6ffe0,sky3:0xbdf5dd,ground:0x1c4536,rim:0xffc45a,accent:'#ffd36b',cloth:['#e8a13a','#4fb08a','#d9e8c8','#8a4f3a','#3a7f9a']},
    {sky:['#101a5a','#5a63d8','#ffd6e6'],far:'#8f92e8',mid:'#6a6cd0',near:'#3b3f9c',floor:'#e6e2f4',floor2:'#d5cff0',table:'#7a1230',edge:'#4b0a1d',lamp:0xffffff,sky3:0xf0ecff,ground:0x9a8fd8,rim:0xffd35a,accent:'#ffd35a',cloth:['#ffd35a','#ff8fb0','#8fd6ff','#ffffff','#b79bff']}
  ];
  const BW=2048,BH=640,HZ=480; // latar dilukis sekali per arena
  const sky=texture(BW,BH),floorTex=texture(1024,1024),top=texture(768,1380),sign=texture(1024,96);
  const backdrop=mesh(new T.PlaneGeometry(26,8),flat(0xffffff,{map:sky.map}),0,3,-11);
  const ground=mesh(new T.PlaneGeometry(20,18),lit(0xffffff,40,{map:floorTex.map}),0,FLOOR,-3.2);
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
  function hill(c,color,base,amp,step,seed){
    c.fillStyle=color;c.beginPath();c.moveTo(0,BH);
    for(let x=0;x<=BW;x+=step)c.lineTo(x,base-amp*(.5+.32*Math.sin(x*.0061+seed)+.18*Math.sin(x*.019+seed*3)));
    c.lineTo(BW,BH);c.fill();
  }
  function orb(c,x,y,r,color,halo){
    const a=c.createRadialGradient(x,y,r*.7,x,y,r*4);
    a.addColorStop(0,halo+'99');a.addColorStop(.4,halo+'38');a.addColorStop(1,halo+'00');
    c.fillStyle=a;c.fillRect(x-r*4,y-r*4,r*8,r*8);
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill();
  }
  function cloud(c,x,y,s,color){
    c.fillStyle=color;c.beginPath();
    for(const [a,b,r] of [[-60,4,24],[-28,-12,34],[14,-18,40],[52,-2,28],[84,8,18]]){c.moveTo(x+a*s+r*s,y+b*s);c.arc(x+a*s,y+b*s,r*s,0,7);}
    c.fill();c.fillRect(x-62*s,y+4*s,148*s,24*s);
  }
  function paintSky(n){
    const c=sky.c,m=moods[n],a=c.createLinearGradient(0,60,0,HZ+20);
    a.addColorStop(0,m.sky[0]);a.addColorStop(.6,m.sky[1]);a.addColorStop(1,m.sky[2]);
    c.fillStyle=a;c.fillRect(0,0,BW,BH);
    if(n>=2)for(let i=0;i<360;i++){
      c.fillStyle=i%5?'#ffffff8c':'#fff3c4';const r=.7+i%4*.5;c.fillRect(i*677%BW,(i*i*31)%(HZ-90),r,r);
    }
    if(n===0){
      orb(c,1330,262,46,'#fffbe0','#fff0a8');
      c.fillStyle='#6fa7b8';c.beginPath();c.moveTo(500,HZ);c.lineTo(716,214);c.lineTo(748,226);c.lineTo(782,212);c.lineTo(1010,HZ);c.fill();
      c.fillStyle='#ffffffc4';c.beginPath();c.moveTo(716,214);c.lineTo(748,226);c.lineTo(782,212);c.lineTo(812,250);c.lineTo(780,242);c.lineTo(752,268);c.lineTo(722,246);c.lineTo(688,250);c.fill();
      for(let i=0;i<9;i++)cloud(c,120+i*236,150+i*67%110,.55+i%3*.2,'#ffffffb0');
      hill(c,m.far,452,70,16,1.2);hill(c,m.mid,486,54,14,3.1);
      for(let i=0;i<9;i++){ // sawah berundak
        c.fillStyle=i%2?'#8fc45a':'#6faf4c';c.beginPath();c.moveTo(0,BH);
        for(let x=0;x<=BW;x+=32)c.lineTo(x,496+i*13+Math.sin(x*.008+i*.5)*8);
        c.lineTo(BW,BH);c.fill();
      }
      for(let i=0;i<15;i++){
        const x=70+i*139,y=505+i%3*8,hh=84+i%4*17;
        c.strokeStyle='#4a3a28';c.lineWidth=6;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+10,y-hh*.5,x+4,y-hh);c.stroke();
        c.strokeStyle='#1f6a45';c.lineWidth=7;
        for(let k=0;k<7;k++){const u=k/6*Math.PI;c.beginPath();c.moveTo(x+4,y-hh);c.quadraticCurveTo(x+4+Math.cos(u)*26,y-hh-26,x+4+Math.cos(u)*48,y-hh-Math.sin(u)*18+14);c.stroke();}
      }
    }else if(n===1){
      orb(c,1024,HZ-66,78,'#fff2c0','#ffcf7a');
      for(let i=0;i<13;i++){c.fillStyle=i%2?'#ff9c7c55':'#ffd0a044';c.fillRect((i*331)%BW-80,150+i*21,360+i%4*90,7+i%3*4);}
      const sea=c.createLinearGradient(0,HZ,0,BH);sea.addColorStop(0,'#f28a72');sea.addColorStop(.3,'#8d3f78');sea.addColorStop(1,'#2b1d58');
      c.fillStyle=sea;c.fillRect(0,HZ,BW,BH);
      for(let i=0;i<260;i++){
        const y=HZ+4+(i*i*7)%150,close=Math.max(0,1-Math.abs(((i*197)%BW)-1024)/(120+(y-HZ)*2.4));
        c.fillStyle=close>0?'#ffe9a8'+(close>.5?'d0':'80'):'#ffb09030';c.fillRect((i*197)%BW,y,20+(y-HZ)*.42,2.4);
      }
      for(const [x,s,f] of [[520,1,1],[1540,1.35,-1],[1300,.6,1]]){
        c.save();c.translate(x,HZ+26*s);c.scale(s*f,s);
        c.fillStyle='#251840';c.beginPath();c.moveTo(-70,0);c.quadraticCurveTo(0,34,78,-8);c.lineTo(60,14);c.quadraticCurveTo(0,40,-52,16);c.fill();
        c.fillStyle='#ffe3c4';c.beginPath();c.moveTo(4,-4);c.lineTo(4,-120);c.quadraticCurveTo(70,-60,56,-8);c.fill();
        c.fillStyle='#ff8a6a';c.beginPath();c.moveTo(-4,-8);c.lineTo(-4,-100);c.quadraticCurveTo(-44,-50,-46,-6);c.fill();c.restore();
      }
      hill(c,'#4d2c6a55',HZ+2,34,20,4);
    }else if(n===2){
      orb(c,560,170,40,'#ffe6fb','#ff8fe0');
      for(let j=0;j<2;j++)for(let i=0;i<46;i++){
        const x=i*46+j*17,hh=60+(i*i*47+j*83)%170,y=HZ+20-hh+j*26;
        c.fillStyle=j?m.near:m.mid;c.fillRect(x,y,42,BH-y);
        for(let k=0;k<11;k++)for(let q=0;q<3;q++)if((k*7+q*5+i*3)%5<2){
          c.fillStyle=['#ffd84a','#38f2ff','#ff5fc0'][(i+k)%3]+(j?'e0':'80');c.fillRect(x+6+q*12,y+9+k*16,6,8);
        }
      }
      for(let i=0;i<16;i++){ // tenda berlampu
        const x=i*132-20,y=HZ+62;
        for(let k=0;k<6;k++){c.fillStyle=k%2?'#fff2f8':['#ff3f8e','#23b8d9','#ff9b2f'][i%3];c.beginPath();c.moveTo(x+60,y-54);c.lineTo(x+k*20,y);c.lineTo(x+k*20+20,y);c.fill();}
        c.fillStyle='#1a1140';c.fillRect(x+6,y,108,80);c.fillStyle='#ffcf6a';c.fillRect(x+12,y+8,96,26);
      }
    }else if(n===3){
      orb(c,1120,214,64,'#f4ffe4','#c9ffc0');
      hill(c,m.far,420,150,14,.4);hill(c,m.mid,470,110,14,2.4);
      for(let i=0;i<130;i++){
        const x=(i*163)%BW,w=5+i%4*3,shade=i%3===0?'#0f4a40':i%3===1?'#1f6f56':'#0a3836';
        c.fillStyle=shade;c.fillRect(x,0,w,BH);
        c.fillStyle='#00000040';for(let y=(i*37)%70;y<BH;y+=70)c.fillRect(x-1,y,w+2,3);
        c.fillStyle='#2f8f63'+(i%2?'a0':'60');
        for(let k=0;k<5;k++){const y=(i*53+k*97)%360;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+30,y+3,x+52*(k%2?1:-1),y+30);c.quadraticCurveTo(x+12,y+16,x,y);c.fill();}
      }
      for(let i=0;i<5;i++){const y=390+i*44,f=c.createLinearGradient(0,y-40,0,y+50);f.addColorStop(0,'#c8ffe000');f.addColorStop(.5,'#c8ffe02e');f.addColorStop(1,'#c8ffe000');c.fillStyle=f;c.fillRect(0,y-40,BW,90);}
      c.save();c.translate(700,HZ+30);c.fillStyle='#123a38'; // pagoda
      for(let k=0;k<4;k++){const w=150-k*30,y=-k*56;c.fillStyle='#1d4a40';c.fillRect(-w*.36,y-50,w*.72,52);c.fillStyle='#ffc65a';c.fillRect(-w*.2,y-36,w*.4,20);c.fillStyle='#a8402f';c.beginPath();c.moveTo(-w*.72,y-42);c.quadraticCurveTo(-w*.4,y-54,-w*.28,y-74);c.lineTo(w*.28,y-74);c.quadraticCurveTo(w*.4,y-54,w*.72,y-42);c.fill();}
      c.restore();
    }else{
      for(let k=0;k<3;k++)for(let i=0;i<256;i++){
        const y=170+k*60+Math.sin(i*.04+k*2)*44,hh=130+Math.sin(i*.27+k)*30,f=c.createLinearGradient(0,y-hh,0,y);
        f.addColorStop(0,'#ff9cf000');f.addColorStop(.8,k===1?'#8ff4ff34':'#ffc6f030');f.addColorStop(1,'#ffffff00');c.fillStyle=f;c.fillRect(i*8,y-hh,8.5,hh);
      }
      orb(c,1024,250,84,'#fffbe6','#ffe49a');
      for(let i=0;i<6;i++){ // istana di kejauhan
        const x=1024+(i-2.5)*126,hh=130+(i%2?70:0)+(i===2||i===3?70:0);
        c.fillStyle='#8d86e6';c.fillRect(x-30,HZ-hh+60,60,hh);c.fillStyle='#ffd987';c.beginPath();c.moveTo(x-40,HZ-hh+62);c.quadraticCurveTo(x-34,HZ-hh+22,x,HZ-hh-12);c.quadraticCurveTo(x+34,HZ-hh+22,x+40,HZ-hh+62);c.fill();
        c.fillStyle='#fff0b8';for(let k=0;k<3;k++)c.fillRect(x-6,HZ-hh+80+k*28,12,16);
      }
      for(let i=0;i<34;i++)cloud(c,(i*211)%BW,HZ-6+(i*29)%130,1+i%3*.35,['#ffffff','#f3dcff','#ffe3ef'][i%3]+'d8');
    }
    // Redupkan bagian bawah supaya menyatu dengan lantai arena.
    const f=c.createLinearGradient(0,HZ+30,0,BH);f.addColorStop(0,m.near+'00');f.addColorStop(1,m.near+'d0');
    c.fillStyle=f;c.fillRect(0,HZ+30,BW,BH);
    sky.map.needsUpdate=true;
  }
  function paintFloor(n){
    const c=floorTex.c,m=moods[n];
    c.fillStyle=m.floor;c.fillRect(0,0,1024,1024);
    if(n===3||n===4){
      for(let y=0;y<8;y++)for(let x=0;x<8;x++){
        c.fillStyle=(x+y)%2?m.floor2:m.floor;c.fillRect(x*128,y*128,128,128);
        c.strokeStyle=n===4?'#c9a24a':'#1b382e';c.lineWidth=n===4?3:6;c.strokeRect(x*128,y*128,128,128);
      }
    }else for(let i=0;i<32;i++){
      c.fillStyle=i%2?m.floor2:m.floor;c.fillRect(i*32,0,32,1024);
      c.fillStyle='#00000030';c.fillRect(i*32,0,2,1024);
      for(let k=0;k<4;k++)c.fillRect(i*32,(i*311+k*257)%1024,32,2);
      c.strokeStyle='#ffffff10';c.lineWidth=2;c.beginPath();c.moveTo(i*32+12,0);c.lineTo(i*32+18,1024);c.stroke();
    }
    // Karpet lapangan dan genangan cahaya di bawah meja.
    const px=1024/20,pz=1024/18;
    c.save();c.translate(512,1024*((0+3.2)/18+.5));c.scale(px,pz);
    c.fillStyle=m.edge;c.fillRect(-2.6,-3.35,5.2,7.4);
    const a=c.createRadialGradient(0,0,.3,0,0,3.6);a.addColorStop(0,m.table);a.addColorStop(1,m.table+'00');
    c.fillStyle=a;c.fillRect(-2.6,-3.35,5.2,7.4);
    c.strokeStyle=m.accent;c.lineWidth=.05;c.strokeRect(-2.45,-3.2,4.9,7.1);
    c.restore();
    const v=c.createRadialGradient(512,700,160,512,690,720);v.addColorStop(0,'#ffffff1c');v.addColorStop(.5,'#00000010');v.addColorStop(1,'#000000a0');
    c.fillStyle=v;c.fillRect(0,0,1024,1024);
    floorTex.map.needsUpdate=true;
    const t=top.c,w=768,h=1380;
    const base=t.createLinearGradient(0,0,w,h);base.addColorStop(0,m.table);base.addColorStop(1,m.edge);
    t.fillStyle=m.table;t.fillRect(0,0,w,h);t.globalAlpha=.55;t.fillStyle=base;t.fillRect(0,0,w,h);t.globalAlpha=1;
    for(let i=0;i<5200;i++){t.fillStyle=i%2?'#ffffff0c':'#00000014';t.fillRect(i*331%w,i*i*17.3%h,2,2);}
    const shine=t.createRadialGradient(w*.36,h*.3,20,w*.4,h*.34,w*.8);
    shine.addColorStop(0,'#ffffff50');shine.addColorStop(.4,'#ffffff18');shine.addColorStop(1,'#ffffff00');
    t.fillStyle=shine;t.fillRect(0,0,w,h);
    t.fillStyle='#f7fdff';t.fillRect(0,0,w,11);t.fillRect(0,h-11,w,11);t.fillRect(0,0,11,h);t.fillRect(w-11,0,11,h);t.fillRect(w/2-2,0,4,h);
    top.map.needsUpdate=true;
    const s=sign.c;
    s.fillStyle=m.near;s.fillRect(0,0,1024,96);s.fillStyle=m.accent;s.fillRect(0,0,1024,7);s.fillRect(0,89,1024,7);
    s.font='900 46px system-ui';s.textAlign='center';s.textBaseline='middle';
    for(let i=0;i<2;i++)s.fillText(places[n].toUpperCase(),256+i*512,50);
    for(let i=0;i<3;i++){s.beginPath();s.arc(i*512,49,14,0,7);s.fill();}
    sign.map.needsUpdate=true;
  }

  /* ---------- Meja, net, papan pembatas ---------- */
  const tableSide=lit(0x083b70,30),metal=lit(0x2a3350,60),pale=lit(0xf4f8ff,40);
  const tableTop=new T.Mesh(box,[tableSide,tableSide,lit(0xffffff,75,{map:top.map,specular:0x445566}),tableSide,tableSide,tableSide]);
  tableTop.scale.set(W*2,.05,L*2);tableTop.position.y=-.025;tableTop.castShadow=tableTop.receiveShadow=true;scene.add(tableTop);
  mesh(box,pale,0,-.028,L+.004,W*2+.012,.03,.012);
  for(const x of [-1,1])for(const z of [-1,1]){mesh(box,metal,x*.62,-.4,z*.95,.07,.7,.07,scene,true);mesh(box,metal,x*.62,-.74,z*.95,.1,.04,.4);}
  for(const z of [-1,1])mesh(box,metal,0,-.5,z*.95,1.24,.05,.05);
  const netTex=texture(512,64);
  {
    const c=netTex.c;c.clearRect(0,0,512,64);c.strokeStyle='#f3f8ffb8';c.lineWidth=1.2;
    for(let x=0;x<=512;x+=8){c.beginPath();c.moveTo(x,0);c.lineTo(x,64);c.stroke();}
    for(let y=0;y<=64;y+=8){c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke();}
    c.fillStyle='#ffffff';c.fillRect(0,0,512,8);netTex.map.needsUpdate=true;
  }
  const netGeo=new T.PlaneGeometry(W*2+.24,NET,36,4),netBase=netGeo.attributes.position.array.slice();
  const net=mesh(netGeo,new T.MeshBasicMaterial({map:netTex.map,transparent:true,side:T.DoubleSide,depthWrite:false}),0,NET/2,0);
  for(const x of [-1,1]){mesh(tube,metal,x*(W+.12),.05,0,.014,.24,.014,scene,true);mesh(box,metal,x*(W+.06),-.03,0,.14,.04,.07);}
  const signs=[];
  for(const [x,z,w,r] of [[0,-3.75,7.2,0],[-3.4,-1.6,4.4,Math.PI/2],[3.4,-1.6,4.4,-Math.PI/2]]){
    const b=mesh(new T.PlaneGeometry(w,.56),flat(0xffffff,{map:sign.map}),x,FLOOR+.3,z);b.rotation.y=r;signs.push(b);
  }

  /* ---------- Isi arena ---------- */
  const dummy=new T.Object3D(),tint=new T.Color();
  function batch(geo,mat,count,parent=scene){
    const m=new T.InstancedMesh(geo,mat,count);m.frustumCulled=false;parent.add(m);return m;
  }
  function put(m,i,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
  }
  const FANS=S.bot?60:126;
  const crowd=batch(new T.CapsuleGeometry(.17,.34,3,8),lit(0xffffff,6),FANS),heads=batch(new T.SphereGeometry(.125,10,8),lit(0xffffff,6),FANS);
  const seats=[];
  for(let i=0;i<FANS;i++){
    const row=i%3,k=Math.floor(i/3);
    if(k<26)seats.push([(k-12.5)*.36+(row%2)*.18,row,-4.55-row*.62]);
    else{const s=k%2?1:-1,j=(k-26)>>1;seats.push([s*(4.1+row*.55),row,-3.6+j*.5]);}
  }
  const risers=[0,1,2].map(r=>mesh(box,lit(0x222a44,4),0,FLOOR+.12+r*.2,-4.6-r*.62,11,.24+r*.4,.6));
  let props=new T.Group(),spin=null,bulbs=null,lamps=[];
  scene.add(props);
  const beamMat=new T.MeshBasicMaterial({map:ray.map,transparent:true,opacity:.13,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const beams=[-1,1].map(s=>{const m=mesh(new T.ConeGeometry(1.25,4.6,28,1,true),beamMat,s*1.55,1.8,-2.5);m.rotation.z=s*-.3;return m;});
  const motes=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({map:soft.map,size:.075,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75}));
  motes.geometry.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:210},(_,i)=>{
    const k=Math.floor(i/3);return i%3===0?Math.sin(k*12.9)*4.4:i%3===1?.1+Math.abs(Math.sin(k*7.7))*2.7:-4+Math.sin(k*4.1)*3.4;
  }),3));
  scene.add(motes);
  function dispose(group){
    group.traverse(o=>{if(o.isSprite)o.material.dispose();if(o.isMesh){if(o.userData.own)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();for(const m of [].concat(o.material))if(m.userData.own)m.dispose();}});
    scene.remove(group);
  }
  const own=m=>{m.userData.own=true;return m;};
  function garland(p,y,z,span,sag,count,colors,size,glow){
    const m=batch(glow?ballGeo:new T.ConeGeometry(1,1.7,3),own(flat(0xffffff)),count,p);m.userData.own=!glow;
    for(let i=0;i<count;i++){
      const u=i/(count-1)*2-1,yy=y-sag*(1-u*u);
      if(glow)put(m,i,u*span,yy,z,size,size,size);else put(m,i,u*span,yy-size*.8,z,size,size,size*.12,Math.PI,0,0);
      m.setColorAt(i,tint.set(colors[i%colors.length]));
    }
    const wire=mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-span,y,z),new T.Vector3(0,y-sag*2,z),new T.Vector3(span,y,z)),24,.008,4),own(flat(0x20182c)),0,0,0,1,1,1,p);
    wire.userData.own=true;
    return m;
  }
  function build(n){
    dispose(props);props=new T.Group();scene.add(props);spin=bulbs=null;lamps=[];
    const p=props,m=moods[n],wood=own(lit(n===0?0x7a4a26:0x4a2c3a,14));
    const pillar=(x,z,r,h,mat,geo=tube)=>mesh(geo,mat,x,FLOOR+h/2,z,r,h,r,p);
    const lantern=(x,y,z,s,color)=>{
      const o=mesh(ballGeo,own(flat(color)),x,y,z,s,s*1.18,s,p);
      for(const k of [-1,1])mesh(tube,wood,x,y+k*s*1.14,z,s*.42,s*.16,s*.42,p);
      const halo=new T.Sprite(own(new T.SpriteMaterial({map:soft.map,color,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false})));
      halo.position.set(x,y,z+.02);halo.scale.setScalar(s*6);p.add(halo);lamps.push(halo);return o;
    };
    if(n===0){
      for(const x of [-3.1,3.1])for(const z of [-3.9,-1.2]){pillar(x,z,.13,4,wood);mesh(box,wood,x,FLOOR+.12,z,.42,.24,.42,p);}
      for(const z of [-3.9,-1.2])mesh(box,wood,0,2.72,z,6.8,.2,.18,p);
      garland(p,2.62,-3.8,3.1,.42,26,['#e8475d','#ffffff'],.13);garland(p,2.5,-2.4,3.1,.5,22,m.cloth,.12);
      for(const x of [-1.5,1.5])lantern(x,2.12,-3.7,.17,0xffdf9a);
    }else if(n===1){
      for(const x of [-3.2,-1.6,1.6,3.2]){pillar(x,-4,.075,2.5,wood);lantern(x,1.62,-3.96,.15,0xffa65c);}
      for(const x of [-3.2,3.2]){pillar(x,-1.4,.09,3.4,wood);lantern(x*.97,2.1,-1.35,.17,0xffc27a);}
      bulbs=garland(p,2.55,-2.6,3.2,.5,30,['#ffd98a','#ff9a6a','#fff3cf'],.045,true);
      garland(p,2.75,-3.9,3.4,.35,30,['#fff3cf','#ffb27a'],.045,true);
    }else if(n===2){
      spin=new T.Group();spin.position.set(1.9,2.3,-9.6);p.add(spin);
      const steel=own(flat(0x6a4fd8)),r=2.35;
      const hoop=mesh(new T.TorusGeometry(r,.04,8,60),steel,0,0,0,1,1,1,spin),hoop2=mesh(new T.TorusGeometry(r*.62,.025,8,48),steel,0,0,0,1,1,1,spin);
      hoop.userData.own=hoop2.userData.own=true;
      const lights=batch(ballGeo,own(flat(0xffffff)),72,spin),cars=batch(ballGeo,own(flat(0xffffff)),12,spin);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const s=mesh(box,steel,Math.cos(a)*r/2,Math.sin(a)*r/2,0,r,.03,.03,spin);s.rotation.z=a;
        put(cars,i,Math.cos(a)*r,Math.sin(a)*r,.06,.2,.2,.14);cars.setColorAt(i,tint.set(m.cloth[i%4]));
      }
      for(let i=0;i<72;i++){const a=i*Math.PI/36;put(lights,i,Math.cos(a)*r,Math.sin(a)*r,.07,.045,.045,.045);lights.setColorAt(i,tint.set(i%2?'#ffe27a':'#7af4ff'));}
      for(const x of [-2.9,2.9]){ // tiang neon
        for(const [c,d] of [[0xff3fb0,0],[0x38f2ff,.13]]){mesh(box,own(flat(c)),x+Math.sign(x)*d,.95,-3.9,.05,3.4,.05,p);}
        lantern(x,2.75,-3.9,.13,0xff7ad0);
      }
      bulbs=garland(p,2.7,-2.6,3.2,.55,34,['#ff5fb4','#ffe27a','#5ff2ff','#9a7bff'],.048,true);
      garland(p,2.9,-3.9,3.2,.4,34,['#5ff2ff','#ffe27a','#ff5fb4'],.048,true);
    }else if(n===3){
      const cane=batch(tube,own(lit(0x3f9a5a,40)),26,p),ringed=batch(tube,own(lit(0x9ed67a,30)),130,p);
      for(let i=0;i<26;i++){
        const s=i%2?1:-1,x=s*(2.75+((i*37)%11)*.17),z=-6.6+((i*53)%13)*.5,r=.05+i%3*.014,tilt=s*(.02+i%4*.018);
        put(cane,i,x,1.6,z,r,5,r,0,0,tilt);cane.setColorAt(i,tint.set(['#3d8f58','#5fae5f','#2c7350'][i%3]));
        for(let k=0;k<5;k++)put(ringed,i*5+k,x-Math.sin(tilt)*(k*.78-1.6),FLOOR+.8+k*.78,z,r*1.16,.03,r*1.16,0,0,tilt);
      }
      const leaf=batch(new T.ConeGeometry(1,1,4),own(lit(0x58b06a,10,{side:T.DoubleSide})),90,p);leaf.userData.own=true;
      for(let i=0;i<90;i++){
        const s=i%2?1:-1;put(leaf,i,s*(2.3+((i*29)%17)*.14),1.7+((i*31)%13)*.14,-6.3+((i*43)%19)*.32,.055,.52,.012,0,(i*7)%6,s*(1.9+Math.sin(i)*.5));
        leaf.setColorAt(i,tint.set(i%3?'#4fa863':'#8fd67a'));
      }
      const stone=own(lit(0x7d8f86,4));
      for(const x of [-2.5,2.5]){
        mesh(tube,stone,x,FLOOR+.4,-3.95,.13,.8,.13,p);mesh(box,stone,x,.12,-3.95,.46,.08,.46,p);mesh(box,own(flat(0xffcf6a)),x,.31,-3.95,.26,.28,.26,p);
        const roof=mesh(new T.ConeGeometry(.44,.3,4),stone,x,.61,-3.95,1,1,1,p);roof.rotation.y=Math.PI/4;roof.userData.own=true;
        const halo=new T.Sprite(own(new T.SpriteMaterial({map:soft.map,color:0xffc45a,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false})));
        halo.position.set(x,.32,-3.75);halo.scale.setScalar(1.5);p.add(halo);lamps.push(halo);
      }
      for(const x of [-1.2,1.2])lantern(x,2.25,-3.6,.17,0xff7a4a);
      garland(p,2.6,-3.6,3,.3,18,['#ffd36b'],.03,true);
    }else{
      const marble=own(lit(0xf6f1ff,60)),gold=own(lit(0xffc94a,90,{emissive:0x5a3500}));
      for(const x of [-3.2,-1.95,1.95,3.2]){
        const z=Math.abs(x)<2?-4:-2.9;
        pillar(x,z,.16,3.5,marble);mesh(box,gold,x,FLOOR+.1,z,.48,.2,.48,p);mesh(box,gold,x,2.78,z,.5,.16,.5,p);
        mesh(ballGeo,gold,x,3,z,.15,.15,.15,p);
      }
      mesh(box,marble,0,2.98,-4,4.6,.24,.4,p);mesh(box,gold,0,2.83,-3.86,4.6,.05,.2,p);
      spin=new T.Group();spin.position.set(0,2.3,-7.5);p.add(spin);
      for(const [r,w] of [[1.75,.05],[1.35,.03]]){const o=mesh(new T.TorusGeometry(r,w,10,64),gold,0,0,0,1,1,1,spin);o.userData.own=true;}
      const rays=batch(new T.ConeGeometry(1,1,4),gold,16,spin);rays.userData.own=true;
      for(let i=0;i<16;i++){const a=i*Math.PI/8,q=2;put(rays,i,Math.cos(a)*q,Math.sin(a)*q,0,.09,i%2?.34:.56,.05,0,0,a-Math.PI/2);}
      const fluff=batch(ballGeo,own(flat(0xffffff,{transparent:true,opacity:.86})),46,p);
      for(let i=0;i<46;i++){const s=i%2?1:-1;put(fluff,i,s*(2.95+((i*17)%12)*.3),FLOOR+.02+((i*7)%5)*.05,-6.8+((i*29)%15)*.36,.52,.3,.42);fluff.setColorAt(i,tint.set(['#ffffff','#f4e4ff','#ffe9f2'][i%3]));}
      garland(p,2.72,-3.4,3.1,.45,26,['#ffd35a','#ffffff'],.045,true);
    }
  }
  function venue(n){
    if(venueKey===n)return;
    venueKey=n;
    const m=moods[n];
    paintSky(n);paintFloor(n);build(n);
    tableSide.color.set(m.edge);lamp.color.set(m.lamp);fill.color.set(m.sky3);fill.groundColor.set(m.ground);rim.color.set(m.rim);
    lamp.intensity=[2.3,2,1.8,1.9,2.1][n];fill.intensity=[1.6,1.35,1.15,1.25,1.5][n];
    beamMat.color.set(m.accent);beamMat.opacity=[.05,.08,.15,.12,.1][n];
    motes.material.color.set(['#fff0b0','#ffc89a','#ff9ae8','#d8ff8a','#ffffff'][n]);
    for(const r of risers)r.material.color.set(m.near);
    for(let i=0;i<FANS;i++){
      crowd.setColorAt(i,tint.set(m.cloth[(i*7+(i>>2))%5]).multiplyScalar(.7-(i%3)*.15));
      heads.setColorAt(i,tint.set(['#8a5236','#c98a5e','#efb98a','#6b3d2b'][(i*5+(i>>3))%4]).multiplyScalar(1-(i%3)*.15));
    }
    crowd.instanceColor.needsUpdate=heads.instanceColor.needsUpdate=true;
  }

  /* ---------- Bet dan pemain ---------- */
  function paddle(){
    const root=new T.Group(),face=texture(256,256);
    const rubber=lit(0xffffff,30,{map:face.map}),edge=lit(0x1c1420,40),wood=lit(0xd99a55,20),grip=lit(0x7d3b22,20);
    const rim=mesh(disc,edge,0,.115,0,.083,.016,.087,root,true);rim.rotation.x=Math.PI/2;
    for(const s of [-1,1]){const d=mesh(new T.CircleGeometry(.079,36),rubber,0,.115,s*.0088,1,1.05,1,root);if(s<0)d.rotation.y=Math.PI;}
    mesh(box,wood,0,.032,0,.05,.05,.017,root);mesh(capsule,grip,0,-.035,0,.0155,.034,.0145,root,true);
    root.wear=s=>{
      const c=face.c;c.save();c.setTransform(1,0,0,1,128,128);s.face(c,124,s);c.restore();face.map.needsUpdate=true;
      rubber.shininess=s.shine;edge.color.set(s.edge);wood.color.set(s.wood);grip.color.set(s.grip);edge.emissive.set(s.id==='dasar'?0:s.edge).multiplyScalar(.35);
    };
    scene.add(root);return root;
  }
  const myBat=paddle(),foeBatMesh=paddle();
  myBat.scale.setScalar(1.55);foeBatMesh.scale.setScalar(1.45);
  const up=new T.Vector3(0,1,0),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3();
  function bone(m,a,b,r){ // rentangkan tabung di antara dua titik
    vc.subVectors(b,a);const len=vc.length()||.001;
    m.position.addVectors(a,b).multiplyScalar(.5);m.scale.set(r,len,r);m.quaternion.setFromUnitVectors(up,vc.divideScalar(len));
  }
  const skinMat=lit(0xc98a5e,14),shirt=lit(0xe0344a,16),shorts=lit(0x18203c,12),trim=lit(0xffffff,16),hair=lit(0x20151c,30),ink=flat(0x1a1018),whiteMat=flat(0xffffff);
  const limb=(mat,geo=tube)=>mesh(geo,mat,0,0,0,.05,.3,.05,scene,true);
  const foe={
    torso:mesh(capsule,shirt,0,0,0,.17,.19,.115,scene,true),hips:mesh(capsule,shorts,0,0,0,.155,.09,.115,scene,true),
    neck:limb(skinMat),head:new T.Group(),
    arm:[limb(shirt),limb(skinMat),limb(shirt),limb(skinMat)],leg:[limb(shorts),limb(skinMat),limb(shorts),limb(skinMat)],
    joints:Array.from({length:8},(_,i)=>mesh(ballGeo,i<2?shirt:i<6?skinMat:trim,0,0,0,.05,.05,.05,scene,true)),
    stripe:mesh(box,trim,0,0,0,.3,.04,.01)
  };
  scene.add(foe.head);
  mesh(ballGeo,skinMat,0,0,0,.125,.145,.13,foe.head,true);
  for(const s of [-1,1]){
    mesh(ballGeo,skinMat,s*.123,-.005,0,.022,.035,.022,foe.head);
    mesh(ballGeo,whiteMat,s*.047,.018,.112,.026,.03,.016,foe.head);mesh(ballGeo,ink,s*.045,.016,.124,.013,.017,.01,foe.head);
  }
  const brows=[-1,1].map(s=>mesh(box,hair,s*.048,.066,.121,.052,.012,.014,foe.head));
  const mouth=mesh(ballGeo,flat(0x7a2430),0,-.062,.112,.034,.012,.014,foe.head);
  mesh(ballGeo,skinMat,0,-.018,.13,.017,.02,.017,foe.head);
  const styleHair=[
    [mesh(ballGeo,hair,0,.045,-.02,.134,.122,.132,foe.head)],
    [mesh(ballGeo,hair,0,.05,-.018,.133,.115,.131,foe.head),mesh(tube,trim,0,.062,0,.133,.03,.138,foe.head)],
    [mesh(ballGeo,shirt,0,.06,-.012,.137,.11,.137,foe.head),mesh(box,shirt,0,.075,.15,.19,.016,.13,foe.head)],
    [mesh(ballGeo,hair,0,.045,-.02,.133,.12,.131,foe.head),mesh(ballGeo,hair,0,.18,-.05,.06,.06,.06,foe.head)],
    Array.from({length:9},(_,i)=>{const m=mesh(new T.ConeGeometry(.048,.13,6),hair,Math.sin(i*2.1)*.07,.13+(i%3)*.012,Math.cos(i*2.1)*.07-.02,1,1,1,foe.head);m.rotation.set(Math.cos(i*2.1)*.6-.1,0,-Math.sin(i*2.1)*.7);return m;}).concat(mesh(ballGeo,hair,0,.04,-.022,.133,.118,.13,foe.head))
  ];
  const goldMat=lit(0xffc62e,95,{emissive:0x6a4300}),crown=new T.Group();foe.head.add(crown);
  {
    const c=new T.Mesh(new T.CylinderGeometry(.128,.115,.065,18,1,true),goldMat);c.material.side=T.DoubleSide;c.position.y=.14;crown.add(c);
    for(let i=0;i<7;i++){const a=i*Math.PI*2/7;mesh(new T.ConeGeometry(.026,.09,5),goldMat,Math.sin(a)*.12,.205,Math.cos(a)*.12,1,1,1,crown);mesh(ballGeo,flat(i%2?0xff3f6a:0x5fe6ff),Math.sin(a)*.126,.142,Math.cos(a)*.126,.014,.014,.014,crown);}
  }
  const capeGeo=new T.PlaneGeometry(.62,.95,8,10),capeBase=capeGeo.attributes.position.array.slice();
  const cape=mesh(capeGeo,new T.MeshPhongMaterial({color:0x8d1238,side:T.DoubleSide,shininess:30}),0,.18,-2.2,1,1,1,scene,true);
  // Tangan pemain di depan kamera.
  const mySleeve=mesh(tube,lit(0x1fb8a6,16),0,0,0,.06,.4,.06),myArm=mesh(tube,skinMat.clone(),0,0,0,.04,.4,.04),myHand=mesh(ballGeo,myArm.material,0,0,0,.048,.052,.05);
  myArm.material.color.set(0xd79a6c);

  /* ---------- Bola, jejak, penanda, percikan ---------- */
  const ballMat=lit(0xffffff,50),ball=mesh(ballGeo,ballMat,0,0,0,.034,.034,.034);
  const glow=new T.Sprite(new T.SpriteMaterial({map:soft.map,color:0xffb347,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));scene.add(glow);
  const blob=mesh(new T.CircleGeometry(1,24),flat(0x000814,{transparent:true,opacity:.5,depthWrite:false}));blob.rotation.x=-Math.PI/2;
  const TRAIL=22,trailGeo=new T.BufferGeometry();
  trailGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(TRAIL*6),3));
  trailGeo.setAttribute('color',new T.BufferAttribute(new Float32Array(TRAIL*6),3));
  trailGeo.setIndex(Array.from({length:(TRAIL-1)*6},(_,i)=>Math.floor(i/6)*2+[0,1,2,1,3,2][i%6]));
  const ribbon=new T.Mesh(trailGeo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
  ribbon.frustumCulled=false;scene.add(ribbon);
  const cue=(r,w)=>{const m=mesh(new T.RingGeometry(r-w,r,48),flat(0xffffff,{transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=8;return m;};
  const inner=cue(.095,.014),outer=cue(1,.055);
  const spot=(r,w)=>{const m=mesh(new T.RingGeometry(r-w,r,40),flat(0xffffff,{transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.renderOrder=2;return m;};
  const mark=spot(.12,.022),dot=spot(.035,.035),ripples=Array.from({length:6},()=>{const m=spot(1,.13);m.life=0;return m;});
  let rippleAt=0;
  function ripple(x,y,z,color,size){
    const water=skin.id==='safir';
    for(let i=0;i<(water?3:1);i++){
      const m=ripples[rippleAt++%6];m.life=1+i*.32;m.size=size*(water?1.5:1);m.material.color.set(water?'#8ff0ff':color);m.position.set(x,y+.004+i*.001,z);
    }
  }
  const SPARKS=90,sparks=batch(new T.OctahedronGeometry(1),flat(0xffffff),SPARKS);
  const bits=Array.from({length:SPARKS},()=>({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0}));
  let bitAt=0,noise=1;
  const wild=()=>(noise=noise*16807%2147483647)/2147483647; // acak hiasan, terpisah dari acak permainan
  function burst(x,y,z,count,speed,colors,size=.014,life=.55){
    if(still())count=Math.ceil(count/5);
    for(let i=0;i<count;i++){
      const k=bitAt++%SPARKS,b=bits[k],a=wild()*6.28,u=wild()*2-.6;
      Object.assign(b,{x,y,z,vx:Math.cos(a)*speed*wild(),vy:u*speed*.8,vz:Math.sin(a)*speed*wild(),life:life*(.6+wild()*.6),size:size*(.6+wild())});
      sparks.setColorAt(k,tint.set(colors[i%colors.length]));
    }
    if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true;
  }
  for(let i=0;i<SPARKS;i++)sparks.setColorAt(i,tint.set('#ffffff'));

  /* ---------- Keadaan tampilan ---------- */
  const spinOf=b=>b.next?'datar':Math.abs(b.side)>.2?'samping':b.top>.15?'atas':b.top<-.15?'bawah':'datar';
  const spinColor={datar:'#ffffff',atas:'#ff9a3d',bawah:'#4fc3ff',samping:'#d58bff'};
  const foeWear={rubber:'#2b6bf0',deep:'#0b2a77',edge:'#10182c',wood:'#c98f55',grip:'#26324f',shine:30,id:'dasar'};
  function wear(){
    skin=S.skins.data(ID);myBat.wear(skin);foeBatMesh.wear({...foeWear,...(g&&g.def.boss?{rubber:'#ffc62e',deep:'#a34d06',edge:'#fff0a8'}:{}),face:skin.face});
  }
  document.addEventListener('supis:skin',()=>{if(g)wear();});
  function dress(){
    const d=g.def,i=(d.level||1)-1,c=moods[d.chapter].cloth;
    shirt.color.set(d.boss?['#b3202e','#0f5f8a','#c81f8a','#e9e4d8','#fff6e0'][d.chapter]:c[i%5]).multiplyScalar(d.boss?1:.92);
    shorts.color.set(['#18203c','#3a1c2c','#123640','#2c2a30'][i%4]);
    skinMat.color.set(d.boss?['#c98a5e','#d79a6c','#efb98a','#d79a6c','#e0a878'][d.chapter]:['#c98a5e','#a3653f','#efb98a','#b87850','#8a5236'][(i*3+d.chapter)%5]);
    hair.color.set(['#20151c','#4a2a18','#101820','#6b3a1c','#c9ccd8'][(i*2+d.chapter)%5]);
    styleHair.forEach((list,k)=>list.forEach(m=>{m.visible=k===(d.boss?0:(i+d.chapter)%5);}));
    crown.visible=cape.visible=d.boss;
    cape.material.color.set(['#8d1238','#0b3f7a','#4a148c','#1f5a44','#a8740c'][d.chapter]);
  }
  function hud(){
    if(!g.def.duel){shell.setHud('level',g.def.level+'/50');shell.setHud('points',g.us+' : '+g.them);shell.setHud('score',g.score);}
    mePoint.textContent=g.us;foePoint.textContent=g.them;foeName.textContent=g.def.name;
    board.dataset.serve=g.server;board.dataset.final=matchPoint(g)&&g.phase!=='end'?'ya':'';
  }
  function reset(level,duel){
    g=duel?.active?duelMatch(duel,shell.net):match(level);
    clock=botWait=callTime=shake=slow=flash=0;drag=null;plan=null;lead=0;
    aim={x:0,power:.45,top:.35,side:0};look={x:0,z:0,zoom:0};
    batPos=new T.Vector3(.3,.1,1.85);foeBat=new T.Vector3(-.1,.16,-1.7);batSwing=9;
    trail=[];for(const b of bits)b.life=0;for(const r of ripples)r.life=0;
    venue(g.def.chapter);dress();wear();hud();say('');
    if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
  }
  function say(text,tone='',time=1){
    callout.textContent=text;callout.dataset.tone=tone;callTime=text?time:0;
    callout.classList.remove('is-on');if(text){void callout.offsetWidth;callout.classList.add('is-on');}
  }
  const label=(el,v)=>{if(el.textContent!==v)el.textContent=v;};

  let width=0,height=0,ratio=Math.min(S.bot?1:1.75,devicePixelRatio),last=0,lag=0;
  function hold(target,x,y,z,k){target.x+=(x-target.x)*k;target.y+=(y-target.y)*k;target.z+=(z-target.z)*k;}
  function drawFoe(dt){
    const f=g.foe,b=g.ball,t=clock,p=g.phase==='rally'&&b.by==='us'&&!b.next?f.plan:null,big=g.def.boss?1.12:1;
    const near=p&&b.z<.4,after=clamp(1-f.swing/.34,0,1);
    const reach=p?clamp(p.x,f.x-.36,f.x+.36):f.x-.06;
    const k=1-Math.exp(-dt*(near?17:9));
    if(f.swing<.3)hold(foeBat,foeBat.x*.9+f.x*.1,.42,-1.38,1-Math.exp(-dt*22));
    else if(g.phase==='toss')hold(foeBat,f.x-.34,.2+.05*Math.sin(t*6),-1.86,k);
    else hold(foeBat,near?reach:f.x-.1,near?clamp(p.y,.06,.8):.18+.02*Math.sin(t*5),near?p.z-.12:-1.72,k);
    const x=f.x+.24,run=clamp((f.goal-f.x)*3,-1,1),bob=still()?0:Math.abs(Math.sin(t*5.5))*.018;
    const over=g.phase==='point'&&!still(),glad=over&&g.outcome.side==='them',sad=over&&g.outcome.side==='us';
    const hop=glad?Math.abs(Math.sin(t*9))*.12:0,z=-2.02,hipY=FLOOR+.86*big-.05+bob+hop,neckY=hipY+.52*big-(sad?.05:0),lean=.1+(sad?.09:0);
    foe.hips.position.set(x,hipY,z);
    foe.torso.position.set(x-run*.02,hipY+.3*big,z+lean*.55);foe.torso.rotation.set(lean*1.2,-(foeBat.x-x)*.5+after*.5,run*-.1);foe.torso.scale.set(.17*big,.19*big,.115*big);
    foe.stripe.position.set(x-run*.02,hipY+.36*big,z+lean*.6+.112*big);foe.stripe.rotation.copy(foe.torso.rotation);
    foe.head.position.set(x-run*.03,neckY+.2*big,z+.12);foe.head.scale.setScalar(1.12*big);
    foe.head.rotation.set((sad?.45:.08)-clamp(b.y,0,.8)*.16,clamp((b.x-x)*.45,-.6,.6),glad?Math.sin(t*9)*.16:run*-.07);
    va.set(x,neckY-.06,z+.06);vb.set(x-run*.03,neckY+.1,z+.11);bone(foe.neck,va,vb,.045*big);
    brows[0].rotation.z=sad?.4:g.def.boss?-.42:-.16;brows[1].rotation.z=-brows[0].rotation.z;
    mouth.scale.set(glad?.05:.034,glad?.028:sad?.009:.013,.014);
    const joint=(i,v,r)=>{foe.joints[i].position.copy(v);foe.joints[i].scale.setScalar(r*big);};
    const arm=(i,sx,hx,hy,hz)=>{
      const s=va.set(x+sx*.2*big,neckY-.07,z+.05).clone(),h=new T.Vector3(hx,hy,hz),d=s.distanceTo(h),m=new T.Vector3().addVectors(s,h).multiplyScalar(.5);
      const bend=Math.sqrt(Math.max(.002,.31*.31*big*big-d*d/4));
      m.x+=sx*bend*.65;m.y-=bend*.75;
      bone(foe.arm[i*2],s,m,.05*big);bone(foe.arm[i*2+1],m,h,.037*big);
      joint(i,s,.066);joint(2+i,m,.04);joint(4+i,h,.05);
    };
    arm(0,-1,foeBat.x,foeBat.y-.09,foeBat.z-.02);
    const up2=glad?.42:0;
    arm(1,1,x+.3+up2*.2,neckY-.34+up2*1.5+.03*Math.sin(t*5),z+.24);
    for(const s of [0,1]){
      const side=s?1:-1,step=Math.sin(t*13+s*Math.PI)*Math.abs(run)*.14;
      const h=new T.Vector3(x+side*.09,hipY-.05,z),q=new T.Vector3(x+side*.2+step*.3,FLOOR+.06+Math.max(0,step)*.5+hop,z+.02+(s?-.05:.08)),m=new T.Vector3().addVectors(h,q).multiplyScalar(.5);
      m.z+=.13;m.x+=side*.03;
      bone(foe.leg[s*2],h,m,.074*big);bone(foe.leg[s*2+1],m,q,.045*big);
      joint(6+s,q,.075);foe.joints[6+s].scale.z*=1.5;
    }
    foeBatMesh.position.copy(foeBat);foeBatMesh.position.y-=.12;
    foeBatMesh.rotation.set(.25-after*.9,-.15+(foeBat.x-x)*.3,.35+(foeBat.x-x+.3)*-.9);
    if(cape.visible){
      const a=capeGeo.attributes.position.array;
      for(let i=0;i<a.length;i+=3){const v=.5-capeBase[i+1]/.95;a[i]=capeBase[i]*(1+v*.35);a[i+2]=-v*.16-(still()?0:Math.sin(t*4+v*4+capeBase[i]*5)*.05*v);}
      capeGeo.attributes.position.needsUpdate=true;cape.position.set(x-run*.03,neckY-.47,z-.09);cape.rotation.z=run*.12;
    }
  }
  function drawBat(dt){
    const b=g.ball,p=g.phase==='rally'&&b.by==='them'&&!b.next?g.contact:null;
    const follow=clamp(1-batSwing/.3,0,1);
    if(g.phase==='serve')hold(batPos,b.x+.13+aim.x*.05,.17,1.86,1-Math.exp(-dt*12));
    else if(follow>0)hold(batPos,batPos.x-Math.sign(batPos.x||1)*.004+aim.x*.02,.5,1.42,1-Math.exp(-dt*15));
    else if(p){
      const ready=clamp(1-untilIdeal(g)/.9,0,1);
      hold(batPos,p.x+.035,clamp(p.y,.05,.85)-.03,p.z+.2+.06*(1-ready),1-Math.exp(-dt*(5+ready*12)));
    }else hold(batPos,.26+look.x*.4,.12+(still()?0:Math.sin(clock*3)*.012),1.86,1-Math.exp(-dt*5));
    myBat.position.copy(batPos);myBat.position.y-=.15;
    const tilt=clamp(batPos.x*-.85,-.8,.7);
    myBat.rotation.set(-.12-follow*1.05*(plan&&plan.top<0?-.5:1),batPos.x*-.35+(plan?plan.side*follow*.9:0),tilt+follow*.35);
    va.set(0,-.05,0).multiplyScalar(1.55).applyEuler(myBat.rotation).add(myBat.position);
    myHand.position.copy(va);
    vb.set(batPos.x*.65+.34,-.48,2.62);bone(myArm,va,vb.clone().lerp(va,.4),.036);bone(mySleeve,vb.clone().lerp(va,.44),vb,.062);
  }
  function drawBall(dt){
    const b=g.ball,by=b.by,heat=g.phase==='rally'?g.heat:0,kind=spinOf(b),color=by?spinColor[kind]:'#ffffff';
    let {x,y,z}=b;
    if(g.phase==='toss'&&!g.peer){x=foeBat.x+.2;y=foeBat.y+.02+Math.max(0,Math.sin(clamp((g.time-.45)/.6,0,1)*Math.PI))*.32;z=-1.62;}
    if(g.phase==='serve')y+=still()?0:.03*Math.abs(Math.sin(clock*3.2));
    ball.position.set(x,y,z);
    ballMat.color.set(heat>.35?'#fff0c8':'#ffffff');ballMat.emissive.set('#ff5a14').multiplyScalar(Math.max(0,heat-.25)*.9);
    const fog=b.fog&&by==='them'&&!b.bounced?clamp(1.15-Math.abs(z+.35)*1.5,0,.86):0;
    ballMat.transparent=fog>0;ballMat.opacity=1-fog;
    ball.rotation.x=clock*(b.top||.3)*30;
    glow.position.copy(ball.position);glow.material.color.set(heat>.3?'#ff7a24':color);
    glow.material.opacity=(.22+heat*.55)*(1-fog);glow.scale.setScalar(.2+heat*.26+(b.smash?.14:0));
    const over=Math.abs(x)<=W&&Math.abs(z)<=L,h=y-(over?0:FLOOR);
    blob.position.set(x,(over?0:FLOOR)+.004,z);blob.scale.setScalar(.036+clamp(h,0,1.2)*.03);blob.material.opacity=.62-clamp(h,0,1)*.3;
    // Pita jejak mengikuti warna putaran, menyala saat reli panjang.
    trail.unshift([x,y,z]);if(trail.length>TRAIL)trail.pop();
    const pos=trailGeo.attributes.position.array,col=trailGeo.attributes.color.array;
    const flash2=b.smash&&skin.id==='perak',wide=(flash2?.05:.022)+heat*.016;
    tint.set(flash2?skin.glow:heat>.45?'#ff7a24':color);
    const power=g.phase==='rally'||g.phase==='point'?(.5+heat*.5)*(1-fog):0;
    for(let i=0;i<TRAIL;i++){
      const q=trail[Math.min(i,trail.length-1)],n=trail[Math.min(i+1,trail.length-1)],u=1-i/(TRAIL-1),w=wide*u;
      const dx=n[0]-q[0],dy=n[1]-q[1],len=Math.hypot(dx,dy)||1,nx=-dy/len*w,ny=dx/len*w;
      pos.set([q[0]+nx,q[1]+ny,q[2],q[0]-nx,q[1]-ny,q[2]],i*6);
      const c=u*u*power;col.set([tint.r*c,tint.g*c,tint.b*c,tint.r*c,tint.g*c,tint.b*c],i*6);
    }
    trailGeo.attributes.position.needsUpdate=trailGeo.attributes.color.needsUpdate=true;
    // Lingkaran luar mengecil dan bertemu lingkaran dalam tepat di waktu terbaik.
    const p=g.contact,turn=g.phase==='rally'&&by==='them'&&p&&!b.next&&!g.queue,left=turn?untilIdeal(g):9;
    inner.visible=outer.visible=Boolean(turn&&left<.95&&left>-.24);
    if(inner.visible){
      const good=Math.abs(left)<.07,near=clamp(1-left/.95,0,1);
      const c=good?'#6dffb0':left<0?'#ff6a6a':color;
      inner.position.set(p.x,p.y,p.z);outer.position.copy(inner.position);
      inner.quaternion.copy(cam.quaternion);outer.quaternion.copy(cam.quaternion);
      outer.scale.setScalar(.095+Math.max(0,left)*.52);inner.scale.setScalar(good?1.14:1);
      inner.material.color.set(c);outer.material.color.set(c);inner.material.opacity=.35+near*.6;outer.material.opacity=.15+near*.8;
    }
    const aiming=!S.bot&&(g.phase==='serve'||g.phase==='rally'&&by==='them');
    mark.visible=dot.visible=aiming;
    if(aiming){
      const deep=aim.top<0?.36+.5*aim.power:.62+.54*aim.power,pulse=still()?1:1+.08*Math.sin(clock*7);
      mark.position.set(aim.x*(g.phase==='serve'?.6:.67),.006,-deep);dot.position.copy(mark.position);mark.scale.setScalar(pulse*(drag?1.2:1));
      const c=spinColor[Math.abs(aim.side)>.3?'samping':aim.top<-.15?'bawah':aim.top>.15?'atas':'datar'];
      mark.material.color.set(c);dot.material.color.set(c);mark.material.opacity=drag?1:.62;dot.material.opacity=drag?1:.5;
    }
  }
  function drawArena(dt){
    const t=still()?0:clock,win=g.phase==='point'&&g.outcome.side==='us',loud=g.phase==='point'?1:g.heat*.5;
    for(let i=0;i<FANS;i++){
      const [x,row,z]=seats[i],y=FLOOR+.62+row*.36+Math.abs(Math.sin(t*(3+loud*7)+i*2.3))*(.02+loud*(win?.2:.07));
      put(crowd,i,x,y,z,1,1,1,0,0,Math.sin(t*2+i)*.05);put(heads,i,x,y+.44,z+.02);
    }
    crowd.instanceMatrix.needsUpdate=heads.instanceMatrix.needsUpdate=true;
    if(spin)spin.rotation.z=t*(g.def.chapter===2?.16:.07);
    lamps.forEach((l,i)=>{l.material.opacity=.46+Math.sin(t*2.6+i*2)*.08;});
    motes.position.set(Math.sin(t*.13)*.4,Math.sin(t*.21)*.16,0);motes.rotation.y=Math.sin(t*.07)*.06;
    beams.forEach((m,i)=>{m.rotation.x=Math.sin(t*.5+i*2)*.12;});
    for(const r of ripples){
      r.life-=dt*2.3;r.visible=r.life>0&&r.life<=1;
      if(r.visible){const u=1-r.life;r.scale.setScalar(.03+r.size*Math.sqrt(u));r.material.opacity=r.life*.9;}
    }
    for(let i=0;i<SPARKS;i++){
      const b=bits[i];
      if(b.life>0){b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vy-=4.2*dt;}
      const s=b.life>0?b.size*Math.min(1,b.life*3.5):0;
      put(sparks,i,b.x,b.y,b.z,s,s,s,clock*6+i,i,0);
    }
    sparks.instanceMatrix.needsUpdate=true;
    // Net bergoyang saat tersentuh.
    const pos=netGeo.attributes.position,a=pos.array,sway=still()?0:flash;
    if(sway>0||net.userData.on){
      for(let i=0;i<a.length;i+=3)a[i+2]=Math.sin(clock*34)*sway*.055*Math.exp(-((netBase[i]-net.userData.x)**2)*9)*(.5+netBase[i+1]/NET);
      pos.needsUpdate=true;net.userData.on=sway>0;
    }
  }
  function render(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!g||!w||!h)return;
    const now=performance.now(),dt=Math.min(.05,(now-last)/1000);
    if(shell.state==='playing'&&now-last>38&&++lag>14){
      lag=0;
      if(renderer.shadowMap.enabled&&ratio<=1.05){lamp.castShadow=false;}
      if(ratio>.75){ratio=Math.max(.75,ratio*.82);width=0;}
    }
    last=now;
    if(w!==width||h!==height){
      width=w;height=h;renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      cam.aspect=w/h;
    }
    const tall=cam.aspect<1.05,b=g.ball,calm=still(),live=g.phase==='rally';
    const drama=slow>0&&!calm?1:0;
    look.x+=((live?b.x*(tall?.5:.3):0)-look.x)*(1-Math.exp(-dt*3));look.zoom+=(drama-look.zoom)*(1-Math.exp(-dt*5));
    const jolt=calm?0:shake*.02;
    cam.fov=(tall?52:40.5)-look.zoom*3.5;
    cam.position.set(calm?0:look.x*.8+Math.sin(now*.09)*jolt,(tall?1.42:1.12)+Math.cos(now*.11)*jolt,(tall?4.08:3.5)-look.zoom*.22);
    cam.lookAt(calm?0:look.x*(tall?.7:.35),tall?.1:.12,-.9);cam.updateProjectionMatrix();
    const step=shell.state==='playing'?dt:0;
    drawFoe(step);drawBat(step);drawBall(step);drawArena(step);
    veil.style.opacity=look.zoom>.02?look.zoom.toFixed(2):'0';
    const small=w<240,kind=spinOf(b);
    board.classList.toggle('is-small',small);
    let text='',tone='';
    if(g.phase==='serve')text=small?'Servis':w<480?'Usap ke atas untuk servis':'Usap ke atas atau tekan Spasi untuk servis';
    else if(g.phase==='toss')text=g.peer?'Menunggu servis teman':'Lawan servis';
    else if(live&&b.by==='them'&&!b.next){
      tone=kind;
      text=g.queue?'Terlalu cepat':kind==='datar'?(small?'Bola datar':'Pukul saat lingkaran bertemu'):kind==='atas'?(small?'Atas ↑':'Putaran atas · usap ke atas'):kind==='bawah'?(small?'Bawah ↓':'Putaran bawah · usap ke bawah'):small?'Samping':'Putaran samping · arahkan '+(b.side>0?'ke kiri':'ke kanan');
    }else if(live)text='Reli '+g.rally+(g.heat>.45?' · Bola panas':'');
    else if(g.phase==='point')text=g.outcome.reason+(g.outcome.rally>5?' · reli '+g.outcome.rally:'');
    label(tip,text);tip.hidden=!text;if(tip.dataset.spin!==tone)tip.dataset.spin=tone;
    renderer.render(scene,cam);
  }

  /* ---------- Masukan ---------- */
  function hit(shot){
    if(shell.state!=='playing')return;
    if(g.peer?.guest){
      if(!g.peer.pending&&(g.phase==='serve'||g.phase==='rally'&&g.ball.by==='them'&&!g.queue)){
        g.peer.pending={seed:g.peer.seed,frame:g.peer.frame,input:shot};
      }
      return;
    }
    const r=swing(g,shot,Math.random);
    plan=shot;
    if(r==='cepat'){say('Terlalu cepat','redup',.6);batSwing=.12;}
    else if(r==='telat')say('Terlambat','redup',.6);
    else if(r!=='tunggu'&&r!=='cepat-kena')batSwing=0;
  }
  function read(e){
    const dx=(e.clientX-drag.x)/canvas.clientWidth,dy=(drag.y-e.clientY)/canvas.clientHeight,len=Math.hypot(dx,dy);
    drag.path.push([dx,dy]);
    if(len<.035)return false;
    let bow=0; // simpangan terjauh dari garis lurus menentukan putaran samping
    for(const [x,y] of drag.path){const d=(x*dy-y*dx)/len;if(Math.abs(d)>Math.abs(bow))bow=d;}
    const quick=clamp(len/Math.max(.05,(performance.now()-drag.time)/1000)/3,0,1);
    aim.x=clamp(dx*3.1,-1,1);
    aim.power=clamp(Math.abs(dy)*1.75*.75+quick*.3,.12,1);
    aim.top=dy<-.02?-clamp(.3+Math.abs(dy)*1.6,.3,.9):clamp(.2+dy*1.5,.1,.9);
    aim.side=Math.abs(bow)>.028?clamp(bow*-9,-1,1):0;
    return true;
  }
  canvas.onpointerdown=e=>{
    if(shell.state!=='playing'||drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),path:[]};
  };
  canvas.onpointermove=e=>{if(drag&&drag.id===e.pointerId)read(e);};
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!read(e)){ // ketukan: pukulan aman ke arah yang diketuk
      const r=canvas.getBoundingClientRect();
      Object.assign(aim,{x:clamp(((e.clientX-r.left)/r.width-.5)*3,-1,1),power:.4,top:g.ball.by==='them'&&g.ball.top<-.15?-.4:.3,side:0});
    }
    drag=null;hit({...aim});
  };
  canvas.onpointercancel=()=>{drag=null;};
  const KEYS=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','Space','Enter'];
  shell.onKey((code,info)=>{
    if((code==='Space'||code==='Enter')&&!(info&&info.repeat))hit({...aim});
    return KEYS.includes(code);
  });

  function react(e){
    const m=moods[g.def.chapter];
    if(e.type==='hit'){
      const mine=e.by==='us';
      if(g.peer&&!mine)g.foe.swing=0;
      if(mine){batSwing=0;plan={top:e.top,side:e.side};}
      S.sound.play('tap',1.5+e.power*.5+g.heat*.5);
      if(e.smash){S.sound.play('hit',1.25);shake=still()?0:1;}
      burst(e.x,e.y,e.z,e.smash?26:mine&&e.q>.8?14:6,e.smash?2.2:1.2,e.smash?['#ffffff',skin.glow,'#ffd27a']:mine&&e.q>.8?['#8dffc4','#ffffff']:['#ffffff']);
      if(mine&&!e.serve){
        if(e.smash)say('SMES!','smes',.9);
        else if(e.clash)say('Balik putaran!','hebat',.9);
        else if(e.q>.8)say(g.rally>=9?'Sempurna ×'+g.rally:'Sempurna','hebat',.75);
        else if(e.q<.45)say(e.late?'Agak telat':'Terlalu cepat','redup',.7);
        if(g.rally===10||g.rally===11){S.sound.play('streak');}
      }else if(!mine&&e.kind>=0)say(moves[e.kind]+'!','jurus',1.1);
      hud();
    }else if(e.type==='miss')say(e.result==='cepat'?'Terlalu cepat':'Terlambat','redup',.6);
    else if(e.type==='bounce'){
      if(Math.abs(e.x)<W+.02){S.sound.play('tap',1.05);ripple(e.x,0,e.z,spinColor[Math.abs(e.side)>.12?'samping':e.top>.08?'atas':e.top<-.08?'bawah':'datar'],.2);}
    }else if(e.type==='net'){flash=1;net.userData.x=e.x;net.userData.on=true;S.sound.play('erase');}
    else if(e.type==='call'){S.sound.play('orbit-power');say('Awas: '+moves[e.move],'jurus',1.2);}
    else if(e.type==='lunge')S.sound.play('flap');
    else if(e.type==='point'&&g.outcome){
      const us=e.side==='us';
      S.sound.play(g.outcome.last?'click':us?'score':'error');
      say(g.outcome.last?(us?'MENANG!':'Laga usai'):us?(g.outcome.rally>=12?'RELI HEBAT!':'POIN!'):'Poin lawan',us?'poin':'redup',1.25);
      if(us){
        const gold=skin.id==='mahkota';
        burst(0,.35,-.5,gold?60:26,gold?2.8:2,gold?['#ffd84a','#fff3b0','#ffb01f']:m.cloth,gold?.02:.016,1);
      }
      hud();
    }
  }
  function update(dt){
    clock+=dt;batSwing+=dt;shake=Math.max(0,shake-dt*4);flash=Math.max(0,flash-dt*1.6);
    if(callTime>0&&(callTime-=dt)<=0)callout.classList.remove('is-on');
    if(!S.bot&&!drag){
      const key=(a,b)=>Number(shell.keys.has(a))-Number(shell.keys.has(b));
      const kx=key('ArrowRight','ArrowLeft'),ky=key('ArrowUp','ArrowDown'),ks=key('KeyD','KeyA');
      if(kx)aim.x=clamp(aim.x+kx*3.4*dt,-1,1);
      if(ky){ // satu sumbu: ke bawah putaran bawah, ke atas makin bertenaga
        lead=clamp(lead+ky*2.6*dt,-1,1);aim.top=lead<0?-.3-Math.abs(lead)*.5:.2+lead*.6;aim.power=lead<0?.3+Math.abs(lead)*.3:.4+lead*.55;
      }
      aim.side=ks?clamp(aim.side+ks*4*dt,-1,1):aim.side*Math.exp(-dt*3);
    }
    // Gerak lambat pada pukulan yang bisa mengakhiri laga.
    const peer=g.peer,b=g.ball,final=!peer&&g.phase==='rally'&&matchPoint(g)&&b.by&&!b.next;
    const key=final&&(b.by==='them'?b.bounced&&untilIdeal(g)<.2:b.z<-.2&&(b.smash||b.bounced));
    slow=key?.16:Math.max(0,slow-dt);
    const rate=pace(g)*(slow>0&&!still()?.5:1),prev=peer?.guest?peer.lastPhase:g.phase;
    if(peer?.guest){
      moveFoe(g,dt*rate);
      peer.lastPhase=g.phase;
    }else for(let i=0;i<4;i++)advance(g,dt*rate/4,Math.random);
    const events=g.events;g.events=[];
    if(peer&&g.phase!=='end'){
      if(!peer.guest)peer.events.push(...events);
      const time=performance.now();
      if((!peer.guest||peer.pending)&&time-peer.lastSend>=1000/30){
        peer.lastSend=time;
        const sent=shell.net.send(peer.guest?peer.pending:snapshot(g));
        if(sent!==false)peer.pending=null;
      }
    }
    for(const e of events)react(e);
    if(prev!==g.phase&&(g.phase==='serve'||g.phase==='toss')){trail=[];slow=0;hud();if(matchPoint(g))say('Poin penentu','jurus',1.2);}
    if(g.phase==='end'){
      hud();
      if(g.def.duel){
        if(peer&&!peer.guest)shell.net.publish(snapshot(g));
        const win=g.us>g.them;
        shell.finish({result:win?'win':'lose',title:win?'Menang!':'Kalah',message:g.us+' : '+g.them+' melawan '+g.def.name+' · reli terpanjang '+g.best});
        return;
      }
      shell.finish({score:g.score,stars:g.stars,result:g.stars?'win':'lose',
        title:g.stars?(g.def.boss?'Final dimenangkan!':g.stars===3?'Menang telak!':'Menang!'):'Coba lagi!',
        message:g.us+' : '+g.them+' lawan '+g.def.name+' · reli terpanjang '+g.best+' · '+g.perfect+' sempurna'});
    }
  }
  shell.loop(update,render);

  /* ---------- AI ---------- */
  let thought=null;
  shell.bot((dt,ai)=>{
    if(g.def.duel)return;
    const b=g.ball;
    if(g.phase==='serve'){
      botWait+=dt;thought=null;
      if(botWait>1.1){botWait=0;hit({x:ai.rand()*2-1,power:.25+ai.skill*.5,top:.4,side:0});}
      return;
    }
    botWait=0;
    if(g.phase!=='rally'||b.by!=='them'||b.next){thought=null;return;}
    if(!thought){
      const open=Math.abs(g.foe.x)>.12?-Math.sign(g.foe.x):g.def.weak,smart=ai.rand()<ai.skill;
      const jitter={easy:.3,medium:.17,hard:.08}[ai.level];
      thought={x:smart?open*(.45+ai.skill*.5):ai.rand()*2-1,power:.25+ai.skill*.5*(.7+ai.rand()*.3),
        top:b.top<-.1&&smart?-.45:.45,side:0,late:(ai.rand()+ai.rand()-1)*jitter,skip:ai.level==='easy'&&ai.rand()<.13};
    }
    if(!thought.done&&!thought.skip&&g.contact&&untilIdeal(g)<=thought.late*pace(g)){thought.done=true;hit(thought);}
  });
  shell.ready();
})();
