import { useId, type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BadgeCheck, ShieldCheck } from 'lucide-react'
import { ALERT_LABELS } from '../domain/alerts'
import type { AlertKind, ContactStatus } from '../domain/types'
import { CONTACT_LABELS } from './format'

const LOOK = {
  primary: 'bg-blue text-white hover:bg-blue-deep',
  plain: 'border border-blue bg-white text-blue hover:bg-blue-pale',
  danger: 'bg-danger text-white hover:brightness-90',
  quiet: 'text-blue hover:bg-blue-pale',
} as const
type Look = keyof typeof LOOK

const buttonClass = (look: Look, extra = '') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 text-center font-semibold leading-tight disabled:opacity-50 ${LOOK[look]} ${extra}`

export function Button({ look = 'primary', className, type = 'button', ...rest }: ComponentProps<'button'> & { look?: Look }) {
  return <button type={type} className={buttonClass(look, className)} {...rest} />
}

export function ButtonLink({ look = 'primary', className, ...rest }: ComponentProps<typeof Link> & { look?: Look }) {
  return <Link className={buttonClass(look, className)} {...rest} />
}

export function Page({ title, intro, action, children }: { title: string; intro?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="wrap py-5 sm:py-7">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1>{title}</h1>
          {intro && <p className="mt-1.5 text-soft">{intro}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card mb-3 p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: (props: { id: string; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId()
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block font-semibold">{label}</label>
      {children(hint ? { id, 'aria-describedby': `${id}-aide` } : { id })}
      {hint && <p id={`${id}-aide`} className="mt-1 text-sm text-soft">{hint}</p>}
    </div>
  )
}

export function Choice<T extends string>({ label, hint, value, options, onChange, empty }: {
  label: string
  hint?: string
  value: T | ''
  options: readonly (T | { value: T; label: string })[]
  onChange: (v: T | '') => void
  empty?: string
}) {
  return (
    <Field label={label} hint={hint}>
      {(p) => (
        <select {...p} className="field" value={value} onChange={(e) => onChange(e.target.value as T | '')}>
          {empty !== undefined && <option value="">{empty}</option>}
          {options.map((o) => {
            const item = typeof o === 'string' ? { value: o, label: o } : o
            return <option key={item.value} value={item.value}>{item.label}</option>
          })}
        </select>
      )}
    </Field>
  )
}

export function Input({ label, hint, ...rest }: { label: string; hint?: string } & Omit<ComponentProps<'input'>, 'id'>) {
  return <Field label={label} hint={hint}>{(p) => <input {...p} className="field" {...rest} />}</Field>
}

export function Area({ label, hint, ...rest }: { label: string; hint?: string } & Omit<ComponentProps<'textarea'>, 'id'>) {
  return <Field label={label} hint={hint}>{(p) => <textarea {...p} rows={4} className="field" {...rest} />}</Field>
}

export function Check({ children, ...rest }: { children: ReactNode } & Omit<ComponentProps<'input'>, 'type'>) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1.5">
      <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-blue" {...rest} />
      <span>{children}</span>
    </label>
  )
}

const TAG = {
  neutral: 'bg-blue-pale text-blue-deep',
  ok: 'bg-ok-pale text-ok',
  sun: 'bg-amber-pale text-amber',
  bad: 'bg-danger-pale text-danger',
} as const

export function Tag({ tone = 'neutral', children }: { tone?: keyof typeof TAG; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-semibold ${TAG[tone]}`}>{children}</span>
}

export function VerifiedTag({ verified }: { verified: boolean }) {
  return verified ? <Tag tone="ok"><BadgeCheck size={16} aria-hidden /> Vérifié</Tag> : <Tag tone="bad">Non vérifié</Tag>
}

export function StatusTag({ status }: { status: ContactStatus }) {
  const tone = { en_attente: 'sun', acceptee: 'ok', refusee: 'bad', close: 'neutral' } as const
  return <Tag tone={tone[status]}>{CONTACT_LABELS[status]}</Tag>
}

export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'bad'; title?: string; children: ReactNode }) {
  const Icon = tone === 'bad' ? AlertTriangle : ShieldCheck
  return (
    <div className={`flex gap-3 rounded-lg p-4 ${tone === 'bad' ? 'bg-danger-pale text-danger' : 'bg-blue-pale'}`} role={tone === 'bad' ? 'alert' : undefined}>
      <Icon className="mt-0.5 shrink-0" size={22} aria-hidden />
      <div className="min-w-0">
        {title && <p className="font-bold">{title}</p>}
        <div className="text-ink">{children}</div>
      </div>
    </div>
  )
}

export function AlertNotice({ alerts, what = 'Ce message' }: { alerts: AlertKind[]; what?: string }) {
  if (alerts.length === 0) return null
  return (
    <Notice tone="bad" title="Attention, demande à risque">
      <p>{what} contient : {alerts.map((a) => ALERT_LABELS[a]).join(', ')}.</p>
      <p className="mt-1">Un club sérieux ne demande jamais cela ici. Ne payez rien, n’envoyez aucun papier. L’administration est prévenue.</p>
    </Notice>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card px-5 py-10 text-center">
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-soft">{children}</div>}
    </div>
  )
}

export function Loading() {
  return <p className="wrap py-16 text-center text-soft" role="status">Chargement…</p>
}

/** Maillot dessiné : aucune photo de joueur dans l'application. */
export function Jersey({ seed, className = 'size-14' }: { seed: string; className?: string }) {
  const h = [...seed].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7)
  const palettes = [['#1f4fd8', '#ffffff'], ['#f2b51d', '#1f4fd8'], ['#c8332a', '#ffffff'], ['#ffffff', '#c8332a'], ['#0b7a4e', '#f2b51d'], ['#2a2f3a', '#8fb0ff']] as const
  const [base, trim] = palettes[h % palettes.length] ?? palettes[0]
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 rounded-full ${className}`} aria-hidden>
      <rect width="64" height="64" fill="#d5dff5" />
      <g transform="translate(6.4 7) scale(.8)">
        <path d="M22 16 8 24l5 13 7-3v24h24V34l7 3 5-13-14-8c-3 6-17 6-20 0Z" fill={base} />
        {h % 2 === 0
          ? <path d="M29 20h6v38h-6z" fill={trim} />
          : <path d="M20 36h24v7H20z" fill={trim} />}
        <path d="M38 20c2-1 4-2 4-4l14 8-5 13-7-3v24h-6Z" fill="#16191f" opacity=".12" />
      </g>
    </svg>
  )
}

/** Initiales d'un adulte ou d'une structure. */
export function Avatar({ name, className = 'size-12 text-base' }: { name: string; className?: string }) {
  const tones = ['bg-[#1f4fd8]', 'bg-[#0b6b45]', 'bg-[#8a3ffc]', 'bg-[#a63a12]', 'bg-[#33507a]']
  const h = [...name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 3)
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${tones[h % tones.length]} ${className}`}>{initials}</span>
}

/** Bannière de profil : un terrain dessiné. */
export function Cover({ className = 'h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 100" preserveAspectRatio="xMidYMid slice" className={`block w-full ${className}`} aria-hidden>
      <rect width="400" height="100" fill="#1f7a4d" />
      {[0, 80, 160, 240, 320].map((x) => <path key={x} d={`M${x} 0h40v100h-40z`} fill="#1c7047" />)}
      <g fill="none" stroke="#fff" strokeWidth="1.5" opacity=".55"><path d="M200-5v110M-5 15h60v70H-5M405 15h-60v70h60M-5 35h25v30H-5M405 35h-25v30h25" /><circle cx="200" cy="50" r="28" /></g>
    </svg>
  )
}
