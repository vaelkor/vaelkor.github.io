'use strict';
/* =====================================================================================================
   JEUX EN CUBES (lot D) : deux petits jeux 3D tout en cubes. three.js (hébergé dans jeux/pavillon/lib/)
   n'est chargé qu'au lancement d'une partie.
   - Cache-cube (cachecube) : cache-cache dans une maison en cubes. Les cachés se déguisent en objet,
     le chercheur tape les objets suspects (une erreur lui coûte une tape). Un sifflet trahit les cachés.
   - Mini-monde (minimonde) : construction en cubes sur une île avec un thème tiré au hasard,
     tous ensemble ou chacun son île, puis visite (caméra qui tourne) et votes de 1 à 5 étoiles.
   Organisation (comme Survie) : l'hôte fait autorité.
   - Règles, phases, déguisements, tapes, votes : dans S.e, via agir() / diffuser() (fiables).
   - Temps réel : messages 't' (champ cb:1 ou mm:1).
     Cache-cube : chacun envoie sa position ~9 fois par seconde ; l'hôte envoie en plus celle des bots.
     Mini-monde : chacun envoie ses cubes posés/retirés par lots numérotés ; l'hôte les applique, accuse
     réception (h.a) et renvoie les modifications par lots versionnés (h.v, h.o), plus une photo complète
     (s) quand quelqu'un a raté un lot ou au changement de phase.
   - Les bots (ids « b:… » et le robot du salon) sont joués par l'hôte.
   Paramètres d'essai dans l'adresse : cbvite=N (tout va N fois plus vite), cbtel=1 (interface tactile).
   ===================================================================================================== */
(()=>{
const K1='cachecube', K2='minimonde';
const ICI=(document.currentScript&&document.currentScript.src)||location.href, BASE=new URL('pavillon/',ICI).href;
const QS=new URLSearchParams(location.search), VITE=Math.max(1,+QS.get('cbvite')||1);
const PI=Math.PI, TAU=PI*2, H=Math.hypot, borne=(v,a,b)=>Math.max(a,Math.min(b,v)), alea=(a,b)=>a+Math.random()*(b-a), auPifL=l=>l[Math.floor(Math.random()*l.length)];
const angleN=a=>Math.atan2(Math.sin(a),Math.cos(a)), r2=v=>Math.round(v*100)/100;
const tactile=()=>QS.has('cbtel')||matchMedia('(pointer:coarse)').matches, calmeM=matchMedia('(prefers-reduced-motion:reduce)');
const estBotC=id=>String(id).startsWith('b:')||!!S?.j?.[id]?.bot;
const present=id=>String(id).startsWith('b:')||!!(S?.j?.[id]&&!S.j[id].abs);
const nomC=id=>S?.e?.noms?.[id]||S?.j?.[id]?.n||'?';
const NOMS_B=['Bloxy','Cubitou','Pixou','Carrée','Brico','Dédé','Voxelle','Briquette'];
const COULJ=['#ff3b4e','#2f8bff','#35d07f','#ffd02e','#b06bff','#ff8a2b','#ff7ac8','#29d3e0','#f4f4ff','#a9744a'];
const duree=ms=>Math.round(ms/VITE), fmtT=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0'), resteS=()=>Math.max(0,Math.ceil((fin-Date.now())/1000));
function rng(g){ let a=(g>>>0)||1; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const hash3=(x,y,z)=>((Math.imul(x*73856093^y*19349663^z*83492791,2654435761)>>>0)%1000)/1000;
/* Joueurs de la partie : humains, robot du salon, puis bots joués par l'hôte */
function equipe(e,nb){ const act=actifs(), hum=act.filter(i=>!S.j[i].bot), rob=act.filter(i=>S.j[i].bot); e.ids=[...hum,...rob].slice(0,8); e.noms={}; const n=melange(NOMS_B); let k=0;
 const tot=Math.min(8,e.ids.length+nb); while(e.ids.length<tot){ const id='b:'+k; e.ids.push(id); e.noms[id]=n[k%n.length]+' 🤖'; k++; } for(const i of e.ids) if(!e.noms[i]) e.noms[i]=S.j[i]?.n||'?'; e.pts={}; for(const i of e.ids) e.pts[i]=0; }
function pts(e,id,x){ x=Math.max(0,Math.round(x)); e.pts[id]=(e.pts[id]||0)+x; if(S.j[id]) gagner(id,x); }

/* ---------- Sons (petit synthé WebAudio, rien à charger) ---------- */
const SND={x:null,on:(()=>{ try{ return localStorage.getItem('cb-son')!=='0'; }catch{ return true; } })(),
 init(){ if(robot) return; if(this.x){ if(this.x.state==='suspended') this.x.resume().catch(()=>{}); return; } try{ const x=this.x=new (window.AudioContext||window.webkitAudioContext)(); this.g=x.createGain(); this.g.gain.value=.55; this.g.connect(x.destination); const n=x.sampleRate, b=this.b=x.createBuffer(1,n,n), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; }catch{ this.x=null; } },
 ok(){ return !!(this.x&&this.on&&this.x.state==='running'); },
 osc(t,d,f1,f2,type,v,a=.005,o){ const x=this.x, s=x.createOscillator(), g=x.createGain(); s.type=type; s.frequency.setValueAtTime(f1,t); s.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+a+d); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+a+d); s.connect(g); g.connect(o||this.g); s.start(t); s.stop(t+a+d+.05); },
 bruit(t,d,f,v,type,o){ const x=this.x, s=x.createBufferSource(); s.buffer=this.b; const fl=x.createBiquadFilter(); fl.type=type||'lowpass'; fl.frequency.value=f; const g=x.createGain(); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(fl); fl.connect(g); g.connect(o||this.g); s.start(t,Math.random()*.5); s.stop(t+d+.05); },
 joue(n,v=1,pan){ if(!this.ok()) return; try{ const x=this.x, t=x.currentTime; let o=this.g; if(pan!=null&&x.createStereoPanner){ o=x.createStereoPanner(); o.pan.value=borne(pan,-1,1); o.connect(this.g); } SONS[n]?.(this,t,v,o); }catch{} }};
const SONS={
 pose:(A,t,v,o)=>{ A.osc(t,.06,560+Math.random()*160,300,'square',.06*v,.002,o); A.bruit(t,.05,2600,.1*v,'bandpass',o); },
 casse:(A,t,v,o)=>{ A.bruit(t,.18,900,.3*v,'lowpass',o); A.osc(t,.1,200,70,'triangle',.14*v,.002,o); },
 tape:(A,t,v,o)=>{ A.osc(t,.14,170,55,'sine',.45*v,.002,o); A.bruit(t,.09,1300,.22*v,'lowpass',o); },
 rate:(A,t,v,o)=>{ A.osc(t,.22,240,120,'sawtooth',.09*v,.005,o); A.osc(t+.14,.3,190,90,'sawtooth',.08*v,.005,o); },
 trouve:(A,t,v,o)=>{ [0,4,7,12,16].forEach((n,i)=>A.osc(t+i*.07,.22,523*2**(n/12),523*2**(n/12),'triangle',.11*v,.004,o)); },
 sifflet:(A,t,v,o)=>{ A.osc(t,.16,1500,2000,'sine',.12*v,.01,o); A.osc(t+.2,.32,2000,1250,'sine',.12*v,.01,o); },
 tic:(A,t,v,o)=>A.osc(t,.04,1200,1100,'square',.04*v,.001,o),
 gong:(A,t,v,o)=>{ A.osc(t,1.1,330,320,'triangle',.14*v,.01,o); A.osc(t,1.1,495,490,'sine',.07*v,.01,o); },
 pouf:(A,t,v,o)=>{ A.bruit(t,.28,1800,.22*v,'bandpass',o); A.osc(t,.18,300,900,'sine',.07*v,.01,o); },
 vote:(A,t,v,o)=>{ A.osc(t,.14,880,1320,'triangle',.09*v,.004,o); },
 fanfare:(A,t,v,o)=>{ [0,4,7,12,7,12].forEach((n,i)=>A.osc(t+i*.11,.26,392*2**(n/12),392*2**(n/12),'square',.05*v,.005,o)); }};

/* =====================================================================================================
   MOTEUR 3D COMMUN
   ===================================================================================================== */
let T=null, chargeT=null, G=null, boucleOn=false;
function charger(){ if(chargeT) return chargeT; chargeT=import(BASE+'lib/three.module.min.js').then(m=>(T=m)); chargeT.catch(err=>{ console.warn('[cubes] three.js',err); chargeT=null; }); return chargeT; }
const COULS=new Map(), coul=h=>{ let c=COULS.get(h); if(!c){ c=new T.Color(h); COULS.set(h,c); } return c; };
/* Faces d'un cube unité : normale, 4 coins (bas-gauche, bas-droite, haut-droite, haut-gauche vus de dehors), axes du plan */
const FACES=[[[1,0,0],[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],[1,2]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],[1,2]],[[0,1,0],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[0,2]],
 [[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[0,2]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],[0,1]],[[0,0,-1],[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],[0,1]]];
/* Un paquet de boîtes fusionnées en une seule géométrie (couleurs par sommet) */
class Lot{ constructor(){ this.p=[]; this.n=[]; this.c=[]; this.ix=[]; this.k=0; }
 quad(v,n,c,ao){ const i=this.k; for(let q=0;q<4;q++){ const m=ao?ao[q]:1; this.p.push(v[q][0],v[q][1],v[q][2]); this.n.push(n[0],n[1],n[2]); this.c.push(c.r*m,c.g*m,c.b*m); }
  if(ao&&ao[0]+ao[2]<ao[1]+ao[3]) this.ix.push(i+1,i+2,i+3,i+1,i+3,i); else this.ix.push(i,i+1,i+2,i,i+2,i+3); this.k+=4; }
 boite(x0,y0,z0,x1,y1,z1,h,bas=.8){ const c=typeof h==='string'?coul(h):h; for(const [n,cs] of FACES){ const v=cs.map(q=>[q[0]?x1:x0,q[1]?y1:y0,q[2]?z1:z0]); this.quad(v,n,c,n[1]?null:cs.map(q=>q[1]?1:bas)); } return this; }
 geo(){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.setIndex(this.ix); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }}
/* Maillage d'une grille de voxels : seules les faces visibles, avec ombrage d'angle (AO) par sommet */
const AOF=[.5,.68,.84,1];
function mailler(L,g,X,Y,Z,s,ox,oy,oz,couleurDe,hors){ const get=(i,j,k)=>(i<0||j<0||k<0||i>=X||j>=Y||k>=Z)?(hors?hors(i,j,k):0):g[(j*Z+k)*X+i], p=[0,0,0];
 for(let j=0;j<Y;j++) for(let k=0;k<Z;k++) for(let i=0;i<X;i++){ const v=g[(j*Z+k)*X+i]; if(!v) continue; let c=null;
  for(const [n,cs,[a,b]] of FACES){ const bi=i+n[0], bj=j+n[1], bk=k+n[2]; if(get(bi,bj,bk)) continue; if(!c) c=couleurDe(v,i,j,k); const ao=[], vs=[];
   for(const q of cs){ const sa=q[a]?1:-1, sb=q[b]?1:-1; p[0]=bi; p[1]=bj; p[2]=bk; p[a]+=sa; const s1=get(p[0],p[1],p[2])?1:0; p[0]=bi; p[1]=bj; p[2]=bk; p[b]+=sb; const s2=get(p[0],p[1],p[2])?1:0; p[a]+=sa; const s3=get(p[0],p[1],p[2])?1:0;
    ao.push(AOF[s1&&s2?0:3-s1-s2-s3]); vs.push([ox+(i+q[0])*s,oy+(j+q[1])*s,oz+(k+q[2])*s]); }
   L.quad(vs,n,c,ao); } } return L; }
function ciel(haut,bas){ const c=document.createElement('canvas'); c.width=4; c.height=256; const x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,256); g.addColorStop(0,haut); g.addColorStop(.7,bas); g.addColorStop(1,bas); x.fillStyle=g; x.fillRect(0,0,4,256); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return t; }
function etiquette(txt,coulT='#fff',fond='rgba(27,22,64,.78)',l=1.7){ const c=document.createElement('canvas'); c.width=320; c.height=72; const x=c.getContext('2d'); x.font='800 34px system-ui,sans-serif'; const w=Math.min(316,x.measureText(txt).width+34);
 if(fond){ x.fillStyle=fond; x.beginPath(); x.roundRect((320-w)/2,8,w,56,28); x.fill(); } x.fillStyle=coulT; x.textAlign='center'; x.textBaseline='middle'; if(!fond){ x.lineWidth=7; x.strokeStyle='#1b1640'; x.strokeText(txt,160,37,300); } x.fillText(txt,160,37,300);
 const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false})); s.scale.set(l,l*72/320,1); s.renderOrder=20; return s; }
function creerG(jeu){ const tel=tactile(), ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 ren.setPixelRatio(Math.min(devicePixelRatio||1,tel?1.5:1.75)); ren.shadowMap.enabled=true; ren.shadowMap.type=T.PCFSoftShadowMap; ren.outputColorSpace=T.SRGBColorSpace; ren.domElement.className='cb3-c';
 const el=document.createElement('div'); el.className='cb3'; el.append(ren.domElement); const ov=document.createElement('div'); ov.className='cb3-ov';
 ov.innerHTML=`<div class="cb3-haut"></div><div class="cb3-msg" aria-live="polite"></div><div class="cb3-centre"></div><div class="cb3-bas"></div><div class="cb3-noir" hidden></div><div class="cb3-coin"><button data-cb="son" aria-label="Couper ou remettre le son">${SND.on?'🔊':'🔇'}</button><button data-cb="plein" aria-label="Plein écran">⛶</button></div><div class="cb3-joy" hidden><i></i></div>`; el.append(ov);
 const g={jeu,ren,el,ov,scene:new T.Scene(),cam:new T.PerspectiveCamera(50,1,.1,500),rc:new T.Raycaster(),yaw:0,pitch:.9,dist:9,distMin:4,distMax:40,pitchMin:.3,pitchMax:1.35,pitchLibre:false,cible:null,sec:0,w:0,h:0,der:0,hud:{},geo:{},flot:[],joyZone:[.42,.45],dragT:0,
  q:s=>ov.querySelector(s)}; g.cible=new T.Vector3(); g.matV=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0}); entrees(g); creerParts(g); return g; }
function detruireG(){ if(!G) return; const g=G; G=null; try{ g.scene.traverse(o=>{ o.geometry?.dispose?.(); const m=o.material; for(const x of Array.isArray(m)?m:[m]){ x?.map?.dispose?.(); x?.dispose?.(); } }); g.ren.dispose(); g.ren.forceContextLoss?.(); }catch{} g.el.remove(); document.body.classList.remove('cb3-plein-b'); JOY.id=null; }
function hud(g,k,html){ if(g.hud[k]===html) return; g.hud[k]=html; const d=g.q('.cb3-'+k); if(d) d.innerHTML=html; }
function toast(g,txt,c='#fff',ms=2300){ if(!g) return; const m=g.q('.cb3-msg'), d=document.createElement('div'); d.textContent=txt; d.style.color=c; m.append(d); while(m.children.length>3) m.firstChild.remove(); setTimeout(()=>d.remove(),ms); }
function plein(g){ const on=!g.el.classList.contains('plein'); g.el.classList.toggle('plein',on); document.body.classList.toggle('cb3-plein-b',on); }
function ambiance(g,o){ g.scene.background=ciel(o.haut,o.bas); g.scene.fog=new T.Fog(o.bas,o.brume[0],o.brume[1]); g.scene.add(new T.HemisphereLight(0xe6f4ff,0x9a8466,o.hemi));
 const d=new T.DirectionalLight(0xfff0d8,o.soleil); d.castShadow=true; const s=d.shadow, q=tactile()?1024:2048; s.mapSize.set(q,q); Object.assign(s.camera,{left:-o.ombre,right:o.ombre,top:o.ombre,bottom:-o.ombre,near:1,far:120}); s.camera.updateProjectionMatrix(); s.bias=-.0004; s.normalBias=.03;
 g.scene.add(d,d.target); g.lum=d; g.lumOff=new T.Vector3(...o.dir); }
function majCam(g,dt){ const c=g.cam, cp=Math.cos(g.pitch); let sx=0,sy=0; if(g.sec>0){ g.sec=Math.max(0,g.sec-dt*2.2); if(!calmeM.matches){ sx=(Math.random()-.5)*g.sec*.35; sy=(Math.random()-.5)*g.sec*.35; } }
 c.position.set(g.cible.x+Math.sin(g.yaw)*cp*g.dist+sx,g.cible.y+Math.sin(g.pitch)*g.dist+sy,g.cible.z+Math.cos(g.yaw)*cp*g.dist); c.lookAt(g.cible.x+sx*.5,g.cible.y,g.cible.z);
 g.lum.position.copy(g.cible).add(g.lumOff); g.lum.target.position.copy(g.cible); }
function rayon(g,x,y){ g.rc.setFromCamera(new T.Vector2(x/g.w*2-1,-(y/g.h)*2+1),g.cam); return g.rc.ray; }
/* Petits cubes qui giclent (une seule InstancedMesh) */
function creerParts(g){ const n=280, m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.6}),n), z=new T.Matrix4().makeScale(0,0,0), c=new T.Color(1,1,1); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled=false;
 const P=[]; for(let i=0;i<n;i++){ m.setMatrixAt(i,z); m.setColorAt(i,c); P.push({v:0}); } g.scene.add(m); g.parts={m,P,i:0,o:new T.Object3D(),sol:0}; }
function jaillir(x,y,z,nb,cs,force=4,taille=.14){ if(!G?.parts) return; if(calmeM.matches) nb=Math.ceil(nb/3); const Q=G.parts, c=new T.Color();
 for(let k=0;k<nb;k++){ const i=Q.i=(Q.i+1)%Q.P.length, a=Math.random()*TAU, u=.3+Math.random(); Object.assign(Q.P[i],{v:1,x,y,z,vx:Math.cos(a)*force*u*.6,vy:force*(.5+Math.random()*.8),vz:Math.sin(a)*force*u*.6,t:0,d:alea(.55,1.1),s:taille*alea(.7,1.4),r:Math.random()*3}); c.set(auPifL(cs)); Q.m.setColorAt(i,c); } Q.m.instanceColor.needsUpdate=true; }
