import { HTMLAttributes, forwardRef } from 'react'

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  opacity?: 5 | 8 | 12
  blur?: 'sm' | 'md' | 'lg'
}

const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(function GlassCard(
  { children, opacity = 8, blur = 'md', className = '', ...props },
  ref
) {
  const opacityClass = {
    5: '[background:var(--color-glass-5)]',
    8: '[background:var(--color-glass-8)]',
    12: '[background:var(--color-glass-12)]',
  }[opacity]

  const blurClass = {
    sm: 'backdrop-blur-sm',
    md: 'backdrop-blur-md',
    lg: 'backdrop-blur-lg',
  }[blur]

  return (
    <div
      ref={ref}
      className={`${opacityClass} ${blurClass} border border-white/10 rounded-[16px] ${className}`}
      {...props}
    >
      {children}
    </div>
  )
})

export default GlassCard
