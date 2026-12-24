import type { AlertKind } from './types'

export const ALERT_LABELS: Record<AlertKind, string> = {
  argent: 'demande d’argent',
  passeport: 'demande de passeport ou de papiers d’identité',
  hors_application: 'invitation à échanger hors de l’application',
}

/** Minuscules, sans accents, et lettres isolées recollées (« w h a t s a p p »). */
function normalise(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\b(?:[a-z][ .\-_*]){3,}[a-z]\b/g, (m) => m.replace(/[ .\-_*]/g, ''))
}

/** Formules rassurantes retirées avant la recherche, pour ne pas alerter sur « aucun frais ». */
const HARMLESS =
  /\b(?:aucuns?|sans|pas de|zero|ni) (?:les? |de )?(?:frais|paiement|argent|avance|cout|caution)\b(?: (?:de|d')\s?(?:dossier|inscription|participation))?/g

const PATTERNS: Record<AlertKind, RegExp[]> = {
  argent: [
    /\b(?:argent|paiement|payer|payez|paye|virement|virer|verser|versement|versez|acompte|caution|avance de|commission|western union|moneygram|orange money|free money|wave|mandat cash)\b/,
    /\bfrais\b/,
    /\d[\d .]*\s?(?:k|mille|f|fr|francs?|fcfa|cfa|xof|euros?|dollars?|€|\$)(?![a-z])/,
    /\benvoye[rz]?.{0,20}\b(?:somme|montant)\b/,
  ],
  passeport: [
    /\bpass?e?port/,
    /\b(?:piece|carte|papiers?|photo|copie|scan).{0,12}\bidentite\b/,
    /\b(?:cni|acte de naissance|extrait de naissance|certificat de naissance)\b/,
  ],
  hors_application: [
    /\b(?:whats?\s?app|wh?atsap|watsap|telegram|messenger|facebook|instagram|insta|snap(?:chat)?|tik\s?tok|signal moi|skype|imo|viber)\b/,
    /[\w.+-]+@[\w-]+\.[a-z]{2,}/,
    /\b(?:https?:\/\/|www\.)/,
    /(?:\+|00)\s?\d(?:[\s.\-]?\d){7,}/,
    /\b(?:7[05678]|33)(?:[\s.\-]?\d){7}\b/,
    /\b(?:appelle|appelez|telephone|ecris|ecrivez|contacte|contactez)[ -]moi (?:au|sur|par|directement|en prive)\b/,
    /\b(?:mon|ton|votre|son) (?:numero|telephone|tel|mail|e-?mail|adresse)\b/,
    /\b(?:hors|en dehors) de l'appli/,
  ],
}

/** Repère les demandes à risque. Volontairement large : une fausse alerte coûte moins qu'un oubli. */
export function detectAlerts(text: string): AlertKind[] {
  const clean = normalise(text).replace(HARMLESS, ' ')
  return (Object.keys(PATTERNS) as AlertKind[]).filter((k) => PATTERNS[k].some((p) => p.test(clean)))
}
