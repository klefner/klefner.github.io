// ===== SHOWS: ten looks for the halftime show and the end-of-game awards (Rotball 0.14.29) =====
// Each show is a place and a host. The classic one is the graveyard with the Marching Rot and the Medusas at the Rotties.
// Nine more: Count Dracula's crypt, a moonlit forest clearing with a werewolf, the bayou's Bog Monster, a pharaoh at the
// pyramids, a mad scientist's lab, a witch's hill, the Headless Horseman's pumpkin patch, a ghost pirate's harbor and a
// skeleton ringmaster's carnival. halftime.js and ceremony.js ask SHOWS for the backdrop, the centerpiece sign, the host
// and the host's award gag. Every halftime also gets one or two acts: a big singer, a parachuter trailing colored smoke,
// or T-shirt cannons firing into the crowd. Slime, never blood.
// For testing (not in the Poki build): ?show=crypt (or woods, bayou, tomb, lab, hill, patch, harbor, carnival, classic)
// and ?acts=singer,para,tshirt.
const SHOWS=(()=>{
const R1=i=>{const x=Math.sin(i*12.9898+78.233)*43758.5453;return x-Math.floor(x);};
const qs=()=>{try{return (!window.ROTBALL_POKI&&window.location&&window.location.search)||'';}catch(e){return '';}};
// ---------- drawing helpers ----------
function poly(p,f,s,lw){ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();if(f){ctx.fillStyle=f;ctx.fill();}if(s){ctx.strokeStyle=s;ctx.lineWidth=lw||2;ctx.stroke();}}
function circ(x,y,r,f){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=f;ctx.fill();}
function ell(x,y,rx,ry,f,rot){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot||0,0,7);ctx.fillStyle=f;ctx.fill();}
function ln(x0,y0,x1,y1,c,w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();}
function limb(a,b,cx,cy,d,e,c,w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo(cx,cy,d,e);ctx.stroke();ctx.lineCap='butt';}
function glow(x,y,r,rgb,a){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(1,`rgba(${rgb},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.restore();}
function txt(s,x,y,font,fill,stroke,lw,al){ctx.font=font;ctx.textAlign=al||'center';ctx.textBaseline='alphabetic';if(stroke){ctx.lineWidth=lw||5;ctx.strokeStyle=stroke;ctx.strokeText(s,x,y);}ctx.fillStyle=fill;ctx.fillText(s,x,y);}
function mix(a,b,k){const p=s=>{s=s.replace('#','');if(s.length===3)s=s.split('').map(x=>x+x).join('');return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16));};const A=p(a),B=p(b);
  return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join('');}
function moon(x,y,r,col,rgb){glow(x,y,r*2.6,rgb,0.22);circ(x,y,r,col);ctx.globalAlpha=0.16;circ(x-r*0.3,y-r*0.2,r*0.22,'#000');circ(x+r*0.35,y+r*0.25,r*0.16,'#000');circ(x+r*0.1,y-r*0.45,r*0.1,'#000');ctx.globalAlpha=1;}
function stars(R,n,seed,t,col){for(let i=0;i<n;i++){const x=R.x0+(R.x1-R.x0)*R1(seed+i),y=R.top+(R.gy-R.top)*0.7*R1(seed+i*3.1),tw=0.5+0.5*Math.sin(t*(1.5+R1(i)*3)+i);
  ctx.globalAlpha=0.35+0.6*tw;circ(x,y,0.8+R1(i*7)*1.6,col||'#fff8e0');}ctx.globalAlpha=1;}
function sky(R,c0,c1){const g=ctx.createLinearGradient(0,R.top,0,R.gy);g.addColorStop(0,c0);g.addColorStop(1,c1);ctx.fillStyle=g;ctx.fillRect(R.x0,R.top,R.x1-R.x0,R.gy-R.top+2);}
function pine(x,gy,h,c){const w=h*0.36;poly([x,gy-h,x+w*0.45,gy-h*0.62,x+w*0.25,gy-h*0.62,x+w*0.7,gy-h*0.3,x+w*0.4,gy-h*0.3,x+w,gy-8,x-w,gy-8,x-w*0.4,gy-h*0.3,x-w*0.7,gy-h*0.3,x-w*0.25,gy-h*0.62,x-w*0.45,gy-h*0.62],c);ctx.fillStyle=c;ctx.fillRect(x-w*0.08,gy-10,w*0.16,10);}
function deadTree(x,gy,h,c,flip){const f=flip?-1:1;ctx.save();ctx.translate(x,gy);ctx.scale(f,1);ctx.lineCap='round';
  const br=(x0,y0,a,l,w,d)=>{const x1=x0+Math.cos(a)*l,y1=y0+Math.sin(a)*l;ln(x0,y0,x1,y1,c,w);if(d>0){br(x1,y1,a-0.5,l*0.68,w*0.62,d-1);br(x1,y1,a+0.42,l*0.62,w*0.6,d-1);}};
  br(0,0,-Math.PI/2,h*0.42,h*0.07,4);ctx.lineCap='butt';ctx.restore();}
function tomb(x,gy,w,h,c,cross){ctx.fillStyle=c;if(cross){ctx.fillRect(x-w*0.12,gy-h,w*0.24,h);ctx.fillRect(x-w*0.4,gy-h*0.75,w*0.8,w*0.22);return;}
  ctx.beginPath();ctx.moveTo(x-w/2,gy);ctx.lineTo(x-w/2,gy-h+w/2);ctx.arc(x,gy-h+w/2,w/2,Math.PI,0);ctx.lineTo(x+w/2,gy);ctx.closePath();ctx.fill();}
function bat(x,y,s,ph,c){const f=Math.sin(ph)*0.7;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-s*0.5,y-s*(0.4+f),x-s,y-s*f*0.6);ctx.quadraticCurveTo(x-s*0.6,y+s*0.05,x,y+s*0.15);
  ctx.quadraticCurveTo(x+s*0.6,y+s*0.05,x+s,y-s*f*0.6);ctx.quadraticCurveTo(x+s*0.5,y-s*(0.4+f),x,y);ctx.fill();}
function pumpkin(x,y,r,lit,t){ell(x,y,r,r*0.82,'#e9761f');ctx.strokeStyle='#a8480f';ctx.lineWidth=Math.max(1,r*0.08);for(const k of [-0.5,0,0.5]){ctx.beginPath();ctx.ellipse(x+k*r*0.9,y,r*(0.55-Math.abs(k)*0.3),r*0.8,0,0,7);ctx.stroke();}
  ctx.fillStyle='#3f6a1f';ctx.fillRect(x-r*0.08,y-r*1.02,r*0.16,r*0.3);
  if(lit){const fl=0.75+0.25*Math.sin(t*13+x);const fc=`rgba(255,${190+Math.round(40*fl)},60,1)`;poly([x-r*0.45,y-r*0.2,x-r*0.15,y-r*0.2,x-r*0.3,y-r*0.45],fc);poly([x+r*0.45,y-r*0.2,x+r*0.15,y-r*0.2,x+r*0.3,y-r*0.45],fc);
    poly([x-r*0.55,y+r*0.15,x-r*0.3,y+r*0.32,x-r*0.1,y+r*0.2,x+r*0.1,y+r*0.34,x+r*0.3,y+r*0.2,x+r*0.55,y+r*0.15,x+r*0.35,y+r*0.5,x-r*0.35,y+r*0.5],fc);glow(x,y,r*2,'255,170,60',0.18*fl);}}
function bulbs(x0,y0,x1,y1,n,t,cols,sag){for(let i=0;i<=n;i++){const u=i/n,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u+Math.sin(u*Math.PI)*(sag||0);const on=Math.floor(t*5+i)%3!==0;
  circ(x,y,3,on?cols[i%cols.length]:'#3a3030');if(on)glow(x,y,10,'255,230,150',0.25);}}
function hatch(x0,y0,w,h,c,step){ctx.strokeStyle=c;ctx.lineWidth=1.5;for(let y=y0+step;y<y0+h;y+=step){ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x0+w,y);ctx.stroke();}}

// ---------- the nine new places: sky, scenery on the horizon, ground ----------
// R = {x0,x1,top,gy,k}: the area to fill, the horizon line and a size factor (halftime draws smaller than the awards show)
const X=(R,f)=>R.x0+(R.x1-R.x0)*f;
const PLACES={
crypt(R,t){sky(R,'#0b0716','#2c1c3e');stars(R,40,3,t);moon(X(R,0.22),R.top+70*R.k,42*R.k,'#f3ecc8','255,240,190');
  const k=R.k,gy=R.gy;poly([R.x0,gy-30*k,X(R,0.3),gy-70*k,X(R,0.62),gy-120*k,X(R,0.92),gy-60*k,R.x1,gy-40*k,R.x1,gy,R.x0,gy],'#1d1428');
  // the Count's castle on the far hill, windows lit
  const cx=X(R,0.7),cy=gy-118*k;ctx.fillStyle='#120c1c';ctx.fillRect(cx-46*k,cy-70*k,92*k,72*k);
  for(const [dx,h] of [[-52,118],[0,150],[52,108]]){ctx.fillRect(cx+(dx-12)*k,cy-h*k,24*k,h*k);poly([cx+(dx-16)*k,cy-h*k,cx+dx*k,cy-(h+34)*k,cx+(dx+16)*k,cy-h*k],'#120c1c');}
  for(const [dx,dy] of [[-52,-80],[0,-110],[0,-60],[52,-70],[-22,-34],[22,-34]]){const on=Math.sin(t*0.7+dx)>-0.6;ctx.fillStyle=on?'#ffd36a':'#3a2a1a';ctx.fillRect(cx+(dx-3)*k,cy+dy*k,6*k,10*k);}
  deadTree(X(R,0.06),gy,230*k,'#0e0a14');deadTree(X(R,0.95),gy,200*k,'#0e0a14',true);
  for(const [f,w,h,cr] of [[0.13,30,52,0],[0.22,26,44,1],[0.31,32,40,0],[0.68,28,46,0],[0.79,34,56,1],[0.88,28,42,0]])tomb(X(R,f),gy,w*k,h*k,'#3a3448',cr);
  ctx.fillStyle='#0a0710';for(let x=R.x0;x<R.x1;x+=16*k){ctx.fillRect(x,gy-46*k,3*k,46*k);poly([x-3*k,gy-46*k,x+1.5*k,gy-56*k,x+6*k,gy-46*k],'#0a0710');}ctx.fillRect(R.x0,gy-40*k,R.x1-R.x0,4*k);ctx.fillRect(R.x0,gy-14*k,R.x1-R.x0,4*k);
  for(let i=0;i<3;i++)bat(X(R,(0.15+t*0.05+i*0.31)%1),R.top+(60+i*40+Math.sin(t*2+i)*12)*k,16*k,t*14+i,'#0a0710');},
woods(R,t){sky(R,'#08132a','#1f3550');stars(R,50,11,t);moon(X(R,0.5),R.top+92*R.k,72*R.k,'#fbf7e4','230,240,255');
  const k=R.k,gy=R.gy;for(let i=0;i<9;i++){const f=i/8;pine(X(R,f),gy-6*k,(170+R1(i+4)*90)*k,'#12263a');}
  for(const [f,h] of [[0.02,300],[0.12,250],[0.22,190],[0.8,200],[0.9,260],[1,310]])pine(X(R,f),gy,h*k,'#07111e');
  for(let i=0;i<18;i++){const x=X(R,R1(i*5)),y=gy-(20+R1(i*9)*170)*k+Math.sin(t*1.3+i)*8,a=0.5+0.5*Math.sin(t*3+i*2);ctx.globalAlpha=a;circ(x,y,2.2,'#e8ff8a');glow(x,y,10,'220,255,120',0.3*a);}ctx.globalAlpha=1;},
bayou(R,t){sky(R,'#0a1a14','#28402c');stars(R,24,21,t,'#e8ffd8');moon(X(R,0.78),R.top+70*R.k,44*R.k,'#e3f2b8','200,255,160');
  const k=R.k,gy=R.gy;ctx.fillStyle='#132a20';ctx.fillRect(R.x0,gy-34*k,R.x1-R.x0,34*k);
  for(let i=0;i<6;i++){ctx.strokeStyle='rgba(200,255,170,0.18)';ctx.lineWidth=2;const y=gy-28*k+i*5*k,x=X(R,R1(i*3));ctx.beginPath();ctx.moveTo(x-30,y);ctx.lineTo(x+30+Math.sin(t+i)*6,y);ctx.stroke();}
  for(const [f,h] of [[0.06,250],[0.2,200],[0.82,220],[0.95,270]]){const x=X(R,f),y=gy-30*k;poly([x-30*k,y,x-9*k,y-h*0.5*k,x-7*k,y-h*k,x+7*k,y-h*k,x+9*k,y-h*0.5*k,x+30*k,y],'#0d1d15');
    ell(x,y-h*k,60*k,20*k,'#0d1d15');ell(x-34*k,y-h*0.86*k,34*k,13*k,'#0d1d15');ell(x+34*k,y-h*0.8*k,30*k,12*k,'#0d1d15');
    ctx.strokeStyle='#3f5f3a';ctx.lineWidth=2;for(let j=0;j<7;j++){const mx=x-50*k+j*16*k,my=y-h*k+6*k;ctx.beginPath();ctx.moveTo(mx,my);ctx.quadraticCurveTo(mx+Math.sin(t+j)*4,my+30*k,mx+2,my+(40+R1(j)*40)*k);ctx.stroke();}}
  for(const [f,d] of [[0.34,0],[0.5,2],[0.63,4]]){ell(X(R,f),gy-10*k,16*k,5*k,'#2f6a2a');}
  for(let i=0;i<4;i++){const blink=Math.sin(t*1.7+i*2.3)>-0.85,x=X(R,0.28+i*0.15),y=gy-22*k;if(blink){circ(x-6*k,y,3*k,'#ffe14a');circ(x+6*k,y,3*k,'#ffe14a');glow(x,y,16*k,'255,230,80',0.25);}}},
tomb(R,t){sky(R,'#0a0c26','#3a2a4a');stars(R,70,31,t);moon(X(R,0.84),R.top+64*R.k,40*R.k,'#ffd9a0','255,210,150');
  const k=R.k,gy=R.gy;poly([R.x0,gy-26*k,X(R,0.35),gy-50*k,X(R,0.7),gy-22*k,R.x1,gy-44*k,R.x1,gy,R.x0,gy],'#5a4430');
  for(const [f,w,c1,c2] of [[0.27,250,'#8a6a40','#5e4426'],[0.68,170,'#7a5c36','#523a20'],[0.9,110,'#6a5030','#4a341c']]){const x=X(R,f),h=w*0.62*k,b=gy-20*k;
    poly([x-w/2*k,b,x,b-h,x+w/2*k,b],c1);poly([x,b-h,x+w/2*k,b,x+w*0.12*k,b],c2);ctx.strokeStyle='rgba(0,0,0,0.18)';ctx.lineWidth=1;for(let j=1;j<6;j++){const y=b-h*j/6,hw=w/2*k*(1-j/6);ctx.beginPath();ctx.moveTo(x-hw,y);ctx.lineTo(x+hw,y);ctx.stroke();}}
  for(const [f,h,fl] of [[0.05,170,0],[0.97,150,1]]){const x=X(R,f),s=fl?-1:1;limb(x,gy,x+10*k*s,gy-h*0.5*k,x+4*k*s,gy-h*k,'#2a1c10',8*k);
    for(let j=0;j<5;j++){const a=-Math.PI/2+(j-2)*0.7,lx=x+4*k*s+Math.cos(a)*60*k,ly=gy-h*k+Math.sin(a)*30*k+24*k;limb(x+4*k*s,gy-h*k,(x+lx)/2,ly-30*k,lx,ly,'#1d3a1a',7*k);}}},
lab(R,t){const k=R.k,gy=R.gy;ctx.fillStyle='#2a2a33';ctx.fillRect(R.x0,R.top,R.x1-R.x0,gy-R.top);
  ctx.strokeStyle='#1c1c24';ctx.lineWidth=2;for(let y=R.top,r=0;y<gy;y+=28*k,r++){ctx.beginPath();ctx.moveTo(R.x0,y);ctx.lineTo(R.x1,y);ctx.stroke();for(let x=R.x0+(r%2)*28*k;x<R.x1;x+=56*k){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+28*k);ctx.stroke();}}
  // the big window: a storm outside, lightning now and then
  const wx=X(R,0.5),wy=R.top+40*k,ww=170*k,wh=200*k,fl=Math.max(0,Math.sin(t*0.9)*Math.sin(t*7.3))>0.6;
  ctx.fillStyle=fl?'#c8d4ff':'#141a36';ctx.beginPath();ctx.moveTo(wx-ww/2,wy+wh);ctx.lineTo(wx-ww/2,wy+ww/2);ctx.arc(wx,wy+ww/2,ww/2,Math.PI,0);ctx.lineTo(wx+ww/2,wy+wh);ctx.closePath();ctx.fill();
  if(fl){ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(wx+20,wy+10);ctx.lineTo(wx-5,wy+70*k);ctx.lineTo(wx+15,wy+80*k);ctx.lineTo(wx-20,wy+170*k);ctx.stroke();}
  ctx.strokeStyle='#121218';ctx.lineWidth=7;ctx.stroke();ln(wx,wy,wx,wy+wh,'#121218',5);ln(wx-ww/2,wy+wh*0.55,wx+ww/2,wy+wh*0.55,'#121218',5);
  // shelves of bubbling flasks
  for(const f of [0.2,0.8]){const sx=X(R,f),sy=R.top+120*k;ctx.fillStyle='#4a3020';ctx.fillRect(sx-60*k,sy,120*k,8*k);
    for(let j=0;j<4;j++){const fx=sx-45*k+j*30*k,c=['#7dff6a','#ff5ad8','#5ad8ff','#ffd23a'][j];ell(fx,sy-10*k,9*k,10*k,c);ctx.fillStyle=c;ctx.fillRect(fx-3*k,sy-28*k,6*k,12*k);
      const b=(t*1.5+j*0.3)%1;ctx.globalAlpha=1-b;circ(fx,sy-28*k-b*24*k,2.5*k,c);ctx.globalAlpha=1;}}
  // tesla coils crackling
  for(const f of [0.06,0.94]){const x=X(R,f),top=gy-200*k;ctx.fillStyle='#6a6a78';ctx.fillRect(x-14*k,top+30*k,28*k,170*k);for(let y=top+40*k;y<gy-10;y+=12*k){ctx.fillStyle='#c47a2a';ctx.fillRect(x-16*k,y,32*k,5*k);}
    ell(x,top+26*k,28*k,14*k,'#9a9aa8');ctx.strokeStyle='#b9a0ff';ctx.lineWidth=2;for(let a=0;a<3;a++){if(R1(Math.floor(t*12)+a+f*9)<0.55)continue;let px=x,py=top+20*k;ctx.beginPath();ctx.moveTo(px,py);
      for(let s=0;s<6;s++){px+=(R1(Math.floor(t*12)*7+s+a*13)-0.5)*40*k+(f<0.5?6:-6)*k;py-=10*k;ctx.lineTo(px,py);}ctx.stroke();}glow(x,top+20*k,50*k,'190,160,255',0.3);}},
hill(R,t){sky(R,'#1a0a2c','#4a1f56');stars(R,50,41,t);const k=R.k,gy=R.gy;moon(X(R,0.66),R.top+96*k,80*k,'#fff1c8','255,220,200');
  // a witch on a broom crosses the moon
  const u=(t*0.06)%1,bx=X(R,0.66)+(u-0.5)*260*k,by=R.top+(110-Math.sin(u*Math.PI)*40)*k;ctx.fillStyle='#120818';ln(bx-26*k,by+6*k,bx+30*k,by-2*k,'#120818',3);poly([bx-26*k,by+6*k,bx-40*k,by,bx-38*k,by+14*k],'#120818');
  ell(bx+2*k,by-8*k,7*k,9*k,'#120818');poly([bx-4*k,by-14*k,bx+4*k,by-34*k,bx+9*k,by-14*k],'#120818');
  poly([R.x0,gy-60*k,X(R,0.18),gy-130*k,X(R,0.36),gy-80*k,X(R,0.6),gy-40*k,R.x1,gy-70*k,R.x1,gy,R.x0,gy],'#16081e');
  const hx=X(R,0.17),hy=gy-128*k;poly([hx-34*k,hy,hx-30*k,hy-60*k,hx+34*k,hy-56*k,hx+30*k,hy],'#16081e');poly([hx-44*k,hy-56*k,hx+4*k,hy-104*k,hx+44*k,hy-52*k],'#16081e');
  ctx.fillStyle='#ffc95a';ctx.fillRect(hx-18*k,hy-40*k,10*k,12*k);ctx.fillRect(hx+8*k,hy-36*k,10*k,12*k);
  deadTree(X(R,0.45),gy-58*k,150*k,'#16081e');deadTree(X(R,0.96),gy-66*k,190*k,'#16081e',true);
  // the cauldron bubbling green
  const cx=X(R,0.84),cy=gy-8*k;glow(cx,cy-30*k,60*k,'120,255,100',0.35);ell(cx,cy-24*k,34*k,26*k,'#1a1a1a');ell(cx,cy-44*k,30*k,7*k,'#6dff4a');
  for(let i=0;i<5;i++){const b=(t*0.9+i*0.21)%1;ctx.globalAlpha=1-b;circ(cx-18*k+i*9*k,cy-46*k-b*40*k,(3+R1(i)*3)*k,'#9dff7a');}ctx.globalAlpha=1;
  ctx.fillStyle='#ff7a2a';for(let i=0;i<3;i++){poly([cx-18*k+i*14*k,cy,cx-12*k+i*14*k,cy-14*k-Math.sin(t*12+i)*4*k,cx-6*k+i*14*k,cy],'#ff9a2a');}},
patch(R,t){sky(R,'#120a1e','#4a2a2a');stars(R,30,51,t);moon(X(R,0.3),R.top+120*R.k,64*R.k,'#ffb45a','255,160,80');
  const k=R.k,gy=R.gy;poly([R.x0,gy-50*k,X(R,0.25),gy-80*k,X(R,0.55),gy-52*k,X(R,0.8),gy-90*k,R.x1,gy-60*k,R.x1,gy,R.x0,gy],'#1c1410');
  for(const [f,h] of [[0.03,200],[0.09,170],[0.93,180],[0.99,210]]){const x=X(R,f);ln(x,gy,x+4,gy-h*k,'#4a3a18',4);for(let j=0;j<5;j++){const y=gy-h*k*(0.3+j*0.15),s=j%2?1:-1;limb(x+2,y,x+s*20*k,y-14*k,x+s*30*k,y+8*k,'#5a4a20',4);}}
  // the scarecrow
  const sx=X(R,0.82),sy=gy-60*k;ln(sx,gy,sx,sy-80*k,'#3a2a14',5);ln(sx-44*k,sy-50*k,sx+44*k,sy-50*k,'#3a2a14',5);poly([sx-20*k,sy-56*k,sx+20*k,sy-56*k,sx+26*k,sy,sx-26*k,sy],'#5a3a2a');
  pumpkin(sx,sy-80*k,14*k,true,t);poly([sx-22*k,sy-90*k,sx,sy-112*k,sx+22*k,sy-90*k],'#2a1a10');
  for(let i=0;i<10;i++){const x=X(R,0.12+i*0.085),y=gy-(i%2?10:22)*k;pumpkin(x,y,(12+R1(i)*8)*k,i%3!==1,t);}
  for(let i=0;i<2;i++){const x=X(R,(0.4+t*0.03+i*0.4)%1),y=R.top+(70+i*30)*k;bat(x,y,12*k,t*9+i,'#0e0a0a');}},
harbor(R,t){sky(R,'#06121c','#1e3a48');stars(R,30,61,t);moon(X(R,0.6),R.top+70*R.k,46*R.k,'#e8fbff','200,240,255');
  const k=R.k,gy=R.gy;ctx.fillStyle='#0c2230';ctx.fillRect(R.x0,gy-60*k,R.x1-R.x0,60*k);
  ctx.strokeStyle='rgba(180,240,255,0.25)';ctx.lineWidth=2;for(let i=0;i<7;i++){const y=gy-54*k+i*8*k;ctx.beginPath();for(let x=R.x0;x<=R.x1;x+=20){ctx.lineTo(x,y+Math.sin(x*0.05+t*2+i)*2);}ctx.stroke();}
  // the lighthouse, its beam sweeping
  const lx=X(R,0.08),ly=gy-60*k;poly([lx-16*k,ly,lx-10*k,ly-160*k,lx+10*k,ly-160*k,lx+16*k,ly],'#c9c2b0');ctx.fillStyle='#a8322e';for(let j=0;j<3;j++)ctx.fillRect(lx-14*k+j*1.5*k,ly-40*k-j*50*k,28*k-j*3*k,16*k);
  ctx.fillStyle='#fff3a0';ctx.fillRect(lx-9*k,ly-182*k,18*k,20*k);poly([lx-13*k,ly-182*k,lx,ly-198*k,lx+13*k,ly-182*k],'#2a2a2a');
  ctx.save();ctx.globalCompositeOperation='lighter';const a=Math.sin(t*0.8)*0.9;ctx.fillStyle='rgba(255,250,200,0.12)';ctx.beginPath();ctx.moveTo(lx,ly-172*k);ctx.lineTo(lx+Math.cos(a)*400,ly-172*k+Math.sin(a)*60-30);ctx.lineTo(lx+Math.cos(a)*400,ly-172*k+Math.sin(a)*60+30);ctx.closePath();ctx.fill();ctx.restore();
  // the ghost ship, glowing green, bobbing
  const sx=X(R,0.66),sy=gy-48*k+Math.sin(t*1.2)*4*k;ctx.save();ctx.globalAlpha=0.85;glow(sx,sy-90*k,150*k,'120,255,190',0.18);
  poly([sx-110*k,sy-30*k,sx+110*k,sy-36*k,sx+80*k,sy,sx-86*k,sy],'#1f4a40','#8affd2',2);ctx.fillStyle='#2a5a4e';ctx.fillRect(sx-110*k,sy-48*k,40*k,18*k);
  for(const [mx,h] of [[-50,170],[20,200],[80,130]]){ln(sx+mx*k,sy-30*k,sx+mx*k,sy-(30+h)*k,'#8affd2',3);
    for(let j=0;j<2;j++){const top=sy-(30+h*(0.92-j*0.42))*k,hh=h*0.34*k,w=(42-j*4)*k,sw=Math.sin(t*2+mx+j)*4*k;
      poly([sx+mx*k-w,top,sx+mx*k+w,top,sx+mx*k+w*0.9+sw,top+hh,sx+mx*k+w*0.3,top+hh*0.8,sx+mx*k-w*0.2+sw,top+hh,sx+mx*k-w*0.9+sw,top+hh*0.85],'rgba(200,255,230,0.55)');}}
  ctx.restore();
  for(const f of [0.25,0.42,0.9]){const x=X(R,f);ctx.fillStyle='#2a1c10';ctx.fillRect(x-6*k,gy-70*k,12*k,70*k);}ctx.fillStyle='#3a2a18';ctx.fillRect(X(R,0.22),gy-62*k,X(R,0.46)-X(R,0.22),8*k);
  for(let i=0;i<3;i++){ctx.globalAlpha=0.16;ell(X(R,(i*0.4+t*0.02)%1.2-0.1),gy-20*k-i*14*k,140*k,16*k,'#cfefff');}ctx.globalAlpha=1;},
carnival(R,t){sky(R,'#0e0620','#2e1440');stars(R,40,71,t);const k=R.k,gy=R.gy;
  // the ferris wheel turning
  const fx=X(R,0.78),fy=gy-150*k,fr=120*k,a0=t*0.3;ln(fx,fy,fx-60*k,gy,'#3a2a4a',6);ln(fx,fy,fx+60*k,gy,'#3a2a4a',6);
  ctx.strokeStyle='#5a4a6a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(fx,fy,fr,0,7);ctx.stroke();
  for(let i=0;i<10;i++){const a=a0+i*Math.PI/5,x=fx+Math.cos(a)*fr,y=fy+Math.sin(a)*fr;ln(fx,fy,x,y,'#5a4a6a',2);ctx.fillStyle=['#ff4a6a','#ffd23a','#4ad8ff','#9dff57','#ff8a2a'][i%5];ctx.fillRect(x-9*k,y,18*k,14*k);
    circ(x,y,3,Math.floor(t*4+i)%2?'#fff6c2':'#8a6d12');}
  // the big top
  const tx=X(R,0.3),tw=200*k,th=170*k,ty=gy;ctx.save();ctx.beginPath();ctx.moveTo(tx-tw/2,ty);ctx.lineTo(tx-tw/2,ty-th*0.45);ctx.quadraticCurveTo(tx-tw*0.2,ty-th*0.6,tx,ty-th);ctx.quadraticCurveTo(tx+tw*0.2,ty-th*0.6,tx+tw/2,ty-th*0.45);ctx.lineTo(tx+tw/2,ty);ctx.closePath();
  ctx.fillStyle='#f2e6d0';ctx.fill();ctx.clip();for(let i=-5;i<6;i+=2){poly([tx,ty-th,tx+i*tw/10,ty,tx+(i+1)*tw/10,ty],'#c8142e');}ctx.restore();
  poly([tx-12*k,ty,tx-12*k,ty-50*k,tx+12*k,ty-50*k,tx+12*k,ty],'#1a0a10');ln(tx,ty-th,tx,ty-th-24*k,'#3a2a4a',3);poly([tx,ty-th-24*k,tx+20*k,ty-th-18*k,tx,ty-th-12*k],'#ffd23a');
  bulbs(R.x0,R.top+30*R.k,X(R,0.5),R.top+50*R.k,14,t,['#ffd23a','#ff4a6a','#4ad8ff'],24*R.k);bulbs(X(R,0.5),R.top+50*R.k,R.x1,R.top+28*R.k,14,t+0.5,['#9dff57','#ffd23a','#ff8a2a'],24*R.k);
  for(const f of [0.04,0.56]){const x=X(R,f);ctx.fillStyle='#3a1a2a';ctx.fillRect(x-24*k,gy-60*k,48*k,60*k);for(let j=0;j<4;j++)poly([x-24*k+j*12*k,gy-60*k,x-12*k+j*12*k,gy-60*k,x-18*k+j*12*k,gy-74*k],j%2?'#ffd23a':'#c8142e');}}
};
const GROUND={crypt:['#2a2632','#1a1720'],woods:['#1f3320','#142416'],bayou:['#22362a','#16261c'],tomb:['#8a6a46','#5e4a30'],lab:['#3a3a44','#24242c'],
  hill:['#2c1a34','#1c1022'],patch:['#3a2a18','#241a0e'],harbor:['#3a2a1a','#24180c'],carnival:['#3a1a2a','#22101a']};
function ground(id,R,y0,y1,a){const g=GROUND[id],gr=ctx.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,g[0]);gr.addColorStop(1,a==null?g[1]:'rgba(0,0,0,0)');
  ctx.save();if(a!=null)ctx.globalAlpha=a;ctx.fillStyle=gr;ctx.fillRect(R.x0,y0,R.x1-R.x0,y1-y0);
  if(id==='lab'){ctx.fillStyle='rgba(0,0,0,0.25)';for(let y=y0,r=0;y<y1;y+=24,r++)for(let x=R.x0+(r%2)*24;x<R.x1;x+=48)ctx.fillRect(x,y,24,24);}
  else if(id==='harbor'||id==='carnival'){hatch(R.x0,y0,R.x1-R.x0,y1-y0,'rgba(0,0,0,0.25)',18);}
  else if(id==='tomb'){ctx.strokeStyle='rgba(255,230,180,0.18)';ctx.lineWidth=2;for(let i=0;i<8;i++){const y=y0+20+i*24;ctx.beginPath();for(let x=R.x0;x<=R.x1;x+=30)ctx.lineTo(x,y+Math.sin(x*0.02+i)*6);ctx.stroke();}}
  else{for(let i=0;i<60;i++){const x=R.x0+(R.x1-R.x0)*R1(i*3+7),y=y0+(y1-y0)*R1(i*5+1);ln(x,y,x-3,y-8,'rgba(140,200,120,0.3)',2);}}
  ctx.restore();}

// ---------- the centerpiece sign at halftime (bottom center at 0,0; the bats carry it off) ----------
const SW=300,SH=220;
const FRAMES={
crypt(t){for(const s of [-1,1]){ctx.fillStyle='#5a5468';ctx.fillRect(s*150-16,-236,32,236);ctx.strokeStyle='#1a1620';ctx.lineWidth=4;ctx.strokeRect(s*150-16,-236,32,236);ctx.fillStyle='#6c6680';ctx.fillRect(s*150-20,-244,40,10);
    ctx.fillStyle='#1a1620';ctx.fillRect(s*150-9,-276,18,30);const fl=0.7+0.3*Math.sin(t*11+s);ctx.fillStyle=`rgba(255,${180+Math.round(50*fl)},70,1)`;ctx.fillRect(s*150-6,-272,12,20);glow(s*150,-262,34,'255,190,80',0.3*fl);}
  ctx.strokeStyle='#14101a';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,-210,134,Math.PI+0.18,-0.18);ctx.stroke();for(let i=0;i<9;i++){const a=Math.PI+0.3+i*(Math.PI-0.6)/8,x=Math.cos(a)*134,y=-210+Math.sin(a)*134;ln(x,y,x*1.08,y-12+Math.sin(a)*8,'#14101a',4);}
  ctx.fillStyle='#24202e';ctx.fillRect(-130,-210,260,186);ctx.strokeStyle='#14101a';ctx.lineWidth=6;ctx.strokeRect(-130,-210,260,186);ctx.strokeStyle='#8a8498';ctx.lineWidth=2;ctx.strokeRect(-122,-202,244,170);},
woods(t){for(const s of [-1,1]){ell(s*124,-110,13,116,'#5a3a1e');ctx.strokeStyle='#2a1a0c';ctx.lineWidth=2;for(let i=0;i<5;i++)ln(s*124-6,-200+i*40,s*124+4,-190+i*40,'#2a1a0c',2);ell(s*124,-226,13,5,'#8a6a40');}
  for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#7a5530':'#6b4a2a';ctx.fillRect(-140,-212+i*46,280,46);ctx.strokeStyle='#2a1a0c';ctx.lineWidth=3;ctx.strokeRect(-140,-212+i*46,280,46);}
  for(let i=0;i<3;i++)ln(70+i*12,-206,96+i*12,-150,'rgba(30,15,5,0.7)',4);},
bayou(t){for(const [x,a] of [[-110,-0.06],[110,0.08]]){ctx.save();ctx.translate(x,0);ctx.rotate(a);ctx.fillStyle='#3a2a1a';ctx.fillRect(-8,-230,16,230);ctx.restore();}
  ctx.save();ctx.rotate(-0.03);for(let i=0;i<4;i++){ctx.fillStyle=['#4a5a3a','#556545','#4a5a3a','#3f4f32'][i];ctx.fillRect(-142+(i%2)*6,-214+i*46,282,44);ctx.strokeStyle='#1c2414';ctx.lineWidth=3;ctx.strokeRect(-142+(i%2)*6,-214+i*46,282,44);}
  ctx.strokeStyle='#7a9a3a';ctx.lineWidth=3;for(let i=0;i<10;i++){const x=-136+i*30;ctx.beginPath();ctx.moveTo(x,-214);ctx.quadraticCurveTo(x+Math.sin(t+i)*4,-200,x+2,-190+R1(i)*30);ctx.stroke();}
  for(let i=0;i<5;i++){const x=-120+i*60,d=((t*0.6+i*0.29)%1);ell(x,-30+d*26,4,7,'rgba(157,255,87,0.85)');}ctx.restore();},
tomb(t){ctx.fillStyle='#c8a46a';ctx.fillRect(-146,-218,292,200);ctx.strokeStyle='#e8b83a';ctx.lineWidth=7;ctx.strokeRect(-140,-212,280,188);ctx.strokeStyle='#5a3a18';ctx.lineWidth=3;ctx.strokeRect(-146,-218,292,200);
  ctx.fillStyle='#2a4f9a';ctx.fillRect(-140,-212,280,22);for(let i=0;i<10;i++){const x=-126+i*28;ctx.fillStyle='#e8b83a';if(i%3===0){ell(x,-201,6,4,'#e8b83a');circ(x,-201,2,'#2a4f9a');}else if(i%3===1)poly([x-5,-194,x,-208,x+5,-194],'#e8b83a');else{ctx.fillRect(x-1,-208,2,14);ctx.fillRect(x-5,-204,10,2);}}
  ell(0,-238,28,12,'#e8b83a');ell(0,-238,12,9,'#fff');circ(0,-238,5,'#2a4f9a');ln(10,-232,18,-222,'#e8b83a',3);ctx.fillStyle='#8a6a40';ctx.fillRect(-160,-18,320,18);},
lab(t){ctx.fillStyle='#6a6e78';ctx.fillRect(-146,-216,292,196);ctx.strokeStyle='#2a2c32';ctx.lineWidth=5;ctx.strokeRect(-146,-216,292,196);for(const [x,y] of [[-136,-206],[136,-206],[-136,-30],[136,-30]])circ(x,y,4,'#9a9ea8');
  for(const s of [-1,1]){ctx.fillStyle='#4a4e58';ctx.fillRect(s*150-6,-20,12,20);const on=Math.sin(t*6+s*1.5)>0;circ(s*104,-232,13,on?'#ffe14a':'#5a5a40');ln(s*104,-219,s*104,-214,'#2a2c32',6);if(on)glow(s*104,-232,40,'255,230,80',0.4);}
  for(const x of [-60,60]){circ(x,-236,16,'#e8e4d8');ctx.strokeStyle='#2a2c32';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,-236,16,0,7);ctx.stroke();const a=-Math.PI/2+Math.sin(t*3+x)*1.1;ln(x,-236,x+Math.cos(a)*12,-236+Math.sin(a)*12,'#c8142e',2);}
  ctx.strokeStyle='#1a1a1a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-146,-60);ctx.bezierCurveTo(-180,-40,-170,0,-150,0);ctx.stroke();},
hill(t){ctx.fillStyle='#3a2a1a';ctx.fillRect(-8,-60,16,60);poly([-150,-200,-120,-222,0,-212,130,-226,150,-196,140,-60,0,-48,-142,-64],'#2a1a34','#120a18',5);
  ctx.strokeStyle='rgba(180,120,255,0.25)';ctx.lineWidth=2;for(let i=0;i<4;i++)ln(-136,-180+i*32,136,-184+i*32,'rgba(180,120,255,0.2)',2);
  for(let i=0;i<2;i++)bat(-110+i*220,-232+Math.sin(t*3+i)*6,14,t*14+i,'#120a18');
  for(const s of [-1,1]){const x=s*120;ell(x,-14,16,14,'#111');circ(x-4,-30,3,'#9dff7a');}},
patch(t){for(const [x,y] of [[-76,0],[76,0],[0,-48]]){ctx.fillStyle='#d9b24a';ctx.fillRect(x-74,y-48,148,48);ctx.strokeStyle='#8a6a1a';ctx.lineWidth=3;ctx.strokeRect(x-74,y-48,148,48);hatch(x-74,y-48,148,48,'rgba(138,106,26,0.5)',8);}
  ctx.fillStyle='#4a3020';ctx.fillRect(-6,-120,12,30);ctx.fillStyle='#c46a2a';ctx.fillRect(-140,-236,280,130);ctx.strokeStyle='#5a2a0a';ctx.lineWidth=5;ctx.strokeRect(-140,-236,280,130);
  pumpkin(-150,-14,18,true,t);pumpkin(150,-14,20,true,t);pumpkin(-120,-70,14,false,t);},
harbor(t){for(const s of [-1,1]){ctx.fillStyle='#5a3a20';ctx.fillRect(s*140-6,-250,12,250);}ln(-160,-244,160,-244,'#5a3a20',8);
  ctx.save();ctx.translate(0,-214);ctx.rotate(Math.sin(t*1.5)*0.02);poly([-132,0,-122,-6,-100,2,100,-4,126,2,132,0,128,40,134,90,126,150,130,180,-130,184,-126,150,-134,100,-128,40],'#efdcae','#8a6a3a',3);
  ctx.setLineDash&&ctx.setLineDash([6,6]);ctx.strokeStyle='rgba(138,60,20,0.6)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-110,160);ctx.quadraticCurveTo(-40,120,40,165);ctx.quadraticCurveTo(80,175,100,150);ctx.stroke();ctx.setLineDash&&ctx.setLineDash([]);
  ln(92,142,108,158,'#a8322e',4);ln(108,142,92,158,'#a8322e',4);ctx.restore();
  ctx.save();ctx.translate(0,-266);ctx.rotate(t*0.6);ctx.strokeStyle='#6a4a2a';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,20,0,7);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;ln(0,0,Math.cos(a)*30,Math.sin(a)*30,'#6a4a2a',4);}circ(0,0,5,'#6a4a2a');ctx.restore();},
carnival(t){ctx.fillStyle='#8a0e22';ctx.fillRect(-148,-222,296,200);ctx.strokeStyle='#e8b83a';ctx.lineWidth=8;ctx.strokeRect(-140,-214,280,184);ctx.fillStyle='#3a0a14';ctx.fillRect(-10,-22,20,22);
  const n=34,per=[[-140,-214,140,-214],[140,-214,140,-30],[140,-30,-140,-30],[-140,-30,-140,-214]];let k=0;
  for(const [a,b,c,d] of per){const len=Math.hypot(c-a,d-b),m=Math.round(len/24);for(let i=0;i<m;i++,k++){const u=i/m,x=a+(c-a)*u,y=b+(d-b)*u,on=(k+Math.floor(t*8))%3===0;circ(x,y,4.5,on?'#fff6c2':'#8a6d12');if(on)glow(x,y,10,'255,240,180',0.3);}}
  poly([0,-262,8,-244,28,-244,12,-232,18,-212,0,-224,-18,-212,-12,-232,-28,-244,-8,-244],'#ffd23a','#8a6d12',2);}
};
const INK={crypt:['#c9c0dd','#ffd23a','#1b0d05'],woods:['#2a1a0c','#ffe9a8','#2a1a0c'],bayou:['#e8f8c8','#d8ff8a','#1c2414'],tomb:['#5a3a18','#ffd23a','#3a2410'],lab:['#e0e4ea','#7dff6a','#1a1c20'],
  hill:['#d8c0ff','#9dff7a','#120a18'],patch:['#3a1a06','#ffe14a','#3a1a06'],harbor:['#5a2a0a','#3a1a08','#efdcae'],carnival:['#ffffff','#ffd23a','#3a0a14']};
const SIGNTOP={patch:-124,hill:-70};
function sign(th,t,title){ctx.save();FRAMES[th.id](t);const I=INK[th.id],bot=SIGNTOP[th.id]||-30,top=th.id==='patch'?-236:-212,mid=(top+bot)/2;
  ctx.textAlign='center';txt('HALFTIME SHOW',0,top+28,'20px Bangers, Arial',I[0]);
  // the title gets the biggest size whose wrapped lines fit between the header and the footer
  const words=(title||'HALFTIME').toUpperCase().split(' '),y0=top+42,y1=bot-28,room=y1-y0;let lines,sz;
  for(sz of [34,30,26,22,19,16]){ctx.font=sz+'px Bangers, Arial';lines=[];let cur='';
    for(const w of words){const tr=cur?cur+' '+w:w;if(ctx.measureText(tr).width>240&&cur){lines.push(cur);cur=w;}else cur=tr;}lines.push(cur);
    if(lines.length*(sz+3)<=room)break;}
  const cm=(y0+y1)/2;lines.forEach((l,i)=>{const y=cm+sz*0.35+(i-(lines.length-1)/2)*(sz+3);ctx.shadowColor='rgba(0,0,0,0)';txt(l,0,y,sz+'px Bangers, Arial',I[1],I[2],6);});
  txt('LIVE FROM '+th.place,0,bot-10,'16px Bangers, Arial',I[0]);ctx.restore();}

// ---------- the hosts: feet at 0,0, about 210 tall, facing the viewer; each returns where its near hand is ----------
function pose(o){const t=o.t,b=Math.sin(t*3)*4;let far=[-30,-98],near=[32,-100+b];
  if(o.carry)near=[34,-132];else if(o.pose==='wave')near=[44,-204+Math.sin(t*9)*7];else if(o.pose==='cast')near=[80,-156];
  else if(o.pose==='big'){near=[42,-212+Math.sin(t*7)*6];far=[-42,-212+Math.sin(t*7+1.5)*6];}
  else if(o.pose==='dance'){const p=Math.sin(t*6);near=[40,-172+p*28];far=[-40,-172-p*28];}
  return {far,near};}
function legs(o,c,w,shoe,sc){const ph=o.t*11,s=o.walk?Math.sin(ph)*12:0,l=o.walk?Math.max(0,-Math.sin(ph))*7:0,r=o.walk?Math.max(0,Math.sin(ph))*7:0;
  limb(-10,-86,-12,-44,-13+s,-3-l,c,w);limb(10,-86,12,-44,13-s,-3-r,c,w);if(shoe){ell(-16+s,-3-l,shoe[0],shoe[1],sc);ell(16-s,-3-r,shoe[0],shoe[1],sc);}return [s,l,r];}
function arm(sx,sy,h,c,w){limb(sx,sy,(sx+h[0])/2+(h[0]<sx?-10:10),(sy+h[1])/2+12,h[0],h[1],c,w);}
function claw(h,c){circ(h[0],h[1],8,c);for(let k=-1;k<=1;k++)poly([h[0]+k*5-2,h[1]+5,h[0]+k*5+2,h[1]+5,h[0]+k*5,h[1]+11],'#f4efe2');}
function bony(h){circ(h[0],h[1],5,'#efe6cf');for(let k=-1;k<=1;k++)ln(h[0]+k*3,h[1]+3,h[0]+k*4,h[1]+10,'#efe6cf',2);}
const HOSTS={
crypt(o){const P=pose(o),skin='#dfe7ea';
  poly([-28,-158,-62,-4,62,-4,28,-158],'#14101c');poly([-24,-150,-50,-8,50,-8,24,-150],'#7a1222');
  legs(o,'#16161e',12,[12,6],'#050505');
  poly([-24,-156,24,-156,20,-84,-20,-84],'#1a1a24');poly([-9,-156,9,-156,0,-112],'#f4f4f0');poly([-5,-150,5,-150,0,-138],'#8a1424');
  ln(0,-138,0,-124,'#e8b83a',2);circ(0,-120,5,'#e8b83a');circ(0,-120,2.5,'#8a1424');
  arm(-24,-150,P.far,'#1a1a24',11);circ(P.far[0],P.far[1],6,skin);
  poly([-26,-160,-42,-216,-10,-168],'#14101c');poly([26,-160,42,-216,10,-168],'#14101c');poly([-24,-163,-36,-206,-12,-169],'#7a1222');poly([24,-163,36,-206,12,-169],'#7a1222');
  ctx.fillStyle=skin;ctx.fillRect(-6,-172,12,14);ell(0,-188,17,21,skin);poly([-16,-192,-26,-206,-15,-182],skin);poly([16,-192,26,-206,15,-182],skin);
  ctx.fillStyle='#0c0c12';ctx.beginPath();ctx.moveTo(-18,-188);ctx.quadraticCurveTo(-20,-213,0,-213);ctx.quadraticCurveTo(20,-213,18,-188);ctx.lineTo(12,-199);ctx.lineTo(0,-191);ctx.lineTo(-12,-199);ctx.closePath();ctx.fill();
  ln(-11,-194,-4,-191,'#0c0c12',2.5);ln(11,-194,4,-191,'#0c0c12',2.5);
  circ(-7,-186,3,'#fff');circ(7,-186,3,'#fff');circ(-7,-186,1.6,'#c8142e');circ(7,-186,1.6,'#c8142e');
  ln(-6,-174,6,-174,'#4a2a3a',2);poly([-5,-174,-2.5,-174,-3.8,-168],'#fff');poly([2.5,-174,5,-174,3.8,-168],'#fff');
  arm(24,-150,P.near,'#1a1a24',11);circ(P.near[0],P.near[1],6,skin);return P.near;},
woods(o){const P=pose(o),fur='#6b4a2e',furL='#9a7550';
  const [s,l,r]=legs(o,'#3d5a8a',14,null);
  for(const [x,y,d] of [[-13+s,-3-l,-4],[13-s,-3-r,4]]){ctx.fillStyle=fur;ctx.fillRect(x-7,y-30,14,26);ell(x+d,y-2,12,6,fur);for(let k=-1;k<=1;k++)poly([x+d+k*5-2,y+2,x+d+k*5+2,y+2,x+d+k*5,y+7],'#eee');
    poly([x-8,y-30,x-4,y-37,x,y-30,x+4,y-37,x+8,y-30],'#3d5a8a');}
  poly([-28,-160,28,-160,24,-84,-24,-84],'#a8322e');for(const xx of [-16,-4,8,20])ln(xx,-158,xx-2,-86,'rgba(20,0,0,0.45)',3);for(const yy of [-140,-116,-96])ln(-26,yy,26,yy,'rgba(20,0,0,0.4)',3);
  poly([-12,-160,12,-160,8,-112,0,-100,-8,-112],furL);poly([-24,-86,-16,-76,-8,-86,0,-74,8,-86,16,-76,24,-86],'#a8322e');
  arm(-26,-152,P.far,fur,13);claw(P.far,fur);
  poly([-30,-178,-24,-206,-14,-196,-8,-216,0,-204,8,-216,14,-196,24,-206,30,-178,22,-160,-22,-160],fur);
  poly([-22,-200,-28,-234,-8,-208],fur);poly([22,-200,28,-234,8,-208],fur);poly([-20,-205,-24,-225,-11,-209],'#c48a90');poly([20,-205,24,-225,11,-209],'#c48a90');
  ell(0,-190,22,22,fur);ell(0,-176,15,12,furL);ell(0,-184,6,4,'#111');
  ln(-10,-172,10,-172,'#3a1a0a',2);poly([-7,-172,-4,-172,-5.5,-166],'#fff');poly([4,-172,7,-172,5.5,-166],'#fff');
  poly([-15,-197,-4,-193,-12,-189],'#ffd23a');poly([15,-197,4,-193,12,-189],'#ffd23a');circ(-10,-193,1.4,'#111');circ(10,-193,1.4,'#111');
  arm(26,-152,P.near,fur,13);claw(P.near,fur);return P.near;},
bayou(o){const P=pose(o),g='#3f6b35',gd='#2c4f26',gl='#6a9a4a';
  legs(o,gd,18,[15,7],gd);
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-34,-90);ctx.quadraticCurveTo(-48,-150,-26,-178);ctx.quadraticCurveTo(0,-198,26,-178);ctx.quadraticCurveTo(48,-150,34,-90);ctx.quadraticCurveTo(0,-70,-34,-90);ctx.fill();
  for(let i=0;i<9;i++)circ(-24+R1(i)*48,-168+R1(i*3)*76,3+R1(i*5)*5,gd);
  arm(-30,-150,P.far,g,17);circ(P.far[0],P.far[1],10,gl);
  ell(-11,-170,9,10,'#ffe14a');ell(11,-170,9,10,'#ffe14a');circ(-11,-169,3.5,'#111');circ(11,-169,3.5,'#111');glow(0,-170,30,'255,230,80',0.18);
  ctx.fillStyle='#1a2a12';ctx.beginPath();ctx.ellipse(0,-148,16,7,0,0,Math.PI);ctx.fill();for(const xx of [-10,-3,4,11])poly([xx-2,-148,xx+2,-148,xx,-143],'#e8e8c8');
  ctx.strokeStyle='#7a9a3a';ctx.lineWidth=3;for(let i=0;i<8;i++){const mx=-26+i*7.5,my=-188+Math.abs(i-3.5)*3;ctx.beginPath();ctx.moveTo(mx,my);ctx.quadraticCurveTo(mx+Math.sin(o.t*2+i)*3,my+14,mx+1,my+20+R1(i)*12);ctx.stroke();}
  for(let i=0;i<3;i++){const dl=((o.t*0.7+i*0.37)%1);ell(-18+i*18,-100+dl*30,3,5,'rgba(157,255,87,0.8)');}
  arm(30,-150,P.near,g,17);circ(P.near[0],P.near[1],10,gl);return P.near;},
tomb(o){const P=pose(o),b='#e7dcc0',bl='#b8a888',gold='#e8b83a',blue='#2a4f9a';
  legs(o,b,13,[12,6],'#c9b88a');
  poly([-24,-156,24,-156,20,-84,-20,-84],b);for(let i=0;i<7;i++)ln(-22,-150+i*10,22,-146+i*10+(i%2?-4:3),bl,1.5);
  poly([-24,-96,24,-96,30,-56,-30,-56],'#f4efe2');for(let i=-2;i<=2;i++)ln(i*10,-96,i*12,-56,gold,2);ctx.fillStyle=gold;ctx.fillRect(-24,-100,48,6);
  const f=P.far;limb(f[0],f[1]+30,f[0]-2,f[1]-30,f[0],f[1]-70,gold,5);ctx.strokeStyle=blue;ctx.lineWidth=5;ctx.beginPath();ctx.arc(f[0]+9,f[1]-70,9,Math.PI,0);ctx.stroke();
  arm(-24,-150,P.far,b,11);circ(f[0],f[1],6,b);
  for(let i=0;i<4;i++){ctx.fillStyle=i%2?blue:gold;ctx.beginPath();ctx.ellipse(0,-156,30-i*6,22-i*5,0,0,Math.PI);ctx.fill();}
  poly([-18,-206,18,-206,34,-168,26,-140,-26,-140,-34,-168],gold);for(let i=0;i<6;i++)ln(-30+i*2,-178+i*7,30-i*2,-178+i*7,blue,3);
  ell(0,-186,15,19,b);for(let i=0;i<4;i++)ln(-14,-196+i*7,14,-192+i*7,bl,1.5);poly([-20,-206,20,-206,16,-196,-16,-196],gold);ln(-18,-202,18,-202,blue,3);poly([-3,-208,3,-208,0,-222],gold);
  ell(-6,-188,3.5,2.2,'#ffb02a');ell(6,-188,3.5,2.2,'#ffb02a');glow(0,-188,18,'255,176,42',0.3);ctx.fillStyle=gold;ctx.fillRect(-3,-170,6,14);
  arm(24,-150,P.near,b,11);circ(P.near[0],P.near[1],6,b);return P.near;},
lab(o){const P=pose(o),coat='#f2f2ea',skin='#f0d0b0';
  legs(o,'#3a3a44',11,[11,5],'#4a2a1a');
  poly([-26,-158,26,-158,30,-40,6,-40,0,-120,-6,-40,-30,-40],coat,'#c8c8c0',1.5);poly([-8,-158,8,-158,4,-92,-4,-92],'#4a8a3a');poly([-3,-156,3,-156,4,-114,0,-106,-4,-114],'#7a1a2a');
  ell(18,-70,6,4,'#7dff6a');ell(-20,-96,4,3,'#7dff6a');
  const f=P.far;poly([f[0]-4,f[1]-22,f[0]+4,f[1]-22,f[0]+4,f[1]-12,f[0]+12,f[1]+4,f[0]-12,f[1]+4,f[0]-4,f[1]-12],'rgba(220,255,220,0.55)','#cfe',1.5);ell(f[0],f[1]-2,10,5,'#7dff6a');
  const bb=(o.t*1.3)%1;ctx.globalAlpha=1-bb;circ(f[0],f[1]-24-bb*20,3,'#9dff7a');ctx.globalAlpha=1;
  arm(-26,-152,P.far,coat,11);circ(f[0],f[1],6,'#5adf4a');
  ctx.fillStyle=skin;ctx.fillRect(-6,-170,12,12);ell(0,-186,16,19,skin);
  for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/8;circ(Math.cos(a)*20,-192+Math.sin(a)*20,7+R1(i)*4,'#f4f4f4');}circ(-21,-180,8,'#f4f4f4');circ(21,-180,8,'#f4f4f4');
  ctx.fillStyle='#5a3a1a';ctx.fillRect(-17,-203,34,5);ell(-7,-201,6,5,'#ffb02a');ell(7,-201,6,5,'#ffb02a');
  ctx.strokeStyle='#222';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(-6,-186,5,0,7);ctx.stroke();ctx.beginPath();ctx.arc(6,-186,5,0,7);ctx.stroke();circ(-6,-186,1.5,'#222');circ(6,-186,1.5,'#222');
  ctx.fillStyle='#3a1a1a';ctx.beginPath();ctx.ellipse(0,-174,7,4,0,0,Math.PI);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(-5,-174,10,2);
  arm(26,-152,P.near,coat,11);circ(P.near[0],P.near[1],6,'#5adf4a');return P.near;},
hill(o){const P=pose(o),robe='#4b2a6a',rd='#2e1a44',skin='#7fb25a';
  const s=o.walk?Math.sin(o.t*11)*8:0;poly([-14+s,-2,2+s,-2,6+s,-9,-10+s,-9],'#111');poly([14-s,-2,-2-s,-2,-6-s,-9,10-s,-9],'#111');
  poly([-22,-158,22,-158,40,-6,-40,-6],robe);poly([-40,-6,-26,-16,-14,-6,0,-16,14,-6,26,-16,40,-6],rd);ctx.fillStyle='#1a1020';ctx.fillRect(-21,-100,42,6);ctx.fillStyle='#e8b83a';ctx.fillRect(-5,-101,10,8);
  const f=P.far;ln(f[0]+6,f[1]-80,f[0]-6,f[1]+70,'#6a4a2a',5);poly([f[0]-6,f[1]+60,f[0]-20,f[1]+104,f[0]+8,f[1]+106,f[0]+2,f[1]+60],'#c9a24a');
  arm(-22,-150,P.far,robe,12);circ(f[0],f[1],6,skin);
  poly([-18,-196,18,-196,22,-150,-22,-150],'#111');ell(0,-184,15,18,skin);poly([-2,-190,14,-176,2,-178],mix(skin,'#000000',0.15));circ(9,-180,2,'#5a8a3a');
  circ(-6,-188,2.2,'#111');circ(6,-188,2.2,'#111');ctx.strokeStyle='#2a3a1a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-176,6,0.2,Math.PI-0.2);ctx.stroke();
  ell(0,-200,34,7,'#111');poly([-17,-202,17,-202,12,-236,26,-252,4,-244,-6,-228],'#111');ctx.fillStyle='#7a3aaa';ctx.fillRect(-16,-210,32,7);ctx.fillStyle='#e8b83a';ctx.fillRect(-5,-211,10,9);ctx.fillStyle='#111';ctx.fillRect(-2,-209,4,5);
  arm(22,-150,P.near,robe,12);circ(P.near[0],P.near[1],6,skin);return P.near;},
patch(o){const P=pose(o),coat='#1d2435',cape='#0f1320';
  poly([-26,-160,-48,-10,48,-10,26,-160],cape);
  const [s,l,r]=legs(o,'#5a5a62',12,[13,6],'#0a0a0a');ctx.fillStyle='#0a0a0a';ctx.fillRect(-20+s,-40-l,14,38);ctx.fillRect(6-s,-40-r,14,38);
  poly([-26,-160,26,-160,30,-46,-30,-46],coat);ln(0,-158,0,-50,'#0a0d18',2);for(let i=0;i<5;i++)circ(-6,-148+i*20,2.5,'#c9a24a');
  arm(-26,-152,P.far,coat,11);circ(P.far[0],P.far[1],6,'#2a2a2a');pumpkin(P.far[0],P.far[1]+16,17,true,o.t);
  poly([-20,-160,20,-160,14,-150,-14,-150],'#e8e4d8');poly([-26,-166,-10,-158,-16,-178],coat);poly([26,-166,10,-158,16,-178],coat);ell(0,-162,12,5,'#050505');
  for(let i=0;i<4;i++){const k=(o.t*0.5+i*0.25)%1;ctx.globalAlpha=(1-k)*0.5;ell(Math.sin(o.t*2+i)*6,-168-k*40,6+k*10,4+k*6,'#ffb46a');}ctx.globalAlpha=1;
  arm(26,-152,P.near,coat,11);circ(P.near[0],P.near[1],6,'#2a2a2a');return P.near;},
harbor(o){const P=pose(o),g='#a8ffe6',gd='#5adbbf',coat='#2a8a7a',gold='#e8f8a0',fy=-10+Math.sin(o.t*2)*6;
  ctx.save();ctx.translate(0,fy);ctx.globalAlpha=0.84;glow(0,-110,130,'140,255,220',0.2);
  const [s,l,r]=legs(o,gd,12,null);ln(13-s,-30-r,13-s,-2-r,'#8a7a5a',7);ell(-15+s,-4-l,12,6,'#1f5a50');
  poly([-26,-158,26,-158,32,-40,-32,-40],coat);ln(-20,-156,-26,-42,gold,3);ln(20,-156,26,-42,gold,3);poly([-8,-158,8,-158,0,-130],g);ctx.fillStyle='#1f5a50';ctx.fillRect(-26,-100,52,6);
  arm(-26,-150,P.far,coat,11);const f=P.far;ctx.strokeStyle='#d8e4e8';ctx.lineWidth=3;ctx.beginPath();ctx.arc(f[0],f[1]+8,7,Math.PI*0.2,Math.PI*1.4);ctx.stroke();ctx.fillStyle=gd;ctx.fillRect(f[0]-4,f[1]-4,8,8);
  ell(0,-186,16,19,g);poly([-14,-182,14,-182,10,-160,0,-152,-10,-160],gd);ell(-6,-190,4,4.5,'#0a3a30');ell(6,-190,4,4.5,'#0a3a30');circ(-6,-190,1.5,'#d8fff0');circ(6,-190,1.5,'#d8fff0');
  poly([-30,-200,30,-200,22,-214,0,-224,-22,-214],'#173a34');poly([-30,-200,-38,-213,-22,-212],'#173a34');poly([30,-200,38,-213,22,-212],'#173a34');ln(-28,-201,28,-201,gold,2);circ(0,-211,3,'#d8fff0');
  arm(26,-150,P.near,coat,11);circ(P.near[0],P.near[1],6,g);ctx.restore();return [P.near[0],P.near[1]+fy];},
carnival(o){const P=pose(o),red='#b3122e',bone='#efe6cf';
  poly([-22,-110,-34,-40,-14,-60],red);poly([22,-110,34,-40,14,-60],red);
  const [s,l,r]=legs(o,'#f2f2ea',12,[12,6],'#111');ctx.fillStyle='#111';ctx.fillRect(-20+s,-34-l,14,32);ctx.fillRect(6-s,-34-r,14,32);
  poly([-24,-158,24,-158,22,-100,-22,-100],red);poly([-10,-158,10,-158,6,-118,-6,-118],'#f2f2ea');poly([-10,-158,-4,-158,-14,-120,-22,-130],'#111');poly([10,-158,4,-158,14,-120,22,-130],'#111');
  poly([-8,-160,0,-155,8,-160,8,-150,0,-155,-8,-150],'#111');for(let i=0;i<3;i++){circ(-14,-130+i*10,2.5,'#e8b83a');circ(14,-130+i*10,2.5,'#e8b83a');}
  const f=P.far;ln(f[0],f[1]-40,f[0],f[1]+60,'#111',4);circ(f[0],f[1]-42,5,'#e8b83a');
  arm(-24,-150,P.far,red,11);bony(f);
  ctx.fillStyle=bone;ctx.fillRect(-4,-170,8,12);ell(0,-186,16,19,bone);ell(-6,-190,5,5.5,'#111');ell(6,-190,5,5.5,'#111');circ(-6,-190,1.5,'#ffd23a');circ(6,-190,1.5,'#ffd23a');poly([0,-184,-3,-178,3,-178],'#111');
  ctx.fillStyle=bone;ctx.fillRect(-9,-174,18,6);for(let i=-6;i<=6;i+=4)ln(i,-174,i,-168,'#111',1);
  ell(0,-202,24,5,'#111');ctx.fillStyle='#111';ctx.fillRect(-15,-244,30,42);ctx.fillStyle=red;ctx.fillRect(-15,-212,30,7);
  arm(24,-150,P.near,red,11);bony(P.near);return P.near;}
};
// draw a host at x,y (feet), scale s, facing dir (+1 the near arm points right); returns the near hand in screen space
function host(id,x,y,s,o){const dir=o.dir||1;ctx.save();ctx.translate(x,y);ctx.scale(s*dir,s);
  ctx.fillStyle='rgba(0,0,0,0.35)';ctx.beginPath();ctx.ellipse(0,0,42,9,0,0,7);ctx.fill();
  const h=HOSTS[id](o);ctx.restore();return [x+h[0]*s*dir,y+h[1]*s];}

// ---------- the shows ----------
const LIST=[
  {id:'classic'},
  {id:'crypt',place:'THE CRYPT',host:'COUNT DRACULA',gag:'hypno',crew:['Cape Pressing','Batty McFlap'],note:['Count Dracula appears courtesy of the Transylvania Tourism Board.','Garlic-free set, as requested.']},
  {id:'woods',place:'THE FULL MOON CLEARING',host:'WOLFGANG THE WEREWOLF',gag:'fur',crew:['Flea Control','Dr. Dander'],note:['Wolfgang appears courtesy of the Full Moon Talent Agency.','Please do not throw sticks.']},
  {id:'bayou',place:'THE BAYOU',host:'THE BOG MONSTER',gag:'slime',crew:['Slime Mopping','Swampy Joe'],note:['The Bog Monster appears courtesy of the Bayou Board of Tourism.','Wipe your feet.']},
  {id:'tomb',place:'THE PYRAMIDS',host:'PHARAOH TUT-TUT',gag:'wrap',crew:['Linen Supply','Wrap Stars Inc.'],note:['Pharaoh Tut-Tut appears courtesy of the Afterlife Museum.','Curse included at no extra cost.']},
  {id:'lab',place:'THE LAB',host:'DR. VOLTZ',gag:'zap',crew:['Lightning Wrangler','Sparky Ohmsworth'],note:['Dr. Voltz appears courtesy of the Unlicensed Science Guild.','Do not lick the coils.']},
  {id:'hill',place:'WITCH HILL',host:'HAGATHA THE WITCH',gag:'frog',crew:['Cauldron Stirring','Bubbles Toil'],note:['Hagatha appears courtesy of the Broomstick Commuters Union.','All frogs turned back. Eventually.']},
  {id:'patch',place:'THE PUMPKIN PATCH',host:'THE HEADLESS HORSEMAN',gag:'pumpkin',crew:['Head Search (Lost & Found)','Ichabod Looksworth'],note:['The Horseman appears courtesy of Sleepy Hollow Stables.','He could not be reached for comment. Or a head.']},
  {id:'harbor',place:'GHOST HARBOR',host:'CAPTAIN BONESWORTH',gag:'ghost',crew:['Fog Machine','Misty Brine'],note:['Captain Bonesworth appears courtesy of Davy Jones\' Locker Room.','No pulse. No problem.']},
  {id:'carnival',place:'THE DEAD CARNIVAL',host:'RINGMASTER RATTLES',gag:'clown',crew:['Big Top Sweeping','Rusty Ferris'],note:['Ringmaster Rattles appears courtesy of the Bone-Afide Circus.','All rides closed. Forever.']}];
function pick(){const m=/[?&]show=([a-z]+)/.exec(qs());if(m){const f=LIST.find(s=>s.id===m[1]);if(f)return f;}
  const last=typeof store!=='undefined'?store.get('rotball_lastshow',null):null,pool=LIST.filter(s=>s.id!==last),th=pool[Math.floor(Math.random()*pool.length)];
  if(typeof store!=='undefined')store.set('rotball_lastshow',th.id);return th;}
const themed=th=>!!(th&&HOSTS[th.id]);

// ---------- the host's award gag on the second winner (in place of the Medusa's stone stare) ----------
function tint(S,col,k){const o={};for(const key in S){const v=S[key];o[key]=(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))?mix(v,col,k):v;}return o;}
const GAGS={
  hypno:{award:['BEST STARING CONTEST','Looked into the Count\'s eyes. Still looking.'],cap:'HYPNOTIZED WITH GRATITUDE',sfx:'ooh',col:'#c89aff',rgb:'200,150,255',frozen:true,tint:S=>tint(S,'#b89ad8',0.35),
    over(x,y,z,t,k,hy){for(const s of [-1,1]){ctx.save();ctx.translate(x+s*z*0.06,hy);ctx.rotate(t*8*s);ctx.strokeStyle='#d8b0ff';ctx.lineWidth=2;ctx.beginPath();for(let a=0;a<12;a+=0.3){const r=a*0.65;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.stroke();ctx.restore();}
      for(let i=0;i<3;i++){const u=(t*0.6+i/3)%1;ctx.globalAlpha=1-u;txt('z',x+z*0.2+u*20,hy-z*0.15-u*40,Math.round(14+u*10)+'px Bangers, Arial','#e8d8ff');}ctx.globalAlpha=1;}},
  fur:{award:['MOST LIKELY TO GET FLEAS','Shook paws with the host. Now sheds.'],cap:'FURRY WITH GRATITUDE',sfx:'snarl',col:'#c49a6a',rgb:'200,150,100',tint:S=>tint(S,'#7a5536',0.45),
    over(x,y,z,t,k,hy){for(let i=0;i<22;i++){const a=R1(i)*Math.PI*2,px=x+Math.cos(a)*z*(0.16+R1(i*2)*0.06),py=y-z*0.42+Math.sin(a)*z*0.32;ln(px,py,px+Math.cos(a)*7,py+Math.sin(a)*7,'#6b4a2e',3);}
      poly([x-z*0.12,hy-z*0.08,x-z*0.15,hy-z*0.24,x-z*0.03,hy-z*0.12],'#6b4a2e');poly([x+z*0.12,hy-z*0.08,x+z*0.15,hy-z*0.24,x+z*0.03,hy-z*0.12],'#6b4a2e');}},
  slime:{award:['CLEANEST UNIFORM','It was. For about two seconds.'],cap:'SLIMED WITH GRATITUDE',sfx:'splat',col:'#9dff57',rgb:'160,255,90',tint:S=>tint(S,'#6fbf3a',0.35),
    over(x,y,z,t,k,hy){ell(x,hy-z*0.1,z*0.17,z*0.08,'#7ddf3a');for(let i=0;i<6;i++){const dx=x-z*0.18+i*z*0.07,len=z*(0.1+R1(i)*0.3)+Math.min(1,k)*10;ctx.fillStyle='#7ddf3a';ctx.fillRect(dx-3,hy-z*0.1,6,len);circ(dx,hy-z*0.1+len,4,'#7ddf3a');}
      ell(x,y+2,z*0.3,z*0.06,'rgba(125,223,58,0.8)');}},
  wrap:{award:['BEST DRESSED','Now in 100% ancient linen.'],cap:'WRAPPED WITH GRATITUDE',sfx:'groan',col:'#f2ead2',rgb:'255,240,210',frozen:true,tint:S=>tint(S,'#e7dcc0',0.6),
    over(x,y,z,t,k,hy){for(let i=0;i<9;i++){const yy=y-z*0.08-i*z*0.085;ln(x-z*0.2,yy,x+z*0.2,yy-z*0.04,'#efe6cf',6);ln(x-z*0.2,yy+2,x+z*0.2,yy-z*0.04+2,'#b8a888',1);}
      limb(x+z*0.18,y-z*0.5,x+z*0.35,y-z*0.45+Math.sin(t*5)*6,x+z*0.42,y-z*0.3+Math.sin(t*5)*8,'#efe6cf',6);}},
  zap:{award:['MOST ELECTRIFYING PLAYER','Was told to hold still. Did not help.'],cap:'SHOCKED WITH GRATITUDE',sfx:'burst',col:'#fff36a',rgb:'255,240,120',frozen:true,tint:S=>tint(S,Math.sin((typeof time!=='undefined'?time:0)*30)>0?'#fff8b0':'#8a8a70',0.3),
    over(x,y,z,t,k,hy){for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*0.28;ln(x+Math.cos(a)*z*0.1,hy+Math.sin(a)*z*0.1,x+Math.cos(a)*z*0.22,hy+Math.sin(a)*z*0.22,'#2a2a2a',3);}
      if(Math.sin(t*20)>-0.2)for(let b=0;b<3;b++){let px=x+(R1(b+Math.floor(t*10))-0.5)*z*0.6,py=y-z*0.9;ctx.strokeStyle='#fff36a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(px,py);for(let s=0;s<4;s++){px+=(R1(s*3+b+Math.floor(t*10))-0.5)*24;py+=z*0.12;ctx.lineTo(px,py);}ctx.stroke();}
      for(let i=0;i<3;i++){const u=(t*0.5+i/3)%1;ctx.globalAlpha=(1-u)*0.5;circ(x+Math.sin(i*2+t)*10,hy-z*0.25-u*40,6+u*10,'#6a6a6a');}ctx.globalAlpha=1;}},
  frog:{award:['MOST CHARMING','Hagatha took that literally.'],cap:'RIBBITED WITH GRATITUDE',sfx:'laughc',col:'#9dff57',rgb:'160,255,90',
    replace(x,y,z,t,k,S){const hop=Math.pow(Math.max(0,Math.sin(t*3)),8)*24,by=y-hop;ell(x,y+2,z*0.26,z*0.06,'rgba(0,0,0,0.35)');
      ell(x-z*0.2,by-z*0.06,z*0.12,z*0.06,'#3f8a2a');ell(x+z*0.2,by-z*0.06,z*0.12,z*0.06,'#3f8a2a');ell(x,by-z*0.2,z*0.26,z*0.2,'#5fb83a');ell(x,by-z*0.15,z*0.18,z*0.12,'#c8e89a');
      for(const s of [-1,1]){circ(x+s*z*0.12,by-z*0.4,z*0.08,'#5fb83a');circ(x+s*z*0.12,by-z*0.41,z*0.055,'#fff');circ(x+s*z*0.12,by-z*0.41,z*0.028,'#111');}
      ctx.strokeStyle='#2a5a1a';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,by-z*0.3,z*0.12,0.2,Math.PI-0.2);ctx.stroke();
      ctx.fillStyle=S.helmet||'#5a2388';ctx.beginPath();ctx.ellipse(x,by-z*0.47,z*0.13,z*0.07,0,Math.PI,0);ctx.fill();
      if(Math.sin(t*1.6)>0.4)txt('RIBBIT!',x+z*0.35,by-z*0.5,'18px Bangers, Arial','#c8ff9a','#1a2a0a',4);return by-z*0.5;}},
  pumpkin:{award:['BEST HEAD ON THE SHOULDERS','The Horseman borrowed it. Left a pumpkin.'],cap:'GOURD WITH GRATITUDE',sfx:'laugh',col:'#ff9a2a',rgb:'255,160,60',head0:true,
    over(x,y,z,t,k,hy){pumpkin(x,hy+z*0.02,z*0.15,true,t);}},
  ghost:{award:['MOST TEAM SPIRIT','Now it is all spirit.'],cap:'GHOSTED WITH GRATITUDE',sfx:'ghost',col:'#a8ffe6',rgb:'160,255,230',alpha:0.5,float:true,tint:S=>tint(S,'#c8f4ff',0.65),
    over(x,y,z,t,k,hy){glow(x,y-z*0.45,z*0.6,'160,255,230',0.25);}},
  clown:{award:['FUNNIEST FUMBLE','The Ringmaster offered a new job.'],cap:'CLOWNED WITH GRATITUDE',sfx:'laughc',col:'#ff4a6a',rgb:'255,120,160',
    over(x,y,z,t,k,hy){const cols=['#ff4a6a','#ffd23a','#4ad8ff','#9dff57','#b06aff'],ny=y-z*0.62;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;poly([x,ny,x+Math.cos(a)*z*0.17,ny+Math.sin(a)*z*0.05,x+Math.cos(a+0.39)*z*0.17,ny+Math.sin(a+0.39)*z*0.05],i%2?'#ff4a6a':'#fff');}
      for(let i=0;i<10;i++){const a=Math.PI+0.2+i*(Math.PI-0.4)/9;circ(x+Math.cos(a)*z*0.17,hy-z*0.02+Math.sin(a)*z*0.15,z*0.06,cols[i%5]);}circ(x,hy+z*0.03,z*0.04,'#ff1a3a');}}};
// the host's spell flying from the hand to the winner (k: 0 to 1.4 across the moment)
function cast(g,hx,hy,tx,ty,k){const G=GAGS[g];if(!G||k<=0||k>=1.4)return;const tm=typeof time!=='undefined'?time:0;ctx.save();
  if(g==='pumpkin'){if(k<1){const x=hx+(tx-hx)*k,y=hy+(ty-hy)*k-Math.sin(k*Math.PI)*80;pumpkin(x,y,12,true,tm);}}
  else if(g==='zap'){if(k<1){ctx.strokeStyle='#fff36a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(hx,hy);for(let i=1;i<=8;i++){const u=i/8,j=i<8?1:0;ctx.lineTo(hx+(tx-hx)*u+j*(R1(i+Math.floor(tm*20))-0.5)*30,hy+(ty-hy)*u+j*(R1(i*3+Math.floor(tm*20))-0.5)*30);}ctx.stroke();}}
  else{for(let i=0;i<14;i++){const u=(k*1.6+i/14)%1;if(u>k*1.2)continue;ctx.globalAlpha=0.85;circ(hx+(tx-hx)*u,hy+(ty-hy)*u+Math.sin(u*Math.PI*3+i)*14,4+R1(i)*3,g==='clown'?['#ff4a6a','#ffd23a','#4ad8ff','#9dff57'][i%4]:G.col);}ctx.globalAlpha=1;}
  if(k>0.75){const f=Math.max(0,1-Math.abs(k-1)/0.4);glow(tx,ty,90,G.rgb,0.6*f);ctx.globalAlpha=f;ctx.strokeStyle=G.col;ctx.lineWidth=4;ctx.beginPath();ctx.arc(tx,ty,30+(k-0.75)*120,0,7);ctx.stroke();ctx.globalAlpha=1;}
  ctx.restore();}

// ---------- halftime acts ----------
function actsPick(){const m=/[?&]acts=([a-z,]*)/.exec(qs());if(m)return m[1].split(',').filter(a=>['singer','para','tshirt'].includes(a));
  const all=['singer','para','tshirt'].sort(()=>Math.random()-0.5);return all.slice(0,Math.random()<0.6?1:2);}
function actsStart(){const T=HS.T;HS.acts={};HS.ac=0;HS.fog=[];HS.shirts=[];HS.catches=[];if(!T)return;
  for(const a of actsPick()){
    if(a==='singer')HS.acts.singer={x:548,y:566};
    if(a==='para'){const team=Math.random()<0.5?0:1,dur=6,span=Math.max(0.5,T.final-T.a0-dur-2);
      HS.acts.para={at:T.a0+1+Math.random()*Math.min(span,12),dur,team,cheer:Math.random()<0.5,x0:team?560:160,x1:250+Math.random()*220,yl:722,
        col:['#b06aff','#3ad66a','#ff8a2a','#ff4fa3','#3ad6ff'][Math.floor(Math.random()*5)],puff:0,landed:false,ph:Math.random()*6};}
    if(a==='tshirt')HS.acts.tshirt={from:T.a0+1.2,to:T.final-0.8,sh:[0,1].map(side=>({side,x:side?596:124,y:1120,next:T.a0+1.4+side*0.9,kick:0,aim:side?-0.6:-2.5}))};}}
const shirtAt=(s,t)=>{const u=Math.min(1,Math.max(0,(t-s.t0)/s.dur));return {u,x:s.x0+(s.x1-s.x0)*u,y:s.y0+(s.y1-s.y0)*u-Math.sin(u*Math.PI)*s.h};};
const paraAt=(P,t)=>{const u=Math.min(1,Math.max(0,(t-P.at)/P.dur));return {u,x:P.x0+(P.x1-P.x0)*u+Math.sin(u*7+P.ph)*30*(1-u),y:(HUD-130)+(P.yl-(HUD-130))*u};};
function actsUpdate(dt){if(!HS.acts)return;HS.ac=(HS.ac||0)+dt;const t=HS.ac,A=HS.acts,show=HS.ph==='show';
  const P=A.para;if(P){const u=(t-P.at)/P.dur;
    if(u>0&&u<1){if(!P.said){P.said=1;hsSay('ooh',0.55,0);}P.puff-=dt;if(P.puff<=0){P.puff=0.045;const p=paraAt(P,t);HS.fog.push({x:p.x+(Math.random()-0.5)*6,y:p.y-14,r:8,vr:9+Math.random()*6,vx:(Math.random()-0.5)*8,vy:-4,l:8+Math.random()*2,L:10,c:P.col});}}
    if(u>=1&&!P.landed){P.landed=true;hsSay('cheer_td',0.6,(P.x1-360)/400);
      for(let i=0;i<16;i++){const a=i/16*Math.PI*2;HS.fog.push({x:P.x1+Math.cos(a)*20,y:P.yl-10+Math.sin(a)*8,r:20,vr:14+Math.random()*10,vx:Math.cos(a)*(18+Math.random()*16),vy:Math.sin(a)*6,l:8+Math.random()*4,L:12,c:P.col});}}}
  const S=A.tshirt;if(S){for(const sh of S.sh){if(show&&t>=S.from&&t<S.to&&t>=sh.next){sh.next=t+1.5+Math.random()*1.3;sh.kick=1;
      const r=2+Math.floor(Math.random()*27),c=Math.floor(Math.random()*3),fx=(sh.side?W-104:0)+20+c*30+(r%2)*9,fy=HUD+26+r*36,x0=sh.x+Math.cos(sh.aim)*30,y0=sh.y-66+Math.sin(sh.aim)*30,d=Math.hypot(fx-x0,fy-y0);
      sh.aim=Math.atan2(fy-y0,fx-x0);HS.shirts.push({side:sh.side,r,c,x0,y0,x1:fx,y1:fy-18,t0:t,dur:0.7+d/650,h:40+d*0.3,rot:Math.random()*6,team:sh.side});
      hsSay('burst',0.3,sh.side?0.7:-0.7);for(let i=0;i<6;i++)HS.fx.push({x:x0,y:y0,vx:Math.cos(sh.aim)*80+(Math.random()-0.5)*60,vy:Math.sin(sh.aim)*80+(Math.random()-0.5)*60,l:0.4,L:0.4,c:'#e8e8e8',g:-20,drag:0.85});}
    sh.kick=Math.max(0,sh.kick-dt*4);}}
  for(const s of HS.shirts)if(t-s.t0>=s.dur&&!s.done){s.done=true;HS.catches.push({side:s.side,r:s.r,c:s.c,t0:t,team:s.team});hsSay('cheer_small',0.5,s.side?0.8:-0.8);}
  HS.shirts=HS.shirts.filter(s=>!s.done);HS.catches=HS.catches.filter(c=>t-c.t0<3.4);
  for(const f of HS.fog){f.l-=dt;f.r+=f.vr*dt;f.vr*=Math.pow(0.85,dt);f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=Math.pow(0.7,dt);}HS.fog=HS.fog.filter(f=>f.l>0);if(HS.fog.length>400)HS.fog.splice(0,HS.fog.length-400);}
function tee(S){poly([-5,-7,5,-7,10,-4,8,0,5,-1,5,8,-5,8,-5,-1,-8,0,-10,-4],S.jersey,'#1b1a17',1.2);ctx.fillStyle=S.trim;ctx.fillRect(-5,1,10,2);}
// a fan in the stands near an incoming T-shirt goes wild reaching for it; the one who catches it is the happiest zombie alive
function fan(side,r,c,fx,fy){if(!HS.acts||!HS.acts.tshirt)return null;const t=HS.ac||0;
  for(const C of HS.catches)if(C.side===side&&C.r===r&&C.c===c){const k=t-C.t0;return {jump:14+Math.abs(Math.sin(k*9))*22,star:k,team:C.team,side};}
  let best=0,bx=0,by=0;for(const s of HS.shirts){if(s.side!==side)continue;const d=Math.hypot(fx-s.x1,fy-(s.y1+18));if(d>96)continue;const p=shirtAt(s,t),h=(1-d/96)*(0.35+0.65*p.u);if(h>best){best=h;bx=p.x;by=p.y;}}
  return best>0?{jump:best*(10+Math.abs(Math.sin(t*17+r*1.3+c))*18),reach:[bx,by],hyper:best,side}:null;}
function fanAfter(F,fx,fy){if(F.star==null)return;const k=F.star,S=STYLE_OF(F.team);
  glow(fx,fy,34,'255,240,120',0.5*Math.max(0,1-k/3.4));ctx.strokeStyle=`rgba(255,240,120,${Math.max(0,1-k/1.2)})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(fx,fy,10+k*40,0,7);ctx.stroke();
  ctx.save();ctx.translate(fx,fy-22+Math.sin(k*10)*3);ctx.rotate(Math.sin(k*12)*0.5);ctx.scale(1.4,1.4);tee(S);ctx.restore();
  if(k<1.8){ctx.save();ctx.globalAlpha=Math.min(1,(1.8-k)*2);const tx=F.side?Math.max(W-68,Math.min(W-36,fx)):Math.max(36,Math.min(68,fx));txt('GOT IT!',tx,fy-40-k*10,'18px Bangers, Arial','#ffe14a','#1b0d05',4);ctx.restore();}}
function drawShirt(s,t){const p=shirtAt(s,t),sc=1+Math.sin(p.u*Math.PI)*0.8;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(s.rot+t*9);ctx.scale(sc,sc);tee(STYLE_OF(s.team));ctx.restore();}
function drawShooter(sh,t,ex){const A=HS.acts.tshirt;let y=sh.y,run=false,view='side';const flip=sh.side===0;
  const k0=t-(A.from-1.6);if(k0<0)return;if(k0<1.4){y=sh.y+(1-ease(k0/1.4))*420;run=true;}
  if(HS.ph==='exit'){const k=Math.max(0,ex-0.2);y=sh.y+k*k*200+k*80;run=true;if(y>H+120)return;}
  ctx.save();ctx.translate(sh.x,y);drawCheerleader(ctx,96,sh.side,cheerSquad(sh.side)[2],{view,flip,phase:t*9,speed:run?0.7:0.2,limbs:{la:1,ra:1,ll:1,rl:1,head:1},pose:run?'run':'stand',up:false,bob:0});ctx.restore();
  const a=sh.aim,kb=sh.kick*8,S=STYLE_OF(sh.side);ctx.save();ctx.translate(sh.x+(sh.side?8:-8)-Math.cos(a)*kb,y-66-Math.sin(a)*kb);ctx.rotate(a);
  ctx.fillStyle='#4a4e58';ctx.fillRect(-16,-7,46,14);ctx.fillStyle=S.trim;ctx.fillRect(-10,-8,10,16);ctx.fillStyle='#2a2c32';ctx.fillRect(28,-9,6,18);ctx.strokeStyle='#1b1a17';ctx.lineWidth=2;ctx.strokeRect(-16,-7,46,14);ctx.restore();}
function drawPara(P,t,ex){const p=paraAt(P,t);let x=p.x,y=p.y,view='front',flip=false,run=false;
  if(HS.ph==='exit'&&P.landed){const k=Math.max(0,ex-0.4),d=P.x1<360?-1:1;x=P.x1+d*(k*k*150+k*110);view='side';flip=d<0;run=true;if(x<-80||x>W+80)return;}
  const S=STYLE_OF(P.team),panels=(cx,cy,rx,ry)=>{for(let i=0;i<6;i++){const a0=Math.PI+i*Math.PI/6;ctx.beginPath();ctx.moveTo(cx,cy);ctx.ellipse(cx,cy,rx,ry,0,a0,a0+Math.PI/6);ctx.closePath();ctx.fillStyle=i%2?S.jersey:S.trim;ctx.fill();}};
  if(!P.landed){ctx.save();ctx.translate(x,y-150);ctx.rotate(Math.sin(t*2+P.ph)*0.08);panels(0,0,78,48);ctx.strokeStyle='#1b1a17';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,78,48,0,Math.PI,0);ctx.stroke();
    ctx.strokeStyle='rgba(30,30,30,0.7)';ctx.lineWidth=1.2;for(const f of [-78,-40,0,40,78]){ctx.beginPath();ctx.moveTo(f,0);ctx.lineTo(f*0.12,100);ctx.stroke();}ctx.restore();}
  else{const k=Math.min(1,(t-(P.at+P.dur))/1.2);ctx.save();ctx.translate(P.x1+36,P.yl-4);ctx.scale(1,Math.max(0.2,1-k*0.8));panels(0,0,64,40);ctx.restore();}
  if(P.cheer){ctx.save();ctx.translate(x,y);drawCheerleader(ctx,80,P.team,cheerSquad(P.team)[1],{view,flip,phase:t*8,speed:run?0.7:0.3,limbs:{la:1,ra:1,ll:1,rl:1,head:1},pose:run?'run':'stand',up:!run,bob:P.landed&&!run?Math.sin(t*10)*5:0});ctx.restore();}
  else drawZombie(ctx,x,y,74,{look:null,team:S,body:'wr',view,flip,phase:t*11,speed:run?0.9:0,limbs:{la:1,ra:1,ll:1,rl:1,head:1},pose:run?'run':'dance',num:'',t:typeof time!=='undefined'?time:0,seed:P.team*7+3,ball:false,
    dj:run?undefined:{sq:0,air:P.landed?Math.abs(Math.sin(t*5))*6:0,la:[2.8,0.1],ra:[2.8,0.1],tilt:0}});}
// Madame Mortis: rises out of the ground, sings every word of the song into her mic, sinks back at the end
function singing(t){let cur=null,next=null;for(const L of HS.lines){for(const w of L.words){if(w.t<=t)cur=w;else{next=w;break;}}if(next)break;}
  if(!cur)return {o:0,long:false};const gap=(next?next.t:cur.t+1.2)-cur.t,k=t-cur.t;if(k>Math.min(gap-0.05,1.6))return {o:0,long:false};return {o:0.45+0.55*Math.abs(Math.sin(k*12)),long:gap>0.9};}
function drawSinger(G,t,ex){const T=HS.T;if(!T)return;let rise=HS.ph==='show'?1-ease((t-0.4)/2.2):ease((ex-0.2)/1.4);rise=Math.max(0,Math.min(1,rise));if(rise>=1)return;
  const show=HS.ph==='show',sg=show&&t>=T.a0&&t<T.fwEnd?singing(t):{o:0,long:false},fin=show&&t>=T.final;
  if(rise>0.02&&rise<0.98&&Math.random()<0.5)HS.fx.push({x:G.x+(Math.random()-0.5)*90,y:G.y-4,vx:(Math.random()-0.5)*160,vy:-120-Math.random()*160,l:0.6,L:0.6,c:'#8a6a42',g:500,drag:0.95,s:4});
  ctx.save();ctx.beginPath();ctx.rect(G.x-170,G.y-440,340,446);ctx.clip();ctx.translate(G.x+Math.sin(t*2.4)*3,G.y+rise*290);ctx.scale(1.1,1.1);
  const skin='#9fc48a',gown='#6a1a7a',gd='#3e0c4a';ell(0,0,48,10,'rgba(0,0,0,0.35)');
  const g=ctx.createLinearGradient(-44,0,44,0);g.addColorStop(0,gd);g.addColorStop(0.5,gown);g.addColorStop(1,gd);ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(-24,-156);ctx.lineTo(24,-156);ctx.quadraticCurveTo(28,-112,18,-62);ctx.quadraticCurveTo(32,-20,48,0);ctx.lineTo(-48,0);ctx.quadraticCurveTo(-32,-20,-18,-62);ctx.quadraticCurveTo(-28,-112,-24,-156);ctx.closePath();ctx.fill();
  for(let i=0;i<18;i++)if(Math.sin(t*6+i*1.9)>0.2){const yy=-14-R1(i*3)*136,w=yy>-62?18+(-yy)*0:22;circ((R1(i)-0.5)*w*2*(yy>-62?1.6+(62+yy)/40:1),yy,1.8,'#ffe8ff');}
  const far=fin?[-46,-228]:sg.long?[-76,-172]:[-30,-104],near=fin?[42,-236]:[16,-188];
  limb(-22,-150,(-22+far[0])/2-8,(-150+far[1])/2+12,far[0],far[1],skin,9);circ(far[0],far[1],5,skin);
  for(let i=0;i<13;i++){const a=Math.PI*0.05+i*Math.PI*0.9/12;circ(Math.cos(a)*34,-150-Math.sin(a)*-6+(i%2)*2,7,i%2?'#ff7ac8':'#ffb0e0');}
  ctx.fillStyle=skin;ctx.fillRect(-6,-176,12,18);ell(0,-194,17,21,skin);
  ell(0,-232,30,40,'#2a1438');ell(-20,-206,10,16,'#2a1438');ell(20,-206,10,16,'#2a1438');ctx.strokeStyle='#e8e0f0';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-8,-266);ctx.quadraticCurveTo(-18,-236,-10,-212);ctx.stroke();
  for(const s of [-1,1]){ctx.fillStyle='#1a0a12';ctx.beginPath();ctx.ellipse(s*7,-196,5,sg.long?1.6:3,0,0,7);ctx.fill();ln(s*7,-199,s*13,-203,'#1a0a12',1.5);}
  ell(0,-181,8,3+sg.o*6,'#c2185b');ell(0,-181,5,1+sg.o*5,'#3a0a1a');
  limb(22,-150,(22+near[0])/2+8,(-150+near[1])/2+14,near[0],near[1],skin,9);
  const mx=near[0]-4,my=near[1]-10;ctx.fillStyle='#1a1a1a';ctx.fillRect(mx-2,my,4,22);circ(mx,my,7,'#2a2a2a');ctx.strokeStyle='#8a8a8a';ctx.lineWidth=1;ctx.beginPath();ctx.arc(mx,my,7,0,7);ctx.stroke();circ(near[0],near[1],5,skin);
  ctx.restore();
  if(sg.o>0.6&&Math.random()<0.08)HS.fx.push({note:true,x:G.x-20,y:G.y-230,vx:-30,vy:-40,l:1.2,L:1.2,c:'#ffe14a',g:0});}
