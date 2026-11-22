<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '../../ui/alert-dialog'
import { Avatar } from '../../ui/avatar'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import { formatDate, today } from '../../ui/calendar'
import { Field, email, required, useValidation } from '../../ui/field'
import { Input } from '../../ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../../ui/select'
import { sampleInvites, sampleMembers, sampleRoles, type TeamInvite, type TeamMember, type TeamRole } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    roles?: TeamRole[]
    /** The person looking at the page: marked "You", and cannot remove themselves here. */
    currentUserId?: string
    /** Role a new invite starts on. */
    defaultRole?: string
    /** Hide the invite form, for people who may only look. */
    readonly?: boolean
    /** Set while an invite is being sent. */
    loading?: boolean
    locale?: string
    titleAs?: string
  }>(),
  {
    title: 'Team members',
    description: 'Invite people to work with you, and choose what each of them can do.',
    roles: () => sampleRoles,
    currentUserId: 'u1',
    defaultRole: 'member',
    locale: 'en-US',
    titleAs: 'h2',
  },
)

const emit = defineEmits<{
  /** An invite passed its checks and was added to the pending list. Send the email. */
  invite: [invite: TeamInvite]
  'change-role': [member: TeamMember, role: string]
  remove: [member: TeamMember]
  resend: [invite: TeamInvite]
  revoke: [invite: TeamInvite]
}>()

const members = defineModel<TeamMember[]>('members', { default: () => sampleMembers })
const invites = defineModel<TeamInvite[]>('invites', { default: () => sampleInvites })

const id = useId()
/** The list headings sit one level below the title. */
const subheading = computed(() => (/^h[1-5]$/.test(props.titleAs) ? `h${Number(props.titleAs[1]) + 1}` : 'h3'))
const roleLabel = (value: string) => props.roles.find((role) => role.value === value)?.label ?? value
const assignable = computed(() => props.roles.filter((role) => role.value !== 'owner'))
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
const fixed = (member: TeamMember) => member.role === 'owner' || member.id === props.currentUserId

// A short message for screen readers (and on screen) after each change.
const status = ref('')

// Invite
const draft = reactive({ email: '', role: props.defaultRole })
const taken = (address: string) => {
  const lower = address.trim().toLowerCase()
  if (members.value.some((member) => member.email.toLowerCase() === lower)) return 'That person is already on the team.'
  if (invites.value.some((invite) => invite.email.toLowerCase() === lower)) return 'An invite to that address is already waiting.'
  return undefined
}
const form = useValidation(draft, {
  email: [required('Enter an email address.'), email(), (value) => taken(String(value))],
})
const roleHint = computed(() => props.roles.find((role) => role.value === draft.role)?.description)

function sendInvite() {
  if (!form.validate()) return
  const invite: TeamInvite = { email: draft.email.trim(), role: draft.role, sent: today() }
  invites.value = [...invites.value, invite]
  emit('invite', invite)
  status.value = `Invite sent to ${invite.email}.`
  draft.email = ''
  form.reset()
}

function changeRole(member: TeamMember, role: string | undefined) {
  if (!role || role === member.role) return
  members.value = members.value.map((other) => (other.id === member.id ? { ...other, role } : other))
  emit('change-role', member, role)
  status.value = `${member.name} is now ${/^[aeiou]/i.test(roleLabel(role)) ? 'an' : 'a'} ${roleLabel(role)}.`
}

// Removing asks first.
// The dialog closes itself before its button's click runs, so who to remove is kept apart from whether it is open.
const removing = ref<TeamMember>()
const confirmOpen = ref(false)
function askToRemove(member: TeamMember) {
  removing.value = member
  confirmOpen.value = true
}
function remove() {
  const member = removing.value
  if (!member) return
  members.value = members.value.filter((other) => other.id !== member.id)
  emit('remove', member)
  status.value = `${member.name} was removed from the team.`
}

function resend(invite: TeamInvite) {
  const fresh = { ...invite, sent: today() }
  invites.value = invites.value.map((other) => (other.email === invite.email ? fresh : other))
  emit('resend', fresh)
  status.value = `Invite sent again to ${invite.email}.`
}

function revoke(invite: TeamInvite) {
  invites.value = invites.value.filter((other) => other.email !== invite.email)
  emit('revoke', invite)
  status.value = `Invite to ${invite.email} was cancelled.`
}
</script>

