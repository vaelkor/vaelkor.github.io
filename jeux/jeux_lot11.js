'use strict';
// Lot 11 : 20 jeux « Adresse sur écran ». Chacun joue sur son appareil (canvas), puis envoie son score à l'hôte.
// Tout est enfermé ici : seuls JEUX et CERVEAU sont complétés.
(()=>{
const W=400, H=560, TAU=Math.PI*2;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
const rng=s=>()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const dSeg=(px,py,x0,y0,x1,y1)=>{ const dx=x1-x0, dy=y1-y0, l=dx*dx+dy*dy, u=l?cl(((px-x0)*dx+(py-y0)*dy)/l,0,1):0; return Math.hypot(px-x0-u*dx,py-y0-u*dy); };
const dRect=(px,py,m)=>Math.hypot(px-cl(px,m.x,m.x+m.w),py-cl(py,m.y,m.y+m.h));
const ecart=(a,b)=>{ const d=((a-b)%TAU+TAU)%TAU; return Math.min(d,TAU-d); };

/* ---------- Dessin ---------- */
const rond=(x,X,Y,r,c)=>{ x.beginPath(); x.arc(X,Y,Math.max(0,r),0,TAU); x.fillStyle=c; x.fill(); };
const ecrit=(x,t,X,Y,px=20,c='#fff',al='center')=>{ x.font=`bold ${px}px system-ui,"Segoe UI",sans-serif`; x.textAlign=al; x.textBaseline='middle'; x.lineWidth=4; x.strokeStyle='rgba(0,0,0,.45)'; x.strokeText(t,X,Y); x.fillStyle=c; x.fillText(t,X,Y); };
const emo=(x,e,X,Y,px)=>{ x.font=`${px}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#000'; x.fillText(e,X,Y); };
const fond=(x,a,b)=>{ const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,a); g.addColorStop(1,b); x.fillStyle=g; x.fillRect(0,0,W,H); };
const pave=(x,X,Y,w,h,r,c)=>{ x.beginPath(); if(x.roundRect) x.roundRect(X,Y,w,h,r); else x.rect(X,Y,w,h); x.fillStyle=c; x.fill(); };
const dire=(w,t,c='#ffd60a',y=230)=>{ w.msg=[t,w.t,c,y]; };

/* ---------- Petits sons (créés au premier toucher) ---------- */
const son={c:null,
 init(){ if(this.c||robot) return; try{ this.c=new (window.AudioContext||window.webkitAudioContext)(); }catch{} },
 bip(f=440,d=.08,v=.06,type='sine'){ const c=this.c; if(!c||c.state!=='running') return; try{ const o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.value=f; g.gain.setValueAtTime(v,c.currentTime); g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+d); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime+d+.03); }catch{} }};

/* ---------- Commandes : doigt, souris, clavier ---------- */
const MOT={};
const I={x:null,y:null,down:false,pid:null,typ:'',sx:0,sy:0,st:0,trait:0,taps:[],ups:[],swipes:[],segs:[],kt:[],kx:0,ky:0};
const vider=()=>{ I.taps.length=I.ups.length=I.swipes.length=I.segs.length=I.kt.length=0; };
const enJeu=()=>!!(S&&MOT[S.jeu]&&S.p==='go'&&$('b1c'));
const coord=e=>{ const c=$('b1c'); if(!c) return null; const r=c.getBoundingClientRect(); if(!r.width) return null; return [(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]; };
document.addEventListener('pointerdown',e=>{ if(e.target?.id!=='b1c'||!enJeu()) return; e.preventDefault(); try{ e.target.setPointerCapture(e.pointerId); }catch{} const p=coord(e); if(!p) return;
 [I.x,I.y]=p; I.down=true; I.pid=e.pointerId; I.typ=e.pointerType; I.sx=p[0]; I.sy=p[1]; I.st=performance.now(); I.trait++; I.taps.push({x:p[0],y:p[1]}); son.init(); son.c?.resume?.(); },{passive:false});
document.addEventListener('pointermove',e=>{ if(!enJeu()) return; if(I.down&&e.pointerId!==I.pid) return; if(!I.down&&e.pointerType!=='mouse') return; const p=coord(e); if(!p) return;
 if(I.down&&I.x!=null) I.segs.push([I.x,I.y,p[0],p[1]]); [I.x,I.y]=p; I.typ=e.pointerType; });
const lacher=e=>{ if(!I.down||e.pointerId!==I.pid) return; const p=coord(e)||[I.x,I.y]; [I.x,I.y]=p; I.down=false; I.ups.push({x:p[0],y:p[1]}); I.swipes.push({x0:I.sx,y0:I.sy,x1:p[0],y1:p[1],dt:(performance.now()-I.st)/1000}); };
document.addEventListener('pointerup',lacher); document.addEventListener('pointercancel',lacher);
const KX={ArrowLeft:-1,ArrowRight:1,KeyA:-1,KeyQ:-1,KeyD:1}, KY={ArrowUp:-1,ArrowDown:1,KeyW:-1,KeyZ:-1,KeyS:1}, VOIE={ArrowLeft:0,ArrowDown:1,ArrowUp:1,ArrowRight:2}, tenu={};
const majK=()=>{ I.kx=cl(Object.keys(tenu).reduce((s,c)=>s+(KX[c]||0),0),-1,1); I.ky=cl(Object.keys(tenu).reduce((s,c)=>s+(KY[c]||0),0),-1,1); };
document.addEventListener('keydown',e=>{ const c=e.code; if(!enJeu()||e.target?.closest?.('input,textarea')||e.ctrlKey||e.metaKey||e.altKey) return;
 if(c!=='Space'&&c!=='Enter'&&!(c in KX)&&!(c in KY)) return; e.preventDefault(); if(e.repeat) return; tenu[c]=1; majK();
 if(c==='Space'||c==='Enter'){ const x=I.x??200, y=I.y??300; I.down=true; I.pid='clavier'; I.sx=x; I.sy=y; I.st=performance.now(); I.trait++; I.taps.push({x,y,k:1}); son.init(); son.c?.resume?.(); }
 if(c in VOIE) I.kt.push(VOIE[c]); });
document.addEventListener('keyup',e=>{ const c=e.code; if(!tenu[c]) return; delete tenu[c]; majK(); if(enJeu()) e.preventDefault();
 if((c==='Space'||c==='Enter')&&I.pid==='clavier'&&I.down){ const x=I.x??200, y=I.y??300; I.down=false; I.ups.push({x,y,k:1}); I.swipes.push({x0:I.sx,y0:I.sy,x1:x,y1:y,dt:(performance.now()-I.st)/1000,k:1}); } });

/* ---------- Records gardés sur l'appareil ---------- */
const recLu=k=>{ try{ return JSON.parse(localStorage.getItem('nb-b1rec')||'{}')[k]; }catch{ return undefined; } };
const recNote=(k,s)=>{ try{ const g=JSON.parse(localStorage.getItem('nb-b1rec')||'{}'); if(!(g[k]>=s)){ g[k]=s; localStorage.setItem('nb-b1rec',JSON.stringify(g)); return true; } }catch{} return false; };

/* ---------- La boucle locale : une image par rafraîchissement d'écran ---------- */
function hud(x,o,w,L,now){ x.fillStyle='rgba(0,0,0,.5)'; x.fillRect(0,0,W,34); ecrit(x,o.ico+' '+o.dire(Math.max(0,Math.round(w.s))),10,17,18,'#fff','left'); if(w.info) ecrit(x,w.info,W-10,17,16,'#ffe08a','right');
 const r=cl(1-(now-L.t0)/o.duree,0,1); x.fillStyle=r<.2?'#ff5a5a':'#46d27a'; x.fillRect(0,32,W*r,3);
 if(w.msg&&w.t-w.msg[1]<1.1){ const k=w.t-w.msg[1]; x.globalAlpha=1-k/1.1; ecrit(x,w.msg[0],W/2,w.msg[3]-k*40,26,w.msg[2]); x.globalAlpha=1; }
 if(L.fin){ x.fillStyle='rgba(0,0,0,.35)'; x.fillRect(0,H/2-34,W,68); ecrit(x,w.over?'Terminé !':'Temps écoulé !',W/2,H/2,30,'#fff'); } }
function boucle(){ requestAnimationFrame(boucle);
 if(robot||!S?.jeu||!S.j?.[moi]) return; const o=MOT[S.jeu]; if(!o||S.p!=='go'){ vider(); return; }
 const c=$('b1c'); if(!c){ vider(); return; } const L=locJ(S.jeu+'#'+S.pas); if(L.fini||S.e.r?.[moi]!==undefined){ vider(); return; }
 const now=performance.now();
 if(!L.w){ L.t0=now; L.last=now; L.w=o.start(rng(S.e.g|0)); L.w.t=0; L.w.s=L.w.s||0; vider(); }
 const d=Math.min(2,window.devicePixelRatio||1); if(c.__b1!==d){ c.width=W*d; c.height=H*d; c.__b1=d; }
 const x=c.getContext('2d'); x.setTransform(d,0,0,d,0,0);
 const dt=Math.min(.05,Math.max(0,(now-L.last)/1000)), w=L.w; L.last=now;
 if(!L.fin){ w.t+=dt; try{ o.step(w,dt,I); }catch(err){ console.error(err); w.over=1; } }
 vider();
 if(!L.fin&&(w.over||now-L.t0>=o.duree)) L.fin=now;
 x.save(); try{ o.draw(x,w,I); }catch(err){ console.error(err); } x.restore(); x.setLineDash([]); x.globalAlpha=1; hud(x,o,w,L,now);
 if(L.fin&&now-L.fin>(w.over?900:500)){ L.fini=1; L.s=cl(Math.round(w.s),0,o.max); L.rec=recNote(S.jeu,L.s); agir({s:L.s}); rendre(); } }
requestAnimationFrame(boucle);

/* ---------- Le jeu côté hôte : 2 ou 3 manches, chacun envoie son score ---------- */
const TOILE=`<canvas id="b1c" width="${W}" height="${H}" style="display:block;margin:0 auto;width:min(94vw,calc(64dvh * ${W/H}),440px);aspect-ratio:${W}/${H};touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;border-radius:16px;background:#111"></canvas>`;
function mk(k,o){ o.n??=o.duree>32000?2:3; MOT[k]=o;
 JEUX[k]={ico:o.ico,nom:o.nom,txt:o.txt,
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.g=1+hasard(2e9); phase('pret',3800); },
  action(e,p,a){ if(!a||S.p!=='go'||!e.r||e.r[p]!==undefined||typeof a.s!=='number'||!Number.isFinite(a.s)||a.s<0||a.s>o.max) return; e.r[p]=Math.round(a.s); if(tous(e.r)) this.res(e); },
  res(e){ const l=Object.entries(e.r).sort((a,b)=>b[1]-a[1]); l.forEach(([p,s])=>{ const n=l.findIndex(z=>z[1]===s); if(s>0){ e.w[p]=place[Math.min(3,n)]; gagner(p,e.w[p]); } }); phase('res',5500); },
  fin(e){ if(S.p==='pret') phase('go',o.duree+2500); else if(S.p==='go') this.res(e); else if(++e.i<o.n) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">${o.ico} Manche ${e.i+1} sur ${o.n}</p>`;
   if(S.p==='pret') return {a,b:`<div class="gros centre">${o.ico}</div><h2 class="centre">${o.aide}</h2>${o.pc?`<p class="centre"><small>${o.pc}</small></p>`:''}`};
   if(S.p==='res'){ const l=S.ordre.filter(i=>e.r[i]!==undefined).sort((x,y)=>e.r[y]-e.r[x]), rec=recLu(k);
    return {a,b:l.length?`<div class="carte">${l.map((i,n)=>rang((n?'':'🏆 ')+nom(i),esc(o.dire(e.r[i]))+(e.w[i]?' · +'+(+e.w[i]):''))).join('')}</div>`:'<h2 class="centre">Personne n’a fini !</h2>',d:rec!==undefined?`<p class="centre">🎖️ Ton record sur cet appareil : ${esc(o.dire(rec))}</p>`:''}; }
   const L=locJ(k+'#'+S.pas);
   if(e.r[moi]!==undefined||L.fini) return {a,b:`<h2 class="centre">✅ ${esc(o.dire(e.r[moi]??L.s))}${L.rec&&L.s>0?' · nouveau record ! 🎉':''}</h2>`,d:`<p class="centre">${Object.keys(e.r).length} sur ${actifs().length} ont fini…</p>`};
   return {a,b:TOILE,d:`<p class="centre"><small>${o.aide}</small></p>`}; }};
 CERVEAU[k]=(e,c,t)=>{ if(S.p!=='go'||!e.r||!libreR(e)) return; c.q??=Math.random(); c.at??=o.surv?o.duree*(.3+.7*c.q):o.duree+300+hasard(900);
  if(t>c.at) return {s:Math.round(cl(o.bot[0]+(o.bot[1]-o.bot[0])*(o.surv?c.q:Math.random()),0,o.max))}; };
}

