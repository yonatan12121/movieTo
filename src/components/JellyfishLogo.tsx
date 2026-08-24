import React from 'react';

interface JellyfishLogoProps {
  className?: string;
  size?: number;
}

export default function JellyfishLogo({ className = 'w-7 h-7', size }: JellyfishLogoProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={size ? { width: size, height: size } : undefined}
    >
      <defs>
        {/* Main Bell Gradient */}
        <linearGradient id="jellyBell" x1="15" y1="15" x2="85" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1CB7FF" />
          <stop offset="60%" stopColor="#1DD171" />
          <stop offset="100%" stopColor="#2FF58B" />
        </linearGradient>

        {/* Tentacles Gradient */}
        <linearGradient id="jellyTentacle1" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1CB7FF" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#2FF58B" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#1CB7FF" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="jellyTentacle2" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2FF58B" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#1CB7FF" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#2FF58B" stopOpacity="0" />
        </linearGradient>

        {/* Bioluminescent Glow */}
        <filter id="jellyGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Outer subtle glow circle behind */}
      <circle cx="50" cy="40" r="32" fill="#1CB7FF" fillOpacity="0.12" filter="url(#jellyGlow)" />

      {/* Main Bell Cap / Dome */}
      <path
        d="M20 44C20 23.0132 33.4315 12 50 12C66.5685 12 80 23.0132 80 44C80 47.5 76 49.5 71 47.5C66 45.5 61 48.5 56 46.5C51 44.5 49 44.5 44 46.5C39 48.5 34 45.5 29 47.5C24 49.5 20 47.5 20 44Z"
        fill="url(#jellyBell)"
      />

      {/* Inner Cap Luminous Highlight */}
      <path
        d="M28 36C30 22 38.5 17 50 17C61.5 17 70 22 72 36C65 31 57 32 50 29C43 32 35 31 28 36Z"
        fill="#FFFFFF"
        fillOpacity="0.32"
      />

      {/* Bell Rim Accent Arc */}
      <path
        d="M23 44.5C28 47 33 44 38 45.5C43 47 47 47 52 45.5C57 44 62 47 67 45.5C72 44 75 46.5 77 44.5"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />

      {/* Center Flowing Main Oral Arms / Ribbons */}
      <path
        d="M45 47C44 56 48 64 46 75C44 86 48 93 47 97"
        stroke="url(#jellyTentacle1)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M55 47C56 56 52 64 54 75C56 86 52 93 53 97"
        stroke="url(#jellyTentacle2)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Side Flowing Tentacles */}
      <path
        d="M33 47C31 57 37 68 33 79C29 88 34 92 32 95"
        stroke="url(#jellyTentacle1)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M67 47C69 57 63 68 67 79C71 88 66 92 68 95"
        stroke="url(#jellyTentacle2)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Outer Delicate Tendrils */}
      <path
        d="M24 47C22 55 26 65 24 74C22 82 25 87 23 90"
        stroke="url(#jellyTentacle2)"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      <path
        d="M76 47C78 55 74 65 76 74C78 82 75 87 77 90"
        stroke="url(#jellyTentacle1)"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />

      {/* Bioluminescent floating spores / dots */}
      <circle cx="39" cy="62" r="1.5" fill="#2FF58B" fillOpacity="0.9" />
      <circle cx="61" cy="64" r="1.5" fill="#1CB7FF" fillOpacity="0.9" />
      <circle cx="48" cy="80" r="1.2" fill="#FFFFFF" fillOpacity="0.8" />
      <circle cx="53" cy="87" r="1.2" fill="#2FF58B" fillOpacity="0.8" />
    </svg>
  );
}
