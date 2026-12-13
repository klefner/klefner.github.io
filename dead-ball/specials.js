// ROTBALL: third-bite Specials (0.14.18). On the last bite the offense's Specials page gets four zombie answers to "fourth down",
// next to the Head Punt: Skull Goal (a field goal, with a head), Coffin Push (a sled sneak), Tombstone Pyramid (three stack up and
// the top one topples over the line) and Arm Cannon (a lineman's own arm as a trebuchet).
// Each is a short scripted scene, like the Head Punt: the result is rolled at the snap (the defense's call changes the odds) and
// the scene plays it out. It ends through endPlay, so bites, scores, crowd and announcer all work as on any other play.
'use strict';
const SPECIAL_PLAYS={
  skullgoal:{id:'skullgoal',name:'Skull Goal',sp:1,key:'K',d:'Your QB pops his head off and two linemen catapult it through the bone posts. 3 points. Miss, and they take over here.',
    svg:'<path d="M48 8 L48 26 L72 26 L72 8 M60 26 L60 34" stroke="#e8e2c8" stroke-width="3" fill="none"/><circle cx="60" cy="50" r="6" fill="#8dab78"/><path d="M60 44 Q58 24 60 18" stroke="#ffd84a" stroke-width="3" stroke-dasharray="4 3" fill="none" marker-end="url(#a)"/>'},
  coffin:{id:'coffin',name:'Coffin Push',sp:1,key:'C',d:'Your back lies down in a coffin and the whole team shoves it like a sled. Short yards, hard to stop. The lid might fly open.',
    svg:'<path d="M54 52 L52 40 L56 30 L64 30 L68 40 L66 52 Z" fill="#6b4a2b" stroke="#c9a46a" stroke-width="1.5"/><path d="M60 28 L60 10" stroke="#9dff57" stroke-width="3" marker-end="url(#a)"/><circle cx="50" cy="57" r="3" fill="#9dff57"/><circle cx="60" cy="57" r="3" fill="#9dff57"/><circle cx="70" cy="57" r="3" fill="#9dff57"/>'},
  pyramid:{id:'pyramid',name:'Tombstone Pyramid',sp:1,key:'T',d:'Two linemen climb a tombstone, your back climbs them, and topples head first over the line. Hit the bottom and it all falls down.',
    svg:'<rect x="52" y="40" width="16" height="14" rx="6" fill="#8a8a8a"/><circle cx="54" cy="36" r="4" fill="#9dff57"/><circle cx="66" cy="36" r="4" fill="#9dff57"/><circle cx="60" cy="27" r="4" fill="#ffd84a"/><path d="M62 24 Q72 10 70 8" stroke="#ffd84a" stroke-width="2.5" stroke-dasharray="4 3" fill="none" marker-end="url(#a)"/>'},
  armcannon:{id:'armcannon',name:'Arm Cannon',sp:1,key:'R',d:'A lineman rips off his own arm and flings the brain with it, way downfield. Long, wild, and he stays one-armed.',
    svg:'<circle cx="60" cy="50" r="5" fill="#9dff57"/><path d="M60 46 L52 36" stroke="#c98a95" stroke-width="4" stroke-linecap="round"/><path d="M54 34 Q70 0 96 12" stroke="#ffd84a" stroke-width="3" stroke-dasharray="5 3" fill="none" marker-end="url(#a)"/>'}};
const SP_IDS=Object.keys(SPECIAL_PLAYS);
const isSpecial=id=>!!SPECIAL_PLAYS[id];
const SP_POST={half:3.1,bar:3,top:10};   // the bone goalposts, in yards: half the gap between the uprights, crossbar and upright heights

// ---- odds ----
function spDefCall(){return (G.play&&G.play.defCall)||'man';}
function skullDist(){const f=dir(G.play.off);return Math.round(Math.abs((f>0?120:0)-(G.los-f*7)));}
function skullOdds(dist,dc){const good=clamp(1.05-(dist-20)*0.022,0.06,0.95)*(dc==='wall'||dc==='blitz'?0.92:1);
  return {good,block:dc==='blitz'||dc==='wall'?0.12:0.04};}
// a card's words with today's numbers in them (the Skull Goal shows its distance and its odds)
function specialCards(){const off=G.play.off,f=dir(off);
  return SP_IDS.map(id=>{const c=Object.assign({},SPECIAL_PLAYS[id]);
    if(id==='skullgoal'){const d=skullDist(),o=skullOdds(d,'zone');c.d=`A ${d}-yard kick: about ${Math.round(o.good*100)}% to go through. `+c.d;}
    return c;});}

