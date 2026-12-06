export const SUBJECT_LIMITS = { nameMax: 60, iconMax: 8 };

export const SUBJECT_COLORS = [
  { value: "#f43f5e", name: "Rose" },
  { value: "#f97316", name: "Orange" },
  { value: "#f59e0b", name: "Amber" },
  { value: "#10b981", name: "Emerald" },
  { value: "#0ea5e9", name: "Sky" },
  { value: "#6366f1", name: "Indigo" },
  { value: "#a855f7", name: "Purple" },
  { value: "#64748b", name: "Slate" },
] as const;

export type SubjectFormValues = {
  name: string;
  color: string;
  icon: string;
};

export type SubjectFormErrors = Partial<Record<keyof SubjectFormValues, string>>;

export type NewSubjectPayload = {
  name: string;
  color: string;
  icon?: string;
};

export const EMPTY_SUBJECT_FORM: SubjectFormValues = {
  name: "",
  color: SUBJECT_COLORS[0].value,
  icon: "",
};

export function validateSubject(values: SubjectFormValues): SubjectFormErrors {
  const errors: SubjectFormErrors = {};

  const name = values.name.trim();
  if (!name) errors.name = "Name is required.";
  else if (name.length > SUBJECT_LIMITS.nameMax) {
    errors.name = `Name must be ${SUBJECT_LIMITS.nameMax} characters or fewer.`;
  }

  if (values.icon.trim().length > SUBJECT_LIMITS.iconMax) {
    errors.icon = `Icon must be ${SUBJECT_LIMITS.iconMax} characters or fewer.`;
  }

  return errors;
}

export function toSubjectPayload(values: SubjectFormValues): NewSubjectPayload {
  const icon = values.icon.trim();
  return {
    name: values.name.trim(),
    color: values.color,
    ...(icon ? { icon } : {}),
  };
}