/* ===================== Les 20 jeux ===================== */

/* 1. Panier mouvant */
mk('b1panier',{ico:'🏀',nom:'Panier mouvant',txt:'Glisse vers le haut pour marquer, le panier se balade',aide:'Glisse le doigt depuis le ballon vers le haut. Sans toucher le cercle : +2 !',pc:'Sur PC : clique sur le ballon, glisse vers le haut, relâche.',duree:30000,max:150,bot:[5,15],dire:s=>s+' pt'+(s>1?'s':''),
 start(R){ const w={R,s:0,hx:200,hy:190}; this.balle(w); return w; },
 balle(w){ w.b={x:110+w.R()*180,y:488,vx:0,vy:0,vol:0,tc:0,ok:0,age:0}; },
 step(w,dt,I){ const amp=Math.min(130,25+w.s*9); w.hx=200+amp*Math.sin(w.t*(.8+Math.min(w.s,20)*.04)); const b=w.b;
  if(!b.vol){ for(const s of I.swipes){ const dx=s.x1-s.x0, dy=s.y1-s.y0, l=Math.hypot(dx,dy); if(dy<-25&&l>30&&dist(s.x0,s.y0,b.x,b.y)<130){ const v=cl(l*4.2,350,1250); b.vx=dx/l*v; b.vy=dy/l*v; b.vol=1; son.bip(300,.06); break; } } return; }
  for(let k=0;k<3;k++){ const h=dt/3, py=b.y; b.vy+=1000*h; b.x+=b.vx*h; b.y+=b.vy*h; b.age+=h;
   for(const rx of [w.hx-36,w.hx+36]){ const d=dist(b.x,b.y,rx,w.hy); if(d<22&&d>0){ const nx=(b.x-rx)/d, ny=(b.y-w.hy)/d, vn=b.vx*nx+b.vy*ny; if(vn<0){ b.vx-=1.6*vn*nx; b.vy-=1.6*vn*ny; } b.x=rx+nx*22; b.y=w.hy+ny*22; if(!b.tc) son.bip(220,.04); b.tc=1; } }
   if(b.x<17){ b.x=17; b.vx=Math.abs(b.vx)*.7; } if(b.x>W-17){ b.x=W-17; b.vx=-Math.abs(b.vx)*.7; }
   if(!b.ok&&py<w.hy&&b.y>=w.hy&&b.vy>0&&Math.abs(b.x-w.hx)<30){ b.ok=1; const p=b.tc?1:2; w.s+=p; dire(w,p>1?'Sans toucher ! +2':'Panier ! +1',p>1?'#7CFFB2':'#ffd60a'); son.bip(p>1?880:660,.12); } }
  if(b.y>H+40||b.age>4) this.balle(w); },
 draw(x,w){ fond(x,'#24345e','#0e1528'); x.fillStyle='#3a2a1a'; x.fillRect(0,515,W,45); x.strokeStyle='rgba(255,255,255,.15)'; x.lineWidth=2; x.beginPath(); x.arc(200,560,120,Math.PI,TAU); x.stroke();
  pave(x,w.hx-55,w.hy-95,110,75,6,'rgba(255,255,255,.92)'); x.strokeStyle='#e63946'; x.lineWidth=3; x.strokeRect(w.hx-22,w.hy-55,44,32);
  const b=w.b; emo(x,'🏀',b.x,b.y,38);
  x.strokeStyle='rgba(255,255,255,.85)'; x.lineWidth=2; x.beginPath(); for(let i=0;i<=4;i++){ x.moveTo(w.hx-36+i*18,w.hy); x.lineTo(w.hx-22+i*11,w.hy+42); } x.moveTo(w.hx-31,w.hy+14); x.lineTo(w.hx+31,w.hy+14); x.moveTo(w.hx-26,w.hy+28); x.lineTo(w.hx+26,w.hy+28); x.stroke();
  x.strokeStyle='#ff7a1a'; x.lineWidth=6; x.lineCap='round'; x.beginPath(); x.moveTo(w.hx-38,w.hy); x.lineTo(w.hx+38,w.hy); x.stroke();
  if(!b.vol){ x.globalAlpha=.55+.35*Math.sin(w.t*6); ecrit(x,'⬆',b.x,b.y-52,30); x.globalAlpha=1; } }});

/* 2. Balai en équilibre */
mk('b1equilibre',{ico:'🧹',nom:'Balai en équilibre',txt:'Garde le balai debout sur ta main, le vent se lève',aide:'Déplace le doigt à gauche et à droite pour garder le balai debout.',pc:'Sur PC : la souris ou les flèches.',duree:30000,max:300,surv:1,bot:[30,230],dire:s=>(s/10).toFixed(1).replace('.',',')+' s',
 start(R){ return {R,s:0,a:(R()-.5)*.08,om:0,cx:200,cv:0,tx:200,vent:0,vc:0,pv:1.5,dn:0,off:0}; },
 step(w,dt,I){ if(I.kx){ w.tx=cl(w.tx+I.kx*420*dt,30,370); }
  else if(I.down&&I.pid!=='clavier'&&I.x!=null){ if(!w.dn){ w.dn=1; w.off=w.cx-I.x; } w.tx=cl(I.x+w.off,30,370); }
  else { w.dn=0; if(I.typ==='mouse'&&I.x!=null) w.tx=cl(I.x,30,370); }
  if(w.t>w.pv){ w.pv=w.t+.8+w.R()*1.2; w.vc=(w.R()-.5)*(1+w.t*.12); }
  for(let k=0;k<4;k++){ const h=dt/4; if(!h) break; const nx=w.cx+(w.tx-w.cx)*Math.min(1,h*16), nv=(nx-w.cx)/h, ax=cl((nv-w.cv)/h,-9000,9000); w.cx=nx; w.cv=nv; w.vent+=(w.vc-w.vent)*h*2;
   w.om+=(2.8*Math.sin(w.a)-ax/280*Math.cos(w.a)+(w.t>1.5?w.vent:0))*h; w.a+=w.om*h; }
  if(Math.abs(w.a)>1.25){ w.over=1; dire(w,'Patatras !','#ff8a8a'); son.bip(140,.3,.1,'square'); } else w.s=Math.floor(w.t*10); },
 draw(x,w){ fond(x,'#ffd6a5','#ff9f6b'); x.fillStyle='#6b4f3a'; x.fillRect(0,500,W,60); const L=230, tx=w.cx+Math.sin(w.a)*L, ty=470-Math.cos(w.a)*L;
  x.strokeStyle='#8d5a35'; x.lineWidth=8; x.lineCap='round'; x.beginPath(); x.moveTo(w.cx,470); x.lineTo(tx,ty); x.stroke();
  x.save(); x.translate(tx,ty); x.rotate(w.a); pave(x,-30,-36,60,36,8,'#f4c430'); x.strokeStyle='#b8860b'; x.lineWidth=2; for(let i=-24;i<=24;i+=8){ x.beginPath(); x.moveTo(i,-34); x.lineTo(i*1.15,-4); x.stroke(); } x.restore();
  emo(x,'✋',w.cx,490,44);
  if(w.t>1.5&&Math.abs(w.vent)>.05){ x.globalAlpha=cl(Math.abs(w.vent)*1.2,.2,.9); ecrit(x,w.vent>0?'vent ➜➜':'⬅⬅ vent',200,70,24,'#fff'); x.globalAlpha=1; } }});

/* 3. Slalom géant */
mk('b1slalom',{ico:'⛷️',nom:'Slalom géant',txt:'Passe entre les drapeaux et évite les sapins',aide:'Garde le doigt sur l’écran et guide le skieur entre les drapeaux.',pc:'Sur PC : la souris ou les flèches.',duree:25000,max:200,bot:[12,26],dire:s=>s+' pt'+(s>1?'s':''),
 start(R){ return {R,s:0,x:200,tx:200,d:0,po:[],ar:[],ny:380,gx:200,n:0,stun:0,combo:0,tr:[]}; },
 gen(w){ while(w.ny<w.d+700){ const gap=Math.max(72,128-w.n*2.2); w.gx=cl(w.gx+(w.R()-.5)*240,70,330); w.po.push({y:w.ny,x:w.gx,g:gap,ok:0,vu:0,c:w.n%2});
   const k=w.R()<.7?1+(w.R()<.4):0; for(let i=0;i<k;i++){ let tx=200; for(let z=0;z<12;z++){ tx=25+w.R()*350; if(Math.abs(tx-w.gx)>gap/2+40) break; } w.ar.push({y:w.ny+90+w.R()*80,x:tx,hit:0}); }
   w.ny+=250; w.n++; } w.po=w.po.filter(p=>p.y>w.d-300); w.ar=w.ar.filter(p=>p.y>w.d-300); },
 step(w,dt,I){ this.gen(w); const v=230+9*w.t; w.d+=v*dt;
  if(I.kx) w.tx=cl(w.x+I.kx*200,15,385); else if(I.x!=null) w.tx=I.x;
  if(w.stun>0) w.stun-=dt; else w.x+=cl(w.tx-w.x,-560*dt,560*dt); w.x=cl(w.x,15,385);
  for(const p of w.po) if(!p.vu&&p.y<=w.d){ p.vu=1; if(Math.abs(w.x-p.x)<p.g/2){ p.ok=1; w.combo++; const b=w.combo%5===0; w.s+=1+b; son.bip(600+Math.min(w.combo,15)*25,.06); if(b) dire(w,'Série de '+w.combo+' ! +2','#7CFFB2'); } else { p.ok=-1; w.combo=0; son.bip(200,.1); dire(w,'Porte ratée','#ff8a8a'); } }
  for(const a of w.ar) if(!a.hit&&Math.abs(a.y-w.d)<14&&Math.abs(a.x-w.x)<22){ a.hit=1; w.stun=.7; w.combo=0; dire(w,'Aïe, un sapin !','#ff8a8a'); son.bip(120,.2,.1,'square'); }
  w.tr.push([w.x,w.d]); if(w.tr.length>40) w.tr.shift(); w.info=w.combo>1?'Série '+w.combo:''; },
 draw(x,w){ fond(x,'#f4f9ff','#dbe9f7'); const Y=y=>150+(y-w.d);
  x.strokeStyle='rgba(120,150,190,.4)'; x.lineWidth=3; x.beginPath(); w.tr.forEach(([a,b],i)=>i?x.lineTo(a,Y(b)):x.moveTo(a,Y(b))); x.stroke();
  for(const p of w.po){ const y=Y(p.y); if(y<-40||y>H+40) continue; const c=p.ok<0?'#9aa':p.c?'#2b7fff':'#e63946';
   for(const s of [-1,1]){ const fx=p.x+s*p.g/2; x.fillStyle='#555'; x.fillRect(fx-2,y-32,4,36); x.fillStyle=c; x.beginPath(); x.moveTo(fx,y-32); x.lineTo(fx-s*20,y-24); x.lineTo(fx,y-16); x.fill(); }
   if(p.ok>0) ecrit(x,'✓',p.x,y-20,20,'#2a9d5c'); }
  for(const a of w.ar){ const y=Y(a.y); if(y>-40&&y<H+40) emo(x,'🌲',a.x,y-12,40); }
  if(!(w.stun>0&&Math.floor(w.t*12)%2)) emo(x,'⛷️',w.x,150,36); }});

