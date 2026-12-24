import { useRef, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Bookmark, CalendarDays, ChevronDown, Inbox, Search, ShieldCheck, Shirt, Star, Users, X, type LucideIcon } from 'lucide-react'
import { api } from '../data'
import type { Role } from '../domain/types'
import { HOME, ROLE_LABELS } from './format'
import { useApp, useQuery } from './hooks'
import { ReportButton } from './ReportButton'
import { Button, ButtonLink, Tag } from './kit'

interface NavItem { to: string; label: string; icon: LucideIcon }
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
  club: [SEARCH, FOLLOW, TRIALS, REQUESTS, item('/club', 'Mon club', Shirt)],
  agent: [SEARCH, REQUESTS, AGENTS],
  admin: [item('/admin', 'Contrôle', ShieldCheck), SEARCH, TRIALS, AGENTS],
}
const VISITOR = [TRIALS, AGENTS]

export function Layout({ children }: { children: ReactNode }) {
  const { me } = useApp()
  const nav = me ? NAV[me.role] : VISITOR
  const sheet = useRef<HTMLDialogElement>(null)

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-sun focus:p-3" onClick={(e) => { e.preventDefault(); document.getElementById('contenu')?.focus() }}>
        Aller au contenu
      </a>
      <header className="sticky top-0 z-30 bg-blue text-white">
        <div className="wrap flex min-h-16 items-center justify-between gap-3">
          <Link to="/" className="font-display text-[1.75rem] font-extrabold leading-none">Teranga Scout</Link>
          <nav aria-label="Navigation principale" className="hidden gap-1 md:flex">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `rounded-md px-3 py-2 font-semibold ${isActive ? 'bg-white text-blue-deep' : 'hover:bg-blue-deep'}`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <button type="button" onClick={() => sheet.current?.showModal()} className="flex min-h-11 min-w-0 items-center gap-1.5 rounded-md bg-sun px-3 font-bold text-ink">
            <span className="truncate">{me ? ROLE_LABELS[me.role] : 'Choisir un rôle'}</span>
            <ChevronDown size={18} className="shrink-0" aria-hidden />
          </button>
        </div>
      </header>

      <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
        {me?.suspended && <p role="alert" className="bg-danger px-4 py-3 text-center font-semibold text-white">Ce compte est suspendu par l’administration. Il ne peut plus consulter de profil ni envoyer de message.</p>}
        {children}
      </main>

      <footer className="bg-sand-pale pb-24 md:pb-0">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-6 text-[15px]">
          <p className="max-w-xl">Démo de portfolio. Joueurs, clubs, recruteurs et agents sont fictifs ; tout reste dans votre navigateur.</p>
          <div className="flex flex-wrap items-center gap-x-5">
            <Link to="/protection" className="flex min-h-11 items-center font-semibold text-blue underline underline-offset-4">Protection des mineurs</Link>
            <ReportButton type="application" id="general" label="Signaler un problème" />
          </div>
        </div>
      </footer>

      {nav.length > 0 && (
        <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 text-[14px] font-semibold ${isActive ? 'text-blue shadow-[inset_0_3px_0_var(--color-blue)]' : 'text-soft'}`}>
              <n.icon size={22} aria-hidden />
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}

      <dialog ref={sheet} aria-label="Changer de rôle" className="m-auto mb-0 max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-xl p-5 text-ink sm:mb-auto sm:rounded-xl" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2>Changer de rôle</h2>
          <button type="button" aria-label="Fermer" className="flex size-11 items-center justify-center" onClick={() => sheet.current?.close()}><X /></button>
        </div>
        {me && (
          <div className="mb-4 rounded-md bg-blue-pale p-3">
            <p className="font-bold">{me.name}</p>
            <p className="text-soft">{ROLE_LABELS[me.role]}{me.organisation && `, ${me.organisation}`}</p>
            <Link to="/compte" onClick={() => sheet.current?.close()} className="inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4">Mon compte</Link>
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
          <section key={role} className="border-t border-line py-3">
            <h3 className="mb-1">{ROLE_LABELS[role]}</h3>
            <ul>
              {shown.map((a) => (
                <li key={a.id}>
                  <button type="button" aria-current={a.id === me?.id || undefined} onClick={() => void choose(a.id, a.role)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-md px-2 text-left hover:bg-blue-pale aria-[current]:bg-sun">
                    <span className="min-w-0">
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
