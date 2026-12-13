// wide.js: the Poki version on a wide screen (Rotball 0.14.2). Poki shows games in a 16:9 frame on desktop and wants the
// whole frame covered. Rotball's field is tall (720x1280), so on a wide screen it keeps its place in the middle and two
// live side panels fill the rest: the logo and the scoreboard on the left, the controls and the coach's tip on the right.
// Only the Poki build loads this file (tools/poki/build.py adds it). On a tall screen (phones held upright) the panels
// stay hidden. Everything here only reads the game's state; it never changes it.
(function(){
  'use strict';
  const css=`
#pkL,#pkR{position:fixed;top:0;bottom:0;display:none;flex-direction:column;justify-content:center;gap:2.2vh;box-sizing:border-box;
  padding:3vh 2.4vh;pointer-events:none;overflow:hidden;color:#e6eedc;font-family:'Roboto Condensed',Arial,sans-serif;font-size:2.4vh;line-height:1.25}
#pkL.on,#pkR.on{display:flex}
#pkL{left:0;align-items:center;text-align:center;
  background:radial-gradient(circle at 30% 14%,rgba(230,240,200,.28) 0 5vh,rgba(160,190,120,.10) 9vh,transparent 22vh),
    linear-gradient(180deg,#0b1210 0%,#101a14 62%,#1a2416 78%,#0d120b 100%)}
#pkR{right:0;align-items:center;
  background:radial-gradient(circle at 75% 88%,rgba(157,255,87,.10),transparent 30vh),
    linear-gradient(180deg,#0b1210 0%,#101a14 62%,#1a2416 78%,#0d120b 100%)}
#pkL:after,#pkR:after{content:'';position:absolute;left:0;right:0;bottom:0;height:16vh;opacity:.85;
  background:radial-gradient(ellipse 3.2vh 4.4vh at 18% 100%,#06090a 98%,transparent 100%),radial-gradient(ellipse 2.6vh 3.6vh at 46% 100%,#06090a 98%,transparent 100%),
    radial-gradient(ellipse 3.6vh 5vh at 78% 100%,#06090a 98%,transparent 100%),linear-gradient(0deg,#06090a 0 3vh,transparent 3vh)}
.pkLogo{font:9vh Creepster,Bangers,Arial;color:#9dff57;letter-spacing:.4vh;text-shadow:0 .5vh 0 #1d3a0c,0 0 3vh rgba(157,255,87,.35);line-height:1}
.pkSub{font:2.6vh 'Gochi Hand',Arial;color:#cfd8b8;max-width:34vh}
.pkCard{position:relative;z-index:1;width:100%;max-width:40vh;box-sizing:border-box;background:rgba(6,10,8,.72);border:.25vh solid #2f4a22;border-radius:1.4vh;padding:1.6vh 2vh}
.pkCard h3{margin:0 0 1vh;font:3.2vh Bangers,Arial;letter-spacing:.2vh;color:#9dff57;font-weight:normal}
.pkTeam{display:flex;justify-content:space-between;align-items:baseline;gap:1vh;font:3.4vh Bangers,Arial;letter-spacing:.1vh}
.pkTeam b{font-weight:normal;font-size:4.6vh;color:#fff}
.pkLine{margin-top:.8vh;color:#cfd8b8}
.pkKeys{display:grid;grid-template-columns:auto 1fr;gap:.7vh 1.4vh;align-items:center}
.pkKeys span{justify-self:start;background:#1d2a18;border:.2vh solid #4a6a34;border-bottom-width:.5vh;border-radius:.8vh;padding:.1vh .9vh;font-weight:700;color:#fff;white-space:nowrap}
.pkTip{color:#ffe9a8;font-size:2.5vh}`;
  const st=document.createElement('style');st.textContent=css;(document.head||document.body).appendChild(st);
  const L=document.createElement('div'),R=document.createElement('div');L.id='pkL';R.id='pkR';
  L.innerHTML=`<div class="pkLogo">ROTBALL</div><div class="pkSub">Zombie football. Three bites and the brain is gone.</div>
    <div class="pkCard" id="pkScore"><h3>SCOREBOARD</h3><div class="pkTeam"><span id="pkN0"></span><b id="pkS0"></b></div>
    <div class="pkTeam"><span id="pkN1"></span><b id="pkS1"></b></div><div class="pkLine" id="pkClock"></div><div class="pkLine" id="pkBites"></div></div>`;
  R.innerHTML=`<div class="pkCard"><h3>CONTROLS</h3><div class="pkKeys">
    <span id="pkKmove"></span><div>Run</div><span id="pkKact"></span><div>Throw · dive · stiff arm</div>
    <span id="pkKsprint"></span><div>Sprint</div><span id="pkKskill"></span><div>Special skill</div>
    <span id="pkKswitch"></span><div>Switch player</div><span>P</span><div>Pause</div></div>
    <div class="pkLine">Or use the mouse: hold to run, click a receiver to throw.</div></div>
    <div class="pkCard" id="pkTipCard"><h3>COACH SAYS</h3><div class="pkTip" id="pkTip"></div></div>`;
  document.body.appendChild(L);document.body.appendChild(R);
  const $=id=>document.getElementById(id);
  const T=t=>window.I18N?I18N.tr(t):t;   // menus and help languages (i18n.js); set() compares the translated text so it doesn't fight the page translator
  const set=(id,t)=>{t=T(t);const e=$(id);if(e&&e.textContent!==t)e.textContent=t;};
  const show=(id,on)=>{const e=$(id);if(e)e.style.display=on?'':'none';};
  const TIPS=['Reach the green line before the defense takes three bites of the brain.','A spry zombie is a fast zombie. Keep your stars healthy.',
    'Sprint is a burst. Save it for the open field.','On defense, dive when the red ring shows under the ball carrier.','Every team has one special skill, ready once every 3 plays.'];
  let tipI=0,tipT=0;
  function layout(){
    const vw=innerWidth,vh=innerHeight,k=(typeof FK==='number'&&FK>0)?FK:Math.min(vw/720,vh/1280),side=(vw-720*k)/2;
    const on=side>=Math.max(90,vh*0.16);
    for(const P of [L,R]){P.classList.toggle('on',on);P.style.width=Math.max(0,Math.floor(side))+'px';}
    return on;}
  function update(){
    if(!layout())return;
    try{for(const id of ['act','sprint','skill','switch'])set('pkK'+id,K(id));set('pkKmove',moveKeysLabel());}catch(e){}
    let g=null;try{g=G;}catch(e){}
    show('pkScore',!!g);
    if(g){try{
      set('pkN0',TEAMS[0].name.toUpperCase());set('pkN1',TEAMS[1].name.toUpperCase());$('pkN0').style.color=TEAMS[0].trim;$('pkN1').style.color='#ff9a6a';
      set('pkS0',String(g.score[0]));set('pkS1',String(g.score[1]));
      const m=Math.floor(g.clock/60),s=Math.floor(g.clock%60);
      set('pkClock',`${g.ot?T('Dead Time'):T((g.periods===2?'Half ':'Quarter ')+g.quarter)}  ·  ${m}:${String(s).padStart(2,'0')}`);
      const lo=x=>x.toLocaleLowerCase(window.I18N?I18N.lang:undefined);
      set('pkBites',`${T(TEAMS[g.poss].name+' ball on')} ${lo(T(ballOn(g.poss,g.los)))}  ·  ${T('bites '+(g.stage||0)+' of 3')}`);}catch(e){}}
    let tip=null;try{tip=g&&typeof coachTip==='function'?coachTip():null;}catch(e){}
    if(!tip){const t=Date.now();if(t-tipT>9000){tipT=t;tipI=(tipI+1)%TIPS.length;}tip=TIPS[tipI];}
    set('pkTip',tip);}
  window.__POKI_WIDE={L,R};   // for the test
  addEventListener('resize',update);
  setInterval(update,250);update();
})();
