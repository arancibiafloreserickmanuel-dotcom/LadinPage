/** Ruido y utilidades compartidas por los shaders del ser y de la ciudad de cubos. */
export const COMMON = /* glsl */ `
float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 h33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
vec3 dirOf(float s) {
  float z = h11(s) * 2.0 - 1.0, a = h11(s + 7.7) * 6.2831853;
  return vec3(sqrt(max(0.0, 1.0 - z * z)) * vec2(cos(a), sin(a)), z);
}
/* h33 de cuatro esquinas a la vez: mismo resultado, una cuarta parte de instrucciones. El ruido se
   repite decenas de veces por shader, y de su tamaño depende lo que tarda en aparecer el ser. */
void hash4(vec4 x, vec4 y, float z, out vec4 a, out vec4 b, out vec4 c) {
  x = fract(x * 0.1031); y = fract(y * 0.1030);
  vec4 w = vec4(fract(z * 0.0973));
  vec4 d = x * (y + 33.33) + y * (x + 33.33) + w * (w + 33.33);
  x += d; y += d; w += d;
  a = fract((x + y) * w); b = fract((x + x) * y); c = fract((y + x) * x);
}
const vec4 CX = vec4(0.0, 1.0, 0.0, 1.0), CY = vec4(0.0, 0.0, 1.0, 1.0);
/* ruido de gradiente, -1..1 aprox. */
float gn(vec3 p) {
  vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec4 fx = f.x - CX, fy = f.y - CY, k = mix(vec4(1.0 - u.x), vec4(u.x), CX) * mix(vec4(1.0 - u.y), vec4(u.y), CY), a, b, c;
  hash4(i.x + CX, i.y + CY, i.z, a, b, c);
  float lo = dot((a * 2.0 - 1.0) * fx + (b * 2.0 - 1.0) * fy + (c * 2.0 - 1.0) * f.z, k);
  hash4(i.x + CX, i.y + CY, i.z + 1.0, a, b, c);
  float hi = dot((a * 2.0 - 1.0) * fx + (b * 2.0 - 1.0) * fy + (c * 2.0 - 1.0) * (f.z - 1.0), k);
  return 1.2 * mix(lo, hi, u.z);
}
/* tres ruidos por el precio de uno: el azar de cada esquina leído en otro orden */
vec3 gn3(vec3 p) {
  vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), o = vec3(0.0);
  vec4 fx = f.x - CX, fy = f.y - CY, k = mix(vec4(1.0 - u.x), vec4(u.x), CX) * mix(vec4(1.0 - u.y), vec4(u.y), CY), a, b, c;
  hash4(i.x + CX, i.y + CY, i.z, a, b, c);
  a = a * 2.0 - 1.0; b = b * 2.0 - 1.0; c = c * 2.0 - 1.0;
  vec3 lo = vec3(dot(a * fx + b * fy + c * f.z, k), dot(b * fx + c * fy + a * f.z, k), dot(c * fx + a * fy + b * f.z, k));
  hash4(i.x + CX, i.y + CY, i.z + 1.0, a, b, c);
  a = a * 2.0 - 1.0; b = b * 2.0 - 1.0; c = c * 2.0 - 1.0;
  float g = f.z - 1.0;
  vec3 hi = vec3(dot(a * fx + b * fy + c * g, k), dot(b * fx + c * fy + a * g, k), dot(c * fx + a * fy + b * g, k));
  return 1.2 * mix(lo, hi, u.z);
}
/* celdas: x = distancia al centro más cercano, y = distancia al borde entre celdas */
vec4 cells4(vec3 i, vec3 f, float t, float z) {
  vec4 a, b, c;
  hash4(i.x + CX, i.y + CY, i.z + z, a, b, c);
  a = CX + 0.5 + 0.30 * sin(t + 6.2831 * a) - f.x;
  b = CY + 0.5 + 0.30 * sin(t + 6.2831 * b) - f.y;
  c = z + 0.5 + 0.30 * sin(t + 6.2831 * c) - f.z;
  return a * a + b * b + c * c;
}
vec2 cells(vec3 p, float t) {
  // basta mirar las 8 casillas vecinas porque los centros se mueven poco
  p -= 0.5;
  vec3 i = floor(p), f = fract(p) + 0.5;
  vec4 a = cells4(i, f, t, 0.0), b = cells4(i, f, t, 1.0);
  vec4 lo = min(a, b), hi = max(a, b);                     // las dos menores de las ocho
  vec2 l = min(lo.xy, lo.zw), h = min(max(lo.xy, lo.zw), min(hi.xy, hi.zw));
  float m = min(l.x, l.y), n = min(max(l.x, l.y), min(h.x, h.y));
  return vec2(sqrt(m), sqrt(n) - sqrt(m));
}
`

