import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../data'
import type { PlayerInput } from '../data/api'
import { AVAILABILITIES, FEET, POSITIONS, REGIONS } from '../domain/types'
import { useApp, useQuery } from '../ui/hooks'
import { Area, Button, Check, Choice, Empty, Input, Loading, Notice, Page } from '../ui/kit'

const BLANK: PlayerInput = {
  firstName: '', lastName: '', position: 'Milieu défensif', foot: 'droit', region: 'Dakar', availability: 'Disponible',
  bio: '', school: '', address: '', phone: '', clubId: null,
}

function ProfileFields({ value, onChange, guarded }: { value: PlayerInput; onChange: (v: PlayerInput) => void; guarded: boolean }) {
  const { data: clubs = [] } = useQuery(() => api.players.verifiedClubs(), [])
  const set = <K extends keyof PlayerInput>(key: K, v: PlayerInput[K]) => onChange({ ...value, [key]: v })
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Prénom" required value={value.firstName} onChange={(e) => set('firstName', e.target.value)} hint={guarded ? 'Visible des recruteurs vérifiés.' : undefined} />
        <Input label="Nom" required value={value.lastName} onChange={(e) => set('lastName', e.target.value)} hint={guarded ? 'Jamais affiché.' : undefined} />
        <Choice label="Poste" value={value.position} options={POSITIONS} onChange={(v) => v && set('position', v)} />
        <Choice label="Pied fort" value={value.foot} options={FEET} onChange={(v) => v && set('foot', v)} />
        <Choice label="Région" value={value.region} options={REGIONS} onChange={(v) => v && set('region', v)} />
        <Choice label="Disponibilité" value={value.availability} options={AVAILABILITIES} onChange={(v) => v && set('availability', v)} />
      </div>
      <Choice
        label={guarded ? 'Club référent' : 'Club actuel'}
        hint={guarded ? 'Obligatoire. Il reçoit une copie de chaque demande. Son nom reste caché aux recruteurs avant votre accord.' : 'Il pourra confirmer vos statistiques.'}
        value={value.clubId ?? ''} empty={guarded ? 'Choisir un club vérifié' : 'Aucun club'}
        options={clubs.map((c) => ({ value: c.id, label: c.name }))} onChange={(v) => set('clubId', v || null)}
      />
      {!guarded && <Area label="Présentation" maxLength={500} value={value.bio} onChange={(e) => set('bio', e.target.value)} />}
      <fieldset className="grid gap-5 rounded-lg bg-blue-pale p-4">
        <legend className="sr-only">Informations privées</legend>
        <p><strong>Informations privées, facultatives.</strong> Elles ne sont jamais montrées, même après un accord.</p>
        <Input label="École" value={value.school} onChange={(e) => set('school', e.target.value)} />
        <Input label="Adresse" value={value.address} onChange={(e) => set('address', e.target.value)} />
        <Input label="Téléphone" type="tel" value={value.phone} onChange={(e) => set('phone', e.target.value)} />
      </fieldset>
    </>
  )
}

export function NouveauMineur() {
  const { act } = useApp()
  const navigate = useNavigate()
  const [value, setValue] = useState(BLANK)
  const [birthYear, setBirthYear] = useState('')
  const [certified, setCertified] = useState(false)
  return (
    <Page title="Ajouter mon enfant" intro="Vous créez et gérez ce profil. Votre enfant n’a pas de compte et ne reçoit aucun message.">
      <form className="card grid max-w-2xl gap-5 p-4 sm:p-6" onSubmit={(e) => {
        e.preventDefault()
        let id = ''
        void act(async () => { id = await api.players.createMinor({ ...value, birthYear: Number(birthYear), guardianCertified: certified }) }, 'Profil créé.')
          .then((ok) => { if (ok) navigate(`/joueurs/${id}`) })
      }}>
        <Input label="Année de naissance" type="number" inputMode="numeric" required value={birthYear} onChange={(e) => setBirthYear(e.target.value)} hint="Elle ne pourra plus être modifiée." />
        <ProfileFields value={value} onChange={setValue} guarded />
        <Check required checked={certified} onChange={(e) => setCertified(e.target.checked)}>Je certifie être le parent ou le tuteur légal de cet enfant.</Check>
        <Button type="submit">Créer le profil</Button>
      </form>
    </Page>
  )
}

export function ModifierProfil() {
  const { id = '' } = useParams()
  const { act } = useApp()
  const navigate = useNavigate()
  const { data: p, error } = useQuery(() => api.players.get(id), [id])
  const [draft, setDraft] = useState<PlayerInput | null>(null)
  if (error || (p && !p.private)) return <Page title="Modifier le profil"><Empty title={error ?? 'Seul le responsable modifie ce profil.'} /></Page>
  if (!p?.private) return <Loading />
  const value = draft ?? {
    ...p.private, position: p.position, foot: p.foot, region: p.region, availability: p.availability, bio: p.bio ?? '',
  }
  return (
    <Page title={`Modifier : ${p.displayName}`}>
      <form className="card grid max-w-2xl gap-5 p-4 sm:p-6" onSubmit={(e) => {
        e.preventDefault()
        void act(() => api.players.update(id, value), 'Profil enregistré.').then((ok) => { if (ok) navigate(`/joueurs/${id}`) })
      }}>
        <ProfileFields value={value} onChange={setDraft} guarded={p.isProtected} />
        {p.isProtected && <Notice>L’année de naissance ({p.birthYear}) n’est pas modifiable : elle détermine les protections.</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit">Enregistrer</Button>
          <Button look="plain" onClick={() => navigate(-1)}>Annuler</Button>
        </div>
      </form>
    </Page>
  )
}
