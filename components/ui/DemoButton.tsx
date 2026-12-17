'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

// Botón «Agendar demo»: mismo diseño que los botones negros (píldora negra, Inter, mayúsculas)
// pero SIN el efecto Goey: al pasar el cursor, el texto sube y aparece tu rostro + «+» + «TÚ»,
// los dos círculos se fusionan y queda «¡Hablemos!». Documentado en ANIMACIONES.md.
const END_MS = 460
const textT = { duration: 0.24, ease: [0.2, 0, 0, 1] } as const
const avatarSpring = { type: 'spring', stiffness: 460, damping: 26, mass: 0.8 } as const
const mergeSpring = { type: 'spring', stiffness: 540, damping: 32 } as const
const slideSpring = { type: 'spring', stiffness: 360, damping: 17, mass: 0.9 } as const
const CLUSTER_X = 32
const HOVER_DELAY = 0.2

type Phase = 'idle' | 'start' | 'end'

interface Props {
  onClick?: () => void
  portrait?: string
  defaultText?: string
  hoverText?: string
  youText?: string
}

export default function DemoButton({
  onClick,
  portrait = '/demo/rostro.webp',
  defaultText = 'Agendar demo',
  hoverText = '¡Hablemos!',
  youText = 'TÚ',
}: Props) {
  const [phase, setPhase] = useState<Phase>('idle')
  const phaseRef = useRef<Phase>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hovered = useRef(false)
  const focused = useRef(false)
  const reduce = useReducedMotion()

  const update = (p: Phase) => { phaseRef.current = p; setPhase(p) }
  const clear = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null } }
  const start = () => {
    if (phaseRef.current !== 'idle') return
    clear()
    if (reduce) { update('end'); return }
    update('start')
    timer.current = setTimeout(() => { update('end'); timer.current = null }, END_MS)
  }
  const end = () => { if (hovered.current || focused.current) return; clear(); update('idle') }
  useEffect(() => clear, [])

  const active = phase !== 'idle'
  const isEnd = phase === 'end'
  const mo = <T extends object>(t: T) => (reduce ? ({ duration: 0 } as const) : t)

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={defaultText}
      data-phase={phase}
      onMouseEnter={() => { hovered.current = true; start() }}
      onMouseLeave={() => { hovered.current = false; end() }}
      onFocus={() => { focused.current = true; start() }}
      onBlur={() => { focused.current = false; end() }}
      className="demo-btn"
      style={{
        position: 'relative', isolation: 'isolate', display: 'block', width: 208, height: 52, overflow: 'hidden',
        borderRadius: 87.5, border: 'none', padding: 0, background: '#000000', color: '#ffffff', cursor: 'pointer',
        fontFamily: 'inherit', outlineOffset: 3, transition: 'transform 150ms cubic-bezier(.2,0,0,1)',
      }}
      onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.98)' }}
      onMouseUp={(e) => { e.currentTarget.style.transform = '' }}
    >
      {/* texto en reposo */}
      <motion.span
        initial={false} aria-hidden
        style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 500, lineHeight: 1, textTransform: 'uppercase', letterSpacing: '-0.02em' }}
        animate={{ opacity: active ? 0 : 1, y: active ? -28 : 0, filter: active ? 'blur(4px)' : 'blur(0px)' }}
        transition={mo(textT)}
      >
        {defaultText}
      </motion.span>

      {/* capa activa: rostro + TÚ → ¡Hablemos! */}
      <motion.span
        initial={false} aria-hidden
        style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', paddingLeft: 6, fontSize: 12, fontWeight: 500, lineHeight: 1, opacity: 0 }}
        animate={{ opacity: active ? 1 : 0 }}
        transition={mo(textT)}
      >
        <motion.span
          initial={false}
          style={{ display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'center' }}
          animate={{ x: isEnd ? 0 : CLUSTER_X }}
          transition={mo(slideSpring)}
        >
          <motion.span
            initial={false}
            style={{ position: 'relative', zIndex: 0, display: 'block', width: 40, height: 40, flexShrink: 0, overflow: 'hidden', borderRadius: '50%', background: '#fff' }}
            animate={{ opacity: active ? 1 : 0, rotate: active ? 0 : -180, x: active ? 0 : -40 }}
            transition={mo({ ...avatarSpring, delay: active ? 0.04 : 0 })}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={portrait} alt="" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          </motion.span>

          <motion.span
            initial={false}
            style={{ display: 'block', overflow: 'hidden', textAlign: 'center', fontSize: 16 }}
            animate={{
              opacity: active && !isEnd ? 1 : 0, scale: active && !isEnd ? 1 : 0.6,
              width: active && !isEnd ? 18 : 0, marginLeft: active && !isEnd ? 8 : 0, marginRight: active && !isEnd ? 8 : 0,
            }}
            transition={mo({ ...mergeSpring, opacity: textT, delay: active && !isEnd ? 0.14 : 0 })}
          >
            +
          </motion.span>

          <motion.span
            initial={false}
            style={{ position: 'relative', zIndex: 10, display: 'flex', width: 40, height: 40, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: '#fff', color: '#000', fontSize: 13, fontWeight: 600 }}
            animate={{ opacity: active ? 1 : 0, rotate: active ? 0 : 180, x: active ? 0 : 40, marginLeft: isEnd ? -12 : 0 }}
            transition={mo({ ...avatarSpring, marginLeft: mergeSpring, delay: active && !isEnd ? 0.1 : 0 })}
          >
            {youText}
          </motion.span>
        </motion.span>

        <motion.span
          initial={false}
          style={{ display: 'block', overflow: 'hidden', whiteSpace: 'nowrap', fontSize: 14 }}
          animate={{ width: isEnd ? 'auto' : 0, marginLeft: isEnd ? 10 : 0, opacity: isEnd ? 1 : 0 }}
          transition={mo({
            width: { ...textT, delay: isEnd ? HOVER_DELAY : 0 },
            marginLeft: { ...textT, delay: isEnd ? HOVER_DELAY : 0 },
            opacity: { ...textT, delay: isEnd ? HOVER_DELAY : 0 },
          })}
        >
          {hoverText}
        </motion.span>
      </motion.span>
    </button>
  )
}
