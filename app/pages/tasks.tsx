import { useEffect, useMemo } from "react";
import {
  useLocation,
  useNavigate,
  type LinksFunction,
  type MetaFunction,
} from "react-router";
import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";
import CreateEventForm from "~/components/ui/dashboard-page/Create Event Form/CreateEventForm";
import {
  buildAreaChartData,
  buildCreatedTasksSeries,
  buildDailyStats,
  lastDays,
  type DayPoint,
  type DayStat,
} from "~/components/utils/dayStats";
import useStudyData from "~/context/studyDataContext";
import lightLogo from "../assets/light-logo.svg";
import darkLogo from "../assets/dark-logo.svg";

export const links: LinksFunction = () => [
  {
    rel: "icon",
    type: "image/svg+xml",
    href: window.matchMedia("(prefers-color-scheme: dark)").matches
      ? darkLogo
      : lightLogo,
  },
];

export const meta: MetaFunction = () => [
  {
    title: "Study Planner - Tasks Dashboard",
  },
  {
    name: "",
    content: "",
  },
];

export default function Tasks() {
  const {
    tasks: { data: tasks },
    sessions: { data: sessions },
  } = useStudyData();
  const location = useLocation();
  const navigate = useNavigate();
  const taskId = location.pathname.split("/")[2] ?? "";

  useEffect(() => {
    if (taskId) {
      navigate({ pathname: location.pathname, hash: "#board" });
    }
  }, [location.pathname, navigate, taskId]);

  const dailyStats = useMemo(
    () => buildDailyStats(tasks ?? [], sessions ?? []),
    [tasks, sessions],
  );

  const series = useMemo(() => {
    const days = lastDays();
    const toSeries = (pick: (stat?: DayStat) => number): DayPoint[] =>
      days.map((day) => ({ day, value: pick(dailyStats.get(day)) }));

    return {
      created: buildCreatedTasksSeries(tasks ?? []),
      completed: toSeries((stat) => stat?.completed.length ?? 0),
      hours: toSeries(
        (stat) => Math.round(((stat?.focusSeconds ?? 0) / 3600) * 10) / 10,
      ),
    };
  }, [dailyStats, tasks]);

  const areaChartData = useMemo(
    () => buildAreaChartData(series.created, series.completed),
    [series],
  );

  const statsChartData = [
    { title: "tasks", chartData: series.created },
    { title: "completed", chartData: series.completed },
    { title: "hours", chartData: series.hours },
  ];

  return (
    <DashboardPage
      type="tasks"
      statsChartData={statsChartData}
      areaChartData={areaChartData}
      locationSearch={taskId}
      form={<CreateEventForm type="tasks" />}
    />
  );
}
