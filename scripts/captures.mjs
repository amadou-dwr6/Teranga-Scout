// Refait les captures du README. Lancer d'abord « npm run build && npm run preview ».
import { existsSync } from 'node:fs'
import { chromium } from '@playwright/test'

const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch(existsSync(local) ? { executablePath: local } : {})

const shot = async (name, account, route, { width = 390, height = 844, prepare } = {}) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, locale: 'fr-FR', reducedMotion: 'reduce' })
  await page.addInitScript((id) => id && sessionStorage.setItem('teranga-scout:session', id), account)
  await page.goto(`http://localhost:4173/#${route}`)
  await page.locator('h1').waitFor()
  await prepare?.(page)
  await page.waitForTimeout(400)
  await page.screenshot({ path: `docs/captures/${name}.png` })
  await page.close()
}
const openRequest = (page) => page.getByRole('link', { name: /Victor Sandoval/ }).click()

await Promise.all([
  shot('accueil', null, '/', { width: 1280, height: 720 }),
  shot('fil', 'recruteur-1', '/', { width: 1280, height: 860 }),
  shot('recherche', 'recruteur-1', '/recherche'),
  shot('profil-protege', 'recruteur-1', '/joueurs/joueur-m1'),
  shot('alerte-parent', 'tuteur-1', '/demandes', { prepare: openRequest }),
  shot('comparaison', 'recruteur-1', '/comparer/joueur-a1,joueur-m1,joueur-a4'),
  shot('essais', 'tuteur-2', '/essais'),
  shot('administration', 'admin-1', '/admin'),
])
await browser.close()
