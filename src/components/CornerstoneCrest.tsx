interface CornerstoneCrestProps {
  className?: string;
}

/**
 * Custom heraldic shield emblem for Cornerstone School (Navy & Collegiate Gold).
 */
export function CornerstoneCrest({ className = 'w-8 h-8' }: CornerstoneCrestProps) {
  return (
    <svg
      viewBox="0 0 40 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 2L36 7.5V21.5C36 31.4 29.2 38.7 20 42C10.8 38.7 4 31.4 4 21.5V7.5L20 2Z"
        fill="#0B1F3A"
        stroke="#C59B27"
        strokeWidth="2.2"
      />
      <path
        d="M20 6L32.5 10.3V21.2C32.5 29 27.1 34.9 20 37.8C12.9 34.9 7.5 29 7.5 21.2V10.3L20 6Z"
        stroke="#C59B27"
        strokeOpacity="0.4"
        strokeWidth="1"
      />
      {/* Keystone arch */}
      <path
        d="M13 24V17.5C13 13.9 16.1 11 20 11C23.9 11 27 13.9 27 17.5V24"
        stroke="#F8FAFC"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M18.2 11.2L20 14.8L21.8 11.2" fill="#C59B27" />
      {/* Open scholarly book */}
      <path
        d="M12.5 28.5C15 27.3 17.7 27.3 20 28.7C22.3 27.3 25 27.3 27.5 28.5V24.2C25 23 22.3 23 20 24.4C17.7 23 15 23 12.5 24.2V28.5Z"
        fill="#C59B27"
      />
      <path d="M20 24.4V28.7" stroke="#0B1F3A" strokeWidth="1.2" />
    </svg>
  );
}
