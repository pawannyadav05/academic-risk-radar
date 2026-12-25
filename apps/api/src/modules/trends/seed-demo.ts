import crypto from "crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import {
  Alert,
  AssessmentRecord,
  AssignmentSubmission,
  AttendanceRecord,
  AuditEntry,
  Intervention,
  LmsActivity,
  MentorAssignment,
  RiskModelVersion,
  RiskSnapshot,
  Student,
  User,
} from "@academic-risk-radar/shared-types";
import {
  AlertModel,
  AssessmentRecordModel,
  AssignmentSubmissionModel,
  AttendanceRecordModel,
  AuditEntryModel,
  InterventionModel,
  LmsActivityModel,
  MentorAssignmentModel,
  QuarantineModel,
  RiskModelVersionModel,
  RiskSnapshotModel,
  SectionModel,
  StudentModel,
  TeachingAssignmentModel,
  UserModel,
} from "../../db/schemas.js";
import {
  computeRiskSnapshot,
  DEFAULT_MODEL_VERSION,
  StudentScoringMetrics,
} from "@academic-risk-radar/scoring-engine";

/**
 * Deterministic Database Demo Seeding Script — Term 26271
 *
 * Seeds:
 * - Term 26271 (Active)
 * - 2 Sections: K1P2AQ, K1P2BR (30 students each = 60 students total)
 * - 4 Subjects per section: CSE310, INT331, PEA305, MTH302
 * - 6 Faculty (5-digit UIDs):
 *     21034..21037 (4 instructor-cum-mentors)
 *     21090 (HoD), 21099 (Dean)
 *   + ADM-001 (admin@radar.edu)
 * - 60 Students (12409901..12409960), CGPA strictly in [6.50, 9.00]
 * - 4 Quizzes per subject per student (60 * 4 * 4 = 960 assessment records)
 * - 4 Weeks of attendance, assignments, LMS activity, and multi-week RiskSnapshots
 */

export interface SeedDemoSummary {
  seeded: boolean;
  usersCount: number;
  studentsCount: number;
  mentorAssignmentsCount: number;
  attendanceRecordsCount: number;
  assessmentRecordsCount: number;
  assignmentSubmissionsCount: number;
  lmsActivitiesCount: number;
  riskSnapshotsCount: number;
  alertsCount: number;
  modelVersionsCount: number;
}

const TERM_ID = 26271;
const SECTIONS = ["K1P2AQ", "K1P2BR"] as const;
const SUBJECTS = ["CSE310", "INT331", "PEA305", "MTH302"] as const;

const FIRST_NAMES = [
  "Aarav", "Ananya", "Rohan", "Priya", "Vikram", "Isha", "Kabir", "Neha",
  "Aditya", "Riya", "Dev", "Sanya", "Arjun", "Diya", "Karan", "Meera",
  "Siddharth", "Pooja", "Nikhil", "Kavya", "Rahul", "Sneha", "Yash", "Tanvi",
  "Pranav", "Shreya", "Manav", "Aditi", "Harsh", "Nandini",
];

const LAST_NAMES = [
  "Sharma", "Verma", "Gupta", "Patel", "Singh", "Kumar", "Rao", "Joshi",
  "Mehta", "Nair", "Das", "Chopra", "Bhat", "Kulkarni", "Reddy", "Malhotra",
  "Iyer", "Sen", "Deshmukh", "Kapoor",
];

type RiskProfileTier = "low" | "moderate" | "high" | "critical";

