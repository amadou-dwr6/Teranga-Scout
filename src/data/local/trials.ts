import { RuleError, type ApplicationView, type TrialsApi, type TrialView } from '../api'
import { ageThisYear, isProtected } from '../../domain/age'
import { detectAlerts } from '../../domain/alerts'
import { canApply, canPublishTrial, canViewPlayer, checkTrialSafety, isTrialVisible } from '../../domain/rules'
import type { Account, AlertKind, Application, Database, Trial } from '../../domain/types'
import { autoReport } from './contacts'
import { accountView, enforce, integer, need, newId, playerLabel, text, type Context } from './context'

export function trialsModule(ctx: Context): TrialsApi {
  const view = (db: Database, t: Trial, me: Account | null): TrialView => {
    const { publisherId, createdAt: _, alerts, ...rest } = t
    return {
      ...rest,
      publisher: accountView(need(db.accounts.find((a) => a.id === publisherId), 'Essai introuvable.')),
      isMine: me?.id === publisherId,
      openToMinors: t.ageMin <= 18,
      alerts: me?.id === publisherId ? [] : alerts,
      candidates: !me ? [] : db.players.filter((p) => p.ownerId === me.id).map((p) => {
        const d = canApply(me, t, p, db, ctx.now())
        return { playerId: p.id, label: p.firstName, isProtected: isProtected(p, ctx.now()), allowed: d.ok, reason: d.ok ? null : d.reason }
      }),
    }
  }
  const applicationView = (db: Database, a: Application, me: Account): ApplicationView[] => {
    const trial = db.trials.find((t) => t.id === a.trialId)
    const p = db.players.find((x) => x.id === a.playerId)
    if (!trial || !p) return []
    return [{
      id: a.id, trialId: trial.id, trialTitle: trial.title, trialDate: trial.date, playerId: p.id, status: a.status, at: a.at,
      playerLabel: playerLabel(p, me, ctx.now()), playerDetail: `${p.position}, ${ageThisYear(p.birthYear, ctx.now())} ans, ${p.region}`,
    }]
  }
  const mine = (db: Database, id: string) => {
    const me = ctx.active(db)
    const trial = db.trials.find((t) => t.id === id)
    if (!trial || trial.publisherId !== me.id) throw new RuleError('Réservé à l’organisateur de cet essai.')
    return { me, trial }
  }

  return {
    async list() {
      const db = ctx.store.read()
      const me = ctx.viewer(db)
      return db.trials
        .filter((t) => isTrialVisible(me, t, db) && (me?.id === t.publisherId || (!t.closed && new Date(t.date) >= ctx.now())))
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((t) => view(db, t, me))
    },
    async get(id) {
      const db = ctx.store.read()
      const me = ctx.viewer(db)
      const trial = db.trials.find((t) => t.id === id)
      if (!trial || !isTrialVisible(me, trial, db)) throw new RuleError('Cet essai n’est plus disponible.')
      return view(db, trial, me)
    },
    async publish(input) {
      return ctx.store.update((db) => {
        const me = ctx.active(db)
        enforce(canPublishTrial(me))
        const fields = {
          title: text(input.title, 'Titre', 100), description: text(input.description, 'Déroulé', 1500), place: text(input.place, 'Lieu', 150),
          region: input.region, ageMin: integer(input.ageMin, 'Âge minimum', 8, 60), ageMax: integer(input.ageMax, 'Âge maximum', 8, 60),
          staff: integer(input.staff, 'Encadrants', 0, 100), firstAid: input.firstAid, cost: integer(input.cost, 'Coût', 0, 1_000_000),
        }
        enforce(checkTrialSafety(fields))
        const date = new Date(input.date)
        if (Number.isNaN(date.getTime()) || date <= ctx.now()) throw new RuleError('La date doit être dans le futur.')
        const costDetails = fields.cost > 0 ? text(input.costDetails, 'Détail du coût', 200) : ''
        const free = detectAlerts(`${fields.title}\n${fields.description}\n${fields.place}`)
        // Le détail d'un coût déclaré parle forcément d'argent : on n'y cherche que le reste.
        const alerts = [...new Set<AlertKind>([...free, ...detectAlerts(costDetails).filter((k) => k !== 'argent')])]
        const trial: Trial = { id: newId('essai'), publisherId: me.id, ...fields, costDetails, date: date.toISOString(), closed: false, alerts, createdAt: ctx.stamp() }
        db.trials.push(trial)
        autoReport(ctx, db, 'essai', trial.id, me.id, alerts)
        return trial.id
      })
    },
    async close(id) {
      ctx.store.update((db) => { mine(db, id).trial.closed = true })
    },
    async apply(trialId, playerId, guardianConsent) {
      ctx.store.update((db) => {
        const me = ctx.active(db)
        const trial = need(db.trials.find((t) => t.id === trialId), 'Cet essai n’est plus disponible.')
        const player = need(db.players.find((p) => p.id === playerId), 'Profil introuvable.')
        enforce(canApply(me, trial, player, db, ctx.now()))
        if (isProtected(player, ctx.now()) && !guardianConsent) throw new RuleError('L’accord du parent ou tuteur est obligatoire.')
        db.applications.push({ id: newId('candidature'), trialId, playerId, status: 'envoyee', at: ctx.stamp() })
      })
    },
    async withdraw(id) {
      ctx.store.update((db) => {
        const me = ctx.active(db)
        const a = db.applications.find((x) => x.id === id)
        if (!a || db.players.find((p) => p.id === a.playerId)?.ownerId !== me.id) throw new RuleError('Candidature introuvable.')
        a.status = 'retiree'
      })
    },
    async myApplications() {
      const db = ctx.store.read()
      const me = ctx.active(db)
      const ids = new Set(db.players.filter((p) => p.ownerId === me.id).map((p) => p.id))
      return db.applications.filter((a) => ids.has(a.playerId)).sort((a, b) => b.at.localeCompare(a.at)).flatMap((a) => applicationView(db, a, me))
    },
    async received(trialId) {
      const db = ctx.store.read()
      const { me } = mine(db, trialId)
      const list = db.applications.filter((a) => {
        const p = db.players.find((x) => x.id === a.playerId)
        return a.trialId === trialId && a.status !== 'retiree' && !!p && canViewPlayer(me, p, db, ctx.now()).ok
      })
      ctx.store.update((d) => {
        for (const a of list) {
          const p = d.players.find((x) => x.id === a.playerId)
          if (p) ctx.log(d, me, p, 'candidature consultée')
        }
      }, true)
      return list.flatMap((a) => applicationView(db, a, me))
    },
    async decide(id, accept) {
      ctx.store.update((db) => {
        const a = need(db.applications.find((x) => x.id === id), 'Candidature introuvable.')
        const { me } = mine(db, a.trialId)
        const p = db.players.find((x) => x.id === a.playerId)
        if (!p || !canViewPlayer(me, p, db, ctx.now()).ok) throw new RuleError('Candidature introuvable.')
        if (a.status !== 'envoyee') throw new RuleError('Cette candidature a déjà reçu une réponse.')
        a.status = accept ? 'retenue' : 'refusee'
      })
    },
  }
}
