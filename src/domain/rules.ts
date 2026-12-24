/**
 * Règles de visibilité et de contact. Fonctions pures : aucune lecture de stockage, aucun affichage.
 * Un vrai serveur doit appliquer les mêmes, avec les mêmes tests.
 */
import { ageThisYear, isProtected } from './age'
import type { Account, Application, Block, Contact, Database, Player, Review, Trial } from './types'

export type Decision = { ok: true } | { ok: false; reason: string }
const yes: Decision = { ok: true }
const no = (reason: string): Decision => ({ ok: false, reason })

/** Réponse unique, que le profil soit protégé, bloqué ou inexistant : elle ne révèle rien. */
export const HIDDEN = 'Ce profil n’est pas accessible avec ce compte.'

export type Viewer = Account | null

export const isScout = (a: Viewer): boolean => a !== null && (a.role === 'recruteur' || a.role === 'club')

export const isVerified = (a: Viewer): boolean => a !== null && !a.suspended && a.verification === 'verifiee'

/** Seuls ces comptes voient un mineur. Les agents en sont exclus, même vérifiés. */
export const isVerifiedScout = (a: Viewer): boolean => isScout(a) && isVerified(a)

export const isBlockedBetween = (blocks: Block[], a: string, b: string): boolean =>
  blocks.some((x) => (x.byId === a && x.blockedId === b) || (x.byId === b && x.blockedId === a))

export function canViewPlayer(viewer: Viewer, player: Player, db: Pick<Database, 'accounts' | 'blocks'>, now: Date): Decision {
  if (!viewer || viewer.suspended) return no(HIDDEN)
  if (viewer.id === player.ownerId) return yes
  if (viewer.role === 'admin') return yes
  if (isBlockedBetween(db.blocks, viewer.id, player.ownerId)) return no(HIDDEN)
  if (db.accounts.find((a) => a.id === player.ownerId)?.suspended !== false) return no(HIDDEN)
  if (!isProtected(player, now)) return yes
  return isVerifiedScout(viewer) ? yes : no(HIDDEN)
}

/** Une vidéo sans accord n'est visible que du responsable du profil et de celui qui l'a proposée. */
export const canViewVideo = (viewerId: string, player: Player, video: Player['videos'][number]): boolean =>
  video.consent || viewerId === player.ownerId || viewerId === video.addedBy

/** Club référent en mesure de recevoir la copie d'une demande. */
export function referentClub(db: Pick<Database, 'accounts' | 'blocks'>, player: Player): Account | null {
  const club = db.accounts.find((a) => a.id === player.clubId)
  if (!club || club.role !== 'club' || !isVerified(club)) return null
  return isBlockedBetween(db.blocks, club.id, player.ownerId) ? null : club
}

export function canContact(
  viewer: Viewer,
  player: Player,
  db: Pick<Database, 'accounts' | 'blocks' | 'contacts'>,
  now: Date,
): Decision {
  const view = canViewPlayer(viewer, player, db, now)
  if (!viewer || !view.ok) return no(HIDDEN)
  if (viewer.id === player.ownerId) return no('Vous gérez ce profil.')
  if (!isScout(viewer) && viewer.role !== 'agent')
    return no('Seuls les recruteurs, clubs et agents envoient des demandes de contact.')

  const owner = db.accounts.find((a) => a.id === player.ownerId)
  if (!owner) return no(HIDDEN)

  if (isProtected(player, now)) {
    if (owner.role !== 'tuteur') return no('Ce profil ne reçoit pas de demande : aucun tuteur ne le gère.')
    if (!referentClub(db, player)) return no('Ce profil ne reçoit pas de demande : aucun club référent vérifié à mettre en copie.')
  }

  const previous = db.contacts.filter((c) => c.fromId === viewer.id && c.playerId === player.id)
  if (previous.some((c) => c.status === 'en_attente')) return no('Votre demande est en attente de réponse.')
  if (previous.some((c) => c.status === 'acceptee')) return no('Une demande est déjà acceptée.')
  if (previous.some((c) => c.status === 'refusee' || c.status === 'close'))
    return no('Votre demande a été refusée ou l’échange a été clos. Vous ne pouvez pas insister.')
  return yes
}

/** Un échange n'est lisible que par ses participants, le club en copie et l'administration. */
export function canReadContact(viewer: Viewer, contact: Contact, blocks: Block[]): boolean {
  if (!viewer || viewer.suspended) return false
  if (viewer.id === contact.toId || viewer.role === 'admin') return true
  if (isBlockedBetween(blocks, viewer.id, contact.toId)) return false
  if (viewer.id === contact.fromId) return true
  return viewer.id === contact.ccClubId && isVerifiedScout(viewer)
}

