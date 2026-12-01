import { isServiceUnreachable } from '../../api/queryClient.ts'
import type { TicketSummary } from '../../api/ticketContracts.ts'
import { ErrorBanner } from '../../components/ErrorBanner.tsx'
import { TicketPriorityIcon } from './TicketPriorityIcon.tsx'
import { TICKET_PRIORITY_LABELS, TICKET_STATUS_ICONS, TICKET_STATUS_LABELS } from './ticketDisplay.ts'
import { useTicketSummary } from './ticketHooks.ts'

export function TicketSummaryPanel() {
  const summary = useTicketSummary()

  function renderContent() {
    if (summary.data) {
      return <TicketSummaryFigures summary={summary.data} />
    }
    if (summary.isError && !isServiceUnreachable(summary.error)) {
      return (
        <ErrorBanner
          message={`The summary could not be loaded. ${summary.error.message}`}
          onRetry={() => {
            void summary.refetch()
          }}
        />
      )
    }
    return <TicketSummarySkeleton isLoading={summary.isPending} />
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

  function shareOf(count: number): number {
    return summary.total === 0 ? 0 : (count / summary.total) * 100
  }

  return (
    <>
      <div className="ticket-summary__active">
        <p className="ticket-summary__active-count">{activeCount}</p>
        <p className="ticket-summary__active-label">
          {activeCount === 1 ? 'ticket needs' : 'tickets need'} attention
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
          {summary.by_status.map(({ status, count }) => {
            const Icon = TICKET_STATUS_ICONS[status]
            return (
              <li key={status} className={`status-legend__item status-legend__item--${status}`}>
                <span className="status-legend__label">
                  <Icon aria-hidden />
                  {TICKET_STATUS_LABELS[status]}
                </span>
                <span className="status-legend__value">
                  <strong>{count}</strong> <span>{Math.round(shareOf(count))}%</span>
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
                <span className="priority-chart__fill" style={{ width: `${shareOf(count)}%` }} />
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
        <p className="ticket-summary__active-label">tickets need attention</p>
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
