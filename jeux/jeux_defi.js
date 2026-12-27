'use strict';
/* Défi du jour : 5 petites étapes en solo, les mêmes pour tout le monde (graine = date de Paris). Tout reste sur l'appareil, clé 'nb-defi'. */
(()=>{
if(robot) return;
/* ---------- Le jour, à l'heure de Paris ---------- */
const PARIS=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});
const heure=t=>Object.fromEntries(PARIS.formatToParts(new Date(t)).map(p=>[p.type,+p.value]));
const jour=(t=Date.now())=>{ const h=heure(t); return Date.UTC(h.year,h.month-1,h.day)/864e5; }; // numéro du jour
function minuit(t=Date.now()){ const h=heure(t); let r=t+(86400-h.hour*3600-h.minute*60-h.second)*1000; const k=heure(r).hour; if(k===23) r+=36e5; else if(k===1) r-=36e5; return r-t; } // 23 et 1 : changement d'heure
const dans=()=>{ const m=Math.ceil(minuit()/6e4); return m>=60?Math.floor(m/60)+' h':m+' min'; };
const date=j=>{ const d=new Date(j*864e5), z=n=>String(n).padStart(2,'0'); return z(d.getUTCDate())+'/'+z(d.getUTCMonth()+1); };

/* ---------- Hasard à graine : même texte, mêmes tirages, sur tous les appareils ---------- */
function alea(texte){ let h=2166136261; for(const c of 'nuit-blanche-defi:'+texte) h=Math.imul(h^c.codePointAt(0),16777619);
  const r=()=>{ h=h+0x6D2B79F5|0; let t=Math.imul(h^h>>>15,1|h); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const n=k=>Math.floor(r()*k); return {n,mel:l=>{ l=[...l]; for(let i=l.length;i>1;){ const j=n(i--); [l[i],l[j]]=[l[j],l[i]]; } return l; }}; }
// Le j-ième élément d'une liste de n. Chaque tour rebat les deux moitiés séparément : au moins n/2 tirages avant de revoir le même.
function piocher(nomListe,n,j){ const base=alea('base'+nomListe).mel(Array(n).keys()), t=Math.floor(j/n), m=n>>1, r=alea(nomListe+t); return [...r.mel(base.slice(0,m)),...r.mel(base.slice(m))][j%n]; }

const MOTS_ORDRE=[['Un animal','girafe,tortue,cheval,souris,dauphin,renard,mouton,requin,escargot,papillon,castor,hamster,crocodile,perroquet'],['Ça se mange','fromage,banane,tomate,biscuit,chocolat,carotte,citron,fraise,raclette,croissant,poivron,moutarde'],['Un objet','guitare,fauteuil,marteau,lunettes,valise,ciseaux,bouteille,parapluie,miroir,bougie,tambour'],['Un endroit','piscine,montagne,jardin,cuisine,cascade,village,prison'],['Un métier','pompier,boulanger,facteur,plombier,coiffeur,danseur']].flatMap(([t,l])=>l.split(',').map(m=>[t,m.toUpperCase()]));
const maj=t=>t[0].toUpperCase()+t.slice(1), annee=q=>/année/.test(q), nb=(q,n)=>annee(q)?String(n):n.toLocaleString('fr');
const btn=(v,t,c='',plus='')=>`<button data-defi="${v}" class="${c}" ${plus}>${t}</button>`;

/* ---------- Les 8 sortes d'étapes ----------
   n questions de T secondes (g : part du temps sans perte de points) ; faire : contenu ; note : justesse de 0 à 1 ; fini : réponse complète ; vue(x,s,rev) ; dit : la bonne réponse */
const choix=(x,s,rev)=>`<div class="choix">${x.o.map((o,i)=>btn('c'+i,esc(o),rev?(i===x.b?'bon':s.c===i?'faux':''):'',rev?'disabled style="opacity:1"':'')).join('')}</div>`;
const choisir=(s,v,x)=>{ const i=+v.slice(1); if(v[0]==='c'&&i>=0&&i<x.o.length) s.c=i; };
const TYPES={
 quiz:{ico:'🧠',nom:'Quiz éclair',txt:'4 questions, réponds vite et bien.',n:4,T:12,g:.25,liste:()=>QUIZ.length,
  faire:(i,r)=>{ const q=QUIZ[i], o=r.mel([1,2,3,4]); return {t:q[0],o:o.map(k=>q[k]),b:o.indexOf(1)}; }, geste:choisir, fini:(x,s)=>s.c!==undefined, note:(x,s)=>+(s.c===x.b), vue:(x,s,rev)=>`<h2>${esc(x.t)}</h2>`+choix(x,s,rev), dit:x=>x.o[x.b]},
 emojis:{ico:'🍿',nom:'Devine en émojis',txt:'3 films, dessins animés ou jeux à reconnaître.',n:3,T:12,g:.25,liste:()=>EMO.length,
  faire:(i,r)=>{ const faux=r.mel(Array(EMO.length).keys()).filter(k=>k!==i).slice(0,3), o=r.mel([i,...faux]); return {t:EMO[i][0],o:o.map(k=>maj(EMO[k][1])),b:o.indexOf(i)}; }, geste:choisir, fini:(x,s)=>s.c!==undefined, note:(x,s)=>+(s.c===x.b), vue:(x,s,rev)=>`<div class="gros centre">${x.t}</div>`+choix(x,s,rev), dit:x=>x.o[x.b]},
 calcul:{ico:'🧮',nom:'Calcul turbo',txt:'8 calculs à la suite, 36 secondes en tout.',n:1,T:36,g:.35,
  faire:(i,r)=>{ const g=1+r.n(1e9); return {l:[...Array(8).keys()].map(k=>calcul(g+k*7919))}; }, geste:(s,v,x)=>{ s.l??=[]; const q=x.l[s.l.length], i=+v.slice(1); if(q&&v[0]==='c'&&i>=0&&i<4) s.l.push(q.c[i]===q.v?1:0); }, fini:(x,s)=>s.l?.length===8, note:(x,s)=>(s.l||[]).filter(Boolean).length/8,
  vue:(x,s,rev)=>{ const l=s.l||[], q=x.l[l.length]; return `<p class="centre defi-pts" aria-label="${l.filter(Boolean).length} bonnes réponses">${x.l.map((_,i)=>i<l.length?(l[i]?'🟩':'🟥'):'⬜').join('')}</p>`+(rev||!q?'':`<div class="gros centre">${q.t}</div><div class="choix defi-grand">${q.c.map((c,i)=>btn('c'+i,c)).join('')}</div>`); }, dit:(x,s)=>(s.l||[]).filter(Boolean).length+' sur 8'},
 mot:{ico:'🔎',nom:'Mot mystère',txt:'Un mot de 5 lettres en 6 essais. Vert : bien placée. Jaune : ailleurs dans le mot.',n:1,T:75,g:.35,liste:()=>MOTS5.length,
  faire:i=>({m:MOTS5[i]}), ecrit:(s,t)=>{ const m=norme5(t); if(m.length!==5) return 'Il faut 5 lettres.'; (s.l??=[]).push(m); }, fini:(x,s)=>!!s.l&&(s.l.length>5||s.l.includes(x.m)),
  note:(x,s)=>{ const l=s.l||[], i=l.indexOf(x.m); return i>=0?[1,1,.95,.85,.75,.65][i]:.08*Math.max(0,...l.map(e=>couleurs(e,x.m).filter(c=>c===2).length)); },
  vue:(x,s,rev)=>(rev?'':formule('Mot de 5 lettres',5,'text'))+`<div class="mots">${[0,1,2,3,4,5].map(k=>{ const e=(s.l||[])[k], c=e?couleurs(e,x.m):[]; return [0,1,2,3,4].map(j=>`<i class="k${e?c[j]:''}">${e?e[j].toUpperCase():''}</i>`).join(''); }).join('')}</div>`, dit:x=>x.m.toUpperCase()},
 combien:{ico:'🎯',nom:'Combien ?',txt:'2 questions : plus tu es près, plus tu marques.',n:2,T:18,g:.45,liste:()=>COMBIEN.length,
  faire:i=>({t:COMBIEN[i][0],b:COMBIEN[i][1]}), ecrit:(s,t)=>{ const v=t.replace(/,.*$/,'').replace(/\D/g,''); if(!v) return 'Écris un nombre.'; s.v=+v; }, fini:(x,s)=>s.v!==undefined,
  note:(x,s)=>s.v===undefined?0:Math.max(0,1-(annee(x.t)?Math.abs(s.v-x.b)/50:s.v>0?Math.abs(Math.log(s.v/x.b))/Math.log(3):1)),
  vue:(x,s,rev)=>`<h2>${esc(x.t)}</h2>`+(rev?`<p class="centre">${s.v===undefined?'Pas de réponse':'Toi : '+nb(x.t,s.v)}</p>`:formule('Ton nombre',9,'numeric')), dit:x=>nb(x.t,x.b)},
 frappe:{ico:'⌨️',nom:'Course de frappe',txt:'Recopie la phrase. Accents et majuscules pas obligatoires.',n:1,T:40,g:.35,liste:()=>PHRASES.length,
  faire:i=>({t:PHRASES[i]}), fini:(x,s)=>juste(s.x||'',x.t)===x.t.length, note:(x,s)=>{ const k=juste(s.x||'',x.t)/x.t.length; return k===1?1:k*.6; },
  vue:(x,s,rev)=>`<div class="phrase carte" id="defi-ph">${phrase(x,s)}</div>`+(rev?'':`<input id="defi-frappe" value="${esc(s.x||'')}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Écris ici…" aria-label="Recopie la phrase">`), dit:(x,s)=>Math.floor(juste(s.x||'',x.t)/x.t.length*100)+' % recopié'},
 cases:{ico:'🔲',nom:'Mémoire',txt:'Des cases s’allument 2 secondes : retrouve-les. 3 grilles.',n:3,T:10,g:.45,montre:2200,
  faire:(i,r,q)=>({b:r.mel(Array(16).keys()).slice(0,4+q).sort((a,b)=>a-b)}), geste:(s,v,x)=>{ const i=+v.slice(1); s.l??=[]; if(v[0]==='c'&&i>=0&&i<16&&s.l.length<x.b.length&&!s.l.includes(i)) s.l.push(i); }, fini:(x,s)=>s.l?.length===x.b.length,
  note:(x,s)=>{ const k=(s.l||[]).filter(i=>x.b.includes(i)).length; return k===x.b.length?1:.6*Math.max(0,k-1)/(x.b.length-1); },
  vue:(x,s,rev,cache)=>`<h2 class="centre">${rev?'Voilà la grille':cache?'Regarde bien…':'À toi : '+(x.b.length-(s.l||[]).length)+' à trouver'}</h2><div class="defi-cases">${[...Array(16).keys()].map(i=>{ const b=x.b.includes(i), m=(s.l||[]).includes(i); return btn('c'+i,rev&&m&&!b?'✕':m&&b?'✓':'',cache?(b?'defi-lum':''):m?(b?'bon':'faux'):rev&&b?'defi-lum':'',`${rev||cache||m?'disabled':''} aria-label="Case ${i+1}${cache&&b?' allumée':''}"`); }).join('')}</div>`, dit:(x,s)=>(s.l||[]).filter(i=>x.b.includes(i)).length+' sur '+x.b.length},
 ordre:{ico:'🔤',nom:'Lettres mélangées',txt:'2 mots à remettre dans l’ordre.',n:2,T:25,g:.3,liste:()=>MOTS_ORDRE.length,
  faire:(i,r)=>{ const [t,m]=MOTS_ORDRE[i]; let l=r.mel(m); for(let k=0;k<20&&l.join('')===m;k++) l=r.mel(m); return {t,m,l}; },
  geste:(s,v,x)=>{ s.l??=[]; if(v==='gomme') s.l.pop(); else if(v==='vider') s.l=[]; else { const i=+v.slice(1); if(v[0]!=='c'||!(i>=0&&i<x.l.length)||s.l.includes(i)) return; s.l.push(i); if(s.l.length===x.l.length&&s.l.map(k=>x.l[k]).join('')!==x.m){ s.l=[]; return 'Pas encore, essaie un autre ordre.'; } } },
  fini:(x,s)=>s.l?.length===x.l.length, note:(x,s)=>+(s.l?.length===x.l.length),
  vue:(x,s,rev)=>`<h2 class="centre">${x.t}</h2><div class="defi-mot" aria-label="Ton mot">${x.l.map((_,k)=>`<i>${rev?x.m[k]:x.l[s.l?.[k]]??''}</i>`).join('')}</div>`+(rev?'':`<div class="defi-lettres">${x.l.map((c,i)=>btn('c'+i,c,'',(s.l||[]).includes(i)?'disabled':'')).join('')}</div><div class="choix defi-bas">${btn('gomme','⌫ Effacer')}${btn('vider','↺ Tout')}</div>`), dit:x=>x.m}
};
const formule=(t,max,mode)=>`<form class="ligne" id="defi-form"><input id="defi-rep" maxlength="${max}" inputmode="${mode}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="${t}" aria-label="${t}"><button class="pri">OK</button></form>`;
const phrase=(x,s)=>{ const v=s.x||'', n=juste(v,x.t); return `<b>${esc(x.t.slice(0,n))}</b>`+(n<v.length?`<u>${esc(x.t.slice(n,n+1))}</u>`+esc(x.t.slice(n+1)):esc(x.t.slice(n))); };

/* ---------- Le programme d'un jour : 5 sortes sur 8, différentes de la veille ---------- */
const DEBUT=20454, LIBRES=['quiz','emojis','calcul','combien','frappe','cases']; // 20454 : 1er janvier 2026
function programme(j){ const n=((j-DEBUT)%36500+36500)%36500, vu={}; let veille='', l;
  for(let i=0;i<=n;i++){ if(i) for(const t of l) vu[t]=(vu[t]||0)+1; const r=alea('jour'+i); let c; do{ l=r.mel([r.n(2)?'mot':'ordre',...r.mel(LIBRES).slice(0,4)]); c=[...l].sort().join(); }while(c===veille); veille=c; }
  return l.map(ty=>{ const T=TYPES[ty], deja=(vu[ty]||0)*T.n; return {ty,x:[...Array(T.n).keys()].map(q=>T.faire(T.liste?piocher(ty,T.liste(),deja+q):0,alea(ty+j+'/'+q),q))}; }); }
let garde; const defi=j=>garde?.j===j?garde.p:(garde={j,p:programme(j)}).p;

/* ---------- Sauvegarde : {j:{jour:score}, best, r:{d,p,e} dernier résultat, cur: essai en cours} ---------- */
let memoire=null; // seulement si l'appareil refuse d'enregistrer
const entier=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b, cinq=(l,f)=>Array.isArray(l)&&l.length===5&&l.every(f);
function lire(){ let o=memoire; if(!o) try{ o=JSON.parse(localStorage.getItem('nb-defi')); }catch{} const s={j:{},best:0};
  if(o&&typeof o==='object'){ if(o.j&&typeof o.j==='object') for(const k in o.j) if(/^\d{5}$/.test(k)&&entier(o.j[k],0,1000)) s.j[k]=o.j[k];
    s.best=Math.max(entier(o.best,0,1000)?o.best:0,...Object.values(s.j)); const bon=x=>x&&entier(x.d,0,99999)&&cinq(x.p,v=>Number.isFinite(v)&&v>=0&&v<=201)&&cinq(x.e,v=>typeof v==='string'&&/^[012]{0,5}$/.test(v));
    if(bon(o.r)) s.r=o.r; const c=o.cur; if(bon(c)&&entier(c.i,0,5)&&entier(c.q,0,4)&&Number.isFinite(c.t)&&c.s&&typeof c.s==='object') s.cur=saine(c); }
  return s; }
function saine(c){ const s={}, o=c.s; if(entier(o.c,0,3)) s.c=o.c; if(Number.isFinite(o.v)) s.v=o.v; if(typeof o.x==='string') s.x=o.x.slice(0,120); if(Array.isArray(o.l)&&o.l.length<17&&o.l.every(v=>entier(v,0,15)||/^[a-z]{5}$/.test(v))) s.l=o.l; return {...c,s}; }
function ecrire(s){ const k=Object.keys(s.j).sort(); while(k.length>400) delete s.j[k.shift()]; try{ localStorage.setItem('nb-defi',JSON.stringify(s)); memoire=null; }catch{ memoire=s; } }
const total=p=>Math.min(1000,p.reduce((a,v)=>a+Math.round(v),0));
function enregistrer(c){ const s=lire(); let premier=false; if(s.j[c.d]===undefined){ premier=true; s.j[c.d]=total(c.p); s.best=Math.max(s.best,s.j[c.d]); s.r={d:c.d,p:c.p.map(v=>Math.round(v)),e:c.e}; } delete s.cur; ecrire(s); return premier; }
function etat(){ let s=lire(); if(s.cur&&s.cur.d!==jour()&&!(R&&!R.ent&&R.d===s.cur.d)){ enregistrer(s.cur); s=lire(); } return s; } // essai laissé en plan hier : on garde ce qui était fait
function serie(s,j=jour()){ let n=0; if(s.j[j]===undefined) j--; while(s.j[j]!==undefined){ n++; j--; } return n; }

/* ---------- Déroulement ---------- */
let R=null, rev=null, avis='', ecran='';
const clore=()=>{ rev=null; avis=''; };
const etape=()=>defi(R.d)[R.i], ecoule=()=>Math.max(0,Date.now()-R.t)-(TYPES[etape().ty].montre||0);
function noter(){ if(R.ent) return; const s=lire(); if(s.j[R.d]!==undefined) return; const {d,i,q,t,s:x,p,e}=R; s.cur={d,i,q,t,s:x,p,e}; ecrire(s); }
function rattraper(){ if(R.ent) return; const c=lire().cur; if(c&&c.d===R.d&&(c.i>R.i||c.i===R.i&&c.q>R.q)) Object.assign(R,c); } // un autre onglet a avancé
function commencer(ent){ const s=etat(), j=jour(); clore(); if(!ent&&s.j[j]!==undefined) return resultat();
  R=!ent&&s.cur?{...s.cur}:{d:j,i:0,q:0,t:0,s:{},p:[0,0,0,0,0],e:['','','','',''],ent}; if(R.i>4) return finir();
  const T=TYPES[etape().ty], l=R.s.l; if(R.q>=T.n) R.q=0; if(l?.some(v=>(typeof v==='string')!==(etape().ty==='mot'))) R.s={}; // sauvegarde abîmée
  if(R.t) jouer(); else if(R.q) question(); else annonce(); }
function annonce(){ rattraper(); if(R.i>4) return finir(); if(R.q||R.t) return R.t?jouer():question(); ecran='annonce'; const T=TYPES[etape().ty];
  montrer(`<div class="carte centre defi-pile">${R.i?`<p>Étape précédente : <b class="defi-or">+${Math.round(R.p[R.i-1])}</b></p>`:''}<div class="gros">${T.ico}</div><h2>${T.nom}</h2><p>${T.txt}</p>${btn('go','C’est parti','pri large')}</div>`); }
function question(){ rattraper(); if(R.i>4) return finir(); if(!R.t){ R.t=Date.now(); R.s={}; noter(); } jouer(); }
function jouer(){ ecran='jeu'; dessiner(); battre(); }
function dessiner(){ const e=etape(), T=TYPES[e.ty], k=rev?rev.q:R.q; if(rev) return; const cache=!!T.montre&&ecoule()<0; R.cache=cache;
  montrer(`<div class="barre"><i id="defi-temps"></i></div>`+(T.n>1?`<p>${k+1} sur ${T.n}</p>`:'')+T.vue(e.x[k],R.s,false,cache)+`<p class="centre defi-avis" role="status">${avis}</p>`); }
function repondre(){ const e=etape(), T=TYPES[e.ty], x=e.x[R.q], s=R.s, n=Math.max(0,Math.min(1,T.note(x,s))), fini=T.fini(x,s), reste=fini?Math.max(0,Math.min(1,(T.T-ecoule()/1000)/(T.T*(1-T.g)))):0;
  const pts=200/T.n*n*(.6+.4*reste), i=R.i; R.p[i]=Math.min(200,R.p[i]+pts); if(T.n>1) R.e[i]+=n>.94?2:n>.3?1:0; avis='';
  if(++R.q>=T.n){ R.q=0; R.i++; } R.t=0; R.s={}; noter();
  rev={fin:Date.now()+(T.n>1&&e.ty!=='combien'&&n===1?1000:2300)}; ecran='rev';
  montrer(`${T.vue(x,s,true,false)}<div class="carte centre" role="status"><h2>${n===1?'✅ Bravo !':n>.3?'👍 Pas mal':fini?'❌ Raté':'⏱️ Temps écoulé'}</h2><p>${n===1&&e.ty!=='mot'&&e.ty!=='combien'?'':`${T.vue===TYPES.calcul.vue||T.montre||e.ty==='frappe'?'Résultat':'Réponse'} : <b>${esc(T.dit(x,s))}</b> · `}<b class="defi-or">+${Math.round(pts)}</b></p></div>`); }
function suite(){ rev=null; if(R.i>4) finir(); else if(R.q) question(); else annonce(); }
function finir(){ const r=R; R=null; clore(); if(r.ent) return resultat(r);
  if(enregistrer(r)) try{ if(typeof JEUX_PROFIL!=='undefined') JEUX_PROFIL?.xp?.(Math.max(5,Math.round(total(r.p)/20)),'Défi du jour'); }catch{}
  resultat(null,r.d); }
const carres=(ty,p,e)=>TYPES[ty].n>1?[...e].map(c=>'🟥🟨🟩'.match(/./gu)[c]).join(''):'🟩'.repeat(Math.round(p/40))+'⬜'.repeat(5-Math.round(p/40));
const lignes=r=>defi(r.d).map((e,i)=>TYPES[e.ty].ico+' '+carres(e.ty,r.p[i],r.e[i]));
let vuJ=0; // jour affiché (un essai peut finir après minuit)
function bilan(j=jour()){ const s=etat(), r=s.r?.d===j?s.r:null; return {s,j,r,sc:s.j[j]}; }
function texte(){ const {s,r,sc,j}=bilan(vuJ), n=serie(s,j); return `🌙 Nuit blanche, défi du jour ${date(j)}\n${sc} / 1000${n>1?' · 🔥 '+n+' jours':''}\n${r?lignes(r).join('\n')+'\n':''}Tu fais mieux ? ${location.origin+location.pathname}`; }
function resultat(ent,j=jour()){ ecran='resultat'; vuJ=j; const {s,r,sc}=bilan(j), v=ent||r, n=serie(s,j), pts=ent?total(ent.p):sc; if(pts===undefined) return accueil();
  const sept=[6,5,4,3,2,1,0].map(k=>j-k);
  montrer(`<div class="carte centre defi-pile"><p>${ent?'Entraînement (ton score du jour ne change pas)':'Ton score du jour'}</p><div class="gros"><b class="defi-or">${pts}</b> <small class="defi-mille">/ 1000</small></div>
   ${v?`<div class="defi-lignes">${lignes(v).map((l,i)=>`<div><span>${l}</span><b>${Math.round(v.p[i])}</b></div>`).join('')}</div>`:''}</div>
   ${sc===undefined||ent?'':btn('envoyer','📤 Envoyer mon score','pri large')}<div id="defi-copie" role="status"></div>
   <div class="defi-deux"><div class="carte centre"><div class="defi-chiffre">🔥 ${n}</div><p>jour${n>1?'s':''} d’affilée</p></div><div class="carte centre"><div class="defi-chiffre">🏆 ${s.best}</div><p>meilleur score</p></div></div>
   <div class="carte"><p>Tes 7 derniers jours</p><div class="defi-sept">${sept.map(k=>{ const p=s.j[k]; return `<div aria-label="${date(k)} : ${p===undefined?'pas joué':p+' points'}"><span>${p??'–'}</span><div><i style="height:${p===undefined?0:Math.max(3,p/10)}%" class="${k===j?'defi-auj':''}"></i></div><small>${'DLMMJVS'[new Date(k*864e5).getUTCDay()]}</small></div>`; }).join('')}</div></div>
   ${sc===undefined?'':`<p class="centre">Prochain défi dans ${dans()}.</p>`}${btn('entrainer',ent?'🔁 Encore un entraînement':'🔁 Refaire pour s’entraîner','large')}${btn('fermer','Retour à l’accueil','large')}`); }
async function partager(){ const t=texte(), z=$('defi-copie');
  if(navigator.share&&matchMedia('(pointer:coarse)').matches) try{ return await navigator.share({text:t}); }catch(e){ if(e.name==='AbortError') return; }
  let ok=false; try{ await navigator.clipboard.writeText(t); ok=true; }catch{}
  if(!z.isConnected) return; if(ok){ z.innerHTML='<p class="centre defi-ok">✅ Score copié ! Colle-le dans ta conversation.</p>'; return; }
  z.innerHTML='<p class="centre"></p><textarea readonly rows="8" aria-label="Ton score à copier"></textarea>'; const a=z.lastChild; a.value=t; a.focus(); a.select(); try{ ok=document.execCommand('copy'); }catch{}
  z.firstChild.textContent=ok?'✅ Score copié ! Colle-le dans ta conversation.':'Copie ce texte (appui long, puis Copier) :'; }

/* ---------- Écran ---------- */
const st=document.createElement('style'); st.textContent=`
#defi-ecran{position:fixed;inset:0;z-index:10;overflow-y:auto;overscroll-behavior:contain;background:var(--f);padding:12px 14px calc(24px + env(safe-area-inset-bottom))}#defi-ecran>*{max-width:560px;margin-inline:auto}
#defi-ecran header button{min-height:44px}#defi-corps{display:grid;gap:12px}#defi-corps>*{min-width:0}.defi-pile{display:grid;gap:12px}.defi-or{color:var(--j)}.defi-mille{font-size:1.2rem;color:var(--g)}.defi-avis{min-height:1.4em;color:var(--j)}.defi-ok{color:var(--v)}.defi-pts{letter-spacing:.1em}.defi-grand button{font-size:1.6rem}.defi-bas button{min-height:48px}
.defi-cases{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:360px;width:100%;margin:auto}.defi-cases button{aspect-ratio:1;padding:0;font-size:1.6rem}.defi-cases button:disabled{opacity:1}.defi-cases .defi-lum{background:var(--j)}
.defi-mot,.defi-lettres{display:flex;gap:5px;justify-content:center}.defi-mot i{flex:0 1 44px;min-width:0;height:50px;display:grid;place-items:center;font:750 1.4rem system-ui;background:var(--c);border-bottom:3px solid var(--j);border-radius:8px}.defi-lettres{flex-wrap:wrap;gap:9px;max-width:330px;margin:14px auto}.defi-lettres button{width:56px;height:56px;padding:0;font-size:1.5rem}
.defi-lignes>div{display:flex;justify-content:space-between;padding:4px 0;letter-spacing:.06em}.defi-deux{display:grid;grid-template-columns:1fr 1fr;gap:10px}.defi-chiffre{font-size:1.5rem;font-weight:750}
.defi-sept{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:10px;text-align:center;font-size:.85rem}.defi-sept>div>div{height:80px;display:flex;align-items:flex-end}.defi-sept i{display:block;width:100%;background:var(--b);border-radius:5px 5px 0 0}.defi-sept .defi-auj{background:var(--j)}.defi-sept small{color:var(--g)}
#defi-copie textarea{width:100%;font:inherit;font-size:.95rem;color:var(--t);background:#100e2b;border:2px solid var(--c2);border-radius:14px;padding:10px;margin-top:8px}
#accueil #defi-carte{gap:8px;padding:14px 18px}#defi-carte p{font-size:.95rem}#defi-carte button{min-height:46px}.defi-salon{font-size:.9rem;min-height:44px;padding:9px 14px}
@media(prefers-reduced-motion:reduce){#defi-temps{transition:none}}`; document.head.append(st);
const E=document.createElement('section'); E.id='defi-ecran'; E.hidden=true; E.setAttribute('aria-label','Défi du jour'); E.innerHTML='<header><button data-defi="fermer">← Accueil</button><b id="defi-titre"></b></header><main id="defi-corps"></main>'; document.body.append(E);
const carte=document.createElement('div'); carte.className='carte'; carte.id='defi-carte'; $('accueil').append(carte); // tout en bas : ne gêne ni la création, ni une invitation
function montrer(h){ const f=document.activeElement?.dataset?.defi, c=$('defi-corps'), sais=c.querySelector('#defi-rep')?.value, change=montrer.e!==ecran; c.innerHTML=h; montrer.e=ecran;
  $('defi-titre').textContent=R?(R.ent?'Entraînement · ':'')+(ecran==='rev'?Math.round(R.p.reduce((a,v)=>a+v,0))+' points':'Étape '+(R.i+1)+' sur 5'):'📅 Défi du '+date(jour());
  const i=c.querySelector('input'); if(i){ if(sais&&avis&&!i.value) i.value=sais; i.focus(); } else if(f) c.querySelector(`[data-defi="${f}"]`)?.focus(); else if(change&&matchMedia('(pointer:fine)').matches) c.querySelector('.pri')?.focus(); if(change) E.scrollTop=0; }
function accueil(){ ecran='debut'; R=null; clore(); const s=etat(); montrer(`<div class="carte centre defi-pile"><div class="gros">📅</div><h2>Le défi du jour</h2><p>5 petites épreuves, 2 à 3 minutes. Aujourd’hui, tout le monde a exactement les mêmes.</p><div class="gros">${defi(jour()).map(e=>TYPES[e.ty].ico).join(' ')}</div><p>Un seul essai compte. Réponds juste, et vite !</p>${btn('commencer',s.cur?'Continuer':'Commencer','pri large')}</div>`); }
function rendreCarte(){ const s=etat(), j=jour(), sc=s.j[j], n=serie(s), h=sc!==undefined?`<b>📅 Défi du jour</b><p>Déjà fait : <b class="defi-or">${sc} / 1000</b>, reviens demain dans ${dans()}${n>1?` · 🔥 ${n} jours`:''}</p>${btn('ouvrir','Voir et envoyer mon score')}`:
   `<b>📅 Défi du jour</b><p>${s.cur?`Commencé : étape ${s.cur.i+1} sur 5.`:n?`🔥 ${n} jour${n>1?'s':''} d’affilée, continue ta série !`:'5 épreuves en 2 à 3 minutes, tout seul. Les mêmes pour tout le monde.'}</p>${btn('ouvrir',s.cur?'Continuer le défi':'Relever le défi')}`;
  if(carte.h!==h) carte.innerHTML=carte.h=h; }
const inerte=o=>{ $('accueil').inert=$('salon').inert=o; };
function ouvrir(){ if(!E.hidden) return; E.hidden=false; inerte(true); try{ if(!history.state?.defi) history.pushState({defi:1},''); }catch{} // le bouton Retour du téléphone ramène à l'accueil
  const s=etat(); if(s.j[jour()]!==undefined) resultat(); else if(s.cur) commencer(false); else accueil(); }
function fermer(retour){ if(E.hidden) return; E.hidden=true; inerte(false); R=null; clore(); $('defi-corps').innerHTML=''; rendreCarte(); if(!retour) try{ if(history.state?.defi) history.back(); }catch{} if($('salon').hidden) carte.querySelector('button')?.focus({preventScroll:true}); }
addEventListener('popstate',()=>fermer(true));

/* ---------- Gestes ---------- */
function apres(a){ avis=a||''; noter(); const e=etape(), T=TYPES[e.ty]; if(T.fini(e.x[R.q],R.s)) repondre(); else dessiner(); }
const enJeu=()=>!E.hidden&&R&&ecran==='jeu';
function geste(v){ if(!enJeu()) return; const e=etape(), T=TYPES[e.ty]; if(!T.geste||T.montre&&ecoule()<0) return; if(ecoule()>=T.T*1000) return repondre(); apres(T.geste(R.s,v,e.x[R.q])); }
document.addEventListener('click',e=>{ const b=e.target.closest?.('[data-defi]'); if(!b||b.disabled) return; const v=b.dataset.defi;
  if(v==='ouvrir') ouvrir(); else if(v==='fermer') fermer(); else if(v==='commencer') commencer(false); else if(v==='entrainer') commencer(true); else if(v==='go'){ if(R&&ecran==='annonce') question(); } else if(v==='envoyer') partager(); else if(v==='salon') montrerSalon(); else geste(v); });
E.addEventListener('submit',e=>{ e.preventDefault(); if(!enJeu()) return; const et=etape(), T=TYPES[et.ty]; if(!T.ecrit) return; if(ecoule()>=T.T*1000) return repondre(); apres(T.ecrit(R.s,$('defi-rep').value)); });
E.addEventListener('input',e=>{ if(e.target.id!=='defi-frappe'||!enJeu()) return; let v=e.target.value.slice(0,120); if(v.length-(R.s.x||'').length>15) v=R.s.x||''; if(v!==e.target.value) e.target.value=v; R.s.x=v; noter(); const x=etape().x[R.q]; if(TYPES.frappe.fini(x,R.s)) repondre(); else $('defi-ph').innerHTML=phrase(x,R.s); });
document.addEventListener('keydown',e=>{ if(!enJeu()||e.ctrlKey||e.altKey||e.metaKey||e.repeat||/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; const {ty,x}=etape();
  if(ty==='ordre'){ if(e.key==='Backspace') return geste('gomme'); const c=e.key.toUpperCase(), i=x[R.q].l.findIndex((l,k)=>l===c&&!(R.s.l||[]).includes(k)); if(i>=0) geste('c'+i); }
  else if((ty==='quiz'||ty==='emojis'||ty==='calcul')&&/^[1-4]$/.test(e.key)) geste('c'+(e.key-1)); });
function battre(){ if(E.hidden||!R) return; if(rev){ if(Date.now()>=rev.fin) suite(); return; } if(ecran!=='jeu') return; const T=TYPES[etape().ty], t=ecoule()/1000;
  if(t>=T.T) return repondre(); if(R.cache&&t>=0) dessiner(); const b=$('defi-temps'); if(b) b.style.width=Math.min(100,(1-t/T.T)*100)+'%'; }
setInterval(battre,100); setInterval(()=>{ if(E.hidden&&!$('accueil').hidden) rendreCarte(); },5000);

/* ---------- Dans un salon : montrer son score du jour dans le chat ---------- */
let montre='';
const avant=vueMenu; vueMenu=()=>{ const v=avant(), s=lire(), j=jour(), sc=s.j[j]; return sc===undefined||actifs().length<2?v:{...v,defi:btn('salon',montre===j+code?'✅ Score du jour envoyé dans le chat':`📅 Montrer mon défi du jour aux autres (${sc} / 1000)`,'defi-salon large',montre===j+code?'disabled':'')}; };
function montrerSalon(){ const {s,j,r,sc}=bilan(), n=serie(s); if(sc===undefined||montre===j+code) return; if(ws?.readyState!==1){ $('net').textContent='Pas de connexion, réessaie dans un instant.'; return; }
  const x=`📅 Mon défi du jour : ${sc} / 1000${n>1?' 🔥 '+n:''}${r?' '+lignes(r).join(' '):''}`.slice(0,200); montre=j+code; message('',x,true); envoyer({ty:'c',x}); rendre(); }

rendreCarte(); carte.essai={programme,piocher,jour,minuit,TYPES,MOTS_ORDRE,texte,lire,serie,etape:()=>R&&{...R,...etape(),x:etape().x[R.q]},rev:()=>rev}; // pour les essais
})();
