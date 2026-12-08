// Studio — la Boîte : tous les colis du Pont (écouter, télécharger, aperçu, renvoyer, supprimer)
import { $, $$, el, LES3, nomApp, iconeApp, couleurApp, fmtTemps, ilYa, pics, dessinerOnde, dessinerRoll } from "./outils.js";
import * as audio from "./audio.js";

const TYPES = { audio: "Son", notes: "Notes", code: "Code" };

export function monterBoite() {
  const Pont = window.Pont;
  const ul = $("#colis"), nb = $("#boiteNb"), bVider = $("#boiteVider");
  let filtre = "", liste = [], menuOuvert = null, minuteur = 0;
  const cachePics = new Map();          // id -> pics
  const nouveaux = new Set();
  const cartes = new Map();             // id -> { li, onde, maj }

  // ---------------------------------------------------------------- filtres / vider
  $$(".filtre[data-f]").forEach(b => b.addEventListener("click", () => {
    filtre = b.dataset.f;
    $$(".filtre[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    dessiner();
  }));
  confirmerDeuxFois(bVider, "Vider", "Sûr ? Tout effacer", async () => {
    audio.arreter();
    try { await Pont.vider(); } catch (e) { Pont.toast("Impossible de vider : " + e.message); }
    rafraichir();
  });

  // ---------------------------------------------------------------- chargement
  async function rafraichir() {
    try { liste = await Pont.boite(); }
    catch (e) { liste = []; ul.textContent = ""; ul.appendChild(el("li", "colis-vide", "La Boîte n'est pas disponible dans ce navigateur (" + e.message + ").")); return; }
    dessiner();
  }
  const plusTard = () => { clearTimeout(minuteur); minuteur = setTimeout(rafraichir, 150); };
  Pont.ecouter(m => {
    if (m.k === "colis") { nouveaux.add(m.colis.id); plusTard(); }
    else if (m.k === "supprime") plusTard();
  });

  // ---------------------------------------------------------------- affichage
  function dessiner() {
    fermerMenu();
    const vus = liste.filter(c => !filtre || c.type === filtre);
    nb.textContent = liste.length ? String(liste.length) : "";
    bVider.hidden = !liste.length;
    const garder = new Set(vus.map(c => c.id));
    for (const [id, c] of cartes) if (!garder.has(id)) { c.li.remove(); cartes.delete(id); }
    const vide = ul.querySelector(".colis-vide");
    if (vide) vide.remove();
    if (!vus.length) {
      ul.appendChild(el("li", "colis-vide", liste.length
        ? "Aucun colis de ce type."
        : "La Boîte est vide. Quand une appli envoie un son, des notes ou du code, il arrive ici."));
      return;
    }
    vus.forEach((c, i) => {
      let carte = cartes.get(c.id);
      if (!carte) { carte = fabriquer(c); cartes.set(c.id, carte); }
      else carte.maj();
      if (ul.children[i] !== carte.li) ul.insertBefore(carte.li, ul.children[i] || null);
    });
    nouveaux.clear();
  }

  function fabriquer(c) {
    const li = el("li", "carte" + (nouveaux.has(c.id) ? " nouveau" : ""));
    li.style.setProperty("--c", couleurApp(c.de));
    li.setAttribute("aria-label", TYPES[c.type] + " : " + c.titre);
    const tete = el("div", "c-tete");
    const ty = el("span", "c-type", TYPES[c.type] || c.type); ty.dataset.t = c.type;
    const noms = el("div", "c-noms");
    const ti = el("div", "c-titre", c.titre); ti.title = c.titre;
    const route = el("div", "c-route",
      iconeApp(c.de) + " " + nomApp(c.de) + "  →  " + (c.vers === "*" ? "tout le monde" : iconeApp(c.vers) + " " + nomApp(c.vers)));
    const meta = el("div", "c-meta");
    noms.append(ti, route, meta);
    tete.append(ty, noms);
    li.appendChild(tete);
    const maj = () => {
      const bouts = [ilYa(c.cree)];
      if (c.bpm) bouts.push(Math.round(c.bpm) + " BPM");
      if (c.tonalite) bouts.push(c.tonalite);
      if (c.duree) bouts.push(fmtTemps(c.duree));
      meta.textContent = bouts.join(" · ");
    };
    maj();

    const btns = el("div", "c-btns");
    let onde = null;
    if (c.type === "audio") {
      onde = el("canvas", "c-onde");
      onde.setAttribute("role", "img"); onde.setAttribute("aria-label", "Forme d'onde de " + c.titre);
      li.appendChild(onde);
      requestAnimationFrame(() => dessinerOnde(onde, cachePics.get(c.id) || null));
      observer.observe(onde);
      onde.dataset.id = c.id;
      const bLire = bouton("▶ Écouter", "c-bt c-lire");
      bLire.setAttribute("aria-pressed", "false");
      bLire.onclick = () => basculerLecture(c, bLire, onde, li);
      onde.addEventListener("click", ev => {
        const r = onde.getBoundingClientRect();
        basculerLecture(c, bLire, onde, li, (ev.clientX - r.left) / r.width);
      });
      const bWav = bouton("⬇ WAV", "c-bt");
      bWav.title = "Télécharger en WAV";
      bWav.setAttribute("aria-label", "Télécharger " + c.titre + " en WAV");
      bWav.onclick = () => occupe(bWav, async () => {
        const plein = await Pont.prendre(c.id);
        if (!plein) throw new Error("ce colis n'existe plus");
        telecharger(Pont.wav(plein.donnees), nomFichier(c.titre) + ".wav");
      });
      btns.append(bLire, bWav);
    } else {
      const ap = el("div", "c-apercu"); ap.hidden = true;
      const bAp = bouton(c.type === "notes" ? "Voir les notes" : "Voir le code", "c-bt");
      bAp.setAttribute("aria-expanded", "false");
      bAp.onclick = () => occupe(bAp, async () => {
        const ouvrir = ap.hidden;
        if (ouvrir && !ap.firstChild) {
          const plein = await Pont.prendre(c.id);
          if (!plein) throw new Error("ce colis n'existe plus");
          if (c.type === "notes") {
            const cv = el("canvas");
            cv.setAttribute("role", "img");
            cv.setAttribute("aria-label", "Aperçu des " + plein.donnees.notes.length + " notes, comme un piano mécanique");
            ap.appendChild(cv);
            ap.hidden = false;
            dessinerRoll(cv, plein.donnees);
            const pistes = (plein.donnees.pistes || []).map(p => p.nom).filter(Boolean);
            ap.appendChild(el("p", "c-meta", "  " + plein.donnees.notes.length + " notes" + (pistes.length ? " · " + pistes.join(", ") : "")));
          } else {
            const pre = el("pre");
            const txt = plein.donnees.texte || "";
            const lignes = txt.split("\n");
            pre.textContent = lignes.slice(0, 400).join("\n") + (lignes.length > 400 ? "\n…" : "");
            pre.tabIndex = 0;
            pre.setAttribute("aria-label", "Code " + (plein.donnees.langage === "js" ? "JavaScript" : "Python"));
            ap.appendChild(pre);
          }
        }
        ap.hidden = !ouvrir;
        bAp.setAttribute("aria-expanded", String(ouvrir));
        bAp.textContent = ouvrir ? "Cacher" : (c.type === "notes" ? "Voir les notes" : "Voir le code");
      });
      btns.appendChild(bAp);
      if (c.type === "code") {
        const bDl = bouton("⬇ Fichier", "c-bt");
        bDl.onclick = () => occupe(bDl, async () => {
          const plein = await Pont.prendre(c.id);
          if (!plein) throw new Error("ce colis n'existe plus");
          const js = plein.donnees.langage === "js";
          telecharger(new Blob([plein.donnees.texte], { type: "text/plain" }), nomFichier(c.titre) + (js ? ".js" : ".py"));
        });
        btns.appendChild(bDl);
      }
      li.appendChild(ap);
    }
    // envoyer vers…
    const bEnv = bouton("Envoyer vers…", "c-bt");
    bEnv.setAttribute("aria-haspopup", "menu"); bEnv.setAttribute("aria-expanded", "false");
    bEnv.onclick = () => ouvrirMenu(c, bEnv, btns);
    const bSup = bouton("🗑", "c-bt");
    bSup.title = "Supprimer"; bSup.setAttribute("aria-label", "Supprimer " + c.titre);
    confirmerDeuxFois(bSup, "🗑", "Sûr ?", async () => {
      if (audio.enCours() === "colis:" + c.id) audio.arreter();
      audio.oublier("colis:" + c.id);
      await Pont.supprimer(c.id);
    });
    btns.append(bEnv, bSup);
    li.appendChild(btns);
    return { li, onde, maj };
  }

  // ---------------------------------------------------------------- formes d'onde (chargées quand la carte est visible)
  const file = [];
  let occupeFile = false;
  const observer = new IntersectionObserver(entrees => entrees.forEach(e => {
    if (e.isIntersecting) { observer.unobserve(e.target); file.push(e.target); suivant(); }
  }));
  async function suivant() {
    if (occupeFile || !file.length) return;
    occupeFile = true;
    const cv = file.shift(), id = cv.dataset.id;
    try {
      if (!cachePics.has(id)) {
        const plein = await Pont.prendre(id);
        if (plein && plein.type === "audio") cachePics.set(id, pics(plein.donnees, 220));
      }
      if (cv.isConnected) dessinerOnde(cv, cachePics.get(id) || null);
    } catch (e) { /* colis disparu entre-temps */ }
    occupeFile = false;
    setTimeout(suivant, 30);
  }

  // ---------------------------------------------------------------- lecture
  let boucle = 0;
  async function basculerLecture(c, b, onde, li, ou) {
    const cle = "colis:" + c.id;
    if (audio.enCours() === cle && ou == null) { audio.arreter(); return; }
    b.disabled = true;
    try {
      const plein = await Pont.prendre(c.id);
      if (!plein) throw new Error("ce colis n'existe plus");
      if (!cachePics.has(c.id)) cachePics.set(c.id, pics(plein.donnees, 220));
      const duree = plein.donnees.canaux[0].length / plein.donnees.sampleRate;
      audio.jouer(cle, plein.donnees, ou != null ? ou * duree : 0);
      const tour = () => {
        const p = audio.position(cle);
        if (p == null) { dessinerOnde(onde, cachePics.get(c.id)); return; }
        dessinerOnde(onde, cachePics.get(c.id), p / duree);
        boucle = requestAnimationFrame(tour);
      };
      cancelAnimationFrame(boucle);
      tour();
    } catch (e) { Pont.toast("Lecture impossible : " + e.message); }
    b.disabled = false;
  }
  audio.surChangement(cle => {
    for (const [id, c] of cartes) {
      const joue = cle === "colis:" + id;
      c.li.classList.toggle("joue", joue);
      const b = c.li.querySelector(".c-lire");
      if (b) { b.textContent = joue ? "■ Stop" : "▶ Écouter"; b.setAttribute("aria-pressed", String(joue)); }
      if (!joue && c.onde && cachePics.has(id)) dessinerOnde(c.onde, cachePics.get(id));
    }
  });

  // ---------------------------------------------------------------- menu « Envoyer vers… »
  function ouvrirMenu(c, b, parent) {
    if (menuOuvert && menuOuvert.bouton === b) return fermerMenu(true);
    fermerMenu();
    const menu = el("div", "c-menu");
    menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", "Envoyer « " + c.titre + " » vers");
    const pres = Pont.presents();
    LES3.forEach(a => {
      const it = el("button");
      it.type = "button"; it.setAttribute("role", "menuitem");
      const pt = el("span", "point" + (pres[a] ? " on" : "")); pt.setAttribute("aria-hidden", "true");
      it.append(pt, document.createTextNode(iconeApp(a) + " " + nomApp(a) + (pres[a] ? "" : " (fermée)")));
      it.onclick = async () => {
        fermerMenu(true);
        try {
          const plein = await Pont.prendre(c.id);
          if (!plein) throw new Error("ce colis n'existe plus");
          await Pont.envoyer({ type: plein.type, de: "studio", vers: a, titre: plein.titre, bpm: plein.bpm, tonalite: plein.tonalite, mesure: plein.mesure, duree: plein.duree, donnees: plein.donnees });
          Pont.toast("Envoyé à " + nomApp(a) + " ✓ (ouvre « ⇄ Pont » dans l'appli pour l'ouvrir)");
        } catch (e) { Pont.toast("Envoi impossible : " + e.message); }
      };
      menu.appendChild(it);
    });
    parent.appendChild(menu);
    b.setAttribute("aria-expanded", "true");
    menuOuvert = { menu, bouton: b };
    menu.querySelector("button").focus();
    menu.addEventListener("keydown", e => {
      const items = [...menu.querySelectorAll("button")], i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fermerMenu(true); }
      else if (e.key === "Tab") fermerMenu();
    });
  }
  function fermerMenu(rendreFocus) {
    if (!menuOuvert) return;
    const { menu, bouton } = menuOuvert;
    menuOuvert = null;
    menu.remove();
    bouton.setAttribute("aria-expanded", "false");
    if (rendreFocus) bouton.focus();
  }
  document.addEventListener("pointerdown", e => {
    if (menuOuvert && !menuOuvert.menu.contains(e.target) && e.target !== menuOuvert.bouton) fermerMenu();
  }, true);

  rafraichir();
  setInterval(() => cartes.forEach(c => c.maj()), 30000);
  return { rafraichir };
}

// ---------------------------------------------------------------- petits outils
function bouton(txt, cls) { const b = el("button", cls, txt); b.type = "button"; return b; }
async function occupe(b, f) {
  b.disabled = true;
  try { await f(); } catch (e) { window.Pont.toast("Oups : " + e.message); }
  b.disabled = false;
}
function confirmerDeuxFois(b, txt, txtSur, f) {
  let arme = 0;
  b.addEventListener("click", async () => {
    if (!arme) {
      b.classList.add("sur"); b.textContent = txtSur;
      arme = setTimeout(() => { arme = 0; b.classList.remove("sur"); b.textContent = txt; }, 3000);
      return;
    }
    clearTimeout(arme); arme = 0;
    b.classList.remove("sur"); b.textContent = txt;
    try { await f(); } catch (e) { window.Pont.toast("Oups : " + e.message); }
  });
}
export function nomFichier(t) { return (t || "son").replace(/[\\/:*?"<>|]+/g, "-").trim().slice(0, 80) || "son"; }
export function telecharger(blob, nom) {
  const u = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
