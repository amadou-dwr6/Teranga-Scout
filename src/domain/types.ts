/** Données telles qu'un serveur les stockerait. L'interface ne les reçoit jamais telles quelles. */

export const POSITIONS = [
  'Gardien',
  'Défenseur central',
  'Latéral',
  'Milieu défensif',
  'Milieu offensif',
  'Ailier',
  'Avant-centre',
] as const
export type Position = (typeof POSITIONS)[number]

export const FEET = ['droit', 'gauche', 'les deux'] as const
export type Foot = (typeof FEET)[number]

export const REGIONS = [
  'Dakar', 'Diourbel', 'Fatick', 'Kaffrine', 'Kaolack', 'Kédougou', 'Kolda',
  'Louga', 'Matam', 'Saint-Louis', 'Sédhiou', 'Tambacounda', 'Thiès', 'Ziguinchor',
] as const
export type Region = (typeof REGIONS)[number]

export const AVAILABILITIES = ['Disponible', 'En club, à l’écoute', 'Indisponible'] as const
export type Availability = (typeof AVAILABILITIES)[number]

export const VIDEO_ACTIONS = ['but', 'passe', 'défense', 'arrêt'] as const
export type VideoAction = (typeof VIDEO_ACTIONS)[number]

export type Role = 'joueur' | 'tuteur' | 'recruteur' | 'club' | 'agent' | 'admin'

export type VerificationStatus = 'non_demandee' | 'en_attente' | 'verifiee' | 'refusee'

export interface Account {
  id: string
  role: Role
  name: string
  region: Region
  /** Structure représentée, pour les recruteurs, clubs et agents. */
  organisation: string | null
  verification: VerificationStatus
  /** Numéro de licence ou d'affiliation fourni pour le contrôle. */
  licence: string | null
  suspended: boolean
  createdAt: string
}

export interface CareerEntry {
  id: string
  kind: 'club' | 'école'
  name: string
  from: number
  to: number | null
}

export interface StatLine {
  id: string
  season: string
  matches: number
  goals: number
  assists: number
  saves: number
  /** Club sollicité pour confirmer ces chiffres. */
  clubId: string | null
  confirmedAt: string | null
}

export interface Video {
  id: string
  action: VideoAction
  context: 'match' | 'entraînement'
  year: number
  /** Accord du joueur majeur ou du tuteur. Sans lui, personne d'autre ne voit la vidéo. */
  consent: boolean
  addedBy: string
}

export interface Player {
  id: string
  /** Compte qui gère le profil : le joueur majeur, ou le parent / tuteur. */
  ownerId: string
  /** Vrai tant qu'un tuteur gère le profil, même après la majorité. */
  managedByGuardian: boolean
  firstName: string
  lastName: string
  birthYear: number
  position: Position
  foot: Foot
  region: Region
  availability: Availability
  /** Présentation libre, jamais montrée pour un profil protégé. */
  bio: string
  school: string
  address: string
  phone: string
  /** Club actuel. Pour un mineur : club référent, en copie de chaque demande. */
  clubId: string | null
  career: CareerEntry[]
  stats: StatLine[]
  videos: Video[]
  createdAt: string
}

export type AlertKind = 'argent' | 'passeport' | 'hors_application'

export interface Message {
  id: string
  authorId: string
  text: string
  at: string
  alerts: AlertKind[]
}

export type ContactStatus = 'en_attente' | 'acceptee' | 'refusee' | 'close'

export interface Contact {
  id: string
  fromId: string
  /** Toujours un adulte : le joueur majeur ou le tuteur. */
  toId: string
  playerId: string
  /** Club en copie, obligatoire pour un profil protégé. */
  ccClubId: string | null
  status: ContactStatus
  messages: Message[]
  createdAt: string
  decidedAt: string | null
}

export interface Observation {
  id: string
  authorId: string
  playerId: string
  videoId: string
  strengths: string[]
  toWork: string[]
  note: string
  decision: 'à suivre' | 'à revoir' | 'sans suite'
  at: string
}

export interface Trial {
  id: string
  publisherId: string
  title: string
  description: string
  region: Region
  place: string
  date: string
  ageMin: number
  ageMax: number
  /** Nombre d'adultes encadrants. */
  staff: number
  firstAid: boolean
  /** Coût en francs CFA, 0 si gratuit. */
  cost: number
  costDetails: string
  closed: boolean
  alerts: AlertKind[]
  createdAt: string
}

export type ApplicationStatus = 'envoyee' | 'retenue' | 'refusee' | 'retiree'

export interface Application {
  id: string
  trialId: string
  playerId: string
  status: ApplicationStatus
  at: string
}

export interface Review {
  id: string
  contactId: string
  authorId: string
  agentId: string
  clarity: number
  respect: number
  promises: number
  comment: string
  reply: string | null
  removed: boolean
  at: string
}

export type ReportTarget = 'compte' | 'joueur' | 'video' | 'essai' | 'avis' | 'demande' | 'application'

export const REPORT_REASONS = [
  'Demande d’argent',
  'Demande de passeport ou de papiers',
  'Échange hors de l’application',
  'Comportement déplacé',
  'Fausse identité',
  'Contenu qui expose un mineur',
  'Autre',
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

export interface Report {
  id: string
  /** null : signalement automatique ou visiteur non connecté. */
  reporterId: string | null
  automatic: boolean
  targetType: ReportTarget
  targetId: string
  /** Compte responsable du contenu signalé. */
  accountId: string | null
  reason: ReportReason
  details: string
  status: 'nouveau' | 'classe' | 'traite'
  outcome: string | null
  at: string
}

export interface Block {
  byId: string
  blockedId: string
  at: string
}

export type AccessAction =
  | 'profil consulté'
  | 'accès refusé'
  | 'vidéo regardée'
  | 'comparaison'
  | 'demande envoyée'
  | 'candidature consultée'

export interface AccessLog {
  id: string
  viewerId: string
  playerId: string
  action: AccessAction
  at: string
}

export interface AdminLog {
  id: string
  adminId: string
  text: string
  at: string
}

export interface Database {
  accounts: Account[]
  players: Player[]
  contacts: Contact[]
  observations: Observation[]
  favorites: { byId: string; playerId: string }[]
  /** Vidéos lues jusqu'au bout. */
  videoViews: { byId: string; videoId: string }[]
  trials: Trial[]
  applications: Application[]
  reviews: Review[]
  reports: Report[]
  blocks: Block[]
  accessLogs: AccessLog[]
  adminLogs: AdminLog[]
}
