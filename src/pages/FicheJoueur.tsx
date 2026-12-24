import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../data'
import type { PlayerView } from '../data/api'
import { VIDEO_ACTIONS } from '../domain/types'
import { formatDateTime } from '../ui/format'
import { useApp, useQuery } from '../ui/hooks'
import { Area, Button, ButtonLink, Check, Choice, Empty, Input, Jersey, Loading, Notice, Page, Section, StatusTag, Tag } from '../ui/kit'
import { FavoriteButton } from '../ui/FavoriteButton'
import { ObservationForm } from '../ui/ObservationForm'
import { ReportButton } from '../ui/ReportButton'
import { PitchScene } from '../ui/PitchScene'

export function FicheJoueur() {
  const { id = '' } = useParams()
  const { me } = useApp()
  const { data: p, error } = useQuery(() => api.players.get(id), [id, me?.id])
  if (error) return <Page title="Profil non accessible"><Notice title={error}>Les profils de mineurs sont réservés aux recruteurs et clubs vérifiés. La tentative est inscrite dans un journal.</Notice></Page>
  if (!p) return <Loading />

  return (
    <>
      <div className="bg-sand">
        <div className="wrap flex flex-wrap items-center gap-5 py-7">
          <Jersey seed={p.id} className="size-28 sm:size-36" />
          <div className="min-w-0 flex-1 basis-56">
            <h1>{p.displayName}</h1>
            <p className="mt-1 text-xl font-semibold">{p.position}, {p.region}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Tag>{p.availability}</Tag>
              {p.isProtected && <Tag tone="sun">Géré par un parent</Tag>}
            </div>
          </div>
          {p.isOwner && <ButtonLink look="plain" to={`/joueurs/${p.id}/modifier`}>Modifier le profil</ButtonLink>}
          {!p.isOwner && <FavoriteButton player={p} withLabel />}
        </div>
      </div>

      <div className="wrap pb-10">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-6 sm:grid-cols-4">
          {[
            ['Né(e) en', String(p.birthYear)],
            ['Âge cette année', `${p.age} ans`],
            ['Pied fort', p.foot === 'les deux' ? 'Les deux' : p.foot === 'droit' ? 'Droit' : 'Gauche'],
            ['Club', p.club ?? (p.isProtected ? 'Masqué' : 'Sans club')],
          ].map(([k, v]) => (
            <div key={k}><dt className="text-soft">{k}</dt><dd className="font-display text-2xl font-bold leading-tight">{v}</dd></div>
          ))}
        </dl>
        {p.bio && <p className="max-w-2xl pb-6 text-lg">{p.bio}</p>}
        {!p.isOwner && <ContactPanel player={p} />}
        <Videos player={p} />
        <Stats player={p} />
        <Career player={p} />
        {p.isOwner ? <AccessLog player={p} /> : <div className="border-t border-line pt-4"><ReportButton type="joueur" id={p.id} label="Signaler ou bloquer ce profil" blockable /></div>}
      </div>
    </>
  )
}

function ContactPanel({ player: p }: { player: PlayerView }) {
  const { me, act } = useApp()
  const navigate = useNavigate()
  const [text, setText] = useState('')
  if (me?.role === 'admin' || me?.role === 'joueur' || me?.role === 'tuteur') return null
  return (
    <Section title={p.isProtected ? 'Écrire au parent' : 'Demande de contact'}>
      {p.contact.contactId && p.contact.status && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <StatusTag status={p.contact.status} />
          <ButtonLink look="plain" to={`/demandes/${p.contact.contactId}`}>Voir la demande</ButtonLink>
        </div>
      )}
      {p.contact.allowed ? (
        <form className="grid max-w-2xl gap-4" onSubmit={(e) => {
          e.preventDefault()
          let id = ''
          void act(async () => { id = await api.contacts.send(p.id, text) }, 'Demande envoyée.').then((ok) => { if (ok) navigate(`/demandes/${id}`) })
        }}>
          {p.isProtected && <Notice title="Ce joueur est protégé">Votre demande part à son parent ou tuteur. Son club référent en reçoit une copie. L’enfant n’est jamais contacté.</Notice>}
          <Area label="Votre message" required maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} hint="Présentez votre structure et votre projet. Ne demandez ni argent, ni papiers, ni échange hors de l’application." />
          <Button type="submit" className="justify-self-start">Envoyer la demande</Button>
        </form>
      ) : <p className="text-soft">{p.contact.reason}</p>}
    </Section>
  )
}

