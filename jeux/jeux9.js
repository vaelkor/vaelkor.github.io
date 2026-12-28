'use strict';
// Trois jeux piquants de plus. Même modèle que jeux7.js ; tout texte écrit par un joueur passe par esc().
Object.assign(JEUX,{
 flag:{ico:'🚩',nom:'Red flag ou green flag',txt:'Tu fuis ou tu craques ?',
  init(e){ e.i=0; e.q=tirerNeuf('FLAGS',FLAGS.length,10); e.m=0; this.tour(e); }, tour(e){ if(actifs().length<2) return terminer(); e.r={}; phase('vote',25000); },
  action(e,p,a){ if(S.p!=='vote'||e.r[p]!==undefined) return; const x=[0,1].includes(a.c)?a.c:propre(a.x,60); if(!x&&x!==0) return; e.r[p]=x; if(tous(e.r)) this.res(e); },
  res(e){ const v=Object.values(e.r); for(const p in e.r) if(typeof e.r[p]==='string') gagner(p,10); for(const c of [0,1]){ const l=Object.keys(e.r).filter(p=>e.r[p]===c); if(l.length>1) for(const p of l) gagner(p,l.length===v.length?20:10); } if(v.length>1&&new Set(v).size===1) e.m++; phase('res',6500); },
  fin(e){ if(S.p==='vote') this.res(e); else if(++e.i<10) this.tour(e); else terminer(); },
  vue(e){ const res=S.p==='res', v=Object.values(e.r), ok=v.length>1&&new Set(v).size===1; return {a:`<p class="centre">${e.i+1} sur 10 · d’accord ${+e.m} fois</p><div class="carte centre"><p>La personne qui te plaît…</p><h2>${FLAGS[e.q[e.i]]}</h2></div>`,
   b:res?`<h2 class="centre">${!v.length?'Personne n’a voté !':ok&&typeof v[0]==='number'?(v[0]?'🚩 Fuyez tous !':'💚 Adopté à l’unanimité !'):v.length>1?'🔥 Pas d’accord… défendez-vous !':'Un seul vote…'}</h2>${S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),typeof e.r[i]==='string'?'🤷 '+esc(e.r[i]):e.r[i]?'🚩 Red flag':'💚 Green flag')).join('')}`:e.r[moi]===undefined?`<div class="choix"><button class="faux" data-a='{"c":1}'>🚩 Red flag</button><button class="bon" data-a='{"c":0}'>💚 Green flag</button></div>`:attente(e),...(!res&&e.r[moi]===undefined?{o:autre('Ça dépend… explique')}:{}),f:'<p class="aidec">Plus vous êtes d’accord, plus vous marquez.</p>'}; }},
 drague:{ico:'💘',nom:'La pire drague',txt:'Écris la réplique la plus nulle du monde',
  init(e){ e.i=0; e.q=tirerNeuf('DRAGUES',DRAGUES.length,3); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.r={}; e.m={}; e.l=[]; phase('ecrit',75000); },
  action(e,p,a){ if(S.p==='ecrit'&&!e.t[p]){ const x=propre(a.x,120); if(x){ e.t[p]=x; if(tous(e.t)) this.lire(e); } }
   else if(S.p==='note'&&p!==e.l[e.j]&&e.r[p]===undefined&&[1,2,3,4,5].includes(a.c)){ e.r[p]=a.c; if(actifs().every(i=>i===e.l[e.j]||e.r[i]!==undefined)) this.clore(e); } },
  lire(e){ e.l=melange(Object.keys(e.t)); e.j=-1; this.suite(e); },
  suite(e){ if(++e.j>=e.l.length) return this.bilan(e); e.r={}; phase('note',20000); },
  clore(e){ const v=Object.values(e.r); e.m[e.l[e.j]]=v.length?v.reduce((a,b)=>a+b,0)/v.length:0; this.suite(e); },
  bilan(e){ const h=Math.max(0,...Object.values(e.m)); for(const p in e.m) gagner(p,Math.round(e.m[p]*12)+(h&&e.m[p]===h?20:0)); e.l.sort((a,b)=>e.m[b]-e.m[a]); phase('res',11000); },
  fin(e){ if(S.p==='ecrit') this.lire(e); else if(S.p==='note') this.clore(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Manche ${e.i+1} sur 3</p><div class="carte centre"><p>Écris la pire réplique de drague…</p><h2>${DRAGUES[e.q[e.i]]}</h2></div>`;
   if(S.p==='ecrit') return {a,o:e.t[moi]?`<p class="centre">C’est envoyé 😏 ${Object.keys(e.t).length} sur ${actifs().length} ont fini</p>`:saisie('Ta réplique la plus nulle…',120)};
   if(S.p==='note'){ const q=e.l[e.j], m=q===moi; return {a,t:`<div class="carte centre"><p>Réplique ${e.j+1} sur ${e.l.length}</p><h2>« ${esc(e.t[q])} »</h2></div>`,n:m?'<h2 class="centre">C’est la tienne ! Assume. 🫣</h2>':e.r[moi]?`<h2 class="centre">${'💘'.repeat(+e.r[moi])}</h2>`:`<p class="centre">C’est nul à quel point ? (5 = légendaire)</p><div class="notes">${[1,2,3,4,5].map(n=>`<button data-a='{"c":${n}}' aria-label="${n} sur 5">${n}<br>💘</button>`).join('')}</div>`}; }
   return {a,r:e.l.map((i,k)=>`<div class="rang gr"><span>${k===0||e.m[i]===e.m[e.l[0]]?'🏆 ':''}${nom(i)} · ${(+e.m[i]).toFixed(1).replace('.',',')} 💘</span><b>« ${esc(e.t[i])} »</b></div>`).join('')||'<h2 class="centre">Personne n’a osé ! 🐔</h2>'}; }},
 capcap:{ico:'🫣',nom:'Cap ou pas cap ?',txt:'L’autre va-t-il se dégonfler ?',
  init(e){ const a=actifs(); e.l=file(a,a.length<4?a.length*3:a.length); e.q=tirerNeuf('CAPS',CAPS.length,e.l.length); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.l.length&&!present(e.l[e.i])) e.i++; if(e.i>=e.l.length||actifs().length<2) return terminer(); e.c=e.l[e.i]; e.r={}; e.ok=null; phase('vote',30000); },
  action(e,p,a){ if(S.p==='vote'&&e.r[p]===undefined&&[0,1].includes(a.c)){ e.r[p]=a.c; if(tous(e.r)) this.res(e); } else if(S.p==='fait'&&p!==e.c&&[0,1].includes(a.v)){ e.ok=a.v; gagner(e.c,a.v?60:0); phase('res',5000); } },
  res(e){ const v=e.r[e.c]; if(v!==undefined) for(const p in e.r) if(p!==e.c&&e.r[p]===v) gagner(p,30); if(v===1) phase('fait',120000); else phase('res',6000); },
  fin(e){ if(S.p==='vote') this.res(e); else if(S.p==='fait') phase('res',5000); else { e.i++; this.tour(e); } },
  vue(e){ const m=e.c===moi, v=e.r[e.c], a=`<p class="centre">${e.i+1} sur ${e.l.length}</p><div class="carte centre"><p>${m?'Toi, tu es cap…':nom(e.c)+' est cap…'}</p><h2>${CAPS[e.q[e.i]]} ?</h2></div>`, paris=S.ordre.filter(i=>i!==e.c&&e.r[i]!==undefined).map(i=>rang(nom(i)+' disait '+(e.r[i]?'cap':'pas cap'),e.r[i]===v?'✅ +30':'❌')).join('');
   if(S.p==='vote') return {a,b:e.r[moi]===undefined?`<p class="centre">${m?'Réponds en secret':'Devine en secret ce que '+nom(e.c)+' va répondre'}</p><div class="choix"><button class="bon" data-a='{"c":1}'>😎 Cap</button><button class="faux" data-a='{"c":0}'>🐔 Pas cap</button></div>`:attente(e)};
   if(S.p==='fait') return {a,t:`<h2 class="centre">😎 ${m?'Tu as':nom(e.c)+' a'} dit CAP !</h2>`,b:m?'<p class="centre">À toi de le faire ! L’autre valide. Tu peux aussi répondre dans le 💬 Chat.</p>':`<div class="choix"><button class="bon" data-a='{"v":1}'>✅ Il l’a fait</button><button class="faux" data-a='{"v":0}'>🐔 Dégonflé</button></div>`.replace('Il l’a fait','C’est fait'),d:paris};
   return {a,b:`<h2 class="centre">${v===undefined?'🙄 Pas de réponse…':v===0?'🐔 Pas cap !':e.ok?'👏 Défi réussi, +60 !':'🐔 Dit cap, mais dégonflé !'}</h2>`,d:v===undefined?'':paris}; }}
});
Object.assign(CERVEAU,{
 flag(e,c,t){ c.a??=1500+hasard(3000); if(S.p==='vote'&&libreR(e)&&t>c.a) return {c:hasard(2)}; },
 drague(e,c,t){ if(S.p==='ecrit'&&!e.t[moi]&&t>6000) return {x:auPif(['Tu es le chargeur de ma batterie','Es-tu un bug ? Tu fais planter mon cœur','Mes circuits chauffent, ou c’est toi ?','On fusionne nos dossiers ?','Je t’aime en 4K','Tu as le même regard que mon grille-pain','Mon antivirus dit que tu es dangereux','Bip boup, tu me plais beaucoup'])}; if(S.p==='note'&&e.l[e.j]!==moi&&libreR(e)&&t>2500) return {c:2+hasard(4)}; },
 capcap(e,c,t){ if(S.p==='vote'&&libreR(e)&&t>2500) return {c:chance(.65)?1:0}; if(S.p==='fait'&&e.c!==moi&&t>15000) return {v:1}; }
});