function majParts(g,dt){ const Q=g.parts, o=Q.o; let ch=false; for(let i=0;i<Q.P.length;i++){ const p=Q.P[i]; if(!p.v) continue; ch=true; p.t+=dt;
  if(p.t>=p.d){ p.v=0; o.scale.setScalar(0); } else { p.vy-=13*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; if(p.y<Q.sol+p.s/2){ p.y=Q.sol+p.s/2; p.vy*=-.45; p.vx*=.7; p.vz*=.7; } o.position.set(p.x,p.y,p.z); o.rotation.set(p.r+p.t*7,p.r*2+p.t*5,0); o.scale.setScalar(p.s*(1-p.t/p.d*.75)); }
  o.updateMatrix(); Q.m.setMatrixAt(i,o.matrix); } if(ch) Q.m.instanceMatrix.needsUpdate=true; }
/* Émojis qui montent (♪, ❌…) */
function flotter(g,txt,x,y,z,d=1.3,l=1.1){ const s=etiquette(txt,'#fff',null,l); s.position.set(x,y,z); g.scene.add(s); g.flot.push({s,t:0,d,y}); }
function majFlot(g,dt){ g.flot=g.flot.filter(f=>{ f.t+=dt; if(f.t>=f.d){ g.scene.remove(f.s); f.s.material.map.dispose(); f.s.material.dispose(); return false; } f.s.position.y=f.y+f.t*1.1; f.s.material.opacity=Math.min(1,(f.d-f.t)*3); return true; }); }

/* ---------- Commandes : clavier, souris, joystick tactile, glisser, pincer ---------- */
const TOUCHE={KeyW:'av',ArrowUp:'av',KeyS:'ar',ArrowDown:'ar',KeyA:'g',ArrowLeft:'g',KeyD:'d',ArrowRight:'d'}, CL={}, JOY={id:null,ox:0,oy:0,dx:0,dy:0};
const ecrit=()=>/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'');
document.addEventListener('keydown',e=>{ if(!G||e.ctrlKey||e.altKey||e.metaKey||ecrit()) return; const k=TOUCHE[e.code]; if(k){ CL[k]=1; if(e.code.startsWith('Arrow')) e.preventDefault(); } if(e.code==='Space') e.preventDefault(); if(!e.repeat) G.touche?.(e.code); });
document.addEventListener('keyup',e=>{ const k=TOUCHE[e.code]; if(k) CL[k]=0; });
addEventListener('blur',()=>{ for(const k in CL) CL[k]=0; });
function direction(){ let x=(CL.d?1:0)-(CL.g?1:0), y=(CL.av?1:0)-(CL.ar?1:0); if(JOY.id!=null){ const d=H(JOY.dx,JOY.dy); if(d>7){ x=JOY.dx/50; y=-JOY.dy/50; } } const n=H(x,y); return n>1?[x/n,y/n]:[x,y]; }
function montrerJoy(g){ const j=g.q('.cb3-joy'); if(!j) return; j.hidden=JOY.id==null; if(JOY.id!=null){ j.style.left=JOY.ox+'px'; j.style.top=JOY.oy+'px'; j.firstChild.style.transform=`translate(${JOY.dx}px,${JOY.dy}px)`; } }
function entrees(g){ const c=g.ren.domElement, P=new Map(); let pinch=null;
 const rel=e=>{ const r=c.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top,r.width,r.height]; };
 c.addEventListener('contextmenu',e=>e.preventDefault());
 c.addEventListener('pointerdown',e=>{ SND.init(); e.preventDefault(); const [x,y,w,h]=rel(e); try{ c.setPointerCapture(e.pointerId); }catch{}
  if(e.pointerType!=='mouse'&&g.joyOK&&JOY.id==null&&x<w*g.joyZone[0]&&y>h*g.joyZone[1]&&y<h-60){ Object.assign(JOY,{id:e.pointerId,ox:x,oy:y,dx:0,dy:0}); montrerJoy(g); return; }
  P.set(e.pointerId,{x0:x,y0:y,x,y,t0:performance.now(),b:e.button,bouge:false,souris:e.pointerType==='mouse'});
  if(P.size===2){ const [a,b]=[...P.values()]; pinch={d:H(a.x-b.x,a.y-b.y),dist:g.dist}; for(const q of P.values()) q.bouge=true; } });
 c.addEventListener('pointermove',e=>{ const [x,y]=rel(e); if(e.pointerType==='mouse') g.souris=[x,y];
  if(e.pointerId===JOY.id){ JOY.dx=x-JOY.ox; JOY.dy=y-JOY.oy; const d=H(JOY.dx,JOY.dy); if(d>50){ JOY.dx*=50/d; JOY.dy*=50/d; } montrerJoy(g); return; }
  const q=P.get(e.pointerId); if(!q) return; const dx=x-q.x, dy=y-q.y; q.x=x; q.y=y; if(!q.bouge&&H(x-q.x0,y-q.y0)>(q.souris?6:11)) q.bouge=true;
  if(pinch&&P.size>=2){ const [a,b]=[...P.values()]; g.dist=borne(pinch.dist*pinch.d/Math.max(20,H(a.x-b.x,a.y-b.y)),g.distMin,g.distMax); return; }
  if(q.bouge){ g.yaw-=dx*.0068; if(g.pitchLibre) g.pitch=borne(g.pitch+dy*.005,g.pitchMin,g.pitchMax); g.dragT=performance.now(); } });
 const fini=e=>{ if(e.pointerId===JOY.id){ JOY.id=null; JOY.dx=JOY.dy=0; montrerJoy(g); return; } const q=P.get(e.pointerId); if(!q) return; P.delete(e.pointerId); if(P.size<2) pinch=null;
  if(e.type==='pointerup'&&!q.bouge&&performance.now()-q.t0<650) g.tap?.(q.x,q.y,q.b===2?2:0); };
 c.addEventListener('pointerup',fini); c.addEventListener('pointercancel',fini); c.addEventListener('pointerleave',()=>{ g.souris=null; });
 c.addEventListener('wheel',e=>{ e.preventDefault(); g.dist=borne(g.dist*(e.deltaY>0?1.1:1/1.1),g.distMin,g.distMax); },{passive:false});
 g.ov.addEventListener('click',e=>{ const b=e.target.closest('[data-cb]'); if(!b) return; SND.init(); const k=b.dataset.cb;
  if(k==='son'){ SND.on=!SND.on; b.textContent=SND.on?'🔊':'🔇'; try{ localStorage.setItem('cb-son',SND.on?'1':'0'); }catch{} } else if(k==='plein') plein(g); else g.bouton?.(k,b); }); }

/* ---------- Boucle d'affichage (rien chez le robot) ---------- */
const CC_PH=new Set(['cc_cache','cc_cherche','cc_manche']), MM_PH=new Set(['mm_theme','mm_construit','mm_visite']);
const en3D=()=>S&&(S.jeu===K1&&CC_PH.has(S.p)||S.jeu===K2&&MM_PH.has(S.p));
function demarrer(){ if(robot||boucleOn) return; boucleOn=true; charger().then(()=>requestAnimationFrame(boucle),()=>{ boucleOn=false; }); }
let errB=0;
function boucle(t){ if(!en3D()){ boucleOn=false; detruireG(); return; } requestAnimationFrame(boucle); const jeu=S.jeu, cle=jeu===K1?'cc':'mm:'+(preparerMZ(S.e).cle);
 if(G&&G.cle!==cle) detruireG(); if(!G){ G=creerG(jeu); G.cle=cle; G.der=t; try{ (jeu===K1?CC:MM).monter(G,S.e); }catch(err){ console.error('[cubes] monter',err); } }
 const g=G, h=$('cb-hote'); if(!h) return; if(g.el.parentNode!==h) h.append(g.el);
 const w=g.el.clientWidth|0, hh=g.el.clientHeight|0; if(!w||!hh) return; if(w!==g.w||hh!==g.h){ g.w=w; g.h=hh; g.ren.setSize(w,hh,false); g.cam.aspect=w/hh; g.cam.updateProjectionMatrix(); }
 const dt=Math.min(.1,Math.max(0,(t-g.der)/1000)); g.der=t;
 try{ (jeu===K1?CC:MM).pas(g,S.e,dt,t); majParts(g,dt); majFlot(g,dt); majCam(g,dt); g.ren.render(g.scene,g.cam); }catch(err){ if(errB++<3) console.error('[cubes]',err); } }
/* Temps réel : l'hôte fait vivre les bots, chacun envoie sa position ou ses cubes (marche aussi page cachée) */
let derTick=performance.now(), errT=0;
setInterval(()=>{ if(robot||!S) return; const t=performance.now(), dt=Math.min(.5,(t-derTick)/1000); derTick=t;
 try{ if(S.jeu===K1&&CC_PH.has(S.p)){ preparerCZ(S.e); if(estHote()) tickCC(S.e,dt); envoiCC(t); } else if(S.jeu===K2&&MM_PH.has(S.p)){ preparerMZ(S.e); if(estHote()) tickMM(S.e,dt,t); envoiMM(t); } }
 catch(err){ if(errT++<3) console.error('[cubes] tick',err); } },100);
{ const av=recevoirTR; recevoirTR=m=>{ if(S?.jeu===K1&&m.cb===1) return recevoirCB(m); if(S?.jeu===K2&&m.mm===1) return recevoirMM(m); return av(m); }; }

/* =====================================================================================================
   CACHE-CUBE
   ===================================================================================================== */
/* La maison : 24 m sur 18, 4 pièces en anneau. Sol à y=0, murs de 1,5 m, voxels de 50 cm. */
const MX0=-12, MZ0=-9, VS=.5, NX=48, NY=4, NZ=36, PORTEE=2.6;
const MURS=[[-12,-9,12,-8.5],[-12,8.5,12,9],[-12,-8.5,-11.5,8.5],[11.5,-8.5,12,8.5],[0,-8.5,.5,-5.5],[0,-3.5,.5,3.5],[0,5.5,.5,8.5],[-11.5,0,-7,.5],[-5,0,5,.5],[7,0,11.5,.5]];
const PIECES=[[-11.5,-8.5,0,0],[.5,-8.5,11.5,0],[-11.5,.5,0,8.5],[.5,.5,11.5,8.5]], NOMS_P=['le salon','la cuisine','la chambre','la salle de jeux'];
const piece=(x,z)=>(x<.25?0:1)+(z<.25?0:2), CENTRES=[[-5.5,-3.5],[6,-5.5],[-5.5,5],[6,6.5]];
const PORTES={'0-1':[.25,-4.5,'x'],'2-3':[.25,4.5,'x'],'0-2':[-6,.25,'z'],'1-3':[6,.25,'z']}, VOISINS=[[1,2],[0,3],[0,3],[1,2]], SAS=[[.25,-4.5],[.25,4.5],[-6,.25],[6,.25]], DEPART=[-3,-3];
/* Meubles fixes : [x0,y0,z0,x1,y1,z1,couleur,bloque] (couleur vide = collision seule) */
const MEUBLES=[
 [-9.6,0,-7.1,-4.4,.03,-2.6,'#e85d75',0],[-9.3,0,-6.8,-4.7,.04,-6.5,'#ffd166',0],[-9.3,0,-3.2,-4.7,.04,-2.9,'#ffd166',0],
 [-9,0,-8.5,-5,.42,-7.55,'#4f7cff',1],[-9,.42,-8.5,-5,.95,-8.15,'#3f63d6',0],[-9,.42,-8.15,-8.6,.68,-7.55,'#3f63d6',0],[-5.4,.42,-8.15,-5,.68,-7.55,'#3f63d6',0],[-8.5,.42,-8.12,-7.1,.6,-7.75,'#ffd166',0],[-6.9,.42,-8.12,-5.5,.6,-7.75,'#ff7ac8',0],
 [-7.9,0,-5.5,-6.1,.36,-4.6,'#8d5a35',1],[-8,.36,-5.6,-6,.44,-4.5,'#c28a52',0],[-7.6,.44,-5.3,-7.1,.46,-4.9,'#3ec7f0',0],[-6.6,.44,-5.1,-6.45,.56,-4.95,'#ff4757',0],
 [-11.5,0,-6.2,-10.9,.5,-2.8,'#6b4a33',1],[-11.45,.5,-5.7,-11.25,1.32,-3.3,'#1d1d26',0],[-11.25,.58,-5.6,-11.23,1.24,-3.4,'#4fc3ff',0],
 [-3.6,0,-8.5,-1,1.42,-8.4,'#9a6236',0],[-3.6,0,-8.4,-3.5,1.42,-8,'#9a6236',0],[-1.1,0,-8.4,-1,1.42,-8,'#9a6236',0],[-3.5,0,-8.4,-1.1,.06,-8,'#7a4a2a',0],[-3.5,.6,-8.4,-1.1,.66,-8,'#7a4a2a',0],[-3.5,1.02,-8.4,-1.1,1.08,-8,'#7a4a2a',0],[-3.6,1.38,-8.5,-1,1.44,-7.98,'#7a4a2a',0],[-3.6,0,-8.5,-1,0,-8,null,1],
 [-3.45,.06,-8.38,-3.15,.5,-8.05,'#ff4757',0],[-3.1,.06,-8.38,-2.85,.45,-8.05,'#3a6ff0',0],[-2.8,.06,-8.38,-2.35,.52,-8.05,'#ffd93d',0],[-2.2,.06,-8.38,-1.9,.42,-8.05,'#7bd96a',0],[-1.8,.06,-8.38,-1.15,.48,-8.05,'#9b59f0',0],
 [-3.45,.66,-8.38,-2.9,.98,-8.05,'#ff9f43',0],[-2.6,.66,-8.38,-2.3,1.0,-8.05,'#ff7ac8',0],[-2.1,.66,-8.38,-1.5,.9,-8.05,'#3ec7f0',0],
 [2.5,0,-8.5,11.5,.85,-7.85,'#f1ece2',1],[2.45,.85,-8.5,11.5,.93,-7.78,'#56657a',0],[5.6,.93,-8.35,6.8,.94,-7.95,'#b9cbd8',0],[6.1,.93,-8.45,6.25,1.2,-8.3,'#c9d3da',0],[8.8,.93,-8.35,10.2,.945,-7.95,'#2a2a33',0],[9,.945,-8.25,9.35,.95,-8.05,'#ff4757',0],[9.65,.945,-8.25,10,.95,-8.05,'#ff4757',0],
 [2.7,.12,-7.86,4.3,.75,-7.84,'#e2dccf',0],[4.5,.12,-7.86,6.1,.75,-7.84,'#e2dccf',0],[6.3,.12,-7.86,7.9,.75,-7.84,'#e2dccf',0],
 [10.85,0,-7.85,11.5,.85,-4.4,'#f1ece2',1],[10.78,.85,-7.85,11.5,.93,-4.4,'#56657a',0],[10.95,.93,-6.5,11.45,1.25,-5.8,'#2f3440',0],[10.93,1.0,-6.4,10.95,1.18,-6,'#7fd8ff',0],
 [4.55,0,-4.75,4.7,.72,-4.6,'#a8742e',0],[7.3,0,-4.75,7.45,.72,-4.6,'#a8742e',0],[4.55,0,-3.4,4.7,.72,-3.25,'#a8742e',0],[7.3,0,-3.4,7.45,.72,-3.25,'#a8742e',0],[4.4,.72,-4.9,7.6,.82,-3.1,'#f2b950',0],[4.5,0,-4.8,7.5,0,-3.2,null,1],[5.7,.82,-4.2,6.3,.95,-3.8,'#ff9f43',0],
 [-11.5,0,5.4,-8.6,.32,8.5,'#9a6236',1],[-11.4,.32,5.5,-8.7,.55,8.3,'#ffffff',0],[-11.42,.4,5.48,-8.68,.62,7.5,'#ff7ac8',0],[-11.1,.55,7.7,-9,.72,8.2,'#fff3c4',0],[-11.5,.32,8.3,-8.6,1.05,8.5,'#7a4a2a',0],
 [-8.4,0,7.7,-7.7,.55,8.4,'#c08a5a',1],[-8.15,.55,7.95,-7.95,.8,8.15,'#ffd36b',0],
 [-4.2,0,7.85,-1.2,1.45,8.5,'#c08a5a',1],[-2.72,.1,7.84,-2.68,1.35,7.85,'#8d5a35',0],[-2.95,.7,7.8,-2.85,.8,7.85,'#ffd93d',0],[-2.55,.7,7.8,-2.45,.8,7.85,'#ffd93d',0],
 [-7.6,0,1.9,-4.4,.03,4.6,'#7fd4c8',0],[-7,0,2.4,-5,.04,4.1,'#a8ece3',0],
 [-11.5,.72,1.4,-10.5,.8,3.6,'#f4f4f4',0],[-11.45,0,1.45,-11.35,.72,1.55,'#cfcfcf',0],[-10.65,0,1.45,-10.55,.72,1.55,'#cfcfcf',0],[-11.45,0,3.45,-11.35,.72,3.55,'#cfcfcf',0],[-10.65,0,3.45,-10.55,.72,3.55,'#cfcfcf',0],[-11.5,0,1.4,-10.5,0,3.6,null,1],[-11.4,.8,2.2,-11.3,1.2,2.9,'#2f3440',0],[-11.3,.85,2.25,-11.29,1.15,2.85,'#7bd96a',0],
 [4.3,0,3.4,4.5,.6,3.6,'#6b4a33',0],[7.5,0,3.4,7.7,.6,3.6,'#6b4a33',0],[4.3,0,4.8,4.5,.6,5,'#6b4a33',0],[7.5,0,4.8,7.7,.6,5,'#6b4a33',0],[4,.6,3.1,8,.82,5.3,'#7a4a2a',0],[4.15,.82,3.25,7.85,.83,5.15,'#2e9e4f',0],[4,0,3.1,8,0,5.3,null,1],
 [5,.83,4.1,5.12,.95,4.22,'#ffffff',0],[6.4,.83,3.9,6.52,.95,4.02,'#ff4757',0],[6.6,.83,4.3,6.72,.95,4.42,'#ffd93d',0],[6.5,.83,4.6,6.62,.95,4.72,'#3a6ff0',0],
 [10.6,0,7.1,11.5,1.45,8.3,'#7b3fe4',1],[10.58,.85,7.3,10.6,1.25,8.1,'#33f0ff',0],[10.5,.68,7.5,10.6,.76,7.9,'#ff4757',0],
 [1,0,7.95,3.6,1.1,8.5,'#5b6b7a',1],[1.2,1.1,8.05,1.9,1.45,8.4,'#ff9f43',0],[2.2,1.1,8.05,3.3,1.35,8.4,'#3ec7f0',0],
 [8.5,0,1.4,11,.03,3.9,'#3a6ff0',0],[8.8,0,1.7,10.7,.04,3.6,'#6d93ff',0],
 [-7.2,0,-9.08,-5.8,1.35,-9,'#8d5a35',0],[-6.1,.6,-9.12,-5.95,.75,-9.08,'#ffd93d',0]];