/* 4. Tir de foire */
mk('b1tir',{ico:'🎯',nom:'Tir de foire',txt:'10 coups sur une cible qui se balade, et ta main tremble',aide:'Pose le doigt : le viseur apparaît juste au-dessus. Vise (ça tremble !) et lâche pour tirer. 10 coups.',pc:'Sur PC : vise à la souris, clique pour tirer.',duree:32000,max:100,bot:[40,80],dire:s=>s+' pts',
 start(R){ return {R,s:0,n:0,tr:[],cd:0,ph:R()*6,cx:200,cy:270,vi:null}; },
 centre(w){ const sp=.55+.1*w.n; w.cx=200+125*Math.sin(w.t*sp+w.ph); w.cy=275+120*Math.sin(w.t*sp*1.37+w.ph*2); },
 vise(w,px,py,typ){ return [px+14*Math.sin(w.t*2.3)+6*Math.sin(w.t*5.1), py+(typ==='mouse'||!typ?0:-70)+14*Math.cos(w.t*1.9)+6*Math.sin(w.t*4.3)]; },
 step(w,dt,I){ this.centre(w); w.cd-=dt; w.info='Tir '+Math.min(10,w.n+1)+'/10'; if(w.n>=10){ if(w.cd<=0) w.over=1; return; }
  w.vi=I.x!=null&&(I.down||I.typ==='mouse')?this.vise(w,I.x,I.y,I.typ):null;
  for(const u of I.ups){ if(w.cd>0||w.n>=10) break; const [ax,ay]=this.vise(w,u.x,u.y,u.k?'mouse':I.typ), d=dist(ax,ay,w.cx,w.cy), p=d<60?Math.max(1,10-Math.floor(d/6)):0;
   w.s+=p; w.n++; w.tr.push([ax-w.cx,ay-w.cy,p]); w.cd=.45; dire(w,p?'+'+p:'Raté !',p>=9?'#7CFFB2':p?'#ffd60a':'#ff8a8a',cl(w.cy-85,70,500)); son.bip(p?400+p*50:150,.08,.08,'triangle'); } },
 draw(x,w){ fond(x,'#3b1f4a','#1a0f24'); for(let i=0;i<8;i++){ x.fillStyle=i%2?'#c0392b':'#f5e6c8'; x.beginPath(); x.moveTo(i*50,34); x.lineTo(i*50+50,34); x.lineTo(i*50+25,68); x.fill(); }
  [60,48,36,24,12].forEach((r,i)=>rond(x,w.cx,w.cy,r,['#fff','#e63946','#fff','#e63946','#ffd60a'][i])); x.strokeStyle='#222'; x.lineWidth=1.5; x.beginPath(); x.arc(w.cx,w.cy,60,0,TAU); x.stroke();
  for(const [a,b,p] of w.tr) if(p) rond(x,w.cx+a,w.cy+b,4,'#111');
  if(w.vi){ const [a,b]=w.vi; x.strokeStyle='#00e5ff'; x.lineWidth=2; x.beginPath(); x.arc(a,b,14,0,TAU); x.moveTo(a-22,b); x.lineTo(a+22,b); x.moveTo(a,b-22); x.lineTo(a,b+22); x.stroke(); }
  for(let i=0;i<10;i++) rond(x,20+i*16,H-18,5,i<10-w.n?'#ffd60a':'#555'); }});

/* 5. Gratte-ciel */
mk('b1pile',{ico:'🏗️',nom:'Gratte-ciel',txt:'Empile les étages au millimètre, ce qui dépasse tombe',aide:'Touche l’écran pour lâcher l’étage. Ce qui dépasse tombe : vise juste !',pc:'Sur PC : clic ou espace.',duree:45000,max:300,surv:1,bot:[8,24],dire:s=>s+' étage'+(s>1?'s':''),
 start(R){ return {R,s:0,tw:[{x:100,w:200}],cur:{x:0,w:200,d:1},cam:0,ch:[]}; },
 step(w,dt,I){ const c=w.cur;
  if(!w.over){ const v=150+13*Math.min(w.s,30); c.x+=c.d*v*dt; if(c.x<0){ c.x=0; c.d=1; } if(c.x+c.w>W){ c.x=W-c.w; c.d=-1; } }
  if(I.taps.length&&!w.over){ const t=w.tw.at(-1), l=Math.max(c.x,t.x), r=Math.min(c.x+c.w,t.x+t.w), ov=r-l, n=w.tw.length;
   if(ov<=0){ w.ch.push({x:c.x,w:c.w,y:n,vy:0,dy:0}); w.over=1; dire(w,'Raté !','#ff8a8a'); son.bip(120,.3,.1,'square'); }
   else { if(Math.abs(c.x-t.x)<5){ w.tw.push({x:t.x,w:t.w}); dire(w,'Pile poil !','#7CFFB2'); son.bip(880,.08); }
    else { w.tw.push({x:l,w:ov}); w.ch.push({x:c.x<t.x?c.x:r,w:c.w-ov,y:n,dy:0,vy:0}); son.bip(300+Math.min(w.s,30)*15,.06); }
    w.s++; const nw=w.tw.at(-1).w, g=w.s%2===0; w.cur={x:g?0:W-nw,w:nw,d:g?1:-1}; } }
  const cible=Math.max(0,(w.tw.length-12)*26); w.cam+=(cible-w.cam)*Math.min(1,dt*5);
  for(const p of w.ch){ p.vy+=900*dt; p.dy+=p.vy*dt; } w.ch=w.ch.filter(p=>p.dy<700); },
 draw(x,w){ const h=Math.min(1,w.s/40); fond(x,`hsl(${210-h*170},60%,${55-h*35}%)`,`hsl(${200-h*150},50%,${80-h*45}%)`); const Y=i=>520-(i+1)*26+w.cam;
  x.fillStyle='#3d3d3d'; x.fillRect(0,Y(0)+26,W,300);
  w.tw.forEach((b,i)=>{ const y=Y(i); if(y>H||y<-30) return; pave(x,b.x,y,b.w,25,4,`hsl(${i*23%360},70%,55%)`); x.fillStyle='rgba(255,255,255,.35)'; for(let k=b.x+6;k<b.x+b.w-10;k+=16) x.fillRect(k,y+8,8,9); });
  for(const p of w.ch) pave(x,p.x,Y(p.y)+p.dy,p.w,25,4,`hsl(${p.y*23%360},40%,50%)`);
  if(!w.over){ const c=w.cur; pave(x,c.x,Y(w.tw.length),c.w,25,4,`hsl(${w.tw.length*23%360},70%,55%)`); } }});

/* 6. Bille penchée */
mk('b1bille',{ico:'🎱',nom:'Bille penchée',txt:'Penche le plateau, ramasse les étoiles, évite les trous',aide:'Appuie et glisse le doigt : le plateau penche de ce côté. Gare aux trous (−1) !',pc:'Sur PC : maintiens le clic et glisse, ou les flèches.',duree:30000,max:150,bot:[4,11],dire:s=>s+' étoile'+(s>1?'s':''),
 start(R){ const w={R,s:0,x:200,y:505,vx:0,vy:0,mu:[],tr:[],ch:0,tx:0,ty:0};
  for(let i=0;i<5;i++){ const hz=R()<.5, l=90+R()*70, ww=hz?l:14, hh=hz?14:l; w.mu.push({x:30+R()*(340-ww),y:80+R()*(380-hh),w:ww,h:hh}); }
  for(let k=0;k<300&&w.tr.length<6;k++){ const t={x:40+R()*320,y:80+R()*400,r:17}; if(dist(t.x,t.y,200,505)<90||w.tr.some(o=>dist(o.x,o.y,t.x,t.y)<55)||w.mu.some(m=>dRect(t.x,t.y,m)<t.r+10)) continue; w.tr.push(t); }
  this.etoile(w); return w; },
 etoile(w){ for(let k=0;k<100;k++){ const x=35+w.R()*330, y=70+w.R()*455; if(w.tr.some(t=>dist(t.x,t.y,x,y)<45)||w.mu.some(m=>dRect(x,y,m)<22)||dist(x,y,w.x,w.y)<110) continue; w.et={x,y}; return; } w.et={x:200,y:505}; },
 step(w,dt,I){ if(w.ch>0){ w.ch-=dt; if(w.ch<=0){ w.x=200; w.y=505; w.vx=w.vy=0; } return; }
  let tx=I.kx, ty=I.ky; if(I.down&&I.pid!=='clavier'&&I.x!=null){ const dx=I.x-I.sx, dy=I.y-I.sy, l=Math.hypot(dx,dy), k=l?Math.min(1,l/90)/l:0; tx=dx*k; ty=dy*k; } w.tx=tx; w.ty=ty;
  for(let s=0;s<3;s++){ const h=dt/3; w.vx+=tx*750*h; w.vy+=ty*750*h; const f=Math.max(0,1-1.1*h); w.vx*=f; w.vy*=f; w.x+=w.vx*h; w.y+=w.vy*h;
   for(const m of w.mu){ const cx=cl(w.x,m.x,m.x+m.w), cy=cl(w.y,m.y,m.y+m.h), dx=w.x-cx, dy=w.y-cy, d=Math.hypot(dx,dy); if(d<11){ if(d>0){ const nx=dx/d, ny=dy/d, vn=w.vx*nx+w.vy*ny; w.x=cx+nx*11; w.y=cy+ny*11; if(vn<0){ w.vx-=1.4*vn*nx; w.vy-=1.4*vn*ny; } } else { w.y=m.y-11; w.vy=-Math.abs(w.vy)*.4; } } }
   if(w.x<26){ w.x=26; w.vx=Math.abs(w.vx)*.4; } if(w.x>374){ w.x=374; w.vx=-Math.abs(w.vx)*.4; } if(w.y<56){ w.y=56; w.vy=Math.abs(w.vy)*.4; } if(w.y>534){ w.y=534; w.vy=-Math.abs(w.vy)*.4; } }
  for(const t of w.tr) if(dist(w.x,w.y,t.x,t.y)<t.r-4){ w.ch=.6; w.fx=t.x; w.fy=t.y; w.s=Math.max(0,w.s-1); dire(w,'Dans le trou ! −1','#ff8a8a'); son.bip(160,.3,.08,'triangle'); return; }
  if(dist(w.x,w.y,w.et.x,w.et.y)<24){ w.s++; dire(w,'+1 ⭐','#ffd60a'); son.bip(900,.1); this.etoile(w); } },
 draw(x,w,I){ fond(x,'#8b5a2b','#6b4220'); pave(x,15,45,370,500,10,'#d4a36a');
  for(const m of w.mu) pave(x,m.x,m.y,m.w,m.h,4,'#6b3f17');
  for(const t of w.tr){ const g=x.createRadialGradient(t.x,t.y,2,t.x,t.y,t.r); g.addColorStop(0,'#000'); g.addColorStop(1,'#3a2510'); rond(x,t.x,t.y,t.r,g); }
  emo(x,'⭐',w.et.x,w.et.y,28);
  const k=w.ch>0?w.ch/.6:1, bx=w.ch>0?w.fx:w.x, by=w.ch>0?w.fy:w.y, g=x.createRadialGradient(bx-3,by-4,1,bx,by,11*k); g.addColorStop(0,'#fff'); g.addColorStop(1,'#59606b'); rond(x,bx,by,11*k,g);
  if(I.down&&I.pid!=='clavier'&&I.x!=null){ x.strokeStyle='rgba(255,255,255,.6)'; x.lineWidth=3; x.beginPath(); x.arc(I.sx,I.sy,90,0,TAU); x.stroke(); rond(x,I.sx+w.tx*90,I.sy+w.ty*90,14,'rgba(255,255,255,.6)'); } }});

