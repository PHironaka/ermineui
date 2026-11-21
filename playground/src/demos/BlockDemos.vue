<script setup lang="ts">
import { ref } from 'vue'
import { BlogPost } from '../../../registry/blocks/blog-post'
import { Changelog } from '../../../registry/blocks/changelog'
import { ChatApp, type ChatAppMessage, type ChatConversation } from '../../../registry/blocks/chat-app'
import { ContactForm, type ContactMessage } from '../../../registry/blocks/contact-form'
import { DocsLayout } from '../../../registry/blocks/docs-layout'
import { Faq } from '../../../registry/blocks/faq'
import { FeatureGrid } from '../../../registry/blocks/feature-grid'
import { ForgotPassword } from '../../../registry/blocks/forgot-password'
import { Hero, sampleHeroImage } from '../../../registry/blocks/hero'
import { WebglHero } from '../../../registry/blocks/webgl-hero'
import { torusKnotScene, type ShaderPreset } from '../../../registry/ui/shader-canvas'
import { Inbox } from '../../../registry/blocks/inbox'
import { MediaText } from '../../../registry/blocks/media-text'
import { Newsletter } from '../../../registry/blocks/newsletter'
import { Onboarding, type OnboardingValues } from '../../../registry/blocks/onboarding'
import { Profile } from '../../../registry/blocks/profile'
import { NotFound } from '../../../registry/blocks/not-found'
import { OrderConfirmation } from '../../../registry/blocks/order-confirmation'
import { OrderHistory } from '../../../registry/blocks/order-history'
import { PricingPage } from '../../../registry/blocks/pricing-page'
import { ProductDetail, type ProductSelection } from '../../../registry/blocks/product-detail'
import { ProductListing } from '../../../registry/blocks/product-listing'
import { SignUp } from '../../../registry/blocks/sign-up'
import { Testimonials } from '../../../registry/blocks/testimonials'
import { SiteFooter } from '../../../registry/blocks/site-footer'
import { SiteHeader } from '../../../registry/blocks/site-header'
import { TeamMembers } from '../../../registry/blocks/team-members'
import { BillingPage } from '../../../registry/blocks/billing'
import { ApiKeys, sampleKeys, type ApiKey, type ApiKeyRequest, type NewApiKey } from '../../../registry/blocks/api-keys'
import { addDays, today } from '../../../registry/ui/calendar'
import { TwoFactor } from '../../../registry/blocks/two-factor'
import { CalendarApp } from '../../../registry/blocks/calendar-app'
import { StatusPage, sampleServices } from '../../../registry/blocks/status-page'
import { LogoCloud } from '../../../registry/blocks/logo-cloud'
import { StatsBand } from '../../../registry/blocks/stats-band'
import { CallToAction } from '../../../registry/blocks/call-to-action'
import { TeamGrid } from '../../../registry/blocks/team-grid'
import { Maintenance } from '../../../registry/blocks/maintenance'
import { Button } from '../../../registry/ui/button'
import { SegmentedControl, SegmentedControlItem } from '../../../registry/ui/segmented-control'
import Demo from '../Demo.vue'
import heroVideo from '../assets/hero-sample.webm'

// Team members and billing
const teamEvent = ref('nothing yet')
const billingEvent = ref('nothing yet')
const planCancelled = ref(false)

// Two-step sign-in: a pretend check. 123456 and the recovery code abcd-efgh are right.
const twoFactorError = ref('')
const twoFactorLoading = ref(false)
const twoFactorEvent = ref('waiting for a code')
function verifyCode(code: string, { recovery, trust }: { recovery: boolean; trust: boolean }) {
  twoFactorError.value = ''
  twoFactorLoading.value = true
  setTimeout(() => {
    twoFactorLoading.value = false
    const right = recovery ? code.toLowerCase() === 'abcd-efgh' : code === '123456'
    if (right) twoFactorEvent.value = `signed in with ${recovery ? 'a recovery code' : 'a code'}${trust ? ', device trusted' : ''}`
    else twoFactorError.value = recovery ? 'That recovery code is not right, or has been used.' : 'That code did not work. Check the newest one and try again.'
  }, 300)
}

// Status page: history fixed to one date, so the bars and numbers stay the same.
const statusServices = sampleServices('2026-11-14')
const statusEvent = ref('nothing yet')

