'use strict';
/* Douze duels. Trois familles :
   - temps réel (TR) : chacun calcule son propre personnage et envoie sa position ('t'), les coups partent en 'th' ;
   - à la balle (ping-pong, hockey) : la balle est calculée par celui vers qui elle va, puis passée à l'autre ;
   - tour par tour : l'arbitre calcule tout (morpion, échecs, tirs au but, billard, mini-golf). */
const TR={}; let W=null;
const deuxJoueurs=()=>{ const d=melange(actifs()).sort((a,b)=>(S.duels[a]||0)-(S.duels[b]||0)).slice(0,2); for(const i of d) S.duels[i]=(S.duels[i]||0)+1; return d; };
const pastilles=(e,q=e.q)=>q.map((i,k)=>`${PASTILLE[k]} ${nom(i)} <b>${+e.w[i]||0}</b>`).join(' · ');
const enVie=i=>S.j[i]&&!S.j[i].abs;

function tempsReel(k,o){ TR[k]=o; TEMPS_REEL.add(k); const but=o.but||3; return {ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.q=o.duel?deuxJoueurs():[...actifs()]; e.w={}; e.i=0; e.sv=hasard(2); e.gr=1+hasard(1e6); this.manche(e); },
 manche(e){ e.m={}; e.o=[]; e.clos=0; e.g=null; phase('pret',o.balle&&e.i?1500:2600); },
 donner(e,g){ e.g=g; if(g){ e.w[g]=(e.w[g]||0)+1; gagner(g,o.balle?20:40); } phase('res',o.balle?1300:3000); },
 action(e,p,a){ if(S.p!=='course'||!a.ko||!e.q.includes(p)||e.m[p]) return; e.m[p]=1; e.o.push(p); const v=e.q.filter(i=>!e.m[i]&&enVie(i));
  if(o.balle){ e.sv=e.q.indexOf(p); this.donner(e,e.q[1-e.sv]); }
  else if(o.arrivee){ if(!v.length) this.fin(e); else if(e.o.length===1) S.fin=Math.min(S.fin,Date.now()+12000); }
  else if(v.length<2&&!e.clos){ e.clos=1; S.fin=Math.min(S.fin,Date.now()+(v.length?700:50)); } },
 fin(e){
  if(S.p==='pret') return phase('course',o.duree||60000);
  if(S.p==='course'){ if(o.balle) return this.donner(e,null);
   if(o.arrivee){ e.o.forEach((p,i)=>i&&gagner(p,place[Math.min(i,3)]/2)); return this.donner(e,e.o[0]||null); }
   let v=e.q.filter(i=>!e.m[i]&&enVie(i)); if(v.length>1&&o.vie){ const l=i=>W?.j[i]?.l??0, h=Math.max(...v.map(l)); v=v.filter(i=>l(i)===h); } return this.donner(e,v.length===1?v[0]:null); }
  const h=Math.max(0,...Object.values(e.w)); if(h>=but||++e.i>=but*3||e.q.filter(enVie).length<2){ for(const i in e.w) if(e.w[i]===h&&h) gagner(i,60); return terminer(); } this.manche(e); },
 vue(e){ if(!loc.tr){ loc.tr=1; requestAnimationFrame(boucleTR); } const tel=matchMedia('(pointer:coarse)').matches;
  return {a:`<div class="centre"><p>${pastilles(e)} · en ${but}</p></div>`,v:'<canvas id="route" width="800" height="800" role="img" aria-label="Le terrain"></canvas>',
   k:!e.q.includes(moi)?'<p class="centre">Tu regardes, tu joueras au prochain match !</p>':o.zone?o.zone(tel):tel?`<div class="volant" ${o.bouton?'':'style="grid-template-columns:1fr"'}><div id="manette">${o.tel||'🕹️ Glisse ton pouce ici'}</div>${o.bouton?`<button id="turbo" class="pri">${o.bouton}</button>`:''}</div>`:`<p class="centre">${o.pc}</p>`}; }}; }

/* ---------- Commandes ---------- */
function dirige(){ const l=Math.hypot(stick.dx,stick.dy); if(stick.id!==null&&l>9){ const m=Math.max(l,34); return [stick.dx/m,stick.dy/m]; } const x=(touches.d?1:0)-(touches.g?1:0), y=(touches.b?1:0)-(touches.h?1:0), n=Math.hypot(x,y)||1; return [x/n,y/n]; }
const appui=t=>t-veutTurbo<200?(veutTurbo=0,true):false;
const doigt={id:null,x:0,y:0,dx:0,dy:0,abs:null};
$('scene').addEventListener('pointerdown',e=>{ if(!TR[S?.jeu]?.balle||e.pointerType==='mouse') return; if(e.target.id==='manette'||e.target.id==='route') Object.assign(doigt,{id:e.pointerId,x:e.clientX,y:e.clientY}); });
$('scene').addEventListener('pointermove',e=>{ const t=$('route'); if(!t||!TR[S?.jeu]?.balle) return; const r=t.getBoundingClientRect(), k=800/r.width;
  if(e.pointerType==='mouse') doigt.abs=[(e.clientX-r.left)*k,(e.clientY-r.top)*k]; else if(e.pointerId===doigt.id){ doigt.dx+=(e.clientX-doigt.x)*k*1.25; doigt.dy+=(e.clientY-doigt.y)*k*1.25; doigt.x=e.clientX; doigt.y=e.clientY; } });
for(const t of ['pointerup','pointercancel']) document.addEventListener(t,e=>{ if(e.pointerId===doigt.id) doigt.id=null; });

/* ---------- Moteur temps réel ---------- */
const rnd1=v=>Math.round(v*10)/10;
function eclats(x,y,n,c){ for(let i=0;i<n&&W.et.length<160;i++){ const a=Math.random()*6.3, v=80+Math.random()*320; W.et.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:.35+Math.random()*.35,c}); } }
function envoiTR(){ const m=W.moi, b=W.b, msg={ty:'t',p:W.pas,n:++W.num,e:[rnd1(m.x),rnd1(m.y),Math.round(m.a*100)/100,rnd1(m.vx),rnd1(m.vy),Math.round(m.l),m.mort,m.f]}; if(b) Object.assign(msg,{b:[b.x,b.y,b.vx,b.vy].map(rnd1),c:W.c,pr:W.pr}); if(S.jeu==='dino'&&JEUX.dino.coureur(S.e)===moi) msg.g=W.pieges; W.env=performance.now(); envoyer(msg); }
function finirTR(m,genre){ m.mort=genre; m.tm=performance.now(); if(genre===2) eclats(m.x,m.y,45,'#ffb02e'); envoiTR(); agir({ko:1}); }
function subirTR(m,k,t){ if(m.mort||k.length<3||!k.every(Number.isFinite)) return; const n=Math.min(1,1500/(Math.hypot(k[0],k[1])||1)); m.vx+=k[0]*n; m.vy+=k[1]*n; m.l-=Math.max(0,Math.min(48,k[2])); m.gl=t+350; W.sec=Math.min(12,3+k[2]*.4); }
function recevoirTR(m){ if(!W||!TR[S?.jeu]||m.p!==W.pas||!Array.isArray(m.e)||m.e.length<8||!m.e.every(Number.isFinite)) return; const o=W.j[m.de], t=performance.now(); if(!o||m.de===moi||m.n<=(o.n||0)) return;
  const [x,y,a,vx,vy,l,mort,f]=m.e; Object.assign(o,{n:m.n,r:t,c:{x,y,a},vx,vy,l}); if(f!==o.f){ o.f=f; o.tf=t; } if(o.tr) o.tr.push([x,y,f]);
  if(mort&&!o.mort){ o.mort=mort; o.tm=t; if(mort!==3){ o.x=x; o.y=y; } if(mort===2) eclats(x,y,45,'#ffb02e'); }
  if(S.jeu==='dino'&&m.de===JEUX.dino.coureur(S.e)&&Array.isArray(m.g)) W.pieges=m.g.slice(0,16).filter(p=>Array.isArray(p)&&p.every(Number.isFinite));
  const b=W.b; if(b&&Array.isArray(m.b)&&m.b.length===4&&m.b.every(Number.isFinite)&&S.e.q.includes(m.pr)&&(m.c>W.c||m.c===W.c&&W.pr!==moi&&m.de===W.pr)){ W.c=m.c; W.pr=m.pr; const px=b.x+b.dx, py=b.y+b.dy; [b.x,b.y,b.vx,b.vy]=m.b; b.x+=b.vx*.05; b.y+=b.vy*.05; b.dx=px-b.x; b.dy=py-b.y; if(Math.hypot(b.dx,b.dy)>200) b.dx=b.dy=0; } }
