import { Check as CheckIcon } from 'lucide-react'
import { PitchScene } from '../ui/PitchScene'
import { Button, ButtonLink, Jersey, Tag } from '../ui/kit'
import { RolePicker } from '../ui/Layout'

const STEPS = [
  ['Le profil', 'Le joueur majeur crée son profil. Celui d’un mineur est créé et géré par son parent ou tuteur.'],
  ['La recherche', 'Recruteurs et clubs filtrent par poste, âge, région et pied fort. Les mineurs n’apparaissent qu’aux comptes vérifiés.'],
  ['La demande', 'Pour un mineur, elle part au parent, avec le club en copie. Aucun message ne va à l’enfant.'],
  ['L’accord', 'L’échange s’ouvre si le parent accepte. Il peut l’arrêter, signaler ou bloquer à tout moment.'],
] as const

export function Accueil() {
  return (
    <>
      <section className="bg-white">
        <div className="wrap grid items-center gap-8 py-8 sm:py-14 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:py-20">
          <div>
            <h1 className="!text-[clamp(2.1rem,6vw,3.4rem)] !leading-[1.08]">Le réseau des footballeurs du Sénégal</h1>
            <p className="mt-4 max-w-md text-lg text-soft">Montrez votre jeu, trouvez un essai, échangez avec des clubs vérifiés. Pour un mineur, tout passe par son parent.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={() => document.getElementById('roles')?.scrollIntoView({ behavior: 'smooth' })}>Essayer la démo</Button>
              <ButtonLink look="plain" to="/inscription">Créer un compte</ButtonLink>
            </div>
          </div>
          <div className="relative pb-10">
            <PitchScene action="but" seed="accueil" loop controls={false} className="aspect-[4/3] rounded-3xl" />
            <div className="card absolute bottom-0 left-3 right-3 flex items-center gap-3 p-4 shadow-xl sm:left-6 sm:right-auto sm:w-96">
              <Jersey seed="joueur-m1" />
              <div className="min-w-0 flex-1"><p className="font-bold leading-tight">Ibrahima, ailier</p><p className="text-sm text-soft">Demande acceptée par son parent</p></div>
              <Tag tone="ok"><CheckIcon size={15} aria-hidden /> Accord</Tag>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap py-10">
        <h2 className="!text-2xl">De la vidéo au rendez-vous</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text]) => (
            <li key={title} className="card p-5">
              <h3>{title}</h3>
              <p className="mt-1 text-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="roles" className="wrap grid gap-6 pb-10 md:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="!text-2xl">Choisissez un rôle</h2>
          <p className="mt-2 max-w-sm text-soft">La démo n’a pas de mot de passe. Changez de rôle à tout moment avec le bouton en haut à droite. Ouvrez deux onglets pour jouer un recruteur et un parent en même temps.</p>
        </div>
        <div className="card px-4 pb-4 sm:px-6"><RolePicker /></div>
      </section>
    </>
  )
}
