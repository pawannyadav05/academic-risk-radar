"use client";

import React from "react";
import { BookOpen } from "lucide-react";

interface SubjectAttendanceCardProps {
  overallPct: number;
  cgpa?: string;
  section?: string;
  subjectBreakdown?: Array<{ courseId: string; percentage: number }>;
}

function getAttendanceColor(percentage: number): string {
  if (percentage >= 75) return "#10B981"; // 75 and above: green
  if (percentage >= 50) return "#D49A1F"; // 50 to 74: amber
  return "#DC2626"; // Below 50: red
}

function AttendanceRing({ percentage }: { percentage: number }) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const r = 22;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  const stroke = getAttendanceColor(clamped);

  return (
    <div style={{ position: "relative", width: "56px", height: "56px", flexShrink: 0 }}>
      <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--border)" strokeWidth="5" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 28 28)"
        />
      </svg>
      <span
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "0.75rem",
          fontWeight: 600,
          color: "var(--text)",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {clamped}%
      </span>
    </div>
  );
}

export function SubjectAttendanceCard({
  overallPct,
  cgpa = "—",
  section = "—",
  subjectBreakdown = [],
}: SubjectAttendanceCardProps) {
  return (
    <section
      aria-label="My Courses"
      style={{
        width: "100%",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "8px",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Static Header */}
      <div style={{ padding: "0.875rem 1.25rem", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center" }}>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            background: "var(--primary, #D9772B)",
            color: "#FFFFFF",
            padding: "0.3rem 0.85rem",
            borderRadius: "4px",
            fontSize: "0.875rem",
            fontWeight: 600,
          }}
        >
          <BookOpen size={15} strokeWidth={2} />
          My Courses
        </span>
      </div>

      {/* Scrollable Course List */}
      <div style={{ height: "230px", overflowY: "auto", padding: "0 1.25rem" }}>
        {subjectBreakdown.length > 0 ? (
          subjectBreakdown.map((item, idx) => {
            const deficit = 75 - item.percentage;
            const targetText =
              deficit > 0 ? `${deficit}% below 75% target` : "Meets 75% target";

            return (
              <div
                key={item.courseId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                  padding: "0.9rem 0",
                  borderBottom: idx < subjectBreakdown.length - 1 ? "1px solid var(--border)" : "none",
                }}
              >
                <AttendanceRing percentage={item.percentage} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "0.9375rem", fontWeight: 700, color: "var(--text)", lineHeight: 1.35 }}>
                    {item.courseId}
                  </div>
                  <div
                    style={{
                      fontSize: "0.8125rem",
                      color: "var(--text)",
                      fontWeight: 500,
                      marginTop: "0.15rem",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {targetText}
                  </div>
                  <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                    <strong style={{ color: "var(--text)", fontWeight: 600 }}>Section</strong> : {section}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div style={{ padding: "1.5rem 0", textAlign: "center", fontSize: "0.8125rem", color: "var(--text-muted)" }}>
            No course attendance records available yet.
          </div>
        )}
      </div>

      {/* Static Footer */}
      <div
        style={{
          padding: "0.75rem 1.25rem",
          borderTop: "1px solid var(--border)",
          background: "var(--surface)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "0.875rem",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div>
          <span style={{ fontWeight: 700, color: "var(--text)" }}>CGPA</span>
          <span style={{ color: "var(--text)", fontWeight: 600 }}> : {cgpa}</span>
        </div>
        <div>
          <span style={{ fontWeight: 700, color: "var(--text)" }}>ATTENDANCE</span>
          <span style={{ color: "var(--text)", fontWeight: 600 }}> : {overallPct}%</span>
        </div>
      </div>
    </section>
  );
}
