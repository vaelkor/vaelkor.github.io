// Studio — « Le Calme et la Foudre » : tout calme au début, puis bien bien metal (ré mineur, 150 BPM, 42 mesures)
// Partition Code reçoit la partition en Python, BeatForge la batterie en notes GM.
export const TITRE = "Le Calme et la Foudre", BPM = 150, MESURES = 42;

export const CODE = `# Le Calme et la Foudre : tout calme au début, puis bien bien metal
# Ré mineur, 150 BPM, 42 mesures
# Calme 1-8 · Montée 9-12 · Riff 13-20 · Refrain 21-28 · Breakdown 29-32 · Refrain final 33-40 · Fin 41-42
titre("Le Calme et la Foudre")
tempo(150)
tonalite("re mineur")

CALME = ["Dm", "Bb", "F", "C", "Dm", "Bb", "F", "C"]
MONTEE = ["Gm", "Bb", "C", "A"]
ARPEGE = {"Dm": ["re3", "la3", "re4", "fa4"], "Bb": ["sib2", "fa3", "sib3", "re4"], "F": ["fa2", "do3", "fa3", "la3"],
          "C": ["do3", "sol3", "do4", "mi4"], "Gm": ["sol2", "re3", "sol3", "sib3"], "A": ["la2", "mi3", "la3", "do#4"]}
PUISSANCE = {"Dm": ["re2", "la2", "re3"], "Bb": ["sib2", "fa3", "sib3"], "F": ["fa2", "do3", "fa3"], "C": ["do3", "sol3", "do4"],
             "A": ["la2", "mi3", "la3"]}
REFRAIN = ["Dm", "Bb", "F", "C", "Dm", "Bb", "C", "A"]
BASSE = {"Dm": "re1", "Bb": "sib1", "F": "fa1", "C": "do2", "A": "la1", "Gm": "sol1"}

# La mélodie : la flûte la joue tout doucement au début, la guitare lead la hurle au refrain
MELODIE = ["la4:1.5 sib4:0.5 la4:1 fa4:1", "re4:2 fa4:1 sol4:1", "la4:1.5 do5:0.5 la4:1 sol4:1", "mi4:3 _:1",
           "la4:1.5 sib4:0.5 la4:1 re5:1", "do5:1.5 sib4:0.5 la4:1 sol4:1", "fa4:1 sol4:1 la4:1.5 mi4:0.5", "la4:3 _:1"]
def melodie():
    for mesure in MELODIE:
        suite(mesure)

def galop(n):                    # croche + 2 doubles croches
    accord(n, 0.5)
    accord(n, 0.25)
    accord(n, 0.25)

def croches(n, combien):
    for i in range(combien):
        accord(n, 0.5)

def riff(re, fa, sol, sol_diese, fois):
    for i in range(fois):
        galop(re); galop(re); galop(fa); galop(sol)
        galop(re); galop(re); galop(re)
        jeu("accent")
        accord(sol_diese, 0.5)
        accord(sol, 0.5)
        jeu("normal")

def breakdown(n, derniere):      # coups sur 1, 1&, 2¾, 3¼ et 4
    accord(n, 0.25); silence(0.25); accord(n, 0.25); silence(1)
    accord(n, 0.25); silence(0.25); accord(n, 0.25); silence(0.5)
    if derniere:
        silence(1)
    else:
        jeu("accent")
        accord(n, 1)
        jeu("normal")

# ---------- Piano (le calme) ----------
partie("Piano", "piano")
nuance("p")
for nom in CALME:
    for n in ARPEGE[nom]:
        note(n, 1)
for i, nom in enumerate(MONTEE):        # ça accélère et ça monte
    nuance(["mp", "mf", "f", "ff"][i])
    for n in ARPEGE[nom] + ARPEGE[nom][::-1]:
        note(n, 0.5)

# ---------- Nappe ----------
partie("Nappe", "synthe pad")
nuance("pp")
for nom in CALME + MONTEE:
    accord(ARPEGE[nom][1:], 4)

# ---------- Flûte ----------
partie("Flûte", "flute")
nuance("p")
silence(16)
melodie()

# ---------- Guitare ----------
partie("Guitare", "guitare saturee")
silence(48)
nuance("ff")
riff(["re2", "la2"], ["fa2", "do3"], ["sol2", "re3"], ["sol#2", "re#3"], 4)
def refrain_guitare():
    for nom in REFRAIN:
        jeu("accent")
        accord(PUISSANCE[nom], 4)
        jeu("normal")
refrain_guitare()
for i in range(4):
    breakdown(["re2", "la2"], i == 3)
refrain_guitare()
jeu("accent")
accord(["re2", "la2", "re3", "fa3"], 8)

# ---------- Basse ----------
partie("Basse", "basse")
silence(32)
nuance("mf")
for nom in MONTEE:
    croches([BASSE[nom]], 8)
nuance("ff")
riff(["re1"], ["fa1"], ["sol1"], ["sol#1"], 4)
def basse_refrain():
    for nom in REFRAIN:
        croches([BASSE[nom]], 8)
basse_refrain()
for i in range(4):
    breakdown(["re1"], i == 3)
basse_refrain()
jeu("accent")
note("re1", 8)

# ---------- Lead (la mélodie du début, en furie) ----------
partie("Lead", "guitare lead")
silence(80)
nuance("f")
transposer(12)
melodie()
silence(16)
transposer(24)
melodie()
transposer(0)
note("re6", 8)
`;

