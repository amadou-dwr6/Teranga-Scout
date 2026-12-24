import { RuleError, type PlayersApi, type PlayerInput, type SearchFilters } from '../api'
import { ageThisYear, isMinor, isProtected } from '../../domain/age'
import { canViewPlayer, HIDDEN, isVerified, isVerifiedScout } from '../../domain/rules'
import type { Account, Database, Player } from '../../domain/types'
import { enforce, integer, need, newId, playerLabel, playerView, text, type Context } from './context'

function matches(p: Player, f: SearchFilters, now: Date): boolean {
  const age = ageThisYear(p.birthYear, now)
  return (
    (!f.position || p.position === f.position) &&
    // Un joueur des deux pieds répond aussi à « pied gauche » ou « pied droit ».
    (!f.foot || p.foot === f.foot || p.foot === 'les deux') &&
    (!f.region || p.region === f.region) &&
    (!f.availability || p.availability === f.availability) &&
    (f.ageMin === undefined || age >= f.ageMin) &&
    (f.ageMax === undefined || age <= f.ageMax)
  )
}

export function playersModule(ctx: Context): PlayersApi {
  /** Profil géré par le compte connecté, sinon refus. */
  const owned = (db: Database, id: string): { me: Account; player: Player } => {
    const me = ctx.active(db)
    const player = db.players.find((p) => p.id === id)
    if (!player || player.ownerId !== me.id) throw new RuleError(HIDDEN)
    return { me, player }
  }

  const checkClub = (db: Database, clubId: string | null, guarded: boolean): string | null => {
    if (!clubId) {
      if (guarded) throw new RuleError('Choisissez un club référent : il est mis en copie de chaque demande.')
      return null
    }
    const club = db.accounts.find((a) => a.id === clubId && a.role === 'club')
    if (!club || !isVerified(club)) throw new RuleError('Ce club n’est pas vérifié.')
    return clubId
  }

  const fields = (db: Database, input: PlayerInput, guarded: boolean, currentClub: string | null) => ({
    firstName: text(input.firstName, 'Prénom', 40),
    lastName: text(input.lastName, 'Nom', 40),
    position: input.position,
    foot: input.foot,
    region: input.region,
    availability: input.availability,
    bio: input.bio.trim().slice(0, 500),
    school: input.school.trim().slice(0, 100),
    address: input.address.trim().slice(0, 200),
    phone: input.phone.trim().slice(0, 30),
    // Un club inchangé reste accepté même s'il a perdu son badge : la règle de contact s'en charge.
    clubId: input.clubId !== null && input.clubId === currentClub ? currentClub : checkClub(db, input.clubId, guarded),
  })

  return {
    async search(filters) {
      const db = ctx.store.read()
      const me = ctx.active(db)
      const now = ctx.now()
      const players = db.players
        .filter((p) => p.ownerId !== me.id && canViewPlayer(me, p, db.blocks, now).ok && matches(p, filters, now))
        // Ordre alphabétique : jamais un classement selon les performances.
        .sort((a, b) => a.firstName.localeCompare(b.firstName, 'fr') || a.id.localeCompare(b.id))
        .map((p) => playerView(db, p, me, now))
      return { players, minorsExcluded: !isVerifiedScout(me) && me.role !== 'admin' }
    },

    async get(id) {
      const db = ctx.store.read()
      const me = ctx.active(db)
      const player = db.players.find((p) => p.id === id)
      if (!player) throw new RuleError(HIDDEN)
      const access = canViewPlayer(me, player, db.blocks, ctx.now())
      ctx.store.update((d) => ctx.log(d, me, player, access.ok ? 'profil consulté' : 'accès refusé'), true)
      enforce(access)
      return playerView(db, player, me, ctx.now())
    },

    async mine() {
      const db = ctx.store.read()
      const me = ctx.active(db)
      return db.players.filter((p) => p.ownerId === me.id).map((p) => playerView(db, p, me, ctx.now()))
    },

    async verifiedClubs() {
      return ctx.store.read().accounts
        .filter((a) => a.role === 'club' && isVerified(a))
        .map((a) => ({ id: a.id, name: a.organisation ?? a.name }))
    },

    async createMinor(input) {
      return ctx.store.update((db) => {
        const me = ctx.active(db)
        if (me.role !== 'tuteur') throw new RuleError('Seul un parent ou tuteur crée le profil d’un mineur.')
        if (!input.guardianCertified) throw new RuleError('Certifiez que vous êtes le parent ou le tuteur légal.')
        const year = ctx.now().getFullYear()
        const birthYear = integer(input.birthYear, 'Année de naissance', year - 18, year - 8)
        if (!isMinor(birthYear, ctx.now())) throw new RuleError('Un joueur majeur crée son propre compte.')
        const player: Player = {
          id: newId('joueur'), ownerId: me.id, managedByGuardian: true, birthYear,
          ...fields(db, input, true, null), career: [], stats: [], videos: [], createdAt: ctx.stamp(),
        }
        db.players.push(player)
        return player.id
      })
    },

    async update(id, input) {
      ctx.store.update((db) => {
        const { player } = owned(db, id)
        Object.assign(player, fields(db, input, isProtected(player, ctx.now()), player.clubId))
        // Le club en copie suit le club référent : l'ancien club ne lit plus les échanges.
        for (const c of db.contacts)
          if (c.playerId === player.id && c.ccClubId !== null && c.status !== 'refusee') c.ccClubId = player.clubId
      })
    },

    async addCareer(id, entry) {
      ctx.store.update((db) => {
        const { player } = owned(db, id)
        const year = ctx.now().getFullYear()
        const from = integer(entry.from, 'Début', player.birthYear, year)
        const to = entry.to === null ? null : integer(entry.to, 'Fin', from, year)
        player.career.push({ id: newId('etape'), kind: entry.kind, name: text(entry.name, 'Nom', 80), from, to })
        player.career.sort((a, b) => b.from - a.from)
      })
    },

    async removeCareer(id, entryId) {
      ctx.store.update((db) => {
        const { player } = owned(db, id)
        player.career = player.career.filter((c) => c.id !== entryId)
      })
    },

    async addVideo(id, input) {
      ctx.store.update((db) => {
        const me = ctx.active(db)
        const player = db.players.find((p) => p.id === id)
        const isOwner = player?.ownerId === me.id
        const isClub = !!player && player.clubId === me.id && canViewPlayer(me, player, db.blocks, ctx.now()).ok
        if (!player || (!isOwner && !isClub)) throw new RuleError(HIDDEN)
        if (!input.gameOnly) throw new RuleError('Seules les vidéos de jeu sont acceptées. Cochez la case pour le confirmer.')
        const year = integer(input.year, 'Année', player.birthYear, ctx.now().getFullYear())
        // Le club propose, le parent (ou le joueur majeur) dispose.
        player.videos.unshift({
          id: newId('video'), action: input.action, context: input.context, year,
          consent: isOwner && input.consent, addedBy: me.id,
        })
      })
    },

    async setVideoConsent(id, videoId, consent) {
      ctx.store.update((db) => {
        const { player } = owned(db, id)
        need(player.videos.find((v) => v.id === videoId), 'Vidéo introuvable.').consent = consent
      })
    },

    async removeVideo(id, videoId) {
      ctx.store.update((db) => {
        const { player } = owned(db, id)
        player.videos = player.videos.filter((v) => v.id !== videoId)
      })
    },

    async addStat(id, input) {
      ctx.store.update((db) => {
        const { player } = owned(db, id)
        const season = text(input.season, 'Saison', 20)
        if (!/^\d{4}-\d{4}$/.test(season)) throw new RuleError('Saison : format attendu 2025-2026.')
        if (player.stats.some((s) => s.season === season)) throw new RuleError('Cette saison existe déjà. Supprimez-la pour la corriger.')
        if (input.askConfirmation && !player.clubId) throw new RuleError('Indiquez d’abord votre club dans le profil.')
        player.stats.push({
          id: newId('stat'), season,
          matches: integer(input.matches, 'Matchs', 0, 99),
          goals: integer(input.goals, 'Buts', 0, 199),
          assists: integer(input.assists, 'Passes décisives', 0, 199),
          saves: integer(input.saves, 'Arrêts', 0, 999),
          clubId: input.askConfirmation ? player.clubId : null,
          confirmedAt: null,
        })
        player.stats.sort((a, b) => b.season.localeCompare(a.season))
      })
    },

    async removeStat(id, statId) {
      ctx.store.update((db) => {
        const { player } = owned(db, id)
        player.stats = player.stats.filter((s) => s.id !== statId)
      })
    },

    async accessLog(id) {
      const db = ctx.store.read()
      const { player, me } = owned(db, id)
      return db.accessLogs
        .filter((l) => l.playerId === player.id)
        .sort((a, b) => b.at.localeCompare(a.at))
        .map((l) => {
          const who = db.accounts.find((a) => a.id === l.viewerId)
          return {
            id: l.id, action: l.action, at: l.at, playerLabel: playerLabel(player, me, ctx.now()),
            viewer: who?.role === 'tuteur' ? 'Un autre parent' : (who?.name ?? 'Compte supprimé'),
            viewerDetail: who ? `${who.organisation ?? who.role}, ${isVerified(who) ? 'vérifié' : 'non vérifié'}` : '',
          }
        })
    },

    async statsToConfirm() {
      const db = ctx.store.read()
      const me = ctx.active(db)
      if (me.role !== 'club' || !isVerified(me)) return []
      return db.players
        .filter((p) => canViewPlayer(me, p, db.blocks, ctx.now()).ok)
        .flatMap((p) => {
          const pending = new Set(p.stats.filter((s) => s.clubId === me.id && !s.confirmedAt).map((s) => s.id))
          const view = playerView(db, p, me, ctx.now())
          return view.stats.filter((s) => pending.has(s.id)).map((stat) => ({ playerId: p.id, playerLabel: view.displayName, stat }))
        })
    },

    async answerStat(playerId, statId, confirm) {
      ctx.store.update((db) => {
        const me = ctx.active(db)
        const player = db.players.find((p) => p.id === playerId)
        const stat = player?.stats.find((s) => s.id === statId)
        if (!player || !stat || stat.clubId !== me.id || me.role !== 'club' || !isVerified(me) || !canViewPlayer(me, player, db.blocks, ctx.now()).ok)
          throw new RuleError('Seul le club concerné, vérifié, peut confirmer ces chiffres.')
        if (stat.confirmedAt) throw new RuleError('Ces chiffres sont déjà confirmés.')
        if (confirm) stat.confirmedAt = ctx.stamp()
        else stat.clubId = null
      })
    },

    async ofMyClub() {
      const db = ctx.store.read()
      const me = ctx.active(db)
      if (me.role !== 'club') return []
      return db.players
        .filter((p) => p.clubId === me.id && canViewPlayer(me, p, db.blocks, ctx.now()).ok)
        .map((p) => playerView(db, p, me, ctx.now()))
    },
  }
}
