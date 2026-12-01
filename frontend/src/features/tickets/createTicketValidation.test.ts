import { describe, expect, it } from 'vitest'
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  validateCreateTicketForm,
  type CreateTicketFormValues,
} from './createTicketValidation.ts'

function formValues(overrides: Partial<CreateTicketFormValues> = {}): CreateTicketFormValues {
  return { title: 'Printer is offline', description: '', priority: 'medium', ...overrides }
}

describe('validateCreateTicketForm', () => {
  it('accepts a title with no description', () => {
    expect(validateCreateTicketForm(formValues())).toEqual({})
  })

  it.each(['', '   '])('requires a title (given "%s")', (title) => {
    expect(validateCreateTicketForm(formValues({ title }))).toEqual({ title: 'Title is required.' })
  })

  it('accepts a title of exactly the maximum length', () => {
    const title = 'a'.repeat(TITLE_MAX_LENGTH)

    expect(validateCreateTicketForm(formValues({ title }))).toEqual({})
  })

  it('rejects a title over the maximum length', () => {
    const title = 'a'.repeat(TITLE_MAX_LENGTH + 1)

    expect(validateCreateTicketForm(formValues({ title }))).toEqual({
      title: 'Title must be at most 120 characters.',
    })
  })

  it('ignores surrounding spaces when measuring the title', () => {
    const title = `  ${'a'.repeat(TITLE_MAX_LENGTH)}  `

    expect(validateCreateTicketForm(formValues({ title }))).toEqual({})
  })

  it('rejects a description over the maximum length', () => {
    const description = 'a'.repeat(DESCRIPTION_MAX_LENGTH + 1)

    expect(validateCreateTicketForm(formValues({ description }))).toEqual({
      description: 'Description must be at most 4000 characters.',
    })
  })
})
