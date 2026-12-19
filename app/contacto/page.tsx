import type { Metadata } from 'next'
import { brandName } from '@/content/copy'
import ContactoPageClient from './ContactoPageClient'
import NextPageBlock from '@/components/NextPageBlock'

export const metadata: Metadata = {
  title: `Contáctanos — ${brandName}`,
}

export default function ContactoPage() {
  return (
    <>
      <ContactoPageClient />
      <NextPageBlock nextSlug="precios" nextName="Precios" href="/pricing" />
    </>
  )
}