/* 7. Coupe-fruits */
mk('b1fruits',{ico:'🍉',nom:'Coupe-fruits',txt:'Tranche les fruits d’un geste, jamais les bombes',aide:'Glisse le doigt sur les fruits pour les couper. Une bombe : −3 !',pc:'Sur PC : maintiens le clic et balaie.',duree:25000,max:400,bot:[16,34],dire:s=>s+' pt'+(s>1?'s':''),
 F:'🍉 🍊 🍎 🍍 🥝 🍋 🍑 🍐 🥭 🍇'.split(' '),
 start(R){ return {R,s:0,o:[],dm:[],pro:.4,tr:[],tc:-1,cc:0,bon:0,fl:0}; },
 step(w,dt,I){ if(w.t>=w.pro){ const n=1+(w.R()<.3+w.t*.015)+(w.t>14&&w.R()<.25); for(let i=0;i<n;i++){ const x=50+w.R()*300; w.o.push({x,y:H+30,vx:(w.R()-.5)*120+(200-x)*.55,vy:-(760+w.R()*170),b:w.R()<.12+w.t*.004,e:this.F[Math.floor(w.R()*this.F.length)],r:30,rot:w.R()*6,vr:(w.R()-.5)*4}); } w.pro=w.t+Math.max(.5,1.05-w.t*.022); }
  for(const o of w.o){ o.vy+=800*dt; o.x+=o.vx*dt; o.y+=o.vy*dt; o.rot+=o.vr*dt; }
  if(I.trait!==w.tc){ w.tc=I.trait; w.cc=0; w.bon=0; }
  for(const [x0,y0,x1,y1] of I.segs){ if(Math.hypot(x1-x0,y1-y0)<3) continue; w.tr.push([x0,y0,x1,y1,w.t]);
   for(const o of w.o) if(!o.cut&&dSeg(o.x,o.y,x0,y0,x1,y1)<o.r){ o.cut=1;
    if(o.b){ w.s=Math.max(0,w.s-3); w.fl=w.t; dire(w,'BOUM ! −3','#ff5a5a',cl(o.y-40,80,500)); son.bip(90,.35,.12,'sawtooth'); }
    else { w.s++; w.cc++; son.bip(500+Math.min(w.cc,8)*80,.06); w.dm.push({x:o.x,y:o.y,vx:o.vx,vy:Math.min(o.vy,0)*.4,e:o.e,a:Math.atan2(y1-y0,x1-x0),t:w.t}); if(w.cc===3&&!w.bon){ w.bon=1; w.s+=2; dire(w,'Triple coupe ! +2','#7CFFB2',cl(o.y-40,80,500)); } } } }
  w.o=w.o.filter(o=>!o.cut&&!(o.vy>0&&o.y>H+60)); for(const d of w.dm){ d.vy+=800*dt; d.y+=d.vy*dt; d.x+=d.vx*dt; } w.dm=w.dm.filter(d=>d.y<H+80); w.tr=w.tr.filter(s=>w.t-s[4]<.15); },
 draw(x,w){ fond(x,'#4a2c1a','#26160c'); x.fillStyle='rgba(0,0,0,.15)'; for(let i=0;i<8;i++) x.fillRect(i*52,34,3,H);
  for(const d of w.dm){ const k=(w.t-d.t)*120; for(const s of [-1,1]){ x.save(); x.translate(d.x+Math.cos(d.a+Math.PI/2)*k*s,d.y+Math.sin(d.a+Math.PI/2)*k*s); x.rotate(d.a); x.beginPath(); x.rect(-40,s<0?-40:0,80,40); x.clip(); x.rotate(-d.a); emo(x,d.e,0,0,56); x.restore(); } }
  for(const o of w.o){ x.save(); x.translate(o.x,o.y); x.rotate(o.rot); emo(x,o.b?'💣':o.e,0,0,56); x.restore(); }
  x.strokeStyle='rgba(255,255,255,.9)'; x.lineWidth=4; x.lineCap='round'; for(const [a,b,c,d] of w.tr){ x.beginPath(); x.moveTo(a,b); x.lineTo(c,d); x.stroke(); }
  if(w.fl&&w.t-w.fl<.25){ x.fillStyle='rgba(255,60,60,.35)'; x.fillRect(0,0,W,H); } }});

/* 8. Sauteur de crêpes */
mk('b1crepe',{ico:'🥞',nom:'Sauteur de crêpes',txt:'Fais sauter la crêpe et rattrape-la bien à plat',aide:'Glisse le doigt vers le haut puis lâche : plus le geste est long, plus la crêpe tourne. Rattrape-la à plat avec la poêle (elle suit ton doigt). 3 crêpes ratées et c’est fini !',pc:'Sur PC : clique, glisse vers le haut et relâche (ou maintiens espace). La souris ou les flèches déplacent la poêle.',duree:35000,max:300,surv:1,bot:[8,40],dire:s=>s+' pt'+(s>1?'s':''),
 G:1800, K:.009, Y0:458,
 tours(v){ return this.K*2*v*v/this.G/Math.PI; },
 vit(l){ return cl(l*2.6,350,1250); },
 start(R){ const w={R,s:0,px:200,vies:3,pause:0,n:0,hold:0,jauge:0}; this.neuve(w); return w; },
 neuve(w){ w.c={x:w.px,y:this.Y0,vx:0,vy:0,a:0,om:0,vol:0,vent:(w.R()-.5)*(50+w.n*10)}; },
 step(w,dt,I){ w.info='🥞'.repeat(Math.max(0,w.vies));
  if(I.kx) w.px=cl(w.px+I.kx*380*dt,50,350); else if(I.x!=null&&((I.down&&I.pid!=='clavier')||I.typ==='mouse')) w.px+=cl(cl(I.x,50,350)-w.px,-900*dt,900*dt);
  const c=w.c; w.jauge=0;
  if(w.pause>0){ w.pause-=dt; if(w.pause<=0){ if(w.vies<=0) w.over=1; else this.neuve(w); } return; }
  if(!c.vol){ c.x=w.px; c.y=this.Y0; if(c.tr==null) c.tr=I.down?I.trait:-1;
   if(I.down&&I.pid==='clavier') w.hold+=dt; const lk=w.hold*480;
   if(I.down) w.jauge=I.pid==='clavier'?lk:Math.max(0,I.sy-I.y);
   for(const s of I.swipes){ if(I.trait<=c.tr&&!I.down) { c.tr=-1; continue; } const l=s.k?lk:s.y0-s.y1; w.hold=0; if(l<40) continue; const v=this.vit(l)*(1+(w.R()-.5)*.04);
    c.vol=1; c.vy=-v; c.vx=c.vent; c.om=this.K*v; son.bip(260,.08,.06,'triangle'); break; }
   return; }
  c.vy+=this.G*dt; c.x+=c.vx*dt; c.y+=c.vy*dt; c.a+=c.om*dt;
  if(c.x<30){ c.x=30; c.vx=Math.abs(c.vx); } if(c.x>370){ c.x=370; c.vx=-Math.abs(c.vx); }
  if(c.vy>0&&c.y>=this.Y0&&!c.rate){
   if(Math.abs(c.x-w.px)<54){ const n=Math.round(c.a/Math.PI), e=Math.abs(c.a-n*Math.PI);
    if(e<.5&&n>=1){ w.s+=n; w.n++; dire(w,n>1?n+' tours ! +'+n:'Retournée ! +1',n>1?'#7CFFB2':'#ffd60a',300); son.bip(600+n*90,.1); this.neuve(w); }
    else if(e<.5){ dire(w,'Même pas retournée…','#e0e0e0',300); son.bip(220,.08); this.neuve(w); }
    else { w.vies--; c.y=this.Y0; c.splat=1; w.pause=1; dire(w,'De travers ! Elle s’écrase','#ff8a8a',300); son.bip(140,.3,.1,'square'); } }
   else c.rate=1; }
  if(c.rate&&c.y>=526){ c.y=526; w.vies--; c.splat=1; w.pause=1; dire(w,'Par terre !','#ff8a8a',300); son.bip(120,.3,.1,'square'); } },
 draw(x,w){ fond(x,'#fff1d6','#f6d7a7'); x.fillStyle='rgba(180,120,60,.12)'; for(let i=0;i<W;i+=40) x.fillRect(i,34,2,470);
  x.fillStyle='#9c6b43'; x.fillRect(0,504,W,56); x.fillStyle='#86593a'; for(let i=0;i<W;i+=50) x.fillRect(i,504,3,56);
  const c=w.c;
  x.fillStyle='#2d2d34'; x.beginPath(); x.ellipse(w.px,this.Y0+10,56,13,0,0,TAU); x.fill(); x.fillStyle='#45454f'; x.fillRect(w.px+52,this.Y0+5,70,9);
  x.save(); x.translate(c.x,c.y); if(c.splat){ x.fillStyle='#e9b65f'; x.beginPath(); x.ellipse(0,0,44,7,0,0,TAU); x.fill(); }
  else { x.rotate(c.a); x.fillStyle=Math.cos(c.a)>=0?'#f4c46a':'#c9853a'; x.beginPath(); x.ellipse(0,0,36,6,0,0,TAU); x.fill(); x.fillStyle='rgba(120,60,10,.35)'; rond(x,-10,-1,3,'rgba(120,60,10,.35)'); rond(x,12,1,2.5,'rgba(120,60,10,.35)'); }
  x.restore();
  if(!c.vol&&!c.splat){ const l=w.jauge, h=Math.min(1,l/481); x.fillStyle='rgba(0,0,0,.25)'; x.fillRect(368,90,18,300); x.fillStyle=h?'#ff9f1c':'rgba(0,0,0,0)'; x.fillRect(368,390-300*h,18,300*h);
   for(let n=1;n<=5;n++){ const v=Math.sqrt(n*Math.PI*this.G/(2*this.K)), y=390-300*Math.min(1,v/2.6/481); x.fillStyle='#5a3a1a'; x.fillRect(360,y-1,34,3); ecrit(x,n+'',350,y,13,'#5a3a1a','right'); }
   ecrit(x,w.n?'Encore !':'⬆ glisse vers le haut',200,540,16,'#fff'); }
  if(c.vol&&c.vent) ecrit(x,'Courant d’air '+(c.vent>0?'→':'←'),200,64,16,'#a0522d'); }});

