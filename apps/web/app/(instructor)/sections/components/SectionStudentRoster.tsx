"use client";

import React, { useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Eye, Minus } from "lucide-react";

export interface SectionStudentItem {
  studentId: string;
  name: string;
  enrolmentId: string;
  programme: string;
  cgpa: number | null;
  band: "low" | "moderate" | "high" | "critical" | null;
  attendanceDeficit: number | null;
  computedAt: string | null;
}

interface SectionStudentRosterProps {
  sectionId: string;
  students: SectionStudentItem[];
  loading: boolean;
  error: string | null;
}

const BAND_META: Record<string, { label: string; color: string; bg: string; Icon: React.ElementType }> = {
  critical: { label: "Urgent support", color: "var(--danger)", bg: "var(--danger-subtle)", Icon: AlertTriangle },
  high: { label: "Needs support", color: "var(--warning-text)", bg: "var(--watch-subtle)", Icon: AlertCircle },
  moderate: { label: "Watch", color: "var(--watch-text)", bg: "var(--watch-subtle)", Icon: Eye },
  low: { label: "Steady", color: "var(--steady)", bg: "var(--steady-subtle)", Icon: CheckCircle2 },
};

export function SectionStudentRoster({ sectionId, students, loading, error }: SectionStudentRosterProps) {
  const supportStudents = students.filter((s) => s.band === "high" || s.band === "critical");
  const [activeView, setActiveView] = useState<"support" | "all" | null>(null);

  const visibleStudents = activeView === "support" ? supportStudents : activeView === "all" ? students : [];
  const toggleView = (view: "support" | "all") => {
    setActiveView((prev) => (prev === view ? null : view));
  };

  return (
    <section
      aria-label={`Section ${sectionId} student roster`}
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
        marginBottom: "1.5rem",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "1rem 1.25rem",
          borderBottom: activeView !== null || loading || Boolean(error) || students.length === 0 ? "1px solid var(--border)" : "none",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: "0.9375rem", fontWeight: 600, color: "var(--text)" }}>
            Section student roster ({sectionId})
          </h3>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.8125rem", color: "var(--text-muted)" }}>
            {supportStudents.length} {supportStudents.length === 1 ? "student needs" : "students need"} academic support out of {students.length}.
          </p>
        </div>

        {students.length > 0 && (
          <div style={{ display: "inline-flex", gap: "0.35rem" }}>
            <button
              type="button"
              aria-expanded={activeView === "support"}
              onClick={() => toggleView("support")}
              disabled={supportStudents.length === 0}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                padding: "0.35rem 0.7rem",
                fontSize: "0.75rem",
                fontWeight: 600,
                borderRadius: "4px",
                border: "1px solid var(--border)",
                background: activeView === "support" ? "var(--surface-2)" : "transparent",
                color: supportStudents.length === 0 ? "var(--text-muted)" : "var(--text)",
                cursor: supportStudents.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              <span>Needs support ({supportStudents.length})</span>
              {activeView === "support" ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <button
              type="button"
              aria-expanded={activeView === "all"}
              onClick={() => toggleView("all")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                padding: "0.35rem 0.7rem",
                fontSize: "0.75rem",
                fontWeight: 600,
                borderRadius: "4px",
                border: "1px solid var(--border)",
                background: activeView === "all" ? "var(--surface-2)" : "transparent",
                color: "var(--text)",
                cursor: "pointer",
              }}
            >
              <span>All students ({students.length})</span>
              {activeView === "all" ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ padding: "1.25rem", fontSize: "0.8125rem", color: "var(--text-muted)" }}>
          Loading student roster for section {sectionId}...
        </div>
      ) : error ? (
        <div style={{ padding: "1.25rem", fontSize: "0.8125rem", color: "var(--danger)" }}>
          Could not load section roster: {error}. Refresh the page or try selecting the section again.
        </div>
      ) : students.length === 0 ? (
        <div style={{ padding: "1.25rem", fontSize: "0.8125rem", color: "var(--text-muted)" }}>
          No students are enrolled in section {sectionId} yet. Import term or section data to populate this roster.
        </div>
      ) : activeView === null ? null : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text-muted)" }}>
                <th style={{ padding: "0.65rem 1.25rem", textAlign: "left", fontWeight: 600, fontSize: "0.8125rem" }}>Student</th>
                <th style={{ padding: "0.65rem 1rem", textAlign: "left", fontWeight: 600, fontSize: "0.8125rem" }}>Programme</th>
                <th style={{ padding: "0.65rem 1rem", textAlign: "left", fontWeight: 600, fontSize: "0.8125rem" }}>Support band</th>
                <th style={{ padding: "0.65rem 1rem", textAlign: "right", fontWeight: 600, fontSize: "0.8125rem" }}>Attendance</th>
                <th style={{ padding: "0.65rem 1.25rem", textAlign: "right", fontWeight: 600, fontSize: "0.8125rem" }}>CGPA</th>
              </tr>
            </thead>
            <tbody>
              {visibleStudents.map((s) => {
                const meta = s.band ? BAND_META[s.band] : null;
                const Icon = meta ? meta.Icon : Minus;
                return (
                  <tr key={s.studentId} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "0.7rem 1.25rem" }}>
                      <div style={{ fontWeight: 600, color: "var(--text)" }}>{s.name}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                        {s.enrolmentId || s.studentId}
                      </div>
                    </td>
                    <td style={{ padding: "0.7rem 1rem", color: "var(--text-muted)" }}>{s.programme}</td>
                    <td style={{ padding: "0.7rem 1rem" }}>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          padding: "0.2rem 0.55rem",
                          borderRadius: "4px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          color: meta ? meta.color : "var(--text-muted)",
                          background: meta ? meta.bg : "var(--surface-2)",
                        }}
                      >
                        <Icon size={13} />
                        <span>{meta ? meta.label : "Not scored"}</span>
                      </span>
                    </td>
                    <td style={{ padding: "0.7rem 1rem", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                      {s.attendanceDeficit !== null
                        ? `${Math.max(0, Math.min(100, Math.round((1 - s.attendanceDeficit) * 100)))}%`
                        : "—"}
                    </td>
                    <td style={{ padding: "0.7rem 1.25rem", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                      {s.cgpa !== null ? s.cgpa.toFixed(2) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
