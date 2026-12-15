'use client'

import { AnchorHTMLAttributes, ButtonHTMLAttributes, forwardRef } from 'react'

type PrimaryButtonProps = {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'filled' | 'outline'
} & (
  | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
  | ({ href: string } & AnchorHTMLAttributes<HTMLAnchorElement>)
)

// Polimórfico: sin `href` renderiza <button> (acción in-page); con `href`
// renderiza <a> (navegación/enlace externo, p. ej. WhatsApp) — mismo look,
// nunca anidar un <button> dentro de un <a>.
const PrimaryButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, PrimaryButtonProps>(
  ({ children, size = 'md', variant = 'filled', className = '', href, ...props }, ref) => {
    const sizes = {
      sm: 'px-4 py-2 text-sm',
      md: 'px-6 py-3 text-base',
      lg: 'px-8 py-4 text-lg',
    }

    const base =
      'inline-flex items-center justify-center gap-2 font-medium rounded-[8px] transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-atmosphere focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none'

    const variants = {
      filled:
        'bg-atmosphere text-soft-white hover:brightness-110 active:brightness-90 shadow-[var(--shadow-glow-atmosphere)] hover:shadow-[var(--shadow-glow-atmosphere)]',
      outline:
        'border border-atmosphere text-atmosphere bg-transparent hover:bg-atmosphere hover:text-soft-white active:brightness-90',
    }

    const classes = `${base} ${sizes[size]} ${variants[variant]} ${className}`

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
