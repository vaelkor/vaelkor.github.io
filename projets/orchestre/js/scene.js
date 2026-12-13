// Orchestre — la scène « spectacle » : tous les instruments du morceau en même temps, celui qui joue s'illumine
import { el } from "./util.js";
import { INSTR } from "./instruments.js";
import { creerVue } from "./vues.js";

export function creerScene(hote, { surChoix } = {}) {
  const cartes = new Map();          // piste.id -> { carte, vue, n, fin }
  let signature = "";

  function construire(P, force) {
    const pistes = P.pistes.filter(p => p.notes.length);
    const sig = pistes.map(p => p.id + p.instrument + p.couleur + p.nom + (p.muet ? 1 : 0)).join("|");
    if (sig === signature && !force) return;
    signature = sig;
    cartes.forEach(c => c.vue.detruire());
    cartes.clear();
    hote.replaceChildren();
    if (!pistes.length) {
      const v = el("div", "scene-vide");
      v.append(el("b", "", "La scène est vide pour l'instant"), el("span", "", "Enregistre une piste avec ⏺, charge une démo, ou reçois une partition par le ⇄ Pont : chaque instrument viendra jouer ici."));
      hote.appendChild(v);
      return;
    }
    hote.style.setProperty("--n", pistes.length);
    pistes.forEach(p => {
      const inst = INSTR[p.instrument];
      const carte = el("article", "s-carte s-" + inst.vue + (p.muet ? " muet" : ""));
      carte.style.setProperty("--c", p.couleur);
      const tete = el("header", "s-tete");
      tete.append(el("span", "s-ic", inst.icone), el("b", "", p.nom), el("small", "", inst.nom));
      const corps = el("div", "s-corps");
      carte.append(tete, corps);
      carte.title = "Jouer de cet instrument : " + inst.nom;
      carte.addEventListener("click", () => surChoix && surChoix(p));
      hote.appendChild(carte);
      let lo = 127, hi = 0;
      p.notes.forEach(n => { lo = Math.min(lo, n.midi); hi = Math.max(hi, n.midi); });
      const vue = creerVue(corps, inst, { mini: true, plage: [lo, hi] });
      cartes.set(p.id, { carte, vue, n: 0 });
    });
  }
  function note(p, n, on) {
    const c = cartes.get(p.id);
    if (!c) return;
    if (on) {
      c.vue.allumer(n.midi, p.couleur, n.vel);
      c.n++;
      c.carte.classList.add("joue");
      c.carte.style.setProperty("--force", Math.min(1, 0.45 + (n.vel || 100) / 200));
    } else {
      c.vue.eteindre(n.midi);
      c.n = Math.max(0, c.n - 1);
      if (!c.n) c.carte.classList.remove("joue");
    }
  }
  function eteindre() { cartes.forEach(c => { c.vue.toutEteindre(); c.n = 0; c.carte.classList.remove("joue"); }); }
  function redimensionner() { cartes.forEach(c => c.vue.redimensionner()); }
  return { construire, note, eteindre, redimensionner };
}
