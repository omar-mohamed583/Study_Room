import {
  startTransition,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ChevronDown } from "@untitledui/icons";
import type { Key } from "react-aria-components";
import { Button } from "~/components/base/buttons/button";
import { Dropdown } from "~/components/base/dropdown/dropdown";
import { DatePickerField } from "~/components/ui/global/date picker/DatePicker";
import debounce from "~/utils/debounce";
import {
  normalizeDateKey,
  type CreatedPreset,
} from "~/components/utils/dates";

export type Option<T extends string> = { value: T; label: string };

export const CONTROL =
  "w-full rounded-lg border border-[hsl(from_var(--text-primary)_h_s_l_/.2)] in-[body.light]:bg-white/70 in-[body.dark]:bg-black/30 px-2.5 py-2 text-sm leading-[normal] text-foreground outline-none transition-colors duration-200 placeholder:text-(--text-secondary) focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

export const CREATED_OPTIONS: Option<CreatedPreset>[] = [
  { value: "any", label: "Any time" },
  { value: "today", label: "Today" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "Last 30 days" },
];

/** Runs `action` inside a view transition when the browser supports it. */
export function withViewTransition(action: () => void) {
  return () => {
    if (typeof document !== "undefined" && "startViewTransition" in document) {
      document.startViewTransition(action);
    } else {
      action();
    }
  };
}

export function ClearFiltersButton({
  onClick,
  className = "",
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-8 rounded-lg border border-[hsl(from_var(--text-primary)_h_s_l_/.2)] bg-background px-3 text-sm leading-[normal] text-foreground transition-colors hover:bg-zinc-400/80 in-[.dark]:hover:bg-zinc-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${className}`}
    >
      Clear filters
    </button>
  );
}

export function Field({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={`grid gap-1 text-xs text-(--text-secondary) ${className}`}
    >
      {label}
      {children}
    </label>
  );
}

export function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  const selected = options.find((option) => option.value === value);
  const selectedKeys = new Set<Key>([value]);

  return (
    <Dropdown.Root>
      <Button
        aria-label={label}
        size="md"
        color="secondary"
        iconTrailing={ChevronDown}
        className={`justify-between text-left font-normal ${CONTROL}`}
      >
        <span className="truncate">{selected?.label}</span>
      </Button>
      <Dropdown.Popover className="max-h-64 w-64">
        <Dropdown.Menu
          aria-label={label}
          selectionMode="single"
          selectedKeys={selectedKeys}
          onSelectionChange={(selection) => {
            if (selection === "all") return;
            const [key] = selection;
            const option = options.find((item) => item.value === String(key));
            if (!option) return;
            onChange(option.value);
          }}
        >
          {options.map((option) => (
            <Dropdown.Item
              key={option.value}
              id={option.value}
              textValue={option.label}
            >
              {option.label}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown.Root>
  );
}

/** Debounced search box. `onSearch` must be stable (use the hook's `update`). */
export function SearchField({
  value,
  onSearch,
  label = "Name",
  placeholder = "Search",
  className,
}: {
  value: string;
  onSearch: (value: string) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);

  const debouncedSearch = useMemo(
    () => debounce((next: string) => onSearch(next), 400),
    [onSearch],
  );

  // Keeps the box in sync when the filters are cleared from outside.
  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <Field
      label={label}
      className={className}
    >
      <input
        type="search"
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          debouncedSearch(e.target.value);
        }}
        placeholder={placeholder}
        className={CONTROL}
      />
    </Field>
  );
}

/**
 * Date filter. `value` is a local "YYYY-MM-DD" or "" (not set). The picker has
 * no clear action of its own, so a Clear link sits next to the label.
 */
export function DateFilter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (dateKey: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid gap-1 text-xs text-(--text-secondary)"
    >
      <div className="flex items-center justify-between leading-[normal]">
        <span>{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Clear
          </button>
        )}
      </div>
      <DatePickerField
        value={value || null}
        onChange={(picked) =>
          startTransition(() => onChange(normalizeDateKey(picked)))
        }
        showTimePicker={false}
      />
    </div>
  );
}
