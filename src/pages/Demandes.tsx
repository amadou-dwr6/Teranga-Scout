import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../data'
import type { ContactView } from '../data/api'
import { formatDate, formatDateTime } from '../ui/format'
import { useApp, useQuery } from '../ui/hooks'
import { ReportButton } from '../ui/ReportButton'
import { AlertNotice, Area, Avatar, Button, Empty, Loading, Notice, Page, StatusTag, Tag, VerifiedTag } from '../ui/kit'

const SIDES = [
  ['recue', 'Reçues'],
  ['envoyee', 'Envoyées'],
  ['copie', 'En copie pour votre club'],
  ['administration', 'Échanges signalés'],
] as const

export function Demandes() {
  const { me } = useApp()
  const { data, error } = useQuery(() => api.contacts.list(), [me?.id])
  if (error) return <Page title="Demandes"><Empty title={error} /></Page>
  if (!data) return <Loading />
  return (
    <Page title="Demandes de contact">
      {data.length === 0 && <Empty title="Aucune demande">Les demandes de contact et leurs réponses s’affichent ici.</Empty>}
      {SIDES.map(([side, title]) => {
        const list = data.filter((c) => c.side === side)
        return list.length > 0 && (
          <section key={side} className="mb-8">
            <h2 className="mb-3">{title}</h2>
            <ul className="grid gap-3">{list.map((c) => <Row key={c.id} contact={c} />)}</ul>
          </section>
        )
      })}
    </Page>
  )
}

function Row({ contact: c }: { contact: ContactView }) {
  const risky = c.messages.some((m) => m.alerts.length > 0)
  return (
    <li>
      <Link to={`/demandes/${c.id}`} className={`flex gap-3 rounded-xl border bg-white p-4 hover:border-blue ${risky ? 'border-danger' : 'border-line'}`}>
        <Avatar name={c.side === 'envoyee' ? c.toLabel : c.from.name} />
        <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <strong>{c.side === 'envoyee' ? c.toLabel : `${c.from.name}, ${c.from.organisation ?? ''}`}</strong>
          <span className="flex gap-2">{risky && <Tag tone="bad">Alerte</Tag>}<StatusTag status={c.status} /></span>
        </span>
        <span className="block text-soft">Au sujet de {c.playerLabel}, {formatDate(c.createdAt)}</span>
        <span className="mt-1 line-clamp-2">{c.messages.at(-1)?.text}</span>
        </span>
      </Link>
    </li>
  )
}

export function Demande() {
  const { id = '' } = useParams()
  const { me, act } = useApp()
  const { data: c, error } = useQuery(() => api.contacts.get(id), [id, me?.id])
  const [text, setText] = useState('')
  if (error) return <Page title="Demande"><Empty title={error}><Link className="text-blue underline" to="/demandes">Voir mes demandes</Link></Empty></Page>
  if (!c) return <Loading />
  const received = c.side === 'recue'

  return (
    <Page title={`Au sujet de ${c.playerLabel}`} action={<StatusTag status={c.status} />}>
      <div className="card max-w-3xl p-4 sm:p-6">
        <dl className="mb-6 grid gap-2 border-b border-line pb-4">
          <div className="flex flex-wrap items-center gap-x-2"><dt className="w-24 text-soft">De</dt><dd className="font-semibold">{c.from.name}, {c.from.organisation}</dd><VerifiedTag verified={c.from.verified} /></div>
          <div className="flex flex-wrap gap-x-2"><dt className="w-24 text-soft">À</dt><dd className="font-semibold">{c.toLabel}</dd></div>
          {c.ccClub && <div className="flex flex-wrap gap-x-2"><dt className="w-24 text-soft">En copie</dt><dd className="font-semibold">{c.ccClub}</dd></div>}
        </dl>

        <ul className="grid gap-4">
          {c.messages.map((m) => (
            <li key={m.id} className={m.mine ? 'ml-8' : 'mr-8'}>
              <div className={`rounded-2xl p-4 ${m.mine ? 'rounded-br-sm bg-blue text-white' : 'rounded-bl-sm bg-canvas'}`}>
                <p className="mb-1 flex flex-wrap justify-between gap-x-3 text-sm"><strong>{m.mine ? 'Vous' : m.author}</strong><time dateTime={m.at}>{formatDateTime(m.at)}</time></p>
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
              </div>
              {m.alerts.length > 0 && <div className="mt-2"><AlertNotice alerts={m.alerts} /></div>}
            </li>
          ))}
        </ul>

        <div className="mt-6 grid gap-4">
          {received && c.status === 'en_attente' && (
            <>
              <Notice title={c.aboutMinor ? 'Votre accord est nécessaire' : 'À vous de décider'}>
                {c.aboutMinor
                  ? 'Si vous acceptez, vous échangez ici avec le recruteur, sous les yeux du club. Votre enfant ne reçoit rien. Vous pourrez arrêter à tout moment.'
                  : 'Si vous acceptez, vous pourrez échanger ici. Vous pourrez arrêter à tout moment.'}
              </Notice>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => void act(() => api.contacts.decide(c.id, true), 'Demande acceptée. L’échange est ouvert.')}>{c.aboutMinor ? 'Donner mon accord' : 'Accepter'}</Button>
                <Button look="plain" onClick={() => void act(() => api.contacts.decide(c.id, false), 'Demande refusée.')}>Refuser</Button>
              </div>
            </>
          )}
          {c.canWrite.allowed ? (
            <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void act(() => api.contacts.write(c.id, text)).then((ok) => { if (ok) setText('') }) }}>
              <Area label="Répondre" required maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
              <div className="flex flex-wrap gap-3">
                <Button type="submit">Envoyer</Button>
                <Button look="plain" onClick={() => void act(() => api.contacts.close(c.id), 'Échange terminé.')}>Mettre fin à l’échange</Button>
              </div>
            </form>
          ) : !(received && c.status === 'en_attente') && c.side !== 'administration' && <p className="text-soft">{c.canWrite.reason}</p>}
          {c.side !== 'administration' && (
            <div className="border-t border-line pt-4">
              <ReportButton type="demande" id={c.id} label={c.side === 'envoyee' ? 'Signaler ou bloquer' : 'Signaler ou bloquer ce recruteur'} blockable />
            </div>
          )}
        </div>
      </div>
    </Page>
  )
}
