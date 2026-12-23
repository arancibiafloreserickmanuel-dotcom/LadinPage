// Portada en 3D a partir de capas (fondo, objeto y relieve): el objeto se desplaza
// según su relieve y queda nítido, y el fondo se barre desde el centro con grano.
// Con depth = 0 y blur = 0 dibuja exactamente el mural colgado en la pared.

export interface DepthState {
  /** Las cuatro esquinas en px CSS: arriba izq., arriba der., abajo der., abajo izq. */
  quad: number[]
  /** Redondeo de las esquinas, px CSS */
  radius: number
  /** Cursor, -1…1 */
  x: number
  y: number
  /** Cuánto relieve, 0…1 */
  depth: number
  /** Cuánto se barre el fondo, 0…1 */
  blur: number
  /** Aumento del objeto y del fondo */
  near: number
  far: number
  /** Giro, radianes */
  tilt: number
  /** Qué punto de la portada queda al centro y cuál se ve nítido (-0.5…0.5) */
  pan?: number[]
  focus?: number[]
}

export interface DepthView {
  draw(state: DepthState): void
  dispose(): void
}

const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uBack, uFront, uRelief;
uniform vec2 uQuad[4];   // en px del lienzo, con y hacia abajo
uniform float uRadius;
uniform vec2 uSize, uFit, uPointer, uPan, uFocus;
uniform float uDepth, uBlur, uNear, uFar, uTilt, uSharp;
out vec4 color;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float relief(vec2 q) { return texture(uRelief, q + 0.5).r; }

float cross2(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }

