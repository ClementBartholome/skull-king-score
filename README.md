# Ludii

Carnet de score pour les parties de Skull King et de Mind Up, pensé pour le téléphone : on compte les points d'une partie en un minimum de gestes.

![Étagère de jeux, saisie des bonus et classement](docs/ecrans.png)

## Fonctionnalités

Les jeux sont rangés sur une étagère. Ils partagent les joueurs et le carnet de bord. Un écran « Joueurs » change un prénom ou une couleur, et réunit deux prénoms d'une même personne.

### Skull King

- Un geste par pari, les plis sont préremplis à la valeur du pari, avec un contrôle du total des plis.
- Tous les bonus de la boîte et de l'extension, avec le pouvoir d'Harry le Géant modifiable en cours de manche.
- Mise de Rascal, alliances de Butin, plis détruits par un léviathan.
- Une aide de jeu : valeur des bonus, qui remporte le pli, pouvoirs des pirates.
- Scores Skull King et Rascal.
- Réglage des bonus quand le pari est raté.
- Choix de la première et de la dernière manche.
- Annulation, feuille de score et correction de n'importe quelle manche, historique et statistiques.
- Qui distribue, heure de fin estimée, arrivée d'un retardataire entre deux manches.

### Mind Up

- Un geste par carte : les couleurs se rangent seules dans les colonnes, le score se calcule au fur et à mesure.
- Saisie directe du total pour un joueur qui a déjà compté.
- Les 14 cartes Objectif, avec de zéro à cinq objectifs par manche.
- Tirage au sort de l'ordre des cartes Score.
- Arrivée d'un retardataire entre deux manches.
- Annulation et correction de n'importe quelle manche, historique et statistiques.

### Pour tous les jeux

- L'écran reste allumé pendant la partie.
- À tout moment, mettre la partie en pause, la terminer ou la supprimer.
- Partage du résultat.
- Sauvegarde de toutes les parties dans un fichier, et restauration sur le même téléphone ou un autre.
- Fonctionne hors ligne.

## Installation sur le téléphone

L'application s'installe depuis le navigateur, sans passer par un magasin d'applications.

- **Android (Chrome)** : ouvrez le site, touchez le menu, puis « Installer l'application ».
- **iPhone (Safari)** : ouvrez le site, touchez Partager, puis « Sur l'écran d'accueil ».

## Développement

Prérequis : Node 22 ou plus récent.

```powershell
npm install
npm run dev
```

Autres commandes :

```powershell
npm test
npm run build
```

## Organisation du code

- `src/domain` : règles et calcul des scores de Skull King. C'est du TypeScript pur, testé, sans Vue.
- `src/stores` : état de la partie et sauvegarde locale.
- `src/views` et `src/components` : écrans et composants Vue.
- `src/games/mind-up` : Mind Up, avec ses propres règles, état, sauvegarde et écrans.
- `src/assets/art` : illustrations.

## Données

Toutes les données restent dans le navigateur, dans le `localStorage`. Le carnet de bord permet de les sauvegarder dans un fichier JSON et de les restaurer : les parties du fichier s'ajoutent à celles du téléphone, sans rien effacer. Il n'y a pas de serveur, et aucun suivi.

## Contribuer

Les issues et les pull requests sont bienvenues.

## Licence

Ce projet est distribué sous licence MIT, qui couvre le code et les illustrations originales. Voir le fichier [LICENSE](LICENSE).

Projet de fans non officiel, sans lien avec les auteurs ni les éditeurs de Skull King et de Mind Up, dont les noms appartiennent à leurs propriétaires. Les règles et illustrations des jeux ne sont pas incluses.

La police Zilla Slab, dans `src/assets/fonts` (version réduite aux caractères utiles, chiffres alignés par défaut), et la police Figtree, installée par npm, sont distribuées sous licence SIL Open Font License 1.1.
