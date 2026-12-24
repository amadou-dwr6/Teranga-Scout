import { PitchScene } from '../ui/PitchScene'
import { Button, ButtonLink } from '../ui/kit'
import { RolePicker } from '../ui/Layout'
import { HOME } from '../ui/format'
import { useApp } from '../ui/hooks'

const STEPS = [
  ['Le profil', 'Le joueur majeur crée son profil. Celui d’un mineur est créé et géré par son parent ou tuteur.'],
  ['La recherche', 'Recruteurs et clubs filtrent par poste, âge, région et pied fort. Les mineurs n’apparaissent qu’aux comptes vérifiés.'],
  ['La demande', 'Pour un mineur, elle part au parent, avec le club en copie. Aucun message ne va à l’enfant.'],
  ['L’accord', 'L’échange s’ouvre si le parent accepte. Il peut l’arrêter, signaler ou bloquer à tout moment.'],
] as const

export function Accueil() {
  const { me } = useApp()
  return (
    <>
      <section className="relative isolate overflow-hidden bg-sand">
        <PitchScene action="but" seed="accueil" loop controls={false} className="h-60 sm:absolute sm:inset-0 sm:-z-10 sm:h-auto" />
        <div className="wrap sm:py-20">
          <div className="-mx-4 bg-blue px-4 py-7 text-white sm:mx-0 sm:max-w-md sm:rounded-md sm:p-8">
            <h1>Les footballeurs du Sénégal face aux bons recruteurs</h1>
            <p className="mt-3">Profils, vidéos de jeu et essais. Pour un mineur, tout passe par son parent.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {me
                ? <ButtonLink look="sun" to={HOME[me.role]}>Continuer</ButtonLink>
                : <Button look="sun" onClick={() => document.getElementById('roles')?.scrollIntoView({ behavior: 'smooth' })}>Essayer la démo</Button>}
            </div>
          </div>
        </div>
      </section>

      <section className="wrap py-10">
        <h2>De la vidéo au rendez-vous</h2>
        <ol className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text]) => (
            <li key={title} className="border-t-4 border-sun pt-3">
              <h3>{title}</h3>
              <p className="mt-1 text-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="roles" className="bg-blue-pale">
        <div className="wrap grid gap-6 py-10 md:grid-cols-[1fr_1.3fr]">
          <div>
            <h2>Choisissez un rôle</h2>
            <p className="mt-2 max-w-sm text-soft">La démo n’a pas de mot de passe. Changez de rôle à tout moment avec le bouton jaune en haut de l’écran. Ouvrez deux onglets pour jouer un recruteur et un parent en même temps.</p>
          </div>
          <div className="rounded-md bg-white p-4 sm:p-6"><RolePicker /></div>
        </div>
      </section>
    </>
  )
}
