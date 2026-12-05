/* Bobine — panneau de gauche : médias, textes, transitions, effets, audio, outils */
(function () {
  'use strict';
  const BB = window.BB, h = BB.h;
  const Pn = BB.Panneaux = { onglet: 'medias', filtre: 'tout' };

  const ONGLETS = [
    ['medias', 'Médias', 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5'],
    ['texte', 'Texte', 'M5 6h14M12 6v13M9 19h6'],
    ['transitions', 'Transitions', 'M4 6h7v12H4zM13 6h7v12h-7zM10 12h4'],
    ['effets', 'Effets', 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z'],
    ['audio', 'Audio', 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
    ['outils', 'Outils', 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z']
  ];

  function dragData(el, data) {
    el.draggable = true;
    el.addEventListener('dragstart', e => { BB.TL.drag = data; e.dataTransfer.setData('text/plain', data.type + ':' + data.id); e.dataTransfer.effectAllowed = 'copy'; el.classList.add('drag'); });
    el.addEventListener('dragend', () => { BB.TL.drag = null; el.classList.remove('drag'); BB.TL.redraw(); });
  }
  const sec = (titre, ...kids) => h('section', { class: 'pn-sec' }, titre ? h('h4', null, titre) : null, ...kids);
  const aideBtn = id => h('button', { class: 'mini aide-btn', title: 'Mini-tutoriel', 'aria-label': 'Mini-tutoriel', onclick: () => BB.Tuto.mini(id) }, '?');

  /* ---------- Médias ---------- */
  function carteMedia(m) {
    const th = m.thumbs && m.thumbs[0];
    const ic = { video: '🎬', image: '🖼️', anim: '🎞️', audio: '🎵', gen: '✨' }[m.type] || '';
    const cvs = h('canvas', { width: 160, height: 90 });
    const g = cvs.getContext('2d');
    if (th) { const r = Math.max(160 / th.bmp.width, 90 / th.bmp.height); g.drawImage(th.bmp, (160 - th.bmp.width * r) / 2, (90 - th.bmp.height * r) / 2, th.bmp.width * r, th.bmp.height * r); }
    else if (m.peaks) {
      const gr = g.createLinearGradient(0, 0, 160, 90); gr.addColorStop(0, '#113a37'); gr.addColorStop(1, '#2a1240'); g.fillStyle = gr; g.fillRect(0, 0, 160, 90);
      g.fillStyle = '#5eead4'; const n = m.peaks.length; for (let x = 0; x < 160; x++) { let pk = 0; for (let i = Math.floor(x * n / 160); i < Math.floor((x + 1) * n / 160); i++) pk = Math.max(pk, m.peaks[i]); const hh = Math.max(1, pk * 38); g.fillRect(x, 45 - hh, 1, hh * 2); }
    } else { g.fillStyle = '#1c1430'; g.fillRect(0, 0, 160, 90); }
    const dur = m.type === 'image' ? 'image' : m.type === 'gen' ? 'animé ∞' : BB.fmtTime(m.dur, 1);
    const ajouter = e => { e && e.stopPropagation(); BB.poserMedia(m); BB.emit('action', 'poser'); };
    const card = h('div', { class: 'carte-media', tabindex: 0, title: m.nom + (m.w ? ' — ' + m.w + '×' + m.h : '') + '\nGlisse sur la timeline ou double-clic pour ajouter', 'data-id': m.id, ondblclick: ajouter, onkeydown: e => { if (e.key === 'Enter') ajouter(); } },
      h('div', { class: 'cm-img' }, cvs, h('span', { class: 'cm-dur' }, dur), h('span', { class: 'cm-ico' }, ic)),
      h('div', { class: 'cm-nom' }, m.nom),
      h('div', { class: 'cm-act' },
        h('button', { class: 'cm-plus', title: 'Ajouter à la tête de lecture', 'aria-label': 'Ajouter ' + m.nom + ' à la timeline', onclick: ajouter }, '+'),
        m.type === 'audio' ? h('button', { class: 'cm-b', title: 'Écouter', 'aria-label': 'Écouter', onclick: e => { e.stopPropagation(); ecouter(m, e.currentTarget); } }, '▶') : null,
        h('button', { class: 'cm-b', title: 'Retirer de la médiathèque', 'aria-label': 'Retirer', onclick: e => { e.stopPropagation(); BB.supprimerMedia(m.id); } }, '✕')));
    dragData(card, { type: 'media', id: m.id, dur: m.type === 'video' || m.type === 'audio' ? m.dur : 5 });
    return card;
  }
  let ecoute = null;
  async function ecouter(m, btn) {
    await BB.A.resume();
    if (ecoute) { try { ecoute.s.stop(); } catch (e) { } const b = ecoute.btn; ecoute = null; b.textContent = '▶'; if (b === btn) return; }
    const s = BB.A.ctx.createBufferSource(); s.buffer = m.buf; const g = BB.A.ctx.createGain(); g.gain.value = 0.8; s.connect(g); g.connect(BB.A.ctx.destination); s.start(0, 0, Math.min(15, m.dur));
    ecoute = { s, btn }; btn.textContent = '■'; s.onended = () => { if (ecoute && ecoute.s === s) { ecoute = null; btn.textContent = '▶'; } };
  }
  function grilleMedias() {
    const g = BB.$('#grilleMedias'); if (!g) return;
    const f = Pn.filtre;
    const liste = Array.from(BB.medias.values()).filter(m => f === 'tout' || (f === 'video' && (m.type === 'video' || m.type === 'gen')) || (f === 'image' && (m.type === 'image' || m.type === 'anim')) || (f === 'audio' && m.type === 'audio')).sort((a, b) => b.cree - a.cree);
    g.innerHTML = '';
    if (!liste.length) g.appendChild(h('div', { class: 'vide-petit' }, f === 'tout' ? 'Ta médiathèque est vide. Importe des fichiers ou ajoute des scènes de démo.' : 'Rien dans cette catégorie.'));
    liste.forEach(m => g.appendChild(carteMedia(m)));
  }
  function vueMedias() {
    const inp = BB.$('#fichier');
    const filtres = h('div', { class: 'seg petit-seg', role: 'tablist' }, ...[['tout', 'Tout'], ['video', 'Vidéos'], ['image', 'Images'], ['audio', 'Sons']].map(([k, n]) => h('button', { class: Pn.filtre === k ? 'on' : '', onclick: e => { Pn.filtre = k; e.currentTarget.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); grilleMedias(); } }, n)));
    return [
      h('div', { class: 'pn-h' }, h('h3', null, 'Médiathèque'), aideBtn('medias')),
      h('button', { class: 'btn plein large', 'data-tour': 'importer', onclick: () => inp.click() }, BB.svg('M12 3v12M7 8l5-5 5 5M5 21h14'), 'Importer des fichiers'),
      h('p', { class: 'aide' }, 'Vidéos, images, GIF, sons (WAV, MP3…) et sous-titres .srt — ou glisse-les directement ici.'),
      h('div', { class: 'rangee serre' },
        h('button', { class: 'btn petit-btn', onclick: () => BB.enregistrer('camera') }, '📷 Caméra'),
        h('button', { class: 'btn petit-btn', onclick: () => BB.enregistrer('ecran') }, '🖥️ Écran'),
        h('button', { class: 'btn petit-btn', onclick: () => BB.enregistrer('voix') }, '🎙️ Voix off')),
      h('div', { class: 'rangee' }, filtres),
      h('div', { class: 'grille-medias', id: 'grilleMedias' }),
      sec('Scènes animées (sans droits d’auteur)', h('div', { class: 'grille-gen' }, ...Object.keys(BB.Gen.SCENES).map(k => {
        const cv = h('canvas', { width: 128, height: 72 }); BB.Gen.draw(cv.getContext('2d'), k, 2.2, 128, 72, 1);
        const b = h('button', { class: 'carte-gen', title: 'Ajouter « ' + BB.Gen.SCENES[k].nom + ' » à la médiathèque', onclick: async () => { const m = await BB.Demo.assurerGen(k); BB.toast('« ' + m.nom + ' » ajouté à la médiathèque', 'ok', 1400); } }, cv, h('span', null, BB.Gen.SCENES[k].nom));
        return b;
      }))),
      sec('Musiques de démo (synthétisées)', h('div', { class: 'liste-mus' }, ...Object.keys(BB.Demo.MUSIQUES).map(k => h('button', { class: 'btn large gauche', onclick: async () => { BB.busy('Synthèse de la musique…'); try { const m = await BB.Demo.assurerMusique(k); BB.toast('« ' + m.nom + ' » ajoutée — glisse-la sur la piste Musique', 'ok'); } finally { BB.busy(false); } } }, '🎵 ' + BB.Demo.MUSIQUES[k].nom, h('small', null, BB.Demo.MUSIQUES[k].bpm + ' BPM')))))
    ];
  }

  /* ---------- Texte ---------- */
  function apercuTitre(P, i) {
    const cv = h('canvas', { width: 192, height: 108 }), g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 192, 108); gr.addColorStop(0, '#1d1233'); gr.addColorStop(1, '#2b1238'); g.fillStyle = gr; g.fillRect(0, 0, 192, 108);
    const c = BB.newClip('texte', { dur: P.dur || 4 }); Object.assign(c.t, P.t, { anim: P.anim }); if (P.p) Object.assign(c.p, P.p);
    const k = 192 / 1150; g.setTransform(k, 0, 0, k, 0, 0);
    const tl = P.anim === 'generique' ? 3.2 : P.anim === 'karaoke' ? 2.2 : P.anim === 'machine' ? 1.6 : 1.8;
    if (c.p.x) c.p.x = -330; if (c.p.y) c.p.y = Math.sign(c.p.y) * 170;
    try { BB.dessinerTexte(g, c, tl, 1150, 647, 1.8); } catch (e) { }
    return cv;
  }
  function vueTexte() {
    const titres = h('div', { class: 'grille-titres', 'data-tour': 'titres' }, ...BB.TITRES.map((P, i) => {
      const b = h('button', { class: 'carte-titre', title: 'Ajouter le titre « ' + P.nom + ' » à la tête de lecture', onclick: () => BB.Cmd.ajouterTitre(i) }, apercuTitre(P, i), h('span', null, P.nom));
      dragData(b, { type: 'titre', id: i, dur: P.dur || 4 }); return b;
    }));
    const stickers = h('div', { class: 'grille-stickers' }, ...BB.STICKERS.map(e => { const b = h('button', { class: 'sticker', title: 'Ajouter l’autocollant', onclick: () => BB.Cmd.ajouterSticker(e) }, e); dragData(b, { type: 'sticker', id: e, dur: 3 }); return b; }));
    const srtIn = h('input', { type: 'file', accept: '.srt,.vtt,text/plain', hidden: true, onchange: async e => { const f = e.target.files[0]; if (f) BB.Sous.importerSrt(await f.text(), f.name); e.target.value = ''; } });
    return [
      h('div', { class: 'pn-h' }, h('h3', null, 'Titres animés'), aideBtn('texte')),
      h('p', { class: 'aide' }, 'Clique pour ajouter à la tête de lecture, ou glisse sur la timeline. Modifie ensuite le texte à droite.'),
      titres,
      sec('Autocollants', stickers),
      sec('Sous-titres',
        h('div', { class: 'rangee serre' },
          h('button', { class: 'btn petit-btn', 'data-tour': 'sous-ajout', onclick: () => { BB.Sous.ajouter(''); setTimeout(() => { const t = BB.$('.st-liste textarea:focus') || BB.$$('.st-ligne.cur textarea')[0]; if (t) { t.focus(); t.select(); } }, 60); } }, '+ Sous-titre ici'),
          h('button', { class: 'btn petit-btn', onclick: () => srtIn.click() }, 'Importer .srt'),
          h('button', { class: 'btn petit-btn', onclick: () => BB.Sous.exporter() }, 'Exporter .srt'), srtIn),
        h('p', { class: 'aide' }, 'Astuce : lis la vidéo, appuie sur « + Sous-titre ici » à chaque phrase puis tape le texte.'),
        h('div', { class: 'st-liste', id: 'stListe' }))
    ];
  }
  function listeSous() {
    const L = BB.$('#stListe'); if (!L) return;
    if (L.contains(document.activeElement)) return;
    const tr = BB.P.tracks.find(t => t.sub);
    const cl = tr ? tr.clips.slice().sort((a, b) => a.start - b.start) : [];
    L.innerHTML = '';
    if (!cl.length) { L.appendChild(h('div', { class: 'vide-petit' }, 'Aucun sous-titre pour l’instant.')); return; }
    const t = BB.Player.t;
    cl.forEach(c => {
      const tc = (v, f) => h('input', { class: 'st-tc', value: BB.fmtTime(v, 2), 'aria-label': f === 'd' ? 'Début' : 'Fin', onchange: e => { const s = e.target.value.split(':'); const sec = s.length > 1 ? (+s[0]) * 60 + parseFloat(s[1].replace(',', '.')) : parseFloat(s[0].replace(',', '.')); if (!isFinite(sec)) return; BB.edit('Sous-titre', () => { if (f === 'd') { const fin = c.start + c.dur; c.start = Math.max(0, Math.min(sec, fin - 0.1)); c.dur = fin - c.start; } else c.dur = Math.max(0.1, sec - c.start); }); } });
      const ta = h('textarea', { rows: 2, 'aria-label': 'Texte du sous-titre', oninput: e => BB.edit('Sous-titre', () => { c.t.txt = e.target.value; c.nom = e.target.value.slice(0, 30); }, 'st-' + c.id) }); ta.value = c.t.txt;
      L.appendChild(h('div', { class: 'st-ligne' + (t >= c.start && t < c.start + c.dur ? ' cur' : '') },
        h('button', { class: 'st-go', title: 'Aller à ce sous-titre', onclick: () => { BB.Player.seek(c.start); BB.select(c.id); } }, '▶'),
        h('div', { class: 'st-tcs' }, tc(c.start, 'd'), tc(c.start + c.dur, 'f')), ta,
        h('button', { class: 'st-x', title: 'Supprimer', 'aria-label': 'Supprimer le sous-titre', onclick: () => BB.edit('Supprimer le sous-titre', () => BB.ops.supprimer([c.id])) }, '✕')));
    });
  }

  /* ---------- Transitions ---------- */
  function apercuTrans(k) {
    const cv = h('canvas', { class: 'tr-cv', width: 120, height: 68 });
    const g = cv.getContext('2d');
    const dessin = p => {
      g.clearRect(0, 0, 120, 68);
      const A = (gg) => { const gr = gg.createLinearGradient(0, 0, 120, 68); gr.addColorStop(0, '#7c3aed'); gr.addColorStop(1, '#312e81'); return gr; };
      const B = (gg) => { const gr = gg.createLinearGradient(0, 0, 120, 68); gr.addColorStop(0, '#f472b6'); gr.addColorStop(1, '#fbbf24'); return gr; };
      g.fillStyle = A(g); g.fillRect(0, 0, 120, 68); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '800 22px Segoe UI'; g.fillText('A', 14, 44);
      g.save();
      const fill = () => { g.fillStyle = B(g); g.fillRect(0, 0, 120, 68); g.fillStyle = 'rgba(20,10,30,.85)'; g.fillText('B', 88, 44); };
      switch (k) {
        case 'cercle': g.beginPath(); g.arc(60, 34, p * 70, 0, 7); g.clip(); fill(); break;
        case 'glissement': case 'couvrir': g.translate(120 * (1 - p), 0); fill(); break;
        case 'volet': g.beginPath(); g.rect(0, 0, 120 * p, 68); g.clip(); fill(); break;
        case 'rideau': g.beginPath(); g.rect(60 - 60 * p, 0, 120 * p, 68); g.clip(); fill(); break;
        case 'stores': g.beginPath(); for (let i = 0; i < 8; i++) g.rect(0, i * 8.5, 120, 8.5 * p); g.clip(); fill(); break;
        case 'diagonale': g.beginPath(); g.moveTo(0, 68); g.lineTo(0, 68 - 200 * p); g.lineTo(200 * p, 68); g.closePath(); g.clip(); fill(); break;
        case 'losange': g.beginPath(); const r = p * 95; g.moveTo(60, 34 - r); g.lineTo(60 + r, 34); g.lineTo(60, 34 + r); g.lineTo(60 - r, 34); g.closePath(); g.clip(); fill(); break;
        case 'noir': case 'blanc': g.fillStyle = k === 'noir' ? '#000' : '#fff'; g.globalAlpha = 1 - Math.abs(p - 0.5) * 2; g.fillRect(0, 0, 120, 68); g.globalAlpha = 1; if (p > 0.5) { g.globalAlpha = (p - 0.5) * 2; fill(); } break;
        case 'zoom': g.translate(60, 34); g.scale(0.3 + p * 0.7, 0.3 + p * 0.7); g.translate(-60, -34); g.globalAlpha = p; fill(); break;
        case 'rotation': case 'tourbillon': g.translate(60, 34); g.rotate((1 - p) * 3); g.scale(p, p); g.translate(-60, -34); fill(); break;
        case 'pixel': g.globalAlpha = p > 0.5 ? 1 : 0; fill(); g.globalAlpha = 1; { const n = Math.max(1, Math.sin(p * 3.14) * 12); g.fillStyle = 'rgba(0,0,0,.0)'; for (let x = 0; x < 120; x += n) g.fillRect(x, 0, 1, 68); } break;
        case 'eclair': g.globalAlpha = p > 0.5 ? 1 : 0; fill(); g.globalAlpha = Math.exp(-Math.pow((p - 0.5) * 6, 2)); g.fillStyle = '#fff'; g.fillRect(0, 0, 120, 68); break;
        case 'glitch': for (let i = 0; i < 6; i++) { const y = i * 11.3; g.save(); g.beginPath(); g.rect(0, y, 120, 11.3); g.clip(); g.translate((BB.hash(i + Math.floor(p * 10)) - 0.5) * 30 * Math.sin(p * 3.14), 0); g.globalAlpha = p > 0.5 ? 1 : 0.3; fill(); g.restore(); } break;
        default: g.globalAlpha = p; fill();
      }
      g.restore();
    };
    dessin(0.45);
    let raf = 0, t0 = 0;
    cv.addEventListener('pointerenter', () => { t0 = performance.now(); const f = now => { const p = (Math.max(0, now - t0) / 1200) % 1.3; dessin(BB.clamp(p, 0, 1)); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); });
    cv.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); dessin(0.45); });
    return cv;
  }
  function vueTransitions() {
    const sel = h('select', { 'aria-label': 'Transition à appliquer partout' }, ...Object.keys(BB.TRANSITIONS).map(k => h('option', { value: k }, BB.TRANSITIONS[k].nom)));
    return [
      h('div', { class: 'pn-h' }, h('h3', null, 'Transitions'), aideBtn('transitions')),
      h('p', { class: 'aide' }, 'Glisse une transition sur le raccord entre deux plans, ou sélectionne un plan et clique : elle se place à son début. Rendu GPU en temps réel.'),
      h('div', { class: 'grille-trans', 'data-tour': 'transitions' }, ...Object.keys(BB.TRANSITIONS).map(k => {
        const b = h('button', { class: 'carte-trans', title: BB.TRANSITIONS[k].nom, onclick: () => BB.Cmd.transition(k) }, apercuTrans(k), h('span', null, BB.TRANSITIONS[k].nom));
        dragData(b, { type: 'trans', id: k }); return b;
      })),
      sec('Partout d’un coup', h('div', { class: 'rangee serre' }, h('label', { class: 'sel' }, sel), h('button', { class: 'btn petit-btn', onclick: () => BB.Cmd.transitionsPartout(sel.value) }, 'Sur tous les raccords')))
    ];
  }

  /* ---------- Effets ---------- */
  let looksCache = null;
  function apercusLooks() {
    if (looksCache) return looksCache;
    looksCache = {};
    try {
      const cv = document.createElement('canvas');
      const R = new BB.Rendu(cv, 'export');
      const P0 = BB.P;
      R.taille(160, 90);
      const src = document.createElement('canvas'); src.width = 320; src.height = 180;
      BB.Gen.draw(src.getContext('2d'), 'ocean', 3, 320, 180, 1);
      const sc = { w: 1920, h: 1080 };
      for (const k in BB.LOOKS) {
        const c = BB.newClip('image', { look: k }); c.p.lookAmt = 1;
        if (k === 'vhs') c.p.vhs = 0;
        BB.P = Object.assign({}, P0, { w: 1920, h: 1080, fond: '#000' });
        R.compo.begin('#000', sc);
        const tex = R.compo.upload('src', src, true);
        R.compo.layer(tex, BB.layerParams(c, 0, 320, 180, false), 'L0');
        R.compo.composite('L0', 0); R.compo.end();
        BB.P = P0;
        looksCache[k] = cv.toDataURL('image/jpeg', 0.8);
      }
      try { const ext = R.compo.gl && R.compo.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) { }
    } catch (e) { console.warn(e); }
    return looksCache;
  }
  function vueEffets() {
    const ap = apercusLooks();
    return [
      h('div', { class: 'pn-h' }, h('h3', null, 'Looks couleur'), aideBtn('effets')),
      h('p', { class: 'aide' }, 'Sélectionne un clip puis choisis un look (ou glisse-le sur un clip). Règle l’intensité dans l’onglet Couleur à droite.'),
      h('div', { class: 'grille-looks', 'data-tour': 'looks' }, ...Object.keys(BB.LOOKS).map(k => {
        const b = h('button', { class: 'carte-look', title: BB.LOOKS[k].nom, onclick: () => BB.Cmd.look(k) }, ap[k] ? h('img', { src: ap[k], alt: '' }) : h('i'), h('span', null, BB.LOOKS[k].nom));
        dragData(b, { type: 'look', id: k }); return b;
      })),
      sec('Effets', h('div', { class: 'grille-fx' }, ...Object.keys(BB.EFFETS).map(k => {
        const b = h('button', { class: 'carte-fx', title: BB.EFFETS[k].nom, onclick: () => BB.Cmd.effet(k) }, h('b', null, BB.EFFETS[k].ico), h('span', null, BB.EFFETS[k].nom));
        dragData(b, { type: 'effet', id: k }); return b;
      }))),
      sec('Incrustation & masques', h('div', { class: 'rangee serre' },
        h('button', { class: 'btn petit-btn', onclick: () => { const c = BB.sel1(); if (!c) return BB.toast('Sélectionne un clip vidéo', 'warn'); BB.edit('Fond vert', () => { c.chroma.on = true; }); BB.Inspecteur.ouvrir('effets'); } }, '🟩 Fond vert'),
        h('button', { class: 'btn petit-btn', onclick: () => BB.Cmd.pip() }, '⧉ Incrustation en coin'),
        h('button', { class: 'btn petit-btn', onclick: () => { const c = BB.sel1(); if (!c) return BB.toast('Sélectionne un clip', 'warn'); BB.edit('Masque', () => { c.masque.type = 'ellipse'; }); BB.Inspecteur.ouvrir('effets'); } }, '◎ Masque')))
    ];
  }

  /* ---------- Audio ---------- */
  function vueAudio() {
    const D = BB.P.ducking;
    const niv = h('input', { type: 'range', min: -30, max: -3, step: 1, value: D.niveau, 'aria-label': 'Atténuation', oninput: e => { BB.edit('Ducking', () => { BB.P.ducking.niveau = +e.target.value; }, 'duck'); out.textContent = e.target.value + ' dB'; majRange(e.target); } });
    const out = h('output', null, D.niveau + ' dB');
    majRange(niv);
    const vol = h('input', { type: 'range', min: 0, max: 1.5, step: 0.01, value: BB.P.volume == null ? 1 : BB.P.volume, 'aria-label': 'Volume général', oninput: e => { BB.edit('Volume général', () => { BB.P.volume = +e.target.value; }, 'mvol'); vo.textContent = Math.round(e.target.value * 100) + ' %'; majRange(e.target); if (BB.A.master && !BB.Player.mute) BB.A.master.gain.value = +e.target.value; } });
    const vo = h('output', null, Math.round((BB.P.volume == null ? 1 : BB.P.volume) * 100) + ' %'); majRange(vol);
    return [
      h('div', { class: 'pn-h' }, h('h3', null, 'Audio'), aideBtn('audio')),
      sec('Voix off', h('button', { class: 'btn large', onclick: () => BB.enregistrer('voix') }, '🎙️ Enregistrer une voix off'), h('p', { class: 'aide' }, 'Le montage défile pendant que tu parles ; la voix se pose à la tête de lecture.')),
      sec('Musique sur le rythme', h('div', { class: 'col-btn', 'data-tour': 'rythme' },
        h('button', { class: 'btn large', onclick: () => BB.Smart.analyser() }, '🥁 Détecter le rythme de la musique'),
        h('button', { class: 'btn large', onclick: () => BB.Smart.couperRythme() }, '✂️ Couper les clips choisis sur les temps'),
        h('button', { class: 'btn large', onclick: () => BB.Smart.monterRythme() }, '🎬 Monter les clips choisis sur le rythme')),
        h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: BB.TL.aimantTemps, onchange: e => { BB.TL.aimantTemps = e.target.checked; BB.ls.set('aimantTemps', e.target.checked); } }), 'Aimanter les clips sur les temps'),
        h('p', { class: 'aide' }, 'Les temps détectés apparaissent en rose dans la règle de la timeline.')),
      sec('Ducking automatique',
        h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: D.on, onchange: e => BB.edit('Ducking', () => { BB.P.ducking.on = e.target.checked; }) }), 'Baisser la musique quand quelqu’un parle'),
        h('div', { class: 'slider' }, h('span', null, 'Atténuation'), niv, out),
        h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: D.videoVoix !== false, onchange: e => BB.edit('Ducking', () => { BB.P.ducking.videoVoix = e.target.checked; }) }), 'Le son des vidéos compte comme de la voix'),
        h('p', { class: 'aide' }, 'Rôles : piste « Voix » = voix, piste « Musique » = musique. Change le rôle d’un clip dans l’onglet Audio à droite.')),
      sec('Général', h('div', { class: 'slider' }, h('span', null, 'Volume'), vol, vo))
    ];
  }

  /* ---------- Outils ---------- */
  function vueOutils() {
    const P = BB.P;
    const ratio = h('div', { class: 'grille-ratio' }, ...Object.keys(BB.RATIOS).map(k => h('button', { class: 'carte-ratio' + (P.ratio === k ? ' on' : ''), onclick: () => BB.Smart.format(k) }, h('i', { style: { aspectRatio: BB.RATIOS[k].w + '/' + BB.RATIOS[k].h } }), h('b', null, k), h('small', null, BB.RATIOS[k].nom.replace(/ \d.*$/, '')))));
    const fps = h('select', { 'aria-label': 'Images par seconde', onchange: e => BB.edit('Images/s', () => { BB.P.fps = +e.target.value; }) }, ...[24, 25, 30, 50, 60].map(v => h('option', { value: v, selected: P.fps === v }, v + ' i/s')));
    const fond = h('input', { type: 'color', value: P.fond, 'aria-label': 'Couleur de fond', oninput: e => BB.edit('Fond', () => { BB.P.fond = e.target.value; }, 'fond') });
    const q = h('select', { 'aria-label': 'Qualité d’aperçu', onchange: e => { BB.Player.qualite = e.target.value; BB.ls.set('qualite', e.target.value); BB.Player.ajuster(); } }, ...[['eco', 'Éco (rapide)'], ['auto', 'Normale'], ['plein', 'Pleine résolution']].map(([v, n]) => h('option', { value: v, selected: BB.Player.qualite === v }, n)));
    return [
      h('div', { class: 'pn-h' }, h('h3', null, 'Outils malins'), aideBtn('outils')),
      h('button', { class: 'btn plein large grand', 'data-tour': 'auto', onclick: () => BB.Smart.montageAuto() }, '✨ Montage auto'),
      h('p', { class: 'aide' }, 'Choisis des clips et une musique : Bobine monte tout sur le rythme, avec transitions et titres.'),
      sec('Modèles', h('div', { class: 'col-btn' }, ...BB.Smart.MODELES.map(m => h('button', { class: 'btn large gauche', onclick: () => BB.Smart.modele(m.id) }, m.ico + ' ' + m.nom, h('small', null, m.desc))))),
      sec('Format du projet', ratio,
        h('div', { class: 'rangee serre' }, h('label', { class: 'sel' }, 'Cadence', fps), h('label', { class: 'sel' }, 'Fond', fond)),
        h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: BB.Player.zones, onchange: e => { BB.Player.zones = e.target.checked; BB.ls.set('zones', e.target.checked); BB.Player.dirty = true; } }), 'Zones de sécurité (interface TikTok / titres)'),
        h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: BB.Player.grille, onchange: e => { BB.Player.grille = e.target.checked; BB.Player.dirty = true; } }), 'Grille des tiers')),
      sec('Aperçu', h('label', { class: 'sel' }, 'Qualité', q)),
      sec('Raccourcis clavier', h('button', { class: 'btn large', onclick: () => BB.App.raccourcis() }, '⌨️ Voir tous les raccourcis'))
    ];
  }

  function majRange(r) { const p = (r.value - r.min) / (r.max - r.min) * 100; r.style.setProperty('--p', p + '%'); }
  BB.majRange = majRange;

  const VUES = { medias: vueMedias, texte: vueTexte, transitions: vueTransitions, effets: vueEffets, audio: vueAudio, outils: vueOutils };
  Pn.show = function (k) {
    Pn.onglet = k;
    BB.$$('#pnTabs button').forEach(b => { b.classList.toggle('on', b.dataset.k === k); b.setAttribute('aria-selected', b.dataset.k === k ? 'true' : 'false'); });
    const c = BB.$('#pnCorps'); c.innerHTML = ''; c.scrollTop = 0;
    c.append(...VUES[k]().filter(Boolean));
    if (k === 'medias') grilleMedias();
    if (k === 'texte') listeSous();
    document.body.classList.add('pn-ouvert');
    BB.emit('onglet', k);
  };
  Pn.init = function () {
    const tabs = BB.$('#pnTabs');
    ONGLETS.forEach(([k, n, ico]) => tabs.appendChild(h('button', { 'data-k': k, role: 'tab', 'data-tour': 'tab-' + k, onclick: () => Pn.show(k) }, BB.svg(ico), h('span', null, n))));
    Pn.show('medias');
    BB.on('medias', () => { if (Pn.onglet === 'medias') grilleMedias(); });
    BB.on('projet', () => { if (Pn.onglet === 'texte') listeSous(); });
    BB.on('temps', BB.debounce(() => { if (Pn.onglet === 'texte' && !BB.Player.playing) listeSous(); }, 200));
    BB.on('nouveau-projet', () => { if (Pn.onglet === 'audio' || Pn.onglet === 'outils') Pn.show(Pn.onglet); });
    BB.on('format', () => { if (Pn.onglet === 'outils') Pn.show('outils'); });
  };
})();
