import { useCallback, useMemo } from "react";
import useStudyData from "~/context/studyDataContext";
import useGlobalContext from "~/context/globalContext";
import type { Exam } from "~/types/examType";
import type { Subject } from "~/types/subjectTypes";
import type { Task } from "~/types/taskType";
import {
  activateTableRowOnKeyDown,
  openTableRowEditor,
} from "~/components/utils/tableRowEditor";
import {
  LOCALE,
  dayDiff,
  formatDate,
  formatFull,
  formatMinutes,
  matchesCreatedFilter,
  parseDate,
  type CreatedPreset,
} from "~/components/utils/dates";
import {
  getExamStatus,
  getTaskStatus,
  isFocusSession,
  sessionMinutes,
  type SessionLike,
} from "~/components/utils/studyStatus";
import {
  BoardBody,
  BoardHeader,
  EmptyCell,
  ProgressCell,
  SubjectCell,
  TD,
  type BoardColumn,
  type BoardProps,
} from "./BoardParts";
import {
  CREATED_OPTIONS,
  DateFilter,
  Field,
  FilterSelect,
  SearchField,
  type Option,
} from "./FilterControls";
import { searchFromLocation, useBoardFilters } from "~/hooks/useBoardFilters";

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

type TasksFilter = "all" | "open" | "done" | "none";
type OverdueFilter = "all" | "has" | "none";
type ExamsFilter = "all" | "upcoming" | "none";
type ActivityFilter = "all" | "week" | "month" | "inactive" | "never";

type Filters = {
  search: string;
  tasks: TasksFilter;
  overdue: OverdueFilter;
  exams: ExamsFilter;
  activity: ActivityFilter;
  createdPreset: CreatedPreset;
  createdDate: string; // "YYYY-MM-DD", "" = not set
};

const DEFAULT_FILTERS: Filters = {
  search: "",
  tasks: "all",
  overdue: "all",
  exams: "all",
  activity: "all",
  createdPreset: "any",
  createdDate: "",
};

const TASKS_OPTIONS: Option<TasksFilter>[] = [
  { value: "all", label: "Any tasks" },
  { value: "open", label: "Has open tasks" },
  { value: "done", label: "All tasks done" },
  { value: "none", label: "No tasks" },
];

const OVERDUE_OPTIONS: Option<OverdueFilter>[] = [
  { value: "all", label: "Any" },
  { value: "has", label: "Has overdue tasks" },
  { value: "none", label: "No overdue tasks" },
];

const EXAMS_OPTIONS: Option<ExamsFilter>[] = [
  { value: "all", label: "Any" },
  { value: "upcoming", label: "Has upcoming exam" },
  { value: "none", label: "No upcoming exam" },
];

const ACTIVITY_OPTIONS: Option<ActivityFilter>[] = [
  { value: "all", label: "Any time" },
  { value: "week", label: "Studied in last 7 days" },
  { value: "month", label: "Studied in last 30 days" },
  { value: "inactive", label: "Not studied in 30+ days" },
  { value: "never", label: "Never studied" },
];

const COLUMNS: BoardColumn[] = [
  { label: "Subject", className: "min-w-48" },
  { label: "Tasks" },
  { label: "Overdue" },
  { label: "Next exam" },
  { label: "Study time" },
  { label: "Last studied" },
  { label: "Created" },
];

type SubjectStats = {
  tasksTotal: number;
  tasksDone: number;
  tasksOverdue: number;
  upcomingExams: number;
  nextExam: Date | null;
  minutes: number;
  weekMinutes: number;
  lastStudied: Date | null;
};

