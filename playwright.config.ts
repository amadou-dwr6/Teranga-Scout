import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// Navigateur déjà présent dans certains environnements ; sinon celui de « npx playwright install chromium ».
const local = '/opt/pw-browsers/chromium'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 20_000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'fr-FR',
    actionTimeout: 4_000,
    launchOptions: existsSync(local) ? { executablePath: local } : {},
  },
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
})
