/** Seul endroit à modifier pour brancher un vrai serveur : exporter ici une autre implémentation de TerangaApi. */
import type { TerangaApi } from './api'
import { createLocalApi } from './local'
import { safeStorage } from './local/store'

export const api: TerangaApi = createLocalApi({
  storage: safeStorage(() => window.localStorage),
  // La session reste propre à l'onglet : deux onglets peuvent jouer deux rôles.
  session: safeStorage(() => window.sessionStorage),
  watch: (changed) => window.addEventListener('storage', changed),
})