type SubjectRow = SubjectStats & { subject: Subject };

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export default function SubjectsBoard({
  locationSearch,
  id = "subjects-board",
}: BoardProps) {
  const { subjects, tasks, exams, sessions } = useStudyData();

  const { filters, update, reset, isFiltered } = useBoardFilters(
    DEFAULT_FILTERS,
    { search: searchFromLocation(locationSearch) },
  );

  const rows = useMemo(
    () =>
      buildRows(
        subjects.data ?? [],
        tasks.data ?? [],
        exams.data ?? [],
        sessions.data ?? [],
      ),
    [subjects.data, tasks.data, exams.data, sessions.data],
  );

  const visibleRows = useMemo(
    () => rows.filter((row) => matchesFilters(row, filters)),
    [rows, filters],
  );

  // The stats need all four lists, so the board waits for (and fails with) any.
  const queries = [subjects, tasks, exams, sessions];
  const isLoading = queries.some((query) => query.isLoading);
  const isError = queries.some((query) => query.isError);

  const total = rows.length;

  return (
    <section
      className="p-4 grid gap-5"
      id={id}
    >
      <BoardHeader
        title="Subjects"
        total={total}
        canReset={isFiltered}
        onReset={reset}
      />

      {total > 0 && (
        <SubjectFilters
          filters={filters}
          onChange={update}
        />
      )}

      <BoardBody
        entity="subjects"
        columns={COLUMNS}
        total={total}
        shown={visibleRows.length}
        isLoading={isLoading}
        isError={isError}
        onReset={reset}
      >
        {visibleRows.map((row) => (
          <SubjectTableRow
            key={row.subject.documentId}
            row={row}
          />
        ))}
      </BoardBody>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Data                                                                      */
/* -------------------------------------------------------------------------- */

const emptyStats = (): SubjectStats => ({
  tasksTotal: 0,
  tasksDone: 0,
  tasksOverdue: 0,
  upcomingExams: 0,
  nextExam: null,
  minutes: 0,
  weekMinutes: 0,
  lastStudied: null,
});

/**
 * A timer session stores exactly one of subject / task / exam, so the subject
 * of a task or exam session is looked up from the task and exam lists.
 */
function subjectIdsForSession(
  session: SessionLike,
  tasksById: Map<string, Task>,
  examsById: Map<string, Exam>,
): string[] {
  if (session.subject?.documentId) return [session.subject.documentId];

  const taskId = session.task?.documentId;
  if (taskId) {
    const subjectId = tasksById.get(taskId)?.subject?.documentId;
    return subjectId ? [subjectId] : [];
  }

  const examId = session.exam?.documentId;
  if (examId) {
    return (examsById.get(examId)?.subject ?? []).map(
      (subject) => subject.documentId,
    );
  }

  return [];
}

/** Every stat for every subject, from one pass over each list. */
function buildRows(
  subjects: Subject[],
  tasks: Task[],
  exams: Exam[],
  sessions: readonly SessionLike[],
): SubjectRow[] {
  const stats = new Map<string, SubjectStats>(
    subjects.map((subject) => [subject.documentId, emptyStats()]),
  );

  for (const task of tasks) {
    const stat = task.subject && stats.get(task.subject.documentId);
    if (!stat) continue;
    stat.tasksTotal++;
    const status = getTaskStatus(task);
    if (status === "completed") stat.tasksDone++;
    else if (status === "overdue") stat.tasksOverdue++;
  }

  for (const exam of exams) {
    if (getExamStatus(exam) === "past") continue;
    const date = parseDate(exam.examDate);
    for (const subject of exam.subject ?? []) {
      const stat = stats.get(subject.documentId);
      if (!stat) continue;
      stat.upcomingExams++;
      if (date && (!stat.nextExam || date < stat.nextExam)) {
        stat.nextExam = date;
      }
    }
  }

  const tasksById = new Map(tasks.map((task) => [task.documentId, task]));
  const examsById = new Map(exams.map((exam) => [exam.documentId, exam]));

  for (const session of sessions) {
    if (!isFocusSession(session)) continue;

    const minutes = sessionMinutes(session);
    const startedAt = parseDate(session.startedAt);
    const inLastWeek = !!startedAt && dayDiff(startedAt) >= -6;

    for (const subjectId of subjectIdsForSession(
      session,
      tasksById,
      examsById,
    )) {
      const stat = stats.get(subjectId);
      if (!stat) continue;
      stat.minutes += minutes;
      if (inLastWeek) stat.weekMinutes += minutes;
      if (startedAt && (!stat.lastStudied || startedAt > stat.lastStudied)) {
        stat.lastStudied = startedAt;
      }
    }
  }

  return subjects
    .map((subject) => ({
      subject,
      ...(stats.get(subject.documentId) ?? emptyStats()),
    }))
    .sort((a, b) => a.subject.name.localeCompare(b.subject.name, LOCALE));
}

/* -------------------------------------------------------------------------- */
/*  Filters                                                                   */
/* -------------------------------------------------------------------------- */

function SubjectFilters({
  filters,
  onChange,
}: {
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
}) {
  const onSearch = useCallback(
    (search: string) => onChange({ search }),
    [onChange],
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <SearchField
        value={filters.search}
        onSearch={onSearch}
        placeholder="Search subjects"
        className="sm:col-span-2"
      />

      <Field label="Tasks">
        <FilterSelect
          label="Tasks"
          value={filters.tasks}
          options={TASKS_OPTIONS}
          onChange={(tasks) => onChange({ tasks })}
        />
      </Field>

      <Field label="Overdue">
        <FilterSelect
          label="Overdue"
          value={filters.overdue}
          options={OVERDUE_OPTIONS}
          onChange={(overdue) => onChange({ overdue })}
        />
      </Field>

      <Field label="Exams">
        <FilterSelect
          label="Exams"
          value={filters.exams}
          options={EXAMS_OPTIONS}
          onChange={(exams) => onChange({ exams })}
        />
      </Field>

      <Field label="Study activity">
        <FilterSelect
          label="Study activity"
          value={filters.activity}
          options={ACTIVITY_OPTIONS}
          onChange={(activity) => onChange({ activity })}
        />
      </Field>

      <Field label="Created">
        <FilterSelect
          label="Created"
          value={filters.createdPreset}
          options={CREATED_OPTIONS}
          onChange={(createdPreset) =>
            onChange({ createdPreset, createdDate: "" })
          }
        />
      </Field>

      <DateFilter
        label="Created on"
        value={filters.createdDate}
        onChange={(createdDate) =>
          onChange({ createdDate, createdPreset: "any" })
        }
      />
    </div>
  );
}

function matchesFilters(row: SubjectRow, f: Filters): boolean {
  const query = f.search.trim().toLowerCase();
  if (query && !(row.subject.name ?? "").toLowerCase().includes(query)) {
    return false;
  }

  switch (f.tasks) {
    case "open":
      if (row.tasksTotal - row.tasksDone <= 0) return false;
      break;
    case "done":
      if (!(row.tasksTotal > 0 && row.tasksDone === row.tasksTotal))
        return false;
      break;
    case "none":
      if (row.tasksTotal !== 0) return false;
      break;
  }

  if (f.overdue === "has" && row.tasksOverdue === 0) return false;
  if (f.overdue === "none" && row.tasksOverdue > 0) return false;

  if (f.exams === "upcoming" && row.upcomingExams === 0) return false;
  if (f.exams === "none" && row.upcomingExams > 0) return false;

  if (f.activity !== "all") {
    const last = row.lastStudied;
    const diff = last ? dayDiff(last) : null;
    switch (f.activity) {
      case "never":
        if (last) return false;
        break;
      case "week":
        if (diff === null || diff < -6) return false;
        break;
      case "month":
        if (diff === null || diff < -29) return false;
        break;
      case "inactive":
        if (diff === null || diff >= -29) return false;
        break;
    }
  }

  return matchesCreatedFilter(
    row.subject.createdAt,
    f.createdPreset,
    f.createdDate,
  );
}

/* -------------------------------------------------------------------------- */
/*  Row + cells                                                               */
/* -------------------------------------------------------------------------- */

function SubjectTableRow({ row }: { row: SubjectRow }) {
  const { setModal } = useGlobalContext();
  const {
    subject,
    tasksTotal,
    tasksDone,
    tasksOverdue,
    nextExam,
    minutes,
    weekMinutes,
    lastStudied,
  } = row;
  const openEditor = () => openTableRowEditor(setModal, "subject", subject);

  return (
    <tr
      tabIndex={0}
      aria-label={`Edit subject ${subject.name}`}
      onClick={openEditor}
      onKeyDown={(event) => activateTableRowOnKeyDown(event, openEditor)}
      className="cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-(--accent-100) in-[body.dark]:hover:bg-zinc-400/15"
    >
      <td className={`${TD} font-medium`}>
        <SubjectCell subject={subject} />
      </td>

      <td className={TD}>
        {tasksTotal === 0 ? (
          <EmptyCell />
        ) : (
          <ProgressCell
            value={`${tasksDone}`}
            total={`${tasksTotal}`}
            percent={Math.round((tasksDone / tasksTotal) * 100)}
          />
        )}
      </td>

      <td
        className={`${TD} tabular-nums ${
          tasksOverdue > 0 ? "text-rose-600 in-[body.dark]:text-rose-300" : ""
        }`}
      >
        {tasksOverdue > 0 ? tasksOverdue : <EmptyCell />}
      </td>

      <td
        className={`${TD} whitespace-nowrap`}
        title={nextExam ? formatFull(nextExam, true) : undefined}
      >
        {nextExam ? formatDate(nextExam) : <EmptyCell />}
      </td>

      <td className={TD}>
        {minutes > 0 ? (
          <div className="grid gap-0.5 whitespace-nowrap tabular-nums">
            <span>{formatMinutes(minutes)}</span>
            <span className="text-xs text-muted-foreground">
              {formatMinutes(weekMinutes)} this week
            </span>
          </div>
        ) : (
          <EmptyCell />
        )}
      </td>

      <td
        className={`${TD} whitespace-nowrap`}
        title={lastStudied ? formatFull(lastStudied, true) : undefined}
      >
        {lastStudied ? formatDate(lastStudied) : <EmptyCell />}
      </td>

      <td
        className={`${TD} whitespace-nowrap text-muted-foreground`}
        title={formatFull(subject.createdAt, true)}
      >
        {formatDate(subject.createdAt)}
      </td>
    </tr>
  );
}
