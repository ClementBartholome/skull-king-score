# Carnet de score Skull King

PWA Vue 3 + TypeScript, sans serveur, installée sur un téléphone pour compter les points pendant une partie.

## Commandes

- `npm run dev` : serveur de développement
- `npm test` : tests unitaires
- `npm run build` : contrôle des types, puis build

## Repères

- `src/domain` contient les règles, en TypeScript pur et testé. Il n'importe jamais Vue.
- Les scores ne sont jamais enregistrés : ils se recalculent à partir des manches.
- La partie vit dans le `localStorage`. Un nouveau champ doit accepter les données déjà présentes sur les téléphones (`parseState` dans `src/stores/storage.ts`).
- Toute saisie dans une partie passe par `act()` dans `src/stores/game.ts`, sinon « Annuler » ne la voit pas. Seul le réglage des bonus, qui vaut pour toute la partie, fait exception (`setBonusOnMiss`).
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
