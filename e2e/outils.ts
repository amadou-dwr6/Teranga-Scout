import type { Page } from '@playwright/test'

/** Change de compte avec le sélecteur de la démo. */
export async function role(page: Page, name: RegExp) {
  await page.getByRole('banner').getByRole('button').click()
  await page.getByRole('dialog', { name: 'Changer de rôle' }).getByRole('button', { name }).click()
}
