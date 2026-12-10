"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Alert, RiskBand } from "@academic-risk-radar/shared-types";
import { AlertTriangle, X } from "lucide-react";

interface StudentProfileData {
  studentId: string;
  name?: string | null;
  cgpa?: number;
  attendance?: {
    attendanceRate: number;
    subjectBreakdown?: Array<{ courseId: string; percentage: number }>;
  };
  assessments?: {
    averageScoreRatio: number;
    records?: Array<{ courseId: string; percentage: number }>;
  };
}

interface StudentDetailModalProps {
  alert: Alert | null;
  onClose: () => void;
  onAcknowledge?: (alertId: string) => void;
  onLogAction?: (alert: Alert) => void;
  acknowledgingId?: string | null;
}

const barColor = (val: number, min: number) =>
  val >= min ? "#10B981" : val >= min - 15 ? "#D49A1F" : "#FF0000";

const BAND_BADGE: Record<RiskBand, { label: string; color: string; bg: string; border: string }> = {
  critical: { label: "Critical risk", color: "#FF0000", bg: "rgba(255, 0, 0, 0.12)", border: "#FF0000" },
  high: { label: "High risk", color: "#FF0000", bg: "rgba(255, 0, 0, 0.12)", border: "#FF0000" },
  moderate: { label: "Moderate risk", color: "#D49A1F", bg: "rgba(212, 154, 31, 0.15)", border: "rgba(212, 154, 31, 0.45)" },
  low: { label: "Low risk", color: "#10B981", bg: "rgba(16, 185, 129, 0.15)", border: "rgba(16, 185, 129, 0.45)" },
};

function MetricBar({ value, min }: { value: number | null; min: number }) {
  const pct = value !== null ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
      <div
        style={{
          position: "relative",
          flex: 1,
          height: "6px",
          borderRadius: "999px",
          background: "var(--border)",
        }}
      >
        {value !== null && (
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              borderRadius: "999px",
              background: barColor(pct, min),
            }}
          />
        )}
        <div
          title={`Minimum ${min}%`}
          style={{
            position: "absolute",
            top: "-4px",
            left: `${min}%`,
            width: "2px",
            height: "14px",
            background: "var(--text-muted)",
          }}
        />
      </div>
      <span
        style={{
          minWidth: "36px",
          textAlign: "right",
          fontWeight: 600,
          fontVariantNumeric: "tabular-nums",
          color: "var(--text)",
        }}
      >
        {value !== null ? `${value}%` : "—"}
      </span>
    </div>
  );
}

