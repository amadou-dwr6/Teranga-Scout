import { RuleError, type SafetyApi } from '../api'
import { canReadContact, canViewPlayer, HIDDEN, isTrialVisible } from '../../domain/rules'
import type { Account, Database, ReportTarget } from '../../domain/types'
import { newId, type Context } from './context'

export function safetyModule(ctx: Context): SafetyApi {
  /** Compte responsable du contenu. On ne signale que ce que l'on peut voir. */
  const responsible = (db: Database, me: Account | null, type: ReportTarget, id: string): string | null => {
    const now = ctx.now()
    switch (type) {
      case 'application':
        return null
      case 'compte': {
        const a = db.accounts.find((x) => x.id === id)
        if (a) return a.id
        break
      }
      case 'joueur':
      case 'video': {
        const p = db.players.find((x) => (type === 'joueur' ? x.id === id : x.videos.some((v) => v.id === id)))
        if (p && canViewPlayer(me, p, db, now).ok) return p.ownerId
        break
      }
      case 'essai': {
        const t = db.trials.find((x) => x.id === id)
        if (t && isTrialVisible(me, t, db)) return t.publisherId
        break
      }
      case 'avis': {
        const r = db.reviews.find((x) => x.id === id && !x.removed)
        // L'auteur se plaint de la réponse de l'agent, les autres se plaignent de l'avis.
        if (r) return r.authorId === me?.id ? r.agentId : r.authorId
        break
      }
      case 'demande': {
        const c = db.contacts.find((x) => x.id === id)
        if (c && canReadContact(me, c, db.blocks)) return me?.id === c.fromId ? c.toId : c.fromId
        break
      }
    }
    throw new RuleError(HIDDEN)
  }

  const block = (db: Database, me: Account, otherId: string) => {
    if (otherId === me.id) throw new RuleError('Vous ne pouvez pas vous bloquer vous-même.')
    if (db.accounts.find((a) => a.id === otherId)?.role === 'admin') throw new RuleError('L’administration ne peut pas être bloquée.')
    if (!db.blocks.some((b) => b.byId === me.id && b.blockedId === otherId)) db.blocks.push({ byId: me.id, blockedId: otherId, at: ctx.stamp() })
    const pair = [me.id, otherId]
    for (const c of db.contacts) {
      if (!pair.includes(c.fromId) || !pair.includes(c.toId)) continue
      if (c.status === 'en_attente') { c.status = 'refusee'; c.decidedAt = ctx.stamp() }
      if (c.status === 'acceptee') c.status = 'close'
    }
    for (const a of db.applications) {
      const publisher = db.trials.find((t) => t.id === a.trialId)?.publisherId ?? ''
      const owner = db.players.find((p) => p.id === a.playerId)?.ownerId ?? ''
      if (pair.includes(publisher) && pair.includes(owner)) a.status = 'retiree'
    }
  }

  return {
    async report(input) {
      ctx.store.update((db) => {
        const me = ctx.viewer(db)
        if (me?.suspended) throw new RuleError('Ce compte est suspendu.')
        const accountId = responsible(db, me, input.targetType, input.targetId)
        db.reports.push({
          id: newId('signal'), reporterId: me?.id ?? null, automatic: false, targetType: input.targetType, targetId: input.targetId, accountId,
          reason: input.reason, details: input.details.trim().slice(0, 1000), status: 'nouveau', outcome: null, at: ctx.stamp(),
        })
        if (input.block && me && accountId) block(db, me, accountId)
      })
    },
    async blocks() {
      const db = ctx.store.read()
      const me = ctx.active(db)
      return db.blocks.filter((b) => b.byId === me.id).map((b) => {
        const a = db.accounts.find((x) => x.id === b.blockedId)
        const label = a?.role === 'tuteur' ? 'Un parent ou tuteur' : [a?.name, a?.organisation].filter(Boolean).join(', ')
        return { accountId: b.blockedId, label: label || 'Compte supprimé', at: b.at }
      })
    },
    async unblock(accountId) {
      ctx.store.update((db) => {
        const me = ctx.active(db)
        db.blocks = db.blocks.filter((b) => !(b.byId === me.id && b.blockedId === accountId))
      })
    },
  }
}
