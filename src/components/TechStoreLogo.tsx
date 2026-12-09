import { useId } from "react";

interface TechStoreLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-9 w-9",
  md: "h-10 w-10",
  lg: "h-16 w-16",
} as const;

export function TechStoreLogo({
  size = "lg",
  className = "",
}: TechStoreLogoProps) {
  const uid = useId();
  const bgId = `ts-bg-${uid}`;
  const screenId = `ts-screen-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Ikon TechStore Komputer"
      className={`${SIZE_CLASSES[size]} shrink-0 drop-shadow-sm ${className}`}
    >
      <defs>
        <linearGradient
          id={bgId}
          x1="6"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="55%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient
          id={screenId}
          x1="14"
          y1="14"
          x2="50"
          y2="42"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
      </defs>

      {/* Rounded Tech Squircle */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="white"
        strokeOpacity="0.16"
        strokeWidth="1.5"
      />

      {/* Subtle corner circuit traces */}
      <path
        d="M9 18H13M9 22H11M51 42H55M53 46H55"
        stroke="#60A5FA"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Desktop Monitor Chassis */}
      <rect
        x="12"
        y="13"
        width="40"
        height="29"
        rx="4.5"
        fill="#E2E8F0"
      />
      <rect
        x="14"
        y="15"
        width="36"
        height="23"
        rx="2.5"
        fill={`url(#${screenId})`}
      />

      {/* Monitor Stand & Base */}
      <path
        d="M28 42H36L37.5 48H26.5L28 42Z"
        fill="#CBD5E1"
      />
      <rect
        x="21"
        y="48"
        width="22"
        height="3.2"
        rx="1.6"
        fill="#F8FAFC"
      />

      {/* Power / Hardware Status LED */}
      <circle cx="48.5" cy="40" r="1.1" fill="#10B981" />

      {/* Microchip / Processor Core Inside Monitor */}
      <rect
        x="25.5"
        y="20"
        width="13"
        height="13"
        rx="2.2"
        fill="#1E40AF"
        stroke="#38BDF8"
        strokeWidth="1.6"
      />
      <rect
        x="29"
        y="23.5"
        width="6"
        height="6"
        rx="1"
        fill="#38BDF8"
      />

      {/* Processor Pins */}
      <path
        d="M29 17.5V20M35 17.5V20M29 33V35.5M35 33V35.5M23 23.5H25.5M23 29.5H25.5M38.5 23.5H41M38.5 29.5H41"
        stroke="#38BDF8"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Side Telemetry / Circuit Nodes */}
      <circle cx="18.5" cy="23.5" r="1.2" fill="#34D399" />
      <path
        d="M18.5 23.5H21.5M42.5 29.5H45.5"
        stroke="#34D399"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="45.5" cy="29.5" r="1.2" fill="#34D399" />
    </svg>
  );
}
