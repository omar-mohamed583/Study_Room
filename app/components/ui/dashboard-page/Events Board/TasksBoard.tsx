import { useCallback, useMemo } from "react";
import useStudyData from "~/context/studyDataContext";
import useGlobalContext from "~/context/globalContext";
import type { Task } from "~/types/taskType";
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
} from "../../../utils/dates";
import {
  focusMinutes,
  getTaskStatus,
  type TaskStatus,
} from "../../../utils/studyStatus";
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
import {
  searchFromLocation,
  useBoardFilters,
} from "../../../../hooks/useBoardFilters";

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

type Priority = Task["priority"];

type StatusFilter = "all" | "open" | "completed";
type PriorityFilter = "all" | Priority;
type DuePreset = "any" | "overdue" | "today" | "tomorrow" | "week" | "none";

type Filters = {
  search: string;
  status: StatusFilter;
  priority: PriorityFilter;
  duePreset: DuePreset;
  dueDate: string; // "YYYY-MM-DD", "" = not set
  createdPreset: CreatedPreset;
  createdDate: string; // same format as dueDate
};

const DEFAULT_FILTERS: Filters = {
  search: "",
  status: "all",
  priority: "all",
  duePreset: "any",
  dueDate: "",
  createdPreset: "any",
  createdDate: "",
};

const STATUS_OPTIONS: Option<StatusFilter>[] = [
  { value: "all", label: "All tasks" },
  { value: "open", label: "Not completed" },
  { value: "completed", label: "Completed" },
];

