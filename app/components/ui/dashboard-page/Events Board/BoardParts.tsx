import type { ReactNode } from "react";
import { ClearFiltersButton, withViewTransition } from "./FilterControls";

export type BoardProps = {
  locationSearch?: string;
  id?: string;
};

export type BoardColumn = { label: string; className?: string };

export const BADGE_BASE =
  "inline-flex items-center gap-1.5 rounded-full text-xs font-medium whitespace-nowrap";

const TH =
  "px-4 py-3 text-left text-xs font-medium whitespace-nowrap text-(--text-secondary) border-b border-r border-[hsl(from_var(--text-primary)_h_s_l_/.12)] last:border-r-0 leading-[normal]";
export const TD =
  "px-4 py-3 align-middle border-b border-r leading-[normal] border-[hsl(from_var(--text-primary)_h_s_l_/.12)] last:border-r-0";

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/* -------------------------------------------------------------------------- */
/*  Header + body                                                             */
/* -------------------------------------------------------------------------- */

export function BoardHeader({
  title,
  total,
  canReset,
  onReset,
}: {
  title: string;
  total: number;
  canReset: boolean;
  onReset: () => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <h3 className="font-heading tracking-wide text-xl leading-[normal]">
        {title}
      </h3>

      {total > 0 && (
        <span className="rounded-full bg-zinc-400/80 in-[body.dark]:bg-zinc-400/40 aspect-square w-5 leading-[normal] grid place-content-center text-xs tabular-nums text-(--secondary-text)">
          {total}
        </span>
      )}

      {canReset && (
        <ClearFiltersButton
          onClick={withViewTransition(onReset)}
          className="ml-auto"
        />
      )}
    </div>
  );
}

/**
 * Picks what the board shows: skeleton, error, empty, no-match, or the table.
 * `children` are the <tr> rows.
 */
export function BoardBody({
  entity,
  columns,
  total,
  shown,
  isLoading,
  isError,
  onReset,
  children,
}: {
  entity: string;
  columns: BoardColumn[];
  total: number;
  shown: number;
  isLoading: boolean;
  isError: boolean;
  onReset: () => void;
  children: ReactNode;
}) {
  if (isLoading) return <BoardSkeleton />;

  if (isError) {
    return (
      <BoardMessage
        title={`Couldn't load your ${entity}`}
        hint="Check your connection and reload the page."
      />
    );
  }

  if (total === 0) {
    return (
      <BoardMessage
        title={`No ${entity} yet`}
        hint={`${capitalize(entity)} you create will show up here.`}
      />
    );
  }

  if (shown === 0) {
    return (
      <BoardMessage
        title={`No ${entity} match these filters`}
        hint="Try a different name or date, or clear the filters."
        action={<ClearFiltersButton onClick={onReset} />}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-400/30 in-[body.dark]:border-zinc-400/15 mt-3">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-zinc-400/30 in-[body.dark]:bg-zinc-400/15">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.label}
                  scope="col"
                  className={`${TH} ${column.className ?? ""}`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&>tr:last-child>td]:border-b-0">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Empty / loading states                                                    */
/* -------------------------------------------------------------------------- */

export function BoardSkeleton() {
  return (
    <div
      className="divide-y overflow-hidden rounded-xl border"
      aria-busy="true"
      aria-label="Loading"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          className="h-12 animate-pulse bg-muted/60"
        />
      ))}
    </div>
  );
}

function BoardMessage({
  title,
  hint,
  action,
}: {
  title: string;
  hint: string;
  action?: ReactNode;
}) {
  return (
    <div className="grid justify-items-center gap-1 rounded-xl border border-dashed px-4 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{hint}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Cells                                                                     */
/* -------------------------------------------------------------------------- */

export function EmptyCell() {
  return <span className="text-muted-foreground">—</span>;
}

/** "value / total" with an optional thin progress bar (percent 0–100). */
export function ProgressCell({
  value,
  total,
  percent,
}: {
  value: string;
  total?: string;
  percent?: number | null;
}) {
  return (
    <div className="grid min-w-28 gap-1">
      <span className="whitespace-nowrap tabular-nums">
        {value}
        {total && <span className="text-muted-foreground"> / {total}</span>}
      </span>
      {percent != null && (
        <div className="h-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}

/** Color dot, optional icon (plain text/emoji) and name. */
export function SubjectCell({
  subject,
}: {
  subject: { name: string; color?: string; icon?: string } | null | undefined;
}) {
  if (!subject) return <EmptyCell />;

  const icon = subject.icon?.trim();

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        className={`${subject.color?.trim()?.length ? "size-2.5" : ""} rounded-full`}
        style={{ backgroundColor: subject.color }}
        aria-hidden
      />
      {icon && <span aria-hidden>{icon}</span>}
      {subject.name}
    </span>
  );
}
