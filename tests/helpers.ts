import { createLocalApi } from '../src/data/local'
import { DEMO } from '../src/data/local/seed'
import { memoryStorage } from '../src/data/local/store'

export { DEMO }
export const NOW = new Date('2026-06-15T10:00:00Z')

/** Une application neuve, avec une horloge contrôlée et une fonction pour changer de compte. */
export function setup() {
  let now = NOW
  const storage = memoryStorage()
  const api = createLocalApi({ storage, session: memoryStorage(), now: () => now })
  return {
    api,
    storage,
    as: (id: string | null) => api.session.switchTo(id),
    setNow: (d: Date) => { now = d },
  }
}
