export default function Logo({ dark = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          className={dark ? 'fill-white' : 'fill-[#111315]'}
        />
        <path
          d="M10 8V24M10 16L21 8M14.5 13L22 24"
          stroke={dark ? '#111315' : '#FFFFFF'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22.5" cy="9.5" r="2" fill="#C85A32" />
      </svg>
      <span
        className={`text-lg font-bold tracking-[0.18em] ${
          dark ? 'text-white' : 'text-ink'
        }`}
      >
        KOVA
      </span>
    </span>
  );
}