<template>
  <section class="er-team-members" :aria-labelledby="`${id}-title`">
    <header class="er-team-members-header">
      <component :is="titleAs" :id="`${id}-title`" class="er-team-members-title">{{ title }}</component>
      <p v-if="description" class="er-team-members-description">{{ description }}</p>
    </header>

    <form v-if="!readonly" class="er-team-members-invite" novalidate @submit.prevent="sendInvite">
      <Field v-slot="{ control }" label="Email address" :error="form.errors.email" class="er-team-members-email">
        <Input v-bind="control" v-model="draft.email" type="email" name="email" autocomplete="off" placeholder="name@example.com" />
      </Field>
      <Field v-slot="{ control }" label="Role" :hint="roleHint" class="er-team-members-role">
        <Select v-model="draft.role" name="role">
          <SelectTrigger v-bind="control" />
          <SelectContent>
            <SelectItem v-for="role in assignable" :key="role.value" :value="role.value">{{ role.label }}</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Button type="submit" class="er-team-members-send" :loading="loading">Send invite</Button>
    </form>

    <p class="er-team-members-status" role="status">{{ status }}</p>

    <div class="er-team-members-group">
      <component :is="subheading" :id="`${id}-members`" class="er-team-members-heading">
        Members <span class="er-team-members-count">{{ members.length }}</span>
      </component>
      <ul class="er-team-members-list" :aria-labelledby="`${id}-members`">
        <li v-for="member in members" :key="member.id" class="er-team-members-row">
          <div class="er-team-members-person">
            <Avatar :src="member.avatar">{{ initials(member.name) }}</Avatar>
            <div>
              <p class="er-team-members-name">
                {{ member.name }}
                <Badge v-if="member.id === currentUserId" variant="secondary">You</Badge>
              </p>
              <p class="er-team-members-meta">{{ member.email }}</p>
            </div>
          </div>
          <div class="er-team-members-actions">
            <span v-if="fixed(member) || readonly" class="er-team-members-fixed">{{ roleLabel(member.role) }}</span>
            <Select v-else :model-value="member.role" @update:model-value="changeRole(member, $event)">
              <SelectTrigger class="er-team-members-picker" :aria-label="`Role for ${member.name}`" />
              <SelectContent>
                <SelectItem v-for="role in assignable" :key="role.value" :value="role.value">{{ role.label }}</SelectItem>
              </SelectContent>
            </Select>
            <Button v-if="!fixed(member) && !readonly" variant="ghost" size="sm" :aria-label="`Remove ${member.name}`" @click="askToRemove(member)">Remove</Button>
          </div>
        </li>
      </ul>
    </div>

    <div v-if="invites.length" class="er-team-members-group">
      <component :is="subheading" :id="`${id}-invites`" class="er-team-members-heading">
        Pending invites <span class="er-team-members-count">{{ invites.length }}</span>
      </component>
      <ul class="er-team-members-list" :aria-labelledby="`${id}-invites`">
        <li v-for="invite in invites" :key="invite.email" class="er-team-members-row">
          <div class="er-team-members-person">
            <Avatar>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-10 6L2 7" />
              </svg>
            </Avatar>
            <div>
              <p class="er-team-members-name">{{ invite.email }}</p>
              <p class="er-team-members-meta">{{ roleLabel(invite.role) }} · sent {{ formatDate(invite.sent, locale, { month: 'short', day: 'numeric' }) }}</p>
            </div>
          </div>
          <div v-if="!readonly" class="er-team-members-actions">
            <Button variant="outline" size="sm" :aria-label="`Resend invite to ${invite.email}`" @click="resend(invite)">Resend</Button>
            <Button variant="ghost" size="sm" :aria-label="`Cancel invite to ${invite.email}`" @click="revoke(invite)">Cancel</Button>
          </div>
        </li>
      </ul>
    </div>

    <AlertDialog v-model:open="confirmOpen">
      <AlertDialogContent>
        <AlertDialogTitle>Remove {{ removing?.name }}?</AlertDialogTitle>
        <AlertDialogDescription>They lose access to every project in the team straight away. You can invite them again later.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel />
          <AlertDialogAction variant="destructive" @click="remove">Remove member</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>
</template>

<style>
@layer components {
  .er-team-members {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-6);
  }

  .er-team-members-header {
    display: grid;
    gap: calc(var(--er-space-unit) * 1.5);
  }

  .er-team-members-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: 1.375rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-team-members-description {
    margin: 0;
    color: var(--er-muted-foreground);
  }

  .er-team-members-invite {
    display: grid;
    gap: var(--er-space-3);
    padding: var(--er-space-4);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-card);
  }

  @container (min-width: 36rem) {
    .er-team-members-invite {
      grid-template-columns: minmax(0, 1fr) 11rem auto;
      align-items: start;
    }

    /* Lines the button up with the controls, below their labels. */
    .er-team-members-send {
      margin-top: calc(var(--er-space-unit) * 6.5);
    }
  }

  .er-team-members-status {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-team-members-status:empty {
    display: none;
  }

  .er-team-members-group {
    display: grid;
    gap: var(--er-space-2);
  }

  .er-team-members-heading {
    display: flex;
    align-items: center;
    gap: var(--er-space-2);
    margin: 0;
    font-size: 0.9375rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-team-members-count {
    padding: 0 calc(var(--er-space-unit) * 1.75);
    border-radius: 999px;
    background: var(--er-muted);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
  }

  .er-team-members-list {
    margin: 0;
    padding: 0;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    list-style: none;
  }

  .er-team-members-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--er-space-2) var(--er-space-4);
    padding: var(--er-space-3) var(--er-space-4);
  }

  .er-team-members-row + .er-team-members-row {
    border-top: 1px solid var(--er-border);
  }

  .er-team-members-person {
    display: flex;
    align-items: center;
    gap: var(--er-space-3);
    min-width: 0;
  }

  .er-team-members-person > div {
    min-width: 0;
  }

  .er-team-members-person .er-avatar svg {
    width: 1rem;
    height: 1rem;
  }

  .er-team-members-name {
    display: flex;
    align-items: center;
    gap: var(--er-space-2);
    margin: 0;
    font-weight: var(--er-weight-medium);
    overflow-wrap: anywhere;
  }

  .er-team-members-meta {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
    overflow-wrap: anywhere;
  }

  .er-team-members-actions {
    display: flex;
    align-items: center;
    gap: var(--er-space-2);
    margin-left: auto;
  }

  .er-team-members-picker {
    width: 8.5rem;
  }

  .er-team-members-fixed {
    padding: 0 var(--er-space-3);
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }
}
</style>
