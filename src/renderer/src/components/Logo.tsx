export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect width="64" height="64" rx="16" fill="#141A22" />
      <path
        d="M22 28c-4.4 0-8 3.6-8 8s3.6 8 8 8h6"
        stroke="#00E5A8"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M42 28c4.4 0 8 3.6 8 8s-3.6 8-8 8h-6"
        stroke="#00E5A8"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path d="M26 36h12" stroke="#00E5A8" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M30 20l12 8-12 8V20z" fill="#C5D0DE" />
    </svg>
  )
}
