import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { TICKET_PRIORITIES } from '../../api/types.ts'
import { Dialog } from '../../components/Dialog.tsx'
import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import { SegmentedControl } from '../../components/SegmentedControl.tsx'
import { PriorityIcon } from './PriorityIcon.tsx'
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  validateTicketForm,
  type TicketFormValues,
} from './ticketFormValidation.ts'
import { PRIORITY_LABELS } from './ticketLabels.ts'
import { useCreateTicket } from './ticketQueries.ts'

interface CreateTicketFormProps {
  onCreated: () => void
  onClose: () => void
}

const EMPTY_FORM: TicketFormValues = { title: '', description: '', priority: 'medium' }

const PRIORITY_OPTIONS = TICKET_PRIORITIES.map((priority) => ({
  value: priority,
  label: PRIORITY_LABELS[priority],
  icon: <PriorityIcon priority={priority} />,
}))

export function CreateTicketForm({ onCreated, onClose }: CreateTicketFormProps) {
  const [values, setValues] = useState<TicketFormValues>(EMPTY_FORM)
  const [hasTriedToSubmit, setHasTriedToSubmit] = useState(false)
  const createTicket = useCreateTicket()

  const titleInputRef = useRef<HTMLInputElement>(null)
  const descriptionInputRef = useRef<HTMLTextAreaElement>(null)
  const id = useId()

  useEffect(() => {
    titleInputRef.current?.focus()
  }, [])

  const errors = hasTriedToSubmit ? validateTicketForm(values) : {}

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
    <Dialog title="New ticket" variant="drawer" onClose={onClose}>
      <form className="dialog__form" noValidate onSubmit={handleSubmit}>
        <div className="dialog__body">
          <div className="field">
            <label className="field__label" htmlFor={`${id}-title`}>
              Title
            </label>
            <input
              ref={titleInputRef}
              id={`${id}-title`}
              type="text"
              value={values.title}
              placeholder="What is the problem?"
              required
              autoComplete="off"
              aria-invalid={errors.title ? true : undefined}
              aria-describedby={`${id}-title-error ${id}-title-count`}
              onChange={(event) => {
                setValues({ ...values, title: event.target.value })
              }}
            />
            <div className="field__footer">
              <p id={`${id}-title-error`} className="field__error">
                {errors.title}
              </p>
              <CharacterCount id={`${id}-title-count`} length={values.title.trim().length} max={TITLE_MAX_LENGTH} />
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor={`${id}-description`}>
              Description <span>(optional)</span>
            </label>
            <textarea
              ref={descriptionInputRef}
              id={`${id}-description`}
              rows={7}
              value={values.description}
              placeholder="What happened, who is affected, and what has been tried?"
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={`${id}-description-error ${id}-description-count`}
              onChange={(event) => {
                setValues({ ...values, description: event.target.value })
              }}
            />
            <div className="field__footer">
              <p id={`${id}-description-error`} className="field__error">
                {errors.description}
              </p>
              <CharacterCount
                id={`${id}-description-count`}
                length={values.description.trim().length}
                max={DESCRIPTION_MAX_LENGTH}
              />
            </div>
          </div>

          <SegmentedControl
            legend="Priority"
            options={PRIORITY_OPTIONS}
            value={values.priority}
            onChange={(priority) => {
              setValues({ ...values, priority })
            }}
          />

          {createTicket.isError && <ErrorMessage message={createTicket.error.message} />}
        </div>

        <footer className="dialog__footer">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button--primary" disabled={createTicket.isPending}>
            {createTicket.isPending ? 'Creating…' : 'Create ticket'}
          </button>
        </footer>
      </form>
    </Dialog>
  )
}

interface CharacterCountProps {
  id: string
  length: number
  max: number
}

function CharacterCount({ id, length, max }: CharacterCountProps) {
  return (
    <p id={id} className={length > max ? 'field__count field__count--over' : 'field__count'}>
      {length}/{max}
    </p>
  )
}
