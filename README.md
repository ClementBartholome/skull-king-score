# Carnet de score Skull King

Carnet de score pour les parties de Skull King, pensé pour le téléphone : on compte les points d'une partie en un minimum de gestes.

![Saisie des bonus, classement avec heure de fin estimée et feuille de score](docs/ecrans.png)

## Fonctionnalités

- Un geste par pari, les plis sont préremplis à la valeur du pari, avec un contrôle du total des plis.
- Tous les bonus de la boîte et de l'extension, avec le pouvoir d'Harry le Géant modifiable en cours de manche.
- Mise de Rascal, alliances de Butin, plis détruits par un léviathan.
- Une aide de jeu : valeur des bonus, qui remporte le pli, pouvoirs des pirates.
- L'écran reste allumé pendant la partie.
- Scores Skull King et Rascal.
- Réglage des bonus quand le pari est raté.
- Choix de la première et de la dernière manche.
- Annulation, feuille de score et correction de n'importe quelle manche, historique et statistiques.
- Qui distribue et qui commence, heure de fin estimée, partie raccourcie en un geste quand le temps manque.
- Partage du résultat.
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

- `src/domain` : règles et calcul des scores. C'est du TypeScript pur, testé, sans Vue.
- `src/stores` : état de la partie et sauvegarde locale.
- `src/views` et `src/components` : écrans et composants Vue.
- `src/assets/art` : illustrations.

## Données

Toutes les données restent dans le navigateur, dans le `localStorage`. Il n'y a pas de serveur, et aucun suivi.

## Contribuer

Les issues et les pull requests sont bienvenues.

## Licence

Ce projet est distribué sous licence MIT, qui couvre le code et les illustrations originales. Voir le fichier [LICENSE](LICENSE).

Projet de fans non officiel, sans lien avec Grandpa Beck's Games ni Blackrock Games. Skull King est une marque de Grandpa Beck's Games. Les règles et illustrations du jeu ne sont pas incluses.

La police Zilla Slab, dans `src/assets/fonts` (version réduite aux caractères utiles, chiffres alignés par défaut), et la police Figtree, installée par npm, sont distribuées sous licence SIL Open Font License 1.1.
