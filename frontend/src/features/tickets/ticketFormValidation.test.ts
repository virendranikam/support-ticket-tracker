import { describe, expect, it } from 'vitest'
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  validateTicketForm,
  type TicketFormValues,
} from './ticketFormValidation.ts'

function formValues(overrides: Partial<TicketFormValues> = {}): TicketFormValues {
  return { title: 'Printer is offline', description: '', priority: 'medium', ...overrides }
}

describe('validateTicketForm', () => {
  it('accepts a title with no description', () => {
    expect(validateTicketForm(formValues())).toEqual({})
  })

  it.each(['', '   '])('requires a title (given "%s")', (title) => {
    expect(validateTicketForm(formValues({ title }))).toEqual({ title: 'Title is required.' })
  })

  it('accepts a title of exactly the maximum length', () => {
    const title = 'a'.repeat(TITLE_MAX_LENGTH)

    expect(validateTicketForm(formValues({ title }))).toEqual({})
  })

  it('rejects a title over the maximum length', () => {
    const title = 'a'.repeat(TITLE_MAX_LENGTH + 1)

    expect(validateTicketForm(formValues({ title }))).toEqual({
      title: 'Title must be at most 120 characters.',
    })
  })

  it('ignores surrounding spaces when measuring the title', () => {
    const title = `  ${'a'.repeat(TITLE_MAX_LENGTH)}  `

    expect(validateTicketForm(formValues({ title }))).toEqual({})
  })

  it('rejects a description over the maximum length', () => {
    const description = 'a'.repeat(DESCRIPTION_MAX_LENGTH + 1)

    expect(validateTicketForm(formValues({ description }))).toEqual({
      description: 'Description must be at most 4000 characters.',
    })
  })
})
