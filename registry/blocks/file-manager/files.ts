/** One file or folder. Folders hold whatever names them as `parent`; `null` is the top level. */
export interface FileItem {
  id: string
  name: string
  parent: string | null
  kind: 'folder' | 'file'
  /** In bytes. Folders add up what is inside them. */
  size?: number
  /** When it last changed, as an ISO date and time. */
  modified: string
}

/** What sits directly in a folder, folders first, then by name with numbers in order ("v2" before "v10"). */
export function childrenOf(items: readonly FileItem[], parent: string | null): FileItem[] {
  const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
  return items.filter((item) => item.parent === parent).sort((a, b) => Number(b.kind === 'folder') - Number(a.kind === 'folder') || collator.compare(a.name, b.name))
}

/** The folders from the top level down to `id`, `id` included. */
export function pathTo(items: readonly FileItem[], id: string | null): FileItem[] {
  const byId = new Map(items.map((item) => [item.id, item]))
  const path: FileItem[] = []
  for (let current = id ? byId.get(id) : undefined; current && path.length < 100; current = current.parent ? byId.get(current.parent) : undefined) path.unshift(current)
  return path
}

/** Ids of everything inside these items, at any depth, and the items themselves. */
export function withDescendants(items: readonly FileItem[], ids: readonly string[]): Set<string> {
  const found = new Set(ids)
  let grew = true
  while (grew) {
    grew = false
    for (const item of items) {
      if (item.parent && found.has(item.parent) && !found.has(item.id)) {
        found.add(item.id)
        grew = true
      }
    }
  }
  return found
}

/** A folder's size: everything in it, at any depth. A file's own size. */
export function sizeOf(items: readonly FileItem[], item: FileItem): number {
  if (item.kind === 'file') return item.size ?? 0
  const inside = withDescendants(items, [item.id])
  return items.reduce((sum, other) => sum + (other.kind === 'file' && inside.has(other.id) && other.id !== item.id ? (other.size ?? 0) : 0), 0)
}

/** Bytes as "820 B", "1.4 MB". */
export function formatSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${unit === 0 ? value : new Intl.NumberFormat('en-US', { maximumFractionDigits: value < 10 ? 1 : 0 }).format(value)} ${units[unit]}`
}

/**
 * Why a name cannot be used in a folder, or undefined when it can. Names are compared without regard to
 * case, as on macOS and Windows; `except` is the item being renamed, which may keep its own name.
 */
export function nameProblem(items: readonly FileItem[], parent: string | null, name: string, except?: string): string | undefined {
  const trimmed = name.trim()
  if (!trimmed) return 'Enter a name.'
  if (/[/\\]/.test(trimmed)) return 'A name cannot contain / or \\.'
  if (trimmed === '.' || trimmed === '..') return 'Choose another name.'
  if (trimmed.length > 255) return 'Use 255 characters or fewer.'
  const taken = items.some((item) => item.parent === parent && item.id !== except && item.name.toLowerCase() === trimmed.toLowerCase())
  return taken ? `There is already something called “${trimmed}” here.` : undefined
}

/** `name`, or `name 2`, `name 3`… (before any extension) when it is taken in that folder. */
export function freeName(items: readonly FileItem[], parent: string | null, name: string): string {
  const dot = name.lastIndexOf('.')
  const [stem, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, '']
  let candidate = name
  for (let number = 2; nameProblem(items, parent, candidate); number++) candidate = `${stem} ${number}${extension}`
  return candidate
}

/** Folders as tree nodes, for the side panel and the "Move to" picker. Folders in `hide` (and what is in them) are left out. */
export function folderTree(items: readonly FileItem[], parent: string | null = null, hide: ReadonlySet<string> = new Set()): { id: string; label: string; children: ReturnType<typeof folderTree> }[] {
  return childrenOf(items, parent)
    .filter((item) => item.kind === 'folder' && !hide.has(item.id))
    .map((folder) => ({ id: folder.id, label: folder.name, children: folderTree(items, folder.id, hide) }))
}

/** The kind of file, from its extension, for its icon and the Kind column. */
export function fileKind(name: string): string {
  const extension = name.split('.').pop()?.toLowerCase() ?? ''
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'heic'].includes(extension)) return 'Image'
  if (['mp4', 'mov', 'webm', 'mkv'].includes(extension)) return 'Video'
  if (['mp3', 'wav', 'm4a', 'ogg', 'flac'].includes(extension)) return 'Audio'
  if (extension === 'pdf') return 'PDF'
  if (['doc', 'docx', 'odt', 'rtf', 'txt', 'md', 'pages'].includes(extension)) return 'Document'
  if (['xls', 'xlsx', 'csv', 'ods', 'numbers'].includes(extension)) return 'Spreadsheet'
  if (['ppt', 'pptx', 'key', 'odp'].includes(extension)) return 'Presentation'
  if (['zip', 'tar', 'gz', 'rar', '7z'].includes(extension)) return 'Archive'
  if (['js', 'ts', 'vue', 'json', 'html', 'css', 'py', 'go', 'rs'].includes(extension)) return 'Code'
  return 'File'
}