function toucheTR(m){ const o=TR[S?.jeu]; if(!o||S.p!=='course'||!W?.moi||m.p!==W.pas||m.a!==moi||!W.j[m.de]||!Array.isArray(m.k)) return; const t=performance.now(), k=m.k.map(Number); if(o.recu) return o.recu(W.moi,W.j[m.de],k,t,m.de); if(t-(W.choc[m.de]||0)<(o.delai||350)) return; W.choc[m.de]=t; subirTR(W.moi,k,t); eclats(W.moi.x,W.moi.y,12,'#fff3b0'); }
/* Deux corps ronds qui se cognent : le choc est appliqué chez moi et envoyé à l'autre */
function chocs(m,R,delai,effet,t){ for(const id in W.j){ const o=W.j[id]; if(o===m||o.mort) continue; const d=Math.hypot(m.x-o.x,m.y-o.y)||1; if(d>=R*2) continue; const nx=(m.x-o.x)/d, ny=(m.y-o.y)/d;
  if(t-(W.choc[id]||0)>delai){ W.choc[id]=t; const lui=Math.max(0,o.vx*nx+o.vy*ny), mien=Math.max(0,-(m.vx*nx+m.vy*ny)), a=effet(lui,mien), b=effet(mien,lui); envoyer({ty:'th',p:W.pas,a:id,k:[-nx*b[0],-ny*b[0],b[1]].map(rnd1)}); subirTR(m,[nx*a[0],ny*a[0],a[1]],t); eclats((m.x+o.x)/2,(m.y+o.y)/2,14,'#fff3b0'); envoiTR(); }
  m.x=o.x+nx*R*2; m.y=o.y+ny*R*2; } }
let derTR=0;
function boucleTR(){
  const o=TR[S?.jeu], toile=$('route'); if(!o||!enAuto()||!toile){ loc.tr=0; return; } requestAnimationFrame(boucleTR);
  const t=performance.now(), dt=Math.min(.05,(t-derTR)/1000), e=S.e; derTR=t; const cle=S.jeu+e.i+e.gr+e.q.join();
  if(!W||W.cle!==cle||S.p==='pret'&&W.pas){ W={cle,pas:0,num:0,j:{},moi:null,choc:{},et:[],sec:0,env:0,dep:0}; e.q.forEach((id,k)=>{ W.j[id]={x:400,y:400,a:0,vx:0,vy:0,l:100,mort:0,f:0,tf:0,gl:0,hs:0,k,coul:AUTOS[k],...o.depart(k,e.q.length,e)}; }); W.moi=W.j[moi]||null; o.monde?.(W,e); Object.assign(doigt,{dx:0,dy:0,abs:null}); }
  if(S.p==='course'&&W.pas!==S.pas){ W.pas=S.pas; W.dep=t-Math.max(0,S.duree-(fin-Date.now())); veutTurbo=0; }
  W.t=W.pas?(t-W.dep)/1000:0; const joue=S.p==='course'&&W.pas;
  if(joue){ if(robot) piloter(W.moi,t); if(W.moi) for(let r=dt;r>0&&!W.moi.mort;r-=.0125) o.pas(W.moi,Math.min(.0125,r),t); o.commun?.(dt,t); if(W.moi&&t-W.env>(W.moi.mort?500:65)) envoiTR(); }
  for(const id in W.j){ const q=W.j[id]; if(id===moi||!q.c||q.mort) continue; const av=joue?Math.min(.25,(t-q.r)/1000+.05):0, k=Math.min(1,dt*16), x=q.c.x+q.vx*av, y=q.c.y+q.vy*av; if(Math.hypot(x-q.x,y-q.y)>220){ q.x=x; q.y=y; } q.x+=(x-q.x)*k; q.y+=(y-q.y)*k; q.a+=angle(q.c.a-q.a)*k; }
  if(robot){ W.et=[]; return; }
  const x=toile.getContext('2d'); x.save(); W.sec=Math.max(0,W.sec-dt*40); if(W.sec&&!calme.matches) x.translate((Math.random()-.5)*W.sec,(Math.random()-.5)*W.sec); const tourne=o.balle&&e.q[1]===moi; if(tourne){ x.translate(800,800); x.rotate(Math.PI); } o.dessin(x,t,dt,e);
  W.et=W.et.filter(q=>(q.t-=dt)>0); for(const q of W.et){ q.x+=q.vx*dt; q.y+=q.vy*dt; x.globalAlpha=Math.min(1,q.t*3); x.fillStyle=q.c; x.fillRect(q.x-3,q.y-3,7,7); } x.globalAlpha=1; x.restore();
  if(o.recharge&&W.moi&&!W.moi.mort&&joue){ const c=Math.min(1,1-(W.moi.hs-t)/o.recharge); x.fillStyle='#000a'; x.fillRect(20,774,204,14); x.fillStyle=c>=1?'#ff8a2b':'#8d6a4a'; x.fillRect(22,776,200*c,10); }
  if(S.p==='pret') grosTexte(x,String(Math.max(1,Math.ceil((fin-Date.now())/(S.duree/3)))),'#ffd166',170); else if(S.p==='course'&&W.t<.7) grosTexte(x,'GO !','#ffd166',120); else if(S.p==='res'&&o.texte) grosTexte(x,o.texte(e),'#ffd166',80); else if(S.p==='res'){ const k=e.q.indexOf(e.g); grosTexte(x,k<0?'Égalité !':(S.j[e.g]?.n||'?')+(o.balle?' marque !':' gagne !'),k<0?'#fff':AUTOS[k],80); }
}
function grosTexte(x,s,c,f){ x.font=`800 ${f}px system-ui`; x.textAlign='center'; x.lineJoin='round'; x.lineWidth=14; x.strokeStyle='#0c0a20'; x.strokeText(s,400,430,760); x.fillStyle=c; x.fillText(s,400,430,760); }
function etiquette(x,o,id,h,vie){ if(vie){ x.fillStyle='#000a'; x.fillRect(o.x-31,o.y-h,62,9); x.fillStyle=o.l>50?'#3ddc97':o.l>25?'#ffd166':'#ff6b81'; x.fillRect(o.x-30,o.y-h+1,60*Math.max(0,o.l)/100,7); } x.font='700 19px system-ui'; x.textAlign='center'; x.lineWidth=4; x.strokeStyle='#000a'; const n=S.j[id]?.n||'?'; x.strokeText(n,o.x,o.y-h-7); x.fillStyle='#fff'; x.fillText(n,o.x,o.y-h-7); }
const chute=(o,t)=>o.mort?(o.mort===2?0:Math.max(0,1-(t-o.tm)/600)):1;
const pc='Flèches ou ZQSD pour bouger, <b>Espace</b> pour ', rayonSumo=t=>Math.max(120,300-Math.max(0,t-15)*7);

/* ---------- Balles : ping-pong et air hockey ---------- */
function mondeBalle(vit){ return (w,e)=>{ const s=suiteAlea(e.gr+e.i*977,3,100)[2], bas=e.sv===0?1:-1; w.b={x:400,y:400,vx:vit?(s<50?-1:1)*(90+s*1.6):0,vy:vit*bas,dx:0,dy:0}; if(!vit) w.b.y+=bas*90; w.c=0; w.pr=e.q[e.sv]; }; }
function bougerBalle(dt,R,rebond){ const b=W.b; b.dx*=Math.exp(-dt*12); b.dy*=Math.exp(-dt*12); b.x+=b.vx*dt; b.y+=b.vy*dt; if(b.x<R){ b.x=R; b.vx=Math.abs(b.vx)*rebond; } if(b.x>800-R){ b.x=800-R; b.vx=-Math.abs(b.vx)*rebond; } }
/* Je passe la balle quand elle file dans le camp d'en face */
function passer(m){ const b=W.b; if(W.pr===moi&&(m.k===0?b.y<400&&b.vy<0:b.y>400&&b.vy>0)){ W.c++; W.pr=S.e.q[1-m.k]; envoiTR(); } }
function suivreDoigt(m,dt,vit,yLibre){ const s=m.k?-1:1, ox=m.x, oy=m.y; if(doigt.abs){ const [x,y]=doigt.abs; m.x=s>0?x:800-x; if(yLibre) m.y=s>0?y:800-y; } m.x+=doigt.dx*s; if(yLibre) m.y+=doigt.dy*s; doigt.dx=doigt.dy=0; const kx=(touches.d?1:0)-(touches.g?1:0), ky=(touches.b?1:0)-(touches.h?1:0); if(kx||ky){ doigt.abs=null; m.x+=kx*s*vit*dt; if(yLibre) m.y+=ky*s*vit*dt; } return [ox,oy]; }

/* ---------- Circuits ---------- */
const CIRCUITS=[[[150,650],[120,250],[300,110],[430,300],[600,130],[700,400],[560,560],[680,690],[400,700]],[[400,690],[140,660],[110,400],[250,330],[250,130],[560,110],[690,250],[500,380],[690,560],[600,690]],[[400,700],[120,690],[110,480],[380,480],[380,330],[120,300],[130,110],[500,110],[690,180],[560,330],[690,480],[680,690]],
 [[400,690],[130,660],[110,400],[130,130],[400,110],[670,130],[690,400],[670,660]],
 [[400,700],[170,680],[110,520],[280,400],[110,270],[180,110],[400,230],[620,110],[690,270],[520,400],[690,520],[630,680]],
 [[420,700],[120,690],[120,560],[540,540],[560,430],[130,400],[120,250],[170,110],[640,110],[700,250],[690,560],[660,690]],
 [[400,700],[250,540],[110,690],[100,380],[260,300],[130,120],[420,110],[560,270],[700,130],[690,430],[540,480],[690,680]]].map(l=>{ const r=[]; l.forEach((_,i)=>{ const [a,b,c,d]=[-1,0,1,2].map(k=>l[(i+k+l.length)%l.length]); for(let k=0;k<12;k++){ const t=k/12, f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t); r.push([f(0),f(1)]); } }); return r; });
