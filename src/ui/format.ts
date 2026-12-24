import type { ContactStatus, Role } from '../domain/types'

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`

export const ROLE_LABELS: Record<Role, string> = {
  joueur: 'Joueur majeur',
  tuteur: 'Parent ou tuteur',
  recruteur: 'Recruteur',
  club: 'Club',
  agent: 'Agent',
  admin: 'Administration',
}

export const CONTACT_LABELS: Record<ContactStatus, string> = {
  en_attente: 'En attente',
  acceptee: 'Acceptée',
  refusee: 'Refusée',
  close: 'Terminée',
}

/** Première page utile de chaque rôle. */
export const HOME: Record<Role, string> = {
  joueur: '/profils',
  tuteur: '/profils',
  recruteur: '/recherche',
  club: '/recherche',
  agent: '/recherche',
  admin: '/admin',
}
