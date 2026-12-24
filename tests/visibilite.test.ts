import { describe, expect, it } from 'vitest'
import { HIDDEN } from '../src/domain/rules'
import { DEMO, setup } from './helpers'

const minors: string[] = [DEMO.mineur, DEMO.mineure, DEMO.mineur2]

describe('qui voit un mineur', () => {
  it.each([
    ['recruteur non vérifié', DEMO.recruteurNonVerifie],
    ['club non vérifié', DEMO.clubEnAttente],
    ['agent, même vérifié', DEMO.agent],
    ['joueur majeur', DEMO.joueur],
    ['autre parent', DEMO.tuteur2],
  ])('%s : ni dans la recherche, ni par lien direct', async (_, id) => {
    const { api, as } = setup()
    await as(id)
    const { players, minorsExcluded } = await api.players.search({})
    expect(players.some((p) => p.id === DEMO.mineur)).toBe(false)
    expect(minorsExcluded).toBe(true)
    await expect(api.players.get(DEMO.mineur)).rejects.toThrow(HIDDEN)
  })

  it('un visiteur ne voit aucun joueur', async () => {
    const { api } = setup()
    await expect(api.players.search({})).rejects.toThrow()
    await expect(api.players.get(DEMO.mineur)).rejects.toThrow()
  })

  it.each([['recruteur vérifié', DEMO.recruteur], ['club vérifié', DEMO.club2]])('%s : oui', async (_, id) => {
    const { api, as } = setup()
    await as(id)
    const found = (await api.players.search({})).players.map((p) => p.id)
    expect(found).toEqual(expect.arrayContaining(minors))
  })

  it('la réponse est la même pour un profil caché et un profil inexistant', async () => {
    const { api, as } = setup()
    await as(DEMO.agent)
    const message = (id: string) => api.players.get(id).then(() => '', (e: Error) => e.message)
    expect(await message(DEMO.mineur)).toBe(await message('nexiste-pas'))
  })
})

describe('ce qui est masqué', () => {
  const secrets = ['Thiandoum', 'Manguiers', 'Grand Standing', '555 01 42', 'Académie Baobab', DEMO.tuteur]

  it.each([['recruteur', DEMO.recruteur], ['autre club', DEMO.club2], ['administration', DEMO.admin]])(
    '%s : aucune donnée sensible dans la réponse',
    async (_, id) => {
      const { api, as } = setup()
      await as(id)
      const raw = JSON.stringify([await api.players.get(DEMO.mineur), await api.players.search({})])
      expect(raw).toContain('Ibrahima')
      for (const s of secrets.filter((x) => x !== 'Académie Baobab')) expect(raw).not.toContain(s)
      // Le nom du club de l'enfant est masqué, y compris dans son parcours et ses statistiques.
      const child = JSON.stringify(await api.players.get(DEMO.mineur))
      expect(child).not.toContain('Académie Baobab')
    },
  )

  it('le parent voit tout le profil de son enfant', async () => {
    const { api, as } = setup()
    await as(DEMO.tuteur)
    const p = await api.players.get(DEMO.mineur)
    expect(p.displayName).toBe('Ibrahima Thiandoum')
    expect(p.private?.school).toBe('Collège des Manguiers')
  })

  it('le téléphone et l’adresse d’un joueur majeur ne sortent pas non plus', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const raw = JSON.stringify(await api.players.get(DEMO.majeur))
    expect(raw).toContain('Souleymane Tine')
    expect(raw).not.toContain('555 01 77')
    expect(raw).not.toContain('Médina')
  })

  it('une vidéo sans accord du parent reste invisible, puis disparaît si l’accord est retiré', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    expect((await api.players.get(DEMO.mineur)).videos).toHaveLength(2)
    await as(DEMO.tuteur)
    const all = (await api.players.get(DEMO.mineur)).videos
    expect(all).toHaveLength(3)
    for (const v of all) await api.players.setVideoConsent(DEMO.mineur, v.id, false)
    await as(DEMO.recruteur)
    expect((await api.players.get(DEMO.mineur)).videos).toHaveLength(0)
  })

  it('le club propose une vidéo, mais ne peut pas donner l’accord à la place du parent', async () => {
    const { api, as } = setup()
    await as(DEMO.club)
    await api.players.addVideo(DEMO.mineur, { action: 'but', context: 'match', year: 2026, gameOnly: true, consent: true })
    await as(DEMO.recruteur)
    expect((await api.players.get(DEMO.mineur)).videos).toHaveLength(2)
  })
})

