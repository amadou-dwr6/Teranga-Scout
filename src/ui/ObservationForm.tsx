import { useState } from 'react'
import { Lock } from 'lucide-react'
import { api } from '../data'
import type { ObservationInput } from '../data/api'
import { useApp, useQuery } from './hooks'
import { Area, Button, Choice } from './kit'

const SKILLS = ['Technique', 'Vitesse', 'Placement', 'Vision du jeu', 'Appels de balle', 'Finition', 'Duels', 'Relance', 'Pied faible', 'Communication']
const DECISIONS = ['à suivre', 'à revoir', 'sans suite'] as const

/** Fiche privée, sans note chiffrée : on décrit un joueur, on ne le classe pas. */
export function ObservationForm({ playerId, videoId, unlocked }: { playerId: string; videoId: string; unlocked: boolean }) {
  const { act } = useApp()
  const { data = [] } = useQuery(() => api.scouting.observations(), [])
  const saved = data.find((o) => o.videoId === videoId)
  const [draft, setDraft] = useState<ObservationInput | null>(null)

  if (!unlocked && !saved) return <p className="mt-2 flex items-center gap-2 text-soft"><Lock size={16} aria-hidden /> Regardez l’action en entier pour ouvrir votre fiche.</p>

  if (!draft) return (
    <div className="mt-2 rounded-lg bg-blue-pale p-3">
      {saved ? (
        <>
          <p className="font-bold">Ma fiche privée : {saved.decision}</p>
          {saved.strengths.length > 0 && <p>Points forts : {saved.strengths.join(', ')}</p>}
          {saved.toWork.length > 0 && <p>À travailler : {saved.toWork.join(', ')}</p>}
          {saved.note && <p className="break-words">{saved.note}</p>}
        </>
      ) : <p>Action vue. Notez vos impressions, vous seul les verrez.</p>}
      <Button className="mt-2" look={saved ? 'plain' : 'primary'} onClick={() => setDraft({ playerId, videoId, strengths: saved?.strengths ?? [], toWork: saved?.toWork ?? [], note: saved?.note ?? '', decision: saved?.decision ?? 'à suivre' })}>
        {saved ? 'Modifier' : 'Remplir la fiche d’observation'}
      </Button>
    </div>
  )

  const chips = (key: 'strengths' | 'toWork', title: string) => (
    <fieldset>
      <legend className="mb-2 font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {SKILLS.map((s) => {
          const on = draft[key].includes(s)
          return (
            <button key={s} type="button" aria-pressed={on} className={`min-h-11 rounded-full border px-4 font-semibold ${on ? 'border-blue bg-blue text-white' : 'border-ink/30 bg-white'}`}
              onClick={() => setDraft({ ...draft, [key]: on ? draft[key].filter((x) => x !== s) : [...draft[key], s] })}>{s}</button>
          )
        })}
      </div>
    </fieldset>
  )
  return (
    <form className="mt-2 grid gap-4 rounded-lg bg-blue-pale p-4" onSubmit={(e) => {
      e.preventDefault()
      void act(() => api.scouting.saveObservation(draft), 'Fiche enregistrée. Vous seul la voyez.').then((ok) => { if (ok) setDraft(null) })
    }}>
      <h3>Fiche d’observation privée</h3>
      {chips('strengths', 'Points forts')}
      {chips('toWork', 'À travailler')}
      <Area label="Notes" maxLength={1000} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
      <Choice label="Suite à donner" value={draft.decision} options={DECISIONS} onChange={(v) => v && setDraft({ ...draft, decision: v })} />
      <div className="flex flex-wrap gap-3"><Button type="submit">Enregistrer</Button><Button look="plain" onClick={() => setDraft(null)}>Annuler</Button></div>
    </form>
  )
}
