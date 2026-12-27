'use strict';
// Deuxième série de jeux. Même modèle que dans jeux.js : init, action, fin, vue.
const classer=(r,sens=1)=>Object.entries(r).filter(x=>x[1]!==null).sort((a,b)=>sens*(a[1]-b[1])).forEach(([p],i)=>gagner(p,place[Math.min(i,3)]));
const suiteAlea=(g,n,k)=>{ const t=[]; for(let i=0;i<n;i++){ g=(g*48271)%2147483647; t.push(Math.floor(g/2147483647*k)); } return t; };
function placerFlotte(){ const l=[]; const pris=new Set(); for(const n of [4,3,3,2]) for(;;){ const v=hasard(2), x=hasard(v?8:9-n), y=hasard(v?9-n:8), c=[...Array(n).keys()].map(k=>(y+(v?k:0))*8+x+(v?0:k)); if(c.every(q=>!pris.has(q))){ c.forEach(q=>pris.add(q)); l.push(c); break; } } return l; }
function couleurs(essai,mot){ const r=Array(5).fill(0), reste=[...mot]; for(let i=0;i<5;i++) if(essai[i]===mot[i]){ r[i]=2; reste[i]=''; } for(let i=0;i<5;i++) if(!r[i]){ const j=reste.indexOf(essai[i]); if(j>=0){ r[i]=1; reste[j]=''; } } return r; }
Object.assign(JEUX,{
 naval:{ico:'🚢',nom:'Bataille navale',txt:'Duel : coule les 4 bateaux',
  init(e){ e.d=melange(actifs()).sort((a,b)=>(S.duels[a]||0)-(S.duels[b]||0)).slice(0,2); for(const i of e.d) S.duels[i]=(S.duels[i]||0)+1; e.b=[placerFlotte(),placerFlotte()]; e.x=[[],[]]; e.ok={}; e.t=0; phase('place',30000); },
  tirer(e,c){ e.x[e.t].push(c); const f=e.b[1-e.t].flat(); if(f.every(q=>e.x[e.t].includes(q))){ e.g=e.t; gagner(e.d[e.t],150); gagner(e.d[1-e.t],e.x[1-e.t].filter(q=>e.b[e.t].flat().includes(q)).length*8); return phase('res',7000); } if(!f.includes(c)) e.t=1-e.t; phase('tour',30000); },
  action(e,p,a){ const k=e.d.indexOf(p); if(k<0) return; if(S.p==='place'){ if(a.c===-1&&!e.ok[p]) e.b[k]=placerFlotte(); if(a.c===-2){ e.ok[p]=1; if(e.d.every(i=>e.ok[i])) phase('tour',30000); } } else if(S.p==='tour'&&k===e.t&&Number.isInteger(a.c)&&a.c>=0&&a.c<64&&!e.x[k].includes(a.c)) this.tirer(e,a.c); },
  fin(e){ if(S.p==='place') phase('tour',30000); else if(S.p==='tour') this.tirer(e,melange(Array(64).keys()).find(c=>!e.x[e.t].includes(c))); else terminer(); },
  vue(e){ const k=e.d.indexOf(moi), pl=S.p==='place', montre=S.p==='res';
   const grille=(j,cible,petit)=>{ const f=e.b[j].flat(), t=e.x[1-j], voir=montre||j===k; return `<div class="mer ${petit?'petite':''}">${[...Array(64).keys()].map(c=>{ const h=t.includes(c), n=f.includes(c), coule=n&&e.b[j].find(b=>b.includes(c)).every(q=>t.includes(q)); return `<button ${cible?`data-a='{"c":${c}}'`:'disabled'} aria-label="Case ${'ABCDEFGH'[c%8]}${(c>>3)+1}" class="${h?(n?(coule?'coule':'touche'):'eau'):n&&voir?'bat':''}">${h?(n?'💥':'•'):''}</button>`; }).join('')}</div>`; };
   if(pl) return k<0?{a:`<h2 class="centre">${nom(e.d[0])} et ${nom(e.d[1])} placent leurs bateaux</h2>`}:{a:'<h2 class="centre">Tes bateaux</h2>',b:grille(k),c:e.ok[moi]?'<p class="centre">En attente de l\'autre…</p>':`<div class="choix"><button data-a='{"c":-1}'>🔀 Changer</button><button class="pri" data-a='{"c":-2}'>C'est bon</button></div>`};
   const mien=k===e.t; return {a:`<h2 class="centre">${montre?`🏆 ${nom(e.d[e.g])} gagne !`:mien?'À toi de tirer !':nom(e.d[e.t])+' vise…'}</h2>`,b:k<0?`<p class="centre">Mer de ${nom(e.d[0])}</p>`+grille(0,false,true):grille(1-k,mien&&!montre),c:k<0?`<p class="centre">Mer de ${nom(e.d[1])}</p>`+grille(1,false,true):'<p class="centre">Tes bateaux</p>'+grille(k,false,true)}; }},
 mot:{ico:'🟩',nom:'Mot secret',txt:'5 lettres, 6 essais, chacun sa grille',
  init(e){ e.q=tirerNeuf('MOTS5',MOTS5.length,2); e.i=0; this.tour(e); }, tour(e){ e.r={}; e.ok={}; phase('go',180000); },
  fini:(e,i)=>e.ok[i]||(e.r[i]||[]).length>=6,
  action(e,p,a){ if(S.p!=='go'||this.fini(e,p)) return; const x=norme5(a.x); if(!/^[a-z]{5}$/.test(x)) return; (e.r[p]??=[]).push(x); if(x===MOTS5[e.q[e.i]]){ gagner(p,110-10*e.r[p].length+(Object.keys(e.ok).length?0:30)); e.ok[p]=1; } if(actifs().every(i=>this.fini(e,i))) phase('res',5000); },
  fin(e){ if(S.p==='go') phase('res',5000); else if(++e.i<2) this.tour(e); else terminer(); },
  vue(e){ const m=MOTS5[e.q[e.i]], g=(i,l)=>`<div class="mots ${l?'':'mini'}">${[...Array(6).keys()].map(k=>{ const x=(e.r[i]||[])[k], c=x?couleurs(x,m):[]; return [...Array(5).keys()].map(j=>`<i class="k${x?c[j]:''}">${x&&l?x[j].toUpperCase():''}</i>`).join(''); }).join('')}</div>`;
   return {a:`<h2 class="centre">${S.p==='res'?'C\'était : '+m.toUpperCase():`Mot ${e.i+1} sur 2`}</h2>`,b:g(moi,true),c:S.p==='res'?'':this.fini(e,moi)?`<p class="centre">${e.ok[moi]?'✅ Trouvé !':'Plus d\'essai…'} On attend les autres.</p>`:saisie('Un mot de 5 lettres',5),d:`<p class="centre">🟩 bien placée · 🟨 mal placée. Sans accents.</p>`,e:`<div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center">${S.ordre.filter(i=>i!==moi).map(i=>`<div class="centre">${nom(i)}${g(i,false)}</div>`).join('')}</div>`}; }},
 combien:{ico:'🎯',nom:'Combien ?',txt:'Le plus proche du bon nombre gagne',
  init(e){ e.q=tirerNeuf('COMBIEN',COMBIEN.length,6); e.i=0; this.tour(e); }, tour(e){ e.r={}; phase('q',30000); },
  action(e,p,a){ const n=Number(String(a.x??'').replace(/[\s.,]/g,'')); if(S.p==='q'&&e.r[p]===undefined&&a.x&&n>=0&&n<1e12){ e.r[p]=n; if(tous(e.r)) this.res(e); } },
  res(e){ const b=COMBIEN[e.q[e.i]][1], d={}; for(const p in e.r){ d[p]=Math.abs(e.r[p]-b); if(!d[p]) gagner(p,50); } classer(d); phase('res',5500); },
  fin(e){ if(S.p==='q') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const q=COMBIEN[e.q[e.i]], f=n=>(+n).toLocaleString('fr'); return {t:`<p>${e.i+1} sur 6</p><h2>${esc(q[0])}</h2>`,b:S.p==='res'?`<div class="carte"><p>Réponse</p><div class="gros">${q[1]>1700&&q[1]<2100?q[1]:f(q[1])}</div>${Object.keys(e.r).sort((a,b)=>Math.abs(e.r[a]-q[1])-Math.abs(e.r[b]-q[1])).map(i=>rang(nom(i),q[1]>1700&&q[1]<2100?+e.r[i]:f(e.r[i]))).join('')}</div>`:e.r[moi]!==undefined?'<h2 class="centre">✅ Réponse envoyée</h2>':saisie('Ton nombre',13,'numeric')}; }},
 chrono:{ico:'⏱️',nom:'Chrono caché',txt:'Arrête-toi pile, sans voir le temps',
  init(e){ e.i=0; this.tour(e); }, tour(e){ e.r={}; e.c=4+hasard(6); phase('go',30000); },
  action(e,p,a){ if(S.p==='go'&&e.r[p]===undefined&&a.ms>0&&a.ms<30000){ e.r[p]=Math.round(a.ms); if(tous(e.r)) this.res(e); } },
  res(e){ const d={}; for(const p in e.r) d[p]=Math.abs(e.r[p]-e.c*1000); classer(d); phase('res',4500); },
  fin(e){ if(S.p==='go') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  local(){ if(loc.cp!==S.pas){ loc.cp=S.pas; loc.ct=performance.now(); } else if(!loc.cf&&performance.now()-loc.ct>300){ loc.cf=S.pas; agir({ms:performance.now()-loc.ct}); } },
  vue(e){ if(S.p==='res') return {a:`<div class="carte"><h2>Il fallait ${e.c} secondes</h2>${Object.keys(e.r).sort((a,b)=>Math.abs(e.r[a]-e.c*1000)-Math.abs(e.r[b]-e.c*1000)).map(i=>rang(nom(i),(e.r[i]/1000).toFixed(2).replace('.',',')+' s')).join('')||'<p>Personne n\'a joué !</p>'}</div>`};
   if(loc.cf&&loc.cf!==S.pas) loc.cf=0; const lance=loc.cp===S.pas, f=e.r[moi]!==undefined||loc.cf===S.pas; return {a:`<p class="centre">Manche ${e.i+1} sur 3</p><h2 class="centre">Appuie, compte ${e.c} secondes dans ta tête, puis appuie encore</h2>`,b:`<button class="grand ${f?'':lance?'bon':'pri'}" data-x="1" ${f?'disabled':''}>${f?'C\'est noté 🤫':lance?'STOP':'DÉPART'}</button>`}; }},
 simon:{ico:'🎹',nom:'Suite de couleurs',txt:'Retiens la suite, elle s\'allonge',
  init(e){ e.g=1+hasard(1e9); e.s={}; e.f={}; phase('go',90000); },
  action(e,p,a){ if(S.p!=='go') return; if(a.s>(e.s[p]||0)&&a.s<60) e.s[p]=Math.round(a.s); if(a.f){ e.f[p]=1; if(tous(e.f)) this.res(); } },
  res(){ phase('res',2500); }, fin(e){ if(S.p==='go') return this.res(); for(const p in e.s) gagner(p,e.s[p]*15); terminer(); },
  local(x){ const s=loc.si; if(!s||s.g!==S.e.g||s.fin||performance.now()<s.t) return; const b=suiteAlea(s.g,s.n,4)[s.pos]; allumer(+x,220); if(+x!==b){ s.fin=1; agir({f:1}); } else if(++s.pos===s.n){ agir({s:s.n}); s.n++; montrerSuite(700); } rendre(); },
  vue(e){ if(S.p==='go'&&loc.si?.g!==e.g){ loc.si={g:e.g,n:1,pos:0}; setTimeout(()=>montrerSuite(500),0); } const s=loc.si; return {a:`<h2 class="centre">${S.p==='res'?'Terminé !':!s||s.fin?'Raté ! On attend les autres…':performance.now()<s.t?'Regarde bien…':'À toi !'}</h2>`,b:`<div class="simon">${['#e63946','#2b7fff','#ffd60a','#2a9d5c'].map((c,i)=>`<button data-x="${i}" id="si${i}" style="background:${c}" aria-label="${['Rouge','Bleu','Jaune','Vert'][i]}"></button>`).join('')}</div>`,c:`<div class="carte">${S.ordre.map(i=>rang(nom(i)+(e.f[i]?' ❌':''),+(e.s[i]||0))).join('')}</div>`}; }},
 cibles:{ico:'🐱',nom:'Attrape le chat',txt:'25 chats à toucher, le plus vite possible',
  init(e){ e.g=1+hasard(1e9); e.a={}; e.r={}; phase('go',45000); },
  action(e,p,a){ if(S.p!=='go'||e.r[p]) return; if(a.ms>1500&&a.ms<60000){ e.r[p]=Math.round(a.ms); e.a[p]=25; if(tous(e.r)) this.res(e); } else if(a.av>(e.a[p]||0)&&a.av<25) e.a[p]=Math.round(a.av); },
  res(e){ classer(e.r); for(const p in e.a) if(!e.r[p]) gagner(p,e.a[p]); phase('res',5000); }, fin(e){ if(S.p==='go') this.res(e); else terminer(); },
  local(){ const c=loc.ci; if(!c||c.n>=25) return; if(!c.n) c.t=performance.now(); c.n++; if(c.n===25) agir({ms:performance.now()-c.t}); else if(c.n%5===0) agir({av:c.n}); rendre(); },
  vue(e){ if(S.p==='res') return {a:`<div class="carte"><h2>Résultat</h2>${S.ordre.map(i=>rang(nom(i),e.r[i]?(e.r[i]/1000).toFixed(2).replace('.',',')+' s':(+e.a[i]||0)+' chats')).join('')}</div>`}; if(loc.ci?.g!==e.g) loc.ci={g:e.g,n:0}; const n=loc.ci.n, p=suiteAlea(e.g,52,81); return {a:`<p class="centre">${n>=25?'✅ Fini ! On attend les autres.':n?`${n} sur 25`:'Le chrono part au premier chat'}</p>`,b:`<div class="terrain">${n<25?`<button data-x="1" style="left:${p[n*2]}%;top:${p[n*2+1]}%" aria-label="Chat">🐱</button>`:''}</div>`,c:S.ordre.map(i=>`<p>${nom(i)}</p><div class="barre"><i style="width:${(+e.a[i]||0)*4}%;background:var(--v)"></i></div>`).join('')}; }},
 mensonge:{ico:'🤥',nom:'Deux vérités, un mensonge',txt:'Trouve ce que l\'autre a inventé',
  init(e){ e.t={}; e.i=-1; phase('ecrit',150000); },
  suite(e){ const l=S.ordre.filter(i=>e.t[i]); if(++e.i>=l.length) return terminer(); e.qui=l[e.i]; e.r={}; e.o=melange([0,1,2]); phase('vote',35000); },
  action(e,p,a){ if(S.p==='ecrit'&&!e.t[p]&&Array.isArray(a.v)&&a.v.length===3&&a.v.every(x=>String(x).trim())){ e.t[p]=a.v.map(x=>String(x).slice(0,90)); if(tous(e.t)) this.suite(e); }
   else if(S.p==='vote'&&p!==e.qui&&e.r[p]===undefined&&[0,1,2].includes(a.c)){ e.r[p]=a.c; if(a.c===2) gagner(p,60); else gagner(e.qui,40); if(actifs().every(i=>i===e.qui||e.r[i]!==undefined)) phase('res',7000); } },
  fin(e){ if(S.p==='vote') phase('res',7000); else this.suite(e); },
  vue(e){ if(S.p==='ecrit') return {a:'<h2>Écris deux choses vraies et une fausse sur toi</h2>',b:e.t[moi]?'<p class="centre">✅ Envoyé ! On attend les autres.</p>':`<form data-f="3" style="display:grid;gap:10px">${['Une vérité','Une autre vérité','Ton mensonge 🤫'].map(x=>`<input maxlength="90" autocomplete="off" required placeholder="${x}" aria-label="${x}">`).join('')}<button class="pri">Envoyer</button></form>`,d:`<p class="centre">${Object.keys(e.t).length} sur ${actifs().length} ont fini</p>`};
   const r=S.p==='res', a=e.qui===moi, m=e.r[moi]; return {a:`<h2>${a?'Les autres cherchent ton mensonge…':`Quel est le mensonge de ${nom(e.qui)} ?`}</h2>`,c:`<div style="display:grid;gap:10px">${e.o.map(i=>`<button data-a='{"c":${i}}' ${a||r||m!==undefined?'disabled style="opacity:1"':''} class="${r?(i===2?'bon':''):m===i?'sel':''}">${esc(e.t[e.qui][i])}${r?'<br><small>'+(i===2?'🤥 Le mensonge ! ':'')+S.ordre.filter(p=>e.r[p]===i).map(nom).join(', ')+'</small>':''}</button>`).join('')}</div>`}; }},
 defi:{ico:'😈',nom:'Action ou vérité',txt:'Chacun son tour, l\'autre valide',
  init(e){ e.q=melange(actifs()); e.i=0; e.sv=tirerNeuf('VERITES',VERITES.length,VERITES.length,10); e.sa=tirerNeuf('ACTIONS',ACTIONS.length,ACTIONS.length,10); this.tour(e); },
  tour(e){ if(e.i>=Math.max(8,e.q.length*2)) return terminer(); e.qui=e.q[e.i%e.q.length]; if(!S.j[e.qui]||S.j[e.qui].abs){ if(!e.q.some(i=>S.j[i]&&!S.j[i].abs)) return terminer(); e.i++; return this.tour(e); } phase('choix',40000); },
  action(e,p,a){ if(S.p==='choix'&&p===e.qui&&(a.c===0||a.c===1)){ e.c=a.c; e.n=a.c?e.sa[e.i%e.sa.length]:e.sv[e.i%e.sv.length]; e.rep=''; phase('fait',150000); } else if(S.p==='fait'&&p===e.qui&&!e.rep&&typeof a.x==='string') e.rep=a.x.trim().slice(0,200); else if(S.p==='fait'&&(a.c===2&&p!==e.qui||a.c===3)){ if(a.c===2) gagner(e.qui,30); e.i++; this.tour(e); } },
  fin(e){ e.i++; this.tour(e); },
  vue(e){ const m=e.qui===moi; return S.p==='choix'?{a:`<h2 class="centre">${m?'À toi : action ou vérité ?':nom(e.qui)+' choisit…'}</h2>`,b:m?`<div class="choix"><button data-a='{"c":1}'>😈 Action</button><button data-a='{"c":0}'>😇 Vérité</button></div>`:''}:{a:`<div class="carte centre"><p>${e.c?'😈 Action':'😇 Vérité'} pour ${nom(e.qui)}</p><h2>${esc((e.c?ACTIONS:VERITES)[e.n])}</h2></div>`,r:e.rep?`<div class="carte centre"><p>${m?'Ta réponse':nom(e.qui)+' répond'}</p><h2>${esc(e.rep)}</h2></div>`:m?saisie(e.c?'Une réponse à écrire ? (facultatif)':'Écris ta réponse ici…',200):`<p class="centre">${nom(e.qui)} ${e.c?'fait son action':'écrit sa réponse'}…</p>`,b:`<div class="choix">${m?'':`<button class="pri" data-a='{"c":2}'>✅ C'est fait</button>`}<button data-a='{"c":3}'>⏭️ Passer</button></div>${m?'<p class="centre">L\'autre valide quand c\'est fait.</p>':''}`}; }},
 concours:{ico:'🖼️',nom:'Concours de dessin',txt:'Même sujet pour tous, puis on se note',
  init(e){ e.q=melange(actifs()); e.i=0; e.s1=tirerNeuf('SUJETS',SUJETS.length,6); e.s2=tirerNeuf('SUJETS2',SUJETS2.length,3); this.tour(e); },
  tour(e){ for(let k=0;k<e.q.length;k++){ e.qui=e.q[(e.i+k)%e.q.length]; if(S.j[e.qui]&&!S.j[e.qui].abs) break; } e.p=[SUJETS[e.s1[e.i*2]],SUJETS[e.s1[e.i*2+1]],SUJETS2[e.s2[e.i]]]; e.x=''; e.ok={}; e.n={}; e.r={}; e.m={}; e.l=[]; phase('sujet',30000); },
  croquer(e,x){ e.x=x; phase('croque',100000); e.k=S.pas; },
  ramasser(e){ phase('envoi',6000); },
  noter(e){ if(++e.j>=e.l.length) return this.resultat(e); e.r={}; phase('note',20000); },
  clore(e){ const v=Object.values(e.r); e.m[e.l[e.j]]=v.length?v.reduce((a,b)=>a+b,0)/v.length:0; this.noter(e); },
  resultat(e){ const h=Math.max(0,...Object.values(e.m)); for(const i in e.m) gagner(i,e.m[i]*20+(e.m[i]===h&&h?30:0)); e.l.sort((a,b)=>e.m[b]-e.m[a]); phase('res',14000); },
  exposer(e){ e.l=melange(Object.keys(e.n).filter(i=>e.n[i]>0)); e.j=-1; this.noter(e); },
  action(e,p,a){
   if(S.p==='sujet'&&p===e.qui){ const x=typeof a.x==='string'?a.x.trim().slice(0,80):e.p[a.c]; if(x) this.croquer(e,x); }
   else if(S.p==='croque'&&a.ok){ e.ok[p]=1; if(tous(e.ok)) this.ramasser(e); }
   else if(S.p==='envoi'&&e.n[p]===undefined&&Number.isInteger(a.n)&&a.n>=0&&a.n<=5001){ e.n[p]=a.n; if(tous(e.n)) this.exposer(e); }
   else if(S.p==='note'&&p!==e.l[e.j]&&e.r[p]===undefined&&[1,2,3,4,5].includes(a.c)){ e.r[p]=a.c; if(actifs().every(i=>i===e.l[e.j]||e.r[i]!==undefined)) this.clore(e); } },
  fin(e){ if(S.p==='sujet') this.croquer(e,e.p[hasard(3)]); else if(S.p==='croque') this.ramasser(e); else if(S.p==='envoi') this.exposer(e); else if(S.p==='note') this.clore(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const t=`<p>Manche ${e.i+1} sur 3</p>`, sujet=`<h2>« ${esc(e.x)} »</h2>`, toile=i=>`<canvas class="vign" data-q="${esc(i)}" width="1000" height="750" role="img" aria-label="Dessin"></canvas>`;
   if(S.p!=='sujet'&&S.p!=='croque'&&loc.liv!==e.k){ loc.liv=e.k; setTimeout(livrer,0); }
   if(S.p==='sujet') return e.qui===moi?{a:t+'<h2>Choisis ce que tout le monde va dessiner</h2>',b:`<div style="display:grid;gap:10px">${e.p.map((x,i)=>`<button data-a='{"c":${i}}'>${esc(x)}</button>`).join('')}</div>`,d:'<p>Ou invente un thème ou une phrase :</p>',e:saisie('Ton idée…',80)}:{a:`<div class="centre">${t}<h2>${nom(e.qui)} choisit le sujet…</h2></div>`};
   if(S.p==='croque') return {a:`<div class="centre">${t}<p>Tout le monde dessine :</p>${sujet}</div>`,c:'<canvas id="toile" width="1000" height="750"></canvas>',o:e.ok[moi]?'<h2 class="centre">✅ Dessin rendu ! On attend les autres.</h2>':outils(),d:e.ok[moi]?'':`<button class="pri" style="width:100%" data-a='{"ok":1}'>J'ai fini</button>`,f:`<p class="centre">${Object.keys(e.ok).length} sur ${actifs().length} ont fini</p>`};
   if(S.p==='envoi') return {a:'<h2 class="centre">Stop ! On ramasse les dessins… ✋</h2>'};
   if(S.p==='note'){ const q=e.l[e.j], m=q===moi; return {a:`<div class="centre"><p>Dessin ${e.j+1} sur ${e.l.length}</p>${sujet}</div>`,v:toile(q),n:m?'<h2 class="centre">C\'est le tien ! Les autres le notent… 🤞</h2>':e.r[moi]?`<h2 class="centre">Ta note : ${'⭐'.repeat(+e.r[moi])}</h2>`:`<p class="centre">Ta note ?</p><div class="notes">${[1,2,3,4,5].map(n=>`<button data-a='{"c":${n}}' aria-label="${n} sur 5">${n}<br>⭐</button>`).join('')}</div>`}; }
   return {a:`<div class="centre">${t}${sujet}</div>`,v:e.l.length?`<div class="expo">${e.l.map((i,k)=>`<figure>${toile(i)}<figcaption>${k===0||e.m[i]===e.m[e.l[0]]?'🏆 ':''}${nom(i)} <b>${(+e.m[i]).toFixed(1).replace('.',',')} ⭐</b></figcaption></figure>`).join('')}</div>`:'<h2 class="centre">Personne n\'a dessiné ! 😅</h2>'}; }}
});
const norme5=x=>String(x??'').toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[^a-z]/g,'');
function allumer(i,ms){ const b=$('si'+i); if(!b) return; b.classList.add('lum'); setTimeout(()=>b.classList.remove('lum'),ms); }
function montrerSuite(d){ const s=loc.si, l=suiteAlea(s.g,s.n,4), pas=Math.max(300,560-s.n*20); s.pos=0; s.t=performance.now()+d+l.length*pas; l.forEach((c,i)=>setTimeout(()=>{ if(loc.si===s&&S.jeu==='simon') allumer(c,pas-110); },d+i*pas)); rendre(); }

