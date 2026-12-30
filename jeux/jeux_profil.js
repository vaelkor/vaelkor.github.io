'use strict';
/* Le profil du joueur : avatar, niveau, trophées. Tout reste sur son appareil (localStorage « nb-profil ») ;
   seul l'avatar part dans le salon, sous la forme [n° d'émoji, n° de couleur], vérifié par l'hôte.
   Pour les autres fichiers : JEUX_PROFIL.xp(n, raison), JEUX_PROFIL.avatar(idJoueur), JEUX_PROFIL.ouvrir(). */
window.JEUX_PROFIL=(()=>{
const vide={xp:()=>null,avatar:()=>'',ouvrir:()=>{}};
if(robot) return vide; // la page du robot partage le stockage du joueur : elle n'y touche pas

/* Listes fermées : on peut ajouter à la fin, jamais changer l'ordre (les numéros circulent entre joueurs) */
const AV='😎 🤪 😈 👻 👽 🤠 🥸 🤓 😴 🤡 💀 🎃 🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🦆 🦉 🐺 🦄 🐝 🦋 🐌 🐢 🐍 🦖 🐙 🦀 🐡 🐬 🦈 🐊 🦥 🦔 🐉 🌵 🍄 🌈 🔥 ⚡ 🍕 🍩 🥑 🍉 🎮 🎸 🚀 ⚽ 👑 🍆 🍑 🐐 💩 🍌 🍔 🍟 🧀 💎 🦩'.split(' ');
AV.push(...'😀 😂 🥹 😇 🥰 😍 🤩 😘 😜 🤑 🤗 🤭 🤫 🤔 🫡 😏 😬 🥳 😤 😡 🤬 🥶 🥵 😱 🤯 🫠 🤖 👾 👹 👺 ☠️ 🧛 🧟 🧙 🧚 🧜 🦸 🦹 🥷 👸 🤴 🧞 🐒 🦍 🐴 🦓 🦒 🐘 🦏 🦛 🐪 🦘 🦬 🐗 🐿️ 🦫 🦦 🦨 🦡 🐇 🐁 🐈 🐕 🐩 🦝 🐓 🦚 🦜 🦢 🕊️ 🦅 🐦 🐤 🦇 🐞 🐜 🕷️ 🦂 🦗 🪲 🐛 🐠 🐟 🐳 🐋 🦭 🐚 🦑 🦐 🦞 🐲 🦕 🌻 🌸 🌹 🌺 🍀 🌙 ⭐ 🌟 ☀️ ⛄ ❄️ 🌊 🌪️ ☄️ 🪐 🌍 🍎 🍓 🍒 🍇 🍍 🥝 🥥 🌶️ 🥕 🌽 🍿 🧁 🍰 🍪 🍫 🍭 🍬 🍦 🥐 🌮 🌯 🍣 🍜 🥟 🧃 ☕ 🧋 🎂 🎈 🎉 🎁 🎨 🎭 🎤 🎧 🎹 🥁 🎺 🎻 🏀 🏈 ⚾ 🎾 🏐 🏓 🥊 🛹 🏆 🎯 🎲 🧩 ♟️ 🃏 🕹️ 👓 🕶️ 🎩 🧢 💄 💍 🧸 🔮 🧿 💣 🗡️ 🛡️ 🏹 🔑 💡 📷 💻 📱 🛸 🚗 🏎️ 🚲 ✈️ 🚁 ⛵ 🗿 🏰 🌋 💯 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 ✨ 💫 🌀 ☯️ 🍁 🦠 🧠 👁️ 🦷 💋 👀 🫶 👍 ✌️ 🤘 👊 💪'.split(' ').filter((e,i,l)=>!AV.includes(e)&&l.indexOf(e)===i)); // ajoutés plus tard (page profil) : toujours à la fin // ajouter seulement à la fin : l'avatar est gardé par son numéro
const COULS=[['violet','#6c4fd8'],['bleu','#2c6fc9'],['turquoise','#16858a'],['vert','#1f8a57'],['olive','#6d7f1f'],['jaune','#b98a10'],['orange','#c8641b'],['rouge','#b93850'],['rose','#c04a94'],['gris','#59577e']];
const TITRES=[[1,'Petit nouveau'],[3,'Curieux'],[5,'Habitué'],[8,'Couche-tard'],[12,'Terreur du salon'],[16,'Pro de la nuit'],[20,'Machine'],[25,'Légende'],[35,'Mythe vivant']];
const avOk=a=>Array.isArray(a)&&a.length===2&&Number.isInteger(a[0])&&Number.isInteger(a[1])&&a[0]>=0&&a[0]<AV.length&&a[1]>=0&&a[1]<COULS.length;

/* ---------- Stockage ---------- */
const CLE='nb-profil', NOMBRES='xp n v s sm df dfm nu ma f5 f8 rb rv rp mar marv eg po ze big rem co lo jd pj pjm b look'.split(' ');
// n parties, v victoires, s/sm série et record, df/dfm défaites de suite, nu nuit, ma matin, f5 victoires à 5+, f8 parties à 8+, rb parties robot, rv/rp robot battu/perdu,
// mar/marv marathons finis/gagnés, eg égalités, po gagné de peu, ze zéro point, big double du 2e, rem retour gagnant, co coopération, lo jeux longs, jd jours joués, pj/pjm parties du jour et record, b défis du jour
let enMemoire=null, bloque=false;
const depart=[hasard(62),hasard(COULS.length)];
function propre(o){ if(!o||typeof o!=='object'||Array.isArray(o)) o={}; const d={};
  for(const k of NOMBRES) d[k]=Number.isFinite(o[k])&&o[k]>0?Math.min(1e7,Math.floor(o[k])):0;
  d.av=avOk(o.av)?o.av:depart; d.j={}; if(o.j&&typeof o.j==='object') for(const [k,x] of Object.entries(o.j).slice(0,200)) if(/^[a-z0-9]{1,24}$/i.test(k)&&Number.isFinite(x)&&x>0) d.j[k]=Math.min(1e7,Math.floor(x));
  const textes=(l,n)=>Array.isArray(l)?l.filter(x=>typeof x==='string'&&x.length<80).slice(-n):[]; d.t=textes(o.t,100); d.vu=textes(o.vu,40); d.jl=typeof o.jl==='string'?o.jl.slice(0,10):'';
  const b=o.der; d.der=b&&typeof b==='object'&&typeof b.id==='string'&&Number.isFinite(b.x)?{id:b.id.slice(0,80),x:Math.floor(b.x),t:textes(b.t,20),m:b.m===1?1:0}:null; return d; }
function lire(){ if(bloque) return propre(enMemoire); try{ const t=localStorage.getItem(CLE); if(t===null) return propre(null); return propre(JSON.parse(t)); }catch{ return propre(enMemoire); } }
function ecrire(d){ enMemoire=d; try{ localStorage.setItem(CLE,JSON.stringify(d)); bloque=false; }catch{ bloque=true; } }

/* ---------- Niveau ---------- */
function niveau(xp){ let n=1, b=60; while(xp>=b&&n<999){ xp-=b; n++; b=30+30*n; } return {n,xp,b,titre:TITRES.filter(t=>t[0]<=n).at(-1)[1]}; }

/* ---------- Trophées : [clé, émoji, nom, condition, but, avancement, visible si] ---------- */
const connus=d=>Object.keys(d.j).filter(k=>Object.hasOwn(JEUX,k)), coop=k=>k==='survie'||!!JEUX[k]?.coop;
const TROPHEES=[
 ['v1','🥇','Première victoire','Gagne une partie',1,d=>d.v],
 ['v10','🏆','Ça devient sérieux','Gagne 10 parties',10,d=>d.v],
 ['v50','👑','Sa Majesté','Gagne 50 parties',50,d=>d.v],
 ['p10','🔥','Échauffement','Joue 10 parties',10,d=>d.n],
 ['p100','💯','Pouces musclés','Joue 100 parties',100,d=>d.n],
 ['p500','🗿','Fait partie des meubles','Joue 500 parties',500,d=>d.n],
 ['j10','🧭','Touche-à-tout','Essaie 10 jeux différents',10,d=>connus(d).length],
 ['j25','🎒','Grand voyageur','Essaie 25 jeux différents',25,d=>connus(d).length],
 ['jt','🌍','J’ai tout vu','Essaie tous les jeux',()=>Object.keys(JEUX).length,d=>connus(d).length],
 ['o10','🔂','Encore une et j’arrête','Joue 10 fois au même jeu',10,d=>Math.max(0,...connus(d).map(k=>d.j[k]))],
 ['s3','🎳','Coup du chapeau','Gagne 3 fois de suite',3,d=>d.sm],
 ['s5','🚀','Rien ne m’arrête','Gagne 5 fois de suite',5,d=>d.sm],
 ['s10','☄️','C’est louche…','Gagne 10 fois de suite',10,d=>d.sm],
 ['f5','🎪','Seul contre tous','Gagne à 5 joueurs ou plus',1,d=>d.f5],
 ['f8','🚌','Bus complet','Joue à 8 ou plus',1,d=>d.f8],
 ['nu','🦉','Nuit blanche','Joue après minuit',1,d=>d.nu],
 ['nu20','🧛','Vampire','Joue 20 parties après minuit',20,d=>d.nu],
 ['ma','🐓','Cocorico','Joue entre 5 h et 8 h du matin',1,d=>d.ma],
 ['d5','🫂','Toujours debout','Perds 5 fois de suite. Tu n’as rien lâché, respect : la prochaine est pour toi !',5,d=>d.dfm],
 ['rem','🧟','Le retour','Gagne juste après 3 défaites de suite',1,d=>d.rem],
 ['po','🤏','Au poil près','Gagne avec 5 points d’avance ou moins',1,d=>d.po],
 ['big','🚜','Rouleau compresseur','Gagne avec le double du deuxième',1,d=>d.big],
 ['eg','🤝','Ex æquo','Finis premier à égalité',1,d=>d.eg],
 ['ze','🥔','La patate','Finis avec zéro point',1,d=>d.ze],
 ['rv','🔌','Débranché','Bats le robot',1,d=>d.rv],
 ['rv10','🔧','Casseur de robots','Bats le robot 10 fois',10,d=>d.rv],
 ['rp','🤖','Bip boup, perdu','Perds contre le robot',1,d=>d.rp],
 ['mar','🏃','Jusqu’au bout','Finis un marathon',1,d=>d.mar],
 ['marv','🎖️','Jambes d’acier','Termine un marathon en tête',1,d=>d.marv],
 ['lo','🐘','Patience d’éléphant','Joue 5 parties de jeux longs',5,d=>d.lo],
 ['co','🧑‍🤝‍🧑','Main dans la main','Joue 3 parties en équipe',3,d=>d.co,()=>Object.keys(JEUX).some(coop)],
 ['pj','🍿','Soirée sans fin','Joue 15 parties dans la même journée',15,d=>d.pjm],
 ['jd','📅','Fidèle au poste','Joue 7 jours différents',7,d=>d.jd],
 ['b5','☀️','Rendez-vous du jour','Réussis 5 défis du jour',5,d=>d.b,d=>d.b>0],
 ['look','🪞','Nouveau look','Choisis ton avatar',1,d=>d.look],
 ['n10','⭐','Dizaine','Atteins le niveau 10',10,d=>niveau(d.xp).n],
 ['n25','🌟','Légende','Atteins le niveau 25',25,d=>niveau(d.xp).n]];
const but=t=>typeof t[4]==='function'?t[4]():t[4], trophee=k=>TROPHEES.find(t=>t[0]===k);
function verifier(d){ const l=TROPHEES.filter(t=>!d.t.includes(t[0])&&t[5](d)>=but(t)).map(t=>t[0]); d.t.push(...l); return l; }

/* ---------- Une partie finie = comptée une seule fois ---------- */
// L'hôte donne un numéro à chaque fin de partie ; avec un vieil hôte, le code, le jeu et l'étape suffisent.
{ const av=terminer; terminer=()=>{ const m=S.mara===1; av(); if(S.p==='bilan') S.fini={i:hasard(36**6).toString(36),pas:S.pas,m:m?1:0}; }; }
const idPartie=()=>[code,S.jeu,S.pas,S.fini?.pas===S.pas?String(S.fini.i).slice(0,12):''].join('|');
let arrive=true, dejaCompte='', dernierMara=false;
function suivre(){ // ai-je vraiment joué, ou suis-je arrivé en cours de route ?
  if(!S?.j[moi]) return; const jeu=S.jeu&&S.p!=='salon'&&S.p!=='bilan';
  if(jeu){ const c=code+'|'+S.jeu; if(!(mem.g('nbPart')||'').startsWith(c+'|')) mem.s('nbPart',c+'|'+(arrive?'tard':'ok')); dernierMara=S.mara===1; } else if(S.p==='salon') mem.s('nbPart','');
  arrive=false; if(S.p==='bilan') compter(); }
function compter(){ const id=idPartie(); if(id===dejaCompte||!Object.hasOwn(JEUX,S.jeu)) return; dejaCompte=id; const d=lire(); if(d.vu.includes(id)) return;
  const g=i=>+S.g[i]||0, part=mem.g('nbPart')||'', c=code+'|'+S.jeu+'|'; mem.s('nbPart','');
  if(part!==c+'ok'&&!g(moi)) return; // spectateur
  if(!g(moi)&&Array.isArray(S.e?.d)&&S.e.d.length===2&&S.e.d.every(i=>S.j[i])&&!S.e.d.includes(moi)) return; // duel des deux autres
  const autres=S.ordre.filter(i=>i!==moi), humains=autres.filter(i=>!S.j[i].bot); if(!autres.length) return;
  const equipe=coop(S.jeu), rob=!humains.length, mien=g(moi), mieux=Math.max(...autres.map(g)), gagne=!equipe&&mien>0&&mien>=mieux, perd=!equipe&&mien<mieux, nb=actifs().length, t=new Date(), h=t.getHours(), jour=[t.getFullYear(),t.getMonth()+1,t.getDate()].join('-');
  d.vu.push(id); d.n++; d.j[S.jeu]=(d.j[S.jeu]||0)+1; if(h<5) d.nu++; else if(h<8) d.ma++; if(d.jl!==jour){ d.jl=jour; d.jd++; d.pj=0; } d.pj++; d.pjm=Math.max(d.pjm,d.pj);
  if(nb>=8) d.f8++; if(JEUX[S.jeu].long) d.lo++; if(equipe) d.co++; else if(!mien) d.ze++;
  if(!equipe&&autres.some(i=>S.j[i].bot&&mien>g(i))) d.rv++;
  if(rob){ d.rb++; if(perd) d.rp++; }
  else if(gagne){ d.v++; d.s++; d.sm=Math.max(d.sm,d.s); if(d.df>=3) d.rem++; d.df=0; if(nb>=5) d.f5++; if(mien===mieux) d.eg++; else if(mien-mieux<=5) d.po++; if(mieux>0&&mien>=2*mieux) d.big++; }
  else if(perd){ d.s=0; d.df++; d.dfm=Math.max(d.dfm,d.df); }
  let x=rob?8+(gagne?7:0):20+(gagne?30:equipe?15:0); if(JEUX[S.jeu].long) x+=rob?5:15;
  if(S.fini?.pas===S.pas?S.fini.m===1:dernierMara&&!S.mara){ d.mar++; x+=rob?10:40; const p=i=>+S.j[i].pts||0; if(p(moi)>0&&autres.every(i=>p(moi)>=p(i))) d.marv++; }
  const avant=niveau(d.xp).n; d.xp+=x; d.der={id,x,t:verifier(d),m:niveau(d.xp).n>avant?1:0}; ecrire(d); majBoutons(); }

/* ---------- Avatars dans le salon ---------- */
const rond=(a,c='',lk,id)=>window.NB_MOI?.rond?.(a,c,lk,id)||`<span class="profil-av ${c}" aria-hidden="true" style="background:${COULS[a[1]][1]}">${AV[a[0]]}</span>`;
function avatar(i,c){ const j=S?.j[i]; return !j?'':j.bot?`<span class="profil-av ${c||''}" aria-hidden="true" style="background:#59577e">🤖</span>`:avOk(j.av)?rond(j.av,c,j.lk||null,i):''; }
{ const av=traiter; traiter=(id,a)=>{ if(a?.k!=='profil') return av(id,a); if(S.j[id]&&!S.j[id].bot&&avOk(a.av)) S.j[id].av=[a.av[0],a.av[1]]; }; }
let monAv=lire().av, essai={c:'',n:0,t:0};
setInterval(()=>{ if(!S?.j[moi]) return; const pareil=S.j[moi].av?.join()===monAv.join();
  if(estHote()){ if(S.profil!==moi){ S.profil=moi; } if(!pareil){ S.j[moi].av=[...monAv]; diffuser(); } return; }
  if(pareil){ essai.c=''; return; }
  // un hôte qui n'a pas ce fichier (S.profil n'est pas lui) : on n'envoie rien pendant un jeu, et trois fois au plus
  if(S.profil!==S.hote&&S.p!=='salon'&&S.p!=='bilan') return; const c=S.hote+monAv; if(essai.c!==c) essai={c,n:0,t:0};
  if(essai.n<3&&Date.now()-essai.t>6000){ essai.n++; essai.t=Date.now(); agir({k:'profil',av:[...monAv]}); } },700);
function avatarsListe(){ const l=$('joueurs').children; S.ordre.forEach((i,n)=>{ const e=l[n]; if(!e?.classList.contains('jo')) return; const h=avatar(i,'profil-mini'), v=e.querySelector('.profil-mini'); if((v?.outerHTML0||'')===h) return; v?.remove(); if(h){ e.insertAdjacentHTML('afterbegin',h); e.firstChild.outerHTML0=h; } }); }

/* ---------- Écrans communs ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
.profil-av{display:inline-grid;place-items:center;flex:none;width:44px;height:44px;border-radius:50%;font-size:1.6rem;line-height:1}
.profil-mini{width:26px;height:26px;font-size:1rem;margin:-2px 6px -2px -6px;vertical-align:middle}.profil-geant{width:84px;height:84px;font-size:3rem}
#profil-acc,.profil-gain{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:var(--c);padding:12px 16px;border-radius:20px}#profil-acc small,.profil-gain small{display:block;color:var(--g);font-weight:400}
.profil-gain>span:last-child{flex:1;min-width:0;display:grid;gap:6px}.profil-gain .barre,.profil-tete .barre{background:#100e2b}.profil-gain b{color:var(--j)}
header #profil-ent{padding:0;border-radius:50%;width:44px;height:44px;flex:none}
#profil-dlg{margin:auto;width:min(calc(100% - 16px),540px);max-width:none;max-height:92dvh;padding:0;border:0;border-radius:22px;background:var(--f);color:var(--t);box-shadow:0 0 0 2px var(--c2),0 0 60px #000c;overflow-y:auto;overscroll-behavior:contain}
#profil-dlg::backdrop{background:#0009}#profil-dlg h3{font-size:1.1rem;margin-bottom:8px}
.profil-haut{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;align-items:center;background:var(--f);padding:10px 10px 10px 18px}.profil-haut button{width:44px;height:44px;padding:0}
.profil-corps{display:grid;gap:18px;padding:4px 16px calc(18px + env(safe-area-inset-bottom))}
.profil-tete{display:flex;gap:14px;align-items:center}.profil-tete>div:last-child{flex:1;min-width:0;display:grid;gap:5px}
.profil-stats{display:grid;grid-template-columns:1fr 1fr;gap:8px}.profil-stats div{background:var(--c);border-radius:14px;padding:9px 12px}.profil-stats b{display:block;font-size:1.3rem;color:var(--j)}.profil-stats .profil-tout{grid-column:1/-1}.profil-stats .profil-tout b{font-size:1.1rem}
.profil-choix{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:6px;margin-top:10px}.profil-choix button{height:46px;padding:0;font-size:1.6rem;line-height:1;background:var(--c)}.profil-choix [aria-pressed=true]{box-shadow:0 0 0 3px #fff}
.profil-tr{display:grid;gap:8px;list-style:none;padding:0}.profil-tr li{display:flex;gap:12px;align-items:center;background:var(--c);border-radius:14px;padding:10px 12px}.profil-tr i{font-style:normal;font-size:1.9rem;width:40px;text-align:center;flex:none}.profil-tr div{flex:1;min-width:0}.profil-tr small{display:block;color:var(--g);line-height:1.3}.profil-tr .profil-oui{box-shadow:inset 0 0 0 2px var(--j)}.profil-tr .profil-non{background:#1d1a44}.profil-non i{filter:grayscale(1);opacity:.45}.profil-non strong{color:var(--g)}
.profil-fin{display:grid;gap:8px}.profil-fin p{font-size:.9rem}.profil-deux{display:grid;grid-template-columns:1fr 1fr;gap:8px}.profil-danger{background:#7c2f45}
.profil-note{position:fixed;z-index:9;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 28px);background:var(--j);color:#2b2100;font-weight:700;border-radius:16px;padding:10px 16px;pointer-events:none;box-shadow:0 6px 24px #0009;animation:profil-vient .25s ease-out}
@keyframes profil-vient{from{opacity:0}}@media(prefers-reduced-motion:reduce){.profil-note{animation:none}#profil-dlg .barre i,.profil-gain .barre i{transition:none}}
</style>`);
$('info').insertAdjacentHTML('beforebegin','<button id="profil-acc" data-profil="ouvrir" aria-haspopup="dialog"></button>');
$('menu').insertAdjacentHTML('beforebegin','<button id="profil-ent" data-profil="ouvrir" aria-haspopup="dialog" aria-label="Mon profil"></button>');
const pl=(n,m)=>n+' '+m+(n>1?'s':''), jauge=v=>`<div class="barre"><i style="width:${Math.round(v.xp/v.b*100)}%"></i></div>`;
function majBoutons(){ const d=lire(), v=niveau(d.xp); monAv=d.av; $('profil-acc').innerHTML=rond(d.av)+`<span>Mon profil<small>Niveau ${v.n} · ${pl(d.v,'victoire')} · ${pl(d.t.length,'trophée')}</small></span>`; $('profil-ent').innerHTML=rond(d.av); window.NB_MOI?.maj?.(d); }
{ const av=vueBilan; vueBilan=()=>{ const v=av(); try{ const d=lire(); if(d.der?.id===idPartie()){ const n=niveau(d.xp);
    v.profil=`<button class="profil-gain" data-profil="ouvrir" aria-haspopup="dialog">${rond(d.av)}<span><span><b>+${d.der.x} XP</b> · ${d.der.m?'🎉 Tu passes niveau '+n.n+' !':'Niveau '+n.n}</span>${jauge(n)}${d.der.t.map(trophee).filter(Boolean).map(t=>`<span>${t[1]} Trophée : ${t[2]}<small>${t[3]}</small></span>`).join('')}</span></button>`; } }catch{} return v; }; }
{ const av=rendre; rendre=()=>{ try{ if(S) suivre(); }catch(e){ console.error(e); } av(); if(!S) return; const c=S.p!=='salon'; if($('profil-ent').hidden!==c) $('profil-ent').hidden=c; avatarsListe(); }; }

/* ---------- La fenêtre ---------- */
document.body.insertAdjacentHTML('beforeend',`<dialog id="profil-dlg" aria-labelledby="profil-titre"><div class="profil-haut"><h2 id="profil-titre">Mon profil</h2><button data-profil="fermer" aria-label="Fermer">✕</button></div><div class="profil-corps"><div id="profil-resume"></div>
<div><button class="large" data-profil="look" aria-expanded="false" aria-controls="profil-look">✏️ Changer d’avatar</button><div id="profil-look" hidden><div class="profil-choix" role="group" aria-label="Couleur">${COULS.map((c,i)=>`<button data-profil="c${i}" style="background:${c[1]}" aria-label="Fond ${c[0]}"></button>`).join('')}</div><div class="profil-choix" role="group" aria-label="Émoji">${AV.map((e,i)=>`<button data-profil="e${i}">${e}</button>`).join('')}</div></div></div>
<div id="profil-tr"></div><div id="profil-fin" class="profil-fin"></div></div></dialog>`);
const F=$('profil-dlg');
function resume(){ const d=lire(), v=niveau(d.xp), pref=connus(d).sort((a,b)=>d.j[b]-d.j[a])[0], n=(x,t)=>`<div><b>${x}</b>${t}</div>`;
  $('profil-resume').innerHTML=`<div class="profil-tete">${rond(d.av,'profil-geant')}<div><h2>${esc(pseudo||$('pseudo').value.trim()||'Toi')}</h2><p>Niveau ${v.n} · ${v.titre}</p>${jauge(v)}<p>${v.xp} sur ${v.b} XP</p></div></div><div class="profil-stats" style="margin-top:14px">${n(d.n,d.n>1?'parties':'partie')}${n(d.v,d.v>1?'victoires':'victoire')}${n(d.sm,d.sm>1?'victoires de suite (record)':'victoire de suite (record)')}${n(d.rv,'fois le robot battu')}<div class="profil-tout"><b>${pref?JEUX[pref].ico+' '+JEUX[pref].nom:'Pas encore'}</b>jeu préféré${pref?`, ${pl(d.j[pref],'partie')}`:''}</div></div>`;
  for(const b of $('profil-look').querySelectorAll('button')) b.setAttribute('aria-pressed',b.dataset.profil==='e'+d.av[0]||b.dataset.profil==='c'+d.av[1]);
  const l=TROPHEES.filter(t=>d.t.includes(t[0])||!t[6]||t[6](d));
  $('profil-tr').innerHTML=`<h3>Trophées : ${l.filter(t=>d.t.includes(t[0])).length} sur ${l.length}</h3><ul class="profil-tr">${l.map(t=>{ const o=d.t.includes(t[0]), b=but(t); return `<li class="${o?'profil-oui':'profil-non'}"><i aria-hidden="true">${t[1]}</i><div><strong>${t[2]}</strong><small>${t[3]}</small><small>${o?'✅ Débloqué':Math.min(b,t[5](d))+' sur '+b}</small></div></li>`; }).join('')}</ul>`; }
function pied(sur){ $('profil-fin').innerHTML=sur?'<p role="alert">Effacer ton niveau, tes trophées, ton avatar et ton style ? On ne peut pas revenir en arrière.</p><div class="profil-deux"><button data-profil="non">Non, garder</button><button class="profil-danger" data-profil="oui">Oui, effacer</button></div>':`<p>${bloque?'Ton navigateur bloque l’enregistrement : ce profil disparaîtra en fermant la page.':'Ton profil reste sur cet appareil. Les autres voient ton pseudo, ton avatar, ton style et ta bio.'}</p><button data-profil="effacer">🗑️ Tout effacer</button>`; }
function ouvrir(){ if(window.NB_MOI) return NB_MOI.ouvrir(); resume(); pied(false); if(F.open) return; F.showModal?F.showModal():F.setAttribute('open',''); F.scrollTop=0; }
function look(o){ $('profil-look').hidden=!o; F.querySelector('[data-profil=look]').setAttribute('aria-expanded',o); }
document.addEventListener('click',e=>{ if(e.target===F){ const r=F.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) F.close(); return; }
  const b=e.target.closest?.('[data-profil]'), a=b?.dataset.profil; if(!a) return;
  if(a==='ouvrir') ouvrir(); else if(a==='fermer') F.close?F.close():F.removeAttribute('open'); else if(a==='look') look($('profil-look').hidden);
  else if(a==='effacer'){ pied(true); $('profil-fin').querySelector('[data-profil=non]')?.focus(); } else if(a==='non'){ pied(false); $('profil-fin').querySelector('[data-profil=effacer]')?.focus(); }
  else if(a==='oui'){ const vu=lire().vu; /* sinon la partie affichée au bilan serait recomptée */ ecrire(propre({vu,av:[hasard(62),hasard(COULS.length)]})); look(false); majBoutons(); ouvrir(); if(!window.NB_MOI){ F.scrollTop=0; F.querySelector('[data-profil=fermer]').focus(); } }
  else { const n=+a.slice(1), d=lire(); d.av=a[0]==='e'?[n,d.av[1]]:[d.av[0],n]; if(!avOk(d.av)) return; d.look=1; verifier(d); ecrire(d); majBoutons(); resume(); } });
addEventListener('storage',e=>{ if(e.key===CLE||e.key===null){ majBoutons(); if(F.open) resume(); } });

/* ---------- Pour les autres fichiers ---------- */
let minNote; function note(t){ document.querySelector('.profil-note')?.remove(); const n=document.createElement('div'); n.className='profil-note'; n.setAttribute('role','status'); n.textContent=t; (document.querySelector('#moi-page[open]')||(F.open?F:document.body)).append(n); clearTimeout(minNote); minNote=setTimeout(()=>n.remove(),3500); }
function xp(n,raison){ n=Math.min(500,Math.round(+n)); if(!(n>0)) return null; raison=String(raison??'').slice(0,40); const d=lire(), a=niveau(d.xp).n; d.xp+=n; if(/d[ée]fi/i.test(raison)) d.b++; const t=verifier(d).map(trophee), v=niveau(d.xp).n; ecrire(d); majBoutons(); if(F.open) resume();
  note(`+${n} XP`+(raison?' · '+raison:'')+(v>a?' · Niveau '+v+' !':'')+t.map(x=>` · ${x[1]} ${x[2]}`).join('')); return {niveau:v,monte:v>a,trophees:t.map(x=>x[2])}; }
majBoutons();
return {xp,avatar,ouvrir,interne:{lire,ecrire,propre,AV,COULS,avOk,niveau,verifier,majBoutons,resume,pied,connus,pl,jauge,bloque:()=>bloque}};
})();