const OBS=[...MURS,...MEUBLES.filter(m=>m[7]).map(m=>[m[0],m[2],m[3],m[5]])];
/* Les objets qu'on peut imiter : r = rayon au sol, w = envie d'apparaître dans chaque pièce */
const PROPS=[
 {k:'caisse',nom:'Caisse',ico:'📦',r:.44,w:[1,1,1,3],geo:L=>{ L.boite(-.4,0,-.4,.4,.8,.4,'#c98b4b'); for(const [x,z] of [[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]]) L.boite(x-.06,0,z-.06,x+.06,.815,z+.06,'#8d5a2b'); L.boite(-.42,.72,-.42,.42,.81,.42,'#8d5a2b'); L.boite(-.41,.36,-.41,.41,.44,.41,'#a8703a'); }},
 {k:'carton',nom:'Carton',ico:'🎁',r:.36,w:[1,2,2,2],geo:L=>{ L.boite(-.32,0,-.26,.32,.48,.26,'#d9a86c'); L.boite(-.06,.48,-.27,.06,.49,.27,'#f3e2b0'); L.boite(.08,.18,.26,.26,.34,.265,'#ffffff'); L.boite(-.27,.12,.26,-.12,.18,.265,'#ff4757'); }},
 {k:'lampe',nom:'Lampe',ico:'💡',r:.26,w:[3,1,3,1],geo:L=>{ L.boite(-.18,0,-.18,.18,.06,.18,'#4a4a58'); L.boite(-.03,.06,-.03,.03,1.02,.03,'#6b6b78'); L.boite(-.08,.94,-.08,.08,1.0,.08,'#fff7c2'); L.boite(-.25,1.0,-.25,.25,1.34,.25,'#ffd36b'); L.boite(-.18,1.34,-.18,.18,1.4,.18,'#ffc23d'); }},
 {k:'plante',nom:'Plante',ico:'🪴',r:.3,w:[3,2,2,2],geo:L=>{ L.boite(-.2,0,-.2,.2,.32,.2,'#d0673a'); L.boite(-.23,.3,-.23,.23,.38,.23,'#b5532c'); L.boite(-.18,.38,-.18,.18,.39,.18,'#5a3a22'); L.boite(-.03,.38,-.03,.03,.72,.03,'#2e7d32');
  L.boite(-.3,.55,-.1,-.02,.68,.1,'#3fbf5f'); L.boite(.02,.62,-.1,.3,.75,.1,'#45c968'); L.boite(-.1,.7,-.3,.1,.84,-.02,'#2e9a4a'); L.boite(-.1,.66,.02,.1,.8,.3,'#3fbf5f'); L.boite(-.13,.8,-.13,.13,1.0,.13,'#57d977'); }},
 {k:'chaise',nom:'Chaise',ico:'🪑',r:.32,w:[1,4,1,2],geo:L=>{ for(const [x,z] of [[-.19,-.19],[.19,-.19],[-.19,.19],[.19,.19]]) L.boite(x-.03,0,z-.03,x+.03,.45,z+.03,'#8d5a35'); L.boite(-.23,.45,-.23,.23,.52,.23,'#e0a860'); L.boite(-.23,.52,-.23,.23,.98,-.17,'#e0a860'); L.boite(-.15,.62,-.165,.15,.86,-.16,'#c98b4b'); }},
 {k:'frigo',nom:'Frigo',ico:'🧊',r:.43,w:[0,3,0,1],geo:L=>{ L.boite(-.36,0,-.32,.36,1.38,.32,'#eef3f6'); L.boite(-.365,.92,-.325,.365,.94,.325,'#aab6bf'); L.boite(.2,.98,.32,.26,1.25,.37,'#8a96a0'); L.boite(.2,.45,.32,.26,.8,.37,'#8a96a0'); L.boite(-.22,1.05,.32,-.1,1.15,.335,'#ff4757'); L.boite(-.06,.6,.32,.05,.72,.335,'#3a6ff0'); L.boite(-.25,.7,.32,-.15,.8,.335,'#ffd93d'); }},
 {k:'tabouret',nom:'Tabouret',ico:'🍄',r:.23,w:[1,3,1,2],geo:L=>{ for(const [x,z] of [[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]]) L.boite(x-.025,0,z-.025,x+.025,.5,z+.025,'#4a4a58'); L.boite(-.15,.2,-.15,.15,.23,.15,'#4a4a58'); L.boite(-.2,.5,-.2,.2,.6,.2,'#ff4757'); L.boite(-.15,.6,-.15,.15,.62,.15,'#ff6b7a'); }},
 {k:'poubelle',nom:'Poubelle',ico:'🗑️',r:.26,w:[1,3,1,1],geo:L=>{ L.boite(-.21,0,-.21,.21,.58,.21,'#3b9c5a'); L.boite(-.215,.14,-.215,.215,.18,.215,'#2f7e48'); L.boite(-.23,.58,-.23,.23,.64,.23,'#2f7e48'); L.boite(-.06,.64,-.02,.06,.7,.02,'#245f37'); }},
 {k:'tele',nom:'Télé',ico:'📺',r:.42,w:[2,0,2,2],geo:L=>{ L.boite(-.36,0,-.2,.36,.4,.2,'#6b4a33'); L.boite(-.3,.08,.2,.3,.32,.205,'#7d5a3f'); L.boite(-.08,.4,-.04,.08,.44,.04,'#1d1d26'); L.boite(-.4,.44,-.05,.4,.92,.05,'#1d1d26'); L.boite(-.35,.48,.05,.35,.88,.055,'#3f8fe0'); L.boite(-.3,.52,.055,-.1,.6,.058,'#9fd6ff'); }},
 {k:'ballon',nom:'Ballon',ico:'⚽',r:.27,w:[1,0,2,3],geo:L=>{ L.boite(-.22,.04,-.22,.22,.48,.22,'#ffffff'); L.boite(-.26,.12,-.14,.26,.4,.14,'#ff4757'); L.boite(-.14,.12,-.26,.14,.4,.26,'#ff4757'); L.boite(-.14,0,-.14,.14,.52,.14,'#ffffff'); }},
 {k:'pouf',nom:'Pouf',ico:'🛋️',r:.38,w:[3,0,2,2],geo:L=>{ L.boite(-.34,0,-.34,.34,.34,.34,'#ff7ac8'); L.boite(-.36,.08,-.36,.36,.26,.36,'#ff63bd'); L.boite(-.28,.34,-.28,.28,.46,.28,'#ff9fd8'); }},
 {k:'nounours',nom:'Nounours',ico:'🧸',r:.25,w:[1,0,3,1],geo:L=>{ const b='#c68a55', f='#b97a4a', c='#f0c9a0'; L.boite(-.16,0,-.02,-.04,.14,.2,f); L.boite(.04,0,-.02,.16,.14,.2,f); L.boite(-.17,0,-.12,.17,.38,.1,b); L.boite(-.1,.06,.1,.1,.28,.11,c); L.boite(-.25,.16,-.05,-.17,.34,.06,f); L.boite(.17,.16,-.05,.25,.34,.06,f);
  L.boite(-.16,.38,-.12,.16,.66,.12,b); L.boite(-.19,.62,-.04,-.08,.73,.04,f); L.boite(.08,.62,-.04,.19,.73,.04,f); L.boite(-.07,.44,.12,.07,.54,.17,c); L.boite(-.025,.5,.17,.025,.545,.18,'#2b1d14'); L.boite(-.1,.56,.12,-.05,.61,.125,'#1b1626'); L.boite(.05,.56,.12,.1,.61,.125,'#1b1626'); L.boite(-.07,.36,.1,.07,.42,.15,'#ff4757'); }}];
const choixPoids=(r,w)=>{ let s=w.reduce((a,b)=>a+b,0)*r(); for(let i=0;i<w.length;i++){ s-=w[i]; if(s<0) return i; } return w.length-1; };
function placeOK(x,z,rr,L){ for(const b of OBS) if(x>b[0]-rr-.12&&x<b[2]+rr+.12&&z>b[1]-rr-.12&&z<b[3]+rr+.12) return false; for(const d of SAS) if(H(x-d[0],z-d[1])<1.3+rr) return false; if(H(x-DEPART[0],z-DEPART[1])<2.3) return false;
 for(const q of L) if(H(q.x-x,q.z-z)<rr+PROPS[q.t].r+.3) return false; return true; }
/* Les objets du décor, tirés à partir de la graine : identiques chez tout le monde */
function genererProps(seed,nh){ const r=rng(seed), L=[], nb=34+2*nh;
 const tente=(t,pc)=>{ const R=PIECES[pc], rr=PROPS[t].r; for(let k=0;k<60;k++){ const x=R[0]+.6+r()*(R[2]-R[0]-1.2), z=R[1]+.6+r()*(R[3]-R[1]-1.2); if(!placeOK(x,z,rr,L)) continue; L.push({t,x,z,rot:Math.floor(r()*4)*PI/2+(r()<.35?(r()-.5)*.5:0)}); return; } };
 PROPS.forEach((p,t)=>{ tente(t,choixPoids(r,p.w)); tente(t,choixPoids(r,p.w)); }); for(let g=0;L.length<nb&&g<300;g++){ const pc=Math.floor(r()*4); tente(choixPoids(r,PROPS.map(p=>p.w[pc])),pc); } return L; }
function libre(x,z,rr,ign){ if(x<-11.4+rr||x>11.4-rr||z<-8.4+rr||z>8.4-rr) return false; for(const b of OBS) if(x>b[0]-rr&&x<b[2]+rr&&z>b[1]-rr&&z<b[3]+rr) return false; for(const q of CZ.props) if(H(q.x-x,q.z-z)<rr+PROPS[q.t].r+.1) return false;
 const e=S.e; for(const i of e.hid){ if(i===ign) continue; const p=posDe(i), b=BR[i]; if(p&&H(p.x-x,p.z-z)<rr+.5) return false; if(b?.but&&H(b.but[0]-x,b.but[1]-z)<rr+.5) return false; } return true; }
function pointLibre(pc,rr=.35){ const R=PIECES[pc]; for(let k=0;k<80;k++){ const x=alea(R[0]+.5,R[2]-.5), z=alea(R[1]+.5,R[3]-.5); if(libre(x,z,rr)) return [x,z]; } return CENTRES[pc]; }
function chemin(x,z,tx,tz){ let a=piece(x,z); const b=piece(tx,tz), l=[]; const passage=(p,q)=>{ const [dx,dz,ax]=PORTES[p<q?p+'-'+q:q+'-'+p], c=CENTRES[p]; if(ax==='x'){ const s=Math.sign(c[0]-dx); return [[dx+s,dz],[dx-s,dz]]; } const s=Math.sign(c[1]-dz); return [[dx,dz+s],[dx,dz-s]]; };
 for(let n=0;a!==b&&n<3;n++){ const v=VOISINS[a].includes(b)?b:auPifL(VOISINS[a]); l.push(...passage(a,v)); a=v; } l.push([tx,tz]); return l; }
const rayonDe=(e,id)=>e.dg[id]!=null&&id!==e.ch&&e.tr[id]==null?PROPS[e.dg[id]].r*.9:.3;
function circ(o,r,x,z,r2){ const dx=o.x-x, dz=o.z-z, d=H(dx,dz), m=r+r2; if(d<m&&d>1e-4){ o.x=x+dx/d*m; o.z=z+dz/d*m; } }
function pousser(o,r,id,mursSeuls){ const e=S.e; for(let it=0;it<2;it++){
 for(const b of OBS){ const px=borne(o.x,b[0],b[2]), pz=borne(o.z,b[1],b[3]), dx=o.x-px, dz=o.z-pz, d2=dx*dx+dz*dz; if(d2>=r*r) continue; const d=Math.sqrt(d2);
  if(d>1e-5){ o.x=px+dx/d*r; o.z=pz+dz/d*r; } else { const q=[o.x-b[0],b[2]-o.x,o.z-b[1],b[3]-o.z], i=q.indexOf(Math.min(...q)); if(i===0) o.x=b[0]-r; else if(i===1) o.x=b[2]+r; else if(i===2) o.z=b[1]-r; else o.z=b[3]+r; } }
 if(!mursSeuls){ for(const p of CZ.props) circ(o,r,p.x,p.z,PROPS[p.t].r*.9); for(const i of e.hid){ if(i===id||e.tr[i]!=null||e.dg[i]==null) continue; const q=posDe(i); if(q) circ(o,r,q.x,q.z,PROPS[e.dg[i]].r*.9); } } }
 o.x=borne(o.x,-11.5+r,11.5-r); o.z=borne(o.z,-8.5+r,8.5-r); }
/* CZ = ce que je sais de la manche (positions de tout le monde) ; BR = cerveaux des bots, chez l'hôte seulement */
let CZ=null, BR={}, numCB=Date.now();
function spawn(e,id){ if(id===e.ch) return [...DEPART]; const k=e.hid.indexOf(id), n=Math.max(1,e.hid.length), a=k/n*TAU; return [DEPART[0]+Math.cos(a)*1.3,DEPART[1]+Math.sin(a)*1.3]; }
function preparerCZ(e){ const cle=e.ps+'.'+e.r; if(CZ?.cle===cle) return CZ; CZ={cle,props:genererProps(e.ps,e.hid.length),j:{},moi:null,env:0,vu:null,dgL:null,ex:0,ez:0,er:0}; BR={};
 for(const id of e.ids){ const s=spawn(e,id); CZ.j[id]={x:s[0],z:s[1],a:PI,rot:0,cx:s[0],cz:s[1],ca:PI,crot:0,n:0}; } if(e.ids.includes(moi)){ const s=spawn(e,moi); CZ.moi={x:s[0],z:s[1],a:PI,rot:0,vit:0}; } return CZ; }
function posDe(id){ if(!CZ) return null; if(id===moi&&CZ.moi) return CZ.moi; if(estHote()&&BR[id]) return BR[id]; const o=CZ.j[id]; return o?{x:o.cx,z:o.cz,a:o.ca,rot:o.crot}:null; }
const ecoule=()=>(S.duree-Math.max(0,S.fin-Date.now()))/1000;
function envoiCC(t){ const m=CZ.moi, h=estHote(), bouge=m&&Math.abs(m.x-CZ.ex)+Math.abs(m.z-CZ.ez)+Math.abs(angleN(m.rot-CZ.er))>.01; if(t-CZ.env<(bouge||h?110:650)) return; CZ.env=t;
 const msg={ty:'t',cb:1,k:CZ.cle,n:++numCB}; if(m){ msg.e=[r2(m.x),r2(m.z),r2(m.a),r2(m.rot)]; CZ.ex=m.x; CZ.ez=m.z; CZ.er=m.rot; }
 if(h) msg.h=S.e.ids.filter(i=>BR[i]).map(i=>{ const b=BR[i]; return [i,r2(b.x),r2(b.z),r2(b.a),r2(b.rot)]; }); if(msg.e||msg.h?.length) envoyer(msg); }
const quatre=a=>Array.isArray(a)&&a.length>=4&&a.slice(0,4).every(Number.isFinite);
function poserJ(o,l){ o.cx=borne(l[0],-12,12); o.cz=borne(l[1],-9,9); o.ca=l[2]; o.crot=l[3]; }
function recevoirCB(m){ if(!CZ||m.k!==CZ.cle) return; const o=CZ.j[m.de];
 if(quatre(m.e)&&o&&m.de!==moi&&!(estHote()&&BR[m.de])&&m.n>o.n){ o.n=m.n; poserJ(o,m.e); }
 if(Array.isArray(m.h)&&m.de===S.hote&&!estHote()) for(const q of m.h.slice(0,10)) if(Array.isArray(q)&&CZ.j[q[0]]&&q[0]!==moi&&quatre(q.slice(1))) poserJ(CZ.j[q[0]],q.slice(1)); }
/* Une tape du chercheur (chez l'hôte) */
function taper(e,p,c){ const s=posDe(p); if(!s||e.tapes<=0) return; e.tp=(e.tp||0)+1;
 if(typeof c==='string'&&/^p\d+$/.test(c)){ const i=+c.slice(1), pr=CZ?.props?.[i]; if(!pr||H(pr.x-s.x,pr.z-s.z)>PORTEE+1) return; e.tapes--; e.nr++; e.rate=i; if(e.tapes<=0) finManche(e,'tapes'); }
 else if(e.hid.includes(c)&&e.tr[c]==null){ const q=posDe(c); if(!q||H(q.x-s.x,q.z-s.z)>PORTEE+1.3) return; e.tr[c]=Math.round(ecoule()*10)/10; if(e.hid.every(i=>e.tr[i]!=null||!present(i))) finManche(e,'tous'); } }
function finManche(e,pq){ const dc=e.dc/1000||90; for(const i of e.hid) pts(e,i,e.tr[i]!=null?Math.min(100,e.tr[i]/dc*100):150); const n=e.hid.filter(i=>e.tr[i]!=null).length;
 pts(e,e.ch,n*70+(n&&n===e.hid.length?50+e.tapes*5:0)); e.res={pq,n,tot:e.hid.length}; phase('cc_manche',duree(6500)); }
/* ---------- Les bots (chez l'hôte) ---------- */
function marcher(b,v,dt,r,id,murs){ if(!b.path.length) return false; const [tx,tz]=b.path[0], dx=tx-b.x, dz=tz-b.z, d=H(dx,dz); if(d<.22){ b.path.shift(); return true; }
 const s=Math.min(d,v*dt), ox=b.x, oz=b.z; b.x+=dx/d*s; b.z+=dz/d*s; b.a+=angleN(Math.atan2(dx,dz)-b.a)*Math.min(1,dt*10); pousser(b,r,id,murs);
 if(H(b.x-ox,b.z-oz)<s*.3){ b.bloq=(b.bloq||0)+dt; if(b.bloq>.7){ b.bloq=0; b.path.unshift([b.x+alea(-1.3,1.3),b.z+alea(-1.3,1.3)]); if(b.path.length>8) b.path.splice(1,1); } } else b.bloq=0; return true; }
