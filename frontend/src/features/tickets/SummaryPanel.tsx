import { isUnreachable } from '../../api/queryClient.ts'
import type { TicketSummary } from '../../api/types.ts'
import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import { PriorityIcon } from './PriorityIcon.tsx'
import { PRIORITY_LABELS, STATUS_ICONS, STATUS_LABELS } from './ticketLabels.ts'
import { useTicketSummary } from './ticketQueries.ts'

export function SummaryPanel() {
  const summary = useTicketSummary()

  function renderContent() {
    if (summary.data) {
      return <SummaryFigures summary={summary.data} />
    }
    if (summary.isError && !isUnreachable(summary.error)) {
      return (
        <ErrorMessage
          message={`The summary could not be loaded. ${summary.error.message}`}
          onRetry={() => {
            void summary.refetch()
          }}
        />
      )
    }
    return <SummarySkeleton isLoading={summary.isPending} />
  }

  return (
    <section className="summary" aria-label="Summary">
      {renderContent()}
    </section>
  )
}

function SummaryFigures({ summary }: { summary: TicketSummary }) {
  const closedCount = summary.by_status.find(({ status }) => status === 'closed')?.count ?? 0
  const activeCount = summary.total - closedCount

  function shareOf(count: number): number {
    return summary.total === 0 ? 0 : (count / summary.total) * 100
  }

  return (
    <>
      <div className="summary__lead">
        <p className="summary__figure">{activeCount}</p>
        <p className="summary__caption">
          {activeCount === 1 ? 'ticket needs' : 'tickets need'} attention
          <span>{summary.total} in total</span>
        </p>
      </div>

      <div className="summary__block">
        <h2>By status</h2>
        <div className="stack" aria-hidden="true">
          {summary.by_status
            .filter(({ count }) => count > 0)
            .map(({ status, count }) => (
              <span
                key={status}
                className={`stack__segment stack__segment--${status}`}
                style={{ flexGrow: count }}
                title={`${STATUS_LABELS[status]}: ${count} of ${summary.total}`}
              />
            ))}
        </div>
        <ul className="legend">
          {summary.by_status.map(({ status, count }) => {
            const Icon = STATUS_ICONS[status]
            return (
              <li key={status} className={`legend__item legend__item--${status}`}>
                <span className="legend__label">
                  <Icon aria-hidden />
                  {STATUS_LABELS[status]}
                </span>
                <span className="legend__value">
                  <strong>{count}</strong> <span>{Math.round(shareOf(count))}%</span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="summary__block">
        <h2>By priority</h2>
        <ul className="bars">
          {summary.by_priority.map(({ priority, count }) => (
            <li key={priority} className="bars__row">
              <span className="bars__label">
                <PriorityIcon priority={priority} />
                {PRIORITY_LABELS[priority]}
              </span>
              <span
                className="bar"
                aria-hidden="true"
                title={`${PRIORITY_LABELS[priority]}: ${count} of ${summary.total}`}
              >
                <span className="bar__fill" style={{ width: `${shareOf(count)}%` }} />
              </span>
              <span className="bars__count">{count}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

function SummarySkeleton({ isLoading }: { isLoading: boolean }) {
  const blockClass = isLoading ? 'summary__block pulse' : 'summary__block'

  return (
    <>
      {isLoading && (
        <p className="visually-hidden" role="status">
          Loading summary…
        </p>
      )}
      <div className="summary__lead" aria-hidden="true">
        <span className={isLoading ? 'placeholder placeholder--figure pulse' : 'placeholder placeholder--figure'} />
        <p className="summary__caption">tickets need attention</p>
      </div>
      <div className={blockClass} aria-hidden="true">
        <h2>By status</h2>
        <span className="placeholder placeholder--bar" />
        <span className="placeholder placeholder--line" />
      </div>
      <div className={blockClass} aria-hidden="true">
        <h2>By priority</h2>
        <span className="placeholder placeholder--bar" />
        <span className="placeholder placeholder--line" />
      </div>
    </>
  )
}
