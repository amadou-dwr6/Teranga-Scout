import { describe, expect, it } from 'vitest'
import { DEMO, setup } from './helpers'

const HELLO = 'Bonjour, j’aimerais vous présenter notre centre.'
const report = { reason: 'Autre', details: '', block: true } as const

describe('blocage et signalement', () => {
  it('bloquer coupe tout de suite la visibilité, la demande et le contact', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const id = await api.contacts.send(DEMO.mineur, HELLO)
    await as(DEMO.tuteur)
    await api.contacts.decide(id, true)
    await api.safety.report({ ...report, targetType: 'demande', targetId: id })
    await as(DEMO.recruteur)
    await expect(api.players.get(DEMO.mineur)).rejects.toThrow()
    await expect(api.players.get(DEMO.mineure)).rejects.toThrow() // toute la fratrie
    await expect(api.contacts.write(id, 'Allô ?')).rejects.toThrow()
    await expect(api.contacts.send(DEMO.mineure, HELLO)).rejects.toThrow()
    expect((await api.players.search({})).players.map((p) => p.id)).not.toContain(DEMO.mineur)
  })

  it('un recruteur qui bloque un parent n’apprend pas son nom', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    await api.safety.report({ ...report, targetType: 'joueur', targetId: DEMO.mineur })
    expect(JSON.stringify(await api.safety.blocks())).not.toContain('Thiandoum')
  })

  it('signaler un profil caché ne confirme pas son existence', async () => {
    const { api, as } = setup()
    await as(DEMO.agent)
    const message = (targetId: string) => api.safety.report({ ...report, targetType: 'joueur', targetId }).then(() => '', (e: Error) => e.message)
    expect(await message(DEMO.mineur)).toBe(await message('inconnu'))
    expect(await message(DEMO.mineur)).not.toBe('')
  })

  it('un message à risque crée un signalement automatique', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const id = await api.contacts.send(DEMO.mineur, 'Il faut payer 20 000 FCFA.')
    await as(DEMO.admin)
    expect((await api.admin.reports()).find((r) => r.targetId === id)?.automatic).toBe(true)
    // L'administration lit alors l'échange signalé.
    expect((await api.contacts.get(id)).side).toBe('administration')
  })
})

describe('administration', () => {
  it('est fermée aux autres rôles', async () => {
    const { api, as } = setup()
    for (const id of [DEMO.recruteur, DEMO.club, DEMO.tuteur, DEMO.joueur, DEMO.agent, null]) {
      await as(id)
      await expect(api.admin.reports()).rejects.toThrow()
      await expect(api.admin.accounts()).rejects.toThrow()
      await expect(api.admin.accessLogs()).rejects.toThrow()
      await expect(api.admin.setSuspended(DEMO.club, true)).rejects.toThrow()
      await expect(api.admin.verify(DEMO.recruteurNonVerifie, { identity: true, licence: true, organisation: true })).rejects.toThrow()
    }
  })

  it('le badge ouvre les profils de mineurs, son retrait les ferme et suspend l’échange', async () => {
    const { api, as } = setup()
    const r = DEMO.recruteurNonVerifie
    await as(DEMO.admin)
    await expect(api.admin.verify(r, { identity: true, licence: false, organisation: true })).rejects.toThrow(/trois contrôles/)
    await api.admin.verify(r, { identity: true, licence: true, organisation: true })
    await as(r)
    const id = await api.contacts.send(DEMO.mineur, HELLO)
    await as(DEMO.tuteur)
    await api.contacts.decide(id, true)
    await as(DEMO.admin)
    await api.admin.refuseVerification(r)
    await as(r)
    await expect(api.players.get(DEMO.mineur)).rejects.toThrow()
    await expect(api.contacts.write(id, 'Bonjour')).rejects.toThrow(/plus vérifié/)
  })

  it('un compte suspendu ne voit rien, n’écrit rien, et ses essais disparaissent', async () => {
    const { api, as } = setup()
    await as(DEMO.admin)
    await api.admin.setSuspended(DEMO.club, true)
    await as(DEMO.club)
    await expect(api.players.search({})).rejects.toThrow(/suspendu/)
    await expect(api.contacts.send(DEMO.majeur, HELLO)).rejects.toThrow(/suspendu/)
    await as(null)
    expect((await api.trials.list()).map((t) => t.id)).not.toContain('essai-1')
    // Sans club référent actif, plus aucune demande possible vers l'enfant.
    await as(DEMO.recruteur)
    await expect(api.contacts.send(DEMO.mineur, HELLO)).rejects.toThrow(/club référent/)
  })

  it('le profil d’un joueur suspendu est masqué', async () => {
    const { api, as } = setup()
    await as(DEMO.admin)
    await api.admin.setSuspended(DEMO.joueur, true)
    await as(DEMO.recruteur)
    await expect(api.players.get(DEMO.majeur)).rejects.toThrow()
  })
})

