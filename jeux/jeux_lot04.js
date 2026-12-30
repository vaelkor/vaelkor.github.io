'use strict';
// Lot 04 : 20 jeux « Maths et logique rapides ». Tout est dans une fonction auto-appelée : aucune variable globale créée.
(()=>{
/* ---------- Petits outils ---------- */
const R=(a,b)=>a+hasard(b-a+1);
const graine=s=>{ let g=Math.abs(Math.floor(s))%2147483646+1; return ()=>(g=g*48271%2147483647)/2147483647; };
const RI=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const melR=(r,l)=>{ l=[...l]; for(let i=l.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [l[i],l[j]]=[l[j],l[i]]; } return l; };
const fr=n=>String(n).replace('.',',').replace('-','−');
const lireNb=x=>{ const s=String(x??'').slice(0,40).trim().replace(/[\s€%]/g,'').replace(/[−–]/g,'-').replace(',','.'); return /^-?\d+(\.\d+)?$/.test(s)?+s:NaN; };
const ok=i=>S.j[i]&&!S.j[i].abs;
const pgcd=(a,b)=>b?pgcd(b,a%b):a;
const premier=n=>{ if(n<2) return false; for(let d=2;d*d<=n;d++) if(n%d===0) return false; return true; };
const carre=n=>n>=0&&Number.isInteger(Math.sqrt(n));
const sommeChiffres=n=>[...String(n)].reduce((s,c)=>s+ +c,0);
const FR=(n,d)=>`<span class="a4fr"><b>${n}</b><i>${d}</i></span>`;
/* Des valeurs proches (pièges) toutes différentes de v */
function voisinsDe(v,n,min=0){ const c=new Set(); let k=0; while(c.size<n&&k++<300){ const x=v+auPif([-10,-3,-2,-1,1,2,3,5,-5,10,4,-4]); if(x!==v&&x>=min) c.add(x); } for(let d=1;c.size<n;d++) c.add(v+d); return [...c]; }
/* 4 choix : la bonne réponse v, les pièges « extra » d'abord, puis des voisins */
function opts(v,extra=[],min=0){ const s=new Set([v]); for(const x of melange(extra)) if(x>=min&&s.size<4) s.add(x); for(const x of voisinsDe(v,6,min)) if(s.size<4) s.add(x); const c=melange([...s]); return {c,b:c.indexOf(v)}; }
const bouton=(a,t,cl='',st='')=>`<button data-a='${JSON.stringify(a)}' class="${cl}" ${st?`style="${st}"`:''}>${t}</button>`;

/* QCM maison : comme qcm, avec une explication (ex) à la correction */
const qcm4=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.c=o.gen(e); phase('q',o.duree); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.c.c.length) return; e.r[p]=a.c; if(a.c===e.c.b){ e.w[p]=Math.round(40+60*Math.max(0,S.fin-Date.now())/o.duree); gagner(p,e.w[p]); } if(tous(e.r)) phase('rep',o.pause||4500); },
 fin(e){ if(S.p==='q') phase('rep',o.pause||4500); else if(++e.i<o.n) this.tour(e); else terminer(); },
 vue(e){ const {q,c,b,ex}=e.c, r=S.p==='rep', m=e.r[moi], bt=c.map((x,i)=>`<button data-a='{"c":${i}}' ${r||m!==undefined?'disabled style="opacity:1"':''} class="${r&&i===b?'bon plein':m===i?(r?'faux plein':'sel'):''}">${x}</button>`);
  return {a:`<p class="centre">${e.i+1} sur ${o.n}</p><div class="carte centre">${q}</div>`,b:`<div class="choix">${bt.join('')}</div>`,
   d:r?(ex?`<p class="centre">💡 ${ex}</p>`:'')+(S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+(+e.w[i]):'❌')).join('')||'<p class="centre">Personne n’a répondu !</p>'):m!==undefined?attente(e):''}; }});
const qcmR=p=>(e,c,t)=>{ if(S.p!=='q'||!libreR(e)) return; c.a??=2500+hasard(5000); if(t>c.a) return {c:chance(p)?e.c.b:hasard(e.c.c.length)}; };

/* Réponse à taper (nombre), 3 essais, le plus rapide gagne plus */
const tapeQ=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.f={}; e.c=o.gen(e); phase('q',o.duree); },
 fait(e,p){ return e.r[p]!==undefined||(e.f[p]||0)>=3; },
 action(e,p,a){ if(S.p!=='q'||this.fait(e,p)||typeof a.x!=='string') return; const v=lireNb(a.x); if(Number.isNaN(v)) return;
  if(Math.abs(v-e.c.v)<1e-6){ e.r[p]=Math.round(40+60*Math.max(0,S.fin-Date.now())/o.duree); gagner(p,e.r[p]); } else e.f[p]=(e.f[p]||0)+1;
  if(actifs().every(i=>this.fait(e,i))) phase('rep',4500); },
 fin(e){ if(S.p==='q') phase('rep',4500); else if(++e.i<o.n) this.tour(e); else terminer(); },
 vue(e){ const r=S.p==='rep', f=e.f[moi]||0, a=`<p class="centre">${e.i+1} sur ${o.n}</p><div class="carte centre">${e.c.q}</div>`;
  if(r) return {a,b:`<h2 class="centre">Réponse : ${fr(e.c.v)}${o.unite||''}</h2>${e.c.ex?`<p class="centre">💡 ${e.c.ex}</p>`:''}`,d:S.ordre.filter(i=>e.r[i]!==undefined||e.f[i]).map(i=>rang(nom(i),e.r[i]!==undefined?'✅ +'+(+e.r[i]):'❌')).join('')||'<p class="centre">Personne n’a trouvé !</p>'};
  return {a,b:e.r[moi]!==undefined?`<h2 class="centre">✅ Bravo ! +${+e.r[moi]}</h2>`:f>=3?'<h2 class="centre">❌ Plus d’essai, attends la réponse</h2>':`${f?`<p class="centre">❌ Raté ! Encore ${3-f} essai(s)</p>`:''}${saisie(o.aide||'Ta réponse…',12,'decimal')}`,
   d:`<p class="centre">${S.ordre.filter(i=>e.r[i]!==undefined).length} sur ${actifs().length} ont trouvé</p>`}; }});
const tapeR=p=>(e,c,t)=>{ if(S.p!=='q'||e.r[moi]!==undefined||(e.f[moi]||0)>=3) return; c.a??=4000+hasard(9000); if(t<c.a) return; c.a=t+3500; return {x:String(chance(p)?e.c.v:e.c.v+auPif([-2,-1,1,2,10,-10]))}; };

/* ---------- Générateurs ---------- */
function calcDuel(niv){ let t,v; const k=hasard(niv>=2?4:3);
 if(k===0){ const a=R(12,40+niv*20), b=R(8,30+niv*15); v=a+b; t=`${a} + ${b}`; }
 else if(k===1){ const a=R(30,60+niv*25), b=R(7,a-5); v=a-b; t=`${a} − ${b}`; }
 else if(k===2){ const a=R(3,niv>=2?15:9), b=R(3,9); v=a*b; t=`${a} × ${b}`; }
 else { const a=R(2,9), b=R(2,9), c=R(2,20); v=a*b+c; t=`${a} × ${b} + ${c}`; }
 return {t,v,...opts(v,[v+10,v-10],0)}; }
function calcNiv(n){ let t,v;
 if(n===1){ if(hasard(2)){ const a=R(12,59), b=R(12,39); v=a+b; t=`${a} + ${b}`; } else { const a=R(3,9), b=R(3,9); v=a*b; t=`${a} × ${b}`; } }
 else if(n===2){ if(hasard(2)){ const a=R(13,49), b=R(3,9); v=a*b; t=`${a} × ${b}`; } else { const a=R(120,450), b=R(25,99); v=a-b; t=`${a} − ${b}`; } }
 else { if(hasard(2)){ const a=R(12,29), b=R(11,19); v=a*b; t=`${a} × ${b}`; } else { const a=R(13,25); v=a*a; t=`${a}²`; } }
 return {t,v,...opts(v,[v+10,v-10,v+1,v-1],1)}; }

/* Atteins la cible : lecture d'un calcul sans eval (chiffres, + − × ÷, parenthèses) */
function evalExpr(src,dispo){ const s=String(src).slice(0,80).replace(/[×xX*]/g,'*').replace(/[÷:/]/g,'/').replace(/[−–]/g,'-');
 if(/[^\d+\-*/()\s]/.test(s)) return {err:'Seulement des nombres, + − × ÷ et des parenthèses'};
 const tk=s.match(/\d+|[-+*/()]/g)||[]; let i=0, prof=0; const pris=[];
 const fact=()=>{ const x=tk[i++]; if(x==='('){ if(++prof>20) throw 'syntaxe'; const v=expr(); prof--; if(tk[i++]!==')') throw 'syntaxe'; return v; } if(/^\d+$/.test(x||'')){ pris.push(+x); return +x; } throw 'syntaxe'; };
 const term=()=>{ let v=fact(); while(tk[i]==='*'||tk[i]==='/'){ const o=tk[i++], w=fact(); if(o==='/'){ if(w===0) throw 'zero'; v/=w; } else v*=w; } return v; };
 const expr=()=>{ let v=term(); while(tk[i]==='+'||tk[i]==='-'){ const o=tk[i++], w=term(); v=o==='+'?v+w:v-w; } return v; };
 try{ if(!tk.length) return {err:'Écris un calcul'}; const v=expr(); if(i<tk.length) return {err:'Calcul mal écrit'};
  const reste=[...dispo]; for(const n of pris){ const k=reste.indexOf(n); if(k<0) return {err:`Le ${n} n’est pas dispo (ou déjà utilisé)`}; reste.splice(k,1); }
  if(!Number.isFinite(v)) return {err:'Calcul impossible'}; return {v}; }catch(x){ return {err:x==='zero'?'Division par zéro, interdit !':'Calcul mal écrit'}; } }