const LARGE=48, TOURS=4, circuit=e=>CIRCUITS[(e.i+e.gr)%CIRCUITS.length];
function dessinCircuit(x,l){ x.fillStyle='#2f6b45'; x.fillRect(0,0,800,800); x.lineJoin='round'; const trait=(w,c,d=[])=>{ x.setLineDash(d); x.lineWidth=w; x.strokeStyle=c; x.beginPath(); l.forEach(p=>x.lineTo(...p)); x.closePath(); x.stroke(); x.setLineDash([]); }; trait(LARGE*2+14,'#f7f4ff'); trait(LARGE*2+14,'#e63946',[26,26]); trait(LARGE*2,'#474b5c'); trait(3,'#ffffff55',[18,22]);
  const [a,b]=[l[0],l[1]], g=Math.atan2(b[1]-a[1],b[0]-a[0]); x.save(); x.translate(...a); x.rotate(g); for(let i=0;i<2;i++) for(let j=0;j<12;j++){ x.fillStyle=(i+j)%2?'#fff':'#111'; x.fillRect(i*8-8,j*8-48,8,8); } x.restore(); }

/* ---------- Épée ---------- */
function bonhomme(x,o,t){ const s=o.a<0?-1:1, av=t-o.tf, frappe=o.f===1&&av<320, marche=Math.abs(o.vx)>30&&o.y>599?Math.sin(t/70)*20:0, g=o.f===2?-1.2:frappe?(av<90?-1.9:av<200?.25:.7):-.6; x.save(); x.translate(o.x,o.y); if(o.mort) x.rotate(-s*Math.min(1.5,(t-o.tm)/250)); x.scale(s,1); x.lineCap='round'; x.lineWidth=13; x.strokeStyle=o.coul; x.beginPath(); x.moveTo(marche,0); x.lineTo(0,-42); x.lineTo(-marche-(marche?0:12),0); x.moveTo(0,-42); x.lineTo(0,-92); x.lineTo(26,-74); x.stroke(); x.fillStyle='#ffdfc2'; forme(x,[0,-116,19]); x.fillStyle=o.coul; x.fillRect(-20,-126,40,9); x.fillRect(-36,-125,18,6); x.translate(26,-74); x.rotate(g); x.strokeStyle='#7a5230'; x.lineWidth=8; x.beginPath(); x.moveTo(-8,0); x.lineTo(8,0); x.stroke(); x.strokeStyle=frappe?'#fff':'#cfd6ea'; x.lineWidth=7; x.beginPath(); x.moveTo(12,0); x.lineTo(82,0); x.stroke(); x.restore(); }