function drawNotes(){for(const p of HS.fx)if(p.note){ctx.globalAlpha=Math.max(0,p.l/p.L);txt('♪',p.x,p.y,'24px Arial','#ffe14a','#1b0d05',3);}ctx.globalAlpha=1;}
function actsDraw(layer){if(!HS.acts)return;const A=HS.acts,t=HS.ac||0,ex=HS.ph==='exit'?HS.ex:0;
  if(layer==='mid'){if(A.singer)drawSinger(A.singer,HS.ph==='show'?HS.t:t,ex);if(A.para&&A.para.landed)drawPara(A.para,t,ex);}
  else if(layer==='front'){for(const f of HS.fog){ctx.globalAlpha=Math.max(0,Math.min(1,f.l/f.L*1.4))*0.16;circ(f.x,f.y,f.r,f.c);}ctx.globalAlpha=1;
    if(A.para&&!A.para.landed&&t>=A.para.at)drawPara(A.para,t,ex);
    if(A.tshirt)for(const sh of A.tshirt.sh)drawShooter(sh,t,ex);
    for(const s of HS.shirts)drawShirt(s,t);}}
function hsHost(t,ex){const th=HS.th;if(!themed(th))return;const T=HS.T;let x=166;const o={t,dir:1,pose:'wave',walk:false};
  if(HS.ph==='show'){const k=t/1.8;if(k<1){x=-80+(166+80)*ease(k);o.walk=true;o.pose='idle';}else if(T&&t>=T.final)o.pose='big';else if(T&&t>=T.a0)o.pose=Math.floor((t-T.a0)/(T.bt*8))%2?'dance':'wave';}
  else{const k=Math.max(0,ex-0.3);x=166-(k*k*120+k*90);o.walk=k>0;o.dir=-1;if(x<-90)return;}
  host(th.id,x,548,0.8,o);}
