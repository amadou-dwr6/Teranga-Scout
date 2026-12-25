import { useRef, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Bookmark, CalendarDays, ChevronDown, House, Inbox, Search, ShieldCheck, Shirt, Star, Users, X, type LucideIcon } from 'lucide-react'
import { api } from '../data'
import type { Role } from '../domain/types'
import { HOME, ROLE_LABELS } from './format'
import { useApp, useQuery } from './hooks'
import { ReportButton } from './ReportButton'
import { Avatar, Button, ButtonLink, Tag } from './kit'

interface NavItem { to: string; label: string; icon: LucideIcon; wideOnly?: boolean }
const item = (to: string, label: string, icon: LucideIcon): NavItem => ({ to, label, icon })

const REQUESTS = item('/demandes', 'Demandes', Inbox)
const SEARCH = item('/recherche', 'Recherche', Search)

const TRIALS = item('/essais', 'Essais', CalendarDays)
const AGENTS = item('/agents', 'Agents', Star)
const FOLLOW = item('/suivi', 'Suivi', Bookmark)

const NAV: Record<Role, NavItem[]> = {
  joueur: [item('/profils', 'Profil', Users), TRIALS, REQUESTS, AGENTS],
  tuteur: [item('/profils', 'Enfants', Users), TRIALS, REQUESTS],
  recruteur: [SEARCH, FOLLOW, TRIALS, REQUESTS],
  club: [SEARCH, FOLLOW, TRIALS, REQUESTS, { ...item('/club', 'Mon club', Shirt), wideOnly: true }],
  agent: [SEARCH, REQUESTS, AGENTS],
  admin: [item('/admin', 'Contrôle', ShieldCheck), SEARCH, TRIALS, AGENTS],
}
const FEED = item('/', 'Accueil', House)
const VISITOR = [FEED, TRIALS, AGENTS]

