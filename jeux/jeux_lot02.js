'use strict';
// Lot 02 : 20 jeux « Géographie et histoire ». Tout est enfermé ici : seuls JEUX et CERVEAU sont complétés.
(()=>{
/* ---------- Petits outils ---------- */
const lignes=t=>t.trim().split('\n').map(l=>l.split('|').map(s=>s.trim()));
const pif=l=>l[hasard(l.length)], sur=p=>Math.random()<p;
const vivant=i=>!!S.j[i]&&!S.j[i].abs;
const an=y=>y<0?`${-y} av. J.-C.`:String(y);
const virg=x=>String(x).replace('.',',');
const alea=(g,k)=>{ let x=((g*31+k*7919)%2147483646)+1; for(let i=0;i<4;i++) x=(x*48271)%2147483647; return x; };
const qm=(q,bon,aut,x)=>{ const c=melange([bon,...aut]); return {q,c,b:c.indexOf(bon),x}; };
const libre=e=>e.r[moi]===undefined;
const aucun='<p class="centre">Personne n’a répondu !</p>';

/* Quiz maison : une question fabriquée par l'hôte dans e.c = {q, c (choix), b (bonne), x (explication montrée après)} */
const mq=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.i=0; o.debut?.(e); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.c=o.gen(e); phase('q',o.duree); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.c.c.length) return; e.r[p]=a.c; if(a.c===e.c.b){ e.w[p]=Math.round(40+60*Math.max(0,S.fin-Date.now())/o.duree); gagner(p,e.w[p]); } if(tous(e.r)) phase('rep',o.pause||4200); },
 fin(e){ if(S.p==='q') phase('rep',o.pause||4200); else if(++e.i<o.n) this.tour(e); else terminer(); },
 vue(e){ const {q,c,b,x}=e.c, r=S.p==='rep', m=e.r[moi], bt=c.map((t,i)=>`<button data-a='{"c":${i}}' ${r||m!==undefined?'disabled style="opacity:1"':''} class="${r&&i===b?'bon plein':m===i?(r?'faux plein':'sel'):''}">${t}</button>`).join('');
  return {a:`<p class="centre">${e.i+1} sur ${o.n}</p><div class="carte centre">${q}</div>`,b:`<div class="choix">${bt}</div>`,
   d:r?(x?`<p class="centre">${x}</p>`:'')+(S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌')).join('')||aucun):m!==undefined?attente(e):''}; }});

/* ---------- Drapeaux dessinés en SVG (les émojis drapeaux ne s'affichent pas sur PC Windows) ---------- */
const B=(l,h,w)=>{ const W=w||l.map(()=>1), T=W.reduce((a,b)=>a+b,0); let o=0; return l.map((c,i)=>{ const s=W[i]/T, r=h?`<rect x="0" y="${(o*20).toFixed(2)}" width="30" height="${(s*20+.08).toFixed(2)}" fill="${c}"/>`:`<rect x="${(o*30).toFixed(2)}" y="0" width="${(s*30+.08).toFixed(2)}" height="20" fill="${c}"/>`; o+=s; return r; }).join(''); };
const Hz=(...l)=>B(l,1), Vt=(...l)=>B(l,0), fond=c=>`<rect width="30" height="20" fill="${c}"/>`, rond=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const pts5=(cx,cy,r)=>Array.from({length:10},(_,i)=>{ const a=-Math.PI/2+i*Math.PI/5, q=i%2?r*.382:r; return (cx+q*Math.cos(a)).toFixed(2)+','+(cy+q*Math.sin(a)).toFixed(2); });
const etoile=(cx,cy,r,c)=>`<polygon points="${pts5(cx,cy,r).join(' ')}" fill="${c}"/>`;
const nordique=(f,a,b)=>fond(f)+(b?`<rect x="8" y="0" width="5" height="20" fill="${a}"/><rect x="0" y="7.5" width="30" height="5" fill="${a}"/><rect x="9.25" y="0" width="2.5" height="20" fill="${b}"/><rect x="0" y="8.75" width="30" height="2.5" fill="${b}"/>`:`<rect x="8.5" y="0" width="3.5" height="20" fill="${a}"/><rect x="0" y="8.25" width="30" height="3.5" fill="${a}"/>`);
const DRAPEAUX=[
 ['France',Vt('#0055A4','#fff','#EF4135'),'v'],['Italie',Vt('#009246','#fff','#CE2B37'),'v'],['Belgique',Vt('#111','#FDDA24','#EF3340'),'v'],
 ['Irlande',Vt('#169B62','#fff','#FF883E'),'v'],["Côte d'Ivoire",Vt('#F77F00','#fff','#009E60'),'v'],['Mali',Vt('#14B53A','#FCD116','#CE1126'),'v'],
 ['Guinée',Vt('#CE1126','#FCD116','#009460'),'v'],['Roumanie',Vt('#002B7F','#FCD116','#CE1126'),'v'],['Pérou',Vt('#D91023','#fff','#D91023'),'v'],
 ['Nigeria',Vt('#008751','#fff','#008751'),'v'],['Allemagne',Hz('#111','#DD0000','#FFCE00'),'h'],['Pays-Bas',Hz('#AE1C28','#fff','#21468B'),'h'],
 ['Luxembourg',Hz('#EF3340','#fff','#00A3E0'),'h'],['Russie',Hz('#fff','#0039A6','#D52B1E'),'h'],['Autriche',Hz('#C8102E','#fff','#C8102E'),'h'],
 ['Hongrie',Hz('#CD2A3E','#fff','#436F4D'),'h'],['Bulgarie',Hz('#fff','#00966E','#D62612'),'h'],['Lituanie',Hz('#FDB913','#006A44','#C1272D'),'h'],
 ['Estonie',Hz('#0072CE','#111','#fff'),'h'],['Gabon',Hz('#009E60','#FCD116','#3A75C4'),'h'],['Sierra Leone',Hz('#1EB53A','#fff','#0072C6'),'h'],
 ['Bolivie',Hz('#D52B1E','#F9E300','#007934'),'h'],['Yémen',Hz('#CE1126','#fff','#111'),'h'],['Pologne',Hz('#fff','#DC143C'),'d'],
 ['Ukraine',Hz('#0057B7','#FFD700'),'d'],['Indonésie',Hz('#CE1126','#fff'),'d'],['Colombie',B(['#FCD116','#003893','#CE1126'],1,[2,1,1]),'h'],
 ['Thaïlande',B(['#A51931','#F4F5F8','#2D2A4A','#F4F5F8','#A51931'],1,[1,1,2,1,1]),'h'],['Japon',fond('#fff')+rond(15,10,6,'#BC002D'),'r'],
 ['Bangladesh',fond('#006A4E')+rond(13.5,10,6,'#F42A41'),'r'],['Suisse',fond('#DA291C')+'<rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/>','n'],
 ['Suède',nordique('#006AA7','#FECC02'),'n'],['Finlande',nordique('#fff','#002F6C'),'n'],['Danemark',nordique('#C8102E','#fff'),'n'],
 ['Norvège',nordique('#BA0C2F','#fff','#00205B'),'n'],['Islande',nordique('#02529C','#fff','#DC1E35'),'n'],
 ['Grèce',B(Array.from({length:9},(_,i)=>i%2?'#fff':'#0D5EAF'),1)+'<rect width="11.11" height="11.11" fill="#0D5EAF"/><rect x="4.44" y="0" width="2.22" height="11.11" fill="#fff"/><rect x="0" y="4.44" width="11.11" height="2.22" fill="#fff"/>','x'],
 ['Tchéquie',Hz('#fff','#D7141A')+'<polygon points="0,0 15,10 0,20" fill="#11457E"/>','x'],
 ['Bénin','<rect width="30" height="10" fill="#FCD116"/><rect y="10" width="30" height="10" fill="#E8112D"/><rect width="12" height="20" fill="#008751"/>','x'],
 ['Madagascar','<rect width="30" height="10" fill="#FC3D32"/><rect y="10" width="30" height="10" fill="#007E3A"/><rect width="10" height="20" fill="#fff"/>','x'],
 ['Jamaïque',fond('#009B3A')+'<polygon points="0,0 15,10 0,20" fill="#111"/><polygon points="30,0 15,10 30,20" fill="#111"/><path d="M0,0 L30,20 M30,0 L0,20" stroke="#FED100" stroke-width="3"/>','x'],
 ['Chili',Hz('#fff','#D52B1E')+'<rect width="10" height="10" fill="#0039A6"/>'+etoile(5,5.3,3,'#fff'),'r'],
 ['Viêt Nam',fond('#DA251D')+etoile(15,10.6,6,'#FFFF00'),'r'],['Somalie',fond('#4189DD')+etoile(15,10.6,5.5,'#fff'),'r'],
 ['Turquie',fond('#E30A17')+rond(11,10,5,'#fff')+rond(12.3,10,4,'#E30A17')+etoile(17.6,10.3,2.6,'#fff'),'r'],
 ['Maroc',fond('#C1272D')+`<polygon points="${(l=>[0,4,8,2,6].map(i=>l[i]).join(' '))(pts5(15,10.7,5.6))}" fill="none" stroke="#006233" stroke-width=".9"/>`,'r']];
const drap=(i,w='100%')=>`<svg viewBox="0 0 30 20" style="width:${w};max-width:260px;display:block;margin:4px auto;border-radius:3px;box-shadow:0 0 0 1px #0005" role="img" aria-label="Drapeau mystère">${DRAPEAUX[i][1]}</svg>`;

/* ---------- Pays du monde (nom affiché / autres écritures acceptées) ---------- */
const PAYS=`Afghanistan|Afrique du Sud|Albanie|Algérie|Allemagne|Andorre|Angola|Antigua-et-Barbuda|Arabie saoudite|Argentine|Arménie|Australie|Autriche|Azerbaïdjan|Bahamas|Bahreïn|Bangladesh|Barbade|Belgique|Belize|Bénin|Bhoutan|Biélorussie/Bélarus/Belarus|Birmanie/Myanmar|Bolivie|Bosnie-Herzégovine/Bosnie|Botswana|Brésil|Brunei|Bulgarie|Burkina Faso|Burundi|Cambodge|Cameroun|Canada|Cap-Vert|Centrafrique/République centrafricaine|Chili|Chine|Chypre|Colombie|Comores|Congo/Congo-Brazzaville/République du Congo|RD Congo/République démocratique du Congo/RDC/Congo-Kinshasa|Corée du Nord|Corée du Sud|Costa Rica|Côte d'Ivoire|Croatie|Cuba|Danemark|Djibouti|Dominique|Égypte|Émirats arabes unis/Émirats/EAU|Équateur|Érythrée|Espagne|Estonie|Eswatini/Swaziland|États-Unis/USA/États-Unis d'Amérique|Éthiopie|Fidji|Finlande|France|Gabon|Gambie|Géorgie|Ghana|Grèce|Grenade|Guatemala|Guinée|Guinée-Bissau|Guinée équatoriale|Guyana|Haïti|Honduras|Hongrie|Inde|Indonésie|Irak/Iraq|Iran|Irlande|Islande|Israël|Italie|Jamaïque|Japon|Jordanie|Kazakhstan|Kenya|Kirghizistan|Kiribati|Kosovo|Koweït|Laos|Lesotho|Lettonie|Liban|Liberia/Libéria|Libye|Liechtenstein|Lituanie|Luxembourg|Macédoine du Nord/Macédoine|Madagascar|Malaisie|Malawi|Maldives|Mali|Malte|Maroc|Îles Marshall/Marshall|Maurice/Île Maurice|Mauritanie|Mexique|Micronésie|Moldavie|Monaco|Mongolie|Monténégro|Mozambique|Namibie|Nauru|Népal|Nicaragua|Niger|Nigeria/Nigéria|Norvège|Nouvelle-Zélande|Oman|Ouganda|Ouzbékistan|Pakistan|Palaos|Palestine|Panama|Papouasie-Nouvelle-Guinée|Paraguay|Pays-Bas/Hollande|Pérou|Philippines|Pologne|Portugal|Qatar|République dominicaine|Roumanie|Royaume-Uni/Angleterre/Grande-Bretagne|Russie|Rwanda|Saint-Christophe-et-Niévès|Sainte-Lucie|Saint-Marin|Saint-Vincent-et-les-Grenadines|Îles Salomon/Salomon|Salvador|Samoa|Sao Tomé-et-Principe|Sénégal|Serbie|Seychelles|Sierra Leone|Singapour|Slovaquie|Slovénie|Somalie|Soudan|Soudan du Sud|Sri Lanka|Suède|Suisse|Suriname|Syrie|Tadjikistan|Tanzanie|Tchad|Tchéquie/République tchèque|Thaïlande|Timor oriental|Togo|Tonga|Trinité-et-Tobago|Tunisie|Turkménistan|Turquie|Tuvalu|Ukraine|Uruguay|Vanuatu|Vatican|Venezuela|Viêt Nam/Vietnam|Yémen|Zambie|Zimbabwe`.split('|').map(x=>x.split('/'));
const NOMP=PAYS.map(l=>l[0]), ALIAS=new Map();
PAYS.forEach((l,i)=>l.forEach(a=>ALIAS.set(norme(a),i)));
const idxP=n=>{ const i=ALIAS.get(norme(n)); if(i===undefined) throw Error('Pays inconnu dans les données : '+n); return i; };
const trouveP=x=>ALIAS.get(norme(String(x??'').slice(0,60)));
const lettres=n=>norme(n).replace(/[^a-z]/g,''), prem=n=>lettres(n)[0], der=n=>lettres(n).slice(-1);

/* ---------- Banques ---------- */
const EV=lignes(`
Construction de la pyramide de Khéops (vers)|-2560
Premiers Jeux olympiques de l’Antiquité (selon la tradition)|-776
Fondation de Rome (selon la légende)|-753
Assassinat de Jules César|-44
Mort de Cléopâtre|-30
Éruption du Vésuve qui ensevelit Pompéi|79
Fin de l’Empire romain d’Occident|476
Début du calendrier musulman (l’Hégire)|622
Bataille de Poitiers remportée par Charles Martel|732
Charlemagne couronné empereur|800
Bataille d’Hastings : les Normands conquièrent l’Angleterre|1066
Début de la construction de Notre-Dame de Paris|1163
Signature de la Grande Charte (Magna Carta) en Angleterre|1215
Arrivée de la peste noire en Europe|1347
Jeanne d’Arc brûlée à Rouen|1431
Prise de Constantinople par les Ottomans|1453
Arrivée de Christophe Colomb en Amérique|1492
Bataille de Marignan|1515
Retour de la première expédition autour du monde|1522
Adoption du calendrier grégorien|1582
Édit de Nantes|1598
Fondation de Québec par Champlain|1608
Louis XIV devient roi de France|1643
Grand incendie de Londres|1666
Newton publie ses lois du mouvement|1687
Naissance de Mozart|1756
Brevet de la machine à vapeur de James Watt|1769
Déclaration d’indépendance des États-Unis|1776
Premier vol habité en montgolfière|1783
Prise de la Bastille|1789
Exécution de Louis XVI|1793
Sacre de Napoléon Ier|1804
Bataille de Waterloo|1815
Mort de Napoléon à Sainte-Hélène|1821
Premier timbre-poste, au Royaume-Uni|1840
Abolition définitive de l’esclavage en France|1848
Inauguration du canal de Suez|1869
La Commune de Paris|1871
Brevet du téléphone de Graham Bell|1876
Premier vaccin contre la rage, par Pasteur|1885
Inauguration de la tour Eiffel|1889
Première projection publique des frères Lumière|1895
Premiers Jeux olympiques modernes, à Athènes|1896
Premier vol motorisé des frères Wright|1903
Naufrage du Titanic|1912
Début de la Première Guerre mondiale|1914
Révolution russe d’Octobre|1917
Armistice de la Première Guerre mondiale|1918
Signature du traité de Versailles|1919
Découverte du tombeau de Toutânkhamon|1922
Découverte de la pénicilline|1928
Krach boursier de Wall Street|1929
Première Coupe du monde de football|1930
Début de la Seconde Guerre mondiale|1939
Débarquement en Normandie|1944
Les Françaises votent pour la première fois|1945
Indépendance de l’Inde|1947
Lancement de Spoutnik, premier satellite artificiel|1957
Youri Gagarine, premier humain dans l’espace|1961
Indépendance de l’Algérie|1962
Premiers pas sur la Lune|1969
Abolition de la peine de mort en France|1981
Chute du mur de Berlin|1989
Lancement du télescope spatial Hubble|1990
Nelson Mandela élu président de l’Afrique du Sud|1994
Arrivée des pièces et billets en euros|2002`).map(([t,y])=>[t,+y]);

const ANA=lignes(`
Un pharaon, en 2500 av. J.-C.|Une boussole|Du papyrus|Une barque sur le Nil|Du pain|La boussole apparaît en Chine vers le XIe siècle.
Un légionnaire romain, en 50 av. J.-C.|Des lunettes|Un bouclier|Des sandales|Une lampe à huile|Les lunettes sont inventées en Italie à la fin du XIIIe siècle.
Un chevalier, en 1100|Un pistolet|Une épée|Un heaume|Un cheval|Les armes à feu portatives n’arrivent qu’au XIVe siècle, le pistolet au XVIe.
Un moine copiste, en 1200|Un livre imprimé|Une plume d’oie|Du parchemin|Une bougie|L’imprimerie de Gutenberg date des années 1450.
Un marin de Christophe Colomb, en 1492|Une tablette de chocolat|Une boussole|Un astrolabe|Du biscuit de mer|La tablette de chocolat apparaît au XIXe siècle.
La cour de Louis XIV, en 1680|Un paratonnerre|Une perruque|Du café|Un clavecin|Benjamin Franklin invente le paratonnerre en 1752.
Un soldat de Napoléon, en 1805|Une fermeture éclair|Un fusil à silex|Un tambour|Une baïonnette|La fermeture éclair moderne date de 1913.
Un Parisien, en 1850|Une ampoule électrique|Une calèche|Un journal|Une lampe à huile|L’ampoule électrique se répand à partir de 1879.
Les frères Wright, en 1903|Un GPS|Un moteur à essence|Des lunettes de protection|Une hélice en bois|Le GPS date de la fin du XXe siècle.
Une salle de classe, en 1900|Un stylo à bille|Une ardoise|Un encrier|Un tableau noir|Le stylo à bille est breveté en 1938.
Un poilu dans sa tranchée, en 1916|Un talkie-walkie|Un casque|Une baïonnette|Un masque à gaz|Le talkie-walkie apparaît pendant la Seconde Guerre mondiale.
Une fête, en 1925|Un disque compact|Un gramophone|Un orchestre de jazz|Du champagne|Le CD arrive en 1982.
Un astronaute, en 1969|Un smartphone|Un scaphandre|Une caméra|Un ordinateur de bord|Le smartphone arrive dans les années 2000.
Un Viking, en 900|Un casque à cornes|Un drakkar|Une hache|Des runes|Les Vikings n’ont jamais porté de cornes : c’est une invention du XIXe siècle.
Un Gaulois, en 60 av. J.-C.|Une pomme de terre|Du sanglier|Un tonneau|Une faucille|La pomme de terre vient d’Amérique et n’arrive en Europe qu’au XVIe siècle.
Un Aztèque, en 1450|Un cheval|Du maïs|Du cacao|Une pyramide|Les chevaux arrivent au Mexique avec les Espagnols, en 1519.
Un banquet, en 1300|Une dinde|Du pain|Du vin|Des épices|La dinde vient d’Amérique : elle arrive en Europe au XVIe siècle.
Un samouraï, en 1200|Une montre à gousset|Un sabre|Une armure|Du thé|Les premières montres de poche apparaissent au XVIe siècle.
Un Grec de l’Antiquité, en 400 av. J.-C.|Une tomate|Des olives|Une amphore|Une lyre|La tomate vient d’Amérique et n’arrive en Europe qu’au XVIe siècle.
Un explorateur, en 1800|Un appareil photo|Une longue-vue|Une boussole|Une carte|La photographie naît dans les années 1820-1830.
Une famille, en 1955|Un ordinateur portable|Une télévision|Un réfrigérateur|Un tourne-disque|Les ordinateurs portables apparaissent dans les années 1980.
Un bâtisseur de cathédrale, en 1200|Une grue électrique|Un échafaudage en bois|Un ciseau de tailleur de pierre|Une roue de levage|Pas d’électricité sur les chantiers avant la fin du XIXe siècle.
Un croisé, en 1099|Une arquebuse|Une cotte de mailles|Un étendard|Une lance|L’arquebuse apparaît au XVe siècle.
Une rue de Paris pendant la Révolution, en 1792|Le métro|Une cocarde|Un bonnet phrygien|Une pique|Le métro de Paris ouvre en 1900.
Un cavalier romain, en l’an 100|Des étriers|Une selle|Un javelot|Un bouclier|Les étriers n’arrivent en Europe qu’au haut Moyen Âge.
Un musicien, en 1600|Un saxophone|Un luth|Une flûte|Un violon|Adolphe Sax invente le saxophone vers 1840.
Un voyageur, en 1830|Une voiture à essence|Une diligence|Un train à vapeur|Une malle|La première voiture à essence roule en 1886.
Un pêcheur, en 1700|Un moteur hors-bord|Un filet|Une barque à voile|Une lanterne|Le moteur hors-bord date de la fin du XIXe siècle.
Un athlète aux premiers Jeux modernes, en 1896|Un chronomètre électronique|Un disque|Une perche en bois|Un drapeau grec|En 1896, on chronométrait encore à la main.
Une infirmière, en 1870|Des antibiotiques|Des bandages|Une lampe à pétrole|Un brancard|La pénicilline n’est découverte qu’en 1928.
Un écolier, en 1980|Une tablette tactile|Un cartable|Un baladeur à cassette|Une calculatrice|Les tablettes tactiles grand public datent des années 2010.
Un chasseur préhistorique, il y a 15 000 ans|Une roue|Un feu de camp|Un harpon en os|Une peinture sur paroi|La roue apparaît vers 3500 av. J.-C.`);

const FLEUVES=lignes(`
Quel est le plus long fleuve de France ?|La Loire|La Seine|Le Rhône|La Garonne
Quel fleuve traverse Paris ?|La Seine|La Loire|Le Rhône|La Garonne
Quel fleuve traverse Londres ?|La Tamise|Le Rhin|La Seine|Le Danube
Quel fleuve traverse Le Caire ?|Le Nil|Le Congo|Le Niger|Le Zambèze
Quel fleuve traverse Vienne, Budapest et Belgrade ?|Le Danube|Le Rhin|L’Elbe|La Volga
Quel est le plus haut sommet du monde ?|L’Everest|Le K2|Le mont Blanc|Le Kilimandjaro
Quel est le plus haut sommet d’Afrique ?|Le Kilimandjaro|Le mont Kenya|Le Toubkal|Le mont Cameroun
Quel est le plus haut sommet des Alpes ?|Le mont Blanc|Le Cervin|Le mont Rose|L’Eiger
Quel est le plus haut sommet des Amériques ?|L’Aconcagua|Le Denali|Le Chimborazo|Le mont Whitney
Quelle chaîne de montagnes sépare la France de l’Espagne ?|Les Pyrénées|Les Alpes|Les Vosges|Le Jura
Dans quel massif se trouve le puy de Dôme ?|Le Massif central|Les Alpes|Le Jura|Les Vosges
Quel fleuve se jette dans la Méditerranée en formant la Camargue ?|Le Rhône|La Loire|La Garonne|La Seine
Quel fleuve traverse Bordeaux ?|La Garonne|La Loire|Le Rhône|La Seine
Quelle rivière rejoint le Rhône à Lyon ?|La Saône|L’Isère|La Durance|La Marne
Quel fleuve a le plus gros débit du monde ?|L’Amazone|Le Nil|Le Mississippi|Le Yangzi Jiang
Quel est le plus long fleuve d’Europe ?|La Volga|Le Danube|Le Rhin|Le Dniepr
Quel fleuve traverse Rome ?|Le Tibre|Le Pô|L’Arno|Le Rhône
Quel fleuve marque une partie de la frontière entre la France et l’Allemagne ?|Le Rhin|Le Danube|La Moselle|La Meuse
Quel volcan a enseveli Pompéi ?|Le Vésuve|L’Etna|Le Stromboli|Le Pinatubo
Dans quel pays se trouve le mont Fuji ?|Au Japon|En Chine|En Corée du Sud|En Indonésie
Quel fleuve longe Manhattan, à New York ?|L’Hudson|Le Mississippi|Le Potomac|Le Saint-Laurent
Quel fleuve relie les Grands Lacs à l’océan Atlantique ?|Le Saint-Laurent|Le Mississippi|L’Hudson|Le Yukon
Quelle chaîne de montagnes traverse le Maroc ?|L’Atlas|Les Andes|L’Oural|Les Carpates
Quelle chaîne marque traditionnellement la limite entre l’Europe et l’Asie ?|L’Oural|L’Himalaya|Les Carpates|Les Alpes
Quelle chaîne de montagnes longe toute la côte ouest de l’Amérique du Sud ?|Les Andes|Les Rocheuses|Les Appalaches|L’Atlas
Où se trouve le K2, deuxième plus haut sommet du monde ?|Entre le Pakistan et la Chine|Entre le Népal et l’Inde|Au Bhoutan|En Mongolie
Quel fleuve traverse Bagdad ?|Le Tigre|L’Euphrate|Le Jourdain|Le Nil
Quel fleuve sacré traverse la ville de Varanasi, en Inde ?|Le Gange|L’Indus|Le Mékong|Le Brahmapoutre
Quel est le plus long fleuve d’Asie ?|Le Yangzi Jiang|Le Mékong|Le Gange|Le fleuve Jaune
Quel fleuve traverse Nantes avant de rejoindre l’Atlantique ?|La Loire|La Seine|La Garonne|La Vilaine
Quel est le plus grand lac d’Afrique ?|Le lac Victoria|Le lac Tanganyika|Le lac Tchad|Le lac Malawi
Quelle est la plus haute chute d’eau du monde ?|Le Salto Ángel|Les chutes du Niagara|Les chutes d’Iguazú|Les chutes Victoria
Dans quelle mer se jette la Volga ?|La mer Caspienne|La mer Noire|La mer Baltique|La mer Blanche
Quel est le plus grand désert chaud du monde ?|Le Sahara|Le Gobi|Le Kalahari|L’Atacama
Quel est le plus grand océan du monde ?|Le Pacifique|L’Atlantique|L’océan Indien|L’Arctique
Quel est le lac le plus profond du monde ?|Le lac Baïkal|Le lac Victoria|Le lac Tanganyika|Le lac Supérieur
Quel fleuve traverse Moscou ?|La Moskova|La Volga|Le Don|La Neva`);

const HIST=lignes(`
Antiquité|Qui fut le premier empereur romain ?|Auguste|Jules César|Néron|Caligula
Amériques|Quelle civilisation a bâti le Machu Picchu ?|Les Incas|Les Mayas|Les Aztèques|Les Olmèques
Révolution|En quelle année a eu lieu la prise de la Bastille ?|1789|1792|1776|1815
Conquête spatiale|Qui a été le premier homme à marcher sur la Lune ?|Neil Armstrong|Buzz Aldrin|Youri Gagarine|Michael Collins
Rois de France|Quel roi était surnommé le Roi-Soleil ?|Louis XIV|Louis XVI|François Ier|Henri IV
Empire|Où Napoléon est-il mort ?|À Sainte-Hélène|Sur l’île d’Elbe|En Corse|À Paris
Égypte ancienne|Quelle reine d’Égypte s’est alliée à Jules César puis à Marc Antoine ?|Cléopâtre|Néfertiti|Hatchepsout|Néfertari
Renaissance|Qui a peint la Joconde ?|Léonard de Vinci|Michel-Ange|Raphaël|Botticelli
Moyen Âge|Quelle ville était la capitale de l’Empire byzantin ?|Constantinople|Rome|Athènes|Alexandrie
Guerre froide|Quel mur est tombé en 1989 ?|Le mur de Berlin|Le mur d’Hadrien|Le mur de l’Atlantique|La Grande Muraille
Sciences|Qui a découvert la pénicilline ?|Alexander Fleming|Louis Pasteur|Marie Curie|Robert Koch
Sciences|Quelle scientifique a reçu deux prix Nobel dans deux sciences différentes ?|Marie Curie|Rosalind Franklin|Ada Lovelace|Irène Joliot-Curie
Grandes découvertes|Qui a dirigé la première expédition autour du monde ?|Magellan|Vasco de Gama|Christophe Colomb|James Cook
Moyen Âge|Quelle guerre a opposé la France et l’Angleterre de 1337 à 1453 ?|La guerre de Cent Ans|La guerre de Trente Ans|La guerre de Sept Ans|La guerre des Deux-Roses
Moyen Âge|Qui a été couronné empereur en l’an 800 ?|Charlemagne|Clovis|Charles Martel|Hugues Capet
Antiquité|Quel peuple a fondé Carthage ?|Les Phéniciens|Les Romains|Les Grecs|Les Égyptiens
Antiquité|Quel général a traversé les Alpes avec des éléphants ?|Hannibal|Scipion|Spartacus|Vercingétorix
Gaule|Quel chef gaulois a été vaincu à Alésia ?|Vercingétorix|Ambiorix|Brennus|Clovis
XXe siècle|Dans quelle ville a été signé le traité de paix de 1919 avec l’Allemagne ?|Versailles|Rome|Vienne|Berlin
Amériques|Quel pays a offert la statue de la Liberté aux États-Unis ?|La France|Le Royaume-Uni|L’Espagne|L’Italie
Amériques|Qui fut le premier président des États-Unis ?|George Washington|Abraham Lincoln|Thomas Jefferson|Benjamin Franklin
Empires|Quel empire était dirigé par Soliman le Magnifique ?|L’Empire ottoman|L’Empire perse|L’Empire moghol|L’Empire byzantin
Inventions|Quelle invention a rendu Gutenberg célèbre ?|L’imprimerie à caractères mobiles|La boussole|Le télescope|La machine à vapeur
Révolution|Quelle reine de France a été guillotinée en 1793 ?|Marie-Antoinette|Catherine de Médicis|Anne d’Autriche|Joséphine
XXe siècle|Quel dirigeant a passé 27 ans en prison avant de présider l’Afrique du Sud ?|Nelson Mandela|Desmond Tutu|Frederik de Klerk|Thabo Mbeki
Antiquité|Quel peuple a inventé l’écriture cunéiforme ?|Les Sumériens|Les Égyptiens|Les Grecs|Les Chinois
Conquête spatiale|Qui a été le premier humain dans l’espace ?|Youri Gagarine|Neil Armstrong|Alan Shepard|Valentina Terechkova
Empire|Quelle bataille de 1815 a marqué la défaite finale de Napoléon ?|Waterloo|Austerlitz|Iéna|Trafalgar
Égypte ancienne|Quel pharaon est célèbre pour son tombeau retrouvé presque intact en 1922 ?|Toutânkhamon|Ramsès II|Khéops|Akhenaton
Antiquité|Quelle ville a été ensevelie par le Vésuve en 79 ?|Pompéi|Naples|Rome|Syracuse
Amériques|Qui est le principal auteur de la Déclaration d’indépendance américaine ?|Thomas Jefferson|George Washington|Benjamin Franklin|Abraham Lincoln
XXe siècle|En quelle année a commencé la Seconde Guerre mondiale ?|1939|1914|1941|1945`);

const MONU=lignes(`
La tour Eiffel|Construite pour une Exposition universelle.|Elle ne devait rester debout que 20 ans.|Elle mesure environ 330 m et se dresse à Paris.
Le Colisée|Il pouvait accueillir des dizaines de milliers de spectateurs.|On y organisait des combats de gladiateurs.|L’amphithéâtre géant de Rome.
Le Taj Mahal|Un mausolée construit par amour.|En marbre blanc, achevé au XVIIe siècle.|Il se trouve à Agra, en Inde.
La Grande Muraille|Des milliers de kilomètres de long.|Construite pendant des siècles contre les envahisseurs venus du nord.|Elle serpente à travers la Chine.
La statue de la Liberté|Un cadeau d’un pays à un autre.|Sa structure intérieure a été conçue par Gustave Eiffel.|Elle brandit une torche à l’entrée du port de New York.
Le Machu Picchu|Une cité perchée à plus de 2 400 m d’altitude.|Révélée au grand public en 1911.|Construite par les Incas, au Pérou.
Les pyramides de Gizeh|La plus grande fut le plus haut monument du monde pendant des millénaires.|Le Sphinx monte la garde à côté.|Des tombeaux de pharaons près du Caire.
Big Ben|C’est en réalité le surnom d’une cloche.|Sa tour fait partie du palais où siège un Parlement.|La célèbre horloge de Londres.
La Sagrada Família|Un chantier commencé en 1882… et toujours pas terminé.|Son architecte est mort renversé par un tramway.|La basilique de Barcelone imaginée par Gaudí.
Le Mont-Saint-Michel|Une abbaye au sommet d’un rocher.|Les marées y sont parmi les plus fortes d’Europe.|Un îlot entre la Normandie et la Bretagne.
Le Parthénon|Un temple dédié à une déesse de la sagesse.|Construit au Ve siècle av. J.-C.|Il domine Athènes depuis l’Acropole.
Le Christ Rédempteur|Une statue géante aux bras ouverts.|Elle se dresse au sommet d’une montagne de plus de 700 m.|Elle veille sur Rio de Janeiro.
L’opéra de Sydney|Son toit ressemble à des voiles ou à des coquillages.|Il a été inauguré en 1973.|Une salle de spectacle sur le port de Sydney.
Pétra|Une cité taillée directement dans la roche.|Ses façades sont couleur rose.|L’ancienne capitale des Nabatéens, en Jordanie.
Angkor Vat|C’est le plus grand monument religieux du monde.|Il figure sur le drapeau de son pays.|Un temple khmer du Cambodge.
La tour de Pise|Elle a commencé à pencher pendant sa construction.|C’est le clocher d’une cathédrale.|La tour penchée d’Italie.
Stonehenge|Des blocs de plusieurs tonnes dressés en cercle.|Il a plus de 4 000 ans.|Un site préhistorique du sud de l’Angleterre.
Le château de Versailles|Une de ses galeries est couverte de 357 miroirs.|Le Roi-Soleil y installa sa cour.|Un château près de Paris.
L’Alhambra|Un palais de mosaïques, de jardins et de fontaines.|Bâti par des souverains musulmans d’Al-Andalus.|Le palais-forteresse de Grenade, en Espagne.
Burj Khalifa|Plus de 800 mètres de haut.|Le plus haut gratte-ciel du monde depuis 2010.|Il se dresse à Dubaï.
Chichén Itzá|Aux équinoxes, l’ombre dessine un serpent sur sa pyramide.|Construite par les Mayas.|Un site du Mexique, dans le Yucatán.
Les moaï|Près de 900 statues géantes.|Elles se trouvent sur une île isolée du Pacifique.|Les statues de l’île de Pâques.
Le pont du Gard|Un pont à trois étages d’arches.|Il servait à transporter de l’eau.|Un aqueduc romain du sud de la France.
La porte de Brandebourg|Une porte surmontée d’un char tiré par quatre chevaux.|Elle s’est retrouvée collée au Mur pendant la guerre froide.|Le monument emblème de Berlin.
L’Arc de triomphe|Commandé par Napoléon après la victoire d’Austerlitz.|La tombe du Soldat inconnu repose dessous.|Il trône en haut des Champs-Élysées.
Le Golden Gate|Sa couleur officielle s’appelle « orange international ».|À son ouverture en 1937, c’était le plus long pont suspendu du monde.|Le pont de San Francisco.
La Cité interdite|Un immense palais de près de 1 000 bâtiments.|Il a abrité les empereurs pendant près de 500 ans.|Il se trouve au cœur de Pékin.
Sainte-Sophie|Elle a été église, mosquée, musée, puis de nouveau mosquée.|Sa coupole géante date du VIe siècle.|Elle se trouve à Istanbul.
Neuschwanstein|Un château de conte de fées perché dans les montagnes.|Construit pour un roi rêveur, Louis II.|Un château de Bavière, en Allemagne.
Notre-Dame de Paris|Sa construction a commencé en 1163.|Sa flèche s’est effondrée lors d’un incendie en 2019.|La cathédrale gothique de l’île de la Cité.
L’Atomium|Il représente un cristal de fer agrandi des milliards de fois.|Construit pour l’Exposition universelle de 1958.|Il se trouve à Bruxelles.
La cathédrale Saint-Basile|Une église coiffée de bulbes multicolores.|Elle a été construite au XVIe siècle sous Ivan le Terrible.|Elle se dresse sur la place Rouge, à Moscou.`);

const EXPE=lignes(`
Japon|C’est un archipel d’Asie de l’Est.|On y roule à gauche.|Son plus haut sommet est un volcan de 3 776 m.
Brésil|C’est le plus grand pays d’Amérique du Sud.|On y parle portugais.|L’équateur le traverse.
Égypte|Il touche la mer Méditerranée et la mer Rouge.|Presque tous ses habitants vivent le long d’un seul fleuve.|Sa capitale est la plus grande ville du monde arabe.
Australie|C’est un pays grand comme un continent.|On y roule à gauche.|Sa capitale n’est ni sa plus grande ville, ni la deuxième.
Canada|C’est le deuxième plus grand pays du monde.|Il a deux langues officielles.|Il a le plus long littoral du monde.
Italie|Il entoure complètement deux tout petits pays.|Il a des volcans actifs, dont un sur une grande île.|Il touche la France et la Slovénie.
Inde|C’est le pays le plus peuplé du monde depuis 2023.|On y roule à gauche.|Il touche le Népal et le Bangladesh.
Mexique|Il touche les États-Unis.|On y parle espagnol.|Sa capitale est bâtie sur un ancien lac.
Norvège|Ses côtes sont découpées par des fjords.|Il ne fait pas partie de l’Union européenne.|Il touche la Suède, la Finlande et la Russie.
Kenya|L’équateur le traverse.|Il borde l’océan Indien.|Il touche l’Éthiopie et la Tanzanie.
Pérou|Il borde l’océan Pacifique.|On y parle espagnol.|Il partage le lac Titicaca avec un voisin.
Chine|Il a 14 pays voisins.|C’est le deuxième pays le plus peuplé du monde.|Il n’a qu’un seul fuseau horaire officiel.
Russie|C’est le plus grand pays du monde.|Il s’étend sur 11 fuseaux horaires.|Il touche la Norvège et la Corée du Nord.
Espagne|Il touche le Portugal.|On y parle castillan, catalan, basque, galicien…|Il possède deux villes sur le continent africain.
Islande|C’est une île près du cercle polaire.|On y trouve des geysers et des volcans.|Il compte moins de 400 000 habitants.
Madagascar|C’est une grande île de l’océan Indien.|On y parle malgache et français.|Ses lémuriens n’existent nulle part ailleurs à l’état sauvage.
Argentine|Il partage une très longue frontière avec le Chili.|On y parle espagnol.|Le plus haut sommet des Amériques est chez lui.
Maroc|Il borde la Méditerranée et l’Atlantique.|Un détroit de 14 km le sépare de l’Europe.|La chaîne de l’Atlas le traverse.
Grèce|Il compte des milliers d’îles.|Il touche la Turquie.|Les premiers Jeux olympiques modernes y ont eu lieu en 1896.
Suisse|Il n’a aucun accès à la mer.|Il a quatre langues nationales.|Il ne fait pas partie de l’Union européenne.
Chili|Il est très long et très étroit.|Il borde l’océan Pacifique.|Il abrite l’un des déserts les plus secs du monde.
Turquie|Il est à cheval sur deux continents.|Sa plus grande ville n’est pas sa capitale.|Il touche la Grèce et l’Iran.
Nouvelle-Zélande|Il est formé de deux grandes îles principales.|On y roule à gauche.|En 1893, ce fut l’un des premiers pays à faire voter les femmes.
Allemagne|C’est le pays le plus peuplé de l’Union européenne.|Il a 9 pays voisins.|Sa capitale a été coupée en deux par un mur.
Royaume-Uni|Il est formé de quatre nations.|On y roule à gauche.|Un tunnel sous la mer le relie à la France.
Sénégal|Il possède le point le plus à l’ouest de l’Afrique continentale.|On y parle français et wolof.|Il entoure presque entièrement la Gambie.
Viêt Nam|Il a une forme de S très allongée.|Il touche la Chine, le Laos et le Cambodge.|Le delta du Mékong est au sud.
États-Unis|Il compte 50 États.|Il touche le Canada et le Mexique.|Deux de ses États ne touchent aucun des autres.
Portugal|Il n’a qu’un seul pays voisin.|Il borde l’océan Atlantique.|Il possède les archipels des Açores et de Madère.
Indonésie|C’est le plus grand archipel du monde.|C’est le pays où vivent le plus de musulmans.|Il partage l’île de Bornéo avec deux autres pays.
Finlande|On le surnomme le pays des mille lacs.|Il touche la Suède, la Norvège et la Russie.|Le « village du Père Noël » officiel s’y trouve.
Afrique du Sud|Il entoure complètement un autre pays.|Il a trois capitales.|Il est tout au sud du continent africain.`);

const BLUFF=lignes(`
En 1386, à Falaise, un tribunal a jugé, condamné et exécuté… ___|un cochon|un chien;un coq;un âne
La guerre la plus courte de l’histoire, entre le Royaume-Uni et Zanzibar en 1896, a duré environ ___|40 minutes|6 heures;3 jours;2 semaines
En 1783, les tout premiers passagers d’une montgolfière étaient ___|un mouton, un canard et un coq|deux chats et un chien;un singe et un perroquet;trois lapins
En 1932, l’armée australienne a mené une « guerre » contre ___, et l’a perdue|des émeus|des kangourous;des lapins;des crocodiles
Dans les années 1970, la momie de Ramsès II a reçu ___ pour pouvoir voyager jusqu’à Paris|un passeport|un billet de première classe;une carte de séjour;un permis de chameau
En 1919, à Boston, une vague géante de ___ a déferlé dans les rues|mélasse|bière;lait;sirop d’érable
Le pape Urbain VII détient le record du règne le plus court : ___|13 jours|3 heures;2 jours;40 jours
Au XVIIe siècle, aux Pays-Bas, un seul bulbe de ___ pouvait valoir le prix d’une maison|tulipe|rose;jacinthe;orchidée
L’animal national de l’Écosse est ___|la licorne|le cerf;l’aigle royal;le dragon
À l’origine, la statue de la Liberté n’était pas verte mais ___|couleur cuivre, comme une pièce neuve|dorée;blanche comme du marbre;bleu ciel
En 1952, on a proposé à Albert Einstein de devenir ___|président d’Israël|maire de Berlin;ambassadeur de Suisse;directeur de la NASA
Au Tour de France 1904, des coureurs ont triché en ___|prenant le train|roulant à moto;coupant à travers champs;s’accrochant à des calèches
En 1947, le premier « bug » informatique noté dans un carnet était ___|un papillon de nuit coincé dans la machine|une souris dans les câbles;un cafard dans le clavier;un stagiaire endormi sur un bouton
Sous le tsar Pierre le Grand, les hommes devaient payer une taxe pour garder ___|leur barbe|leurs cheveux longs;leur chien;leur chapeau à l’église
Le roi qui a régné le plus longtemps en Europe (72 ans) est ___|Louis XIV|Charlemagne;Philippe II d’Espagne;Henri IV
Dans l’Égypte antique, toute la famille se rasait les sourcils en signe de deuil à la mort de ___|son chat|son ibis;sa vache;son cheval
Cléopâtre a vécu plus près de notre époque que de ___|la construction de la pyramide de Khéops|la fondation de Rome;la guerre de Troie;la naissance de Bouddha
Dans les années 1830, aux États-Unis, le ketchup était vendu comme ___|un médicament|un engrais;une teinture pour cheveux;un vernis à bois
Le drapeau du Népal est le seul drapeau national qui n’est pas ___|rectangulaire|tricolore;symétrique;cousu à la main
Dans la Rome antique, certains utilisaient ___ pour se blanchir les dents|de l’urine|du jus de citron;de la cendre de volcan;du lait de chèvre
À Rome, les pompiers privés de Crassus proposaient d’abord ___ avant d’éteindre le feu|d’acheter la maison en feu|de faire payer les voisins;un contrat d’assurance;de sauver les animaux
Les chiffres romains n’ont pas de symbole pour ___|le zéro|le mille;le cinq cents;le cinquante
Pendant la Seconde Guerre mondiale, les Alliés ont fabriqué des ___ pour tromper l’ennemi|chars gonflables|pigeons mécaniques;soldats en cire;baleines en caoutchouc
Pendant longtemps, beaucoup d’Européens ont cru que ___ était toxique|la tomate|la carotte;le chou;la pomme
À l’origine, la tour Eiffel ne devait rester debout que ___|20 ans|6 mois;5 ans;50 ans
Le président américain Andrew Jackson avait un perroquet qu’on a dû sortir de ses funérailles car il ___|jurait sans arrêt|chantait l’hymne national;imitait le président;riait trop fort
Le café Procope, plus vieux café-restaurant de Paris, a ouvert en ___|1686|1789;1842;1910
Napoléon n’était pas si petit : il mesurait environ ___|1,69 m|1,52 m;1,58 m;1,85 m
La Grande Pyramide a été le plus haut monument du monde pendant près de ___|3 800 ans|500 ans;1 200 ans;2 000 ans
Les allumettes qui s’allument en les frottant ont été inventées en ___|1826|1655;1750;1907
Au Japon, pendant plus de 200 ans, il était interdit aux habitants de ___|quitter le pays|manger du pain;planter des cerisiers;chanter dans la rue
Le premier Français à aller dans l’espace, en 1982, s’appelait ___|Jean-Loup Chrétien|Thomas Pesquet;Patrick Baudry;Claudie Haigneré`).map(([q,v,f])=>[q,v,f.split(';')]);
const FAUX_R=['un âne déguisé en évêque','trois heures et quart','le roi de Norvège','une chèvre','des chaussettes en laine','1 000 ans','une pastèque','un pigeon voyageur','du fromage de brebis','12 secondes','un poisson rouge','une cuillère en bois','une moustache','son cousin','1742','une plume de paon','7 semaines','un ours dressé','la reine de Saba','de la confiture'];

const DEP=lignes(`
01|Ain
02|Aisne
03|Allier
04|Alpes-de-Haute-Provence
05|Hautes-Alpes
06|Alpes-Maritimes
07|Ardèche
08|Ardennes
09|Ariège
10|Aube
11|Aude
12|Aveyron
13|Bouches-du-Rhône
14|Calvados
15|Cantal
16|Charente
17|Charente-Maritime
18|Cher
19|Corrèze
2A|Corse-du-Sud
2B|Haute-Corse
21|Côte-d’Or
22|Côtes-d’Armor
23|Creuse
24|Dordogne
25|Doubs
26|Drôme
27|Eure
28|Eure-et-Loir
29|Finistère
30|Gard
31|Haute-Garonne
32|Gers
33|Gironde
34|Hérault
35|Ille-et-Vilaine
36|Indre
37|Indre-et-Loire
38|Isère
39|Jura
40|Landes
41|Loir-et-Cher
42|Loire
43|Haute-Loire
44|Loire-Atlantique
45|Loiret
46|Lot
47|Lot-et-Garonne
48|Lozère
49|Maine-et-Loire
50|Manche
51|Marne
52|Haute-Marne
53|Mayenne
54|Meurthe-et-Moselle
55|Meuse
56|Morbihan
57|Moselle
58|Nièvre
59|Nord
60|Oise
61|Orne
62|Pas-de-Calais
63|Puy-de-Dôme
64|Pyrénées-Atlantiques
65|Hautes-Pyrénées
66|Pyrénées-Orientales
67|Bas-Rhin
68|Haut-Rhin
69|Rhône
70|Haute-Saône
71|Saône-et-Loire
72|Sarthe
73|Savoie
74|Haute-Savoie
75|Paris
76|Seine-Maritime
77|Seine-et-Marne
78|Yvelines
79|Deux-Sèvres
80|Somme
81|Tarn
82|Tarn-et-Garonne
83|Var
84|Vaucluse
85|Vendée
86|Vienne
87|Haute-Vienne
88|Vosges
89|Yonne
90|Territoire de Belfort
91|Essonne
92|Hauts-de-Seine
93|Seine-Saint-Denis
94|Val-de-Marne
95|Val-d’Oise
971|Guadeloupe
972|Martinique
973|Guyane
974|La Réunion
976|Mayotte`);

/* Population vers 2023, en millions (valeurs arrondies) */
const POP=lignes(`
Inde|1430
Chine|1410
États-Unis|335
Indonésie|278
Pakistan|240
Nigeria|224
Brésil|216
Bangladesh|173
Russie|144
Mexique|128
Éthiopie|127
Japon|124
Philippines|117
Égypte|113
RD Congo|102
Viêt Nam|99
Iran|89
Turquie|85
Allemagne|84
Thaïlande|72
Royaume-Uni|68
France|68
Tanzanie|67
Afrique du Sud|60
Italie|59
Kenya|55
Colombie|52
Corée du Sud|52
Espagne|48
Argentine|46
Algérie|45
Canada|39
Pologne|37
Maroc|37
Pérou|34
Madagascar|30
Côte d'Ivoire|29
Cameroun|28
Australie|26
Chili|20
Pays-Bas|18
Sénégal|18
Belgique|11.7
Cuba|11
Suède|10.5
Portugal|10.4
Grèce|10.3
Autriche|9.1
Suisse|8.8
Danemark|5.9
Finlande|5.5
Norvège|5.5
Irlande|5.2
Nouvelle-Zélande|5.2
Uruguay|3.4
Luxembourg|0.66
Islande|0.38
Monaco|0.038`).map(([n,v])=>[n,+v]);
const hab=m=>m>=1?`${virg(m>=10?Math.round(m):m)} millions`:`${Math.round(m*1000)} 000`;

const VILLES=lignes(`
Paris|48.86|2.35
Londres|51.51|-0.13
Madrid|40.42|-3.70
Rome|41.90|12.50
Berlin|52.52|13.40
Oslo|59.91|10.75
Stockholm|59.33|18.07
Helsinki|60.17|24.94
Reykjavik|64.15|-21.94
Moscou|55.76|37.62
Athènes|37.98|23.73
Lisbonne|38.72|-9.14
Alger|36.75|3.06
Tunis|36.81|10.18
Le Caire|30.04|31.24
Dakar|14.69|-17.47
Nairobi|-1.29|36.82
Le Cap|-33.92|18.42
New York|40.71|-74.01
Montréal|45.50|-73.57
Québec|46.81|-71.21
Mexico|19.43|-99.13
Rio de Janeiro|-22.91|-43.17
Buenos Aires|-34.60|-58.38
Tokyo|35.68|139.69
Pékin|39.90|116.40
Sydney|-33.87|151.21
Bombay|19.08|72.88
Bangkok|13.75|100.50
Marseille|43.30|5.37
Lille|50.63|3.06
Brest|48.39|-4.49
Strasbourg|48.57|7.75
Nice|43.70|7.26
Bordeaux|44.84|-0.58
Toulouse|43.60|1.44
Lyon|45.76|4.84
Chicago|41.88|-87.63
Los Angeles|34.05|-118.24
San Francisco|37.77|-122.42
Seattle|47.61|-122.33
Vancouver|49.28|-123.12
Toronto|43.65|-79.38
Istanbul|41.01|28.98
Barcelone|41.39|2.17
Venise|45.44|12.32
Édimbourg|55.95|-3.19
Dublin|53.35|-6.26
Varsovie|52.23|21.01
Bruxelles|50.85|4.35
Amsterdam|52.37|4.90
Genève|46.20|6.14
Lima|-12.05|-77.04
Santiago du Chili|-33.45|-70.67
Vladivostok|43.12|131.89`).map(([n,a,b])=>[n,+a,+b]);
const lat=v=>`${virg(Math.abs(v).toFixed(1))}° ${v>=0?'N':'S'}`, lon=v=>`${virg(Math.abs(v).toFixed(1))}° ${v>=0?'E':'O'}`;

/* Frontières terrestres, outre-mer et enclaves compris */
const VOIS=lignes(`
France|Belgique,Luxembourg,Allemagne,Suisse,Italie,Monaco,Espagne,Andorre,Brésil,Suriname,Pays-Bas
Espagne|France,Portugal,Andorre,Maroc,Royaume-Uni
Allemagne|Danemark,Pologne,Tchéquie,Autriche,Suisse,France,Luxembourg,Belgique,Pays-Bas
Italie|France,Suisse,Autriche,Slovénie,Saint-Marin,Vatican
Suisse|France,Allemagne,Autriche,Liechtenstein,Italie
Belgique|France,Luxembourg,Allemagne,Pays-Bas
Autriche|Allemagne,Tchéquie,Slovaquie,Hongrie,Slovénie,Italie,Suisse,Liechtenstein
Pologne|Allemagne,Tchéquie,Slovaquie,Ukraine,Biélorussie,Lituanie,Russie
Brésil|Uruguay,Argentine,Paraguay,Bolivie,Pérou,Colombie,Venezuela,Guyana,Suriname,France
Argentine|Chili,Bolivie,Paraguay,Brésil,Uruguay
Chine|Corée du Nord,Russie,Mongolie,Kazakhstan,Kirghizistan,Tadjikistan,Afghanistan,Pakistan,Inde,Népal,Bhoutan,Birmanie,Laos,Viêt Nam
Russie|Norvège,Finlande,Estonie,Lettonie,Lituanie,Pologne,Biélorussie,Ukraine,Géorgie,Azerbaïdjan,Kazakhstan,Chine,Mongolie,Corée du Nord
Inde|Pakistan,Chine,Népal,Bhoutan,Bangladesh,Birmanie
Mexique|États-Unis,Guatemala,Belize
Algérie|Maroc,Tunisie,Libye,Niger,Mali,Mauritanie
Turquie|Grèce,Bulgarie,Géorgie,Arménie,Azerbaïdjan,Iran,Irak,Syrie
Iran|Irak,Turquie,Arménie,Azerbaïdjan,Turkménistan,Afghanistan,Pakistan
Afrique du Sud|Namibie,Botswana,Zimbabwe,Mozambique,Eswatini,Lesotho
Nigeria|Bénin,Niger,Tchad,Cameroun
RD Congo|Congo,Centrafrique,Soudan du Sud,Ouganda,Rwanda,Burundi,Tanzanie,Zambie,Angola
Ukraine|Russie,Biélorussie,Pologne,Slovaquie,Hongrie,Roumanie,Moldavie
Hongrie|Autriche,Slovaquie,Ukraine,Roumanie,Serbie,Croatie,Slovénie
Pérou|Équateur,Colombie,Brésil,Bolivie,Chili
Thaïlande|Birmanie,Laos,Cambodge,Malaisie
Sénégal|Mauritanie,Mali,Guinée,Guinée-Bissau,Gambie
Mali|Algérie,Niger,Burkina Faso,Côte d'Ivoire,Guinée,Sénégal,Mauritanie
Niger|Algérie,Libye,Tchad,Nigeria,Bénin,Burkina Faso,Mali
Kazakhstan|Russie,Chine,Kirghizistan,Ouzbékistan,Turkménistan
Afghanistan|Iran,Turkménistan,Ouzbékistan,Tadjikistan,Chine,Pakistan
Luxembourg|France,Belgique,Allemagne
Pays-Bas|Belgique,Allemagne,France
Grèce|Albanie,Macédoine du Nord,Bulgarie,Turquie
Suède|Norvège,Finlande
Finlande|Suède,Norvège,Russie
Colombie|Panama,Venezuela,Brésil,Pérou,Équateur
Bolivie|Brésil,Paraguay,Argentine,Chili,Pérou`).map(([p,l])=>[idxP(p),l.split(',').map(idxP)]);

const CONTN=['🏰 Europe','🦁 Afrique','🏯 Asie','🌎 Amériques','🦘 Océanie'];
const CONT=[
 'France,Allemagne,Espagne,Italie,Portugal,Belgique,Pays-Bas,Suisse,Autriche,Pologne,Suède,Norvège,Finlande,Danemark,Irlande,Islande,Grèce,Hongrie,Roumanie,Bulgarie,Croatie,Serbie,Ukraine,Lituanie,Estonie,Lettonie,Slovaquie,Slovénie,Albanie,Moldavie,Biélorussie,Monaco,Luxembourg,Malte,Andorre,Liechtenstein,Monténégro',
 'Maroc,Algérie,Tunisie,Libye,Égypte,Sénégal,Mali,Niger,Tchad,Nigeria,Ghana,Côte d\'Ivoire,Cameroun,Gabon,Kenya,Éthiopie,Somalie,Tanzanie,Ouganda,Rwanda,Angola,Zambie,Zimbabwe,Mozambique,Madagascar,Namibie,Botswana,Afrique du Sud,Mauritanie,Burkina Faso,Bénin,Togo,Guinée,Soudan,Érythrée,Malawi,Lesotho,Djibouti,Burundi,Liberia,Sierra Leone,Gambie',
 'Chine,Japon,Inde,Pakistan,Bangladesh,Népal,Bhoutan,Sri Lanka,Thaïlande,Viêt Nam,Laos,Cambodge,Birmanie,Malaisie,Indonésie,Philippines,Mongolie,Corée du Sud,Corée du Nord,Iran,Irak,Syrie,Jordanie,Liban,Israël,Arabie saoudite,Yémen,Oman,Qatar,Koweït,Émirats arabes unis,Afghanistan,Ouzbékistan,Kirghizistan,Tadjikistan,Turkménistan,Singapour,Brunei,Bahreïn,Maldives',
 'Canada,États-Unis,Mexique,Guatemala,Honduras,Nicaragua,Costa Rica,Panama,Cuba,Haïti,Jamaïque,République dominicaine,Colombie,Venezuela,Équateur,Pérou,Bolivie,Brésil,Paraguay,Uruguay,Argentine,Chili,Guyana,Suriname,Salvador,Belize,Bahamas,Trinité-et-Tobago',
 'Australie,Nouvelle-Zélande,Fidji,Samoa,Tonga,Vanuatu,Papouasie-Nouvelle-Guinée,Kiribati,Tuvalu,Nauru,Palaos,Îles Salomon,Micronésie,Îles Marshall'
].flatMap((t,k)=>t.split(',').map(n=>[NOMP[idxP(n)],k]));

const LETT='Allemagne,Argentine,Australie,Autriche,Belgique,Brésil,Bulgarie,Cambodge,Cameroun,Canada,Chili,Colombie,Croatie,Danemark,Égypte,Équateur,Espagne,Estonie,Éthiopie,Finlande,Grèce,Guatemala,Hongrie,Indonésie,Irlande,Islande,Jamaïque,Japon,Kenya,Liban,Madagascar,Malaisie,Mexique,Mongolie,Maroc,Népal,Nigeria,Norvège,Nouvelle-Zélande,Ouganda,Pakistan,Paraguay,Pérou,Philippines,Pologne,Portugal,Roumanie,Sénégal,Singapour,Suède,Suisse,Thaïlande,Tunisie,Turquie,Ukraine,Uruguay,Venezuela,Viêt Nam,Zimbabwe,Afrique du Sud,Arabie saoudite,Corée du Sud,Costa Rica,Sri Lanka'.split(',').map(idxP);

/* Boussole : 8 directions */
const DIRS=['↖️','⬆️','↗️','⬅️','💰','➡️','↙️','⬇️','↘️'], DIRN=['Nord-Ouest','Nord','Nord-Est','Ouest','','Est','Sud-Ouest','Sud','Sud-Est'];
const dir=(g,t)=>(Math.sign((t/7|0)-(g/7|0))+1)*3+Math.sign(t%7-g%7)+1;

const classementW=e=>S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌')).join('')||aucun;
const DUREE_CT=40000;

/* ======================= LES 20 JEUX ======================= */
Object.assign(JEUX,{
 a2drapeaux:mq({ico:'🏳️',nom:'Drapeaux dessinés',txt:'Reconnais le pays à son drapeau, vite !',n:10,duree:12000,
  debut(e){ e.q=tirerNeuf('A2DRAP',DRAPEAUX.length,10); },
  gen:e=>{ const k=e.q[e.i], f=DRAPEAUX[k][2], meme=melange(DRAPEAUX.filter((d,j)=>j!==k&&d[2]===f)).slice(0,2), reste=melange(DRAPEAUX.filter((d,j)=>j!==k&&!meme.includes(d))).slice(0,3-meme.length);
   return qm(`<p>À quel pays appartient ce drapeau ?</p>${drap(k,'min(72vw,240px)')}`,DRAPEAUX[k][0],[...meme,...reste].map(d=>d[0])); }}),

 a2peuple:mq({ico:'👥',nom:'Le plus peuplé',txt:'Deux pays : lequel a le plus d’habitants ?',n:10,duree:9000,
  gen:()=>{ let a,b; do [a,b]=melange(POP); while(Math.max(a[1],b[1])/Math.min(a[1],b[1])<1.3); const m=a[1]>b[1]?a:b, c=[a,b];
   return {q:'<h2>Lequel a le plus d’habitants ?</h2>',c:c.map(x=>x[0]),b:c.indexOf(m),x:'👥 '+c.map(x=>`${x[0]} : ≈ ${hab(x[1])}`).join(' · ')}; }}),

 a2carte:mq({ico:'🧭',nom:'Nord, sud, est, ouest',txt:'Quelle ville est la plus au nord… ou à l’est ?',n:10,duree:10000,
  gen:()=>{ const n=hasard(2); let a,b; do [a,b]=melange(VILLES); while(n?Math.abs(a[1]-b[1])<1.5:(Math.abs(a[2]-b[2])<3||Math.abs(a[2]-b[2])>150)); const v=n?(a[1]>b[1]?a:b):(a[2]>b[2]?a:b), c=[a,b];
   return {q:`<h2>Quelle ville est la plus ${n?'au nord ⬆️':'à l’est ➡️'} ?</h2>`,c:c.map(x=>x[0]),b:c.indexOf(v),x:'📍 '+c.map(x=>`${x[0]} : ${n?lat(x[1]):lon(x[2])}`).join(' · ')}; }}),

 a2depts:mq({ico:'🇫🇷',nom:'Les départements',txt:'Numéros et noms des départements français',n:10,duree:10000,
  debut(e){ e.q=tirerNeuf('A2DEP',DEP.length,10); },
  gen:e=>{ const k=e.q[e.i], [n,d]=DEP[k], aut=melange(DEP.filter((_,j)=>j!==k)).slice(0,3);
   return hasard(2)?qm(`<p>Quel département porte le numéro</p><div class="gros">${n}</div>`,d,aut.map(x=>x[1]),`${n} : ${d}`):qm(`<p>Quel est le numéro de ce département ?</p><h2>${d}</h2>`,n,aut.map(x=>x[0]),`${d} : ${n}`); }}),

 a2anachro:mq({ico:'🕰️',nom:'L’anachronisme',txt:'Un objet n’a rien à faire à cette époque : lequel ?',n:8,duree:14000,pause:5000,
  debut(e){ e.q=tirerNeuf('A2ANA',ANA.length,8); },
  gen:e=>{ const A=ANA[e.q[e.i]]; return qm(`<p>📍 ${A[0]}</p><h2>Quel objet est un anachronisme ?</h2>`,A[1],A.slice(2,5),'🕰️ '+A[5]); }}),

 a2avantapres:{ico:'⏳',nom:'Avant ou après ?',txt:'Avant ou après l’événement repère ? Une erreur et tu sors',
  init(e){ e.v=actifs(); e.i=0; e.k=0; e.m=0; e.p=melange([...EV.keys()]); e.ref=e.p.pop(); this.tour(e); },
  tour(e){ e.v=e.v.filter(vivant); if(actifs().length<2) return terminer(); if(!e.v.length) e.v=actifs(); e.r={}; e.g=e.fm=false;
   do{ if(!e.p.length) e.p=melange([...EV.keys()]); e.x=e.p.pop(); }while(EV[e.x][1]===EV[e.ref][1]); phase('q',12000); },
  action(e,p,a){ if(S.p!=='q'||!e.v.includes(p)||e.r[p]!==undefined||![0,1].includes(a.c)) return; e.r[p]=a.c; if(e.v.every(i=>e.r[i]!==undefined||!vivant(i))) this.res(e); },
  res(e){ e.bon=EV[e.x][1]>EV[e.ref][1]?1:0; const s=e.v.filter(i=>e.r[i]===e.bon); for(const i of s) gagner(i,10); e.mort=s.length?e.v.filter(i=>!s.includes(i)):[]; if(s.length) e.v=s;
   if(e.v.length===1){ e.g=true; gagner(e.v[0],60); e.k++; } else if(++e.m>=10){ e.fm=true; for(const i of e.v) gagner(i,30); e.k++; } phase('res',4500); },
  fin(e){ if(S.p==='q') return this.res(e); e.ref=e.x; if(e.g||e.fm){ if(e.k>=3) return terminer(); e.v=actifs(); e.m=0; } if(++e.i>=40) terminer(); else this.tour(e); },
  vue(e){ const res=S.p==='res', d=e.v.includes(moi), R=EV[e.ref], X=EV[e.x];
   return {a:`<p class="centre">Manche ${Math.min(3,e.k+(res&&(e.g||e.fm)?0:1))} sur 3 · encore ${e.v.length} en jeu</p><div class="carte centre"><p>📌 Repère</p><h2>${R[0]}</h2><p><b>${an(R[1])}</b></p></div>`,
    b:`<div class="carte centre"><p>Cet événement a eu lieu…</p><h2>${X[0]}</h2>${res?`<p><b>${an(X[1])}</b> : ${e.bon?'après ⏩':'avant ⏪'}</p>`:''}</div>`,
    d:res?`<h2 class="centre">${e.g?'🏆 '+nom(e.v[0])+' gagne la manche !':e.fm?'🤝 Increvables ! Les survivants se partagent la manche':e.mort.length?'💀 Éliminé : '+e.mort.map(nom).join(', '):'Personne n’est éliminé !'}</h2>`
     :!d?'<h2 class="centre">💀 Éliminé, attends la manche suivante</h2>':e.r[moi]===undefined?`<div class="choix"><button data-a='{"c":0}'>⏪ Avant</button><button data-a='{"c":1}'>⏩ Après</button></div>`:attente(e),
    ...(!res&&d&&e.r[moi]===undefined?{f:'<p class="centre">Un mauvais choix et tu es éliminé de la manche. Dernier debout : +60 !</p>'}:{})}; }},

 a2frise:{ico:'📜',nom:'La frise',txt:'Chacun son tour, glisse l’événement au bon endroit',
  init(e){ e.o=melange(actifs()); e.t=0; e.n=0; e.N=Math.max(6,Math.min(20,e.o.length*3)); e.p=melange([...EV.keys()]); e.f=[e.p.pop()]; e.der=null; this.tour(e); },
  tour(e){ for(let k=0;k<e.o.length&&!vivant(e.o[e.t]);k++) e.t=(e.t+1)%e.o.length; if(actifs().length<2||e.n>=e.N) return terminer(); e.c=e.p.pop(); phase('tour',25000); },
  jouer(e,s){ const y=EV[e.c][1], f=e.f, p=e.o[e.t], ok=s>=0&&(s===0||EV[f[s-1]][1]<=y)&&(s===f.length||y<=EV[f[s]][1]); if(ok){ f.splice(s,0,e.c); gagner(p,20+5*Math.min(6,f.length)); } e.der={p,c:e.c,ok}; e.n++; e.t=(e.t+1)%e.o.length; phase('vu',3500); },
  action(e,p,a){ if(S.p==='tour'&&p===e.o[e.t]&&Number.isInteger(a.s)&&a.s>=0&&a.s<=e.f.length) this.jouer(e,a.s); },
  fin(e){ if(S.p==='tour') this.jouer(e,-1); else this.tour(e); },
  vue(e){ const moiT=S.p==='tour'&&e.o[e.t]===moi, ici=i=>moiT?`<button class="pri" data-a='{"s":${i}}' style="padding:7px;width:100%">📍 Ici</button>`:'';
   const tete=S.p==='tour'?`<h2 class="centre">${moiT?'À toi ! Où placer cet événement ?':'Au tour de '+nom(e.o[e.t])}</h2><div class="carte centre"><h2>${EV[e.c][0]}</h2></div>`
    :`<div class="carte centre"><h2>${e.der.ok?'✅ Bien placé !':'❌ Raté, la carte est défaussée'}</h2><p>${EV[e.der.c][0]} : <b>${an(EV[e.der.c][1])}</b></p><p>Joué par ${nom(e.der.p)}</p></div>`;
   let l=''; e.f.forEach((c,i)=>{ l+=ici(i)+rang(EV[c][0],an(EV[c][1])); }); l+=ici(e.f.length);
   return {a:`<p class="centre">Tour ${Math.min(e.n+1,e.N)} sur ${e.N} · ${e.f.length} événement${e.f.length>1?'s':''} sur la frise</p>`+tete,b:`<div class="carte" style="display:grid;gap:4px"><p class="centre">⬆️ Le plus ancien</p>${l}<p class="centre">⬇️ Le plus récent</p></div>`}; }},

 a2chrono:{ico:'🗓️',nom:'Remets dans l’ordre',txt:'4 événements à classer du plus ancien au plus récent',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.ok={}; let l; do l=melange([...EV.keys()]).slice(0,4); while(l.some((a,i)=>l.some((b,j)=>i!==j&&Math.abs(EV[a][1]-EV[b][1])<5)));
   e.q=l; e.bon=[0,1,2,3].sort((a,b)=>EV[l[a]][1]-EV[l[b]][1]); phase('go',35000); },
  action(e,p,a){ if(S.p!=='go'||e.r[p]!==undefined||!Array.isArray(a.o)||a.o.length!==4||new Set(a.o).size!==4||!a.o.every(x=>[0,1,2,3].includes(x))) return;
   const n=a.o.filter((x,i)=>x===e.bon[i]).length; e.ok[p]=n; e.r[p]=n*15+(n===4?40+Math.round(20*Math.max(0,S.fin-Date.now())/35000):0); gagner(p,e.r[p]); if(tous(e.r)) phase('res',6000); },
  fin(e){ if(S.p==='go') phase('res',6000); else if(++e.i<6) this.tour(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='go'||e.r[moi]!==undefined||L.env) return; L.o??=[]; if(v==='x'){ L.o=[]; return; } const k=+v; if(!(k>=0&&k<4)||L.o.includes(k)) return; L.o.push(k); if(L.o.length===4){ L.env=1; agir({o:L.o}); } },
  vue(e){ const a=`<p class="centre">Série ${e.i+1} sur 6</p>`, L=locJ('a2chrono'+S.pas); L.o??=[];
   if(S.p==='res') return {a,b:`<div class="carte"><h2>Le bon ordre</h2>${e.bon.map(k=>rang(EV[e.q[k]][0],an(EV[e.q[k]][1]))).join('')}</div>`,d:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),`${e.ok[i]}/4 · +${e.r[i]}`)).join('')||aucun};
   if(e.r[moi]!==undefined||L.env) return {a,b:'<h2 class="centre">✅ Envoyé !</h2>',d:attente(e)};
   return {a:a+'<h2 class="centre">Touche-les du plus ancien au plus récent</h2>',b:`<div style="display:grid;gap:8px">${e.q.map((c,k)=>{ const n=L.o.indexOf(k); return `<button data-l="${k}" class="${n>=0?'sel':''}" style="text-align:left">${n>=0?`<b>${n+1}.</b> `:''}${EV[c][0]}</button>`; }).join('')}</div>`,
    d:L.o.length?'<button data-l="x" style="width:100%">↩️ Recommencer</button>':''}; }},

 a2date:{ico:'📅',nom:'En quelle année ?',txt:'Tape l’année de l’événement : le plus proche gagne',
  init(e){ e.q=melange([...EV.keys()].filter(i=>EV[i][1]>0)).slice(0,6); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; phase('q',20000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined) return; const m=String(a.x??'').slice(0,20).match(/\d{1,4}/); if(!m) return; e.r[p]=+m[0]; if(tous(e.r)) this.res(e); },
  res(e){ const y=EV[e.q[e.i]][1], ec=p=>Math.abs(e.r[p]-y), l=Object.keys(e.r).sort((a,b)=>ec(a)-ec(b));
   for(const p of l){ const d=ec(p), k=l.findIndex(q=>ec(q)===d); e.w[p]=d===0?100:d>300?0:[70,45,30,15][Math.min(3,k)]; if(e.w[p]) gagner(p,e.w[p]); } phase('res',5500); },
  fin(e){ if(S.p==='q') return this.res(e); if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const E=EV[e.q[e.i]], a=`<p class="centre">${e.i+1} sur 6</p><div class="carte centre"><p>En quelle année ?</p><h2>${E[0]}</h2>${S.p==='res'?`<div class="gros">${E[1]}</div>`:''}</div>`;
   if(S.p==='res') return {a,b:S.ordre.filter(i=>e.r[i]!==undefined).sort((x,z)=>Math.abs(e.r[x]-E[1])-Math.abs(e.r[z]-E[1])).map(i=>rang(`${nom(i)} : ${e.r[i]}`,(e.r[i]===E[1]?'🎯 pile ! ':`écart ${Math.abs(e.r[i]-E[1])} · `)+'+'+(e.w[i]||0))).join('')||aucun};
   return {a,b:e.r[moi]!==undefined?`<h2 class="centre">Tu as dit ${e.r[moi]}</h2>${attente(e)}`:saisie('L’année, par exemple 1850…',4,'numeric')}; }},

 a2lettres:{ico:'🔡',nom:'Pays en pointillés',txt:'Les lettres apparaissent une à une : trouve le pays',
  init(e){ e.q=tirerNeuf('A2LETT',LETT.length,6); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.f=[]; e.n=LETT[e.q[e.i]]; e.ord=melange([...NOMP[e.n]].map((c,i)=>/\p{L}/u.test(c)?i:-1).filter(i=>i>=0)); phase('q',30000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]||typeof a.x!=='string') return; if(trouveP(a.x)===e.n){ e.r[p]=Math.round(30+70*Math.max(0,S.fin-Date.now())/30000); gagner(p,e.r[p]); if(tous(e.r)) phase('res',3500); } else e.f=[...e.f,[p,a.x.slice(0,30)]].slice(-5); },
  fin(e){ if(S.p==='q') phase('res',3500); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const m=NOMP[e.n], res=S.p==='res', k=res?99:Math.min(e.ord.length-1,Math.floor((30000-Math.max(0,S.fin-Date.now()))/2800)), vis=new Set(e.ord.slice(0,k));
   const t=[...m].map((c,i)=>/\p{L}/u.test(c)?(res||vis.has(i)?c.toUpperCase():'_'):c===' '?'&nbsp;':esc(c)).join(' ');
   return {a:`<p class="centre">${e.i+1} sur 6 · ${e.ord.length} lettres · une nouvelle toutes les 3 s</p><div class="mot centre" style="font-size:1.6rem;letter-spacing:.1em">${t}</div>`,
    b:res?`<p class="centre">${Object.keys(e.r).map(i=>nom(i)+' +'+e.r[i]).join(' · ')||'Personne n’a trouvé !'}</p>`:e.r[moi]?`<h2 class="centre">✅ Trouvé ! +${e.r[moi]}</h2>`:saisie('Le pays…',40)+'<p class="centre">Tape le nom du pays dès que tu l’as reconnu : plus tu es rapide, plus tu gagnes.</p>',
    f:res?'':`<p>${e.f.map(([p,x])=>`<b>${nom(p)}</b> : ${esc(x)}`).join('<br>')}</p>`}; }},

 a2monuments:{ico:'🏛️',nom:'Monument mystère',txt:'Trois indices de plus en plus faciles : réponds tôt !',libre:true,
  init(e){ e.q=tirerNeuf('A2MONU',MONU.length,6); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.k=0; const m=e.q[e.i]; e.c=melange([m,...melange([...MONU.keys()].filter(j=>j!==m)).slice(0,5)]); phase('i',9000); },
  action(e,p,a){ if(S.p!=='i'||a.i!==e.i||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.c.length) return; e.r[p]=a.c; if(e.c[a.c]===e.q[e.i]){ e.w[p]=[100,60,30][e.k]; gagner(p,e.w[p]); } if(tous(e.r)) phase('res',4500); },
  fin(e){ if(S.p==='i'){ if(++e.k<3) phase('i',9000); else phase('res',4500); } else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const M=MONU[e.q[e.i]], res=S.p==='res', m=e.r[moi], bon=e.c.indexOf(e.q[e.i]);
   const ind=M.slice(1,res?4:e.k+2).map((x,k)=>`<p>${['🔎','🔍','💡'][k]} ${x}</p>`).join('');
   const bt=e.c.map((j,k)=>`<button data-a='{"c":${k},"i":${e.i}}' ${res||m!==undefined?'disabled style="opacity:1"':''} class="${res&&k===bon?'bon plein':m===k?(res?'faux plein':'sel'):''}">${MONU[j][0]}</button>`).join('');
   return {a:`<p class="centre">${e.i+1} sur 6 · indice ${Math.min(3,e.k+1)} sur 3${res?'':' · '+[100,60,30][e.k]+' points en jeu'}</p><h2 class="centre">${res?MONU[e.q[e.i]][0]:'Quel est ce monument ?'}</h2><div class="carte">${ind}</div>`,b:`<div class="choix">${bt}</div>`,d:res?classementW(e):m!==undefined?attente(e):''}; }},

 a2pari:{ico:'🏞️',nom:'Le pari des fleuves',txt:'Fleuves et montagnes : mise tes jetons sur ta réponse',
  init(e){ e.q=tirerNeuf('A2FLEU',FLEUVES.length,8); e.i=0; e.j={}; for(const i of actifs()) e.j[i]=100; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.d={}; const f=FLEUVES[e.q[e.i]]; e.c=qm(f[0],f[1],f.slice(2)); phase('q',20000); },
  action(e,p,a){ if(S.p!=='q'||e.j[p]===undefined||e.r[p]||!Number.isInteger(a.c)||a.c<0||a.c>3||![10,25,50].includes(a.m)) return; e.r[p]={c:a.c,m:Math.min(a.m,Math.max(10,e.j[p]))}; if(tous(e.r)) this.res(e); },
  res(e){ for(const p in e.r){ const {c,m}=e.r[p], v=c===e.c.b?m:-m; e.d[p]=v; e.j[p]=Math.max(0,e.j[p]+v); } phase('res',5000); },
  fin(e){ if(S.p==='q') return this.res(e); if(++e.i<8) this.tour(e); else { for(const p in e.j) if(e.j[p]>0) gagner(p,e.j[p]); terminer(); } },
  vue(e){ const res=S.p==='res', mien=e.r[moi], {q,c,b}=e.c;
   const jet=`<div class="carte">${S.ordre.filter(i=>e.j[i]!==undefined).sort((x,y)=>e.j[y]-e.j[x]).map(i=>rang(nom(i)+(res&&e.d[i]!==undefined?` <small>(${e.d[i]>0?'+':''}${e.d[i]})</small>`:''),e.j[i]+' 🪙')).join('')}</div>`;
   let corps;
   if(res) corps=`<div class="choix">${c.map((t,i)=>`<button disabled style="opacity:1" class="${i===b?'bon plein':mien&&mien.c===i?'faux plein':''}">${t}</button>`).join('')}</div>`;
   else if(mien) corps=`<h2 class="centre">Tu mises ${mien.m} 🪙 sur « ${c[mien.c]} »</h2>${attente(e)}`;
   else if(e.j[moi]===undefined) corps='<p class="centre">Tu joueras à la prochaine partie.</p>';
   else corps=`<div style="display:grid;gap:8px">${c.map((t,i)=>`<div class="carte" style="display:grid;grid-template-columns:1fr repeat(3,auto);gap:6px;align-items:center;padding:8px 10px"><b>${t}</b>${[10,25,50].map(m=>`<button data-a='{"c":${i},"m":${m}}' style="padding:10px 11px">${m}</button>`).join('')}</div>`).join('')}</div><p class="centre">Touche ta mise à côté de ta réponse. Juste : tu gagnes la mise. Faux : tu la perds.</p>`;
   return {a:`<p class="centre">${e.i+1} sur 8</p><div class="carte centre"><h2>${q}</h2></div>`,b:corps,d:jet}; }},

 a2enchere:{ico:'🔨',nom:'L’enchère du savoir',txt:'Histoire : le plus gros miseur répond seul',
  init(e){ e.q=tirerNeuf('A2HIST',HIST.length,6); e.i=0; e.j={}; for(const i of actifs()) e.j[i]=100; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.pr={}; e.ch=null; e.rep=-1; phase('mise',15000); },
  action(e,p,a){ if(e.j[p]===undefined) return;
   if(S.p==='mise'&&e.r[p]===undefined&&Number.isInteger(a.m)&&a.m>=0&&a.m<=e.j[p]){ e.r[p]=a.m; if(actifs().every(i=>e.r[i]!==undefined||e.j[i]===undefined)) this.ouvrir(e); }
   else if(S.p==='rep'&&p===e.ch&&e.rep<0&&Number.isInteger(a.c)&&a.c>=0&&a.c<4){ e.rep=a.c; this.res(e); }
   else if(S.p==='rep'&&p!==e.ch&&e.pr[p]===undefined&&[0,1].includes(a.p)) e.pr[p]=a.p; },
  ouvrir(e){ let l=Object.keys(e.r).filter(vivant); if(!l.length){ l=actifs().filter(i=>e.j[i]!==undefined); for(const i of l) e.r[i]=0; } const mx=Math.max(...l.map(p=>e.r[p]));
   e.ch=pif(l.filter(p=>e.r[p]===mx)); e.mi=mx; const h=HIST[e.q[e.i]]; e.c=qm(h[1],h[2],h.slice(3)); phase('rep',15000); },
  res(e){ e.ok=e.rep===e.c.b; const ch=e.ch, autres=Object.keys(e.j).filter(i=>i!==ch&&vivant(i));
   if(e.ok) e.j[ch]+=Math.max(e.mi,10); else { e.j[ch]=Math.max(0,e.j[ch]-e.mi); const part=autres.length?Math.floor(e.mi/autres.length):0; for(const i of autres) e.j[i]+=part; }
   for(const p in e.pr) if(e.j[p]!==undefined&&(e.pr[p]===1)===e.ok) e.j[p]+=10; phase('res',5000); },
  fin(e){ if(S.p==='mise') this.ouvrir(e); else if(S.p==='rep') this.res(e); else if(++e.i<6) this.tour(e); else { for(const p in e.j) if(e.j[p]>0) gagner(p,e.j[p]); terminer(); } },
  vue(e){ const H=HIST[e.q[e.i]], a=`<p class="centre">Manche ${e.i+1} sur 6 · thème : <b>${H[0]}</b></p>`;
   const jet=`<div class="carte">${S.ordre.filter(i=>e.j[i]!==undefined).sort((x,y)=>e.j[y]-e.j[x]).map(i=>rang(nom(i)+(S.p!=='mise'&&e.r[i]!==undefined?` <small>a misé ${e.r[i]}</small>`:''),e.j[i]+' 🪙')).join('')}</div>`;
   if(S.p==='mise'){ const j=e.j[moi]; return {a:a+'<h2 class="centre">Combien mises-tu pour avoir le droit de répondre ?</h2>',
    b:j===undefined?'<p class="centre">Tu joueras à la prochaine partie.</p>':e.r[moi]!==undefined?`<h2 class="centre">Mise secrète : ${e.r[moi]} 🪙</h2>${attente(e)}`
     :`<div class="choix" style="grid-template-columns:repeat(3,1fr)">${[...new Set([0,10,20,40,60,j].filter(m=>m<=j))].map(m=>`<button data-a='{"m":${m}}'>${m===j&&m>0?'Tapis ! ':''}${m} 🪙</button>`).join('')}</div><p class="centre">Le plus gros miseur répond seul. Juste : il gagne sa mise. Faux : il la perd et elle est partagée entre les autres.</p>`,d:jet}; }
   const {q,c,b}=e.c, ch=e.ch===moi, res=S.p==='res';
   const bt=c.map((t,n)=>`<button ${ch&&!res?`data-a='{"c":${n}}'`:'disabled style="opacity:1"'} class="${res&&n===b?'bon plein':res&&n===e.rep?'faux plein':''}">${t}</button>`).join('');
   return {a:a+`<h2 class="centre">🔨 ${nom(e.ch)} remporte l’enchère avec ${e.mi} 🪙</h2><div class="carte centre"><h2>${q}</h2></div>`,b:`<div class="choix">${bt}</div>`,
    c:res?`<h2 class="centre">${e.ok?'✅ Bonne réponse !':'❌ Raté !'}</h2>`:ch?'<p class="centre">À toi de répondre, seul !</p>':e.j[moi]===undefined?'':e.pr[moi]===undefined?`<p class="centre">Va-t-il réussir ? (+10 🪙 si tu vois juste)</p><div class="choix"><button data-a='{"p":1}'>👍 Oui</button><button data-a='{"p":0}'>👎 Non</button></div>`:`<p class="centre">Ton pronostic : ${e.pr[moi]?'👍':'👎'}</p>`,d:jet}; }},

 a2expedition:{ico:'🗺️',nom:'L’expédition',txt:'Coopération : chacun a un indice, trouvez le pays ensemble',
  init(e){ e.q=tirerNeuf('A2EXPE',EXPE.length,8); e.i=0; e.ok=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; const m=e.q[e.i]; e.c=melange([m,...melange([...EXPE.keys()].filter(j=>j!==m)).slice(0,5)]); phase('q',45000); },
  action(e,p,a){ if(S.p!=='q'||!Number.isInteger(a.c)||a.c<0||a.c>=e.c.length) return; e.r[p]=a.c; if(tous(e.r)) this.res(e); },
  res(e){ const n={}; for(const p in e.r) n[e.r[p]]=(n[e.r[p]]||0)+1; const mx=Math.max(0,...Object.values(n)), top=Object.keys(n).filter(k=>n[k]===mx).map(Number);
   e.choix=top.length?pif(top):-1; e.bon=e.c.indexOf(e.q[e.i]); e.gagne=e.choix===e.bon; if(e.gagne){ e.ok++; for(const p of actifs()) gagner(p,40); } for(const p in e.r) if(e.r[p]===e.bon) gagner(p,15); phase('res',6500); },
  fin(e){ if(S.p==='q') return this.res(e); if(++e.i<8) this.tour(e); else terminer(); },
  vue(e){ const E=EXPE[e.q[e.i]], k=Math.max(0,S.ordre.indexOf(moi)), res=S.p==='res', votes=j=>S.ordre.filter(p=>e.r[p]===j).map(nom).join(', ');
   return {a:`<p class="centre">Étape ${e.i+1} sur 8 · pays trouvés par l’équipe : ${e.ok}</p>`+(res?`<div class="carte centre"><p>Les trois indices</p>${E.slice(1).map(x=>`<p>• ${x}</p>`).join('')}</div>`:`<div class="carte centre"><p>🧭 Ton indice (les autres en ont un différent)</p><h2>${E[1+(k+e.i)%3]}</h2></div>`),
    b:`<div class="choix">${e.c.map((j,n)=>`<button data-a='{"c":${n}}' ${res?'disabled style="opacity:1"':''} class="${res&&n===e.bon?'bon plein':res&&n===e.choix?'faux plein':e.r[moi]===n?'sel':''}">${EXPE[j][0]}<br><small>${votes(n)}</small></button>`).join('')}</div>`,
    d:res?`<h2 class="centre">${e.gagne?'🎉 Bravo l’équipe, c’était bien '+E[0]+' !':'😬 Raté… c’était '+E[0]}</h2>`:'<p class="centre">Partagez vos indices dans le 💬 puis votez. L’équipe répond ce que la majorité a choisi : bonne réponse, +40 pour tout le monde !</p>'}; }},

 a2memoire:{ico:'🧠',nom:'Mémoire de cartographe',txt:'Retiens où sont les 9 drapeaux',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.g=melange([...DRAPEAUX.keys()]).slice(0,9); e.k=hasard(9); phase('voir',Math.max(3500,6500-e.i*600)); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>8) return; e.r[p]=a.c; if(a.c===e.k){ e.w[p]=Math.round(40+60*Math.max(0,S.fin-Date.now())/10000); gagner(p,e.w[p]); } if(tous(e.r)) phase('rep',3500); },
  fin(e){ if(S.p==='voir') phase('q',10000); else if(S.p==='q') phase('rep',3500); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">${e.i+1} sur 6</p>`, st='max-width:min(420px,58dvh);--ft:.9rem';
   if(S.p==='voir') return {a:a+'<h2 class="centre">Retiens bien où est chaque drapeau !</h2>',b:gx(3,e.g.map(j=>`<button disabled>${drap(j,'84%')}<small>${DRAPEAUX[j][0]}</small></button>`),st)};
   const res=S.p==='rep', m=e.r[moi];
   return {a:a+`<h2 class="centre">Où était le drapeau : ${DRAPEAUX[e.g[e.k]][0]} ?</h2>`,b:gx(3,e.g.map((j,n)=>`<button data-a='{"c":${n}}' ${res||m!==undefined?'disabled':''} class="${res&&n===e.k?'bon':m===n?(res?'faux':'sel'):''}">${res?drap(j,'84%'):'<i>❔</i>'}</button>`),st),d:res?classementW(e):m!==undefined?attente(e):''}; }},

 a2boussole:{ico:'💰',nom:'Le trésor à la boussole',txt:'Creuse : ta boussole t’indique la direction du trésor',
  init(e){ e.m=0; this.carte(e); },
  carte(e){ e.t=hasard(49); e.d=Array.from({length:49},()=>pif(['','','🌴','🌲','⛰️','🌾','🪨','🌵'])); e.r={}; e.ok={}; e.dr={}; e.n=0; phase('go',15000); },
  enJeu(e){ return actifs().filter(p=>!e.ok[p]); },
  action(e,p,a){ if(S.p!=='go'||e.ok[p]||e.dr[p]===e.n||!Number.isInteger(a.c)||a.c<0||a.c>48) return; const l=e.r[p]||=[]; if(l.includes(a.c)) return; l.push(a.c); e.dr[p]=e.n;
   if(a.c===e.t){ e.ok[p]=e.n+1; gagner(p,Math.max(20,100-e.n*15)+(Object.keys(e.ok).length===1?20:0)); } if(this.enJeu(e).every(q=>e.dr[q]===e.n)) this.suite(e); },
  suite(e){ e.n++; if(!this.enJeu(e).length||e.n>=7) phase('res',5000); else phase('go',15000); },
  fin(e){ if(S.p==='go') this.suite(e); else if(++e.m<2) this.carte(e); else terminer(); },
  vue(e){ const res=S.p==='res', l=e.r[moi]||[], peut=S.p==='go'&&!e.ok[moi]&&e.dr[moi]!==e.n&&vivant(moi);
   const b=Array.from({length:49},(_,i)=>{ const f=l.includes(i), tr=i===e.t&&(res||e.ok[moi]); return `<button ${peut&&!f?`data-a='{"c":${i}}'`:'disabled'} class="${tr?'bon':f?'ouv':''}" aria-label="Case ${i+1}">${tr?'💰':f?DIRS[dir(i,e.t)]:`<small style="opacity:.55">${e.d[i]}</small>`}</button>`; });
   const dern=l.length&&!e.ok[moi]?`<p class="centre">🧭 Direction du trésor : <b>${DIRN[dir(l.at(-1),e.t)]}</b> ${DIRS[dir(l.at(-1),e.t)]}</p>`:'';
   return {a:`<p class="centre">Carte ${e.m+1} sur 2 · coup ${Math.min(7,e.n+1)} sur 7</p><h2 class="centre">${res?'Le trésor était ici 💰':e.ok[moi]?'💰 Trouvé ! On attend les autres…':peut?'Où creuses-tu ?':'⏳ Attends le coup suivant…'}</h2>${dern}`,
    b:gx(7,b,'max-width:min(440px,56dvh);gap:4px;--ft:1.05rem'),c:res?'':'<p class="centre">Touche une case pour creuser. Chaque trou affiche une flèche vers le trésor. 7 coups maximum, le plus rapide gagne le plus.</p>',d:S.ordre.filter(i=>e.ok[i]).map(i=>rang(nom(i),'💰 en '+e.ok[i]+' coup'+(e.ok[i]>1?'s':''))).join('')}; }},

 a2voisins:{ico:'🧱',nom:'Les voisins',txt:'Cite un max de pays qui touchent celui-ci',
  init(e){ e.q=tirerNeuf('A2VOIS',VOIS.length,3); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.f={}; e.fb={}; e.w={}; phase('go',45000); },
  action(e,p,a){ if(S.p!=='go'||typeof a.x!=='string') return; const V=VOIS[e.q[e.i]][1], l=e.f[p]||=[];
   for(const m of a.x.slice(0,200).split(/[,;]/).slice(0,6)){ const t=m.trim(); if(!t) continue; const i=trouveP(t);
    if(i!==undefined&&V.includes(i)&&!l.includes(i)){ l.push(i); e.fb[p]='✅ '+NOMP[i]; } else e.fb[p]=i!==undefined&&l.includes(i)?'Déjà trouvé : '+NOMP[i]:'❌ '+(i!==undefined?NOMP[i]+' n’est pas un voisin':'« '+t.slice(0,30)+' » ? Pays inconnu'); }
   if(actifs().every(q=>(e.f[q]||[]).length===V.length)) this.res(e); },
  res(e){ for(const p in e.f){ e.w[p]=0; for(const i of e.f[p]) e.w[p]+=15+(Object.keys(e.f).every(q=>q===p||!e.f[q].includes(i))?10:0); if(e.w[p]) gagner(p,e.w[p]); } phase('res',7000); },
  fin(e){ if(S.p==='go') return this.res(e); if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const [P,V]=VOIS[e.q[e.i]], l=e.f[moi]||[], res=S.p==='res';
   const a=`<p class="centre">Pays ${e.i+1} sur 3 · frontières terrestres, outre-mer compris</p><div class="carte centre"><p>Les voisins de…</p><h2 style="font-size:2rem">${NOMP[P]}</h2><p>Il a <b>${V.length}</b> voisin${V.length>1?'s':''}. Un voisin que personne d’autre n’a trouvé : bonus !</p></div>`;
   if(res) return {a,b:`<div class="carte">${V.map(i=>rang(NOMP[i],S.ordre.filter(p=>(e.f[p]||[]).includes(i)).map(nom).join(', ')||'—')).join('')}</div>`,d:S.ordre.filter(p=>e.w[p]!==undefined).map(p=>rang(nom(p),'+'+e.w[p])).join('')};
   return {a,b:(l.length===V.length?'<h2 class="centre">🏆 Tu les as tous !</h2>':saisie('Un pays voisin…',40)+'<p class="centre">Un pays à la fois, ou plusieurs séparés par des virgules.</p>')+(e.fb[moi]?`<p class="centre">${esc(e.fb[moi])}</p>`:''),
    c:`<p class="centre">${l.map(i=>'✅ '+NOMP[i]).join(' · ')||'Aucun pour l’instant'}</p>`,d:`<p class="centre">${S.ordre.filter(p=>p!==moi).map(p=>nom(p)+' : '+(e.f[p]||[]).length).join(' · ')}</p>`}; }},

 a2atlas:{ico:'🔗',nom:'La chaîne des pays',txt:'Un pays qui commence par la dernière lettre du précédent',
  init(e){ e.v=melange(actifs()); e.t=0; e.u=[]; e.l=''; e.mort=[]; e.n=0; e.err=''; this.tour(e); },
  tour(e){ while(e.v.length>1&&!vivant(e.v[e.t])) this.elim(e); if(e.v.length<=1||e.n>=60) return this.finir(e); e.err=''; phase('tour',20000); },
  elim(e){ const p=e.v.splice(e.t,1)[0]; e.mort.push(p); if(e.t>=e.v.length) e.t=0; for(const q of e.v) gagner(q,10); },
  finir(e){ if(e.v.length===1) gagner(e.v[0],60); phase('res',5000); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.v[e.t]||typeof a.x!=='string') return; const x=a.x.trim().slice(0,40), i=trouveP(x);
   if(i===undefined){ e.err=`« ${x} » : je ne connais pas ce pays`; return; } if(e.u.includes(i)){ e.err=NOMP[i]+' a déjà été cité !'; return; }
   if(e.l&&prem(NOMP[i])!==e.l){ e.err=`${NOMP[i]} ne commence pas par ${e.l.toUpperCase()}`; return; }
   e.u.push(i); gagner(p,15); e.n++; const l=der(NOMP[i]); e.l=NOMP.some((n,j)=>!e.u.includes(j)&&prem(n)===l)?l:''; e.t=(e.t+1)%e.v.length; this.tour(e); },
  fin(e){ if(S.p==='tour'){ this.elim(e); this.tour(e); } else terminer(); },
  vue(e){ const ch=`<p class="centre">${e.u.slice(-8).map(i=>NOMP[i]).join(' → ')||'La chaîne est vide : à vous de la lancer !'}</p>`;
   if(S.p==='res') return {a:`<div class="carte centre"><h2>${e.v.length===1?'🏆 '+nom(e.v[0])+' gagne !':'Fin de la chaîne !'}</h2><p>${e.u.length} pays cités</p></div>`,b:ch};
   const cur=e.v[e.t], moiT=cur===moi;
   return {a:`<p class="centre">En jeu : ${e.v.map(nom).join(', ')}${e.mort.length?' · 💀 '+e.mort.map(nom).join(', '):''}</p><div class="carte centre"><p>${e.l?'Le prochain pays commence par':'N’importe quelle lettre !'}</p><div class="gros">${e.l?e.l.toUpperCase():'✨'}</div></div>`,
    b:moiT?`<h2 class="centre">À toi ! Pas de réponse à temps : éliminé</h2>${e.err?`<p class="centre">❌ ${esc(e.err)}</p>`:''}${saisie('Un pays…',40)}`:`<h2 class="centre">${nom(cur)} réfléchit…</h2>`,d:ch}; }},

 a2bluff:{ico:'🎭',nom:'Le faux historien',txt:'Invente une fausse anecdote crédible, puis trouve la vraie',
  init(e){ e.q=tirerNeuf('A2BLUF',BLUFF.length,4); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.x={}; e.r={}; e.o=[]; phase('ecrit',50000); },
  action(e,p,a){
   if(S.p==='ecrit'&&e.x[p]===undefined&&typeof a.x==='string'){ const t=a.x.replace(/\s+/g,' ').trim().slice(0,60); if(!t) return; if(norme(t)===norme(BLUFF[e.q[e.i]][1])){ e.x[p]=''; gagner(p,30); } else e.x[p]=t; if(tous(e.x)) this.vote(e); }
   else if(S.p==='vote'&&e.r[p]===undefined&&Number.isInteger(a.c)&&a.c>=0&&a.c<e.o.length&&e.o[a.c].a!==p){ e.r[p]=a.c; if(tous(e.r)) this.res(e); } },
  vote(e){ const vrai=BLUFF[e.q[e.i]][1], o=[{t:vrai,a:'v'}], deja=t=>o.some(x=>norme(x.t)===norme(t));
   for(const p of S.ordre) if(e.x[p]&&!deja(e.x[p])) o.push({t:e.x[p],a:p});
   for(const f of [...melange(BLUFF[e.q[e.i]][2]),...melange(FAUX_R)]){ if(o.length>=4) break; if(!deja(f)) o.push({t:f,a:'r'}); } e.o=melange(o); phase('vote',25000); },
  res(e){ for(const p in e.r){ const o=e.o[e.r[p]]; if(o.a==='v'){ if(e.x[p]!=='') gagner(p,50); } else if(S.j[o.a]&&o.a!==p) gagner(o.a,30); } phase('res',7500); },
  fin(e){ if(S.p==='ecrit') this.vote(e); else if(S.p==='vote') this.res(e); else if(++e.i<4) this.tour(e); else terminer(); },
  vue(e){ const q=esc(BLUFF[e.q[e.i]][0]).replace('___','<b style="color:var(--j)">______</b>'), a=`<p class="centre">Anecdote ${e.i+1} sur 4 · toutes sont vraies… sauf vos mensonges</p><div class="carte centre"><h2>${q}</h2></div>`;
   if(S.p==='ecrit') return {a,b:e.x[moi]!==undefined?`<h2 class="centre">${e.x[moi]?'✅ Ton mensonge est prêt':'😮 Tu connaissais la vraie réponse ! +30'}</h2><p class="centre">${Object.keys(e.x).length} sur ${actifs().length} ont écrit…</p>`
    :saisie('Invente une réponse crédible…',60)+'<p class="centre">Écris une fausse réponse qui a l’air vraie : chaque joueur piégé te rapporte 30 points.</p>'};
   if(S.p==='vote') return {a,b:e.r[moi]!==undefined?attente(e):`<div style="display:grid;gap:8px">${e.o.map((o,n)=>`<button ${o.a===moi?'disabled':`data-a='{"c":${n}}'`}>${esc(o.t)}${o.a===moi?' <small>(la tienne)</small>':''}</button>`).join('')}</div><p class="centre">Laquelle est la vraie ? +50 si tu la trouves.</p>`};
   return {a,b:`<div style="display:grid;gap:8px">${e.o.map((o,n)=>{ const qui=S.ordre.filter(p=>e.r[p]===n).map(nom); return `<div class="carte ${o.a==='v'?'bon':''}" style="padding:10px 14px"><b>${esc(o.t)}</b><br><small>${o.a==='v'?'✅ La vraie réponse':o.a==='r'?'🤖 Piège du jeu':'🎭 Inventé par '+nom(o.a)}${qui.length?' · choisi par '+qui.join(', '):''}</small></div>`; }).join('')}</div>`}; }},

 a2continent:course1({ico:'🌐',nom:'Continent turbo',txt:'40 secondes : range un max de pays dans leur continent',aide:'Un pays s’affiche : touche vite son continent !',duree:DUREE_CT,min:0,max:150,dire:s=>s+' bonne'+(s>1?'s':'')+' réponse'+(s>1?'s':''),
  vue:(e,L)=>{ L.s??=0; L.n??=0; const q=CONT[alea(e.g,L.n)%CONT.length], bloque=performance.now()<(L.bloc||0), reste=Math.max(0,Math.ceil((DUREE_CT-(performance.now()-L.t0))/1000));
   return {b:`<div class="carte centre"><p>⏱️ ${reste} s</p><h2 style="font-size:1.9rem">${q[0]}</h2></div><div class="choix">${CONTN.map((c,i)=>`<button data-l="${i}" ${bloque?'disabled':''} ${i===4?'style="grid-column:1/-1"':''}>${c}</button>`).join('')}</div>`,
    d:`<p class="centre">${bloque?'❌ Raté ! Petite pause…':'Bonnes réponses : '+L.s}</p>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||performance.now()<(L.bloc||0)) return; const q=CONT[alea(e.g,L.n)%CONT.length]; if(+v===q[1]) L.s++; else L.bloc=performance.now()+900; L.n++; }})
});

/* Continent turbo : à la fin du temps sur cet écran, on annonce son score */
setInterval(()=>{ if(S?.jeu!=='a2continent'||S.p!=='go'||robot||!S.j[moi]) return; const L=memL; if(L.t0===undefined||L.k!==JEUX.a2continent.nom+S.pas||L.fini) return; if(performance.now()-L.t0>=DUREE_CT){ L.fini=1; agir({s:L.s||0}); } },200);

/* ======================= Le robot ======================= */
const quizR=p=>(e,c,t)=>{ if(S.p!=='q'||!libre(e)) return; c.a??=2200+hasard(4500); if(t>c.a) return {c:sur(p)?e.c.b:hasard(e.c.c.length)}; };
Object.assign(CERVEAU,{
 a2drapeaux:quizR(.6), a2peuple:quizR(.65), a2carte:quizR(.6), a2depts:quizR(.5), a2anachro:quizR(.7),
 a2avantapres(e,c,t){ if(S.p!=='q'||!e.v.includes(moi)||!libre(e)||t<2500+hasard(3000)) return; const b=EV[e.x][1]>EV[e.ref][1]?1:0; return {c:sur(.78)?b:1-b}; },
 a2frise(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||t<3500) return; const y=EV[e.c][1]; let s=e.f.findIndex(k=>EV[k][1]>=y); if(s<0) s=e.f.length; return {s:sur(.7)?s:hasard(e.f.length+1)}; },
 a2chrono(e,c,t){ if(S.p!=='go'||!libre(e)) return; c.a??=7000+hasard(12000); if(t<c.a) return; const o=[...e.bon]; if(!sur(.5)){ const k=hasard(3); [o[k],o[k+1]]=[o[k+1],o[k]]; } return {o}; },
 a2date(e,c,t){ if(S.p!=='q'||!libre(e)||t<4000+hasard(5000)) return; const y=EV[e.q[e.i]][1], ec=pif([0,3,10,25,60,120]); return {x:String(Math.max(1,y+Math.round((Math.random()*2-1)*ec)))}; },
 a2lettres(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=sur(.7)?7000+hasard(17000):1e9; if(t>c.a) return {x:NOMP[e.n]}; },
 a2monuments(e,c,t){ if(S.p!=='i'||!libre(e)||t<2000) return; c.k??=hasard(3); if(e.k<c.k) return; const bon=e.c.indexOf(e.q[e.i]); return {c:sur([.45,.7,.9][e.k])?bon:hasard(e.c.length),i:e.i}; },
 a2pari(e,c,t){ if(S.p!=='q'||e.r[moi]||e.j[moi]===undefined||t<3000+hasard(5000)) return; const juste=sur(.65); return {c:juste?e.c.b:hasard(4),m:pif(juste?[25,50]:[10,25])}; },
 a2enchere(e,c,t){ if(e.j[moi]===undefined||t<2500) return; if(S.p==='mise'&&libre(e)) return {m:Math.min(e.j[moi],pif([0,10,20,20,40]))};
  if(S.p==='rep'){ if(e.ch===moi&&e.rep<0&&t>4000) return {c:sur(.6)?e.c.b:hasard(4)}; if(e.ch!==moi&&e.pr[moi]===undefined) return {p:hasard(2)}; } },
 a2expedition(e,c,t){ if(S.p!=='q'||!libre(e)||t<5000+hasard(6000)) return; const bon=e.c.indexOf(e.q[e.i]), l=Object.values(e.r); return {c:l.length&&sur(.5)?pif(l):sur(.65)?bon:hasard(e.c.length)}; },
 a2memoire(e,c,t){ if(S.p!=='q'||!libre(e)||t<1800+hasard(3000)) return; return {c:sur(.6)?e.k:hasard(9)}; },
 a2boussole(e,c,t){ if(S.p!=='go'||e.ok[moi]||e.dr[moi]===e.n||t<2000+hasard(3000)) return; const l=e.r[moi]||[], libres=[...Array(49).keys()].filter(i=>!l.includes(i)), ok=libres.filter(i=>l.every(g=>dir(g,i)===dir(g,e.t)));
  return {c:pif(ok.length&&sur(.85)?ok:libres)}; },
 a2voisins(e,c,t){ if(S.p!=='go') return; c.a??=3000; if(t<c.a) return; c.a=t+4000+hasard(4500); const V=VOIS[e.q[e.i]][1], l=e.f[moi]||[], reste=V.filter(i=>!l.includes(i)); return {x:reste.length&&sur(.65)?NOMP[pif(reste)]:pif(NOMP)}; },
 a2atlas(e,c,t){ if(S.p!=='tour'||e.v[e.t]!==moi) return; c.a??=3000+hasard(5000); if(t<c.a) return; c.a=t+2500; const l=NOMP.filter((n,j)=>!e.u.includes(j)&&(!e.l||prem(n)===e.l)); return {x:l.length&&sur(.85)?pif(l):pif(NOMP)}; },
 a2bluff(e,c,t){ if(t<4000) return; if(S.p==='ecrit'&&e.x[moi]===undefined) return {x:pif(BLUFF[e.q[e.i]][2])}; if(S.p==='vote'&&libre(e)){ const l=e.o.map((o,n)=>o.a!==moi?n:-1).filter(n=>n>=0), v=e.o.findIndex(o=>o.a==='v'); return {c:sur(.45)?v:pif(l)}; } },
 a2continent(e,c,t){ if(S.p==='go'&&libre(e)&&t>DUREE_CT) return {s:9+hasard(14)}; }
});
})();
