import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../data'
import type { AgentView, ReviewView } from '../data/api'
import { MIN_REVIEWS } from '../domain/reviews'
import { formatDate, plural } from '../ui/format'
import { useApp, useQuery } from '../ui/hooks'
import { Area, Button, ButtonLink, Empty, Field, Loading, Notice, Page, Section, VerifiedTag } from '../ui/kit'
import { ReportButton } from '../ui/ReportButton'

const CRITERIA = [['clarity', 'Clarté'], ['respect', 'Respect'], ['promises', 'Promesses tenues']] as const
const score = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function Agents() {
  const { me } = useApp()
  const { data } = useQuery(() => api.agents.list(), [me?.id])
  if (!data) return <Loading />
  return (
    <Page title="Avis sur les agents" intro={`Seuls les joueurs réellement mis en relation donnent un avis. Il faut ${MIN_REVIEWS} avis pour afficher une moyenne et entrer dans le classement.`} action={me?.role === 'agent' && <ButtonLink to={`/agents/${me.id}`}>Mes avis</ButtonLink>}>
      <Section title="Classement">
        {data.ranked.length === 0 ? <Empty title="Aucun agent n’a encore assez d’avis" /> : (
          <ol className="grid gap-3">{data.ranked.map((a, i) => <Row key={a.id} agent={a} rank={i + 1} />)}</ol>
        )}
      </Section>
      {data.unranked.length > 0 && (
        <Section title="Pas encore assez d’avis">
          <ul className="grid gap-3">{data.unranked.map((a) => <Row key={a.id} agent={a} />)}</ul>
        </Section>
      )}
    </Page>
  )
}

function Row({ agent: a, rank }: { agent: AgentView; rank?: number }) {
  return (
    <li>
      <Link to={`/agents/${a.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-line p-4 hover:border-blue">
        {rank && <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-sun font-display text-3xl font-extrabold">{rank}</span>}
        <span className="min-w-0 flex-1 basis-40"><strong className="block font-display text-2xl leading-tight">{a.name}</strong><span className="text-soft">{a.organisation}, {a.region}</span></span>
        <VerifiedTag verified={a.verified} />
        <span className="font-semibold">{a.average ? `${score(a.average.overall)} sur 5, ${plural(a.reviewCount, 'avis', 'avis')}` : `${a.reviewCount} avis sur ${MIN_REVIEWS} nécessaires`}</span>
      </Link>
    </li>
  )
}

export function Agent() {
  const { id = '' } = useParams()
  const { me } = useApp()
  const { data, error } = useQuery(() => api.agents.get(id), [id, me?.id])
  if (error) return <Page title="Agent"><Empty title={error}><ButtonLink to="/agents">Voir les agents</ButtonLink></Empty></Page>
  if (!data) return <Loading />
  const { agent, reviews, isMe, canReview } = data
  return (
    <Page title={agent.name} intro={<span className="flex flex-wrap items-center gap-2">{agent.organisation}, {agent.region} <VerifiedTag verified={agent.verified} /></span>}>
      {agent.average ? (
        <dl className="grid gap-4 rounded-md bg-blue-pale p-5 sm:grid-cols-3">
          {CRITERIA.map(([k, label]) => (
            <div key={k}>
              <dt className="flex justify-between font-semibold">{label} <span>{score(agent.average![k])} sur 5</span></dt>
              <dd aria-hidden className="mt-2 h-3 rounded-full bg-white"><span className="block h-full rounded-full bg-blue" style={{ width: `${(agent.average![k] / 5) * 100}%` }} /></dd>
            </div>
          ))}
        </dl>
      ) : <Notice title="Pas encore de moyenne">{agent.reviewCount} avis sur {MIN_REVIEWS} nécessaires. Avec si peu d’avis, une moyenne serait trompeuse.</Notice>}
      <div className="h-7" />
      <Section title="Avis">
        {canReview.allowed ? <ReviewForm agentId={agent.id} /> : me && !isMe && me.role === 'joueur' && <p className="mb-5 text-soft">{canReview.reason}</p>}
        {reviews.length === 0 && <p className="text-soft">Aucun avis.</p>}
        <ul className="grid gap-4">{reviews.map((r) => <Review key={r.id} review={r} canReply={isMe} agentName={agent.name} />)}</ul>
      </Section>
      {!isMe && <ReportButton type="compte" id={agent.id} label="Signaler ou bloquer cet agent" blockable />}
    </Page>
  )
}

function Review({ review: r, canReply, agentName }: { review: ReviewView; canReply: boolean; agentName: string }) {
  const { act } = useApp()
  const [reply, setReply] = useState('')
  return (
    <li className="rounded-md border border-line p-4">
      <p className="flex flex-wrap justify-between gap-2"><strong>{r.author}</strong><span className="text-soft">{formatDate(r.at)}</span></p>
      <p className="text-soft">{CRITERIA.map(([k, label]) => `${label} ${r[k]}/5`).join(', ')}</p>
      {r.comment && <p className="mt-2 break-words">{r.comment}</p>}
      {r.reply && <p className="mt-3 break-words rounded-md bg-sand-pale p-3"><strong>Réponse de {agentName} :</strong> {r.reply}</p>}
      {canReply && !r.reply && (
        <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); void act(() => api.agents.reply(r.id, reply), 'Réponse publiée.') }}>
          <Area label="Votre droit de réponse" required rows={2} maxLength={600} value={reply} onChange={(e) => setReply(e.target.value)} />
          <Button type="submit" className="justify-self-start">Répondre</Button>
        </form>
      )}
      <ReportButton type="avis" id={r.id} label={r.author === 'Vous' ? 'Signaler la réponse' : 'Signaler cet avis'} />
    </li>
  )
}

function ReviewForm({ agentId }: { agentId: string }) {
  const { act } = useApp()
  const [f, setF] = useState({ clarity: 0, respect: 0, promises: 0, comment: '' })
  return (
    <form className="mb-6 grid max-w-2xl gap-4 rounded-md bg-blue-pale p-4" onSubmit={(e) => { e.preventDefault(); void act(() => api.agents.review(agentId, f), 'Avis publié.') }}>
      <h3>Donner mon avis</h3>
      <div className="grid gap-4 sm:grid-cols-3">
        {CRITERIA.map(([k, label]) => (
          <Field key={k} label={label}>
            {(p) => (
              <select {...p} required className="field" value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })}>
                <option value="">Choisir</option>
                {['1, très mauvais', '2, mauvais', '3, moyen', '4, bon', '5, très bon'].map((l, i) => <option key={l} value={i + 1}>{l}</option>)}
              </select>
            )}
          </Field>
        ))}
      </div>
      <Area label="Commentaire (facultatif)" maxLength={600} value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} hint="Votre nom n’est pas affiché, seulement votre région. L’agent pourra répondre." />
      <Button type="submit" className="justify-self-start">Publier</Button>
    </form>
  )
}
