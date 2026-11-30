import type { TicketPriority } from '../../api/types.ts'

// These limits mirror the API's validation rules. The API still validates every request;
// checking here only gives the user faster feedback.
export const TITLE_MAX_LENGTH = 120
export const DESCRIPTION_MAX_LENGTH = 4000

export interface TicketFormValues {
  title: string
  description: string
  priority: TicketPriority
}

export type TicketFormField = 'title' | 'description'
export type TicketFormErrors = Partial<Record<TicketFormField, string>>

export function validateTicketForm(values: TicketFormValues): TicketFormErrors {
  const errors: TicketFormErrors = {}

  const title = values.title.trim()
  if (title.length === 0) {
    errors.title = 'Title is required.'
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `Title must be at most ${TITLE_MAX_LENGTH} characters.`
  }

  if (values.description.trim().length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters.`
  }

  return errors
}
