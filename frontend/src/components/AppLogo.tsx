export function AppLogo() {
  return (
    <svg className="app-logo" viewBox="0 0 40 40" aria-hidden="true">
      <rect className="app-logo__tile" width="40" height="40" rx="11" />
      <path
        className="app-logo__ticket"
        d="M8 14a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v2.5a3.5 3.5 0 0 0 0 7V26a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3v-2.5a3.5 3.5 0 0 0 0-7z"
      />
      <path className="app-logo__check" d="M15.5 20.2l3.2 3.2 6-6.6" />
    </svg>
  )
}
