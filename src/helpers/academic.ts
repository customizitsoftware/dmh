import { rest, rpc } from "./supabaseAuth";

export type Programme = {
  id: string;
  title: string;
  description: string | null;
  handbook: string | null;
  attendance_window_minutes: number;
  is_published: boolean;
  created_at: string;
};

export type DayType = "training" | "prayer" | "mentor_meeting" | "assessment" | "graduation";

export const DAY_TYPES: { value: DayType; label: string }[] = [
  { value: "training", label: "Training (live class)" },
  { value: "prayer", label: "Fasting and corporate prayer" },
  { value: "mentor_meeting", label: "Mentor meeting" },
  { value: "assessment", label: "Final assessment" },
  { value: "graduation", label: "Graduation" },
];

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function dayTypeLabel(t: string): string {
  return DAY_TYPES.find((d) => d.value === t)?.label ?? t;
}

export type AttendanceStatus = "present" | "absent" | "excused";

export type AttendanceRow = {
  id: string;
  lesson_id: string;
  student_id: string;
  status: AttendanceStatus;
  joined_at: string | null;
  marked_by: string | null;
  marked_at: string | null;
  note: string | null;
};

/** Attendance points out of 20: attended / required (excused days are left out) x 20. */
export function attendancePoints(present: number, absent: number): { pct: number; points: number } {
  const required = present + absent;
  if (required === 0) return { pct: 0, points: 0 };
  const pct = (present / required) * 100;
  return { pct: Math.round(pct), points: Math.round((present / required) * 20 * 10) / 10 };
}

export type Lesson = {
  id: string;
  programme_id: string;
  day_number: number;
  title: string;
  intro: string | null;
  content: string | null;
  scriptures: string | null;
  key_takeaways: string | null;
  reflection_questions: string | null;
  practical_assignment: string | null;
  video_url: string | null;
  is_published: boolean;
  week_number: number | null;
  weekday: string | null;
  day_type: DayType;
  live_link: string | null;
  session_at: string | null;
  attendance_required: boolean;
};

export type Assessment = {
  id: string;
  programme_id: string;
  title: string;
  instructions: string | null;
  due_at: string | null;
  max_score: number;
  allow_file_upload: boolean;
  is_published: boolean;
  results_released: boolean;
};

export type Grade = { score: number | null; feedback: string | null };

export type Submission = {
  id: string;
  assessment_id: string;
  student_id: string;
  response_text: string | null;
  file_path: string | null;
  status: "submitted" | "reviewed";
  submitted_at: string;
  submission_grades?: Grade | Grade[] | null;
};

export type Exam = {
  id: string;
  programme_id: string;
  title: string;
  instructions: string | null;
  duration_minutes: number;
  pass_mark: number;
  opens_at: string | null;
  closes_at: string | null;
  shuffle_questions: boolean;
  is_published: boolean;
  results_released: boolean;
};

export type ExamQuestion = { id: string; exam_id: string; position: number; question_text: string; options: string[]; marks: number };

export type ExamAttempt = {
  id: string;
  exam_id: string;
  student_id: string;
  started_at: string;
  submitted_at: string | null;
  answers: Record<string, number>;
  status: "in_progress" | "submitted";
};

export type ExamResult = {
  attempt_id: string;
  exam_id: string;
  student_id: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
};

export type StudentProfile = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: "super_admin" | "admin" | "mentor" | "student";
  status: "active" | "suspended";
};

/** PostgREST returns a one-to-one link as an object, but be safe if it is a list. */
export function firstOf<T>(x: T | T[] | null | undefined): T | null {
  if (!x) return null;
  return Array.isArray(x) ? (x[0] ?? null) : x;
}

export function fmtDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
}

/** Turns a stored date into the text a <input type="datetime-local"> wants. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(v: string): string | null {
  return v ? new Date(v).toISOString() : null;
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${sec}s`;
  return `${m}m ${sec}s`;
}

/** Milliseconds the server clock is ahead of this device's clock. */
export async function getServerOffset(): Promise<number> {
  try {
    const before = Date.now();
    const iso = await rpc<string>("server_time");
    const after = Date.now();
    return new Date(iso).getTime() - (before + after) / 2;
  } catch {
    return 0;
  }
}

export async function getActiveProgramme(): Promise<Programme | null> {
  const rows = await rest<Programme[]>(`/programmes?select=*&is_published=eq.true&limit=1`);
  return rows[0] ?? null;
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Same order every time for the same seed, so a refresh doesn't reshuffle an exam. */
export function seededShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rand = () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function letterGrade(pct: number): string {
  if (pct >= 70) return "A";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 45) return "D";
  return "F";
}
