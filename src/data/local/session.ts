import { RuleError, type SessionApi } from '../api'
import { isMinor } from '../../domain/age'
import type { Account } from '../../domain/types'
import { integer, meView, need, newId, text, type Context } from './context'

export function sessionModule(ctx: Context): SessionApi {
  return {
    async me() {
      const me = ctx.viewer(ctx.store.read())
      return me && meView(me)
    },
    async demoAccounts() {
      return ctx.store.read().accounts.map(meView)
    },
    async switchTo(id) {
      if (id) need(ctx.store.read().accounts.find((a) => a.id === id), 'Compte introuvable.')
      ctx.setViewer(id)
      ctx.store.notify()
    },
    async register(input) {
      const id = ctx.store.update((db) => {
        const firstName = text(input.firstName, 'Prénom', 40)
        const lastName = text(input.lastName, 'Nom', 40)
        const professional = input.role === 'recruteur' || input.role === 'club' || input.role === 'agent'
        const account: Account = {
          id: newId('compte'),
          role: input.role,
          name: `${firstName} ${lastName}`,
          region: input.region,
          organisation: professional ? text(input.organisation ?? '', 'Structure', 80) : null,
          verification: 'non_demandee',
          licence: null,
          suspended: false,
          createdAt: ctx.stamp(),
        }
        if (input.role === 'joueur') {
          const year = ctx.now().getFullYear()
          const birthYear = integer(input.birthYear ?? 0, 'Année de naissance', year - 60, year)
          if (isMinor(birthYear, ctx.now()))
            throw new RuleError('Avant 18 ans, le compte est créé et géré par un parent ou un tuteur. Demande-lui de s’inscrire comme parent.')
          db.players.push({
            id: newId('joueur'), ownerId: account.id, managedByGuardian: false, firstName, lastName, birthYear,
            position: 'Milieu défensif', foot: 'droit', region: input.region, availability: 'Disponible',
            bio: '', school: '', address: '', phone: '', clubId: null, career: [], stats: [], videos: [], createdAt: ctx.stamp(),
          })
        }
        db.accounts.push(account)
        return account.id
      }, true)
      ctx.setViewer(id)
      ctx.store.notify()
    },
    async requestVerification(licence) {
      ctx.store.update((db) => {
        const me = ctx.active(db)
        if (!['recruteur', 'club', 'agent'].includes(me.role)) throw new RuleError('Ce compte n’a pas besoin de vérification.')
        if (me.verification === 'verifiee') throw new RuleError('Ce compte est déjà vérifié.')
        me.licence = text(licence, 'Numéro de licence', 40)
        me.verification = 'en_attente'
      })
    },
    async reset() {
      ctx.setViewer(null)
      ctx.store.reset()
    },
  }
}
