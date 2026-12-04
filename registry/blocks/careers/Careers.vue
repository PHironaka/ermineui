<script setup lang="ts">
import { computed, nextTick, reactive, ref, useId, watch } from 'vue'
import { Alert, AlertDescription } from '../../ui/alert'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import { Checkbox } from '../../ui/checkbox'
import { Field, email, pattern, required, useValidation } from '../../ui/field'
import { FileUpload } from '../../ui/file-upload'
import { Input } from '../../ui/input'
import { SearchInput } from '../../ui/input-group'
import { Label } from '../../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../../ui/select'
import { Textarea } from '../../ui/textarea'
import { sampleJobs, type CareersApplication, type CareersJob } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    jobs?: CareersJob[]
    /** Set while an application is being sent. */
    loading?: boolean
    /** What went wrong sending an application. */
    error?: string
    /** Where the privacy notice is, linked from the consent box. */
    privacyHref?: string
    /** Heading level of the page title; departments and the role's title are one level below. */
    titleAs?: 'h1' | 'h2' | 'h3'
  }>(),
  {
    title: 'Join us',
    description: 'We are a small, mostly remote team building the place developers ship from. Every role below is open now.',
    jobs: () => sampleJobs,
    privacyHref: '#privacy',
    titleAs: 'h1',
  },
)

const emit = defineEmits<{
  /** The form passed its checks. Send it, then set `submitted` (or `error`). */
  apply: [job: CareersJob, application: CareersApplication]
}>()

/** The id of the role on show, or undefined for the list. */
const job = defineModel<string | undefined>('job')
/** Set once the application for the role on show has gone through. Cleared when another role is opened. */
const submitted = defineModel<boolean>('submitted', { default: false })

const id = useId()
const root = ref<HTMLElement | null>(null)
const level = computed(() => `h${Number(props.titleAs.slice(1)) + 1}`)

// Filters
const search = ref('')
const department = ref('all')
const workplace = ref('any')
const departments = computed(() => [...new Set(props.jobs.map((item) => item.department))])
const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  return props.jobs.filter(
    (item) =>
      (department.value === 'all' || item.department === department.value) &&
      (workplace.value === 'any' || item.workplace === workplace.value) &&
      (!query || `${item.title} ${item.location} ${item.summary}`.toLowerCase().includes(query)),
  )
})
const groups = computed(() =>
  departments.value.map((name) => ({ name, jobs: filtered.value.filter((item) => item.department === name) })).filter((group) => group.jobs.length),
)
const count = computed(() => `${filtered.value.length} open ${filtered.value.length === 1 ? 'role' : 'roles'}`)
const workplaceLabel = { onsite: 'On site', hybrid: 'Hybrid', remote: 'Remote' } as const

function clearFilters() {
  search.value = ''
  department.value = 'all'
  workplace.value = 'any'
}

// One role
const current = computed(() => props.jobs.find((item) => item.id === job.value))
const values = reactive({ name: '', email: '', link: '', note: '', resume: [] as File[], consent: false })
const form = useValidation(values, {
  name: [required('Enter your name.')],
  email: [required('Enter your email address.'), email()],
  link: [pattern(/^https?:\/\/\S+\.\S+/, 'Enter a full web address, starting with https://')],
  resume: [required('Add your CV or résumé.')],
  consent: [required('Tick this box so we can keep your application.')],
})

async function open(item: CareersJob) {
  job.value = item.id
}
async function back() {
  const previous = job.value
  job.value = undefined
  await nextTick()
  root.value?.querySelector<HTMLElement>(`[data-job="${previous}"]`)?.focus()
}

// Opening a role (from the list or from outside) starts a fresh form and moves focus to the role's title.
watch(job, async (next, previous) => {
  if (!next || next === previous) return
  submitted.value = false
  Object.assign(values, { name: '', email: '', link: '', note: '', resume: [], consent: false })
  form.reset()
  await nextTick()
  root.value?.querySelector<HTMLElement>('.er-careers-job-title')?.focus()
})

async function submit() {
  if (!current.value) return
  if (!form.validate()) {
    await nextTick()
    root.value?.querySelector<HTMLElement>('.er-careers-form [aria-invalid="true"]')?.focus()
    return
  }
  emit('apply', current.value, { name: values.name.trim(), email: values.email.trim(), link: values.link.trim(), note: values.note, resume: values.resume[0]! })
}
</script>

