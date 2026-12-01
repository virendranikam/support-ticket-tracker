export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 40 40" aria-hidden="true">
      <rect className="logo__tile" width="40" height="40" rx="11" />
      <path
        className="logo__ticket"
        d="M8 14a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v2.5a3.5 3.5 0 0 0 0 7V26a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3v-2.5a3.5 3.5 0 0 0 0-7z"
      />
      <path className="logo__check" d="M15.5 20.2l3.2 3.2 6-6.6" />
    </svg>
  )
}
