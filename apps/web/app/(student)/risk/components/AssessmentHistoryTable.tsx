"use client";

import React, { useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";

export interface AssessmentRecordItem {
  courseId: string;
  type: string;
  score: number;
  maxScore: number;
  percentage: number;
  date: string;
}

interface AssessmentHistoryTableProps {
  records?: AssessmentRecordItem[];
  assessmentAvgPct: number;
}

function getStandingColor(percentage: number): string {
  if (percentage >= 75) return "#10B981";
  if (percentage >= 50) return "#D49A1F";
  return "#DC2626";
}

export function AssessmentHistoryTable({
  records = [],
  assessmentAvgPct,
}: AssessmentHistoryTableProps) {
  const [selectedSubject, setSelectedSubject] = useState<string>("");

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(records.map((r) => r.courseId).filter(Boolean)));
    return unique.sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (!selectedSubject) return [];
    return [...records]
      .filter((r) => r.courseId === selectedSubject)
      .sort((a, b) => {
        const timeA = a.date ? new Date(a.date).getTime() : 0;
        const timeB = b.date ? new Date(b.date).getTime() : 0;
        return timeB - timeA;
      });
  }, [records, selectedSubject]);

  const subjectSelect = (
    <select
      aria-label="Select subject for assignment marks"
      value={selectedSubject}
      onChange={(e) => setSelectedSubject(e.target.value)}
      style={{
        padding: "0.45rem 0.75rem",
        borderRadius: "4px",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        color: "var(--text)",
        fontSize: "0.875rem",
        fontWeight: 500,
        cursor: "pointer",
        minWidth: "180px",
      }}
    >
      <option value="">Select subject</option>
      {subjects.map((sub) => (
        <option key={sub} value={sub}>
          {sub}
        </option>
      ))}
    </select>
  );

  return (
    <section
      aria-label="Assignment Marks"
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
      <div
        style={{
          padding: "0.875rem 1.25rem",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
        }}
      >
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
          <ClipboardList size={15} strokeWidth={2} />
          Assignment Marks
        </span>
      </div>

      {/* Scrollable Subject Marks Body */}
      <div style={{ height: "230px", overflowY: "auto", padding: "0 1.25rem" }}>
        {records.length === 0 ? (
          <div style={{ padding: "2rem 0", textAlign: "center", fontSize: "0.8125rem", color: "var(--text-muted)" }}>
            No assessment marks uploaded yet for this term.
          </div>
        ) : (
          <>
            <div
              style={{
                padding: "0.75rem 0",
                borderBottom: "1px solid var(--border)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.75rem",
              }}
            >
              <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-muted)" }}>
                Subject
              </span>
              {subjectSelect}
            </div>
            {!selectedSubject ? (
              <div style={{ padding: "2.5rem 0", textAlign: "center", fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                Choose a subject above to view its assessment marks.
              </div>
            ) : (
              filteredRecords.map((rec, idx) => {
              const color = getStandingColor(rec.percentage);
              const dateLabel = rec.date
                ? new Date(rec.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                : "Recorded";

              return (
                <div
                  key={`${rec.courseId}-${rec.type}-${rec.date}-${idx}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1rem",
                    padding: "0.8rem 0",
                    borderBottom: idx < filteredRecords.length - 1 ? "1px solid var(--border)" : "none",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text)" }}>
                      {rec.type}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem", fontVariantNumeric: "tabular-nums" }}>
                      {dateLabel}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
                    <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text)" }}>
                      {rec.score} / {rec.maxScore}
                    </span>
                    <span
                      style={{
                        padding: "0.15rem 0.5rem",
                        borderRadius: "4px",
                        border: `1px solid ${color}`,
                        color,
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        minWidth: "46px",
                        textAlign: "center",
                      }}
                    >
                      {rec.percentage}%
                    </span>
                  </div>
                </div>
              );
              })
            )}
          </>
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
        <span style={{ fontWeight: 700, color: "var(--text)" }}>OVERALL ASSESSMENT MARKS</span>
        <span style={{ color: "var(--text)", fontWeight: 600 }}>{assessmentAvgPct}%</span>
      </div>
    </section>
  );
}
