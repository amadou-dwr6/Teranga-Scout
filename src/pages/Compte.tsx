import { useState } from 'react'
import { api } from '../data'
import { formatDate, ROLE_LABELS } from '../ui/format'
import { useApp, useQuery } from '../ui/hooks'
import { Button, Empty, Input, Notice, Page, Section, VerifiedTag } from '../ui/kit'

export function Compte() {
  const { me, act } = useApp()
  const active = me !== null && !me.suspended
  const { data: blocks = [] } = useQuery(async () => (active ? api.safety.blocks() : []), [me?.id, active])
  const [licence, setLicence] = useState('')
  if (!me) return <Page title="Mon compte"><Empty title="Choisissez d’abord un rôle" /></Page>
  const pro = me.role === 'recruteur' || me.role === 'club' || me.role === 'agent'
  return (
    <Page title={me.name} intro={<>{ROLE_LABELS[me.role]}{me.organisation && `, ${me.organisation}`}, {me.region}. Inscrit le {formatDate(me.createdAt)}.</>}>
      {pro && (
        <Section title="Vérification" action={<VerifiedTag verified={me.verified} />}>
          {me.verification === 'verifiee' && <p>L’administration a contrôlé votre identité, votre licence et votre structure.</p>}
          {me.verification === 'en_attente' && <Notice title="Contrôle en cours">L’administration vérifie la licence {me.licence}.</Notice>}
          {(me.verification === 'non_demandee' || me.verification === 'refusee') && (
            <form className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); void act(() => api.session.requestVerification(licence), 'Demande envoyée.') }}>
              {me.verification === 'refusee' && <Notice tone="bad" title="Badge refusé ou retiré">Vous pouvez envoyer une nouvelle demande.</Notice>}
              <p>{me.role === 'agent' ? 'Le badge rassure les joueurs. Il ne donne pas accès aux profils de mineurs.' : 'Le badge est nécessaire pour voir les profils de mineurs et publier un essai.'}</p>
              <Input label="Numéro de licence ou d’affiliation" required value={licence} onChange={(e) => setLicence(e.target.value)} hint="Dans la démo, un numéro inventé suffit." />
              <Button type="submit" className="justify-self-start">Demander la vérification</Button>
            </form>
          )}
        </Section>
      )}
      <Section title="Comptes bloqués">
        {blocks.length === 0 ? <p className="text-soft">Aucun compte bloqué.</p> : (
          <ul>{blocks.map((b) => (
            <li key={b.accountId} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 first:border-0">
              <span><strong>{b.label}</strong> <span className="text-soft">bloqué le {formatDate(b.at)}</span></span>
              <Button look="plain" onClick={() => void act(() => api.safety.unblock(b.accountId), 'Compte débloqué.')}>Débloquer</Button>
            </li>
          ))}</ul>
        )}
      </Section>
    </Page>
  )
}
