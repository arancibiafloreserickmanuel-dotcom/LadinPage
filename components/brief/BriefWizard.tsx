'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { setMusicTrack } from '@/lib/music'
import { AnimatePresence, motion } from 'framer-motion'
import { categories } from '@/content/categories'
import { briefCopy, exportOptions, flagQuestions, fontList, getCategoryBrief } from '@/content/brief'
import { planTiers } from '@/content/plans'
import { createClient } from '@/lib/supabase/client'
import { getLenis } from '@/lib/lenis'
import LiquidToggle from '@/components/ui/LiquidToggle'
import WheelPicker from '@/components/ui/WheelPicker'
import FluidDockPicker from '@/components/ui/FluidDockPicker'
import { CheckList, RadioList } from '@/components/ui/LiquidCheck'
import LiquidSlider from '@/components/ui/LiquidSlider'
import PrimaryButton from '@/components/ui/PrimaryButton'
import BlossomPicker from '@/components/ui/BlossomPicker'
import ColorSaver from '@/components/ui/ColorSaver'
import ImportZone from '@/components/ui/ImportCard'

// Brief "Demo personalizada gratis": pantalla completa, una pregunta por pantalla,
// la pregunta se escribe sola (como un chat de IA) y debajo aparece el control de
// respuesta. Las preguntas se adaptan a la categoría del negocio.

interface Answers {
  name: string
  business: string
  noBizName: boolean
  categoryId: string
  bizType: string
  team: number
  pain: string
  modules: string[]
  flags: Record<string, boolean>
  budget: number
  payModel: string
  sysState: string
  sysName: string
  exportable: string[]
  codeAccess: string
  collab: string
  hasLogo: string
  logoFiles: File[]
  palette: string[]
  noPalette: boolean
  font: string
  files: File[]
  refs: string
  meet: string
  when: string
  phone: string
  instagram: string
}

const initial: Answers = {
  name: '', business: '', noBizName: false, categoryId: '', bizType: '', team: 3, pain: '', modules: [], flags: {},
  budget: 3000, payModel: '', sysState: '', sysName: '', exportable: [], codeAccess: '', collab: '',
  hasLogo: '', logoFiles: [], palette: [], noPalette: false, font: '', files: [], refs: '', meet: '', when: '',
  phone: '', instagram: '',
}

type Kind = 'welcome' | 'step' | 'review'
interface Step {
  id: string
  optional?: boolean
  show?: (a: Answers) => boolean
  prompt: (a: Answers) => string
  valid?: (a: Answers) => boolean
  body: (a: Answers, set: <K extends keyof Answers>(k: K, v: Answers[K]) => void, focusOk: boolean) => ReactNode
}

const INK = '#000000'
const MUTED = '#6b6f7b'
const LINE = '#e4e6ef'
const BG = '#f0f1fa'

const first = (a: Answers) => a.name.trim().split(/\s+/)[0] || ''
const fmtBs = (n: number) => 'Bs. ' + n.toLocaleString('es-BO')

// Rango del presupuesto según el modelo: el mínimo es el plan más barato de cada modelo.
const MIN_UNICO = Math.min(...planTiers.map((t) => t.offers.unico.price))
const MIN_SUB = Math.min(...planTiers.map((t) => t.offers.suscripcion.price))
const DEFAULT_SUB = 200 // la barra mensual arranca en Bs. 200 (el mínimo sigue siendo MIN_SUB)
const isSub = (a: Answers) => a.payModel === 'Suscripción mensual'
const budgetRange = (a: Answers) => (isSub(a)
  ? { min: MIN_SUB, max: 1500, step: 10, fmt: (n: number) => `${fmtBs(n)}/mes` }
  : { min: MIN_UNICO, max: 30000, step: 100, fmt: fmtBs })
const budgetText = (a: Answers) => { const r = budgetRange(a); return r.fmt(a.budget) + (a.budget >= r.max ? '+' : '') }

// ── piezas de UI ────────────────────────────────────────────────────────────
function Chips({ options, value, onChange }: { options: string[]; value: string | string[]; onChange: (v: string) => void; multi?: boolean }) {
  return <RadioList options={options} value={value as string} onChange={onChange} />
}

const bigInput: React.CSSProperties = {
  width: '100%', background: 'transparent', border: 'none', borderBottom: `2px solid ${INK}`, outline: 'none',
  fontSize: 'clamp(1.4rem, 3vw, 2.2rem)', padding: '8px 0 12px', color: INK, letterSpacing: '-0.02em', fontFamily: 'inherit',
}

