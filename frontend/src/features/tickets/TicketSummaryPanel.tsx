import { isServiceUnavailable } from '../../api/httpClient.ts'
import type { TicketSummary } from '../../api/ticketContracts.ts'
import { ErrorBanner } from '../../components/ErrorBanner.tsx'
import { useUnresolvedError } from '../../hooks/useUnresolvedError.ts'
import { TicketPriorityIcon } from './TicketPriorityIcon.tsx'
import { TICKET_PRIORITY_LABELS, TICKET_STATUS_ICONS, TICKET_STATUS_LABELS } from './ticketDisplay.ts'
import { useTicketSummary } from './ticketHooks.ts'
import { toWholePercentages } from './ticketPercentages.ts'

export function TicketSummaryPanel() {
  const summaryQuery = useTicketSummary()
  const unresolvedError = useUnresolvedError(summaryQuery)

  function renderContent() {
    if (summaryQuery.data) {
      return <TicketSummaryFigures summary={summaryQuery.data} />
    }
    if (unresolvedError && !isServiceUnavailable(unresolvedError)) {
      return (
        <ErrorBanner
          message={`The summary could not be loaded. ${unresolvedError.message}`}
          onRetry={() => {
            void summaryQuery.refetch()
          }}
        />
      )
    }
    // The ticket list explains an outage for the whole page.
    return <TicketSummarySkeleton isLoading={!unresolvedError} />
  }

  return (
    <section className="ticket-summary" aria-label="Summary">
      {renderContent()}
    </section>
  )
}

function TicketSummaryFigures({ summary }: { summary: TicketSummary }) {
  const closedCount = summary.by_status.find(({ status }) => status === 'closed')?.count ?? 0
  const activeCount = summary.total - closedCount
  const statusPercentages = toWholePercentages(summary.by_status.map(({ count }) => count))

  function percentOf(count: number): number {
    return summary.total === 0 ? 0 : (count / summary.total) * 100
  }

  return (
    <>
      <div className="ticket-summary__active">
        <p className="ticket-summary__active-count">{activeCount}</p>
        <p className="ticket-summary__active-label">
          {activeCount === 1 ? 'active ticket' : 'active tickets'}
          <span>{summary.total} in total</span>
        </p>
      </div>

      <div className="ticket-summary__breakdown">
        <h2>By status</h2>
        <div className="status-chart" aria-hidden="true">
          {summary.by_status
            .filter(({ count }) => count > 0)
            .map(({ status, count }) => (
              <span
                key={status}
                className={`status-chart__segment status-chart__segment--${status}`}
                style={{ flexGrow: count }}
                title={`${TICKET_STATUS_LABELS[status]}: ${count} of ${summary.total}`}
              />
            ))}
        </div>
        <ul className="status-legend">
          {summary.by_status.map(({ status, count }, index) => {
            const Icon = TICKET_STATUS_ICONS[status]
            return (
              <li key={status} className={`status-legend__item status-legend__item--${status}`}>
                <span className="status-legend__label">
                  <Icon aria-hidden />
                  {TICKET_STATUS_LABELS[status]}
                </span>
                <span className="status-legend__value">
                  <strong>{count}</strong> <span>{statusPercentages[index]}%</span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="ticket-summary__breakdown">
        <h2>By priority</h2>
        <ul className="priority-chart">
          {summary.by_priority.map(({ priority, count }) => (
            <li key={priority} className="priority-chart__row">
              <span className="priority-chart__label">
                <TicketPriorityIcon priority={priority} />
                {TICKET_PRIORITY_LABELS[priority]}
              </span>
              <span
                className="priority-chart__track"
                aria-hidden="true"
                title={`${TICKET_PRIORITY_LABELS[priority]}: ${count} of ${summary.total}`}
              >
                <span className="priority-chart__fill" style={{ width: `${percentOf(count)}%` }} />
              </span>
              <span className="priority-chart__count">{count}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

function TicketSummarySkeleton({ isLoading }: { isLoading: boolean }) {
  const breakdownClass = isLoading ? 'ticket-summary__breakdown is-pulsing' : 'ticket-summary__breakdown'

  return (
    <>
      {isLoading && (
        <p className="visually-hidden" role="status">
          Loading summary…
        </p>
      )}
      <div className="ticket-summary__active" aria-hidden="true">
        <span className={isLoading ? 'skeleton skeleton--count is-pulsing' : 'skeleton skeleton--count'} />
        <p className="ticket-summary__active-label">active tickets</p>
      </div>
      <div className={breakdownClass} aria-hidden="true">
        <h2>By status</h2>
        <span className="skeleton skeleton--bar" />
        <span className="skeleton skeleton--line" />
      </div>
      <div className={breakdownClass} aria-hidden="true">
        <h2>By priority</h2>
        <span className="skeleton skeleton--bar" />
        <span className="skeleton skeleton--line" />
      </div>
    </>
  )
}
