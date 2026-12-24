export function queryKeyForEndpoint(endpoint: string | undefined) {
  if (!endpoint) return ["missing-event-endpoint"] as const;

  return endpoint;
}

export const queryKeys = {
  user: ["user"] as const,
  tasks: ["tasks"] as const,
  exams: ["exams"] as const,
  subjects: ["subjects"] as const,
  calendars: ["calendars"] as const,
  studySessions: ["study-sessions"] as const,
};