function combiner(n){ const l=melange(n).slice(0,3+hasard(n.length-2)); let v=l[0], s=String(l[0]);
 for(const x of l.slice(1)){ const c=[['+',v+x]]; if(v*x<=400) c.push(['×',v*x]); if(v-x>0) c.push(['−',v-x]); if(v%x===0&&x>1) c.push(['÷',v/x]); const [o,w]=auPif(c); s=`(${s} ${o} ${x})`; v=w; }
 return {v,s:s.replace(/^\((.*)\)$/,'$1')}; }
function tirageCible(){ for(let k=0;k<500;k++){ const n=[...Array(4)].map(()=>R(1,10)).concat(auPif([15,20,25,50])); const c=combiner(n); if(c.v>=20&&c.v<=300&&!n.includes(c.v)) return {n,cible:c.v,sol:c.s}; } return {n:[2,3,5,7,25],cible:46,sol:'25 + 7 × 3'}; }

/* Sudoku 4 x 4 : même grille pour tout le monde grâce à la graine */
const possible4=(p,i,v)=>{ const y=i>>2, x=i&3; for(let k=0;k<4;k++) if(p[y*4+k]===v||p[k*4+x]===v) return false; const by=y&2, bxx=x&2; for(const [a,b] of [[0,0],[0,1],[1,0],[1,1]]) if(p[(by+a)*4+bxx+b]===v) return false; return true; };
const compte4=p=>{ const i=p.indexOf(0); if(i<0) return 1; let n=0; for(let v=1;v<=4&&n<2;v++) if(possible4(p,i,v)){ p[i]=v; n+=compte4(p); p[i]=0; } return n; };
const conflit4=(p,i)=>{ const v=p[i]; p[i]=0; const r=!possible4(p,i,v); p[i]=v; return r; };
function sudoku4(g,trous){ const r=graine(g), base=[[0,1,2,3],[2,3,0,1],[1,0,3,2],[3,2,1,0]], ch=melR(r,[1,2,3,4]), rows=melR(r,[[0,1],[2,3]]).flatMap(b=>melR(r,b)), cols=melR(r,[[0,1],[2,3]]).flatMap(b=>melR(r,b));
 const s=[...Array(16).keys()].map(i=>ch[base[rows[i>>2]][cols[i&3]]]), p=[...s]; let n=0;
 for(const i of melR(r,[...Array(16).keys()])){ if(n>=trous) break; const t=p[i]; p[i]=0; if(compte4([...p])===1) n++; else p[i]=t; } return {p,s}; }

/* Pair ou impair : la suite d'éléments vient de la graine */
function itemParite(g,k){ const r=graine(g*7+k*7919+3), t=Math.floor(r()*4); let v,s;
 if(t===0){ v=RI(r,10,999); s=String(v); } else if(t===1){ const a=RI(r,11,99), b=RI(r,11,99); v=a+b; s=a+' + '+b; } else if(t===2){ const a=RI(r,3,19), b=RI(r,3,12); v=a*b; s=a+' × '+b; } else { const a=RI(r,40,99), b=RI(r,3,39); v=a-b; s=a+' − '+b; }
 return {s,p:v%2}; }

/* Le nombre fugitif : indices vrais pour n, partagés entre les joueurs */
function indices(n){ const l=[n%2?{k:'imp'}:{k:'pair'}]; for(const d of [3,4,5,6,7,9]) l.push({k:n%d?'nmul':'mul',d});
 for(let q=0;q<3;q++){ const b=R(5,95); if(b!==n) l.push(n>b?{k:'sup',d:b}:{k:'inf',d:b}); }
 l.push({k:'uni',d:n%10}); if(n>=10) l.push({k:'diz',d:Math.floor(n/10)%10}); l.push({k:'som',d:sommeChiffres(n)}); l.push({k:carre(n)?'car':'ncar'}); l.push({k:premier(n)?'pre':'npre'}); return l; }
const vrai=(c,n)=>({pair:n%2===0,imp:n%2===1,mul:n%c.d===0,nmul:n%c.d!==0,sup:n>c.d,inf:n<c.d,uni:n%10===c.d,diz:n>=10&&Math.floor(n/10)%10===c.d,som:sommeChiffres(n)===c.d,car:carre(n),ncar:!carre(n),pre:premier(n),npre:!premier(n)})[c.k]??false;
const dire=c=>({pair:'Il est pair',imp:'Il est impair',mul:`C’est un multiple de ${c.d}`,nmul:`Ce n’est pas un multiple de ${c.d}`,sup:`Il est plus grand que ${c.d}`,inf:`Il est plus petit que ${c.d}`,uni:`Il se termine par ${c.d}`,diz:`Son chiffre des dizaines est ${c.d}`,som:`La somme de ses chiffres fait ${c.d}`,car:'C’est un carré parfait (comme 9 ou 49)',ncar:'Ce n’est pas un carré parfait',pre:'C’est un nombre premier',npre:'Ce n’est pas un nombre premier'})[c.k]||'?';
const CENT=[...Array(100).keys()].map(i=>i+1), cands=l=>CENT.filter(x=>l.every(c=>vrai(c,x)));
function distribuer(o){ let secours=null;
 for(let essai=0;essai<120;essai++){ const n=R(1,100), l=melange(indices(n)), m={}, tout=[]; o.forEach(p=>m[p]=[]); let k=0;
  for(const c of l){ if(cands(tout).length===1&&o.every(p=>m[p].length)) break; const p=o[k++%o.length]; m[p].push(c); tout.push(c); }
  if(cands(tout).length!==1||!o.every(p=>m[p].length)) continue; secours??={n,m}; if(o.some(p=>cands(m[p]).length<3)) continue; return {n,m}; }
 if(secours) return secours; const n=R(1,100), m={}; o.forEach((p,i)=>m[p]=i?[{k:'som',d:sommeChiffres(n)}]:[{k:'uni',d:n%10},...(n>=10?[{k:'diz',d:Math.floor(n/10)%10}]:[{k:'inf',d:10}])]); return {n,m}; }

/* Équations à trous */
function genTrou(e){ const niv=e.i<4?1:e.i<7?2:3, Q='<b class="a4q">?</b>'; let x,s;
 const t=hasard(3);
 if(niv===1){ if(t===0){ const a=R(5,60); x=R(3,40); s=`${a} + ${Q} = ${a+x}`; } else if(t===1){ x=R(20,99); const b=R(3,x-2); s=`${Q} − ${b} = ${x-b}`; } else { const a=R(2,9); x=R(2,10); s=`${a} × ${Q} = ${a*x}`; } }
 else if(niv===2){ if(t===0){ const b=R(2,9), c=R(2,12); x=b*c; s=`${Q} ÷ ${b} = ${c}`; } else if(t===1){ const a=R(2,9), c=R(1,20); x=R(2,9); s=`${a} × ${Q} + ${c} = ${a*x+c}`; } else { const a=R(60,150); x=R(11,a-10); s=`${a} − ${Q} = ${a-x}`; } }
 else { if(t===0){ const b=R(1,10), c=R(2,6); x=R(1,15); s=`(${Q} + ${b}) × ${c} = ${(x+b)*c}`; } else if(t===1){ x=R(4,15); s=`${Q} × ${Q} = ${x*x}`; } else { const a=R(3,9); x=R(3,12); const b=R(1,a*x-1); s=`${a} × ${Q} − ${b} = ${a*x-b}`; } }
 return {q:`<p>Quel nombre se cache sous le « ? » ?</p><div class="a4eq">${s}</div>`,v:x,ex:s.replaceAll(Q,`<b class="a4q">${x}</b>`)}; }

