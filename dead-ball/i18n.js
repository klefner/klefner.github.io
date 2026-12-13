// Rotball in six languages: English, French, Italian, German, Spanish and Turkish (Poki's localization guide puts
// EFIGS and Turkish first). Every translation lives in one file, i18n/strings.json, keyed by the English words.
// Nothing else in the game has to know: words written into the page are swapped as they appear (a MutationObserver),
// and words drawn on the canvas are swapped inside fillText, strokeText and measureText, so layouts measure the
// translated text. Lookups: the exact words first; then with every number replaced by {0}, {1}...; then the
// patterns whose keys hold {a}, {b} (a name or other text that varies); words in capitals match their key in capitals.
// What stays English on purpose: the announcer, the halftime songs, names, and the characters' chatter.
// The language: Settings > Language picks one; Auto follows Poki's PokiSDK.getLanguage(), else the browser.
const I18N=(()=>{
  const LANGS=[['en','English'],['fr','Français'],['it','Italiano'],['de','Deutsch'],['es','Español'],['tr','Türkçe']];
  const CODES=LANGS.map(l=>l[0]);
  let pref='auto';try{const q=/[?&]lang=([a-z]{2})/.exec(location.search);if(q)pref=q[1];}catch(e){}
  if(pref==='auto')try{const s=JSON.parse(localStorage.getItem('rotball_settings')||'{}');if(s&&s.lang)pref=s.lang;}catch(e){}
  function detect(){let c='';
    try{if(window.PokiSDK&&typeof PokiSDK.getLanguage==='function')c=String(PokiSDK.getLanguage()||'');}catch(e){}
    if(!c)try{c=(navigator.languages&&navigator.languages[0])||navigator.language||'';}catch(e){}
    c=c.toLowerCase().split(/[-_]/)[0];return CODES.includes(c)?c:'en';}
  let lang=pref!=='auto'&&CODES.includes(pref)?pref:detect();
  let DICT=null,UP=null,PATS=[],cache=new Map(),ready=false;const waiters=[];
  const NUM=/\d+(?:[.,]\d+)*/g;
  const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function pat(src,v,up){const names=[];const parts=src.split(/(\{[A-Za-z]\}|\{\d+\})/);
    const re=new RegExp('^'+parts.map((p,i)=>{if(i%2===0)return esc(p);const n=p.slice(1,-1).toLowerCase();names.push(n);return /\d/.test(n)?'(\\d+(?:[.,]\\d+)*)':'(.+?)';}).join('')+'$');
    return {re,names,v,up};}
  function build(json){DICT=new Map();UP=new Map();PATS=[];cache=new Map();
    for(const k0 in json){if(k0[0]==='@'||k0[0]==='_')continue;const v=json[k0]&&json[k0][lang];if(!v)continue;const k=k0.replace(/\s+/g,' ');DICT.set(k,v);
      const u=k.toUpperCase();if(u!==k&&!UP.has(u))UP.set(u,v);
      if(/\{[a-z]\}/.test(k)){PATS.push(pat(k,v,false));if(u!==k)PATS.push(pat(u,v,true));}}}
  const upper=s=>s.toLocaleUpperCase(lang==='tr'?'tr':lang);
  function fill(v,vals){return v.replace(/\{([a-z]|\d+)\}/g,(m,n)=>n in vals?vals[n]:m);}
  function look(s){
    let v=DICT.get(s);if(v!=null)return v;
    const isUp=/[A-Z]/.test(s)&&s===s.toUpperCase();
    if(isUp){v=UP.get(s);if(v!=null)return upper(v);}
    if(/\d/.test(s)){const nums=[];const k=s.replace(NUM,m=>{nums.push(m);return '{'+(nums.length-1)+'}';});
      v=DICT.get(k);if(v==null&&isUp){v=UP.get(k);if(v!=null)v=upper(v);}
      if(v!=null){const o={};nums.forEach((n,i)=>o[i]=n);return fill(v,o);}}
    for(const p of PATS){const m=p.re.exec(s);if(!m)continue;const o={};
      p.names.forEach((n,i)=>{const x=m[i+1];o[n]=/\d/.test(n)?x:tr(x);});   // a name stays; a word with its own translation is translated too
      let out=fill(p.v,o);return p.up?upper(out):out;}
    return null;}
  function tr(s){if(!DICT||lang==='en'||typeof s!=='string'||!s)return s;
    let r=cache.get(s);if(r!==undefined)return r;
    const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s);const core=m[2].replace(/\s+/g,' ');let t=core&&/[A-Za-z]/.test(core)?look(core):null;
    r=t==null?s:m[1]+t+m[3];if(cache.size>6000)cache.clear();cache.set(s,r);return r;}
  // ---- the canvas: translate whatever is drawn or measured
  try{const P=CanvasRenderingContext2D.prototype;
    for(const f of ['fillText','strokeText','measureText']){const o=P[f];P[f]=function(t,...a){return o.call(this,typeof t==='string'?tr(t):t,...a);};}
    if(window.OffscreenCanvasRenderingContext2D){const Q=OffscreenCanvasRenderingContext2D.prototype;
      for(const f of ['fillText','strokeText','measureText']){const o=Q[f];Q[f]=function(t,...a){return o.call(this,typeof t==='string'?tr(t):t,...a);};}}}catch(e){}
  // ---- the page: translate text nodes and a few attributes as they appear; remember the English so a language
  // change (or a tool tip that matches buttons by their English words) can get it back
  const ORIG=new WeakMap(),ATTR=['title','aria-label','placeholder'],AORIG=new WeakMap();
  const skip=n=>{for(let e=n.nodeType===1?n:n.parentNode;e;e=e.parentNode){if(e.nodeType!==1)continue;if(e.tagName==='SCRIPT'||e.tagName==='STYLE'||(e.hasAttribute&&e.hasAttribute('data-noi18n')))return true;}return false;};
  function doText(t){if(skip(t))return;const cur=t.nodeValue;const was=ORIG.get(t);
    const en=was&&(cur===was.out)?was.en:cur;   // our own output: keep the English we had; anything else is new English
    const out=lang==='en'||!DICT?en:tr(en);ORIG.set(t,{en,out});if(out!==cur)t.nodeValue=out;}
  function doAttrs(e){let m=AORIG.get(e);for(const a of ATTR){if(!e.hasAttribute(a))continue;const cur=e.getAttribute(a);if(!m){m={};AORIG.set(e,m);}
      const was=m[a];const en=was&&cur===was.out?was.en:cur;const out=lang==='en'||!DICT?en:tr(en);m[a]={en,out};if(out!==cur)e.setAttribute(a,out);}}
  function walk(root){if(!root||!document.createTreeWalker)return;if(root.nodeType===3){doText(root);return;}if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
    if(root.nodeType===1){if(skip(root))return;doAttrs(root);}
    const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n;
    while((n=tw.nextNode())){if(n.nodeType===3){if(/[A-Za-z]/.test(n.nodeValue))doText(n);}else if(n.attributes&&n.attributes.length)doAttrs(n);}}
  let mo=null;function observe(){if(mo||!document.body||typeof MutationObserver==='undefined')return;
    mo=new MutationObserver(list=>{if(lang==='en'&&!DICT)return;for(const r of list){
      if(r.type==='childList')r.addedNodes.forEach(walk);else if(r.type==='characterData')doText(r.target);else if(r.type==='attributes')doAttrs(r.target);}});
    mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});}
  // the English words of an element, for code that matches by them
  function en(el){if(!el||!document.createTreeWalker)return el&&el.textContent||'';let s='';const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;
    while((n=tw.nextNode())){const w=ORIG.get(n);s+=' '+(w&&n.nodeValue===w.out?w.en:n.nodeValue);}return s.replace(/\s+/g,' ').trim();}
  // long passages kept whole (the How to Play rules): elements with data-i18n="key" get json['@key'][lang] as their HTML
  let RAW=null;const BLOCK=new WeakMap();
  function blocks(){if(!document.querySelectorAll)return;for(const e of document.querySelectorAll('[data-i18n]')){if(!BLOCK.has(e))BLOCK.set(e,e.innerHTML);
      const h=lang!=='en'&&RAW&&RAW['@'+e.dataset.i18n]&&RAW['@'+e.dataset.i18n][lang];e.innerHTML=h||BLOCK.get(e);
      e.toggleAttribute('data-noi18n',!!h);if(!h)e.removeAttribute('data-noi18n');}}
  function load(){if(lang==='en'){DICT=null;cache=new Map();return Promise.resolve();}
    if(RAW){build(RAW);return Promise.resolve();}
    const v=typeof VERSION!=='undefined'?VERSION:'';
    return fetch('i18n/strings.json'+(v?'?v='+v:'')).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{RAW=j;build(j);}).catch(()=>{DICT=null;});}
  function apply(){if(document.documentElement)document.documentElement.lang=lang;blocks();if(document.body)walk(document.body);
    if(typeof refreshMenus==='function')try{refreshMenus();}catch(e){}
    for(const f of waiters)try{f(lang);}catch(e){}}
  function start(){observe();load().then(()=>{ready=true;try{apply();}catch(e){}});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
  // Poki's SDK may only know the player's language once it has started: look again then, unless the player chose one
  let polls=0;const iv=setInterval(()=>{if(++polls>20||pref!=='auto'){clearInterval(iv);return;}
    try{if(window.PokiSDK&&typeof PokiSDK.getLanguage==='function'){clearInterval(iv);const d=detect();if(d!==lang){lang=d;load().then(apply);}}}catch(e){clearInterval(iv);}},500);
  function setPref(p){pref=p;const want=p==='auto'?detect():p;
    try{const s=JSON.parse(localStorage.getItem('rotball_settings')||'{}');s.lang=p;localStorage.setItem('rotball_settings',JSON.stringify(s));}catch(e){}
    if(window.settings)window.settings.lang=p;
    if(want!==lang){lang=want;cache=new Map();load().then(apply);}else apply();}
  function name(c){const l=LANGS.find(x=>x[0]===c);return l?l[1]:c;}
  function label(){return pref==='auto'?`${tr('Auto')} (${name(lang)})`:name(lang);}
  function cycle(d){const ids=['auto',...CODES];setPref(ids[(ids.indexOf(pref)+(d||1)+ids.length)%ids.length]);}
  return {tr,en,get lang(){return lang;},get pref(){return pref;},setPref,cycle,label,name,LANGS,onChange:f=>waiters.push(f),get ready(){return ready;},_walk:walk};
})();
window.I18N=I18N;
