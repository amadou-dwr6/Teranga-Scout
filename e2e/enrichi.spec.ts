import { expect, test } from '@playwright/test'
import { role } from './outils'

test.beforeEach(async ({ page }) => {
  page.on('console', (m) => { if (m.type() === 'error') throw new Error(m.text()) })
  await page.goto('/')
})

test('le parent est alerté, bloque, puis l’administration suspend', async ({ page }) => {
  await role(page, /Fatou Thiandoum/)
  await page.getByRole('link', { name: 'Demandes' }).last().click()
  await page.getByRole('link', { name: /Victor Sandoval/ }).click()
  await expect(page.getByRole('alert')).toContainText('demande de passeport')
  await page.getByRole('button', { name: /Signaler ou bloquer/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Signaler' })
  await dialog.getByLabel('Motif').selectOption('Demande d’argent')
  await dialog.getByRole('button', { name: 'Envoyer' }).click()
  await expect(page.getByText('Signalement envoyé, compte bloqué.')).toBeVisible()

  await role(page, /Victor Sandoval/)
  await expect(page.getByRole('main').getByRole('link', { name: /Ousmane/ })).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: /Ibrahima/ })).toHaveCount(0)

  await role(page, /Awa Diagne/)
  await page.getByRole('button', { name: 'Suspendre le compte' }).first().click()
  await role(page, /Victor Sandoval/)
  await expect(page.getByRole('main')).toContainText('Ce compte est suspendu')
})

test('vidéo regardée, fiche d’observation, puis comparaison', async ({ page }) => {
  await role(page, /Karim Belval/)
  await page.getByRole('main').getByRole('link', { name: /Ousmane/ }).click()
  await expect(page.getByText(/Regardez l’action en entier/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Lire l’action' }).first().click()
  await page.getByRole('button', { name: 'Remplir la fiche d’observation' }).click({ timeout: 9_000 })
  await page.getByRole('button', { name: 'Placement' }).first().click()
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Ma fiche privée : à suivre')).toBeVisible()
  await page.getByRole('button', { name: /Ajouter aux favoris/ }).click()
  await page.getByRole('link', { name: 'Suivi' }).last().click()
  for (const box of await page.getByRole('checkbox').all()) await box.check()
  await page.getByRole('link', { name: 'Comparer (3)' }).click()
  await expect(page.getByRole('columnheader', { name: 'Ousmane' })).toBeVisible()
})

test('essai publié, candidature du parent, réponse du club', async ({ page }) => {
  await role(page, /Mame Coumba Sylla/)
  await page.getByRole('link', { name: 'Essais' }).last().click()
  await page.getByRole('link', { name: 'Publier un essai' }).click()
  await page.getByLabel('Titre').fill('Stage de printemps')
  await page.getByLabel('Déroulé').fill('Ateliers puis match.')
  await page.getByLabel('Lieu').fill('Terrain principal')
  await page.getByLabel('Date et heure').fill(`${new Date().getFullYear() + 1}-01-20T10:00`)
  await page.getByLabel('Âge minimum').fill('15')
  await page.getByRole('button', { name: 'Publier' }).click()
  await expect(page.getByText(/premiers secours est obligatoire/)).toBeVisible()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Publier' }).click()
  await expect(page.getByRole('heading', { name: 'Stage de printemps' })).toBeVisible()

  await role(page, /Fatou Thiandoum/)
  await page.getByRole('link', { name: 'Essais' }).last().click()
  await page.getByRole('link', { name: /Stage de printemps/ }).click()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Envoyer la candidature' }).click()
  await expect(page.getByText('Candidature déjà envoyée.')).toBeVisible()

  await role(page, /Mame Coumba Sylla/)
  await page.getByRole('link', { name: 'Essais' }).last().click()
  await page.getByRole('link', { name: /Stage de printemps/ }).click()
  await page.getByRole('button', { name: 'Retenir', exact: true }).click()
  await expect(page.getByText('Retenue', { exact: true })).toBeVisible()
  await expect(page.locator('main')).not.toContainText('Thiandoum')
})