// ---- start ----
function startSpecial(id){
  const P=G.play,off=P.off,def=P.def,f=dir(off),O=G.teams[off],Df=G.teams[def],dc=spDefCall(),L=G.los;
  P.offCall=id;G.ctrl=null;G.clock=Math.max(0,G.clock-6);
  for(const p of [...O,...Df]){p.vx=p.vy=0;p.stun=0;p.dive=0;p.dance=0;p.bubble=null;}
  const live=p=>p&&!p.out,pick1=(arr,not)=>arr.find(p=>live(p)&&!(not||[]).includes(p));
  const qb=P.qb||pick1(O),ol=[O[4],O[5],O[6]].filter(live),rb=live(O[1])&&O[1]!==qb?O[1]:pick1(O,[qb]);
  const S={id,t:0,endT:9,fired:{},f,off,def,dc,L,qb,rb,ol,O,Df,home:new Map(),ended:false};
  for(const p of [...O,...Df])S.home.set(p,{x:p.x,y:p.y});
  if(id==='skullgoal'){const d=skullDist(),o=skullOdds(d,dc),r=Math.random();S.dist=d;
    S.res=r<o.block?'block':r<o.block+(1-o.block)*o.good?'good':d>48&&Math.random()<0.5?'short':Math.random()<0.25?'doink':'wide';
    S.kx=L-f*7;S.side=Math.random()<0.5?-1:1;S.el=f>0?120:0;S.headSave=Object.assign({},qb.limbs);
    S.c1=ol[0]||rb;S.c2=ol[ol.length-1]!==S.c1?ol[ol.length-1]:pick1(O,[qb,S.c1]);
    const ty=S.res==='good'?MID+rand(-2,2):S.res==='wide'?MID+S.side*(SP_POST.half+rand(1,4)):S.res==='doink'?MID+S.side*SP_POST.half:MID+rand(-3,3);
    S.land={x:S.res==='short'?S.el-f*rand(4,9):S.res==='block'?L+f*rand(-2,1):S.res==='doink'?S.el-f*rand(2,5):S.el+f*2,y:ty};S.hit={x:S.el,y:ty};
    S.blocker=Df[5]&&live(Df[5])?Df[5]:pick1(Df);}
  if(id==='coffin'){const m={wall:-2.5,blitz:-1.5,spy:-0.5,press:-0.5,man:0,fence:0.5,zone:1,prevent:2.5}[dc]||0;
    S.gain=Math.max(-1,rand(1.5,6)+m);S.lid=Math.random()<0.12;S.lidOurs=Math.random()<0.5;S.cx0=L-f*1.6;S.cy=MID;}
  if(id==='pyramid'){const fall={blitz:0.4,wall:0.45,press:0.25,man:0.2,spy:0.25,fence:0.2,zone:0.12,prevent:0.08}[dc]||0.2;
    S.fall=Math.random()<fall;S.gain=S.fall?rand(-2,0):rand(3.2,5.2);S.b1=ol[0]||pick1(O,[qb,rb]);S.b2=ol[ol.length-1]!==S.b1?ol[ol.length-1]:pick1(O,[qb,rb,S.b1]);
    S.top=rb;S.bx=L-f*1.2;}
  if(id==='armcannon'){const ok={prevent:0.25,zone:0.35,man:0.45,press:0.5,spy:0.5,fence:0.5,wall:0.6,blitz:0.65}[dc]||0.45,ic={prevent:0.25,zone:0.18}[dc]||0.12,r=Math.random();
    S.res=r<ok?'catch':r<ok+ic?'int':'inc';S.thrower=ol[1]||ol[0]||pick1(O,[qb]);
    const w=[O[2],O[3]].filter(p=>live(p)&&p!==S.thrower);S.wr=w.length?pick(w):rb;
    S.dist=rand(22,40);S.tgt={x:L+f*S.dist,y:clamp(S.wr.y*0.5+MID*0.5+rand(-6,6),4,FW-4)};
    const e=S.res==='catch'?rand(0,1.2):rand(2.5,6),a=Math.random()*Math.PI*2;S.land={x:S.tgt.x+Math.cos(a)*e,y:clamp(S.tgt.y+Math.sin(a)*e,2,FW-2)};
    S.cov=Df.filter(live).sort((a,b)=>dist(a,S.land)-dist(b,S.land))[0];S.after=rand(0,6);S.tx0=S.thrower.x;}
  G.sp=S;G.ball={state:'special',carrier:null,x:qb.x,y:qb.y,h:0};
  mode='special';showOverlay(null);big(SPECIAL_PLAYS[id].name.toUpperCase()+'!',1.4,'#ffd84a');sfx.grunt();
  announce({skullgoal:`${qb.name} is going for the Skull Goal. From ${S.dist} yards!`,coffin:`They're bringing out the coffin for ${rb.name}!`,
    pyramid:'Tombstone Pyramid! They are stacking up!',armcannon:`${S.thrower&&S.thrower.name} is about to do something terrible with his arm.`}[id],3);
}

// ---- helpers ----
const spFire=(k,at,fn)=>{const S=G.sp;if(!S.fired[k]&&S.t>=at){S.fired[k]=1;fn();}};
const spEase=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
// walk p toward (x,y) at up to sp yards a second; sets his velocity so he animates
function spWalk(p,x,y,sp,dt){if(!p||p.out)return;const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);if(d<0.05){p.vx=p.vy=0;return;}
  const m=Math.min(d,sp*dt);p.vx=dx/d*m/dt;p.vy=dy/d*m/dt;p.x+=dx/d*m;p.y+=dy/d*m;p.face=Math.atan2(dy,dx);p.phase=(p.phase||0)+m*4;}