const DEB=JEUX.voitures, RESTE4={...JEUX}; for(const k in JEUX) delete JEUX[k];
Object.assign(JEUX,{voitures:DEB,
 pong:tempsReel('pong',{ico:'🏓',nom:'Ping-pong',txt:'Duel : renvoie la balle, elle accélère',duel:1,balle:1,but:5,duree:90000,tel:'👆 Glisse ici pour bouger ta raquette',pc:'Bouge ta souris, ou les flèches',
  depart:k=>({x:400,y:k?55:745}), monde:mondeBalle(430),
  pas(m,dt){ suivreDoigt(m,dt,900); m.x=Math.max(75,Math.min(725,m.x)); },
  commun(dt){ const b=W.b, m=W.moi; for(let r=dt;r>0;r-=.008){ bougerBalle(Math.min(.008,r),14,1); if(!m||m.mort||W.pr!==moi) continue; const s=m.k?-1:1, d=(m.y-b.y)*s; if(b.vy*s>0&&d<24&&d>-16&&Math.abs(b.x-m.x)<90){ const v=Math.min(1000,Math.hypot(b.vx,b.vy)*1.06), g=(b.x-m.x)/90*1.05; b.vx=Math.sin(g)*v; b.vy=-s*Math.cos(g)*v; b.y=m.y-s*25; eclats(b.x,b.y,8,'#fff3b0'); envoiTR(); } passer(m); if((b.y-400)*s>425){ finirTR(m,3); break; } } },
  dessin(x,t,dt,e){ x.fillStyle='#17664f'; x.fillRect(0,0,800,800); x.strokeStyle='#fff9'; x.lineWidth=6; x.strokeRect(12,12,776,776); x.setLineDash([22,16]); x.beginPath(); x.moveTo(0,400); x.lineTo(800,400); x.stroke(); x.setLineDash([]); for(const i of e.q){ const o=W.j[i]; x.fillStyle=o.coul; x.beginPath(); x.roundRect(o.x-75,o.y-11,150,22,11); x.fill(); } const b=W.b; x.fillStyle='#0004'; forme(x,[b.x+b.dx+5,b.y+b.dy+8,14]); x.fillStyle='#fff'; forme(x,[b.x+b.dx,b.y+b.dy,14]); }}),
 hockey:tempsReel('hockey',{ico:'🏒',nom:'Air hockey',txt:'Duel : le palet dans le but d\'en face',duel:1,balle:1,but:5,duree:90000,tel:'👆 Glisse ici pour bouger ton poussoir',pc:'Bouge ta souris, ou les flèches',
  depart:k=>({x:400,y:k?130:670}), monde:mondeBalle(0),
  pas(m,dt){ const [ox,oy]=suivreDoigt(m,dt,620,true); const d=Math.hypot(m.x-ox,m.y-oy), mx=1900*dt; if(d>mx){ if(!doigt.abs){ doigt.dx+=(m.x-ox)*(1-mx/d)*(m.k?-1:1); doigt.dy+=(m.y-oy)*(1-mx/d)*(m.k?-1:1); } m.x=ox+(m.x-ox)*mx/d; m.y=oy+(m.y-oy)*mx/d; } m.x=Math.max(46,Math.min(754,m.x)); m.y=m.k?Math.max(46,Math.min(360,m.y)):Math.max(440,Math.min(754,m.y)); const l=Math.min(1,dt*30); m.vx+=((m.x-ox)/dt-m.vx)*l; m.vy+=((m.y-oy)/dt-m.vy)*l; },
  commun(dt){ const b=W.b, m=W.moi; for(let r=dt;r>0;r-=.006){ const d1=Math.min(.006,r); bougerBalle(d1,30,.92); const f=Math.exp(-.35*d1); b.vx*=f; b.vy*=f; const but=Math.abs(b.x-400)<120; if(!but){ if(b.y<30){ b.y=30; b.vy=Math.abs(b.vy)*.92; } if(b.y>770){ b.y=770; b.vy=-Math.abs(b.vy)*.92; } } if(!m||m.mort||W.pr!==moi) continue; const dx=b.x-m.x, dy=b.y-m.y, d=Math.hypot(dx,dy)||1;
    if(d<74){ const nx=dx/d, ny=dy/d, v=(b.vx-m.vx)*nx+(b.vy-m.vy)*ny; b.x=m.x+nx*74; b.y=m.y+ny*74; if(v<0){ b.vx-=1.75*v*nx; b.vy-=1.75*v*ny; const q=Math.hypot(b.vx,b.vy); if(q>1150){ b.vx*=1150/q; b.vy*=1150/q; } if(v<-150) eclats(b.x-nx*30,b.y-ny*30,7,'#fff3b0'); envoiTR(); } b.x=Math.max(30,Math.min(770,b.x)); if(Math.abs(b.x-400)>=120) b.y=Math.max(30,Math.min(770,b.y)); }
    passer(m); if(m.k?b.y<-25:b.y>825){ finirTR(m,3); break; } } },
  dessin(x,t,dt,e){ x.fillStyle='#e9f1fb'; x.fillRect(0,0,800,800); x.lineWidth=6; x.strokeStyle='#ff6b81'; x.beginPath(); x.moveTo(0,400); x.lineTo(800,400); x.stroke(); x.strokeStyle='#6cc5ff'; x.beginPath(); x.arc(400,400,90,0,7); x.stroke(); e.q.forEach((i,k)=>{ const o=W.j[i]; x.fillStyle=o.coul; x.fillRect(270,k?0:784,260,16); x.fillStyle='#0003'; forme(x,[o.x+4,o.y+7,44]); x.fillStyle=o.coul; forme(x,[o.x,o.y,44]); x.fillStyle='#fff6'; forme(x,[o.x,o.y,20]); }); const b=W.b; x.fillStyle='#15132b'; forme(x,[b.x+b.dx,b.y+b.dy,30]); x.fillStyle='#4d4a86'; forme(x,[b.x+b.dx,b.y+b.dy,20]); }}),
 toupies:tempsReel('toupies',{ico:'🌀',nom:'Guerre des toupies',txt:'Cogne les autres toupies hors de l\'arène',vie:1,recharge:2200,bouton:'💥<br>Fonce',pc:pc+'foncer 💥',duree:60000,
  arene:e=>[0,1,4,13][(e.i+e.gr)%4], depart(k,n,e){ return departAuto(PISTES[this.arene(e)],k,n); },
  pas(m,dt,t){ const p=PISTES[this.arene(S.e)], [x,y]=dirige(), c=m.gl>t?.4:1; m.vx+=x*760*c*dt; m.vy+=y*760*c*dt; if(t>m.hs&&(x||y)&&appui(t)){ m.hs=t+2200; const n=Math.hypot(x,y); m.vx+=x/n*430; m.vy+=y/n*430; } const f=Math.exp(-1.1*dt); m.vx*=f; m.vy*=f; m.x+=m.vx*dt; m.y+=m.vy*dt; m.a=angle(m.a+dt*(6+m.l*.2)); m.l-=1.4*dt;
   for(const [ox,oy,r] of obstacles(p,W.t)){ const d=Math.hypot(m.x-ox,m.y-oy)||1; if(d>=r+32) continue; const nx=(m.x-ox)/d, ny=(m.y-oy)/d; m.x=ox+nx*(r+33); m.y=oy+ny*(r+33); if(t-(W.ob||0)>250){ W.ob=t; subirTR(m,[nx*480,ny*480,0],t); eclats(m.x,m.y,10,'#ffd166'); } }
   chocs(m,32,300,(lui,mien)=>[lui*.95+mien*.9+140,lui*.03],t); if(!auSol(p,m.x,m.y)) finirTR(m,1); else if(m.l<=0) finirTR(m,2); },
  dessin(x,t,dt,e){ const n=this.arene(e); x.drawImage(fondPiste(n),0,0); dessinerObstacles(x,PISTES[n],W.t); for(const i of e.q){ const o=W.j[i], k=chute(o,t); if(!k) continue; x.save(); x.translate(o.x,o.y); x.scale(k,k); x.fillStyle='#0005'; forme(x,[4,8,33]); x.rotate(i===moi?o.a:t/(o.l>40?45:90)); x.fillStyle=o.coul; x.beginPath(); for(let q=0;q<12;q++){ const r=q%2?25:35; x.lineTo(Math.cos(q*.5236)*r,Math.sin(q*.5236)*r); } x.fill(); x.fillStyle='#fff'; x.fillRect(-20,-4,40,8); x.fillStyle='#15132b'; forme(x,[0,0,9]); x.restore(); if(!o.mort) etiquette(x,o,i,52,true); } }}),
 sumo:tempsReel('sumo',{ico:'🥋',nom:'Sumo',txt:'Pousse l\'autre hors du cercle qui rétrécit',recharge:1700,bouton:'✋<br>Pousse',pc:pc+'charger ✋',duree:60000,delai:260,
  depart(k,n){ const g=Math.PI+k/n*2*Math.PI; return {x:400+Math.cos(g)*190,y:400+Math.sin(g)*190,a:angle(g+Math.PI)}; },
  pas(m,dt,t){ const [x,y]=dirige(), c=m.gl>t?.35:1; if(x||y) m.a=angle(m.a+angle(Math.atan2(y,x)-m.a)*Math.min(1,dt*11)); m.vx+=x*880*c*dt; m.vy+=y*880*c*dt; if(t>m.hs&&appui(t)){ m.hs=t+1700; m.vx+=Math.cos(m.a)*480; m.vy+=Math.sin(m.a)*480; } const f=Math.exp(-3.1*dt); m.vx*=f; m.vy*=f; m.x+=m.vx*dt; m.y+=m.vy*dt; chocs(m,42,260,(lui,mien)=>[lui*1.5+mien*.45+70,0],t); if(Math.hypot(m.x-400,m.y-400)>rayonSumo(W.t)) finirTR(m,1); },
  dessin(x,t,dt,e){ const r=rayonSumo(W.t); x.fillStyle='#4a2d23'; x.fillRect(0,0,800,800); x.fillStyle='#d9b27c'; x.fillRect(50,50,700,700); x.fillStyle='#fff3d6'; forme(x,[400,400,r+12]); x.fillStyle='#e5c48f'; forme(x,[400,400,r]); x.fillStyle='#fff'; x.fillRect(340,365,10,70); x.fillRect(450,365,10,70);
   for(const i of e.q){ const o=W.j[i], k=chute(o,t); if(!k) continue; x.save(); x.translate(o.x,o.y); x.rotate(o.a); x.scale(k,k); x.fillStyle='#0004'; forme(x,[4,6,43]); x.fillStyle='#f2c199'; forme(x,[24,-31,14]); forme(x,[24,31,14]); forme(x,[0,0,42]); x.strokeStyle=o.coul; x.lineWidth=13; x.beginPath(); x.arc(0,0,36,0,7); x.stroke(); x.fillStyle='#f7d0ad'; forme(x,[6,0,20]); x.fillStyle='#1b1626'; forme(x,[-2,0,14]); forme(x,[-14,0,7]); x.restore(); if(!o.mort) etiquette(x,o,i,54); } }}),
 course:tempsReel('course',{ico:'🏁',nom:'Course de voitures',txt:'7 circuits, 4 tours : premier arrivé !',arrivee:1,but:2,duree:120000,pc:'Flèches ou ZQSD pour conduire. Freine avant les virages, sinon tu sors de la route !',
  depart(k,n,e){ const l=circuit(e), i=l.length-3-(k>>1)*4, [x,y]=l[i], q=l[i+1], g=Math.atan2(q[1]-y,q[0]-x), c=k%2?22:-22; return {x:x-Math.sin(g)*c,y:y+Math.cos(g)*c,a:g,av:-(l.length-i)}; },
  pas(m,dt,t){ const l=circuit(S.e), N=l.length; let gaz, tour; const [x,y]=dirige(); if(stick.id!==null){ const d=x||y?angle(Math.atan2(y,x)-m.a):0; tour=Math.max(-1,Math.min(1,d*5)); gaz=Math.min(1,Math.hypot(x,y))*(Math.abs(d)>2?.45:1); } else { gaz=(touches.h?1:0)-(touches.b?.6:0); tour=((touches.d?1:0)-(touches.g?1:0))*(gaz<0?-1:1); }
   let dm=1e9, mi=m.av; for(let k=-3;k<=9;k++){ const p=l[((m.av+k)%N+N)%N], d=Math.hypot(m.x-p[0],m.y-p[1]); if(d<dm){ dm=d; mi=m.av+k; } } if(mi>m.av) m.av=mi; const herbe=dm>LARGE+6;
   if(dm>170){ const p=l[(m.av%N+N)%N], q=l[((m.av+1)%N+N)%N]; Object.assign(m,{x:p[0],y:p[1],vx:0,vy:0,a:Math.atan2(q[1]-p[1],q[0]-p[0])}); }
   const ca=Math.cos(m.a), sa=Math.sin(m.a); m.a=angle(m.a+tour*3.9*Math.min(1,Math.hypot(m.vx,m.vy)/130)*dt); let av=m.vx*ca+m.vy*sa, co=-m.vx*sa+m.vy*ca; av=(av+gaz*(gaz<0?1050:560)*dt)*Math.exp(-(herbe?4.2:1.45)*dt); const tenue=(herbe?330:640)*dt, der=co*(1-Math.exp(-7*dt)); co-=Math.max(-tenue,Math.min(tenue,der)); m.gli=Math.abs(co)>75; m.vx=av*ca-co*sa; m.vy=av*sa+co*ca; m.x=Math.max(20,Math.min(780,m.x+m.vx*dt)); m.y=Math.max(20,Math.min(780,m.y+m.vy*dt)); chocs(m,17,300,(lui,mien)=>[lui*.5+mien*.5+40,0],t); m.f=Math.max(0,Math.min(TOURS,Math.floor(m.av/N))); if(m.av>=N*TOURS) finirTR(m,4); },
  dessin(x,t,dt,e){ const l=circuit(e); if(W.fond!==l){ W.fond=l; const c=W.image=document.createElement('canvas'); c.width=c.height=800; dessinCircuit(c.getContext('2d'),l); } const tr=W.image.getContext('2d'); for(const i of e.q){ const o=W.j[i], gl=Math.abs(-o.vx*Math.sin(o.a)+o.vy*Math.cos(o.a))>75; if(gl&&!o.mort){ tr.fillStyle='#15131f55'; for(const c of [-7,7]) forme(tr,[o.x-Math.cos(o.a)*13-Math.sin(o.a)*c,o.y-Math.sin(o.a)*13+Math.cos(o.a)*c,3]); } } x.drawImage(W.image,0,0); for(const i of e.q){ const o=W.j[i]; x.save(); x.translate(o.x,o.y); x.scale(.62,.62); dessinerVoiture(x,{x:0,y:0,a:o.a,coul:o.coul,l:100,mort:0},'',t); x.restore(); x.fillStyle='#0000'; etiquette(x,o,i,26); }
   const m=W.moi; if(m){ x.font='800 34px system-ui'; x.textAlign='left'; x.lineWidth=7; x.strokeStyle='#0c0a20'; const s=m.mort?'Arrivé ! 🏁':`Tour ${Math.min(TOURS,m.f+1)} sur ${TOURS}`; x.strokeText(s,18,42); x.fillStyle='#fff'; x.fillText(s,18,42); } }}),
 serpents:tempsReel('serpents',{ico:'🐍',nom:'Serpents',txt:'Ne touche aucune trace et reste en vie',but:3,duree:90000,pc:'Flèches gauche et droite (ou Q et D) pour tourner',
  depart(k,n){ const g=Math.PI+k/n*2*Math.PI+.35; return {x:400+Math.cos(g)*270,y:400+Math.sin(g)*270,a:angle(g+Math.PI*.7),tr:[]}; },
  pas(m,dt){ const v=150+Math.min(90,W.t*2.2); let r; if(stick.id!==null){ const [x,y]=dirige(); r=x||y?Math.max(-1,Math.min(1,angle(Math.atan2(y,x)-m.a)*6)):0; } else r=(touches.d?1:0)-(touches.g?1:0); m.a=angle(m.a+r*(2.7+v*.004)*dt); m.vx=Math.cos(m.a)*v; m.vy=Math.sin(m.a)*v; m.x+=m.vx*dt; m.y+=m.vy*dt; m.f=W.t%2.6>2.3?1:0; const d=m.tr.at(-1); if(!d||Math.hypot(m.x-d[0],m.y-d[1])>6) m.tr.push([m.x,m.y,m.f]); },
  commun(){ const m=W.moi; if(!m||m.mort||W.t<.5) return; if(m.x<16||m.y<16||m.x>784||m.y>784) return finirTR(m,3);
   for(const i in W.j){ const l=W.j[i].tr, n=i===moi?l.length-8:l.length; for(let k=1;k<n;k++){ const a=l[k-1], b=l[k]; if(a[2]||b[2]) continue; const ux=b[0]-a[0], uy=b[1]-a[1], q=Math.max(0,Math.min(1,((m.x-a[0])*ux+(m.y-a[1])*uy)/(ux*ux+uy*uy||1))); if(Math.hypot(m.x-a[0]-ux*q,m.y-a[1]-uy*q)<10) return finirTR(m,3); } } },
  dessin(x,t,dt,e){ x.fillStyle='#14233a'; x.fillRect(0,0,800,800); x.strokeStyle='#ffffff0d'; x.lineWidth=2; for(let k=0;k<=800;k+=50){ x.beginPath(); x.moveTo(k,0); x.lineTo(k,800); x.moveTo(0,k); x.lineTo(800,k); x.stroke(); } x.strokeStyle='#ff6b81'; x.lineWidth=16; x.strokeRect(4,4,792,792); x.lineCap=x.lineJoin='round';
   for(const i of e.q){ const o=W.j[i]; x.strokeStyle=o.coul; x.lineWidth=12; x.beginPath(); let haut=true; for(const p of [...o.tr,...(o.mort?[]:[[o.x,o.y,o.f]])]){ if(p[2]){ haut=true; continue; } haut?x.moveTo(p[0],p[1]):x.lineTo(p[0],p[1]); haut=false; } x.stroke(); x.save(); x.translate(o.x,o.y); x.rotate(o.a); x.fillStyle=o.mort?'#777':o.coul; forme(x,[0,0,11]); x.fillStyle='#fff'; forme(x,[4,-5,4]); forme(x,[4,5,4]); x.fillStyle='#111'; forme(x,[5,-5,2]); forme(x,[5,5,2]); x.restore(); if(W.t<3) etiquette(x,o,i,22); } }}),
 epee:tempsReel('epee',{ico:'⚔️',nom:'Duel à l\'épée',txt:'Avance, saute, pare et frappe',vie:1,bouton:'⚔️<br>Frappe',tel:'🕹️ ← → bouge, ↑ saute, ↓ pare',pc:'← → bouge, ↑ saute, ↓ pare, <b>Espace</b> frappe ⚔️',duree:60000,recharge:480,
  depart:(k,n)=>({x:n>2?120+k/(n-1)*560:k?600:200,y:600,a:k<n/2?1:-1}),
  pas(m,dt,t){ const [x,y]=dirige(), sol=m.y>=600, libre=m.gl<t; let pr=null; for(const i in W.j){ const o=W.j[i]; if(o!==m&&!o.mort&&(!pr||Math.abs(o.x-m.x)<Math.abs(pr.x-m.x))) pr=o; } if(pr&&m.f!==1) m.a=pr.x>m.x?1:-1;
   if(m.f===1&&t-m.tf>320){ m.f=0; } const pare=y>.6&&sol&&m.f!==1&&libre; if(m.f!==1&&(m.f===2)!==pare){ m.f=pare?2:0; m.tf=t; envoiTR(); }
   if(m.f===0&&t>m.hs&&libre&&appui(t)){ m.f=1; m.tf=t; m.hs=t+480; m.dj={}; m.vx+=m.a*120; envoiTR(); }
   if(libre){ const v=pare?0:Math.abs(x)>.3?Math.sign(x)*285:0; m.vx+=(v-m.vx)*Math.min(1,dt*(sol?14:5)); } else m.vx*=Math.exp(-2.5*dt); if(y<-.6&&sol&&libre) m.vy=-760; m.vy+=2100*dt; m.x+=m.vx*dt; if(m.x<40||m.x>760){ m.x=m.x<40?40:760; m.vx=0; } m.y+=m.vy*dt; if(m.y>=600){ m.y=600; m.vy=0; }
   if(m.f===1&&t-m.tf>90&&t-m.tf<220) for(const i in W.j){ const o=W.j[i], d=(o.x-m.x)*m.a; if(o===m||o.mort||m.dj[i]||d<-10||d>125||Math.abs(o.y-m.y)>85) continue; m.dj[i]=1; envoyer({ty:'th',p:W.pas,a:i,k:[m.a*430,-190,20]}); } },
  recu(m,o,k,t,de){ if(m.mort) return; if(k[2]===0){ subirTR(m,k,t); return; } if(t-(W.choc[de]||0)<250) return; W.choc[de]=t; if(m.f===2&&(o.x-m.x)*m.a>-10){ eclats(m.x+m.a*45,m.y-80,18,'#cfe6ff'); m.vx-=m.a*140; envoyer({ty:'th',p:W.pas,a:de,k:[m.a*330,0,0]}); return; } subirTR(m,k,t); eclats(m.x,m.y-80,16,'#fff3b0'); if(m.l<=0) finirTR(m,3); else envoiTR(); },
  dessin(x,t,dt,e){ const g=x.createLinearGradient(0,0,0,600); g.addColorStop(0,'#2b1f5c'); g.addColorStop(1,'#e2737f'); x.fillStyle=g; x.fillRect(0,0,800,800); x.fillStyle='#ffe9b8'; forme(x,[590,190,70]); x.fillStyle='#3d2a63'; x.beginPath(); x.moveTo(0,600); for(const [a,b] of [[0,430],[140,300],[260,420],[400,260],[560,440],[680,340],[800,450],[800,600]]) x.lineTo(a,b); x.fill(); x.fillStyle='#241a3f'; x.fillRect(0,602,800,198); x.fillStyle='#4a3a72'; x.fillRect(0,602,800,12);
   for(const i of e.q){ const o=W.j[i]; bonhomme(x,o,t); if(!o.mort) etiquette(x,o,i,158,true); } }}),

/* ---------- Tour par tour ---------- */
 morpion:{ico:'❌',nom:'Morpion',txt:'Duel : aligne 3 signes, premier à 2',
  init(e){ e.d=deuxJoueurs(); e.w={}; e.i=0; this.manche(e); }, manche(e){ e.c=Array(9).fill(0); e.t=e.i%2; e.g=null; e.l=[]; phase('tour',20000); },
  poser(e,c){ e.c[c]=e.t+1; const l=LIGNES.find(l=>l.every(q=>e.c[q]===e.t+1)); if(l){ e.l=l; e.g=e.t; const i=e.d[e.t]; e.w[i]=(e.w[i]||0)+1; gagner(i,50); phase('res',2800); } else if(e.c.every(Boolean)){ e.g=-1; phase('res',2500); } else { e.t=1-e.t; phase('tour',20000); } },
  action(e,p,a){ if(S.p==='tour'&&p===e.d[e.t]&&Number.isInteger(a.c)&&a.c>=0&&a.c<9&&!e.c[a.c]) this.poser(e,a.c); },
  fin(e){ if(S.p==='tour') return this.poser(e,melange(Array(9).keys()).find(c=>!e.c[c])); if(Math.max(0,...Object.values(e.w))>=2||++e.i>=5) terminer(); else this.manche(e); },
  vue(e){ return {a:`<h2 class="centre">${S.p==='res'?(e.g<0?'Match nul !':`🏆 ${nom(e.d[e.g])} !`):e.d[e.t]===moi?'À toi !':'Au tour de '+nom(e.d[e.t])}</h2><p class="centre">❌ ${nom(e.d[0])} <b>${+e.w[e.d[0]]||0}</b> · ⭕ ${nom(e.d[1])} <b>${+e.w[e.d[1]]||0}</b></p>`,b:`<div class="ttt">${e.c.map((v,i)=>`<button data-a='{"c":${i}}' aria-label="Case ${i+1}" class="${e.l.includes(i)?'bon':''}">${['','❌','⭕'][v]}</button>`).join('')}</div>`}; }},
 penalty:{ico:'⚽',nom:'Tirs au but',txt:'Duel : choisis ton coin, l\'autre plonge',
  init(e){ e.d=deuxJoueurs(); e.w={}; e.i=0; e.h=[[],[]]; this.tour(e); }, tour(e){ e.r={}; phase('tir',14000); },
  action(e,p,a){ const k=e.d.indexOf(p); if(S.p!=='tir'||k<0||e.r[k]||!Number.isInteger(a.c)||a.c<0||a.c>5) return; e.r[k]={c:a.c,q:Math.max(0,Math.min(1,+a.q||0))}; if(e.r[0]&&e.r[1]) this.res(e); },
  res(e){ const s=e.i%2, t=e.r[s]??={c:hasard(6),q:.9}, g=e.r[1-s]??={c:-1}; e.x=t.q>.8?2:t.c===g.c||t.c%3===g.c%3&&t.q>.22?1:0; e.h[s].push(e.x?0:1); if(!e.x){ const i=e.d[s]; e.w[i]=(e.w[i]||0)+1; gagner(i,25); } else if(e.x===1) gagner(e.d[1-s],15); phase('res',3200); },
  fin(e){ if(S.p==='tir') return this.res(e); e.i++; const [a,b]=e.h.map(h=>h.filter(Boolean).length); if(e.i%2===0&&(e.i>=10&&a!==b||e.i>=16)){ if(a!==b) gagner(e.d[a>b?0:1],60); terminer(); } else this.tour(e); },
  local(x){ const s=S.e.i%2; if(S.p!=='tir'||loc.pt===S.pas) return; if(x!=='stop'){ if(S.e.d[s]===moi) loc.pc={p:S.pas,c:+x}; else { loc.pt=S.pas; agir({c:+x}); } } else if(loc.pc?.p===S.pas){ const c=$('jcur').getBoundingClientRect(), j=$('jauge').getBoundingClientRect(); loc.pt=S.pas; agir({c:loc.pc.c,q:Math.abs((c.left+c.width/2-j.left)/j.width*2-1)}); } rendre(); },
  vue(e){ const s=e.i%2, tireur=e.d[s]===moi, gard=e.d[1-s]===moi, r=S.p==='res', t=e.r[s], g=e.r[1-s], fait=loc.pt===S.pas, ch=loc.pc?.p===S.pas?loc.pc.c:-1;
   return {a:`<p class="centre">${e.d.map((i,k)=>`${PASTILLE[k]} ${nom(i)} ${e.h[k].map(x=>x?'⚽':'✖️').join('')||'–'}`).join('<br>')}</p><h2 class="centre">${r?['⚽ BUT !','🧤 Arrêté !','😅 À côté !'][e.x]:tireur?(fait?'Tiré !':ch<0?'Où tires-tu ?':'Arrête le curseur au milieu !'):gard?(fait?'Tu vas plonger…':'Où plonges-tu ?'):nom(e.d[s])+' va tirer…'}</h2>`,
    b:`<div class="cage">${[0,1,2,3,4,5].map(i=>`<button data-x="${i}" aria-label="${['En haut','En bas'][i/3|0]} ${['à gauche','au centre','à droite'][i%3]}" ${r||fait||!tireur&&!gard?'disabled style="opacity:1"':''} class="${!r&&ch===i&&tireur?'sel':''}">${r?(e.x!==2&&t?.c===i?'<span class="vole">⚽</span>':'')+(g?.c===i?'<span class="vole">🧤</span>':''):''}</button>`).join('')}</div>`,
    c:tireur&&!r&&!fait&&ch>=0?'<div id="jauge"><i id="jcur"></i></div><button class="pri" data-x="stop" style="width:100%;margin-top:10px">TIRER !</button>':r&&e.x===2?'<p class="centre">Le ballon est parti dans les tribunes…</p>':''}; }},
 golf:{ico:'⛳',nom:'Mini-golf',txt:'5 trous, tous en même temps',
  init(e){ e.h=tirer(GOLF.length,5); e.i=0; this.trou(e); }, trou(e){ const [x,y]=GOLF[e.h[e.i]].d; e.r={}; for(const i of S.ordre) e.r[i]={x,y,n:0,f:0}; phase('jeu',90000); },
  action(e,p,a){ const r=e.r[p]; if(S.p!=='jeu'||!r||r.f||!Number.isFinite(a.a)||!(a.f>0&&a.f<=100)||a.n!==r.n) return; const s=lancerBille([[r.x,r.y]],0,a.a,a.f*8.5,mondeGolf(e)); while(!s.fini) avancer(s); const b=s.b[0]; e.r[p]={x:b.x,y:b.y,n:r.n+1,f:b.k?1:r.n>=7?2:0,v:[r.x,r.y,a.a,a.f],m:Math.round(s.t*1000)}; if(actifs().every(i=>!e.r[i]||e.r[i].f)) S.fin=Math.min(S.fin,Date.now()+s.t*1000+900); },
  fin(e){ if(S.p==='jeu'){ const d={}; for(const i in e.r) if(e.r[i].n) d[i]=e.r[i].f===1?e.r[i].n:9; const tri=[...new Set(Object.values(d))].sort((a,b)=>a-b); for(const i in d) if(d[i]<9) gagner(i,place[Math.min(tri.indexOf(d[i]),3)]/2+(d[i]===1?30:0)); phase('res',4000); } else if(++e.i<5) this.trou(e); else terminer(); },
  vue(e){ lancerTable(); const r=e.r[moi], res=S.p==='res'; return {a:`<div class="centre"><b>Trou ${e.i+1} sur 5</b><p>${S.ordre.filter(i=>e.r[i]).map(i=>`${nom(i)} : ${+e.r[i].n}${e.r[i].f===1?' ⛳':e.r[i].f?' ❌':''}`).join(' · ')}</p></div>`,v:'<canvas id="table" width="440" height="800" role="img" aria-label="Le parcours"></canvas>',d:`<p class="centre">${res?'Trou suivant…':r?.f===1?'⛳ Dans le trou ! On attend les autres.':r?.f?'8 coups, c\'est raté… On attend les autres.':'Tire en arrière puis lâche, comme un lance-pierre'}</p>`}; }},
 billard:{ico:'🎱',nom:'Billard',txt:'Duel : tes 4 billes, puis la noire',long:1,
  init(e){ e.d=deuxJoueurs(); e.b=TRIANGLE.map(p=>[...p]); e.t=0; e.c=[0,0]; e.n=0; e.info=''; phase('tour',45000); },
  tirer(e,a,f){ const s=lancerBille(e.b,0,a,f*13,TABLE); while(!s.fini) avancer(s); e.av=e.b; e.v=[a,f]; e.b=s.b.map(b=>[rnd1(b.x),rnd1(b.y),b.k]); const g=i=>i===0?0:i===9?3:i<5?1:2, t=e.t, moiC=e.c[t], reste=c=>e.av.some((b,i)=>g(i)===c&&!b[2]); let faute=e.b[0][2]||!s.premier||(moiC?g(s.premier)!==(reste(moiC)?moiC:3):s.premier===9);
   if(e.b[9][2]&&!e.av[9][2]) e.g=!faute&&moiC&&!e.b.some((b,i)=>g(i)===moiC&&!b[2])?t:1-t;
   else { const r=s.rentrees.filter(i=>i&&i!==9); if(!moiC&&r.length&&!faute){ e.c[t]=g(r[0]); e.c[1-t]=3-g(r[0]); } const garde=!faute&&r.some(i=>g(i)===e.c[t]); if(e.b[0][2]) e.b[0]=[220,600,0]; for(let k=0;k<40&&e.b.some((b,i)=>i&&!b[2]&&Math.hypot(b[0]-e.b[0][0],b[1]-e.b[0][1])<27);k++) e.b[0]=[60+k*47%320,600+k*4,0]; if(!garde) e.t=1-t; e.info=faute?'Faute ! ':garde?'Bien joué, rejoue ! ':''; }
   phase('roule',s.t*1000+500); },
  action(e,p,a){ if(S.p==='tour'&&p===e.d[e.t]&&Number.isFinite(a.a)&&a.f>0&&a.f<=100) this.tirer(e,a.a,a.f); },
  fin(e){ if(S.p==='tour'){ e.info='Trop lent ! '; e.t=1-e.t; if(++e.n>80) return terminer(); return phase('tour',45000); } if(S.p==='roule'){ if(e.g!==undefined){ gagner(e.d[e.g],150); gagner(e.d[1-e.g],30); return phase('res',4500); } if(++e.n>80) return terminer(); return phase('tour',45000); } terminer(); },
  vue(e){ lancerTable(); const c=k=>['⚪','🔴','🔵'][e.c[k]]; return {a:`<h2 class="centre">${S.p==='res'?`🏆 ${nom(e.d[e.g])} gagne !`:S.p==='roule'?'…':esc(e.info)+(e.d[e.t]===moi?'À toi !':'Au tour de '+nom(e.d[e.t]))}</h2><p class="centre">${c(0)} ${nom(e.d[0])} contre ${c(1)} ${nom(e.d[1])}</p>`,v:'<canvas id="table" width="440" height="800" role="img" aria-label="La table de billard"></canvas>',d:'<p class="centre">Tire en arrière puis lâche. La première bille rentrée donne ta couleur, la noire en dernier !</p>'}; }},
 echecs:{ico:'♟️',nom:'Échecs',txt:'Duel : les vraies règles',long:1,
  init(e){ e.d=deuxJoueurs(); Object.assign(e,{b:'rnbqkbnrpppppppp'+'.'.repeat(32)+'PPPPPPPPRNBQKBNR',t:0,r:'KQkq',pp:-1,n:0,der:[]}); phase('tour',120000); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.d[e.t]) return; if(a.abandon){ e.g=1-e.t; e.pq='abandon'; return this.clore(e); } if(!Number.isInteger(a.d)||!legaux(e,a.d).includes(a.v)) return; Object.assign(e,appliquer(e,a.d,a.v)); e.der=[a.d,a.v]; e.t=1-e.t; e.n++; const ech=enEchec(e); if(![...Array(64).keys()].some(q=>legaux(e,q).length)){ e.g=ech?1-e.t:-1; e.pq=ech?'échec et mat':'pat'; return this.clore(e); } if(e.n>300||!/[^.kK]/.test(e.b)){ e.g=-1; e.pq='partie nulle'; return this.clore(e); } phase('tour',120000); },
  clore(e){ if(e.g<0) e.d.forEach(i=>gagner(i,70)); else { gagner(e.d[e.g],200); gagner(e.d[1-e.g],30); } phase('res',7000); },
  fin(e){ if(S.p==='tour'){ e.g=1-e.t; e.pq='temps écoulé'; this.clore(e); } else terminer(); },
  local(x){ const e=S.e; if(S.p!=='tour'||e.d[e.t]!==moi) return; if(x==='abandon'){ if(confirm('Abandonner la partie ?')) agir({abandon:1}); return; } const q=+x, s=loc.ec?.p===S.pas?loc.ec.q:-1; if(s>=0&&legaux(e,s).includes(q)){ loc.ec=null; agir({d:s,v:q}); } else loc.ec=e.b[q]!=='.'&&blanc(e.b[q])===!e.t?{p:S.pas,q}:null; rendre(); },
  vue(e){ const noir=e.d[1]===moi, mien=S.p==='tour'&&e.d[e.t]===moi, s=mien&&loc.ec?.p===S.pas?loc.ec.q:-1, l=s>=0?legaux(e,s):[], ech=enEchec(e), roi=e.b.indexOf(e.t?'k':'K');
   return {a:`<h2 class="centre">${S.p==='res'?(e.g<0?'Match nul : ':`🏆 ${nom(e.d[e.g])} gagne : `)+esc(e.pq):(ech?'Échec ! ':'')+(mien?'À toi !':'Au tour de '+nom(e.d[e.t]))}</h2><p class="centre">⚪ ${nom(e.d[0])} contre ⚫ ${nom(e.d[1])}</p>`,
    b:`<div class="ech">${[...Array(64).keys()].map(k=>noir?63-k:k).map(q=>{ const c=e.b[q]; return `<button data-x="${q}" aria-label="${'abcdefgh'[q%8]}${8-(q>>3)} ${PIECES[c.toLowerCase()]?.[1]||''}" class="${(q+(q>>3))%2?'fon':''} ${q===s?'choi':''} ${e.der.includes(q)?'der':''} ${l.includes(q)?'pos':''} ${ech&&q===roi?'ech1':''} ${blanc(c)?'bl':'no'}">${PIECES[c.toLowerCase()]?.[0]||''}</button>`; }).join('')}</div>`,
    d:mien?'<div class="centre"><button data-x="abandon">🏳️ Abandonner</button></div>':''}; }}
},RESTE4);