// qué punto (0…1) de la tarjeta deformada cae en el píxel p
vec2 onCard(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d) {
  vec2 e = b - a, f = d - a, g = a - b + c - d, h = p - a;
  float k2 = cross2(g, f), k1 = cross2(e, f) + cross2(h, g), k0 = cross2(h, e);
  if (abs(k2) < 0.001 * abs(k1)) return vec2((h.x * k1 + f.x * k0) / (e.x * k1 - g.x * k0), -k0 / k1);
  float w = k1 * k1 - 4.0 * k0 * k2;
  if (w < 0.0) return vec2(-1.0);
  w = sqrt(w);
  float v = (-k1 - w) * 0.5 / k2;
  float u = (h.x - f.x * v) / (e.x + g.x * v);
  if (u < 0.0 || u > 1.0 || v < 0.0 || v > 1.0) {
    v = (-k1 + w) * 0.5 / k2;
    u = (h.x - f.x * v) / (e.x + g.x * v);
  }
  return vec2(u, v);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 at = onCard(px, uQuad[0], uQuad[1], uQuad[2], uQuad[3]);
  if (at.x < 0.0 || at.y < 0.0 || at.x > 1.0 || at.y > 1.0) { color = vec4(0.0); return; }

  // el encuadre crece hasta que cabe todo el logo, sea cual sea la forma de la pantalla
  vec2 card = 0.5 * vec2(
    length(uQuad[1] - uQuad[0]) + length(uQuad[2] - uQuad[3]),
    length(uQuad[3] - uQuad[0]) + length(uQuad[2] - uQuad[1]));
  vec2 corner = abs(at - 0.5) * card - card * 0.5 + uRadius;
  float edge = 1.0 - smoothstep(-1.0, 0.5, length(max(corner, 0.0)) - uRadius);
  if (uRadius < 0.5) edge = 1.0;
  float ratio = card.x / card.y;
  // sin encuadre (áreas): igual que object-fit: cover sobre la portada cuadrada
  float tall = uFit.x > 0.0 ? max(uFit.y, uFit.x / ratio) / 1600.0 : min(1.0, 1.0 / ratio);
  vec2 p = (at - 0.5) * vec2(tall * ratio, tall);
  float c = cos(uTilt), s = sin(uTilt);
  p = mat2(c, -s, s, c) * p;

  float grain = hash(floor(gl_FragCoord.xy));

  // objeto: se busca qué punto del relieve queda delante de este píxel
  vec2 look = uPointer * 0.05 * uDepth;
  vec2 q0 = uPan + p / uNear;
  vec2 q = q0;
  for (int i = 0; i < 6; i++) {
    float h = relief(q);
    q = mix(q, uPan + (q0 - uPan) * (1.0 - 0.16 * uDepth * h) + look * (h - 0.25), 0.7);
  }
  float far = smoothstep(uSharp, uSharp + 0.32, length(q - uFocus));

  vec2 b = p / uFar - look * 0.5;
  vec3 back = vec3(0.0);
  vec4 front = vec4(0.0);
  float shade = 0.0;
  const int N = 22;
  for (int i = 0; i < N; i++) {
    float t = (float(i) + grain) / float(N);
    back += texture(uBack, 0.5 + uPan + b * (1.0 - uBlur * 0.55 * t)).rgb;
    front += texture(uFront, 0.5 + uFocus + (q - uFocus) * (1.0 - uBlur * 0.22 * far * t));
    float turn = (t + grain) * 6.2832 * 3.0;
    shade += texture(uFront, 0.5 + q0 - vec2(0.0, 0.022) - look * 0.6 + vec2(cos(turn), sin(turn)) * 0.045 * t).a;
  }
  back /= float(N); front /= float(N); shade /= float(N);
  back *= 1.0 - 0.5 * uDepth * shade;
  // el fondo se apaga hacia los bordes para que la vista vaya al logo
  back *= 1.0 - 0.28 * uBlur * smoothstep(0.25, 0.95, length(at - 0.5) * 1.5);

  // luz que sigue al cursor sobre el relieve
  vec2 e = vec2(0.006, 0.0);
  vec2 slope = vec2(relief(q + e.xy) - relief(q - e.xy), relief(q + e.yx) - relief(q - e.yx));
  float light = dot(slope, vec2(0.35, 0.7) - uPointer * 0.9) * 5.0 * uDepth;
  front.rgb = front.rgb * (1.0 + 0.55 * clamp(light, -1.0, 1.0)) + 0.11 * clamp(light, 0.0, 1.0) * front.a;

  vec3 rgb = back * (1.0 - front.a) + front.rgb;
  rgb += (hash(gl_FragCoord.xy + 7.0) - 0.5) * 0.05 * uBlur;
  color = vec4(clamp(rgb, 0.0, 1.0) * edge, edge);
}`

const loaded = new Map<string, Promise<HTMLImageElement[]>>()

/** Descarga las capas de una carpeta (una sola vez). */
export function loadLayers(folder: string) {
  let layers = loaded.get(folder)
  if (!layers) {
    layers = Promise.all(
      ['fondo', 'frente', 'relieve'].map(async (name) => {
        const img = new Image()
        img.src = `${folder}/${name}.webp`
        await img.decode()
        return img
      }),
    )
    layers.catch(() => loaded.delete(folder))
    loaded.set(folder, layers)
  }
  return layers
}

/** `null` si el equipo no tiene WebGL 2. */
export function createDepthView(canvas: HTMLCanvasElement, layers: HTMLImageElement[], mural: { fit: [number, number]; sharp: number }): DepthView | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('depth-view:', gl.getProgramInfoLog(program), gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join())
    return null
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const a = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)

  const u = (name: string) => gl.getUniformLocation(program, name)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  layers.forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    // el fondo sigue por reflejo si la pantalla pide más de lo que hay; el objeto no se repite
    const wrap = i === 0 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    gl.uniform1i(u(['uBack', 'uFront', 'uRelief'][i]), i)
  })
  gl.uniform2f(u('uFit'), ...mural.fit)
  gl.uniform1f(u('uSharp'), mural.sharp)
  const at = Object.fromEntries(['uQuad', 'uRadius', 'uSize', 'uPointer', 'uDepth', 'uBlur', 'uNear', 'uFar', 'uTilt', 'uPan', 'uFocus'].map((n) => [n, u(n)]))

  return {
    draw({ quad, radius, x, y, depth, blur, near, far, tilt, pan = [0, 0], focus = [0, 0] }) {
      const { width, height } = canvas
      const k = width / canvas.offsetWidth
      gl.viewport(0, 0, width, height)
      gl.uniform2f(at.uSize, width, height)
      gl.uniform2fv(at.uQuad, quad.map((v) => v * k))
      gl.uniform1f(at.uRadius, radius * k)
      gl.uniform2f(at.uPointer, x, y)
      gl.uniform1f(at.uDepth, depth)
      gl.uniform1f(at.uBlur, blur)
      gl.uniform1f(at.uNear, near)
      gl.uniform1f(at.uFar, far)
      gl.uniform1f(at.uTilt, tilt)
      gl.uniform2f(at.uPan, pan[0], pan[1])
      gl.uniform2f(at.uFocus, focus[0], focus[1])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
