import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../data'
import type { MeView, ReportView } from '../data/api'
import { formatDateTime, ROLE_LABELS } from '../ui/format'
import { useApp, useQuery } from '../ui/hooks'
import { Button, Check, Empty, Page, Tag, VerifiedTag } from '../ui/kit'

const TABS = ['Signalements', 'Vérifications', 'Comptes', 'Journal'] as const

export function Admin() {
  const { me } = useApp()
  const [tab, setTab] = useState<(typeof TABS)[number]>('Signalements')
  const admin = me?.role === 'admin'
  const { data: reports = [] } = useQuery(async () => (admin ? api.admin.reports() : []), [admin])
  const { data: accounts = [] } = useQuery(async () => (admin ? api.admin.accounts() : []), [admin])
  if (!admin) return <Page title="Administration"><Empty title="Réservé à l’administration" /></Page>

  const open = reports.filter((r) => r.status === 'nouveau')
  const pending = accounts.filter((a) => a.verification === 'en_attente' && !a.suspended)
  const count = { Signalements: open.length, Vérifications: pending.length, Comptes: 0, Journal: 0 }

  return (
    <Page title="Administration">
      <div className="mb-6 grid grid-cols-2 gap-2 sm:flex">
        {TABS.map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`min-h-11 rounded-full border px-2 font-semibold sm:px-5 ${tab === t ? 'border-blue bg-blue text-white' : 'border-line bg-white hover:bg-blue-pale'}`}>
            {t}{count[t] > 0 && ` (${count[t]})`}
          </button>
        ))}
      </div>
      {tab === 'Signalements' && (
        <>
          {open.length === 0 && <Empty title="Aucun signalement en attente" />}
          <ul className="grid gap-4">{open.map((r) => <ReportItem key={r.id} report={r} />)}</ul>
          {reports.length > open.length && (
            <>
              <h2 className="mb-2 mt-8">Déjà traités</h2>
              <ul>{reports.filter((r) => r.status !== 'nouveau').map((r) => <li key={r.id} className="flex flex-wrap justify-between gap-2 border-t border-line py-2"><span className="min-w-0">{r.reason}, {r.targetLabel}</span><Tag>{r.outcome}</Tag></li>)}</ul>
            </>
          )}
        </>
      )}
      {tab === 'Vérifications' && (pending.length === 0 ? <Empty title="Aucune demande en attente" /> : <ul className="grid gap-4">{pending.map((a) => <Verification key={a.id} account={a} />)}</ul>)}
      {tab === 'Comptes' && <Accounts accounts={accounts} />}
      {tab === 'Journal' && <Logs />}
    </Page>
  )
}

function ReportItem({ report: r }: { report: ReportView }) {
  const { act } = useApp()
  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2>{r.reason}</h2>{r.automatic && <Tag tone="bad">Automatique</Tag>}</div>
      <p className="text-soft">{r.targetLabel}, signalé par {r.reporter}, {formatDateTime(r.at)}</p>
      {r.details && <p className="mt-2 whitespace-pre-wrap break-words">{r.details}</p>}
      {r.account && <p className="mt-2 flex flex-wrap items-center gap-2"><strong>Compte concerné :</strong> {r.account.name}{r.account.organisation && `, ${r.account.organisation}`} {r.account.suspended && <Tag tone="bad">Suspendu</Tag>}</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        {r.targetType === 'demande' && <Link className="inline-flex min-h-11 items-center font-bold text-blue underline" to={`/demandes/${r.targetId}`}>Lire l’échange</Link>}
        {r.account && !r.account.suspended && r.account.role !== 'admin' && <Button look="danger" onClick={() => void act(() => api.admin.resolve(r.id, 'suspendre'), 'Compte suspendu.')}>Suspendre le compte</Button>}
        {r.removable && <Button look="plain" onClick={() => void act(() => api.admin.resolve(r.id, 'retirer'), 'Contenu retiré.')}>Retirer le contenu</Button>}
        <Button look="plain" onClick={() => void act(() => api.admin.resolve(r.id, 'classer'), 'Signalement classé.')}>Classer sans suite</Button>
      </div>
    </li>
  )
}

