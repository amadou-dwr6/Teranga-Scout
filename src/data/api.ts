/**
 * Contrat entre l'interface et les données. L'interface n'importe que ce fichier et `./index`.
 * Règle d'or : aucune méthode ne reçoit l'identité de l'appelant. C'est l'implémentation
 * (stockage local ici, session côté serveur demain) qui sait qui est connecté.
 */
import type {
  AccessAction, AlertKind, Availability, ContactStatus, Foot, Position, Region, Role, StatLine,
  VerificationStatus, Video, VideoAction,
} from '../domain/types'

/** Refus d'une règle ou saisie invalide. Le message est affichable tel quel. */
export class RuleError extends Error {
  override name = 'RuleError'
}

/* ---------- Session ---------- */

export interface AccountView {
  id: string
  role: Role
  name: string
  organisation: string | null
  region: Region
  verified: boolean
}

export interface MeView extends AccountView {
  verification: VerificationStatus
  licence: string | null
  suspended: boolean
  createdAt: string
}

export interface RegisterInput {
  role: Exclude<Role, 'admin'>
  firstName: string
  lastName: string
  region: Region
  organisation?: string
  birthYear?: number
}

export interface SessionApi {
  me(): Promise<MeView | null>
  /** Démo uniquement : liste des comptes proposés par le sélecteur de rôle. */
  demoAccounts(): Promise<MeView[]>
  /** Démo uniquement : remplace une vraie connexion. */
  switchTo(accountId: string | null): Promise<void>
  register(input: RegisterInput): Promise<void>
  /** Démo uniquement : remet les données fictives d'origine. */
  reset(): Promise<void>
}

/* ---------- Joueurs ---------- */

export interface StatView extends Omit<StatLine, 'clubId' | 'confirmedAt'> {
  confirmed: boolean
  /** Nom du club, masqué pour un profil protégé. */
  confirmedBy: string | null
  pendingClub: boolean
}

export interface VideoView extends Omit<Video, 'addedBy'> {
  proposedByClub: boolean
}

export interface PrivateDetails {
  firstName: string
  lastName: string
  school: string
  address: string
  phone: string
  clubId: string | null
}

/** Ce que l'interface peut montrer. Les données sensibles n'existent que dans `private`, réservé au responsable. */
export interface PlayerView {
  id: string
  displayName: string
  isProtected: boolean
  birthYear: number
  age: number
  position: Position
  foot: Foot
  region: Region
  availability: Availability
  bio: string | null
  club: string | null
  career: { id: string; label: string; from: number; to: number | null }[]
  stats: StatView[]
  videos: VideoView[]
  isOwner: boolean
  isReferentClub: boolean
  private: PrivateDetails | null
  contact: { allowed: boolean; reason: string | null; contactId: string | null; status: ContactStatus | null }
}

export interface SearchFilters {
  position?: Position
  foot?: Foot
  region?: Region
  ageMin?: number
  ageMax?: number
  availability?: Availability
}

export interface SearchResult {
  players: PlayerView[]
  /** Vrai si le compte n'a pas accès aux profils protégés. */
  minorsExcluded: boolean
}

export interface PlayerInput {
  firstName: string
  lastName: string
  position: Position
  foot: Foot
  region: Region
  availability: Availability
  bio: string
  school: string
  address: string
  phone: string
  clubId: string | null
}

export interface MinorInput extends PlayerInput {
  birthYear: number
  guardianCertified: boolean
}

export interface StatInput {
  season: string
  matches: number
  goals: number
  assists: number
  saves: number
  askConfirmation: boolean
}

export interface AccessLogView {
  id: string
  viewer: string
  viewerDetail: string
  playerLabel: string
  action: AccessAction
  at: string
}

export interface PlayersApi {
  search(filters: SearchFilters): Promise<SearchResult>
  get(id: string): Promise<PlayerView>
  mine(): Promise<PlayerView[]>
  verifiedClubs(): Promise<{ id: string; name: string }[]>
  createMinor(input: MinorInput): Promise<string>
  update(id: string, input: PlayerInput): Promise<void>
  addCareer(id: string, entry: { kind: 'club' | 'école'; name: string; from: number; to: number | null }): Promise<void>
  removeCareer(id: string, entryId: string): Promise<void>
  addVideo(id: string, input: { action: VideoAction; context: Video['context']; year: number; gameOnly: boolean; consent: boolean }): Promise<void>
  setVideoConsent(id: string, videoId: string, consent: boolean): Promise<void>
  removeVideo(id: string, videoId: string): Promise<void>
  addStat(id: string, input: StatInput): Promise<void>
  removeStat(id: string, statId: string): Promise<void>
  /** Qui a consulté ce profil. Réservé à son responsable. */
  accessLog(id: string): Promise<AccessLogView[]>
  /** Lignes que le club connecté doit confirmer. */
  statsToConfirm(): Promise<{ playerId: string; playerLabel: string; stat: StatView }[]>
  answerStat(playerId: string, statId: string, confirm: boolean): Promise<void>
  /** Joueurs dont le club connecté est le club actuel ou référent. */
  ofMyClub(): Promise<PlayerView[]>
}

/* ---------- Demandes de contact ---------- */

export interface MessageView {
  id: string
  author: string
  mine: boolean
  text: string
  at: string
  /** Vide pour l'auteur du message : l'expéditeur suspect n'est pas prévenu. */
  alerts: AlertKind[]
}

export interface ContactView {
  id: string
  playerId: string
  playerLabel: string
  aboutMinor: boolean
  status: ContactStatus
  createdAt: string
  side: 'recue' | 'envoyee' | 'copie' | 'administration'
  from: AccountView
  /** « Parent ou tuteur » pour un mineur : le nom du parent révélerait celui de l'enfant. */
  toLabel: string
  ccClub: string | null
  messages: MessageView[]
  canWrite: { allowed: boolean; reason: string | null }
}

export interface ContactsApi {
  send(playerId: string, message: string): Promise<string>
  list(): Promise<ContactView[]>
  get(id: string): Promise<ContactView>
  decide(id: string, accept: boolean): Promise<void>
  close(id: string): Promise<void>
  write(id: string, text: string): Promise<void>
}

export interface TerangaApi {
  session: SessionApi
  players: PlayersApi
  contacts: ContactsApi
  /** Prévient l'interface qu'il faut relire les données. */
  subscribe(listener: () => void): () => void
}
