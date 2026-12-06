import type { MetaFunction } from "react-router";
import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";
import CreateEventForm from "~/components/ui/dashboard-page/Create Event Form/CreateEventForm";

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
  return (
    <DashboardPage
      type="all"
      form={<CreateEventForm type="tasks" />}
    />
  );
}