function createPrng(seedVal: number) {
  let s = seedVal;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function tierForStudentIndex(index: number): RiskProfileTier {
  // Deterministic distribution across 60 students:
  // 30 low (50%), 15 moderate (25%), 10 high (16.7%), 5 critical (8.3%)
  const mod = index % 12;
  if (mod === 1) return "critical";
  if (mod === 3 || mod === 8) return "high";
  if (mod === 5 || mod === 9 || mod === 11) return "moderate";
  return "low";
}

function baseMetricsForTier(
  tier: RiskProfileTier,
  weekOffset: number,
  rand: () => number
): StudentScoringMetrics {
  // weekOffset: 0 = 3 weeks ago, 3 = current week
  const jitter = () => (rand() - 0.5) * 0.04;
  const deterioration = weekOffset * 0.04;

  switch (tier) {
    case "critical":
      return {
        attendanceRate: Math.max(0.32, 0.44 - deterioration * 0.6 + jitter()),
        assessmentAvg: Math.max(0.20, 0.30 - deterioration * 0.5 + jitter()),
        missingAssignmentsRatio: Math.min(0.95, 0.68 + weekOffset * 0.07),
        lmsEngagementRatio: Math.max(0.12, 0.24 - deterioration * 0.4),
        trendDeteriorationSignal: Math.min(1.0, 0.78 + weekOffset * 0.06),
      };
    case "high":
      return {
        attendanceRate: Math.max(0.52, 0.68 - deterioration * 0.8 + jitter()),
        assessmentAvg: Math.max(0.42, 0.56 - deterioration * 0.7 + jitter()),
        missingAssignmentsRatio: Math.min(0.6, 0.28 + weekOffset * 0.06),
        lmsEngagementRatio: Math.max(0.3, 0.52 - deterioration * 0.5),
        trendDeteriorationSignal: Math.min(0.85, 0.45 + weekOffset * 0.08),
      };
    case "moderate":
      return {
        attendanceRate: Math.min(0.84, Math.max(0.71, 0.77 + jitter())),
        assessmentAvg: Math.min(0.76, Math.max(0.61, 0.68 + jitter())),
        missingAssignmentsRatio: 0.15,
        lmsEngagementRatio: 0.68,
        trendDeteriorationSignal: 0.2,
      };
    case "low":
    default:
      return {
        attendanceRate: Math.min(0.98, Math.max(0.86, 0.91 + jitter())),
        assessmentAvg: Math.min(0.95, Math.max(0.78, 0.85 + jitter())),
        missingAssignmentsRatio: 0.0,
        lmsEngagementRatio: 0.9,
        trendDeteriorationSignal: 0.0,
      };
  }
}

function cgpaForTier(tier: RiskProfileTier, rand: () => number): number {
  let raw: number;
  switch (tier) {
    case "critical":
      raw = 6.52 + rand() * 0.35; // 6.52 - 6.87
      break;
    case "high":
      raw = 6.85 + rand() * 0.5; // 6.85 - 7.35
      break;
    case "moderate":
      raw = 7.35 + rand() * 0.65; // 7.35 - 8.00
      break;
    case "low":
    default:
      raw = 8.05 + rand() * 0.92; // 8.05 - 8.97
      break;
  }
  return Number(Math.min(9.0, Math.max(6.5, raw)).toFixed(2));
}

export async function seedDemoDatabase(customMongoUri?: string): Promise<SeedDemoSummary> {
  const mongoUri =
    customMongoUri ||
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    "mongodb://127.0.0.1:27017/academic_risk_radar";

  const shouldDisconnect = mongoose.connection.readyState === 0;
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
  }

  const rand = createPrng(26271);
  const passwordHash = bcrypt.hashSync("Password123!", bcrypt.genSaltSync(10));

  // 1. Institutional Faculty + Admin Accounts
  const staffUsers: User[] = [
    {
      _id: "21034",
      name: "Prof. Rajesh Iyer",
      email: "rajesh.21034@radar.edu",
      role: "instructor",
      passwordHash,
      departmentId: "CSE",
      sectionIds: ["K1P2AQ", "K1P2BR"],
      identityId: "21034",
      hodUid: "21090",
      deanUid: "21099",
    },
    {
      _id: "21035",
      name: "Dr. Meera Nambiar",
      email: "meera.21035@radar.edu",
      role: "instructor",
      passwordHash,
      departmentId: "CSE",
      sectionIds: ["K1P2AQ", "K1P2BR"],
      identityId: "21035",
      hodUid: "21090",
      deanUid: "21099",
    },
    {
      _id: "21036",
      name: "Prof. Vikram Kulkarni",
      email: "vikram.21036@radar.edu",
      role: "instructor",
      passwordHash,
      departmentId: "CSE",
      sectionIds: ["K1P2AQ", "K1P2BR"],
      identityId: "21036",
      hodUid: "21090",
      deanUid: "21099",
    },
    {
      _id: "21037",
      name: "Dr. Ananya Deshmukh",
      email: "ananya.21037@radar.edu",
      role: "instructor",
      passwordHash,
      departmentId: "CSE",
      sectionIds: ["K1P2AQ", "K1P2BR"],
      identityId: "21037",
      hodUid: "21090",
      deanUid: "21099",
    },
    {
      _id: "21090",
      name: "Dr. Sunita Rao",
      email: "hod.21090@radar.edu",
      role: "hod",
      passwordHash,
      departmentId: "CSE",
      sectionIds: ["K1P2AQ", "K1P2BR"],
      identityId: "21090",
      deanUid: "21099",
    },
    {
      _id: "21099",
      name: "Prof. Arvind Verma",
      email: "dean.21099@radar.edu",
      role: "dean",
      passwordHash,
      departmentId: "CSE",
      sectionIds: [],
      identityId: "21099",
    },
    {
      _id: "ADM-001",
      name: "System Administrator",
      email: "admin@radar.edu",
      role: "admin",
      passwordHash,
      departmentId: "ADMIN",
      sectionIds: [],
      identityId: "ADM-001",
    },
  ];

  // 2. Build 60 Students across K1P2AQ (30) and K1P2BR (30)
  const studentUsers: User[] = [];
  const demoStudents: Student[] = [];
  const demoMentorAssignments: MentorAssignment[] = [];
  const attendanceRecords: AttendanceRecord[] = [];
  const assessmentRecords: AssessmentRecord[] = [];
  const assignmentSubmissions: AssignmentSubmission[] = [];
  const lmsActivities: LmsActivity[] = [];
  const demoRiskSnapshots: RiskSnapshot[] = [];
  const demoAlerts: Alert[] = [];
  const demoInterventions: Intervention[] = [];

  const demoModelVersion: RiskModelVersion = { ...DEFAULT_MODEL_VERSION };
  const nowDate = new Date();
  const nowIso = nowDate.toISOString();

  for (let i = 0; i < 60; i++) {
    const studentId = String(12409901 + i);
    const sectionId = i < 30 ? SECTIONS[0] : SECTIONS[1];
    const mentorUid =
      i < 15 ? "21034" : i < 30 ? "21035" : i < 45 ? "21036" : "21037";

    const firstName = FIRST_NAMES[i % FIRST_NAMES.length];
    const lastName = LAST_NAMES[(i * 3 + Math.floor(i / 10)) % LAST_NAMES.length];
    const fullName = `${firstName} ${lastName}`;
    const email = `${studentId}@radar.edu`;
    const tier = tierForStudentIndex(i);
    const cgpa = cgpaForTier(tier, rand);

    studentUsers.push({
      _id: studentId,
      name: fullName,
      email,
      role: "student",
      passwordHash,
      departmentId: "CSE",
      sectionIds: [sectionId],
      identityId: studentId,
    });

    demoStudents.push({
      _id: studentId,
      name: fullName,
      enrolmentId: studentId,
      sectionIds: [sectionId],
      programme: "B.Tech Computer Science",
      cgpa,
    });

    demoMentorAssignments.push({
      studentId,
      mentorId: mentorUid,
      assignedFrom: "2026-08-01T00:00:00.000Z",
      assignedTo: null,
    });

    // Generate 4 weeks of snapshots + academic records across all 4 subjects
    let latestSnapshot: RiskSnapshot | null = null;

    for (let week = 0; week < 4; week++) {
      const weekDate = new Date(nowDate);
      weekDate.setDate(nowDate.getDate() - (3 - week) * 7);
      const weekIso = weekDate.toISOString();

      const metrics = baseMetricsForTier(tier, week, rand);

      for (let sIdx = 0; sIdx < SUBJECTS.length; sIdx++) {
        const courseId = SUBJECTS[sIdx];
        const quizNumber = week + 1;
        // Keep all seeded timestamps strictly in the past so live CSV uploads are always newest
        const subjectDate = new Date(
          weekDate.getTime() - (SUBJECTS.length - sIdx) * 60 * 60 * 1000
        ).toISOString();

        // Attendance record for this week & subject
        const pct = Math.round(
          Math.min(100, Math.max(30, metrics.attendanceRate * 100 + (rand() - 0.5) * 8))
        );
        attendanceRecords.push({
          studentId,
          sectionId,
          courseId,
          date: subjectDate,
          percentage: pct,
          status: pct >= 75 ? "present" : "absent",
          sourceRef: "term-26271-seed",
        });

        // Quiz assessment (Quiz 1..4 for every subject in both sections)
        const maxScore = 20;
        const quizRatio = Math.min(1.0, Math.max(0.2, metrics.assessmentAvg + (rand() - 0.5) * 0.1));
        const score = Math.round(quizRatio * maxScore);
        assessmentRecords.push({
          studentId,
          courseId,
          type: `Quiz ${quizNumber}`,
          score,
          maxScore,
          date: subjectDate,
          sourceRef: "term-26271-seed",
        });

        // Assignment submission per subject/week
        const isMissing = rand() < metrics.missingAssignmentsRatio;
        assignmentSubmissions.push({
          studentId,
          courseId,
          assignmentId: `${courseId}-ASG-${quizNumber}`,
          submittedAt: isMissing ? null : subjectDate,
          status: isMissing ? "missing" : rand() < 0.15 ? "late" : "submitted",
        });

        // LMS activity per subject/week
        lmsActivities.push({
          studentId,
          courseId,
          date: subjectDate,
          activityType: "video_lecture_watch",
          durationSec: Math.round(3600 * metrics.lmsEngagementRatio),
        });
      }

      const snap = computeRiskSnapshot(studentId, metrics, demoModelVersion, weekIso);
      demoRiskSnapshots.push(snap);
      latestSnapshot = snap;
    }

    // Create alerts for high & critical students on their latest snapshot
    if (latestSnapshot && (latestSnapshot.band === "high" || latestSnapshot.band === "critical")) {
      const alertId = `ALT-${studentId}`;
      const isEscalated = latestSnapshot.band === "critical" || i % 3 === 1;
      const createdHoursAgo = isEscalated ? 54 + (i % 18) : 12 + (i % 16);
      const createdAtDate = new Date(nowDate.getTime() - createdHoursAgo * 60 * 60 * 1000);
      const slaDeadlineDate = new Date(createdAtDate.getTime() + 48 * 60 * 60 * 1000);
      const escalatedAtDate = new Date(slaDeadlineDate.getTime() + ((i % 5) + 1) * 15 * 60 * 1000);

      demoAlerts.push({
        _id: alertId,
        studentId,
        mentorId: mentorUid,
        hodId: "21090",
        riskSnapshotId: latestSnapshot._id,
        status: isEscalated ? "escalated" : "open",
        createdAt: createdAtDate.toISOString(),
        acknowledgedAt: null,
        escalatedAt: isEscalated ? escalatedAtDate.toISOString() : null,
        slaDeadline: slaDeadlineDate.toISOString(),
        isOverdue: isEscalated,
      });

      if (i % 5 === 1 || i % 6 === 1) {
        const outcomeOptions: Array<"improved" | "stable" | null> = ["improved", "improved", "stable", null];
        const chosenOutcome = outcomeOptions[demoInterventions.length % outcomeOptions.length];
        const intCreatedAt = new Date(createdAtDate.getTime() + 18 * 60 * 60 * 1000).toISOString();
        demoInterventions.push({
          _id: `INT-${studentId}-01`,
          alertId,
          mentorId: mentorUid,
          action: "1-on-1 academic counseling session",
          notes: "Reviewed quiz trends and attendance recovery plan for Term 26271.",
          createdAt: intCreatedAt,
          followUpDate: new Date(nowDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          outcome: chosenOutcome,
          outcomeRecordedAt: chosenOutcome ? nowIso : null,
        });
      }
    }
  }

  const allUsers = [...staffUsers, ...studentUsers];

  // 3. Wipe all previous data cleanly so ONLY Term 26271 data is visible
  await Promise.all([
    UserModel.deleteMany({}),
    StudentModel.deleteMany({}),
    SectionModel.deleteMany({}),
    MentorAssignmentModel.deleteMany({}),
    TeachingAssignmentModel.deleteMany({}),
    AttendanceRecordModel.deleteMany({}),
    AssessmentRecordModel.deleteMany({}),
    AssignmentSubmissionModel.deleteMany({}),
    LmsActivityModel.deleteMany({}),
    RiskSnapshotModel.deleteMany({}),
    AlertModel.deleteMany({}),
    InterventionModel.deleteMany({}),
    RiskModelVersionModel.deleteMany({}),
    QuarantineModel.deleteMany({}),
    mongoose.connection.collection("terms").deleteMany({}),
  ]);

  // 4. Insert Term 26271 & Sections
  const termsCollection = mongoose.connection.collection<{
    _id: string;
    termId: number;
    label: string;
    status: string;
    createdAt: string;
    createdBy: string;
  }>("terms");
  await termsCollection.deleteMany({});
  await termsCollection.insertOne({
    _id: crypto.randomUUID(),
    termId: TERM_ID,
    label: `Term ${TERM_ID}`,
    status: "active",
    createdAt: nowIso,
    createdBy: "ADM-001",
  });

  await SectionModel.insertMany([
    { _id: "K1P2AQ", termId: TERM_ID, subjectCodes: [...SUBJECTS] },
    { _id: "K1P2BR", termId: TERM_ID, subjectCodes: [...SUBJECTS] },
  ]);

  await TeachingAssignmentModel.insertMany([
    { instructorId: "21034", sectionId: "K1P2AQ", subjectCode: "CSE310", termId: TERM_ID },
    { instructorId: "21034", sectionId: "K1P2BR", subjectCode: "CSE310", termId: TERM_ID },
    { instructorId: "21035", sectionId: "K1P2AQ", subjectCode: "INT331", termId: TERM_ID },
    { instructorId: "21035", sectionId: "K1P2BR", subjectCode: "INT331", termId: TERM_ID },
    { instructorId: "21036", sectionId: "K1P2AQ", subjectCode: "PEA305", termId: TERM_ID },
    { instructorId: "21036", sectionId: "K1P2BR", subjectCode: "PEA305", termId: TERM_ID },
    { instructorId: "21037", sectionId: "K1P2AQ", subjectCode: "MTH302", termId: TERM_ID },
    { instructorId: "21037", sectionId: "K1P2BR", subjectCode: "MTH302", termId: TERM_ID },
  ]);

  // 5. Insert Users, Students, Academic Records, Snapshots, Alerts & Model Version
  await UserModel.insertMany(allUsers);
  await StudentModel.insertMany(demoStudents);
  await MentorAssignmentModel.insertMany(demoMentorAssignments);
  await AttendanceRecordModel.insertMany(attendanceRecords);
  await AssessmentRecordModel.insertMany(assessmentRecords);
  await AssignmentSubmissionModel.insertMany(assignmentSubmissions);
  await LmsActivityModel.insertMany(lmsActivities);
  await RiskSnapshotModel.insertMany(demoRiskSnapshots);
  if (demoAlerts.length > 0) {
    await AlertModel.insertMany(demoAlerts);
  }
  if (demoInterventions.length > 0) {
    await InterventionModel.insertMany(demoInterventions);
  }
  await RiskModelVersionModel.insertMany([demoModelVersion]);

  const auditEntry: AuditEntry = {
    actorId: "ADM-001",
    action: "DATABASE_DEMO_SEEDED",
    entityType: "Term",
    entityId: String(TERM_ID),
    before: null,
    after: {
      termId: TERM_ID,
      sections: [...SECTIONS],
      subjects: [...SUBJECTS],
      studentsCount: demoStudents.length,
      facultyCount: 6,
      assessmentsCount: assessmentRecords.length,
    },
    timestamp: nowIso,
  };
  await AuditEntryModel.create(auditEntry);

  if (shouldDisconnect) {
    await mongoose.disconnect();
  }

  return {
    seeded: true,
    usersCount: allUsers.length,
    studentsCount: demoStudents.length,
    mentorAssignmentsCount: demoMentorAssignments.length,
    attendanceRecordsCount: attendanceRecords.length,
    assessmentRecordsCount: assessmentRecords.length,
    assignmentSubmissionsCount: assignmentSubmissions.length,
    lmsActivitiesCount: lmsActivities.length,
    riskSnapshotsCount: demoRiskSnapshots.length,
    alertsCount: demoAlerts.length,
    modelVersionsCount: 1,
  };
}

// Direct CLI Execution (npm run seed:demo)
if (process.argv[1] && process.argv[1].endsWith("seed-demo.js")) {
  seedDemoDatabase()
    .then((summary) => {
      console.log("================================================================================");
      console.log(`✅ Academic Risk Radar — Term ${TERM_ID} Seeding Complete`);
      console.log("================================================================================");
      console.log("Seeded Faculty & Admin (Default Password: Password123!):");
      console.log("  • Instructor/Mentor 1: 21034 (rajesh.21034@radar.edu) — CSE310");
      console.log("  • Instructor/Mentor 2: 21035 (meera.21035@radar.edu)  — INT331");
      console.log("  • Instructor/Mentor 3: 21036 (vikram.21036@radar.edu) — PEA305");
      console.log("  • Instructor/Mentor 4: 21037 (ananya.21037@radar.edu) — MTH302");
      console.log("  • HoD:                 21090 (hod.21090@radar.edu)");
      console.log("  • Dean:                21099 (dean.21099@radar.edu)");
      console.log("  • Admin:               ADM-001 (admin@radar.edu)");
      console.log("--------------------------------------------------------------------------------");
      console.log(`Sections:              K1P2AQ (30) & K1P2BR (30) = ${summary.studentsCount} students`);
      console.log(`Assessments (4 Quiz):  ${summary.assessmentRecordsCount} records`);
      console.log(`Risk Snapshots:        ${summary.riskSnapshotsCount} (4 weeks x 60 students)`);
      console.log(`Alerts Generated:      ${summary.alertsCount}`);
      console.log("================================================================================");
      process.exit(0);
    })
    .catch((err) => {
      console.error("❌ Fatal Demo Seeding Error:", err);
      process.exit(1);
    });
}
