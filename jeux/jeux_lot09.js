'use strict';
// Lot 09 : 20 jeux « Bluff et déduction ». Tout est enfermé ici : seuls JEUX et CERVEAU sont complétés.
(()=>{
/* ---------- Petits outils ---------- */
const vit=i=>!!(S.j[i]&&!S.j[i].abs);
const bt=(a,t,cl='')=>a===null?`<button disabled class="${cl}" style="opacity:.45">${t}</button>`:`<button data-a='${JSON.stringify(a)}' class="${cl}">${t}</button>`;
const grille=(col,l,st='')=>`<div class="gx" style="grid-template-columns:repeat(${col},1fr);${st}">${l.join('')}</div>`;
const choix=l=>`<div class="choix">${l.join('')}</div>`;
const h2=t=>`<h2 class="centre">${t}</h2>`, pc=t=>`<p class="centre">${t}</p>`, boite=t=>`<div class="carte centre">${t}</div>`;
const ent=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const tousL=(l,r)=>l.every(i=>r[i]!==undefined||!vit(i));
const compte=(l,r)=>pc(`${l.filter(i=>r[i]!==undefined).length} sur ${l.filter(vit).length} ont joué…`);
/* Prochain joueur présent après t dans la liste l (qui vérifie ok), -1 si personne */
const apres=(l,t,ok=()=>true)=>{ for(let k=1;k<=l.length;k++){ const j=((t+k)%l.length+l.length)%l.length; if(vit(l[j])&&ok(l[j])) return j; } return -1; };
const net=(x,n=80)=>String(x??'').replace(/\s+/g,' ').trim().slice(0,n);
const maj=s=>s.charAt(0).toUpperCase()+s.slice(1);
/* « Le chat Pacha » au milieu d'une phrase devient « le chat Pacha » */
const bas=s=>String(s).replace(/^(Le|La) /,m=>m.toLowerCase());
/* Vote à la majorité : l'élu (ou null si égalité) */
const elu=r=>{ const c={}; for(const p in r) if(r[p]!=null) c[r[p]]=(c[r[p]]||0)+1; const mx=Math.max(0,...Object.values(c)), t=Object.keys(c).filter(k=>c[k]===mx); return t.length===1?t[0]:null; };
const votes=(e,r)=>Object.keys(r).filter(p=>S.j[p]).map(p=>rang(nom(p)+' accuse',nom(r[p]))).join('');
const DES=['','⚀','⚁','⚂','⚃','⚄','⚅'];

/* ---------- Banques ---------- */
const SUSP=['Tonton Gégé','Mamie Paulette','Le facteur Marcel','Madame Biscotte','Le prof de gym','Kevin du 3e','La voisine Josiane','Le chat Pacha','Docteur Moustache','Capitaine Crumble','Lulu la rouquine','Le grand Bernard','Tante Huguette','Le cousin Jordan','Mademoiselle Praline','Le gardien Robert','Sophie la sportive','Le petit Timéo','Monsieur Bricole','La chanteuse Coco','Le chef Gratin','Papi Fernand','La baby-sitter Inès','Le livreur Momo','Le maire Poireau','Jojo le jongleur','Madame Cerise','Le magicien Fifrelin','Nina la pâtissière','Le DJ Pastèque','La concierge Odette','Le plombier Raoul'];
const LIEUX=['la cuisine','le grenier','la cave','le jardin','le salon','la salle de bains','le garage','la véranda','la buanderie','le bureau','la chambre d’amis','la piscine','la cabane du fond','le couloir','la bibliothèque','le sous-sol','le cellier','la serre','le potager','la salle de jeux','le placard à balais','l’escalier','la chambre des parents','la chaufferie','le poulailler','la salle à manger','le hall d’entrée','la lingerie','le dressing','l’atelier'];
const LOTS=[['🏺','Un vase « très ancien »'],['🖼️','Un tableau signé d’un gribouillis'],['⌚','Une montre qui fait tic… parfois'],['🎻','Un violon sans cordes'],['💍','Une bague qui brille un peu trop'],['🧸','Un ours en peluche borgne'],['📻','Une radio des années 60'],['🪆','Des poupées qui s’emboîtent'],['🗿','Une statuette mystérieuse'],['🎩','Le chapeau d’un magicien'],['🕰️','Une horloge de grand-mère'],['🪙','Une pièce de pirate'],['🧭','Une boussole qui indique le frigo'],['📜','Une carte au trésor froissée'],['🥾','Une botte de cow-boy (une seule)'],['🎮','Une console qui sent le grenier'],['💎','Un caillou très brillant'],['🦖','Une dent de dinosaure (paraît-il)'],['🛼','Des patins à roulettes rouillés'],['🧳','Une valise fermée à clé'],['🪔','Une lampe qu’on n’ose pas frotter'],['🏆','Une coupe de tournoi de pétanque'],['🎨','Une palette de peintre célèbre ?'],['📷','Un appareil photo argentique'],['🪕','Un banjo de rodéo'],['👑','Une couronne en carton doré'],['🧪','Une potion couleur grenadine'],['📚','Un livre dédicacé par quelqu’un'],['🔭','Une longue-vue de capitaine'],['🎷','Un saxophone cabossé']];
const OBJ=[['🎈','un ballon de baudruche'],['🍕','une pizza'],['🐸','une grenouille'],['🎸','une guitare'],['🧦','une chaussette'],['🔑','une clé'],['🍌','une banane'],['📱','un téléphone'],['🕶️','des lunettes de soleil'],['🧸','un ours en peluche'],['🍩','un beignet'],['⚽','un ballon de foot'],['🌵','un cactus'],['🦆','un canard'],['🎩','un chapeau haut-de-forme'],['🧲','un aimant'],['🍄','un champignon'],['🕯️','une bougie'],['🪁','un cerf-volant'],['🥐','un croissant'],['🐌','un escargot'],['🎲','un dé'],['🧀','du fromage'],['🪴','une plante en pot'],['⏰','un réveil'],['🦖','un dinosaure'],['🍉','une pastèque'],['🎁','un cadeau'],['🐙','une pieuvre'],['🚲','un vélo'],['👑','une couronne'],['🧯','un extincteur']];
const QAUT=['Ton super-pouvoir le plus inutile ?','Le pire cadeau à offrir à sa belle-mère ?','Ce que tu cries en descendant un toboggan géant ?','Le nom de ton futur groupe de musique ?','Ton repas idéal à 3 h du matin ?','La pire excuse pour arriver en retard ?','Ce que tu emportes sur une île déserte ?','Ton métier dans un monde dirigé par des chats ?','Ta réplique de grand méchant de film ?','Le nom de ton animal de compagnie imaginaire ?','Ton talent caché (vrai ou pas) ?','Ta première phrase à un extraterrestre ?','Le pire nom pour un bateau ?','Ta peur la plus ridicule ?','Le titre de ton autobiographie ?','Ce que tu fais avec un million d’euros en une journée ?','Le parfum de glace le plus bizarre ?','Ton cri de guerre ?','La loi que tu votes si tu deviens président ?','Le pire endroit pour un premier rendez-vous ?','Ce qu’il y a au fond de ton sac en ce moment ?','La chanson que tu massacres sous la douche ?','Un mot que tu inventes, avec sa définition ?','Le pire conseil à donner à un ami ?','Ce que tu fais si tu es invisible pendant une heure ?','Le pire slogan pour un dentifrice ?','La devise de ta vie ?','Le surnom que tu donnes à ton réveil ?','Le nom d’un nouveau sport débile ?','La pire garniture de pizza ?','Ce que tu dis si tu croises ton sosie ?'];
const RAUT=['Un grille-pain qui chante','Bip boup, mystère','Des chaussettes à paillettes','Le mardi, c’est sacré','Une licorne en pyjama','Je dors avec une veilleuse','Du ketchup sur les crêpes','Le roi des patates','Je parle aux pigeons','Un lama en trottinette','Danser la polka','Mon chargeur, mon amour','Trois kilos de bonbons','La sieste olympique','Un pingouin agent secret','Courir après le bus en chantant','Le fromage qui pue','Je suis né fatigué','Un toboggan dans le salon','Appeler mamie','Des frites au petit-déjeuner','Le super slip','Un dragon végétarien','La télécommande perdue','Un câlin de cactus','Le canapé gagne toujours','Une baignoire de céréales','Le lundi interdit','Une mouette en colère','Le bouton pause de la vie'];

/* ---------- Faux indice : propriétés d'un nombre de 1 à 20 ---------- */
const PREM=[2,3,5,7,11,13,17,19];
const PRED=[[n=>n%2===0,'Le nombre est pair','Le nombre est impair'],[n=>n>10,'Il est plus grand que 10','Il vaut 10 ou moins'],[n=>n%3===0,'C’est un multiple de 3','Ce n’est pas un multiple de 3'],[n=>n%5===0,'C’est un multiple de 5','Ce n’est pas un multiple de 5'],[n=>PREM.includes(n),'C’est un nombre premier','Ce n’est pas un nombre premier'],[n=>n<10,'Il s’écrit avec un seul chiffre','Il s’écrit avec deux chiffres'],[n=>n%10>=5,'Son chiffre des unités vaut 5 ou plus','Son chiffre des unités vaut 4 ou moins'],[n=>n>15,'Il est plus grand que 15','Il vaut 15 ou moins'],[n=>n<6,'Il est plus petit que 6','Il vaut 6 ou plus'],[n=>n%4===0,'C’est un multiple de 4','Ce n’est pas un multiple de 4'],[n=>[1,4,9,16].includes(n),'C’est un carré (1, 4, 9 ou 16)','Ce n’est ni 1, ni 4, ni 9, ni 16'],[n=>n>=8&&n<=13,'Il est entre 8 et 13','Il n’est pas entre 8 et 13']];
const dit=s=>s.v?PRED[s.k][1]:PRED[s.k][2], vraiP=(s,n)=>PRED[s.k][0](n)===s.v;

/* ---------- Coupable : énigme logique à solution unique ---------- */
const REGLES=['Le coupable ment. Les innocents disent la vérité.','Une seule de ces phrases est vraie.','Une seule de ces phrases est fausse.'];
function enigme(n){ for(let essai=0;essai<500;essai++){ const R=hasard(3), d=[];
  for(let i=0;i<n;i++){ const k=hasard(4), j=(i+1+hasard(n-1))%n; let j2=(i+1+hasard(n-1))%n; while(j2===j) j2=(i+1+hasard(n-1))%n; d.push({k,j,j2}); }
  const vrai=(s,i,c)=>s.k===0?c===s.j:s.k===1?c!==s.j:s.k===2?c!==i:(c===s.j||c===s.j2);
  const ok=c=>{ const v=d.map((s,i)=>vrai(s,i,c)); return R===0?v.every((x,i)=>x===(i!==c)):R===1?v.filter(Boolean).length===1:v.filter(x=>!x).length===1; };
  const sol=[...Array(n).keys()].filter(ok); if(sol.length===1&&!d.every(s=>s.k===2)) return {R,d,c:sol[0]}; }
 return {R:0,d:[{k:0,j:1,j2:2},{k:2,j:0,j2:2},...Array(n-2).fill(0).map(()=>({k:1,j:0,j2:1}))],c:1}; }

/* ---------- Poker : 3 chiffres ---------- */
const main3=l=>{ const [a,b,c]=[...l].sort((x,y)=>x-y); if(a===c) return 4000+a*10; if(b===a+1&&c===b+1) return 3000+c*10; if(a===b||b===c){ const p=b, k=a===b?c:a; return 2000+p*10+k/10; } return 1000+a+b+c; };
const nomMain=s=>s>=4000?'Brelan !':s>=3000?'Suite !':s>=2000?'Paire':'Total '+Math.round(s-1000);

/* ---------- Portrait : 16 animaux ---------- */
const ANI=[['🐶','chien'],['🐱','chat'],['🐮','vache'],['🐷','cochon'],['🦁','lion'],['🐘','éléphant'],['🦒','girafe'],['🐬','dauphin'],['🦇','chauve-souris'],['🦜','perroquet'],['🦆','canard'],['🦉','hibou'],['🐧','manchot'],['🐸','grenouille'],['🐍','serpent'],['🐢','tortue']];
const QPOR=[['A-t-il des plumes ?',n=>['perroquet','canard','hibou','manchot'].includes(n)],['A-t-il quatre pattes ?',n=>['chien','chat','vache','cochon','lion','éléphant','girafe','grenouille','tortue'].includes(n)],['Est-ce un mammifère ?',n=>['chien','chat','vache','cochon','lion','éléphant','girafe','dauphin','chauve-souris'].includes(n)],['Sait-il voler ?',n=>['perroquet','canard','hibou','chauve-souris'].includes(n)],['A-t-il une carapace ?',n=>n==='tortue'],['Son nom commence par C ?',n=>n[0]==='c'],['Son nom a plus de 6 lettres ?',n=>n.replace(/[^a-zéè]/g,'').length>6],['Son nom contient un O ?',n=>n.includes('o')],['Son nom contient un E sans accent ?',n=>n.includes('e')],['Son nom contient un I ?',n=>n.includes('i')],['Son nom finit par une voyelle ?',n=>/[aeiouyé]$/.test(n)]];
const repP=(k,a)=>QPOR[k][1](ANI[a][1]);

/* ---------- Code en morceaux : indices sur un code de 3 chiffres (1 à 6) ---------- */
const testI=(c,x)=>{ const s=x[0]+x[1]+x[2]; switch(c.y){ case 0: return x[c.i]%2===c.g; case 1: return c.g?x[c.i]>c.k:x[c.i]<=c.k; case 2: return c.g?x[c.i]===c.k:x[c.i]!==c.k; case 3: return s===c.k; case 4: return c.g?s>c.k:s<=c.k; case 5: return c.g>0?x[c.i]>x[c.j]:c.g<0?x[c.i]<x[c.j]:x[c.i]===x[c.j]; case 6: return c.g?new Set(x).size===3:new Set(x).size<3; default: return c.g?x.includes(c.k):!x.includes(c.k); } };
const texteI=c=>{ const n=i=>`le chiffre n°${i+1}`; switch(c.y){ case 0: return maj(n(c.i))+' est '+(c.g?'impair':'pair'); case 1: return maj(n(c.i))+(c.g?' est plus grand que '+c.k:' vaut '+c.k+' ou moins'); case 2: return maj(n(c.i))+(c.g?' vaut '+c.k:' ne vaut pas '+c.k); case 3: return 'La somme des trois chiffres fait '+c.k; case 4: return 'La somme des trois chiffres '+(c.g?'dépasse '+c.k:'vaut '+c.k+' ou moins'); case 5: return maj(n(c.i))+(c.g>0?' est plus grand que ':c.g<0?' est plus petit que ':' est égal à ')+n(c.j); case 6: return c.g?'Les trois chiffres sont tous différents':'Au moins deux chiffres sont identiques'; default: return c.g?'Le code contient au moins un '+c.k:'Il n’y a aucun '+c.k+' dans le code'; } };
function indiceVrai(x){ const y=hasard(8), i=hasard(3), s=x[0]+x[1]+x[2];
 if(y===0) return {y,i,g:x[i]%2}; if(y===1){ const k=2+hasard(4); return {y,i,k,g:x[i]>k?1:0}; } if(y===2){ const k=hasard(3)?1+hasard(6):x[i]; return {y,i,k,g:x[i]===k?1:0}; }
 if(y===3) return {y,k:s}; if(y===4){ const k=7+hasard(6); return {y,k,g:s>k?1:0}; } if(y===5){ const j=(i+1+hasard(2))%3; return {y,i,j,g:Math.sign(x[i]-x[j])}; }
 if(y===6) return {y,g:new Set(x).size===3?1:0}; const k=1+hasard(6); return {y,k,g:x.includes(k)?1:0}; }
const CODES3=[]; for(let a=1;a<=6;a++) for(let b=1;b<=6;b++) for(let c=1;c<=6;c++) CODES3.push([a,b,c]);
const candidats=l=>CODES3.filter(x=>l.every(c=>testI(c,x)));

/* ---------- La pièce truquée : réglages des 3 manches ---------- */
const BAL=[{n:9,l:1},{n:12,l:1},{n:8,l:0}];

Object.assign(JEUX,{
/* 1. Dés menteurs */
 a9des:{ico:'🎲',nom:'Dés menteurs',txt:'Dés cachés : surenchéris ou crie au menteur !',
  init(e){ e.o=melange(actifs()); const k=e.o.length>5?3:4; e.n={}; for(const p of e.o) e.n[p]=k; e.m=0; e.st=0; this.manche(e); },
  enJeu(e){ return e.o.filter(p=>e.n[p]>0); },
  total(e){ return this.enJeu(e).reduce((s,p)=>s+e.n[p],0); },
  manche(e){ const v=this.enJeu(e).filter(vit); if(v.length<2||e.m>=8) return this.bilan(e); e.d={}; for(const p of e.o) e.d[p]=Array.from({length:e.n[p]},()=>1+hasard(6)).sort(); e.b=null; e.rev=null;
   e.t=e.n[e.o[e.st]]>0&&vit(e.o[e.st])?e.st:apres(e.o,e.st,p=>e.n[p]>0); phase('tour',25000); },
  ok(e,q,f){ const b=e.b; return ent(q,1,this.total(e))&&ent(f,1,6)&&(!b||q>b.q||q===b.q&&f>b.f); },
  encherir(e,q,f){ e.b={q,f,p:e.o[e.t]}; e.t=apres(e.o,e.t,p=>e.n[p]>0); if(e.t<0) return this.bilan(e); phase('tour',25000); },
  menteur(e){ const b=e.b, ac=e.o[e.t], c=this.enJeu(e).reduce((s,p)=>s+e.d[p].filter(x=>x===b.f).length,0), vrai=c>=b.q, perd=vrai?ac:b.p; e.n[perd]--; gagner(vrai?b.p:ac,25); e.rev={ac,c,perd,vrai}; e.st=e.o.indexOf(perd); phase('rev',7000); },
  bilan(e){ const l=[...e.o].sort((a,b)=>e.n[b]-e.n[a]); for(const p of e.o) gagner(p,e.n[p]*20); if(l.length>1&&e.n[l[0]]>e.n[l[1]]) gagner(l[0],60); phase('fin',5000); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]) return; if(a.m&&e.b) return this.menteur(e); if(this.ok(e,a.q,a.f)) this.encherir(e,a.q,a.f); },
  fin(e){ if(S.p==='tour'){ if(e.b) return this.menteur(e); const d=e.d[e.o[e.t]]||[]; return this.encherir(e,1,d.length?d[d.length-1]:1); } if(S.p==='rev'){ e.m++; return this.manche(e); } terminer(); },
  vue(e){ const de=f=>`<span style="font-size:2rem">${DES[f]}</span>`, b=e.b;
   const tete=`<p class="centre">Manche ${Math.min(e.m+1,8)} sur 8 · ${this.total(e)} dés en jeu</p><div class="advs">${e.o.map(p=>`<span class="jo ${S.p==='tour'&&e.o[e.t]===p?'moi':''}">${nom(p)} 🎲 ${e.n[p]}</span>`).join('')}</div>`;
   if(S.p==='fin') return {a:h2('Fin de la partie !'),b:e.o.map(p=>rang(nom(p),e.n[p]+' dé(s) restant(s)')).join('')};
   const mes=e.d[moi]?pc('Tes dés : '+(e.d[moi].length?e.d[moi].map(de).join(' '):'aucun, tu es éliminé 💀')):'';
   if(S.p==='rev'){ const r=e.rev; return {a:tete,b:h2(`${nom(r.ac)} crie « Menteur ! » sur ${b.q} × ${de(b.f)}`)+pc(`Il y en avait <b>${r.c}</b>. ${r.vrai?'L’annonce était vraie !':'C’était du bluff !'}`)+h2(`${nom(r.perd)} perd un dé`),d:e.o.filter(p=>e.d[p]?.length).map(p=>rang(nom(p),e.d[p].map(x=>x===b.f?`<b style="font-size:1.6rem">${DES[x]}</b>`:`<span style="opacity:.35;font-size:1.6rem">${DES[x]}</span>`).join(' '))).join('')}; }
   const t=e.o[e.t]===moi, ann=b?`${nom(b.p)} annonce : au moins <b>${b.q}</b> × ${de(b.f)}`:'Personne n’a encore annoncé';
   let o=pc(`${nom(e.o[e.t])} réfléchit…`);
   if(t){ const l=[]; for(let f=1;f<=6;f++){ const q0=b?(f>b.f?b.q:b.q+1):1; for(const q of [q0,q0+1]) if(this.ok(e,q,f)) l.push(bt({q,f},`${q} × ${DES[f]}`)); }
    o=pc('Annonce plus haut : plus de dés, ou autant avec une face plus forte. On compte les dés de <b>toute</b> la table.')+grille(4,l)+(b?`<button class="faux large" data-a='{"m":1}'>🤥 Menteur !</button>`:''); }
   return {a:tete,b:h2(ann)+mes,d:o}; }},

/* 2. Le traître de l'expédition */
 a9traitre:{ico:'🧭',nom:'Le traître de l’expédition',txt:'4 missions secrètes, un saboteur parmi vous : démasquez-le',
  init(e){ e.o=melange(actifs()); const n=e.o.length; e.tr=melange(e.o).slice(0,n>=7?2:1); e.k=n<=4?2:n<=7?3:4; e.mi=0; e.res=[]; e.ch=0; e.hist=[]; e.eq=[]; e.r={}; phase('role',8000); },
  nouvelle(e){ e.r={}; if(e.mi>=4) return phase('vote',35000); e.eq=[]; if(!vit(e.o[e.ch])) e.ch=Math.max(0,apres(e.o,e.ch)); phase('choix',30000); },
  bilanM(e){ for(const p of e.eq) if(e.r[p]===undefined) e.r[p]=0; const s=e.eq.filter(p=>e.r[p]===1).length; e.res.push(s?0:1); e.hist.push({eq:[...e.eq],s}); if(s) for(const p of e.tr) gagner(p,40); else for(const p of e.o) if(!e.tr.includes(p)) gagner(p,30); e.s=s; phase('bm',6000); },
  verdict(e){ e.acc=elu(e.r); e.pris=!!e.acc&&e.tr.includes(e.acc); for(const p in e.r) if(e.tr.includes(e.r[p])&&!e.tr.includes(p)) gagner(p,40); if(!e.pris) for(const p of e.tr) gagner(p,60); phase('verdict',8000); },
  action(e,p,a){
   if(S.p==='choix'&&p===e.o[e.ch]){ if(ent(a.m,0,e.o.length-1)){ const q=e.o[a.m]; e.eq=e.eq.includes(q)?e.eq.filter(x=>x!==q):e.eq.length<e.k?[...e.eq,q]:e.eq; } else if(a.ok&&e.eq.length===e.k){ e.r={}; phase('jeu',15000); } }
   else if(S.p==='jeu'&&e.eq.includes(p)&&e.r[p]===undefined&&(a.c===0||a.c===1&&e.tr.includes(p))){ e.r[p]=a.c; if(e.eq.every(i=>e.r[i]!==undefined||!vit(i))) this.bilanM(e); }
   else if(S.p==='vote'&&e.o.includes(p)&&e.r[p]===undefined&&ent(a.v,0,e.o.length-1)&&e.o[a.v]!==p){ e.r[p]=e.o[a.v]; if(tousL(e.o,e.r)) this.verdict(e); } },
  fin(e){ if(S.p==='role') return this.nouvelle(e);
   if(S.p==='choix'){ const l=melange(e.o.filter(x=>vit(x)&&!e.eq.includes(x))); while(e.eq.length<e.k&&l.length) e.eq.push(l.pop()); e.r={}; return phase('jeu',15000); }
   if(S.p==='jeu') return this.bilanM(e);
   if(S.p==='bm'){ e.mi++; e.ch=(e.ch+1)%e.o.length; return this.nouvelle(e); }
   if(S.p==='vote') return this.verdict(e); terminer(); },
  vue(e){ const tr=e.tr.includes(moi), dans=e.o.includes(moi), role=!dans?'Tu regardes cette partie.':tr?`😈 Tu es le traître${e.tr.length>1?' (avec '+e.tr.filter(x=>x!==moi).map(nom).join(', ')+')':''} : fais rater des missions sans te faire repérer.`:'🧭 Tu es explorateur : réussis les missions et démasque le traître.';
   const score=`<p class="centre">Missions : ${e.res.map(x=>x?'✅':'💥').join(' ')} ${'⬜ '.repeat(Math.max(0,4-e.res.length))}</p>`;
   if(S.p==='role') return {a:h2('Ton rôle secret'),b:boite(`<h2>${role}</h2><p>${e.tr.length>1?'Il y a 2 traîtres.':'Il y a 1 traître.'} Une seule carte « Saboter » suffit à faire rater une mission.</p>`)};
   const r={a:score+pc(role)};
   if(S.p==='choix'){ const ch=e.o[e.ch]===moi; return {...r,b:h2(ch?`Tu es chef : choisis ${e.k} membres pour la mission ${e.mi+1}`:`${nom(e.o[e.ch])} choisit l’équipe de la mission ${e.mi+1}…`)+pc('Équipe : '+(e.eq.map(nom).join(', ')||'personne pour l’instant')),d:ch?choix(e.o.map((p,i)=>bt({m:i},nom(p)+(p===moi?' (toi)':''),e.eq.includes(p)?'sel':'')))+`<button class="pri large" data-a='{"ok":1}' ${e.eq.length===e.k?'':'disabled'}>🚀 Partir en mission</button>`:''}; }
   if(S.p==='jeu'){ const ici=e.eq.includes(moi); return {...r,b:h2(`Mission ${e.mi+1} : ${e.eq.map(nom).join(', ')}`),d:ici?(e.r[moi]!==undefined?pc('Carte posée, face cachée 🤫'):choix([bt({c:0},'✅ Réussir','bon'),tr?bt({c:1},'💥 Saboter','faux'):''])):pc('L’équipe pose ses cartes en secret…')}; }
   if(S.p==='bm') return {...r,b:h2(e.s?`💥 Mission ratée : ${e.s} sabotage(s) !`:'✅ Mission réussie !'),d:pc('Équipe : '+e.eq.map(nom).join(', '))};
   const hist=e.hist.map((h,i)=>rang(`Mission ${i+1} : ${h.eq.map(nom).join(', ')}`,h.s?'💥 '+h.s:'✅')).join('');
   if(S.p==='vote') return {...r,b:h2('Qui est le traître ? Discutez, puis votez')+hist,d:dans&&e.r[moi]===undefined?choix(e.o.filter(p=>p!==moi).map(p=>bt({v:e.o.indexOf(p)},nom(p)))):compte(e.o,e.r)};
   return {a:score,b:h2(e.pris?`🎯 Démasqué ! ${e.tr.map(nom).join(' et ')} était bien le traître`:`😈 Raté ! Le traître était ${e.tr.map(nom).join(' et ')}`),d:votes(e,e.r)}; }},

/* 3. Enchères truquées */
 a9encheres:{ico:'💰',nom:'Enchères truquées',txt:'Ton expert te souffle un prix… mais il ment parfois',
  init(e){ e.o=actifs(); e.or={}; for(const p of e.o) e.or[p]=100; e.i=0; e.lots=tirerNeuf('A9LOTS',LOTS.length,5); this.tour(e); },
  tour(e){ e.v=10*hasard(11); e.ind={}; for(const p of e.o){ const vrai=chance(.7); const lo=vrai?Math.min(60,Math.max(0,e.v-10*hasard(5))):auPif([0,10,20,30,40,50,60].filter(x=>e.v<x||e.v>x+40)); e.ind[p]={lo,vrai}; } e.r={}; phase('mise',25000); },
  res(e){ const l=Object.entries(e.r), mx=Math.max(-1,...l.map(x=>x[1])), top=l.filter(x=>x[1]===mx); e.w=top.length===1&&mx>0?top[0][0]:null; if(e.w) e.or[e.w]+=e.v-mx; e.px=mx; phase('res',7000); },
  action(e,p,a){ if(S.p==='mise'&&e.or[p]!==undefined&&e.r[p]===undefined&&ent(a.c,0,Math.min(100,e.or[p]))&&a.c%10===0){ e.r[p]=a.c; if(tousL(e.o,e.r)) this.res(e); } },
  fin(e){ if(S.p==='mise') return this.res(e); if(++e.i<5) return this.tour(e); const l=[...e.o].sort((a,b)=>e.or[b]-e.or[a]); l.forEach(p=>{ const k=l.findIndex(q=>e.or[q]===e.or[p]); gagner(p,(place[k]??10)+Math.max(0,e.or[p]-100)); }); terminer(); },
  vue(e){ const [ic,lb]=LOTS[e.lots[e.i]]||LOTS[0], i=e.ind[moi], tete=`<p class="centre">Lot ${e.i+1} sur 5</p><div class="gros centre">${ic}</div>${h2(lb)}`, bourses=e.o.map(p=>rang(nom(p),'🪙 '+e.or[p])).join('');
   if(S.p==='res') return {a:tete,b:h2(`Valeur réelle : ${e.v} pièces`)+pc(e.w?`🔨 Adjugé à ${nom(e.w)} pour ${e.px} : ${e.v-e.px>=0?'+':''}${e.v-e.px} !`:'Égalité ou personne : le lot repart au grenier.')+(i?pc(i.vrai?'Ton expert disait vrai 👍':'Ton expert t’a menti 😈'):''),d:e.o.map(p=>rang(nom(p),e.r[p]===undefined?'—':'mise '+e.r[p])).join('')+bourses};
   if(!i) return {a:tete,b:pc('Tu regardes cette vente.'),d:bourses};
   const m=e.r[moi]!==undefined;
   return {a:tete,b:boite(`<p>Ton expert te glisse à l’oreille :</p><h2>« Ça vaut entre ${i.lo} et ${i.lo+40} pièces »</h2><p>(un expert sur trois ment…)</p>`),d:m?pc(`Tu as misé ${e.r[moi]}. Le plus offrant (seul) paie sa mise et gagne la valeur réelle.`)+compte(e.o,e.r):pc(`Tu as ${e.or[moi]} pièces. Mise secrète :`)+grille(4,Array.from({length:Math.min(100,e.or[moi])/10+1},(_,k)=>bt({c:k*10},k*10))),f:bourses}; }},

/* 4. Le faux indice */
 a9fauxindice:{ico:'🧩',nom:'Le faux indice',txt:'Un nombre secret, des indices… et un menteur',
  init(e){ e.o=melange(actifs()); e.lm=e.o.slice(0,Math.min(4,e.o.length)); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.lm.length&&!vit(e.lm[e.i])) e.i++; if(e.i>=e.lm.length||actifs().length<2) return terminer();
   e.L=e.lm[e.i]; let best=null;
   /* Plusieurs donnes au hasard : on garde celle où les vrais indices désignent le moins de nombres possibles */
   for(let essai=0;essai<40&&!(best&&best.n===1);essai++){ const N=1+hasard(20), ks=melange([...PRED.keys()]); let z=0; const pris=()=>ks[z++%ks.length], cl={};
    for(const p of e.o) if(p!==e.L){ const a=pris(), b=pris(); cl[p]=[{k:a,v:PRED[a][0](N)},{k:b,v:PRED[b][0](N)}]; }
    const a=pris(); cl[e.L]=[{k:a,v:PRED[a][0](N)}]; const op=[]; for(let q=0;q<3;q++){ const k=pris(); op.push({k,v:!PRED[k][0](N)}); }
    const tout=Object.values(cl).flat(), n=[...Array(20).keys()].filter(x=>tout.every(s=>vraiP(s,x+1))).length;
    if(!best||n<best.n) best={N,cl,op,n}; }
   e.N=best.N; e.cl=best.cl; e.op=best.op;
   e.rn={}; e.rs={}; e.r={}; phase('prep',20000); },
  jouer(e,c){ e.cl[e.L].push(e.op[c]); e.cl[e.L]=melange(e.cl[e.L]); e.r={}; phase('enquete',50000); },
  hon(e){ return e.o.filter(p=>p!==e.L); },
  res(e){ for(const p of this.hon(e)){ if(e.rn[p]===e.N) gagner(p,50); else gagner(e.L,20); if(e.rs[p]===e.L) gagner(p,30); else gagner(e.L,15); } phase('res',8000); },
  action(e,p,a){ if(S.p==='prep'&&p===e.L&&ent(a.c,0,2)) return this.jouer(e,a.c);
   if(S.p!=='enquete'||p===e.L||!e.cl[p]) return; if(ent(a.n,1,20)) e.rn[p]=a.n; else if(ent(a.s,0,e.o.length-1)&&e.o[a.s]!==p) e.rs[p]=e.o[a.s]; else return;
   if(e.rn[p]&&e.rs[p]) e.r[p]=1; if(this.hon(e).every(i=>e.r[i]||!vit(i))) this.res(e); },
  fin(e){ if(S.p==='prep') return this.jouer(e,hasard(3)); if(S.p==='enquete') return this.res(e); e.i++; this.tour(e); },
  vue(e){ const L=e.L===moi, tete=`<p class="centre">Manche ${e.i+1} sur ${e.lm.length} · nombre secret entre 1 et 20</p>`;
   const liste=()=>e.o.filter(p=>e.cl[p]).map(p=>rang(nom(p),e.cl[p].map(dit).join('<br>'))).join('');
   if(S.p==='prep') return {a:tete,b:L?boite(`<h2>😈 Tu es le menteur !</h2><p>Le nombre est <b>${e.N}</b>. Ton vrai indice : ${dit(e.cl[e.L][0])}. Choisis ton faux indice :</p>`)+choix(e.op.map((s,i)=>bt({c:i},dit(s)))):h2('Le menteur prépare son faux indice… 🤫')+(e.cl[moi]?pc('Tes indices (vrais) : '+e.cl[moi].map(dit).join(' · ')):'')};
   if(S.p==='res') return {a:tete,b:h2(`Le nombre était ${e.N}, et le menteur ${nom(e.L)} !`)+liste(),d:this.hon(e).map(p=>rang(nom(p),`${e.rn[p]??'?'} ${e.rn[p]===e.N?'✅':'❌'} · accuse ${e.rs[p]?nom(e.rs[p]):'?'} ${e.rs[p]===e.L?'✅':'❌'}`)).join('')};
   const r={a:tete+pc('Chacun a 2 indices. Un seul joueur ment : un de ses indices est faux.'),b:liste()};
   if(L) return {...r,d:h2('Tu es le menteur : croise les doigts 🤞')+compte(this.hon(e),e.r)};
   if(!e.cl[moi]) return r;
   return {...r,c:pc('Le nombre :')+grille(5,Array.from({length:20},(_,k)=>bt({n:k+1},k+1,e.rn[moi]===k+1?'sel':''))),d:pc('Le menteur :')+choix(e.o.filter(p=>p!==moi).map(p=>bt({s:e.o.indexOf(p)},nom(p),e.rs[moi]===p?'sel':'')))+(e.r[moi]?compte(this.hon(e),e.r):'')}; }},

/* 5. Le gardien menteur */
 a9gardien:{ico:'🗝️',nom:'Le gardien menteur',txt:'Il te montre un coffre : vérité ou piège ?',
  init(e){ e.o=melange(actifs()).slice(0,6); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.o.length&&!vit(e.o[e.i])) e.i++; if(e.i>=e.o.length||actifs().length<2) return terminer(); e.g=e.o[e.i]; e.T=hasard(5); e.m=-1; e.r={}; phase('montre',15000); },
  res(e){ let f=0, d=0; for(const p in e.r){ if(e.r[p]===e.T){ gagner(p,50); f++; } else if(e.r[p]===e.m) d++; } gagner(e.g,e.m===e.T?f*15:d*25); e.f=f; e.dd=d; phase('res',6500); },
  action(e,p,a){ if(S.p==='montre'&&p===e.g&&ent(a.c,0,4)){ e.m=a.c; phase('choix',15000); } else if(S.p==='choix'&&p!==e.g&&e.r[p]===undefined&&ent(a.c,0,4)){ e.r[p]=a.c; if(actifs().every(i=>i===e.g||e.r[i]!==undefined)) this.res(e); } },
  fin(e){ if(S.p==='montre'){ e.m=hasard(5); return phase('choix',15000); } if(S.p==='choix') return this.res(e); e.i++; this.tour(e); },
  vue(e){ const g=e.g===moi, tete=`<p class="centre">Manche ${e.i+1} sur ${e.o.length} · gardien : ${nom(e.g)}</p>`;
   const co=(f,cl)=>grille(5,[0,1,2,3,4].map(k=>f(k)),'max-width:460px;font-size:1.8rem'), regle=pc('Trésor trouvé : +50. Le gardien gagne s’il vous piège (+25 par victime), ou un peu s’il dit vrai (+15 par gagnant).');
   if(S.p==='montre') return {a:tete,b:g?boite(`<h2>Le trésor est dans le coffre ${e.T+1} 💎</h2><p>Montre un coffre aux autres. Le bon… ou pas !</p>`)+co(k=>bt({c:k},`🧰<br><small>${k+1}</small>`,k===e.T?'sel':'')):h2(`${nom(e.g)} cache le trésor et prépare son mensonge… ou pas`),d:regle};
   if(S.p==='choix') return {a:tete,b:h2(`${nom(e.g)} montre le coffre ${e.m+1} : « C’est celui-là, promis ! »`),c:g?pc('Garde ton sérieux… 😐')+compte(actifs().filter(i=>i!==e.g),e.r):co(k=>bt(e.r[moi]===undefined?{c:k}:null,`🧰<br><small>${k+1}${k===e.m?' 👉':''}</small>`,e.r[moi]===k?'sel':'')),d:regle};
   return {a:tete,b:h2(e.m===e.T?'😇 Le gardien disait la vérité !':'😈 C’était un piège !')+co(k=>`<button disabled style="opacity:1">${k===e.T?'💎':'🕸️'}<br><small>${k+1}</small></button>`),d:Object.keys(e.r).filter(p=>S.j[p]).map(p=>rang(nom(p),`coffre ${e.r[p]+1} ${e.r[p]===e.T?'💎 +50':''}`)).join('')}; }},