function spStill(p,dt){if(p){p.vx*=Math.pow(0.02,dt);p.vy*=Math.pow(0.02,dt);}}
function spArc(a,b,u,h){return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,h:(a.h||0)*(1-u)+(b.h||0)*u+h*4*u*(1-u)};}
// finish through the normal end of a play: no Claw Cam replay, no brawl (the scene was the show)
function spFinish(type,info){const S=G.sp,P=G.play;if(S.ended)return;S.ended=true;restoreHead();P.clawDone=true;P.brawlChecked=true;P.thrown=type==='incomplete'||!!info.thrown;
  G.ball={state:type==='incomplete'?'dead':'held',carrier:info.by||null,x:info.x,y:info.y||MID,h:0};G.sp=null;endPlay(type,info);}
function restoreHead(){const S=G.sp;if(S&&S.headSave&&S.qb){S.qb.limbs.head=S.headSave.head;S.headSave=null;}}
function spSkip(){const S=G.sp;if(S&&mode==='special'&&S.t>0.4)S.t=Math.max(S.t,S.endT||S.t);}

// ---- update ----
function spUpdate(dt){const S=G.sp;if(!S)return;S.t+=dt;
  ({skullgoal:spSkull,coffin:spCoffin,pyramid:spPyramid,armcannon:spArm})[S.id](S,dt);}
function snapHut(S,at){spFire('hut',at-0.3,()=>{if(S.qb&&!S.qb.out)S.qb.bubble={t:0.4,text:pick(CAD.hut)};sfx.grunt();});
  spFire('hike',at,()=>{big(pick(CAD.hike),0.6,'#9dff57');playS('grunt',0.55,0.78);});}

// Skull Goal: set 1.0, pop the head 1.0-1.5, toss onto the catapult 1.5-1.8, wind up 1.8-2.1, fly 2.1-3.7, react to 5.0
function spSkull(S,dt){const f=S.f,qb=S.qb,t=S.t,FLY=S.res==='block'?0.5:1.6,T0=2.1,T1=T0+FLY;S.endT=T1+1.5;
  if(t<1){spWalk(qb,S.kx,MID,6,dt);spWalk(S.c1,S.kx+f*1.2,MID-0.9,6,dt);spWalk(S.c2,S.kx+f*1.2,MID+0.9,6,dt);
    for(const p of S.O)if(p!==qb&&p!==S.c1&&p!==S.c2)spStill(p,dt);}
  else for(const p of S.O)if(p!==qb||t<T0)spStill(p,dt);
  snapHut(S,1);
  spFire('pop',1.15,()=>{qb.limbs.head=0;playS('bone',0.7,1.6);sfx.pop();qb.bubble=null;shake(3);tick(`${qb.name} pops his own head off.`);});
  spFire('fling',T0,()=>{playS('hit',0.8,0.7);sfx.noise(0.6,'bandpass',700,0.2,1.5,0,2200);if(S.res!=='block')crowdExcite&&crowdExcite(0.7);});
  // the rush: the line comes after the kick; on a block one of them leaps
  if(t>1&&t<T1)for(const p of S.Df){if(p.out)continue;const h=S.home.get(p);if(p===S.blocker&&S.res==='block')spWalk(p,S.kx+f*2.2,MID,6,dt);else spWalk(p,h.x-f*Math.min(2.5,(t-1)*2),h.y,3,dt);}
  // headless: after the fling he wanders about feeling for it
  if(t>T0+0.2&&t<S.endT){qb.vx=Math.sin(t*3)*1.2;qb.vy=Math.cos(t*2.3)*1.2;qb.x+=qb.vx*dt;qb.y+=qb.vy*dt;qb.phase=(qb.phase||0)+dt*5;}
  if(S.res==='doink')spFire('doink',T1,()=>{playS('bone',0.9,0.7);shake(5);big('DOINK!',0.9,'#ffe14a');});
  spFire('land',T1+(S.res==='doink'?0.6:0),()=>{
    if(S.res==='good'){big("IT'S GOOD! +3",2.2,'#9dff57');sfx.whistle('td');crowdReact('td',{off:S.off});announce(`The Skull Goal is good! ${TEAMS[S.off].name} add three.`,ANN_PEAK);}
    else{const w={block:'BLOCKED!',wide:'NO GOOD! WIDE!',short:'NO GOOD! SHORT!',doink:'NO GOOD!'}[S.res];big(w,2,'#ff9a4a');sfx.whistle('stop');crowdReact('to',{off:S.off});
      announce(S.res==='block'?`${S.blocker.name} swats the head out of the air!`:`The head ${S.res==='short'?'falls short':'sails wide'}. ${TEAMS[S.def].name} take over.`,3);}
    playS('splat',0.6,1.2);});
  if(t>=S.endT&&!S.ended){restoreHead();if(S.res==='good'){S.ended=true;G.sp=null;const P=G.play;P.clawDone=P.brawlChecked=true;G.score[S.off]+=3;G.playsDone=(G.playsDone||0)+1;
      mode='dead';G.res={type:'fg',x:G.los};G.timer=0.6;G.after=()=>{startPossession(S.def,own25(S.def));advance();};}
    else{S.ended=true;G.sp=null;const P=G.play;P.clawDone=P.brawlChecked=true;G.playsDone=(G.playsDone||0)+1;mode='dead';G.res={type:'fgmiss',x:G.los};G.timer=0.6;
      G.after=()=>{startPossession(S.def,G.los);advance();};}}}
