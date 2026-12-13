// My Playbook (Rotball 0.14.30): draw your own plays on a small field, name them, keep them on this device, and call them
// from their own page on the play-call screen like any other play.
// Offense: each receiver and the back runs a route (up to 3 points) or blocks; the back can take the hand-off and run the
// path you draw instead. You also pick the QB's drop. Defense: each of the four back men rushes, covers a man, sits in a
// zone you place, plays deep, or spies the QB. The three linemen always rush.
// Limits so a drawn play can't break the game: every point stays on the field and between 8 yards behind and 40 past the
// line, 3 points a route, at least one route or run, 12 plays a side, names of 16 plain characters (stored names are
// cleaned again when read, and escaped wherever they're shown).
// The CPU treats a drawn play as the built-in play it most resembles (kind), so it reads your habits and calls counters
// the same way it does against the built-ins, and its QB reads a drawn bomb like a bomb.
const MYPB=(()=>{
  const KEY='rotball_myplays',MAXN=12,NPTS=3,AMAX=40,AMIN=-8,BMAX=25,NAMEMAX=16;
  const OF={w1:{l:'Left WR',a:-1,b:-14},w2:{l:'Right WR',a:-1,b:14},rb:{l:'RB',a:-5.5,b:0}};
  const DF={s:{l:'S',a:14,b:0},lb:{l:'LB',a:5,b:0},c1:{l:'Left CB',a:6,b:-14},c2:{l:'Right CB',a:6,b:14}};
  const LINE=[[-0.9,-3],[-0.9,0],[-0.9,3]],DLINE=[[1.1,-3],[1.1,0],[1.1,3]],QB=[-4,0];
  const DEFJOB={s:'deep',lb:'cover',c1:'cover',c2:'cover'},DEFT={s:'w1',lb:'rb',c1:'w1',c2:'w2'},RUSHB={s:5.4,lb:-5.4,c1:-8,c2:8};
  const OJOBS=['route','block','run'],DJOBS=['rush','cover','zone','deep','spy'];
  const JOBL={route:'Route',block:'Block',run:'Run',rush:'Rush',cover:'Cover',zone:'Zone',deep:'Deep',spy:'Spy'};
  const num=(v,lo,hi,d)=>{v=+v;return isFinite(v)?Math.max(lo,Math.min(hi,v)):d;};
  const r1=v=>Math.round(v*10)/10;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function cleanName(s){s=String(s==null?'':s);try{s=s.normalize('NFC');}catch(e){}
    try{s=s.replace(/[^\p{L}\p{N} '!?.&-]/gu,'');}catch(e){s=s.replace(/[^A-Za-z0-9 '!?.&-]/g,'');}
    return s.replace(/\s+/g,' ').trim().slice(0,NAMEMAX).trim();}
  const cleanPt=p=>Array.isArray(p)?[r1(num(p[0],AMIN,AMAX,0)),r1(num(p[1],-BMAX,BMAX,0))]:null;
  const cleanZone=(p,k)=>Array.isArray(p)?[r1(num(p[0],1,30,8)),r1(num(p[1],-BMAX,BMAX,DF[k].b))]:[Math.min(Math.max(DF[k].a,5),20),DF[k].b];
  // a stored or edited play, made safe; null when an offense play has nobody going anywhere
  function cleanOff(x){if(!x||typeof x!=='object')return null;
    const o={id:String(x.id||''),name:cleanName(x.name)||'My Play',drop:[2,4,7].includes(+x.drop)?+x.drop:4,p:{}};let any=false;
    for(const k in OF){const j=(x.p&&x.p[k])||{};let job=OJOBS.includes(j.job)&&(j.job!=='run'||k==='rb')?j.job:'block';
      let pts=Array.isArray(j.pts)?j.pts.slice(0,NPTS).map(cleanPt).filter(Boolean):[];
      if(job!=='block'&&!pts.length)job='block';if(job==='block')pts=[];else any=true;o.p[k]={job,pts};}
    return any?o:null;}
  function cleanDef(x){if(!x||typeof x!=='object')return null;const o={id:String(x.id||''),name:cleanName(x.name)||'My Play',p:{}};
    for(const k in DF){const j=(x.p&&x.p[k])||{},job=DJOBS.includes(j.job)?j.job:DEFJOB[k],e={job};
      if(job==='cover')e.t=['w1','w2','rb'].includes(j.t)?j.t:DEFT[k];
      if(job==='zone')e.pt=cleanZone(j.pt,k);o.p[k]=e;}
    return o;}
  const clean=(x,side)=>side==='off'?cleanOff(x):cleanDef(x);
  function newId(side,lib){let n=1;const has=id=>lib.off.concat(lib.def).some(p=>p.id===id);while(has(`my_${side[0]}_${n}`))n++;return `my_${side[0]}_${n}`;}
  function load(){let s=null;try{s=store.get(KEY,null);}catch(e){}s=s&&typeof s==='object'?s:{};const out={off:[],def:[]};
    for(const side of ['off','def']){for(const x of (Array.isArray(s[side])?s[side]:[])){if(out[side].length>=MAXN)break;const c=clean(x,side);if(!c)continue;
      if(!/^my_[od]_\d{1,5}$/.test(c.id)||c.id[3]!==side[0]||out.off.concat(out.def).some(p=>p.id===c.id))c.id=newId(side,out);out[side].push(c);}}
    return out;}
  let LIB=load();
  function save(){try{store.set(KEY,{v:1,off:LIB.off.map(p=>clean(p,'off')).filter(Boolean),def:LIB.def.map(p=>clean(p,'def'))});}catch(e){}}

  // ---- what the game asks of a drawn play
  function play(id){if(typeof id!=='string'||id.slice(0,3)!=='my_')return null;
    try{const P=G&&G.play;if(P&&P.my&&P.my.id===id)return P.my;if(P&&P.myD&&P.myD.id===id)return P.myD;}catch(e){}   // the play being run, even if it's deleted mid-play
    return LIB[id[3]==='o'?'off':'def'].find(p=>p.id===id)||null;}
  function kindOfPlay(p,side){
    if(side==='off'){const rb=p.p.rb;if(rb.job==='run'){const e=rb.pts[rb.pts.length-1];return Math.abs(e[1])>=6?'sweep':'dive';}
      let deep=0,back=0,short=0,n=0;
      for(const k in OF){const j=p.p[k];if(j.job!=='route')continue;n++;const e=j.pts[j.pts.length-1],pr=j.pts.length>1?j.pts[j.pts.length-2]:[OF[k].a,OF[k].b];
        deep=Math.max(deep,e[0]);if(e[0]<pr[0]-0.5)back++;if(e[0]<4)short++;}
      if(deep>=28)return 'bomb';if(n&&short>=n)return 'screen';if(n&&back*2>=n)return 'curl';return 'slant';}
    const J=Object.values(p.p),c=j=>J.filter(x=>x.job===j).length;
    if(c('rush')>=2)return 'blitz';if(c('spy'))return 'spy';if(c('zone')>=2)return J.some(x=>x.job==='zone'&&x.pt[0]>=18)?'prevent':'zone';return 'man';}
  function kind(id){const p=play(id);return p?kindOfPlay(p,id[3]==='o'?'off':'def'):null;}
  function hand(id){const p=play(id);return p&&p.p.rb&&p.p.rb.job==='run'?0.32:null;}   // the hand-off comes as quick as a Shamble Dive's
  const DESC='Your own play from My Playbook.';
  function cards(side){return (LIB[side]||[]).map(p=>({id:p.id,name:esc(p.name),d:DESC,svg:svgOf(p,side),my:true}));}
  // assignPlay's offense: routes in field yards from the line of scrimmage and the middle of the field
  function assignOff(pl,o){const {rb,w1,w2,ok,f,L}=o,M={w1,w2,rb},P=G.play;P.my=pl;P.drop=pl.drop;
    for(const k in OF){const p=M[k],j=pl.p[k];if(!ok(p))continue;
      if(j.job==='block'){if(k!=='rb'){p.ai='route';p.route=[{x:p.x+f*4,y:p.y}];p.ri=0;p.after='block';}continue;}   // a receiver comes off the line and blocks; the back stays home and blocks
      p.ai='route';p.ri=0;p.route=j.pts.map(([a,b])=>({x:L+f*a,y:clamp(MID+b,1.5,FW-1.5)}));
      if(j.job==='run'){p.after='go';P.runPath=p.route.map(q=>({x:q.x,y:q.y}));P.rpi=0;continue;}
      const e=j.pts[j.pts.length-1],pr=j.pts.length>1?j.pts[j.pts.length-2]:[OF[k].a,OF[k].b];
      p.after=(e[0]<3||e[0]<pr[0]-0.5)?'wait':'go';}}   // a route that turns back or stops short sits down for the ball; a long one keeps going
  function assignDef(pl,o){const {Df,qb,rb,w1,w2,ok,f,L,at,on}=o,D={s:Df[0],lb:Df[1],c1:Df[2],c2:Df[3]},T={w1,w2,rb},P=G.play;P.myD=pl;
    for(const k in DF){const p=D[k],j=pl.p[k];if(!p||p.out)continue;p.mark=null;p.zone=null;
      switch(j.job){
        case 'rush':p.ai='rush';p.delay=Math.min(p.delay||0,rand(0,0.1));at(p,1.3,RUSHB[k]);break;   // creep up to the line first, like a Blitz
        case 'cover':{const t=T[j.t];if(ok(t)){p.ai='man';p.mark=t;on(p,t,j.t==='rb'?4.5:5.5);}else{p.ai='zone';p.zone={x:L+f*7,y:p.y};}break;}
        case 'zone':{const [a,b]=j.pt;p.ai='zone';p.zone={x:L+f*a,y:clamp(MID+b,1.5,FW-1.5)};if(a>=15)p.zone.deep=3;else if(a>=8)p.zone.deep=2.4;at(p,a,b);break;}
        case 'deep':p.ai='deep';at(p,13,DF[k].b*0.4);break;
        case 'spy':p.ai='spy';at(p,5,(qb?qb.y:MID)-MID);break;}}}

  // ---- the little picture on a play card (120 x 60, the line at y=50, like the built-in cards)
  const SX=b=>(60+b*2).toFixed(1),SY=a=>(50-a*1.05).toFixed(1);
  function svgOf(p,side){let s='';
    if(side==='off'){for(const k in OF){const j=p.p[k],o=OF[k],x=SX(o.b),y=SY(o.a);
        if(j.job==='block'){const y2=SY(o.a+4);s+=`<path d="M${x} ${y} L${x} ${y2} M${(+x-4).toFixed(1)} ${y2} L${(+x+4).toFixed(1)} ${y2}" stroke="#f3c34b" stroke-width="2.5" fill="none"/>`;continue;}
        s+=`<path d="M${x} ${y} ${j.pts.map(q=>'L'+SX(q[1])+' '+SY(q[0])).join(' ')}" stroke="#9dff57" stroke-width="${j.job==='run'?3.5:2.5}" fill="none" stroke-linejoin="round" marker-end="url(#a)"/>`;}
      return s;}
    for(const k in DF){const j=p.p[k],o=DF[k],x=SX(o.b),y=SY(o.a),R='stroke="#ff7a5a" stroke-width="2.5" fill="none"';
      if(j.job==='rush')s+=`<path d="M${x} ${y} L${SX(RUSHB[k])} ${SY(1)}" ${R} marker-end="url(#b)"/>`;
      else if(j.job==='cover'){const t=OF[j.t];s+=`<path d="M${x} ${y} L${SX(t.b)} ${SY(t.a+3)}" ${R} stroke-dasharray="4 3"/>`;}
      else if(j.job==='zone')s+=`<path d="M${x} ${y} L${SX(j.pt[1])} ${SY(j.pt[0])}" ${R} stroke-width="1.5"/><circle cx="${SX(j.pt[1])}" cy="${SY(j.pt[0])}" r="6" ${R}/>`;
      else if(j.job==='deep')s+=`<path d="M${x} ${y} L${SX(o.b*0.4)} ${SY(Math.max(o.a+10,30))}" ${R} marker-end="url(#b)"/>`;
      else s+=`<path d="M${x} ${y} L${SX(0)} ${SY(3)}" ${R} stroke-dasharray="2 3" marker-end="url(#b)"/>`;}
    return s;}

  // ---- the screen: a list of your plays, and the editor with its little field
  const CW=560,CH=540,K=10.5,TOP=42,RES=2;   // 53 yards across, from 9 yards behind the line to 42 past it
  const PX=b=>(b+FW/2)*K,PY=a=>(TOP-a)*K,toA=y=>TOP-y/K,toB=x=>x/K-FW/2;
  let el=null,tab='off',ED=null,from='title',confirmDel=null;
  const $$=s=>el.querySelector(s);
  function build(){if(el)return;
    const st=document.createElement('style');st.textContent=`
#myplays .panel{width:640px;padding:16px 22px;box-sizing:border-box}
#myplays h1{margin-bottom:10px}
.mpb-tabs,.mpb-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:6px 0}
.mpb-b{font-family:'Bangers',Arial,sans-serif;font-size:24px;letter-spacing:1.5px;padding:6px 16px;border-radius:8px;background:rgba(20,30,16,.85);border:2px solid #2d4422;color:#d9e8c8;cursor:pointer;min-width:64px}
.mpb-b:hover{border-color:#6c9a50}
.mpb-b.on{background:#2f5a1c;border-color:#9dff57;color:#fff;box-shadow:0 0 12px rgba(157,255,87,.35)}
.mpb-b.red{border-color:#8a3a2a;color:#ffb5a3}.mpb-b.red.on,.mpb-b.red:hover{border-color:#ff7a5a}
.mpb-b.dis{opacity:.4;pointer-events:none}
.mpb-lab{font-size:20px;color:#aab79c;align-self:center;margin-right:2px}
.mpb-list{display:flex;flex-direction:column;gap:8px;margin:10px 0;min-height:80px}
.mpb-item{display:flex;align-items:center;gap:12px;background:rgba(18,27,14,.95);border:2px solid #34502a;border-radius:10px;padding:6px 10px}
.mpb-item.on{border-color:#9dff57}
.mpb-item svg{flex:none}
.mpb-name{flex:1;font-family:'Bangers',Arial,sans-serif;font-size:28px;letter-spacing:1px;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mpb-note{font-size:21px;color:#b7c4a8;text-align:center;line-height:1.3;margin:6px 0}
.mpb-err{font-size:22px;color:#ff9a7a;text-align:center;min-height:28px;margin:4px 0}
.mpb-name-in{width:100%;box-sizing:border-box;font:28px 'Bangers',Arial,sans-serif;letter-spacing:1px;padding:6px 12px;border-radius:8px;border:2px solid #5c7d47;background:#0e150b;color:#fff;outline:none}
.mpb-name-in:focus{border-color:#9dff57}
#mpbField{display:block;margin:6px auto;width:${CW}px;height:${CH}px;border-radius:8px;touch-action:none;cursor:crosshair;border:2px solid #34502a}`;
    document.head.appendChild(st);
    el=document.createElement('div');el.id='myplays';el.className='overlay dim';el.innerHTML='<div class="panel"></div>';
    const host=$('settings')&&$('settings').parentNode||$('wrap');host.appendChild(el);}
  const panel=()=>el.querySelector('.panel');
  const btn=(t,cls,data)=>`<button type="button" class="mpb-b${cls?' '+cls:''}"${data||''}>${t}</button>`;
  function renderList(){const L=LIB[tab],full=L.length>=MAXN;
    panel().innerHTML=`<h1>My Playbook</h1>
<div class="mpb-tabs">${btn('Offense',tab==='off'?'on':'',' data-tab="off"')}${btn('Defense',tab==='def'?'on':'',' data-tab="def"')}</div>
<div class="mpb-list">${L.length?L.map(p=>`<div class="mpb-item${confirmDel===p.id?' on':''}" data-id="${p.id}"><svg width="120" height="60" viewBox="0 0 120 60">${SVG_DEFS}<rect x="0" y="0" width="120" height="60" rx="6" fill="#1a2d14"/><line x1="0" y1="50" x2="120" y2="50" stroke="#4fb3ff" stroke-width="1.5" stroke-dasharray="4 3"/>${svgOf(p,tab)}</svg><div class="mpb-name" data-noi18n>${esc(p.name)}</div>${btn('Edit','',' data-edit="1"')}${btn(confirmDel===p.id?'Sure?':'Delete','red',' data-del="1"')}</div>`).join('')
      :`<div class="mpb-note">No plays yet. Tap New Play to draw one.</div>`}</div>
<div class="mpb-note">${full?'This side is full (12 plays). Delete one to draw another.':'Your plays get their own page when you call a play.'}</div>
<div class="mpb-row">${btn('New Play',full?'dis':'on',' data-new="1"')}${btn('Back','',' data-back="1"')}</div>`;
    for(const b of panel().querySelectorAll('button'))b.onclick=e=>{e.stopPropagation();audioInit&&audioInit();listClick(b);};}
  function listClick(b){const row=b.closest&&b.closest('.mpb-item'),id=row&&row.dataset.id;
    if(b.dataset.tab){if(tab!==b.dataset.tab){tab=b.dataset.tab;confirmDel=null;sfx.blip();renderList();}return;}
    if(b.dataset.back){close();return;}
    if(b.dataset.new){startEdit(null);return;}
    if(b.dataset.edit&&id){startEdit(id);return;}
    if(b.dataset.del&&id){if(confirmDel!==id){confirmDel=id;sfx.blip();renderList();return;}
      LIB[tab]=LIB[tab].filter(p=>p.id!==id);confirmDel=null;save();sfx.select();renderList();}}
  function blank(side){const n=LIB[side].length+1,name='My Play '+n;
    return side==='off'?{id:'',name,drop:4,p:{w1:{job:'route',pts:[]},w2:{job:'route',pts:[]},rb:{job:'block',pts:[]}}}
      :{id:'',name,p:{s:{job:'deep'},lb:{job:'cover',t:'rb'},c1:{job:'cover',t:'w1'},c2:{job:'cover',t:'w2'}}};}
  function startEdit(id){confirmDel=null;const src=id?LIB[tab].find(p=>p.id===id):null;if(!id&&LIB[tab].length>=MAXN)return;
    const pl=JSON.parse(JSON.stringify(src||blank(tab)));
    if(tab==='def')for(const k in DF){const j=pl.p[k];if(!j.t)j.t=DEFT[k];if(!j.pt)j.pt=cleanZone(null,k);}   // remember a target and a spot even while the job is something else
    ED={side:tab,pl,sel:tab==='off'?'w1':'s',drag:null,err:''};sfx.select();renderEdit();}
  function renderEdit(){const side=ED.side,pl=ED.pl;
    panel().innerHTML=`<h1>${side==='off'?'Offense Play':'Defense Play'}</h1>
<input class="mpb-name-in" maxlength="${NAMEMAX}" placeholder="Play name" aria-label="Play name" data-noi18n>
<div class="mpb-ctl"></div>
<canvas id="mpbField" width="${CW*RES}" height="${CH*RES}"></canvas>
<div class="mpb-note mpb-hint"></div>
<div class="mpb-err"></div>
<div class="mpb-row">${btn('Save','on',' data-save="1"')}${btn('Cancel','',' data-cancel="1"')}</div>`;
    const inp=$$('.mpb-name-in');inp.value=pl.name;inp.oninput=()=>{pl.name=inp.value.slice(0,NAMEMAX);};
    inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape')inp.blur();});   // typing a name never presses game keys
    for(const b of panel().querySelectorAll('.mpb-row button'))b.onclick=e=>{e.stopPropagation();audioInit&&audioInit();editClick(b);};
    const cv=$$('#mpbField');ED.cv=cv;   // the field stays put while the buttons above it change, so a drag never loses its canvas
    cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    refresh();}
  function refresh(){const side=ED.side,pl=ED.pl,keys=side==='off'?Object.keys(OF):Object.keys(DF),j=pl.p[ED.sel];
    const jobs=side==='off'?(ED.sel==='rb'?['route','run','block']:['route','block']):DJOBS;
    let extra='';
    if(side==='off')extra=`<div class="mpb-row"><span class="mpb-lab">QB drop:</span>${[[2,'Quick'],[4,'Normal'],[7,'Deep']].map(([d,t])=>btn(t,pl.drop===d?'on':'',` data-drop="${d}"`)).join('')}</div>`;
    else if(j.job==='cover')extra=`<div class="mpb-row"><span class="mpb-lab">Covers:</span>${Object.keys(OF).map(t=>btn(OF[t].l,j.t===t?'on':'',` data-t="${t}"`)).join('')}</div>`;
    const ctl=$$('.mpb-ctl');
    ctl.innerHTML=`<div class="mpb-row">${keys.map(k=>btn((side==='off'?OF:DF)[k].l,ED.sel===k?'on':'',` data-sel="${k}"`)).join('')}</div>
<div class="mpb-row"><span class="mpb-lab">Job:</span>${jobs.map(x=>btn(JOBL[x],j.job===x?'on':'',` data-job="${x}"`)).join('')}${side==='off'&&j.job!=='block'?btn('Clear','red',' data-clear="1"'):''}</div>${extra}`;
    for(const b of ctl.querySelectorAll('button'))b.onclick=e=>{e.stopPropagation();audioInit&&audioInit();editClick(b);};
    $$('.mpb-hint').textContent=side==='off'?(j.job==='block'?'Pick Route, or tap the field, to draw where he goes.':j.job==='run'?'Tap the field to draw his run, up to 3 points. Drag a point to move it.':'Tap the field to add up to 3 route points. Drag a point to move it.')
      :(j.job==='zone'?'Tap or drag on the field to move his zone.':'Pick his job. Tap a receiver to cover him, or tap the field for a zone.');
    $$('.mpb-err').textContent=ED.err||'';
    draw();}
  function editClick(b){const pl=ED.pl,d=b.dataset;ED.err='';
    if(d.sel){ED.sel=d.sel;sfx.blip();}
    else if(d.job){const j=pl.p[ED.sel];if(d.job==='run')for(const k in OF)if(k!==ED.sel&&pl.p[k].job==='run')pl.p[k].job='route';j.job=d.job;
      if(ED.side==='off'&&!j.pts)j.pts=[];sfx.blip();}
    else if(d.drop){pl.drop=+d.drop;sfx.blip();}
    else if(d.t){pl.p[ED.sel].t=d.t;sfx.blip();}
    else if(d.clear){pl.p[ED.sel].pts=[];sfx.blip();}
    else if(d.save){commit();return;}
    else if(d.cancel){cancelEdit();return;}
    refresh();}
  function commit(){const side=ED.side,c=clean(ED.pl,side);
    if(!c){ED.err='Give somebody a route or a run first.';sfx.blip();refresh();return;}
    const L=LIB[side],i=c.id?L.findIndex(p=>p.id===c.id):-1;
    if(i<0){if(L.length>=MAXN){ED.err='This side is full (12 plays). Delete one to draw another.';refresh();return;}c.id=newId(side,LIB);L.push(c);}else L[i]=c;
    save();sfx.select();ED=null;renderList();}
  function cancelEdit(){ED=null;sfx.blip();renderList();}
  // ---- drawing
  function at(e){const r=ED.cv.getBoundingClientRect(),k=(r.width/CW)||1;return {x:(e.clientX-r.left)/k,y:(e.clientY-r.top)/k};}
  const near=(q,a,b,r)=>Math.hypot(q.x-PX(b),q.y-PY(a))<r;
  function spot(q,zone){return zone?[r1(num(toA(q.y),1,30,8)),r1(num(toB(q.x),-BMAX,BMAX,0))]:[r1(num(toA(q.y),AMIN,AMAX,0)),r1(num(toB(q.x),-BMAX,BMAX,0))];}
  function down(e){if(!ED)return;e.preventDefault();try{ED.cv.setPointerCapture(e.pointerId);}catch(x){}const q=at(e),pl=ED.pl,side=ED.side;ED.err='';
    if(side==='off'){
      for(const k in OF)if(near(q,OF[k].a,OF[k].b,20)){ED.sel=k;sfx.blip();refresh();return;}   // tap a player to pick him
      const j=pl.p[ED.sel];if(j.job==='block'){j.job='route';j.pts=[];}
      const hit=j.pts.findIndex(p=>near(q,p[0],p[1],18));
      if(hit>=0)ED.drag={i:hit};
      else if(j.pts.length<NPTS){j.pts.push(spot(q));ED.drag={i:j.pts.length-1};}
      else{ED.err='Up to 3 points a route. Drag one, or Clear.';}
    }else{
      for(const k in DF)if(near(q,DF[k].a,DF[k].b,20)){ED.sel=k;sfx.blip();refresh();return;}
      const j=pl.p[ED.sel];
      for(const t in OF)if(near(q,OF[t].a,OF[t].b,20)){j.job='cover';j.t=t;sfx.blip();refresh();return;}   // tap a receiver to cover him
      if(j.job!=='zone'){j.job='zone';}
      j.pt=spot(q,true);ED.drag={zone:1};}
    refresh();}
  function move(e){if(!ED||!ED.drag)return;e.preventDefault();const q=at(e),j=ED.pl.p[ED.sel];
    if(ED.drag.zone)j.pt=spot(q,true);else if(j.pts&&j.pts[ED.drag.i])j.pts[ED.drag.i]=spot(q);draw();}
  function up(){if(ED)ED.drag=null;}
  function arrow(c,x0,y0,x1,y1,col){const a=Math.atan2(y1-y0,x1-x0);c.fillStyle=col;c.beginPath();c.moveTo(x1+Math.cos(a)*7,y1+Math.sin(a)*7);
    c.lineTo(x1+Math.cos(a+2.5)*9,y1+Math.sin(a+2.5)*9);c.lineTo(x1+Math.cos(a-2.5)*9,y1+Math.sin(a-2.5)*9);c.closePath();c.fill();}
  function dot(c,a,b,r,fill,stroke,lab,on){const x=PX(b),y=PY(a);if(on){c.fillStyle='rgba(157,255,87,.28)';c.beginPath();c.arc(x,y,r+8,0,7);c.fill();}
    c.fillStyle=fill;c.strokeStyle=stroke;c.lineWidth=2;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke();
    if(lab){c.fillStyle='#fff';c.font='bold 12px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(lab,x,y+0.5);}}
  function draw(){const cv=ED&&ED.cv;if(!cv||!cv.getContext)return;const c=cv.getContext('2d'),pl=ED.pl;if(!c)return;
    c.setTransform(RES,0,0,RES,0,0);c.fillStyle='#1d3a17';c.fillRect(0,0,CW,CH);
    for(let a=-5;a<=40;a+=5){const y=PY(a);c.strokeStyle=a%10===0?'rgba(255,255,255,.32)':'rgba(255,255,255,.14)';c.lineWidth=1;c.beginPath();c.moveTo(0,y);c.lineTo(CW,y);c.stroke();
      if(a>0&&a%10===0){c.fillStyle='rgba(255,255,255,.45)';c.font='bold 15px sans-serif';c.textAlign='left';c.textBaseline='alphabetic';c.fillText('+'+a,6,y-4);}}
    c.strokeStyle='#4fb3ff';c.lineWidth=2.5;if(c.setLineDash)c.setLineDash([9,6]);c.beginPath();c.moveTo(0,PY(0));c.lineTo(CW,PY(0));c.stroke();if(c.setLineDash)c.setLineDash([]);
    const off=ED.side==='off';
    // the offense
    for(const [a,b] of LINE)dot(c,a,b,8,'#355a2a','#7fae63');
    if(off){const d=-pl.drop;c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=2;if(c.setLineDash)c.setLineDash([3,4]);c.beginPath();c.moveTo(PX(0),PY(QB[0]));c.lineTo(PX(0),PY(d));c.stroke();if(c.setLineDash)c.setLineDash([]);
      c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.arc(PX(0),PY(d),4,0,7);c.fill();}
    dot(c,QB[0],QB[1],10,'#3c6a2c','#b7e39a','QB');
    if(off){for(const k in OF){const j=pl.p[k],o=OF[k],sel=ED.sel===k,col=j.job==='block'?'#f3c34b':'#9dff57';
        if(j.job==='block'){c.strokeStyle=col;c.lineWidth=4;c.beginPath();c.moveTo(PX(o.b),PY(o.a));c.lineTo(PX(o.b),PY(o.a+3));c.moveTo(PX(o.b)-9,PY(o.a+3));c.lineTo(PX(o.b)+9,PY(o.a+3));c.stroke();}
        else if(j.pts.length){c.strokeStyle=col;c.lineWidth=j.job==='run'?6:4;c.lineJoin='round';c.globalAlpha=sel?1:0.75;c.beginPath();c.moveTo(PX(o.b),PY(o.a));for(const p of j.pts)c.lineTo(PX(p[1]),PY(p[0]));c.stroke();
          const e=j.pts[j.pts.length-1],pr=j.pts.length>1?j.pts[j.pts.length-2]:[o.a,o.b];arrow(c,PX(pr[1]),PY(pr[0]),PX(e[1]),PY(e[0]),col);c.globalAlpha=1;
          if(sel)for(const p of j.pts){c.fillStyle='#0e150b';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(PX(p[1]),PY(p[0]),8,0,7);c.fill();c.stroke();}}
        dot(c,o.a,o.b,12,j.job==='run'?'#4f7d1c':'#2f5a1c','#9dff57',k==='rb'?'RB':'WR',sel);}}
    else{for(const k in OF)dot(c,OF[k].a,OF[k].b,11,'#24361d','#7fae63',k==='rb'?'RB':'WR');
      for(const [a,b] of DLINE)dot(c,a,b,8,'#5a2a22','#ff9a7a');
      for(const k in DF){const j=pl.p[k],o=DF[k],sel=ED.sel===k,x=PX(o.b),y=PY(o.a);c.strokeStyle='#ff7a5a';c.lineWidth=sel?4:3;c.globalAlpha=sel?1:0.75;
        if(j.job==='rush'){const tx=PX(RUSHB[k]),ty=PY(0.5);c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.stroke();arrow(c,x,y,tx,ty,'#ff7a5a');}
        else if(j.job==='cover'){const t=OF[j.t];if(c.setLineDash)c.setLineDash([8,6]);c.beginPath();c.moveTo(x,y);c.lineTo(PX(t.b),PY(t.a)+14);c.stroke();if(c.setLineDash)c.setLineDash([]);}
        else if(j.job==='zone'){const zx=PX(j.pt[1]),zy=PY(j.pt[0]);c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(zx,zy);c.stroke();c.fillStyle='rgba(255,122,90,.18)';c.beginPath();c.arc(zx,zy,4*K,0,7);c.fill();c.lineWidth=sel?3:2;c.stroke();}
        else if(j.job==='deep'){const ty=PY(Math.min(o.a+12,TOP-3)),tx=PX(o.b*0.4);c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.stroke();arrow(c,x,y,tx,ty,'#ff7a5a');}
        else{if(c.setLineDash)c.setLineDash([3,5]);const ty=PY(2.5);c.beginPath();c.moveTo(x,y);c.lineTo(PX(0),ty);c.stroke();if(c.setLineDash)c.setLineDash([]);arrow(c,x,y,PX(0),ty,'#ff7a5a');}
        c.globalAlpha=1;dot(c,o.a,o.b,12,'#6b2a1e','#ff7a5a',{s:'S',lb:'LB',c1:'CB',c2:'CB'}[k],sel);}}}
  // ---- open and close, keys
  function open(){build();from=mode==='pause'?'pause':'title';mode='myplays';ED=null;confirmDel=null;LIB=load();renderList();showOverlay('myplays');}
  function close(){sfx.select();ED=null;confirmDel=null;
    if(from==='pause'){mode='pause';activeMenu=pauseMenu;pauseMenu.render();showOverlay('pause');
      try{if(typeof prevMode!=='undefined'&&prevMode==='playcall'&&G&&G.play&&typeof pcBuild==='function'){pcBuild();pcMax=Math.max(pcMax,pcPages.length>1?13:10);pcRender();}}catch(e){}}   // paused at a play call: the new plays are there when you resume
    else{mode='title';activeMenu=titleMenu;titleMenu.render();showOverlay('title');}}
  function key(c){
    if(c==='Escape'||c==='Backspace'){if(ED)cancelEdit();else close();return;}
    if(ED){const ks=Object.keys(ED.side==='off'?OF:DF),m=/^(Digit|Numpad)([1-4])$/.exec(c);if(m&&ks[+m[2]-1]){ED.sel=ks[+m[2]-1];sfx.blip();refresh();}
      else if(c==='Enter'||c==='NumpadEnter')commit();return;}
    if(c==='ArrowLeft'||c==='ArrowRight'||c==='KeyA'||c==='KeyD'){tab=tab==='off'?'def':'off';confirmDel=null;sfx.blip();renderList();return;}
    if(c==='KeyN'||c==='Enter'||c==='NumpadEnter'){if(LIB[tab].length<MAXN)startEdit(null);}}
  return {play,kind,hand,cards,assignOff,assignDef,open,close,key,clean,svgOf,T:{down,move,up,editClick,commit,startEdit,setTab(t){tab=t;}},get lib(){return LIB;},get ed(){return ED;},reload(){LIB=load();},MAXN,NPTS,AMAX,AMIN};
})();
