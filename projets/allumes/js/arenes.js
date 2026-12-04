/* Les Allumés — les arènes (monde logique 1280×720).
 * s : blocs solides [x, y, l, h, options, extra]   options : u = traversable par dessous, g = glace ; extra : { tapis: vitesse }
 * m : plateformes mobiles {x, y, l, h, ax, ay, per (ticks), ph, circ}
 * b : blocs cassables [x, y, l, h, matière, pv]
 * pics : zones de pics [x, y, l, h]   pieges : pics qui sortent par intervalles
 * mort : zones mortelles [x, y, l, h, cause] (lave, eau…)
 * Les arènes marquées « foot » ne servent qu'au mode football. */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};
  var PI = Math.PI;

  AL.ARENES = [
    {
      cle: 'toits', nom: 'Toits de Minuit', twist: 'Rafales de vent 🌬️',
      ciel: ['#140b2e', '#3b1d5e', '#a33b6b'], bloc: '#2a2140', bord: '#ff6fb5', deco: 'ville',
      s: [[0, 540, 330, 180], [440, 590, 400, 130], [950, 520, 330, 200], [222, 482, 44, 58],
        [1040, 380, 170, 16, 'u'], [520, 440, 240, 16, 'u'], [120, 340, 180, 16, 'u'], [570, 280, 140, 16, 'u']],
      m: [{ x: 345, y: 470, l: 85, h: 14, ax: 0, ay: 80, per: 300, ph: 0 }],
      b: [[640, 530, 40, 60, 'bois', 4], [1190, 460, 44, 60, 'bois', 4]],
      spawns: [[80, 540], [290, 540], [520, 590], [760, 590], [1000, 520], [1230, 520], [180, 340], [1120, 380]],
      vent: true
    },
    {
      cle: 'fonderie', nom: 'La Fonderie', twist: 'La lave monte ! 🌋',
      ciel: ['#1a0905', '#4a1408', '#8a2a0a'], bloc: '#3a2b2b', bord: '#ffb347', deco: 'usine',
      s: [[0, 500, 250, 30], [1030, 500, 250, 30], [520, 430, 240, 30],
        [140, 300, 180, 18, 'u'], [960, 300, 180, 18, 'u'], [560, 220, 160, 18, 'u']],
      m: [{ x: 295, y: 560, l: 140, h: 20, ax: 0, ay: 110, per: 360, ph: 0 }, { x: 845, y: 560, l: 140, h: 20, ax: 0, ay: 110, per: 360, ph: PI }],
      b: [[610, 380, 60, 50, 'brique', 5]],
      mort: [[-300, 650, 1880, 400, 'lave']],
      lave: { y: 650, debut: 2400, vitesse: 0.12, min: 330 },
      spawns: [[60, 500], [200, 500], [1080, 500], [1220, 500], [560, 430], [720, 430], [230, 300], [1050, 300]]
    },
    {
      cle: 'banquise', nom: 'La Banquise', twist: 'Ça glisse… et ça tombe du ciel ❄️',
      ciel: ['#0b1d33', '#1d4e7a', '#8fd3ff'], bloc: '#cfefff', bord: '#ffffff', deco: 'montagnes', glace: true,
      s: [[160, 560, 960, 40, 'g'], [220, 380, 200, 18, 'ug'], [860, 380, 200, 18, 'ug'], [540, 290, 200, 18, 'ug'], [20, 470, 90, 20, 'g'], [1170, 470, 90, 20, 'g']],
      m: [{ x: 560, y: 655, l: 160, h: 20, ax: 470, ay: 0, per: 520, ph: 0 }],
      b: [[380, 460, 40, 100, 'glace', 3], [860, 460, 40, 100, 'glace', 3], [620, 200, 40, 90, 'glace', 3]],
      mort: [[-300, 695, 1880, 400, 'eau']],
      spawns: [[220, 560], [420, 560], [560, 560], [720, 560], [900, 560], [1060, 560], [300, 380], [960, 380]],
      glacons: true
    },
    {
      cle: 'temple', nom: 'Le Temple à Pics', twist: 'Pics, pièges et briques qui s\'effritent 🗿',
      ciel: ['#10180f', '#22361c', '#4a6b2a'], bloc: '#5b5340', bord: '#e6c36a', deco: 'temple',
      s: [[0, -200, 36, 920], [1244, -200, 36, 920], [36, 660, 1208, 60],
        [36, 480, 220, 24], [1024, 480, 220, 24], [480, 470, 320, 24],
        [250, 300, 160, 20, 'u'], [870, 300, 160, 20, 'u']],
      m: [{ x: 560, y: 230, l: 160, h: 18, ax: 0, ay: 70, per: 280, ph: 0 }],
      b: [[290, 570, 130, 22, 'brique', 3], [860, 570, 130, 22, 'brique', 3], [36, 380, 60, 22, 'brique', 3], [1184, 380, 60, 22, 'brique', 3]],
      pics: [[470, 644, 340, 16], [380, 0, 520, 14]],
      pieges: [[560, 456, 160, 14, 260, 100]],
      spawns: [[100, 480], [200, 480], [1080, 480], [1180, 480], [540, 470], [740, 470], [120, 660], [1160, 660]]
    },
    {
      cle: 'chantier', nom: 'Le Chantier', twist: 'Boulet de démolition 🏗️',
      ciel: ['#2b1b0e', '#c2561b', '#ffc46b'], bloc: '#3b3b46', bord: '#ffcf3f', deco: 'grues',
      s: [[0, 560, 360, 24], [920, 560, 360, 24], [470, 610, 340, 24],
        [140, 400, 240, 18, 'u'], [900, 400, 240, 18, 'u'], [520, 300, 240, 18, 'u']],
      m: [{ x: 580, y: 150, l: 120, h: 16, ax: 230, ay: 50, per: 480, ph: 0, circ: true }],
      b: [[300, 500, 60, 60, 'bois', 3], [920, 500, 60, 60, 'bois', 3], [610, 550, 60, 60, 'bois', 3]],
      boulet: { px: 640, py: -60, lg: 560, amp: 0.95, per: 330, r: 34 },
      spawns: [[60, 560], [200, 560], [1080, 560], [1220, 560], [520, 610], [760, 610], [220, 400], [1000, 400]]
    },
    {
      cle: 'station', nom: 'Station Orbitale', twist: 'Gravité lunaire 🪐',
      ciel: ['#03030c', '#0b0b2a', '#1d1240'], bloc: '#2b3350', bord: '#7df9ff', deco: 'espace', grav: 0.52,
      s: [[100, 520, 260, 24], [920, 520, 260, 24], [500, 600, 280, 24],
        [420, 360, 140, 18, 'u'], [720, 360, 140, 18, 'u'], [560, 190, 160, 18, 'u']],
      m: [{ x: 40, y: 300, l: 120, h: 16, ax: 0, ay: 120, per: 360, ph: 0 }, { x: 1120, y: 300, l: 120, h: 16, ax: 0, ay: 120, per: 360, ph: PI }],
      b: [[620, 540, 40, 60, 'metal', 4]],
      spawns: [[150, 520], [310, 520], [970, 520], [1130, 520], [540, 600], [740, 600], [470, 360], [790, 360]]
    },
    {
      cle: 'train', nom: 'Le Train Express', twist: 'Baisse la tête… enfin, saute ! 🚄',
      ciel: ['#1b2a4a', '#3d6aa8', '#f2a65a'], bloc: '#5a2f2f', bord: '#ffd166', deco: 'train',
      s: [[-40, 480, 420, 240], [420, 480, 400, 240], [860, 480, 460, 240],
        [140, 330, 150, 16, 'u'], [990, 330, 150, 16, 'u']],
      m: [{ x: 560, y: 300, l: 120, h: 16, ax: 160, ay: 40, per: 400, ph: 0, circ: true }],
      b: [[600, 420, 60, 60, 'bois', 4], [1100, 430, 50, 50, 'bois', 3], [190, 430, 50, 50, 'bois', 3]],
      portique: { per: 620, y: 396, h: 44, w: 50, duree: 150, ph: 300 },
      ventFixe: -260,
      spawns: [[60, 480], [250, 480], [480, 480], [760, 480], [920, 480], [1200, 480], [200, 330], [1060, 330]]
    },
    {
      cle: 'tour', nom: 'La Tour des Ascenseurs', twist: 'Tout monte, tout descend 🛗',
      ciel: ['#121826', '#24344f', '#4b6584'], bloc: '#39465e', bord: '#9ef0ff', deco: 'tour',
      s: [[0, -200, 36, 920], [1244, -200, 36, 920], [36, 714, 1208, 40],
        [36, 520, 140, 20], [1104, 520, 140, 20], [36, 250, 120, 20, 'u'], [1124, 250, 120, 20, 'u'], [560, 110, 160, 18, 'u']],
      m: [{ x: 220, y: 400, l: 140, h: 18, ax: 0, ay: 230, per: 440, ph: 0 }, { x: 440, y: 400, l: 140, h: 18, ax: 0, ay: 230, per: 440, ph: PI / 2 },
        { x: 700, y: 400, l: 140, h: 18, ax: 0, ay: 230, per: 440, ph: PI }, { x: 920, y: 400, l: 140, h: 18, ax: 0, ay: 230, per: 440, ph: PI * 1.5 }],
      b: [[36, 400, 70, 20, 'brique', 2], [1174, 400, 70, 20, 'brique', 2], [600, 300, 80, 20, 'metal', 3]],
      pics: [[36, 698, 1208, 16]],
      spawns: [[90, 520], [1190, 520], [290, 300], [510, 300], [770, 300], [990, 300], [90, 250], [1180, 250]]
    },
    {
      cle: 'usine', nom: 'L\'Usine à Tapis', twist: 'Tapis roulants et pilons géants ⚙️',
      ciel: ['#1d1a24', '#3a3242', '#6b5a4a'], bloc: '#4a4452', bord: '#f9c74f', deco: 'engrenages',
      s: [[0, 600, 560, 30, '', { tapis: 150 }], [720, 600, 560, 30, '', { tapis: -150 }],
        [170, 420, 320, 20, '', { tapis: -120 }], [790, 420, 320, 20, '', { tapis: 120 }],
        [510, 260, 260, 18, 'u'], [0, 300, 110, 18, 'u'], [1170, 300, 110, 18, 'u']],
      m: [],
      b: [[560, 560, 40, 40, 'bois', 2], [680, 560, 40, 40, 'bois', 2]],
      mort: [[560, 660, 160, 200, 'broyeur']],
      pilons: [[290, 80, 150, 395, 240, 0], [890, 80, 150, 395, 240, 120], [600, 80, 80, 575, 300, 60]],
      spawns: [[60, 600], [300, 600], [980, 600], [1220, 600], [250, 420], [1030, 420], [600, 260], [680, 260]]
    },
    {
      cle: 'orage', nom: 'La Nuit d\'Orage', twist: 'Il fait noir… et la foudre tombe ⚡',
      ciel: ['#05060c', '#0d1224', '#1b2138'], bloc: '#2f3140', bord: '#b8c0ff', deco: 'chateau', noir: true,
      s: [[0, 560, 420, 160], [860, 560, 420, 160], [80, 360, 140, 20, 'u'], [1060, 360, 140, 20, 'u'],
        [540, 300, 200, 18, 'u'], [610, 140, 60, 18, 'u'], [300, 460, 60, 100], [920, 460, 60, 100]],
      m: [],
      b: [[420, 560, 110, 20, 'bois', 2], [530, 560, 110, 20, 'bois', 2], [640, 560, 110, 20, 'bois', 2], [750, 560, 110, 20, 'bois', 2]],
      foudre: true,
      spawns: [[60, 560], [220, 560], [1060, 560], [1220, 560], [150, 360], [1130, 360], [600, 300], [680, 300]]
    },
    {
      cle: 'stade', nom: 'Le Stade', twist: 'Envoie le ballon dans la cage adverse ⚽', foot: true,
      ciel: ['#0b1a2b', '#173a5c', '#2d6a4f'], bloc: '#2d6a4f', bord: '#b7f5c5', deco: 'stade',
      s: [[0, 620, 1280, 100], [0, -300, 24, 920], [1256, -300, 24, 920], [0, 456, 96, 16], [1184, 456, 96, 16],
        [300, 430, 180, 16, 'u'], [800, 430, 180, 16, 'u'], [540, 300, 200, 16, 'u']],
      m: [],
      b: [],
      buts: [[24, 472, 64, 148], [1192, 472, 64, 148]],
      spawns: [[260, 620], [380, 620], [160, 620], [460, 620], [1020, 620], [900, 620], [1120, 620], [820, 620]],
      spawnsEq: [[[260, 620], [160, 620], [380, 620], [470, 620]], [[1020, 620], [1120, 620], [900, 620], [810, 620]]]
    }
  ];
  AL.ARENES_JEU = AL.ARENES.map(function (a, i) { return a.foot ? -1 : i; }).filter(function (i) { return i >= 0; });
  AL.ARENE_STADE = AL.ARENES.length - 1;

  /* position d'une plateforme mobile au tick t */
  AL.posMobile = function (p, t) {
    var a = PI * 2 * t / p.per + (p.ph || 0);
    if (p.circ) return [p.x + p.ax * Math.cos(a), p.y + p.ay * Math.sin(a)];
    return [p.x + p.ax * Math.sin(a), p.y + p.ay * Math.sin(a)];
  };
  /* position du boulet de démolition au tick t */
  AL.posBoulet = function (b, t) {
    var a = b.amp * Math.sin(PI * 2 * t / b.per);
    return [b.px + Math.sin(a) * b.lg, b.py + Math.cos(a) * b.lg, a];
  };
  /* piège à pics actif ? [x, y, l, h, période, durée active] */
  AL.piegeActif = function (pg, t) { return (t % pg[4]) < pg[5]; };
  /* portique du train : renvoie {x, y, w, h, alerte} ou null */
  AL.posPortique = function (pq, t) {
    var c = (t + pq.ph) % pq.per;
    if (c < pq.per - pq.duree - 90) return null;
    if (c < pq.per - pq.duree) return { alerte: true, x: 1280, y: pq.y, w: pq.w, h: pq.h };
    var f = (c - (pq.per - pq.duree)) / pq.duree;
    return { alerte: false, x: 1400 - f * 1700, y: pq.y, w: pq.w, h: pq.h };
  };
  /* pilon de l'usine [x, l, yHaut, yBas, période, phase] : renvoie {x, y (bas de la tête), w, frappe, alerte} */
  AL.posPilon = function (pl, t) {
    var c = (t + pl[5]) % pl[4], y, frappe = false, alerte = false;
    var repos = pl[4] - 80;
    if (c < repos) { y = pl[2]; alerte = c > repos - 40; }
    else if (c < repos + 8) { y = pl[2] + (pl[3] - pl[2]) * (c - repos) / 8; frappe = true; }
    else if (c < repos + 28) { y = pl[3]; frappe = c < repos + 12; }
    else y = pl[3] - (pl[3] - pl[2]) * (c - repos - 28) / 52;
    return { x: pl[0], y: y, w: pl[1], frappe: frappe, alerte: alerte };
  };
})(typeof window !== 'undefined' ? window : this);