/* 6. Qui est le coupable ? (énigmes) */
 a9coupable:qcm({ico:'🔎',nom:'Qui est le coupable ?',txt:'Des déclarations, une règle : déduis vite',n:8,duree:40000,pause:4500,
  gen:e=>{ const n=e.i<3?3:4, N=melange(SUSP).slice(0,n), z=enigme(n), t=(s,i)=>s.k===0?`C’est ${bas(N[s.j])} !`:s.k===1?`Ce n’est pas ${bas(N[s.j])}.`:s.k===2?'Ce n’est pas moi !':`C’est ${bas(N[s.j])} ou ${bas(N[s.j2])}.`;
   return {q:`<p><b>Règle :</b> ${REGLES[z.R]}</p>${z.d.map((s,i)=>`<p style="text-align:left">🗣️ <b>${N[i]}</b> : « ${t(s,i).replace(/[.!]$/,'')} »</p>`).join('')}<p><small>Un seul suspect est coupable, et une seule réponse respecte la règle.</small></p><h2>Qui a fait le coup ?</h2>`,c:N.map(x=>esc(x)),b:z.c}; }}),

/* 7. L'enquête du goûter */
 a9enquete:{ico:'🍰',nom:'L’enquête du goûter',txt:'Qui a mangé le gâteau, et où ? Accuse au bon moment',
  init(e){ e.su=melange(SUSP).slice(0,5); e.li=melange(LIEUX).slice(0,5); e.s=hasard(5); e.l=hasard(5); e.o=actifs(); e.k={}; e.ok={}; e.sel={}; e.i=0;
   for(const p of e.o) e.k[p]=melange([...[0,1,2,3,4].filter(i=>i!==e.s).map(i=>'s'+i),...[0,1,2,3,4].filter(i=>i!==e.l).map(i=>'l'+i)]); this.tour(e); },
  tour(e){ e.r={}; for(const p of e.o) if(e.ok[p]!==undefined) e.r[p]=1; if(e.i>=8||tousL(e.o,e.r)) return phase('res',8000); phase('indice',30000); },
  action(e,p,a){ if(S.p!=='indice'||!e.k[p]||e.ok[p]!==undefined||e.r[p]) return; const s=e.sel[p]||={};
   if(ent(a.s,0,4)) s.s=a.s; else if(ent(a.l,0,4)) s.l=a.l; else if(a.w) e.r[p]=1;
   else if(a.acc&&s.s!==undefined&&s.l!==undefined){ const b=s.s===e.s&&s.l===e.l; e.ok[p]=b?Math.max(30,170-20*e.i):0; if(b) gagner(p,e.ok[p]); e.r[p]=1; }
   if(tousL(e.o,e.r)){ e.i++; this.tour(e); } },
  fin(e){ if(S.p==='indice'){ e.i++; return this.tour(e); } terminer(); },
  vue(e){ const k=e.k[moi], vu=k?k.slice(0,e.i+1):[], s=e.sel[moi]||{}, fini=e.ok[moi]!==undefined;
   const txt=c=>c[0]==='s'?`Ce n’est pas ${esc(bas(e.su[+c[1]]))}`:`Ça ne s’est pas passé dans ${esc(e.li[+c[1]])}`;
   const statut=e.o.map(p=>rang(nom(p),e.ok[p]===undefined?(S.p==='res'?'n’a pas accusé':'🔍 enquête'):S.p==='res'?(e.ok[p]?'✅ +'+e.ok[p]:'❌ raté'):'🫵 a accusé')).join('');
   if(S.p==='res') return {a:h2(`C’était ${esc(bas(e.su[e.s]))}, dans ${esc(e.li[e.l])} ! 🍰`),b:statut};
   const tete=pc(`Indice ${Math.min(e.i+1,8)} sur 8 · plus tu accuses tôt, plus tu gagnes (${Math.max(30,170-20*e.i)} pts maintenant). Une seule accusation !`);
   if(!k) return {a:tete,b:statut};
   const r={a:tete+boite(`<p>🕵️ Ton nouvel indice secret :</p><h2>${txt(vu[vu.length-1])}</h2>`)};
   const su=e.su.map((n,i)=>{ const x=vu.includes('s'+i); return fini||e.r[moi]?`<button disabled style="opacity:${x?.35:1}">${x?'❌ ':''}${esc(n)}</button>`:bt({s:i},(x?'❌ ':'')+esc(n),s.s===i?'sel':''); });
   const li=e.li.map((n,i)=>{ const x=vu.includes('l'+i); return fini||e.r[moi]?`<button disabled style="opacity:${x?.35:1}">${x?'❌ ':''}${esc(maj(n))}</button>`:bt({l:i},(x?'❌ ':'')+esc(maj(n)),s.l===i?'sel':''); });
   return {...r,b:pc('<b>Qui ?</b>')+choix(su)+pc('<b>Où ?</b>')+choix(li),d:fini?h2('Accusation déposée. Réponse à la fin !'):e.r[moi]?pc('Tu attends le prochain indice…'):choix([bt(s.s!==undefined&&s.l!==undefined?{acc:1}:null,'🫵 J’accuse !','pri'),bt({w:1},'⏳ Attendre un indice')]),f:statut}; }},

