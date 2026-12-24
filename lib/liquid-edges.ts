// Cristal líquido en los costados: la parte de una imagen o un video que entra en la franja del borde
// se estira hacia afuera, hace cintura y brilla como vidrio. El centro sigue siendo el elemento normal;
// solo la franja se recorta y se redibuja en un lienzo puesto detrás (así el texto queda siempre encima).
// Referencia del movimiento: "Glass orb carousel that smears into liquid at the edges", de Dev (@imsethidev),
// en movin.design/video/glass-orb-slider
import { gsap } from './gsap-setup'

type Media = HTMLImageElement | HTMLVideoElement

const RADIUS = 16 // el mismo redondeo que las imágenes
const zoneFor = (width: number) => Math.min(110, Math.max(40, width * 0.07)) // angosta: el protagonista es la imagen

const VERTEX = `#version 300 es
in vec2 corner;
uniform vec4 uQuad;
uniform vec2 uSize;
out vec2 p;
void main() {
  p = mix(uQuad.xy, uQuad.zw, corner);
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 p;
out vec4 color;
uniform sampler2D uMap;
uniform vec4 uRect;
uniform vec2 uSize;
uniform float uZone, uSide, uTime;
void main() {
  float d = uSide < 0.0 ? p.x : uSize.x - p.x;
  float t = clamp(1.0 - d / uZone, 0.0, 1.0);      // 0 donde empieza la franja, 1 en el borde
  float from = d + uZone * 0.1 * t * t * t;        // hasta 1,4 veces más estirado en el borde
  float neck = smoothstep(0.0, 0.6, t) * (1.0 - smoothstep(0.6, 1.0, t));
  // la cintura se mide contra la franja: en una pantalla angosta no puede morder tanto como en una ancha
  float half_h = uRect.w * 0.5;
  float tall = 1.0 + (min(half_h * 0.03, uZone * 0.06) * smoothstep(0.7, 1.0, t)
                    - min(half_h * 0.12, uZone * 0.18) * neck) / half_h;
  float scale = uZone / 250.0;
  float cy = uRect.y + uRect.w * 0.5;
  vec2 q = vec2(uSide < 0.0 ? from : uSize.x - from, cy + (p.y - cy) / tall);
  float wave = t * t * scale;
  q.y += sin(p.x * 0.045 + uTime * 2.0) * 5.0 * wave;
  q.x += sin(q.y * 0.022 - uTime * 1.6) * 8.0 * wave;

  float radius = mix(${RADIUS}.0, min(40.0, min(uRect.z, uRect.w) * 0.2), t);
  vec2 half_ = uRect.zw * 0.5;
  vec2 b = abs(q - uRect.xy - half_) - half_ + radius;
  float sdf = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - radius;
  float alpha = clamp(0.5 - sdf / max(fwidth(sdf), 0.001), 0.0, 1.0);
  if (alpha <= 0.0) discard;

  vec2 uv = (q - uRect.xy) / uRect.zw;
  vec2 split = vec2(6.0 * wave / uRect.z, 0.0); // el borde del vidrio separa un poco los colores
  vec3 c = vec3(texture(uMap, uv + split).r, texture(uMap, uv).g, texture(uMap, uv - split).b);
  float rim = exp(sdf / 7.0) * t;
  float shine = exp(-pow((uv.y - 0.12) / 0.05, 2.0)) * t * t;
  c = mix(c, vec3(1.0), clamp(0.35 * rim + 0.15 * shine, 0.0, 1.0));
  color = vec4(c * alpha, alpha);
}`

export function liquidEdges(host: HTMLElement, items: Media[]) {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;'
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false })
  if (!gl) return () => {}

  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('liquid-edges:', gl.getProgramInfoLog(program))
    return () => {}
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const u = { quad: at('uQuad'), size: at('uSize'), rect: at('uRect'), zone: at('uZone'), side: at('uSide'), time: at('uTime') }
  host.prepend(canvas)

  // una textura por fuente; las imágenes se suben una sola vez y los videos en cada cuadro
  const textures = new Map<TexImageSource, WebGLTexture>()
  const posters = new Map<HTMLVideoElement, HTMLImageElement>()

  const sourceOf = (el: Media): HTMLImageElement | HTMLVideoElement | null => {
    if (el instanceof HTMLImageElement) return el.complete && el.naturalWidth ? el : null
    // un video que todavía no arrancó muestra su portada: hay que usar la misma
    if (el.poster && !el.played.length) {
      let poster = posters.get(el)
      if (!poster) {
        poster = new Image()
        poster.src = el.poster
        posters.set(el, poster)
      }
      return poster.complete && poster.naturalWidth ? poster : null
    }
    return el.readyState >= 2 ? el : null
  }

  const bind = (source: HTMLImageElement | HTMLVideoElement) => {
    let texture = textures.get(source)
    const fresh = !texture
    if (!texture) {
      texture = gl.createTexture()
      textures.set(source, texture)
    }
    gl.bindTexture(gl.TEXTURE_2D, texture)
    const still = source instanceof HTMLImageElement
    if (still && !fresh) return
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    if (still) gl.generateMipmap(gl.TEXTURE_2D)
    if (!fresh) return
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, still ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }

  const draw = (time: number) => {
    const box = canvas.getBoundingClientRect()
    if (box.bottom < 0 || box.top > window.innerHeight || !box.width) return
    const k = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(box.width * k)
    const h = Math.round(box.height * k)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    }
    gl.clear(gl.COLOR_BUFFER_BIT)
    const zone = zoneFor(box.width)
    gl.uniform2f(u.size, box.width, box.height)
    gl.uniform1f(u.zone, zone)
    gl.uniform1f(u.time, time)

    for (const el of items) {
      const r = el.getBoundingClientRect()
      const x = r.left - box.left
      const y = r.top - box.top
      const left = Math.max(0, zone - x) // cuánto del elemento cae en cada franja
      const right = Math.max(0, x + r.width - (box.width - zone))
      const near = (left > 0 || right > 0) && x < box.width && x + r.width > 0
      const source = near ? sourceOf(el) : null
      if (!source) {
        if (el.style.clipPath) el.style.clipPath = ''
        continue
      }
      // donde no se corta se deja margen, para no recortar la sombra
      const cut = (v: number) => (v > 0 ? `${Math.min(v, r.width)}px` : '-60px')
      el.style.clipPath = `inset(-60px ${cut(right)} -60px ${cut(left)})`
      bind(source)
      gl.uniform4f(u.rect, x, y, r.width, r.height)
      const spare = r.height * 0.06 // el borde se abre un poco más que la imagen
      for (const [side, size] of [[-1, left], [1, right]] as const) {
        if (!size) continue
        gl.uniform1f(u.side, side)
        gl.uniform4f(u.quad, side < 0 ? 0 : box.width - zone - 1, y - spare, side < 0 ? zone + 1 : box.width, y + r.height + spare)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }
  }
  // después de que GSAP mueve la tira en este mismo cuadro
  gsap.ticker.add(draw)

  return () => {
    gsap.ticker.remove(draw)
    items.forEach((el) => { el.style.clipPath = '' })
    textures.forEach((t) => gl.deleteTexture(t))
    gl.deleteProgram(program)
    gl.getExtension('WEBGL_lose_context')?.loseContext() // el lienzo es de usar y tirar: libera el contexto ya
    canvas.remove()
  }
}
