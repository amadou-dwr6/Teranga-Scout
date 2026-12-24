import { RuleError, type AccountView, type MeView, type PlayerView } from '../api'
import { ageThisYear, isProtected } from '../../domain/age'
import { canContact, canViewVideo, type Decision } from '../../domain/rules'
import type { AccessAction, Account, Database, Player } from '../../domain/types'
import type { KeyValue, Store } from './store'

const SESSION_KEY = 'teranga-scout:session'
/** Rouvrir la même page dans ce délai ne crée pas une nouvelle ligne de journal. */
const LOG_WINDOW_MS = 10 * 60 * 1000

/** Ce que partagent tous les modules : la base, l'heure et le compte connecté. */
export class Context {
  constructor(
    readonly store: Store,
    private session: KeyValue,
    readonly now: () => Date,
  ) {}

  viewerId(): string | null {
    return this.session.getItem(SESSION_KEY)
  }

  setViewer(id: string | null): void {
    if (id) this.session.setItem(SESSION_KEY, id)
    else this.session.removeItem(SESSION_KEY)
  }

  viewer(db: Database): Account | null {
    return db.accounts.find((a) => a.id === this.viewerId()) ?? null
  }

  /** Compte connecté et actif, sinon refus. */
  active(db: Database): Account {
    const me = this.viewer(db)
    if (!me) throw new RuleError('Choisissez d’abord un compte.')
    if (me.suspended) throw new RuleError('Ce compte est suspendu.')
    return me
  }

  admin(db: Database): Account {
    const me = this.active(db)
    if (me.role !== 'admin') throw new RuleError('Action réservée à l’administration.')
    return me
  }

  stamp(): string {
    return this.now().toISOString()
  }

  log(db: Database, viewer: Account, player: Player, action: AccessAction): void {
    if (viewer.id === player.ownerId) return
    const now = this.now().getTime()
    const recent = db.accessLogs.some(
      (l) => l.viewerId === viewer.id && l.playerId === player.id && l.action === action && now - Date.parse(l.at) < LOG_WINDOW_MS,
    )
    if (!recent) db.accessLogs.push({ id: newId('acces'), viewerId: viewer.id, playerId: player.id, action, at: this.stamp() })
  }
}

export const newId = (prefix: string): string => `${prefix}-${crypto.randomUUID().slice(0, 8)}`

export function enforce(decision: Decision): void {
  if (!decision.ok) throw new RuleError(decision.reason)
}

export function need<T>(value: T | undefined | null, message: string): T {
  if (value === undefined || value === null) throw new RuleError(message)
  return value
}

/** Texte obligatoire, nettoyé et borné. */
export function text(value: string, label: string, max = 1000): string {
  const clean = value.trim()
  if (!clean) throw new RuleError(`${label} : champ obligatoire.`)
  if (clean.length > max) throw new RuleError(`${label} : ${max} caractères maximum.`)
  return clean
}

export function integer(value: number, label: string, min: number, max: number): number {
  if (!Number.isInteger(value) || value < min || value > max)
    throw new RuleError(`${label} : un nombre entier entre ${min} et ${max} est attendu.`)
  return value
}

export function accountView(a: Account): AccountView {
  return {
    id: a.id, role: a.role, name: a.name, organisation: a.organisation, region: a.region,
    verified: a.verification === 'verifiee' && !a.suspended,
  }
}

export function meView(a: Account): MeView {
  return { ...accountView(a), verification: a.verification, licence: a.licence, suspended: a.suspended, createdAt: a.createdAt }
}

/** Prénom seul pour un profil protégé, sauf pour son responsable. */
export function playerLabel(player: Player, viewer: Account | null, now: Date): string {
  if (viewer?.id !== player.ownerId && isProtected(player, now)) return player.firstName
  return `${player.firstName} ${player.lastName}`
}

/**
 * Point de passage unique entre la donnée brute et l'écran.
 * À appeler seulement après `canViewPlayer`.
 */
export function playerView(db: Database, player: Player, viewer: Account, now: Date): PlayerView {
  const isOwner = viewer.id === player.ownerId
  const guarded = isProtected(player, now)
  const mask = guarded && !isOwner
  const isReferentClub = viewer.role === 'club' && viewer.id === player.clubId
  const clubName = (id: string | null) => db.accounts.find((a) => a.id === id)?.organisation ?? null
  const contact = canContact(viewer, player, db, now)
  const last = db.contacts.filter((c) => c.fromId === viewer.id && c.playerId === player.id).at(-1)

  return {
    id: player.id,
    displayName: playerLabel(player, viewer, now),
    isProtected: guarded,
    birthYear: player.birthYear,
    age: ageThisYear(player.birthYear, now),
    position: player.position,
    foot: player.foot,
    region: player.region,
    availability: player.availability,
    bio: mask ? null : player.bio || null,
    club: mask && !isReferentClub ? null : clubName(player.clubId),
    career: player.career.map((c) => ({
      id: c.id,
      label: mask ? (c.kind === 'école' ? 'Football scolaire (nom masqué)' : 'Club (nom masqué)') : c.name,
      from: c.from,
      to: c.to,
    })),
    stats: player.stats.map(({ clubId, confirmedAt, ...s }) => ({
      ...s,
      confirmed: confirmedAt !== null,
      confirmedBy: confirmedAt === null ? null : mask ? 'un club vérifié' : clubName(clubId),
      pendingClub: clubId !== null && confirmedAt === null,
    })),
    videos: player.videos
      .filter((v) => canViewVideo(viewer.id, player, v))
      .map(({ addedBy, ...v }) => ({ ...v, proposedByClub: addedBy !== player.ownerId })),
    isOwner,
    isReferentClub,
    isFavorite: db.favorites.some((f) => f.byId === viewer.id && f.playerId === player.id),
    private: isOwner
      ? {
          firstName: player.firstName, lastName: player.lastName, school: player.school,
          address: player.address, phone: player.phone, clubId: player.clubId,
        }
      : null,
    contact: {
      allowed: contact.ok,
      reason: contact.ok ? null : contact.reason,
      contactId: last?.id ?? null,
      status: last?.status ?? null,
    },
  }
}
