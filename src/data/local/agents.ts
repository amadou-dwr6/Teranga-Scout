import { RuleError, type AgentsApi, type AgentView } from '../api'
import { scoreAgent } from '../../domain/reviews'
import { canReview } from '../../domain/rules'
import type { Account, Database } from '../../domain/types'
import { accountView, integer, need, newId, text, type Context } from './context'

export function agentsModule(ctx: Context): AgentsApi {
  const view = (db: Database, a: Account): AgentView => {
    const { count, average } = scoreAgent(db.reviews.filter((r) => r.agentId === a.id))
    return { ...accountView(a), reviewCount: count, average }
  }
  return {
    async list() {
      const db = ctx.store.read()
      const all = db.accounts.filter((a) => a.role === 'agent' && !a.suspended).map((a) => view(db, a))
      return {
        ranked: all.filter((a) => a.average).sort((a, b) => (b.average?.overall ?? 0) - (a.average?.overall ?? 0)),
        unranked: all.filter((a) => !a.average).sort((a, b) => a.name.localeCompare(b.name, 'fr')),
      }
    },
    async get(id) {
      const db = ctx.store.read()
      const me = ctx.viewer(db)
      const agent = db.accounts.find((a) => a.id === id && a.role === 'agent' && !a.suspended)
      if (!agent) throw new RuleError('Agent introuvable.')
      const d = canReview(me, id, db.contacts, db.reviews)
      return {
        agent: view(db, agent),
        isMe: me?.id === id,
        canReview: { allowed: d.ok, reason: d.ok ? null : d.reason },
        reviews: db.reviews
          .filter((r) => r.agentId === id && !r.removed)
          .sort((a, b) => b.at.localeCompare(a.at))
          .map((r) => ({
            // L'auteur n'est pas nommé, pour qu'il s'exprime librement.
            id: r.id, author: r.authorId === me?.id ? 'Vous' : `Joueur, ${db.accounts.find((a) => a.id === r.authorId)?.region ?? 'Sénégal'}`,
            clarity: r.clarity, respect: r.respect, promises: r.promises, comment: r.comment, reply: r.reply, at: r.at,
          })),
      }
    },
    async review(agentId, input) {
      ctx.store.update((db) => {
        const me = ctx.active(db)
        const d = canReview(me, agentId, db.contacts, db.reviews)
        if (!d.ok) throw new RuleError(d.reason)
        db.reviews.push({
          id: newId('avis'), contactId: need(d.contactId, 'Mise en relation introuvable.'), authorId: me.id, agentId,
          clarity: integer(input.clarity, 'Clarté', 1, 5), respect: integer(input.respect, 'Respect', 1, 5), promises: integer(input.promises, 'Promesses tenues', 1, 5),
          comment: input.comment.trim().slice(0, 600), reply: null, removed: false, at: ctx.stamp(),
        })
      })
    },
    async reply(reviewId, body) {
      ctx.store.update((db) => {
        const me = ctx.active(db)
        const r = db.reviews.find((x) => x.id === reviewId && !x.removed)
        if (!r || r.agentId !== me.id) throw new RuleError('Seul l’agent concerné peut répondre.')
        if (r.reply) throw new RuleError('Vous avez déjà répondu à cet avis.')
        r.reply = text(body, 'Réponse', 600)
      })
    },
  }
}
