import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import { api } from '../data'
import type { PlayerView, SearchFilters } from '../data/api'
import { AVAILABILITIES, FEET, POSITIONS, REGIONS } from '../domain/types'
import { FavoriteButton } from '../ui/FavoriteButton'
import { plural } from '../ui/format'
import { useApp, useQuery } from '../ui/hooks'
import { Button, Choice, Empty, Input, Jersey, Loading, Notice, Page, Tag } from '../ui/kit'

export function Recherche() {
  const { me } = useApp()
  const [filters, setFilters] = useState<SearchFilters>({})
  const [open, setOpen] = useState(false)
  const key = JSON.stringify(filters)
  const { data, error } = useQuery(() => api.players.search(filters), [key, me?.id])

  const set = <K extends keyof SearchFilters>(name: K, value: SearchFilters[K] | '') =>
    setFilters((f) => {
      const next = { ...f }
      if (value === '' || value === undefined) delete next[name]
      else next[name] = value
      return next
    })
  const age = (v: string) => (v === '' ? undefined : Number(v))
  const count = Object.keys(filters).length

  if (error) return <Page title="Recherche"><Empty title={error} /></Page>
  return (
    <Page title="Recherche">
      <div className="grid gap-6 lg:grid-cols-[17rem_1fr] lg:items-start">
        <div className="rounded-md bg-blue-pale p-4 lg:sticky lg:top-20">
          <button type="button" className="flex min-h-11 w-full items-center gap-2 font-bold lg:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>
            <SlidersHorizontal size={20} aria-hidden /> Filtres{count > 0 && ` (${count})`}
          </button>
          <div className={`gap-4 ${open ? 'mt-3 grid' : 'hidden'} lg:mt-0 lg:grid`}>
            <Choice label="Poste" empty="Tous les postes" value={filters.position ?? ''} options={POSITIONS} onChange={(v) => set('position', v)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Âge min." type="number" inputMode="numeric" min={8} max={60} value={filters.ageMin ?? ''} onChange={(e) => set('ageMin', age(e.target.value))} />
              <Input label="Âge max." type="number" inputMode="numeric" min={8} max={60} value={filters.ageMax ?? ''} onChange={(e) => set('ageMax', age(e.target.value))} />
            </div>
            <Choice label="Région" empty="Toutes les régions" value={filters.region ?? ''} options={REGIONS} onChange={(v) => set('region', v)} />
            <Choice label="Pied fort" empty="Peu importe" value={filters.foot ?? ''} options={FEET} onChange={(v) => set('foot', v)} />
            <Choice label="Disponibilité" empty="Toutes" value={filters.availability ?? ''} options={AVAILABILITIES} onChange={(v) => set('availability', v)} />
            {count > 0 && <Button look="plain" onClick={() => setFilters({})}>Effacer les filtres</Button>}
          </div>
        </div>
        <div className="min-w-0">
          {data?.minorsExcluded && <div className="mb-4"><Notice>Les profils de mineurs sont réservés aux recruteurs et clubs vérifiés. Ils n’apparaissent pas ici.</Notice></div>}
          {!data ? <Loading /> : data.players.length === 0 ? (
            <Empty title="Aucun joueur ne correspond">Élargissez l’âge ou retirez un filtre.</Empty>
          ) : (
            <>
              <p className="mb-3 text-soft" aria-live="polite">{plural(data.players.length, 'joueur')}, par ordre alphabétique</p>
              <ul className="grid gap-3">
                {data.players.map((p) => <PlayerRow key={p.id} player={p} />)}
              </ul>
            </>
          )}
        </div>
      </div>
    </Page>
  )
}

export function PlayerRow({ player: p }: { player: PlayerView }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md border border-line p-3 focus-within:border-blue hover:border-blue sm:p-4">
      <Link to={`/joueurs/${p.id}`} className="flex min-w-0 flex-1 basis-64 items-center gap-4">
        <Jersey seed={p.id} />
        <span className="min-w-0">
          <span className="block font-display text-2xl font-extrabold leading-tight">{p.displayName}</span>
          <span className="block text-soft">{p.position}, {p.age} ans, pied {p.foot === 'les deux' ? 'gauche et droit' : p.foot}, {p.region}</span>
          <span className="mt-1.5 flex flex-wrap gap-2">
            <Tag>{p.availability}</Tag>
            {p.isProtected && <Tag tone="sun">Profil protégé</Tag>}
          </span>
        </span>
      </Link>
      <FavoriteButton player={p} />
    </li>
  )
}
