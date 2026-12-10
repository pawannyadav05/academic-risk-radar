"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, ChevronDown, ChevronUp } from "lucide-react";

interface UpcomingInterventionItem {
  _id: string;
  alertId: string;
  studentId?: string | null;
  studentName?: string | null;
  action: string;
  followUpDate?: string | null;
  status?: string;
}

interface UpcomingMeetingsPanelProps {
  refreshTrigger?: number;
}

export function UpcomingMeetingsPanel({ refreshTrigger = 0 }: UpcomingMeetingsPanelProps) {
  const [open, setOpen] = useState(false);
  const [meetings, setMeetings] = useState<UpcomingInterventionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMeetings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/interventions?limit=100", { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed to load upcoming meetings (HTTP ${res.status})`);

      const todayStr = new Date().toISOString().slice(0, 10);
      const list: UpcomingInterventionItem[] = Array.isArray(data.interventions) ? data.interventions : [];
      const upcoming = list
        .filter(
          (item) =>
            item.status !== "withdrawn" &&
            typeof item.followUpDate === "string" &&
            item.followUpDate.slice(0, 10) >= todayStr
        )
        .sort((a, b) => String(a.followUpDate).localeCompare(String(b.followUpDate)));

      setMeetings(upcoming);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load upcoming meetings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings, refreshTrigger]);

  return (
    <section
      aria-label="Upcoming mentor meetings"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
        marginBottom: "1rem",
        overflow: "hidden",
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        style={{
          width: "100%",
          padding: "0.75rem 1rem",
          background: "transparent",
          border: "none",
          borderBottom: open ? "1px solid var(--border)" : "none",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          cursor: "pointer",
          color: "var(--text)",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", fontWeight: 600 }}>
          <Calendar size={15} />
          <span>View Upcoming Meeting</span>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 600,
              padding: "0.1rem 0.5rem",
              borderRadius: "999px",
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              color: "var(--text-muted)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {meetings.length}
          </span>
        </span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {open && (
        <div style={{ padding: "0.75rem 1rem" }}>
          {loading ? (
            <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)", padding: "0.5rem 0" }}>
              Loading upcoming meetings...
            </div>
          ) : error ? (
            <div style={{ fontSize: "0.8125rem", color: "#DC2626", padding: "0.5rem 0" }}>{error}</div>
          ) : meetings.length === 0 ? (
            <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)", padding: "0.5rem 0" }}>
              No Upcoming Meeting
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--text-muted)", textAlign: "left" }}>
                    <th style={{ padding: "0.45rem 0.5rem 0.45rem 0", fontWeight: 600 }}>Student</th>
                    <th style={{ padding: "0.45rem 0.75rem", fontWeight: 600 }}>Action</th>
                    <th style={{ padding: "0.45rem 0 0.45rem 0.75rem", fontWeight: 600, textAlign: "right" }}>Meeting date</th>
                  </tr>
                </thead>
                <tbody>
                  {meetings.map((m) => (
                    <tr key={m._id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.6rem 0.5rem 0.6rem 0" }}>
                        <div style={{ fontWeight: 600, color: "var(--text)" }}>{m.studentName || m.studentId || "Student"}</div>
                        {m.studentId && (
                          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                            ID {m.studentId}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: "0.6rem 0.75rem", color: "var(--text-muted)" }}>{m.action}</td>
                      <td style={{ padding: "0.6rem 0 0.6rem 0.75rem", textAlign: "right", fontWeight: 600, color: "var(--text)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                        {m.followUpDate
                          ? new Date(m.followUpDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