// Maintenance: back in about two hours from when the page opened.
const maintenanceUntil = new Date(Date.now() + 2 * 3_600_000 + 5 * 60_000).toISOString()
const maintenanceEvent = ref('nothing yet')

// Calendar app
const calendarAppEvent = ref('nothing yet')

// API keys: a pretend server that makes the secret. A real one returns it once and stores only a hash.
const apiKeys = ref<ApiKey[]>([...sampleKeys])
const newKey = ref<NewApiKey | null>(null)
const keyEvent = ref('nothing yet')
let keyCount = 0
function createKey(request: ApiKeyRequest) {
  keyCount += 1
  const secret = `nw_live_demo${keyCount}x8Kq2mVt9LrW4ZpYc7Hs3`
  const created = today()
  apiKeys.value = [
    { id: `new${keyCount}`, name: request.name, hint: `nw_live_…${secret.slice(-4)}`, scope: request.scope, created, expires: request.expiresIn ? addDays(created, request.expiresIn) : undefined },
    ...apiKeys.value,
  ]
  newKey.value = { name: request.name, secret }
  keyEvent.value = `created ${request.name} (${request.scope}, ${request.expiresIn || 'never'})`
}

// Pricing page
const pricingEvent = ref('no plan chosen')

// Newsletter: a pretend request, with one address the "server" turns down.
const subscribed = ref(false)
const subscribing = ref(false)
const subscribeError = ref('')
function subscribe({ email }: { email: string }) {
  subscribing.value = true
  subscribeError.value = ''
  setTimeout(() => {
    subscribing.value = false
    if (email === 'taken@example.com') subscribeError.value = 'That address is already on the list.'
    else subscribed.value = true
  }, 300)
}

// Contact form
const contactSent = ref(false)
const contactSending = ref(false)
const contactEvent = ref('nothing sent')
function sendContact(values: ContactMessage) {
  contactSending.value = true
  setTimeout(() => {
    contactSending.value = false
    contactSent.value = true
    contactEvent.value = `sent: ${values.topic} from ${values.name}`
  }, 300)
}

// Inbox
const mailEvent = ref('nothing yet')

// Chat app: a sent message is "delivered" a moment later.
const chatConversations = ref<ChatConversation[]>()
function chatSent(conversation: ChatConversation, message: ChatAppMessage) {
  setTimeout(() => {
    chatConversations.value = chatConversations.value?.map((item) =>
      item.id === conversation.id ? { ...item, messages: item.messages.map((m) => (m.id === message.id ? { ...m, status: 'sent' as const } : m)) } : item,
    )
  }, 400)
}

// Onboarding
const onboardingStep = ref(1)
const onboardingEvent = ref('not finished')
function onboarded(values: OnboardingValues) {
  onboardingEvent.value = `done: ${values.name}, ${values.size}, ${values.goals.join(' + ')}`
}

// Profile
const profileEvent = ref('not following')

// Testimonials
const testimonialLayout = ref<'grid' | 'featured'>('grid')

// Hero
const heroLayout = ref<'rule' | 'center' | 'bottom'>('rule')
const heroBackground = ref<'image' | 'video'>('image')
const heroTitles = { rule: 'Field Studio', center: 'Rooms that hold the light', bottom: 'Houses for the way you live' }

// WebGL hero
const webglPreset = ref<ShaderPreset | 'knot'>('aurora')
const webglAlign = ref<'center' | 'start'>('center')

// Product detail
const detailLoading = ref(false)
const detailSaved = ref(false)
const detailEvent = ref('nothing added yet')
function addToCart(selection: ProductSelection) {
  detailLoading.value = true
  setTimeout(() => {
    detailLoading.value = false
    detailEvent.value = `added ${selection.quantity} × ${selection.id} (${Object.values(selection.options).join(', ')})`
  }, 400)
}

// Product listing
const listingSaved = ref<string[]>([])
const listingEvent = ref('nothing added yet')

// Order history
const historyEvent = ref('nothing pressed')

// Sign up
const signUpLoading = ref(false)
const signUpError = ref<string>()
const signUpEvent = ref('not sent')
function signUp(values: { name: string; email: string }) {
  signUpError.value = undefined
  signUpLoading.value = true
  setTimeout(() => {
    signUpLoading.value = false
    // An address at taken.example stands in for one that already has an account.
    if (values.email.endsWith('@taken.example')) signUpError.value = 'There is already an account with that email.'
    else signUpEvent.value = `account made for ${values.name}`
  }, 600)
}

