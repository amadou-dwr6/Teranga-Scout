import { describe, expect, it } from 'vitest'
import { DEMO, setup } from './helpers'

const HELLO = 'Bonjour, j’aimerais vous présenter notre centre, en présence du club.'

describe('demande de contact pour un mineur', () => {
  it('arrive au parent, avec le club en copie, et reste fermée avant son accord', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const id = await api.contacts.send(DEMO.mineur, HELLO)
    const sent = await api.contacts.get(id)
    expect(sent.toLabel).toBe('Parent ou tuteur de Ibrahima')
    expect(sent.ccClub).toBe('Club référent vérifié')
    expect(JSON.stringify(sent)).not.toContain('Thiandoum')
    expect(sent.canWrite.allowed).toBe(false)
    await expect(api.contacts.write(id, 'Alors ?')).rejects.toThrow(/accord/)
    await expect(api.contacts.decide(id, true)).rejects.toThrow(/destinataire/)

    await as(DEMO.club)
    expect((await api.contacts.get(id)).side).toBe('copie')
    await expect(api.contacts.write(id, 'Bonjour')).rejects.toThrow(/sans y écrire/)
    await expect(api.contacts.decide(id, true)).rejects.toThrow(/destinataire/)

    await as(DEMO.tuteur)
    expect((await api.contacts.get(id)).side).toBe('recue')
    await api.contacts.decide(id, true)
    await api.contacts.write(id, 'D’accord, samedi au club.')

    await as(DEMO.recruteur)
    const open = await api.contacts.get(id)
    expect(open.canWrite.allowed).toBe(true)
    expect(open.ccClub).toBe('Académie Baobab')
    // Même après l'accord, le nom de famille reste masqué.
    expect(JSON.stringify(open)).not.toContain('Thiandoum')
  })

  it.each([
    ['agent vérifié', DEMO.agent],
    ['recruteur non vérifié', DEMO.recruteurNonVerifie],
    ['joueur majeur', DEMO.joueur],
    ['autre parent', DEMO.tuteur2],
    ['administration', DEMO.admin],
  ])('est refusée pour : %s', async (_, id) => {
    const { api, as } = setup()
    await as(id)
    await expect(api.contacts.send(DEMO.mineur, HELLO)).rejects.toThrow()
  })

  it('un tiers ne lit pas la demande', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const id = await api.contacts.send(DEMO.mineur, HELLO)
    for (const other of [DEMO.club2, DEMO.tuteur2, DEMO.recruteurSuspect, DEMO.agent, DEMO.admin]) {
      await as(other)
      await expect(api.contacts.get(id)).rejects.toThrow()
      expect((await api.contacts.list()).some((c) => c.id === id)).toBe(false)
    }
  })

  it('un refus est définitif : pas de seconde demande', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const id = await api.contacts.send(DEMO.mineur, HELLO)
    await expect(api.contacts.send(DEMO.mineur, HELLO)).rejects.toThrow(/attente/)
    await as(DEMO.tuteur)
    await api.contacts.decide(id, false)
    await as(DEMO.recruteur)
    await expect(api.contacts.send(DEMO.mineur, HELLO)).rejects.toThrow(/insister/)
    await expect(api.contacts.write(id, 'Allez')).rejects.toThrow()
  })

  it('le parent peut mettre fin à l’échange à tout moment', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const id = await api.contacts.send(DEMO.mineur, HELLO)
    await as(DEMO.tuteur)
    await api.contacts.decide(id, true)
    await api.contacts.close(id)
    await as(DEMO.recruteur)
    await expect(api.contacts.write(id, 'Encore un mot')).rejects.toThrow()
  })

  it('si le parent change de club référent, l’ancien club ne lit plus l’échange', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const id = await api.contacts.send(DEMO.mineur, HELLO)
    await as(DEMO.tuteur)
    const p = await api.players.get(DEMO.mineur)
    await api.players.update(DEMO.mineur, { ...p, ...p.private!, bio: '', clubId: DEMO.club2 })
    await as(DEMO.club)
    await expect(api.contacts.get(id)).rejects.toThrow()
    await as(DEMO.club2)
    expect((await api.contacts.get(id)).side).toBe('copie')
  })
})

describe('alertes', () => {
  it('le parent est alerté, l’expéditeur ne l’est pas', async () => {
    const { api, as } = setup()
    await as(DEMO.recruteur)
    const id = await api.contacts.send(DEMO.mineur, 'Payez 50 000 FCFA et envoyez le passeport sur WhatsApp.')
    expect((await api.contacts.get(id)).messages[0]?.alerts).toEqual([])
    await as(DEMO.tuteur)
    expect((await api.contacts.get(id)).messages[0]?.alerts).toEqual(['argent', 'passeport', 'hors_application'])
  })
})

describe('demande de contact pour un majeur', () => {
  it('arrive directement au joueur, sans club en copie', async () => {
    const { api, as } = setup()
    await as(DEMO.agent)
    const id = await api.contacts.send(DEMO.majeur, HELLO)
    await as(DEMO.joueur)
    const c = await api.contacts.get(id)
    expect(c.side).toBe('recue')
    expect(c.ccClub).toBeNull()
  })
})