/* 8. Poker des chiffres */
 a9poker:{ico:'🃏',nom:'Poker des chiffres',txt:'Deux chiffres cachés, un sur la table : mise ou bluffe',
  init(e){ e.o=melange(actifs()); e.j={}; for(const p of e.o) e.j[p]=100; e.i=0; e.dl=0; this.donne(e); },
  donne(e){ const l=e.o.filter(p=>vit(p)&&e.j[p]>0); if(l.length<2||e.i>=5){ for(const p of e.o) gagner(p,Math.round(e.j[p]/2)); return terminer(); }
   e.h={}; for(const p of e.o) e.h[p]=[hasard(10),hasard(10)]; e.pub=hasard(10); e.pot=0; e.mi={}; e.cou={};
   for(const p of e.o){ if(l.includes(p)){ const a=Math.min(5,e.j[p]); e.j[p]-=a; e.pot+=a; e.mi[p]=0; } else e.cou[p]=1; }
   e.haut=0; e.rel=0; e.x=''; e.t=apres(e.o,e.dl,p=>!e.cou[p]); e.aj=l.length; phase('tour',25000); },
  restants(e){ return e.o.filter(p=>!e.cou[p]); },
  payer(e,p,n){ const x=Math.max(0,Math.min(n,e.j[p])); e.j[p]-=x; e.mi[p]+=x; e.pot+=x; },
  jouer(e,p,a){ if(!a.f&&!a.c&&!a.r) return; const need=e.haut-e.mi[p];
   if(a.f){ e.cou[p]=1; e.x=`${S.j[p].n} se couche`; e.aj--; }
   else if(a.r&&(a.r===10||a.r===20)&&e.rel<3&&e.j[p]>need){ this.payer(e,p,need+a.r); e.haut=Math.max(e.haut,e.mi[p]); e.rel++; e.x=`${S.j[p].n} relance de ${a.r} !`; e.aj=this.restants(e).length-1; }
   else { this.payer(e,p,need); e.x=need>0?`${S.j[p].n} suit`:`${S.j[p].n} parle (check)`; e.aj--; }
   const r=this.restants(e); if(r.length===1){ e.gw=[r[0]]; e.j[r[0]]+=e.pot; e.vu=0; return phase('res',7000); }
   if(e.aj<=0) return this.abattage(e); e.t=apres(e.o,e.t,q=>!e.cou[q]); if(e.t<0) return this.abattage(e); phase('tour',25000); },
  abattage(e){ const r=this.restants(e), sc=p=>main3([...e.h[p],e.pub]), mx=Math.max(...r.map(sc)); e.gw=r.filter(p=>sc(p)===mx); const part=Math.floor(e.pot/e.gw.length); for(const p of e.gw) e.j[p]+=part; e.vu=1; phase('res',8000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.o[e.t]&&!e.cou[p]) this.jouer(e,p,a); },
  fin(e){ if(S.p==='tour'){ const p=e.o[e.t]; return this.jouer(e,p,e.haut>e.mi[p]?{f:1}:{c:1}); } e.i++; e.dl=(e.dl+1)%e.o.length; this.donne(e); },
  vue(e){ const t=e.o[e.t]===moi&&S.p==='tour', h=e.h[moi], ch=d=>`<b style="font-size:2.2rem;display:inline-block;min-width:1.4em;border:2px solid currentColor;border-radius:10px;margin:0 3px">${d}</b>`;
   const tab=e.o.map(p=>rang(`${S.p==='tour'&&e.o[e.t]===p?'👉 ':''}${nom(p)}`,`🪙 ${e.j[p]}${e.cou[p]?' · couché':' · mise '+(e.mi[p]||0)}${S.p==='res'&&e.vu&&!e.cou[p]?' · '+e.h[p].join(' ')+' → '+nomMain(main3([...e.h[p],e.pub])):''}${e.gw?.includes(p)&&S.p==='res'?' 🏆':''}`)).join('');
   const a=`<p class="centre">Donne ${e.i+1} sur 5 · pot : 🪙 ${e.pot}</p><div class="centre">Sur la table : ${ch(e.pub)}</div>`;
   if(S.p==='res') return {a,b:h2(`🏆 ${e.gw.map(nom).join(' et ')} ${e.vu?'remporte':'rafle'} le pot !`)+pc(e.vu?'Abattage : chacun montre ses chiffres.':'Tout le monde s’est couché.'),d:tab};
   const moiB=h?pc('Ta main : '+h.map(ch).join('')+' → <b>'+nomMain(main3([...h,e.pub]))+'</b>')+pc('<small>Brelan &gt; suite &gt; paire &gt; plus gros total</small>'):'';
   let d=pc(esc(e.x)||'&nbsp;');
   if(t){ const need=e.haut-e.mi[moi], l=[bt({f:1},'🏳️ Se coucher','faux'),bt({c:1},need>0?`Suivre (${Math.min(need,e.j[moi])})`:'✋ Parole')]; if(e.rel<3&&e.j[moi]>need) l.push(bt({r:10},'Relancer +10','pri'),bt({r:20},'Relancer +20','pri')); d+=choix(l); }
   else d+=pc(`${nom(e.o[e.t])} réfléchit…`);
   return {a,b:moiB,c:d,f:tab}; }},

