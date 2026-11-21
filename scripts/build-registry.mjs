#!/usr/bin/env node
// Packs everything under registry/ (helpers, components and blocks) into cli/registry.json, the single file the CLI reads.
// Dependencies are worked out from the import statements, so there is no manifest to keep in sync.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const registryDir = join(root, 'registry')
const read = (path) => readFileSync(path, 'utf8')
const sorted = (set) => [...set].sort()

// Every name here becomes a file or folder in someone's project and an "ermine add <name>" argument, so refuse
// anything with spaces or other characters that would break imports, shells or Nuxt's auto-import.
const kebab = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const safeFile = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
function checkName(kind, name, pattern) {
  if (!pattern.test(name)) throw new Error(`${kind} ${JSON.stringify(name)} is not a valid name (expected ${pattern})`)
  return name
}
const listDir = (dir) => readdirSync(dir).filter((file) => file !== '.DS_Store').sort()

function importsMatching(source, pattern) {
  return new Set([...source.matchAll(pattern)].map((match) => match[1]))
}

// Shared behavior helpers: registry/lib/<name>.ts
const lib = {}
for (const file of listDir(join(registryDir, 'lib'))) {
  checkName('helper file', file, safeFile)
  const content = read(join(registryDir, 'lib', file))
  lib[file.replace(/\.ts$/, '')] = {
    file,
    content,
    lib: sorted(importsMatching(content, /from '\.\/([\w-]+)'/g)),
  }
}

// Components: registry/ui/<name>/*
const components = {}
for (const name of listDir(join(registryDir, 'ui'))) {
  checkName('component', name, kebab)
  const dir = join(registryDir, 'ui', name)
  const files = listDir(dir).map((file) => ({ file: checkName(`component file in ${name}:`, file, safeFile), content: read(join(dir, file)) }))
  const source = files.map((file) => file.content).join('\n')
  const index = files.find((file) => file.file === 'index.ts')?.content ?? ''

  components[name] = {
    description: index.match(/\/\*\*\s*(.+?)\s*\*\//s)?.[1] ?? '',
    files,
    lib: sorted(importsMatching(source, /from '\.\.\/\.\.\/lib\/([\w-]+)'/g)),
    components: sorted(importsMatching(source, /from '\.\.\/([\w-]+)(?:\/[\w.-]+)?'/g)),
  }
}

// Blocks: registry/blocks/<name>/* — whole sections of a page, put together from the components above.
const blocks = {}
for (const name of listDir(join(registryDir, 'blocks'))) {
  checkName('block', name, kebab)
  const dir = join(registryDir, 'blocks', name)
  const files = listDir(dir).map((file) => ({ file: checkName(`block file in ${name}:`, file, safeFile), content: read(join(dir, file)) }))
  const source = files.map((file) => file.content).join('\n')
  const index = files.find((file) => file.file === 'index.ts')?.content ?? ''

  if (components[name]) throw new Error(`"${name}" is both a component and a block; "ermine add" needs the names to differ`)
  blocks[name] = {
    description: index.match(/\/\*\*\s*(.+?)\s*\*\//s)?.[1] ?? '',
    files,
    lib: sorted(importsMatching(source, /from '\.\.\/\.\.\/lib\/([\w-]+)'/g)),
    components: sorted(importsMatching(source, /from '\.\.\/\.\.\/ui\/([\w-]+)'/g)),
  }
}

for (const [name, component] of [...Object.entries(components), ...Object.entries(blocks)]) {
  for (const dep of component.lib) if (!lib[dep]) throw new Error(`${name} imports unknown helper "${dep}"`)
  for (const dep of component.components) if (!components[dep]) throw new Error(`${name} imports unknown component "${dep}"`)
}

// Themes: registry/themes/<kind>/<name>.css. A style sets the type, weights, shape and control sizes; a base tints the
// surfaces, text and lines; an accent sets the primary colour and focus ring. A project uses at most one of each, so
// names must be unique across all kinds.
const themes = {}
for (const kind of ['style', 'base', 'accent']) {
  for (const file of listDir(join(registryDir, 'themes', kind))) {
    checkName(`${kind} theme`, file, /^[a-z0-9]+(?:-[a-z0-9]+)*\.css$/)
    const name = file.replace(/\.css$/, '')
    if (themes[name]) throw new Error(`"${name}" is both a ${themes[name].kind} and a ${kind} theme; "ermine theme" needs the names to differ`)
    const content = read(join(registryDir, 'themes', kind, file))
    themes[name] = { kind, description: content.match(/\/\*\*\s*(.+?)\s*\*\//s)?.[1] ?? '', content }
  }
}

const pkg = JSON.parse(read(join(root, 'cli', 'package.json')))
const registry = {
  name: 'ermine',
  version: pkg.version,
  styles: { file: 'ermine.css', content: read(join(registryDir, 'styles', 'ermine.css')) },
  lib,
  components,
  blocks,
  themes,
}

writeFileSync(join(root, 'cli', 'registry.json'), `${JSON.stringify(registry, null, 2)}\n`)
console.log(
  `registry.json: ${Object.keys(components).length} components, ${Object.keys(blocks).length} blocks, ${Object.keys(lib).length} helpers, ${Object.keys(themes).length} themes, v${registry.version}`,
)
