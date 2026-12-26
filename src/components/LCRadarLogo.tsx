export function LCRadarLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#1f7a5c" />
      <circle cx="20" cy="20" r="12.5" stroke="#ffffff" strokeOpacity="0.32" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="7.5" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.8" />
      <path
        d="M20 20L29.2 11.8"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M11.5 24.5C14.2 21.8 16.8 20.5 20 20"
        stroke="#a8cbeb"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="2.7" fill="#ffffff" />
      <circle cx="29.4" cy="11.6" r="2.6" fill="#2273c3" stroke="#ffffff" strokeWidth="1.3" />
    </svg>
  );
}