function Verification({ account: a }: { account: MeView }) {
  const { act } = useApp()
  const [c, setC] = useState({ identity: false, licence: false, organisation: false })
  return (
    <li className="card p-4">
      <h2>{a.name}</h2>
      <p className="text-soft">{ROLE_LABELS[a.role]}, {a.organisation}, {a.region}. Licence {a.licence}.</p>
      <div className="my-2">
        <Check checked={c.identity} onChange={(e) => setC({ ...c, identity: e.target.checked })}>Identité contrôlée</Check>
        <Check checked={c.licence} onChange={(e) => setC({ ...c, licence: e.target.checked })}>Licence confirmée par la fédération</Check>
        <Check checked={c.organisation} onChange={(e) => setC({ ...c, organisation: e.target.checked })}>Structure jointe et existante</Check>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button disabled={!c.identity || !c.licence || !c.organisation} onClick={() => void act(() => api.admin.verify(a.id, c), 'Badge accordé.')}>Accorder le badge</Button>
        <Button look="plain" onClick={() => void act(() => api.admin.refuseVerification(a.id), 'Badge refusé.')}>Refuser</Button>
      </div>
    </li>
  )
}

function Accounts({ accounts }: { accounts: MeView[] }) {
  const { act } = useApp()
  return (
    <ul className="card px-4">
      {accounts.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-0">
          <span className="min-w-0 flex-1 basis-56"><strong>{a.name}</strong> <span className="block text-soft">{ROLE_LABELS[a.role]}{a.organisation && `, ${a.organisation}`}</span></span>
          {a.suspended ? <Tag tone="bad">Suspendu</Tag> : a.organisation && <VerifiedTag verified={a.verified} />}
          {a.verified && <Button look="plain" onClick={() => void act(() => api.admin.refuseVerification(a.id), 'Badge retiré.')}>Retirer le badge</Button>}
          <Button look={a.suspended ? 'plain' : 'danger'} onClick={() => void act(() => api.admin.setSuspended(a.id, !a.suspended), a.suspended ? 'Compte réactivé.' : 'Compte suspendu.')}>{a.suspended ? 'Réactiver' : 'Suspendre'}</Button>
        </li>
      ))}
    </ul>
  )
}

function Logs() {
  const { data: logs = [] } = useQuery(() => api.admin.accessLogs(), [])
  const { data: history = [] } = useQuery(() => api.admin.history(), [])
  return (
    <div className="grid gap-3">
      <section className="card p-4 sm:p-6">
        <h2 className="mb-2">Accès aux profils</h2>
        <ul>{logs.map((l) => (
          <li key={l.id} className="flex flex-wrap items-baseline gap-x-4 border-t border-line py-2.5 first:border-0">
            <time className="w-36 text-soft" dateTime={l.at}>{formatDateTime(l.at)}</time>
            <span className="min-w-0 flex-1 basis-52"><strong>{l.viewer}</strong> <span className="text-soft">{l.viewerDetail}, profil de {l.playerLabel}</span></span>
            <Tag tone={l.action === 'accès refusé' ? 'bad' : 'neutral'}>{l.action}</Tag>
          </li>
        ))}</ul>
      </section>
      <section className="card p-4 sm:p-6">
        <h2 className="mb-2">Décisions de l’administration</h2>
        {history.length === 0 ? <p className="text-soft">Aucune décision enregistrée.</p> : <ul>{history.map((h) => <li key={h.id} className="border-t border-line py-2.5 first:border-0"><span className="text-soft">{formatDateTime(h.at)}, {h.admin} :</span> {h.text}</li>)}</ul>}
      </section>
    </div>
  )
}
