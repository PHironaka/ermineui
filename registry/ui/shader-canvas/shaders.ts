/**
 * Ready-made fragment shaders (GLSL ES 1.00, so they run on WebGL 1 and 2). Each one is drawn in the
 * theme's colours, quietly enough to sit behind text, and leans towards the pointer.
 */

/** What every preset declares. Start a shader of your own with it to get the same uniforms. */
export const shaderHeader = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_pixel_ratio;
uniform vec3 u_background;
uniform vec3 u_foreground;
uniform vec3 u_primary;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p *= 2.02;
    amplitude *= 0.5;
  }
  return value;
}

/* Centred coordinates with the short side running from -0.5 to 0.5, so shapes keep their proportions. */
vec2 centred(vec2 fragCoord) {
  return (fragCoord - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
}

/* The pointer in the same coordinates. */
vec2 pointerCentred() {
  return centred(u_pointer * u_resolution);
}

/* A little noise on the final colour stops gentle gradients from breaking into bands. */
vec3 dither(vec3 color) {
  return color + (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) / 255.0;
}
`

/** Soft folds of the primary colour drifting over the page colour. */
export const aurora = `${shaderHeader}
void main() {
  vec2 p = centred(gl_FragCoord.xy);
  float t = u_time * 0.04;
  vec2 lean = pointerCentred() * 0.35;
  vec2 q = vec2(fbm(p * 1.4 + t), fbm(p * 1.4 - t + 4.0));
  float n = fbm(p * 1.1 + q * 1.8 + lean);
  vec3 tint = mix(u_background, u_primary, 0.5);
  vec3 color = mix(u_background, tint, smoothstep(0.35, 0.85, n));
  color = mix(color, mix(u_background, u_foreground, 0.1), smoothstep(0.55, 1.0, q.y) * 0.6);
  gl_FragColor = vec4(dither(color), 1.0);
}
`

/** Contour lines over slowly shifting ground, with a rise under the pointer. */
export const contours = `${shaderHeader}
void main() {
  vec2 p = centred(gl_FragCoord.xy);
  float t = u_time * 0.03;
  float rise = 0.25 * exp(-6.0 * dot(p - pointerCentred(), p - pointerCentred()));
  float height = fbm(p * 1.3 + vec2(t, -t * 0.7)) + rise;
  float level = height * 16.0;
  float distanceToLine = abs(fract(level) - 0.5);
  float line = smoothstep(0.42, 0.5, distanceToLine);
  float major = step(0.5, fract(level / 5.0 + 0.1)) * line;
  vec3 ink = mix(u_foreground, u_primary, 0.6);
  vec3 color = mix(u_background, ink, line * 0.18 + major * 0.12);
  gl_FragColor = vec4(dither(color), 1.0);
}
`

/** A grid of dots that breathe in a slow wave and swell around the pointer. */
export const dots = `${shaderHeader}
void main() {
  float spacing = 22.0 * u_pixel_ratio;
  vec2 cell = gl_FragCoord.xy / spacing;
  vec2 id = floor(cell);
  vec2 inside = fract(cell) - 0.5;
  vec2 centre = centred((id + 0.5) * spacing);
  float near = 1.0 - smoothstep(0.0, 0.35, length(centre - pointerCentred()));
  float wave = 0.5 + 0.5 * sin(id.x * 0.32 + id.y * 0.21 - u_time * 1.1);
  float radius = 0.07 + 0.1 * wave + 0.18 * near;
  float edge = 1.0 / spacing;
  float mark = 1.0 - smoothstep(radius - edge, radius + edge, length(inside));
  vec3 ink = mix(mix(u_background, u_foreground, 0.35), u_primary, near);
  vec3 color = mix(u_background, ink, mark * (0.45 + 0.4 * near));
  gl_FragColor = vec4(dither(color), 1.0);
}
`

export const shaders = { aurora, contours, dots }
export type ShaderPreset = keyof typeof shaders
