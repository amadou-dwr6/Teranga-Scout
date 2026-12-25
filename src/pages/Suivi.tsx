import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../data'
import type { PlayerView } from '../data/api'
import { formatDate } from '../ui/format'
import { useApp, useQuery } from '../ui/hooks'
import { Button, ButtonLink, Empty, Jersey, Loading, Page, Section, Tag } from '../ui/kit'

export function Suivi() {
  const { me, act } = useApp()
  const { data: favorites, error } = useQuery(() => api.scouting.favorites(), [me?.id])
  const { data: notes = [] } = useQuery(() => api.scouting.observations(), [me?.id])
  const [picked, setPicked] = useState<string[]>([])
  if (error) return <Page title="Suivi"><Empty title={error} /></Page>
  if (!favorites) return <Loading />
  const chosen = picked.filter((id) => favorites.some((p) => p.id === id))

  return (
    <Page title="Suivi" intro="Vos favoris et vos fiches. Personne d’autre ne les voit.">
      <Section title="Favoris" action={chosen.length >= 2 && <ButtonLink to={`/comparer/${chosen.join(',')}`}>Comparer ({chosen.length})</ButtonLink>}>
        {favorites.length === 0 ? <Empty title="Aucun favori"><ButtonLink to="/recherche">Chercher des joueurs</ButtonLink></Empty> : (
          <>
            <p className="mb-3 text-soft">Cochez 2 ou 3 joueurs pour les comparer.</p>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
              {favorites.map((p) => {
                const on = chosen.includes(p.id)
                return (
                  <li key={p.id} className={`flex min-w-0 items-center gap-2.5 rounded-xl border p-3 ${on ? 'border-blue bg-blue-pale' : 'border-line'}`}>
                    <input type="checkbox" className="size-6 shrink-0 accent-blue" aria-label={`Comparer ${p.displayName}`} checked={on} disabled={!on && chosen.length >= 3}
                      onChange={() => setPicked(on ? chosen.filter((x) => x !== p.id) : [...chosen, p.id])} />
                    <Link to={`/joueurs/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <Jersey seed={p.id} className="size-14" />
                      <span className="min-w-0"><strong className="block text-lg font-bold">{p.displayName}</strong><span className="text-soft">{p.position}, {p.age} ans</span></span>
                    </Link>
                    <Button look="quiet" className="!px-1" onClick={() => void act(() => api.scouting.toggleFavorite(p.id))}>Retirer</Button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Section>
      <Section title="Mes fiches d’observation">
        {notes.length === 0 ? <p className="text-soft">Regardez une vidéo en entier pour remplir votre première fiche.</p> : (
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {notes.map((o) => (
              <li key={o.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><Link className="text-lg font-bold text-blue underline" to={`/joueurs/${o.playerId}`}>{o.playerLabel}</Link><Tag tone={o.decision === 'à suivre' ? 'ok' : 'neutral'}>{o.decision}</Tag></div>
                <p className="text-soft">{o.videoLabel}, le {formatDate(o.at)}</p>
                {o.strengths.length > 0 && <p className="mt-1">Points forts : {o.strengths.join(', ')}</p>}
                {o.toWork.length > 0 && <p>À travailler : {o.toWork.join(', ')}</p>}
                {o.note && <p className="break-words">{o.note}</p>}
                <Button look="quiet" className="!px-0" onClick={() => void act(() => api.scouting.removeObservation(o.id), 'Fiche supprimée.')}>Supprimer</Button>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </Page>
  )
}

const ROWS: [string, (p: PlayerView) => string][] = [
  ['Poste', (p) => p.position],
  ['Âge', (p) => `${p.age} ans`],
  ['Pied fort', (p) => p.foot],
  ['Région', (p) => p.region],
  ['Disponibilité', (p) => p.availability],
  ['Dernière saison', (p) => p.stats[0]?.season ?? 'Non renseignée'],
  ['Origine des chiffres', (p) => (!p.stats[0] ? 'Aucun' : p.stats[0].confirmed ? 'Confirmés par un club' : 'Déclarés')],
  ['Matchs', (p) => String(p.stats[0]?.matches ?? 'Aucun')],
  ['Buts', (p) => String(p.stats[0]?.goals ?? 'Aucun')],
  ['Passes décisives', (p) => String(p.stats[0]?.assists ?? 'Aucune')],
  ['Arrêts', (p) => (p.position === 'Gardien' ? String(p.stats[0]?.saves ?? 'Aucun') : 'Sans objet')],
  ['Vidéos', (p) => String(p.videos.length)],
]

export function Comparer() {
  const { ids = '' } = useParams()
  const { me } = useApp()
  const { data, error } = useQuery(() => api.scouting.compare(ids.split(',')), [ids, me?.id])
  if (error) return <Page title="Comparaison"><Empty title={error}><ButtonLink to="/suivi">Retour au suivi</ButtonLink></Empty></Page>
  if (!data) return <Loading />
  return (
    <Page title="Comparaison" intro="Les faits côte à côte, sans note ni gagnant." action={<ButtonLink look="plain" to="/suivi">Changer de joueurs</ButtonLink>}>
      <div className="card p-2 sm:p-4"><table className="w-full table-fixed border-collapse text-[16px]">
        <thead>
          <tr>{data.map((p) => (
            <th key={p.id} scope="col" className="p-1.5 text-left align-top sm:p-3">
              <Jersey seed={p.id} className="mb-2 size-14 sm:size-24" />
              <Link to={`/joueurs/${p.id}`} className="text-[15px] font-bold leading-tight text-blue hover:underline sm:text-xl">{p.displayName}</Link>
            </th>
          ))}</tr>
        </thead>
        {ROWS.map(([label, value]) => (
          <tbody key={label} className="border-t border-line">
            <tr><th scope="rowgroup" colSpan={data.length} className="px-1.5 pt-2.5 text-left text-sm font-normal text-soft sm:px-3">{label}</th></tr>
            <tr>{data.map((p) => <td key={p.id} className="break-words px-1.5 pb-2.5 align-top font-semibold sm:px-3">{value(p)}</td>)}</tr>
          </tbody>
        ))}
      </table></div>
    </Page>
  )
}