/* 9. Les alibis */
 a9alibi:{ico:'🕯️',nom:'Les alibis',txt:'Un voleur invente sa soirée : croisez vos alibis',
  init(e){ e.o=melange(actifs()); e.vo=melange(e.o); e.i=0; e.n=Math.min(3,e.o.length); this.tour(e); },
  tour(e){ while(e.i<e.n&&!vit(e.vo[e.i])) e.i++; if(e.i>=e.n||actifs().length<2) return terminer(); e.v=e.vo[e.i]; e.li=melange(LIEUX).slice(0,e.o.length>5?4:3); e.ou={}; for(const p of e.o) if(p!==e.v) e.ou[p]=hasard(e.li.length); e.dit={}; e.r={}; phase('role',9000); },
  res(e){ e.acc=elu(e.r); e.pris=e.acc===e.v; for(const p in e.r) if(e.r[p]===e.v) gagner(p,40); if(!e.pris) gagner(e.v,80); phase('res',8000); },
  action(e,p,a){ if(!e.o.includes(p)) return;
   if(S.p==='dit'&&e.dit[p]===undefined&&ent(a.c,0,e.li.length-1)){ e.dit[p]=a.c; if(tousL(e.o,e.dit)) phase('vote',40000); }
   else if(S.p==='vote'&&e.r[p]===undefined&&ent(a.v,0,e.o.length-1)&&e.o[a.v]!==p){ e.r[p]=e.o[a.v]; if(tousL(e.o,e.r)) this.res(e); } },
  fin(e){ if(S.p==='role') return phase('dit',20000); if(S.p==='dit') return phase('vote',40000); if(S.p==='vote') return this.res(e); e.i++; this.tour(e); },
  info(e,p){ if(p===e.v) return '🦹 C’est toi qui as volé le collier ! Tu ne sais pas où étaient les autres : invente un alibi crédible.'; const avec=e.o.filter(q=>q!==p&&q!==e.v&&e.ou[q]===e.ou[p]); return `😇 Tu étais dans ${esc(e.li[e.ou[p]])}, ${avec.length?'avec '+avec.map(nom).join(', '):'tout seul'}.`; },
  vue(e){ const tete=`<p class="centre">Enquête ${e.i+1} sur ${e.n} · le collier de Mamie a disparu 💎</p>`, dans=e.o.includes(moi), mi=dans?boite(`<p>${this.info(e,moi)}</p>`):'';
   const decl=e.o.map(p=>rang(nom(p),e.dit[p]===undefined?'—':esc(maj(e.li[e.dit[p]])))).join('');
   if(S.p==='role') return {a:tete,b:h2('Ta soirée, en secret')+mi};
   if(S.p==='dit') return {a:tete,b:mi,d:dans&&e.dit[moi]===undefined?h2('Où dis-tu que tu étais ?')+pc(e.v===moi?'<small>Choisis une pièce où personne ne pourra te contredire…</small>':'<small>Dis la vérité : ceux qui étaient avec toi le confirmeront.</small>')+choix(e.li.map((l,i)=>bt({c:i},esc(maj(l))))):compte(e.o,e.dit)};
   if(S.p==='vote') return {a:tete,b:mi+h2('Les alibis déclarés')+decl+pc('<small>Deux personnes dans la même pièce se sont vues. Un alibi qui ne colle pas avec ce que tu sais ? C’est louche…</small>'),d:dans&&e.r[moi]===undefined?h2('Qui est le voleur ?')+choix(e.o.filter(p=>p!==moi).map(p=>bt({v:e.o.indexOf(p)},nom(p)))):compte(e.o,e.r)};
   return {a:tete,b:h2(e.pris?`🚔 Coincé ! ${nom(e.v)} était le voleur`:`🦹 ${nom(e.v)} s’en sort, c’était le voleur !`),d:e.o.filter(p=>p!==e.v).map(p=>rang(nom(p)+' était dans',esc(e.li[e.ou[p]]))).join('')+votes(e,e.r)}; }},

