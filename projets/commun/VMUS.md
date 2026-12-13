# Le format .vmus (Morceau Vaelkor)

Un morceau entier dans **un seul fichier texte**, écrit en code. Pas de MP3 : ce sont les applis qui le jouent.

| appli | ce qu'elle fait d'un .vmus |
|---|---|
| **Studio** | 📂 « Ouvrir un .vmus » (ou glisser le fichier sur la page) puis ▶ Créer : la partition va à Partition Code, la batterie à BeatForge, Sillon mixe, et tu peux l'envoyer à Orchestre et à Pulsar. |
| **Partition Code** | Mes morceaux → Ouvrir un fichier : affiche la partition (toutes les parties) et la joue. |
| **BeatForge** | Ouvrir un fichier, ou glisser le fichier : importe la batterie (et le style du kit). |

Lecteur commun : `projets/commun/morceau.js` (`Morceau.lire(texte)`). Exemple complet : `projets/commun/morceaux/supernova.vmus`.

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
