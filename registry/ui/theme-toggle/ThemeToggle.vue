<script setup lang="ts">
import { Button } from '../button'
import { SegmentedControl, SegmentedControlItem } from '../segmented-control'
import { useTheme, type ThemeChoice } from './theme'

const props = withDefaults(
  defineProps<{
    /**
     * "button": one icon button that switches between light and dark.
     * "segmented": three choices, light, dark and system, side by side.
     */
    variant?: 'button' | 'segmented'
    /** Show only the icons in the segmented variant; each keeps its name for screen readers. */
    iconsOnly?: boolean
    /** Accessible name. Default "Dark theme" for the button (pressed when dark), "Theme" for the segmented choice. */
    label?: string
    /** Where the choice is remembered in localStorage. Toggles that share a key stay in step. */
    storageKey?: string
    /** How the theme is marked: data-theme="dark" or class="dark". */
    attribute?: 'data-theme' | 'class'
    /** The element to theme, or a selector for it. Default <html>. */
    target?: HTMLElement | string
    size?: 'sm' | 'md'
  }>(),
  { variant: 'button', storageKey: 'ermine-theme', attribute: 'data-theme', size: 'md' },
)

const emit = defineEmits<{
  /** The reader picked a theme. */
  change: [choice: ThemeChoice]
}>()

const { choice, resolved } = useTheme({
  storageKey: props.storageKey,
  attribute: props.attribute,
  target: () =>
    typeof props.target === 'string' ? document.querySelector<HTMLElement>(props.target) : (props.target ?? document.documentElement),
})

function pick(next: ThemeChoice) {
  choice.value = next
  emit('change', next)
}

const choices: { value: ThemeChoice; text: string }[] = [
  { value: 'light', text: 'Light' },
  { value: 'dark', text: 'Dark' },
  { value: 'system', text: 'System' },
]
</script>

<template>
  <Button
    v-if="variant === 'button'"
    class="er-theme-toggle"
    variant="outline"
    :size="size === 'sm' ? 'sm' : 'icon'"
    :data-small="size === 'sm' ? '' : undefined"
    :aria-label="label ?? 'Dark theme'"
    :aria-pressed="resolved === 'dark'"
    @click="pick(resolved === 'dark' ? 'light' : 'dark')"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <!-- The sun shows in the dark theme, as the way back to light; the moon in the light theme. -->
      <g v-if="resolved === 'dark'">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </g>
      <path v-else d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
    </svg>
  </Button>

  <SegmentedControl
    v-else
    class="er-theme-toggle"
    :model-value="choice"
    :label="label ?? 'Theme'"
    :size="size"
    :data-icons-only="iconsOnly ? '' : undefined"
    @update:model-value="pick($event as ThemeChoice)"
  >
    <SegmentedControlItem v-for="item in choices" :key="item.value" :value="item.value" :label="iconsOnly ? item.text : undefined">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <g v-if="item.value === 'light'">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </g>
        <path v-else-if="item.value === 'dark'" d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        <path v-else d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8 21h8M12 17v4" />
      </svg>
      <span v-if="!iconsOnly">{{ item.text }}</span>
    </SegmentedControlItem>
  </SegmentedControl>
</template>

<style>
@layer components {
  .er-theme-toggle svg {
    flex-shrink: 0;
    width: 1rem;
    height: 1rem;
  }

  /* The small button stays square. */
  .er-theme-toggle[data-small] {
    width: var(--er-control-sm);
    padding: 0;
  }
}
</style>
