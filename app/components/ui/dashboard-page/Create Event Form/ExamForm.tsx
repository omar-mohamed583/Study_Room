import { TASK_LIMITS } from "~/lib/taskForm";

export const EXAM_LIMITS = {
  titleMax: TASK_LIMITS.titleMax,
  descriptionMax: TASK_LIMITS.descriptionMax,
};

export type ExamFormValues = {
  title: string;
  description: string;
  /** "YYYY-MM-DD" when all-day, otherwise local "YYYY-MM-DDTHH:mm". */
  examDate: string;
  calendarAllDay: boolean;
  subjectId: string | null;
};

export type ExamFormErrors = Partial<Record<keyof ExamFormValues, string>>;

export type NewExamPayload = {
  title: string;
  description?: string;
  examDate: string;
  calendarAllDay: boolean;
  subject: string | null;
};

export const EMPTY_EXAM_FORM: ExamFormValues = {
  title: "",
  description: "",
  examDate: "",
  calendarAllDay: false,
  subjectId: null,
};

export function validateExam(values: ExamFormValues): ExamFormErrors {
  const errors: ExamFormErrors = {};

  const title = values.title.trim();
  if (!title) errors.title = "Title is required.";
  else if (title.length > EXAM_LIMITS.titleMax) {
    errors.title = `Title must be ${EXAM_LIMITS.titleMax} characters or fewer.`;
  }

  if (values.description.trim().length > EXAM_LIMITS.descriptionMax) {
    errors.description = `Description must be ${EXAM_LIMITS.descriptionMax} characters or fewer.`;
  }

  if (!values.examDate) errors.examDate = "Pick the exam date.";
  else if (Number.isNaN(new Date(toLocalInput(values)).getTime())) {
    errors.examDate = "That date isn't valid.";
  }

  return errors;
}

export function toExamPayload(values: ExamFormValues): NewExamPayload {
  const description = values.description.trim();
  console.warn(values.subjectId ?? "no id")
  return {
    title: values.title.trim(),
    ...(description ? { description } : {}),
    examDate: new Date(toLocalInput(values)).toISOString(),
    calendarAllDay: values.calendarAllDay,
    subject: values.subjectId,
  };
}

/** All-day dates are local midnight; timed ones already carry their time. */
function toLocalInput(values: ExamFormValues): string {
  return values.calendarAllDay && values.examDate.length === 10
    ? `${values.examDate}T00:00`
    : values.examDate;
}
