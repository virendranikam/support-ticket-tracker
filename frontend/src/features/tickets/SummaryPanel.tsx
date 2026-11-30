import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import { PRIORITY_LABELS, STATUS_LABELS } from './ticketLabels.ts'
import { useTicketSummary } from './ticketQueries.ts'

interface CountRow {
  /** Also selects the bar colour through the `bar__fill--{key}` class. */
  key: string
  label: string
  count: number
}

export function SummaryPanel() {
  const summary = useTicketSummary()

  return (
    <section className="panel" aria-labelledby="summary-heading">
      <div className="panel__header">
        <h2 id="summary-heading">Summary</h2>
        {summary.data && (
          <p className="panel__count">
            {summary.data.total} {summary.data.total === 1 ? 'ticket' : 'tickets'} in total
          </p>
        )}
      </div>

      {summary.isPending && (
        <p className="state-message" role="status">
          Loading summary…
        </p>
      )}

      {summary.isError && (
        <ErrorMessage
          message={`The summary could not be loaded. ${summary.error.message}`}
          onRetry={() => {
            void summary.refetch()
          }}
        />
      )}

      {summary.data && !summary.isError && (
        <div className="summary">
          <CountBars
            title="By status"
            total={summary.data.total}
            rows={summary.data.by_status.map(({ status, count }) => ({
              key: status,
              label: STATUS_LABELS[status],
              count,
            }))}
          />
          <CountBars
            title="By priority"
            total={summary.data.total}
            rows={summary.data.by_priority.map(({ priority, count }) => ({
              key: priority,
              label: PRIORITY_LABELS[priority],
              count,
            }))}
          />
        </div>
      )}
    </section>
  )
}

interface CountBarsProps {
  title: string
  total: number
  rows: CountRow[]
}

/** A small horizontal bar chart. Each bar's length is that row's share of the total. */
function CountBars({ title, total, rows }: CountBarsProps) {
  return (
    <div>
      <h3 className="summary__title">{title}</h3>
      <ul className="bars">
        {rows.map((row) => {
          const share = total === 0 ? 0 : (row.count / total) * 100
          return (
            <li key={row.key} className="bars__row">
              <span className="bars__label">{row.label}</span>
              {/* Decorative: the label and count next to it already carry the information. */}
              <span className="bar" aria-hidden="true">
                <span className={`bar__fill bar__fill--${row.key}`} style={{ width: `${share}%` }} />
              </span>
              <span className="bars__count">{row.count}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