/* Calcul d'heures */
const ACTIV=['La soirée pyjama','Le match de foot','Le film d’horreur','La sieste de mamie','Le concert du collège','La partie de jeux vidéo','Le cours de piano','La fête d’anniversaire','Le marathon de séries','Le voyage en car','La cuisson du gâteau','L’entraînement de basket','La répétition de théâtre','Le tournoi de ping-pong','La balade à vélo','Le pique-nique','La visite du musée','Le spectacle de magie','La séance de cinéma','Le cours de natation','La randonnée','Le karaoké','La chasse au trésor','Le repas de famille','La boum','Le trajet en train','Le devoir de maths','La séance de shopping','L’atelier cuisine','La nuit blanche','Le tournoi d’échecs','La fête foraine'];
const hm=m=>{ m=(m%1440+1440)%1440; return `${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`; };
const duree=m=>m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?' '+String(m%60).padStart(2,'0'):''}`;
function genHeure(){ const A=auPif(ACTIV), s=R(6,22)*60+5*R(0,11), d=5*R(5,40), t=hasard(3), P=[-60,60,-10,10,-20,20,40,-40,-5,5];
 const choix=(v,f,min)=>{ const o=opts(v,P.map(x=>v+x),min); return {c:o.c.map(f),b:o.b}; };
 if(t===0) return {q:`<p>${A} commence à <b>${hm(s)}</b> et dure <b>${duree(d)}</b>.</p><h2>À quelle heure ça finit ?</h2>`,...choix(s+d,hm,-1e9),ex:`${hm(s)} + ${duree(d)} = ${hm(s+d)}`};
 if(t===1) return {q:`<p>${A} commence à <b>${hm(s)}</b> et finit à <b>${hm(s+d)}</b>.</p><h2>Ça dure combien de temps ?</h2>`,...choix(d,duree,5),ex:`De ${hm(s)} à ${hm(s+d)}, il y a ${duree(d)}`};
 return {q:`<p>${A} finit à <b>${hm(s+d)}</b> et a duré <b>${duree(d)}</b>.</p><h2>Ça a commencé à quelle heure ?</h2>`,...choix(s,hm,-1e9),ex:`${hm(s+d)} − ${duree(d)} = ${hm(s)}`}; }

/* Soldes */
const OBJETS=['un skate fluo','une trottinette','un casque audio','un sweat à capuche','une paire de baskets','un sac à dos','une console rétro','un ballon de basket','une lampe en forme de chat','un coussin licorne','une montre','une enceinte','un puzzle de 1 000 pièces','une guitare','un jeu de société','une veste en jean','des lunettes de soleil','un aquarium','une plante carnivore','un appareil photo','un drone','une paire de rollers','un pyjama dinosaure','une coque de téléphone','un vélo','une tente','un hamac','une machine à pop-corn','un tapis de danse','une lampe à lave'];
const PAS_P={10:10,20:5,25:4,30:10,40:5,50:2,75:4};
const prixPour=r=>{ const p=PAS_P[r]; return p*R(Math.ceil(10/p),Math.floor(200/p)); };
function genSoldes(e){ const o=auPif(OBJETS), O=o[0].toUpperCase()+o.slice(1), t=e.i<3?0:hasard(4);
 if(t===0||t===3){ const r=auPif([10,20,25,30,40,50,75]), P=prixPour(r), rem=P*r/100;
  if(t===3) return {q:`<p>${O} à <b>${P} €</b></p><h2>Soldes : −${r} %</h2><p>Combien d’euros tu économises ?</p>`,v:rem,ex:`${r} % de ${P} € = ${rem} €`};
  return {q:`<p>${O} à <b>${P} €</b></p><h2>Soldes : −${r} %</h2><p>Combien tu paies ?</p>`,v:P-rem,ex:`${r} % de ${P} € = ${rem} €, donc ${P} − ${rem} = ${P-rem} €`}; }
 if(t===1){ const P=4*R(5,50); return {q:`<p>${O} à <b>${P} €</b></p><h2>−50 %, puis encore −50 % sur le nouveau prix</h2><p>Combien tu paies ?</p>`,v:P/4,ex:`La moitié de la moitié = un quart : ${P} ÷ 4 = ${P/4} € (et pas gratuit !)`}; }
 const r=auPif([20,25,50]), P=prixPour(r), Q=P-P*r/100;
 return {q:`<p>Après une remise de <b>−${r} %</b>, ${o} coûte <b>${Q} €</b>.</p><h2>Quel était le prix de départ ?</h2>`,v:P,ex:`Tu paies ${100-r} % du prix : ${Q} € ÷ ${(100-r)/100} = ${P} €`.replace('.',',')}; }

/* La balance */
const BAL=[['🍎','🍌','🍒'],['🐱','🐶','🐭'],['🍩','🍪','🧁'],['⚽','🏀','🎾'],['🚗','🚲','🛴'],['🌵','🌻','🍄'],['👻','🎃','🦇'],['🍕','🍔','🌭'],['🐸','🐢','🦆'],['⭐','🌙','☀️']];
function genBalance(e){ const [X,Y,Z]=auPif(BAL), a=R(1,9); let b=R(1,9); while(b===a) b=R(1,9); const c=R(1,9);
 const l=[`${X} + ${X} + ${X} = ${3*a}`,`${X} + ${Y} = ${a+b}`,b>c?`${Y} − ${Z} = ${b-c}`:`${Y} + ${Z} = ${b+c}`];
 let q,v,pi=[];
 if(e.i<3){ q=`${Z} = ?`; v=c; } else if(e.i<6){ q=`${X} + ${Y} + ${Z} = ?`; v=a+b+c; } else { q=`${X} + ${Y} × ${Z} = ?`; v=a+b*c; pi=[(a+b)*c]; }
 return {q:`<p>Chaque emoji cache un nombre de 1 à 9.</p>${l.map(x=>`<div class="a4bal">${x}</div>`).join('')}<h2 class="a4bal">${q}</h2>`,...opts(v,pi,0),ex:`${X} = ${a}, ${Y} = ${b}, ${Z} = ${c}${pi.length?' (attention : × avant +)':''}`}; }

/* L'intrus */
const PROPS=[['des nombres pairs',n=>n%2===0],['des nombres impairs',n=>n%2===1],['des multiples de 3',n=>n%3===0],['des multiples de 4',n=>n%4===0],['des multiples de 5',n=>n%5===0],['des multiples de 7',n=>n%7===0],['des multiples de 9',n=>n%9===0],['des carrés parfaits',carre],['des nombres premiers',premier],['des nombres à deux chiffres pareils',n=>n>10&&n%11===0]];
function genIntrus(){ for(let k=0;k<3000;k++){ const [t,f]=auPif(PROPS), oui=CENT.filter(n=>n>1&&f(n)), non=CENT.filter(n=>n>1&&!f(n)); if(oui.length<3) continue;
  const l=melange([...melange(oui).slice(0,3),auPif(non)]), x=l.findIndex(n=>!f(n)), sep=new Set();
  for(const [,g] of PROPS){ const v=l.map(g); for(let j=0;j<4;j++){ const au=v.filter((_,q)=>q!==j); if(au.every(z=>z===au[0])&&v[j]!==au[0]) sep.add(j); } }
  if(sep.size===1&&sep.has(x)) return {q:'<p>Trois de ces nombres ont un point commun.</p><h2>Lequel est l’intrus ?</h2>',c:l.map(String),b:x,ex:`${l[x]} est l’intrus : les autres sont ${t}.`}; }
 return {q:'<h2>Lequel est l’intrus ?</h2>',c:['4','16','36','27'],b:3,ex:'27 est l’intrus : les autres sont des carrés parfaits.'}; }

/* Fractions */
function genFraction(e){ const t=e.i%4;
 if(t===0){ for(;;){ const l=[]; while(l.length<4){ const d=R(2,12), n=R(1,d-1); if(!l.some(f=>f[0]*d===n*f[1])) l.push([n,d]); } const mx=l.reduce((m,f)=>f[0]/f[1]>m[0]/m[1]?f:m); return {q:'<h2>Quelle fraction est la plus grande ?</h2>',c:l.map(f=>FR(...f)),b:l.indexOf(mx),ex:l.map(f=>`${f[0]}/${f[1]} ≈ ${fr(Math.round(f[0]/f[1]*1000)/1000)}`).join(' · ')}; } }
 if(t===1){ let a,b; do{ b=R(2,9); a=R(1,b-1); }while(pgcd(a,b)!==1); const k=R(2,5), bon=[k*a,k*b];
  const pi=melange([[k*a+1,k*b],[k*a,k*b+1],[a+k,b+k],[k*a-1,k*b],[a*k,b+k],[a+1,b*k]]).filter(f=>f[0]>0&&f[0]*b!==f[1]*a).filter((f,i,l)=>l.findIndex(g=>g[0]===f[0]&&g[1]===f[1])===i).slice(0,3), c=melange([bon,...pi]);
  return {q:`<p>Laquelle est égale à</p><div class="a4big">${FR(a,b)}</div>`,c:c.map(f=>FR(...f)),b:c.indexOf(bon),ex:`${k*a}/${k*b} : on a multiplié en haut et en bas par ${k}`}; }
 if(t===2){ const y=R(2,10), x=R(1,y-1), N=y*R(2,12), v=x*N/y, o=opts(v,[N/y,v+x],1); return {q:`<div class="a4big">${FR(x,y)} de ${N}</div><p>ça fait combien ?</p>`,c:o.c.map(String),b:o.b,ex:`${N} ÷ ${y} = ${N/y}, puis × ${x} = ${v}`}; }
 const d=R(3,12), a=R(1,d-1), b=R(1,d-1), s=a+b, bon=[s,d], pi=[[s,2*d],[a*b,d],[s+1,d],[s,d+1],[s-1,d]].filter(f=>f[0]>0&&f[0]*d!==f[1]*s).filter((f,i,l)=>l.findIndex(g=>g[0]===f[0]&&g[1]===f[1])===i).slice(0,3), c=melange([bon,...pi]);
 return {q:`<div class="a4big">${FR(a,d)} + ${FR(b,d)} = ?</div>`,c:c.map(f=>FR(...f)),b:c.indexOf(bon),ex:`Même dénominateur : on additionne seulement le haut (${a} + ${b} = ${s}).`}; }

/* La chasse aux nombres */
const CHASSE=[['nombres premiers',premier],['multiples de 7',n=>n%7===0],['carrés parfaits',carre],['multiples de 6',n=>n%6===0]];
function genChasse(g,i){ const r=graine(g*3+i), [t,f]=CHASSE[i%CHASSE.length], N=[...Array(98).keys()].map(x=>x+2), oui=melR(r,N.filter(f)), non=melR(r,N.filter(x=>!f(x))), k=RI(r,5,7);
 return {t,l:melR(r,[...oui.slice(0,k),...non.slice(0,16-k)]).map(v=>({v,c:f(v)}))}; }

/* Du plus petit au plus grand */
const FRACS=[[1,2],[1,3],[2,3],[1,4],[3,4],[1,5],[2,5],[3,5],[4,5],[1,8],[3,8],[5,8],[7,8],[1,10],[3,10],[7,10],[9,10]];
const centiemes=h=>{ const e=Math.floor(h/100), c=h%100; return c?`${e},${String(c).padStart(2,'0').replace(/0$/,'')}`:String(e); };
function genRange(g,i){ const r=graine(g*5+i+11), l=[], libre=v=>l.every(x=>Math.abs(x.v-v)>=.02);
 for(let k=0;l.length<6&&k<999;k++){
  if(i===0){ const v=RI(r,-60,60); if(libre(v)) l.push({v,h:fr(v)}); }
  else if(i===1){ const b=RI(r,0,3), h=b*100+(r()<.5?RI(r,0,9)*10:RI(r,1,99)); if(libre(h/100)) l.push({v:h/100,h:centiemes(h)}); }
  else { if(l.length<3){ const [n,d]=FRACS[Math.floor(r()*FRACS.length)]; if(libre(n/d)) l.push({v:n/d,h:FR(n,d)}); } else { const h=RI(r,5,99); if(libre(h/100)) l.push({v:h/100,h:centiemes(h)}); } } }
 return melR(r,l); }

/* La pyramide */
const PYR=(rows,cache)=>`<div class="a4pyr">${rows.map((r,y)=>`<div>${r.map((v,x)=>`<span>${cache[y]?.[x]==='?'?'<b class="a4q">?</b>':cache[y]?.[x]===''?'&nbsp;':v}</span>`).join('')}</div>`).join('')}</div>`;
function etages(b){ const r=[b]; while(r[0].length>1) r.unshift(r[0].slice(1).map((x,k)=>x+r[0][k])); return r; }
function genPyr(e){ const t=e.i<3?0:e.i<6?1:2, R0='<p>Chaque brique = la somme des deux briques juste en dessous.</p>';
 if(t===0){ const b=[...Array(4)].map(()=>R(1,12)), r=etages(b); return {q:R0+PYR(r,[['?'],['',''],['','',''],[]]),v:r[0][0],ex:r.map(x=>x.join(' · ')).join(' ⟶ ')}; }
 if(t===1){ const b=[...Array(3)].map(()=>R(2,15)), r=etages(b); return {q:R0+PYR(r,[[],['',null],['?',null,null]]),v:b[0],ex:r.map(x=>x.join(' · ')).join(' ⟶ ')}; }
 const b=[...Array(4)].map(()=>R(1,10)), r=etages(b); return {q:R0+PYR(r,[[],['',''],['','',''],[null,'?',null,null]]),v:b[1],ex:r.map(x=>x.join(' · ')).join(' ⟶ ')}; }

/* Qui ment ? */
const PERSOS=['Gaston le hamster','Mamie Turbo','Le prof de sport','Kévin le magicien','Tata Ginette','Le chat du voisin','Super Raclette','Le plombier Gégé','La boulangère','Le pirate Moustache','Le robot Bidule','Lulu la tortue','Le facteur','Capitaine Chaussette','Madame Patate','Le dragon timide','Jojo le clown','La licorne grincheuse','Le vampire végétarien','Tonton Marcel','Le fantôme du CDI','Zaza la sorcière','Le chef de la cantine','Le pingouin frileux','La reine des crêpes','L’inspecteur Loupé','Le cousin Bernard','Mamie Kung-fu','Le gardien du stade','Le poisson rouge','La voyante Mauricette','Le yéti bronzé'];
function genMenteur(e){ const n=e.i<4?3:4, P=melange(PERSOS).slice(0,n), I=[...Array(n).keys()];
 const ev=(s,i,T)=>s.k==='m'?!T[s.j]:s.k==='v'?T[s.j]:s.k==='et'?T[s.j]&&T[s.l]:s.k==='ou'?!T[s.j]||!T[s.l]:T[i];
 const dit=s=>s.k==='m'?`${P[s.j]} ment.`:s.k==='v'?`${P[s.j]} dit la vérité.`:s.k==='et'?`${P[s.j]} et ${P[s.l]} disent tous les deux la vérité.`:s.k==='ou'?`Au moins un des deux ment : ${P[s.j]} ou ${P[s.l]}.`:'Moi, je dis la vérité !';
 let st=null, L=0;
 for(let k=0;k<3000&&!st;k++){ const c=I.map(i=>{ const [j,l]=melange(I.filter(x=>x!==i)), t=auPif(['m','v','m','v','et','ou',...(n>3?['moi']:[])]); return t==='et'||t==='ou'?{k:t,j,l}:t==='moi'?{k:t}:{k:t,j}; });
  if(c.filter(s=>s.k==='moi').length>1) continue; const bons=I.filter(x=>{ const T=I.map(i=>i!==x); return c.every((s,i)=>ev(s,i,T)===T[i]); }); if(bons.length===1){ st=c; L=bons[0]; } }
 if(!st){ st=[{k:'m',j:1},{k:'m',j:0},{k:'v',j:1},...(n>3?[{k:'v',j:2}]:[])]; L=0; }
 return {q:`<p>Un seul d’entre eux ment, les autres disent la vérité.</p>${st.map((s,i)=>`<p><b>${P[i]}</b> : « ${dit(s)} »</p>`).join('')}<h2>Qui ment ?</h2>`,c:P,b:L,ex:`C’est ${P[L]} ! Si seul ce personnage ment, toutes les phrases tiennent debout. Avec n’importe qui d’autre, on tombe sur une contradiction.`}; }

/* ---------- Les jeux ---------- */
Object.assign(JEUX,{
 a4corde:{ico:'🪢',nom:'Tir à la corde',txt:'Duel : chaque calcul juste tire la corde vers toi',
  init(e){ e.d=deuxJoueurs(); e.k=0; e.i=0; this.tour(e); },
  tour(e){ if(!e.d.every(ok)) return this.bilan(e); e.c=calcDuel(Math.min(3,1+Math.floor(e.i/3))); e.r={}; e.s={}; e.w=null; phase('q',10000); },
  action(e,p,a){ if(S.p!=='q'||!Number.isInteger(a.c)||a.c<0||a.c>3) return; const bon=a.c===e.c.b;
   if(e.d.includes(p)){ if(e.r[p]!==undefined) return; e.r[p]=a.c; if(bon){ e.w=p; e.k+=p===e.d[0]?-1:1; gagner(p,10); phase('res',2200); } else if(e.d.every(i=>e.r[i]!==undefined)) phase('res',2200); }
   else { if(e.s[p]!==undefined) return; e.s[p]=a.c; if(bon) gagner(p,8); } },
  bilan(e){ e.g=e.k<0?0:e.k>0?1:-1; if(e.g<0) e.d.forEach(i=>gagner(i,60)); else { gagner(e.d[e.g],150); gagner(e.d[1-e.g],30); } phase('fin',5000); },
  fin(e){ if(S.p==='q') phase('res',2200); else if(S.p==='res'){ if(Math.abs(e.k)>=4||++e.i>=14) this.bilan(e); else this.tour(e); } else terminer(); },
  vue(e){ const [A,B]=e.d, corde=Array.from({length:9},(_,i)=>i===e.k+4?'🚩':i===0?'🏁':i===8?'🏁':'〰️').join(''), duel=e.d.includes(moi);
   const tete=`<p class="centre"><b>${nom(A)}</b> ⬅️ contre ➡️ <b>${nom(B)}</b></p><div class="centre a4corde">${corde}</div>`;
   if(S.p==='fin') return {a:tete+`<h2 class="centre">${e.g<0?'Match nul, la corde n’a pas bougé !':'🏆 '+nom(e.d[e.g])+' gagne le tir à la corde !'}</h2>`};
   const m=duel?e.r[moi]:e.s[moi], r=S.p==='res', bt=e.c.c.map((x,i)=>`<button data-a='{"c":${i}}' ${r||m!==undefined?'disabled style="opacity:1;font-size:1.6rem"':'style="font-size:1.6rem"'} class="${r&&i===e.c.b?'bon plein':m===i?(r?'faux plein':'sel'):''}">${x}</button>`).join('');
   return {a:tete+`<p class="centre">Calcul ${e.i+1} · ${duel?'le premier qui répond juste tire la corde. 4 tractions d’avance et tu gagnes !':'tu es spectateur : +8 par bonne réponse'}</p>`,b:`<div class="a4big">${e.c.t}</div><div class="choix">${bt}</div>`,d:r?`<h2 class="centre">${e.w?'💪 '+nom(e.w)+' tire la corde !':'😬 Personne ne tire'}</h2>`:''}; }},

 a4cible:{ico:'🎯',nom:'Atteins la cible',txt:'Combine les nombres pour tomber pile sur la cible',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); Object.assign(e,tirageCible()); e.b={}; e.err={}; phase('go',70000); },
  action(e,p,a){ if(S.p!=='go'||typeof a.x!=='string') return; const r=evalExpr(a.x,e.n); if(r.err){ e.err[p]=r.err; return; } delete e.err[p];
   const d=Math.round(Math.abs(r.v-e.cible)*100)/100; if(!e.b[p]||d<e.b[p].d) e.b[p]={d,x:String(a.x).slice(0,60),v:Math.round(r.v*100)/100};
   if(actifs().every(i=>e.b[i]&&e.b[i].d===0)) this.res(e); },
  res(e){ const l=S.ordre.filter(i=>e.b[i]).sort((x,y)=>e.b[x].d-e.b[y].d); e.pts={}; for(const p of l){ const d=e.b[p].d, n=(d===0?100:Math.max(0,60-Math.ceil(d)*4))+(d===e.b[l[0]].d?20:0); e.pts[p]=n; if(n) gagner(p,n); } phase('res',7000); },
  fin(e){ if(S.p==='go') this.res(e); else if(++e.i<4) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Cible ${e.i+1} sur 4</p><div class="a4big">🎯 ${e.cible}</div><div class="a4tus">${e.n.map(n=>`<span>${n}</span>`).join('')}</div>`, m=e.b[moi];
   if(S.p==='res') return {a,b:S.ordre.filter(i=>e.b[i]).sort((x,y)=>e.b[x].d-e.b[y].d).map(i=>rang(`${nom(i)} : ${esc(e.b[i].x)} = ${fr(e.b[i].v)}`,(e.b[i].d===0?'🎯 ':'à '+fr(e.b[i].d)+' · ')+'+'+(+e.pts[i]||0))).join('')||'<h2 class="centre">Personne n’a proposé de calcul !</h2>',d:`<p class="centre">💡 Une solution : ${e.sol} = ${e.cible}</p>`};
   return {a:a+'<p class="centre">Écris un calcul qui tombe pile sur la cible (ou le plus près possible). Chaque nombre sert au plus une fois. Tape x ou * pour ×, / pour ÷, et des parenthèses si besoin. Tu peux améliorer ton calcul jusqu’à la fin.</p>',
    b:(m?`<p class="centre">Ton meilleur : <b>${esc(m.x)} = ${fr(m.v)}</b> ${m.d===0?'🎯 Pile !':'(à '+fr(m.d)+')'}</p>`:'')+(e.err[moi]?`<p class="centre">⚠️ ${esc(e.err[moi])}</p>`:''),
    o:m&&m.d===0?'<h2 class="centre">🎯 Bravo, tu attends les autres</h2>':saisie('Ex : (7 + 3) × 8 − 5',60),
    d:S.ordre.filter(i=>i!==moi&&!S.j[i].abs).map(i=>rang(nom(i),e.b[i]?(e.b[i].d===0?'🎯 pile':'à '+fr(e.b[i].d)):'cherche…')).join('')}; }},

 a4sudoku:course1({ico:'🧩',nom:'Sudoku éclair',txt:'Grille 4×4 : 1 à 4 une seule fois par ligne, colonne et carré',aide:'Touche une case vide pour faire défiler 1, 2, 3, 4',duree:90000,min:2000,max:93000,mieux:-1,dire:s=>s?(s/1000).toFixed(1).replace('.',',')+' s':'pas fini',
  vue:(e,L)=>{ L.p??=sudoku4(e.g,8+e.i*2); L.v??=[...L.p.p]; const t=L.v.map((v,i)=>{ const f=L.p.p[i]; return `<button data-l="${i}" ${f?'disabled':''} class="${f?'ouv':'a4c'} ${((i>>3)+((i&3)>>1))%2?'a4b':''} ${v&&conflit4(L.v,i)?'a4x':''}" aria-label="Case ${i+1}">${v?`<b>${v}</b>`:''}</button>`; });
   return {b:gx(4,t,'max-width:min(360px,52dvh);--ft:2rem;touch-action:manipulation'),d:`<p class="centre">Chaque ligne, colonne et carré de 4 cases contient 1, 2, 3 et 4 · encore ${L.v.filter(x=>!x).length} case(s)</p>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||!L.p) return; const i=+v; if(!(i>=0&&i<16)||L.p.p[i]) return; L.v[i]=(L.v[i]+1)%5; if(L.v.every((x,k)=>x===L.p.s[k])){ L.fini=1; L.s=performance.now()-L.t0; agir({s:L.s}); } }}),

 a4fraction:qcm4({ico:'🍰',nom:'Fractions express',txt:'La plus grande, l’égale, la somme : vite !',n:8,duree:15000,gen:genFraction}),

 a4parite:course1({ico:'☯️',nom:'Pair ou impair ?',txt:'20 secondes de nombres et de calculs : pair ou impair ?',aide:'Pair ou impair ? Une erreur te coûte un point !',duree:20000,marge:2500,min:0,max:150,dire:s=>s+' point(s)',
  vue:(e,L)=>{ L.s??=0; L.k??=0; const it=itemParite(e.g,L.k), reste=Math.max(0,Math.ceil((20000-(performance.now()-L.t0))/1000));
   return {b:`<p class="centre">⏱️ ${reste} s · ${L.der===1?'✅':L.der===0?'❌':''}</p><div class="a4big">${it.s}</div><div class="choix">${`<button data-l="0" style="min-height:120px;font-size:1.4rem;touch-action:manipulation">Pair</button><button data-l="1" style="min-height:120px;font-size:1.4rem;touch-action:manipulation">Impair</button>`}</div>`,d:`<div class="gros centre">${L.s}</div>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||L.t0===undefined||performance.now()-L.t0>20000) return; const it=itemParite(e.g,L.k||0); if(+v===it.p){ L.s=(L.s||0)+1; L.der=1; } else { L.s=Math.max(0,(L.s||0)-1); L.der=0; } L.k=(L.k||0)+1; }}),

 a4fugitif:{ico:'🕵️',nom:'Le nombre fugitif',txt:'Coop : chacun a ses indices, trouvez le nombre ensemble',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const d=distribuer(actifs()); e.n=d.n; e.m=d.m; e.pub={}; e.r={}; e.f={}; e.faux=[]; e.equipe=false; phase('enq',90000); },
  action(e,p,a){ if(S.p!=='enq'||!e.m[p]) return; if(a.pub===1){ e.pub[p]=1; return; } if(e.r[p]!==undefined||(e.f[p]||0)>=2||typeof a.x!=='string') return;
   const v=lireNb(a.x); if(!Number.isInteger(v)||v<1||v>100) return;
   if(v===e.n){ e.r[p]=Math.round(40+60*Math.max(0,S.fin-Date.now())/90000); gagner(p,e.r[p]); } else { e.f[p]=(e.f[p]||0)+1; e.faux=[...e.faux,[p,v]].slice(-8); }
   if(Object.keys(e.m).every(i=>!ok(i)||e.r[i]!==undefined||(e.f[i]||0)>=2)) this.res(e); },
  res(e){ const l=Object.keys(e.m).filter(ok); e.equipe=l.length>1&&l.every(i=>e.r[i]!==undefined); if(e.equipe) l.forEach(i=>gagner(i,40)); phase('res',6000); },
  fin(e){ if(S.p==='enq') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Enquête ${e.i+1} sur 3 · un nombre entre 1 et 100</p>`;
   if(S.p==='res') return {a,b:`<div class="a4big">${e.n}</div><h2 class="centre">${e.equipe?'🤝 Toute l’équipe a trouvé : +40 chacun !':'Pas tout le monde… la prochaine fois, partagez mieux !'}</h2>`,d:Object.keys(e.m).map(i=>rang(nom(i),e.r[i]!==undefined?'✅ +'+(+e.r[i]):'❌')).join('')};
   const mes=e.m[moi], f=e.f[moi]||0;
   if(!mes) return {a,b:'<p class="centre">Tu arrives en pleine enquête : regarde, tu joueras à la prochaine !</p>'};
   const autres=Object.keys(e.pub).filter(i=>i!==moi&&e.m[i]);
   return {a,b:`<div class="carte"><b>🔒 Tes indices secrets</b>${mes.map(c=>`<div>• ${dire(c)}</div>`).join('')}</div>${e.pub[moi]?'<p class="centre">📢 Tes indices sont visibles par l’équipe</p>':bouton({pub:1},'📢 Montrer mes indices à l’équipe','large')}`,
    d:(autres.length?`<div class="carte"><b>📢 Indices de l’équipe</b>${autres.map(i=>`<div><b>${nom(i)}</b> : ${e.m[i].map(dire).join(' · ')}</div>`).join('')}</div>`:'<p class="centre">Personne n’a encore montré ses indices. Parlez-vous aussi dans le 💬 chat !</p>')+(e.faux.length?`<p class="centre">❌ Déjà essayé : ${e.faux.map(x=>+x[1]).join(', ')}</p>`:''),
    o:e.r[moi]!==undefined?`<h2 class="centre">✅ Trouvé ! +${+e.r[moi]}</h2>`:f>=2?'<h2 class="centre">❌ Plus d’essai : aide les autres !</h2>':`${f?'<p class="centre">❌ Raté, encore 1 essai</p>':''}${saisie('Le nombre (2 essais)…',3,'numeric')}`}; }},

 a4trous:tapeQ({ico:'🕳️',nom:'Équations à trous',txt:'Trouve le nombre caché sous le « ? »',n:10,duree:18000,aide:'Le nombre caché…',gen:genTrou}),

 a4pari:{ico:'💰',nom:'Mise sur ta tête',txt:'Parie tes jetons selon la difficulté, puis calcule',
  init(e){ e.i=0; e.j={}; for(const p of actifs()) e.j[p]=100; this.tour(e); },
  tour(e){ if(actifs().length<2) return this.bilan(e); e.niv=1+hasard(3); e.m={}; e.r={}; e.gain={}; for(const p in e.j) if(!e.j[p]) e.j[p]=10; phase('mise',12000); },
  joueurs(e){ return Object.keys(e.j).filter(ok); },
  action(e,p,a){ if(e.j[p]===undefined) return;
   if(S.p==='mise'&&e.m[p]===undefined&&[0,1,2,3].includes(a.m)){ e.m[p]=Math.min(e.j[p],[10,25,50,e.j[p]][a.m]); if(this.joueurs(e).every(i=>e.m[i]!==undefined)) this.question(e); }
   else if(S.p==='q'&&e.r[p]===undefined&&Number.isInteger(a.c)&&a.c>=0&&a.c<4){ e.r[p]=a.c; if(this.joueurs(e).every(i=>e.r[i]!==undefined)) this.res(e); } },
  question(e){ for(const p in e.j) if(e.m[p]===undefined) e.m[p]=Math.min(10,e.j[p]); e.c=calcNiv(e.niv); phase('q',12000); },
  res(e){ for(const p in e.j){ e.gain[p]=e.r[p]===e.c.b?e.m[p]:-e.m[p]; e.j[p]=Math.max(0,e.j[p]+e.gain[p]); } phase('res',4500); },
  bilan(e){ for(const p in e.j) gagner(p,e.j[p]); terminer(); },
  fin(e){ if(S.p==='mise') this.question(e); else if(S.p==='q') this.res(e); else if(++e.i<8) this.tour(e); else this.bilan(e); },
  vue(e){ const a=`<p class="centre">Calcul ${e.i+1} sur 8 · niveau ${'⭐'.repeat(e.niv)}</p>`, jet=`<div class="carte">${S.ordre.filter(i=>e.j[i]!==undefined).map(i=>rang(nom(i),(+e.j[i])+' 🪙'+(S.p==='res'?` (${e.gain[i]>=0?'+':''}${+e.gain[i]})`:S.p==='q'&&e.m[i]!==undefined?` · mise ${+e.m[i]}`:''))).join('')}</div>`, mien=e.j[moi];
   if(mien===undefined) return {a,b:'<p class="centre">Tu joueras à la prochaine partie.</p>',d:jet};
   if(S.p==='mise') return {a,b:`<h2 class="centre">Prochain calcul : ${['','addition ou petite multiplication','multiplication par un chiffre ou grosse soustraction','multiplication à deux chiffres ou carré'][e.niv]}</h2><p class="centre">Tu as ${+mien} 🪙. Bonne réponse : tu gagnes ta mise. Mauvaise : tu la perds. Combien tu mises ?</p>`+(e.m[moi]===undefined?`<div class="choix">${bouton({m:0},'10')}${bouton({m:1},'25')}${bouton({m:2},'50')}${bouton({m:3},'🔥 Tapis ('+(+mien)+')','pri')}</div>`:`<p class="centre">Mise : ${+e.m[moi]} 🪙. On attend les autres…</p>`),d:jet};
   const r=S.p==='res', m=e.r[moi], bt=e.c.c.map((x,i)=>`<button data-a='{"c":${i}}' ${r||m!==undefined?'disabled style="opacity:1;font-size:1.5rem"':'style="font-size:1.5rem"'} class="${r&&i===e.c.b?'bon plein':m===i?(r?'faux plein':'sel'):''}">${x}</button>`).join('');
   return {a,b:`<p class="centre">${r?'Correction :':'Combien ça fait ? Tu as misé '+(+e.m[moi]||0)+' 🪙'}</p><div class="a4big">${e.c.t}</div><div class="choix">${bt}</div>`,d:jet}; }},

 a4somme:{ico:'🤫',nom:'La somme cachée',txt:'Chacun a un chiffre secret : devine le total (bluff permis)',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.h={}; for(const p of e.o) e.h[p]=R(1,9); e.an={}; e.r={}; phase('annonce',20000); },
  vivants(e){ return e.o.filter(ok); },
  action(e,p,a){ if(!e.h[p]) return;
   if(S.p==='annonce'&&e.an[p]===undefined&&[0,1,2,3].includes(a.an)){ e.an[p]=a.an; if(this.vivants(e).every(i=>e.an[i]!==undefined)) phase('devine',25000); }
   else if(S.p==='devine'&&e.r[p]===undefined&&typeof a.x==='string'){ const v=lireNb(a.x); if(!Number.isInteger(v)||v<0||v>200) return; e.r[p]=v; if(this.vivants(e).every(i=>e.r[i]!==undefined)) this.res(e); } },
  res(e){ e.tot=e.o.reduce((s,p)=>s+e.h[p],0); const l=Object.keys(e.r), dist=p=>Math.abs(e.r[p]-e.tot), tri=l.sort((a,b)=>dist(a)-dist(b)); e.pts={};
   for(const p of tri){ const k=tri.findIndex(q=>dist(q)===dist(p)); e.pts[p]=(place[k]||0)+(dist(p)===0?40:0); if(e.pts[p]) gagner(p,e.pts[p]); } phase('res',7000); },
  fin(e){ if(S.p==='annonce') phase('devine',25000); else if(S.p==='devine') this.res(e); else if(++e.i<5) this.tour(e); else terminer(); },
  vue(e){ const AN=['🐜 petit (1 à 3)','🐕 moyen (4 à 6)','🐘 grand (7 à 9)','🤐 je ne dis rien'], a=`<p class="centre">Manche ${e.i+1} sur 5 · ${e.o.length} chiffres cachés</p>`, h=e.h[moi];
   const annonces=e.o.filter(i=>i!==moi&&e.an[i]!==undefined).map(i=>rang(nom(i),AN[e.an[i]])).join('');
   if(S.p==='res') return {a,b:`<h2 class="centre">Total : ${+e.tot}</h2>${e.o.map(i=>{ const v=e.h[i], an=e.an[i], menti=an!==undefined&&an<3&&Math.floor((v-1)/3)!==an; return rang(`${nom(i)} avait ${v}`,an===undefined?'':menti?'😈 a bluffé':'😇 honnête'); }).join('')}`,d:`<div class="carte">${Object.keys(e.r).sort((x,y)=>Math.abs(e.r[x]-e.tot)-Math.abs(e.r[y]-e.tot)).map(i=>rang(nom(i)+' a dit '+(+e.r[i]),'+'+(+e.pts[i]||0))).join('')||'<p>Personne n’a deviné !</p>'}</div>`};
   if(!h) return {a,b:'<p class="centre">Tu joueras à la prochaine manche.</p>'};
   const top=`<p class="centre">Ton chiffre secret</p><div class="a4big">${h}</div>`;
   if(S.p==='annonce') return {a,b:top+(e.an[moi]===undefined?`<p class="centre">Ensuite, chacun devinera le total de tous les chiffres cachés (le sien compris). Le plus proche gagne.</p><h2 class="centre">Annonce ton chiffre aux autres… ou mens 😈</h2><div class="choix">${AN.map((t,i)=>bouton({an:i},t)).join('')}</div>`:`<p class="centre">Tu as annoncé : ${AN[e.an[moi]]}</p>`+attente({r:e.an}))};
   return {a,b:top+`<h2 class="centre">Devine le total de tous les chiffres cachés, le tien compris !</h2><div class="carte"><b>Ce que les autres annoncent</b>${annonces||'<p>Rien du tout !</p>'}</div>`,o:e.r[moi]===undefined?saisie('Le total de tous les chiffres…',3,'numeric'):`<p class="centre">Tu as dit ${+e.r[moi]}. On attend…</p>`}; }},

 a4bzz:{ico:'🐝',nom:'Bzz !',txt:'Comptez chacun votre tour… et dites « Bzz » au bon moment',
  init(e){ e.k=R(3,9); e.mode=hasard(3); e.v=melange(actifs()); e.n=1; e.t=0; e.mort=[]; e.der=null; e.fini=false; this.tourner(e); },
  interdit(e,n){ const m=n%e.k===0, c=String(n).includes(String(e.k)); return e.mode===0?m:e.mode===1?c:m||c; },
  regle(e){ return e.mode===0?`les multiples de ${e.k}`:e.mode===1?`les nombres qui contiennent un ${e.k}`:`les multiples de ${e.k}, et aussi les nombres qui contiennent un ${e.k}`; },
  tourner(e){ while(e.v.length&&!ok(e.v[e.t])){ e.v.splice(e.t,1); if(e.v.length) e.t%=e.v.length; } if(e.v.length<=1||e.n>150) return this.bilan(e); phase('tour',Math.max(2600,6000-e.n*60)); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.v[e.t]||![0,1].includes(a.c)) return; const bzz=this.interdit(e,e.n);
   if((a.c===1)===bzz){ gagner(p,5); e.der={p,n:e.n,ok:1,b:a.c}; e.n++; e.t=(e.t+1)%e.v.length; this.tourner(e); } else this.perdre(e,p,a.c===1?'a fait « Bzz » pour rien':'a oublié le « Bzz »'); },
  perdre(e,p,why){ e.der={p,n:e.n,why,ok:0}; e.mort.push(p); e.v.splice(e.t,1); if(e.v.length) e.t%=e.v.length; e.n++; phase('aie',2600); },
  bilan(e){ e.fini=true; if(e.v.length===1) gagner(e.v[0],120); else e.v.forEach(i=>gagner(i,80)); e.mort.forEach((p,i)=>{ if(i) gagner(p,10*i); }); phase('res',5000); },
  fin(e){ if(S.p==='tour') this.perdre(e,e.v[e.t],'a mis trop de temps'); else if(S.p==='aie') this.tourner(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Dis « 🐝 Bzz » à la place de <b>${this.regle(e)}</b></p>`, d=e.der, der=d?`<p class="centre">${d.ok?`✅ ${nom(d.p)} : ${d.b?'🐝 Bzz':d.n}`:`💥 ${nom(d.p)} ${d.why} (c’était ${this.interdit(e,d.n)?'« Bzz »':d.n})`}</p>`:'';
   const reste=`<p class="centre">En jeu : ${e.v.map(i=>(i===e.v[e.t]&&S.p==='tour'?'👉 ':'')+nom(i)).join(' · ')}</p>`;
   if(S.p==='res') return {a,b:`<h2 class="centre">${e.v.length===1?'🏆 '+nom(e.v[0])+' est le dernier debout !':'Fin du comptage, bravo les survivants !'}</h2>`,d:der};
   if(S.p==='aie') return {a,b:`<div class="a4big">💥</div>${der}`,d:reste};
   const t=e.v[e.t]===moi;
   return {a,b:t?`<h2 class="centre">À toi ! Le nombre suivant est…</h2><div class="a4big">${e.n}</div><div class="choix">${bouton({c:0},'Dire « '+e.n+' »','','font-size:1.3rem;min-height:110px')}${bouton({c:1},'🐝 Bzz !','pri','font-size:1.3rem;min-height:110px')}</div>`:`<h2 class="centre">${nom(e.v[e.t])} doit dire le ${e.n}… ou Bzz ?</h2>${e.mort.includes(moi)?'<p class="centre">💀 Tu es éliminé, regarde les autres trembler</p>':''}`,d:der+reste}; }},

 a4heure:qcm4({ico:'⏰',nom:'Calcul d’heures',txt:'Ça finit quand ? Ça dure combien ?',n:8,duree:20000,gen:genHeure}),

 a4soldes:tapeQ({ico:'🏷️',nom:'Soldes de folie',txt:'Pourcentages et remises : calcule le vrai prix',n:8,duree:25000,unite:' €',aide:'Le prix en euros…',gen:genSoldes}),

 a4balance:qcm4({ico:'⚖️',nom:'La balance des emojis',txt:'Chaque emoji vaut un nombre : trouve lequel',n:8,duree:30000,gen:genBalance}),

 a4intrus:qcm4({ico:'🔍',nom:'L’intrus des nombres',txt:'Trois ont un point commun, pas le quatrième',n:8,duree:18000,gen:genIntrus}),

 a4chasse:course1({ico:'🏹',nom:'La chasse aux nombres',txt:'Touche tous les premiers, multiples ou carrés, vite !',aide:'Touche seulement les bons nombres : une erreur = 2 s de pénalité',duree:45000,min:800,max:300000,mieux:-1,dire:s=>s?(s/1000).toFixed(1).replace('.',',')+' s':'pas fini',
  vue:(e,L)=>{ L.g??=genChasse(e.g,e.i); L.f??=[]; L.pen??=0; const n=L.g.l.filter(x=>x.c).length;
   return {b:`<h2 class="centre">Touche tous les <span class="a4q">${L.g.t}</span> !</h2>`+gx(4,L.g.l.map((x,i)=>`<button data-l="${i}" class="${L.f.includes(i)?'ouv pale':''} ${L.err===i?'a4x':''}" ${L.f.includes(i)?'disabled':''}>${L.f.includes(i)?'✓':x.v}</button>`),'max-width:min(380px,52dvh);touch-action:manipulation'),d:`<p class="centre">Trouvés : ${L.f.length} sur ${n} · pénalités : ${L.pen} × 2 s</p>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||!L.g) return; const i=+v, x=L.g.l[i]; if(!x||L.f.includes(i)) return; if(x.c){ L.f.push(i); L.err=-1; if(L.f.length===L.g.l.filter(y=>y.c).length){ L.fini=1; L.s=performance.now()-L.t0+L.pen*2000; agir({s:L.s}); } } else { L.pen++; L.err=i; } }}),

 a4pyramide:tapeQ({ico:'🔺',nom:'La pyramide',txt:'Chaque brique est la somme des deux du dessous',n:8,duree:30000,aide:'Le nombre du « ? »…',gen:genPyr}),

 a4tiers:{ico:'🧠',nom:'Les deux tiers',txt:'Choisis de 0 à 100 : vise les 2/3 de la moyenne de tous',
  init(e){ e.i=0; e.h=[]; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.cible=null; phase('choix',25000); },
  action(e,p,a){ if(S.p!=='choix'||e.r[p]!==undefined||typeof a.x!=='string') return; const v=lireNb(a.x); if(!Number.isInteger(v)||v<0||v>100) return; e.r[p]=v; if(tous(e.r)) this.res(e); },
  res(e){ const l=Object.keys(e.r); e.pts={}; if(l.length){ const moy=l.reduce((s,p)=>s+e.r[p],0)/l.length; e.moy=Math.round(moy*10)/10; e.cible=Math.round(moy*20/3)/10; e.h.push(e.cible);
    const dist=p=>Math.abs(e.r[p]-e.cible), tri=[...l].sort((a,b)=>dist(a)-dist(b)); for(const p of tri){ const k=tri.findIndex(q=>dist(q)===dist(p)); e.pts[p]=place[k]||0; if(e.pts[p]) gagner(p,e.pts[p]); } }
   phase('res',7000); },
  fin(e){ if(S.p==='choix') this.res(e); else if(++e.i<5) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Manche ${e.i+1} sur 5</p>`, h=e.h.length?`<p class="centre">Cibles précédentes : ${e.h.map(fr).join(' · ')}</p>`:'';
   if(S.p==='res') return {a,b:e.cible===null?'<h2 class="centre">Personne n’a joué !</h2>':`<p class="centre">Moyenne : ${fr(e.moy)} → les deux tiers :</p><div class="a4big">🎯 ${fr(e.cible)}</div>`,d:Object.keys(e.r).sort((x,y)=>Math.abs(e.r[x]-e.cible)-Math.abs(e.r[y]-e.cible)).map(i=>rang(nom(i)+' a choisi '+(+e.r[i]),'+'+(+e.pts[i]||0))).join('')};
   return {a,b:`<div class="carte centre"><p>Tout le monde choisit en secret un nombre de <b>0 à 100</b>.</p><p>On fait la moyenne, puis on en prend les <b>deux tiers</b>.</p><p>Le plus proche de ce résultat gagne. Mais les autres réfléchissent aussi… 🤔</p></div>${h}`,o:e.r[moi]===undefined?saisie('Ton nombre (0 à 100)…',3,'numeric'):`<p class="centre">Tu as choisi ${+e.r[moi]}.</p>${attente(e)}`}; }},

 a4chaine:{ico:'⛓️',nom:'La chaîne infernale',txt:'Suis les calculs de tête jusqu’au résultat final',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); let v=R(2,12); e.l=[String(v)]; e.vals=[v];
   for(let k=0;k<3+e.i;k++){ const ops=[['+',R(2,15)]]; if(v>5) ops.push(['−',R(1,Math.min(v-1,15))]); if(v<=30) ops.push(['×',R(2,v<10?5:3)]); const ds=[2,3,4,5].filter(d=>v%d===0&&v/d>1); if(ds.length) ops.push(['÷',auPif(ds)]);
    const [o,x]=auPif(ops); v=o==='+'?v+x:o==='−'?v-x:o==='×'?v*x:v/x; e.l.push(o+' '+x); e.vals.push(v); }
   e.v=v; e.r={}; e.ms=Math.max(1000,1700-e.i*120); phase('voir',e.ms*e.l.length+700); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||typeof a.x!=='string') return; const v=lireNb(a.x); if(Number.isNaN(v)) return; e.r[p]=v;
   if(v===e.v){ const k=Object.keys(e.r).filter(i=>e.r[i]===e.v).length; gagner(p,30+10*e.i+(k===1?20:0)); } if(tous(e.r)) phase('res',5000); },
  fin(e){ if(S.p==='voir') phase('q',15000); else if(S.p==='q') phase('res',5000); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Chaîne ${e.i+1} sur 6 · ${e.l.length-1} calculs</p>`;
   if(S.p==='voir'){ const k=Math.floor(Math.max(0,S.duree-(fin-Date.now()))/e.ms); return {a,b:k<e.l.length?`<p class="centre">Calcule de tête au fur et à mesure, sans rien écrire !</p><p class="centre">${k?'Étape '+k:'On part de'}</p><div class="a4big">${e.l[k]}</div>`:'<div class="a4big">🤔</div><p class="centre">Alors, ça fait combien ?</p>'}; }
   if(S.p==='q') return {a,b:'<h2 class="centre">Résultat final ?</h2>',o:e.r[moi]===undefined?saisie('Le résultat…',8,'numeric'):attente(e)};
   return {a,b:`<div class="carte centre">${e.l.map((x,i)=>i?`${x} → <b>${e.vals[i]}</b>`:`<b>${x}</b>`).join('<br>')}</div><h2 class="centre">Résultat : ${e.v}</h2>`,d:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+' : '+fr(e.r[i]),e.r[i]===e.v?'✅':'❌')).join('')}; }},

 a4menteur:qcm4({ico:'🤥',nom:'Qui ment ?',txt:'Un seul ment : démasque-le par la logique',n:8,duree:40000,pause:6000,gen:genMenteur}),

 a4range:course1({ico:'📏',nom:'Du plus petit au plus grand',txt:'Négatifs, virgules, fractions : range-les dans l’ordre',aide:'Touche du plus petit au plus grand : une erreur = 2 s de pénalité',duree:45000,min:800,max:300000,mieux:-1,dire:s=>s?(s/1000).toFixed(1).replace('.',',')+' s':'pas fini',
  vue:(e,L)=>{ L.l??=genRange(e.g,e.i); L.n??=0; L.pen??=0; L.tri??=[...L.l.keys()].sort((a,b)=>L.l[a].v-L.l[b].v);
   return {b:`<h2 class="centre">${['Nombres entiers (attention aux négatifs)','Nombres à virgule','Fractions et nombres à virgule'][e.i]||'Range-les'}</h2>`+gx(3,L.l.map((x,i)=>{ const k=L.tri.indexOf(i), f=k<L.n; return `<button data-l="${i}" class="${f?'ouv pale':''} ${L.err===i?'a4x':''}" ${f?'disabled':''} style="aspect-ratio:auto;min-height:76px">${f?`<small>${k+1}ᵉ</small>`:''}${x.h}</button>`; }),'max-width:420px;--ft:1.35rem;touch-action:manipulation'),d:`<p class="centre">Placés : ${L.n} sur ${L.l.length} · pénalités : ${L.pen} × 2 s</p>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||!L.tri) return; const i=+v; if(!(i>=0&&i<L.l.length)) return; if(L.tri[L.n]===i){ L.n++; L.err=-1; if(L.n>=L.l.length){ L.fini=1; L.s=performance.now()-L.t0+L.pen*2000; agir({s:L.s}); } } else if(L.tri.indexOf(i)>L.n){ L.pen++; L.err=i; } }})
});

