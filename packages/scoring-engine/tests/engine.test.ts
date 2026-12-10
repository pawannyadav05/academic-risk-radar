import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_MODEL_VERSION, computeRiskSnapshot, previewModelImpact } from "../src/engine.js";

test("Risk Scoring Engine — Determinism & Reproducibility", () => {
  const studentMetrics = {
    attendanceRate: 0.60,
    assessmentAvg: 0.55,
    missingAssignmentsRatio: 0.40,
    lmsEngagementRatio: 0.50,
    trendDeteriorationSignal: 0.70,
  };
  const fixedTimestamp = "2026-09-07T12:00:00.000Z";

  const snap1 = computeRiskSnapshot("STU001", studentMetrics, DEFAULT_MODEL_VERSION, fixedTimestamp);
  const snap2 = computeRiskSnapshot("STU001", studentMetrics, DEFAULT_MODEL_VERSION, fixedTimestamp);

  assert.deepEqual(snap1, snap2, "Repeated runs on identical inputs must produce byte-identical RiskSnapshot output");
});

test("Risk Scoring Engine — Ranked Factors & Contribution Sorting", () => {
  const studentMetrics = {
    attendanceRate: 0.20,             // high deficit (0.8 * 0.30 = 0.24)
    assessmentAvg: 0.90,              // low deficit (0.1 * 0.25 = 0.025)
    missingAssignmentsRatio: 0.80,    // high deficit (0.8 * 0.20 = 0.16)
    lmsEngagementRatio: 0.90,         // low deficit (0.1 * 0.10 = 0.01)
    trendDeteriorationSignal: 0.10,   // low deficit (0.1 * 0.15 = 0.015)
  };

  const snapshot = computeRiskSnapshot("STU002", studentMetrics, DEFAULT_MODEL_VERSION);

  assert.ok(snapshot.factors.length >= 3, "Snapshot must contain at least 3 ranked factors");
  for (let i = 0; i < snapshot.factors.length - 1; i++) {
    assert.ok(
      snapshot.factors[i].contribution >= snapshot.factors[i + 1].contribution,
      "Factors must be sorted descending by contribution"
    );
  }
  assert.equal(snapshot.factors[0].name, "attendance_deficit", "Top factor should be attendance_deficit");
});

test("Risk Scoring Engine — Band Threshold Boundaries", () => {
  const perfectStudent = {
    attendanceRate: 1.0,
    assessmentAvg: 1.0,
    missingAssignmentsRatio: 0.0,
    lmsEngagementRatio: 1.0,
    trendDeteriorationSignal: 0.0,
  };

  const criticalStudent = {
    attendanceRate: 0.0,
    assessmentAvg: 0.0,
    missingAssignmentsRatio: 1.0,
    lmsEngagementRatio: 0.0,
    trendDeteriorationSignal: 1.0,
  };

  const lowSnap = computeRiskSnapshot("STU_PERFECT", perfectStudent, DEFAULT_MODEL_VERSION);
  const critSnap = computeRiskSnapshot("STU_CRITICAL", criticalStudent, DEFAULT_MODEL_VERSION);

  assert.equal(lowSnap.band, "low", "Perfect metrics should produce 'low' risk band");
  assert.equal(critSnap.band, "critical", "Zero metrics should produce 'critical' risk band");

  // Exact mutually exclusive boundary checks: <=25 (low), 26-50 (moderate), 51-75 (high), >75 (critical)
  const makeScoreMetrics = (deficit: number) => ({
    attendanceRate: 1.0 - deficit,
    assessmentAvg: 1.0 - deficit,
    missingAssignmentsRatio: deficit,
    lmsEngagementRatio: 1.0 - deficit,
    trendDeteriorationSignal: deficit,
  });

  assert.equal(
    computeRiskSnapshot("STU_25", makeScoreMetrics(0.25), DEFAULT_MODEL_VERSION).band,
    "low",
    "Score of 25 (0.25) must resolve to 'low' (On track)"
  );
  assert.equal(
    computeRiskSnapshot("STU_26", makeScoreMetrics(0.26), DEFAULT_MODEL_VERSION).band,
    "moderate",
    "Score of 26 (0.26) must resolve to 'moderate' (Check-in)"
  );
  assert.equal(
    computeRiskSnapshot("STU_50", makeScoreMetrics(0.50), DEFAULT_MODEL_VERSION).band,
    "moderate",
    "Score of 50 (0.50) must resolve to 'moderate' (Check-in)"
  );
  assert.equal(
    computeRiskSnapshot("STU_51", makeScoreMetrics(0.51), DEFAULT_MODEL_VERSION).band,
    "high",
    "Score of 51 (0.51) must resolve to 'high' (Support)"
  );
  assert.equal(
    computeRiskSnapshot("STU_75", makeScoreMetrics(0.75), DEFAULT_MODEL_VERSION).band,
    "high",
    "Score of 75 (0.75) must resolve to 'high' (Support)"
  );
  assert.equal(
    computeRiskSnapshot("STU_76", makeScoreMetrics(0.76), DEFAULT_MODEL_VERSION).band,
    "critical",
    "Score of 76 (0.76) must resolve to 'critical' (Immediate)"
  );
});

test("Risk Scoring Engine — Preview Model Impact", () => {
  const students = [
    {
      studentId: "S1",
      metrics: { attendanceRate: 0.65, assessmentAvg: 0.60, missingAssignmentsRatio: 0.30, lmsEngagementRatio: 0.70, trendDeteriorationSignal: 0.40 },
    },
    {
      studentId: "S2",
      metrics: { attendanceRate: 0.90, assessmentAvg: 0.90, missingAssignmentsRatio: 0.10, lmsEngagementRatio: 0.90, trendDeteriorationSignal: 0.05 },
    },
  ];

  const modifiedVersion = {
    ...DEFAULT_MODEL_VERSION,
    version: "v2.0.0",
    thresholds: {
      low: 0.0,
      moderate: 0.10,
      high: 0.30,
      critical: 0.50,
    },
  };

  const previewResult = previewModelImpact(students, DEFAULT_MODEL_VERSION, modifiedVersion);

  assert.equal(previewResult.totalStudentsScored, 2);
  assert.ok(previewResult.changedBandCount >= 1, "Preview should accurately count students transitioning risk bands");
});