const LIGNES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

/* ---------- Échecs : cases 0 à 63 depuis a8, blancs en majuscules ---------- */
const PIECES={k:['♚\uFE0E','roi'],q:['♛\uFE0E','dame'],r:['♜\uFE0E','tour'],b:['♝\uFE0E','fou'],n:['♞\uFE0E','cavalier'],p:['♟\uFE0E','pion']};
const CAV=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]], DIAG=[[1,1],[1,-1],[-1,1],[-1,-1]], DROIT=[[1,0],[-1,0],[0,1],[0,-1]];
const blanc=c=>c>='A'&&c<='Z', dansE=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
function menacee(b,q,w){ const X=q%8, Y=q>>3, est=(x,y,l)=>{ if(!dansE(x,y)) return false; const c=b[y*8+x]; return c!=='.'&&blanc(c)===w&&l.includes(c.toLowerCase()); };
  if(CAV.some(([i,j])=>est(X+i,Y+j,'n'))||[...DIAG,...DROIT].some(([i,j])=>est(X+i,Y+j,'k'))||[-1,1].some(i=>est(X+i,Y+(w?1:-1),'p'))) return true;
  for(const [L,p] of [[DIAG,'bq'],[DROIT,'rq']]) for(const [i,j] of L) for(let k=1;dansE(X+i*k,Y+j*k);k++) if(b[(Y+j*k)*8+X+i*k]!=='.'){ if(est(X+i*k,Y+j*k,p)) return true; break; } return false; }
