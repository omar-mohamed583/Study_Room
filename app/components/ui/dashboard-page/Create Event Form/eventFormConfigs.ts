import { queryKeys } from "~/api/queryKeys";
import {
  EMPTY_TASK_FORM,
  TASK_LIMITS,
  toTaskPayload,
  validateTask,
  type TaskFormErrors,
  type TaskFormValues,
} from "~/lib/taskForm";
import { defineFormConfig } from "./useEventForm";
import {
  EMPTY_EXAM_FORM,
  EXAM_LIMITS,
  toExamPayload,
  validateExam,
  type ExamFormErrors,
  type ExamFormValues,
} from "./ExamForm";
import {
  EMPTY_SUBJECT_FORM,
  SUBJECT_LIMITS,
  toSubjectPayload,
  validateSubject,
  type SubjectFormErrors,
  type SubjectFormValues,
} from "./SubjectForm";

export type EventFormType = "tasks" | "exams" | "subjects";

export const EVENT_FORM_CONFIGS = {
  tasks: defineFormConfig<TaskFormValues, TaskFormErrors>({
    title: "New task",
    submitLabel: "Create task",
    noun: "task",
    toastTitle: "Task Created",
    endpoint: "/tasks",
    queryKey: queryKeys.tasks,
    fields: [
      {
        name: "title",
        label: "Title",
        kind: "text",
        placeholder: "e.g. Finish chapter 4 exercises",
        max: TASK_LIMITS.titleMax,
      },
      {
        name: "description",
        label: "Description",
        kind: "textarea",
        placeholder: "Add details, links or what ‘done’ looks like",
        max: TASK_LIMITS.descriptionMax,
        optional: true,
      },
      { name: "dueDate", label: "Date", kind: "datetime" },
      {
        name: "calendarAllDay",
        label: "All-day task",
        kind: "allDay",
        dateField: "dueDate",
      },
      { name: "priority", label: "Priority", kind: "priority" },
      { name: "estimatedDuration", label: "Estimated time", kind: "minutes" },
      { name: "subjectId", label: "Subject", kind: "subject" },
    ],
    empty: EMPTY_TASK_FORM,
    labelField: "title",
    validate: validateTask,
    toPayload: toTaskPayload,
  }),
  exams: defineFormConfig<ExamFormValues, ExamFormErrors>({
    title: "New exam",
    submitLabel: "Create exam",
    noun: "exam",
    toastTitle: "Exam Created",
    endpoint: "/exams",
    queryKey: queryKeys.exams,
    fields: [
      {
        name: "title",
        label: "Title",
        kind: "text",
        placeholder: "e.g. Biology final",
        max: EXAM_LIMITS.titleMax,
      },
      {
        name: "description",
        label: "Description",
        kind: "textarea",
        placeholder: "Add exam details",
        max: EXAM_LIMITS.descriptionMax,
        optional: true,
      },
      { name: "examDate", label: "Date", kind: "datetime" },
      {
        name: "calendarAllDay",
        label: "All-day exam",
        kind: "allDay",
        dateField: "examDate",
      },
      { name: "subjectIds", label: "Subjects", kind: "subjects" },
    ],
    empty: EMPTY_EXAM_FORM,
    labelField: "title",
    validate: validateExam,
    toPayload: toExamPayload,
    mapServerFields: (fields) => {
      if (!fields.subjectId) return fields;
      const { subjectId, ...rest } = fields;
      return { ...rest, subjectIds: subjectId };
    },
  }),
  subjects: defineFormConfig<SubjectFormValues, SubjectFormErrors>({
    title: "New subject",
    submitLabel: "Create subject",
    noun: "subject",
    toastTitle: "Subject Created",
    endpoint: "/subjects",
    queryKey: queryKeys.subjects,
    fields: [
      {
        name: "name",
        label: "Name",
        kind: "text",
        placeholder: "e.g. Biology",
        max: SUBJECT_LIMITS.nameMax,
      },
      {
        name: "icon",
        label: "Icon or emoji",
        kind: "text",
        placeholder: "e.g. 🧬",
        max: SUBJECT_LIMITS.iconMax,
        optional: true,
      },
      { name: "color", label: "Color", kind: "color" },
    ],
    empty: EMPTY_SUBJECT_FORM,
    labelField: "name",
    validate: validateSubject,
    toPayload: toSubjectPayload,
  }),
} satisfies Record<EventFormType, ReturnType<typeof defineFormConfig>>;
