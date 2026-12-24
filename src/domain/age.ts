import type { Player } from './types'

/** Âge atteint au 31 décembre de l'année en cours. */
export function ageThisYear(birthYear: number, now: Date): number {
  return now.getFullYear() - birthYear
}

/**
 * On ne connaît que l'année de naissance. L'année de ses 18 ans, une personne peut encore en avoir 17 :
 * dans le doute, elle est traitée comme mineure.
 */
export function isMinor(birthYear: number, now: Date): boolean {
  return ageThisYear(birthYear, now) <= 18
}

/** Un profil géré par un tuteur reste protégé : la majorité ne le rend pas public du jour au lendemain. */
export function isProtected(player: Pick<Player, 'birthYear' | 'managedByGuardian'>, now: Date): boolean {
  return player.managedByGuardian || isMinor(player.birthYear, now)
}
