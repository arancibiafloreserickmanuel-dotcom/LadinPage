'use client'

import { forwardRef, useCallback } from 'react'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, CSSProperties, MouseEvent } from 'react'

// Botón negro con efecto Goey (ver ANIMACIONES.md). Es el ÚNICO componente con
// este efecto. Polimórfico: sin `href` → <button>, con `href` → <a>.
//   mask: color del fondo detrás del botón ('#f0f1fa' lienzo, '#ffffff' tarjeta blanca)
//   size: sm | md | lg (padding del botón)

type Size = 'sm' | 'md' | 'lg'

type GoeyButtonProps = {
  size?: Size
  mask?: string
  block?: boolean
  /** Estilos del contenedor (p. ej. position: fixed para que el efecto mezcle con la página) */
  wrapperStyle?: CSSProperties
} & (
  | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
  | ({ href: string } & AnchorHTMLAttributes<HTMLAnchorElement>)
)

const SIZES: Record<Size, { '--py': string; '--px': string }> = {
  sm: { '--py': '10px', '--px': '18px' },
  md: { '--py': '14px', '--px': '24px' },
  lg: { '--py': '17px', '--px': '32px' },
}

const GoeyButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, GoeyButtonProps>(
  ({ children, size = 'md', mask, block, wrapperStyle, href, style, className = '', ...props }, ref) => {
    const track = useCallback((e: MouseEvent<HTMLSpanElement>) => {
      const el = e.currentTarget
      const rect = el.getBoundingClientRect()
      el.style.setProperty('--x', `${e.clientX - rect.left}px`)
      el.style.setProperty('--y', `${e.clientY - rect.top}px`)
      el.style.setProperty('--height', `${rect.height}px`)
      el.style.setProperty('--width', `${rect.width}px`)
    }, [])

    const disabled = !href && (props as ButtonHTMLAttributes<HTMLButtonElement>).disabled
    const wrapStyle = { ...SIZES[size], ...(mask ? { '--mask': mask } : {}), ...wrapperStyle } as CSSProperties
    const wide = block ?? (style?.width === '100%')

    const btnClass = 'goey__btn'
    const btnStyle: CSSProperties | undefined = style
      ? { ...style, width: wide ? '100%' : style.width }
      : undefined

    return (
      <span
        className={`goey${wide ? ' goey--block' : ''}${disabled ? ' goey--disabled' : ''} ${className}`}
        style={wrapStyle}
      >
        <span className="goey__inner" onMouseMove={track}>
          {href !== undefined ? (
            <a
              ref={ref as React.Ref<HTMLAnchorElement>}
              href={href}
              className={btnClass}
              style={btnStyle}
              {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}
            >
              {children}
            </a>
          ) : (
            <button
              ref={ref as React.Ref<HTMLButtonElement>}
              className={btnClass}
              style={btnStyle}
              {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}
            >
              {children}
            </button>
          )}
          <span className="goey__blob" aria-hidden="true" />
        </span>
      </span>
    )
  }
)

GoeyButton.displayName = 'GoeyButton'
export default GoeyButton
