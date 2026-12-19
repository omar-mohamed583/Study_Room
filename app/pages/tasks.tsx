import { useEffect, useMemo } from "react";
import {
  useLocation,
  useNavigate,
  type LinksFunction,
  type MetaFunction,
} from "react-router";
import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";
import CreateEventForm from "~/components/ui/dashboard-page/Create Event Form/CreateEventForm";
import { buildDashboardCharts } from "~/components/utils/dashboardCharts";
import useStudyData from "~/context/studyDataContext";
import lightLogo from "../assets/light-logo.svg";
import darkLogo from "../assets/dark-logo.svg";
import authMiddleware from "~/auth/authMiddleware";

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
  const data = useStudyData();
  const location = useLocation();
  const navigate = useNavigate();
  const taskId = location.pathname.split("/")[2] ?? "";

  useEffect(() => {
    if (taskId) {
      navigate({ pathname: location.pathname, hash: "#board" });
    }
  }, [location.pathname, navigate, taskId]);

  const charts = useMemo(
    () =>
      buildDashboardCharts("tasks", {
        tasks: data.tasks.data,
        exams: data.exams.data,
        subjects: data.subjects.data,
        sessions: data.sessions.data,
      }),
    [data.tasks.data, data.exams.data, data.subjects.data, data.sessions.data],
  );

  return (
    <DashboardPage
      type="tasks"
      statsChartData={charts.statsChartData}
      areaChartData={charts.areaChartData}
      locationSearch={taskId}
      form={<CreateEventForm type="tasks" />}
    />
  );
}

export const clientMiddleware = [authMiddleware];