/* 9. Pêche aux canards */
mk('b1peche',{ico:'🦆',nom:'Pêche aux canards',txt:'Accroche les canards qui défilent, pas les bottes',aide:'Touche l’écran pour lancer l’hameçon à cet endroit. Canard : +1, canard doré : +5, botte : −2.',pc:'Sur PC : vise à la souris, clic ou espace pour lancer.',duree:30000,max:300,bot:[10,26],dire:s=>s+' pt'+(s>1?'s':''),
 VAL:[1,-2,5],
 type(R){ const k=R(); return k<.1?2:k<.25?1:0; },
 start(R){ const w={R,s:0,hx:200,l:0,et:0,pr:null,ca:[]}; for(let r=0;r<2;r++) for(let i=0;i<6;i++) w.ca.push({r,x:i*80+r*40,y:0,ty:this.type(R)}); return w; },
 step(w,dt,I){ const sp=1+w.t/35;
  for(const c of w.ca){ c.x+=(c.r?-95:70)*sp*dt; if(c.x>440){ c.x-=480; c.pr=0; c.ty=this.type(w.R); } if(c.x<-40){ c.x+=480; c.pr=0; c.ty=this.type(w.R); } c.y=(c.r?470:400)+Math.sin(w.t*3+c.x*.05)*4; }
  if(w.et===0){ if(I.x!=null&&I.typ==='mouse') w.hx+=cl(cl(I.x,25,375)-w.hx,-700*dt,700*dt); for(const t of I.taps){ if(!t.k) w.hx=cl(t.x,25,375); w.et=1; son.bip(330,.05); break; } }
  else if(w.et===1){ w.l+=560*dt; const hy=60+w.l; for(const c of w.ca) if(!c.pr&&dist(w.hx,hy,c.x,c.y-24)<22){ c.pr=1; w.pr={ty:c.ty}; w.et=2; son.bip(700,.08); break; } if(w.l>=470) w.et=2; }
  else { w.l-=(w.pr?380:650)*dt; if(w.l<=0){ w.l=0; w.et=0; if(w.pr){ const v=this.VAL[w.pr.ty]; w.s=Math.max(0,w.s+v); dire(w,v>0?'+'+v:v+' : une botte !',v>2?'#ffd60a':v>0?'#7CFFB2':'#ff8a8a',150); son.bip(v>0?880:150,.12); w.pr=null; } } } },
 draw(x,w){ fond(x,'#9ad7ff','#d8f1ff'); x.fillStyle='#1e88c8'; x.fillRect(0,385,W,H-385); x.fillStyle='rgba(255,255,255,.25)'; for(let i=0;i<10;i++){ const yy=395+i*17; x.fillRect(((i*67+w.t*40*(i%2?1:-1))%W+W)%W-40,yy,80,3); }
  x.fillStyle='#e63946'; x.fillRect(0,34,W,22); for(let i=0;i<10;i++){ x.fillStyle=i%2?'#fff':'#e63946'; x.beginPath(); x.arc(i*40+20,56,20,0,Math.PI); x.fill(); }
  for(const c of w.ca) if(!c.pr){ if(c.ty===2) rond(x,c.x,c.y,25,'rgba(255,205,0,.85)'); emo(x,c.ty===1?'👢':'🦆',c.x,c.y,40); x.strokeStyle='#333'; x.lineWidth=3; x.beginPath(); x.arc(c.x,c.y-24,6,0,TAU); x.stroke(); }
  const hy=60+w.l; x.strokeStyle='#222'; x.lineWidth=2; x.beginPath(); x.moveTo(w.hx,40); x.lineTo(w.hx,hy); x.stroke(); x.lineWidth=3; x.beginPath(); x.arc(w.hx-6,hy,6,0,Math.PI); x.stroke();
  if(w.pr) emo(x,w.pr.ty===1?'👢':'🦆',w.hx,hy+22,40);
  if(w.et===0){ x.globalAlpha=.35; x.setLineDash([6,8]); x.beginPath(); x.moveTo(w.hx,70); x.lineTo(w.hx,520); x.stroke(); x.setLineDash([]); x.globalAlpha=1; } }});

/* 10. Tambour fou */
mk('b1rythme',{ico:'🥁',nom:'Tambour fou',txt:'Tape les notes pile sur la ligne, le tempo s’emballe',aide:'Touche la bonne colonne quand la note arrive sur la ligne. Les séries rapportent plus.',pc:'Sur PC : clic, ou flèches ← ↓ →.',duree:30000,max:3000,bot:[60,170],dire:s=>s+' pts',
 C:['#ff4d6d','#ffd60a','#4dd2ff'],
 start(R){ const no=[]; let t=1.6; while(t<29){ const b=60/(96+t*1.9), l=Math.floor(R()*3); if(R()<.85) no.push({t,l}); if(t>8&&R()<.12) no.push({t,l:(l+1+Math.floor(R()*2))%3}); if(t>12&&R()<.22) no.push({t:t+b/2,l:Math.floor(R()*3)}); t+=b; } return {R,s:0,no,co:0,fb:null,fl:[-1,-1,-1]}; },
 step(w,dt,I){ const voies=[...I.taps.filter(t=>!t.k).map(t=>cl(Math.floor(t.x/(W/3)),0,2)),...I.kt];
  for(const l of voies){ w.fl[l]=w.t; let m=null, md=1; for(const n of w.no) if(n.l===l&&!n.h&&!n.m){ const d=Math.abs(n.t-w.t); if(d<md){ md=d; m=n; } }
   if(m&&md<.16){ m.h=1; const p=md<.06?3:1; w.co++; w.s+=p*(1+Math.floor(w.co/10)); w.fb=[md<.06?'Parfait !':'Bien',w.t,l]; son.bip([523,659,784][l],.07,.07,'triangle'); }
   else { w.co=0; w.fb=['Raté',w.t,l]; son.bip(160,.05); } }
  for(const n of w.no) if(!n.h&&!n.m&&n.t<w.t-.16){ n.m=1; w.co=0; } w.info=w.co>=10?'Série ×'+(1+Math.floor(w.co/10)):''; },
 draw(x,w){ fond(x,'#1a1033','#0a0614'); const C=this.C, cx=l=>l*W/3+W/6;
  for(let l=0;l<3;l++){ const a=w.fl[l]<0?0:Math.max(0,.35-(w.t-w.fl[l])); x.fillStyle=`rgba(255,255,255,${.04+a})`; x.fillRect(l*W/3+4,34,W/3-8,H); }
  x.fillStyle='#fff'; x.fillRect(0,468,W,4); for(let l=0;l<3;l++){ x.strokeStyle=C[l]; x.lineWidth=3; x.beginPath(); x.arc(cx(l),470,26,0,TAU); x.stroke(); }
  for(const n of w.no){ if(n.h) continue; const y=470-(n.t-w.t)*330; if(y<20||y>H+30) continue; rond(x,cx(n.l),y,22,n.m?'#555':C[n.l]); rond(x,cx(n.l),y-6,8,'rgba(255,255,255,.5)'); }
  if(w.fb&&w.t-w.fb[1]<.5) ecrit(x,w.fb[0],cx(w.fb[2]),520,18,w.fb[0]==='Raté'?'#ff8a8a':'#7CFFB2');
  if(w.co>2) ecrit(x,w.co+' d’affilée',W/2,80,22,'#fff'); }});

/* 11. Archer dans le vent */
mk('b1arc',{ico:'🏹',nom:'Archer dans le vent',txt:'5 flèches, une cible qui change et un vent traître',aide:'Tire le doigt vers l’arrière, comme un élastique, puis lâche. Regarde le vent !',pc:'Sur PC : clique, tire vers l’arrière, relâche.',duree:40000,max:50,bot:[14,36],dire:s=>s+' pts',
 start(R){ const w={R,s:0,n:0,fl:null,pause:0,vis:null}; this.cible(w); return w; },
 cible(w){ w.ty=170+w.R()*270; w.vent=(w.R()-.5)*(120+w.n*50); },
 step(w,dt,I){ w.info='Flèche '+Math.min(5,w.n+1)+'/5';
  if(w.pause>0){ w.pause-=dt; if(w.pause<=0){ w.n++; if(w.n>=5) w.over=1; else { this.cible(w); w.fl=null; } } return; }
  w.vis=null; if(!w.fl&&I.down&&I.pid!=='clavier'&&I.x!=null){ const px=I.sx-I.x, py=I.sy-I.y; if(Math.hypot(px,py)>15) w.vis=[px,py]; }
  if(!w.fl) for(const s of I.swipes){ const px=s.x0-s.x1, py=s.y0-s.y1, l=Math.hypot(px,py); if(l<20) continue; const v=Math.min(1250,l*5.5); w.fl={x:60,y:460,vx:px/l*v,vy:py/l*v,a:Math.atan2(py,px)}; son.bip(260,.08,.06,'triangle'); break; }
  const f=w.fl; if(f&&!f.fin){ for(let k=0;k<3;k++){ const h=dt/3, ox=f.x, oy=f.y; f.vx+=w.vent*h; f.vy+=600*h; f.x+=f.vx*h; f.y+=f.vy*h; f.a=Math.atan2(f.vy,f.vx);
    if(ox<350&&f.x>=350){ const yy=oy+(f.y-oy)*(350-ox)/(f.x-ox), d=Math.abs(yy-w.ty); f.x=350; f.y=yy; f.fin=1; w.pause=1.1;
     if(d<55){ const p=Math.max(1,10-Math.floor(d/5.5)); w.s+=p; dire(w,'+'+p,p>=9?'#7CFFB2':'#ffd60a',cl(yy-50,70,500)); son.bip(500+p*40,.1); } else { dire(w,'À côté !','#ff8a8a'); son.bip(150,.1); } break; }
    if(f.y>H+20||f.x<-20||f.x>W+20||f.y<-600){ f.fin=1; dire(w,'Perdue !','#ff8a8a'); w.pause=.9; break; } } } },
 draw(x,w){ fond(x,'#8fd3ff','#e8f7ff'); x.fillStyle='#5cb85c'; x.fillRect(0,480,W,80);
  const v=w.vent; ecrit(x,'Vent '+(v>0?'→':'←').repeat(1+Math.min(3,Math.floor(Math.abs(v)/60))),200,62,18,'#fff');
  x.fillStyle='#8d5a35'; x.fillRect(353,w.ty+50,6,Math.max(0,480-w.ty-50));
  [55,44,33,22,11].forEach((r,i)=>{ x.fillStyle=['#fff','#222','#2b7fff','#e63946','#ffd60a'][i]; x.beginPath(); x.ellipse(356,w.ty,4+10*r/55,r,0,0,TAU); x.fill(); });
  if(w.vis){ const [px,py]=w.vis, l=Math.hypot(px,py), s=Math.min(1250,l*5.5), vx=px/l*s, vy=py/l*s; x.fillStyle='rgba(0,0,0,.45)'; for(let t=.04;t<=.32;t+=.04) rond(x,60+vx*t,460+vy*t+300*t*t,3,'rgba(0,0,0,.45)'); }
  emo(x,'🏹',48,462,44);
  const f=w.fl; if(f){ x.save(); x.translate(f.x,f.y); x.rotate(f.a); x.strokeStyle='#5a3a1a'; x.lineWidth=3; x.beginPath(); x.moveTo(-34,0); x.lineTo(0,0); x.stroke(); x.fillStyle='#444'; x.beginPath(); x.moveTo(4,0); x.lineTo(-4,-4); x.lineTo(-4,4); x.fill(); x.fillStyle='#e63946'; x.fillRect(-36,-3,8,6); x.restore(); }
  for(let i=0;i<5;i++) ecrit(x,i<5-w.n-(w.fl?1:0)?'🪶':'·',20+i*22,H-20,16,'#fff'); }});