function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <div
      style={{ display: 'flex', alignItems: 'center', gap: 16, width: '100%', padding: '14px 20px', borderRadius: 18, background: '#fff', border: `1px solid ${on ? INK : LINE}`, transition: 'border-color 180ms ease' }}
    >
      <span onClick={() => onChange(!on)} style={{ flex: 1, cursor: 'pointer' }}>
        <span style={{ display: 'block', color: INK, fontSize: '1rem' }}>{label}</span>
        {hint && <span style={{ display: 'block', color: MUTED, fontSize: '0.8rem', marginTop: 2 }}>{hint}</span>}
      </span>
      <LiquidToggle pressed={on} onChange={onChange} label={label} width={84} height={38} border={3} />
    </div>
  )
}

function BigSlider({ value, min, max, step, onChange, format, tail }: { value: number; min: number; max: number; step: number; onChange: (n: number) => void; format: (n: number) => string; tail?: string }) {
  return (
    <div>
      <div className="font-display" style={{ fontSize: 'clamp(2.6rem, 7vw, 5rem)', letterSpacing: '-0.04em', lineHeight: 1, color: INK }}>
        {format(value)}{value >= max && tail ? tail : ''}
      </div>
      <div style={{ marginTop: 28 }}>
        <LiquidSlider value={value} min={min} max={max} step={step} onChange={onChange} ariaLabel="Valor" />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', color: MUTED, fontSize: '0.8rem', marginTop: 6 }}>
        <span>{format(min)}</span><span>{format(max)}{tail ?? ''}</span>
      </div>
    </div>
  )
}

// luminancia para elegir texto legible sobre un color
function textOn(hex: string) {
  const h = hex.replace('#', '')
  if (h.length !== 6) return '#000'
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#000' : '#fff'
}
const igHandle = (s: string) => s.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '')
const igOk = (s: string) => /^[A-Za-z0-9._]{2,30}$/.test(igHandle(s))
const waOk = (s: string) => s.replace(/\D/g, '').length >= 7
const isHex = (s: string) => /^#[0-9a-fA-F]{6}$/.test(s)

function ColorStep({ a, set }: { a: Answers; set: <K extends keyof Answers>(k: K, v: Answers[K]) => void }) {
  const pal = a.palette
  const [cur, setCur] = useState('#f9a15d')
  const bg = pal[0] ?? '#ffffff'
  const accent = pal[1] ?? pal[0] ?? '#000000'
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'flex-start' }}>
        <BlossomPicker value={cur} onChange={setCur} />
        <div style={{ flex: '1 1 320px' }}>
          <ColorSaver selected={cur} onSelectedChange={setCur} saved={pal} onSavedChange={(l) => { set('palette', l); set('noPalette', false) }} max={6} />
        </div>
      </div>

      <div style={{ marginTop: 18, maxWidth: 520 }}>
        <Switch on={a.noPalette} onChange={(v) => { set('noPalette', v); if (v) set('palette', []) }} label="Aún no tengo paleta, propónganme una" />
      </div>

      {pal.length > 0 && (
        <div style={{ marginTop: 26 }}>
          <p style={{ margin: '0 0 8px', color: MUTED, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '-0.01em' }}>Así se va viendo</p>
          <div style={{ display: 'flex', height: 18, borderRadius: 9, overflow: 'hidden' }}>
            {pal.map((c, i) => <div key={i} style={{ flex: 1, background: isHex(c) ? c : '#fff', transition: 'background 200ms ease' }} />)}
          </div>
          <div style={{ marginTop: 14, borderRadius: 20, background: isHex(bg) ? bg : '#fff', color: textOn(bg), padding: '22px 24px', border: `1px solid ${LINE}`, transition: 'background 200ms ease' }}>
            <div className="font-display" style={{ fontSize: '1.5rem', letterSpacing: '-0.03em' }}>{a.business || 'Tu negocio'}</div>
            <div style={{ opacity: 0.7, fontSize: '0.9rem', marginTop: 4 }}>Así podría verse tu sistema</div>
            <span style={{ display: 'inline-block', marginTop: 14, padding: '10px 20px', borderRadius: 87.5, background: isHex(accent) ? accent : '#000', color: textOn(accent), fontSize: '0.85rem', textTransform: 'uppercase' }}>Reservar</span>
          </div>
        </div>
      )}
    </div>
  )
}

