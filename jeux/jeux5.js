'use strict';
/* Bagarre et Dino : même moteur temps réel que jeux4.js, avec des boutons à eux (data-cmd). */
const PIEGES_TOUCHES=['sol','air','trou','piece','bouclier','brouillard','rafale','turbo'];
let ordre=null; // dernier coup demandé : {c, t}
function commander(c){ if(!enAuto()) return; if(c==='h'||c==='b') touches[c]=1; else if(S.jeu==='dino') JEUX.dino.poser(c); else ordre={c,t:performance.now()}; }
document.addEventListener('pointerdown',e=>{ const b=e.target.closest?.('[data-cmd]'); if(!b) return; e.preventDefault(); b.doigt=e.pointerId; commander(b.dataset.cmd); });
for(const t of ['pointerup','pointercancel']) document.addEventListener(t,e=>{ for(const b of document.querySelectorAll('[data-cmd=h],[data-cmd=b]')) if(b.doigt===e.pointerId){ b.doigt=null; touches[b.dataset.cmd]=0; } });
const CODES={combat:{Space:'poing',KeyJ:'poing',KeyE:'pied',KeyK:'pied',KeyR:'super',KeyL:'super'},dino:Object.fromEntries(PIEGES_TOUCHES.flatMap((c,k)=>[['Digit'+(k+1),c],['Numpad'+(k+1),c]]))};
document.addEventListener('keydown',e=>{ const c=CODES[S?.jeu]?.[e.code]; if(!c||e.repeat||!enAuto()||e.ctrlKey||e.altKey||e.metaKey||/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; e.preventDefault(); if(S.jeu==='dino'&&JEUX.dino.coureur(S.e)===moi) return; commander(c); });

/* ---------- Bagarre ---------- f : 1 poing, 2 garde, 3 pied, 4 super */
const COUPS={1:{d:240,a:60,b:150,r:92,k:[230,-60,8],cd:290},3:{d:430,a:130,b:250,r:124,k:[480,-190,14],cd:640},4:{d:540,a:150,b:350,r:160,k:[800,-480,30],cd:900}}, NOMS={poing:1,pied:3,super:4};
const DECORS=[['#1b1440','#7b3fa0','#2a2350'],['#0e3b52','#f0a35c','#23465a'],['#3b1020','#e5533d','#4a1f2a']];
function bagarreur(x,o,t){ const s=o.a<0?-1:1, av=t-o.tf, c=COUPS[o.f], p=c&&av<c.d?Math.sin(Math.min(1,av/c.d)*Math.PI):0, marche=Math.abs(o.vx)>30&&o.y>599&&!p?Math.sin(t/65)*22:0, resp=Math.sin(t/260)*2, garde=o.f===2;
  x.save(); x.fillStyle='#0004'; x.beginPath(); x.ellipse(o.x,606,42,9,0,0,7); x.fill(); x.translate(o.x,o.y-(o.f===4?p*26:0)); if(o.mort) x.rotate(-s*Math.min(1.5,(t-o.tm)/260)); else if(o.gl>t) x.rotate(-s*.16); x.scale(s,1); x.lineCap=x.lineJoin='round';
  const trait=(w,co,...l)=>{ x.strokeStyle=co; x.lineWidth=w; x.beginPath(); l.forEach(q=>x.lineTo(...q)); x.stroke(); }, peau='#f2c199', fonce='#26203f';
  trait(17,fonce,[-4,-52],[-14-marche*.5,-27],[-18-marche,-4]); o.f===3&&p>.1?trait(17,fonce,[4,-52],[34*p+8,-58-14*p],[20+82*p,-60-26*p]):trait(17,fonce,[4,-52],[14+marche*.5,-28],[16+marche,-4]);
  trait(34,o.coul,[0,-62],[3+p*7,-98+resp]); trait(9,'#fff',[-12,-56],[12,-56]);
  const ep=[6+p*8,-104+resp]; let av1=[30,-92], av2=[20,-84]; if(garde){ av1=[30,-116]; av2=[25,-100]; } if(o.f===1&&p>.05) av1=[30+62*p,-104]; if(o.f===4) av1=[26+52*p,-92-66*p];
  trait(13,peau,[ep[0]-10,ep[1]],[8,-86],av2); x.fillStyle=o.coul; forme(x,[...av2,11]); x.fillStyle=peau; forme(x,[8+p*8,-132+resp,20]); x.fillStyle=o.coul; x.fillRect(-12+p*8,-144+resp,40,9); x.fillRect(-28+p*8,-143+resp,18,6); x.fillStyle='#1b1626'; forme(x,[17+p*8,-130+resp,3]);
  trait(13,peau,ep,[(ep[0]+av1[0])/2,(ep[1]+av1[1])/2+6*(1-p)],av1); x.fillStyle=o.coul; forme(x,[...av1,13]); if(o.f===4&&p>.1){ x.globalAlpha=.6*p; x.fillStyle='#ffd166'; forme(x,[...av1,34]); x.globalAlpha=1; } x.restore(); }

/* ---------- Dino ---------- la position x du coureur est la distance parcourue ; 50 = 1 mètre */
/* Pièges et bonus : 0 au sol, 1 en l'air, 2 trou, 3 pièce, 4 bouclier, 5 brouillard */
const PIEGES=PIEGES_TOUCHES, RECHARGE={6:5000,7:8000};
const VITESSES=[['🐢','Tranquille',.9],['🏃','Normal',1.2],['🚀','Rapide',1.55],['💀','Infernal',2]];
/* Un monde : n nom, c couleurs [ciel haut, ciel bas, relief, sol, bord], r relief, s piège au sol, a piège en l'air, d décor, m météo, g gravité, v vitesse */
const MONDES=[
 {n:'Désert',c:['#bfe6f5','#fdebc8','#e0b070','#d9a066','#8a5a34'],r:'dunes',s:'🌵',a:'🦅',d:'🐫🌴'},
 {n:'Jungle',c:['#8fd3a8','#e4f7c5','#3f8f58','#6b4a2b','#3c8a3f'],r:'collines',s:'🪨',a:'🦜',d:'🌴🌿'},
 {n:'Banquise',c:['#7fb8e8','#e8f6ff','#c9e4f5','#eef8ff','#9cc9e6'],r:'pics',s:'⛄',a:'🦉',d:'🐧🌲',m:'neige'},
 {n:'Volcan',c:['#2a0f14','#c4411f','#4a1c1c','#3a2222','#ff7a1a'],r:'pics',s:'🔥',a:'🐉',d:'🌋💀',m:'braises',v:1.08},
 {n:'Espace',c:['#05061c','#241a55','#4d4a86','#6f6b93','#a8a3cf'],r:'crateres',s:'👾',a:'🛸',d:'🪐🚀',m:'etoiles',g:.66},
 {n:'Fond marin',c:['#04566e','#0a8fa8','#0b6b7c','#d8c48a','#b49b5c'],r:'vagues',s:'🪸',a:'🦈',d:'🐠🐙',m:'bulles',g:.62,v:.92},
 {n:'Ville la nuit',c:['#141033','#5a3f86','#2a2350','#33333f','#ffd166'],r:'ville',s:'🚧',a:'🚁',d:'🚕🚦'},
 {n:'Bonbons',c:['#ffc2e0','#fff1c9','#ff9cc8','#c98be0','#ffffff'],r:'collines',s:'🍭',a:'🍩',d:'🧁🍬'},
 {n:'Cimetière',c:['#0f1426','#3b3a5c','#22263f','#3a3f38','#6b7d58'],r:'collines',s:'🪦',a:'🦇',d:'🎃🕯️',m:'brume'},
 {n:'Pôle Nord de Noël',c:['#0c2347','#3f6ea8','#e6f2fb','#f7fbff','#c9dced'],r:'pics',s:'🎁',a:'🔔',d:'🎄🦌',m:'neige'},
 {n:'Ferme',c:['#a8dcf5','#fff6d6','#8fc46a','#a97545','#5f9a3c'],r:'collines',s:'🐔',a:'🐝',d:'🚜🌻'},
 {n:'Plage',c:['#69c8ee','#fff0c4','#3aa7c9','#f0d59a','#d8b56b'],r:'vagues',s:'🦀',a:'🏐',d:'🏖️⛵'},
 {n:'Château hanté',c:['#1b1030','#6a2f6b','#2b1a44','#46405a','#8c84a8'],r:'ville',s:'🕸️',a:'👻',d:'🏰🕯️',m:'brume'},
 {n:'Lune',c:['#020208','#15152c','#8b8b9c','#b9b9c6','#e6e6ee'],r:'crateres',s:'🪨',a:'☄️',d:'🌍🛰️',m:'etoiles',g:.5},
 {n:'Mars',c:['#e0a077','#f6d3a8','#a8502f','#b85c38','#7d3a22'],r:'dunes',s:'🤖',a:'🛰️',d:'👽🪐',g:.74},
 {n:'Japon fleuri',c:['#ffd9e8','#fff7f0','#d98bab','#7da06a','#4f7a45'],r:'pics',s:'🎎',a:'🏮',d:'🌸⛩️',m:'petales'},
 {n:'École',c:['#cfe8ff','#ffffff','#e6b36a','#c99055','#8a5a34'],r:'ville',s:'🎒',a:'✈️',d:'📚🏫'},
 {n:'Cuisine',c:['#fff3d9','#ffe0b0','#f2a65a','#e8e4da','#c0b8a4'],r:'collines',s:'🔪',a:'🍳',d:'🍕🧀'},
 {n:'Stade',c:['#6cc5ff','#d9f2ff','#7d8bb0','#3f9d5a','#ffffff'],r:'ville',s:'⚽',a:'🏈',d:'🏟️📣'},
 {n:'Fête foraine',c:['#2b1a5c','#e0608a','#5b3a8e','#7a4a6b','#ffd166'],r:'ville',s:'🤡',a:'🎈',d:'🎡🎪',m:'confettis'},
 {n:'Néons 2500',c:['#0a0424','#5b1a8c','#1c0f4a','#15102e','#29d3e0'],r:'ville',s:'🔋',a:'📡',d:'🌆🤖',v:1.15},
 {n:'Égouts',c:['#101a14','#2f4a35','#1c2c22','#4a5247','#7fae3c'],r:'vagues',s:'🗑️',a:'🪰',d:'🐀🧪',m:'bulles'},
 {n:'Orage',c:['#1b2233','#55607a','#2d3a4c','#4a5a48','#75876b'],r:'pics',s:'🪵',a:'⚡',d:'🌳🌩️',m:'pluie'},
 {n:'Nuages',c:['#8ccbff','#ffffff','#dcefff','#ffffff','#cfe2f5'],r:'collines',s:'🪁',a:'🪽',d:'🌈☁️',g:.7},
 {n:'Mine d\'or',c:['#1d140c','#4a331c','#33230f','#5c4226','#ffc83d'],r:'pics',s:'🧨',a:'🦇',d:'⛏️💎'},
 {n:'Temple perdu',c:['#f3c06b','#fde9b8','#a87c3d','#b08a50','#6e5228'],r:'pyramides',s:'🗿',a:'🪃',d:'🏺🐍'}];
/* Persos : 0 est le dino dessiné ; les véhicules et objets volants n'ont pas de jambes */
const FAMILLES=[['Animaux','🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐤 🦆 🦉 🐺 🐗 🐴 🦄 🐢 🐍 🦎 🦖 🦕 🐙 🦀 🐘 🦛 🦏 🐪 🦒 🦘 🐑 🐐 🦌 🐩 🐈 🐓 🦃 🦚 🦩 🐇 🦝 🦨 🦦 🦥 🐿️ 🦔'],
 ['Persos','🤖 👽 👻 💩 🤡 👾 🎃 💀 👹 👺 🥷 🧙 🧛 🧟 🧜 🧚 🦸 🦹 👸 🤴 👮 👷 🤠 🎅 🤶 🧞 🧌 😎 🤪 🥶 🤓 😈 🥸 😺'],
 ['Miam','🍔 🍕 🌭 🍟 🌮 🍩 🍪 🍉 🍌 🍍 🍓 🥑 🍄 🥕 🌽 🧀 🥐 🍦 🎂 🍿 🧇 🍣'],
 ['Engins','🚗 🚕 🚓 🚑 🚒 🚜 🏎️ 🚌 🛴 🛵 🏍️ 🚲 🚀 🛸 🚂 🛹 🛒'],
 ['Objets','⚽ 🏀 🎸 🎁 💎 ⭐ 🧸 💡 🌵 ⛄ 🗿 👑 🧦 🧻']];
const SKINS=['🦖 maison',...FAMILLES.flatMap(f=>f[1].split(' '))], ROULE=new Set(FAMILLES[3][1].split(' ')), POLICE='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const monde=()=>MONDES[S.e.mo]||MONDES[0], vitDino=t=>Math.min(1100,Math.min(740,310+t*12)*(monde().v||1)*(VITESSES[S.e.vi]||VITESSES[1])[2]), gravite=()=>2600*(monde().g||1), enLAir=()=>1660/gravite();
function emo(x,c,a,b,t,sens=1){ x.save(); x.translate(a,b); x.scale(sens,1); x.font=t+'px '+POLICE; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#fff'; x.fillText(c,0,0); x.restore(); }
function dinosaure(x,y,bas,t,mort){ x.save(); x.translate(140,y); const c='#3ddc97', f='#1c8a5c', m=y<600||mort?0:Math.sin(t/45)*9; x.lineCap='round'; x.strokeStyle=f; x.lineWidth=11; x.beginPath(); x.moveTo(-9,-22); x.lineTo(-9+m,-5); x.moveTo(9,-22); x.lineTo(9-m,-5); x.stroke(); x.fillStyle=c;
  if(bas){ x.beginPath(); x.roundRect(-34,-36,60,24,12); x.fill(); x.beginPath(); x.roundRect(14,-42,38,22,8); x.fill(); x.fillStyle='#fff'; forme(x,[36,-35,5]); x.fillStyle='#111'; forme(x,[38,-35,2.5]); }
  else { x.beginPath(); x.moveTo(-46,-46); x.quadraticCurveTo(-26,-18,0,-16); x.lineTo(10,-50); x.quadraticCurveTo(-20,-52,-46,-46); x.fill(); x.beginPath(); x.roundRect(-20,-60,40,46,16); x.fill(); x.beginPath(); x.roundRect(-6,-84,46,32,10); x.fill(); x.fillStyle='#ffd166'; for(let k=0;k<3;k++){ x.beginPath(); x.moveTo(-10-k*9,-62+k*7); x.lineTo(-20-k*9,-70+k*8); x.lineTo(-19-k*9,-54+k*7); x.fill(); } x.fillStyle='#fff'; forme(x,[22,-73,6]); x.fillStyle='#111'; mort?x.fillRect(18,-74,9,3):forme(x,[24,-73,3]); x.strokeStyle=f; x.lineWidth=5; x.beginPath(); x.moveTo(16,-42); x.lineTo(27,-38); x.stroke(); } x.restore(); }

function coureurDessin(x,y,bas,t,mort,sk){ if(!sk){ dinosaure(x,y,bas,t,mort); return; } const c=SKINS[sk]||SKINS[1], roule=ROULE.has(c), sol=y>=600, m=!sol||mort?0:Math.sin(t/45)*10, h=roule?30:42; x.save(); x.translate(140,y);
  if(!roule){ x.strokeStyle='#26203f'; x.lineCap='round'; x.lineWidth=8; const l=bas?8:18; x.beginPath(); x.moveTo(-9,-l); x.lineTo(-9+m,-4); x.lineTo(-3+m,-4); x.moveTo(9,-l); x.lineTo(9-m,-4); x.lineTo(15-m,-4); x.stroke(); }
  x.translate(0,bas?-24:-h-(sol?Math.abs(Math.sin(t/90))*4:0)); x.rotate(mort?-1.4:sol?0:-.15); x.scale(1,bas?.6:1); emo(x,c,0,0,roule?62:58,-1); x.restore(); }

/* Relief et météo, dessinés à partir de la distance D */
function relief(x,M,D){ const b=602, c=M.c[2], par=D*.22; x.fillStyle=c; const boucle=(l,f)=>{ const n=Math.floor(par/l); for(let k=-1;k<800/l+2;k++){ const q=((n+k)*7919%97+97)%97; x.beginPath(); f((n+k)*l-par,q/97,l); x.fill(); } };
  if(M.r==='ville') boucle(74,(a,q,l)=>{ x.fillStyle=c; x.fillRect(a,b-110-q*230,l-5,120+q*230); x.fillStyle=M.c[4]+'77'; for(let i=0;i<4+q*7;i++) for(let j=0;j<3;j++) if((i*5+j*3+Math.floor(q*50))%3) x.fillRect(a+9+j*20,b-98-q*230+i*30,9,13); x.fillStyle=c; });
  else if(M.r==='pics') boucle(230,(a,q,l)=>{ const h=170+q*190; x.moveTo(a-50,b); x.lineTo(a+l/2,b-h); x.lineTo(a+l+50,b); });
  else if(M.r==='pyramides') boucle(330,(a,q)=>{ const h=150+q*130; x.moveTo(a,b); for(let k=0;k<6;k++){ x.lineTo(a+k*24,b-k*h/6); x.lineTo(a+k*24,b-(k+1)*h/6); } for(let k=5;k>=0;k--){ x.lineTo(a+290-k*24,b-(k+1)*h/6); x.lineTo(a+290-k*24,b-k*h/6); } });
  else if(M.r==='vagues') boucle(120,(a,q,l)=>{ x.moveTo(a,b); x.lineTo(a,b-110); x.quadraticCurveTo(a+l/2,b-190-q*40,a+l+1,b-110); x.lineTo(a+l+1,b); });
  else if(M.r==='crateres'){ x.fillRect(0,b-70,800,70); boucle(190,(a,q,l)=>x.ellipse(a+l/2,b-70,75,14+q*34,0,0,7)); }
  else boucle(300,(a,q,l)=>{ const h=M.r==='dunes'?150:200; x.moveTo(a-30,b); x.quadraticCurveTo(a+l/2,b-h-q*170,a+l+30,b); }); }
function meteo(x,M,D,t){ if(!M.m) return; const m=M.m, n=m==='pluie'?60:34; for(let k=0;k<n;k++){ const r=k*7919%800, v=k%5+3; let a=((r-D*(m==='etoiles'?.02:.3)-t*.01*v)%820+820)%820-10, b;
   if(m==='etoiles'){ x.fillStyle='#fff'; x.globalAlpha=.4+.5*Math.abs(Math.sin(t/600+k)); x.fillRect(a,k*131%520,3,3); }
   else if(m==='bulles'||m==='braises'){ b=600-(t*.03*v+k*97)%620; x.globalAlpha=.6; x.fillStyle=m==='bulles'?'#dff7ff':'#ffb02e'; forme(x,[a+Math.sin(t/400+k)*9,b,m==='bulles'?v:v/2+1]); }
   else if(m==='brume'){ if(k<9){ x.globalAlpha=.09; x.fillStyle='#fff'; x.beginPath(); x.ellipse(a,540-k*22,190,26,0,0,7); x.fill(); } }
   else { b=(t*(m==='pluie'?.9:.035)*v+k*97)%620-10; x.globalAlpha=m==='pluie'?.5:.9; x.fillStyle=m==='confettis'?AUTOS[k%8]:m==='petales'?'#ff9cc8':m==='pluie'?'#cfe6ff':'#fff'; m==='pluie'?x.fillRect(a,b,2,18):x.fillRect(a+Math.sin(t/500+k)*12,b,v+2,v+1); } } x.globalAlpha=1; }
const apercus={};
function apercuMonde(k){ if(apercus[k]) return apercus[k]; const c=document.createElement('canvas'); c.width=200; c.height=120; const x=c.getContext('2d'), M=MONDES[k]; x.scale(.34,.34); x.translate(0,-300); fondMonde(x,M,300,900); emo(x,M.s,300,570,70); emo(x,M.a,440,470,70); return apercus[k]=c.toDataURL('image/jpeg',.8); }
function fondMonde(x,M,D,t){ const g=x.createLinearGradient(0,0,0,600); g.addColorStop(0,M.c[0]); g.addColorStop(1,M.c[1]); x.fillStyle=g; x.fillRect(0,0,800,800); if(!M.m||M.m==='petales'){ x.fillStyle='#fff6'; for(let k=0;k<4;k++){ const a=((k*260-D*.1)%1040+1040)%1040-120; forme(x,[a,170+k%2*70,24]); forme(x,[a+28,160+k%2*70,32]); forme(x,[a+60,172+k%2*70,22]); } }
  relief(x,M,D); const d=[...new Intl.Segmenter().segment(M.d)].map(q=>q.segment), pas=D*.45, n=Math.floor(pas/310); x.globalAlpha=.32; for(let k=-1;k<4;k++){ const q=((n+k)%d.length+d.length)%d.length; emo(x,d[q],(n+k)*310-pas+90,556,84); } x.globalAlpha=1;
  x.fillStyle=M.c[3]; x.fillRect(0,600,800,200); x.fillStyle=M.c[4]; x.fillRect(0,600,800,10); x.globalAlpha=.35; for(let k=0;k<14;k++){ const a=((k*67-D)%938+938)%938-60; x.fillRect(a,632+k*37%140,28,5); } x.globalAlpha=1; meteo(x,M,D,t); }

TEMPS_REEL.add('dino');
TR.dino={ depart:()=>({x:0,y:600,l:0}), monde(w){ w.pieges=[]; w.derP=0; w.derG=1; w.tx=1e9; w.tf=0; w.recu={}; w.rech={}; w.derB=0; w.pose=0; w.dons=0; w.brou=0; w.derBrou=-1e9; w.bou=0; w.inv=0; ordre=null; },
 pas(m,dt,t){ if(JEUX.dino.coureur(S.e)!==moi) return; if(m.x>W.tx){ W.tx=1e9; W.tf=t+4000; } const v=vitDino(W.t)*(W.tf>t?1.3:1), bas=!!touches.b; m.vx=v; m.x+=v*dt; if(m.y>=600&&(touches.h||touches.t)&&!bas){ m.vy=-830; m.y=599; } m.vy+=gravite()*(bas?2.2:1)*dt; m.y+=m.vy*dt;
  const dansTrou=W.pieges.some(p=>p[1]===2&&Math.abs(p[0]-m.x)<52); if(m.y>=600&&!dansTrou||W.inv>t&&m.y>600){ m.y=600; m.vy=0; }
  if(m.x+720-W.derP>v*1.35&&W.t>.6) JEUX.dino.accepter(hasard(3));
  const haut=m.y-(bas?38:76); let perdu=m.y>625; W.pieges=W.pieges.filter(p=>{ const d=Math.abs(p[0]-m.x), g=p[1]; if(p[0]<m.x-300) return false; if(g===3&&d<42&&haut<530&&m.y>440){ m.l++; eclats(140,m.y-50,10,'#ffd166'); return false; } if(g===4&&d<42&&haut<530&&m.y>440){ W.bou=1; eclats(140,m.y-50,16,'#6cc5ff'); return false; } if(W.inv<t&&(g===0&&d<31&&m.y>552||g===1&&d<38&&m.y>512&&haut<546)) perdu=true; return true; });
  if(perdu&&W.bou){ W.bou=0; W.inv=t+1100; perdu=false; W.sec=8; eclats(140,m.y-40,30,'#6cc5ff'); if(m.y>600){ m.y=599; m.vy=-760; } }
  m.f=(bas?1:0)+(W.bou?2:0)+(W.brou>t?4:0)+(W.inv>t?8:0)+(W.tf>t?16:0); if(perdu){ m.mort=3; m.tm=t; eclats(140,Math.min(m.y,640)-40,30,'#ffd166'); envoiTR(); agir({ko:1,d:Math.round(m.x+m.l*500)}); } },
 texte(e){ return nomBrut(JEUX.dino.coureur(e))+' : '+Math.round((e.di.at(-1)||0)/50)+' m'; },
 dessin(x,t,dt,e){ const o=W.j[JEUX.dino.coureur(e)], M=monde(); if(!o) return; const D=o.x, vt=o.f&1, moiC=o===W.moi; fondMonde(x,M,D,t);
  for(const [px,g] of W.pieges){ const a=140+px-D, fl=Math.sin(t/130+px)*7; if(g===2){ x.fillStyle='#0c0a20'; x.fillRect(a-62,600,124,200); x.fillStyle=M.c[4]; x.fillRect(a-66,600,5,46); x.fillRect(a+61,600,5,46); } else if(g===0) emo(x,M.s,a,571,66); else if(g===1) emo(x,M.a,a,526+fl*.5,60); else { x.fillStyle=g===3?'#ffd16666':'#6cc5ff66'; forme(x,[a,496+fl,33]); emo(x,g===3?'🪙':'🛡️',a,497+fl,44); } }
  if(!(o.f&8)||o.mort||Math.floor(t/90)%2) coureurDessin(x,Math.min(o.y,760),vt&&!o.mort,t,o.mort,e.sk); if(o.f&2&&!o.mort){ x.strokeStyle='#6cc5ff'; x.lineWidth=5; x.beginPath(); x.arc(140,o.y-40,56,0,7); x.stroke(); }
  if(o.f&16&&!o.mort){ x.fillStyle='#ffffffaa'; for(let k=0;k<12;k++) x.fillRect(800-((t*2.2+k*173)%1000),120+k*41,130,4); }
  if(o.f&4&&!o.mort){ const g=x.createLinearGradient(230,0,430,0); g.addColorStop(0,'#dfe3ee00'); g.addColorStop(1,moiC?'#dfe3eefa':'#dfe3ee88'); x.fillStyle=g; x.fillRect(230,0,570,800); }
  x.font='800 44px system-ui'; x.textAlign='right'; x.textBaseline='alphabetic'; x.lineWidth=8; x.lineJoin='round'; x.strokeStyle='#0c0a20'; const s=Math.round((D+o.l*500)/50)+' m'; x.strokeText(s,775,60); x.fillStyle='#fff'; x.fillText(s,775,60); if(o.l){ x.font='800 30px system-ui'; const q='pièces : '+Math.round(o.l); x.strokeText(q,775,102); x.fillStyle='#ffd166'; x.fillText(q,775,102); }
  const att=t-W.pose<280; for(const b of document.querySelectorAll('.pieger')){ const non=att||b.dataset.cmd==='brouillard'&&W.dons<2||t<(W.rech[PIEGES.indexOf(b.dataset.cmd)]||0); b.style.opacity=non?.45:1; } }};
const nomBrut=i=>S.j[i]?.n||'?';

{ const {voitures,...reste}=JEUX; for(const k in JEUX) delete JEUX[k];
Object.assign(JEUX,{voitures,
 dino:{ico:'🦖',nom:'Cours, dino !',txt:'26 mondes, 140 persos : un court, l\'autre pose les pièges',
  coureur:e=>e.q[e.i%e.q.length], maitre:e=>{ const n=e.q.length; for(let k=1;k<n;k++){ const i=e.q[(e.i+k)%n]; if(enVie(i)) return i; } return e.q[(e.i+1)%n]; },
  init(e){ e.q=melange(actifs()); e.i=0; e.vi=2; e.gr=1+hasard(1e6); e.di=[]; e.b={}; this.manche(e); }, manche(e){ e.m={}; e.sk=-1; e.mo=-1; phase('choix',40000); },
  pret(e){ if(e.sk<0) e.sk=hasard(SKINS.length); if(e.mo<0) e.mo=hasard(MONDES.length); phase('pret',2600); },
  noter(e,d){ const p=this.coureur(e); d=Math.max(0,Math.min(90000,+d||0)); e.di.push(d); e.b[p]=Math.max(e.b[p]||0,d); gagner(p,d/250); phase('res',3400); },
  action(e,p,a){ if(S.p==='choix'){ if(p===this.maitre(e)&&VITESSES[a.v]) e.vi=a.v; if(p===this.coureur(e)&&Number.isInteger(a.s)&&a.s>=-2&&a.s<SKINS.length&&a.s!==-1) e.sk=a.s<0?hasard(SKINS.length):a.s; if(p===this.maitre(e)&&Number.isInteger(a.w)&&a.w>=-2&&a.w<MONDES.length&&a.w!==-1) e.mo=a.w<0?hasard(MONDES.length):a.w; if(e.sk>=0&&e.mo>=0) this.pret(e); } else if(S.p==='course'&&a.ko&&p===this.coureur(e)) this.noter(e,a.d); },
  fin(e){ if(S.p==='choix') this.pret(e); else if(S.p==='pret') phase('course',80000); else if(S.p==='course'){ const o=W?.j[this.coureur(e)]; this.noter(e,o?o.x+o.l*500:0); } else { const n=e.q.length*(e.q.length<4?2:1); do e.i++; while(e.i<n&&!enVie(this.coureur(e))); if(e.i>=n||e.q.filter(enVie).length<2){ const h=Math.max(...Object.values(e.b)); for(const i in e.b) if(e.b[i]===h) gagner(i,60); return terminer(); } this.manche(e); } },
  poser(c){ const g=PIEGES.indexOf(c), t=performance.now(), p=this.coureur(S.e); if(g<0||S.p!=='course'||!W?.pas||p===moi||!S.e.q.includes(moi)||t-W.pose<280||g===5&&W.dons<2||t<(W.rech[g]||0)) return; W.pose=t; if(RECHARGE[g]) W.rech[g]=t+RECHARGE[g]; if(g===5) W.dons=0; else if(g===3||g===4) W.dons++; envoyer({ty:'th',p:W.pas,a:p,k:[g]}); },
  /* Chez le coureur : tout arrive au bord de l'écran, et deux pièges restent assez loin pour pouvoir sauter puis retomber */
  accepter(g){ const m=W.moi, t=performance.now(), v=vitDino(W.t)*(W.tf>t||W.tx<1e9?1.3:1); if(!PIEGES[g]) return; if(RECHARGE[g]){ if(t-(W.recu[g]||-1e9)<RECHARGE[g]-600) return; W.recu[g]=t; if(g===7) W.tx=Math.max(m.x,W.derP+60); else for(let k=0;k<3;k++) this.accepter(hasard(3)); return; } if(g===5){ if(t-W.derBrou>7000){ W.derBrou=t; W.brou=t+3000; } return; } const bon=g>2, x=bon?Math.max(m.x+720,W.derP+v*.5,W.derB+v*.6):Math.max(m.x+720,W.derP+v*this.ecart(W.derG,g),W.derB+v*.3); if(x>m.x+720+v*2.4||W.pieges.length>13) return; if(bon) W.derB=x; else { W.derP=x; W.derG=g; } W.pieges.push([Math.round(x),g]); envoiTR(); },
  /* Temps minimum entre deux pièges : juste de quoi retomber (ou se relever) */
  ecart(av,g){ const A=enLAir(); return av===1?(g===1?.2:.36):g===1?A*.8+.12:A+.16; },
  vue(e){ const c=this.coureur(e), tel=matchMedia('(pointer:coarse)').matches, joue=e.q.includes(moi);
   if(S.p==='choix'){ const mt=this.maitre(e); if(c===moi) return {a:`<h2 class="centre">🦖 Tu cours ! Choisis ton perso</h2>${e.sk>=0?`<p class="centre">C'est choisi ! ${nom(mt)} choisit le monde…</p>`:''}`,b:e.sk>=0?`<div class="gros centre">${SKINS[e.sk].split(' ')[0]}</div>`:`<button class="pri" style="width:100%;margin-bottom:10px" data-a='{"s":-2}'>🎲 Au hasard</button>${(()=>{ let n=0; return `<div class="skins"><button data-a='{"s":0}' class="mais">🦖 Le dino maison</button></div>`+FAMILLES.map(f=>`<p>${f[0]}</p><div class="skins">${f[1].split(' ').map(q=>`<button data-a='{"s":${++n}}' aria-label="Perso ${n}">${q}</button>`).join('')}</div>`).join(''); })()}`};
    if(mt===moi) return {a:`<h2 class="centre">😈 Tu poses les pièges ! Choisis le monde</h2>${e.mo>=0?`<p class="centre">C'est choisi ! ${nom(c)} choisit son perso…</p>`:''}`,b:e.mo>=0?`<div class="gros centre">${MONDES[e.mo].s}</div>`:`<p>Vitesse</p><div class="vit">${VITESSES.map((q,k)=>`<button data-a='{"v":${k}}' class="${k===e.vi?'pri':''}">${q[0]}<br>${q[1]}</button>`).join('')}</div><p>Monde</p><button class="pri" style="width:100%;margin-bottom:10px" data-a='{"w":-2}'>🎲 Au hasard</button><div class="pistes mondes">${MONDES.map((M,k)=>`<button data-a='{"w":${k}}'><img src="${apercuMonde(k)}" alt="" width="200" height="120">${esc(M.n)}</button>`).join('')}</div>`};
    return {a:`<h2 class="centre">${nom(c)} choisit son perso, ${nom(mt)} choisit le monde…</h2>`}; }
   if(!loc.tr){ loc.tr=1; requestAnimationFrame(boucleTR); } const M=monde();
   return {a:`<div class="centre"><b>${c===moi?'🏃 À toi de courir !':`😈 Piège ${nom(c)} !`} ${esc(M.n)}</b><p>${e.q.map(i=>`${nom(i)} <b>${Math.round((e.b[i]||0)/50)} m</b>`).join(' · ')}</p></div>`,v:'<canvas id="route" width="800" height="800" role="img" aria-label="La course"></canvas>',
    k:!joue?'<p class="centre">Tu joueras au prochain match !</p>':c===moi?`<div class="boutons"><button data-cmd="b">⬇️ Baisse</button><button data-cmd="h" class="pri">⬆️ Saute</button></div>${tel?'':'<p class="centre">↑ ou Espace pour sauter, ↓ pour te baisser</p>'}`:`<div class="boutons six">${[['sol',M.s,'Au sol'],['air',M.a,'En l\'air'],['trou','🕳️','Trou'],['piece','🪙','Pièce'],['bouclier','🛡️','Bouclier'],['brouillard','🌫️','Brouillard'],['rafale','💥','Rafale'],['turbo','⏩','Turbo']].map((q,k)=>`<button class="pieger ${k===3||k===4?'don':''}" data-cmd="${q[0]}">${q[1]}<br>${q[2]}</button>`).join('')}</div><p class="centre">${tel?'':'Clique, ou touches 1 à 8. '}2 bonus offerts = 1 brouillard</p>`}; }},
 combat:tempsReel('combat',{ico:'🥊',nom:'Bagarre',txt:'Poing, pied, garde et super coup !',vie:1,but:3,duree:70000,
  zone:tel=>`${tel?'<div class="volant"><div id="manette">🕹️ ← → bouge<br>↑ saute, ↓ garde</div>':'<div>'}<div class="boutons coups"><button data-cmd="poing">👊 Poing</button><button data-cmd="pied">🦵 Pied</button><button data-cmd="super" class="pri">⚡ Super</button></div></div>${tel?'':'<p class="centre">Flèches ou ZQSD (↓ = garde). <b>Espace</b> poing, <b>E</b> pied, <b>R</b> super</p>'}`,
  depart:(k,n)=>({x:n>2?120+k/(n-1)*560:k?580:220,y:600,a:k<n/2?1:-1,en:0}), monde(){ ordre=null; },
  pas(m,dt,t){ const [x,y]=dirige(), sol=m.y>=600, libre=m.gl<t, c=COUPS[m.f]; let pr=null; for(const i in W.j){ const o=W.j[i]; if(o!==m&&!o.mort&&(!pr||Math.abs(o.x-m.x)<Math.abs(pr.x-m.x))) pr=o; } if(pr&&!c) m.a=pr.x>m.x?1:-1;
   if(c&&t-m.tf>c.d){ m.f=0; m.tf=t; } const garde=y>.6&&sol&&!COUPS[m.f]&&libre; if(!COUPS[m.f]&&(m.f===2)!==garde){ m.f=garde?2:0; m.tf=t; envoiTR(); }
   if(ordre&&t-ordre.t>260) ordre=null; if(ordre&&!COUPS[m.f]&&t>m.hs&&libre){ const f=NOMS[ordre.c]; ordre=null; if(f&&(f!==4||m.en>=100)){ if(f===4) m.en=0; m.f=f; m.tf=t; m.hs=t+COUPS[f].cd; m.dj={}; m.vx+=m.a*(f===4?330:f===3?90:130); envoiTR(); } }
   if(libre){ const v=garde?0:Math.abs(x)>.3?Math.sign(x)*265:0; m.vx+=(v-m.vx)*Math.min(1,dt*(sol?13:4)); } else m.vx*=Math.exp(-2.6*dt); if(y<-.6&&sol&&libre&&!COUPS[m.f]) m.vy=-780; m.vy+=2200*dt; m.x+=m.vx*dt; if(m.x<45||m.x>755){ m.x=m.x<45?45:755; m.vx=0; } m.y+=m.vy*dt; if(m.y>=600){ m.y=600; m.vy=0; }
   for(const i in W.j){ const o=W.j[i]; if(o!==m&&!o.mort&&Math.abs(o.x-m.x)<46&&Math.abs(o.y-m.y)<90) { m.x=Math.max(45,Math.min(755,o.x-m.a*46)); if(m.vx*m.a>0&&!COUPS[m.f]) m.vx=0; } }
   const q=COUPS[m.f]; if(q&&t-m.tf>q.a&&t-m.tf<q.b) for(const i in W.j){ const o=W.j[i], d=(o.x-m.x)*m.a; if(o===m||o.mort||m.dj[i]||d<-15||d>q.r||Math.abs(o.y-m.y)>95) continue; m.dj[i]=1; if(m.f!==4) m.en=Math.min(100,m.en+(m.f===3?20:13)); envoyer({ty:'th',p:W.pas,a:i,k:[m.a*q.k[0],q.k[1],q.k[2]]}); } },
  recu(m,o,k,t,de){ if(m.mort||k.length!==3||!k.every(Number.isFinite)||t-(W.choc[de]||0)<180) return; W.choc[de]=t; const pare=m.f===2&&(o.x-m.x)*m.a>-15; if(pare){ eclats(m.x+m.a*34,m.y-105,10,'#cfe6ff'); const gl=m.gl; subirTR(m,[k[0]*.45,0,k[2]>20?10:1],t); m.gl=gl; } else { m.en=Math.min(100,m.en+k[2]); if(k[2]>=14&&COUPS[m.f]) m.f=0; subirTR(m,k,t); m.gl=t+(k[2]<10?190:380); eclats(m.x,m.y-105,k[2]>20?40:14,k[2]>20?'#ffd166':'#fff3b0'); } if(m.l<=0) finirTR(m,3); else envoiTR(); },
  dessin(x,t,dt,e){ const c=DECORS[(e.i+e.gr)%3], g=x.createLinearGradient(0,0,0,600); g.addColorStop(0,c[0]); g.addColorStop(1,c[1]); x.fillStyle=g; x.fillRect(0,0,800,800); const r=suiteAlea(e.gr+e.i+3,26,100); for(let k=0;k<13;k++){ const h=150+r[k]*2.4; x.fillStyle=c[2]; x.fillRect(k*64-10,600-h,60,h); x.fillStyle='#ffd16688'; for(let i=0;i<h/34-1;i++) for(let j=0;j<3;j++) if((r[k+13]+i*7+j*11)%3) x.fillRect(k*64+j*17,612-h+i*34,8,13); }
   x.fillStyle='#17132b'; x.fillRect(0,602,800,198); x.fillStyle='#3a3260'; x.fillRect(0,602,800,14); x.fillStyle='#ffd16655'; for(let k=0;k<8;k++) x.fillRect(k*110+20,690,60,8);
   for(const i of e.q){ const o=W.j[i]; bagarreur(x,o,t); if(!o.mort) etiquette(x,o,i,176,true); } const m=W.moi; if(m&&!m.mort){ x.fillStyle='#000a'; x.fillRect(20,764,264,22); x.fillStyle=m.en>=100?(t%300<150?'#fff':'#ffd166'):'#6cc5ff'; x.fillRect(23,767,258*m.en/100,16); x.font='800 17px system-ui'; x.textAlign='left'; x.fillStyle='#fff'; x.fillText(m.en>=100?'⚡ SUPER PRÊT !':'⚡',294,782); } }}),
 ...reste}); }
/* Le coureur reçoit les pièges posés par les autres */
TR.dino.recu=(m,o,k)=>{ if(JEUX.dino.coureur(S.e)===moi&&!m.mort) JEUX.dino.accepter(k[0]); };
