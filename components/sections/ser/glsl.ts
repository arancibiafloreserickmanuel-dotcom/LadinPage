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
/* ruido de gradiente, -1..1 aprox. */
float gn(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define G(o) dot(h33(i + o) * 2.0 - 1.0, f - o)
  return 1.2 * mix(
    mix(mix(G(vec3(0,0,0)), G(vec3(1,0,0)), u.x), mix(G(vec3(0,1,0)), G(vec3(1,1,0)), u.x), u.y),
    mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), u.x), mix(G(vec3(0,1,1)), G(vec3(1,1,1)), u.x), u.y), u.z);
}
vec3 gn3(vec3 p) { return vec3(gn(p), gn(p + 31.7), gn(p + 67.3)); }
/* celdas: x = distancia al centro más cercano, y = distancia al borde entre celdas */
vec2 cells(vec3 p, float t) {
  // basta mirar las 8 casillas vecinas porque los centros se mueven poco
  p -= 0.5;
  vec3 i = floor(p), f = fract(p) + 0.5;
  float a = 9.0, b = 9.0;
  for (int x = 0; x <= 1; x++) for (int y = 0; y <= 1; y++) for (int z = 0; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z));
    vec3 o = h33(i + g);
    o = 0.5 + 0.30 * sin(t + 6.2831 * o);
    float d = length(g + o - f);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return vec2(a, b - a);
}
`