function Videos({ player: p }: { player: PlayerView }) {
  const { me, act } = useApp()
  const [adding, setAdding] = useState(false)
  const scout = (me?.role === 'recruteur' || me?.role === 'club') && !p.isOwner
  const { data: watched = [] } = useQuery(async () => (scout ? api.scouting.watchedVideos(p.id) : []), [p.id, scout])
  const canAdd = p.isOwner || p.isReferentClub
  return (
    <Section title="Vidéos de jeu" action={canAdd && !adding && <Button look="plain" onClick={() => setAdding(true)}>{p.isOwner ? 'Ajouter une vidéo' : 'Proposer une vidéo'}</Button>}>
      {adding && <VideoForm player={p} onDone={() => setAdding(false)} />}
      {p.videos.length === 0 ? <Empty title="Aucune vidéo visible" /> : (
        <ul className="grid gap-5 sm:grid-cols-2">
          {p.videos.map((v) => (
            <li key={v.id} className="min-w-0">
              <PitchScene action={v.action} seed={v.id} className="rounded-md [&_svg]:h-auto" onEnd={scout ? () => void act(() => api.scouting.markWatched(p.id, v.id)) : undefined} />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p><strong className="first-letter:uppercase inline-block">{v.action}</strong> <span className="text-soft">{v.context}, {v.year}</span></p>
                {!v.consent && <Tag tone="sun">{p.isOwner ? 'À autoriser' : 'En attente d’accord'}</Tag>}
              </div>
              {p.isOwner && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button look={v.consent ? 'plain' : 'primary'} onClick={() => void act(() => api.players.setVideoConsent(p.id, v.id, !v.consent), v.consent ? 'Vidéo masquée.' : 'Vidéo autorisée.')}>
                    {v.consent ? 'Retirer mon accord' : 'Donner mon accord'}
                  </Button>
                  <Button look="quiet" onClick={() => void act(() => api.players.removeVideo(p.id, v.id), 'Vidéo supprimée.')}>Supprimer</Button>
                </div>
              )}
              {scout && <ObservationForm playerId={p.id} videoId={v.id} unlocked={watched.includes(v.id)} />}
              {!p.isOwner && <ReportButton type="video" id={v.id} label="Signaler la vidéo" blockable />}
              {p.isOwner && v.proposedByClub && <p className="mt-1 text-[15px] text-soft">Proposée par le club.</p>}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-[15px] text-soft">Vidéos remplacées par des animations dans cette démo. Aucun commentaire public n’est possible.</p>
    </Section>
  )
}

function VideoForm({ player: p, onDone }: { player: PlayerView; onDone: () => void }) {
  const { act } = useApp()
  const [action, setAction] = useState<(typeof VIDEO_ACTIONS)[number]>('but')
  const [context, setContext] = useState<'match' | 'entraînement'>('match')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [gameOnly, setGameOnly] = useState(false)
  const [consent, setConsent] = useState(false)
  return (
    <form className="mb-6 grid max-w-2xl gap-4 rounded-md bg-blue-pale p-4" onSubmit={(e) => {
      e.preventDefault()
      void act(() => api.players.addVideo(p.id, { action, context, year: Number(year), gameOnly, consent }), p.isOwner ? 'Vidéo ajoutée.' : 'Vidéo proposée. Elle attend l’accord du responsable.').then((ok) => { if (ok) onDone() })
    }}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Choice label="Action" value={action} options={VIDEO_ACTIONS} onChange={(v) => v && setAction(v)} />
        <Choice label="Contexte" value={context} options={['match', 'entraînement'] as const} onChange={(v) => v && setContext(v)} />
        <Input label="Année" type="number" required value={year} onChange={(e) => setYear(e.target.value)} />
      </div>
      <Check required checked={gameOnly} onChange={(e) => setGameOnly(e.target.checked)}>C’est une vidéo de jeu : ni vie privée, ni école, ni vestiaire.</Check>
      {p.isOwner && <Check checked={consent} onChange={(e) => setConsent(e.target.checked)}>{p.isProtected ? 'En tant que parent ou tuteur, j’autorise les recruteurs vérifiés à la voir.' : 'J’autorise les autres comptes à la voir.'}</Check>}
      <div className="flex flex-wrap gap-3"><Button type="submit">Ajouter</Button><Button look="plain" onClick={onDone}>Annuler</Button></div>
    </form>
  )
}

const FIGURES = [['matches', 'Matchs'], ['goals', 'Buts'], ['assists', 'Passes déc.'], ['saves', 'Arrêts']] as const

function Stats({ player: p }: { player: PlayerView }) {
  const { act } = useApp()
  const [adding, setAdding] = useState(false)
  return (
    <Section title="Statistiques" action={p.isOwner && !adding && <Button look="plain" onClick={() => setAdding(true)}>Ajouter une saison</Button>}>
      {adding && <StatForm player={p} onDone={() => setAdding(false)} />}
      {p.stats.length === 0 ? <p className="text-soft">Aucune saison renseignée.</p> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {p.stats.map((s) => (
            <li key={s.id} className={`rounded-md p-4 ${s.confirmed ? 'bg-ok-pale' : 'border-2 border-dashed border-line'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3>{s.season}</h3>
                {s.confirmed ? <Tag tone="ok">Confirmé par {s.confirmedBy}</Tag> : <Tag tone="sun">{s.pendingClub ? 'Déclaré, club sollicité' : 'Déclaré, non confirmé'}</Tag>}
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2">
                {FIGURES.filter(([k]) => (p.position === 'Gardien') ? k !== 'goals' : k !== 'saves').map(([k, label]) => (
                  <div key={k}><dd className="font-display text-3xl font-extrabold">{s[k]}</dd><dt className="text-[15px] text-soft">{label}</dt></div>
                ))}
              </dl>
              {p.isOwner && <Button look="quiet" className="mt-1 !px-0" onClick={() => void act(() => api.players.removeStat(p.id, s.id), 'Saison supprimée.')}>Supprimer</Button>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function StatForm({ player: p, onDone }: { player: PlayerView; onDone: () => void }) {
  const { act } = useApp()
  const year = new Date().getFullYear()
  const [season, setSeason] = useState(`${year - 1}-${year}`)
  const [n, setN] = useState({ matches: '0', goals: '0', assists: '0', saves: '0' })
  const [ask, setAsk] = useState(true)
  return (
    <form className="mb-6 grid max-w-2xl gap-4 rounded-md bg-blue-pale p-4" onSubmit={(e) => {
      e.preventDefault()
      void act(() => api.players.addStat(p.id, {
        season, matches: Number(n.matches), goals: Number(n.goals), assists: Number(n.assists), saves: Number(n.saves), askConfirmation: ask,
      }), 'Saison ajoutée.').then((ok) => { if (ok) onDone() })
    }}>
      <Input label="Saison" required value={season} onChange={(e) => setSeason(e.target.value)} hint="Exemple : 2025-2026" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {FIGURES.map(([k, label]) => <Input key={k} label={label} type="number" min={0} required value={n[k]} onChange={(e) => setN({ ...n, [k]: e.target.value })} />)}
      </div>
      <Check checked={ask} onChange={(e) => setAsk(e.target.checked)}>Demander au club de confirmer ces chiffres</Check>
      <div className="flex flex-wrap gap-3"><Button type="submit">Ajouter</Button><Button look="plain" onClick={onDone}>Annuler</Button></div>
    </form>
  )
}

function Career({ player: p }: { player: PlayerView }) {
  const { act } = useApp()
  const [adding, setAdding] = useState(false)
  const [kind, setKind] = useState<'club' | 'école'>('club')
  const [f, setF] = useState({ name: '', from: '', to: '' })
  return (
    <Section title="Parcours" action={p.isOwner && !adding && <Button look="plain" onClick={() => setAdding(true)}>Ajouter une étape</Button>}>
      {adding && (
        <form className="mb-6 grid max-w-2xl gap-4 rounded-md bg-blue-pale p-4" onSubmit={(e) => {
          e.preventDefault()
          void act(() => api.players.addCareer(p.id, { kind, name: f.name, from: Number(f.from), to: f.to ? Number(f.to) : null }), 'Étape ajoutée.')
            .then((ok) => { if (ok) { setAdding(false); setF({ name: '', from: '', to: '' }) } })
        }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Choice label="Type" value={kind} options={['club', 'école'] as const} onChange={(v) => v && setKind(v)} />
            <Input label="Nom" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} hint={p.isProtected ? 'Masqué pour les recruteurs.' : undefined} />
            <Input label="De" type="number" required value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
            <Input label="À" type="number" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} hint="Vide si en cours." />
          </div>
          <div className="flex flex-wrap gap-3"><Button type="submit">Ajouter</Button><Button look="plain" onClick={() => setAdding(false)}>Annuler</Button></div>
        </form>
      )}
      {p.career.length === 0 ? <p className="text-soft">Aucune étape renseignée.</p> : (
        <ul>
          {p.career.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-5 border-t border-line py-2.5 first:border-0">
              <span className="w-28 text-soft">{c.from} à {c.to ?? 'ce jour'}</span>
              <span className="min-w-0 flex-1 font-semibold">{c.label}</span>
              {p.isOwner && <Button look="quiet" onClick={() => void act(() => api.players.removeCareer(p.id, c.id), 'Étape supprimée.')}>Supprimer</Button>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function AccessLog({ player: p }: { player: PlayerView }) {
  const { data: log = [] } = useQuery(() => api.players.accessLog(p.id), [p.id])
  return (
    <Section title="Journal des accès">
      <p className="mb-3 text-soft">Vous seul et l’administration voyez cette liste.</p>
      {log.length === 0 ? <p>Personne n’a encore consulté ce profil.</p> : (
        <ul>
          {log.slice(0, 20).map((l) => (
            <li key={l.id} className="flex flex-wrap items-baseline gap-x-4 border-t border-line py-2.5 first:border-0">
              <time className="w-36 text-soft" dateTime={l.at}>{formatDateTime(l.at)}</time>
              <span className="min-w-0 flex-1 basis-52"><strong>{l.viewer}</strong> <span className="text-soft">{l.viewerDetail}</span></span>
              <Tag tone={l.action === 'accès refusé' ? 'bad' : 'neutral'}>{l.action}</Tag>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
