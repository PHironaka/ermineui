/** Verify email — the "check your email" step after signing up: the address the link went to, a button to open that inbox for the big mail providers, the code from the email as an alternative, sending it again after a wait, and a confirmed state. */
export { default as VerifyEmail } from './VerifyEmail.vue'
export { inboxFor, maskEmail } from './mail-apps'