export function StudentDetailModal({
  alert,
  onClose,
  onAcknowledge,
  onLogAction,
  acknowledgingId,
}: StudentDetailModalProps) {
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [riskBand, setRiskBand] = useState<RiskBand | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!alert) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setRiskBand(null);
    Promise.all([
      fetch(`/api/v1/students/${alert.studentId}/profile`, { credentials: "include" }),
      fetch(`/api/v1/students/${alert.studentId}/risk`, { credentials: "include" }),
    ])
      .then(async ([profileRes, riskRes]) => {
        const profileData = await profileRes.json().catch(() => ({}));
        if (!profileRes.ok) {
          throw new Error(profileData.error || `Failed to load profile (HTTP ${profileRes.status})`);
        }
        const riskData = riskRes.ok ? await riskRes.json().catch(() => null) : null;
        if (!cancelled) {
          setProfile(profileData.profile ?? null);
          setRiskBand((riskData?.band as RiskBand | undefined) ?? null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load student data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [alert]);

  useEffect(() => {
    if (!alert) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [alert, onClose]);

  const subjectRows = useMemo(() => {
    const attMap = new Map<string, number>();
    for (const item of profile?.attendance?.subjectBreakdown ?? []) {
      attMap.set(item.courseId, item.percentage);
    }
    const assMap = new Map<string, { sum: number; count: number }>();
    for (const rec of profile?.assessments?.records ?? []) {
      const cur = assMap.get(rec.courseId) || { sum: 0, count: 0 };
      cur.sum += rec.percentage;
      cur.count += 1;
      assMap.set(rec.courseId, cur);
    }
    const courses = Array.from(new Set([...Array.from(attMap.keys()), ...Array.from(assMap.keys())])).sort();
    return courses.map((courseId) => {
      const att = attMap.get(courseId) ?? null;
      const ass = assMap.get(courseId);
      return {
        courseId,
        attendancePct: att,
        assessmentAvgPct: ass && ass.count > 0 ? Math.round(ass.sum / ass.count) : null,
      };
    });
  }, [profile]);

  if (!alert) return null;

  const studentName =
    profile?.name || (alert as Alert & { studentName?: string | null }).studentName || alert.studentId;
  const initials =
    studentName
      .split(/\s+/)
      .map((w) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "ST";

  const cgpa = profile?.cgpa ?? null;
  const overallAtt = profile?.attendance ? Math.round(profile.attendance.attendanceRate * 100) : null;
  const overallAss = profile?.assessments ? Math.round(profile.assessments.averageScoreRatio * 100) : null;

  const lowAttCount = subjectRows.filter((r) => r.attendancePct !== null && r.attendancePct < 75).length;
  const lowAssCount = subjectRows.filter((r) => r.assessmentAvgPct !== null && r.assessmentAvgPct < 40).length;
  const totalSubs = subjectRows.length;
  const bannerMessage =
    totalSubs > 0 && lowAttCount === totalSubs && lowAssCount === totalSubs
      ? `Attendance and assessment scores are low in all ${totalSubs} subjects`
      : totalSubs > 0 && (lowAttCount > 0 || lowAssCount > 0)
      ? `Low attendance in ${lowAttCount} and low assessment scores in ${lowAssCount} of ${totalSubs} subjects`
      : "Subjects meet minimum attendance and assessment thresholds";

  const isAck = alert.status === "acknowledged" || alert.status === "closed";
  const isSaving = acknowledgingId === alert._id;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Student details for ${studentName}`}
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        background: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(620px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          background: "var(--surface)",
          color: "var(--text)",
          border: "1px solid var(--border)",
          borderRadius: "12px",
          padding: "1.5rem",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", marginBottom: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                background: "var(--surface-2)",
                border: "1px solid var(--border)",
                color: "var(--accent, #2D5BA3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "0.95rem",
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 700, color: "var(--text)" }}>{studentName}</h3>
                {riskBand && (
                  <span
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      padding: "0.15rem 0.55rem",
                      borderRadius: "999px",
                      background: BAND_BADGE[riskBand].bg,
                      border: `1px solid ${BAND_BADGE[riskBand].border}`,
                      color: BAND_BADGE[riskBand].color,
                    }}
                  >
                    {BAND_BADGE[riskBand].label}
                  </span>
                )}
              </div>
              <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginTop: "0.15rem", fontVariantNumeric: "tabular-nums" }}>
                ID {alert.studentId}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close student details"
            style={{
              background: "transparent",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              padding: "0.45rem 0.6rem",
              cursor: "pointer",
              color: "var(--text-muted)",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            <X size={16} />
          </button>
        </div>

        {loading ? (
          <p style={{ fontSize: "0.875rem", color: "var(--text-muted)", padding: "1.5rem 0" }}>Loading student academic profile...</p>
        ) : error ? (
          <p style={{ fontSize: "0.875rem", color: "#FF0000", padding: "1rem 0" }}>{error}</p>
        ) : (
          <>
            {/* Alert Summary Banner */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.6rem",
                padding: "0.7rem 0.9rem",
                borderRadius: "8px",
                background: "rgba(255, 0, 0, 0.12)",
                border: "1px solid #FF0000",
                color: "#FF0000",
                fontSize: "0.8125rem",
                fontWeight: 600,
                marginBottom: "1rem",
              }}
            >
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span>{bannerMessage}</span>
            </div>

            {/* 3 KPI Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.75rem", marginBottom: "1.25rem" }}>
              <div style={{ padding: "0.85rem 1rem", borderRadius: "8px", background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Attendance</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0.2rem 0", color: overallAtt !== null ? barColor(overallAtt, 75) : "var(--text)", fontVariantNumeric: "tabular-nums" }}>
                  {overallAtt !== null ? `${overallAtt}%` : "—"}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {overallAtt !== null && overallAtt < 75 ? `${75 - overallAtt} points below 75%` : "Meets 75% target"}
                </div>
              </div>

              <div style={{ padding: "0.85rem 1rem", borderRadius: "8px", background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Assessment avg</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0.2rem 0", color: overallAss !== null ? barColor(overallAss, 40) : "var(--text)", fontVariantNumeric: "tabular-nums" }}>
                  {overallAss !== null ? `${overallAss}%` : "—"}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {overallAss !== null && overallAss < 40 ? `${40 - overallAss} points below 40%` : "Meets 40% minimum"}
                </div>
              </div>

              <div style={{ padding: "0.85rem 1rem", borderRadius: "8px", background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>CGPA</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0.2rem 0", color: "var(--text)", fontVariantNumeric: "tabular-nums" }}>
                  {cgpa !== null ? cgpa.toFixed(2) : "—"}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Out of 10</div>
              </div>
            </div>

            {/* Subjects Table */}
            <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--text)", marginBottom: "0.5rem" }}>Subjects</div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--text-muted)", textAlign: "left" }}>
                    <th style={{ padding: "0.45rem 0.5rem 0.45rem 0", fontWeight: 500, width: "90px" }}>Code</th>
                    <th style={{ padding: "0.45rem 0.75rem", fontWeight: 500 }}>Attendance</th>
                    <th style={{ padding: "0.45rem 0 0.45rem 0.75rem", fontWeight: 500 }}>Assessment</th>
                  </tr>
                </thead>
                <tbody>
                  {subjectRows.map((row) => (
                    <tr key={row.courseId} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.7rem 0.5rem 0.7rem 0", fontWeight: 700, color: "var(--text)" }}>{row.courseId}</td>
                      <td style={{ padding: "0.7rem 0.75rem" }}>
                        <MetricBar value={row.attendancePct} min={75} />
                      </td>
                      <td style={{ padding: "0.7rem 0 0.7rem 0.75rem" }}>
                        <MetricBar value={row.assessmentAvgPct} min={40} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.55rem" }}>
              The line on each bar marks the minimum
            </div>

            {/* Footer Actions */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem", marginTop: "1.25rem" }}>
              {onLogAction && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogAction(alert);
                  }}
                  style={{
                    padding: "0.5rem 1rem",
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    background: "var(--surface)",
                    color: "var(--text)",
                    fontSize: "0.875rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Log action
                </button>
              )}
              {onAcknowledge && (
                <button
                  type="button"
                  disabled={isAck || isSaving}
                  onClick={() => onAcknowledge(alert._id)}
                  style={{
                    padding: "0.5rem 1.1rem",
                    borderRadius: "8px",
                    border: "1px solid var(--text)",
                    background: isAck ? "var(--surface-2)" : "var(--text)",
                    color: isAck ? "var(--text-muted)" : "var(--surface)",
                    fontSize: "0.875rem",
                    fontWeight: 600,
                    cursor: isAck ? "not-allowed" : "pointer",
                    opacity: isSaving ? 0.6 : 1,
                  }}
                >
                  {isSaving ? "Saving..." : isAck ? "Acknowledged" : "Acknowledge alert"}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
