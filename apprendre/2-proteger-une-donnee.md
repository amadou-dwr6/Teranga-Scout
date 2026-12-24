# 2. Protéger une donnée

## L'erreur classique

```tsx
{!joueur.mineur && <p>{joueur.nom}</p>}
```

Le nom n'est pas affiché, mais il **est arrivé** dans le navigateur. Il suffit d'ouvrir les outils de développement pour le lire.

## Ce que fait ce projet

La donnée brute (`Player`) ne sort jamais de la couche de données. Elle passe par `playerView`, dans `src/data/local/context.ts`, qui fabrique une copie sans les secrets :

```ts
bio: mask ? null : player.bio || null,
```

L'écran reçoit un `PlayerView`. Pour un recruteur, le nom de famille n'y est pas. On ne peut pas afficher par erreur ce que l'on n'a pas.

## Les fuites discrètes

Une donnée s'échappe souvent par un autre chemin :

- le **nom du parent** est aussi celui de l'enfant : le recruteur lit « Parent ou tuteur de Ibrahima » ;
- le **nom du club** dit où trouver l'enfant : il est masqué, même dans le parcours ;
- un message « profil protégé » **confirme** que l'enfant existe : la réponse est la même pour un profil inconnu.

## Honnêteté

Ici, le stockage est dans le navigateur, donc lisible. L'architecture est la bonne, mais la vraie protection commence quand ce code tourne sur un serveur.

## Exercice

Ajoutez la taille du joueur. Quels fichiers changer ? Doit-elle être visible pour un mineur ?

<details><summary>Piste</summary>

`types.ts` (donnée brute), `api.ts` (vue et saisie), `context.ts` (`playerView`), `players.ts` (`fields`), `seed.ts`, puis les pages. TypeScript signale les oublis. Pour un mineur, demandez-vous si l'information est utile : si elle ne l'est pas, ne la montrez pas.

</details>
