// Rotball on Poki: the Poki SDK hookup. Only the Poki build loads this file (tools/poki/build.py adds it
// last, after every game script). Without PokiSDK on the page it does nothing at all.
//
// What it does, per Poki's rules (developers.poki.com/guide/requirements-quality and /guide/sdk-html5):
// - init the SDK, show a loading bar until the game's sounds are in, then gameLoadingFinished once
// - gameplayStart / gameplayStop follow the game's own mode: they fire only on a real change, so the same
//   event never fires twice in a row, and the first start comes from the player's own input (Play)
// - commercialBreak before play goes on: resuming from the pause menu, the second half, and every new game
// - during a break: all sound muted, keys and taps ignored, and no SDK events
(function(){
  'use strict';
  const SDK=window.PokiSDK;
  if(!SDK)return;

  // Modes where the player is actually playing. Menus, pause, halftime, Claw Cam replays, the team entrance,
  // the end-of-game show and the Season screens all count as not playing.
  const PLAYING=new Set(['playcall','presnap','live','dead','punt']);
  let ready=false,loaded=false,inPlay=false,breakOn=false,loadingOn=true;
  const P=window.__POKI={events:[],get inPlay(){return inPlay;},get breakOn(){return breakOn;}};
  function ev(name){P.events.push(name);try{SDK[name]();}catch(e){}}

  // ---- sound: mute everything during a break, put it back after ----
  let wasMusic=false;
  function muteAll(){
    try{if(typeof annStop==='function')annStop();}catch(e){}
    try{wasMusic=!!(music&&music.el&&!music.el.paused);if(wasMusic)music.el.pause();}catch(e){}
    try{if(AC&&AC.state==='running')AC.suspend();}catch(e){}
  }
  function unmuteAll(){
    try{if(AC&&AC.state==='suspended'&&settings.sound&&!document.hidden)AC.resume();}catch(e){}
    try{if(wasMusic&&music.el&&settings.sound&&settings.music!=='off')music.el.play().catch(()=>{});}catch(e){}
  }

  // ---- input: nothing reaches the game during a break ----
  const block=e=>{if(breakOn||loadingOn){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();}};
  for(const t of ['keydown','keyup','pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click'])
    window.addEventListener(t,block,{capture:true,passive:false});

  // ---- gameplayStart / gameplayStop, from the game's own mode ----
  function sync(){
    if(!loaded||breakOn)return;
    let now=false;try{now=PLAYING.has(mode)&&!!G&&!document.hidden;}catch(e){}
    if(now!==inPlay){inPlay=now;ev(now?'gameplayStart':'gameplayStop');}
  }
  setInterval(sync,100);
  document.addEventListener('visibilitychange',sync);

  // ---- commercial breaks ----
  function withBreak(fn){
    return function(){
      const self=this,args=arguments;
      if(!loaded||breakOn)return breakOn?undefined:fn.apply(self,args);
      if(inPlay){inPlay=false;ev('gameplayStop');}
      breakOn=true;P.events.push('commercialBreak');
      let done=false;
      const finish=()=>{if(done)return;done=true;unmuteAll();breakOn=false;
        try{for(const k in keys)keys[k]=false;}catch(e){}
        fn.apply(self,args);sync();};
      try{
        SDK.commercialBreak(()=>{muteAll();}).then(finish,finish);
      }catch(e){finish();}
    };
  }
  // Every new game (Quick Game, Play Again, a Season week, Continue). A Season week calls startGame from
  // inside seasonPlay and then sets up the week, so the break goes in front of seasonPlay and startGame
  // runs straight through while seasonPlay is running.
  let inSeasonPlay=false;
  const rawStart=startGame,breakStart=withBreak(function(){return rawStart.apply(this,arguments);});
  const SEEN='rotball_poki_seen';
  const markSeen=()=>{try{store.set(SEEN,1);}catch(e){}};
  startGame=function(){markSeen();return inSeasonPlay?rawStart.apply(this,arguments):breakStart.apply(this,arguments);};
  // A brand-new player skips the menu and goes straight into a Quick Game with the coaching tips on (Poki's
  // quick-access rule). No ad before that very first game. From the second visit on, the title menu shows as usual.
  function firstPlay(){
    let seen=true;try{seen=!!store.get(SEEN,0);}catch(e){}
    if(seen)return;
    try{if(mode!=='title'||G)return;}catch(e){return;}
    markSeen();P.events.push('firstPlay');
    try{if(typeof leagueReset==='function')leagueReset();rawStart();}catch(e){}
  }
  if(typeof seasonPlay==='function'){
    const rawSeason=seasonPlay;
    seasonPlay=withBreak(function(){inSeasonPlay=true;try{return rawSeason.apply(this,arguments);}finally{inSeasonPlay=false;}});
  }
  if(typeof continueGame==='function')continueGame=withBreak(continueGame);
  resumeGame=withBreak(resumeGame);   // back from the pause menu into play
  secondHalf=withBreak(secondHalf);   // the halftime show is over

  // ---- loading bar: the game's 95 sound effects load in the background at start; wait for them (at most 15 s) so
  // the first game has sound. window.__POKI_LOAD counts the ones that failed (set up by build.py before any game script).
  function loadingBar(done){
    const box=document.createElement('div');box.id='pkLoad';
    box.style.cssText='position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4vh;background:#070a06;color:#e6eedc';
    box.innerHTML='<div style="font:13vh Creepster,Bangers,Arial;color:#9dff57;letter-spacing:.5vh;text-shadow:0 .6vh 0 #1d3a0c">ROTBALL</div>'+
      '<div style="width:min(60vw,60vh);height:2.6vh;border:.3vh solid #4a6a34;border-radius:1.6vh;overflow:hidden;background:#111a0e">'+
      '<div id="pkLoadBar" style="height:100%;width:0;background:#9dff57;transition:width .15s"></div></div>'+
      '<div style="font:2.6vh \'Gochi Hand\',Arial;color:#cfd8b8">Digging up the team...</div>';
    document.body.appendChild(box);
    const bar=box.querySelector('#pkLoadBar');let n=0,ended=false;
    const total=(()=>{try{return sndNames().length;}catch(e){return 0;}})();
    const t=setInterval(()=>{if(ended)return;n++;
      let got=0;try{const k=new Set([...Object.keys(SND.raw),...Object.keys(SND.buf)]);got=k.size;}catch(e){}
      const fail=(window.__POKI_LOAD&&window.__POKI_LOAD.fail)||0,p=total?Math.min(1,(got+fail)/total):1;
      if(bar)bar.style.width=Math.round(p*100)+'%';
      if(p>=1||n>=150){ended=true;clearInterval(t);P.loadedSounds=got+'/'+total;setTimeout(()=>{try{box.remove();}catch(e){}done();},150);}},100);
  }

  // Poki needs no Exit, no ad-block message and no outside links; the game has none of the last two.
  SDK.init().catch(()=>{}).then(()=>{
    ready=true;
    const fin=()=>loadingBar(()=>{loadingOn=false;ev('gameLoadingFinished');loaded=true;firstPlay();sync();});
    if(document.readyState==='complete')fin();else addEventListener('load',fin,{once:true});
  });
})();
