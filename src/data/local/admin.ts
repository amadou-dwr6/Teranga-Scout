import { RuleError, type AdminApi } from '../api'
import type { Account, Database, Report } from '../../domain/types'
import { meView, need, newId, playerLabel, type Context } from './context'

const REMOVABLE = ['video', 'avis', 'essai']

export function adminModule(ctx: Context): AdminApi {
  const note = (db: Database, admin: Account, text: string) => db.adminLogs.push({ id: newId('action'), adminId: admin.id, text, at: ctx.stamp() })

  const target = (db: Database, admin: Account, id: string, roles?: Account['role'][]): Account => {
    const a = need(db.accounts.find((x) => x.id === id), 'Compte introuvable.')
    if (a.id === admin.id || a.role === 'admin') throw new RuleError('Un compte d’administration ne se modifie pas ici.')
    if (roles && !roles.includes(a.role)) throw new RuleError('Ce type de compte n’a pas de badge.')
    return a
  }

  const label = (db: Database, r: Report): string => {
    const now = ctx.now()
    switch (r.targetType) {
      case 'joueur': {
        const p = db.players.find((x) => x.id === r.targetId)
        return p ? `Profil de ${playerLabel(p, null, now)}` : 'Profil supprimé'
      }
      case 'video': {
        const p = db.players.find((x) => x.videos.some((v) => v.id === r.targetId))
        return p ? `Vidéo de ${playerLabel(p, null, now)}` : 'Vidéo supprimée'
      }
      case 'essai': return `Essai : ${db.trials.find((t) => t.id === r.targetId)?.title ?? 'supprimé'}`
      case 'avis': return `Avis : « ${db.reviews.find((x) => x.id === r.targetId)?.comment ?? ''} »`
      case 'demande': return 'Demande de contact'
      case 'compte': return 'Compte'
      case 'application': return 'Application'
    }
  }

  const suspend = (db: Database, admin: Account, a: Account, suspended: boolean) => {
    a.suspended = suspended
    note(db, admin, `${suspended ? 'Suspension' : 'Réactivation'} de ${a.name}`)
  }

  return {
    async accounts() {
      const db = ctx.store.read()
      ctx.admin(db)
      return db.accounts.filter((a) => a.role !== 'admin').map(meView)
    },
    async verify(id, checks) {
      ctx.store.update((db) => {
        const admin = ctx.admin(db)
        const a = target(db, admin, id, ['recruteur', 'club', 'agent'])
        if (!checks.identity || !checks.licence || !checks.organisation) throw new RuleError('Les trois contrôles sont obligatoires.')
        if (a.verification !== 'en_attente') throw new RuleError('Aucune demande de vérification en attente.')
        a.verification = 'verifiee'
        note(db, admin, `Badge accordé à ${a.name}`)
      })
    },
    async refuseVerification(id) {
      ctx.store.update((db) => {
        const admin = ctx.admin(db)
        const a = target(db, admin, id, ['recruteur', 'club', 'agent'])
        note(db, admin, `Badge ${a.verification === 'verifiee' ? 'retiré à' : 'refusé à'} ${a.name}`)
        a.verification = 'refusee'
      })
    },
    async setSuspended(id, suspended) {
      ctx.store.update((db) => {
        const admin = ctx.admin(db)
        suspend(db, admin, target(db, admin, id), suspended)
      })
    },
    async reports() {
      const db = ctx.store.read()
      ctx.admin(db)
      return [...db.reports].sort((a, b) => b.at.localeCompare(a.at)).map((r) => {
        const { accountId, reporterId, ...rest } = r
        const account = db.accounts.find((a) => a.id === accountId)
        return {
          ...rest, targetLabel: label(db, r), account: account ? meView(account) : null, removable: REMOVABLE.includes(r.targetType),
          reporter: r.automatic ? 'Détection automatique' : (db.accounts.find((a) => a.id === reporterId)?.name ?? 'Visiteur'),
        }
      })
    },
    async resolve(id, action) {
      ctx.store.update((db) => {
        const admin = ctx.admin(db)
        const r = need(db.reports.find((x) => x.id === id), 'Signalement introuvable.')
        if (r.status !== 'nouveau') throw new RuleError('Ce signalement est déjà traité.')
        if (action === 'classer') {
          r.status = 'classe'
          r.outcome = 'Classé sans suite'
        } else if (action === 'suspendre') {
          suspend(db, admin, target(db, admin, r.accountId ?? ''), true)
          r.status = 'traite'
          r.outcome = 'Compte suspendu'
        } else {
          if (r.targetType === 'video') for (const p of db.players) p.videos = p.videos.filter((v) => v.id !== r.targetId)
          else if (r.targetType === 'avis') need(db.reviews.find((x) => x.id === r.targetId), 'Avis introuvable.').removed = true
          else if (r.targetType === 'essai') db.trials = db.trials.filter((t) => t.id !== r.targetId)
          else throw new RuleError('Ce contenu ne se retire pas. Suspendez plutôt le compte.')
          r.status = 'traite'
          r.outcome = 'Contenu retiré'
        }
        note(db, admin, `Signalement « ${r.reason} » : ${r.outcome}`)
      })
    },
    async accessLogs() {
      const db = ctx.store.read()
      ctx.admin(db)
      return [...db.accessLogs].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200).map((l) => {
        const who = db.accounts.find((a) => a.id === l.viewerId)
        const p = db.players.find((x) => x.id === l.playerId)
        return {
          id: l.id, viewer: who?.name ?? 'Compte supprimé', viewerDetail: who?.organisation ?? who?.role ?? '',
          playerLabel: p ? playerLabel(p, null, ctx.now()) : 'Profil supprimé', action: l.action, at: l.at,
        }
      })
    },
    async history() {
      const db = ctx.store.read()
      ctx.admin(db)
      return [...db.adminLogs].reverse().map((l) => ({ id: l.id, admin: db.accounts.find((a) => a.id === l.adminId)?.name ?? '', text: l.text, at: l.at }))
    },
  }
}
