# Teranga Scout

Application web en français, pensée d'abord pour le téléphone, qui relie les footballeurs du Sénégal aux clubs et recruteurs. La protection des mineurs est imposée par le code et vérifiée par des tests.

> Démo de portfolio. Joueurs, clubs, recruteurs et agents sont inventés. Les vidéos sont remplacées par des animations de terrain calculées par code. Rien ne quitte votre navigateur.

![Accueil](docs/captures/accueil.png)

![Fil d'actualité d'un recruteur](docs/captures/fil.png)

| Recherche | Profil d'un mineur, vu par un recruteur vérifié | Demande à risque, vue par le parent |
|---|---|---|
| ![Recherche](docs/captures/recherche.png) | ![Profil protégé](docs/captures/profil-protege.png) | ![Alerte](docs/captures/alerte-parent.png) |

| Comparaison | Essais | Administration |
|---|---|---|
| ![Comparaison](docs/captures/comparaison.png) | ![Essais](docs/captures/essais.png) | ![Administration](docs/captures/administration.png) |

## Lancer

Il faut [Node.js](https://nodejs.org) 20.19 ou plus récent.

```bash
npm install
npm run dev
```

Ouvrez l'adresse affichée, puis choisissez un rôle avec le bouton en haut à droite.

| Commande | Effet |
|---|---|
| `npm test` | Tests des règles et de la couche de données |
| `npm run e2e` | Parcours complets dans un navigateur (`npx playwright install chromium` la première fois) |
| `npm run build` | Vérifie les types et crée le site dans `dist/` |

## Visite en 3 minutes

1. **Fatou Thiandoum** (parent) : ouvrez *Demandes*. Un recruteur, pourtant vérifié, réclame de l'argent et un passeport. L'alerte s'affiche ; signalez et bloquez.
2. **Karim Belval** (recruteur vérifié) : cherchez *Ibrahima*. Son nom, son école et son club sont masqués. Écrivez au parent.
3. **Fatou** de nouveau : donnez votre accord. L'échange s'ouvre, avec le club en copie.
4. **Julien Marchetti** (non vérifié) : les mineurs n'apparaissent pas dans sa recherche.
5. **Awa Diagne** (administration) : vérifiez Julien ou suspendez un compte.

Avec deux onglets, vous jouez deux rôles en même temps.

## Protection des mineurs

| Règle | Où elle est appliquée |
|---|---|
| Compte créé et géré par un parent ou tuteur | `register`, `createMinor` |
| Demande envoyée au parent, club référent vérifié en copie | `canContact`, `referentClub` |
| Visible des seuls recruteurs et clubs vérifiés | `canViewPlayer` |
| Nom, école, adresse, téléphone et club masqués | `playerView` |
| Vidéo invisible sans accord du parent | `canViewVideo` |
| Alerte et signalement automatique | `detectAlerts`, `autoReport` |
| Accès autorisés et refusés inscrits au journal | `Context.log` |

Choix à connaître :

- Seule l'année de naissance est connue : **l'année de ses 18 ans, un joueur est encore traité comme mineur**.
- Un profil géré par un parent reste protégé après la majorité. Le transfert du compte au jeune adulte n'est pas encore prévu.
- Les agents ne voient aucun mineur, même vérifiés.
- L'expéditeur d'un message suspect n'est pas prévenu de l'alerte.
- La fiche d'observation n'a pas de note chiffrée. La recherche suit l'ordre alphabétique.
- Un agent n'a ni moyenne ni rang sous 5 avis.

## Architecture

```
src/domain   règles pures : âge, visibilité, contact, alertes, avis
src/data     api.ts : le contrat ; local/ : l'implémentation dans le navigateur
src/ui       composants partagés et animation de terrain
src/pages    un fichier par écran
tests, e2e   règles, puis parcours dans un navigateur
```

L'interface ne connaît que `src/data/api.ts`. Aucune méthode n'y reçoit l'identité de l'appelant : c'est l'implémentation qui sait qui est connecté et qui masque les données.

## Limites

**Ne mettez pas de vraies personnes dans cette démo.** Toutes les données sont dans le stockage du navigateur : une personne qui ouvre les outils de développement peut les lire. Les règles deviennent une vraie protection quand un serveur les applique.

Avant un usage réel, il faut aussi une authentification, une vérification d'identité et du lien parental, un hébergement de vidéos modéré, des notifications, et une étude juridique (loi sénégalaise sur les données personnelles, règles FIFA sur les mineurs). La détection d'alertes repose sur des mots-clés : elle aide, elle ne garantit rien.

## Pour aller plus loin

- [Guide de déploiement](docs/DEPLOIEMENT.md)
- [Apprendre avec ce projet](apprendre/README.md), pour débutants
- [Plan de travail](PLAN.md)
