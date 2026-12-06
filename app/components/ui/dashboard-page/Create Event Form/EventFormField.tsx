import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import { BlossomColorPicker, hexToHsl } from "@dayflow/blossom-color-picker";
import "@dayflow/blossom-color-picker/styles.css";
import { DatePickerField } from "~/components/ui/global/date picker/DatePicker";
import { PRIORITIES } from "~/lib/taskForm";
import type { Theme } from "~/types/customContextType";
import { SUBJECT_COLORS } from "./SubjectForm";
import {
  Counter,
  Field,
  FieldError,
  SubjectDropdown,
  SubjectsDropdown,
  borderClass,
  controlClass,
} from "./FormParts";

type Base = { name: string; label: string };

export type FieldDef =
  | (Base & {
      kind: "text";
      placeholder?: string;
      max?: number;
      optional?: boolean;
      hint?: string;
    })
  | (Base & {
      kind: "textarea";
      placeholder?: string;
      max?: number;
      optional?: boolean;
      rows?: number;
    })
  | (Base & { kind: "datetime" })
  | (Base & { kind: "allDay"; dateField: string })
  | (Base & { kind: "priority" })
  | (Base & { kind: "minutes" })
  | (Base & { kind: "subject" })
  | (Base & { kind: "subjects" })
  | (Base & { kind: "color" });

export type Option = { value: string; label: string };

type Kind<K extends FieldDef["kind"]> = Extract<FieldDef, { kind: K }>;

type ChangeFn = (name: string, value: string | boolean | string[]) => void;
type BlurFn = (name: string) => void;

type Common = { uid: string; theme: Theme; error?: string };

const ariaFor = (error: string | undefined, errorId: string) => ({
  "aria-invalid": error ? (true as const) : undefined,
  "aria-describedby": error ? errorId : undefined,
});

const legendClass = (theme: Theme) =>
  `mb-1.5 text-sm leading-[normal] text-(--text-secondary) ${
    theme === "dark" ? "text-shadow-sm text-shadow-black/60 text-gray-300" : ""
  }`;

const TextField = memo(function TextField({
  def,
  value,
  uid,
  theme,
  error,
  onChange,
  onBlur,
}: Common & {
  def: Kind<"text">;
  value: string;
  onChange: ChangeFn;
  onBlur: BlurFn;
}) {
  const id = `${uid}-${def.name}`;
  const errId = `${id}-error`;

  return (
    <Field
      theme={theme}
      htmlFor={id}
      label={def.label}
      optional={def.optional}
      hint={def.hint}
      error={error}
      errorId={errId}
      aside={
        def.max ? (
          <Counter
            theme={theme}
            value={value.trim().length}
            max={def.max}
          />
        ) : undefined
      }
    >
      <input
        id={id}
        name={def.name}
        type="text"
        autoComplete="off"
        placeholder={def.placeholder}
        value={value}
        onChange={(e) => onChange(def.name, e.target.value)}
        onBlur={() => onBlur(def.name)}
        className={controlClass(!!error)}
        {...ariaFor(error, errId)}
      />
    </Field>
  );
});

const TextAreaField = memo(function TextAreaField({
  def,
  value,
  uid,
  theme,
  error,
  onChange,
  onBlur,
}: Common & {
  def: Kind<"textarea">;
  value: string;
  onChange: ChangeFn;
  onBlur: BlurFn;
}) {
  const id = `${uid}-${def.name}`;
  const errId = `${id}-error`;

  return (
    <Field
      theme={theme}
      htmlFor={id}
      label={def.label}
      optional={def.optional}
      error={error}
      errorId={errId}
      aside={
        def.max ? (
          <Counter
            theme={theme}
            value={value.trim().length}
            max={def.max}
          />
        ) : undefined
      }
    >
      <textarea
        id={id}
        name={def.name}
        rows={def.rows ?? 3}
        placeholder={def.placeholder}
        value={value}
        onChange={(e) => onChange(def.name, e.target.value)}
        onBlur={() => onBlur(def.name)}
        className={`${controlClass(!!error)} resize-none`}
        {...ariaFor(error, errId)}
      />
    </Field>
  );
});