/* 10. Poings fermés */
 a9poings:{ico:'✊',nom:'Poings fermés',txt:'Cache 0 à 3 pièces, puis devine le total de la table',
  init(e){ e.o=melange(actifs()); e.i=0; this.tour(e); },
  tour(e){ if(e.i>=5||actifs().length<2) return terminer(); e.r={}; e.an={}; phase('cache',12000); },
  annonce(e){ for(const p of e.o) e.r[p]??=hasard(4); e.t=apres(e.o,e.i-1); if(e.t<0) e.t=0; phase('dit',15000); },
  libres(e){ const v=Object.values(e.an); return [...Array(3*e.o.length+1).keys()].filter(x=>!v.includes(x)); },
  estime(e,p){ const n=e.o.length, l=Object.values(e.an), b=e.r[p]+1.5*(n-1), x=l.length?b*.6+(l.reduce((s,v)=>s+v,0)/l.length)*.4:b, f=this.libres(e); return f.sort((a,c)=>Math.abs(a-x)-Math.abs(c-x))[0]; },
  dire(e,p,n){ e.an[p]=n; if(e.o.filter(vit).every(q=>e.an[q]!==undefined)) return this.res(e); e.t=apres(e.o,e.t,q=>e.an[q]===undefined); if(e.t<0) return this.res(e); phase('dit',15000); },
  res(e){ e.tot=e.o.reduce((s,p)=>s+e.r[p],0); const l=Object.entries(e.an); if(!l.length){ e.w=[]; return phase('res',6000); } const d=Math.min(...l.map(x=>Math.abs(x[1]-e.tot))); e.w=l.filter(x=>Math.abs(x[1]-e.tot)===d).map(x=>x[0]); e.ex=d===0; for(const p of e.w) gagner(p,e.ex?60:25); phase('res',6500); },
  action(e,p,a){ if(S.p==='cache'&&e.o.includes(p)&&e.r[p]===undefined&&ent(a.c,0,3)){ e.r[p]=a.c; if(tousL(e.o,e.r)) this.annonce(e); }
   else if(S.p==='dit'&&p===e.o[e.t]&&ent(a.n,0,3*e.o.length)&&!Object.values(e.an).includes(a.n)) this.dire(e,p,a.n); },
  fin(e){ if(S.p==='cache') return this.annonce(e); if(S.p==='dit') return this.dire(e,e.o[e.t],this.estime(e,e.o[e.t])); e.i++; this.tour(e); },
  vue(e){ const tete=`<p class="centre">Manche ${e.i+1} sur 5 · ${e.o.length} poings fermés, maximum ${3*e.o.length}</p>`, pc2=n=>n?'🪙'.repeat(n):'∅', dans=e.o.includes(moi);
   const ann=e.o.map(p=>rang(nom(p),e.an[p]===undefined?'…':'annonce '+e.an[p])).join('');
   if(S.p==='cache') return {a:tete,b:h2('Combien de pièces caches-tu dans ton poing ?'),d:dans&&e.r[moi]===undefined?grille(4,[0,1,2,3].map(n=>bt({c:n},`${n}<br><small>${pc2(n)}</small>`))):compte(e.o,e.r)};
   if(S.p==='dit'){ const t=e.o[e.t]===moi; return {a:tete,b:(dans?pc(`Dans ton poing : ${pc2(e.r[moi])}`):'')+ann,d:t?h2('Ton annonce : combien en tout ?')+pc('Compte tes pièces et devine celles des autres. Un nombre déjà annoncé est pris ! Pile : +60, le plus proche : +25.')+grille(6,this.libres(e).map(n=>bt({n},n))):pc(`${nom(e.o[e.t])} annonce…`)}; }
   return {a:tete,b:h2(`Total : ${e.tot} 🪙`)+pc(e.w.length?(e.ex?'🎯 Pile poil : ':'Le plus proche : ')+e.w.map(nom).join(', ')+(e.ex?' +60':' +25'):''),d:e.o.map(p=>rang(nom(p),`${pc2(e.r[p])} · annonce ${e.an[p]??'—'}`)).join('')}; }},

/* 11. La carte du milieu */
 a9milieu:{ico:'🂠',nom:'La carte du milieu',txt:'Une carte cachée : pose les bonnes questions et déduis-la',
  init(e){ e.o=melange(actifs()); const n=e.o.length; e.N=2*n+1; const c=melange([...Array(e.N).keys()].map(i=>i+1)); e.mil=c.pop(); e.m={}; e.o.forEach((p,i)=>e.m[p]=c.slice(i*2,i*2+2).sort((a,b)=>a-b)); e.log=[]; e.hs={}; e.t=0; e.k=0; e.sel=0; e.g=null; phase('tour',25000); },
  suite(e){ e.sel=0; if(++e.k>=36) return phase('res',8000); e.t=apres(e.o,e.t,p=>!e.hs[p]); if(e.t<0) return phase('res',8000); phase('tour',25000); },
  demander(e,p,q,n){ const o=e.m[q].includes(n); e.log.push({p,q,n,o}); this.suite(e); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]) return;
   if(ent(a.n,1,e.N)&&!e.m[p].includes(a.n)) e.sel=a.n;
   else if(ent(a.q,0,e.o.length-1)&&e.o[a.q]!==p&&e.sel) this.demander(e,p,e.o[a.q],e.sel);
   else if(a.acc&&e.sel){ if(e.sel===e.mil){ e.g=p; gagner(p,150); for(const q of e.o) if(q!==p&&!e.hs[q]) gagner(q,20); e.log.push({p,acc:e.sel,ok:1}); return phase('res',8000); } e.hs[p]=1; e.log.push({p,acc:e.sel}); this.suite(e); } },
  fin(e){ if(S.p==='tour'){ const p=e.o[e.t], l=[...Array(e.N).keys()].map(i=>i+1).filter(x=>!e.m[p].includes(x)), q=auPif(e.o.filter(x=>x!==p)); return this.demander(e,p,q,auPif(l)); } terminer(); },
  vue(e){ const mien=e.m[moi], t=S.p==='tour'&&e.o[e.t]===moi, oui=new Set(e.log.filter(l=>l.o).map(l=>l.n));
   const ligne=l=>l.acc?`${nom(l.p)} désigne le ${l.acc} : ${l.ok?'🎯 gagné !':'❌ raté, plus d’accusation'}`:`${nom(l.p)} → ${nom(l.q)} : « As-tu le ${l.n} ? » ${l.o?'✅ Oui':'🚫 Non'}`;
   const tete=pc(`Cartes de 1 à ${e.N}, 2 par joueur, une seule au milieu. Demande des cartes aux autres : celle que personne n’a est au milieu. Une seule erreur permise ! Tour ${Math.min(e.k+1,36)} sur 36.`)+(mien?pc('Tes cartes : <b>'+mien.join(' et ')+'</b>'):'');
   const journal=`<div class="carte">${e.log.slice(-8).map(l=>`<p>${ligne(l)}</p>`).join('')||'<p>Aucune question pour l’instant.</p>'}</div>`;
   if(S.p==='res') return {a:h2(e.g?`🎯 ${nom(e.g)} a trouvé : c’était le ${e.mil} !`:`Personne n’a trouvé : c’était le ${e.mil}`),b:e.o.map(p=>rang(nom(p),e.m[p].join(' et '))).join(''),d:journal};
   if(!t) return {a:tete+pc(`${nom(e.o[e.t])} mène l’enquête…`),b:journal};
   const nums=[...Array(e.N).keys()].map(i=>i+1).map(x=>mien.includes(x)?`<button disabled style="opacity:.3">${x}</button>`:bt({n:x},oui.has(x)?`<s>${x}</s>`:x,e.sel===x?'sel':''));
   return {a:tete+h2('À toi ! Choisis un nombre, puis demande à quelqu’un… ou accuse'),b:grille(7,nums),d:e.sel?choix([...e.o.filter(p=>p!==moi).map(p=>bt({q:e.o.indexOf(p)},`❓ ${nom(p)}, as-tu le ${e.sel} ?`)),bt({acc:1},`🫵 Le ${e.sel} est au milieu !`,'pri')]):'',f:journal}; }},

/* 12. Le faux témoin */
 a9temoin:{ico:'👀',nom:'Le faux témoin',txt:'L’un de vous a vu une autre scène… sans le savoir',
  init(e){ e.o=actifs(); e.i=0; this.tour(e); },
  tour(e){ if(e.i>=3||actifs().length<2) return terminer(); const l=tirerNeuf('A9OBJ',OBJ.length,9); e.ft=auPif(e.o.filter(vit)); const sc=l.slice(0,6), a=hasard(6), b=(a+1+hasard(5))%6, sf=[...sc]; sf[a]=l[6]; sf[b]=l[7];
   e.sc=melange(sc); e.sf=melange(sf); const com=[0,1,2,3,4,5].filter(k=>k!==a&&k!==b); e.q=melange([sc[a],l[6],chance(.5)?sc[b]:l[7],chance(.5)?sc[auPif(com)]:l[8]]); e.rep={}; e.r={}; phase('voir',8000); },
  res(e){ e.acc=elu(e.r); e.pris=e.acc===e.ft; for(const p in e.r) if(e.r[p]===e.ft) gagner(p,40); if(!e.pris) gagner(e.ft,60); for(const p in e.rep) e.q.forEach((o,i)=>{ if(e.rep[p][i]===(e.sc.includes(o)?1:0)) gagner(p,5); }); phase('res',9000); },
  action(e,p,a){ if(!e.o.includes(p)) return;
   if(S.p==='q'&&e.r[p]===undefined&&ent(a.q,0,e.q.length-1)&&(a.v===0||a.v===1)){ const r=e.rep[p]||=Array(e.q.length).fill(-1); r[a.q]=a.v; if(r.every(x=>x>=0)) e.r[p]=1; if(tousL(e.o,e.r)){ e.r={}; phase('vote',35000); } }
   else if(S.p==='vote'&&e.r[p]===undefined&&ent(a.v,0,e.o.length-1)&&e.o[a.v]!==p){ e.r[p]=e.o[a.v]; if(tousL(e.o,e.r)) this.res(e); } },
  fin(e){ if(S.p==='voir') return phase('q',30000); if(S.p==='q'){ e.r={}; return phase('vote',35000); } if(S.p==='vote') return this.res(e); e.i++; this.tour(e); },
  tableau(e){ return e.q.map((o,i)=>rang(`${OBJ[o][0]} ?`,e.o.map(p=>`${nom(p)} ${e.rep[p]?.[i]===1?'👍':e.rep[p]?.[i]===0?'👎':'·'}`).join(' · '))).join(''); },
  vue(e){ const tete=`<p class="centre">Scène ${e.i+1} sur 3</p>`, dans=e.o.includes(moi), mien=e.rep[moi]||[];
   if(S.p==='voir') return {a:tete+h2('Mémorise bien la scène ! 👀'),b:`<div class="gros centre" style="line-height:1.6">${(moi===e.ft?e.sf:e.sc).map(o=>OBJ[o][0]).join(' ')}</div>`,d:pc('Attention : l’un de vous voit une scène un peu différente… et ne le sait pas.')};
   if(S.p==='q') return {a:tete+h2('Qu’as-tu vu ?'),b:dans&&e.r[moi]===undefined?e.q.map((o,i)=>`<p class="centre">Y avait-il ${OBJ[o][1]} ? ${OBJ[o][0]}</p>`+choix([bt({q:i,v:1},'👍 Oui',mien[i]===1?'sel':''),bt({q:i,v:0},'👎 Non',mien[i]===0?'sel':'')])).join(''):compte(e.o,e.r)};
   if(S.p==='vote') return {a:tete+h2('Les réponses de chacun'),b:this.tableau(e),d:dans&&e.r[moi]===undefined?h2('Qui a vu une autre scène ?')+choix(e.o.filter(p=>p!==moi).map(p=>bt({v:e.o.indexOf(p)},nom(p)))):compte(e.o,e.r)};
   return {a:tete+h2(e.pris?`🎯 Bien vu ! ${nom(e.ft)} était le faux témoin`:`🙈 Raté ! Le faux témoin était ${nom(e.ft)}`),b:`<p class="centre">La vraie scène :</p><div class="gros centre">${e.sc.map(o=>OBJ[o][0]).join(' ')}</div><p class="centre">Celle de ${nom(e.ft)} :</p><div class="gros centre">${e.sf.map(o=>OBJ[o][0]).join(' ')}</div>`,d:votes(e,e.r)}; }},

