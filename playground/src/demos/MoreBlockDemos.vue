<script setup lang="ts">
import { ref } from 'vue'
import { AuditLog } from '../../../registry/blocks/audit-log'
import { BlogIndex } from '../../../registry/blocks/blog-index'
import { Careers, type CareersApplication, type CareersJob } from '../../../registry/blocks/careers'
import { FileManager, sampleFiles, type FileItem } from '../../../registry/blocks/file-manager'
import { Gallery } from '../../../registry/blocks/gallery'
import { Invoice, sampleInvoice } from '../../../registry/blocks/invoice'
import { MagicLink } from '../../../registry/blocks/magic-link'
import { VerifyEmail } from '../../../registry/blocks/verify-email'
import { SegmentedControl, SegmentedControlItem } from '../../../registry/ui/segmented-control'
import Demo from '../Demo.vue'

// Verify email: a pretend check, where 246810 is right.
const verified = ref(false)
const verifyError = ref('')
const verifyLoading = ref(false)
const verifyEvent = ref('waiting')
function checkEmailCode(code: string) {
  verifyError.value = ''
  verifyLoading.value = true
  setTimeout(() => {
    verifyLoading.value = false
    if (code === '246810') {
      verified.value = true
      verifyEvent.value = 'verified by code'
    } else verifyError.value = 'That code is not right, or has expired. Check the newest email.'
  }, 300)
}

// Magic link: anything at blocked.example is turned away, as a server might after too many tries.
const linkSent = ref(false)
const linkLoading = ref(false)
const linkError = ref('')
const linkEvent = ref('waiting')
function sendLink({ email }: { email: string }) {
  linkError.value = ''
  linkLoading.value = true
  setTimeout(() => {
    linkLoading.value = false
    if (email.endsWith('@blocked.example')) linkError.value = 'Too many sign-in links were asked for. Try again in a few minutes.'
    else {
      linkSent.value = true
      linkEvent.value = `link sent to ${email}`
    }
  }, 300)
}

// Invoice
const invoiceStatus = ref<'due' | 'paid' | 'overdue'>('due')
const invoiceEvent = ref('nothing yet')

// Careers: applications go nowhere; an address at taken.example has applied already.
const careerJob = ref<string>()
const careerSubmitted = ref(false)
const careerLoading = ref(false)
const careerError = ref('')
const careerEvent = ref('nothing yet')
function apply(job: CareersJob, application: CareersApplication) {
  careerError.value = ''
  careerLoading.value = true
  setTimeout(() => {
    careerLoading.value = false
    if (application.email.endsWith('@taken.example')) careerError.value = 'You have already applied for this role with that address.'
    else {
      careerSubmitted.value = true
      careerEvent.value = `${job.id}: ${application.name} <${application.email}> with ${application.resume.name}`
    }
  }, 300)
}

// File manager
const files = ref<FileItem[]>(sampleFiles.map((file) => ({ ...file })))
const fileFolder = ref<string | null>(null)
const fileEvent = ref('nothing yet')

// Audit log
const auditEvent = ref('nothing exported')
</script>

