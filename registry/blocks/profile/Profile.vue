<script setup lang="ts">
import { computed } from 'vue'
import { ActivityCalendar } from '../../ui/activity-calendar'
import { Avatar } from '../../ui/avatar'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import { Icon } from '../../ui/icon'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs'
import { sampleActivity, samplePerson, sampleProjects, type ProfilePerson, type ProfileProject } from './sample-data'

const props = withDefaults(
  defineProps<{
    person?: ProfilePerson
    projects?: ProfileProject[]
    /** Counts for each day, keyed "YYYY-MM-DD", for the activity calendar. An empty object leaves it out. */
    activity?: Record<string, number>
    /** The last day of the activity calendar, "YYYY-MM-DD". Pass it when rendering on a server. */
    activityEnd?: string
    /** The reader's own profile: an "Edit profile" button replaces Follow and Message. */
    own?: boolean
    locale?: string
    /** Heading level of the person's name; the tabs' headings are one level below. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5'
  }>(),
  {
    person: () => samplePerson,
    projects: () => sampleProjects,
    activity: undefined,
    locale: 'en-US',
    titleAs: 'h1',
  },
)

const emit = defineEmits<{
  /** Follow was pressed, or pressed again to stop. */
  follow: [following: boolean]
  message: []
  edit: []
}>()

/** Whether the reader follows this person. Their follower count moves with it. */
const following = defineModel<boolean>('following', { default: false })

const days = computed(() => {
  if (props.activity) return props.activity
  const end = props.activityEnd ? new Date(`${props.activityEnd}T12:00`) : new Date()
  return sampleActivity(end)
})
const total = computed(() => Object.values(days.value).reduce((sum, count) => sum + count, 0))
const level = computed(() => `h${Math.min(Number(props.titleAs.slice(1)) + 1, 6)}`)
const number = computed(() => new Intl.NumberFormat(props.locale, { notation: 'compact', maximumFractionDigits: 1 }))
const initials = computed(() =>
  props.person.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase(),
)
// Following adds the reader to the count shown; the number given is taken as not including them.
const stats = computed(() =>
  (props.person.stats ?? []).map((stat) => ({ ...stat, value: stat.label === 'Followers' && following.value ? stat.value + 1 : stat.value })),
)

function toggleFollow() {
  following.value = !following.value
  emit('follow', following.value)
}
</script>

<template>
  <article class="er-profile" :aria-label="person.name">
    <header class="er-profile-head">
      <div class="er-profile-cover" aria-hidden="true" />
      <div class="er-profile-identity">
        <Avatar class="er-profile-avatar" :src="person.avatar" size="lg">{{ initials }}</Avatar>
        <div class="er-profile-actions">
          <Button v-if="own" variant="outline" @click="emit('edit')">Edit profile</Button>
          <template v-else>
            <Button :variant="following ? 'outline' : 'default'" :aria-pressed="following" @click="toggleFollow">
              {{ following ? 'Following' : 'Follow' }}
            </Button>
            <Button variant="outline" @click="emit('message')">Message</Button>
          </template>
        </div>
      </div>

      <div class="er-profile-text">
        <component :is="titleAs" class="er-profile-name">{{ person.name }}</component>
        <p class="er-profile-handle">@{{ person.handle }}</p>
        <p v-if="person.bio" class="er-profile-bio">{{ person.bio }}</p>
        <ul class="er-profile-facts">
          <li v-if="person.location"><Icon name="globe" /> {{ person.location }}</li>
          <li v-if="person.website"><Icon name="link" /> <a :href="person.website.href">{{ person.website.label }}</a></li>
          <li v-if="person.joined"><Icon name="calendar" /> Joined {{ person.joined }}</li>
        </ul>
        <dl v-if="stats.length" class="er-profile-stats">
          <div v-for="stat in stats" :key="stat.label">
            <dt>{{ stat.label }}</dt>
            <dd>{{ number.format(stat.value) }}</dd>
          </div>
        </dl>
      </div>
    </header>

    <Tabs default-value="overview" class="er-profile-tabs">
      <TabsList :aria-label="`${person.name}’s profile`">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="projects">Projects</TabsTrigger>
      </TabsList>

      <TabsContent value="overview" class="er-profile-panel">
        <section v-if="Object.keys(days).length" class="er-profile-section">
          <component :is="level" class="er-profile-section-title">{{ number.format(total) }} contributions in the last year</component>
          <ActivityCalendar :values="days" :end="activityEnd" :locale="locale" label="Contributions in the last year" />
        </section>
        <section v-if="projects.length" class="er-profile-section">
          <component :is="level" class="er-profile-section-title">Pinned</component>
          <ul class="er-profile-projects">
            <li v-for="project in projects.slice(0, 4)" :key="project.name">
              <a :href="project.href" class="er-profile-project">
                <span class="er-profile-project-top">
                  <strong>{{ project.name }}</strong>
                  <Badge v-if="project.tag" variant="outline">{{ project.tag }}</Badge>
                </span>
                <span>{{ project.description }}</span>
              </a>
            </li>
          </ul>
        </section>
      </TabsContent>

      <TabsContent value="projects" class="er-profile-panel">
        <component :is="level" class="er-profile-section-title">All projects</component>
        <ul class="er-profile-list">
          <li v-for="project in projects" :key="project.name">
            <a :href="project.href">{{ project.name }}</a>
            <span>{{ project.description }}</span>
          </li>
        </ul>
      </TabsContent>
    </Tabs>
  </article>
</template>

<style>
@layer components {
  .er-profile {
    display: grid;
    gap: 1.5rem;
    min-width: 0;
  }

  .er-profile-cover {
    height: 8rem;
    border-radius: var(--er-radius-lg);
    background:
      radial-gradient(circle at 20% 30%, color-mix(in oklab, var(--er-primary) 30%, transparent), transparent 60%),
      linear-gradient(120deg, var(--er-muted), var(--er-accent));
  }

  .er-profile-identity {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
    margin-top: -2.5rem;
    padding: 0 1rem;
  }

  /* Outranks .er-avatar[data-size], whichever stylesheet loads last. */
  .er-profile-identity .er-profile-avatar[data-size] {
    width: 5.5rem;
    height: 5.5rem;
    box-shadow: 0 0 0 4px var(--er-background);
    font-size: 1.5rem;
  }

  .er-profile-actions {
    display: flex;
    gap: 0.5rem;
  }

  .er-profile-text {
    display: grid;
    gap: 0.5rem;
    padding: 0.75rem 1rem 0;
  }

  .er-profile-name {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: 1.625rem;
    font-weight: var(--er-weight-semibold);
    line-height: 1.2;
  }

  .er-profile-handle {
    margin: -0.375rem 0 0;
    color: var(--er-muted-foreground);
  }

  .er-profile-bio {
    max-width: 40rem;
    margin: 0;
    color: var(--er-foreground);
    line-height: 1.6;
  }

  .er-profile-facts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.25rem;
    margin: 0;
    padding: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    list-style: none;
  }

  .er-profile-facts li {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
  }

  .er-profile a {
    border-radius: var(--er-radius-sm);
    color: var(--er-foreground);
    text-underline-offset: 0.2em;
  }

  .er-profile a:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-profile-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5rem;
    margin: 0.25rem 0 0;
  }

  .er-profile-stats div {
    display: flex;
    flex-direction: column-reverse;
  }

  .er-profile-stats dt {
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-profile-stats dd {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1.125rem;
    font-weight: var(--er-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .er-profile-panel {
    display: grid;
    gap: 2rem;
    padding-top: 1.25rem;
  }

  .er-profile-section {
    display: grid;
    gap: 0.875rem;
    min-width: 0;
  }

  .er-profile-section-title {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-profile-projects {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-profile .er-profile-project {
    display: grid;
    gap: 0.375rem;
    height: 100%;
    padding: 1rem;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    line-height: 1.5;
    text-decoration: none;
  }

  .er-profile .er-profile-project:hover {
    border-color: var(--er-foreground);
  }

  .er-profile-project-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .er-profile-project strong {
    color: var(--er-foreground);
    font-weight: var(--er-weight-semibold);
  }

  .er-profile-list {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-profile-list li {
    display: grid;
    gap: 0.25rem;
    padding: 0.875rem 0;
    border-bottom: 1px solid var(--er-border);
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-profile-list a {
    font-weight: var(--er-weight-semibold);
  }
}
</style>