/* 13. Portrait mystère (duel) */
 a9portrait:{ico:'🦁',nom:'Portrait mystère',txt:'Duel : questions oui/non, un seul mensonge permis',
  init(e){ e.d=deuxJoueurs(); e.a={}; e.q=[]; e.men={}; e.t=hasard(2); e.n=0; e.g=null; e.cur=null; phase('choix',15000); },
  autre(e,k){ return e.d[1-k]; },
  action(e,p,a){ const k=e.d.indexOf(p); if(k<0) return;
   if(S.p==='choix'&&e.a[p]===undefined&&ent(a.c,0,15)){ e.a[p]=a.c; if(e.d.every(i=>e.a[i]!==undefined)) phase('q',30000); return; }
   if(S.p==='q'&&k===e.t){ if(ent(a.k,0,QPOR.length-1)&&!e.q.some(x=>x.p===p&&x.k===a.k)){ e.cur=a.k; phase('rep',15000); } else if(ent(a.g,0,15)) this.deviner(e,p,a.g); return; }
   if(S.p==='rep'&&k!==e.t&&(a.v===0||a.v===1)) this.repondre(e,a.v); },
  repondre(e,v){ const p=e.d[e.t], def=this.autre(e,e.t), vrai=repP(e.cur,e.a[def])?1:0; if(v!==vrai&&e.men[def]) v=vrai; if(v!==vrai) e.men[def]=1; e.q.push({p,k:e.cur,v,m:v!==vrai}); this.passe(e); },
  deviner(e,p,g){ const o=this.autre(e,e.t); if(g===e.a[o]){ e.g=p; gagner(p,150); gagner(o,40); return phase('res',8000); } e.q.push({p,g}); this.passe(e); },
  passe(e){ e.cur=null; if(++e.n>=24){ e.d.forEach(i=>gagner(i,60)); return phase('res',8000); } e.t=1-e.t; phase('q',30000); },
  fin(e){ if(S.p==='choix'){ for(const i of e.d) e.a[i]??=hasard(16); return phase('q',30000); }
   if(S.p==='q'){ const p=e.d[e.t], l=[...QPOR.keys()].filter(k=>!e.q.some(x=>x.p===p&&x.k===k)); if(!l.length) return this.passe(e); e.cur=auPif(l); return phase('rep',15000); }
   if(S.p==='rep') return this.repondre(e,repP(e.cur,e.a[this.autre(e,e.t)])?1:0); terminer(); },
  ecarts(e,p,a){ return e.q.filter(x=>x.p===p&&x.k!==undefined&&(repP(x.k,a)?1:0)!==x.v).length+(e.q.some(x=>x.p===p&&x.g===a)?9:0); },
  vue(e){ const k=e.d.indexOf(moi), adv=k>=0?this.autre(e,k):null, tete=pc(`🦁 ${nom(e.d[0])} contre ${nom(e.d[1])} · question ${Math.min(e.n+1,24)} sur 24`);
   const plateau=(cl)=>grille(4,ANI.map(([em,n],i)=>{ const x=k>=0?this.ecarts(e,moi,i):0, op=x===0?1:x===1?.55:.18; return cl?bt({g:i},`${em}<br><small>${n}</small>`):`<button disabled style="opacity:${op}">${em}<br><small>${n}</small></button>`; }),'max-width:480px');
   const hist=`<div class="carte">${e.q.filter(x=>x.p===moi).map(x=>x.g!==undefined?`<p>Tu as tenté ${ANI[x.g][0]} : raté</p>`:`<p>${QPOR[x.k][0]} → <b>${x.v?'Oui':'Non'}</b></p>`).join('')||'<p>Pas encore de réponse.</p>'}</div>`;
   if(S.p==='choix') return {a:tete+h2(k<0?'Les duellistes choisissent leur animal…':e.a[moi]===undefined?'Choisis ton animal secret':'Animal choisi : '+ANI[e.a[moi]][0]),b:k>=0&&e.a[moi]===undefined?grille(4,ANI.map(([em,n],i)=>bt({c:i},`${em}<br><small>${n}</small>`)),'max-width:480px'):''};
   if(S.p==='res') return {a:h2(e.g?`🏆 ${nom(e.g)} a trouvé !`:'Match nul, personne n’a trouvé !'),b:e.d.map(i=>rang(nom(i),`${ANI[e.a[i]][0]} ${ANI[e.a[i]][1]}${e.men[i]?' · a menti une fois 😈':' · toujours honnête 😇'}`)).join('')};
   if(k<0) return {a:tete,b:pc(S.p==='rep'?`${nom(e.d[1-e.t])} répond à : ${QPOR[e.cur][0]}`:`${nom(e.d[e.t])} réfléchit…`)};
   const r={a:tete+pc(`Ton animal : ${ANI[e.a[moi]][0]} ${ANI[e.a[moi]][1]} · ton mensonge : ${e.men[moi]?'déjà utilisé':'encore dispo 😈'}`)};
   if(S.p==='rep'){ if(k===e.t) return {...r,b:h2(`${QPOR[e.cur][0]}`)+pc(`${nom(adv)} répond…`),d:plateau(false),f:hist}; const v=repP(e.cur,e.a[moi])?1:0;
    return {...r,b:h2(`${nom(adv)} demande : ${QPOR[e.cur][0]}`)+pc(`Pour ton animal, la vraie réponse est <b>${v?'OUI':'NON'}</b>.`),d:choix([bt({v},`😇 Dire ${v?'Oui':'Non'}`,'bon'),bt(e.men[moi]?null:{v:1-v},`😈 Mentir : dire ${v?'Non':'Oui'}`,'faux')])}; }
   if(k!==e.t) return {...r,b:h2(`${nom(adv)} cherche ton animal…`),d:plateau(false),f:hist};
   return {...r,b:h2('À toi ! Pose une question, ou touche un animal pour deviner'),c:choix([...QPOR.keys()].filter(q=>!e.q.some(x=>x.p===moi&&x.k===q)).map(q=>bt({k:q},QPOR[q][0]))),d:plateau(true),f:hist}; }},

/* 14. Le plus petit tout seul */
 a9unique:{ico:'1️⃣',nom:'Le plus petit tout seul',txt:'Le plus petit nombre que personne d’autre n’a pris gagne',
  init(e){ e.i=0; this.tour(e); }, tour(e){ if(e.i>=6||actifs().length<2) return terminer(); e.M=actifs().length+3; e.r={}; e.w=null; phase('choix',12000); },
  res(e){ const c={}; for(const p in e.r) c[e.r[p]]=(c[e.r[p]]||0)+1; const u=Object.keys(c).map(Number).filter(x=>c[x]===1).sort((a,b)=>a-b); e.w=u.length?Object.keys(e.r).find(p=>e.r[p]===u[0]):null; if(e.w) gagner(e.w,40+10*e.r[e.w]); phase('res',5000); },
  action(e,p,a){ if(S.p==='choix'&&e.r[p]===undefined&&ent(a.c,1,e.M)){ e.r[p]=a.c; if(tous(e.r)) this.res(e); } },
  fin(e){ if(S.p==='choix') return this.res(e); e.i++; this.tour(e); },
  vue(e){ const tete=`<p class="centre">Manche ${e.i+1} sur 6 · nombres de 1 à ${e.M}</p>`;
   if(S.p==='res') return {a:tete+h2(e.w?`🏆 ${nom(e.w)} gagne avec le ${e.r[e.w]} (+${40+10*e.r[e.w]})`:'Aucun nombre tout seul… personne ne gagne !'),b:S.ordre.filter(p=>e.r[p]!==undefined).sort((a,b)=>e.r[a]-e.r[b]).map(p=>rang(nom(p),e.r[p])).join('')};
   return {a:tete+h2('Choisis un nombre en secret')+pc('Le plus petit nombre choisi par <b>une seule</b> personne gagne. Plus il est grand, plus il rapporte !'),b:e.r[moi]===undefined?grille(Math.min(5,e.M),Array.from({length:e.M},(_,k)=>bt({c:k+1},k+1))):h2('Choisi : '+e.r[moi])+attente(e)}; }},

/* 15. Le saboteur du quiz */
 a9saboteur:{ico:'🕵️',nom:'Le saboteur du quiz',txt:'Répondez en équipe… mais l’un de vous connaît les réponses',
  init(e){ e.o=actifs(); e.sab=auPif(e.o); e.q=tirerNeuf('QUIZ',QUIZ.length,6); e.i=0; e.ok=0; e.h=[]; e.hq=[]; e.r={}; phase('role',7000); },
  tour(e){ e.r={}; e.c=melange([1,2,3,4]); phase('q',25000); },
  resQ(e){ const c={}; for(const p in e.r) c[e.r[p]]=(c[e.r[p]]||0)+1; const mx=Math.max(0,...Object.values(c)), t=Object.keys(c).filter(k=>c[k]===mx).map(Number); e.eq=t.length?auPif(t):auPif(e.c); const b=e.eq===1; if(b){ e.ok++; for(const p of e.o) if(p!==e.sab) gagner(p,25); } else gagner(e.sab,30); e.h.push(b?1:0); e.rq={...e.r}; e.hq.push({...e.r}); phase('rq',6000); },
  verdict(e){ e.acc=elu(e.r); e.pris=e.acc===e.sab; for(const p in e.r) if(e.r[p]===e.sab) gagner(p,40); if(!e.pris) gagner(e.sab,70); phase('fin',8000); },
  action(e,p,a){ if(!e.o.includes(p)||e.r[p]!==undefined) return;
   if(S.p==='q'&&e.c.includes(a.c)){ e.r[p]=a.c; if(tousL(e.o,e.r)) this.resQ(e); }
   else if(S.p==='vote'&&ent(a.v,0,e.o.length-1)&&e.o[a.v]!==p){ e.r[p]=e.o[a.v]; if(tousL(e.o,e.r)) this.verdict(e); } },
  fin(e){ if(S.p==='role') return this.tour(e); if(S.p==='q') return this.resQ(e); if(S.p==='rq'){ if(++e.i<6) return this.tour(e); e.r={}; return phase('vote',35000); } if(S.p==='vote') return this.verdict(e); terminer(); },
  bilanJ(e){ return e.o.map(p=>{ const l=e.hq.filter(r=>r[p]!==undefined); return rang(nom(p),`${l.filter(r=>r[p]===1).length} bonne(s) réponse(s) sur ${l.length}`); }).join(''); },
  vue(e){ const sab=e.sab===moi, dans=e.o.includes(moi), score=`<p class="centre">Score de l’équipe : ${e.h.map(x=>x?'✅':'❌').join(' ')} ${'⬜ '.repeat(Math.max(0,6-e.h.length))}</p>`;
   if(S.p==='role') return {a:h2('Ton rôle secret'),b:boite(sab?'<h2>🕵️ Tu es le saboteur !</h2><p>Tu verras la bonne réponse. Fais perdre l’équipe sans te faire griller.</p>':'<h2>🙂 Tu es dans l’équipe</h2><p>La réponse de la majorité compte. Un saboteur connaît les réponses : trouvez-le !</p>')};
   const Q=QUIZ[e.q[e.i]]||QUIZ[0];
   if(S.p==='q') return {a:score+pc(`Question ${e.i+1} sur 6`)+h2(esc(Q[0])),b:choix(e.c.map(c=>bt(dans&&e.r[moi]===undefined?{c}:null,esc(Q[c])+(sab&&c===1?' ✅':''),e.r[moi]===c?'sel':''))),d:(sab?pc('🕵️ Tu connais la réponse… à toi de jouer fin.'):'')+compte(e.o,e.r)};
   if(S.p==='rq') return {a:score+h2(esc(Q[0])),b:choix(e.c.map(c=>`<button disabled style="opacity:1" class="${c===1?'bon':c===e.eq?'faux':''}">${esc(Q[c])}<br><small>${e.o.filter(p=>e.rq[p]===c).map(nom).join(', ')}</small></button>`)),d:h2(e.eq===1?'✅ L’équipe a bon !':'❌ Raté pour l’équipe…')};
   if(S.p==='vote') return {a:score+h2('Qui est le saboteur ?'),b:pc('Qui répond souvent faux… ou un peu trop juste ?')+this.bilanJ(e),d:dans&&e.r[moi]===undefined?choix(e.o.filter(p=>p!==moi).map(p=>bt({v:e.o.indexOf(p)},nom(p)))):compte(e.o,e.r)};
   return {a:score+h2(e.pris?`🎯 Démasqué : ${nom(e.sab)} sabotait !`:`🕵️ ${nom(e.sab)} était le saboteur… et s’en sort !`),d:votes(e,e.r)}; }},

/* 16. Le code en morceaux (coopération) */
 a9code:{ico:'🔐',nom:'Le code en morceaux',txt:'Coopération : chacun a une partie des indices du code',
  init(e){ e.o=actifs(); e.i=0; this.tour(e); },
  tour(e){ if(e.i>=2||actifs().length<2) return terminer(); const x=[1+hasard(6),1+hasard(6),1+hasard(6)]; e.x=x; e.cl={}; for(const p of e.o) e.cl[p]=[];
   const vus=new Set(), ajoute=p=>{ for(let k=0;k<30;k++){ const c=indiceVrai(x), s=JSON.stringify(c); if(!vus.has(s)){ vus.add(s); e.cl[p].push(c); return; } } };
   for(const p of e.o){ ajoute(p); ajoute(p); } let z=0; while(candidats(Object.values(e.cl).flat()).length>1&&z<80){ const p=e.o[z%e.o.length]; if(e.cl[p].length<7) ajoute(p); z++; }
   e.r={}; e.ess={}; phase('cherche',120000); },
  action(e,p,a){ if(S.p!=='cherche'||!e.cl[p]||e.r[p]!==undefined||(e.ess[p]||0)>=4) return; const d=String(a.x??'').replace(/\D/g,''); if(d.length!==3||/[^1-6]/.test(d)) return;
   const g=[...d].map(Number); e.ess[p]=(e.ess[p]||0)+1; if(Object.values(e.cl).flat().every(c=>testI(c,g))){ e.r[p]=Math.round(60+60*Math.max(0,S.fin-Date.now())/120000); gagner(p,e.r[p]); } else if(e.ess[p]>=4) e.r[p]=0;
   if(tousL(e.o,e.r)) this.res(e); },
  res(e){ e.tous=e.o.every(p=>e.r[p]>0); if(e.tous) for(const p of e.o) gagner(p,30); phase('res',9000); },
  fin(e){ if(S.p==='cherche') return this.res(e); e.i++; this.tour(e); },
  vue(e){ const tete=`<p class="centre">Code ${e.i+1} sur 2 · 3 chiffres, chacun de 1 à 6</p>`, mes=e.cl[moi], st=e.o.map(p=>rang(nom(p),e.r[p]>0?'✅ trouvé':e.r[p]===0?'❌ plus d’essai':`${4-(e.ess[p]||0)} essai(s)`)).join('');
   if(S.p==='res') return {a:tete+h2(`Le code était ${e.x.join(' ')}${e.tous?' · 🤝 Tout le monde a trouvé : +30 chacun !':''}`),b:e.o.map(p=>rang(nom(p),e.cl[p].map(texteI).join('<br>'))).join('')};
   if(!mes) return {a:tete,b:st};
   return {a:tete+pc('Personne n’a les mêmes indices : dites les vôtres à voix haute ou dans le chat 💬'),b:boite(`<p>🔎 Tes indices :</p>${mes.map(c=>`<p><b>${texteI(c)}</b></p>`).join('')}`),c:e.r[moi]===undefined?saisie('Le code, ex. 425',3,'numeric')+pc(`${4-(e.ess[moi]||0)} essai(s) restant(s)`):h2(e.r[moi]?`🔓 Trouvé ! +${e.r[moi]}`:'🔒 Plus d’essai…'),d:st}; }},

