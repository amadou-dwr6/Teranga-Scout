import type { Database } from '../../domain/types'

/** Sous-ensemble de l'API Storage du navigateur, facile à remplacer dans les tests. */
export interface KeyValue {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export function memoryStorage(): KeyValue {
  const map = new Map<string, string>()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  }
}

/** Le stockage du navigateur peut être bloqué (navigation privée, réglages) : on bascule en mémoire. */
export function safeStorage(pick: () => KeyValue): KeyValue {
  try {
    const s = pick()
    s.setItem('teranga:test', '1')
    s.removeItem('teranga:test')
    return s
  } catch {
    return memoryStorage()
  }
}

const DB_KEY = 'teranga-scout:donnees:v1'

export class Store {
  private listeners = new Set<() => void>()

  constructor(
    private storage: KeyValue,
    private seed: () => Database,
  ) {}

  /** Relit toujours le stockage : deux onglets ouverts voient les mêmes données. */
  read(): Database {
    const raw = this.storage.getItem(DB_KEY)
    if (raw) {
      try {
        const db = JSON.parse(raw) as Database
        // Toutes les tables doivent être là : une ancienne version de la démo est remplacée.
        if (Object.keys(this.seed()).every((table) => Array.isArray(db[table as keyof Database]))) return db
      } catch {
        // Données illisibles : on repart des données fictives.
      }
    }
    const fresh = this.seed()
    this.storage.setItem(DB_KEY, JSON.stringify(fresh))
    return fresh
  }

  /** Tout ou rien : si `change` lève une erreur, rien n'est enregistré. */
  update<T>(change: (db: Database) => T, silent = false): T {
    const db = this.read()
    const result = change(db)
    this.storage.setItem(DB_KEY, JSON.stringify(db))
    if (!silent) this.notify()
    return result
  }

  reset(): void {
    this.storage.removeItem(DB_KEY)
    this.notify()
  }

  notify(): void {
    this.listeners.forEach((l) => l())
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }
}
