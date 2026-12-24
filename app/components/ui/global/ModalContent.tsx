import { useState, type SyntheticEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "~/api/api";
import { queryKeys } from "~/api/queryKeys";
import { controlClass } from "~/components/ui/dashboard-page/Create Event Form/FormParts";
import CreateEventForm from "~/components/ui/dashboard-page/Create Event Form/CreateEventForm";
import {
  EMPTY_EXAM_FORM,
  type ExamFormValues,
} from "~/components/ui/dashboard-page/Create Event Form/ExamForm";
import {
  EMPTY_SUBJECT_FORM,
  type SubjectFormValues,
} from "~/components/ui/dashboard-page/Create Event Form/SubjectForm";
import {
  EMPTY_TASK_FORM,
  toLocalInputValue,
  type TaskFormValues,
} from "~/lib/taskForm";
import useGlobalContext from "~/context/globalContext";
import type { Exam } from "~/types/examType";
import type { StudySession } from "~/types/studySessions";
import type { Subject } from "~/types/subjectTypes";
import type { Task } from "~/types/taskType";

type EntityType = "session" | "task" | "subject" | "exam";
type EntityState = Task | Subject | StudySession | Exam;

export default function ModalContent({
  type,
  state,
  onClose,
}: {
  type: EntityType;
  state: EntityState;
  onClose: () => void;
}) {
  if (type === "task") {
    const task = state as Task;
    return (
      <CreateEventForm
        type="tasks"
        recordId={task.documentId}
        initialValues={taskInitialValues(task)}
        onSaved={onClose}
        transformPayload={(payload) => ({
          ...(payload as Record<string, unknown>),
          completed: task.completed,
          completedAt: task.completedAt,
        })}
      />
    );
  }

  if (type === "exam") {
    const exam = state as Exam;
    return (
      <CreateEventForm
        type="exams"
        recordId={exam.documentId}
        initialValues={examInitialValues(exam)}
        onSaved={onClose}
        transformPayload={(payload) => ({
          ...(payload as Record<string, unknown>),
          description: (payload as Record<string, unknown>).description ?? "",
        })}
      />
    );
  }

  if (type === "subject") {
    const subject = state as Subject;
    return (
      <CreateEventForm
        type="subjects"
        recordId={subject.documentId}
        initialValues={subjectInitialValues(subject)}
        onSaved={onClose}
        transformPayload={(payload) => ({
          ...(payload as Record<string, unknown>),
          icon: (payload as Record<string, unknown>).icon ?? "",
        })}
      />
    );
  }

  return (
    <SessionEditForm
      session={state as StudySession}
      onSaved={onClose}
    />
  );
}

function taskInitialValues(task: Task): TaskFormValues {
  return {
    ...EMPTY_TASK_FORM,
    title: task.title ?? "",
    description: task.description ?? "",
    dueDate: task.dueDate
      ? toLocalFormValue(task.dueDate, !task.calendarAllDay)
      : "",
    calendarAllDay: task.calendarAllDay ?? false,
    priority: task.priority ?? "medium",
    estimatedDuration: String(task.estimatedDuration ?? 30),
    subjectId: task.subject?.documentId ?? "",
  };
}

function examInitialValues(exam: Exam): ExamFormValues {
  console.table({ exam, subject: exam.subject, type: typeof exam.subject });
  return {
    ...EMPTY_EXAM_FORM,
    title: exam.title ?? "",
    description: exam.description ?? "",
    examDate: exam.examDate
      ? toLocalFormValue(exam.examDate, !exam.calendarAllDay)
      : "",
    calendarAllDay: exam.calendarAllDay ?? false,
    subjectId: exam?.subject?.documentId,
  };
}

function subjectInitialValues(subject: Subject): SubjectFormValues {
  return {
    ...EMPTY_SUBJECT_FORM,
    name: subject.name ?? "",
    color: subject.color ?? EMPTY_SUBJECT_FORM.color,
    icon: subject.icon ?? "",
  };
}

type SessionValues = {
  sessionType: string;
  duration: string;
  startedAt: string;
  endedAt: string;
};

function SessionEditForm({
  session,
  onSaved,
}: {
  session: StudySession;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const { setToasts } = useGlobalContext();
  const [values, setValues] = useState<SessionValues>(() => ({
    sessionType: session.sessionType ?? "focusTimer",
    duration: String(session.duration ?? 0),
    startedAt: toDateTimeLocal(session.startedAt),
    endedAt: toDateTimeLocal(session.endedAt),
  }));
  const [formError, setFormError] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch(
        `/study-sessions/${encodeURIComponent(String(session.documentId ?? session.id))}`,
        {
          method: "PUT",
          body: JSON.stringify({
            data: {
              sessionType: values.sessionType,
              duration: Number(values.duration),
              startedAt: values.startedAt
                ? new Date(values.startedAt).toISOString()
                : null,
              endedAt: values.endedAt
                ? new Date(values.endedAt).toISOString()
                : null,
            },
          }),
        },
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.studySessions }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks }),
        queryClient.invalidateQueries({ queryKey: queryKeys.exams }),
        queryClient.invalidateQueries({ queryKey: queryKeys.subjects }),
      ]);
      setToasts((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          title: "Study session updated",
          description: "Your changes were saved.",
          icon: "success",
        },
      ]);
      onSaved();
    },
    onError: (error) => {
      setFormError(
        error instanceof Error
          ? error.message
          : "Couldn't update this session.",
      );
    },
  });

  const event = session.task ?? session.exam ?? session.subject;
  const eventLabel = event?.name ?? event?.title ?? "No linked event";

  function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!values.duration.trim() || !Number.isFinite(Number(values.duration))) {
      setFormError("Enter a valid duration in seconds.");
      return;
    }
    mutation.mutate();
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-4"
    >
      <label className="grid gap-1.5 text-sm text-(--text-secondary)">
        Session type
        <select
          className={controlClass(false)}
          value={values.sessionType}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              sessionType: event.target.value,
            }))
          }
        >
          <option value="focusTimer">Focus session</option>
          <option value="shortBreak">Short break</option>
          <option value="longBreak">Long break</option>
        </select>
      </label>

      <label className="grid gap-1.5 text-sm text-(--text-secondary)">
        Duration (seconds)
        <input
          className={controlClass(false)}
          type="number"
          min="0"
          step="1"
          readOnly
          value={values.duration}
        />
      </label>

      <label className="grid gap-1.5 text-sm text-(--text-secondary)">
        Started at
        <input
          className={controlClass(false)}
          type="datetime-local"
          readOnly
          value={values.startedAt}
        />
      </label>

      <label className="grid gap-1.5 text-sm text-(--text-secondary)">
        Ended at
        <input
          className={controlClass(false)}
          type="datetime-local"
          readOnly
          value={values.endedAt}
        />
      </label>

      <p className="text-sm text-(--text-secondary)">
        Linked event: {eventLabel}
      </p>

      {formError && (
        <p
          role="alert"
          className="text-sm text-destructive"
        >
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={mutation.isPending}
        className="rounded-lg bg-(--text-primary) px-4 py-2 text-sm font-medium text-(--contrast-text) disabled:opacity-60"
      >
        {mutation.isPending ? "Saving…" : "Save session"}
      </button>
    </form>
  );
}

function toDateTimeLocal(value: string | Date | null | undefined) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (number: number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toLocalFormValue(value: string | Date, withTime: boolean) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return toLocalInputValue(date, withTime);
}
