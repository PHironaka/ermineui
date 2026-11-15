<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { TransferItem } from './types'

const props = withDefaults(
  defineProps<{
    items: TransferItem[]
    /** Headings of the two lists. */
    sourceLabel?: string
    targetLabel?: string
    /** Show a box above each list to narrow it down by name. */
    filter?: boolean
    /** Submit the chosen values with a form under this name, one entry each. */
    name?: string
    disabled?: boolean
  }>(),
  { sourceLabel: 'Available', targetLabel: 'Chosen' },
)

/** Values on the chosen side, in the order they were moved there. */
const chosen = defineModel<string[]>({ default: () => [] })

const id = useId()
const ticked = ref<Record<'source' | 'target', string[]>>({ source: [], target: [] })
const query = ref<Record<'source' | 'target', string>>({ source: '', target: '' })
const status = ref('')

const sides = computed(() => {
  const byValue = new Map(props.items.map((item) => [item.value, item]))
  const target = chosen.value.map((value) => byValue.get(value)).filter((item): item is TransferItem => !!item)
  const source = props.items.filter((item) => !chosen.value.includes(item.value))
  return { source, target }
})
const shown = (side: 'source' | 'target') => {
  const term = query.value[side].trim().toLowerCase()
  return term ? sides.value[side].filter((item) => item.label.toLowerCase().includes(term)) : sides.value[side]
}
const movable = (side: 'source' | 'target') => shown(side).filter((item) => !item.disabled)

function toggle(side: 'source' | 'target', value: string, on: boolean) {
  ticked.value[side] = on ? [...ticked.value[side], value] : ticked.value[side].filter((other) => other !== value)
}

function move(from: 'source' | 'target', values: string[]) {
  if (!values.length) return
  chosen.value = from === 'source' ? [...chosen.value, ...values] : chosen.value.filter((value) => !values.includes(value))
  ticked.value[from] = ticked.value[from].filter((value) => !values.includes(value))
  const to = from === 'source' ? props.targetLabel : props.sourceLabel
  status.value = `${values.length === 1 ? (props.items.find((item) => item.value === values[0])?.label ?? '1 item') : `${values.length} items`} moved to ${to}.`
}

const movableTicked = (side: 'source' | 'target') => ticked.value[side].filter((value) => movable(side).some((item) => item.value === value))
</script>

<template>
  <div class="er-transfer-list" :data-disabled="disabled || undefined">
    <fieldset v-for="side in (['source', 'target'] as const)" :key="side" class="er-transfer-list-side" :disabled="disabled" :data-side="side">
      <legend class="er-transfer-list-legend">
        {{ side === 'source' ? sourceLabel : targetLabel }}
        <span class="er-transfer-list-count">{{ sides[side].length }}</span>
      </legend>
      <input
        v-if="filter"
        v-model="query[side]"
        type="search"
        class="er-transfer-list-filter"
        :aria-label="`Filter ${side === 'source' ? sourceLabel : targetLabel}`"
        placeholder="Filter…"
      />
      <ul class="er-transfer-list-items">
        <li v-for="item in shown(side)" :key="item.value">
          <label class="er-transfer-list-item" :data-disabled="item.disabled || undefined">
            <input
              type="checkbox"
              :checked="ticked[side].includes(item.value)"
              :disabled="item.disabled"
              @change="toggle(side, item.value, ($event.target as HTMLInputElement).checked)"
            />
            {{ item.label }}
          </label>
        </li>
        <li v-if="!shown(side).length" class="er-transfer-list-empty">{{ query[side] ? 'Nothing matches.' : 'Nothing here.' }}</li>
      </ul>
    </fieldset>

    <div class="er-transfer-list-buttons" role="group" aria-label="Move items">
      <button type="button" class="er-transfer-list-button" :disabled="disabled || !movableTicked('source').length" @click="move('source', movableTicked('source'))">
        <span aria-hidden="true">›</span> Move ticked to {{ targetLabel }}
      </button>
      <button type="button" class="er-transfer-list-button" :disabled="disabled || !movable('source').length" @click="move('source', movable('source').map((item) => item.value))">
        <span aria-hidden="true">»</span> Move all to {{ targetLabel }}
      </button>
      <button type="button" class="er-transfer-list-button" :disabled="disabled || !movableTicked('target').length" @click="move('target', movableTicked('target'))">
        <span aria-hidden="true">‹</span> Move ticked to {{ sourceLabel }}
      </button>
      <button type="button" class="er-transfer-list-button" :disabled="disabled || !movable('target').length" @click="move('target', movable('target').map((item) => item.value))">
        <span aria-hidden="true">«</span> Move all to {{ sourceLabel }}
      </button>
    </div>

    <p :id="`${id}-status`" class="er-transfer-list-status" role="status">{{ status }}</p>
    <template v-if="name">
      <input v-for="value in chosen" :key="value" type="hidden" :name="name" :value="value" :disabled="disabled" />
    </template>
  </div>
