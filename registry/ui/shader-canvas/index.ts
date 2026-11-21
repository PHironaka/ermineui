/** Shader canvas — a WebGL canvas that runs a fragment shader (or your own scene) in the theme's colours, with no library: it sizes itself, pauses off screen and holds still for readers who ask for less motion. */
export { default as ShaderCanvas } from './ShaderCanvas.vue'
export * from './shaders'
export { colorToRgb, createProgram, fragmentScene, uniformMethod, vertexFor, type FrameState, type GL, type ShaderScene, type ShaderSetup, type UniformValue } from './webgl'
export { torusKnotMesh, torusKnotScene } from './scenes'
