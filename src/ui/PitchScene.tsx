import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import type { VideoAction } from '../domain/types'

/**
 * Remplace les vidéos : une action de jeu vue de dessus, calculée par code.
 * Chaque acteur suit des points de passage [temps 0..1, x, y] sur un terrain de 320 × 180.
 */
type Path = [number, number, number][]
interface Actor { team: 'a' | 'b' | 'gardien'; path: Path; star?: boolean }
interface Scene { actors: Actor[]; ball: Path }

const DURATION = 5200

const SCENES: Record<VideoAction, Scene> = {
  but: {
    ball: [[0, 98, 130], [0.45, 212, 104], [0.6, 236, 98], [0.74, 309, 76], [1, 311, 77]],
    actors: [
      { team: 'a', star: true, path: [[0, 90, 131], [0.45, 204, 105], [0.6, 229, 99], [0.8, 244, 95], [1, 262, 60]] },
      { team: 'a', path: [[0, 120, 48], [0.6, 230, 50], [1, 256, 54]] },
      { team: 'b', path: [[0, 152, 112], [0.4, 200, 122], [0.7, 232, 116], [1, 240, 114]] },
      { team: 'b', path: [[0, 204, 62], [0.55, 246, 72], [1, 258, 84]] },
      { team: 'gardien', path: [[0, 296, 92], [0.58, 292, 96], [0.75, 295, 108], [1, 295, 110]] },
    ],
  },
  passe: {
    ball: [[0, 82, 62], [0.35, 126, 72], [0.62, 238, 126], [0.8, 262, 118], [1, 280, 106]],
    actors: [
      { team: 'a', star: true, path: [[0, 75, 60], [0.35, 119, 70], [0.6, 136, 76], [1, 168, 82]] },
      { team: 'a', path: [[0, 142, 140], [0.35, 178, 142], [0.62, 231, 127], [0.8, 255, 119], [1, 272, 108]] },
      { team: 'b', path: [[0, 142, 62], [0.4, 146, 82], [1, 178, 92]] },
      { team: 'b', path: [[0, 190, 112], [0.45, 196, 106], [1, 246, 112]] },
      { team: 'gardien', path: [[0, 296, 90], [0.7, 290, 98], [1, 286, 101]] },
    ],
  },
  défense: {
    ball: [[0, 128, 58], [0.42, 202, 78], [0.52, 220, 84], [0.72, 196, 124], [1, 122, 136]],
    actors: [
      { team: 'b', path: [[0, 120, 56], [0.42, 194, 76], [0.56, 214, 82], [0.8, 220, 92], [1, 206, 102]] },
      { team: 'a', star: true, path: [[0, 254, 112], [0.4, 230, 90], [0.52, 219, 87], [0.72, 202, 123], [1, 129, 135]] },
      { team: 'a', path: [[0, 236, 54], [0.5, 244, 66], [1, 190, 70]] },
      { team: 'b', path: [[0, 150, 124], [0.5, 210, 142], [1, 168, 146]] },
      { team: 'gardien', path: [[0, 296, 88], [0.5, 292, 84], [1, 294, 92]] },
    ],
  },
  arrêt: {
    ball: [[0, 158, 106], [0.34, 212, 98], [0.56, 294, 72], [0.74, 268, 34], [1, 246, 14]],
    actors: [
      { team: 'b', path: [[0, 150, 107], [0.34, 205, 99], [0.5, 220, 96], [1, 242, 88]] },
      { team: 'b', path: [[0, 170, 44], [0.5, 238, 50], [1, 258, 60]] },
      { team: 'a', path: [[0, 212, 124], [0.4, 226, 108], [1, 252, 94]] },
      { team: 'a', path: [[0, 222, 66], [0.6, 250, 62], [1, 252, 36]] },
      { team: 'gardien', star: true, path: [[0, 296, 94], [0.34, 293, 93], [0.55, 295, 74], [0.75, 294, 70], [1, 292, 76]] },
    ],
  },
}

