<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { createTypeahead } from '../../lib/collection'
import type { TreeNode } from './types'

const props = defineProps<{
  nodes: readonly TreeNode[]
  /** Accessible name of the tree. */
  label?: string
  /**
   * Give every row a checkbox. Ticking a folder ticks everything in it, and a folder with only
   * some of its contents ticked shows a dash. Space ticks; Enter still selects and opens.
   */
  checkable?: boolean
}>()

defineSlots<{
  /** Replaces the contents of a row — for icons, badges or counts beside the label. */
  item?: (props: { node: TreeNode; level: number; expanded: boolean; selected: boolean; checked: boolean | 'mixed' }) => unknown
}>()

/** ids of the open folders. */
const expanded = defineModel<string[]>('expanded', { default: () => [] })
/** id of the chosen node. */
const selected = defineModel<string | undefined>('selected')
/**
 * ids of the ticked nodes with nothing inside them (files, and empty folders), with `checkable`.
 * A folder's own tick is worked out from these, so it is never listed.
 */
const checked = defineModel<string[]>('checked', { default: () => [] })

const root = ref<HTMLElement | null>(null)
/** The row Tab lands on and the arrow keys move from. */
const focused = ref<string>()
const typeahead = createTypeahead()

interface Row {
  node: TreeNode
  level: number
  parent?: string
  /** Position among its siblings and how many siblings there are, for screen readers. */
  position: number
  size: number
  folder: boolean
  open: boolean
}

/** Every row currently on screen, top to bottom. Children of a closed folder are not in it. */
const rows = computed(() => {
  const result: Row[] = []
  const walk = (nodes: readonly TreeNode[], level: number, parent?: string) => {
    nodes.forEach((node, index) => {
      const folder = node.children !== undefined
      const open = folder && expanded.value.includes(node.id)
      result.push({ node, level, parent, position: index + 1, size: nodes.length, folder, open })
      if (open) walk(node.children!, level + 1, node.id)
    })
  }
  walk(props.nodes, 1)
  return result
})

const isLeaf = (node: TreeNode) => !node.children?.length

/** For every node, the ids of the leaves under it (itself, for a leaf), and those not held back by a disabled node. */
const leaves = computed(() => {
  const all = new Map<string, string[]>()
  const toggleable = new Map<string, string[]>()
  const walk = (node: TreeNode, blocked: boolean): [string[], string[]] => {
    const off = blocked || !!node.disabled
    let result: [string[], string[]]
    if (isLeaf(node)) result = [[node.id], off ? [] : [node.id]]
    else {
      const parts = node.children!.map((child) => walk(child, off))
      result = [parts.flatMap((part) => part[0]), parts.flatMap((part) => part[1])]
    }
    all.set(node.id, result[0])
    toggleable.set(node.id, result[1])
    return result
  }
  props.nodes.forEach((node) => walk(node, false))
  return { all, toggleable }
})

function checkState(node: TreeNode): boolean | 'mixed' {
  const ids = leaves.value.all.get(node.id) ?? []
  const ticked = ids.filter((id) => checked.value.includes(id)).length
  if (ticked === 0) return false
  return ticked === ids.length ? true : 'mixed'
}

function toggleCheck(row: Row) {
  if (!props.checkable || row.node.disabled) return
  const ids = leaves.value.toggleable.get(row.node.id) ?? []
  if (!ids.length) return
  focused.value = row.node.id
  // Untick only when everything that can change is already ticked; a dash ticks the rest.
  const allOn = ids.every((id) => checked.value.includes(id))
  checked.value = allOn ? checked.value.filter((id) => !ids.includes(id)) : [...checked.value, ...ids.filter((id) => !checked.value.includes(id))]
}

const tabStop = computed(() => {
  const ids = rows.value.map((row) => row.node.id)
  return [focused.value, selected.value].find((id) => id !== undefined && ids.includes(id)) ?? ids[0]
})

function setOpen(id: string, open: boolean) {
  if (open === expanded.value.includes(id)) return
  expanded.value = open ? [...expanded.value, id] : expanded.value.filter((other) => other !== id)
}

async function focusRow(id: string | undefined) {
  if (id === undefined) return
  focused.value = id
  await nextTick()
  const row = Array.from(root.value?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? []).find((el) => el.dataset.id === id)
  row?.focus()
  row?.scrollIntoView({ block: 'nearest' })
}

function activate(row: Row) {
  if (row.node.disabled) return
  focused.value = row.node.id
  selected.value = row.node.id
  if (row.folder) setOpen(row.node.id, !row.open)
}

