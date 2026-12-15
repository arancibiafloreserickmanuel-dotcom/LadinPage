import { HTMLAttributes } from 'react'
import GlassCard from './GlassCard'

interface GlowCardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: 'atmosphere' | 'cosmic' | 'soft'
  opacity?: 5 | 8 | 12
}

const glowShadows = {
  atmosphere: '[box-shadow:var(--shadow-glow-atmosphere)]',
  cosmic: '[box-shadow:var(--shadow-glow-cosmic)]',
  soft: '[box-shadow:var(--shadow-glow-soft)]',
}

const glowBorders = {
  atmosphere: 'border-atmosphere/40',
  cosmic: 'border-cosmic/40',
  soft: 'border-soft-white/20',
}

export default function GlowCard({
  children,
  glow = 'atmosphere',
  opacity = 8,
  className = '',
  ...props
}: GlowCardProps) {
  return (
    <GlassCard
      opacity={opacity}
      className={`${glowShadows[glow]} border ${glowBorders[glow]} ${className}`}
      {...props}
    >
      {children}
    </GlassCard>
  )
}