describe('essais', () => {
  const trial = {
    title: 'Détection', description: 'Ateliers et match.', region: 'Dakar', place: 'Stade', date: '2026-08-01T10:00:00Z',
    ageMin: 14, ageMax: 17, staff: 3, firstAid: true, cost: 0, costDetails: '',
  } as const

  it('seul un compte vérifié publie, avec un encadrement suffisant', async () => {
    const { api, as } = setup()
    for (const id of [DEMO.recruteurNonVerifie, DEMO.agent, DEMO.joueur]) {
      await as(id)
      await expect(api.trials.publish(trial)).rejects.toThrow()
    }
    await as(DEMO.club)
    await expect(api.trials.publish({ ...trial, staff: 1 })).rejects.toThrow(/deux adultes/)
    await expect(api.trials.publish({ ...trial, date: '2020-01-01' })).rejects.toThrow(/futur/)
    await expect(api.trials.publish({ ...trial, cost: 5000 })).rejects.toThrow(/Détail/)
    await api.trials.publish(trial)
  })

  it('le parent candidate avec son accord ; l’organisateur ne voit que le prénom', async () => {
    const { api, as } = setup()
    await as(DEMO.tuteur)
    await expect(api.trials.apply('essai-1', DEMO.mineur, false)).rejects.toThrow(/accord/)
    await expect(api.trials.apply('essai-1', DEMO.mineure, true)).rejects.toThrow(/15 à 18/)
    await api.trials.apply('essai-1', DEMO.mineur, true)
    await expect(api.trials.apply('essai-1', DEMO.mineur, true)).rejects.toThrow(/déjà/)
    await as(DEMO.tuteur2)
    await expect(api.trials.apply('essai-1', DEMO.mineure, true)).rejects.toThrow()
    await expect(api.trials.received('essai-1')).rejects.toThrow()
    await as(DEMO.club)
    const [a] = await api.trials.received('essai-1')
    expect(a?.playerLabel).toBe('Ibrahima')
    await api.trials.decide(a!.id, true)
    await as(DEMO.tuteur)
    expect((await api.trials.myApplications())[0]?.status).toBe('retenue')
  })

  it('un essai qui demande un passeport est signalé', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteurSuspect)
    const id = await api.trials.publish({ ...trial, description: 'Apportez le passeport original.' })
    await as(DEMO.tuteur)
    expect((await api.trials.get(id)).alerts).toEqual(['passeport'])
  })
})

describe('suivi privé', () => {
  it('la fiche s’ouvre après la vidéo et reste invisible des autres', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const video = (await api.players.get(DEMO.mineur)).videos[0]!
    const sheet = { playerId: DEMO.mineur, videoId: video.id, strengths: ['Vitesse'], toWork: [], note: 'Note privée', decision: 'à suivre' } as const
    const input = { ...sheet, strengths: [...sheet.strengths], toWork: [] }
    await expect(api.scouting.saveObservation(input)).rejects.toThrow(/jusqu’au bout/)
    await api.scouting.markWatched(DEMO.mineur, video.id)
    await api.scouting.saveObservation(input)
    expect(await api.scouting.observations()).toHaveLength(2)
    for (const id of [DEMO.club, DEMO.recruteurSuspect]) {
      await as(id)
      expect(await api.scouting.observations()).toEqual([])
    }
    await as(DEMO.tuteur)
    expect(JSON.stringify(await api.players.get(DEMO.mineur))).not.toContain('Note privée')
  })

  it('compare 3 joueurs au plus, et seulement ceux que l’on peut voir', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteurNonVerifie)
    await expect(api.scouting.compare([DEMO.majeur, DEMO.mineur])).rejects.toThrow()
    await as(DEMO.recruteur)
    expect(await api.scouting.compare([DEMO.majeur, DEMO.mineur, 'joueur-a2'])).toHaveLength(3)
    await expect(api.scouting.compare([DEMO.majeur, DEMO.mineur, 'joueur-a2', 'joueur-a3'])).rejects.toThrow(/3 joueurs/)
  })
})

describe('avis sur les agents', () => {
  const input = { clarity: 4, respect: 5, promises: 4, comment: 'Bien.' }

  it('demande une mise en relation acceptée, une seule fois', async () => {
    const { api, as } = setup()
    await as(DEMO.joueur)
    await expect(api.agents.review(DEMO.agent, input)).rejects.toThrow(/confirmée/)
    await as(DEMO.agent)
    const id = await api.contacts.send(DEMO.majeur, HELLO)
    await as(DEMO.joueur)
    await expect(api.agents.review(DEMO.agent, input)).rejects.toThrow(/confirmée/) // demande encore en attente
    await api.contacts.decide(id, true)
    await api.agents.review(DEMO.agent, input)
    await expect(api.agents.review(DEMO.agent, input)).rejects.toThrow(/déjà/)
  })

  it('ne classe pas un agent qui a trop peu d’avis, même excellents', async () => {
    const { api } = setup()
    const { ranked, unranked } = await api.agents.list()
    expect(ranked.map((a) => a.id)).toEqual(['agent-1', 'agent-2'])
    expect(unranked).toMatchObject([{ id: 'agent-3', reviewCount: 2, average: null }])
  })

  it('un avis retiré par la modération peut faire sortir l’agent du classement', async () => {
    const { api, as } = setup()
    const target = (await api.agents.get('agent-2')).reviews[0]!
    await as('agent-2')
    await api.safety.report({ targetType: 'avis', targetId: target.id, reason: 'Autre', details: '', block: false })
    await as(DEMO.admin)
    const r = (await api.admin.reports()).find((x) => x.targetId === target.id)!
    await api.admin.resolve(r.id, 'retirer')
    expect((await api.agents.list()).ranked.map((a) => a.id)).toEqual(['agent-1'])
  })

  it('seul l’agent concerné répond, une fois', async () => {
    const { api, as } = setup()
    const open = (await api.agents.get(DEMO.agent)).reviews.find((r) => !r.reply)!
    await as('agent-2')
    await expect(api.agents.reply(open.id, 'Merci')).rejects.toThrow()
    await as(DEMO.agent)
    await api.agents.reply(open.id, 'Merci')
    await expect(api.agents.reply(open.id, 'Encore')).rejects.toThrow(/déjà/)
  })
})

describe('stockage', () => {
  it('repart des données fictives si le stockage est illisible', async () => {
    const { api, storage, as } = setup()
    storage.setItem('teranga-scout:donnees:v1', '{cassé')
    await as(DEMO.recruteur)
    expect((await api.players.search({})).players.length).toBeGreaterThan(5)
  })
})
