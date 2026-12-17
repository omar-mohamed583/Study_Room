import {
  startTransition,
  useCallback,
  useMemo,
  useReducer,
  useRef,
  type SyntheticEvent,
} from "react";
import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { apiFetch } from "~/api/api";
import useGlobalContext from "~/context/globalContext";
import { parseServerErrors } from "~/lib/taskForm";
import type { FieldDef } from "./EventFormField";

export type FormValues = Record<string, any>;
export type FormErrors = Record<string, string | undefined>;

export type FormConfig = {
  title: string;
  submitLabel: string;
  noun: string;
  toastTitle: string;
  endpoint: string;
  queryKey: QueryKey;
  fields: FieldDef[];
  empty: FormValues;
  labelField: string;
  validate: (values: FormValues) => FormErrors;
  toPayload: (values: FormValues) => unknown;
  mapServerFields?: (fields: FormErrors) => FormErrors;
};

export function defineFormConfig<V extends object, E extends object>(
  config: Omit<FormConfig, "empty" | "validate" | "toPayload"> & {
    empty: V;
    validate: (values: V) => E;
    toPayload: (values: V) => unknown;
  },
): FormConfig {
  return config as unknown as FormConfig;
}

/* -------------------------------------------------------------------------- */
/*  Reducer                                                                   */
/* -------------------------------------------------------------------------- */

type State = {
  values: FormValues;
  errors: FormErrors;
  formError: string | null;
};

type Action =
  | { type: "patch"; patch: FormValues }
  | { type: "date"; field: string; date: string }
  | { type: "allDay"; dateField: string; checked: boolean }
  | { type: "blur"; name: string }
  | { type: "setErrors"; errors: FormErrors; formError?: string | null }
  | { type: "reset" };

const hasKeys = (record: object) => Object.keys(record).length > 0;

export function createInitialState(
  config: FormConfig,
  initialValues?: FormValues,
): State {
  return {
    values: { ...config.empty, ...initialValues },
    errors: {},
    formError: null,
  };
}

export function createEventFormReducer(config: FormConfig) {
  function patch(state: State, patch: FormValues): State {
    const values = { ...state.values, ...patch };
    let errors = state.errors;
    if (hasKeys(errors)) {
      const fresh = config.validate(values);
      const kept: FormErrors = {};
      for (const key of Object.keys(errors))
        if (fresh[key]) kept[key] = fresh[key];
      errors = kept;
    }
    return { values, errors, formError: null };
  }

  return function reducer(state: State, action: Action): State {
    switch (action.type) {
      case "patch":
        return patch(state, action.patch);

      case "date": {
        const datePart = action.date.slice(0, 10);
        const timePart = action.date.slice(11, 16);
        const value = !datePart
          ? ""
          : state.values.calendarAllDay
            ? datePart
            : `${datePart}T${timePart}`;
        return patch(state, { [action.field]: value });
      }

      case "allDay": {
        const current = String(state.values[action.dateField] ?? "");
        const value = action.checked
          ? current.slice(0, 10)
          : current
            ? `${current}T09:00`
            : "";
        return patch(state, {
          calendarAllDay: action.checked,
          [action.dateField]: value,
        });
      }

      case "blur": {
        const message = config.validate(state.values)[action.name];
        if (state.errors[action.name] === message) return state;
        const errors = { ...state.errors };
        if (message) errors[action.name] = message;
        else delete errors[action.name];
        return { ...state, errors };
      }

      case "setErrors":
        return {
          ...state,
          errors: action.errors,
          formError: action.formError ?? null,
        };

      case "reset":
        return createInitialState(config);
    }
  };
}


export function useEventForm(
  config: FormConfig,
  options: {
    initialValues?: FormValues;
    recordId?: string;
    onSuccess?: () => void;
    transformPayload?: (payload: unknown) => unknown;
  } = {},
) {
  const queryClient = useQueryClient();
  const { setToasts } = useGlobalContext();
  const formRef = useRef<HTMLFormElement>(null);

  const reducer = useMemo(() => createEventFormReducer(config), [config]);
  const [state, dispatch] = useReducer(
    reducer,
    createInitialState(config, options.initialValues),
  );

  function focusField(name: string) {
    const el = formRef.current?.elements.namedItem(name);
    if (el instanceof HTMLElement) el.focus();
  }

  function focusFirstError(found: FormErrors) {
    const first = config.fields.find((field) => found[field.name]);
    if (first) focusField(first.name);
  }

  const mutation = useMutation({
    mutationFn: ({ payload }: { payload: unknown; label: string }) =>
      apiFetch(
        `${config.endpoint}${options.recordId ? `/${encodeURIComponent(options.recordId)}` : ""}`,
        {
          method: options.recordId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: payload }),
        },
      ),

    onSuccess: async (_data, { label }) => {
      await queryClient.invalidateQueries({ queryKey: config.queryKey });
      setToasts((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          description: `${config.noun} ${label} was successfully ${options.recordId ? "updated" : "created"}.`,
          title: config.toastTitle,
          icon: "success",
        },
      ]);
      if (!options.recordId) dispatch({ type: "reset" });
      options.onSuccess?.();
    },

    onError: (err) => {
      const { form, fields } = parseServerErrors(err);
      const mapped = config.mapServerFields?.(fields) ?? fields;
      dispatch({ type: "setErrors", errors: mapped, formError: form });
      focusFirstError(mapped);
      if (form) {
        setToasts((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            title: `Couldn't ${options.recordId ? "update" : "create"} event`,
            description: form,
            icon: "fail",
          },
        ]);
      }
    },
  });

  function onSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mutation.isPending) return;

    const found = config.validate(state.values);
    if (hasKeys(found)) {
      dispatch({ type: "setErrors", errors: found });
      focusFirstError(found);
      return;
    }

    dispatch({ type: "setErrors", errors: {} });
    mutation.mutate({
      payload:
        options.transformPayload?.(config.toPayload(state.values)) ??
        config.toPayload(state.values),
      label: String(state.values[config.labelField] ?? "").trim(),
    });
  }

  const onChange = useCallback(
    (name: string, value: string | boolean | string[]) =>
      dispatch({ type: "patch", patch: { [name]: value } }),
    [],
  );

  const onBlur = useCallback(
    (name: string) => dispatch({ type: "blur", name }),
    [],
  );

  const onDate = useCallback(
    (field: string, date: string) =>
      startTransition(() => dispatch({ type: "date", field, date })),
    [],
  );

  const onAllDay = useCallback(
    (dateField: string, checked: boolean) =>
      dispatch({ type: "allDay", dateField, checked }),
    [],
  );

  return {
    values: state.values,
    errors: state.errors,
    formError: state.formError,
    isPending: mutation.isPending,
    formRef,
    onSubmit,
    onChange,
    onBlur,
    onDate,
    onAllDay,
  };
}
