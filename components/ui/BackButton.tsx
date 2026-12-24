// «← Atrás»: el mismo botón para salir de un proyecto, de un área y del formulario.
export default function BackButton({ onClick, style, className = '', ownSound }: {
  onClick: () => void
  style?: React.CSSProperties
  className?: string
  /** La pantalla que se cierra ya hace su propio sonido */
  ownSound?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-sfx={ownSound ? 'own' : undefined}
      className={`inline-flex items-center transition-opacity hover:opacity-70 ${className}`}
      style={{
        gap: '10px', height: '40px', padding: '0 18px', borderRadius: '87.5px', border: 'none', cursor: 'pointer',
        background: '#e4e6ef', color: '#000000', whiteSpace: 'nowrap',
        fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '-0.02em',
        fontFamily: 'var(--font-inter, Inter, sans-serif)',
        ...style,
      }}
    >
      <span aria-hidden style={{ fontSize: '0.95rem', lineHeight: 1 }}>←</span>
      Atrás
    </button>
  )
}
