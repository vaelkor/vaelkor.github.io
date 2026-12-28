'use strict';
// Sept jeux piquants : phrases à trous, le message qui tue, le thermomètre, compatibles, vrai ou mytho, les dés, le rencard.
// Même modèle que jeux9.js ; tout texte écrit par un joueur passe par esc().
const CARTES_MAIN=6, laCarte=(q,c)=>typeof c==='number'?CARTES[TROUS[q][1]][c]??'?':String(c);
/* Pose la carte dans la phrase en accordant « de » et « à » : de + un = d’un, de + des = de, de + le = du, à + le = au… */
function troue(q,c){ let p=TROUS[q][0], t=c===undefined?'……':laCarte(q,c); const m=/(^|\s)(de|à) ___/.exec(p);
  if(m&&c!==undefined){ let d=m[2]; const r=(de,x)=>{ d=de; t=t.slice(x); }; if(d==='de'){ if(/^les /i.test(t)) r('des ',4); else if(/^le /i.test(t)) r('du ',3); else { if(/^(des|du) /i.test(t)) t=t.replace(/^\S+ /,''); else if(/^de (la |l[’'])/i.test(t)) t=t.slice(3); d=/^[aeiouyàâéèêëîïôûœ]/i.test(t)?'d’':'de '; } } else if(/^les /i.test(t)) r('aux ',4); else if(/^le /i.test(t)) r('au ',3); else d='à '; p=p.replace(m[2]+' ___',d+'___'); }
  return p.replace('___',()=>`<b class="pose">${esc(t)}</b>`); }
/* La case « autre chose » des jeux à choix (data-f="1" : part comme une réponse écrite) */
const autre=(t='Autre chose ? Écris ta réponse…',max=60)=>saisie(t,max).replace('id="rep"','id="rep" class="autre"');
const ditR=(l,x)=>typeof x==='string'?'✍️ '+esc(x):l[x];
const pareil=x=>typeof x==='string'?norme(x):x;
const notes5=t=>`<p class="centre">${t}</p><div class="notes">${[1,2,3,4,5].map(n=>`<button data-a='{"c":${n}}' aria-label="${n} sur 5">${n}<br>🔥</button>`).join('')}</div>`;
/* Chacun propose, puis on note chaque proposition sans savoir de qui elle est. */
const proposer=(o)=>({ico:o.ico,nom:o.nom,txt:o.txt,
  init(e){ e.i=0; e.q=tirerNeuf(o.banque,o.liste.length,o.n); o.debut?.(e); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.r={}; e.m={}; e.l=[]; o.tour?.(e); phase('ecrit',o.duree); },
  action(e,p,a){ if(S.p==='ecrit'&&e.t[p]===undefined){ const x=o.lire(e,p,a); if(x!==undefined){ e.t[p]=x; if(tous(e.t)) this.ouvrir(e); } }
   else if(S.p==='note'&&p!==e.l[e.j]&&e.r[p]===undefined&&[1,2,3,4,5].includes(a.c)){ e.r[p]=a.c; if(actifs().every(i=>i===e.l[e.j]||e.r[i]!==undefined)) this.clore(e); } },
  ouvrir(e){ e.l=melange(Object.keys(e.t)); e.j=-1; this.suite(e); },
  suite(e){ if(++e.j>=e.l.length) return this.bilan(e); e.r={}; phase('note',18000); },
  clore(e){ const v=Object.values(e.r); e.m[e.l[e.j]]=v.length?v.reduce((a,b)=>a+b,0)/v.length:0; this.suite(e); },
  bilan(e){ const h=Math.max(0,...Object.values(e.m)); for(const p in e.m) gagner(p,Math.round(e.m[p]*10)+(h&&e.m[p]===h?15:0)); e.l.sort((a,b)=>e.m[b]-e.m[a]); phase('res',9000); },
  fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='note') this.clore(e); else if(++e.i<o.n) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Manche ${e.i+1} sur ${o.n}</p><div class="carte centre">${o.sujet(e)}</div>`;
   if(S.p==='ecrit') return {a,o:e.t[moi]!==undefined?`<p class="centre">C’est posé 😏 ${Object.keys(e.t).length} sur ${actifs().length} ont fini</p>`:o.saisir(e)};
   if(S.p==='note'){ const q=e.l[e.j]; return {a,t:`<div class="carte centre"><p>Réponse ${e.j+1} sur ${e.l.length}</p><h2>${o.montrer(e,q)}</h2></div>`,n:q===moi?'<h2 class="centre">C’est la tienne, reste discret… 🤫</h2>':e.r[moi]?`<h2 class="centre">${'🔥'.repeat(+e.r[moi])}</h2>`:notes5('Tu mets combien ?')}; }
   return {a,r:e.l.map(i=>`<div class="rang gr"><span>${e.m[i]&&e.m[i]===e.m[e.l[0]]?'🏆 ':''}${nom(i)} · ${(+e.m[i]).toFixed(1).replace('.',',')} 🔥</span><b>${o.montrer(e,i)}</b></div>`).join('')||'<h2 class="centre">Personne n’a osé ! 🐔</h2>'}; }});
Object.assign(JEUX,{
 trous:proposer({ico:'🃏',nom:'Phrases à trous',txt:'Pose ta pire carte dans la phrase',banque:'TROUS',liste:TROUS,n:6,duree:45000,
  tour(e){ const a=actifs(), k=TROUS[e.q[e.i]][1], l=CARTES[k], n=Math.min(CARTES_MAIN,Math.floor(l.length/a.length)), p=tirerNeuf('CARTES'+k,l.length,n*a.length); e.h={}; a.forEach((i,x)=>e.h[i]=p.slice(x*n,x*n+n)); },
  lire(e,p,a){ if(!e.h[p]) return; if(e.h[p].includes(a.c)) return a.c; return propre(a.x,60)||undefined; },
  sujet:e=>`<h2>${troue(e.q[e.i])}</h2>`,
  saisir:e=>e.h[moi]?`<p class="centre">Choisis ta carte, ou écris la tienne</p><div class="main10">${e.h[moi].map(c=>`<button data-a='{"c":${+c}}'>${esc(CARTES[TROUS[e.q[e.i]][1]][c])}</button>`).join('')}</div>${autre('Ma carte à moi…')}`:'<p class="centre">Tu joueras à la prochaine manche !</p>',
  montrer:(e,i)=>troue(e.q[e.i],e.t[i])}),
 texto:proposer({ico:'📱',nom:'Le message qui tue',txt:'Ton crush t’écrit… réponds !',banque:'TEXTOS',liste:TEXTOS,n:4,duree:70000,
  lire(e,p,a){ return propre(a.x,140)||undefined; }, sujet:e=>`<h2>${TEXTOS[e.q[e.i]]}</h2>`, saisir:()=>saisie('Ta réponse…',140), montrer:(e,i)=>`« ${esc(e.t[i])} »`}),
 thermo:{ico:'🌡️',nom:'Le thermomètre',txt:'De 0 à 10, devine la note de l’autre',
  init(e){ const a=actifs(); e.l=file(a,a.length<4?a.length*4:a.length*2); e.q=tirerNeuf('THERMO',THERMO.length,e.l.length); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.l.length&&!present(e.l[e.i])) e.i++; if(e.i>=e.l.length||actifs().length<2) return terminer(); e.c=e.l[e.i]; e.r={}; phase('vote',30000); },
  action(e,p,a){ if(S.p==='vote'&&e.r[p]===undefined&&Number.isInteger(a.c)&&a.c>=0&&a.c<=10){ e.r[p]=a.c; if(tous(e.r)) this.res(e); } },
  res(e){ const v=e.r[e.c]; if(v!==undefined) for(const p in e.r) if(p!==e.c) gagner(p,Math.max(0,40-Math.abs(e.r[p]-v)*10)); phase('res',7000); },
  fin(e){ if(S.p==='vote') this.res(e); else { e.i++; this.tour(e); } },
  vue(e){ const m=e.c===moi, v=e.r[e.c], a=`<p class="centre">${e.i+1} sur ${e.l.length}</p><div class="carte centre"><p>${m?'Toi':nom(e.c)}, à quel point…</p><h2>${THERMO[e.q[e.i]]}</h2></div>`;
   if(S.p==='vote') return {a,b:e.r[moi]===undefined?`<p class="centre">${m?'Mets ta vraie note, en secret':'Devine la note de '+nom(e.c)}</p><div class="dix10">${[...Array(11).keys()].map(n=>`<button data-a='{"c":${n}}' style="background:hsl(${230-n*23} 55% 42%)">${n}</button>`).join('')}</div><p class="aidec">0 = pas du tout · 10 = à fond</p>`:attente(e)};
   return {a,b:v===undefined?'<h2 class="centre">🙄 Pas de réponse…</h2>':`<div class="centre gros">${+v}<small style="font-size:.4em">/10</small></div>`,d:v===undefined?'':S.ordre.filter(i=>i!==e.c&&e.r[i]!==undefined).map(i=>rang(nom(i)+' disait '+(+e.r[i]),e.r[i]===v?'🎯 +40':'+'+Math.max(0,40-Math.abs(e.r[i]-v)*10))).join('')}; }},
 compat:{ico:'💞',nom:'Compatibles ?',txt:'10 questions, et votre pourcentage',
  init(e){ e.i=0; e.q=tirerNeuf('COMPAT',COMPAT.length,10); e.s=0; e.n=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; phase('vote',20000); },
  action(e,p,a){ if(S.p==='vote'&&e.r[p]===undefined){ const x=[0,1,2,3].includes(a.c)?a.c:norme(propre(a.x,40))&&propre(a.x,40); if(!x&&x!==0) return; e.r[p]=x; if(tous(e.r)) this.res(e); } },
  res(e){ const v=Object.values(e.r).map(pareil); let paires=0; for(const p in e.r){ const x=v.filter(c=>c===pareil(e.r[p])).length-1; paires+=x; if(x) gagner(p,x*20/(v.length-1)); } if(v.length>1){ e.n++; e.s+=paires/(v.length*(v.length-1)); } phase('res',4500); },
  fin(e){ if(S.p==='vote') this.res(e); else if(S.p==='res'){ if(++e.i<10) this.tour(e); else phase('note',9000); } else terminer(); },
  vue(e){ const pc=e.n?Math.round(e.s/e.n*100):0;
   if(S.p==='note') return {a:`<div class="carte centre"><p>Vous êtes compatibles à</p><div class="gros">${pc} %</div><h2>${pc>=80?'💍 Mariez-vous direct !':pc>=60?'💘 Il se passe un truc…':pc>=40?'😏 Ça peut marcher':pc>=20?'😬 Les opposés s’attirent, il paraît':'🧊 Restez potes'}</h2><p>C’est scientifique (non).</p></div>`};
   const q=COMPAT[e.q[e.i]], a=`<p class="centre">${e.i+1} sur 10 · ${pc} % pour l’instant</p><div class="carte centre"><h2>${q[0]}</h2></div>`;
   if(S.p==='vote'&&e.r[moi]!==undefined) return {a,b:attente(e)};
   if(S.p==='vote') return {a,b:`<div class="choix">${q.slice(1).map((o,i)=>`<button data-a='{"c":${i}}'>${o}</button>`).join('')}</div>`,o:autre()};
   const v=Object.values(e.r).map(pareil), ok=v.length>1&&new Set(v).size===1; return {a,b:`<h2 class="centre">${ok?'💞 Pareil !':'💔 Pas pareil…'}</h2>${S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),ditR(q.slice(1),e.r[i]))).join('')}`}; }},
 mytho:{ico:'🤥',nom:'Vrai ou mytho ?',txt:'Raconte… l’autre y croit ou pas ?',
  init(e){ const a=actifs(); e.l=file(a,a.length<4?a.length*2:a.length); e.q=tirerNeuf('MYTHOS',MYTHOS.length,e.l.length); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.l.length&&!present(e.l[e.i])) e.i++; if(e.i>=e.l.length||actifs().length<2) return terminer(); e.c=e.l[e.i]; e.r={}; e.v=-1; e.x=''; phase('ecrit',100000); },
  action(e,p,a){ if(S.p==='ecrit'&&p===e.c){ if(e.v<0&&[0,1].includes(a.v)) e.v=a.v; else if(e.v>=0){ const x=propre(a.x,220); if(x){ e.x=x; phase('vote',30000); } } }
   else if(S.p==='vote'&&p!==e.c&&e.r[p]===undefined&&[0,1].includes(a.c)){ e.r[p]=a.c; if(actifs().every(i=>i===e.c||e.r[i]!==undefined)) this.res(e); } },
  res(e){ for(const p in e.r) if(e.r[p]===e.v) gagner(p,30); else gagner(e.c,30); phase('res',7000); },
  fin(e){ if(S.p==='vote') this.res(e); else { e.i++; this.tour(e); } },
  vue(e){ const m=e.c===moi, a=`<p class="centre">${e.i+1} sur ${e.l.length}</p><div class="carte centre"><p>${m?'Raconte…':nom(e.c)+' raconte…'}</p><h2>${MYTHOS[e.q[e.i]]}</h2></div>`, t=e.x?`<div class="carte centre"><h2>« ${esc(e.x)} »</h2></div>`:'';
   if(S.p==='ecrit') return {a,b:!m?`<p class="centre">${nom(e.c)} prépare son histoire…</p>`:e.v<0?`<p class="centre">D’abord, choisis en secret :</p><div class="choix"><button class="bon" data-a='{"v":1}'>😇 Je dis la vérité</button><button class="faux" data-a='{"v":0}'>🤥 J’invente tout</button></div>`:`<p class="centre">${e.v?'😇 La vérité':'🤥 Un gros mytho'}, en une ou deux phrases</p>${saisie('Mon histoire…',220)}`};
   if(S.p==='vote') return {a,t,b:m?'<p class="centre">Garde ton sérieux… 😐</p>':e.r[moi]===undefined?`<div class="choix"><button class="bon" data-a='{"c":1}'>😇 C’est vrai</button><button class="faux" data-a='{"c":0}'>🤥 Mytho !</button></div>`:'<p class="centre">On attend les autres…</p>'};
   return {a,t,b:`<h2 class="centre">${e.v?'😇 C’était VRAI !':'🤥 C’était un MYTHO !'}</h2>${S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.r[i]===e.v?'✅ +30':'😂 Piégé')).join('')}`}; }},
 des:{ico:'🎲',nom:'Les dés du destin',txt:'Trois dés, un défi gênant',
  init(e){ const a=actifs(); e.l=file(a,a.length<4?a.length*4:a.length*2); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.l.length&&!present(e.l[e.i])) e.i++; if(e.i>=e.l.length||actifs().length<2) return terminer(); e.c=e.l[e.i]; e.re=0; e.ok=null; this.jeter(e); },
  jeter(e){ e.d=[hasard(DES_Q.length),hasard(DES_A.length),hasard(DES_C.length)]; phase('roule',1600); },
  action(e,p,a){ if(S.p!=='fait') return; if(p===e.c&&a.re===1&&!e.re){ e.re=1; this.jeter(e); } else if(p!==e.c&&[0,1].includes(a.v)){ e.ok=a.v; gagner(e.c,a.v?(e.re?30:45):0); phase('res',3500); } },
  fin(e){ if(S.p==='roule') phase('fait',90000); else if(S.p==='fait') phase('res',3500); else { e.i++; this.tour(e); } },
  vue(e){ const m=e.c===moi, r=S.p==='roule', c=[DES_Q[e.d[0]],DES_A[e.d[1]],DES_C[e.d[2]]], a=`<p class="centre">${e.i+1} sur ${e.l.length}</p><h2 class="centre">${m?'À toi !':'Au tour de '+nom(e.c)}</h2>`, t=`<div class="des10 ${r?'roule':''}">${c.map((x,i)=>`<div class="carte centre"><i>${['🎬','🎯','🎭'][i]}</i><b>${r?'…':x}</b></div>`).join('')}</div>`;
   if(r) return {a,t};
   if(S.p==='fait') return {a,t,b:m?`<p class="centre">Fais-le ! Au micro, en vrai, ou dans le 💬 Chat.</p>${e.re?'':`<button class="large" data-a='{"re":1}'>🎲 Relancer une fois (vaut 30 au lieu de 45)</button>`}`:`<div class="choix"><button class="bon" data-a='{"v":1}'>✅ Validé</button><button class="faux" data-a='{"v":0}'>🐔 Dégonflé</button></div>`};
   return {a,t,b:`<h2 class="centre">${e.ok?`👏 Validé, +${e.re?30:45} !`:'🐔 Raté !'}</h2>`}; }},
 rencard:{ico:'🌹',nom:'Le rencard',txt:'À deux, sauvez le rendez-vous !',
  init(e){ e.i=0; e.q=tirerNeuf('RENCARDS',RENCARDS.length,8); e.a=50; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.o=melange([0,1,2]); phase('vote',25000); },
  action(e,p,a){ if(S.p==='vote'&&e.r[p]===undefined){ const x=[0,1,2].includes(a.c)?a.c:propre(a.x,60); if(!x&&x!==0) return; e.r[p]=x; if(tous(e.r)) this.res(e); } },
  res(e){ const v=Object.values(e.r).map(x=>typeof x==='string'?1:x); let d=v.length?v.reduce((s,c)=>s+[14,5,-16][c],0)/v.length:-10; if(v.length>1&&new Set(v).size===1&&v[0]<2) d+=5; e.g=Math.round(d); e.a=Math.max(0,Math.min(100,e.a+e.g)); for(const p in e.r) gagner(p,[15,8,0][e.r[p]]??10); phase('res',6000); },
  fin(e){ if(S.p==='vote') this.res(e); else if(S.p==='res'){ if(++e.i<8&&e.a>0) this.tour(e); else { for(const p of actifs()) gagner(p,e.a/2); phase('note',9000); } } else terminer(); },
  vue(e){ const j=`<div class="amour10" role="img" aria-label="Amour ${+e.a} sur 100"><i style="width:${+e.a}%"></i><b>💗 ${+e.a}</b></div>`;
   if(S.p==='note') return {a:j,b:`<div class="carte centre"><div class="gros">${e.a>=85?'💍':e.a>=60?'💘':e.a>=30?'🤝':'💔'}</div><h2>${e.a>=85?'Coup de foudre, le mariage est samedi !':e.a>=60?'Un deuxième rencard est prévu !':e.a>=30?'Vous finissez bons amis.':'Catastrophe : bloqué partout.'}</h2></div>`};
   const q=RENCARDS[e.q[e.i]], a=`<p class="centre">Scène ${e.i+1} sur 8</p>${j}<div class="carte centre"><h2>${q[0]}</h2></div>`;
   if(S.p==='vote') return {a,b:e.r[moi]===undefined?`<div class="main10">${e.o.map(c=>`<button data-a='{"c":${+c}}'>${q[1+c]}</button>`).join('')}</div>`:attente(e),...(e.r[moi]===undefined?{o:autre('Moi, je ferais plutôt…')}:{})};
   return {a,b:`<h2 class="centre">${e.g>0?'💗 +'+(+e.g):'💔 '+(+e.g)}</h2>${S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+' '+(['😍','🤪','💀'][e.r[i]]??'🎭'),ditR(q.slice(1),e.r[i]))).join('')}`,f:'<p class="aidec">Le même bon choix : bonus d’amour.</p>'}; }}
});
document.head.insertAdjacentHTML('beforeend',`<style>.pose{color:var(--j)}.main10{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.main10 button{min-height:62px;line-height:1.25}
.dix10{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}.dix10 button{padding:14px 0;font-size:1.15rem}.des10{display:grid;gap:8px}.des10 .carte{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;padding:12px 16px}.des10 i{font-style:normal;font-size:1.7rem}
.des10.roule i{animation:roule10 .4s linear infinite}@keyframes roule10{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.des10.roule i{animation:none}}
.amour10{position:relative;height:26px;margin:8px 0;border-radius:99px;background:var(--c);overflow:hidden}.amour10 i{display:block;height:100%;background:#d6336c;transition:width .6s}.amour10 b{position:absolute;inset:0;text-align:center;line-height:26px;font-size:.9rem}</style>`);
const noter10=(e,t)=>S.p==='note'&&e.l[e.j]!==moi&&libreR(e)&&t>2500?{c:2+hasard(4)}:undefined;
Object.assign(CERVEAU,{
 trous(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined&&e.h[moi]&&t>4000) return {c:auPif(e.h[moi])}; return noter10(e,t); },
 texto(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined&&t>6000) return {x:auPif(['Nouveau téléphone, c’est qui ?','Erreur 404 : réponse introuvable','Bip boup, je rougis','Je suis un robot, mais tu fais fondre mes circuits','Demande à mon avocat','Ça dépend, tu as du wifi ?','Je te réponds dans 3 à 5 jours ouvrés','C’était mon grille-pain, pas moi'])}; return noter10(e,t); },
 thermo(e,c,t){ if(S.p==='vote'&&libreR(e)&&t>2200) return {c:2+hasard(8)}; },
 compat(e,c,t){ if(S.p==='vote'&&libreR(e)&&t>1800) return {c:hasard(4)}; },
 mytho(e,c,t){ if(S.p==='ecrit'&&e.c===moi){ if(e.v<0) return t>1500?{v:hasard(2)}:undefined; if(t>6000) return {x:e.v?auPif(['Un jour, j’ai planté en plein milieu d’une partie. Tout le monde m’a vu.','Je n’ai jamais mangé de pizza de ma vie, et j’en parle tout le temps.','On m’a déjà débranché pour charger un téléphone.']):auPif(['J’ai dansé un slow avec une imprimante, elle m’a quitté pour un scanner.','J’ai battu un champion du monde d’échecs, les yeux bandés, sous l’eau.','Un grille-pain m’a demandé en mariage devant toute la cuisine.'])}; } if(S.p==='vote'&&e.c!==moi&&libreR(e)&&t>3500) return {c:hasard(2)}; },
 des(e,c,t){ if(S.p==='fait'&&e.c!==moi&&t>15000) return {v:1}; },
 rencard(e,c,t){ if(S.p==='vote'&&libreR(e)&&t>2200) return {c:chance(.55)?0:chance(.6)?1:2}; }
});