<template>
  <section ref="root" class="er-careers" :aria-labelledby="`${id}-title`">
    <template v-if="!current">
      <header class="er-careers-head">
        <component :is="titleAs" :id="`${id}-title`" class="er-careers-title">{{ title }}</component>
        <p v-if="description" class="er-careers-description">{{ description }}</p>
      </header>

      <div class="er-careers-filters" role="search" aria-label="Filter roles">
        <SearchInput v-model="search" aria-label="Search roles" placeholder="Search roles" />
        <Select v-model="department">
          <SelectTrigger aria-label="Team" class="er-careers-select" />
          <SelectContent>
            <SelectItem value="all">All teams</SelectItem>
            <SelectItem v-for="name in departments" :key="name" :value="name">{{ name }}</SelectItem>
          </SelectContent>
        </Select>
        <Select v-model="workplace">
          <SelectTrigger aria-label="Workplace" class="er-careers-select" />
          <SelectContent>
            <SelectItem value="any">Any workplace</SelectItem>
            <SelectItem value="remote">Remote</SelectItem>
            <SelectItem value="hybrid">Hybrid</SelectItem>
            <SelectItem value="onsite">On site</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <p class="er-careers-count" role="status">{{ count }}</p>

      <div v-for="group in groups" :key="group.name" class="er-careers-group">
        <component :is="level" :id="`${id}-${group.name.replace(/\W+/g, '-')}`" class="er-careers-department">
          {{ group.name }} <span class="er-careers-muted">{{ group.jobs.length }}</span>
        </component>
        <ul class="er-careers-list" :aria-labelledby="`${id}-${group.name.replace(/\W+/g, '-')}`">
          <li v-for="item in group.jobs" :key="item.id" class="er-careers-row">
            <a :href="`#${item.id}`" class="er-careers-link" :data-job="item.id" @click.prevent="open(item)">{{ item.title }}</a>
            <p class="er-careers-summary">{{ item.summary }}</p>
            <p class="er-careers-meta">
              <span>{{ item.location }}</span>
              <Badge variant="outline">{{ workplaceLabel[item.workplace] }}</Badge>
              <span>{{ item.type }}</span>
            </p>
          </li>
        </ul>
      </div>
      <div v-if="!groups.length" class="er-careers-empty">
        <p>No roles match. Try fewer filters, or send us a note anyway: we read every one.</p>
        <Button variant="outline" @click="clearFilters">Clear filters</Button>
      </div>
    </template>

    <article v-else class="er-careers-job" :aria-labelledby="`${id}-job`">
      <Button variant="ghost" class="er-careers-back" @click="back">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        All roles
      </Button>
      <header class="er-careers-head">
        <p class="er-careers-muted">{{ current.department }}</p>
        <component :is="titleAs" :id="`${id}-job`" class="er-careers-title er-careers-job-title" tabindex="-1">{{ current.title }}</component>
        <p class="er-careers-meta">
          <span>{{ current.location }}</span>
          <Badge variant="outline">{{ workplaceLabel[current.workplace] }}</Badge>
          <span>{{ current.type }}</span>
          <span v-if="current.salary">{{ current.salary }}</span>
        </p>
      </header>

      <div class="er-careers-columns">
        <div class="er-careers-body">
          <p v-for="(paragraph, index) in current.about" :key="index">{{ paragraph }}</p>
          <component :is="level">What you’ll do</component>
          <ul>
            <li v-for="item in current.responsibilities" :key="item">{{ item }}</li>
          </ul>
          <component :is="level">What we’re looking for</component>
          <ul>
            <li v-for="item in current.requirements" :key="item">{{ item }}</li>
          </ul>
          <template v-if="current.niceToHave?.length">
            <component :is="level">Nice to have</component>
            <ul>
              <li v-for="item in current.niceToHave" :key="item">{{ item }}</li>
            </ul>
          </template>
        </div>

        <aside class="er-careers-apply" :aria-labelledby="`${id}-apply`">
          <component :is="level" :id="`${id}-apply`" class="er-careers-apply-title">Apply for this role</component>
          <div class="er-careers-done" role="status">
            <template v-if="submitted">
              <p><strong>Thanks, {{ values.name.split(' ')[0] }}.</strong> Your application for {{ current.title }} is in.</p>
              <p class="er-careers-muted">We reply to everyone, usually within a week, at {{ values.email }}.</p>
            </template>
          </div>
          <form v-if="!submitted" class="er-careers-form" novalidate @submit.prevent="submit">
            <Alert v-if="error" variant="destructive">
              <AlertDescription>{{ error }}</AlertDescription>
            </Alert>
            <Field v-slot="{ control }" label="Full name" required :error="form.errors.name">
              <Input v-bind="control" v-model="values.name" name="name" autocomplete="name" />
            </Field>
            <Field v-slot="{ control }" label="Email" required :error="form.errors.email">
              <Input v-bind="control" v-model="values.email" type="email" name="email" autocomplete="email" />
            </Field>
            <Field v-slot="{ control }" label="Portfolio, LinkedIn or GitHub" hint="Optional. The full address, starting with https." :error="form.errors.link">
              <Input v-bind="control" v-model="values.link" type="url" name="link" autocomplete="url" />
            </Field>
            <Field v-slot="{ control }" label="CV or résumé" hint="PDF or Word, up to 10 MB." required :error="form.errors.resume">
              <FileUpload v-bind="control" v-model="values.resume" name="resume" accept=".pdf,.doc,.docx,application/pdf" :max-size="10 * 1024 * 1024" />
            </Field>
            <Field v-slot="{ control }" label="Anything you’d like us to know" hint="Optional. A few lines is plenty.">
              <Textarea v-bind="control" v-model="values.note" name="note" rows="4" />
            </Field>
            <Field v-slot="{ control }" :error="form.errors.consent">
              <Label class="er-careers-consent">
                <Checkbox v-bind="control" v-model="values.consent" name="consent" />
                <span>Keep my details for this role and similar ones for 12 months. <a :href="privacyHref">How we use them</a></span>
              </Label>
            </Field>
            <Button type="submit" :loading="loading">{{ loading ? 'Sending…' : 'Send application' }}</Button>
          </form>
        </aside>
      </div>
    </article>
  </section>