function onKeydown(event: KeyboardEvent) {
  const list = rows.value
  const index = list.findIndex((row) => row.node.id === tabStop.value)
  const row = list[index]
  if (!row) return
  const enabled = (candidate: Row | undefined) => candidate && !candidate.node.disabled
  const step = (direction: 1 | -1) => {
    for (let next = index + direction; next >= 0 && next < list.length; next += direction) if (enabled(list[next])) return list[next]
    return undefined
  }
  let target: Row | undefined

  switch (event.key) {
    case 'ArrowDown':
      target = step(1)
      break
    case 'ArrowUp':
      target = step(-1)
      break
    case 'Home':
      target = list.find(enabled)
      break
    case 'End':
      target = [...list].reverse().find(enabled)
      break
    case 'ArrowRight':
      // Opens a closed folder; on an open one, steps into it.
      if (row.folder && !row.open) setOpen(row.node.id, true)
      else if (row.open) target = step(1)
      break
    case 'ArrowLeft':
      // Closes an open folder; otherwise goes up to the folder this row is in.
      if (row.open) setOpen(row.node.id, false)
      else target = list.find((candidate) => candidate.node.id === row.parent)
      break
    case ' ':
      if (props.checkable) toggleCheck(row)
      else activate(row)
      break
    case 'Enter':
      activate(row)
      break
    default: {
      const items = Array.from(root.value?.querySelectorAll<HTMLElement>('[role="treeitem"]:not([aria-disabled])') ?? [])
      const match = typeahead(event, items)
      if (!match) return
      focusRow(match.dataset.id)
    }
  }

  event.preventDefault()
  if (target) focusRow(target.node.id)
}
</script>

<template>
  <div ref="root" role="tree" class="er-tree" :aria-label="label" @keydown="onKeydown">
    <!-- A flat list of rows: each one says how deep it is, so screen readers still hear the nesting. -->
    <div
      v-for="row in rows"
      :key="row.node.id"
      role="treeitem"
      class="er-tree-item"
      :tabindex="row.node.id === tabStop ? 0 : -1"
      :aria-level="row.level"
      :aria-posinset="row.position"
      :aria-setsize="row.size"
      :aria-expanded="row.folder ? row.open : undefined"
      :aria-selected="selected === row.node.id"
      :aria-checked="checkable ? checkState(row.node) : undefined"
      :aria-disabled="row.node.disabled || undefined"
      :data-id="row.node.id"
      :style="{ '--er-tree-level': row.level - 1 }"
      @click="activate(row)"
      @focus="focused = row.node.id"
    >
      <svg v-if="row.folder" class="er-tree-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m9 18 6-6-6-6" />
      </svg>
      <span v-else class="er-tree-chevron" />
      <!-- The row carries aria-checked, so the box is only a picture of it; pressing it ticks without selecting. -->
      <span
        v-if="checkable"
        class="er-tree-check"
        :data-state="checkState(row.node) === 'mixed' ? 'mixed' : checkState(row.node) ? 'checked' : 'unchecked'"
        aria-hidden="true"
        @click.stop="toggleCheck(row)"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path v-if="checkState(row.node) === 'mixed'" d="M6 12h12" />
          <path v-else d="M5 12.5 10 17 19 7" />
        </svg>
      </span>
      <slot name="item" :node="row.node" :level="row.level" :expanded="row.open" :selected="selected === row.node.id" :checked="checkable ? checkState(row.node) : false">
        <span class="er-tree-label">{{ row.node.label }}</span>
      </slot>
    </div>
  </div>
</template>

<style>
@layer components {
  .er-tree {
    display: grid;
    gap: 1px;
    width: 100%;
    min-width: 0;
    font-size: 0.875rem;
  }

  .er-tree-item {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    min-width: 0;
    height: 1.875rem;
    padding: 0 0.5rem 0 calc(0.375rem + var(--er-tree-level, 0) * 1rem);
    border-radius: var(--er-radius-sm);
    cursor: default;
    user-select: none;
    outline: none;
  }

  .er-tree-item:hover {
    background: color-mix(in oklab, var(--er-accent) 60%, transparent);
  }

  .er-tree-item[aria-selected='true'] {
    background: var(--er-accent);
    color: var(--er-accent-foreground);
    font-weight: var(--er-weight-medium);
  }

  .er-tree-item:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: -2px;
  }

  .er-tree-item[aria-disabled='true'] {
    opacity: 0.5;
    pointer-events: none;
  }

  .er-tree-chevron {
    flex-shrink: 0;
    width: 1rem;
    height: 1rem;
    color: var(--er-muted-foreground);
    transition: transform var(--er-duration) var(--er-ease);
  }

  .er-tree-item[aria-expanded='true'] > .er-tree-chevron {
    transform: rotate(90deg);
  }

  .er-tree-item svg:not(.er-tree-chevron) {
    flex-shrink: 0;
    width: 1rem;
    height: 1rem;
    color: var(--er-muted-foreground);
  }

  .er-tree-check {
    display: inline-grid;
    flex-shrink: 0;
    place-items: center;
    width: 1rem;
    height: 1rem;
    border: 1px solid var(--er-input);
    border-radius: calc(var(--er-radius-sm) * 0.75);
    background: var(--er-background);
    color: var(--er-primary-foreground);
  }

  .er-tree-check svg {
    width: 0.75rem;
    height: 0.75rem;
    visibility: hidden;
  }

  .er-tree-check:not([data-state='unchecked']) {
    border-color: var(--er-primary);
    background: var(--er-primary);
  }

  .er-tree-check:not([data-state='unchecked']) svg {
    visibility: visible;
  }

  .er-tree-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
