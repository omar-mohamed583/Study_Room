import type { Dispatch, KeyboardEvent, SetStateAction } from "react";
import type { ModalTypes } from "~/components/providers/globalContextProvider";
import type { Exam } from "~/types/examType";
import type { StudySession } from "~/types/studySessions";
import type { Subject } from "~/types/subjectTypes";
import type { Task } from "~/types/taskType";

export type EditableEntityType = "session" | "task" | "exam" | "subject";
export type EditableEntity = StudySession | Task | Exam | Subject;

const ENTITY_LABELS: Record<EditableEntityType, string> = {
  session: "study session",
  task: "task",
  exam: "exam",
  subject: "subject",
};

export function openTableRowEditor(
  setModal: Dispatch<SetStateAction<ModalTypes>>,
  type: EditableEntityType,
  state: EditableEntity,
) {
  const close = () => setModal((current) => ({ ...current, open: false }));
  const label = ENTITY_LABELS[type];

  setModal({
    open: true,
    title: `Edit ${label}`,
    onClose: close,
    type,
    state,
  });
}

export function activateTableRowOnKeyDown(
  event: KeyboardEvent<HTMLTableRowElement>,
  activate: () => void,
) {
  console.log("worked\n")
  console.table(event);
  if (event.target !== event.currentTarget) return console.warn("no target");
  if (event.key !== "Enter" && event.key !== " ") return console.warn("wrong key");
  event.preventDefault();
  activate();
}