function choisirCachette(e,id,b){ const P=CZ.props;
 for(let k=0;k<40;k++){ if(Math.random()<.75&&P.length){ const q=auPifL(P), t=q.t, rr=PROPS[t].r, a=Math.random()*TAU, d=PROPS[q.t].r+rr+alea(.15,.6), x=q.x+Math.cos(a)*d, z=q.z+Math.sin(a)*d; if(libre(x,z,rr,id)) return {t,but:[x,z],rot:q.rot}; }
  else { const t=Math.floor(Math.random()*PROPS.length), p=pointLibre(Math.floor(Math.random()*4),PROPS[t].r); if(libre(p[0],p[1],PROPS[t].r,id)) return {t,but:p,rot:Math.floor(Math.random()*4)*PI/2}; } }
 return {t:Math.floor(Math.random()*PROPS.length),but:[b.x,b.z],rot:0}; }
function tickCC(e,dt){ let chg=false; const el=ecoule();
 if(S.p==='cc_cherche'){ const k=Math.floor(el/(15/VITE)); if(k>e.sif){ e.sif=k; chg=true; } if(!present(e.ch)){ finManche(e,'parti'); diffuser(); return; } }
 for(const id of e.ids){ if(!estBotC(id)||!present(id)) continue; let b=BR[id]; if(!b){ const o=CZ.j[id]; b=BR[id]={x:o.cx,z:o.cz,a:o.ca,rot:o.crot,path:[],cool:alea(1,2),sif:e.sif,but:null,fui:0}; }
  if(S.p==='cc_manche') continue;
  if(id===e.ch){ if(S.p!=='cc_cherche') continue; if(botCherche(e,id,b,dt)) chg=true; if(S.p!=='cc_cherche') break; }
  else if(e.tr[id]!=null){ if(!b.path.length&&Math.random()<.02) b.path=[[borne(b.x+alea(-2,2),-11,11),borne(b.z+alea(-2,2),-8,8)]]; marcher(b,1.5,dt,.25,id,true); }
  else { if(e.dg[id]==null&&!b.but){ const c=choisirCachette(e,id,b); e.dg[id]=c.t; b.but=c.but; b.rotBut=c.rot; b.path=chemin(b.x,b.z,c.but[0],c.but[1]); chg=true; }
   if(!marcher(b,S.p==='cc_cache'?3.2:1.25,dt,rayonDe(e,id),id)) b.rot+=angleN((b.rotBut||0)-b.rot)*Math.min(1,dt*6);
   if(S.p==='cc_cherche'&&!b.fui){ const s=posDe(e.ch); if(s&&H(s.x-b.x,s.z-b.z)<2.3){ b.fui=1; if(Math.random()<.2){ const p=pointLibre(Math.floor(Math.random()*4),PROPS[e.dg[id]].r); b.but=p; b.path=chemin(b.x,b.z,p[0],p[1]); } } } } }
 if(chg&&S.jeu===K1) diffuser(); }
function botCherche(e,id,b,dt){ const vivants=e.hid.filter(i=>e.tr[i]==null&&present(i));
 if(e.sif!==b.sif){ b.sif=e.sif; const q=auPifL(vivants); if(q&&Math.random()<.65){ const p=posDe(q); b.path=chemin(b.x,b.z,borne(p.x+alea(-1.6,1.6),-11,11),borne(p.z+alea(-1.6,1.6),-8,8)); b.alerte=5; } }
 if(!b.path.length){ const p=pointLibre(Math.floor(Math.random()*4)); b.path=chemin(b.x,b.z,p[0],p[1]); } marcher(b,3.1,dt,.3,id); b.alerte=Math.max(0,(b.alerte||0)-dt);
 if((b.cool-=dt)>0) return false; b.cool=alea(1.1,2.3)/Math.sqrt(VITE);
 const proche=vivants.filter(i=>{ const p=posDe(i); return p&&H(p.x-b.x,p.z-b.z)<PORTEE-.3; }), objets=CZ.props.map((q,i)=>[i,H(q.x-b.x,q.z-b.z)]).filter(q=>q[1]<PORTEE-.3);
 let c=null; if(proche.length&&Math.random()<.38+(b.alerte>0?.3:0)) c=auPifL(proche); else if(objets.length&&e.tapes>2&&Math.random()<.32) c='p'+auPifL(objets)[0];
 if(!c) return false; const p=c[0]==='p'&&/^p\d+$/.test(c)?CZ.props[+c.slice(1)]:posDe(c); if(p) b.a=Math.atan2(p.x-b.x,p.z-b.z); taper(e,id,c); return true; }
/* ---------- Les règles ---------- */
if(typeof PILOTE!=='undefined'){ PILOTE[K1]=()=>{}; PILOTE[K2]=()=>{}; }
if(typeof CODES!=='undefined') CODES[K2]=Object.fromEntries([1,2,3,4,5,6,7,8,9,0].map(i=>['Digit'+i,'x']));
const boutonsReg=(h,l)=>l.map(([on,a,t,dis])=>`<button class="${on?'pri':''}" ${h&&!dis?`data-a='${JSON.stringify(a)}'`:'disabled'}>${t}</button>`).join('');
function vueRegCC(e){ const h=S.hote===moi, r=e.reg, n=actifs().length, tot=Math.min(8,n+r.b);
 return {a:`<div class="carte cb-reg"><h2>🙈 Cache-cube</h2><p>Une maison en cubes remplie d’objets. À chaque manche, un joueur cherche 🔎 pendant que les autres se <b>déguisent en objet</b> (caisse, plante, frigo, nounours…) et se planquent en 20 secondes. Le chercheur <b>tape</b> les objets suspects… mais taper un vrai objet lui coûte une tape ! Toutes les 15 s, un coup de sifflet 📣 trahit les cachés.</p>
 <h3>Robots en plus</h3><div class="cb-ligne">${boutonsReg(h,[0,1,2,3,4].map(b=>[r.b===b,{k2:'reg',b},b?'+'+b+' 🤖':'Aucun',n+b>8&&b>0]))}</div>
 <h3>Manches</h3><div class="cb-ligne">${boutonsReg(h,[2,3,4,5].map(m=>[r.m===m,{k2:'reg',m},m+' manches']))}</div>
 <p class="cb-petit">${tot} joueurs en tout, le chercheur change à chaque manche.<br>🖱️ PC : ZQSD pour bouger, glisser la souris pour tourner, clic pour taper. 📱 Téléphone : pouce à gauche pour marcher, glisse pour tourner, touche un objet pour le taper.</p>
 ${h?`<button class="pri large" data-a='{"k2":"go"}'>🙈 C’est parti !</button>`:'<p class="centre">L’hôte règle la partie…</p>'}</div>`}; }
JEUX[K1]={ico:'🙈',nom:'Cache-cube',txt:'Cache-cache en 3D : déguise-toi en objet et ne bouge plus !',long:1,libre:1,
 init(e){ Object.assign(e,{reg:{b:actifs().filter(i=>!S.j[i].bot).length>2?1:3,m:3},r:-1,ids:[],hid:[],dg:{},tr:{},pts:{}}); phase('reglage',0); },
 action(e,p,a){
  if(S.p==='reglage'){ if(p!==S.hote) return; if(a.k2==='reg'){ if(Number.isInteger(a.b)) e.reg.b=borne(a.b,0,4); if(Number.isInteger(a.m)) e.reg.m=borne(a.m,1,6); } else if(a.k2==='go') this.lancer(e); return; }
  if(!e.ids.includes(p)) return;
  if(a.k2==='dg'&&p!==e.ch&&e.tr[p]==null&&Number.isInteger(a.t)&&PROPS[a.t]&&(S.p==='cc_cache'||S.p==='cc_cherche'&&e.dg[p]==null)) e.dg[p]=a.t;
  else if(a.k2==='tape'&&S.p==='cc_cherche'&&p===e.ch&&typeof a.c==='string') taper(e,p,a.c); },
 lancer(e){ equipe(e,e.reg.b); e.ordre=melange(e.ids); e.nbm=e.reg.m; e.r=-1; e.seed=1+hasard(1e9); this.manche(e); },
 manche(e){ e.r++; e.ch=e.ordre[e.r%e.ordre.length]; e.dg={}; e.tr={}; e.hid=e.ids.filter(i=>i!==e.ch); e.tapes=e.tapesMax=3+2*e.hid.length; e.sif=0; e.rate=null; e.nr=0; e.tp=0; e.res=null; e.ps=(e.seed+e.r*7919)>>>0; e.dc=duree(90000); phase('cc_cache',duree(20000)); },
 fin(e){ if(S.p==='cc_cache'){ for(const i of e.hid) if(e.dg[i]==null) e.dg[i]=hasard(PROPS.length); phase('cc_cherche',e.dc); } else if(S.p==='cc_cherche') finManche(e,'temps'); else if(S.p==='cc_manche'){ if(e.r+1>=e.nbm) terminer(); else this.manche(e); } },
 vue(e){ if(S.p==='reglage') return vueRegCC(e); demarrer(); return {v:'<div id="cb-hote" class="cb-hote"></div>'}; }};
/* ---------- L'affichage ---------- */
const PALM=['','#fff1dc','#e6cda6','#dca066','#cf9259','#f6f3ec','#62c6bb','#b8a6ea','#ffcf5c','#ffad5c','#fffaf2','#ecdfc9'];
function grilleMaison(){ const g=new Uint8Array(NX*NY*NZ), set=(i,j,k,v)=>{ if(i>=0&&i<NX&&k>=0&&k<NZ&&j>=0&&j<NY) g[(j*NZ+k)*NX+i]=v; }, ci=x=>Math.round((x-MX0)/VS), ck=z=>Math.round((z-MZ0)/VS);
 for(let k=0;k<NZ;k++) for(let i=0;i<NX;i++){ const p=piece(MX0+(i+.5)*VS,MZ0+(k+.5)*VS); set(i,0,k,p===0?(k%2?3:4):p===1?((i+k)%2?5:6):p===2?7:(((i>>1)+(k>>1))%2?8:9)); }
 MURS.forEach((m,n)=>{ const ext=n<4, long=m[2]-m[0]>m[3]-m[1]; for(let i=ci(m[0]);i<ci(m[2]);i++) for(let k=ck(m[1]);k<ck(m[3]);k++){ set(i,0,k,ext?1:10); for(let j=1;j<NY;j++){ let v=ext?(j===NY-1?2:1):(j===NY-1?11:10); const le=long?i:k, max=long?NX:NZ; if(ext&&j===2&&le>2&&le<max-3&&(le%8===3||le%8===4)) v=0; set(i,j,k,v); } } });
 return g; }
function geoProp(g,t){ return g.geo['p'+t]??=(()=>{ const L=new Lot(); PROPS[t].geo(L); return L.geo(); })(); }
function geoAvatar(g,c){ return g.geo['a'+c]??=(()=>{ const L=new Lot(), d='#2b2540';
 L.boite(-.2,0,-.12,-.05,.16,.12,d); L.boite(.05,0,-.12,.2,.16,.12,d); L.boite(-.26,.16,-.17,.26,.64,.17,c); L.boite(-.265,.36,-.175,.265,.42,.175,'#ffffff'); L.boite(-.36,.3,-.08,-.26,.58,.08,c); L.boite(.26,.3,-.08,.36,.58,.08,c);
 L.boite(-.22,.64,-.2,.22,1.04,.2,'#f2c199'); L.boite(-.24,.98,-.22,.24,1.12,.22,c); L.boite(-.24,1.0,.12,.24,1.05,.36,c); L.boite(-.13,.8,.2,-.05,.9,.215,'#1b1626'); L.boite(.05,.8,.2,.13,.9,.215,'#1b1626');
 L.boite(-.19,.71,.2,-.12,.76,.212,'#ff8fa3'); L.boite(.12,.71,.2,.19,.76,.212,'#ff8fa3'); return L.geo(); })(); }
function geoMaillet(g){ return g.geo.m??=new Lot().boite(-.03,0,-.03,.03,.55,.03,'#8d5a35').boite(-.12,.5,-.17,.12,.74,.17,'#ff4757').boite(-.125,.55,-.175,.125,.69,-.12,'#ffd166').geo(); }
function geoFantome(g){ return g.geo.f??=new Lot().boite(-.26,.12,-.22,.26,.74,.22,'#ffffff').boite(-.2,.02,-.16,-.06,.12,.16,'#ffffff').boite(.06,.02,-.16,.2,.12,.16,'#ffffff').boite(-.15,.48,.22,-.06,.6,.225,'#1b1626').boite(.06,.48,.22,.15,.6,.225,'#1b1626').boite(-.05,.32,.22,.05,.4,.225,'#1b1626').geo(); }
function jardin(L){ const r=rng(77); const arbre=(x,z,s=1)=>{ L.boite(x-.2*s,-.5,z-.2*s,x+.2*s,1.4*s,z+.2*s,'#8d5a35'); L.boite(x-1*s,1.1*s,z-1*s,x+1*s,2.3*s,z+1*s,'#3fae4a'); L.boite(x-.7*s,2.3*s,z-.7*s,x+.7*s,3*s,z+.7*s,'#4fc35a'); L.boite(x-.5*s,1.5*s,z+.95*s,x-.2*s,1.8*s,z+1.05*s,'#ff4757'); };
 for(const [x,z,s] of [[-17,-12,1.3],[16,-13,1.1],[-18,7,1.2],[18,10,1.4],[-14,14,1],[9,15,1.2],[-4,-15,1.1],[22,-2,1.3],[-22,-3,1.2],[4,-14.5,.9]]) arbre(x,z,s);
 for(let i=0;i<34;i++){ const a=r()*TAU, d=14+r()*8, x=Math.cos(a)*d*1.2, z=Math.sin(a)*d; if(Math.abs(x)<13&&Math.abs(z)<10) continue; const c=['#ff7ac8','#ffd93d','#ffffff','#ff9f43','#9b59f0'][i%5]; L.boite(x-.08,-.5,z-.08,x+.08,-.15,z+.08,'#2e9e4f'); L.boite(x-.16,-.18,z-.16,x+.16,-.02,z+.16,c); }
 for(let i=0;i<10;i++){ const x=-9+i*2.1+r(), z=-11-r()*.6; L.boite(x-.6,-.5,z-.5,x+.6,.2,z+.5,'#4cb14f'); }
 for(let x=-15;x<=15;x+=1.25) for(const z of [-12.5,12.5]){ L.boite(x-.07,-.5,z-.07,x+.07,.25,z+.07,'#fffaf0'); } for(let z=-12.5;z<=12.5;z+=1.25) for(const x of [-15,15]) L.boite(x-.07,-.5,z-.07,x+.07,.25,z+.07,'#fffaf0');
 for(const z of [-12.5,12.5]) L.boite(-15,-.05,z-.03,15,.03,z+.03,'#fffaf0'); for(const x of [-15,15]) L.boite(x-.03,-.05,-12.5,x+.03,.03,12.5,'#fffaf0');
 for(let k=0;k<6;k++) L.boite(-6.9+((k%2)*.3),-.5,-9.6-k*.55,-5.9+((k%2)*.3),-.46,-9.2-k*.55,'#d9d2c2'); L.boite(-9.5,-.5,-11.2,-9.3,.4,-11,'#8d5a35'); L.boite(-9.7,.4,-11.35,-9.1,.75,-10.85,'#3a6ff0'); }
