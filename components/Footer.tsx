import Link from 'next/link'
import { brandName, footerCopy } from '@/content/copy'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer
      style={{
        backgroundColor: '#000000',
        color:           '#a3a6b3',
        fontWeight: 400,
        padding:         '8vh 8vw 4vh',
      }}
    >
      <div
        className="grid grid-cols-1 sm:grid-cols-3"
        style={{ gap: '48px', maxWidth: '1200px', margin: '0 auto', paddingBottom: '5vh' }}
      >
        {/* Columna 1 — marca */}
        <div>
          <p className="font-display" style={{ color: '#ffffff', fontWeight: 400, fontSize: '1.3rem', margin: '0 0 10px' }}>
            {brandName}
          </p>
          <p style={{ fontSize: '0.85rem', lineHeight: 1.6, margin: 0 }}>
            {footerCopy.tagline}
          </p>
        </div>

        {/* Columna 2 — links */}
        <div>
          <p style={{ color: '#ffffff', fontSize: '0.8rem', letterSpacing: '-0.02em', textTransform: 'uppercase', margin: '0 0 16px' }}>
            Navegación
          </p>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
            {footerCopy.navLinks.map((link) => (
              <li key={link.label}>
                <Link href={link.href} style={{ color: '#a3a6b3', fontSize: '0.9rem', textDecoration: 'none' }}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Columna 3 — contacto */}
        <div>
          <p style={{ color: '#ffffff', fontSize: '0.8rem', letterSpacing: '-0.02em', textTransform: 'uppercase', margin: '0 0 16px' }}>
            Contacto
          </p>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
            <li style={{ fontSize: '0.9rem' }}>{footerCopy.contactEmail}</li>
            <li style={{ fontSize: '0.9rem' }}>{footerCopy.contactWhatsapp}</li>
          </ul>
        </div>
      </div>

      {/* Línea inferior */}
      <div
        style={{
          maxWidth:      '1200px',
          margin:        '0 auto',
          paddingTop:    '4vh',
          borderTop:     '1px solid #2b2e3a',
          display:       'flex',
          flexWrap:      'wrap',
          gap:           '16px',
          alignItems:    'center',
          justifyContent:'space-between',
          fontSize:      '0.8rem',
        }}
      >
        <p style={{ margin: 0 }}>
          © {year} {brandName}. Todos los derechos reservados.
        </p>
        <p style={{ margin: 0, color: '#a3a6b3' }}>
          Modelo 3D de iPhone: <a href="https://sketchfab.com/3d-models/iphone-15-pro-9e045e469d514fea9dda2ccd161f5fa3" target="_blank" rel="noopener noreferrer" style={{ color: '#a3a6b3', textDecoration: 'underline' }}>iPhone 15 Pro</a> por{' '}
          <a href="https://sketchfab.com/jnanbr07" target="_blank" rel="noopener noreferrer" style={{ color: '#a3a6b3', textDecoration: 'underline' }}>Sketcher (@jnanbr07)</a>, licencia{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" style={{ color: '#a3a6b3', textDecoration: 'underline' }}>CC BY 4.0</a>. Mano con luz volumétrica:{' '}
          <a href="https://github.com/cullenwebber/three-volumetric-light" target="_blank" rel="noopener noreferrer" style={{ color: '#a3a6b3', textDecoration: 'underline' }}>cullenwebber</a>.
        </p>
        <div style={{ display: 'flex', gap: '20px' }}>
          {footerCopy.legalLinks.map((link) => (
            <Link key={link.label} href={link.href} style={{ color: '#a3a6b3', textDecoration: 'none' }}>
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  )
}