function cerBackdrop(th,t,S){const R={x0:0,x1:W,top:0,gy:540,k:1.15};PLACES[th.id](R,t);ground(th.id,R,540,S);
  txt('THE ROTTIES',W/2,170,'64px Creepster, Bangers, Arial','#ffd23a','#000',8);txt('LIVE FROM '+th.place,W/2,204,'22px Bangers, Arial','#f5e9ff','#000',5);txt('HOSTED BY '+th.host,W/2,230,'18px Bangers, Arial','#e0d0f0','#000',4);}
function credits(th,base){if(!themed(th))return base;return base.map(c=>c[1]==='The Medusas appear courtesy of the Gorgon Talent Agency.'?['n',th.note[0]]:c[1]==='Eye contact at your own risk.'?['n',th.note[1]]:c[1]==='Snake Wrangler, Medusa Unit'?['r',th.crew[0],th.crew[1]]:c);}
function halfBackdrop(t){const th=HS.th,R={x0:104,x1:W-104,top:HUD,gy:452,k:0.85};PLACES[th.id](R,t);ground(th.id,R,452,580,1);}
return {LIST,pick,themed,host,sign,halfBackdrop,cerBackdrop,credits,GAGS,cast,actsStart,actsUpdate,actsDraw,fan,fanAfter,hsHost,
  feature:()=>HS.acts&&HS.acts.singer?'FEATURING MADAME MORTIS':''};
})();
