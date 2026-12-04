import assert from 'node:assert/strict'
import { test } from 'node:test'
import { childrenOf, fileKind, folderTree, formatSize, freeName, nameProblem, pathTo, sizeOf, withDescendants, type FileItem } from '../../registry/blocks/file-manager/files.ts'

const at = '2026-12-01T10:00:00Z'
const items: FileItem[] = [
  { id: 'docs', name: 'Docs', parent: null, kind: 'folder', modified: at },
  { id: 'v10', name: 'brief v10.pdf', parent: 'docs', kind: 'file', size: 2048, modified: at },
  { id: 'v2', name: 'brief v2.pdf', parent: 'docs', kind: 'file', size: 1024, modified: at },
  { id: 'old', name: 'Old', parent: 'docs', kind: 'folder', modified: at },
  { id: 'deep', name: 'notes.txt', parent: 'old', kind: 'file', size: 100, modified: at },
  { id: 'logo', name: 'logo.svg', parent: null, kind: 'file', size: 900, modified: at },
]

test('childrenOf puts folders first, then names in number order', () => {
  assert.deepEqual(childrenOf(items, 'docs').map((item) => item.id), ['old', 'v2', 'v10'])
  assert.deepEqual(childrenOf(items, null).map((item) => item.id), ['docs', 'logo'])
})

test('pathTo, withDescendants and sizeOf walk the folders', () => {
  assert.deepEqual(pathTo(items, 'old').map((item) => item.name), ['Docs', 'Old'])
  assert.deepEqual(pathTo(items, null), [])
  assert.deepEqual([...withDescendants(items, ['docs'])].sort(), ['deep', 'docs', 'old', 'v10', 'v2'])
  assert.equal(sizeOf(items, items[0]!), 3172)
})

test('names are checked for emptiness, slashes and clashes, ignoring case', () => {
  assert.equal(nameProblem(items, 'docs', '  '), 'Enter a name.')
  assert.equal(nameProblem(items, 'docs', 'a/b'), 'A name cannot contain / or \\.')
  assert.match(nameProblem(items, 'docs', 'OLD')!, /already something called “OLD”/)
  assert.equal(nameProblem(items, 'docs', 'Old', 'old'), undefined, 'renaming to its own name')
  assert.equal(freeName(items, 'docs', 'brief v2.pdf'), 'brief v2 2.pdf')
  assert.equal(freeName(items, null, 'Untitled folder'), 'Untitled folder')
})

test('folderTree leaves out files and hidden folders; sizes and kinds read well', () => {
  assert.deepEqual(folderTree(items), [{ id: 'docs', label: 'Docs', children: [{ id: 'old', label: 'Old', children: [] }] }])
  assert.deepEqual(folderTree(items, null, new Set(['old'])), [{ id: 'docs', label: 'Docs', children: [] }])
  assert.equal(formatSize(820), '820 B')
  assert.equal(formatSize(1536), '1.5 KB')
  assert.equal(formatSize(52 * 1024 * 1024), '52 MB')
  assert.equal(fileKind('Q3 report.XLSX'), 'Spreadsheet')
  assert.equal(fileKind('README'), 'File')
})
