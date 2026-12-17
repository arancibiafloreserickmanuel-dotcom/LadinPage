'use client'

import { useId, useState } from 'react'

// Panel negro «vidrio líquido + gooey» para ir guardando los colores exactos elegidos.
// Arriba: color seleccionado (código editable) + botón Guardar.
// Abajo: paleta de colores guardados; los círculos se funden entre sí con un filtro gooey
// y el nuevo brota del vecino. Clic en uno = volver a seleccionarlo; × = quitarlo.

const isHex = (s: string) => /^#[0-9a-fA-F]{6}$/.test(s)

export default function ColorSaver({
  selected, onSelectedChange, saved, onSavedChange, max = 6,
}: {
  selected: string
  onSelectedChange: (hex: string) => void
  saved: string[]
  onSavedChange: (list: string[]) => void
  max?: number
}) {
  const gooId = `cs-goo-${useId().replace(/:/g, '')}`
  const [draft, setDraft] = useState<string | null>(null)
  const [justSaved, setJustSaved] = useState(false)
  const norm = selected.toLowerCase()
  const already = saved.some((c) => c.toLowerCase() === norm)
  const full = saved.length >= max

  const save = () => {
    if (already || full || !isHex(selected)) return
    onSavedChange([...saved, norm])
    setJustSaved(true)
    window.setTimeout(() => setJustSaved(false), 1200)
  }

  return (
    <div className="cs-card">
      <style>{CSS}</style>
      <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
        <filter id={gooId} x="-20%" y="-40%" width="140%" height="180%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
        </filter>
      </svg>

      <div className="cs-head">
        <div>
          <h4 className="cs-title">Paleta de colores guardados</h4>
          <p className="cs-sub">{saved.length}/{max} colores exactos</p>
        </div>
        <button type="button" className="cs-save" onClick={save} disabled={already || full || !isHex(selected)} data-done={justSaved}>
          <span>{justSaved ? 'Guardado ✓' : already ? 'Ya guardado' : full ? 'Paleta llena' : 'Guardar'}</span>
        </button>
      </div>

      <label className="cs-label" htmlFor={gooId + '-in'}>Color seleccionado</label>
      <div className="cs-field">
        <span className="cs-dot" style={{ background: isHex(selected) ? selected : '#000' }} />
        <input
          id={gooId + '-in'} value={draft ?? selected} spellCheck={false} maxLength={7}
          onChange={(e) => {
            const v = e.target.value.startsWith('#') ? e.target.value : '#' + e.target.value
            setDraft(v)
            if (isHex(v)) onSelectedChange(v.toLowerCase())
          }}
          onBlur={() => setDraft(null)}
        />
      </div>

      <div className="cs-swatches" role="list" aria-label="Colores guardados">
        {/* capa visual: se funden con el filtro gooey */}
        <div className="cs-goo" style={{ filter: `url(#${gooId})` }} aria-hidden="true">
          {saved.map((c) => <span key={c} className="cs-sw" style={{ background: c }} />)}
          {saved.length === 0 && <span className="cs-sw cs-empty" />}
        </div>
        {/* capa de botones, sin filtro */}
        <div className="cs-btns">
          {saved.map((c) => (
            <span key={c} role="listitem" className="cs-slot">
              <button type="button" className="cs-pick" aria-label={`Usar ${c}`} onClick={() => onSelectedChange(c)} />
              <button type="button" className="cs-rm" aria-label={`Quitar ${c}`} onClick={() => onSavedChange(saved.filter((x) => x !== c))}>×</button>
            </span>
          ))}
        </div>
      </div>
      <div className="cs-codes">
        {saved.map((c) => <span key={c}>{c.toUpperCase()}</span>)}
        {saved.length === 0 && <span className="cs-none">Aún no has guardado ninguno. Elige un color y pulsa Guardar.</span>}
      </div>
    </div>
  )
}

const CSS = `
.cs-card{position:relative;overflow:hidden;isolation:isolate;max-width:460px;padding:22px;border-radius:28px;color:#fff;
  background:radial-gradient(120% 90% at 0% 0%,rgba(255,255,255,.16),transparent 55%),linear-gradient(160deg,#17171b 0%,#050506 100%);
  border:1px solid rgba(255,255,255,.14);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 -24px 40px rgba(255,255,255,.03),0 24px 50px -18px rgba(0,0,0,.5)}
.cs-card::after{content:"";position:absolute;z-index:-1;left:-20%;top:-60%;width:140%;height:90%;background:linear-gradient(180deg,rgba(255,255,255,.09),transparent);border-radius:50%;pointer-events:none}
.cs-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:18px}
.cs-title{margin:0;font-size:1.02rem;font-weight:500;letter-spacing:-.02em}
.cs-sub{margin:4px 0 0;font-size:.8rem;color:rgba(255,255,255,.55)}
.cs-save{height:38px;padding:0 18px;border-radius:999px;border:1px solid rgba(255,255,255,.22);cursor:pointer;color:#fff;font:inherit;font-size:.85rem;font-weight:500;
  background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.06));-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 6px 16px -6px rgba(0,0,0,.6);transition:scale 220ms cubic-bezier(.22,1,.36,1),background 200ms ease,opacity 200ms ease;white-space:nowrap}
.cs-save:hover:not(:disabled){scale:1.05}
.cs-save:active:not(:disabled){scale:.95}
.cs-save:disabled{opacity:.5;cursor:default}
.cs-save[data-done="true"]{background:#fff;color:#000}
.cs-save:focus-visible,.cs-pick:focus-visible{outline:2px solid #fff;outline-offset:3px}
.cs-label{display:block;font-size:.75rem;color:rgba(255,255,255,.6);margin-bottom:8px}
.cs-field{display:flex;align-items:center;gap:12px;height:48px;padding:0 14px 0 8px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
.cs-dot{width:32px;height:32px;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.5),0 0 18px -2px currentColor;transition:background 120ms linear}
.cs-field input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#fff;font:inherit;font-family:ui-monospace,monospace;font-size:1rem;letter-spacing:.03em;text-transform:uppercase}
.cs-swatches{position:relative;margin-top:20px;height:52px}
.cs-goo,.cs-btns{position:absolute;inset:0;display:flex;align-items:center;padding-left:6px}
.cs-goo{pointer-events:none}
.cs-sw{flex:none;width:46px;height:46px;border-radius:50%;margin-right:-4px;animation:cs-pop 650ms cubic-bezier(.34,1.56,.64,1) both}
.cs-empty{background:rgba(255,255,255,.1);animation:none}
.cs-slot{position:relative;flex:none;width:42px;height:46px;margin-right:0}
.cs-pick{position:absolute;inset:0;border:0;background:transparent;border-radius:50%;cursor:pointer}
.cs-rm{position:absolute;top:-4px;right:-4px;width:18px;height:18px;border-radius:50%;border:0;background:#fff;color:#000;font-size:12px;line-height:1;cursor:pointer;opacity:0;scale:.6;transition:opacity 160ms ease,scale 200ms cubic-bezier(.34,1.56,.64,1)}
.cs-slot:hover .cs-rm,.cs-rm:focus-visible{opacity:1;scale:1}
.cs-codes{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:10px;font-family:ui-monospace,monospace;font-size:.68rem;color:rgba(255,255,255,.55)}
.cs-none{font-family:inherit;font-size:.8rem}
@keyframes cs-pop{0%{transform:scale(0) translateX(-30px)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){.cs-sw{animation:none}.cs-save,.cs-rm{transition-duration:1ms}}
`