/**
 * Cubo de vidrio visto por dentro sin transparencias reales: desde el punto de la cara se sigue la mirada hasta la
 * pared del fondo, y de camino se cruza un cubo interior. Cuesta lo mismo que un cubo macizo.
 */
export const GLASS = /* glsl */ `
// distancia a la arista más cercana de un punto que está sobre la caja
float edgeOf(vec3 p, vec3 hs) {
  vec3 d = abs(hs - abs(p));
  return d.x + d.y + d.z - min(d.x, min(d.y, d.z)) - max(d.x, max(d.y, d.z));
}
float hair(float e, float w, float px) { return (1.0 - smoothstep(w * 0.5, w + px, e)) * min(1.0, w / px + 0.2); }
// milk: 0 ahumado, 1 lechoso · back: lo que se adivina en la pared del fondo
vec3 glass(vec3 p, vec3 rd, vec3 hs, vec3 n, float px, float milk, float seed, out vec3 wall) {
  vec3 m = 1.0 / (rd + vec3(1e-4) * (step(vec3(0.0), rd) * 2.0 - 1.0));
  vec3 t = (sign(m) * hs - p) * m;
  wall = p + rd * min(t.x, min(t.y, t.z));                        // donde la mirada toca el fondo
  float s = 2.0 * min(hs.x, min(hs.y, hs.z));
  vec3 hi = hs - s * 0.15, a = -p * m, b = abs(m) * hi;           // cubo interior
  vec3 near = a - b, far = a + b;
  float t0 = max(near.x, max(near.y, near.z)), t1 = min(far.x, min(far.y, far.z));
  float in_ = step(t0, t1) * step(0.0, t0);
  float e0 = edgeOf(p, hs), e1 = edgeOf(wall, hs), e2 = edgeOf(p + rd * t0, hi);
  float up = wall.y / hs.y * 0.5 + 0.5;
  float k = (wall.x + wall.z * 0.7) / s * 7.0 + seed * 40.0, i = floor(k);
  float streak = mix(fract(sin(i * 91.7) * 437.5), fract(sin((i + 1.0) * 91.7) * 437.5), smoothstep(0.0, 1.0, fract(k)));
  float fres = pow(max(0.0, 1.0 - abs(dot(n, rd))), 3.0);
  // lechoso: interior claro y marcos oscuros
  float c = 0.13 + 0.24 * up + 0.16 * streak * streak;
  c = mix(c, 0.030, hair(e1, 0.11 * s, px) * 0.75);
  c = mix(c * (1.0 + 0.16 * in_), 0.05, in_ * hair(e2, 0.05 * s, px) * 0.65);
  c = mix(c, 0.006, hair(e0, 0.085 * s, px) * 0.95);
  c += hair(e0, 0.012 * s, px) * 0.38;
  // ahumado: casi negro, solo los cantos atrapan luz
  float d = 0.006 + 0.022 * up * up + 0.030 * streak * streak * up;
  d += hair(e0, 0.014 * s, px) * (0.10 + 0.22 * fract(seed * 7.3)) + hair(e1, 0.02 * s, px) * 0.055 + in_ * hair(e2, 0.016 * s, px) * 0.05;
  return (mix(d, c, milk) + fres * mix(0.05, 0.22, milk)) * vec3(0.955, 0.98, 1.0);
}
`
