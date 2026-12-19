import type { MetaFunction } from "react-router";
import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";
import CreateEventForm from "~/components/ui/dashboard-page/Create Event Form/CreateEventForm";
import { useMemo } from "react";
import useStudyData from "~/context/studyDataContext";
import { buildDashboardCharts } from "~/components/utils/dashboardCharts";
import authMiddleware from "~/auth/authMiddleware";

export const meta: MetaFunction = () => [
  {
    title: "Study Planner - Dashboard",
  },
  {
    name: "",
    content: "",
  },
];

export default function Dashboard() {
  const data = useStudyData();
  const charts = useMemo(
    () =>
      buildDashboardCharts("all", {
        tasks: data.tasks.data,
        exams: data.exams.data,
        subjects: data.subjects.data,
        sessions: data.sessions.data,
      }),
    [data.tasks.data, data.exams.data, data.subjects.data, data.sessions.data],
  );

  return (
    <DashboardPage
      type="all"
      statsChartData={charts.statsChartData}
      areaChartData={charts.areaChartData}
      form={<CreateEventForm type="tasks" />}
    />
  );
}

export const clientMiddleware = [authMiddleware];