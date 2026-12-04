<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '../../ui/alert-dialog'
import { Breadcrumb, BreadcrumbItem } from '../../ui/breadcrumb'
import { Button } from '../../ui/button'
import { DataTable, type DataTableColumn } from '../../ui/data-table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../../ui/dropdown-menu'
import { Field } from '../../ui/field'
import { Input } from '../../ui/input'
import { Tree, type TreeNode } from '../../ui/tree'
import { childrenOf, fileKind, folderTree, formatSize, freeName, nameProblem, pathTo, sizeOf, withDescendants, type FileItem } from './files'
import { sampleFiles } from './sample-data'

const props = withDefaults(
  defineProps<{
    /** Accessible name of the whole file manager. */
    label?: string
    /** What the top level is called. */
    rootLabel?: string
    locale?: string
    /** Hide every button that changes something. */
    readonly?: boolean
  }>(),
  { label: 'Files', rootLabel: 'All files', locale: 'en-US' },
)

const emit = defineEmits<{
  /** A file was opened (its name pressed). Folders open in place. */
  open: [file: FileItem]
  /** A folder was made. `items` already holds it. */
  create: [folder: FileItem]
  /** Files were chosen to upload into `folder`. They are added to `items` straight away; upload them and update their entries. */
  upload: [files: File[], added: FileItem[], folder: string | null]
  rename: [item: FileItem, name: string]
  move: [ids: string[], to: string | null]
  /** These items, and everything inside the folders among them, were deleted. */
  delete: [ids: string[]]
  download: [ids: string[]]
}>()

/** Every file and folder. Changes made here are written back, and each also fires its own event for your server. */
const items = defineModel<FileItem[]>('items', { default: () => sampleFiles })
/** The open folder's id, or null for the top level. */
const folder = defineModel<string | null>('folder', { default: null })

const ROOT = '__root'
const id = useId()
const announcement = ref('')
const selected = ref<string[]>([])

const byId = computed(() => new Map(items.value.map((item) => [item.id, item])))
const path = computed(() => pathTo(items.value, folder.value))
const folderName = (target: string | null) => (target ? (byId.value.get(target)?.name ?? props.rootLabel) : props.rootLabel)

// The side panel: the top level as one node, its folders inside, opened along the path to the folder on show.
const tree = computed<TreeNode[]>(() => [{ id: ROOT, label: props.rootLabel, children: folderTree(items.value) }])
const expanded = ref<string[]>([ROOT])
watch(
  path,
  (folders) => {
    expanded.value = [...new Set([...expanded.value, ROOT, ...folders.map((item) => item.id)])]
  },
  { immediate: true },
)
const treeSelected = computed({
  get: () => folder.value ?? ROOT,
  set: (value: string | undefined) => go(!value || value === ROOT ? null : value),
})

function go(target: string | null) {
  if (target === folder.value) return
  folder.value = target
  selected.value = []
}
watch(folder, () => (selected.value = []))

interface Row extends Record<string, unknown> {
  id: string
  name: string
  kind: string
  modified: string
  size: number
  item: FileItem
}
const rows = computed<Row[]>(() =>
  childrenOf(items.value, folder.value).map((item) => ({
    id: item.id,
    name: item.name,
    kind: item.kind === 'folder' ? 'Folder' : fileKind(item.name),
    modified: item.modified,
    size: sizeOf(items.value, item),
    item,
  })),
)
const dateFormat = computed(() => new Intl.DateTimeFormat(props.locale, { dateStyle: 'medium', timeZone: 'UTC' }))
const columns = computed<DataTableColumn<Row>[]>(() => [
  { key: 'name', label: 'Name', sortable: true, hideable: false },
  { key: 'kind', label: 'Kind', sortable: true },
  { key: 'modified', label: 'Modified', sortable: true, format: (value) => dateFormat.value.format(new Date(String(value))) },
  { key: 'size', label: 'Size', sortable: true, align: 'right', format: (value, row) => (row.item.kind === 'folder' && !value ? '—' : formatSize(Number(value))) },
  ...(props.readonly ? [] : [{ key: 'actions', label: 'Actions', hideable: false, align: 'right' as const }]),
])

function openItem(item: FileItem) {
  if (item.kind === 'folder') go(item.id)
  else emit('open', item)
}

