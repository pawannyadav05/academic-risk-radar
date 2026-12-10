import React from "react";

export interface SlaTrendRow {
  week: string;
  high: number;
  critical: number;
}

interface HodSlaTrendTableProps {
  data: SlaTrendRow[];
}

export function HodSlaTrendTable({ data }: HodSlaTrendTableProps) {
  return (
    <div style={{ overflowX: "auto", width: "100%" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" }}>
        <thead>
          <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--border)", textAlign: "left", color: "var(--text-muted)" }}>
            <th style={{ padding: "0.6rem 0.75rem", fontWeight: 600 }}>Week</th>
            <th style={{ padding: "0.6rem 0.75rem", fontWeight: 600, textAlign: "right" }}>Needs support (High)</th>
            <th style={{ padding: "0.6rem 0.75rem", fontWeight: 600, textAlign: "right" }}>Urgent support (Critical)</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.week} style={{ borderBottom: "1px solid var(--border)", color: "var(--text)" }}>
              <td style={{ padding: "0.6rem 0.75rem", fontWeight: 500 }}>{row.week}</td>
              <td style={{ padding: "0.6rem 0.75rem", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{row.high}</td>
              <td style={{ padding: "0.6rem 0.75rem", textAlign: "right", fontVariantNumeric: "tabular-nums", color: row.critical > 0 ? "var(--danger)" : "var(--text)" }}>
                {row.critical}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