/* 12. La tondeuse */
mk('b1tondeuse',{ico:'🌱',nom:'La tondeuse',txt:'Tonds un max de pelouse sans écraser les fleurs',aide:'Garde le doigt sur l’écran : la tondeuse le suit. Tonds le plus d’herbe possible ! Fleurs écrasées : −3. Le hérisson te bloque.',pc:'Sur PC : la souris ou les flèches.',duree:30000,max:100,bot:[35,70],dire:s=>s+' %',
 start(R){ const g=new Uint8Array(520), w={R,s:0,g,x:200,y:535,tx:200,ty:535,a:-Math.PI/2,cut:0,tot:0,fl:0,stun:0,he:{x:200,y:200,vx:60,vy:40,ch:0}};
  for(let b=0,z=0;b<5&&z<200;z++){ const cw=2+Math.floor(R()*2), ch=2, c0=1+Math.floor(R()*(19-cw)), r0=2+Math.floor(R()*19);
   let ok=1; for(let r=r0-1;r<=r0+ch;r++) for(let c=c0-1;c<=c0+cw;c++){ if(r<0||r>25||c<0||c>19) continue; if(g[r*20+c]===2) ok=0; } if(!ok) continue;
   for(let r=r0;r<r0+ch;r++) for(let c=c0;c<c0+cw;c++) g[r*20+c]=2; b++; }
  for(let i=0;i<520;i++) if(!g[i]) w.tot++; const a=R()*TAU; w.he.vx=Math.cos(a)*60; w.he.vy=Math.sin(a)*60; return w; },
 step(w,dt,I){ const he=w.he; he.ch-=dt; if(he.ch<=0){ he.ch=1.5+w.R()*2; const a=w.R()*TAU, v=55+w.t*1.5; he.vx=Math.cos(a)*v; he.vy=Math.sin(a)*v; }
  he.x+=he.vx*dt; he.y+=he.vy*dt; if(he.x<20||he.x>380) he.vx*=-1; if(he.y<60||he.y>540) he.vy*=-1; he.x=cl(he.x,20,380); he.y=cl(he.y,60,540);
  if(I.kx||I.ky){ w.tx=w.x+I.kx*60; w.ty=w.y+I.ky*60; } else if(I.x!=null&&((I.down&&I.pid!=='clavier')||I.typ==='mouse')){ w.tx=I.x; w.ty=I.y; } else { w.tx=w.x; w.ty=w.y; }
  if(w.stun>0){ w.stun-=dt; return; }
  const dx=w.tx-w.x, dy=w.ty-w.y, d=Math.hypot(dx,dy), st=Math.min(d,280*dt); if(d>2){ w.x+=dx/d*st; w.y+=dy/d*st; w.a=Math.atan2(dy,dx); }
  w.x=cl(w.x,12,388); w.y=cl(w.y,50,548);
  const R2=17; for(let r=Math.max(0,Math.floor((w.y-40-R2)/20));r<=Math.min(25,Math.floor((w.y-40+R2)/20));r++) for(let c=Math.max(0,Math.floor((w.x-R2)/20));c<=Math.min(19,Math.floor((w.x+R2)/20));c++){
   if(dist(c*20+10,40+r*20+10,w.x,w.y)>R2) continue; const i=r*20+c;
   if(w.g[i]===0){ w.g[i]=1; w.cut++; } else if(w.g[i]===2){ w.g[i]=3; if(!w.flt||w.t-w.flt>.6){ w.fl++; w.flt=w.t; dire(w,'Les fleurs ! −3','#ff8a8a',cl(w.y-50,70,500)); son.bip(160,.15,.08,'square'); } } }
  if(dist(he.x,he.y,w.x,w.y)<28){ w.stun=.9; const k=Math.hypot(w.x-he.x,w.y-he.y)||1; w.x=cl(w.x+(w.x-he.x)/k*30,12,388); w.y=cl(w.y+(w.y-he.y)/k*30,50,548); dire(w,'Aïe, le hérisson !','#ff8a8a',cl(w.y-50,70,500)); son.bip(130,.2,.1,'square'); }
  const p=w.cut/w.tot*100; w.s=Math.max(0,Math.floor(p)-3*w.fl); if(w.cut>=w.tot) w.over=1; w.info=Math.floor(p)+' % tondu'; },
 draw(x,w){ x.fillStyle='#2f8f3a'; x.fillRect(0,0,W,H);
  for(let i=0;i<520;i++){ const r=Math.floor(i/20), c=i%20, v=w.g[i], X=c*20, Y=40+r*20;
   x.fillStyle=v===1?(c%2?'#9be07a':'#8bd16a'):v===3?'#7a5a3a':v===2?'#3f9a46':((r+c)%2?'#2a8435':'#2f8f3a'); x.fillRect(X,Y,20,20); }
  for(let i=0;i<520;i++) if(w.g[i]===2) emo(x,(i*7)%3?'🌷':'🌼',(i%20)*20+10,40+Math.floor(i/20)*20+10,16);
  emo(x,'🦔',w.he.x,w.he.y,30);
  x.save(); x.translate(w.x,w.y); x.rotate(w.a); x.fillStyle='#222'; x.fillRect(-12,-15,8,6); x.fillRect(-12,9,8,6); x.fillRect(6,-15,8,6); x.fillRect(6,9,8,6); pave(x,-14,-11,28,22,5,(w.stun>0&&Math.floor(w.t*12)%2)?'#ffb3b3':'#e63946'); rond(x,0,0,6,'#999'); x.strokeStyle='#ddd'; x.lineWidth=3; x.beginPath(); x.moveTo(-14,-8); x.lineTo(-28,-12); x.moveTo(-14,8); x.lineTo(-28,12); x.stroke(); x.restore(); }});

/* 13. Remplis le verre */
mk('b1verre',{ico:'🥤',nom:'Remplis le verre',txt:'Verse pile jusqu’au trait rouge, sans déborder',aide:'Garde le doigt appuyé pour verser, lâche au bon moment. Ça coule encore un peu après ! Le dernier verre est opaque : à l’instinct.',pc:'Sur PC : maintiens le clic ou espace.',duree:40000,max:100,bot:[45,85],dire:s=>s+' pts',
 FO:[[120,120],[84,176],[150,92]], LI:['#ff9f1c','#e5383b','#52d68a','#5a2e0e','#f1f1f1'],
 start(R){ const g=[]; for(let i=0;i<5;i++) g.push({c:.45+R()*.4,d:.3+R()*.22,f:i<3?i:Math.floor(R()*3),op:i===4}); return {R,s:0,g,i:0,niv:0,et:0,fl:0,pause:0,res:[]}; },
 vit(v,n){ return v.d*(v.f===1?1-.45*n:v.f===2?1+.6*n:1); },
 step(w,dt,I){ const v=w.g[w.i]; if(!v) return; w.info='Verre '+(w.i+1)+'/5';
  if(w.et===0){ if(I.down) w.et=1; }
  if(w.et===1){ w.niv+=this.vit(v,w.niv)*dt; if(!I.down||w.niv>=1.08){ w.et=2; w.fl=.28; } }
  else if(w.et===2){ w.niv+=this.vit(v,w.niv)*dt*Math.max(0,w.fl/.28); w.fl-=dt; if(w.fl<=0){ const d=Math.abs(w.niv-v.c)*100, p=w.niv>1?0:Math.max(0,Math.round(20-d*2)); w.s+=p; w.res.push(p); w.et=3; w.pause=1.4;
    dire(w,w.niv>1?'Ça déborde ! 0':p>=18?'Parfait ! +'+p:'+'+p,w.niv>1||p<6?'#ff8a8a':p>=18?'#7CFFB2':'#ffd60a',150); son.bip(p>=18?880:p?520:140,.12); } }
  else if(w.et===3){ w.pause-=dt; if(w.pause<=0){ w.i++; w.niv=0; w.et=0; if(w.i>=5) w.over=1; } }
  w.niv=Math.min(w.niv,1.08); },
 draw(x,w){ fond(x,'#fdf0d5','#f3d9b1'); x.fillStyle='#b5835a'; x.fillRect(0,480,W,80); const v=w.g[Math.min(w.i,4)], [wb,wt]=this.FO[v.f], Y=n=>480-250*n, Lx=n=>200-(wb+(wt-wb)*n)/2, Rx=n=>200+(wb+(wt-wb)*n)/2, n=Math.min(w.niv,1), col=this.LI[Math.min(w.i,4)], verse=w.et===1||w.et===2;
  x.save(); x.translate(222,92); x.rotate(verse?2.2:1.75); pave(x,-16,-50,32,70,10,'#2a6f4f'); x.fillStyle='#2a6f4f'; x.fillRect(-7,-72,14,24); x.restore();
  if(verse){ x.strokeStyle=col; x.lineWidth=w.et===1?8:Math.max(1,8*w.fl/.28); x.beginPath(); x.moveTo(204,108); x.lineTo(202,Y(n)); x.stroke(); }
  const forme=()=>{ x.beginPath(); x.moveTo(Lx(1),230); x.lineTo(Lx(0),480); x.lineTo(Rx(0),480); x.lineTo(Rx(1),230); };
  if(!v.op||w.et===3){ x.fillStyle=col; x.beginPath(); x.moveTo(Lx(0),480); x.lineTo(Rx(0),480); x.lineTo(Rx(n),Y(n)); x.lineTo(Lx(n),Y(n)); x.fill(); }
  if(w.niv>1){ x.fillStyle=col; x.fillRect(Rx(1)-3,230,7,250); x.fillRect(Lx(1)-4,230,7,250); }
  if(v.op&&w.et!==3){ x.fillStyle='#8a8fa8'; forme(); x.fill(); ecrit(x,'Verre opaque !',200,370,18,'#fff'); }
  x.strokeStyle='rgba(60,60,80,.85)'; x.lineWidth=4; forme(); x.stroke();
  x.strokeStyle='#d00'; x.lineWidth=3; x.setLineDash([8,6]); x.beginPath(); x.moveTo(Lx(v.c)-14,Y(v.c)); x.lineTo(Rx(v.c)+14,Y(v.c)); x.stroke(); x.setLineDash([]); ecrit(x,'◀',Rx(v.c)+28,Y(v.c),18,'#d00');
  if(w.et===0) ecrit(x,'Appuie pour verser',200,520,18,'#fff');
  w.res.forEach((p,i)=>ecrit(x,String(p),110+i*45,545,16,p>=18?'#7CFFB2':p?'#fff':'#ff8a8a')); }});

/* 14. La grotte */
mk('b1grotte',{ico:'🚁',nom:'La grotte',txt:'Maintiens pour monter, lâche pour descendre, ne touche rien',aide:'Garde le doigt appuyé pour monter, lâche pour descendre.',pc:'Sur PC : maintiens le clic ou espace.',duree:45000,max:1500,surv:1,bot:[25,150],dire:s=>s+' m',
 start(R){ return {R,s:0,y:280,vy:0,d:0,sg:[],c:290,gr:1.2}; },
 gen(w){ while(w.sg.length*16<w.d+W+64){ const i=w.sg.length, g=Math.max(145,300-i*.32); w.c=cl(w.c+(w.R()-.5)*30+(290-w.c)*.02,g/2+45,H-g/2-15);
   if(i>40&&i%38===0&&w.R()<.8){ const h=g*.42, p=w.R()<.5?[w.c-g/2,w.c-g/2+h]:[w.c+g/2-h,w.c+g/2]; w.sg.push({c:w.c,g,p},{c:w.c,g,p}); } else w.sg.push({c:w.c,g,p:null}); } },
 step(w,dt,I){ this.gen(w); if(w.gr>0){ w.gr-=dt; if(I.down) w.gr=0; else return; }
  w.vy+=(I.down?-1500:850)*dt; w.vy=cl(w.vy,-360,380); w.y+=w.vy*dt; const v=200+5*w.t; w.d+=v*dt; w.s=Math.floor(w.d/25);
  const hx=w.d+110; for(let i=Math.floor((hx-14)/16);i<=Math.floor((hx+14)/16);i++){ const s=w.sg[i]; if(!s) continue; if(w.y-11<s.c-s.g/2||w.y+11>s.c+s.g/2||s.p&&w.y+11>s.p[0]&&w.y-11<s.p[1]){ w.over=1; dire(w,'Crash !','#ff8a8a',cl(w.y-40,80,500)); son.bip(100,.35,.12,'sawtooth'); break; } } },
 draw(x,w){ x.fillStyle='#4a3426'; x.fillRect(0,0,W,H); const i0=Math.floor(w.d/16);
  for(let i=i0;i<i0+28;i++){ const s=w.sg[i]; if(!s) continue; const sx=i*16-w.d; x.fillStyle='#10263d'; x.fillRect(sx,s.c-s.g/2,17,s.g); if(s.p){ x.fillStyle='#6b4a33'; x.fillRect(sx,s.p[0],17,s.p[1]-s.p[0]); } }
  emo(x,'🚁',110,w.y,34); if(w.gr>0) ecrit(x,'Appuie pour monter !',200,H-60,20,'#fff'); }});