function skullHead(S){const t=S.t,qb=S.qb,FLY=S.res==='block'?0.5:1.6,T0=2.1,T1=T0+FLY,f=S.f;
  if(t<1.15)return null;
  if(t<1.5){const k=(t-1.15)/0.35;return {x:qb.x,y:qb.y,z:2.2+k*0.9};}                                   // held up high
  const cat={x:S.kx+f*1.2,y:MID,z:1.3};
  if(t<1.8){const a=spArc({x:qb.x,y:qb.y,h:3.1},{x:cat.x,y:cat.y,h:cat.z},(t-1.5)/0.3,1);return {x:a.x,y:a.y,z:a.h};}   // tossed onto the catapult
  if(t<T0)return {x:cat.x-f*(t-1.8)*1.5,y:cat.y,z:1.3-(t-1.8)*1.5};                                       // pulled back
  if(S.res==='block'){if(t<T0+0.25){const a=spArc({x:cat.x,y:cat.y,h:1},{x:S.kx+f*2.4,y:MID,h:3},(t-T0)/0.25,0.3);return {x:a.x,y:a.y,z:a.h};}
    const a=spArc({x:S.kx+f*2.4,y:MID,h:3},{x:S.land.x,y:S.land.y,h:0},Math.min(1,(t-T0-0.25)/0.5),1.2);return {x:a.x,y:a.y,z:a.h,big:0};}
  if(t<T1){const u=(t-T0)/FLY,top=SP_POST.bar+2+Math.min(14,S.dist*0.28);const end={x:S.hit.x,y:S.hit.y,h:S.res==='short'?0:SP_POST.bar+2.5};
    const a=spArc({x:cat.x,y:cat.y,h:1},S.res==='short'?{x:S.land.x,y:S.land.y,h:0}:end,u,top);return {x:a.x,y:a.y,z:a.h,big:Math.min(1,a.h/14)};}
  const s=t-T1;if(S.res==='doink'){const a=spArc({x:S.hit.x,y:S.hit.y,h:SP_POST.bar+2.5},{x:S.land.x,y:S.land.y,h:0},Math.min(1,s/0.6),2);return {x:a.x,y:a.y,z:a.h};}
  if(S.res==='short')return {x:S.land.x+f*Math.min(1.2,s*2),y:S.land.y,z:Math.abs(Math.sin(Math.min(1,s/0.7)*Math.PI*2))*0.8*Math.exp(-s*3)};
  const a=spArc({x:S.hit.x,y:S.hit.y,h:SP_POST.bar+2.5},{x:S.land.x,y:S.land.y,h:0},Math.min(1,s/0.5),0.5);return {x:a.x,y:a.y,z:a.h};}

// Coffin Push: the coffin rises 0-1.0, the back lies down in it, then the scrum shoves it 1.0-3.2
function coffinX(S){const t=S.t,u=clamp((t-1.1)/2.0,0,1);return S.cx0+S.f*(S.gain+1.6)*spEase(u)+S.f*Math.sin(u*Math.PI*3)*0.6*(1-u)*(t>1.1?1:0);}
function spCoffin(S,dt){const f=S.f,t=S.t,rb=S.rb;S.endT=3.9;const cx=coffinX(S),L=S.L;
  snapHut(S,1);
  if(t<0.9)spWalk(rb,S.cx0,S.cy,6,dt);
  // the pushers line up behind it, the defense piles in front of it
  const pushers=S.O.filter(p=>p!==rb&&!p.out),stop=S.Df.filter(p=>!p.out);
  pushers.forEach((p,i)=>{const r=Math.floor(i/3),c=i%3-1;spWalk(p,cx-f*(1.6+r*1.1),S.cy+c*1.1+(r?0.5:0),t<1?5:7,dt);if(t>1.1)p.vx+=f*0.5;});
  stop.forEach((p,i)=>{const r=Math.floor(i/3),c=i%3-1;spWalk(p,cx+f*(1.5+r*1.1),S.cy+c*1.1,t<1?4:7,dt);});
  rb.x=cx;rb.y=S.cy;
  if(t>1.1&&t<3.1&&Math.random()<dt*8)G.parts.push({k:'smoke',x:cx+rand(-1,1),y:S.cy+rand(-1.5,1.5),vx:0,vy:0,life:0.6,r:rand(0.3,0.6),c:'#7a6a4a'});
  spFire('crunch',1.15,()=>{playS('hit',0.8,0.8);shake(4);});spFire('crunch2',1.9,()=>{playS('hit',0.6,0.9);playS('grunt',0.5);});
  if(S.lid)spFire('lid',2.5,()=>{playS('bone',0.7,1.2);sfx.pop();big('THE LID!',1,'#ff9a4a');S.lidT=S.t;});
  if(t>=S.endT){const x=coffinX(S),gx=Math.round(f*(x-L));
    if(S.lid&&!S.lidOurs)return spFinish('turnover',{team:S.def,x,y:S.cy,why:'fumble',by:stop[0]});
    if(inScoreEZ(S.off,x))return spFinish('td',{team:S.off,x,y:S.cy,by:rb});
    spFinish(S.lid?'recover':'tackle',{x,y:S.cy,by:rb,tk:stop[0]});}}

