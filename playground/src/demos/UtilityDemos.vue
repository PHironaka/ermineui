<script setup lang="ts">
import { computed, ref } from 'vue'
import { ActivityCalendar, type ActivityDay } from '../../../registry/ui/activity-calendar'
import { Button } from '../../../registry/ui/button'
import { CookieConsent, useConsent } from '../../../registry/ui/cookie-consent'
import { RelativeTime } from '../../../registry/ui/relative-time'
import { ShowMore } from '../../../registry/ui/show-more'
import Demo from '../Demo.vue'

// Relative time: moments around when the page was opened.
const opened = Date.now()
const minute = 60_000
const moments = [
  { what: 'Build started', at: opened - 20_000 },
  { what: 'Comment', at: opened - 3 * minute },
  { what: 'Deployed', at: opened - 26 * 60 * minute },
  { what: 'Invoice due', at: opened + 5 * 24 * 60 * minute + minute },
  { what: 'Account opened', at: opened - 400 * 24 * 60 * minute },
]

// Show more
const showMoreOpen = ref(false)

// Cookie consent: shown in place, under its own key, so it does not cover the playground.
const consent = useConsent({ storageKey: 'ermine-playground-consent' })
const consentSummary = computed(() => {
  const record = consent.record.value
  if (!record) return 'not asked yet'
  return Object.entries(record.choices)
    .map(([id, on]) => `${id} ${on ? 'on' : 'off'}`)
    .join(' · ')
})

// Activity calendar: a made-up year of commits, the same on every visit, ending on a fixed day.
const activity: Record<string, number> = {}
let seed = 7
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
for (let day = 0; day < 371; day++) {
  const date = new Date(Date.UTC(2026, 10, 14) - day * 86_400_000)
  const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6
  const roll = random()
  if (roll > (weekend ? 0.8 : 0.3)) activity[date.toISOString().slice(0, 10)] = Math.ceil(random() * (weekend ? 3 : 12))
}
const pickedDay = ref('none')
function pickDay(day: ActivityDay) {
  pickedDay.value = `${day.date}: ${day.count}`
}
</script>

<template>
  <Demo name="relative-time" title="Relative time" description="&quot;3 minutes ago&quot; or &quot;in 5 days&quot;, kept up to date on its own, with the full date on hover and in the markup. Long ago, it can show the date itself.">
    <ul class="relative-list">
      <li v-for="moment in moments" :key="moment.what">
        <span>{{ moment.what }}</span>
        <RelativeTime :datetime="moment.at" :absolute-after="moment.what === 'Account opened' ? 365 : undefined" :date-style="{ dateStyle: 'medium' }" />
      </li>
      <li><span>Short style</span><RelativeTime :datetime="moments[1]!.at" format="short" /></li>
    </ul>
  </Demo>
  <Demo name="show-more" title="Show more" description="Long text cut to a few lines, or anything cut to a height and faded, with a button for the rest. When everything already fits, there is no button.">
    <div class="stack">
      <ShowMore v-model:open="showMoreOpen" :lines="2">
        Each bowl is thrown on the wheel from a single piece of stoneware clay, trimmed when leather-hard, and left to dry slowly for a week before
        its first firing. The glaze is mixed in the studio from ash, feldspar and a little iron, so the colour shifts from honey to deep amber
        wherever it pools. No two come out of the kiln quite alike, which is the point.
      </ShowMore>
      <p class="readout">open: {{ showMoreOpen }}</p>
      <ShowMore max-height="5rem" more-label="Show all ingredients" less-label="Show fewer">
        <ul class="ingredients">
          <li v-for="item in ['Stoneware clay', 'Wood ash', 'Potash feldspar', 'Silica', 'Kaolin', 'Red iron oxide', 'Whiting']" :key="item">{{ item }}</li>
        </ul>
      </ShowMore>
      <ShowMore :lines="3"><span class="short-text">Short enough to fit.</span></ShowMore>
    </div>
  </Demo>
  <Demo name="cookie-consent" title="Cookie consent" description="Asks once, with refusing as easy as agreeing, and a choice per kind of cookie. Usually a strip along the bottom of the window; shown in place here.">
    <div class="stack">
      <CookieConsent storage-key="ermine-playground-consent" position="inline" />
      <div class="row">
        <Button variant="outline" size="sm" @click="consent.openPreferences()">Cookie settings</Button>
        <Button variant="ghost" size="sm" @click="consent.reset()">Ask again</Button>
      </div>
      <p class="readout">{{ consentSummary }}</p>
    </div>
  </Demo>
  <Demo name="activity-calendar" title="Activity calendar" description="A year of days, each shaded by how much happened. The arrow keys move a day or a week at a time and read each one out; Enter picks it." wide>
    <ActivityCalendar :values="activity" label="Commits in the year to 14 November 2026" end="2026-11-14" :format="(n) => `${n} ${n === 1 ? 'commit' : 'commits'}`" @select="pickDay">
      <template #summary="{ total }">{{ total }} commits in the last year</template>
    </ActivityCalendar>
    <p class="readout">picked: {{ pickedDay }}</p>
  </Demo>
</template>

<style>
.relative-list {
  display: grid;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  font-size: 0.875rem;
  list-style: none;
}

.relative-list li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.relative-list time {
  color: var(--er-muted-foreground);
}

.ingredients {
  margin: 0;
  padding-left: 1.25rem;
  font-size: 0.875rem;
}
</style>
