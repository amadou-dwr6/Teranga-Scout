import { expect, test, type Page } from '@playwright/test'

/** Change de compte avec le sélecteur de la démo. */
export async function role(page: Page, name: RegExp) {
  await page.getByRole('banner').getByRole('button').click()
  await page.getByRole('dialog', { name: 'Changer de rôle' }).getByRole('button', { name }).click()
}

test.beforeEach(async ({ page }) => {
  // Toute erreur de console fait échouer le test.
  page.on('console', (m) => { if (m.type() === 'error') throw new Error(m.text()) })
  await page.goto('/')
})

test('profil, recherche, demande de contact, accord du parent', async ({ page }) => {
  await role(page, /Fatou Thiandoum/)
  await page.getByRole('link', { name: 'Ajouter un enfant' }).click()
  await page.getByLabel('Année de naissance').fill(String(new Date().getFullYear() - 15))
  await page.getByLabel('Prénom').fill('Khadim')
  await page.getByLabel('Nom', { exact: true }).fill('Secretnom')
  await page.getByLabel('Poste').selectOption('Latéral')
  await page.getByLabel('Club référent').selectOption({ label: 'Académie Baobab' })
  await page.getByLabel('École').fill('Collège Discret')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Créer le profil' }).click()
  await expect(page.getByRole('heading', { name: 'Khadim Secretnom' })).toBeVisible()

  await role(page, /Karim Belval/)
  await page.getByRole('button', { name: /Filtres/ }).click()
  await page.getByLabel('Poste').selectOption('Latéral')
  await page.getByLabel('Âge max.').fill('16')
  await page.getByRole('main').getByRole('link', { name: /Khadim/ }).click()
  await expect(page.getByRole('heading', { name: 'Khadim', exact: true })).toBeVisible()
  await expect(page.locator('body')).not.toContainText('Secretnom')
  await expect(page.locator('body')).not.toContainText('Collège Discret')
  await page.getByLabel('Votre message').fill('Bonjour, notre centre organise une journée de découverte avec le club.')
  await page.getByRole('button', { name: 'Envoyer la demande' }).click()
  await expect(page.getByText('Parent ou tuteur de Khadim')).toBeVisible()
  await expect(page.getByLabel('Répondre')).toHaveCount(0)

  await role(page, /Fatou Thiandoum/)
  await page.getByRole('link', { name: 'Demandes' }).last().click()
  await page.getByRole('link', { name: /journée de découverte/ }).click()
  await expect(page.getByRole('main').getByText('Académie Baobab')).toBeVisible()
  await page.getByRole('button', { name: 'Donner mon accord' }).click()
  await page.getByLabel('Répondre').fill('Avec plaisir, en présence du club.')
  await page.getByRole('button', { name: 'Envoyer', exact: true }).click()

  await role(page, /Karim Belval/)
  await page.getByRole('link', { name: 'Demandes' }).last().click()
  await page.getByRole('link', { name: /en présence du club/ }).click()
  await expect(page.getByLabel('Répondre')).toBeVisible()
  await expect(page.locator('body')).not.toContainText('Secretnom')
})

test('un recruteur non vérifié ne voit aucun mineur', async ({ page }) => {
  await role(page, /Julien Marchetti/)
  await expect(page.getByText(/réservés aux recruteurs et clubs vérifiés/)).toBeVisible()
  await expect(page.getByRole('main').getByText('Ibrahima')).toHaveCount(0)
  await page.goto('/#/joueurs/joueur-m1')
  await expect(page.getByRole('heading', { name: 'Profil non accessible' })).toBeVisible()
})

test('un mineur ne peut pas s’inscrire seul', async ({ page }) => {
  await page.goto('/#/inscription')
  await page.getByLabel('Prénom').fill('Petit')
  await page.getByLabel('Nom', { exact: true }).fill('Joueur')
  await page.getByLabel('Année de naissance').fill(String(new Date().getFullYear() - 16))
  await page.getByRole('button', { name: 'Créer le compte' }).click()
  await expect(page.getByText(/créé et géré par un parent/)).toBeVisible()
})
