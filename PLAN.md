# PLAN : Teranga Scout

Démo de portfolio, 2 heures. Objectif : montrer une mise en relation joueurs / clubs où la protection des mineurs est imposée par le code, pas par l'écran.

## Principes
1. **Les règles sont des fonctions pures** (`src/domain`), testées seules.
2. **La couche de données joue le rôle du serveur** (`src/data`) : elle sait qui est connecté, applique les règles et ne renvoie que des vues déjà masquées. L'interface ne reçoit jamais le nom complet, l'école ou le téléphone d'un mineur.
3. **L'interface dépend d'un contrat** (`src/data/api.ts`). Brancher un vrai serveur = écrire une autre implémentation.

## Décisions prises sans attendre
| Question | Choix |
|---|---|
| Seule l'année de naissance est connue | Au moindre doute, mineur : majeur seulement à partir de l'année des 19 ans |
| Le jeune devient majeur | Le profil reste protégé tant qu'un tuteur le gère |
| Quel club est « en copie » ? | Le club référent du jeune, vérifié, obligatoire à la création du profil |
| Qui voit les mineurs ? | Recruteurs et clubs vérifiés. Ni agents, ni joueurs, ni visiteurs, ni autres parents |
| Nom du club d'un mineur | Masqué (il révèle où trouver l'enfant), communiqué après accord du parent |
| Message suspect | Remis avec une alerte, signalement automatique ; l'expéditeur n'est pas prévenu |
| Avis sur les agents | Pas de moyenne ni de rang sous 5 avis |

## Étapes
- [x] 1. Socle, règles, tests, données fictives
- [x] 2. **Parcours prioritaire** : profil joueur → recherche → demande de contact → accord du parent. Commit.
- [x] 3. Observations, favoris, comparaison
- [x] 4. Essais et candidatures ; statistiques confirmées par un club
- [x] 5. Avis sur les agents
- [x] 6. Signalement, blocage, journal des accès, administration
- [x] 7. Tests de bout en bout, vérification mobile, corrections
- [x] 8. README avec captures, `/apprendre`, guide de déploiement

## Hors périmètre
Vraie authentification, vraies vidéos, vérification d'identité, notifications : ils demandent un serveur.