// Tombstone Pyramid: set 0-1.0 (the stone rises, the base climbs it), the back climbs 1.0-1.7, wobbles to 2.1, topples to 2.8
function spPyramid(S,dt){const f=S.f,t=S.t,L=S.L,top=S.top;S.endT=3.6;
  snapHut(S,1);
  if(t<1){spWalk(S.b1,S.bx,MID-0.7,5,dt);spWalk(S.b2,S.bx,MID+0.7,5,dt);spWalk(top,S.bx-f*1.6,MID,5,dt);}
  for(const p of S.O)if(p!==S.b1&&p!==S.b2&&p!==top)spStill(p,dt);
  if(t>1)for(const p of S.Df){if(p.out)continue;const h=S.home.get(p);const tx=S.bx+f*(1.2+Math.abs(h.y-MID)*0.05),ty=MID+(h.y-MID)*0.25;spWalk(p,tx+f*(p.idx%2?0.6:0),ty,t<1.9?4:1,dt);}
  spFire('stone',0.15,()=>{playS('bone',0.4,0.6);shake(2);});
  spFire('wobble',1.7,()=>{top.bubble={t:0.8,text:pick(['Look! No hands!','Wheee!','I can see my grave from here!','BRAAAINS!'])};});
  if(S.fall)spFire('fall',2.0,()=>{big('IT COLLAPSES!',1.4,'#ff9a4a');playS('hit',0.9,0.7);playS('bone',0.6,0.9);shake(6);S.b1.stun=S.b2.stun=1.5;crowdReact('loss',{off:S.off});});
  else spFire('topple',2.1,()=>{sfx.grunt();crowdExcite&&crowdExcite(0.6);});
  spFire('thud',2.8,()=>{playS('splat',0.7,0.9);shake(4);});
  const lx=S.bx+f*(S.gain+1.2),T=pyrTop(S);if(T){top.x=T.x;top.y=T.y;}
  if(t>=S.endT){const x=lx;if(!S.fall&&inScoreEZ(S.off,x))return spFinish('td',{team:S.off,x,y:MID,by:top});spFinish('tackle',{x,y:MID,by:top,tk:S.Df.find(p=>!p.out)});}}
// where the top man is and how he lies: {x,y,h (yards up),rot,pose}
function pyrTop(S){const f=S.f,t=S.t,top=S.top,hb=1.5,lx=S.bx+f*(S.gain+1.2);
  if(t<1)return null;
  if(t<1.7){const u=spEase((t-1)/0.7);return {x:top.x+(S.bx-top.x)*u,y:MID,h:hb*u,arms:'cheer'};}
  if(t<2.0||(S.fall&&t<2.0))return {x:S.bx,y:MID,h:hb,arms:'cheer',rot:Math.sin(t*14)*0.12};
  if(S.fall){const u=Math.min(1,(t-2.0)/0.5);return {x:S.bx-f*u*0.8,y:MID+u*0.6,h:hb*(1-u),down:u>0.6,rot:-u*1.2*f};}
  const u=Math.min(1,(t-2.1)/0.7);return {x:S.bx+(lx-S.bx)*spEase(u),y:MID,h:hb*(1-u)+Math.sin(u*Math.PI)*0.8,down:u>=1,dive:u<1,rot:0};}

