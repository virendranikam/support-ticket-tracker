import type { TicketPriority } from '../../api/ticketContracts.ts'

// Same limits as the API.
export const TITLE_MAX_LENGTH = 120
export const DESCRIPTION_MAX_LENGTH = 4000

export interface CreateTicketFormValues {
  title: string
  description: string
  priority: TicketPriority
}

export type CreateTicketFormField = 'title' | 'description'
export type CreateTicketFormErrors = Partial<Record<CreateTicketFormField, string>>

export function validateCreateTicketForm(values: CreateTicketFormValues): CreateTicketFormErrors {
  const errors: CreateTicketFormErrors = {}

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
