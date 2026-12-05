/** The three kinds of session FocusTimer records. */
export type SessionKind = "focusTimer" | "shortBreak" | "longBreak";

/** Value held by the history filter. */
export type SessionFilter = "all" | SessionKind;

export interface RawRelation {
  id?: number;
  documentId?: string;
  name?: string | null;
  title?: string | null;
}

/** A study-session record as returned by the API or populated on an event. */
export interface StudySession {
  id: number;
  documentId?: string;
  createdAt?: string | Date;
  sessionType?: string | null;
  startedAt?: string | Date | null;
  endedAt?: string | Date | null;
  duration?: number | string | null;
  subject?: RawRelation | null;
  exam?: RawRelation | null;
  task?: RawRelation | null;
}
