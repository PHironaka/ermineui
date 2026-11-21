import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shaders } from '../../registry/ui/shader-canvas/shaders.ts'
import { uniformMethod, vertexFor } from '../../registry/ui/shader-canvas/webgl.ts'

test('vertexFor matches the GLSL version of the fragment shader', () => {
  assert.match(vertexFor('void main() {}'), /^attribute vec2 a_position/)
  assert.match(vertexFor('#version 300 es\nprecision highp float;'), /^#version 300 es/)
  assert.match(vertexFor('  \n#version 300 es\n'), /^#version 300 es/)
  // Only a #version line at the very start counts, as GLSL requires.
  assert.match(vertexFor('// #version 300 es\n'), /^attribute/)
})

test('uniformMethod picks the call for floats and vec2–vec4, and refuses anything else', () => {
  assert.equal(uniformMethod(1), 'uniform1f')
  assert.equal(uniformMethod([1, 2]), 'uniform2fv')
  assert.equal(uniformMethod([1, 2, 3]), 'uniform3fv')
  assert.equal(uniformMethod([1, 2, 3, 4]), 'uniform4fv')
  for (const bad of [Number.NaN, Infinity, [], [1], [1, 2, 3, 4, 5]]) assert.equal(uniformMethod(bad), undefined)
})

test('every preset is GLSL ES 1.00 with a main, so it runs on WebGL 1 and 2', () => {
  for (const [name, source] of Object.entries(shaders)) {
    assert.doesNotMatch(source, /#version/, name)
    assert.match(source, /void main\(\)/, name)
    assert.match(source, /gl_FragColor/, name)
  }
})
