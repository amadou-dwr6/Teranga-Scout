import { Bookmark } from 'lucide-react'
import { api } from '../data'
import type { PlayerView } from '../data/api'
import { useApp } from './hooks'

export function FavoriteButton({ player: p, withLabel = false }: { player: PlayerView; withLabel?: boolean }) {
  const { me, act } = useApp()
  if (me?.role !== 'recruteur' && me?.role !== 'club') return null
  const label = p.isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'
  return (
    <button
      type="button" aria-pressed={p.isFavorite} aria-label={`${label} : ${p.displayName}`}
      className={`inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-md border border-ink/30 font-bold ${p.isFavorite ? 'bg-sun' : 'bg-white'} ${withLabel ? 'w-auto px-4' : ''}`}
      onClick={() => void act(() => api.scouting.toggleFavorite(p.id))}
    >
      <Bookmark size={20} fill={p.isFavorite ? 'currentColor' : 'none'} aria-hidden />
      {withLabel && (p.isFavorite ? 'En favori' : 'Ajouter aux favoris')}
    </button>
  )
}
