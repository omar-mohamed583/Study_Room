import type { Exam } from "~/types/examType";
import type { StudySession } from "~/types/studySessions";
import type { Subject } from "~/types/subjectTypes";
import type { Task } from "~/types/taskType";
import {
  buildAreaChartData,
  lastDays,
  toDayKey,
  type AreaPoint,
  type DayPoint,
} from "./dayStats";

export type DashboardStatsChart = { title: string; chartData: DayPoint[] };
export type DashboardCharts = {
  statsChartData: DashboardStatsChart[];
  areaChartData: AreaPoint[];
};

type DashboardChartType = "all" | "tasks" | "exams" | "subjects";

export function buildDashboardCharts(
  type: DashboardChartType,
  data: {
    tasks?: Task[];
    exams?: Exam[];
    subjects?: Subject[];
    sessions?: StudySession[];
  },
): DashboardCharts {
  const tasks = data.tasks ?? [];
  const exams = data.exams ?? [];
  const subjects = data.subjects ?? [];
  const sessions = data.sessions ?? [];

  const counts = (dates: (Date | string | null | undefined)[]) => {
    const byDay = new Map(lastDays().map((day) => [day, 0]));
    for (const date of dates) {
      if (!date) continue;
      const day = toDayKey(date);
      if (byDay.has(day)) byDay.set(day, (byDay.get(day) ?? 0) + 1);
    }
    return [...byDay].map(([day, value]) => ({ day, value }));
  };

  const hoursByDay = new Map(lastDays().map((day) => [day, 0]));
  for (const session of sessions) {
    if (
      session.sessionType !== "focusTimer" ||
      !session.startedAt ||
      !session.duration
    ) {
      continue;
    }
    const day = toDayKey(session.startedAt);
    if (!hoursByDay.has(day)) continue;
    const hours = Number(session.duration) / 3600;
    if (Number.isFinite(hours) && hours > 0) {
      hoursByDay.set(day, (hoursByDay.get(day) ?? 0) + hours);
    }
  }
  const hours = [...hoursByDay].map(([day, value]) => ({
    day,
    value: Math.round(value * 10) / 10,
  }));

  const createdTasks = counts(tasks.map((task) => task.createdAt));
  const completedTasks = counts(
    tasks.filter((task) => task.completed).map((task) => task.completedAt),
  );
  const createdExams = counts(exams.map((exam) => exam.createdAt));
  const createdSubjects = counts(subjects.map((subject) => subject.createdAt));

  let metrics: DashboardStatsChart[];
  switch (type) {
    case "tasks":
      metrics = [
        { title: "Tasks created", chartData: createdTasks },
        { title: "Tasks completed", chartData: completedTasks },
        { title: "Study hours", chartData: hours },
      ];
      break;
    case "exams":
      metrics = [
        { title: "Exams created", chartData: createdExams },
        { title: "Exam dates", chartData: counts(exams.map((exam) => exam.examDate)) },
        { title: "Study hours", chartData: hours },
      ];
      break;
    case "subjects":
      metrics = [
        { title: "Subjects created", chartData: createdSubjects },
        { title: "Tasks created", chartData: createdTasks },
        { title: "Study hours", chartData: hours },
      ];
      break;
    default:
      metrics = [
        { title: "Tasks created", chartData: createdTasks },
        { title: "Exams created", chartData: createdExams },
        { title: "Study hours", chartData: hours },
      ];
  }

  return {
    statsChartData: metrics,
    areaChartData: buildAreaChartData(metrics[0].chartData, metrics[1].chartData),
  };
}
