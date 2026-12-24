import { describe, expect, it } from 'vitest'
import { isMinor, isProtected } from '../src/domain/age'
import { detectAlerts } from '../src/domain/alerts'
import { MIN_REVIEWS, scoreAgent } from '../src/domain/reviews'
import { checkTrialSafety } from '../src/domain/rules'
import type { Review } from '../src/domain/types'

const NOW = new Date('2026-06-15T10:00:00Z')

describe('âge', () => {
  it('traite comme mineur toute personne qui peut encore avoir 17 ans', () => {
    expect(isMinor(2012, NOW)).toBe(true)
    expect(isMinor(2008, NOW)).toBe(true) // 18 ans dans l'année : doute, donc mineur
    expect(isMinor(2007, NOW)).toBe(false)
  })
  it('garde protégé un profil géré par un tuteur après la majorité', () => {
    expect(isProtected({ birthYear: 2000, managedByGuardian: true }, NOW)).toBe(true)
    expect(isProtected({ birthYear: 2000, managedByGuardian: false }, NOW)).toBe(false)
  })
})

describe('alertes', () => {
  it.each([
    ['Il faut payer les frais de dossier', 'argent'],
    ['Envoyez 150 000 FCFA', 'argent'],
    ['Un dépôt de 200€ suffit', 'argent'],
    ['Transfert par Orange Money', 'argent'],
    ['Aucun frais, juste une caution', 'argent'],
    ['J’ai besoin de son PASSEPORT', 'passeport'],
    ['Une photo de sa carte d’identité', 'passeport'],
    ['Son extrait de naissance svp', 'passeport'],
    ['Continuons sur WhatsApp', 'hors_application'],
    ['écris-moi sur w h a t s a p p', 'hors_application'],
    ['mon numéro : 77 555 01 42', 'hors_application'],
    ['Joignez +221 77 555 01 42', 'hors_application'],
    ['contact@exemple.com', 'hors_application'],
  ])('repère « %s »', (text, kind) => {
    expect(detectAlerts(text)).toContain(kind)
  })
  it.each([
    'Bonjour, votre fils a une belle qualité de passe.',
    'Essai gratuit, aucun frais de dossier, repas fourni.',
    'Rendez-vous au club samedi à 16 h avec son entraîneur.',
    'Il a marqué 12 buts en 2025-2026, bravo à la famille.',
  ])('ne signale pas « %s »', (text) => {
    expect(detectAlerts(text)).toEqual([])
  })
})

describe('avis sur les agents', () => {
  const review = (removed = false): Review => ({
    id: 'r', contactId: 'c', authorId: 'a', agentId: 'g', clarity: 5, respect: 4, promises: 3, comment: '', reply: null, removed, at: '',
  })
  it('ne calcule aucune moyenne sous le seuil', () => {
    expect(scoreAgent(Array.from({ length: MIN_REVIEWS - 1 }, () => review())).average).toBeNull()
  })
  it('ne compte pas un avis retiré', () => {
    const list = [...Array.from({ length: MIN_REVIEWS - 1 }, () => review()), review(true)]
    expect(scoreAgent(list)).toEqual({ count: MIN_REVIEWS - 1, average: null })
  })
  it('calcule la moyenne au seuil', () => {
    expect(scoreAgent(Array.from({ length: MIN_REVIEWS }, () => review())).average?.overall).toBe(4)
  })
})

describe('sécurité d’un essai', () => {
  it('exige deux encadrants et les premiers secours si des mineurs peuvent venir', () => {
    expect(checkTrialSafety({ ageMin: 18, ageMax: 25, staff: 1, firstAid: true }).ok).toBe(false)
    expect(checkTrialSafety({ ageMin: 15, ageMax: 17, staff: 3, firstAid: false }).ok).toBe(false)
    expect(checkTrialSafety({ ageMin: 15, ageMax: 17, staff: 2, firstAid: true }).ok).toBe(true)
    expect(checkTrialSafety({ ageMin: 19, ageMax: 25, staff: 1, firstAid: false }).ok).toBe(true)
  })
})