/* Pair ou impair : fin des 20 s sur cet écran, on annonce son score */
setInterval(()=>{ if(S?.jeu!=='a4parite'||S.p!=='go'||robot||!S.j[moi]||memL.t0===undefined||!memL.k?.endsWith(String(S.pas))||memL.fini) return; if(performance.now()-memL.t0>=20000){ memL.fini=1; agir({s:memL.s||0}); } rendre(); },200);

document.head.insertAdjacentHTML('beforeend',`<style>
.a4fr{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.05;margin:0 .15em;font-weight:700}
.a4fr b{border-bottom:2px solid currentColor;padding:0 .2em}.a4fr i{font-style:normal}
.a4corde{font-size:clamp(1rem,5.5vw,1.6rem);white-space:nowrap;overflow:hidden}
.a4tus{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:6px 0}
.a4tus span{min-width:52px;padding:10px 12px;border-radius:12px;background:var(--c2);font-size:1.5rem;font-weight:700;text-align:center}
.a4eq{font-size:clamp(1.5rem,7vw,2.4rem);font-weight:700;text-align:center;word-spacing:.1em}
.a4q{color:var(--j)}
.a4big{font-size:clamp(2rem,10vw,3.2rem);font-weight:700;text-align:center;margin:6px 0}
.gx .a4x{box-shadow:inset 0 0 0 3px var(--r)}.gx .a4b{background-image:linear-gradient(rgba(128,128,128,.25),rgba(128,128,128,.25))}.gx .a4c b{color:var(--j)}
.a4pyr{display:grid;gap:5px;justify-items:center;margin:8px 0}.a4pyr div{display:flex;gap:5px}
.a4pyr span{min-width:54px;padding:9px 6px;border-radius:8px;background:var(--c2);font-weight:700;font-size:1.25rem;text-align:center}
.a4bal{font-size:1.5rem;margin:4px 0}
</style>`);