export function batterie() {
  const notes = [];
  const N = (mes, b, midi, vel, d) => notes.push({ t: (mes - 1) * 4 + b, d: d || 0.25, midi, vel: vel || 100, piste: "batterie" });
  for (let mes = 9; mes <= 10; mes++) { N(mes, 0, 45, 70); N(mes, 2, 45, 70); for (let b = 0; b < 4; b++) N(mes, b, 51, 55); }
  for (let mes = 11; mes <= 12; mes++) {                    // mesures 11-12 : même roulement (BeatForge a 8 motifs max)
    [45, 47, 48, 50].forEach((m, i) => N(mes, i * 0.5, m, 80 + i * 8));
    for (let i = 8; i < 16; i++) N(mes, i * 0.25, 38, 70 + i * 3);
  }
  const riffBatterie = mes => { for (let i = 0; i < 16; i++) N(mes, i * 0.25, 36, 112); N(mes, 1, 38, 122); N(mes, 3, 38, 122);
    for (let b = 0; b < 4; b++) N(mes, b, 52, 95); N(mes, 0, 49, 118); };
  for (let mes = 13; mes <= 20; mes++) riffBatterie(mes);
  const refrainBatterie = mes => { [0, 1.5, 2].forEach(b => N(mes, b, 36, 115)); N(mes, 1, 38, 120); N(mes, 3, 38, 120);
    for (let i = 0; i < 8; i++) N(mes, i * 0.5, 51, 90); N(mes, 0, 49, 115); };
  for (let mes = 21; mes <= 28; mes++) refrainBatterie(mes);
  for (let mes = 29; mes <= 32; mes++) {
    const coups = mes < 32 ? [0, 0.5, 1.75, 2.25, 3] : [0, 0.5, 1.75, 2.25];
    coups.forEach(b => N(mes, b, 36, 118)); N(mes, 2, 38, 124);
    for (let b = 0; b < 4; b++) if (mes < 32 || b < 3) N(mes, b, 52, 100);
    if (mes === 32) [50, 48, 47, 45].forEach((m, i) => N(mes, 3 + i * 0.25, m, 110));
  }
  for (let mes = 33; mes <= 40; mes++) refrainBatterie(mes);
  N(41, 0, 49, 127); N(41, 0, 36, 127);
  return { pistes: [{ id: "batterie", nom: "Batterie", batterie: true }], notes };
}
