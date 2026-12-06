export type SessionKind = "focusTimer" | "shortBreak" | "longBreak";

export type SessionFilter = "all" | SessionKind;

export interface RawRelation {
  id?: number;
  documentId?: string;
  name?: string | null;
  title?: string | null;
}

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