const enEchec=e=>menacee(e.b,e.b.indexOf(e.t?'k':'K'),!!e.t);
function bruts(e,d){ const b=e.b, c=b[d], w=!e.t, l=[], X=d%8, Y=d>>3, p=c.toLowerCase(), libre=q=>b[q]==='.', essai=(x,y)=>{ if(!dansE(x,y)) return false; const q=y*8+x; if(libre(q)){ l.push(q); return true; } if(blanc(b[q])!==w) l.push(q); return false; };
  if(p==='p'){ const s=w?-1:1, q=d+s*8; if(dansE(X,Y+s)&&libre(q)){ l.push(q); if(Y===(w?6:1)&&libre(q+s*8)) l.push(q+s*8); } for(const i of [-1,1]) if(dansE(X+i,Y+s)){ const v=q+i; if(v===e.pp||!libre(v)&&blanc(b[v])!==w) l.push(v); } }
  else if(p==='n') CAV.forEach(([i,j])=>essai(X+i,Y+j)); else if(p==='k'){ [...DIAG,...DROIT].forEach(([i,j])=>essai(X+i,Y+j)); const o=w?60:4; if(d===o&&!menacee(b,d,!w)){ if(e.r.includes(w?'K':'k')&&libre(o+1)&&libre(o+2)&&!menacee(b,o+1,!w)) l.push(o+2); if(e.r.includes(w?'Q':'q')&&libre(o-1)&&libre(o-2)&&libre(o-3)&&!menacee(b,o-1,!w)) l.push(o-2); } }
  else for(const [i,j] of [...(p!=='r'?DIAG:[]),...(p!=='b'?DROIT:[])]) for(let k=1;essai(X+i*k,Y+j*k);k++); return l; }