</template>

<style>
@layer components {
  .er-transfer-list {
    container-type: inline-size;
    display: grid;
    gap: 0.75rem;
    min-width: 0;
  }

  @container (min-width: 34rem) {
    .er-transfer-list {
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      align-items: start;
    }

    .er-transfer-list-side[data-side='target'] {
      grid-column: 3;
      grid-row: 1;
    }

    .er-transfer-list-buttons {
      grid-column: 2;
      grid-row: 1;
      align-self: center;
    }

    .er-transfer-list-status {
      grid-column: 1 / -1;
    }
  }

  .er-transfer-list-side {
    display: grid;
    gap: 0.5rem;
    min-width: 0;
    margin: 0;
    padding: 0.75rem;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
  }

  .er-transfer-list-legend {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0 0.25rem;
    font-size: 0.875rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-transfer-list-count {
    padding: 0 0.4375rem;
    border-radius: 999px;
    background: var(--er-muted);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-medium);
  }

  .er-transfer-list-filter {
    width: 100%;
    height: var(--er-control-sm, 2rem);
    padding: 0 0.625rem;
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-control);
    background: var(--er-input-background);
    color: var(--er-foreground);
    font: inherit;
    font-size: 0.875rem;
  }

  .er-transfer-list-filter:focus-visible {
    border-color: var(--er-ring);
    outline: 2px solid color-mix(in oklab, var(--er-ring) 45%, transparent);
  }

  .er-transfer-list-items {
    display: grid;
    align-content: start;
    gap: 1px;
    height: 14rem;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }

  .er-transfer-list-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.375rem 0.5rem;
    border-radius: var(--er-radius-sm);
    font-size: 0.875rem;
    cursor: pointer;
  }

  .er-transfer-list-item:hover {
    background: var(--er-accent);
  }

  .er-transfer-list-item input {
    width: 1rem;
    height: 1rem;
    margin: 0;
    accent-color: var(--er-primary);
  }

  .er-transfer-list-item[data-disabled] {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .er-transfer-list-empty {
    padding: 0.75rem 0.5rem;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-transfer-list-buttons {
    display: grid;
    gap: 0.375rem;
  }

  .er-transfer-list-button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    height: var(--er-control-sm, 2rem);
    padding: 0 0.75rem;
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-control);
    background: var(--er-input-background);
    color: var(--er-foreground);
    font: inherit;
    font-size: 0.8125rem;
    font-weight: var(--er-weight-medium);
    white-space: nowrap;
    cursor: pointer;
  }

  .er-transfer-list-button:hover:not(:disabled) {
    background: var(--er-accent);
  }

  .er-transfer-list-button:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-transfer-list-button:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .er-transfer-list-button span {
    width: 0.75rem;
    font-size: 1rem;
    line-height: 1;
  }

  .er-transfer-list-status {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-transfer-list-status:empty {
    display: none;
  }
}
</style>
