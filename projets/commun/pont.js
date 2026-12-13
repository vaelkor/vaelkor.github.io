/* ==========================================================================
   Le Pont : fait communiquer les applis de musique de vaelkor
   (Partition Code, BeatForge, Sillon, Studio), sur le même site.

   Script classique (pas de module) : <script src="../commun/pont.js"></script>
   Tout passe par le navigateur de l'utilisateur, rien n'est envoyé sur Internet :
   - IndexedDB « vaelkor-pont » : la boîte aux lettres partagée (les « colis ») ;
   - BroadcastChannel « vaelkor-pont » : messages en direct entre les onglets / iframes
     (nouveau colis, présence des applis, tempo partagé, commandes de Studio).

   Un colis :
     { id, type: "audio" | "notes" | "code", de, vers ("*" = tout le monde), titre,
       cree (ms), bpm?, tonalite?, mesure? ("4/4"), donnees }
     audio : { sampleRate, canaux: [Float32Array, ...] }
     notes : { pistes: [{ id, nom, instrument?, batterie? }],
               notes: [{ t, d, midi, vel?, piste? }] }   // t et d en TEMPS (noires), vel 1-127
     code  : { langage: "py" | "js", texte }

   Applis connues : "partition", "beatforge", "sillon", "studio".
   ========================================================================== */
