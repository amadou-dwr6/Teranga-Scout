import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../data'
import type { TrialInput, TrialView } from '../data/api'
import { REGIONS, type ApplicationStatus } from '../domain/types'
import { formatDate, formatDateTime, plural } from '../ui/format'
import { useApp, useQuery } from '../ui/hooks'
import { AlertNotice, Area, Button, ButtonLink, Check, Choice, Empty, Input, Loading, Notice, Page, Section, Tag, VerifiedTag } from '../ui/kit'
import { ReportButton } from '../ui/ReportButton'

const APPLICATION: Record<ApplicationStatus, [string, 'sun' | 'ok' | 'bad' | 'neutral']> = {
  envoyee: ['Envoyée', 'sun'],
  retenue: ['Retenue', 'ok'],
  refusee: ['Non retenue', 'bad'],
  retiree: ['Retirée', 'neutral'],
}
const price = (t: TrialView) => (t.cost === 0 ? 'Gratuit' : `${t.cost.toLocaleString('fr-FR')} FCFA`)

export function Essais() {
  const { me } = useApp()
  const manages = (me?.role === 'joueur' || me?.role === 'tuteur') && !me.suspended
  const scout = me?.role === 'recruteur' || me?.role === 'club'
  const { data: trials } = useQuery(() => api.trials.list(), [me?.id])
  const { data: applications = [] } = useQuery(async () => (manages ? api.trials.myApplications() : []), [me?.id, manages])
  const { act } = useApp()
  if (!trials) return <Loading />
  return (
    <Page title="Essais" intro="Publiés par des recruteurs et clubs vérifiés." action={scout && (me.verified ? <ButtonLink to="/essais/nouveau">Publier un essai</ButtonLink> : <ButtonLink look="plain" to="/compte">Faire vérifier mon compte pour publier</ButtonLink>)}>
      {applications.length > 0 && (
        <section className="mb-8 rounded-md bg-blue-pale p-4 sm:p-5">
          <h2 className="mb-2">{me?.role === 'tuteur' ? 'Candidatures de mes enfants' : 'Mes candidatures'}</h2>
          <ul>
            {applications.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-ink/10 py-2 first:border-0">
                <span className="min-w-0 flex-1 basis-56"><Link to={`/essais/${a.trialId}`} className="font-bold text-blue underline">{a.trialTitle}</Link> <span className="text-soft">{a.playerLabel}, {formatDate(a.trialDate)}</span></span>
                <Tag tone={APPLICATION[a.status][1]}>{APPLICATION[a.status][0]}</Tag>
                {a.status === 'envoyee' && <Button look="quiet" className="!px-0" onClick={() => void act(() => api.trials.withdraw(a.id), 'Candidature retirée.')}>Retirer</Button>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {trials.length === 0 ? <Empty title="Aucun essai à venir" /> : (
        <ul className="grid gap-4">
          {trials.map((t) => {
            const d = new Date(t.date)
            return (
              <li key={t.id}>
                <Link to={`/essais/${t.id}`} className="flex gap-4 rounded-md border border-line p-4 hover:border-blue">
                  <span className="flex size-16 shrink-0 flex-col items-center justify-center rounded-md bg-sun leading-none">
                    <strong className="font-display text-3xl font-extrabold">{d.getDate()}</strong>
                    <span className="text-[14px] font-semibold">{d.toLocaleDateString('fr-FR', { month: 'short' })}</span>
                  </span>
                  <span className="min-w-0">
                    <strong className="block font-display text-2xl font-extrabold leading-tight">{t.title}</strong>
                    <span className="block text-soft">{t.publisher.organisation}, {t.region}</span>
                    <span className="mt-2 flex flex-wrap gap-2">
                      <Tag>{t.ageMin} à {t.ageMax} ans</Tag><Tag tone={t.cost === 0 ? 'ok' : 'sun'}>{price(t)}</Tag>
                      {t.closed && <Tag>Clos</Tag>}{t.alerts.length > 0 && <Tag tone="bad">Alerte</Tag>}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Page>
  )
}

export function Essai() {
  const { id = '' } = useParams()
  const { me, act } = useApp()
  const { data: t, error } = useQuery(() => api.trials.get(id), [id, me?.id])
  if (error) return <Page title="Essai"><Empty title={error}><ButtonLink to="/essais">Voir les essais</ButtonLink></Empty></Page>
  if (!t) return <Loading />
  return (
    <Page title={t.title} intro={<span className="flex flex-wrap items-center gap-2">{t.publisher.name}, {t.publisher.organisation} <VerifiedTag verified={t.publisher.verified} /></span>}>
      <div className="grid gap-6">
        <AlertNotice alerts={t.alerts} what="Cette annonce" />
        <dl className="grid gap-x-6 gap-y-4 rounded-md bg-blue-pale p-5 sm:grid-cols-2">
          {[
            ['Date', formatDateTime(t.date)],
            ['Lieu', `${t.place} (${t.region})`],
            ['Âge', `${t.ageMin} à ${t.ageMax} ans`],
            ['Encadrement', `${plural(t.staff, 'adulte')}, ${t.firstAid ? 'premiers secours sur place' : 'sans secouriste'}`],
            ['Coût', t.cost === 0 ? 'Gratuit' : `${price(t)} : ${t.costDetails}`],
          ].map(([k, v]) => <div key={k}><dt className="text-soft">{k}</dt><dd className="text-lg font-bold">{v}</dd></div>)}
        </dl>
        <p className="max-w-2xl whitespace-pre-wrap text-lg">{t.description}</p>
        {t.cost > 0 && <Notice title="Essai payant">Ne payez que sur place, contre un reçu. Signalez toute somme demandée en plus.</Notice>}
        {t.candidates.map((c) => <Apply key={c.playerId} trial={t} candidate={c} />)}
        {t.isMine && <Received trial={t} />}
        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-4">
          {t.isMine && !t.closed && <Button look="plain" onClick={() => void act(() => api.trials.close(t.id), 'Candidatures closes.')}>Clore les candidatures</Button>}
          {!t.isMine && <ReportButton type="essai" id={t.id} label="Signaler cet essai" blockable />}
        </div>
      </div>
    </Page>
  )
}

function Apply({ trial, candidate: c }: { trial: TrialView; candidate: TrialView['candidates'][number] }) {
  const { act } = useApp()
  const [consent, setConsent] = useState(false)
  if (!c.allowed) return <p className="rounded-md border border-line p-4"><strong>{c.label} :</strong> {c.reason}</p>
  return (
    <form className="grid gap-3 rounded-md border-2 border-blue p-4" onSubmit={(e) => { e.preventDefault(); void act(() => api.trials.apply(trial.id, c.playerId, consent), 'Candidature envoyée.') }}>
      <h3>{c.isProtected ? `Inscrire ${c.label}` : 'Candidater'}</h3>
      {c.isProtected && (
        <>
          <p>L’organisateur verra son prénom et son profil protégé, jamais son nom ni vos coordonnées. La réponse vous sera adressée.</p>
          <Check required checked={consent} onChange={(e) => setConsent(e.target.checked)}>En tant que parent ou tuteur, j’accepte sa participation et je l’accompagnerai ou désignerai un adulte.</Check>
        </>
      )}
      <Button type="submit" className="justify-self-start">Envoyer la candidature</Button>
    </form>
  )
}

function Received({ trial }: { trial: TrialView }) {
  const { act } = useApp()
  const { data = [] } = useQuery(() => api.trials.received(trial.id), [trial.id])
  return (
    <Section title="Candidatures reçues">
      {data.length === 0 ? <p className="text-soft">Aucune candidature pour le moment.</p> : (
        <ul>
          {data.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-0">
              <span className="min-w-0 flex-1 basis-52"><Link to={`/joueurs/${a.playerId}`} className="font-bold text-blue underline">{a.playerLabel}</Link> <span className="block text-soft">{a.playerDetail}</span></span>
              {a.status === 'envoyee' ? (
                <><Button onClick={() => void act(() => api.trials.decide(a.id, true), 'Candidature retenue.')}>Retenir</Button><Button look="plain" onClick={() => void act(() => api.trials.decide(a.id, false), 'Réponse envoyée.')}>Ne pas retenir</Button></>
              ) : <Tag tone={APPLICATION[a.status][1]}>{APPLICATION[a.status][0]}</Tag>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

export function PublierEssai() {
  const { me, act } = useApp()
  const navigate = useNavigate()
  const [f, setF] = useState({ title: '', description: '', region: me?.region ?? 'Dakar', place: '', date: '', ageMin: '16', ageMax: '20', staff: '2', firstAid: false, cost: '0', costDetails: '' })
  const text = (key: 'title' | 'description' | 'place' | 'date' | 'ageMin' | 'ageMax' | 'staff' | 'cost' | 'costDetails') => ({ value: f[key], onChange: (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value }) })
  if (!me?.verified || (me.role !== 'recruteur' && me.role !== 'club')) return <Page title="Publier un essai"><Empty title="Il faut un compte recruteur ou club vérifié"><ButtonLink to="/compte">Voir mon compte</ButtonLink></Empty></Page>
  const minors = Number(f.ageMin) <= 18
  return (
    <Page title="Publier un essai">
      <form className="grid max-w-2xl gap-5" onSubmit={(e) => {
        e.preventDefault()
        const input: TrialInput = { ...f, ageMin: Number(f.ageMin), ageMax: Number(f.ageMax), staff: Number(f.staff), cost: Number(f.cost) }
        let id = ''
        void act(async () => { id = await api.trials.publish(input) }, 'Essai publié.').then((ok) => { if (ok) navigate(`/essais/${id}`) })
      }}>
        <Input label="Titre" required maxLength={100} {...text('title')} />
        <Area label="Déroulé" required maxLength={1500} {...text('description')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Lieu" required {...text('place')} />
          <Choice label="Région" value={f.region} options={REGIONS} onChange={(v) => v && setF({ ...f, region: v })} />
          <Input label="Date et heure" type="datetime-local" required {...text('date')} />
          <Input label="Adultes encadrants" type="number" min={1} required {...text('staff')} />
          <Input label="Âge minimum" type="number" min={8} required {...text('ageMin')} />
          <Input label="Âge maximum" type="number" min={8} required {...text('ageMax')} />
          <Input label="Coût en FCFA" type="number" min={0} required hint="0 si l’essai est gratuit." {...text('cost')} />
          {Number(f.cost) > 0 && <Input label="Ce que couvre ce coût" required {...text('costDetails')} />}
        </div>
        <Check checked={f.firstAid} onChange={(e) => setF({ ...f, firstAid: e.target.checked })}>Une personne formée aux premiers secours sera présente.</Check>
        {minors && <Notice title="Essai ouvert aux mineurs">Deux adultes encadrants et une personne formée aux premiers secours sont obligatoires. Seuls les parents peuvent inscrire leur enfant.</Notice>}
        <Button type="submit">Publier</Button>
      </form>
    </Page>
  )
}
