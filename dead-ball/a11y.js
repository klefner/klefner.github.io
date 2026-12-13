// Rotball: tool tips and accessibility (loaded last, after every other script).
// Tool tips: a pop-up box on every screen that explains, in a few plain words, what each part of the screen does.
//   It opens by itself only the first time you see a screen (remembered for good, across reloads); ← → (or the arrows in the box)
//   step through the rest, ✕ / Esc / a click elsewhere closes it, and it fades away on its own after a few seconds.
//   The ? button (or the ? key) shows every tip for the screen again. Settings > Help & Captions > Tool tips turns it off;
//   turning it back on starts over, so each screen's tips open by themselves once more.
// Accessibility, spread over the Settings pages (Game, Controls, Sound, Screen, Help & Captions): text size, an easy-read font, colour-blind filters, a magnifier, captions for
// voices, sounds and music (with the side a sound comes from), sound lights at the screen edge, mono sound, separate
// volumes, slower game speed, a longer or no play clock, tap-to-skip shows, and a calm screen (no shaking or flashing).
// Splatter (Settings > Game): red blood, green slime or none. Everything is saved with the other settings.
'use strict';
const A11Y=(function(){
const POKI=!!window.ROTBALL_POKI;
const DEF={tooltips:true,ttSeen:[],ttScr:[],tsize:0,easy:false,cblind:'off',mag:0,caps:'off',lights:false,mono:false,volM:100,volV:100,volF:100,speed:100,clock:10,tapSkip:false,calm:false};
if(!Array.isArray(settings.ttScr)&&Array.isArray(settings.ttSeen)&&settings.ttSeen.length)settings.ttOld=true;   // 0.14.14: tips are remembered per screen; a save from before then counts a screen as seen if any of its tips was shown
for(const k in DEF)if(settings[k]===undefined)settings[k]=Array.isArray(DEF[k])?[]:DEF[k];
if(!Array.isArray(settings.ttSeen))settings.ttSeen=[];
if(!Array.isArray(settings.ttScr))settings.ttScr=[];
const save=()=>store.set('rotball_settings',settings);
const FIELD=['presnap','live','dead','punt'];   // the ball is in play: the magnifier moves the camera in instead of zooming the screen
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
const isTouch=()=>typeof touchOn!=='undefined'&&!!touchOn;
const now=()=>performance.now()/1000;

// ---------- styles and the layer that sits on top of the game (never zoomed)
const css=document.createElement('style');css.id='a11yCSS';css.textContent=`
#a11yUi{position:absolute;left:50%;top:50%;width:720px;height:1280px;pointer-events:none;z-index:50;font-family:'Roboto Condensed',Arial,sans-serif}
#a11yUi .cap{background:rgba(0,0,0,.84);color:#fff;font-size:24px;font-weight:700;line-height:1.25;padding:4px 14px;border-radius:9px;max-width:640px;text-align:center;transition:opacity .35s;box-shadow:0 2px 8px #000}
#a11yUi .cap b{color:#9dff57;font-weight:700}#a11yUi .cap.vamp b{color:#ffd84a}#a11yUi .cap.snd{color:#cfe3ff;font-style:italic}#a11yUi .cap.mus{color:#f3c34b;font-style:italic}
#a11yCaps{position:absolute;left:20px;right:20px;top:128px;display:flex;flex-direction:column;align-items:center;gap:5px}
.a11yGlow{position:absolute;top:120px;bottom:0;width:90px;opacity:0;transition:opacity .45s}
#a11yGlowL{left:0;background:linear-gradient(to right,rgba(255,225,74,.75),rgba(255,225,74,0))}
#a11yGlowR{right:0;background:linear-gradient(to left,rgba(255,225,74,.75),rgba(255,225,74,0))}
#a11yRing{position:absolute;border:4px solid #ffe14a;border-radius:12px;box-shadow:0 0 0 2400px rgba(0,0,0,.38),0 0 18px #ffe14a;display:none;transition:left .15s,top .15s,width .15s,height .15s}
#a11yTip{position:absolute;display:none;pointer-events:auto;box-sizing:border-box;max-width:400px;min-width:190px;background:#fffbe6;color:#1b2213;border:2px solid #ffe14a;border-radius:11px;padding:8px 12px 6px;box-shadow:0 6px 20px rgba(0,0,0,.7);transition:opacity .5s,left .2s,top .2s;font-size:19px;line-height:1.25}
#a11yTip .tt{font-weight:700}
#a11yTip .tn{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:5px;font-size:15px;color:#5a6a48}
#a11yTip .tb{display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:30px;border-radius:7px;background:#2f5a1c;color:#fff;font-size:20px;font-weight:700;cursor:pointer;user-select:none}
#a11yTip .tb.x{background:#5a2a2a;min-width:32px}#a11yTip .tb.off{opacity:.3;pointer-events:none}
#a11yTip .tar{position:absolute;width:13px;height:13px;background:#fffbe6;border:2px solid #ffe14a;transform:rotate(45deg)}#a11yTip .tar.no{display:none}
#a11yTip .tar.up{top:-9px;border-right:none;border-bottom:none}#a11yTip .tar.dn{bottom:-9px;border-left:none;border-top:none}#a11yTip .tar.lf{left:-9px;border-right:none;border-top:none}#a11yTip .tar.rt{right:-9px;border-left:none;border-bottom:none}
#a11yBtns{position:absolute;right:6px;top:8px;display:flex;flex-direction:column;gap:8px}
#a11yBtns .ab{pointer-events:auto;width:54px;height:54px;border-radius:50%;background:rgba(20,30,15,.88);border:2px solid #9dff57;color:#fff;font:bold 30px 'Roboto Condensed',Arial;display:none;align-items:center;justify-content:center;cursor:pointer;user-select:none;touch-action:manipulation}
#a11yBtns .ab.on{display:flex}#a11yBtns .ab.lit{background:#9dff57;color:#111}
#a11yScr .panel{width:640px;max-height:1060px;padding:10px 18px}
#a11yNote{font:22px 'Roboto Condensed',Arial;color:#dbe6cf;margin:-4px 0 8px;text-align:center;max-width:620px;min-height:28px}
#a11yMenu .mi{font-size:34px;padding:6px 18px;text-align:left;display:flex;justify-content:space-between;gap:16px}
#a11yMenu .mi .kk{font-family:Arial;font-weight:bold;font-size:25px;letter-spacing:0;color:#151a12;background:#e9efe0;border-radius:6px;padding:1px 9px;box-shadow:0 2px 0 #7f8a74;align-self:center;white-space:nowrap}
#a11yMenu .mi{flex-wrap:wrap}#a11yMenu .mi .sub{flex-basis:100%;text-align:left}#a11yMenu .mi.plain .sub{text-align:center}
#a11yMenu .mi .kk{max-width:62%;white-space:normal;text-align:center}
#a11yMenu .mi.plain{justify-content:center;text-align:center}
body.ts1 .mi .sub{font-size:28px}body.ts2 .mi .sub{font-size:31px}
body.ts1 .panel p,body.ts1 .panel li{font-size:29px}body.ts2 .panel p,body.ts2 .panel li{font-size:33px}
body.ts1 .panel table,body.ts1 .sn-tbl{font-size:25px}body.ts2 .panel table,body.ts2 .sn-tbl{font-size:28px}
body.ts1 .card .d{font-size:24px}body.ts2 .card .d{font-size:27px}body.ts1 .card .n{font-size:33px}body.ts2 .card .n{font-size:36px}
body.ts1 .pchint,body.ts1 .pcsit,body.ts1 .hint,body.ts1 #keysNote,body.ts1 #benchNote,body.ts1 #a11yNote,body.ts1 .sn-line,body.ts1 .sn-verdict,body.ts1 .sn-bio,body.ts1 .sn-scores,body.ts1 .stats,body.ts1 .sub2{font-size:26px}
body.ts2 .pchint,body.ts2 .pcsit,body.ts2 .hint,body.ts2 #keysNote,body.ts2 #benchNote,body.ts2 #a11yNote,body.ts2 .sn-line,body.ts2 .sn-verdict,body.ts2 .sn-bio,body.ts2 .sn-scores,body.ts2 .stats,body.ts2 .sub2{font-size:30px}
body.ts1 #a11yMenu .mi{font-size:38px}body.ts2 #a11yMenu .mi{font-size:42px}body.ts1 #a11yMenu .mi .kk{font-size:28px}body.ts2 #a11yMenu .mi .kk{font-size:31px}body.ts1 #keysMenu .mi{font-size:28px}body.ts2 #keysMenu .mi{font-size:30px}
body.ts1 #a11yUi .cap{font-size:28px}body.ts2 #a11yUi .cap{font-size:33px}body.ts1 #a11yTip{font-size:23px;max-width:470px}body.ts2 #a11yTip{font-size:27px;max-width:540px}
body.easy #wrap,body.easy #wrap *:not(.logo),body.easy #a11yUi *{font-family:'Roboto Condensed',Arial,sans-serif!important;letter-spacing:0!important}
body.easy #wrap .mi,body.easy #wrap .big,body.easy #wrap .logo,body.easy #wrap .pchead,body.easy #wrap h1,body.easy #wrap h2{font-weight:700!important}
body.nogore #slime{display:none}
body.calm *{animation:none!important}
`;(document.head||document.body).appendChild(css);
const ui=document.createElement('div');ui.id='a11yUi';
ui.innerHTML=`<div id="a11yGlowL" class="a11yGlow"></div><div id="a11yGlowR" class="a11yGlow"></div><div id="a11yCaps"></div><div id="a11yRing"></div>
<div id="a11yTip"><div class="tar up"></div><div class="tt"></div><div class="tn"><span class="tb" id="a11yPrev">‹</span><span class="tc"></span><span class="tb" id="a11yNext">›</span><span class="tb x" id="a11yX">✕</span></div></div>
<div id="a11yBtns"><div class="ab" id="a11yHelp" title="Tool tips for this screen (?)">?</div><div class="ab" id="a11yMag" title="Magnifier (Z)"><svg width="30" height="30" viewBox="0 0 30 30"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M18.5 18.5L27 27" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg></div></div>`;
document.body.appendChild(ui);
const el=id=>document.getElementById(id);
// colour-blind filters: daltonize (Machado 2009 simulation, Fidaner error shift) in linear RGB
const SIM={pro:[[0.152286,1.052583,-0.204868],[0.114503,0.786281,0.099216],[-0.003882,-0.048116,1.051998]],
  deu:[[0.367322,0.860646,-0.227968],[0.280085,0.672501,0.047413],[-0.01182,0.04294,0.968881]],
  tri:[[1.255528,-0.076749,-0.178779],[-0.078411,0.930809,0.147602],[0.004733,0.691367,0.3039]]};
function dalton(S,tri){const Sh=tri?[[1,0,0.7],[0,1,0.7],[0,0,0]]:[[0,0,0],[0.7,1,0],[0.7,0,1]],M=[[0,0,0],[0,0,0],[0,0,0]];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){let e=0;for(let k=0;k<3;k++)e+=Sh[i][k]*((k===j?1:0)-S[k][j]);M[i][j]=(i===j?1:0)+e;}
  return M.map(r=>r.map(v=>+v.toFixed(4)).join(' ')+' 0 0').join(' ')+' 0 0 0 1 0';}
const svg=document.createElementNS&&document.createElementNS('http://www.w3.org/2000/svg','svg');
if(svg&&svg.setAttribute){svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');svg.style.position='absolute';
  svg.innerHTML=['pro','deu','tri'].map(k=>`<filter id="a11y_${k}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${dalton(SIM[k],k==='tri')}"/></filter>`).join('');
  document.body.appendChild(svg);}

// ---------- applying the look settings
function fitUi(){ui.style.transform=`translate(-50%,-50%) scale(${FK})`;}
const CB={off:'',red:'url(#a11y_pro)',green:'url(#a11y_deu)',blue:'url(#a11y_tri)',contrast:'contrast(1.35) saturate(1.4) brightness(1.06)'};
function applyLook(){const b=document.body.classList;b.toggle('ts1',settings.tsize===1);b.toggle('ts2',settings.tsize===2);b.toggle('easy',!!settings.easy);
  b.toggle('calm',!!settings.calm);b.toggle('nogore',goreMode()==='off');wrap.style.filter=CB[settings.cblind]||'';if(typeof fitLine==='function'&&G)try{refreshMenus();}catch(e){}}
// easy-read font on the canvas too: the comic fonts become a plain bold one
try{const P=window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype,fd=P&&Object.getOwnPropertyDescriptor(P,'font');
  if(fd&&fd.set)Object.defineProperty(P,'font',{configurable:true,get(){return fd.get.call(this);},set(v){
    if(settings.easy&&typeof v==='string'&&/Creepster|Bangers|Gochi/.test(v)){v=v.replace(/(['"]?)(Creepster|Bangers|Gochi Hand)\1/g,"'Roboto Condensed'");if(!/bold|[5-9]00/.test(v))v='bold '+v;}
    fd.set.call(this,v);}});}catch(e){}
function audio(){if(!AC)return;try{if(master)master.gain.value=settings.volF/100;if(musicBus)musicBus.gain.value=settings.volM/100;if(voiceBus)voiceBus.gain.value=settings.volV/100;}catch(e){}
  try{const d=AC.destination;if(settings.mono){d.channelCount=1;}else if(d.maxChannelCount>=2)d.channelCount=2;}catch(e){}}

// ---------- magnifier: zooms the whole frame around a focus point that follows the pointer, the highlighted button or the open tip
const mag={z:1,fx:W/2,fy:H/2,tx:W/2,ty:H/2,on:true,ptrT:-9,applied:''};
function magLevel(){return settings.mag&&mag.on?settings.mag:1;}
function wrapZoomWanted(){return magLevel()>1&&!(G&&FIELD.includes(mode))&&mode!=='claw';}
function camZoom(){return magLevel()>1&&G&&FIELD.includes(mode)?Math.min(2,magLevel()):1;}
function applyZoom(){const z=mag.z;let tr='',cl='';
  if(z>1.001){const k=FK,tx=k*(1-z)*(mag.fx-W/2),ty=k*(1-z)*(mag.fy-H/2),f=1-1/z;
    tr=`translate(-50%,-50%) translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${(k*z).toFixed(4)})`;
    cl=`inset(${(mag.fy*f).toFixed(1)}px ${((W-mag.fx)*f).toFixed(1)}px ${((H-mag.fy)*f).toFixed(1)}px ${(mag.fx*f).toFixed(1)}px)`;}
  const key=tr+cl;if(key===mag.applied)return;mag.applied=key;
  if(tr){wrap.style.transform=tr;wrap.style.clipPath=cl;}else{wrap.style.transform=`translate(-50%,-50%) scale(${FK})`;wrap.style.clipPath='';}}
function toLocal(cx,cy){return {x:(cx-innerWidth/2)/FK+W/2,y:(cy-innerHeight/2)/FK+H/2};}   // a screen point in the (unzoomed) frame
function gameToLocal(x,y){return {x:mag.fx+mag.z*(x-mag.fx),y:mag.fy+mag.z*(y-mag.fy)};}
function elCenterGame(e){if(!e||!e.getBoundingClientRect)return null;const r=e.getBoundingClientRect();if(!r.width&&!r.height)return null;return toGame(r.left+r.width/2,r.top+r.height/2);}
function magFocus(){   // where the magnifier should look
  if(TT.open){const r=tipRect();if(r)return {x:r.x+r.w/2,y:r.y+r.h/2};}
  if(now()-mag.ptrT<2.5)return null;   // the pointer leads (set in pointermove)
  let e=null;try{const o=document.querySelector('.overlay.show');if(o)e=o.querySelector('.mi.on')||o.querySelector('.card.on');}catch(x){}
  if(e)return elCenterGame(e);
  if(mode==='yard'&&typeof YD!=='undefined'&&YD.graves&&YD.sel>=0&&YD.view===0){const g=YD.graves[YD.sel];if(g)return {x:g.x,y:g.y-60};}
  return null;}
function magFrame(dt){const want=wrapZoomWanted()?magLevel():1;mag.z+=(want-mag.z)*Math.min(1,dt*8);if(Math.abs(want-mag.z)<0.002)mag.z=want;
  const f=magFocus();if(f){mag.tx=clampN(f.x,0,W);mag.ty=clampN(f.y,0,H);}
  const k=Math.min(1,dt*7);mag.fx+=(mag.tx-mag.fx)*k;mag.fy+=(mag.ty-mag.fy)*k;applyZoom();}
addEventListener('pointermove',e=>{if(!settings.mag)return;const q=toLocal(e.clientX,e.clientY);mag.tx=clampN(q.x,0,W);mag.ty=clampN(q.y,0,H);mag.ptrT=now();},{passive:true});
addEventListener('pointerdown',e=>{if(!settings.mag||e.pointerType==='mouse')return;const q=toLocal(e.clientX,e.clientY);mag.tx=clampN(q.x,0,W);mag.ty=clampN(q.y,0,H);mag.ptrT=now();},{passive:true,capture:true});
function magToggle(){if(!settings.mag){settings.mag=2;mag.on=true;save();}else mag.on=!mag.on;sfx.blip&&sfx.blip();
  cap('ui',mag.on?`Magnifier on (${settings.mag}×)`:'Magnifier off');}
function magStep(d){const L=[1.5,2,3];if(!settings.mag||!mag.on){if(d>0){settings.mag=settings.mag||1.5;mag.on=true;save();}return;}
  const i=L.indexOf(settings.mag)+d;if(i<0){mag.on=false;}else{settings.mag=L[Math.min(L.length-1,i)];save();}cap('ui',mag.on?`Magnifier ${settings.mag}×`:'Magnifier off');}

// ---------- captions: voices, sounds and music as words under the scoreboard; sound lights at the edge a sound comes from
const CAP={last:{},list:[]};
const rm=e=>{try{if(e.remove)e.remove();else if(e.parentNode)e.parentNode.removeChild(e);}catch(x){}};
const CROWD={yeah:'cheer',boo:'boo',aww:'groan "Awww"',ooh:'gasp "Ooooh!"',eww:'yell "Ewww!"',gogo:'chant "Go! Go! Go!"',chant_brains:'chant "Brains! Brains!"',
  chant_def:'chant "Defense!"',laughc:'laugh',cheer_td:'roar',cheer_small:'cheer',applause:'clap'};
const SOUNDS={hit:'Thud',splat:'Splat',burst:'Boom',bone:'Crack',groan:'Zombie groans',grunt:'Grunt',snarl:'Snarl',chomp:'Chomp',chew:'Chewing',swallow:'Gulp',
  brains:'Zombie moans "Braaains!"',laugh:'Evil laugh',ghost:'Ghost wails',anthem:'♪ Team anthem ♪',finale:'♪ Fanfare ♪',
  // the Graveyard's own sounds
  y_crack:'Thunder cracks',y_rumble:'Thunder rumbles',y_moan:'Ghost moans',y_boo:'Ghost says "Boo!"',y_owl:'Owl hoots',y_ruffle:'Feathers ruffle',y_crow:'Crows caw',
  y_meow:'Cat meows',y_hiss:'Cat hisses',y_howl:'Wolf howls',y_bats:'Bats flutter',y_creak:'Creak',y_knock:'Knock knock',y_leaves:'Leaves rustle',y_clink:'Clink',
  y_clang:'Clang',y_squeak:'Squeak',y_fire:'Fire crackles',y_bell:'Bell tolls',y_bonk:'Bonk',y_organ:'♪ Spooky organ ♪',y_xylo:'Bones play a tune',y_rattle:'Bones rattle',
  y_chatter:'Teeth chatter',y_burp:'Burp',y_dirt:'Dirt shifts',y_whoosh:'Whoosh',y_gust:'Wind gusts',y_twinkle:'Twinkle',y_shimmer:'Shimmer',y_growl:'Growl',
  y_quake:'The ground shakes',y_crumble:'Dirt crumbles',y_scrape:'Scraping',y_slab:'Stone slab grinds',y_lid:'Coffin lid creaks open',y_pop:'Pop',y_swirl:'Magic swirls',
  y_swarm:'Bats swarm',y_dress:'Rustle of cloth',y_breeze:'A breeze blows',y_boing:'Boing!',y_toy:'Squeak',y_zgroan:'Zombie groans'};
function capOn(kind){const c=settings.caps;return kind==='say'?c==='say'||c==='all':kind==='ui'?true:c==='all';}
function cap(kind,text,side,who){if(!text)return;const lights=settings.lights&&(kind==='snd')&&side;if(lights)glow(side);
  if(!capOn(kind)||(kind==='ui'&&settings.caps==='off'&&!settings.mag))return;
  const t=now(),key=kind+'|'+text;if(CAP.last[key]&&t-CAP.last[key]<1.5)return;CAP.last[key]=t;
  const d=document.createElement('div');d.className='cap '+(kind==='say'&&who==='color'?'say vamp':kind);
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  if(kind==='say')d.innerHTML=`<b>${who==='color'?'Vampire':'Announcer'}:</b> ${esc(text)}`;
  else if(kind==='mus')d.textContent='♪ '+text.replace(/^♪\s*|\s*♪$/g,'')+' ♪';
  else d.textContent=kind==='snd'?(side==='L'?'◀ ':'')+'['+text+']'+(side==='R'?' ▶':''):text;
  const words=String(text).split(/\s+/).length,life=kind==='say'?clampN(1.4+words*0.32,2.6,7):kind==='mus'?3:2.2;
  el('a11yCaps').appendChild(d);CAP.list.push({d,end:t+life});while(CAP.list.length>3){const o=CAP.list.shift();rm(o.d);}}
function capFrame(){const t=now();for(const c of CAP.list.slice()){if(t>c.end-0.4)c.d.style.opacity='0';if(t>c.end){rm(c.d);CAP.list.splice(CAP.list.indexOf(c),1);}}
  const top=G&&!['title','settings','keys','howto','season','yard'].includes(mode)?128:(mode==='yard'?96:16);el('a11yCaps').style.top=top+'px';}
function glow(side){const g=el(side==='L'?'a11yGlowL':'a11yGlowR');g.style.transition='none';g.style.opacity='1';void g.offsetWidth;g.style.transition='opacity .6s';setTimeout(()=>{g.style.opacity='0';},120);}
function snd(group,fx,delay){if(settings.caps!=='all'&&!settings.lights)return;
  const pan=fx&&fx.pan!=null?fx.pan:0,side=pan<-0.3?'L':pan>0.3?'R':null;let text=null;
  if(CROWD[group]){const who=Math.abs(pan)>=0.7?(pan<0?'Your fans':'Their fans'):'Crowd';text=who+' '+(who==='Crowd'?CROWD[group].replace(/^(\w+)/,m=>m+(m.endsWith('h')?'es':'s')):CROWD[group]);}
  else text=SOUNDS[group]||null;if(!text)return;
  if(text[0]==='♪'){cap('mus',text);return;}
  if(delay>0.05)setTimeout(()=>cap('snd',text,side),delay*1000);else cap('snd',text,side);}
function say(text,voice){cap('say',text,null,voice==='color'?'color':'pbp');}

// ---------- tool tips
// a tool-tip timeout on the play screen: the play stops, the crowd keeps going, and the zombies shuffle about moaning for brains
const TO={on:false,ret:0,m:new Map(),moan:1,bub:[]};
const TT={open:false,list:[],i:0,key:null,pend:0,life:0,hover:false,all:false,avail:0,availT:0,fading:false};
const strip=h=>String(h||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
// which hints to show: whatever the player used last (a finger, or a keyboard and mouse); before that, the kind of screen
const DEV={last:null};
addEventListener('pointerdown',e=>{DEV.last=e.pointerType==='touch'||e.pointerType==='pen'?'touch':'kbm';},true);
addEventListener('keydown',e=>{if(!/^(Shift|Control|Alt|Meta)/.test(e.code))DEV.last='kbm';},true);
const touchDev=()=>DEV.last?DEV.last==='touch':(typeof touchOn!=='undefined'&&!!touchOn);
const D=(kbm,tch)=>()=>touchDev()?(typeof tch==='function'?tch():tch):(typeof kbm==='function'?kbm():kbm);   // a tip with a keyboard-and-mouse wording and a touch wording
const kn=id=>{try{return keyName(keyBinds()[id][0]);}catch(e){return {act:'Space',sprint:'Shift',skill:'R',switch:'Tab'}[id]||id;}};
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36);};
// menu buttons, matched by their words (label + small text)
const MENU_TIPS=[
  [/^Quick Game/,'Play one game right now. Nothing carries over.'],
  [/^Season\b/,'Coach your team through a whole season. Win games, earn Bones, build your team.'],
  [/^Continue\b(?! later)/,'Pick up where you left off.'],
  [/^How to Play/,'The rules and the controls.'],
  [/^Settings/,'Sound, controls, tool tips, text size, colors and more.'],
  [/^Game match length/,'How long a game lasts, how tough it is, splatter and replays.'],
  [/^Controls simple or pro/,'Simple or Pro controls, dive aim, your keys, a slower game and a longer play clock.'],
  [/^Sound music, announcer/,'Music, the announcer and how loud everything is.'],
  [/^Screen text size/,'Bigger text, easier colors, a magnifier and a calmer screen.'],
  [/^Help & Captions/,'Tool tips, coaching tips, and captions for what you hear.'],
  [/^Exit Game/,'Close the game.'],
  [/^\W*Language\b/,'Pick the language for menus and help. Auto follows your device. The announcer and the songs stay in English.'],
  [/^Match\b/,'How long a game lasts. Quick is 2 halves, Classic is 4 quarters.'],
  [/^Difficulty/,'How tough the other team plays.'],
  [/^Controls (Simple|Pro)/,'Simple: one button throws to the open player. Pro: you pick each receiver and get a SWITCH button.'],
  [/^Dive aim/,'Auto-aim: dive with the ball carrier in front of you and your zombie goes right at him (a red ring shows who). Manual: the dive goes the way you point.'],
  [/^Auto switch/,'On: on defense you become the zombie best placed to stop the runner. Off: you switch yourself.'],
  [/^Coaching tips/,'Hints on the field during your first plays.'],
  [/^Tool tips/,'These pop-up boxes. Turn them off once you know your way around.'],
  [/^Splatter/,POKI?'Slime shows green goo when zombies get hit. Off shows none.':'Gory shows red blood, Slime shows green goo, Off shows none.'],
  [/^Keyboard Keys/,D('Change which key does what.','Change which key does what, if you play with a keyboard.')],
  [/^Sound (On|Off)$/,'All game sound on or off.'],
  [/^Announcer/,'The spooky voice that calls the game.'],
  [/^Music (?!volume)/,'Pick a song, or turn the music off.'],
  [/^Halftime subtitles/,'Show the words of the halftime songs.'],
  [/^Claw Cam/,'Slow-motion replays of the nastiest hits.'],
  [/^Text size/,'Makes the words on menus and screens bigger.'],
  [/^Easy-read font/,'Swaps the spooky letters for plain, bold ones that are easier to read.'],
  [/^Color help/,'Changes the colors so they are easier to tell apart if you are color-blind. High contrast makes everything bolder.'],
  [/^Magnifier/,D('Zooms in where your mouse is. During a play it brings the camera closer. Press Z (or click the magnifier button) to turn it on and off, and + or - to zoom more or less.','Zooms in where your finger is. During a play it brings the camera closer. Tap the magnifier button to turn it on and off.')],
  [/^Captions/,'Shows the announcer\'s words, and if you like the sounds and music too, written under the scoreboard.'],
  [/^Sound lights/,'Lights up the left or right edge of the screen when a sound comes from that side.'],
  [/^Mono sound/,'Plays everything in both ears. Good for one earbud or hearing in one ear.'],
  [/^Music volume/,'How loud the music is.'],
  [/^Voice volume/,'How loud the announcer is.'],
  [/^Effects volume/,'How loud hits, crowds and other sounds are.'],
  [/^Game speed/,'Slows down the action on the field so you have more time to react.'],
  [/^Play clock/,'How long you get to pick a play. Off means take all the time you need.'],
  [/^Skip shows/,D('Hold: hold the mouse on the skip box, or hold Space, to skip a show. Tap: one click or one press of Space skips it.','Hold: hold your finger on the skip box to skip a show. Tap: one tap skips it.')],
  [/^Calm screen/,'No screen shaking and no bright flashes.'],
  [/^Reset this page/,'Puts everything on this page back to how it started.'],
  [/^Reset Season Career|^Bury this career/,'Start your Season career over. Pick it twice to be sure.'],
  [/^Resume/,'Back to the game.'],
  [/^The Coffin Corner/,'Swap tired or broken zombies with ones from the bench.'],
  [/^Save & Quit/,'Save this game and leave. Pick Continue on the title screen to come back.'],
  [/^New Game/,'Start this game over from the kickoff.'],
  [/^Quit without Saving/,'Leave this game without saving it.'],
  [/^Play Again/,'Play another game.'],
  [/^(Main Menu|Back to Title)/,'Back to the title screen.'],
  [/^Run up|^Run down|^Run left|^Run right|^Dive|^Sprint$|^Skill$|^Switch player|^Throw to receiver/,D('Click an action, then press the key you want for it.','Tap an action, then press the key you want for it on your keyboard.')],
  [/^Key hints/,'Shows your keys next to your player during a play.'],
  [/^Reset to Default Keys/,'Puts every key back to how it started.'],
  [/^Start My Career/,'Start your own team and play a full season.'],
  [/^Play Week|^Play the /,'Play this week\'s game.'],
  [/^Roster & Training/,'Your zombies. Spend Bones to make them better.'],
  [/^The Graveyard/,'Dig up fresh zombies to join your team.'],
  [/^The Stitch Shop/,'Sew lost arms, legs and heads back on.'],
  [/^The Witch Doctor/,'Erase deaths that make your zombies weaker.'],
  [/^League Standings/,'Who is winning the league.'],
  [/^Last Week's Scores/,'How every game went last week.'],
  [/^The Mausoleum/,'Your hall of fame for retired and fallen zombies.'],
  [/^The Playbook/,'Buy trick plays with your Bones.'],
  [/^Auto-coach/,'Let the game spend your Bones for you after every game.'],
  [/^The Library|^The Scrapbook/,'Scrapbooks of your past seasons.'],
  [/^The Bracket/,'The playoff picture.'],
  [/^Time's up/,'This zombie is worn out. Decide what happens to it.'],
  [/^(QB|RB|WR|OL|DL|LB|CB|S|K|BENCH|Line)\s?\S/,'One of your zombies. Pick it to train it or move it.'],
  [/^(Speed|Hands|Bite|Grit|Arm)\b/,'Buy a skull to make this zombie better at this.'],
  [/^Stitch back on|^Sew everyone/,'Pay Bones to sew the missing parts back on.'],
  [/^Swap with|^Start at/,'Move this zombie to another spot.'],
  [/^Back\b|^Back to/,'Go back to the last screen.']];
// parts of a screen, found by CSS selector in the open overlay
const SEL_TIPS=[
  ['#rec','Your wins and losses so far.'],
  ['#keysNote',D('Pick an action, then press the new key for it. Esc cancels.','Pick an action, then press the new key for it on your keyboard.')],
  ['#cards .card',D('A play you can call. Click it, or press its number.','A play you can call. Tap it.')],
  ['#pcNav .pcarr',D('More plays. Click the arrows, or press the left and right arrow keys or Q and E.','More plays. Tap the arrows, or swipe the cards.')],
  ['#pcPunt','Head Punt: your QB heads the brain 35 yards downfield. Only when the brain has two bites.'],
  ['.pctimer',()=>settings.clock===0?'The play clock is off, so take your time.':'The play clock. Pick before it runs out, or the highlighted play is picked for you.'],
  ['#pcbar',D('Your keys for this play. They light up when you can use them.','Your buttons for this play. They light up when you can use them.')],
  ['.pcsit','What is happening and what you need on this play.'],
  ['.sn-head','The week, your record and your Bones (the money you spend).'],
  ['.sn-card','Your team and this week\'s opponent. Higher Team Power means a stronger team.'],
  ['.sn-tbl','The league table. Your team is the highlighted row.'],
  ['.sn-who','This zombie: its Power, its body type and where it plays.'],
  ['#benchNote','Pick a zombie on the field, then pick who comes in for it.'],
  ['.sb-shelf','Your scrapbooks. Pick one to flip through it.']];
// the touch buttons on the field (only when playing by touch)
const TOUCH_TIPS=[
  ['#btnAct','Your big button. It throws, dives or stiff-arms, whichever fits right now.'],
  ['#btnBurst','A short burst of speed. You get one each play.'],
  ['#btnSkill','Your zombie\'s special skill.'],
  ['#btnSwitch','Take over another zombie.'],
  ['#thr1','Throw to this receiver. Each letter matches a receiver on the field.']];
// parts drawn on the canvas (game coordinates), per screen
function canvasTips(key){const L=[];
  if(key==='playcall'&&G){const bw=(W-24)/2;
    L.push({r:{x:8,y:8,w:bw,h:56},t:'Your team and score. The yellow box shows who has the brain.'});
    L.push({r:{x:16+bw,y:8,w:bw,h:56},t:'The other team and their score.'});
    L.push({r:{x:120,y:66,w:480,h:28},t:'Time left, and where the ball is on the field.'});
    L.push({r:{x:90,y:88,w:540,h:30},t:'The brain. Gain the yards shown or the defense takes a bite. Three bites and they eat it.'});
    try{const bx=G.los+dir(G.poss)*biteYds(),y=SY(bx);if(bx>10&&bx<110&&y>HUD+20&&y<H-40)L.push({r:{x:SW,y:y-14,w:W-2*SW,h:28},t:'The green bite line. Reach it this play to keep the brain safe.'});}catch(e){}}
  if(key==='field'&&G){const bw=(W-24)/2,me=G.ctrl,B=G.ball,car=B&&B.state==='held'?B.carrier:null;
    L.push({r:{x:8,y:8,w:bw,h:56},t:'Your team and score. The yellow box shows who has the brain.'});
    L.push({r:{x:16+bw,y:8,w:bw,h:56},t:'The other team and their score.'});
    L.push({r:{x:120,y:66,w:480,h:28},t:'Time left, and where the ball is on the field.'});
    L.push({r:{x:90,y:88,w:540,h:30},t:'The brain. Gain the yards shown or the defense takes a bite. Three bites and they eat it.'});
    if(me&&!me.out)L.push({r:()=>pRect(me),t:D(()=>'The yellow ring is you. Move with '+(typeof moveKeysLabel==='function'?moveKeysLabel():'WASD')+' or the arrow keys, or hold the mouse where you want to go.','The yellow ring is you. Drag the stick to move.')});
    if(me&&!me.out&&!touchDev())L.push({r:()=>pRect(me),t:()=>kn('act')+' throws, dives or stiff-arms. '+kn('sprint')+' sprints, '+kn('skill')+' uses your skill, '+kn('switch')+' switches players.'});
    if(car&&car!==me&&!car.out)L.push({r:()=>pRect(car),t:car.team===0?'Your zombie with the brain. Get it past the other team.':'They have the brain. Tackle this zombie!'});
    try{const bx=G.los+dir(G.poss)*biteYds(),y=SY(bx);if(bx>10&&bx<110&&y>HUD+20&&y<H-40)L.push({r:{x:SW,y:y-14,w:W-2*SW,h:28},t:'The green bite line. Reach it this play to keep the brain safe.'});}catch(e){}
    if(me){let op=null,d=1e9;for(const q of G.teams[1-(me.team||0)]||[])if(!q.out&&q!==car){const dd=Math.hypot(q.x-me.x,q.y-me.y);if(dd<d){d=dd;op=q;}}
      if(op)L.push({r:()=>pRect(op),t:G.poss===(me.team||0)?'The other team. They try to tackle whoever has the brain.':'The other team. Stop the one carrying the brain.'});}}
  if(key==='show'){try{const r=holdRect();L.push({r,t:D(()=>settings.tapSkip?'Click here (or press Space) to skip this show.':'Hold the mouse here (or hold Space) to skip this show.',()=>settings.tapSkip?'Tap here to skip this show.':'Hold your finger here to skip this show.')});}catch(e){}}
  if(key==='yard0'&&typeof Y_BACK!=='undefined'){L.push({r:Y_BACK,t:'Back to the Season menu.'});
    try{const g=YD.graves.find(g=>g.state==='buried');if(g){const s=g.s;L.push({r:{x:g.x-80*s,y:g.y-215*s,w:160*s,h:215*s},t:D('A fresh grave. Point at the headstone to see the zombie and its price.','A fresh grave. Tap the headstone to see the zombie and its price.')});
      const fy=typeof yFoot==='function'?yFoot(g):g.y+30*s;L.push({r:{x:g.x-92*s,y:fy-34*s,w:184*s,h:68*s},t:D('Double-click the dirt to dig the zombie up and sign it.','Double-tap the dirt to dig the zombie up and sign it.')});}}catch(e){}
    if(typeof Y_SIDE!=='undefined')L.push({r:{x:20,y:1180,w:680,h:80},t:D('Click the spooky things around the graveyard. Some of them do something!','Tap the spooky things around the graveyard. Some of them do something!')});
    if(typeof Y_SIDE!=='undefined')L.push({r:Y_SIDE,t:'The signpost walks you to the Parlor, where you can sell zombies for Bones.'});}
  if(key==='yard1'&&typeof A_SIDE!=='undefined'){L.push({r:A_SIDE,t:'Back to the graves.'});
    try{L.push({r:{x:20,y:A_LINE_Y-150,w:W-40,h:170},t:'Your zombies wait in line. Pick one first.'});
      const S=A_ST[0],w=S.w*S.k,h=S.h*S.k;L.push({r:{x:S.x-w/2,y:S.y-h,w,h:h+30*S.k},t:'A station. Pick a zombie, then a station, and Madame Morgue pays you Bones for it.'});}catch(e){}}
  return L;}
function pRect(p){const sz=SS*2.75,o=TO.m.get(p),x=SX(p.y)+(o?o.dx:0),y=SY(p.x)+(o?o.dy:0);return {x:x-sz*0.45,y:y-sz*1.1,w:sz*0.9,h:sz*1.2};}
function scrKey(){try{
  switch(mode){case 'title':case 'pause':case 'over':case 'keys':case 'howto':case 'bench':return mode;
    case 'settings':return A.sub?'set-'+A.cat:'settings';
    case 'playcall':return 'playcall';
    case 'presnap':case 'live':case 'dead':return 'field';
    case 'season':return 'season';
    case 'yard':return 'yard'+(YD.view||0)+(YD.pan===YD.view?'':'~');
    case 'half':case 'ceremony':case 'finale':case 'entrance':case 'claw':return 'show';}}catch(e){}return null;}
function visible(e){if(!e||!e.getBoundingClientRect)return false;const r=e.getBoundingClientRect();return r.width>2&&r.height>2&&r.bottom>0&&r.top<innerHeight&&e.offsetParent!==null;}
function gather(key){const out=[],seenT=new Set(),add=(t,tgt,y)=>{if(!t||seenT.has(t))return;seenT.add(t);out.push({t,tgt,y});};
  for(const c of canvasTips(key))add(c.t,{r:c.r},c.r.y);
  let ov=null;try{ov=document.querySelector('.overlay.show');}catch(e){}
  if(ov&&key!=='show'&&!/^yard/.test(key)){
    if(key==='howto'){const h=ov.querySelector('.panel h1');if(h)add(D('Scroll down to read it all. Click the X at the top right, or press Esc, to close it any time.','Swipe up to read it all. Tap the X at the top right to close it any time.'),{sel:'.panel h1',ov},0);}
    for(const [s,t] of SEL_TIPS){const e=ov.querySelector(s);if(visible(e)){const g=elCenterGame(e);add(t,{sel:s,ov},g?g.y:0);}}
    for(const m of ov.querySelectorAll('.menu'))for(const b of m.querySelectorAll('.mi')){if(b.classList.contains('dis')&&b.classList.contains('hdr'))continue;
      const txt=window.I18N?I18N.en(b):strip(b.innerHTML);const hit=MENU_TIPS.find(([re])=>re.test(txt));if(hit&&visible(b)){const g=elCenterGame(b);add(hit[1],{menu:m.id,idx:b.dataset.idx,ov},g?g.y:0);}}}
  if((key==='playcall'||key==='field')&&visible($('menuBtn')))add('Pause the game.',{sel:'#menuBtn',ov:wrap},70);
  if(key==='field'&&touchDev())for(const [s,t] of TOUCH_TIPS){const e=document.querySelector(s);if(visible(e)&&!e.classList.contains('hide')){const g=elCenterGame(e);add(t,{sel:s,ov:document},g?g.y:H);}}
  if(key==='field')add(D('Press ? (or click the ? button) during a play to call a timeout and see these tips again.','Tap the ? button during a play to call a timeout and see these tips again.'),{sel:'#a11yHelp',ov:document,ui:true},9999);
  if(key==='field'){const rank=x=>x.tgt.ui?9:typeof x.tgt.r==='function'?0:x.tgt.sel?8:/bite line/.test(x.t)?1:2+x.y/H;out.sort((a,b)=>rank(a)-rank(b));}   // on the field: you first, the ? button last
  else out.sort((a,b)=>a.y-b.y);return out;}
function tgtEl(g){if(!g)return null;if(g.menu){const m=document.getElementById(g.menu);return m&&m.querySelector(`[data-idx="${g.idx}"]`);}if(g.sel)return (g.ov||document).querySelector(g.sel);return null;}
function tipRect(){const it=TT.list[TT.i];if(!it)return null;const g=it.tgt;if(g.r)return typeof g.r==='function'?g.r():g.r;const e=tgtEl(g);if(!e||!(g.ui?e.offsetWidth>0:visible(e)))return null;
  const r=e.getBoundingClientRect(),a=toGame(r.left,r.top),b=toGame(r.right,r.bottom);return {x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y};}
// where things sit in the tip layer (the frame's own 720 x 1280 units, after any zoom)
function uiRect(e){const L=el('a11yUi').getBoundingClientRect(),k=L.width/W||1,r=e.getBoundingClientRect();return {x:(r.left-L.left)/k,y:(r.top-L.top)/k,w:r.width/k,h:r.height/k};}
const inter=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
const OBST_SOFT='.overlay.show > *:not(.menu):not(.panel),.overlay.show .panel > *:not(.menu),.overlay.show p,#a11yUi .cap';
const OBST='.overlay.show .mi,.overlay.show button,.overlay.show .card,.overlay.show .pk,.overlay.show .big,.overlay.show .logo,.overlay.show h1,.overlay.show h2,.overlay.show input,.overlay.show select,#menuBtn,#a11yBtns .ab.on,#touch .tbtn,#joyBase,#pcBar';
// everything a tip must not sit on: the other parts of this screen that have a tip, plus every button and menu choice
function coachR(){const c=window.COACH_R;if(!c||performance.now()-c.t>250)return null;const a=gameToLocal(c.x,c.y),b=gameToLocal(c.x+c.w,c.y+c.h);return {x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y};}
function obstacles(){const out=[];
  try{for(const c of canvasTips(TT.key||'')){const r=typeof c.r==='function'?c.r():c.r;if(!r)continue;const a=gameToLocal(r.x,r.y),b=gameToLocal(r.x+r.w,r.y+r.h);out.push({x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y});}}catch(e){}
  for(const o of out)o.k=3;
  // buttons and menu choices matter most; titles, notes and hints a little less, but a tip still keeps off them when it can
  const take=(sel,k)=>{try{for(const e of document.querySelectorAll(sel)){if(!e.getBoundingClientRect||e.closest('#a11yTip'))continue;const r=uiRect(e);
    if(r.w>2&&r.h>2&&r.w*r.h<W*H*0.35&&r.x<W&&r.y<H&&r.x+r.w>0&&r.y+r.h>0){r.k=k;out.push(r);}}}catch(e){}};
  take(OBST,3);take(OBST_SOFT,1);const cr=coachR();if(cr){cr.k=2;out.push(cr);}
  return out;}
// the clear spot nearest the thing it explains: next to it if that's free, otherwise anywhere on screen with the least overlap
function spot(R,bw,bh,obs){const g=12,cx=R.x+R.w/2,cy=R.y+R.h/2,C=[];
  const add=(x,y)=>C.push({x:clampN(x,6,W-bw-6),y:clampN(y,6,H-bh-6)});
  for(const f of [0,-0.4,0.4,-0.8,0.8]){add(cx-bw/2+f*bw,R.y+R.h+g);add(cx-bw/2+f*bw,R.y-g-bh);}
  for(const f of [0,-0.4,0.4]){add(R.x+R.w+g,cy-bh/2+f*bh);add(R.x-g-bw,cy-bh/2+f*bh);}
  const sx=Math.max(30,(W-bw-12)/6);for(let y=6;y<=H-bh-6;y+=32)for(let x=6;x<=W-bw-6+1;x+=sx)add(x,y);
  const own=obs.filter(o=>inter(o,R)<0.5*o.w*o.h);   // the target itself is not an obstacle (it is checked on its own below)
  let best=null;for(const c of C){const b={x:c.x,y:c.y,w:bw,h:bh};let ov=inter(b,R)*6;for(const o of own)ov+=inter(b,o)*(o.k||3);
    const s=ov*60+Math.hypot(c.x+bw/2-cx,c.y+bh/2-cy);if(!best||s<best.s)best={x:c.x,y:c.y,s};}
  return best;}
function tipOpen(list,i,all){if(!list.length)return;TT.list=list;TT.i=i||0;TT.all=!!all;TT.open=true;TT.fading=false;tipShow();}
function toStart(list){if(!G||!list.length)return;TO.on=true;TO.ret=0;TO.moan=rand(0.8,1.4);
  try{sfx.whistle&&sfx.whistle('timeout');}catch(e){}tipOpen(list,0,true);}
function toEnd(){if(!TO.on)return;TO.on=false;TO.ret=0.7;}   // they shuffle back to their spots, then the play goes on
// can this zombie wander about during the timeout?
function mills(p){if(!G||p.out||p.brawling||p.feed||p.dance>0||p.stun>0||p.tumble>0||p.dead>0||p===G.ctrl)return false;const B=G.ball;return !(B&&B.state==='held'&&B.carrier===p);}
function toFrame(dt){if(!TO.on&&TO.ret<=0)return;
  if(!G||!['presnap','live','dead'].includes(mode)){TO.on=false;TO.ret=0;toClear();return;}
  const sp=SS*0.55,R=SS*1.8;
  for(const p of [...G.teams[0],...G.teams[1]]){let o=TO.m.get(p);
    if(!o){if(!TO.on||!mills(p))continue;o={dx:0,dy:0,tx:0,ty:0,ph:Math.random()*9,flip:Math.random()<0.5,wait:rand(0,0.8),sp:rand(0.6,1.1)};TO.m.set(p,o);}
    let gx=o.tx,gy=o.ty;if(!TO.on){gx=0;gy=0;}
    if(TO.on&&o.wait>0){o.wait-=dt;continue;}
    const ddx=gx-o.dx,ddy=gy-o.dy,d=Math.hypot(ddx,ddy),v=TO.on?sp*o.sp:Math.max(sp*2,d/Math.max(0.05,TO.ret));
    if(d<2){if(TO.on){const a=Math.random()*6.283,r=R*Math.sqrt(Math.random());o.tx=Math.cos(a)*r;o.ty=Math.sin(a)*r*0.7;o.wait=rand(0.3,1.6);}else{o.dx=0;o.dy=0;}continue;}
    const k=Math.min(1,v*dt/d);o.dx+=ddx*k;o.dy+=ddy*k;o.ph+=dt*4.2*o.sp;if(Math.abs(ddx)>1)o.flip=ddx<0;}
  if(TO.on){TO.moan-=dt;if(TO.moan<=0){TO.moan=rand(1.1,2.4);const c=[...TO.m.keys()].filter(p=>mills(p)&&!p.bubble);
      if(c.length){const z=c[Math.floor(Math.random()*c.length)],b={t:1.7,text:['brains...','braaains...','mmrrrgh...','brrains?','*moan*','hnnnggh...'][Math.floor(Math.random()*6)]};z.bubble=b;TO.bub.push({p:z,b});
        try{playS('groan',0.14,rand(0.62,0.85));}catch(e){}}}}
  for(const q of TO.bub)q.b.t-=dt;TO.bub=TO.bub.filter(q=>{if(q.b.t>0)return true;if(q.p.bubble===q.b)q.p.bubble=null;return false;});
  if(!TO.on){TO.ret-=dt;if(TO.ret<=0){TO.ret=0;toClear();}}}
function toClear(){for(const q of TO.bub)if(q.p.bubble===q.b)q.p.bubble=null;TO.bub=[];TO.m.clear();}
// drawn offset and walk for one zombie (index.html's drawPlayer asks)
function mill(p){if(!TO.on&&TO.ret<=0)return null;const o=TO.m.get(p);return o?{dx:o.dx,dy:o.dy,ph:o.ph,flip:o.flip}:null;}
function tipShow(){const it=TT.list[TT.i];if(!it)return tipClose();const t=typeof it.t==='function'?it.t():it.t;
  const seen=settings.ttSeen,h=hash(t);if(!seen.includes(h)){seen.push(h);if(seen.length>400)seen.splice(0,seen.length-400);save();}
  const B=el('a11yTip');B.querySelector('.tt').textContent=t;B.querySelector('.tc').textContent=(TO.on?'Timeout'+(TT.list.length>1?' · ':''):'')+(TT.list.length>1?`${TT.i+1} of ${TT.list.length}`:'');
  el('a11yPrev').classList.toggle('off',TT.i===0);el('a11yNext').classList.toggle('off',TT.i>=TT.list.length-1);
  el('a11yPrev').style.display=el('a11yNext').style.display=TT.list.length>1?'':'none';
  B.style.display='block';B.style.opacity='0';B.style.visibility='hidden';TT.reveal=2;TT.life=clampN(4+t.split(/\s+/).length*0.35,8,14);if(TT.all)TT.life+=2;if(TO.on)TT.life+=3;TT.at=null;tipPlace(true);}
function tipClose(){TT.open=false;TT.list=[];toEnd();el('a11yTip').style.display='none';el('a11yRing').style.display='none';}
function tipStep(d){if(!TT.open)return;const j=TT.i+d;if(j<0||j>=TT.list.length){if(d>0)tipClose();return;}TT.i=j;sfx.blip&&sfx.blip();tipShow();}
function tipPlace(force){if(!TT.open)return;const r=tipRect();if(!r){tipClose();return;}
  const a=gameToLocal(r.x,r.y),b=gameToLocal(r.x+r.w,r.y+r.h),pad=5,R={x:a.x-pad,y:a.y-pad,w:b.x-a.x+pad*2,h:b.y-a.y+pad*2};
  const ring=el('a11yRing');Object.assign(ring.style,{display:'block',left:R.x+'px',top:R.y+'px',width:Math.max(10,R.w)+'px',height:Math.max(10,R.h)+'px'});
  const B=el('a11yTip'),bw=B.offsetWidth||320,bh=B.offsetHeight||90,t=now();
  // look for a clear spot when the tip changes, and a few times a second after (things on screen move); stay put unless the new spot is clearly better
  if(force||!TT.at||t-TT.placedT>0.35){TT.placedT=t;const obs=obstacles(),best=spot(R,bw,bh,obs);
    if(TT.at&&!force){const b0={x:TT.at.x,y:TT.at.y,w:bw,h:bh};let ov=inter(b0,R)*6;for(const o of obs)if(inter(o,R)<0.5*o.w*o.h)ov+=inter(b0,o)*(o.k||3);
      const s0=ov*60+Math.hypot(b0.x+bw/2-R.x-R.w/2,b0.y+bh/2-R.y-R.h/2);if(s0>best.s+40)TT.at=best;}
    else TT.at=best;}
  const x=TT.at.x,y=TT.at.y;B.style.left=x+'px';B.style.top=y+'px';
  // the little pointer: on whichever side faces the thing it explains
  const ar=B.querySelector('.tar'),cx=R.x+R.w/2,cy=R.y+R.h/2;ar.style.left=ar.style.top='';
  if(y>=R.y+R.h-2&&cx>x+16&&cx<x+bw-16){ar.className='tar up';ar.style.left=(cx-x-8)+'px';}
  else if(y+bh<=R.y+2&&cx>x+16&&cx<x+bw-16){ar.className='tar dn';ar.style.left=(cx-x-8)+'px';}
  else if(x>=R.x+R.w-2&&cy>y+12&&cy<y+bh-12){ar.className='tar lf';ar.style.top=(cy-y-8)+'px';}
  else if(x+bw<=R.x+2&&cy>y+12&&cy<y+bh-12){ar.className='tar rt';ar.style.top=(cy-y-8)+'px';}
  else ar.className='tar no';}
// a screen's tips open by themselves only the first time you see that screen. Closing them (X, Esc, a click, or letting them fade) never brings them back;
// only turning Tool tips back on in Settings > Help & Captions starts over. The ? button always shows them again.
function scrSeen(k){const S=settings.ttScr;if(S.includes(k))return true;
  if(settings.ttOld&&gather(k).some(x=>settings.ttSeen.includes(hash(typeof x.t==='function'?x.t():x.t)))){scrMark(k);return true;}return false;}
function scrMark(k){if(!settings.ttScr.includes(k)){settings.ttScr.push(k);save();}}
function ttRestart(){settings.ttSeen=[];settings.ttScr=[];delete settings.ttOld;TT.key=null;}
function tipsHere(){const k=scrKey();return k&&!/~$/.test(k)?gather(k):[];}
function helpPress(){if(TT.open){tipClose();return;}const L=tipsHere();if(!L.length)return;if(TT.key==='field'||scrKey()==='field'){if(!TO.ret)toStart(L);return;}tipOpen(L,0,true);sfx.select&&sfx.select();}
function tipFrame(dt){const k=scrKey();
  if(k!==TT.key){TT.key=k;tipClose();TT.pend=0.55;}
  if(!settings.tooltips){if(TT.open&&!TT.all)tipClose();}
  if(TT.pend>0){TT.pend-=dt;if(TT.pend<=0&&settings.tooltips&&k&&!/~$/.test(k)&&!TT.open&&!scrSeen(k)){const all=gather(k);if(all.length&&(k!=='field'||(mode==='presnap'&&!TO.ret))){scrMark(k);if(k!=='field')tipOpen(all,0,false);else toStart(all);}}}   // on the field, tips only come as a timeout before the snap
  if(TT.open){if(k==='field'&&!TO.on){tipClose();return;}
    if(!TT.hover)TT.life-=dt;const B=el('a11yTip');
    if(TT.life<=0){if(!TT.fading){TT.fading=true;B.style.opacity='0';}if(TT.life<-0.55)tipClose();}
    else if(TT.reveal>0){if(--TT.reveal===0){B.style.transition='none';tipPlace(true);void B.offsetWidth;B.style.transition='';B.style.visibility='';B.style.opacity='1';}}   // place it again once the screen has settled, then show it, so it never slides in over something
    else{if(TT.fading){TT.fading=false;B.style.opacity='1';}tipPlace();}}
  TT.availT-=dt;if(TT.availT<=0){TT.availT=0.5;TT.avail=settings.tooltips?tipsHere().length:0;}}
el('a11yTip').addEventListener('pointerenter',()=>{TT.hover=true;TT.life=Math.max(TT.life,2);});
el('a11yTip').addEventListener('pointerleave',()=>{TT.hover=false;});
const tap=(id,f)=>el(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f();});
tap('a11yPrev',()=>tipStep(-1));tap('a11yNext',()=>tipStep(1));tap('a11yX',()=>tipClose());tap('a11yHelp',()=>helpPress());tap('a11yMag',()=>magToggle());
for(const id of ['a11yTip','a11yBtns'])for(const ev of ['click','pointerup','mousedown','touchstart'])el(id).addEventListener(ev,e=>e.stopPropagation(),{passive:true});
// a click or tap anywhere else closes the tip (and still does what it was meant to do)
addEventListener('pointerdown',e=>{const inUi=e.target&&e.target.closest&&(e.target.closest('#a11yTip')||e.target.closest('#a11yBtns'));
  if((TO.on||TO.ret>0)&&!inUi)e.stopPropagation();   // a tap during a timeout only ends the timeout
  if(TT.open&&!inUi)tipClose();},true);
// keys: ← → step through the tips, Esc closes them; Z magnifier, + − its strength, ? the tips for this screen
const free=c=>!(typeof keyCap!=='undefined'&&keyCap)&&gameCode(c)===c&&!e_inField();
function e_inField(){const a=document.activeElement;return a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);}
addEventListener('keydown',e=>{const c=e.code;if(typeof keyCap!=='undefined'&&keyCap)return;
  if(TO.on||TO.ret>0){if(/^(Shift|Control|Alt|Meta)/.test(c)||e.ctrlKey||e.metaKey)return;e.stopImmediatePropagation();if(/^Arrow|^Space$/.test(c))e.preventDefault();if(e.repeat||!TT.open)return;
    if(c==='ArrowLeft'||c==='ArrowRight'){tipStep(c==='ArrowRight'?1:-1);return;}tipClose();return;}
  if(TT.open&&!e.repeat){if(c==='ArrowLeft'||c==='ArrowRight'){e.preventDefault();e.stopImmediatePropagation();tipStep(c==='ArrowRight'?1:-1);return;}
    if(c==='Escape'){e.preventDefault();e.stopImmediatePropagation();tipClose();return;}
    if(!/^(Shift|Control|Alt|Meta)/.test(c)&&c!=='KeyZ'&&c!=='Slash')tipClose();}
  if(e.repeat)return;
  if(c==='KeyZ'&&free(c)){magToggle();return;}
  if((c==='Equal'||c==='NumpadAdd')&&free(c)){magStep(1);return;}
  if((c==='Minus'||c==='NumpadSubtract')&&free(c)){magStep(-1);return;}
  if(c==='Slash'&&free(c)&&settings.tooltips&&mode!=='punt'){e.preventDefault();e.stopImmediatePropagation();helpPress();}},true);

// ---------- Settings, in five short pages: Game, Controls, Sound, Screen, Help & Captions
// The Settings screen lists only the five pages; each page is a short list of its own (mode stays 'settings').
const A={sub:false,cat:null,keysFrom:null};
const ov=document.createElement('div');ov.id='a11yScr';ov.className='overlay dim';
ov.innerHTML='<div class="big" id="catTitle" style="font-size:60px">SETTINGS</div><div id="a11yNote"></div><div class="panel"><div id="a11yMenu" class="menu"></div></div>';
{const t=document.getElementById('title');((t&&t.parentNode)||wrap||document.body).appendChild(ov);}
const cyc=(arr,cur,d)=>arr[(arr.indexOf(cur)+(d||1)+arr.length)%arr.length];
const pct=v=>v+'%';
const set=(k,v)=>{settings[k]=v;save();applyAll();};
const row=(name,val,f)=>({label:()=>`<span>${name}</span><span class="kk">${val()}</span>`,act:()=>f(1),side:d=>f(d)});
// the rows the game already has (built in index.html and season.js), shown the same way as the rows here: name on the left, setting on the right
const lbl=it=>typeof it.label==='function'?it.label():it.label;
const old=re=>{const it=settingsMenu.items.find(x=>re.test(strip(lbl(x))));if(!it)return null;const o=Object.create(it);
  o.label=()=>{const h=lbl(it),m=/^([^<:]+):\s*<b>([\s\S]*)<\/b>$/.exec(h);return m?`<span>${m[1]}</span><span class="kk">${m[2]}</span>`:h;};return o;};
const TS=['Normal','Large','Largest'],CBN={off:'Off',red:'Red-blind',green:'Green-blind',blue:'Blue-blind',contrast:'High contrast'},CAPN={off:'Off',say:'Voices',all:'Voices + sounds'};
const GN=POKI?{green:'Slime',off:'Off'}:{red:'Gory',green:'Slime',off:'Off'};
const cycleGore=d=>{settings.gore=cyc(Object.keys(GN),goreMode(),d);save();applyGore();applyLook();try{PITCH.seed=null;}catch(e){}};
function ttToggle(){settings.tooltips=!settings.tooltips;if(settings.tooltips)ttRestart();else tipClose();save();}
const R={
  match:old(/^Match:/),diff:old(/^Difficulty:/),claw:old(/^Claw Cam/),career:old(/^Reset Season Career|^Bury this career/),
  ctl:old(/^Controls:/),keys:old(/^Keyboard Keys/),tips:old(/^Coaching tips/),sound:old(/^Sound:/),ann:old(/^Announcer:/),music:old(/^Music:/),subs:old(/^Halftime subtitles/)};
if(R.keys)R.keys.act=()=>{A.keysFrom=A.cat;showKeys();};
const CATS=[
  {id:'game',name:'Game',title:'GAME',sub:'match length, difficulty, splatter, replays',note:'How a game plays out.',defs:{len:'quick',diff:'Normal',claw:true,tapSkip:false},
   rows:[R.match,R.diff,{label:()=>`<span>Splatter</span><span class="kk">${GN[goreMode()]}</span>`,act:()=>cycleGore(1),side:d=>cycleGore(d)},R.claw,
     row('Skip shows',()=>settings.tapSkip?'Tap':'Hold',()=>set('tapSkip',!settings.tapSkip)),R.career],
   reset(){settings.len='quick';settings.diff='Normal';settings.claw=true;settings.tapSkip=false;delete settings.gore;applyGore();}},
  {id:'controls',name:'Controls',title:'CONTROLS',sub:'simple or pro, dive aim, keys, game speed, play clock',note:'How you play, and how much time you get.',
   rows:[R.ctl,row('Dive aim',()=>settings.diveAim==='manual'?'Manual':'Auto-aim',()=>set('diveAim',settings.diveAim==='manual'?'auto':'manual')),
     row('Auto switch',()=>settings.autoSw===false?'Off':'On',()=>set('autoSw',settings.autoSw===false)),R.keys,row('Game speed',()=>pct(settings.speed),d=>set('speed',cyc([100,90,80,70,60],settings.speed,d))),
     row('Play clock',()=>settings.clock?settings.clock+' sec':'Off',d=>set('clock',cyc([10,20,0],settings.clock,d)))],
   reset(){settings.ctl='simple';settings.diveAim='auto';settings.autoSw=true;settings.speed=DEF.speed;settings.clock=DEF.clock;}},
  {id:'sound',name:'Sound',title:'SOUND',sub:'music, announcer, volumes',note:'What you hear, and how loud.',
   rows:[R.sound,R.music,R.ann,row('Music volume',()=>pct(settings.volM),d=>set('volM',clampN(settings.volM+d*10,0,100))),
     row('Voice volume',()=>pct(settings.volV),d=>set('volV',clampN(settings.volV+d*10,0,100))),
     row('Effects volume',()=>pct(settings.volF),d=>{set('volF',clampN(settings.volF+d*10,0,100));sfx.hit&&sfx.hit();}),
     row('Mono sound',()=>settings.mono?'On':'Off',()=>set('mono',!settings.mono))],
   reset(){for(const k of ['volM','volV','volF','mono'])settings[k]=DEF[k];}},
  {id:'screen',name:'Screen',title:'SCREEN',sub:'text size, colors, magnifier, calm screen',note:'Make Rotball easier to see.',
   rows:[row('Text size',()=>TS[settings.tsize],d=>set('tsize',(settings.tsize+d+3)%3)),
     row('Easy-read font',()=>settings.easy?'On':'Off',()=>set('easy',!settings.easy)),
     row('Color help',()=>CBN[settings.cblind]||'Off',d=>set('cblind',cyc(Object.keys(CBN),settings.cblind,d))),
     row('Magnifier',()=>settings.mag?settings.mag+'×':'Off',d=>{settings.mag=cyc([0,1.5,2,3],settings.mag,d);mag.on=true;save();}),
     row('Calm screen',()=>settings.calm?'On':'Off',()=>set('calm',!settings.calm))],
   reset(){for(const k of ['tsize','easy','cblind','mag','calm'])settings[k]=DEF[k];}},
  {id:'help',name:'Help & Captions',title:'HELP & CAPTIONS',sub:'tool tips, coaching tips, captions',note:'Hints on screen, and words for what you hear.',
   rows:[{label:()=>`<span>Tool tips</span><span class="kk">${settings.tooltips?'On':'Off'}</span>`,act:()=>ttToggle(),side:()=>ttToggle()},R.tips,
     row('Captions',()=>CAPN[settings.caps]||'Off',d=>{set('caps',cyc(['off','say','all'],settings.caps,d));if(settings.caps!=='off')cap('ui','Captions will show here.');}),
     row('Sound lights',()=>settings.lights?'On':'Off',()=>{set('lights',!settings.lights);if(settings.lights){glow('L');setTimeout(()=>glow('R'),500);}}),R.subs],
   reset(){settings.tips=true;settings.subs=true;if(!settings.tooltips){settings.tooltips=true;ttRestart();}settings.caps=DEF.caps;settings.lights=DEF.lights;}}];
const a11yMenu=new Menu(el('a11yMenu'),[{label:'Back',act:()=>a11yClose()}]);
{const r0=a11yMenu.render.bind(a11yMenu);a11yMenu.render=function(){r0();for(const c of this.el.children){const it=this.items[+c.dataset.idx];if(it&&it.cls)c.classList.add(it.cls);}};}
function catOpen(id,keepI){const C=CATS.find(c=>c.id===id)||CATS[0];A.sub=true;A.cat=C.id;
  a11yMenu.items=[...C.rows.filter(Boolean),
    {label:'Reset this page',cls:'plain',act:()=>{C.reset();save();applyAll();el('a11yNote').textContent='This page is back to how it started.';}},
    {label:'Back',cls:'plain',act:()=>a11yClose()}];
  if(!keepI)a11yMenu.i=0;activeMenu=a11yMenu;el('catTitle').textContent=C.title;el('a11yNote').textContent=C.note;a11yMenu.render();showOverlay('a11yScr');}
function a11yOpen(){catOpen('screen');}   // older callers: the old Accessibility screen is now the Screen page
function a11yClose(){const id=A.cat;A.sub=false;A.cat=null;sfx.select&&sfx.select();activeMenu=settingsMenu;
  const j=settingsMenu.items.findIndex(x=>x.cat===id);if(j>=0)settingsMenu.i=j;settingsMenu.render();showOverlay('settings');}
// the Settings screen itself: just the five pages and Back
{const back=settingsMenu.items.find(x=>lbl(x)==='Back');
 const langRow=window.I18N?{label:()=>`<span>&#127760; Language</span><span class="kk" data-noi18n>${I18N.label()}</span>`,
   act:()=>{I18N.cycle(1);settings.lang=I18N.pref;save();},side:d=>{I18N.cycle(d);settings.lang=I18N.pref;save();}}:null;   // six languages (i18n.js)
 settingsMenu.items=[...CATS.map(C=>({label:C.name,sub:C.sub,cat:C.id,act:()=>catOpen(C.id)})),...(langRow?[langRow]:[]),back];settingsMenu.i=0;settingsMenu.render();}
// Esc on a page goes back to Settings; the Keys screen opened from Controls comes back to Controls
{const cs=closeSettings;closeSettings=function(){if(A.sub){a11yClose();return;}return cs.apply(this,arguments);};
 const ck=closeKeys;closeKeys=function(){const r=ck.apply(this,arguments);if(A.keysFrom){const c=A.keysFrom;A.keysFrom=null;catOpen(c);const j=a11yMenu.items.findIndex(x=>x===R.keys);if(j>=0){a11yMenu.i=j;a11yMenu.render();}}return r;};
 const ss=showSettings;showSettings=function(){A.sub=false;A.cat=null;return ss.apply(this,arguments);};
 const rm=refreshMenus;refreshMenus=function(){rm.apply(this,arguments);if(A.sub&&a11yMenu.el.offsetParent!==null)a11yMenu.render();};}

function applyAll(){applyLook();audio();}
function fit(){fitUi();mag.applied='';applyZoom();}
function frame(dt){try{const se=document.scrollingElement;if(se&&(se.scrollTop||se.scrollLeft)){se.scrollTop=0;se.scrollLeft=0;}   // the page itself never scrolls (a zoomed button pulled into view would shift the whole game)
  magFrame(dt);capFrame();tipFrame(dt);toFrame(dt);
  el('a11yHelp').classList.toggle('on',!!settings.tooltips&&TT.avail>0&&mode!=='punt');el('a11yHelp').classList.toggle('lit',TT.open);
  el('a11yMag').classList.toggle('on',!!settings.mag&&!(G&&FIELD.includes(mode)&&!isTouch()));el('a11yMag').classList.toggle('lit',!!settings.mag&&mag.on);
  let bt=G&&['playcall','dead','presnap','live','punt','half','entrance','finale','over','pause','bench'].includes(mode)?128:8;
  const cr=G&&coachR();if(cr&&cr.x+cr.w>W-70&&cr.y<bt+116&&cr.y+cr.h>bt)bt=Math.round(cr.y+cr.h+8);   // the ? and magnifier buttons step below the coach's box
  if(A.btnTop!==bt){A.btnTop=bt;el('a11yBtns').style.top=bt+'px';}
  if(AC&&!A.audioDone){A.audioDone=true;audio();}}catch(e){console.error(e);}}
applyAll();fitUi();
return {fit,frame,audio,snd,say,cap:(k,t)=>cap(k,t),mag,
  speed(){return FIELD.includes(mode)?clampN(settings.speed,50,100)/100:1;},
  clockRate(){return TT.open||!settings.clock?0:10/settings.clock;},
  camZoom,_step:d=>tipStep(d),_close:()=>tipClose(),calm(){return !!settings.calm;},tapSkip(){return !!settings.tapSkip;},
  frozen(){return TO.on||TO.ret>0;},mill,get timeout(){return TO.on;},
  get tipOpen(){return TT.open;},tipsHere,helpPress,open:a11yOpen,cat:catOpen,get page(){return A.cat;},_TT:TT,_hash:hash,_dev:DEV,touchDev,_gather:gather,_dalton:dalton};
})();
window.A11Y=A11Y;