const CC={
 monter(g,e){ Object.assign(g,{joyOK:true,yaw:0,pitch:1.0,dist:9.5,distMin:5,distMax:14,pitchLibre:false,joyZone:[.42,.42],j:{},props:null,cleP:null,wig:{},swing:{},squash:{},tic:-1});
  ambiance(g,{haut:'#3fb0ff',bas:'#d4f0ff',brume:[40,110],hemi:1.25,soleil:2.7,ombre:17,dir:[9,22,7]}); g.parts.sol=0;
  const herbe=new T.Mesh(new T.PlaneGeometry(240,240),new T.MeshStandardMaterial({color:'#7ccd52',roughness:1})); herbe.rotation.x=-PI/2; herbe.position.y=-.5; herbe.receiveShadow=true; g.scene.add(herbe);
  const gm=grilleMaison(), C=PALM.map(h=>h&&coul(h)), L=mailler(new Lot(),gm,NX,NY,NZ,VS,MX0,-.5,MZ0,(v,i,j,k)=>{ const q=v===3||v===4?hash3((i+(k%2)*2)>>2,k,7):hash3(i,j,k); return C[v].clone().multiplyScalar(.93+q*.12); });
  const maison=new T.Mesh(L.geo(),g.matV); maison.castShadow=maison.receiveShadow=true; g.scene.add(maison);
  const LM=new Lot(); for(const m of MEUBLES) if(m[6]) LM.boite(m[0],m[1],m[2],m[3],m[4],m[5],m[6]); const meu=new T.Mesh(LM.geo(),g.matV); meu.castShadow=meu.receiveShadow=true; g.scene.add(meu);
  const LJ=new Lot(); jardin(LJ); const ja=new T.Mesh(LJ.geo(),g.matV); ja.castShadow=ja.receiveShadow=true; g.scene.add(ja);
  const ann=(c,o)=>{ const m=new T.Mesh(new T.RingGeometry(.42,.56,28),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false})); m.rotation.x=-PI/2; m.position.y=.04; m.visible=false; g.scene.add(m); return m; };
  g.anneau=ann('#ffd166',.95); g.moiAnn=ann('#6cf0ff',.7); g.matF=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.55,roughness:.5,depthWrite:false});
  g.tap=(x,y)=>{ if(S.p!=='cc_cherche'||S.e.ch!==moi) return; const c=viseCC(g,x,y); if(c) taperC(g,S.e,c); };
  g.bouton=k=>{ const e=S.e; if(k==='tape'){ const c=plusProche(e); if(c) taperC(g,e,c); else toast(g,'Rien à taper ici, approche-toi d’un objet !','#ffd166'); }
   else if(k==='rot'){ if(CZ?.moi){ CZ.moi.rot+=PI/4; SND.joue('pose',.6); } } else if(k.startsWith('dg:')){ const t=+k.slice(3); if(!PROPS[t]||!CZ?.moi) return; CZ.dgL=t; agir({k2:'dg',t}); SND.joue('pouf'); jaillir(CZ.moi.x,.5,CZ.moi.z,22,['#ffffff','#ffd166','#ff7ac8','#6cf0ff'],3.5); } };
  g.touche=c=>{ const e=S.e; if(c==='KeyR'&&e.ch!==moi) g.bouton('rot'); else if((c==='Space'||c==='KeyE')&&e.ch===moi) g.bouton('tape'); };
  if(!calmeM.matches) toast(g,e.ch===moi?'🔎 C’est toi qui cherches !':'🙈 Déguise-toi et cache-toi !','#ffd166',3000); },
 construireProps(g){ if(g.props) g.scene.remove(g.props); g.props=new T.Group(); CZ.props.forEach((q,i)=>{ const m=new T.Mesh(geoProp(g,q.t),g.matV); m.position.set(q.x,0,q.z); m.rotation.y=q.rot; m.castShadow=m.receiveShadow=true; m.userData.cb='p'+i; g.props.add(m); }); g.scene.add(g.props); g.cleP=CZ.cle; g.squash={}; },
 joueur(g,e,id){ if(g.j[id]) return g.j[id]; const k=e.ids.indexOf(id), grp=new T.Group(), av=new T.Mesh(geoAvatar(g,COULJ[k%COULJ.length]),g.matV); av.castShadow=true; grp.add(av);
  const pivot=new T.Group(); pivot.position.set(.36,.42,0); const mail=new T.Mesh(geoMaillet(g),g.matV); mail.castShadow=true; pivot.add(mail); av.add(pivot);
  const fant=new T.Mesh(geoFantome(g),g.matF); grp.add(fant); g.scene.add(grp); return g.j[id]={grp,av,pivot,fant,dg:null,dgT:-1,etq:null,etqT:'',bob:Math.random()*9,px:0,pz:0}; },
 pas(g,e,dt,t){ preparerCZ(e); if(g.cleP!==CZ.cle){ this.construireProps(g); for(const id in g.j){ g.scene.remove(g.j[id].grp); } g.j={}; g.anneau.visible=false; }
  const m=CZ.moi, jeCh=e.ch===moi, k=Math.min(1,dt*10);
  if(m) bougerMoi(g,e,dt);
  for(const id of e.ids){ if(id===moi) continue; const o=CZ.j[id]; o.x+=(o.cx-o.x)*k; o.z+=(o.cz-o.z)*k; o.a+=angleN(o.ca-o.a)*k; o.rot+=angleN(o.crot-o.rot)*k; }
  effetsCC(g,e,t);
  for(const id of e.ids){ const J=this.joueur(g,e,id), p=id===moi?m:CZ.j[id]; if(!p||!present(id)){ J.grp.visible=false; continue; } J.grp.visible=true;
   const vit=H(p.x-J.px,p.z-J.pz)/Math.max(dt,1e-3); J.px=p.x; J.pz=p.z; J.grp.position.set(p.x,0,p.z);
   const ch=id===e.ch, trouve=e.tr[id]!=null, t0=id===moi&&CZ.dgL!=null&&S.p==='cc_cache'?CZ.dgL:e.dg[id], dg=!ch&&!trouve&&t0!=null;
   J.av.visible=!dg&&!trouve; J.fant.visible=trouve; J.pivot.visible=ch;
   if(dg){ if(J.dgT!==t0){ if(J.dg) J.grp.remove(J.dg); J.dg=new T.Mesh(geoProp(g,t0),g.matV); J.dg.castShadow=J.dg.receiveShadow=true; J.dg.userData.cb=id; J.grp.add(J.dg); J.dgT=t0; if(J.vuDg) jaillir(p.x,.5,p.z,16,['#ffffff','#ffd166','#6cf0ff'],3); J.vuDg=1; }
    J.dg.visible=true; J.dg.rotation.y=p.rot; const w=g.wig[id]?Math.max(0,1-(t-g.wig[id])/900):0; J.dg.rotation.z=Math.sin(t/28)*.13*w; J.dg.position.y=w*Math.abs(Math.sin(t/60))*.12; J.dg.scale.set(1,1,1); }
   else if(J.dg) J.dg.visible=false;
   if(!dg){ J.bob+=dt*Math.min(vit,4)*3.2; const s=Math.sin(J.bob); J.av.position.y=trouve?0:Math.abs(s)*.07; J.av.rotation.y=p.a; J.av.rotation.z=s*.06*Math.min(1,vit/3); J.fant.position.y=.25+Math.sin(t/400+J.bob)*.12; J.fant.rotation.y=p.a; }
   if(ch){ const sw=g.swing[id]?(t-g.swing[id])/260:9; J.pivot.rotation.x=sw<1?-1.9*Math.sin(sw*PI):-.25; }
   /* étiquette : le chercheur ne voit pas le nom des cachés */
   let et=''; if(ch) et='🔎 '+nomC(id); else if(trouve) et='👻 '+nomC(id); else if(S.p==='cc_manche') et='😎 '+nomC(id); else if(!jeCh&&id!==moi) et='🙈 '+nomC(id);
   if(et!==J.etqT){ if(J.etq){ J.grp.remove(J.etq); J.etq.material.map.dispose(); J.etq.material.dispose(); J.etq=null; } if(et){ J.etq=etiquette(et,ch?'#ffd166':'#ffffff'); J.grp.add(J.etq); } J.etqT=et; }
   if(J.etq) J.etq.position.y=dg?Math.max(1.1,(geoProp(g,t0).boundingBox?.max.y||1)+.45):1.55; }
  for(const i in g.squash){ const q=g.props.children[i], a=(t-g.squash[i])/450; if(!q) continue; if(a>=1){ q.scale.set(1,1,1); delete g.squash[i]; } else { const s=Math.sin(a*PI*3)*(1-a)*.25; q.scale.set(1+s,1-s,1+s); } }
  /* caméra et anneaux */
  const moiP=m||CZ.j[e.ch]; if(moiP) g.cible.lerp(new T.Vector3(moiP.x,.7,moiP.z),Math.min(1,dt*8));
  const jeCache=m&&!jeCh&&e.tr[moi]==null&&(e.dg[moi]!=null||CZ.dgL!=null); g.moiAnn.visible=!!jeCache; if(jeCache){ g.moiAnn.position.set(m.x,.04,m.z); g.moiAnn.scale.setScalar(rayonDe({...e,dg:{...e.dg,[moi]:e.dg[moi]??CZ.dgL}},moi)/.45+.2); }
  g.anneau.visible=false; if(jeCh&&S.p==='cc_cherche'){ const c=g.souris&&!tactile()?viseCC(g,g.souris[0],g.souris[1]):plusProche(e); const q=c&&cibleP(c); if(q){ const d=H(q.x-m.x,q.z-m.z); g.anneau.visible=true; g.anneau.position.set(q.x,.04,q.z); g.anneau.scale.setScalar((q.r||.35)/.45+.25); g.anneau.material.color.set(d<=PORTEE?'#ffd166':'#9a94c0'); } }
  hudCC(g,e,t); }};
function cibleP(c){ if(c[0]==='p'&&/^p\d+$/.test(c)){ const q=CZ.props[+c.slice(1)]; return q&&{x:q.x,z:q.z,r:PROPS[q.t].r}; } const p=c===moi?CZ.moi:CZ.j[c]; const t=S.e.dg[c]; return p&&{x:p.x,z:p.z,r:t!=null?PROPS[t].r:.3}; }
function viseCC(g,x,y){ rayon(g,x,y); const l=[...(g.props?.children||[])]; for(const id in g.j){ const J=g.j[id]; if(id!==moi&&J.dg?.visible&&J.grp.visible) l.push(J.dg); } const h=g.rc.intersectObjects(l,false)[0]; return h?.object.userData.cb??null; }
function plusProche(e){ const m=CZ?.moi; if(!m) return null; let mieux=null, ms=1e9; const voir=(c,x,z)=>{ const d=H(x-m.x,z-m.z); if(d>PORTEE) return; const f=Math.cos(Math.atan2(x-m.x,z-m.z)-m.a), s=d-f*.9; if(s<ms){ ms=s; mieux=c; } };
 CZ.props.forEach((q,i)=>voir('p'+i,q.x,q.z)); for(const i of e.hid) if(e.tr[i]==null&&e.dg[i]!=null){ const p=CZ.j[i]; if(p) voir(i,p.x,p.z); } return mieux; }
function taperC(g,e,c){ const q=cibleP(c), m=CZ.moi; if(!q||!m) return; if(H(q.x-m.x,q.z-m.z)>PORTEE){ toast(g,'Trop loin ! Approche-toi 🚶','#ffd166',1500); return; } if(e.tapes<=0) return;
 if(performance.now()-(g.swing[moi]||0)<350) return; m.a=Math.atan2(q.x-m.x,q.z-m.z); g.swing[moi]=performance.now(); CZ.tpL=(CZ.tpL||0)+1; SND.joue('tape'); jaillir(q.x,.45,q.z,8,['#ffffff','#ffd166'],2.5,.1); agir({k2:'tape',c}); }
function bougerMoi(g,e,dt){ const m=CZ.moi, ch=e.ch===moi, fant=e.tr[moi]!=null, dg=!ch&&!fant&&(e.dg[moi]!=null||CZ.dgL!=null);
 let v=ch?3.4:fant?4:dg&&S.p==='cc_cherche'?1.25:3.3; if(ch&&S.p==='cc_cache') v=0; const [x,y]=direction(), sy=Math.sin(g.yaw), cy=Math.cos(g.yaw), mx=cy*x-sy*y, mz=-sy*x-cy*y, n=H(mx,mz);
 if(n>.05&&v){ m.x+=mx*v*dt; m.z+=mz*v*dt; if(!dg||fant) m.a+=angleN(Math.atan2(mx,mz)-m.a)*Math.min(1,dt*12); pousser(m,fant?.25:rayonDe(e,moi),moi,fant); } }
function effetsCC(g,e,t){ if(!CZ.vu||CZ.vu.cle!==CZ.cle) CZ.vu={cle:CZ.cle,sif:e.sif,nr:e.nr,tr:{...e.tr},tp:e.tp||0,p:S.p}; const vu=CZ.vu, m=CZ.moi;
 const panDe=(x,z)=>{ const v=new T.Vector3(x,.5,z).applyMatrix4(g.cam.matrixWorldInverse); return [borne(v.x/6,-1,1),borne(1.3-H(x-g.cam.position.x,z-g.cam.position.z)/22,.25,1)]; };
 if(vu.p!==S.p){ vu.p=S.p; if(S.p==='cc_cherche'){ SND.joue('gong'); toast(g,e.ch===moi?'👀 Ouvre les yeux… à toi de chercher !':'🤫 Le chercheur ouvre les yeux… ne bouge plus !','#ffd166',2600); } else if(S.p==='cc_manche'){ SND.joue('fanfare'); g.sec=.3; } }
 if(e.sif>vu.sif){ vu.sif=e.sif; for(const i of e.hid){ if(e.tr[i]!=null||!present(i)) continue; const p=i===moi?m:CZ.j[i]; if(!p) continue; const [pan,vol]=panDe(p.x,p.z); SND.joue('sifflet',vol,pan); g.wig[i]=t; flotter(g,'🎵',p.x,1.3,p.z,1.4,.9); }
  if(e.hid.includes(moi)&&e.tr[moi]==null){ g.sec=.7; toast(g,'📣 Tu as sifflé ! Le chercheur a peut-être entendu…','#ff9fd8'); } else toast(g,'📣 Coup de sifflet ! Écoute bien…','#ffd166'); }
 if(e.nr>vu.nr){ vu.nr=e.nr; const q=CZ.props[e.rate]; if(q){ g.squash[e.rate]=t; flotter(g,'❌',q.x,1.2,q.z,1.2,1.1); jaillir(q.x,.5,q.z,12,['#9a94c0','#ffffff','#ff6b81'],3); const [pan,vol]=panDe(q.x,q.z); SND.joue('rate',vol,pan); }
  toast(g,`Raté ! C’était un vrai objet${q?' ('+PROPS[q.t].nom.toLowerCase()+')':''}. ${e.tapes} tape${e.tapes>1?'s':''} restante${e.tapes>1?'s':''}`,'#ff8fa3'); }
 for(const i in e.tr) if(vu.tr[i]==null){ vu.tr[i]=e.tr[i]; const p=i===moi?m:CZ.j[i]; if(p){ jaillir(p.x,.6,p.z,40,['#ff4757','#ffd93d','#3ec7f0','#7bd96a','#ff7ac8','#ffffff'],5,.16); flotter(g,'🎉',p.x,1.4,p.z,1.5,1.2); } SND.joue('trouve'); g.sec=Math.max(g.sec,.35); toast(g,i===moi?'😱 Tu t’es fait trouver !':'🎉 '+nomC(i)+' est démasqué !','#7bffb0'); }
 if((e.tp||0)>vu.tp){ vu.tp=e.tp; if(e.ch!==moi){ g.swing[e.ch]=t; const p=CZ.j[e.ch]; if(p){ const [pan,vol]=panDe(p.x,p.z); SND.joue('tape',vol*.7,pan); } } }
 if(S.p==='cc_cache'&&e.ch===moi){ const s=resteS(); if(s!==g.tic&&s<=5&&s>0){ g.tic=s; SND.joue('tic'); } } }
function hudCC(g,e){ const ch=e.ch===moi, cache=!ch&&e.ids.includes(moi), trouve=e.tr[moi]!=null, s=resteS(), rest=e.hid.filter(i=>e.tr[i]==null).length;
 hud(g,'haut',`<span>Manche ${e.r+1}/${e.nbm}</span><span>🔎 ${esc(nomC(e.ch))}</span><span>⏱ ${fmtT(s)}</span>${S.p!=='cc_cache'?`<span>👋 ${+e.tapes} tape${e.tapes>1?'s':''}</span><span>🙈 ${rest}/${e.hid.length}</span>`:''}`);
 const noir=ch&&S.p==='cc_cache', n=g.q('.cb3-noir'); n.hidden=!noir; if(noir) hud(g,'noir',`<div><div class="cb-grand">🙈</div><h2>C’est toi qui cherches !</h2><p>Les autres se déguisent en objets… Tu ouvres les yeux dans</p><div class="cb-grand">${s}</div><p class="cb-petit">Tape les objets suspects. Chaque erreur te coûte une tape (tu en as ${+e.tapes}).<br>Toutes les 15 s, un coup de sifflet 📣 trahit les cachés.</p></div>`);
 let bas=''; const mien=CZ.dgL??e.dg[moi];
 if(S.p==='cc_cache'&&cache) bas=`<div class="cb-dg"><b>Déguise-toi en…</b>${PROPS.map((p,i)=>`<button data-cb="dg:${i}" class="${mien===i?'on':''}">${p.ico}<small>${p.nom}</small></button>`).join('')}</div><button data-cb="rot" class="cb-rond" aria-label="Tourner">🔄</button>`;
 else if(S.p==='cc_cherche'&&cache&&!trouve) bas=`<span class="cb-astuce">🤫 Bouge le moins possible…${tactile()?'':' (R : tourner)'}</span><button data-cb="rot" class="cb-rond" aria-label="Tourner">🔄</button>`;
 else if(S.p==='cc_cherche'&&ch) bas=tactile()?`<button data-cb="tape" class="cb-gros">👋 Taper</button>`:'<span class="cb-astuce">🖱️ Clique sur un objet proche pour le taper (ou Espace)</span>';
 else if(S.p==='cc_cherche'&&trouve) bas='<span class="cb-astuce">👻 Trouvé ! Tu flottes en fantôme… regarde le chercheur galérer</span>';
 else if(!e.ids.includes(moi)) bas='<span class="cb-astuce">👀 Tu regardes, tu joueras à la prochaine partie</span>';
 hud(g,'bas',bas);
 let c=''; if(S.p==='cc_manche'&&e.res){ const r=e.res; c=`<div class="cb-carte"><h3>${r.pq==='tous'?'🔎 Tout le monde a été trouvé !':r.pq==='tapes'?'💥 Plus de tapes !':r.pq==='parti'?'🏃 Le chercheur est parti !':'⏰ Temps écoulé !'}</h3><p>${esc(nomC(e.ch))} a trouvé <b>${r.n}/${r.tot}</b></p>${e.hid.map(i=>`<div class="rang"><span>${esc(nomC(i))}</span><b>${e.tr[i]!=null?'🔎 trouvé à '+Math.round(e.tr[i]*VITE)+' s':'😎 jamais trouvé'}</b></div>`).join('')}</div>`; }
 hud(g,'centre',c); }

/* =====================================================================================================
   MINI-MONDE
   ===================================================================================================== */
