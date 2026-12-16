/** Logo: casa com um círculo central (o "oráculo") e o nome traçado em path (a fonte varia entre aparelhos). */
export function OraculumLogo() {
  return (
    <svg className="oraculum-logo" role="img" aria-label="Oraculum" viewBox="0 0 162 32" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="var(--color-primary)" strokeWidth="2.4">
        <path d="M3 15 16 4l13 11M6 13v14h20V13" />
        <circle cx="16" cy="19" r="3.5" />
      </g>
      <g stroke="var(--color-primary-ink)" strokeWidth="2.6">
        <path d="M41 16a7 10 0 1 0 14 0a7 10 0 1 0 -14 0" />
        <path d="M60 14v12M60 19c0-4 3-5 7-5" />
        <path d="M69 20a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M81 14v12" />
        <path d="M95.5 16a6 6 0 1 0 0 8" />
        <path d="M101 14v7a5 5 0 0 0 10 0v-7M111 14v12" />
        <path d="M117 6v20" />
        <path d="M123 14v7a5 5 0 0 0 10 0v-7M133 14v12" />
        <path d="M139 26V14M139 19a4.5 5 0 0 1 9 0v7M148 19a4.5 5 0 0 1 9 0v7" />
      </g>
    </svg>
  )
}
