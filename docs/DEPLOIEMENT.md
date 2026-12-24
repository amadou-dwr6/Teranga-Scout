# Guide de déploiement

Le site est statique : `npm run build` crée un dossier `dist/` à publier tel quel. Aucune variable d'environnement, aucun serveur.

Les adresses contiennent un `#` (`/#/recherche`). Aucune règle de redirection n'est donc nécessaire, même dans un sous-dossier.

## Avant de publier

```bash
npm ci
npm test
npm run build
npm run preview   # vérifiez le résultat sur http://localhost:4173
```

## GitHub Pages

Le fichier `.github/workflows/pages.yml` est prêt. Il ne se lance qu'à la main.

1. Fusionnez le code dans la branche principale.
2. *Settings*, *Pages*, *Source* : choisissez **GitHub Actions**.
3. *Actions*, *Mise en ligne*, **Run workflow**.

Le site est public. Sur un dépôt privé, GitHub Pages demande une offre payante.

## Netlify, Vercel ou Cloudflare Pages

Importez le dépôt, puis indiquez :

| Réglage | Valeur |
|---|---|
| Commande de construction | `npm run build` |
| Dossier publié | `dist` |
| Version de Node | 22 |

## Après la mise en ligne

- Ouvrez le site sur un téléphone et faites la visite du README.
- Chaque visiteur a ses propres données. « Remettre la démo à zéro » se trouve en bas du sélecteur de rôle.

## Brancher un vrai serveur

1. Créez `src/data/http/` avec une fonction qui renvoie un `TerangaApi`, chaque méthode appelant le serveur.
2. Exportez-la dans `src/data/index.ts` à la place de `createLocalApi`. Les écrans ne changent pas.
3. **Appliquez les règles sur le serveur.** `src/domain` ne dépend pas du navigateur et peut y être réutilisé. Ne renvoyez jamais un profil brut en comptant sur l'écran pour le masquer.
4. Prenez l'identité dans la session, jamais dans la requête.
5. Supprimez `switchTo`, `demoAccounts` et `reset`, réservés à la démo.
6. Rejouez `tests/visibilite.test.ts` et `tests/contact.test.ts` contre le serveur.