const PAL=['#ff4757','#ff9f43','#ffd93d','#7bd96a','#2e9e4f','#3ec7f0','#3a6ff0','#9b59f0','#ff7ac8','#f7f4ef','#9a6236','#4a4a58'];
const NPAL=['Rouge','Orange','Jaune','Vert clair','Vert sapin','Cyan','Bleu','Violet','Rose','Blanc','Marron','Gris'];
/* Formes que savent construire les bots : liste de [x, y, z, couleur 1 à 12] */
const RC=(r,l)=>l[Math.floor(r()*l.length)];
const FORMES={
 maison(r,a,b){ const w=5+(r()*2|0), d=5+(r()*2|0), h=3+(r()*2|0), mur=a||RC(r,[10,3,9,6,2]), toit=b||RC(r,[1,7,11,5]), L=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) for(let z=0;z<d;z++){ if(x>0&&x<w-1&&z>0&&z<d-1) continue; if(z===0&&x===(w>>1)&&y<2) continue; const fen=y===1&&(z===0&&(x===1||x===w-2)||z===(d>>1)&&(x===0||x===w-1)); L.push([x,y,z,fen?6:mur]); }
  for(let k=0;k<=w;k++){ const y=h+k, x0=k-1, x1=w-k; if(x0>x1) break; for(let z=-1;z<=d;z++){ L.push([x0,y,z,toit]); if(x1!==x0) L.push([x1,y,z,toit]); } for(let x=x0+1;x<x1;x++){ L.push([x,y,0,mur]); L.push([x,y,d-1,mur]); } } return L; },
 arbre(r,a){ const L=[], t=3+(r()*2|0), f=a||RC(r,[4,5,4,9]); for(let y=0;y<t;y++) L.push([0,y,0,11]); for(let x=-2;x<=2;x++) for(let y=-2;y<=2;y++) for(let z=-2;z<=2;z++) if(x*x+y*y*1.3+z*z<=5.3&&r()>.08) L.push([x,t+1+y,z,f]); L.push([1,t+1,-2,1]); return L; },
 arbremort(r){ const L=[]; for(let y=0;y<5;y++) L.push([0,y,0,11]); L.push([1,3,0,11],[2,4,0,11],[-1,4,0,11],[-2,5,0,11],[0,5,1,12],[0,6,1,12],[2,5,0,12]); return L; },
 palmier(r){ const L=[]; for(let y=0;y<6;y++) L.push([y>>2,y,0,11]); const tx=1, ty=6; L.push([tx,ty,0,5]); for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) for(let k=1;k<=3;k++) L.push([tx+dx*k,ty-(k>2?1:0),dz*k,k>2?4:5]); L.push([tx+1,ty-1,1,10],[tx-1,ty-1,-1,10]); return L; },
 sapin(r){ const L=[[0,0,0,11],[0,1,0,11]]; for(let n=0;n<4;n++){ const rr=3-n, y=2+n*2; for(let x=-rr;x<=rr;x++) for(let z=-rr;z<=rr;z++) if(Math.abs(x)+Math.abs(z)<=rr){ L.push([x,y,z,5]); if(rr>1&&Math.abs(x)+Math.abs(z)<rr) L.push([x,y+1,z,5]); else if(rr<=1) L.push([x,y+1,z,5]); } } L.push([0,10,0,3]); L.push([2,2,0,1],[-1,4,1,3],[0,6,-1,6]); return L; },
 tour(r,a){ const L=[], c=a||RC(r,[12,10,2]), h=6+(r()*3|0); for(let y=0;y<h;y++) for(let x=-1;x<=1;x++) for(let z=-1;z<=1;z++){ if(!x&&!z) continue; if(y<2&&x===0&&z===-1) continue; L.push([x,y,z,y===h-2&&(x===0||z===0)?6:c]); }
  for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++) if(Math.abs(x)===2||Math.abs(z)===2){ L.push([x,h,z,c]); if((x+z)%2===0) L.push([x,h+1,z,c]); } L.push([0,h,0,c],[0,h+1,0,1],[0,h+2,0,1]); return L; },
 mare(r){ const L=[], w=4+(r()*2|0), d=3+(r()*2|0); for(let x=-1;x<=w;x++) for(let z=-1;z<=d;z++){ const bord=x<0||z<0||x>=w||z>=d; if(bord&&(x<0||x>=w)&&(z<0||z>=d)) continue; L.push([x,0,z,bord?12:(x+z)%3?6:7]); } L.push([1,1,-1,4],[w,1,1,4]); return L; },
 muret(r,a){ const L=[], n=5+(r()*4|0), c=a||12; for(let x=0;x<n;x++){ L.push([x,0,0,c]); if(x%2===0) L.push([x,1,0,c]); } return L; },
 fantome(r){ const L=[]; for(let y=0;y<4;y++) for(let x=-1;x<=1;x++) for(let z=-1;z<=1;z++){ if(y===0&&(x+z)%2) continue; L.push([x,y,z,10]); } L.push([0,4,0,10],[-1,4,0,10],[1,4,0,10],[0,4,-1,10],[0,4,1,10]); L.push([-1,3,-2,12],[1,3,-2,12],[0,2,-2,12]); return L; },
 tombe(r){ return [[0,0,0,12],[1,0,0,12],[0,1,0,12],[1,1,0,12],[0,2,0,12],[1,2,0,12],[0,0,-1,4],[1,0,-1,4]]; },
 camion(r,a){ const L=[], c=a||RC(r,[1,3,9,6]); for(let x=0;x<7;x++) for(let y=1;y<4;y++) for(let z=0;z<3;z++){ let v=c; if(x>=5&&y===3) v=(z===1&&x===5)?c:6; if(x<4&&y===2&&z===0) v=x>0&&x<3?12:c; L.push([x,y,z,v]); }
  for(const [x,z] of [[1,0],[1,2],[5,0],[5,2]]) L.push([x,0,z,12]); for(let x=0;x<4;x++) L.push([x,4,0,x%2?10:1]); L.push([1,4,1,3],[2,4,1,11],[2,5,1,3]); return L; },
 parasol(r){ const L=[], c=RC(r,[1,7,8,2]); for(let y=0;y<4;y++) L.push([0,y,0,10]); for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++){ const d=Math.abs(x)+Math.abs(z); if(d<=3) L.push([x,d<=1?5:4,z,(x+z)%2?c:10]); } return L; },
 table(r){ const L=[[0,0,0,11],[2,0,0,11],[0,0,1,11],[2,0,1,11]]; for(let x=0;x<3;x++) for(let z=0;z<2;z++) L.push([x,1,z,11]); L.push([1,2,0,1],[1,2,1,10]); return L; },
 lit(r){ const L=[], c=RC(r,[9,7,8]); for(let x=0;x<3;x++) for(let z=0;z<5;z++){ L.push([x,0,z,11]); L.push([x,1,z,z<3?c:10]); } for(let x=0;x<3;x++){ L.push([x,1,5,11],[x,2,5,11]); } L.push([1,2,4,10]); return L; },
 tele(r){ const L=[]; for(let x=0;x<4;x++){ L.push([x,0,0,11]); for(let y=1;y<4;y++) L.push([x,y,0,x>0&&x<3&&y<3?6:12]); } L.push([1,4,0,12]); return L; },
 fusee(r){ const L=[]; for(let y=1;y<8;y++) for(const [x,z] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) L.push([x,y,z,y===3||y===6?1:10]); L.push([0,8,0,1],[0,9,0,1],[0,5,-2,6]); for(const [x,z] of [[2,0],[-2,0],[0,2],[0,-2]]) for(let y=0;y<3;y++) L.push([x,y,z,1]); L.push([0,0,0,12]); return L; },
 champignon(r){ const L=[]; for(let y=0;y<3;y++){ L.push([0,y,0,10]); if(y<2) L.push([1,y,0,10],[0,y,1,10],[1,y,1,10]); } for(let x=-2;x<=3;x++) for(let z=-2;z<=3;z++){ if((x===-2||x===3)&&(z===-2||z===3)) continue; L.push([x,3,z,1]); if(x>-2&&x<3&&z>-2&&z<3) L.push([x,4,z,(x*3+z)%4===0?10:1]); } return L; },
 pyramide(r,a){ const L=[], n=4+(r()*2|0), c=a||3; for(let y=0;y<n;y++) for(let x=y;x<2*n-1-y;x++) for(let z=y;z<2*n-1-y;z++) if(x===y||z===y||x===2*n-2-y||z===2*n-2-y||y===n-1) L.push([x,y,z,c]); return L; },
 bonhomme(r){ const L=[]; for(let y=0;y<4;y++) for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++) if(Math.abs(x)+Math.abs(z)<=3) L.push([x,y,z,10]); for(let y=4;y<7;y++) for(let x=-1;x<=1;x++) for(let z=-1;z<=1;z++) L.push([x,y,z,10]);
  L.push([-1,6,-2,12],[1,6,-2,12],[0,5,-2,2],[0,1,-3,12],[0,2,-3,12]); for(let x=-1;x<=1;x++) for(let z=-1;z<=1;z++) L.push([x,7,z,12]); L.push([0,8,0,12],[2,5,0,11],[3,6,0,11]); return L; },
 animal(r,a){ const L=[], c=a||RC(r,[2,9,10,11,3]); for(let x=0;x<4;x++) for(let y=1;y<3;y++) for(let z=0;z<2;z++) L.push([x,y,z,c]); for(const [x,z] of [[0,0],[0,1],[3,0],[3,1]]) L.push([x,0,z,c]);
  for(let x=4;x<6;x++) for(let y=2;y<4;y++) for(let z=0;z<2;z++) L.push([x,y,z,x===5&&y===3?12:c]); L.push([4,4,0,c],[4,4,1,c],[-1,2,0,c],[6,2,0,9]); return L; },
 bateau(r){ const L=[]; for(let x=1;x<7;x++) for(let z=0;z<3;z++) L.push([x,0,z,11]); for(let x=0;x<8;x++) for(let z=0;z<3;z++) if(z!==1||x===0||x===7) L.push([x,1,z,11]); for(let y=2;y<8;y++) L.push([4,y,1,11]); for(let x=1;x<4;x++) for(let y=3;y<7;y++) L.push([x,y,1,10]); L.push([4,8,1,1],[5,8,1,12]); return L; },
 coeur(r){ const R=['.XX.XX.','XXXXXXX','XXXXXXX','.XXXXX.','..XXX..','...X...'], c=RC(r,[1,9]), L=[]; R.forEach((l,i)=>[...l].forEach((ch,x)=>{ if(ch==='X') L.push([x,6-i,0,c]); })); L.push([3,0,0,12]); return L; },
 tente(r){ const L=[], c=RC(r,[2,3,7]); for(let k=0;k<3;k++) for(let z=0;z<5;z++){ L.push([k,k,z,(z%2)?c:10]); if(k<2) L.push([4-k,k,z,(z%2)?c:10]); } L.push([-1,0,-1,11],[5,0,-1,11],[1,0,-2,1],[2,0,-2,2],[2,1,-2,1]); return L; },
 voiture(r){ const L=[], c=RC(r,[1,7,3,9]); for(let x=0;x<5;x++) for(let z=0;z<3;z++){ L.push([x,1,z,c]); if(x>0&&x<4) L.push([x,2,z,x===1||x===3?6:c]); } for(const [x,z] of [[0,0],[0,2],[4,0],[4,2]]) L.push([x,0,z,12]); L.push([4,1,1,3]); return L; }};
const THEMES=[['une maison hantée','👻',['maison:12:8','fantome','arbremort','tombe','fantome','tombe']],['un food truck','🍔',['camion','parasol','table','parasol']],['ta chambre de rêve','🛏️',['lit','tele','table','coeur']],
 ['un château fort','🏰',['tour','muret','tour','maison:12:1']],['une plage de rêve','🏖️',['palmier','parasol','mare','pyramide:3','palmier']],['un zoo trop mignon','🦒',['animal','muret:11','animal','arbre','mare']],
 ['une base sur la Lune','🚀',['fusee','tour:10','maison:10:12','fusee']],['la ferme de papi','🐮',['maison:1:11','animal:10','muret:11','arbre','animal:11']],['un village de lutins','🍄',['champignon','champignon','arbre','champignon']],
 ['Noël sous la neige','🎄',['sapin','bonhomme','maison:10:1','sapin']],['un repaire de pirates','🏴‍☠️',['bateau','palmier','tour:11','mare']],['l’Égypte ancienne','🐫',['pyramide:3','pyramide:3','animal:3','palmier']],
 ['un parc d’attractions','🎢',['tour:9','coeur','parasol','camion:9']],['une ville du futur','🛸',['tour:6','fusee','voiture','tour:8']],['la maison des Bisounours','🌈',['maison:9:8','coeur','arbre:9','champignon']],['un camping sauvage','⛺',['tente','arbre','sapin','mare']]];
/* MZ = le monde (les îles et leurs cubes) ; chez l'hôte il fait foi */
let MZ=null, BB={};
const rle=g=>{ let s='', v=g[0], n=0; for(let i=0;i<=g.length;i++){ const x=i<g.length?g[i]:-1; if(x===v) n++; else { s+=String.fromCharCode(65+v)+(n>1?n:''); v=x; n=1; } } return s; };
function unrle(s,g){ if(typeof s!=='string') return false; const q=new Uint8Array(g.length); let i=0; for(const m of s.matchAll(/([A-M])(\d*)/g)){ const n=m[2]?+m[2]:1; if(i+n>q.length) return false; q.fill(m[1].charCodeAt(0)-65,i,i+n); i+=n; } if(i!==q.length) return false; g.set(q); return true; }
function preparerMZ(e){ const cle=e.seed+':'+e.nI+':'+e.reg.mode; if(MZ?.cle===cle) return MZ; const eq=e.reg.mode==='equipe', W=eq?24:16, Hh=eq?14:12, n=Math.max(1,e.nI||1), R=n<=1?0:(W+19)/(2*Math.sin(PI/n));
 MZ={cle,iles:Array.from({length:n},(_,k)=>{ const a=k/n*TAU, cx=Math.sin(a)*R, cz=Math.cos(a)*R; return {k,a,W,D:W,H:Hh,ox:Math.round(cx-W/2),oz:Math.round(cz-W/2),g:new Uint8Array(W*W*Hh),sale:1}; }),
  v:0,pend:[],lot:[],seq:0,need:0,hv:{},hack:{},ackT:0,out:[],snapT:0,snapV:-1,curs:{},bcu:{},cubes:{},mes:0,cu:null,cuT:0,cuE:null,envT:0,demT:0,hote:false,res:[],coul:0,mv:{}}; BB={}; return MZ; }
const dedans=(I,x,y,z)=>x>=0&&y>=0&&z>=0&&x<I.W&&y<I.H&&z<I.D;
function editer(I,x,y,z,c){ if(!dedans(I,x,y,z)) return false; const i=(y*I.D+z)*I.W+x; if(I.g[i]===c) return false; I.g[i]=c; I.sale=1; return true; }
function hostEditer(p,il,x,y,z,c){ const I=MZ.iles[il]; if(!I||!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(z)||!Number.isInteger(c)||c<0||c>12) return; if(!editer(I,x,y,z,c)) return; MZ.out.push(il,x,y,z,c); if(c) MZ.cubes[p]=(MZ.cubes[p]||0)+1; if(p!==moi) effetDistant(I,x,y,z,c); }
const peutEditer=e=>S.p==='mm_construit'||S.p==='mm_visite'&&e.vis===0&&Date.now()-(MZ.finC||0)<1500;
function ileDe(e,id){ return e.reg.mode==='equipe'?0:e.ile[id]; }
function appliquerLot(e,p,n,o){ if(!e.ids.includes(p)||!Number.isInteger(n)||!Array.isArray(o)) return; const vu=MZ.hv[p]??=new Set();
 if(!vu.has(n)&&peutEditer(e)){ vu.add(n); const il=ileDe(e,p); for(let i=0;i+4<o.length&&i<1500;i+=5) if(o[i]===il) hostEditer(p,il,o[i+1],o[i+2],o[i+3],o[i+4]); } else vu.add(n);
 let a=MZ.hack[p]||0; while(vu.has(a+1)) a++; MZ.hack[p]=a; MZ.ackS=1; }
function reappliquer(){ for(const b of MZ.pend) for(let i=0;i+4<b.o.length;i+=5){ const I=MZ.iles[b.o[i]]; if(I) editer(I,b.o[i+1],b.o[i+2],b.o[i+3],b.o[i+4]); } for(let i=0;i+4<MZ.lot.length;i+=5){ const I=MZ.iles[MZ.lot[i]]; if(I) editer(I,MZ.lot[i+1],MZ.lot[i+2],MZ.lot[i+3],MZ.lot[i+4]); } }
function photo(){ return {v:MZ.v,g:MZ.iles.map(I=>rle(I.g))}; }
function recevoirMM(m){ if(!MZ||m.k!==MZ.cle) return; const e=S.e, t=performance.now();
 if(estHote()){ if(Array.isArray(m.o)) appliquerLot(e,m.de,m.n,m.o); if(m.dm) MZ.need=1; }
 if(Array.isArray(m.cu)&&m.cu.length===4&&m.cu.every(Number.isInteger)) MZ.curs[m.de]={p:m.cu,t};
 if(m.de!==S.hote||estHote()) return;
 if(m.s&&Array.isArray(m.s.g)&&m.s.g.length===MZ.iles.length){ let ok=true; m.s.g.forEach((s,k)=>{ if(!unrle(s,MZ.iles[k].g)) ok=false; else MZ.iles[k].sale=1; }); if(ok){ MZ.v=+m.s.v||0; if(!peutEditer(e)){ MZ.pend=[]; MZ.lot=[]; } reappliquer(); } }
 const h=m.h; if(!h) return; if(h.a&&typeof h.a==='object') MZ.pend=MZ.pend.filter(b=>b.n>(+h.a[moi]||0));
 if(Array.isArray(h.o)&&h.o.length){ if(h.v===MZ.v+1){ for(let i=0;i+4<h.o.length;i+=5){ const I=MZ.iles[h.o[i]]; if(I&&Number.isInteger(h.o[i+4])&&h.o[i+4]>=0&&h.o[i+4]<=12&&editer(I,h.o[i+1],h.o[i+2],h.o[i+3],h.o[i+4])) effetDistant(I,h.o[i+1],h.o[i+2],h.o[i+3],h.o[i+4]); } MZ.v=h.v; reappliquer(); }
  else if(h.v>MZ.v+1&&t-MZ.demT>900){ MZ.demT=t; envoyer({ty:'t',mm:1,k:MZ.cle,dm:1}); } }
 if(h.cu&&typeof h.cu==='object') for(const id in h.cu){ const p=h.cu[id]; if(Array.isArray(p)&&p.length===4) MZ.curs[id]={p,t}; } }
function envoiMM(t){ const e=S.e, Z=MZ;
 if(estHote()){ if(!Z.hote){ Z.hote=true; Z.need=1; } const msg={ty:'t',mm:1,k:Z.cle}; let ok=false;
  if(Z.out.length||Z.ackS||Object.keys(Z.bcu).length&&t-Z.envT>300){ const h={}; if(Z.out.length){ h.v=++Z.v; h.o=Z.out; Z.out=[]; } if(Z.ackS){ h.a={...Z.hack}; Z.ackS=0; } if(Object.keys(Z.bcu).length){ h.cu=Z.bcu; Z.bcu={}; } if(Z.cu&&Z.cu!==Z.cuE){ msg.cu=Z.cu; Z.cuE=Z.cu; } msg.h=h; ok=true; Z.envT=t; }
  else if(Z.cu&&Z.cu!==Z.cuE&&t-Z.cuT>250){ msg.cu=Z.cu; Z.cuE=Z.cu; Z.cuT=t; ok=true; }
  if(Z.need&&t-Z.snapT>600||t-Z.snapT>6000&&Z.snapV!==Z.v){ msg.s=photo(); Z.snapT=t; Z.snapV=Z.v; Z.need=0; ok=true; } if(ok) envoyer(msg); return; }
 Z.hote=false; if(Z.lot.length){ const b={n:++Z.seq,o:Z.lot,t}; Z.lot=[]; Z.pend.push(b); envoyer({ty:'t',mm:1,k:Z.cle,n:b.n,o:b.o,...(Z.cu?{cu:Z.cu}:{})}); Z.cuE=Z.cu; return; }
 for(const b of Z.pend) if(t-b.t>1300){ b.t=t; envoyer({ty:'t',mm:1,k:Z.cle,n:b.n,o:b.o}); }
 if(Z.cu&&Z.cu!==Z.cuE&&t-Z.cuT>250){ Z.cuE=Z.cu; Z.cuT=t; envoyer({ty:'t',mm:1,k:Z.cle,cu:Z.cu}); } }
