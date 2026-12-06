import type { Exam } from "~/types/examType";
import type { StudySession } from "~/types/studySessions";
import type { Task } from "~/types/taskType";
import { dayDiff, parseDate } from "./dates";

export type TaskStatus = "completed" | "overdue" | "pending";
export type ExamStatus = "today" | "upcoming" | "past";

/**
 * The few session fields used by task and exam statistics.
 */
export type SessionLike = Pick<
  StudySession,
  "sessionType" | "duration" | "startedAt" | "subject" | "task" | "exam"
>;

export function getTaskStatus(
  task: Pick<Task, "completed" | "dueDate" | "calendarAllDay">,
): TaskStatus {
  if (task.completed) return "completed";

  const due = parseDate(task.dueDate);
  if (!due) return "pending";

  // All-day tasks are overdue the day after; timed ones once the time passes.
  const overdue = task.calendarAllDay
    ? dayDiff(due) < 0
    : due.getTime() < Date.now();

  return overdue ? "overdue" : "pending";
}

export function getExamStatus(
  exam: Pick<Exam, "examDate" | "calendarAllDay">,
): ExamStatus {
  const date = parseDate(exam.examDate);
  if (!date) return "upcoming";

  // Same rule as tasks: all-day exams are past the day after, timed ones
  // once the time passes.
  const past = exam.calendarAllDay
    ? dayDiff(date) < 0
    : date.getTime() < Date.now();

  if (past) return "past";
  return dayDiff(date) === 0 ? "today" : "upcoming";
}

/** Focus sessions only (breaks don't count). */
export function isFocusSession(session: Pick<SessionLike, "sessionType">) {
  return session.sessionType === "focusTimer";
}

/** Session duration is stored in seconds. */
export function sessionMinutes(session: Pick<SessionLike, "duration">) {
  return (Number(session.duration) || 0) / 60;
}

export function focusMinutes(
  sessions:
    | readonly Pick<SessionLike, "sessionType" | "duration">[]
    | undefined,
): number {
  return (sessions ?? [])
    .filter(isFocusSession)
    .reduce((sum, session) => sum + sessionMinutes(session), 0);
}
