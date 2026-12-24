interface MistakeSocketProps {
  filled: boolean;
}

/** Discrete manga heart/life pip socket with crisp inked outline */
export function MistakeSocket({ filled }: MistakeSocketProps) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        d="M12 20.4l-1.35-1.23C5.8 14.78 2.6 11.88 2.6 8.32 2.6 5.42 4.88 3.2 7.75 3.2c1.62 0 3.18.76 4.25 1.96C13.07 3.96 14.63 3.2 16.25 3.2c2.87 0 5.15 2.22 5.15 5.12 0 3.56-3.2 6.46-8.05 10.85L12 20.4z"
        fill={filled ? '#E63946' : '#F3ECDC'}
        stroke="#14141F"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M6.8 8.3c0-1.1.8-2.1 1.9-2.2"
          fill="none"
          stroke="#FFFDF7"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