(function () {
  "use strict";
  if (window.Pont) return;

  const APPS = {
    partition: { nom: "Partition Code", dossier: "partition-code", icone: "🎼", couleur: "#3b82f6" },
    beatforge: { nom: "BeatForge", dossier: "beatforge", icone: "🥁", couleur: "#c026d3" },
    sillon: { nom: "Sillon", dossier: "sillon", icone: "💿", couleur: "#a855f7" },
    orchestre: { nom: "Orchestre", dossier: "orchestre", icone: "🎹", couleur: "#22d3ee" },
    pulsar: { nom: "Pulsar", dossier: "pulsar", icone: "🎯", couleur: "#ec4899" },
    studio: { nom: "Studio", dossier: "studio", icone: "🎛️", couleur: "#f59e0b" },
  };
  const TYPES = { audio: "Son", notes: "Notes", code: "Code" };
  const DB_NOM = "vaelkor-pont", STORE = "colis", CANAL = "vaelkor-pont";
  const MAX_COLIS = 40;                       // les plus vieux partent au-delà

  // ---------------------------------------------------------------- base de données
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((ok, ko) => {
      if (!("indexedDB" in window)) return ko(new Error("IndexedDB indisponible"));
      const r = indexedDB.open(DB_NOM, 1);
      r.onupgradeneeded = () => {
        const s = r.result.createObjectStore(STORE, { keyPath: "id" });
        s.createIndex("cree", "cree");
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error || new Error("IndexedDB refusée"));
    });
    dbP.catch(() => { dbP = null; });
    return dbP;
  }
  function tx(mode, fn) {
    return db().then(d => new Promise((ok, ko) => {
      const t = d.transaction(STORE, mode), s = t.objectStore(STORE);
      let res;
      Promise.resolve(fn(s)).then(v => { res = v; });
      t.oncomplete = () => ok(res);
      t.onerror = t.onabort = () => ko(t.error || new Error("transaction IndexedDB échouée"));
    }));
  }
  const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });

  // ---------------------------------------------------------------- canal en direct
  const canal = "BroadcastChannel" in window ? new BroadcastChannel(CANAL) : null;
  const ecouteurs = new Set();
  function diffuser(msg) {
    if (canal) try { canal.postMessage(msg); } catch (e) { /* colis trop gros ou non clonable : ignoré */ }
    // aussi pour les écouteurs de cette même page (BroadcastChannel ne se renvoie pas à soi-même)
    ecouteurs.forEach(f => { try { f(msg, true); } catch (e) { console.error(e); } });
  }
  if (canal) canal.onmessage = e => ecouteurs.forEach(f => { try { f(e.data, false); } catch (er) { console.error(er); } });
  function ecouter(f) { ecouteurs.add(f); return () => ecouteurs.delete(f); }

  // ---------------------------------------------------------------- colis
  const nouvelId = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  const resume = c => ({ id: c.id, type: c.type, de: c.de, vers: c.vers, titre: c.titre, cree: c.cree, bpm: c.bpm, tonalite: c.tonalite, duree: c.duree });

  function verifier(c) {
    if (!c || typeof c !== "object") throw new Error("colis vide");
    if (!TYPES[c.type]) throw new Error("type de colis inconnu : " + c.type);
    if (!APPS[c.de]) throw new Error("expéditeur inconnu : " + c.de);
    if (c.vers !== "*" && !APPS[c.vers]) throw new Error("destinataire inconnu : " + c.vers);
    const d = c.donnees;
    if (c.type === "audio") {
      if (!d || !(d.sampleRate > 0) || !Array.isArray(d.canaux) || !d.canaux.length || !d.canaux.every(x => x instanceof Float32Array))
        throw new Error("son invalide : il faut { sampleRate, canaux: [Float32Array] }");
    } else if (c.type === "notes") {
      if (!d || !Array.isArray(d.notes)) throw new Error("notes invalides : il faut { notes: [...] }");
      d.notes.forEach((n, i) => {
        if (!(Number.isFinite(n.t) && Number.isFinite(n.d) && n.d > 0 && Number.isFinite(n.midi)))
          throw new Error("note " + i + " invalide (t, d > 0, midi)");
      });
      if (!Array.isArray(d.pistes)) d.pistes = [];
    } else if (c.type === "code") {
      if (!d || typeof d.texte !== "string") throw new Error("code invalide : il faut { langage, texte }");
    }
  }

  async function envoyer(colis) {
    const c = Object.assign({ vers: "*", titre: "Sans titre" }, colis, { id: nouvelId(), cree: Date.now() });
    verifier(c);
    if (c.type === "audio" && !c.duree) c.duree = c.donnees.canaux[0].length / c.donnees.sampleRate;
    if (c.type === "notes" && !c.duree) c.duree = c.donnees.notes.reduce((m, n) => Math.max(m, n.t + n.d), 0) * 60 / (c.bpm || 120);
    await tx("readwrite", s => s.put(c));
    await menage();
    diffuser({ k: "colis", colis: resume(c) });
    return c.id;
  }
  async function menage() {
    const tous = await tx("readonly", s => req(s.index("cree").getAllKeys()));
    if (tous.length > MAX_COLIS) await tx("readwrite", s => tous.slice(0, tous.length - MAX_COLIS).forEach(k => s.delete(k)));
  }
  const prendre = id => tx("readonly", s => req(s.get(id)));
  async function supprimer(id) { await tx("readwrite", s => s.delete(id)); diffuser({ k: "supprime", id }); }
  async function vider(app) {
    const l = await boite(app);
    await tx("readwrite", s => l.forEach(c => s.delete(c.id)));
    diffuser({ k: "supprime", id: null });
  }
  // liste (sans les données lourdes) des colis pour une appli : ceux qui lui sont adressés ou à tout le monde,
  // sauf ceux qu'elle a envoyés elle-même. app absent = tous les colis.
  async function boite(app) {
    const tous = await tx("readonly", s => req(s.getAll()));
    return tous.filter(c => !app || ((c.vers === app || c.vers === "*") && c.de !== app))
      .sort((a, b) => b.cree - a.cree).map(resume);
  }

  // ---------------------------------------------------------------- présence (qui est ouvert ?)
  const vus = {};                               // app -> { ts, titre, etat }
  let moi = null, minuteurPresence = 0;
  function presenter(app, info) {
    moi = app;
    const ping = () => diffuser({ k: "presence", app, ts: Date.now(), info: (typeof info === "function" ? info() : info) || {} });
    clearInterval(minuteurPresence); ping(); minuteurPresence = setInterval(ping, 2000);
    window.addEventListener("pagehide", () => diffuser({ k: "depart", app }));
  }
  ecouter(m => {
    if (m.k === "presence") vus[m.app] = { ts: m.ts, info: m.info };
    else if (m.k === "depart") delete vus[m.app];
    else if (m.k === "qui" && moi) diffuser({ k: "presence", app: moi, ts: Date.now(), info: {} });
  });
  function presents() {
    const t = Date.now(), r = {};
    for (const a in vus) if (t - vus[a].ts < 5000) r[a] = vus[a].info;
    return r;
  }
  if (canal) diffuser({ k: "qui" });

  // ---------------------------------------------------------------- tempo partagé
  // origine = Date.now() (ms) au moment du temps 0 ; chaque appli peut caler sa lecture dessus.
  let transport = { bpm: 120, joue: false, origine: 0, de: null };
  function publierTransport(t) {
    transport = Object.assign({}, transport, t, { ts: Date.now() });
    diffuser({ k: "transport", transport });
  }
  ecouter(m => { if (m.k === "transport") transport = m.transport; });

  // ---------------------------------------------------------------- commandes (Studio pilote les applis)
  const attentes = new Map();
  let gestionnaire = null;
  function surCommande(app, f) { moi = moi || app; gestionnaire = { app, f }; }
  function commander(app, action, args, delai) {
    const id = nouvelId();
    return new Promise((ok, ko) => {
      const minut = setTimeout(() => { attentes.delete(id); ko(new Error(APPS[app].nom + " ne répond pas (" + action + ")")); }, delai || 180000);
      attentes.set(id, { ok, ko, minut });
      diffuser({ k: "commande", id, vers: app, action, args: args || {} });
    });
  }
  ecouter((m, local) => {
    if (m.k === "commande" && gestionnaire && m.vers === gestionnaire.app && !local) {
      Promise.resolve().then(() => gestionnaire.f(m.action, m.args))
        .then(r => diffuser({ k: "reponse", id: m.id, ok: true, r: r === undefined ? null : r }),
              e => diffuser({ k: "reponse", id: m.id, ok: false, erreur: String((e && e.message) || e) }));
    } else if (m.k === "reponse" && attentes.has(m.id)) {
      const a = attentes.get(m.id); attentes.delete(m.id); clearTimeout(a.minut);
      m.ok ? a.ok(m.r) : a.ko(new Error(m.erreur));
    } else if (m.k === "progres" && progresEcouteurs.size) progresEcouteurs.forEach(f => f(m));
  });
  const progresEcouteurs = new Set();
  // une appli signale où elle en est pendant une commande (Studio l'affiche)
  function progres(app, texte, part) { diffuser({ k: "progres", app, texte, part: part == null ? null : part }); }
  function surProgres(f) { progresEcouteurs.add(f); return () => progresEcouteurs.delete(f); }

  // ---------------------------------------------------------------- outils audio
  function depuisBuffer(buf) {
    const canaux = [];
    for (let i = 0; i < buf.numberOfChannels; i++) canaux.push(new Float32Array(buf.getChannelData(i)));
    return { sampleRate: buf.sampleRate, canaux };
  }
  function versBuffer(ctx, d) {
    const b = ctx.createBuffer(d.canaux.length, d.canaux[0].length, d.sampleRate);
    d.canaux.forEach((c, i) => b.copyToChannel(c, i));
    return b;
  }
  function wav(d) {                               // 16 bits, pour télécharger / écouter un colis
    const nc = d.canaux.length, n = d.canaux[0].length, ab = new ArrayBuffer(44 + n * nc * 2), v = new DataView(ab);
    const ecr = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    ecr(0, "RIFF"); v.setUint32(4, 36 + n * nc * 2, true); ecr(8, "WAVE"); ecr(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nc, true); v.setUint32(24, d.sampleRate, true);
    v.setUint32(28, d.sampleRate * nc * 2, true); v.setUint16(32, nc * 2, true); v.setUint16(34, 16, true);
    ecr(36, "data"); v.setUint32(40, n * nc * 2, true);
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) {
      const x = Math.max(-1, Math.min(1, d.canaux[c][i])); v.setInt16(o, x < 0 ? x * 32768 : x * 32767, true); o += 2;
    }
    return new Blob([ab], { type: "audio/wav" });
  }

  // ---------------------------------------------------------------- adresses des applis
  function urlApp(app, params) {
    const ici = location.pathname.match(/^(.*\/projets\/)[^/]+\//);
    const base = ici ? ici[1] : "/projets/";
    const q = params ? "?" + new URLSearchParams(params).toString() : "";
    return base + APPS[app].dossier + "/" + q;
  }
  // paramètres reçus au démarrage : ?pont=<id colis> (importer ce colis), ?studio=1 (dans Studio), ?demo=<nom>
  function parametres() {
    const p = new URLSearchParams(location.search);
    return { colis: p.get("pont"), studio: p.get("studio") === "1", demo: p.get("demo") };
  }
  const dansStudio = () => { try { return window.parent !== window && parametres().studio; } catch (e) { return false; } };

  // ---------------------------------------------------------------- le bouton « ⇄ Pont » (même look dans toutes les applis)
  const CSS = `
.pont-btn{position:relative;display:inline-flex;align-items:center;gap:6px;font:600 14px/1 system-ui,sans-serif;padding:9px 14px;border-radius:10px;border:1px solid #ffffff33;background:linear-gradient(135deg,#f59e0b,#ef4444);color:#fff;cursor:pointer;box-shadow:0 2px 10px #0004}
.pont-btn:focus-visible{outline:3px solid #fde047;outline-offset:2px}
.pont-badge{position:absolute;top:-7px;right:-7px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:#22c55e;color:#04210f;font:700 12px/19px system-ui;text-align:center}
.pont-badge[hidden]{display:none}
.pont-panneau{position:fixed;z-index:99999;right:16px;top:64px;width:min(400px,calc(100vw - 32px));max-height:calc(100vh - 90px);overflow:auto;background:#12121c;color:#eee;border:1px solid #ffffff26;border-radius:14px;box-shadow:0 18px 60px #000a;font:14px/1.4 system-ui,sans-serif;padding:14px}
.pont-panneau h3{margin:4px 0 8px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#fbbf24}
.pont-panneau .pont-ligne{display:flex;align-items:center;gap:8px;padding:8px;border-radius:9px;background:#ffffff0b;margin-bottom:6px}
.pont-panneau .pont-ligne b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.pont-panneau small{color:#aaa}
.pont-panneau button{font:600 13px system-ui;padding:6px 10px;border-radius:8px;border:1px solid #ffffff2a;background:#ffffff14;color:#fff;cursor:pointer}
.pont-panneau button:hover{background:#ffffff26}.pont-panneau button.plein{background:#f59e0b;color:#1a1000;border-color:#f59e0b}
.pont-panneau .pont-vide{color:#999;padding:6px 2px}
.pont-panneau .pont-dests{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.pont-point{width:8px;height:8px;border-radius:50%;background:#555;display:inline-block}.pont-point.on{background:#22c55e;box-shadow:0 0 6px #22c55e}
.pont-toast{position:fixed;z-index:99999;left:50%;bottom:22px;transform:translateX(-50%);background:#12121c;color:#fff;border:1px solid #f59e0b;border-radius:12px;padding:10px 16px;font:600 14px system-ui;box-shadow:0 10px 40px #000a}`;
  function styler() {
    if (document.getElementById("pont-css")) return;
    const s = document.createElement("style"); s.id = "pont-css"; s.textContent = CSS; document.head.appendChild(s);
  }
  function toast(t) {
    styler();
    const d = document.createElement("div"); d.className = "pont-toast"; d.setAttribute("role", "status"); d.textContent = t;
    document.body.appendChild(d); setTimeout(() => d.remove(), 3200);
  }
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? "à l'instant" : s < 3600 ? "il y a " + Math.round(s / 60) + " min" : "il y a " + Math.round(s / 3600) + " h"; };

  /* monterBouton(conteneur, {
       app: "sillon",
       envois: [{ type: "audio", titre: "Mon mix", faire: async () => ({ donnees, bpm?, tonalite?, titre? }) }, ...],
       recevoir: { audio: async colis => {}, notes: async colis => {}, code: async colis => {} }   // types acceptés
     }) */
  function monterBouton(conteneur, opt) {
    styler();
    const app = opt.app;
    const b = el("button", "pont-btn"); b.type = "button";
    b.innerHTML = '<span aria-hidden="true">⇄</span> Pont';
    b.title = "Envoyer vers une autre appli, ou ouvrir ce que les autres t'ont envoyé";
    b.setAttribute("aria-haspopup", "dialog");
    const badge = el("span", "pont-badge"); badge.hidden = true; b.appendChild(badge);
    conteneur.appendChild(b);
    let panneau = null, generation = 0;

    async function majBadge() {
      try {
        const l = (await boite(app)).filter(c => opt.recevoir && opt.recevoir[c.type]);
        badge.hidden = !l.length; badge.textContent = l.length;
        b.setAttribute("aria-label", "Pont" + (l.length ? ", " + l.length + " reçu" + (l.length > 1 ? "s" : "") : ""));
      } catch (e) { badge.hidden = true; }
    }
    async function remplir() {
      if (!panneau) return;
      const gen = ++generation, cible = panneau;
      const frag = document.createDocumentFragment();
      const pres = presents();
      frag.appendChild(el("h3", "", "Envoyer vers"));
      const autres = Object.keys(APPS).filter(a => a !== app);
      (opt.envois || []).forEach(env => {
        const ligne = el("div", "pont-ligne");
        ligne.appendChild(el("b", "", (TYPES[env.type] || env.type) + " · " + env.titre));
        frag.appendChild(ligne);
        const dests = el("div", "pont-dests");
        autres.filter(a => !env.vers || env.vers.includes(a)).forEach(a => {
          const bt = el("button", "", APPS[a].icone + " " + APPS[a].nom);
          const p = el("span", "pont-point" + (pres[a] ? " on" : "")); p.title = pres[a] ? "ouverte" : "fermée";
          bt.prepend(p, " ");
          bt.onclick = async () => {
            bt.disabled = true; bt.textContent = "…";
            try {
              const r = await env.faire();
              const id = await envoyer(Object.assign({ type: env.type, de: app, vers: a, titre: env.titre }, r));
              toast("Envoyé à " + APPS[a].nom + " ✓");
              if (!pres[a] && !dansStudio() && confirm(APPS[a].nom + " n'est pas ouverte. L'ouvrir avec cet envoi ?"))
                window.open(urlApp(a, { pont: id }), "_blank");
            } catch (e) { toast("Envoi impossible : " + e.message); }
            remplir();
          };
          dests.appendChild(bt);
        });
        frag.appendChild(dests);
      });
      if (!(opt.envois || []).length) frag.appendChild(el("div", "pont-vide", "Rien à envoyer pour l'instant."));
      frag.appendChild(el("h3", "", "Reçus"));
      let l = [], erreurBoite = null;
      try { l = (await boite(app)).filter(c => opt.recevoir && opt.recevoir[c.type]); }
      catch (e) { erreurBoite = e; }
      if (gen !== generation || panneau !== cible) return;      // un remplissage plus récent a pris la main
      if (erreurBoite) frag.appendChild(el("div", "pont-vide", "Boîte indisponible : " + erreurBoite.message));
      if (!l.length) frag.appendChild(el("div", "pont-vide", "Rien reçu. Les autres applis peuvent t'envoyer des sons, des notes ou du code."));
      l.forEach(c => {
        const ligne = el("div", "pont-ligne");
        const t = el("b", "", APPS[c.de].icone + " " + c.titre);
        const info = el("small", "", " " + TYPES[c.type] + (c.bpm ? " · " + Math.round(c.bpm) + " BPM" : "") + " · " + ago(c.cree));
        t.appendChild(info);
        const imp = el("button", "plein", "Ouvrir"), sup = el("button", "", "✕");
        sup.title = "Supprimer"; sup.setAttribute("aria-label", "Supprimer " + c.titre);
        imp.onclick = async () => {
          imp.disabled = true; imp.textContent = "…";
          try { await opt.recevoir[c.type](await prendre(c.id)); toast("« " + c.titre + " » importé ✓"); fermer(); }
          catch (e) { toast("Import impossible : " + e.message); imp.disabled = false; imp.textContent = "Ouvrir"; }
        };
        sup.onclick = async () => { await supprimer(c.id); remplir(); };
        ligne.append(t, imp, sup); frag.appendChild(ligne);
      });
      const pied = el("div", "pont-dests");
      const st = el("button", "", "🎛️ Ouvrir Studio");
      st.onclick = () => window.open(urlApp("studio"), "_blank");
      if (app !== "studio" && !dansStudio()) pied.appendChild(st);
      frag.appendChild(pied);
      cible.replaceChildren(frag);
    }
    function fermer() { if (panneau) { panneau.remove(); panneau = null; b.setAttribute("aria-expanded", "false"); b.focus(); } }
    b.onclick = () => {
      if (panneau) return fermer();
      panneau = el("div", "pont-panneau"); panneau.setAttribute("role", "dialog"); panneau.setAttribute("aria-label", "Pont entre les applis");
      document.body.appendChild(panneau); b.setAttribute("aria-expanded", "true");
      remplir().then(() => { const f = panneau && panneau.querySelector("button"); if (f) f.focus(); });
    };
    document.addEventListener("keydown", e => { if (e.key === "Escape" && panneau) fermer(); });
    document.addEventListener("pointerdown", e => { if (panneau && !panneau.contains(e.target) && !b.contains(e.target)) fermer(); }, true);
    ecouter(m => {
      if (m.k === "colis" || m.k === "supprime") majBadge();
      if (m.k === "colis" && m.colis.de !== app && (m.colis.vers === app || m.colis.vers === "*") && opt.recevoir && opt.recevoir[m.colis.type] && !dansStudio())
        toast(APPS[m.colis.de].icone + " " + APPS[m.colis.de].nom + " t'a envoyé « " + m.colis.titre + " »");
      if (panneau && (m.k === "colis" || m.k === "supprime")) remplir();
    });
    majBadge();
    // ouvert avec ?pont=<id> : on importe tout de suite
    const p = parametres();
    if (p.colis && opt.recevoir) prendre(p.colis).then(c => {
      if (c && opt.recevoir[c.type]) return opt.recevoir[c.type](c).then(() => toast("« " + c.titre + " » importé ✓"));
    }).catch(e => toast("Import impossible : " + e.message));
    return { bouton: b, majBadge, fermer };
  }

  window.Pont = {
    version: 1, APPS, TYPES,
    envoyer, prendre, supprimer, vider, boite, ecouter,
    presenter, presents,
    publierTransport, transport: () => transport,
    surCommande, commander, progres, surProgres,
    depuisBuffer, versBuffer, wav,
    urlApp, parametres, dansStudio,
    monterBouton, toast,
  };
})();
