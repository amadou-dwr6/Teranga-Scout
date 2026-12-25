import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../data'
import type { RegisterInput } from '../data/api'
import { REGIONS, type Region } from '../domain/types'
import { HOME, ROLE_LABELS } from '../ui/format'
import { useApp } from '../ui/hooks'
import { Button, Choice, Input, Notice, Page } from '../ui/kit'

type NewRole = RegisterInput['role']
const ROLES: NewRole[] = ['joueur', 'tuteur', 'recruteur', 'club', 'agent']

export function Inscription() {
  const { act } = useApp()
  const navigate = useNavigate()
  const [role, setRole] = useState<NewRole>('joueur')
  const [region, setRegion] = useState<Region>('Dakar')
  const [f, setF] = useState({ firstName: '', lastName: '', organisation: '', birthYear: '' })
  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value })
  const professional = role === 'recruteur' || role === 'club' || role === 'agent'

  return (
    <Page title="Créer un compte" intro="Le compte est fictif et reste dans votre navigateur.">
      <form
        className="card grid max-w-xl gap-5 p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault()
          void act(() => api.session.register({ ...f, role, region, birthYear: Number(f.birthYear) }), 'Compte créé.').then((ok) => {
            if (ok) navigate(role === 'tuteur' ? '/profils/nouveau' : HOME[role])
          })
        }}
      >
        <Choice label="Je suis" value={role} options={ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))} onChange={(v) => v && setRole(v)} />
        {role === 'joueur' && (
          <Notice title="Tu as moins de 18 ans ?">
            Ton parent ou tuteur crée le compte et le gère.{' '}
            <button type="button" className="font-bold text-blue underline" onClick={() => setRole('tuteur')}>S’inscrire comme parent</button>
          </Notice>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Prénom" required value={f.firstName} onChange={set('firstName')} autoComplete="given-name" />
          <Input label="Nom" required value={f.lastName} onChange={set('lastName')} autoComplete="family-name" />
        </div>
        {professional && <Input label="Structure" required value={f.organisation} onChange={set('organisation')} hint="Club, réseau ou cabinet que vous représentez." />}
        {role === 'joueur' && <Input label="Année de naissance" required type="number" inputMode="numeric" value={f.birthYear} onChange={set('birthYear')} />}
        <Choice label="Région" value={region} options={REGIONS} onChange={(v) => v && setRegion(v)} />
        <Button type="submit">Créer le compte</Button>
      </form>
    </Page>
  )
}
