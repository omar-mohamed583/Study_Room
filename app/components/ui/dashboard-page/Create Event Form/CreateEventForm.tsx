import { useId, useMemo } from "react";
import { Loader2 } from "lucide-react";
import useStudyData from "~/context/studyDataContext";
import useGlobalContext from "~/context/globalContext";
import NotificationModal from "../../global/NotificationModal";
import { EVENT_FORM_CONFIGS, type EventFormType } from "./eventFormConfigs";
import { FormField } from "./EventFormField";
import { useEventForm, type FormValues } from "./useEventForm";

const borderClass = "border-[hsl(from_var(--text-primary)_h_s_l_/.2)]";

export default function CreateEventForm({
  type,
  initialValues,
  recordId,
  onSaved,
  transformPayload,
}: {
  type: EventFormType;
  initialValues?: FormValues;
  recordId?: string;
  onSaved?: () => void;
  transformPayload?: (payload: unknown) => unknown;
}) {
  const baseConfig = EVENT_FORM_CONFIGS[type];
  const config = useMemo(() => {
    if (!recordId) return baseConfig;
    const noun = baseConfig.noun;
    const capitalizedNoun = `${noun.charAt(0).toUpperCase()}${noun.slice(1)}`;
    return {
      ...baseConfig,
      ...(type === "tasks"
        ? {
            validate: (values: FormValues) =>
              (baseConfig.validate as (values: FormValues, now?: Date, allowPast?: boolean) => FormValues)(
                values,
                undefined,
                values.dueDate === initialValues?.dueDate &&
                  values.calendarAllDay === initialValues?.calendarAllDay,
              ),
          }
        : {}),
      title: `Edit ${capitalizedNoun}`,
      submitLabel: `Save ${noun}`,
      toastTitle: `${capitalizedNoun} Updated`,
    };
  }, [baseConfig, initialValues, recordId, type]);
  const uid = useId();
  const { theme } = useGlobalContext();
  const {
    subjects: { data: subjects },
  } = useStudyData();
  const form = useEventForm(config, {
    initialValues,
    recordId,
    onSuccess: onSaved,
    transformPayload,
  });

  const subjectOptions = (subjects ?? []).map((subject) => ({
    value: subject.documentId,
    label: subject.name,
  }));

  return (
    <>
      <form
        ref={form.formRef}
        noValidate
        onSubmit={form.onSubmit}
        className="flex min-h-0 flex-1 flex-col gap-3 backdrop-blur-[6px]"
      >
        {!recordId && (
          <h2 className="font-heading text-[14px] leading-[normal] tracking-[-0.01em]">
            {config.title}
          </h2>
        )}

        <div className="scrollbar-hide grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-1">
          {config.fields.map((field) => (
            <FormField
              key={field.name}
              def={field}
              uid={uid}
              theme={theme}
              values={form.values}
              errors={form.errors}
              subjectOptions={{
                single: [{ value: "", label: "No subject" }, ...subjectOptions],
                multi: subjectOptions,
              }}
              hasSubjects={subjectOptions.length > 0}
              onChange={form.onChange}
              onBlur={form.onBlur}
              onDate={form.onDate}
              onAllDay={form.onAllDay}
            />
          ))}
        </div>

        <footer className="grid gap-2">
          {form.formError && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 p-2 text-sm leading-[normal] text-destructive"
            >
              {form.formError}
            </p>
          )}

          <button
            type="submit"
            disabled={form.isPending}
            className={`flex cursor-pointer place-content-center rounded-lg border py-2 text-center text-sm font-medium leading-[normal] text-(--contrast-text) transition-colors hover:bg-(--text-primary)/80 disabled:cursor-not-allowed disabled:opacity-60 ${borderClass} bg-(--text-primary) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
          >
            {form.isPending ? (
              <Loader2
                className="size-5 animate-spin"
                aria-label="Creating"
              />
            ) : (
              config.submitLabel
            )}
          </button>
        </footer>
      </form>
      <NotificationModal />
    </>
  );
}