/* 15. La roue aux fléchettes */
mk('b1roue',{ico:'🎡',nom:'La roue aux fléchettes',txt:'Plante tes fléchettes dans la roue sans toucher les autres',aide:'Touche pour lancer une fléchette. Si elle touche une autre fléchette, c’est fini ! Pomme : +2.',pc:'Sur PC : clic ou espace.',duree:40000,max:600,surv:1,bot:[8,26],dire:s=>s+' pts',
 start(R){ const w={R,s:0,an:0,vi:0,niv:0,pause:0}; this.niveau(w); return w; },
 niveau(w){ w.niv++; w.fl=[]; w.po=[]; const k=Math.min(5,w.niv-1); for(let z=0;z<300&&w.fl.length<k;z++){ const a=w.R()*TAU; if(w.fl.every(b=>ecart(a,b)>.5)) w.fl.push(a); }
  for(let z=0;z<300&&w.po.length<2;z++){ const a=w.R()*TAU; if([...w.fl,...w.po].every(b=>ecart(a,b)>.45)) w.po.push(a); }
  w.reste=5+w.niv; w.base=1.5+w.niv*.35; w.cv=w.base; w.chg=w.t+1.5+w.R()*1.5; w.vol=null; },
 step(w,dt,I){ w.info='Roue '+w.niv; if(w.pause>0){ w.pause-=dt; if(w.pause<=0) this.niveau(w); return; }
  if(w.t>w.chg){ w.chg=w.t+1.2+w.R()*2; const k=w.R(), b=w.base; w.cv=w.niv<2?b*(k<.5?1:1.4):[b,-b,b*1.7,b*.4,-b*1.3][Math.floor(k*5)]; }
  w.vi+=(w.cv-w.vi)*Math.min(1,dt*3); w.an+=w.vi*dt;
  if(I.taps.length&&!w.vol&&w.reste>0){ w.vol={y:500}; son.bip(300,.04); }
  if(w.vol){ w.vol.y-=1700*dt; if(w.vol.y<=295){ const a=((Math.PI/2-w.an)%TAU+TAU)%TAU; w.vol=null;
   if(w.fl.some(b=>ecart(a,b)<.17)){ w.over=1; w.rate=1; dire(w,'Clang ! Perdu','#ff8a8a',380); son.bip(90,.35,.12,'square'); return; }
   w.fl.push(a); w.s++; w.reste--; son.bip(600,.05,.06,'triangle'); const p=w.po.findIndex(b=>ecart(a,b)<.24); if(p>=0){ w.po.splice(p,1); w.s+=2; dire(w,'Pomme ! +2','#7CFFB2',380); }
   if(w.reste===0){ w.s+=3; w.pause=.8; dire(w,'Roue finie ! +3','#ffd60a',380); son.bip(880,.15); } } } },
 draw(x,w){ fond(x,'#2d1b4e','#120a22'); const cx=200, cy=210;
  const dard=(X,Y,A,l=55)=>{ x.save(); x.translate(X,Y); x.rotate(A); x.strokeStyle='#ddd'; x.lineWidth=5; x.lineCap='round'; x.beginPath(); x.moveTo(0,0); x.lineTo(l,0); x.stroke(); x.fillStyle='#e63946'; x.beginPath(); x.moveTo(l-12,0); x.lineTo(l+4,-8); x.lineTo(l+4,8); x.fill(); x.restore(); };
  for(const a of w.fl) dard(cx+Math.cos(a+w.an)*82,cy+Math.sin(a+w.an)*82,a+w.an);
  x.save(); x.translate(cx,cy); x.rotate(w.an); rond(x,0,0,85,'#a0522d'); x.strokeStyle='rgba(0,0,0,.25)'; x.lineWidth=3; for(const r of [70,50,30]){ x.beginPath(); x.arc(0,0,r,0,TAU); x.stroke(); } x.beginPath(); for(let i=0;i<6;i++){ x.moveTo(0,0); x.lineTo(Math.cos(i)*85,Math.sin(i)*85); } x.stroke(); x.restore();
  for(const a of w.po) emo(x,'🍎',cx+Math.cos(a+w.an)*85,cy+Math.sin(a+w.an)*85,30);
  rond(x,cx,cy,10,'#ffd60a');
  if(w.vol) dard(200,w.vol.y,Math.PI/2); else if(w.reste>0&&!w.over&&w.pause<=0) dard(200,500,Math.PI/2);
  if(w.rate) dard(235,345,2.2);
  for(let i=0;i<w.reste-(w.vol?0:1);i++) rond(x,22,H-24-i*14,5,'#ddd'); }});

/* 16. Main de chirurgien */
mk('b1trace',{ico:'✍️',nom:'Main de chirurgien',txt:'Suis le chemin au doigt sans jamais en sortir',aide:'Pose le doigt sur le rond et suis le chemin jusqu’au drapeau. Sortir du chemin : −1.',pc:'Sur PC : maintiens le clic.',duree:25000,max:400,bot:[14,42],dire:s=>s+' pts',
 start(R){ const w={R,s:0,base:0,lg:50,zap:-1}; this.chemin(w); return w; },
 chemin(w){ const R=w.R, q=[[60+R()*80,510]], n=5+Math.floor(R()*2); let y=510; for(let k=1;k<=n;k++){ y-=420/n; q.push([k%2?250+R()*110:40+R()*110,y]); }
  const p=[]; for(let k=0;k<q.length-1;k++){ const [a,b]=q[k], [c,d]=q[k+1], m=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/6)); for(let i=0;i<m;i++) p.push([a+(c-a)*i/m,b+(d-b)*i/m]); } p.push(q.at(-1)); w.p=p; w.cur=0; w.on=0; w.zc=0; },
 step(w,dt,I){ const r=w.lg/2;
  if(I.down&&I.pid!=='clavier'&&I.x!=null){ const [px,py]=w.p[w.cur];
   if(!w.on){ if(dist(I.x,I.y,px,py)<r+6&&w.t-w.zap>.35) w.on=1; }
   else { let best=w.cur, bd=1e9; for(let i=Math.max(0,w.cur-12);i<Math.min(w.p.length,w.cur+16);i++){ const d=dist(I.x,I.y,w.p[i][0],w.p[i][1]); if(d<bd){ bd=d; best=i; } }
    if(bd>r+3){ w.on=0; w.base--; w.zc++; w.zap=w.t; dire(w,'Zap ! −1','#ff8a8a',cl(I.y-50,70,500)); son.bip(110,.15,.1,'square'); }
    else if(best>w.cur) w.cur=best;
    if(w.cur>=w.p.length-1){ w.base+=10+(w.zc?0:3); dire(w,w.zc?'Chemin fini ! +10':'Sans faute ! +13','#7CFFB2',200); son.bip(880,.15); w.lg=Math.max(24,w.lg-5); this.chemin(w); } } }
  else w.on=0;
  w.s=Math.max(0,w.base+Math.floor(w.cur/(w.p.length-1)*10)); w.info='Largeur '+Math.round(w.lg); },
 draw(x,w){ fond(x,'#fbf7ef','#efe6d6'); const P=w.p; x.lineCap=x.lineJoin='round';
  const tr=(a,b,c,l)=>{ x.strokeStyle=c; x.lineWidth=l; x.beginPath(); for(let i=a;i<=b;i++) i===a?x.moveTo(P[i][0],P[i][1]):x.lineTo(P[i][0],P[i][1]); x.stroke(); };
  tr(0,P.length-1,'#3d3d3d',w.lg+6); tr(0,P.length-1,'#d9d2c3',w.lg); if(w.cur>0) tr(0,w.cur,'#7bd88f',w.lg);
  const [ex,ey]=P.at(-1); emo(x,'🏁',ex,ey,30);
  const [px,py]=P[w.cur]; x.strokeStyle=w.on?'#2a9d5c':'#ff8c32'; x.lineWidth=4; x.beginPath(); x.arc(px,py,Math.max(4,w.lg/2-2+(w.on?0:3*Math.sin(w.t*8))),0,TAU); x.stroke();
  if(!w.on) ecrit(x,'Pose ton doigt ici',cl(px,90,310),py+w.lg/2+20>H-10?py-w.lg/2-20:py+w.lg/2+20,15,'#a0522d');
  if(w.zap>0&&w.t-w.zap<.2){ x.fillStyle='rgba(255,60,60,.3)'; x.fillRect(0,0,W,H); } }});

/* 17. Bulles de couleur */
mk('b1bulles',{ico:'🫧',nom:'Bulles de couleur',txt:'N’éclate que les bulles de la couleur demandée',aide:'Éclate seulement les bulles de la couleur annoncée en haut. Elle change souvent ! Erreur : −2.',pc:'Sur PC : clique sur les bulles.',duree:25000,max:400,bot:[14,32],dire:s=>s+' pt'+(s>1?'s':''),
 C:[['ROUGES','#ff4d5e'],['BLEUES','#3d8bff'],['VERTES','#2ecc71'],['JAUNES','#ffd23f']],
 start(R){ return {R,s:0,b:[],pro:0,ci:Math.floor(R()*4),chg:5,se:0,pf:[],ann:0}; },
 step(w,dt,I){ if(w.t>=w.chg){ w.ci=(w.ci+1+Math.floor(w.R()*3))%4; w.chg+=Math.max(2.8,4.6-w.t*.06); w.ann=w.t; son.bip(660,.1); }
  if(w.t>=w.pro){ w.b.push({x:30+w.R()*340,xx:0,y:H+30,r:22+w.R()*14,c:w.R()<.35?w.ci:Math.floor(w.R()*4),v:90+w.R()*60+w.t*4,ph:w.R()*6}); w.pro=w.t+Math.max(.17,.36-w.t*.006); }
  for(const b of w.b){ b.y-=b.v*dt; b.xx=b.x+Math.sin(w.t*2+b.ph)*12; }
  for(const t of I.taps){ if(t.k) continue; let m=null; for(const b of w.b) if(!b.mort&&dist(t.x,t.y,b.xx,b.y)<b.r+8) m=b; if(!m) continue; m.mort=1;
   if(m.c===w.ci){ w.se++; w.s+=1+(w.se>=8); son.bip(700+Math.min(w.se,12)*30,.05); w.pf.push([m.xx,m.y,w.t,1,m.r]); }
   else { w.se=0; w.s=Math.max(0,w.s-2); dire(w,'Mauvaise couleur ! −2','#ff8a8a',cl(m.y-30,80,500)); son.bip(140,.12,.1,'square'); w.pf.push([m.xx,m.y,w.t,0,m.r]); } }
  w.b=w.b.filter(b=>!b.mort&&b.y>-50); w.pf=w.pf.filter(p=>w.t-p[2]<.3); w.info=w.se>=8?'Série ×2 !':''; },
 draw(x,w){ fond(x,'#0b3d5c','#06213a');
  for(const b of w.b){ x.globalAlpha=.88; rond(x,b.xx,b.y,b.r,this.C[b.c][1]); x.globalAlpha=1; x.strokeStyle='rgba(255,255,255,.7)'; x.lineWidth=2; x.beginPath(); x.arc(b.xx,b.y,b.r,0,TAU); x.stroke(); rond(x,b.xx-b.r*.35,b.y-b.r*.35,b.r*.22,'rgba(255,255,255,.7)'); }
  for(const [a,b,t,ok,r] of w.pf){ x.strokeStyle=ok?'#fff':'#ff4d5e'; x.lineWidth=3; x.beginPath(); x.arc(a,b,r+(w.t-t)*80,0,TAU); x.stroke(); }
  const [n,c]=this.C[w.ci], k=w.t-w.ann<.6?1.25:1; x.fillStyle='rgba(0,0,0,.4)'; x.fillRect(0,38,W,46); rond(x,60,61,14*k,c); ecrit(x,'Éclate les '+n,215,61,22*k,c); }});

