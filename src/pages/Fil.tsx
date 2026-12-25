import { Link } from 'react-router-dom'
import { CalendarDays, MapPin } from 'lucide-react'
import { api } from '../data'
import type { PlayerView, TrialView } from '../data/api'
import { formatDate, plural, ROLE_LABELS } from '../ui/format'
import { useApp, useQuery } from '../ui/hooks'
import { FavoriteButton } from '../ui/FavoriteButton'
import { Avatar, ButtonLink, Cover, Empty, Jersey, Loading, Page, Tag, VerifiedTag } from '../ui/kit'
import { PitchScene } from '../ui/PitchScene'
import { ReportButton } from '../ui/ReportButton'

/** Accueil d'un compte connecté : profil à gauche, fil au centre, tâches à droite. */
export function Fil() {
  const { me } = useApp()
  const { data, error } = useQuery(async () => {
    const [{ players }, trials, contacts] = await Promise.all([api.players.search({}), api.trials.list(), api.contacts.list()])
    return { players: players.filter((p) => p.videos.length > 0), trials, waiting: contacts.filter((c) => c.side === 'recue' && c.status === 'en_attente') }
  }, [me?.id])
  if (error) return <Page title="Accueil"><Empty title={error} /></Page>
  if (!me || !data) return <Loading />

  // Un essai toutes les deux vidéos. L'ordre reste alphabétique : ce fil ne classe personne.
  const posts = data.players.flatMap((p, i) => {
    const trial = i % 2 === 1 ? data.trials[(i - 1) / 2] : undefined
    return [<VideoPost key={p.id} player={p} />, ...(trial ? [<TrialPost key={trial.id} trial={trial} />] : [])]
  })
  const pro = me.role === 'recruteur' || me.role === 'club' || me.role === 'agent'

  return (
    <div className="wrap grid gap-3 py-3 sm:py-6 md:grid-cols-[14rem_1fr] md:items-start lg:grid-cols-[14rem_1fr_17rem]">
      <h1 className="sr-only">Accueil</h1>
      <aside className="card overflow-hidden md:sticky md:top-20">
        <Cover className="h-16" />
        <div className="px-4 pb-4">
          <Avatar name={me.name} className="-mt-8 size-16 text-xl ring-4 ring-white" />
          <p className="mt-2 text-lg font-bold leading-tight">{me.name}</p>
          <p className="text-sm text-soft">{ROLE_LABELS[me.role]}{me.organisation && `, ${me.organisation}`}</p>
          <p className="text-sm text-soft">{me.region}, Sénégal</p>
          {pro && <p className="mt-2"><VerifiedTag verified={me.verified} /></p>}
          <Link to="/compte" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-blue">Voir mon compte</Link>
        </div>
      </aside>

      <aside className={`${data.waiting.length > 0 ? 'grid' : 'hidden lg:grid'} min-w-0 gap-3 md:col-start-2 lg:sticky lg:top-20 lg:col-start-3 lg:row-start-1`}>
        {data.waiting.length > 0 && (
          <section className="card p-4">
            <h2 className="text-base">{plural(data.waiting.length, 'demande')} à traiter</h2>
            <ul className="mt-2">{data.waiting.map((c) => (
              <li key={c.id}><Link to={`/demandes/${c.id}`} className="flex min-h-14 items-center gap-3 rounded-lg hover:bg-canvas">
                <Avatar name={c.from.name} className="size-10 text-sm" />
                <span className="min-w-0 text-sm"><strong className="block">{c.from.name}</strong><span className="text-soft">Au sujet de {c.playerLabel}</span></span>
              </Link></li>
            ))}</ul>
          </section>
        )}
        <section className="card hidden p-4 lg:block">
          <h2 className="text-base">Protection des mineurs</h2>
          <p className="mt-1 text-sm text-soft">Pour un joueur mineur, toute demande passe par son parent, avec le club en copie.</p>
          <Link to="/protection" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-blue">Lire les règles</Link>
        </section>
      </aside>

      <div className="grid min-w-0 gap-3 md:col-start-2 lg:row-start-1">{posts.length > 0 ? posts : <Empty title="Rien à afficher pour le moment" />}</div>
    </div>
  )
}

function VideoPost({ player: p }: { player: PlayerView }) {
  const { me, act } = useApp()
  const video = p.videos[0]
  if (!video) return null
  const scout = me?.role === 'recruteur' || me?.role === 'club'
  return (
    <article className="card overflow-hidden">
      <Link to={`/joueurs/${p.id}`} className="flex items-center gap-3 p-4 pb-3">
        <Jersey seed={p.id} />
        <span className="min-w-0">
          <strong className="block leading-tight">{p.displayName}</strong>
          <span className="block text-sm text-soft">{p.position}, {p.age} ans, {p.region}</span>
          {p.isProtected && <span className="mt-1 block"><Tag tone="sun">Vidéo autorisée par le parent</Tag></span>}
        </span>
      </Link>
      <p className="px-4 pb-3"><span className="inline-block first-letter:uppercase">{video.action}</span> en {video.context}, {video.year}.{p.bio && ` ${p.bio}`}</p>
      <PitchScene action={video.action} seed={video.id} className="border-y border-line" onEnd={scout ? () => void act(() => api.scouting.markWatched(p.id, video.id)) : undefined} />
      <div className="flex flex-wrap items-center gap-2 px-4 py-2">
        <ButtonLink look="quiet" className="!px-3" to={`/joueurs/${p.id}`}>Voir le profil</ButtonLink>
        <FavoriteButton player={p} />
        <span className="ml-auto"><ReportButton type="video" id={video.id} blockable /></span>
      </div>
    </article>
  )
}

function TrialPost({ trial: t }: { trial: TrialView }) {
  return (
    <article className="card p-4">
      <div className="flex items-center gap-3">
        <Avatar name={t.publisher.organisation ?? t.publisher.name} />
        <div className="min-w-0"><strong className="block leading-tight">{t.publisher.organisation}</strong><span className="text-sm text-soft">Essai ouvert aux candidatures</span></div>
      </div>
      <h2 className="mt-3">{t.title}</h2>
      <p className="mt-1 flex flex-wrap gap-x-4 text-soft">
        <span className="inline-flex items-center gap-1.5"><CalendarDays size={17} aria-hidden /> {formatDate(t.date)}</span>
        <span className="inline-flex items-center gap-1.5"><MapPin size={17} aria-hidden /> {t.region}</span>
      </p>
      <p className="mt-2">{t.description}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ButtonLink look="plain" to={`/essais/${t.id}`}>Voir l’essai</ButtonLink>
        <span className="ml-auto">{!t.isMine && <ReportButton type="essai" id={t.id} blockable />}</span>
      </div>
    </article>
  )
}
