import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { ModalTypes } from "~/components/providers/globalContextProvider";

export type Theme = "dark" | "light";
export type TimerMode = "focus" | "short break" | "long break";

export interface PastFocusTimer {
  id: string;
  startDate: Date | null;
  takenFocusTime: number;
  takenShortBreakTime: number;
  takenLongBreakTime: number;
}

export interface CurrentFocusTimer extends PastFocusTimer {
  currentTime: number;
}

export interface TimerStates {
  pastFocusTimers: PastFocusTimer[];
  currentFocusTimer: CurrentFocusTimer;
  timerMode: TimerMode;
  timerState: "idle" | "running" | "paused";
  timeForFocus: number;
  timeForShortBreak: number;
  timeForLongBreak: number;
}

export type Toast = {
  id: string;
  title: string;
  description: string;
  actionBtnText?: string;
  icon?: "fail" | "success" | "alert";
  onAction?: () => any | (() => null);
};
export type ToastAction = NonNullable<Toast["icon"]>;
export type ToastInput = Omit<Toast, "id" | "icon">;

export default interface CustomContextType {
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  loading: boolean;
  theme: Theme;
  setTheme: Dispatch<SetStateAction<Theme>>;
  timerStates: TimerStates;
  setTimerStates: Dispatch<SetStateAction<TimerStates>>;
  toasts: Toast[];
  setToasts: Dispatch<SetStateAction<Toast[]>>;
  setModal: Dispatch<SetStateAction<ModalTypes>>;
  modal: ModalTypes;
  setToast: (toast: ToastInput, action: ToastAction) => void;
  showToast: boolean;
  setShowToast: Dispatch<SetStateAction<boolean>>;
  selectEventValue: {
    eventId: string;
    name: string;
    type: ("task" | "subject" | "exam") | null;
  };
  setSelectEventValue: Dispatch<
    SetStateAction<{
      eventId: string;
      name: string;
      type: ("task" | "subject" | "exam") | null;
    }>
  >;
}
