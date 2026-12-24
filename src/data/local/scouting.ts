import { RuleError, type ScoutingApi } from '../api'
import { canViewPlayer, canViewVideo, HIDDEN, isScout } from '../../domain/rules'
import type { Account, Database, Player } from '../../domain/types'
import { newId, playerLabel, playerView, type Context } from './context'

export function scoutingModule(ctx: Context): ScoutingApi {
  const scout = (db: Database): Account => {
    const me = ctx.active(db)
    if (!isScout(me)) throw new RuleError('Réservé aux recruteurs et aux clubs.')
    return me
  }
  const visible = (db: Database, me: Account, id: string): Player => {
    const p = db.players.find((x) => x.id === id)
    if (!p || !canViewPlayer(me, p, db, ctx.now()).ok) throw new RuleError(HIDDEN)
    return p
  }
  /** Un joueur devenu inaccessible (blocage, badge retiré) disparaît aussi du suivi. */
  const stillVisible = (db: Database, me: Account, ids: string[]) =>
    db.players.filter((p) => ids.includes(p.id) && canViewPlayer(me, p, db, ctx.now()).ok)

  const watched = (db: Database, me: Account, videoId: string) => db.videoViews.some((v) => v.byId === me.id && v.videoId === videoId)

  return {
    async favorites() {
      const db = ctx.store.read()
      const me = scout(db)
      const ids = db.favorites.filter((f) => f.byId === me.id).map((f) => f.playerId)
      return stillVisible(db, me, ids).map((p) => playerView(db, p, me, ctx.now()))
    },
    async toggleFavorite(playerId) {
      ctx.store.update((db) => {
        const me = scout(db)
        visible(db, me, playerId)
        const i = db.favorites.findIndex((f) => f.byId === me.id && f.playerId === playerId)
        if (i >= 0) db.favorites.splice(i, 1)
        else db.favorites.push({ byId: me.id, playerId })
      })
    },
    async compare(ids) {
      const unique = [...new Set(ids)]
      if (unique.length > 3) throw new RuleError('Comparez 3 joueurs au maximum.')
      const db = ctx.store.read()
      const me = scout(db)
      const players = unique.map((id) => visible(db, me, id))
      ctx.store.update((d) => players.forEach((p) => ctx.log(d, me, p, 'comparaison')), true)
      return players.map((p) => playerView(db, p, me, ctx.now()))
    },
    async markWatched(playerId, videoId) {
      ctx.store.update((db) => {
        const me = ctx.active(db)
        if (!isScout(me)) return
        const p = visible(db, me, playerId)
        const video = p.videos.find((v) => v.id === videoId)
        if (!video || !canViewVideo(me.id, p, video)) throw new RuleError('Vidéo introuvable.')
        ctx.log(db, me, p, 'vidéo regardée')
        if (!watched(db, me, videoId)) db.videoViews.push({ byId: me.id, videoId })
      })
    },
    async watchedVideos(playerId) {
      const db = ctx.store.read()
      const me = scout(db)
      return visible(db, me, playerId).videos.filter((v) => watched(db, me, v.id)).map((v) => v.id)
    },
    async observations() {
      const db = ctx.store.read()
      const me = scout(db)
      const mine = db.observations.filter((o) => o.authorId === me.id)
      const players = stillVisible(db, me, mine.map((o) => o.playerId))
      return mine
        .flatMap(({ authorId: _, ...o }) => {
          const p = players.find((x) => x.id === o.playerId)
          if (!p) return []
          const v = p.videos.find((x) => x.id === o.videoId)
          return [{ ...o, playerLabel: playerLabel(p, me, ctx.now()), videoLabel: v ? `${v.action}, ${v.context} ${v.year}` : 'vidéo retirée' }]
        })
        .sort((a, b) => b.at.localeCompare(a.at))
    },
    async saveObservation(input) {
      ctx.store.update((db) => {
        const me = scout(db)
        const p = visible(db, me, input.playerId)
        if (!p.videos.some((v) => v.id === input.videoId && canViewVideo(me.id, p, v))) throw new RuleError('Vidéo introuvable.')
        if (!watched(db, me, input.videoId)) throw new RuleError('Regardez la vidéo jusqu’au bout avant de remplir la fiche.')
        // Une fiche par vidéo : la nouvelle remplace l'ancienne.
        db.observations = db.observations.filter((o) => !(o.authorId === me.id && o.videoId === input.videoId))
        db.observations.push({
          id: newId('observation'), authorId: me.id, playerId: p.id, videoId: input.videoId, decision: input.decision,
          strengths: input.strengths, toWork: input.toWork, note: input.note.trim().slice(0, 1000), at: ctx.stamp(),
        })
      })
    },
    async removeObservation(id) {
      ctx.store.update((db) => {
        const me = scout(db)
        db.observations = db.observations.filter((o) => !(o.id === id && o.authorId === me.id))
      })
    },
  }
}
