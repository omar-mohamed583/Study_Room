import { useCallback, useMemo } from "react";
import useStudyData from "~/context/studyDataContext";
import useGlobalContext from "~/context/globalContext";
import type { Exam } from "~/types/examType";
import {
  activateTableRowOnKeyDown,
  openTableRowEditor,
} from "~/components/utils/tableRowEditor";
import {
  dayDiff,
  formatDate,
  formatFull,
  formatMinutes,
  matchesCreatedFilter,
  parseDate,
  toDateKey,
  type CreatedPreset,
} from "~/components/utils/dates";
import {
  getExamStatus,
  isFocusSession,
  sessionMinutes,
  type ExamStatus,
  type SessionLike,
} from "~/components/utils/studyStatus";
import {
  BADGE_BASE,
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

type StatusFilter = "all" | "upcoming" | "past";
type DatePreset = "any" | "today" | "tomorrow" | "week" | "month";
type TopicsFilter = "all" | "none" | "notStarted" | "inProgress" | "done";
type StudyFilter = "all" | "studied" | "notStudied";

type Filters = {
  search: string;
  status: StatusFilter;
  subject: string; // "all" | "none" | a subject documentId
  datePreset: DatePreset;
  examDate: string; // "YYYY-MM-DD", "" = not set
  topics: TopicsFilter;
  study: StudyFilter;
  createdPreset: CreatedPreset;
  createdDate: string;
};

const DEFAULT_FILTERS: Filters = {
  search: "",
  status: "all",
  subject: "all",
  datePreset: "any",
  examDate: "",
  topics: "all",
  study: "all",
  createdPreset: "any",
  createdDate: "",
};

const STATUS_OPTIONS: Option<StatusFilter>[] = [
  { value: "all", label: "All exams" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
];

const DATE_OPTIONS: Option<DatePreset>[] = [
  { value: "any", label: "Any time" },
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "week", label: "Next 7 days" },
  { value: "month", label: "Next 30 days" },
];

const TOPICS_OPTIONS: Option<TopicsFilter>[] = [
  { value: "all", label: "Any progress" },
  { value: "none", label: "No topics" },
  { value: "notStarted", label: "Not started" },
  { value: "inProgress", label: "In progress" },
  { value: "done", label: "All topics done" },
];

const STUDY_OPTIONS: Option<StudyFilter>[] = [
  { value: "all", label: "Any" },
  { value: "studied", label: "Has focus time" },
  { value: "notStudied", label: "No focus time" },
];

const COLUMNS: BoardColumn[] = [
  { label: "Title", className: "min-w-48" },
  { label: "Description", className: "min-w-56" },
  { label: "Subject" },
  { label: "Exam date" },
  { label: "Status" },
  { label: "Topics" },
  { label: "Study time" },
  { label: "Created" },
];

/** An exam plus everything derived from it, computed once per data change. */
type ExamRow = {
  exam: Exam;
  date: Date | null;
  status: ExamStatus;
  topicsDone: number;
  topicsTotal: number;
  minutes: number;
};

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export default function ExamsBoard({
  locationSearch,
  id = "exams-board",
}: BoardProps) {
  const {
    exams: { isLoading, isError, data },
    subjects,
    sessions,
  } = useStudyData();

  const { filters, update, reset, isFiltered } = useBoardFilters(
    DEFAULT_FILTERS,
    { search: searchFromLocation(locationSearch) },
  );

  const rows = useMemo(
    () => buildRows(data ?? [], sessions.data ?? []),
    [data, sessions.data],
  );

  const visibleRows = useMemo(
    () => rows.filter((row) => matchesFilters(row, filters)),
    [rows, filters],
  );

  const subjectOptions = useMemo<Option<string>[]>(
    () => [
      { value: "all", label: "All subjects" },
      { value: "none", label: "No subject" },
      ...(subjects.data ?? []).map((subject) => ({
        value: subject.documentId,
        label: subject.name,
      })),
    ],
    [subjects.data],
  );

  const total = rows.length;

  return (
    <section
      className="p-4 grid gap-5"
      id={id}
    >
      <BoardHeader
        title="Exams"
        total={total}
        canReset={isFiltered}
        onReset={reset}
      />

      {total > 0 && (
        <ExamFilters
          filters={filters}
          subjectOptions={subjectOptions}
          onChange={update}
        />
      )}

      <BoardBody
        entity="exams"
        columns={COLUMNS}
        total={total}
        shown={visibleRows.length}
        isLoading={isLoading}
        isError={isError}
        onReset={reset}
      >
        {visibleRows.map((row) => (
          <ExamTableRow
            key={row.exam.documentId}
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

function buildRows(exams: Exam[], sessions: readonly SessionLike[]): ExamRow[] {
  // Focus minutes per exam, from the sessions list (one pass).
  const minutesByExam = new Map<string, number>();
  for (const session of sessions) {
    const examId = session.exam?.documentId;
    if (!examId || !isFocusSession(session)) continue;
    minutesByExam.set(
      examId,
      (minutesByExam.get(examId) ?? 0) + sessionMinutes(session),
    );
  }

  return exams
    .map((exam): ExamRow => {
      const topics = exam.exam_topics ?? [];
      return {
        exam,
        date: parseDate(exam.examDate),
        status: getExamStatus(exam),
        topicsDone: topics.filter((topic) => topic.completed).length,
        topicsTotal: topics.length,
        minutes: minutesByExam.get(exam.documentId) ?? 0,
      };
    })
    .sort(compareRows);
}

/** Upcoming exams first (soonest on top), then past ones (latest on top). */
function compareRows(a: ExamRow, b: ExamRow): number {
  const aPast = a.status === "past";
  const bPast = b.status === "past";
  if (aPast !== bPast) return aPast ? 1 : -1;
  const diff = (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0);
  return aPast ? -diff : diff;
}

/* -------------------------------------------------------------------------- */
/*  Filters                                                                   */
/* -------------------------------------------------------------------------- */

function ExamFilters({
  filters,
  subjectOptions,
  onChange,
}: {
  filters: Filters;
  subjectOptions: Option<string>[];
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
        placeholder="Search exams"
        className="sm:col-span-2"
      />

      <Field label="Status">
        <FilterSelect
          label="Status"
          value={filters.status}
          options={STATUS_OPTIONS}
          onChange={(status) => onChange({ status })}
        />
      </Field>

      <Field label="Subject">
        <FilterSelect
          label="Subject"
          value={filters.subject}
          options={subjectOptions}
          onChange={(subject) => onChange({ subject })}
        />
      </Field>

      <Field label="Exam date">
        <FilterSelect
          label="Exam date"
          value={filters.datePreset}
          options={DATE_OPTIONS}
          onChange={(datePreset) => onChange({ datePreset, examDate: "" })}
        />
      </Field>

      <DateFilter
        label="Exam on"
        value={filters.examDate}
        onChange={(examDate) => onChange({ examDate, datePreset: "any" })}
      />

      <Field label="Topics">
        <FilterSelect
          label="Topics"
          value={filters.topics}
          options={TOPICS_OPTIONS}
          onChange={(topics) => onChange({ topics })}
        />
      </Field>

      <Field label="Study time">
        <FilterSelect
          label="Study time"
          value={filters.study}
          options={STUDY_OPTIONS}
          onChange={(study) => onChange({ study })}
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

function matchesFilters(row: ExamRow, f: Filters): boolean {
  const { exam, date, status, topicsDone, topicsTotal, minutes } = row;

  const query = f.search.trim().toLowerCase();
  if (query && !(exam.title ?? "").toLowerCase().includes(query)) return false;

  if (f.status === "upcoming" && status === "past") return false;
  if (f.status === "past" && status !== "past") return false;

  if (f.subject !== "all") {
    const subjects = exam.subject ?? [];
    const matches =
      f.subject === "none"
        ? subjects.length === 0
        : subjects.some((subject) => subject.documentId === f.subject);
    if (!matches) return false;
  }

  if (f.examDate) {
    if (!date || toDateKey(date) !== f.examDate) return false;
  } else if (!matchesDatePreset(date, f.datePreset)) {
    return false;
  }

  switch (f.topics) {
    case "none":
      if (topicsTotal !== 0) return false;
      break;
    case "notStarted":
      if (!(topicsTotal > 0 && topicsDone === 0)) return false;
      break;
    case "inProgress":
      if (!(topicsDone > 0 && topicsDone < topicsTotal)) return false;
      break;
    case "done":
      if (!(topicsTotal > 0 && topicsDone === topicsTotal)) return false;
      break;
  }

  if (f.study === "studied" && minutes <= 0) return false;
  if (f.study === "notStudied" && minutes > 0) return false;

  return matchesCreatedFilter(exam.createdAt, f.createdPreset, f.createdDate);
}

function matchesDatePreset(date: Date | null, preset: DatePreset): boolean {
  if (preset === "any") return true;
  if (!date) return false;
  const diff = dayDiff(date);
  if (preset === "today") return diff === 0;
  if (preset === "tomorrow") return diff === 1;
  if (preset === "week") return diff >= 0 && diff <= 6;
  return diff >= 0 && diff <= 29; // "month"
}

/* -------------------------------------------------------------------------- */
/*  Row + cells                                                               */
/* -------------------------------------------------------------------------- */

const STATUS_STYLES: Record<ExamStatus, { label: string; badge: string }> = {
  today: {
    label: "Today",
    badge: "text-amber-600 in-[body.dark]:text-amber-300 leading-[normal]",
  },
  upcoming: {
    label: "Upcoming",
    badge: "leading-[normal]",
  },
  past: {
    label: "Past",
    badge: "text-muted-foreground leading-[normal]",
  },
};

function ExamTableRow({ row }: { row: ExamRow }) {
  const { setModal } = useGlobalContext();
  const { exam, date, status, topicsDone, topicsTotal, minutes } = row;
  const showTime = !exam.calendarAllDay;
  const style = STATUS_STYLES[status];
  const subjects = exam.subject ?? [];
  const openEditor = () => openTableRowEditor(setModal, "exam", exam);

  return (
    <tr
      tabIndex={0}
      aria-label={`Edit exam ${exam.title}`}
      onClick={openEditor}
      onKeyDown={(event) => activateTableRowOnKeyDown(event, openEditor)}
      className="cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-(--accent-100) in-[body.dark]:hover:bg-zinc-400/15"
    >
      <td className={`${TD} font-medium`}>
        <span className="line-clamp-2">{exam.title}</span>
      </td>

      <td className={`${TD} text-(--text-secondary)`}>
        <span className="block max-w-30 truncate">
          {exam.description?.trim() || "—"}
        </span>
      </td>

      <td className={TD}>
        {subjects.length ? (
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {subjects.map((subject) => (
              <SubjectCell
                key={subject.documentId}
                subject={subject}
              />
            ))}
          </div>
        ) : (
          <EmptyCell />
        )}
      </td>

      <td
        className={`${TD} whitespace-nowrap`}
        title={date ? formatFull(date, showTime) : undefined}
      >
        {formatDate(date, showTime)}
      </td>

      <td className={TD}>
        <span className={`${BADGE_BASE} ${style.badge}`}>{style.label}</span>
      </td>

      <td className={TD}>
        {topicsTotal === 0 ? (
          <EmptyCell />
        ) : (
          <ProgressCell
            value={`${topicsDone}`}
            total={`${topicsTotal}`}
            percent={Math.round((topicsDone / topicsTotal) * 100)}
          />
        )}
      </td>

      <td className={`${TD} whitespace-nowrap tabular-nums`}>
        {minutes > 0 ? formatMinutes(minutes) : <EmptyCell />}
      </td>

      <td
        className={`${TD} whitespace-nowrap text-muted-foreground`}
        title={formatFull(exam.createdAt, true)}
      >
        {formatDate(exam.createdAt)}
      </td>
    </tr>
  );
}
