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
      <rect width="64" height="64" fill="#2A2C31" />
      <path
        d="M22 28c-4.4 0-8 3.6-8 8s3.6 8 8 8h6"
        stroke="#4C8DFF"
        strokeWidth="3.5"
        strokeLinecap="square"
      />
      <path
        d="M42 28c4.4 0 8 3.6 8 8s-3.6 8-8 8h-6"
        stroke="#4C8DFF"
        strokeWidth="3.5"
        strokeLinecap="square"
      />
      <path d="M26 36h12" stroke="#4C8DFF" strokeWidth="3.5" />
      <path d="M30 20l12 8-12 8V20z" fill="#E6E7EA" />
    </svg>
  )
}