/* 17. Contrebande */
 a9contrebande:{ico:'🧳',nom:'Contrebande',txt:'Passe la douane avec ta valise… pleine ou pas',
  init(e){ e.o=melange(actifs()).slice(0,6); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.o.length&&!vit(e.o[e.i])) e.i++; if(e.i>=e.o.length||actifs().length<2) return terminer(); e.dou=e.o[e.i]; e.r={}; e.f=[]; e.v=[]; phase('sac',15000); },
  fouille(e){ e.v=actifs().filter(p=>p!==e.dou); for(const p of e.v) e.r[p]??=0; e.k=Math.max(1,Math.floor(e.v.length/2)); phase('fouille',25000); },
  res(e){ for(const p of e.v){ const ou=e.f.includes(p); if(ou){ if(e.r[p]) gagner(e.dou,40); else gagner(p,20); } else gagner(p,e.r[p]?50:10); } phase('res',7000); },
  action(e,p,a){ if(S.p==='sac'&&p!==e.dou&&e.r[p]===undefined&&(a.c===0||a.c===1)){ e.r[p]=a.c; if(actifs().every(i=>i===e.dou||e.r[i]!==undefined)) this.fouille(e); }
   else if(S.p==='fouille'&&p===e.dou){ if(ent(a.m,0,e.v.length-1)){ const q=e.v[a.m]; e.f=e.f.includes(q)?e.f.filter(x=>x!==q):e.f.length<e.k?[...e.f,q]:e.f; } else if(a.ok) this.res(e); } },
  fin(e){ if(S.p==='sac') return this.fouille(e); if(S.p==='fouille') return this.res(e); e.i++; this.tour(e); },
  vue(e){ const d=e.dou===moi, tete=`<p class="centre">Passage ${e.i+1} sur ${e.o.length} · douanier : ${nom(e.dou)} 👮</p>`, regle=pc('<small>Valise honnête : +10 (+20 si fouillée). Contrebande : +50 si elle passe, 0 si fouillée (+40 au douanier).</small>');
   if(S.p==='sac') return {a:tete,b:d?h2('Les voyageurs préparent leur valise… observe-les 🧐'):e.r[moi]!==undefined?h2(e.r[moi]?'💰 Valise pleine de contrebande !':'🧦 Valise honnête')+pc('Prends l’air innocent…'):h2('Que mets-tu dans ta valise ?')+choix([bt({c:0},'🧦 Des chaussettes (honnête)','bon'),bt({c:1},'💰 De la contrebande','faux')]),d:regle};
   if(S.p==='fouille') return {a:tete,b:d?h2(`Choisis jusqu’à ${e.k} valise(s) à fouiller`)+choix(e.v.map((p,i)=>bt({m:i},'🧳 '+nom(p),e.f.includes(p)?'sel':'')))+`<button class="pri large" data-a='{"ok":1}'>🔦 Ouvrir ${e.f.length} valise(s)</button>`:h2(`${nom(e.dou)} hésite… ${e.f.includes(moi)?'il regarde ta valise 😰':'souris !'}`)+pc('Tout le monde jure : « Rien à déclarer ! »'),d:regle};
   return {a:tete,b:e.v.map(p=>rang(`${e.f.includes(p)?'🔦':'🚶'} ${nom(p)}`,`${e.r[p]?'💰 contrebande':'🧦 honnête'}${e.f.includes(p)?' · fouillée':' · passée'}`)).join('')}; }},

