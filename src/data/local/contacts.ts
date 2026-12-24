import { RuleError, type ContactsApi, type ContactView } from '../api'
import { isProtected } from '../../domain/age'
import { detectAlerts, ALERT_LABELS } from '../../domain/alerts'
import { canContact, canReadContact, canWriteMessage, referentClub } from '../../domain/rules'
import type { Account, AlertKind, Contact, Database, Message, ReportReason, ReportTarget } from '../../domain/types'
import { accountView, enforce, need, newId, playerLabel, text, type Context } from './context'

const REASONS: Record<AlertKind, ReportReason> = {
  argent: 'Demande d’argent',
  passeport: 'Demande de passeport ou de papiers',
  hors_application: 'Échange hors de l’application',
}

/** Un seul signalement automatique ouvert par contenu : les suivants complètent le premier. */
export function autoReport(ctx: Context, db: Database, targetType: ReportTarget, targetId: string, accountId: string, alerts: AlertKind[]): void {
  const first = alerts[0]
  if (!first) return
  const details = `Détection automatique : ${alerts.map((a) => ALERT_LABELS[a]).join(', ')}.`
  const open = db.reports.find((r) => r.automatic && r.targetId === targetId && r.status === 'nouveau')
  if (open) {
    if (!open.details.includes(details)) open.details += `\n${details}`
    return
  }
  db.reports.push({
    id: newId('signal'), reporterId: null, automatic: true, targetType, targetId, accountId,
    reason: REASONS[first], details, status: 'nouveau', outcome: null, at: ctx.stamp(),
  })
}

export function contactsModule(ctx: Context): ContactsApi {
  const view = (db: Database, c: Contact, me: Account): ContactView => {
    const player = need(db.players.find((p) => p.id === c.playerId), 'Demande introuvable.')
    const from = need(db.accounts.find((a) => a.id === c.fromId), 'Demande introuvable.')
    const owner = need(db.accounts.find((a) => a.id === c.toId), 'Demande introuvable.')
    const minor = isProtected(player, ctx.now())
    const toLabel = me.id === c.toId ? owner.name : minor ? `Parent ou tuteur de ${player.firstName}` : owner.name
    const write = canWriteMessage(me, c, db, ctx.now())
    const club = db.accounts.find((a) => a.id === c.ccClubId)
    // L'expéditeur ne découvre le nom du club qu'après l'accord du parent.
    const showClub = me.id !== c.fromId || c.status === 'acceptee' || c.status === 'close'
    return {
      id: c.id, playerId: c.playerId, playerLabel: playerLabel(player, me, ctx.now()), aboutMinor: minor,
      status: c.status, createdAt: c.createdAt,
      side: me.id === c.toId ? 'recue' : me.id === c.fromId ? 'envoyee' : me.id === c.ccClubId ? 'copie' : 'administration',
      from: accountView(from), toLabel,
      ccClub: club ? (showClub ? (club.organisation ?? club.name) : 'Club référent vérifié') : null,
      messages: c.messages.map((m) => ({
        id: m.id, author: m.authorId === c.fromId ? from.name : toLabel, mine: m.authorId === me.id, text: m.text, at: m.at,
        alerts: m.authorId === me.id ? [] : m.alerts,
      })),
      canWrite: { allowed: write.ok, reason: write.ok ? null : write.reason },
    }
  }

  const readable = (db: Database, id: string): { me: Account; contact: Contact } => {
    const me = ctx.active(db)
    const contact = db.contacts.find((c) => c.id === id)
    if (!contact || !canReadContact(me, contact, db.blocks)) throw new RuleError('Cette demande n’est pas accessible.')
    return { me, contact }
  }

  /** L'alerte ne vise que celui qui sollicite, jamais le parent ni le joueur. */
  const message = (db: Database, contact: Contact, author: Account, body: string): Message => {
    const alerts = author.id === contact.fromId ? detectAlerts(body) : []
    autoReport(ctx, db, 'demande', contact.id, author.id, alerts)
    return { id: newId('message'), authorId: author.id, text: body, at: ctx.stamp(), alerts }
  }

  return {
    async send(playerId, body) {
      return ctx.store.update((db) => {
        const me = ctx.active(db)
        const player = db.players.find((p) => p.id === playerId)
        if (!player) throw new RuleError('Ce profil n’est pas accessible avec ce compte.')
        enforce(canContact(me, player, db, ctx.now()))
        const contact: Contact = {
          id: newId('demande'), fromId: me.id, toId: player.ownerId, playerId: player.id,
          ccClubId: isProtected(player, ctx.now()) ? need(referentClub(db, player), 'Aucun club référent à mettre en copie.').id : null,
          status: 'en_attente', messages: [], createdAt: ctx.stamp(), decidedAt: null,
        }
        contact.messages.push(message(db, contact, me, text(body, 'Message', 1000)))
        db.contacts.push(contact)
        ctx.log(db, me, player, 'demande envoyée')
        return contact.id
      })
    },

    async list() {
      const db = ctx.store.read()
      const me = ctx.active(db)
      return db.contacts
        .filter((c) => canReadContact(me, c, db.blocks) && (me.role !== 'admin' || db.reports.some((r) => r.targetId === c.id)))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((c) => view(db, c, me))
    },

    async get(id) {
      const db = ctx.store.read()
      const { me, contact } = readable(db, id)
      // L'administration ne lit un échange privé que s'il a été signalé.
      if (me.role === 'admin' && !db.reports.some((r) => r.targetId === id)) throw new RuleError('Cette demande n’est pas accessible.')
      return view(db, contact, me)
    },

    async decide(id, accept) {
      ctx.store.update((db) => {
        const { me, contact } = readable(db, id)
        if (me.id !== contact.toId) throw new RuleError('Seul le destinataire peut répondre à cette demande.')
        if (contact.status !== 'en_attente') throw new RuleError('Cette demande a déjà reçu une réponse.')
        contact.status = accept ? 'acceptee' : 'refusee'
        contact.decidedAt = ctx.stamp()
        if (accept) {
          // On vérifie que l'échange est toujours permis au moment de l'accord.
          enforce(canWriteMessage(me, contact, db, ctx.now()))
        }
      })
    },

    async close(id) {
      ctx.store.update((db) => {
        const { me, contact } = readable(db, id)
        if (me.id !== contact.toId && me.id !== contact.fromId) throw new RuleError('Action réservée aux participants.')
        if (contact.status !== 'acceptee') throw new RuleError('Cet échange n’est pas ouvert.')
        contact.status = 'close'
      })
    },

    async write(id, body) {
      ctx.store.update((db) => {
        const { me, contact } = readable(db, id)
        enforce(canWriteMessage(me, contact, db, ctx.now()))
        contact.messages.push(message(db, contact, me, text(body, 'Message', 1000)))
      })
    },
  }
}
