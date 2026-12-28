'use strict';
// Jeux piquants à textes libres. Même modèle que dans jeux.js : init, action, fin, vue. Tout texte écrit par un joueur passe par esc().
const propre=(x,n)=>String(x??'').trim().slice(0,n), present=i=>S.j[i]&&!S.j[i].abs;
const formulaire=(l,max,b)=>`<form class="fiche" data-f="3">${l.map(t=>`<input maxlength="${max}" autocomplete="off" placeholder="${t}" aria-label="${t}">`).join('')}<button class="pri">${b}</button></form>`;
const file=(a,n)=>{ let l=[]; const m=melange(a); while(l.length<n) l=[...l,...m]; return l.slice(0,n); };
Object.assign(JEUX,{
 gage:{ico:'💣',nom:'Balance ou gage',txt:'Réponds, ou subis un gage ridicule',
  init(e){ const a=actifs(); e.l=file(a,a.length<4?a.length*3:a.length); e.q=tirerNeuf('BALANCE',BALANCE.length,e.l.length); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.l.length&&!present(e.l[e.i])) e.i++; if(e.i>=e.l.length||actifs().length<2) return terminer(); e.c=e.l[e.i]; e.x=''; e.g=null; e.ok=null; phase('choix',45000); },
  gages(e){ e.b=melange(actifs().filter(i=>i!==e.c))[0]; e.tr=tirerNeuf('GAGES',GAGES.length,3); phase('gage',20000); },
  action(e,p,a){ if(S.p==='choix'&&p===e.c){ const x=propre(a.x,120); if(x){ e.x=x; gagner(p,50); phase('res',9000); } else if(a.g) this.gages(e); }
   else if(S.p==='gage'&&p===e.b&&(e.tr.includes(a.t)||propre(a.x,100))){ e.g=e.tr.includes(a.t)?a.t:propre(a.x,100); phase('fait',90000); } else if(S.p==='fait'&&p!==e.c&&(a.v===0||a.v===1)){ e.ok=a.v; if(a.v) gagner(e.c,40); phase('res',5000); } },
  fin(e){ if(S.p==='choix') this.gages(e); else if(S.p==='gage'){ e.g=e.tr[0]; phase('fait',90000); } else if(S.p==='fait') phase('res',5000); else { e.i++; this.tour(e); } },
  vue(e){ const m=e.c===moi, q=`<div class="carte centre"><p>${m?'Question pour toi':'Question pour '+nom(e.c)}</p><h2>${BALANCE[e.q[e.i]]}</h2></div>`, t=`<p class="centre">${e.i+1} sur ${e.l.length}</p>`;
   if(S.p==='choix') return {a:t+q,o:m?saisie('Balance tout…',120):`<p class="centre">${nom(e.c)} hésite… 😏</p>`,f:m?'<button class="large faux" data-a=\'{"g":1}\'>💣 Jamais ! Je prends un gage</button>':''};
   if(S.p==='gage') return {a:t+`<h2 class="centre">💣 ${m?'Tu refuses':nom(e.c)+' refuse'} de répondre !</h2>`,b:e.b===moi?`<p class="centre">Choisis son gage :</p><div class="fiche">${e.tr.map(i=>`<button data-a='{"t":${+i}}'>${GAGES[i]}</button>`).join('')}</div>${autre('Ou invente ton gage…',100)}`:`<p class="centre">${nom(e.b)} choisit le gage…</p>`};
   if(S.p==='fait') return {a:t+`<div class="carte centre"><p>Gage pour ${m?'toi':nom(e.c)}</p><h2>${typeof e.g==='string'?esc(e.g):GAGES[e.g]}</h2></div>`,b:m?'<p class="centre">Fais-le ! L’autre valide quand c’est fait. Tu peux répondre dans le 💬 Chat.</p>':`<div class="choix"><button class="bon" data-a='{"v":1}'>✅ C’est fait</button><button class="faux" data-a='{"v":0}'>🐔 Dégonflé</button></div>`};
   return e.x?{a:t+q,b:`<div class="carte centre"><p>${nom(e.c)} avoue</p><h2>« ${esc(e.x)} »</h2></div>`}:{a:t+`<h2 class="centre">${e.ok?'👏 Gage réussi, +40 !':'🐔 Gage raté, zéro point !'}</h2>`}; }},
 connais:{ico:'🔍',nom:'Tu me connais ?',txt:'Devine ce que l’autre a répondu',
  init(e){ e.o=actifs(); e.r={}; e.p={}; phase('ecrire',75000); },
  debut(e){ const n=e.o.length, a=e.o.filter(present), l=file(a,n<4?a.length*4:a.length*(n<7?2:1)), q=tirerNeuf('CONNAIS',CONNAIS.length,l.length); e.l=melange([...l.map((d,i)=>({d,k:q[i]})),...Object.entries(e.p).map(([d,x])=>({d,...x}))]); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.l.length&&!present(e.l[e.i].d)) e.i++; if(e.i>=e.l.length||actifs().length<2) return terminer(); const x=e.l[e.i]; e.r=x.v!==undefined?{[x.d]:x.v}:{}; phase('vote',30000); },
  action(e,p,a){ if(S.p==='ecrire'){ if(!e.o.includes(p)||e.r[p]) return; if(Array.isArray(a.v)){ const v=a.v.map(x=>propre(x,60)); if(v.length!==4||v.some(x=>!x)||new Set(v.slice(1).map(norme)).size<3) return; const m=melange([1,2,3]); e.p[p]={q:v[0],c:m.map(i=>v[i]),v:m.indexOf(1)}; } else if(!a.non) return; e.r[p]=1; if(e.o.every(i=>e.r[i]||!present(i))) this.debut(e); }
   else if(S.p==='vote'&&e.r[p]===undefined){ const x=Number.isInteger(a.c)&&a.c>=0&&a.c<this.item(e).c.length?a.c:norme(propre(a.x,40))&&propre(a.x,40); if(!x&&x!==0) return; e.r[p]=x; if(tous(e.r)) this.res(e); } },
  item(e){ const x=e.l[e.i]; return x.q?x:{q:CONNAIS[x.k][0],c:CONNAIS[x.k][1]}; },
  res(e){ const d=e.l[e.i].d, v=e.r[d]; if(v!==undefined){ let k=0; for(const p in e.r) if(p!==d&&pareil(e.r[p])===pareil(v)){ gagner(p,50); k++; } if(k) gagner(d,20); } phase('res',6000); },
  fin(e){ if(S.p==='ecrire') this.debut(e); else if(S.p==='vote') this.res(e); else { e.i++; this.tour(e); } },
  vue(e){ if(S.p==='ecrire') return {a:'<h2 class="centre">Invente une question sur toi</h2><p class="centre">Les autres devront trouver la vraie réponse au milieu des pièges.</p>',o:!e.o.includes(moi)?'<p class="centre">Tu joueras à la prochaine partie.</p>':e.r[moi]?'<p class="centre">C’est noté 🤫 On attend les autres…</p>':formulaire(['Ta question (ex : mon pire cadeau ?)','La vraie réponse','Un piège','Un autre piège'],60,'Envoyer'),f:e.o.includes(moi)&&!e.r[moi]?`<button class="large" data-a='{"non":1}'>Pas d’idée, je passe</button>`:''};
   const x=e.l[e.i], q=this.item(e), m=x.d===moi, v=e.r[x.d], res=S.p==='res', fait=e.r[moi]!==undefined;
   return {a:`<p class="centre">${e.i+1} sur ${e.l.length}</p><div class="carte centre"><p>${m?'À propos de toi':'À propos de '+nom(x.d)}</p><h2>${x.q?esc(x.q):q.q}</h2></div>`,
    b:`<div class="choix">${q.c.map((t,i)=>`<button ${res||fait?'disabled':`data-a='{"c":${i}}'`} class="${res?(i===v?'bon plein':e.r[moi]===i?'faux plein':''):fait&&e.r[moi]===i?'sel plein':''}">${x.q?esc(t):t}</button>`).join('')}</div>`,
    d:res?(v===undefined?`<h2 class="centre">${nom(x.d)} n’a pas répondu 🙄</h2>`:S.ordre.filter(i=>i!==x.d&&e.r[i]!==undefined).map(i=>rang(nom(i)+(typeof e.r[i]==='string'?' : '+esc(e.r[i]):''),pareil(e.r[i])===pareil(v)?'✅ +50':'❌')).join('')):`<p class="centre">${fait?(m&&x.q?'C’est ta question ! ':'')+'On attend…':m?'Réponds la vérité, en secret':'Devine ce que '+nom(x.d)+' va répondre'}</p>`,...(res?typeof v==='string'?{o:`<div class="carte centre"><p>${nom(x.d)} a répondu autre chose</p><h2>« ${esc(v)} »</h2></div>`}:{}:fait||x.q?{}:{o:autre(m?'Autre chose ? Ta vraie réponse…':'Autre chose ? Écris ce que tu devines…',40)})}; }},
 grill:{ico:'🔥',nom:'Le grill',txt:'60 secondes de questions, un seul joker',
  init(e){ const a=melange(actifs()); e.l=a.slice(0,5); e.i=0; e.q=tirerNeuf('GRILL',GRILL.length,GRILL.length,25*e.l.length); e.k=0; this.tour(e); },
  tour(e){ while(e.i<e.l.length&&!present(e.l[e.i])) e.i++; if(e.i>=e.l.length||actifs().length<2) return terminer(); e.c=e.l[e.i]; e.h=[]; e.jo=1; phase('pret',5000); },
  action(e,p,a){ if(S.p!=='grill'||p!==e.c||a.k2!==undefined&&a.k2!==e.k) return; const x=propre(a.x,60); if(x){ e.h.push([this.q(e),x]); gagner(p,10); e.k++; } else if(a.jo&&e.jo){ e.jo=0; e.h.push([this.q(e),'🃏 joker']); e.k++; } if(e.h.length>=30) phase('res',15000); },
  q:e=>e.q[e.k%e.q.length],
  fin(e){ if(S.p==='pret') phase('grill',60000); else if(S.p==='grill'){ e.k++; phase('res',15000); } else { e.i++; this.tour(e); } },
  vue(e){ const m=e.c===moi, h=l=>l.map(([q,x])=>`<div class="rang gr"><span>${GRILL[q]}</span><b>${esc(x)}</b></div>`).join('');
   if(S.p==='pret') return {a:`<div class="gros centre">🔥</div><h2 class="centre">${m?'Tu passes':nom(e.c)+' passe'} sur le grill !</h2><p class="centre">${m?'Réponds sans réfléchir, le plus de fois possible. Un seul joker.':'Prépare-toi à lire ses réponses…'}</p>`};
   if(S.p==='res') return {a:`<h2 class="centre">🔥 ${nom(e.c)} : ${e.h.filter(x=>x[1]!=='🃏 joker').length} réponses</h2>`,b:h(e.h)||'<p class="centre">Aucune réponse… bien grillé !</p>'};
   return {a:`<div class="carte centre"><p>${m?'Vite, réponds !':nom(e.c)+' doit répondre'}</p><h2>${GRILL[this.q(e)]}</h2></div>`,o:m?saisie('Réponds vite…',60):'',f:m?(e.jo?`<button class="large" data-a='{"jo":1,"k2":${+e.k}}'>🃏 Joker (un seul !)</button>`:'<p class="centre">Plus de joker 😈</p>'):h(e.h.slice(-5).reverse())}; }},
 perso:{ico:'✍️',nom:'Vos questions',txt:'Écrivez vos questions, tout le monde répond',
  init(e){ e.o=actifs(); e.r={}; e.w=[]; phase('ecrire',90000); },
  debut(e){ const v=melange(e.w).slice(0,10), n=Math.max(0,6-v.length); e.l=melange([...v,...tirerNeuf('BALANCE',BALANCE.length,n)]); e.i=0; this.tour(e); }, tour(e){ if(actifs().length<2) return terminer(); e.r={}; phase('rep',60000); },
  action(e,p,a){ if(e.r[p]!==undefined) return; if(S.p==='ecrire'){ if(!e.o.includes(p)||!Array.isArray(a.v)) return; const v=a.v.slice(0,3).map(x=>propre(x,90)).filter(Boolean); if(!v.length) return; e.w.push(...v); e.r[p]=1; if(e.o.every(i=>e.r[i]||!present(i))) this.debut(e); }
   else if(S.p==='rep'){ const x=propre(a.x,120); if(!x&&!a.non) return; e.r[p]=x; if(x) gagner(p,15); if(tous(e.r)) phase('res',12000); } },
  fin(e){ if(S.p==='ecrire') this.debut(e); else if(S.p==='rep') phase('res',12000); else if(++e.i<e.l.length) this.tour(e); else terminer(); },
  vue(e){ if(S.p==='ecrire') return {a:'<h2 class="centre">Écris 1 à 3 questions en secret</h2><p class="centre">Le jeu les mélange avec les siennes. Personne ne saura qui les a écrites… 😈</p>',o:!e.o.includes(moi)?'<p class="centre">On écrit les questions, tu réponds juste après.</p>':e.r[moi]?'<p class="centre">C’est noté 🤫 On attend les autres…</p>':formulaire(['Question 1','Question 2 (si tu veux)','Question 3 (si tu veux)'],90,'Envoyer')};
   const q=e.l[e.i], a=`<p class="centre">${e.i+1} sur ${e.l.length}</p><div class="carte centre"><h2>${typeof q==='string'?esc(q):BALANCE[q]}</h2></div>`;
   if(S.p==='res') return {a,b:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>`<div class="rang gr"><span>${nom(i)}</span><b>${esc(e.r[i])||'🐔 passe'}</b></div>`).join('')||'<p class="centre">Personne n’a répondu !</p>'};
   return {a,o:e.r[moi]===undefined?saisie('Ta réponse, cachée pour l’instant…',120):attente(e),f:e.r[moi]===undefined?`<button class="large" data-a='{"non":1}'>🐔 Je passe</button>`:''}; }}
});
