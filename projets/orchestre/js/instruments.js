// Orchestre — la liste des instruments : nom, couleur, interface, tessiture
// vue : piano | manche | violon | batterie | pads | lames | harpe
export const INSTRUMENTS = [
  { id: "piano", nom: "Piano", icone: "🎹", couleur: "#38bdf8", vue: "piano", peau: "piano", octave: 4, min: 21, max: 108 },
  { id: "epiano", nom: "Piano électrique", court: "Piano élec.", icone: "🎛️", couleur: "#f472b6", vue: "piano", peau: "epiano", octave: 4, min: 28, max: 103 },
  { id: "orgue", nom: "Orgue", icone: "⛪", couleur: "#f59e0b", vue: "piano", peau: "orgue", octave: 4, min: 36, max: 96 },
  { id: "guitare", nom: "Guitare saturée", court: "Guitare", icone: "🎸", couleur: "#ef4444", vue: "manche", cordes: [40, 45, 50, 55, 59, 64], cases: 15, octave: 3, min: 40, max: 79 },
  { id: "basse", nom: "Basse", icone: "🎸", couleur: "#a3e635", vue: "manche", cordes: [28, 33, 38, 43], cases: 15, octave: 2, min: 28, max: 58 },
  { id: "violon", nom: "Violon", icone: "🎻", couleur: "#fb923c", vue: "violon", cordes: [55, 62, 69, 76], cases: 14, octave: 4, min: 55, max: 90 },
  { id: "flute", nom: "Flûte", icone: "🪈", couleur: "#5eead4", vue: "piano", peau: "flute", octave: 5, min: 60, max: 96 },
  { id: "trompette", nom: "Trompette", icone: "🎺", couleur: "#facc15", vue: "piano", peau: "trompette", octave: 4, min: 52, max: 84 },
  { id: "lead", nom: "Synthé lead", court: "Lead", icone: "⚡", couleur: "#a78bfa", vue: "piano", peau: "lead", octave: 4, min: 36, max: 96 },
  { id: "nappe", nom: "Nappe", icone: "🌌", couleur: "#818cf8", vue: "pads", octave: 4, min: 36, max: 88 },
  { id: "batterie", nom: "Batterie", icone: "🥁", couleur: "#e879f9", vue: "batterie", octave: 4, min: 35, max: 59 },
  { id: "marimba", nom: "Marimba", icone: "🪵", couleur: "#fdba74", vue: "lames", octave: 4, min: 45, max: 96 },
  { id: "harpe", nom: "Harpe", icone: "🪕", couleur: "#86efac", vue: "harpe", octave: 4, min: 36, max: 91 },
];
export const INSTR = Object.fromEntries(INSTRUMENTS.map(i => [i.id, i]));
export const nomCourt = i => i.court || i.nom;

// la batterie : un élément = une note GM + une touche du clavier (positions physiques ; étiquettes AZERTY)
export const KIT = [
  { midi: 36, nom: "Grosse caisse", code: "KeyA" },
  { midi: 38, nom: "Caisse claire", code: "KeyS" },
  { midi: 42, nom: "Charley fermé", code: "KeyD" },
  { midi: 46, nom: "Charley ouvert", code: "KeyF" },
  { midi: 48, nom: "Tom aigu", code: "KeyG" },
  { midi: 45, nom: "Tom médium", code: "KeyH" },
  { midi: 41, nom: "Tom basse", code: "KeyJ" },
  { midi: 49, nom: "Crash", code: "KeyK" },
  { midi: 51, nom: "Ride", code: "KeyL" },
  { midi: 52, nom: "China", code: "Semicolon" },
  { midi: 39, nom: "Clap", code: "KeyW" },
  { midi: 37, nom: "Cercle", code: "KeyE" },
];
// notes GM voisines → élément affiché
export const KIT_ALIAS = { 35: 36, 40: 38, 44: 42, 43: 41, 47: 45, 50: 48, 57: 49, 55: 49, 59: 51, 53: 51 };

// devine l'instrument d'une piste reçue (Partition Code, BeatForge…)
export function deviner(piste, notes) {
  const t = ((piste && (piste.instrument || "")) + " " + (piste && piste.nom || "")).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (piste && piste.batterie) return "batterie";
  const R = [
    [/batt|drum|perc|kit|808/, "batterie"], [/basse|bass/, "basse"], [/elec|rhodes|wurli|epiano|e-piano/, "epiano"],
    [/orgue|organ/, "orgue"], [/guit|disto|satur|riff/, "guitare"], [/violon|viol|cord|string|alto|cello/, "violon"],
    [/flut|flute|fifre|piccolo/, "flute"], [/tromp|trumpet|cuivre|brass|cor\b|trombone/, "trompette"],
    [/pad|nappe|choeur|choir/, "nappe"], [/lead|synth|chip/, "lead"], [/marimba|xylo|vibra|glock/, "marimba"],
    [/harpe|harp/, "harpe"], [/piano/, "piano"],
  ];
  for (const [re, id] of R) if (re.test(t)) return id;
  if (notes && notes.length) {
    const moy = notes.reduce((s, n) => s + n.midi, 0) / notes.length;
    if (moy < 46) return "basse";
  }
  return "piano";
}