// Arm Cannon: set 0-1.0, rip 1.0-1.5, load 1.5-1.9, swing 1.9-2.4, fly 2.4-4.2, catch and finish to 5.0
function spArm(S,dt){const f=S.f,t=S.t,th=S.thrower,L=S.L,FLY=1.8,T0=2.4,T1=T0+FLY;S.endT=T1+(S.res==='catch'?1.2:0.9);
  snapHut(S,1);
  if(t<1){spWalk(th,L-f*3.2,MID,5,dt);spWalk(S.qb,L-f*2.2,MID+1.2,5,dt);}
  for(const p of S.O)if(p!==th&&p!==S.qb&&p!==S.wr)spStill(p,dt);
  if(t>1){const R=t<T1?S.land:{x:S.land.x+f*(S.res==='catch'?Math.min(S.after,(t-T1)*7):0),y:S.land.y};
    const arrive=t<T1?Math.max(0.2,T1-t):0.2,sp=Math.min(11,dist(S.wr,R)/arrive+1);spWalk(S.wr,R.x,R.y,sp,dt);
    if(S.cov)spWalk(S.cov,S.land.x+f*(S.res==='int'?0:0.8),S.land.y+(S.res==='int'?0:1),S.res==='int'?Math.min(11,dist(S.cov,S.land)/Math.max(0.2,T1-t)+1):8,dt);
    for(const p of S.Df){if(p.out||p===S.cov)continue;const h=S.home.get(p);spWalk(p,h.x-f*Math.min(3,(t-1)*2),h.y*0.8+MID*0.2,3,dt);}}
  spFire('rip',1.15,()=>{if(th.limbs.ra){th.limbs.ra=0;G.stats.limbs[th.team]++;}bloodBurst(th.x,th.y,20,Math.random()*7,1,7);playS('bone',0.8,1.1);sfx.pop();shake(5);
    th.bubble={t:0.9,text:pick(['RRRIP!','I needed that...','Worth it!','Hold my arm.'])};announce(`${th.name} tears his own arm off. That is the cannon.`,3);});
  spFire('fling',T0,()=>{playS('hit',0.7,0.6);sfx.throw();crowdExcite&&crowdExcite(0.7);});
  if(t>=S.endT){const x=S.land.x+f*(S.res==='catch'?S.after:0);
    addDebris({k:'arm',x:th.x-f*0.6,y:th.y+0.6,z:0.3,vz:0,vx:0,vy:0,rot:rand(0,6),vr:0,team:th.team});
    if(S.res==='int')return spFinish('turnover',{team:S.def,x:S.land.x,y:S.land.y,why:'int',by:S.cov,thrown:1});
    if(S.res==='inc')return spFinish('incomplete',{x:L,y:MID});
    if(inScoreEZ(S.off,S.land.x)||inScoreEZ(S.off,x))return spFinish('td',{team:S.off,x,y:S.land.y,by:S.wr,thrown:1});
    spFinish('tackle',{x,y:S.land.y,by:S.wr,tk:S.cov,thrown:1});}}
// the arm in his hand: angle of the swing (radians from straight back) and where the brain is
function armAngle(S){const t=S.t;if(t<1.15)return null;if(t<1.9)return -0.5;if(t<2.4){const u=(t-1.9)/0.5;return -0.5+u*u*3.4;}return 2.9;}
function armBrain(S){const t=S.t,th=S.thrower,f=S.f,T0=2.4,T1=T0+1.8;
  if(t<1.5)return null;
  const a=armAngle(S),hx=th.x-f*Math.cos(a)*1.2,hz=1.6+Math.sin(a)*1.2;
  if(t<1.9){const u=(t-1.5)/0.4,q=S.qb;return {x:q.x+(hx-q.x)*u,y:q.y+(th.y-q.y)*u,h:1.2+(hz-1.2)*u};}
  if(t<T0)return {x:hx,y:th.y,h:hz};
  if(t<T1){const a2=spArc({x:hx,y:th.y,h:hz},{x:S.land.x,y:S.land.y,h:S.res==='inc'?0:1.2},(t-T0)/1.8,10+S.dist*0.25);return {x:a2.x,y:a2.y,h:a2.h,fly:1};}
  if(S.res==='inc'){const s=t-T1;return {x:S.land.x+f*Math.min(1.4,s*2),y:S.land.y,h:Math.abs(Math.sin(Math.min(1,s/0.7)*Math.PI*2))*0.9*Math.exp(-s*3)};}
  return null;}   // caught: he has it

