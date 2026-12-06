import type { MetaFunction } from "react-router";
import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";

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
  return <DashboardPage type="all" />;
}
