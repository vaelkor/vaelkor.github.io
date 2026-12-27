'use strict';
/* La revanche : gros bouton de fin de partie et score de la série.
   S.rv = la série    { k:jeu, l:[joueurs], v:{id:manches gagnées}, s:[id, victoires de suite] }
   S.rp = proposition { p:qui propose, pas } ou refus { non:qui, x:1 s'il est parti, pas }
   Le délai de 5 s utilise S.fin : au bilan, le moteur appelle suivantMarathon() quand il est écoulé. */
(()=>{
const DELAI=5000, coop=k=>k==='survie'||!!JEUX[k]?.coop;
const manque=k=>Math.max(2,+JEUX[k].min||0)-actifs().length;
const enCours=()=>S.p==='bilan'&&!S.mara&&S.rp?.p&&S.rp.pas===S.pas;
const deuxVrais=()=>{ const a=actifs(); return a.length===2&&!a.some(i=>S.j[i].bot); };
const gagnant=()=>{ const t=S.ordre.filter(i=>S.g[i]).sort((a,b)=>S.g[b]-S.g[a]); return t.length&&S.g[t[0]]>0&&S.g[t[0]]!==S.g[t[1]]?t[0]:null; };

/* ---------- Chez l'arbitre ---------- */
function oublier(){ if(enCours()) S.fin=S.duree=0; delete S.rp; }
function refus(id,parti){ oublier(); S.rp={non:id,pas:S.pas}; if(parti) S.rp.x=1; }
{ const av=lancer; lancer=k=>{
  if(!JEUX[k]||actifs().length<2) return av(k);
  oublier(); const l=[...actifs()].sort(), r=S.rv, dino=k==='dino'&&S.jeu===k&&!S.mara?S.e:null;
  if(S.mara||coop(k)) delete S.rv; else if(!r||r.k!==k||r.l.join()!==l.join()) S.rv={k,l,v:{},s:['',0]};
  av(k);
  if(dino&&S.jeu===k&&S.p==='choix'){ if(VITESSES[dino.vi]) S.e.vi=dino.vi; const m=dino.mo>=0?dino.mo:dino.mp; if(MONDES[m]) S.e.mp=m; } }; }
{ const av=terminer; terminer=()=>{ const compte=!S.mara&&S.p!=='bilan'; av(); const r=S.rv; if(!compte||!r||r.k!==S.jeu||!r.l.every(i=>S.j[i]&&!S.j[i].abs)) return;
  const g=gagnant(); if(!r.l.includes(g)){ if(!g) r.s=['',0]; return; } r.v[g]=(r.v[g]||0)+1; r.s=[g,r.s[0]===g?r.s[1]+1:1]; }; }
{ const av=suivantMarathon; suivantMarathon=()=>{ if(!enCours()) return av();
  const autre=S.ordre.find(i=>i!==moi&&S.j[i].abs); if(manque(S.jeu)>0) return refus(autre||S.rp.p,1);
  // Quelqu'un ne donne plus signe de vie : on attend de savoir s'il est parti avant de lancer
  if(actifs().some(i=>i!==moi&&!S.j[i].bot&&Date.now()-(vus[i]||0)>4500)){ S.fin=Date.now()+1000; S.rp.att=1; return; }
  lancer(S.jeu); }; }
{ const av=traiter; traiter=(id,a)=>{
  if(a?.k==='rv'||a?.k==='rvnon'){
   if(S.p!=='bilan'||S.mara||a.pas!==S.pas||!JEUX[S.jeu]||!S.j[id]||S.j[id].bot) return;
   if(a.k==='rvnon'){ if(enCours()){ if(S.rp.p===id) oublier(); else refus(id); } return; }
   if(manque(S.jeu)>0) return;
   if(!deuxVrais()||enCours()&&S.rp.p!==id) return lancer(S.jeu);
   if(!enCours()){ S.rp={p:id,pas:S.pas}; S.duree=0; S.fin=Date.now()+DELAI; } return; }
  if(a?.k==='lancer'&&S.p==='bilan'&&a.j===S.jeu&&JEUX[S.jeu]&&manque(S.jeu)>0) return;
  av(id,a); if(S.rp&&S.p!=='bilan') delete S.rp; }; }

/* ---------- Affichage ---------- */
const st=document.createElement('style'); st.textContent=`
.revanche-z{grid-column:1/-1;display:grid;gap:10px}.revanche-z+button:last-child{grid-column:1/-1}
.revanche-z .revanche-b{width:100%;min-height:86px;font-size:1.4rem;line-height:1.25;background:linear-gradient(120deg,#ffc14d,#ff8a5c);color:#2b0d00}
.revanche-b small{display:block;font-size:.95rem;font-weight:550;margin-top:3px}
.revanche-z .revanche-n{min-height:48px;width:100%}
.revanche-att{min-height:86px;display:grid;place-content:center;text-align:center;border-radius:14px;background:var(--c);padding:10px}
.revanche-s{text-align:center}.revanche-s h2{font-size:1.3rem}.revanche-s b{color:var(--j);font-size:1.7rem;white-space:nowrap}.revanche-s .rang b{font-size:1.1rem}.revanche-s .rang{text-align:left}
@media(prefers-reduced-motion:no-preference){.revanche-b{animation:revanche .35s ease-out}@keyframes revanche{from{transform:scale(.94)}}}`; document.head.append(st);
const PERDU=['Tu vas pas en rester là ?','C’était l’échauffement, hein ?','Cette fois, c’est la bonne','Ton honneur t’attend','La chance a tourné… ou pas'];
const GAGNE=['Encore une raclée ?','Tu remets ta couronne en jeu ?','Une petite dernière, par gentillesse ?','On remet ça, champion ?'];
const FEU=['Quelqu’un a un extincteur ? 🧯','On vérifie la manette, là 🔍','Ça commence à faire beaucoup 😅','Appelez un adulte ! 📞'];
const pioche=l=>l[S.pas%l.length];
let envoi={pas:-1,t:0};

function serie(){ const r=S.rv; if(!r||r.k!==S.jeu||coop(S.jeu)) return ''; const l=S.ordre.filter(i=>r.l.includes(i)), n=i=>+r.v[i]||0; if(!l.some(n)) return '';
 const feu=r.s[1]>=3&&S.j[r.s[0]]?`<p>🔥 ${nom(r.s[0])} : ${+r.s[1]} victoires de suite ! ${pioche(FEU)}</p>`:'';
 if(r.l.length===2) return l.length<2?'':`<div class="carte revanche-s"><h2>${nom(l[0])} <b>${n(l[0])} – ${n(l[1])}</b> ${nom(l[1])}</h2>${feu}</div>`;
 return `<div class="carte revanche-s"><p>Manches gagnées</p>${l.filter(n).sort((a,b)=>n(b)-n(a)).map(i=>rang(nom(i),n(i))).join('')}${feu}</div>`; }
function bouton(){ const k=S.jeu, m=manque(k), r=S.rv, c=coop(k), g=gagnant();
 const non=S.rp?.non&&S.rp.pas===S.pas&&S.rp.non!==moi?`<p class="centre" role="status">${nom(S.rp.non)}${S.rp.x?' est parti…':' : « Pas maintenant »'}</p>`:'';
 if(m>0) return `<div class="revanche-z">${non}<button class="revanche-b" disabled>${c?'🔁 On réessaie !':'🔥 Revanche !'}<small>Il manque ${m} joueur${m>1?'s':''}</small></button></div>`;
 if(enCours()){ const p=S.rp.p, dans=S.rp.att?'On attend un signe de vie…':'Ça part dans <span class="revanche-t">5</span> s';
  if(p===moi) return `<div class="revanche-z"><div class="revanche-att"><b role="status">${c?'🔁':'🔥'} C’est proposé !</b><p>${dans}</p></div><button class="revanche-n" data-revanche="non">Annuler</button></div>`;
  return `<div class="revanche-z"><button class="revanche-b" data-revanche="oui">${c?'🔁 On y retourne !':'🔥 J’accepte !'}<small>${nom(p)} ${c?'veut réessayer':p===g?'remet ça':'veut sa revanche'}. ${dans}</small></button><button class="revanche-n" data-revanche="non">Pas maintenant</button></div>`; }
 const a=S.rv&&r.k===k&&r.l.length===2?r.l.map(i=>+r.v[i]||0):[], belle=!c&&a[0]>0&&a[0]===a[1];
 const [t,s]=c?['🔁 On réessaie !','']:belle?['🔥 On fait la belle ?',`${a[0]} partout, il faut trancher !`]:!g?['🔥 Revanche !','Égalité : on se départage ?']:g===moi?['🔥 '+pioche(GAGNE),'']:['🔥 Revanche !',S.g[moi]!==undefined||r?.l.includes(moi)?pioche(PERDU):''];
 const occupe=envoi.pas===S.pas&&Date.now()-envoi.t<4000&&!S.rp;
 return `<div class="revanche-z">${non}<button class="revanche-b" data-revanche="oui" ${occupe?'disabled':''}>${t}${s?`<small>${s}</small>`:''}</button></div>`; }
{ const av=vueBilan; vueBilan=()=>{ const v=av(); if(S.mara||!JEUX[S.jeu]) return v;
  const o={}, b=bouton(), s=serie(), re=new RegExp(`<button\\b[^>]*\\bdata-j=["']${S.jeu}["'][^>]*>[\\s\\S]*?</button>`); let mis=false;
  for(const z in v){ let h=v[z]; if(!mis&&typeof h==='string'&&re.test(h)){ h=h.replace(re,()=>b); mis=true; } o[z]=h; if(z==='a'&&s) o.rvs=s; }
  if(s&&!o.rvs) o.rvs=s; if(!mis) o.rvb=b; return o; }; }
{ const J=JEUX.dino, av=J?.vue; if(av) J.vue=function(e){ const v=av.call(this,e); if(S.p==='choix'&&e.mo<0&&MONDES[e.mp]&&this.maitre(e)===moi) v.a+=`<button class="large" style="width:100%;margin-top:10px" data-a='{"w":${+e.mp}}'>🔁 Même monde : ${esc(MONDES[e.mp].n)}</button>`; return v; }; }
setInterval(()=>{ const t=document.querySelector('.revanche-t'); if(t&&S){ const x=String(Math.max(0,Math.ceil((fin-Date.now())/1000))); if(t.textContent!==x) t.textContent=x; } },100);
$('scene').addEventListener('click',e=>{ const b=e.target.closest('[data-revanche]'); if(!b||b.disabled||!S||S.p!=='bilan') return; const oui=b.dataset.revanche==='oui', t=Date.now();
 if(!oui&&envoi.pas===S.pas&&t-envoi.t<600) return; // un double appui sur « Revanche » ne doit pas l'annuler
 envoi={pas:oui?S.pas:-1,t}; agir({k:oui?'rv':'rvnon'}); rendre(); if(S.p==='bilan') document.querySelector('.revanche-z button:not(:disabled)')?.focus({preventScroll:true}); });
})();