export function Layout({ children }: { children: ReactNode }) {
  const { me } = useApp()
  const nav = me ? [FEED, ...NAV[me.role]] : VISITOR
  const sheet = useRef<HTMLDialogElement>(null)

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3" onClick={(e) => { e.preventDefault(); document.getElementById('contenu')?.focus() }}>
        Aller au contenu
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="wrap flex min-h-16 items-center justify-between gap-3">
          <Link to="/" className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight text-blue">
            <img src="./favicon.svg" alt="" className="size-9" /> Teranga Scout
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <nav aria-label="Navigation principale" className="hidden md:flex">
              {nav.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `flex h-16 min-w-20 flex-col items-center justify-center gap-0.5 border-b-2 px-2 text-xs ${isActive ? 'border-ink text-ink' : 'border-transparent text-soft hover:text-ink'}`}>
                  <n.icon size={22} aria-hidden />
                  {n.label}
                </NavLink>
              ))}
            </nav>
            <button type="button" onClick={() => sheet.current?.showModal()} className={`flex min-h-11 min-w-0 items-center gap-2 rounded-full px-2 text-sm font-semibold ${me ? 'hover:bg-canvas' : 'bg-blue !px-5 text-white hover:bg-blue-deep'}`}>
              {me && <Avatar name={me.name} className="size-9 text-sm" />}
              <span className="truncate">{!me ? 'Choisir un rôle' : me.role === 'tuteur' ? 'Parent' : me.role === 'admin' ? 'Admin' : ROLE_LABELS[me.role]}</span>
              <ChevronDown size={16} className="shrink-0" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
        {me?.suspended && <p role="alert" className="bg-danger px-4 py-3 text-center font-semibold text-white">Ce compte est suspendu par l’administration. Il ne peut plus consulter de profil ni envoyer de message.</p>}
        {children}
      </main>

      <footer className="pb-20 md:pb-0">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-6 text-sm text-soft">
          <p className="max-w-xl">Démo de portfolio. Joueurs, clubs, recruteurs et agents sont fictifs ; tout reste dans votre navigateur.</p>
          <div className="flex flex-wrap items-center gap-x-5">
            <Link to="/protection" className="flex min-h-11 items-center font-semibold hover:text-blue">Protection des mineurs</Link>
            <ReportButton type="application" id="general" label="Signaler un problème" />
          </div>
        </div>
      </footer>

      {nav.length > 0 && (
        <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
          {nav.filter((n) => !n.wideOnly).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 text-xs font-medium ${isActive ? 'text-ink shadow-[inset_0_2px_0_var(--color-ink)]' : 'text-soft'}`}>
              <n.icon size={22} aria-hidden />
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}

      <dialog ref={sheet} aria-label="Changer de rôle" className="m-auto mb-0 max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl p-5 text-ink sm:mb-auto sm:rounded-2xl" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2>Changer de rôle</h2>
          <button type="button" aria-label="Fermer" className="flex size-11 items-center justify-center" onClick={() => sheet.current?.close()}><X /></button>
        </div>
        {me && (
          <div className="mb-4 rounded-lg bg-blue-pale p-3">
            <p className="font-bold">{me.name}</p>
            <p className="text-soft">{ROLE_LABELS[me.role]}{me.organisation && `, ${me.organisation}`}</p>
            <Link to="/compte" onClick={() => sheet.current?.close()} className="inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4">Mon compte</Link>
            {me.role === 'club' && <Link to="/club" onClick={() => sheet.current?.close()} className="ml-5 inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4 md:hidden">Mon club</Link>}
          </div>
        )}
        <RolePicker onDone={() => sheet.current?.close()} />
      </dialog>
    </div>
  )
}

const ORDER: Role[] = ['tuteur', 'joueur', 'recruteur', 'club', 'agent', 'admin']

/** Sélecteur de la démo : il remplace une vraie connexion. */
export function RolePicker({ onDone }: { onDone?: () => void }) {
  const { me, act } = useApp()
  const { data: accounts = [] } = useQuery(() => api.session.demoAccounts(), [])
  const navigate = useNavigate()

  const choose = async (id: string, role: Role) => {
    if (await act(() => api.session.switchTo(id))) { onDone?.(); navigate(HOME[role]) }
  }
  return (
    <div>
      {ORDER.map((role) => {
        const list = accounts.filter((a) => a.role === role)
        // Les nombreux joueurs fictifs restent accessibles sans remplir l'écran.
        const shown = role === 'joueur' ? list.filter((a, i) => i === 0 || !a.id.startsWith('compte-joueur-')) : list
        return (
          <section key={role} className="border-t border-line py-3 first:border-0">
            <h3 className="mb-1">{ROLE_LABELS[role]}</h3>
            <ul>
              {shown.map((a) => (
                <li key={a.id}>
                  <button type="button" aria-current={a.id === me?.id || undefined} onClick={() => void choose(a.id, a.role)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-2 text-left hover:bg-blue-pale aria-[current]:bg-blue-pale">
                    <Avatar name={a.name} className="size-9 text-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold">{a.name}</span>
                      {a.organisation && <span className="text-soft"> · {a.organisation}</span>}
                    </span>
                    {a.suspended ? <Tag tone="bad">Suspendu</Tag> : (role === 'recruteur' || role === 'club' || role === 'agent') && <Tag tone={a.verified ? 'ok' : 'bad'}>{a.verified ? 'Vérifié' : 'Non vérifié'}</Tag>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        <ButtonLink to="/inscription" look="plain" onClick={onDone}>Créer un compte</ButtonLink>
        {me && <Button look="plain" onClick={() => void act(() => api.session.switchTo(null)).then(() => { onDone?.(); navigate('/') })}>Se déconnecter</Button>}
        <Button look="quiet" onClick={() => {
          if (window.confirm('Remettre les données fictives de départ ? Vos changements seront effacés.'))
            void act(() => api.session.reset(), 'Démo remise à zéro.').then(() => { onDone?.(); navigate('/') })
        }}>Remettre la démo à zéro</Button>
      </div>
    </div>
  )
}
