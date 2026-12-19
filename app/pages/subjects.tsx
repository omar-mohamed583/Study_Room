import { useMemo } from "react";
import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";
import CreateEventForm from "~/components/ui/dashboard-page/Create Event Form/CreateEventForm";
import { buildDashboardCharts } from "~/components/utils/dashboardCharts";
import useStudyData from "~/context/studyDataContext";
import authMiddleware from "~/auth/authMiddleware";

export default function Subjects() {
  const data = useStudyData();
  const charts = useMemo(
    () =>
      buildDashboardCharts("subjects", {
        tasks: data.tasks.data,
        exams: data.exams.data,
        subjects: data.subjects.data,
        sessions: data.sessions.data,
      }),
    [data.tasks.data, data.exams.data, data.subjects.data, data.sessions.data],
  );

  return (
    <DashboardPage
      type="subjects"
      statsChartData={charts.statsChartData}
      areaChartData={charts.areaChartData}
      form={<CreateEventForm type="subjects" />}
    />
  );
}

export const clientMiddleware = [authMiddleware];