export function canWriteMessage(viewer: Viewer, contact: Contact, db: Pick<Database, 'accounts' | 'blocks' | 'players'>, now: Date): Decision {
  if (!viewer || viewer.suspended) return no('Compte non autorisé.')
  if (viewer.id !== contact.fromId && viewer.id !== contact.toId) return no('Le club en copie lit l’échange sans y écrire.')
  if (contact.status !== 'acceptee') return no('L’échange s’ouvre seulement après un accord.')
  if (isBlockedBetween(db.blocks, contact.fromId, contact.toId)) return no('Cet échange est fermé.')
  const other = db.accounts.find((a) => a.id === (viewer.id === contact.fromId ? contact.toId : contact.fromId))
  if (!other || other.suspended) return no('Cet échange est fermé.')

  const player = db.players.find((p) => p.id === contact.playerId)
  if (!player) return no('Cet échange est fermé.')
  if (isProtected(player, now)) {
    // La vérification peut être retirée après l'accord : on la contrôle à chaque message.
    const sender = db.accounts.find((a) => a.id === contact.fromId) ?? null
    if (!isVerifiedScout(sender)) return no('Échange suspendu : le recruteur n’est plus vérifié.')
    if (!referentClub(db, player) || contact.ccClubId === null) return no('Échange suspendu : aucun club référent vérifié en copie.')
  }
  return yes
}

export function canPublishTrial(viewer: Viewer): Decision {
  if (!isScout(viewer)) return no('Seuls les recruteurs et les clubs publient des essais.')
  if (!isVerified(viewer)) return no('Il faut un compte vérifié pour publier un essai.')
  return yes
}

export interface TrialRules {
  ageMin: number
  ageMax: number
  staff: number
  firstAid: boolean
}

/** Un essai ouvert aux mineurs exige un encadrement renforcé. */
export function checkTrialSafety(t: TrialRules): Decision {
  if (t.ageMin > t.ageMax) return no('L’âge minimum dépasse l’âge maximum.')
  if (t.staff < 1) return no('Indiquez au moins un encadrant.')
  if (t.ageMin <= 18 && t.staff < 2) return no('Essai ouvert aux mineurs : au moins deux adultes encadrants.')
  if (t.ageMin <= 18 && !t.firstAid) return no('Essai ouvert aux mineurs : une personne formée aux premiers secours est obligatoire.')
  return yes
}

export function isTrialVisible(viewer: Viewer, trial: Trial, db: Pick<Database, 'accounts' | 'blocks'>): boolean {
  if (viewer?.id === trial.publisherId || viewer?.role === 'admin') return true
  const publisher = db.accounts.find((a) => a.id === trial.publisherId) ?? null
  if (!isVerifiedScout(publisher)) return false
  return !viewer || !isBlockedBetween(db.blocks, viewer.id, trial.publisherId)
}

export function canApply(
  viewer: Viewer,
  trial: Trial,
  player: Player,
  db: Pick<Database, 'accounts' | 'blocks'> & { applications: Application[] },
  now: Date,
): Decision {
  if (!viewer || viewer.suspended || viewer.id !== player.ownerId) return no('Seul le responsable du profil peut candidater.')
  if (!isTrialVisible(viewer, trial, db)) return no('Cet essai n’est plus disponible.')
  if (trial.closed || new Date(trial.date) < now) return no('Les candidatures sont closes.')
  const age = ageThisYear(player.birthYear, now)
  if (age < trial.ageMin || age > trial.ageMax) return no(`Essai réservé aux ${trial.ageMin} à ${trial.ageMax} ans.`)
  if (db.applications.some((a) => a.trialId === trial.id && a.playerId === player.id && a.status !== 'retiree'))
    return no('Candidature déjà envoyée.')
  return yes
}

/** Un avis demande une mise en relation acceptée, et une seule fois. */
export function canReview(viewer: Viewer, agentId: string, contacts: Contact[], reviews: Review[]): Decision & { contactId?: string } {
  if (!viewer || viewer.suspended) return no('Connectez-vous pour donner un avis.')
  const linked = contacts.find(
    (c) => c.fromId === agentId && c.toId === viewer.id && (c.status === 'acceptee' || (c.status === 'close' && c.decidedAt !== null)),
  )
  if (!linked) return no('Avis réservé aux joueurs dont la mise en relation avec cet agent est confirmée.')
  if (reviews.some((r) => r.authorId === viewer.id && r.agentId === agentId)) return no('Vous avez déjà donné votre avis.')
  return { ok: true, contactId: linked.id }
}