function at(path: Path, t: number): [number, number] {
  const i = path.findIndex((p) => p[0] >= t)
  const b = path[i === -1 ? path.length - 1 : i]!
  const a = path[Math.max(0, (i === -1 ? path.length : i) - 1)]!
  if (b[0] === a[0]) return [b[1], b[2]]
  const k = Math.min(1, (t - a[0]) / (b[0] - a[0]))
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

const SHIRT = { a: '#1f4fd8', b: '#f4f4f1', gardien: '#16191f' } as const

const DESCRIPTION: Record<VideoAction, string> = {
  but: 'Le joueur entouré déborde un défenseur puis marque.',
  passe: 'Le joueur entouré trouve un coéquipier entre deux défenseurs.',
  défense: 'Le joueur entouré récupère le ballon et ressort.',
  arrêt: 'Le gardien entouré repousse le tir.',
}

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function PitchScene({ action, seed, loop = false, controls = true, onEnd, className = '' }: {
  action: VideoAction
  seed: string
  loop?: boolean
  controls?: boolean
  onEnd?: () => void
  className?: string
}) {
  // Image fixe parlante tant que la lecture n'a pas commencé.
  const [t, setT] = useState(0.5)
  const [playing, setPlaying] = useState(() => loop && !calm())
  const time = useRef(loop ? 0 : 1)
  const ended = useRef(onEnd)
  useEffect(() => { ended.current = onEnd })

  useEffect(() => {
    if (!playing) return
    if (time.current >= 1) time.current = 0
    let last = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      time.current = Math.min(1, time.current + (now - last) / DURATION)
      last = now
      setT(time.current)
      if (time.current >= 1) {
        if (!loop) { setPlaying(false); ended.current?.(); return }
        time.current = 0
      }
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing, loop])

  // Variante propre à chaque vidéo : côté du terrain et léger décalage.
  const { flip, shift } = useMemo(() => {
    const h = [...seed].reduce((s, c) => (s * 33 + c.charCodeAt(0)) >>> 0, 5)
    return { flip: h % 2 === 1, shift: (h % 9) - 4 }
  }, [seed])
  const place = (path: Path, move = true): [number, number] => {
    const [x, y] = at(path, t)
    const near = Math.min(1, (320 - x) / 160)
    return [x, (flip ? 180 - y : y) + (move ? shift * near : 0)]
  }

  const scene = SCENES[action]
  const [bx, by] = place(scene.ball)
  const trail = [0.05, 0.035, 0.02].map((d) => {
    const [x, y] = at(scene.ball, Math.max(0, t - d))
    return [x, (flip ? 180 - y : y) + shift * Math.min(1, (320 - x) / 160)] as const
  })

  return (
    <div className={`overflow-hidden ${className}`}>
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" role="img" aria-label={DESCRIPTION[action]}>
        <rect width="320" height="180" fill="#23854f" />
        {[0, 80, 160, 240].map((x) => <path key={x} d={`M${x} 0h40v180h-40z`} fill="#1f7a48" />)}
        <path d="M0 150Q80 132 160 152T320 146V180H0Z" fill="#1a6b3e" opacity=".5" />
        <g fill="none" stroke="#fff" strokeWidth="1.8" opacity=".9">
          <path d="M-4 8H305V172H-4M305 38H246V142H305M305 64H283V116H305M246 76Q232 90 246 104M60 8V172" />
          <circle cx="60" cy="90" r="27" />
        </g>
        <path d="M305 68h12v44h-12" fill="#fff" fillOpacity=".25" stroke="#fff" strokeWidth="2.6" />
        <path d="M309 68v44M313 68v44M305 79h12M305 90h12M305 101h12" stroke="#fff" strokeWidth=".6" opacity=".8" />
        {scene.actors.map((a, i) => {
          const [x, y] = place(a.path, a.team !== 'gardien')
          const [nx, ny] = at(a.path, Math.min(1, t + 0.03))
          const [px, py] = at(a.path, Math.max(0, t - 0.03))
          const angle = (Math.atan2((ny - py) * (flip ? -1 : 1), nx - px) * 180) / Math.PI
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <ellipse cx="7" cy="6" rx="10" ry="4.2" fill="#06301b" opacity=".38" transform="rotate(32 7 6)" />
              {a.star && <circle r="12" fill="#ffd84d" fillOpacity=".25" stroke="#ffd84d" strokeWidth="2.4" />}
              <g transform={`rotate(${angle})`}>
                <ellipse rx="4.4" ry="7.6" fill={SHIRT[a.team]} />
                <path d="M0-7.6A4.4 7.6 0 0 0 0 7.6Z" fill="#16191f" opacity=".2" />
                <circle cx=".6" r="3.4" fill="#3b2115" />
              </g>
            </g>
          )
        })}
        {trail.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.2 + i * 0.5} fill="#fff" opacity={0.2 + i * 0.15} />)}
        <ellipse cx={bx + 2.5} cy={by + 2.5} rx="3" ry="1.8" fill="#06301b" opacity=".45" />
        <circle cx={bx} cy={by} r="3" fill="#fff" stroke="#16191f" strokeWidth=".9" />
      </svg>
      {controls && (
        <div className="flex items-center gap-3 bg-white px-3 py-2">
          <button
            type="button"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blue text-white hover:bg-blue-deep"
            aria-label={playing ? 'Mettre en pause' : 'Lire l’action'}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Pause size={22} /> : t >= 1 ? <RotateCcw size={22} /> : <Play size={22} />}
          </button>
          <input
            type="range" min={0} max={100} value={Math.round(t * 100)} aria-label="Position dans l’action" className="h-11 w-full min-w-0 accent-blue"
            onChange={(e) => { setPlaying(false); time.current = Number(e.target.value) / 100; setT(time.current) }}
          />
        </div>
      )}
    </div>
  )
}