/* Concours : chaque dessin est envoyé en entier à la fin, rangé par manche et par auteur ; ce qui manque est redemandé. */
const croquis={}; let redemande=0;
function envoyerCroquis(k,a,deb){ const o=croquis[k+':'+a]; if(o) for(let i=deb;i<o.length;i+=250) envoyer({ty:'cd',k,a,deb:i,s:o.slice(i,i+250)}); }
function livrer(){ const e=S.e, k=e.k; for(const c in croquis) if(!c.startsWith(k+':')) delete croquis[c]; const p=croquis[k+':'+moi]=D.pas===k?D.p.slice(0,5001):[]; envoyerCroquis(k,moi,0); if(S.p==='envoi') agir({n:p.length}); }
function recevoirCroquis(m){ if(S?.jeu!=='concours'||m.k!==S.e.k||m.a===moi||!S.j[m.a]||!Array.isArray(m.s)) return; const o=croquis[m.k+':'+m.a]??=[]; if(m.deb<=o.length&&o.length<5001) o.push(...m.s.slice(o.length-m.deb).map(p=>p.map(Number))); }
function peindre(){ if(S.jeu!=='concours') return; for(const t of document.querySelectorAll('canvas[data-q]')){ const a=t.dataset.q, o=croquis[S.e.k+':'+a]||[]; if(t.vu!==o.length){ t.vu=o.length; const x=t.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,1000,750); tracer(x,0,o); }
  if(a!==moi&&o.length<S.e.n[a]&&Date.now()-redemande>1200){ redemande=Date.now(); envoyer({ty:'cdm',k:S.e.k,a,deb:o.length}); } } }
