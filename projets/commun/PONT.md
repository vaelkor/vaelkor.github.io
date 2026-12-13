# Le Pont : contrat entre les applis de musique

Fichier : `projets/commun/pont.js` (script classique, expose `window.Pont`). **Ne pas le modifier depuis une appli** : s'il manque quelque chose, le signaler.
Chargement depuis une appli : `<script src="../commun/pont.js"></script>` **avant** le code de l'appli. Si le fichier est absent (ex. Partition Code ouvert comme artifact claude.ai), l'appli doit marcher normalement sans Pont (`if (window.Pont) …`).

## Identifiants

| app | dossier | nom |
|---|---|---|
| `partition` | `projets/partition-code/` | Partition Code |
| `beatforge` | `projets/beatforge/` | BeatForge |
| `sillon` | `projets/sillon/` | Sillon |
| `orchestre` | `projets/orchestre/` | Orchestre (instruments jouables au clavier/souris, enregistrement) |
| `pulsar` | `projets/pulsar/` | Pulsar (jeu de rythme sur les morceaux) |
| `studio` | `projets/studio/` | Studio (la page qui réunit tout) |

## Colis (IndexedDB partagée + BroadcastChannel)

```
{ id, type: "audio" | "notes" | "code", de, vers ("*" ou une app), titre, cree, bpm?, tonalite?, mesure?, duree?, donnees }
audio : { sampleRate, canaux: [Float32Array, ...] }            // 1 ou 2 canaux
notes : { pistes: [{ id, nom, instrument?, batterie? }],
          notes: [{ t, d, midi, vel?, piste? }] }              // t, d en temps (noires) depuis le début ; vel 1..127 ; batterie = notes GM (36 kick, 38 caisse, 42 charley fermé, 46 ouvert, 49 crash, 51 ride, 52 china, 45/47/48/50 toms)
code  : { langage: "py" | "js", texte }
```

API : `Pont.envoyer(colis) → id`, `Pont.prendre(id)`, `Pont.boite(app)`, `Pont.supprimer(id)`, `Pont.ecouter(f)`, `Pont.depuisBuffer(audioBuffer)`, `Pont.versBuffer(ctx, donnees)`, `Pont.wav(donnees) → Blob`, `Pont.urlApp(app, params)`, `Pont.parametres()` (`?pont=<id>`, `?studio=1`, `?demo=<nom>`), `Pont.dansStudio()`, `Pont.toast(texte)`.

## Ce que CHAQUE appli doit faire

1. `Pont.presenter("<app>", () => ({ titre, bpm, joue }))` au démarrage.
2. Un bouton `Pont.monterBouton(conteneurDansLEnTete, { app, envois: [...], recevoir: {...} })` (voir le commentaire dans pont.js). Le bouton gère tout seul : la liste « Envoyer vers », la boîte « Reçus », le badge, l'import automatique avec `?pont=<id>`.
3. Répondre aux commandes de Studio : `Pont.surCommande("<app>", async (action, args) => …)`. Pendant les longues tâches, `Pont.progres("<app>", "texte lisible", 0..1)`. Lever une `Error` avec un message en français si ça échoue.
4. Si `Pont.dansStudio()` (l'appli est dans une iframe de Studio avec `?studio=1`) : pas de tuto / écran d'accueil bloquant, pas de `confirm()`/`alert()`, interface compacte si possible, démarrer directement sur l'écran principal.
5. Ajouter `../commun/pont.js` au cache du service worker (si l'appli en a un) et monter la version du cache.

### Commandes communes

| action | args | réponse |
|---|---|---|
| `etat` | – | `{ pret: true, titre, bpm }` |
| `charger-demo` | `{ nom: "brise-tempete" }` | `{ titre, bpm, mesures }` : charge la partie de l'appli pour le morceau démo |
| `rendre-et-envoyer` | `{ type: "audio" \| "notes" \| "code", vers }` | `{ id }` : rend le morceau courant (OfflineAudioContext, jamais de son sur les haut-parleurs) et l'envoie par colis |
| `jouer` / `stop` | – | `null` |

### Commandes en plus pour Sillon

| action | args | réponse |
|---|---|---|
| `assembler` | `{ ids: [idColis...], titre, bpm, noms?: [...] }` | `{ pistes }` : nouveau projet, une piste par colis audio, tous calés au temps 0, mix propre (niveaux, un peu de réverb/compression sur le bus, limiteur, cible −14 LUFS) |
| `exporter` | `{ vers: "studio" }` | `{ id, lufs, crete }` : rend le master et l'envoie en colis audio |

## Morceau démo : « Brise-Tempête » (original)

Mi mineur, **160 BPM**, 4/4, **44 mesures** (= 66 s). Le temps 0 = début de la mesure 1, pour TOUTES les applis (pas de décompte, pas de blanc au début, rendu exactement 44 mesures + 2 s de queue max).

| mesures | partie | guitares / basse (Partition Code) | batterie (BeatForge) |
|---|---|---|---|
| 1–4 | Intro | m.1–2 : accord Mi5 tenu (mi2-si2-mi3) ; m.3–4 : croches sur mi2, basse entre | m.1–2 : crash au début puis rien ; m.3–4 : montée de toms + caisse claire en doubles croches m.4 |
| 5–12 | Riff A | galop étouffé (croche + 2 doubles) ; mesures impaires : mi2 temps 1–2, sol2 temps 3, la2 temps 4 ; mesures paires : mi2 temps 1–3, la#2 1re moitié du temps 4, la2 2e moitié | double grosse caisse en doubles croches, caisse claire temps 2 et 4, crash toutes les 2 mesures, china sur les temps |
| 13–20 | Refrain | accords en blanches/rondes : Em C G D \| Em C D B (1 mesure chacun), mélodie lead au-dessus | rythme rock : grosse caisse 1 et 3 (+ 2&), caisse claire 2 et 4, charley ouvert/ride en croches, crash à chaque mesure |
| 21–24 | Breakdown | demi-tempo : « chugs » sur mi2 (temps 1, 1&, 2+¾, 3¼, 4) et silence sur le dernier temps de m.24 | demi-tempo : caisse claire sur le 3, grosse caisse avec les chugs, china en noires, break de toms à la fin de m.24 |
| 25–32 | Solo | Am C D B ×2 (1 mesure chacun), solo rapide (doubles croches / triolets) | blast beat léger ou ride en doubles croches, crash toutes les 2 mesures |
| 33–40 | Refrain final | comme 13–20, lead une octave plus haut | comme 13–20 + doubles croches de grosse caisse sur m.39–40 |
| 41–44 | Fin | m.41–42 : riff A ; m.43 : Mi5 frappé et tenu ; m.44 : ça résonne | m.41–42 : comme le riff A ; m.43 : crash + grosse caisse au temps 1 seulement ; m.44 : rien |

Basses (fondamentales) par mesure pour se caler : intro mi ; riff A comme la guitare ; refrain mi do sol ré mi do ré si ; breakdown mi ; solo la do ré si la do ré si.
