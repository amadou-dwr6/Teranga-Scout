import { Page, Section } from '../ui/kit'
import { ReportButton } from '../ui/ReportButton'

const RULES = [
  ['Un parent aux commandes', 'Avant 18 ans, le profil est créé et géré par un parent ou tuteur. L’enfant n’a ni compte ni messagerie. L’année de ses 18 ans, il reste protégé.'],
  ['Aucun message à l’enfant', 'Chaque demande part au parent. Le club référent la reçoit en copie. L’échange s’ouvre seulement si le parent accepte.'],
  ['Des recruteurs contrôlés', 'Seuls les recruteurs et clubs vérifiés voient un profil de mineur. Les agents n’y ont pas accès.'],
  ['Des informations masquées', 'Le nom, l’école, l’adresse et le téléphone ne sont jamais montrés. Le nom du club reste caché jusqu’à l’accord du parent. La région est la seule indication de lieu.'],
  ['Des vidéos de jeu, avec accord', 'Une vidéo reste invisible sans l’accord du parent, qui peut le retirer. Aucun commentaire public.'],
  ['Pas de note, pas de classement', 'Un mineur n’est jamais noté. Les résultats de recherche suivent l’ordre alphabétique.'],
  ['Des accès enregistrés', 'Le parent voit qui a consulté le profil, et qui a essayé sans y être autorisé.'],
  ['Des alertes', 'Une demande d’argent, de passeport ou d’échange hors de l’application prévient le parent et l’administration.'],
] as const

export function Protection() {
  return (
    <Page title="Protection des mineurs" intro="Ces règles s’appliquent à tous les comptes, sans exception.">
      <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {RULES.map(([t, d]) => <li key={t} className="border-t-4 border-sun pt-3"><h2 className="!text-2xl">{t}</h2><p className="mt-1 text-soft">{d}</p></li>)}
      </ul>
      <div className="h-8" />
      <Section title="Un doute ?">
        <p className="mb-2 max-w-2xl">Un recruteur sérieux ne demande jamais d’argent pour un essai à l’étranger et ne garde jamais un passeport. Bloquez d’abord, posez les questions ensuite.</p>
        <ReportButton type="application" id="general" label="Signaler un problème" />
      </Section>
    </Page>
  )
}
