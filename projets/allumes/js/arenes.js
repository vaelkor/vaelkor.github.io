/* Les Allumés — les arènes (monde logique 1280×720).
 * s : blocs solides [x, y, l, h, options]   options : u = traversable par dessous, g = glace
 * m : plateformes mobiles {x, y, l, h, ax, ay, per (ticks), ph, circ}
 * b : blocs cassables [x, y, l, h, matière, pv]
 * pics : zones de pics [x, y, l, h]   pieges : pics qui sortent par intervalles
 * mort : zones mortelles [x, y, l, h, cause] (lave, eau…) */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};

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
      m: [{ x: 295, y: 560, l: 140, h: 20, ax: 0, ay: 110, per: 360, ph: 0 }, { x: 845, y: 560, l: 140, h: 20, ax: 0, ay: 110, per: 360, ph: Math.PI }],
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
      m: [{ x: 40, y: 300, l: 120, h: 16, ax: 0, ay: 120, per: 360, ph: 0 }, { x: 1120, y: 300, l: 120, h: 16, ax: 0, ay: 120, per: 360, ph: Math.PI }],
      b: [[620, 540, 40, 60, 'metal', 4]],
      spawns: [[150, 520], [310, 520], [970, 520], [1130, 520], [540, 600], [740, 600], [470, 360], [790, 360]]
    }
  ];

  /* position d'une plateforme mobile au tick t */
  AL.posMobile = function (p, t) {
    var a = Math.PI * 2 * t / p.per + (p.ph || 0);
    if (p.circ) return [p.x + p.ax * Math.cos(a), p.y + p.ay * Math.sin(a)];
    return [p.x + p.ax * Math.sin(a), p.y + p.ay * Math.sin(a)];
  };
  /* position du boulet de démolition au tick t */
  AL.posBoulet = function (b, t) {
    var a = b.amp * Math.sin(Math.PI * 2 * t / b.per);
    return [b.px + Math.sin(a) * b.lg, b.py + Math.cos(a) * b.lg, a];
  };
  /* piège à pics actif ? [x, y, l, h, période, durée active] */
  AL.piegeActif = function (pg, t) { return (t % pg[4]) < pg[5]; };
})(typeof window !== 'undefined' ? window : this);