function appliquer(e,d,v){ const b=[...e.b], c=b[d], p=c.toLowerCase(), w=blanc(c); if(p==='p'&&v===e.pp) b[v+(w?8:-8)]='.'; b[v]=p==='p'&&(v<8||v>55)?(w?'Q':'q'):c; b[d]='.'; if(p==='k'&&Math.abs(v-d)===2){ const g=v<d; b[g?v+1:v-1]=b[g?v-2:v+1]; b[g?v-2:v+1]='.'; } let r=e.r; for(const q of [d,v]) for(const x of ({60:'KQ',63:'K',56:'Q',4:'kq',7:'k',0:'q'})[q]||'') r=r.replace(x,''); return {b:b.join(''),r,pp:p==='p'&&Math.abs(v-d)===16?(d+v)/2:-1}; }
function legaux(e,d){ if(!(d>=0&&d<64)||e.b[d]==='.'||blanc(e.b[d])!==!e.t) return []; return bruts(e,d).filter(v=>enEchec({b:appliquer(e,d,v).b,t:e.t})===false); }

/* ---------- Billes : même calcul chez l'arbitre (résultat) et chez chacun (image) ---------- */
const POCHES=[[26,26],[414,26],[18,400],[422,400],[26,774],[414,774]], TABLE={x0:24,y0:24,x1:416,y1:776,R:13,trous:POCHES,rt:25,murs:[],frein:175,reb:.82,vmax:1e9};
const TRIANGLE=[[220,600,0],...[[220,230],[206,206],[248,182],[192,182],[234,206],[220,182],[206,158],[234,158]].map(p=>[...p,0]),[220,134,0]];
const GOLF=[
 {d:[220,710],t:[220,110],m:[[120,390,200,34]]},
 {d:[80,710],t:[360,100],m:[[24,520,270,30],[150,280,266,30]]},
 {d:[220,710],t:[220,400],m:[[120,470,200,28],[120,300,28,170],[292,300,28,170]]},
 {d:[90,710],t:[350,710],m:[[205,260,30,516]]},
 {d:[220,710],t:[220,90],m:[[220,560,38],[110,420,34],[330,420,34],[220,280,38]]},
 {d:[80,110],t:[80,690],m:[[24,220,250,28],[166,400,250,28],[24,580,250,28]]},
 {d:[220,720],t:[220,120],m:[[24,360,150,36],[266,360,150,36],[190,210,60,26]]},
 {d:[360,710],t:[80,100],m:[[24,560,150,30],[240,430,176,30],[24,300,190,30],[270,170,30,110]]},
 {d:[220,710],t:[220,90],m:[[24,540,170,26],[246,540,170,26],[24,320,170,26],[246,320,170,26]]},
 {d:[80,710],t:[360,710],m:[[205,330,30,446],[110,200,220,26]]},
 {d:[220,710],t:[220,240],m:[[140,320,160,26],[140,150,26,170],[274,150,26,170]]},
 {d:[80,710],t:[360,90],m:[[24,600,200,26],[216,460,200,26],[24,320,200,26],[216,180,200,26]]},
 {d:[220,710],t:[220,100],m:[[220,400,85],[90,230,30],[350,230,30],[90,570,30],[350,570,30]]},
 {d:[360,100],t:[80,700],m:[[180,24,28,480],[260,560,156,28]]},
 {d:[220,710],t:[60,60],m:[[24,140,120,26],[190,90,26,200],[120,420,200,34]]},
 {d:[220,400],t:[220,80],m:[[100,280,240,28],[100,280,28,200],[312,280,28,200]]},
 {d:[70,710],t:[370,710],m:[[130,610,26,166],[284,610,26,166],[200,470,40,90]]},
 {d:[220,710],t:[380,400],m:[[290,300,28,200],[120,520,170,28],[60,200,170,28]]},
 {d:[60,60],t:[380,740],m:[[120,24,26,330],[220,446,26,330],[320,24,26,330]]},
 {d:[220,720],t:[220,80],m:[[70,580,26],[150,500,26],[230,580,26],[310,500,26],[380,580,26],[110,300,26],[200,220,26],[290,300,26],[370,220,26]]}];
