import type { TerangaApi } from '../api'
import { adminModule } from './admin'
import { agentsModule } from './agents'
import { contactsModule } from './contacts'
import { Context } from './context'
import { playersModule } from './players'
import { safetyModule } from './safety'
import { scoutingModule } from './scouting'
import { createSeed } from './seed'
import { sessionModule } from './session'
import { trialsModule } from './trials'
import { Store, type KeyValue } from './store'

export interface LocalOptions {
  storage: KeyValue
  session: KeyValue
  now?: () => Date
  /** Branche l'écoute des changements faits par un autre onglet. */
  watch?: (changed: () => void) => void
}

export function createLocalApi({ storage, session, now = () => new Date(), watch }: LocalOptions): TerangaApi {
  const store = new Store(storage, () => createSeed(now()))
  watch?.(() => store.notify())
  const ctx = new Context(store, session, now)
  return {
    session: sessionModule(ctx),
    players: playersModule(ctx),
    contacts: contactsModule(ctx),
    scouting: scoutingModule(ctx),
    trials: trialsModule(ctx),
    agents: agentsModule(ctx),
    safety: safetyModule(ctx),
    admin: adminModule(ctx),
    subscribe: (l) => store.subscribe(l),
  }
}
