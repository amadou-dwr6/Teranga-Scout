import { createContext, useCallback, useContext, useEffect, useRef, useState, type DependencyList, type ReactNode } from 'react'
import { api } from '../data'
import { RuleError, type MeView } from '../data/api'

/** Lit des données et les relit dès qu'une action les modifie. */
export function useQuery<T>(load: () => Promise<T>, deps: DependencyList): { data: T | undefined; error: string | null } {
  const [state, setState] = useState<{ data: T | undefined; error: string | null }>({ data: undefined, error: null })
  // `load` est recréée à chaque rendu : ses dépendances réelles sont `deps`.
  const run = useCallback(load, deps)
  useEffect(() => {
    let alive = true
    const refresh = () => {
      run().then(
        (data) => { if (alive) setState({ data, error: null }) },
        (e: unknown) => { if (alive) setState({ data: undefined, error: messageOf(e) }) },
      )
    }
    setState({ data: undefined, error: null })
    refresh()
    const stop = api.subscribe(refresh)
    return () => { alive = false; stop() }
  }, [run])
  return state
}

function messageOf(e: unknown): string {
  if (e instanceof RuleError) return e.message
  console.error(e)
  return 'Une erreur est survenue. Rechargez la page.'
}

interface AppState {
  me: MeView | null
  ready: boolean
  /** Exécute une action et affiche son résultat. Renvoie `true` si elle a réussi. */
  act: (action: () => Promise<unknown>, success?: string) => Promise<boolean>
}

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<MeView | null>(null)
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState<{ text: string; bad: boolean } | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const refresh = () => void api.session.me().then((m) => { setMe(m); setReady(true) })
    refresh()
    return api.subscribe(refresh)
  }, [])

  const act = useCallback(async (action: () => Promise<unknown>, success?: string) => {
    const show = (text: string, bad: boolean) => {
      window.clearTimeout(timer.current)
      setToast({ text, bad })
      timer.current = window.setTimeout(() => setToast(null), bad ? 7000 : 4000)
    }
    try {
      await action()
      if (success) show(success, false)
      return true
    } catch (e) {
      show(messageOf(e), true)
      return false
    }
  }, [])

  return (
    <AppContext value={{ me, ready, act }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 px-4 sm:bottom-6">
        {toast && (
          <p className={`mx-auto max-w-md rounded-lg px-4 py-3 text-center font-semibold text-white shadow-lg ${toast.bad ? 'bg-danger' : 'bg-ink'}`}>
            {toast.text}
          </p>
        )}
      </div>
    </AppContext>
  )
}

export function useApp(): AppState {
  const value = useContext(AppContext)
  if (!value) throw new Error('AppProvider manquant')
  return value
}