// Forgot password
const resetLoading = ref(false)
const resetSent = ref(false)
function sendReset() {
  resetLoading.value = true
  setTimeout(() => {
    resetLoading.value = false
    resetSent.value = true
  }, 500)
}

// Not found
const searched = ref('nothing searched')
</script>

<template>
  <Demo name="hero" title="Block: Hero" description="The first section of a page over a full-bleed picture or a looping video: small type on a hairline, a centred headline, or one along the bottom. The picture fades as it scrolls away. The video has a pause button and stays still for readers who ask for less motion." wide>
    <div class="stack" style="max-width: 72rem">
      <div class="row">
        <SegmentedControl v-model="heroLayout" label="Hero layout" size="sm">
          <SegmentedControlItem value="rule">Rule</SegmentedControlItem>
          <SegmentedControlItem value="center">Centre</SegmentedControlItem>
          <SegmentedControlItem value="bottom">Bottom</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl v-model="heroBackground" label="Hero background" size="sm">
          <SegmentedControlItem value="image">Image</SegmentedControlItem>
          <SegmentedControlItem value="video">Video</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <div class="block-frame">
        <Hero
          :layout="heroLayout"
          :title="heroTitles[heroLayout]"
          :eyebrow="heroLayout === 'rule' ? '' : 'Field Studio · Los Angeles'"
          :description="heroLayout === 'rule' ? 'Architecture and interiors' : 'Architecture and interiors for houses, studios and the gardens between them.'"
          :video="heroBackground === 'video' ? { src: [{ src: heroVideo, type: 'video/webm' }], poster: sampleHeroImage.src } : null"
          :primary-action="{ label: 'Schedule a conversation', href: '#sign-up' }"
          :secondary-action="heroLayout === 'rule' ? null : { label: 'See the work', href: '#product-listing' }"
          title-as="h3"
          style="--er-hero-height: 38rem"
        >
          <template #header>
            <nav class="hero-nav" aria-label="Field Studio">
              <a href="#hero">Projects</a>
              <a href="#hero">Journal</a>
              <a href="#hero">About</a>
              <a href="#hero">Contact</a>
            </nav>
          </template>
        </Hero>
      </div>
    </div>
  </Demo>

  <Demo name="webgl-hero" title="Block: WebGL hero" description="A first section over live WebGL in the theme's colours, with no library: aurora, contour lines, a dot grid, or a 3D torus knot, each leaning towards the pointer. Switch the theme and the colours follow. It rests off screen, has a pause button, and holds still for readers who ask for less motion." wide>
    <div class="stack" style="max-width: 72rem">
      <div class="row">
        <SegmentedControl v-model="webglPreset" label="Shader" size="sm">
          <SegmentedControlItem value="aurora">Aurora</SegmentedControlItem>
          <SegmentedControlItem value="contours">Contours</SegmentedControlItem>
          <SegmentedControlItem value="dots">Dots</SegmentedControlItem>
          <SegmentedControlItem value="knot">Knot</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl v-model="webglAlign" label="WebGL hero alignment" size="sm">
          <SegmentedControlItem value="center">Centre</SegmentedControlItem>
          <SegmentedControlItem value="start">Start</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <div class="block-frame">
        <WebglHero
          :preset="webglPreset === 'knot' ? 'aurora' : webglPreset"
          :setup="webglPreset === 'knot' ? torusKnotScene : undefined"
          :uniforms="{ u_strength: 0.3 }"
          :align="webglAlign"
          title-as="h3"
          style="--er-webgl-hero-height: 34rem"
        />
      </div>
    </div>
  </Demo>

  <Demo name="product-detail" title="Block: Product detail" description="A product's page: pictures, price, stock, options, quantity and “Add to cart”, then its details and reviews. Press a row of the rating summary to list only those reviews." wide>
    <div class="stack" style="max-width: 60rem">
      <ProductDetail v-model:saved="detailSaved" :loading="detailLoading" title-as="h3" @add-to-cart="addToCart" />
      <p class="readout">{{ detailEvent }} · saved: {{ detailSaved }}</p>
    </div>
  </Demo>

  <Demo name="product-listing" title="Block: Product listing" description="A grid of products with filters, a way to sort, a wishlist heart on each, and pages." wide>
    <div class="stack" style="max-width: 60rem">
      <ProductListing v-model:saved="listingSaved" title-as="h3" @add-to-cart="listingEvent = `added ${$event.title}`" />
      <p class="readout">{{ listingEvent }} · saved: {{ listingSaved.length }}</p>
    </div>
  </Demo>

  <Demo name="order-confirmation" title="Block: Order confirmation" description="The page after paying: a thank-you with the order number, where it has got to, where it is going, and what was bought." wide>
    <div class="stack" style="max-width: 60rem">
      <OrderConfirmation title-as="h3" track-href="#order-history" shop-href="#product-listing" />
    </div>
  </Demo>

  <Demo name="order-history" title="Block: Order history" description="Past orders, each with its status and what was in it. Orders still on their way show how far they have got.">
    <div class="stack" style="max-width: 32rem">
      <OrderHistory title-as="h3" @view="historyEvent = `view ${$event.number}`" @reorder="historyEvent = `buy again ${$event.number}`" />
      <p class="readout">{{ historyEvent }}</p>
    </div>
  </Demo>

  <Demo name="sign-up" title="Block: Sign up" description="Name, email and a password with a strength meter, and terms to agree to. An address at taken.example shows a server error.">
    <div class="stack" style="justify-items: center">
      <SignUp :loading="signUpLoading" :error="signUpError" terms-href="#sign-up" privacy-href="#sign-up" sign-in-href="#sign-in" @submit="signUp" />
      <p class="readout">{{ signUpEvent }}</p>
    </div>
  </Demo>

  <Demo name="forgot-password" title="Block: Forgot password" description="Asks for an email to send a reset link to, then says to check the inbox, whether or not the address has an account.">
    <ForgotPassword v-model:sent="resetSent" :loading="resetLoading" sign-in-href="#sign-in" @submit="sendReset" />
  </Demo>

  <Demo name="media-text" title="Block: Media and text" description="A headline, body copy and a picture, in three layouts: side by side (either way round), stacked, and three columns with the call to action on its own. Each stacks on a phone." wide>
    <div class="stack" style="max-width: 60rem; gap: 3rem">
      <MediaText title-as="h3" :primary-action="{ label: 'Shop the collection', href: '#product-listing' }" :secondary-action="{ label: 'How it is made', href: '#product-detail' }" />
      <MediaText
        reverse
        title-as="h3"
        eyebrow="In the studio"
        title="Small batches, one kiln"
        ratio="1"
        note=""
        :secondary-action="null"
        :primary-action="{ label: 'Meet the makers', href: '#product-detail' }"
      >
        <p>We fire on Tuesdays and Fridays. Whatever comes out of the kiln that week is what goes on sale.</p>
        <p>Seconds, with a wobble or a speck in the glaze, are sold at half price.</p>
      </MediaText>
      <MediaText layout="stacked" title-as="h3" eyebrow="New season" title="The autumn glazes are here" :secondary-action="null" :primary-action="{ label: 'See the colours', href: '#product-listing' }" />
      <MediaText
        layout="columns"
        title-as="h3"
        eyebrow="Gift cards"
        title="Not sure what they would pick?"
        body="Send a card by email in any amount from $20. It never runs out, and it can be spent in the shop or the studio."
        note="Arrives in minutes, or on the day you choose."
        :primary-action="{ label: 'Buy a gift card', href: '#cart' }"
        :secondary-action="{ label: 'Check a balance', href: '#cart' }"
      />
    </div>
  </Demo>

  <Demo name="not-found" title="Block: Not found" description="The page for a wrong address or an error: what happened in plain words, a search box, and the way home.">
    <div class="stack" style="max-width: 32rem">
      <NotFound title-as="h3" search home-href="#button" @search="searched = `searched for ${$event}`" />
      <p class="readout">{{ searched }}</p>
    </div>
  </Demo>

  <Demo name="site-header" title="Block: Site header" description="The brand, the main links with panels of further links, and the sign-in buttons. When there is no room, a menu button opens the links in a panel from the side. The light and dark button is off here, since the playground has its own." wide>
    <div class="stack" style="width: 100%; max-width: none; gap: 1.5rem">
      <div class="block-frame site-header-frame">
        <SiteHeader current="#pricing" :theme-toggle="false" label="Northwind" />
      </div>
      <div class="block-frame site-header-frame" style="max-width: 24rem">
        <SiteHeader :theme-toggle="false" label="Northwind, narrow" />
      </div>
    </div>
  </Demo>

  <Demo name="site-footer" title="Block: Site footer" description="The brand and a line about it, columns of links under headings, and a bottom row with the copyright, legal links and links elsewhere. The columns fold under the brand on a narrow screen." wide>
    <div class="block-frame">
      <SiteFooter :year="2026" heading-as="h3" />
    </div>
  </Demo>

  <Demo name="feature-grid" title="Block: Feature grid" description="A heading over a grid of features, each with an icon, a title and a line or two. Up to two, three or four columns, fewer as the space narrows." wide>
    <div class="stack" style="width: 100%; max-width: none; gap: 3rem">
      <FeatureGrid title-as="h3">
        <template #actions><Button as="a" href="#pricing-page">See pricing</Button></template>
      </FeatureGrid>
      <FeatureGrid
        title-as="h3"
        align="center"
        :columns="2"
        eyebrow=""
        title="Two ways to start"
        description=""
        :features="[
          { icon: 'upload', title: 'Import a repository', description: 'Point us at a Git repository and we work out how to build it.', href: '#feature-grid' },
          { icon: 'file', title: 'Start from a template', description: 'Pick a starter site and have it live before the kettle boils.', href: '#feature-grid' },
        ]"
      />
    </div>
  </Demo>

  <Demo name="testimonials" title="Block: Testimonials" description="Quotes from customers with their names, roles and pictures, in a grid of cards or with one featured above the rest. Initials stand in when there is no picture." wide>
    <div class="stack" style="width: 100%; max-width: none; gap: 3rem">
      <SegmentedControl v-model="testimonialLayout" label="Testimonials layout" size="sm">
        <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
        <SegmentedControlItem value="featured">Featured</SegmentedControlItem>
      </SegmentedControl>
      <Testimonials :layout="testimonialLayout" title-as="h3" />
    </div>
  </Demo>

  <Demo name="faq" title="Block: FAQ" description="Common questions that open to show their answers, with the heading above them or beside them, and a link for anything else." wide>
    <div class="stack" style="width: 100%; max-width: 64rem; gap: 3rem">
      <Faq layout="split" title-as="h3" />
    </div>
  </Demo>

  <Demo name="pricing-page" title="Block: Pricing page" description="A whole pricing page: the plans side by side with monthly or yearly billing, a table comparing every feature, whose prices follow the billing switch, and questions about billing." wide>
    <div class="stack" style="width: 100%; max-width: none">
      <PricingPage title-as="h3" current="hobby" @select="(plan, period) => (pricingEvent = `chose ${plan.name}, ${period}`)" />
      <p class="readout">{{ pricingEvent }}</p>
    </div>
  </Demo>

  <Demo name="newsletter" title="Block: Newsletter" description="An email box with a button, checked before sending, that confirms in place once signed up. As a band beside the text, or in a card. Try taken@example.com for the server's error.">
    <div class="stack" style="width: 100%; max-width: 56rem; gap: 2.5rem">
      <Newsletter v-model:subscribed="subscribed" title-as="h3" :loading="subscribing" :error="subscribeError" @submit="subscribe" />
      <Newsletter layout="card" title-as="h3" title="Join the waitlist" description="We are letting teams in a few at a time. Leave your address and we will write when it is your turn." action="Join" note="" success-title="You are on the list" success-message="We will write to you when your place opens up." />
    </div>
  </Demo>

  <Demo name="contact-form" title="Block: Contact form" description="Name, email, a topic and a message, checked before sending, beside other ways to get in touch. Thanks the reader in place once sent." wide>
    <div class="stack" style="width: 100%; max-width: 60rem">
      <ContactForm v-model:sent="contactSent" title-as="h3" :loading="contactSending" @submit="sendContact" />
      <p class="readout">{{ contactEvent }}</p>
    </div>
  </Demo>

  <Demo name="inbox" title="Block: Inbox" description="A list of messages beside the one being read, with search, unread marks, reply, archive and delete. Drag the line between them to resize. When narrow, the list and the message take turns, and focus follows." wide>
    <div class="stack" style="width: 100%; max-width: none; gap: 1.5rem">
      <Inbox title-as="h3" @open="(m) => (mailEvent = `opened ${m.subject}`)" @archive="(m) => (mailEvent = `archived ${m.subject}`)" @reply="(m) => (mailEvent = `reply to ${m.from}`)" />
      <p class="readout">{{ mailEvent }}</p>
      <div style="max-width: 24rem; width: 100%">
        <Inbox title="Inbox, narrow" title-as="h3" />
      </div>
    </div>
  </Demo>

  <Demo name="chat-app" title="Block: Chat app" description="Conversations with unread counts beside the one that is open, built from the chat components. Messages send on Enter and show as delivered once the pretend server has them." wide>
    <div class="stack" style="width: 100%; max-width: none">
      <ChatApp v-model:conversations="chatConversations" title-as="h3" @send="chatSent" />
    </div>
  </Demo>

  <Demo name="onboarding" title="Block: Onboarding" description="A few short steps for a new account, each checked before moving on, with the steps shown above and a summary at the end. Focus moves to each step's heading, and finished steps can be pressed to go back.">
    <div class="stack" style="width: 100%; max-width: 34rem">
      <Onboarding v-model:step="onboardingStep" title-as="h3" @complete="onboarded" @skip="onboardingEvent = 'skipped'" />
      <p class="readout">{{ onboardingEvent }}</p>
    </div>
  </Demo>

  <Demo name="profile" title="Block: Profile" description="A person's page: picture, name, bio and counts, follow and message buttons, then tabs for a year of activity with pinned projects, and every project." wide>
    <div class="stack" style="width: 100%; max-width: 56rem">
      <Profile title-as="h3" activity-end="2026-11-14" @follow="(on) => (profileEvent = on ? 'following' : 'not following')" @message="profileEvent = 'message'" />
      <p class="readout">{{ profileEvent }}</p>
    </div>
  </Demo>

  <Demo name="docs-layout" title="Block: Docs layout" description="A documentation page: section links down the side, a breadcrumb, the article, previous and next, and On this page following the reading. Narrower, the links fold behind a Menu button and On this page goes." wide>
    <div id="docs-frame" class="block-frame docs-frame" tabindex="0" aria-label="Docs layout preview">
      <DocsLayout title-as="h3" scroll-root="#docs-frame" breadcrumb-label="Docs breadcrumb" toc-label="On this docs page" />
    </div>
  </Demo>

  <Demo name="blog-post" title="Block: Blog post" description="An article page: title, author, date and reading time worked out from the text, a cover picture, the post, tags, sharing, an author box and posts to read next." wide>
    <div class="stack" style="width: 100%; max-width: none">
      <BlogPost title-as="h3" published="2026-11-03T09:00:00Z" />
    </div>
  </Demo>

  <Demo name="changelog" title="Block: Changelog" description="Releases newest first along a line, each with its date, version, a summary and changes marked new, improved or fixed. The filter shows one kind at a time." wide>
    <div class="stack" style="width: 100%; max-width: 52rem">
      <Changelog title-as="h3" />
    </div>
  </Demo>

  <Demo name="team-members" title="Block: Team members" description="Invite people by email with a role, change what each member can do, remove someone after a confirmation, and resend or cancel invites that are still waiting." wide>
    <div class="stack" style="width: 100%; max-width: 48rem">
      <TeamMembers
        title-as="h3"
        @invite="(invite) => (teamEvent = `invited ${invite.email} as ${invite.role}`)"
        @change-role="(member, role) => (teamEvent = `${member.id} → ${role}`)"
        @remove="(member) => (teamEvent = `removed ${member.id}`)"
        @resend="(invite) => (teamEvent = `resent to ${invite.email}`)"
        @revoke="(invite) => (teamEvent = `cancelled ${invite.email}`)"
      />
      <p class="readout">{{ teamEvent }}</p>
    </div>
  </Demo>

  <Demo name="billing" title="Block: Billing" description="The plan with its renewal date, usage against the plan's limits, the card on file and past invoices. Cancelling asks first and can be undone until the plan ends." wide>
    <div class="stack" style="width: 100%; max-width: 52rem">
      <BillingPage
        v-model:cancelled="planCancelled"
        title-as="h3"
        @change-plan="billingEvent = 'change plan'"
        @update-payment="billingEvent = 'update card'"
        @cancel="billingEvent = 'cancelled'"
        @resume="billingEvent = 'resumed'"
      />
      <p class="readout">{{ billingEvent }} · cancelled: {{ planCancelled }}</p>
    </div>
  </Demo>

  <Demo name="api-keys" title="Block: API keys" description="Create a key with a name, access level and expiry. Its secret is shown once, with a copy button; the list shows when each key was last used, and revoking asks first." wide>
    <div class="stack" style="width: 100%; max-width: 56rem">
      <ApiKeys v-model:keys="apiKeys" v-model:created="newKey" title-as="h3" @create="createKey" @revoke="(key) => (keyEvent = `revoked ${key.id}`)" />
      <p class="readout">{{ keyEvent }}</p>
    </div>
  </Demo>

  <Demo name="two-factor" title="Block: Two-step sign-in" description="The code is checked as soon as the last box is filled. A new code can be sent after a short wait, and a recovery code works instead. Here 123456 and abcd-efgh are right.">
    <div class="stack">
      <TwoFactor method="sms" destination="•••• 0142" :error="twoFactorError" :loading="twoFactorLoading" back-href="#sign-in" @verify="verifyCode" @resend="twoFactorEvent = 'resent'" />
      <p class="readout">{{ twoFactorEvent }}</p>
    </div>
  </Demo>

  <Demo name="calendar-app" title="Block: Calendar app" description="A week by the hour or a whole month, beside a small month to jump with and calendars to show or hide. Pressing an event opens its details." wide>
    <div class="stack" style="width: 100%; max-width: none">
      <CalendarApp
        @create="(day) => (calendarAppEvent = `new event on ${day}`)"
        @edit="(event) => (calendarAppEvent = `edit ${event.id}`)"
        @delete="(event) => (calendarAppEvent = `delete ${event.id}`)"
      />
      <p class="readout">{{ calendarAppEvent }}</p>
    </div>
  </Demo>

  <Demo name="status-page" title="Block: Status page" description="How every service is doing now, ninety days of uptime each (the days with issues are listed too), and past incidents with their updates." wide>
    <div class="stack" style="width: 100%; max-width: 48rem">
      <StatusPage :services="statusServices" title-as="h3" @subscribe="statusEvent = 'subscribe'" />
      <p class="readout">{{ statusEvent }}</p>
    </div>
  </Demo>

  <Demo name="logo-cloud" title="Block: Logo cloud" description="Customer or partner logos under a short line, as images or as names set in type, greyed to match until hovered." wide>
    <div class="stack" style="width: 100%; max-width: 52rem">
      <LogoCloud :logos="[{ name: 'Contoso', href: '#' }, { name: 'Fabrikam' }, { name: 'Tailspin' }, { name: 'Litware' }, { name: 'Adatum' }, { name: 'Wingtip' }]" />
    </div>
  </Demo>

  <Demo name="stats-band" title="Block: Stats band" description="A few big numbers with what each counts. They count up once scrolled into view; with reduced motion they are simply there." wide>
    <div class="stack" style="width: 100%; max-width: 56rem">
      <StatsBand title-as="h3" />
    </div>
  </Demo>

  <Demo name="call-to-action" title="Block: Call to action" description="A band with a heading, a sentence and one or two buttons, filled with the brand colour or a quiet grey." wide>
    <div class="stack" style="width: 100%; max-width: 52rem">
      <CallToAction title-as="h3" />
      <CallToAction title-as="h3" variant="muted" align="start" title="Questions before you start?" description="Our engineers answer, usually within the hour." :primary-action="{ label: 'Book a call', href: '#' }" :secondary-action="null" />
    </div>
  </Demo>

  <Demo name="team-grid" title="Block: Team grid" description="The people behind the company, each with a picture or initials, their role, a line about them and links." wide>
    <div class="stack" style="width: 100%; max-width: 56rem">
      <TeamGrid title-as="h3" />
    </div>
  </Demo>

  <Demo name="maintenance" title="Block: Maintenance" description="The page for planned downtime: what is happening, when it should be over with a countdown, and where to follow progress. For an unplanned error, use the not-found block with a code of 500 and a retry button.">
    <div class="stack">
      <Maintenance title-as="h3" :until="maintenanceUntil" status-href="#status-page" @retry="maintenanceEvent = 'retry'" />
      <p class="readout">{{ maintenanceEvent }}</p>
    </div>
  </Demo>
</template>