const say = (text: string) => {
  announcement.value = ''
  nextTick(() => (announcement.value = text))
}
const count = (ids: readonly string[]) => (ids.length === 1 ? `“${byId.value.get(ids[0]!)?.name}”` : `${ids.length} items`)
const newId = (prefix: string) => `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
const now = () => new Date().toISOString()

// New folder and rename share one small dialog.
const naming = ref<{ open: boolean; mode: 'create' | 'rename'; target?: FileItem; value: string; error: string }>({ open: false, mode: 'create', value: '', error: '' })
function startCreate() {
  naming.value = { open: true, mode: 'create', value: freeName(items.value, folder.value, 'Untitled folder'), error: '' }
}
function startRename(item: FileItem) {
  naming.value = { open: true, mode: 'rename', target: item, value: item.name, error: '' }
}
function saveName() {
  const { mode, target, value } = naming.value
  const parent = mode === 'rename' ? target!.parent : folder.value
  const problem = nameProblem(items.value, parent, value, target?.id)
  naming.value.error = problem ?? ''
  if (problem) return
  const name = value.trim()
  if (mode === 'create') {
    const created: FileItem = { id: newId('folder'), name, parent, kind: 'folder', modified: now() }
    items.value = [...items.value, created]
    emit('create', created)
    say(`Made the folder “${name}”.`)
  } else if (target && name !== target.name) {
    items.value = items.value.map((item) => (item.id === target.id ? { ...item, name, modified: now() } : item))
    emit('rename', target, name)
    say(`Renamed “${target.name}” to “${name}”.`)
  }
  naming.value.open = false
}

// Upload: the files are listed at once; the real upload is yours.
const picker = ref<HTMLInputElement | null>(null)
function upload(event: Event) {
  const input = event.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  input.value = ''
  if (!files.length) return
  const added: FileItem[] = []
  for (const file of files) {
    added.push({ id: newId('file'), name: freeName([...items.value, ...added], folder.value, file.name), parent: folder.value, kind: 'file', size: file.size, modified: now() })
  }
  items.value = [...items.value, ...added]
  emit('upload', files, added, folder.value)
  say(`Added ${added.length === 1 ? `“${added[0]!.name}”` : `${added.length} files`} to ${folderName(folder.value)}.`)
}

// Move: to a folder picked from a tree, or by dragging onto a folder in the side panel.
const moving = ref<{ open: boolean; ids: string[]; to?: string }>({ open: false, ids: [] })
const moveTree = computed<TreeNode[]>(() => [{ id: ROOT, label: props.rootLabel, children: folderTree(items.value, null, withDescendants(items.value, moving.value.ids)) }])
const moveExpanded = ref<string[]>([ROOT])
function startMove(ids: string[]) {
  moving.value = { open: true, ids, to: undefined }
  moveExpanded.value = [ROOT, ...path.value.map((item) => item.id)]
}
function move(ids: string[], to: string | null) {
  // A folder cannot go inside itself, and an item already there stays put.
  const blocked = withDescendants(items.value, ids)
  if (to && blocked.has(to)) return say('A folder cannot be moved into itself.')
  const moved = ids.filter((target) => byId.value.get(target)?.parent !== to)
  if (!moved.length) return
  let next = items.value
  for (const target of moved) {
    const item = next.find((other) => other.id === target)!
    const name = freeName(
      next.filter((other) => other.id !== target),
      to,
      item.name,
    )
    next = next.map((other) => (other.id === target ? { ...other, parent: to, name } : other))
  }
  items.value = next
  selected.value = selected.value.filter((target) => !moved.includes(target))
  emit('move', moved, to)
  say(`Moved ${moved.length === 1 ? `“${byId.value.get(moved[0]!)?.name}”` : `${moved.length} items`} to ${folderName(to)}.`)
}
function confirmMove() {
  const { ids, to } = moving.value
  if (!to) return
  moving.value.open = false
  move(ids, to === ROOT ? null : to)
}

// Delete, after asking.
const deleting = ref<{ open: boolean; ids: string[] }>({ open: false, ids: [] })
const deleteCount = computed(() => {
  const all = withDescendants(items.value, deleting.value.ids)
  return { total: all.size, inside: all.size - deleting.value.ids.length }
})
function confirmDelete() {
  const all = withDescendants(items.value, deleting.value.ids)
  const label = count(deleting.value.ids)
  items.value = items.value.filter((item) => !all.has(item.id))
  selected.value = selected.value.filter((target) => !all.has(target))
  emit('delete', [...all])
  say(`Deleted ${label}.`)
}

// Menu items open dialogs only once the menu has closed and handed focus back.
const later = (action: () => void) => requestAnimationFrame(() => requestAnimationFrame(action))

// Dragging rows onto folders in the side panel.
const dropTarget = ref<string>()
function onDragStart(event: DragEvent, item: FileItem) {
  const ids = selected.value.includes(item.id) ? selected.value : [item.id]
  event.dataTransfer?.setData('application/x-ermine-files', JSON.stringify(ids))
  event.dataTransfer?.setData('text/plain', ids.map((target) => byId.value.get(target)?.name).join('\n'))
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}
function onDragOver(event: DragEvent, target: string) {
  if (props.readonly || !event.dataTransfer?.types.includes('application/x-ermine-files')) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  dropTarget.value = target
}
function onDrop(event: DragEvent, target: string) {
  dropTarget.value = undefined
  const data = event.dataTransfer?.getData('application/x-ermine-files')
  if (!data) return
  event.preventDefault()
  move(JSON.parse(data) as string[], target === ROOT ? null : target)
}

const icon = (item: FileItem) => {
  if (item.kind === 'folder') return 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'
  const kind = fileKind(item.name)
  if (kind === 'Image') return 'M4 5h16v14H4zM4 15l4-4 5 5 3-3 4 4M15 9.5h.01'
  if (kind === 'Video' || kind === 'Audio') return 'M4 5h16v14H4zM10 9l5 3-5 3z'
  return 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6'
}

defineExpose({ go })
</script>

<template>
  <section class="er-file-manager" :aria-label="label">
    <nav class="er-file-manager-side" :aria-label="`${label}: folders`">
      <Tree v-model:expanded="expanded" v-model:selected="treeSelected" :nodes="tree" label="Folders">
        <template #item="{ node }">
          <span
            class="er-file-manager-drop"
            :data-over="dropTarget === node.id || undefined"
            @dragover="onDragOver($event, node.id)"
            @dragleave="dropTarget = undefined"
            @drop="onDrop($event, node.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
            {{ node.label }}
          </span>
        </template>
      </Tree>
    </nav>

    <div class="er-file-manager-main">
      <div class="er-file-manager-bar">
        <Breadcrumb :label="`Location in ${label}`">
          <BreadcrumbItem v-if="!path.length" current>{{ rootLabel }}</BreadcrumbItem>
          <BreadcrumbItem v-else as="button" type="button" @click="go(null)">{{ rootLabel }}</BreadcrumbItem>
          <BreadcrumbItem v-for="(step, index) in path" :key="step.id" :current="index === path.length - 1" as="button" type="button" @click="go(step.id)">{{ step.name }}</BreadcrumbItem>
        </Breadcrumb>
        <div v-if="!readonly" class="er-file-manager-actions">
          <Button variant="outline" size="sm" @click="startCreate">New folder</Button>
          <Button size="sm" @click="picker?.click()">Upload</Button>
          <input ref="picker" type="file" multiple hidden :aria-label="`Upload to ${folderName(folder)}`" @change="upload" />
        </div>
      </div>

      <DataTable
        v-model:selected="selected"
        :rows="rows"
        :columns="columns"
        row-key="id"
        :page-size="0"
        :selectable="!readonly"
        searchable
        search-placeholder="Search this folder"
        :label="`Contents of ${folderName(folder)}`"
      >
        <template #cell-name="{ row }">
          <span class="er-file-manager-name" :draggable="!readonly" @dragstart="onDragStart($event, row.item)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" :data-kind="row.item.kind">
              <path :d="icon(row.item)" />
            </svg>
            <button type="button" class="er-file-manager-open" @click="openItem(row.item)">{{ row.name }}</button>
          </span>
        </template>
        <template #cell-actions="{ row }">
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="ghost" size="icon" :aria-label="`Actions for ${row.name}`">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.75" /><circle cx="12" cy="12" r="1.75" /><circle cx="19" cy="12" r="1.75" /></svg>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem @select="openItem(row.item)">Open</DropdownMenuItem>
              <DropdownMenuItem @select="later(() => startRename(row.item))">Rename…</DropdownMenuItem>
              <DropdownMenuItem @select="later(() => startMove([row.id]))">Move to…</DropdownMenuItem>
              <DropdownMenuItem @select="emit('download', [row.id])">Download</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" @select="later(() => (deleting = { open: true, ids: [row.id] }))">Delete…</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </template>
        <template #bulk="{ selected: ids }">
          <Button variant="outline" size="sm" @click="startMove([...ids])">Move to…</Button>
          <Button variant="outline" size="sm" @click="emit('download', [...ids])">Download</Button>
          <Button variant="outline" size="sm" @click="deleting = { open: true, ids: [...ids] }">Delete…</Button>
        </template>
        <template #empty>
          <span class="er-file-manager-empty">This folder is empty.<template v-if="!readonly"> Upload files or make a folder to fill it.</template></span>
        </template>
      </DataTable>
    </div>

    <p class="er-file-manager-status" role="status">{{ announcement }}</p>

    <Dialog v-model:open="naming.open">
      <DialogContent class="er-file-manager-dialog">
        <form novalidate @submit.prevent="saveName">
          <DialogHeader>
            <DialogTitle>{{ naming.mode === 'create' ? 'New folder' : `Rename “${naming.target?.name}”` }}</DialogTitle>
            <DialogDescription>{{ naming.mode === 'create' ? `In ${folderName(folder)}.` : 'Links to it keep working.' }}</DialogDescription>
          </DialogHeader>
          <Field v-slot="{ control }" label="Name" :error="naming.error">
            <Input v-bind="control" v-model="naming.value" :name="`${id}-name`" autocomplete="off" @focus="($event.target as HTMLInputElement).select()" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" @click="naming.open = false">Cancel</Button>
            <Button type="submit">{{ naming.mode === 'create' ? 'Make folder' : 'Rename' }}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="moving.open">
      <DialogContent class="er-file-manager-dialog">
        <DialogHeader>
          <DialogTitle>Move {{ count(moving.ids) }}</DialogTitle>
          <DialogDescription>Choose the folder to move {{ moving.ids.length === 1 ? 'it' : 'them' }} to.</DialogDescription>
        </DialogHeader>
        <div class="er-file-manager-picker">
          <Tree v-model:expanded="moveExpanded" v-model:selected="moving.to" :nodes="moveTree" label="Destination folder" />
        </div>
        <DialogFooter>
          <Button variant="outline" @click="moving.open = false">Cancel</Button>
          <Button :disabled="!moving.to" @click="confirmMove">Move here</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog v-model:open="deleting.open">
      <AlertDialogContent>
        <AlertDialogTitle>Delete {{ count(deleting.ids) }}?</AlertDialogTitle>
        <AlertDialogDescription>
          <template v-if="deleteCount.inside">This also deletes the {{ deleteCount.inside }} {{ deleteCount.inside === 1 ? 'item' : 'items' }} inside. </template>This cannot be undone.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel />
          <AlertDialogAction variant="destructive" @click="confirmDelete">Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>
</template>

<style>
@layer components {
  .er-file-manager {
    position: relative;
    display: grid;
    grid-template-columns: minmax(calc(var(--er-space-unit) * 48), 1fr) 3fr;
    gap: var(--er-space-6);
    width: 100%;
    min-width: 0;
  }

  @media (width < 48rem) {
    .er-file-manager {
      grid-template-columns: 1fr;
    }
  }

  .er-file-manager-side {
    min-width: 0;
    padding: var(--er-space-2);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    align-self: start;
  }

  .er-file-manager-drop {
    display: inline-flex;
    flex: 1;
    align-items: center;
    gap: var(--er-space-2);
    min-width: 0;
    border-radius: var(--er-radius-sm);
  }

  .er-file-manager-drop[data-over] {
    outline: 2px dashed var(--er-ring);
    outline-offset: 2px;
  }

  .er-file-manager-drop svg,
  .er-file-manager-name svg {
    flex: none;
    width: 1rem;
    height: 1rem;
    color: var(--er-muted-foreground);
  }

  .er-file-manager-main {
    display: grid;
    align-content: start;
    gap: var(--er-space-4);
    min-width: 0;
  }

  .er-file-manager-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--er-space-3);
  }

  .er-file-manager-bar .er-breadcrumb-link:is(button) {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    cursor: pointer;
  }

  .er-file-manager-actions {
    display: flex;
    gap: var(--er-space-2);
  }

  .er-file-manager-name {
    display: inline-flex;
    align-items: center;
    gap: var(--er-space-2);
  }

  .er-file-manager-name[draggable='true'] {
    cursor: grab;
  }

  .er-file-manager-name svg[data-kind='folder'] {
    color: var(--er-foreground);
  }

  .er-file-manager-open {
    padding: 0;
    border: 0;
    border-radius: var(--er-radius-sm);
    background: none;
    color: inherit;
    font: inherit;
    font-weight: var(--er-weight-medium);
    text-align: left;
    cursor: pointer;
  }

  .er-file-manager-open:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .er-file-manager-open:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-file-manager-empty {
    color: var(--er-muted-foreground);
  }

  .er-file-manager-dialog form {
    display: grid;
    gap: var(--er-space-4);
  }

  .er-file-manager-picker {
    max-height: 18rem;
    overflow-y: auto;
    padding: var(--er-space-2);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
  }

  .er-file-manager-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
