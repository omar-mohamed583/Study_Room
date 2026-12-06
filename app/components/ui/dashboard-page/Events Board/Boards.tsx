import {
  Activity,
  Suspense,
  lazy,
  useState,
  type ComponentType,
  type KeyboardEvent,
} from "react";
import { BoardSkeleton, type BoardProps } from "./BoardParts";

export type BoardType = "tasks" | "exams" | "subjects";

const BOARDS: Record<
  BoardType,
  { label: string; Board: ComponentType<BoardProps> }
> = {
  tasks: { label: "Tasks", Board: lazy(() => import("./TasksBoard")) },
  exams: { label: "Exams", Board: lazy(() => import("./ExamsBoard")) },
  subjects: {
    label: "Subjects",
    Board: lazy(() => import("./SubjectsBoard")),
  },
};

const TYPES = Object.keys(BOARDS) as BoardType[];

type BoardsProps = {
  type?: "all" | BoardType;
  locationSearch?: string;
};

export default function Boards({ type = "all", locationSearch }: BoardsProps) {
  if (type === "all") return <TabbedBoards locationSearch={locationSearch} />;

  return (
    <BoardFor
      type={type}
      locationSearch={locationSearch}
    />
  );
}

function BoardFor({
  type,
  locationSearch,
}: {
  type: BoardType;
  locationSearch?: string;
}) {
  const { Board } = BOARDS[type];
  return (
    <Suspense
      fallback={
        <div className="p-4">
          <BoardSkeleton />
        </div>
      }
    >
      <Board locationSearch={locationSearch} />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tabs                                                                      */
/* -------------------------------------------------------------------------- */

const tabId = (type: BoardType) => `boards-tab-${type}`;
const panelId = (type: BoardType) => `boards-panel-${type}`;

const TAB_BASE =
  "h-8 rounded-lg border border-[hsl(from_var(--text-primary)_h_s_l_/.2)] px-3 text-sm leading-[normal] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";
const TAB_ACTIVE = "bg-zinc-400/30 in-[body.dark]:bg-zinc-400/15 font-medium";
const TAB_IDLE =
  "bg-background text-foreground hover:bg-zinc-400/80 in-[.dark]:hover:bg-zinc-400/10";

function TabbedBoards({ locationSearch }: { locationSearch?: string }) {
  const [active, setActive] = useState<BoardType>(TYPES[0]);

  const [opened, setOpened] = useState<ReadonlySet<BoardType>>(
    () => new Set([TYPES[0]]),
  );

  function select(next: BoardType) {
    setActive(next);
    setOpened((prev) => (prev.has(next) ? prev : new Set(prev).add(next)));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = TYPES.indexOf(active);
    let next = -1;
    if (event.key === "ArrowRight") next = (index + 1) % TYPES.length;
    if (event.key === "ArrowLeft")
      next = (index - 1 + TYPES.length) % TYPES.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = TYPES.length - 1;
    if (next < 0) return;

    event.preventDefault();
    select(TYPES[next]);
    document.getElementById(tabId(TYPES[next]))?.focus();
  }

  return (
    <div className="grid gap-2">
      <div
        role="tablist"
        aria-label="Boards"
        onKeyDown={onKeyDown}
        className="flex flex-wrap gap-2 px-4 pt-4"
      >
        {TYPES.map((type) => {
          const isActive = type === active;
          return (
            <button
              key={type}
              id={tabId(type)}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={opened.has(type) ? panelId(type) : undefined}
              tabIndex={isActive ? 0 : -1}
              onClick={() => select(type)}
              className={`${TAB_BASE} ${isActive ? TAB_ACTIVE : TAB_IDLE}`}
            >
              {BOARDS[type].label}
            </button>
          );
        })}
      </div>

      {TYPES.filter((type) => opened.has(type)).map((type) => (
        <Activity
          key={type}
          mode={type === active ? "visible" : "hidden"}
        >
          <div
            role="tabpanel"
            id={panelId(type)}
            aria-labelledby={tabId(type)}
          >
            <BoardFor
              type={type}
              locationSearch={locationSearch}
            />
          </div>
        </Activity>
      ))}
    </div>
  );
}
