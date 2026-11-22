<script setup lang="ts">
import { computed, nextTick, reactive, ref, useId } from 'vue'
import { Button } from '../../ui/button'
import { Card, CardContent, CardFooter } from '../../ui/card'
import { Checkbox } from '../../ui/checkbox'
import { Field, required, useValidation } from '../../ui/field'
import { Input } from '../../ui/input'
import { Label } from '../../ui/label'
import { OptionCard } from '../../ui/option-card'
import { RadioGroup } from '../../ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../../ui/select'
import { Stepper } from '../../ui/stepper'
import { Switch } from '../../ui/switch'
import { sampleGoals, sampleRoles, sampleTeamSizes, type OnboardingChoice, type OnboardingValues } from './sample-data'

const props = withDefaults(
  defineProps<{
    /** The product's name, for the welcome and the last step. */
    product?: string
    roles?: string[]
    teamSizes?: OnboardingChoice[]
    goals?: OnboardingChoice[]
    /** Values to start from, e.g. a name already known from sign-up. */
    initial?: Partial<OnboardingValues>
    /** Set while the answers are being saved after the last step. */
    loading?: boolean
    /** Heading level of each step's title. */
    titleAs?: string
  }>(),
  {
    product: 'Northwind',
    roles: () => sampleRoles,
    teamSizes: () => sampleTeamSizes,
    goals: () => sampleGoals,
    titleAs: 'h2',
  },
)

const emit = defineEmits<{
  /** Every step passed its checks and "Finish" was pressed. Save the answers, then send the reader on. */
  complete: [values: OnboardingValues]
  /** "Skip for now" was pressed. */
  skip: []
}>()

/** The step being shown, from 1. The last step is the summary. */
const step = defineModel<number>('step', { default: 1 })

const id = useId()
const values = reactive<OnboardingValues>({ name: '', role: '', team: '', size: '', goals: [], tips: true, ...props.initial })
const form = useValidation(values, {
  name: [required('Enter your name.')],
  role: [required('Choose the one closest to what you do.')],
  team: [required('Give your team a name. You can change it later.')],
  size: [required('Choose how many people will use it.')],
  goals: [(chosen) => chosen.length === 0 && 'Choose at least one, so we know where to start you.'],
})

const steps = ['About you', 'Your team', 'Where to start', 'All set'] as const
const fieldsOf: Array<Array<keyof OnboardingValues & string>> = [['name', 'role'], ['team', 'size'], ['goals'], []]
const total = steps.length
const root = ref<HTMLElement | null>(null)

const nameOf = (list: OnboardingChoice[], value: string) => list.find((item) => item.value === value)?.label ?? value
const summary = computed(() => [
  { term: 'Name', detail: values.name },
  { term: 'Role', detail: values.role },
  { term: 'Team', detail: `${values.team}, ${nameOf(props.teamSizes, values.size).toLowerCase()}` },
  { term: 'Starting with', detail: values.goals.map((goal) => nameOf(props.goals, goal)).join(', ') },
  { term: 'Tips by email', detail: values.tips ? 'Yes' : 'No' },
])

function toggleGoal(goal: string, on: boolean | undefined) {
  values.goals = on ? [...values.goals, goal] : values.goals.filter((item) => item !== goal)
}

async function go(to: number) {
  step.value = to
  // The step's heading takes focus, so a screen reader starts reading from the top of the new step.
  await nextTick()
  root.value?.querySelector<HTMLElement>('.er-onboarding-title')?.focus()
}

