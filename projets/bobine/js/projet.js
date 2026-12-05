/* Bobine — projets : sauvegarde automatique (IndexedDB, médias compris), fichiers .bobine, projets récents */
(function () {
  'use strict';
  const BB = window.BB, h = BB.h;
  const Pj = BB.Projet = { charge: false, sauvegarde: null };
  let enCours = false, encore = false;

  function vignette() {
    try {
      const src = BB.$('#vue'); if (!src || !src.width) return null;
      const c = document.createElement('canvas'), k = 192 / src.width; c.width = 192; c.height = Math.max(1, Math.round(src.height * k));
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.7);
    } catch (e) { return null; }
  }
  const bib = () => Array.from(BB.medias.keys());

  Pj.sauver = async function () {
    if (!Pj.charge) return;
    if (enCours) { encore = true; return; }
    enCours = true;
    try {
      const P = BB.P;
      await BB.idb.put('projets', { id: P.id, nom: P.nom, date: Date.now(), data: JSON.stringify(P), medias: bib(), vignette: vignette(), duree: BB.duree(), ratio: P.ratio });
      BB.ls.set('courant', P.id);
      Pj.sauvegarde = Date.now();
      BB.emit('sauve');
    } catch (e) { console.warn('sauvegarde', e); }
    enCours = false;
    if (encore) { encore = false; Pj.sauver(); }
  };
  const auto = BB.debounce(Pj.sauver, 1200);

  async function viderMedias() {
    BB.Player.oublier();
    for (const m of BB.medias.values()) { if (m.url) URL.revokeObjectURL(m.url); }
    BB.medias.clear();
    BB.emit('medias');
  }
  async function chargerMedias(ids) {
    let i = 0;
    for (const id of ids) {
      BB.busyProg(i++ / Math.max(1, ids.length));
      try {
        const rec = await BB.idb.get('medias', id);
        if (rec) await BB.chargerMedia(rec);
      } catch (e) { console.warn('média manquant', id, e); }
    }
  }

  Pj.charger = async function (id) {
    const rec = await BB.idb.get('projets', id);
    if (!rec) return false;
    BB.Player.pause();
    BB.busy('Ouverture de « ' + rec.nom + ' »…');
    try {
      Pj.charge = false;
      await viderMedias();
      await chargerMedias(rec.medias || []);
      const P = JSON.parse(rec.data);
      BB.setProject(P);
      BB.Player.seek(0);
      BB.ls.set('courant', P.id);
      Pj.charge = true;
    } finally { BB.busy(false); }
    return true;
  };
  Pj.restaurer = async function () {
    const id = BB.ls.get('courant', null);
    if (!id) return false;
    try { return await Pj.charger(id); } catch (e) { console.warn(e); Pj.charge = true; return false; }
  };
  Pj.nouveau = async function (ratio, garderMedias) {
    await Pj.sauver();
    Pj.charge = false;
    if (!garderMedias) await viderMedias();
    const P = BB.newProject(ratio || '16:9');
    BB.setProject(P);
    BB.Player.seek(0);
    Pj.charge = true;
    await Pj.sauver();
    return P;
  };
  Pj.demo = async function () {
    await Pj.sauver();
    Pj.charge = false;
    await viderMedias();
    await BB.Demo.projet();
    Pj.charge = true;
    await Pj.sauver();
  };
  Pj.supprimer = async function (id) {
    const ps = await BB.idb.all('projets');
    const p = ps.find(x => x.id === id); if (!p) return;
    const autres = new Set(ps.filter(x => x.id !== id).flatMap(x => x.medias || []));
    for (const m of p.medias || []) if (!autres.has(m) && !(id !== BB.P.id ? false : false)) { if (BB.P.id === id || !BB.medias.has(m)) await BB.idb.del('medias', m).catch(() => { }); }
    await BB.idb.del('projets', id);
  };

  /* ---------- fichier .bobine ---------- */
  Pj.enregistrerFichier = async function () {
    BB.busy('Préparation du fichier projet…');
    try {
      const medias = [];
      const blobs = [];
      for (const m of BB.medias.values()) {
        const rec = await BB.idb.get('medias', m.id).catch(() => null);
        const blob = (rec && rec.blob) || m.blob || null;
        medias.push({ id: m.id, nom: m.nom, type: rec ? rec.type : m.type, mime: m.mime, gen: m.gen || null, synth: m.synth || null, meta: m.meta || {}, taille: blob ? blob.size : 0 });
        if (blob) blobs.push(blob);
      }
      const head = new TextEncoder().encode(JSON.stringify({ v: 1, app: 'Bobine', projet: BB.P, medias }));
      const len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, head.length);
      const out = new Blob([new TextEncoder().encode('BOBINE01'), len, head, ...blobs], { type: 'application/octet-stream' });
      BB.download(out, BB.slug(BB.P.nom) + '.bobine');
      BB.toast('Projet enregistré (' + BB.fmtTaille(out.size) + ')', 'ok');
    } finally { BB.busy(false); }
  };
  Pj.ouvrirFichier = async function (file) {
    BB.busy('Ouverture du projet…');
    try {
      const buf = await file.arrayBuffer();
      const magic = new TextDecoder().decode(new Uint8Array(buf, 0, 8));
      if (magic !== 'BOBINE01') throw new Error('format');
      const n = new DataView(buf, 8, 4).getUint32(0);
      const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, n)));
      await Pj.sauver();
      Pj.charge = false;
      await viderMedias();
      let off = 12 + n;
      for (const m of head.medias) {
        const rec = { id: m.id, nom: m.nom, type: m.type, mime: m.mime, gen: m.gen, synth: m.synth, meta: m.meta, cree: Date.now(), blob: null };
        if (m.taille) { rec.blob = new Blob([buf.slice(off, off + m.taille)], { type: m.mime || '' }); off += m.taille; }
        await BB.idb.put('medias', rec).catch(() => { });
        try { await BB.chargerMedia(rec); } catch (e) { console.warn(e); }
      }
      const P = head.projet;
      BB.setProject(P);
      BB.Player.seek(0);
      Pj.charge = true;
      await Pj.sauver();
      BB.toast('Projet « ' + P.nom + ' » ouvert', 'ok');
    } catch (e) { BB.toast('Fichier projet illisible', 'warn'); console.warn(e); Pj.charge = true; }
    finally { BB.busy(false); }
  };

  /* ---------- fenêtre des projets ---------- */
  Pj.ouvrir = async function () {
    await Pj.sauver();
    const ps = (await BB.idb.all('projets').catch(() => [])).sort((a, b) => b.date - a.date);
    const fin = h('input', { type: 'file', accept: '.bobine', hidden: true, onchange: e => { const f = e.target.files[0]; if (f) { m.fermer(); Pj.ouvrirFichier(f); } } });
    const liste = h('div', { class: 'proj-liste' });
    const remplir = list => {
      liste.innerHTML = '';
      if (!list.length) liste.appendChild(h('div', { class: 'vide-petit' }, 'Aucun projet enregistré.'));
      list.forEach(p => {
        const cur = p.id === BB.P.id;
        liste.appendChild(h('div', { class: 'proj' + (cur ? ' cur' : '') },
          h('div', { class: 'proj-img' }, p.vignette ? h('img', { src: p.vignette, alt: '' }) : null, h('span', null, p.ratio || '')),
          h('div', { class: 'proj-i' }, h('b', null, p.nom), h('small', null, new Date(p.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) + ' · ' + BB.fmtTime(p.duree || 0, 0) + (cur ? ' · ouvert' : ''))),
          h('div', { class: 'proj-b' },
            cur ? null : h('button', { class: 'btn petit-btn plein', onclick: async () => { m.fermer(); await Pj.charger(p.id); } }, 'Ouvrir'),
            h('button', { class: 'btn petit-btn', title: 'Supprimer', onclick: async () => {
              if (!await BB.confirm('Supprimer définitivement « ' + p.nom + ' » ?', 'Supprimer')) return;
              if (cur) { await Pj.supprimer(p.id); m.fermer(); await Pj.nouveau(); return; }
              await Pj.supprimer(p.id); remplir((await BB.idb.all('projets')).sort((a, b) => b.date - a.date));
            } }, '🗑'))));
      });
    };
    remplir(ps);
    const m = BB.modal({
      titre: 'Mes projets', large: true, cls: 'modal-projets',
      corps: [
        h('div', { class: 'rangee' },
          h('button', { class: 'btn plein', onclick: () => { m.fermer(); BB.Smart.nouveauAssistant(); } }, '+ Nouveau projet'),
          h('button', { class: 'btn', onclick: async () => { m.fermer(); await Pj.demo(); } }, '🎬 Projet de démo'),
          h('button', { class: 'btn', onclick: () => fin.click() }, '📂 Ouvrir un fichier .bobine'),
          h('button', { class: 'btn', onclick: () => Pj.enregistrerFichier() }, '💾 Enregistrer en fichier'), fin),
        h('p', { class: 'aide' }, 'Tout est enregistré automatiquement dans ce navigateur (médias compris). Le fichier .bobine sert à transporter un projet vers un autre ordinateur.'),
        liste]
    });
  };

  Pj.init = function () {
    BB.on('projet', () => { if (Pj.charge) auto(); });
    BB.on('medias', () => { if (Pj.charge) auto(); });
    window.addEventListener('pagehide', () => { if (Pj.charge) Pj.sauver(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && Pj.charge) Pj.sauver(); });
  };
})();
