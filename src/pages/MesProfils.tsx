import { Link } from 'react-router-dom'
import { api } from '../data'
import { useApp, useQuery } from '../ui/hooks'
import { ButtonLink, Empty, Jersey, Loading, Notice, Page, Tag } from '../ui/kit'
import { plural } from '../ui/format'

export function MesProfils() {
  const { me } = useApp()
  const { data, error } = useQuery(() => api.players.mine(), [me?.id])
  if (error) return <Page title="Profils"><Empty title={error} /></Page>
  if (!data) return <Loading />
  const guardian = me?.role === 'tuteur'

  return (
    <Page
      title={guardian ? 'Mes enfants' : 'Mon profil'}
      intro={guardian ? 'Vous gérez ces profils. Les demandes des recruteurs arrivent chez vous, jamais chez votre enfant.' : undefined}
      action={guardian && <ButtonLink to="/profils/nouveau">Ajouter un enfant</ButtonLink>}
    >
      {data.length === 0 && (
        <Empty title={guardian ? 'Aucun profil pour le moment' : 'Ce compte n’a pas de profil de joueur'}>
          {guardian && 'Ajoutez votre enfant pour que des clubs vérifiés puissent le découvrir.'}
        </Empty>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {data.map((p) => {
          const pending = p.videos.filter((v) => !v.consent).length
          return (
            <li key={p.id}>
              <Link to={`/joueurs/${p.id}`} className="flex h-full gap-4 rounded-md border border-line p-4 hover:border-blue">
                <Jersey seed={p.id} className="size-20" />
                <div className="min-w-0">
                  <h2>{p.displayName}</h2>
                  <p className="text-soft">{p.position}, {p.age} ans en {new Date().getFullYear()}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Tag>{p.availability}</Tag>
                    {pending > 0 && <Tag tone="sun">{plural(pending, 'vidéo')} à autoriser</Tag>}
                  </div>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
      {guardian && <div className="mt-6"><Notice title="Ce que voient les recruteurs vérifiés">Le prénom, l’année de naissance, le poste, la région, les chiffres et les vidéos que vous autorisez. Jamais le nom, l’école, l’adresse ni le téléphone. Le nom du club n’est donné qu’au recruteur que vous acceptez.</Notice></div>}
    </Page>
  )
}