const PRIORITY_OPTIONS: Option<PriorityFilter>[] = [
  { value: "all", label: "All priorities" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const DUE_OPTIONS: Option<DuePreset>[] = [
  { value: "any", label: "Any time" },
  { value: "overdue", label: "Overdue" },
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "week", label: "Next 7 days" },
  { value: "none", label: "No due date" },
];

const COLUMNS: BoardColumn[] = [
  { label: "Title", className: "min-w-48" },
  { label: "Description", className: "min-w-56" },
  { label: "Subject" },
  { label: "Priority" },
  { label: "Due" },
  { label: "Status" },
  { label: "Time spent" },
  { label: "Created" },
];

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export default function TasksBoard({
  locationSearch,
  id = "board",
}: BoardProps) {
  const {
    tasks: { isLoading, isError, data },
  } = useStudyData();

  const { filters, update, reset, isFiltered } = useBoardFilters(
    DEFAULT_FILTERS,
    { search: searchFromLocation(locationSearch) },
  );

  const visibleTasks = useMemo(
    () => (data ?? []).filter((task) => matchesFilters(task, filters)),
    [data, filters],
  );

  const total = data?.length ?? 0;

  return (
    <section
      className="p-4 grid gap-5"
      id={id}
    >
      <BoardHeader
        title="Tasks"
        total={total}
        canReset={isFiltered}
        onReset={reset}
      />

      {total > 0 && (
        <TaskFilters
          filters={filters}
          onChange={update}
        />
      )}

      <BoardBody
        entity="tasks"
        columns={COLUMNS}
        total={total}
        shown={visibleTasks.length}
        isLoading={isLoading}
        isError={isError}
        onReset={reset}
      >
        {visibleTasks.map((task) => (
          <TaskRow
            key={task.documentId}
            task={task}
          />
        ))}
      </BoardBody>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Filters                                                                   */
/* -------------------------------------------------------------------------- */

function TaskFilters({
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
        placeholder="Search tasks"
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

      <Field label="Priority">
        <FilterSelect
          label="Priority"
          value={filters.priority}
          options={PRIORITY_OPTIONS}
          onChange={(priority) => onChange({ priority })}
        />
      </Field>

      {/* Picking a preset clears the specific date, and picking a date resets
          the preset, so the two never contradict each other. */}
      <Field label="Due">
        <FilterSelect
          label="Due"
          value={filters.duePreset}
          options={DUE_OPTIONS}
          onChange={(duePreset) => onChange({ duePreset, dueDate: "" })}
        />
      </Field>

      <DateFilter
        label="Due on"
        value={filters.dueDate}
        onChange={(dueDate) => onChange({ dueDate, duePreset: "any" })}
      />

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

function matchesFilters(task: Task, f: Filters): boolean {
  const query = f.search.trim().toLowerCase();
  if (query && !(task.title ?? "").toLowerCase().includes(query)) return false;

  if (f.status === "completed" && !task.completed) return false;
  if (f.status === "open" && task.completed) return false;

  if (f.priority !== "all" && task.priority !== f.priority) return false;

  const due = parseDate(task.dueDate);
  if (f.dueDate) {
    if (!due || toDateKey(due) !== f.dueDate) return false;
  } else if (!matchesDuePreset(task, due, f.duePreset)) {
    return false;
  }

  return matchesCreatedFilter(task.createdAt, f.createdPreset, f.createdDate);
}

function matchesDuePreset(
  task: Task,
  due: Date | null,
  preset: DuePreset,
): boolean {
  switch (preset) {
    case "any":
      return true;
    case "none":
      return !due;
    case "overdue":
      return getTaskStatus(task) === "overdue";
    default: {
      if (!due) return false;
      const diff = dayDiff(due);
      if (preset === "today") return diff === 0;
      if (preset === "tomorrow") return diff === 1;
      return diff >= 0 && diff <= 6; // "week": today plus the next 6 days
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Row + cells                                                               */
/* -------------------------------------------------------------------------- */

const PRIORITY_STYLES: Record<Priority, { label: string; badge: string }> = {
  high: {
    label: "High",
    badge: "text-rose-600 leading-[normal] in-[body.dark]:text-rose-300",
  },
  medium: {
    label: "Medium",
    badge: "text-amber-600 leading-[normal] in-[body.dark]:text-amber-300",
  },
  low: {
    label: "Low",
    badge: "text-sky-600 leading-[normal] in-[body.dark]:text-sky-300",
  },
};

const STATUS_STYLES: Record<TaskStatus, { label: string; badge: string }> = {
  completed: {
    label: "Completed",
    badge: "text-emerald-600 in-[body.dark]:text-emerald-300 leading-[normal]",
  },
  overdue: {
    label: "Overdue",
    badge: "text-rose-600 in-[body.dark]:text-rose-300 leading-[normal]",
  },
  pending: {
    label: "Pending",
    badge: "leading-[normal]",
  },
};

function TaskRow({ task }: { task: Task }) {
  const { setModal } = useGlobalContext();
  const status = getTaskStatus(task);
  const due = parseDate(task.dueDate);
  const showTime = !task.calendarAllDay;
  const openEditor = () => openTableRowEditor(setModal, "task", task);

  return (
    <tr
      tabIndex={0}
      aria-label={`Edit task ${task.title}`}
      onClick={openEditor}
      onKeyDown={(event) => activateTableRowOnKeyDown(event, openEditor)}
      className="cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-(--accent-100) in-[body.dark]:hover:bg-zinc-400/15"
    >
      <td
        className={`${TD} font-medium ${
          task.completed ? "text-muted-foreground line-through" : ""
        }`}
      >
        <span className="line-clamp-2">{task.title}</span>
      </td>

      <td className={`${TD} text-(--text-secondary)`}>
        <span className="block max-w-30 truncate">
          {task.description?.trim() || "—"}
        </span>
      </td>

      <td className={TD}>
        <SubjectCell subject={task.subject} />
      </td>

      <td className={TD}>
        <PriorityBadge priority={task.priority} />
      </td>

      <td
        className={`${TD} whitespace-nowrap ${
          status === "overdue"
            ? "text-rose-700 in-[body.dark]:text-rose-400"
            : ""
        }`}
        title={due ? formatFull(due, showTime) : undefined}
      >
        {formatDate(due, showTime)}
      </td>

      <td className={TD}>
        <StatusCell
          task={task}
          status={status}
        />
      </td>

      <td className={TD}>
        <TimeSpent task={task} />
      </td>

      <td
        className={`${TD} whitespace-nowrap text-muted-foreground`}
        title={formatFull(task.createdAt, true)}
      >
        {formatDate(task.createdAt)}
      </td>
    </tr>
  );
}

function PriorityBadge({ priority }: { priority: Priority }) {
  const style = PRIORITY_STYLES[priority] ?? PRIORITY_STYLES.low;
  return <span className={`${BADGE_BASE} ${style.badge}`}>{style.label}</span>;
}

function StatusCell({ task, status }: { task: Task; status: TaskStatus }) {
  const style = STATUS_STYLES[status];

  return (
    <div className="grid justify-items-start gap-1 **:leading-[normal]">
      <span className={`${BADGE_BASE} ${style.badge}`}>{style.label}</span>
      {status === "completed" && task.completedAt && (
        <span
          className="text-xs text-muted-foreground"
          title={formatFull(task.completedAt, true)}
        >
          {formatDate(task.completedAt)}
        </span>
      )}
    </div>
  );
}

function TimeSpent({ task }: { task: Task }) {
  const logged = focusMinutes(task.studySessions);
  const estimate = task.estimatedDuration || 0;

  if (!logged && !estimate) return <EmptyCell />;

  const percent =
    estimate > 0 ? Math.min(100, Math.round((logged / estimate) * 100)) : null;

  return (
    <ProgressCell
      value={formatMinutes(logged)}
      total={estimate ? formatMinutes(estimate) : "no estimate"}
      percent={percent}
    />
  );
}
