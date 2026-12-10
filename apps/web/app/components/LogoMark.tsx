import React from "react";

interface LogoMarkProps {
  size?: number;
  variant?: "primary" | "inverted";
}

/**
 * Academic Risk Radar Logo Mark
 * Concentric radar rings with a shaded sweep wedge and target blip.
 */
export function LogoMark({ size = 32, variant = "primary" }: LogoMarkProps) {
  const isPrimary = variant === "primary";
  const ringColor = isPrimary ? "#D9772B" : "#FFFFFF";
  const wedgeFill = isPrimary ? "rgba(217, 119, 43, 0.28)" : "rgba(255, 255, 255, 0.26)";
  const blipColor = isPrimary ? "#E53935" : "#FFFFFF";

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        {/* Shaded radar sweep wedge (12 o'clock to 2 o'clock) */}
        <path d="M 16 16 L 16 3 A 13 13 0 0 1 27.26 9.5 Z" fill={wedgeFill} />
        {/* Outer, middle, and inner concentric rings */}
        <circle cx="16" cy="16" r="13" stroke={ringColor} strokeWidth="2.1" />
        <circle cx="16" cy="16" r="8.5" stroke={ringColor} strokeWidth="2" />
        <circle cx="16" cy="16" r="4" stroke={ringColor} strokeWidth="2" />
        {/* Radar sweep arm */}
        <line x1="16" y1="16" x2="27.26" y2="9.5" stroke={ringColor} strokeWidth="2" strokeLinecap="round" />
        {/* Target blip dot */}
        <circle cx="21.2" cy="9.2" r="2.6" fill={blipColor} />
      </svg>
    </div>
  );
}
