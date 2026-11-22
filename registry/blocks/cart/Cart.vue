<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { Button } from '../../ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card'
import { CartLineItem } from '../../ui/cart-line-item'
import { EmptyState } from '../../ui/empty-state'
import { Field } from '../../ui/field'
import { Input } from '../../ui/input'
import { OrderSummary } from '../../ui/order-summary'
import { ShareButton } from '../../ui/share-button'
import { sampleCart, type CartItem } from './sample-data'
import { cartLink } from './share'

const props = withDefaults(
  defineProps<{
    title?: string
    currency?: string
    locale?: string
    /** Money taken off, as a positive number. */
    discount?: number
    /** What the discount is, e.g. the code that was used. */
    discountLabel?: string
    /** Leave out until it is known; the summary then says it comes later. */
    shipping?: number
    tax?: number
    /** Show a field for a discount code. */
    codes?: boolean
    /** Why the last code was turned down, e.g. "That code has expired." */
    codeError?: string
    /** Set while the checkout is being opened: the button shows a spinner and cannot be pressed twice. */
    loading?: boolean
    /** Where "Continue shopping" goes. */
    shopHref?: string
    /** Heading level of the title. */
    titleAs?: string
    /** Show a button that shares a link to this cart. Read the link back with readCartLink() from share.ts. */
    shareable?: boolean
    /** The page the shared link opens, which should read the cart from it. Defaults to the page the cart is on. */
    shareUrl?: string
    /** The query parameter the link keeps the cart in. */
    shareParam?: string
  }>(),
  { title: 'Your cart', currency: 'USD', locale: 'en-US', codes: true, shopHref: '/', titleAs: 'h2', shareParam: 'cart' },
)

const emit = defineEmits<{
  /** "Checkout" was pressed. */
  checkout: [items: CartItem[]]
  /** The cart's link was shared, through the share sheet or by copying it. */
  share: [url: string]
  /** A discount code was entered. Check it on your server, then set `discount` or `codeError`. */
  applyCode: [code: string]
}>()

/** What is in the cart. The made-up products from sample-data.ts are shown until you pass your own. */
const items = defineModel<CartItem[]>('items', { default: () => sampleCart })

const subtotal = computed(() => items.value.reduce((sum, item) => sum + item.price * item.quantity, 0))
const pieces = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0))

const heading = ref<HTMLElement | null>(null)
/** Said aloud after an item is removed: the row disappears, and nothing else would tell a screen reader user so. */
const message = ref('')
const code = ref('')

// The page's address is only known in the browser, so the link is made once the cart is on the page.
const page = ref<string>()
onMounted(() => (page.value = window.location.href))
const link = computed(() => (page.value ? cartLink(items.value, new URL(props.shareUrl ?? page.value, page.value), props.shareParam) : undefined))

function setQuantity(id: string, quantity: number) {
  items.value = items.value.map((item) => (item.id === id ? { ...item, quantity } : item))
}

async function remove(item: CartItem) {
  items.value = items.value.filter((other) => other.id !== item.id)
  message.value = `${item.title} removed from your cart.`
  // The button that was pressed is gone, so focus would be lost; it goes to the heading instead.
  await nextTick()
  heading.value?.focus()
}
</script>

<template>
  <section class="er-cart">
    <component :is="titleAs" ref="heading" class="er-cart-title" tabindex="-1">
      {{ title }}
      <span v-if="items.length" class="er-cart-count">{{ pieces }} {{ pieces === 1 ? 'item' : 'items' }}</span>
    </component>
    <p class="er-cart-status" role="status">{{ message }}</p>

    <EmptyState v-if="!items.length" title="Your cart is empty" description="Things you add will be listed here.">
      <Button as="a" :href="shopHref">Continue shopping</Button>
    </EmptyState>

    <div v-else class="er-cart-layout">
      <ul class="er-cart-items">
        <li v-for="item in items" :key="item.id">
          <CartLineItem
            :title="item.title"
            :href="item.href"
            :image="item.image"
            :options="item.options"
            :price="item.price"
            :compare-at="item.compareAt"
            :max="item.max"
            :currency="currency"
            :locale="locale"
            :quantity="item.quantity"
            @update:quantity="setQuantity(item.id, $event)"
            @remove="remove(item)"
          />
        </li>
      </ul>

      <Card class="er-cart-summary">
        <CardHeader><CardTitle>Order summary</CardTitle></CardHeader>
        <CardContent>
          <OrderSummary :subtotal="subtotal" :discount="discount" :discount-label="discountLabel" :shipping="shipping" :tax="tax" :currency="currency" :locale="locale">
            <form v-if="codes" class="er-cart-code" novalidate @submit.prevent="code.trim() && emit('applyCode', code.trim())">
              <Field v-slot="{ control }" label="Discount code" :error="codeError">
                <div class="er-cart-code-row">
                  <Input v-bind="control" v-model="code" name="code" autocomplete="off" />
                  <Button type="submit" variant="outline">Apply</Button>
                </div>
              </Field>
            </form>
            <template #footer>
              <Button size="lg" :loading="loading" @click="emit('checkout', items)">Checkout</Button>
              <a class="er-cart-link" :href="shopHref">Continue shopping</a>
              <ShareButton v-if="shareable" class="er-cart-share" variant="ghost" size="sm" :url="link" :title="title" @share="link && emit('share', link)" @copy="emit('share', $event)">
                Share cart
              </ShareButton>
            </template>
          </OrderSummary>
        </CardContent>
      </Card>
    </div>
  </section>
</template>

<style>
@layer components {
  .er-cart {
    display: grid;
    gap: var(--er-space-5);
    width: 100%;
    min-width: 0;
  }

  .er-cart-title {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--er-space-1) var(--er-space-3);
    margin: 0;
    font-size: 1.25rem;
    font-weight: var(--er-weight-semibold);
    line-height: 1.75rem;
    outline: none;
  }

  .er-cart-count {
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    font-weight: 400;
  }

  .er-cart-status {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .er-cart-layout {
    display: grid;
    align-items: start;
    gap: var(--er-space-6);
  }

  /* Side by side once there is room for both; the block measures itself, not the screen. */
  .er-cart {
    container-type: inline-size;
  }

  @container (min-width: 44rem) {
    .er-cart-layout {
      grid-template-columns: minmax(0, 1fr) 20rem;
      gap: var(--er-space-8);
    }
  }

  .er-cart-items {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-cart-items li {
    padding-block: var(--er-space-4);
    border-bottom: 1px solid var(--er-border);
  }

  .er-cart-items li:first-child {
    padding-top: 0;
  }

  .er-cart-code-row {
    display: flex;
    gap: var(--er-space-2);
  }

  .er-cart-link {
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    text-align: center;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .er-cart-share {
    justify-self: center;
  }

  .er-cart-link:hover {
    color: var(--er-foreground);
  }

  .er-cart-link:focus-visible {
    border-radius: var(--er-radius-sm);
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }
}
</style>