// ---- drawing ----
// How each man stands in a scene: null to draw him as usual.
function spPose(p){const S=G.sp;if(!S)return null;const t=S.t;
  if(S.id==='skullgoal'){
    if(p===S.qb&&t>=1&&t<2.1)return {pose:'die',view:'side',flip:S.f<0,arms:'cheer',knee:0.1,slump:-0.15};
    if((p===S.c1||p===S.c2)&&t>=1.4&&t<2.4){const w=t<2.1?Math.min(1,(t-1.4)/0.5):1-(t-2.1)/0.3;return {pose:'die',view:'side',flip:S.f<0,arms:t<2.1?'out':'cheer',knee:0.45*w,slump:0.35*w-(t>2.1?0.3:0)};}
    if(p===S.blocker&&S.res==='block'&&t>2&&t<2.6)return {pose:'die',view:'side',flip:S.f>0,arms:'cheer',jump:Math.sin((t-2)/0.6*Math.PI)*1.2};}
  if(S.id==='coffin'){if(p===S.rb&&t>0.9&&!(S.lid&&S.lidT!=null))return {hide:1};
    if(p===S.rb&&S.lidT!=null)return {pose:'down',view:'side',flip:S.f<0};
    if(t>1.05&&t<3.3&&(S.O.includes(p)||S.Df.includes(p)))return {pose:'block'};}
  if(S.id==='pyramid'){const st=t>=0.6&&t<(S.fall?2.0:3.4);
    if((p===S.b1||p===S.b2)){if(S.fall&&t>=2.0)return {pose:'down',view:'side',flip:p===S.b1};if(st)return {pose:'die',view:'front',arms:'cheer',knee:t>1&&t<1.7?0.25:0,lift:Math.min(1,(t-0.6)/0.4)*0.9};}
    if(p===S.top){const T=pyrTop(S);if(T){if(T.down)return {pose:'down',view:'side',flip:S.f<0};if(T.dive)return {pose:'dive',view:'side',flip:S.f<0,lift:T.h};
      return {pose:'die',view:'front',arms:T.arms,lift:T.h+0.9,rot:T.rot};}}}
  if(S.id==='armcannon'){if(p===S.thrower&&t>=1)return {pose:'die',view:'side',flip:S.f<0,arms:'out',knee:t>1.9&&t<2.5?0.3:0.1,slump:t>1.9&&t<2.4?-0.25:0.1};
    if(p===S.wr&&t>4.1&&S.res!=='inc')return {pose:'carry'};}
  return null;}
// on the field under and over the players: the bone goalposts, the coffin, the tombstone, the flying head, arm and brain
function spDrawUnder(){const S=G.sp;if(!S||mode!=='special')return;
  if(S.id==='pyramid')drawTombstone(S.bx,MID,Math.min(1,S.t/0.6),S.fall&&S.t>2.0);}
function spDraw(){const S=G.sp;if(!S||mode!=='special')return;const f=S.f;
  if(S.id==='skullgoal'){drawBonePosts(S.el,Math.min(1,S.t/0.9));const H=skullHead(S);
    if(H){drawDebris({k:'head',x:H.x,y:H.y,z:H.z,rot:S.t>2.1?S.t*9:0,team:S.off,scale:1});}}
  if(S.id==='coffin'){const cx=coffinX(S),rise=Math.min(1,S.t/0.7);drawCoffin(cx,S.cy,rise,S.lidT!=null?S.t-S.lidT:null,f);}
  if(S.id==='armcannon'){const a=armAngle(S),th=S.thrower;
    if(a!=null&&S.t<S.endT){const ax=th.x-f*Math.cos(a)*0.9,az=1.5+Math.sin(a)*0.9,px=SX(th.y),py=SY(ax)-az*SS*0.8;   // drawn big: it's the star of the play
      ctx.save();ctx.translate(px,py);ctx.scale(1.8,1.8);ctx.translate(-px,-py);drawDebris({k:'arm',x:ax,y:th.y,z:az,rot:(f>0?-1:1)*(Math.PI/2+a),team:th.team});ctx.restore();}
    const B=armBrain(S);if(B){const g=B.fly?Math.min(1,B.h/18):0,gx=SX(B.y),gy=SY(B.x);
      ctx.fillStyle='rgba(0,0,0,'+(0.35-0.2*g)+')';ctx.beginPath();ctx.ellipse(gx,gy,SS*(0.4+g*0.4),SS*(0.25+g*0.25),0,0,7);ctx.fill();
      drawRotBrain(gx,gy-B.h*SS*0.8*(1-g*0.5),SS*0.4*(1+g*3));}}}
function drawBonePosts(x,k){const y0=SY(x),l=SX(MID-SP_POST.half),r=SX(MID+SP_POST.half),c=SX(MID),u=SS*0.8*k;if(k<=0)return;
  ctx.save();ctx.lineCap='round';ctx.strokeStyle='#3a3226';ctx.lineWidth=9;
  const bone=(x1,y1,x2,y2)=>{ctx.strokeStyle='#3a3226';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.strokeStyle='#e8e2c8';ctx.lineWidth=6;ctx.stroke();
    for(const [px,py] of [[x1,y1],[x2,y2]]){ctx.fillStyle='#e8e2c8';ctx.beginPath();ctx.arc(px-3,py,4.5,0,7);ctx.arc(px+3,py,4.5,0,7);ctx.fill();}};
  ctx.fillStyle='#6f6f6f';ctx.beginPath();ctx.roundRect?ctx.roundRect(c-14,y0-10*k,28,12*k,5):ctx.rect(c-14,y0-10*k,28,12*k);ctx.fill();   // a little gravestone at the foot
  bone(c,y0,c,y0-SP_POST.bar*u);bone(l,y0-SP_POST.bar*u,r,y0-SP_POST.bar*u);bone(l,y0-SP_POST.bar*u,l,y0-SP_POST.top*u);bone(r,y0-SP_POST.bar*u,r,y0-SP_POST.top*u);
  ctx.fillStyle='#e8e2c8';for(const px of [l,r]){ctx.beginPath();ctx.arc(px,y0-SP_POST.top*u-6,7,0,7);ctx.fill();ctx.fillStyle='#111';ctx.fillRect(px-4,y0-SP_POST.top*u-8,3,3);ctx.fillRect(px+1,y0-SP_POST.top*u-8,3,3);ctx.fillStyle='#e8e2c8';}   // skulls on top
  ctx.restore();}
