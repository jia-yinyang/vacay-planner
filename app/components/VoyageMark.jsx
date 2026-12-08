export default function VoyageMark({ size = 24, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeOpacity="0.45"
      />
      <path
        d="M12 2.5V5.5M12 18.5V21.5M2.5 12H5.5M18.5 12H21.5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      <path
        d="M15.6 8.4L13.3 13.3L8.4 15.6L10.7 10.7L15.6 8.4Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M15.6 8.4L13.3 13.3L10.7 10.7L15.6 8.4Z"
        fill="var(--accent)"
      />
    </svg>
  );
}
