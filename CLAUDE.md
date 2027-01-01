# Ludii

PWA Vue 3 + TypeScript, sans serveur, installée sur un téléphone pour compter les points pendant une partie de Skull King ou de Mind Up.

## Commandes

- `npm run dev` : serveur de développement
- `npm test` : tests unitaires
- `npm run build` : contrôle des types, puis build

## Repères

- `src/domain` contient les règles, en TypeScript pur et testé. Il n'importe jamais Vue.
- Chaque nouveau jeu vit dans `src/games/<jeu>`, avec ses règles (`domain`), son état et sa propre clé de `localStorage`. Skull King, le premier, est resté à la racine de `src`. Les joueurs habituels et la dernière tablée viennent de son état.
- Un joueur est reconnu par son prénom (`keyOf`), dans tous les jeux. `src/players.ts` change son prénom ou sa couleur partout, et réunit deux prénoms : un nouveau jeu doit y être ajouté.
- Tous les jeux acceptent un retardataire entre deux manches : il démarre à zéro, et ses manches manquées sont marquées `absent`.
- La couleur du tapis dépend de la route (`meta.theme`), les thèmes sont dans `src/styles.css`.
- Les scores ne sont jamais enregistrés : ils se recalculent à partir des manches.
- La partie vit dans le `localStorage`. Un nouveau champ doit accepter les données déjà présentes sur les téléphones (`parseState` dans `src/stores/storage.ts`).
- La sauvegarde (`src/backup.ts`) reprend l'état de chaque jeu et le relit avec son `parseState`. Un nouveau jeu doit y être ajouté.
- Toute saisie dans une partie passe par `act()` dans l'état du jeu (`src/stores/game.ts`, `src/games/mind-up/store.ts`), sinon « Annuler » ne la voit pas. Font exception le réglage des bonus (`setBonusOnMiss`) et la modification d'un joueur (`editPlayers`), qui valent pour toute la partie.
- Interface, commentaires et messages de commit en français.
- Les livrets de règles et les illustrations officielles du jeu n'ont pas leur place dans ce dépôt.

## Relire une PR

Une fusion sur `main` met aussitôt le site à jour. Avant de fusionner :

1. La CI est verte sur le dernier commit, et la branche n'a pas de conflit.
2. Quelqu'un d'autre que l'auteur du code a relu le diff (pour Claude : un agent séparé). Aucun point bloquant ou important ne reste ouvert.
3. Une règle de score modifiée a un test, et correspond au livret.
4. Un écran modifié a été vu en 390×844 et en 360×640, sans bouton masqué ni défilement horizontal.
5. Une partie en cours et un historique enregistrés par la version en ligne s'ouvrent toujours.

Après la fusion, vérifier que le workflow « Deploy » a réussi et que le site s'ouvre.
