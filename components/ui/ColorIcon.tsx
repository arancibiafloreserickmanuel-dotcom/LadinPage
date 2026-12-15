import { HTMLAttributes } from 'react'

interface ColorIconProps extends HTMLAttributes<HTMLDivElement> {
  /** SVG or image node to render inside */
  icon: React.ReactNode
  /** Accent color — NEVER arbitrary blue decoration; use only for active/state */
  accent?: 'atmosphere' | 'cosmic' | 'silver' | 'white'
  size?: 'sm' | 'md' | 'lg'
}

const accentBg = {
  atmosphere: '[background:rgba(29,111,238,0.12)]',
  cosmic: '[background:rgba(124,58,237,0.12)]',
  silver: '[background:rgba(148,163,184,0.12)]',
  white: '[background:rgba(248,250,252,0.08)]',
}

const accentText = {
  atmosphere: 'text-atmosphere',
  cosmic: 'text-cosmic',
  silver: 'text-silver-mist',
  white: 'text-soft-white',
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
      className={`inline-flex items-center justify-center rounded-xl ${accentBg[accent]} ${accentText[accent]} ${sizeClass[size]} ${className}`}
      {...props}
    >
      {icon}
    </div>
  )
}