/* 18. La pièce truquée (chacun sur son écran) */
 a9balance:course1({ico:'⚖️',nom:'La pièce truquée',txt:'Une fausse pièce : démasque-la en 3 pesées',aide:'Mets des pièces sur les plateaux, pèse, puis désigne la fausse !',duree:60000,min:0,max:100,dire:s=>s?'✅ '+s+' points':'❌ Raté',
  vue:(e,L)=>{ const C=BAL[e.i]||BAL[0]; L.f??=hasard(C.n); L.pos??=Array(C.n).fill(0); L.pe??=[]; L.mode??=0;
   const pi=L.pos.map((p,k)=>`<button data-l="${k}" class="${L.mode?'faux':p?'sel':''}">🪙<br><small>${k+1}${p===1?' ⬅️':p===2?' ➡️':''}</small></button>`);
   return {b:pc(`${C.n} pièces, une fausse ${C.l?'plus <b>lourde</b>':'plus <b>légère</b>'}. Touche une pièce : table → plateau gauche ⬅️ → plateau droit ➡️.`)+grille(C.n>9?6:C.n>8?5:4,pi,'max-width:480px')+choix([`<button data-l="pese" class="pri" ${L.pe.length>=3||L.mode?'disabled':''}>⚖️ Peser (${3-L.pe.length} restante(s))</button>`,`<button data-l="mode" class="${L.mode?'sel':''}">${L.mode?'↩️ Retour':'🎯 Désigner la fausse'}</button>`]),
    d:L.mode?h2('Touche la fausse pièce !'):`<div class="carte">${L.pe.map(x=>`<p>${x}</p>`).join('')||'<p>Pas encore de pesée.</p>'}</div>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||!L.pos) return; const C=BAL[e.i]||BAL[0];
   if(v==='mode') L.mode=1-L.mode;
   else if(v==='pese'){ if(L.pe.length>=3||L.mode) return; const g=[], d=[]; L.pos.forEach((p,k)=>{ if(p===1) g.push(k); if(p===2) d.push(k); }); if(!g.length&&!d.length) return; const w=k=>k===L.f?(C.l?11:9):10, sg=g.reduce((s,k)=>s+w(k),0), sd=d.reduce((s,k)=>s+w(k),0);
    L.pe.push(`${g.map(k=>k+1).join(' ')||'∅'} ⚖️ ${d.map(k=>k+1).join(' ')||'∅'} → <b>${sg>sd?'à gauche plus lourd':sg<sd?'à droite plus lourd':'équilibre'}</b>`); }
   else { const k=+v; if(!ent(k,0,C.n-1)) return; if(L.mode){ L.fini=1; L.s=k===L.f?Math.max(10,Math.round(100-(performance.now()-L.t0)/1000)):0; agir({s:L.s}); } else L.pos[k]=(L.pos[k]+1)%3; } }}),

/* 19. Délit d'initié */
 a9bourse:{ico:'📈',nom:'Délit d’initié',txt:'Un initié connaît la tendance : suis-le… ou démasque-le',
  init(e){ e.o=melange(actifs()); e.i=0; e.cours=100; e.hist=[100]; this.tour(e); },
  tour(e){ if(e.i>=5||actifs().length<2) return terminer(); e.ini=auPif(e.o.filter(vit)); e.dir=hasard(2); e.ch={}; e.ord=melange(e.o.filter(vit)); e.t=0; e.r={}; this.prochain(e); },
  prochain(e){ while(e.t<e.ord.length&&!vit(e.ord[e.t])){ e.ch[e.ord[e.t]]=2; e.t++; } if(e.t>=e.ord.length) return phase('vote',25000); phase('ordre',12000); },
  res(e){ e.acc=elu(e.r); const pris=e.acc===e.ini; for(const p in e.ch) gagner(p,e.ch[p]===2?5:e.ch[p]===e.dir?30:0); for(const p in e.r) if(e.r[p]===e.ini) gagner(p,20); if(!pris) gagner(e.ini,40); e.pris=pris; e.var=(e.dir?1:-1)*(5+hasard(20)); e.cours=Math.max(5,e.cours+e.var); e.hist.push(e.cours); phase('res',7000); },
  action(e,p,a){ if(S.p==='ordre'&&p===e.ord[e.t]&&ent(a.c,0,2)){ e.ch[p]=a.c; e.t++; this.prochain(e); }
   else if(S.p==='vote'&&e.o.includes(p)&&e.r[p]===undefined&&ent(a.v,0,e.o.length-1)&&e.o[a.v]!==p){ e.r[p]=e.o[a.v]; if(tousL(e.o,e.r)) this.res(e); } },
  fin(e){ if(S.p==='ordre'){ e.ch[e.ord[e.t]]=2; e.t++; return this.prochain(e); } if(S.p==='vote') return this.res(e); e.i++; this.tour(e); },
  vue(e){ const C=['📉 Vend','📈 Achète','😴 Passe'], tete=`<p class="centre">Séance ${e.i+1} sur 5 · action Patati-Patata : <b>${e.cours} €</b> ${e.hist.length>1?(e.hist.at(-1)>=e.hist.at(-2)?'📈':'📉'):''}</p>`;
   const ini=e.ini===moi, role=!e.o.includes(moi)?'':boite(ini?`<h2>🤫 Tu es l’initié : le cours va ${e.dir?'MONTER 📈':'BAISSER 📉'}</h2><p>Gagne, mais sans te faire repérer…</p>`:'<p>Tu ne sais rien… mais quelqu’un ici sait. Observe qui ose !</p>');
   const regle=pc('<small>Bon pari : +30 · passer : +5 · démasquer l’initié : +20 · initié pas démasqué : +40</small>'), log=e.ord.map(p=>rang(nom(p),e.ch[p]===undefined?(S.p==='ordre'&&e.ord[e.t]===p?'réfléchit…':'…'):C[e.ch[p]])).join('');
   if(S.p==='ordre'){ const t=e.ord[e.t]===moi; return {a:tete+role,b:log+regle,d:t?h2('À toi : tu achètes (ça monte) ou tu vends (ça baisse) ?')+choix([bt({c:1},'📈 Acheter','bon'),bt({c:0},'📉 Vendre','faux'),bt({c:2},'😴 Passer (+5)')]):''}; }
   if(S.p==='vote') return {a:tete+role,b:log,d:e.o.includes(moi)&&e.r[moi]===undefined?h2('Qui était l’initié ?')+choix(e.o.filter(p=>p!==moi).map(p=>bt({v:e.o.indexOf(p)},nom(p)))):compte(e.o,e.r)};
   return {a:tete,b:h2(`Le cours ${e.dir?'monte':'baisse'} de ${Math.abs(e.var)} € ! L’initié était ${nom(e.ini)} ${e.pris?'(démasqué 🎯)':'(pas vu 😎)'}`),d:log+votes(e,e.r)}; }},

/* 20. Qui a écrit ça ? */
 a9auteur:{ico:'✍️',nom:'Qui a écrit ça ?',txt:'Réponses anonymes : devine qui se cache derrière',
  init(e){ e.q=tirerNeuf('A9AUT',QAUT.length,2); e.i=0; this.tour(e); },
  tour(e){ if(e.i>=2||actifs().length<2) return terminer(); e.w={}; phase('ecrit',50000); },
  devine(e){ e.l=melange(Object.keys(e.w).filter(p=>S.j[p])); if(e.l.length<2){ e.i++; return this.tour(e); } e.j=0; this.une(e); },
  une(e){ if(e.j>=e.l.length){ e.i++; return this.tour(e); } e.r={}; phase('devine',20000); },
  resA(e){ const au=e.l[e.j]; for(const p in e.r){ if(e.r[p]===au) gagner(p,30); else gagner(au,15); } phase('ra',4500); },
  action(e,p,a){ if(S.p==='ecrit'&&e.w[p]===undefined){ const x=net(a.x,80); if(!x) return; e.w[p]=x; if(tous(e.w)) this.devine(e); }
   else if(S.p==='devine'&&p!==e.l[e.j]&&e.r[p]===undefined&&ent(a.v,0,e.l.length-1)&&e.l[a.v]!==p){ e.r[p]=e.l[a.v]; if(actifs().every(i=>i===e.l[e.j]||e.r[i]!==undefined)) this.resA(e); } },
  fin(e){ if(S.p==='ecrit') return this.devine(e); if(S.p==='devine') return this.resA(e); e.j++; this.une(e); },
  vue(e){ const Q=QAUT[e.q[e.i]]||QAUT[0], tete=`<p class="centre">Question ${e.i+1} sur 2</p>`+h2(esc(Q));
   if(S.p==='ecrit') return {a:tete,b:e.w[moi]===undefined?saisie('Ta réponse (anonyme)…',80)+pc('Écris comme toi… ou imite quelqu’un d’autre 😏'):pc('Réponse envoyée ✅')+pc(`${Object.keys(e.w).length} sur ${actifs().length} ont écrit…`)};
   const au=e.l[e.j], rep=boite(`<p>Réponse ${e.j+1} sur ${e.l.length}</p><h2>« ${esc(e.w[au])} »</h2>`);
   if(S.p==='devine') return {a:tete,b:rep,d:au===moi?h2('C’est la tienne ! Garde ton sérieux 😶'):e.r[moi]===undefined?h2('Qui a écrit ça ?')+choix(e.l.filter(p=>p!==moi).map(p=>bt({v:e.l.indexOf(p)},nom(p)))):pc('Vote enregistré…')};
   return {a:tete,b:rep+h2(`C’était ${nom(au)} !`),d:Object.keys(e.r).filter(p=>S.j[p]).map(p=>rang(nom(p),`${nom(e.r[p])} ${e.r[p]===au?'✅':'❌'}`)).join('')}; }}
});

/* ---------- Le robot ---------- */
const susp=e=>{ const s={}; for(const h of e.hist) if(h.s) for(const p of h.eq) s[p]=(s[p]||0)+1; return s; };
Object.assign(CERVEAU,{
 a9des(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||t<1500) return; const J=JEUX.a9des, d=e.d[moi]||[], tot=J.total(e), att=f=>d.filter(x=>x===f).length+(tot-d.length)/6, b=e.b;
  if(b&&b.q>att(b.f)+.8&&chance(.85)) return {m:1};
  let m=null; for(let f=1;f<=6;f++){ const q=b?(f>b.f?b.q:b.q+1):1; if(!J.ok(e,q,f)) continue; const s=att(f)-q+Math.random()*.7; if(!m||s>m.s) m={q,f,s}; }
  if(!m||b&&m.s<-1.2) return b?{m:1}:undefined; return {q:m.q,f:m.f}; },
 a9traitre(e,c,t){ const tr=e.tr.includes(moi);
  if(S.p==='choix'&&e.o[e.ch]===moi){ if(e.eq.length>=e.k||t>20000) return {ok:1}; const s=susp(e), l=e.o.filter(p=>vit(p)&&!e.eq.includes(p)).sort((a,b)=>(a===moi?-9:(tr?Math.random():s[a]||0)+Math.random()*.5)-(b===moi?-9:(tr?Math.random():s[b]||0)+Math.random()*.5)); return l.length?{m:e.o.indexOf(l[0])}:{ok:1}; }
  if(S.p==='jeu'&&e.eq.includes(moi)&&libreR(e)) return {c:tr&&chance(e.mi===0?.35:.7)?1:0};
  if(S.p==='vote'&&libreR(e)&&t>5000){ const s=susp(e), l=melange(e.o.filter(p=>p!==moi&&!(tr&&e.tr.includes(p)))).sort((a,b)=>(s[b]||0)-(s[a]||0)); if(l.length) return {v:e.o.indexOf(tr?auPif(l):l[0])}; } },
 a9encheres(e,c,t){ const i=e.ind[moi]; if(S.p!=='mise'||!i||!libreR(e)||t<2500) return; const m=Math.min(e.or[moi],100,Math.round((i.lo+20)*(.45+Math.random()*.4)/10)*10); return {c:Math.max(0,m)}; },
 a9fauxindice(e,c,t){ if(S.p==='prep'&&e.L===moi) return {c:hasard(3)};
  if(S.p!=='enquete'||e.L===moi||!e.cl[moi]||e.r[moi]||t<4000) return;
  if(!c.pl){ const ps=[]; for(const s of e.o) if(s!==moi&&e.cl[s]) for(let n=1;n<=20;n++) if(e.o.every(p=>p===s||!e.cl[p]||e.cl[p].every(x=>vraiP(x,n)))&&!e.cl[s].every(x=>vraiP(x,n))) ps.push([s,n]); const pr=ps.length&&chance(.85)?auPif(ps):[auPif(e.o.filter(p=>p!==moi)),1+hasard(20)]; c.pl=[{n:pr[1]},{s:e.o.indexOf(pr[0])}]; }
  return c.pl.shift(); },
 a9gardien(e,c,t){ if(S.p==='montre'&&e.g===moi&&t>1500) return {c:chance(.45)?e.T:auPif([0,1,2,3,4].filter(k=>k!==e.T))};
  if(S.p==='choix'&&e.g!==moi&&libreR(e)&&t>2500) return {c:chance(.45)?e.m:auPif([0,1,2,3,4].filter(k=>k!==e.m))}; },
 a9coupable(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=7000+hasard(16000); if(t>c.a) return {c:chance(.7)?e.c.b:hasard(e.c.c.length)}; },
 a9enquete(e,c,t){ const k=e.k[moi]; if(S.p!=='indice'||!k||e.ok[moi]!==undefined||e.r[moi]||t<2000) return; if(c.pl?.length) return c.pl.shift();
  const vu=k.slice(0,e.i+1), s=[0,1,2,3,4].filter(i=>!vu.includes('s'+i)), l=[0,1,2,3,4].filter(i=>!vu.includes('l'+i)), n=s.length*l.length;
  if(n===1||n<=4&&chance(.3)||n<=2&&chance(.6)){ c.pl=[{s:auPif(s)},{l:auPif(l)},{acc:1}]; return c.pl.shift(); } return {w:1}; },
 a9poker(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||t<1800) return; const s=main3([...e.h[moi],e.pub]), need=e.haut-e.mi[moi], peut=e.rel<3&&e.j[moi]>need;
  if(s>=3000) return peut?{r:20}:{c:1}; if(s>=2000) return peut&&chance(.5)?{r:10}:{c:1}; if(need===0) return peut&&chance(.15)?{r:10}:{c:1}; return s-1000>=15||chance(.3)?{c:1}:{f:1}; },
 a9alibi(e,c,t){ if(!e.o.includes(moi)||t<2500) return; if(S.p==='dit'&&e.dit[moi]===undefined) return {c:moi!==e.v&&chance(.95)?e.ou[moi]:hasard(e.li.length)};
  if(S.p==='vote'&&libreR(e)&&t>6000){ const autres=e.o.filter(p=>p!==moi); let l=moi===e.v?autres:autres.filter(p=>e.dit[p]===e.ou[moi]&&e.ou[p]!==e.ou[moi]); if(!l.length&&moi!==e.v) l=autres.filter(p=>e.ou[p]!==e.ou[moi]); if(!l.length) l=autres; return {v:e.o.indexOf(auPif(l))}; } },
 a9poings(e,c,t){ if(S.p==='cache'&&e.o.includes(moi)&&libreR(e)) return {c:hasard(4)}; if(S.p==='dit'&&e.o[e.t]===moi&&t>2000) return {n:JEUX.a9poings.estime(e,moi)}; },
 a9milieu(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||t<1800) return; if(c.pl?.length) return c.pl.shift();
  const mien=e.m[moi], autres=e.o.filter(p=>p!==moi), oui=new Set(e.log.filter(l=>l.o).map(l=>l.n)), faux=new Set(e.log.filter(l=>l.acc&&!l.ok).map(l=>l.acc)), non=(q,n)=>e.log.some(l=>l.q===q&&l.n===n&&!l.o);
  const pos=[...Array(e.N).keys()].map(i=>i+1).filter(n=>!mien.includes(n)&&!oui.has(n)&&!faux.has(n)), sur=pos.find(n=>autres.every(q=>non(q,n)));
  const cible=sur??(pos.length===1?pos[0]:null); if(cible) { c.pl=[{n:cible},{acc:1}]; return c.pl.shift(); }
  const n=auPif(pos.length?pos:[...Array(e.N).keys()].map(i=>i+1).filter(x=>!mien.includes(x))), q=auPif(autres.filter(q=>!non(q,n)&&e.log.filter(l=>l.q===q&&l.o).length<2))??auPif(autres); c.pl=[{n},{q:e.o.indexOf(q)}]; return c.pl.shift(); },
 a9temoin(e,c,t){ if(!e.o.includes(moi)||t<2500) return; if(S.p==='q'&&libreR(e)){ const sc=moi===e.ft?e.sf:e.sc, r=e.rep[moi]||[], i=e.q.findIndex((_,k)=>r[k]===undefined||r[k]<0); if(i<0) return; const v=sc.includes(e.q[i])?1:0; return {q:i,v:chance(.85)?v:1-v}; }
  if(S.p==='vote'&&libreR(e)&&t>5000){ const ec=p=>e.q.reduce((s,o,i)=>{ const l=e.o.map(q=>e.rep[q]?.[i]).filter(x=>x>=0), m=l.filter(x=>x===1).length*2>=l.length?1:0; return s+(e.rep[p]?.[i]===m?0:1); },0), l=e.o.filter(p=>p!==moi).sort((a,b)=>ec(b)-ec(a)+Math.random()-.5); return {v:e.o.indexOf(l[0])}; } },
 a9portrait(e,c,t){ const k=e.d.indexOf(moi); if(k<0||t<1800) return; if(S.p==='choix'&&e.a[moi]===undefined) return {c:hasard(16)};
  if(S.p==='rep'&&k!==e.t){ const v=repP(e.cur,e.a[moi])?1:0; return {v:!e.men[moi]&&chance(.18)?1-v:v}; }
  if(S.p!=='q'||k!==e.t) return; const J=JEUX.a9portrait; let l=[...ANI.keys()].filter(a=>J.ecarts(e,moi,a)===0); if(!l.length) l=[...ANI.keys()].filter(a=>J.ecarts(e,moi,a)<=1); if(!l.length) l=[...ANI.keys()].filter(a=>J.ecarts(e,moi,a)<9);
  if(l.length===1||l.length<=2&&chance(.5)) return {g:auPif(l)}; const qs=[...QPOR.keys()].filter(q=>!e.q.some(x=>x.p===moi&&x.k===q)); if(!qs.length) return {g:auPif(l)};
  const sc=q=>Math.abs(l.filter(a=>repP(q,a)).length-l.length/2)+Math.random()*.8; return {k:qs.sort((a,b)=>sc(a)-sc(b))[0]}; },
 a9unique(e){ if(S.p==='choix'&&libreR(e)){ const w=Array.from({length:e.M},(_,k)=>k<1?3:k<4?4:Math.max(1,5-k)), s=w.reduce((a,b)=>a+b,0); let x=Math.random()*s; for(let k=0;k<w.length;k++){ x-=w[k]; if(x<0) return {c:k+1}; } return {c:1}; } },
 a9saboteur(e,c,t){ if(!e.o.includes(moi)||!libreR(e)||t<3000) return; const sab=e.sab===moi;
  if(S.p==='q') return {c:sab?(chance(.3)?1:auPif(e.c.filter(x=>x!==1))):(chance(.6)?1:auPif(e.c))};
  if(S.p==='vote'&&t>5000){ const l=e.o.filter(p=>p!==moi), faux=p=>e.hq.filter(r=>r[p]!==undefined&&r[p]!==1).length+Math.random()*1.5; return {v:e.o.indexOf(sab?auPif(l):l.sort((a,b)=>faux(b)-faux(a))[0])}; } },
 a9code(e,c,t){ if(S.p!=='cherche'||!e.cl[moi]||e.r[moi]!==undefined) return; c.a??=15000+hasard(40000); if(t<c.a) return; c.a=t+8000+hasard(8000);
  const l=chance(.7)?candidats(Object.values(e.cl).flat()):candidats(e.cl[moi]); return {x:(auPif(l)||[1,2,3]).join('')}; },
 a9contrebande(e,c,t){ if(t<2000) return; if(S.p==='sac'&&e.dou!==moi&&libreR(e)) return {c:chance(.45)?1:0};
  if(S.p==='fouille'&&e.dou===moi){ c.n??=1+hasard(e.k); if(e.f.length<c.n&&t<15000){ const l=e.v.filter(p=>!e.f.includes(p)); if(l.length) return {m:e.v.indexOf(auPif(l))}; } return {ok:1}; } },
 a9balance(e,c,t){ if(S.p!=='go'||!libreR(e)) return; c.a??=15000+hasard(35000); if(t>c.a) return {s:chance(.75)?Math.max(10,Math.round(100-c.a/1000)):0}; },
 a9bourse(e,c,t){ if(t<2000) return; if(S.p==='ordre'&&e.ord[e.t]===moi){ if(e.ini===moi) return {c:chance(.8)?e.dir:1-e.dir}; const l=Object.values(e.ch).filter(x=>x<2); if(l.length&&chance(.6)) return {c:l.filter(x=>x===1).length*2>=l.length?1:0}; return {c:chance(.2)?2:hasard(2)}; }
  if(S.p==='vote'&&e.o.includes(moi)&&libreR(e)&&t>4000){ const l=e.ord.filter(p=>p!==moi&&e.ch[p]<2); return {v:e.o.indexOf(l.length&&chance(.6)?l[0]:auPif(e.o.filter(p=>p!==moi)))}; } },
 a9auteur(e,c,t){ if(S.p==='ecrit'&&e.w[moi]===undefined&&t>(c.a??=5000+hasard(15000))) return {x:auPif(RAUT)};
  if(S.p==='devine'&&e.l[e.j]!==moi&&libreR(e)&&t>4000){ const l=e.l.filter(p=>p!==moi); if(l.length) return {v:e.l.indexOf(auPif(l))}; } }
});
})();
