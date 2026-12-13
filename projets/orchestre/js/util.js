// Orchestre — petits outils partagés (DOM, notes, tonalités)
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function el(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}
const NS = "http://www.w3.org/2000/svg";
export function svg(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const attendre = ms => new Promise(r => setTimeout(r, ms));
export const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ------------------------------------------------------------ noms des notes (Do4 = 60, notation scientifique)
const NOMS_D = ["Do", "Do♯", "Ré", "Ré♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
const NOMS_B = ["Do", "Ré♭", "Ré", "Mi♭", "Mi", "Fa", "Sol♭", "Sol", "La♭", "La", "Si♭", "Si"];
export const estNoire = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
export function nomNote(m, bemols) {
  const n = ((m % 12) + 12) % 12;
  return (bemols ? NOMS_B : NOMS_D)[n] + (Math.floor(m / 12) - 1);
}
export const nomClasse = (pc, bemols) => (bemols ? NOMS_B : NOMS_D)[((pc % 12) + 12) % 12];

// ------------------------------------------------------------ tonalités
export const GAMMES = { majeur: [0, 2, 4, 5, 7, 9, 11], mineur: [0, 2, 3, 5, 7, 8, 10] };
// nombre d'altérations à la clé de la tonalité majeure de tonique pc (+ dièses, − bémols)
const QUINTES = { 0: 0, 7: 1, 2: 2, 9: 3, 4: 4, 11: 5, 6: 6, 1: -5, 8: -4, 3: -3, 10: -2, 5: -1 };
export function armure(ton) {
  const maj = ton.mode === "mineur" ? (ton.tonique + 3) % 12 : ton.tonique;
  return QUINTES[maj];
}
export function gammeDe(ton) {
  return new Set(GAMMES[ton.mode].map(i => (ton.tonique + i) % 12));
}
export const nomTon = ton => nomClasse(ton.tonique, armure(ton) < 0) + " " + ton.mode;
// « ré mineur », « Mi majeur », « F# minor », « Em »… → { tonique, mode }
export function lireTon(txt) {
  if (!txt || typeof txt !== "string") return null;
  const s = txt.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const FR = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 }, EN = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  let m = s.match(/^(do|re|mi|fa|sol|la|si)\s*(#|♯|diese|b|♭|bemol)?\s*(.*)$/), pc = null, reste = "";
  if (m) { pc = FR[m[1]]; reste = m[3]; if (m[2]) pc += /#|♯|diese/.test(m[2]) ? 1 : -1; }
  else {
    m = s.match(/^([a-g])\s*(#|♯|b|♭)?\s*(.*)$/);
    if (!m) return null;
    pc = EN[m[1]]; reste = m[3]; if (m[2]) pc += /#|♯/.test(m[2]) ? 1 : -1;
  }
  const mode = /min|^m(?!aj)/.test(reste) ? "mineur" : "majeur";
  return { tonique: ((pc % 12) + 12) % 12, mode };
}

// ------------------------------------------------------------ clavier du PC (positions physiques, étiquettes AZERTY)
export const BLANCHES = ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon"];
export const DEMI_BLANCHES = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
export const NOIRES = { KeyW: 1, KeyE: 3, KeyT: 6, KeyY: 8, KeyU: 10, KeyO: 13, KeyP: 15 };
export const RANGEE_HAUTE = ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP"];
const AZERTY = { KeyA: "Q", KeyS: "S", KeyD: "D", KeyF: "F", KeyG: "G", KeyH: "H", KeyJ: "J", KeyK: "K", KeyL: "L", Semicolon: "M",
  KeyQ: "A", KeyW: "Z", KeyE: "E", KeyR: "R", KeyT: "T", KeyY: "Y", KeyU: "U", KeyI: "I", KeyO: "O", KeyP: "P", KeyZ: "W", KeyX: "X" };
let carte = Object.assign({}, AZERTY);
export const etiquette = code => carte[code] || "";
// si le navigateur connaît la disposition réelle du clavier, on affiche les vraies lettres
export async function lireDisposition() {
  try {
    if (!navigator.keyboard || !navigator.keyboard.getLayoutMap) return false;
    const m = await navigator.keyboard.getLayoutMap();
    const n = {};
    for (const k in AZERTY) { const v = m.get(k); n[k] = v ? v.toUpperCase() : AZERTY[k]; }
    carte = n;
    return true;
  } catch (e) { return false; }
}
