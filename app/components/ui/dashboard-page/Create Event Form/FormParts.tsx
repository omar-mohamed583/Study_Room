import { startTransition, type ReactNode } from "react";
import { ChevronDown } from "@untitledui/icons";
import type { Key } from "react-aria-components";
import { Button } from "~/components/base/buttons/button";
import { Dropdown } from "~/components/base/dropdown/dropdown";
import type { Theme } from "~/types/customContextType";

export const borderClass = "border-[hsl(from_var(--text-primary)_h_s_l_/.2)]";

export const controlClass = (invalid: boolean) =>
  [
    "w-full rounded-[8px] border in-[body.light]:bg-white in-[body.dark]:bg-black/30 px-2.5 py-2 text-sm leading-[normal]",
    "outline-none transition-colors duration-200 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30",
    invalid ? "border-destructive" : borderClass,
  ].join(" ");


export function Field({
  htmlFor,
  label,
  theme,
  optional,
  aside,
  className,
  hint,
  error,
  errorId,
  children,
}: {
  htmlFor: string;
  className?: string;
  label: string;
  optional?: boolean;
  aside?: ReactNode;
  hint?: string;
  error?: string;
  errorId: string;
  children: ReactNode;
  theme: Theme;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className={`text-sm leading-[normal] text-(--text-secondary) ${
            theme === "dark"
              ? "text-shadow-sm text-shadow-black/60 text-gray-300"
              : ""
          }`}
        >
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <FieldError id={errorId}>{error}</FieldError>
      ) : hint ? (
        <p className="text-xs leading-[normal] text-(--text-secondary)">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FieldError({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <p
      id={id}
      className="text-xs font-medium indent-1 leading-[normal] text-destructive"
    >
      {children}
    </p>
  );
}

export function Counter({
  value,
  max,
  theme,
}: {
  value: number;
  max: number;
  theme: Theme;
}) {
  return (
    <span
      className={`text-xs tabular-nums ${theme === "dark" ? "tracking-wider text-shadow-sm text-shadow-black/60" : ""} ${value > max ? "text-destructive" : theme === "dark" ? "text-gray-300" : "text-(--text-secondary)"}`}
    >
      {value}/{max}
    </span>
  );
}

export function SubjectDropdown({
  labelId,
  value,
  disabled,
  invalid,
  options,
  onChange,
}: {
  labelId: string;
  value: string;
  disabled: boolean;
  invalid: boolean;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const selected = options.find((option) => option.value === value);
  const selectedKeys = selected
    ? new Set<Key>([selected.value || "no-subject"])
    : new Set<Key>();

  return (
    <Dropdown.Root>
      <Button
        id={labelId}
        name="subjectId"
        aria-label="Subject"
        aria-invalid={invalid || undefined}
        size="md"
        color="secondary"
        iconTrailing={ChevronDown}
        isDisabled={disabled}
        className={`w-full justify-between rounded-lg px-2.5 text-left text-sm font-normal ${controlClass(invalid)}`}
      >
        <span className="truncate">{selected?.label ?? "No subject"}</span>
      </Button>
      <Dropdown.Popover
        className="max-h-64 w-64"
        style={{ zIndex: 20_000_002 }}
      >
        <Dropdown.Menu
          aria-labelledby={labelId}
          selectionMode="single"
          selectedKeys={selectedKeys}
          onSelectionChange={(selection) => {
            if (selection === "all") return;
            const [key] = selection;
            startTransition(() => {
              const option = options.find(
                (item) => (item.value || "no-subject") === String(key),
              );
              if (option) onChange(option.value);
            });
          }}
        >
          {options.map((option) => (
            <Dropdown.Item
              key={option.value || "no-subject"}
              id={option.value || "no-subject"}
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

/** allows several picks. */
export function SubjectsDropdown({
  labelId,
  name,
  value,
  disabled,
  invalid,
  options,
  onChange,
}: {
  labelId: string;
  name: string;
  value: string[];
  disabled: boolean;
  invalid: boolean;
  options: { value: string; label: string }[];
  onChange: (value: string[]) => void;
}) {
  const selectedKeys = new Set<Key>(value);
  const label =
    value.length === 0
      ? "No subject"
      : value.length === 1
        ? (options.find((option) => option.value === value[0])?.label ??
          "1 subject")
        : `${value.length} subjects`;

  return (
    <Dropdown.Root>
      <Button
        id={labelId}
        name={name}
        aria-label="Subjects"
        aria-invalid={invalid || undefined}
        size="md"
        color="secondary"
        iconTrailing={ChevronDown}
        isDisabled={disabled}
        className={`w-full justify-between rounded-lg px-2.5 text-left text-sm font-normal ${controlClass(invalid)}`}
      >
        <span className="truncate">{label}</span>
      </Button>
      <Dropdown.Popover
        className="max-h-64 w-64"
        style={{ zIndex: 20_000_002 }}
      >
        <Dropdown.Menu
          aria-labelledby={labelId}
          selectionMode="multiple"
          selectedKeys={selectedKeys}
          onSelectionChange={(selection) => {
            const keys =
              selection === "all"
                ? options.map((option) => option.value)
                : [...selection].map(String);
            startTransition(() => onChange(keys));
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
