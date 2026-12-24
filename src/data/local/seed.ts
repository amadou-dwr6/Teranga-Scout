/**
 * Données entièrement fictives : joueurs, clubs, recruteurs et agents sont inventés.
 * Les dates sont calculées à partir d'aujourd'hui pour que la démo ne vieillisse pas.
 */
import { detectAlerts } from '../../domain/alerts'
import type {
  Account, Contact, Database, Foot, Player, Position, Region, Review, Role, StatLine, VerificationStatus, Video, VideoAction,
} from '../../domain/types'

export const DEMO = {
  admin: 'admin-1',
  tuteur: 'tuteur-1',
  tuteur2: 'tuteur-2',
  joueur: 'compte-joueur-1',
  recruteur: 'recruteur-1',
  recruteurSuspect: 'recruteur-2',
  recruteurNonVerifie: 'recruteur-3',
  club: 'club-1',
  club2: 'club-2',
  clubEnAttente: 'club-3',
  agent: 'agent-1',
  mineur: 'joueur-m1',
  mineure: 'joueur-m2',
  mineur2: 'joueur-m3',
  majeur: 'joueur-a1',
} as const

export function createSeed(now: Date): Database {
  const year = now.getFullYear()
  const day = (n: number, hour = 10) => {
    const d = new Date(now)
    d.setDate(d.getDate() + n)
    d.setHours(hour, 0, 0, 0)
    return d.toISOString()
  }
  const season = (back: number) => `${year - back - 1}-${year - back}`

  const account = (
    id: string, role: Role, name: string, region: Region,
    organisation: string | null = null, verification: VerificationStatus = 'non_demandee', licence: string | null = null,
  ): Account => ({ id, role, name, region, organisation, verification, licence, suspended: false, createdAt: day(-90) })

  const accounts: Account[] = [
    account(DEMO.tuteur, 'tuteur', 'Fatou Thiandoum', 'Thiès'),
    account(DEMO.tuteur2, 'tuteur', 'Cheikh Oumar Mbengue', 'Saint-Louis'),
    account(DEMO.joueur, 'joueur', 'Souleymane Tine', 'Dakar'),
    account(DEMO.recruteur, 'recruteur', 'Karim Belval', 'Dakar', 'Passerelle Foot', 'verifiee', 'REC-20418'),
    account(DEMO.recruteurSuspect, 'recruteur', 'Victor Sandoval', 'Dakar', 'Global Star Management', 'verifiee', 'REC-20977'),
    account(DEMO.recruteurNonVerifie, 'recruteur', 'Julien Marchetti', 'Thiès', 'Horizon Talents', 'en_attente', 'REC-31002'),
    account(DEMO.club, 'club', 'Mame Coumba Sylla', 'Thiès', 'Académie Baobab', 'verifiee', 'CLB-1107'),
    account(DEMO.club2, 'club', 'Alioune Badara Kandji', 'Dakar', 'Étoile de la Corniche', 'verifiee', 'CLB-1032'),
    account(DEMO.clubEnAttente, 'club', 'Rokhaya Gningue', 'Saint-Louis', 'AS Quai du Fleuve', 'en_attente', 'CLB-1390'),
    account(DEMO.agent, 'agent', 'Bineta Kassé', 'Dakar', 'Cabinet Kassé Sport', 'verifiee', 'AGT-0551'),
    account('agent-2', 'agent', 'Rémi Duvalon', 'Dakar', 'RD Conseil', 'verifiee', 'AGT-0612'),
    account('agent-3', 'agent', 'Seydou Faty', 'Ziguinchor', 'Casamance Sport Conseil', 'non_demandee'),
    account(DEMO.admin, 'admin', 'Awa Diagne', 'Dakar'),
  ]

  let n = 0
  const uid = (prefix: string) => `${prefix}-s${++n}`

  const video = (action: VideoAction, addedBy: string, consent = true, context: Video['context'] = 'match'): Video => ({
    id: uid('video'), action, context, year: year - 1, consent, addedBy,
  })
  const stat = (
    back: number, matches: number, goals: number, assists: number, saves: number, clubId: string | null, confirmed: boolean,
  ): StatLine => ({
    id: uid('stat'), season: season(back), matches, goals, assists, saves, clubId, confirmedAt: confirmed ? day(-40) : null,
  })

  interface Extra {
    foot?: Foot
    bio?: string
    clubId?: string | null
    availability?: Player['availability']
    career?: [Player['career'][number]['kind'], string, number, number | null][]
    stats?: StatLine[]
    videos?: Video[]
    school?: string
    address?: string
    phone?: string
  }
  const player = (
    id: string, ownerId: string, guardian: boolean, firstName: string, lastName: string, age: number,
    position: Position, region: Region, x: Extra,
  ): Player => ({
    id, ownerId, managedByGuardian: guardian, firstName, lastName, birthYear: year - age, position, region,
    foot: x.foot ?? 'droit', availability: x.availability ?? 'Disponible', bio: x.bio ?? '',
    school: x.school ?? '', address: x.address ?? '', phone: x.phone ?? '', clubId: x.clubId ?? null,
    career: (x.career ?? []).map(([kind, name, from, to]) => ({ id: uid('etape'), kind, name, from: year - from, to: to === null ? null : year - to })),
    stats: x.stats ?? [], videos: x.videos ?? [], createdAt: day(-80),
  })

  const adult = (
    i: number, firstName: string, lastName: string, age: number, position: Position, region: Region, x: Extra,
  ): Player => {
    const ownerId = `compte-joueur-${i}`
    if (i > 1) accounts.splice(-1, 0, account(ownerId, 'joueur', `${firstName} ${lastName}`, region))
    return player(`joueur-a${i}`, ownerId, false, firstName, lastName, age, position, region, x)
  }

  const { club, club2, tuteur, tuteur2 } = DEMO
  const own = (i: number) => `compte-joueur-${i}`

  const players: Player[] = [
    player(DEMO.mineur, tuteur, true, 'Ibrahima', 'Thiandoum', 16, 'Ailier', 'Thiès', {
      foot: 'gauche', clubId: club, school: 'Collège des Manguiers', address: 'Quartier Grand Standing, villa 14', phone: '77 555 01 42',
      career: [['club', 'Académie Baobab', 2, null], ['école', 'Collège des Manguiers', 4, 2]],
      stats: [stat(0, 21, 9, 7, 0, club, true), stat(1, 16, 5, 4, 0, null, false)],
      videos: [video('but', tuteur), video('passe', tuteur), video('défense', club, false, 'entraînement')],
    }),
    player(DEMO.mineure, tuteur, true, 'Aminata', 'Thiandoum', 14, 'Milieu offensif', 'Thiès', {
      foot: 'les deux', clubId: club, school: 'Collège des Manguiers',
      career: [['école', 'Collège des Manguiers', 2, null]],
      stats: [stat(0, 12, 4, 8, 0, club, false)], videos: [video('passe', tuteur)],
    }),
    player(DEMO.mineur2, tuteur2, true, 'Ousmane', 'Mbengue', 17, 'Gardien', 'Saint-Louis', {
      clubId: club2, school: 'Lycée du Pont', availability: 'En club, à l’écoute',
      career: [['club', 'Étoile de la Corniche', 1, null], ['club', 'AS Quai du Fleuve', 3, 1]],
      stats: [stat(0, 24, 0, 1, 78, club2, true)], videos: [video('arrêt', tuteur2), video('arrêt', tuteur2, true, 'entraînement')],
    }),
    adult(1, 'Souleymane', 'Tine', 22, 'Avant-centre', 'Dakar', {
      clubId: club2, bio: 'Attaquant de profondeur, à l’aise dos au but. Je cherche un club professionnel pour la prochaine saison.',
      phone: '77 555 01 77', address: 'Médina, rue 22',
      career: [['club', 'Étoile de la Corniche', 3, null], ['club', 'Académie Baobab', 6, 3]],
      stats: [stat(0, 28, 17, 5, 0, club2, true), stat(1, 25, 11, 6, 0, club2, false)],
      videos: [video('but', own(1)), video('passe', own(1))],
    }),
    adult(2, 'Ndiaga', 'Thioub', 20, 'Milieu défensif', 'Dakar', {
      clubId: club2, bio: 'Récupérateur, bonne lecture du jeu.', career: [['club', 'Étoile de la Corniche', 2, null]],
      stats: [stat(0, 26, 2, 4, 0, club2, true)], videos: [video('défense', own(2)), video('passe', own(2))],
    }),
    adult(3, 'Fallou', 'Kandé', 24, 'Défenseur central', 'Ziguinchor', {
      foot: 'gauche', bio: 'Central gaucher, relance propre.', career: [['club', 'Racing Kassa', 5, null]],
      stats: [stat(0, 30, 3, 1, 0, null, false)], videos: [video('défense', own(3))],
    }),
    adult(4, 'Coumba', 'Thiaré', 21, 'Ailier', 'Saint-Louis', {
      foot: 'les deux', bio: 'Vitesse et percussion, internationale universitaire.', availability: 'En club, à l’écoute',
      career: [['club', 'AS Quai du Fleuve', 4, null]], stats: [stat(0, 22, 12, 10, 0, null, false)],
      videos: [video('but', own(4)), video('passe', own(4))],
    }),
    adult(5, 'Assane', 'Diémé', 19, 'Latéral', 'Kaolack', {
      bio: 'Latéral offensif, gros volume de course.', career: [['club', 'Jeunesse du Saloum', 3, null]],
      stats: [stat(0, 23, 1, 9, 0, null, false)], videos: [video('passe', own(5))],
    }),
    adult(6, 'Yankhoba', 'Seydi', 26, 'Gardien', 'Tambacounda', {
      bio: 'Gardien expérimenté, bon jeu au pied.', availability: 'Indisponible',
      career: [['club', 'Union du Niokolo', 7, null]], stats: [stat(0, 27, 0, 0, 91, null, false)], videos: [video('arrêt', own(6))],
    }),
    adult(7, 'Ndèye Sira', 'Badji', 23, 'Milieu offensif', 'Ziguinchor', {
      foot: 'gauche', bio: 'Meneuse de jeu, frappeuse de coups francs.', career: [['club', 'Racing Kassa', 4, null]],
      stats: [stat(0, 20, 8, 13, 0, null, false)], videos: [video('but', own(7)), video('passe', own(7))],
    }),
  ]

  const contacts: Contact[] = []
  const contact = (
    fromId: string, playerId: string, status: Contact['status'], age: number, messages: ['from' | 'to', string][],
  ): string => {
    const p = players.find((x) => x.id === playerId)!
    const id = uid('demande')
    contacts.push({
      id, fromId, toId: p.ownerId, playerId, ccClubId: p.managedByGuardian ? p.clubId : null, status,
      createdAt: day(-age), decidedAt: status === 'en_attente' ? null : day(-age + 1),
      messages: messages.map(([who, text], i) => ({
        id: uid('message'), authorId: who === 'from' ? fromId : p.ownerId, text, at: day(-age + i, 11 + i),
        alerts: who === 'from' ? detectAlerts(text) : [],
      })),
    })
    return id
  }

  const suspect = contact(DEMO.recruteurSuspect, DEMO.mineur, 'en_attente', 2, [
    ['from', 'Bonjour, un grand club européen veut votre fils. Il faut régler 150 000 FCFA de frais de dossier avant vendredi et m’envoyer son passeport sur WhatsApp.'],
  ])
  contact(DEMO.recruteur, DEMO.mineur2, 'acceptee', 20, [
    ['from', 'Bonjour, j’ai suivi deux matchs de votre fils et j’aimerais vous présenter notre programme de suivi, en présence de son club.'],
    ['to', 'Bonjour, merci. Nous pouvons en parler samedi au club, avec son entraîneur.'],
  ])
  contact(DEMO.club, DEMO.majeur, 'en_attente', 1, [
    ['from', 'Bonjour Souleymane, nous cherchons un avant-centre pour la reprise. Seriez-vous disponible pour une semaine d’entraînement avec le groupe ?'],
  ])

  const reviews: Review[] = []
  const review = (agentId: string, i: number, scores: [number, number, number], comment: string, reply: string | null = null) => {
    const contactId = contact(agentId, `joueur-a${i}`, 'acceptee', 60 - i, [['from', 'Bonjour, je souhaite vous présenter ma façon de travailler.']])
    reviews.push({
      id: uid('avis'), contactId, authorId: own(i), agentId, clarity: scores[0], respect: scores[1], promises: scores[2],
      comment, reply, removed: false, at: day(-30 + i),
    })
  }
  const a1 = DEMO.agent
  review(a1, 2, [5, 5, 4], 'Contrat expliqué ligne par ligne, rien de caché.')
  review(a1, 3, [4, 5, 4], 'Toujours joignable, réponses honnêtes.', 'Merci Fallou, je reste à votre écoute pour la suite.')
  review(a1, 4, [5, 5, 5], 'M’a déconseillé une offre qui ne me convenait pas.')
  review(a1, 5, [4, 4, 4], 'Sérieuse. Un peu lente à répondre en période de mercato.')
  review(a1, 6, [5, 5, 4], 'Respectueuse et claire.')
  review(a1, 7, [4, 5, 5], 'Les engagements pris ont été tenus.')
  review('agent-2', 2, [3, 4, 2], 'Deux essais annoncés, un seul a eu lieu.', 'Le second essai a été annulé par le club. J’aurais dû vous prévenir plus tôt.')
  review('agent-2', 3, [4, 4, 3], 'Correct dans l’ensemble.')
  review('agent-2', 4, [3, 3, 3], 'Commission floue au début, clarifiée ensuite.')
  review('agent-2', 5, [4, 4, 4], 'Bon contact.')
  review('agent-2', 7, [3, 4, 3], 'Peu de nouvelles pendant un mois.')
  review('agent-3', 3, [5, 5, 5], 'Très disponible.')
  review('agent-3', 7, [5, 4, 5], 'Il connaît bien les clubs de la région.')
  // Mise en relation confirmée sans avis : Souleymane peut en déposer un.
  contact('agent-3', DEMO.majeur, 'acceptee', 12, [
    ['from', 'Bonjour Souleymane, je travaille avec plusieurs clubs du sud. Parlons de vos objectifs quand vous voulez.'],
    ['to', 'Bonjour, avec plaisir.'],
  ])

  const trials: Database['trials'] = [
    {
      id: 'essai-1', publisherId: club, title: 'Journée de détection, 15 à 18 ans', region: 'Thiès', place: 'Terrain de l’Académie Baobab, Thiès',
      description: 'Matin : ateliers techniques. Après-midi : matchs à onze. Un parent peut rester toute la journée. Repas fourni.',
      date: day(24, 9), ageMin: 15, ageMax: 18, staff: 6, firstAid: true, cost: 0, costDetails: '', closed: false, alerts: [], createdAt: day(-5),
    },
    {
      id: 'essai-2', publisherId: club2, title: 'Essai senior, tous postes', region: 'Dakar', place: 'Stade de la Corniche, Dakar',
      description: 'Deux séances d’entraînement et un match d’opposition devant l’équipe technique.',
      date: day(15, 16), ageMin: 19, ageMax: 28, staff: 4, firstAid: true, cost: 2000, costDetails: 'Location du terrain et eau', closed: false, alerts: [], createdAt: day(-8),
    },
    {
      id: 'essai-3', publisherId: DEMO.recruteur, title: 'Détection gardiens et gardiennes', region: 'Saint-Louis', place: 'Stade municipal, Saint-Louis',
      description: 'Séance spécifique gardien avec deux entraîneurs spécialisés. Retour écrit envoyé à chaque participant.',
      date: day(38, 10), ageMin: 16, ageMax: 23, staff: 3, firstAid: true, cost: 0, costDetails: '', closed: false, alerts: [], createdAt: day(-3),
    },
  ]

  return {
    accounts, players, contacts, reviews, trials,
    observations: [
      {
        id: 'observation-1', authorId: DEMO.recruteur, playerId: DEMO.majeur, videoId: players.find((p) => p.id === DEMO.majeur)!.videos[0]!.id,
        strengths: ['Appels de balle', 'Finition'], toWork: ['Pied faible'], note: 'Départ dans le dos du défenseur, frappe croisée sans contrôle.',
        decision: 'à suivre', at: day(-6),
      },
    ],
    videoViews: [],
    favorites: [
      { byId: DEMO.recruteur, playerId: DEMO.majeur },
      { byId: DEMO.recruteur, playerId: 'joueur-a4' },
    ],
    applications: [
      { id: 'candidature-1', trialId: 'essai-2', playerId: 'joueur-a2', status: 'envoyee', at: day(-4) },
      { id: 'candidature-2', trialId: 'essai-3', playerId: DEMO.mineur2, status: 'envoyee', at: day(-2) },
    ],
    reports: [
      {
        id: 'signalement-1', reporterId: null, automatic: true, targetType: 'demande', targetId: suspect, accountId: DEMO.recruteurSuspect,
        reason: 'Demande d’argent', status: 'nouveau', outcome: null, at: day(-2),
        details: 'Détection automatique : demande d’argent, demande de passeport ou de papiers d’identité, invitation à échanger hors de l’application.',
      },
    ],
    blocks: [],
    accessLogs: [
      { id: 'acces-1', viewerId: DEMO.recruteurSuspect, playerId: DEMO.mineur, action: 'profil consulté', at: day(-2, 9) },
      { id: 'acces-2', viewerId: DEMO.recruteurSuspect, playerId: DEMO.mineur, action: 'demande envoyée', at: day(-2, 11) },
      { id: 'acces-3', viewerId: DEMO.recruteurNonVerifie, playerId: DEMO.mineur, action: 'accès refusé', at: day(-1, 15) },
      { id: 'acces-4', viewerId: DEMO.recruteur, playerId: DEMO.mineur2, action: 'profil consulté', at: day(-20) },
    ],
    adminLogs: [],
  }
}