/** "YYYY-MM-DD" is read as a local day (new Date() alone would read it as UTC). */
function toPickerDate(value: string): Date | null {
  if (!value) return null;
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00` : value);
}

const DateTimeField = memo(function DateTimeField({
  def,
  value,
  uid,
  theme,
  error,
  onDate,
}: Common & {
  def: Kind<"datetime">;
  value: string;
  onDate: (field: string, date: string) => void;
}) {
  const errId = `${uid}-${def.name}-error`;
  const pickerValue = useMemo(() => toPickerDate(value), [value]);
  const handleChange = useCallback(
    (date: string) => onDate(def.name, date),
    [onDate, def.name],
  );

  return (
    <div className="grid gap-1.5">
      <div className="grid grid-cols-2 gap-2">
        <Field
          theme={theme}
          htmlFor={`${uid}-${def.name}`}
          label={def.label}
          errorId={errId}
          className="[anchor-name:--due]"
        >
          <DatePickerField
            showTimePicker
            onChange={handleChange}
            value={pickerValue}
          />
        </Field>
      </div>
      {error && <FieldError id={errId}>{error}</FieldError>}
    </div>
  );
});

const AllDayField = memo(function AllDayField({
  def,
  checked,
  onToggle,
}: {
  def: Kind<"allDay">;
  checked: boolean;
  onToggle: (dateField: string, checked: boolean) => void;
}) {
  return (
    <label className="flex select-none cursor-pointer items-center gap-2 text-sm leading-[normal]">
      <input
        type="checkbox"
        name={def.name}
        checked={checked}
        onChange={(e) => onToggle(def.dateField, e.target.checked)}
        className="size-4 cursor-pointer accent-primary"
      />
      {def.label}
    </label>
  );
});

const PriorityField = memo(function PriorityField({
  def,
  value,
  uid,
  theme,
  error,
  onChange,
}: Common & { def: Kind<"priority">; value: string; onChange: ChangeFn }) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className={legendClass(theme)}>{def.label}</legend>
      <div className="grid grid-cols-3 gap-1.5">
        {PRIORITIES.map((p) => (
          <label
            key={p}
            className="relative"
          >
            <input
              type="radio"
              name={def.name}
              value={p}
              checked={value === p}
              onChange={() => onChange(def.name, p)}
              className="peer sr-only"
            />
            <span
              className={`grid cursor-pointer place-content-center rounded-[8px] border py-2 text-sm leading-[normal] capitalize transition-colors duration-200 peer-checked:border-transparent peer-checked:bg-(--text-primary) peer-checked:text-(--contrast-text) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring ${borderClass}`}
            >
              {p}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <FieldError id={`${uid}-${def.name}-error`}>{error}</FieldError>
      )}
    </fieldset>
  );
});

const MinutesField = memo(function MinutesField({
  def,
  value,
  uid,
  theme,
  error,
  onChange,
  onBlur,
}: Common & {
  def: Kind<"minutes">;
  value: string;
  onChange: ChangeFn;
  onBlur: BlurFn;
}) {
  const id = `${uid}-${def.name}`;
  const errId = `${id}-error`;

  return (
    <Field
      theme={theme}
      htmlFor={id}
      label={def.label}
      error={error}
      errorId={errId}
      aside={<span className="text-xs text-(--text-secondary)">minutes</span>}
    >
      <input
        id={id}
        name={def.name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(def.name, e.target.value)}
        onBlur={() => onBlur(def.name)}
        className={controlClass(!!error)}
        {...ariaFor(error, errId)}
      />
    </Field>
  );
});

const SubjectField = memo(function SubjectField({
  def,
  value,
  uid,
  theme,
  error,
  options,
  hasSubjects,
  onChange,
}: Common & {
  def: Kind<"subject">;
  value: string;
  options: Option[];
  hasSubjects: boolean;
  onChange: ChangeFn;
}) {
  const id = `${uid}-${def.name}`;
  const handleChange = useCallback(
    (next: string) => onChange(def.name, next),
    [onChange, def.name],
  );

  return (
    <Field
      theme={theme}
      htmlFor={id}
      label={def.label}
      optional
      error={error}
      errorId={`${id}-error`}
      hint={
        !hasSubjects
          ? "No subjects yet. Create one to link tasks to it."
          : undefined
      }
    >
      <SubjectDropdown
        labelId={id}
        value={value}
        disabled={!hasSubjects}
        invalid={!!error}
        onChange={handleChange}
        options={options}
      />
    </Field>
  );
});

const SubjectsField = memo(function SubjectsField({
  def,
  value,
  uid,
  theme,
  error,
  options,
  hasSubjects,
  onChange,
}: Common & {
  def: Kind<"subjects">;
  value: string[];
  options: Option[];
  hasSubjects: boolean;
  onChange: ChangeFn;
}) {
  const id = `${uid}-${def.name}`;
  const handleChange = useCallback(
    (next: string[]) => onChange(def.name, next),
    [onChange, def.name],
  );

  return (
    <Field
      theme={theme}
      htmlFor={id}
      label={def.label}
      optional
      error={error}
      errorId={`${id}-error`}
      hint={
        !hasSubjects
          ? "No subjects yet. Create one to link exams to it."
          : undefined
      }
    >
      <SubjectsDropdown
        labelId={id}
        name={def.name}
        value={value}
        disabled={!hasSubjects}
        invalid={!!error}
        onChange={handleChange}
        options={options}
      />
    </Field>
  );
});

const ColorField = memo(function ColorField({
  def,
  value,
  uid,
  theme,
  error,
  onChange,
}: Common & { def: Kind<"color">; value: string; onChange: ChangeFn }) {
  return (
    <fieldset className="grid gap-1.5 w-full h-full">
      <legend className={legendClass(theme)}>{def.label}</legend>
      <div className="grid justify-center gap-1.5">
        <DayflowColorPicker
          value={value}
          onChange={(color) => onChange(def.name, color)}
        />
        <span
          className="block max-w-fit mx-auto px-2.5 py-1 font-mono text-xs uppercase text-center rounded-xl leading-[normal] tracking-wide font-bold select-all"
          style={{ background: `contrast-color(${value})`, color: value }}
        >
          {value}
        </span>
      </div>
      {error && (
        <FieldError id={`${uid}-${def.name}-error`}>{error}</FieldError>
      )}
    </fieldset>
  );
});

function DayflowColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<BlossomColorPicker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const parsedColor = useMemo(() => hexToHsl(value), [value]);
  const pickerValue = useMemo(
    () => ({
      hue: parsedColor.h,
      saturation: parsedColor.s,
      lightness: parsedColor.l,
      alpha: 100,
      layer: "outer" as const,
    }),
    [parsedColor],
  );

  useEffect(() => {
    if (!containerRef.current) return;
    const picker = new BlossomColorPicker(containerRef.current, {
      value: pickerValue,
      colors: SUBJECT_COLORS.map((color) => color.value),
      onChange: (color) => onChangeRef.current(color.hex),
      coreSize: 100,
      petalSize: 50,
    });
    pickerRef.current = picker;
    return () => {
      picker.destroy();
      pickerRef.current = null;
    };
  }, []);

  useEffect(() => {
    pickerRef.current?.setValue(pickerValue);
  }, [pickerValue]);

  return (
    <div
      ref={containerRef}
      className="block"
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Renderer: picks the component for a field definition                      */
/* -------------------------------------------------------------------------- */

export type FormFieldProps = {
  def: FieldDef;
  uid: string;
  theme: Theme;
  values: Record<string, any>;
  errors: Record<string, string | undefined>;
  subjectOptions: { single: Option[]; multi: Option[] };
  hasSubjects: boolean;
  onChange: ChangeFn;
  onBlur: BlurFn;
  onDate: (field: string, date: string) => void;
  onAllDay: (dateField: string, checked: boolean) => void;
};

/** Cheap to re-render: it only builds elements, the memoized fields bail out. */
export function FormField({
  def,
  uid,
  theme,
  values,
  errors,
  subjectOptions,
  hasSubjects,
  onChange,
  onBlur,
  onDate,
  onAllDay,
}: FormFieldProps) {
  const error = errors[def.name];
  const text = String(values[def.name] ?? "");

  switch (def.kind) {
    case "text":
      return (
        <TextField
          def={def}
          value={text}
          uid={uid}
          theme={theme}
          error={error}
          onChange={onChange}
          onBlur={onBlur}
        />
      );
    case "textarea":
      return (
        <TextAreaField
          def={def}
          value={text}
          uid={uid}
          theme={theme}
          error={error}
          onChange={onChange}
          onBlur={onBlur}
        />
      );
    case "datetime":
      return (
        <DateTimeField
          def={def}
          value={text}
          uid={uid}
          theme={theme}
          error={error}
          onDate={onDate}
        />
      );
    case "allDay":
      return (
        <AllDayField
          def={def}
          checked={Boolean(values[def.name])}
          onToggle={onAllDay}
        />
      );
    case "priority":
      return (
        <PriorityField
          def={def}
          value={text}
          uid={uid}
          theme={theme}
          error={error}
          onChange={onChange}
        />
      );
    case "minutes":
      return (
        <MinutesField
          def={def}
          value={text}
          uid={uid}
          theme={theme}
          error={error}
          onChange={onChange}
          onBlur={onBlur}
        />
      );
    case "subject":
      return (
        <SubjectField
          def={def}
          value={text}
          uid={uid}
          theme={theme}
          error={error}
          options={subjectOptions.single}
          hasSubjects={hasSubjects}
          onChange={onChange}
        />
      );
    case "subjects":
      return (
        <SubjectsField
          def={def}
          value={(values[def.name] as string[] | undefined) ?? EMPTY_LIST}
          uid={uid}
          theme={theme}
          error={error}
          options={subjectOptions.multi}
          hasSubjects={hasSubjects}
          onChange={onChange}
        />
      );
    case "color":
      return (
        <ColorField
          def={def}
          value={text}
          uid={uid}
          theme={theme}
          error={error}
          onChange={onChange}
        />
      );
  }
}

const EMPTY_LIST: string[] = [];