function loadFont(name: string) {
  // Solo se pide a Google Fonts la tipografía elegida (no se envía ningún dato del usuario).
  const id = 'bw-font-' + name.replace(/\W+/g, '-')
  if (document.getElementById(id)) return
  const l = document.createElement('link')
  l.id = id; l.rel = 'stylesheet'
  l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replace(/%20/g, '+')}&display=swap`
  document.head.appendChild(l)
}

function FontStep({ a, set }: { a: Answers; set: <K extends keyof Answers>(k: K, v: Answers[K]) => void }) {
  const [q, setQ] = useState('')
  const list = fontList.filter((f) => f.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 14)
  const pick = (f: string) => { set('font', f); loadFont(f) }
  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca una tipografía…" style={{ ...bigInput, fontSize: '1.3rem' }} aria-label="Buscar tipografía" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
        {list.map((f) => (
          <button key={f} type="button" onClick={() => pick(f)} aria-pressed={a.font === f}
            style={{ padding: '10px 18px', borderRadius: 87.5, cursor: 'pointer', border: `1px solid ${a.font === f ? INK : LINE}`, background: a.font === f ? INK : '#fff', color: a.font === f ? '#fff' : INK, fontSize: '0.95rem' }}>
            {f}
          </button>
        ))}
        {q.trim() && !fontList.some((f) => f.toLowerCase() === q.trim().toLowerCase()) && (
          <button type="button" onClick={() => pick(q.trim())} style={{ padding: '10px 18px', borderRadius: 87.5, cursor: 'pointer', border: `1px dashed ${INK}`, background: 'transparent', fontSize: '0.95rem' }}>
            Usar «{q.trim()}»
          </button>
        )}
      </div>
      {a.font && (
        <div style={{ marginTop: 22, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 20, padding: '20px 24px' }}>
          <p style={{ margin: 0, color: MUTED, fontSize: '0.75rem', textTransform: 'uppercase' }}>{a.font}</p>
          <p style={{ margin: '6px 0 0', fontFamily: `"${a.font}", sans-serif`, fontSize: 'clamp(1.5rem, 3vw, 2.4rem)', color: INK, lineHeight: 1.15 }}>
            Así se verá {a.business || 'tu negocio'}. Aa Bb Cc 123
          </p>
        </div>
      )}
      <div style={{ marginTop: 16, maxWidth: 520 }}>
        <Switch on={a.font === 'Aún no tengo'} onChange={(v) => set('font', v ? 'Aún no tengo' : '')} label="No tengo tipografía, propónganme una" />
      </div>
    </div>
  )
}

// Texto que se escribe solo, como un chat de IA
function Typed({ text, instant, onDone }: { text: string; instant: boolean; onDone: () => void }) {
  const [n, setN] = useState(instant ? text.length : 0)
  const done = useRef(false)
  const cb = useRef(onDone); cb.current = onDone
  useEffect(() => {
    if (n >= text.length) { if (!done.current) { done.current = true; cb.current() } return }
    const t = setTimeout(() => setN((v) => Math.min(text.length, v + 1)), 24 + Math.random() * 22)
    return () => clearTimeout(t)
  }, [n, text])
  return (
    <h2
      className="font-display" onClick={() => setN(text.length)}
      style={{ margin: 0, color: INK, fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1.05, fontSize: 'clamp(1.9rem, 4.6vw, 4rem)', minHeight: '2.2em', cursor: 'default' }}
      aria-label={text}
    >
      {text.slice(0, n)}
      {n < text.length && <span className="bw-caret" aria-hidden />}
    </h2>
  )
}

// ── pasos ───────────────────────────────────────────────────────────────────
function buildSteps(): Step[] {
  const catOf = (a: Answers) => categories.find((c) => c.id === a.categoryId)
  return [
    {
      id: 'name', valid: (a) => a.name.trim().length > 1,
      prompt: () => 'Primero lo primero: ¿cómo te llamas?',
      body: (a, set, ok) => <input autoFocus={ok} style={bigInput} value={a.name} onChange={(e) => set('name', e.target.value)} placeholder="Escribe tu nombre" aria-label="Tu nombre" />,
    },
    {
      id: 'business', valid: (a) => a.noBizName || a.business.trim().length > 1,
      prompt: (a) => `Mucho gusto${first(a) ? ', ' + first(a) : ''}. ¿Cómo se llama tu negocio? Si aún no tiene nombre, no pasa nada.`,
      body: (a, set, ok) => (
        <div style={{ display: 'grid', gap: 26 }}>
          <input autoFocus={ok} disabled={a.noBizName} style={{ ...bigInput, opacity: a.noBizName ? 0.35 : 1 }} value={a.business} onChange={(e) => set('business', e.target.value)} placeholder="Nombre del negocio" aria-label="Nombre del negocio" />
          <div style={{ maxWidth: 520 }}>
            <Switch on={a.noBizName} onChange={(v) => { set('noBizName', v); if (v) set('business', '') }} label="Todavía no tiene nombre" hint="Lo definimos juntos en la reunión" />
          </div>
        </div>
      ),
    },
    {
      id: 'category', valid: (a) => !!a.categoryId,
      prompt: (a) => `¿En qué área está ${a.business.trim() || 'tu negocio'}? Así adaptamos las preguntas.`,
      body: (a, set) => (
        <FluidDockPicker
          items={categories.map((c) => ({ id: c.id, image: c.portada ?? c.businesses[0]?.image ?? '', title: c.name }))}
          chosen={a.categoryId}
          onChoose={(id) => { if (id !== a.categoryId) { set('categoryId', id); set('bizType', ''); set('modules', []) } }}
        />
      ),
    },
    {
      id: 'bizType', valid: (a) => a.bizType.trim().length > 1,
      prompt: (a) => `¿Y qué tipo de negocio es dentro de ${catOf(a)?.name ?? 'esa área'}?`,
      body: (a, set, ok) => {
        const names = (catOf(a)?.businesses ?? []).map((b) => b.name)
        const other = a.bizType !== '' && !names.includes(a.bizType)
        return (
          <div>
            <WheelPicker
              items={[...(catOf(a)?.businesses ?? []).map((b) => ({ id: b.name, label: b.name, image: b.image })), { id: 'Otro', label: 'Otro' }]}
              chosen={other ? 'Otro' : a.bizType}
              onChoose={(n) => set('bizType', n === 'Otro' ? ' ' : n)}
            />
            {other && <input autoFocus={ok} style={{ ...bigInput, marginTop: 22 }} value={a.bizType.trim() === '' ? '' : a.bizType} onChange={(e) => set('bizType', e.target.value || ' ')} placeholder="Cuéntanos cuál" aria-label="Otro tipo de negocio" />}
          </div>
        )
      },
    },
    {
      id: 'team', prompt: (a) => `¿Cuántas ${getCategoryBrief(a.categoryId).teamLabel}?`,
      body: (a, set) => <BigSlider value={a.team} min={1} max={50} step={1} onChange={(n) => set('team', n)} format={(n) => String(n)} tail="+" />,
    },
    {
      id: 'pain', optional: true,
      prompt: (a) => `¿Qué es lo que más te complica hoy en ${a.business.trim() || 'tu negocio'}? Cuéntalo con tus palabras.`,
      body: (a, set, ok) => <textarea autoFocus={ok} rows={4} style={{ ...bigInput, resize: 'none', borderBottom: `2px solid ${INK}`, fontSize: 'clamp(1.1rem, 2.2vw, 1.5rem)' }} value={a.pain} onChange={(e) => set('pain', e.target.value)} placeholder="Ej.: llevo las citas en un cuaderno y se me cruzan…" aria-label="Tu mayor complicación" />,
    },
    {
      id: 'modules', optional: true,
      prompt: (a) => `Para un negocio de ${catOf(a)?.name ?? 'tu área'}, esto suele servir. Marca lo que te interesa.`,
      body: (a, set) => <CheckList options={getCategoryBrief(a.categoryId).modules} value={a.modules} onChange={(m) => set('modules', m)} />,
    },
    {
      id: 'flags', optional: true,
      prompt: () => 'Activa lo que aplique a tu caso.',
      body: (a, set) => (
        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
          {flagQuestions.map((f) => <Switch key={f.id} on={!!a.flags[f.id]} onChange={(v) => set('flags', { ...a.flags, [f.id]: v })} label={f.label} hint={f.hint} />)}
        </div>
      ),
    },
    {
      id: 'payModel', valid: (a) => !!a.payModel,
      prompt: () => '¿Cómo prefieres pagarlo? Así ajustamos el rango de presupuesto.',
      body: (a, set) => (
        <Chips options={['Pago único', 'Suscripción mensual', 'No sé, asesórenme']} value={a.payModel}
          onChange={(v) => { set('payModel', v); set('budget', v === 'Suscripción mensual' ? Math.max(MIN_SUB, DEFAULT_SUB) : MIN_UNICO) }} />
      ),
    },
    {
      id: 'budget',
      prompt: (a) => (isSub(a) ? '¿Cuánto podrías pagar al mes? Mueve la barra.' : '¿Con qué presupuesto cuentas, más o menos? Mueve la barra.'),
      body: (a, set) => {
        const r = budgetRange(a)
        return <BigSlider value={Math.max(a.budget, r.min)} min={r.min} max={r.max} step={r.step} onChange={(n) => set('budget', n)} format={r.fmt} tail="+" />
      },
    },
    {
      id: 'sysState', valid: (a) => !!a.sysState,
      prompt: () => '¿Cómo llevas tu negocio hoy?',
      body: (a, set) => <Chips options={['En papel o cuaderno', 'Excel / hojas de cálculo', 'Ya uso un sistema o programa', 'No llevo nada aún']} value={a.sysState} onChange={(v) => set('sysState', v)} />,
    },
    {
      id: 'system', show: (a) => a.sysState === 'Ya uso un sistema o programa',
      prompt: () => 'Podemos extraer los datos de tu sistema actual y pasarlos al nuevo. Cuéntanos cómo es.',
      body: (a, set) => (
        <div style={{ display: 'grid', gap: 26 }}>
          <input style={bigInput} value={a.sysName} onChange={(e) => set('sysName', e.target.value)} placeholder="¿Cómo se llama el sistema?" aria-label="Nombre del sistema actual" />
          <div>
            <p style={{ margin: '0 0 10px', color: MUTED, fontSize: '0.85rem' }}>¿Se pueden exportar sus datos? (marca todo lo que aplique)</p>
            <CheckList options={exportOptions} value={a.exportable} onChange={(m) => set('exportable', m)} />
          </div>
          <div>
            <p style={{ margin: '0 0 10px', color: MUTED, fontSize: '0.85rem' }}>¿Tienes acceso al código o a la base de datos?</p>
            <Chips options={['Sí', 'No', 'No sé']} value={a.codeAccess} onChange={(v) => set('codeAccess', v)} />
          </div>
          <div>
            <p style={{ margin: '0 0 10px', color: MUTED, fontSize: '0.85rem' }}>¿Te interesa un trabajo colaborativo con quien lo creó?</p>
            <Chips options={['Sí', 'No', 'No sé']} value={a.collab} onChange={(v) => set('collab', v)} />
          </div>
        </div>
      ),
    },
    {
      id: 'logo', optional: true,
      prompt: () => '¿Ya tienes logo?',
      body: (a, set) => (
        <div style={{ display: 'grid', gap: 20 }}>
          <Chips options={['Sí, tengo logo', 'Está en proceso', 'No tengo']} value={a.hasLogo} onChange={(v) => set('hasLogo', v)} />
          {a.hasLogo === 'Sí, tengo logo' && <ImportZone files={a.logoFiles} onChange={(f) => set('logoFiles', f)} accept="image/*,.svg,.pdf,.ai" label="Importar logo" />}
        </div>
      ),
    },
    {
      id: 'colors', optional: true,
      prompt: () => '¿Tienes paleta de colores? Añádelos y mira cómo se van viendo.',
      body: (a, set) => <ColorStep a={a} set={set} />,
    },
    {
      id: 'font', optional: true,
      prompt: () => '¿Alguna tipografía en mente? Búscala.',
      body: (a, set) => <FontStep a={a} set={set} />,
    },
    {
      id: 'files', optional: true,
      prompt: (a) => `Si ya tienes material de ${a.business.trim() || 'tu negocio'}, súbelo: fotos, inventario, formularios llenos… (opcional)`,
      body: (a, set) => <ImportZone files={a.files} onChange={(f) => set('files', f)} label="Importar" hint="fotos, inventario (Excel/PDF), formularios" />,
    },
    {
      id: 'refs', optional: true,
      prompt: () => '¿Algún sitio, app o negocio que te guste como referencia? ¿Y cómo prefieres que nos reunamos?',
      body: (a, set) => (
        <div style={{ display: 'grid', gap: 24 }}>
          <input style={bigInput} value={a.refs} onChange={(e) => set('refs', e.target.value)} placeholder="Links o nombres de referencia" aria-label="Referencias" />
          <Chips options={['Presencial', 'Videollamada', 'Por WhatsApp']} value={a.meet} onChange={(v) => set('meet', v)} />
          <input style={{ ...bigInput, fontSize: '1.2rem' }} value={a.when} onChange={(e) => set('when', e.target.value)} placeholder="¿Qué días u horarios te vienen bien?" aria-label="Horarios" />
        </div>
      ),
    },
    {
      id: 'contact', valid: (a) => waOk(a.phone) || igOk(a.instagram),
      prompt: (a) => `Último paso${first(a) ? ', ' + first(a) : ''}: ¿a dónde te escribimos?`,
      body: (a, set, ok) => (
        <div style={{ display: 'grid', gap: 22 }}>
          <input autoFocus={ok} type="tel" inputMode="tel" style={bigInput} value={a.phone} onChange={(e) => set('phone', e.target.value.replace(/[^\d+\s()-]/g, ''))} placeholder="Tu número de WhatsApp (ej. +591 7XXXXXXX)" aria-label="WhatsApp" />
          <input style={bigInput} value={a.instagram} onChange={(e) => set('instagram', e.target.value)} placeholder="Tu usuario de Instagram (ej. @minegocio)" aria-label="Usuario de Instagram" autoCapitalize="none" spellCheck={false} />
          <p style={{ margin: 0, color: MUTED, fontSize: '0.85rem' }}>Con uno de los dos basta: por ahí te escribimos.</p>
        </div>
      ),
    },
  ]
}

function buildMessage(a: Answers): string {
  const cat = categories.find((c) => c.id === a.categoryId)?.name ?? a.categoryId
  const flags = flagQuestions.filter((f) => a.flags[f.id]).map((f) => f.label)
  const L: string[] = [
    `BRIEF — DEMO PERSONALIZADA`,
    `Nombre: ${a.name}`, `Negocio: ${a.business.trim() || 'Aún sin nombre'}`, `Categoría: ${cat} › ${a.bizType.trim()}`, `Equipo: ${a.team}${a.team >= 50 ? '+' : ''} personas`,
    `Complicación principal: ${a.pain.trim() || '—'}`,
    `Módulos de interés: ${a.modules.join(', ') || '—'}`,
    `Necesidades: ${flags.join(', ') || '—'}`,
    `Presupuesto: ${budgetText(a)} · Pago: ${a.payModel || '—'}`,
    `Hoy lo lleva en: ${a.sysState}`,
  ]
  if (a.sysState === 'Ya uso un sistema o programa')
    L.push(`Sistema actual: ${a.sysName.trim() || '—'} · Exportable: ${a.exportable.join(', ') || '—'} · Acceso a código/BD: ${a.codeAccess || '—'} · Trabajo colaborativo: ${a.collab || '—'}`)
  L.push(
    `Logo: ${a.hasLogo || '—'}${a.logoFiles.length ? ` (archivos: ${a.logoFiles.map((f) => f.name).join(', ')})` : ''}`,
    `Paleta: ${a.noPalette ? 'proponer una' : a.palette.join(', ') || '—'}`,
    `Tipografía: ${a.font || '—'}`,
    `Archivos por enviar: ${a.files.map((f) => f.name).join(', ') || '—'}`,
    `Referencias: ${a.refs.trim() || '—'}`,
    `Reunión: ${a.meet || '—'} · Horarios: ${a.when.trim() || '—'}`,
    `WhatsApp: ${a.phone.trim() || '—'}`,
    `Instagram: ${igHandle(a.instagram) ? '@' + igHandle(a.instagram) : '—'}`,
  )
  return L.join('\n')
}

// ── componente principal ────────────────────────────────────────────────────
export default function BriefWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [a, setA] = useState<Answers>(initial)
  const [idx, setIdx] = useState(-1) // -1 bienvenida, steps.length = revisión
  const [typed, setTyped] = useState(false)
  const [status, setStatus] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle')
  const [mounted, setMounted] = useState(false)
  const seen = useRef<Set<string>>(new Set())
  const reduce = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  const set = useCallback(<K extends keyof Answers>(k: K, v: Answers[K]) => setA((p) => ({ ...p, [k]: v })), [])
  const all = useMemo(buildSteps, [])
  const steps = all.filter((s) => !s.show || s.show(a))
  const total = steps.length
  const kind: Kind = idx < 0 ? 'welcome' : idx >= total ? 'review' : 'step'
  const step = kind === 'step' ? steps[idx] : null

  useEffect(() => setMounted(true), [])
  // Música del formulario (ver SONIDOS.md §9): pasa a `brief` al abrir y vuelve a `home` al cerrar
  useEffect(() => {
    if (!open) return
    setMusicTrack('brief')
    return () => setMusicTrack('home')
  }, [open])
  useEffect(() => {
    if (!open) return
    getLenis()?.stop()
    document.body.style.overflow = 'hidden'
    return () => { getLenis()?.start(); document.body.style.overflow = '' }
  }, [open])
  useEffect(() => {
    if (!open) return
    setA(initial); setIdx(-1); setStatus('idle'); seen.current = new Set()
  }, [open])

  const canNext = kind === 'step' ? (step!.valid ? step!.valid(a) : true) : true
  const go = useCallback((d: number) => {
    setTyped(false)
    setIdx((i) => Math.max(-1, Math.min(total, i + d)))
  }, [total])

  const submit = async () => {
    setStatus('sending')
    const supabase = createClient()
    const { error } = await supabase.from('contact_messages').insert({
      user_id: null,
      name: a.name.trim(),
      email: '',
      phone: a.phone.trim() || null,
      subject: `Demo personalizada — ${a.business.trim() || a.name.trim()}`,
      message: buildMessage(a),
      status: 'unread',
    })
    setStatus(error ? 'error' : 'ok')
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Enter' && kind === 'step' && canNext && typed && !(e.target instanceof HTMLTextAreaElement && !e.ctrlKey)) { e.preventDefault(); go(1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, kind, canNext, typed, go, onClose])

  if (!mounted || !open) return null

  const prompt = step ? step.prompt(a) : ''
  const visited = step ? seen.current.has(step.id) : false
  const progress = kind === 'welcome' ? 0 : kind === 'review' ? 100 : ((idx + 1) / (total + 1)) * 100

  const shell = (children: ReactNode) => (
    <div role="dialog" aria-modal="true" aria-label="Brief de demo personalizada" data-lenis-prevent
      style={{ position: 'fixed', inset: 0, zIndex: 10001, background: BG, color: INK, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
      <style>{`
        .bw-caret{display:inline-block;width:.07em;height:.9em;background:#000;margin-left:.06em;vertical-align:-.08em;animation:bwblink 1s steps(1) infinite}
        @keyframes bwblink{50%{opacity:0}}
        .bw-strike{position:relative;color:#6b6f7b}
        .bw-strike:after{content:"";position:absolute;left:-4%;right:-4%;top:52%;height:3px;background:#e5412d;transform:rotate(-8deg)}
      `}</style>
      <div style={{ position: 'sticky', top: 0, zIndex: 2, background: BG }}>
        <div style={{ height: 4, background: LINE }}><div style={{ height: '100%', width: `${progress}%`, background: INK, transition: 'width 400ms ease' }} /></div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px max(16px, 4vw)' }}>
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: MUTED, letterSpacing: '-0.01em' }}>
            {kind === 'step' ? `Pregunta ${idx + 1} de ${total}` : briefCopy.eyebrow}
          </span>
          <button type="button" onClick={onClose} aria-label="Cerrar" style={{ border: `1px solid ${LINE}`, background: '#fff', width: 42, height: 42, borderRadius: '50%', cursor: 'pointer', fontSize: 18 }}>×</button>
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '4vh max(20px, 6vw) 6vh', maxWidth: 1100, width: '100%', margin: '0 auto' }}>
        {children}
      </div>
    </div>
  )

  let content: ReactNode
  if (status === 'ok') {
    content = (
      <div>
        <h2 className="font-display" style={{ margin: 0, fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1.05, fontSize: 'clamp(2rem, 5vw, 4.2rem)' }}>{briefCopy.successTitle}</h2>
        <p style={{ color: MUTED, fontSize: '1.1rem', maxWidth: 560, margin: '24px 0 36px', lineHeight: 1.5 }}>{briefCopy.successBody}</p>
        <PrimaryButton size="lg" onClick={onClose}>Cerrar</PrimaryButton>
      </div>
    )
  } else if (kind === 'welcome') {
    content = (
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 87.5, padding: '10px 22px', marginBottom: 28 }}>
          <span className="bw-strike" style={{ fontSize: '1.2rem' }}>{briefCopy.regularPrice}</span>
          <span style={{ background: INK, color: '#fff', borderRadius: 87.5, padding: '6px 16px', fontSize: '0.95rem', letterSpacing: '0.02em' }}>{briefCopy.free}</span>
        </div>
        <h2 className="font-display" style={{ margin: 0, fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1.02, fontSize: 'clamp(2.2rem, 6vw, 5.2rem)' }}>{briefCopy.welcomeTitle}</h2>
        <p style={{ color: MUTED, fontSize: '1.1rem', maxWidth: 620, margin: '28px 0 12px', lineHeight: 1.5 }}>{briefCopy.welcomeBody}</p>
        <p style={{ color: INK, fontSize: '0.95rem', margin: '0 0 36px' }}>{all.length - 1} preguntas aprox. · unos 5 minutos · puedes omitir las opcionales</p>
        <PrimaryButton size="lg" onClick={() => go(1)}>{briefCopy.start}</PrimaryButton>
      </div>
    )
  } else if (kind === 'review') {
    const rows: [string, string][] = [
      ['Nombre', a.name], ['Negocio', `${a.business.trim() || 'Aún sin nombre'} · ${a.bizType.trim()}`], ['Equipo', `${a.team}${a.team >= 50 ? '+' : ''} personas`],
      ['Presupuesto', `${budgetText(a)}${a.payModel ? ' · ' + a.payModel : ''}`],
      ['Módulos', a.modules.join(', ') || '—'], ['Hoy lo lleva en', a.sysState], ['Paleta', a.noPalette ? 'Proponer una' : a.palette.join(' ') || '—'],
      ['Tipografía', a.font || '—'], ['Archivos', String(a.files.length + a.logoFiles.length)], ['WhatsApp', a.phone.trim() || '—'], ['Instagram', igHandle(a.instagram) ? '@' + igHandle(a.instagram) : '—'],
    ]
    content = (
      <div>
        <h2 className="font-display" style={{ margin: 0, fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1.05, fontSize: 'clamp(2rem, 4.6vw, 4rem)' }}>
          Revisa tu brief y lo enviamos.
        </h2>
        <dl style={{ margin: '28px 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
          {rows.map(([k, v]) => (
            <div key={k} style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 18, padding: '14px 18px' }}>
              <dt style={{ color: MUTED, fontSize: '0.72rem', textTransform: 'uppercase' }}>{k}</dt>
              <dd style={{ margin: '4px 0 0', fontSize: '1rem', wordBreak: 'break-word' }}>{v}</dd>
            </div>
          ))}
        </dl>
        {a.files.length + a.logoFiles.length > 0 && <p style={{ color: MUTED, fontSize: '0.85rem', margin: '0 0 18px' }}>Anotamos los nombres de tus archivos; te diremos cómo enviarlos.</p>}
        {status === 'error' && <p style={{ color: '#e5412d', margin: '0 0 14px' }}>{briefCopy.errorMsg}</p>}
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <PrimaryButton size="lg" onClick={submit} disabled={status === 'sending'}>{status === 'sending' ? 'Enviando…' : 'Enviar brief'}</PrimaryButton>
          <PrimaryButton size="lg" variant="outline" onClick={() => go(-1)}>Volver</PrimaryButton>
        </div>
      </div>
    )
  } else if (step) {
    content = (
      <div key={step.id}>
        <Typed text={prompt} instant={reduce || visited} onDone={() => { seen.current.add(step.id); setTyped(true) }} />
        <AnimatePresence>
          {(typed || visited || reduce) && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: 'easeOut' }} style={{ marginTop: 'clamp(20px, 4vh, 44px)' }}>
              {step.body(a, set, true)}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 36, flexWrap: 'wrap' }}>
                <PrimaryButton size="lg" onClick={() => go(1)} disabled={!canNext}>Continuar</PrimaryButton>
                {idx > 0 && <button type="button" onClick={() => go(-1)} style={{ border: 'none', background: 'transparent', color: MUTED, cursor: 'pointer', fontSize: '0.95rem' }}>← Atrás</button>}
                {step.optional && <button type="button" onClick={() => go(1)} style={{ border: 'none', background: 'transparent', color: MUTED, cursor: 'pointer', fontSize: '0.95rem' }}>Omitir</button>}
                <span style={{ color: MUTED, fontSize: '0.78rem' }}>o presiona Enter ↵</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  return createPortal(shell(content), document.body)
}
