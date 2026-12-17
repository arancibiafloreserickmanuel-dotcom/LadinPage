import PageContent from '@/components/PageContent'
import FinalCTASection from '@/components/sections/FinalCTASection'
import NextPageBlock from '@/components/NextPageBlock'

// NOTA F7: se intentó lazy-load de estas 5 secciones con next/dynamic, pero
// en esta versión de Next.js/Turbopack (16.2.9) el wrapper que genera queda
// atascado en display:none de forma permanente (confirmado con claude-in-chrome:
// las secciones existen en el DOM con contenido real, pero su contenedor nunca
// pasa a visible) — un bug reproducible de esta versión, no una condición de
// carrera. Se revirtió a imports estáticos normales para garantizar que el
// contenido se vea; investigar de nuevo cuando Next actualice esta API.

export default function Page() {
  return (
    <main>
      <PageContent />

      {/* ── F6 — Confianza y cierre ────────────────────────────────────── */}
      <FinalCTASection />
      <NextPageBlock nextSlug="nosotros" nextName="Nosotros" href="/nosotros" />
    </main>
  )
}