/* 18. Le gardien */
mk('b1gardien',{ico:'🧤',nom:'Le gardien',txt:'Arrête les tirs : trois buts encaissés et c’est fini',aide:'Glisse le doigt à gauche et à droite pour te placer devant le ballon.',pc:'Sur PC : la souris ou les flèches.',duree:35000,max:300,surv:1,bot:[10,26],dire:s=>s+' arrêt'+(s>1?'s':''),
 start(R){ return {R,s:0,x:200,tx:200,bu:0,b:[],pro:.9,fl:-1}; },
 step(w,dt,I){ if(I.kx) w.tx=cl(w.x+I.kx*150,40,360); else if(I.x!=null) w.tx=cl(I.x,40,360); w.x+=cl(w.tx-w.x,-950*dt,950*dt);
  if(w.t>=w.pro&&w.b.filter(b=>!b.f).length<(w.t>15?2:1)){ const sx=40+w.R()*320, k=w.R(), tx=k<.12?(w.R()<.5?12+w.R()*28:360+w.R()*28):60+w.R()*280, T=Math.max(.6,1.45-w.t*.025), ax=w.t>8?(w.R()-.5)*700:0;
   w.b.push({x:sx,y:60,vx:(tx-sx)/T-ax*T/2,vy:440/T,ax,f:0,rot:0}); w.pro=w.t+Math.max(.55,1.4-w.t*.025); }
  for(const b of w.b){ b.vx+=b.ax*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.rot+=dt*8;
   if(!b.f&&b.vy>0&&b.y+14>=461&&b.y-14<=479&&Math.abs(b.x-w.x)<52){ b.f=1; w.s++; b.vy=-Math.abs(b.vy)*.5; b.vx=(b.x-w.x)*6; b.ax=0; son.bip(520+Math.min(w.s,20)*20,.07); if(w.s%10===0) dire(w,w.s+' arrêts !','#7CFFB2'); }
   if(!b.f&&b.y>505){ b.f=2; if(b.x>50&&b.x<350){ w.bu++; w.fl=w.t; dire(w,'But ! ('+w.bu+'/3)','#ff8a8a',420); son.bip(150,.25,.1,'sawtooth'); if(w.bu>=3) w.over=1; } else dire(w,'À côté !','#e0e0e0',420); } }
  w.b=w.b.filter(b=>b.y<H+40&&b.y>-60); w.info='❌'.repeat(w.bu)+'⚪'.repeat(Math.max(0,3-w.bu)); },
 draw(x,w){ fond(x,'#2f9e5b','#237a45'); x.fillStyle='rgba(255,255,255,.07)'; for(let i=0;i<8;i+=2) x.fillRect(0,34+i*66,W,66);
  x.strokeStyle='rgba(255,255,255,.7)'; x.lineWidth=3; x.strokeRect(90,400,220,105); x.beginPath(); x.moveTo(0,505); x.lineTo(W,505); x.stroke();
  x.fillStyle='rgba(255,255,255,.18)'; x.fillRect(50,505,300,45); x.strokeStyle='rgba(255,255,255,.35)'; x.lineWidth=1; x.beginPath(); for(let i=50;i<=350;i+=15){ x.moveTo(i,505); x.lineTo(i,550); } for(let j=515;j<550;j+=12){ x.moveTo(50,j); x.lineTo(350,j); } x.stroke();
  x.fillStyle='#fff'; x.fillRect(44,500,8,52); x.fillRect(348,500,8,52);
  if(w.fl>0&&w.t-w.fl<.3){ x.fillStyle='rgba(255,60,60,.3)'; x.fillRect(0,0,W,H); }
  pave(x,w.x-38,461,76,18,9,'#ff9f1c'); emo(x,'🧤',w.x-30,466,26); emo(x,'🧤',w.x+30,466,26);
  for(const b of w.b){ x.save(); x.translate(b.x,b.y); x.rotate(b.rot); emo(x,'⚽',0,0,30); x.restore(); } }});

/* 19. Glisse le palet */
mk('b1palet',{ico:'🥌',nom:'Glisse le palet',txt:'6 palets vers la cible : vise juste, et gare à ne pas pousser les tiens',aide:'Glisse le doigt vers le haut pour lancer. Chaque palet compte là où il s’arrête !',pc:'Sur PC : clique, glisse vers le haut, relâche.',duree:40000,max:60,bot:[12,32],dire:s=>s+' pts',
 RG:[[22,10],[46,6],[70,3],[94,1]],
 pts(p){ const d=dist(p.x,p.y,200,150); for(const [r,v] of this.RG) if(d<=r) return v; return 0; },
 start(R){ return {R,s:0,n:0,p:[],cur:{x:200,y:500,vx:0,vy:0},pe:Math.round((R()-.5)*80),pause:0,vis:null}; },
 step(w,dt,I){ w.info='Palet '+Math.min(6,w.n+1)+'/6'; const c=w.cur;
  w.vis=c&&I.down&&I.pid!=='clavier'&&I.x!=null&&I.y<I.sy-10?[I.x-I.sx,I.y-I.sy]:null;
  if(c) for(const s of I.swipes){ const dx=s.x1-s.x0, dy=s.y1-s.y0, l=Math.hypot(dx,dy); if(dy<-20&&l>25){ const v=cl(l*3.4,150,1100); c.vx=dx/l*v; c.vy=dy/l*v; w.p.push(c); w.cur=null; son.bip(240,.08); break; } }
  let bouge=0; const P=w.p;
  for(let k=0;k<4;k++){ const h=dt/4;
   for(const p of P){ const v=Math.hypot(p.vx,p.vy); if(v<4){ p.vx=p.vy=0; continue; } bouge=1; const nv=Math.max(0,v-320*h); p.vx*=nv/v; p.vy*=nv/v; p.vx+=w.pe*h; p.x+=p.vx*h; p.y+=p.vy*h;
    if(p.x<16){ p.x=16; p.vx=Math.abs(p.vx)*.7; } if(p.x>W-16){ p.x=W-16; p.vx=-Math.abs(p.vx)*.7; } if(p.y<50){ p.y=50; p.vy=Math.abs(p.vy)*.6; } if(p.y>H-16){ p.y=H-16; p.vy=-Math.abs(p.vy)*.6; } }
   for(let i=0;i<P.length;i++) for(let j=i+1;j<P.length;j++){ const a=P[i], b=P[j], dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy); if(d<32&&d>0){ const nx=dx/d, ny=dy/d, o=(32-d)/2; a.x-=nx*o; a.y-=ny*o; b.x+=nx*o; b.y+=ny*o; const vr=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny; if(vr<0){ const q=.95*vr; a.vx+=q*nx; a.vy+=q*ny; b.vx-=q*nx; b.vy-=q*ny; if(vr<-60) son.bip(700,.04,.05); } } } }
  if(!w.cur&&!bouge){ if(w.pause<=0) w.pause=.6; else { w.pause-=dt; if(w.pause<=0){ w.n++; if(w.n>=6) w.over=1; else w.cur={x:200,y:500,vx:0,vy:0}; } } }
  w.s=P.reduce((t,p)=>t+this.pts(p),0); },
 draw(x,w){ fond(x,'#e8f6ff','#cfeaf7'); [[94,'#2b7fff'],[70,'#fff'],[46,'#e63946'],[22,'#fff']].forEach(([r,c])=>rond(x,200,150,r,c)); rond(x,200,150,4,'#333');
  x.strokeStyle='rgba(0,80,140,.25)'; x.lineWidth=2; x.beginPath(); x.moveTo(0,440); x.lineTo(W,440); x.stroke();
  if(w.pe) ecrit(x,'Pente '+(w.pe>0?'→':'←').repeat(Math.abs(w.pe)>25?2:1),200,300,16,'#3a6d8c');
  if(w.vis&&w.cur){ const [dx,dy]=w.vis; x.strokeStyle='rgba(0,0,0,.35)'; x.setLineDash([6,6]); x.lineWidth=2; x.beginPath(); x.moveTo(w.cur.x,w.cur.y); x.lineTo(w.cur.x+dx*1.6,w.cur.y+dy*1.6); x.stroke(); x.setLineDash([]); }
  for(const p of [...w.p,...(w.cur?[w.cur]:[])]){ rond(x,p.x,p.y+3,16,'rgba(0,0,0,.18)'); rond(x,p.x,p.y,16,'#c0392b'); rond(x,p.x,p.y,9,'#7f1d1d'); const v=p===w.cur?0:this.pts(p); if(v) ecrit(x,String(v),p.x+20,p.y-16,13,'#1d3557'); }
  if(w.cur&&!w.vis) ecrit(x,'⬆ glisse vers le haut',200,540,16,'#3a6d8c'); }});

/* 20. Casse-briques express */
mk('b1briques',{ico:'💥',nom:'Casse-briques express',txt:'Renvoie la balle et pulvérise un max de briques',aide:'Glisse le doigt pour bouger la raquette. Balle perdue : −3.',pc:'Sur PC : la souris ou les flèches.',duree:35000,max:600,bot:[12,32],dire:s=>s+' brique'+(s>1?'s':''),
 start(R){ const w={R,s:0,px:200,tx:200,b:{x:200,y:493,vx:0,vy:0,c:1},ct:1.2,nm:0}; this.mur(w); return w; },
 mur(w){ w.br=[]; for(let r=0;r<6;r++) for(let c=0;c<7;c++) w.br.push({x:14+c*53,y:70+r*24,w:49,h:20,hp:w.R()<.15+w.nm*.05?2:1,r}); w.nm++; },
 step(w,dt,I){ if(I.kx) w.tx=cl(w.px+I.kx*120,42,358); else if(I.x!=null) w.tx=cl(I.x,42,358); w.px+=cl(w.tx-w.px,-1400*dt,1400*dt);
  const b=w.b, sp=Math.min(700,420+w.t*7);
  if(b.c){ b.x=w.px; b.y=493; w.ct-=dt; if(I.taps.length||w.ct<=0){ b.c=0; const a=(w.R()-.5)*.8; b.vx=Math.sin(a)*sp; b.vy=-Math.cos(a)*sp; son.bip(400,.05); } return; }
  const v=Math.hypot(b.vx,b.vy)||1; b.vx*=sp/v; b.vy*=sp/v; const n=Math.max(1,Math.ceil(sp*dt/5));
  for(let k=0;k<n;k++){ const h=dt/n; b.x+=b.vx*h; b.y+=b.vy*h;
   if(b.x<8){ b.x=8; b.vx=Math.abs(b.vx); } if(b.x>W-8){ b.x=W-8; b.vx=-Math.abs(b.vx); } if(b.y<44){ b.y=44; b.vy=Math.abs(b.vy); }
   if(b.vy>0&&b.y+8>=501&&b.y-8<=515&&Math.abs(b.x-w.px)<50){ const a=cl((b.x-w.px)/50,-1,1)*1.05; b.vx=Math.sin(a)*sp; b.vy=-Math.cos(a)*sp; son.bip(330,.04); }
   for(const q of w.br){ if(q.hp<=0) continue; const cx=cl(b.x,q.x,q.x+q.w), cy=cl(b.y,q.y,q.y+q.h), dx=b.x-cx, dy=b.y-cy; if(dx*dx+dy*dy<64){ if(Math.abs(dx)>Math.abs(dy)) b.vx=(dx>0?1:-1)*Math.abs(b.vx); else b.vy=(dy>0||(!dy&&b.vy<0)?1:-1)*Math.abs(b.vy); q.hp--; if(!q.hp){ w.s++; son.bip(500+q.r*60,.05,.05,'square'); } else son.bip(250,.04); break; } }
   if(b.y>H+10){ w.s=Math.max(0,w.s-3); b.c=1; w.ct=1.2; dire(w,'Balle perdue ! −3','#ff8a8a',380); son.bip(120,.25,.1,'sawtooth'); break; } }
  if(w.br.every(q=>q.hp<=0)){ w.s+=5; dire(w,'Mur détruit ! +5','#7CFFB2',300); this.mur(w); b.c=1; w.ct=1; } },
 draw(x,w){ fond(x,'#141e30','#243b55');
  for(const q of w.br) if(q.hp>0){ pave(x,q.x,q.y,q.w,q.h,4,`hsl(${q.r*50},75%,${q.hp>1?38:58}%)`); if(q.hp>1){ x.strokeStyle='rgba(255,255,255,.6)'; x.lineWidth=2; x.strokeRect(q.x+3,q.y+3,q.w-6,q.h-6); } }
  pave(x,w.px-42,501,84,14,7,'#e0e0e0'); rond(x,w.b.x,w.b.y,8,'#fff');
  if(w.b.c) ecrit(x,'Touche pour lancer',200,450,18,'#fff'); }});

})();
