/**
 * The WebGL plumbing behind ShaderCanvas: compiling shaders, drawing one triangle over the canvas,
 * setting uniforms and turning theme colours into numbers a shader can use. No dependencies.
 */

export type GL = WebGLRenderingContext | WebGL2RenderingContext

/** A uniform value: a float, or a vec2, vec3 or vec4. */
export type UniformValue = number | readonly number[]

/** What a scene is handed on every frame. */
export type FrameState = {
  gl: GL
  /** Seconds the scene has been moving, at the chosen speed. It stops while paused or out of view. */
  time: number
  /** Seconds since the last frame (0 for a still frame). */
  delta: number
  /** Size of the drawing buffer in device pixels. */
  width: number
  height: number
  pixelRatio: number
  /** The pointer over the canvas, eased: 0 to 1 from the left and from the bottom, as in gl_FragCoord. */
  pointer: readonly [number, number]
  /** Theme colours as 0–1 sRGB triples, by uniform name (`u_primary`…). */
  colors: Readonly<Record<string, readonly [number, number, number]>>
  /** The `uniforms` prop. */
  uniforms: Readonly<Record<string, UniformValue>>
}

/** A scene of your own: ShaderCanvas runs the loop, sizes the canvas and pauses it; you draw. */
export type ShaderScene = {
  frame(state: FrameState): void
  /** Free what the scene made. Also called before the scene is rebuilt after a lost context. */
  dispose?(): void
}

/** Builds a scene on a fresh context. Called again if the context is lost and comes back. */
export type ShaderSetup = (gl: GL, canvas: HTMLCanvasElement) => ShaderScene

const vertex100 = `attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }`

const vertex300 = `#version 300 es
in vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }`

/** The vertex shader that suits a fragment shader: GLSL ES 3.00 if it starts with `#version 300 es`, else 1.00. */
export function vertexFor(fragment: string): string {
  return /^\s*#version\s+300\s+es\b/.test(fragment) ? vertex300 : vertex100
}

/** The `uniform*f` call for a value, or undefined for one a uniform cannot hold. */
export function uniformMethod(value: UniformValue): 'uniform1f' | 'uniform2fv' | 'uniform3fv' | 'uniform4fv' | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? 'uniform1f' : undefined
  if (value.length < 2 || value.length > 4) return undefined
  return (['uniform2fv', 'uniform3fv', 'uniform4fv'] as const)[value.length - 2]
}

function compile(gl: GL, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not create a shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    const log = gl.getShaderInfoLog(shader)?.trim()
    gl.deleteShader(shader)
    throw new Error(`${type === gl.VERTEX_SHADER ? 'Vertex' : 'Fragment'} shader: ${log || 'did not compile'}`)
  }
  return shader
}

/** Compiles and links a program, throwing with the driver's message if either shader is wrong. */
export function createProgram(gl: GL, vertex: string, fragment: string): WebGLProgram {
  const program = gl.createProgram()
  if (!program) throw new Error('Could not create a program')
  const shaders = [compile(gl, gl.VERTEX_SHADER, vertex), compile(gl, gl.FRAGMENT_SHADER, fragment)]
  for (const shader of shaders) gl.attachShader(program, shader)
  gl.linkProgram(program)
  // The shaders are part of the program now; deleting them lets the driver free them with it.
  for (const shader of shaders) gl.deleteShader(shader)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    const log = gl.getProgramInfoLog(program)?.trim()
    gl.deleteProgram(program)
    throw new Error(`Program: ${log || 'did not link'}`)
  }
  return program
}

/**
 * A scene that runs one fragment shader over the whole canvas. It sets `u_time`, `u_resolution`,
 * `u_pointer` and `u_pixel_ratio`, every theme colour, and the `uniforms` prop, where the shader declares them.
 */
export function fragmentScene(fragment: string): ShaderSetup {
  return (gl) => {
    const program = createProgram(gl, vertexFor(fragment), fragment)
    // One triangle larger than the screen covers it with no seam down the diagonal.
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'a_position')

    const locations = new Map<string, WebGLUniformLocation | null>()
    const location = (name: string) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name))
      return locations.get(name)!
    }
    const set = (name: string, value: UniformValue) => {
      const at = location(name)
      const method = uniformMethod(value)
      if (!at || !method) return
      if (method === 'uniform1f') gl.uniform1f(at, value as number)
      else gl[method](at, value as number[])
    }

    return {
      frame(state) {
        gl.viewport(0, 0, state.width, state.height)
        gl.useProgram(program)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.enableVertexAttribArray(position)
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
        set('u_time', state.time)
        set('u_resolution', [state.width, state.height])
        set('u_pointer', state.pointer)
        set('u_pixel_ratio', state.pixelRatio)
        for (const [name, value] of Object.entries(state.colors)) set(name, value)
        for (const [name, value] of Object.entries(state.uniforms)) set(name, value)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      },
      dispose() {
        gl.deleteBuffer(buffer)
        gl.deleteProgram(program)
      },
    }
  }
}

let swatch: CanvasRenderingContext2D | null | undefined

/**
 * Any colour the browser can paint (oklch(), light-dark() already resolved, a hex…) as 0–1 sRGB.
 * Painting one pixel is the one conversion every browser agrees on.
 */
export function colorToRgb(color: string): [number, number, number] {
  swatch ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!swatch) return [0, 0, 0]
  swatch.clearRect(0, 0, 1, 1)
  swatch.fillStyle = '#000'
  swatch.fillStyle = color
  swatch.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = swatch.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255]
}
