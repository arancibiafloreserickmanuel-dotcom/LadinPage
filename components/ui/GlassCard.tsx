import { HTMLAttributes, forwardRef } from 'react'

// Tarjeta DESIGN.md: blanco, radio 15px, borde Haze, sombra susurro.
// Mantiene el nombre/props antiguos (opacity, blur) por compatibilidad; se ignoran.
interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  opacity?: 5 | 8 | 12
  blur?: 'sm' | 'md' | 'lg'
}

const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(function GlassCard(
  { children, className = '', opacity: _o, blur: _b, ...props },
  ref
) {
  void _o; void _b
  return (
    <div
      ref={ref}
      className={`bg-paper-white border border-haze rounded-[15px] text-ink ${className}`}
      {...props}
    >
      {children}
    </div>
  )
})

export default GlassCard