</template>

<style>
@layer components {
  .er-careers {
    display: grid;
    gap: var(--er-space-8);
    width: 100%;
    max-width: var(--er-container-lg);
  }

  .er-careers-head {
    display: grid;
    gap: var(--er-space-3);
    max-width: 42rem;
  }

  .er-careers-title {
    margin: 0;
    font-family: var(--er-font-display);
    font-size: clamp(2rem, 1.5rem + 2vw, 3rem);
    font-weight: var(--er-weight-display);
    letter-spacing: var(--er-tracking-heading);
    line-height: 1.1;
  }

  .er-careers-job-title:focus {
    outline: none;
  }

  .er-careers-description {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 1.0625rem;
    line-height: 1.6;
  }

  .er-careers-filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-2);
  }

  .er-careers-filters > .er-search-input {
    flex: 1 1 calc(var(--er-space-unit) * 60);
  }

  .er-careers .er-careers-select {
    width: auto;
    min-width: calc(var(--er-space-unit) * 40);
  }

  .er-careers-count {
    margin: calc(var(--er-space-5) * -1) 0 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-careers-group {
    display: grid;
    gap: var(--er-space-3);
  }

  .er-careers-department {
    display: flex;
    align-items: baseline;
    gap: var(--er-space-2);
    margin: 0;
    font-size: 1.125rem;
    font-weight: var(--er-weight-heading);
  }

  .er-careers-muted {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
  }

  .er-careers-list {
    display: grid;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--er-border);
    list-style: none;
  }

  .er-careers-row {
    position: relative;
    display: grid;
    gap: var(--er-space-1);
    padding: var(--er-space-4) var(--er-space-2);
    border-bottom: 1px solid var(--er-border);
  }

  .er-careers-row:hover {
    background: var(--er-accent);
  }

  .er-careers-link {
    color: var(--er-foreground);
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
    text-decoration: none;
  }

  .er-careers-link::after {
    position: absolute;
    inset: 0;
    content: '';
  }

  .er-careers-link:focus-visible {
    outline: none;
  }

  .er-careers-link:focus-visible::after {
    outline: 2px solid var(--er-ring);
    outline-offset: -2px;
  }

  .er-careers-summary {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-careers-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--er-space-1) var(--er-space-3);
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-careers-empty {
    display: grid;
    justify-items: start;
    gap: var(--er-space-3);
    color: var(--er-muted-foreground);
  }

  .er-careers-empty p {
    margin: 0;
  }

  .er-careers-job {
    display: grid;
    gap: var(--er-space-6);
  }

  .er-careers .er-careers-back {
    justify-self: start;
    margin-left: calc(var(--er-space-3) * -1);
  }

  .er-careers-back svg {
    width: 1rem;
    height: 1rem;
  }

  .er-careers-columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(var(--er-space-unit) * 80)), 1fr));
    align-items: start;
    gap: var(--er-space-10);
  }

  .er-careers-body {
    max-width: 40rem;
    line-height: 1.65;
  }

  .er-careers-body p {
    margin: 0 0 var(--er-space-4);
  }

  .er-careers-body :is(h2, h3, h4, h5) {
    margin: var(--er-space-8) 0 var(--er-space-3);
    font-size: 1.125rem;
    font-weight: var(--er-weight-heading);
  }

  .er-careers-body ul {
    margin: 0;
    padding-left: var(--er-space-5);
  }

  .er-careers-body li + li {
    margin-top: var(--er-space-2);
  }

  .er-careers-apply {
    display: grid;
    gap: var(--er-space-4);
    padding: var(--er-space-6);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-card);
  }

  .er-careers-apply-title {
    margin: 0;
    font-size: 1.125rem;
    font-weight: var(--er-weight-heading);
  }

  .er-careers-form {
    display: grid;
    gap: var(--er-space-4);
  }

  .er-careers-done p {
    margin: 0 0 var(--er-space-2);
  }

  .er-careers-done:empty {
    display: none;
  }

  .er-careers .er-careers-consent {
    align-items: flex-start;
    font-weight: var(--er-weight-regular, 400);
    line-height: 1.5;
  }

  .er-careers-consent a {
    color: inherit;
  }
}
</style>
