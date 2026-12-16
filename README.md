# Expériences 3D

[Jouer dans le navigateur](https://mathisbarre.github.io/experiences-3D/)

- **Tout Schuss !** – Évite les obstacles à ski et bats ton record de survie.
- **Le Manoir des Brumes** – Trouve trois clés et échappe au Veilleur.
- **Terre sauvage** – Photographie les dinosaures et regagne le camp. Si le T. rex t’avale, dévale la piste dans son ventre.

## Développement

Avec Node.js 24 et npm, lance les commandes suivantes à la racine du projet.

```sh
npm ci
npm run dev
```

## Publication

La commande `npm run build` produit le fichier autonome `dist/Tout-Schuss.html`, jouable hors ligne. À chaque envoi sur la branche `main`, GitHub Actions reconstruit ce fichier et le publie sur GitHub Pages.