const mondeGolf=e=>{ const g=GOLF[e.h[e.i]]; return {x0:24,y0:24,x1:416,y1:776,R:10,trous:[g.t],rt:17,murs:g.m,frein:230,reb:.78,vmax:560}; };
function lancerBille(l,i,a,v,w){ const b=l.map(p=>({x:p[0],y:p[1],k:p[2]||0,vx:0,vy:0})); b[i].vx=Math.cos(a)*v; b[i].vy=Math.sin(a)*v; return {b,w,t:0,fini:false,premier:0,rentrees:[]}; }
function avancer(s){ const w=s.w, h=1/240, R=w.R; let bouge=false; s.t+=h;
  s.b.forEach((b,i)=>{ if(b.k) return; const v=Math.hypot(b.vx,b.vy); if(!v) return; const n=Math.max(0,v-w.frein*h); b.vx*=n/v; b.vy*=n/v; if(n) bouge=true; b.x+=b.vx*h; b.y+=b.vy*h;
   if(v<w.vmax&&w.trous.some(t=>Math.hypot(b.x-t[0],b.y-t[1])<w.rt)){ b.k=1; b.vx=b.vy=0; s.rentrees.push(i); return; }
   if(b.x<w.x0+R){ b.x=w.x0+R; b.vx=Math.abs(b.vx)*w.reb; } if(b.x>w.x1-R){ b.x=w.x1-R; b.vx=-Math.abs(b.vx)*w.reb; } if(b.y<w.y0+R){ b.y=w.y0+R; b.vy=Math.abs(b.vy)*w.reb; } if(b.y>w.y1-R){ b.y=w.y1-R; b.vy=-Math.abs(b.vy)*w.reb; }
   for(const m of w.murs){ const px=m.length===3?m[0]:Math.max(m[0],Math.min(m[0]+m[2],b.x)), py=m.length===3?m[1]:Math.max(m[1],Math.min(m[1]+m[3],b.y)), r=R+(m.length===3?m[2]:0), dx=b.x-px, dy=b.y-py, d=Math.hypot(dx,dy); if(d>=r||!d) continue; const nx=dx/d, ny=dy/d, q=b.vx*nx+b.vy*ny; b.x=px+nx*r; b.y=py+ny*r; if(q<0){ b.vx-=(1+w.reb)*q*nx; b.vy-=(1+w.reb)*q*ny; } } });
  for(let i=0;i<s.b.length;i++) for(let j=i+1;j<s.b.length;j++){ const a=s.b[i], c=s.b[j]; if(a.k||c.k) continue; const dx=c.x-a.x, dy=c.y-a.y, d=Math.hypot(dx,dy); if(d>=2*R||!d) continue; const nx=dx/d, ny=dy/d, q=(a.vx-c.vx)*nx+(a.vy-c.vy)*ny, e=(2*R-d)/2; a.x-=nx*e; a.y-=ny*e; c.x+=nx*e; c.y+=ny*e; if(q>0){ a.vx-=q*nx*.96; a.vy-=q*ny*.96; c.vx+=q*nx*.96; c.vy+=q*ny*.96; bouge=true; if(!i&&!s.premier) s.premier=j; } }
  if(!bouge||s.t>14) s.fini=true; }

let vise=null, films={}, derT=0;
const peutViser=()=>S?.jeu==='golf'?S.p==='jeu'&&S.e.r[moi]&&!S.e.r[moi].f&&!enFilm(moi):S?.jeu==='billard'&&S.p==='tour'&&S.e.d[S.e.t]===moi;
const enFilm=i=>films[i]&&!films[i].fini;
function lancerTable(){ if(!loc.tb&&!robot){ loc.tb=1; requestAnimationFrame(boucleTable); } }
$('scene').addEventListener('pointerdown',e=>{ if(e.target.id!=='table'||!peutViser()) return; e.preventDefault(); try{ e.target.setPointerCapture(e.pointerId); }catch{} vise={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,pas:S.pas}; });
$('scene').addEventListener('pointermove',e=>{ if(vise?.id!==e.pointerId) return; const r=$('table')?.getBoundingClientRect(); if(!r) return; vise.dx=(e.clientX-vise.x)*440/r.width; vise.dy=(e.clientY-vise.y)*440/r.width; });
document.addEventListener('pointerup',e=>{ if(vise?.id!==e.pointerId) return; const v=vise, f=forceVisee(v); vise=null; if(v.pas!==S.pas||!peutViser()||f<4) return; const a=Math.round(Math.atan2(-v.dy,-v.dx)*1e4)/1e4; agir(S.jeu==='golf'?{a,f,n:S.e.r[moi].n}:{a,f}); });
document.addEventListener('pointercancel',e=>{ if(vise?.id===e.pointerId) vise=null; });
const forceVisee=v=>Math.min(100,Math.round(Math.hypot(v.dx,v.dy)/2.1));
function jouerFilm(k,cle,creer,dt){ let f=films[k]; if(f?.cle!==cle){ f=films[k]=creer(); f.cle=cle; f.r=0; } f.r+=dt; while(!f.fini&&f.r>0){ avancer(f); f.r-=1/240; } return f; }
function boucleTable(){ const c=$('table'); if(!c||S?.jeu!=='golf'&&S?.jeu!=='billard'){ loc.tb=0; films={}; vise=null; return; } requestAnimationFrame(boucleTable);
  const t=performance.now(), dt=Math.min(.1,(t-derT)/1000), e=S.e, x=c.getContext('2d'), golf=S.jeu==='golf'; derT=t; let moiB=null;
  x.fillStyle=golf?'#7a5230':'#5b3420'; x.fillRect(0,0,440,800); x.fillStyle=golf?'#3f9d5a':'#14714f'; x.fillRect(24,24,392,752);
  const bille=(X,Y,R,co)=>{ x.fillStyle='#0004'; forme(x,[X+2,Y+4,R]); x.fillStyle=co; forme(x,[X,Y,R]); x.fillStyle='#fff8'; forme(x,[X-R*.3,Y-R*.35,R*.28]); };
  if(golf){ const g=GOLF[e.h[e.i]]; x.fillStyle='#ffffff12'; for(let k=0;k<8;k+=2) x.fillRect(24,24+k*94,392,94); x.fillStyle='#0c2b18'; forme(x,[g.t[0],g.t[1],17]); for(const m of g.m){ x.fillStyle='#5a3a20'; forme(x,m,5); x.fillStyle='#b98550'; forme(x,m); } x.fillStyle='#f7f4ff'; x.fillRect(g.t[0]-2,g.t[1]-62,4,62); x.fillStyle='#e63946'; x.beginPath(); x.moveTo(g.t[0]+2,g.t[1]-62); x.lineTo(g.t[0]+36,g.t[1]-50); x.lineTo(g.t[0]+2,g.t[1]-38); x.fill();
   S.ordre.forEach((i,k)=>{ const r=e.r[i]; if(!r) return; let b=r, fini=r.f===1; if(r.v){ const f=jouerFilm(i,e.i+'/'+r.n,()=>lancerBille([[r.v[0],r.v[1]]],0,r.v[2],r.v[3]*8.5,mondeGolf(e)),dt); if(!f.fini){ b=f.b[0]; fini=false; } } else delete films[i]; if(i===moi) moiB=b; if(!fini) bille(b.x,b.y,10,AUTOS[k]); }); }
  else { x.fillStyle='#0a0a12'; for(const p of POCHES) forme(x,[p[0],p[1],23]); let l=e.b.map(b=>({x:b[0],y:b[1],k:b[2]})); if(S.p==='roule'){ const f=jouerFilm('b',S.pas,()=>lancerBille(e.av,0,e.v[0],e.v[1]*13,TABLE),dt); if(!f.fini) l=f.b; } l.forEach((b,i)=>{ if(!b.k) bille(b.x,b.y,13,i===0?'#fff':i===9?'#15131f':i<5?'#e63946':'#2b7fff'); }); moiB=l[0]; }
  if(vise&&vise.pas===S.pas&&moiB){ const f=forceVisee(vise), a=Math.atan2(-vise.dy,-vise.dx); if(f>=4){ x.strokeStyle='#fff'; x.lineWidth=3; x.setLineDash([9,9]); x.beginPath(); x.moveTo(moiB.x,moiB.y); x.lineTo(moiB.x+Math.cos(a)*(golf?40+f*1.4:330),moiB.y+Math.sin(a)*(golf?40+f*1.4:330)); x.stroke(); x.setLineDash([]); x.fillStyle='#000a'; x.fillRect(120,782,200,12); x.fillStyle=f>75?'#ff6b81':f>40?'#ffd166':'#3ddc97'; x.fillRect(120,782,f*2,12); } }
}
