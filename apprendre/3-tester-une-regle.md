# 3. Tester une règle

Un test raconte une petite histoire, puis vérifie la fin. Celle-ci vient de `tests/contact.test.ts` :

```ts
it('un refus est définitif : pas de seconde demande', async () => {
  const { api, as } = setup()                              // application neuve
  await as(DEMO.recruteur)                                 // je suis le recruteur
  const id = await api.contacts.send(DEMO.mineur, HELLO)
  await as(DEMO.tuteur)                                    // je suis le parent
  await api.contacts.decide(id, false)
  await as(DEMO.recruteur)
  await expect(api.contacts.send(DEMO.mineur, HELLO)).rejects.toThrow(/insister/)
})
```

Trois habitudes à prendre :

1. **Tester le refus autant que la réussite.** Pour la sécurité, ce qui doit échouer compte le plus.
2. **Contrôler l'heure.** `setup` fixe la date. Sinon, un test sur l'âge casserait au Nouvel An.
3. **Chercher la fuite.** `expect(JSON.stringify(vue)).not.toContain('Thiandoum')` fouille toute la réponse, pas seulement le champ attendu.

Lancez `npm run test:watch` : les tests repartent à chaque sauvegarde.

## Exercices

1. Dans `src/domain/age.ts`, remplacez `<= 18` par `< 18`. Quels tests échouent, et pourquoi ? Annulez ensuite.
2. Écrivez un test : un agent vérifié ne peut pas candidater à un essai pour un mineur.

<details><summary>Réponse au 2</summary>

```ts
await as(DEMO.agent)
await expect(api.trials.apply('essai-1', DEMO.mineur, true)).rejects.toThrow(/responsable/)
```

</details>
