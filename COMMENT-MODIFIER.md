# ✏️ Comment modifier mon site

Mon site : **https://vaelkor.github.io/**

**Tout se modifie dans UN SEUL fichier : `mes-infos.js`.**
Pas besoin de toucher à `index.html` (c'est le design, il s'adapte tout seul).

---

## 1. Où modifier ?

### Option A : directement sur GitHub (marche aussi depuis le téléphone)
1. Va sur **https://github.com/vaelkor/vaelkor.github.io** et connecte-toi.
2. Clique sur le fichier **`mes-infos.js`**.
3. Clique sur le **crayon ✏️** (en haut à droite du fichier).
4. Fais ta modification.
5. Clique sur le bouton vert **« Commit changes… »**, puis encore **« Commit changes »**.
6. Attends **1 à 2 minutes** : le site se met à jour tout seul. (Si tu ne vois pas le changement, recharge la page avec Ctrl + F5.)

### Option B : demander à Claude
Dis juste « ajoute tel projet sur mon site » ou « change ma phrase de présentation », et il le fait.

---

## 2. Changer ma présentation

En haut de `mes-infos.js`, il y a ça :

```js
const MOI = {
  pseudo: "vaelkor",
  phrase: "Je crée des jeux vidéo, des sites web et des objets en 3D.",
  apropos: "Passionné de jeux vidéo, ...",
  competences: ["Godot", "Jeux 3D", "Sites web", ...],
};
```

- `phrase` : la phrase sous ton pseudo.
- `apropos` : le texte de la partie « Qui je suis ».
- `competences` : les petites bulles. Pour en ajouter une : `"Blender",` entre les crochets.

Tu changes **seulement ce qui est entre les guillemets**.

---

## 3. Ajouter un projet

Copie ce bloc et colle-le dans la liste `PROJETS` (entre `const PROJETS = [` et `];`), à l'endroit où tu veux qu'il apparaisse :

```js
  {
    titre: "Nom de mon projet",
    type: "Jeu",
    statut: "En cours",
    date: "2027",
    resume: "Une phrase courte pour la carte.",
    description: "Le texte complet qu'on voit quand on clique sur le projet.",
    images: ["images/mon-image.jpg"],
    emoji: "🎮",
    outils: ["Godot", "Blender"],
    liens: [
      { texte: "Jouer", url: "https://..." },
    ],
  },
```

À savoir :
- **`type`** : ce que tu veux (`"Jeu"`, `"Site"`, `"3D"`, `"Graphisme"`, `"Vidéo"`…). Un nouveau type crée tout seul un nouveau bouton de filtre.
- **`statut`** : `"En cours"` (jaune), `"Terminé"` (vert) ou `"En ligne"` (bleu qui clignote).
- **Un projet pas encore commencé ?** Mets `statut: "Prévu",` : il va tout seul dans la partie **« Mes prochains projets »** (pas besoin d'image, juste un `emoji` et un `resume`). Quand tu le commences, change en `"En cours"` et il passe dans « Tous mes projets ».
- **Pas d'image ?** Mets `images: [],` et c'est l'`emoji` qui s'affiche en grand.
- **Plusieurs images ?** `images: ["images/a.jpg", "images/b.jpg"],` : on peut les faire défiler quand on clique sur le projet.
- **Pas de lien ?** Mets `liens: [],`.
- **Projet phare** (en grand tout en haut) : ajoute la ligne `vedette: true,` dans le projet (et enlève-la de l'ancien).

---

## 4. Ajouter une image

1. Sur GitHub, ouvre le dossier **`images`**.
2. Clique sur **« Add file » → « Upload files »** et glisse ton image (`.jpg` ou `.png`).
3. Clique sur **« Commit changes »**.
4. Dans `mes-infos.js`, écris son nom dans le projet : `images: ["images/nom-de-ton-image.jpg"],`

⚠️ Le nom doit être **exactement** le même (majuscules comprises). Évite les espaces et les accents dans le nom des images : `mon-jeu-1.jpg` ✅, `Mon Jeu été.JPG` ❌.

---

## 5. Modifier un projet

Trouve le projet dans `mes-infos.js` et change le texte entre les guillemets. Par exemple, quand Tenon est fini :

```js
    statut: "Terminé",
```

## 6. Changer l'ordre

Les projets s'affichent **dans l'ordre du fichier**. Pour monter un projet, coupe tout son bloc `{ ... },` et colle-le plus haut.

## 7. Enlever un projet

Supprime tout son bloc, de son `{` jusqu'à son `},` (virgule comprise).

---

## 🚨 Le site est devenu tout vide ou affiche une erreur rouge ?

C'est presque toujours une de ces fautes dans la ligne que tu viens de modifier :

| Erreur | ❌ Faux | ✅ Juste |
|---|---|---|
| Virgule oubliée en fin de ligne | `date: "2027"` | `date: "2027",` |
| Guillemet oublié | `titre: "Mon jeu,` | `titre: "Mon jeu",` |
| Guillemet dans le texte | `"Il a dit "salut""` | `"Il a dit \"salut\""` |
| Accolade ou crochet effacé | `liens: [,` | `liens: [],` |

Pour revenir en arrière sur GitHub : ouvre `mes-infos.js` → **« History »** → choisis la version d'avant.

---

## 🔒 Attention : le site est PUBLIC

N'importe qui peut le voir. **Ne mets jamais** ton vrai nom, ton adresse, ton numéro, le nom de ton collège ou des photos de toi ou de tes potes.
