import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { GlobalContext } from "~/context/globalContext";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import type CustomContextType from "~/types/customContextType";
import type {
  TimerStates,
  Toast,
  ToastInput,
  ToastAction,
} from "~/types/customContextType";
import type { Exam } from "~/types/examType";
import type { StudySession } from "~/types/studySessions";
import type { Subject } from "~/types/subjectTypes";
import type { Task } from "~/types/taskType";

type Theme = "light" | "dark";

export type ModalTypes = {
  open: boolean;
  title: string;
  onClose: () => void;
  type: "session" | "task" | "subject" | "exam" | "timer";
  state: Task | Subject | StudySession | Exam | null;
};

export const getIcon = (name: "fail" | "success" | "alert" = "alert") => {
  switch (name) {
    case "fail":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="lucide lucide-circle-x preview-icon"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
          />
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </svg>
      );
    case "success":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="lucide lucide-circle-check preview-icon"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
          />
          <path d="m16 9-5.5 5.5L8 12" />
        </svg>
      );
    default:
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="lucide lucide-circle-alert preview-icon"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
          />
          <line
            x1="12"
            x2="12"
            y1="8"
            y2="12"
          />
          <line
            x1="12"
            x2="12.01"
            y1="16"
            y2="16"
          />
        </svg>
      );
  }
};

export default function GlobalContextProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setTheme] = useLocalStorage<Theme>("theme", "light");

  const [timerStates, setTimerStates] = useLocalStorage<TimerStates>("timer", {
    pastFocusTimers: [],
    currentFocusTimer: {
      id: `${crypto.randomUUID()}`,
      startDate: null,
      takenFocusTime: 0,
      takenShortBreakTime: 0,
      takenLongBreakTime: 0,
      currentTime: 0,
    },
    timerMode: "focus",
    timerState: "idle",
    timeForFocus: 25 * 60,
    timeForShortBreak: 5 * 60,
    timeForLongBreak: 15 * 60,
  });

  const [selectEventValue, setSelectEventValue] = useLocalStorage<
    CustomContextType["selectEventValue"]
  >("timerEvent", {
    eventId: "",
    name: "",
    type: null,
  });

  const [showToast, setShowToast] = useState<boolean>(false);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const setToast = (toast: ToastInput, action: ToastAction) => {
    setToasts((previous) => [
      ...previous,
      { ...toast, id: crypto.randomUUID(), icon: action },
    ]);
  };

  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {}, [
    timerStates.timeForFocus,
    timerStates.timeForLongBreak,
    timerStates.timeForShortBreak,
  ]);

  const location = useLocation();

  const parsedLocation = location.pathname.split("/")[1];

  useLayoutEffect(() => {
    if (parsedLocation?.toLowerCase() !== "login")
      document.body.classList.add(theme);
    else document.body.classList.add("dark");
  }, []);

  useEffect(() => {
    if (parsedLocation?.toLowerCase() !== "login")
      document.body.classList.replace(
        theme === "dark" ? "light" : "dark",
        theme,
      );
  }, [theme]);

  const [modal, setModal] = useState<ModalTypes>({
    onClose: () => null,
    title: "",
    type: "task",
    open: false,
    state: null,
  });

  return (
    <GlobalContext
      value={{
        loading,
        setLoading,
        theme,
        setTheme,
        timerStates,
        setTimerStates,
        toasts,
        setToasts,
        setToast,
        showToast,
        modal,
        setModal,
        setShowToast,
        selectEventValue,
        setSelectEventValue,
      }}
    >
      {children}
    </GlobalContext>
  );
}