<template>
  <Demo name="verify-email" title="Block: Verify email" description="The step after signing up: where the link went, a button to open that inbox (Gmail here), the code from the email instead (246810 is right), and sending again after a wait.">
    <div class="stack">
      <VerifyEmail
        v-model:verified="verified"
        email="ada.brennan@gmail.com"
        :error="verifyError"
        :loading="verifyLoading"
        :resend-after="30"
        continue-href="#verify-email"
        @verify="checkEmailCode"
        @resend="verifyEvent = 'resent'"
        @change-email="verifyEvent = 'change email'"
      />
      <p class="readout">{{ verifyEvent }}</p>
    </div>
  </Demo>

  <Demo name="magic-link" title="Block: Magic link" description="Sign in with an email and nothing else. After sending, it offers to open the inbox, takes a code for readers on another device, and sends a new link after a wait. An address at blocked.example shows a server error.">
    <div class="stack">
      <MagicLink v-model:sent="linkSent" :loading="linkLoading" :error="linkError" password-href="#sign-in" sign-up-href="#sign-up" @submit="sendLink" @verify="(code) => (linkEvent = `code ${code}`)" />
      <p class="readout">{{ linkEvent }}</p>
    </div>
  </Demo>

  <Demo name="invoice" title="Block: Invoice" description="A printable invoice: from, to, dates, items, discount, tax, what is paid and what is due, and how to pay. Print it: the buttons and frame stay off the paper." wide>
    <div class="stack" style="max-width: 56rem">
      <SegmentedControl v-model="invoiceStatus" label="Status" size="sm" style="justify-self: start">
        <SegmentedControlItem value="due">Due</SegmentedControlItem>
        <SegmentedControlItem value="overdue">Overdue</SegmentedControlItem>
        <SegmentedControlItem value="paid">Paid</SegmentedControlItem>
      </SegmentedControl>
      <Invoice
        :invoice="{ ...sampleInvoice, status: invoiceStatus, paid: invoiceStatus === 'paid' ? 9546.55 : sampleInvoice.paid }"
        title-as="h3"
        @download="invoiceEvent = 'download'"
        @pay="invoiceEvent = 'pay'"
      />
      <p class="readout">{{ invoiceEvent }}</p>
    </div>
  </Demo>

  <Demo name="blog-index" title="Block: Blog index" description="A blog’s list page: categories to switch between, the newest featured post large at the top, then a grid of posts and pages." wide>
    <div class="stack" style="max-width: none">
      <BlogIndex title-as="h3" :page-size="4" />
    </div>
  </Demo>

  <Demo name="careers" title="Block: Careers" description="Open roles by team with a search and filters; each opens to its description and an application form with a CV upload. An email at taken.example has applied already." wide>
    <div class="stack" style="max-width: none">
      <Careers v-model:job="careerJob" v-model:submitted="careerSubmitted" :loading="careerLoading" :error="careerError" title-as="h3" @apply="apply" />
      <p class="readout">{{ careerEvent }}</p>
    </div>
  </Demo>

  <Demo name="file-manager" title="Block: File manager" description="Folders beside what is in the open one. Make folders, upload, rename, move (or drag a row onto a folder) and delete. Changes stay in this page." wide>
    <div class="stack" style="max-width: none">
      <FileManager
        v-model:items="files"
        v-model:folder="fileFolder"
        @open="(file) => (fileEvent = `open ${file.name}`)"
        @create="(folder) => (fileEvent = `made ${folder.name}`)"
        @upload="(_files, added) => (fileEvent = `uploaded ${added.map((item) => item.name).join(', ')}`)"
        @rename="(item, name) => (fileEvent = `renamed ${item.name} to ${name}`)"
        @move="(ids, to) => (fileEvent = `moved ${ids.join(', ')} to ${to ?? 'top'}`)"
        @delete="(ids) => (fileEvent = `deleted ${ids.length}`)"
        @download="(ids) => (fileEvent = `download ${ids.join(', ')}`)"
      />
      <p class="readout">{{ fileEvent }} · folder: {{ fileFolder ?? 'top' }}</p>
    </div>
  </Demo>

  <Demo name="audit-log" title="Block: Audit log" description="A month of a team’s activity, newest first and by day. Search, filter by area, person, level or dates, open an event for its details and changes, and export what is shown as CSV." wide>
    <div class="stack" style="max-width: none">
      <AuditLog title-as="h3" height="26rem" @export="(events) => (auditEvent = `exported ${events.length}`)" />
      <p class="readout">{{ auditEvent }}</p>
    </div>
  </Demo>

  <Demo name="gallery" title="Block: Gallery" description="Websites as browser-sized thumbnails, two, three or four to a row, with a tag filter. Each opens larger, with the arrow keys moving to the next." wide>
    <div class="stack" style="max-width: none">
      <Gallery title-as="h3" />
    </div>
  </Demo>
</template>
