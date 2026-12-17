import type { Metadata } from 'next'
import { brandName } from '@/content/copy'
import NosotrosClient from './NosotrosClient'

export const metadata: Metadata = { title: `Nosotros — ${brandName}` }

export default function NosotrosPage() {
  return <NosotrosClient />
}
