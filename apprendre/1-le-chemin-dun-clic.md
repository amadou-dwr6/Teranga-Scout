# 1. Le chemin d'un clic

Un recruteur clique sur « Envoyer la demande ». Que se passe-t-il ?

```
Écran                 src/pages/FicheJoueur.tsx    api.contacts.send(id, texte)
  ↓
Contrat               src/data/api.ts              « send » existe et renvoie un identifiant
  ↓
Couche de données     src/data/local/contacts.ts   qui est connecté ? a-t-il le droit ?
  ↓
Règle                 src/domain/rules.ts          canContact répond oui, ou non avec une raison
  ↓
Stockage              src/data/local/store.ts      enregistre, puis prévient les écrans
```

**L'écran ne décide rien.** Il demande et affiche la réponse. Si la règle dit non, une `RuleError` remonte et `act` (dans `src/ui/hooks.tsx`) affiche son message.

**L'écran se met à jour seul.** `useQuery` relit les données chaque fois que le stockage annonce un changement.

**Pourquoi un contrat ?** L'écran ignore que les données sont dans le navigateur. Demain, un serveur pourra les fournir sans toucher aux pages.

## Exercice

Ouvrez `src/data/local/contacts.ts` et trouvez la ligne qui empêche un recruteur d'accepter sa propre demande.

<details><summary>Réponse</summary>

Dans `decide` : `if (me.id !== contact.toId) throw new RuleError(...)`. Seul le destinataire répond.

</details>
