import { HTMLAttributes } from 'react'
import GlassCard from './GlassCard'

// Sin glow: se mantiene el nombre por compatibilidad. "glow" ya no cambia el color.
interface GlowCardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: 'atmosphere' | 'cosmic' | 'soft'
  opacity?: 5 | 8 | 12
}

export default function GlowCard({
  children,
  glow: _g,
  opacity,
  className = '',
  ...props
}: GlowCardProps) {
  void _g
  return (
    <GlassCard
      opacity={opacity}
      className={`[box-shadow:var(--shadow-md)] ${className}`}
      {...props}
    >
      {children}
    </GlassCard>
  )
}
