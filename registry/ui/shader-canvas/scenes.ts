/**
 * Ready-made scenes for ShaderCanvas's `setup` prop, and a template for 3D of your own without a library:
 * build a mesh, upload it once, and on each frame set two matrices and draw.
 */
import { createProgram, type ShaderSetup } from './webgl'

type Mat4 = Float32Array

function perspective(fieldOfView: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fieldOfView / 2)
  const range = 1 / (near - far)
  // Column-major, as WebGL expects.
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * range, -1, 0, 0, 2 * far * near * range, 0])
}

function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16)
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row]! * b[column * 4 + k]!
      out[column * 4 + row] = sum
    }
  }
  return out
}

/** A rotation about x, then y, with a move along z. */
function transform(x: number, y: number, z: number): Mat4 {
  const [cx, sx, cy, sy] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y)]
  return new Float32Array([cy, 0, -sy, 0, sx * sy, cx, sx * cy, 0, cx * sy, -sx, cx * cy, 0, 0, 0, z, 1])
}

/** A (p, q) torus knot as a tube: positions and normals interleaved, and triangle indices. */
export function torusKnotMesh(p = 2, q = 3, tubularSegments = 220, radialSegments = 20, radius = 1, tube = 0.28) {
  const point = (u: number) => {
    const angle = (q / p) * u
    const r = radius * (2 + Math.cos(angle)) * 0.5
    return [r * Math.cos(u), r * Math.sin(u), radius * Math.sin(angle) * 0.5] as const
  }
  const sub = (a: readonly number[], b: readonly number[]) => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!]
  const add = (a: readonly number[], b: readonly number[]) => [a[0]! + b[0]!, a[1]! + b[1]!, a[2]! + b[2]!]
  const cross = (a: number[], b: number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!]
  const normalize = (a: number[]) => {
    const length = Math.hypot(a[0]!, a[1]!, a[2]!) || 1
    return a.map((value) => value / length)
  }

  const vertices: number[] = []
  for (let i = 0; i <= tubularSegments; i++) {
    const u = (i / tubularSegments) * p * Math.PI * 2
    const here = point(u)
    const next = point(u + 0.01)
    // A frame that travels along the curve: the tangent, and two directions across the tube.
    const tangent = sub(next, here)
    const binormal = normalize(cross(tangent, add(next, here)))
    const normal = normalize(cross(binormal, tangent))
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2
      const [c, s] = [-tube * Math.cos(v), tube * Math.sin(v)]
      const offset = [c * normal[0]! + s * binormal[0]!, c * normal[1]! + s * binormal[1]!, c * normal[2]! + s * binormal[2]!]
      vertices.push(here[0] + offset[0]!, here[1] + offset[1]!, here[2] + offset[2]!, ...normalize(offset))
    }
  }

  const indices: number[] = []
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j
      const b = a + radialSegments + 1
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) }
}

const vertex = `attribute vec3 a_position;
attribute vec3 a_normal;
uniform mat4 u_projection;
uniform mat4 u_model;
varying vec3 v_normal;
varying vec3 v_position;
void main() {
  vec4 world = u_model * vec4(a_position, 1.0);
  /* The model matrix only rotates and moves, so it can turn the normals too (w = 0 leaves out the move). */
  v_normal = (u_model * vec4(a_normal, 0.0)).xyz;
  v_position = world.xyz;
  gl_Position = u_projection * world;
}`

const fragment = `precision mediump float;
uniform vec3 u_background;
uniform vec3 u_foreground;
uniform vec3 u_primary;
uniform float u_strength;
varying vec3 v_normal;
varying vec3 v_position;
void main() {
  vec3 normal = normalize(v_normal);
  vec3 toEye = normalize(-v_position);
  vec3 light = normalize(vec3(-0.5, 0.8, 0.6));
  float diffuse = max(dot(normal, light), 0.0);
  float shine = pow(max(dot(reflect(-light, normal), toEye), 0.0), 32.0);
  float rim = pow(1.0 - max(dot(normal, toEye), 0.0), 3.0);
  vec3 body = mix(u_primary, u_foreground, 0.15);
  vec3 color = mix(u_background, body, 0.35 + 0.65 * diffuse);
  color += (u_foreground - color) * shine * 0.5;
  color = mix(color, u_background, rim * 0.5);
  color = mix(u_background, color, u_strength);
  gl_FragColor = vec4(color, 1.0);
}`

/**
 * A lit torus knot turning slowly in the theme's colours, tilting towards the pointer.
 * The `u_strength` uniform (0 to 1, default 1) fades it towards the page colour, for text on top.
 * Use it as `:setup="torusKnotScene"`, or copy it as the start of a 3D scene of your own.
 */
export const torusKnotScene: ShaderSetup = (gl) => {
  const program = createProgram(gl, vertex, fragment)
  const mesh = torusKnotMesh()
  const vertexBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW)
  const indexBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW)

  const position = gl.getAttribLocation(program, 'a_position')
  const normal = gl.getAttribLocation(program, 'a_normal')
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const at = {
    projection: uniform('u_projection'),
    model: uniform('u_model'),
    background: uniform('u_background'),
    foreground: uniform('u_foreground'),
    primary: uniform('u_primary'),
    strength: uniform('u_strength'),
  }

  return {
    frame({ width, height, time, pointer, colors, uniforms }) {
      const background = colors.u_background ?? [1, 1, 1]
      gl.viewport(0, 0, width, height)
      gl.clearColor(background[0], background[1], background[2], 1)
      gl.enable(gl.DEPTH_TEST)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer)
      gl.enableVertexAttribArray(position)
      gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0)
      gl.enableVertexAttribArray(normal)
      gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12)

      const aspect = width / height
      // Pulled back further on a tall canvas, so the knot always fits across.
      const distance = aspect < 1 ? 5 / aspect : 5
      gl.uniformMatrix4fv(at.projection, false, perspective(Math.PI / 4, aspect, 0.1, 100))
      const tiltX = 0.5 + time * 0.25 + (0.5 - pointer[1]) * 0.6
      const tiltY = time * 0.35 + (pointer[0] - 0.5) * 0.8
      gl.uniformMatrix4fv(at.model, false, multiply(transform(0, 0, -distance), transform(tiltX, tiltY, 0)))
      gl.uniform3fv(at.background, background)
      gl.uniform3fv(at.foreground, colors.u_foreground ?? [0, 0, 0])
      gl.uniform3fv(at.primary, colors.u_primary ?? [0, 0, 0])
      const strength = uniforms.u_strength
      gl.uniform1f(at.strength, typeof strength === 'number' ? strength : 1)
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0)
    },
    dispose() {
      // Leave the context as a flat full-screen shader expects it, in case one replaces this scene.
      gl.disable(gl.DEPTH_TEST)
      gl.disableVertexAttribArray(normal)
      gl.deleteBuffer(vertexBuffer)
      gl.deleteBuffer(indexBuffer)
      gl.deleteProgram(program)
    },
  }
}
