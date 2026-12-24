import type { TerangaApi } from '../api'
import { contactsModule } from './contacts'
import { Context } from './context'
import { playersModule } from './players'
import { createSeed } from './seed'
import { sessionModule } from './session'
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
    subscribe: (l) => store.subscribe(l),
  }
}
