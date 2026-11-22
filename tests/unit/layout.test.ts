import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { responsive, space } from '../../registry/ui/layout/space.ts'

const root = join(import.meta.dirname, '..', '..')

test('space() names a step of the scale, the gutter or the section spacing', () => {
  assert.equal(space(0), '0')
  assert.equal(space(4), 'var(--er-space-4)')
  assert.equal(space('gutter'), 'var(--er-gutter)')
  assert.equal(space('section'), 'var(--er-space-section)')
})

test('responsive() spreads a value per breakpoint, smallest first, skipping the ones not given', () => {
  assert.deepEqual(responsive(undefined), [])
  assert.deepEqual(responsive(6), [['base', 6]])
  assert.deepEqual(responsive({ lg: 3, base: 12, md: 6 }), [
    ['base', 12],
    ['md', 6],
    ['lg', 3],
  ])
  assert.deepEqual(responsive('full'), [['base', 'full']])
})

test('every step the layout component accepts is defined in ermine.css, built on the unit', () => {
  const css = readFileSync(join(root, 'registry', 'styles', 'ermine.css'), 'utf8')
  for (const step of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24]) {
    assert.match(css, new RegExp(`--er-space-${step}: calc\\(var\\(--er-space-unit\\) \\* ${step}\\);`), `--er-space-${step}`)
  }
  for (const name of ['gutter', 'margin', 'space-section', 'grid-columns', 'container-sm', 'container-md', 'container-lg', 'container-xl']) {
    assert.match(css, new RegExp(`--er-${name}:`), `--er-${name}`)
  }
})

test('blocks take their spacing from the scale, not from fixed rem values', () => {
  const registry = JSON.parse(readFileSync(join(root, 'cli', 'registry.json'), 'utf8'))
  const fixed: string[] = []
  for (const [name, block] of Object.entries<{ files: { file: string; content: string }[] }>(registry.blocks)) {
    for (const { file, content } of block.files) {
      for (const match of content.matchAll(/^\s*((?:gap|row-gap|column-gap|padding|margin)[\w-]*):\s*([^;(]*\d*\.?\d+rem[^;(]*);/gm)) {
        // Hairlines (2px and less) stay fixed on purpose.
        if (match[2]!.split(/\s+/).every((value) => !value.endsWith('rem') || Math.abs(parseFloat(value)) <= 0.125)) continue
        fixed.push(`${name}/${file}: ${match[1]}: ${match[2]}`)
      }
    }
  }
  assert.deepEqual(fixed, [])
})