describe('création des comptes', () => {
  it('refuse l’inscription directe d’un mineur', async () => {
    const { api } = setup()
    const base = { role: 'joueur', firstName: 'Test', lastName: 'Essai', region: 'Dakar' } as const
    await expect(api.session.register({ ...base, birthYear: 2008 })).rejects.toThrow(/parent/)
    await expect(api.session.register({ ...base, birthYear: 2007 })).resolves.toBeUndefined()
  })

  const minor = {
    firstName: 'Awa', lastName: 'Test', birthYear: 2012, position: 'Ailier', foot: 'droit', region: 'Dakar', availability: 'Disponible',
    bio: '', school: '', address: '', phone: '', clubId: DEMO.club as string | null, guardianCertified: true,
  } as const

  it('seul un tuteur crée un profil de mineur, avec un club référent vérifié', async () => {
    const { api, as } = setup()
    await as(DEMO.joueur)
    await expect(api.players.createMinor(minor)).rejects.toThrow(/parent/)
    await as(DEMO.tuteur)
    await expect(api.players.createMinor({ ...minor, clubId: null })).rejects.toThrow(/club référent/)
    await expect(api.players.createMinor({ ...minor, clubId: DEMO.clubEnAttente })).rejects.toThrow(/vérifié/)
    await expect(api.players.createMinor({ ...minor, guardianCertified: false })).rejects.toThrow()
    await expect(api.players.createMinor(minor)).resolves.toMatch(/^joueur-/)
  })

  it('personne d’autre que le responsable ne modifie un profil', async () => {
    const { api, as } = setup()
    for (const id of [DEMO.recruteur, DEMO.tuteur2, DEMO.club, DEMO.admin]) {
      await as(id)
      await expect(api.players.update(DEMO.mineur, minor)).rejects.toThrow(HIDDEN)
      await expect(api.players.accessLog(DEMO.mineur)).rejects.toThrow(HIDDEN)
    }
  })
})

describe('majorité', () => {
  it('le profil géré par un parent reste protégé quand l’enfant devient majeur', async () => {
    const { api, as, setNow } = setup()
    await as(DEMO.agent)
    await api.players.search({})
    setNow(new Date('2030-06-15T10:00:00Z'))
    await expect(api.players.get(DEMO.mineur)).rejects.toThrow(HIDDEN)
  })
})

describe('recherche', () => {
  it('filtre par poste, âge, région et pied fort', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const ids = async (f: Parameters<typeof api.players.search>[0]) => (await api.players.search(f)).players.map((p) => p.id)
    expect(await ids({ position: 'Avant-centre' })).toEqual([DEMO.majeur])
    expect(await ids({ region: 'Thiès' })).toEqual([DEMO.mineure, DEMO.mineur])
    expect(await ids({ ageMin: 16, ageMax: 17 })).toEqual([DEMO.mineur, DEMO.mineur2])
    expect(await ids({ foot: 'gauche', position: 'Ailier' })).toEqual(['joueur-a4', DEMO.mineur])
  })
})

describe('journal des accès', () => {
  it('note les consultations et les refus, sans doublon immédiat', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    await api.players.get(DEMO.mineur)
    await api.players.get(DEMO.mineur)
    await as(DEMO.agent)
    await api.players.get(DEMO.mineur).catch(() => {})
    await as(DEMO.tuteur)
    const log = await api.players.accessLog(DEMO.mineur)
    expect(log.filter((l) => l.viewer === 'Karim Belval')).toHaveLength(1)
    expect(log.find((l) => l.viewer === 'Bineta Kassé')?.action).toBe('accès refusé')
  })
})

describe('statistiques', () => {
  it('seul le club concerné confirme des chiffres', async () => {
    const { api, as } = setup()
    await as(DEMO.club)
    const [line] = await api.players.statsToConfirm()
    expect(line?.playerId).toBe(DEMO.mineure)
    await as(DEMO.club2)
    await expect(api.players.answerStat(DEMO.mineure, line!.stat.id, true)).rejects.toThrow()
    await as(DEMO.tuteur)
    await expect(api.players.answerStat(DEMO.mineure, line!.stat.id, true)).rejects.toThrow()
    await as(DEMO.club)
    await api.players.answerStat(DEMO.mineure, line!.stat.id, true)
    expect((await api.players.get(DEMO.mineure)).stats[0]?.confirmed).toBe(true)
  })
})