function drawCoffin(cx,cy,rise,lidAge,f){const x=SX(cy),y=SY(cx),Lp=SS*1.25*rise,Wp=SS*0.55;if(rise<=0)return;
  ctx.save();ctx.translate(x,y);if(f<0)ctx.scale(1,-1);
  const box=()=>{ctx.beginPath();ctx.moveTo(-Wp*0.7,Lp);ctx.lineTo(-Wp,-Lp*0.35);ctx.lineTo(-Wp*0.65,-Lp);ctx.lineTo(Wp*0.65,-Lp);ctx.lineTo(Wp,-Lp*0.35);ctx.lineTo(Wp*0.7,Lp);ctx.closePath();};
  ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(0,Lp*0.2,Wp*1.2,Lp*1.05,0,0,7);ctx.fill();
  box();ctx.fillStyle='#4a321d';ctx.fill();ctx.strokeStyle='#1e140b';ctx.lineWidth=3;ctx.stroke();
  if(lidAge==null){ctx.save();ctx.scale(0.86,0.9);box();ctx.fillStyle='#6b4a2b';ctx.fill();ctx.restore();ctx.strokeStyle='#c9a46a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-Lp*0.6);ctx.lineTo(0,Lp*0.2);ctx.moveTo(-Wp*0.35,-Lp*0.35);ctx.lineTo(Wp*0.35,-Lp*0.35);ctx.stroke();}
  ctx.restore();
  if(lidAge!=null){const u=Math.min(1,lidAge/0.9),lx=x+u*SS*3,ly=y-Math.sin(u*Math.PI)*SS*3;ctx.save();ctx.translate(lx,ly);ctx.rotate(lidAge*9);ctx.scale(0.86,0.9);
    ctx.beginPath();ctx.moveTo(-Wp*0.7,Lp);ctx.lineTo(-Wp,-Lp*0.35);ctx.lineTo(-Wp*0.65,-Lp);ctx.lineTo(Wp*0.65,-Lp);ctx.lineTo(Wp,-Lp*0.35);ctx.lineTo(Wp*0.7,Lp);ctx.closePath();ctx.fillStyle='#6b4a2b';ctx.fill();ctx.restore();}}
function drawTombstone(x,y,k,cracked){if(k<=0)return;const sx=SX(y),sy=SY(x),w=SS*2.4,h=SS*1.3*k;
  ctx.save();ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(sx,sy,w*0.6,SS*0.35,0,0,7);ctx.fill();
  ctx.fillStyle='#8a8a8a';ctx.strokeStyle='#3d3d3d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(sx-w/2,sy);ctx.lineTo(sx-w/2,sy-h+w*0.25);ctx.quadraticCurveTo(sx,sy-h-w*0.2,sx+w/2,sy-h+w*0.25);ctx.lineTo(sx+w/2,sy);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#3d3d3d';ctx.font='bold '+Math.round(SS*0.6)+'px Bangers, Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('R.I.P.',sx,sy-h*0.55);
  if(cracked){ctx.strokeStyle='#222';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx-4,sy-h);ctx.lineTo(sx+6,sy-h*0.6);ctx.lineTo(sx-3,sy-h*0.3);ctx.lineTo(sx+4,sy);ctx.stroke();}
  ctx.restore();}
// the camera: watch the kick or the fling fly, otherwise sit close on the scrum
function spCam(){const S=G.sp,f=S.f;
  if(S.id==='skullgoal'){const H=skullHead(S);if(H&&S.t>2.1&&S.res!=='block')return {x:H.x,y:H.y,ss:SSMIN*1.2};return {x:S.kx+f*3,y:MID,ss:20,fast:true};}
  if(S.id==='armcannon'){const B=armBrain(S);if(B&&B.fly)return {x:B.x,y:B.y,ss:SSMIN*1.2};if(S.t>4)return {x:S.wr.x,y:S.wr.y,ss:22};return {x:S.L-f*1,y:MID,ss:21,fast:true};}
  if(S.id==='coffin')return {x:coffinX(S),y:MID,ss:25,fast:true};
  return {x:S.bx+f*1.5,y:MID,ss:25,fast:true};}
// what the CPU calls on its last bite, when one of these suits better than a normal play (null: nothing special). toGo: yards to the goal line
function cpuSpecial(toGo){const r=Math.random();
  if(toGo<=36&&r<0.5)return 'skullgoal';
  if(toGo<=5&&r<0.75)return 'pyramid';
  if(r<0.62)return 'coffin';
  if(toGo>40&&r<0.68)return 'armcannon';
  return null;}
