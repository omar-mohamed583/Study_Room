import { Link } from "react-router";
import type {
  Deadline,
  DeadlineKind,
  Priority,
  Urgency,
} from "~/types/deadlines";
import {
  formatDuration,
  formatTime,
  getDueStatus,
  pluralize,
} from "../../utils/deadlines";
import { MoveDown, MoveUp } from "lucide-react";

const URGENCY_STYLES: Record<Urgency, { tile: string; label: string }> = {
  overdue: {
    tile: "bg-rose-500 in-[.dark]:bg-rose-500/80",
    label: "stroke-white",
  },
  today: {
    tile: "bg-(--accent-200) in-[.dark]:bg-(--accent-200)/80",
    label: "stroke-white",
  },
  soon: {
    tile: "bg-(--accent-300) in-[.dark]:bg-(--accent-300)/80",
    label: "stroke-white",
  },
  later: {
    tile: "bg-zinc-500/80",
    label: "stroke-white",
  },
};

const KIND_STYLES: Record<
  DeadlineKind,
  { label: string; timePrefix: string; badge: string }
> = {
  task: {
    label: "Task",
    timePrefix: "Due",
    badge:
      "bg-purple-400/15 text-purple-700 border-current/50 border dark:text-purple-300",
  },
  exam: {
    label: "Exam",
    timePrefix: "Starts",
    badge:
      "bg-blue-400/15 text-blue-700 border-current/50 border dark:text-blue-300",
  },
};

const PRIORITY_DOT: Record<Priority, string> = {
  low: "bg-green-400",
  medium: "bg-yellow-400",
  high: "bg-red-500",
};

export default function DeadlineItem({ deadline }: { deadline: Deadline }) {
  const { kind, title, subject, date, href, priority, duration, topicsCount } =
    deadline;

  const status = getDueStatus(date);
  const urgency = URGENCY_STYLES[status.urgency];
  const kindStyle = KIND_STYLES[kind];

  return (
    <Link
      to={href}
      className="group flex items-center gap-3 px-4 py-3.5 transition-colors duration-300 hover:bg-(--stripping-color)/60 focus-visible:bg-(--stripping-color)/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--accent-100) sm:gap-4 sm:px-5 rounded-xl"
    >
      {/* priority SVG */}
      <div
        className={`grid size-12 shrink-0 place-content-center gap-1 rounded-[50%] ${urgency.tile} text-white`}
      >
        {status.urgency === "overdue" || status.urgency === "today" ? (
          <MoveUp strokeWidth={2} />
        ) : (
          <MoveDown strokeWidth={2} />
        )}
      </div>

      {/* Subject, title, details */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-(--text-secondary) capitalize tracking-wide font-medium [font-size:var(--sm-text)]">
            {subject ? subject : "No subject"}
          </span>
        </div>

        <h3 className="mt-0.5 truncate text-base font-semibold capitalize">
          {title}
        </h3>

        <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-(--text-secondary) text-[11px] font-">
          <li>
            {kindStyle.timePrefix} {formatTime(date)}
          </li>
          <li>{duration ? `Est. ${formatDuration(duration)}` : "Est —"}</li>
          {kind === "exam" && (
            <li>
              {topicsCount ? pluralize(topicsCount, "topic") : "topics —"}
            </li>
          )}
          {
            <li className="flex items-center content-center flex-wrap gap-1">
              {priority ? (
                <>
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full mb-[2px] ${PRIORITY_DOT[priority]}`}
                  />
                  <span>
                    <span className="capitalize">{priority}</span> priority
                  </span>
                </>
              ) : (
                "no priority"
              )}
            </li>
          }
          <li
            className={`shrink-0 rounded-full px-1.75 py-[0.09rem] font- ${kindStyle.badge} items-center leading-[normal]`}
          >
            {kindStyle.label}
          </li>
        </ul>
      </div>

      {/* Relative status */}
      <div className="flex shrink-0 items-center gap-1.5">
        <span
          className={`text-sm font-medium whitespace-nowrap text-(--text-secondary) ${urgency.label}`}
        >
          {status.label}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="hidden text-(--text-secondary) transition-colors group-hover:text-(--text-primary) sm:block"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </div>
    </Link>
  );
}