/* Je pose ou je retire un cube */
function editerMoi(g,e,il,x,y,z,c){ const I=MZ.iles[il]; if(!I||!dedans(I,x,y,z)||S.p!=='mm_construit') return; const t=performance.now(); if(t-(MZ.derE||0)<60) return; MZ.derE=t;
 const av=I.g[(y*I.D+z)*I.W+x]; if(estHote()) hostEditer(moi,il,x,y,z,c); else { if(!editer(I,x,y,z,c)) return; MZ.lot.push(il,x,y,z,c); } if(av===c) return;
 MZ.cu=[il,x,y,z]; const cx=I.ox+x+.5, cy=y+.5, cz=I.oz+z+.5;
 if(c){ MZ.mes++; SND.joue('pose'); pop(g,cx,cy,cz,PAL[c-1]); jaillir(cx,cy+.4,cz,5,[PAL[c-1],'#ffffff'],2.2,.12); } else { SND.joue('casse'); jaillir(cx,cy,cz,14,[PAL[av-1]||'#fff'],3.5,.16); } }
function effetDistant(I,x,y,z,c){ if(!G||G.jeu!==K2||G.nEff++>5) return; const cx=I.ox+x+.5, cy=y+.5, cz=I.oz+z+.5; if(c) pop(G,cx,cy,cz,PAL[c-1]); else jaillir(cx,cy,cz,6,['#ffffff','#cccccc'],3,.12); }
function pop(g,x,y,z,c){ const p=g.pops[g.iPop=(g.iPop+1)%g.pops.length]; p.material.color.set(c); p.position.set(x,y,z); p.visible=true; p.userData.t=performance.now(); }
/* Rayon contre les cubes d'une île (pas à pas dans la grille) */
function rayonVox(I,o,d){ const B=[I.W,I.H,I.D], p0=[o.x-I.ox,o.y,o.z-I.oz], dv=[d.x,d.y,d.z]; let t0=0,t1=400,ax=-1;
 for(let a=0;a<3;a++){ if(Math.abs(dv[a])<1e-9){ if(p0[a]<0||p0[a]>B[a]) return null; continue; } let ta=-p0[a]/dv[a], tb=(B[a]-p0[a])/dv[a]; if(ta>tb){ const q=ta; ta=tb; tb=q; } if(ta>t0){ t0=ta; ax=a; } if(tb<t1) t1=tb; if(t0>t1) return null; }
 const c=[0,1,2].map(a=>borne(Math.floor(p0[a]+dv[a]*(t0+1e-6)),0,B[a]-1)), st=dv.map(v=>v>0?1:-1), tM=[0,1,2].map(a=>Math.abs(dv[a])<1e-9?1e9:((st[a]>0?c[a]+1:c[a])-p0[a])/dv[a]), tD=dv.map(v=>Math.abs(v)<1e-9?1e9:Math.abs(1/v));
 let n=[0,0,0]; if(ax>=0) n[ax]=-st[ax]; else n=[0,1,0];
 for(let s=0;s<160;s++){ if(I.g[(c[1]*I.D+c[2])*I.W+c[0]]){ const p=[c[0]+n[0],c[1]+n[1],c[2]+n[2]]; return {cell:[...c],place:dedans(I,...p)?p:null}; }
  const a=tM[0]<tM[1]?(tM[0]<tM[2]?0:2):(tM[1]<tM[2]?1:2); if(a===1&&st[1]<0&&c[1]===0) return {cell:null,place:[c[0],0,c[2]]}; c[a]+=st[a]; tM[a]+=tD[a]; n=[0,0,0]; n[a]=-st[a]; if(c[a]<0||c[a]>=B[a]) return null; } return null; }
/* ---------- Les bots bâtisseurs (chez l'hôte) ---------- */
function planifier(e,id,b){ if(b.n>=460||b.rate>4) return false; const th=THEMES[e.theme]||THEMES[0], cle=th[2][b.i++%th[2].length], [f,a,c]=cle.split(':'), I=MZ.iles[b.ile], r=Math.random;
 const cells=FORMES[f](r,a?+a:0,c?+c:0).filter(q=>q[1]>=0&&q[1]<I.H); if(!cells.length) return false; let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const [x,,z] of cells){ x0=Math.min(x0,x); x1=Math.max(x1,x); z0=Math.min(z0,z); z1=Math.max(z1,z); }
 const res=MZ.res[b.ile]??=[]; for(let k=0;k<50;k++){ const ox=Math.floor(alea(-x0,I.W-x1)), oz=Math.floor(alea(-z0,I.D-z1)); if(ox+x0<0||ox+x1>=I.W||oz+z0<0||oz+z1>=I.D) continue; const R=[ox+x0-1,oz+z0-1,ox+x1+1,oz+z1+1];
  if(res.some(q=>R[0]<=q[2]&&R[2]>=q[0]&&R[1]<=q[3]&&R[3]>=q[1])) continue; let libreC=true; for(let x=R[0]+1;x<R[2]&&libreC;x++) for(let z=R[1]+1;z<R[3]&&libreC;z++) for(let y=0;y<3;y++) if(dedans(I,x,y,z)&&I.g[(y*I.D+z)*I.W+x]){ libreC=false; break; } if(!libreC) continue;
  res.push(R); b.plan=cells.map(([x,y,z,v])=>[x+ox,y,z+oz,v]).sort((p,q)=>p[1]-q[1]||p[0]-q[0]||p[2]-q[2]); b.n+=b.plan.length; b.rate=0; return true; }
 b.rate=(b.rate||0)+1; return b.rate<=4&&planifier(e,id,b); }
function noteBot(k){ const I=MZ.iles[k]; let n=0; const cs=new Set(); for(const v of I.g) if(v){ n++; cs.add(v); } if(!n) return 1; return borne(Math.round(1.2+Math.min(2,n/70)+Math.min(1.2,cs.size/5)+alea(-.7,.8)),1,5); }
function votants(e){ return e.ids.filter(i=>present(i)&&(e.reg.mode==='equipe'||e.ile[i]!==e.vis)); }
function verifierVotes(e){ const v=e.vo[e.vis]||{}; if(votants(e).every(i=>v[i])&&S.fin-Date.now()>2600) phase('mm_visite',2500); }
function tickMM(e,dt,t){ if(S.p==='mm_construit'){ for(const id of e.ids){ if(!estBotC(id)||!present(id)) continue; const b=BB[id]??={plan:[],acc:-alea(0,3),n:0,i:hasard(9),ile:ileDe(e,id)}; b.acc+=dt*VITE/alea(.24,.42); let k=0;
   while(b.acc>=1&&k++<14){ b.acc--; if(!b.plan.length&&!planifier(e,id,b)){ b.acc=0; break; } const [x,y,z,c]=b.plan.shift(), I=MZ.iles[b.ile]; if(I.g[(y*I.D+z)*I.W+x]) continue; hostEditer(id,b.ile,x,y,z,c); MZ.bcu[id]=[b.ile,x,y,z]; MZ.curs[id]={p:[b.ile,x,y,z],t:performance.now()}; } } }
 else if(S.p==='mm_visite'){ let chg=false; for(const id of votants(e)){ if(!estBotC(id)) continue; const v=e.vo[e.vis]||{}; if(v[id]) continue; const b=BB[id]??={}; if(b.vk!==e.vis){ b.vk=e.vis; b.vt=t+alea(1500,5500)/VITE; } if(t>=b.vt){ (e.vo[e.vis]??={})[id]=noteBot(e.vis); chg=true; } } if(chg){ verifierVotes(e); diffuser(); } } }
/* ---------- Les règles ---------- */
function vueRegMM(e){ const h=S.hote===moi, r=e.reg, n=actifs().length, tot=Math.min(8,n+r.b);
 return {a:`<div class="carte cb-reg"><h2>🏝️ Mini-monde</h2><p>Un thème tiré au hasard (« une maison hantée », « un food truck », « ta chambre de rêve »…), une île, des cubes de 12 couleurs et un chrono. Construis le plus beau truc possible, puis tout le monde visite les îles et vote de 1 à 5 ⭐.</p>
 <h3>Mode</h3><div class="cb-ligne">${boutonsReg(h,[[r.mode==='ilots',{k2:'reg',mode:'ilots'},'🏝️ Chacun son île'],[r.mode==='equipe',{k2:'reg',mode:'equipe'},'🤝 Tous ensemble']])}</div>
 <h3>Temps de construction</h3><div class="cb-ligne">${boutonsReg(h,[120,240,360].map(d=>[r.d===d,{k2:'reg',d},d/60+' min']))}</div>
 <h3>Robots bâtisseurs en plus</h3><div class="cb-ligne">${boutonsReg(h,[0,1,2,3].map(b=>[r.b===b,{k2:'reg',b},b?'+'+b+' 🤖':'Aucun',n+b>8&&b>0]))}</div>
 <p class="cb-petit">${tot} bâtisseurs. 🖱️ PC : clic gauche pose, clic droit retire, glisser pour tourner, molette pour zoomer, ZQSD pour se déplacer, 1 à 0 pour les couleurs. 📱 Téléphone : touche une face pour poser, bouton ⛏️ pour retirer, glisse pour tourner, pince pour zoomer.</p>
 ${h?`<button class="pri large" data-a='{"k2":"go"}'>🏗️ C’est parti !</button>`:'<p class="centre">L’hôte règle la partie…</p>'}</div>`}; }
JEUX[K2]={ico:'🏝️',nom:'Mini-monde',txt:'Construis en cubes sur une île selon le thème, puis votez !',long:1,libre:1,
 init(e){ Object.assign(e,{reg:{mode:'ilots',d:240,b:actifs().filter(i=>!S.j[i].bot).length>2?0:2},ids:[],pts:{}}); phase('reglage',0); },
 action(e,p,a){ if(S.p==='reglage'){ if(p!==S.hote) return; if(a.k2==='reg'){ if(a.mode==='ilots'||a.mode==='equipe') e.reg.mode=a.mode; if([120,240,360].includes(a.d)) e.reg.d=a.d; if(Number.isInteger(a.b)) e.reg.b=borne(a.b,0,3); } else if(a.k2==='go') this.lancer(e); return; }
  if(a.k2==='vote'&&S.p==='mm_visite'&&e.ids.includes(p)&&a.i===e.vis&&Number.isInteger(a.s)&&a.s>=1&&a.s<=5&&(e.reg.mode==='equipe'||e.ile[p]!==a.i)){ (e.vo[a.i]??={})[p]=a.s; verifierVotes(e); } },
 lancer(e){ equipe(e,e.reg.b); e.theme=tirerNeuf('CUBES_THEMES',THEMES.length,1)[0]; e.seed=1+hasard(1e9); e.ile={}; if(e.reg.mode==='equipe'){ e.nI=1; for(const i of e.ids) e.ile[i]=0; } else { e.nI=e.ids.length; e.ids.forEach((i,k)=>e.ile[i]=k); } e.vo={}; e.vis=-1; e.cb={}; e.moy=null; preparerMZ(e); phase('mm_theme',duree(5500)); },
 fin(e){ if(S.p==='mm_theme') phase('mm_construit',duree(e.reg.d*1000)); else if(S.p==='mm_construit'){ e.cb={...MZ.cubes}; MZ.finC=Date.now(); MZ.need=1; this.visite(e); } else if(S.p==='mm_visite') this.visite(e); },
 visite(e){ e.vis++; if(e.vis>=e.nI) return this.bilan(e); phase('mm_visite',duree(e.nI===1?16000:11000)); },
 bilan(e){ const moy={}; for(let k=0;k<e.nI;k++){ const v=Object.values(e.vo[k]||{}); moy[k]=v.length?v.reduce((a,b)=>a+b,0)/v.length:0; } e.moy=moy;
  if(e.reg.mode==='equipe') for(const i of e.ids) pts(e,i,moy[0]*40+Math.min(30,(e.cb[i]||0)/8));
  else [...Array(e.nI).keys()].sort((a,b)=>moy[b]-moy[a]).forEach((k,r)=>{ const id=e.ids.find(i=>e.ile[i]===k); if(id) pts(e,id,moy[k]*30+([80,50,30][r]||0)+Math.min(20,(e.cb[id]||0)/10)); }); terminer(); },
 vue(e){ if(S.p==='reglage') return vueRegMM(e); demarrer(); return {v:'<div id="cb-hote" class="cb-hote"></div>'}; }};
/* ---------- L'affichage ---------- */
const BASE_C=['','#5dbb43','#7fd65a','#72cc50','#a86b3c','#f3d58a','#8f8f9e'];
function baseIle(L,I,seed){ const X=I.W+8, Y=4, Z=I.D+8, g=new Uint8Array(X*Y*Z), cx=X/2, cz=Z/2, dans=(i,k,m,rr)=>{ const dx=Math.max(0,Math.abs(i+.5-cx)-(X/2-m-rr)), dz=Math.max(0,Math.abs(k+.5-cz)-(Z/2-m-rr)); return H(dx,dz)<=rr; };
 for(let k=0;k<Z;k++) for(let i=0;i<X;i++){ const bi=i-4, bk=k-4, zone=bi>=0&&bk>=0&&bi<I.W&&bk<I.D;
  if(dans(i,k,2,3)) g[(3*Z+k)*X+i]=zone?((bi+bk)%2?2:3):1; if(dans(i,k,1,3)) g[(2*Z+k)*X+i]=dans(i,k,2,3)?4:5; if(dans(i,k,0,3)) g[(1*Z+k)*X+i]=dans(i,k,1.5,3)?4:5; if(dans(i,k,.5,4)) g[k*X+i]=6; }
 const C=BASE_C.map(h=>h&&coul(h)); mailler(L,g,X,Y,Z,1,I.ox-4,-4,I.oz-4,(v,i,j,k)=>C[v].clone().multiplyScalar(.92+hash3(i+seed,j,k)*.14));
 const r=rng(seed), arbre=(x,z)=>{ L.boite(x-.25,0,z-.25,x+.25,1.6,z+.25,'#8d5a35'); L.boite(x-.9,1.3,z-.9,x+.9,2.5,z+.9,'#3fae4a'); L.boite(x-.6,2.5,z-.6,x+.6,3.1,z+.6,'#57c460'); };
 const coins=[[I.ox-2,I.oz-2],[I.ox+I.W+2,I.oz-2],[I.ox-2,I.oz+I.D+2],[I.ox+I.W+2,I.oz+I.D+2]]; for(const [x,z] of coins) if(r()<.75) arbre(x,z);
 for(let n=0;n<16;n++){ const s=Math.floor(r()*4), u=r()*(I.W+3), x=s<2?I.ox-.5+u:(s===2?I.ox-1.5:I.ox+I.W+1.5), z=s<2?(s===0?I.oz-1.5:I.oz+I.D+1.5):I.oz-.5+u, c=['#ff7ac8','#ffd93d','#ffffff','#ff9f43','#9b59f0'][n%5]; L.boite(x-.06,0,z-.06,x+.06,.3,z+.06,'#2e9e4f'); L.boite(x-.15,.28,z-.15,x+.15,.44,z+.15,c); }
 for(let n=0;n<5;n++){ const a=r()*TAU, d=I.W/2+4.6, x=I.ox+I.W/2+Math.cos(a)*d, z=I.oz+I.D/2+Math.sin(a)*d; L.boite(x-.4,-1.8,z-.3,x+.4,-1.1,z+.3,'#9aa0b0'); } }
