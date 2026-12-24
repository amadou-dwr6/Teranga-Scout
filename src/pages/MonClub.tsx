import { api } from '../data'
import { useApp, useQuery } from '../ui/hooks'
import { Button, ButtonLink, Empty, Notice, Page, Section } from '../ui/kit'
import { PlayerRow } from './Recherche'

export function MonClub() {
  const { me, act } = useApp()
  const club = me?.role === 'club' && !me.suspended
  const { data: pending = [] } = useQuery(async () => (club ? api.players.statsToConfirm() : []), [me?.id, club])
  const { data: players = [] } = useQuery(async () => (club ? api.players.ofMyClub() : []), [me?.id, club])
  if (!club) return <Page title="Mon club"><Empty title="Réservé aux clubs" /></Page>
  return (
    <Page title={me.organisation ?? 'Mon club'}>
      {!me.verified && <div className="mb-6"><Notice title="Compte non vérifié">Vous pourrez confirmer des statistiques et suivre les jeunes de votre club après le contrôle de l’administration. <ButtonLink look="quiet" className="!px-0" to="/compte">Demander la vérification</ButtonLink></Notice></div>}
      <Section title="Statistiques à confirmer">
        {pending.length === 0 ? <p className="text-soft">Rien à confirmer.</p> : (
          <ul className="grid gap-3">
            {pending.map(({ playerId, playerLabel, stat: s }) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-md border border-line p-4">
                <span className="min-w-0 flex-1 basis-60"><strong className="block font-display text-xl">{playerLabel}, {s.season}</strong>{s.matches} matchs, {s.goals} buts, {s.assists} passes décisives, {s.saves} arrêts</span>
                <Button onClick={() => void act(() => api.players.answerStat(playerId, s.id, true), 'Chiffres confirmés.')}>Confirmer</Button>
                <Button look="plain" onClick={() => void act(() => api.players.answerStat(playerId, s.id, false), 'Demande écartée.')}>Ces chiffres sont faux</Button>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="Joueurs du club">
        {players.length === 0 ? <p className="text-soft">Aucun joueur n’est rattaché à ce club.</p> : <ul className="grid gap-3">{players.map((p) => <PlayerRow key={p.id} player={p} />)}</ul>}
      </Section>
    </Page>
  )
}
