'use client'

import { AnchorHTMLAttributes, ButtonHTMLAttributes, forwardRef } from 'react'
import GoeyButton from './GoeyButton'

type PrimaryButtonProps = {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'filled' | 'outline'
  /** Color del fondo detrás del botón filled (efecto Goey): lavanda por defecto, '#ffffff' sobre tarjeta */
  mask?: string
} & (
  | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
  | ({ href: string } & AnchorHTMLAttributes<HTMLAnchorElement>)
)

// Polimórfico: sin `href` renderiza <button> (acción in-page); con `href`
// renderiza <a> (navegación/enlace externo, p. ej. WhatsApp) — mismo look,
// nunca anidar un <button> dentro de un <a>.
const PrimaryButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, PrimaryButtonProps>(
  ({ children, size = 'md', variant = 'filled', className = '', href, mask, ...props }, ref) => {
    const sizes = {
      sm: 'px-4 py-2 text-sm',
      md: 'px-6 py-[14px] text-sm',
      lg: 'px-8 py-4 text-sm',
    }

    const base =
      'inline-flex items-center justify-center gap-2 font-medium uppercase tracking-[-0.02em] rounded-[87.5px] transition-opacity duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none'

    const variants = {
      filled: '',
      outline:
        'border border-ink text-ink bg-transparent hover:opacity-70 active:opacity-50',
    }

    const classes = `${base} ${sizes[size]} ${variants[variant]} ${className}`

    // Botón principal (negro): efecto Goey exclusivo — ver ANIMACIONES.md
    if (variant === 'filled') {
      const gProps = { ...props, ref, size, mask } as object
      return href !== undefined
        ? <GoeyButton href={href} {...(gProps as AnchorHTMLAttributes<HTMLAnchorElement>)}>{children}</GoeyButton>
        : <GoeyButton {...(gProps as ButtonHTMLAttributes<HTMLButtonElement>)}>{children}</GoeyButton>
    }

    if (href !== undefined) {
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href}
          className={classes}
          {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {children}
        </a>
      )
    }

    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        className={classes}
        {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}
      >
        {children}
      </button>
    )
  }
)

PrimaryButton.displayName = 'PrimaryButton'

export default PrimaryButton
