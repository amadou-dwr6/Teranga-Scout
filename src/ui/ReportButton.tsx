import { useRef, useState } from 'react'
import { Flag } from 'lucide-react'
import { api } from '../data'
import { REPORT_REASONS, type ReportReason, type ReportTarget } from '../domain/types'
import { useApp } from './hooks'
import { Area, Button, Check, Choice } from './kit'

/** Présent sur chaque contenu. Le blocage est immédiat, sans attendre l'administration. */
export function ReportButton({ type, id, label = 'Signaler', blockable = false }: { type: ReportTarget; id: string; label?: string; blockable?: boolean }) {
  const { me, act } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<ReportReason | ''>('')
  const [details, setDetails] = useState('')
  const [block, setBlock] = useState(true)
  const canBlock = blockable && me !== null && me.role !== 'admin'

  return (
    <>
      <button type="button" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-danger underline underline-offset-4" onClick={() => { setOpen(true); dialog.current?.showModal() }}>
        <Flag size={17} aria-hidden /> {label}
      </button>
      <dialog ref={dialog} aria-label="Signaler" onClose={() => setOpen(false)} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-5 text-ink">
        {open && (
          <form className="grid gap-4" onSubmit={(e) => {
            e.preventDefault()
            if (!reason) return
            const blocking = canBlock && block
            void act(() => api.safety.report({ targetType: type, targetId: id, reason, details, block: blocking }), blocking ? 'Signalement envoyé, compte bloqué.' : 'Signalement envoyé.')
              .then((ok) => { if (ok) { setReason(''); setDetails(''); dialog.current?.close() } })
          }}>
            <h2>Signaler</h2>
            <Choice label="Motif" empty="Choisir un motif" value={reason} options={REPORT_REASONS} onChange={setReason} />
            <Area label="Précisions (facultatif)" maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
            {canBlock && <Check checked={block} onChange={(e) => setBlock(e.target.checked)}>Bloquer aussi ce compte, tout de suite. Il ne pourra plus voir vos profils ni vous écrire.</Check>}
            <p className="text-soft">La personne signalée n’est pas prévenue. En cas de danger immédiat, appelez la police.</p>
            <div className="flex flex-wrap gap-3">
              <Button look="danger" type="submit" disabled={!reason}>Envoyer</Button>
              <Button look="plain" onClick={() => dialog.current?.close()}>Annuler</Button>
            </div>
          </form>
        )}
      </dialog>
    </>
  )
}