/* ---------- Le robot ---------- */
const finiR=d=>(e,c,t)=>{ if(S.p!=='go'||!libreR(e)) return; c.a??=d[0]+hasard(d[1]); if(t>c.a) return {s:c.a}; };
Object.assign(CERVEAU,{
 a4corde(e,c,t){ if(S.p!=='q') return; const m=e.d.includes(moi)?e.r[moi]:e.s[moi]; if(m!==undefined) return; c.a??=2200+hasard(4500); if(t>c.a) return {c:chance(.78)?e.c.b:hasard(4)}; },
 a4cible(e,c,t){ if(S.p!=='go') return; if(!c.un&&t>6000){ c.un=1; return {x:`${e.n[0]} + ${e.n[1]}`}; } c.a??=14000+hasard(25000); if(c.fait||t<c.a) return; c.fait=1;
  if(chance(.45)) return {x:e.sol}; let mx=null; for(let k=0;k<400;k++){ const s=combiner(e.n); if(!mx||Math.abs(s.v-e.cible)<Math.abs(mx.v-e.cible)) mx=s; } return {x:mx.s}; },
 a4sudoku:finiR([25000,45000]),
 a4fraction:qcmR(.65),
 a4parite(e,c,t){ if(S.p==='go'&&libreR(e)&&t>20000) return {s:11+hasard(10)}; },
 a4fugitif(e,c,t){ if(S.p!=='enq'||!e.m[moi]) return; if(!e.pub[moi]&&t>2500) return {pub:1}; if(e.r[moi]!==undefined||(e.f[moi]||0)>=2) return; c.a??=12000+hasard(15000); if(t<c.a) return; c.a=t+7000;
  const vus=[...e.m[moi],...Object.keys(e.pub).filter(i=>i!==moi&&e.m[i]).flatMap(i=>e.m[i])], l=cands(vus).filter(x=>!e.faux.some(f=>f[1]===x)); return {x:String(auPif(l.length?l:CENT))}; },
 a4trous:tapeR(.72),
 a4pari(e,c,t){ if(e.j[moi]===undefined) return; if(S.p==='mise'&&e.m[moi]===undefined&&t>1500) return {m:e.niv===1?(chance(.3)?3:2):e.niv===2?1:hasard(2)}; if(S.p==='q'&&e.r[moi]===undefined){ c.a??=2500+hasard(5000); if(t>c.a) return {c:chance([0,.9,.72,.5][e.niv])?e.c.b:hasard(4)}; } },
 a4somme(e,c,t){ const h=e.h[moi]; if(!h) return; if(S.p==='annonce'&&e.an[moi]===undefined&&t>2000) return {an:chance(.65)?Math.floor((h-1)/3):hasard(4)};
  if(S.p==='devine'&&e.r[moi]===undefined&&t>3000) return {x:String(Math.max(0,e.o.filter(i=>i!==moi).reduce((s,i)=>s+(e.an[i]===undefined||e.an[i]===3?5:[2,5,8][e.an[i]]),h)+R(-2,2)))}; },
 a4bzz(e,c,t){ if(S.p!=='tour'||e.v[e.t]!==moi) return; c.a??=900+hasard(1500); if(t<c.a) return; const b=JEUX.a4bzz.interdit(e,e.n); return {c:chance(.92)===b?1:0}; },
 a4heure:qcmR(.7),
 a4soldes:tapeR(.65),
 a4balance:qcmR(.65),
 a4intrus:qcmR(.6),
 a4chasse:finiR([10000,15000]),
 a4pyramide:tapeR(.65),
 a4tiers(e,c,t){ if(S.p!=='choix'||!libreR(e)||t<3000) return; const d=e.h.at(-1); return {x:String(Math.max(0,Math.min(100,d===undefined?R(15,40):Math.round(d*2/3)+R(-3,3))))}; },
 a4chaine(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=3000+hasard(6000); if(t>c.a) return {x:String(chance(.78-e.i*.07)?e.v:e.v+auPif([-2,-1,1,3,10]))}; },
 a4menteur:qcmR(.6),
 a4range:finiR([9000,15000])
});
})();
