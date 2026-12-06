import type { MetaFunction } from "react-router";
import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";
import CreateEventForm from "~/components/ui/dashboard-page/Create Event Form/CreateEventForm";

export const meta: MetaFunction = () => [{ title: "Study Planner - Exams" }];

export default function Exams() {
  const statsChartData = [
      { title: "exams", chartData:  },
      { title: "completed", chartData:  },
      { title: "hours", chartData:  },
  ];

  return (
    <DashboardPage
      type="exams"
      statsChartData={}
      areaChartData={}
      form={<CreateEventForm type="exams" />}
    />
  );
}
