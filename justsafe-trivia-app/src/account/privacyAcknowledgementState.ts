// Creating an account: the Privacy Notice box ("I have read the Privacy Notice…"). It can
// be ticked only once the notice has been opened from "Read the Privacy Notice": opening it
// is what the app can know (not that every line was read, and no scrolling is required).
// Opening it never ticks the box, and opening it again leaves the box as it is: the person
// ticks it, or not, in the form. An acknowledgement, not a consent.

export type PrivacyAcknowledgementState = {
  // The notice has been opened in this form.
  noticeOpened: boolean
  // The box is ticked.
  checked: boolean
}

export const PRIVACY_ACKNOWLEDGEMENT_START: PrivacyAcknowledgementState = { noticeOpened: false, checked: false }

export function openedNotice(state: PrivacyAcknowledgementState): PrivacyAcknowledgementState {
  return state.noticeOpened ? state : { ...state, noticeOpened: true }
}

// Ticking (or unticking) the box: only once the notice has been opened.
export function setAcknowledged(state: PrivacyAcknowledgementState, checked: boolean): PrivacyAcknowledgementState {
  return state.noticeOpened ? { ...state, checked } : state
}
