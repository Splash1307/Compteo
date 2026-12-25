# Compteo

Suivi de budget personnel, à installer sur l'écran d'accueil de l'iPhone. Une fois par mois, on note le solde de chaque compte ; avec les récurrents et les ponctuels, l'app en déduit les dépenses du quotidien.

Les données restent sur l'appareil (IndexedDB). Rien n'est envoyé sur un serveur. Pense à exporter une sauvegarde depuis les réglages.

## Mise en ligne

1. Dans **Settings → Pages**, choisir **GitHub Actions** comme source.
2. Chaque modification de `main` lance les tests puis publie le site.

Avec un compte GitHub gratuit, Pages demande un dépôt public.

## Développement

```sh
npm install
npm run dev     # serveur local
npm test        # tests des calculs
npm run build   # version de production dans dist/
```

Règle de calcul : un point contient les soldes **après** les opérations du jour. Une opération datée du jour du point appartient donc à la période qui se termine.

Les logos viennent de [Simple Icons](https://simpleicons.org) et appartiennent à leurs marques respectives.
