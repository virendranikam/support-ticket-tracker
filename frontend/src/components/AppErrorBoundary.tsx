import { CircleAlert } from 'lucide-react'
import { Component, type ReactNode } from 'react'
import { MessagePanel } from './MessagePanel.tsx'

interface AppErrorBoundaryProps {
  children: ReactNode
}

interface AppErrorBoundaryState {
  hasError: boolean
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <MessagePanel icon={CircleAlert} title="Something went wrong" tone="error">
        <p>The page could not be displayed. Reloading usually helps.</p>
        <button
          type="button"
          className="button"
          onClick={() => {
            window.location.reload()
          }}
        >
          Reload the page
        </button>
      </MessagePanel>
    )
  }
}
