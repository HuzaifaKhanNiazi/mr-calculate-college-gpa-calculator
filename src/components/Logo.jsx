import { useId } from "react";

export function LogoIcon({ size = 40 }) {
  // Har logo ka apna gradient id (header aur footer dono par logo hai)
  const gid = "lg" + useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8cc8ff" />
          <stop offset="1" stopColor="#3d8fe0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${gid})`} />
      <rect x="16" y="9" width="32" height="46" rx="5.5" fill="#173a63" />
      <rect
        x="20.5"
        y="13.5"
        width="23"
        height="11.5"
        rx="2.5"
        fill="#eaf3ff"
      />
      <g fill="#cfe3fa">
        <rect x="20.5" y="29.5" width="6.5" height="5.5" rx="1.5" />
        <rect x="28.75" y="29.5" width="6.5" height="5.5" rx="1.5" />
        <rect x="37" y="29.5" width="6.5" height="5.5" rx="1.5" />
        <rect x="20.5" y="37.5" width="6.5" height="5.5" rx="1.5" />
        <rect x="28.75" y="37.5" width="6.5" height="5.5" rx="1.5" />
        <rect x="20.5" y="45.5" width="6.5" height="5.5" rx="1.5" />
        <rect x="28.75" y="45.5" width="6.5" height="5.5" rx="1.5" />
      </g>
      <rect x="37" y="37.5" width="6.5" height="13.5" rx="1.5" fill="#8cc8ff" />
    </svg>
  );
}
