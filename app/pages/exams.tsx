import type { MetaFunction } from "react-router";
import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";
import CreateEventForm from "~/components/ui/dashboard-page/Create Event Form/CreateEventForm";
import { useMemo } from "react";
import useStudyData from "~/context/studyDataContext";
import { buildDashboardCharts } from "~/components/utils/dashboardCharts";
import authMiddleware from "~/auth/authMiddleware";

export const meta: MetaFunction = () => [{ title: "Study Planner - Exams" }];

export default function Exams() {
  const data = useStudyData();
  const charts = useMemo(
    () =>
      buildDashboardCharts("exams", {
        tasks: data.tasks.data,
        exams: data.exams.data,
        subjects: data.subjects.data,
        sessions: data.sessions.data,
      }),
    [data.tasks.data, data.exams.data, data.subjects.data, data.sessions.data],
  );

  return (
    <DashboardPage
      type="exams"
      statsChartData={charts.statsChartData}
      areaChartData={charts.areaChartData}
      form={<CreateEventForm type="exams" />}
    />
  );
}

export const clientMiddleware = [authMiddleware];