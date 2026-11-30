import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { isTicketPriority, TICKET_PRIORITIES, type Ticket } from '../../api/types.ts'
import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  validateTicketForm,
  type TicketFormValues,
} from './ticketFormValidation.ts'
import { PRIORITY_LABELS } from './ticketLabels.ts'
import { useCreateTicket } from './ticketQueries.ts'

interface CreateTicketFormProps {
  onCreated: (ticket: Ticket) => void
  onCancel: () => void
}

const EMPTY_FORM: TicketFormValues = { title: '', description: '', priority: 'medium' }

export function CreateTicketForm({ onCreated, onCancel }: CreateTicketFormProps) {
  const [values, setValues] = useState<TicketFormValues>(EMPTY_FORM)
  const [hasTriedToSubmit, setHasTriedToSubmit] = useState(false)
  const createTicket = useCreateTicket()

  const titleInputRef = useRef<HTMLInputElement>(null)
  const descriptionInputRef = useRef<HTMLTextAreaElement>(null)
  const id = useId()

  // The form appears because the user asked for it, so move the keyboard focus into it.
  useEffect(() => {
    titleInputRef.current?.focus()
  }, [])

  // Errors stay hidden until the first submit attempt, then update as the user types.
  const errors = hasTriedToSubmit ? validateTicketForm(values) : {}
  const titleLength = values.title.trim().length

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasTriedToSubmit(true)

    const submitErrors = validateTicketForm(values)
    if (submitErrors.title) {
      titleInputRef.current?.focus()
      return
    }
    if (submitErrors.description) {
      descriptionInputRef.current?.focus()
      return
    }

    createTicket.mutate(
      {
        title: values.title.trim(),
        description: values.description.trim() || null,
        priority: values.priority,
      },
      { onSuccess: onCreated },
    )
  }

  return (
    <form
      className="panel ticket-form"
      aria-labelledby={`${id}-heading`}
      noValidate
      onSubmit={handleSubmit}
    >
      <h2 id={`${id}-heading`}>New ticket</h2>

      <div className="field">
        <label htmlFor={`${id}-title`}>
          Title <span aria-hidden="true">*</span>
        </label>
        <input
          ref={titleInputRef}
          id={`${id}-title`}
          type="text"
          value={values.title}
          onChange={(event) => {
            setValues({ ...values, title: event.target.value })
          }}
          required
          autoComplete="off"
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={`${id}-title-error ${id}-title-count`}
        />
        <div className="field__footer">
          <p id={`${id}-title-error`} className="field__error">
            {errors.title}
          </p>
          <p
            id={`${id}-title-count`}
            className={titleLength > TITLE_MAX_LENGTH ? 'field__count field__count--over' : 'field__count'}
          >
            {titleLength}/{TITLE_MAX_LENGTH}
          </p>
        </div>
      </div>

      <div className="field">
        <label htmlFor={`${id}-description`}>Description</label>
        <textarea
          ref={descriptionInputRef}
          id={`${id}-description`}
          rows={4}
          value={values.description}
          onChange={(event) => {
            setValues({ ...values, description: event.target.value })
          }}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={`${id}-description-error`}
        />
        <p id={`${id}-description-error`} className="field__error">
          {errors.description}
        </p>
        <p className="visually-hidden">Optional, up to {DESCRIPTION_MAX_LENGTH} characters.</p>
      </div>

      <div className="field field--narrow">
        <label htmlFor={`${id}-priority`}>Priority</label>
        <select
          id={`${id}-priority`}
          value={values.priority}
          onChange={(event) => {
            const priority = event.target.value
            if (isTicketPriority(priority)) {
              setValues({ ...values, priority })
            }
          }}
        >
          {TICKET_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </select>
      </div>

      {createTicket.isError && <ErrorMessage message={createTicket.error.message} />}

      <div className="ticket-form__actions">
        <button type="submit" className="button button--primary" disabled={createTicket.isPending}>
          {createTicket.isPending ? 'Creating…' : 'Create ticket'}
        </button>
        <button type="button" className="button" onClick={onCancel} disabled={createTicket.isPending}>
          Cancel
        </button>
      </div>
    </form>
  )
}
