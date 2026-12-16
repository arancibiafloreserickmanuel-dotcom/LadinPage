import { HTMLAttributes } from 'react'

interface ColorIconProps extends HTMLAttributes<HTMLDivElement> {
  /** SVG or image node to render inside */
  icon: React.ReactNode
  /** Accent color — NEVER arbitrary blue decoration; use only for active/state */
  accent?: 'atmosphere' | 'cosmic' | 'silver' | 'white'
  size?: 'sm' | 'md' | 'lg'
}

const accentBg = {
  atmosphere: 'bg-haze',
  cosmic: 'bg-haze',
  silver: 'bg-haze',
  white: 'bg-paper-white',
}

const accentText = {
  atmosphere: 'text-ink',
  cosmic: 'text-ink',
  silver: 'text-ink',
  white: 'text-ink',
}

const sizeClass = {
  sm: 'w-8 h-8 text-base',
  md: 'w-11 h-11 text-xl',
  lg: 'w-14 h-14 text-2xl',
}

export default function ColorIcon({
  icon,
  accent = 'silver',
  size = 'md',
  className = '',
  ...props
}: ColorIconProps) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-[15px] ${accentBg[accent]} ${accentText[accent]} ${sizeClass[size]} ${className}`}
      {...props}
    >
      {icon}
    </div>
  )
}