const MM={
 monter(g,e){ Object.assign(g,{joyOK:true,yaw:0,pitch:.72,dist:24,distMin:8,distMax:60,pitchLibre:true,pitchMin:.2,pitchMax:1.4,joyZone:[.3,.5],vox:[],curs:{},outil:'pose',nEff:0,iPop:0,tic:-1});
  const Z=preparerMZ(e), eq=e.reg.mode==='equipe', W=Z.iles[0].W; ambiance(g,{haut:'#4ab8ff',bas:'#e2f6ff',brume:[70,230],hemi:1.3,soleil:2.6,ombre:W*.85,dir:[14,30,9]}); g.parts.sol=0; g.dist=eq?40:30; g.distMax=eq?75:60; g.pitch=.82;
  const eau=new T.PlaneGeometry(420,420,70,70); eau.rotateX(-PI/2); const pe=eau.attributes.position; g.eau0=Float32Array.from(pe.array); const me=new T.Mesh(eau,new T.MeshStandardMaterial({color:'#2fb3ea',roughness:.25,metalness:.05,flatShading:true,transparent:true,opacity:.9})); me.position.y=-1.55; me.receiveShadow=true; g.scene.add(me); g.eau=me;
  const sable=new T.Mesh(new T.CircleGeometry(420,40),new T.MeshStandardMaterial({color:'#1d7fb8',roughness:1})); sable.rotation.x=-PI/2; sable.position.y=-5; g.scene.add(sable);
  for(const I of Z.iles){ const L=new Lot(); baseIle(L,I,(e.seed+I.k*31)>>>0); const b=new T.Mesh(L.geo(),g.matV); b.castShadow=b.receiveShadow=true; g.scene.add(b); const v=new T.Mesh(new T.BufferGeometry(),g.matV); v.castShadow=v.receiveShadow=true; g.scene.add(v); g.vox[I.k]=v; I.sale=1;
   const id=e.ids.find(i=>e.ile[i]===I.k), et=etiquette(eq?'🤝 L’île de l’équipe':'🏝️ '+(id===moi?'Ton île':nomC(id)),id===moi?'#ffd166':'#ffffff','rgba(27,22,64,.78)',5); et.position.set(I.ox+I.W/2,I.H+2.5,I.oz+I.D/2); g.scene.add(et); }
  const LN=new Lot(), rn=rng(e.seed); g.nuages=[]; for(let n=0;n<9;n++){ const L=new Lot(), s=1+rn()*1.5; L.boite(-3*s,0,-1.5*s,3*s,1.2*s,1.5*s,'#ffffff',1).boite(-1.6*s,1.2*s,-1.2*s,1.8*s,2*s,1.2*s,'#ffffff',1).boite(1.5*s,.2*s,-1*s,4*s,1*s,1.1*s,'#ffffff',1); const m=new T.Mesh(L.geo(),new T.MeshStandardMaterial({vertexColors:true,roughness:1,emissive:'#ffffff',emissiveIntensity:.25})); m.position.set(alea(-110,110),24+rn()*10,alea(-110,110)); g.scene.add(m); g.nuages.push(m); }
  const fb=new T.BoxGeometry(1.04,1.04,1.04); g.fant=new T.Mesh(fb,new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.3,depthWrite:false})); g.fant.add(new T.LineSegments(new T.EdgesGeometry(fb),new T.LineBasicMaterial({color:'#ffffff'}))); g.fant.visible=false; g.scene.add(g.fant);
  g.pops=[]; for(let i=0;i<8;i++){ const p=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:'#fff',roughness:.6})); p.visible=false; g.scene.add(p); g.pops.push(p); }
  const I0=Z.iles[ileDe(e,moi)??0]||Z.iles[0]; g.cible.set(I0.ox+I0.W/2,1.5,I0.oz+I0.D/2); g.yaw=I0.a;
  g.tap=(x,y,b)=>{ if(S.p!=='mm_construit'||!S.e.ids.includes(moi)) return; const il=ileDe(S.e,moi), I=MZ.iles[il]; if(!I) return; const h=rayonVox(I,rayon(g,x,y).origin,g.rc.ray.direction); if(!h) return;
   if(b===2||g.outil==='casse'){ if(h.cell) editerMoi(g,S.e,il,...h.cell,0); } else if(h.place) editerMoi(g,S.e,il,...h.place,MZ.coul+1); };
  g.bouton=(k)=>{ if(k.startsWith('c:')){ MZ.coul=borne(+k.slice(2),0,11); g.outil='pose'; SND.joue('vote',.6); } else if(k==='outil'){ g.outil=g.outil==='pose'?'casse':'pose'; SND.joue('pose',.5); } else if(k.startsWith('v:')){ const s=+k.slice(2), E=S.e; if(S.p!=='mm_visite') return; MZ.mv[E.vis]=s; agir({k2:'vote',i:E.vis,s}); SND.joue('vote'); jaillir(g.cible.x,g.cible.y+4,g.cible.z,10+s*4,['#ffd93d','#ffffff','#ff9f43'],4,.2); } };
  g.touche=c=>{ const m=/^Digit(\d)$/.exec(c); if(m){ MZ.coul=(+m[1]+9)%10; g.outil='pose'; } else if(c==='KeyX') g.outil=g.outil==='pose'?'casse':'pose'; else if(c==='Minus') MZ.coul=10; else if(c==='Equal') MZ.coul=11; }; },
 pas(g,e,dt,t){ const Z=preparerMZ(e), eq=e.reg.mode==='equipe'; g.nEff=0;
  for(const I of Z.iles) if(I.sale){ I.sale=0; const L=mailler(new Lot(),I.g,I.W,I.H,I.D,1,I.ox,0,I.oz,(v,i,j,k)=>coul(PAL[v-1]).clone().multiplyScalar(.95+hash3(i,j,k)*.1),(i,j)=>j<0?1:0), m=g.vox[I.k]; if(m){ m.geometry.dispose(); m.geometry=L.geo(); } }
  /* l'eau ondule, les nuages passent */
  const pe=g.eau.geometry.attributes.position, a0=g.eau0, ts=t/1000; for(let i=0;i<pe.count;i++){ const x=a0[i*3], z=a0[i*3+2]; pe.array[i*3+1]=Math.sin(x*.21+ts*1.1)*.13+Math.cos(z*.17+ts*.8)*.13+Math.sin((x+z)*.09+ts*1.7)*.06; } pe.needsUpdate=true;
  for(const n of g.nuages){ n.position.x+=dt*1.2; if(n.position.x>130) n.position.x=-130; }
  for(const p of g.pops) if(p.visible){ const a=(t-p.userData.t)/220; if(a>=1) p.visible=false; else p.scale.setScalar(.55+Math.sin(a*PI*.75)*.55); }
  /* caméra */
  const mien=Z.iles[ileDe(e,moi)??-1], vis=Z.iles[e.vis];
  if(S.p==='mm_theme'){ g.cible.lerp(new T.Vector3(0,1,0),Math.min(1,dt*1.5)); g.yaw+=dt*.22; g.dist+=(Math.max(30,(Z.iles.length>1?H(Z.iles[0].ox-Z.iles[Z.iles.length>>1].ox,Z.iles[0].oz-Z.iles[Z.iles.length>>1].oz):0)+28)-g.dist)*Math.min(1,dt); g.pitch+=(.85-g.pitch)*Math.min(1,dt); }
  else if(S.p==='mm_visite'&&vis){ g.cible.lerp(new T.Vector3(vis.ox+vis.W/2,2.5,vis.oz+vis.D/2),Math.min(1,dt*2.5)); if(t-g.dragT>2500){ g.yaw+=dt*.38; g.pitch+=(.62-g.pitch)*Math.min(1,dt); g.dist+=(vis.W*1.45-g.dist)*Math.min(1,dt*1.5); } }
  else { const I=mien||Z.iles[0], [x,y]=direction(); if(x||y){ const sy=Math.sin(g.yaw), cy=Math.cos(g.yaw), v=g.dist*.9*dt; g.cible.x+=(cy*x-sy*y)*v; g.cible.z+=(-sy*x-cy*y)*v; }
   g.cible.x=borne(g.cible.x,I.ox-3,I.ox+I.W+3); g.cible.z=borne(g.cible.z,I.oz-3,I.oz+I.D+3); g.cible.y+=(2-g.cible.y)*Math.min(1,dt*3); }
  /* cube fantôme sous la souris */
  g.fant.visible=false; if(S.p==='mm_construit'&&mien&&g.souris&&!tactile()){ const h=rayonVox(mien,rayon(g,...g.souris).origin,g.rc.ray.direction), cas=g.outil==='casse', q=h&&(cas?h.cell:h.place);
   if(q){ g.fant.visible=true; g.fant.position.set(mien.ox+q[0]+.5,q[1]+.5,mien.oz+q[2]+.5); const c=cas?'#ff4757':PAL[Z.coul]; g.fant.material.color.set(c); g.fant.children[0].material.color.set(cas?'#ff4757':'#ffffff'); g.fant.material.opacity=.32+Math.sin(t/150)*.08; const nc=[mien.k,...q]; if(!Z.cu||Z.cu.join()!==nc.join()) Z.cu=nc; } }
  /* curseurs des autres bâtisseurs */
  for(const id of e.ids){ if(id===moi) continue; const c=Z.curs[id]; let C=g.curs[id]; const vis2=c&&t-c.t<3500&&S.p==='mm_construit'; if(!vis2){ if(C) C.grp.visible=false; continue; }
   if(!C){ const k=e.ids.indexOf(id), grp=new T.Group(), m=new T.Mesh(new T.BoxGeometry(.42,.42,.42),new T.MeshStandardMaterial({color:COULJ[k%COULJ.length],emissive:COULJ[k%COULJ.length],emissiveIntensity:.5})); grp.add(m); const et=etiquette(nomC(id),'#fff','rgba(27,22,64,.78)',2.2); et.position.y=.9; grp.add(et); g.scene.add(grp); C=g.curs[id]={grp,m}; }
   const I=Z.iles[c.p[0]]; if(!I) continue; C.grp.visible=true; const cible=new T.Vector3(I.ox+c.p[1]+.5,c.p[2]+1.6,I.oz+c.p[3]+.5); C.grp.position.lerp(cible,Math.min(1,dt*8)); C.m.rotation.y+=dt*3; C.m.position.y=Math.sin(t/200)*.12; }
  /* sons de phase */
  if(g.phV!==S.p+':'+e.vis){ const av=g.phV; g.phV=S.p+':'+e.vis; if(av){ if(S.p==='mm_construit'){ SND.joue('gong'); toast(g,'🏗️ À vos cubes ! Thème : '+(THEMES[e.theme]?.[0]||''),'#ffd166',3200); } else if(S.p==='mm_visite'){ SND.joue('fanfare'); if(e.vis===0) toast(g,'⏰ Terminé ! On visite…','#ffd166',2600); } } else if(S.p==='mm_theme') SND.joue('gong'); }
  if(S.p==='mm_construit'){ const s=resteS(); if(s!==g.tic&&s<=10&&s>0){ g.tic=s; SND.joue('tic'); if(s===10) toast(g,'⏳ Plus que 10 secondes !','#ff9fd8'); } }
  hudMM(g,e); }};
function hudMM(g,e){ const th=THEMES[e.theme]||THEMES[0], Z=MZ, s=resteS(), eq=e.reg.mode==='equipe', joue=e.ids.includes(moi);
 hud(g,'haut',`<span>${th[1]} ${esc(th[0])}</span>${S.p!=='mm_theme'?`<span>⏱ ${fmtT(s)}</span>`:''}${S.p==='mm_construit'&&joue?`<span>🧱 ${Z.mes}</span>`:''}${S.p==='mm_visite'?`<span>🏝️ ${e.vis+1}/${e.nI}</span>`:''}`);
 let bas='', c='';
 if(S.p==='mm_theme') c=`<div class="cb-theme"><small>Le thème est…</small><b>${th[1]} ${esc(th[0])}</b><small>${eq?'🤝 Tous ensemble sur la grande île !':'🏝️ Chacun sur son île !'}</small></div>`;
 else if(S.p==='mm_construit'&&joue) bas=`<div class="cb-pal">${PAL.map((p,i)=>`<button data-cb="c:${i}" class="${i===Z.coul&&g.outil==='pose'?'on':''}" style="background:${p}" aria-label="${NPAL[i]}"></button>`).join('')}<button data-cb="outil" class="cb-outil ${g.outil==='casse'?'on':''}" aria-label="Poser ou casser">${g.outil==='casse'?'⛏️':'🧱'}<small>${g.outil==='casse'?'Casser':'Poser'}</small></button></div>`;
 else if(S.p==='mm_visite'){ const k=e.vis, id=e.ids.find(i=>e.ile[i]===k), mienI=!eq&&id===moi, v=e.vo[k]||{}, mv=v[moi]??Z.mv[k], n=Object.keys(v).length, tot=votants(e).length;
  bas=`<div class="cb-vote"><b>${eq?'🤝 La construction de l’équipe':'🏝️ L’île de '+esc(nomC(id))}</b>${mienI?'<span>C’est ton île ! Croise les doigts 🤞</span>':!joue?'<span>👀 Tu regardes</span>':`<div class="cb-etoiles">${[1,2,3,4,5].map(i=>`<button data-cb="v:${i}" class="${mv>=i?'on':''}" aria-label="${i} étoile${i>1?'s':''}">★</button>`).join('')}</div>`}<small>${n}/${tot} vote${tot>1?'s':''}</small></div>`; }
 hud(g,'bas',bas); hud(g,'centre',c); }

/* ---------- Bilans ---------- */
{ const av=vueBilan; vueBilan=()=>{ const v=av(), e=S.e; if(S.jeu!==K1&&S.jeu!==K2||!e?.pts||!e.ids?.length) return v; const l=[...e.ids].sort((a,b)=>(e.pts[b]||0)-(e.pts[a]||0)), med=['🥇','🥈','🥉'];
 if(S.jeu===K1) return {...v,a:`<div class="carte"><h2>🙈 ${l[0]?esc(nomC(l[0]))+' gagne !':'Fin !'}</h2>${l.map((i,r)=>rang((med[r]||'')+' '+esc(nomC(i)),'+'+(+e.pts[i]||0))).join('')}</div>`};
 const fmt=x=>(Math.round((x||0)*10)/10).toString().replace('.',',');
 if(e.reg?.mode==='equipe') return {...v,a:`<div class="carte"><h2>🤝 L’équipe obtient ${fmt(e.moy?.[0])} ⭐</h2><p class="centre">${esc(THEMES[e.theme]?.[0]||'')}</p>${l.map(i=>rang(esc(nomC(i))+' · 🧱 '+(+e.cb?.[i]||0),'+'+(+e.pts[i]||0))).join('')}</div>`};
 const cl=[...e.ids].sort((a,b)=>(e.moy?.[e.ile[b]]||0)-(e.moy?.[e.ile[a]]||0));
 return {...v,a:`<div class="carte"><h2>🏝️ ${cl[0]?'L’île de '+esc(nomC(cl[0]))+' gagne !':'Fin !'}</h2><p class="centre">Thème : ${esc(THEMES[e.theme]?.[0]||'')}</p>${cl.map((i,r)=>rang((med[r]||'')+' '+esc(nomC(i)),fmt(e.moy?.[e.ile[i]])+' ⭐ · +'+(+e.pts[i]||0))).join('')}</div>`}; }; }

/* Pour les essais seulement */
JEUX[K1].vu=()=>({CZ,G,BR,CL}); JEUX[K2].vu=()=>({MZ,G,BB,editerMoi,rle});
const st=document.createElement('style'); st.textContent=`
.cb-hote{width:100%}.cb-reg h3{margin:14px 0 6px}.cb-ligne{display:flex;flex-wrap:wrap;gap:6px}.cb-ligne button{flex:1;min-width:84px}.cb-petit{font-size:.85rem;opacity:.8;line-height:1.5}.cb-reg .large{width:100%;margin-top:14px;font-size:1.15rem}
.cb3{position:relative;width:100%;height:min(72vh,680px);min-height:340px;border-radius:18px;overflow:hidden;background:#8fd6ff;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;box-shadow:0 6px 24px #0006}
.cb3.plein{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-height:none;border-radius:0;z-index:9000}body.cb3-plein-b{overflow:hidden}
.cb3-c{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;touch-action:none}
.cb3-ov{position:absolute;inset:0;pointer-events:none;color:#fff;font-family:system-ui,sans-serif}.cb3-ov button{pointer-events:auto;color:#fff}
.cb3-haut{position:absolute;top:8px;left:8px;right:92px;display:flex;flex-wrap:wrap;gap:5px}.cb3-haut span{background:#1b1640d0;padding:5px 11px;border-radius:99px;font-weight:750;font-size:.88rem;box-shadow:0 2px 0 #0005;white-space:nowrap}
.cb3-coin{position:absolute;top:8px;right:8px;display:flex;gap:5px}.cb3-coin button{width:38px;height:38px;padding:0;border-radius:12px;background:#1b1640d0;font-size:1.05rem}
.cb3-msg{position:absolute;top:52px;left:0;right:0;display:grid;justify-items:center;gap:6px}.cb3-msg div{background:#1b1640e8;padding:8px 16px;border-radius:14px;font-weight:800;font-size:1rem;animation:cbPop .35s cubic-bezier(.2,1.6,.4,1);text-shadow:0 2px 0 #0007;max-width:88%;text-align:center;box-shadow:0 3px 0 #0005}
.cb3-centre{position:absolute;inset:0;display:grid;place-items:center;padding:14px}.cb3-centre:empty{display:none}
.cb3-bas{position:absolute;left:8px;right:8px;bottom:8px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:flex-end}
.cb3-noir{position:absolute;inset:0;background:radial-gradient(#251a5c,#05030f 72%);display:grid;place-items:center;text-align:center;padding:20px}.cb3-noir[hidden]{display:none}.cb3-noir h2{margin:.2em 0}
.cb-grand{font-size:3.4rem;font-weight:900;line-height:1.1;animation:cbPop .4s}
.cb3-joy{position:absolute;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;border:3px solid #fff9;background:#ffffff26}.cb3-joy[hidden]{display:none}.cb3-joy i{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px;border-radius:50%;background:#fffd;box-shadow:0 3px 8px #0006}
.cb-dg{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;max-width:540px;flex:1;background:#1b1640d8;padding:6px;border-radius:16px}.cb-dg b{grid-column:1/-1;text-align:center;font-size:.9rem}
.cb-dg button{padding:4px 2px;font-size:1.45rem;line-height:1.1;background:#ffffff1c;border-radius:11px;display:grid;justify-items:center}.cb-dg small{font-size:.6rem;font-weight:750}.cb-dg button.on{background:#ffd166;color:#241d4a;transform:scale(1.06)}
.cb-rond{width:52px;height:52px;padding:0!important;border-radius:50%!important;background:#1b1640d8!important;font-size:1.5rem}
.cb-gros{font-size:1.35rem!important;padding:15px 28px!important;border-radius:99px!important;background:#ff5d78!important;box-shadow:0 5px 0 #a8324a;font-weight:900}.cb-gros:active{transform:translateY(3px);box-shadow:0 2px 0 #a8324a}
.cb-astuce{background:#1b1640d8;padding:8px 14px;border-radius:14px;font-weight:700;font-size:.92rem;align-self:center}
.cb-carte{background:#1b1640ee;border-radius:18px;padding:14px 18px;min-width:min(340px,86%);max-width:440px;box-shadow:0 8px 30px #0008;animation:cbPop .45s cubic-bezier(.2,1.5,.4,1)}.cb-carte h3{margin:0 0 6px;text-align:center}.cb-carte p{text-align:center;margin:4px 0 8px}.cb-carte .rang{border-color:#ffffff22}
.cb-pal{display:flex;gap:4px;background:#1b1640d8;padding:6px;border-radius:16px;flex-wrap:wrap;justify-content:center;align-items:center}.cb-pal button{width:32px;height:32px;padding:0;border-radius:9px;border:3px solid #0003;box-shadow:inset 0 -4px 0 #0003;transition:transform .12s}
.cb-pal button.on{border-color:#fff;transform:translateY(-5px) scale(1.12);box-shadow:0 5px 10px #0007,inset 0 -4px 0 #0003}.cb-outil{width:auto!important;height:40px!important;padding:0 10px!important;background:#ffffff22!important;display:flex;gap:4px;align-items:center;font-size:1.1rem}.cb-outil.on{background:#ff4757!important}.cb-outil small{font-size:.75rem;font-weight:800}
.cb-theme{background:#1b1640ee;border-radius:22px;padding:18px 26px;text-align:center;display:grid;gap:6px;animation:cbPop .6s cubic-bezier(.2,1.6,.4,1);box-shadow:0 10px 40px #0009}.cb-theme b{font-size:clamp(1.5rem,5vw,2.3rem);color:#ffd166}
.cb-vote{background:#1b1640e0;border-radius:16px;padding:8px 14px;display:grid;justify-items:center;gap:4px;text-align:center}.cb-vote small{opacity:.75}
.cb-etoiles{display:flex;gap:4px}.cb-etoiles button{font-size:2rem;padding:2px 6px;background:none;color:#ffffff55;line-height:1;transition:transform .12s}.cb-etoiles button.on{color:#ffd166;text-shadow:0 0 12px #ffb300}.cb-etoiles button:hover{transform:scale(1.2)}
@keyframes cbPop{from{transform:scale(.4);opacity:0}}
@media(max-width:520px){.cb-dg{grid-template-columns:repeat(4,1fr)}.cb-dg button{font-size:1.25rem}.cb-pal button{width:28px;height:28px}.cb3-haut span{font-size:.78rem;padding:4px 8px}}
@media(prefers-reduced-motion:reduce){.cb3-msg div,.cb-carte,.cb-theme,.cb-grand{animation:none}}`; document.head.append(st);
})();