function next() {
  const fields = fieldsOf[step.value - 1] ?? []
  if (!form.validate(fields)) {
    // Focus goes to the first field with a problem.
    void nextTick(() => root.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    return
  }
  if (step.value < total) void go(step.value + 1)
}

function finish() {
  emit('complete', { ...values, goals: [...values.goals] })
}
</script>

<template>
  <div ref="root" class="er-onboarding">
    <Card>
      <div class="er-onboarding-top">
        <!-- Pressing a finished step goes back to it; steps ahead are reached with Continue, so each is checked. -->
        <Stepper :model-value="step" :steps="[...steps]" label="Setup progress" @update:model-value="(to) => to < step && go(to)" />
      </div>

      <form novalidate @submit.prevent="step < total ? next() : finish()">
        <CardContent class="er-onboarding-body">
          <component :is="titleAs" class="er-onboarding-title" tabindex="-1">
            {{ step === 1 ? `Welcome to ${product}` : step === 2 ? 'Tell us about your team' : step === 3 ? 'What would you like to do first?' : 'You are all set' }}
          </component>

          <template v-if="step === 1">
            <p class="er-onboarding-lead">A few questions so we can set things up for you. It takes about a minute.</p>
            <Field v-slot="{ control }" label="Your name" required :error="form.errors.name">
              <Input v-bind="control" v-model="values.name" name="name" autocomplete="name" />
            </Field>
            <Field v-slot="{ control }" label="What do you do?" required :error="form.errors.role">
              <Select v-model="values.role" name="role">
                <SelectTrigger v-bind="control" placeholder="Choose a role" />
                <SelectContent>
                  <SelectItem v-for="role in roles" :key="role" :value="role">{{ role }}</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </template>

          <template v-else-if="step === 2">
            <Field v-slot="{ control }" label="Team name" required :error="form.errors.team">
              <Input v-bind="control" v-model="values.team" name="team" autocomplete="organization" />
            </Field>
            <fieldset class="er-onboarding-group">
              <legend :id="`${id}-size`">How many people will use it? <span aria-hidden="true">*</span></legend>
              <Field v-slot="{ control }" :error="form.errors.size">
                <RadioGroup v-bind="control" v-model="values.size" name="size" class="er-onboarding-sizes" :aria-labelledby="`${id}-size`">
                  <OptionCard v-for="size in teamSizes" :key="size.value" :value="size.value" :title="size.label" :description="size.description" />
                </RadioGroup>
              </Field>
            </fieldset>
          </template>

          <template v-else-if="step === 3">
            <fieldset class="er-onboarding-group">
              <legend>Choose as many as you like. <span aria-hidden="true">*</span></legend>
              <Field v-slot="{ control }" :error="form.errors.goals">
                <div class="er-onboarding-goals">
                  <Label v-for="(goal, index) in goals" :key="goal.value" class="er-onboarding-goal">
                    <Checkbox
                      :model-value="values.goals.includes(goal.value)"
                      :name="`goal-${goal.value}`"
                      :aria-invalid="index === 0 ? control['aria-invalid'] : undefined"
                      :aria-describedby="control['aria-describedby']"
                      @update:model-value="toggleGoal(goal.value, $event)"
                    />
                    <span>
                      <strong>{{ goal.label }}</strong>
                      <span v-if="goal.description">{{ goal.description }}</span>
                    </span>
                  </Label>
                </div>
              </Field>
            </fieldset>
            <Label class="er-onboarding-tips">
              <Switch v-model="values.tips" name="tips" />
              Send me a short tip by email now and then
            </Label>
          </template>

          <template v-else>
            <p class="er-onboarding-lead">Check your answers. You can change any of them later in settings.</p>
            <dl class="er-onboarding-summary">
              <div v-for="row in summary" :key="row.term">
                <dt>{{ row.term }}</dt>
                <dd>{{ row.detail }}</dd>
              </div>
            </dl>
          </template>
        </CardContent>

        <CardFooter class="er-onboarding-footer">
          <Button v-if="step > 1" type="button" variant="ghost" @click="go(step - 1)">Back</Button>
          <Button v-else type="button" variant="ghost" @click="emit('skip')">Skip for now</Button>
          <Button type="submit" :loading="loading">{{ step < total ? 'Continue' : `Go to ${product}` }}</Button>
        </CardFooter>
      </form>
    </Card>
  </div>
</template>

<style>
@layer components {
  .er-onboarding {
    width: 100%;
    max-width: 34rem;
  }

  .er-onboarding-top {
    display: grid;
    gap: var(--er-space-2);
    padding: var(--er-space-5) var(--er-space-6) 0;
  }

  .er-onboarding-body {
    display: grid;
    gap: var(--er-space-5);
    padding-top: var(--er-space-5);
  }

  .er-onboarding-title {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1.375rem;
    font-weight: var(--er-weight-semibold);
    line-height: 1.25;
  }

  .er-onboarding-title:focus {
    outline: none;
  }

  .er-onboarding-title:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 4px;
  }

  .er-onboarding-lead {
    margin: calc(-1 * var(--er-space-2)) 0 0;
    color: var(--er-muted-foreground);
    line-height: 1.6;
  }

  .er-onboarding-group {
    display: grid;
    gap: var(--er-space-3);
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .er-onboarding-group legend {
    margin-bottom: var(--er-space-3);
    padding: 0;
    color: var(--er-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
  }

  .er-onboarding-sizes {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 12rem), 1fr));
    gap: var(--er-space-2);
  }

  .er-onboarding-goals {
    display: grid;
    gap: var(--er-space-2);
  }

  .er-onboarding-goal {
    display: flex;
    align-items: flex-start;
    gap: var(--er-space-3);
    padding: var(--er-space-3) calc(var(--er-space-unit) * 3.5);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    cursor: pointer;
  }

  .er-onboarding-goal:has(:checked) {
    border-color: var(--er-primary);
  }

  .er-onboarding-goal .er-checkbox {
    margin-top: 0.125rem;
  }

  .er-onboarding-goal > span {
    display: grid;
    gap: 0.125rem;
  }

  .er-onboarding-goal strong {
    font-weight: var(--er-weight-medium);
  }

  .er-onboarding-goal > span > span {
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
    font-weight: normal;
  }

  .er-onboarding-tips {
    display: flex;
    align-items: center;
    gap: var(--er-space-3);
  }

  .er-onboarding-summary {
    display: grid;
    gap: var(--er-space-3);
    margin: 0;
  }

  .er-onboarding-summary div {
    display: grid;
    grid-template-columns: 9rem 1fr;
    gap: var(--er-space-4);
  }

  .er-onboarding-summary dt {
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-onboarding-summary dd {
    margin: 0;
    color: var(--er-foreground);
  }

  .er-onboarding-footer {
    justify-content: space-between;
  }
}
</style>
