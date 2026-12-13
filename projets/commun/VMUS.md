# Le format .vmus (Morceau Vaelkor)

Un morceau entier dans **un seul fichier texte**, écrit en code. Pas de MP3 : ce sont les applis qui le jouent.

| appli | ce qu'elle fait d'un .vmus |
|---|---|
| **Studio** | 📂 « Ouvrir un .vmus » (ou glisser le fichier sur la page) puis ▶ Créer : la partition va à Partition Code, la batterie à BeatForge, Sillon mixe, et tu peux l'envoyer à Orchestre et à Pulsar. |
| **Partition Code** | Mes morceaux → Ouvrir un fichier : affiche la partition (toutes les parties) et la joue. |
| **BeatForge** | Ouvrir un fichier, ou glisser le fichier : importe la batterie (et le style du kit). |
| **Orchestre** | Glisser le fichier sur la page : charge les instruments de la section `== orchestre` (vue spectacle). |

Lecteur commun : `projets/commun/morceau.js` (`Morceau.lire(texte)`). Exemples : `projets/commun/morceaux/supernova.vmus` (sans Orchestre) et `supernova-orchestre.vmus` (Partition Code ne joue que le piano, Orchestre tout le reste).

## Structure

```
♫ VMUS 1                ← 1re ligne, obligatoire
titre: Mon morceau
bpm: 150                ← 50 à 200 pour BeatForge
tonalite: ré mineur
mesure: 4/4
mesures: 32
kit: metal              ← metal, trap, house, lofi, bit8, viking, phonk, drill, afro, jersey, reggaeton

== partition py         ← (ou js) le code de Partition Code : partie(), note(), accord(), suite()…
partie("Basse", "basse")
note("re2", 4)

== batterie
motif base
  kick     X.......X.......
  caisse   ....X.......X...
  charley  x.x.x.x.x.x.x.x.
mesures 1-32 : base
```

## La batterie

- Une grille = **16 cases par mesure** (des doubles croches). 32 cases = motif de 2 mesures.
- `X` fort · `x` normal · `o` doux · `1`…`9` force au choix · `.` ou `-` rien. Les espaces et `|` sont ignorés.
- Fûts : kick, caisse, rim, clap, charley, charley-ouvert, pedale, crash, ride, china, splash, cloche, tom-aigu, tom, tom-moyen, tom-grave, tom-basse.
- `mesures 1-8 : vide` (silence) · `mesure 24 : fill` · `mesures 17-24 : a a a b` (les motifs tournent dans l'ordre).
- BeatForge garde **8 mesures différentes au maximum** : réutilise les mêmes motifs.

## Orchestre

```
== orchestre
partie Violons violon          ← instruments : piano, epiano, orgue, guitare, basse, violon, flute, trompette, lead, nappe, marimba, harpe
force ff                       ← pp p mp mf f ff fff, ou 1 à 127
transpose 12                   ← en demi-tons
motif contre = do5:4 do5:2 la4:2 mi5:4 re5:2 si4:2
mesures 17-32 : @contre        ← la suite tourne jusqu'à remplir les mesures
mesure 48 : [la4 mi5 la5]:4    ← [ ] accord · _ silence · durée en noires après « : »
```

Dans Studio, une étape en plus : Orchestre reçoit ses instruments, les rend en son et l'envoie à Sillon (3 pistes au mix). Pendant l'écoute, ses instruments s'animent.
