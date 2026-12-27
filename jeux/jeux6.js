'use strict';
// Jeux de cartes et jeux de confidences. Même modèle que dans jeux.js : init, action, fin, vue.
// Une carte = 0 à 51 : couleur = partie entière de c/13, valeur = c%13 (0 = as, 10 = valet, 12 = roi).
const VALEURS=['A','2','3','4','5','6','7','8','9','10','V','D','R'], ENSEIGNES=['♠','♥','♦','♣'], NOMS_C=['pique','cœur','carreau','trèfle'], NOMS_V=['as','2','3','4','5','6','7','8','9','10','valets','dames','rois'];
const val=c=>c%13, coul=c=>Math.floor(c/13), force=c=>val(c)||13, paquetCartes=()=>melange(Array(52).keys());
const carte=(c,att='',cls='')=>`<button class="cj ${coul(c)===1||coul(c)===2?'ro':''} ${cls}" ${att||'disabled'} aria-label="${VALEURS[val(c)]} de ${NOMS_C[coul(c)]}"><b>${VALEURS[val(c)]}</b>${ENSEIGNES[coul(c)]}\uFE0E</button>`;
const dos=(n=1)=>`<span class="cj dos">${n>1?n:''}</span>`, mainC=h=>`<div class="mainc">${h}</div>`, trier=l=>[...l].sort((a,b)=>coul(a)-coul(b)||val(a)-val(b));
const adversaires=(e,g)=>`<div class="advs">${e.o.filter(i=>i!==moi).map(i=>`<span class="jo ${e.o[e.t]===i?'moi':''}">${nom(i)} 🃏 ${e.m[i].length}${g?g(i):''}</span>`).join('')}</div>`;
const attente=e=>`<p class="centre">${Object.keys(e.r).length} sur ${actifs().length} ont répondu…</p>`;
Object.assign(JEUX,{
 huit:{ico:'🃏',nom:'Huit américain',txt:'Vide ta main : même couleur ou même valeur',long:1,
  init(e){ e.o=melange(actifs()); const p=paquetCartes(), n=e.o.length>5?5:7; e.m={}; for(const i of e.o) e.m[i]=p.splice(0,n); const k=p.findIndex(c=>![0,1,7,10].includes(val(c))); e.d=p.splice(k,1); e.pi=p; e.co=coul(e.d[0]); e.t=0; e.s=1; e.a=0; e.n=0; e.x=''; phase('tour',30000); },
  prendre(e,p,n){ let k=0; for(;k<n;k++){ if(!e.pi.length){ e.pi=melange(e.d.slice(0,-1)); e.d=e.d.slice(-1); } if(!e.pi.length) break; e.m[p].push(e.pi.pop()); } return k; },
  peut:(e,c)=>val(c)===7||coul(c)===e.co||val(c)===val(e.d.at(-1)),
  apres(e,n=1){ e.t=((e.t+e.s*n)%e.o.length+e.o.length)%e.o.length; e.a=0; if(++e.n>250) return this.gagne(e); phase('tour',30000); },
  gagne(e){ const l=[...e.o].sort((a,b)=>e.m[a].length-e.m[b].length); e.g=l[0]; l.forEach((p,i)=>gagner(p,i?Math.max(0,60-e.m[p].length*8):150)); phase('res',7000); },
  poser(e,p,c,co){ const m=e.m[p]; m.splice(m.indexOf(c),1); e.d.push(c); e.co=coul(c); const v=val(c), n=e.o.length; e.x=''; if(!m.length) return this.gagne(e);
   const sv=e.o[((e.t+e.s)%n+n)%n]; if(v===7){ e.co=co; e.x=`${NOMS_C[co]} demandé`; return this.apres(e); }
   if(v===1){ e.x=`+${this.prendre(e,sv,2)} cartes pour ${S.j[sv].n}, qui passe son tour`; return this.apres(e,2); } if(v===10){ e.x=`${S.j[sv].n} passe son tour`; return this.apres(e,2); }
   if(v===0){ e.s=-e.s; e.x=n===2?'As : on rejoue':'As : on change de sens'; return this.apres(e,n===2?2:1); } this.apres(e); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]) return; if(a.p){ if(e.a) this.apres(e); else if(!this.prendre(e,p,1)) this.apres(e); else if(this.peut(e,e.m[p].at(-1))) e.a=1; else { e.x=`${S.j[p].n} a pioché`; this.apres(e); } }
   else if(e.m[p].includes(a.c)&&this.peut(e,a.c)&&(!e.a||a.c===e.m[p].at(-1))&&(val(a.c)!==7||[0,1,2,3].includes(a.co))) this.poser(e,p,a.c,a.co); },
  fin(e){ if(S.p==='res') return terminer(); const p=e.o[e.t]; if(!e.a) this.prendre(e,p,1); e.x=`${S.j[p].n} a pioché`; this.apres(e); },
  local(x){ if(x==='non') loc.h8=null; else loc.h8={p:S.pas,c:+x}; rendre(); },
  vue(e){ if(S.p==='res') return {a:`<h2 class="centre">🏆 ${nom(e.g)} a gagné la partie !</h2>`,b:e.o.map(i=>rang(nom(i),e.m[i].length+' carte(s)')).join('')};
   const t=e.o[e.t]===moi, m=e.m[moi], h=loc.h8?.p===S.pas?loc.h8.c:-1;
   return {a:`<h2 class="centre">${t?'À toi !':'Au tour de '+nom(e.o[e.t])}</h2>${adversaires(e,i=>e.m[i].length===1?' ⚠️':'')}`,
    b:`<div class="tapis">${dos(e.pi.length)}${carte(e.d.at(-1))}<div class="${e.co===1||e.co===2?'rj':''}"><small>Couleur</small><br><b class="ens">${ENSEIGNES[e.co]}\uFE0E</b></div></div><p class="centre">${esc(e.x)||'&nbsp;'}</p>`,
    d:!m?'<p class="centre">Tu joueras à la prochaine partie.</p>':h>=0?`<h2 class="centre">Quelle couleur tu demandes ?</h2><div class="choix">${ENSEIGNES.map((s,i)=>`<button data-a='{"c":${h},"co":${i}}'>${s}\uFE0E ${NOMS_C[i]}</button>`).join('')}</div>`
     :mainC(trier(m).map(c=>{ const ok=t&&this.peut(e,c)&&(!e.a||c===m.at(-1)); return carte(c,ok?(val(c)===7?`data-x="${c}"`:`data-a='{"c":${c}}'`):'',ok?'ok':''); }).join(''))+(t?`<button class="pri large" data-a='{"p":1}'>${e.a?'Passer':'Piocher une carte'}</button>`:''),
    f:'<p class="aidec">8 = choisis la couleur · 2 = l’autre pioche 2 · valet = il passe · as = change de sens (à deux, tu rejoues)</p>'}; }},
 menteur:{ico:'🤥',nom:'Menteur',txt:'Pose tes cartes cachées… et bluffe',long:1,
  init(e){ e.o=melange(actifs()); const gr=e.o.length>4, p=paquetCartes().filter(c=>gr||val(c)===0||val(c)>5); e.vs=gr?[...Array(13).keys()]:[6,7,8,9,10,11,12,0]; e.m={}; for(const i of e.o) e.m[i]=p.splice(0,gr?5:8); e.t=0; e.v=0; e.ta=[]; e.po=[]; e.n=0; phase('pose',35000); },
  poser(e,l){ const p=e.o[e.t]; e.m[p]=e.m[p].filter(c=>!l.includes(c)); e.po=l; e.ta.push(...l); e.r={}; phase('doute',12000); },
  suite(e){ const p=e.o[e.t]; if(!e.m[p].length||++e.n>90) return this.gagne(e); e.t=(e.t+1)%e.o.length; e.v=(e.v+1)%e.vs.length; e.po=[]; phase('pose',35000); },
  gagne(e){ const l=[...e.o].sort((a,b)=>e.m[a].length-e.m[b].length); e.g=l[0]; l.forEach((p,i)=>gagner(p,i?Math.max(0,70-e.m[p].length*5):150)); phase('res',7000); },
  action(e,p,a){ if(!e.m[p]) return; const q=e.o[e.t];
   if(S.p==='pose'&&p===q){ const l=Array.isArray(a.c)?[...new Set(a.c)].filter(c=>e.m[p].includes(c)):[]; if(l.length&&l.length<5) this.poser(e,l); }
   else if(S.p==='doute'&&p!==q){ if(a.m){ e.ac=p; e.me=e.po.some(c=>val(c)!==e.vs[e.v]); const perd=e.me?q:p; e.nb=e.ta.length; e.m[perd].push(...e.ta); e.ta=[]; phase('verdict',5000); } else { e.r[p]=1; if(e.o.every(i=>i===q||e.r[i]||!S.j[i]||S.j[i].abs)) this.suite(e); } } },
  fin(e){ if(S.p==='pose'){ const m=e.m[e.o[e.t]], l=m.filter(c=>val(c)===e.vs[e.v]); this.poser(e,l.length?l:[m[0]]); } else if(S.p==='res') terminer(); else this.suite(e); },
  local(x){ const s=loc.sl?.p===S.pas?loc.sl:loc.sl={p:S.pas,l:[]}; if(x==='go'){ if(s.l.length) agir({c:s.l}); } else { const c=+x, k=s.l.indexOf(c); if(k>=0) s.l.splice(k,1); else if(s.l.length<4) s.l.push(c); } rendre(); },
  vue(e){ if(S.p==='res') return {a:`<h2 class="centre">🏆 ${nom(e.g)} a gagné !</h2>`,b:e.o.map(i=>rang(nom(i),e.m[i].length+' carte(s)')).join('')};
   const q=e.o[e.t], t=q===moi, v=NOMS_V[e.vs[e.v]], m=e.m[moi], s=loc.sl?.p===S.pas?loc.sl.l:[], jeu=c=>mainC([...m].sort((a,b)=>e.vs.indexOf(val(a))-e.vs.indexOf(val(b))).map(c).join(''));
   const r={a:`${adversaires(e)}<div class="tapis">${dos(e.ta.length)}<div><small>Cartes sur la table</small><br><b class="ens">${e.ta.length}</b></div></div>`};
   if(S.p==='verdict') return {a:`<h2 class="centre">${nom(e.ac)} crie : menteur !</h2><div class="tapis">${e.po.map(c=>carte(c)).join('')}</div><h2 class="centre">${e.me?`😈 ${nom(q)} mentait !`:`😇 ${nom(q)} disait la vérité !`}</h2><p class="centre">${nom(e.me?q:e.ac)} ramasse ${+e.nb} carte(s)</p>`};
   if(!m) return {...r,b:'<p class="centre">Tu joueras à la prochaine partie.</p>'};
   if(S.p==='doute') return {...r,b:`<h2 class="centre">${t?'Tu as':nom(q)+' a'} posé ${e.po.length} carte(s) en disant « ${v} »</h2>`,d:t?'<p class="centre">Reste calme… 😶</p>':e.r[moi]?'<p class="centre">Tu le crois. On attend…</p>':`<div class="choix"><button class="faux" data-a='{"m":1}'>🤥 Menteur !</button><button class="bon" data-a='{"ok":1}'>😇 Je te crois</button></div>`,f:jeu(c=>carte(c))};
   return {...r,b:`<h2 class="centre">${t?'À toi : annonce des «&nbsp;'+v+'&nbsp;»':nom(q)+' doit annoncer des «&nbsp;'+v+'&nbsp;»'}</h2>${t?'<p class="centre">Choisis 1 à 4 cartes. Tu as le droit de mentir.</p>':''}`,d:jeu(c=>carte(c,t?`data-x="${c}"`:'',t?(s.includes(c)?'pri2':'ok'):''))+(t?`<button class="pri large" data-x="go" ${s.length?'':'disabled'}>Poser ${s.length||''} carte(s) cachée(s)</button>`:'')}; }},
 bataille:{ico:'⚔️',nom:'Bataille',txt:'La plus forte carte rafle tout',
  init(e){ e.i=0; e.g={}; e.pot=0; e.pi=paquetCartes(); this.tour(e); }, tour(e){ e.r={}; if(e.pi.length<actifs().length) e.pi=paquetCartes(); phase('tire',9000); },
  action(e,p,a){ if(S.p!=='tire'||!a.t||e.r[p]!==undefined) return; e.r[p]=e.pi.pop(); if(tous(e.r)) this.res(e); },
  res(e){ const l=Object.entries(e.r), mx=Math.max(...l.map(x=>force(x[1]))), b=l.filter(x=>force(x[1])===mx); e.pot+=l.length; e.w=b.length===1?b[0][0]:null; e.gp=e.pot; if(e.w){ e.g[e.w]=(e.g[e.w]||0)+e.pot; gagner(e.w,e.pot*5); e.pot=0; } phase('res',3000); },
  fin(e){ if(S.p==='tire'){ for(const i of actifs()) if(e.r[i]===undefined) e.r[i]=e.pi.pop(); this.res(e); } else if(++e.i<12) this.tour(e); else terminer(); },
  vue(e){ const res=S.p==='res'; return {a:`<p class="centre">Tour ${e.i+1} sur 12${e.pot&&!res?` · 💥 ${e.pot} cartes en jeu !`:''}</p>`,
   b:`<div class="tapis">${S.ordre.filter(i=>e.r[i]!==undefined||!S.j[i].abs).map(i=>`<div>${e.r[i]===undefined?dos():res||i===moi?carte(e.r[i],'',res&&e.w===i?'gagne':''):dos()}<small>${nom(i)}<br>${+(e.g[i]||0)} gagnée(s)</small></div>`).join('')}</div>`,
   d:res?`<h2 class="centre">${e.w?`${nom(e.w)} rafle ${e.gp} cartes !`:'💥 Bataille ! Les cartes restent en jeu'}</h2>`:e.r[moi]===undefined?`<button class="pri large" data-a='{"t":1}'>Retourner ma carte</button>`:'<p class="centre">On attend les autres…</p>'}; }},
 mise:{ico:'💎',nom:'La mise secrète',txt:'Une carte chacun : qui mise le plus gagne',
  init(e){ e.i=0; e.v=melange([1,2,3,4,5,6,7]); e.o=actifs(); e.m={}; for(const i of e.o) e.m[i]=[1,2,3,4,5,6,7]; e.pot=0; e.g={}; this.tour(e); }, tour(e){ e.r={}; e.pot+=e.v[e.i]; phase('mise',25000); },
  action(e,p,a){ if(S.p!=='mise'||e.r[p]!==undefined||!e.m[p]?.includes(a.c)) return; e.r[p]=a.c; if(e.o.every(i=>e.r[i]!==undefined||!S.j[i]||S.j[i].abs)) this.res(e); },
  res(e){ for(const i of e.o) if(e.r[i]===undefined) e.r[i]=Math.min(...e.m[i]); for(const i of e.o) e.m[i]=e.m[i].filter(c=>c!==e.r[i]); const mx=Math.max(...e.o.map(i=>e.r[i])), b=e.o.filter(i=>e.r[i]===mx); e.w=b.length===1?b[0]:null; e.gp=e.pot; if(e.w){ e.g[e.w]=(e.g[e.w]||0)+e.pot; gagner(e.w,e.pot*10); e.pot=0; } phase('res',4500); },
  fin(e){ if(S.p==='mise') this.res(e); else if(++e.i<7) this.tour(e); else terminer(); },
  vue(e){ const res=S.p==='res'; return {a:`<p class="centre">Tour ${e.i+1} sur 7</p><h2 class="centre">💎 ${res?e.gp:e.pot} point(s) à gagner</h2>`,
   b:`<div class="tapis">${e.o.map(i=>`<div>${e.r[i]===undefined?'<span class="cj vide">?</span>':res?`<span class="cj nb ${e.w===i?'gagne':''}">${+e.r[i]}</span>`:dos()}<small>${nom(i)}<br>${+(e.g[i]||0)} 💎</small></div>`).join('')}</div>`,
   d:res?`<h2 class="centre">${e.w?nom(e.w)+' remporte la mise !':'Égalité ! Les points s’ajoutent au tour suivant'}</h2>`:!e.m[moi]?'<p class="centre">Tu joueras à la prochaine partie.</p>':e.r[moi]!==undefined?'<p class="centre">Mise cachée. On attend…</p>':`<p class="centre">Choisis ta carte. Chacune ne sert qu’une fois !</p>${mainC(e.m[moi].map(c=>`<button class="cj nb ok" data-a='{"c":${c}}' aria-label="Miser ${c}">${c}</button>`).join(''))}`}; }},
 vingtun:{ico:'2️⃣1️⃣',nom:'Vingt et un',txt:'Approche-toi de 21 sans dépasser',
  total(l){ let t=l.reduce((s,c)=>s+(val(c)?Math.min(10,val(c)+1):11),0), a=l.filter(c=>!val(c)).length; while(t>21&&a--) t-=10; return t; },
  init(e){ e.i=0; this.tour(e); }, tour(e){ e.pi=[...paquetCartes(),...paquetCartes()]; e.o=actifs(); e.m={}; e.r={}; for(const i of e.o) e.m[i]=e.pi.splice(0,2); phase('tour',30000); },
  action(e,p,a){ if(S.p!=='tour'||!e.m[p]||e.r[p]) return; if(a.t){ if(a.n!==e.m[p].length) return; e.m[p].push(e.pi.pop()); if(this.total(e.m[p])>=21) e.r[p]=1; } else if(a.s) e.r[p]=1; if(e.o.every(i=>e.r[i]||!S.j[i]||S.j[i].abs)) this.res(e); },
  res(e){ const ok=e.o.filter(i=>this.total(e.m[i])<22), mx=Math.max(0,...ok.map(i=>this.total(e.m[i]))); e.w=ok.filter(i=>this.total(e.m[i])===mx); for(const i of e.w) gagner(i,mx===21?60:40); phase('res',5000); },
  fin(e){ if(S.p==='tour') this.res(e); else if(++e.i<5) this.tour(e); else terminer(); },
  vue(e){ const res=S.p==='res', m=e.m[moi], t=m&&this.total(m); return {a:`<p class="centre">Manche ${e.i+1} sur 5</p>`,
   b:e.o.filter(i=>i!==moi).map(i=>`<div class="tapis petit"><b>${nom(i)}</b>${res?e.m[i].map(c=>carte(c)).join('')+`<b>${this.total(e.m[i])}${this.total(e.m[i])>21?' 💥':''}</b>`:dos(e.m[i].length)+(e.r[i]?'<small>a fini</small>':'<small>réfléchit…</small>')}</div>`).join(''),
   d:m?`${mainC(m.map(c=>carte(c)).join(''))}<h2 class="centre">Tu as ${t}${t>21?' : perdu 💥':t===21?' : parfait ! 🎯':''}</h2>`:'<p class="centre">Tu joueras à la prochaine manche.</p>',
   f:res?`<h2 class="centre">${e.w.length?'🏆 '+e.w.map(nom).join(' et '):'Tout le monde a dépassé 😂'}</h2>`:m&&!e.r[moi]?`<div class="choix"><button class="pri" data-a='{"t":1,"n":${m.length}}'>Encore une carte</button><button data-a='{"s":1}'>Je m’arrête</button></div>`:m?'<p class="centre">On attend les autres…</p>':''}; }},
 plusmoins:{ico:'🔼',nom:'Plus haut, plus bas',txt:'Devine la carte suivante',
  init(e){ e.i=0; e.pi=paquetCartes(); e.c=e.pi.pop(); e.se={}; this.tour(e); }, tour(e){ e.r={}; e.nv=null; phase('pari',12000); },
  action(e,p,a){ if(S.p!=='pari'||e.r[p]!==undefined||![0,1].includes(a.c)) return; e.r[p]=a.c; if(tous(e.r)) this.res(e); },
  res(e){ e.nv=e.pi.pop(); const d=val(e.nv)-val(e.c); e.b={}; for(const p in e.r){ e.b[p]=!d||(d>0)===!!e.r[p]; e.se[p]=e.b[p]?(e.se[p]||0)+1:0; if(e.b[p]) gagner(p,5+5*Math.min(6,e.se[p])); } phase('res',3200); },
  fin(e){ if(S.p==='pari') this.res(e); else { e.c=e.nv; if(++e.i<12) this.tour(e); else terminer(); } },
  vue(e){ const res=S.p==='res'; return {a:`<p class="centre">Carte ${e.i+1} sur 12 · de l’as (la plus basse) au roi</p>`,b:`<div class="tapis">${carte(e.c)}${res?carte(e.nv,'','gagne'):'<span class="cj vide">?</span>'}</div>`,
   d:res?S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+(e.r[i]?' 🔼':' 🔽'),e.b[i]?'✅ série de '+(+e.se[i]):'❌')).join('')||'<p class="centre">Personne n’a parié !</p>':e.r[moi]===undefined?`<div class="choix"><button data-a='{"c":1}'>🔼 Plus haut</button><button data-a='{"c":0}'>🔽 Plus bas</button></div>`:attente(e)}; }},
 quide:{ico:'🌶️',nom:'Qui de nous ?',txt:'Votez en secret : qui est le pire ?',
  init(e){ e.i=0; e.q=tirerNeuf('QUIDE',QUIDE.length,8); this.tour(e); }, tour(e){ e.r={}; e.o=actifs(); phase('vote',25000); },
  action(e,p,a){ if(S.p!=='vote'||e.r[p]!==undefined||!e.o.includes(a.v)) return; e.r[p]=a.v; if(tous(e.r)) this.res(e); },
  res(e){ e.n={}; for(const p in e.r) e.n[e.r[p]]=(e.n[e.r[p]]||0)+1; const mx=Math.max(0,...Object.values(e.n)); if(mx>1) for(const p in e.r) if(e.n[e.r[p]]===mx) gagner(p,25); phase('res',6000); },
  fin(e){ if(S.p==='vote') this.res(e); else if(++e.i<8) this.tour(e); else terminer(); },
  vue(e){ const res=S.p==='res', d=Object.keys(e.r).length>1&&new Set(Object.values(e.r)).size===1; return {a:`<p class="centre">${e.i+1} sur 8</p><h2 class="centre">Qui de nous ${QUIDE[e.q[e.i]]} ?</h2>`,
   b:res?`<h2 class="centre">${d?'😂 Tout le monde est d’accord !':'🔥 Pas d’accord… expliquez-vous !'}</h2>${Object.keys(e.r).map(p=>rang(nom(p)+' a choisi',nom(e.r[p]))).join('')}`:e.r[moi]===undefined?`<div class="choix">${e.o.map(i=>`<button data-a='{"v":"${esc(i)}"}'>${i===moi?'🙋 Moi':nom(i)}</button>`).join('')}</div>`:attente(e)}; }},
 jamais:{ico:'🙈',nom:'Je n’ai jamais',txt:'Avoue tout… ou presque',
  init(e){ e.i=0; e.q=tirerNeuf('JAMAIS',JAMAIS.length,10); this.tour(e); }, tour(e){ e.r={}; phase('vote',25000); },
  action(e,p,a){ if(S.p!=='vote'||e.r[p]!==undefined||![0,1].includes(a.c)) return; e.r[p]=a.c; if(a.c) gagner(p,10); if(tous(e.r)) phase('res',6000); },
  fin(e){ if(S.p==='vote') phase('res',6000); else if(++e.i<10) this.tour(e); else terminer(); },
  vue(e){ const l=S.ordre.filter(i=>e.r[i]===1); return {a:`<p class="centre">${e.i+1} sur 10</p><h2 class="centre">Je n’ai jamais ${JAMAIS[e.q[e.i]]}</h2>`,
   b:S.p==='res'?`<h2 class="centre">${l.length?'😳 '+l.map(nom).join(', ')+' : raconte !':'😇 Que des anges ici…'}</h2>${S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.r[i]?'😳 déjà fait':'😇 jamais')).join('')}`:e.r[moi]===undefined?`<div class="choix"><button data-a='{"c":1}'>😳 Je l’ai déjà fait</button><button data-a='{"c":0}'>😇 Jamais</button></div>`:attente(e),f:'<p class="aidec">10 points par aveu : le plus grand vécu gagne !</p>'}; }}
});
